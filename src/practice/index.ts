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
  /** region: zona de un patrón propio (imagen), ver `Practice.raster` */
  kind: 'line' | 'fill' | 'loop' | 'dot' | 'region';
  d: string;
  /** id de la zona en `raster.labels` */
  region?: number;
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
  /**
   * Patrón propio: imagen y zonas en píxeles. Las coordenadas de flechas, inicio, etc.
   * van en píxeles de `labels` (w × h) en vez del lienzo de 200 × 200.
   */
  raster?: Raster;
  /** cuánto hilo de cada color (DMC → texto), si se ha calculado */
  amounts?: Record<string, string>;
}

export interface Raster {
  w: number;
  h: number;
  /** imagen original (data URL) */
  image: string;
  /** id de zona por píxel (-1 = fondo) */
  labels: Int32Array;
  /** ancho real en mm */
  widthMm: number;
}

/** Tamaño del lienzo de una práctica y su ancho real en mm. */
export const canvasOf = (p: Practice) => (p.raster ? { w: p.raster.w, h: p.raster.h, mm: p.raster.widthMm } : { w: DESIGN_SIZE, h: DESIGN_SIZE, mm: DESIGN_MM });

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

/**
 * Pétalo u hoja de margarita: bucle desde `from` hasta `to` (distancias desde cx, cy),
 * orientado según `deg` (0 = derecha, 90 = abajo); `w` es el ancho a cada lado.
 */
function petal(cx: number, cy: number, deg: number, from = 8, to = 26, w = 8, id = `petalo-${deg}`): Part & { tipAt: [number, number] } {
  const a = (deg * Math.PI) / 180;
  const u = [Math.cos(a), Math.sin(a)];
  const v = [-u[1], u[0]];
  const at = (along: number, side: number) => pt(cx + u[0] * along + v[0] * side, cy + u[1] * along + v[1] * side);
  return {
    id,
    kind: 'loop',
    d: `M${at(from, 0)}C${at(from + w / 2, w)} ${at(to, w / 2)} ${at(to, 0)}C${at(to, -w / 2)} ${at(from + w / 2, -w)} ${at(from, 0)}Z`,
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

/** Arco de circunferencia en curvas cúbicas (de a0 a a1 grados, en sentido horario si a1 > a0). */
function arc(cx: number, cy: number, r: number, a0: number, a1: number, move = true) {
  const n = Math.ceil(Math.abs(a1 - a0) / 90);
  const step = (a1 - a0) / n;
  const rad = (d: number) => (d * Math.PI) / 180;
  const k = (4 / 3) * Math.tan(rad(step) / 4) * r;
  const p = (d: number) => [cx + r * Math.cos(rad(d)), cy + r * Math.sin(rad(d))];
  let out = move ? `M${pt(p(a0)[0], p(a0)[1])}` : '';
  for (let i = 0; i < n; i++) {
    const s = a0 + i * step;
    const e = s + step;
    const [x0, y0] = p(s);
    const [x1, y1] = p(e);
    out += `C${pt(x0 - k * Math.sin(rad(s)), y0 + k * Math.cos(rad(s)))} ${pt(x1 + k * Math.sin(rad(e)), y1 - k * Math.cos(rad(e)))} ${pt(x1, y1)}`;
  }
  return out;
}
const onCircle = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
];

// --- Corona de hojas ---

const W = { c: [100, 100] as const, r: 58 };
const outerLeaves = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const deg = 270 + i * 45; // empieza arriba
  const [x, y] = onCircle(W.c[0], W.c[1], W.r + 1, deg);
  return petal(x, y, deg - 40, 0.5, 15, 5, `hoja-fuera-${i}`);
});
const innerLeaves = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const deg = 292.5 + i * 45;
  const [x, y] = onCircle(W.c[0], W.c[1], W.r - 1, deg);
  return petal(x, y, deg + 180 + 40, 0.5, 12, 4.5, `hoja-dentro-${i}`);
});
const berries = [0, 1, 2, 3].flatMap((i) => {
  const deg = 337.5 + i * 90;
  const t = (deg * Math.PI) / 180;
  const [x, y] = onCircle(W.c[0], W.c[1], W.r + 4, deg);
  const tx = -Math.sin(t) * 3.2;
  const ty = Math.cos(t) * 3.2;
  const ox = Math.cos(t) * -3.5;
  const oy = Math.sin(t) * -3.5;
  return [
    { id: `baya-${i}-0`, kind: 'dot' as const, d: pt(x, y) },
    { id: `baya-${i}-1`, kind: 'dot' as const, d: pt(x + ox + tx, y + oy + ty) },
    { id: `baya-${i}-2`, kind: 'dot' as const, d: pt(x + ox - tx, y + oy - ty) },
  ];
});

const wreath: Practice = {
  id: 'corona',
  name: 'Corona de hojas',
  blurb: 'Un aro de 6 cm con hojitas y bayas. Para coger soltura repitiendo puntadas iguales.',
  learn: 'Bordar en círculo con punto de tallo, repartir margaritas a la misma distancia y agrupar nudos franceses.',
  time: '1–2 horas',
  hoop: 'Bastidor de 12 a 15 cm',
  parts: [
    { id: 'aro', kind: 'line', d: arc(W.c[0], W.c[1], W.r, 90, 450) },
    ...outerLeaves.map(({ id, kind, d, tie }) => ({ id, kind, d, tie })),
    ...innerLeaves.map(({ id, kind, d, tie }) => ({ id, kind, d, tie })),
    ...berries,
  ],
  steps: [
    {
      id: 'aro',
      title: 'El aro',
      stitch: 'tallo',
      thread: { code: '3051', name: 'Verde gris oscuro', hex: '#5F6648' },
      strands: 2,
      parts: ['aro'],
      arrows: [arc(W.c[0], W.c[1], 80, 100, 165)],
      start: onCircle(W.c[0], W.c[1], W.r, 90),
      how: [
        'Empieza abajo y da la vuelta entera siguiendo la flecha.',
        'En una curva cerrada, puntadas cortas: unos 2–3 mm. Cuanto más cortas, más redondo queda el círculo.',
        'Deja el hilo siempre hacia fuera del círculo. Al llegar al principio, entra justo en el primer agujero para cerrar sin salto.',
      ],
      tip: 'Gira el bastidor poco a poco mientras bordas, para coser siempre en la misma postura cómoda.',
    },
    {
      id: 'hojas-fuera',
      title: 'Hojas de fuera',
      stitch: 'margarita',
      thread: { code: '3347', name: 'Verde amarillento medio', hex: '#71935C' },
      strands: 2,
      parts: outerLeaves.map((l) => l.id),
      arrows: [],
      order: outerLeaves.map((l, i) => ({ n: i + 1, x: l.tipAt[0], y: l.tipAt[1] })),
      start: onCircle(W.c[0], W.c[1], W.r + 1, 270),
      how: [
        'Ocho hojas, todas inclinadas hacia el mismo lado. Cada una sale pegada al aro.',
        'Primero las de arriba, abajo, izquierda y derecha (1, 3, 5, 7); luego las de en medio. Así quedan bien repartidas.',
        'Hojas de 7 mm: un poco más pequeñas que los pétalos de la flor.',
      ],
      tip: 'Si una hoja sale torcida, no pasa nada: la puntadita de sujeción de la punta la puede enderezar un poco.',
    },
    {
      id: 'hojas-dentro',
      title: 'Hojas de dentro',
      stitch: 'margarita',
      thread: { code: '3345', name: 'Verde cazador oscuro', hex: '#1B5915' },
      strands: 2,
      parts: innerLeaves.map((l) => l.id),
      arrows: [],
      start: onCircle(W.c[0], W.c[1], W.r - 1, 292.5),
      how: [
        'Otras ocho hojas, hacia dentro del aro, a medio camino entre las de fuera.',
        'Más cortas que las de fuera (6 mm): dentro del círculo hay menos sitio.',
        'Pasa por detrás de una a otra sin cruzar el centro del aro: se transparentaría.',
      ],
      tip: 'El verde más oscuro da profundidad: parece que estas hojas están detrás.',
    },
    {
      id: 'bayas',
      title: 'Las bayas',
      stitch: 'nudo',
      thread: { code: '321', name: 'Rojo', hex: '#C72B3B' },
      strands: 3,
      parts: berries.map((b) => b.id),
      arrows: [],
      start: onCircle(W.c[0], W.c[1], W.r + 4, 337.5),
      how: [
        'Cuatro grupos de tres nudos, en los huecos entre las hojas de fuera.',
        'Dos vueltas de hilo en cada nudo. Remata por detrás después de cada grupo.',
        'Tres nudos juntos forman un triángulo: uno hacia fuera y dos pegados al aro.',
      ],
      tip: 'Si quieres bayas más gordas, usa 4 hebras en vez de 3, pero sigue con dos vueltas.',
    },
  ],
};

// --- Montañas y lago ---

const sun = { c: [150, 60] as const, r: 15 };

const mountains: Practice = {
  id: 'montanas',
  name: 'Montañas y lago',
  blurb: 'Un paisaje de líneas: montañas nevadas, sol, lago y pájaros. Rellenos pequeños de satén.',
  learn: 'Hilván y punto partido (los dos que faltaban), y el satén en formas distintas: un círculo y picos pequeños.',
  time: '2 horas',
  hoop: 'Bastidor de 15 cm',
  parts: [
    { id: 'lago-1', kind: 'line', d: 'M28 152L118 152' },
    { id: 'lago-2', kind: 'line', d: 'M134 152L182 152' },
    { id: 'lago-3', kind: 'line', d: 'M52 163L168 163' },
    { id: 'lago-4', kind: 'line', d: 'M38 174L128 174' },
    { id: 'montanas', kind: 'line', d: 'M18 140L62 82L84 108L110 64L148 124L170 104L190 140' },
    { id: 'pajaro-1', kind: 'line', d: 'M36 42C39 37 43 37 45 42C47 37 51 37 54 42' },
    { id: 'pajaro-2', kind: 'line', d: 'M60 30C62 27 65 27 66 30C67 27 70 27 72 30' },
    { id: 'pajaro-3', kind: 'line', d: 'M70 52C72 49 74 49 75 52C76 49 78 49 80 52' },
    { id: 'sol', kind: 'fill', d: `${arc(sun.c[0], sun.c[1], sun.r, 0, 360)}Z` },
    { id: 'nieve-1', kind: 'fill', d: 'M62 82L73 95L67 92L62 97L57 92L52.1 95Z' },
    { id: 'nieve-2', kind: 'fill', d: 'M110 64L121.4 82L115 78L109 84L103 78L99.4 82Z' },
  ],
  steps: [
    {
      id: 'lago',
      title: 'El lago',
      stitch: 'hilvan',
      thread: { code: '3325', name: 'Azul bebé claro', hex: '#B8D2E6' },
      strands: 3,
      parts: ['lago-1', 'lago-2', 'lago-3', 'lago-4'],
      arrows: ['M28 182L90 182'],
      start: [28, 152],
      how: [
        'Cuatro líneas de hilván, de izquierda a derecha.',
        'Puntadas de 4 mm con huecos de 2 mm: más largas que los huecos, para que el agua se lea como líneas.',
        'Remata cada línea por detrás y empieza la siguiente: no saltes de una a otra por detrás.',
      ],
      tip: 'Que las puntadas de una línea no queden justo debajo de las de la anterior: desplazadas parecen olas.',
    },
    {
      id: 'montanas',
      title: 'Las montañas',
      stitch: 'partido',
      thread: { code: '931', name: 'Azul antiguo medio', hex: '#6A859E' },
      strands: 2,
      parts: ['montanas'],
      arrows: ['M12 131L34 102'],
      start: [18, 140],
      how: [
        'Una sola línea de izquierda a derecha, con puntadas de 3 mm.',
        'Cada puntada sale por el centro de la anterior, partiendo las dos hebras.',
        'En los picos, haz que una puntada acabe justo en la punta: la siguiente empieza ahí, sin partir, para que el pico quede afilado.',
      ],
      tip: 'Con 2 hebras se ve bien por dónde partir. Si te cuesta, tensa más la tela en el bastidor.',
    },
    {
      id: 'pajaros',
      title: 'Los pájaros',
      stitch: 'atras',
      thread: { code: '3799', name: 'Gris peltre muy oscuro', hex: '#424242' },
      strands: 1,
      parts: ['pajaro-1', 'pajaro-2', 'pajaro-3'],
      arrows: [],
      order: [
        { n: 1, x: 45, y: 31 },
        { n: 2, x: 66, y: 21 },
        { n: 3, x: 87, y: 50 },
      ],
      start: [36, 42],
      how: [
        'Cada pájaro son dos curvas pequeñas: unas 4 puntadas de 2 mm por ala.',
        'Con una sola hebra la línea queda fina, como un dibujo a lápiz.',
        'Remata detrás de cada pájaro: están separados y el hilo oscuro se vería por detrás.',
      ],
      tip: 'Puntadas muy cortas en las alas: con puntadas largas, las curvas salen en picos.',
    },
    {
      id: 'sol',
      title: 'El sol',
      stitch: 'saten',
      thread: { code: '3854', name: 'Dorado otoño medio', hex: '#F2AF68' },
      strands: 2,
      parts: ['sol'],
      arrows: [`M${sun.c[0] + 24} ${sun.c[1]}L${sun.c[0] + 24} ${sun.c[1] - 16}`, `M${sun.c[0] + 24} ${sun.c[1]}L${sun.c[0] + 24} ${sun.c[1] + 16}`],
      slant: [-9, 0, 9].map((dy) => {
        const half = Math.sqrt(sun.r * sun.r - dy * dy);
        return `M${r1(sun.c[0] - half + 1)} ${sun.c[1] + dy}L${r1(sun.c[0] + half - 1)} ${sun.c[1] + dy}`;
      }),
      start: [sun.c[0] - sun.r, sun.c[1]],
      how: [
        'Puntadas horizontales de borde a borde.',
        'Empieza por la del medio (la más larga) y rellena hacia arriba; luego vuelve al medio y rellena hacia abajo.',
        'Cada puntada pegada a la anterior, saliendo siempre por el borde izquierdo y entrando por el derecho.',
      ],
      tip: 'Empezar por el centro mantiene las puntadas rectas: si empiezas por un extremo, se van torciendo.',
    },
    {
      id: 'nieve',
      title: 'La nieve',
      stitch: 'saten',
      thread: { code: '3865', name: 'Blanco invierno', hex: '#F9F7F1' },
      strands: 2,
      parts: ['nieve-1', 'nieve-2'],
      arrows: [],
      slant: ['M58 88L58 93', 'M62 86L62 95', 'M66 88L66 93', 'M105 74L105 80', 'M110 68L110 82', 'M115 74L115 80'],
      start: [62, 82],
      how: [
        'Puntadas verticales, de la cumbre hacia abajo, bordeando la forma de la nieve.',
        'Empieza por la del pico y ve hacia un lado; luego hacia el otro.',
        'El borde de arriba de la nieve tapa la línea de la montaña: entra justo por encima de ella.',
      ],
      tip: 'El blanco transparenta el calco: usa poco rotulador aquí, o borra la marca antes de bordar.',
    },
  ],
};

export const PRACTICES: Practice[] = [flower, wreath, mountains];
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
