import { detectBackground, type Img } from './segment';
import { hexToLab } from './color';

/** Imagen o página de PDF lista para analizar. */
export interface Loaded {
  /** imagen para mostrar (JPEG), recortada al dibujo */
  image: string;
  /** imagen reducida para el análisis */
  img: Img;
  /** ancho real en mm si se sabe (PDF), o null */
  widthMm: number | null;
}

const MAX_FULL = 1800;
const MAX_SHOW = 1200;
export const MAX_ANALYSIS = 420;

export const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

async function pdfjs() {
  const [lib, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

export async function pdfPageCount(file: File): Promise<number> {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const n = doc.numPages;
  await doc.destroy();
  return n;
}

/** Dibuja la imagen o la página `page` del PDF en un canvas. Devuelve también los mm por píxel si es PDF. */
async function toCanvas(file: File, page = 1): Promise<{ canvas: HTMLCanvasElement; mmPerPx: number | null }> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  if (isPdf(file)) {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const pg = await doc.getPage(Math.min(page, doc.numPages));
    const base = pg.getViewport({ scale: 1 });
    const scale = MAX_FULL / Math.max(base.width, base.height);
    const vp = pg.getViewport({ scale });
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await pg.render({ canvasContext: ctx, viewport: vp, canvas } as Parameters<typeof pg.render>[0]).promise;
    await doc.destroy();
    // 1 pt = 1/72 pulgada
    return { canvas, mmPerPx: (base.width / 72) * 25.4 / canvas.width };
  }
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_FULL / Math.max(bmp.width, bmp.height));
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return { canvas, mmPerPx: null };
}

function scaled(src: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number, max: number) {
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * k));
  c.height = Math.max(1, Math.round(sh * k));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}

const imgOf = (c: HTMLCanvasElement): Img => ({ w: c.width, h: c.height, data: c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data });

/** Rectángulo que ocupa el dibujo (lo que no es fondo), con un margen. */
export function drawingBox(img: Img): [number, number, number, number] {
  const bg = detectBackground(img).lab;
  let x0 = img.w;
  let y0 = img.h;
  let x1 = -1;
  let y1 = -1;
  const cache = new Map<number, boolean>();
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const i = (y * img.w + x) * 4;
      if (img.data[i + 3] < 128) continue;
      const key = (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2];
      let fg = cache.get(key);
      if (fg === undefined) {
        const l = hexToLab('#' + key.toString(16).padStart(6, '0'));
        fg = Math.hypot(l.L - bg.L, l.a - bg.a, l.b - bg.b) > 9;
        cache.set(key, fg);
      }
      if (!fg) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  if (x1 < 0) return [0, 0, img.w, img.h];
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04) + 2;
  return [Math.max(0, x0 - m), Math.max(0, y0 - m), Math.min(img.w, x1 + 1 + m), Math.min(img.h, y1 + 1 + m)];
}

/** Carga un fichero, recorta al dibujo y prepara las dos versiones (mostrar y analizar). */
export async function loadPattern(file: File, page = 1, crop = true): Promise<Loaded> {
  const { canvas, mmPerPx } = await toCanvas(file, page);
  let box: [number, number, number, number] = [0, 0, canvas.width, canvas.height];
  if (crop) {
    const small = scaled(canvas, 0, 0, canvas.width, canvas.height, 500);
    const k = canvas.width / small.width;
    const b = drawingBox(imgOf(small));
    box = [Math.floor(b[0] * k), Math.floor(b[1] * k), Math.ceil(b[2] * k), Math.ceil(b[3] * k)];
  }
  const [x0, y0, x1, y1] = box;
  const show = scaled(canvas, x0, y0, x1 - x0, y1 - y0, MAX_SHOW);
  const ana = scaled(canvas, x0, y0, x1 - x0, y1 - y0, MAX_ANALYSIS);
  return {
    image: show.toDataURL('image/jpeg', 0.88),
    img: imgOf(ana),
    widthMm: mmPerPx ? (x1 - x0) * mmPerPx : null,
  };
}

/** Vuelve a obtener la imagen de análisis a partir de la imagen guardada (para reanalizar). */
export async function imgFromDataUrl(url: string): Promise<Img> {
  const bmp = await createImageBitmap(await (await fetch(url)).blob());
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  bmp.close();
  return imgOf(scaled(c, 0, 0, c.width, c.height, MAX_ANALYSIS));
}
