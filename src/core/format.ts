// Pure helpers, copied as-is from src/legacy/000-helpers-rng-store.js (the game still uses the legacy copies).
// tests/unit/format.test.ts checks they behave exactly like the legacy code. Step 3 of the refactor switches the game over.

export const clamp = (v: number, a: number, b: number): number => v < a ? a : v > b ? b : v;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const wrapA = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Indian-style money: ₹5,350 · ₹1.25 lakh · ₹3.4 crore · ₹1,250 crore · ₹2.5 lakh crore, capped at ₹999+ lakh crore */
export const fmtR = (n: number | string): string => {
  n = +n || 0; if (n < 0) return '-' + fmtR(-n); if (!isFinite(n)) return '₹∞'; n = Math.round(n); if (n < 1e5) return '₹' + n.toLocaleString('en-IN');
  const u = (v: number, w: string) => { const d = v < 10 ? 2 : v < 100 ? 1 : 0, k = 10 ** d; return '₹' + (Math.floor(v * k + 1e-6) / k).toLocaleString('en-IN', { maximumFractionDigits: d }) + ' ' + w; };
  return n < 1e7 ? u(n / 1e5, 'lakh') : n < 1e12 ? u(n / 1e7, 'crore') : n < 1e15 ? u(n / 1e12, 'lakh crore') : '₹999+ lakh crore';
};

/** race time m:ss.s */
export const fmt = (t: number): string => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
