import { describe, expect, it } from 'vitest';
import { FIGHT, SOUND, dodges, heat, lose, wanted } from '../../src/features/plane-chase/rules';

const fly = (v: number, s: number, lost = 0, f = FIGHT.normal) => { for (let i = 0; i < s * 60; i++) lost = lose(f, lost, v, 1 / 60); return lost; };
describe('the fight after you take a jet', () => {
  it('starts with two police jets and grows to six', () => {
    const f = FIGHT.normal; expect(wanted(f, 5, 0)).toBe(0); expect(wanted(f, f.first, 0)).toBe(2); expect(wanted(f, 999, 0)).toBe(6);
    expect(wanted(FIGHT.easy, 999, 0)).toBeLessThan(6); expect(wanted(FIGHT.hard, 999, 0)).toBeGreaterThan(6);
  });
  it('loses them slowly, one by one, and only faster than sound', () => {
    expect(fly(SOUND - 1, 60)).toBe(0); expect(fly(SOUND + 1, FIGHT.normal.lose / 2)).toBeCloseTo(0.5, 1); expect(fly(400, FIGHT.normal.lose + 1)).toBe(1);
    expect(wanted(FIGHT.normal, 999, 0.5)).toBe(3); expect(wanted(FIGHT.normal, 999, 0.99)).toBe(1); expect(wanted(FIGHT.normal, 999, 1)).toBe(0);
    const back = fly(200, 10, 0.5); expect(back).toBeLessThan(0.5); expect(back).toBeGreaterThan(0.3);
  });
  it('gets too hot before you have lost them all in one go, and cools down', () => {
    let h = 0, t = 0; while (h < 1) { h = heat(h, 400, 1 / 60); t += 1 / 60; } expect(t).toBeLessThan(FIGHT.normal.lose); expect(t).toBeGreaterThan(8); for (let i = 0; i < 600; i++) h = heat(h, 300, 1 / 60); expect(h).toBe(0);
  });
  it('a hard turn or a roll at the last moment makes a missile miss', () => {
    expect(dodges(0.5, 7, false)).toBe(true); expect(dodges(0.5, 1, true)).toBe(true); expect(dodges(0.5, 2, false)).toBe(false); expect(dodges(3, 9, true)).toBe(false);
  });
});
