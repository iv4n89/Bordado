import { describe, expect, it } from 'vitest';
import { svgPathToOps } from '../lib/svgpath';
import { stitch } from '../stitches/library';
import { DESIGN_SIZE, PRACTICES, threadsOf } from '.';

describe('prácticas', () => {
  for (const p of PRACTICES) {
    describe(p.name, () => {
      const ids = p.parts.map((x) => x.id);

      it('partes con id único y cada una en exactamente un paso', () => {
        expect(new Set(ids).size).toBe(ids.length);
        const used = p.steps.flatMap((s) => s.parts);
        expect([...used].sort()).toEqual([...ids].sort());
      });

      it('cada paso usa un punto de la biblioteca', () => {
        for (const s of p.steps) expect(stitch(s.stitch), s.id).toBeDefined();
      });

      it('los trazados son válidos y caben en el lienzo', () => {
        const paths = [...p.parts.filter((x) => x.kind !== 'dot').flatMap((x) => [x.d, x.tie ?? '']), ...p.steps.flatMap((s) => [...s.arrows, ...(s.slant ?? [])])];
        for (const d of paths.filter(Boolean))
          for (const op of svgPathToOps(d)) for (const v of op.c) expect(v >= 0 && v <= DESIGN_SIZE, d).toBe(true);
        for (const dot of p.parts.filter((x) => x.kind === 'dot')) expect(dot.d).toMatch(/^[\d.]+ [\d.]+$/);
      });

      it('hebras entre 1 y 6 y colores en hex', () => {
        for (const s of p.steps) {
          expect(s.strands).toBeGreaterThanOrEqual(1);
          expect(s.strands).toBeLessThanOrEqual(6);
          expect(s.thread.hex).toMatch(/^#[0-9A-F]{6}$/i);
        }
        expect(threadsOf(p).length).toBe(new Set(p.steps.map((s) => s.thread.code)).size);
      });
    });
  }
});
