import { describe, expect, it } from 'vitest';
import { OUT_S, fresh, shipG, sight, step } from '../../src/features/g-force/rules';

const hold = (g: number, s: number, b = fresh(), fps = 60) => { let out = -1; for (let i = 0; i < s * fps; i++) if (step(b, g, 1 / fps) && out < 0) out = i / fps; return { b, out }; };

describe('high g', () => {
  it('leaves gentle flying alone', () => expect(hold(5, 60).b.dark).toBe(0));
  it('passes out after a few seconds of the hardest pull, sooner the harder', () => {
    const nine = hold(9, 10).out, seven = hold(7, 10).out; expect(nine).toBeGreaterThan(1.5); expect(nine).toBeLessThan(4); expect(seven).toBeGreaterThan(nine + 2);
  });
  it('is the same on a slow computer', () => expect(Math.abs(hold(9, 10, fresh(), 20).out - hold(9, 10).out)).toBeLessThan(0.3));
  it('comes back when you ease off, and wakes you after two seconds', () => {
    const b = hold(9, 1.5).b; expect(b.dark).toBeGreaterThan(0.2); expect(hold(1, 4, b).b.dark).toBe(0);
    const c = fresh(); while (!step(c, 9, 1 / 60)); expect(c.out).toBe(OUT_S); hold(1, OUT_S + 0.1, c); expect(c.out).toBe(0); expect(c.dark).toBeLessThan(0.85); hold(1, 3, c); expect(c.dark).toBe(0);
  });
  it('takes the colours first, then the edges, then everything', () => {
    expect(sight(0.1)).toEqual({ grey: 0, edge: 0, black: 0 }); const m = sight(0.5); expect(m.grey).toBeGreaterThan(m.edge); expect(m.black).toBe(0); expect(sight(1)).toEqual({ grey: 1, edge: 1, black: 1 });
  });
  it('a spaceship needs speed and a hard turn', () => { expect(shipG(0, 1, true)).toBe(1); expect(shipG(1.1, 0.2, false)).toBeLessThan(3); expect(shipG(1.1, 1, true)).toBeGreaterThan(8); expect(shipG(3, 9, true)).toBe(9); });
});
