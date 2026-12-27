// The jet challenges' numbers: medals, landing marks, and two saves put together.
import { describe, expect, it } from 'vitest';
import { COURSES, landScore, medalFor, mergeBest } from '../../src/features/jet-challenges/courses';

const id = (s: string): any => (COURSES as any[]).find(c => c.id === s);
describe('jet challenges', () => {
  it('gives medals: a race wants a low time, the others want many points', () => {
    const r = id('race1'), l = id('land1');
    expect([r.medal[0] + 1, r.medal[0] - 1, r.medal[1] - 1, r.medal[2] - 1].map(v => medalFor(r, v))).toEqual([0, 1, 2, 3]);
    expect([l.medal[0] - 1, l.medal[0], l.medal[1], l.medal[2]].map(v => medalFor(l, v))).toEqual([0, 1, 2, 3]);
  });
  it('marks a landing from 0 to 100', () => {
    const good = { sink: 1, off: 0, along: 260, len: 1100, on: true, roll: 200, bounces: 0 };
    expect(landScore(good).total).toBeGreaterThan(90); expect(landScore(good).total).toBeLessThanOrEqual(100);
    const bad = landScore({ ...good, sink: 14, off: 200, on: false, roll: 1500, bounces: 9 }).total; expect(bad).toBeGreaterThanOrEqual(0); expect(bad).toBeLessThan(20);
    const belly = landScore({ ...good, belly: true }); expect([belly.soft, belly.stop]).toEqual([0, 0]); expect(belly.total).toBeGreaterThan(10); expect(belly.total).toBeLessThan(35);   // wheels up: low, but not nothing
  });
  it('keeps the best of two devices, and copes with old saves that have none', () => {
    expect(mergeBest(undefined, undefined)).toBe(null);
    expect(mergeBest({ race1: { b: 60, m: 2, n: 1 } }, { race1: { b: 58, m: 1, n: 3 }, land1: { b: 80, m: 2, n: 0 } })).toEqual({ race1: { b: 58, m: 2, n: 3 }, land1: { b: 80, m: 2, n: 0 } });
    expect(mergeBest({ land1: { b: 80, m: 2, n: 0 } }, { land1: { b: null, m: 0, n: 0 } })).toEqual({ land1: { b: 80, m: 2, n: 0 } });
  });
});
