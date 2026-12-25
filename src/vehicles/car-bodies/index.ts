// @ts-nocheck — converted from src/legacy/070-Z-car-bodies.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, api, clamp, define, game } from '@core';

/** boots exactly where src/legacy/070-Z-car-bodies.js used to run (src/modules/index.ts) */
export const slot = '070-Z-car-bodies';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly ZB_ARCH: any;
    zbPlan: any;
    makeCar: any;
    readonly nitroU: any;
    updateNitroFx: any;
    readonly glowTex: any;
    readonly newCar: any;
    freeObj: any;
    disposeCar: any;
    readonly CARS: any;
    readonly SEDAN: any;
    readonly COP: any;
    readonly SWAT: any;
    readonly AUTO: any;
    readonly TRAFFIC_SPECS: any;
  }
}

export function init(): void {
  const { genCars, HDR, scene, blobTex, matCache, cached, stdPaint, fancyPaint, glassMat, trimMat, chromeMat,
    caliperMat, lampMat, tailMat, amberMat, drlMat, quadPipeGeo, pipeHoleGeo, pipeHoleMat, bigPipeGeo,
    bigPipeHoleGeo, UP, hyperPipeGeo, wingGeo, endPlateGeo, slatGeo, scoopMat, louvreMat, ledRedMat, plateGeo,
    wellMat, barCoverMat, policeDecalMat, policeHoodMat, plateMat, decalMat, RIMS, rimMat, WR, V2, discMat2,
    extrudeSide, sculpt, makeWheel, bakeGroup, buildFar, bakeDeep } = LG;
  define({ makeCar: makeCarBase, freeObj: freeObjBase });   // wrappable: wrap('makeCar', next => …)
  provide({ get ZB_ARCH(){ return ZB_ARCH; }, zbPlan, makeCar, get nitroU(){ return nitroU; }, updateNitroFx,
    get glowTex(){ return glowTex; }, get newCar(){ return newCar; }, freeObj, disposeCar,
    get CARS(){ return CARS; }, get SEDAN(){ return SEDAN; }, get COP(){ return COP; }, get SWAT(){ return SWAT; },
    get AUTO(){ return AUTO; }, get TRAFFIC_SPECS(){ return TRAFFIC_SPECS; } });
  /* ================= group Z: smooth, detailed car bodies =================
     Every car body is lofted: a cross-section (a rounded "superellipse": flat-ish bonnet, rounded shoulders, a tucked-in
     rocker) is swept along the car between a side profile (bonnet, boot, nose and tail curves) and a plan shape with
     rounded corners, and the wheel arches are cut out of its lower edge. The glasshouse is lofted the same way on top:
     a raked windscreen and rear window, side windows, pillars and a painted roof. Lamps, grilles, intakes, badges and
     number plates are drawn flat and then draped onto the real surface with a few rays. Each brand has its own lamp
     "signature". Everything is worked out once per car model and kept (zbPlan), so traffic and police cost very little
     to build: the body is copied (it gets dented), every other part is shared. */
  const ZB = { cache: new WeakMap(), rc: new THREE.Raycaster(), ms: [] };
  const zbSm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const zbHash = s => { let h = 2166136261; s = String(s || ''); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const ZB_HAND = { hatch: 'hatch', sunset: 'coupe', rally: 'rally', tusker: 'pickup', kaze: 'coupe', hyper: 'supercar', blaze: 'coupe', legend: 'coupe', shadow: 'supercar', aero: 'supercar',
    phantom: 'hyper', nebula: 'hyper', crusher: 'monster', tide: 'amphib', compact: 'hatch', suv: 'suv', coupe: 'coupe', sedan: 'sedan', cop: 'sedan', swat: 'van', crown: 'hyper', tank: 'van' };
  function zbType(s){
    if (s.type && s.type !== 'bike' && s.type !== 'auto') return s.type;
    if (ZB_HAND[s.id]) return ZB_HAND[s.id];
    if (s.swat || s.tank) return 'van'; if (s.bed) return 'pickup'; if (s.monster) return 'monster'; if (s.amphib) return 'amphib'; if (s.hyper) return 'hyper';
    const [, h, l] = s.size; return h <= 0.48 ? 'supercar' : h <= 0.55 ? 'coupe' : h >= 1.0 ? 'van' : h >= 0.76 ? 'suv' : l < 4.0 ? 'hatch' : 'sedan';
  }
  // body styles: corner length and squareness (front/rear, in plan), nose/tail drop and rise, how far the top and the chin of
  // each end lean back, bonnet slope, boot lift, shoulder height, section roundness, haunches over the wheels, fender peaks,
  // and the glasshouse: windscreen base, roof ends, rear glass base, roof height at the back, roof width, rear style
  const ZB_BASE = { cF: 0.52, cR: 0.46, pF: 4.2, pR: 4.2, dF: 0.14, rF: 0.07, dR: 0.09, rR: 0.1, kF: 0.12, nF: 0.11, kR: 0.05, nR: 0.1, nose: 0.1, np: 1.4, deck: 0.02, wedge: 0.035, mF: 0.6, vF: 0.5, vR: 0.55,
    nt: 3.2, nb: 5, tk: 0.035, tb: 0.07, rT: 0.13, rTx: 1.5, rB: 0.08, crown: 0.03, hA: 0.012, fk: 0, waist: 0, fb: 0.62, rf: 0.36, rb: 0.45, rr: 0.1, hr: 0.84, gk: 0.86, rear: 'notch', doors: 4, wrapF: 0.14, wrapR: 0.1 };
  const ZB_TYPE = {
    kei: { wedge: 0.01, vF: 0.6, vR: 0.4, rT: 0.1, tb: 0.05, cF: 0.4, cR: 0.26, pF: 4.6, pR: 5.5, dF: 0.12, kF: 0.07, nose: 0.07, fb: 0.46, rf: 0.22, rb: 0.1, rr: 0.08, hr: 0.97, rear: 'box', gk: 0.93, nt: 4, kR: 0.02, nR: 0.07, wrapF: 0.08 },
    hatch: { rT: 0.12, cR: 0.34, pR: 4.6, rb: 0.16, rr: 0.1, hr: 0.92, rear: 'hatch', kR: 0.03 },
    rally: { cR: 0.34, pR: 4.6, rb: 0.16, rr: 0.1, hr: 0.92, rear: 'hatch', kR: 0.03, hA: 0.035, doors: 2 },
    sedan: {},
    limo: { cF: 0.6, doors: 6 },
    amphib: { doors: 2, rear: 'fast', rb: 0.6, rr: 0 },
    coupe: { vF: 0.55, np: 1.2, rT: 0.14, rTx: 1.8, tb: 0.085, crown: 0.028, cF: 0.72, pF: 3.3, dF: 0.13, kF: 0.2, nose: 0.13, rb: 0.78, rr: -0.04, hr: 0.8, rear: 'fast', nt: 3, gk: 0.82, fb: 0.72, doors: 2, hA: 0.025 },
    muscle: { rT: 0.1, tb: 0.05, cF: 0.5, pF: 4.4, dF: 0.07, rF: 0.05, kF: 0.05, nose: 0.04, deck: 0.03, rb: 0.6, rr: 0.02, hr: 0.82, rear: 'fast', nt: 3.6, mF: 0.6, gk: 0.84, doors: 2, hA: 0.03, kR: 0.02 },
    supercar: { wedge: 0, vF: 0.4, vR: 0.6, np: 1.0, rT: 0.13, rTx: 2, tb: 0.09, crown: 0.022, cF: 0.9, pF: 2.7, dF: 0.07, rF: 0.03, kF: 0.26, nF: 0.07, nose: 0.27, cR: 0.42, pR: 3.2, dR: 0.04, rR: 0.12, kR: 0.02, deck: 0.03, fb: 0.86, rf: 0.24, rb: 0.62, rr: 0.0, hr: 0.74,
      rear: 'fast', nt: 2.7, hA: 0.035, fk: 0.03, waist: 0.03, gk: 0.78, mF: 0.48, doors: 2, wrapF: 0.2 },
    hyper: { wedge: 0, vF: 0.4, vR: 0.6, np: 1.0, rT: 0.13, rTx: 2, tb: 0.1, crown: 0.022, cF: 0.95, pF: 2.6, dF: 0.07, rF: 0.03, kF: 0.28, nF: 0.07, nose: 0.28, cR: 0.42, pR: 3.2, dR: 0.03, rR: 0.12, kR: 0.02, deck: 0.04, fb: 0.9, rf: 0.24, rb: 0.7, rr: -0.05, hr: 0.72,
      rear: 'fast', nt: 2.6, hA: 0.045, fk: 0.035, waist: 0.04, gk: 0.76, mF: 0.46, doors: 2, wrapF: 0.22 },
    ev: { vF: 0.6, np: 1.2, rT: 0.15, rTx: 1.8, tb: 0.08, crown: 0.028, cF: 0.66, pF: 3.3, nt: 2.9, dF: 0.17, kF: 0.22, nose: 0.15, rb: 0.72, rr: 0.0, hr: 0.82, rear: 'fast', fb: 0.78, gk: 0.84, wrapF: 0.18 },
    suv: { wedge: 0.015, vF: 0.4, vR: 0.4, rT: 0.1, tb: 0.045, rB: 0.06, cF: 0.46, pF: 4.6, cR: 0.32, pR: 5, kF: 0.07, dF: 0.12, nose: 0.07, rb: 0.08, rr: 0.1, hr: 0.97, rear: 'box', nt: 4, gk: 0.9, kR: 0.03, hA: 0.025 },
    pickup: { wedge: 0, vF: 0.4, vR: 0.3, rT: 0.09, tb: 0.04, rB: 0.06, cF: 0.46, pF: 4.6, cR: 0.22, pR: 6, kF: 0.06, dF: 0.1, nose: 0.05, rb: 0.07, rr: 0.07, hr: 0.98, rear: 'cab', nt: 4, gk: 0.92, kR: 0.0, nR: 0.06, hA: 0.025, doors: 4 },
    monster: { rT: 0.09, tb: 0.04, rB: 0.06, cF: 0.46, pF: 4.6, cR: 0.22, pR: 6, kF: 0.06, dF: 0.1, nose: 0.05, rb: 0.07, rr: 0.07, hr: 0.98, rear: 'cab', nt: 4, gk: 0.92, kR: 0.0, nR: 0.06, doors: 2 },
    van: { wedge: 0, vF: 0.5, vR: 0.35, rT: 0.09, tb: 0.035, rB: 0.06, cF: 0.42, pF: 4.8, cR: 0.26, pR: 6, kF: 0.06, dF: 0.12, nose: 0.12, fb: 0.4, rf: 0.18, rb: 0.06, rr: 0.07, hr: 0.99, rear: 'box', nt: 4.6, gk: 0.94, kR: 0.01, nR: 0.06, doors: 5, wrapF: 0.1 },
    retro: { wedge: 0, rT: 0.15, tk: 0.05, tb: 0.06, pF: 3.4, nt: 2.8, mF: 0.6, dF: 0.11, kF: 0.07, rear: 'notch', doors: 2, hA: 0.03 },
  };
  const ZB_ARCH = WRk => WRk + 0.05;   // wheel arch opening radius (group W's kit parts use the same)
  // ---- the shape of one model: all the numbers, the loft functions and the finished geometry ----
  function zbMake(spec, fancy, Q){
    const [w, h, l] = spec.size, bb = (spec.lift || 0.42) - 0.22, t = Math.max(bb + Math.max(h, 0.5) * 0.9 + 0.22, bb + 0.7), H = t - bb, L = l / 2;
    const [cw, ch0, cl, cz] = spec.cabin, ch = ch0 * 0.9, zr = cz - cl / 2, zf = cz + cl / 2, wz = L - 0.85;
    const sport = fancy && h <= 0.55, wide = fancy && !!spec.wide;
    const WK = (sport ? 1.1 : 1) * (spec.wheelK || 1), WRk = WR * WK, AR = ZB_ARCH(WRk);
    const ty = zbType(spec), S = Object.assign({}, ZB_BASE, ZB_TYPE[ty] || {});
    if (spec.bed && ty !== 'pickup') Object.assign(S, ZB_TYPE.pickup);
    const Tb = t + 0.09, B0 = bb - 0.05, zF = L + 0.1, zB = -L - 0.1, W0 = w / 2;
    const cF = Math.min(S.cF, (zF - wz) + AR * 0.2, l * 0.3), cR = Math.min(S.cR, l * 0.22), zA = zF - cF, zAr = zB + cR;
    // where the glass meets the body: hatchbacks and boxy cars (SUVs, vans, kei cars) carry the roof and glass right to the tail
    const rBox = S.rear === 'box', rHatch = S.rear === 'hatch';
    const zW = Math.min(zf + S.fb, zF - 0.3), zD = rBox ? zB + 0.22 : rHatch ? Math.max(zB + 0.28, Math.min(zr - S.rb, zB + 0.36)) : Math.max(zr - S.rb, zB + 0.25);
    const hA = S.hA + (wide ? 0.05 : 0) + (sport ? 0.015 : 0);
    // centre-line height of the body (bonnet slopes down to the nose, the boot lifts a little), before the ends round off
    const Tc = z => Tb + S.wedge * clamp((zW - z) / (zW - zB), 0, 1) - (z > zW ? S.nose * Math.pow((z - zW) / (zF - zW), S.np) : 0) + (z < zD ? S.deck * zbSm(0, 0.35, (zD - z) / (zD - zB)) : 0);
    const haunch = z => Math.exp(-(((z - wz) / 0.62) ** 2)) + Math.exp(-(((z + wz) / 0.62) ** 2));
    // one station (a slice across the car) at z: bottom B, shoulder M, top T, half-width W and how far into each rounded end it is
    function station(z, wfIn, inArch){
      const uF = z > zA ? Math.min(1, (z - zA) / cF) : 0, uR = z < zAr ? Math.min(1, (zAr - z) / cR) : 0;
      const wf = wfIn != null ? wfIn : uF > 0 ? Math.pow(Math.max(0, 1 - Math.pow(uF, S.pF)), 1 / S.pF) : uR > 0 ? Math.pow(Math.max(0, 1 - Math.pow(uR, S.pR)), 1 / S.pR) : 1;
      // the bonnet and boot only roll over into the nose and tail over the last part of each rounded end (a crisp edge, not a pillow)
      const vF = clamp((uF - 1 + S.vF) / S.vF, 0, 1), vR = clamp((uR - 1 + S.vR) / S.vR, 0, 1), eF = 1 - Math.sqrt(Math.max(0, 1 - vF * vF)), eR = 1 - Math.sqrt(Math.max(0, 1 - vR * vR));
      let B = B0 + S.rF * eF + S.rR * eR, T = Tc(z) - S.dF * eF - S.dR * eR;
      for (const c of [wz, -wz]){ const dz = z - c; if (inArch === c || (inArch == null && Math.abs(dz) < AR - 1e-6)) B = Math.max(B, WRk + Math.sqrt(Math.max(0, AR * AR - dz * dz))); }
      T = Math.max(T, B + 0.1);
      const W = W0 * wf * (1 + hA * haunch(z)) * (1 - S.waist * Math.exp(-(((z - zr + 0.2) / 0.8) ** 2)));
      const M = clamp(B0 + S.mF * (Tb - B0), B + 0.05, T - 0.05);
      const fk = S.fk ? S.fk * Math.exp(-(((z - wz) / 0.55) ** 2)) * (1 - uF) + S.fk * 0.7 * Math.exp(-(((z + wz) / 0.5) ** 2)) * (1 - uR) : 0;
      // the doors are pressed inwards between the sill and the shoulder line, fading out before the wheels (close-up cars only)
      const sc = Q.sec[2] > 3 ? 0.03 * (1 - zbSm(wz - AR - 0.4, wz - AR + 0.02, Math.abs(z))) : 0;
      return { z, B, T, W, M, uF, uR, wf, fk, sc };
    }
    // one station's cross-section (right half, bottom centre to top centre): a flat floor, a tight rocker corner, the lower
    // side bulging out to the shoulder line (the widest point), the upper side leaning in (tumblehome), a rounded shoulder
    // and a gently crowned top. n = points per part [floor, rocker, lower side, upper side, shoulder, top]
    function secCurve(s, n){
      const P = [], W = s.W, tk = S.tk * W, tb = S.tb * W, hU = s.T - s.M, hL = s.M - s.B;
      const cr = Math.min(S.crown, hU * 0.25), ry = Math.min(S.rT, hU * 0.62), rx = Math.min(S.rT * S.rTx, (W - tb) * 0.42), by = Math.min(S.rB, hL * 0.45), bx = Math.min(S.rB * 1.3, (W - tk) * 0.4);
      const fk = s.fk || 0;
      for (let k = 0; k < n[0]; k++){ const x = (W - tk - bx) * k / n[0]; P.push([x, s.B + Math.min(0.02, hL * 0.05) * (x / Math.max(0.01, W)) ** 2]); }
      for (let k = 0; k < n[1]; k++){ const a = -Math.PI / 2 + k / n[1] * Math.PI / 2; P.push([W - tk - bx + bx * Math.cos(a), s.B + by + by * Math.sin(a)]); }
      for (let k = 0; k < n[2]; k++){ const u = k / n[2]; P.push([W - tk + tk * Math.sin(u * Math.PI / 2) - (s.sc || 0) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.4), s.B + by + (hL - by) * u]); }
      for (let k = 0; k < n[3]; k++){ const u = k / n[3]; P.push([W - tb * (0.35 * u + 0.65 * u * u) - (s.sc || 0) * 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.4)), s.M + (hU - cr - ry) * u]); }
      for (let k = 0; k < n[4]; k++){ const a = k / n[4] * Math.PI / 2; P.push([W - tb - rx + rx * Math.cos(a), s.T - cr - ry + ry * Math.sin(a) + fk * Math.sin(a)]); }
      const x0 = W - tb - rx;
      for (let k = 0; k <= n[5]; k++){ const u = k / n[5], x = x0 * (1 - u), xn = x / Math.max(0.01, W); P.push([x, s.T - cr + cr * (1 - (1 - u) * (1 - u)) + fk * zbSm(0.55, 0.85, xn)]); }
      return P;
    }
    const NQ = Q.sec, NJ = NQ.reduce((a, b) => a + b, 0) + 1, NH = [3, 3, 7, 5, 8, 6];
    // a whole station with the ends leaning back: the top of the nose and tail sit further in than the bumper line, and the chin tucks under
    function secPts(s){
      const C = secCurve(s, NQ), out = [];
      for (const [x, y] of C){
        let zo = 0;
        if (s.uF > 0 || s.uR > 0){
          const yb = s.B + 0.38 * (s.T - s.B), up = y > yb ? Math.pow(clamp((y - yb) / Math.max(0.01, s.T - yb), 0, 1), 1.7) : 0, dn = y < yb ? clamp((yb - y) / Math.max(0.01, yb - s.B), 0, 1) ** 2 : 0;
          zo = -(S.kF * up + S.nF * dn) * s.uF * s.uF + (S.kR * up + S.nR * dn) * s.uR * s.uR;
        }
        out.push([x, y, s.z + zo]);
      }
      return out;
    }
    // height of the top surface at x across the car (for things that sit on the body, like the glasshouse)
    const NU0 = NH[0] + NH[1] + NH[2];
    const topY = (x, z) => { const C = secCurve(station(z), NH), ax = Math.abs(x);
      for (let i = C.length - 1; i > NU0; i--){ const [x0, y0] = C[i], [x1, y1] = C[i - 1]; if (ax <= x1) return y0 + (y1 - y0) * (ax - x0) / Math.max(1e-5, x1 - x0); }
      return C[NU0][1]; };
    // half-width of the body side at height y (the shoulder line is the widest point)
    const sideX = (y, z) => { const C = secCurve(station(z), NH); let best = 0;
      for (let i = 1; i < C.length; i++){ const [x0, y0] = C[i - 1], [x1, y1] = C[i]; if ((y - y0) * (y - y1) <= 0 && y1 !== y0){ best = Math.max(best, x0 + (x1 - x0) * (y - y0) / (y1 - y0)); } }
      if (!best){ const s = station(z); best = y < s.B ? s.W * 0.9 : 0; }
      return best; };
    // ---- stations along the car: rounded ends by angle, the middle evenly, the arches by angle, with a step at each arch's ends ----
    const ST = [], add = (z, o) => ST.push(Object.assign({ z }, o || {}));
    const nE = Q.ends, nA = Q.arch, dzM = Q.dz;
    for (let k = 0; k <= nE; k++){ const ps = (1 - k / nE) * Math.PI / 2, u = Math.pow(Math.sin(ps), 2 / S.pR); add(zAr - cR * u, { wf: Math.pow(Math.cos(ps), 2 / S.pR), end: k < nE }); }
    for (let k = 1; k < nE + 1; k++){ const ps = k / nE * Math.PI / 2, u = Math.pow(Math.sin(ps), 2 / S.pF); add(zA + cF * u, { wf: Math.pow(Math.cos(ps), 2 / S.pF), end: true }); }
    const nM = Math.max(2, Math.ceil((zA - zAr) / dzM)); for (let k = 1; k < nM; k++) add(zAr + (zA - zAr) * k / nM);
    for (const c of [-wz, wz]){
      add(c - AR, { arch: null, o: 0 }); add(c + AR, { arch: null, o: 1 });
      for (let k = 0; k <= nA; k++){ const th = Math.PI * (1 - k / nA); add(c + AR * Math.cos(th), { arch: c, o: k === 0 ? 1 : k === nA ? 0 : 0.5 }); }
    }
    // drop plain stations that fall inside an arch or right next to another one; the arch and end stations stay
    ST.sort((a, b) => a.z - b.z || (a.o || 0) - (b.o || 0));
    const SS = [];
    for (const s of ST){
      const special = s.arch !== undefined || s.end;
      if (!special && [wz, -wz].some(c => Math.abs(s.z - c) < AR + 0.04)) continue;
      if (!special && SS.length && s.z - SS[SS.length - 1].z < dzM * 0.4) continue;
      SS.push(s);
    }
    const stn = SS.map(s => { const z = s.z; let wf = s.wf; if (wf == null){ /* arch/middle stations inside a rounded end */ }
      return Object.assign(station(z, s.end ? wf : null, s.arch === undefined ? undefined : s.arch), { step: s.arch === null }); });
    // ---- build the body: a grid of points per side; the steps at the arch ends get their own flat-shaded faces ----
    const pos = [], nor = [];
    const grid = (S0, S1) => {   // stations S0..S1 inclusive, smooth normals
      const ni = S1 - S0 + 1, P = new Float32Array(ni * NJ * 3), idx = [];
      for (let i = 0; i < ni; i++){ const C = secPts(stn[S0 + i]); for (let j = 0; j < NJ; j++) P.set(C[j], (i * NJ + j) * 3); }
      for (let i = 0; i < ni - 1; i++) for (let j = 0; j < NJ - 1; j++){ const a = i * NJ + j, b = a + 1, c = a + NJ, d = c + 1; idx.push(a, b, c, c, b, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
      const N = g.attributes.normal; for (let v = 0; v < N.count; v++) if (Math.abs(P[v * 3]) < 1e-5){ const ny = N.getY(v), nz = N.getZ(v), q = Math.hypot(ny, nz) || 1; N.setXYZ(v, 0, ny / q, nz / q); }
      const ng = g.toNonIndexed(); pos.push(ng.attributes.position.array); nor.push(ng.attributes.normal.array); g.dispose();
    };
    let s0 = 0;
    for (let i = 1; i < stn.length; i++){
      if (stn[i].z - stn[i - 1].z < 1e-4 && (stn[i].step || stn[i - 1].step)){
        // a vertical step where an arch starts or ends: flat faces between the two slices
        grid(s0, i - 1);
        const A = secPts(stn[i - 1]), Bq = secPts(stn[i]);
        const tri = [], tn = [];
        for (let j = 0; j < NJ - 1; j++){ for (const [p, q, r] of [[A[j], A[j + 1], Bq[j]], [Bq[j], A[j + 1], Bq[j + 1]]]){ tri.push(...p, ...q, ...r); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array); void tn;
        s0 = i;
      }
    }
    grid(s0, stn.length - 1);
    const half = (arrs) => { const n = arrs.reduce((a, x) => a + x.length, 0), o = new Float32Array(n); let k = 0; for (const x of arrs){ o.set(x, k); k += x.length; } return o; };
    const bodyGeo = zbMirror(half(pos), half(nor));
    // ---- the glasshouse ----
    const zG0 = zD, zG1 = zW, zRr = rBox ? clamp(zB + 0.38, zG0 + 0.1, cz - 0.2) : clamp(zr + S.rr, zG0 + 0.12, cz - 0.2), zRf = clamp(zf - S.rf, zRr + 0.3, zG1 - 0.25);
    const yR = t + ch * S.hr + 0.06, yC = t + ch + 0.06, yF = t + ch * 0.92 + 0.06;
    const gx0At = z => { const s = station(z); return Math.min(cw / 2, s.W - 0.05); };
    const gBase = z => topY(gx0At(z), z) - 0.012;
    const roofAt = z => {
      if (z <= zRr){ const s = clamp((z - zG0) / (zRr - zG0), 0, 1), yb = gBase(z); return yb + (yR - yb) * Math.pow(Math.sin(s * Math.PI / 2), S.rear === 'fast' ? 1.1 : 0.75); }
      if (z >= zRf){ const s = clamp((zG1 - z) / (zG1 - zRf), 0, 1), yb = gBase(z); return yb + (yF - yb) * (1 - Math.pow(1 - s, 1.45)); }
      const s = (z - zRr) / (zRf - zRr); return yR + (yF - yR) * s + (yC - (yR + yF) / 2) * 4 * s * (1 - s);
    };
    // glass stations, with exact ones where the roof starts and ends and at every pillar edge
    const gz = [], gAdd = (a, b, n) => { for (let k = 0; k <= n; k++) gz.push(a + (b - a) * k / n); };
    gAdd(zG0, zRr, Q.gR); gAdd(zRr, zRf, Q.gM); gAdd(zRf, zG1, Q.gF);
    const nDoor = S.doors >= 4 && l > 3.6 ? 4 : 2;
    const bars = []; // black pillars between the side windows: [z, width]
    if (nDoor === 4) bars.push([clamp(cz + 0.08, zRr + 0.4, zRf - 0.4), 0.09]); else bars.push([clamp(zr + 0.42, zRr + 0.12, zRf - 0.5), 0.07]);
    if ((S.doors >= 5 || rBox) && zRf - zRr > 2.0) bars.push([zRr + (bars[0][0] - zRr) * 0.45, 0.08]);
    if (S.doors === 6) bars.push([zRr + (bars[0][0] - zRr) * 0.5, 0.08]);
    const zC = S.rear === 'notch' ? zRr + 0.16 : S.rear === 'fast' ? zRr + 0.04 : S.rear === 'hatch' ? zRr + 0.12 : zRr + 0.05;
    for (const [z, bw] of bars) gz.push(z - bw / 2, z + bw / 2); gz.push(zC);
    gz.sort((a, b) => a - b); const GZ = []; for (const z of gz) if (!GZ.length || z - GZ[GZ.length - 1] > 0.004) GZ.push(z);
    const nS = Q.gs, nC = Q.gc, nT = Q.gt, NG = nS + nC + nT + 1;
    const gpos = [];
    for (const z of GZ){
      const x0 = gx0At(z), yb = gBase(z), yt = Math.max(yb + 0.0005, roofAt(z)), hh = yt - yb;
      const x1 = Math.max(0.1, Math.min(x0 - 0.04 - hh * 0.12, cw / 2 * S.gk)), rcy = Math.min(0.085, hh * 0.45), rcx = Math.min(0.15, x1 * 0.45, Math.max(0.02, hh * 1.4)), crown = Math.min(0.025, hh * 0.15);
      const wrapW = S.wrapF * zbSm(zRf - 0.3, zRf + 0.15, z), wrapB = S.wrapR * zbSm(zRr + 0.3, zRr - 0.1, z);
      const P = [];
      for (let j = 0; j < nS; j++){ const s = j / nS; P.push([x0 + (x1 - x0) * s, yb - 0.025 * (1 - s) + (yt - rcy - yb) * s]); }
      for (let k = 0; k < nC; k++){ const a = k / nC * Math.PI / 2; P.push([x1 - rcx + rcx * Math.cos(a), yt - rcy + rcy * Math.sin(a)]); }
      for (let m = 0; m <= nT; m++){ const s = m / nT, x = (x1 - rcx) * (1 - s); P.push([x, yt + crown * (1 - (1 - s) * (1 - s))]); }
      for (const [x, y] of P){ const xn = x / Math.max(0.1, x0); gpos.push(x, y, z - wrapW * xn * xn + wrapB * xn * xn); }
    }
    const NGs = GZ.length, gP = new Float32Array(gpos), gIdx = { glass: [], paint: [], trim: [] };
    for (let i = 0; i < NGs - 1; i++){
      const zm = (GZ[i] + GZ[i + 1]) / 2, reg = zm < zRr ? 'rear' : zm > zRf ? 'front' : 'roof';
      for (let j = 0; j < NG - 1; j++){
        let k;
        if (j >= nS + nC) k = reg === 'roof' ? 'paint' : j === nS + nC && reg === 'front' ? 'trim' : 'glass';
        else if (j >= nS) k = 'paint';
        else if (j === 0) k = 'trim';
        else if (bars.some(([z, bw]) => Math.abs(zm - z) < bw / 2)) k = 'trim';
        else if (zm < zC) k = 'paint';
        else k = 'glass';
        const a = i * NG + j, b = a + 1, c = a + NG, d = c + 1; gIdx[k].push(a, b, c, c, b, d);
      }
    }
    const gAll = new THREE.BufferGeometry(); gAll.setAttribute('position', new THREE.BufferAttribute(gP, 3)); gAll.setIndex([].concat(gIdx.glass, gIdx.paint, gIdx.trim)); gAll.computeVertexNormals();
    const gN = gAll.attributes.normal.array, gPart = list => { if (!list.length) return null; const p = new Float32Array(list.length * 3), n = new Float32Array(list.length * 3); list.forEach((v, i) => { p.set(gP.subarray(v * 3, v * 3 + 3), i * 3); n.set(gN.subarray(v * 3, v * 3 + 3), i * 3); }); return zbMirror(p, n); };
    const glassGeo = gPart(gIdx.glass), roofGeo = gPart(gIdx.paint), winTrim = gPart(gIdx.trim); gAll.dispose();
    for (const g of [bodyGeo, glassGeo, roofGeo]) if (g){ g.computeBoundingSphere(); g.computeBoundingBox(); }
    const P = { spec, fancy, ty, S, w, h, l, bb, t, H, L, cw, ch, cl, cz, zr, zf, wz, sport, wide, WK, WRk, AR, Tb, B0, zF, zB, W0, zA, zAr, cF, cR, zW, zD, zG0, zG1, zRr, zRf, nDoor, bars, zC,
      station, secCurve, topY, sideX, roofAt, gx0At, gBase, bodyGeo, glassGeo, roofGeo, winTrim, roofTop: roofAt(cz) + 0.02 };
    return P;
  }
  // mirror the right half (x >= 0) of a non-indexed mesh to make the whole thing; winding flips on the copy
  function zbMirror(p, n){
    const N = p.length, P = new Float32Array(N * 2), Nn = new Float32Array(N * 2);
    P.set(p); Nn.set(n);
    for (let i = 0; i < N; i += 9) for (let v = 0; v < 3; v++){ const src = i + (v === 0 ? 0 : v === 1 ? 6 : 3), dst = N + i + v * 3; P[dst] = -p[src]; P[dst + 1] = p[src + 1]; P[dst + 2] = p[src + 2]; Nn[dst] = -n[src]; Nn[dst + 1] = n[src + 1]; Nn[dst + 2] = n[src + 2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    const uv = new Float32Array(N * 2 / 3 * 2); for (let i = 0, k = 0; i < P.length; i += 3, k += 2){ uv[k] = P[i + 2] * 0.25 + 0.5; uv[k + 1] = P[i + 1] * 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  const ZB_Q = { h: { sec: [2, 3, 7, 5, 6, 4], ends: 11, arch: 14, dz: 0.11, gR: 6, gM: 8, gF: 8, gs: 5, gc: 5, gt: 4 }, l: { sec: [1, 2, 1, 1, 3, 2], ends: 5, arch: 6, dz: 0.3, gR: 3, gM: 4, gF: 4, gs: 2, gc: 3, gt: 2 },
    x: { sec: [0, 1, 0, 1, 1, 1], ends: 2, arch: 2, dz: 0.8, gR: 1, gM: 2, gF: 2, gs: 1, gc: 1, gt: 1 } };
  function zbPlan(spec, fancy, q){
    let C = ZB.cache.get(spec); if (!C) ZB.cache.set(spec, C = {});
    const key = (fancy ? 'f' : 't') + q; if (C[key]) return C[key];
    const t0 = performance.now(), P = zbMake(spec, fancy, ZB_Q[q]);
    if (q !== 'x') zbDetails(P, q === 'h');
    P.ms = performance.now() - t0; ZB.ms.push([spec.id, key, +P.ms.toFixed(1)]); if (ZB.ms.length > 60) ZB.ms.shift();
    return (C[key] = P);
  }
  // ---- small 2D helpers for lamps and grilles: outlines are lists of [u, v] in metres ----
  const zbRR = (w, h, r, n, cx, cy) => { const pts = []; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4); n = n || 4; cx = cx || 0; cy = cy || 0;
    for (const [x, y, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]])
      for (let k = 0; k <= n; k++){ const a = a0 + k / n * Math.PI / 2; pts.push([cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r]); }
    return pts; };
  const zbEll = (w, h, n, cx, cy) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [(cx || 0) + Math.cos(a) * w / 2, (cy || 0) + Math.sin(a) * h / 2]; });
  const zbN = (N, w, h) => N.map(([u, v]) => [u * w, v * h]);
  const zbGrow = (pts, d) => { let cx = 0, cy = 0; for (const [x, y] of pts){ cx += x; cy += y; } cx /= pts.length; cy /= pts.length;
    return pts.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + dx / l * d, y + dy / l * d]; }); };
  const zbShape = (pts, holes) => { const s = new THREE.Shape(pts.map(([x, y]) => V2(x, y))); if (holes) for (const hp of holes) s.holes.push(new THREE.Path(hp.map(([x, y]) => V2(x, y)))); return new THREE.ShapeGeometry(s); };
  // a strip of width wd along a polyline
  function zbRibbon(pts, wd){
    const P = [], n = pts.length, nrm = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    for (let i = 0; i < n - 1; i++){ const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], [a0, b0] = nrm[i], [a1, b1] = nrm[i + 1], h = wd / 2;
      P.push(x0 + a0 * h, y0 + b0 * h, 0, x0 - a0 * h, y0 - b0 * h, 0, x1 + a1 * h, y1 + b1 * h, 0, x1 + a1 * h, y1 + b1 * h, 0, x0 - a0 * h, y0 - b0 * h, 0, x1 - a1 * h, y1 - b1 * h, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const N = new Float32Array(P.length); for (let i = 2; i < N.length; i += 3) N[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g;
  }
  const zbArc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const zbDisc = (cx, cy, r, seg) => new THREE.CircleGeometry(r, seg || 16).translate(cx, cy, 0);
  const zbRing = (cx, cy, r0, r1, seg) => new THREE.RingGeometry(r0, r1, seg || 20, 1).translate(cx, cy, 0);
  // ---- depth maps of the body: what you would see looking straight at the front, the back or the side, 1-2 cm per pixel
  // (the body's triangles drawn into a grid in plain JS, keeping the nearest surface and its smooth normal). Any flat
  // drawing (a lamp, a grille, a plate) can then be laid exactly onto the curved surface.
  function zbDepth(geo, mode, res){
    const P = geo.attributes.position.array, Nr = geo.attributes.normal.array, sg = mode === 'rear' ? -1 : 1, ia = mode === 'side' ? 2 : 0, id = mode === 'side' ? 0 : 2;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let i = 0; i < P.length; i += 3){ const a = P[i + ia], b = P[i + 1]; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
    a0 -= res; b0 -= res; const NA = Math.ceil((a1 - a0) / res) + 2, NB = Math.ceil((b1 - b0) / res) + 2, D = new Float32Array(NA * NB).fill(-1e9), NN = new Float32Array(NA * NB * 3);
    for (let i = 0; i < P.length; i += 9){
      const ax = P[i + ia], ay = P[i + 1], bx = P[i + 3 + ia], by = P[i + 4], cx = P[i + 6 + ia], cy = P[i + 7];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
      const da = sg * P[i + id], db = sg * P[i + 3 + id], dc = sg * P[i + 6 + id];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - a0) / res - 0.5)), i1 = Math.min(NA - 1, Math.ceil((Math.max(ax, bx, cx) - a0) / res - 0.5));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - b0) / res - 0.5)), j1 = Math.min(NB - 1, Math.ceil((Math.max(ay, by, cy) - b0) / res - 0.5));
      for (let j = j0; j <= j1; j++){ const py = b0 + (j + 0.5) * res;
        for (let k = i0; k <= i1; k++){ const px = a0 + (k + 0.5) * res;
          const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area, w2 = 1 - w0 - w1;
          if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
          const d = w0 * da + w1 * db + w2 * dc, q = j * NA + k; if (d <= D[q]) continue;
          D[q] = d; for (let c = 0; c < 3; c++) NN[q * 3 + c] = w0 * Nr[i + c] + w1 * Nr[i + 3 + c] + w2 * Nr[i + 6 + c];
        } }
    }
    return { D, NN, a0, b0, res, NA, NB, sg, mode };
  }
  // the surface under (a, b): [depth, nx, ny, nz], blending the four nearest pixels (or the nearest filled one off the edge)
  function zbSample(M, a, b, out){
    const fa = (a - M.a0) / M.res - 0.5, fb = (b - M.b0) / M.res - 0.5, i0 = Math.floor(fa), j0 = Math.floor(fb), ta = fa - i0, tb = fb - j0;
    let ws = 0, d = 0, nx = 0, ny = 0, nz = 0;
    for (const [di, dj, w] of [[0, 0, (1 - ta) * (1 - tb)], [1, 0, ta * (1 - tb)], [0, 1, (1 - ta) * tb], [1, 1, ta * tb]]){
      const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= M.NA || j >= M.NB) continue; const q = j * M.NA + i; if (M.D[q] < -1e8 || w <= 0) continue;
      ws += w; d += M.D[q] * w; nx += M.NN[q * 3] * w; ny += M.NN[q * 3 + 1] * w; nz += M.NN[q * 3 + 2] * w; }
    if (ws < 1e-6){
      let best = -1, bd = 1e9; const ci = Math.round(fa), cj = Math.round(fb);
      for (let r = 1; r < 12 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++){ if (i < 0 || j < 0 || i >= M.NA || j >= M.NB) continue; const q = j * M.NA + i; if (M.D[q] < -1e8) continue; const e = (i - fa) ** 2 + (j - fb) ** 2; if (e < bd){ bd = e; best = q; } }
      if (best < 0) return false; ws = 1; d = M.D[best]; nx = M.NN[best * 3]; ny = M.NN[best * 3 + 1]; nz = M.NN[best * 3 + 2];
    }
    const l = Math.hypot(nx, ny, nz) || 1; out[0] = d / ws; out[1] = nx / l; out[2] = ny / l; out[3] = nz / l; return true;
  }
  // a place on a depth map to draw at: local u runs along +x (front), -x (rear, so it reads right from behind) or +z (side)
  const zbFrame = (M, cx, cy, su) => ({ M, cx, cy, su: su || 1 });
  const zbAt = (F, u, v) => { const o = [0, 0, 0, 0]; if (!zbSample(F.M, F.cx + F.su * u, F.cy + v, o)) return null; return F.M.mode === 'side' ? [o[0], F.cy + v, F.cx + F.su * u] : [F.cx + F.su * u, F.cy + v, F.M.sg * o[0]]; };
  // lay a flat drawing (x along u, y up, z = height off the surface) onto the body. Triangles are split only where the
  // body curves away from a straight edge by more than tol, so flat panels stay cheap and curved corners stay snug.
  function zbDrape(F, geo, lift, tol){
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position.array, U = g.attributes.uv ? g.attributes.uv.array : null, side = F.M.mode === 'side', o = [0, 0, 0, 0];
    const S = (u, v) => { const a = F.cx + F.su * u, b = F.cy + v; if (!zbSample(F.M, a, b, o)) return null; return side ? [o[0], b, a, o[1], o[2], o[3]] : [a, b, F.M.sg * o[0], o[1], o[2], o[3]]; };
    const oP = [], oN = [], oU = [], st = [], maxL = tol > 0.003 ? 0.5 : 0.3;
    for (let i = 0, t = 0; i < P.length; i += 9, t += 6) st.push([P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5], P[i + 6], P[i + 7], P[i + 8], U ? U[t] : 0, U ? U[t + 1] : 0, U ? U[t + 2] : 0, U ? U[t + 3] : 0, U ? U[t + 4] : 0, U ? U[t + 5] : 0]);
    while (st.length){
      const q = st.pop(), l0 = (q[0] - q[3]) ** 2 + (q[1] - q[4]) ** 2, l1 = (q[3] - q[6]) ** 2 + (q[4] - q[7]) ** 2, l2 = (q[6] - q[0]) ** 2 + (q[7] - q[1]) ** 2, mx = Math.max(l0, l1, l2);
      const e = mx === l0 ? 0 : mx === l1 ? 1 : 2, a = e, b = (e + 1) % 3, c = (e + 2) % 3;
      if (mx > 0.0001 && st.length < 40000){
        const mu = (q[a * 3] + q[b * 3]) / 2, mv = (q[a * 3 + 1] + q[b * 3 + 1]) / 2, sa = S(q[a * 3], q[a * 3 + 1]), sb = S(q[b * 3], q[b * 3 + 1]), sm = S(mu, mv);
        if (!sa || !sb || !sm) return null;
        const dev = Math.hypot(sm[0] - (sa[0] + sb[0]) / 2, sm[1] - (sa[1] + sb[1]) / 2, sm[2] - (sa[2] + sb[2]) / 2);
        if (dev > tol || mx > maxL * maxL){
          const V = k => [q[k * 3], q[k * 3 + 1], q[k * 3 + 2]], T = k => [q[9 + k * 2], q[10 + k * 2]], A = V(a), B = V(b), C = V(c), M = [mu, mv, (A[2] + B[2]) / 2];
          const tA = T(a), tB = T(b), tC = T(c), tM = [(tA[0] + tB[0]) / 2, (tA[1] + tB[1]) / 2];
          st.push([...A, ...M, ...C, ...tA, ...tM, ...tC], [...M, ...B, ...C, ...tM, ...tB, ...tC]); continue;
        }
      }
      for (let k = 0; k < 3; k++){ const sp = S(q[k * 3], q[k * 3 + 1]); if (!sp) return null; const d = q[k * 3 + 2] + (lift || 0);
        oP.push(sp[0] + sp[3] * d, sp[1] + sp[4] * d, sp[2] + sp[5] * d); oN.push(sp[3], sp[4], sp[5]); oU.push(q[9 + k * 2], q[10 + k * 2]); }
    }
    // every triangle faces out of the body, whichever way it was drawn
    for (let i = 0; i < oP.length; i += 9){
      const ax = oP[i + 3] - oP[i], ay = oP[i + 4] - oP[i + 1], az = oP[i + 5] - oP[i + 2], bx = oP[i + 6] - oP[i], by = oP[i + 7] - oP[i + 1], bz = oP[i + 8] - oP[i + 2];
      if ((ay * bz - az * by) * oN[i] + (az * bx - ax * bz) * oN[i + 1] + (ax * by - ay * bx) * oN[i + 2] < 0){
        for (let k = 0; k < 3; k++){ let t = oP[i + 3 + k]; oP[i + 3 + k] = oP[i + 6 + k]; oP[i + 6 + k] = t; t = oN[i + 3 + k]; oN[i + 3 + k] = oN[i + 6 + k]; oN[i + 6 + k] = t; }
        const j = i / 3 * 2; for (let k = 0; k < 2; k++){ const t = oU[j + 2 + k]; oU[j + 2 + k] = oU[j + 4 + k]; oU[j + 4 + k] = t; } }
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(oP, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(oN, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(oU, 2));
    return out;
  }
  // join pieces into one geometry (position, normal, uv); optionally add the mirror image (x -> -x) for the left side
  function zbJoin(list, mirror){
    if (!list.length) return null;
    const n = list.reduce((a, g) => a + g.attributes.position.count, 0) * (mirror ? 2 : 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2);
    let o = 0;
    for (const g of list){ const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) UV.set(g.attributes.uv.array, o * 2); o += c; }
    if (mirror){ const h = o;
      for (let i = 0; i < h; i += 3) for (let v = 0; v < 3; v++){ const s = i + (v === 0 ? 0 : v === 1 ? 2 : 1), d = h + i + v;
        P[d * 3] = -P[s * 3]; P[d * 3 + 1] = P[s * 3 + 1]; P[d * 3 + 2] = P[s * 3 + 2]; N[d * 3] = -N[s * 3]; N[d * 3 + 1] = N[s * 3 + 1]; N[d * 3 + 2] = N[s * 3 + 2]; UV[d * 2] = UV[s * 2]; UV[d * 2 + 1] = UV[s * 2 + 1]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    g.computeBoundingSphere(); return g;
  }
  // grille fills: drawn tiles that repeat (the shape's own metres are its texture coordinates)
  const zbFill = kind => cached('zbFill' + kind, () => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#040405'; g.fillRect(0, 0, 64, 64);
    let cell = 0.05;
    if (kind === 'mesh'){ g.fillStyle = '#2e2f36'; for (const [x, y] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]){ g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 26, y); g.lineTo(x, y + 22); g.lineTo(x - 26, y); g.closePath(); g.fill(); }
      g.fillStyle = '#040405'; for (const [x, y] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]){ g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 17, y); g.lineTo(x, y + 14); g.lineTo(x - 17, y); g.closePath(); g.fill(); } cell = 0.045; }
    else if (kind === 'honey'){ g.strokeStyle = '#34353c'; g.lineWidth = 6; const hx = (x, y) => { g.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); } g.closePath(); g.stroke(); };
      for (const [x, y] of [[0, 0], [32, 0], [64, 0], [16, 28], [48, 28], [0, 56], [32, 56], [64, 56], [16, 84], [48, 84], [16, -28], [48, -28]]) hx(x, y * 64 / 56); cell = 0.06; }
    else if (kind === 'slat'){ const gr = g.createLinearGradient(0, 0, 0, 16); gr.addColorStop(0, '#9a9ca6'); gr.addColorStop(0.5, '#e8eaf0'); gr.addColorStop(1, '#55575f'); for (let y = 0; y < 64; y += 16){ g.fillStyle = gr; g.save(); g.translate(0, y + 2); g.fillRect(0, 0, 64, 9); g.restore(); } cell = 0.08; }
    else if (kind === 'bar'){ for (let x = 0; x < 64; x += 16){ const gr = g.createLinearGradient(x, 0, x + 9, 0); gr.addColorStop(0, '#6c6e76'); gr.addColorStop(0.5, '#f0f2f8'); gr.addColorStop(1, '#55575f'); g.fillStyle = gr; g.fillRect(x + 3, 0, 9, 64); } cell = 0.07; }
    else if (kind === 'dots'){ g.fillStyle = '#26272d'; for (let y = 8; y < 64; y += 16) for (let x = (y / 16 | 0) % 2 * 8 + 8; x < 64; x += 16){ g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } cell = 0.05; }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / cell, 1 / cell); tx.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tx, metalness: 0.7, roughness: 0.35, envMap: game.envMap, envMapIntensity: 0.8 });
  });
  const zbReflMat = cached('zbRefl', () => new THREE.MeshStandardMaterial({ color: 0x2c2e36, metalness: 1, roughness: 0.22, envMap: game.envMap, envMapIntensity: 1.4 }));
  const zbLensMat = cached('zbLens', () => new THREE.MeshStandardMaterial({ color: 0x9fb0c0, metalness: 0.6, roughness: 0.03, envMap: game.envMap, envMapIntensity: 2.2, transparent: true, opacity: 0.2, depthWrite: false }));
  // an exhaust tip: a rolled edge, two walls, and a dark hole you look into (its end is at z = 0, the pipe runs forwards)
  const zbTips = {}, zbTip = r => zbTips[r] || (zbTips[r] = new THREE.LatheGeometry([[0.84, 0.2], [0.8, 0.03], [0.86, 0.004], [0.95, 0], [1.02, 0.008], [1, 0.03], [0.97, 0.24]].map(([a, y]) => V2(a * r, y)), 20).rotateX(Math.PI / 2)), zbTipHole = r => zbTips['h' + r] || (zbTips['h' + r] = new THREE.CircleGeometry(r * 0.83, 18).rotateY(Math.PI).translate(0, 0, 0.05));
  const zbRevMat = cached('zbRev', () => new THREE.MeshStandardMaterial({ color: 0xc8ccd6, emissive: 0x1c1e24, metalness: 0.4, roughness: 0.12, envMap: game.envMap }));
  // invented brand badges: simple original shapes (a drop, kolam dots, a wave, a leaf, a hexagon, wings, a bolt, a crown)
  function zbBadge(k, s){
    const P = [];
    if (k === 0){ P.push(zbShape([[0, 0.5 * s], ...zbArc(0, -0.12 * s, 0.3 * s, 0.3 * s, 0.35, -Math.PI - 0.35, 14)])); }
    else if (k === 1){ for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a + b) % 2 === 0) P.push(zbDisc(a * 0.3 * s, b * 0.3 * s, 0.11 * s, 10)); }
    else if (k === 2){ const pts = []; for (let i = 0; i <= 16; i++){ const x = (i / 16 - 0.5) * s; pts.push([x, Math.sin(i / 16 * Math.PI * 2) * 0.18 * s]); } P.push(zbRibbon(pts, 0.14 * s)); }
    else if (k === 3){ P.push(zbShape([[0, -0.5 * s], ...zbArc(-0.55 * s, 0, 0.75 * s, 0.5 * s, -0.75, 0.75, 8).map(([x, y]) => [x, y]), [0, 0.5 * s], ...zbArc(0.55 * s, 0, 0.75 * s, 0.5 * s, Math.PI - 0.75, Math.PI + 0.75, 8)])); }
    else if (k === 4){ const o = zbEll(s, s, 6), i = zbEll(s * 0.62, s * 0.62, 6); P.push(zbShape(o, [i]), zbDisc(0, 0, 0.12 * s, 10)); }
    else if (k === 5){ for (const sx of [-1, 1]) P.push(zbShape([[0.08 * sx * s, 0.05 * s], [0.6 * sx * s, 0.22 * s], [0.5 * sx * s, 0.02 * s], [0.38 * sx * s, -0.12 * s], [0.08 * sx * s, -0.1 * s]])); P.push(zbDisc(0, 0, 0.09 * s, 10)); }
    else if (k === 6){ P.push(zbShape([[0.1 * s, 0.5 * s], [-0.25 * s, -0.02 * s], [0.02 * s, -0.02 * s], [-0.12 * s, -0.5 * s], [0.25 * s, 0.06 * s], [-0.02 * s, 0.06 * s]])); }
    else { P.push(zbShape([[-0.45 * s, -0.3 * s], [0.45 * s, -0.3 * s], [0.5 * s, 0.32 * s], [0.25 * s, 0.05 * s], [0, 0.38 * s], [-0.25 * s, 0.05 * s], [-0.5 * s, 0.32 * s]])); }
    return P;
  }
  // cut the opening for the cabin out of the top of the body: each triangle there is clipped exactly along the edge of the hole
  function zbOpen(geo, cut){
    const p = geo.attributes.position, nr = geo.attributes.normal, uv = geo.attributes.uv, out = [];
    const V = i => [p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i), uv.getX(i), uv.getY(i)];
    const clip = (poly, f) => { const r = []; for (let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) r.push(a); if (fa >= 0 !== fb >= 0){ const t = fa / (fa - fb); r.push(a.map((v, k) => v + (b[k] - v) * t)); } } return r; };
    const emit = poly => { for (let i = 1; i < poly.length - 1; i++) out.push(poly[0], poly[i], poly[i + 1]); };
    const lim = [v => cut.x(v[2]) - v[0], v => cut.x(v[2]) + v[0], v => v[2] - cut.z0, v => cut.z1 - v[2]];
    for (let i = 0; i < p.count; i += 3){
      let T = [V(i), V(i + 1), V(i + 2)];
      if (T[0][4] + T[1][4] + T[2][4] < 1.2 || lim.some(f => T.every(v => f(v) <= 0))){ out.push(...T); continue; }
      for (const f of lim){ const o = clip(T, v => -f(v)); if (o.length > 2) emit(o); T = clip(T, f); if (T.length < 3) break; }
    }
    const n = out.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    out.forEach((v, i) => { P.set(v.slice(0, 3), i * 3); N.set(v.slice(3, 6), i * 3); U.set(v.slice(6), i * 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeBoundingSphere(); g.computeBoundingBox(); geo.dispose(); return g;
  }
  // ---- every part of a model that isn't the body or the glass, by material ----
  function zbDetails(P, hq){
    const { spec, ty, S, W0, zF, zB, wz, AR, WRk, B0, station, sideX, roofAt, gx0At, gBase } = P;
    const R = {}, C = {}, putR = (k, g) => g && (R[k] || (R[k] = [])).push(g), putC = (k, g) => g && (C[k] || (C[k] = [])).push(g);
    // depth maps of the nose and the tail (see zbDepth)
    const res = hq ? 0.01 : 0.02, mapF = zbDepth(P.bodyGeo, 'front', res), mapR = zbDepth(P.bodyGeo, 'rear', res), eMax = hq ? 0.0015 : 0.004;
    const frontF = (x, y) => zbFrame(mapF, x, y, 1), rearF = (x, y) => zbFrame(mapR, x, y, -1);
    const lay = (F, put, k, geo, d, ox, oy) => { if (!F || !geo) return; if (ox || oy) geo.translate(ox || 0, oy || 0, 0); geo.translate(0, 0, d); put(k, zbDrape(F, geo, 0, eMax)); };
    // ---- this model's look: lamp signature, grille and badge come from the brand, then the body type ----
    const bh = zbHash(spec.brand || spec.id), pick = (a, sh) => a[(bh >>> sh) % a.length];
    let head = pick(['wedge', 'rect', 'oval', 'slim', 'hex', 'split', 'wedge', 'rect'], 0), drl = pick(['line', 'L', 'C', 'brow', 'dots', 'arrow', 'ring', 'double'], 3);
    let tail = pick(['bar', 'C', 'block', 'slim', 'dots', 'vert', 'C', 'block'], 7), gsh = pick(['wide', 'hex', 'trap', 'oval', 'slot', 'wide'], 11), fill = pick(['mesh', 'honey', 'slat', 'bar', 'mesh'], 15);
    const badge = (bh >>> 19) % 8, chromey = ty === 'retro' || ty === 'limo' || ((bh >>> 22) & 3) === 0;
    let lowI = 'trap', sideI = false, fog = false, ebar = false, chromeBumper = false;
    const big = ty === 'suv' || ty === 'pickup' || ty === 'van' || ty === 'monster';
    if (ty === 'supercar' || ty === 'hyper'){ head = (bh & 1) ? 'slim' : 'wedge'; gsh = 'none'; fill = (bh & 2) ? 'honey' : 'mesh'; lowI = 'wide'; sideI = true; if (tail === 'block' || tail === 'vert') tail = 'slim'; }
    else if (ty === 'coupe' || ty === 'muscle'){ if (head === 'split') head = 'wedge'; if (ty === 'muscle'){ gsh = (bh & 1) ? 'wide' : 'trap'; fill = (bh & 2) ? 'honey' : 'slat'; } else sideI = (bh & 4) > 0; if (tail === 'vert') tail = 'bar'; }
    else if (ty === 'ev'){ gsh = 'blank'; fill = 'dots'; ebar = (bh & 1) === 1 || drl === 'line'; if (head === 'split' || head === 'oval') head = 'slim'; if (tail === 'vert' || tail === 'dots') tail = 'bar'; lowI = 'slim'; }
    else if (big){ if (head === 'slim' || head === 'oval') head = (bh & 1) ? 'rect' : 'split'; gsh = (bh & 2) ? 'tall' : 'hex'; if (fill === 'mesh') fill = 'slat'; fog = true; if (tail === 'slim' || tail === 'bar') tail = (bh & 4) ? 'vert' : 'block'; lowI = 'wide'; }
    else if (ty === 'kei'){ head = (bh & 1) ? 'oval' : 'rect'; gsh = 'slot'; tail = (bh & 2) ? 'vert' : 'block'; }
    else if (ty === 'retro'){ head = 'round'; gsh = 'oval'; fill = 'bar'; tail = 'dots'; chromeBumper = true; }
    else if (ty === 'limo'){ gsh = 'tall'; fill = 'bar'; }
    else if (ty === 'rally'){ fog = true; fill = 'mesh'; }
    if (spec.headRound) head = 'round';
    if (spec.tail === 'round') tail = 'dots'; else if (spec.tail === 'boomerang') tail = 'boom'; else if (spec.tail === 'halo') tail = 'halo';
    if (spec.hyper || spec.gtWing) chromeBumper = false;
    P.look = { head, drl, tail, gsh, fill, badge };
    // ---- the nose ----
    const sF = station(zF), Bf = sF.B, Tf = sF.T, Hf = Tf - Bf;
    const sR = station(zB), Br = sR.B, Tr = sR.T, Hr = Tr - Br;
    const low = Hf < 0.5;
    let wl = W0 * (low ? 0.56 : big ? 0.42 : 0.47), hl = clamp(Hf * (low ? 0.24 : 0.27), 0.065, big ? 0.22 : 0.18);
    if (head === 'slim'){ hl *= 0.62; wl *= 1.08; } if (head === 'round'){ hl = clamp(Hf * 0.32, 0.12, 0.2); wl = Math.max(hl * 2.15, W0 * 0.42); }
    if (head === 'oval' && ty === 'kei'){ hl = clamp(Hf * 0.34, 0.12, 0.22); wl = hl * 1.6; }
    const xH = W0 * 0.95 - wl / 2, yH = Math.min(Bf + Hf * (low ? 0.66 : 0.74), Tf - hl / 2 - 0.035);
    const FH = frontF(xH, yH);
    const dd = hq ? 1 : 0.6;   // layers stand a little less proud on traffic cars
    if (FH){
      const out = (k, g, d) => lay(FH, putR, k, g, d * dd);
      const cover = g => { if (hq) out('lens', g, 0.026); };   // a clear cover over the lamp
      const two = head === 'round', split = head === 'split';
      const NS = { wedge: [[-0.5, 0.02], [-0.4, -0.36], [0.24, -0.5], [0.5, -0.3], [0.5, 0.36], [0.38, 0.5], [-0.3, 0.34]], slim: [[-0.5, 0.18], [-0.42, -0.24], [0.3, -0.5], [0.5, -0.18], [0.47, 0.5], [-0.24, 0.42]],
        hex: [[-0.5, 0.0], [-0.33, -0.5], [0.36, -0.5], [0.5, -0.1], [0.43, 0.5], [-0.33, 0.5]] };
      const outline = two ? null : split ? zbRR(wl * 0.92, hl * 0.62, hl * 0.2, 3, 0, -hl * 0.12) : head === 'rect' ? zbRR(wl, hl, hl * 0.26, 4) : head === 'oval' ? zbEll(wl, hl, 26) : zbN(NS[head] || NS.wedge, wl, hl);
      if (two){
        const r = Math.min(hl * 0.5, wl * 0.23);
        for (const u of [-wl * 0.24, wl * 0.24]){ out('chrome', zbRing(u, 0, r * 0.96, r * 1.2, 24), 0.004); out(hq ? 'refl' : 'lamp', zbDisc(u, 0, r * 0.97, 24), 0.006);
          if (hq){ out('lamp', zbDisc(u, 0, r * 0.42, 18), 0.014); out('chrome', zbRing(u, 0, r * 0.42, r * 0.52, 18), 0.013); out('drl', zbRing(u, 0, r * 0.74, r * 0.84, 24), 0.016); } }
        if (hq) out('amber', zbRibbon([[wl * 0.45, -r * 0.6], [wl * 0.52, -r * 0.1]], 0.025), 0.012);
      } else {
        out('trim', zbShape(zbGrow(outline, 0.014)), 0.003);
        out(hq ? 'refl' : 'lamp', zbShape(outline), 0.007); cover(zbShape(zbGrow(outline, 0.004)));
        if (split){ // a slim LED bar on top, the main lamps lower down
          out('trim', zbShape(zbRR(wl + 0.02, hl * 0.2 + 0.02, 0.02, 2, 0, hl * 0.42)), 0.004); out('drl', zbShape(zbRR(wl, hl * 0.17, 0.015, 2, 0, hl * 0.42)), 0.012);
        }
        if (hq){
          const pr = Math.min(hl * (split ? 0.2 : 0.27), wl * 0.11), py = split ? -hl * 0.12 : -hl * 0.04, np = wl > 0.34 ? 2 : 1;
          for (let k = 0; k < np; k++){ const u = np === 1 ? wl * 0.12 : wl * (0.02 + k * 0.24); out('chrome', zbRing(u, py, pr, pr * 1.3, 20), 0.012); out('lamp', zbDisc(u, py, pr, 20), 0.014); }
          out('amber', zbRibbon([[wl * 0.32, -hl * 0.36], [wl * 0.46, -hl * 0.3]], Math.max(0.012, hl * 0.12)), 0.012);
        }
        if (!split){
          const t = Math.max(0.011, Math.min(0.02, hl * 0.13)), dP = {
            line: [[[-wl * 0.4, hl * 0.3], [wl * 0.42, hl * 0.36]]], double: [[[-wl * 0.4, hl * 0.32], [wl * 0.42, hl * 0.37]], [[-wl * 0.3, hl * 0.18], [wl * 0.42, hl * 0.22]]],
            L: [[[-wl * 0.4, hl * 0.32], [wl * 0.38, hl * 0.36], [wl * 0.42, -hl * 0.3]]], C: [zbArc(-wl * 0.12, -hl * 0.04, wl * 0.2, hl * 0.36, Math.PI * 0.35, Math.PI * 1.65, 14)],
            brow: [zbArc(0, -hl * 0.2, wl * 0.44, hl * 0.6, Math.PI * 0.86, Math.PI * 0.16, 16)], arrow: [[[wl * 0.4, hl * 0.34], [-wl * 0.38, hl * 0.02], [wl * 0.4, -hl * 0.3]]],
            dots: null, ring: null }[drl];
          if (dP) for (const pth of dP) out('drl', zbRibbon(pth, t), 0.016);
          else if (drl === 'dots') for (let k = 0; k < 4; k++) out('drl', zbDisc(-wl * 0.33 + k * wl * 0.16, -hl * 0.26, Math.max(0.011, hl * 0.09), 10), 0.016);
          else out('drl', zbRing(wl * 0.12, -hl * 0.04, Math.min(hl * 0.36, wl * 0.16), Math.min(hl * 0.36, wl * 0.16) + t, 24), 0.016);
        }
      }
      P.headAt = zbAt(FH, 0, 0);
    }
    // ---- grille, intakes, fog lamps, plate and badge (centre parts) ----
    const gap = Math.max(0.2, (xH - wl / 2) * 2 - 0.08);
    const gw = gsh === 'tall' ? Math.max(gap, W0 * 0.9) : gsh === 'slot' ? gap * 0.85 : gsh === 'blank' ? gap : Math.min(gap, W0 * 1.05);
    const gh = gsh === 'tall' ? Hf * 0.36 : gsh === 'slot' ? Math.min(0.07, Hf * 0.14) : gsh === 'blank' ? Math.min(0.08, Hf * 0.16) : gsh === 'oval' ? Hf * 0.3 : Hf * 0.26;
    const gy = gsh === 'tall' ? Bf + Hf * 0.58 : Math.min(yH - (gsh === 'slot' || gsh === 'blank' ? 0.0 : 0.03), Bf + Hf * 0.68);
    const plY = Bf + Hf * 0.3, iY = Bf + Hf * (low ? 0.17 : 0.15), iH = Math.min(low ? 0.16 : 0.12, Hf * 0.22), iW = W0 * (lowI === 'wide' ? 1.25 : lowI === 'slim' ? 0.9 : 1.05);
    const FC = frontF(0, (Bf + Tf) / 2);
    if (FC){
      const out = (k, g, d, ox, oy) => lay(FC, putC, k, g, d * dd, ox, oy - (Bf + Tf) / 2);
      if (gsh !== 'none'){
        const shp = gsh === 'hex' ? zbN([[-0.5, 0.2], [-0.38, -0.5], [0.38, -0.5], [0.5, 0.2], [0.42, 0.5], [-0.42, 0.5]], gw, gh) : gsh === 'trap' ? zbN([[-0.42, -0.5], [0.42, -0.5], [0.5, 0.5], [-0.5, 0.5]], gw, gh)
          : gsh === 'oval' ? zbEll(gw, gh, 28) : zbRR(gw, gh, Math.min(gh * 0.35, 0.05), 4);
        out(chromey || big ? 'chrome' : 'trim', zbShape(zbGrow(shp, big ? 0.03 : 0.018)), 0.004, 0, gy);
        out(gsh === 'blank' ? 'trim' : 'gr' + fill, zbShape(shp), 0.007, 0, gy);
        if (hq && gsh !== 'blank' && gsh !== 'slot' && (bh & 8)) out('chrome', zbRibbon([[-gw * 0.46, 0], [gw * 0.46, 0]], 0.014), 0.012, 0, gy - gh * 0.12);
      }
      if (ebar && FH) out('drl', zbRibbon([[-xH + wl * 0.3, 0], [xH - wl * 0.3, 0]], 0.012), 0.012, 0, yH + hl * 0.32);
      // the lower intake (with a lip under it) and the plate on the bumper
      const ish = lowI === 'wide' ? zbN([[-0.5, 0.5], [0.5, 0.5], [0.44, -0.5], [-0.44, -0.5]], iW, iH) : lowI === 'slim' ? zbRR(iW, iH * 0.55, 0.02, 3) : zbN([[-0.42, 0.5], [0.42, 0.5], [0.5, -0.5], [-0.5, -0.5]], iW, iH);
      out('trim', zbShape(zbGrow(ish, 0.016)), 0.003, 0, iY); out('grmesh', zbShape(ish), 0.006, 0, iY);
      out('trim', zbShape(zbRR(W0 * 1.5, 0.035, 0.015, 2)), 0.004, 0, Bf + 0.035);
      if (chromeBumper) out('chrome', zbShape(zbRR(W0 * 1.9, 0.055, 0.02, 2)), 0.012, 0, Bf + Hf * 0.36);
      const pg = new THREE.PlaneGeometry(0.46, 0.115, 4, 1); out('plate', pg, chromeBumper ? 0.02 : 0.014, 0, chromeBumper ? Bf + Hf * 0.22 : Math.max(Bf + 0.15, plY < iY + iH / 2 + 0.06 ? iY + 0.03 : plY));
      out('chrome', zbJoin(zbBadge(badge, 0.075).map(g => g.index ? g.toNonIndexed() : g)) , 0.016, 0, gsh === 'none' || gsh === 'blank' || gsh === 'slot' ? Math.min(Tf - 0.06, yH + 0.04) : gy + gh / 2 + (big ? 0.06 : 0.045));
    }
    // corner intakes on sports cars, fog lamps on trucks and rally cars
    if (sideI || fog){
      const F2 = frontF(W0 * 0.72, iY + 0.02);
      if (F2){ const out = (k, g, d) => lay(F2, putR, k, g, d * dd);
        if (sideI){ const s = zbN([[-0.45, 0.5], [0.5, 0.5], [0.5, -0.2], [0.3, -0.5], [-0.5, -0.5]], 0.26, 0.13); out('trim', zbShape(zbGrow(s, 0.012)), 0.003); out('grmesh', zbShape(s), 0.006); }
        else { out('trim', zbDisc(0, 0, 0.055, 16), 0.004); out('lamp', zbDisc(0, 0, 0.04, 16), 0.009); if (hq) out('chrome', zbRing(0, 0, 0.04, 0.05, 16), 0.008); }
      }
    }
    // ---- the tail ----
    const boxy = big || ty === 'kei';
    let wt = W0 * (boxy ? 0.3 : 0.46), ht = clamp(Hr * 0.2, 0.06, 0.15);
    if (tail === 'vert'){ wt = Math.min(0.16, W0 * 0.16); ht = clamp(Hr * 0.46, 0.25, 0.6); } if (tail === 'slim' || tail === 'bar'){ ht *= 0.6; } if (tail === 'dots' || tail === 'halo'){ ht = clamp(Hr * 0.24, 0.12, 0.2); wt = tail === 'dots' ? ht * 2.3 : ht * 1.1; }
    const xT = W0 * (tail === 'vert' ? 0.97 : 0.95) - wt / 2, yT = Math.min(Br + Hr * (tail === 'vert' ? 0.55 : 0.72), Tr - ht / 2 - 0.035);
    const FT = rearF(xT, yT);
    if (FT){
      // the rear frame looks forward, so "outwards" for the right-hand lamp is -u
      const out = (k, g, d) => { if (!g) return; g.scale(-1, 1, 1); lay(FT, putR, k, g, d * dd); };
      const NT = { slim: [[-0.5, 0.3], [0.5, 0.5], [0.5, -0.1], [0.3, -0.5], [-0.5, -0.2]], boom: [[-0.5, 0.15], [0.3, 0.5], [0.5, 0.1], [0.42, -0.5], [0.3, -0.5], [0.32, 0.05], [0.15, 0.1], [-0.5, -0.25]] };
      const lt = Math.max(0.011, Math.min(0.02, ht * 0.14));
      if (tail === 'dots' || tail === 'halo'){
        const r = ht * 0.5, us = tail === 'dots' ? [-wt * 0.25, wt * 0.25] : [0];
        for (const u of us){ out('chrome', zbRing(u, 0, r * 0.95, r * 1.15, 24), 0.004); out('tail', zbDisc(u, 0, r * 0.96, 24), 0.007);
          out('led', zbRing(u, 0, r * (tail === 'halo' ? 0.55 : 0.62), r * (tail === 'halo' ? 0.8 : 0.74), 24), 0.012);
          if (hq && u === us[0]) out('rev', zbDisc(u, 0, r * 0.28, 14), 0.011); }
      } else {
        const outline = tail === 'vert' ? zbRR(wt, ht, Math.min(wt * 0.4, 0.04), 3) : NT[tail] ? zbN(NT[tail], wt, ht) : zbRR(wt, ht, Math.min(ht * 0.3, 0.035), 3);
        out('trim', zbShape(zbGrow(outline, 0.012)), 0.003); out('tail', zbShape(outline), 0.007);
        const L2 = { bar: [[[-wt * 0.46, ht * 0.18], [wt * 0.44, ht * 0.18]]], slim: [[[-wt * 0.44, ht * 0.2], [wt * 0.44, ht * 0.36]]], boom: [[[-wt * 0.44, ht * 0.05], [wt * 0.28, ht * 0.38], [wt * 0.43, ht * 0.05], [wt * 0.38, -ht * 0.4]]],
          C: [zbArc(wt * 0.05, 0, wt * 0.36, ht * 0.32, -Math.PI * 0.62, Math.PI * 0.62, 14)], block: [[[-wt * 0.4, ht * 0.26], [wt * 0.4, ht * 0.26]], [[-wt * 0.4, 0], [wt * 0.4, 0]], [[-wt * 0.4, -ht * 0.26], [wt * 0.4, -ht * 0.26]]],
          vert: [[[0, ht * 0.42], [0, -ht * 0.3]]] }[tail] || [];
        for (const pth of L2) out('led', zbRibbon(pth, lt), 0.012);
        out('rev', zbShape(tail === 'vert' ? zbRR(wt * 0.6, ht * 0.14, 0.01, 2, 0, -ht * 0.38) : zbRR(wt * 0.2, ht * 0.32, 0.01, 2, -wt * 0.32, -ht * 0.12)), 0.01);
        if (hq) out('amber', zbShape(tail === 'vert' ? zbRR(wt * 0.6, ht * 0.08, 0.008, 2, 0, -ht * 0.22) : zbRR(wt * 0.14, ht * 0.26, 0.008, 2, wt * 0.38, -ht * 0.14)), 0.01);
      }
      P.tailAt = zbAt(FT, 0, 0);
    }
    // rear centre: light bar, plate, badge, the dark lower valance
    const RC = rearF(0, (Br + Tr) / 2);
    if (RC){
      const out = (k, g, d, oy) => { if (!g) return; lay(RC, putC, k, g, d * dd, 0, oy - (Br + Tr) / 2); };
      if (tail === 'bar') { out('tail', zbShape(zbRR(2 * (xT - wt / 2) + 0.04, Math.max(0.03, ht * 0.4), 0.012, 2)), 0.007, yT + ht * 0.18); out('led', zbRibbon([[-(xT - wt / 2), 0], [xT - wt / 2, 0]], 0.012), 0.012, yT + ht * 0.18); }
      if (hq){ const a = xT - wt / 2 - 0.035, y0 = Br + Hr * 0.24; if (a > 0.3) out('dark', zbRibbon([[-a, Hr * 0.7], [-a, 0.03], [-a + 0.03, 0], [a - 0.03, 0], [a, 0.03], [a, Hr * 0.7]], 0.008), 0.003, y0); }
      const pY = Br + Hr * (boxy ? 0.34 : 0.4);
      out('trim', zbShape(zbRR(0.56, 0.17, 0.02, 2)), 0.004, pY); out('plate', new THREE.PlaneGeometry(0.5, 0.125, 4, 1), 0.01, pY);
      out('trim', zbShape(zbRR(W0 * (P.sport ? 1.55 : 1.4), Math.min(0.12, Hr * 0.2), 0.03, 3)), 0.004, Br + Math.min(0.08, Hr * 0.13));
      out('chrome', zbJoin(zbBadge(badge, 0.07).map(g => g.index ? g.toNonIndexed() : g)), 0.012, Math.min(yT + ht * 0.6, Tr - 0.05));
      if (chromeBumper) out('chrome', zbShape(zbRR(W0 * 1.9, 0.05, 0.02, 2)), 0.012, Br + Hr * 0.24);
    }
    // ---- sides: sill strips, door shut lines, handles, mirrors, arch liners (all on the right; mirrored later) ----
    const sideStrip = (z0, z1, y0, y1, n, k, lift, wd) => {   // a band on the body side between two heights
      const pos = [], N = [];
      for (let i = 0; i < n; i++) for (const [za, zb2] of [[z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n]]){
        const q = (z, y) => { const x = sideX(y, z) + lift, x2 = sideX(y + 0.01, z) + lift, nx = 0.01, ny = -(x2 - x), l = Math.hypot(nx, ny); return [x, y, z, nx / l, ny / l, 0]; };
        const a = q(za, y0), b = q(za, y1), c = q(zb2, y0), d = q(zb2, y1);
        for (const v of [a, b, c, c, b, d]){ pos.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); }
      }
      void wd; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); putR(k, g);
    };
    const za0 = -wz + AR + 0.04, za1 = wz - AR - 0.04, sM = station(0);
    if (za1 > za0) for (let k = 0, n = hq ? 5 : 1; k < n; k++) sideStrip(za0, za1, sM.B + (sM.M - sM.B) * (0.08 + 0.26 * k / n), sM.B + (sM.M - sM.B) * (0.08 + 0.26 * (k + 1) / n), hq ? 22 : 3, 'trim', hq ? 0.012 : 0.003);
    // door shut lines: thin dark lines up the side, from the sill to the window
    const vLine = (z, y0, y1, n) => { const pos = [], N = [], e = 0.0045;
      for (let i = 0; i < n; i++){ const ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n, xa = sideX(ya, z) + (hq ? 0.005 : 0.0025), xb = sideX(yb, z) + (hq ? 0.005 : 0.0025);
        for (const [x, y, zz] of [[xa, ya, z - e], [xb, yb, z - e], [xa, ya, z + e], [xa, ya, z + e], [xb, yb, z - e], [xb, yb, z + e]]){ pos.push(x, y, zz); N.push(1, 0, 0); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); putR('dark', g); };
    const yDoor0 = sM.B + (sM.M - sM.B) * 0.4;
    const zd0 = Math.min(P.zG1 - 0.12, wz - AR - 0.1), zdB = P.bars[0][0], zd2 = Math.max(P.zr + 0.02, -wz + AR + 0.1);
    const doorZ = P.nDoor === 4 ? [zd0, zdB, zd2] : [zd0, Math.max(zdB + 0.04, -wz + AR + 0.12)];
    for (const z of doorZ) vLine(z, yDoor0, gBase(z) - 0.005, hq ? 16 : 3);
    if (hq) for (let k = 0; k < doorZ.length - 1; k++){ const z = doorZ[k + 1] + 0.26, y = gBase(z) - 0.1, x = sideX(y, z);
      putR(chromey ? 'chrome' : 'trim', new THREE.BoxGeometry(0.02, 0.028, 0.17).translate(x + 0.006, y, z).toNonIndexed()); }
    // the cabin is a real space: a tub (floor, side walls, front and back) goes down inside the body, and the metal under the
    // windows is cut away below, so the driver and the seats sit in the car instead of being buried in it
    const cut = hq || (LG.GFX_HIGH && !LG.isTouch) ? { z0: S.rear === 'box' || S.rear === 'hatch' ? P.zG0 + 0.12 : Math.max(P.zG0 + 0.1, P.zr - 0.12), z1: P.zG1 - 0.14, x: z => gx0At(z) - 0.035 } : null;
    if (cut && cut.z1 - cut.z0 > 0.8){
      P.cut = cut; const n = hq ? 16 : 6, fl = P.bb + 0.16, pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...c, ...b, ...d);
      const rib = z => { const near = Math.min(Math.abs(z - wz), Math.abs(z + wz)) < AR + 0.06, x = cut.x(z) + 0.004, yt = P.topY(x, z) + 0.004, yf = Math.min(yt - 0.1, near ? WRk + AR + 0.04 : fl), xf = Math.min(x - 0.02, sideX(yf + 0.1, z) - 0.07);
        return [[x, yt, z], [xf, yf + 0.06, z], [xf - 0.06, yf, z], [0, yf, z]]; };
      const R0 = []; for (let i = 0; i <= n; i++) R0.push(rib(cut.z0 + (cut.z1 - cut.z0) * i / n));
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) quad(R0[i][k], R0[i][k + 1], R0[i + 1][k], R0[i + 1][k + 1]);
      for (const [r, f] of [[R0[0], 1], [R0[n], 0]]){ const top = [0, P.topY(0, r[0][2]) + 0.004, r[0][2]]; for (let k = 0; k < 3; k++) f ? pos.push(...top, ...r[k + 1], ...r[k]) : pos.push(...top, ...r[k], ...r[k + 1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); putR('trim', g);
      // a dark cover on what is left of the metal under the glass (the parcel shelf, and the strip in front of the dashboard)
      for (const [a, b] of [[P.zG0 + 0.06, cut.z0], [cut.z1, P.zG1 - 0.04]]) if (b - a > 0.03){ const q = [], m = 6, f = (u, z) => { const x = u * (gx0At(z) - 0.03); return [x, P.topY(x, z) + 0.008, z]; }; for (let i = 0; i < m; i++){ const A = f(i / m, a), B2 = f((i + 1) / m, a), C2 = f(i / m, b), D2 = f((i + 1) / m, b); q.push(...A, ...C2, ...B2, ...B2, ...C2, ...D2); }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g2.computeVertexNormals(); putR('trim', g2); }
    }
    // a pickup without a bed cover gets a real open load bed: a ribbed floor and four walls sunk into the body behind the cab
    if (cut && ty === 'pickup' && !spec.bed && P.zG0 - zB > 0.9){
      const bed = P.bedCut = { z0: zB + 0.2, z1: P.zG0 - 0.1, x: z => station(z).W * 0.86 }, n = hq ? 14 : 4, pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...c, ...b, ...d), fl = Math.max(WRk + AR + 0.05, P.Tb - 0.46);
      const rib = z => { const x = bed.x(z) + 0.004; return [[x, P.topY(x, z) + 0.004, z], [x - 0.03, fl, z], [0, fl, z]]; }, B1 = []; for (let i = 0; i <= n; i++) B1.push(rib(bed.z0 + (bed.z1 - bed.z0) * i / n));
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) quad(B1[i][k], B1[i][k + 1], B1[i + 1][k], B1[i + 1][k + 1]);
      for (const [q, f] of [[B1[0], 1], [B1[n], 0]]){ const top = [0, P.topY(0, q[0][2]) + 0.004, q[0][2]]; for (let k = 0; k < 2; k++) f ? pos.push(...top, ...q[k + 1], ...q[k]) : pos.push(...top, ...q[k], ...q[k + 1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); putR('trim', g);
      if (hq){ const zm = (bed.z0 + bed.z1) / 2, bl = bed.z1 - bed.z0; for (let x = 0.1; x < bed.x(zm) - 0.12; x += 0.17) putR('trim', new THREE.BoxGeometry(0.07, 0.022, bl - 0.06).translate(x, fl + 0.011, zm).toNonIndexed());   // ribs, rails and tie-down hooks
        putR('chrome', new THREE.CylinderGeometry(0.018, 0.018, bl - 0.1, 8).rotateX(Math.PI / 2).translate(bed.x(zm) + 0.03, P.topY(bed.x(zm) + 0.03, zm) + 0.05, zm).toNonIndexed()); for (const z of [bed.z0 + 0.12, zm, bed.z1 - 0.12]) putR('chrome', new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6).translate(bed.x(z) + 0.03, P.topY(bed.x(z) + 0.03, z) + 0.02, z).toNonIndexed()); }
    }
    // the thin gaps round the bonnet, the boot and the bumpers, laid on the real surface with a few rays
    if (hq){
      const pm = new THREE.Mesh(P.bodyGeo, wellMat), o = new THREE.Vector3(), d = new THREE.Vector3(), t = new THREE.Vector3(), sd = new THREE.Vector3(); pm.updateMatrixWorld();
      const gap = (pts, down) => {   // pts = [x, z] seen from above, or [y, z] seen from the side
        const H = []; for (let i = 0; i < pts.length - 1; i++){ const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(a1 - a0, b1 - b0) / 0.07)); for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++){ const a = a0 + (a1 - a0) * k / n, b = b0 + (b1 - b0) * k / n;
            if (down) ZB.rc.set(o.set(a, 6, b), d.set(0, -1, 0)); else ZB.rc.set(o.set(6, a, b), d.set(-1, 0, 0)); const h = ZB.rc.intersectObject(pm)[0]; if (h) H.push([h.point.clone(), h.face.normal.clone()]); } }
        const pos = [], N = []; for (let i = 0; i < H.length - 1; i++){ const [p, n] = H[i], [q, m] = H[i + 1]; if (p.distanceTo(q) > 0.22) continue; t.subVectors(q, p).normalize(); sd.crossVectors(n, t).multiplyScalar(0.004);
          const c = (v, w, s) => { pos.push(v.x + sd.x * s + w.x * 0.003, v.y + sd.y * s + w.y * 0.003, v.z + sd.z * s + w.z * 0.003); N.push(w.x, w.y, w.z); }; c(p, n, 1); c(q, m, 1); c(p, n, -1); c(p, n, -1); c(q, m, 1); c(q, m, -1); }
        if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); putR('dark', g); };
      const xh = W0 * 0.76, zn = zF - (ty === 'supercar' || ty === 'hyper' ? 0.52 : 0.3), z0 = P.zG1 + 0.03; if (zn - z0 > 0.25) gap([[xh, z0], [xh * 0.95, zn - 0.14], [xh * 0.84, zn - 0.03], [xh * 0.6, zn], [0, zn + 0.03]], true);
      if ((S.rear === 'notch' || S.rear === 'fast') && !spec.hyper && !spec.bed && P.zG0 - zB > 0.4) gap([[0, P.zG0 - 0.05], [xh * 0.9, P.zG0 - 0.05], [xh * 0.96, P.zG0 - 0.12], [xh * 0.93, zB + 0.16]], true);
      const a = 0.62, zq = wz + AR * Math.cos(a), yq = WRk + AR * Math.sin(a); gap([[yq, zq], [Math.max(yq + 0.03, yH - hl * 0.5), zq + 0.05], [Math.max(yq + 0.03, yH - hl * 0.45), zF - 0.3]], false); gap([[yq, -zq], [Math.max(yq + 0.03, Br + Hr * 0.5), -zq - 0.05], [Math.max(yq + 0.03, Br + Hr * 0.5), zB + 0.24]], false);
    }
    // mirrors at the front of the side windows
    { const zm = P.zG1 - Math.min(0.32, (P.zG1 - P.zRf) * 0.55), ym = gBase(zm) + 0.05, xm = sideX(ym - 0.04, zm) - 0.03;
      const hs = new THREE.SphereGeometry(1, hq ? 14 : 8, hq ? 10 : 5, 0, Math.PI * 2, 0, Math.PI); { const q = hs.attributes.position; for (let i = 0; i < q.count; i++){ const f = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); q.setXYZ(i, f(q.getX(i), 0.62), f(q.getY(i), 0.62), f(q.getZ(i), 0.8)); } hs.computeVertexNormals(); }
      hs.scale(0.105, 0.056, 0.072).translate(xm + 0.16, ym + 0.03, zm + 0.015); putR('paint', hs.toNonIndexed());
      putR('trim', new THREE.BoxGeometry(0.1, 0.035, 0.07).translate(xm + 0.05, ym - 0.005, zm + 0.02).toNonIndexed());
      putR('glass', new THREE.CircleGeometry(1, 16).scale(0.1, 0.048, 1).rotateY(Math.PI).translate(xm + 0.165, ym + 0.02, zm - 0.052).toNonIndexed());
      if (hq) putR('amber', new THREE.BoxGeometry(0.08, 0.01, 0.03).translate(xm + 0.2, ym - 0.03, zm + 0.05).toNonIndexed()); }
    // side indicator behind the front wheel
    if (hq){ const z = wz - AR - 0.16, y = sM.M + 0.02, x = sideX(y, z); putR('amber', new THREE.BoxGeometry(0.01, 0.022, 0.07).translate(x + 0.003, y, z).toNonIndexed()); }
    // a thin rolled lip of paint round every wheel arch
    if (hq) for (const c of [-wz, wz]){ const lip = new THREE.TorusGeometry(AR + 0.006, 0.016, 5, 22, Math.PI); lip.rotateY(Math.PI / 2);
      putR('paint', lip.translate(station(c).W * (1 - S.tk) - 0.014, WRk, c).toNonIndexed()); }
    // wheel arch liners: dark half-tubes over each wheel and a wall inside, so you can't see through under the car
    for (const c of [-wz, wz]){
      const r = AR - 0.005, xo = W0 * (1 + 0.012) - 0.2;
      putR('dark', new THREE.CylinderGeometry(r, r, 0.42, hq ? 18 : 10, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(xo, WRk, c).toNonIndexed());
      putR('dark', new THREE.CircleGeometry(r, hq ? 18 : 10, 0, Math.PI).rotateY(Math.PI / 2).translate(xo - 0.21, WRk, c).toNonIndexed());
    }
    // wipers resting at the bottom of the windscreen
    if (hq){ const z = P.zG1 - 0.13, y = roofAt(z), y2 = roofAt(z - 0.05), a = Math.atan2(y2 - y, 0.05);
      for (const [xa, xb] of [[-gx0At(z) * 0.86, -0.04], [0.04, gx0At(z) * 0.8]]){ const ln = xb - xa, b = new THREE.BoxGeometry(ln, 0.014, 0.022); b.rotateZ(0.05).rotateX(-a); b.translate((xa + xb) / 2, y + 0.012, z); putC('trim', b.toNonIndexed()); } }
    // window seals and black pillars come from the glasshouse (bright chrome on posh and old-style cars)
    if (P.winTrim) putC(chromey && ty !== 'supercar' && ty !== 'hyper' ? 'chrome' : 'trim', P.winTrim);
    if (hq){
      // a shark-fin aerial at the back of the roof, and the fuel flap (a charging flap on electric cars) on the right rear wing
      if (ty !== 'retro' && ty !== 'van' && !spec.rack){ const z = P.zRr + Math.min(0.22, (P.zRf - P.zRr) * 0.12), y = roofAt(z); const fin = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); fin.scale(0.03, 0.055, 0.12).translate(0, y - 0.004, z); putC('trim', fin.toNonIndexed()); }
      const zc = -wz + AR + 0.22, yc = sM.M + 0.07, xc = sideX(yc, zc);
      if (zc < (P.bars[0] ? P.bars[0][0] : 0) && xc > 0.3){ const ring = new THREE.RingGeometry(0.075, 0.083, 18).rotateY(Math.PI / 2).translate(xc + 0.0025, yc, zc); putC('dark', ring.toNonIndexed());
        if (ty === 'ev') putC('chrome', new THREE.CircleGeometry(0.018, 10).rotateY(Math.PI / 2).translate(xc + 0.003, yc, zc + 0.03).toNonIndexed()); }
    }
    // ---- done: one geometry per material ----
    // traffic cars share fewer materials (fewer draw calls): LED strips join the lenses, small lights join the chrome
    const remap = hq ? (k => k) : (k => k === 'led' ? 'tail' : k === 'rev' || k === 'amber' ? 'chrome' : k === 'refl' ? 'trim' : k.startsWith('gr') ? 'grmesh' : k === 'glass' ? null : k);
    const parts = {}, lists = {};
    for (const [src, mir] of [[R, true], [C, false]]) for (const k in src){ const k2 = remap(k); if (!k2) continue; const L = lists[k2] || (lists[k2] = []);
      if (mir){ const m = zbJoin(src[k], true); if (m) L.push(m); } else for (const g of src[k]) L.push(g.attributes.uv ? g : (g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)), g)); }
    for (const k in lists) if (lists[k].length) parts[k] = lists[k].length === 1 ? lists[k][0] : zbJoin(lists[k], false);
    P.parts = parts;
    if (P.cut) P.bodyGeo = zbOpen(P.bodyGeo, P.cut); if (P.bedCut) P.bodyGeo = zbOpen(P.bodyGeo, P.bedCut);
    // where the lamps are, for the glows at night and the cracked-lamp damage
    const hA = P.headAt || [W0 * 0.6, Bf + Hf * 0.7, zF - 0.06], tA = P.tailAt || [W0 * 0.6, Br + Hr * 0.7, zB + 0.06];
    P.lamps = { hx: hA[0] + wl * 0.12, hy: hA[1], hz: hA[2] + 0.04, tx: tA[0], ty: tA[1], tz: tA[2] - 0.05, hw: wl, hh: hl, tw: wt, th: ht };
  }
  function makeCar(...a){ return api.makeCar.apply(this, a); }   // wrappable: wrap('makeCar', next => …)
  function makeCarBase(spec, color, kind, target, opts){
    opts = opts || {};
    if (spec.bike) return makeBike(spec, color, kind, target, opts);
    if (spec.auto) return makeAuto(spec, color, kind, target, opts);
    const fancy = kind === 'player' || kind === 'show';
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    // real cars are low: the side of the body is about as tall as the wheel, the glass sits on top of that
    const [w, h, l] = spec.size, bb = (spec.lift || 0.42) - 0.22, t = Math.max(bb + Math.max(h, 0.5) * 0.9 + 0.22, bb + 0.7), H = t - bb, L = l / 2;
    const [cw, ch0, cl, cz] = spec.cabin, ch = ch0 * 0.9, zr = cz - cl / 2, zf = cz + cl / 2, wz = L - 0.85;
    const copCol = kind === 'police' && !spec.swat ? 0xf2f2f2 : color, bodyMat = fancy ? fancyPaint(copCol) : stdPaint(copCol);
    // body parts live in bodyG so the suspension can lean and bounce the body while the wheels stay on the road
    const bodyG = new THREE.Group(); g.add(bodyG);
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; (parent || bodyG).add(m); return m; };
    const hq = kind !== 'traffic' && kind !== 'police';
    const exTips = [];   // where each exhaust pipe ends: [x, y, z, radius], so the nitro flames come out of the right holes
    // body, glasshouse, lamps, grilles and trim: lofted and detailed once per model (group Z, see zbMake) and shared by
    // every car of that model; only the body is copied, because it gets dented
    const ZP = zbPlan(spec, fancy, hq ? 'h' : 'l');
    const sport = ZP.sport, wide = ZP.wide, WK = ZP.WK, WRk = ZP.WRk, AR = ZP.AR, sideX = ZP.sideX, bodyShape = (y, z) => sideX(y, z) / (w / 2), bev = 0.11;
    const body = add(ZP.bodyGeo.clone(), bodyMat, 0, 0, 0); body.receiveShadow = true;
    // find the body surface, so vents, scoops and badges sit on it instead of floating
    const rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), probe = body;
    const surf = (ox, oy, oz, dx, dy, dz) => { rc.set(_o.set(ox, oy, oz), _d.set(dx, dy, dz)); return rc.intersectObject(probe)[0]; };
    // a panel draped onto the body: a grid whose every point is dropped onto the surface along dir
    const patch = (mat, c, ua, va, dir, lift) => {
      const pg = new THREE.PlaneGeometry(1, 1, 8, 3), pp = pg.attributes.position, d = new THREE.Vector3(...dir), q = new THREE.Vector3();
      for (let i = 0; i < pp.count; i++){
        const u = pp.getX(i), v = pp.getY(i);
        q.set(c[0] + ua[0] * u + va[0] * v, c[1] + ua[1] * u + va[1] * v, c[2] + ua[2] * u + va[2] * v);
        const hit = surf(q.x - d.x * 2, q.y - d.y * 2, q.z - d.z * 2, d.x, d.y, d.z); if (!hit) return null;
        pp.setXYZ(i, hit.point.x - d.x * (lift || 0.006), hit.point.y - d.y * (lift || 0.006), hit.point.z - d.z * (lift || 0.006));
      }
      pg.computeVertexNormals(); const m = add(pg, mat, 0, 0, 0); m.castShadow = false; return m;
    };
    const stick = (geo, mat, hit, lift) => { const m = add(geo, mat, 0, 0, 0); m.position.copy(hit.point).addScaledVector(hit.face.normal, lift || 0.004); m.quaternion.setFromUnitVectors(UP, hit.face.normal); m.castShadow = false; return m; };
    const cabinMesh = add(ZP.glassGeo, glassMat, 0, 0, 0); cabinMesh.castShadow = true;
    const roof = add(ZP.roofGeo, bodyMat, 0, 0, 0);
    const tl = fancy ? tailMat.clone() : tailMat;
    const ZM = { paint: bodyMat, trim: trimMat, chrome: chromeMat, lamp: lampMat, drl: drlMat, tail: tl, led: ledRedMat, amber: amberMat, rev: zbRevMat, refl: zbReflMat, dark: wellMat, plate: plateMat, glass: glassMat, lens: zbLensMat };
    for (const k in ZP.parts){ const m = add(ZP.parts[k], ZM[k] || (k.startsWith('gr') ? zbFill(k.slice(2)) : trimMat), 0, 0, 0); m.castShadow = k === 'paint' || k === 'trim'; m.receiveShadow = true; }
    g.userData.zLamps = ZP.lamps;
    // exhausts: quad pipes, a twin chrome pair, or none on electric cars
    for (const sx of [-1, 1]){
      if (spec.quad && hq){ for (const o of [0, 0.15]){ add(zbTip(0.058), chromeMat, sx * (w / 2 - 0.42 - o) * 0.9, bb + 0.12, -L - 0.16); add(zbTipHole(0.058), pipeHoleMat, sx * (w / 2 - 0.42 - o) * 0.9, bb + 0.12, -L - 0.16); exTips.push([sx * (w / 2 - 0.42 - o) * 0.9, bb + 0.12, -L - 0.17, 0.05]); } }
      else if (spec.centrePipes && hq){ add(zbTip(0.092), chromeMat, sx * 0.13, bb + 0.3, -L - 0.17); add(zbTipHole(0.092), pipeHoleMat, sx * 0.13, bb + 0.3, -L - 0.17); exTips.push([sx * 0.13, bb + 0.3, -L - 0.18, 0.08]); }
      else if (!spec.hyper && !spec.ev){ add(zbTip(0.056), chromeMat, sx * 0.42, bb + 0.11, -L - 0.15); add(zbTipHole(0.056), pipeHoleMat, sx * 0.42, bb + 0.11, -L - 0.15); exTips.push([sx * 0.42, bb + 0.11, -L - 0.16, 0.05]); }
    }
    g.userData.tail = tl;
    if (fancy){
      for (const sx of [-1, 1]){
        const zA = zr + 0.24, zB = -wz + AR + 0.06;
        if ((spec.hyper || wide) && zA - zB > 0.35){
          // a deep air scoop in the side, just ahead of the back wheel
          // a fine grid between four corners, laid onto the curved side so it doesn't sink in
          const Q = [[zA, bb + H * 0.64], [zB + 0.05, bb + H * 0.74], [zB, bb + H * 0.3], [zA - (zA - zB) * 0.35, bb + H * 0.36]];
          const sg = new THREE.PlaneGeometry(1, 1, 12, 6), pp = sg.attributes.position;
          for (let i = 0; i < pp.count; i++){ const u = pp.getX(i) + 0.5, v = 0.5 - pp.getY(i);
            const zz = (Q[0][0] * (1 - u) + Q[1][0] * u) * (1 - v) + (Q[3][0] * (1 - u) + Q[2][0] * u) * v, y = (Q[0][1] * (1 - u) + Q[1][1] * u) * (1 - v) + (Q[3][1] * (1 - u) + Q[2][1] * u) * v;
            pp.setXYZ(i, sx * (sideX(y, zz) + 0.006), y, zz); }
          sg.computeVertexNormals(); add(sg, scoopMat, 0, 0, 0).castShadow = false;
        }
        if (spec.spoiler || spec.vents) patch(louvreMat, [sx * 0.27, t, zf + 0.5 * (L - zf)], [0.28 * sx, 0, 0], [0, 0, 0.3], [0, -1, 0], 0.004);
        if (spec.decal){
          // the stripe bends with the side of the car
          const dg = new THREE.PlaneGeometry(l * 0.62, H * 0.62, 24, 4), dp = dg.attributes.position;
          for (let i = 0; i < dp.count; i++){ const y = bb + H * 0.5 + dp.getY(i), z = -0.15 - dp.getX(i); dp.setXYZ(i, sx * (sideX(y, z) + 0.012), y, z); }
          dg.computeVertexNormals(); add(dg, decalMat(spec.decal), 0, 0, 0).castShadow = false;
        }
      }
      if (spec.diffuser) for (let k = -3; k <= 3; k++) add(new THREE.BoxGeometry(0.025, 0.13, 0.3), trimMat, k * 0.16, bb + 0.03, -L - 0.02);
      if (spec.duck){ const d = add(new THREE.BoxGeometry(w * 0.82, 0.04, 0.22), bodyMat, 0, ZP.topY(0, -L + 0.12) + 0.01, -L + 0.12); d.rotation.x = -0.35; }
    }
    if (spec.gtWing && kind !== 'traffic'){
      // swan-neck stands hang the wing from above, with tall end plates
      for (const sx of [-1, 1]){
        const st = add(new THREE.BoxGeometry(0.05, 0.5, 0.1), trimMat, sx * w * 0.26, t + 0.24, -L + 0.5); st.rotation.x = -0.25;
        add(new THREE.BoxGeometry(0.03, 0.26, 0.56), trimMat, sx * (w * 0.49), t + 0.5, -L + 0.36);
      }
      const wing = add(new THREE.BoxGeometry(w * 0.98, 0.04, 0.46), trimMat, 0, t + 0.5, -L + 0.36); wing.rotation.x = -0.1;
      const flap = add(new THREE.BoxGeometry(w * 0.96, 0.03, 0.16), trimMat, 0, t + 0.56, -L + 0.12); flap.rotation.x = -0.45;
    } else if (spec.spoiler && kind !== 'traffic'){
      if (fancy){
        // a real wing: a curved aerofoil on two slim stands, with shaped end plates
        for (const sx of [-1, 1]){ const st = add(new THREE.BoxGeometry(0.035, 0.3, 0.14), trimMat, sx * w * 0.27, t + 0.13, -L + 0.4); st.rotation.x = 0.18; add(endPlateGeo, trimMat, sx * w * 0.44, t + 0.3, -L + 0.33); }
        add(wingGeo(w * 0.88), trimMat, 0, t + 0.3, -L + 0.33);
      } else {
        for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(0.06, 0.34, 0.18), trimMat, sx * w * 0.3, t + 0.15, -L + 0.36); add(new THREE.BoxGeometry(0.03, 0.22, 0.48), trimMat, sx * w / 2, t + 0.32, -L + 0.34); }
        const wing = add(new THREE.BoxGeometry(w, 0.05, 0.44), trimMat, 0, t + 0.34, -L + 0.34); wing.rotation.x = -0.08;
      }
    }
    if (spec.hyper){
      for (const [ex, ey] of [[-0.09, 0.06], [0.09, 0.06], [-0.09, -0.06], [0.09, -0.06]]){ add(hyperPipeGeo, chromeMat, ex, bb + 0.42 + ey, -L - 0.08); add(pipeHoleGeo, pipeHoleMat, ex, bb + 0.42 + ey, -L - 0.141); exTips.push([ex, bb + 0.42 + ey, -L - 0.145, 0.045]); }
      add(new THREE.BoxGeometry(0.36, 0.26, 0.06), trimMat, 0, bb + 0.42, -L - 0.04);
      if (fancy){
        const z0 = zr - 0.42, z1 = -L + 0.5;
        for (let z = z0; z > z1; z -= 0.09){ const hd = surf(0, t + 2, z, 0, -1, 0); if (hd) stick(slatGeo(cw * 0.66), trimMat, hd, 0.012); }
      } else for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.26, 0.9), trimMat, sx * (w / 2 + 0.03), bb + H * 0.55, -0.55);
      add(new THREE.BoxGeometry(w * 0.6, 0.04, 0.9), trimMat, 0, bb + 0.03, L - 0.3);
    }
    if (kind === 'police'){
      const ry = ZP.roofAt(cz) + 0.035, bw = Math.min(1.3, cw * 0.8);
      // light bar: black base, four lamp groups (outer and inner red, inner and outer blue) under a clear cover
      add(new THREE.BoxGeometry(bw + 0.06, 0.06, 0.34), trimMat, 0, ry, cz);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.06, 0.3), trimMat, sx * bw * 0.32, ry - 0.05, cz);
      const lamp = col => new THREE.MeshBasicMaterial({ color: col });
      const L4 = g.userData.bar = [lamp(0xff2040), lamp(0xff2040), lamp(0x2f6bff), lamp(0x2f6bff)];
      const seg = bw / 6;
      [[-2.5, 0], [-1.5, 0], [-0.5, 1], [0.5, 2], [1.5, 3], [2.5, 3]].forEach(([k, i]) => add(new THREE.BoxGeometry(seg * 0.92, 0.1, 0.28), L4[i], k * seg, ry + 0.08, cz).castShadow = false);
      add(new THREE.BoxGeometry(bw + 0.04, 0.03, 0.3), barCoverMat, 0, ry + 0.145, cz).castShadow = false;
      if (!spec.swat){
        // push bar on the nose, aerial on the boot, POLICE on both doors
        for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.07, 0.42, 0.07), trimMat, sx * 0.38, bb + 0.3, L + 0.16);
        add(new THREE.BoxGeometry(0.9, 0.07, 0.07), trimMat, 0, bb + 0.46, L + 0.17); add(new THREE.BoxGeometry(0.9, 0.07, 0.07), trimMat, 0, bb + 0.18, L + 0.17);
        add(new THREE.CylinderGeometry(0.008, 0.012, 0.7, 4), trimMat, -0.4, t + 0.35, -L + 0.5).castShadow = false;
        for (const sx of [-1, 1]){ const d = add(new THREE.PlaneGeometry(l * 0.66, H * 0.5), policeDecalMat, sx * (sideX(bb + H * 0.5, 0) + 0.012), bb + H * 0.5, -0.05); d.rotation.y = sx * Math.PI / 2; if (sx < 0) d.scale.x = -1; d.castShadow = false; }
        const hh = surf(0, t + 2, L - 0.62, 0, -1, 0); if (hh) stick(new THREE.PlaneGeometry(0.9, 0.24).rotateX(-Math.PI / 2), policeHoodMat, hh, 0.006);
      }
      // red/blue light splashing on the road around the car
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2040, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.rotation.x = -Math.PI / 2; fl.position.y = 0.07; g.add(fl); g.userData.flash = fl;
      if (spec.swat){ for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(0.04, 0.22, l * 0.5), new THREE.MeshBasicMaterial({ color: 0xffd166 }), sx * (w / 2 + 0.02), bb + H * 0.7, -0.2); add(new THREE.BoxGeometry(0.06, 0.12, 0.5), trimMat, sx * (w / 2 + 0.04), bb + H * 0.3, L - 0.6); } add(new THREE.BoxGeometry(w * 0.9, 0.3, 0.2), trimMat, 0, bb + 0.2, L + 0.15); }
    }
    // extra shape options used by the big generated car list (group H): two-tone roof, bonnet or roof scoop, roof rack,
    // roof light bar, bull bar and an open pickup bed. Cheap boxes; they get merged with the rest of the body below.
    if (spec.twoTone != null) roof.material = fancy ? fancyPaint(spec.twoTone) : stdPaint(spec.twoTone);
    const roofY = ZP.roofTop;
    if (spec.scoop === 'roof') add(new THREE.BoxGeometry(0.4, 0.1, 0.55), trimMat, 0, roofY + 0.04, cz - 0.05);
    else if (spec.scoop){ const hs = surf(0, t + 2, zf + 0.62 + (L - zf - 0.62) * 0.4, 0, -1, 0); if (hs){ stick(new THREE.BoxGeometry(0.52, 0.12, 0.75), bodyMat, hs, 0.04); const fr = add(new THREE.BoxGeometry(0.42, 0.07, 0.03), trimMat, 0, hs.point.y + 0.09, hs.point.z + 0.38); fr.castShadow = false; } }
    if (spec.rack){ const ry = roofY + 0.09, rl = cl * 0.72, rz = cz - 0.1;
      for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(0.04, 0.04, rl), trimMat, sx * cw * 0.36, ry, rz); for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.12, 0.04), trimMat, sx * cw * 0.36, ry - 0.07, rz + sz * rl * 0.42); }
      for (let k = -1; k <= 1; k++) add(new THREE.BoxGeometry(cw * 0.76, 0.03, 0.04), trimMat, 0, ry + 0.01, rz + k * rl * 0.33);
      if (spec.rack === 'box') add(new THREE.BoxGeometry(cw * 0.58, 0.2, rl * 0.7), stdPaint(0x2a2a30), 0, ry + 0.12, rz); }
    if (spec.lightBar){ const lz = zf - 0.5, ly = ZP.roofAt(lz) + (spec.rack ? 0.2 : 0.09), bw = cw * 0.8;
      add(new THREE.BoxGeometry(bw, 0.09, 0.12), trimMat, 0, ly, lz);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.1, 0.04), trimMat, sx * bw * 0.4, ly - 0.08, lz);
      for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(bw / 4 - 0.04, 0.07, 0.02), lampMat, (k - 1.5) * bw / 4, ly, lz + 0.065).castShadow = false; }
    if (spec.bull){ for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.07, 0.5, 0.07), chromeMat, sx * w * 0.3, bb + 0.32, L + 0.24);
      for (const y of [0.2, 0.52]) add(new THREE.BoxGeometry(w * 0.68, 0.07, 0.07), chromeMat, 0, bb + y, L + 0.25); }
    if (spec.bed){ const z0 = -L + 0.14, z1 = zr - 0.5, bl = z1 - z0, bz = (z0 + z1) / 2, bw2 = sideX(t - 0.05, bz) * 2 - 0.1;
      if (bl > 0.6){ const tb = ZP.topY(bw2 / 2 - 0.03, bz); add(new THREE.BoxGeometry(bw2 - 0.1, 0.02, bl - 0.1), trimMat, 0, ZP.Tb + 0.012, bz).castShadow = false;
        for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.22 + ZP.Tb - tb, bl), bodyMat, sx * (bw2 / 2 - 0.03), (tb + ZP.Tb + 0.22) / 2, bz);
        for (const z of [z0 + 0.03, z1 - 0.03]) add(new THREE.BoxGeometry(bw2, 0.22, 0.06), bodyMat, 0, ZP.Tb + 0.11, z); } }
    // wheels
    const rm = rimMat(opts.rim != null ? opts.rim : (fancy ? RIMS.gold : 0x6c7078));
    const wheels = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      // the tyre's outer face lines up with the lip of the wheel arch above it: flush with the body, not poking out or sunk in
      const zw = sz * wz; let fender = 0; for (let k = 0; k <= 8; k++) fender = Math.max(fender, sideX(bb + (WRk + AR - bb) * k / 8, zw)); fender -= 0.02;
      const wh = makeWheel(fancy, rm, sx); wh.pivot.position.set(sx * (fender - 0.15 * WK), WRk, zw); g.add(wh.pivot); wh.front = sz > 0; wheels.push(wh);
      if (WK !== 1){ wh.pivot.scale.setScalar(WK); wh.baseY = WRk; }
    }
    g.userData.wheels = wheels; g.userData.spinA = 0; if (WK !== 1) g.userData.wheelR = WRk;
    if (spec.monster){
      // giant tyres on long shocks, a roll bar and roof lights
      const K = 2.3; g.userData.wheelR = WR * K;
      for (const wh of wheels){ wh.pivot.scale.setScalar(K); wh.baseY = WR * K; wh.pivot.position.x = Math.sign(wh.pivot.position.x) * (w / 2 + 0.3); wh.pivot.position.z *= 1.05; }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]){ const sk = add(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), chromeMat, sx * (w / 2 - 0.1), WR * K + 0.25, sz * wz); sk.rotation.z = sx * 0.5; add(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 10), trimMat, sx * (w / 2 - 0.25), bb - 0.05, sz * wz).rotation.z = sx * 0.5; }
      add(new THREE.BoxGeometry(w * 0.35, 0.25, l * 0.9), trimMat, 0, bb - 0.25, 0);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.08, 0.6, 0.08), trimMat, sx * cw * 0.45, t + ch + 0.25, cz - cl * 0.3);
      add(new THREE.BoxGeometry(cw * 0.95, 0.08, 0.08), trimMat, 0, t + ch + 0.55, cz - cl * 0.3);
      for (let k = -2; k <= 2; k++) add(new THREE.BoxGeometry(0.18, 0.14, 0.1), lampMat, k * 0.3, t + ch + 0.08, cz + cl * 0.25);
    }
    if (spec.amphib){
      // boat hull under the body and an outboard motor on the back
      const hull = new THREE.Shape(); hull.moveTo(-L, bb + 0.25); hull.lineTo(L - 0.3, bb + 0.25); hull.lineTo(L + 0.45, bb + 0.55); hull.lineTo(L - 0.1, bb - 0.15); hull.lineTo(-L + 0.2, bb - 0.15); hull.lineTo(-L, bb + 0.25);
      add(extrudeSide(hull, w * 0.98, 0.05, false), new THREE.MeshStandardMaterial({ color: 0xf4f0ea, metalness: 0.1, roughness: 0.35, envMap: game.envMap }), 0, 0, 0);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.03, 0.08, l * 0.9), new THREE.MeshBasicMaterial({ color: 0x5ef2ff }), sx * (w / 2 + 0.01), bb + 0.12, 0);
      add(new THREE.BoxGeometry(0.42, 0.6, 0.4), trimMat, 0, bb + 0.35, -L - 0.25); add(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), chromeMat, 0, bb - 0.2, -L - 0.3);
      g.userData.prop = add(new THREE.BoxGeometry(0.5, 0.06, 0.1), chromeMat, 0, bb - 0.45, -L - 0.42);
    }
    if (fancy){
      const tips = exTips.length ? exTips : [[-0.38, bb + 0.13, -L - 0.28, 0.055], [0.38, bb + 0.13, -L - 0.28, 0.055]];
      addNitroFx(g, bodyG, tips.map(([x, y, z, r]) => ({ pos: new THREE.Vector3(x, y, z), dir: new THREE.Vector3(0, 0, -1), r })), w);
      const glow = opts.glow || 0;
      const under = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.8, l + 1.6), new THREE.MeshBasicMaterial({ map: blobTex, color: glow || 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      under.material.map = glowTex; under.rotation.x = -Math.PI / 2; under.position.y = 0.05; g.add(under); g.userData.under = under; g.userData.glow = glow;
    }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.0, l + 1.2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.7 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    g.userData.blob = blob; g.userData.bodyMat = bodyMat; g.userData.bodyG = bodyG; g.userData.body = body; g.userData.cabin = cabinMesh;
    g.userData.dims = { w, t, ch, cw, cz, cl, zf, bev, AR, Tb: ZP.Tb, roofY: ZP.roofTop }; g.userData.roof = roof;
    if (kind === 'traffic' || kind === 'police'){ bakeGroup(bodyG, [body, cabinMesh]); for (const wh of wheels) bakeGroup(wh.spin, []); if (kind === 'traffic') buildFar(g); }
    else {
      // your own car is built from ~150 small parts; join the ones that never move into one mesh per material
      // (tiny parts like lamps and handles don't cast shadows, nobody could see them in the shadow anyway)
      const keep = [body, cabinMesh, roof, ...(g.userData.flames || [])]; if (g.userData.prop) keep.push(g.userData.prop);
      for (const m of bodyG.children) if (m.isMesh && !keep.includes(m)){ if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z) < 0.3) m.castShadow = false; }
      bakeGroup(bodyG, keep); for (const wh of wheels) bakeGroup(wh.spin, []);
    }
    (target || scene).add(g); return g;
  }
  // auto-rickshaw: yellow three-wheeler with a black canvas roof, one wheel at the front and a driver up front
  function makeAuto(spec, color, kind, target, opts){
    const fancy = kind === 'player' || kind === 'show';
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    const bodyG = new THREE.Group(); g.add(bodyG);
    const bodyMat = fancy ? fancyPaint(color) : stdPaint(0xffc21a), black = stdPaint(0x1a1a1e), green = stdPaint(spec.trim2 || 0x1f8a3c);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; bodyG.add(m); return m; };
    add(new THREE.BoxGeometry(1.4, 0.5, 1.9), bodyMat, 0, 0.62, -0.35);
    add(new THREE.BoxGeometry(1.42, 0.12, 1.92), green, 0, 0.42, -0.35);
    const nose = add(new THREE.CylinderGeometry(0.42, 0.55, 1.15, 12, 1, false, -Math.PI / 2, Math.PI), bodyMat, 0, 0.95, 0.65); nose.scale.set(1, 1, 0.9);
    add(new THREE.BoxGeometry(1.1, 0.5, 0.06), bodyMat, 0, 0.75, 0.62);
    const lamp = add(new THREE.SphereGeometry(0.11, 10, 8), lampMat, 0, 1.25, 1.12);
    const screen = add(new THREE.BoxGeometry(0.85, 0.55, 0.04), glassMat, 0, 1.75, 0.66); screen.rotation.x = -0.15;
    // the canvas hood: an arched shell stretched over the cabin, curving down at the back
    const arch = (r, h) => { const S = new THREE.Shape(); S.moveTo(-r, 0); S.lineTo(-r, h * 0.55); S.quadraticCurveTo(-r, h, 0, h); S.quadraticCurveTo(r, h, r, h * 0.55); S.lineTo(r, 0); return S; };
    const hoodS = arch(0.76, 0.6), hole = new THREE.Path(arch(0.71, 0.55).getPoints(16)); hoodS.holes.push(hole);
    const hood = add(new THREE.ExtrudeGeometry(hoodS, { depth: 1.95, bevelEnabled: false, curveSegments: 10 }), black, 0, 1.5, -1.28);
    add(new THREE.ExtrudeGeometry(arch(0.76, 0.6), { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), black, 0, 1.5, -1.33);
    add(new THREE.BoxGeometry(1.52, 0.6, 0.05), black, 0, 1.2, -1.3);
    const stripe = stdPaint(spec.trim || 0xffc21a); add(new THREE.BoxGeometry(1.54, 0.05, 1.96), stripe, 0, 1.52, -0.3);
    for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(0.05, 1.15, 0.05), black, sx * 0.48, 1.5, 0.66); add(new THREE.BoxGeometry(0.04, 0.85, 0.05), black, sx * 0.74, 1.1, 0.0); }
    void hood;
    add(new THREE.BoxGeometry(1.2, 0.5, 0.25), black, 0, 1.05, -0.95);
    add(new THREE.BoxGeometry(0.7, 0.04, 0.04), trimMat, 0, 1.38, 0.48);
    const tl = fancy ? tailMat.clone() : tailMat; for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.16, 0.1, 0.04), tl, sx * 0.55, 0.75, -1.31);
    const driver = opts.look ? LG.makePerson(0, opts.look) : fancy ? LG.makePerson(0, LG.cleanLook(game.save.look)) : LG.makePerson(0xc8b07a); scene.remove(driver); driver.userData.blob.visible = false; bodyG.add(driver);
    const du = driver.userData; driver.position.set(0, 0.2, 0.15); driver.scale.setScalar(0.92);
    du.legs.forEach(l => { l.rotation.x = -1.45; l.userData.knee.rotation.x = 1.5; }); du.arms.forEach((a, i) => { a.rotation.x = -0.9; a.rotation.z = (i ? 1 : -1) * 0.2; a.userData.knee.rotation.x = -0.5; });
    const rm = rimMat(fancy ? RIMS.silver : RIMS.black), wheels = [], K = 0.85;
    for (const [x, z, front] of [[0, 1.0, true], [-0.62, -0.85, false], [0.62, -0.85, false]]){ const wh = makeWheel(false, rm, x < 0 ? -1 : 1); wh.pivot.scale.set(0.7, K, K); wh.baseY = WR * K; wh.pivot.position.set(x, WR * K, z); g.add(wh.pivot); wh.front = front; wheels.push(wh); }
    if (fancy){ const glow = opts.glow || 0, under = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.8), new THREE.MeshBasicMaterial({ map: glowTex, color: glow || 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.position.y = 0.05; g.add(under); g.userData.under = under; g.userData.glow = glow; }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.7 })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    Object.assign(g.userData, { wheels, spinA: 0, wheelR: WR * K, tail: tl, blob, bodyMat, bodyG, driver, screen, lamp, eye: [0, 1.68, 0.0] });
    if (kind === 'traffic'){ bakeDeep(bodyG); for (const wh of wheels) bakeGroup(wh.spin, []); buildFar(g); }
    (target || scene).add(g); return g;
  }
  // motorbike: sport bike with a rider in a riding crouch; the whole bike leans into turns
  /* nitro: a flame shoots out of every exhaust pipe. A white-hot core inside a flickering blue flame with bright
     "shock diamonds" (the glowing rings real rocket and race exhausts make), a glow at the pipe, sparks, and blue light on the road */
  const nitroU = { uTime: { value: 0 }, uHDR: { value: HDR } };
  const nitroGeo = (() => { const g = new THREE.ConeGeometry(1, 1, 20, 14, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2);
    // a full, rounded flame: it swells just out of the pipe and then tapers, instead of a straight spike
    const q = g.attributes.position; for (let i = 0; i < q.count; i++){ const t = -q.getZ(i), lin = 1 - t; if (lin < 1e-4) continue; const k = Math.pow(lin, 0.55) * (1 + 0.35 * Math.sin(Math.min(1, t * 2.2) * Math.PI)) / lin; q.setX(i, q.getX(i) * k); q.setY(i, q.getY(i) * k); }
    g.computeVertexNormals(); return g; })();
  const nitroMat = core => new THREE.ShaderMaterial({ uniforms: Object.assign({ uCore: { value: core ? 1 : 0 } }, nitroU), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vT, vF; void main(){ vT = -position.z; vec3 n = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); float ln = length(n); vF = ln > 1e-5 ? abs(dot(n / ln, normalize(-mv.xyz))) : 0.0; if (!(vF >= 0.0)) vF = 0.0; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHDR, uCore; varying float vT, vF;
    void main(){ float t = clamp(vT, 0.0, 1.0), flick = 0.72 + 0.28 * sin(uTime * 57.0 + t * 23.0) * sin(uTime * 31.0 - t * 11.0);
      float diamonds = pow(0.5 + 0.5 * cos(t * 30.0 - uTime * 6.0), 8.0) * (1.0 - t) * (1.0 - uCore) * smoothstep(0.03, 0.15, t);
      float a = pow(1.0 - t, 1.4) * pow(vF, 1.3) * flick * smoothstep(0.0, 0.04, t);
      vec3 c = mix(vec3(0.92, 0.97, 1.0), vec3(0.25, 0.6, 1.0), smoothstep(0.0, 0.45 + uCore * 0.4, t));
      c = mix(c, vec3(0.55, 0.3, 1.0), smoothstep(0.55, 1.0, t) * (1.0 - uCore));
      vec3 o = c * (a * (uCore > 0.5 ? 1.4 : 0.9) + diamonds * 1.6) * (0.5 + uHDR * 0.4); gl_FragColor = vec4(max(o, vec3(0.0)), 1.0); }` });
  let nitroOuterMat = null, nitroCoreMat = null;
  function addNitroFx(g, bodyG, tips, width){
    if (!nitroOuterMat){ nitroOuterMat = nitroMat(false); nitroCoreMat = nitroMat(true); }
    const flames = [], Z = new THREE.Vector3(0, 0, -1);
    for (const T of tips){
      const f = new THREE.Group(); f.position.copy(T.pos); f.quaternion.setFromUnitVectors(Z, T.dir);
      const outer = new THREE.Mesh(nitroGeo, nitroOuterMat); outer.scale.set(T.r * 1.9, T.r * 1.9, 1.3); f.add(outer);
      const core = new THREE.Mesh(nitroGeo, nitroCoreMat); core.scale.set(T.r * 1.1, T.r * 1.1, 0.5); f.add(core);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0.6, 0.85, 1).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(T.r * 7); f.add(glow);
      for (const o of f.children) o.castShadow = o.receiveShadow = false; f.visible = false; f.userData = { r: T.r, len: 1.25, lenK: T.lenK || 1 }; bodyG.add(f); flames.push(f);
    }
    // blue light thrown on the road behind the car
    const road = new THREE.Mesh(new THREE.PlaneGeometry(width + 1.5, 3.2), new THREE.MeshBasicMaterial({ map: blobTex, color: 0x4aa8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.06, tips[0].pos.z - 1.4); g.add(road);
    // sparks that spit out of the pipes and fade
    const SN = 70, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 3), sl = new Float32Array(SN), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.07, map: glowTex, color: new THREE.Color(0.75, 0.9, 1).multiplyScalar(HDR), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    sparks.frustumCulled = false; sparks.visible = false; bodyG.add(sparks);
    g.userData.flames = flames; g.userData.nitroFx = { flames, road, sparks, sp, sv, sl, tips, n: 0 };
  }
  function updateNitroFx(ud, on, dt){
    const N = ud.nitroFx; nitroU.uTime.value = game.time;
    if (!N){ if (ud.flames) ud.flames.forEach(f => { f.visible = on; f.scale.set(1, 0.7 + Math.random() * 0.6, 1); }); return; }
    for (const f of N.flames){ f.visible = on; if (on){ const k = (0.8 + Math.random() * 0.45) * (f.userData.lenK || 1); f.scale.set(0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.2, k); } }
    N.road.material.opacity += ((on ? 0.55 : 0) - N.road.material.opacity) * Math.min(1, dt * 12);
    let alive = false; const SN = N.sl.length;
    for (let i = 0; i < SN; i++){
      if (N.sl[i] <= 0){ if (on && Math.random() < dt * 22){ const T = N.tips[Math.floor(Math.random() * N.tips.length)]; N.sp.set([T.pos.x, T.pos.y, T.pos.z], i * 3); const d = T.dir;
          N.sv.set([d.x * (6 + Math.random() * 6) + (Math.random() - 0.5) * 2, d.y * 8 + (Math.random() - 0.2) * 2.5, d.z * (6 + Math.random() * 6) + (Math.random() - 0.5) * 2], i * 3); N.sl[i] = 0.18 + Math.random() * 0.25; }
        else { N.sp[i * 3 + 1] = -100; continue; } }
      N.sl[i] -= dt; alive = true; N.sv[i * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) N.sp[i * 3 + k] += N.sv[i * 3 + k] * dt;
    }
    N.sparks.visible = alive; if (alive) N.sparks.geometry.attributes.position.needsUpdate = true;
  }
  function makeBike(spec, color, kind, target, opts){
    opts = opts || {};
    const fancy = kind === 'player' || kind === 'show';
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    const bodyG = new THREE.Group(); g.add(bodyG);
    const bodyMat = fancy ? fancyPaint(color) : stdPaint(color);
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (parent || bodyG).add(m); return m; };
    // a round bar between two points (frame tubes, forks, exhaust pipes)
    const tube = (a, b, r, mat, r2) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = add(new THREE.CylinderGeometry(r2 || r, r, d.length(), 10), mat);
      m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.4, roughness: 0.55 }), alu = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.9, roughness: 0.3, envMap: game.envMap });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 1, roughness: 0.25, envMap: game.envMap }), carbon = new THREE.MeshStandardMaterial({ color: 0x24242a, metalness: 0.6, roughness: 0.35, envMap: game.envMap });
    const smoked = new THREE.MeshStandardMaterial({ color: 0x1a2030, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55, envMap: game.envMap, envMapIntensity: 1.5, side: THREE.DoubleSide });
    const hq = fancy;
    // ---- fairing: a sculpted side profile, narrow and pointed at the nose, hiding most of the engine ----
    const fs = new THREE.Shape(), FP = [[1.13, 0.93], [1.03, 1.07], [0.76, 1.17], [0.52, 1.1], [0.4, 0.96], [0.12, 0.64], [-0.06, 0.37], [0.28, 0.27], [0.46, 0.48], [0.56, 0.8], [0.9, 0.87]];
    fs.moveTo(FP[0][0], FP[0][1]); fs.splineThru(FP.slice(1).map(([z, y]) => V2(z, y)).concat([V2(1.13, 0.93)]));
    const fairW = 0.5, fairing = add(sculpt(extrudeSide(fs, fairW, 0.05, hq), (y, z) => (1 - 0.6 * Math.pow(Math.max(0, (z - 0.55) / 0.6), 1.6)) * (1 - 0.25 * Math.max(0, (0.45 - y) / 0.2))), bodyMat);
    // side vents, a stripe and the twin slim headlights in the nose
    for (const sx of [-1, 1]){
      for (let k = 0; k < 3; k++){ const v = add(new THREE.BoxGeometry(0.01, 0.035, 0.2), blackMat, sx * 0.235, 0.66 + k * 0.07, 0.42 - k * 0.04); v.rotation.x = -0.55; }
      const st = add(new THREE.BoxGeometry(0.012, 0.045, 0.62), trimMat, sx * 0.24, 0.84, 0.66); st.rotation.x = 0.2;
      const hl = add(new THREE.SphereGeometry(0.075, 14, 8), lampMat, sx * 0.075, 0.985, 1.065); hl.scale.set(0.95, 0.38, 0.5); hl.rotation.y = sx * 0.35; hl.castShadow = false;
      const drl = add(new THREE.BoxGeometry(0.1, 0.012, 0.012), drlMat, sx * 0.09, 0.95, 1.08); drl.rotation.y = sx * 0.4;
      // mirrors on stalks
      tube([sx * 0.2, 1.12, 0.78], [sx * 0.31, 1.2, 0.74], 0.012, blackMat); const mir = add(new THREE.SphereGeometry(0.06, 10, 8), bodyMat, sx * 0.34, 1.21, 0.73); mir.scale.set(1.3, 0.6, 0.45);
    }
    const intake = add(new THREE.BoxGeometry(0.12, 0.05, 0.02), blackMat, 0, 0.9, 1.12); intake.rotation.x = 0.3;
    // tinted windscreen: a curved bubble leaning back over the clocks
    const ws = add(new THREE.CylinderGeometry(0.2, 0.17, 0.3, 18, 1, true, -Math.PI / 2, Math.PI), smoked, 0, 1.28, 0.7); ws.rotation.x = -0.95; ws.scale.set(1, 1, 0.55); ws.castShadow = false;
    const dash = add(new THREE.BoxGeometry(0.18, 0.1, 0.05), blackMat, 0, 1.2, 0.62); dash.rotation.x = -0.6;
    const scr = add(new THREE.PlaneGeometry(0.13, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(0.8) }), 0, 1.225, 0.6); scr.rotation.x = -0.6 - Math.PI; scr.rotation.y = Math.PI; scr.castShadow = false;
    // ---- fuel tank (you lean on it), split seat and a tail that sweeps up to a sharp point ----
    const tank = add(new THREE.SphereGeometry(0.3, 20, 14), bodyMat, 0, 1.08, 0.24); tank.scale.set(0.82, 0.62, 1.15);
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14), alu, 0, 1.27, 0.32);
    const seat = add(new THREE.BoxGeometry(0.28, 0.08, 0.42, 2, 1, 3), blackMat, 0, 1.0, -0.22); seat.rotation.x = 0.08;
    const ts = new THREE.Shape(); ts.moveTo(-0.02, 0.92); ts.splineThru([V2(-0.45, 1.02), V2(-0.86, 1.2), V2(-1.08, 1.27)]); ts.lineTo(-1.04, 1.18); ts.splineThru([V2(-0.7, 0.98), V2(-0.3, 0.84)]); ts.lineTo(-0.02, 0.92);
    add(sculpt(extrudeSide(ts, 0.3, 0.04, hq), (y, z) => 1 - 0.55 * Math.max(0, (-z - 0.5) / 0.6)), bodyMat);
    add(new THREE.BoxGeometry(0.2, 0.06, 0.26), blackMat, 0, 1.13, -0.62).rotation.x = 0.35;   // pillion seat
    const tl = fancy ? tailMat.clone() : tailMat; const tail = add(new THREE.BoxGeometry(0.13, 0.025, 0.04), tl, 0, 1.22, -1.08); tail.rotation.x = -0.35;
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.02, 8, 6), drlMat.color ? new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa020).multiplyScalar(HDR) }) : lampMat, sx * 0.1, 1.05, -1.0);
    tube([0, 1.0, -0.95], [0, 0.72, -1.12], 0.015, blackMat); const pl = add(plateGeo, plateMat, 0, 0.7, -1.14); pl.rotation.y = Math.PI; pl.scale.set(0.45, 0.9, 1);
    // ---- twin-spar aluminium frame, engine, swingarm, chain and rear shock ----
    for (const sx of [-1, 1]){ tube([sx * 0.11, 1.02, 0.62], [sx * 0.19, 0.86, 0.15], 0.035, alu); tube([sx * 0.19, 0.86, 0.15], [sx * 0.16, 0.56, -0.18], 0.035, alu); }
    add(new THREE.BoxGeometry(0.4, 0.34, 0.42), blackMat, 0, 0.47, 0.12);
    for (let k = 0; k < 5; k++) add(new THREE.BoxGeometry(0.42, 0.012, 0.3), alu, 0, 0.68 + k * 0.035, 0.22).rotation.x = -0.4;
    // four exhaust headers curling under the engine into one pipe, then a big angled silencer on the right
    for (let k = 0; k < 4; k++){ const x = -0.13 + k * 0.087; tube([x, 0.62, 0.38], [x * 0.6, 0.3, 0.42], 0.022, alu); tube([x * 0.6, 0.3, 0.42], [0.04, 0.25, 0.05], 0.022, alu); }
    tube([0.04, 0.25, 0.05], [0.17, 0.42, -0.42], 0.04, alu);
    const muff = tube([0.19, 0.45, -0.42], [0.24, 0.72, -0.92], 0.075, carbon, 0.06); add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), alu, 0.245, 0.735, -0.95).quaternion.copy(muff.quaternion);
    for (const sx of [-1, 1]) tube([sx * 0.13, 0.5, -0.18], [sx * 0.11, WR * 1.15, -0.95], 0.03, alu);
    tube([-0.15, 0.47, -0.12], [-0.15, WR * 1.15 + 0.06, -0.93], 0.012, blackMat); tube([-0.15, 0.37, -0.12], [-0.15, WR * 1.15 - 0.06, -0.93], 0.012, blackMat);
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 20).rotateZ(Math.PI / 2), alu, -0.15, WR * 1.15, -0.95);
    tube([0, 0.5, -0.4], [0, 0.88, -0.3], 0.025, gold); for (let k = 0; k < 6; k++) add(new THREE.TorusGeometry(0.035, 0.008, 6, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8282a, roughness: 0.4 }), 0, 0.58 + k * 0.05, -0.38 + k * 0.014);
    // footpegs and rearsets
    for (const sx of [-1, 1]){ tube([sx * 0.16, 0.56, -0.2], [sx * 0.27, 0.56, -0.2], 0.015, alu); tube([sx * 0.18, 0.62, -0.1], [sx * 0.2, 0.5, -0.3], 0.012, alu); }
    // ---- steering: gold upside-down forks, triple clamp, clip-on bars, front fender and twin disc brakes ----
    const steer = new THREE.Group(); steer.position.set(0, 0, 0); bodyG.add(steer);
    for (const sx of [-1, 1]){ tube([sx * 0.11, 1.08, 0.64], [sx * 0.11, 0.78, 0.8], 0.032, gold); tube([sx * 0.11, 0.8, 0.79], [sx * 0.1, WR * 1.15, 0.95], 0.024, alu);
      tube([sx * 0.07, 1.12, 0.62], [sx * 0.33, 1.1, 0.58], 0.016, blackMat); add(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10).rotateZ(Math.PI / 2), blackMat, sx * 0.33, 1.1, 0.58);
      tube([sx * 0.27, 1.11, 0.6], [sx * 0.33, 1.11, 0.68], 0.006, alu);
      const disc = add(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 28).rotateZ(Math.PI / 2), discMat2, sx * 0.08, WR * 1.15, 0.95); disc.castShadow = false;
      add(new THREE.BoxGeometry(0.03, 0.09, 0.12), caliperMat, sx * 0.095, WR * 1.15 + 0.12, 0.87).rotation.x = 0.5; }
    add(new THREE.BoxGeometry(0.3, 0.05, 0.12), alu, 0, 1.09, 0.64);
    const fender = add(new THREE.TorusGeometry(0.46, 0.06, 6, 16, Math.PI * 0.55), bodyMat, 0, WR * 1.15, 0.95); fender.rotation.set(0, Math.PI / 2, Math.PI * 0.25); fender.scale.set(1, 1, 1.4);
    // ---- the rider, in full racing gear ----
    const pLook = opts.look || (fancy ? LG.cleanLook(game.save.look) : null);
    const suit = new THREE.Color(color).lerp(new THREE.Color(0x16161a), 0.82).getHex();   // dark leathers with just a hint of the bike's colour
    const riderLook = { skin: pLook ? pLook.skin : 3, hair: 0x1a1018, style: 'bald', hat: 'none', hatCol: 0, glasses: 'none', shirt: suit, pants: suit, shoes: 0x111116, gloves: 0x18181c, boots: true };
    const rider = LG.makePerson(0, riderLook); scene.remove(rider); rider.userData.blob.visible = false; bodyG.add(rider);
    // tucked in like a racer: hips on the seat, chest down over the tank, knees against the tank, feet on the pegs, hands on the bars
    const lean = 1.0, ru = rider.userData; rider.position.set(0, 1.02 - 0.95 * Math.cos(lean), -0.25 - 0.95 * Math.sin(lean)); ru.root.rotation.x = lean;
    ru.legs.forEach((l, i) => { l.rotation.x = -2.05; l.rotation.z = (i ? 1 : -1) * 0.22; l.userData.knee.rotation.x = 1.97; });
    ru.arms.forEach((a, i) => { a.rotation.x = -1.98; a.rotation.z = (i ? 1 : -1) * 0.16; a.userData.knee.rotation.x = -0.3; });
    // knee sliders, a back hump and white stripes on the suit
    ru.legs.forEach(l => { const kn = add(new THREE.BoxGeometry(0.06, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.6 }), 0, 0, 0.07, l.userData.knee); kn.position.y = 0.02; });
    const hump = add(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: suit, roughness: 0.5 }), 0, 1.58, -0.12, ru.root); hump.scale.set(1, 1.4, 0.6);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.025, 0.5, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), sx * 0.12, 1.3, 0.11, ru.root);
    const nK = ru.root.children.length;
    // full-face helmet: shell, chin bar, a big shiny visor, a stripe and a little spoiler on the back
    const hMat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.25, envMap: game.envMap });
    const helmet = add(new THREE.SphereGeometry(0.165, 22, 16), hMat, 0, 1.79, 0.0, ru.root); helmet.scale.set(1, 1.04, 1.13);
    const chin = add(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.4), hMat, 0, 1.72, 0.06, ru.root); chin.scale.set(1.1, 0.9, 1.15);
    const visor = add(new THREE.SphereGeometry(0.172, 20, 10, Math.PI / 2 - 0.95, 1.9, 1.05, 0.62), new THREE.MeshStandardMaterial({ color: 0x0a0a14, metalness: 1, roughness: 0.05, envMap: game.envMap, envMapIntensity: 2 }), 0, 1.79, 0.012, ru.root); visor.scale.set(1, 1.04, 1.13);
    add(new THREE.TorusGeometry(0.166, 0.012, 6, 30, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 0, 1.8, -0.005, ru.root).rotation.set(0, Math.PI / 2, 0);
    const spoiler = add(new THREE.BoxGeometry(0.16, 0.03, 0.08), hMat, 0, 1.86, -0.18, ru.root); spoiler.rotation.x = 0.5;
    // the rider looks up the road, not down at the tank: the helmet (and the head in it) tips back on the neck
    { const neck = new THREE.Group(); neck.position.set(0, 1.66, 0); for (const m of ru.root.children.slice(nK)){ m.position.y -= 1.66; neck.add(m); } neck.rotation.x = -0.72; ru.root.add(neck); if (ru.head) ru.head.rotation.x = -0.72; }
    // wheels: slim tyres, gold spokes on your own bike
    const rm = rimMat(opts.rim != null ? opts.rim : (fancy ? RIMS.gold : RIMS.silver)), wheels = [];
    for (const sz of [-1, 1]){ const wh = makeWheel(fancy, rm, 1); wh.pivot.scale.set(sz > 0 ? 0.5 : 0.62, 1.15, 1.15); wh.baseY = WR * 1.15; wh.pivot.position.set(0, WR * 1.15, sz * 0.95); g.add(wh.pivot); wh.front = sz > 0; wheels.push(wh); }
    g.userData.wheelR = WR * 1.15;
    if (fancy){
      addNitroFx(g, bodyG, [{ pos: new THREE.Vector3(0.245, 0.735, -0.96), dir: new THREE.Vector3(0.05, 0.27, -0.5).normalize(), r: 0.055 }], 0.9);
      const glow = opts.glow || 0, under = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshBasicMaterial({ map: glowTex, color: glow || 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      under.rotation.x = -Math.PI / 2; under.position.y = 0.05; g.add(under); g.userData.under = under; g.userData.glow = glow;
    }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.7 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    if (!fancy) bakeGroup(bodyG, [rider]);
    Object.assign(g.userData, { wheels, spinA: 0, tail: tl, blob, bodyMat, bodyG, driver: rider, screen: ws, eye: [0, 1.45, -0.02] });
    void fairing; void intake; void dash; void scr; void steer; void seat; void pl;
    (target || scene).add(g); return g;
  }
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const newCar = (mesh, spec) => ({ mesh, spec, x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, hit: 0, spin: 0, steerVis: 0 });
  // take things out of the world AND free their 3D data, so long sessions don't slowly fill up memory.
  // Shapes, materials and pictures still used by anything else in the world (or kept in a cache) are left alone.
  function freeObj(...a){ return api.freeObj.apply(this, a); }   // wrappable: wrap('freeObj', next => …)
  function freeObjBase(...roots){
    roots = roots.filter(Boolean); if (!roots.length) return;
    for (const r of roots) if (r.parent) r.parent.remove(r);
    const keep = new Set(), mats = o => Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    const hold = m => { keep.add(m); for (const k in m){ const v = m[k]; if (v && v.isTexture) keep.add(v); } if (m.uniforms) for (const k in m.uniforms){ const v = m.uniforms[k].value; if (v && v.isTexture) keep.add(v); } };
    for (const sc of [scene, typeof LG.showScene !== 'undefined' ? LG.showScene : null]) if (sc) sc.traverse(o => { if (o.geometry) keep.add(o.geometry); mats(o).forEach(hold); });
    for (const k in matCache) hold(matCache[k]);
    for (const r of roots) r.traverse(o => {
      if (o.geometry && !keep.has(o.geometry)){ keep.add(o.geometry); o.geometry.dispose(); }
      for (const m of mats(o)){ if (keep.has(m)) continue; keep.add(m); for (const k in m){ const v = m[k]; if (v && v.isTexture && !keep.has(v)){ keep.add(v); v.dispose(); } } m.dispose(); }
    });
  }
  function disposeCar(c){ freeObj(c.mesh); }

  const CARS = [
    { id: 'hatch', name: 'Street Hatch', price: 0, max: 58, accel: 18, grip: 8, turn: 2.4, size: [1.8, 0.66, 3.9], cabin: [1.62, 0.62, 2.1, -0.15], desc: 'Your first ride. Small, nimble and free.' },
    { id: 'auto', name: 'Chennai Auto', price: 4000, auto: true, max: 44, accel: 16, grip: 7.5, turn: 2.7, size: [1.45, 1.0, 2.7], cabin: [1.3, 0.8, 1.4, 0], desc: 'Three wheels and a loud horn. The classic way to get around Chennai.' },
    { id: 'sunset', name: 'Sunset 84', price: 12000, max: 66, accel: 21, grip: 8.2, turn: 2.35, size: [2.0, 0.52, 4.6], cabin: [1.6, 0.48, 1.7, -0.6], spoiler: true, tail: 'round', desc: 'Retro wedge coupe. Pure neon-era style.' },
    { id: 'rally', name: 'Monsoon Rally', price: 22000, max: 63, accel: 23, grip: 11, turn: 2.6, size: [1.95, 0.72, 4.1], cabin: [1.7, 0.6, 2.0, -0.2], spoiler: true, lift: 0.6, rain: true, desc: 'Grips like glue, even in the rain.' },
    { id: 'tusker', name: 'Tusker Pickup', price: 18000, max: 56, accel: 17, grip: 7.5, turn: 2.0, size: [2.2, 0.9, 5.0], cabin: [2.0, 0.85, 1.7, 0.9], lift: 0.55, mass: 2, desc: 'Heavy truck. Knocks traffic out of the way.' },
    { id: 'kaze', name: 'Kaze R', price: 45000, max: 76, accel: 26, grip: 9.2, turn: 2.45, size: [2.0, 0.5, 4.6], cabin: [1.6, 0.45, 1.7, -0.5], gtWing: true, tail: 'round', quad: true, vents: true, desc: 'Mountain-road legend. Built for drifting.' },
    { id: 'hyper', name: 'Hyperion X', price: 90000, max: 90, accel: 33, grip: 10, turn: 2.5, size: [2.1, 0.45, 4.8], cabin: [1.55, 0.42, 1.6, -0.3], spoiler: true, tail: 'boomerang', quad: true, diffuser: true, duck: true, desc: 'The fastest car in the city.' },
    { id: 'blaze', name: 'Blaze 90', price: 60000, max: 82, accel: 28, grip: 9.6, turn: 2.5, size: [1.95, 0.5, 4.55], cabin: [1.55, 0.46, 1.75, -0.35], gtWing: true, tail: 'round', headRound: true, vents: true, decal: 0x7dff5a, desc: 'Nineties street legend. Big wing, twin round lamps, flame stripes.' },
    { id: 'legend', name: 'Sunset Legend', price: 75000, paint: 1, max: 88, accel: 31, grip: 9.8, turn: 2.5, size: [1.95, 0.5, 4.55], cabin: [1.55, 0.46, 1.55, -0.55], gtWing: true, tail: 'round', desc: 'Orange 90s turbo coupe with a long smooth nose, round tail lights and a tall wing. A tribute to the street-racing heroes of the 90s.' },
    { id: 'shadow', name: 'Shadow GT', price: 120000, max: 92, accel: 31, grip: 10.2, turn: 2.5, size: [2.1, 0.55, 4.6], cabin: [1.55, 0.5, 1.8, -0.35], wide: true, gtWing: true, duck: true, tail: 'boomerang', quad: true, diffuser: true, desc: 'Wide-body coupe. Boomerang LED tail lights and four exhausts.' },
    { id: 'aero', name: 'Marina Aero', price: 80000, max: 88, accel: 31, grip: 10, turn: 2.5, size: [2.1, 0.44, 4.8], cabin: [1.48, 0.44, 1.75, -0.05], spoiler: true, tail: 'halo', centrePipes: true, diffuser: true, wide: true, vents: true, desc: 'Sleek coastal supercar with glowing ring tail lights. Made for the hill road.' },
    { id: 'viper', name: 'Viper Bike', price: 15000, bike: true, max: 74, accel: 30, grip: 8.5, turn: 2.8, size: [0.8, 0.6, 2.2], cabin: [0.5, 0.4, 0.6, 0], desc: 'Two wheels, all attitude. Lean into corners and hold nitro for a wheelie.' },
    { id: 'crusher', name: 'Mega Crusher', price: 40000, monster: true, max: 58, accel: 21, grip: 7.5, turn: 2.0, size: [2.4, 0.9, 4.6], cabin: [2.1, 0.8, 1.9, 0.2], lift: 1.55, mass: 3, desc: 'Giant monster truck. Drive over traffic to crush it flat!' },
    { id: 'tide', name: 'Tide Runner', price: 30000, amphib: true, max: 62, accel: 21, grip: 8, turn: 2.3, size: [2.1, 0.7, 4.8], cabin: [1.7, 0.5, 1.6, -0.6], lift: 0.55, desc: 'Boat-car. Drive off the beach into the sea and sail to the islands.' },
    { id: 'phantom', name: 'Phantom Vex', price: 0, secret: true, max: 106, accel: 38, grip: 10.8, turn: 2.6, size: [2.1, 0.42, 4.9], cabin: [1.4, 0.46, 1.8, 0.1], spoiler: true, hyper: true, tail: 'boomerang', diffuser: true, wide: true, decal: 0xc04cff, desc: 'Vex\'s own hypercar. You won it by finishing the story.' },
    { id: 'nebula', name: 'Nebula V12', price: 150000, max: 100, accel: 36, grip: 10.5, turn: 2.55, size: [2.12, 0.4, 4.95], cabin: [1.38, 0.5, 1.9, 0.15], spoiler: true, hyper: true, tail: 'boomerang', diffuser: true, wide: true, desc: 'Hand-built mid-engine hypercar. Quad exhausts, carbon everywhere.' },
  ];
  CARS.push(...genCars());   // 384 more cars made from a fixed seed (group H, see genCars)
  const SEDAN = { id: 'sedan', name: 'Sedan', max: 56, accel: 17, grip: 8, turn: 2.3, size: [2.0, 0.62, 4.4], cabin: [1.72, 0.55, 2.1, -0.3] };
  const COP = Object.assign({}, SEDAN, { id: 'cop', max: 64, accel: 22 });
  const SWAT = { id: 'swat', name: 'SWAT Truck', swat: true, max: 66, accel: 26, grip: 8, turn: 2.2, size: [2.4, 1.15, 5.4], cabin: [2.2, 0.62, 2.0, 1.3], lift: 0.62, mass: 2.5 };
  const AUTO = CARS.find(c => c.id === 'auto');
  const TRAFFIC_SPECS = [AUTO, SEDAN, AUTO, SEDAN, Object.assign({}, SEDAN, { id: 'compact', size: [1.8, 0.66, 3.9], cabin: [1.62, 0.62, 2.1, -0.15] }), Object.assign({}, SEDAN, { id: 'suv', size: [2.05, 0.82, 4.7], cabin: [1.86, 0.72, 2.7, -0.35], lift: 0.58 }), Object.assign({}, SEDAN, { id: 'coupe', size: [1.95, 0.52, 4.5], cabin: [1.6, 0.48, 1.8, -0.5] })];
}
