/** Punto en la tela de la animación (viewBox 0 0 240 120). */
export type P = readonly [number, number];

/**
 * Lo que se dibuja en un paso:
 * - front: hilo por delante (la puntada que se ve)
 * - back: hilo por detrás (discontinuo, para entender el recorrido)
 * - loop: bucle de hilo (cadeneta, margarita)
 * - knot: nudo francés terminado
 * - needle: la aguja, cuando hace falta verla (nudo francés)
 * - wrap: vueltas de hilo alrededor de la aguja
 * - guide: línea del dibujo calcado en la tela
 */
export type ShapeKind = 'front' | 'back' | 'loop' | 'knot' | 'needle' | 'wrap' | 'guide';

export interface Shape {
  /** identificador único dentro de la animación */
  id: number;
  kind: ShapeKind;
  /** trazado SVG */
  d: string;
  /** otro tono del mismo color (degradados: puntadas largas y cortas) */
  tone?: 'light';
}

export interface Hole {
  p: P;
  n: number;
}

export interface Frame {
  /** lo que se explica en este paso */
  say: string;
  /** todo lo dibujado hasta este paso */
  shapes: Shape[];
  /** ids de las formas nuevas en este paso (se animan) */
  fresh: number[];
  /** agujeros numerados hasta ahora */
  holes: Hole[];
  /** dónde está la aguja: sale por delante (up) o entra (down) */
  needle?: { p: P; up: boolean };
}

export interface Stitch {
  id: string;
  name: string;
  /** otros nombres con los que lo encontrarás */
  aka: string[];
  /** 1 fácil · 2 con algo de práctica · 3 requiere paciencia */
  level: 1 | 2 | 3;
  /** para qué se usa, en una frase */
  use: string;
  /** hebras habituales */
  strands: string;
  frames: Frame[];
  tips: string[];
  mistakes: string[];
}

const line = (a: P, b: P) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;

/**
 * Construye los pasos de una animación: cada `up`/`down` es la aguja saliendo o entrando.
 * Entre un `up` y el `down` siguiente queda una puntada por delante; entre un `down` y el
 * `up` siguiente, el hilo pasa por detrás.
 */
export function frames() {
  const out: Frame[] = [];
  const shapes: Shape[] = [];
  const holes: Hole[] = [];
  let last: { p: P; up: boolean } | null = null;
  let fresh: number[] = [];
  let nextId = 1;

  const hole = (p: P) => {
    const h = holes.find((x) => x.p[0] === p[0] && x.p[1] === p[1]);
    if (h) return h.n;
    holes.push({ p, n: holes.length + 1 });
    return holes.length;
  };
  const push = (say: string, needle?: { p: P; up: boolean }) => {
    const ids = new Set(shapes.map((x) => x.id));
    out.push({ say, shapes: [...shapes], fresh: fresh.filter((id) => ids.has(id)), holes: [...holes], needle });
    fresh = [];
  };
  const add = (kind: ShapeKind, d: string, tone?: 'light') => {
    shapes.push(tone ? { id: nextId, kind, d, tone } : { id: nextId, kind, d });
    fresh.push(nextId++);
  };

  const api = {
    /** la aguja sale por delante en `p` */
    up(p: P, say: string | ((n: number) => string), opts: { front?: string } = {}) {
      if (last && !last.up) add('back', line(last.p, p));
      const n = hole(p);
      if (opts.front) add('front', opts.front);
      last = { p, up: true };
      push(typeof say === 'function' ? say(n) : say, last);
      return api;
    },
    /** la aguja entra en `p`: deja una puntada recta desde donde salió (o la forma `front`) */
    down(p: P, say: string | ((n: number) => string), opts: { front?: string; shape?: ShapeKind } = {}) {
      const n = hole(p);
      if (last?.up) add(opts.shape ?? 'front', opts.front ?? line(last.p, p));
      last = { p, up: false };
      push(typeof say === 'function' ? say(n) : say, last);
      return api;
    },
    /** dibuja algo sin mover la aguja (bucles, vueltas, la aguja…) */
    draw(kind: ShapeKind, d: string) {
      add(kind, d);
      return api;
    },
    /** quita las formas de un tipo (p. ej. la aguja cuando ya se ha sacado) */
    clear(kind: ShapeKind) {
      for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i].kind === kind) shapes.splice(i, 1);
      return api;
    },
    /** quita la última forma dibujada (un bucle flojo que luego se tensa) */
    pop() {
      shapes.pop();
      return api;
    },
    /**
     * Varias puntadas seguidas de golpe (rellenos): cada par es [sale, entra].
     * No numera los agujeros, para no llenar el dibujo de números.
     */
    batch(pairs: [P, P][], say: string, opts: { tone?: 'light' } = {}) {
      for (const [a, b] of pairs) {
        if (last && !last.up) add('back', line(last.p, a));
        add('front', line(a, b), opts.tone);
        last = { p: b, up: false };
      }
      push(say, last ?? undefined);
      return api;
    },
    /** un paso solo de explicación */
    say(text: string) {
      push(text, last ?? undefined);
      return api;
    },
    /** un paso de explicación sin aguja (resultado final) */
    done(text: string) {
      push(text);
      return api;
    },
    build: () => out,
  };
  return api;
}
