import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Design } from '../components/Design';
import { shareBlob } from '../data/files';
import { CALIBRATION_KEY, CARD_MM, useStored } from '../data/store';
import { tracePdf } from '../lib/print';
import { usePractice } from '../data/usePractice';
import { canvasOf } from '../practice';

// px CSS por mm «teórico» (96 ppp); cada pantalla real es distinta, por eso se calibra
const DEFAULT_PX_PER_MM = 96 / 25.4;
const SIZES = [60, 80, 100];

export function TracePage() {
  const { id = '' } = useParams();
  const p = usePractice(id);
  const [pxPerMm, setPxPerMm] = useStored<number | null>(CALIBRATION_KEY, null);
  const [calibrating, setCalibrating] = useState(false);
  const [size, setSize] = useState(100);
  const [onScreen, setOnScreen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (p === undefined) return <p className="text-muted">Cargando…</p>;
  if (!p) return <p className="text-muted">Esa práctica no existe.</p>;
  const cv = canvasOf(p);
  // los patrones propios tienen su tamaño (se cambia en Editar)
  const sizeMm = p.raster ? cv.mm : size;
  const heightMm = (sizeMm * cv.h) / cv.w;

  const scale = pxPerMm ?? DEFAULT_PX_PER_MM;
  // lo que cabe en el ancho de la pantalla, dejando 16 px de margen a cada lado
  const fitMm = Math.floor((window.innerWidth - 32) / scale);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareBlob(`${p.id}-calco-${Math.round(sizeMm / 10)}cm.pdf`, await tracePdf(p, sizeMm));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article>
      <Link to={`/practicas/${p.id}`} className="text-sm text-muted hover:text-ink">
        ‹ {p.name}
      </Link>
      <h1 className="mt-1 font-display text-2xl">Pasar el dibujo a la tela</h1>
      <p className="mt-1 text-sm text-muted">
        Antes de bordar, el dibujo tiene que estar en la tela con líneas finas que luego quedarán tapadas o se borrarán.
      </p>

      <section className="card mt-4 p-3">
        <h2 className="font-medium">Tamaño</h2>
        {p.raster ? (
          <p className="mt-1 text-sm text-muted">
            {fmtCm(sizeMm)} × {fmtCm(heightMm)} cm. Para cambiarlo, ve a <Link to={`/mios/${p.id}/editar`} className="text-accent underline">Editar</Link>.
          </p>
        ) : (
          <>
            <div className="mt-2 flex gap-2">
              {SIZES.map((s) => (
                <button key={s} onClick={() => setSize(s)} className={`btn flex-1 border ${size === s ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-card'}`}>
                  {s / 10} cm
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">10 cm es el tamaño pensado para un bastidor de 15 cm. Más pequeño cuesta más: los pétalos y nudos quedan muy juntos.</p>
          </>
        )}
      </section>

      <section className="mt-4 space-y-3">
        <Method n={1} title="Imprimir y calcar a contraluz" best>
          <p>
            Imprime el PDF al <strong>100 %</strong> (sin «ajustar a la página») y comprueba que la regla mide 5 cm. Pega la hoja a una ventana con luz, la tela
            encima bien estirada, y repasa las líneas con <strong>rotulador borrable al agua</strong> o un lápiz fino sin apretar.
          </p>
          <button className="btn-primary mt-2" onClick={download} disabled={busy}>
            {busy ? 'Preparando…' : '⬇ PDF para imprimir'}
          </button>
          {error && <p className="mt-2 text-sm text-warn">No se pudo crear el PDF: {error}</p>}
        </Method>

        <Method n={2} title="Calcar desde esta pantalla">
          <p>
            Sin impresora: sube el brillo al máximo, apoya la tela (clara y fina, como algodón o lino blanco) sobre la pantalla y calca. Primero calibra la pantalla
            para que el tamaño sea el real.
          </p>
          {pxPerMm && sizeMm > fitMm && (
            <p className="mt-1 text-warn">
              A {fmtCm(sizeMm)} cm no cabe en esta pantalla (caben unos {Math.floor(fitMm / 10)} cm). {p.raster ? 'Usa una tablet o imprímelo.' : 'Elige un tamaño menor o usa una tablet.'}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => setCalibrating(!calibrating)}>
              📏 {pxPerMm ? 'Recalibrar' : 'Calibrar con una tarjeta'}
            </button>
            <button className="btn-primary" onClick={() => setOnScreen(true)} disabled={!pxPerMm || sizeMm > fitMm}>
              Mostrar a tamaño real
            </button>
          </div>
          {calibrating && <Calibrate value={scale} onSave={(v) => (setPxPerMm(v), setCalibrating(false))} />}
        </Method>

        <Method n={3} title="Estabilizador soluble o papel de calco">
          <p>
            Imprime el PDF sobre <strong>estabilizador soluble adhesivo</strong> (se pega a la tela, se borda encima y se disuelve en agua) o usa papel de calco
            para costura con una punta roma. Útil con telas oscuras o gruesas.
          </p>
        </Method>
      </section>

      {onScreen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white" onClick={() => setOnScreen(false)}>
          <div style={{ width: sizeMm * scale, height: heightMm * scale }}>
            <Design practice={p} mode="trace" className="h-full w-full" />
          </div>
          <p className="absolute bottom-4 text-xs text-neutral-400">Toca la pantalla para salir</p>
        </div>
      )}
    </article>
  );
}

function Method({ n, title, best, children }: { n: number; title: string; best?: boolean; children: React.ReactNode }) {
  return (
    <div className="card p-3 text-sm">
      <h2 className="flex items-center gap-2 text-base font-medium">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">{n}</span>
        {title}
        {best && <span className="rounded-full bg-ok/15 px-2 py-0.5 text-xs font-normal text-ok">recomendado</span>}
      </h2>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** Ajusta el ancho de la barra hasta que coincida con el lado corto de una tarjeta. */
function Calibrate({ value, onSave }: { value: number; onSave: (pxPerMm: number) => void }) {
  const [px, setPx] = useState(Math.round(value * CARD_MM));
  return (
    <div className="mt-3 rounded-xl border border-dashed border-accent p-3">
      <p>
        Pon una tarjeta (bancaria, DNI…) <strong>de pie</strong> sobre la pantalla, con su lado corto pegado a la línea izquierda. Ajusta hasta que la barra mida
        exactamente lo mismo que la tarjeta.
      </p>
      <div className="mt-3 h-16 border-l-2 border-ink" style={{ width: px }}>
        <div className="h-full rounded-r-md bg-accent/30" />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button className="btn-outline h-10 w-12 p-0 text-lg" onClick={() => setPx(px - 1)} aria-label="Más corta">
          −
        </button>
        <input type="range" min={120} max={500} value={px} onChange={(e) => setPx(Number(e.target.value))} className="flex-1 accent-[var(--color-accent)]" />
        <button className="btn-outline h-10 w-12 p-0 text-lg" onClick={() => setPx(px + 1)} aria-label="Más larga">
          +
        </button>
      </div>
      <button className="btn-primary mt-3 w-full" onClick={() => onSave(px / CARD_MM)}>
        Coincide: guardar
      </button>
    </div>
  );
}

const fmtCm = (mm: number) => String(Math.round(mm) / 10).replace('.', ',');
