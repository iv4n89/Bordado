import { frames, type P, type Stitch } from './model';

// Todas las animaciones se dibujan en un trozo de tela de 240 × 120.

/** Puntada del punto de tallo: algo inclinada, para que se vea el cordón. */
const rope = (a: number, b: number) => `M${a} 62.5L${b} 57.5`;

/** Bucle cerrado de cadeneta, de `a` hasta pasado `b` (donde lo sujeta la siguiente puntada). */
const chainLoop = (a: number, b: number) => `M${a} 60C${a + 6} 49 ${b + 7} 50 ${b + 7} 60C${b + 7} 70 ${a + 6} 71 ${a} 60`;
/** Bucle todavía flojo, antes de tirar. */
const looseLoop = (a: number, b: number) => `M${a} 60C${a + 4} 36 ${b + 22} 34 ${b + 18} 60C${b + 15} 82 ${a + 4} 84 ${a} 60`;

/** Óvalo (hoja) del satén: bordes superior e inferior en x. */
const leaf = { cx: 120, cy: 60, rx: 72, ry: 27 };
const edge = (x: number, sign: 1 | -1) => {
  const t = (x - leaf.cx) / leaf.rx;
  return leaf.cy + sign * leaf.ry * Math.sqrt(Math.max(0, 1 - t * t));
};
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Puntada de satén inclinada: sale arriba en x, entra abajo un poco más a la derecha. */
const satin = (x: number): [P, P] => [
  [x, r1(edge(x, -1))],
  [x + 10, r1(edge(x + 10, 1))],
];

export const STITCHES: Stitch[] = [
  {
    id: 'hilvan',
    name: 'Punto de hilván',
    aka: ['punto recto', 'punto corrido', 'running stitch'],
    level: 1,
    use: 'Líneas discontinuas, bordes sencillos y para marcar. Es el punto más fácil: empieza por aquí.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M22 60L218 60')
      .up([30, 60], (n) => `Saca la aguja por ${n}, desde detrás de la tela, al principio de la línea.`)
      .down([60, 60], (n) => `Entra por ${n}: una puntada de unos 3–4 mm.`)
      .up([90, 60], (n) => `Por detrás, avanza el mismo largo y saca la aguja por ${n}. El hueco mide lo mismo que la puntada.`)
      .down([120, 60], (n) => `Entra por ${n}: otra puntada igual.`)
      .up([150, 60], 'Sale otra vez, dejando el mismo hueco…')
      .down([180, 60], '…y entra. Repite hasta el final de la línea.')
      .done('Resultado: una línea discontinua, con puntadas y huecos iguales.')
      .build(),
    tips: [
      'Puntadas y huecos del mismo largo, de unos 3–4 mm.',
      'Lleva la aguja siempre recta: sale perpendicular a la tela y entra perpendicular.',
    ],
    mistakes: ['Puntadas de tamaños distintos: si te cuesta, marca guías con el rotulador.', 'Tirar demasiado: la tela se frunce.'],
  },
  {
    id: 'atras',
    name: 'Punto atrás',
    aka: ['pespunte', 'backstitch'],
    level: 1,
    use: 'Contornos y líneas finas y continuas: letras, detalles, perfiles.',
    strands: '1 hebra para detalles finos, 2 para líneas normales',
    frames: frames()
      .draw('guide', 'M22 60L218 60')
      .up([60, 60], (n) => `Saca la aguja por ${n}, una puntada por delante del principio de la línea.`)
      .down([30, 60], (n) => `Vuelve hacia atrás y entra por ${n}, al principio de la línea.`)
      .up([90, 60], (n) => `Por detrás, avanza dos puntadas y saca la aguja por ${n}.`)
      .down([60, 60], (n) => `Vuelve a entrar por ${n}: el mismo agujero donde acaba la puntada anterior.`)
      .up([120, 60], 'Otra vez: por detrás avanzas dos puntadas…')
      .down([90, 60], '…y por delante retrocedes una, hasta el agujero de la anterior.')
      .up([150, 60], 'Repite: sale una puntada por delante…')
      .down([120, 60], '…y entra en el agujero anterior.')
      .done('Resultado: una línea continua. Por delante se ven puntadas pegadas; por detrás, el doble de largas.')
      .build(),
    tips: [
      'Puntadas más cortas en las curvas (2–3 mm); en las rectas pueden ser algo más largas.',
      'Entra siempre justo en el agujero de la puntada anterior: así no quedan huecos.',
    ],
    mistakes: ['Dejar huecos: el agujero tiene que ser compartido.', 'Puntadas largas en curvas: salen picos.'],
  },
  {
    id: 'tallo',
    name: 'Punto de tallo',
    aka: ['punto cordón', 'stem stitch'],
    level: 1,
    use: 'Tallos, ramas, letras y contornos curvos: hace un cordoncito retorcido.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M22 60L218 60')
      .up([30, 60], (n) => `Saca la aguja por ${n}, al principio de la línea.`)
      .down([70, 60], (n) => `Entra por ${n}, una puntada más adelante (unos 5 mm).`, { front: rope(30, 70) })
      .up([50, 60], (n) => `Saca la aguja por ${n}: a mitad de la puntada, pegada a ella, con el hilo por debajo de la aguja.`)
      .down([90, 60], (n) => `Entra por ${n}: otra puntada del mismo largo.`, { front: rope(50, 90) })
      .up([70, 60], (n) => `Sal por ${n}, a mitad de la última puntada. El hilo, siempre del mismo lado: por debajo.`)
      .down([110, 60], 'Entra una puntada más adelante.', { front: rope(70, 110) })
      .up([90, 60], 'Sal otra vez a mitad de la última puntada…')
      .down([130, 60], '…y entra. Cada puntada monta sobre la mitad de la anterior.', { front: rope(90, 130) })
      .done('Resultado: un cordón retorcido. Va genial en curvas.')
      .build(),
    tips: [
      'El hilo siempre del mismo lado de la aguja (por ejemplo, siempre por debajo). Si lo cambias, el cordón se retuerce al revés.',
      'En curvas cerradas, puntadas más cortas.',
    ],
    mistakes: ['Cambiar el hilo de lado a mitad de línea.', 'Puntadas largas en curvas: la línea queda a trozos rectos.'],
  },
  {
    id: 'partido',
    name: 'Punto partido',
    aka: ['split stitch'],
    level: 1,
    use: 'Contornos suaves y como base del satén: le da un borde limpio y algo de relieve.',
    strands: '2 hebras (con número par se parte mejor)',
    frames: frames()
      .draw('guide', 'M22 60L218 60')
      .up([30, 60], (n) => `Saca la aguja por ${n}.`)
      .down([70, 60], (n) => `Entra por ${n}: una puntada de unos 5 mm.`)
      .up([50, 60], (n) => `Saca la aguja por ${n}, justo por el centro de la puntada: atraviesa el hilo y sepáralo en dos.`)
      .down([90, 60], (n) => `Entra por ${n}, una puntada más adelante.`)
      .up([70, 60], 'Sal otra vez por el centro de la última puntada, partiéndola.')
      .down([110, 60], 'Entra una puntada más adelante y repite.')
      .done('Resultado: una línea que parece una cadenita muy fina.')
      .build(),
    tips: ['Sal exactamente por el centro de la puntada anterior, entre las hebras.', 'Con 2 hebras es fácil ver por dónde partir.'],
    mistakes: ['Salir al lado de la puntada en vez de por el medio: se convierte en punto de tallo.'],
  },
  {
    id: 'cadeneta',
    name: 'Cadeneta',
    aka: ['punto de cadena', 'chain stitch'],
    level: 2,
    use: 'Líneas gruesas y decorativas, y rellenos en espiral.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M22 60L218 60')
      .up([40, 60], (n) => `Saca la aguja por ${n}.`)
      .down([40, 60], 'Vuelve a entrar por el mismo agujero sin tirar del todo: queda un bucle por delante.', { shape: 'loop', front: looseLoop(40, 75) })
      .up([75, 60], (n) => `Saca la punta por ${n}, por dentro del bucle, y pasa el hilo por debajo de la punta.`)
      .pop()
      .draw('loop', chainLoop(40, 75))
      .say('Tira con suavidad: el bucle se cierra alrededor del hilo. Primer eslabón.')
      .down([75, 60], 'Entra otra vez por el mismo agujero, por dentro del eslabón, dejando otro bucle.', { shape: 'loop', front: looseLoop(75, 110) })
      .up([110, 60], (n) => `Saca la punta por ${n}, dentro del bucle nuevo.`)
      .pop()
      .draw('loop', chainLoop(75, 110))
      .say('Tira suave: segundo eslabón.')
      .down([110, 60], 'Una vez más: entra por dentro del eslabón…', { shape: 'loop', front: looseLoop(110, 145) })
      .up([145, 60], '…y sal más adelante, dentro del bucle.')
      .pop()
      .draw('loop', chainLoop(110, 145))
      .say('Tercer eslabón.')
      .down([155, 60], 'Para acabar, entra justo al otro lado del último bucle: una puntadita que lo sujeta.')
      .done('Resultado: una cadena de eslabones.')
      .build(),
    tips: [
      'Tira suave: los eslabones deben quedar redondeados, no aplastados.',
      'Entra siempre por dentro del último eslabón, por el mismo agujero por el que saliste.',
      'Acaba siempre con una puntadita que sujete el último bucle.',
    ],
    mistakes: ['Entrar fuera del eslabón: la cadena se suelta.', 'Olvidar la puntada final: el último bucle se deshace.'],
  },
  {
    id: 'margarita',
    name: 'Punto margarita',
    aka: ['cadeneta suelta', 'lazy daisy'],
    level: 2,
    use: 'Pétalos y hojitas sueltas.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M120 94C104 84 106 38 120 32C134 38 136 84 120 94')
      .up([120, 92], (n) => `Saca la aguja por ${n}, en la base del pétalo (la parte que va hacia el centro de la flor).`)
      .down([120, 92], 'Vuelve a entrar por el mismo agujero sin tirar del todo: deja un bucle.', {
        shape: 'loop',
        front: 'M120 92C92 80 96 20 120 18C144 20 148 80 120 92',
      })
      .up([120, 42], (n) => `Saca la punta por ${n}, en la punta del pétalo, por dentro del bucle y con el hilo por debajo.`)
      .pop()
      .draw('loop', 'M120 92C108 82 110 38 120 36C130 38 132 82 120 92')
      .say('Tira suave hasta que el bucle tenga forma de pétalo. Sin apretar: se quedaría como un palito.')
      .down([120, 32], (n) => `Entra por ${n}, justo al otro lado del bucle: una puntadita que lo sujeta.`)
      .done('Un pétalo terminado. Repítelo alrededor de un centro y tendrás una flor.')
      .build(),
    tips: [
      'Reparte los pétalos: primero arriba, abajo, izquierda y derecha, y luego rellena entre medias.',
      'Una puntadita de sujeción más larga hace un pétalo más alargado.',
    ],
    mistakes: ['Apretar el bucle: el pétalo pierde la forma.', 'Volver a entrar lejos del agujero de salida: el pétalo queda torcido.'],
  },
  {
    id: 'saten',
    name: 'Punto de satén',
    aka: ['punto lleno', 'satin stitch'],
    level: 3,
    use: 'Rellenar formas pequeñas con un acabado liso: hojas, pétalos, letras.',
    strands: '1 o 2 hebras',
    frames: frames()
      .draw('guide', `M${leaf.cx - leaf.rx} ${leaf.cy}A${leaf.rx} ${leaf.ry} 0 1 0 ${leaf.cx + leaf.rx} ${leaf.cy}A${leaf.rx} ${leaf.ry} 0 1 0 ${leaf.cx - leaf.rx} ${leaf.cy}`)
      .up(satin(116)[0], (n) => `Empieza por el centro de la forma: saca la aguja por ${n}, en el borde de arriba.`)
      .down(satin(116)[1], (n) => `Entra por ${n}, en el borde de abajo: la primera puntada marca el ángulo de todas.`)
      .up(satin(122)[0], (n) => `Por detrás vuelve arriba y saca la aguja por ${n}, pegada a la primera.`)
      .down(satin(122)[1], (n) => `Entra por ${n}, junto a la puntada anterior: paralelas y sin dejar ver la tela.`)
      .batch(
        [128, 134, 140, 146, 152, 158, 164, 170, 176].map(satin),
        'Sigue así hacia la punta, siempre con el mismo ángulo y siempre saliendo por arriba.',
      )
      .batch(
        [110, 104, 98, 92, 86, 80, 74, 68, 62].map(satin),
        'Vuelve al centro por detrás y rellena la otra mitad hacia la otra punta.',
      )
      .done('Resultado: una superficie lisa y brillante. Si se ve tela entre puntadas, añade alguna en el hueco.')
      .build(),
    tips: [
      'Empieza por el centro o por la parte más ancha, y ve hacia las puntas: controlas mejor el ángulo.',
      'Antes, contornea la forma con punto partido y cubre ese contorno con el satén: los bordes salen limpios y con relieve.',
      'Puntadas de menos de 1 cm. Para formas más grandes hay otros rellenos (puntadas largas y cortas).',
    ],
    mistakes: [
      'Puntadas demasiado largas: se aflojan y se enganchan.',
      'Cambiar el ángulo sin querer: dibuja unas líneas guía con el rotulador.',
      'Tirar fuerte: la tela se arruga dentro de la forma.',
    ],
  },
  {
    id: 'nudo',
    name: 'Nudo francés',
    aka: ['french knot'],
    level: 3,
    use: 'Puntitos: centros de flor, ojos, textura.',
    strands: '2 o 3 hebras (más hebras = nudo más grande)',
    frames: frames()
      .up([120, 60], (n) => `Saca la aguja por ${n}, donde quieres el nudo.`)
      .draw('needle', 'M92 46L170 46')
      .say('Pon la aguja tumbada delante del hilo, con la punta hacia la izquierda.')
      .draw('wrap', 'M120 60C124 56 128 40 131 40C135 40 136 52 131 52C127 52 128 40 136 40C141 40 141 52 137 52C133 52 136 44 146 46')
      .say('Con la otra mano, tensa el hilo y enróllalo 2 veces alrededor de la aguja.')
      .clear('needle')
      .clear('wrap')
      .draw('wrap', 'M120 60C121 54 121 50 124 49C128 48 128 56 124 56C121 56 122 46 126 46C130 46 130 54 127 54')
      .draw('needle', 'M125 58L125 4')
      .say('Sin soltar el hilo, clava la punta muy cerca de 1, pero no en el mismo agujero (el nudo se colaría).')
      .clear('needle')
      .clear('wrap')
      .down([125, 60], 'Mantén el hilo tenso mientras tiras de la aguja por detrás; suéltalo al final. El nudo baja hasta la tela.', {
        shape: 'knot',
        front: 'M117 59a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0',
      })
      .done('Un nudo francés. Para nudos más grandes usa más hebras, no más vueltas.')
      .build(),
    tips: [
      'Mantén el hilo tenso con la otra mano hasta que la aguja haya pasado del todo.',
      'Entra muy cerca de donde saliste, nunca en el mismo agujero.',
      'Para un nudo más grande, más hebras en vez de más vueltas (2 vueltas suelen bastar).',
    ],
    mistakes: [
      'Hilo flojo al tirar: sale un lío de hilo en vez de un nudo.',
      'Entrar por el mismo agujero: el nudo se va por detrás.',
      'Demasiadas vueltas: el nudo queda deshilachado.',
    ],
  },
];

export const stitch = (id: string) => STITCHES.find((s) => s.id === id);
