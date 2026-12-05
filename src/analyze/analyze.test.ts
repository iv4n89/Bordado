import { describe, expect, it } from 'vitest';
import { analyze, floodBackground, labToHex, type Img } from './segment';
import { hexToLab } from './color';
import { classify, nearestDmc, quantity, suggestSteps, toPractice, type MyPattern } from './suggest';

const BG: [number, number, number] = [244, 236, 223];

function canvas(w: number, h: number): Img {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) data.set([...BG, 255], p * 4);
  return { w, h, data };
}
/** pinta con antialias: cobertura 0…1 mezclada con lo que haya */
function paint(img: Img, color: [number, number, number], cover: (x: number, y: number) => number) {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = Math.max(0, Math.min(1, cover(x + 0.5, y + 0.5)));
      if (!c) continue;
      const i = (y * img.w + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] = Math.round(img.data[i + k] * (1 - c) + color[k] * c);
    }
}
const disc = (cx: number, cy: number, r: number) => (x: number, y: number) => r + 0.5 - Math.hypot(x - cx, y - cy);
const ellipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry) + 0.5;
const hline = (x0: number, x1: number, y: number, half: number) => (x: number, yy: number) => (x >= x0 && x <= x1 ? half + 0.5 - Math.abs(yy - y) : 0);
const rect = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => (x >= x0 && x <= x1 && y >= y0 && y <= y1 ? 1 : 0);

const RED: [number, number, number] = [199, 43, 59];
const BLACK: [number, number, number] = [40, 40, 40];
const YELLOW: [number, number, number] = [255, 200, 64];
const GREEN: [number, number, number] = [88, 113, 65];
const BLUE: [number, number, number] = [60, 90, 170];

function sample() {
  const img = canvas(300, 200);
  paint(img, RED, disc(70, 70, 32)); // ≈ 21 mm: relleno grande
  paint(img, BLACK, hline(20, 280, 170, 1)); // línea de ≈ 0,7 mm
  paint(img, YELLOW, disc(160, 40, 4)); // puntos
  paint(img, YELLOW, disc(180, 40, 4));
  paint(img, YELLOW, disc(200, 40, 4));
  paint(img, GREEN, ellipse(210, 110, 36, 9)); // hoja alargada
  paint(img, BLUE, rect(130, 95, 144, 109)); // cuadrado de 5 mm
  return img;
}
const MM = 100 / 300;

describe('analyze', () => {
  const a = analyze(sample());

  it('detecta el fondo', () => {
    expect(a.background).toBe(labToHex(hexToLab('#F4ECDF')));
  });

  it('encuentra los colores del dibujo sin los del antialias', () => {
    expect(a.palette.length).toBe(5);
  });

  it('separa las zonas y no deja ruido', () => {
    expect(a.regions.length).toBe(7);
    for (const r of a.regions) expect(r.area).toBeGreaterThan(20);
  });

  it('clasifica cada zona por su tamaño real', () => {
    const kinds = a.regions.map((r) => classify(r, MM).stitch).sort();
    expect(kinds).toEqual(['atras', 'espina', 'largas-cortas', 'nudo', 'nudo', 'nudo', 'saten']);
  });

  it('mide grosor y eje', () => {
    const line = a.regions.find((r) => classify(r, MM).stitch === 'atras')!;
    expect(line.width).toBeGreaterThan(1.5);
    expect(line.width).toBeLessThan(4);
    expect(Math.abs(Math.sin(line.angle))).toBeLessThan(0.05);
    const leaf = a.regions.find((r) => classify(r, MM).stitch === 'espina')!;
    expect(leaf.long / leaf.short).toBeGreaterThan(3);
  });

  it('pasos agrupados por color y punto, rellenos primero y nudos al final', () => {
    const hex = a.regionHex;
    const steps = suggestSteps(a.regions, hex, MM);
    expect(steps.map((s) => s.stitch)).toEqual(['largas-cortas', 'saten', 'espina', 'atras', 'nudo']);
    expect(steps[4].regions.length).toBe(3);
    expect(steps[0].dmc).toBe(nearestDmc('#C72B3B')[0].code);
  });

  it('se convierte en práctica guiada', () => {
    const hex = a.regionHex;
    const p: MyPattern = {
      id: 'mine-test',
      name: 'Prueba',
      createdAt: '',
      widthMm: 100,
      w: a.w,
      h: a.h,
      image: '',
      labels: a.labels,
      regions: a.regions,
      regionHex: hex,
      ignored: [],
      steps: suggestSteps(a.regions, hex, MM),
    };
    const pr = toPractice(p);
    expect(pr.steps.length).toBe(5);
    expect(pr.parts.length).toBe(7);
    const satin = pr.steps.find((s) => s.stitch === 'saten')!;
    expect(satin.slant?.length).toBeGreaterThan(0);
    expect(satin.start).toBeDefined();
    const knots = pr.steps.find((s) => s.stitch === 'nudo')!;
    expect(knots.order?.map((o) => o.n)).toEqual([1, 2, 3]);
    expect(knots.how[0]).toMatch(/nudo/);
    for (const s of pr.steps) expect(s.how.at(-1)).toMatch(/trozo/);
  });
});

describe('líneas pegadas a un relleno', () => {
  it('con la escala, separa el tallo de la hoja aunque sean del mismo color', () => {
    const img = canvas(300, 200);
    paint(img, GREEN, ellipse(180, 80, 40, 11)); // hoja
    paint(img, GREEN, hline(40, 150, 82, 1.5)); // tallo que entra en la hoja
    const without = analyze(img);
    expect(without.regions.length).toBe(1);
    const a = analyze(img, { mmPerPx: MM });
    const kinds = a.regions.map((r) => classify(r, MM).stitch).sort();
    expect(kinds).toEqual(['espina', 'tallo']);
  });
});

describe('floodBackground', () => {
  it('rellena dentro de un contorno cerrado y rechaza zonas abiertas', () => {
    const img = canvas(100, 100);
    paint(img, BLACK, (x, y) => (Math.abs(Math.hypot(x - 50, y - 50) - 30) < 1.6 ? 1 : 0));
    const a = analyze(img);
    const inside = floodBackground(a.labels, a.w, a.h, [50, 50]);
    expect(inside).not.toBeNull();
    expect(inside!.length).toBeGreaterThan(2400);
    expect(inside!.length).toBeLessThan(2900);
    expect(floodBackground(a.labels, a.w, a.h, [5, 5])).toBeNull();
  });
});

describe('quantity', () => {
  it('trozos de 40 cm y madejas', () => {
    expect(quantity(300, 2)).toEqual({ pieces: 1, skeins: (400 * 2) / 48000 });
    expect(quantity(1000, 3).pieces).toBe(4);
  });
});
