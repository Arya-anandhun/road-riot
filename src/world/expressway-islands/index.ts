// @ts-nocheck — converted from src/legacy/370-L-south-expressway-countryside.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, BUILD_TESTS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_BOXES, GROUND_FNS, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, RESET_FNS, ST, SURF_FNS, clamp, fmtR, game, gameEvent, lerp, onHook } from '@core';

/** boots exactly where src/legacy/370-L-south-expressway-countryside.js used to run (src/modules/index.ts) */
export const slot = '370-L-south-expressway-countryside';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly LX: any;
  }
}

export function init(): void {
  const { GFX_HIGH, renderer, HDR, scene, fog, camera, waterU, makeWaterMat, TREE, addSway, lampHeadMat, makeBeacon,
    V2, mergeStatic, makeCar, glowTex, newCar, TRAFFIC_SPECS, paintGeo, mergeColored, SURF, collideBox, wallBounce,
    syncMesh, persist, TCOL, focus, objMarker, setObjective, hash3, blip, banner, addCash, setHeat, placePlayer,
    ISLANDS, BRIDGES, onLand, mergeGeos, buildIsland, buildBridges, addStyle, emitSparks, damageCar, repairCar } = LG;
  provide({ get LX(){ return LX; } });
  // ---
  /*@@JS_L@@*/
  // ===== L: the South Expressway, the countryside around it, and three new islands =====
  // The countryside south of the city is one big height grid (8 m squares) with roads laid on it as smooth ribbons.
  // Roads are carved into the ground (cuttings and embankments), the expressway has crash barriers, a concrete
  // median, lamps, signs, a toll plaza and a tea stall; side roads wind through villages, paddy fields and cane.
  var LX = null;   // handle for tests
  {
  const L = LX = { roads: [], chunks: [], cars: [], areas: [], acts: [], c0: scene.children.length };
  const LOW = !GFX_HIGH;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const vh = (i, j) => hash3(i, j, 4242);
  function vn(x, z){ const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = vh(i, j), b = vh(i + 1, j), c = vh(i, j + 1), d = vh(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  let lrs = 90210; const lr = () => { lrs = (lrs * 16807) % 2147483647; return (lrs - 1) / 2147483646; };   // own seeded random: the countryside is the same every time

  /* ---------- the land: x -2600..80, z 496..3000, minus the hill and the box west of x -520 north of z 1200 ---------- */
  const RG = { x0: -2600, x1: 80, z0: 496, z1: 3000 };
  const inReg = (x, z) => x > RG.x0 && x < RG.x1 && z > RG.z0 && z < RG.z1 && (z >= 1200 || x >= -520) && !(z < 1070 && x > 70);
  function edgeD(x, z){
    let d = Math.min(x - RG.x0, RG.x1 - x, z - RG.z0);
    if (z < 1070) d = Math.min(d, 70 - x);
    if (x < -520) d = Math.min(d, z - 1200); else if (z < 1200) d = Math.min(d, x + 520); else d = Math.min(d, Math.hypot(x + 520, z - 1200));
    return d;
  }
  // rolling hills, flattening out towards the city, the neighbours and the sea
  function hNat(x, z){
    const n1 = vn(x / 520 + 3.1, z / 520 + 7.7), n2 = vn(x / 190 + 11.3, z / 190 + 2.9), n3 = vn(x / 70 + 5.5, z / 70 + 9.1);
    const h = 3 + 30 * Math.pow(n1, 1.8) + 9 * n2 * n2 + 1.6 * n3;
    return h * sstep(0, 180, edgeD(x, z)) * sstep(10, 230, 3000 - z);
  }
  GROUND_BOXES.push([RG.x0, RG.z0, RG.x1, RG.z1]);

  /* ---------- roads ---------- */
  const HW = 15.5;   // expressway half width: median 0..1.5, three lanes to 12.3, shoulder to 15.5, barrier at 15.6
  const LANES = [3.3, 6.9, 10.5];
  function mkRoad(name, pts, o){
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const n = Math.ceil(curve.getLength() / o.step), P = curve.getSpacedPoints(n), N = P.length;
    const R = Object.assign({ name, n: N, x: new Float32Array(N), z: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N), s: new Float32Array(N), pin: new Float32Array(N).fill(NaN), bridge: new Uint8Array(N), railL: new Uint8Array(N).fill(1), railR: new Uint8Array(N).fill(1), med: new Uint8Array(N).fill(1) }, o);
    let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); R.x[i] = p.x; R.z[i] = p.z; R.s[i] = s; });
    for (let i = 0; i < N; i++){ const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1; R.tx[i] = dx / l; R.tz[i] = dz / l; }
    R.len = s; R.id = L.roads.length; L.roads.push(R);
    // natural height along the road (averaged across its width), smoothed
    for (let i = 0; i < N; i++){ let h = 0; for (const o2 of [-1, 0, 1]) h += hNat(R.x[i] - R.tz[i] * o2 * R.half, R.z[i] + R.tx[i] * o2 * R.half); R.y[i] = h / 3; }
    smooth(R, Math.round(o.win / o.step), 3);
    return R;
  }
  function smooth(R, w, passes){
    const a = new Float32Array(R.n);
    for (let p = 0; p < passes; p++){
      let acc = 0; const pre = new Float64Array(R.n + 1); for (let i = 0; i < R.n; i++){ acc += R.y[i]; pre[i + 1] = acc; }
      for (let i = 0; i < R.n; i++){ const lo = Math.max(0, i - w), hi = Math.min(R.n - 1, i + w); a[i] = (pre[hi + 1] - pre[lo]) / (hi - lo + 1); }
      for (let i = 0; i < R.n; i++) R.y[i] = isNaN(R.pin[i]) ? a[i] : R.pin[i];
    }
  }
  // keep pinned heights (junctions, bridges, the city) and never get steeper than the grade g
  function relax(R, g){
    for (let i = 0; i < R.n; i++) if (!isNaN(R.pin[i])) R.y[i] = R.pin[i];
    for (let it = 0; it < 6; it++){
      for (let i = 1; i < R.n; i++) if (isNaN(R.pin[i])){ const d = g * (R.s[i] - R.s[i - 1]); R.y[i] = clamp(R.y[i], R.y[i - 1] - d, R.y[i - 1] + d); }
      for (let i = R.n - 2; i >= 0; i--) if (isNaN(R.pin[i])){ const d = g * (R.s[i + 1] - R.s[i]); R.y[i] = clamp(R.y[i], R.y[i + 1] - d, R.y[i + 1] + d); }
      if (it < 5) for (let p = 0; p < 4; p++) for (let i = 1; i < R.n - 1; i++) if (isNaN(R.pin[i])) R.y[i] = (R.y[i - 1] + R.y[i] * 2 + R.y[i + 1]) / 4;
    }
  }
  const nearestI = (R, x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < R.n; i++){ const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } } return bi; };
  const leftN = (R, i) => [R.tz[i], -R.tx[i]];
  const yAt = (R, s) => { const f = clamp(s, 0, R.len); let lo = 0, hi = R.n - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (R.s[m] <= f) lo = m; else hi = m; } const k = (f - R.s[lo]) / ((R.s[hi] - R.s[lo]) || 1); return { i: lo, k, x: lerp(R.x[lo], R.x[hi], k), z: lerp(R.z[lo], R.z[hi], k), y: lerp(R.y[lo], R.y[hi], k), tx: R.tx[lo], tz: R.tz[lo] }; };

  // the river comes down from the western hills into Lotus Lake; the lake is shallow enough to splash through
  const LAKE = { x: -1250, z: 2360, r: 150, y: 1.4 };
  const lakeR = a => LAKE.r + 22 * Math.sin(a * 3 + 1) + 12 * Math.sin(a * 5 + 2);
  const lakeD = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) - lakeR(Math.atan2(z - LAKE.z, x - LAKE.x));   // < 0 inside
  const RIVER = (() => {
    const pts = [[-2640, 2060], [-2450, 2110], [-2250, 2160], [-2020, 2120], [-1800, 2215], [-1560, 2290], [-1390, 2340]];
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.ceil(c.getLength() / 5), P = c.getSpacedPoints(n);
    const R = { n: P.length, x: P.map(p => p.x), z: P.map(p => p.z), y: [] };
    let y = 99; for (let i = 0; i < R.n; i++){ y = Math.min(y, hNat(R.x[i], R.z[i]) - 1.8); R.y.push(Math.max(LAKE.y, y)); }
    for (let p = 0; p < 20; p++) for (let i = 1; i < R.n - 1; i++) R.y[i] = Math.max(LAKE.y, Math.min(R.y[i - 1], (R.y[i - 1] + R.y[i] + R.y[i + 1]) / 3));
    R.y[R.n - 1] = LAKE.y; return R;
  })();
  function riverNear(x, z){ let bd = 1e9, by = 0; for (let i = 0; i < RIVER.n; i += 2){ const d = Math.hypot(x - RIVER.x[i], z - RIVER.z[i]); if (d < bd){ bd = d; by = RIVER.y[i]; } } return { d: bd, y: by }; }

  // the expressway: out of the city's south-west corner, south, a long straight west, round the hills,
  // down to the coast, along the sea and back up into the city's south side
  const HWY = mkRoad('South Expressway', [[-480, 497], [-480, 700], [-480, 950], [-490, 1150], [-560, 1350], [-720, 1500], [-950, 1570], [-1250, 1580], [-1600, 1580], [-1950, 1580], [-2200, 1610], [-2380, 1730],
    [-2450, 1950], [-2400, 2200], [-2250, 2400], [-2000, 2560], [-1650, 2700], [-1250, 2800], [-850, 2850], [-500, 2850], [-250, 2780], [-120, 2600], [-90, 2350], [-110, 2050], [-150, 1700], [-160, 1300], [-160, 950], [-160, 700], [-160, 497]],
    { step: 4, half: HW, win: 160, kind: 'hwy', area: 'South Expressway' });
  for (let i = 0; i < HWY.n; i++){
    if (HWY.s[i] < 45 || HWY.s[i] > HWY.len - 45) HWY.pin[i] = 0;
    const rv = riverNear(HWY.x[i], HWY.z[i]); if (rv.d < 45) HWY.pin[i] = Math.max(HWY.y[i], rv.y + 6);
    if (HWY.s[i] < 30 || HWY.s[i] > HWY.len - 30) HWY.med[i] = 0;
  }
  relax(HWY, 0.04);
  // the railway: a short line between two country stations, crossing the village road at a level crossing
  const RAIL = { ax: -955, az: 1730, bx: -815, bz: 2610 };
  RAIL.len = Math.hypot(RAIL.bx - RAIL.ax, RAIL.bz - RAIL.az); RAIL.ux = (RAIL.bx - RAIL.ax) / RAIL.len; RAIL.uz = (RAIL.bz - RAIL.az) / RAIL.len;
  RAIL.ya = (hNat(RAIL.ax, RAIL.az) + hNat(RAIL.ax + RAIL.ux * 60, RAIL.az + RAIL.uz * 60)) / 2; RAIL.yb = (hNat(RAIL.bx, RAIL.bz) + hNat(RAIL.bx - RAIL.ux * 60, RAIL.bz - RAIL.uz * 60)) / 2;
  const railY = t => lerp(RAIL.ya, RAIL.yb, clamp(t / RAIL.len, 0, 1));
  // a side road joins the expressway at its edge: returns the joining point and its height
  function joinHwy(x, z, toward){
    const i = nearestI(HWY, x, z), [lx, lz] = leftN(HWY, i), sd = Math.sign((toward[0] - HWY.x[i]) * lx + (toward[1] - HWY.z[i]) * lz) || 1;
    return { i, sd, x: HWY.x[i] + lx * sd * (HW - 1), z: HWY.z[i] + lz * sd * (HW - 1), y: HWY.y[i], ox: HWY.x[i] + lx * sd * (HW + 14), oz: HWY.z[i] + lz * sd * (HW + 14) };
  }
  const SH = 4.4;   // country road half width
  // S1: from Pudur village, over the expressway on a bridge, past the paddy fields and Kattur, down to the expressway again
  const J1 = joinHwy(-1790, 2640, [-1790, 2560]);
  const S1 = mkRoad('Pudur Road', [[-1420, 1225], [-1450, 1380], [-1520, 1500], [-1560, 1580], [-1592, 1680], [-1618, 1800], [-1600, 1930], [-1655, 2060], [-1700, 2200], [-1665, 2340], [-1712, 2470], [J1.ox, J1.oz], [J1.x, J1.z]],
    { step: 3, half: SH, win: 45, kind: 'side', area: 'Pudur Road' });
  { const cx = nearestI(HWY, -1560, 1580), cy = HWY.y[cx] + 7.8;
    for (let i = 0; i < S1.n; i++){ const d = Math.hypot(S1.x[i] - HWY.x[cx], S1.z[i] - HWY.z[cx]); if (d < 26) S1.pin[i] = cy;
      const rv = riverNear(S1.x[i], S1.z[i]); if (rv.d < 22) S1.pin[i] = Math.max(S1.y[i], rv.y + 3.2);
      if (S1.s[i] > S1.len - 16) S1.pin[i] = J1.y; }
    S1.over = { x: HWY.x[cx], z: HWY.z[cx] }; }
  relax(S1, 0.075);
  // S2: from the expressway's return leg west through the cane farms, Malaipatti, the level crossing and round the lake to Pudur Road
  const J2 = joinHwy(-110, 2000, [-220, 2010]);
  const S2end = nearestI(S1, -1655, 2060);
  const S2 = mkRoad('Lake Road', [[J2.x, J2.z], [J2.ox, J2.oz], [-260, 2020], [-380, 2060], [-530, 2140], [-700, 2190], [-880, 2165], [-1050, 2120], [-1240, 2135], [-1430, 2105], [-1560, 2075], [S1.x[S2end], S1.z[S2end]]],
    { step: 3, half: SH, win: 45, kind: 'side', area: 'Lake Road' });
  { // the level crossing: where the road meets the line, both are at the same height
    let bi = 0, bd = 1e9; for (let i = 0; i < S2.n; i++){ const dx = S2.x[i] - RAIL.ax, dz = S2.z[i] - RAIL.az, lat = Math.abs(dx * RAIL.uz - dz * RAIL.ux); if (lat < bd){ bd = lat; bi = i; } }
    const t = (S2.x[bi] - RAIL.ax) * RAIL.ux + (S2.z[bi] - RAIL.az) * RAIL.uz; RAIL.cross = { i: bi, t, x: RAIL.ax + RAIL.ux * t, z: RAIL.az + RAIL.uz * t, y: railY(t) };
    for (let i = 0; i < S2.n; i++){ if (Math.abs(S2.s[i] - S2.s[bi]) < 12) S2.pin[i] = RAIL.cross.y; if (S2.s[i] < 16) S2.pin[i] = J2.y; if (S2.s[i] > S2.len - 6) S2.pin[i] = S1.y[S2end]; }
  }
  relax(S2, 0.075);
  // S3: from the coast road down to the long sea bridge to Fort Isle
  const J3 = joinHwy(-1000, 2835, [-1000, 2950]);
  const S3 = mkRoad('Fort Bridge Road', [[J3.x, J3.z], [J3.ox, J3.oz], [-1000, 2930], [-1000, 2992]], { step: 3, half: 5.5, win: 20, kind: 'side', area: 'Fort Bridge Road' });
  for (let i = 0; i < S3.n; i++){ if (S3.s[i] < 14) S3.pin[i] = J3.y; if (S3.s[i] > S3.len - 18) S3.pin[i] = 0.02; }
  relax(S3, 0.15);   // (steep enough to get from the highway down to the sea without a step)
  // gaps in the expressway's outer barrier where the side roads join, and for the tea stall lay-by
  const gap = (J, half) => { for (let i = 0; i < HWY.n; i++) if (Math.abs(HWY.s[i] - HWY.s[J.i]) < half) (J.sd > 0 ? HWY.railL : HWY.railR)[i] = 0; };
  gap(J1, 16); gap(J2, 16); gap(J3, 16);
  const DHABA = (() => { const i = nearestI(HWY, -1260, 1580), [lx, lz] = leftN(HWY, i), sd = Math.sign(lz) || 1; return { i, sd, s: HWY.s[i], x: HWY.x[i], z: HWY.z[i], y: HWY.y[i], lx: lx * sd, lz: lz * sd, tx: HWY.tx[i], tz: HWY.tz[i] }; })();
  gap({ i: DHABA.i, sd: DHABA.sd }, 44);
  for (let i = 0; i < HWY.n; i++) if (HWY.s[i] < 30 || HWY.s[i] > HWY.len - 30) HWY.railL[i] = HWY.railR[i] = 0;

  // road samples in 24 m buckets, so finding the nearest bit of road is quick
  const RC = 24, RH = new Map();
  const rkey = (ci, cj) => (ci + 2000) * 4096 + (cj + 2000);
  for (const R of L.roads) for (let i = 0; i < R.n; i++){ const k = rkey(Math.floor(R.x[i] / RC), Math.floor(R.z[i] / RC)); if (!RH.has(k)) RH.set(k, []); RH.get(k).push(R.id * 65536 + i); }
  /* ---------- fields: terraced paddies and sugarcane plots, laid out on a 40 m grid away from the roads ---------- */
  const PLOTS = [];
  function roadDist(x, z){ let bd = 1e9; const ci = Math.floor(x / 24), cj = Math.floor(z / 24); for (let a = ci - 2; a <= ci + 2; a++) for (let b = cj - 2; b <= cj + 2; b++){ const l = RH.get(rkey(a, b)); if (!l) continue; for (const p of l){ const R = L.roads[p >> 16], i = p & 65535, d = Math.hypot(x - R.x[i], z - R.z[i]) - R.half; if (d < bd) bd = d; } } return bd; }
  function railDist(x, z){ const t = clamp((x - RAIL.ax) * RAIL.ux + (z - RAIL.az) * RAIL.uz, 0, RAIL.len); return Math.hypot(x - RAIL.ax - RAIL.ux * t, z - RAIL.az - RAIL.uz * t); }
  function addPlots(kind, x0, z0, x1, z1, w, d, chance){
    for (let x = x0; x + w <= x1; x += w + 3) for (let z = z0; z + d <= z1; z += d + 3){
      if (lr() > chance) continue;
      const cx = x + w / 2, cz = z + d / 2;
      if (!inReg(x, z) || !inReg(x + w, z + d) || edgeD(cx, cz) < 30) continue;
      if (roadDist(cx, cz) < Math.hypot(w, d) / 2 + 6 || railDist(cx, cz) < Math.hypot(w, d) / 2 + 8 || lakeD(cx, cz) < Math.hypot(w, d) / 2 + 12 || riverNear(cx, cz).d < Math.hypot(w, d) / 2 + 14) continue;
      const hs = [hNat(x, z), hNat(x + w, z), hNat(x, z + d), hNat(x + w, z + d)], lo = Math.min(...hs), hi = Math.max(...hs);
      if (hi - lo > (kind === 'paddy' ? 3.2 : 5)) continue;
      PLOTS.push({ kind, x0: x, z0: z, x1: x + w, z1: z + d, y: (lo + hi) / 2, cx, cz, stage: lr() });
    }
  }
  addPlots('paddy', -2050, 1640, -1320, 2140, 38, 30, 0.8);
  addPlots('paddy', -1500, 2380, -1180, 2660, 38, 30, 0.75);
  addPlots('paddy', -2350, 2250, -2050, 2480, 38, 30, 0.7);
  addPlots('cane', -720, 1700, -230, 2080, 34, 26, 0.8);
  addPlots('cane', -560, 2240, -260, 2560, 34, 26, 0.65);
  const plotAt = (x, z) => { for (const P of PLOTS) if (x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1) return P; return null; };
  // flat pads: the tea stall lay-by, the temple yard, station yards
  const PADS = [];
  { const D = DHABA, cx = D.x + D.lx * (HW + 18), cz = D.z + D.lz * (HW + 18); PADS.push({ cx, cz, ux: D.tx, uz: D.tz, hu: 40, hv: 19, y: D.y, kind: 'lay' }); D.cx = cx; D.cz = cz; }
  const TEMPLE = { x: -620, z: 2250, y: 0 };
  { const i = nearestI(S2, TEMPLE.x, TEMPLE.z); TEMPLE.y = S2.y[i]; PADS.push({ cx: TEMPLE.x, cz: TEMPLE.z, ux: 1, uz: 0, hu: 34, hv: 32, y: TEMPLE.y, kind: 'temple' }); }
  for (const [x, z, y] of [[RAIL.ax + RAIL.ux * 45, RAIL.az + RAIL.uz * 45, railY(45)], [RAIL.bx - RAIL.ux * 45, RAIL.bz - RAIL.uz * 45, railY(RAIL.len - 45)]]) PADS.push({ cx: x, cz: z, ux: RAIL.ux, uz: RAIL.uz, hu: 50, hv: 14, y, kind: 'station' });

  /* ---------- the height grid: natural hills, carved for roads, flattened for fields and pads, cut by the river and lake ---------- */
  const GS = 8, GX0 = RG.x0, GZ0 = RG.z0, NX = Math.round((RG.x1 - RG.x0) / GS) + 1, NZ = Math.round((RG.z1 - RG.z0) / GS) + 1;
  const GH = new Float32Array(NX * NZ), GK = new Uint8Array(NX * NZ);   // height; what's there (0 grass, 1 verge, 2 field, 3 water bed, 4 pad)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) GH[j * NX + i] = hNat(GX0 + i * GS, GZ0 + j * GS);
  {
    const W = new Float32Array(NX * NZ), Y = new Float32Array(NX * NZ), D = new Float32Array(NX * NZ);   // D: how far the nearest road edge is
    const carve = (list, flat, skirt) => {
      W.fill(0); D.fill(1e9);
      for (const [R, step] of list) for (let k = 0; k < R.n; k += step){
        const fl = R.half + flat, rad = fl + skirt, i0 = Math.max(0, Math.floor((R.x[k] - rad - GX0) / GS)), i1 = Math.min(NX - 1, Math.ceil((R.x[k] + rad - GX0) / GS)), j0 = Math.max(0, Math.floor((R.z[k] - rad - GZ0) / GS)), j1 = Math.min(NZ - 1, Math.ceil((R.z[k] + rad - GZ0) / GS));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
          const d = Math.hypot(GX0 + i * GS - R.x[k], GZ0 + j * GS - R.z[k]), w = 1 - sstep(fl, rad, d), v = j * NX + i;
          if (w > 0 && d - fl < D[v]){ D[v] = d - fl; W[v] = w; Y[v] = R.y[k] - 0.3;   /* the height of the nearest bit of road: a bit further up the hill would put the ground on top of the road */ if (d < fl + 2) GK[v] = 1; }
        }
      }
      for (let v = 0; v < NX * NZ; v++) if (W[v] > 0) GH[v] = lerp(GH[v], Y[v], W[v]);
    };
    // the railway is a road-like strip for carving
    const RR = { n: Math.ceil(RAIL.len / 4) + 1, x: [], z: [], y: [], half: 2.4 }; for (let k = 0; k < RR.n; k++){ const t = Math.min(RAIL.len, k * 4); RR.x.push(RAIL.ax + RAIL.ux * t); RR.z.push(RAIL.az + RAIL.uz * t); RR.y.push(railY(t) + 0.3); }
    carve([[S1, 1], [S2, 1], [S3, 1], [RR, 1]], 2.5, 20);
    carve([[HWY, 1]], 4.5, 30);
    // the slopes beside the expressway must not cover the side roads that join it: near a side road the ground never stands above it
    D.fill(1e9); for (const R of [S1, S2, S3]) for (let k = 0; k < R.n; k++){ const q = R.half + 9, i0 = Math.max(0, Math.ceil((R.x[k] - q - GX0) / GS)), i1 = Math.min(NX - 1, Math.floor((R.x[k] + q - GX0) / GS)), j0 = Math.max(0, Math.ceil((R.z[k] - q - GZ0) / GS)), j1 = Math.min(NZ - 1, Math.floor((R.z[k] + q - GZ0) / GS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){ const d = Math.hypot(GX0 + i * GS - R.x[k], GZ0 + j * GS - R.z[k]), v = j * NX + i; if (d < q && d < D[v]){ D[v] = d; Y[v] = Math.min(R.y[Math.max(0, k - 1)], R.y[k], R.y[Math.min(R.n - 1, k + 1)]) - 0.3; } } }
    for (let v = 0; v < NX * NZ; v++) if (D[v] < 1e9) GH[v] = Math.min(GH[v], Y[v]);
    // pads and fields: flat, blending to the hillside over a few metres
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++){
      const x = GX0 + i * GS, z = GZ0 + j * GS, v = j * NX + i;
      for (const P of PADS){ const du = Math.abs((x - P.cx) * P.ux + (z - P.cz) * P.uz) - P.hu, dv = Math.abs((x - P.cx) * -P.uz + (z - P.cz) * P.ux) - P.hv, d = Math.max(du, dv);
        if (d < 16){ GH[v] = lerp(GH[v], P.y - 0.2, 1 - sstep(0, 16, d)); if (d < 0) GK[v] = 4; } }
      for (const P of PLOTS){ const d = Math.max(P.x0 - x, x - P.x1, P.z0 - z, z - P.z1); if (d < 6){ GH[v] = lerp(GH[v], P.y, 1 - sstep(-1, 6, d)); if (d < 1) GK[v] = 2; } }
      // river and lake: water beds below the water level, banks sloping down to them
      const rv = riverNear(x, z); if (rv.d < 34){ const bed = rv.y - 1.0 * (1 - sstep(4, 10, rv.d)); GH[v] = Math.min(GH[v], lerp(bed, GH[v], sstep(7, 34, rv.d))); if (rv.d < 10) GK[v] = 3; }
      const ld = lakeD(x, z); if (ld < 30){ const bed = LAKE.y - 1.0 * sstep(0, 30, -ld); GH[v] = Math.min(GH[v], lerp(bed - 0.05, GH[v], sstep(-4, 30, ld))); if (ld < 2) GK[v] = 3; }
      GH[v] = Math.max(GH[v], 0.05 * sstep(0, 40, edgeD(x, z)));
    }
  }
  // ground height exactly as the mesh draws it (each 8 m square is two triangles, split corner to corner)
  function terrH(x, z){
    const fx = clamp((x - GX0) / GS, 0, NX - 1.0001), fz = clamp((z - GZ0) / GS, 0, NZ - 1.0001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
    const h00 = GH[k], h10 = GH[k + 1], h01 = GH[k + NX], h11 = GH[k + NX + 1];
    return u >= v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
  }
  L.terrH = terrH;
  for (const R of L.roads) for (let i = 0; i < R.n; i++) R.bridge[i] = terrH(R.x[i], R.z[i]) < R.y[i] - 1.4 ? 1 : 0;

  /* ---------- finding the road under you ---------- */
  const _best = [], _bd = [];
  // every road surface right here, and the one a thing at height y stands on (the highest one not above it)
  function roadAt(x, z, y){
    const ci = Math.floor(x / RC), cj = Math.floor(z / RC), nR = L.roads.length;
    for (let r = 0; r < nR; r++){ _best[r] = -1; _bd[r] = 1e9; }
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++){ const l = RH.get(rkey(a, b)); if (!l) continue;
      for (const p of l){ const r = p >> 16, i = p & 65535, R = L.roads[r], d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < _bd[r]){ _bd[r] = d; _best[r] = i; } } }
    let out = null;
    for (let r = 0; r < nR; r++){ const i = _best[r]; if (i < 0) continue; const R = L.roads[r];
      const dx = x - R.x[i], dz = z - R.z[i], along = dx * R.tx[i] + dz * R.tz[i], lat = dx * R.tz[i] - dz * R.tx[i];
      if (Math.abs(lat) > R.half + 0.6 + (R.kind === 'hwy' ? 0.4 : 0) || (i === 0 && along < -1) || (i === R.n - 1 && along > 1)) continue;
      const j = along > 0 ? Math.min(R.n - 1, i + 1) : Math.max(0, i - 1), seg = Math.abs(R.s[j] - R.s[i]) || 1, ry = R.y[i] + (R.y[j] - R.y[i]) * Math.min(1, Math.abs(along) / seg);
      if (ry > y + 1.1) continue;
      if (!out || ry > out.y) out = { R, i, lat, y: ry, s: R.s[i] + along };
    }
    return out;
  }
  L.roadAt = roadAt;
  const groundL = (x, z, y) => { const t = terrH(x, z), r = roadAt(x, z, y === undefined ? t + 1.2 : y); return r ? Math.max(r.y, t) : t; };
  GROUND_FNS.push((x, z, y) => {
    if (x < RG.x0 || x > RG.x1 || z < RG.z0 || z > RG.z1 || !inReg(x, z)) return undefined;
    return groundL(x, z, y);
  });
  LAND_TESTS.push((x, z) => x > RG.x0 && x < RG.x1 && z > RG.z0 && z < RG.z1 && inReg(x, z));
  L.ground = groundL;

  /* ---------- solid things (houses, trees, booths, walls) in a 32 m grid, and the barriers ---------- */
  const SC = 32, SOL = new Map();
  const skey = (ci, cj) => (ci + 4000) * 8192 + (cj + 4000);
  function addSolid(o, x0, z0, x1, z1){ for (let a = Math.floor((x0 - 3) / SC); a <= Math.floor((x1 + 3) / SC); a++) for (let b = Math.floor((z0 - 3) / SC); b <= Math.floor((z1 + 3) / SC); b++){ const k = skey(a, b); if (!SOL.has(k)) SOL.set(k, []); SOL.get(k).push(o); } }
  const solidCircle = (x, z, r, h) => addSolid({ c: 1, x, z, r, h: h || 8 }, x - r, z - r, x + r, z + r);
  const solidBox = (x0, z0, x1, z1, h) => addSolid({ c: 0, x0, z0, x1, z1, h }, x0, z0, x1, z1);
  // a wall from (ax, az) to (bx, bz), t thick
  const solidSeg = (ax, az, bx, bz, t, h) => addSolid({ c: 2, ax, az, bx, bz, t: t / 2, h }, Math.min(ax, bx) - t, Math.min(az, bz) - t, Math.max(ax, bx) + t, Math.max(az, bz) + t);
  L.solidCircle = solidCircle; L.solidBox = solidBox; L.solidSeg = solidSeg;
  function hitSolid(c, o, r){
    if (o.c === 0) return c.y - (o.y0 || 0) > o.h ? 0 : collideBox(c, o, r);
    if (c.y - (o.y0 || 0) > o.h) return 0;
    let px, pz;
    if (o.c === 1){ px = o.x; pz = o.z; r += o.r; }
    else { const dx = o.bx - o.ax, dz = o.bz - o.az, l2 = dx * dx + dz * dz || 1, t = clamp(((c.x - o.ax) * dx + (c.z - o.az) * dz) / l2, 0, 1); px = o.ax + dx * t; pz = o.az + dz * t; r += o.t; }
    const dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz);
    if (d >= r || d < 1e-5) return 0;
    const nx = dx / d, nz = dz / d; c.x = px + nx * r; c.z = pz + nz * r; return wallBounce(c, nx, nz);
  }
  // barriers: push a car back to its side of the rail and let it slide along
  function railPush(c, R, i, lat, edge, r2, inside){
    const sg = Math.sign(lat) || 1, lx = R.tz[i] * sg, lz = -R.tx[i] * sg;
    if (inside){ const over = Math.abs(lat) - (edge - r2); if (over <= 0) return 0; c.x -= lx * over; c.z -= lz * over; return wallBounce(c, -lx, -lz); }
    const over = edge + r2 - Math.abs(lat); if (over <= 0) return 0; c.x += lx * over; c.z += lz * over; return wallBounce(c, lx, lz);
  }
  function hwyNear(x, z){
    const ci = Math.floor(x / RC), cj = Math.floor(z / RC); let bi = -1, bd = 1e9;
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++){ const l = RH.get(rkey(a, b)); if (!l) continue;
      for (const p of l){ if ((p >> 16) !== HWY.id) continue; const i = p & 65535, d = (HWY.x[i] - x) ** 2 + (HWY.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } } }
    if (bi < 0) return null;
    const dx = x - HWY.x[bi], dz = z - HWY.z[bi], along = dx * HWY.tx[bi] + dz * HWY.tz[bi], j = along > 0 ? Math.min(HWY.n - 1, bi + 1) : Math.max(0, bi - 1);
    return { i: bi, lat: dx * HWY.tz[bi] - dz * HWY.tx[bi], y: HWY.y[bi] + (HWY.y[j] - HWY.y[bi]) * Math.min(1, Math.abs(along) / 4), s: HWY.s[bi] + along };
  }
  L.hwyNear = hwyNear;
  COLLIDE_FNS.push((c, r) => {
    let hit = 0; const y = c.y || 0, r2 = r * 0.55;
    const l = SOL.get(skey(Math.floor(c.x / SC), Math.floor(c.z / SC)));
    if (l) for (const o of l) hit = Math.max(hit, hitSolid(c, o, r));
    for (const fn of L.movers) hit = Math.max(hit, fn(c, r) || 0);
    if (c.x < RG.x0 - 10 || c.x > RG.x1 + 10 || c.z < RG.z0 - 10 || c.z > RG.z1 + 10) return hit;
    const h = hwyNear(c.x, c.z);
    if (h && Math.abs(h.y - y) < 3 && Math.abs(h.lat) < HW + 3 && h.s > 2 && h.s < HWY.len - 2){
      const i = h.i, inside = c._lIn !== undefined ? c._lIn : Math.abs(h.lat) < HW;
      if (inside && HWY.med[i] && Math.abs(h.lat) < 0.3 + r2){
        // the concrete median: back to the side you came from
        const sg = c._lMs || Math.sign(h.lat) || 1, lx = HWY.tz[i] * sg, lz = -HWY.tx[i] * sg, over = 0.3 + r2 - h.lat * sg; c.x += lx * over; c.z += lz * over; hit = Math.max(hit, wallBounce(c, lx, lz));
      }
      const lat = (c.x - HWY.x[i]) * HWY.tz[i] - (c.z - HWY.z[i]) * HWY.tx[i];
      if (Math.abs(lat) > 0.05 && (!HWY.med[i] || Math.abs(lat) > 0.3)) c._lMs = Math.sign(lat);
      if (lat > 0 ? HWY.railL[i] : HWY.railR[i]) hit = Math.max(hit, railPush(c, HWY, i, lat, HW + 0.1, r2, inside));
      c._lIn = Math.abs((c.x - HWY.x[i]) * HWY.tz[i] - (c.z - HWY.z[i]) * HWY.tx[i]) < HW + 0.1;
    } else c._lIn = undefined;
    const q = roadAt(c.x, c.z, y + 0.5);
    if (q && q.R !== HWY && q.R.bridge[q.i] && Math.abs(q.y - y) < 2 && Math.abs(q.lat) > q.R.half - r2) hit = Math.max(hit, railPush(c, q.R, q.i, q.lat, q.R.half + 0.2, r2, true));
    return hit;
  });
  L.movers = [];
  BUILD_TESTS.push((x, z, y) => {
    const l = SOL.get(skey(Math.floor(x / SC), Math.floor(z / SC))); if (!l) return false;
    for (const o of l){ if (!o.bld || y > o.h + (o.y0 || 0)) continue; if (o.c === 0 ? x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 : Math.hypot(x - o.x, z - o.z) < o.r) return true; }
    return false;
  });
  // surfaces: tarmac on the roads, mud in the paddies, water in the river and the lake, grass everywhere else
  const MUD = { mu: 0.55, roll: 1.9, name: 'mud' }, CANE = { mu: 0.7, roll: 1.4, name: 'sugarcane' };
  SURF_FNS.push((x, z) => {
    if (x < RG.x0 || x > RG.x1 || z < RG.z0 || z > RG.z1 || !inReg(x, z)) return undefined;
    const t = terrH(x, z), q = roadAt(x, z, t + 1.2);
    if (q) return SURF.road;
    for (const P of PADS){ const du = Math.abs((x - P.cx) * P.ux + (z - P.cz) * P.uz), dv = Math.abs((x - P.cx) * -P.uz + (z - P.cz) * P.ux); if (du < P.hu && dv < P.hv) return P.kind === 'temple' ? SURF.dirt : SURF.road; }
    if (lakeD(x, z) < 0 || riverNear(x, z).d < 9) return SURF.water;
    const P = plotAt(x, z); if (P) return P.kind === 'paddy' ? MUD : CANE;
    return SURF.grass;
  });
  // R puts you back on the nearest road out here
  RESET_FNS.push(() => {
    if (game.onFoot || game.inPlane || !game.player || !inReg(game.player.x, game.player.z)) return false;
    let best = null, bd = 1e18;
    for (const R of L.roads) for (let i = 4; i < R.n - 4; i += 2){ const d = (R.x[i] - game.player.x) ** 2 + (R.z[i] - game.player.z) ** 2; if (d < bd){ bd = d; best = [R, i]; } }
    if (!best) return false;
    const [R, i] = best, [lx, lz] = leftN(R, i), fwd = Math.cos(game.player.h - Math.atan2(R.tx[i], R.tz[i])) >= 0, lat = R === HWY ? (fwd ? LANES[1] : -LANES[1]) : (fwd ? 2.2 : -2.2);
    placePlayer(R.x[i] + lx * lat, R.z[i] + lz * lat, Math.atan2(R.tx[i], R.tz[i]) + (fwd ? 0 : Math.PI)); game.player.y = game.player.gy = R.y[i]; syncMesh(game.player);
    return true;
  });

  /* ---------- building blocks ---------- */
  const vc = new THREE.MeshLambertMaterial({ vertexColors: true });
  const BK = new Map();
  // static geometry is merged into one mesh per material per 400 m square (geometry is already in world space)
  function put(mat, geo, x, z, o){
    const cs = (o && o.cell) || 400, key = mat.uuid + '|' + cs + ':' + Math.floor(x / cs) + ',' + Math.floor(z / cs) + '|' + ((o && o.cast) ? 1 : 0) + ((o && o.far) || 0);
    if (!BK.has(key)) BK.set(key, { mat, list: [], cast: !!(o && o.cast), far: (o && o.far) || 1100 });
    BK.get(key).list.push(geo.index ? geo.toNonIndexed() : geo);
  }
  function mergeAll(list){
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const hasC = list.some(g => g.attributes.color), hasU = list.some(g => g.attributes.uv);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = hasC ? new Float32Array(n * 3).fill(1) : null, uv = hasU ? new Float32Array(n * 2) : null;
    let o = 0;
    for (const g of list){ const c = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3); if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }
  function flush(){
    for (const B of BK.values()){
      const g = mergeAll(B.list); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, B.mat); m.castShadow = B.cast && GFX_HIGH; m.receiveShadow = true; scene.add(m);
      L.chunks.push({ o: m, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, far: B.far + g.boundingSphere.radius });
    }
    BK.clear();
  }
  const cg = (geo, hex) => paintGeo(geo, hex);
  const _M = new THREE.Matrix4(), _B = new THREE.Matrix4();
  // place a local geometry (x = left, y = up, z = along the road) at a spot on a road
  function onRoad(geo, R, s, lat, dy, yaw){
    const P = yAt(R, s), lx = P.tz, lz = -P.tx;
    if (yaw) geo.rotateY(yaw);
    _B.set(lx, 0, P.tx, P.x + lx * lat, 0, 1, 0, P.y + (dy || 0), lz, 0, P.tz, P.z + lz * lat, 0, 0, 0, 1);
    return geo.applyMatrix4(_B);
  }
  const at = (geo, x, y, z, ry) => { if (ry) geo.rotateY(ry); geo.translate(x, y, z); return geo; };
  // sweep a cross-section [[lat, y], ...] along a road from sample i0 to i1
  function sweep(R, i0, i1, prof, hex, mat, o){
    const pos = [];
    for (let i = i0; i < i1; i++){
      const a = i, b = i + 1, la = [R.tz[a], -R.tx[a]], lb = [R.tz[b], -R.tx[b]];
      const A = prof.map(([l, y]) => [R.x[a] + la[0] * l, R.y[a] + y, R.z[a] + la[1] * l]), Bp = prof.map(([l, y]) => [R.x[b] + lb[0] * l, R.y[b] + y, R.z[b] + lb[1] * l]);
      for (let k = 0; k < prof.length; k++){ const k2 = (k + 1) % prof.length; if (o && o.open && k2 === 0) break;
        pos.push(...A[k], ...A[k2], ...Bp[k2], ...A[k], ...Bp[k2], ...Bp[k]); }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const mid = (i0 + i1) >> 1; put(mat || vc, hex === undefined ? g : cg(g, hex), R.x[mid], R.z[mid], o);
  }
  // sweep only where flag(i) is true, in pieces of at most 60 samples
  function sweepWhere(R, flag, prof, hex, mat, o){
    let i0 = -1;
    for (let i = 0; i <= R.n; i++){ const on = i < R.n - 1 && flag(i);
      if (on && i0 < 0) i0 = i;
      if (i0 >= 0 && (!on || i - i0 >= 60)){ sweep(R, i0, i, prof, hex, mat, o); i0 = on ? i : -1; } }
  }
  // instanced things: [x, y, z, rotY, sx, sy, sz, colour]
  const _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Euler(), _C = new THREE.Color();
  function inst(geo, mat, list, o){
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => { _Q.setFromEuler(_E.set(t[8] || 0, t[3] || 0, t[9] || 0)); _M.compose(_V.set(t[0], t[1], t[2]), _Q, _S.set(t[4] || 1, t[5] || t[4] || 1, t[6] || t[4] || 1)); im.setMatrixAt(i, _M); if (t[7] !== undefined) im.setColorAt(i, _C.setHex(t[7])); });
    im.castShadow = !!(o && o.cast) && GFX_HIGH; im.receiveShadow = true; im.userData.maxD = (o && o.far) || 500; im.userData.cell = (o && o.cell) || 160;
    scene.add(im); return im;
  }
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };

  /* ---------- the ground mesh: 8 m squares in tiles of 48, coloured by height, slope and what's on them ---------- */
  {
    const detail = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 5000; k++){ const v = 170 + Math.random() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.4})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      for (let k = 0; k < 300; k++){ g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,120,120'},0.25)`; g.lineWidth = 1; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y - 3 - Math.random() * 5); g.stroke(); } }, true);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: detail });
    const NRM = new Float32Array(NX * NZ * 3), COL = new Float32Array(NX * NZ * 3);
    const grass = new THREE.Color('#5f8f3a'), grass2 = new THREE.Color('#86a046'), dry = new THREE.Color('#a8a058'), wood = new THREE.Color('#3f6a2c'), red = new THREE.Color('#a0583a'), verge = new THREE.Color('#9a8a62'), sandC = new THREE.Color('#d8c08e'), mud = new THREE.Color('#5a4a34'), padC = new THREE.Color('#9a8f80'), c = new THREE.Color();
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++){
      const v = j * NX + i, x = GX0 + i * GS, z = GZ0 + j * GS, h = GH[v];
      const hx = GH[j * NX + Math.min(NX - 1, i + 1)] - GH[j * NX + Math.max(0, i - 1)], hz = GH[Math.min(NZ - 1, j + 1) * NX + i] - GH[Math.max(0, j - 1) * NX + i];
      const nx = -hx / (2 * GS), nz = -hz / (2 * GS), nl = Math.hypot(nx, 1, nz); NRM[v * 3] = nx / nl; NRM[v * 3 + 1] = 1 / nl; NRM[v * 3 + 2] = nz / nl;
      const slope = Math.hypot(hx, hz) / (2 * GS), n1 = vn(x / 60, z / 60), n2 = vn(x / 230 + 40, z / 230), n3 = vn(x / 25 + 9, z / 25 + 3);
      c.copy(grass).lerp(grass2, n1 * 0.7).lerp(dry, clamp((h - 18) / 16, 0, 0.6) * n2).lerp(wood, clamp((n2 - 0.55) * 3, 0, 0.7) * (1 - clamp(slope * 2, 0, 1)));
      c.lerp(red, clamp((slope - 0.25) * 2.5, 0, 0.75) * (0.5 + n3 * 0.5));
      const k = GK[v];
      if (k === 1) c.lerp(verge, 0.55 + n3 * 0.2); else if (k === 2) c.lerp(mud, 0.7); else if (k === 3) c.copy(mud).lerp(sandC, 0.25); else if (k === 4) c.copy(padC).lerp(verge, n3 * 0.5);
      if (z > 2900) c.lerp(sandC, sstep(2920, 2975, z + n3 * 30) * (1 - clamp(h / 4, 0, 1)));
      COL[v * 3] = c.r; COL[v * 3 + 1] = c.g; COL[v * 3 + 2] = c.b;
    }
    const T = 80;
    for (let tj = 0; tj < NZ - 1; tj += T) for (let ti = 0; ti < NX - 1; ti += T){
      const i1 = Math.min(NX - 1, ti + T), j1 = Math.min(NZ - 1, tj + T), w = i1 - ti + 1, idx = [];
      for (let j = tj; j < j1; j++) for (let i = ti; i < i1; i++){
        const x = GX0 + (i + 0.5) * GS, z = GZ0 + (j + 0.5) * GS; if (!inReg(x, z)) continue;
        const a = (j - tj) * w + (i - ti), b = a + 1, cc = a + w, d = a + w + 1;   // a=(i,j) b=(i+1,j) c=(i,j+1) d=(i+1,j+1); split a-d
        idx.push(a, cc, d, a, d, b);
      }
      if (!idx.length) continue;
      // a second, coarser set of triangles (16 m squares) for when the tile is far away
      const idx2 = [];
      for (let j = tj; j + 2 <= j1; j += 2) for (let i = ti; i + 2 <= i1; i += 2){
        let all = true; for (let b = 0; b < 2 && all; b++) for (let a = 0; a < 2; a++) if (!inReg(GX0 + (i + a + 0.5) * GS, GZ0 + (j + b + 0.5) * GS)){ all = false; break; }
        if (!all) continue;
        const a = (j - tj) * w + (i - ti), b = a + 2, cc = a + 2 * w, d = a + 2 * w + 2; idx2.push(a, cc, d, a, d, b);
      }
      const n = w * (j1 - tj + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      for (let j = tj, o = 0; j <= j1; j++) for (let i = ti; i <= i1; i++, o++){ const v = j * NX + i, x = GX0 + i * GS, z = GZ0 + j * GS;
        pos[o * 3] = x; pos[o * 3 + 1] = GH[v]; pos[o * 3 + 2] = z; nor.set(NRM.subarray(v * 3, v * 3 + 3), o * 3); col.set(COL.subarray(v * 3, v * 3 + 3), o * 3); uv[o * 2] = x / 14; uv[o * 2 + 1] = z / 14; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
      const g2 = new THREE.BufferGeometry(); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); g2.setIndex(idx2); g2.boundingSphere = g.boundingSphere;
      const m2 = new THREE.Mesh(g2, mat); m2.receiveShadow = true; scene.add(m2);
      const cx = g.boundingSphere.center.x, cz = g.boundingSphere.center.z;
      L.chunks.push({ o: m, x: cx, z: cz, far: 950 }, { o: m2, x: cx, z: cz, near: 950, far: 3400 + g.boundingSphere.radius });
    }
  }

  /* ---------- road surfaces ---------- */
  const hwTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#4a4b50'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4000; k++){ g.fillStyle = Math.random() < .5 ? 'rgba(100,100,104,.35)' : 'rgba(26,26,30,.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    const X = lat => (lat + HW) / (2 * HW) * w;
    for (const sd of [-1, 1]) for (const lane of LANES){ g.fillStyle = 'rgba(28,28,32,.22)'; g.fillRect(X(sd * (lane - 0.8)) - 4, 0, 8, h); g.fillRect(X(sd * (lane + 0.8)) - 4, 0, 8, h); }
    g.fillStyle = '#8a8880'; g.fillRect(X(-1.0), 0, X(1.0) - X(-1.0), h);
    g.fillStyle = '#f2c14e'; for (const sd of [-1, 1]) g.fillRect(X(sd * 1.4) - 1.5, 0, 3, h);
    g.fillStyle = '#eeeee8'; for (const sd of [-1, 1]){ g.fillRect(X(sd * 12.4) - 1.5, 0, 3, h); for (const l of [5.1, 8.7]) for (let y = 0; y < h; y += h / 2) g.fillRect(X(sd * l) - 1.2, y, 2.4, h * 0.19); }
    g.fillStyle = 'rgba(120,110,90,.5)'; for (const sd of [-1, 1]) g.fillRect(sd < 0 ? 0 : X(14.9), 0, X(-14.9), h);
  }, true);
  const sideTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#56544f'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2000; k++){ g.fillStyle = Math.random() < .5 ? 'rgba(120,116,104,.35)' : 'rgba(30,28,26,.3)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    for (let y = 0; y < h; y += 2){ g.fillStyle = 'rgba(140,120,90,.55)'; g.fillRect(0, y, 4 + Math.random() * 5, 2); g.fillRect(w - 4 - Math.random() * 5, y, 9, 2); }
    g.fillStyle = '#e8e6da'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 1.5, y, 3, 30);
  }, true);
  const roadMat = (map) => new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const hwMat = roadMat(hwTex), sideMat = roadMat(sideTex);
  function ribbon(R, mat, texLen, lift){
    for (let c0 = 0; c0 < R.n - 1; c0 += 80){
      const c1 = Math.min(R.n - 1, c0 + 80), pos = [], uv = [], nor = [];
      const V = i => { const lx = R.tz[i], lz = -R.tx[i], y = R.y[i] + (lift || 0.05); return [[R.x[i] + lx * R.half, y, R.z[i] + lz * R.half], [R.x[i] - lx * R.half, y, R.z[i] - lz * R.half]]; };
      for (let i = c0; i < c1; i++){ const [La, Ra] = V(i), [Lb, Rb] = V(i + 1), va = R.s[i] / texLen, vb = R.s[i + 1] / texLen;
        pos.push(...La, ...Ra, ...Lb, ...Ra, ...Rb, ...Lb); uv.push(1, va, 0, va, 1, vb, 0, va, 0, vb, 1, vb); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const mid = (c0 + c1) >> 1; put(mat, g, R.x[mid], R.z[mid], { far: 2600, cell: 900 });
    }
  }
  ribbon(HWY, hwMat, 48); ribbon(S1, sideMat, 24, 0.07); ribbon(S2, sideMat, 24, 0.07); ribbon(S3, sideMat, 24, 0.07);

  /* ---------- barriers, median, bridges ---------- */
  {
    const beam = (l) => [[l - 0.05, 0.42], [l + 0.05, 0.42], [l + 0.05, 0.78], [l - 0.05, 0.78]];
    sweepWhere(HWY, i => HWY.railL[i] && HWY.railL[i + 1], beam(HW + 0.1), 0xc8ccd0, vc, { far: 1200 });
    sweepWhere(HWY, i => HWY.railR[i] && HWY.railR[i + 1], beam(-HW - 0.1), 0xc8ccd0, vc, { far: 1200 });
    sweepWhere(HWY, i => HWY.med[i] && HWY.med[i + 1], [[-0.32, 0.02], [0.32, 0.02], [0.14, 0.3], [0.11, 0.86], [-0.11, 0.86], [-0.14, 0.3]], 0xd8d4cc, vc, { far: 1200 });
    // posts every 4 m
    const posts = [];
    for (let i = 0; i < HWY.n; i++) for (const sd of [-1, 1]){ if (!(sd > 0 ? HWY.railL : HWY.railR)[i]) continue; const l = sd * (HW + 0.25); posts.push([HWY.x[i] + HWY.tz[i] * l, HWY.y[i], HWY.z[i] - HWY.tx[i] * l, 0, 1, 1, 1]); }
    inst(new THREE.BoxGeometry(0.14, 0.9, 0.14).translate(0, 0.45, 0), new THREE.MeshLambertMaterial({ color: 0x7a7e84 }), posts, { far: 320 });
    // bridges: a concrete deck under the road, side beams, and piers down to the ground
    for (const R of L.roads){
      const wd = R.half + 0.4, side = R.kind === 'hwy' ? 0x9a968e : 0xa8a49a;
      sweepWhere(R, i => R.bridge[i] || R.bridge[i + 1], [[-wd, -1.4], [wd, -1.4], [wd, 0.02], [-wd, 0.02]], side, vc, { far: 1600 });
      if (R.kind !== 'hwy') sweepWhere(R, i => R.bridge[i] || R.bridge[i + 1], [[R.half + 0.1, 0], [R.half + 0.45, 0], [R.half + 0.45, 1.0], [R.half + 0.1, 1.0]], 0xe0dcd2, vc), sweepWhere(R, i => R.bridge[i] || R.bridge[i + 1], [[-R.half - 0.45, 0], [-R.half - 0.1, 0], [-R.half - 0.1, 1.0], [-R.half - 0.45, 1.0]], 0xe0dcd2, vc);
      let last = -99;
      for (let i = 0; i < R.n; i++){ if (!R.bridge[i] || R.s[i] - last < 22) continue; last = R.s[i];
        for (const l of R.kind === 'hwy' ? [-9, 0, 9] : [0]){ const x = R.x[i] + R.tz[i] * l, z = R.z[i] - R.tx[i] * l, g0 = terrH(x, z) - 1, hgt = R.y[i] - 1.3 - g0; if (hgt < 0.5) continue;
          put(vc, cg(at(new THREE.CylinderGeometry(R.kind === 'hwy' ? 1.1 : 0.7, R.kind === 'hwy' ? 1.3 : 0.8, hgt, 10), x, g0 + hgt / 2, z), 0x8e8a82), x, z, { far: 1800 });
          solidCircle(x, z, R.kind === 'hwy' ? 1.3 : 0.8, R.y[i] - 2); }
      }
    }
  }

  /* ---------- signs: one canvas atlas (4 x 8 slots of 256 x 128) shared by every board ---------- */
  const SIGNS = [], atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 1024;
  const signTex = new THREE.CanvasTexture(atlas); signTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const signMat = new THREE.MeshLambertMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.18, alphaTest: 0.5, transparent: false });
  const SIGN_STYLE = { green: ['#1d6b3c', '#ffffff'], blue: ['#1f4fa0', '#ffffff'], brown: ['#7a4a26', '#fff4e0'], yellow: ['#f2c94e', '#1a1a1a'], toll: ['#1a2a5a', '#ffd166'], white: ['#f4f2ea', '#1a1a1a'] };
  function drawSigns(){
    const g = atlas.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
    SIGNS.forEach((S, k) => {
      const x = (k % 4) * 256, y = Math.floor(k / 4) * 128; g.save(); g.translate(x, y);
      if (S.kind === 'speed'){ g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#d82a2a'; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke();
        g.fillStyle = '#111'; g.font = '700 52px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.lines[0], 64, 68); g.restore(); return; }
      if (S.kind === 'warn'){ g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 6); g.lineTo(124, 118); g.lineTo(4, 118); g.closePath(); g.fill(); g.strokeStyle = '#d82a2a'; g.lineWidth = 10; g.stroke();
        g.fillStyle = '#111'; g.font = '700 30px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.lines[0], 64, 84); g.restore(); return; }
      const [bg, fg] = SIGN_STYLE[S.kind] || SIGN_STYLE.green;
      g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(3, 3, 250, 122, 12) : g.rect(3, 3, 250, 122); g.fill();
      g.strokeStyle = fg; g.lineWidth = 4; g.beginPath(); g.roundRect ? g.roundRect(9, 9, 238, 110, 8) : g.rect(9, 9, 238, 110); g.stroke();
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const n = S.lines.length;
      S.lines.forEach((t, i) => { const big = i === 0; g.font = `700 ${big ? (n === 1 ? 54 : 40) : 24}px ${big ? 'Teko, "Arial Narrow"' : '"Chakra Petch"'}, sans-serif`;
        const yy = n === 1 ? 68 : n === 2 ? (i ? 88 : 48) : [38, 76, 102][i]; let w = g.measureText(t).width, sc = Math.min(1, 226 / w); g.save(); g.translate(128, yy); g.scale(sc, 1); g.fillText(t, 0, 0); g.restore(); });
      g.restore();
    });
    signTex.needsUpdate = true;
  }
  const slot = (kind, ...lines) => { SIGNS.push({ kind, lines }); return SIGNS.length - 1; };
  function boardGeo(k, w, h, sq){ const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, u0 = (k % 4) / 4, v0 = 1 - (Math.floor(k / 4) + 1) / 8; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) / (sq ? 8 : 4), v0 + uv.getY(i) / 8); return g; }
  const grey = 0x8a8e94;
  // a roadside sign for traffic going +s (sd = 1, on the left) or -s (sd = -1, on the other side), facing the drivers
  function roadSign(R, s, sd, k, o){
    o = o || {}; const w = o.w || (o.sq ? 2.4 : 5), h = o.h || (o.sq ? 2.4 : 2.5), lat = sd * (R === HWY ? HW + 2.4 : R.half + 1.4), y0 = o.y0 || (o.sq ? 1.6 : 2.2), face = sd > 0 ? Math.PI : 0;
    const pos = yAt(R, s); put(signMat, onRoad(boardGeo(k, w, h, o.sq).translate(0, y0 + h / 2, 0).rotateY(face), R, s, lat, 0), pos.x, pos.z);
    const back = cg(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.06).translate(0, y0 + h / 2, sd > 0 ? 0.05 : -0.05), 0x6a6e74), parts = [back];
    for (const px of o.sq ? [0] : [-w / 2 + 0.4, w / 2 - 0.4]) parts.push(cg(new THREE.CylinderGeometry(0.07, 0.07, y0 + h * 0.6, 6).translate(px, (y0 + h * 0.6) / 2, sd > 0 ? 0.1 : -0.1), grey));
    put(vc, onRoad(mergeColored(parts), R, s, lat, 0), pos.x, pos.z);
  }
  // an overhead gantry over one carriageway of the expressway
  function gantry(s, sd, k, w){
    w = w || 10; const pos = yAt(HWY, s), face = sd > 0 ? Math.PI : 0, mid = sd * 8.2;
    put(signMat, onRoad(boardGeo(k, w, w / 2).rotateY(face).translate(mid, 8.6, 0), HWY, s, 0, 0), pos.x, pos.z);
    const parts = [cg(new THREE.BoxGeometry(w + 0.2, w / 2 + 0.2, 0.1).translate(mid, 8.6, sd > 0 ? 0.08 : -0.08), 0x5a5e64)];
    for (const l of [sd * 0.2, sd * (HW + 1.2)]) parts.push(cg(new THREE.CylinderGeometry(0.22, 0.28, 11.4, 8).translate(l, 5.7, 0), grey));
    parts.push(cg(new THREE.BoxGeometry(HW + 1.4, 0.5, 0.5).translate(sd * (HW + 1.2) / 2, 11.0, 0), grey), cg(new THREE.BoxGeometry(HW + 1.4, 0.3, 0.3).translate(sd * (HW + 1.2) / 2, 6.25, 0), grey));
    put(vc, onRoad(mergeColored(parts), HWY, s, 0, 0), pos.x, pos.z);
    const [lx, lz] = [pos.tz, -pos.tx]; solidCircle(pos.x + lx * sd * (HW + 1.2), pos.z + lz * sd * (HW + 1.2), 0.3, pos.y + 12);
  }
  const sAt = (R, x, z) => R.s[nearestI(R, x, z)];

  /* ---------- expressway furniture: lamps down the median, signs, gantries ---------- */
  {
    const lamps = [];
    for (let s = 70; s < HWY.len - 70; s += 52){ const P = yAt(HWY, s); if (!HWY.med[P.i]) continue; lamps.push([P.x, P.y + 0.8, P.z, Math.atan2(P.tx, P.tz)]); }
    const pole = mergeColored([cg(new THREE.CylinderGeometry(0.1, 0.17, 10, 8).translate(0, 5, 0), 0x9aa0a8), cg(new THREE.BoxGeometry(6.6, 0.12, 0.14).translate(0, 9.9, 0), 0x9aa0a8)]);
    const head = new THREE.BoxGeometry(1.1, 0.18, 0.42); const heads = mergeGeos([head.clone().translate(3.2, 9.8, 0), head.clone().translate(-3.2, 9.8, 0)]);
    inst(pole, vc, lamps, { far: 1000, cell: 320 }); inst(heads, lampHeadMat, lamps, { far: 1000, cell: 320 });
    const kmStones = []; for (let s = 500; s < HWY.len - 100; s += 500) for (const sd of [-1, 1]){ const P = yAt(HWY, s), l = sd * (HW + 1.1); kmStones.push([P.x + P.tz * l, terrH(P.x + P.tz * l, P.z - P.tx * l), P.z - P.tx * l, Math.atan2(P.tx, P.tz)]); }
    inst(mergeColored([cg(new THREE.BoxGeometry(0.5, 0.7, 0.22).translate(0, 0.35, 0), 0xf4f2ea), cg(new THREE.CylinderGeometry(0.25, 0.25, 0.22, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(0, 0.7, 0), 0xf2c14e)]), vc, kmStones, { far: 300 });
    const sp = slot('speed', '120'); for (let s = 600; s < HWY.len - 400; s += 1400){ roadSign(HWY, s, 1, sp, { sq: true }); roadSign(HWY, HWY.len - s, -1, sp, { sq: true }); }
    gantry(110, 1, slot('green', 'SOUTH EXPRESSWAY', 'Pudur 3 km · Fort Isle 8 km'));
    gantry(HWY.len - 110, -1, slot('green', 'SOUTH EXPRESSWAY', 'Lake Road 1 km · Fort Isle 6 km'));
    gantry(HWY.len - 420, 1, slot('green', 'CHENNAI', 'City centre · Marina Beach'));
    gantry(330, -1, slot('green', 'WELCOME TO CHENNAI', 'Drive safe, have fun!'));
    const ex = (J, k1, k2) => { const s = HWY.s[J.i], d = J.sd; roadSign(HWY, s - d * 420, d, k1); roadSign(HWY, s - d * 60, d, k2); };
    ex(J1, slot('green', 'EXIT 400 m', 'Pudur Road · Kattur'), slot('green', 'EXIT ⟶', 'Pudur · Paddy Fields'));
    ex(J2, slot('green', 'EXIT 400 m', 'Lake Road · Malaipatti'), slot('green', 'EXIT ⟶', 'Temple · Lotus Lake'));
    ex(J3, slot('brown', 'FORT ISLE 400 m', 'Sea bridge · airstrip'), slot('brown', 'FORT ISLE ⟶', 'Sea bridge'));
    roadSign(HWY, DHABA.s - DHABA.sd * 900, DHABA.sd, slot('blue', 'TEA STALL 1 km', 'Hot tea · fix your car'));
    roadSign(HWY, DHABA.s - DHABA.sd * 120, DHABA.sd, slot('blue', 'TEA STALL ⟶', 'Stop and press F'));
  }

  /* ---------- the toll plaza on the way out of the city ---------- */
  const TOLL = { s: sAt(HWY, -480, 840), booms: [], open: 0, cd: 0, last: null };
  {
    const T = TOLL, P = yAt(HWY, T.s); T.x = P.x; T.z = P.z; T.y = P.y;
    const parts = [], white = 0xf2f0ea;
    parts.push(cg(new THREE.BoxGeometry(2 * HW + 5, 0.9, 20).translate(0, 7.6, 0), white), cg(new THREE.BoxGeometry(2 * HW + 5.2, 0.35, 20.2).translate(0, 7.1, 0), 0xd83a4a));
    for (const sd of [-1, 1]){
      const l = sd * 8;
      parts.push(cg(new THREE.BoxGeometry(1.6, 0.3, 22).translate(l, 0.15, 0), 0xf2c14e), cg(new THREE.BoxGeometry(1.4, 2.6, 3.4).translate(l, 1.6, sd * -1.5), 0xe8e4dc), cg(new THREE.BoxGeometry(1.46, 0.9, 2.6).translate(l, 2.0, sd * -1.5), 0x2a4a5a), cg(new THREE.BoxGeometry(1.6, 0.2, 3.8).translate(l, 3.0, sd * -1.5), 0xd83a4a));
      for (const z of [-8, 8]) parts.push(cg(new THREE.CylinderGeometry(0.3, 0.3, 7.2, 10).translate(l, 3.6, z), white), cg(new THREE.CylinderGeometry(0.3, 0.3, 7.2, 10).translate(sd * (HW + 1.8), 3.6, z), white));
      for (const z of [-11, 11]) parts.push(cg(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 10).translate(l, 0.45, z), 0xf2c14e));
      solidSeg(P.x + P.tz * l - P.tx * 11, P.z - P.tx * l - P.tz * 11, P.x + P.tz * l + P.tx * 11, P.z - P.tx * l + P.tz * 11, 1.6, P.y + 3);
      for (const z of [-8, 8]) solidCircle(P.x + P.tz * sd * (HW + 1.8) + P.tx * z, P.z - P.tx * sd * (HW + 1.8) + P.tz * z, 0.35, P.y + 7);
    }
    put(vc, onRoad(mergeColored(parts), HWY, T.s, 0, 0), T.x, T.z, { cast: true });
    const tk = slot('toll', 'PUDUR TOLL PLAZA', 'Have a safe trip');
    for (const face of [0, Math.PI]) put(signMat, onRoad(boardGeo(tk, 6, 3).rotateY(face).translate(0, 5.6, face ? -10.06 : 10.06), HWY, T.s, 0, 0), T.x, T.z);
    // boom barriers: one per lane gap, at the entry side for each direction; they lift as you come near
    const boomMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: canvasTex(64, 4, g => { for (let k = 0; k < 8; k++){ g.fillStyle = k % 2 ? '#ffffff' : '#d82a2a'; g.fillRect(k * 8, 0, 8, 4); } }) });
    for (const sd of [-1, 1]) for (const [p, len, dir] of [[7.3, 5.6, -1], [8.7, 6.6, 1]]){
      const piv = new THREE.Group(), red = new THREE.Mesh(new THREE.BoxGeometry(len * 0.98, 0.15, 0.15).translate(len / 2, 0, 0), boomMat);
      piv.add(red); const zz = -sd * 6, l = sd * p, x = T.x + P.tz * l + P.tx * zz, z = T.z - P.tx * l + P.tz * zz;
      piv.position.set(x, T.y + 1.1, z); piv.rotation.order = 'YZX'; piv.rotation.y = Math.atan2(P.tx, P.tz) + (sd * dir > 0 ? 0 : Math.PI); scene.add(piv); T.booms.push(piv);
    }
    T.sign = { x: T.x, z: T.z };
  }

  /* ---------- the tea stall in a lay-by on the long straight, with two painted lorries ---------- */
  {
    const D = DHABA, cx = D.cx, cz = D.cz, py = D.y;
    // the lay-by: a dusty paved pad
    const pad = new THREE.PlaneGeometry(80, 38).rotateX(-Math.PI / 2), pq = pad.attributes.position;
    for (let i = 0; i < pq.count; i++){ const u = pq.getX(i), v = pq.getZ(i); pq.setXYZ(i, cx + D.tx * u + D.lx * v, py + 0.03, cz + D.tz * u + D.lz * v); }
    put(vc, cg(pad, 0x9a9488), cx, cz);
    const fx = -D.lx, fz = -D.lz, ry = Math.atan2(fx, fz), bx = cx + D.lx * 9, bz = cz + D.lz * 9;   // the shack faces the road
    const P = [];
    P.push(cg(new THREE.BoxGeometry(13, 0.4, 8).translate(0, 0.2, 0), 0xb8ae9e), cg(new THREE.BoxGeometry(13, 3.2, 0.3).translate(0, 1.8, -3.8), 0xc8643a), cg(new THREE.BoxGeometry(0.3, 3.2, 7.6).translate(-6.35, 1.8, 0), 0xc8643a), cg(new THREE.BoxGeometry(0.3, 3.2, 7.6).translate(6.35, 1.8, 0), 0xc8643a));
    P.push(cg(new THREE.BoxGeometry(14, 0.18, 9.4).rotateX(-0.12).translate(0, 3.75, 0.4), 0x7a8a98));
    for (const x of [-6, -2, 2, 6]) P.push(cg(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 6).translate(x, 1.9, 3.9), 0x6a4a2a));
    P.push(cg(new THREE.BoxGeometry(6, 1.1, 1.2).translate(-2, 0.95, 1.6), 0x7a5a3a), cg(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 12).translate(-3.4, 1.95, 1.6), 0xc8ccd0), cg(new THREE.ConeGeometry(0.4, 0.4, 12).translate(-3.4, 2.6, 1.6), 0xc8ccd0));
    for (let k = 0; k < 6; k++) P.push(cg(new THREE.CylinderGeometry(0.16, 0.16, 0.4, 8).translate(-1.6 + k * 0.45, 1.7, 1.4), [0xf2c14e, 0xe86a3a, 0x8ad04a][k % 3]));
    for (const [x, z] of [[2.5, 6.2], [7.5, 7.5], [-4, 7.8]]){ P.push(cg(new THREE.BoxGeometry(1.1, 0.12, 2.1).translate(x, 0.55, z), 0xd8c89a)); for (const [a, b] of [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1]]) P.push(cg(new THREE.BoxGeometry(0.1, 0.55, 0.1).translate(x + a, 0.27, z + b), 0x5a3a1e)); }
    for (const [x, z] of [[0.5, 5], [1.5, 4.6], [4.5, 5.5], [5.4, 6.2]]) P.push(cg(new THREE.BoxGeometry(0.55, 0.9, 0.55).translate(x, 0.45, z), 0xd83a3a));
    P.push(cg(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 12).translate(7.8, 4.6, -2.6), 0x2a2a30), cg(new THREE.BoxGeometry(0.2, 3.5, 0.2).translate(7.8, 1.75, -2.6), 0x6a6a70));
    put(vc, at(mergeColored(P), bx, py, bz, ry), bx, bz, { cast: true });
    const k1 = slot('yellow', 'ANNA TEA STALL', 'Tea ₹10 · Vada ₹15');
    put(signMat, at(boardGeo(k1, 6, 3).scale(1, 0.6, 1).translate(1, 4.4, 4.05), bx, py, bz, ry), bx, bz);
    solidSeg(bx - fz * 6 , bz + fx * 6, bx + fz * 6, bz - fx * 6, 7.5, py + 4);
    D.spot = { x: bx + fx * 9, z: bz + fz * 9 };
    // the lorries: tall painted cargo bodies, round-nosed cabs
    const lorry = (col, col2) => mergeColored([cg(new THREE.BoxGeometry(2.5, 2.4, 2.3).translate(0, 1.9, 3.6), col), cg(new THREE.BoxGeometry(2.4, 1.0, 0.1).translate(0, 2.3, 4.76), 0x1a2a3a), cg(new THREE.BoxGeometry(2.6, 3.0, 6.4).translate(0, 2.5, -1.2), col2),
      cg(new THREE.BoxGeometry(2.62, 0.4, 6.42).translate(0, 3.6, -1.2), 0xf2c14e), cg(new THREE.BoxGeometry(2.62, 0.25, 6.42).translate(0, 1.4, -1.2), 0xd82a6a), cg(new THREE.BoxGeometry(2.0, 0.5, 9.6).translate(0, 0.75, 0.3), 0x2a2a2a),
      ...[[1.1, 3.3], [-1.1, 3.3], [1.1, -2.6], [-1.1, -2.6], [1.1, -0.9], [-1.1, -0.9]].map(([x, z]) => cg(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12).rotateZ(Math.PI / 2).translate(x, 0.5, z), 0x1a1a1a))]);
    for (const [u, v, a, c1, c2] of [[-26, 2, 0.05, 0xe8a83a, 0x2a8a5a], [-12, -4, -0.08, 0x3a6ad8, 0xd85a2a]]){
      const x = cx + D.tx * u + D.lx * v, z = cz + D.tz * u + D.lz * v, r = Math.atan2(D.tx, D.tz) + a;
      put(vc, at(lorry(c1, c2), x, py, z, r), x, z, { cast: true });
      solidSeg(x - D.tx * 4.5, z - D.tz * 4.5, x + D.tx * 4.5, z + D.tz * 4.5, 2.8, py + 4);
    }
  }

  /* ---------- the speed trap at the west end of the long straight ---------- */
  const TRAP = { s: sAt(HWY, -1900, 1580), best: 0, cd: 0, last: null };
  {
    const T = TRAP, P = yAt(HWY, T.s); T.x = P.x; T.z = P.z;
    T.cv = document.createElement('canvas'); T.cv.width = 256; T.cv.height = 128; T.tex = new THREE.CanvasTexture(T.cv);
    T.draw = (main, sub) => { const g = T.cv.getContext('2d'); g.fillStyle = '#0a0a10'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 120);
      g.fillStyle = '#ffd166'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 58px Teko, "Arial Narrow", sans-serif'; g.fillText(main, 128, 56); g.font = '600 20px "Chakra Petch", sans-serif'; g.fillStyle = '#ffffff'; g.fillText(sub, 128, 104); T.tex.needsUpdate = true; };
    T.draw('SPEED TRAP', 'Floor it! Best: --');
    const mat = new THREE.MeshBasicMaterial({ map: T.tex, color: new THREE.Color(1, 1, 1).multiplyScalar(HDR * 0.7) });
    for (const sd of [-1, 1]){ const face = sd > 0 ? Math.PI : 0; put(mat, onRoad(new THREE.PlaneGeometry(7, 3.5).rotateY(face).translate(sd * 8, 8.4, sd > 0 ? -0.2 : 0.2), HWY, T.s, 0, 0), T.x, T.z); }
    const parts = [cg(new THREE.BoxGeometry(2 * HW + 3, 0.6, 0.6).translate(0, 10.4, 0), grey), cg(new THREE.BoxGeometry(2 * HW + 3, 0.6, 0.6).translate(0, 6.4, 0), grey)];
    for (const l of [-HW - 1.4, HW + 1.4]) parts.push(cg(new THREE.CylinderGeometry(0.3, 0.35, 10.8, 8).translate(l, 5.4, 0), grey));
    for (const l of [-8, 8]) parts.push(cg(new THREE.BoxGeometry(7.4, 3.9, 0.3).translate(l, 8.4, 0), 0x2a2a30), cg(new THREE.BoxGeometry(0.8, 0.6, 0.8).translate(l + 3, 11, 0), 0xf2f2f2));
    put(vc, onRoad(mergeColored(parts), HWY, T.s, 0, 0), T.x, T.z);
    for (const l of [-HW - 1.4, HW + 1.4]) solidCircle(P.x + P.tz * l, P.z - P.tx * l, 0.35, P.y + 11);
    for (const sd of [-1, 1]) roadSign(HWY, T.s - sd * 1300, sd, slot('brown', 'SPEED STRAIGHT', 'Speed trap in 1.3 km'));
  }

  /* ---------- fields: paddies (flooded, green, golden) and sugarcane ---------- */
  {
    const ptex = canvasTex(256, 200, (g, w, h) => {
      g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 900; k++){ const v = 150 + Math.random() * 100 | 0; g.fillStyle = `rgba(${v},${v},${v + 10},.4)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1); }
      for (let y = 8; y < h - 6; y += 6) for (let x = 8; x < w - 6; x += 5){ g.fillStyle = `rgba(255,255,255,${0.55 + Math.random() * 0.4})`; g.fillRect(x + Math.random() * 1.5, y + Math.random() * 1.5, 2, 3); }
      g.strokeStyle = '#5a4630'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6);
    });
    const pmat = new THREE.MeshLambertMaterial({ map: ptex, vertexColors: true });
    const cane = [], scare = [], birds = [];
    for (const P of PLOTS){
      if (P.kind === 'paddy'){
        const g = new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0).rotateX(-Math.PI / 2).translate(P.cx, P.y + 0.14, P.cz);
        const tint = P.stage < 0.25 ? 0x6a9ab0 : P.stage < 0.8 ? 0x6ab04a : 0xc8b44a;
        put(pmat, cg(g, tint), P.cx, P.cz, { far: 1100 });
        if (lr() < 0.12) scare.push([P.cx + (lr() - 0.5) * 20, P.y, P.cz + (lr() - 0.5) * 14, lr() * 6]);
        if (P.stage < 0.5) for (let k = 0; k < 3; k++) birds.push([P.x0 + lr() * (P.x1 - P.x0), P.y + 0.15, P.z0 + lr() * (P.z1 - P.z0), lr() * 6, 0.8 + lr() * 0.3]);
      } else {
        const st = LOW ? 3.2 : 2.3;
        for (let x = P.x0 + 1; x < P.x1 - 0.5; x += st) for (let z = P.z0 + 1; z < P.z1 - 0.5; z += st * 0.8) cane.push([x + (lr() - 0.5) * 0.6, P.y, z + (lr() - 0.5) * 0.6, lr() * 6, 1, 0.75 + lr() * 0.45, 1]);
      }
    }
    const caneGeo = (() => { const parts = [];
      for (let k = 0; k < 5; k++){ const a = k * 1.26, r = 0.25; parts.push(cg(new THREE.CylinderGeometry(0.035, 0.05, 2.8, 4).translate(Math.cos(a) * r, 1.4, Math.sin(a) * r), 0xa8a858)); }
      for (let k = 0; k < 6; k++){ const l = new THREE.PlaneGeometry(0.22, 2.2); l.translate(0, 1.1, 0); l.rotateZ(0.5 + (k % 2) * 0.3); l.rotateY(k * 1.05); l.translate(0, 1.6 + (k % 3) * 0.35, 0); parts.push(cg(l, k % 2 ? 0x5a9a3a : 0x7aae44)); }
      return mergeColored(parts); })();
    inst(caneGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), cane, { far: 320 });
    const scareGeo = mergeColored([cg(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5).translate(0, 1.2, 0), 0x6a4a2a), cg(new THREE.BoxGeometry(1.6, 0.06, 0.06).translate(0, 1.7, 0), 0x6a4a2a), cg(new THREE.BoxGeometry(0.7, 0.8, 0.25).translate(0, 1.45, 0), 0xd84a3a), cg(new THREE.SphereGeometry(0.22, 8, 6).translate(0, 2.2, 0), 0xe8d8b0), cg(new THREE.ConeGeometry(0.4, 0.25, 8).translate(0, 2.45, 0), 0xd8b46a)]);
    inst(scareGeo, vc, scare, { far: 400 });
    const egret = mergeColored([cg(new THREE.SphereGeometry(0.18, 6, 5).scale(1, 0.8, 1.6).translate(0, 0.55, 0), 0xffffff), cg(new THREE.CylinderGeometry(0.03, 0.04, 0.35, 4).rotateX(0.5).translate(0, 0.75, 0.18), 0xffffff), cg(new THREE.ConeGeometry(0.03, 0.15, 4).rotateX(Math.PI / 2).translate(0, 0.9, 0.36), 0xf2c14e), cg(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 3).translate(0, 0.2, 0), 0x2a2a2a)]);
    inst(egret, vc, birds, { far: 260 });
  }

  /* ---------- trees: coconut palms by the sea, the lake and the villages; big shady trees along the country roads ---------- */
  const clearSpot = (x, z, pad) => inReg(x, z) && edgeD(x, z) > 12 && roadDist(x, z) > pad && railDist(x, z) > pad + 2 && lakeD(x, z) > 4 && riverNear(x, z).d > 11 && !plotAt(x, z) && !PADS.some(P => Math.abs((x - P.cx) * P.ux + (z - P.cz) * P.uz) < P.hu + 6 && Math.abs((x - P.cx) * -P.uz + (z - P.cz) * P.ux) < P.hv + 6);
  L.clearSpot = clearSpot;
  const palms = [], broad = [], bush = [];
  {
    const want = LOW ? 0.45 : 1;
    const zone = (cx, cz, r, n, list, pad) => { for (let k = 0, t = 0; k < n * want && t < n * 8; t++){ const a = lr() * 6.283, d = Math.sqrt(lr()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!clearSpot(x, z, pad || 6)) continue; list.push([x, z]); k++; } };
    for (let x = -2500; x < -60; x += 140) zone(x, 2905, 90, 26, palms, 6);   // coconut coast
    zone(LAKE.x, LAKE.z, LAKE.r + 60, 70, palms, 6);
    zone(-1380, 1330, 160, 40, palms); zone(-1680, 2130, 170, 50, palms); zone(-560, 2190, 170, 50, palms);
    zone(-260, 2420, 200, 50, palms); zone(-2250, 2000, 200, 40, palms);
    // avenue trees along the country roads, both sides
    for (const R of [S1, S2]) for (let s = 30; s < R.len - 30; s += 17 + lr() * 6) for (const sd of [-1, 1]){ if (lr() < 0.25) continue; const P = yAt(R, s), l = sd * (R.half + 3.5 + lr() * 1.5), x = P.x + P.tz * l, z = P.z - P.tx * l; if (roadDist(x, z) > 2.6 && clearSpot(x, z, 2.6)) broad.push([x, z, 1]); }
    // scattered trees and bushes on the hills
    for (let k = 0, t = 0; k < 520 * want && t < 9000; t++){ const x = RG.x0 + lr() * (RG.x1 - RG.x0), z = RG.z0 + lr() * (RG.z1 - RG.z0); if (!clearSpot(x, z, 14)) continue; if (vn(x / 300, z / 300) < 0.45 && lr() < 0.7) continue; broad.push([x, z, 0]); k++; }
    for (let k = 0, t = 0; k < 1800 * want && t < 20000; t++){ const x = RG.x0 + lr() * (RG.x1 - RG.x0), z = RG.z0 + lr() * (RG.z1 - RG.z0); if (!clearSpot(x, z, 8)) continue; bush.push([x, terrH(x, z) - 0.2, z, lr() * 6, 0.8 + lr() * 1.6, 0.6 + lr() * 0.6, 0.8 + lr() * 1.6, new THREE.Color().setHSL(0.24 + lr() * 0.08, 0.4, 0.2 + lr() * 0.12).getHex()]); k++; }
    const pl = palms.map(([x, z]) => { const k = 0.8 + lr() * 0.5; solidCircle(x, z, 0.45, terrH(x, z) + 9); return [x, terrH(x, z) - 0.2, z, lr() * 6.28, k, k * (0.85 + lr() * 0.4), k, undefined, (lr() - 0.5) * 0.18, (lr() - 0.5) * 0.18]; });
    const pt = inst(TREE.palmTrunk, new THREE.MeshLambertMaterial({ color: 0x8a6a4a }), pl, { cast: true, far: 650 }), pfMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const pf = inst(TREE.palmFrond, pfMat, pl.map(p => { const q = p.slice(); q[7] = new THREE.Color().setHSL(0.26 + lr() * 0.08, 0.5 + lr() * 0.2, 0.24 + lr() * 0.08).getHex(); return q; }), { cast: true, far: 650 });
    if (GFX_HIGH) addSway(pfMat, 0.045, 9.5); void pt; void pf;
    const bl = broad.map(([x, z, av]) => { const k = av ? 1.25 + lr() * 0.4 : 0.9 + lr() * 0.7; solidCircle(x, z, 0.6 * k, terrH(x, z) + 6); return [x, terrH(x, z) - 0.2, z, lr() * 6.28, k, k * (0.85 + lr() * 0.3), k, new THREE.Color().setHSL(0.22 + lr() * 0.1, 0.42 + lr() * 0.2, 0.2 + lr() * 0.1).getHex()]; });
    inst(TREE.cherryTrunk, new THREE.MeshLambertMaterial({ color: 0x5a4632 }), bl.map(b => b.slice(0, 7)), { cast: true, far: 750 });
    const bc = new THREE.MeshLambertMaterial({ color: 0xffffff }); if (GFX_HIGH) addSway(bc, 0.03, 2.5);
    inst(TREE.cherryA, bc, bl, { cast: true, far: 750 });
    inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), bush, { far: 320 });
  }

  /* ---------- villages: tiled-roof houses along the country roads, facing the road ---------- */
  const HOUSES = [];
  {
    const prism = (w, h, d) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-w / 2, 0), V2(w / 2, 0), V2(0, h)]), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); return g; };
    const wallG = new THREE.BoxGeometry(7, 3.2, 6).translate(0, 1.6, 0);
    const det = mergeColored([cg(new THREE.BoxGeometry(7.6, 2.0, 6.6).translate(0, -0.9, 0), 0xb8ae9e), cg(prism(7.2, 1.9, 8.0).translate(0, 3.2, 0), 0xb4502c), cg(new THREE.BoxGeometry(8.2, 0.2, 0.32).translate(0, 5.1, 0), 0x7a3420),
      cg(new THREE.BoxGeometry(7.4, 0.12, 2.6).rotateX(0.26).translate(0, 2.95, 4.15), 0xb4502c), ...[-3, 0, 3].map(x => cg(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 6).translate(x, 1.35, 5.2), 0xf0ece0)),
      cg(new THREE.BoxGeometry(1.1, 2.0, 0.06).translate(0, 1.0, 3.03), 0x6a3a1e), ...[-2.1, 2.1].map(x => cg(new THREE.BoxGeometry(0.9, 0.9, 0.06).translate(x, 1.8, 3.03), 0x24343e)), ...[-1.4, 1.4].map(z => cg(new THREE.BoxGeometry(0.06, 0.9, 0.9).translate(3.53, 1.8, z), 0x24343e))]);
    const WALLS = [0xf3e2b0, 0xf2b8c6, 0xa8d8e8, 0xb8e0b0, 0xf6d36a, 0xffffff, 0xe8c8f0, 0xf0a868, 0x9ad0c8];
    const village = (R, s0, s1, step) => { for (let s = s0; s < s1; s += step * (0.8 + lr() * 0.5)) for (const sd of [-1, 1]){
      if (lr() < 0.18) continue;
      const P = yAt(R, s), l = sd * (R.half + 9 + lr() * 3), x = P.x + P.tz * l, z = P.z - P.tx * l;
      if (!clearSpot(x, z, 6.5) || HOUSES.some(h => Math.hypot(h[0] - x, h[2] - z) < 11)) continue;
      const ry = Math.atan2(P.x - x, P.z - z) + (lr() - 0.5) * 0.15, y = Math.min(terrH(x, z), terrH(x + 3, z + 3), terrH(x - 3, z - 3), terrH(x + 3, z - 3), terrH(x - 3, z + 3)) - 0.05, k = 0.95 + lr() * 0.3;
      HOUSES.push([x, y, z, ry, k, k * (0.95 + lr() * 0.25), k, WALLS[Math.floor(lr() * WALLS.length)]]);
      const ux = Math.cos(ry), uz = -Math.sin(ry); solidSeg(x - ux * 2.2 * k, z - uz * 2.2 * k, x + ux * 2.2 * k, z + uz * 2.2 * k, 6.4 * k, y + 5);
      const o = SOL.get(skey(Math.floor(x / SC), Math.floor(z / SC))); if (o) o[o.length - 1].bld = true;
    } };
    village(S1, 12, 300, 15); village(S1, sAt(S1, -1655, 2000), sAt(S1, -1690, 2260), 14); village(S2, sAt(S2, -400, 2070), sAt(S2, -790, 2185), 14);
    village(S2, sAt(S2, -1100, 2120), sAt(S2, -1300, 2135), 18); village(S1, sAt(S1, -1690, 2420), sAt(S1, -1760, 2560), 18);
    inst(wallG, new THREE.MeshLambertMaterial({ color: 0xffffff }), HOUSES, { cast: true, far: 800 });
    inst(det, vc, HOUSES.map(h => h.slice(0, 7)), { cast: true, far: 800 });
    // village name boards at both ends
    const vb = (R, s, name, sub) => { const k = slot('yellow', name, sub); roadSign(R, s, 1, k, { w: 3.6, h: 1.8 }); roadSign(R, s + 6, -1, k, { w: 3.6, h: 1.8 }); };
    vb(S1, 8, 'PUDUR', 'Welcome · drive slow'); vb(S1, sAt(S1, -1650, 1990), 'KATTUR', 'Welcome'); vb(S2, sAt(S2, -380, 2060), 'MALAIPATTI', 'Temple 300 m'); vb(S2, sAt(S2, -820, 2178), 'MALAIPATTI', 'Welcome');
    const lc = slot('warn', 'TRAIN'); roadSign(S2, S2.s[RAIL.cross.i] - 90, 1, lc, { sq: true }); roadSign(S2, S2.s[RAIL.cross.i] + 90, -1, lc, { sq: true });
    const lk = slot('brown', 'LOTUS LAKE', 'Boats · birds · lotus'); roadSign(S2, sAt(S2, -1180, 2128), 1, lk); roadSign(S2, sAt(S2, -1320, 2128), -1, lk);
  }

  /* ---------- Malaipatti temple: a painted gopuram gate tower, striped walls, a shrine, a hall and a flag post ---------- */
  {
    const T = TEMPLE, y = T.y - 0.05, P = [], W = 64, D = 60, x0 = T.x - W / 2, z0 = T.z - D / 2;
    // walls with red and white stripes, a gap for the gate in the north wall (towards the road)
    const wall = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 1.2); for (let k = 0; k < n; k++){ const t0 = k / n, t1 = (k + 1) / n, cx = lerp(ax, bx, (t0 + t1) / 2), cz = lerp(az, bz, (t0 + t1) / 2);
      P.push(cg(new THREE.BoxGeometry(len / n + 0.01, 3.4, 0.8).rotateY(-Math.atan2(bz - az, bx - ax)).translate(cx, y + 1.7, cz), k % 2 ? 0xf4efe4 : 0xc8402a)); } solidSeg(ax, az, bx, bz, 0.8, y + 3.4); };
    wall(x0, z0, T.x - 5, z0); wall(T.x + 5, z0, x0 + W, z0); wall(x0 + W, z0, x0 + W, z0 + D); wall(x0 + W, z0 + D, x0, z0 + D); wall(x0, z0 + D, x0, z0);
    P.push(cg(new THREE.BoxGeometry(W + 1, 0.5, 0.9).translate(T.x, y + 3.6, z0 + D), 0xf4efe4));
    // the gopuram: two stone piers and a lintel (you can drive through), then seven painted tiers, a barrel vault roof and golden finials
    const gz = z0; for (const sx of [-1, 1]){ P.push(cg(new THREE.BoxGeometry(5, 7, 9).translate(T.x + sx * 5, y + 3.5, gz), 0xc8b89a)); solidBox(T.x + sx * 5 - 2.5, gz - 4.5, T.x + sx * 5 + 2.5, gz + 4.5, y + 30); }
    P.push(cg(new THREE.BoxGeometry(15, 1.6, 9).translate(T.x, y + 7.8, gz), 0xb8a888));
    const TC = [0xe8c070, 0x8ad0e0, 0xf090a0, 0x9ad08a, 0xe8a070, 0xc0a0e8, 0xf2d86a];
    for (let k = 0; k < 7; k++){ const w = 14 - k * 1.25, d = 8.4 - k * 0.65, yy = y + 8.6 + k * 2.1;
      P.push(cg(new THREE.BoxGeometry(w, 1.7, d).translate(T.x, yy + 0.85, gz), TC[k]), cg(new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6).translate(T.x, yy + 1.85, gz), 0xf4efe4));
      for (let f = -2; f <= 2; f++) P.push(cg(new THREE.BoxGeometry(0.7, 1.1, 0.4).translate(T.x + f * w / 5.5, yy + 0.9, gz - d / 2 - 0.15), TC[(k + f + 9) % 7])); }
    P.push(cg(new THREE.CylinderGeometry(2.2, 2.2, 5.4, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(T.x, y + 23.6, gz), 0xd89a3a));
    for (let f = -2; f <= 2; f++) P.push(cg(new THREE.ConeGeometry(0.35, 1.4, 8).translate(T.x + f * 1.1, y + 26.4, gz), 0xf2c14e), cg(new THREE.SphereGeometry(0.3, 8, 6).translate(T.x + f * 1.1, y + 25.8, gz), 0xf2c14e));
    // the shrine with a stepped tower, the pillared hall in front of it, and the golden flag post
    const sx = T.x, sz = T.z + 12;
    P.push(cg(new THREE.BoxGeometry(9, 5, 9).translate(sx, y + 2.5, sz), 0xe8dcc0)); for (let k = 0; k < 4; k++) P.push(cg(new THREE.BoxGeometry(8 - k * 1.8, 1.6, 8 - k * 1.8).translate(sx, y + 5.8 + k * 1.6, sz), TC[(k + 3) % 7]));
    P.push(cg(new THREE.SphereGeometry(1.3, 12, 8).translate(sx, y + 12.4, sz), 0xf2c14e)); solidBox(sx - 4.5, sz - 4.5, sx + 4.5, sz + 4.5, y + 14);
    for (const px of [-5, -1.7, 1.7, 5]) for (const pz of [-14, -9, -4]){ P.push(cg(new THREE.CylinderGeometry(0.35, 0.35, 4, 8).translate(sx + px, y + 2, sz + pz), 0xd8ccb0)); solidCircle(sx + px, sz + pz, 0.35, y + 4); }
    P.push(cg(new THREE.BoxGeometry(12, 0.6, 12).translate(sx, y + 4.3, sz - 9), 0xc8b89a), cg(new THREE.BoxGeometry(12, 0.3, 12).translate(sx, y + 0.15, sz - 9), 0xb8ae9e));
    P.push(cg(new THREE.CylinderGeometry(0.25, 0.4, 14, 10).translate(sx, y + 7, sz - 22), 0xe8b83a), cg(new THREE.BoxGeometry(1.4, 1.2, 1.4).translate(sx, y + 0.6, sz - 22), 0xc8b89a)); solidCircle(sx, sz - 22, 0.8, y + 14);
    put(vc, mergeColored(P), T.x, T.z, { cast: true, far: 1600 });
    // a huge old banyan outside the gate, with hanging roots
    const bx = T.x + 22, bz = z0 - 18, by = terrH(bx, bz);
    const ban = [cg(new THREE.CylinderGeometry(1.4, 2.0, 7, 10).translate(bx, by + 3.5, bz), 0x6a5a48)];
    for (let k = 0; k < 14; k++){ const a = k * 0.45, r = 4 + (k % 4) * 2.2; ban.push(cg(new THREE.CylinderGeometry(0.12, 0.16, 7, 5).translate(bx + Math.cos(a) * r, by + 3.5, bz + Math.sin(a) * r), 0x7a6a58)); }
    put(vc, mergeColored(ban), bx, bz, { cast: true }); solidCircle(bx, bz, 2.2, by + 8);
    inst(TREE.cherryA, new THREE.MeshLambertMaterial({ color: 0x3e6a2c }), [[bx, by + 1, bz, 0, 3.0, 1.6, 3.0], [bx + 5, by + 0.5, bz + 3, 1, 2.2, 1.4, 2.2], [bx - 5, by + 0.6, bz - 2, 2, 2.3, 1.3, 2.3]], { cast: true, far: 1400 });
    T.gate = { x: T.x, z: gz };
  }

  /* ---------- the railway: ballast, sleepers and rails, two little stations, and the level crossing ---------- */
  const RL = { n: Math.ceil(RAIL.len / 4) + 1, x: [], z: [], y: [], tx: [], tz: [], s: [] };
  for (let k = 0; k < RL.n; k++){ const t = Math.min(RAIL.len, k * 4); RL.x.push(RAIL.ax + RAIL.ux * t); RL.z.push(RAIL.az + RAIL.uz * t); RL.y.push(railY(t) - 0.1); RL.tx.push(RAIL.ux); RL.tz.push(RAIL.uz); RL.s.push(t); }
  {
    sweep(RL, 0, RL.n - 1, [[-2.3, -0.45], [2.3, -0.45], [1.5, 0.08], [-1.5, 0.08]], 0x7a7268, vc, { far: 1800 });
    for (const l of [-0.76, 0.76]) sweep(RL, 0, RL.n - 1, [[l - 0.04, 0.12], [l + 0.04, 0.12], [l + 0.04, 0.26], [l - 0.04, 0.26]], 0x9a9aa2, vc, { far: 900 });
    const sl = []; for (let t = 1; t < RAIL.len - 1; t += 0.7) sl.push([RAIL.ax + RAIL.ux * t, railY(t) + 0.04, RAIL.az + RAIL.uz * t, Math.atan2(RAIL.ux, RAIL.uz) + Math.PI / 2]);
    inst(new THREE.BoxGeometry(2.5, 0.12, 0.26), new THREE.MeshLambertMaterial({ color: 0x8a8680 }), sl, { far: 300 });
    // buffer stops at both ends
    for (const [t, d] of [[2, 1], [RAIL.len - 2, -1]]){ const x = RAIL.ax + RAIL.ux * t, z = RAIL.az + RAIL.uz * t; put(vc, at(mergeColored([cg(new THREE.BoxGeometry(3, 1.4, 0.6).translate(0, 0.9, 0), 0xd82a2a), cg(new THREE.BoxGeometry(2.6, 0.3, 0.3).translate(0, 1.1, d * 0.4), 0xf2c14e)]), x, railY(t), z, Math.atan2(RAIL.ux, RAIL.uz)), x, z); }
    // stations: a platform, a shelter and a yellow name board
    const st = (t, name, side) => {
      const x = RAIL.ax + RAIL.ux * t, z = RAIL.az + RAIL.uz * t, y = railY(t), ry = Math.atan2(RAIL.ux, RAIL.uz), lx = RAIL.uz * side, lz = -RAIL.ux * side;
      const P = [cg(new THREE.BoxGeometry(4, 0.9, 80).translate(3.6 * side, 0.45, 0), 0xb8b0a0), cg(new THREE.BoxGeometry(0.3, 0.05, 80).translate(1.75 * side, 0.92, 0), 0xf2c14e),
        cg(new THREE.BoxGeometry(5, 3.6, 12).translate(8.5 * side, 1.8 + 0.9, 0), 0xe8d8a8), cg(new THREE.BoxGeometry(6.2, 0.3, 30).rotateZ(-0.08 * side).translate(5.6 * side, 4.4, 0), 0xa8442a)];
      for (const zz of [-12, -4, 4, 12]) P.push(cg(new THREE.CylinderGeometry(0.12, 0.12, 3.5, 6).translate(3.4 * side, 2.6, zz), 0x4a5a6a));
      put(vc, at(mergeColored(P), x, y, z, ry), x, z, { cast: true });
      const k = slot('yellow', name, 'Railway station'); for (const zz of [-30, 30]) put(signMat, at(boardGeo(k, 4, 2).rotateY(Math.PI / 2 * side).translate(5.7 * side, 3.6, zz), x, y, z, ry), x, z);
      solidSeg(x + lx * 3.6 - RAIL.ux * 40, z + lz * 3.6 - RAIL.uz * 40, x + lx * 3.6 + RAIL.ux * 40, z + lz * 3.6 + RAIL.uz * 40, 4, y + 0.9);
      solidSeg(x + lx * 8.5 - RAIL.ux * 6, z + lz * 8.5 - RAIL.uz * 6, x + lx * 8.5 + RAIL.ux * 6, z + lz * 8.5 + RAIL.uz * 6, 5, y + 4);
    };
    st(45, 'PUDUR ROAD', -1); st(RAIL.len - 45, 'KADALUR', -1);
  }

  /* ---------- Lotus Lake and the river ---------- */
  {
    const wm = makeWaterMat(true, 0x2f9c8c);
    const shp = new THREE.Shape(); for (let k = 0; k <= 96; k++){ const a = k / 96 * Math.PI * 2, r = lakeR(a) + 3; k ? shp.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : shp.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
    const lake = new THREE.Mesh(new THREE.ShapeGeometry(shp, 2).rotateX(-Math.PI / 2), wm); lake.position.set(LAKE.x, LAKE.y, LAKE.z); scene.add(lake);
    L.chunks.push({ o: lake, x: LAKE.x, z: LAKE.z, far: 2600 });
    const pos = [], R = RIVER;
    for (let i = 0; i < R.n - 1; i++){ const a = i, b = i + 1, dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 9.5, nz = dx / l * 9.5;
      pos.push(R.x[a] + nx, R.y[a], R.z[a] + nz, R.x[a] - nx, R.y[a], R.z[a] - nz, R.x[b] + nx, R.y[b], R.z[b] + nz, R.x[a] - nx, R.y[a], R.z[a] - nz, R.x[b] - nx, R.y[b], R.z[b] - nz, R.x[b] + nx, R.y[b], R.z[b] + nz); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals(); rg.computeBoundingSphere();
    const river = new THREE.Mesh(rg, wm); river.material.side = THREE.DoubleSide; scene.add(river); L.chunks.push({ o: river, x: rg.boundingSphere.center.x, z: rg.boundingSphere.center.z, far: 2600 + rg.boundingSphere.radius });
    // lotus pads and pink flowers near the shore
    const pads = [], flowers = [];
    for (let k = 0; k < (LOW ? 90 : 220); k++){ const a = lr() * 6.283, r = lakeR(a) - 6 - lr() * 40, x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r; pads.push([x, LAKE.y + 0.04, z, lr() * 6, 0.6 + lr() * 0.7]); if (lr() < 0.35) flowers.push([x + 0.3, LAKE.y + 0.1, z, lr() * 6, 0.8 + lr() * 0.4]); }
    inst(new THREE.CircleGeometry(1, 10, 0.3, 5.9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3f8a3a, side: THREE.DoubleSide }), pads, { far: 500 });
    inst(mergeColored([cg(new THREE.ConeGeometry(0.3, 0.45, 6).rotateX(Math.PI).translate(0, 0.25, 0), 0xf08ab8), cg(new THREE.SphereGeometry(0.1, 6, 4).translate(0, 0.3, 0), 0xf2d84a)]), vc, flowers, { far: 400 });
    // a little wooden jetty with a rowing boat
    const jx = LAKE.x + 20, jz = LAKE.z - lakeR(-Math.PI / 2) + 8, ja = 0;
    put(vc, at(mergeColored([cg(new THREE.BoxGeometry(2.4, 0.2, 18).translate(0, 0.3, 6), 0x8a6a4a), ...[0, 6, 12].flatMap(z => [-1, 1].map(x => cg(new THREE.CylinderGeometry(0.12, 0.12, 2, 5).translate(x * 1.1, -0.5, z), 0x6a4a2a))),
      cg(new THREE.BoxGeometry(1.3, 0.5, 4).translate(2.6, 0.1, 10), 0x3a7ac8), cg(new THREE.BoxGeometry(1.0, 0.1, 3.4).translate(2.6, 0.36, 10), 0xd8c8a0)]), jx, LAKE.y, jz, ja), jx, jz);
  }

  /* ---------- fences along the outer edge of the countryside (the land ends there) ---------- */
  {
    const posts = [], wires = [];
    const fence = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 3.5);
      for (let k = 0; k <= n; k++){ const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); posts.push([x, terrH(x, z), z, lr() * 0.3, 1, 0.9 + lr() * 0.2, 1]); }
      for (let k = 0; k < n; k += 4){ const k1 = Math.min(n, k + 4), x0 = lerp(ax, bx, k / n), z0 = lerp(az, bz, k / n), x1 = lerp(ax, bx, k1 / n), z1 = lerp(az, bz, k1 / n), l = Math.hypot(x1 - x0, z1 - z0);
        for (const h of [0.7, 1.15]) wires.push(cg(new THREE.BoxGeometry(0.03, 0.03, l).rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, terrH((x0 + x1) / 2, (z0 + z1) / 2) + h, (z0 + z1) / 2), 0x9a9aa0)); } };
    fence(RG.x0 + 3, 1203, RG.x0 + 3, 1288); fence(RG.x0 + 3, 1312, RG.x0 + 3, 2997);   // the gap: the road into Rally Country (group V) fence(RG.x0 + 3, 1203, -1353, 1203);
    inst(new THREE.CylinderGeometry(0.07, 0.09, 1.4, 5).translate(0, 0.7, 0), new THREE.MeshLambertMaterial({ color: 0x7a5a3a }), posts, { far: 300 });
    for (let k = 0; k < wires.length; k += 60) put(vc, mergeColored(wires.slice(k, k + 60)), wires[k].attributes.position.getX(0), wires[k].attributes.position.getZ(0), { far: 500 });
  }
  flush();
  drawSigns(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawSigns(); TRAP.draw('SPEED TRAP', 'Floor it! Best: ' + (TRAP.best ? TRAP.best + ' km/h' : '--')); });

  /* ================= three new islands, each with an airstrip and a long sea bridge ================= */
  const NEW_ISLES = [
    { name: 'Fort Isle', theme: 'fort', x: -1000, z: 4100, r: 440, ground: 0x7d9455 },
    { name: 'Crystal Isle', theme: 'crystal', x: 3300, z: -3300, r: 460, ground: 0x4a4068 },
    { name: 'Windmill Isle', theme: 'wind', x: 7000, z: -1100, r: 480, ground: 0x78a84e },
  ];
  for (const I of NEW_ISLES){ I.hex = '#' + new THREE.Color(I.ground).getHexString(); ISLANDS.push(I); buildIsland(I); I.lx = true; }
  { let k = 0; for (const v of waterU.uIsl.value){ if (v.x > 9e5 && k < NEW_ISLES.length){ const I = NEW_ISLES[k++]; v.set(I.x, I.z, I.r + 8); } } }
  // the bridges: countryside coast to Fort Isle, Sakura Isle to Crystal Isle, Coral Atoll to Windmill Isle
  const NEW_BRIDGES = [{ x0: -1000, z0: 2984, x1: -1000, z1: 3680, w: 18 }, { x0: 2700, z0: -2050, x1: 3450, z1: -2886, w: 18 }, { x0: 6420, z0: 470, x1: 7080, z1: -660, w: 18 }];
  for (const B of NEW_BRIDGES){ B.dx = B.x1 - B.x0; B.dz = B.z1 - B.z0; B.len = Math.hypot(B.dx, B.dz); B.ux = B.dx / B.len; B.uz = B.dz / B.len; BRIDGES.push(B); }
  { const n0 = scene.children.length; buildBridges(NEW_BRIDGES);
    // weld each bridge's towers and beams into a few meshes, and hide the far ones
    const solo = scene.children.slice(n0).filter(o => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)); mergeStatic(solo);
    const M4 = new THREE.Matrix4(), V = new THREE.Vector3();
    for (const o of scene.children.slice(n0)){ if (!o.geometry) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.isInstancedMesh){ o.getMatrixAt(0, M4); V.setFromMatrixPosition(M4); } else { o.updateMatrixWorld(); V.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); }
      const B = NEW_BRIDGES.reduce((p, q) => Math.hypot((q.x0 + q.x1) / 2 - V.x, (q.z0 + q.z1) / 2 - V.z) < Math.hypot((p.x0 + p.x1) / 2 - V.x, (p.z0 + p.z1) / 2 - V.z) ? q : p);
      L.chunks.push({ o, x: (B.x0 + B.x1) / 2, z: (B.z0 + B.z1) / 2, far: 2600 + B.len / 2 }); } }
  BRIDGES.forEach((B, i) => { if (i < waterU.uBr.value.length) waterU.uBr.value[i].set(B.x0, B.z0, B.x1, B.z1); });
  const [FORT, CRYS, WIND] = NEW_ISLES;
  const avoidIsle = (I, x, z, pad) => { const rx = I.x - 170; if (Math.abs(x - rx) < 32 + pad && z > I.z - 350 && z < I.z + 350) return true; if (x > rx + 20 && x < rx + 95 && z > I.z - 235 && z < I.z - 55) return true; const d = Math.hypot(x - I.x, z - I.z); if (Math.abs(d - 307) < 12 + pad || d > I.r - 12 - pad) return true;
    for (const B of NEW_BRIDGES){ const t = (x - B.x0) * B.ux + (z - B.z0) * B.uz; if (t > -10 && t < B.len + 40 && Math.abs((x - B.x0) * B.uz - (z - B.z0) * B.ux) < 14 + pad) return true; } return false; };
  const isleSpots = (I, n, rmin, rmax, pad, extra) => { const out = []; for (let t = 0; out.length < n && t < n * 40; t++){ const a = lr() * 6.283, d = rmin + Math.sqrt(lr()) * (rmax - rmin), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (avoidIsle(I, x, z, pad) || (extra && extra(x, z))) continue; out.push([x, z]); } return out; };

  /* ---------- Fort Isle: an old star-shaped sea fort with cannons and a striped lighthouse ---------- */
  {
    const I = FORT, fx = I.x + 115, fz = I.z + 30; FORT.fort = { x: fx, z: fz };
    const P = [], V = []; for (let k = 0; k < 16; k++){ const a = k / 16 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 112 : 84; V.push([fx + Math.cos(a) * r, fz + Math.sin(a) * r]); }
    const stone = 0xd8c8a4, stone2 = 0xc8b690;
    for (let k = 0; k < 16; k++){
      let [ax, az] = V[k], [bx, bz] = V[(k + 1) % 16]; const len0 = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len0, uz = (bz - az) / len0;
      if (k === 0){ ax += ux * 7; az += uz * 7; } if (k === 15){ bx -= ux * 7; bz -= uz * 7; }   // the gate faces north, towards the bridge
      const len = Math.hypot(bx - ax, bz - az), ang = -Math.atan2(bz - az, bx - ax), cx = (ax + bx) / 2, cz = (az + bz) / 2;
      P.push(cg(new THREE.BoxGeometry(len + 2, 9, 4.5).rotateY(ang).translate(cx, 4.5, cz), k % 2 ? stone : stone2));
      for (let m = 1.5; m < len - 1; m += 3){ const x = ax + ux * m, z = az + uz * m; P.push(cg(new THREE.BoxGeometry(1.5, 1.2, 1.0).rotateY(ang).translate(x - uz * 1.8, 9.6, z + ux * 1.8), stone)); }
      solidSeg(ax, az, bx, bz, 4.5, 9.5);
    }
    for (const sx of [-1, 1]){ const [gx, gz] = V[0]; P.push(cg(new THREE.CylinderGeometry(3.2, 3.6, 13, 10).translate(gx + sx * 9, 6.5, gz), stone2), cg(new THREE.ConeGeometry(3.8, 4, 10).translate(gx + sx * 9, 15, gz), 0x8a3a2a)); solidCircle(gx + sx * 9, gz, 3.5, 15); }
    P.push(cg(new THREE.BoxGeometry(14, 2.2, 5).translate(V[0][0], 10.2, V[0][1]), stone));
    // cannons on every bastion point, pointing out to sea
    for (let k = 1; k < 16; k += 2){ const [x, z] = V[k], a = Math.atan2(z - fz, x - fx), ry = Math.atan2(Math.cos(a), Math.sin(a));
      P.push(cg(new THREE.CylinderGeometry(0.35, 0.5, 3.4, 10).rotateX(Math.PI / 2 - 0.12).translate(0, 10.6, 1.4).rotateY(ry).translate(x - Math.cos(a) * 3, 0, z - Math.sin(a) * 3), 0x2a2a2e), cg(new THREE.BoxGeometry(1.4, 0.7, 2).rotateY(ry).translate(x - Math.cos(a) * 3, 9.9, z - Math.sin(a) * 3), 0x6a4a2a)); }
    // the lighthouse in the courtyard: red and white bands, a lamp room and a sweeping beam
    const lx = fx + 20, lz = fz + 25;
    for (let k = 0; k < 8; k++) P.push(cg(new THREE.CylinderGeometry(4.2 - (k + 1) * 0.18, 4.2 - k * 0.18, 4.4, 16).translate(lx, 2.2 + k * 4.4, lz), k % 2 ? 0xf4f2ea : 0xd8342a));
    P.push(cg(new THREE.CylinderGeometry(3.6, 3.6, 0.6, 16).translate(lx, 35.5, lz), 0x2a2a2e), cg(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 12).translate(lx, 37.4, lz), 0xffe8a0), cg(new THREE.ConeGeometry(2.8, 2.4, 12).translate(lx, 40.2, lz), 0xd8342a));
    solidCircle(lx, lz, 4.3, 40);
    // a keep with a flag, stacked cannonballs, crates
    P.push(cg(new THREE.BoxGeometry(22, 8, 16).translate(fx - 25, 4, fz - 10), 0xa89878), cg(new THREE.BoxGeometry(23, 0.8, 17).translate(fx - 25, 8.4, fz - 10), 0x8a7a62), cg(new THREE.CylinderGeometry(0.2, 0.2, 12, 6).translate(fx - 25, 14.6, fz - 10), 0xdddddd), cg(new THREE.BoxGeometry(0.1, 2.4, 4).translate(fx - 25, 19, fz - 8), 0xf2c14e));
    solidBox(fx - 36, fz - 18, fx - 14, fz - 2, 9);
    for (const [x, z] of [[fx + 40, fz - 30], [fx - 40, fz + 40], [fx + 5, fz - 50]]){ for (let k = 0; k < 6; k++) P.push(cg(new THREE.SphereGeometry(0.45, 8, 6).translate(x + (k % 3) * 0.9 - 0.9, 0.45 + (k > 2 ? 0.75 : 0), z + (k > 2 ? 0.4 : 0)), 0x2a2a2e)); P.push(cg(new THREE.BoxGeometry(1.6, 1.4, 1.6).translate(x + 3, 0.7, z), 0x8a6a42)); }
    put(vc, mergeColored(P), fx, fz, { cast: true, far: 3000 });
    const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c0).multiplyScalar(HDR * 0.5), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Group(); for (const d of [-1, 1]){ const c = new THREE.Mesh(new THREE.ConeGeometry(6, 120, 16, 1, true).translate(0, -60, 0).rotateZ(d * Math.PI / 2), beamMat); beam.add(c); }
    beam.position.set(lx, 37.4, lz); scene.add(beam); I.beam = beam;
    const pal = isleSpots(I, LOW ? 50 : 120, 150, I.r - 14, 4, (x, z) => Math.hypot(x - fx, z - fz) < 130);
    const pl = pal.map(([x, z]) => { const k = 0.8 + lr() * 0.5; solidCircle(x, z, 0.45, 9); return [x, -0.1, z, lr() * 6, k, k, k, new THREE.Color().setHSL(0.28, 0.5, 0.26 + lr() * 0.08).getHex(), (lr() - 0.5) * 0.2, (lr() - 0.5) * 0.2]; });
    inst(TREE.palmTrunk, new THREE.MeshLambertMaterial({ color: 0x8a6a4a }), pl.map(p => p.slice(0, 7).concat([undefined, p[8], p[9]])), { cast: true, far: 900 });
    const pfm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); if (GFX_HIGH) addSway(pfm, 0.045, 9.5); inst(TREE.palmFrond, pfm, pl, { cast: true, far: 900 });
  }

  /* ---------- Crystal Isle: giant glowing crystals, glowing mushrooms, violet ground ---------- */
  {
    const I = CRYS, spires = [], shards = [], shrooms = [];
    const COLS = [0x5ef2ff, 0xff6ad5, 0xb48aff, 0x7dffb0, 0xffd166];
    const centers = isleSpots(I, 10, 70, I.r - 70, 30);
    CRYS.clusters = centers;
    for (const [cx, cz] of centers){ const col = COLS[Math.floor(lr() * COLS.length)], n = 5 + Math.floor(lr() * 5);
      for (let k = 0; k < n; k++){ const a = lr() * 6.283, d = k ? 3 + lr() * 12 : 0, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = k ? 1.5 + lr() * 2.5 : 4 + lr() * 2, h = k ? 8 + lr() * 18 : 26 + lr() * 14;
        spires.push([x, h * 0.42, z, lr() * 6, w, h, w, col, (lr() - 0.5) * (k ? 0.6 : 0.15), (lr() - 0.5) * (k ? 0.6 : 0.15)]); solidCircle(x, z, w * 0.7, h * 0.8); } }
    for (const [x, z] of isleSpots(I, LOW ? 120 : 320, 40, I.r - 15, 3)) shards.push([x, 0.3, z, lr() * 6, 0.3 + lr() * 0.5, 0.8 + lr() * 1.4, 0.3 + lr() * 0.5, COLS[Math.floor(lr() * COLS.length)], (lr() - 0.5) * 0.8, (lr() - 0.5) * 0.8]);
    for (const [x, z] of isleSpots(I, LOW ? 40 : 110, 40, I.r - 15, 4)){ const k = 0.8 + lr() * 1.8; shrooms.push([x, 0, z, lr() * 6, k, k, k, COLS[Math.floor(lr() * COLS.length)]]); if (k > 1.6) solidCircle(x, z, 0.5 * k, 3 * k); }
    const crystalMat = new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x4a2a7a, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.88, flatShading: true });
    const oct = new THREE.OctahedronGeometry(0.5, 0);
    inst(oct, crystalMat, spires, { cast: true, far: 2400, cell: 320 });
    inst(oct, new THREE.MeshBasicMaterial({ color: 0xffffff }), shards, { far: 500 });
    const shGeo = mergeColored([cg(new THREE.CylinderGeometry(0.15, 0.22, 1.4, 6).translate(0, 0.7, 0), 0xf4f0e8), cg(new THREE.SphereGeometry(0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(0, 1.35, 0), 0xffffff)]);
    inst(shGeo, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }), shrooms, { far: 700 });
    // violet trees
    const tr = isleSpots(I, LOW ? 40 : 90, 40, I.r - 20, 6, (x, z) => centers.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 22)).map(([x, z]) => { const k = 0.9 + lr() * 0.5; solidCircle(x, z, 0.5, 6); return [x, 0, z, lr() * 6, k, k, k, new THREE.Color().setHSL(0.75 + lr() * 0.12, 0.55, 0.45 + lr() * 0.15).getHex()]; });
    inst(TREE.cherryTrunk, new THREE.MeshLambertMaterial({ color: 0x3a2a4a }), tr.map(t => t.slice(0, 7)), { cast: true, far: 900 }); inst(TREE.cherryA, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a0a2a }), tr, { cast: true, far: 900 });
  }

  /* ---------- Windmill Isle: wind turbines over flower fields, and an old four-sailed windmill ---------- */
  {
    const I = WIND, P = [];
    // flower fields: long stripes of colour
    const FC = [0xe8343a, 0xf2c14e, 0xf08ab8, 0x9a5ad8, 0xf2f0ea, 0xf0803a];
    const fields = isleSpots(I, 10, 80, I.r - 70, 40);
    for (const [cx, cz] of fields){ const a = lr() * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      for (let r = -4; r <= 4; r++){ const g = new THREE.PlaneGeometry(64, 5.5).rotateX(-Math.PI / 2).rotateY(a).translate(cx - sa * r * 8, 0.035, cz + ca * r * 8); P.push(cg(g, FC[(r + 4 + Math.floor(cx)) % FC.length])); } }
    put(vc, mergeColored(P), I.x, I.z, { far: 2600 });
    // turbines: white towers and nacelles, rotors that turn in the wind
    const tur = isleSpots(I, 7, 120, I.r - 40, 20, (x, z) => fields.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 45));
    const T = [];
    for (const [x, z] of tur){ T.push(cg(new THREE.CylinderGeometry(1.2, 2.1, 62, 14).translate(x, 31, z), 0xf4f4f2), cg(new THREE.BoxGeometry(2.6, 2.6, 7).translate(x, 63, z - 1), 0xf0f0ee), cg(new THREE.BoxGeometry(2.62, 0.4, 7.02).translate(x, 62.4, z - 1), 0x5ef2ff)); solidCircle(x, z, 2.2, 64); }
    put(vc, mergeColored(T), I.x, I.z, { cast: true, far: 3000 });
    const blade = new THREE.BoxGeometry(1.4, 26, 0.3).translate(0, 13.5, 0), bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) bp.setX(i, bp.getX(i) * (1 - bp.getY(i) / 32));
    const rotor = mergeGeos([new THREE.SphereGeometry(1.3, 10, 8).scale(1, 1, 1.6), blade.clone(), blade.clone().rotateZ(Math.PI * 2 / 3), blade.clone().rotateZ(-Math.PI * 2 / 3)]);
    const rot = new THREE.InstancedMesh(rotor, new THREE.MeshLambertMaterial({ color: 0xf8f8f6 }), tur.length); rot.userData.dynamic = true; rot.castShadow = GFX_HIGH; scene.add(rot);
    WIND.rotors = { m: rot, at: tur.map(([x, z]) => [x, 63, z + 2.8]), a: 0 };
    // the old windmill: a round stone tower, a wooden cap and four sails
    const mx = I.x + 150, mz = I.z + 210; WIND.mill = { x: mx, z: mz };
    put(vc, mergeColored([cg(new THREE.CylinderGeometry(4.2, 6, 14, 12).translate(mx, 7, mz), 0xd8ccb0), cg(new THREE.ConeGeometry(5, 4.5, 12).translate(mx, 16.2, mz), 0x6a3a22), cg(new THREE.BoxGeometry(1.6, 2.6, 0.2).translate(mx, 1.3, mz + 5.6), 0x5a3a1e)]), mx, mz, { cast: true });
    solidCircle(mx, mz, 6, 16);
    const sail = new THREE.BoxGeometry(1.8, 11, 0.12).translate(1.1, 6.2, 0), arm = new THREE.BoxGeometry(0.35, 12, 0.3).translate(0, 6, 0);
    const sails = new THREE.Mesh(mergeGeos([0, 1, 2, 3].flatMap(k => [sail.clone().rotateZ(k * Math.PI / 2), arm.clone().rotateZ(k * Math.PI / 2)])), new THREE.MeshLambertMaterial({ color: 0xe8e0d0 }));
    sails.position.set(mx, 15, mz + 4.6); sails.castShadow = GFX_HIGH; scene.add(sails); WIND.sails = sails;
    // trees and bushes
    const tr = isleSpots(I, LOW ? 30 : 70, 60, I.r - 20, 6, (x, z) => fields.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 42) || tur.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 8)).map(([x, z]) => { const k = 0.9 + lr() * 0.5; solidCircle(x, z, 0.6, 6); return [x, 0, z, lr() * 6, k, k, k, new THREE.Color().setHSL(0.25 + lr() * 0.08, 0.45, 0.25 + lr() * 0.1).getHex()]; });
    inst(TREE.cherryTrunk, new THREE.MeshLambertMaterial({ color: 0x5a4632 }), tr.map(t => t.slice(0, 7)), { cast: true, far: 900 }); inst(TREE.cherryA, new THREE.MeshLambertMaterial({ color: 0xffffff }), tr, { cast: true, far: 900 });
    WIND.fields = fields; WIND.tur = tur;
  }
  flush();

  /* ================= moving things: toll booms, the train, the level crossing, the turbines, expressway traffic ================= */
  // the train: two engines and three coaches, shuttling between the stations
  const TRAIN = { t: 50, dir: 1, v: 0, wait: 6, half: 46.5, horn: 0 };
  {
    const car = (eng) => { const P = [];
      const body = eng ? 0x2a5ab0 : 0x2a7a5a, band = eng ? 0xf2c14e : 0xe8dcb8;
      P.push(cg(new THREE.BoxGeometry(2.9, 3.0, eng ? 16.5 : 17.6).translate(0, 2.6, 0), body), cg(new THREE.BoxGeometry(2.94, 0.6, eng ? 16.5 : 17.62).translate(0, 2.7, 0), band), cg(new THREE.BoxGeometry(2.7, 0.35, eng ? 16.5 : 17.6).translate(0, 4.25, 0), 0x8a8e94));
      for (const z of [-5.8, 5.8]){ P.push(cg(new THREE.BoxGeometry(2.4, 0.7, 3).translate(0, 0.75, z), 0x1a1a1e)); for (const zz of [-0.9, 0.9]) for (const x of [-0.8, 0.8]) P.push(cg(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 10).rotateZ(Math.PI / 2).translate(x, 0.45, z + zz), 0x2a2a2a)); }
      if (eng){ P.push(cg(new THREE.BoxGeometry(2.92, 1.0, 0.2).translate(0, 3.3, 8.3), 0x1a2a3a), cg(new THREE.BoxGeometry(2.92, 0.5, 0.25).translate(0, 1.6, 8.3), 0xf2c14e), cg(new THREE.SphereGeometry(0.22, 8, 6).translate(0, 4.0, 8.35), 0xffffee)); }
      else for (let z = -7.5; z <= 7.5; z += 1.9) for (const x of [-1.46, 1.46]) P.push(cg(new THREE.BoxGeometry(0.05, 0.75, 1.1).translate(x, 3.1, z), 0x1a2a34));
      for (const x of [-1.46, 1.46]) P.push(cg(new THREE.BoxGeometry(0.06, 2.0, 0.9).translate(x, 2.4, (eng ? 5 : 8.2)), 0x3a3a40));
      return mergeColored(P); };
    const parts = [car(true).translate(0, 0, 37), car(false).translate(0, 0, 18.5), car(false), car(false).translate(0, 0, -18.5), car(true).rotateY(Math.PI).translate(0, 0, -37)];
    TRAIN.mesh = new THREE.Mesh(mergeColored(parts), vc);
    TRAIN.mesh.castShadow = GFX_HIGH; TRAIN.mesh.rotation.order = 'YXZ'; TRAIN.mesh.rotation.y = Math.atan2(RAIL.ux, RAIL.uz); TRAIN.mesh.rotation.x = -Math.atan((RAIL.yb - RAIL.ya) / RAIL.len); scene.add(TRAIN.mesh);
  }
  // the level crossing: booms on both sides of the line and blinking red lights
  const LC = { booms: [], lights: [], shut: 0 };
  {
    const C = RAIL.cross, R = S2, i = C.i, tx = R.tx[i], tz = R.tz[i], hdg = Math.atan2(tx, tz), lx = tz, lz = -tx;
    const redM = new THREE.MeshBasicMaterial({ color: 0x401010 }); LC.red = redM;
    const boomMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: canvasTex(64, 4, g => { for (let k = 0; k < 8; k++){ g.fillStyle = k % 2 ? '#ffffff' : '#d82a2a'; g.fillRect(k * 8, 0, 8, 4); } }) });
    for (const sd of [-1, 1]){
      const along = sd * 7.5, side = sd, px = C.x + tx * along + lx * side * (SH + 0.9), pz = C.z + tz * along + lz * side * (SH + 0.9), y = C.y;
      put(vc, mergeColored([cg(new THREE.CylinderGeometry(0.15, 0.18, 2.8, 8).translate(px, y + 1.4, pz), 0xe8e8e8), cg(new THREE.BoxGeometry(0.6, 0.6, 0.6).translate(px, y + 1.1, pz), 0x3a3a40)]), px, pz);
      const piv = new THREE.Group(); piv.position.set(px, y + 1.1, pz); piv.rotation.order = 'YZX'; piv.rotation.y = hdg + (side > 0 ? Math.PI : 0);
      piv.add(new THREE.Mesh(new THREE.BoxGeometry(SH * 2 + 1.2, 0.16, 0.16).translate((SH * 2 + 1.2) / 2, 0, 0), boomMat)); scene.add(piv); LC.booms.push(piv);
      for (const o of [-0.35, 0.35]){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), redM.clone()); l.position.set(px + tx * o, y + 2.55, pz + tz * o); scene.add(l); LC.lights.push(l); }
    }
  }
  const TOLL_OPEN = (dt, f) => { const d = Math.hypot(f.x - TOLL.x, f.z - TOLL.z); TOLL.open = clamp(TOLL.open + (d < 70 ? 1.6 : -0.8) * dt, 0, 1); for (const b of TOLL.booms) b.rotation.z = TOLL.open * 1.4; };
  // expressway traffic: a few quiet cars in the left lanes, both ways
  const HT = { cars: [], on: false, ps: null };
  {
    const specs = TRAFFIC_SPECS.filter(s => !s.auto && !s.bike), n = LOW ? 6 : 10;
    for (let k = 0; k < n; k++){ const spec = specs[k % specs.length], c = newCar(makeCar(spec, TCOL[(k * 3) % TCOL.length], 'traffic'), spec); c.mesh.visible = false;
      Object.assign(c, { s: 100 + k * 700, dir: k % 2 ? -1 : 1, lane: k % 3, lat: 0, v: 22, vt: 20 + (k % 4) * 3.5, bump: 0, lx: true }); c.lat = LANES[c.lane]; HT.cars.push(c); }
    L.cars = HT.cars;
  }
  function htPlace(c, s0){
    c.s = clamp(s0, 60, HWY.len - 60); c.lane = Math.floor(Math.random() * 3); c.lat = LANES[c.lane]; c.vt = (c.lane === 2 ? 17 : c.lane === 1 ? 22 : 27) + Math.random() * 5; c.v = c.vt; c.bump = 0;
  }
  function htStep(dt, f){
    // where you are along the expressway (if you're near it)
    const hn = hwyNear(f.x, f.z), near = hn && Math.abs(hn.lat) < 400;
    if (!near && !(f.x > RG.x0 - 300 && f.x < RG.x1 + 300 && f.z > RG.z0 - 300 && f.z < RG.z1 + 300)){ if (HT.on){ HT.on = false; for (const c of HT.cars) c.mesh.visible = false; } return; }
    let ps = hn ? hn.s : (HT.ps === null ? HWY.s[nearestI(HWY, f.x, f.z)] : HT.ps); HT.ps = ps;
    if (!HT.on){ HT.on = true; for (const c of HT.cars) htPlace(c, ps + (Math.random() < 0.5 ? -1 : 1) * (250 + Math.random() * 900)); }
    const pv = hn && Math.abs(hn.lat) < HW ? { s: hn.s, lat: hn.lat, v: (f.vx || 0) * HWY.tx[hn.i] + (f.vz || 0) * HWY.tz[hn.i] } : null;
    for (const c of HT.cars){
      if (Math.abs(c.s - ps) > 1500 || c.s < 50 || c.s > HWY.len - 50){ htPlace(c, ps + (Math.random() < 0.5 ? -1 : 1) * (700 + Math.random() * 600)); }
      let target = c.vt, gap = 1e9;
      for (const o of HT.cars){ if (o === c || o.dir !== c.dir || Math.abs(o.lat - c.lat) > 2.2) continue; const d = (o.s - c.s) * c.dir; if (d > 0 && d < gap) gap = d; }
      if (pv && Math.sign(pv.lat) === c.dir && Math.abs(Math.abs(pv.lat) - c.lat) < 2.6){ const d = (pv.s - c.s) * c.dir; if (d > 0 && d < gap){ gap = d; } }
      if (gap < 45){ target = Math.min(target, gap < 14 ? 0 : (gap - 14) * 0.6);
        // try the next lane over
        if (gap < 35 && !c.chg){ for (const nl of [c.lane - 1, c.lane + 1]){ if (nl < 0 || nl > 2) continue; const L2 = LANES[nl]; if (!HT.cars.some(o => o !== c && o.dir === c.dir && Math.abs(o.lat - L2) < 2 && Math.abs(o.s - c.s) < 30) && !(pv && Math.sign(pv.lat) === c.dir && Math.abs(Math.abs(pv.lat) - L2) < 2.5 && Math.abs(pv.s - c.s) < 30)){ c.lane = nl; c.chg = 2.5; break; } } } }
      if (c.chg) c.chg = Math.max(0, c.chg - dt);
      if (c.bump > 0){ c.bump -= dt; target = 0; }
      c.v += clamp(target - c.v, -9 * dt, 3 * dt); c.v = Math.max(0, c.v);
      c.lat += clamp(LANES[c.lane] - c.lat, -2.2 * dt, 2.2 * dt);
      c.s += c.dir * c.v * dt;
      const P = yAt(HWY, c.s), l = c.dir * c.lat; c.x = P.x + P.tz * l; c.z = P.z - P.tx * l; c.y = c.gy = P.y;
      const j = Math.min(HWY.n - 1, P.i + 1), grade = (HWY.y[j] - HWY.y[P.i]) / ((HWY.s[j] - HWY.s[P.i]) || 1);
      c.h = Math.atan2(P.tx, P.tz) + (c.dir < 0 ? Math.PI : 0) + clamp(LANES[c.lane] - c.lat, -1, 1) * 0.05;
      c.vx = Math.sin(c.h) * c.v; c.vz = Math.cos(c.h) * c.v; c.braking = target < c.v - 1;
      const dc = Math.hypot(c.x - camera.position.x, c.z - camera.position.z); c.mesh.visible = dc < 1600;
      if (c.mesh.visible) syncMesh(c, -Math.atan(grade) * c.dir);
    }
  }
  // bumping into expressway traffic: they get pushed and stop for a moment
  L.movers.push((c, r) => {
    if (!HT.on || c.lx) return 0; let hit = 0;
    for (const t of HT.cars){ if (Math.abs(t.x - c.x) > 7 || Math.abs(t.z - c.z) > 7 || Math.abs((t.y || 0) - (c.y || 0)) > 2.5) continue;
      const fx = Math.sin(t.h), fz = Math.cos(t.h);
      for (const o of [-1.3, 1.3]){ const px = t.x + fx * o, pz = t.z + fz * o, dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz), m = r + 1.25; if (d >= m || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, rel = (c.vx - t.vx) * nx + (c.vz - t.vz) * nz; c.x = px + nx * m; c.z = pz + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz));
        if (rel < -3){ t.bump = 2.5; t.v *= 0.5; if (c === game.player){ emitSparks((c.x + px) / 2, (c.y || 0) + 0.8, (c.z + pz) / 2, 8); } } } }
    return hit;
  });
  // the train pushes anything on the line out of the way
  L.movers.push((c, r) => {
    const dx = c.x - RAIL.ax, dz = c.z - RAIL.az, t = dx * RAIL.ux + dz * RAIL.uz; if (t < -10 || t > RAIL.len + 10) return 0;
    const lat = dx * RAIL.uz - dz * RAIL.ux, m = 1.6 + r; if (Math.abs(lat) >= m || Math.abs(t - TRAIN.t) > TRAIN.half + r * 0.6 || (c.y || 0) > railY(t) + 4.5) return 0;
    const sg = Math.sign(lat) || 1, nx = RAIL.uz * sg, nz = -RAIL.ux * sg, over = m - Math.abs(lat); c.x += nx * over; c.z += nz * over;
    if (TRAIN.v > 1){ c.vx += (nx * 9 + RAIL.ux * TRAIN.dir * TRAIN.v * 0.4); c.vz += (nz * 9 + RAIL.uz * TRAIN.dir * TRAIN.v * 0.4); if (c === game.player && !game.onFoot && TRAIN.hitCd <= 0){ TRAIN.hitCd = 1.5; game.shake = Math.max(game.shake, 0.6); blip(90, .35, 'sawtooth'); if (typeof damageCar === 'function') damageCar(game.player, 0.15, nx, nz); banner('', 'Watch out for trains!', 'var(--pink)'); } }
    return wallBounce(c, nx, nz) + (TRAIN.v > 1 ? 6 : 0);
  });
  TRAIN.hitCd = 0;
  function trainStep(dt, f){
    const T = TRAIN; T.hitCd -= dt;
    if (T.wait > 0){ T.wait -= dt; T.v = 0; if (T.wait <= 0 && Math.hypot(f.x - T.mesh.position.x, f.z - T.mesh.position.z) < 500) blip(330, .5, 'square'); }
    else { const end = T.dir > 0 ? RAIL.len - 50 : 50, dist = (end - T.t) * T.dir;
      T.v = Math.min(16, T.v + 0.8 * dt, Math.sqrt(Math.max(0, 2 * 0.7 * dist)) + 0.2); T.t += T.dir * T.v * dt;
      if (dist < 0.3){ T.t = end; T.v = 0; T.wait = 16; T.dir = -T.dir; } }
    T.mesh.position.set(RAIL.ax + RAIL.ux * T.t, railY(T.t) + 0.26, RAIL.az + RAIL.uz * T.t);
    T.mesh.visible = Math.hypot(T.mesh.position.x - camera.position.x, T.mesh.position.z - camera.position.z) < 2000;
    // crossing: shut while the train is coming or passing
    const dc = (RAIL.cross.t - T.t) * T.dir, shut = T.v > 0.5 && dc > -T.half - 8 && dc < T.half + 170 || Math.abs(RAIL.cross.t - T.t) < T.half + 6;
    if (shut && LC.shut < 0.5 && Math.hypot(f.x - RAIL.cross.x, f.z - RAIL.cross.z) < 300) blip(1200, .08, 'square');
    LC.shut = clamp(LC.shut + (shut ? 0.6 : -0.5) * dt, 0, 1);
    for (const b of LC.booms) b.rotation.z = (1 - LC.shut) * 1.45;
    const on = LC.shut > 0.02 && (game.time * 2.5 | 0) % 2; LC.lights.forEach((l, k) => l.material.color.setHex(LC.shut > 0.02 && ((k >> 1) % 2 ? on : !on) ? 0xff2020 : 0x401010));
    if (T.v > 8 && dc > 0 && dc < 260 && T.horn <= 0 && Math.hypot(f.x - RAIL.cross.x, f.z - RAIL.cross.z) < 600){ T.horn = 12; blip(392, .6, 'square'); setTimeout(() => blip(330, .8, 'square'), 650); }
    T.horn -= dt;
  }

  /* ================= island activities ================= */
  const glowMat = c => new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const ACTL = [];
  function lPick(geo, mat, col, n, sc){ const out = []; for (let i = 0; i < n; i++){ const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m); const s = new THREE.Sprite(glowMat(col)); s.scale.set(sc, sc, 1); s.position.y = 1.4; g.add(s); g.visible = false; scene.add(g); out.push({ g, m, on: false, x: 0, z: 0 }); } return out; }
  const freeAt = (x, z, r) => { const l = SOL.get(skey(Math.floor(x / SC), Math.floor(z / SC))); if (l) for (const o of l){ if (o.c === 1 && Math.hypot(x - o.x, z - o.z) < o.r + r) return false; if (o.c === 2){ const dx = o.bx - o.ax, dz = o.bz - o.az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - o.ax) * dx + (z - o.az) * dz) / l2, 0, 1); if (Math.hypot(x - o.ax - dx * t, z - o.az - dz * t) < o.t + r) return false; } if (o.c === 0 && x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return false; } return onLand(x, z); };
  {
    const chestGeo = mergeColored([cg(new THREE.BoxGeometry(1.6, 0.9, 1.1).translate(0, 0.45, 0), 0x8a5a2a), cg(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.9, 0), 0x9a6a32), cg(new THREE.BoxGeometry(1.64, 0.12, 1.14).translate(0, 0.9, 0), 0xf2c14e), cg(new THREE.BoxGeometry(0.25, 0.3, 0.06).translate(0, 0.75, 0.57), 0xf2c14e)]);
    const chests = lPick(chestGeo, vc, 0xffd166, 6, 5);
    const crys = lPick(new THREE.OctahedronGeometry(1, 0).scale(1, 1.9, 1).translate(0, 1.9, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6ad5).multiplyScalar(HDR * 0.6) }), 0xff6ad5, 12, 7);
    const gateGeo = new THREE.TorusGeometry(7, 0.45, 8, 32), gateMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR * 0.7) }), gateNext = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(HDR * 0.8) });
    const gates = []; for (let i = 0; i < 10; i++){ const m = new THREE.Mesh(gateGeo, gateMat); m.visible = false; scene.add(m); gates.push(m); }
    const placeOn = (I, n, rmin, rmax, minGap, pad, extra) => { const out = []; for (let t = 0; out.length < n && t < 3000; t++){ const a = Math.random() * 6.283, d = rmin + Math.random() * (rmax - rmin), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
      if (!freeAt(x, z, pad) || avoidIsle(I, x, z, 0) && !(Math.abs(Math.hypot(x - I.x, z - I.z) - 307) < 8) || out.some(p => Math.hypot(p[0] - x, p[1] - z) < minGap) || (extra && extra(x, z))) continue; out.push([x, z]); } return out; };
    ACTL.push({ I: FORT, name: 'Treasure Hunt', color: 0xffd166, desc: 'Find 6 treasure chests hidden on Fort Isle', limit: 150, reward: 9000, at: [FORT.x + 26, FORT.z - 328],
      setup(m){ const F = FORT.fort, pts = placeOn(FORT, 4, 140, FORT.r - 25, 80, 3);
        const inner = []; for (let t = 0; inner.length < 2 && t < 500; t++){ const a = Math.random() * 6.283, d = 15 + Math.random() * 55, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d; if (freeAt(x, z, 3)) inner.push([x, z]); }
        m.picks = pts.slice(0, 4).concat(inner).map(([x, z], i) => { const P = chests[i]; P.on = true; P.x = x; P.z = z; P.g.position.set(x, 0, z); P.g.rotation.y = Math.random() * 6; P.g.visible = true; return P; }); },
      upd(m, dt){ const f = focus(); for (const P of m.picks) if (P.on && Math.hypot(f.x - P.x, f.z - P.z) < 5){ P.on = false; P.g.visible = false; m.count++; blip(700 + m.count * 90, .15, 'triangle'); emitSparks(P.x, 1.2, P.z, 14); addStyle && addStyle('TREASURE!', 150); }
        const left = m.picks.filter(P => P.on); if (!left.length) return true; const d = Math.min(...left.map(P => Math.hypot(f.x - P.x, f.z - P.z)));
        return `Chests: ${m.count} / ${m.picks.length} · ${d < 40 ? 'hot! very close' : d < 120 ? 'warm' : 'cold'} · ${Math.round(d)} m`; } });
    ACTL.push({ I: CRYS, name: 'Crystal Smash', color: 0xff6ad5, desc: 'Smash 12 glowing crystals in 90 seconds', limit: 90, reward: 9000, at: [CRYS.x + 120, CRYS.z + 360],
      setup(m){ m.picks = placeOn(CRYS, 12, 40, CRYS.r - 25, 45, 3).map(([x, z], i) => { const P = crys[i]; P.on = true; P.x = x; P.z = z; P.g.position.set(x, 0, z); P.g.visible = true; return P; }); },
      upd(m, dt){ const f = focus(); for (const P of m.picks){ if (!P.on) continue; P.m.rotation.y += dt * 1.5; if (!game.onFoot && Math.hypot(f.x - P.x, f.z - P.z) < 4.5){ P.on = false; P.g.visible = false; m.count++; blip(500 + m.count * 70, .12, 'square'); emitSparks(P.x, 2, P.z, 24); game.shake = Math.max(game.shake, 0.25); } }
        if (m.count >= m.picks.length) return true; return `Crystals smashed: ${m.count} / ${m.picks.length}` + (game.onFoot ? ' · get in a car to smash them' : ''); } });
    ACTL.push({ I: WIND, name: 'Wind Run', color: 0x5ef2ff, desc: 'Race through 10 gates round the windmills', limit: 95, reward: 8000, at: [WIND.x + 60, WIND.z + 375],
      setup(m){ const pts = []; const a0 = Math.atan2(m.lact.at[1] - WIND.z, m.lact.at[0] - WIND.x);
        for (let k = 1; k <= 10; k++){ let best = null; for (let t = 0; t < 60 && !best; t++){ const a = a0 + k / 10.5 * Math.PI * 2 + (Math.random() - 0.5) * 0.25 * (t > 10 ? 2 : 1), r = (k % 2 ? 230 : 370) + (Math.random() - 0.5) * 60 * (t > 10 ? 2 : 1), x = WIND.x + Math.cos(a) * r, z = WIND.z + Math.sin(a) * r; if (freeAt(x, z, 7) && !avoidIsle(WIND, x, z, -6)) best = [x, z]; } pts.push(best || [WIND.x + Math.cos(a0 + k) * 250, WIND.z + Math.sin(a0 + k) * 250]); }
        m.gates = pts; m.gi = 0; pts.forEach(([x, z], i) => { const n = pts[Math.min(9, i + 1)], p = i ? pts[i - 1] : m.lact.at, a = Math.atan2(n[0] - p[0], n[1] - p[1]); gates[i].position.set(x, 6.5, z); gates[i].rotation.set(0, a, 0); gates[i].visible = true; gates[i].material = i ? gateMat : gateNext; }); setObjective({ x: pts[0][0], z: pts[0][1] }, 0x5ef2ff); },
      upd(m){ const f = focus(), G = m.gates[m.gi], d = Math.hypot(f.x - G[0], f.z - G[1]);
        if (!game.onFoot && d < 8.5){ gates[m.gi].visible = false; m.gi++; blip(700 + m.gi * 60, .12, 'triangle'); if (m.gi >= m.gates.length) return true; gates[m.gi].material = gateNext; setObjective({ x: m.gates[m.gi][0], z: m.gates[m.gi][1] }, 0x5ef2ff); }
        return `Gate ${m.gi + 1} / ${m.gates.length} · ${Math.round(d)} m`; } });
    L.cleanupActs = () => { for (const P of chests.concat(crys)){ P.on = false; P.g.visible = false; } for (const g of gates) g.visible = false; };
    for (const A of ACTL){ A.g = { name: A.name, cd: 0, color: A.color, x: A.at[0], z: A.at[1] }; A.beacon = makeBeacon(A.color, A.name.toUpperCase()); A.beacon.position.set(A.at[0], 0, A.at[1]); }
  }
  function lStartAct(A){
    if (game.mission) return;
    game.mission = { g: A.g, type: 'L_act', lact: A, t: 0, count: 0, limit: A.limit, reward: A.reward, title: A.name, upd: (m, dt, sp) => { const f = focus(); if (Math.hypot(f.x - A.I.x, f.z - A.I.z) > A.I.r + 140) return { fail: 'You left ' + A.I.name }; return A.upd(m, dt, sp); } };
    objMarker.visible = false; A.setup(game.mission); setHeat(0);
    banner(A.name.toUpperCase(), A.desc, '#' + new THREE.Color(A.color).getHexString()); blip(660, .15, 'triangle');
    $('missionBox').hidden = false; $('mTitle').textContent = A.name;
  }
  MARK_FINDERS.push((speed, f) => {
    for (const A of ACTL) if (A.beacon.visible && A.g.cd <= 0 && Math.hypot(f.x - A.at[0], f.z - A.at[1]) < 11) return { label: 'Start ' + A.name, go: () => { if (game.player){ game.player.vx = game.player.vz = 0; } lStartAct(A); } };
    if (DHABA.spot && !game.onFoot && Math.hypot(f.x - DHABA.spot.x, f.z - DHABA.spot.z) < 16) return { label: 'Tea break · ' + fmtR(10), go: () => {
      if (!game.infMoney && game.cash < 10){ banner('', 'Tea costs ' + fmtR(10)); return; }
      addCash(-10); game.player.vx = game.player.vz = 0; if (game.player.dmg && typeof repairCar === 'function') repairCar(game.player);
      banner('CHAI TIME!', 'Hot sweet tea. You and the car feel brand new', 'var(--gold)'); blip(520, .15, 'triangle'); setTimeout(() => blip(780, .2, 'triangle'), 160); } };
    return null;
  });

  /* ================= names, places for missions, the maps ================= */
  const LAREAS = [
    { name: 'Pudur', sub: 'A quiet village · the road goes over the expressway', x: S1.x[40], z: S1.z[40], r: 150 },
    { name: 'Kattur', sub: 'Village among the paddy fields', x: -1670, z: 2120, r: 150 },
    { name: 'Malaipatti', sub: 'Village with a painted temple', x: -560, z: 2180, r: 160 },
    { name: 'Malaipatti Temple', sub: 'Drive through the gopuram gate!', x: TEMPLE.x, z: TEMPLE.z, r: 55 },
    { name: 'Paddy Fields', sub: 'Green rice fields · muddy, go slow', x: -1700, z: 1880, r: 300 },
    { name: 'Sugarcane Farms', sub: 'Tall cane: drive right through it', x: -470, z: 1950, r: 260 },
    { name: 'Lotus Lake', sub: 'Shallow water · splash across', x: LAKE.x, z: LAKE.z, r: 210 },
    { name: 'Coconut Coast', sub: 'Palms and sea views', x: -1300, z: 2920, r: 420 },
    { name: 'Pudur Toll Plaza', sub: 'Toll ' + fmtR(20), x: TOLL.x, z: TOLL.z, r: 70 },
    { name: 'Anna Tea Stall', sub: 'Stop and press F for a tea break', x: DHABA.cx, z: DHABA.cz, r: 70 },
    { name: 'Speed Straight', sub: 'Go flat out to the speed trap!', x: -1450, z: 1580, r: 60 },
    { name: 'Pudur Road Station', sub: 'Trains to Kadalur', x: RAIL.ax + RAIL.ux * 45, z: RAIL.az + RAIL.uz * 45, r: 70 },
    { name: 'Kadalur Station', sub: 'Trains to Pudur Road', x: RAIL.bx - RAIL.ux * 45, z: RAIL.bz - RAIL.uz * 45, r: 70 },
    { name: 'Fort Isle', sub: 'Old sea fort · Treasure Hunt · airstrip', x: FORT.x, z: FORT.z, r: FORT.r + 60 },
    { name: 'Crystal Isle', sub: 'Glowing crystals · Crystal Smash · airstrip', x: CRYS.x, z: CRYS.z, r: CRYS.r + 60 },
    { name: 'Windmill Isle', sub: 'Turbines and flowers · Wind Run · airstrip', x: WIND.x, z: WIND.z, r: WIND.r + 60 },
  ];
  for (const A of LAREAS) AREAS.push({ name: A.name, x: A.x, z: A.z, r: A.r });
  L.areas = LAREAS;
  function lAreaAt(x, z){ let best = null; for (const A of LAREAS) if (Math.hypot(x - A.x, z - A.z) < A.r && (!best || A.r < best.r)) best = A; return best; }
  L.areaAt = lAreaAt;
  // road spots for missions and events: both carriageways of the expressway, the country roads, the island ring roads
  for (let s = 150; s < HWY.len - 150; s += 150) for (const dir of [1, -1]){ const P = yAt(HWY, s), l = dir * LANES[1], x = P.x + P.tz * l, z = P.z - P.tx * l, A = lAreaAt(x, z);
    EXTRA_SPOTS.push({ x, z, h: Math.atan2(P.tx, P.tz) + (dir < 0 ? Math.PI : 0), area: A && A.r < 100 ? A.name : 'South Expressway' }); }
  for (const R of [S1, S2]) for (let s = 40; s < R.len - 40; s += 70){ const P = yAt(R, s), x = P.x + P.tz * 2.2, z = P.z - P.tx * 2.2, A = lAreaAt(x, z); EXTRA_SPOTS.push({ x, z, h: Math.atan2(P.tx, P.tz), area: A ? A.name : R.name }); }
  for (const I of NEW_ISLES) for (let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2, x = I.x + Math.cos(a) * 304, z = I.z + Math.sin(a) * 304; EXTRA_SPOTS.push({ x, z, h: Math.atan2(-Math.sin(a), Math.cos(a)), area: I.name }); }
  L.spots = EXTRA_SPOTS;

  // map shapes, in world metres
  const MP = {};
  {
    const path = (R, step) => { const p = new Path2D(); for (let i = 0; i < R.n; i += step) p.lineTo(R.x[i], R.z[i]); p.lineTo(R.x[R.n - 1], R.z[R.n - 1]); return p; };
    MP.hw = path(HWY, 3); MP.side = new Path2D(); for (const R of [S1, S2, S3]) MP.side.addPath(path(R, 3));
    MP.river = path({ n: RIVER.n, x: RIVER.x, z: RIVER.z }, 2);
    MP.lake = new Path2D(); for (let k = 0; k <= 64; k++){ const a = k / 64 * Math.PI * 2, r = lakeR(a); MP.lake.lineTo(LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r); }
    MP.rail = new Path2D(); MP.rail.moveTo(RAIL.ax, RAIL.az); MP.rail.lineTo(RAIL.bx, RAIL.bz);
    MP.paddy = new Path2D(); MP.cane = new Path2D(); for (const P of PLOTS) (P.kind === 'paddy' ? MP.paddy : MP.cane).rect(P.x0, P.z0, P.x1 - P.x0, P.z1 - P.z0);
    MP.houses = new Path2D(); for (const h of HOUSES) MP.houses.rect(h[0] - 4, h[2] - 4, 8, 8);
    MP.temple = new Path2D(); MP.temple.rect(TEMPLE.x - 32, TEMPLE.z - 30, 64, 60);
    MP.fort = new Path2D(); for (let k = 0; k <= 16; k++){ const a = k / 16 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 112 : 84; MP.fort.lineTo(FORT.fort.x + Math.cos(a) * r, FORT.fort.z + Math.sin(a) * r); }
    MP.fields = new Path2D(); for (const [cx, cz] of WIND.fields) MP.fields.rect(cx - 36, cz - 36, 72, 72);
  }
  const near = (f, pad) => f.x > RG.x0 - pad && f.x < RG.x1 + pad && f.z > RG.z0 - pad && f.z < RG.z1 + pad;
  MAP_DRAWERS.push({
    mini(mm, s, f){
      const pad = 700;
      if (near(f, pad)){
        mm.fillStyle = '#7fb24a'; mm.fill(MP.paddy); mm.fillStyle = '#b0b04a'; mm.fill(MP.cane);
        mm.strokeStyle = '#3f8fbf'; mm.lineWidth = 18; mm.lineJoin = 'round'; mm.stroke(MP.river); mm.fillStyle = '#3f8fbf'; mm.fill(MP.lake);
        mm.fillStyle = '#c8906a'; mm.fill(MP.houses); mm.fillStyle = '#e8a040'; mm.fill(MP.temple);
        mm.strokeStyle = '#6a5040'; mm.lineWidth = 5; mm.stroke(MP.rail);
        mm.strokeStyle = '#d8d0c0'; mm.lineWidth = 10; mm.stroke(MP.side);
        mm.strokeStyle = '#f2eee6'; mm.lineWidth = 31; mm.stroke(MP.hw); mm.strokeStyle = '#c8c2b8'; mm.lineWidth = 2; mm.stroke(MP.hw);
        const dt = (x, z, r, c) => { mm.fillStyle = c; mm.beginPath(); mm.arc(x, z, r / s, 0, Math.PI * 2); mm.fill(); };
        dt(TOLL.x, TOLL.z, 7, '#5ef2ff'); dt(DHABA.cx, DHABA.cz, 8, '#ffd166'); dt(TRAP.x, TRAP.z, 7, '#ff4fa3');
        mm.fillStyle = '#2a5ab0'; mm.save(); mm.translate(TRAIN.mesh.position.x, TRAIN.mesh.position.z); mm.rotate(-Math.atan2(RAIL.ux, RAIL.uz)); mm.fillRect(-2.5, -46, 5, 92); mm.restore();
        if (HT.on) for (const c of HT.cars) dt(c.x, c.z, 3.2, '#9a8ab0');
      }
      if (Math.hypot(f.x - FORT.x, f.z - FORT.z) < FORT.r + 900){ mm.fillStyle = '#9a8a70'; mm.fill(MP.fort); }
      if (Math.hypot(f.x - WIND.x, f.z - WIND.z) < WIND.r + 900){ mm.fillStyle = '#e8a0b8'; mm.fill(MP.fields); }
      if (game.mode === 'free' && !game.mission) for (const A of ACTL) if (Math.hypot(f.x - A.at[0], f.z - A.at[1]) < 1500){ mm.fillStyle = '#' + new THREE.Color(A.color).getHexString(); mm.beginPath(); mm.arc(A.at[0], A.at[1], 9 / s, 0, Math.PI * 2); mm.fill(); }
    },
    land(g, X, Z, k, T){
      T.world(() => {
        g.fillStyle = '#6f9a48'; g.fill(MP.paddy); g.fillStyle = '#a8a848'; g.fill(MP.cane); if (k > 0.1){ g.strokeStyle = 'rgba(40,60,30,.5)'; g.lineWidth = 1 / k; g.stroke(MP.paddy); g.stroke(MP.cane); }
        g.strokeStyle = 'rgba(216,196,147,.6)'; g.lineWidth = 44; g.stroke(MP.river); g.lineWidth = 26; g.stroke(MP.lake); g.strokeStyle = '#3f8fbf'; g.lineWidth = 28; g.stroke(MP.river); g.fillStyle = '#3f8fbf'; g.fill(MP.lake);
        g.fillStyle = '#c8906a'; g.fill(MP.houses); g.fillStyle = '#e8a040'; g.fill(MP.temple); g.fillStyle = '#9a8a70'; g.fill(MP.fort); g.fillStyle = '#e8a0b8'; g.fill(MP.fields);
      });
      T.road(MP.rail, 4, 1.4, '#5c4436', { z: 0, edge: '', dash: [5, 3] }); T.road(MP.side, 10, 1, '#d8d0c0', { z: 0 }); T.road(MP.hw, 31, 2.8, '#f2b640', { z: 4, edge: 'rgba(40,20,10,.75)' });
    },
    places(add){
      const n = S1.x[40], ar = (id, name, x, z, imp, o) => add(Object.assign({ id: 'a-' + id, name, x, z, imp, col: '#ffe3a0', size: 14, k0: 0.1 }, o));
      ar('pudur', 'Pudur', n - 60, S1.z[40], 50); ar('kattur', 'Kattur', -1700, 2120, 51); ar('malaip', 'Malaipatti', -560, 2110, 52); ar('lotus', 'Lotus Lake', LAKE.x, LAKE.z, 49, { col: '#c9ecff' }); ar('sexp', 'South Expressway', -1500, 1580, 66, { col: '#ffd27a', k0: 0.075, r: 40 });
      add({ id: 'dhaba', kind: 'shop', ic: 'cup', col: '#ffd166', x: DHABA.x, z: DHABA.z, name: 'Anna Tea Stall', what: 'Tea and snacks by the expressway', imp: 32, lk: 0.3 });
      if (game.mode !== 'free' || game.mission) return;
      add({ id: 'trap', kind: 'fun', ic: 'speed', col: '#ff4fa3', x: TRAP.x, z: TRAP.z, name: 'Speed trap', what: 'Race past it as fast as you can', imp: 31, k0: 0.1, lk: 0.35 });
      for (const A of ACTL) add({ id: 'act-' + A.name, kind: 'fun', ic: 'star', col: '#' + new THREE.Color(A.color).getHexString(), x: A.at[0], z: A.at[1], name: A.name, what: A.desc, imp: 56, lk: 0.09 });
    },
  });

  /* ================= every frame ================= */
  const LS = { area: null, areaT: 0, seen: {}, lastS: null, tollCd: 0, trapCd: 0, vis: 0 };
  function trapPass(kmh){
    const sv = game.save && (game.save.lTrap || (game.save.lTrap = { best: 0, got: [] }));
    const best = sv ? sv.best : TRAP.best, nb = kmh > best;
    if (sv && nb){ sv.best = kmh; } TRAP.best = Math.max(TRAP.best, kmh);
    ST.lTopKmh = Math.max(ST.lTopKmh || 0, kmh);
    let prize = 0, tierHit = 0; if (sv) for (const [t, c] of [[150, 1000], [200, 2500], [250, 5000], [300, 10000]]) if (kmh >= t && !sv.got.includes(t)){ sv.got.push(t); prize += c; tierHit = t; }
    if (prize) addCash(prize); if (sv) persist();
    TRAP.draw(kmh + ' KM/H', 'Best: ' + TRAP.best + ' km/h');
    banner('SPEED TRAP · ' + kmh + ' KM/H', prize ? `Over ${tierHit} km/h! +${fmtR(prize)}` : nb ? 'New best!' : 'Best: ' + TRAP.best + ' km/h', nb ? 'var(--gold)' : 'var(--cyan)');
    blip(nb ? 1320 : 880, .15, 'triangle'); gameEvent('speedtrap', { kmh });
  }
  // how far a piece reaches from its middle. Rain and fog hide what is far away, but never a long piece of road whose near end is under you
  const RB = new THREE.Box3(); function reach(C){ RB.setFromObject(C.o); return RB.isEmpty() ? 0 : Math.hypot(Math.max(Math.abs(RB.min.x - C.x), Math.abs(RB.max.x - C.x)), Math.max(Math.abs(RB.min.z - C.z), Math.abs(RB.max.z - C.z))); }
  onHook('frame', (realDt, dt) => {
    const cam = camera.position;
    // far scenery and props are hidden; the ground and the big roads stay much longer
    if ((LS.vis -= realDt) <= 0){ LS.vis = 0.2; const ff = fog.far + 250; for (const C of L.chunks){ const d = Math.hypot(C.x - cam.x, C.z - cam.z); C.o.visible = d < Math.min(C.far, ff + (C.r === undefined ? C.r = reach(C) : C.r)) && d >= (C.near || 0); } }
    if (game.inSpace || game.state === 'menu' && !game.player) return;
    const f = focus(); if (!f) return;
    if (dt > 0){
      TOLL_OPEN(dt, f); trainStep(dt, f);
      if (Math.hypot(cam.x - WIND.x, cam.z - WIND.z) < 3200){ const R = WIND.rotors; R.a += dt * 1.1; R.at.forEach(([x, y, z], k) => { _Q.setFromEuler(_E.set(0, 0, R.a + k * 0.7)); _M.compose(_V.set(x, y, z), _Q, _S.set(1, 1, 1)); R.m.setMatrixAt(k, _M); }); R.m.instanceMatrix.needsUpdate = true; WIND.sails.rotation.z += dt * 0.5; }
      if ((game.mode === 'free' || game.mode === 'fly') && !LG.ahRaceOn()) htStep(dt, f); else if (HT.on){ HT.on = false; for (const c of HT.cars) c.mesh.visible = false; }
    }
    for (const A of ACTL){ A.g.cd -= dt; A.beacon.visible = game.mode === 'free' && !game.mission; if (A.beacon.visible) A.beacon.userData.ring.rotation.z += dt; }
    if (!game.mission || game.mission.type !== 'L_act') L.cleanupActs();
  });
  onHook('play', (dt, speed) => {
    const f = focus(); if (!f || game.inPlane) { LS.lastS = null; return; }
    LS.tollCd -= dt; LS.trapCd -= dt;
    // passing the toll plaza and the speed trap
    const hn = !game.onFoot && near(f, 20) ? hwyNear(f.x, f.z) : null;
    if (hn && Math.abs(hn.lat) < HW && Math.abs(hn.y - (f.y || 0)) < 3){
      if (LS.lastS !== null && Math.abs(LS.lastS - hn.s) < 80){
        if ((LS.lastS - TOLL.s) * (hn.s - TOLL.s) <= 0 && LS.tollCd <= 0 && game.mode === 'free'){ LS.tollCd = 15; const pay = game.infMoney || game.cash >= 20; if (pay) addCash(-20); banner('', pay ? `Toll paid ${fmtR(20)} · have a safe trip!` : 'Toll: pay next time!', 'var(--cyan)'); blip(1500, .06, 'square'); setTimeout(() => blip(1500, .06, 'square'), 120); }
        if ((LS.lastS - TRAP.s) * (hn.s - TRAP.s) <= 0 && LS.trapCd <= 0){ LS.trapCd = 4; trapPass(Math.round(speed * 3.6)); }
      }
      LS.lastS = hn.s;
    } else LS.lastS = null;
    // arriving somewhere new: a banner with its name
    if ((LS.areaT -= dt) > 0) return; LS.areaT = 0.4;
    let A = lAreaAt(f.x, f.z);
    if (hn && Math.abs(hn.lat) < HW + 2 && (!A || A.r > 100)) A = { name: 'South Expressway', sub: 'Six lanes, ' + (HWY.len / 1000).toFixed(1) + ' km · go fast!' };
    const name = A ? A.name : null;
    if (name !== LS.area){ LS.area = name;
      if (A && game.mode === 'free' && !game.mission && (!LS.seen[name] || game.time - LS.seen[name] > 90)){ LS.seen[name] = game.time; banner(name.toUpperCase(), A.sub || '', 'var(--peach)'); } }
  });
  onHook('start', () => { HT.on = false; for (const c of HT.cars) c.mesh.visible = false; LS.lastS = null; LS.area = null; const sv = game.save && game.save.lTrap; TRAP.best = sv ? sv.best : 0; TRAP.draw('SPEED TRAP', 'Best: ' + (TRAP.best ? TRAP.best + ' km/h' : '--')); });

  for (const o of scene.children.slice(L.c0)) o.traverse(q => { if (q.material) for (const m of [].concat(q.material)) m.userData.L = true; });
  Object.assign(L, { yAt, HWY, S1, S2, S3, TOLL, TRAP, DHABA, TRAIN, RAIL, TEMPLE, ACTL, HT, NEW_ISLES, NEW_BRIDGES, LAKE, PLOTS, HOUSES, LC });
  }
  // ===== /L =====
}
