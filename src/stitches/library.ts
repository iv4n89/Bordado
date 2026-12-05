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

const BASE: Stitch[] = [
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

// --- Puntos nuevos ---

/** Bucle flojo entre a y b, abombado hacia `dx`, `dy` (antes de tirar). */
const sag = (a: P, b: P, dx: number, dy: number) => `M${a[0]} ${a[1]}C${a[0] + dx} ${a[1] + dy} ${b[0] + dx} ${b[1] + dy} ${b[0]} ${b[1]}`;
/** V tensada: de a a la punta c y de ahí a b. */
const vee = (a: P, c: P, b: P) => `M${a[0]} ${a[1]}L${c[0]} ${c[1]}L${b[0]} ${b[1]}`;

/** Hoja de la espina de pez: punta a la izquierda (40, 60), base a la derecha (200, 60). */
const fish = { cx: 120, cy: 60, rx: 80, ry: 28 };
const fishEdge = (x: number, sign: 1 | -1) => {
  const t = (x - fish.cx) / fish.rx;
  return r1(fish.cy + sign * fish.ry * Math.sqrt(Math.max(0, 1 - t * t)));
};

/** Espiral de hilo enrollada en la aguja, de x0 hacia la izquierda, `n` vueltas. */
const coil = (x0: number, n: number) => {
  let d = `M${x0} 60`;
  for (let i = 0; i < n; i++) {
    const x = x0 - i * 4;
    d += `C${x + 1} 49 ${x - 3} 49 ${x - 3} 60C${x - 3} 71 ${x - 1} 71 ${x - 4} 62`;
  }
  return `${d}C${x0 - n * 4 - 4} 70 ${x0 - n * 4 - 2} 86 ${x0 - n * 4 - 6} 100`;
};

const MORE: Stitch[] = [
  {
    id: 'lanzado',
    name: 'Punto lanzado',
    aka: ['puntada recta', 'straight stitch'],
    level: 1,
    use: 'Puntadas sueltas: hierba, rayos de sol, pestañas, estrellas. La puntada más simple que existe.',
    strands: '1 a 3 hebras, según lo grueso que quieras el trazo',
    frames: frames()
      .up([120, 92], (n) => `Saca la aguja por ${n}.`)
      .down([120, 28], (n) => `Entra por ${n}: una sola puntada recta, del largo que quieras. Eso es el punto lanzado.`)
      .up([126, 92], (n) => `Por detrás, vuelve abajo y sal por ${n}, al lado de la primera.`)
      .down([158, 38], (n) => `Entra por ${n}, inclinada hacia la derecha.`)
      .up([114, 92], 'Sal otra vez abajo, al otro lado…')
      .down([82, 38], '…y entra inclinada hacia la izquierda.')
      .batch(
        [
          [[132, 94], [180, 66]],
          [[108, 94], [60, 66]],
        ],
        'Añade más puntadas en abanico, cada una con su largo y su ángulo.',
      )
      .done('Resultado: un manojo de hierba. Con puntadas cruzadas por el centro haces estrellas.')
      .build(),
    tips: [
      'Puntadas de menos de 1 cm: las largas se aflojan y se enganchan.',
      'Varía el largo y el ángulo para que la hierba parezca natural.',
      'Muy útil para detalles: unas pocas puntadas lanzadas dan vida a un dibujo.',
    ],
    mistakes: ['Tirar demasiado: la tela se frunce entre puntadas.', 'Puntadas largas y sueltas por detrás: remata cada grupo.'],
  },
  {
    id: 'mosca',
    name: 'Punto de mosca',
    aka: ['fly stitch', 'punto en Y'],
    level: 2,
    use: 'Una «V» sujeta con una puntadita: ramitas, hojas en espiga, picos de pájaro. Apilando varias sale una rama.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M120 14L120 112')
      .up([92, 18], (n) => `Saca la aguja por ${n}, arriba a la izquierda.`)
      .down([148, 18], (n) => `Entra por ${n}, a la misma altura, sin tirar del todo: queda un bucle colgando.`, {
        shape: 'loop',
        front: sag([92, 18], [148, 18], 6, 40),
      })
      .up([120, 42], (n) => `Saca la aguja por ${n}, en el centro y más abajo, por dentro del bucle.`)
      .pop()
      .draw('loop', vee([92, 18], [120, 42], [148, 18]))
      .say('Tira suave: el bucle se convierte en una V.')
      .down([120, 54], (n) => `Entra por ${n}, justo debajo: la puntadita sujeta la V. Ya tienes una Y.`)
      .up([94, 52], (n) => `Para hacer una rama, sal por ${n}, un poco más abajo y más cerrado…`)
      .down([146, 52], (n) => `…entra por ${n} dejando otro bucle…`, { shape: 'loop', front: sag([94, 52], [146, 52], 6, 36) })
      .up([120, 76], (n) => `…y sal por ${n}, dentro del bucle.`)
      .pop()
      .draw('loop', vee([94, 52], [120, 76], [146, 52]))
      .down([120, 88], (n) => `Sujeta con una puntadita en ${n}.`)
      .done('Resultado: dos «Y» seguidas, como una ramita. Con más, una espiga o una hoja.')
      .build(),
    tips: [
      'La puntadita de sujeción decide la forma: corta para una V, larga para una Y con «tallo».',
      'Para una hoja, empieza arriba con una puntada recta en la punta y apila moscas cada vez más abiertas.',
    ],
    mistakes: ['Sacar la aguja fuera del bucle en 3: la V no queda sujeta.', 'Apretar el bucle: la V se cierra y queda como una línea.'],
  },
  {
    id: 'pluma',
    name: 'Punto de pluma',
    aka: ['feather stitch', 'punto de espiga abierto'],
    level: 2,
    use: 'Una línea en zigzag de bucles abiertos: ramas, algas, bordes decorativos y uniones de tela.',
    strands: '2 o 3 hebras',
    frames: frames()
      .draw('guide', 'M22 46L218 46M22 60L218 60')
      .up([40, 32], (n) => `Saca la aguja por ${n}.`)
      .down([40, 60], (n) => `Entra por ${n}, a la misma altura que 1, sin tirar: deja un bucle.`, { shape: 'loop', front: sag([40, 32], [40, 60], 34, 0) })
      .up([62, 46], (n) => `Saca la aguja por ${n}, más adelante y entre las dos, por dentro del bucle.`)
      .pop()
      .draw('loop', vee([40, 32], [62, 46], [40, 60]))
      .say('Tira suave: primera V, abierta hacia atrás.')
      .down([62, 74], (n) => `Ahora hacia el otro lado: entra por ${n}, debajo de donde saliste, dejando otro bucle.`, {
        shape: 'loop',
        front: sag([62, 46], [62, 74], 34, 0),
      })
      .up([84, 60], (n) => `Sal por ${n}, más adelante y en medio, por dentro del bucle.`)
      .pop()
      .draw('loop', vee([62, 46], [84, 60], [62, 74]))
      .say('Segunda V: cada una cuelga de la anterior, alternando arriba y abajo.')
      .down([84, 32], 'Otra vez hacia arriba: entra al otro lado, dejando bucle…', { shape: 'loop', front: sag([84, 60], [84, 32], 34, 0) })
      .up([106, 46], '…y sal más adelante, dentro del bucle.')
      .pop()
      .draw('loop', vee([84, 60], [106, 46], [84, 32]))
      .down([106, 74], 'Y hacia abajo…', { shape: 'loop', front: sag([106, 46], [106, 74], 34, 0) })
      .up([128, 60], '…saliendo dentro del bucle.')
      .pop()
      .draw('loop', vee([106, 46], [128, 60], [106, 74]))
      .down([140, 60], 'Para acabar, una puntadita al otro lado del último bucle lo sujeta.')
      .done('Resultado: una rama en zigzag. Las tres líneas guía (arriba, centro, abajo) mantienen el ancho igual.')
      .build(),
    tips: [
      'Dibuja tres líneas paralelas como guía: los bucles salen en las de fuera y las puntas en la del centro.',
      'Mantén siempre la misma distancia entre puntadas: el ritmo es lo que lo hace bonito.',
      'Dos V seguidas hacia el mismo lado antes de cambiar dan una rama más tupida.',
    ],
    mistakes: ['Olvidar pasar el hilo bajo la punta de la aguja: el bucle no se forma.', 'No sujetar el último bucle: se deshace la línea.'],
  },
  {
    id: 'espina',
    name: 'Espina de pez',
    aka: ['fishbone stitch', 'punto de hoja'],
    level: 3,
    use: 'Rellenar hojas con un nervio central marcado. Más fácil de dejar bonito que el satén.',
    strands: '1 o 2 hebras',
    frames: frames()
      .draw('guide', `M${fish.cx - fish.rx} ${fish.cy}A${fish.rx} ${fish.ry} 0 1 0 ${fish.cx + fish.rx} ${fish.cy}A${fish.rx} ${fish.ry} 0 1 0 ${fish.cx - fish.rx} ${fish.cy}`)
      .draw('guide', `M${fish.cx - fish.rx} ${fish.cy}L${fish.cx + fish.rx} ${fish.cy}`)
      .up([40, 60], (n) => `Saca la aguja por ${n}, en la punta de la hoja.`)
      .down([60, 60], (n) => `Entra por ${n}, sobre el nervio central: una puntada recta corta.`)
      .up([48, fishEdge(48, -1)], (n) => `Sal por ${n}, en el borde de arriba, al lado de la punta.`)
      .down([74, 64], (n) => `Entra por ${n}: cruza el nervio y entra justo pasado, un poquito por debajo.`)
      .up([48, fishEdge(48, 1)], (n) => `Sal por ${n}, en el borde de abajo, frente a la de arriba.`)
      .down([74, 56], (n) => `Entra por ${n}, justo por encima del nervio: las dos puntadas se cruzan en el centro.`)
      .batch(
        [56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184].flatMap((x): [P, P][] => [
          [
            [x, fishEdge(x, -1)],
            [Math.min(x + 14, 196), 63],
          ],
          [
            [x, fishEdge(x, 1)],
            [Math.min(x + 14, 196), 57],
          ],
        ]),
        'Sigue alternando, una arriba y una abajo, cada una pegada a la anterior. El cruce forma el nervio.',
      )
      .done('Resultado: una hoja rellena con un nervio central trenzado.')
      .build(),
    tips: [
      'Empieza siempre por la punta y avanza hacia el tallo.',
      'Marca el nervio central con el rotulador: todas las puntadas lo cruzan un poquito.',
      'Puntadas inclinadas, todas con el mismo ángulo, y pegadas entre sí.',
    ],
    mistakes: ['Cruzar demasiado el centro: el nervio queda ancho y abultado.', 'Separar las puntadas: se ve la tela entre ellas.'],
  },
  {
    id: 'largas-cortas',
    name: 'Puntadas largas y cortas',
    aka: ['matizado', 'long and short', 'pintura con aguja'],
    level: 3,
    use: 'Rellenar formas grandes y hacer degradados de color: pétalos realistas, frutas, plumas.',
    strands: '1 hebra (2 si quieres que cubra más rápido)',
    frames: frames()
      .draw('guide', 'M50 104L50 22L190 22L190 104')
      .up([56, 22], (n) => `Primera fila, desde el borde: sal por ${n}, en el contorno.`)
      .down([56, 60], (n) => `Entra por ${n}: una puntada larga (unos 8 mm).`)
      .up([64, 22], (n) => `Sal por ${n}, pegada a la anterior, en el contorno.`)
      .down([64, 44], (n) => `Entra por ${n}: ahora una corta (unos 5 mm).`)
      .batch(
        [72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184].map((x, i): [P, P] => [
          [x, 22],
          [x, i % 2 ? 44 : 60],
        ]),
        'Sigue alternando larga y corta hasta el final. El borde de abajo queda en dientes de sierra.',
      )
      .batch(
        [56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184].map((x, i): [P, P] => [
          [x, 96],
          [x, i % 2 ? 38 : 52],
        ]),
        'Segunda fila con el tono siguiente: todas largas. Sale abajo y entra partiendo una puntada de la fila anterior, para que los tonos se mezclen.',
        { tone: 'light' },
      )
      .done('Resultado: un degradado suave, sin línea entre los dos tonos.')
      .build(),
    tips: [
      'La primera fila marca el borde: hazla en largas y cortas alternas. Las demás, todas largas.',
      'Entra partiendo las puntadas de la fila anterior (como el punto partido): así no se ve el cambio de tono.',
      'Dibuja unas líneas de dirección: en un pétalo, todas las puntadas apuntan hacia el centro de la flor.',
    ],
    mistakes: [
      'Hacer la segunda fila con largas y cortas otra vez: aparecen escalones.',
      'Tonos demasiado distintos entre filas: usa colores vecinos de la carta.',
    ],
  },
  {
    id: 'bullion',
    name: 'Nudo de bullion',
    aka: ['punto de rosa', 'bullion knot', 'punto de gusanillo'],
    level: 3,
    use: 'Un rollito de hilo: rosas (varios curvados alrededor de un centro), orugas, pétalos con relieve.',
    strands: '2 o 3 hebras, con una aguja fina y de ojo pequeño',
    frames: frames()
      .up([90, 60], (n) => `Saca la aguja por ${n}.`)
      .down([140, 60], (n) => `Entra por ${n}: la distancia 1–2 será el largo del nudo (unos 6–8 mm).`)
      .up([90, 60], (n) => `Saca solo la punta otra vez por ${n}. No saques la aguja: déjala clavada en la tela.`)
      .draw('needle', 'M146 60L56 60')
      .say('La aguja queda atravesada, asomando la punta por el lado de 1.')
      .draw('wrap', coil(88, 7))
      .say('Enrolla el hilo alrededor de la punta, vuelta a vuelta y sin apretar, hasta cubrir el largo de 1 a 2 (6–8 vueltas).')
      .clear('needle')
      .clear('wrap')
      .say('Sujeta las vueltas con el pulgar y tira de la aguja despacio, a través del rollito.')
      .down([140, 60], 'Tumba el rollito hacia 2 y entra por 2 para fijarlo. Tira hasta que quede liso.', {
        shape: 'knot',
        // vueltas apretadas, una junto a otra
        front: [93, 99, 105, 111, 117, 123, 129, 135].map((x) => `M${x - 3.5} 60a3.5 6.5 0 1 0 7 0a3.5 6.5 0 1 0 -7 0`).join(''),
      })
      .done('Un nudo de bullion. Tres o cuatro curvados en círculo alrededor de unos nudos franceses forman una rosa.')
      .build(),
    tips: [
      'Usa una aguja fina con el ojo apenas más ancho que la aguja (las de milliner son ideales): pasa por las vueltas sin deshacerlas.',
      'Las vueltas deben cubrir justo la distancia de 1 a 2; si hay más, el nudo se curva (lo que quieres para una rosa).',
      'Tira despacio y sujetando con el pulgar: el rollito se forma solo.',
    ],
    mistakes: [
      'Aguja de ojo gordo: se atasca en las vueltas.',
      'Vueltas apretadas sobre la aguja: no se puede sacar.',
      'Tirar rápido: las vueltas se enredan en un nudo informe.',
    ],
  },
];

/** Todos los puntos, ordenados de más fácil a más difícil. */
const ORDER = ['hilvan', 'lanzado', 'atras', 'tallo', 'partido', 'cadeneta', 'margarita', 'mosca', 'pluma', 'saten', 'espina', 'largas-cortas', 'nudo', 'bullion'];
const ALL = new Map([...BASE, ...MORE].map((s) => [s.id, s]));
export const STITCHES: Stitch[] = ORDER.map((id) => ALL.get(id)!);

export const stitch = (id: string) => STITCHES.find((s) => s.id === id);
