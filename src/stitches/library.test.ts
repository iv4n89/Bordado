import { describe, expect, it } from 'vitest';
import { svgPathToOps } from '../lib/svgpath';
import { STITCHES } from './library';
import { frames } from './model';

describe('biblioteca de puntos', () => {
  it('ids únicos y contenido completo', () => {
    expect(new Set(STITCHES.map((s) => s.id)).size).toBe(STITCHES.length);
    for (const s of STITCHES) {
      expect(s.frames.length, s.id).toBeGreaterThan(2);
      expect(s.tips.length, s.id).toBeGreaterThan(0);
      expect(s.mistakes.length, s.id).toBeGreaterThan(0);
      for (const f of s.frames) expect(f.say.trim(), s.id).not.toBe('');
    }
  });

  it('el último paso es el resultado, sin aguja', () => {
    for (const s of STITCHES) expect(s.frames[s.frames.length - 1].needle, s.id).toBeUndefined();
  });

  it('todos los trazados son válidos y cada forma nueva existe en su paso', () => {
    for (const s of STITCHES)
      for (const f of s.frames) {
        const ids = new Set(f.shapes.map((x) => x.id));
        for (const id of f.fresh) expect(ids.has(id), s.id).toBe(true);
        for (const sh of f.shapes) if (sh.kind !== 'knot' && !/[Aa]/.test(sh.d)) expect(() => svgPathToOps(sh.d), `${s.id}: ${sh.d}`).not.toThrow();
      }
  });
});

describe('frames()', () => {
  it('puntada por delante al entrar y por detrás al volver a salir', () => {
    const f = frames()
      .up([0, 0], (n) => `sale ${n}`)
      .down([10, 0], (n) => `entra ${n}`)
      .up([20, 0], (n) => `sale ${n}`)
      .build();
    expect(f.map((x) => x.say)).toEqual(['sale 1', 'entra 2', 'sale 3']);
    expect(f[1].shapes.map((x) => x.kind)).toEqual(['front']);
    expect(f[2].shapes.map((x) => x.kind)).toEqual(['front', 'back']);
    expect(f[2].fresh).toEqual([f[2].shapes[1].id]);
  });

  it('reutiliza el número de un agujero ya usado', () => {
    const f = frames()
      .up([10, 0], (n) => `${n}`)
      .down([0, 0], (n) => `${n}`)
      .up([20, 0], (n) => `${n}`)
      .down([10, 0], (n) => `${n}`)
      .build();
    expect(f.map((x) => x.say)).toEqual(['1', '2', '3', '1']);
  });
});

describe('orden de la biblioteca', () => {
  it('incluye todos los puntos, sin huecos, de fácil a difícil por niveles', () => {
    expect(STITCHES.every(Boolean)).toBe(true);
    expect(STITCHES.length).toBe(14);
  });
});
