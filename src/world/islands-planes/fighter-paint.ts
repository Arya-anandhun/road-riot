// @ts-nocheck — same style as ./index.ts
import { L as LG, game, wrap } from '@core';
import { canvasTex, secAt } from '../../vehicles/aircraft/shapes';

/* ================= the Storm Hawk's paint =================
   The paint jobs you can choose, and the pictures on the skin: panels in slightly different greys with saw-tooth edges,
   panel lines, rivets, brushed metal and a little dirt. Everything is drawn once and shared by all the jets; a paint job
   only changes the colours. */

// main: the skin, fin: the two tails, accent: stripes, mark: the letters. metal and rough: how shiny
export const PAINTS = [
  { id: 'silver', name: 'Silver', main: 0x8f959e, fin: 0x5f6874, accent: 0x465263, price: 0, mark: 0x333b46, metal: 0.5, rough: 0.95, env: 1.1 },
  { id: 'stealth', name: 'Dark Stealth', main: 0x3a3f47, fin: 0x2a2e35, accent: 0x7d8794, price: 15000, mark: 0x98a2ae, metal: 0.45, rough: 1.1, env: 0.9 },
  { id: 'desert', name: 'Desert', main: 0xa98d63, fin: 0x86693f, accent: 0x5f4628, price: 10000, mark: 0x5a4226, metal: 0.22, rough: 1.25, env: 0.75 },
  { id: 'arctic', name: 'Arctic', main: 0xb2b9c0, fin: 0x8fa6b8, accent: 0x2f8fc0, price: 10000, mark: 0x2f6f98, metal: 0.18, rough: 1.2, env: 0.9 },
  { id: 'neon', name: 'Neon Pink', main: 0xd92f82, fin: 0x37264a, accent: 0x4ff0ff, price: 25000, mark: 0xffffff, metal: 0.35, rough: 1.1, env: 1 },
  { id: 'gold', name: 'Gold', main: 0xb5842c, fin: 0x94691c, accent: 0x2b2118, price: 60000, mark: 0x3a2a12, metal: 0.6, rough: 1.25, env: 0.9 },
];
const byId = id => PAINTS.find(p => p.id === id);
/* LG.jetPaint: the paint shop. set(id) puts a paint on your jet; if you don't own it yet it buys it first (and says false when
   you can't pay). Saved in game.save.jetPaint = { id, own: [ids you bought] } */
export function paintShop(){
  const S = () => { const s = game.save.jetPaint; return s && typeof s === 'object' ? s : null; };
  const owned = id => { const p = byId(id), s = S(); return !!p && (!p.price || !!(s && Array.isArray(s.own) && s.own.includes(id))); };
  const get = () => { const s = S(); return s && owned(s.id) ? s.id : PAINTS[0].id; };
  function set(id){
    const p = byId(id); if (!p) return false; const s = S(), own = s && Array.isArray(s.own) ? s.own.slice() : [];
    if (!owned(id)){ if (game.cash < p.price) return false; LG.addCash(-p.price); own.push(id); }
    game.save.jetPaint = { id, own }; LG.persist(); return true;
  }
  // two saves joined (this device and your account): keep every paint you bought
  wrap('mergeSaves', n => function(a, b){ const m = n.apply(this, arguments), own = [a, b].flatMap(q => (q && q.jetPaint && Array.isArray(q.jetPaint.own)) ? q.jetPaint.own : []); if (m.jetPaint) m.jetPaint = Object.assign({}, m.jetPaint, { own: [...new Set(own)] }); return m; });
  return { list: PAINTS, get, set, owned };
}
// what a jet wears: a paint job's id, or a colour number: silver with that accent
export const paintOf = (p, accent) => { const base = byId(p) || PAINTS[0], a = accent === undefined ? null : accent; return a === null ? base : Object.assign({}, base, { id: base.id + a, accent: a }); };

/* the skin pictures. The main one is the jet seen from above, 16 m across; the empty strips beside the wings hold the belly
   (left) and the tail fins (right). WG, TP, FN: the wing, tail plane and fin shapes; sill(z): the edge of the canopy */
export const FINX = 5.72;
export function skinTex(HI, { WG, TP, FN, HG, sill }){
  const N = HI ? 2048 : 1024, BELLY = -5.85;
  const draw = kind => (g, w, h) => {
    const k = w / 16, U = x => (x + 8) * k, W = z => h - (z + 8) * k, col = kind === 'col', bmp = kind === 'bump';
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = col ? '#dcdee1' : bmp ? '#808080' : '#7c7c7c'; g.fillRect(0, 0, w, h); g.lineJoin = 'round'; g.lineCap = 'round';
    const path = P => { g.beginPath(); P.forEach(([x, z], i) => i ? g.lineTo(U(x), W(z)) : g.moveTo(U(x), W(z))); };
    const tone = (P, t) => { if (bmp) return; path(P); g.closePath(); const a = abs(t); g.fillStyle = col ? (t < 0 ? `rgba(58,64,74,${a * 0.3})` : `rgba(255,255,255,${a * 0.45})`) : (t < 0 ? `rgba(0,0,0,${a * 0.75})` : `rgba(255,255,255,${a * 0.6})`); g.fill(); };
    const line = (P, wd = 1, a = 0.62) => { path(P); g.lineWidth = max(bmp ? 0.9 : 0.8, wd * w / 1500); g.strokeStyle = col ? `rgba(44,49,58,${a})` : bmp ? '#4a4a4a' : 'rgba(235,235,235,.5)'; g.stroke();
      if (col){ g.save(); g.translate(0, max(1, w / 1400)); path(P); g.lineWidth = max(0.7, w / 2000); g.strokeStyle = `rgba(255,255,255,${a * 0.45})`; g.stroke(); g.restore(); } };   // a thin bright edge under each line, as if the light catches it
    const { abs, max, min, hypot } = Math, both = f => { for (const s of [-1, 1]) f(P => P.map(([x, z]) => [x * s, z]), s); };
    // from a to b in a saw-tooth: n teeth of height t
    const zig = (a, b, n, t) => { const L = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * t, nz = (b[0] - a[0]) / L * t, P = [a]; for (let i = 0; i < n; i++){ const q = (i + 0.5) / n, r = (i + 1) / n; P.push([a[0] + (b[0] - a[0]) * q + nx, a[1] + (b[1] - a[1]) * q + nz], [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]); } return P; };
    const rivets = P => { if (!HI) return; g.fillStyle = col ? 'rgba(52,58,68,.3)' : bmp ? '#a2a2a2' : 'rgba(0,0,0,0)'; for (let i = 1; i < P.length; i++){ const [a, b] = [P[i - 1], P[i]], L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 0.085), nx = (b[1] - a[1]) / L * 0.032, nz = -(b[0] - a[0]) / L * 0.032; for (let j = 1; j < n; j++) for (const s of [-1, 1]){ g.beginPath(); g.arc(U(a[0] + (b[0] - a[0]) * j / n + nx * s), W(a[1] + (b[1] - a[1]) * j / n + nz * s), w / 2048 * 0.95, 0, 7); g.fill(); } } };

    /* ---- the body from above and (same idea, other panels) the belly in its own strip ---- */
    const body = (cx, zs, cuts, wide) => {
      for (let j = 0; j < zs.length - 1; j++){ const z0 = zs[j], z1 = zs[j + 1]; let c = cuts.filter(() => rnd() > 0.22); if (c.length < 2) c = cuts.slice(0, 2); c = [0, ...c, wide];
        for (let i = 0; i < c.length - 1; i++){ const a = c[i], b = c[i + 1], t = (rnd() * 2 - 1) * 0.36, n = b - a > 0.6 ? 2 : 1, tooth = i % 2 || rnd() < 0.55 ? 0.09 + rnd() * 0.05 : 0; const top = tooth ? zig([a, z0], [b, z0], n, -tooth) : [[a, z0], [b, z0]], put = f => cx === null ? both(f) : f(P => P.map(([x, z]) => [cx - x, z]));
          put(M => { tone(M([...top, [b, z1], [a, z1]]), t); line(M(top), 1.1); if (i) { line(M([[a, z0], [a, z1]]), 0.9, 0.5); rivets(M([[a, z0], [a, z1]])); } rivets(M(top)); }); } }
    };
    body(null, [6.9, 6.1, 5.3, 4.4, 3.5, 2.66, 1.95, 1.2, 0.45, -0.35, -1.2, -2.05, -2.9, -3.75, -4.55, -5.3, -6.0, -6.8], [0.36, 0.72, 1.12, 1.46], 1.9);
    body(BELLY, [6.9, 5.9, 4.9, 3.4, 2.4, -3.4, -4.2, -5.1, -5.9, -6.8], [0.68, 1.1, 1.5], 1.9);
    // belly: the big weapon-bay doors and the wheel doors, with saw-tooth ends
    { const B = P => P.map(([x, z]) => [BELLY - x, z]), bay = [...zig([0.02, 1.7], [0.72, 1.7], 2, -0.22), ...zig([0.72, -2.9], [0.02, -2.9], 2, -0.22)]; tone(B(bay), 0.3); line(B(bay), 2, 0.8); rivets(B(bay)); line(B([[0.36, 1.6], [0.36, -2.8]]), 1.2); for (const [wd, cut] of [[[[0.8, -0.12], [1.46, -0.24], [1.46, -1.34], [0.8, -1.46], [0.8, -0.12]], [0.8, 1.46, -1.03]], [[[0, 5.42], [0.21, 5.26], [0.21, 4.08], [0, 4.08], [0, 5.42]], [0, 0.21, 4.56]]]){ tone(B(wd), -0.25); line(B(wd), 1.8, 0.75); line(B([[cut[0], cut[2]], [cut[1], cut[2]]]), 1.4, 0.7); } }   // the same outlines as in ./gear.ts

    /* ---- wings, tail planes, fins: panels between ribs and spars. A point is (how far out, how far back 0..1) ---- */
    const at = (secs, x, f, dx = 0) => { const s = secAt(secs, x); return [x + dx, s.z - s.c * f]; };
    const panelWing = (secs, xs, fs, dx, put) => {
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < fs.length - 1; j++){ const q = (x, f) => at(secs, x, f, dx), t = j === 0 ? 0.42 : j === fs.length - 2 ? -0.16 + rnd() * 0.12 : (rnd() * 2 - 1) * 0.34, P = [q(xs[i], fs[j]), q(xs[i + 1], fs[j]), q(xs[i + 1], fs[j + 1]), q(xs[i], fs[j + 1])]; put(M => tone(M(P), t)); }
      for (let j = 1; j < fs.length - 1; j++) put(M => { const P = M([at(secs, xs[0], fs[j], dx), at(secs, xs[xs.length - 1], fs[j], dx)]); line(P, j === 1 || j === fs.length - 2 ? 1.7 : 0.9, j === 1 || j === fs.length - 2 ? 0.75 : 0.45); rivets(P); });
      for (let i = 1; i < xs.length - 1; i++) put(M => { const P = M([at(secs, xs[i], fs[1], dx), at(secs, xs[i], fs[fs.length - 2], dx)]); line(P, 1, 0.5); rivets(P); });
    };
    panelWing(WG, [1.5, 2.35, 3.1, 3.85, 4.55, 5.2, 5.55], [0, 0.085, 0.3, 0.55, HG, 1], 0, both);
    both(M => { for (const [x, f, a, b] of [[2.6, 0.42, 0.42, 0.5], [3.4, 0.45, 0.36, 0.42], [4.1, 0.68, 0.3, 0.24], [2.2, 0.66, 0.36, 0.44]]){ const [px, pz] = at(WG, x, f), P = [...zig([px - a / 2, pz + b / 2], [px + a / 2, pz + b / 2], 1, 0.07), ...zig([px + a / 2, pz - b / 2], [px - a / 2, pz - b / 2], 1, 0.07), [px - a / 2, pz + b / 2]]; tone(M(P), 0.12); line(M(P), 1, 0.55); }
      line(M(zig(at(WG, 1.95, 0.3), at(WG, 5.2, 0.3), 9, 0.055)), 1.1, 0.5); });
    panelWing(TP, [1.6, 2.35, 3.05, 3.95], [0, 0.12, 0.5, 0.86, 1], 0, both); both(M => line(M(zig(at(TP, 1.9, 0.5), at(TP, 3.7, 0.5), 5, 0.06)), 1.1, 0.5));
    { const one = f => f(P => P); panelWing(FN, [0, 0.65, 1.25, 1.85, 2.2], [0, 0.1, 0.42, 0.72, 1], FINX, one); one(M => { line(M(zig(at(FN, 0.1, 0.42, FINX), at(FN, 1.85, 0.42, FINX), 5, 0.05)), 1.1, 0.5); line(M(zig(at(FN, 1.85, 0.1, FINX), at(FN, 1.85, 0.9, FINX), 3, 0.05)), 1.3, 0.6); }); }

    /* ---- the nose cone and the canopy's saw-tooth frame ---- */
    const nose = zig([-0.6, 6.62], [0.6, 6.62], 4, 0.13); tone([...nose, [0.6, 8], [-0.6, 8]], -0.2); line(nose, 1.6, 0.7);
    both(M => { const P = [], Q = []; for (let i = 0; i <= 26; i++){ const z = 5.98 - i * 0.123, x = i ? sill(z) : 0; P.push([x + 0.015, z]); Q.push([x + 0.075 + (i % 4 === 2 ? 0.05 : 0), z - (i === 0 ? -0.12 : 0)]); } if (!bmp){ path(M([...P, ...Q.slice().reverse()])); g.closePath(); g.fillStyle = col ? 'rgba(70,77,88,.55)' : 'rgba(0,0,0,.2)'; g.fill(); } line(M(Q), 1.2, 0.7); });
    if (col){
      // brushed metal, streaks blown back by the wind, a little soot by the nozzles, darker where parts meet
      for (let i = 0; i < 5200; i++){ g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rnd() * 0.075})` : `rgba(50,56,66,${rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, max(0.6, rnd() * 1.4 * w / 2048), (24 + rnd() * 210) * w / 2048); }
      for (let i = 0; i < 260; i++){ const x = (rnd() * 2 - 1) * 5.4, z = rnd() * 9 - 6, L = 0.3 + rnd() * 1.1, q = g.createLinearGradient(0, W(z), 0, W(z - L)); q.addColorStop(0, `rgba(66,64,62,${0.05 + rnd() * 0.12})`); q.addColorStop(1, 'rgba(66,64,62,0)'); g.fillStyle = q; g.fillRect(U(x), W(z), (0.01 + rnd() * 0.05) * k, L * k); }
      for (const [x0, ww, a] of [[-1.35, 2.7, 0.34], [BELLY - 1.9, 1.9, 0.4]]){ const gr = g.createLinearGradient(0, W(-5.7), 0, W(-6.8)); gr.addColorStop(0, 'rgba(74,66,60,0)'); gr.addColorStop(1, `rgba(74,66,60,${a})`); g.fillStyle = gr; g.fillRect(U(x0), W(-5.7), ww * k, 1.1 * k); }
      for (const s of [-1, 1]){ const gr = g.createLinearGradient(U(s * 1.8), 0, U(s * 2.15), 0); gr.addColorStop(0, 'rgba(48,54,64,.34)'); gr.addColorStop(1, 'rgba(48,54,64,0)'); g.fillStyle = gr; g.fillRect(min(U(s * 1.8), U(s * 2.15)), W(1.7), 0.35 * k, 5.4 * k); }
    } else if (!bmp) for (let i = 0; i < 2600; i++){ g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rnd() * 0.1})` : `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, max(0.6, rnd() * 1.6), 14 + rnd() * 120 * w / 1024); }
  };
  const map = canvasTex(N, N, draw('col')), bumpMap = canvasTex(N / 2, N / 2, draw('bump')); map.anisotropy = 16;
  return HI ? { map, bumpMap, roughnessMap: canvasTex(N / 2, N / 2, draw('rough')) } : { map, bumpMap };
}

// letters, numbers and the hawk's head, white so each paint job can colour them. DECAL: where each one is in the picture
export const DECAL = { hawk: [0, 0.5, 0.5, 1], x9: [0.5, 0.75, 1, 1], num: [0.5, 0.5, 1, 0.75], name: [0, 0.375, 1, 0.5], step: [0, 0.27, 0.5, 0.37], tri: [0.5, 0.2, 0.7, 0.37] };
export const decalTex = () => canvasTex(1024, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  // the hawk: spread wings made of slanted feathers, and a small head looking left
  g.save(); g.translate(256, 262); g.lineJoin = 'miter';
  for (const s of [-1, 1]){ g.save(); g.scale(s, 1); for (let i = 0; i < 5; i++){ const x = 34 + i * 40, y = -12 - i * 17, L = 150 - i * 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 46, y - 26); g.lineTo(x + 30, y + L * 0.62); g.lineTo(x + 6, y + L * 0.5); g.closePath(); g.fill(); } g.restore(); }
  g.beginPath(); g.moveTo(-26, -40); g.lineTo(-12, -92); g.lineTo(14, -104); g.lineTo(28, -70); g.lineTo(26, 40); g.lineTo(44, 150); g.lineTo(0, 118); g.lineTo(-44, 150); g.lineTo(-26, 40); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-8, -98); g.lineTo(-52, -76); g.lineTo(-18, -62); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, -82, 6, 0, 7); g.fill(); g.restore();
  g.font = '700 200px Teko, "Arial Narrow", sans-serif'; g.fillText('X-9', 768, 138); g.font = '700 230px Teko, "Arial Narrow", sans-serif'; g.fillText('07', 768, 398);
  g.font = '700 92px "Chakra Petch", sans-serif'; g.fillText('STORM HAWK', 512, 580); g.font = '700 58px "Chakra Petch", sans-serif'; g.fillText('NO STEP', 256, 696);
  g.lineWidth = 9; g.beginPath(); g.moveTo(614, 660); g.lineTo(690, 790); g.lineTo(538, 790); g.closePath(); g.stroke(); g.fillRect(608, 700, 12, 46); g.fillRect(608, 756, 12, 12);
});
