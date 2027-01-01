// @ts-nocheck — plain game code like its neighbours
// The ground of the world map: deep and shallow sea, coasts, land, parks, houses and roads, painted for any part of the world
// at any size into any canvas. The map keeps the result as a picture; the Crews panel paints its own small one with it.
import { L as LG, MAP_DRAWERS } from '@core';

const TAU = Math.PI * 2;
// numbers that look random but are always the same (never the city's shared rand)
const h2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// 0 to 1, slowly up and down along a coast
const wave = (s, p) => 0.5 + 0.26 * Math.sin(s / 187 + p) + 0.16 * Math.sin(s / 71 + p * 2.3) + 0.08 * Math.sin(s / 29 + p * 5.1);

// the mainland's coast, clockwise. Third number: how many metres the coast may wander out to sea after that corner. East of x = -3500 it never comes inland (you can drive there);
// the wild country in the far west and north has no roads, so there the coast is free to make capes and bays
const COAST = [[-4020, -2380, 90], [-3560, -2900, 80], [-2840, -3060, 90], [-2160, -2720, 80], [-1560, -2960, 70], [-1120, -2800, 50], [-960, -2360, 45], [-905, -1900, 30], [-830, -1705, 14], [-420, -1704, 0], [-402, -2162, 0], [542, -2162, 0], [542, -1712, 6], [596, -1700, 10], [600, -520, 6], [580, -494, 7],
  [578, 495, 6], [570, 860, 10], [604, 884, 6], [650, 892, 6], [686, 930, 6], [686, 978, 6], [642, 1022, 8], [585, 1038, 14], [420, 1036, 14], [250, 1042, 14], [110, 1040, 20], [92, 1110, 34], [92, 2960, 40], [40, 3014, 60], [-1500, 3014, 90], [-2700, 3030, 90], [-3640, 3060, 90], [-4260, 2860, 110], [-4620, 2280, 120], [-4260, 1640, 110], [-4560, 980, 120], [-4480, 320, 100], [-3860, -160, 90], [-3760, -860, 90], [-4240, -1420, 100]];
const smooth = P => { const p = new Path2D(), n = P.length; for (let i = 0; i < n; i++){ const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!i) p.moveTo((P[n - 1][0] + a[0]) / 2, (P[n - 1][1] + a[1]) / 2); p.quadraticCurveTo(a[0], a[1], mx, mz); } p.closePath(); return p; };
// a line of corners cut into short steps that wander outwards (left of the way we walk is the sea)
const wander = (C, step) => { const P = []; let s = 0; for (let i = 0; i < C.length; i++){ const a = C[i], b = C[(i + 1) % C.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = a[2] ? Math.max(1, Math.round(L / step)) : 1;
  for (let j = 0; j < n; j++){ const t = j / n, o = (a[2] || 0) * wave(s + L * t, 1.7) * (j || a[2] >= 70 ? 1 : 0.4); P.push([a[0] + dx * t + dz / L * o, a[1] + dz * t - dx / L * o]); } if (!a[2]) P.push([a[0] + dx * 0.999, a[1] + dz * 0.999]); s += L; } return P; };
// wild corners (they may wander 70 m or more) are cut round twice, so capes and bays have no points
const mellow = C => { for (let t = 0; t < 2; t++) C = C.flatMap((b, i) => { const a = C[(i + C.length - 1) % C.length], c = C[(i + 1) % C.length], q = o => [b[0] + (o[0] - b[0]) * 0.25, b[1] + (o[1] - b[1]) * 0.25, b[2]]; return b[2] >= 70 ? [q(a), q(c)] : [b]; }); return C; };
const round = (x, z, r, amp, p, n = 72) => { const P = []; for (let i = 0; i < n; i++){ const a = i / n * TAU, q = r + amp * (0.5 + 0.28 * Math.sin(a * 3 + p) + 0.2 * Math.sin(a * 7 + p * 3) + 0.12 * Math.sin(a * 13 + p * 7)); P.push([x + Math.cos(a) * q, z + Math.sin(a) * q]); } return smooth(P); };
const line = R => { const p = new Path2D(); for (let i = 0; i < R.n; i++) p.lineTo(R.x[i], R.z[i]); return p; };

export function groundKit({ ISLANDS, BRIDGES, AIRPORTS, skyCones }){
  let W = null;
  // shapes that never change, made the first time a map is painted
  function shapes(){
    const main = smooth(wander(mellow(COAST), 70)), isl = ISLANDS.map((I, i) => ({ I, rim: round(I.x, I.z, I.r + 16, 26, i * 1.9), top: round(I.x, I.z, I.r - 14, 16, i * 2.7 + 1) }));
    const P = { x: 1230, z: -1480, r: 290 }, pav = round(P.x, P.z, P.r, 8, 4), all = new Path2D(); all.addPath(main); for (const S of isl) all.addPath(S.rim); all.addPath(pav);
    const wood = []; for (let i = -23; i < 1; i++) for (let j = -12; j < 12; j++){ const a = h2(i, j), x = (i + h2(j, i + 9)) * 270, z = (j + h2(i + 5, j)) * 270; if (a > 0.36 && x < -120 && (x < -1000 || z > 700 || z < -1750) && Math.abs(z) < 2900) { const r = 50 + 130 * h2(i + 3, j + 3); wood.push([x, z, r, a, round(x, z, r * 0.8, r * 0.6, a * 40, 14)]); } }
    return { main, isl, all, pav, wood, hill: line(LG.hillRoad) };
  }
  // the depth of the sea: many faint rings round every coast on one small picture (28 m a dot), so shallow turns into deep without steps
  let sea0 = null; const SX = -8200, SZ = -13000, SM = 28, SW = 940, SH = 930;
  function depth(){
    if (sea0) return sea0; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = SW; c.height = SH; g.scale(1 / SM, 1 / SM); g.translate(-SX, -SZ); g.lineJoin = 'round'; g.strokeStyle = 'rgba(64,158,204,.052)';
    for (let i = 0; i < 20; i++){ g.lineWidth = 200 + 1700 * (1 - i / 20) ** 1.35; g.stroke(W.all); } return sea0 = c;
  }
  const land = () => { if (!W) W = shapes(); return W.all; };

  /** paint the world into g: V = { x0, z0 (the top left corner in metres), k (pixels per metre), w, h (pixels) } */
  function paint(g, V){
    if (!W) W = shapes();
    const { k, w, h } = V, X = x => (x - V.x0) * k, Z = z => (z - V.z0) * k, x1 = V.x0 + w / k, z1 = V.z0 + h / k, roads = [];
    const T = {
      /** draw in metres */
      world(f){ g.save(); g.translate(X(0), Z(0)); g.scale(k, k); f(g); g.restore(); },
      /** a road: metres wide, but at least `min` pixels. Roads are drawn after all the land, edges first, so crossings look clean */
      road(p, m, min, col, o){ roads.push(Object.assign({ p, m, min, col, z: 0, edge: 'rgba(24,18,30,.55)' }, o)); },
      /** a filled shape whose edge fades out over about m metres */
      soft(p, col, m){ T.world(() => { g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col; for (const f of [2, 1.25, 0.6]){ g.globalAlpha = 0.3; g.lineWidth = m * f; g.stroke(p); } g.globalAlpha = 1; g.fill(p); }); },
      /** a wandering shape round a box */
      patch: (a, b, c, d, amp = 40) => smooth(wander([[a, b, amp], [c, b, amp], [c, d, amp], [a, d, amp]], 90)),
      round, line, smooth, h2,
      /** a hill or a mountain: light from the north-west, with height lines */
      relief(x, z, R, s = 1){ if (X(x + R) < 0 || Z(z + R) < 0 || X(x - R) > w || Z(z - R) > h) return; T.world(() => { const q = g.createRadialGradient(x - R * 0.3, z - R * 0.34, R * 0.05, x, z, R); q.addColorStop(0, `rgba(255,250,232,${0.42 * s})`); q.addColorStop(0.42, `rgba(120,110,100,${0.12 * s})`); q.addColorStop(0.86, `rgba(20,14,26,${0.34 * s})`); q.addColorStop(1, 'rgba(20,14,26,0)');
        g.fillStyle = q; g.fill(round(x, z, R * 0.94, R * 0.12, x + z, 40)); g.strokeStyle = `rgba(24,18,30,${0.2 * s})`; g.lineWidth = 1 / k; for (const f of [0.76, 0.52, 0.29]) g.stroke(round(x - R * 0.06, z - R * 0.06, R * f * 0.9, R * f * 0.24, x + f * 9, 30)); }); },
      see: (a, b, c, d) => c > V.x0 && a < x1 && d > V.z0 && b < z1, h,
    };
    g.lineJoin = 'round'; g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    /* ---- the sea: dark and deep far out, lighter and lighter towards the coast ---- */
    const sea = g.createLinearGradient(0, Z(-5200), 0, Z(5200)); sea.addColorStop(0, '#143a59'); sea.addColorStop(0.5, '#17456a'); sea.addColorStop(1, '#123450'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
    T.world(() => { g.drawImage(depth(), SX, SZ, SW * SM, SH * SM); for (const [m, c] of [[190, 'rgba(72,170,206,.3)'], [104, 'rgba(84,182,212,.38)'], [46, 'rgba(142,214,224,.5)']]){ g.strokeStyle = c; g.lineWidth = m; g.stroke(W.all); } });
    // little waves out at sea
    { const st = Math.max(210, 26 / k), i0 = Math.floor(V.x0 / st), j0 = Math.floor(V.z0 / st), i1 = Math.ceil(x1 / st), j1 = Math.ceil(z1 / st), a = Math.min(7, 5 + k * 6); g.strokeStyle = 'rgba(190,228,255,.13)'; g.lineWidth = 1.2; g.beginPath(); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){ if (h2(i, j) < 0.62) continue; const x = X((i + h2(j, i)) * st), z = Z((j + h2(i, j + 7)) * st); g.moveTo(x - a, z); g.quadraticCurveTo(x - a / 2, z - a * 0.6, x, z); g.quadraticCurveTo(x + a / 2, z - a * 0.6, x + a, z); } g.stroke(); }
    /* ---- the mainland ---- */
    T.world(() => { g.fillStyle = '#d8c493'; g.strokeStyle = 'rgba(240,250,255,.55)'; g.lineWidth = Math.max(10, 1.6 / k); g.stroke(W.main); g.fill(W.main); g.save(); g.clip(W.main);
      const q = g.createLinearGradient(-6000, 0, 600, 0); q.addColorStop(0, '#4d6848'); q.addColorStop(0.5, '#5a724a'); q.addColorStop(1, '#667a50'); g.fillStyle = q; g.fill(W.main); g.strokeStyle = '#d8c493'; g.lineWidth = 34; g.stroke(W.main);
      for (const [lo, hi, c] of [[0, 0.5, 'rgba(44,70,42,.42)'], [0.5, 0.7, 'rgba(120,134,78,.26)'], [0.7, 1, 'rgba(52,84,46,.5)']]){ const all = new Path2D(); for (const [x, z, r, a, p] of W.wood) if (a >= lo && a < hi && T.see(x - r * 1.5, z - r * 1.5, x + r * 1.5, z + r * 1.5)) all.addPath(p); g.fillStyle = c; g.fill(all); }
      if (k > 0.12){ g.fillStyle = 'rgba(34,58,32,.55)'; g.beginPath(); for (const [x, z, r, a] of W.wood){ if (a < 0.7 || !T.see(x - r, z - r, x + r, z + r)) continue; for (let i = 0; i < 26; i++){ const b = h2(i, x) * TAU, d = Math.sqrt(h2(i + 40, z)) * r, px = x + Math.cos(b) * d, pz = z + Math.sin(b) * d, s = 5 + 5 * h2(i, z); g.moveTo(px + s, pz); g.arc(px, pz, s, 0, TAU); } } g.fill(); }
      g.restore(); });
    /* ---- the islands ---- */
    for (const { I, rim, top } of W.isl){ if (!T.see(I.x - I.r - 60, I.z - I.r - 60, I.x + I.r + 60, I.z + I.r + 60)) continue;
      T.world(() => { g.strokeStyle = 'rgba(240,250,255,.6)'; g.lineWidth = Math.max(9, 1.6 / k); g.stroke(rim); g.fillStyle = '#e8cf9c'; g.fill(rim); g.fillStyle = I.hex; g.fill(top); g.save(); g.clip(top);
        for (let i = 0; i < 26; i++){ const a = h2(i, I.x) * TAU, d = Math.sqrt(h2(i + 9, I.z)) * I.r, r = 22 + 52 * h2(i + 3, I.x); g.fillStyle = i % 2 ? 'rgba(255,255,240,.09)' : 'rgba(18,22,20,.11)'; g.fill(round(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d, r, r * 0.5, i, 12)); }
        const q = g.createRadialGradient(I.x, I.z, I.r * 0.72, I.x, I.z, I.r); q.addColorStop(0, 'rgba(255,240,200,0)'); q.addColorStop(1, 'rgba(255,236,190,.22)'); g.fillStyle = q; g.fillRect(I.x - I.r, I.z - I.r, I.r * 2, I.r * 2); g.restore();
        if (I.lagoon){ const l = I.lagoon, p = round(I.x + l.dx, I.z + l.dz, l.r - 4, 8, 3, 30); g.fillStyle = '#e8cf9c'; g.fill(round(I.x + l.dx, I.z + l.dz, l.r + 8, 12, 3, 30)); g.fillStyle = '#2fc8c0'; g.fill(p); g.fillStyle = 'rgba(10,90,120,.35)'; g.fill(round(I.x + l.dx, I.z + l.dz, l.r * 0.5, 14, 5, 24)); } }); }
    /* ---- the city: parks, houses, the hill by the sea ---- */
    T.soft(round(LG.HILL_C.x, LG.HILL_C.z, LG.HILL_C.r - 30, 30, 2), '#5f8a44', 26); T.relief(LG.HILL_C.x, LG.HILL_C.z, LG.HILL_C.r - 10, 0.8);
    if (T.see(-500, -760, 575, 500)){
      g.save(); g.beginPath(); g.rect(X(-500), Z(-760), 1074 * k, 1258 * k); g.clip(); g.drawImage(LG.mapC, X(-500), Z(-760), 1100 * k, 1260 * k); g.restore();
      if (k > 0.24) T.world(() => {   // closer: sharp shapes in place of the one-pixel-a-metre picture
        for (const p of LG.parks){ g.fillStyle = p.sak ? '#6f8a4a' : '#4f7f44'; g.fillRect(p.x0, p.z0, p.S, p.S); g.fillStyle = 'rgba(30,60,30,.5)'; for (let i = 0; i < 14; i++){ g.beginPath(); g.arc(p.x0 + 5 + h2(i, p.x0) * (p.S - 10), p.z0 + 5 + h2(i + 5, p.z0) * (p.S - 10), 2.5 + 2 * h2(i, 3), 0, TAU); g.fill(); } }
        g.lineWidth = 1 / k; g.strokeStyle = 'rgba(24,18,30,.45)'; for (const b of LG.buildings){ g.fillStyle = b.sak ? '#b08d6c' : '#98958c'; g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); g.strokeRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); } });
    }
    const street = new Path2D(); for (const c of LG.ROADS){ street.moveTo(c, -492); street.lineTo(c, 492); street.moveTo(-492, c); street.lineTo(492, c); } T.road(street, 14, 0.7, k < 0.12 ? 'rgba(232,230,224,.62)' : '#e8e6e0', { edge: k < 0.2 ? '' : undefined });
    { const main = new Path2D(); for (const [a, b, c, d] of [[-480, -492, -480, 492], [480, -492, 480, 492], [0, -492, 0, 492], [-492, 0, 492, 0], [-492, 480, 492, 480], [-492, -480, 492, -480]]){ main.moveTo(a, b); main.lineTo(c, d); } T.road(main, 17, 1.3, '#f4f1e6', { z: 1, edge: k < 0.1 ? '' : undefined }); }
    // the airport strip by the beach
    T.world(() => { g.fillStyle = '#77707f'; g.fillRect(560, -12, 70, 24); g.fillStyle = 'rgba(240,250,255,.5)'; g.fillRect(616, -484, 153, 968); g.fillStyle = '#77707f'; g.fillRect(620, -480, 145, 960); });
    for (const d of MAP_DRAWERS) if (d.land) d.land(g, X, Z, k, T);
    for (const c of skyCones.slice(1)) T.relief(c.x, c.z, c.R);
    /* ---- roads, small ones first ---- */
    { const b = new Path2D(); for (const B of BRIDGES){ b.moveTo(B.x0, B.z0); b.lineTo(B.x1, B.z1); } T.road(b, 20, 2.2, '#efe9dc', { z: 3, edge: 'rgba(8,20,36,.6)' }); T.road(W.hill, 11, 1.4, '#e8e6e0', { z: 1 }); }
    roads.sort((a, b) => a.z - b.z);
    for (let i = 0; i < roads.length;){ let j = i; while (j < roads.length && roads[j].z === roads[i].z) j++; const S = roads.slice(i, j); i = j;
      T.world(() => { for (const pass of [0, 1]) for (const r of S){ if (!pass && !r.edge) continue; g.setLineDash(r.dash ? r.dash.map(v => v / k) : []); g.lineCap = r.dash ? 'butt' : 'round'; g.strokeStyle = pass ? r.col : r.edge; g.lineWidth = Math.max(r.m, r.min / k) + (pass ? 0 : 2.4 / k); g.stroke(r.p); } }); }
    // runways with a white centre line
    T.world(() => { for (const A of AIRPORTS){ const m = Math.max(40, 2.6 / k); g.fillStyle = '#26222c'; g.fillRect(A.rx - m / 2, A.rz0, m, A.rz1 - A.rz0); if (k > 0.05){ g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(2, 0.8 / k); g.lineCap = 'butt'; g.setLineDash([36, 24]); g.beginPath(); g.moveTo(A.rx, A.rz0 + 20); g.lineTo(A.rx, A.rz1 - 20); g.stroke(); g.setLineDash([]); } } });
    /* ---- one colour mood over everything, and the edge of the known world fades into the dark ---- */
    g.fillStyle = 'rgba(14,16,30,.16)'; g.fillRect(0, 0, w, h);
    const fade = (a, b, c, d) => { const q = g.createLinearGradient(a, b, c, d); q.addColorStop(0, 'rgba(12,10,20,0)'); q.addColorStop(1, 'rgba(12,10,20,.56)'); g.fillStyle = q; g.fillRect(0, 0, w, h); };
    fade(X(-6400), 0, X(-15500), 0); fade(X(15500), 0, X(24500), 0); fade(0, Z(-11000), 0, Z(-17000)); fade(0, Z(11200), 0, Z(17200));
  }
  return { paint, land };
}
