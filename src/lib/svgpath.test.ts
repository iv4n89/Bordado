import { describe, expect, it } from 'vitest';
import { svgPathToOps } from './svgpath';

describe('svgPathToOps', () => {
  it('convierte M, L, C y Z absolutos', () => {
    expect(svgPathToOps('M0 0L10 0C10 5 5 10 0 10Z')).toEqual([
      { op: 'm', c: [0, 0] },
      { op: 'l', c: [10, 0] },
      { op: 'c', c: [10, 5, 5, 10, 0, 10] },
      { op: 'h', c: [] },
    ]);
  });

  it('escala y desplaza', () => {
    expect(svgPathToOps('M10 20L30 40', 0.5, 100, 200)).toEqual([
      { op: 'm', c: [105, 210] },
      { op: 'l', c: [115, 220] },
    ]);
  });

  it('entiende relativos, comas y números pegados', () => {
    expect(svgPathToOps('m1,1l2-1h3v-1')).toEqual([
      { op: 'm', c: [1, 1] },
      { op: 'l', c: [3, 0] },
      { op: 'l', c: [6, 0] },
      { op: 'l', c: [6, -1] },
    ]);
  });

  it('repite la orden con varios pares', () => {
    expect(svgPathToOps('M0 0 1 1 2 2').map((o) => o.op)).toEqual(['m', 'l', 'l']);
  });
});
