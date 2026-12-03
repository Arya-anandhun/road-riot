import { describe, it, expect } from 'vitest';
import { fmtR, fmt, clamp, lerp, wrapA } from '../../src/core/format';
import { legacyHelpers } from './legacy';

const L = legacyHelpers();

describe('fmtR (rupees)', () => {
  it('formats like the game', () => {
    expect(fmtR(5350)).toBe('₹5,350');
    expect(fmtR(123456)).toBe('₹1.23 lakh');
    expect(fmtR(34e6)).toBe('₹3.4 crore');
    expect(fmtR(125e8)).toBe('₹1,250 crore');
    expect(fmtR(9e26)).toBe('₹999+ lakh crore');
    expect(fmtR(-2500)).toBe('-₹2,500');
    expect(fmtR(Infinity)).toBe('₹∞');
    expect(fmtR('abc')).toBe('₹0');
  });
  it('matches the legacy fmtR everywhere', () => {
    const xs = [0, 1, 99.5, 999, 1e5 - 1, 1e5, 250000, 999999, 1e7, 12345678, 1e11, 1e12, 2.5e12, 1e15, -1e9, NaN];
    for (let k = 0; k < 400; k++) xs.push(Math.floor(10 ** (k / 25)), 10 ** (k / 25) * 1.37);
    for (const x of xs) expect(fmtR(x)).toBe(L.fmtR(x));
  });
});

describe('small maths helpers', () => {
  it('match the legacy ones', () => {
    for (const t of [0, 1.25, 59.96, 61, 3599.9]) expect(fmt(t)).toBe(L.fmt(t));
    for (const [v, a, b] of [[5, 0, 1], [-1, 0, 1], [0.5, 0, 1]]) expect(clamp(v, a, b)).toBe(L.clamp(v, a, b));
    expect(lerp(2, 4, 0.25)).toBe(L.lerp(2, 4, 0.25));
    for (const a of [0, 3.5, -7, 100]) expect(wrapA(a)).toBe(L.wrapA(a));
  });
});
