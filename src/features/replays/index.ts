// @ts-nocheck — converted from src/legacy/530-AA-replays-dents.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, ST, clamp, game, keys, onHook, override, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/530-AA-replays-dents.js used to run (src/modules/index.ts) */
export const slot = '530-AA-replays-dents';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly RP: any;
    rpCan: any;
    rpStop: any;
    rpGo: any;
    readonly aaRpFocus: any;
  }
}

export function init(): void {
  const { renderer, scene, camera, post, inHillBox, hillH, groundAt, RIMS, GLOWS, WR, lodCars, makeCar, freeObj,
    CARS, SEDAN, COP, SWAT, TRAFFIC_SPECS, COLORS, persist, cine, headlight, glowLight, isTouch, blip, BQ, setPrompt,
    inBuilding, camClear, openMenu, resume, crackedGlassMat, emitShards, ACTIONS, ACT_DEF, buildTR, keyCode, keyName,
    RWD, dressCar, PHO, mfxBrokenLampMat } = LG;
  provide({ get RP(){ return RP; }, rpCan, rpStop, rpGo, get aaRpFocus(){ return aaRpFocus; } });   // rpCan / rpStop / rpGo: the smoke test calls them through __ev; aaRpFocus: read by src/systems/frame
  /*@@JS_AA@@*/
  /* ================= group AA: instant replays & highlights, smooth crash dents, cracked glass =================
     Replays: the last 15 s of your car and the cars around it are kept (20 times a second, a few numbers each). After a big
     moment (a big crash or flip, a stunt, a police escape, a race finish, a chain of near misses) a small "Replay" tip
     shows; L (or REPLAY on touch) plays it back with cameras that cut by themselves and slow-mo at the big moment.
     The game is paused while you watch (state 'replay': no physics, no traffic), and everything is put back on exit.
     "Save clip" keeps up to 10 highlights in the save (trimmed to the moment, packed as 16-bit numbers) to watch again
     from My stuff › Highlights.
     Dents: hits push the panels in as smooth dishes that fade out around the impact; each part of the car can only go
     so deep, the bonnet buckles up a little in big front hits, and the roof only dents when the car lands on it. The
     normals are bent with the dent so the paint still shines smoothly. All of it is worked out only when a hit lands.
     Glass: a cracked-glass star grows from where each window was hit, and a really big hit shatters that window. */
  var aaRpFocus = null;   // the replayed car's spot while a replay plays (the sun's shadow box follows it)

  // ---------------------------------------------------------------- smooth dents ----------------------------------------------------------------
  const AD = { E: new THREE.Euler(0, 0, 0, 'YXZ'), Q: new THREE.Quaternion(), V: new THREE.Vector3(), dirty: new Set(), last: null, lastDir: [0, 0, 1],
    probeMat: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), rc: new THREE.Raycaster(), ms: 0, n: 0 };
  const adSm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const adSmD = (a, b, x) => { if (x <= a || x >= b) return 0; const t = (x - a) / (b - a); return 6 * t * (1 - t) / (b - a); };
  function adState(c){
    const ud = c.mesh.userData; if (ud.aaD) return ud.aaD;
    const geo = ud.body.geometry;
    if (!ud.dentBase){ ud.dentBase = geo.attributes.position.array.slice(); ud.normBase = geo.attributes.normal.array.slice(); }
    const b = ud.dentBase; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < b.length; i += 3){ const x = b[i], y = b[i + 1], z = b[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const D = ud.dims || {}, ride = ud.ride || 0, t = D.t || (y0 + (y1 - y0) * 0.85);
    const wheels = (ud.wheels || []).map(w => ({ y: w.pivot.position.y - ride, z: w.pivot.position.z, r: (ud.wheelR || WR) * (w.pivot.scale.y || 1) }));
    const S = ud.aaD = { hits: [], buckle: 0, ents: [], seen: new Set(), box: { x0, x1, y0, y1, z0, z1, hx: Math.max(-x0, x1), yt: Math.max(y1, D.roofY || 0) }, t, zb0: D.zf != null ? D.zf + 0.4 : z1 * 0.35, wheels, at: 0 };
    return S;
  }
  // every part of the body that should follow the dents: welded parts at the car's middle are bent vertex by vertex
  // (shared geometry is copied first), small parts that sit somewhere on the body just move with the dent under them
  function adRegister(c, S){
    const ud = c.mesh.userData, X = ud.mx, skip = new Set();
    if (X){ for (const B of X.bump || []) if (B) skip.add(B.piv); for (const Dr of X.doors || []) if (Dr) skip.add(Dr.piv); if (X.bonnet) skip.add(X.bonnet.piv); }
    for (const o of ud.bodyG.children){
      if (S.seen.has(o)) continue; S.seen.add(o);
      if (skip.has(o) || !o.isMesh || !o.geometry || !o.geometry.attributes.position) continue;
      const ident = o.position.lengthSq() < 1e-10 && Math.abs(o.quaternion.w) > 0.99999 && Math.abs(o.scale.x - 1) + Math.abs(o.scale.y - 1) + Math.abs(o.scale.z - 1) < 1e-6;
      // the cabin inside (group ZZ) goes too, so a crushed roof or door doesn't let the seats and headliner poke through
      if (ident && o.geometry.attributes.position.count < 90000) S.ents.push({ o, geo: true, g0: o.geometry, own: o === ud.body, base: null, nb: null, bb: null, part: o !== ud.body && o !== ud.cabin && o !== ud.roof && !o.userData.zzInt });
      // the cracked lamp covers (group M) bend with the panel they sit on
      else if (o.material === mfxBrokenLampMat){ o.updateMatrix(); S.ents.push({ o, geo: true, g0: o.geometry, own: false, base: null, nb: null, bb: null, m4: o.matrix.clone(), q: o.quaternion.clone() }); }
      else if (!ident) S.ents.push({ o, geo: false, p0: o.position.clone() });
    }
  }
  const AD_O = new Float64Array(6);
  // the dent at one point of the car (its own space): AD_O = displacement xyz, normal xyz (bent)
  function adEval(S, H, x, y, z, nx, ny, nz){
    let dx = 0, dy = 0, dz = 0, gx = 0, gy = 0, gz = 0, hit = false; const t = S.t;
    let mSide = 0, mSideD = 0, mRoof = 0, mRoofD = 0, sl = 0, slD = 0;
    for (let k = 0; k < H.length; k++){
      // a "punch": the panel moves along the push by the same amount at every depth near the surface (so trim, badges and
      // lamps sitting on it move exactly with it), fading out deeper inside the car; across the push it falls off as a dish
      const h = H[k], px = x - h.cx, py = y - h.cy, pz = z - h.cz, sa = px * h.dx + py * h.dy + pz * h.dz;
      if (sa > h.dep1) continue;
      const Lx = px - sa * h.dx, Ly = py - sa * h.dy, Lz = pz - sa * h.dz, vy = Ly * h.ky2, q2 = (Lx * Lx + Ly * vy + Lz * Lz) * h.iR2;
      if (q2 >= 1) continue;
      if (!hit){ hit = true;   // the masks by height, worked out only for points a hit reaches
        mSide = 1 - adSm(t - 0.04, t + 0.24, y); mSideD = -adSmD(t - 0.04, t + 0.24, y); mRoof = adSm(t - 0.12, t + 0.14, y); mRoofD = adSmD(t - 0.12, t + 0.14, y);
        // the sills along the bottom are stiff: a door takes a dent, the sill under it hardly moves (bumpers a bit more)
        const y0 = S.box.y0; sl = adSm(y0 + 0.08, y0 + 0.36, y); slD = adSmD(y0 + 0.08, y0 + 0.36, y); }
      const lo = h.roof ? 1 : h.sill + (1 - h.sill) * sl, loD = h.roof ? 0 : (1 - h.sill) * slD;
      const w = 1 - q2, f = w * w, wa = sa <= h.dep0 ? 1 : 1 - adSm(h.dep0, h.dep1, sa), m = (h.roof ? mRoof : mSide) * lo, md = (h.roof ? mRoofD : mSideD) * lo + (h.roof ? mRoof : mSide) * loD, s = h.A * f * wa * m;
      dx += s * h.dx; dy += s * h.dy; dz += s * h.dz;
      if (nx !== undefined){
        const dn = h.dx * nx + h.dy * ny + h.dz * nz, vdv = Lx * h.dx + vy * h.dy + Lz * h.dz, kf = -2 * w * h.iR2 * wa * m * h.A, ka = sa <= h.dep0 ? 0 : -h.A * f * m * adSmD(h.dep0, h.dep1, sa);
        gx += dn * (kf * (Lx - h.dx * vdv) + ka * h.dx); gy += dn * (kf * (vy - h.dy * vdv) + ka * h.dy + h.A * f * wa * md); gz += dn * (kf * (Lz - h.dz * vdv) + ka * h.dz);
      }
    }
    if (!hit && !(S.buckle > 0 && z > S.zb0)){ AD_O[0] = AD_O[1] = AD_O[2] = 0; if (nx !== undefined){ AD_O[3] = nx; AD_O[4] = ny; AD_O[5] = nz; } return; }
    // a big front hit buckles the bonnet up a little in the middle
    if (S.buckle > 0 && z > S.zb0){
      const B = S.box, L = B.z1 - S.zb0, u = (z - S.zb0) / L, wy = adSm(B.y0 + (t - B.y0) * 0.55, B.y0 + (t - B.y0) * 0.8, y) * (1 - adSm(t + 0.05, t + 0.2, y));
      if (u < 1 && wy > 0){
        const xs = clamp(x / (B.hx * 0.92), -1, 1), cxv = Math.cos(xs * Math.PI / 2), wx = cxv * cxv, su = Math.sin(Math.PI * u), pz = su * su, s = S.buckle * wy * wx * pz;
        dy += s; dz -= s * 0.35;
        if (nx !== undefined){ const dPz = 2 * su * Math.cos(Math.PI * u) * Math.PI / L, dWx = -cxv * Math.sin(xs * Math.PI / 2) * Math.PI / (B.hx * 0.92), dn = ny - 0.35 * nz;
          gx += dn * S.buckle * wy * dWx * pz; gz += dn * S.buckle * wy * wx * dPz; }
      }
    }
    let mag = Math.sqrt(dx * dx + dy * dy + dz * dz), k = 1;
    if (mag > 1e-6){
      // how deep each part can go: the crumple zones at the ends most, the doors less, the roof only a little
      const B = S.box, eF = z > 0 ? adSm(B.z1 * 0.45, B.z1 * 0.82, z) : 0, eR = z < 0 ? adSm(-B.z0 * 0.45, -B.z0 * 0.82, -z) : 0;
      let lim = 0.14 + eF * 0.16 + eR * 0.1; lim = lim + (0.17 - lim) * adSm(t, t + 0.2, y);
      k = lim * Math.tanh(mag / lim) / mag;
      // the metal round the wheel arches is stiff (and the tyre is right there): dents fade out next to them
      for (const W of S.wheels){ const q = Math.hypot(y - W.y, z - W.z); if (q < W.r + 0.75) k *= 0.1 + 0.9 * adSm(W.r - 0.05, W.r + 0.75, q); }
      dx *= k; dy *= k; dz *= k;
    }
    AD_O[0] = dx; AD_O[1] = dy; AD_O[2] = dz;
    if (nx !== undefined){ let mx = nx - gx * k, my = ny - gy * k, mz = nz - gz * k; const l = Math.sqrt(mx * mx + my * my + mz * mz) || 1; AD_O[3] = mx / l; AD_O[4] = my / l; AD_O[5] = mz / l; }
  }
  // bend the car to match its hits (only when something changed)
  function adApply(c){
    const ud = c.mesh && c.mesh.userData, S = ud && ud.aaD; if (!S || !ud.body) return;
    const t0 = performance.now(); adRegister(c, S);
    const X = ud.mx; 
    for (const E of S.ents){
      if (!E.geo){ const H = S.hits; adEval(S, H, E.p0.x, E.p0.y, E.p0.z); E.o.position.set(E.p0.x + AD_O[0], E.p0.y + AD_O[1], E.p0.z + AD_O[2]); continue; }
      if (!E.base){
        if (E.own){ E.base = ud.dentBase; E.nb = ud.normBase; }
        else {
          const g0 = E.g0, g = g0.clone(); E.base = g0.attributes.position.array; E.nb = g0.attributes.normal ? g0.attributes.normal.array : null; E.o.geometry = g;
          if (X && X.roofO && E.o === ud.roof) X.roofO.geometry = g;
        }
        if (E.m4){ // a part placed somewhere on the car: work in the car's space (its points moved there once)
          const e = E.m4.elements, b = E.base, w = new Float32Array(b.length); for (let i = 0; i < b.length; i += 3){ const x = b[i], y = b[i + 1], z = b[i + 2]; w[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; w[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; w[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
          E.wb = w; E.qi = E.q.clone().invert(); E.sc = E.o.scale.clone();
        }
        if (E.part){   // how big the triangles round each corner are
          const b = E.base, n = b.length / 3, rho = E.rho = new Float32Array(n), ix = E.g0.index ? E.g0.index.array : null, nt = ix ? ix.length / 3 : n / 3;
          for (let t = 0; t < nt; t++){ const A = ix ? ix[t * 3] : t * 3, B = ix ? ix[t * 3 + 1] : t * 3 + 1, C = ix ? ix[t * 3 + 2] : t * 3 + 2;
            const L = Math.max(Math.hypot(b[A * 3] - b[B * 3], b[A * 3 + 1] - b[B * 3 + 1], b[A * 3 + 2] - b[B * 3 + 2]), Math.hypot(b[A * 3] - b[C * 3], b[A * 3 + 1] - b[C * 3 + 1], b[A * 3 + 2] - b[C * 3 + 2]), Math.hypot(b[B * 3] - b[C * 3], b[B * 3 + 1] - b[C * 3 + 1], b[B * 3 + 2] - b[C * 3 + 2]));
            const r = Math.min(0.6, L * 0.5); if (r > rho[A]) rho[A] = r; if (r > rho[B]) rho[B] = r; if (r > rho[C]) rho[C] = r; }
        }
        const b = E.wb || E.base; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < b.length; i += 3){ const x = b[i], y = b[i + 1], z = b[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        E.bb = [x0, x1, y0, y1, z0, z1];
      }
      if (E.m4){
        const geo = E.o.geometry, P = geo.attributes.position.array, b = E.base, w = E.wb, V = AD.V;
        for (let i = 0; i < P.length; i += 3){ adEval(S, S.hits, w[i], w[i + 1], w[i + 2]); V.set(AD_O[0], AD_O[1], AD_O[2]).applyQuaternion(E.qi); P[i] = b[i] + V.x / E.sc.x; P[i + 1] = b[i + 1] + V.y / E.sc.y; P[i + 2] = b[i + 2] + V.z / E.sc.z; }
        geo.attributes.position.needsUpdate = true; continue;
      }
      // only the hits whose reach touches this part
      const bb = E.bb, H = S.hits.filter(h => { const R = h.R + h.dep1; return h.cx + R > bb[0] && h.cx - R < bb[1] && h.cy + R > bb[2] && h.cy - R < bb[3] && h.cz + R > bb[4] && h.cz - R < bb[5]; });
      const geo = E.o.geometry, P = geo.attributes.position.array, N = geo.attributes.normal ? geo.attributes.normal.array : null, b = E.base, nb = E.nb;
      if (!H.length && !(S.buckle > 0 && bb[5] > S.zb0)){ if (E.bent){ P.set(b); if (N && nb) N.set(nb); geo.attributes.position.needsUpdate = true; if (N) geo.attributes.normal.needsUpdate = true; E.bent = false; } continue; }
      // trim, lamps, badges and kit parts lie a few mm over the panel; the panel's own triangles are bigger than that, so a
      // part moves a touch less than the dent under it (at most 1.5 cm) and never sinks into the paint
      const part = E.part;
      for (let i = 0; i < P.length; i += 3){
        if (N && nb){ adEval(S, H, b[i], b[i + 1], b[i + 2], nb[i], nb[i + 1], nb[i + 2]); N[i] = AD_O[3]; N[i + 1] = AD_O[4]; N[i + 2] = AD_O[5]; }
        else adEval(S, H, b[i], b[i + 1], b[i + 2]);
        let ox = AD_O[0], oy = AD_O[1], oz = AD_O[2];
        if (part){ let mg = Math.sqrt(ox * ox + oy * oy + oz * oz);
          if (mg > 1e-5){
            // a big flat piece (a side-skirt plate) is only bent at its corners: move it by the least dent found around each
            // corner, so the curved panel behind it can't come through the middle
            const rh = E.rho[i / 3];
            if (rh > 0.05){ let mn = mg; for (let a = 0; a < 6; a++){ const ax = a >> 1 === 0 ? (a & 1 ? rh : -rh) : 0, ay = a >> 1 === 1 ? (a & 1 ? rh : -rh) : 0, az = a >> 1 === 2 ? (a & 1 ? rh : -rh) : 0;
              adEval(S, H, b[i] + ax, b[i + 1] + ay, b[i + 2] + az); const m2 = Math.sqrt(AD_O[0] * AD_O[0] + AD_O[1] * AD_O[1] + AD_O[2] * AD_O[2]); if (m2 < mn) mn = m2; } mg = Math.max(1e-6, mg); const r = mn / mg; ox *= r; oy *= r; oz *= r; mg = mn; }
            const q = mg > 1e-5 ? Math.max(0, mg - Math.min(0.012, mg * 0.2)) / mg : 0; ox *= q; oy *= q; oz *= q; } }
        P[i] = b[i] + ox; P[i + 1] = b[i + 1] + oy; P[i + 2] = b[i + 2] + oz;
      }
      geo.attributes.position.needsUpdate = true; if (N) geo.attributes.normal.needsUpdate = true; E.bent = true;
    }
    AD.ms += performance.now() - t0; AD.n++;
  }
  // a hit: d = which way from the middle of the car it came (the car's own space, unit length)
  function adAddHit(c, lx, ly, lz, amt){
    const S = adState(c), B = S.box, roof = ly > 0.35;
    const ymid = B.y0 + (B.y1 - B.y0) * 0.5, side = Math.abs(lx) > Math.abs(lz);
    const oy = roof ? ymid : B.y0 + (B.y1 - B.y0) * (side ? 0.42 : 0.34) + (Math.random() - 0.5) * 0.08;
    const k = 1 / Math.max(Math.abs(lx) / B.hx, lz > 0 ? lz / B.z1 : -lz / -B.z0, ly > 0 ? ly / Math.max(0.1, (roof ? B.yt : B.y1) - oy) : 1e-6, 1e-6);
    const R = clamp(0.45 + amt * 2.2, 0.45, roof ? 1.0 : 1.25), A = clamp(0.03 + amt * 0.85, 0.03, 0.4);
    const cx = lx * k, cy = oy + ly * k, cz = lz * k;
    let best = null, bd = 1e9;
    for (const h of S.hits){ if (h.roof !== roof) continue; const d = Math.hypot(h.cx - cx, h.cy - cy, h.cz - cz); if (d < bd){ bd = d; best = h; } }
    if (best && (bd < 0.35 * Math.max(R, best.R) || S.hits.length >= 20)){
      const w = A / (best.A + A); best.cx += (cx - best.cx) * w; best.cy += (cy - best.cy) * w; best.cz += (cz - best.cz) * w;
      best.A = Math.min(0.6, best.A + A * 0.85); best.R = Math.min(roof ? 1.1 : 1.35, Math.max(best.R, R) + 0.04); best.iR2 = 1 / (best.R * best.R);
      const l = Math.hypot(best.dx * best.A - lx * A, best.dy * best.A - ly * A, best.dz * best.A - lz * A) || 1;
      best.dx = (best.dx * best.A - lx * A) / l; best.dy = (best.dy * best.A - ly * A) / l; best.dz = (best.dz * best.A - lz * A) / l;
    } else S.hits.push({ cx, cy, cz, R, iR2: 1 / (R * R), A, dx: -lx, dy: -ly, dz: -lz, ky2: roof ? 1 : 1.8, roof, dep0: roof ? 0.28 : 0.3, dep1: roof ? 0.75 : 0.95, sill: side ? 0.25 : 0.5 });
    if (!roof && lz > 0.6 && amt > 0.1) S.buckle = Math.min(0.11, S.buckle + amt * 0.22);
    AD.dirty.add(c);
  }
  // replaces the old dent (which pushed single triangles in and flattened them into foil)
  override('dentCar', function(c, wx, wz, amt){
    if (!c || !c.mesh || !c.mesh.userData.body || !(amt > 0)) return;
    let lx, ly = 0, lz;
    if (typeof game.QT !== 'undefined' && game.QT.on && game.QT.car === c){
      // tumbling: the side touching the ground takes it (its roof when it lands upside down)
      AD.E.set(game.QT.pitch, 0, game.QT.roll, 'YXZ'); AD.Q.setFromEuler(AD.E).invert(); AD.V.set(0, -1, 0).applyQuaternion(AD.Q);
      if (AD.V.y < -0.6) return;   // bouncing on its wheels
      lx = AD.V.x; ly = AD.V.y; lz = AD.V.z;
    } else {
      const sh = Math.sin(c.h), ch = Math.cos(c.h); lx = wx * ch - wz * sh; lz = wx * sh + wz * ch; const l = Math.hypot(lx, lz);
      if (l < 1e-4){ lx = 0; lz = 1; } else { lx /= l; lz /= l; }
    }
    AD.last = c; AD.lastDir = [lx, ly, lz];
    adAddHit(c, lx, ly, lz, amt);
  });
  function adReset(c){
    const ud = c && c.mesh && c.mesh.userData, S = ud && ud.aaD; AD.dirty.delete(c); if (!S) return;
    for (const E of S.ents){
      if (!E.geo){ E.o.position.copy(E.p0); continue; }
      if (E.own || !E.base) continue;
      const g = E.o.geometry; E.o.geometry = E.g0; if (ud.mx && ud.mx.roofO && ud.mx.roofO.geometry === g) ud.mx.roofO.geometry = E.g0; if (g !== E.g0) g.dispose();
    }
    ud.aaD = null;
  }

  // ---------------------------------------------------------------- cracked glass ----------------------------------------------------------------
  // one cracked-glass star (drawn once): jagged cracks out from a crushed middle, rings of short cracks between them
  const GL = { tex: (() => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), C = S / 2;
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    g.lineCap = g.lineJoin = 'round';
    const line = (pts, w) => { for (const [lw, a] of [[w * 3.2, 0.16], [w, 0.95]]){ g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); } };
    const rays = [], NR = 17;
    for (let k = 0; k < NR; k++){
      const a0 = (k + rnd() * 0.7) / NR * Math.PI * 2, len = 120 + rnd() * 120; let a = a0, x = C + Math.cos(a) * 8, y = C + Math.sin(a) * 8; const pts = [[x, y]];
      for (let d = 8; d < len; ){ const st = 12 + rnd() * 16; a += (rnd() - 0.5) * 0.42; x += Math.cos(a) * st; y += Math.sin(a) * st; d += st; pts.push([x, y]);
        if (rnd() < 0.16 && d > 40){ let ba = a + (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.5), bx = x, by = y; const bp = [[bx, by]]; for (let j = 0; j < 3; j++){ ba += (rnd() - 0.5) * 0.5; bx += Math.cos(ba) * (10 + rnd() * 12); by += Math.sin(ba) * (10 + rnd() * 12); bp.push([bx, by]); } line(bp, 1.1); } }
      line(pts, 2.2 - Math.min(1, len / 240)); rays.push({ a: a0, pts });
    }
    // the spider-web rings: short bent cracks joining neighbouring rays
    for (const r of [26, 50, 82, 122, 168]) for (let k = 0; k < NR; k++){
      if (rnd() < (r > 120 ? 0.45 : 0.25)) continue;
      const A = rays[k], B = rays[(k + 1) % NR], pick = R => { let best = R.pts[0], bd = 1e9; for (const p of R.pts){ const d = Math.abs(Math.hypot(p[0] - C, p[1] - C) - r * (0.88 + rnd() * 0.24)); if (d < bd){ bd = d; best = p; } } return best; };
      const p = pick(A), q = pick(B), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      line([p, [mx + (C - mx) * 0.06 + (rnd() - 0.5) * 6, my + (C - my) * 0.06 + (rnd() - 0.5) * 6], q], 1.2);
    }
    // the crushed middle: frosted, full of tiny cracks
    const rg = g.createRadialGradient(C, C, 0, C, C, 30); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(0.5, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(C, C, 30, 0, 7); g.fill();
    for (let k = 0; k < 70; k++){ const a = rnd() * 7, r = rnd() * 34, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r, b = rnd() * 7, l = 3 + rnd() * 8; line([[x, y], [x + Math.cos(b) * l, y + Math.sin(b) * l]], 0.8); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })(), probe: null };
  function glMat(base){
    const m = base.clone(), zz = typeof LG.zzGlassMat !== 'undefined' && base === LG.zzGlassMat;
    const u = { uAACr: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uAACn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uAAS: { value: new THREE.Vector4() }, uAAMid: { value: 0 }, uAATex: { value: GL.tex } };
    const prev = base.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(base, sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vAAp;\nvarying vec3 vAAn;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvAAn = objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAAp = position;');
      sh.fragmentShader = (zz ? '#define AA_ZZ\n' : '') + 'uniform vec4 uAACr[4];\nuniform vec4 uAACn[4];\nuniform vec4 uAAS;\nuniform float uAAMid;\nuniform sampler2D uAATex;\nvarying vec3 vAAp;\nvarying vec3 vAAn;\n' +
        sh.fragmentShader.replace('#include <emissivemap_fragment>', `{
        vec3 aaN = normalize(vAAn);
        float aaSd = step(0.55, abs(aaN.x));
        float aaReg = aaSd > 0.5 ? (aaN.x > 0.0 ? uAAS.w : uAAS.z) : (vAAp.z > uAAMid ? uAAS.x : uAAS.y);
        float aaKeep = 0.0;
        #ifdef AA_ZZ
        aaKeep = max(zzF, 1.0 - step(0.1 + 0.12 * fract(sin(floor(vAAp.z * 19.0 + vAAp.x * 13.0) * 43.1) * 917.3), vZZg.y));
        #endif
        if (aaReg > 0.5 && aaKeep < 0.5) discard;
        float aaCk = 0.0;
        for (int i = 0; i < 4; i++){
          vec4 aaC = uAACr[i]; if (aaC.w <= 0.0) continue;
          vec3 aaCn = uAACn[i].xyz; if (dot(aaN, aaCn) < 0.3) continue;
          vec3 aaD = vAAp - aaC.xyz; float aaDl = length(aaD), aaRv = 0.1 + aaC.w * 0.7;
          if (aaDl > aaRv) continue;
          vec3 aaT1 = normalize(abs(aaCn.y) > 0.9 ? cross(aaCn, vec3(1.0, 0.0, 0.0)) : cross(aaCn, vec3(0.0, 1.0, 0.0))), aaT2 = cross(aaCn, aaT1);
          float aaA = uAACn[i].w * 6.2832; vec2 aaUv = vec2(dot(aaD, aaT1), dot(aaD, aaT2)); aaUv = vec2(cos(aaA) * aaUv.x - sin(aaA) * aaUv.y, sin(aaA) * aaUv.x + cos(aaA) * aaUv.y);
          aaCk = max(aaCk, texture2D(uAATex, aaUv / 1.7 + 0.5).a * (1.0 - smoothstep(aaRv * 0.6, aaRv, aaDl)));
        }
        if (aaCk > 0.0){
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.93), aaCk * 0.8);
          diffuseColor.a = max(diffuseColor.a, aaCk * 0.95);
          roughnessFactor = mix(roughnessFactor, 0.6, aaCk); metalnessFactor = mix(metalnessFactor, 0.0, aaCk);
        }
      }
      #include <emissivemap_fragment>`);
    };
    m.customProgramCacheKey = () => 'aaGlass' + (zz ? 'z' : 'p'); m.userData.aaU = u; return m;
  }
  // the cracked-glass shaders are built at the start (src/systems/start), not on your first crash
  { const g = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (const base of [LG.glassMat, typeof LG.zzGlassMat !== 'undefined' ? LG.zzGlassMat : null]) if (base){ const mat = glMat(base);
      for (const rs of [false, true]){ const m = new THREE.Mesh(g, mat); m.receiveShadow = rs; LG.warmShader(m); } } }
  // a hit cracks the window on that side: d = the hit's direction in the car's own space
  function glHit(c, lx, ly, lz, amt, quiet){
    const ud = c.mesh && c.mesh.userData, cab = ud && ud.cabin, D = ud && ud.dims; if (!cab || !cab.geometry || !D || !cab.parent) return;
    const G = ud.aaG || (ud.aaG = { mat: null, orig: null, cr: [], rs: [0, 0, 0, 0], shat: [0, 0, 0, 0] });
    const geo = cab.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const gb = geo.boundingBox;
    // which window: the side ones, the windscreen or the back window (when landing on the roof, the one lowest down)
    const sideHit = Math.abs(lx) > 0.55 * Math.hypot(lx, lz) && Math.abs(lx) > 0.05;
    const reg = sideHit ? (lx > 0 ? 3 : 2) : (lz >= 0 ? 0 : 1);
    const mid = (gb.min.z + gb.max.z) / 2, yg = gb.min.y + (gb.max.y - gb.min.y) * 0.42;
    const out = new THREE.Vector3(reg === 3 ? 1 : reg === 2 ? -1 : 0, 0, reg === 0 ? 1 : reg === 1 ? -1 : 0);
    const tx = reg >= 2 ? 0 : clamp(lx * 1.4, -0.35, 0.35) * (gb.max.x - gb.min.x) * 0.5, tz = reg >= 2 ? clamp(mid + lz * (gb.max.z - gb.min.z) * 0.4, gb.min.z + 0.3, gb.max.z - 0.3) : 0;
    if (!GL.probe) GL.probe = new THREE.Mesh(geo, AD.probeMat);
    GL.probe.geometry = geo; GL.probe.updateMatrixWorld(true);
    let hit = null; const back = out.clone().negate(); AD.rc.far = 20;
    for (const [dz, dy] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.1], [0.55, -0.05], [-0.55, -0.05]]){
      const o = new THREE.Vector3(reg >= 2 ? out.x * 4 : tx + dz * 0.5, yg + dy + (Math.random() - 0.5) * 0.06, reg >= 2 ? tz + dz : out.z * 8);
      AD.rc.set(o, back); hit = AD.rc.intersectObject(GL.probe)[0]; if (hit) break; }
    if (!hit) return;
    const n = hit.face.normal.clone(); if (n.dot(out) < 0) n.negate();
    if (!G.mat){ G.orig = cab.material; G.mat = glMat(G.orig); cab.material = G.mat; G.mat.userData.aaU.uAAMid.value = mid; }
    let cr = G.cr.find(k => k.reg === reg && k.p.distanceTo(hit.point) < 0.4);
    if (cr) cr.s = Math.min(1.6, cr.s + amt * 2.2);
    else { cr = { reg, p: hit.point.clone(), n, s: Math.min(1.6, 0.18 + amt * 2.2), seed: Math.random() }; if (G.cr.length >= 4){ G.cr.sort((a, b) => b.s - a.s); G.cr.length = 3; } G.cr.push(cr); }
    G.rs[reg] += amt;
    // a really big hit (or lots of them on one window) and the window is gone
    if (!G.shat[reg] && (amt > 0.24 || G.rs[reg] > 0.75)){
      G.shat[reg] = 1;
      if (!quiet){ c.mesh.updateMatrixWorld(true); const wp = hit.point.clone().applyMatrix4(cab.matrixWorld); emitShards(wp.x, wp.y, wp.z, 22, c.vx || 0, c.vz || 0);
        if (typeof LG.HFX !== 'undefined') LG.HFX.sfx('glass', 0.55, 0.2, 0.9 + Math.random() * 0.2); }
    } else if (!quiet && amt > 0.08 && c === game.player) blip(3200 + Math.random() * 600, .04, 'triangle');
    const U = G.mat.userData.aaU;
    G.cr.forEach((k, i) => { U.uAACr.value[i].set(k.p.x, k.p.y, k.p.z, k.s); U.uAACn.value[i].set(k.n.x, k.n.y, k.n.z, k.seed); });
    for (let i = G.cr.length; i < 4; i++) U.uAACr.value[i].w = 0;
    U.uAAS.value.set(G.shat[0], G.shat[1], G.shat[2], G.shat[3]);
  }
  function glReset(c){
    const ud = c && c.mesh && c.mesh.userData, G = ud && ud.aaG; if (!G) return;
    if (ud.cabin && G.orig) ud.cabin.material = G.orig; if (G.mat) G.mat.dispose(); ud.aaG = null;
  }
  // damage: keep the old all-over cracked texture off (our cracks replace it) and crack the window that was hit
  wrap('damageCar', _dc => function(c, amt, wx, wz){
      const ud = c && c.mesh && c.mesh.userData, cab = ud && ud.cabin, m0 = cab && cab.material; AD.last = null;
      const r = _dc(c, amt, wx, wz);
      if (cab && cab.material !== m0 && cab.material === crackedGlassMat) cab.material = m0;
      if (AD.last === c && amt >= 0.04){ const d = AD.lastDir; try { glHit(c, d[0], d[1], d[2], amt); } catch (e){ console.warn('aa glass', e); } }
      return r;
    });
  wrap('repairCar', _rc => function(c){ const r = _rc(c); try { adReset(c); glReset(c); } catch (e){ console.warn('aa repair', e); } return r; });
  // a saved, dented car coming back: our cracks instead of the old pattern
  wrap('mfxRestore', _mr => function(c){
      const ud = c && c.mesh && c.mesh.userData, m0 = ud && ud.cabin && ud.cabin.material; const r = _mr(c);
      if (ud && ud.cabin && ud.cabin.material === crackedGlassMat) ud.cabin.material = m0;
      const S = game.save.dmg && c && c.spec && game.save.dmg[c.spec.id];
      if (S && ud && ud.cabin) for (const h of S.h || []) if (h[2] > 0.05) try { glHit(c, h[0], 0, h[1], Math.min(0.2, h[2]), true); } catch (e){}
      return r; });
  onHook('frame', () => {
    if (!AD.dirty.size) return;
    const now = performance.now();
    for (const c of AD.dirty){
      const S = c.mesh && c.mesh.userData.aaD;
      if (!S || !c.mesh.parent){ AD.dirty.delete(c); continue; }
      if (now - S.at < 140) continue;
      S.at = now; AD.dirty.delete(c); try { adApply(c); } catch (e){ console.warn('aa dent', e); } break;   // one car per frame
    }
  });

  // ---------------------------------------------------------------- instant replays ----------------------------------------------------------------
  const RP = { on: false, buf: [], slots: [], objSlot: new Map(), gt: 0, acc: 0, mesh: null, marks: [], tip: null, nm: [], cand: [],
    clip: null, T: 0, paused: false, slow: false, cam: 0, shot: null, endT: 0, saved: null, hide: [], actors: [], from: 'play', snap: false, pend: null, msgT: 0,
    sh: 0, nextMark: 0, uiT: 0, yawS: null, idx: 0 };
  const RP_HZ = 20, RP_KEEP = 15, RP_PN = 13;
  const RP_CAMS = ['Auto', 'Chase', 'Trackside', 'Orbit', 'Fly-by', 'Wheel', 'Heli'], RP_SHOT = [null, 'chase', 'low', 'orbit', 'tele', 'side', 'heli'];
  ACTIONS.push(['replay', 'Instant replay', 'KeyL']); ACT_DEF.replay = 'KeyL'; buildTR();
  const rpKey = () => isTouch ? 'MORE, then REPLAY' : keyName('replay');
  function rpClear(){ RP.buf.length = 0; RP.slots.length = 0; RP.objSlot.clear(); RP.marks.length = 0; RP.tip = null; RP.nm.length = 0; }
  const rpCanRec = () => game.state === 'play' && game.player && game.player.mesh && game.player.mesh.parent && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && !(typeof RWD !== 'undefined' && RWD.on);
  function rpCan(){
    return rpCanRec() && !game.tdCam && !game.getaway && !PHO.on && !cine.active && RP.buf.length > RP_HZ * 2 && !(game.mode === 'race' && game.race.online && game.race.state !== 'done');
  }
  function rpSlot(o, kind){
    const m = o.mesh, ud = m.userData, col = ud.bodyMat && ud.bodyMat.color ? ud.bodyMat.color.getHex() : 0x8a8a90;
    let s = RP.objSlot.get(o), S = s !== undefined ? RP.slots[s] : null;
    if (!S || S.col !== col || S.spec !== o.spec || Math.abs(m.position.x - S.lx) + Math.abs(m.position.z - S.lz) > 30){
      s = RP.slots.length; S = { spec: o.spec, col, kind, obj: o }; RP.slots.push(S); RP.objSlot.set(o, s);
    }
    S.lx = m.position.x; S.lz = m.position.z; return s;
  }
  // forget slots no sample uses any more (keeps the table small on long drives)
  function rpCompact(){
    const used = new Map(), slots = [];
    for (const F of RP.buf) if (F.o) for (let i = 0; i < F.o.length; i += 8){ const s = F.o[i]; if (!used.has(s)){ used.set(s, slots.length); slots.push(RP.slots[s]); } F.o[i] = used.get(s); }
    RP.objSlot.clear(); slots.forEach((S, i) => RP.objSlot.set(S.obj, i)); RP.slots = slots;
  }
  // ---- recording: 20 times a second while you drive
  onHook('play', dt => {
    if (!rpCanRec()){ if (RP.buf.length && (game.onFoot || game.inPlane || game.inSpace || (typeof RWD !== 'undefined' && RWD.on))) rpClear(); return; }
    RP.gt += dt; RP.acc += dt; if (RP.acc < 1 / RP_HZ) return; RP.acc = Math.min(RP.acc - 1 / RP_HZ, 0.05);
    const m = game.player.mesh, ud = m.userData, last = RP.buf[RP.buf.length - 1];
    if (m !== RP.mesh || (last && Math.abs(m.position.x - last.p[0]) + Math.abs(m.position.z - last.p[2]) > 45)){ rpClear(); RP.mesh = m; }
    const p = new Float32Array(RP_PN), q = m.quaternion, bg = ud.bodyG;
    p[0] = m.position.x; p[1] = m.position.y; p[2] = m.position.z; p[3] = q.x; p[4] = q.y; p[5] = q.z; p[6] = q.w;
    if (bg){ p[7] = bg.rotation.x; p[8] = bg.rotation.z; p[9] = bg.position.y; }
    p[10] = game.player.steerVis || 0; p[11] = game.player.vx * Math.sin(game.player.h) + game.player.vz * Math.cos(game.player.h); p[12] = (game.nosOn ? 1 : 0) + (keys.brake ? 2 : 0);
    // the cars around you (the nearest 10 within 70 m)
    const C = RP.cand; C.length = 0; const px = p[0], pz = p[2];
    const look = (o, kind) => { if (!o || !o.mesh || !o.mesh.parent || !o.spec || !o.spec.size) return; const dx = o.mesh.position.x - px, dz = o.mesh.position.z - pz, d2 = dx * dx + dz * dz; if (d2 < 4900) C.push([d2, o, kind]); };
    for (const t of game.traffic) look(t, 'traffic'); for (const c of game.police) look(c, c.spec && c.spec.swat ? 'police' : 'police'); for (const r of game.rivals) look(r, 'rival');
    C.sort((a, b) => a[0] - b[0]); const n = Math.min(10, C.length);
    let o = null;
    if (n){ o = new Float32Array(n * 8); for (let i = 0; i < n; i++){ const ob = C[i][1], mm = ob.mesh, qq = mm.quaternion, k = i * 8; o[k] = rpSlot(ob, C[i][2]); o[k + 1] = mm.position.x; o[k + 2] = mm.position.y; o[k + 3] = mm.position.z; o[k + 4] = qq.x; o[k + 5] = qq.y; o[k + 6] = qq.z; o[k + 7] = qq.w; } }
    RP.buf.push({ t: RP.gt, p, o });
    while (RP.buf.length && RP.gt - RP.buf[0].t > RP_KEEP + 0.3) RP.buf.shift();
    while (RP.marks.length && RP.gt - RP.marks[0].t > RP_KEEP) RP.marks.shift();
    if (RP.slots.length > 260) rpCompact();
  });
  // ---- big moments: remember them and offer a replay
  function rpMoment(kind, label){
    if (!rpCanRec() || RP.buf.length < 10) return;
    const last = RP.marks[RP.marks.length - 1];
    if (last && RP.gt - last.t < 1.2 && last.kind === kind){ last.label = label; last.t = RP.gt; }
    else RP.marks.push({ t: RP.gt, kind, label });
    RP.tip = { t: RP.gt, label, kind, shown: 0 };
  }
  onHook('event', (type, d) => {
    if (type === 'flip') rpMoment('crash', (d.dv || 0) > 27 ? 'Huge flip!' : 'Big flip');
    else if (type === 'crash' && (d.amt || 0) >= 0.12) rpMoment('crash', d.amt > 0.3 ? 'Massive crash!' : 'Big crash');
    else if (type === 'trick'){
      const L = String(d.label || '');
      if (/NEAR MISS/.test(L)){ RP.nm.push(RP.gt); while (RP.nm.length && RP.gt - RP.nm[0] > 6) RP.nm.shift(); if (RP.nm.length >= 3) rpMoment('nearmiss', 'Near miss ×' + RP.nm.length); }
      else if (/FLIP|BARREL|SPIN|BIG AIR|LONG JUMP|LOOP|HALF-PIPE|AIR RING|STUNT COMBO/.test(L) && (d.pts || 0) >= 400) rpMoment('stunt', L.charAt(0) + L.slice(1).toLowerCase());
      else if (/TAKEDOWN/.test(L)) rpMoment('takedown', 'Cop takedown');
    }
    else if (type === 'escape') rpMoment('escape', 'Police escape!');
    else if (type === 'race') rpMoment('race', d.place === 1 ? 'Race win!' : 'Race finish');
    else if (type === 'rally') rpMoment('race', 'Rally finish');
    else if (type === 'drag') rpMoment('race', d.place === 1 ? 'Drag race win!' : 'Drag race finish');
    else if (type === 'dangerjump') rpMoment('stunt', 'Big jump');
  });
  onHook('start', () => { rpClear(); RP.gt = 0; });

  // ---- a clip: the player's track and one track per car around, times from 0
  function rpClipLive(){
    const B = RP.buf, t0 = B[0].t, n = B.length, pt = new Float32Array(n), pd = new Float32Array(n * RP_PN), tr = new Map();
    B.forEach((F, i) => {
      pt[i] = F.t - t0; pd.set(F.p, i * RP_PN);
      if (F.o) for (let k = 0; k < F.o.length; k += 8){ const s = F.o[k]; let T = tr.get(s); if (!T) tr.set(s, T = { slot: RP.slots[s], t: [], d: [] }); T.t.push(F.t - t0); for (let j = 1; j < 8; j++) T.d.push(F.o[k + j]); }
    });
    const ot = [...tr.values()].filter(T => T.t.length > 2).map(T => ({ slot: T.slot, t: Float32Array.from(T.t), d: Float32Array.from(T.d) }));
    let key = RP.tip && RP.gt - RP.tip.t < 12 ? RP.tip : RP.marks[RP.marks.length - 1]; if (key && key.t < t0) key = null;
    const S = game.player.spec, ud = game.player.mesh.userData;
    return { live: true, dur: pt[n - 1], pl: { t: pt, d: pd }, ot, key: key ? clamp(key.t - t0, 0, pt[n - 1]) : null, label: key ? key.label : 'My drive', kind: key ? key.kind || 'drive' : 'drive',
      marks: RP.marks.map(m => ({ t: m.t - t0, kind: m.kind, label: m.label })).filter(m => m.t >= 0), car: { id: S.id, col: ud.bodyMat && ud.bodyMat.color ? ud.bodyMat.color.getHex() : COLORS[game.save.color] }, mesh: game.player.mesh };
  }
  // interpolated pose on a track (positions straight between samples, turns along the shortest way)
  const RPQ = [0, 0, 0, 0];
  function rpFind(t, T){ let lo = 0, hi = t.length - 1; if (T <= t[0]) return -1; if (T >= t[hi]) return hi; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (t[m] <= T) lo = m; else hi = m; } return lo; }
  function rpPlayerAt(T, out){
    const P = RP.clip.pl, n = P.t.length; let i = rpFind(P.t, T), u = 0;
    if (i < 0){ i = 0; } else if (i >= n - 1){ i = n - 1; } else u = (T - P.t[i]) / Math.max(1e-4, P.t[i + 1] - P.t[i]);
    const a = i * RP_PN, b = Math.min(n - 1, i + 1) * RP_PN, d = P.d;
    for (let k = 0; k < RP_PN; k++) out[k] = d[a + k] + (d[b + k] - d[a + k]) * u;
    THREE.Quaternion.slerpFlat(RPQ, 0, d, a + 3, d, b + 3, u); out[3] = RPQ[0]; out[4] = RPQ[1]; out[5] = RPQ[2]; out[6] = RPQ[3];
    out[12] = d[a + 12];
    return out;
  }
  function rpTrackAt(Tr, T, out){
    const t = Tr.t, i = rpFind(t, T); if (i < 0 || i >= t.length - 1){ if (i === t.length - 1 && T - t[i] < 0.06){ for (let k = 0; k < 7; k++) out[k] = Tr.d[i * 7 + k]; return true; } return false; }
    if (t[i + 1] - t[i] > 0.4) return false;
    const u = (T - t[i]) / Math.max(1e-4, t[i + 1] - t[i]), a = i * 7, b = a + 7, d = Tr.d;
    for (let k = 0; k < 3; k++) out[k] = d[a + k] + (d[b + k] - d[a + k]) * u;
    THREE.Quaternion.slerpFlat(RPQ, 0, d, a + 3, d, b + 3, u); out[3] = RPQ[0]; out[4] = RPQ[1]; out[5] = RPQ[2]; out[6] = RPQ[3];
    return true;
  }
  // ---- the cars in the clip: your own car (the real one for a fresh replay), new ones for the rest
  const rpSpecOf = id => CARS.find(c => c.id === id) || TRAFFIC_SPECS.find(c => c.id === id) || [SEDAN, COP, SWAT].find(c => c.id === id) || SEDAN;
  function rpBuildOwn(id, col){
    const spec = CARS.find(c => c.id === id) || CARS[0], own = game.save.owned && game.save.owned.includes(id);
    let g; game.wkNext = own && typeof LG.wkReq === 'function' ? LG.wkReq(id) : null;
    try { g = makeCar(spec, col, 'player', null, { rim: RIMS[game.save.rim], glow: GLOWS[game.save.glow] }); } finally { game.wkNext = null; }
    if (own) try { dressCar(g, id); } catch (e){}
    if (col != null && g.userData.bodyMat && g.userData.bodyMat.color) g.userData.bodyMat.color.setHex(col);
    return g;
  }
  function rpHideObj(o){ if (!o || RP.hide.some(h => h[0] === o)) return; RP.hide.push([o, RP.vis0 && RP.vis0.has(o) ? RP.vis0.get(o) : o.visible]); o.visible = false; }
  function rpHideAll(){
    for (const [o] of RP.hide) o.visible = false;
    for (const t of game.traffic) if (t.mesh && t.mesh.visible) rpHideObj(t.mesh);
    for (const c of game.police) if (c.mesh && c.mesh.visible) rpHideObj(c.mesh);
    for (const r of game.rivals){ if (r.mesh && r.mesh.visible) rpHideObj(r.mesh); if (r.label && r.label.visible) rpHideObj(r.label); }
    for (const o of scene.children) if (o.userData && o.userData.crowd && o.visible) rpHideObj(o);
  }
  function rpStash(m){
    const ud = m.userData, S = { m, p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone(), v: m.visible, spin: ud.spinA };
    if (ud.bodyG) S.bg = [ud.bodyG.position.clone(), ud.bodyG.quaternion.clone()];
    S.w = (ud.wheels || []).map(w => [w.pivot.position.clone(), w.pivot.quaternion.clone(), w.spin.quaternion.clone()]);
    return S;
  }
  function rpUnstash(S){
    const m = S.m, ud = m.userData; m.position.copy(S.p); m.quaternion.copy(S.q); m.scale.copy(S.s); m.visible = S.v; ud.spinA = S.spin;
    if (S.bg){ ud.bodyG.position.copy(S.bg[0]); ud.bodyG.quaternion.copy(S.bg[1]); }
    (ud.wheels || []).forEach((w, i) => { const W = S.w[i]; if (!W) return; w.pivot.position.copy(W[0]); w.pivot.quaternion.copy(W[1]); w.spin.quaternion.copy(W[2]); });
  }
  function rpStart(clip, from){
    if (RP.on || !clip) return;
    if (game.povOn) LG.setPov(null);   // from the driver's seat: put the inside away and show the whole car (it comes back when you drive on)
    const cam = { p: camera.position.clone(), q: camera.quaternion.clone(), up: camera.up.clone(), fov: camera.fov, near: camera.near, far: camera.far };
    RP.saved = { state: game.state, timeScale: game.timeScale, cam, lights: [headlight.intensity, headlight.position.clone(), headlight.target.position.clone(), glowLight.intensity, glowLight.position.clone()] };
    RP.from = from; RP.clip = clip; RP.on = true; RP.hide = []; RP.actors = []; RP.T = 0; RP.paused = false; RP.slow = false; RP.shot = null; RP.endT = 0; RP.cam = 0; RP.yawS = null; RP.pend = null; RP.nextMark = 0; RP.sh = 0; RP.lastT = null;
    game.state = 'replay'; game.timeScale = 0; setPrompt('');
    $('menu').hidden = true; $('touch').hidden = true; $('aaRpTip').hidden = true;
    const t0 = performance.now();
    try {
      // your car
      if (clip.live && clip.mesh && clip.mesh.parent){ RP.own = rpStash(clip.mesh); RP.pm = clip.mesh; }
      else { RP.own = null; RP.pm = rpBuildOwn(clip.car.id, clip.car.col); RP.actors.push(RP.pm); }
      for (const S of [game.player && game.player.mesh, game.ped && game.ped.mesh]) if (S && S !== RP.pm && S.visible) rpHideObj(S);
      // the other cars (one model per track)
      for (const Tr of clip.ot){
        const s = Tr.slot, kind = s.kind === 'police' ? 'police' : s.kind === 'rival' ? 'rival' : 'traffic';
        const g = makeCar(s.spec, s.col, kind); g.visible = false; Tr.g = g; Tr.spin = 0; RP.actors.push(g);
      }
    } catch (e){ console.warn('aa replay', e); }
    RP.buildMs = performance.now() - t0;
    // how everything looked when the replay started (traffic flips its own visibility every step; put back exactly this)
    RP.vis0 = new Map(); for (const L of [game.traffic, game.police, game.rivals]) for (const o of L) if (o.mesh) RP.vis0.set(o.mesh, o.mesh.visible);
    for (const r of game.rivals) if (r.label) RP.vis0.set(r.label, r.label.visible); for (const o of scene.children) if (o.userData && o.userData.crowd) RP.vis0.set(o, o.visible);
    rpHideAll();
    document.body.classList.add('aaRp'); $('aaRp').hidden = false; $('aaRpLab').textContent = clip.label || 'Replay';
    $('aaSave').disabled = !clip.live; $('aaSave').textContent = 'Save clip'; $('aaRpMsg').textContent = '';
    rpUI(); ST.replays = (ST.replays || 0) + 1; blip(520, .08, 'triangle');
  }
  function rpStop(){
    if (!RP.on) return; RP.on = false; aaRpFocus = null;
    for (const [o, v] of RP.hide) o.visible = v; RP.hide = []; RP.vis0 = null;
    if (RP.own) rpUnstash(RP.own); RP.own = null;
    for (const Tr of RP.clip.ot) Tr.g = null;
    for (const g of RP.actors){ const i = lodCars.indexOf(g); if (i >= 0) lodCars.splice(i, 1); }
    freeObj(...RP.actors); RP.actors = []; RP.pm = null;
    const Lt = RP.saved.lights; headlight.intensity = Lt[0]; headlight.position.copy(Lt[1]); headlight.target.position.copy(Lt[2]); glowLight.intensity = Lt[3]; glowLight.position.copy(Lt[4]);
    const C = RP.saved.cam; camera.position.copy(C.p); camera.quaternion.copy(C.q); camera.up.copy(C.up); camera.fov = C.fov; camera.near = C.near; camera.far = C.far; camera.updateProjectionMatrix();
    document.body.classList.remove('aaRp'); $('aaRp').hidden = true;
    for (const k in keys) if (typeof keys[k] === 'boolean') keys[k] = false;
    if (game.state === 'replay'){
      game.timeScale = RP.saved.timeScale;
      if (RP.from === 'menu'){ openMenu(); rpPanel(); } else { resume(); }
    }
    RP.clip = null;
  }
  // ---- the cameras: a director cuts between shots by itself (or you pick one)
  const RPP = new Float64Array(RP_PN), RPF = new Float64Array(RP_PN), RPE = new THREE.Euler(), RPq = new THREE.Quaternion(), RPv = new THREE.Vector3();
  const rpGround = (x, z, y) => (typeof inHillBox === 'function' && inHillBox(x, z) ? hillH(x, z) : groundAt(x, z, y));
  const rpYaw = (d, o) => { RPq.set(d[o + 3], d[o + 4], d[o + 5], d[o + 6]); RPE.setFromQuaternion(RPq, 'YXZ'); return RPE.y; };
  function rpHeading(T){ const a = rpPlayerAt(Math.max(0, T - 0.15), RPF), ax = a[0], az = a[2]; const b = rpPlayerAt(Math.min(RP.clip.dur, T + 0.15), RPF); const dx = b[0] - ax, dz = b[2] - az;
    return Math.hypot(dx, dz) > 0.4 ? Math.atan2(dx, dz) : rpYaw(RPF, 0); }
  function rpNewShot(T){
    const C = RP.clip, key = C.key, man = RP_SHOT[RP.cam];
    let type, t1, isKey = false;
    if (man){ type = man; t1 = T + (type === 'low' || type === 'tele' ? 3.2 : 1e9); }
    else if (key != null && T >= key - 1.05 && T < key + 0.4 && !(RP.shot && RP.shot.key)){ type = ['low', 'orbit', 'tele', 'low'][RP.sh % 4]; t1 = key + 2.4; isKey = true; }
    else {
      const order = ['chase', 'tele', 'side', 'orbit', 'low', 'heli', 'chase', 'low', 'side', 'tele'];
      type = order[RP.sh % order.length]; t1 = T + 2.6 + ((RP.sh * 7) % 5) * 0.25;
      if (key != null && T < key - 1.05 && t1 > key - 1.05) t1 = key - 1.05;
      if (t1 - T < 0.8) t1 = T + 0.8;
    }
    RP.sh++;
    const S = { type, t0: T, t1, key: isKey, side: RP.sh % 2 ? 1 : -1, a0: 0, cut: true };
    const p = rpPlayerAt(T, RPP), h = rpHeading(T);
    if (type === 'low' || type === 'tele'){
      const lead = type === 'low' ? 1.3 : 1.7, f = rpPlayerAt(Math.min(C.dur, T + lead), RPF), hf = rpHeading(Math.min(C.dur, T + lead)), fx = Math.sin(hf), fz = Math.cos(hf), rx = Math.cos(hf), rz = -Math.sin(hf);
      const off = type === 'low' ? 4.2 : 19, fw = type === 'low' ? 1.2 : 12;
      let best = null;
      for (const sd of [S.side, -S.side]){ for (const k of [1, 0.7, 0.45]){ const x = f[0] + rx * sd * off * k + fx * fw * k, z = f[2] + rz * sd * off * k + fz * fw * k; if (!inBuilding(x, z, f[1] + 1.5)){ best = [x, z]; S.side = sd; break; } } if (best) break; }
      if (!best) best = [f[0] + rx * 2.5, f[2] + rz * 2.5];
      const gy = rpGround(best[0], best[1], f[1] + 2); S.ax = best[0]; S.az = best[1]; S.ay = Math.max(gy, f[1] - 0.6) + (type === 'low' ? 0.5 : 2.4);
    }
    if (type === 'orbit'){ S.a0 = h + Math.PI * (0.55 + (RP.sh % 3) * 0.3) * S.side; }
    RP.shot = S; return S;
  }
  function rpCamera(realDt){
    const C = RP.clip, T = RP.T; let S = RP.shot;
    if (!S || T >= S.t1 || T < S.t0 - 0.01) S = rpNewShot(T);
    const p = rpPlayerAt(T, RPP), cx = p[0], cy = p[1], cz = p[2], h = rpHeading(T), fx = Math.sin(h), fz = Math.cos(h);
    if (RP.yawS === null || S.cut) RP.yawS = h; else RP.yawS += wrapA(h - RP.yawS) * (1 - Math.exp(-3.5 * realDt));
    let x, y, z, lx = cx, ly = cy + 0.7, lz = cz, fov = 55;
    const ys = RP.yawS;
    if (S.type === 'chase'){ let d = 7.2; d = Math.min(d, camClear(cx, cz, -Math.sin(ys), -Math.cos(ys), d, cy + 2)); x = cx - Math.sin(ys) * d; z = cz - Math.cos(ys) * d; y = cy + 2.5; ly = cy + 1.1; lx = cx + fx * 2; lz = cz + fz * 2; fov = 60; }
    else if (S.type === 'side'){ const yw = rpYaw(p, 0), sx = Math.cos(yw), sz = -Math.sin(yw), ffx = Math.sin(yw), ffz = Math.cos(yw); x = cx + sx * S.side * 1.5 - ffx * 1.1; z = cz + sz * S.side * 1.5 - ffz * 1.1; y = cy + 0.45; lx = cx + ffx * 7; lz = cz + ffz * 7; ly = cy + 0.5; fov = 64; }
    else if (S.type === 'orbit'){ const a = S.a0 + (T - S.t0) * 0.5 * S.side; let d = 6.4; d = Math.min(d, camClear(cx, cz, Math.sin(a), Math.cos(a), d, cy + 1.5)); x = cx + Math.sin(a) * d; z = cz + Math.cos(a) * d; y = cy + 1.4 + Math.sin((T - S.t0) * 0.7) * 0.3; fov = 52; }
    else if (S.type === 'heli'){ const a = ys + Math.PI + 0.5 * S.side + (T - S.t0) * 0.12; x = cx + Math.sin(a) * 9; z = cz + Math.cos(a) * 9; y = cy + 15; fov = 48; }
    else { x = S.ax; y = S.ay; z = S.az; const d = Math.hypot(cx - x, cy - y, cz - z); fov = S.type === 'tele' ? clamp(2 * Math.atan(2.8 / Math.max(1, d)) * 180 / Math.PI, 5, 40) : 48; ly = cy + 0.6;
      if (d > (S.type === 'tele' ? 140 : 45) && T > S.t0 + 1) S.t1 = T; }
    const gy = rpGround(x, z, Math.max(y, cy) + 1) + 0.3; if (y < gy) y = gy;
    camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(lx, ly, lz);
    camera.fov = clamp(fov + (S.type === 'tele' ? 0 : SET.fov * 0.5), 4, 100); camera.near = 0.2; camera.updateProjectionMatrix();
    S.cut = false;
  }
  // slow-mo at the big moment (and everywhere with the slow-mo button)
  function rpRate(T){
    let k = RP.slow ? 0.3 : 1; const key = RP.clip.key;
    if (key != null && RP.cam === 0){ const a = adSm(key - 0.9, key - 0.55, T) * (1 - adSm(key + 1.2, key + 1.7, T)); k = Math.min(k, 1 - a * 0.72); }
    return k;
  }
  function rpPose(T){
    const C = RP.clip, p = rpPlayerAt(T, RPP), m = RP.pm, ud = m && m.userData;
    if (m){
      m.visible = true; m.position.set(p[0], p[1], p[2]); m.quaternion.set(p[3], p[4], p[5], p[6]); m.scale.set(1, 1, 1);
      if (ud.bodyG){ ud.bodyG.rotation.set(p[7], 0, p[8]); ud.bodyG.position.y = p[9]; }
      const dt = RP.lastT == null ? 0 : T - RP.lastT; ud.spinA = (ud.spinA || 0) + p[11] * dt / (ud.wheelR || WR);
      for (const w of ud.wheels || []){ w.spin.rotation.x = ud.spinA; if (w.front) w.pivot.rotation.y = p[10] * 0.45; }
    }
    aaRpFocus = RP.focus || (RP.focus = { x: 0, y: 0, z: 0, h: 0 }); aaRpFocus.x = p[0]; aaRpFocus.y = p[1]; aaRpFocus.z = p[2];
    // your headlights and underglow ride along with the replayed car
    const yw = rpYaw(p, 0), hs = Math.sin(yw), hc = Math.cos(yw), Lt = RP.saved.lights;
    headlight.intensity = game.darkness * 2.4; headlight.position.set(p[0] + hs * 2, p[1] + 1.4, p[2] + hc * 2); headlight.target.position.set(p[0] + hs * 30, p[1], p[2] + hc * 30); headlight.target.updateMatrixWorld();
    glowLight.intensity = C.live ? Lt[3] : 0; glowLight.position.set(p[0], p[1] + 0.3, p[2]);
    const o = RPF;
    for (const Tr of C.ot){
      const g = Tr.g; if (!g) continue;
      if (!rpTrackAt(Tr, T, o)){ g.visible = false; continue; }
      g.visible = true; g.position.set(o[0], o[1], o[2]); g.quaternion.set(o[3], o[4], o[5], o[6]);
      if (RP.lastT != null && Tr.lx != null){ const v = Math.hypot(o[0] - Tr.lx, o[2] - Tr.lz); Tr.spin += v / (g.userData.wheelR || WR); for (const w of g.userData.wheels || []) w.spin.rotation.x = Tr.spin; }
      Tr.lx = o[0]; Tr.lz = o[2];
    }
    // the crash sound when the replay reaches the crash
    for (const M of C.marks || []) if (M.kind === 'crash' && RP.lastT != null && RP.lastT < M.t && T >= M.t && typeof LG.HFX !== 'undefined') LG.HFX.sfx('crash_big', 0.7, 0.3, rpRate(T) < 0.6 ? 0.62 : 1);
    RP.lastT = T;
  }
  onHook('frame', realDt => {
    if (!RP.on){ rpTipTick(realDt); return; }
    if (game.state !== 'replay'){ rpStop(); return; }   // something else took over (it can't, but just in case)
    rpHideAll();
    const C = RP.clip;
    if (!RP.paused){
      RP.T += realDt * rpRate(RP.T);
      if (RP.T >= C.dur){ RP.T = C.dur; RP.endT += realDt; if (RP.endT > 1.4){ RP.T = 0; RP.endT = 0; RP.shot = null; RP.lastT = null; } }
    }
    rpPose(RP.T); rpCamera(realDt);
    RP.uiT -= realDt; if (RP.uiT <= 0){ RP.uiT = 0.1; rpUI(); }
    if (RP.msgT > 0 && (RP.msgT -= realDt) <= 0) $('aaRpMsg').textContent = '';
  });
  function rpUI(){
    if (!RP.on) return; const C = RP.clip;
    $('aaSeek').value = Math.round(RP.T / Math.max(0.01, C.dur) * 1000);
    $('aaTime').textContent = RP.T.toFixed(1) + ' / ' + C.dur.toFixed(1) + ' s';
    $('aaPlay').textContent = RP.paused ? '▶' : '❚❚'; $('aaPlay').setAttribute('aria-label', RP.paused ? 'Play' : 'Pause');
    $('aaSlow').setAttribute('aria-pressed', RP.slow); $('aaSlow').classList.toggle('primary', RP.slow);
    $('aaCam').textContent = 'Cam: ' + RP_CAMS[RP.cam];
    $('aaRpSlo').hidden = !(rpRate(RP.T) < 0.95 && !RP.paused);
  }
  // ---- the "Replay" tip after a big moment
  function rpTipTick(realDt){
    const el = $('aaRpTip'), T = RP.tip;
    const ok = T && game.state === 'play' && rpCan() && RP.gt - T.t < 8 && !game.QT.on && (T.shown || !BQ.cur || BQ.t < 0.4);   // waits for the message on screen to finish (group AG)
    if (ok && !T.shown){ T.shown = 1; el.textContent = isTouch ? '▶ Watch replay' : 'Replay · ' + rpKey(); el.dataset.lab = T.label; el.hidden = false; LG.agLayout(); }   // put it in a free spot straight away (group AG)
    el.hidden = !ok; if (!ok && T && RP.gt - T.t >= 8) RP.tip = null;
    if (RP.tbtn) RP.tbtn.classList.toggle('agHot', !!ok);   // phones: the REPLAY top button lights up instead (group AG)
    if (isTouch) RP.tbtn.hidden = !(game.state === 'play' && rpCan());
  }
  function rpGo(){ if (!rpCan()) return; let clip; try { clip = rpClipLive(); } catch (e){ console.warn('aa clip', e); return; } RP.tip = null; rpStart(clip, 'play'); }
  // ---- saving: trimmed to the moment, 20 samples a second for your car and 10 for the others, as 16-bit numbers
  const rpB64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x6000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x6000)); return btoa(s); };
  const rpUnB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
  const rpI = v => clamp(Math.round(v), -32767, 32767);
  function rpEncode(C){
    const key = C.key, a = key != null ? Math.max(0, key - 6) : Math.max(0, C.dur - 10), b = key != null ? Math.min(C.dur, key + 3.5) : C.dur;
    const n = Math.max(2, Math.floor((b - a) * 20) + 1), P = new Int16Array(n * RP_PN), p0 = rpPlayerAt(a, new Float64Array(RP_PN)), ox = Math.round(p0[0]), oy = Math.round(p0[1]), oz = Math.round(p0[2]), s = new Float64Array(RP_PN);
    for (let i = 0; i < n; i++){ rpPlayerAt(a + i * 0.05, s); const o = i * RP_PN;
      P[o] = rpI((s[0] - ox) * 50); P[o + 1] = rpI((s[1] - oy) * 50); P[o + 2] = rpI((s[2] - oz) * 50);
      for (let k = 3; k < 7; k++) P[o + k] = rpI(s[k] * 32767);
      P[o + 7] = rpI(s[7] * 10000); P[o + 8] = rpI(s[8] * 10000); P[o + 9] = rpI(s[9] * 1000); P[o + 10] = rpI(s[10] * 10000); P[o + 11] = rpI(s[11] * 100); P[o + 12] = s[12] | 0; }
    // the 8 cars seen most in the clip
    const tracks = C.ot.map(Tr => ({ Tr, n: Tr.t.filter(t => t >= a && t <= b).length })).filter(x => x.n > 4).sort((x, y) => y.n - x.n).slice(0, 8);
    const F = [], o = new Float64Array(7), E = new THREE.Euler(), Q = new THREE.Quaternion();
    tracks.forEach(({ Tr }, si) => { for (let gi = 0; a + gi * 0.1 <= b; gi++){ if (!rpTrackAt(Tr, a + gi * 0.1, o)) continue; E.setFromQuaternion(Q.set(o[3], o[4], o[5], o[6]), 'YXZ');
      F.push(gi, si, rpI((o[0] - ox) * 50), rpI((o[1] - oy) * 50), rpI((o[2] - oz) * 50), rpI(E.y * 10000), rpI(E.x * 10000), rpI(E.z * 10000)); } });
    return { v: 1, t: Date.now(), kind: C.kind, label: C.label, car: C.car.id, col: C.car.col, dur: +((n - 1) * 0.05).toFixed(2), key: key != null ? +(key - a).toFixed(2) : null, o: [ox, oy, oz], n,
      p: rpB64(P), s: tracks.map(({ Tr }) => [Tr.slot.spec.id, Tr.slot.col, Tr.slot.kind]), f: rpB64(Int16Array.from(F)),
      m: (C.marks || []).filter(M => M.t >= a && M.t <= b).map(M => [+(M.t - a).toFixed(2), M.kind]) };
  }
  function rpDecode(H){
    const P = rpUnB64(H.p), n = H.n, [ox, oy, oz] = H.o, pt = new Float32Array(n), pd = new Float32Array(n * RP_PN);
    for (let i = 0; i < n; i++){ const o = i * RP_PN; pt[i] = i * 0.05;
      pd[o] = P[o] / 50 + ox; pd[o + 1] = P[o + 1] / 50 + oy; pd[o + 2] = P[o + 2] / 50 + oz; for (let k = 3; k < 7; k++) pd[o + k] = P[o + k] / 32767;
      pd[o + 7] = P[o + 7] / 10000; pd[o + 8] = P[o + 8] / 10000; pd[o + 9] = P[o + 9] / 1000; pd[o + 10] = P[o + 10] / 10000; pd[o + 11] = P[o + 11] / 100; pd[o + 12] = P[o + 12]; }
    const F = rpUnB64(H.f), tr = H.s.map(([id, col, kind]) => ({ slot: { spec: rpSpecOf(id), col, kind }, t: [], d: [] })), E = new THREE.Euler(), Q = new THREE.Quaternion();
    for (let i = 0; i + 7 < F.length; i += 8){ const T = tr[F[i + 1]]; if (!T) continue; T.t.push(F[i] * 0.1); E.set(F[i + 6] / 10000, F[i + 5] / 10000, F[i + 7] / 10000, 'YXZ'); Q.setFromEuler(E);
      T.d.push(F[i + 2] / 50 + ox, F[i + 3] / 50 + oy, F[i + 4] / 50 + oz, Q.x, Q.y, Q.z, Q.w); }
    return { live: false, dur: pt[n - 1], pl: { t: pt, d: pd }, ot: tr.filter(T => T.t.length > 1).map(T => ({ slot: T.slot, t: Float32Array.from(T.t), d: Float32Array.from(T.d) })), key: H.key, label: H.label, kind: H.kind,
      marks: (H.m || []).map(([t, kind]) => ({ t, kind })), car: { id: H.car, col: H.col } };
  }
  function rpSave(){
    if (!RP.on || !RP.clip.live || RP.pend) return;
    let H; try { H = rpEncode(RP.clip); } catch (e){ console.warn('aa save', e); $('aaRpMsg').textContent = 'Could not save that one'; RP.msgT = 3; return; }
    RP.pend = H; RP.snap = true;   // the picture is taken right after the next frame is drawn
  }
  function rpSaved(th){
    const H = RP.pend; RP.pend = null; if (!H) return; H.th = th;
    if (!game.save.aaHl) game.save.aaHl = [];
    game.save.aaHl.unshift(H); let dropped = false; while (game.save.aaHl.length > 10){ game.save.aaHl.pop(); dropped = true; }
    try { persist(); } catch (e){ console.warn('aa persist', e); }
    ST.clips = (ST.clips || 0) + 1;
    $('aaSave').disabled = true; $('aaSave').textContent = 'Saved ✓';
    $('aaRpMsg').textContent = 'In Highlights (' + game.save.aaHl.length + ' / 10)' + (dropped ? ' · oldest one gone' : ''); RP.msgT = 3.5;
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 140); blip(1500, .06, 'triangle');
  }
  { const _r = post.render; post.render = function(sc, cam, thr){
      const r = _r.call(this, sc, cam, thr);
      if (RP.snap && sc === scene){ RP.snap = false; let th = null;
        try { const src = renderer.domElement, W = 192, Hh = 108, c = document.createElement('canvas'); c.width = W; c.height = Hh; const sw = src.width, sh = src.height, k = Math.min(sw / W, sh / Hh);
          c.getContext('2d').drawImage(src, (sw - W * k) / 2, (sh - Hh * k) / 2, W * k, Hh * k, 0, 0, W, Hh); th = c.toDataURL('image/jpeg', 0.62); } catch (e){}
        rpSaved(th); }
      return r; }; }
  // ---- Highlights (My stuff)
  const rpDate = t => { const d = new Date(t); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const RP_IC = { crash: '💥', stunt: '🤸', escape: '🚨', race: '🏁', nearmiss: '😮', takedown: '🚓', drive: '🎬' };
  function rpPanel(){
    const L = game.save.aaHl || [], g = $('aaHlGrid');
    g.innerHTML = L.length ? L.map((H, i) => { const spec = CARS.find(c => c.id === H.car);
      return `<figure class="aaHlT"><button class="aaHlImg" data-hw="${i}" aria-label="Watch ${H.label}">${H.th ? `<img src="${H.th}" alt="">` : '<i></i>'}<b>▶</b><span>${H.dur.toFixed(0)} s</span></button>
      <figcaption><b>${RP_IC[H.kind] || '🎬'} ${H.label}</b><small>${spec ? spec.name : 'Car'} · ${rpDate(H.t)}</small></figcaption>
      <div class="aaHlB"><button class="btn primary" data-hw="${i}">Watch</button><button class="btn" data-hd="${i}">Delete</button></div></figure>`; }).join('')
      : `<p class="aaHlNone">No highlights yet! Do something awesome (a big jump, a crash, a police escape), press ${rpKey()} for the replay, then <b>Save clip</b>.</p>`;
    $('aaHlN').textContent = L.length + ' / 10';
    $('menu').hidden = true; $('aaHl').hidden = false; RP.panelT = performance.now();
  }
  function rpPanelClose(){ $('aaHl').hidden = true; openMenu(); }
  $('aaHl').addEventListener('click', e => {
    const w = e.target.closest('[data-hw]'), d = e.target.closest('[data-hd]');
    if (w){ const H = (game.save.aaHl || [])[+w.dataset.hw]; if (!H) return; let C; try { C = rpDecode(H); } catch (err){ console.warn('aa clip', err); return; } $('aaHl').hidden = true; rpStart(C, 'menu'); return; }
    if (d){ if (d.dataset.sure){ game.save.aaHl.splice(+d.dataset.hd, 1); persist(); rpPanel(); } else { d.dataset.sure = 1; d.textContent = 'Sure?'; d.classList.add('primary'); } return; }
    if (e.target.id === 'aaHlClose') rpPanelClose();
  });
  // the tile in My stuff, next to Photos
  { const b = $('aaHlBtn'), tiles = document.querySelector('#menu .mStuff .mtiles'), ph = $('ePhotosBtn');
    if (b && tiles){ if (ph && ph.parentNode === tiles) ph.after(b); else tiles.appendChild(b); }
    if (b) b.onclick = () => rpPanel(); }
  // ---- buttons and keys
  $('aaRp').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !RP.on) return;
    if (b.id === 'aaPlay'){ if (RP.T >= RP.clip.dur - 0.01){ RP.T = 0; RP.lastT = null; RP.shot = null; } RP.paused = !RP.paused; }
    else if (b.id === 'aaSlow') RP.slow = !RP.slow;
    else if (b.id === 'aaCam'){ RP.cam = (RP.cam + 1) % RP_CAMS.length; RP.shot = null; }
    else if (b.id === 'aaSave') rpSave();
    else if (b.id === 'aaExit') rpStop();
    rpUI();
  });
  $('aaSeek').addEventListener('input', e => { if (!RP.on) return; RP.T = +e.target.value / 1000 * RP.clip.dur; RP.lastT = null; RP.shot = null; RP.endT = 0; });
  for (const ev of ['keydown', 'keyup']) $('aaSeek').addEventListener(ev, e => e.stopPropagation());
  $('aaRpTip').addEventListener('click', e => { e.preventDefault(); rpGo(); });
  RP.tbtn = document.createElement('button'); RP.tbtn.id = 'aaRpBtn'; RP.tbtn.textContent = 'REPLAY'; RP.tbtn.hidden = true; $('tbar').appendChild(RP.tbtn);
  RP.tbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rpGo(); });
  addEventListener('keydown', e => {
    if (game.rebinding || (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range')) return;
    if (!$('aaHl').hidden){ if (e.code === 'Escape' && performance.now() - (RP.panelT || 0) > 200){ e.preventDefault(); e.stopImmediatePropagation(); rpPanelClose(); } return; }
    if (RP.on){
      const c = keyCode(e.code);
      if (!e.repeat){
        if (e.code === 'Escape' || c === 'KeyL') rpStop();
        else if (e.code === 'Space' || e.code === 'KeyP'){ RP.paused = !RP.paused; }
        else if (c === 'KeyC') { RP.cam = (RP.cam + 1) % RP_CAMS.length; RP.shot = null; }
        else if (e.code === 'KeyS' || c === 'KeyS') RP.slow = !RP.slow;
        else if (e.code === 'Enter') rpSave();
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight'){ RP.T = clamp(RP.T + (e.code === 'ArrowLeft' ? -1 : 1), 0, RP.clip.dur); RP.lastT = null; RP.shot = null; }
      rpUI(); e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (keyCode(e.code) === 'KeyL' && !e.repeat && game.state === 'play' && rpCan()){ e.preventDefault(); e.stopImmediatePropagation(); rpGo(); }
  }, true);
  /* ===== /AA ===== */
}
