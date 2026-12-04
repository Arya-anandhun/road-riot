// @ts-nocheck — converted from src/legacy/470-V-rally-country.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_BOXES, GROUND_FNS, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, RESET_FNS, SET, ST, SURF_FNS, clamp, fmt, fmtR, game, gameEvent, lerp, onHook, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/470-V-rally-country.js used to run (src/modules/index.ts) */
export const slot = '470-V-rally-country';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly RLY: any;
  }
}

export function init(): void {
  const { GFX_HIGH, renderer, scene, camera, makeWaterMat, groundAt, makeBeacon, freeObj, paintGeo, SURF, vFr,
    wallBounce, syncMesh, persist, statsFor, ord, hash3, isTouch, toBus, sfxOsc, blip, banner, addCash, setHeat,
    placePlayer, startMode, openMenu, resume, mergeGeos, setWaypoint, WM, wmC, rearWheel, keyCode, keyName, addXP,
    specOf, ahGate } = LG;
  provide({ get RLY(){ return RLY; } });
  // ---
  /*@@JS_V@@*/
  // ===== group V: Rally Country. Gravel stage rallies on new land west of the countryside =====
  // Rally Country is new land west of the countryside (x -3450..-2600, z 560..2965), with its own height grid, four stage
  // roads and a gravel service road joining them. Drive in through the gate in the countryside's west fence (head west
  // from Pudur village), or start a stage from the menu. Each stage is a time trial against three rivals' split times,
  // with a co-driver calling the turns ahead (worked out from the road's shape), loose gravel that slides, dust and jumps.
  const RLY = { run: null, sky: null, near: -1, visT: 0, voice: null, champ: null, last: null, where: false, roads: [], stages: [], meshes: [], pingT: 0 };
  {
    const R_ = RLY;
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function rvn(x, z, sd){ const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = hash3(i, j, sd), b = hash3(i + 1, j, sd), c = hash3(i, j + 1, sd), d = hash3(i + 1, j + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
    let rs = 4711; const rr = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };   // own seeded random: the same land every time

    /* ---------- the land ---------- */
    const LB = { x0: -3450, x1: -2600, z0: 560, z1: 2965 };            // where you can drive
    const MB = { x0: -3672, x1: -2376, z0: 336, z1: 3000, gs: 8 };       // the ground mesh (hills round the edge go past the land)
    const NX = (MB.x1 - MB.x0) / MB.gs + 1, NZ = (MB.z1 - MB.z0) / MB.gs + 1;
    const inMesh = (x, z) => x > MB.x0 && x < MB.x1 && z > MB.z0 && z < MB.z1 && (x < -2600 || z < 1200);
    const inLand = (x, z) => x > LB.x0 && x < LB.x1 && z > LB.z0 && z < LB.z1;
    R_.LB = LB; R_.inLand = inLand;
    // the four stage areas, north to south: red hills, dusty bowl, monsoon creek, teak forest
    function bandW(z){ const a = ss(1140, 1240, z), b = ss(1750, 1850, z), c = ss(2350, 2450, z); return [1 - a, a * (1 - b), b * (1 - c), c]; }
    const ridgeP = d => ss(-70, 30, d) * (1 - ss(130, 215, d));
    function nat(x, z){
      const [wr, ws, wm, wf] = bandW(z);
      const n1 = rvn(x / 260 + 3.3, z / 260 + 1.7, 91), n2 = rvn(x / 110 + 7.1, z / 110 + 4.4, 92), n3 = rvn(x / 45 + 2.2, z / 45 + 8.8, 93);
      const rg = 1 - Math.abs(2 * rvn(x / 150 + 5.5, z / 150 + 2.5, 94) - 1);
      let h = wr * (3 + 22 * rg * rg + 7 * n2 + 2 * n3) + ws * (2 + 10 * n1 + 4 * n2 + n3) + wm * (0.8 + 2.2 * n1 + 0.7 * n3) + wf * (2 + 7 * n1 + 3 * n2 + n3);
      const we = 1 - ss(900, 1080, z), dW = LB.x0 - x, dN = LB.z0 - z, dE = x - LB.x1;
      const edge = Math.max(dW, dN, we > 0.01 ? dE - (1 - we) * 300 : -1e9);
      h *= (1 - ss(-60, 40, edge)) * (x > -2600 ? 0 : 1);
      h += (36 + 18 * n1) * Math.max(ridgeP(dW), ridgeP(dN), we * ridgeP(dE));
      return h * (1 - ss(2905, 2985, z));
    }

    /* ---------- roads: a gravel service road down the east side, four stages off it, and the creek ---------- */
    const STAGES = [
      { id: 'ridge', cal: 1.22, name: 'Red Ridge', sub: 'Red dirt hills · crests and big jumps', day: 0.5, rain: 0, col: 0xa8573a, dust: [0.95, 0.66, 0.52], surf: { mu: 0.7, roll: 0.6, name: 'red dirt' }, jumps: [0.2, 0.47, 0.8], splash: [], crests: [0.33, 0.62, 0.9],
        pts: [[-2670, 1140], [-2760, 1150], [-2900, 1130], [-3060, 1150], [-3220, 1120], [-3330, 1060], [-3290, 990], [-3150, 1000], [-3000, 970], [-2860, 990], [-2760, 960], [-2780, 890], [-2920, 860], [-3080, 880], [-3240, 850], [-3340, 790], [-3300, 715], [-3160, 700], [-3000, 720], [-2860, 690], [-2760, 700], [-2670, 680]] },
      { id: 'dust', cal: 1.16, name: 'Sunset Dust Bowl', sub: 'Fast, dry and dusty · sunset', day: 0.755, rain: 0, col: 0xc99a62, dust: [0.98, 0.86, 0.66], surf: { mu: 0.64, roll: 0.55, name: 'dust' }, jumps: [0.56], splash: [], crests: [0.15, 0.3, 0.72, 0.88],
        pts: [[-2670, 1230], [-2800, 1245], [-2980, 1225], [-3150, 1260], [-3300, 1240], [-3360, 1300], [-3300, 1370], [-3120, 1390], [-2950, 1360], [-2800, 1390], [-2730, 1450], [-2800, 1510], [-2980, 1520], [-3160, 1500], [-3320, 1540], [-3350, 1610], [-3260, 1670], [-3080, 1690], [-2900, 1660], [-2760, 1700], [-2670, 1720]] },
      { id: 'mud', cal: 1.08, name: 'Monsoon Mudbath', sub: 'Rain, mud and a river to splash across', day: 0.6, rain: 1, col: 0x6a5238, dust: [0.36, 0.27, 0.18], surf: { mu: 0.55, roll: 1.1, name: 'mud' }, jumps: [], splash: [0.17, 0.83], crests: [0.6],
        pts: [[-2670, 1810], [-2800, 1825], [-2980, 1805], [-3150, 1835], [-3300, 1825], [-3360, 1890], [-3300, 1950], [-3140, 1965], [-2980, 1945], [-2850, 1970], [-2760, 2010], [-2740, 2080], [-2790, 2160], [-2950, 2190], [-3120, 2170], [-3290, 2200], [-3360, 2260], [-3290, 2320], [-3120, 2335], [-2950, 2310], [-2790, 2330], [-2670, 2340]] },
      { id: 'forest', cal: 1.25, name: 'Teak Forest Run', sub: 'Gravel through the trees and the farms', day: 0.36, rain: 0, col: 0x9a9082, dust: [0.9, 0.86, 0.78], surf: { mu: 0.66, roll: 0.55, name: 'gravel' }, jumps: [0.66], splash: [], crests: [0.25, 0.45, 0.86],
        pts: [[-2670, 2400], [-2800, 2420], [-2960, 2400], [-3140, 2430], [-3300, 2420], [-3360, 2490], [-3290, 2550], [-3130, 2560], [-2990, 2530], [-2850, 2560], [-2760, 2620], [-2800, 2690], [-2960, 2700], [-3140, 2690], [-3300, 2730], [-3350, 2800], [-3270, 2860], [-3100, 2880], [-2930, 2860], [-2780, 2890], [-2670, 2880]] },
    ];
    const RIVALS = [['Kaveri Kannan', 0x5ef2ff], ['Dusty Durga', 0xffd166], ['Gravel Gopal', 0xff4fa3], ['Mudguard Mani', 0x9dff3a], ['Pebble Priya', 0xffb08a], ['Sliding Siva', 0xb48cff]];
    const GRAVEL = { mu: 0.66, roll: 0.55, name: 'gravel' };
    const CREEK_PTS = [[-3150, 2112], [-3020, 2096], [-2880, 2074], [-2760, 2070], [-2690, 2062], [-2640, 2060]];
    const creekY = (LG.LX && LG.LX.terrH ? LG.LX.terrH(-2600, 2060) : 0) + 0.95;

    function mkPath(pts, step){
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const n = Math.ceil(curve.getLength() / step), P = curve.getSpacedPoints(n), N = P.length;
      const R = { n: N, x: new Float32Array(N), z: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N), s: new Float32Array(N), pin: new Float32Array(N).fill(NaN) };
      let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); R.x[i] = p.x; R.z[i] = p.z; R.s[i] = s; });
      for (let i = 0; i < N; i++){ const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1; R.tx[i] = dx / l; R.tz[i] = dz / l; }
      R.len = s; return R;
    }
    const sIdx = (R, s) => { let lo = 0, hi = R.n - 1; s = clamp(s, 0, R.len); while (hi - lo > 1){ const m = (lo + hi) >> 1; if (R.s[m] <= s) lo = m; else hi = m; } return lo; };
    const nearI = (R, x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < R.n; i++){ const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } } return bi; };
    // the height along a road: the ground averaged across the road, smoothed, never steeper than grade g, pins kept
    function profile(R, win, g){
      for (let i = 0; i < R.n; i++){ let h = 0; for (const o of [-1, 0, 1]) h += nat(R.x[i] + R.tz[i] * o * R.half, R.z[i] - R.tx[i] * o * R.half); R.y[i] = isNaN(R.pin[i]) ? h / 3 : R.pin[i]; }
      const a = new Float32Array(R.n), w = Math.max(1, Math.round(win / 2));
      for (let p = 0; p < 3; p++){
        let acc = 0; const pre = new Float64Array(R.n + 1); for (let i = 0; i < R.n; i++){ acc += R.y[i]; pre[i + 1] = acc; }
        for (let i = 0; i < R.n; i++){ const lo = Math.max(0, i - w), hi = Math.min(R.n - 1, i + w); a[i] = (pre[hi + 1] - pre[lo]) / (hi - lo + 1); }
        for (let i = 0; i < R.n; i++) R.y[i] = isNaN(R.pin[i]) ? a[i] : R.pin[i];
      }
      for (let p = 0; p < 4; p++){
        for (let i = 1; i < R.n; i++){ const d = (R.s[i] - R.s[i - 1]) * g; if (isNaN(R.pin[i])) R.y[i] = clamp(R.y[i], R.y[i - 1] - d, R.y[i - 1] + d); }
        for (let i = R.n - 2; i >= 0; i--){ const d = (R.s[i + 1] - R.s[i]) * g; if (isNaN(R.pin[i])) R.y[i] = clamp(R.y[i], R.y[i + 1] - d, R.y[i + 1] + d); }
      }
      for (let i = 0; i < R.n; i++) R.y[i] = Math.max(R.y[i], creekY - 0.35);
    }
    const CREEK = mkPath(CREEK_PTS, 4);
    const creekD = (x, z) => { if (x < -3175 || x > -2600 || z < 2030 || z > 2150) return 1e9; let bd = 1e9; for (let i = 0; i < CREEK.n; i += 2){ const d = (x - CREEK.x[i]) ** 2 + (z - CREEK.z[i]) ** 2; if (d < bd) bd = d; } return Math.sqrt(bd); };

    // service road from the north end to the coast, and a spur east to the gate in the countryside fence
    const SVC = mkPath([[-2672, 640], [-2665, 900], [-2676, 1200], [-2668, 1500], [-2673, 1800], [-2666, 2100], [-2672, 2400], [-2667, 2700], [-2670, 2925]], 2);
    SVC.half = 4.4; SVC.kind = 'svc'; SVC.surf = GRAVEL; SVC.col = 0x9a9082;
    { const i = nearI(SVC, -2666, 2066); for (let k = -5; k <= 5; k++) if (SVC.pin[i + k] !== undefined) SVC.pin[i + k] = creekY - 0.3; }
    profile(SVC, 30, 0.1);
    const GATE = { x: -2604, z: 1300 };
    const SPUR = mkPath([[SVC.x[nearI(SVC, -2670, 1300)], 1300], [-2640, 1301], [-2601, 1300]], 2); SPUR.half = 4.2; SPUR.kind = 'svc'; SPUR.surf = GRAVEL; SPUR.col = 0x9a9082;
    SPUR.pin[0] = SVC.y[nearI(SVC, -2670, 1300)]; SPUR.pin[SPUR.n - 1] = LG.LX ? LG.LX.terrH(-2600, 1300) + 0.05 : 0; profile(SPUR, 10, 0.08);
    R_.roads.push(SVC, SPUR);

    // long straight legs get gentle wiggles in between, so there is always a bend to read
    const wiggle = pts => { const out = [pts[0]];
      for (let k = 1; k < pts.length; k++){ const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 100);
        for (let m = 1; m <= n && k > 1 && k < pts.length - 1; m++){ const t = m / (n + 1), o = (m % 2 ? 1 : -1) * (8 + rr() * 11); out.push([ax + (bx - ax) * t - (bz - az) / L * o, az + (bz - az) * t + (bx - ax) / L * o]); }
        out.push(pts[k]); }
      return out; };
    for (const S of STAGES){
      const R = mkPath(wiggle(S.pts), 2); R.half = 4.2; R.kind = 'stage'; R.surf = S.surf; R.col = S.col; R.st = S; S.R = R;
      // both ends sit on the service road
      const ia = nearI(SVC, R.x[0], R.z[0]), ib = nearI(SVC, R.x[R.n - 1], R.z[R.n - 1]);
      for (let i = 0; i < R.n; i++){ if (R.s[i] < 12) R.pin[i] = SVC.y[ia]; if (R.s[i] > R.len - 12) R.pin[i] = SVC.y[ib]; }
      // a ford where the stage crosses the creek
      for (let i = 0; i < R.n; i++) if (creekD(R.x[i], R.z[i]) < 12) R.pin[i] = creekY - 0.32;
      profile(R, 26, 0.15);
      // features at fractions of the stage, each moved to the nearest straight bit
      const straightAt = (f, back, fwd) => { let best = f * R.len, bc = 1e9; for (let s = f * R.len - 140; s <= f * R.len + 140; s += 6){ if (s < 120 || s > R.len - 120) continue; let c = 0; const i0 = sIdx(R, s - (back || 30)), i1 = sIdx(R, s + (fwd || 30)); for (let i = i0; i < i1; i += 2) c += Math.abs(R.tx[i] * R.tz[i + 2] - R.tz[i] * R.tx[i + 2]); c += Math.abs(s - f * R.len) * 0.0003; if (c < bc){ bc = c; best = s; } } return best; };
      S.jump = S.jumps.map(f => { const s = straightAt(f, 40, 80); return { s, lip: s, h: 1.7, L: 16, grade: 0 }; });
      S.crest = S.crests.map(f => ({ s: straightAt(f), h: 1.1, L: 26 }));
      S.water = S.splash.map(f => ({ s: straightAt(f), L: 18, d: 0.45 }));
      for (const J of S.jump){ for (let i = 0; i < R.n; i++){ const u = (R.s[i] - (J.s - J.L)) / J.L; if (u > 0 && u <= 1) R.y[i] += J.h * Math.pow(u, 1.6); else if (u > 1 && u < 1 + 5 / J.L){ const t = (u - 1) * J.L / 5; R.y[i] += J.h * (1 - t) * (1 - t); } }
        J.grade = J.h * 1.6 / J.L + (R.y[sIdx(R, J.s - J.L)] - R.y[sIdx(R, J.s - J.L - 10)]) / 10; }
      for (const C of S.crest) for (let i = 0; i < R.n; i++){ const u = (R.s[i] - C.s) / (C.L / 2); if (Math.abs(u) < 1) R.y[i] += C.h * (1 - u * u) * (1 - u * u); }
      for (const W of S.water){ W.y = R.y[sIdx(R, W.s)]; const ib2 = sIdx(R, W.s); W.x = R.x[ib2]; W.z = R.z[ib2]; for (let i = 0; i < R.n; i++){ const u = (R.s[i] - W.s) / (W.L / 2); if (Math.abs(u) < 1) R.y[i] -= W.d * (1 + Math.cos(u * Math.PI)) / 2; } }
      S.ford = []; { let inF = false; for (let i = 0; i < R.n; i++){ const f = creekD(R.x[i], R.z[i]) < 9; if (f && !inF) S.ford.push({ s: R.s[i], x: R.x[i], z: R.z[i] }); inF = f; } }
      // splits at a quarter, half and three quarters; the start line 30 m in, the finish 40 m before the service road
      S.s0 = 30; S.s1 = R.len - 40; S.len = S.s1 - S.s0;
      S.splits = [0.25, 0.5, 0.75].map(f => S.s0 + S.len * f);
      R_.roads.push(R); R_.stages.push(S);
    }

    /* ---------- the height grid: natural hills, the creek bed, the roads carved in, matched to the countryside at the seam ---------- */
    const GH = new Float32Array(NX * NZ), GK = new Uint8Array(NX * NZ);   // 0 ground, 1 verge, 2 creek bed
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) GH[j * NX + i] = nat(MB.x0 + i * MB.gs, MB.z0 + j * MB.gs);
    {
      const vAt = (x, z) => [Math.round((x - MB.x0) / MB.gs), Math.round((z - MB.z0) / MB.gs)];
      // the creek: a bed a metre under the water, banks sloping down to it
      for (let k = 0; k < CREEK.n; k++){ const [ci, cj] = vAt(CREEK.x[k], CREEK.z[k]);
        for (let j = cj - 4; j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++){ if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const v = j * NX + i, d = Math.hypot(MB.x0 + i * MB.gs - CREEK.x[k], MB.z0 + j * MB.gs - CREEK.z[k]);
          const bed = creekY - 1.0 * (1 - ss(4, 9, d)); GH[v] = Math.min(GH[v], lerp(bed, GH[v], ss(6, 30, d))); if (d < 8) GK[v] = 2; } }
      const W = new Float32Array(NX * NZ), Y = new Float32Array(NX * NZ);
      for (const R of R_.roads){ const fl = R.half + 5, rad = fl + 16;
        for (let k = 0; k < R.n; k++){ const [ci, cj] = vAt(R.x[k], R.z[k]), m = Math.ceil(rad / MB.gs);
          for (let j = cj - m; j <= cj + m; j++) for (let i = ci - m; i <= ci + m; i++){ if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
            const v = j * NX + i, d = Math.hypot(MB.x0 + i * MB.gs - R.x[k], MB.z0 + j * MB.gs - R.z[k]), w = 1 - ss(fl, rad, d);
            if (w > W[v]){ W[v] = w; Y[v] = R.y[k] - 0.1; } if (d < R.half + 2.5) GK[v] = 1; } } }
      for (let v = 0; v < NX * NZ; v++) if (W[v] > 0) GH[v] = lerp(GH[v], Y[v], W[v]);
      // the seam with the countryside: exactly its heights on the shared line, blending in over 60 m
      if (LG.LX && LG.LX.terrH) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++){
        const x = MB.x0 + i * MB.gs, z = MB.z0 + j * MB.gs, v = j * NX + i;
        if (z >= 1200 && x >= -2660){ const w = ss(-2660, -2600, x); if (W[v] < 0.5 || x >= -2600) GH[v] = lerp(GH[v], LG.LX.terrH(Math.max(x, -2600), z), w); }
        if (x > -2600 && z >= 1140){ GH[v] = lerp(GH[v], LG.LX.terrH(x, 1200), ss(1140, 1200, z)); }
      }
    }
    function terr(x, z){
      const fx = clamp((x - MB.x0) / MB.gs, 0, NX - 1.0001), fz = clamp((z - MB.z0) / MB.gs, 0, NZ - 1.0001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
      const h00 = GH[k], h10 = GH[k + 1], h01 = GH[k + NX], h11 = GH[k + NX + 1];
      return u >= v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
    }
    R_.terr = terr;

    /* ---------- finding the road under you (16 m hash of road samples) ---------- */
    const RC = 16, RH = new Map(), rkey = (a, b) => (a + 1000) * 4096 + (b + 1000);
    R_.roads.forEach((R, r) => { R.id = r; for (let i = 0; i < R.n; i++){ const k = rkey(Math.floor(R.x[i] / RC), Math.floor(R.z[i] / RC)); if (!RH.has(k)) RH.set(k, []); RH.get(k).push((r << 16) | i); } });
    const _q = { R: null, i: 0, lat: 0, y: 0, s: 0 };
    function roadAt(x, z){
      const ci = Math.floor(x / RC), cj = Math.floor(z / RC); let bd = 1e9, bp = -1;
      for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++){ const l = RH.get(rkey(a, b)); if (!l) continue;
        for (const p of l){ const R = R_.roads[p >> 16], i = p & 65535, d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd){ bd = d; bp = p; } } }
      if (bp < 0) return null;
      const R = R_.roads[bp >> 16], i = bp & 65535, dx = x - R.x[i], dz = z - R.z[i], along = dx * R.tx[i] + dz * R.tz[i], lat = dx * R.tz[i] - dz * R.tx[i];
      if (Math.abs(lat) > R.half + 0.6 || (i === 0 && along < -1) || (i === R.n - 1 && along > 1)) return null;
      const j = along > 0 ? Math.min(R.n - 1, i + 1) : Math.max(0, i - 1), seg = Math.abs(R.s[j] - R.s[i]) || 1;
      _q.R = R; _q.i = i; _q.lat = lat; _q.s = R.s[i] + along; _q.y = R.y[i] + (R.y[j] - R.y[i]) * Math.min(1, Math.abs(along) / seg); return _q;
    }
    R_.roadAt = roadAt;
    // nearest point of one road to (x, z), searching samples i0..i1
    function nearOn(R, x, z, i0, i1){ let bi = i0, bd = 1e18; i0 = Math.max(0, i0); i1 = Math.min(R.n - 1, i1); for (let i = i0; i <= i1; i++){ const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd){ bd = d; bi = i; } }
      const dx = x - R.x[bi], dz = z - R.z[bi]; return { i: bi, lat: dx * R.tz[bi] - dz * R.tx[bi], s: R.s[bi] + dx * R.tx[bi] + dz * R.tz[bi] }; }

    /* ---------- how the land behaves ---------- */
    const SC = 16, SOL = new Map(), skey = (a, b) => (a + 1000) * 4096 + (b + 1000);
    const solid = (x, z, r, h) => { const o = { x, z, r, h }; for (let a = Math.floor((x - r - 3) / SC); a <= Math.floor((x + r + 3) / SC); a++) for (let b = Math.floor((z - r - 3) / SC); b <= Math.floor((z + r + 3) / SC); b++){ const k = skey(a, b); if (!SOL.has(k)) SOL.set(k, []); SOL.get(k).push(o); } };
    const OFF = { red: { mu: 0.7, roll: 0.9, name: 'red soil' }, dry: { mu: 0.68, roll: 0.85, name: 'dry grass' }, wet: { mu: 0.55, roll: 1.5, name: 'mud' }, grass: SURF.grass };
    const WATER = { mu: 0.45, roll: 1.6, name: 'water' };
    LAND_TESTS.push(inLand);
    GROUND_BOXES.push([MB.x0, MB.z0, -2600, MB.z1], [-2600, MB.z0, MB.x1, 1200]);
    GROUND_FNS.unshift((x, z) => { if (!inMesh(x, z)) return undefined; const q = roadAt(x, z); return q ? Math.max(q.y, terr(x, z) - 0.05) : terr(x, z); });
    SURF_FNS.unshift((x, z) => {
      if (!inMesh(x, z)) return undefined;
      const q = roadAt(x, z);
      if (q){ const S = q.R.st; if (S) for (const W of S.water) if (Math.abs(q.s - W.s) < W.L * 0.42) return WATER; if (creekD(x, z) < 6) return WATER; return q.R.surf; }
      if (creekD(x, z) < 6.5 && terr(x, z) < creekY - 0.15) return WATER;
      const w = bandW(z), k = w.indexOf(Math.max(...w)); return k === 0 ? OFF.red : k === 1 ? OFF.dry : k === 2 ? OFF.wet : OFF.grass;
    });
    COLLIDE_FNS.push((c, r) => {
      if (c.x > MB.x1 || c.x < MB.x0 || c.z < MB.z0 || c.z > MB.z1) return 0;
      const l = SOL.get(skey(Math.floor(c.x / SC), Math.floor(c.z / SC))); if (!l) return 0;
      let hit = 0; const y = c.y || 0;
      for (const o of l){ if (y > o.h) continue; const dx = c.x - o.x, dz = c.z - o.z, m = o.r + r * 0.55, d2 = dx * dx + dz * dz; if (d2 >= m * m || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d; c.x = o.x + nx * m; c.z = o.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); }
      return hit;
    });
    // R puts you back on the nearest road out here (or on the stage, where you were, during a rally)
    RESET_FNS.unshift(() => {
      if (game.onFoot || game.inPlane || !game.player || !inMesh(game.player.x, game.player.z)) return false;
      let R, i;
      if (R_.run && R_.run.st !== 'done'){ R = R_.run.S.R; i = sIdx(R, R_.run.s); }
      else { let bd = 1e18; for (const Q of R_.roads) for (let k = 2; k < Q.n - 2; k += 2){ const d = (Q.x[k] - game.player.x) ** 2 + (Q.z[k] - game.player.z) ** 2; if (d < bd){ bd = d; R = Q; i = k; } } }
      if (!R) return false;
      const fwd = R_.run ? true : Math.cos(game.player.h - Math.atan2(R.tx[i], R.tz[i])) >= 0;
      placePlayer(R.x[i], R.z[i], Math.atan2(R.tx[i], R.tz[i]) + (fwd ? 0 : Math.PI)); game.player.y = game.player.gy = R.y[i]; syncMesh(game.player);
      return true;
    });
    AREAS.push({ name: 'Rally Country', x: -3020, z: 1760, r: 560 });
    for (const S of STAGES) AREAS.push({ name: S.name, x: S.R.x[S.R.n >> 1], z: S.R.z[S.R.n >> 1], r: 260 });
    for (const R of R_.roads) if (R.kind === 'stage' || R === SVC) for (let s = 60; s < R.len - 60; s += 150){ const i = sIdx(R, s); EXTRA_SPOTS.push({ x: R.x[i], z: R.z[i], h: Math.atan2(R.tx[i], R.tz[i]), area: 'Rally Country' }); }

    /* ---------- building the look: everything static merged per 400 m square, hidden when far ---------- */
    const root = new THREE.Group(); root.name = 'rallyCountry'; scene.add(root); R_.root = root;
    const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mkTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
    const detail = mkTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 5200; k++){ const v = 165 + Math.random() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.3 + Math.random() * 0.4})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, true);
    const gravelTex = mkTex(256, 256, (g, w, h) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 9000; k++){ const v = 120 + Math.random() * 135 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.35 + Math.random() * 0.5})`; const s = 1 + Math.random() * 2.6; g.fillRect(Math.random() * w, Math.random() * h, s, s * (0.6 + Math.random() * 0.6)); }
      for (let k = 0; k < 40; k++){ g.fillStyle = 'rgba(90,90,90,0.18)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 4 + Math.random() * 8, Math.random() * 3, 0, 7); g.fill(); } }, true);
    const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: detail });
    const roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: gravelTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const BK = new Map();
    const put = (mat, geo, x, z) => { const key = mat.uuid + ':' + Math.floor(x / 400) + ',' + Math.floor(z / 400); if (!BK.has(key)) BK.set(key, { mat, list: [] }); BK.get(key).list.push(geo.index ? geo.toNonIndexed() : geo); };
    const track = (o, cast) => { o.receiveShadow = true; o.castShadow = !!cast && GFX_HIGH; root.add(o); o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere; R_.meshes.push({ o, x: b.center.x, z: b.center.z, r: b.radius }); return o; };
    function flush(){
      for (const B of BK.values()){
        let n = 0; for (const g of B.list) n += g.attributes.position.count;
        const hasC = B.list.some(g => g.attributes.color), hasU = B.list.some(g => g.attributes.uv);
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = hasC ? new Float32Array(n * 3).fill(1) : null, uv = hasU ? new Float32Array(n * 2) : null; let o = 0;
        for (const g of B.list){ const c = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
          if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3); if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
        const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        track(new THREE.Mesh(out, B.mat), B.mat !== roadMat && B.mat !== terrMat);
      }
      BK.clear();
    }
    const cg = (geo, hex) => paintGeo(geo, hex);
    // instanced things, one set per 400 m square: [x, y, z, rotY, sx, sy, sz, colour]
    const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Euler(), _C = new THREE.Color();
    function inst(geo, mat, list, cast){
      const cells = new Map(); for (const t of list){ const k = Math.floor(t[0] / 400) + ',' + Math.floor(t[2] / 400); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const gr = geo.boundingSphere.radius + geo.boundingSphere.center.length();
      for (const L of cells.values()){
        let cx = 0, cz = 0, cy = 0; for (const t of L){ cx += t[0]; cy += t[1]; cz += t[2]; } cx /= L.length; cy /= L.length; cz /= L.length;
        let r = 0; for (const t of L) r = Math.max(r, Math.hypot(t[0] - cx, t[1] - cy, t[2] - cz) + gr * Math.max(t[4] || 1, t[5] || t[4] || 1));
        const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), r);
        const im = new THREE.InstancedMesh(g, mat, L.length);
        L.forEach((t, i) => { _Q.setFromEuler(_E.set(t[8] || 0, t[3] || 0, t[9] || 0)); _M.compose(_V.set(t[0], t[1], t[2]), _Q, _S.set(t[4] || 1, t[5] || t[4] || 1, t[6] || t[4] || 1)); im.setMatrixAt(i, _M); if (t[7] !== undefined) im.setColorAt(i, _C.setHex(t[7])); });
        im.userData.dynamic = true; im.castShadow = !!cast && GFX_HIGH; im.receiveShadow = true; root.add(im); R_.meshes.push({ o: im, x: cx, z: cz, r });
      }
    }

    // the ground mesh, in tiles of 40 x 40 squares
    {
      const NRM = new Float32Array(NX * NZ * 3), COL = new Float32Array(NX * NZ * 3), c = new THREE.Color();
      const C = { red: new THREE.Color('#a3573a'), red2: new THREE.Color('#7c4a2e'), green: new THREE.Color('#5f8f3a'), green2: new THREE.Color('#7f9c44'), dry: new THREE.Color('#b9a463'), dry2: new THREE.Color('#9a8a55'),
        wet: new THREE.Color('#4f6e34'), mud: new THREE.Color('#5a4630'), wood: new THREE.Color('#3b6229'), rock: new THREE.Color('#7a6f62'), verge: new THREE.Color('#8a7a5e'), sand: new THREE.Color('#d8c08e') };
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++){
        const v = j * NX + i, x = MB.x0 + i * MB.gs, z = MB.z0 + j * MB.gs;
        const hx = GH[j * NX + Math.min(NX - 1, i + 1)] - GH[j * NX + Math.max(0, i - 1)], hz = GH[Math.min(NZ - 1, j + 1) * NX + i] - GH[Math.max(0, j - 1) * NX + i];
        const nx = -hx / (2 * MB.gs), nz = -hz / (2 * MB.gs), nl = Math.hypot(nx, 1, nz); NRM[v * 3] = nx / nl; NRM[v * 3 + 1] = 1 / nl; NRM[v * 3 + 2] = nz / nl;
        const slope = Math.hypot(hx, hz) / (2 * MB.gs), n1 = rvn(x / 50, z / 50, 95), n2 = rvn(x / 200 + 30, z / 200, 96), n3 = rvn(x / 18, z / 18, 97);
        const [wr, ws, wm, wf] = bandW(z);
        const red = c.clone().copy(C.red).lerp(C.red2, n1 * 0.6).lerp(C.dry2, clamp(0.5 - slope, 0, 0.4) * n2);
        const sun = C.dry.clone().lerp(C.dry2, n1 * 0.7).lerp(C.red, clamp(slope - 0.2, 0, 0.5) * 0.6);
        const mud = C.wet.clone().lerp(C.mud, clamp(n2 * 0.9 - 0.2, 0, 0.6) + n3 * 0.1);
        const fo = C.green.clone().lerp(C.green2, n1 * 0.7).lerp(C.wood, clamp((n2 - 0.4) * 2.5, 0, 0.8));
        c.setRGB(red.r * wr + sun.r * ws + mud.r * wm + fo.r * wf, red.g * wr + sun.g * ws + mud.g * wm + fo.g * wf, red.b * wr + sun.b * ws + mud.b * wm + fo.b * wf);
        c.lerp(C.rock, clamp((slope - 0.45) * 2, 0, 0.7) * (0.5 + n3 * 0.5));
        if (GK[v] === 1) c.lerp(C.verge, 0.45 + n3 * 0.2); else if (GK[v] === 2) c.copy(C.mud).lerp(C.sand, 0.2);
        if (z > 2900) c.lerp(C.sand, ss(2915, 2970, z + n3 * 25) * (1 - clamp(GH[v] / 4, 0, 1)));
        // the seam: the countryside's own grass colour
        if (z >= 1200) c.lerp(C.green, ss(-2720, -2600, x)); else if (x > -2600) c.lerp(C.green, 0.5);
        COL[v * 3] = c.r; COL[v * 3 + 1] = c.g; COL[v * 3 + 2] = c.b;
      }
      const T = 40;
      for (let tj = 0; tj < NZ - 1; tj += T) for (let ti = 0; ti < NX - 1; ti += T){
        const i1 = Math.min(NX - 1, ti + T), j1 = Math.min(NZ - 1, tj + T), w = i1 - ti + 1, idx = [];
        for (let j = tj; j < j1; j++) for (let i = ti; i < i1; i++){ const x = MB.x0 + (i + 0.5) * MB.gs, z = MB.z0 + (j + 0.5) * MB.gs; if (!inMesh(x, z)) continue;
          const a = (j - tj) * w + (i - ti), b = a + 1, cc = a + w, d = a + w + 1; idx.push(a, cc, d, a, d, b); }
        if (!idx.length) continue;
        const n = w * (j1 - tj + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        for (let j = tj, o = 0; j <= j1; j++) for (let i = ti; i <= i1; i++, o++){ const v = j * NX + i, x = MB.x0 + i * MB.gs, z = MB.z0 + j * MB.gs;
          pos[o * 3] = x; pos[o * 3 + 1] = GH[v]; pos[o * 3 + 2] = z; nor.set(NRM.subarray(v * 3, v * 3 + 3), o * 3); col.set(COL.subarray(v * 3, v * 3 + 3), o * 3); uv[o * 2] = x / 14; uv[o * 2 + 1] = z / 14; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
        track(new THREE.Mesh(g, terrMat));
      }
    }

    // the roads: gravel with two darker wheel tracks, a loose stony edge, and a skirt down to the ground
    for (const R of R_.roads){
      const base = new THREE.Color(R.col), rut = base.clone().multiplyScalar(0.72), edge = base.clone().lerp(new THREE.Color(0x6a5a44), 0.35), mid = base.clone().multiplyScalar(1.08);
      const h = R.half, prof = [[-h - 1.6, -0.35, edge], [-h, 0.02, edge], [-2.4, 0.04, base], [-1.6, 0.03, rut], [-0.8, 0.045, mid], [0.8, 0.045, mid], [1.6, 0.03, rut], [2.4, 0.04, base], [h, 0.02, edge], [h + 1.6, -0.35, edge]];
      for (let i0 = 0; i0 < R.n - 1; i0 += 100){
        const i1 = Math.min(R.n - 1, i0 + 100), pos = [], col = [], uv = [];
        for (let i = i0; i < i1; i++){
          const A = [], B = [];
          for (const [l, dy, cc] of prof){ for (const [k, arr] of [[i, A], [i + 1, B]]){ const x = R.x[k] + R.tz[k] * l, z = R.z[k] - R.tx[k] * l; arr.push([x, Math.abs(l) > h + 0.5 ? Math.min(R.y[k] + dy, terr(x, z) + 0.04) : R.y[k] + dy, z, cc, (l + h) / 9, R.s[k] / 9]); } }
          for (let q = 0; q < prof.length - 1; q++) for (const p of [A[q], B[q], B[q + 1], A[q], B[q + 1], A[q + 1]]){ pos.push(p[0], p[1], p[2]); col.push(p[3].r, p[3].g, p[3].b); uv.push(p[4], p[5]); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        const m = (i0 + i1) >> 1; put(roadMat, g, R.x[m], R.z[m]);
      }
    }

    // water: the creek (it runs on into the countryside's river) and the splashes on the monsoon stage
    const wMat = makeWaterMat(true, 0x6a6a48);
    { const pos = []; const C2 = CREEK;
      for (let i = 0; i < C2.n - 1; i++){ const a = i, b = i + 1, wa = 4 + 5.5 * ss(0, 120, C2.s[a]), wb = 4 + 5.5 * ss(0, 120, C2.s[b]);
        pos.push(C2.x[a] + C2.tz[a] * wa, creekY, C2.z[a] - C2.tx[a] * wa, C2.x[a] - C2.tz[a] * wa, creekY, C2.z[a] + C2.tx[a] * wa, C2.x[b] + C2.tz[b] * wb, creekY, C2.z[b] - C2.tx[b] * wb,
          C2.x[a] - C2.tz[a] * wa, creekY, C2.z[a] + C2.tx[a] * wa, C2.x[b] - C2.tz[b] * wb, creekY, C2.z[b] + C2.tx[b] * wb, C2.x[b] + C2.tz[b] * wb, creekY, C2.z[b] - C2.tx[b] * wb); }
      for (const S of STAGES) for (const W of S.water){ for (let k = 0; k < 20; k++){ const a0 = k / 20 * 6.2832, a1 = (k + 1) / 20 * 6.2832, r = 8.5, y = W.y - 0.14;
        pos.push(W.x, y, W.z, W.x + Math.cos(a1) * r, y, W.z + Math.sin(a1) * r, W.x + Math.cos(a0) * r, y, W.z + Math.sin(a0) * r); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, wMat); m.material.side = THREE.DoubleSide; track(m); }

    // trees, rocks and bushes: thick teak forest in the south, lush by the creek, a few thorny trees in the dry bowl, red rocks on the ridge
    const roadClear = (x, z, pad) => { const q = roadAt(x, z); if (q) return false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ const l = RH.get(rkey(Math.floor(x / RC) + a, Math.floor(z / RC) + b)); if (l) for (const p of l){ const R = R_.roads[p >> 16], i = p & 65535; if ((R.x[i] - x) ** 2 + (R.z[i] - z) ** 2 < (R.half + pad) ** 2) return false; } } return true; };
    {
      const want = GFX_HIGH ? 1 : 0.55, trees = [], rocks = [], bushes = [], acacia = [];
      const place = (n, z0, z1, pad, fn, dens) => { for (let k = 0, t = 0; k < n * want && t < n * 12; t++){ const x = LB.x0 + 20 + rr() * (LB.x1 - LB.x0 - 40), z = z0 + rr() * (z1 - z0);
        if (dens && rvn(x / 160, z / 160, 98) < dens) continue; if (!roadClear(x, z, pad) || creekD(x, z) < 12) continue; fn(x, z); k++; } };
      const tree = (x, z, big, hue) => { const k = big ? 1.1 + rr() * 0.5 : 0.8 + rr() * 0.5, y = terr(x, z) - 0.2; solid(x, z, 0.55 * k, y + 6); trees.push([x, y, z, rr() * 6.28, k, k * (0.9 + rr() * 0.5), k, new THREE.Color().setHSL(hue + rr() * 0.06, 0.45 + rr() * 0.2, 0.18 + rr() * 0.1).getHex()]); };
      place(700, 2420, 2950, 3.5, (x, z) => tree(x, z, true, 0.24), 0.32);         // teak forest
      place(150, 1830, 2380, 4, (x, z) => tree(x, z, false, 0.26), 0.45);          // monsoon green
      place(60, 1250, 1760, 5, (x, z) => { const k = 0.8 + rr() * 0.5, y = terr(x, z) - 0.2; solid(x, z, 0.45 * k, y + 5); acacia.push([x, y, z, rr() * 6.28, k * 1.4, k * 0.55, k * 1.4, new THREE.Color().setHSL(0.16 + rr() * 0.05, 0.4, 0.26 + rr() * 0.08).getHex()]); }, 0.4);
      place(90, 600, 1180, 5, (x, z) => tree(x, z, false, 0.2), 0.5);
      place(260, 600, 1760, 3.5, (x, z) => { const k = 0.6 + rr() * 1.6, y = terr(x, z); if (k > 1.2) solid(x, z, 0.8 * k, y + k); rocks.push([x, y - 0.3 * k, z, rr() * 6.28, k * (1 + rr() * 0.6), k * (0.6 + rr() * 0.5), k, z < 1200 ? 0x9a4a2e : 0xa08a64]); });
      place(700, 1800, 2950, 3, (x, z) => bushes.push([x, terr(x, z) - 0.2, z, rr() * 6, 0.8 + rr() * 1.4, 0.6 + rr() * 0.5, 0.8 + rr() * 1.4, new THREE.Color().setHSL(0.24 + rr() * 0.08, 0.45, 0.2 + rr() * 0.1).getHex()]));
      place(260, 1200, 1780, 3, (x, z) => bushes.push([x, terr(x, z) - 0.2, z, rr() * 6, 0.6 + rr() * 1.0, 0.4 + rr() * 0.4, 0.6 + rr() * 1.0, new THREE.Color().setHSL(0.13 + rr() * 0.05, 0.35, 0.3 + rr() * 0.08).getHex()]));
      // light trees: a trunk and three lumpy blobs (far fewer triangles than the city's trees)
      const trunk = new THREE.CylinderGeometry(0.18, 0.32, 5, 6); trunk.translate(0, 2.5, 0);
      const blobs = []; for (const [x, y, z, r] of [[0, 5.6, 0, 2.3], [1.3, 4.9, 0.6, 1.7], [-1.2, 5.0, -0.5, 1.8], [0.2, 6.9, 0.2, 1.5]]){ const b = new THREE.IcosahedronGeometry(r, 0); b.translate(x, y, z); blobs.push(b); }
      const crown = mergeGeos(blobs); crown.computeVertexNormals();
      const flat = new THREE.CylinderGeometry(2.6, 1.4, 1.2, 9); flat.translate(0, 5.8, 0);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a4632 }), leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
      inst(trunk, trunkMat, trees.concat(acacia).map(t => t.slice(0, 7)), true);
      inst(crown, leafMat, trees, true);
      inst(flat, leafMat, acacia, true);
      inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), rocks, false);
      inst(new THREE.IcosahedronGeometry(1, 0), leafMat, bushes, false);
    }

    /* ---------- stage furniture: arches, split boards, corner arrows, jump bales, flags and a few fans ---------- */
    const signTex = mkTex(1024, 512, (g) => {
      g.fillStyle = '#1a0f2e'; g.fillRect(0, 0, 1024, 512);
      const txt = (t, x, y, w, h, bg, fg, sz) => { g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = fg; g.font = `700 ${sz}px Teko, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 4); };
      txt('RALLY START', 0, 0, 512, 128, '#ff4fa3', '#fff', 96);
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++){ g.fillStyle = (i + j) % 2 ? '#fff' : '#111'; g.fillRect(512 + i * 32, j * 32, 32, 32); }
      txt('FINISH', 600, 24, 336, 80, 'rgba(255,209,102,0.95)', '#1a0f2e', 84);
      for (let k = 0; k < 3; k++) txt('SPLIT ' + (k + 1), k * 256, 128, 256, 128, '#5ef2ff', '#1a0f2e', 72);
      txt('JUMP!', 768, 128, 256, 128, '#ffd166', '#1a0f2e', 84);
      // corner arrows: left and right chevrons
      for (const [x0, dir] of [[0, -1], [256, 1]]){ g.fillStyle = '#ffd166'; g.fillRect(x0, 256, 256, 128); g.fillStyle = '#1a0f2e'; for (let k = 0; k < 3; k++){ const cx = x0 + 128 + (k - 1) * 70 * -dir; g.beginPath(); g.moveTo(cx + dir * 30, 276); g.lineTo(cx - dir * 20, 320); g.lineTo(cx + dir * 30, 364); g.lineTo(cx + dir * 5, 364); g.lineTo(cx - dir * 45, 320); g.lineTo(cx + dir * 5, 276); g.fill(); } }
      txt('WATER!', 512, 256, 256, 128, '#5ef2ff', '#1a0f2e', 80);
      txt('RALLY COUNTRY', 0, 384, 768, 128, '#ffb08a', '#1a0f2e', 100);
      txt('SLOW', 768, 384, 256, 128, '#fff3f8', '#ff4fa3', 84);
    });
    const signMat = new THREE.MeshLambertMaterial({ map: signTex });
    // a flat board facing along heading h, showing the atlas cell (u0, v0)-(u1, v1)
    const board = (x, y, z, h, w, ht, u0, v0, u1, v1, two) => {
      for (const a of two ? [h, h + Math.PI] : [h]){ const g = new THREE.PlaneGeometry(w, ht), uv = g.attributes.uv; uv.setXY(0, u0, 1 - v0); uv.setXY(1, u1, 1 - v0); uv.setXY(2, u0, 1 - v1); uv.setXY(3, u1, 1 - v1); g.rotateY(a); g.translate(x, y, z); put(signMat, g, x, z); } };
    const box = (x, y, z, sx, sy, sz, h, hex) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.rotateY(h || 0); g.translate(x, y, z); put(vcMat, cg(g, hex), x, z); };
    const atS = (R, s, lat) => { const i = sIdx(R, s); return { x: R.x[i] + R.tz[i] * lat, z: R.z[i] - R.tx[i] * lat, y: R.y[i], h: Math.atan2(R.tx[i], R.tz[i]), i }; };
    function arch(R, s, kind){
      const P = atS(R, s, 0), w = R.half + 1.4, hh = 6.2;
      for (const sd of [-1, 1]){ const Q = atS(R, s, sd * w); box(Q.x, P.y + hh / 2, Q.z, 0.6, hh, 0.6, P.h, 0x26203a); solid(Q.x, Q.z, 0.55, P.y + hh); }
      box(P.x, P.y + hh + 0.3, P.z, w * 2 + 0.8, 0.5, 0.5, P.h, 0x26203a);
      const lw = w * 2 - 0.6;
      if (kind === 'start') board(P.x, P.y + hh - 0.9, P.z, P.h + Math.PI, lw, lw / 4, 0, 0, 0.5, 0.25, true);
      else board(P.x, P.y + hh - 0.9, P.z, P.h + Math.PI, lw, lw / 4, 0.5, 0, 1, 0.25, true);
      // flags along the start / finish straight
      for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]){ const Q = atS(R, s + k * 8, sd * (R.half + 2.2)); box(Q.x, P.y + 1.4, Q.z, 0.08, 2.8, 0.08, 0, 0xdddddd); box(Q.x + Math.cos(P.h) * 0.4, P.y + 2.5, Q.z - Math.sin(P.h) * 0.4, 0.8, 0.5, 0.04, P.h + Math.PI / 2, k % 2 ? 0xff4fa3 : 0x5ef2ff); }
      return P;
    }
    const people = [], fanCols = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xffffff, 0xff8a3a, 0xb48cff, 0x3a7ac8];
    const fans = (R, s, sd, n) => { for (let k = 0; k < n; k++){ const Q = atS(R, s + (rr() - 0.5) * 30, sd * (R.half + 9 + rr() * 6)); if (!roadClear(Q.x, Q.z, 6)) continue; const y = terr(Q.x, Q.z); people.push([Q.x, y, Q.z, Q.h + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), 1, 0.9 + rr() * 0.25, 1, fanCols[Math.floor(rr() * fanCols.length)]]); } };
    const tape = (R, s0, s1, sd) => { for (let s = s0; s < s1; s += 6){ const A = atS(R, s, sd * (R.half + 6)), B = atS(R, s + 6, sd * (R.half + 6)), ya = terr(A.x, A.z), yb = terr(B.x, B.z);
      box(A.x, ya + 0.5, A.z, 0.07, 1, 0.07, 0, 0xdddddd); const l = Math.hypot(B.x - A.x, B.z - A.z); const g = new THREE.BoxGeometry(0.04, 0.12, l); g.rotateX(Math.atan2(yb - ya, l)); g.rotateY(Math.atan2(B.x - A.x, B.z - A.z)); g.translate((A.x + B.x) / 2, (ya + yb) / 2 + 0.9, (A.z + B.z) / 2); put(vcMat, cg(g, 0xff4fa3), A.x, A.z); } };
    for (const S of STAGES){
      const R = S.R;
      S.startP = arch(R, S.s0, 'start'); S.finP = arch(R, S.s1, 'finish');
      S.splits.forEach((s, k) => { const Q = atS(R, s, R.half + 2.4); box(Q.x, Q.y + 1.2, Q.z, 0.12, 2.4, 0.12, 0, 0xdddddd); board(Q.x, Q.y + 2.6, Q.z, Q.h + Math.PI, 2.4, 1.2, k * 0.25, 0.25, k * 0.25 + 0.25, 0.5, true); });
      for (const J of S.jump){ const Q = atS(R, J.s - 90, R.half + 2.4); box(Q.x, Q.y + 1.1, Q.z, 0.12, 2.2, 0.12, 0, 0xdddddd); board(Q.x, Q.y + 2.4, Q.z, Q.h + Math.PI, 2.4, 1.2, 0.75, 0.25, 1, 0.5, true);
        for (const sd of [-1, 1]) for (let k = 0; k < 3; k++){ const B = atS(R, J.s - 6 + k * 3, sd * (R.half + 1.2)); box(B.x, B.y + 0.45, B.z, 1.1, 0.9, 1.6, B.h, 0xe8c86a); }
        fans(R, J.s + 10, -1, 14); fans(R, J.s + 10, 1, 14); tape(R, J.s - 18, J.s + 36, -1); tape(R, J.s - 18, J.s + 36, 1); }
      for (const W of S.water){ const Q = atS(R, W.s - 70, R.half + 2.4); box(Q.x, Q.y + 1.1, Q.z, 0.12, 2.2, 0.12, 0, 0xdddddd); board(Q.x, Q.y + 2.4, Q.z, Q.h + Math.PI, 2.4, 1.2, 0.5, 0.5, 0.75, 0.75, true); }
      for (const F of S.ford){ const Q = atS(R, F.s - 70, R.half + 2.4); box(Q.x, Q.y + 1.1, Q.z, 0.12, 2.2, 0.12, 0, 0xdddddd); board(Q.x, Q.y + 2.4, Q.z, Q.h + Math.PI, 2.4, 1.2, 0.5, 0.5, 0.75, 0.75, true); fans(R, F.s, 1, 10); }
      fans(R, S.s0 + 20, 1, 10); fans(R, S.s1 - 10, -1, 12);
      // red and white marker posts along the edges, and chevron boards on the outside of tight corners
      for (let s = S.s0 + 20; s < S.s1; s += 36) for (const sd of [-1, 1]){ const Q = atS(R, s + (sd > 0 ? 18 : 0), sd * (R.half + 1.0)); box(Q.x, Q.y + 0.5, Q.z, 0.14, 1, 0.14, 0, 0xffffff); box(Q.x, Q.y + 0.85, Q.z, 0.15, 0.22, 0.15, 0, 0xff3a5a); }
    }
    // the gate in the countryside fence
    { const P = atS(SPUR, SPUR.len - 14, 0), w = SPUR.half + 1.6;
      for (const sd of [-1, 1]){ const Q = atS(SPUR, SPUR.len - 14, sd * w); box(Q.x, P.y + 3.3, Q.z, 0.7, 6.6, 0.7, P.h, 0x6a4a2a); solid(Q.x, Q.z, 0.6, P.y + 7); }
      box(P.x, P.y + 6.8, P.z, w * 2 + 1, 0.6, 0.6, P.h, 0x6a4a2a); board(P.x, P.y + 5.6, P.z, P.h + Math.PI, w * 2 - 0.4, (w * 2 - 0.4) / 6, 0, 0.75, 0.75, 1, true);
      R_.gate = { x: P.x, z: P.z, h: P.h }; }
    // the fans: a body and a head, in team colours
    { const body = mergeGeos([new THREE.CylinderGeometry(0.26, 0.3, 1.1, 6).translate(0, 0.55, 0), new THREE.SphereGeometry(0.2, 6, 4).translate(0, 1.32, 0)]); body.computeVertexNormals();
      inst(body, new THREE.MeshLambertMaterial({ color: 0xffffff }), people, false); }
    flush();

    /* ---------- pace notes: the co-driver reads the road ahead ---------- */
    for (const S of STAGES){
      const R = S.R, N = R.n, th = new Float32Array(N), kap = new Float32Array(N);
      for (let i = 0; i < N; i++) th[i] = Math.atan2(R.tx[i], R.tz[i]);
      for (let i = 0; i < N; i++){ const a = Math.max(0, i - 3), b = Math.min(N - 1, i + 3); kap[i] = wrapA(th[b] - th[a]) / Math.max(1, R.s[b] - R.s[a]); }
      S.kap = kap;
      const notes = []; let i = 0;
      while (i < N){
        if (Math.abs(kap[i]) < 1 / 200){ i++; continue; }
        const sg = Math.sign(kap[i]); let j = i, kmax = 0;
        while (j < N - 1 && (Math.sign(kap[j]) === sg && Math.abs(kap[j]) > 1 / 260 || (j + 6 < N && Math.sign(kap[j + 6]) === sg && Math.abs(kap[j + 6]) > 1 / 200))){ kmax = Math.max(kmax, Math.abs(kap[j])); j++; }
        const ang = Math.abs(wrapA(th[j] - th[i])) + (Math.abs(th[j] - th[i]) > 3 ? 0 : 0), rmin = 1 / Math.max(kmax, 1e-4);
        if (ang > 0.22 || rmin < 70){
          const sev = rmin < 24 ? 0 : rmin < 36 ? 1 : rmin < 50 ? 2 : rmin < 70 ? 3 : rmin < 100 ? 4 : rmin < 150 ? 5 : 6;
          notes.push({ s: R.s[i], e: R.s[j], k: 'turn', dir: sg > 0 ? 'Left' : 'Right', sev, ang });
        }
        i = j + 1;
      }
      for (const C of S.crest) notes.push({ s: C.s - 14, e: C.s + 10, k: 'crest' });
      for (const J of S.jump) notes.push({ s: J.s - 20, e: J.s + 30, k: 'jump' });
      for (const W of S.water) notes.push({ s: W.s - 12, e: W.s + 12, k: 'water' });
      for (const F of S.ford) notes.push({ s: F.s - 18, e: F.s + 16, k: 'water' });
      notes.sort((a, b) => a.s - b.s);
      // crests inside or just before a corner become "over crest"; long gaps become "flat out"
      for (let k = 0; k < notes.length; k++){ const n = notes[k]; if (n.k !== 'crest') continue; const t = notes.find(m => m.k === 'turn' && n.s + 14 >= m.s - 12 && n.s + 14 <= m.e); if (t){ t.crest = true; n.dead = true; } }
      const out = notes.filter(n => !n.dead && n.s > S.s0 - 10 && n.s < S.s1);
      for (let k = 0; k < out.length - 1; k++){ const gap = out[k + 1].s - out[k].e; if (gap > 230 && out[k].k === 'turn') out.splice(k + 1, 0, { s: out[k].e + 15, e: out[k].e + 40, k: 'flat' }), k++; }
      for (const n of out){
        if (n.k === 'turn') n.text = n.sev === 0 ? 'Hairpin ' + n.dir.toLowerCase() : (n.ang > 1.9 && n.sev >= 2 ? 'Long ' + n.dir.toLowerCase() : n.dir) + ' ' + n.sev + (n.crest ? ' over crest' : '');
        else n.text = n.k === 'jump' ? 'Jump!' : n.k === 'water' ? 'Caution, water' : n.k === 'crest' ? 'Crest' : 'Flat out!';
      }
      S.notes = out;
    }

    /* ---------- rivals' times: the fastest you could go here, from the corners and your car ---------- */
    function refTimes(S, P){
      const R = S.R, ds = 2, arc = game.driveArcade, mu = arc ? 0.83 : 0.66, gk = 1.12 + (P.grip - 8) * 0.085, gripA = mu * game.GRAV * gk * (arc ? 1.9 : 1);
      const a0 = Math.min(P.accel * (arc ? 0.85 : 0.45), gripA * (arc ? 1.6 : 1.05)), pw = a0 * P.max * (arc ? 0.75 : 0.4), roll = 0.55, drag = Math.max(0, pw / P.max - roll) / (P.max * P.max);
      const accAt = (v, g) => Math.min(a0, pw / Math.max(v, 1)) - drag * v * v - roll - game.GRAV * g * 0.8, aLat = gripA * (arc ? 0.6 : 0.85), brk = gripA * (arc ? 0.9 : 0.8), vmax = P.max;
      const v = new Float32Array(R.n);
      for (let i = 0; i < R.n; i++){ const k = Math.abs(S.kap[i]); v[i] = Math.min(vmax, k > 1e-4 ? Math.sqrt(aLat / k) : vmax); }
      for (const W of S.water) for (let i = sIdx(R, W.s - 10); i < sIdx(R, W.s + 10); i++) v[i] = Math.min(v[i], 16);
      for (const F of S.ford) for (let i = sIdx(R, F.s - 12); i < sIdx(R, F.s + 12); i++) v[i] = Math.min(v[i], 13);
      const gr = i => (R.y[Math.min(R.n - 1, i + 1)] - R.y[i]) / ds;
      for (let i = 1; i < R.n; i++) v[i] = Math.min(v[i], Math.sqrt(Math.max(1, v[i - 1] ** 2 + 2 * Math.max(0.3, accAt(v[i - 1], gr(i))) * ds)));
      for (let i = R.n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brk * ds));
      const iS = sIdx(R, S.s0), iE = sIdx(R, S.s1); v[iS] = Math.min(v[iS], 0.1);
      for (let i = iS + 1; i <= iE; i++) v[i] = Math.min(v[i], Math.sqrt(Math.max(0.01, v[i - 1] ** 2 + 2 * Math.max(0.3, accAt(v[i - 1], gr(i))) * ds)));
      let t = 0; const at = [], cum = new Float32Array(R.n); for (let i = iS + 1; i <= iE; i++){ t += ds / Math.max(2, (v[i] + v[i - 1]) / 2); cum[i] = t; }
      for (const s of S.splits) at.push(cum[sIdx(R, s)]);
      const c = S.cal || 1.2; return at.concat([t]).map(x => x * c);
    }
    R_.refTimes = refTimes;

    /* ---------- the map ---------- */
    const paths = {}; { const p = R => { const q = new Path2D(); for (let i = 0; i < R.n; i += 4) q.lineTo(R.x[i], R.z[i]); q.lineTo(R.x[R.n - 1], R.z[R.n - 1]); return q; };
      paths.svc = p(SVC); paths.svc.addPath(p(SPUR)); paths.creek = p(CREEK); STAGES.forEach(S => { S.path = p(S.R); }); }
    const stageCol = k => ['#ff8a5a', '#ffd166', '#5ef2ff', '#9dff3a'][k];
    MAP_DRAWERS.push({
      mini(mm, s, f){ if (Math.abs(f.x + 3000) > 1500 || Math.abs(f.z - 1760) > 1900) return;
        mm.save(); mm.fillStyle = '#5c6e4c'; mm.fillRect(LB.x0, LB.z0, LB.x1 - LB.x0, LB.z1 - LB.z0);
        mm.strokeStyle = '#3f8ad0'; mm.lineWidth = 12; mm.stroke(paths.creek);
        mm.strokeStyle = '#c8b48a'; mm.lineWidth = 11; mm.stroke(paths.svc);
        STAGES.forEach((S, k) => { mm.strokeStyle = R_.run && R_.run.S === S ? '#fff3f8' : stageCol(k); mm.lineWidth = 10; mm.stroke(S.path); });
        if (!R_.run) STAGES.forEach((S, k) => { mm.fillStyle = stageCol(k); mm.beginPath(); mm.arc(S.startP.x, S.startP.z, 9 / s, 0, 7); mm.fill(); });
        mm.restore(); },
      world(g, X, Z, k, label){
        g.save(); g.fillStyle = '#6a7a4c'; g.fillRect(X(LB.x0), Z(LB.z0), (LB.x1 - LB.x0) * k, (LB.z1 - LB.z0) * k);
        g.setTransform(k, 0, 0, k, X(0), Z(0)); g.lineCap = 'round';
        g.strokeStyle = '#3f8ad0'; g.lineWidth = 10 / k * 0.25 + 4; g.stroke(paths.creek);
        g.strokeStyle = '#c8b48a'; g.lineWidth = 2 / k; g.stroke(paths.svc);
        STAGES.forEach((S, i) => { g.strokeStyle = stageCol(i); g.lineWidth = 2.5 / k; g.stroke(S.path); });
        g.restore();
        STAGES.forEach((S, i) => { g.fillStyle = stageCol(i); g.beginPath(); g.arc(X(S.startP.x), Z(S.startP.z), 5, 0, 7); g.fill(); });
        if (label){ label('RALLY COUNTRY', X(-3020), Z(LB.z0) - 14, 22, '#ffb08a'); STAGES.forEach((S, i) => label(S.name, X(S.R.x[S.R.n >> 1]), Z(S.R.z[S.R.n >> 1]), 14, stageCol(i))); }
      }
    });
    // show the new land on the world map: widen it to the west (keeping its shape)
    { const add = 3750 + WM.x0; if (add > 0){ const w = WM.x1 - WM.x0, h = WM.z1 - WM.z0, nw = w + add, nh = nw * h / w; WM.x0 = -3750; WM.z0 -= (nh - h) / 2; WM.z1 += (nh - h) / 2; } }
    wmC.addEventListener('click', e => {
      const r = wmC.getBoundingClientRect(), x = WM.x0 + (e.clientX - r.left) / r.width * (WM.x1 - WM.x0), z = WM.z0 + (e.clientY - r.top) / r.height * (WM.z1 - WM.z0);
      if (!inLand(x, z) && Math.hypot(x - GATE.x, z - GATE.z) > 120) return;
      let best = null, bd = 1e9; for (const S of STAGES){ const d = Math.hypot(x - S.startP.x, z - S.startP.z); if (d < bd){ bd = d; best = S; } }
      if (best){ setWaypoint({ x: best.startP.x, z: best.startP.z, name: 'Rally · ' + best.name }); banner('WAYPOINT SET', 'Rally · ' + best.name, 'var(--cyan)'); blip(880, .1, 'triangle'); }
    });
    R_.SVC = SVC; R_.SPUR = SPUR; R_.CREEK = CREEK; R_.creekY = creekY; R_.sIdx = sIdx; R_.nearOn = nearOn; R_.atS = atS; R_.GATE = GATE; R_.inMesh = inMesh; R_.RIVALS = RIVALS;
  }
  // ---- rally: picking a stage, the run itself, the co-driver, dust and gravel, results and the championship ----
  {
    const R_ = RLY, ST4 = RLY.stages;
    const rallySave = () => game.save.rally || (game.save.rally = { best: {}, medal: {}, champ: 0, trophy: 0, voice: 1, runs: 0 });
    const MEDAL = ['', '🥉', '🥈', '🥇'], MEDAL_N = ['no medal', 'bronze', 'silver', 'gold'];
    const loose = new Set(ST4.map(S => S.surf)); for (const R of R_.roads) loose.add(R.surf);
    const rallyK = spec => { if (!spec) return 0; const t = spec.type || (LG.CAR_GEN && LG.CAR_GEN.HAND[spec.id]) || spec.id; return spec.rain || t === 'rally' ? 1 : ['suv', 'pickup', 'monster', 'amphib', 'van'].includes(t) ? 0.6 : 0; };
    const sec = t => t >= 600 ? fmt(t) : (t < 60 ? t.toFixed(2) + ' s' : Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0'));
    const dsec = d => (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' s';

    /* ---------- menu card, race picker button, the panel ---------- */
    { const b = document.createElement('button'); b.className = 'mode'; b.id = 'mRally'; b.dataset.ic = 'rally'; b.title = 'Gravel stages in Rally Country: drive alone against the clock, with a co-driver calling the turns';
      b.innerHTML = '<h3>Rally</h3><p>Dirt stages, jumps and a co-driver.</p><span class="go">Go</span>'; const d = $('mDrag'); if (d) d.after(b); else { const m = document.querySelector('.mmModes'); if (m) m.append(b); }
      b.onclick = () => openRallyPick('menu'); }
    const cfg = { k: +(store.get('roadRiot.rallyStage') || 0) || 0, from: 'menu' };
    function openRallyPick(from, k){
      cfg.from = from; if (k !== undefined) cfg.k = k;
      if (from === 'play'){ if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; } game.state = 'result'; $('touch').hidden = true; }
      else { $('menu').hidden = true; if ($('racePick')) $('racePick').hidden = true; }
      renderPick(); $('rlPick').hidden = false;
    }
    R_.openPick = openRallyPick;
    function renderPick(){
      const sv = rallySave(), P = statsFor(game.player || { spec: specOf(game.save.current), owned: true });
      $('rlStages').replaceChildren(...ST4.map((S, k) => {
        const b = document.createElement('button'); b.className = 'mode' + (k === cfg.k ? ' on' : ''); b.dataset.k = k;
        const best = sv.best[S.id], md = sv.medal[S.id] || 0;
        b.innerHTML = `<h3>${MEDAL[md] ? MEDAL[md] + ' ' : ''}${S.name}</h3><p>${S.sub} · ${(S.len / 1000).toFixed(1)} km</p><span class="go">${best ? 'Best ' + sec(best) : 'Not run yet'}</span>`;
        b.onclick = () => { cfg.k = k; store.set('roadRiot.rallyStage', String(k)); renderPick(); }; return b; }));
      const ref = R_.refTimes(ST4[cfg.k], P), best = sv.best[ST4[cfg.k].id];
      $('rlPickNote').textContent = `${ST4[cfg.k].name}: drive alone and beat three rivals' times. 1st = gold, 2nd = silver, 3rd = bronze. Rally cars and 4x4s slide less. Fastest rival: about ${sec(ref[ref.length - 1])}` + (best ? ` · your best ${sec(best)}` : '');
      $('rlVoice').textContent = 'Co-driver voice: ' + (sv.voice ? 'On' : 'Off') + (game.muted ? ' (sound is off)' : '');
      $('rlChamp').textContent = 'Championship · all 4' + (sv.trophy ? ' 🏆' : '');
    }
    $('rlVoice').onclick = () => { const sv = rallySave(); sv.voice = sv.voice ? 0 : 1; persist(); renderPick(); if (sv.voice) say('Co-driver ready'); };
    $('rlBack').onclick = () => { $('rlPick').hidden = true; if (cfg.from === 'play') resume(); else openMenu(); };
    $('rlGo').onclick = () => { $('rlPick').hidden = true; R_.champ = null; rallyGo(cfg.k); };
    $('rlChamp').onclick = () => { $('rlPick').hidden = true; R_.champ = { i: 0, t: [], riv: [0, 0, 0], names: null }; rallyGo(0); };

    // from the menu: make sure we're driving in Free Roam first, then go to the stage start
    function rallyGo(k){
      const champ = R_.champ;
      if (game.mode === 'free' && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface){
        if (game.mission){ banner('', 'Finish the mission first (or press X)', 'var(--pink)'); openMenu(); return; }
        if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); if (cfg.from === 'play') resume(); else openMenu(); return; }
        if (game.onFoot) startMode('free'); else resume();
      } else startMode('free');
      R_.champ = champ; rallyBegin(k);
    }
    R_.go = rallyGo;

    /* ---------- start lights on the arch, beacons at each start, the gate ---------- */
    const lampMat = () => new THREE.MeshBasicMaterial({ color: 0x331018 });
    function lights(S){ const P = S.startP, g = new THREE.Group(), L = [];
      for (let k = 0; k < 3; k++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), lampMat()); m.position.set((k - 1) * 0.95, 0, 0); g.add(m); L.push(m); }
      g.position.set(P.x, P.y + 6.95, P.z); g.rotation.y = P.h; scene.add(g); return { g, L }; }
    const beacons = ST4.map((S, k) => { const b = makeBeacon([0xff8a5a, 0xffd166, 0x5ef2ff, 0x9dff3a][k], 'RALLY · ' + S.name.toUpperCase()); const P = R_.atS(S.R, S.s0 - 12, 0); b.position.set(P.x, P.y, P.z); b.visible = false; return b; });
    const gateB = makeBeacon(0xffb08a, 'RALLY COUNTRY'); gateB.position.set(R_.GATE.x + 30, terrAt(R_.GATE.x + 30, R_.GATE.z), R_.GATE.z); gateB.visible = false;
    function terrAt(x, z){ return groundAt(x, z); }
    MARK_FINDERS.push((speed, f) => {
      if (R_.run || game.onFoot || game.inPlane || game.mode !== 'free' || game.mission) return null;
      if (Math.abs(f.x + 3000) > 700 || Math.abs(f.z - 1760) > 1300) return null;
      for (let k = 0; k < ST4.length; k++){ const S = ST4[k], P = beacons[k].position; if (Math.hypot(f.x - P.x, f.z - P.z) < 14){
        if (game.heat > 0) return { label: 'Lose the police first', go: () => banner('', 'Lose the police first', 'var(--pink)') };
        return { label: 'Start rally · ' + S.name, go: () => { cfg.from = 'play'; R_.champ = null; rallyBegin(k); } }; } }
      if (Math.hypot(f.x - gateB.position.x, f.z - gateB.position.z) < 16) return { label: 'Rally Country · pick a stage', go: () => openRallyPick('play') };
      return null;
    });
    onHook('frame', realDt => {
      if ((R_.visT -= realDt) > 0) return; R_.visT = 0.35;
      const cp = camera.position, out = game.inSpace || game.inSurface, dx = cp.x + 3020, dz = cp.z - 1760;
      const nearAll = !out && Math.abs(dx) < 2300 && Math.abs(dz) < 2700;
      R_.root.visible = nearAll;
      if (nearAll) for (const m of R_.meshes){ const d = Math.hypot(cp.x - m.x, cp.z - m.z) - m.r; m.o.visible = d < (m.o.isInstancedMesh ? 700 : 1500); }
      const show = game.mode === 'free' && !game.mission && !R_.run && !out;
      beacons.forEach(b => { b.visible = show && Math.hypot(cp.x - b.position.x, cp.z - b.position.z) < 1300; });
      gateB.visible = show && Math.hypot(cp.x - gateB.position.x, cp.z - gateB.position.z) < 1600;
    });

    /* ---------- the co-driver's voice ---------- */
    let voice = null;
    function pickVoice(){ if (!window.speechSynthesis) return null; const V = speechSynthesis.getVoices() || []; return V.find(v => /en[-_]IN/i.test(v.lang)) || V.find(v => /en[-_]GB/i.test(v.lang)) || V.find(v => /^en/i.test(v.lang)) || null; }
    function say(t){
      if (game.muted || !rallySave().voice || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      try { if (!voice) voice = pickVoice(); if (speechSynthesis.pending || speechSynthesis.speaking) speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(t.replace('!', '')); if (voice) u.voice = voice; u.rate = 1.18; u.pitch = 1.05; u.volume = clamp(SET.vol === undefined ? 1 : SET.vol, 0, 1); speechSynthesis.speak(u); } catch(e){}
    }
    R_.say = say;
    function tick(f, dur, vol){ if (!game.actx || game.muted) return; try { const out = game.actx.createGain(); toBus(out, 0.05); sfxOsc('sine', f, game.actx.currentTime + 0.002, dur, vol, out, 0.002); } catch(e){} }
    function ping(){ if (!game.actx || game.muted) return; try { const out = game.actx.createGain(); toBus(out, 0.02); const f = 2600 + Math.random() * 2600; sfxOsc('square', f, game.actx.currentTime + 0.002, 0.035, 0.018, out, 0.001, f * 0.7); } catch(e){} }

    // the arrows next to the call
    function arrowSVG(n){
      const P = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
      if (n.k === 'turn'){
        const ang = [3.1, 2.3, 1.9, 1.5, 1.15, 0.85, 0.55][n.sev], sg = n.dir === 'Left' ? -1 : 1, r = n.sev === 0 ? 10 : 15;
        let x = 32, y = 40 - (n.sev === 0 ? 0 : 4), h = -Math.PI / 2; const pts = [P(32, 60), P(x, y)], st = 14;
        for (let i = 0; i < st; i++){ h += sg * ang / st; x += Math.cos(h) * r * ang / st; y += Math.sin(h) * r * ang / st; pts.push(P(x, y)); }
        x += Math.cos(h) * 5; y += Math.sin(h) * 5; pts.push(P(x, y));
        const tip = P(x + Math.cos(h) * 9, y + Math.sin(h) * 9), a = P(x + Math.cos(h + 2.2) * 8, y + Math.sin(h + 2.2) * 8), b = P(x + Math.cos(h - 2.2) * 8, y + Math.sin(h - 2.2) * 8);
        return `<path d="M${pts.join(' L')}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M${tip} L${a} L${b} Z" fill="currentColor"/>`;
      }
      if (n.k === 'jump') return '<path d="M4 54 H22 L36 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 36 Q48 10 60 30" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M62 38 L54 31 L64 26 Z" fill="currentColor"/>';
      if (n.k === 'water') return [20, 34, 48].map(y => `<path d="M6 ${y} q7 -7 13 0 t13 0 t13 0 t13 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`).join('');
      if (n.k === 'crest') return '<path d="M4 52 Q32 16 60 52" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M32 6 L22 18 H42 Z" fill="currentColor"/>';
      return '<path d="M14 34 L32 16 L50 34 M14 54 L32 36 L50 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    R_.arrowSVG = arrowSVG;
    function callNote(run, n, next){
      let text = n.text, sp = n.text;
      if (next && next.s - n.e < 28 && next.s - n.s < 90){ sp += ', into ' + next.text.toLowerCase(); next.joined = true; }
      $('rlArrow').innerHTML = arrowSVG(n); $('rlCallT').textContent = text;
      $('rlCallN').textContent = next ? (next.joined ? 'into ' : 'then ') + next.text : '';
      const el = $('rlCall'); el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); el.dataset.k = n.k;
      run.callT = 2.8;
      if (!n.joined || n === run.notes[0]) { tick(1480, 0.05, 0.05); say(sp); }
    }

    /* ---------- weather and time for each stage ---------- */
    function skyFor(S){
      if (!R_.sky) R_.sky = { clock: game.WX.clock, manual: game.WX.manual, day: game.dayT, rainT: game.rainTarget, rain: game.rainI };
      game.WX.clock = false; game.WX.manual = true; game.dayT = S.day; game.skyTimer = 0; game.rainTarget = S.rain; if (S.rain) game.rainI = Math.max(game.rainI, 0.75); else game.rainI = Math.min(game.rainI, 0.05);
    }
    function skyBack(){ const s = R_.sky; if (!s) return; R_.sky = null; game.WX.clock = s.clock; game.WX.manual = s.manual; if (!game.WX.clock) game.dayT = s.day; game.rainTarget = s.manual ? s.rainT : (game.WX.live ? game.WX.rain : 0); game.skyTimer = 0; }

    /* ---------- a stage run ---------- */
    function rallyBegin(k){
      if (!game.player || game.onFoot) return;
      rallyClear(true);
      const S = ST4[k], P = statsFor(game.player), ref = R_.refTimes(S, P), sv = rallySave();
      const names = [k % 6, (k + 2) % 6, (k + 4) % 6].map(i => R_.RIVALS[i]), fac = [1.0, 1.13, 1.32];
      const rivals = names.map(([name, col], j) => ({ name, col, t: ref.map((t, q) => t * fac[j] * (1 + Math.sin(k * 7.1 + j * 3.3 + q * 1.9) * 0.025 * (q < ref.length - 1 ? 1 : 0.4))) }));
      for (const r of rivals) for (let q = 1; q < r.t.length; q++) r.t[q] = Math.max(r.t[q], r.t[q - 1] + 3);
      const run = R_.run = { k, S, st: 'count', t: 0, rt: 0, s: S.s0 - 6, i: R_.sIdx(S.R, S.s0 - 6), split: [], noteI: 0, notes: S.notes.map(n => Object.assign({}, n)), callT: 0, offT: 0, warnT: 0, fin: null, rivals, ref, lastS: S.s0 - 6, doneT: 0, dustAcc: 0, stoneAcc: 0, nos: game.nos, top: 0, air: 0, resets: 0, lamps: lights(S) };
      const st = R_.atS(S.R, S.s0 - 6, 0); placePlayer(st.x, st.z, st.h); game.player.y = game.player.gy = st.y; game.player.vx = game.player.vz = 0; game.player.burst = 0; syncMesh(game.player);
      game.nos = 0; setWaypoint(null); skyFor(S); setHeat(0); R_.where = true;
      $('rlHud').hidden = false; $('rlStage').textContent = (R_.champ ? 'Championship · stage ' + (R_.champ.i + 1) + ' of 4 · ' : 'Rally · ') + S.name;
      $('rlTime').textContent = '0:00.00'; $('rlSplit').hidden = true; $('rlWarn').hidden = true; $('rlCall').hidden = true; $('rlProg').style.width = '0%';
      $('rlTicks').replaceChildren(...S.splits.map(s => { const e = document.createElement('em'); e.style.left = ((s - S.s0) / S.len * 100).toFixed(1) + '%'; return e; }));
      $('rlInfo').textContent = 'Rivals: ' + rivals.map(r => r.name).join(' · ');
      countText(''); banner(S.name.toUpperCase(), (R_.champ ? 'Championship · stage ' + (R_.champ.i + 1) + ' of 4' : 'Rally stage') + ' · get ready!', 'var(--gold)'); sv.runs = (sv.runs || 0) + 1; ST.rallyRuns = (ST.rallyRuns || 0) + 1;
      if (!rallySave().voice || game.muted) $('rlInfo').textContent += ' · co-driver calls on screen';
    }
    R_.begin = rallyBegin;
    function countText(t, col){ const el = $('rlCount'); if (el.textContent !== t){ el.textContent = t; el.style.color = col || ''; el.classList.remove('pop'); void el.offsetWidth; if (t) el.classList.add('pop'); } }
    function rallyClear(silent){
      const run = R_.run; if (!run) return;
      if (run.lamps) freeObj(run.lamps.g);
      R_.run = null; game.nos = Math.max(game.nos, run.nos || 0); skyBack();
      $('rlHud').hidden = true; countText('');
      if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch(e){}
      if (!silent) void 0;
    }
    function rallyAbort(msg){ rallyClear(); R_.champ = null; if (msg) banner('RALLY OVER', msg, 'var(--pink)'); }
    R_.abort = rallyAbort;
    onHook('start', () => { $('rlRes').hidden = true; $('rlPick').hidden = true; if (R_.run) rallyClear(true); R_.champ = null; });
    addEventListener('keydown', e => { if (game.rebinding || e.repeat || (e.target && e.target.id === 'adminIn')) return; if (keyCode(e.code) === 'KeyX' && game.state === 'play' && R_.run){ e.preventDefault(); rallyAbort('You quit the stage'); } });
    // your car on loose ground: less grip from the side and less help straightening up, so it slides; rally cars and 4x4s cope better
    wrap('mfxCarMods', _mods => (P, dt) => {
        _mods(P, dt);
        if (!game.player || game.onFoot) return;
        const run = R_.run;
        if (run && (run.st === 'count' || run.st === 'done')){ P.accel = 0; }
        const s = game.player.surf; if (!s || !loose.has(s) && s.name !== 'mud' && s.name !== 'red soil' && s.name !== 'dry grass') return;
        const k = rallyK(game.player.spec), mud = s.name === 'mud' ? 1 : 0;
        P.stabK = (P.stabK === undefined ? 1 : P.stabK) * lerp(0.32 - mud * 0.08, 0.62, k);
        P.latK = (P.latK || 1) * lerp(0.8 - mud * 0.06, 0.95, k);
        P.mu *= lerp(1, 1.14, k); if (k) P.accel *= 1 + 0.08 * k;
      });

    onHook('frame', () => { if (R_.run && R_.sky){ game.dayT = R_.run.S.day; if (R_.run.S.rain) game.rainTarget = 1; } });

    /* ---------- every step of a run, and the dust / jumps everywhere in Rally Country ---------- */
    const last = { R: null, s: 0 };
    onHook('play', (dt, speed) => {
      const run = R_.run;
      if (!game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket || game.inSurface){ if (run) rallyAbort(''); last.R = null; return; }
      if (!R_.inMesh(game.player.x, game.player.z) && !run){ last.R = null; if (R_.where) R_.where = false; return; }
      if (!run && game.mode === 'free' && R_.inLand(game.player.x, game.player.z) && !R_.where){ R_.where = true;
        banner('RALLY COUNTRY', 'Four gravel stages · stop at a flag and press ' + keyName('use'), '#ffb08a'); blip(660, .15, 'triangle');
        const seen = game.save.areasSeen || (game.save.areasSeen = []); if (!seen.includes('Rally Country')){ seen.push('Rally Country'); persist(); addXP(150, 'New place: Rally Country'); ST.placesFound = (ST.placesFound || 0) + 1; } }
      const q = R_.roadAt(game.player.x, game.player.z), air = game.player.y - (game.player.gy || 0) > 0.05, vF = vFr(game.player);
      // jumps and crests: fly off the lip at the ramp's angle
      // (during a stage your progress along it counts, so the edge of the ramp works too)
      const jr = run && run.st !== 'count' ? { S: run.S, a: run.jS === undefined ? run.s : run.jS, b: run.s } : q && q.R.st && last.R === q.R ? { S: q.R.st, a: last.s, b: q.s } : null;
      if (run) run.jS = run.s;
      if (jr && !air && vF > 6){
        const S = jr.S, a = jr.a, b = jr.b;
        for (const J of S.jump) if (a < J.s && b >= J.s){ game.player.vy = clamp(vF * J.grade * 1.05, 2.5, 7.5); game.player.y += 0.06; blip(220, .2, 'triangle'); game.shake = Math.max(game.shake, 0.25); if (run) run.air++; }
        for (const C of S.crest) if (a < C.s && b >= C.s && vF > 17){ game.player.vy = clamp((vF - 14) * 0.22, 0.5, 3.2); game.player.y += 0.03; }
      }
      last.R = q ? q.R : null; last.s = q ? q.s : 0;
      // during a stage the keys you hold over a jump don't start flips (group Q's air stunts)
      if (run && air && LG.QA.held){ LG.QA.held.gas = LG.QA.held.brake = LG.QA.held.steer = true; }
      effects(dt, speed, q, air, run);
      if (!run) return;
      if (game.mode !== 'free' || game.mission){ rallyAbort(''); return; }
      if (game.heat > 0) setHeat(0);
      game.nos = 0;
      const S = run.S, R = S.R;
      if (run.st !== 'count' || ahGate(run, dt)) run.t += dt;   // the countdown waits for you (group AH)
      // where you are along the stage (only forwards, and only near the road)
      const p = R_.nearOn(R, game.player.x, game.player.z, run.i - 8, run.i + 60);
      // (a short cut that skips a big piece of the stage doesn't count: it's "off the stage" until you go back)
      const onIt = Math.abs(p.lat) < R.half + 12 && Math.abs(game.player.y - R.y[p.i]) < 6 && p.s - run.s < 80;
      if (onIt && p.s > run.s){ run.s = p.s; run.i = p.i; }
      if (run.st === 'count'){
        const st = R_.atS(R, S.s0 - 6, 0); game.player.x = st.x; game.player.z = st.z; game.player.h = st.h; game.player.vx = game.player.vz = 0;
        const n = Math.ceil(3 - run.t + 0.6);
        const L = run.lamps.L; L.forEach((m, i) => m.material.color.setHex(run.t > 0.6 + i ? 0xff2a3a : 0x331018));
        if (run.t < 0.6) countText('READY'); else if (n > 0){ if (n !== run.lastN){ tick(520, 0.12, 0.09); run.lastN = n; } countText(String(n)); }
        if (run.t >= 3.6){ run.st = 'go'; run.rt = 0; L.forEach(m => m.material.color.setHex(0x3aff6a)); countText('GO!', 'var(--gold)'); tick(1040, 0.3, 0.12); blip(1250, .2, 'triangle'); run.goT = 1.2; }
      } else if (run.st === 'go'){
        run.rt += dt; run.top = Math.max(run.top, vF);
        if (run.goT > 0 && (run.goT -= dt) <= 0) countText('');
        // splits
        while (run.split.length < S.splits.length && run.s >= S.splits[run.split.length]) showSplit(run, run.split.length, run.rt);
        // finish
        if (run.s >= S.s1){ run.fin = run.rt - (run.s - S.s1) / Math.max(4, vF); run.st = 'done'; run.doneT = 0; countText('FINISH!', 'var(--gold)'); blip(990, .2, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); say('Stage finished. Great driving!');
          const pl = run.rivals.filter(r => r.t[r.t.length - 1] < run.fin).length + 1; showSplit(run, S.splits.length, run.fin); void pl; }
        // the co-driver: call each note a few seconds before you get there
        // (one call at a time, a second apart, unless the bend is nearly here; bends already behind you are skipped)
        const ahead = 45 + Math.max(0, vF) * 2.4; run.gap = (run.gap || 0) - dt;
        while (run.noteI < run.notes.length && run.notes[run.noteI].e < run.s) run.noteI++;
        if (run.noteI < run.notes.length){ const n = run.notes[run.noteI], d = n.s - run.s; if (d < ahead && (run.gap <= 0 || d < 30)){ callNote(run, n, run.notes[run.noteI + 1]); run.noteI++; run.gap = 1.1; } }
        // off the stage: warn, then put you back
        if (!onIt || Math.abs(p.lat) > R.half + 10){ run.offT += dt; } else run.offT = Math.max(0, run.offT - dt * 2);
        const far = Math.hypot(game.player.x - R.x[run.i], game.player.z - R.z[run.i]);
        $('rlWarn').hidden = run.offT < 0.8; if (run.offT >= 0.8) $('rlWarn').textContent = 'Back to the stage! ' + (isTouch ? 'RESET puts you back' : keyName('reset') + ' puts you back');
        if (run.offT > 7 || far > 160){ run.offT = 0; run.resets++; const i = R_.sIdx(R, run.s); placePlayer(R.x[i], R.z[i], Math.atan2(R.tx[i], R.tz[i])); game.player.y = game.player.gy = R.y[i]; syncMesh(game.player); banner('', 'Back on the stage', 'var(--peach)'); }
        if (run.rt > 600){ rallyAbort('Too slow: the stage closed'); return; }
      } else if (run.st === 'done'){
        run.doneT += dt; const kk = Math.exp(-1.1 * dt); game.player.vx *= kk; game.player.vz *= kk;
        if (run.doneT > 2.6){ results(); return; }
      }
      if (run.callT > 0 && (run.callT -= dt) <= 0) $('rlCall').hidden = true;
      if (run.splitT > 0 && (run.splitT -= dt) <= 0) $('rlSplit').hidden = true;
      // the dashboard
      const tt = run.st === 'count' ? 0 : run.st === 'done' ? run.fin : run.rt;
      $('rlTime').textContent = sec(tt).replace(' s', '');
      $('rlProg').style.width = (clamp((run.s - S.s0) / S.len, 0, 1) * 100).toFixed(1) + '%';
    });
    function showSplit(run, q, t){
      const fin = q >= run.S.splits.length; if (!fin) run.split.push(t);
      const rows = run.rivals.map(r => ({ name: r.name, d: t - r.t[q], col: r.col })).sort((a, b) => a.d - b.d);
      const place = run.rivals.filter(r => r.t[q] < t).length + 1;
      const el = $('rlSplit'); el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); run.splitT = fin ? 3 : 4.5;
      el.replaceChildren(Object.assign(document.createElement('b'), { textContent: (fin ? 'FINISH' : 'SPLIT ' + (q + 1)) + ' · ' + sec(t) + ' · ' + ord(place) }),
        ...rows.map(r => { const d = document.createElement('div'); d.className = r.d <= 0 ? 'ahead' : 'behind'; d.append(Object.assign(document.createElement('span'), { textContent: r.name }), Object.assign(document.createElement('i'), { textContent: dsec(r.d) })); return d; }));
      tick(place === 1 ? 1320 : 880, 0.08, 0.07);
      if (!fin) say(place === 1 ? 'Split ' + (q + 1) + ', fastest!' : 'Split ' + (q + 1) + ', ' + ord(place));
    }

    /* ---------- dust clouds, mud, spray and stones ---------- */
    function effects(dt, speed, q, air, run){
      const s = game.player.surf; if (!s || air || speed < 5) return;
      const S = q && q.R.st, onRoad = !!q, hi = LG.pHigh() ? 1 : 0.55;
      const dust = S ? S.dust : onRoad ? [0.9, 0.86, 0.78] : s.name === 'red soil' ? [0.92, 0.64, 0.5] : s.name === 'dry grass' ? [0.95, 0.85, 0.66] : null;
      const sh = Math.sin(game.player.h), ch = Math.cos(game.player.h), vx = game.player.vx, vz = game.player.vz, gy = game.player.gy || 0;
      const slide = Math.abs(game.player.vx * ch - game.player.vz * sh);
      if (s.name === 'water'){
        run && (run.wet = 1);
        R_.dustAcc = (R_.dustAcc || 0) + dt * Math.min(40, speed * 1.4) * hi;
        while (R_.dustAcc > 1){ R_.dustAcc--; const side = Math.random() < 0.5 ? -1 : 1, x = game.player.x - sh * 1.2 + ch * side * 1.1, z = game.player.z - ch * 1.2 - sh * side * 1.1, out = 2 + Math.random() * 5;
          LG.PX.emit(x, gy + 0.2, z, ch * side * out + vx * 0.3, 2.5 + Math.random() * 4, -sh * side * out + vz * 0.3, 0.8, 0.35, 1.3, 0.78, 0.82, 0.8, 0.55, -10, 0.6); }
        if (!R_.splashT || game.time - R_.splashT > 0.6){ R_.splashT = game.time; if (typeof LG.pSplashSnd === 'function') LG.pSplashSnd(Math.min(1, speed / 25)); else blip(160, .2, 'triangle'); }
        return;
      }
      if (s.name === 'mud'){
        R_.dustAcc = (R_.dustAcc || 0) + dt * Math.min(30, speed * 0.9 + slide * 2) * hi;
        while (R_.dustAcc > 1){ R_.dustAcc--; const side = Math.random() < 0.5 ? -1 : 1, [x, z] = rearWheel(side), b = 0.22 + Math.random() * 0.1;
          LG.PX.emit(x, gy + 0.25, z, -vx * 0.12 + (Math.random() - 0.5) * 3 + ch * side * 2, 1.5 + Math.random() * 3.5, -vz * 0.12 + (Math.random() - 0.5) * 3 - sh * side * 2, 0.7, 0.18, 0.35, b * 1.5, b * 1.1, b * 0.7, 0.95, -11, 0.4);
          if (Math.random() < 0.3) LG.PX.emit(x, gy + 0.3, z, -vx * 0.08, 0.5, -vz * 0.08, 1.6, 0.8, 3, 0.4, 0.32, 0.22, 0.35, 0.2, 1.4); }
        if (game.player.owned){ const D = game.save.srDirt || (game.save.srDirt = {}), id = game.player.spec.id; D[id] = Math.min(1, (D[id] || 0) + dt * speed * 0.0012); }
        return;
      }
      if (!dust) return;
      // big billowing dust behind the car: more when you go fast or slide sideways
      R_.dustAcc = (R_.dustAcc || 0) + dt * Math.min(34, speed * 0.75 + slide * 3) * hi;
      while (R_.dustAcc > 1){ R_.dustAcc--; const side = Math.random() < 0.5 ? -1 : 1, [x, z] = rearWheel(side), j = () => Math.random() - 0.5, sc = 0.9 + Math.random() * 0.2;
        const out = 2.5 + Math.random() * 3.5;
        LG.PX.emit(x - sh * 0.6, gy + 1.2, z - ch * 0.6, vx * 0.5 + ch * side * out + j() * 1.5, 1.6 + Math.random() * 1.6, vz * 0.5 - sh * side * out + j() * 1.5, 2 + Math.random() * 1.2, 1.1, 4.2 + Math.random() * 1.6, dust[0] * sc, dust[1] * sc, dust[2] * sc, 0.55, 0.8, 1.7); }
      // stones flicked up from the wheels, pinging off the car
      R_.stoneAcc = (R_.stoneAcc || 0) + dt * Math.min(14, speed * 0.35) * hi;
      while (R_.stoneAcc > 1){ R_.stoneAcc--; const side = Math.random() < 0.5 ? -1 : 1, [x, z] = rearWheel(side), g = 0.25 + Math.random() * 0.15;
        LG.PX.emit(x, gy + 0.2, z, -vx * 0.2 + (Math.random() - 0.5) * 5, 2 + Math.random() * 4, -vz * 0.2 + (Math.random() - 0.5) * 5, 0.55, 0.09, 0.09, g, g * 0.95, g * 0.9, 1, -14, 0.2); }
      if (onRoad && speed > 9 && Math.random() < dt * speed * 0.18) ping();
    }

    /* ---------- results ---------- */
    function results(){
      const run = R_.run; if (!run || run.fin === null) return;
      const S = run.S, sv = rallySave(), t = run.fin;
      const all = [{ name: 'You', t, me: true }, ...run.rivals.map(r => ({ name: r.name, t: r.t[r.t.length - 1] }))].sort((a, b) => a.t - b.t), place = all.findIndex(o => o.me) + 1;
      const medal = [0, 3, 2, 1, 0][place], nb = !sv.best[S.id] || t < sv.best[S.id]; if (nb) sv.best[S.id] = +t.toFixed(2);
      const was = sv.medal[S.id] || 0; if (medal > was) sv.medal[S.id] = medal;
      const lenK = S.len / 2400, prize = Math.round([0, 7000, 4000, 2500, 1000][place] * lenK / 50) * 50 + (run.air ? Math.min(6, run.air) * 150 : 0), xp = [0, 260, 170, 120, 70][place] + (nb ? 40 : 0);
      addCash(prize); addXP(xp, 'Rally · ' + S.name); if (place === 1){ sv.wins = (sv.wins || 0) + 1; ST.rallyWins = (ST.rallyWins || 0) + 1; }
      gameEvent('rally', { stage: S.id, place, t, medal: MEDAL_N[medal] });
      const C = R_.champ; let champTxt = '';
      if (C){ C.t.push(t); run.rivals.forEach((r, j) => C.riv[j] += r.t[r.t.length - 1]); C.names = run.rivals.map(r => r.name); C.i++;
        const tot = C.t.reduce((a, b) => a + b, 0), cp = C.riv.filter(x => x < tot).length + 1; champTxt = `Championship after ${C.i} of 4: ${ord(cp)} · total ${sec(tot)}`; C.place = cp; C.tot = tot; }
      persist();
      $('rlResKick').textContent = (C ? 'Championship · stage ' + C.i + ' of 4' : 'Rally') + ' · ' + S.name;
      $('rlResTitle').textContent = place === 1 ? 'FASTEST! ' + MEDAL[3] : ord(place) + ' place ' + (MEDAL[medal] || '');
      $('rlResTime').textContent = sec(t) + (nb ? ' · NEW BEST!' : '') + (medal ? ' · ' + MEDAL_N[medal] + ' medal' : '');
      $('rlResList').replaceChildren(...all.map((o, i) => { const r = document.createElement('div'); if (o.me) r.className = 'me'; r.textContent = `${ord(i + 1)} · ${o.name} · ${sec(o.t)}` + (o.me || i === 0 ? '' : ' (' + dsec(o.t - all[0].t) + ')'); return r; }));
      $('rlResCash').textContent = `+${fmtR(prize)} · +${xp} XP` + (run.air ? ` · ${run.air} jump${run.air > 1 ? 's' : ''}` : '');
      $('rlResChamp').textContent = champTxt; $('rlResChamp').hidden = !champTxt;
      const lastChamp = C && C.i >= 4;
      $('rlResNext').hidden = !(C && !lastChamp) && !(!C && run.k < ST4.length - 1); $('rlResNext').textContent = C ? 'Next stage' : 'Next stage: ' + (ST4[run.k + 1] ? ST4[run.k + 1].name : '');
      R_.last = run.k; rallyClear(true);
      $('rlRes').hidden = false; $('touch').hidden = true; game.state = 'result';
      if (lastChamp) champEnd();
    }
    function champEnd(){
      const C = R_.champ; if (!C) return; const sv = rallySave(), tot = C.tot, place = C.place;
      const prize = [0, 30000, 12000, 6000, 2000][place], xp = [0, 900, 500, 300, 150][place];
      addCash(prize); addXP(xp, 'Rally Championship'); if (place === 1){ sv.trophy = (sv.trophy || 0) + 1; ST.rallyTrophies = (ST.rallyTrophies || 0) + 1; }
      if (!sv.champ || tot < sv.champ) sv.champ = +tot.toFixed(2); persist();
      gameEvent('rally', { stage: 'championship', place, t: tot });
      const all = [{ name: 'You', t: tot, me: true }, ...C.riv.map((t, j) => ({ name: C.names[j], t }))].sort((a, b) => a.t - b.t);
      $('rlResKick').textContent = 'Rally Championship · all 4 stages';
      $('rlResTitle').textContent = place === 1 ? 'CHAMPION! 🏆' : ord(place) + ' overall';
      $('rlResTime').textContent = 'Total ' + sec(tot) + (sv.champ === +tot.toFixed(2) ? ' · NEW BEST!' : '');
      $('rlResList').replaceChildren(...all.map((o, i) => { const r = document.createElement('div'); if (o.me) r.className = 'me'; r.textContent = `${ord(i + 1)} · ${o.name} · ${sec(o.t)}`; return r; }));
      $('rlResCash').textContent = `+${fmtR(prize)} · +${xp} XP` + (place === 1 ? ' · Trophy won!' : ''); $('rlResChamp').hidden = true;
      $('rlResNext').hidden = true; R_.champ = null;
      if (place === 1){ blip(1320, .3, 'triangle'); setTimeout(() => blip(1760, .4, 'triangle'), 200); }
    }
    $('rlResNext').onclick = () => { $('rlRes').hidden = true; resume(); const C = R_.champ; rallyBegin(C ? C.i : Math.min(ST4.length - 1, (R_.last || 0) + 1)); };
    $('rlResAgain').onclick = () => { $('rlRes').hidden = true; resume(); if (R_.champ){ R_.champ = { i: 0, t: [], riv: [0, 0, 0], names: null }; rallyBegin(0); } else rallyBegin(R_.last || 0); };
    $('rlResOn').onclick = () => { $('rlRes').hidden = true; R_.champ = null; resume(); };
  }
}
