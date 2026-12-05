import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { imgFromDataUrl, isPdf, loadPattern, pdfPageCount } from '../analyze/load';
import { analyze, floodBackground, measure, type Analysis, type Region } from '../analyze/segment';
import { classify, dmc, DMC, nearestDmc, suggestSteps, threadTotals, toPractice, type MyPattern, type MyStep } from '../analyze/suggest';
import { Design } from '../components/Design';
import { deleteMine, getMine, listMine, newMineId, putMine } from '../data/mine';
import { PROGRESS_KEY, useStored, type Progress } from '../data/store';
import { STITCHES, stitch as findStitch } from '../stitches/library';

const fmtCm = (mm: number) => String(Math.round(mm) / 10).replace('.', ',');

function Swatch({ hex, size = 'h-5 w-5' }: { hex: string; size?: string }) {
  return <span className={`swatch inline-block shrink-0 rounded ${size}`} style={{ background: hex }} />;
}

/** De un análisis a un patrón guardable, con los pasos sugeridos. */
function fromAnalysis(a: Analysis, base: Pick<MyPattern, 'id' | 'name' | 'createdAt' | 'widthMm' | 'image'>, colors?: number): MyPattern {
  const regionHex = a.regionHex;
  return {
    ...base,
    w: a.w,
    h: a.h,
    labels: a.labels,
    regions: a.regions,
    regionHex,
    ignored: [],
    steps: suggestSteps(a.regions, regionHex, base.widthMm / a.w),
    colors,
  };
}

// --- lista e importación ---

export function MineListPage() {
  const [list, setList] = useState<MyPattern[] | null>(null);
  const [progress] = useStored<Progress>(PROGRESS_KEY, {});
  useEffect(() => {
    listMine()
      .then(setList)
      .catch(() => setList([]));
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl">Mis patrones</h1>
      <p className="mt-1 text-sm text-muted">
        Sube un patrón (PDF o foto) y la app te propone cómo bordarlo: qué punto en cada zona, color DMC, hebras, dirección, orden y cuánto hilo. Luego puedes
        cambiar lo que quieras.
      </p>

      <Importer />

      {list === null ? (
        <p className="mt-6 text-sm text-muted">Cargando…</p>
      ) : list.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Aún no has subido ningún patrón.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {list.map((p) => {
            const pr = toPractice(p);
            const done = progress[p.id]?.length ?? 0;
            return (
              <li key={p.id} className="card overflow-hidden">
                <Link to={`/practicas/${p.id}`} className="block">
                  <Design practice={pr} mode="preview" className="max-h-64 w-full" />
                </Link>
                <div className="p-3">
                  <h2 className="font-medium">{p.name}</h2>
                  <p className="text-xs text-muted">
                    {pr.steps.length} pasos · {fmtCm(p.widthMm)} × {fmtCm((p.widthMm * p.h) / p.w)} cm{done ? ` · ${done} hechos` : ''}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Link to={`/practicas/${p.id}`} className="btn-primary flex-1">
                      Bordar
                    </Link>
                    <Link to={`/mios/${p.id}/editar`} className="btn-outline">
                      ✎ Editar
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <details className="card mt-6 p-3 text-sm">
        <summary className="cursor-pointer font-medium">¿Qué patrones funcionan mejor?</summary>
        <ul className="mt-2 space-y-1.5 text-muted">
          <li>• Dibujos con <strong>colores planos</strong> (cada zona de un color), como los patrones a color de bordado libre o una ilustración sencilla.</li>
          <li>• Si es un dibujo <strong>solo de líneas</strong>, se sugieren las líneas; luego toca dentro de cada zona cerrada para rellenarla.</li>
          <li>• Fotos de bordados terminados: funcionan, pero las sombras y el brillo crean zonas de más. Baja el número de colores en Editar.</li>
          <li>• Recorta la imagen al dibujo si tiene textos, leyendas o marcos: también se analizarían.</li>
        </ul>
      </details>
    </div>
  );
}

function Importer() {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [widthCm, setWidthCm] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (f: File | undefined) => {
    setError(null);
    if (!f) return;
    setFile(f);
    setPage(1);
    setPages(1);
    setWidthCm('');
    if (isPdf(f)) {
      try {
        setBusy('Leyendo el PDF…');
        setPages(await pdfPageCount(f));
      } catch (e) {
        setError(`No se pudo abrir el PDF: ${e instanceof Error ? e.message : e}`);
        setFile(null);
      } finally {
        setBusy(null);
      }
    }
  };

  const run = async () => {
    if (!file) return;
    setError(null);
    try {
      setBusy('Preparando la imagen…');
      const loaded = await loadPattern(file, page);
      setBusy('Buscando colores y zonas…');
      await new Promise((r) => setTimeout(r, 30)); // deja pintar el mensaje
      const cm = parseFloat(widthCm.replace(',', '.'));
      const widthMm = cm > 0 ? cm * 10 : (loaded.widthMm ?? 100);
      const a = analyze(loaded.img, { mmPerPx: widthMm / loaded.img.w });
      if (!a.regions.length) throw new Error('no se ha encontrado ningún dibujo en la imagen (¿está en blanco?)');
      const p = fromAnalysis(a, {
        id: newMineId(),
        name: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Mi patrón',
        createdAt: new Date().toISOString(),
        widthMm,
        image: loaded.image,
      });
      await putMine(p);
      navigate(`/mios/${p.id}/editar`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="card mt-4 p-3">
      <input ref={input} type="file" accept="image/*,application/pdf,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!file ? (
        <button className="btn-primary w-full" onClick={() => input.current?.click()}>
          ＋ Subir un patrón (PDF o imagen)
        </button>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">📄 {file.name}</span>
            <button className="btn-ghost py-1 text-xs" onClick={() => setFile(null)} disabled={!!busy}>
              Cambiar
            </button>
          </p>
          {pages > 1 && (
            <label className="block">
              <span className="text-muted">Página con el dibujo</span>
              <select className="mt-1 w-full rounded-lg border border-line bg-card px-3 py-2" value={page} onChange={(e) => setPage(Number(e.target.value))}>
                {Array.from({ length: pages }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Página {i + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className="text-muted">Ancho del dibujo bordado (cm)</span>
            <input
              inputMode="decimal"
              className="mt-1 w-full rounded-lg border border-line bg-card px-3 py-2"
              placeholder={isPdf(file) ? 'el del PDF impreso al 100 %' : '10'}
              value={widthCm}
              onChange={(e) => setWidthCm(e.target.value)}
            />
            <span className="mt-1 block text-xs text-muted">Decide qué punto conviene: la misma zona puede ser un nudo a 5 cm o un relleno a 20 cm.</span>
          </label>
          <button className="btn-primary w-full" onClick={run} disabled={!!busy}>
            {busy ?? 'Analizar'}
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-warn">⚠ {error}</p>}
    </section>
  );
}

// --- editor ---

export function MineEditPage() {
  const { id = '' } = useParams();
  const [p, setP] = useState<MyPattern | null | undefined>(undefined);
  useEffect(() => {
    getMine(id)
      .then(setP)
      .catch(() => setP(null));
  }, [id]);
  if (p === undefined) return <p className="text-muted">Cargando…</p>;
  if (!p) return <p className="text-muted">Ese patrón no existe. <Link to="/mios" className="text-accent underline">Mis patrones</Link></p>;
  return <Editor key={p.id} initial={p} />;
}

type Selection = { kind: 'step'; step: number } | { kind: 'region'; region: number } | { kind: 'fill'; pixels: number[]; at: [number, number] } | null;

function Editor({ initial }: { initial: MyPattern }) {
  const navigate = useNavigate();
  const [p, setP] = useState(initial);
  const [sel, setSel] = useState<Selection>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [, setProgress] = useStored<Progress>(PROGRESS_KEY, {});
  const practice = useMemo(() => toPractice(p), [p]);
  const mmPerPx = p.widthMm / p.w;
  const byId = useMemo(() => new Map(p.regions.map((r) => [r.id, r])), [p.regions]);
  const totals = useMemo(() => threadTotals(p), [p]);

  /** Cambia y guarda. */
  const update = (fn: (q: MyPattern) => MyPattern) => {
    setP((prev) => {
      const next = fn(prev);
      void putMine(next);
      return next;
    });
  };
  const setStep = (i: number, patch: Partial<MyStep>) => update((q) => ({ ...q, steps: q.steps.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const stepOfRegion = (rid: number) => p.steps.findIndex((s) => s.regions.includes(rid));

  const moveRegion = (rid: number, to: number | 'new' | 'ignore') =>
    update((q) => {
      let steps = q.steps.map((s) => ({ ...s, regions: s.regions.filter((r) => r !== rid) }));
      let ignored = q.ignored.filter((r) => r !== rid);
      if (to === 'ignore') ignored = [...ignored, rid];
      else if (to === 'new') {
        const r = q.regions.find((x) => x.id === rid)!;
        const g = classify(r, q.widthMm / q.w);
        steps.push({ id: newStepId(steps), stitch: g.stitch, dmc: nearestDmc(q.regionHex[rid])[0].code, strands: g.strands, regions: [rid] });
      } else steps[to] = { ...steps[to], regions: [...steps[to].regions, rid] };
      steps = steps.filter((s) => s.regions.length);
      return { ...q, steps, ignored };
    });

  // tocar el dibujo: elegir una zona, o rellenar una zona vacía
  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * p.w);
    const y = Math.floor(((e.clientY - box.top) / box.height) * p.h);
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
    const rid = p.labels[y * p.w + x];
    if (rid >= 0) {
      setSel({ kind: 'region', region: rid });
      return;
    }
    const pixels = floodBackground(p.labels, p.w, p.h, [x, y]);
    if (!pixels) {
      setNotice('Ahí no hay una zona cerrada: el relleno se saldría hasta el borde. Toca dentro de un contorno cerrado.');
      setSel(null);
      return;
    }
    setNotice(null);
    setSel({ kind: 'fill', pixels, at: [x, y] });
  };

  const addFill = (pixels: number[], code: string) =>
    update((q) => {
      const id = Math.max(-1, ...q.regions.map((r) => r.id)) + 1;
      const tmp = new Int32Array(q.w * q.h).fill(-1);
      for (const px of pixels) tmp[px] = 0;
      const [r] = measure(tmp, null, q.w, q.h);
      const region: Region = { ...r, id, color: -1 };
      const labels = q.labels.slice();
      for (const px of pixels) labels[px] = id;
      const d = dmc(code)!;
      const g = classify(region, q.widthMm / q.w);
      const regionHex = [...q.regionHex];
      regionHex[id] = d.hex;
      // al principio, con los rellenos: las líneas del contorno van por encima
      const steps = [{ id: newStepId(q.steps), stitch: g.stitch, dmc: d.code, strands: g.strands, regions: [id] }, ...q.steps];
      return { ...q, labels, regions: [...q.regions, region], regionHex, steps };
    });

  const reanalyze = async (colors: number | undefined) => {
    if (!confirm('Volver a analizar con otro número de colores. Se pierden los cambios hechos en los pasos. ¿Seguir?')) return;
    setBusy('Analizando…');
    try {
      await new Promise((r) => setTimeout(r, 30));
      const img = await imgFromDataUrl(p.image);
      const a = analyze(img, { colors, mmPerPx: p.widthMm / img.w });
      const next = fromAnalysis(a, p, colors);
      await putMine(next);
      setProgress((prev) => ({ ...prev, [p.id]: [] }));
      setP(next);
      setSel(null);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const guideStep = sel?.kind === 'step' ? sel.step : sel?.kind === 'region' ? stepOfRegion(sel.region) : -1;

  return (
    <article>
      <DmcDatalist />
      <div className="flex items-center justify-between gap-2">
        <Link to="/mios" className="text-sm text-muted hover:text-ink">
          ‹ Mis patrones
        </Link>
        <Link to={`/practicas/${p.id}`} className="btn-primary py-1.5">
          Bordar ›
        </Link>
      </div>

      <input
        className="mt-2 w-full rounded-lg border border-transparent bg-transparent px-1 font-display text-2xl outline-none focus:border-line"
        value={p.name}
        onChange={(e) => update((q) => ({ ...q, name: e.target.value }))}
        aria-label="Nombre del patrón"
      />

      <section className="mt-3 grid gap-4 sm:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="relative cursor-crosshair" onClick={tap}>
            <Design
              practice={practice}
              mode={guideStep >= 0 ? 'guide' : 'preview'}
              current={guideStep}
              done={guideStep >= 0 ? practice.steps.map((_, i) => i).filter((i) => i !== guideStep) : []}
              className="w-full rounded-xl border border-line"
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Toca una zona para ver su paso, o toca dentro de un contorno vacío para rellenarlo. Las partes del mismo color que el fondo (p. ej. blancas sobre papel
            blanco) no se detectan: si quieres bordarlas, tócalas y elige el color.
          </p>
          {notice && <p className="mt-2 text-sm text-warn">⚠ {notice}</p>}
          {sel?.kind === 'region' && <RegionPanel p={p} rid={sel.region} onMove={moveRegion} onClose={() => setSel(null)} />}
          {sel?.kind === 'fill' && (
            <FillPanel
              pixels={sel.pixels}
              mmPerPx={mmPerPx}
              near={nearbyColors(p, sel.at)}
              onAdd={(code) => {
                addFill(sel.pixels, code);
                setSel({ kind: 'step', step: 0 });
              }}
              onClose={() => setSel(null)}
            />
          )}
        </div>

        <div className="space-y-3 text-sm">
          <div className="card grid grid-cols-2 gap-3 p-3">
            <label>
              <span className="text-xs text-muted">Ancho real (cm)</span>
              <input
                type="number"
                min={1}
                max={60}
                step={0.5}
                className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5"
                value={Math.round(p.widthMm) / 10}
                onChange={(e) => {
                  const cm = parseFloat(e.target.value);
                  if (cm > 0) update((q) => ({ ...q, widthMm: cm * 10 }));
                }}
              />
              <span className="mt-0.5 block text-xs text-muted">alto: {fmtCm((p.widthMm * p.h) / p.w)} cm</span>
            </label>
            <label>
              <span className="text-xs text-muted">Colores</span>
              <select
                className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5"
                value={p.colors ?? 0}
                onChange={(e) => reanalyze(Number(e.target.value) || undefined)}
                disabled={!!busy}
              >
                <option value={0}>Automático</option>
                {[2, 3, 4, 5, 6, 7, 8, 10, 12, 15].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span className="mt-0.5 block text-xs text-muted">{busy ?? 'vuelve a analizar'}</span>
            </label>
            <button
              className="btn-ghost col-span-2 text-xs"
              onClick={() =>
                update((q) => ({ ...q, steps: suggestSteps(q.regions.filter((r) => !q.ignored.includes(r.id)), q.regionHex, q.widthMm / q.w) }))
              }
            >
              ↺ Volver a sugerir puntos con este tamaño
            </button>
          </div>

          <div>
            <h2 className="font-medium">Hilos</h2>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {totals.map((t) => (
                <li key={t.dmc.code} className="flex items-center gap-1.5 rounded-full border border-line bg-card py-0.5 pl-1 pr-2 text-xs">
                  <Swatch hex={t.dmc.hex} size="h-4 w-4" /> {t.dmc.code}
                  <span className="text-muted">· {t.pieces}×40 cm</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <h2 className="mt-6 font-display text-xl">Pasos</h2>
      <p className="text-sm text-muted">En orden de trabajo: rellenos primero, líneas después y nudos al final. Cambia lo que quieras.</p>
      <ol className="mt-3 space-y-2">
        {p.steps.map((s, i) => (
          <StepEditor
            key={s.id}
            step={s}
            index={i}
            count={p.steps.length}
            regions={s.regions.map((r) => byId.get(r)!).filter(Boolean)}
            mmPerPx={mmPerPx}
            regionHex={p.regionHex}
            active={guideStep === i}
            onSelect={() => setSel(guideStep === i ? null : { kind: 'step', step: i })}
            onChange={(patch) => setStep(i, patch)}
            onMove={(d) =>
              update((q) => {
                const steps = [...q.steps];
                const [x] = steps.splice(i, 1);
                steps.splice(i + d, 0, x);
                return { ...q, steps };
              })
            }
            onRemove={() => update((q) => ({ ...q, steps: q.steps.filter((_, k) => k !== i), ignored: [...q.ignored, ...s.regions] }))}
          />
        ))}
      </ol>
      {p.ignored.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          {p.ignored.length} zona{p.ignored.length === 1 ? '' : 's'} sin bordar.{' '}
          <button className="text-accent underline" onClick={() => update((q) => ({ ...q, ignored: [], steps: suggestSteps(q.regions, q.regionHex, q.widthMm / q.w) }))}>
            Recuperarlas (y volver a sugerir todo)
          </button>
        </p>
      )}

      <div className="mt-6 flex gap-2">
        <Link to={`/practicas/${p.id}`} className="btn-primary flex-1">
          Empezar a bordar ›
        </Link>
        <button
          className="btn-ghost text-warn"
          onClick={async () => {
            if (!confirm(`¿Borrar «${p.name}»?`)) return;
            await deleteMine(p.id);
            setProgress((prev) => {
              const next = { ...prev };
              delete next[p.id];
              return next;
            });
            navigate('/mios');
          }}
        >
          Borrar
        </button>
      </div>
    </article>
  );
}

const newStepId = (steps: MyStep[]) => `s${Math.max(0, ...steps.map((s) => Number(s.id.slice(1)) || 0)) + 1}`;

/** Colores de las zonas que rodean un punto (para rellenar una zona vacía). */
function nearbyColors(p: MyPattern, at: [number, number]): string[] {
  const seen = new Map<string, number>();
  const [x0, y0] = at;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    for (let t = 1; t < Math.max(p.w, p.h); t++) {
      const x = x0 + dx * t;
      const y = y0 + dy * t;
      if (x < 0 || y < 0 || x >= p.w || y >= p.h) break;
      const r = p.labels[y * p.w + x];
      if (r < 0) continue;
      const step = p.steps.find((s) => s.regions.includes(r));
      const code = step?.dmc ?? nearestDmc(p.regionHex[r])[0].code;
      seen.set(code, (seen.get(code) ?? 0) + 1);
      break;
    }
  return [...seen.keys()];
}

function StepEditor({
  step,
  index,
  count,
  regions,
  mmPerPx,
  regionHex,
  active,
  onSelect,
  onChange,
  onMove,
  onRemove,
}: {
  step: MyStep;
  index: number;
  count: number;
  regions: Region[];
  mmPerPx: number;
  regionHex: string[];
  active: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<MyStep>) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const d = dmc(step.dmc);
  const st = findStitch(step.stitch);
  const why = regions[0] ? classify(regions[0], mmPerPx) : null;
  const suggestion = why && why.stitch !== step.stitch ? why : null;
  return (
    <li className={`card p-3 text-sm ${active ? 'border-accent' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{index + 1}</span>
        <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={onSelect}>
          <Swatch hex={d?.hex ?? '#ccc'} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{st?.name ?? step.stitch}</span>
            <span className="block text-xs text-muted">
              DMC {step.dmc} · {regions.length} zona{regions.length === 1 ? '' : 's'} · {active ? 'ocultar' : 'ver en el dibujo'}
            </span>
          </span>
        </button>
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Subir">
          ↑
        </button>
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Bajar">
          ↓
        </button>
      </div>
      {active && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label>
            <span className="text-xs text-muted">Punto</span>
            <select className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5" value={step.stitch} onChange={(e) => onChange({ stitch: e.target.value })}>
              {STITCHES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {suggestion && (
              <span className="mt-0.5 block text-xs text-muted">
                Sugerido: {findStitch(suggestion.stitch)?.name} ({suggestion.why})
              </span>
            )}
          </label>
          <DmcField value={step.dmc} near={regionHex[regions[0]?.id] ?? d?.hex ?? '#888888'} onChange={(code) => onChange({ dmc: code })} />
          <label>
            <span className="text-xs text-muted">Hebras</span>
            <select className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5" value={step.strands} onChange={(e) => onChange({ strands: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-ghost text-xs text-warn sm:col-span-3" onClick={onRemove}>
            No bordar estas zonas
          </button>
        </div>
      )}
    </li>
  );
}

/** Elegir un DMC: por número, o entre los más parecidos al color de la imagen. */
function DmcField({ value, near, onChange, label = 'Color DMC' }: { value: string; near: string; onChange: (code: string) => void; label?: string }) {
  const [text, setText] = useState(value);
  const found = dmc(text);
  const options = useMemo(() => nearestDmc(near, 4), [near]);
  return (
    <div>
      <span className="text-xs text-muted">{label}</span>
      <input
        className={`mt-1 w-full rounded-lg border bg-card px-2 py-1.5 ${found ? 'border-line' : 'border-warn'}`}
        value={text}
        list="dmc-codes"
        onChange={(e) => {
          setText(e.target.value);
          const d = dmc(e.target.value);
          if (d) onChange(d.code);
        }}
        aria-label={label}
      />
      <span className="mt-0.5 block truncate text-xs text-muted">{found ? found.name : 'Ese número no está en la carta DMC'}</span>
      <div className="mt-1 flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.code}
            type="button"
            className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs ${o.code === value ? 'border-accent' : 'border-line'}`}
            onClick={() => {
              setText(o.code);
              onChange(o.code);
            }}
            title={o.name}
          >
            <Swatch hex={o.hex} size="h-3 w-3" />
            {o.code}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Lista de números DMC para el autocompletado (una sola vez en la página). */
export function DmcDatalist() {
  return (
    <datalist id="dmc-codes">
      {DMC.map((d) => (
        <option key={d.code} value={d.code}>
          {d.name}
        </option>
      ))}
    </datalist>
  );
}

function RegionPanel({ p, rid, onMove, onClose }: { p: MyPattern; rid: number; onMove: (rid: number, to: number | 'new' | 'ignore') => void; onClose: () => void }) {
  const current = p.steps.findIndex((s) => s.regions.includes(rid));
  const ignored = p.ignored.includes(rid);
  const r = p.regions.find((x) => x.id === rid);
  const mm = p.widthMm / p.w;
  return (
    <div className="card mt-3 p-3 text-sm">
      <div className="flex items-center justify-between">
        <strong>Zona seleccionada</strong>
        <button className="btn-ghost py-0.5 text-xs" onClick={onClose}>
          ✕
        </button>
      </div>
      {r && (
        <p className="mt-1 text-xs text-muted">
          {fmtMm(r.long * mm)} × {fmtMm(r.short * mm)} mm · {ignored ? 'sin bordar' : `paso ${current + 1}`}
        </p>
      )}
      <label className="mt-2 block">
        <span className="text-xs text-muted">Bordarla en…</span>
        <select
          className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5"
          value={ignored ? 'ignore' : String(current)}
          onChange={(e) => {
            const v = e.target.value;
            onMove(rid, v === 'ignore' || v === 'new' ? v : Number(v));
          }}
        >
          {p.steps.map((s, i) => (
            <option key={s.id} value={i}>
              Paso {i + 1}: {findStitch(s.stitch)?.name} · DMC {s.dmc}
            </option>
          ))}
          <option value="new">Un paso nuevo, solo para esta zona</option>
          <option value="ignore">No bordarla (texto, marco, mancha…)</option>
        </select>
      </label>
    </div>
  );
}

const fmtMm = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10).replace('.', ',') : String(Math.round(n)));

/** Colores básicos para rellenar una zona de un dibujo de líneas. */
const BASIC = ['3865', '310', '321', '352', '3354', '209', '3325', '798', '725', '727', '988', '3348', '433', '3864'];

function FillPanel({ pixels, mmPerPx, near, onAdd, onClose }: { pixels: number[]; mmPerPx: number; near: string[]; onAdd: (code: string) => void; onClose: () => void }) {
  const [code, setCode] = useState('');
  const quick = [...new Set([...near, ...BASIC])].map((c) => dmc(c)).filter((d): d is NonNullable<typeof d> => !!d);
  const areaCm = (pixels.length * mmPerPx * mmPerPx) / 100;
  return (
    <div className="card mt-3 p-3 text-sm">
      <div className="flex items-center justify-between">
        <strong>Rellenar esta zona</strong>
        <button className="btn-ghost py-0.5 text-xs" onClick={onClose}>
          ✕
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">Unos {String(Math.round(areaCm * 10) / 10).replace('.', ',')} cm². El punto se elige solo según el tamaño; luego puedes cambiarlo.</p>
      <p className="mt-2 text-xs text-muted">Elige el color:</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {quick.map((o) => (
          <button
            key={o.code}
            type="button"
            className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs ${o.code === code ? 'border-accent bg-accent-soft' : 'border-line'}`}
            onClick={() => setCode(o.code)}
            title={o.name}
          >
            <Swatch hex={o.hex} size="h-3.5 w-3.5" />
            {o.code}
          </button>
        ))}
      </div>
      <label className="mt-2 block">
        <span className="text-xs text-muted">…o escribe el número DMC</span>
        <input
          className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5"
          list="dmc-codes"
          value={code}
          onChange={(e) => setCode(e.target.value.trim())}
          aria-label="Color del relleno"
        />
        <span className="mt-0.5 block text-xs text-muted">{code ? (dmc(code)?.name ?? 'Ese número no está en la carta DMC') : ' '}</span>
      </label>
      <button className="btn-primary mt-3 w-full" onClick={() => dmc(code) && onAdd(code)} disabled={!dmc(code)}>
        Rellenar
      </button>
    </div>
  );
}
