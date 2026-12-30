// @ts-nocheck — converted from src/legacy/560-AD-mukil-hills-toy-train.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, BUILD_TESTS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_BOXES, GROUND_FNS, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, RESET_FNS, SET, ST, SURF_FNS, TP, clamp, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrap } from '@core';

/** boots exactly where src/legacy/560-AD-mukil-hills-toy-train.js used to run (src/modules/index.ts) */
export const slot = '560-AD-mukil-hills-toy-train';

export function init(): void {
  const { hasGround, GFX_HIGH, renderer, scene, fog, camera, hemi, sun, post, makeWaterMat, mountainMat, skyU,
    sunSprite, cloudTex, cloudU, groundAt, fadeParts, makeBeacon, glowTex, paintGeo, mergeColored, SURF, wallBounce,
    syncMesh, persist, parked, focus, hash3, env, noiseBuffer, isTouch, toBus, blip, banner, addCash, setPrompt,
    placePlayer, findEnterable, startMode, mergeGeos, setWaypoint, keyCode, addXP, PX } = LG;
  // ---
  /*@@JS_AD@@*/
  /* ================= group AD: Mukil Malai, a misty hill station up a 21-hairpin ghat road, the Mukil toy train, and riding trains =================
     New land north of the countryside (x -2700..-1075, z -1320..1200): a mountain with a wide plateau on top. The Hairpin Ghat Road leaves
     Pudur Road where it ends, runs up a valley and climbs a steep face in 21 numbered hairpins to Mukil Malai town: a lake with rowing
     boats, Bazaar Street (chocolate and tea shops), a church, red-roofed cottages, pine and eucalyptus woods, tea gardens with pickers on
     the slopes and five viewpoints over a sea of clouds. It is cooler up here: bluer light, mist banks and drizzle. The Mukil toy train
     (a little blue engine pushing blue-and-cream coaches) climbs round the mountain from Malaiyadi at the foot through tunnels and over
     bridges. Any train (the toy train and the country train) can be ridden: press F on a platform. */
  var MKX = null;   // handle for tests
  provide({ get MKX(){ return MKX; } });   // for the tests (__ev)
  {
  const MK = MKX = { roads: [], st: [], vp: [], feats: [] };
  const HQ = GFX_HIGH && !isTouch;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function vn(x, z, sd){ const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash3(i, j, sd), b = hash3(i + 1, j, sd), c = hash3(i, j + 1, sd), d = hash3(i + 1, j + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, z, sd) => vn(x / 260 + 3.1, z / 260 + 7.3, sd) * 0.55 + vn(x / 105 + 1.7, z / 105 + 4.9, sd + 1) * 0.3 + vn(x / 42 + 5.3, z / 42 + 2.1, sd + 2) * 0.15;
  let mrs = 424242; const mr = () => { mrs = (mrs * 16807) % 2147483647; return (mrs - 1) / 2147483646; };   // own seeded random: the hills are the same every time
  const PI = Math.PI;

  /* ---------- the land ---------- */
  const LB = MK.LB = { x0: -2700, x1: -1075, z0: -1320, z1: 1203 }, NOTCH = { x: -2350, z: 320 };
  const inBox = (x, z) => x > LB.x0 && x < LB.x1 && z > LB.z0 && z < LB.z1;
  const inLand = MK.inLand = (x, z) => inBox(x, z) && !(x < NOTCH.x && z > NOTCH.z);
  function edgeD(x, z){
    let d = Math.min(x - LB.x0, LB.x1 - x, z - LB.z0);
    if (z > NOTCH.z) d = Math.min(d, x - NOTCH.x); else if (x < NOTCH.x) d = Math.min(d, NOTCH.z - z); else d = Math.min(d, Math.hypot(x - NOTCH.x, z - NOTCH.z));
    return d;
  }
  const TOP = 262, PC = MK.PC = { x: -1950, z: -350, rx: 420, rz: 560 };
  function rimE(x, z){
    const nx = (x - PC.x) / PC.rx, nz = (z - PC.z) / PC.rz, r = Math.hypot(nx, nz);
    if (r <= 1) return [-(1 - r) * Math.min(PC.rx, PC.rz), 1];
    const c = nx / r, s = nz / r, e = (r - 1) * Math.hypot(PC.rx * c, PC.rz * s);
    return [e, 430 * Math.max(0, c) ** 2 + 300 * Math.max(0, -c) ** 2 + 720 * Math.max(0, s) ** 2 + 390 * Math.max(0, -s) ** 2];
  }
  // the hairpins: 22 legs 120 m long, 30 m apart, joined by tight half-circle bends
  const FACE = MK.FACE = { xe: -1880, xw: -2000, z0: 860, sp: 30, n: 21, y0: 16, gL: 0.075, gT: 0.04 };
  FACE.rise = (FACE.xe - FACE.xw) * FACE.gL + PI * FACE.sp / 2 * FACE.gT;
  const faceLin = z => FACE.y0 + (FACE.z0 - z) / FACE.sp * FACE.rise + (FACE.xe - FACE.xw) * FACE.gL * 0.5;
  // the mountain before anything is built: a plateau with rolling tops, steep wooded sides with ridges and gullies, a valley at the foot
  function hBase(x, z){
    const [e, W] = rimE(x, z);
    let h;
    if (e <= 0){ const k = ss(0, 160, -e); h = TOP + k * (14 * (fbm(x, z, 31) - 0.5) + 20 * clamp(((PC.x - x) / 420 + (PC.z - z) / 560) * 0.5 + 0.1, 0, 1)); }
    else { const t = clamp(e / W, 0, 1); h = TOP * (1 - (0.45 * t + 0.55 * t * t * (3 - 2 * t))); }
    const sl = clamp(h / TOP, 0, 1), mid = 4 * sl * (1 - sl);
    h += (fbm(x, z, 41) - 0.5) * 46 * mid;
    const fw = ss(-2120, -2050, x) * (1 - ss(-1830, -1760, x)) * ss(150, 215, z) * (1 - ss(880, 960, z));
    if (fw > 0) h = lerp(h, faceLin(z), fw * 0.9);
    const vf = 14 * ss(LB.z1, 1010, z) * ss(-2330, -2180, x) * (1 - ss(-1180, -1090, x)) + (fbm(x, z, 51) - 0.5) * 5;
    h = Math.max(h, vf);
    const xr = -1335 + 25 * Math.sin(z / 150), sp = (8 + 0.085 * clamp(1080 - z, 0, 800)) * (1 - ss(50, 150, Math.abs(x - xr))) * (1 - ss(330, 230, z));
    h = Math.max(h, sp + (fbm(x, z, 61) - 0.5) * 8);
    const dO = edgeD(x, z), dS = LB.z1 - z;
    return h * ss(0, 130, dO) * ss(0, 45, dS) - 4 * (1 - ss(0, 60, dO));
  }
  // ravines (the toy train crosses them on bridges) and rocky spurs (it goes through them in tunnels): added along the line later
  const FEATS = MK.feats, CUTS = MK.cuts = [];   // CUTS: the ground falls away in front of each viewpoint
  function hNat(x, z){
    let h = hBase(x, z);
    for (const C of CUTS){ const dx = x - C.x, dz = z - C.z; if (dx * dx + dz * dz > 22500) continue; const al = dx * C.ux + dz * C.uz, lat = Math.abs(dx * C.uz - dz * C.ux);
      const w = (1 - ss(28, 75, lat)) * ss(2, 12, al) * (1 - ss(100, 140, al)); if (w > 0) h = Math.min(h, lerp(h, C.h - 1 - (al - 8) * 1.25, w)); }
    for (const F of FEATS){
      const dx = x - F.x, dz = z - F.z; if (dx * dx + dz * dz > F.r2) continue;
      const a = dx * F.dx + dz * F.dz, l = Math.abs(dx * F.dz - dz * F.dx);   // a: downhill along the feature, l: across it
      const along = ss(-F.up, -F.up * 0.3, a) * (1 - ss(F.down * 0.6, F.down, a));
      if (F.kind === 'gully') h -= F.d * (1 - ss(F.w * 0.25, F.w, l)) * along * (0.6 + 0.4 * ss(-F.up * 0.3, 40, a));
      else h += F.d * (1 - ss(F.w * 0.3, F.w, l)) * along * (1 - 0.5 * ss(0, F.down, a));
    }
    return h;
  }

  /* ---------- roads ---------- */
  const RDS = MK.roads;
  function curvePts(ctrl, step, closed){
    const c = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!closed, 'centripetal'), n = Math.max(2, Math.ceil(c.getLength() / step));
    const P = c.getSpacedPoints(n).map(p => [p.x, p.z]); if (closed) P.pop(); return P;
  }
  function mkRoad(name, pts, o){
    const N = pts.length, R = Object.assign({ name, n: N, x: new Float32Array(N), z: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N), s: new Float32Array(N),
      pin: new Float32Array(N).fill(NaN), railL: new Uint8Array(N), railR: new Uint8Array(N), hp: new Uint8Array(N), closed: !!o.closed }, o);
    let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); R.x[i] = p[0]; R.z[i] = p[1]; R.s[i] = s; if (p[2]) R.hp[i] = p[2]; });
    R.len = s + (R.closed ? Math.hypot(R.x[0] - R.x[N - 1], R.z[0] - R.z[N - 1]) : 0);
    for (let i = 0; i < N; i++){ const a = R.closed ? (i - 1 + N) % N : Math.max(0, i - 1), b = R.closed ? (i + 1) % N : Math.min(N - 1, i + 1), dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1; R.tx[i] = dx / l; R.tz[i] = dz / l; }
    for (let i = 0; i < N; i++){ let h = 0; for (const k of [-1, 0, 1]) h += hNat(R.x[i] - R.tz[i] * k * R.half, R.z[i] + R.tx[i] * k * R.half); R.y[i] = h / 3; }
    R.id = RDS.length; RDS.push(R); return R;
  }
  const ix = (R, i) => R.closed ? (i + R.n) % R.n : clamp(i, 0, R.n - 1);
  function smoothR(R, w, passes){
    const a = new Float32Array(R.n);
    for (let p = 0; p < passes; p++){
      for (let i = 0; i < R.n; i++){ let acc = 0, c = 0; for (let k = -w; k <= w; k++){ const j = R.closed ? ix(R, i + k) : i + k; if (j < 0 || j >= R.n) continue; acc += R.y[j]; c++; } a[i] = acc / c; }
      for (let i = 0; i < R.n; i++) R.y[i] = isNaN(R.pin[i]) ? a[i] : R.pin[i];
    }
  }
  function relaxR(R, g){
    for (let i = 0; i < R.n; i++) if (!isNaN(R.pin[i])) R.y[i] = R.pin[i];
    for (let it = 0; it < 8; it++){
      for (let i = 1; i < R.n + (R.closed ? R.n : 0); i++){ const a = ix(R, i), b = ix(R, i - 1); if (!isNaN(R.pin[a])) continue; const d = g * 2.2; R.y[a] = clamp(R.y[a], R.y[b] - d, R.y[b] + d); }
      for (let i = R.n - 2 + (R.closed ? R.n : 0); i >= 0; i--){ const a = ix(R, i), b = ix(R, i + 1); if (!isNaN(R.pin[a])) continue; const d = g * 2.2; R.y[a] = clamp(R.y[a], R.y[b] - d, R.y[b] + d); }
      if (it < 6) for (let p = 0; p < 3; p++) for (let i = 0; i < R.n; i++){ if (!isNaN(R.pin[i]) || (!R.closed && (i === 0 || i === R.n - 1))) continue; R.y[i] = (R.y[ix(R, i - 1)] + R.y[i] * 2 + R.y[ix(R, i + 1)]) / 4; }
    }
  }
  const nearI = (R, x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < R.n; i++){ const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } } return bi; };
  // a road that starts or ends on another road takes its height there
  function joinEnd(R, atStart, O, len){ const i0 = atStart ? 0 : R.n - 1, j = nearI(O, R.x[i0], R.z[i0]), y = O.y[j]; for (let i = 0; i < R.n; i++) if (atStart ? R.s[i] < len : R.s[i] > R.len - len) R.pin[i] = y; return j; }

  // the ghat road: Pudur Road's north end, up the valley, 21 hairpins, over the rim into town
  const S1 = LG.LX.S1, P0 = [S1.x[0], S1.z[0]], T0 = [-S1.tx[0], -S1.tz[0]];
  const ghatPts = [];
  {
    const add = (x, z, hp) => { const L = ghatPts[ghatPts.length - 1]; if (!L || Math.hypot(L[0] - x, L[1] - z) > 0.5) ghatPts.push([x, z, hp || 0]); };
    for (const p of curvePts([P0, [P0[0] + T0[0] * 20, P0[1] + T0[1] * 20], [-1440, 1120], [-1500, 1045], [-1600, 975], [-1720, 900], [-1810, 866], [FACE.xe, FACE.z0]], 2)) add(p[0], p[1]);
    MK.sLeg0 = ghatPts.length - 1;
    const { xe, xw, z0, sp, n } = FACE, R = sp / 2;
    for (let k = 0; k <= n; k++){
      const z = z0 - sp * k, a = k % 2 === 0 ? xe : xw, b = k % 2 === 0 ? xw : xe;
      for (let t = 0; t <= 1.0001; t += 2 / Math.abs(b - a)) add(lerp(a, b, t), z);
      if (k < n){ const sg = k % 2 === 0 ? 1 : -1;   // west-end bends swing round through the west, east-end bends through the east
        const m = Math.ceil(PI * R / 2); for (let q = 1; q <= m; q++){ const ang = PI / 2 + sg * PI * q / m; add(b + Math.cos(ang) * R, z - R + Math.sin(ang) * R, k + 1); } }
    }
    MK.sTop = ghatPts.length - 1;
    for (const p of curvePts([[FACE.xe, FACE.z0 - FACE.sp * FACE.n], [-1840, 225], [-1812, 185], [-1815, 110], [-1845, 30], [-1850, 8]], 2).slice(1)) add(p[0], p[1]);
  }
  const GHAT = MK.ghat = mkRoad('Hairpin Ghat Road', ghatPts, { half: 4.3, area: 'Hairpin Ghat Road', kind: 'ghat' });
  {
    const R = GHAT, a = MK.sLeg0, b = MK.sTop;
    R.pin[0] = S1.y[0]; R.pin[1] = S1.y[0];
    let y = FACE.y0; for (let i = a; i <= b; i++){ if (i > a) y += (R.s[i] - R.s[i - 1]) * (R.hp[i] ? FACE.gT : FACE.gL); R.pin[i] = y; }
    smoothR(R, 6, 2); relaxR(R, 0.075);
    MK.ghatTopY = R.y[b];
  }
  // viewpoints sit right on the edge: walk out from the town until the ground drops away ahead
  function findRim(x, z, dx, dz, maxD){ const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    for (let d = 0; d < maxD; d += 4){ const px = x + dx * d, pz = z + dz * d; if (hBase(px, pz) - hBase(px + dx * 45, pz + dz * 45) > 24) return [px - dx * 14, pz - dz * 14, dx, dz]; }
    return [x + dx * maxD, z + dz * maxD, dx, dz]; }
  const RIM = MK.rim = { mukil: findRim(-1918, -790, -0.08, -1, 420), sunrise: findRim(-1700, -160, 1, -0.04, 420), pillar: findRim(-2250, -398, -1, 0.02, 400) };

  const circle = (cx, cz, r, n, wob) => { const p = []; for (let k = 0; k < n; k++){ const a = k / n * PI * 2; p.push([cx + Math.cos(a) * r * (1 + (wob || 0) * Math.sin(a * 3 + 0.4)), cz + Math.sin(a) * r * (1 + (wob || 0) * 0.5 * Math.sin(a * 2 + 1.1))]); } return p; };
  const LK = MK.lake = { x: -1900, z: -430 };
  const LOOP = mkRoad('Lake Loop', curvePts(circle(LK.x, LK.z, 182, 24, 0.05), 2, true), { half: 4.0, area: 'Mukil Malai', closed: true, kind: 'town' });
  smoothR(LOOP, 10, 4); relaxR(LOOP, 0.06);
  function townRoad(name, ctrl, half, joins, area, g){
    const R = mkRoad(name, curvePts(ctrl, 2), { half, area: area || 'Mukil Malai', kind: 'town' });
    for (const [atStart, O] of joins) joinEnd(R, atStart, O, 8);
    smoothR(R, 6, 3); relaxR(R, g || 0.08); return R;
  }
  const BAZ = MK.baz = townRoad('Bazaar Street', [[-1850, 8], [-1851, -60], [-1857, -140], [-1878, -212], [LOOP.x[nearI(LOOP, -1900, -250)], LOOP.z[nearI(LOOP, -1900, -250)]]], 4.8, [[true, GHAT], [false, LOOP]]);
  const rimPts = (A, B, r) => { const out = []; for (let k = 1; k <= 2; k++) out.push([lerp(A[0], r[0], k / 3), lerp(A[1], r[1], k / 3)]); out.push([r[0], r[1]]); return out; };
  const SUN = townRoad('Sunrise Ledge Road', [[BAZ.x[nearI(BAZ, -1852, -100)], BAZ.z[nearI(BAZ, -1852, -100)]], [-1790, -118], [-1700, -146], ...rimPts([-1700, -146], null, RIM.sunrise)], 3.8, [[true, BAZ]]);
  const NRD = townRoad('Mukil Point Road', [[LOOP.x[nearI(LOOP, -1900, -615)], LOOP.z[nearI(LOOP, -1900, -615)]], [-1908, -700], [-1918, -790], ...rimPts([-1918, -790], null, RIM.mukil)], 3.8, [[true, LOOP]]);
  const STR = townRoad('Station Road', [[LOOP.x[nearI(LOOP, -2035, -555)], LOOP.z[nearI(LOOP, -2035, -555)]], [-2100, -600], [-2170, -650], [-2228, -688]], 4.2, [[true, LOOP]]);
  const EST = townRoad('Tea Estate Road', [[LOOP.x[nearI(LOOP, -2085, -430)], LOOP.z[nearI(LOOP, -2085, -430)]], [-2140, -400], [-2195, -370], [-2250, -290], [-2268, -190], [-2252, -70], [-2218, 50], [-2192, 168]], 3.8, [[true, LOOP]], 'Mukil Tea Estate', 0.09);
  const PIL = townRoad('Pillar Rocks Road', [[EST.x[nearI(EST, -2195, -370)], EST.z[nearI(EST, -2195, -370)]], [-2250, -396], ...rimPts([-2250, -396], null, RIM.pillar)], 3.6, [[true, EST]]);
  const FOOT = townRoad('Malaiyadi Station Road', [[GHAT.x[nearI(GHAT, -1447, 1100)], GHAT.z[nearI(GHAT, -1447, 1100)]], [-1410, 1096], [-1372, 1090]], 4.0, [[true, GHAT]], 'Malaiyadi');
  // in front of the three rim viewpoints the ground drops away cleanly (no bumps hiding the view)
  for (const R of [SUN, NRD, PIL]){ const i = R.n - 1; CUTS.push({ x: R.x[i] + R.tx[i] * 12, z: R.z[i] + R.tz[i] * 12, ux: R.tx[i], uz: R.tz[i], h: R.y[i] }); }
  for (const R of RDS) for (let i = 0; i < R.n; i++) R.y[i] += 0.004 * R.id;   // a hair apart, so overlapping road ends don't flicker
  // buckets (24 m) so the nearest bit of road is quick to find
  const RC = 24, RH = new Map(), rkey = (ci, cj) => (ci + 2000) * 4096 + (cj + 2000);
  for (const R of RDS) for (let i = 0; i < R.n; i++){ const k = rkey(Math.floor(R.x[i] / RC), Math.floor(R.z[i] / RC)); let l = RH.get(k); if (!l) RH.set(k, l = []); l.push(R.id * 65536 + i); }
  const _bi = [], _bd = [];
  // the road surface a thing at height y stands on (the highest one not above it), or any road here when y is left out
  function roadAt(x, z, y){
    const ci = Math.floor(x / RC), cj = Math.floor(z / RC), nR = RDS.length;
    for (let r = 0; r < nR; r++){ _bi[r] = -1; _bd[r] = 1e9; }
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++){ const l = RH.get(rkey(a, b)); if (!l) continue;
      for (const p of l){ const r = p >> 16, i = p & 65535, R = RDS[r], d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < _bd[r]){ _bd[r] = d; _bi[r] = i; } } }
    let out = null;
    for (let r = 0; r < nR; r++){ const i = _bi[r]; if (i < 0) continue; const R = RDS[r];
      const dx = x - R.x[i], dz = z - R.z[i], along = dx * R.tx[i] + dz * R.tz[i], lat = dx * R.tz[i] - dz * R.tx[i];
      if (Math.abs(lat) > R.half + 0.7 || (!R.closed && ((i === 0 && along < -1) || (i === R.n - 1 && along > 1)))) continue;
      const j = along > 0 ? ix(R, i + 1) : ix(R, i - 1), seg = Math.hypot(R.x[j] - R.x[i], R.z[j] - R.z[i]) || 1, ry = R.y[i] + (R.y[j] - R.y[i]) * Math.min(1, Math.abs(along) / seg);
      if (y !== undefined && ry > y + 1.1) continue;
      if (!out || ry > out.y) out = { R, i, lat, y: ry, s: R.s[i] + along };
    }
    return out;
  }
  MK.roadAt = roadAt;
  function roadDist(x, z){ let bd = 1e9; const ci = Math.floor(x / RC), cj = Math.floor(z / RC); for (let a = ci - 2; a <= ci + 2; a++) for (let b = cj - 2; b <= cj + 2; b++){ const l = RH.get(rkey(a, b)); if (!l) continue; for (const p of l){ const R = RDS[p >> 16], i = p & 65535, d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd) bd = d; } } return Math.sqrt(bd); }
  MK.roadDist = roadDist;

  /* ---------- the toy train line: round the east and north sides at a steady climb (worked out to follow the hillside) ---------- */
  const TRK_CTRL = [[-1340,1120],[-1340,1080],[-1340,1040],[-1340,1000],[-1339,960],[-1333,916],[-1328,877],[-1324,833],[-1324,793],[-1324,753],[-1325,713],[-1325,673],[-1325,633],[-1333,594],[-1337,550],[-1341,511],[-1346,467],[-1351,423],[-1357,380],[-1363,340],[-1375,302],[-1370,259],[-1357,217],[-1345,179],[-1334,136],[-1328,93],[-1325,53],[-1322,9],[-1322,-31],[-1316,-75],[-1315,-115],[-1311,-159],[-1310,-199],[-1304,-242],[-1303,-282],[-1306,-326],[-1311,-366],[-1321,-408],[-1332,-447],[-1349,-488],[-1365,-528],[-1384,-568],[-1398,-606],[-1414,-642],[-1430,-679],[-1451,-718],[-1478,-753],[-1500,-785],[-1527,-815],[-1560,-845],[-1593,-874],[-1625,-898],[-1661,-923],[-1695,-943],[-1734,-963],[-1775,-979],[-1818,-988],[-1862,-993],[-1902,-995],[-1946,-990],[-1985,-981],[-2026,-968],[-2063,-953],[-2098,-933],[-2133,-906],[-2162,-878],[-2192,-846],[-2220,-812],[-2245,-776],[-2256,-755],[-2279,-711],[-2302,-666]];
  const TRK = MK.track = (() => {
    const P = curvePts(TRK_CTRL, 2), N = P.length, T = { n: N, x: new Float32Array(N), z: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N), s: new Float32Array(N), kind: new Uint8Array(N) };   // kind: 0 ground, 1 bridge, 2 tunnel
    let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); T.x[i] = p[0]; T.z[i] = p[1]; T.s[i] = s; });
    T.len = s;
    for (let i = 0; i < N; i++){ const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz) || 1; T.tx[i] = dx / l; T.tz[i] = dz / l; }
    return T;
  })();
  const tIdx = s => { const f = clamp(s, 0, TRK.len); let lo = 0, hi = TRK.n - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (TRK.s[m] <= f) lo = m; else hi = m; } return lo; };
  // stations: Malaiyadi at the foot, Kurinji halfway up (by a waterfall view), Mukil Malai at the top
  const TST = MK.tst = [{ name: 'Malaiyadi', s: 46, side: 1 }, { name: 'Kurinji', s: 0, side: -1 }, { name: 'Mukil Malai', s: TRK.len - 46, side: 1 }];
  TST[1].s = TRK.s[nearI({ n: TRK.n, x: TRK.x, z: TRK.z }, -1311, -362)];
  {
    // the climb: flat through each station, an even grade in between
    const T = TRK, y0 = (hBase(-1340, 1120) + hBase(-1340, 1000)) / 2 + 0.4, yTop = hBase(-2280, -711) - 0.5;
    const flat = 52, sA = TST[0].s + flat, sB = TST[1].s - flat, sC = TST[1].s + flat, sD = TST[2].s - flat;
    const climb = (sB - sA) + (sD - sC), g = (yTop - y0) / climb; T.grade = g;
    const yMid = y0 + (sB - sA) * g;
    for (let i = 0; i < T.n; i++){ const s = T.s[i]; T.y[i] = s < sA ? y0 : s < sB ? y0 + (s - sA) * g : s < sC ? yMid : s < sD ? yMid + (s - sC) * g : yTop; }
    // soften the grade changes
    const a = new Float32Array(T.n); for (let p = 0; p < 3; p++){ for (let i = 0; i < T.n; i++){ let acc = 0, c = 0; for (let k = -8; k <= 8; k++){ const j = i + k; if (j < 0 || j >= T.n) continue; acc += T.y[j]; c++; } a[i] = acc / c; } T.y.set(a); }
    for (const S of TST){ const i = tIdx(S.s); S.i = i; S.x = T.x[i]; S.z = T.z[i]; S.y = T.y[i]; S.tx = T.tx[i]; S.tz = T.tz[i]; }
  }
  const tAt = s => { const T = TRK, lo = tIdx(s), hi = Math.min(T.n - 1, lo + 1), k = clamp((s - T.s[lo]) / ((T.s[hi] - T.s[lo]) || 1), 0, 1);
    return { x: lerp(T.x[lo], T.x[hi], k), y: lerp(T.y[lo], T.y[hi], k), z: lerp(T.z[lo], T.z[hi], k), tx: lerp(T.tx[lo], T.tx[hi], k), tz: lerp(T.tz[lo], T.tz[hi], k), i: lo }; };
  MK.tAt = tAt;
  // ravines and spurs along the line, so it has bridges and tunnels: [s, kind, depth/height, width]
  for (const [s, kind, d, w] of [[420, 'gully', 22, 38], [880, 'spur', 26, 46], [1240, 'gully', 26, 40], [1700, 'spur', 30, 52], [2060, 'gully', 30, 44], [2330, 'spur', 28, 48]]){
    const p = tAt(s), e = 3, gx = hBase(p.x + e, p.z) - hBase(p.x - e, p.z), gz = hBase(p.x, p.z + e) - hBase(p.x, p.z - e), gl = Math.hypot(gx, gz) || 1;
    // across the line, pointing down the hill
    let nx = p.tz, nz = -p.tx; if (nx * gx + nz * gz > 0){ nx = -nx; nz = -nz; }
    const F = { kind, s, x: p.x, z: p.z, dx: nx, dz: nz, d, w, up: kind === 'gully' ? 150 : 110, down: 260 }; F.r2 = (Math.max(F.up, F.down) + w) ** 2; FEATS.push(F);
  }
  for (let i = 0; i < TRK.n; i++){ const n = hNat(TRK.x[i], TRK.z[i]), y = TRK.y[i]; TRK.kind[i] = n > y + 7.5 ? 2 : n < y - 5.5 ? 1 : 0; }
  // tidy: no tiny bridges or tunnels, and none in the stations
  {
    const K = TRK.kind, N = TRK.n;
    for (const S of TST) for (let i = 0; i < N; i++) if (Math.abs(TRK.s[i] - S.s) < 50) K[i] = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N;){ let j = i; while (j < N && K[j] === K[i]) j++; if (K[i] && (j - i) * 2 < 24) for (let k = i; k < j; k++) K[k] = 0; else if (!K[i] && (j - i) * 2 < 16 && i > 0 && j < N && K[i - 1] === K[j]) for (let k = i; k < j; k++) K[k] = K[j]; i = j; }
  }
  MK.runs = (() => { const out = []; for (let i = 0; i < TRK.n;){ let j = i; while (j < TRK.n && TRK.kind[j] === TRK.kind[i]) j++; out.push({ kind: TRK.kind[i], a: i, b: j - 1 }); i = j; } return out; })();
  const trkNear = (x, z) => { let bd = 1e9, bi = -1; for (let i = 0; i < TRK.n; i += 3){ const d = (TRK.x[i] - x) ** 2 + (TRK.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } } return { i: bi, d: Math.sqrt(bd) }; };
  // a coarse lookup (40 m) for "how far is the line" questions while building
  const TCB = new Map(); for (let i = 0; i < TRK.n; i += 2){ const k = Math.floor(TRK.x[i] / 40) + ',' + Math.floor(TRK.z[i] / 40); let l = TCB.get(k); if (!l) TCB.set(k, l = []); l.push(i); }
  function trkDist(x, z){ let bd = 1e9; const ci = Math.floor(x / 40), cj = Math.floor(z / 40); for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++){ const l = TCB.get(a + ',' + b); if (l) for (const i of l){ const d = (TRK.x[i] - x) ** 2 + (TRK.z[i] - z) ** 2; if (d < bd) bd = d; } } return Math.sqrt(bd); }
  MK.trkDist = trkDist;
  MK.hNat = hNat;

  // solid things (houses, walls, tree trunks, rails) in a 32 m grid: boxes turned any way, circles, and wall segments
  const SC = 32, SOL = new Map(), skey = (ci, cj) => (ci + 4000) * 8192 + (cj + 4000);
  function addSolid(o, x0, z0, x1, z1){ for (let a = Math.floor((x0 - 3) / SC); a <= Math.floor((x1 + 3) / SC); a++) for (let b = Math.floor((z0 - 3) / SC); b <= Math.floor((z1 + 3) / SC); b++){ const k = skey(a, b); let l = SOL.get(k); if (!l) SOL.set(k, l = []); l.push(o); } }
  // an oriented box: centre, half sizes along its own right (hx) and forward (hz), turned ry; y0 its base, h its height
  const solidOBox = (cx, cz, ry, hx, hz, y0, h, bld) => { const r = Math.hypot(hx, hz); addSolid({ t: 0, cx, cz, c: Math.cos(ry), s: Math.sin(ry), hx, hz, y0, h, bld }, cx - r, cz - r, cx + r, cz + r); };
  const solidCirc = (x, z, r, y0, h) => addSolid({ t: 1, x, z, r, y0, h }, x - r, z - r, x + r, z + r);
  MK.solidOBox = solidOBox; MK.solidCirc = solidCirc;
  const MOVERS = MK.movers = [];   // moving things that push cars about (the toy train)
  /* ---------- flat places: stations, viewpoints, the town square, the tea factory, the church ---------- */
  const PADS = MK.pads = [], PLATS = MK.plats = [];   // PLATS: raised platforms you can walk onto { cx, cz, ux, uz, hu, hv, y }
  const pad = (cx, cz, ux, uz, hu, hv, y, kind) => { const P = { cx, cz, ux, uz, hu, hv, y, kind }; PADS.push(P); return P; };
  for (const S of TST){ const lx = S.tz * S.side, lz = -S.tx * S.side, w = S.name === 'Kurinji' ? 9 : 13; S.lx = lx; S.lz = lz; S.pad = pad(S.x + lx * w, S.z + lz * w, S.tx, S.tz, 50, w, S.y + 0.02, 'station'); }
  const endOf = (R, k) => { const i = R.n - 1; return { x: R.x[i] + R.tx[i] * k, z: R.z[i] + R.tz[i] * k, y: R.y[i], tx: R.tx[i], tz: R.tz[i] }; };
  const VPS = MK.vp;
  {
    const gi = nearI(GHAT, -1826, 222), lx = GHAT.tz[gi], lz = -GHAT.tx[gi], sg = (lx * 1 + lz * 1) > 0 ? 1 : -1;   // the lay-by on the south-east side of the bend
    const v = (id, name, sub, x, z, y, lookX, lookZ) => VPS.push({ id, name, sub, x, z, y, lookX, lookZ });
    v('hairpin', 'Hairpin View', 'Look down on all 21 bends', GHAT.x[gi] + lx * sg * 13, GHAT.z[gi] + lz * sg * 13, GHAT.y[gi], -1950, 520);
    let e = endOf(SUN, 11); v('sunrise', 'Sunrise Ledge', 'Chennai far away in the east', e.x, e.z, e.y, -1000, -150);
    e = endOf(NRD, 11); v('mukil', 'Mukil Point', 'A sea of clouds below you', e.x, e.z, e.y, -1940, -1500);
    e = endOf(PIL, 11); v('pillar', 'Pillar Rocks', 'Three giant stone pillars', e.x, e.z, e.y, -2560, -420);
    e = endOf(EST, 11); v('teaview', 'Tea Valley View', 'Green tea slopes all around', e.x, e.z, e.y, -2300, 420);
    for (const V of VPS){ const dx = V.lookX - V.x, dz = V.lookZ - V.z, l = Math.hypot(dx, dz); V.ux = dx / l; V.uz = dz / l; pad(V.x, V.z, V.ux, V.uz, 13, 13, V.y + 0.02, 'view'); }
  }
  const SQ = MK.square = { x: -1850, z: 8 }; SQ.y = BAZ.y[0]; pad(SQ.x, SQ.z, 0, 1, 17, 17, SQ.y - 0.01, 'square');
  const FAC = MK.factory = { x: -2296, z: -195 }; { const i = nearI(EST, FAC.x, FAC.z); FAC.y = EST.y[i]; FAC.ri = i; pad(FAC.x, FAC.z, 0, 1, 26, 30, FAC.y + 0.02, 'factory'); }
  const CHURCH = MK.church = { x: -1712, z: -560 }; { const i = nearI(LOOP, CHURCH.x, CHURCH.z); CHURCH.y = LOOP.y[i] + 0.4; pad(CHURCH.x, CHURCH.z, 0, 1, 22, 26, CHURCH.y, 'church'); }
  const padAt = (x, z) => { for (const P of PADS){ const dx = x - P.cx, dz = z - P.cz; if (Math.abs(dx) > P.hu + P.hv + 2 || Math.abs(dz) > P.hu + P.hv + 2) continue; if (Math.abs(dx * P.ux + dz * P.uz) < P.hu && Math.abs(dx * -P.uz + dz * P.ux) < P.hv) return P; } return null; };
  MK.padAt = padAt;

  /* ---------- the lake ---------- */
  const lakeR = a => 112 + 10 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 5 + 2);
  const lakeD = (x, z) => Math.hypot(x - LK.x, z - LK.z) - lakeR(Math.atan2(z - LK.z, x - LK.x));
  { let lo = 1e9; for (let k = 0; k < 48; k++){ const a = k / 48 * PI * 2, r = lakeR(a) + 24; lo = Math.min(lo, hNat(LK.x + Math.cos(a) * r, LK.z + Math.sin(a) * r)); } LK.y = lo - 2.2; }
  MK.lakeD = lakeD;

  /* ---------- tea gardens: terraced estates on the slopes ---------- */
  const TEA = MK.tea = [{ x: -2490, z: -260, rx: 165, rz: 400 }, { x: -2205, z: 400, rx: 140, rz: 250 }, { x: -1655, z: 470, rx: 195, rz: 230 }, { x: -2185, z: -120, rx: 70, rz: 110 }];
  const teaK = (x, z) => { let k = 0; for (const T of TEA){ const d = Math.hypot((x - T.x) / T.rx, (z - T.z) / T.rz) + (vn(x / 60, z / 60, 71) - 0.5) * 0.25; if (d < 1) k = Math.max(k, 1 - ss(0.82, 1, d)); } return k; };
  // where the woods are thick (used for tree placement and the darker forest floor)
  const woodK = (x, z) => { const n = fbm(x * 1.4, z * 1.4, 81), town = 1 - ss(200, 420, Math.hypot(x - LK.x, z - LK.z) - 0) * 1; return clamp((n - 0.36) * 3.2, 0, 1) * (1 - 0.75 * town); };

  /* ---------- the height grid (6 m squares): the mountain, carved for roads and the line, flattened for pads, dug for the lake ---------- */
  const GS = 6, GX0 = LB.x0, GZ0 = LB.z0, NX = Math.ceil((LB.x1 - LB.x0) / GS) + 1, NZ = Math.ceil((LB.z1 - LB.z0) / GS) + 1;
  const GH = new Float32Array(NX * NZ), GK = new Uint8Array(NX * NZ);   // GK: 0 natural, 1 road verge, 2 tea, 3 lake, 4 paving, 5 ballast, 6 cut bank
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) GH[j * NX + i] = hNat(GX0 + i * GS, GZ0 + j * GS);
  const GN = GH.slice();   // before carving
  {
    const W = new Float32Array(NX * NZ), Y = new Float32Array(NX * NZ);
    const carve = (list, flat, skirt, kind) => {
      W.fill(0);
      for (const [R, step, ok] of list) for (let k = 0; k < R.n; k += step){
        if (ok && !ok(k)) continue;
        const fl = (R.half || 2.4) + flat, rad = fl + skirt, i0 = Math.max(0, Math.floor((R.x[k] - rad - GX0) / GS)), i1 = Math.min(NX - 1, Math.ceil((R.x[k] + rad - GX0) / GS)), j0 = Math.max(0, Math.floor((R.z[k] - rad - GZ0) / GS)), j1 = Math.min(NZ - 1, Math.ceil((R.z[k] + rad - GZ0) / GS));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
          const d = Math.hypot(GX0 + i * GS - R.x[k], GZ0 + j * GS - R.z[k]), w = 1 - ss(fl, rad, d), v = j * NX + i;
          if (w > W[v]){ W[v] = w; Y[v] = R.y[k] - (kind === 5 ? 0.45 : 0.3); if (d < fl + 1.5) GK[v] = kind; }
        }
      }
      for (let v = 0; v < NX * NZ; v++) if (W[v] > 0){ if (W[v] < 1 && Math.abs(GH[v] - Y[v]) > 3 && GK[v] === 0) GK[v] = 6; GH[v] = lerp(GH[v], Y[v], W[v]); }
    };
    const TR = { n: TRK.n, x: TRK.x, z: TRK.z, y: TRK.y, half: 2.4 };
    // the line: carved where it runs on the ground, and a cutting into the hill at each tunnel mouth
    const nearPortal = k => { for (let d = 1; d <= 9; d++){ if ((TRK.kind[Math.max(0, k - d)] !== 2) !== (TRK.kind[Math.min(TRK.n - 1, k + d)] !== 2)) return true; } return false; };
    carve([[TR, 1, k => TRK.kind[k] === 0 || (TRK.kind[k] === 2 && nearPortal(k))]], 2.2, 11, 5);
    carve(RDS.map(R => [R, 1]), 3.2, 15, 1);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++){
      const x = GX0 + i * GS, z = GZ0 + j * GS, v = j * NX + i;
      for (const P of PADS){ const du = Math.abs((x - P.cx) * P.ux + (z - P.cz) * P.uz) - P.hu, dv = Math.abs((x - P.cx) * -P.uz + (z - P.cz) * P.ux) - P.hv, d = Math.max(du, dv);
        if (d < 16){ GH[v] = lerp(GH[v], P.y - 0.25, 1 - ss(0, 16, d)); if (d < 0) GK[v] = 4; } }
      const ld = lakeD(x, z); if (ld < 45){ const bed = LK.y - 0.5 - 2.4 * ss(0, 28, -ld); GH[v] = Math.min(GH[v], lerp(bed, GH[v], ss(-2, 45, ld))); if (ld < 3) GK[v] = 3; }
      if (!GK[v] && teaK(x, z) > 0.5 && GH[v] > 25) GK[v] = 2;
    }
  }
  // ground height exactly as the mesh draws it
  function terrH(x, z){
    const fx = clamp((x - GX0) / GS, 0, NX - 1.0001), fz = clamp((z - GZ0) / GS, 0, NZ - 1.0001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
    const h00 = GH[k], h10 = GH[k + 1], h01 = GH[k + NX], h11 = GH[k + NX + 1];
    return u >= v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
  }
  MK.terrH = terrH;
  const gk = (x, z) => GK[clamp(Math.round((z - GZ0) / GS), 0, NZ - 1) * NX + clamp(Math.round((x - GX0) / GS), 0, NX - 1)];
  const slopeAt = (x, z) => Math.hypot(terrH(x + 3, z) - terrH(x - 3, z), terrH(x, z + 3) - terrH(x, z - 3)) / 6;
  // stone parapets where the ground drops away beside a road (black and white at the hairpins)
  for (const R of RDS) for (let i = 0; i < R.n; i++){
    if (!R.closed && (R.s[i] < 14 || R.s[i] > R.len - 14)) continue;
    for (const sd of [1, -1]){ const lx = R.tz[i] * sd, lz = -R.tx[i] * sd, g = terrH(R.x[i] + lx * (R.half + 7), R.z[i] + lz * (R.half + 7)); if (g < R.y[i] - 2.2 && !padAt(R.x[i] + lx * (R.half + 3), R.z[i] + lz * (R.half + 3))) (sd > 0 ? R.railL : R.railR)[i] = 1; }
  }
  for (const R of RDS) for (const A of [R.railL, R.railR]){
    for (let i = 0; i < R.n;){ let j = i; while (j < R.n && A[j] === A[i]) j++; if (!A[i] && j - i < 5 && i > 0 && j < R.n) A.fill(1, i, j); i = j; }
    for (let i = 0; i < R.n;){ let j = i; while (j < R.n && A[j] === A[i]) j++; if (A[i] && j - i < 6) A.fill(0, i, j); i = j; }
  }

  /* ---------- materials, and static pieces welded per 240 m map square ---------- */
  const TILE = 240, BK = new Map();
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // one buffer of triangles per square per material
  function gbuf(x, z, mat){
    const key = Math.floor((x - LB.x0) / TILE) + ',' + Math.floor((z - LB.z0) / TILE); let b = BK.get(key); if (!b) BK.set(key, b = new Map());
    let g = b.get(mat); if (!g) b.set(mat, g = { p: [], n: [], c: [], u: [] }); return g;
  }
  const _m4 = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v3 = new THREE.Vector3(), _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _sv = new THREE.Vector3();
  const TPL = new Map();   // non-indexed copies of template geometries
  const tpl = g => { let t = TPL.get(g); if (!t){ t = g.index ? g.toNonIndexed() : g; TPL.set(g, t); } return t; };
  // add a template geometry, moved by matrix m, painted col (or its own colours), uvs mapped into rect uvr [u0, v0, u1, v1]
  function addGeo(x, z, mat, geo, m, col, uvr){
    const G = gbuf(x, z, mat), t = tpl(geo), P = t.attributes.position, N = t.attributes.normal, U = t.attributes.uv, C = t.attributes.color;
    _n3.getNormalMatrix(m); if (col !== undefined && col !== null) _c.set(col);
    for (let k = 0; k < P.count; k++){
      _v3.fromBufferAttribute(P, k).applyMatrix4(m); G.p.push(_v3.x, _v3.y, _v3.z);
      _v3.fromBufferAttribute(N, k).applyMatrix3(_n3).normalize(); G.n.push(_v3.x, _v3.y, _v3.z);
      if (mat.vertexColors){ if (C && (col === undefined || col === null)) G.c.push(C.getX(k), C.getY(k), C.getZ(k)); else G.c.push(_c.r, _c.g, _c.b); }
      if (uvr && U) G.u.push(lerp(uvr[0], uvr[2], U.getX(k)), lerp(uvr[1], uvr[3], U.getY(k)));
    }
  }
  const mtx = (x, y, z, ry, sx, sy, sz, rx, rz) => _m4.compose(_sv.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), CYL10 = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), CONE6 = new THREE.ConeGeometry(0.5, 1, 6), SPH = new THREE.SphereGeometry(0.5, 8, 6);
  const PRISM = (() => { const g = new THREE.BufferGeometry(), p = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, -0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();   // a gable roof: ridge along z
  const box = (x, y, z, sx, sy, sz, ry, col, mat) => addGeo(x, z, mat || vcMat, BOX, mtx(x, y + sy / 2, z, ry, sx, sy, sz), col);
  // a box placed in a building's own frame (origin ox, oz, turned ry): local lx (right), lz (forward)
  const lbox = (ox, oy, oz, ry, lx, ly, lz, sx, sy, sz, col, mat, geo) => { const c = Math.cos(ry), s = Math.sin(ry), x = ox + lx * c + lz * s, z = oz - lx * s + lz * c; addGeo(x, z, mat || vcMat, geo || BOX, mtx(x, oy + ly + (geo === PRISM ? 0 : sy / 2), z, ry, sx, sy, sz), col); };

  /* ---------- the ground mesh, one piece per map square (and one coarse piece for seeing the mountain from far away) ---------- */
  {
    const C = { grass: new THREE.Color('#5b7744'), grass2: new THREE.Color('#6e8650'), wood: new THREE.Color('#33492c'), rock: new THREE.Color('#7b766c'), rock2: new THREE.Color('#5f5b55'), earth: new THREE.Color('#8b5e40'),
      verge: new THREE.Color('#8a7a5e'), tea: new THREE.Color('#3f6a2c'), lake: new THREE.Color('#4e5d4c'), pave: new THREE.Color('#827d73'), ballast: new THREE.Color('#77706a'), sand: new THREE.Color('#c9b48f') };
    const col = new THREE.Color();
    const gmat = new THREE.MeshLambertMaterial({ vertexColors: true }); MK.groundMat = gmat; MK.tiles = [];
    // colour and normal of grid point (i, j); st = the grid step used for the normal
    const paint = (i, j, st, pos, nor, cols, o) => {
      const v = j * NX + i, x = GX0 + i * GS, z = GZ0 + j * GS, h = GH[v];
      pos[o] = x; pos[o + 1] = h; pos[o + 2] = z;
      const hx = GH[j * NX + Math.min(NX - 1, i + st)] - GH[j * NX + Math.max(0, i - st)], hz = GH[Math.min(NZ - 1, j + st) * NX + i] - GH[Math.max(0, j - st) * NX + i];
      _v3.set(-hx, 2 * GS * st, -hz).normalize(); nor[o] = _v3.x; nor[o + 1] = _v3.y; nor[o + 2] = _v3.z;
      const sl = Math.hypot(hx, hz) / (2 * GS * st), n1 = vn(x / 23, z / 23, 91), n2 = vn(x / 9, z / 9, 92), k = GK[v];
      col.copy(C.grass).lerp(C.grass2, n1 * 0.7).lerp(C.wood, woodK(x, z) * 0.85 * (1 - teaK(x, z)));
      if (k === 2) col.lerp(C.tea, 0.85).lerp(C.earth, n2 * 0.15);
      col.lerp(C.earth, clamp((sl - 0.55) * 2, 0, 0.55) * (k === 6 ? 1 : 0.5)).lerp(n2 > 0.5 ? C.rock : C.rock2, clamp((sl - 0.85) * 2.2, 0, 0.9));
      if (k === 1) col.lerp(C.verge, 0.75); else if (k === 3) col.copy(C.lake); else if (k === 4) col.copy(C.pave).multiplyScalar(0.92 + n2 * 0.1); else if (k === 5) col.copy(C.ballast);
      if (h < 2.5) col.lerp(C.sand, clamp((2.5 - h) / 2.5, 0, 1) * (edgeD(x, z) < 160 ? 1 : 0));
      col.multiplyScalar(0.94 + n2 * 0.1);
      cols[o] = col.r; cols[o + 1] = col.g; cols[o + 2] = col.b;
    };
    const piece = (i0, j0, i1, j1, st) => {
      const W = Math.floor((i1 - i0) / st) + 1, H = Math.floor((j1 - j0) / st) + 1, pos = new Float32Array(W * H * 3), nor = new Float32Array(W * H * 3), cols = new Float32Array(W * H * 3), idx = [];
      for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) paint(i0 + a * st, j0 + b * st, st, pos, nor, cols, (b * W + a) * 3);
      for (let b = 0; b < H - 1; b++) for (let a = 0; a < W - 1; a++){
        const x = GX0 + (i0 + a * st) * GS, z = GZ0 + (j0 + b * st) * GS, e = GS * st; if (!inLand(x, z) && !inLand(x + e, z) && !inLand(x, z + e) && !inLand(x + e, z + e)) continue;
        const p = b * W + a; idx.push(p, p + W, p + W + 1, p, p + W + 1, p + 1);
      }
      if (!idx.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, gmat); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m;
    };
    const T = TILE / GS;
    for (let tj = 0; tj * T < NZ - 1; tj++) for (let ti = 0; ti * T < NX - 1; ti++){ const m = piece(ti * T, tj * T, Math.min(NX - 1, ti * T + T), Math.min(NZ - 1, tj * T + T), 1); if (m){ m.receiveShadow = true; MK.tiles.push(m); } }
    MK.farMesh = piece(0, 0, NX - 1 - ((NX - 1) % 3), NZ - 1 - ((NZ - 1) % 3), 3); MK.farMesh.visible = false;
  }

  /* ---------- a sign atlas: every board and shop sign up here is one cell of one texture ---------- */
  const ATL = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'); let n = 0;
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const mat = new THREE.MeshLambertMaterial({ map: tex }); mat.userData.uv = true;
    // a cell is 512 x 128 pixels; wide signs can take two cells side by side
    function cell(draw, wide){ if (wide && n % 4 === 3) n++; const i = n; n += wide ? 2 : 1; const x = (i % 4) * 512, y = Math.floor(i / 4) * 128, w = wide ? 1024 : 512;
      g.save(); g.translate(x, y); draw(g, w, 128); g.restore(); tex.needsUpdate = true;
      return [x / 2048 + 0.001, 1 - (y + 128) / 2048 + 0.001, (x + w) / 2048 - 0.001, 1 - y / 2048 - 0.001]; }
    const txt = (g, t, x, y, size, col, font, w) => { g.font = `${font || 700} ${size}px Teko, "Arial Narrow", sans-serif`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
    function board(lines, bg, fg, wide, border){ return cell((g, w, h) => { g.fillStyle = border || fg; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(6, 6, w - 12, h - 12);
      if (lines.length === 1) txt(g, lines[0], w / 2, h / 2 + 4, 96, fg, 700, w - 30); else { txt(g, lines[0], w / 2, 40, 54, fg, 700, w - 30); txt(g, lines[1], w / 2, 92, 60, fg, 600, w - 30); } }, wide); }
    return { cell, board, mat, tex, g };
  })();
  // a flat sign facing direction ry, w x h metres, standing with its bottom at y
  const SIGN = new THREE.PlaneGeometry(1, 1);
  function sign(x, y, z, ry, w, h, uv){ addGeo(x, z, ATL.mat, SIGN, mtx(x, y + h / 2, z, ry, w, h, 1), null, uv); addGeo(x, z, ATL.mat, SIGN, mtx(x, y + h / 2, z, ry + PI, w, h, 1), null, [uv[0], uv[1], uv[0] + 0.0001, uv[1] + 0.0001]); }
  function postSign(x, y, z, ry, w, h, uv, ph){ ph = ph || 1.4; sign(x, y + ph, z, ry, w, h, uv); const c = Math.cos(ry), s = Math.sin(ry);
    for (const o of [-w * 0.4, w * 0.4]) addGeo(x + c * o, z - s * o, vcMat, CYL6, mtx(x + c * o, y + (ph + h) / 2, z - s * o, 0, 0.09, ph + h, 0.09), 0x3a3a3a); }

  /* ---------- roads: tarmac ribbons with white edges and a dashed centre line ---------- */
  const roadMat = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, 128, 512);
    for (let k = 0; k < 2600; k++){ g.fillStyle = Math.random() < 0.5 ? 'rgba(110,108,104,.3)' : 'rgba(20,20,22,.3)'; g.fillRect(Math.random() * 128, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    g.fillStyle = 'rgba(25,25,28,.25)'; g.fillRect(24, 0, 20, 512); g.fillRect(84, 0, 20, 512);
    g.fillStyle = 'rgba(140,120,90,.5)'; g.fillRect(0, 0, 4, 512); g.fillRect(124, 0, 4, 512);
    g.fillStyle = '#e8e6de'; g.fillRect(6, 0, 4, 512); g.fillRect(118, 0, 4, 512); g.fillRect(62, 0, 4, 240);
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const m = new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.uv = true; return m;
  })();
  for (const R of RDS){
    const N = R.closed ? R.n : R.n - 1;
    for (let i = 0; i < N; i++){
      const j = ix(R, i + 1), G = gbuf((R.x[i] + R.x[j]) / 2, (R.z[i] + R.z[j]) / 2, roadMat), h = R.half;
      const s0 = R.s[i] / 14, s1 = (j === 0 ? R.len : R.s[j]) / 14;
      const ax = R.x[i] + R.tz[i] * h, az = R.z[i] - R.tx[i] * h, bx = R.x[i] - R.tz[i] * h, bz = R.z[i] + R.tx[i] * h;
      const cx = R.x[j] + R.tz[j] * h, cz = R.z[j] - R.tx[j] * h, dx = R.x[j] - R.tz[j] * h, dz = R.z[j] + R.tx[j] * h, ya = R.y[i] + 0.05, yb = R.y[j] + 0.05;
      G.p.push(ax, ya, az, bx, ya, bz, dx, yb, dz, ax, ya, az, dx, yb, dz, cx, yb, cz);
      for (let k = 0; k < 6; k++) G.n.push(0, 1, 0);
      G.u.push(0, s0, 1, s0, 1, s1, 0, s0, 1, s1, 0, s1);
    }
  }
  // parapets: white blocks with black bands
  for (const R of RDS){
    const N = R.closed ? R.n : R.n - 1;
    for (const [A, sd] of [[R.railL, 1], [R.railR, -1]]) for (let i = 0; i < N; i++){
      const j = ix(R, i + 1); if (!A[i] || !A[j]) continue;
      const o = R.half + 0.45, ax = R.x[i] + R.tz[i] * o * sd, az = R.z[i] - R.tx[i] * o * sd, bx = R.x[j] + R.tz[j] * o * sd, bz = R.z[j] - R.tx[j] * o * sd;
      const l = Math.hypot(bx - ax, bz - az), y = Math.min(R.y[i], R.y[j]) - 0.2, band = Math.floor(R.s[i] / 2) % 3 === 2;
      box((ax + bx) / 2, y, (az + bz) / 2, 0.45, 0.95 + Math.abs(R.y[j] - R.y[i]), l + 0.05, Math.atan2(bx - ax, bz - az), band ? 0x2a2a2a : 0xe9e6dc);
    }
  }
  // hairpin number boards (yellow, on the outside of each bend as you come up to it), and the signs at the bottom and top
  {
    const R = GHAT;
    for (let k = 1; k <= FACE.n; k++){
      let a = -1; for (let i = 0; i < R.n; i++) if (R.hp[i] === k){ a = i; break; } if (a < 0) continue;
      const s = R.s[a] - 16; let i = a; while (i > 0 && R.s[i] > s) i--;
      const sd = k % 2 ? 1 : -1, o = R.half + 1.6, x = R.x[i] + R.tz[i] * o * sd, z = R.z[i] - R.tx[i] * o * sd, ry = Math.atan2(-R.tx[i], -R.tz[i]);
      const uv = ATL.board(['HAIRPIN', k + ' / ' + FACE.n], '#ffd21e', '#141414');
      postSign(x, terrH(x, z), z, ry, 1.7, 0.85, uv, 1.2);
      MK['hpS' + k] = R.s[a];
    }
    const i0 = nearI(R, -1440, 1120), sd = 1, x = R.x[i0] + R.tz[i0] * (R.half + 2) * sd, z = R.z[i0] - R.tx[i0] * (R.half + 2) * sd;
    postSign(x, terrH(x, z), z, Math.atan2(-R.tx[i0], -R.tz[i0]), 4.2, 1.05, ATL.board(['HAIRPIN GHAT ROAD', '21 bends · go slow!'], '#1f5a2a', '#ffffff', true), 1.6);
    const i1 = nearI(R, FACE.xe, FACE.z0 + 2), x1 = R.x[i1] + R.tz[i1] * (R.half + 2.2), z1 = R.z[i1] - R.tx[i1] * (R.half + 2.2);
    postSign(x1, terrH(x1, z1), z1, Math.atan2(-R.tx[i1], -R.tz[i1]), 4.2, 1.05, ATL.board(['MUKIL MALAI', 'Cool hills · 21 hairpins up'], '#1f5a2a', '#ffffff', true), 1.6);
  }

  /* ---------- the toy train line: ballast, sleepers, two rails and the toothed rack rail between them; bridges, tunnels, stations ---------- */
  const tunMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // sweep a closed or open profile [[lat, dy], ...] along the line between samples a..b
  function sweep(a, b, prof, col, mat, closed){
    const T = TRK, M = prof.length, c = new THREE.Color(col);
    for (let i = a; i < b; i++){
      const j = i + 1, G = gbuf(T.x[i], T.z[i], mat || vcMat);
      for (let k = 0; k < (closed ? M : M - 1); k++){
        const p = prof[k], q = prof[(k + 1) % M], el = q[0] - p[0], ey = q[1] - p[1], en = Math.hypot(el, ey) || 1, nl = -ey / en, ny = el / en;
        const P = (ii, pt) => [T.x[ii] + T.tz[ii] * pt[0], T.y[ii] + pt[1], T.z[ii] - T.tx[ii] * pt[0]], A = P(i, p), B = P(i, q), C2 = P(j, q), D = P(j, p);
        G.p.push(...A, ...C2, ...B, ...A, ...D, ...C2);
        const nx = T.tz[i] * nl, nz = -T.tx[i] * nl; for (let r = 0; r < 6; r++){ G.n.push(nx, ny, nz); G.c.push(c.r, c.g, c.b); }
      }
    }
  }
  {
    const R = MK.runs;
    for (const r of R){
      const b = Math.min(TRK.n - 1, r.b + 1);
      if (r.kind !== 1) sweep(r.a, b, [[-2.1, -0.55], [-1.35, 0.1], [1.35, 0.1], [2.1, -0.55]], 0x6e675f);
      else { sweep(r.a, b, [[-2.5, 0.12], [2.5, 0.12], [2.5, -1.0], [-2.5, -1.0]], 0xa49e92, vcMat, true);
        for (const sd of [-1, 1]) sweep(r.a, b, [[sd * 2.25, 0.1], [sd * 2.25, 1.0], [sd * 2.55, 1.0], [sd * 2.55, 0.1]], 0x8d867a, vcMat, true);
        // stone piers down into the ravine
        for (let i = r.a + 4; i < r.b - 2; i += 7){ const x = TRK.x[i], z = TRK.z[i], top = TRK.y[i] - 1.0, g = terrH(x, z) - 1; if (top - g < 1.5) continue;
          const ry = Math.atan2(TRK.tx[i], TRK.tz[i]); addGeo(x, z, vcMat, BOX, mtx(x, (top + g) / 2, z, ry, 4.0, top - g, 2.4), 0x9a907e); box(x, g, z, 4.8, 1.4, 3.0, ry, 0x7a7264); box(x, top - 0.6, z, 4.2, 0.6, 2.2, ry, 0x6f685c); }
      }
      for (const l of [-0.5, 0.5]) sweep(r.a, b, [[l - 0.04, 0.14], [l - 0.04, 0.27], [l + 0.04, 0.27], [l + 0.04, 0.14]], 0x8c8c92, vcMat, true);
      sweep(r.a, b, [[-0.07, 0.15], [-0.07, 0.25], [0.07, 0.25], [0.07, 0.15]], 0x4e4e52, vcMat, true);
      if (r.kind === 2){
        // the tunnel: a dark stone tube, and a stone portal with an arch at each mouth
        const prof = [[2.9, -0.6], [2.9, 3.0]]; for (let k = 1; k < 12; k++){ const a = k / 12 * PI; prof.push([Math.cos(a) * 2.9, 3.0 + Math.sin(a) * 2.6]); } prof.push([-2.9, 3.0], [-2.9, -0.6]);
        sweep(r.a, b, prof, 0x3e3a36, tunMat);
        for (const [i, d] of [[r.a, 1], [b, -1]]){
          const x = TRK.x[i], z = TRK.z[i], y = TRK.y[i], ry = Math.atan2(TRK.tx[i], TRK.tz[i]);
          lbox(x, y - 1, z, ry, -4.9, 0, 0, 4, 11, 2.4, 0x7f766a); lbox(x, y - 1, z, ry, 4.9, 0, 0, 4, 11, 2.4, 0x7f766a); lbox(x, y + 5.7, z, ry, 0, 0, 0, 5.8, 4.3, 2.4, 0x7f766a);
          lbox(x, y + 9.6, z, ry, 0, 0, 0, 14, 0.7, 2.9, 0x5d564d);
          for (let k = 0; k < 6; k++){ const a = (k + 0.5) / 6 * PI; lbox(x, y + 3.0 + Math.sin(a) * 2.6, z, ry, Math.cos(a) * 2.9, -0.3, -d * 0.2, 1.3, 1.0, 2.6, 0x9a8f80); }
        }
      }
    }
    // sleepers (wooden ties), one set for the whole line
    const sl = []; for (let s = 1; s < TRK.len - 1; s += HQ ? 0.62 : 0.95){ const p = tAt(s); sl.push(p); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.12, 0.22), new THREE.MeshLambertMaterial({ color: 0x4f3f30 }), sl.length);
    sl.forEach((p, k) => im.setMatrixAt(k, mtx(p.x, p.y + 0.12, p.z, Math.atan2(p.tx, p.tz)))); im.userData.maxD = 260; im.receiveShadow = true; scene.add(im);
  }
  // stations: a raised platform, a cream station house with a red tiled roof, a canopy, yellow name boards, benches and lamps
  for (const S of TST){
    const big = S.name !== 'Kurinji', L = big ? 34 : 20, ry = Math.atan2(S.tx, S.tz), side = S.side, py = S.y + 0.85;
    // local frame: right = lateral toward the platform side, forward = along the line
    const P = (lat, al) => [S.x + S.lx * lat + S.tx * al, S.z + S.lz * lat + S.tz * al];
    const lb = (lat, al, y, w, h, l, col, geo) => { const [x, z] = P(lat, al); addGeo(x, z, vcMat, geo || BOX, mtx(x, y + (geo === PRISM ? 0 : h / 2), z, ry, w, h, l), col); };
    lb(3.45, 0, S.y - 0.4, 3.3, 1.25, L * 2, 0xb3ab9c); lb(1.95, 0, py - 0.02, 0.3, 0.04, L * 2, 0xf2c14e);
    const [pcx, pcz] = P(3.45, 0); PLATS.push({ cx: pcx, cz: pcz, ux: S.tx, uz: S.tz, hu: L, hv: 1.65, y: py });
    if (big){
      lb(11.5, 0, S.y, 6, 4.2, 18, 0xeadfc4); lb(11.5, 0, S.y + 4.2, 6.6, 0.25, 18.6, 0x8a3a24);
      const [rx, rz] = P(11.5, 0); addGeo(rx, rz, vcMat, PRISM, mtx(rx, S.y + 4.45, rz, ry, 7.2, 2.0, 19.2), 0xa8442a);
      for (const al of [-6, -2, 2, 6]) lb(8.45, al, S.y + 1.0, 0.1, 1.7, 1.4, 0x3b2a1e);   // doors and windows on the platform side
      lb(5.6, 0, S.y + 3.6, 6.4, 0.22, 26, 0x6b4a34); for (const al of [-12, -6, 0, 6, 12]) lb(3.3, al, py, 0.16, 2.75, 0.16, 0x4a5a6a, CYL6);
      const [sx, sz] = P(11.5, 0); solidOBox(sx, sz, ry, 3.2, 9.2, S.y - 1, 6, true);
      S.park = (() => { const [x, z] = P(19, 4); return { x, z, h: ry + PI / 2 * side }; })();
    } else {
      lb(6.4, 0, py, 3, 2.6, 7, 0xd8c8a0); lb(6.0, 0, py + 2.6, 4.2, 0.2, 8.4, 0x8a3a24);
      lb(6.6, 10, py, 1.8, 1.9, 2.4, 0xb05a32); const [tx, tz] = P(6.6, 10); sign(tx + S.tx * 1.25, py + 2.0, tz + S.tz * 1.25, ry, 1.8, 0.45, ATL.board(['TEA · COFFEE'], '#fff3d6', '#7a2a10'));
      S.park = null;
    }
    const uv = ATL.board([S.name.toUpperCase(), 'Mukil Toy Train · ' + Math.round(S.y) + ' m'], '#ffd21e', '#141414', true);
    for (const al of [-L + 4, L - 4]){ const [x, z] = P(4.2, al); postSign(x, py, z, ry + PI / 2, 3.0, 0.75, uv, 1.9); }
    for (const al of [-14, -4, 9]){ const [x, z] = P(4.6, al); addGeo(x, z, vcMat, BOX, mtx(x, py + 0.25, z, ry, 0.5, 0.45, 1.8), 0x6a4a30); }
    S.platY = py; S.platLat = 3.45; S.L = L;
  }

  /* ---------- the toy train itself: a little blue tank engine that pushes four blue-and-cream coaches up the hill ---------- */
  const winMat = new THREE.MeshLambertMaterial({ color: 0x2a3440, emissive: 0xffc070, emissiveIntensity: 0 }); MK.winMat = winMat;
  function toyCoach(n){
    const P = [], W = [], c = (g, col) => P.push(paintGeo(g, col));
    const L = 9.0;
    c(new THREE.BoxGeometry(2.3, 1.05, L).translate(0, 1.45, 0), 0x2a55a8);       // lower body, blue
    c(new THREE.BoxGeometry(2.32, 0.14, L + 0.02).translate(0, 2.0, 0), 0xf3ead2);  // cream band line
    c(new THREE.BoxGeometry(2.3, 1.1, L).translate(0, 2.6, 0), 0xefe3c2);          // upper body, cream
    c(new THREE.BoxGeometry(2.32, 0.12, L + 0.02).translate(0, 3.2, 0), 0x2a55a8);
    const roof = new THREE.CylinderGeometry(1.5, 1.5, L + 0.5, 14, 1, true, PI - 0.85, 1.7).rotateX(PI / 2).translate(0, 2.27, 0); c(roof, 0xd6d6cf);
    for (const z of [-L / 2 - 0.6, L / 2 + 0.6]){ c(new THREE.BoxGeometry(2.2, 0.12, 1.1).translate(0, 0.95, z), 0x3a3a3a); for (const x of [-1.05, 1.05]) c(new THREE.BoxGeometry(0.06, 0.9, 1.0).translate(x, 1.45, z), 0x1d3f86); }
    for (const z of [-3.2, 3.2]){ c(new THREE.BoxGeometry(1.6, 0.5, 2.2).translate(0, 0.6, z), 0x222226); for (const zz of [-0.65, 0.65]) for (const x of [-0.62, 0.62]) c(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 10).rotateZ(PI / 2).translate(x, 0.32, z + zz), 0x2e2e30); }
    for (let k = 0; k < 4; k++){ const z = -L / 2 + 1.25 + k * 2.17; for (const x of [-1.16, 1.16]) W.push(new THREE.BoxGeometry(0.04, 0.72, 1.45).translate(x, 2.62, z)); }
    const g = mergeColored(P), m = new THREE.Mesh(g, vcMat); m.castShadow = true; m.add(new THREE.Mesh(mergeGeos(W), winMat));
    const o = new THREE.Group(); o.add(m); o.rotation.order = 'YXZ'; o.userData = { len: L + 1.2, kind: 'coach', n }; return o;
  }
  function toyLoco(){
    const P = [], c = (g, col) => P.push(paintGeo(g, col));
    c(new THREE.BoxGeometry(1.9, 0.5, 7.6).translate(0, 0.85, 0), 0x1a1a1e);                 // frame
    c(new THREE.CylinderGeometry(0.78, 0.78, 4.4, 16).rotateX(PI / 2).translate(0, 2.0, 1.2), 0x1d3f86);   // boiler
    for (const z of [-0.6, 1.2, 3.0]) c(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 16).rotateX(PI / 2).translate(0, 2.0, z), 0xf0e2b8);
    c(new THREE.CylinderGeometry(0.82, 0.82, 0.8, 16).rotateX(PI / 2).translate(0, 2.0, 3.6), 0x18181a);  // smokebox
    c(new THREE.CylinderGeometry(0.26, 0.2, 1.1, 10).translate(0, 3.25, 3.55), 0x18181a); c(new THREE.CylinderGeometry(0.36, 0.26, 0.3, 10).translate(0, 3.9, 3.55), 0x18181a);   // chimney
    c(new THREE.SphereGeometry(0.36, 10, 8).scale(1, 0.9, 1).translate(0, 2.85, 1.6), 0xc9a040);   // brass dome
    for (const x of [-0.98, 0.98]){ c(new THREE.BoxGeometry(0.5, 1.15, 3.6).translate(x, 1.75, 1.0), 0x2a55a8); c(new THREE.BoxGeometry(0.52, 0.1, 3.62).translate(x, 2.2, 1.0), 0xf0e2b8); }   // side tanks
    c(new THREE.BoxGeometry(2.1, 1.9, 2.3).translate(0, 2.3, -2.0), 0x2a55a8); c(new THREE.BoxGeometry(2.3, 0.14, 2.7).translate(0, 3.32, -2.0), 0x18181a);   // cab and roof
    for (const x of [-1.06, 1.06]) c(new THREE.BoxGeometry(0.04, 0.7, 1.1).translate(x, 2.7, -1.9), 0x10141a);
    c(new THREE.BoxGeometry(1.8, 1.2, 1.1).translate(0, 1.7, -3.6), 0x1d3f86);   // coal bunker
    for (const z of [3.95, -4.15]) c(new THREE.BoxGeometry(2.1, 0.42, 0.22).translate(0, 0.95, z), 0xc8202a);   // buffer beams
    c(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 10).rotateX(PI / 2).translate(0, 2.95, 4.05), 0xfff2c0);   // lamp
    for (const z of [-2.2, -0.8, 0.6, 2.0]) for (const x of [-0.78, 0.78]) c(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 14).rotateZ(PI / 2).translate(x, 0.5, z), 0x8a1a1a);
    for (const x of [-0.88, 0.88]) c(new THREE.BoxGeometry(0.06, 0.1, 4.4).translate(x, 0.55, -0.1), 0x9a9aa0);   // coupling rods
    const m = new THREE.Mesh(mergeColored(P), vcMat); m.castShadow = true;
    const o = new THREE.Group(); o.add(m); o.rotation.order = 'YXZ'; o.userData = { len: 8.6, kind: 'loco' }; return o;
  }

  /* ---------- the town: red-roofed cottages, Bazaar Street, the church, the clock tower, the boat house, the tea factory, viewpoints ---------- */
  const townWin = new THREE.MeshLambertMaterial({ color: 0x23272e, emissive: 0xffb860, emissiveIntensity: 0 }); MK.townWin = townWin;
  const SPOTS = [];   // footprints already taken: [x, z, r]
  const free = (x, z, r) => { for (const s of SPOTS) if ((s[0] - x) ** 2 + (s[1] - z) ** 2 < (s[2] + r) ** 2) return false; return true; };
  const okGround = (x, z, r) => inLand(x, z) && edgeD(x, z) > 40 && roadDist(x, z) > r + 4.8 && trkDist(x, z) > r + 7 && lakeD(x, z) > r + 6 && !padAt(x, z) && teaK(x, z) < 0.3 && slopeAt(x, z) < 0.42;
  const WALLS = [0xf1ece0, 0xe9e2cf, 0xf4efe6, 0xdfe6e8, 0xe8dcc8, 0xd8e4d4, 0xf0e0d0];
  const ROOFS = [0xa83a26, 0xb0442c, 0x96321f, 0xb85030, 0x8f2e22];
  function cottage(x, z, ry, big){
    const w = big ? 10 : 6.5 + mr() * 2.5, d = big ? 8 : 5.5 + mr() * 1.8, h = 3.1 + (big ? 0.6 : mr() * 0.4), y = Math.min(terrH(x - 3, z - 3), terrH(x + 3, z + 3), terrH(x + 3, z - 3), terrH(x - 3, z + 3)), top = Math.max(terrH(x - 3, z - 3), terrH(x + 3, z + 3), terrH(x + 3, z - 3), terrH(x - 3, z + 3));
    const base = top + 0.35, wc = WALLS[Math.floor(mr() * WALLS.length)], rc = ROOFS[Math.floor(mr() * ROOFS.length)];
    lbox(x, y - 1.5, z, ry, 0, 0, 0, w + 0.4, base - y + 1.5, d + 0.4, 0x8d877c);   // stone plinth
    lbox(x, base, z, ry, 0, 0, 0, w, h, d, wc);
    lbox(x, base + h, z, ry, 0, 0, 0, w + 1.0, 2.2 + w * 0.08, d + 1.1, rc, vcMat, PRISM);   // red gable roof (ridge front to back)
    lbox(x, base + h, z, ry, w * 0.28, 0, -d * 0.2, 0.8, 3.3, 0.8, 0x7a6e62);   // chimney
    // windows (glow at night) and a door at the front (+z)
    for (const lx of [-w * 0.3, w * 0.3]) lbox(x, base + 1.0, z, ry, lx, 0, d / 2 + 0.03, 1.1, 1.2, 0.08, null, townWin);
    lbox(x, base + 1.1, z, ry, w / 2 + 0.03, 0, 0, 0.08, 1.1, 1.0, null, townWin); lbox(x, base + 1.1, z, ry, -w / 2 - 0.03, 0, 0, 0.08, 1.1, 1.0, null, townWin);
    lbox(x, base, z, ry, 0, 0, d / 2 + 0.04, 1.0, 2.1, 0.08, [0x2f5a3a, 0x2a4a7a, 0x6a2a2a][Math.floor(mr() * 3)]);
    if (big || mr() < 0.5){ lbox(x, base + 2.5, z, ry, 0, 0, d / 2 + 1.1, w * 0.55, 0.16, 2.2, rc); for (const lx of [-w * 0.25, w * 0.25]) lbox(x, base, z, ry, lx, 0, d / 2 + 2.0, 0.14, 2.5, 0.14, 0xf4efe6); }
    solidOBox(x, z, ry, w / 2 + 0.3, d / 2 + 0.3, y - 2, base + h + 3 - y + 2, true);
    SPOTS.push([x, z, Math.hypot(w, d) / 2 + 1.5]);
  }
  // cottages along the town roads, facing the road
  {
    const list = [[LOOP, 1, 26], [LOOP, -1, 30], [BAZ, 0, 0], [SUN, 1, 24], [SUN, -1, 24], [NRD, 1, 26], [NRD, -1, 26], [STR, 1, 24], [STR, -1, 24], [EST, 1, 40], [EST, -1, 40], [GHAT, 1, 44], [GHAT, -1, 44], [PIL, 1, 30], [FOOT, -1, 22]];
    for (const [R, sd, step] of list){ if (!sd) continue;
      for (let s = 24; s < R.len - 20; s += step + mr() * 10){
        let i = 0; while (i < R.n - 1 && R.s[i] < s) i++;
        if (R === GHAT && (i < MK.sTop - 4 && i > 40)) continue;   // not on the hairpins
        const lat = R.half + 9 + mr() * 6, x = R.x[i] + R.tz[i] * lat * sd, z = R.z[i] - R.tx[i] * lat * sd;
        if (!okGround(x, z, 6) || !free(x, z, 6)) continue;
        cottage(x, z, Math.atan2(-R.tz[i] * sd, R.tx[i] * sd), mr() < 0.12);
      }
    }
    // a few bungalows dotted over the plateau
    for (let k = 0; k < 140 && SPOTS.length < (HQ ? 150 : 110); k++){
      const a = mr() * PI * 2, r = 220 + mr() * 260, x = LK.x + Math.cos(a) * r, z = LK.z + Math.sin(a) * r * 1.2;
      if (!okGround(x, z, 7) || !free(x, z, 7) || roadDist(x, z) > 90) continue;
      cottage(x, z, mr() * PI * 2, mr() < 0.3);
    }
  }
  // Bazaar Street: two rows of painted shops with signs and awnings
  {
    const R = BAZ, SH = MK.shops = [];
    const names = [['MUKIL CHOCOLATES', '#5a2a14', '#ffe0b0'], ['HILL TEA HOUSE', '#1f5a2a', '#fff3d6'], ['WARM WOOLLENS', '#7a1f3a', '#ffffff'], ['CLOUD BAKERY', '#f2c14e', '#4a2a10'], ['SPICE CORNER', '#a8442a', '#fff3d6'],
      ['TOY TRAIN TOYS', '#2a55a8', '#ffffff'], ['NILA CAFE', '#2a7a6a', '#ffffff'], ['FRESH FLOWERS', '#d84a8a', '#ffffff'], ['HOME-MADE FUDGE', '#6a3a20', '#ffd166'], ['TEA LEAF SHOP', '#2f6a2f', '#ffe9a8'],
      ['EUCALYPTUS OIL', '#3a6a5a', '#ffffff'], ['MEDICALS', '#ffffff', '#2a7a3a'], ['BOOK NOOK', '#3a2a6a', '#ffd166'], ['HOT CORN', '#e8a020', '#3a1a08']];
    const facade = [0xf2d0a0, 0xbfd8e8, 0xf0b8b0, 0xd8e8c0, 0xf4e6c0, 0xd0c0e8, 0xf6c88a, 0xc8e0e0];
    let n = 0;
    for (const sd of [1, -1]) for (let s = 22; s < R.len - 26; s += 0){
      const w = 8 + mr() * 2.5; let i = 0; while (i < R.n - 1 && R.s[i] < s + w / 2) i++;
      const lat = R.half + 2.8 + 4.5, x = R.x[i] + R.tz[i] * lat * sd, z = R.z[i] - R.tx[i] * lat * sd, ry = Math.atan2(-R.tz[i] * sd, R.tx[i] * sd), y = R.y[i] + 0.25;
      if (Math.hypot(x - SUN.x[0], z - SUN.z[0]) > 14){
        const [label, bg, fg] = names[n % names.length], fc = facade[n % facade.length]; n++;
        lbox(x, y - 2, z, ry, 0, 0, 0, w - 0.3, 2.0, 9, 0x8d877c);
        lbox(x, y, z, ry, 0, 0, 0, w - 0.3, 6.6, 9, fc);
        lbox(x, y + 6.6, z, ry, 0, 0, -0.5, w + 0.2, 1.6, 10.2, [0x8a3a24, 0x2f6a4a, 0xa8442a][n % 3], vcMat, PRISM);
        lbox(x, y, z, ry, 0, 0, 4.53, w - 1.6, 2.6, 0.08, 0x2a2420);   // open shop front
        lbox(x, y + 0.2, z, ry, 0, 0, 4.62, w - 2.2, 1.9, 0.08, null, townWin);
        for (const lx of [-w * 0.25, w * 0.25]) lbox(x, y + 3.9, z, ry, lx, 0, 4.53, 1.3, 1.4, 0.08, null, townWin);
        lbox(x, y + 2.75, z, ry, 0, 0, 5.4, w - 0.6, 0.12, 1.9, [0xd83a3a, 0x2a7ad8, 0x2f9a5a, 0xf2a01e][n % 4]);   // awning
        const c = Math.cos(ry), s2 = Math.sin(ry), sx = x + s2 * 4.6, sz = z + c * 4.6;
        sign(sx, y + 2.95, sz, ry, w - 1.2, (w - 1.2) / 4.6, ATL.board([label], bg, fg));
        solidOBox(x, z, ry, (w - 0.3) / 2, 4.5, y - 2, 9.5, true); SPOTS.push([x, z, w * 0.7]);
        SH.push({ x: sx, z: sz, ry, label, y });
      }
      s += w + 0.4;
    }
    // street lamps along Bazaar Street and round the lake
    MK.lamps = [];
    for (const [Rr, step] of [[BAZ, 18], [LOOP, 34], [SUN, 40], [STR, 40], [NRD, 45]]) for (let s = 8; s < Rr.len - 6; s += step){ let i = 0; while (i < Rr.n - 1 && Rr.s[i] < s) i++;
      const sd = (Math.floor(s / step) % 2) ? 1 : -1, o = Rr.half + (Rr === BAZ ? 1.6 : 1.3), x = Rr.x[i] + Rr.tz[i] * o * sd, z = Rr.z[i] - Rr.tx[i] * o * sd, y = Rr.y[i];
      addGeo(x, z, vcMat, CYL6, mtx(x, y + 2.3, z, 0, 0.14, 4.6, 0.14), 0x2a2a30); addGeo(x, z, vcMat, SPH, mtx(x, y + 4.7, z, 0, 0.5, 0.5, 0.5), 0xfff0c8);
      solidCirc(x, z, 0.25, y - 1, 5); MK.lamps.push([x, y + 4.7, z]); }
  }
  // the clock tower in the town square
  {
    const x = SQ.x + 9, z = SQ.z - 9, y = SQ.y;
    box(x, y - 1, z, 4.2, 1.6, 4.2, 0, 0x8d877c); box(x, y + 0.6, z, 3.2, 11, 3.2, 0, 0xe8e0cc); box(x, y + 11.6, z, 3.8, 0.4, 3.8, 0, 0x6a5a4a);
    addGeo(x, z, vcMat, CONE6, mtx(x, y + 13.6, z, PI / 6, 4.4, 3.6, 4.4), 0x8a3a24);
    const uv = ATL.cell((g, w, h) => { g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++){ const cx = 64 + k * 128; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(cx, 64, 54, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 5; g.stroke();
      for (let q = 0; q < 12; q++){ const a = q / 12 * PI * 2; g.fillStyle = '#222'; g.fillRect(cx + Math.cos(a) * 44 - 2, 64 + Math.sin(a) * 44 - 2, 4, 4); } g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 64); g.lineTo(cx + 22, 50); g.moveTo(cx, 64); g.lineTo(cx, 22); g.stroke(); } });
    const cu = [uv[0], uv[1], uv[0] + (uv[2] - uv[0]) / 4, uv[3]];
    for (let k = 0; k < 4; k++){ const a = k * PI / 2; addGeo(x, z, ATL.mat, SIGN, mtx(x + Math.sin(a) * 1.62, y + 9.6, z + Math.cos(a) * 1.62, a, 2.2, 2.2, 1), null, cu); }
    solidOBox(x, z, 0, 2.2, 2.2, y - 2, 16, true); SPOTS.push([x, z, 4]);
    sign(SQ.x - 12, y + 4.6, SQ.z + 14, PI * 0.75, 6, 1.4, ATL.board(['WELCOME TO MUKIL MALAI', 'Cool · Misty · Happy'], '#1f5a2a', '#ffffff', true));
  }
  // the church on its little hill: a stone nave, a bell tower with a spire and a cross
  {
    const { x, z, y } = CHURCH, i = nearI(LOOP, x, z), ry = Math.atan2(LOOP.x[i] - x, LOOP.z[i] - z);
    lbox(x, y - 2, z, ry, 0, 0, -2, 11, 2.2, 24, 0x8d877c); lbox(x, y, z, ry, 0, 0, -2, 10, 8, 22, 0xe6e2da);
    lbox(x, y + 8, z, ry, 0, 0, -2, 11.2, 4.8, 23.4, 0x4a4e58, vcMat, PRISM);
    lbox(x, y, z, ry, 0, 0, 10.5, 5, 15, 5, 0xeeeae2); lbox(x, y + 15, z, ry, 0, 0, 10.5, 5.6, 0.5, 5.6, 0x8a8478);
    const c = Math.cos(ry), s = Math.sin(ry), tx = x + s * 10.5, tz = z + c * 10.5;
    addGeo(tx, tz, vcMat, CONE6, mtx(tx, y + 19.5, tz, PI / 6, 5.6, 9, 5.6), 0x4a4e58);
    box(tx, y + 24, tz, 0.28, 2.6, 0.28, ry, 0xf2e6c0); box(tx, y + 25.4, tz, 1.5, 0.26, 0.28, ry, 0xf2e6c0);
    for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) lbox(x, y + 2.6, z, ry, sd * 5.04, 0, -2 + k * 3, 0.08, 3.2, 1.2, null, townWin);
    lbox(x, y, z, ry, 0, 0, 13.04, 1.8, 3.4, 0.1, 0x5a3420); lbox(x, y + 9, z, ry, 0, 0, 13.04, 1.6, 1.6, 0.1, null, townWin);
    solidOBox(x - s * 2, z - c * 2, ry, 5.5, 11.5, y - 2, 12, true); solidOBox(tx, tz, ry, 2.6, 2.6, y - 2, 28, true); SPOTS.push([x, z, 16]);
    const gi = nearI(LOOP, x, z); sign(LOOP.x[gi] + (x - LOOP.x[gi]) * 0.35, LOOP.y[gi] + 1.2, LOOP.z[gi] + (z - LOOP.z[gi]) * 0.35, ry + PI, 3.6, 0.9, ATL.board(['ST. MARY\'S CHURCH', 'Since 1888'], '#3a3a4a', '#ffffff', true));
  }
  // the lake: still water, a boat house and jetty on the south shore, rowing boats
  {
    const shp = new THREE.Shape(); for (let k = 0; k <= 96; k++){ const a = k / 96 * PI * 2, r = lakeR(a) + 4; k ? shp.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : shp.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
    const lake = new THREE.Mesh(new THREE.ShapeGeometry(shp, 3).rotateX(-PI / 2), makeWaterMat(true, 0x3c6e70)); lake.position.set(LK.x, LK.y, LK.z); lake.receiveShadow = true; scene.add(lake); MK.lakeMesh = lake;
    const a = PI / 2, r = lakeR(a), jx = LK.x, jz = LK.z + r - 2;   // south shore
    box(jx, LK.y - 1.4, jz - 14, 3.2, 1.75, 30, 0, 0x6a4a30); for (let k = 0; k < 6; k++) box(jx + (k % 2 ? 1.5 : -1.5), LK.y - 3, jz - 2 - k * 5, 0.3, 3.2, 0.3, 0, 0x4a3420);
    const hx = jx + 14, hz = jz + 6, hy = terrH(hx, hz);
    box(hx, hy - 1, hz, 9, 4.6, 6, 0, 0xdbc79a); lbox(hx, hy + 3.6, hz, PI / 2, 0, 0, 0, 7.2, 2.2, 10.2, 0x2f6a4a, vcMat, PRISM);
    sign(hx, hy + 2.3, hz - 3.06, PI, 4.4, 1.0, ATL.board(['BOAT HOUSE', 'Row row row!'], '#2f6a4a', '#ffffff', true)); solidOBox(hx, hz, 0, 4.6, 3.2, hy - 2, 6, true); SPOTS.push([hx, hz, 7]);
    // rowing boats: one instanced set, moved every frame
    const P = [], c2 = (g, col) => P.push(paintGeo(g, col));
    c2(new THREE.BoxGeometry(1.3, 0.45, 4.2).translate(0, 0.2, 0), 0xffffff); c2(new THREE.BoxGeometry(1.36, 0.12, 4.26).translate(0, 0.44, 0), 0x2a55a8); c2(new THREE.ConeGeometry(0.66, 1.1, 4).rotateX(PI / 2).rotateZ(PI / 4).scale(1, 0.45, 1).translate(0, 0.2, 2.6), 0xffffff);
    c2(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 8).translate(0, 0.8, -0.3), 0xd84a4a); c2(new THREE.SphereGeometry(0.17, 8, 6).translate(0, 1.3, -0.3), 0x8a5a3a); c2(new THREE.BoxGeometry(3.4, 0.05, 0.1).translate(0, 0.72, 0), 0x8a6a4a);
    const bm = new THREE.InstancedMesh(mergeColored(P), vcMat, 7); bm.userData.dynamic = true; bm.castShadow = true; bm.frustumCulled = false; scene.add(bm);
    const cols = [0xffffff, 0xffe0e0, 0xe0f0ff, 0xfff3c0, 0xe0ffe0, 0xffffff, 0xf0e0ff]; for (let k = 0; k < 7; k++) bm.setColorAt(k, _c.set(cols[k]));
    MK.boats = { im: bm, b: Array.from({ length: 7 }, (_, k) => ({ a: k / 7 * PI * 2, r: 40 + (k % 3) * 22, w: (0.018 + (k % 4) * 0.006) * (k % 2 ? 1 : -1), ph: k })) };
  }
  // the tea factory: a long white shed with a red roof, a chimney, sacks and crates at the loading bay
  {
    const { x, z, y } = FAC, i = FAC.ri, ry = Math.atan2(EST.x[i] - x, EST.z[i] - z);
    lbox(x, y - 2, z, ry, 0, 0, -4, 19, 2.2, 42, 0x8d877c); lbox(x, y, z, ry, 0, 0, -4, 18, 8.5, 40, 0xf1ede2);
    lbox(x, y + 8.5, z, ry, 0, 0, -4, 19.4, 4.2, 41.4, 0xa8442a, vcMat, PRISM); lbox(x, y, z, ry, 6, 0, -22, 1.6, 15, 1.6, 0x8a5a4a);
    for (let k = -4; k <= 4; k++) for (const sd of [-1, 1]) lbox(x, y + 4.2, z, ry, sd * 9.04, 0, -4 + k * 4.2, 0.08, 2.2, 2.4, null, townWin);
    lbox(x, y, z, ry, 0, 0, 16.05, 5, 4.4, 0.1, 0x4a3a2a);
    const c = Math.cos(ry), s = Math.sin(ry);
    sign(x + s * 16.2, y + 6.2, z + c * 16.2, ry, 12, 1.6, ATL.board(['MUKIL TEA FACTORY'], '#1f5a2a', '#fff3d6', true));
    for (let k = 0; k < 9; k++) lbox(x, y, z, ry, 6.5 + (k % 3) * 1.25, Math.floor(k / 3) * 0.9, 18.5, 1.1, 0.85, 1.1, 0x9a7a4a);   // tea crates
    for (let k = 0; k < 6; k++) lbox(x, y, z, ry, -7 + (k % 3) * 1.4, Math.floor(k / 3) * 0.6, 18.3, 1.2, 0.6, 0.8, 0xe8dcc0);   // sacks
    solidOBox(x - s * 4, z - c * 4, ry, 9.3, 20.3, y - 2, 13, true); SPOTS.push([x - s * 4, z - c * 4, 24]);
    FAC.bay = { x: x + s * 21, z: z + c * 21, h: ry + PI };
  }
  // viewpoints: a paved ledge, a railing along the edge, a coin telescope and a name board
  for (const V of VPS){
    const ry = Math.atan2(V.ux, V.uz), y = V.y;
    for (let k = -9; k <= 9; k++){ const a = ry + k / 9 * 1.25, x = V.x + Math.sin(a) * 12, z = V.z + Math.cos(a) * 12; addGeo(x, z, vcMat, CYL6, mtx(x, y + 0.55, z, 0, 0.14, 1.1, 0.14), 0x3a3a3a); solidCirc(x, z, 0.5, y - 1, 2);
      if (k < 9){ const a2 = ry + (k + 1) / 9 * 1.25, x2 = V.x + Math.sin(a2) * 12, z2 = V.z + Math.cos(a2) * 12; box((x + x2) / 2, y + 1.0, (z + z2) / 2, 0.08, 0.08, Math.hypot(x2 - x, z2 - z), Math.atan2(x2 - x, z2 - z), 0xe8e4d8); box((x + x2) / 2, y + 0.55, (z + z2) / 2, 0.06, 0.06, Math.hypot(x2 - x, z2 - z), Math.atan2(x2 - x, z2 - z), 0xe8e4d8); } }
    const tx = V.x + V.ux * 8, tz = V.z + V.uz * 8; addGeo(tx, tz, vcMat, CYL6, mtx(tx, y + 0.6, tz, 0, 0.16, 1.2, 0.16), 0x2a2a30); box(tx, y + 1.15, tz, 0.5, 0.42, 0.9, ry, 0x2a6ab0); solidCirc(tx, tz, 0.4, y - 1, 2);
    const bx = V.x - V.ux * 9 + V.uz * 6, bz = V.z - V.uz * 9 - V.ux * 6; postSign(bx, y, bz, ry + PI, 3.4, 0.85, ATL.board([V.name.toUpperCase(), V.sub], '#2a4a7a', '#ffffff', true), 1.4);
    // the photo spot: a yellow camera stand
    const px = V.x + V.ux * 3, pz = V.z + V.uz * 3; V.px = px; V.pz = pz;
  }
  // Pillar Rocks: three tall stone columns on the slope below their viewpoint
  {
    const V = VPS.find(v => v.id === 'pillar');
    for (const [d, o, h, r] of [[70, -22, 46, 7], [95, 14, 58, 8.5], [120, -6, 40, 6.5]]){ const x = V.x + V.ux * d + V.uz * o, z = V.z + V.uz * d - V.ux * o, g = terrH(x, z) - 4;
      addGeo(x, z, vcMat, new THREE.CylinderGeometry(0.72, 1, 1, 7), mtx(x, g + h / 2, z, d, r * 2, h, r * 2), 0x7d776d); addGeo(x, z, vcMat, SPH, mtx(x, g + h, z, d, r * 1.5, r * 0.8, r * 1.5), 0x4f6a3a); solidCirc(x, z, r, g - 2, h + 4); }
  }

  /* ---------- nature: pine and eucalyptus woods, tea bushes in rows along the slopes, tea pickers, boulders ---------- */
  const trunkTip = (h, r, col) => paintGeo(new THREE.CylinderGeometry(r * 0.6, r, h, 5).translate(0, h / 2, 0), col);
  const PINE = (() => { const P = [trunkTip(5, 0.32, 0x4a3426)]; [[4.4, 5.5, 3.0], [3.6, 5.0, 6.2], [2.7, 4.4, 9.0], [1.6, 3.4, 11.6]].forEach(([r, h, y], k) => P.push(paintGeo(new THREE.ConeGeometry(r, h, 7).translate(0, y + h / 2 - 0.6, 0), [0x203b27, 0x24432b, 0x2a4b30, 0x2f5434][k]))); return mergeColored(P); })();
  const EUC = (() => { const P = [trunkTip(17, 0.42, 0xcfc6b4)]; [[0, 18.5, 0, 3.8, 3.0], [1.8, 15.5, 0.8, 3.0, 2.4], [-1.6, 16.2, -1.0, 2.8, 2.2], [0.6, 13.2, -1.4, 2.2, 1.8]].forEach(([x, y, z, r, h], k) => P.push(paintGeo(new THREE.SphereGeometry(1, 7, 5).scale(r, h, r).translate(x, y, z), [0x4f6e58, 0x587a60, 0x4a6852, 0x5d7d63][k]))); return mergeColored(P); })();
  {
    const pines = [], eucs = [], rocks = [], step = HQ ? 12 : 17;
    for (let z = LB.z0 + 20; z < LB.z1 - 10; z += step) for (let x = LB.x0 + 20; x < LB.x1 - 10; x += step){
      const px = x + (hash3(x, z, 5) - 0.5) * step * 0.9, pz = z + (hash3(x, z, 6) - 0.5) * step * 0.9;
      if (!inLand(px, pz) || edgeD(px, pz) < 22) continue;
      const h = terrH(px, pz); if (h < 3) continue;
      const wk = woodK(px, pz), tk = teaK(px, pz), sl = slopeAt(px, pz), town = Math.hypot(px - LK.x, (pz - LK.z) * 0.8) < 330;
      let p = 0.12 + wk * 0.85; if (town) p *= 0.35; if (tk > 0.25) p *= 0.04; if (sl > 1.1) p *= 0.3;
      if (hash3(x, z, 7) > p) continue;
      if (roadDist(px, pz) < 8.5 || trkDist(px, pz) < 7 || lakeD(px, pz) < 6 || padAt(px, pz) || !free(px, pz, 2.5) || gk(px, pz) === 4) continue;
      const euc = h < 200 && vn(px / 150, pz / 150, 13) > 0.55, s = 0.75 + hash3(x, z, 8) * 0.6, a = hash3(x, z, 9) * PI * 2, tint = 0.85 + hash3(x, z, 10) * 0.3;
      (euc ? eucs : pines).push([px, h - 0.3, pz, a, s, tint]);
      if (sl > 0.75 && hash3(x, z, 11) < 0.25) rocks.push([px + 3, terrH(px + 3, pz + 2) - 0.4, pz + 2, a, 0.8 + hash3(x, z, 12) * 1.6]);
    }
    MK.treeCount = pines.length + eucs.length;
    const mkSet = (geo, list, maxD, cell, scl) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, vcMat, list.length);
      list.forEach(([x, y, z, a, s, t], k) => { im.setMatrixAt(k, mtx(x, y, z, a, s * scl, s * scl * (0.9 + t * 0.2), s * scl)); im.setColorAt(k, _c.setRGB(t, t * (0.96 + (t - 1) * 0.2), t)); });
      im.castShadow = true; im.receiveShadow = true; im.userData.maxD = maxD; im.userData.cell = cell; scene.add(im); return im; };
    mkSet(PINE, pines, 1000, 320, 1); mkSet(EUC, eucs, 1000, 320, 1);
    // tree trunks are solid
    for (const [x, y, z] of pines) solidCirc(x, z, 0.5, y - 1, 12); for (const [x, y, z] of eucs) solidCirc(x, z, 0.6, y - 1, 16);
    const rg = MK.rockGeo = new THREE.DodecahedronGeometry(1, 0); rg.scale(1.3, 0.8, 1.1);
    const rim = new THREE.InstancedMesh(rg, new THREE.MeshLambertMaterial({ color: 0x7c776d }), Math.max(1, rocks.length)); rocks.forEach(([x, y, z, a, s], k) => rim.setMatrixAt(k, mtx(x, y, z, a, s, s, s))); rim.count = rocks.length; rim.userData.maxD = 700; rim.userData.cell = 320; scene.add(rim);
    for (const [x, y, z, a, s] of rocks) if (s > 1.4) solidCirc(x, z, s, y - 1, s * 1.5);
  }
  // tea: neat rows of bushes following the slope (traced along the ground's height lines, like terraces)
  {
    const segs = [], dh = HQ ? 1.25 : 2.1;
    const ok = (i, j) => GK[j * NX + i] === 2;
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++){
      if (!ok(i, j) || !ok(i + 1, j) || !ok(i, j + 1) || !ok(i + 1, j + 1)) continue;
      const x = GX0 + i * GS, z = GZ0 + j * GS, h = [GH[j * NX + i], GH[j * NX + i + 1], GH[(j + 1) * NX + i + 1], GH[(j + 1) * NX + i]];
      const lo = Math.min(...h), hi = Math.max(...h), C = [[x, z], [x + GS, z], [x + GS, z + GS], [x, z + GS]];
      for (let lv = Math.ceil(lo / dh) * dh; lv < hi; lv += dh){
        const pts = []; for (let e = 0; e < 4; e++){ const a = h[e], b = h[(e + 1) % 4]; if ((a - lv) * (b - lv) < 0){ const t = (lv - a) / (b - a); pts.push([lerp(C[e][0], C[(e + 1) % 4][0], t), lerp(C[e][1], C[(e + 1) % 4][1], t)]); } }
        if (pts.length >= 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1], lv]);
      }
    }
    // a lumpy row of bushes along z: five squashed balls, merged
    const hedge = MK.teaGeo = (() => { const L = []; for (let k = 0; k < 5; k++){ const g = new THREE.SphereGeometry(0.5, 7, 4, 0, PI * 2, 0, PI * 0.55); g.scale(1.1 + (k % 2) * 0.12, 1.5 - (k % 3) * 0.12, 0.3); g.translate((k % 2 - 0.5) * 0.08, 0, -0.4 + k * 0.2); L.push(paintGeo(g, 0xffffff)); } return mergeColored(L); })();
    const im = new THREE.InstancedMesh(hedge, new THREE.MeshLambertMaterial({ color: 0x264a1d, vertexColors: true }), Math.max(1, segs.length));
    segs.forEach(([ax, az, bx, bz, lv], k) => { const l = Math.hypot(bx - ax, bz - az) + 0.6, x = (ax + bx) / 2, z = (az + bz) / 2, t = 0.85 + hash3(Math.round(x * 3), Math.round(z * 3), 3) * 0.3;
      im.setMatrixAt(k, mtx(x, terrH(x, z) - 0.05, z, Math.atan2(bx - ax, bz - az), 1.15, 0.95, l)); im.setColorAt(k, _c.setRGB(t * 0.92, t, t * 0.85)); });
    im.count = segs.length; im.receiveShadow = true; im.userData.maxD = 650; im.userData.cell = 240; scene.add(im); MK.teaRows = segs.length;
    // tea pickers with baskets on their backs, bending to pick leaves
    const P = [], c = (g, col) => P.push(paintGeo(g, col));
    c(new THREE.ConeGeometry(0.42, 1.25, 8).translate(0, 0.62, 0), 0xffffff); c(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 8).translate(0, 1.38, 0), 0xffffff);
    c(new THREE.SphereGeometry(0.15, 8, 6).translate(0, 1.72, 0.02), 0x8a5a3a); c(new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.6, 1).translate(0, 1.82, -0.02), 0x1a1010);
    c(new THREE.CylinderGeometry(0.34, 0.24, 0.55, 8).translate(0, 1.35, -0.38), 0xa8824a); c(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 8).translate(0, 1.64, -0.38), 0x5a8a3a);
    const pg = mergeColored(P), pk = MK.pickers = { im: new THREE.InstancedMesh(pg, vcMat, 24), list: [] };
    const saris = [0xd8304a, 0xf2a01e, 0x2a7ad8, 0x9a2ab0, 0x2f9a5a, 0xe85a8a, 0xf2d01e, 0x1abaa8];
    for (let k = 0, tries = 0; pk.list.length < 24 && tries < 3000; tries++){
      const s = segs[Math.floor(mr() * segs.length)]; if (!s) break; const x = (s[0] + s[2]) / 2 + 1.0, z = (s[1] + s[3]) / 2 + 0.6;
      if (roadDist(x, z) > 70 || roadDist(x, z) < 6) continue; pk.list.push({ x, z, y: terrH(x, z), h: mr() * PI * 2, ph: mr() * 6 }); pk.im.setColorAt(k, _c.set(saris[k % saris.length])); k++;
    }
    pk.im.count = pk.list.length; pk.im.userData.dynamic = true; pk.im.frustumCulled = false; pk.im.castShadow = true; scene.add(pk.im);
  }

  /* ---------- up in the hills: cooler bluer light, mist banks rolling through, light drizzle, a sea of clouds below the viewpoints ---------- */
  const HWX = MK.wx = { k: 0, mist: 0, drz: 0, cs: 0, mistForce: null, drzForce: null, breath: 0 };
  const CLOUD_Y = 150;
  // soft mist blobs that drift past
  const mistTex = (() => { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), img = g.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++){ const dx = (i - S / 2) / (S / 2), dy = (j - S / 2) / (S / 2), r = Math.hypot(dx, dy), n = vn(i / 14, j / 14, 3) * 0.6 + vn(i / 6, j / 6, 4) * 0.4, a = clamp((1 - r) * 1.6, 0, 1) * (0.55 + 0.45 * n);
      const o = (j * S + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(a * a * 255); }
    g.putImageData(img, 0, 0); return new THREE.CanvasTexture(c); })();
  MK.mistTex = mistTex;
  const BANKS = [];
  for (let k = 0; k < (HQ ? 8 : 4); k++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0, color: 0xdfe6ec })); s.visible = false; s.renderOrder = 3; s.userData.p = { x: 0, z: 0, y: 0, r: 0, sz: 90 + k * 14, a: k * 2.3 }; scene.add(s); BANKS.push(s); }
  // the sea of clouds: a big layer at 150 m that thins out where the hills rise through it
  const hTex = (() => { const W = 128, H = 192, d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++){ const x = LB.x0 + (i + 0.5) / W * (LB.x1 - LB.x0), z = LB.z0 + (j + 0.5) / H * (LB.z1 - LB.z0), h = inLand(x, z) ? terrH(x, z) : 0, o = (j * W + i) * 4; d[o] = clamp(Math.round(h / 300 * 255), 0, 255); d[o + 3] = 255; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const csU = { tCloud: { value: cloudTex }, tH: { value: hTex }, uBox: { value: new THREE.Vector4(LB.x0, LB.z0, LB.x1 - LB.x0, LB.z1 - LB.z0) }, uK: { value: 0 }, uWind: { value: new THREE.Vector2() }, uLit: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.7, 0.75, 0.82) }, uC: { value: new THREE.Vector2(PC.x, PC.z) } };
  const cloudSea = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000, 1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: csU, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tCloud, tH; uniform vec4 uBox; uniform float uK; uniform vec2 uWind, uC; uniform vec3 uLit, uShade; varying vec3 vW;
    void main(){
      vec2 p = vW.xz / 1500.0 + uWind;
      float n = texture2D(tCloud, p).r * 0.6 + texture2D(tCloud, p * 2.7 + 0.31).r * 0.3 + texture2D(tCloud, p * 7.0 + uWind * 3.0).r * 0.1;
      vec2 hu = (vW.xz - uBox.xy) / uBox.zw; float h = (hu.x > 0.0 && hu.x < 1.0 && hu.y > 0.0 && hu.y < 1.0) ? texture2D(tH, hu).r * 300.0 : 0.0;
      float a = smoothstep(0.32 - uK * 0.3, 0.62, n) * smoothstep(${CLOUD_Y + 6}.0, ${CLOUD_Y - 34}.0, h);
      a *= 1.0 - smoothstep(1900.0, 3300.0, length(vW.xz - uC));
      a *= smoothstep(0.0, 0.25, uK) * (0.55 + 0.45 * uK);
      vec3 col = mix(uShade, uLit, smoothstep(0.3, 0.75, n));
      gl_FragColor = vec4(col, a * 0.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  cloudSea.position.set(PC.x, CLOUD_Y, PC.z); cloudSea.renderOrder = 2; cloudSea.frustumCulled = false; cloudSea.visible = false; scene.add(cloudSea); MK.cloudSea = cloudSea;
  // warm glows for the street lamps at night
  const lampPts = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(MK.lamps.flat(), 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: 0xffc070, size: 4.5, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); m.visible = false; scene.add(m); return m; })();
  const _mc = new THREE.Color(), _sky = new THREE.Color();
  function hillWeather(dt){
    const f = focus() || camera.position, cx = camera.position.x, cz = camera.position.z, cy = camera.position.y;
    const dOut = Math.max(LB.x0 - cx, cx - LB.x1, LB.z0 - cz, cz - LB.z1, 0), kL = game.inSpace || game.inRocket ? 0 : 1 - ss(0, 450, dOut);
    const kH = ss(10, 150, Math.max(f.y || 0, cy - 8)), k = HWX.k = kL * (0.35 + 0.65 * kH);
    if (k < 0.002){ cloudSea.visible = false; for (const b of BANKS) b.visible = false; lampPts.visible = false; HWX.drz = 0; return; }
    // the hills make their own weather: mist comes and goes every few minutes, more at night and in the early morning
    const t = game.time, morn = 1 - ss(0.04, 0.1, Math.abs(game.dayT - 0.24)), night = game.darkness;
    const mistT = HWX.mistForce != null ? HWX.mistForce : clamp(vn(t / 55, 1.7, 21) * 1.25 - 0.25 + morn * 0.55 + night * 0.15 + game.rainI * 0.3, 0, 1);
    HWX.mist += (mistT - HWX.mist) * Math.min(1, dt * 0.25);
    const drzT = HWX.drzForce != null ? HWX.drzForce : (vn(t / 80, 4.4, 23) > 0.56 ? 0.28 : 0);
    HWX.drz += clamp(drzT - HWX.drz, -dt * 0.05, dt * 0.05);
    if (HWX.drz * k > game.rainI) game.rainI = HWX.drz * k;
    // inside the cloud layer itself it is thick fog
    const inCloud = (1 - ss(6, 30, Math.abs(cy - CLOUD_Y))) * HWX.cs * (1 - kH * 0) * ss(0.2, 0.5, HWX.cs);
    const m = clamp(Math.max(HWX.mist, inCloud * 0.9), 0, 1), mk = k * m;
    fog.near = lerp(fog.near, lerp(160, 3, m), k); fog.far = lerp(fog.far, lerp(1500, 95, Math.pow(m, 0.55)), k);
    const lum = lerp(1, 0.22, game.darkness);
    _mc.setRGB(0.74 * lum, 0.79 * lum, 0.85 * lum + 0.03 * game.darkness);
    fog.color.lerp(_mc, k * (0.3 + 0.7 * m));
    skyU.uTop.value.lerp(_sky.copy(_mc).multiplyScalar(1.05), mk * 0.7); skyU.uMid.value.lerp(_mc, mk * 0.85); skyU.uBot.value.lerp(_mc, mk);
    sunSprite.material.opacity *= 1 - mk * 0.85; cloudU.uOp.value *= 1 - mk * 0.6;
    // cool, blue hill light
    hemi.color.lerp(_mc.setRGB(0.74, 0.84, 1.0), k * 0.55); hemi.groundColor.lerp(_sky.setRGB(0.3, 0.36, 0.32), k * 0.4);
    sun.color.lerp(_mc.setRGB(0.88, 0.94, 1.0), k * 0.55); sun.intensity *= 1 - mk * 0.55;
    post.u.uSat.value -= k * (0.1 + m * 0.12); post.u.uLift.value.z += k * 0.012; post.u.uLift.value.y += k * 0.004;
    // the sea of clouds: thicker in the mornings and in misty spells, seen from above it
    const csT = clamp(0.45 + 0.35 * vn(t / 120, 9.1, 27) + morn * 0.4 + HWX.mist * 0.3 - game.rainI * 0.3, 0, 1); HWX.cs += (csT - HWX.cs) * Math.min(1, dt * 0.1);
    cloudSea.visible = kL > 0.05 && cy > CLOUD_Y - 60;
    if (cloudSea.visible){ csU.uK.value = HWX.cs * kL; csU.uWind.value.set(t * 0.0016, t * 0.0007); csU.uLit.value.copy(env.sunCol).lerp(_mc.setRGB(1, 1, 1), 0.6).multiplyScalar(lerp(1.05, 0.2, game.darkness)); csU.uShade.value.copy(fog.color).multiplyScalar(0.92); }
    // mist banks drifting past
    const want = mk > 0.05 && !game.inPlane;
    BANKS.forEach((b, i) => { const P = b.userData.p;
      if (!want){ b.visible = false; return; }
      const d = Math.hypot(P.x - cx, P.z - cz);
      if (!b.visible || d > 320 || !inLand(P.x, P.z)){ const a = Math.random() * PI * 2, r = 80 + Math.random() * 220; P.x = cx + Math.cos(a) * r; P.z = cz + Math.sin(a) * r; P.dy = 4 + Math.random() * 26; b.visible = true; P.fade = 0; }
      P.x += (game.WX.wx * 0.4 + 2.2) * dt; P.z += (game.WX.wz * 0.4 + 0.8) * dt; P.fade = Math.min(1, P.fade + dt * 0.3);
      const gy = inLand(P.x, P.z) ? terrH(P.x, P.z) : 0; P.y = gy + P.dy;
      b.position.set(P.x, P.y, P.z); b.scale.set(P.sz * 1.6, P.sz * 0.55, 1); b.material.rotation = P.a;
      b.material.opacity = mk * 0.5 * P.fade * ss(25, 70, d) * (1 - ss(220, 320, d));
      b.material.color.setRGB(lerp(0.92, 0.25, game.darkness), lerp(0.94, 0.27, game.darkness), lerp(0.97, 0.32, game.darkness));
    });
    // lamps and windows glow at night
    const nk = clamp((game.darkness - 0.2) / 0.4, 0, 1) + m * 0.25 * (game.darkness > 0.1 ? 1 : 0);
    lampPts.visible = nk > 0.02 && kL > 0.2; lampPts.material.opacity = Math.min(1, nk); townWin.emissiveIntensity = Math.min(1, nk) * 0.85; winMat.emissiveIntensity = Math.min(1, nk) * 1.1;
    // cold air: your breath puffs when you're on foot up here on a cool, misty day or at night
    if (game.onFoot && !MK.riding && k > 0.6 && (m > 0.35 || game.darkness > 0.4)){ HWX.breath -= dt; if (HWX.breath <= 0){ HWX.breath = 2.4 + Math.random(); const s2 = Math.sin(game.ped.h), c2 = Math.cos(game.ped.h);
      for (let q = 0; q < 3; q++) PX.emit(game.ped.x + s2 * 0.35, (game.ped.y || 0) + 1.68, game.ped.z + c2 * 0.35, s2 * 0.5 + (Math.random() - 0.5) * 0.2, 0.15, c2 * 0.5, 1.3, 0.06, 0.32, 0.95, 0.96, 1.0, 0.32, 0.12, 1.6); } }
  }
  // rowing boats on the lake, and the tea pickers at work
  function hillLife(dt){
    const cx = camera.position.x, cz = camera.position.z;
    if (Math.hypot(cx - LK.x, cz - LK.z) < 1200){ const B = MK.boats;
      B.b.forEach((b, k) => { b.a += b.w * dt; const x = LK.x + Math.cos(b.a) * b.r, z = LK.z + Math.sin(b.a) * b.r * 0.85, h = Math.atan2(-Math.sin(b.a) * b.w, Math.cos(b.a) * b.w * 0.85);
        B.im.setMatrixAt(k, mtx(x, LK.y + 0.05 + Math.sin(game.time * 1.6 + b.ph) * 0.05, z, h, 1, 1, 1, Math.sin(game.time * 1.3 + b.ph) * 0.03, Math.sin(game.time * 1.1 + b.ph) * 0.04)); });
      B.im.instanceMatrix.needsUpdate = true; B.im.visible = true; } else MK.boats.im.visible = false;
    const P = MK.pickers; let near = false; for (const T of TEA) if (Math.hypot(cx - T.x, cz - T.z) < 900) near = true;
    P.im.visible = near;
    if (near){ P.list.forEach((p, k) => { const b = Math.max(0, Math.sin(game.time * 1.4 + p.ph)); P.im.setMatrixAt(k, mtx(p.x, p.y, p.z, p.h, 1, 1, 1, b * 0.35, 0)); }); P.im.instanceMatrix.needsUpdate = true; }
  }

  /* ---------- the toy train running: up and down all day, stopping at every station ---------- */
  const TT = MK.train = { s: 0, dir: 1, v: 0, wait: 12, at: 0, cars: [], pos: { x: 0, y: 0, z: 0 }, horn: 0, smoke: 0, vmax: 8.5, whistleT: 0 };
  {
    for (let k = 0; k < 4; k++) TT.cars.push(toyCoach(k)); TT.cars.push(toyLoco());
    let off = 0; for (const c of TT.cars){ c.userData.off = off + c.userData.len / 2; off += c.userData.len; scene.add(c); }
    TT.half = off / 2; TT.s = TST[0].s + TT.half;
  }
  const stopS = i => TST[i].s + TT.half;   // where the front (uphill end) is when the train stands in station i
  MK.stopS = stopS;
  function placeTrain(){
    for (const c of TT.cars){ const sc = TT.s - c.userData.off, a = tAt(sc + 3), b = tAt(sc - 3);
      c.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.27, (a.z + b.z) / 2); c.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); c.rotation.x = -Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)); }
    const L = TT.cars[TT.cars.length - 1]; TT.pos.x = TT.cars[2].position.x; TT.pos.y = TT.cars[2].position.y; TT.pos.z = TT.cars[2].position.z; TT.loco = L;
  }
  placeTrain();
  function whistle(vol){
    if (!game.actx || game.muted) return; const A = game.actx, t = A.currentTime, out = A.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.1 * vol, t + 0.08); out.gain.setValueAtTime(0.1 * vol, t + 0.7); out.gain.linearRampToValueAtTime(0, t + 1.0); toBus(out, 0.4);
    for (const f of [740, 932, 1108]){ const o = A.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.12); o.connect(out); o.start(t); o.stop(t + 1.05); }
  }
  MK.whistle = whistle;
  function trainStep(dt){
    const T = TT, dc = Math.hypot(T.pos.x - camera.position.x, T.pos.z - camera.position.z), vol = MK.riding && MK.riding.line.id === 'toy' ? 1 : clamp(1 - dc / 500, 0, 1);
    if (T.wait > 0){
      T.wait -= dt; T.v = 0;
      if (T.wait <= 0){
        // leave: from the top go down, from the foot go up, otherwise keep going the same way
        if (T.at === 0) T.dir = 1; else if (T.at === TST.length - 1) T.dir = -1;
        if (vol > 0.02) whistle(vol); gameEvent('toytrain', { depart: TST[T.at].name });
      }
    } else {
      const next = T.dir > 0 ? T.at + 1 : T.at - 1, target = stopS(clamp(next, 0, TST.length - 1)), dist = (target - T.s) * T.dir;
      T.v = Math.min(T.vmax, T.v + 0.5 * dt, Math.sqrt(Math.max(0, 2 * 0.45 * dist)) + 0.12); T.s += T.dir * T.v * dt;
      if (dist < 0.05){ T.s = target; T.v = 0; T.at = clamp(next, 0, TST.length - 1); T.wait = T.at === 0 || T.at === TST.length - 1 ? 30 : 20; gameEvent('toytrain', { arrive: TST[T.at].name }); }
    }
    placeTrain();
    const vis = dc < 1500 || MK.riding; for (const c of T.cars) c.visible = vis;
    // smoke and steam from the little engine
    if (vis && dc < 700){ T.smoke -= dt; if (T.smoke <= 0){ const L = T.loco, a = L.rotation.y, mv = T.v > 0.3;
      T.smoke = mv ? 0.09 : 0.5; const x = L.position.x + Math.sin(a) * 3.55, z = L.position.z + Math.cos(a) * 3.55, y = L.position.y + 4.1 + Math.sin(-L.rotation.x) * 3.5;
      PX.emit(x, y, z, (Math.random() - 0.5) * 0.6 - Math.sin(a) * T.v * T.dir * 0.3, 1.6 + T.v * 0.15, (Math.random() - 0.5) * 0.6 - Math.cos(a) * T.v * T.dir * 0.3, mv ? 2.6 : 3.5, 0.5, mv ? 3.2 : 2.2, 0.32, 0.32, 0.34, mv ? 0.5 : 0.25, 0.6, 0.5); } }
  }
  // the train pushes anything on the line out of the way
  MOVERS.push((c, r) => {
    if (Math.abs(c.x - TT.pos.x) > 45 || Math.abs(c.z - TT.pos.z) > 45 || MK.riding && c === game.ped) return 0;
    let hit = 0;
    for (const car of TT.cars){ const a = car.rotation.y, fx = Math.sin(a), fz = Math.cos(a), dx = c.x - car.position.x, dz = c.z - car.position.z, al = dx * fx + dz * fz, lat = dx * fz - dz * fx, hl = car.userData.len / 2 + r * 0.6, m = 1.3 + r * 0.7;
      if (Math.abs(al) > hl || Math.abs(lat) > m || Math.abs((c.y || 0) - car.position.y) > 4) continue;
      const sg = Math.sign(lat) || 1, nx = fz * sg, nz = -fx * sg, over = m - Math.abs(lat); c.x += nx * over; c.z += nz * over;
      if (TT.v > 0.5){ c.vx += nx * 5 + fx * TT.dir * TT.v * 0.4; c.vz += nz * 5 + fz * TT.dir * TT.v * 0.4; if (c === game.player && !game.onFoot && (TT.hitCd || 0) <= 0){ TT.hitCd = 1.5; game.shake = Math.max(game.shake, 0.5); blip(110, .3, 'sawtooth'); } }
      hit = Math.max(hit, wallBounce(c, nx, nz) + (TT.v > 0.5 ? 4 : 0));
    }
    return hit;
  });
  onHook('frame', (realDt, dt) => { if (game.state === 'play' || game.state === 'map'){ trainStep(dt); TT.hitCd = (TT.hitCd || 0) - dt; } hillWeather(realDt); hillLife(dt); });

  /* ---------- plugging the land into the game: ground, surfaces, walls, the maps, names and places ---------- */
  function hitSolid(c, o, r){
    const y = c.y || 0; if (y > o.y0 + o.h || y < o.y0 - 3) return 0;
    if (o.t === 1){ const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), m = r + o.r; if (d >= m || d < 1e-5) return 0; const nx = dx / d, nz = dz / d; c.x = o.x + nx * m; c.z = o.z + nz * m; return wallBounce(c, nx, nz); }
    // into the box's own frame: lx along its right (c, -s), lz along its forward (s, c)
    const dx = c.x - o.cx, dz = c.z - o.cz, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
    const px = clamp(lx, -o.hx, o.hx), pz = clamp(lz, -o.hz, o.hz), ex = lx - px, ez = lz - pz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) return 0;
    let nlx, nlz;
    if (d2 < 1e-6){ const o4 = [[o.hx - lx, 1, 0], [lx + o.hx, -1, 0], [o.hz - lz, 0, 1], [lz + o.hz, 0, -1]].sort((p, q) => p[0] - q[0])[0]; nlx = o4[1]; nlz = o4[2]; const push = o4[0] + r; c.x += (nlx * o.c + nlz * o.s) * push; c.z += (-nlx * o.s + nlz * o.c) * push; }
    else { const d = Math.sqrt(d2); nlx = ex / d; nlz = ez / d; const push = r - d; c.x += (nlx * o.c + nlz * o.s) * push; c.z += (-nlx * o.s + nlz * o.c) * push; }
    return wallBounce(c, nlx * o.c + nlz * o.s, -nlx * o.s + nlz * o.c);
  }
  function railPush(c, R, i, lat, edge, r2){ const sg = Math.sign(lat) || 1, lx = R.tz[i] * sg, lz = -R.tx[i] * sg, over = Math.abs(lat) - (edge - r2); if (over <= 0) return 0; c.x -= lx * over; c.z -= lz * over; return wallBounce(c, -lx, -lz); }
  COLLIDE_FNS.push((c, r) => {
    if (c.x < LB.x0 - 8 || c.x > LB.x1 + 8 || c.z < LB.z0 - 8 || c.z > LB.z1 + 8) return 0;
    let hit = 0; const y = c.y || 0;
    const l = SOL.get(skey(Math.floor(c.x / SC), Math.floor(c.z / SC))); if (l) for (const o of l) hit = Math.max(hit, hitSolid(c, o, r));
    for (const fn of MOVERS) hit = Math.max(hit, fn(c, r) || 0);
    const q = roadAt(c.x, c.z, y + 0.6);
    if (q && Math.abs(q.y - y) < 2.5 && (q.lat > 0 ? q.R.railL : q.R.railR)[q.i]) hit = Math.max(hit, railPush(c, q.R, q.i, q.lat, q.R.half + 0.2, r * 0.55));
    return hit;
  });
  BUILD_TESTS.push((x, z, y) => {
    if (!inBox(x, z)) return false; const l = SOL.get(skey(Math.floor(x / SC), Math.floor(z / SC))); if (!l) return false;
    for (const o of l){ if (!o.bld || y > o.y0 + o.h) continue; const dx = x - o.cx, dz = z - o.cz; if (Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz) return true; }
    return false;
  });
  // raised platforms you can walk onto
  const platAt = (x, z) => { for (const P of PLATS){ const dx = x - P.cx, dz = z - P.cz; if (Math.abs(dx) > P.hu + P.hv || Math.abs(dz) > P.hu + P.hv) continue; if (Math.abs(dx * P.ux + dz * P.uz) < P.hu && Math.abs(-dx * P.uz + dz * P.ux) < P.hv) return P; } return null; };
  const groundMK = MK.ground = (x, z, y) => {
    const t = terrH(x, z), r = roadAt(x, z, y === undefined ? t + 1.2 : y); let g = r ? Math.max(r.y, t) : t;
    const P = platAt(x, z); if (P && (y === undefined || y > P.y - 1.2)) g = Math.max(g, P.y);
    return g;
  };
  GROUND_FNS.push((x, z, y) => inLand(x, z) ? groundMK(x, z, y) : undefined);
  GROUND_BOXES.push([LB.x0, LB.z0, LB.x1, LB.z1]);
  LAND_TESTS.push(inLand);
  const MUD = { mu: 0.62, roll: 1.5, name: 'mud' }, TEA_S = { mu: 0.6, roll: 1.8, name: 'tea bushes' };
  SURF_FNS.push((x, z) => {
    if (!inLand(x, z)) return undefined;
    if (roadAt(x, z)) return SURF.road;
    const k = gk(x, z);
    if (k === 4 || k === 5) return SURF.road; if (k === 3) return SURF.water; if (k === 2) return TEA_S; if (k === 1) return SURF.dirt;
    return slopeAt(x, z) > 0.8 ? SURF.dirt : SURF.grass;
  });
  // R puts you back on the nearest road up here
  RESET_FNS.push(() => {
    if (game.onFoot || game.inPlane || !game.player || !inLand(game.player.x, game.player.z)) return false;
    let best = null, bd = 1e18;
    for (const R of RDS) for (let i = 3; i < R.n - 3; i += 2){ const d = (R.x[i] - game.player.x) ** 2 + (R.z[i] - game.player.z) ** 2 + (R.y[i] - game.player.y) ** 2 * 4; if (d < bd){ bd = d; best = [R, i]; } }
    if (!best) return false;
    const [R, i] = best, fwd = Math.cos(game.player.h - Math.atan2(R.tx[i], R.tz[i])) >= 0, lat = fwd ? -2 : 2;
    placePlayer(R.x[i] + R.tz[i] * lat, R.z[i] - R.tx[i] * lat, Math.atan2(R.tx[i], R.tz[i]) + (fwd ? 0 : PI)); game.player.y = game.player.gy = R.y[i]; syncMesh(game.player);
    return true;
  });
  // names and places for missions and events
  MK.areas = [
    { name: 'Mukil Malai', sub: 'Cool, misty hill town', x: -1900, z: -380, r: 330 },
    { name: 'Hairpin Ghat Road', sub: '21 hairpin bends', x: -1940, z: 560, r: 330 },
    { name: 'Malaiyadi', sub: 'Toy train station at the foot of the hills', x: -1380, z: 1080, r: 130 },
    { name: 'Mukil Tea Estate', sub: 'Tea gardens and the tea factory', x: -2330, z: -150, r: 260 },
    { name: 'Mukil Point', sub: 'Viewpoint over the clouds', x: VPS[2].x, z: VPS[2].z, r: 60 },
    { name: 'Kurinji Halt', sub: 'Toy train stop halfway up', x: TST[1].x, z: TST[1].z, r: 60 },
  ];
  for (const A of MK.areas) AREAS.push({ name: A.name, sub: A.sub, x: A.x, z: A.z, r: A.r });
  for (const R of RDS){ const area = R.area || 'Mukil Malai';
    for (let s = 30; s < R.len - 30; s += 70){ let i = 0; while (i < R.n - 1 && R.s[i] < s) i++; if (R.hp[i]) continue; const x = R.x[i] - R.tz[i] * 2, z = R.z[i] + R.tx[i] * 2;
      EXTRA_SPOTS.push({ x, z, h: Math.atan2(R.tx[i], R.tz[i]), area: R === GHAT && R.s[i] < GHAT.s[MK.sLeg0] ? 'Malaiyadi' : area }); } }
  Object.assign(TP, { mukil: [SQ.x, SQ.z - 30, PI], mukilmalai: [SQ.x, SQ.z - 30, PI], hairpins: [GHAT.x[MK.sLeg0 - 10], GHAT.z[MK.sLeg0 - 10], Math.atan2(GHAT.tx[MK.sLeg0 - 10], GHAT.tz[MK.sLeg0 - 10])],
    ghat: [GHAT.x[4], GHAT.z[4], Math.atan2(GHAT.tx[4], GHAT.tz[4])], teaestate: [EST.x[FAC.ri], EST.z[FAC.ri], 0], toytrain: [FOOT.x[FOOT.n - 1] - 6, FOOT.z[FOOT.n - 1], -PI / 2], malaiyadi: [FOOT.x[FOOT.n - 1] - 6, FOOT.z[FOOT.n - 1], -PI / 2],
    mukilpoint: [NRD.x[NRD.n - 8], NRD.z[NRD.n - 8], PI], mukilstation: [STR.x[STR.n - 6], STR.z[STR.n - 6], 0] });
  // the maps: the hills, the lake, the roads, the toy train line
  const mkPaths = (() => { const P = {}; const rp = R => { const p = new Path2D(); for (let i = 0; i < R.n; i++) p.lineTo(R.x[i], R.z[i]); if (R.closed) p.closePath(); return p; };
    P.roads = RDS.map(rp); P.track = new Path2D(); for (let i = 0; i < TRK.n; i += 2) P.track.lineTo(TRK.x[i], TRK.z[i]);
    P.lake = new Path2D(); for (let k = 0; k <= 64; k++){ const a = k / 64 * PI * 2, r = lakeR(a); P.lake.lineTo(LK.x + Math.cos(a) * r, LK.z + Math.sin(a) * r); }
    P.land = new Path2D(); P.land.rect(LB.x0, LB.z0, LB.x1 - LB.x0, NOTCH.z - LB.z0); P.land.rect(NOTCH.x, NOTCH.z, LB.x1 - NOTCH.x, LB.z1 - NOTCH.z);
    P.plateau = new Path2D(); P.plateau.ellipse(PC.x, PC.z, PC.rx, PC.rz, 0, 0, PI * 2);
    P.tea = new Path2D(); for (const T of TEA){ P.tea.moveTo(T.x + T.rx, T.z); P.tea.ellipse(T.x, T.z, T.rx * 0.9, T.rz * 0.9, 0, 0, PI * 2); }
    return P; })();
  MK.paths = mkPaths;
  MAP_DRAWERS.push({
    mini(mm, s, f){
      if (f.x < LB.x0 - 500 || f.x > LB.x1 + 500 || f.z < LB.z0 - 500 || f.z > LB.z1 + 500) return;
      mm.save(); mm.fillStyle = '#56704a'; mm.fill(mkPaths.land); mm.fillStyle = '#6a8452'; mm.fill(mkPaths.plateau); mm.fillStyle = '#3f7a32'; mm.fill(mkPaths.tea);
      mm.fillStyle = '#3f8ad0'; mm.fill(mkPaths.lake);
      mm.strokeStyle = '#8a6a4a'; mm.lineWidth = 5; mm.setLineDash([9, 6]); mm.stroke(mkPaths.track); mm.setLineDash([]);
      mm.strokeStyle = '#e8e6e0'; mm.lineCap = 'round'; for (const p of mkPaths.roads){ mm.lineWidth = 9; mm.stroke(p); }
      for (const S of TST){ mm.fillStyle = '#2a5ab0'; mm.beginPath(); mm.arc(S.x, S.z, 9 / s * 0.6, 0, 7); mm.fill(); }
      if (MK.train){ const T = MK.train.pos; mm.fillStyle = '#5ac8ff'; mm.beginPath(); mm.arc(T.x, T.z, 7 / s * 0.6, 0, 7); mm.fill(); }
      for (const V of VPS){ mm.fillStyle = MK.photoHas && MK.photoHas(V.id) ? '#9dff3a' : '#ffd166'; mm.beginPath(); mm.arc(V.x, V.z, 8 / s * 0.6, 0, 7); mm.fill(); }
      mm.restore();
    },
    land(g, X, Z, k, T){
      T.soft(T.patch(LB.x0 + 40, LB.z0 + 40, LB.x1 - 40, NOTCH.z, 50), 'rgba(84,112,68,.55)', 120); T.soft(mkPaths.plateau, '#7a9258', 50); T.relief(PC.x, PC.z, Math.min(PC.rx, PC.rz) * 1.25, 0.6);
      T.world(() => { g.fillStyle = '#3f7a32'; g.fill(mkPaths.tea); if (k > 0.1){ g.strokeStyle = 'rgba(150,200,110,.5)'; g.lineWidth = 1 / k; g.stroke(mkPaths.tea); g.save(); g.clip(mkPaths.tea); g.strokeStyle = 'rgba(24,60,24,.5)'; g.lineWidth = 4; g.beginPath(); for (let z = -700; z < 900; z += 15) for (let x = -2700; x <= -1100; x += 50) g[x > -2700 ? 'lineTo' : 'moveTo'](x, z + 16 * Math.sin(x / 70 + z / 260)); g.stroke(); g.restore(); }   // rows of tea
        g.strokeStyle = 'rgba(216,196,147,.7)'; g.lineWidth = 18; g.stroke(mkPaths.lake); g.fillStyle = '#3f8ad0'; g.fill(mkPaths.lake); });
      T.road(mkPaths.track, 5, 1.6, '#9a6a48', { edge: '', dash: [5, 3] }); for (const p of mkPaths.roads) T.road(p, 10, 1.4, '#efece2', { z: 1 });
    },
    places(add){
      add({ id: 'a-malai', name: 'MUKIL MALAI', x: PC.x, z: PC.z - PC.rz * 0.5, imp: 90, col: '#d6ecff', size: 19 }); add({ id: 'a-hair', name: '21 hairpins', x: -1940, z: 560, imp: 47, col: '#ffe3a0', size: 13, k0: 0.12, r: 30 });
      TST.forEach((S, i) => add({ id: 'toy' + i, kind: 'air', ic: 'train', col: '#4f8cff', x: S.x, z: S.z, name: S.name + ' station', what: 'Toy train station', imp: 30, k0: 0.075, lk: 0.2 }));
      for (const V of VPS){ const got = MK.photoHas && MK.photoHas(V.id); add({ id: 'vp-' + V.id, kind: 'secret', ic: 'eye', col: got ? '#9dff3a' : '#ffd166', x: V.x, z: V.z, name: V.name, what: V.sub + (got ? ' · photo taken' : ' · take a photo here'), imp: 29, k0: 0.075, lk: 0.2 }); }
    }
  });

  /* ---------- riding trains: walk onto a platform and press F (or drive up to a station). Window seat, the open door, or outside ---------- */
  const LINES = MK.lines = [];
  const _rv = new THREE.Vector3(), _rv2 = new THREE.Vector3();
  {
    const stInfo = S => ({ name: S.name, x: S.x + S.lx * S.platLat, z: S.z + S.lz * S.platLat, y: S.platY, tx: S.tx, tz: S.tz, lx: S.lx, lz: S.lz, L: S.L, park: S.park, tx0: S.x, tz0: S.z });
    LINES.push({
      id: 'toy', name: 'Mukil Toy Train', frame: 'toy', st: TST.map(stInfo), coaches: 4, k: 1, cars: TT.cars,
      stopped: () => TT.wait > 0 ? TT.at : -1, wait: () => TT.wait, speed: () => TT.v, dir: () => TT.dir,
      next(){ if (TT.wait > 0) return TT.at === 0 ? 1 : TT.at === TST.length - 1 ? TST.length - 2 : TT.at + TT.dir; return clamp(TT.dir > 0 ? TT.at + 1 : TT.at - 1, 0, TST.length - 1); },
      dest(){ const d = TT.wait > 0 ? (TT.at === 0 ? 1 : TT.at === TST.length - 1 ? -1 : TT.dir) : TT.dir; return TST[d > 0 ? TST.length - 1 : 0].name; },
      eta(i){ if (TT.wait > 0 && TT.at === i) return 0; const tgt = stopS(i); let d = TT.dir; if (TT.wait > 0 && (TT.at === 0 || TT.at === TST.length - 1)) d = TT.at === 0 ? 1 : -1;
        const ahead = (tgt - TT.s) * d >= 0, end = d > 0 ? stopS(TST.length - 1) : stopS(0), dist = ahead ? Math.abs(tgt - TT.s) : Math.abs(end - TT.s) + Math.abs(end - tgt);
        let stops = 0; for (let j = 0; j < TST.length; j++){ const sj = stopS(j); if (j !== i && (ahead ? (sj - TT.s) * d > 0 && (tgt - sj) * d > 0 : true)) stops++; } return Math.max(0, TT.wait) + dist / 6.8 + stops * 20 + (ahead ? 0 : 30); },
      bring(i){ TT.s = stopS(i); TT.at = i; TT.v = 0; TT.wait = 25; if (i === 0) TT.dir = 1; else if (i === TST.length - 1) TT.dir = -1; placeTrain(); },
      skip(){ if (TT.wait > 0){ TT.wait = 0.01; return; } const n = clamp(TT.dir > 0 ? TT.at + 1 : TT.at - 1, 0, TST.length - 1); TT.s = stopS(n) - TT.dir * 0.03; placeTrain(); },
      carObj: k => TT.cars[k], fwdSign: () => TT.dir,
      eye: { win: [1.26, 2.5, 0.2], door: [1.3, 2.15, 4.95], half: 1.16 }
    });
    // the country train between Pudur Road and Kadalur (from the countryside group)
    const T = LG.LX.TRAIN, R = LG.LX.RAIL, railY = t => lerp(R.ya, R.yb, clamp(t / R.len, 0, 1)), nx = -R.uz, nz = R.ux;   // the platform side (left of the line)
    const cst = (t, name) => ({ name, x: R.ax + R.ux * t + nx * 3.6, z: R.az + R.uz * t + nz * 3.6, y: railY(t) + 0.9, tx: R.ux, tz: R.uz, lx: nx, lz: nz, L: 40, tx0: R.ax + R.ux * t, tz0: R.az + R.uz * t,
      park: { x: R.ax + R.ux * (t + 6) - nx * 11, z: R.az + R.uz * (t + 6) - nz * 11, h: Math.atan2(R.ux, R.uz) } });
    const CL = { id: 'country', name: 'Country Line', frame: 'country', st: [cst(45, 'Pudur Road'), cst(R.len - 45, 'Kadalur')], coaches: 3, k: 1,
      stopped: () => T.wait > 0 ? (T.t < R.len / 2 ? 0 : 1) : -1, wait: () => T.wait, speed: () => T.v, dir: () => T.dir,
      next(){ return T.wait > 0 ? (T.t < R.len / 2 ? 1 : 0) : (T.dir > 0 ? 1 : 0); },
      dest(){ return this.st[this.next()].name; },
      eta(i){ const at = this.stopped(); if (at === i) return 0; const end = i === 0 ? 50 : R.len - 50, d = Math.abs(end - T.t); const goingThere = T.wait > 0 ? at !== i : (T.dir > 0) === (i === 1);
        return goingThere ? Math.max(0, T.wait) + d / 12 + 3 : Math.max(0, T.wait) + (R.len - 100 - d) / 12 + 16 + (R.len - 100) / 12; },
      bring(i){ T.t = i === 0 ? 50 : R.len - 50; T.v = 0; T.wait = 25; T.dir = i === 0 ? 1 : -1; },
      skip(){ if (T.wait > 0){ T.wait = 0.01; return; } T.t = (T.dir > 0 ? R.len - 50 : 50) - T.dir * 0.2; },
      carObj: () => T.mesh, fwdSign: () => T.dir,
      eye: { win: [1.56, 2.95, 2], door: [1.62, 2.6, 8.2], half: 1.46 }, zOff: k => [18.5, 0, -18.5][k] };
    LINES.push(CL);
    // you can stand on the country platforms too
    const cp = CL.st.map(s => ({ x: s.x, z: s.z, y: s.y, ux: R.ux, uz: R.uz }));
    GROUND_FNS.unshift((x, z, y) => { for (const P of cp){ const dx = x - P.x, dz = z - P.z; if (Math.abs(dx * P.ux + dz * P.uz) < 40 && Math.abs(dx * P.uz - dz * P.ux) < 2 && (y === undefined || y > P.y - 1.2)) return P.y; } return undefined; });
  }
  // where am I: on (or right next to) a platform?
  function stationNear(x, z, r){
    for (const L of LINES) for (let i = 0; i < L.st.length; i++){ const S = L.st[i], dx = x - S.x, dz = z - S.z, al = dx * S.tx + dz * S.tz, lat = dx * S.lx + dz * S.lz;
      if (Math.abs(al) < S.L + (r || 6) && lat > -3.5 - (r || 0) && lat < 12 + (r || 0)) return { L, i, S }; }
    return null;
  }
  MK.stationNear = stationNear;
  const fmtS = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function chime(){ blip(784, .35, 'sine'); setTimeout(() => blip(659, .35, 'sine'), 260); setTimeout(() => blip(523, .5, 'sine'), 520); }
  function clack(v){ if (!game.actx || game.muted) return; try { const A = game.actx, t = A.currentTime, src = A.createBufferSource(); src.buffer = noiseBuffer(); const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = A.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); src.connect(f); f.connect(g); toBus(g); src.start(t, Math.random()); src.stop(t + 0.09); } catch(e){} }
  function announce(main, sub){ chime(); banner(main, sub, 'var(--cyan)'); const m = $('adRideMsg'); if (m) m.textContent = sub ? main + ' · ' + sub : main; }

  /* the station panel */
  let stnOpen = null;
  function openStation(hit){
    if (game.state !== 'play') return; stnOpen = hit; if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; }
    game.state = 'station'; $('adStn').hidden = false; $('touch').hidden = true; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; renderStation(); stnOpen.t0 = performance.now();
  }
  function closeStation(){ $('adStn').hidden = true; if (game.state === 'station'){ game.state = 'play'; $('touch').hidden = !isTouch; } stnOpen = null; }
  function renderStation(){
    if (!stnOpen) return; const { L, i, S } = stnOpen, at = L.stopped() === i, others = L.st.filter((s, j) => j !== i).map(s => s.name);
    $('adStnKick').textContent = L.name + ' · platform 1'; $('adStnName').textContent = S.name;
    const rows = [];
    if (at) rows.push(`<div class="adRow on"><b>${L.name}</b><span>to ${L.dest()}</span><i>Waiting now · leaves in ${fmtS(L.wait())}</i></div>`);
    else rows.push(`<div class="adRow"><b>${L.name}</b><span>${L.st.length > 2 ? 'stops at ' + others.join(', ') : 'to ' + others[0]}</span><i>Next train in ${fmtS(L.eta(i))}</i></div>`);
    if (!game.onFoot) rows.push(`<div class="adNote">Your car comes too, on the goods wagon at the back.</div>`);
    if (game.heat > 0) rows.push(`<div class="adNote bad">Police are watching the station. Lose them first!</div>`);
    $('adStnList').innerHTML = rows.join('');
    $('adStnBoard').hidden = !at; $('adStnWait').hidden = at;
  }
  function canBoard(){
    if (game.heat > 0){ banner('POLICE ARE WATCHING', 'Lose the police before you take the train', 'var(--pink)'); return false; }
    if (game.mission){ banner('', 'Finish your mission first (X quits it)', 'var(--pink)'); return false; }
    if (MK.busy && MK.busy()){ banner('', 'Finish what you are doing first', 'var(--pink)'); return false; }
    return true;
  }
  function board(L, i){
    if (!canBoard()) return;
    const S = L.st[i];
    let car = null;
    if (!game.onFoot && game.player){ // park the car at the station; it travels with you
      game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); game.onFoot = true; car = game.player;
    } else if (game.player && Math.hypot(game.player.x - S.x, game.player.z - S.z) < 140) car = game.player;
    // the window seat looks out over the valley (the toy train circles the mountain with the drop on its right going up)
    MK.riding = { line: L, k: L.k, side: L.id === 'toy' ? -1 : 1, cam: 0, car, from: i, lastStop: i, warned: -1, t: 0, clackS: 0, orbit: 0 };
    game.ped.mesh.visible = false; game.ped.vx = game.ped.vz = 0; game.camShot = rideCam; setPrompt('');
    document.body.classList.add('adRiding'); $('adRide').hidden = false; $('adRideLine').textContent = L.name.toUpperCase(); showRideFrame();
    announce('ALL ABOARD!', 'Next stop: ' + L.st[L.next()].name); blip(988, .2, 'sine');
    ST.trainRides = (ST.trainRides || 0) + 1; gameEvent('trainride', { line: L.id, from: S.name });
  }
  function rideCam(realDt){
    const R = MK.riding; if (!R) return false;
    const L = R.line, car = L.carObj(R.k), d = L.fwdSign(), E = L.eye, zo = L.zOff ? L.zOff(R.k) : 0;
    car.updateMatrixWorld(true);
    if (R.cam <= 1){ const sd = R.cam === 0 ? R.side : -R.side;
      car.localToWorld(_rv.set(sd * E.win[0], E.win[1], zo + E.win[2])); car.localToWorld(_rv2.set(sd * (E.win[0] + 5), E.win[1] - 1.1, zo + E.win[2] + d * 1.2)); }
    else if (R.cam === 2){ const sd = R.side;
      car.localToWorld(_rv.set(sd * E.door[0], E.door[1], zo + d * E.door[2])); car.localToWorld(_rv2.set(sd * (E.door[0] + 0.9), E.door[1] - 0.6, zo + d * (E.door[2] + 14))); }
    else { R.orbit += realDt * 0.15; const a = Math.sin(R.orbit) * 0.95, r = 25;   // swings to and fro on the valley side, a little above the train
      car.localToWorld(_rv2.set(0, 2, zo)); car.localToWorld(_rv.set(R.side * Math.cos(a) * r, 11 + 3 * Math.sin(R.orbit * 0.6), zo + Math.sin(a) * r));
      const g = hasGround(_rv.x, _rv.z) ? groundAt(_rv.x, _rv.z) + 2.5 : 1; if (_rv.y < g) _rv.y = g; }
    const sp = L.speed(), sw = R.cam <= 2 ? Math.min(1, sp / 8) : 0;
    camera.position.copy(_rv); camera.position.y += Math.sin(game.time * 9.3) * 0.012 * sw; camera.position.x += Math.sin(game.time * 6.1) * 0.01 * sw;
    camera.lookAt(_rv2); return true;
  }
  const CAMS = ['WINDOW SEAT', 'WINDOW · OTHER SIDE', 'AT THE OPEN DOOR', 'OUTSIDE VIEW'];
  function showRideFrame(){ const R = MK.riding; const w = R && R.cam <= 1, dr = R && R.cam === 2;
    $('adWin').hidden = !w; $('adDoor').hidden = !dr; if (R){ $('adWin').dataset.k = R.line.frame; $('adDoor').dataset.k = R.line.frame; $('adDoor').dataset.s = R.side > 0 ? 'l' : 'r'; } }
  function rideCycleCam(){ const R = MK.riding; R.cam = (R.cam + 1) % 4; showRideFrame(); banner('', CAMS[R.cam]); }
  function rideSkip(){ const R = MK.riding; if (!R) return; R.line.skip(); blip(660, .1, 'triangle'); }
  function getOff(){
    const R = MK.riding; if (!R) return; const L = R.line, i = L.stopped();
    if (i < 0){ banner('', 'Wait for the next station · Skip ⏭ goes there now'); return; }
    const S = L.st[i], car = L.carObj(R.k); car.updateMatrixWorld(true); car.localToWorld(_rv.set(0, 0, L.zOff ? L.zOff(R.k) : 0));
    const al = clamp((_rv.x - S.x) * S.tx + (_rv.z - S.z) * S.tz, -S.L + 4, S.L - 4), x = S.x + S.tx * al + S.lx * 0.6, z = S.z + S.tz * al + S.lz * 0.6;
    Object.assign(game.ped, { x, z, y: S.y, gy: S.y, vy: 0, vx: 0, vz: 0, h: Math.atan2(S.lx, S.lz) }); game.ped.mesh.visible = true; game.onFoot = true;
    game.camShot = null; game.camH = game.ped.h; game.camDist = 6; game.camY = S.y + 2.6; game.camLookY = S.y + 1.4;
    MK.riding = null; document.body.classList.remove('adRiding'); $('adRide').hidden = true; $('adWin').hidden = true; $('adDoor').hidden = true;
    let msg = 'Thanks for riding the ' + L.name + '!';
    if (R.car && i !== R.from){ if (S.park){ Object.assign(R.car, { x: S.park.x, z: S.park.z, h: S.park.h, vx: 0, vz: 0, vy: 0 }); R.car.y = R.car.gy = groundAt(S.park.x, S.park.z); syncMesh(R.car, 0); msg = 'Your car came on the goods wagon. It is parked outside!'; }
      else msg = 'Your car is still at ' + L.st[R.from].name + ' station'; }
    banner(S.name.toUpperCase(), msg, 'var(--cyan)'); if (i !== R.from) addXP(60, 'Train ride');
    gameEvent('trainride', { line: L.id, to: S.name });
  }
  function endRide(){ if (!MK.riding) return; MK.riding = null; game.camShot = null; game.ped.mesh.visible = !!game.onFoot; document.body.classList.remove('adRiding'); $('adRide').hidden = true; $('adWin').hidden = true; $('adDoor').hidden = true; }
  MK.board = board; MK.getOff = getOff; MK.openStation = openStation;
  onHook('play', dt => {
    const R = MK.riding; if (!R) return;
    const L = R.line, car = L.carObj(R.k); car.updateMatrixWorld(true); car.localToWorld(_rv.set(0, 1.2, L.zOff ? L.zOff(R.k) : 0));
    game.ped.x = _rv.x; game.ped.z = _rv.z; game.ped.y = game.ped.gy = _rv.y - 1.2; game.ped.h = car.rotation.y + (L.fwdSign() < 0 ? PI : 0); game.ped.vx = game.ped.vz = 0;
    if (!game.onFoot){ endRide(); return; }
    game.camShot = rideCam; R.t += dt;
    const st = L.stopped();
    if (st !== R.lastStop){ if (st >= 0) announce(L.st[st].name.toUpperCase(), 'Doors open · F to get off here'); else { announce('Next station: ' + L.st[L.next()].name, 'Sit back and enjoy the view'); R.warned = -1; } R.lastStop = st; }
    if (st < 0 && R.warned !== L.next() && L.eta(L.next()) < 14){ R.warned = L.next(); announce('Arriving at ' + L.st[L.next()].name, 'Mind the gap!'); }
    // clickety-clack over the rail joints
    const sp = L.speed(); R.clackS += sp * dt; if (R.clackS > (L.id === 'toy' ? 9 : 13)){ R.clackS = 0; clack(Math.min(1, sp / 8)); setTimeout(() => clack(Math.min(1, sp / 8) * 0.8), 120); }
    if (game.mission){ if (st < 0) L.skip(); else { getOff(); return; } }
    const nxt = L.st[L.next()];
    $('adRideTo').textContent = st >= 0 ? 'At ' + L.st[st].name + ' · leaves in ' + fmtS(L.wait()) : 'to ' + L.dest() + ' · next: ' + nxt.name + ' ' + fmtS(L.eta(L.next()));
    $('adRideSpd').textContent = SET.mph ? Math.round(sp * 2.237) + ' mph' : Math.round(sp * 3.6) + ' km/h';
    $('adRideOff').classList.toggle('dim', st < 0);
  });
  onHook('frame', () => { if (stnOpen && game.state === 'station' && performance.now() % 500 < 40) renderStation(); });
  onHook('start', () => { endRide(); closeStation(); });
  // F, C, R and moving on foot behave differently while you ride
  {
    wrap('useAction', _use => function(){
      if (MK.riding){ getOff(); return; }
      if (game.state === 'play' && game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && game.mode === 'free'){
        const hit = stationNear(game.ped.x, game.ped.z); const near = findEnterable();
        if (hit && (!near || Math.hypot(near[0].x - game.ped.x, near[0].z - game.ped.z) > 3)){ openStation(hit); return; }
        if (MK.footMark){ const m = MK.footMark(); if (m && !near){ m.go(); return; } }
      }
      _use();
    });
    wrap('cycleCam', _cyc => function(){ if (MK.riding){ rideCycleCam(); return; } _cyc(); });
    wrap('resetCar', _rst => function(){ if (MK.riding) return; _rst(); });
    wrap('updatePed', _up => function(dt){
      if (MK.riding){ setPrompt(''); return; }
      _up(dt);
      if (game.state === 'play' && game.mode === 'free' && !findEnterable()){ const hit = stationNear(game.ped.x, game.ped.z); if (hit) setPrompt('F · ' + hit.S.name + ' station · ' + hit.L.name); else if (MK.footMark){ const m = MK.footMark(); if (m) setPrompt('F · ' + m.label); } }
    });
  }
  MARK_FINDERS.push((speed, f) => { if (game.mode !== 'free' || speed > 6 || MK.riding) return null; const hit = stationNear(f.x, f.z, 22); return hit ? { label: 'Take the train · ' + hit.S.name, go: () => openStation(hit) } : null; });
  addEventListener('keydown', e => {
    if (game.state === 'station' && stnOpen && !e.repeat && performance.now() - stnOpen.t0 > 250){ const c = keyCode(e.code); if (c === 'Escape' || c === 'KeyF' || c === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); closeStation(); } else if (c === 'Enter' || c === 'Space'){ e.preventDefault(); e.stopImmediatePropagation(); stnPrimary(); } return; }
    if (MK.riding && game.state === 'play' && !e.repeat && keyCode(e.code) === 'Space'){ e.preventDefault(); rideSkip(); }
  }, true);
  function stnPrimary(){ if (!stnOpen) return; const { L, i } = stnOpen; if (L.stopped() === i){ closeStation(); board(L, i); } else { L.bring(i); renderStation(); blip(880, .1, 'triangle'); banner('HERE IT COMES!', L.name + ' pulls in', 'var(--cyan)'); } }
  $('adStnBoard').onclick = () => stnPrimary(); $('adStnWait').onclick = () => stnPrimary(); $('adStnClose').onclick = () => closeStation();
  $('adRideCam').onclick = () => { if (MK.riding) rideCycleCam(); }; $('adRideSkip').onclick = () => rideSkip(); $('adRideOff').onclick = () => getOff();

  /* ---------- things to do up here: the Hairpin Climb time trial, the viewpoint photo hunt, and tea deliveries ---------- */
  const mkSave = () => game.save.mk || (game.save.mk = { best: 0, medal: 0, photos: [], teaN: 0, teaDone: 0, hunt: 0 });
  MK.photoHas = id => mkSave().photos.includes(id);
  const hud = (title, big, sub, small) => { const H = $('adTT'); H.hidden = false; $('adTTt').textContent = title; $('adTTb').textContent = big; $('adTTs').textContent = sub; $('adTTx').textContent = small || ''; };
  const hudOff = () => { $('adTT').hidden = true; };
  const secs = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  // --- the Hairpin Climb: from the foot of the bends to the top, against the clock ---
  const TTR = MK.ttr = { run: null, start: { i: MK.sLeg0 - 28 }, finS: GHAT.s[MK.sTop] + 18, medals: [240, 290, 360] };
  { const i = TTR.start.i; Object.assign(TTR.start, { x: GHAT.x[i], z: GHAT.z[i], y: GHAT.y[i], h: Math.atan2(GHAT.tx[i], GHAT.tz[i]) });
    const b = makeBeacon(0xffd166, 'HAIRPIN CLIMB'); b.position.set(TTR.start.x, TTR.start.y, TTR.start.z); b.visible = false; TTR.beacon = b;
    const fl = makeBeacon(0x9dff3a, 'FINISH'); let k = MK.sTop; while (k < GHAT.n - 1 && GHAT.s[k] < TTR.finS) k++; fl.position.set(GHAT.x[k], GHAT.y[k], GHAT.z[k]); fl.visible = false; TTR.finB = fl; }
  const hpDone = s => { let n = 0; for (let k = 1; k <= FACE.n; k++) if (MK['hpS' + k] + 12 <= s) n++; return n; };
  function startTrial(){
    const S = TTR.start; placePlayer(S.x, S.z, S.h); game.player.y = game.player.gy = S.y; syncMesh(game.player);
    TTR.run = { t: 0, count: 3.5, maxS: GHAT.s[S.i], off: 0 }; TTR.finB.visible = true; banner('HAIRPIN CLIMB', '21 hairpins to the top · get ready!', 'var(--gold)'); blip(660, .2, 'triangle');
  }
  function endTrial(ok){
    const R = TTR.run; TTR.run = null; TTR.finB.visible = false; hudOff(); if (!ok) return;
    const sv = mkSave(), t = R.t, m = t <= TTR.medals[0] ? 3 : t <= TTR.medals[1] ? 2 : t <= TTR.medals[2] ? 1 : 0, first = !sv.best, pb = !sv.best || t < sv.best;
    if (pb) sv.best = t; sv.medal = Math.max(sv.medal || 0, m);
    const pay = [500, 1500, 2500, 4000][m] + (first ? 2000 : 0); addCash(pay); addXP([150, 250, 400, 600][m], 'Hairpin Climb'); persist();
    banner(['FINISHED!', 'BRONZE!', 'SILVER!', 'GOLD!'][m] + ' ' + secs(t), (pb ? 'New best! ' : 'Best ' + secs(sv.best) + ' · ') + '+' + fmtR(pay), ['var(--ink)', '#e0a070', '#dfe6f0', 'var(--gold)'][m]);
    LG.HFX.sfx(m >= 2 ? 'cheer' : 'cash', 0.8); gameEvent('race', { kind: 'hairpin', time: t, medal: m });
  }
  // --- the photo hunt: a postcard from each of the five viewpoints ---
  let photoCam = null;
  function takePhoto(V){
    const sv = mkSave(), had = sv.photos.includes(V.id);
    if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; }
    const t0 = { t: 0, done: false };
    photoCam = realDt => { t0.t += realDt; const y = V.y + 2.2; camera.position.set(V.x - V.ux * 3, y, V.z - V.uz * 3); camera.lookAt(V.x + V.ux * 100, y - 28, V.z + V.uz * 100);
      if (t0.t > 0.7 && !t0.done){ t0.done = true; MK.snapReq = V; }
      if (t0.t > 1.6){ photoCam = null; if (game.camShot === photoFn) game.camShot = null; } return true; };
    game.camShot = photoFn;
    if (!had){ sv.photos.push(V.id); const n = sv.photos.length; addCash(1000); addXP(150, 'Viewpoint photo'); setTimeout(() => banner('PHOTO ' + n + ' / ' + VPS.length, V.name + ' · +' + fmtR(1000), 'var(--cyan)'), 900);
      if (n === VPS.length && !sv.hunt){ sv.hunt = 1; setTimeout(() => { banner('PHOTO HUNT DONE!', 'All five viewpoints · +' + fmtR(10000), 'var(--gold)'); addCash(10000); addXP(1200, 'Photo hunt'); LG.HFX.sfx('cheer', 0.8); }, 3200); } persist(); }
    else setTimeout(() => banner('', 'Another lovely photo of ' + V.name), 900);
  }
  const photoFn = realDt => photoCam ? photoCam(realDt) : false;
  { // a snapshot right after the picture is drawn, with a postcard caption, into your Photos
    const _r = post.render;
    post.render = function(sc, cam, thr){
      const out = _r.call(this, sc, cam, thr);
      if (MK.snapReq && sc === scene){ const V = MK.snapReq; MK.snapReq = null;
        try { const src = renderer.domElement, W = 480, H = Math.round(W * src.height / src.width), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(src, 0, 0, W, H);
          const b = Math.round(H * 0.13); g.fillStyle = 'rgba(251,246,238,.92)'; g.fillRect(0, H - b, W, b); g.fillStyle = '#2a4a7a'; g.font = `700 ${Math.round(b * 0.5)}px Teko, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MUKIL MALAI · ' + V.name.toUpperCase(), W / 2, H - b / 2);
          if (!game.save.photos) game.save.photos = []; game.save.photos.unshift({ d: c.toDataURL('image/jpeg', 0.72), t: Date.now() }); game.save.photos.length = Math.min(game.save.photos.length, 8); ST.photos = (ST.photos || 0) + 1; persist(); } catch(e){}
        $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 160); blip(2400, .04, 'square'); setTimeout(() => blip(1200, .06, 'square'), 70); }
      return out;
    };
  }
  // --- tea deliveries from the factory ---
  const JOB = MK.job = { on: null };
  const teaDests = () => { const sh = (MK.shops || []).find(s => s.label === 'HILL TEA HOUSE') || { x: SQ.x, z: SQ.z }, bi = nearI(BAZ, sh.x, sh.z), D = LG.LX.DHABA;
    return [{ name: 'Hill Tea House', sub: 'on Bazaar Street', x: BAZ.x[bi], z: BAZ.z[bi], pay: 1500, time: 150 },
      { name: 'Malaiyadi Station', sub: 'down all 21 hairpins', x: FOOT.x[FOOT.n - 1], z: FOOT.z[FOOT.n - 1], pay: 4500, time: 330 },
      { name: 'Anna Tea Stall', sub: 'on the South Expressway', x: D.cx, z: D.cz, pay: 8000, time: 560 }]; };
  function startTea(){
    const sv = mkSave(), D = teaDests()[sv.teaN % 3]; sv.teaN++; persist();
    const b = makeBeacon(0x9dff3a, 'TEA'); b.position.set(D.x, groundAt(D.x, D.z), D.z);
    JOB.on = { D, b, t: D.time, hp: 100, lastSp: 0, cool: 0 }; setWaypoint({ x: D.x, z: D.z, name: D.name });
    banner('TEA DELIVERY', 'Take the tea crates to ' + D.name + ' · drive gently!', 'var(--gold)'); blip(660, .15, 'triangle');
  }
  function endTea(ok){
    const J = JOB.on; if (!J) return; JOB.on = null; scene.remove(J.b); hudOff(); if (game.waypoint && game.waypoint.name === J.D.name) setWaypoint(null); if (!ok) return;
    const late = J.t < 0, pay = Math.round(J.D.pay * J.hp / 100 * (late ? 0.5 : 1) / 10) * 10; addCash(pay); addXP(late ? 80 : 220, 'Tea delivery'); mkSave().teaDone++; persist();
    banner(late ? 'DELIVERED (LATE)' : 'TEA DELIVERED!', Math.round(J.hp) + '% of the tea is fine · +' + fmtR(pay), 'var(--gold)'); LG.HFX.sfx('cash', 0.8);
  }
  MK.busy = () => !!(TTR.run || JOB.on);
  // F spots: start line, factory bay, viewpoints (in a car) ...
  MARK_FINDERS.push((speed, f) => {
    if (game.mode !== 'free' || MK.riding || !inBox(f.x, f.z) && !JOB.on) return null;
    const sv = mkSave();
    if (!TTR.run && !JOB.on && Math.hypot(f.x - TTR.start.x, f.z - TTR.start.z) < 14) return { label: 'Hairpin Climb · time trial' + (sv.best ? ' · best ' + secs(sv.best) : ''), go: startTrial };
    if (!TTR.run && !JOB.on && Math.hypot(f.x - FAC.bay.x, f.z - FAC.bay.z) < 16) return { label: 'Tea delivery job', go: startTea };
    for (const V of VPS) if (Math.hypot(f.x - V.x, f.z - V.z) < 15) return { label: 'Take a photo · ' + V.name + (MK.photoHas(V.id) ? ' ✓' : ' (' + sv.photos.length + '/' + VPS.length + ')'), go: () => takePhoto(V) };
    return null;
  });
  // ... and on foot
  MK.footMark = () => { if (game.mode !== 'free' || !inBox(game.ped.x, game.ped.z)) return null; for (const V of VPS) if (Math.hypot(game.ped.x - V.x, game.ped.z - V.z) < 15) return { label: 'Take a photo · ' + V.name + (MK.photoHas(V.id) ? ' ✓' : ''), go: () => takePhoto(V) }; return null; };
  onHook('play', dt => {
    const near = game.mode === 'free' && !TTR.run && Math.hypot(camera.position.x - TTR.start.x, camera.position.z - TTR.start.z) < 700; TTR.beacon.visible = near;
    if (TTR.run){ const R = TTR.run;
      if (game.onFoot || game.mode !== 'free'){ banner('', 'Hairpin Climb stopped', 'var(--pink)'); endTrial(false); return; }
      if (R.count > 0){ const prev = Math.ceil(R.count); R.count -= dt; game.player.vx = game.player.vz = 0; const n = Math.ceil(R.count); if (n !== prev){ if (n > 0){ banner(String(n), 'Hairpin Climb', 'var(--gold)'); blip(440, .15, 'square'); } else { banner('GO!', 'Climb all 21 hairpins!', 'var(--cyan)'); blip(880, .3, 'triangle'); } }
        hud('HAIRPIN CLIMB', secs(0), 'Hairpin 0 / ' + FACE.n, mkSave().best ? 'Best ' + secs(mkSave().best) : 'Gold under ' + secs(TTR.medals[0])); return; }
      R.t += dt; const q = roadAt(game.player.x, game.player.z, game.player.y + 0.8);
      if (q && q.R === GHAT){ R.off = 0; if (q.s > R.maxS && q.s < R.maxS + 60) R.maxS = q.s; } else R.off += dt;
      if (R.off > 7){ banner('OFF THE ROAD', 'Try the Hairpin Climb again', 'var(--pink)'); endTrial(false); return; }
      const n = hpDone(R.maxS); if (n !== R.n){ if (R.n !== undefined && n > R.n) blip(990, .08, 'triangle'); R.n = n; }
      hud('HAIRPIN CLIMB', secs(R.t), 'Hairpin ' + n + ' / ' + FACE.n, mkSave().best ? 'Best ' + secs(mkSave().best) : 'Gold under ' + secs(TTR.medals[0]));
      if (R.maxS >= TTR.finS) endTrial(true);
    }
    if (JOB.on){ const J = JOB.on; J.t -= dt; J.cool -= dt;
      if (!game.onFoot && game.player){ const sp = Math.hypot(game.player.vx, game.player.vz), drop = J.lastSp - sp; if (drop > 6 && J.cool <= 0){ J.hp = Math.max(0, J.hp - drop * 2.2); J.cool = 0.6; banner('', 'Careful! The tea crates rattled · ' + Math.round(J.hp) + '%', 'var(--pink)'); } J.lastSp = sp; }
      const f = focus(), d = Math.hypot(f.x - J.D.x, f.z - J.D.z);
      hud('TEA → ' + J.D.name.toUpperCase(), J.t >= 0 ? secs(J.t) : 'LATE', 'Tea crates ' + Math.round(J.hp) + '%', Math.round(d) + ' m · ' + J.D.sub);
      if (d < 13 && !game.onFoot && Math.hypot(game.player.vx, game.player.vz) < 6) endTea(true);
    }
  });
  addEventListener('keydown', e => { if (game.state !== 'play' || e.repeat || keyCode(e.code) !== 'KeyX') return; if (JOB.on){ banner('', 'Tea delivery cancelled'); endTea(false); } if (TTR.run){ banner('', 'Hairpin Climb stopped'); endTrial(false); } });
  onHook('start', () => { if (TTR.run) endTrial(false); if (JOB.on) endTea(false); });

  /* ---------- a Places tile in the menu ---------- */
  {
    const b = document.createElement('button'); b.className = 'mt'; b.id = 'adMukil'; b.dataset.ic = 'hills'; b.title = 'Mukil Malai: a cool, misty hill town up 21 hairpin bends, with a toy train, tea gardens and viewpoints'; b.textContent = 'Mukil Malai hills';
    const t = document.querySelector('#menu .mPlaces .mtiles'); if (t) t.append(b);
    b.onclick = () => { startMode('free'); placePlayer(SQ.x - 4, SQ.z - 34, PI); game.player.y = game.player.gy = groundAt(SQ.x - 4, SQ.z - 34); syncMesh(game.player); banner('MUKIL MALAI', 'Cool hills · toy train · tea gardens · 5 viewpoints', '#bfe3ff'); };
    const t2 = document.createElement('button'); t2.className = 'mt'; t2.id = 'adToy'; t2.dataset.ic = 'hills'; t2.title = 'Ride the Mukil toy train up the mountain from Malaiyadi'; t2.textContent = 'Toy train ride';
    if (t) t.append(t2);
    t2.onclick = () => { startMode('free'); const S = TST[0], P = S.park; placePlayer(P.x, P.z, P.h); game.player.vx = game.player.vz = 0; parked.push(game.player); game.onFoot = true; const L = LINES[0].st[0];
      Object.assign(game.ped, { x: L.x + L.lx * 0.8, z: L.z + L.lz * 0.8, y: L.y, gy: L.y, h: Math.atan2(-L.lx, -L.lz), vx: 0, vz: 0, vy: 0 }); game.ped.mesh.visible = true; game.camH = game.ped.h;
      banner('MALAIYADI STATION', 'Press F on the platform to take the toy train', '#bfe3ff'); };
  }
  if (isTouch){ $('adRideCam').textContent = 'Camera'; $('adRideSkip').textContent = 'Skip ⏭'; $('adRideOff').textContent = 'Get off'; }

  /* ---------- weld every map square's pieces into one mesh per material ---------- */
  MK.near = [];
  for (const [key, b] of BK) for (const [mat, G] of b){
    if (!G.p.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
    if (G.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); if (G.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.updateMatrix();
    m.castShadow = mat === vcMat; m.receiveShadow = true; scene.add(m);
    const c = g.boundingSphere.center; MK.near.push({ o: m, x: c.x, z: c.z, r: g.boundingSphere.radius, d: mat === roadMat ? 1500 : mat === ATL.mat ? 520 : mat === townWin ? 1000 : 1250 });
  }
  BK.clear(); TPL.clear();
  // every object of mine (for counting draw calls in tests)
  MK.mine = () => { const S = new Set([MK.farMesh, ...MK.tiles, ...MK.near.map(N => N.o), MK.cloudSea, MK.boats.im, MK.pickers.im, TTR.beacon, TTR.finB]); for (const c of TT.cars) c.traverse(o => S.add(o));
    const geos = new Set([PINE.attributes.position, EUC.attributes.position, MK.teaGeo.attributes.position, MK.rockGeo.attributes.position]); scene.traverse(o => { if (o.geometry && o.geometry.attributes.position && geos.has(o.geometry.attributes.position)) S.add(o); if (o.isSprite && o.material.map === MK.mistTex) S.add(o); if (o.isPoints && o.material.map === glowTex && o.geometry.attributes.position.count === MK.lamps.length) S.add(o); }); return S; };
  // the old painted hills in the west sit where the real mountain is now: hide them when you are close
  MK.backdrop = scene.children.filter(o => o.isMesh && o.material === mountainMat && inBox(o.position.x, o.position.z));
  for (const m of MK.backdrop) m.visible = false;
  // from far away (the city, the countryside) the hills are one coarse mesh, without their trees, houses and roads
  MK.near.push({ o: MK.lakeMesh, x: LK.x, z: LK.z, r: 130, d: 1600 });
  let farOn = null, fadeMine = null, nearT = 0;
  onHook('frame', (realDt) => {
    const cx = camera.position.x, cz = camera.position.z, dOut = Math.max(LB.x0 - cx, cx - LB.x1, LB.z0 - cz, cz - LB.z1, 0), far = farOn ? dOut > 230 : dOut > 270;
    if (!fadeMine){ const mine = new Set([PINE.attributes.position, EUC.attributes.position, MK.teaGeo && MK.teaGeo.attributes.position, MK.rockGeo && MK.rockGeo.attributes.position].filter(Boolean));
      fadeMine = fadeParts.filter(f => f.o.geometry && mine.has(f.o.geometry.attributes.position)).map(f => ({ f, d: f.maxD })); }
    if (far !== farOn){ farOn = far; MK.farMesh.visible = far; for (const m of MK.tiles) m.visible = !far; for (const F of fadeMine) F.f.maxD = far ? 1 : F.d; nearT = 0; }
    nearT -= realDt; if (nearT > 0) return; nearT = 0.25;
    for (const N of MK.near) N.o.visible = !far && Math.hypot(N.x - cx, N.z - cz) - N.r < N.d;
  });
  }
}
