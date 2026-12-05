/**
 * Análisis de un patrón de bordado en imagen, sin conexión:
 * 1. fondo (tela o papel) a partir del borde de la imagen
 * 2. colores del dibujo con k-means en Lab
 * 3. zonas conectadas de cada color, limpiando el antialias y el ruido
 * 4. medidas de cada zona: grosor, largo, eje principal
 */
import { deltaE2000, hexToLab, type Lab } from './color';

export interface Img {
  w: number;
  h: number;
  /** RGBA */
  data: Uint8ClampedArray;
}

export type Pt = [number, number];

export interface Region {
  id: number;
  /** color (índice en `palette`) */
  color: number;
  area: number;
  bbox: [number, number, number, number];
  centroid: Pt;
  /** ancho típico (px): el de una línea, o el de la parte maciza de un relleno */
  width: number;
  /** ancho máximo (px) */
  maxWidth: number;
  /** ángulo del eje largo (rad) */
  angle: number;
  /** extensión a lo largo y a lo ancho del eje (px) */
  long: number;
  short: number;
  /** extremos a lo largo del eje */
  ends: [Pt, Pt];
}

export interface Analysis {
  w: number;
  h: number;
  /** id de zona por píxel, o -1 si es fondo */
  labels: Int32Array;
  regions: Region[];
  palette: { hex: string; lab: Lab }[];
  /** color de cada zona: el de su grupo, o el suyo propio si se aparta mucho (zonas pequeñas, degradados) */
  regionHex: string[];
  background: string;
}

const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Lab rápido para cada píxel (misma fórmula que hexToLab). */
function labOf(r: number, g: number, b: number): Lab {
  return hexToLab(toHex(r, g, b));
}

const d76 = (a: Lab, b: Lab) => Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);

/** Color del fondo: el más repetido en el marco de la imagen. Píxeles transparentes = fondo. */
export function detectBackground(img: Img): { hex: string; lab: Lab } {
  const buckets = new Map<number, [number, number, number, number]>();
  const add = (x: number, y: number) => {
    const i = (y * img.w + x) * 4;
    if (img.data[i + 3] < 128) return;
    const r = img.data[i];
    const g = img.data[i + 1];
    const b = img.data[i + 2];
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(k) ?? [0, 0, 0, 0];
    e[0] += r;
    e[1] += g;
    e[2] += b;
    e[3]++;
    buckets.set(k, e);
  };
  for (let x = 0; x < img.w; x++) {
    add(x, 0);
    add(x, img.h - 1);
  }
  for (let y = 0; y < img.h; y++) {
    add(0, y);
    add(img.w - 1, y);
  }
  let best: [number, number, number, number] | null = null;
  for (const e of buckets.values()) if (!best || e[3] > best[3]) best = e;
  const hex = best ? toHex(best[0] / best[3], best[1] / best[3], best[2] / best[3]) : '#FFFFFF';
  return { hex, lab: hexToLab(hex) };
}

/** Generador pseudoaleatorio con semilla: el mismo patrón da siempre el mismo resultado. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** k-means en Lab con inicio k-means++. */
export function kmeans(points: Lab[], k: number, iterations = 16): Lab[] {
  if (points.length === 0) return [];
  k = Math.min(k, points.length);
  const rand = rng(42);
  const centers: Lab[] = [points[Math.floor(rand() * points.length)]];
  const dist = new Float64Array(points.length).fill(Infinity);
  while (centers.length < k) {
    let sum = 0;
    const last = centers[centers.length - 1];
    for (let i = 0; i < points.length; i++) {
      const d = d76(points[i], last) ** 2;
      if (d < dist[i]) dist[i] = d;
      sum += dist[i];
    }
    if (sum === 0) break;
    let r = rand() * sum;
    let pick = 0;
    for (; pick < points.length - 1; pick++) {
      r -= dist[pick];
      if (r <= 0) break;
    }
    centers.push(points[pick]);
  }
  const assign = new Int32Array(points.length);
  for (let it = 0; it < iterations; it++) {
    const acc = centers.map(() => ({ L: 0, a: 0, b: 0, n: 0 }));
    for (let i = 0; i < points.length; i++) {
      let bi = 0;
      let bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = d76(points[i], centers[c]);
        if (d < bd) {
          bd = d;
          bi = c;
        }
      }
      assign[i] = bi;
      const a = acc[bi];
      a.L += points[i].L;
      a.a += points[i].a;
      a.b += points[i].b;
      a.n++;
    }
    for (let c = 0; c < centers.length; c++) if (acc[c].n) centers[c] = { L: acc[c].L / acc[c].n, a: acc[c].a / acc[c].n, b: acc[c].b / acc[c].n };
  }
  return centers;
}

/** Une centros casi iguales (ΔE < `min`). */
function mergeCenters(centers: Lab[], min: number): Lab[] {
  const out = [...centers];
  for (let changed = true; changed; ) {
    changed = false;
    outer: for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++)
        if (deltaE2000(out[i], out[j]) < min) {
          out[i] = { L: (out[i].L + out[j].L) / 2, a: (out[i].a + out[j].a) / 2, b: (out[i].b + out[j].b) / 2 };
          out.splice(j, 1);
          changed = true;
          break outer;
        }
  }
  return out;
}

/** ¿Está `c` en el segmento entre `a` y `b` (es una mezcla de los dos, p. ej. antialias)? */
function isBlend(c: Lab, a: Lab, b: Lab, tol: number) {
  const ab = [b.L - a.L, b.a - a.a, b.b - a.b];
  const ac = [c.L - a.L, c.a - a.a, c.b - a.b];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  if (len2 === 0) return false;
  const t = (ab[0] * ac[0] + ab[1] * ac[1] + ab[2] * ac[2]) / len2;
  if (t < 0.1 || t > 0.9) return false;
  const p = { L: a.L + t * ab[0], a: a.a + t * ab[1], b: a.b + t * ab[2] };
  return d76(c, p) < tol;
}

export interface AnalyzeOptions {
  /** número de colores; si falta, se calcula */
  colors?: number;
  /** ΔE mínima para no ser fondo */
  bgThreshold?: number;
  /** mm por píxel: si se sabe, separa las líneas finas que salen de un relleno (p. ej. un tallo pegado a una hoja) */
  mmPerPx?: number;
}

export function analyze(img: Img, opts: AnalyzeOptions = {}): Analysis {
  const { w, h, data } = img;
  const n = w * h;
  const bg = detectBackground(img);
  const bgT = opts.bgThreshold ?? 9;

  // 1. Lab por píxel y máscara del dibujo
  const lab: Lab[] = new Array(n);
  const fg = new Uint8Array(n);
  const cache = new Map<number, Lab>();
  let fgCount = 0;
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (data[i + 3] < 128) {
      lab[p] = bg.lab;
      continue;
    }
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let l = cache.get(key);
    if (!l) {
      l = labOf(data[i], data[i + 1], data[i + 2]);
      cache.set(key, l);
    }
    lab[p] = l;
    if (d76(l, bg.lab) > bgT) {
      fg[p] = 1;
      fgCount++;
    }
  }

  const empty: Analysis = { w, h, labels: new Int32Array(n).fill(-1), regions: [], palette: [], regionHex: [], background: bg.hex };
  if (fgCount === 0) return empty;

  // 2. colores: k-means sobre una muestra
  const sample: Lab[] = [];
  const stride = Math.max(1, Math.floor(fgCount / 24000));
  for (let p = 0, seen = 0; p < n; p++) if (fg[p] && seen++ % stride === 0) sample.push(lab[p]);
  let centers = opts.colors ? kmeans(sample, opts.colors) : mergeCenters(kmeans(sample, 12), 9);

  const assignTo = (cs: Lab[]) => {
    const cls = new Int16Array(n).fill(-1);
    for (let p = 0; p < n; p++) {
      if (!fg[p]) continue;
      let bi = 0;
      let bd = Infinity;
      for (let c = 0; c < cs.length; c++) {
        const d = d76(lab[p], cs[c]);
        if (d < bd) {
          bd = d;
          bi = c;
        }
      }
      cls[p] = bi;
    }
    return cls;
  };
  let cls = assignTo(centers);

  // 2b. colores de antialias: casi todos sus píxeles son borde y el color es mezcla de otros dos
  if (!opts.colors && centers.length > 1) {
    const total = new Int32Array(centers.length);
    const edge = new Int32Array(centers.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const c = cls[p];
        if (c < 0) continue;
        total[c]++;
        if ((x > 0 && cls[p - 1] !== c) || (x < w - 1 && cls[p + 1] !== c) || (y > 0 && cls[p - w] !== c) || (y < h - 1 && cls[p + w] !== c)) edge[c]++;
      }
    const others = [...centers, bg.lab];
    const keep = centers.filter((c, i) => {
      if (total[i] < Math.max(12, fgCount * 0.0012)) return false; // ruido
      if (edge[i] / total[i] < 0.75) return true;
      for (let a = 0; a < others.length; a++)
        for (let b = a + 1; b < others.length; b++) if (a !== i && b !== i && isBlend(c, others[a], others[b], 7)) return false;
      return true;
    });
    if (keep.length && keep.length < centers.length) {
      centers = keep;
      cls = assignTo(centers);
    }
  }

  // los píxeles de mezcla con el fondo se quedan en el dibujo solo si se parecen más a su color que al fondo
  for (let p = 0; p < n; p++) if (cls[p] >= 0 && d76(lab[p], bg.lab) < d76(lab[p], centers[cls[p]]) * 0.8) cls[p] = -1;

  // 3. zonas conectadas (8 vecinos) de cada color
  let labels = components(cls, w, h);
  const minArea = Math.max(6, Math.round(fgCount * 0.0006));
  labels = absorbSmall(labels, cls, w, h, minArea);
  labels = cleanHalos(labels, lab, w, h, bg.lab, fgCount);
  if (opts.mmPerPx) labels = splitThin(labels, w, h, 1.3 / opts.mmPerPx, minArea);

  // renumera y mide
  const regions = measure(labels, cls, w, h);

  // color propio de cada zona, con sus píxeles interiores (los del borde son mezcla)
  const sum = regions.map(() => ({ L: 0, a: 0, b: 0, n: 0, L2: 0, a2: 0, b2: 0, n2: 0 }));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const l = labels[p];
      if (l < 0) continue;
      const e = sum[l];
      const c = lab[p];
      const interior = x > 0 && y > 0 && x < w - 1 && y < h - 1 && labels[p - 1] === l && labels[p + 1] === l && labels[p - w] === l && labels[p + w] === l;
      if (interior) {
        e.L += c.L;
        e.a += c.a;
        e.b += c.b;
        e.n++;
      }
      e.L2 += c.L;
      e.a2 += c.a;
      e.b2 += c.b;
      e.n2++;
    }
  const regionHex = regions.map((r, i) => {
    const e = sum[i];
    const own = e.n >= 4 ? { L: e.L / e.n, a: e.a / e.n, b: e.b / e.n } : { L: e.L2 / e.n2, a: e.a2 / e.n2, b: e.b2 / e.n2 };
    const group = centers[r.color];
    return group && deltaE2000(own, group) < 6 ? labToHex(group) : labToHex(own);
  });
  return { w, h, labels, regions, palette: centers.map((lab) => ({ lab, hex: labToHex(lab) })), regionHex, background: bg.hex };
}

function components(cls: ArrayLike<number>, w: number, h: number): Int32Array {
  const labels = new Int32Array(w * h).fill(-1);
  const stack: number[] = [];
  let next = 0;
  for (let s = 0; s < w * h; s++) {
    if (cls[s] < 0 || labels[s] >= 0) continue;
    const c = cls[s];
    labels[s] = next;
    stack.push(s);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % w;
      const y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (labels[q] < 0 && cls[q] === c) {
            labels[q] = next;
            stack.push(q);
          }
        }
    }
    next++;
  }
  return labels;
}

/** Zonas diminutas: se unen a la zona vecina con más borde común, o pasan a fondo. */
function absorbSmall(labels: Int32Array, cls: Int16Array, w: number, h: number, minArea: number): Int32Array {
  const count = new Map<number, number>();
  for (const l of labels) if (l >= 0) count.set(l, (count.get(l) ?? 0) + 1);
  const small = new Set([...count].filter(([, a]) => a < minArea).map(([l]) => l));
  if (!small.size) return labels;
  const touch = new Map<number, Map<number, number>>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const l = labels[p];
      if (!small.has(l)) continue;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q < 0) continue;
        const o = labels[q];
        if (o < 0 || o === l || small.has(o)) continue;
        const m = touch.get(l) ?? new Map<number, number>();
        m.set(o, (m.get(o) ?? 0) + 1);
        touch.set(l, m);
      }
    }
  const target = new Map<number, number>();
  for (const l of small) {
    const m = touch.get(l);
    target.set(l, m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : -1);
  }
  const out = new Int32Array(labels.length);
  for (let p = 0; p < labels.length; p++) {
    const l = labels[p];
    if (small.has(l)) {
      const t = target.get(l)!;
      out[p] = t;
      if (t >= 0) cls[p] = -2; // se recalcula abajo
    } else out[p] = l;
  }
  return out;
}

/**
 * Limpieza tras separar zonas:
 * - halos: zona fina, pegada sobre todo a otra zona y de un color que es mezcla de esa zona y el
 *   fondo (antialias, desenfoque): se une a la vecina
 * - ruido: zona pequeña, aislada y casi del color del fondo (luz desigual en fotos): se descarta
 */
function cleanHalos(labels: Int32Array, lab: Lab[], w: number, h: number, bg: Lab, fgCount: number): Int32Array {
  interface Acc {
    L: number;
    a: number;
    b: number;
    n: number;
    edge: number;
    bg: number;
    touch: Map<number, number>;
  }
  const acc = new Map<number, Acc>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const l = labels[p];
      if (l < 0) continue;
      let e = acc.get(l);
      if (!e) acc.set(l, (e = { L: 0, a: 0, b: 0, n: 0, edge: 0, bg: 0, touch: new Map() }));
      e.L += lab[p].L;
      e.a += lab[p].a;
      e.b += lab[p].b;
      e.n++;
      let isEdge = false;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q < 0 || labels[q] === l) continue;
        isEdge = true;
        if (labels[q] < 0) e.bg++;
        else e.touch.set(labels[q], (e.touch.get(labels[q]) ?? 0) + 1);
      }
      if (isEdge) e.edge++;
    }
  const mean = (e: Acc): Lab => ({ L: e.L / e.n, a: e.a / e.n, b: e.b / e.n });
  const target = new Map<number, number>();
  for (const [l, e] of acc) {
    const m = mean(e);
    const contacts = [...e.touch.values()].reduce((s, v) => s + v, 0);
    if (contacts === 0) {
      if (e.n < fgCount * 0.01 && d76(m, bg) < 20) target.set(l, -1);
      continue;
    }
    if (e.edge / e.n < 0.8) continue; // no es fina
    const [nb, cnt] = [...e.touch].sort((x, y) => y[1] - x[1])[0];
    if (cnt < (contacts + e.bg) * 0.3) continue;
    const o = acc.get(nb)!;
    if ((o.edge / o.n >= 0.8 && o.n <= e.n) || o.n < e.n) continue; // solo hacia una zona mayor y maciza
    const nm = mean(o);
    // mezcla de la vecina con el fondo o con otra vecina (borde entre dos colores)
    const partners = [bg, ...[...e.touch.keys()].filter((k) => k !== nb).map((k) => mean(acc.get(k)!))];
    if (d76(m, nm) < 12 || partners.some((q) => isBlend(m, nm, q, 10))) target.set(l, nb);
  }
  if (!target.size) return labels;
  const out = labels.slice();
  for (let p = 0; p < out.length; p++) {
    const t = target.get(out[p]);
    if (t !== undefined) out[p] = t;
  }
  return out;
}

/** Distancia (chaflán) de cada píxel al borde de su zona; `seed` opcional: distancia a esos píxeles dentro de la zona. */
function chamfer(labels: Int32Array, w: number, h: number, seed?: Uint8Array): Float32Array {
  const n = w * h;
  const dist = new Float32Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (labels[p] < 0) continue;
      if (seed) dist[p] = seed[p] ? 0 : Infinity;
      else {
        const l = labels[p];
        const border = x === 0 || y === 0 || x === w - 1 || y === h - 1 || labels[p - 1] !== l || labels[p + 1] !== l || labels[p - w] !== l || labels[p + w] !== l;
        dist[p] = border ? 1 : Infinity;
      }
    }
  for (const fwd of [true, false])
    for (let yy = 0; yy < h; yy++) {
      const y = fwd ? yy : h - 1 - yy;
      for (let xx = 0; xx < w; xx++) {
        const x = fwd ? xx : w - 1 - xx;
        const p = y * w + x;
        if (labels[p] < 0) continue;
        const s = fwd ? -1 : 1;
        const cand: [number, number, number][] = [
          [x + s, y, 1],
          [x, y + s, 1],
          [x + s, y + s, Math.SQRT2],
          [x - s, y + s, Math.SQRT2],
        ];
        for (const [nx, ny, c] of cand) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (labels[q] === labels[p] && dist[q] + c < dist[p]) dist[p] = dist[q] + c;
        }
      }
    }
  return dist;
}

/**
 * Separa las partes finas de una zona gruesa (apertura morfológica): lo que no queda cerca del
 * «núcleo» grueso (distancia al borde > r) pasa a ser una zona aparte, si es lo bastante grande.
 */
export function splitThin(labels: Int32Array, w: number, h: number, r: number, minArea: number): Int32Array {
  const n = w * h;
  const dist = chamfer(labels, w, h);
  const core = new Uint8Array(n);
  const hasCore = new Set<number>();
  for (let p = 0; p < n; p++)
    if (labels[p] >= 0 && dist[p] > r) {
      core[p] = 1;
      hasCore.add(labels[p]);
    }
  if (!hasCore.size) return labels;
  const reach = chamfer(labels, w, h, core);
  // píxeles finos de zonas con núcleo
  // cada parte fina conserva su zona de origen (para no unir partes finas de colores distintos)
  const thin = new Int32Array(n).fill(-1);
  let any = false;
  for (let p = 0; p < n; p++)
    if (labels[p] >= 0 && hasCore.has(labels[p]) && reach[p] > r + 1.5) {
      thin[p] = labels[p];
      any = true;
    }
  if (!any) return labels;
  const parts = components(thin, w, h);
  const area = new Map<number, number>();
  for (let p = 0; p < n; p++) if (parts[p] >= 0) area.set(parts[p], (area.get(parts[p]) ?? 0) + 1);
  const out = labels.slice();
  let next = 0;
  for (const l of labels) if (l >= next) next = l + 1;
  const newId = new Map<number, number>();
  for (let p = 0; p < n; p++) {
    const t = parts[p];
    if (t < 0 || (area.get(t) ?? 0) < minArea) continue;
    if (!newId.has(t)) newId.set(t, next++);
    out[p] = newId.get(t)!;
  }
  return out;
}

/** Renumera las zonas (0…n-1) y calcula sus medidas. Modifica `labels`. */
export function measure(labels: Int32Array, cls: Int16Array | null, w: number, h: number, colorOf?: (old: number) => number): Region[] {
  const n = w * h;
  const remap = new Map<number, number>();
  const colorAt = new Map<number, number>();
  for (let p = 0; p < n; p++) {
    const l = labels[p];
    if (l < 0) continue;
    if (!remap.has(l)) remap.set(l, remap.size);
    if (!colorAt.has(l) && (cls === null || cls[p] >= 0)) colorAt.set(l, cls ? cls[p] : (colorOf?.(l) ?? 0));
    labels[p] = remap.get(l)!;
  }
  const count = remap.size;
  const colors = new Int32Array(count);
  for (const [old, id] of remap) colors[id] = colorAt.get(old) ?? 0;

  // distancia al borde de la propia zona (chaflán 1 / √2)
  const dist = new Float32Array(n);
  const same = (p: number, q: number) => labels[q] === labels[p];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (labels[p] < 0) continue;
      const border = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !same(p, p - 1) || !same(p, p + 1) || !same(p, p - w) || !same(p, p + w);
      dist[p] = border ? 1 : Infinity;
    }
  const pass = (fwd: boolean) => {
    for (let yy = 0; yy < h; yy++) {
      const y = fwd ? yy : h - 1 - yy;
      for (let xx = 0; xx < w; xx++) {
        const x = fwd ? xx : w - 1 - xx;
        const p = y * w + x;
        if (labels[p] < 0) continue;
        const s = fwd ? -1 : 1;
        const cand: [number, number, number][] = [
          [x + s, y, 1],
          [x, y + s, 1],
          [x + s, y + s, Math.SQRT2],
          [x - s, y + s, Math.SQRT2],
        ];
        for (const [nx, ny, c] of cand) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (labels[q] === labels[p] && dist[q] + c < dist[p]) dist[p] = dist[q] + c;
        }
      }
    }
  };
  pass(true);
  pass(false);

  const acc = Array.from({ length: count }, () => ({
    area: 0,
    sx: 0,
    sy: 0,
    sxx: 0,
    syy: 0,
    sxy: 0,
    sd: 0,
    md: 0,
    x0: w,
    y0: h,
    x1: 0,
    y1: 0,
  }));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = labels[y * w + x];
      if (l < 0) continue;
      const a = acc[l];
      const d = dist[y * w + x];
      a.area++;
      a.sx += x;
      a.sy += y;
      a.sxx += x * x;
      a.syy += y * y;
      a.sxy += x * y;
      a.sd += d;
      if (d > a.md) a.md = d;
      if (x < a.x0) a.x0 = x;
      if (y < a.y0) a.y0 = y;
      if (x > a.x1) a.x1 = x;
      if (y > a.y1) a.y1 = y;
    }

  const regions: Region[] = acc.map((a, id) => {
    const cx = a.sx / a.area;
    const cy = a.sy / a.area;
    const vxx = a.sxx / a.area - cx * cx;
    const vyy = a.syy / a.area - cy * cy;
    const vxy = a.sxy / a.area - cx * cy;
    const angle = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
    return {
      id,
      color: colors[id],
      area: a.area,
      bbox: [a.x0, a.y0, a.x1, a.y1],
      centroid: [cx, cy],
      width: Math.max(1, 4 * (a.sd / a.area - 0.5)),
      maxWidth: Math.max(1, 2 * a.md),
      angle,
      long: 0,
      short: 0,
      ends: [
        [cx, cy],
        [cx, cy],
      ],
    };
  });

  // extensión y extremos a lo largo del eje
  const ext = regions.map(() => ({ lo: Infinity, hi: -Infinity, so: Infinity, sh: -Infinity, pl: [0, 0] as Pt, ph: [0, 0] as Pt }));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = labels[y * w + x];
      if (l < 0) continue;
      const r = regions[l];
      const ux = Math.cos(r.angle);
      const uy = Math.sin(r.angle);
      const dx = x - r.centroid[0];
      const dy = y - r.centroid[1];
      const t = dx * ux + dy * uy;
      const s = -dx * uy + dy * ux;
      const e = ext[l];
      if (t < e.lo) {
        e.lo = t;
        e.pl = [x, y];
      }
      if (t > e.hi) {
        e.hi = t;
        e.ph = [x, y];
      }
      if (s < e.so) e.so = s;
      if (s > e.sh) e.sh = s;
    }
  regions.forEach((r, i) => {
    const e = ext[i];
    r.long = e.hi - e.lo + 1;
    r.short = e.sh - e.so + 1;
    r.ends = [e.pl, e.ph];
  });
  return regions;
}

export function labToHex({ L, a, b }: Lab): string {
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const inv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const X = inv(fx) * 0.95047;
  const Y = inv(fy);
  const Z = inv(fz) * 1.08883;
  const r = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const g = -0.969266 * X + 1.8760108 * Y + 0.041556 * Z;
  const bl = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
  const gam = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  return toHex(gam(r), gam(g), gam(bl));
}

/**
 * Rellenar tocando: la zona de fondo conectada (4 vecinos) a partir de `p`, limitada por el dibujo.
 * Devuelve los píxeles, o null si se sale por el borde de la imagen (zona abierta).
 */
export function floodBackground(labels: Int32Array, w: number, h: number, p: Pt): number[] | null {
  const start = Math.round(p[1]) * w + Math.round(p[0]);
  if (start < 0 || start >= w * h || labels[start] >= 0) return null;
  const seen = new Uint8Array(w * h);
  const out: number[] = [];
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const q = stack.pop()!;
    out.push(q);
    const x = q % w;
    const y = (q - x) / w;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return null;
    for (const r of [q - 1, q + 1, q - w, q + w])
      if (!seen[r] && labels[r] < 0) {
        seen[r] = 1;
        stack.push(r);
      }
  }
  return out;
}
