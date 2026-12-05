/**
 * Prácticas guiadas: un dibujo sencillo dividido en partes, y los pasos para bordarlo.
 * Los dibujos se definen en un lienzo de 200 × 200 que equivale a 10 × 10 cm de tela
 * (1 unidad = 0,5 mm), para poder imprimirlos o calcarlos a tamaño real.
 */

export const DESIGN_SIZE = 200;
export const DESIGN_MM = 100;

export interface Thread {
  code: string;
  name: string;
  hex: string;
}

/**
 * Una parte del dibujo:
 * - line: se borda siguiendo la línea
 * - fill: forma cerrada que se rellena (satén)
 * - loop: pétalo de margarita (bucle cerrado + puntada de sujeción en `tie`)
 * - dot: nudo francés en `d` = «x y»
 */
export interface Part {
  id: string;
  kind: 'line' | 'fill' | 'loop' | 'dot';
  d: string;
  /** puntadita que sujeta el bucle de la margarita */
  tie?: string;
}

export interface Step {
  id: string;
  title: string;
  /** id del punto de la biblioteca */
  stitch: string;
  thread: Thread;
  strands: number;
  /** partes del dibujo que se bordan en este paso */
  parts: string[];
  /** flechas de dirección (trazados SVG; la punta va al final) */
  arrows: string[];
  /** números de orden junto a las partes, si importa el orden */
  order?: { n: number; x: number; y: number }[];
  /** líneas finas que indican la inclinación de las puntadas (satén) */
  slant?: string[];
  /** dónde sacar la aguja por primera vez */
  start?: [number, number];
  how: string[];
  tip?: string;
}

export interface Practice {
  id: string;
  name: string;
  /** frase corta para la lista */
  blurb: string;
  /** qué aprenderás */
  learn: string;
  /** tiempo aproximado */
  time: string;
  /** tamaño del bastidor recomendado */
  hoop: string;
  parts: Part[];
  steps: Step[];
}

const T = {
  brown: { code: '433', name: 'Marrón medio', hex: '#7A451F' },
  stem: { code: '987', name: 'Verde bosque oscuro', hex: '#587141' },
  leaf: { code: '988', name: 'Verde bosque medio', hex: '#738B5B' },
  tendril: { code: '989', name: 'Verde bosque', hex: '#8DA675' },
  rose: { code: '3354', name: 'Rosa empolvado claro', hex: '#E4A6AC' },
  yellow: { code: '725', name: 'Topacio medio claro', hex: '#FFC840' },
} satisfies Record<string, Thread>;

const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (x: number, y: number) => `${r1(x)} ${r1(y)}`;

/** Pétalo de margarita: bucle desde cerca del centro hasta la punta, orientado según `deg`. */
function petal(cx: number, cy: number, deg: number, from = 8, to = 26): Part & { tipAt: [number, number] } {
  const a = (deg * Math.PI) / 180;
  const u = [Math.cos(a), Math.sin(a)];
  const v = [-u[1], u[0]];
  const at = (along: number, side: number) => pt(cx + u[0] * along + v[0] * side, cy + u[1] * along + v[1] * side);
  return {
    id: `petalo-${deg}`,
    kind: 'loop',
    d: `M${at(from, 0)}C${at(from + 4, 8)} ${at(to, 4)} ${at(to, 0)}C${at(to, -4)} ${at(from + 4, -8)} ${at(from, 0)}Z`,
    tie: `M${at(to, 0)}L${at(to + 3.5, 0)}`,
    tipAt: [cx + u[0] * (to + 9), cy + u[1] * (to + 9)],
  };
}

const C = [100, 72] as const;
// Cinco pétalos repartidos (cada 72°), con el hueco abajo para que entre el tallo
const petals = [270, 342, 54, 126, 198].map((d) => petal(C[0], C[1], d));

const flower: Practice = {
  id: 'flor',
  name: 'Flor silvestre',
  blurb: 'Una flor pequeña con tallo, hojas y un zarcillo: seis puntos básicos en 10 × 10 cm.',
  learn: 'Punto atrás, tallo, cadeneta, margarita, satén y nudo francés: lo que necesitas para la mayoría de patrones florales.',
  time: '2–3 horas, en varias sesiones',
  hoop: 'Bastidor de 15 cm',
  parts: [
    { id: 'suelo', kind: 'line', d: 'M45 170C70 166 90 172 110 168C130 164 145 170 158 167' },
    { id: 'tallo', kind: 'line', d: 'M100 169C97 145 104 115 100 84' },
    { id: 'zarcillo', kind: 'line', d: 'M100 118C82 120 64 114 60 102C57 92 66 87 71 92C75 96 70 101 66 98' },
    ...petals.map(({ id, kind, d, tie }) => ({ id, kind, d, tie })),
    { id: 'hoja-izq', kind: 'fill', d: 'M99 148C90 134 78 128 62 130C70 143 84 150 99 148Z' },
    { id: 'hoja-der', kind: 'fill', d: 'M101 122C110 110 124 105 140 108C132 121 116 126 101 122Z' },
    { id: 'nudo-0', kind: 'dot', d: pt(C[0], C[1]) },
    ...[0, 1, 2, 3, 4].map((i) => {
      const a = ((i * 72 - 90) * Math.PI) / 180;
      return { id: `nudo-${i + 1}`, kind: 'dot' as const, d: pt(C[0] + Math.cos(a) * 4.2, C[1] + Math.sin(a) * 4.2) };
    }),
  ],
  steps: [
    {
      id: 'suelo',
      title: 'El suelo',
      stitch: 'atras',
      thread: T.brown,
      strands: 2,
      parts: ['suelo'],
      arrows: ['M48 180L155 177'],
      start: [45, 170],
      how: [
        'Empieza por el extremo izquierdo de la línea del suelo.',
        'Puntadas de unos 3 mm (6 por cada 2 cm). En las curvas, hazlas un poco más cortas.',
        'Al acabar, remata por detrás pasando la aguja bajo 3 o 4 puntadas.',
      ],
      tip: 'Es la línea más fácil: úsala para coger el ritmo y la tensión del hilo.',
    },
    {
      id: 'tallo',
      title: 'El tallo',
      stitch: 'tallo',
      thread: T.stem,
      strands: 3,
      parts: ['tallo'],
      arrows: ['M110 160C113 140 113 118 109 96'],
      start: [100, 169],
      how: [
        'Empieza abajo, junto al suelo, y sube hacia la flor.',
        'Deja el hilo siempre del mismo lado (a la derecha de la aguja) en todas las puntadas.',
        'Acaba justo debajo del centro de la flor: los pétalos taparán el final.',
      ],
      tip: 'Con 3 hebras el cordón queda más grueso que el suelo: así el tallo destaca.',
    },
    {
      id: 'zarcillo',
      title: 'El zarcillo',
      stitch: 'cadeneta',
      thread: T.tendril,
      strands: 2,
      parts: ['zarcillo'],
      arrows: ['M96 126C80 128 60 122 53 104'],
      start: [100, 118],
      how: [
        'Sal pegado al tallo y avanza hacia la espiral.',
        'Eslabones de 3 mm. En la espiral, más pequeños (2 mm) para que la curva quede redonda.',
        'Termina con una puntadita sobre el último bucle para que no se suelte.',
      ],
      tip: 'No tires del bucle hasta el fondo: cada eslabón debe quedar redondito, no aplastado.',
    },
    {
      id: 'petalos',
      title: 'Los pétalos',
      stitch: 'margarita',
      thread: T.rose,
      strands: 3,
      parts: petals.map((p) => p.id),
      arrows: [],
      order: petals.map((p, i) => ({ n: i + 1, x: p.tipAt[0], y: p.tipAt[1] })),
      start: [C[0], C[1] - 8],
      how: [
        'Cada pétalo es una puntada de margarita: sal cerca del centro, entra en el mismo agujero y saca la aguja en la punta del pétalo, con el bucle bajo la aguja.',
        'Sujeta el bucle con una puntadita en la punta.',
        'Sigue el orden de los números, como las agujas del reloj, y vuelve siempre por detrás al centro.',
      ],
      tip: 'Deja un pequeño hueco libre en el centro: ahí irán los nudos amarillos.',
    },
    {
      id: 'hojas',
      title: 'Las hojas',
      stitch: 'saten',
      thread: T.leaf,
      strands: 2,
      parts: ['hoja-izq', 'hoja-der'],
      arrows: ['M64 125C80 122 92 131 100 141', 'M139 102C126 100 112 106 104 116'],
      slant: ['M74 128L70 140', 'M84 132L80 145', 'M93 140L90 148', 'M128 106L126 118', 'M117 109L114 122', 'M108 114L106 123'],
      start: [62, 130],
      how: [
        'Empieza en la punta de la hoja y ve hacia el tallo.',
        'Puntadas paralelas, una pegada a la otra, siguiendo la inclinación de las líneas azules.',
        'Sal siempre por el mismo borde y entra por el contrario: por detrás también queda cubierto.',
      ],
      tip: 'Si te cuesta un borde limpio, haz antes un contorno en punto partido y borda el satén por encima.',
    },
    {
      id: 'centro',
      title: 'El centro',
      stitch: 'nudo',
      thread: T.yellow,
      strands: 3,
      parts: ['nudo-0', 'nudo-1', 'nudo-2', 'nudo-3', 'nudo-4', 'nudo-5'],
      arrows: [],
      start: [C[0], C[1]],
      how: [
        'Seis nudos franceses: uno en el centro y cinco alrededor, juntitos.',
        'Dos vueltas de hilo alrededor de la aguja en cada nudo.',
        'Entra muy cerca de donde saliste, pero no en el mismo agujero, o el nudo se colará por él.',
      ],
      tip: 'Es lo último: los nudos se aplastan fácilmente con el bastidor, así que no los muevas encima.',
    },
  ],
};

export const PRACTICES: Practice[] = [flower];
export const practice = (id: string) => PRACTICES.find((p) => p.id === id);

/** Hilos que necesitas para una práctica, sin repetir. */
export function threadsOf(p: Practice): { thread: Thread; strands: number; steps: string[] }[] {
  const out = new Map<string, { thread: Thread; strands: number; steps: string[] }>();
  for (const s of p.steps) {
    const t = out.get(s.thread.code) ?? { thread: s.thread, strands: s.strands, steps: [] };
    t.steps.push(s.title);
    out.set(s.thread.code, t);
  }
  return [...out.values()];
}
