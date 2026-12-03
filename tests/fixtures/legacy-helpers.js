// FROZEN copy of the helpers as they were in the one-file game (src/legacy/000-helpers-rng-store.js before refactor
// Step 3 moved them into src/core/format.ts and src/core/rng.ts). The unit tests compare the core against it. Never edit.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// huge amounts (from the admin money command) are shown in crore / lakh crore so they fit on screen
// Indian-style money: ₹5,350 · ₹1.25 lakh · ₹3.4 crore · ₹1,250 crore · ₹2.5 lakh crore, capped at ₹999+ lakh crore (group AG)
const fmtR = n => { n = +n || 0; if (n < 0) return '-' + fmtR(-n); if (!isFinite(n)) return '₹∞'; n = Math.round(n); if (n < 1e5) return '₹' + n.toLocaleString('en-IN');
  const u = (v, w) => { const d = v < 10 ? 2 : v < 100 ? 1 : 0, k = 10 ** d; return '₹' + (Math.floor(v * k + 1e-6) / k).toLocaleString('en-IN', { maximumFractionDigits: d }) + ' ' + w; };
  return n < 1e7 ? u(n / 1e5, 'lakh') : n < 1e12 ? u(n / 1e7, 'crore') : n < 1e15 ? u(n / 1e12, 'lakh crore') : '₹999+ lakh crore'; };
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
let seed = 20261024;
const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
