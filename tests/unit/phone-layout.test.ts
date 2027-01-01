import { describe, expect, it } from 'vitest';
import { AF_DEF, fit } from '../../src/features/water-phone-controls/layout';
import { iconOf, mask, names, words } from '../../src/features/phone-buttons/icons';
import { along, amount, ease, side } from '../../src/features/phone-buttons/steer';

const SETS = { car: 'left right horn zap gas brake hand nos use', foot: 'left right zap gas brake hand nos use', jet: 'left right up down gas brake hand nos use jgun jmis jgear', chased: 'left right up down gas brake hand nos jgun jmis jgear jflr', ship: 'left right up down gas brake hand nos use lock hyper', wheel: 'wheel horn zap gas brake hand nos use' };
describe('phone buttons', () => {
  for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430], [1180, 820], [360, 740], [375, 667], [390, 844], [430, 932], [820, 1180]]) it(`no two touch each other or leave the screen: ${w}x${h}`, () => {
    const D = AF_DEF[h > w ? 'port' : 'land'], S = fit(w, h);
    for (const [set, ids] of Object.entries(SETS)) { const L = ids.split(' ').filter(id => !(id === 'zap' || id === 'horn') || set !== 'wheel' || h > w || D[id]).map(id => { const [s, x, y, z] = D[id]; return { id, x: s === 'l' ? x * S : w - x * S, y: y * S, r: z * S / 2 }; });
      for (const a of L) { expect(a.x - a.r, a.id).toBeGreaterThanOrEqual(2); expect(a.x + a.r, a.id).toBeLessThanOrEqual(w - 2); expect(a.y + a.r, a.id).toBeLessThan(h * 0.72);
        for (const b of L) if (a.id < b.id && a.id !== 'wheel' && b.id !== 'wheel') expect(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r, `${set}: ${a.id} ${b.id}`).toBeGreaterThan(1); } }
  });
  it('every word has a picture that exists', () => { for (const w of words) expect(names).toContain(iconOf(w)); for (const n of names) expect(mask(n)).not.toContain('undefined'); });
  it('slides from one arrow to the other', () => {
    const a: [number, number] = [50, 300], b: [number, number] = [150, 300]; expect(along(50, 300, a, b)).toBe(-1); expect(along(150, 340, a, b)).toBe(1); expect(along(100, 0, a, b)).toBeCloseTo(0);
    expect(side(0.05, -1)).toBe(-1); expect(side(0.2, -1)).toBe(1); expect(side(-0.02, 0)).toBe(-1);
  });
  it('a short tap is a small turn, holding goes all the way', () => {
    let s = ease(0, 1, 1 / 60); expect(s).toBeLessThan(0.5); for (let i = 0; i < 20; i++) s = ease(s, 1, 1 / 60); expect(s).toBe(1); expect(ease(1, -1, 1 / 60)).toBeLessThan(0); expect(amount(0.1)).toBe(0.5); expect(amount(1)).toBe(1);
  });
});
