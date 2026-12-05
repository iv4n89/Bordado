import { Link } from 'react-router';
import { PROGRESS_KEY, useStored, type Progress } from '../data/store';
import { PRACTICES } from '../practice';

interface Topic {
  id: string;
  icon: string;
  title: string;
  points: (string | { b: string; t: string })[];
}

const BEFORE: Topic[] = [
  {
    id: 'material',
    icon: '🧺',
    title: 'El material mínimo',
    points: [
      { b: 'Tela', t: 'algodón o lino de tejido cerrado, liso y claro (una funda de cojín vieja o loneta fina sirven). Evita telas elásticas.' },
      { b: 'Bastidor', t: 'de madera o plástico, de 15 cm. Más grande cuesta sujetarlo; más pequeño no cabe el dibujo.' },
      { b: 'Agujas de bordar', t: 'nº 7 u 8 (punta afilada y ojo alargado). Las de punto de cruz tienen punta roma: no sirven aquí.' },
      { b: 'Mouliné', t: 'el hilo de madeja de 6 hebras (DMC, Anchor…), el mismo del punto de cruz.' },
      { b: 'Para marcar', t: 'rotulador borrable al agua o lápiz fino. Y unas tijeras pequeñas.' },
    ],
  },
  {
    id: 'bastidor',
    icon: '⭕',
    title: 'Montar la tela en el bastidor',
    points: [
      'Calca el dibujo antes de montar la tela: plana es más fácil.',
      'Afloja el tornillo, pon el aro interior debajo, la tela encima centrada y presiona el aro exterior.',
      'Tira de la tela por los bordes, poco a poco y alrededor, hasta que suene como un tambor al darle golpecitos. Aprieta el tornillo.',
      'El tornillo arriba: así no se engancha el hilo. Si pierde tensión mientras bordas, vuelve a tensar.',
    ],
  },
  {
    id: 'hebras',
    icon: '🧵',
    title: 'Cortar y separar hebras',
    points: [
      'Corta un trozo de 40–45 cm (de la punta de los dedos al codo). Más largo se enreda y se desgasta.',
      'Las 6 hebras vienen juntas. Para usar 2 o 3, sujeta el extremo y saca las hebras de una en una tirando hacia arriba; luego júntalas otra vez. Así no se retuercen.',
      'Cada paso de las prácticas te dice cuántas hebras usar.',
    ],
  },
  {
    id: 'empezar',
    icon: '🪡',
    title: 'Empezar sin nudos (o casi)',
    points: [
      { b: 'Con 2 hebras: el lazo', t: 'separa 1 sola hebra de 80 cm, dóblala y enhebra los dos extremos. Sube la aguja por detrás, da la primera puntada y, por detrás, pasa la aguja por el lazo que ha quedado: queda sujeto sin nudo.' },
      { b: 'Nudo de desperdicio', t: 'haz un nudo y entra por delante a unos 5 cm del dibujo, siguiendo la línea por donde vas a bordar. Las puntadas lo sujetan por detrás; al final cortas el nudo.' },
      'Un nudo normal por detrás también vale para empezar. Solo puede abultar si luego enmarcas o planchas la pieza.',
    ],
  },
  {
    id: 'rematar',
    icon: '✂️',
    title: 'Rematar y cambiar de color',
    points: [
      'Cuando te queden unos 8 cm de hilo, o al acabar una parte, lleva la aguja al revés.',
      'Pásala por debajo de 3 o 4 puntadas ya hechas, sin atravesar la tela, y corta. Si quieres más seguridad, vuelve en sentido contrario.',
      'No pases de un sitio a otro lejano por detrás: el hilo se transparenta. Mejor remata y empieza de nuevo.',
    ],
  },
  {
    id: 'tension',
    icon: '🤲',
    title: 'La tensión y los errores',
    points: [
      'Tira hasta que el hilo quede tumbado sobre la tela, no más: si la tela se frunce, tiras demasiado.',
      'Si el hilo se retuerce, deja colgar la aguja unos segundos y se destuerce solo.',
      'Para deshacer, desenhebra la aguja y saca las puntadas con la punta de la aguja una a una. No cortes cerca de la tela.',
      'Las primeras puntadas salen irregulares. Es normal: al cabo de unas cuantas ya notarás la diferencia.',
    ],
  },
];

export function HomePage() {
  const [progress] = useStored<Progress>(PROGRESS_KEY, {});
  // la primera práctica sin terminar (o la última, si están todas)
  const next = PRACTICES.find((p) => (progress[p.id]?.length ?? 0) < p.steps.length) ?? PRACTICES[PRACTICES.length - 1];
  const done = progress[next.id]?.length ?? 0;
  const allDone = PRACTICES.every((p) => (progress[p.id]?.length ?? 0) === p.steps.length);

  return (
    <div>
      <h1 className="font-display text-3xl">Aprende a bordar</h1>
      <p className="mt-2 text-muted">Bordado a mano libre, puntada a puntada: entiende cada punto, pruébalo y bórdalo en un dibujo pequeño guiado paso a paso.</p>

      <ol className="mt-5 grid gap-2 sm:grid-cols-2">
        <PathStep n={1} to="#antes" title="Antes de empezar" text="Material, bastidor, hebras, empezar y rematar." />
        <PathStep n={2} to="/puntos" title="Los puntos" text="Animaciones paso a paso, trucos y errores típicos." />
        <PathStep
          n={3}
          to={allDone ? '/practicas' : `/practicas/${next.id}`}
          title={allDone ? 'Prácticas' : next.name}
          text={
            allDone
              ? '¡Todas terminadas! Repite la que quieras.'
              : done
                ? `Vas por el paso ${done + 1} de ${next.steps.length}.`
                : next === PRACTICES[0]
                  ? 'Tu primera práctica guiada.'
                  : 'Tu siguiente práctica guiada.'
          }
        />
        <PathStep n={4} to="/mios" title="Tus patrones" text="Sube un PDF o una imagen y te propone cómo bordarlo, paso a paso." />
      </ol>

      <h2 id="antes" className="mt-8 scroll-mt-20 font-display text-xl">
        Antes de empezar
      </h2>
      <div className="mt-3 space-y-2">
        {BEFORE.map((t) => (
          <details key={t.id} className="card group p-3">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 font-medium">
              <span className="text-xl" aria-hidden>
                {t.icon}
              </span>
              <span className="flex-1">{t.title}</span>
              <span className="text-muted transition group-open:rotate-180">▾</span>
            </summary>
            <ul className="mt-3 space-y-2 text-[15px]">
              {t.points.map((pt, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent">•</span>
                  {typeof pt === 'string' ? (
                    <span>{pt}</span>
                  ) : (
                    <span>
                      <strong>{pt.b}:</strong> {pt.t}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}

function PathStep({ n, to, title, text }: { n: number; to: string; title: string; text: string }) {
  const inner = (
    <>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">{n}</span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </>
  );
  const cls = 'card flex h-full items-start gap-3 p-3 transition hover:border-accent';
  return (
    <li>
      {to.startsWith('#') ? (
        <a href={to} className={cls}>
          {inner}
        </a>
      ) : (
        <Link to={to} className={cls}>
          {inner}
        </Link>
      )}
    </li>
  );
}
