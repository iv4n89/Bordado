import { Link, useParams } from 'react-router';
import { StitchAnimation, StitchPreview } from '../components/StitchAnimation';
import { STITCHES, stitch } from '../stitches/library';
import { PRACTICES } from '../practice';

export const LEVEL = { 1: 'Fácil', 2: 'Algo de práctica', 3: 'Requiere paciencia' } as const;

export function Level({ n }: { n: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title={LEVEL[n]}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= n ? 'bg-accent' : 'bg-line'}`} />
      ))}
      <span className="ml-0.5">{LEVEL[n]}</span>
    </span>
  );
}

export function StitchListPage() {
  return (
    <div>
      <h1 className="font-display text-2xl">Puntos</h1>
      <p className="mt-1 text-sm text-muted">
        Ordenados de más fácil a más difícil. Mira la animación paso a paso y prueba cada uno en un trozo de tela antes de usarlo en una práctica.
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {STITCHES.map((s, i) => (
          <li key={s.id}>
            <Link to={`/puntos/${s.id}`} className="card block p-3 transition hover:border-accent">
              <StitchPreview frames={s.frames} />
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <h2 className="font-medium">
                  <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
                  {s.name}
                </h2>
                <Level n={s.level} />
              </div>
              <p className="mt-1 text-sm text-muted">{s.use}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StitchPage() {
  const { id = '' } = useParams();
  const s = stitch(id);
  if (!s) return <p className="text-muted">Ese punto no existe. <Link to="/puntos" className="text-accent underline">Ver todos</Link></p>;
  const i = STITCHES.indexOf(s);
  const next = STITCHES[i + 1];
  const usedIn = PRACTICES.filter((p) => p.steps.some((st) => st.stitch === s.id));

  return (
    <article>
      <Link to="/puntos" className="text-sm text-muted hover:text-ink">
        ‹ Puntos
      </Link>
      <h1 className="mt-1 font-display text-2xl">{s.name}</h1>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Level n={s.level} />
        {s.aka.length > 0 && <span className="text-xs text-muted">También: {s.aka.join(', ')}</span>}
      </div>
      <p className="mt-3">{s.use}</p>
      <p className="mt-1 text-sm text-muted">🧵 {s.strands}</p>

      <section className="card mt-4 p-3">
        <StitchAnimation key={s.id} frames={s.frames} />
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <h2 className="font-medium text-ok">✓ Trucos</h2>
          <ul className="mt-1.5 space-y-1.5 text-sm">
            {s.tips.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="text-ok">•</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-medium text-warn">⚠ Errores típicos</h2>
          <ul className="mt-1.5 space-y-1.5 text-sm">
            {s.mistakes.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="text-warn">•</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-6 rounded-xl bg-accent-soft p-3 text-sm">
        <strong>Prueba:</strong> haz una línea o una fila de 8–10 puntadas en un retal antes de pasar a la práctica. Las primeras siempre salen
        irregulares, es normal.
      </section>

      <div className="mt-5 flex flex-wrap gap-2">
        {usedIn.map((p) => (
          <Link key={p.id} to={`/practicas/${p.id}`} className="btn-outline">
            Se usa en: {p.name}
          </Link>
        ))}
        {next && (
          <Link to={`/puntos/${next.id}`} className="btn-primary ml-auto">
            Siguiente: {next.name} ›
          </Link>
        )}
      </div>
    </article>
  );
}
