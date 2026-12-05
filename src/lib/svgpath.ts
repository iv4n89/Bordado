/** Una orden de trazado en el formato de jsPDF `path()`: m (mover), l (línea), c (curva), h (cerrar). */
export interface PathOp {
  op: 'm' | 'l' | 'c' | 'h';
  c: number[];
}

/**
 * Convierte un trazado SVG sencillo (M, L, C, Z, absolutos o relativos) en órdenes de jsPDF,
 * escaladas y desplazadas: x' = ox + x·k, y' = oy + y·k.
 */
export function svgPathToOps(d: string, k = 1, ox = 0, oy = 0): PathOp[] {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const ops: PathOp[] = [];
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  const num = () => {
    const t = tokens[i++];
    if (t === undefined || /[a-zA-Z]/.test(t)) throw new Error(`Trazado incompleto: ${d}`);
    return Number(t);
  };
  const out = (op: PathOp['op'], pts: number[]) => ops.push({ op, c: pts.map((v, j) => (j % 2 ? oy + v * k : ox + v * k)) });

  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0;
    const by = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
        x = bx + num();
        y = by + num();
        sx = x;
        sy = y;
        out('m', [x, y]);
        cmd = rel ? 'l' : 'L'; // pares siguientes = líneas
        break;
      case 'L':
        x = bx + num();
        y = by + num();
        out('l', [x, y]);
        break;
      case 'H':
        x = bx + num();
        out('l', [x, y]);
        break;
      case 'V':
        y = by + num();
        out('l', [x, y]);
        break;
      case 'C': {
        const p = [bx + num(), by + num(), bx + num(), by + num(), bx + num(), by + num()];
        x = p[4];
        y = p[5];
        out('c', p);
        break;
      }
      case 'Z':
        ops.push({ op: 'h', c: [] });
        x = sx;
        y = sy;
        break;
      default:
        throw new Error(`Orden de trazado no soportada: ${cmd}`);
    }
  }
  return ops;
}
