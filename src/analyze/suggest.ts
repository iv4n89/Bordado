/**
 * De las zonas analizadas a una práctica guiada: qué punto, qué color DMC, cuántas hebras,
 * en qué dirección y en qué orden, y cuánto hilo hace falta.
 */
import { stitch as findStitch } from '../stitches/library';
import type { Part, Practice, Step, Thread } from '../practice';
import { deltaE2000, hexToLab, type Lab } from './color';
import DMC_RAW from './dmc.json';
import type { Pt, Region } from './segment';

export interface Dmc extends Thread {
  lab: Lab;
}

export const DMC: Dmc[] = (DMC_RAW as [string, string, string][]).map(([code, name, hex]) => ({ code, name, hex: `#${hex}`, lab: hexToLab(`#${hex}`) }));
export const dmc = (code: string) => DMC.find((d) => d.code.toLowerCase() === code.trim().toLowerCase());

/** Los DMC más parecidos a un color. */
export function nearestDmc(hex: string, n = 1): Dmc[] {
  const lab = hexToLab(hex);
  return DMC.map((d) => ({ d, e: deltaE2000(lab, d.lab) }))
    .sort((a, b) => a.e - b.e)
    .slice(0, n)
    .map((x) => x.d);
}

/** Lo que guardamos de un patrón propio. */
export interface MyStep {
  id: string;
  stitch: string;
  dmc: string;
  strands: number;
  regions: number[];
  title?: string;
}

export interface MyPattern {
  id: string;
  name: string;
  createdAt: string;
  /** ancho real de toda la imagen, en mm */
  widthMm: number;
  w: number;
  h: number;
  /** imagen para mostrar (data URL) */
  image: string;
  labels: Int32Array;
  regions: Region[];
  /** color medio de cada zona según la imagen */
  regionHex: string[];
  /** zonas descartadas (texto, marcos, manchas) */
  ignored: number[];
  steps: MyStep[];
  /** número de colores pedido al analizar (vacío = automático) */
  colors?: number;
}

// --- qué punto ---

/** Orden de trabajo: primero rellenos grandes, luego medianos, líneas y al final los nudos. */
export const STITCH_ORDER = ['largas-cortas', 'saten', 'espina', 'margarita', 'mosca', 'pluma', 'cadeneta', 'tallo', 'partido', 'atras', 'hilvan', 'lanzado', 'bullion', 'nudo'];

export interface Guess {
  stitch: string;
  strands: number;
  why: string;
}

/** Sugiere el punto para una zona, por su tamaño real. */
export function classify(r: Region, mmPerPx: number): Guess {
  const width = r.width * mmPerPx;
  const maxW = r.maxWidth * mmPerPx;
  const long = r.long * mmPerPx;
  const ratio = r.long / Math.max(1, r.short);
  const areaMm = r.area * mmPerPx * mmPerPx;
  // longitud de una línea: área / ancho
  const lineLen = areaMm / Math.max(0.3, width);

  if (long <= 4.5 && ratio < 1.8 && maxW <= 4.5) return { stitch: 'nudo', strands: maxW > 2.5 ? 3 : 2, why: 'punto pequeño y redondo' };
  if (maxW <= 2.4 || (width <= 2 && lineLen > long * 1.6)) {
    if (lineLen < 7 && ratio > 2.5) return { stitch: 'lanzado', strands: width < 1 ? 2 : 3, why: 'trazo corto y recto' };
    if (width <= 0.9) return { stitch: 'atras', strands: width < 0.6 ? 1 : 2, why: 'línea fina' };
    if (width <= 1.6) return { stitch: 'tallo', strands: width < 1.2 ? 2 : 3, why: 'línea de grosor medio' };
    return { stitch: 'cadeneta', strands: 3, why: 'línea gruesa' };
  }
  if (maxW <= 8) {
    if (ratio >= 1.8 && long >= 8 && long <= 40) return { stitch: 'espina', strands: 2, why: 'forma alargada, como una hoja' };
    return { stitch: 'saten', strands: 2, why: 'relleno pequeño' };
  }
  return { stitch: 'largas-cortas', strands: 1, why: 'relleno grande: el satén quedaría flojo' };
}

/** Pasos iniciales: zonas agrupadas por color y punto, en orden de trabajo. */
export function suggestSteps(regions: Region[], regionHex: string[], mmPerPx: number, ignored: number[] = []): MyStep[] {
  const groups = new Map<string, MyStep & { area: number }>();
  for (const r of regions) {
    if (ignored.includes(r.id)) continue;
    const g = classify(r, mmPerPx);
    const d = nearestDmc(regionHex[r.id])[0];
    const key = `${d.code}|${g.stitch}`;
    const s = groups.get(key) ?? { id: `s${groups.size + 1}`, stitch: g.stitch, dmc: d.code, strands: g.strands, regions: [], area: 0 };
    s.regions.push(r.id);
    s.area += r.area;
    s.strands = Math.max(s.strands, g.strands);
    groups.set(key, s);
  }
  return [...groups.values()]
    .sort((a, b) => STITCH_ORDER.indexOf(a.stitch) - STITCH_ORDER.indexOf(b.stitch) || b.area - a.area)
    .map((g, i) => ({ id: `s${i + 1}`, stitch: g.stitch, dmc: g.dmc, strands: g.strands, regions: g.regions }));
}

// --- cuánto hilo ---

/** Hebra necesaria (mm de «trozo» con sus hebras juntas) para bordar una zona. */
export function threadMm(stitchId: string, r: Region, mmPerPx: number, strands: number): number {
  const areaMm = r.area * mmPerPx * mmPerPx;
  const width = Math.max(0.3, r.width * mmPerPx);
  const len = areaMm / width;
  let mm: number;
  switch (stitchId) {
    case 'saten':
    case 'espina':
    case 'largas-cortas': {
      // puntadas pegadas: cada hebra cubre unos 0,25 mm; el hilo va por delante y por detrás
      const spacing = 0.25 * strands;
      mm = (2 * areaMm) / spacing;
      break;
    }
    case 'nudo':
    case 'bullion': {
      const each = Math.PI * (0.45 + 0.2 * strands) ** 2;
      mm = Math.max(1, Math.round(areaMm / each)) * 18;
      break;
    }
    case 'cadeneta':
    case 'margarita':
    case 'mosca':
    case 'pluma':
      mm = len * 3;
      break;
    case 'atras':
      mm = len * 3;
      break;
    default:
      mm = len * 2.2;
  }
  return mm * 1.15 + 40; // desperdicio, empezar y rematar
}

/** Nudos aproximados en una zona de puntos. */
export function knotCount(r: Region, mmPerPx: number, strands: number) {
  const areaMm = r.area * mmPerPx * mmPerPx;
  return Math.max(1, Math.round(areaMm / (Math.PI * (0.45 + 0.2 * strands) ** 2)));
}

/** Trozos de 40 cm (con su número de hebras) y madejas (6 hebras × 8 m). */
export function quantity(mm: number, strands: number) {
  const usable = 320; // de 40 cm se borda unos 32: el resto es para enhebrar y rematar
  const pieces = Math.max(1, Math.ceil(mm / usable));
  const skeins = (pieces * 400 * strands) / (6 * 8000);
  return { pieces, skeins };
}

// --- geometría para las indicaciones ---

interface Geo {
  w: number;
  h: number;
  labels: Int32Array;
}

const inside = (g: Geo, x: number, y: number, ids: Set<number>) => {
  const xi = Math.round(x);
  const yi = Math.round(y);
  return xi >= 0 && yi >= 0 && xi < g.w && yi < g.h && ids.has(g.labels[yi * g.w + xi]);
};

/** Segmento de la zona que pasa por `p` en la dirección (ux, uy). */
function chord(g: Geo, r: Region, p: Pt, ux: number, uy: number): [Pt, Pt] | null {
  const ids = new Set([r.id]);
  if (!inside(g, p[0], p[1], ids)) return null;
  const walk = (s: number): Pt => {
    let t = 0;
    while (inside(g, p[0] + ux * (t + 0.5) * s, p[1] + uy * (t + 0.5) * s, ids) && t < 2000) t += 0.5;
    return [p[0] + ux * t * s, p[1] + uy * t * s];
  };
  return [walk(-1), walk(1)];
}

const f = (n: number) => Math.round(n * 10) / 10;
const seg = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;

/** El extremo por el que empezar: el más arriba-izquierda. */
function startEnd(r: Region): [Pt, Pt] {
  const [a, b] = r.ends;
  return a[1] + a[0] * 0.5 <= b[1] + b[0] * 0.5 ? [a, b] : [b, a];
}

/** Dirección inicial de una línea desde su extremo `s`: hacia el centro de los píxeles cercanos. */
function headingFrom(g: Geo, r: Region, s: Pt, radius: number): Pt {
  let sx = 0;
  let sy = 0;
  let n = 0;
  const [x0, y0, x1, y1] = r.bbox;
  for (let y = Math.max(y0, Math.floor(s[1] - radius)); y <= Math.min(y1, Math.ceil(s[1] + radius)); y++)
    for (let x = Math.max(x0, Math.floor(s[0] - radius)); x <= Math.min(x1, Math.ceil(s[0] + radius)); x++) {
      if (g.labels[y * g.w + x] !== r.id) continue;
      const d = Math.hypot(x - s[0], y - s[1]);
      if (d > radius * 0.5 && d <= radius) {
        sx += x;
        sy += y;
        n++;
      }
    }
  if (!n) return [Math.cos(r.angle), Math.sin(r.angle)];
  const dx = sx / n - s[0];
  const dy = sy / n - s[1];
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/** Orden de las zonas de un paso: de arriba-izquierda, siempre a la más cercana. */
function tour(rs: Region[]): Region[] {
  if (rs.length < 2) return rs;
  const left = [...rs];
  left.sort((a, b) => a.centroid[1] + a.centroid[0] * 0.5 - (b.centroid[1] + b.centroid[0] * 0.5));
  const out = [left.shift()!];
  while (left.length) {
    const last = out[out.length - 1].centroid;
    let bi = 0;
    for (let i = 1; i < left.length; i++)
      if (Math.hypot(left[i].centroid[0] - last[0], left[i].centroid[1] - last[1]) < Math.hypot(left[bi].centroid[0] - last[0], left[bi].centroid[1] - last[1])) bi = i;
    out.push(left.splice(bi, 1)[0]);
  }
  return out;
}

// --- textos ---

const mm1 = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10).replace('.', ',') : String(Math.round(n)));

function howFor(stitchId: string, rs: Region[], mmPerPx: number, strands: number, numbered: boolean): { how: string[]; tip?: string } {
  const big = rs.reduce((a, b) => (b.area > a.area ? b : a));
  const long = big.long * mmPerPx;
  const short = big.short * mmPerPx;
  const size = rs.length === 1 ? `La zona mide unos ${mm1(long)} × ${mm1(short)} mm.` : `${rs.length} zonas; la mayor mide unos ${mm1(long)} × ${mm1(short)} mm.`;
  const order = rs.length > 1 ? (numbered ? 'Sigue los números: así el hilo recorre poco camino por detrás.' : 'Ve de arriba abajo, zona a zona, rematando cuando la siguiente esté a más de 1 cm.') : '';
  const lineLen = (r: Region) => (r.area * mmPerPx * mmPerPx) / Math.max(0.3, r.width * mmPerPx);
  const totalLine = rs.reduce((s, r) => s + lineLen(r), 0);
  switch (stitchId) {
    case 'saten':
      return {
        how: [
          size,
          `Puntadas paralelas de borde a borde, en la dirección de las líneas azules (cada una de unos ${mm1(short)} mm).`,
          'Empieza por el centro de la zona (el círculo verde) y rellena hacia un extremo; luego vuelve al centro y rellena hacia el otro.',
          order,
        ].filter(Boolean),
        tip: short > 7 ? 'Las puntadas pasan de 7 mm: si quedan flojas, cambia este paso a «largas y cortas».' : 'Contornea antes la zona en punto partido y borda el satén por encima: el borde quedará limpio.',
      };
    case 'largas-cortas':
      return {
        how: [
          size,
          'Primera fila desde el borde, alternando puntadas largas (8 mm) y cortas (5 mm), en la dirección de las líneas azules.',
          'Las filas siguientes, todas largas, entrando por las puntadas de la fila anterior para que no se note el salto.',
          order,
        ].filter(Boolean),
        tip: 'Si en la imagen hay tonos parecidos en esta zona, úsalos en filas sucesivas: así se borda un degradado.',
      };
    case 'espina':
      return {
        how: [size, 'Empieza en la punta (el círculo verde) con una puntada recta sobre el centro.', 'Alterna puntadas inclinadas desde cada borde que crucen un poquito el centro, avanzando en la dirección de la flecha.', order].filter(Boolean),
        tip: 'Marca la línea central con el rotulador antes de empezar.',
      };
    case 'nudo': {
      const knots = rs.reduce((s, r) => s + knotCount(r, mmPerPx, strands), 0);
      return {
        how: [`Unos ${knots} nudo${knots === 1 ? '' : 's'} franceses, con dos vueltas de hilo.`, rs.length > 1 ? 'Remata por detrás si saltas más de 1 cm entre un nudo y el siguiente.' : 'Si la zona es más grande que un nudo, llénala de nudos juntitos.', order].filter(Boolean),
        tip: 'Bórdalos al final: se aplastan fácilmente con el bastidor.',
      };
    }
    case 'lanzado':
      return { how: [`${rs.length} puntada${rs.length === 1 ? '' : 's'} recta${rs.length === 1 ? '' : 's'} sueltas, cada una del largo del trazo.`, order].filter(Boolean) };
    default: {
      const st = (findStitch(stitchId)?.name ?? stitchId).toLowerCase();
      const len = stitchId === 'atras' ? '2–3 mm' : stitchId === 'tallo' ? '3 mm' : '3–4 mm';
      return {
        how: [
          `${rs.length === 1 ? 'Una línea' : `${rs.length} líneas`} de unos ${mm1(totalLine / 10)} cm en total, en ${st}.`,
          `Empieza en el extremo marcado y sigue la flecha. Puntadas de ${len}; en las curvas, más cortas.`,
          order,
        ].filter(Boolean),
        tip: rs.length === 1 && lineLen(rs[0]) > 150 ? 'Es una línea larga: corta hilo nuevo cada 40 cm y remata por detrás.' : undefined,
      };
    }
  }
}

/** Convierte un patrón propio en una práctica guiada. */
export function toPractice(p: MyPattern): Practice {
  const mmPerPx = p.widthMm / p.w;
  const geo: Geo = { w: p.w, h: p.h, labels: p.labels };
  const byId = new Map(p.regions.map((r) => [r.id, r]));
  const k = Math.max(p.w, p.h) / 200;
  const parts: Part[] = p.regions.filter((r) => !p.ignored.includes(r.id)).map((r) => ({ id: `z${r.id}`, kind: 'region', d: '', region: r.id }));

  const steps: Step[] = p.steps.map((s) => {
    const d = dmc(s.dmc) ?? nearestDmc(p.regionHex[s.regions[0]] ?? '#888888')[0];
    const rs = tour(s.regions.map((id) => byId.get(id)!).filter(Boolean));
    const numbered = rs.length > 1 && rs.length <= 15;
    const first = rs[0];
    const arrows: string[] = [];
    const slant: string[] = [];
    let start: [number, number] | undefined;

    if (first) {
      const u: Pt = [Math.cos(first.angle), Math.sin(first.angle)];
      const v: Pt = [-u[1], u[0]];
      if (s.stitch === 'saten' || s.stitch === 'largas-cortas') {
        // puntadas a lo ancho (perpendiculares al eje largo)
        for (const r of rs.slice(0, 6)) {
          const ru: Pt = [Math.cos(r.angle), Math.sin(r.angle)];
          const rv: Pt = [-ru[1], ru[0]];
          for (const t of [-0.3, 0, 0.3]) {
            const c = chord(geo, r, [r.centroid[0] + ru[0] * t * r.long, r.centroid[1] + ru[1] * t * r.long], rv[0], rv[1]);
            if (c && Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) > 2) slant.push(seg(c[0], c[1]));
          }
        }
        const c = chord(geo, first, first.centroid, v[0], v[1]);
        start = c ? [f(c[0][0]), f(c[0][1])] : [f(first.centroid[0]), f(first.centroid[1])];
        if (s.stitch === 'saten') {
          const off = Math.max(first.short / 2 + 6 * k, 8 * k);
          const base: Pt = [first.centroid[0] + v[0] * off, first.centroid[1] + v[1] * off];
          const reach = Math.min(first.long * 0.4, 30 * k);
          arrows.push(seg(base, [base[0] + u[0] * reach, base[1] + u[1] * reach]), seg(base, [base[0] - u[0] * reach, base[1] - u[1] * reach]));
        }
      } else if (s.stitch === 'espina') {
        // empieza en el extremo más fino
        const [a, b] = first.ends;
        const tipFirst = widthNear(geo, first, a) <= widthNear(geo, first, b);
        const [s0, s1] = tipFirst ? [a, b] : [b, a];
        start = [f(s0[0]), f(s0[1])];
        const off = first.short / 2 + 6 * k;
        arrows.push(seg([s0[0] + v[0] * off, s0[1] + v[1] * off], [s1[0] * 0.6 + s0[0] * 0.4 + v[0] * off, s1[1] * 0.6 + s0[1] * 0.4 + v[1] * off]));
      } else if (s.stitch === 'nudo') {
        start = [f(first.centroid[0]), f(first.centroid[1])];
      } else {
        const [s0] = startEnd(first);
        start = [f(s0[0]), f(s0[1])];
        const reach = Math.min(Math.max(first.long * 0.35, 10 * k), 28 * k);
        const dir = headingFrom(geo, first, s0, reach);
        const off = first.width / 2 + 5 * k;
        const n: Pt = [-dir[1], dir[0]];
        const a: Pt = [s0[0] + n[0] * off, s0[1] + n[1] * off];
        arrows.push(seg(a, [a[0] + dir[0] * reach, a[1] + dir[1] * reach]));
      }
    }

    const order = numbered
      ? rs.map((r, i) => {
          const dx = r.bbox[0] - 6 * k;
          const dy = r.bbox[1] - 6 * k;
          return { n: i + 1, x: f(Math.max(5 * k, dx)), y: f(Math.max(5 * k, dy)) };
        })
      : undefined;

    const { how, tip } = howFor(s.stitch, rs, mmPerPx, s.strands, numbered);
    const mm = rs.reduce((sum, r) => sum + threadMm(s.stitch, r, mmPerPx, s.strands), 0);
    const q = quantity(mm, s.strands);
    how.push(`Hilo: unos ${q.pieces} trozo${q.pieces === 1 ? '' : 's'} de 40 cm de ${s.strands} hebra${s.strands === 1 ? '' : 's'}.`);

    return {
      id: s.id,
      title: s.title || (findStitch(s.stitch)?.name ?? s.stitch),
      stitch: s.stitch,
      thread: { code: d.code, name: d.name, hex: d.hex },
      strands: s.strands,
      parts: rs.map((r) => `z${r.id}`),
      arrows,
      slant: slant.length ? slant : undefined,
      order,
      start,
      how,
      tip,
    };
  });

  return {
    id: p.id,
    name: p.name,
    blurb: '',
    learn: `Tu patrón, en ${steps.length} pasos. Las sugerencias son orientativas: cámbialas en «Editar» si prefieres otro punto o color.`,
    time: '',
    hoop: hoopFor(p.widthMm, (p.widthMm * p.h) / p.w),
    parts,
    steps,
    raster: { w: p.w, h: p.h, image: p.image, labels: p.labels, widthMm: p.widthMm },
  };
}

/** Ancho de la zona cerca de un punto (para saber qué extremo es la punta). */
function widthNear(g: Geo, r: Region, p: Pt): number {
  const u: Pt = [Math.cos(r.angle), Math.sin(r.angle)];
  const v: Pt = [-u[1], u[0]];
  const t = r.long * 0.15;
  const toward: Pt = [r.centroid[0] - p[0], r.centroid[1] - p[1]];
  const sgn = toward[0] * u[0] + toward[1] * u[1] >= 0 ? 1 : -1;
  const q: Pt = [p[0] + u[0] * t * sgn, p[1] + u[1] * t * sgn];
  const c = chord(g, r, q, v[0], v[1]);
  return c ? Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) : 0;
}

export function hoopFor(wMm: number, hMm: number) {
  const need = Math.max(wMm, hMm) + 40;
  const size = [100, 130, 150, 180, 200, 250, 300].find((s) => s >= need) ?? 300;
  return `Bastidor de ${size / 10} cm`;
}

/** Hilos de un patrón propio: madejas por color. */
export function threadTotals(p: MyPattern) {
  const mmPerPx = p.widthMm / p.w;
  const byId = new Map(p.regions.map((r) => [r.id, r]));
  const out = new Map<string, { dmc: Dmc; skeins: number; pieces: number }>();
  for (const s of p.steps) {
    const d = dmc(s.dmc);
    if (!d) continue;
    const mm = s.regions.reduce((sum, id) => sum + (byId.get(id) ? threadMm(s.stitch, byId.get(id)!, mmPerPx, s.strands) : 0), 0);
    const q = quantity(mm, s.strands);
    const t = out.get(d.code) ?? { dmc: d, skeins: 0, pieces: 0 };
    t.skeins += q.skeins;
    t.pieces += q.pieces;
    out.set(d.code, t);
  }
  return [...out.values()];
}
