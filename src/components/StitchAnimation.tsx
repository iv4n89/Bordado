import { useEffect, useId, useState } from 'react';
import type { Frame, Shape } from '../stitches/model';

const STEP_MS = 2800;

/** Animación paso a paso de un punto: la tela, los agujeros numerados, el hilo por delante y por detrás. */
export function StitchAnimation({ frames, color = '#b84a62', autoPlay = true }: { frames: Frame[]; color?: string; autoPlay?: boolean }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const frame = frames[Math.min(i, frames.length - 1)];
  const last = i >= frames.length - 1;

  useEffect(() => {
    if (!playing || last) return;
    const t = setTimeout(() => setI((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, i, last]);

  const go = (n: number) => {
    setPlaying(false);
    setI(Math.max(0, Math.min(frames.length - 1, n)));
  };

  return (
    <div>
      <Fabric frame={frame} color={color} />
      <p className="mt-3 min-h-[4.5rem] text-[15px] leading-snug" aria-live="polite">
        <span className="mr-1.5 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent tabular-nums">
          {i + 1}/{frames.length}
        </span>
        {frame.say}
      </p>
      <div className="mt-1 flex items-center gap-2">
        <button className="btn-outline h-10 w-12 p-0 text-lg" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Paso anterior">
          ‹
        </button>
        {last ? (
          <button
            className="btn-primary h-10 flex-1"
            onClick={() => {
              setI(0);
              setPlaying(true);
            }}
          >
            ↺ Ver otra vez
          </button>
        ) : (
          <button className="btn-primary h-10 flex-1" onClick={() => setPlaying(!playing)}>
            {playing ? '❚❚ Pausa' : '▶ Reproducir'}
          </button>
        )}
        <button className="btn-outline h-10 w-12 p-0 text-lg" onClick={() => go(i + 1)} disabled={last} aria-label="Paso siguiente">
          ›
        </button>
      </div>
    </div>
  );
}

/** El punto terminado, sin controles (para las listas). */
export function StitchPreview({ frames, color = '#b84a62' }: { frames: Frame[]; color?: string }) {
  return <Fabric frame={frames[frames.length - 1]} color={color} still />;
}

function Fabric({ frame, color, still = false }: { frame: Frame; color: string; still?: boolean }) {
  const fresh = new Set(still ? [] : frame.fresh);
  const weave = useId();
  return (
    <svg viewBox="0 0 240 120" className="block w-full rounded-xl border border-line" role="img" aria-label={still ? 'Punto terminado' : frame.say}>
      <defs>
        <pattern id={weave} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#f4ecdf" />
          <path d="M0 2h4M2 0v4" stroke="#e6dac8" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="240" height="120" fill={`url(#${CSS.escape(weave)})`} />
      {frame.shapes.map((s) => (
        <ShapeView key={s.id} s={s} color={color} fresh={fresh.has(s.id)} />
      ))}
      {!still &&
        frame.holes.map((h) => (
        <g key={h.n}>
          <circle cx={h.p[0]} cy={h.p[1]} r="1.8" fill="#4a3b33" opacity="0.55" />
          <text x={h.p[0]} y={h.p[1] - 7} textAnchor="middle" fontSize="8" fontWeight="700" fill="#4a3b33">
            {h.n}
          </text>
        </g>
      ))}
      {!still && frame.needle && <NeedleMark p={frame.needle.p} up={frame.needle.up} />}
      {!still && (
        <text x="6" y="114" fontSize="6.5" fill="#8a7a6e">
          ─ delante · ┄ por detrás
        </text>
      )}
    </svg>
  );
}

/** Mezcla un color #rrggbb con blanco (k = 0…1). */
function lighten(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * k);
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

function ShapeView({ s, color: base, fresh }: { s: Shape; color: string; fresh: boolean }) {
  const draw = fresh ? 'stitch-draw' : undefined;
  const color = s.tone === 'light' ? lighten(base, 0.5) : base;
  switch (s.kind) {
    case 'guide':
      return <path d={s.d} fill="none" stroke="#6f9fc4" strokeWidth="0.9" strokeDasharray="3 2" opacity="0.8" />;
    case 'back':
      return <path d={s.d} fill="none" stroke="#7d6d62" strokeWidth="1.1" strokeDasharray="2.5 2.5" opacity="0.6" className={fresh ? 'stitch-fade' : undefined} />;
    case 'needle':
      return (
        <g className={fresh ? 'stitch-fade' : undefined}>
          <path d={s.d} stroke="#9aa0a6" strokeWidth="2.4" strokeLinecap="round" />
          <path d={s.d} stroke="#e8eaed" strokeWidth="0.8" strokeLinecap="round" />
        </g>
      );
    case 'knot':
      return <path d={s.d} fill={color} stroke="#00000055" strokeWidth="0.8" className={fresh ? 'stitch-fade' : undefined} />;
    default:
      // hilo por delante, bucles y vueltas: con un borde oscuro para dar volumen
      return (
        <g>
          <path d={s.d} fill="none" stroke="#00000040" strokeWidth={s.kind === 'front' ? 4.4 : 3.6} strokeLinecap="round" pathLength={1} className={draw} />
          <path d={s.d} fill="none" stroke={color} strokeWidth={s.kind === 'front' ? 3.2 : 2.4} strokeLinecap="round" pathLength={1} className={draw} />
        </g>
      );
  }
}

/** Dónde está la aguja: ⊙ sale hacia ti, ⊗ entra en la tela. */
function NeedleMark({ p, up }: { p: readonly [number, number]; up: boolean }) {
  const [x, y] = p;
  return (
    <g className="stitch-fade">
      <circle cx={x} cy={y} r="6" fill="none" stroke={up ? '#2f7d5b' : '#b8452f'} strokeWidth="1.4" />
      {up ? (
        <circle cx={x} cy={y} r="1.8" fill="#2f7d5b" />
      ) : (
        <path d={`M${x - 3} ${y - 3}l6 6m0 -6l-6 6`} stroke="#b8452f" strokeWidth="1.3" />
      )}
      <text x={x} y={y + 15} textAnchor="middle" fontSize="7" fontWeight="600" fill={up ? '#2f7d5b' : '#b8452f'}>
        {up ? 'sale' : 'entra'}
      </text>
    </g>
  );
}
