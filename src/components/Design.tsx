import { useId } from 'react';
import { DESIGN_SIZE, type Part, type Practice, type Thread } from '../practice';

/**
 * El dibujo de una práctica.
 * - preview: todo bordado con sus colores
 * - guide: lo hecho en color, el paso actual resaltado con flechas, lo pendiente como el calco
 * - trace: solo líneas finas, para calcar o imprimir
 */
export function Design({
  practice,
  mode,
  current = -1,
  done = [],
  className = '',
}: {
  practice: Practice;
  mode: 'preview' | 'guide' | 'trace';
  current?: number;
  done?: number[];
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const weave = `weave${uid}`;
  const head = `arrow${uid}`;
  const threadOf = new Map<string, Thread>();
  const stepOf = new Map<string, number>();
  practice.steps.forEach((s, i) =>
    s.parts.forEach((p) => {
      threadOf.set(p, s.thread);
      stepOf.set(p, i);
    }),
  );
  const step = mode === 'guide' ? practice.steps[current] : undefined;

  return (
    <svg
      viewBox={`0 0 ${DESIGN_SIZE} ${DESIGN_SIZE}`}
      className={`block ${className}`}
      role="img"
      aria-label={step ? `${practice.name}: ${step.title}` : practice.name}
    >
      <defs>
        <pattern id={weave} width="3" height="3" patternUnits="userSpaceOnUse">
          <rect width="3" height="3" fill="#f4ecdf" />
          <path d="M0 1.5h3M1.5 0v3" stroke="#e8dccb" strokeWidth="0.4" />
        </pattern>
        <marker id={head} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#1f2a44" />
        </marker>
      </defs>
      <rect width={DESIGN_SIZE} height={DESIGN_SIZE} fill={mode === 'trace' ? '#ffffff' : `url(#${weave})`} />

      {practice.parts.map((p) => {
        const i = stepOf.get(p.id) ?? -1;
        const thread = threadOf.get(p.id);
        if (mode === 'trace' || !thread) return <PartView key={p.id} part={p} look="trace" />;
        if (mode === 'preview' || done.includes(i)) return <PartView key={p.id} part={p} look="stitched" color={thread.hex} />;
        if (i === current) return <PartView key={p.id} part={p} look="current" color={thread.hex} />;
        return <PartView key={p.id} part={p} look="pending" />;
      })}

      {step && (
        <g>
          {step.slant?.map((d) => (
            <path key={d} d={d} stroke="#3b7fc4" strokeWidth="0.7" strokeLinecap="round" />
          ))}
          {step.arrows.map((d) => (
            <path key={d} d={d} fill="none" stroke="#1f2a44" strokeWidth="1.1" strokeLinecap="round" markerEnd={`url(#${head})`} />
          ))}
          {step.order?.map((o) => (
            <g key={o.n}>
              <circle cx={o.x} cy={o.y} r="4.6" fill="#1f2a44" />
              <text x={o.x} y={o.y + 2.3} textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#fff">
                {o.n}
              </text>
            </g>
          ))}
          {step.start && (
            <g>
              <circle cx={step.start[0]} cy={step.start[1]} r="4" fill="none" stroke="#2f7d5b" strokeWidth="1.2" />
              <circle cx={step.start[0]} cy={step.start[1]} r="1.3" fill="#2f7d5b" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

function PartView({ part, look, color = '#333' }: { part: Part; look: 'stitched' | 'current' | 'pending' | 'trace'; color?: string }) {
  const cls = look === 'current' ? 'pulse-part' : undefined;
  if (look === 'trace' || look === 'pending') {
    const stroke = look === 'trace' ? '#222' : '#6f9fc4';
    const dash = look === 'pending' ? '2.2 1.6' : undefined;
    if (part.kind === 'dot') {
      const [x, y] = part.d.split(' ').map(Number);
      return <circle cx={x} cy={y} r="1.3" fill={look === 'trace' ? '#222' : 'none'} stroke={stroke} strokeWidth="0.6" />;
    }
    return (
      <g fill="none" stroke={stroke} strokeWidth={look === 'trace' ? 0.7 : 0.8} strokeDasharray={dash} strokeLinecap="round">
        <path d={part.d} />
      </g>
    );
  }
  switch (part.kind) {
    case 'dot': {
      const [x, y] = part.d.split(' ').map(Number);
      return (
        <g className={cls}>
          <circle cx={x} cy={y} r="2.3" fill={color} stroke="#00000040" strokeWidth="0.5" />
          <circle cx={x - 0.7} cy={y - 0.7} r="0.7" fill="#ffffff70" />
        </g>
      );
    }
    case 'fill':
      return <path className={cls} d={part.d} fill={color} stroke="#00000030" strokeWidth="0.6" strokeLinejoin="round" />;
    case 'loop':
      return (
        <g className={cls} fill="none" strokeLinecap="round">
          <path d={part.d} stroke="#00000030" strokeWidth="3" />
          <path d={part.d} stroke={color} strokeWidth="2.2" />
          {part.tie && <path d={part.tie} stroke={color} strokeWidth="2" />}
        </g>
      );
    default:
      return (
        <g className={cls} fill="none" strokeLinecap="round">
          <path d={part.d} stroke="#00000030" strokeWidth="3.2" />
          <path d={part.d} stroke={color} strokeWidth="2.4" />
        </g>
      );
  }
}
