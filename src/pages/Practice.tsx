import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Design } from '../components/Design';
import { StitchAnimation } from '../components/StitchAnimation';
import { isMine } from '../data/mine';
import { PROGRESS_KEY, useStored, type Progress } from '../data/store';
import { usePractice } from '../data/usePractice';
import { PRACTICES, threadsOf, type Practice } from '../practice';
import { stitch } from '../stitches/library';

function Swatch({ hex, size = 'h-5 w-5' }: { hex: string; size?: string }) {
  return <span className={`swatch inline-block shrink-0 rounded ${size}`} style={{ background: hex }} />;
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <span className="tabular-nums">
        {done}/{total}
      </span>
    </div>
  );
}

export function PracticeListPage() {
  const [progress] = useStored<Progress>(PROGRESS_KEY, {});
  return (
    <div>
      <h1 className="font-display text-2xl">Prácticas</h1>
      <p className="mt-1 text-sm text-muted">Dibujos pequeños con los pasos en orden: qué parte bordar, con qué punto, qué color, cuántas hebras y hacia dónde.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {PRACTICES.map((p) => (
          <li key={p.id}>
            <Link to={`/practicas/${p.id}`} className="card block overflow-hidden transition hover:border-accent">
              <Design practice={p} mode="preview" className="aspect-square w-full" />
              <div className="p-3">
                <h2 className="font-medium">{p.name}</h2>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                <div className="mt-2">
                  <ProgressBar done={progress[p.id]?.length ?? 0} total={p.steps.length} />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted">Más adelante: analizar tus propios patrones y proponerte los pasos.</p>
    </div>
  );
}

export function PracticePage() {
  const { id = '' } = useParams();
  const p = usePractice(id);
  if (p === undefined) return <p className="text-muted">Cargando…</p>;
  if (!p) return <p className="text-muted">Esa práctica no existe. <Link to="/practicas" className="text-accent underline">Ver todas</Link></p>;
  return <PracticeView key={p.id} p={p} />;
}

function PracticeView({ p }: { p: Practice }) {
  const [progress, setProgress, ready] = useStored<Progress>(PROGRESS_KEY, {});
  const done = progress[p.id] ?? [];
  const [current, setCurrent] = useState<number | null>(null);
  const [showHow, setShowHow] = useState(false);

  // al abrir, el primer paso sin hacer
  const saved = progress[p.id];
  useEffect(() => {
    if (ready && current === null) {
      const first = p.steps.findIndex((_, i) => !saved?.includes(i));
      setCurrent(first === -1 ? 0 : first);
    }
  }, [ready, current, saved, p.steps]);

  const i = current ?? 0;
  const step = p.steps[i];
  const st = stitch(step.stitch);
  const finished = done.length === p.steps.length;
  const mine = isMine(p.id);

  const setDone = (n: number, on: boolean) =>
    setProgress((prev) => {
      const list = new Set(prev[p.id] ?? []);
      if (on) list.add(n);
      else list.delete(n);
      return { ...prev, [p.id]: [...list].sort((a, b) => a - b) };
    });

  const go = (n: number) => {
    setCurrent(n);
    setShowHow(false);
    document.getElementById('paso')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const markAndNext = () => {
    setDone(i, true);
    const next = p.steps.findIndex((_, k) => k > i && !done.includes(k));
    if (next !== -1) go(next);
  };

  return (
    <article>
      <div className="flex items-center justify-between gap-2">
        <Link to={mine ? '/mios' : '/practicas'} className="text-sm text-muted hover:text-ink">
          ‹ {mine ? 'Mis patrones' : 'Prácticas'}
        </Link>
        {mine && (
          <Link to={`/mios/${p.id}/editar`} className="btn-outline py-1 text-xs">
            ✎ Editar pasos
          </Link>
        )}
      </div>
      <h1 className="mt-1 font-display text-2xl">{p.name}</h1>
      <p className="mt-1 text-sm text-muted">{p.learn}</p>

      <details className="card mt-4 p-3" open={done.length === 0}>
        <summary className="cursor-pointer font-medium">Qué necesitas</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_1.2fr]">
          <Design practice={p} mode="preview" className="aspect-square w-full rounded-xl border border-line" />
          <div className="text-sm">
            <ul className="space-y-2">
              {threadsOf(p).map(({ thread, steps }) => (
                <li key={thread.code} className="flex items-center gap-2.5">
                  <Swatch hex={thread.hex} />
                  <span>
                    <strong>DMC {thread.code}</strong> <span className="text-muted">{thread.name}</span>
                    <span className="block text-xs text-muted">{steps.join(', ')}</span>
                    {p.amounts?.[thread.code] && <span className="block text-xs text-accent">🧵 {p.amounts[thread.code]}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-3 space-y-1 text-muted">
              <li>⭕ {p.hoop}</li>
              {!p.amounts && <li>🧵 Una madeja de cada color sobra: gastarás menos de 1 m de cada uno</li>}
              <li>🪡 Aguja de bordar (nº 7 u 8)</li>
              {p.time && <li>⏱ {p.time}</li>}
            </ul>
            <Link to={`/practicas/${p.id}/calcar`} className="btn-outline mt-3 w-full">
              ✏️ Pasar el dibujo a la tela
            </Link>
          </div>
        </div>
      </details>

      {/* Pasos */}
      <div id="paso" className="mt-5 scroll-mt-20">
        <ProgressBar done={done.length} total={p.steps.length} />
        <ol className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {p.steps.map((s, k) => (
            <li key={s.id}>
              <button
                onClick={() => go(k)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs ${
                  k === i ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-line bg-card text-muted'
                }`}
                aria-current={k === i ? 'step' : undefined}
              >
                {done.includes(k) ? '✓' : <Swatch hex={s.thread.hex} size="h-2.5 w-2.5" />}
                {s.title}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <section className="mt-3 grid gap-4 sm:grid-cols-[1fr_1.1fr]">
        <div>
          <Design practice={p} mode="guide" current={i} done={done} className="aspect-square w-full rounded-xl border border-line" />
          <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
            <span>
              <span className="text-ok">◉</span> empieza aquí
            </span>
            {step.arrows.length > 0 && <span>➜ dirección</span>}
            {step.slant && <span className="text-[#3b7fc4]">╱ inclinación</span>}
            {step.order && <span>① orden</span>}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Paso {i + 1} de {p.steps.length}
          </p>
          <h2 className="font-display text-xl">{step.title}</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
            <dt className="text-muted">Punto</dt>
            <dd>
              {st ? (
                <Link to={`/puntos/${st.id}`} className="font-medium text-accent underline-offset-2 hover:underline">
                  {st.name}
                </Link>
              ) : (
                step.stitch
              )}
            </dd>
            <dt className="text-muted">Color</dt>
            <dd className="flex items-center gap-2">
              <Swatch hex={step.thread.hex} />
              <span>
                <strong>DMC {step.thread.code}</strong> <span className="text-muted">{step.thread.name}</span>
              </span>
            </dd>
            <dt className="text-muted">Hebras</dt>
            <dd>
              <strong>{step.strands}</strong> <span className="text-muted">de las 6 de la madeja</span>
            </dd>
          </dl>
          <ol className="mt-4 space-y-2 text-[15px]">
            {step.how.map((h, k) => (
              <li key={h} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{k + 1}</span>
                <span>{h}</span>
              </li>
            ))}
          </ol>
          {step.tip && <p className="mt-3 rounded-lg bg-accent-soft/60 p-2.5 text-sm">💡 {step.tip}</p>}
        </div>
      </section>

      {st && (
        <section className="card mt-4 p-3">
          <button className="flex w-full items-center justify-between text-left font-medium" onClick={() => setShowHow(!showHow)} aria-expanded={showHow}>
            <span>Recordar cómo se hace: {st.name.toLowerCase()}</span>
            <span className="text-muted">{showHow ? '▲' : '▼'}</span>
          </button>
          {showHow && (
            <div className="mt-3">
              <StitchAnimation key={st.id} frames={st.frames} color={step.thread.hex} />
            </div>
          )}
        </section>
      )}

      <div className="mt-5 flex items-center gap-2">
        <button className="btn-outline h-11" onClick={() => go(i - 1)} disabled={i === 0}>
          ‹ Anterior
        </button>
        {done.includes(i) ? (
          <button className="btn-ghost h-11 flex-1" onClick={() => setDone(i, false)}>
            ✓ Hecho · deshacer
          </button>
        ) : (
          <button className="btn-primary h-11 flex-1" onClick={markAndNext}>
            ✓ He terminado este paso
          </button>
        )}
        <button className="btn-outline h-11" onClick={() => go(i + 1)} disabled={i === p.steps.length - 1}>
          Siguiente ›
        </button>
      </div>

      {finished && (
        <section className="card mt-6 p-4 text-center">
          <p className="text-3xl">🌼</p>
          <h2 className="mt-1 font-display text-xl">¡Terminada!</h2>
          <p className="mt-1 text-sm text-muted">
            Quita las marcas del calco con agua fría (si usaste rotulador borrable), deja secar plano y, si quieres, plancha por el revés sobre una toalla.
          </p>
          <button
            className="btn-ghost mt-3"
            onClick={() => {
              if (confirm('¿Empezar de nuevo esta práctica? Se borra el progreso.')) {
                setProgress((prev) => ({ ...prev, [p.id]: [] }));
                go(0);
              }
            }}
          >
            ↺ Empezar otra vez
          </button>
        </section>
      )}
    </article>
  );
}
