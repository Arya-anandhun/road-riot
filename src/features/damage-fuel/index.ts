// @ts-nocheck — converted from src/legacy/380-M-damage-mechanics-fuel.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, AREAS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_BOXES, GROUND_FNS, MAP_DRAWERS, MARK_FINDERS, SURF_FNS, api, clamp, define, fmtR, game, gameEvent, keys, onHook, raw, store, wrap } from '@core';

/** boots exactly where src/legacy/380-M-damage-mechanics-fuel.js used to run (src/modules/index.ts) */
export const slot = '380-M-damage-mechanics-fuel';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly MFX: any;
    readonly mfxEV: any;
    readonly mfxBrokenLampMat: any;
    mfxCarMods: any;
    mfxFuelActive: any;
    mfxCap: any;
    mfxRate: any;
    mfxFuel: any;
    mfxSetFuel: any;
    mfxSiteNear: any;
  }
}

export function init(): void {
  const { scene, ROADS, raisedAt, groundAt, trimMat, cleanLook, makePerson, SURF, surfaceAt, collideBox, persist,
    focus, GIVERS, garageSpot, hash3, isTouch, blip, banner, addCash, mm, inBuilding, onLand, setWaypoint,
    emitSparks, crackTex, crackedGlassMat, emitShards, dentCar, repairCar, PAINT_SHOPS, HIDE_SPOTS, keyCode, keyName } = L;
  define({ mfxRestore: mfxRestoreBase, mfxCarMods: mfxCarModsBase, mfxFuelActive: mfxFuelActiveBase });   // wrappable: wrap('mfxRestore', next => …)
  provide({ get MFX(){ return MFX; }, get mfxEV(){ return mfxEV; },
    get mfxBrokenLampMat(){ return mfxBrokenLampMat; }, mfxCarMods, mfxFuelActive, mfxCap, mfxRate, mfxFuel,
    mfxSetFuel, mfxSiteNear });
  // ---
  /*@@JS_M@@*/
  /* ================= car damage you can see (and pay to fix), mechanics, petrol bunks and fuel (group M) =================
     Damage: every hit on your car is remembered by where it landed (front, back, each side). Lamps crack, a bumper comes loose
     and hangs, a door flaps open, the bonnet pops, the paint gets scratched and dirty, and a badly hurt car is slower and
     smokes. It stays (saved per owned car in save.dmg) until a mechanic fixes it; R no longer repairs in Free Roam.
     Fuel is optional (menu switch, off by default): a gauge by the speedometer, petrol bunks to fill up, a fuel can by phone. */
  const MFX = { sites: [], fuelOn: store.get('roadRiot.fuel') !== '0',   /* group AI: on unless the player switched it off */ busy: null, lastP: null, dirty: 0, saveT: 0, lowWarn: false, outWarn: false, pushT: 0, canT: 0, hudT: 0, visT: 0, panel: null, openT: 0 };
  const MFX_NAMES = ['Murugan Motor Works', 'Selvam Car Clinic', 'Lakshmi Auto Garage', 'Anbu Dent & Paint', 'Raja Tyres & Repairs', 'Kumar Spanner Point', 'Velu Motors', 'Thambi Car Care', 'Ganesh Garage'];
  const MFX_PRICE = { petrol: 10, power: 6 };   // rupees per litre / per kWh (kid-sized prices)
  const mfxEV = s => !!(s && (s.ev || (typeof L.carType === 'function' && L.carType(s) === 'ev')));

  // ---------- damage: loose parts on your own car ----------
  const mfxBrokenLampMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, map: crackTex, metalness: 0.3, roughness: 0.4, envMap: game.envMap });
  const mfxRay = new THREE.Raycaster(), mfxV = new THREE.Vector3(), mfxD = new THREE.Vector3(), mfxZ = new THREE.Vector3(0, 0, 1);
  const MFX_GLSL = `float mfxH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mfxN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mfxH(i), mfxH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(mfxH(i + vec3(0.0, 1.0, 0.0)), mfxH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(mfxH(i + vec3(0.0, 0.0, 1.0)), mfxH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(mfxH(i + vec3(0.0, 1.0, 1.0)), mfxH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
`;
  // scratches and dirt drawn over the paint: a see-through copy of the body (same geometry, so it follows the dents),
  // darker all over as damage grows, with bare-metal scratches and grime around each impact
  function mfxGrimeMat(){
    const u = { uDmg: { value: 0 }, uHits: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0)) } };
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vMP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMP = position;');
      sh.fragmentShader = 'varying vec3 vMP;\nuniform float uDmg;\nuniform vec4 uHits[8];\n' + MFX_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float nr = 0.0;
      for (int i = 0; i < 8; i++){ vec4 h = uHits[i]; nr = max(nr, h.w * (1.0 - smoothstep(0.2, 1.6, length(vMP - h.xyz)))); }
      float n1 = mfxN(vMP * 4.0), n2 = mfxN(vMP * 15.0 + 3.1);
      float dirt = smoothstep(0.42, 0.9, n1 * 0.6 + n2 * 0.4 + nr * 0.3) * clamp(uDmg * 0.55 + nr * 0.75, 0.0, 1.0);
      float sc = smoothstep(0.8, 0.94, mfxN(vec3(vMP.x * 26.0, vMP.y * 40.0, vMP.z * 1.4 + vMP.x * 3.0))) * smoothstep(0.15, 0.6, nr);
      diffuseColor.rgb = mix(vec3(0.16, 0.12, 0.09), vec3(0.56, 0.57, 0.6), clamp(sc * 1.6, 0.0, 1.0));
      diffuseColor.a = clamp(max(dirt * 0.62, sc * 0.85), 0.0, 0.85);`);
    };
    m.userData.u = u; return m;
  }
  // the shaders of the damage parts are built at the start (src/systems/start), not on your first crash
  { const g = new THREE.BoxGeometry(0.1, 0.1, 0.1), grime = mfxGrimeMat();
    for (const rs of [false, true]) for (const mat of [grime, mfxBrokenLampMat, crackedGlassMat]){ const m = new THREE.Mesh(g, mat); m.receiveShadow = rs; L.warmShader(m); } }
  function mfxDims(c){ const ud = c.mesh && c.mesh.userData, d = ud && ud.dims; if (!d || !ud.body || !ud.bodyG || !c.spec || !c.spec.size) return null; const bb = (c.spec.lift || 0.42) - 0.22; return { w: d.w, t: d.t, bb, H: d.t - bb, L: c.spec.size[2] / 2, zf: d.zf, cz: d.cz, cl: d.cl }; }
  function mfxHitBody(probe, ox, oy, oz, dx, dy, dz){
    mfxRay.set(mfxV.set(ox, oy, oz), mfxD.set(dx, dy, dz)); mfxRay.far = 8;
    const h = mfxRay.intersectObject(probe)[0]; if (!h) return null;
    const n = h.face.normal.clone(); if (n.dot(mfxD) > 0) n.negate(); return { p: h.point.clone(), n };
  }
  // build the loose parts once per car (hidden until they break), from the undented body
  function mfxParts(c){
    const ud = c.mesh.userData; if (ud.mx !== undefined) return ud.mx;
    const D = mfxDims(c); if (!D){ ud.mx = null; return null; }
    let g = ud.body.geometry; if (ud.dentBase){ g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ud.dentBase, 3)); }
    const probe = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); probe.updateMatrixWorld(true);
    // loose panels get their own copy of the paint, a little duller (it's kept in step with the car's colour)
    const G = ud.bodyG, M = ud.bodyMat.clone(), X = { lamps: [], bump: [], doors: [], bonnet: null, overlay: null, pm: M, src: ud.bodyMat };
    // cracked lamp covers: 0/1 front (-x/+x), 2/3 back
    const ZL = ud.zLamps, lampGeo = ZL ? null : new THREE.BoxGeometry(0.44, 0.15, 0.05), low = c.spec.size[1] <= 0.55, zlGeo = ZL ? [new THREE.BoxGeometry(ZL.hw * 0.85, ZL.hh * 1.1, 0.05), new THREE.BoxGeometry(ZL.tw * 0.85, ZL.th * 1.1, 0.05)] : null;
    for (const sz of [1, -1]) for (const sx of [-1, 1]){
      const h = ZL ? (sz > 0 ? mfxHitBody(probe, sx * ZL.hx, ZL.hy, D.L + 2, 0, 0, -1) : mfxHitBody(probe, sx * ZL.tx, ZL.ty, -D.L - 2, 0, 0, 1)) : sz > 0 ? (low ? mfxHitBody(probe, sx * (D.w / 2 - 0.42), D.t + 2, D.L - 0.3, 0, -1, 0) : mfxHitBody(probe, sx * (D.w / 2 - 0.42), D.bb + D.H * 0.6, D.L + 2, 0, 0, -1))
        : mfxHitBody(probe, sx * (D.w / 2 - 0.3) * 0.92, D.t - 0.17, -D.L - 2, 0, 0, 1);
      let m = null;
      if (h){ m = new THREE.Mesh(zlGeo ? zlGeo[sz > 0 ? 0 : 1] : lampGeo, mfxBrokenLampMat); m.position.copy(h.p).addScaledVector(h.n, zlGeo ? 0.012 : 0.035); m.quaternion.setFromUnitVectors(mfxZ, h.n); m.visible = false; m.castShadow = false; G.add(m); }
      X.lamps[(sz > 0 ? 0 : 2) + (sx > 0 ? 1 : 0)] = m;
    }
    // bumpers that come loose at one end and hang
    for (const sz of [1, -1]){
      const h = mfxHitBody(probe, 0, D.bb + 0.16, sz * (D.L + 2), 0, 0, -sz); if (!h){ X.bump.push(null); continue; }
      const hw = D.w * 0.44, piv = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.2, 0.1), M);
      piv.position.set(0, h.p.y, h.p.z + sz * 0.06); piv.add(m); m.castShadow = true; piv.visible = false; G.add(piv);
      X.bump.push({ piv, m, hw, sz, a: 0, v: 0 });
    }
    // front doors that spring open and flap
    const z1 = D.zf + 0.5, zr = D.cz - D.cl / 2, z0 = Math.max(z1 - 1.3, c.spec.size[2] > 4.3 && !c.spec.gtWing && !c.spec.hyper ? D.cz : zr - 0.15), len = z1 - z0, y0 = D.bb + 0.2, y1 = D.t - 0.06;
    for (const sx of [-1, 1]){
      const h = len > 0.5 && mfxHitBody(probe, sx * (D.w / 2 + 2), (y0 + y1) / 2, (z0 + z1) / 2, -sx, 0, 0);
      if (!h){ X.doors.push(null); continue; }
      const piv = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.05, y1 - y0, len), M);
      piv.position.set(h.p.x + sx * 0.012, (y0 + y1) / 2, z1); m.position.set(-sx * 0.025, 0, -len / 2); piv.add(m); m.castShadow = true;
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.02, (y1 - y0) * 0.85, len * 0.9), trimMat); inner.position.set(-sx * 0.06, 0, -len / 2); piv.add(inner);
      piv.visible = false; G.add(piv); X.doors.push({ piv, sx, a: 0, v: 0 });
    }
    // the bonnet, popped up at the front after a big front hit
    const bz0 = D.zf + 0.62, bz1 = D.L - 0.35, blen = bz1 - bz0;
    const hb = blen > 0.4 && mfxHitBody(probe, 0, D.t + 2, bz0 + 0.05, 0, -1, 0), hf = blen > 0.4 && mfxHitBody(probe, 0, D.t + 2, bz1 - 0.05, 0, -1, 0);
    if (hb && hf){ const piv = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(D.w * 0.68, 0.035, blen), M); piv.position.set(0, hb.p.y + 0.025, bz0); m.position.z = blen / 2; piv.add(m); piv.visible = false; G.add(piv); X.bonnet = { piv, base: Math.atan2(hb.p.y - hf.p.y, blen), a: 0, v: 0 }; }
    X.overlay = new THREE.Mesh(ud.body.geometry, mfxGrimeMat()); X.overlay.renderOrder = 2; X.overlay.visible = false; X.overlay.castShadow = false; ud.body.add(X.overlay);
    if (ud.roof && ud.roof.geometry){ X.roofO = new THREE.Mesh(ud.roof.geometry, X.overlay.material); X.roofO.renderOrder = 2; X.roofO.visible = false; X.roofO.castShadow = false; ud.roof.add(X.roofO); }
    probe.material.dispose(); if (g !== ud.body.geometry) g.dispose();
    ud.mx = X; return X;
  }
  // where on the body a hit landed (same rule as dentCar), for the scratches
  function mfxHitPos(c, h, v4){
    const geo = c.mesh.userData.body.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox;
    const ln = Math.hypot(h[0], h[1]) || 1, nx = h[0] / ln, nz = h[1] / ln, hw = (bb.max.x - bb.min.x) / 2, hl = (bb.max.z - bb.min.z) / 2;
    const k = 1 / Math.max(Math.abs(nx) / hw, Math.abs(nz) / hl, 1e-3); v4.set(nx * k, bb.min.y + (bb.max.y - bb.min.y) * 0.6, nz * k, clamp(0.35 + h[2] * 3, 0, 1));
  }
  // show the parts that match the damage on each side: zones 0/1 front -x/+x, 2/3 back, 4/5 the sides
  function mfxShow(c, quiet){
    const X = c.mesh && c.mesh.userData.mx; if (!X) return;
    const d = c.dmg || 0, Z = c.mD ? c.mD.z : [0, 0, 0, 0, 0, 0], F = Z[0] + Z[1], R = Z[2] + Z[3];
    if (X.overlay){
      X.overlay.visible = d > 0.02; if (X.roofO) X.roofO.visible = X.overlay.visible; const u = X.overlay.material.userData.u; u.uDmg.value = d;
      const src = c.mesh.userData.bodyMat || X.src; if (src && src.color) X.pm.color.copy(src.color).multiplyScalar(0.8);
      const H = c.mD ? c.mD.hits.slice().sort((a, b) => b[2] - a[2]).slice(0, 8) : [];
      for (let i = 0; i < 8; i++){ if (H[i]) mfxHitPos(c, H[i], u.uHits.value[i]); else u.uHits.value[i].set(0, -99, 0, 0); }
    }
    let broken = 0;
    X.lamps.forEach((m, i) => { if (!m) return; const on = Z[i] > 0.16 || (i < 2 ? F : R) > 0.5;
      if (on && !m.visible && !quiet){ m.getWorldPosition(mfxV); emitShards(mfxV.x, mfxV.y, mfxV.z, 10, c.vx || 0, c.vz || 0); blip(2600 + Math.random() * 800, .05, 'square'); }
      m.visible = on; if (on && i < 2) broken++; });
    c.lampK = 1 - broken * 0.42;
    X.bump.forEach((B, i) => { if (!B) return; const zs = i ? [Z[2], Z[3]] : [Z[0], Z[1]], on = zs[0] + zs[1] > 0.34;
      if (on && !B.piv.visible){ const s = zs[0] > zs[1] ? 1 : -1; B.side = s; B.piv.position.x = s * B.hw; B.m.position.x = -s * B.hw; B.a = 0; B.v = 2; if (!quiet) blip(120, .2, 'square'); }
      B.piv.visible = on; });
    X.doors.forEach((Dr, i) => { if (!Dr) return; const on = Z[4 + i] > 0.28; if (on && !Dr.piv.visible){ Dr.a = 0.1; Dr.v = 3; if (!quiet) blip(170, .15, 'square'); } Dr.piv.visible = on; });
    if (X.bonnet){ const on = F > 0.55; if (on && !X.bonnet.piv.visible){ X.bonnet.a = 0; X.bonnet.v = -2; } X.bonnet.piv.visible = on; }
  }
  // loose parts swing with the car: the hanging bumper sways, the open door flaps when you turn or brake
  const mfxLast = { vx: 0, vz: 0 };
  function mfxAnimParts(c, dt){
    const X = c.mesh && c.mesh.userData.mx; if (!X || dt <= 0) return;
    const sh = Math.sin(c.h), ch = Math.cos(c.h), ax = (c.vx - mfxLast.vx) / dt, az = (c.vz - mfxLast.vz) / dt; mfxLast.vx = c.vx; mfxLast.vz = c.vz;
    const aF = clamp(ax * sh + az * ch, -30, 30), aS = clamp(ax * ch - az * sh, -30, 30), sp = Math.hypot(c.vx, c.vz), bump = (Math.random() - 0.5) * Math.min(1, sp / 20) * 40;
    const spring = (P, rest, push, k, damp, lo, hi) => { P.v += (-(P.a - rest) * k + push) * dt; P.v *= Math.exp(-damp * dt); P.a = clamp(P.a + P.v * dt, lo, hi); };
    for (const B of X.bump) if (B && B.piv.visible){ spring(B, 0.32, bump * 0.4 + aF * 0.05 * B.sz, 40, 3, 0.05, 0.62); B.piv.rotation.z = B.side * B.a; B.piv.rotation.x = -B.sz * Math.min(0.25, sp * 0.004); }
    for (const Dr of X.doors) if (Dr && Dr.piv.visible){ spring(Dr, 0.22 + Math.min(0.25, sp * 0.004), (Dr.sx * aS * 0.12) - aF * 0.05 + bump * 0.3, 18, 1.6, 0.02, 1.05); Dr.piv.rotation.y = -Dr.sx * Dr.a; }
    if (X.bonnet && X.bonnet.piv.visible){ const B = X.bonnet; spring(B, 0.2, bump * 0.3 - aF * 0.04, 50, 4, 0.05, 0.45); B.piv.rotation.x = B.base - B.a; }
  }
  function mfxZoneAdd(Z, lx, lz, a){
    const ln = Math.hypot(lx, lz) || 1, x = lx / ln, z = lz / ln;
    if (Math.abs(z) > 0.5){ const b = z > 0 ? 0 : 2; if (Math.abs(x) < 0.3){ Z[b] += a * 0.6; Z[b + 1] += a * 0.6; } else Z[b + (x > 0 ? 1 : 0)] += a; }
    else Z[x > 0 ? 5 : 4] += a;
  }
  function mfxSaveDmg(c){
    if (!c || !c.owned || !c.spec || game.mode !== 'free' || c !== game.player) return;
    const id = c.spec.id; if (!game.save.dmg) game.save.dmg = {};
    if (!(c.dmg > 0.005) || !c.mD) delete game.save.dmg[id];
    else game.save.dmg[id] = { d: +c.dmg.toFixed(3), z: c.mD.z.map(v => +v.toFixed(3)), h: c.mD.hits.map(h => h.map(v => +v.toFixed(3))) };
    MFX.dirty = Math.max(MFX.dirty, 2);
  }
  function mfxOnHit(c, a, wx, wz){
    const sh = Math.sin(c.h), ch = Math.cos(c.h), lx = wx * ch - wz * sh, lz = wx * sh + wz * ch, ln = Math.hypot(lx, lz) || 1;
    const D = c.mD || (c.mD = { z: [0, 0, 0, 0, 0, 0], hits: [] });
    mfxZoneAdd(D.z, lx, lz, a);
    // remember the dent so it can be put back next time you drive this car (very close hits share one entry)
    let best = null, bd = 0.97;
    for (const h of D.hits){ const dd = (h[0] * lx + h[1] * lz) / ((Math.hypot(h[0], h[1]) || 1) * ln); if (dd > bd || (D.hits.length >= 32 && (!best || dd > bd))){ bd = dd; best = h; } }
    if (best) best[2] = Math.min(0.6, best[2] + a); else D.hits.push([lx / ln, lz / ln, a]);
    mfxParts(c); mfxShow(c); mfxSaveDmg(c);
    if (c === game.player && game.mode === 'free') gameEvent('crash', { amt: a, dmg: c.dmg });
  }
  // put a saved car's dents and broken bits back
  function mfxRestore(...a){ return api.mfxRestore.apply(this, a); }   // wrappable: wrap('mfxRestore', next => …)
  function mfxRestoreBase(c){
    const S = game.save.dmg && game.save.dmg[c.spec.id]; if (!S || !(S.d > 0)) return;
    mfxParts(c);
    const ud = c.mesh.userData, sh = Math.sin(c.h), ch = Math.cos(c.h); let run = 0;
    if (ud.body) for (const h of S.h || []){ const wx = ch * h[0] + sh * h[1], wz = -sh * h[0] + ch * h[1]; run = Math.min(1, run + h[2]); c.dmg = run; dentCar(c, wx, wz, Math.min(0.5, h[2])); }
    c.dmg = Math.min(1, S.d); c.mD = { z: (S.z || [0, 0, 0, 0, 0, 0]).slice(0, 6), hits: (S.h || []).map(h => h.slice(0, 3)) };
    if (c.dmg > 0.3 && ud.cabin && !ud.cracked){ ud.cracked = true; ud.cabin.material = crackedGlassMat; }
    mfxShow(c, true);
  }
  wrap('damageCar', _dc => function(c, amt, wx, wz){
      const was = (c && c.dmg) || 0; _dc(c, amt, wx, wz);
      if (c && c === game.player && c.mesh && (c.dmg || 0) > was) mfxOnHit(c, c.dmg - was, wx, wz);
    });
  wrap('repairCar', _rc => function(c){
      _rc(c); if (!c) return; const had = !!c.mD; c.mD = null; c.lampK = 1; if (c.mesh && c.mesh.userData.mx) mfxShow(c, true);
      if (c === game.player && c.owned && (had || (game.save.dmg && game.save.dmg[c.spec.id]))){ if (game.save.dmg) delete game.save.dmg[c.spec.id]; MFX.dirty = 0; persist(); }
    });
  // don't lose a dent or the last drop of petrol when the tab closes
  for (const ev of ['pagehide', 'visibilitychange']) addEventListener(ev, () => { if (ev !== 'pagehide' && !document.hidden) return; if (MFX.busy && typeof mfxFinish === 'function') mfxFinish(false); if (MFX.dirty){ MFX.dirty = 0; persist(); } });
  const mfxRepairPrice = c => { const d = c.dmg || 0, p = Math.min(2e6, (c.spec && c.spec.price) || 0); return Math.max(40, Math.round((40 + Math.pow(d, 1.2) * (520 + p * 0.025)) / 10) * 10); };
  // damage slows a badly hurt car a little; an empty tank stops it; the car stands still at the mechanic or the pump
  function mfxCarMods(...a){ return api.mfxCarMods.apply(this, a); }   // wrappable: wrap('mfxCarMods', next => …)
  function mfxCarModsBase(P, dt){
    const d = game.player.dmg || 0;
    if (d > 0.35){ const k = (d - 0.35) / 0.65; P.max *= 1 - k * 0.22; P.accel *= 1 - k * 0.25; P.grip *= 1 - k * 0.12; P.turn *= 1 - k * 0.06; }
    if (MFX.busy){ P.accel = 0.01; P.max = 0.5; game.player.vx *= 0.5; game.player.vz *= 0.5; }
    else if (mfxFuelActive() && mfxFuel(game.player) <= 0 && MFX.pushT <= 0){ P.accel *= 0.02; P.roll = (P.roll || 0) + 0.9; }   // group AI: the engine dies and the car coasts to a stop
  }

  // ---------- fuel ----------
  function mfxFuelActive(...a){ return api.mfxFuelActive.apply(this, a); }   // wrappable: wrap('mfxFuelActive', next => …)
  function mfxFuelActiveBase(){ return MFX.fuelOn && game.mode === 'free' && !!game.player && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && !!game.player.spec && !!game.player.spec.size; }
  function mfxCap(s){ if (mfxEV(s)) return Math.round(40 + clamp((s.max - 50) * 0.8, 0, 40)); if (s.bike) return 12; if (s.auto) return 10; return Math.round(30 + clamp((s.max - 50) * 0.8, 0, 40) + (s.mass ? 15 : 0)); }
  // litres (or kWh) per km, game-sized: a full tank lasts about 15 to 25 km; big fast engines drink more
  function mfxRate(s){ return (0.05 + Math.max(0, s.max - 45) * 0.0022 + Math.max(0, s.accel - 15) * 0.002 + (s.mass ? 0.03 : 0)) * 20 * (s.bike ? 0.4 : s.auto ? 0.45 : 1) * (mfxEV(s) ? 0.8 : 1); }
  function mfxFuel(c){
    if (!c || !c.spec) return 1;
    if (c.owned){ const F = game.save.fuel || (game.save.fuel = {}); if (F[c.spec.id] == null) F[c.spec.id] = 1; return F[c.spec.id]; }
    if (c.mFuel == null) c.mFuel = 0.35 + Math.random() * 0.55; return c.mFuel;
  }
  function mfxSetFuel(c, v){ v = clamp(v, 0, 1); if (c.owned){ (game.save.fuel || (game.save.fuel = {}))[c.spec.id] = v; MFX.dirty = Math.max(MFX.dirty, 1); } else c.mFuel = v; }
  function mfxFuelWord(c){ return mfxEV(c && c.spec) ? 'charge' : 'petrol'; }

  // ---------- the shops: sign atlas and merged geometry ----------
  const MFX_REG = { brand: [0, 0, 1024, 80], py0: [0, 880, 144, 1024], py1: [144, 880, 288, 1024], white: [306, 900, 350, 944], disp: [370, 880, 514, 1024], ev: [530, 880, 674, 1024] };
  MFX_NAMES.forEach((n, i) => { MFX_REG['n' + i] = [0, 80 + i * 88, 1024, 168 + i * 88]; });
  const mfxAtlas = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    const font = (px, w) => `${w || 700} ${px}px Teko, "Arial Narrow", sans-serif`;
    const drop = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r * 1.5); g.bezierCurveTo(x + r * 0.4, y - r * 0.6, x + r, y - r * 0.1, x + r, y + r * 0.35); g.arc(x, y + r * 0.35, r, 0, Math.PI); g.bezierCurveTo(x - r, y - r * 0.1, x - r * 0.4, y - r * 0.6, x, y - r * 1.5); g.fill(); };
    const spanner = (x, y, s, col, bg) => { g.save(); g.translate(x, y); g.rotate(-0.75); g.fillStyle = col; g.fillRect(-s * 0.13, -s * 0.2, s * 0.26, s * 1.05); g.beginPath(); g.arc(0, -s * 0.38, s * 0.36, 0, Math.PI * 2); g.fill(); g.fillStyle = bg; g.fillRect(-s * 0.12, -s * 0.85, s * 0.24, s * 0.42); g.beginPath(); g.arc(0, s * 0.85, s * 0.08, 0, Math.PI * 2); g.fill(); g.restore(); };
    const bolt = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + s * 0.15, y - s); g.lineTo(x - s * 0.45, y + s * 0.1); g.lineTo(x - s * 0.02, y + s * 0.1); g.lineTo(x - s * 0.18, y + s); g.lineTo(x + s * 0.45, y - s * 0.15); g.lineTo(x + s * 0.03, y - s * 0.15); g.closePath(); g.fill(); };
    const draw = () => {
      g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
      // the bunk brand strip: green with a yellow drop and stripe
      g.fillStyle = '#0f7a52'; g.fillRect(0, 0, 1024, 80); g.fillStyle = '#ffd23a'; g.fillRect(0, 68, 1024, 12);
      drop(70, 34, 19, '#ffd23a'); drop(954, 34, 19, '#ffd23a'); g.fillStyle = '#ffffff'; g.font = font(70); g.fillText('CHENNAI FUELS', 512, 38);
      // mechanic boards: yellow, dark red name, a spanner at each end
      MFX_NAMES.forEach((n, i) => { const y = 80 + i * 88; g.fillStyle = '#ffc21a'; g.fillRect(0, y, 1024, 88); g.fillStyle = '#1a1a22'; g.fillRect(0, y + 80, 1024, 8); g.fillRect(0, y, 1024, 5);
        g.fillStyle = '#a8102a'; g.font = font(n.length > 18 ? 62 : 70); g.fillText(n.toUpperCase(), 512, y + 47); spanner(64, y + 42, 42, '#1a1a22', '#ffc21a'); spanner(960, y + 42, 42, '#1a1a22', '#ffc21a'); });
      // tall roadside signs, the white light panel, the pump display and the charge sign
      g.fillStyle = '#0f7a52'; g.fillRect(0, 880, 144, 144); drop(72, 924, 24, '#ffd23a'); g.fillStyle = '#fff'; g.font = font(32); g.fillText('CHENNAI', 72, 974); g.fillText('FUELS', 72, 1001); g.fillStyle = '#ffd23a'; g.fillRect(0, 1015, 144, 9);
      g.fillStyle = '#ffc21a'; g.fillRect(144, 880, 144, 144); spanner(216, 934, 54, '#1a1a22', '#ffc21a'); g.fillStyle = '#a8102a'; g.font = font(36); g.fillText('REPAIRS', 216, 1004);
      g.fillStyle = '#ffffff'; g.fillRect(300, 894, 56, 56);
      g.fillStyle = '#14181c'; g.fillRect(370, 880, 144, 144); g.fillStyle = '#7ef29a'; g.font = font(44); g.fillText('₹ ' + MFX_PRICE.petrol + '.00', 442, 924); g.font = font(26); g.fillText('PER LITRE', 442, 966); g.fillStyle = '#ffd23a'; g.fillText('PETROL', 442, 998);
      g.fillStyle = '#1f6bff'; g.fillRect(530, 880, 144, 144); bolt(602, 932, 34, '#ffd23a'); g.fillStyle = '#fff'; g.font = font(34); g.fillText('CHARGE', 602, 1002);
    };
    draw(); const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); t.needsUpdate = true; });
    return t;
  })();
  const mfxSolidMat = new THREE.MeshLambertMaterial({ vertexColors: true }), mfxSignMat = new THREE.MeshBasicMaterial({ map: mfxAtlas, side: THREE.DoubleSide });
  // parts are given in the shop's own frame (+x away from the road, z along it) and welded into one mesh per material
  function mfxKit(){
    const solid = [], sign = [], boxes = [], M4 = new THREE.Matrix4(), E = new THREE.Euler(), C = new THREE.Color();
    const put = (list, g, col, x, y, z, ry, rx, rz) => { g = g.index ? g.toNonIndexed() : g; M4.makeRotationFromEuler(E.set(rx || 0, ry || 0, rz || 0)); M4.setPosition(x, y, z); g.applyMatrix4(M4);
      if (col != null){ C.setHex(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++){ a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      list.push(g); return g; };
    return {
      boxes,
      box(w, h, d, col, x, y, z, o){ o = o || {}; put(solid, new THREE.BoxGeometry(w, h, d), col, x, y, z, o.ry, o.rx, o.rz); if (o.hit) boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h / 2 }); },
      cyl(r, h, col, x, y, z, n){ put(solid, new THREE.CylinderGeometry(r, r, h, n || 12), col, x, y, z); },
      tyres(x, z, k){ for (let i = 0; i < k; i++) put(solid, new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14), 0x18181b, x, 0.13 + i * 0.25, z); put(solid, new THREE.CylinderGeometry(0.2, 0.2, 0.25 * k, 10), 0x3a3a3e, x, 0.13 * k, z); },
      sign(w, h, reg, x, y, z, ry, rx){ const g = new THREE.PlaneGeometry(w, h), R = MFX_REG[reg], uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (R[0] + uv.getX(i) * (R[2] - R[0])) / 1024, 1 - (R[3] - uv.getY(i) * (R[3] - R[1])) / 1024);
        put(sign, g, null, x, y, z, ry, rx); },
      // move the parts into the world; they are welded into meshes later (all the city shops share one pair of meshes)
      build(S){ const M = new THREE.Matrix4().makeRotationY(S.th); M.setPosition(S.ox, S.gy, S.oz); for (const g of solid) g.applyMatrix4(M); for (const g of sign) g.applyMatrix4(M); return { solid, sign }; },
    };
  }
  function mfxMesh(list, col){
    let n = 0; for (const g of list) n += g.attributes.position.count; if (!n) return null;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ex = new Float32Array(n * (col ? 3 : 2)); let o = 0;
    for (const g of list){ const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); ex.set((col ? g.attributes.color : g.attributes.uv).array, o * (col ? 3 : 2)); o += k; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute(col ? 'color' : 'uv', new THREE.BufferAttribute(ex, col ? 3 : 2)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, col ? mfxSolidMat : mfxSignMat); mesh.castShadow = col; mesh.receiveShadow = col; mesh.matrixAutoUpdate = false; scene.add(mesh); return mesh;
  }
  const mfxMeshes = list => [mfxMesh(list.flatMap(S => S.geos.solid), true), mfxMesh(list.flatMap(S => S.geos.sign), false)].filter(Boolean);
  const MFX_GREEN = 0x0f7a52, MFX_YEL = 0xffc21a, MFX_WHITE = 0xeeeee8;
  // lay out one shop. kerb = on a city pavement in front of a building (the road lane is the forecourt); lot = its own yard beside the road
  function mfxLayout(S){
    const K = mfxKit(), i = S.ni;
    const stopBox = x => { for (const s of [-1, 1]){ K.box(0.15, 0.02, 6, 0xffd23a, x + s * 1.45, 0.035, 0); K.box(3.05, 0.02, 0.15, 0xffd23a, x, 0.035, s * 3); } };
    if (S.kind === 'fuel' && S.lay === 'kerb'){
      K.box(7.9, 0.8, 14.1, MFX_GREEN, -1.55, 5.45, 0); K.box(7.8, 0.2, 14, MFX_WHITE, -1.55, 5.95, 0);
      K.sign(12.4, 0.62, 'brand', -5.52, 5.45, 0, -Math.PI / 2); K.sign(6.6, 0.55, 'brand', -1.55, 5.45, 7.07, 0); K.sign(6.6, 0.55, 'brand', -1.55, 5.45, -7.07, Math.PI);
      K.sign(7.5, 13.6, 'white', -1.55, 5.04, 0, 0, Math.PI / 2);
      for (const z of [-5, 5]) K.box(0.45, 5.05, 0.45, MFX_WHITE, 1.2, 2.52, z, { hit: 1 });
      for (const z of [-2.2, 2.2]){ K.box(0.6, 1.6, 0.85, MFX_WHITE, 1.2, 0.8, z, { hit: 1 }); K.box(0.64, 0.3, 0.88, MFX_GREEN, 1.2, 1.75, z); K.sign(0.5, 0.5, mfxEVSite(S) ? 'ev' : 'disp', 0.89, 1.15, z, -Math.PI / 2); K.box(0.07, 0.95, 0.07, 0x111114, 0.86, 0.75, z + 0.32); }
      K.box(0.5, 3.2, 5, 0xe6dccb, 2.55, 1.6, 0, { hit: 1 }); K.box(0.9, 0.4, 5.4, MFX_GREEN, 2.35, 3.3, 0); K.box(0.05, 1.3, 3.2, 0x22303c, 2.29, 1.7, 0); K.sign(4.2, 0.36, 'brand', 1.88, 3.3, 0, -Math.PI / 2);
      stopBox(-4.75); S.fx = -4.75; S.fz = 0; S.per = [0.4, 0.9];
    } else if (S.kind === 'mech' && S.lay === 'kerb'){
      K.box(0.12, 3.0, 6.4, 0x18181c, 2.72, 1.5, 0); K.box(0.22, 0.36, 7.0, 0x8a8a90, 2.66, 3.16, 0); for (const z of [-3.35, 3.35]) K.box(0.22, 3.2, 0.3, 0x8a8a90, 2.66, 1.6, z);
      K.box(0.42, 0.42, 6.6, 0xa2aab2, 2.48, 2.95, 0);
      K.box(2.9, 0.12, 10.2, 0x2a5aa8, 1.3, 3.55, 0, { rz: 0.12 }); for (const z of [-4.9, 4.9]) K.box(0.12, 3.45, 0.12, 0x55555c, 0.12, 1.72, z, { hit: 1 });
      K.box(0.2, 1.3, 9.8, MFX_YEL, 2.76, 4.55, 0); K.sign(9.4, 1.14, 'n' + i, 2.645, 4.55, 0, -Math.PI / 2);
      K.box(1.25, 1.25, 0.12, MFX_YEL, -0.55, 4.25, 4.9); K.sign(1.15, 1.15, 'py1', -0.55, 4.25, 4.97, 0); K.sign(1.15, 1.15, 'py1', -0.55, 4.25, 4.83, Math.PI);
      K.tyres(1.9, -4.1, 4); K.tyres(2.0, 4.2, 3); K.tyres(1.3, 3.6, 2);
      K.box(0.5, 1.1, 1.2, 0xc82020, 2.2, 0.55, -2.3, { hit: 1 }); K.cyl(0.32, 0.95, 0x1f5aa8, 2.15, 0.48, 2.5, 12);
      stopBox(-4.75); S.fx = -4.75; S.fz = 0; S.per = [1.4, -1.2];
    } else if (S.kind === 'fuel'){
      K.box(18, 1.0, 22, 0x8e8c88, 0, -0.47, 0);
      K.box(8.1, 0.8, 14.1, MFX_GREEN, -2, 5.45, 0); K.box(8, 0.2, 14, MFX_WHITE, -2, 5.95, 0);
      K.sign(12.4, 0.62, 'brand', -6.07, 5.45, 0, -Math.PI / 2); K.sign(12.4, 0.62, 'brand', 2.07, 5.45, 0, Math.PI / 2); K.sign(6.8, 0.62, 'brand', -2, 5.45, 7.07, 0); K.sign(6.8, 0.62, 'brand', -2, 5.45, -7.07, Math.PI);
      K.sign(7.6, 13.6, 'white', -2, 5.04, 0, 0, Math.PI / 2);
      for (const z of [-3.5, 3.5]){ K.box(1.1, 0.22, 3.8, 0xcfcfc8, -2, 0.12, z, { hit: 1 }); K.box(0.45, 5.0, 0.45, MFX_WHITE, -2, 2.6, z + Math.sign(z) * 1.3);
        K.box(0.65, 1.6, 0.85, MFX_WHITE, -2, 1.0, z - Math.sign(z) * 0.5); K.box(0.69, 0.3, 0.89, MFX_GREEN, -2, 1.95, z - Math.sign(z) * 0.5);
        for (const sx of [-1, 1]) K.sign(0.5, 0.5, 'disp', -2 + sx * 0.335, 1.35, z - Math.sign(z) * 0.5, sx * Math.PI / 2); }
      K.box(4, 3, 7, 0xeee6d6, 5.5, 1.5, 0, { hit: 1 }); K.box(4.6, 0.36, 7.6, MFX_GREEN, 5.5, 3.18, 0); K.box(0.06, 1.3, 4.4, 0x22303c, 3.48, 1.6, -0.7); K.box(0.06, 2.2, 1.1, 0x405060, 3.48, 1.1, 2.6);
      K.sign(6.6, 0.34, 'brand', 3.17, 3.18, 0, -Math.PI / 2);
      K.box(0.35, 6, 0.35, 0xdadada, -7.4, 3, 9.6, { hit: 1 }); K.box(2.6, 2.6, 0.3, MFX_GREEN, -7.4, 7.2, 9.6); K.sign(2.4, 2.4, 'py0', -7.4, 7.2, 9.76, 0); K.sign(2.4, 2.4, 'py0', -7.4, 7.2, 9.44, Math.PI);
      K.box(0.5, 1.5, 0.4, 0x2a6fff, 3.0, 0.75, -8.2, { hit: 1 }); K.sign(0.42, 0.42, 'ev', 2.74, 1.0, -8.2, -Math.PI / 2);
      for (const z of [-9.6, 9.6]) K.box(18, 0.25, 0.3, 0xd8d0c0, 0, 0.12, z);
      S.fx = -2 - 2.3; S.fz = 0; S.per = [-2.9, 1.6];
    } else {
      K.box(16, 1.0, 18, 0x77746f, 0, -0.47, 0);
      K.box(0.3, 4.4, 12, 0xb8b0a0, 4.6, 2.2, 0, { hit: 1 }); for (const z of [-6, 6]) K.box(8, 4.4, 0.3, 0xb8b0a0, 0.75, 2.2, z, { hit: 1 });
      K.box(9, 0.25, 12.8, 0x3a5a8a, 0.6, 4.55, 0, { rz: 0.05 });
      K.box(0.25, 1.3, 11, MFX_YEL, -3.25, 5.35, 0); K.sign(10.6, 1.14, 'n' + i, -3.385, 5.35, 0, -Math.PI / 2);
      for (const z of [-1.9, 1.9]){ K.box(0.3, 3.2, 0.3, 0xd02a2a, 2.4, 1.6, z, { hit: 1 }); K.box(2.4, 0.12, 0.25, 0x333338, 1.2, 0.5, z); }
      K.tyres(3.8, -4.7, 4); K.tyres(3.0, -4.9, 3); K.tyres(3.9, 4.6, 2);
      K.box(0.8, 0.95, 3, 0x6a4a2a, 4.0, 0.48, 3.8, { hit: 1 }); K.box(0.5, 1.1, 1.0, 0xc82020, 4.1, 0.55, -2.8, { hit: 1 });
      K.cyl(0.34, 1.0, 0x1f5aa8, -5.2, 0.5, 7.4); K.cyl(0.34, 1.0, 0xc8641a, -5.95, 0.5, 7.1);
      K.box(0.3, 5, 0.3, 0x44444a, -7, 2.5, 8, { hit: 1 }); K.box(2.3, 2.3, 0.25, MFX_YEL, -7, 5.8, 8); K.sign(2.1, 2.1, 'py1', -7, 5.8, 8.14, 0); K.sign(2.1, 2.1, 'py1', -7, 5.8, 7.86, Math.PI);
      S.fx = -0.8; S.fz = 0; S.per = [1.2, 3.2];
    }
    S.geos = K.build(S); S.meshes = []; S.boxes = K.boxes;
    for (const B of S.boxes) B.h += S.gy;
  }
  const mfxEVSite = S => S.ni % 2 === 1;
  // local shop frame → world
  function mfxW(S, lx, lz){ const c = Math.cos(S.th), s = Math.sin(S.th); return [S.ox + lx * c + lz * s, S.oz - lx * s + lz * c]; }

  // ---------- where the shops go ----------
  {
    const busy = [...GIVERS, garageSpot, ...PAINT_SHOPS, ...HIDE_SPOTS, ...(typeof L.PROPS !== 'undefined' ? L.PROPS : []), ...(typeof L.LEADS !== 'undefined' ? L.LEADS.map(L_ => L_.mark) : [])].filter(p => p && isFinite(p.x));
    if (typeof L.FEST !== 'undefined' && isFinite(L.FEST.bx)) busy.push({ x: L.FEST.bx, z: L.FEST.bz });
    const free = (x, z, r) => busy.every(p => Math.hypot(p.x - x, p.z - z) > r) && MFX.sites.every(S => Math.hypot(S.x - x, S.z - z) > 45);
    let nMech = 0;
    const HOODS = [['Mylapore', -320, 150], ['T. Nagar', 120, 250], ['Marina', 420, -160], ['Egmore', -150, -330], ['Anna Nagar', -330, -200], ['Guindy', 250, 380], ['Royapettah', 120, -80]];
    const hood = (x, z) => HOODS.reduce((b, H) => Math.hypot(H[1] - x, H[2] - z) < Math.hypot(b[1] - x, b[2] - z) ? H : b)[0];
    const add = (kind, lay, ox, oz, th, gy, area) => {
      const S = { kind, lay, ox, oz, th, gy, area, ni: kind === 'mech' ? nMech++ % MFX_NAMES.length : MFX.sites.filter(s => s.kind === 'fuel').length };
      S.name = kind === 'mech' ? MFX_NAMES[S.ni] : 'Chennai Fuels · ' + area;
      mfxLayout(S); [S.x, S.z] = mfxW(S, S.fx, S.fz);
      [S.cx, S.cz] = mfxW(S, lay === 'kerb' ? -1 : 0, 0); S.R = 15;
      MFX.sites.push(S); busy.push({ x: S.x, z: S.z }); return S;
    };
    // city: on the pavement in the middle of a block, in front of a building
    const city = (kind, tx, tz) => {
      let best = null, bd = 1e9;
      for (const c of ROADS) for (const s of ROADS) if (s < 480){ const m = s + 40;
        for (const ax of ['z', 'x']) for (const d of [-1, 1]){
          const x = ax === 'z' ? c + d * 9.25 : m, z = ax === 'z' ? m : c + d * 9.25, dist = Math.hypot(x - tx, z - tz); if (dist > bd) continue;
          const bx = ax === 'z' ? c + d * 15 : m, bz = ax === 'z' ? m : c + d * 15, ex = ax === 'z' ? 0 : 6.5, ez = ax === 'z' ? 6.5 : 0;
          if (!inBuilding(bx - ex, bz - ez, 1) || !inBuilding(bx + ex, bz + ez, 1)) continue;
          if (inBuilding(ax === 'z' ? c + d * 11 : m, ax === 'z' ? m : c + d * 11, 1)) continue;   // the pavement must be clear
          const fx = ax === 'z' ? c + d * 4.5 : m, fz = ax === 'z' ? m : c + d * 4.5; if (!free(fx, fz, 32)) continue;
          bd = dist; best = { x, z, th: ax === 'z' ? (d > 0 ? 0 : Math.PI) : (d > 0 ? -Math.PI / 2 : Math.PI / 2) };
        } }
      if (best) add(kind, 'kerb', best.x, best.z, best.th, 0, hood(best.x, best.z));
    };
    city('mech', -300, -280); city('mech', 300, 160); city('mech', -60, 380); city('mech', 120, -360);
    city('fuel', 200, -300); city('fuel', -340, 200); city('fuel', 40, 60);
    // new areas: a yard beside the road at one of the EXTRA_SPOTS, where the ground is open and flat
    const smallAreas = AREAS.filter(A => A.r < 100);
    const lot = (kind, areas, minGap) => {
      const hx = kind === 'fuel' ? 9 : 8, hz = kind === 'fuel' ? 11 : 9;
      const S0 = EXTRA_SPOTS.filter(s => s && isFinite(s.x) && areas.includes(s.area));
      const order = S0.map((s, i) => [hash3(Math.round(s.x), Math.round(s.z), 77), s]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      for (const s of order){
        if (MFX.sites.some(S => S.kind === kind && Math.hypot(S.x - s.x, S.z - s.z) < minGap)) continue;
        if (smallAreas.some(A => Math.hypot(A.x - s.x, A.z - s.z) < A.r + 40) || !free(s.x, s.z, 40)) continue;
        const gs = groundAt(s.x, s.z);
        for (const side of [1, -1]){
          const ox = Math.cos(s.h) * side, oz = -Math.sin(s.h) * side;
          let e = 0; for (let k = 2; k <= 22; k += 0.5){ if (surfaceAt(s.x + ox * k, s.z + oz * k) !== SURF.road){ e = k; break; } }
          if (!e || e > 18) continue;
          const cx = s.x + ox * (e + 1.5 + hx), cz = s.z + oz * (e + 1.5 + hx), th = Math.atan2(-oz, ox), g0 = groundAt(cx, cz);
          if (Math.abs(g0 - gs) > 1.5) continue;
          let ok = true, gmax = -1e9;
          for (let a = -1; a <= 1 && ok; a += 0.25) for (let b = -1; b <= 1 && ok; b += 0.25){
            const lx = a * (hx + 1), lz = b * (hz + 1), x = cx + lx * Math.cos(th) + lz * Math.sin(th), z = cz - lx * Math.sin(th) + lz * Math.cos(th), sf = surfaceAt(x, z), gy = groundAt(x, z);
            if (!onLand(x, z) || inBuilding(x, z, gy + 0.5) || sf === SURF.road || sf === SURF.water || raisedAt(x, z) || Math.abs(gy - g0) > 0.45) ok = false; gmax = Math.max(gmax, gy);
          }
          if (!ok) continue;
          const S = add(kind, 'lot', cx, cz, th, gmax + 0.01, s.area);
          [S.rx, S.rz] = [s.x + ox * (e - 2.5), s.z + oz * (e - 2.5)];   // the road edge in front, where you can stop too
          return S;
        }
      }
      return null;
    };
    const has = n => EXTRA_SPOTS.some(s => s && s.area === n);
    for (const [kind, areas, gap] of [['mech', ['Neelam IT Park'], 300], ['mech', ['Kottai Fort Town'], 300], ['mech', ['Alai Beach Town', 'Kappal Harbour'], 300], ['mech', ['South Expressway'], 900],
      ['fuel', ['West Ring Road', 'Kottai Fort Town', 'Neelam Lake'], 300], ['fuel', ['Coast Road', 'Kappal Harbour', 'Alai Beach Town'], 300], ['fuel', ['South Expressway'], 900], ['fuel', ['South Expressway'], 900], ['mech', ['Pudur', 'Kattur', 'Malaipatti'], 300]])
      if (areas.some(has)) lot(kind, areas, gap);
    // one pair of meshes for all the city shops, one pair for each shop out of town
    MFX.cityMeshes = mfxMeshes(MFX.sites.filter(S => S.lay === 'kerb'));
    for (const S of MFX.sites){ if (S.lay !== 'kerb') S.meshes = mfxMeshes([S]); delete S.geos; }
    // lot sites get a concrete surface to drive on
    const lots = MFX.sites.filter(S => S.lay === 'lot');
    const inSlab = (S, x, z) => { const dx = x - S.ox, dz = z - S.oz, c = Math.cos(S.th), s = Math.sin(S.th), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < (S.kind === 'fuel' ? 9 : 8) && Math.abs(lz) < (S.kind === 'fuel' ? 11 : 9); };
    // ...and its own flat ground, so cars sit on the slab instead of sinking into it
    if (lots.length){ GROUND_FNS.unshift((x, z) => { for (const S of lots) if (Math.abs(x - S.ox) < 15 && Math.abs(z - S.oz) < 15 && inSlab(S, x, z)) return S.gy + 0.03; return undefined; });
      for (const S of lots) GROUND_BOXES.push([S.ox - 15, S.oz - 15, S.ox + 15, S.oz + 15]); }
    if (lots.length) SURF_FNS.push((x, z) => { for (const S of lots) if (Math.abs(x - S.ox) < 15 && Math.abs(z - S.oz) < 15 && inSlab(S, x, z)) return SURF.road; return undefined; });
    // walls, pillars and pumps you can hit: each car is turned into the shop's frame and tested against its boxes
    const lc = { x: 0, z: 0, y: 0, vx: 0, vz: 0 };
    COLLIDE_FNS.push((car, r) => {
      let hit = 0;
      for (const S of MFX.sites){
        if (Math.abs(car.x - S.cx) > 17 + r || Math.abs(car.z - S.cz) > 17 + r) continue;
        const c = Math.cos(S.th), s = Math.sin(S.th), dx = car.x - S.ox, dz = car.z - S.oz;
        lc.x = dx * c - dz * s; lc.z = dx * s + dz * c; lc.vx = car.vx * c - car.vz * s; lc.vz = car.vx * s + car.vz * c; lc.y = car.y || 0;
        const lx0 = lc.x, lz0 = lc.z; let h = 0; for (const B of S.boxes) h = Math.max(h, collideBox(lc, B, Math.min(r, 1.6)));
        if (h > 0 || lc.x !== lx0 || lc.z !== lz0){ car.x = S.ox + lc.x * c + lc.z * s; car.z = S.oz - lc.x * s + lc.z * c; car.vx = lc.vx * c + lc.vz * s; car.vz = -lc.vx * s + lc.vz * c; }
        hit = Math.max(hit, h);
      }
      return hit;
    });
  }

  // ---------- pressing F at a shop ----------
  function mfxSiteNear(f, kinds){
    let best = null, bd = 1e9;
    for (const S of MFX.sites){ if (kinds && !kinds.includes(S.kind)) continue; let d = Math.hypot(f.x - S.x, f.z - S.z); if (S.rx !== undefined) d = Math.min(d, Math.hypot(f.x - S.rx, f.z - S.rz)); if (d < bd){ bd = d; best = S; } }
    return best ? { S: best, d: bd } : null;
  }
  MARK_FINDERS.push((speed, f) => {
    if (game.onFoot || game.inPlane || MFX.busy || !game.player || !game.player.spec || !game.player.spec.size) return null;
    const N = mfxSiteNear(f);
    if (N && N.d < 11){
      const S = N.S;
      if (S.kind === 'mech'){
        if (!(game.player.dmg > 0.01)) return { label: S.name + ' · your car is fine', go: () => banner(S.name.toUpperCase(), 'Your car is in perfect shape. Come back after a crash!', 'var(--gold)') };
        const cost = mfxRepairPrice(game.player); return { label: `Repair your car · ${fmtR(cost)}`, go: () => mfxRepair(S, cost) };
      }
      if (MFX.fuelOn) return { label: mfxEV(game.player.spec) ? 'Charge your car' : 'Fill up with petrol', go: () => mfxOpenPump(S) };
    }
    if (mfxFuelActive() && mfxFuel(game.player) <= 0 && MFX.pushT <= 0) return { label: 'Push the car · or phone for a fuel can', go: mfxPush };
    return null;
  });
  function mfxPush(){ if (MFX.pushT > 0.4) return; MFX.pushT = 1.1; blip(110, .25, 'triangle'); setTimeout(() => blip(80, .2, 'sine'), 120); }
  function mfxRepair(S, cost){
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    if (!game.infMoney && game.cash < cost){ banner('NOT ENOUGH CASH', `The repair costs ${fmtR(cost)}`, 'var(--pink)'); return; }
    addCash(-cost); game.player.vx = game.player.vz = 0;
    MFX.busy = { kind: 'mech', S, t: 0, dur: clamp(1.6 + (game.player.dmg || 0) * 2.6, 1.8, 4.2), cost, fx: 0 };
    mfxBusyUI(true, `🔧 ${S.name} is fixing your car…`);
  }
  function mfxOpenPump(S){
    if (game.state !== 'play') return;
    const ev = mfxEV(game.player.spec), cap = mfxCap(game.player.spec), have = mfxFuel(game.player), need = (1 - have) * cap, price = ev ? MFX_PRICE.power : MFX_PRICE.petrol, unit = ev ? 'kWh' : 'L';
    game.player.vx = game.player.vz = 0;
    if (need < 0.3){ banner('', ev ? 'Battery is already full' : 'Your tank is already full', 'var(--gold)'); return; }
    const full = Math.ceil(need * price), opts = [{ t: `${ev ? 'Full charge' : 'Full tank'} · ${fmtR(full)}`, amt: full, add: need }];
    for (const r of [50, 100, 200]) if (r < full) opts.push({ t: `${fmtR(r)} · ${(r / price).toFixed(1)} ${unit}`, amt: r, add: r / price });
    MFX.panel = { S, opts }; MFX.openT = performance.now(); game.state = 'mfx';
    $('mfxPTitle').textContent = ev ? 'CHARGING POINT' : 'CHENNAI FUELS'; $('mfxPSub').textContent = `${S.area} · ${fmtR(price)} per ${unit} · ${ev ? 'battery' : 'tank'} ${Math.round(have * 100)}% full`;
    const box = $('mfxOpts'); box.replaceChildren(...opts.map((o, i) => { const b = document.createElement('button'); b.className = 'btn' + (i ? '' : ' primary'); b.textContent = `${i + 1} · ${o.t}`; b.onclick = e => { e.stopPropagation(); mfxPickPump(i); }; return b; }));
    $('mfxPanel').hidden = false; $('touch').hidden = true; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false;
  }
  function mfxClosePump(){ $('mfxPanel').hidden = true; MFX.panel = null; if (game.state === 'mfx'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  function mfxPickPump(i){
    const P = MFX.panel, o = P && P.opts[i]; if (!o) return;
    if (!game.infMoney && game.cash < o.amt){ banner('NOT ENOUGH CASH', `That costs ${fmtR(o.amt)}`, 'var(--pink)'); return; }
    mfxClosePump(); addCash(-o.amt);
    const cap = mfxCap(game.player.spec), from = mfxFuel(game.player);
    MFX.busy = { kind: 'fuel', S: P.S, t: 0, dur: clamp(1.2 + o.add * 0.06, 1.5, 4.5), from, to: Math.min(1, from + o.add / cap), add: o.add, amt: o.amt, fx: 0 };
    mfxBusyUI(true, mfxEV(game.player.spec) ? '⚡ Charging…' : '⛽ Filling up…');
  }
  $('mfxPClose').onclick = e => { e.stopPropagation(); mfxClosePump(); };
  addEventListener('keydown', e => {
    if (game.state !== 'mfx' || e.repeat || performance.now() - MFX.openT < 250) return;
    const c = keyCode(e.code), n = /^Digit([1-4])$/.exec(e.code);
    if (n){ e.preventDefault(); e.stopImmediatePropagation(); mfxPickPump(+n[1] - 1); }
    else if (c === 'Escape' || c === 'KeyF' || c === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); mfxClosePump(); }
  }, true);
  function mfxBusyUI(on, txt){ const el = $('mfxBusy'); el.hidden = !on; if (txt) $('mfxBusyT').textContent = txt; if (on) $('mfxBusyFill').style.width = '0%'; }
  function mfxFuelCan(){
    if (!MFX.fuelOn){ banner('', 'Fuel is switched off (menu)', 'var(--gold)'); return; }
    if (!game.player || game.onFoot || !game.player.spec || !game.player.spec.size){ banner('', 'Get in a car first', 'var(--gold)'); return; }
    if (MFX.canT > 0){ banner('', 'Your fuel can is on the way!', 'var(--gold)'); return; }
    if (mfxFuel(game.player) > 0.9){ banner('', 'Your tank is nearly full', 'var(--gold)'); return; }
    if (!game.infMoney && game.cash < 150){ banner('NOT ENOUGH CASH', 'A fuel can costs ' + fmtR(150), 'var(--pink)'); return; }
    addCash(-150); MFX.canT = 4; MFX.canCar = game.player; banner('ON THE WAY!', mfxEV(game.player.spec) ? 'A charge van is coming' : 'A scooter is bringing a fuel can', 'var(--cyan)'); blip(660, .1, 'triangle');
  }

  // ---------- every frame ----------
  onHook('frame', (realDt, dt) => {
    // a car you just got into: put its saved damage back (Free Roam only; races and the stunt park start clean)
    if (game.player !== MFX.lastP){ MFX.lastP = game.player; mfxLast.vx = game.player ? game.player.vx : 0; mfxLast.vz = game.player ? game.player.vz : 0;
      if (game.player && game.player.owned && game.mode === 'free' && !game.player.mD && game.player.spec && game.save.dmg && game.save.dmg[game.player.spec.id]) mfxRestore(game.player);
      if (game.player && game.player.mesh && game.player.mesh.userData.mx) mfxShow(game.player, true); }
    if (game.player && !game.onFoot && game.player.mesh && game.player.mesh.userData.mx) mfxAnimParts(game.player, dt);
    if (MFX.dirty && (MFX.saveT -= realDt) <= 0){ MFX.saveT = MFX.dirty > 1 ? 1.5 : 10; MFX.dirty = 0; persist(); }
    // far-away shops are hidden; staff appear when you come close
    if ((MFX.visT -= realDt) <= 0){ MFX.visT = 0.5; const f = focus() || { x: 0, z: 0 }, show = game.state !== 'menu' && !game.inSpace;
      for (const m of MFX.cityMeshes) m.visible = show && Math.abs(f.x) < 900 && Math.abs(f.z) < 900;
      for (const S of MFX.sites){ const d = Math.hypot(f.x - S.cx, f.z - S.cz); for (const m of S.meshes) m.visible = show && d < 550;
        if (d < 140 && show && !S.man){ const col = S.kind === 'fuel' ? 0x3a5a3a : 0x2f6bff, p = makePerson(0, cleanLook({ skin: 1 + (S.ni % 5), hair: 0x1a1018, style: 'short', hat: 'cap', hatCol: S.kind === 'fuel' ? 0xffd166 : 0xc8102e, glasses: 'none', shirt: col, pants: 0x2a3a5a, shoes: 0x1a1a22 })); const [px, pz] = mfxW(S, S.per[0], S.per[1]); p.position.set(px, S.gy, pz); p.rotation.y = S.th - Math.PI / 2; p.userData.home = [px, pz, S.th - Math.PI / 2]; scene.add(p); S.man = p; }
        if (S.man) S.man.visible = show && d < 160; } }
    mfxHud(realDt);
  });
  onHook('play', (dt, speed) => {
    if (!game.player) return;
    if (MFX.pushT > 0){ MFX.pushT -= dt; if (!game.onFoot){ const fx = Math.sin(game.player.h), fz = Math.cos(game.player.h), vF = game.player.vx * fx + game.player.vz * fz; if (vF < 3.2){ game.player.vx += fx * (3.2 - vF) * Math.min(1, dt * 4); game.player.vz += fz * (3.2 - vF) * Math.min(1, dt * 4); } } }
    // (a damaged car pulling to one side and the steering wobble are in group AI: aiDriveMods)
    // fuel
    if (mfxFuelActive() && !MFX.busy){
      const s = game.player.spec, gas = !!(keys.gas || game.nosOn), dist = speed * dt;
      const L_ = typeof L.aiFuelL === 'function' ? L.aiFuelL(s, speed, dt, gas) : mfxRate(s) * dist / 1000 * (gas ? 1.15 : 0.35) * (game.nosOn ? 1.8 : 1) + (gas && speed < 1 ? 0.004 * dt : 0);   // group AI: use depends on revs, load, nitro, towing
      const was = mfxFuel(game.player); if (L_ > 0 && was > 0){ const v = Math.max(0, was - L_ / mfxCap(s)); mfxSetFuel(game.player, v);
        if (v < 0.15 && !MFX.lowWarn){ MFX.lowWarn = true; banner(mfxEV(s) ? 'LOW BATTERY' : 'LOW FUEL', typeof L.aiFuelTip === 'function' ? L.aiFuelTip() : 'Find a Chennai Fuels bunk on the map', 'var(--gold)'); blip(520, .12, 'square'); setTimeout(() => blip(520, .12, 'square'), 200); }
        if (v <= 0 && !MFX.outWarn){ MFX.outWarn = true; banner(mfxEV(s) ? 'OUT OF CHARGE!' : 'OUT OF PETROL!', `${keyName('use')} to push · Tab ▸ Roadside for a fuel can`, 'var(--pink)'); blip(140, .5, 'sawtooth'); } }
      if (mfxFuel(game.player) > 0.2) MFX.lowWarn = false; if (mfxFuel(game.player) > 0) MFX.outWarn = false;
    }
    if (MFX.canT > 0 && (MFX.canT -= dt) <= 0){ const c = MFX.canCar && MFX.canCar.spec ? MFX.canCar : game.player; if (c && c.spec && c.spec.size){ const add = mfxEV(c.spec) ? 10 : 8; mfxSetFuel(c, mfxFuel(c) + add / mfxCap(c.spec)); banner('DELIVERED!', `+${add} ${mfxEV(c.spec) ? 'kWh of charge' : 'litres of petrol'}`, 'var(--cyan)'); blip(880, .1, 'triangle'); setTimeout(() => blip(1320, .14, 'triangle'), 110); } MFX.canCar = null; }
    // the repair or the fill-up in progress
    const B = MFX.busy; if (!B) return;
    if (game.onFoot || game.mode !== 'free'){ mfxFinish(true); return; }
    B.t += dt; game.player.vx = game.player.vz = 0; const k = Math.min(1, B.t / B.dur); $('mfxBusyFill').style.width = (k * 100).toFixed(0) + '%';
    if ((B.fx -= dt) <= 0){
      if (B.kind === 'mech'){ B.fx = 0.16 + Math.random() * 0.14; const a = Math.random() * 6.28, r = 1.2 + Math.random() * 0.8; emitSparks(game.player.x + Math.cos(a) * r, 0.4 + Math.random() * 0.8, game.player.z + Math.sin(a) * r, 6);
        if (Math.random() < 0.6) blip(1500 + Math.random() * 900, .035, 'square'); else { blip(240 + Math.random() * 80, .07, 'triangle'); setTimeout(() => blip(1900, .03, 'square'), 60); } }
      else { B.fx = 0.13; blip(mfxEV(game.player.spec) ? 420 + k * 300 : 92 + k * 20, .12, mfxEV(game.player.spec) ? 'sine' : 'sawtooth'); if (Math.random() < 0.4) blip(1800, .02, 'square'); }
    }
    if (B.kind === 'fuel'){ mfxSetFuel(game.player, B.from + (B.to - B.from) * k); $('mfxBusyT').textContent = `${mfxEV(game.player.spec) ? '⚡ Charging' : '⛽ Filling up'} · ${(B.add * k).toFixed(1)} ${mfxEV(game.player.spec) ? 'kWh' : 'L'} · ${fmtR(B.amt * k)}`; }
    // the mechanic comes over and works on the car
    const man = B.S.man; if (man && B.kind === 'mech'){ const sx = Math.cos(game.player.h), sz = -Math.sin(game.player.h); man.position.set(game.player.x + sx * 1.7, game.player.gy || 0, game.player.z + sz * 1.7); man.rotation.y = game.player.h - Math.PI / 2 + Math.PI; man.rotation.x = 0.25 + Math.sin(B.t * 9) * 0.08; }
    if (k >= 1) mfxFinish(false);
  });
  function mfxFinish(cancel){
    const B = MFX.busy; if (!B) return; MFX.busy = null; mfxBusyUI(false);
    const man = B.S.man; if (man && man.userData.home){ const h = man.userData.home; man.position.set(h[0], B.S.gy, h[1]); man.rotation.set(0, h[2], 0); }
    if (B.kind === 'mech'){
      if (cancel){ if (B.cost) addCash(B.cost); return; }
      repairCar(game.player); game.player.burst = 0; banner('GOOD AS NEW!', `${B.S.name} fixed your car`, 'var(--cyan)'); blip(660, .12, 'triangle'); setTimeout(() => blip(990, .18, 'triangle'), 130);
      gameEvent('repair', { cost: B.cost, shop: B.S.name });
    } else {
      if (cancel) return; mfxSetFuel(game.player, B.to); MFX.dirty = 0; persist();
      banner(mfxEV(game.player.spec) ? 'CHARGED!' : 'TANK FILLED!', `${B.add.toFixed(1)} ${mfxEV(game.player.spec) ? 'kWh' : 'litres'} · ${fmtR(B.amt)}`, 'var(--cyan)'); blip(880, .1, 'triangle'); setTimeout(() => blip(1320, .16, 'triangle'), 120);
      gameEvent('refuel', { amt: B.amt });
    }
  }
  onHook('start', () => { if (MFX.busy) mfxFinish(true); mfxClosePump(); MFX.pushT = 0; });

  // ---------- HUD: car health and the fuel gauge, next to the speedometer ----------
  {
    const car = '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M2 10.5V8l2.2-.6L7 3.4C7.5 2.6 8.3 2 9.3 2h5.2c1 0 1.8.5 2.4 1.3L19.6 7l2.4.7c.6.2 1 .7 1 1.3v1.5H21a2.5 2.5 0 0 0-5 0H8a2.5 2.5 0 0 0-5 0z" fill="currentColor"/><circle cx="5.5" cy="11" r="2" fill="currentColor"/><circle cx="18.5" cy="11" r="2" fill="currentColor"/></svg>';
    const pump = '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M6 1h7c.6 0 1 .4 1 1v11H5V2c0-.6.4-1 1-1zm1 2v3h5V3zm8 1.5 2.5 2V11c0 .6.4 1 1 1s1-.4 1-1V5.5L16.5 3" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/></svg>';
    const el = document.createElement('div'); el.id = 'mfxHud';
    el.innerHTML = `<div class="mfxRow" id="mfxHp" title="Car health">${car}<div class="mb"><i id="mfxHpFill"></i></div><b id="mfxHpTxt">100%</b></div><div class="mfxRow" id="mfxFu" title="Fuel" hidden><span id="mfxFuIc">${pump}</span><div class="mb"><i id="mfxFuFill"></i></div><b id="mfxFuTxt">100%</b></div>`;
    $('br').prepend(el); MFX.svgPump = pump; MFX.svgBolt = '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M13.5 0 6 8h5l-1.5 6L17 6h-5z" fill="currentColor"/></svg>';
  }
  function mfxHud(dt){
    if ((MFX.hudT -= dt) > 0) return; MFX.hudT = 0.12;
    const inCar = game.state === 'play' && game.player && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && game.player.spec && game.player.spec.size;
    $('mfxHud').hidden = !inCar; if (!inCar) return;
    const hp = Math.round((1 - (game.player.dmg || 0)) * 100), hc = hp > 70 ? '#7ef29a' : hp > 35 ? 'var(--gold)' : 'var(--pink)';
    if (MFX.uiHp !== hp){ MFX.uiHp = hp; $('mfxHpFill').style.width = hp + '%'; $('mfxHpFill').style.background = hc; $('mfxHp').style.color = hc; $('mfxHpTxt').textContent = hp + '%'; $('mfxHp').classList.toggle('low', hp <= 35); }
    const fo = mfxFuelActive(); $('mfxFu').hidden = !fo;
    if (fo){ const v = mfxFuel(game.player), p = Math.ceil(v * 100), ev = mfxEV(game.player.spec), key = p + (ev ? 'e' : 'p');
      if (MFX.uiFu !== key){ MFX.uiFu = key; const c = p > 25 ? (ev ? 'var(--cyan)' : '#ffd23a') : 'var(--pink)'; $('mfxFuFill').style.width = p + '%'; $('mfxFuFill').style.background = c; $('mfxFu').style.color = c; $('mfxFuTxt').textContent = p + '%';
        $('mfxFu').classList.toggle('low', p <= 15); $('mfxFu').title = ev ? 'Battery charge' : 'Petrol';
        $('mfxFuIc').innerHTML = ev ? MFX.svgBolt : MFX.svgPump; } }
  }

  // ---------- menu switch ----------
  function mfxFuelLabel(){ const b = $('fuelBtn'); if (b) b.textContent = 'Fuel: ' + (MFX.fuelOn ? 'On' : 'Off'); }
  $('fuelBtn').onclick = () => { MFX.fuelOn = !MFX.fuelOn; store.set('roadRiot.fuel', MFX.fuelOn ? '1' : '0'); mfxFuelLabel(); MFX.uiFu = null; };
  mfxFuelLabel();

  // ---------- maps: a spanner for mechanics, a pump for bunks ----------
  function mfxIcon(g, kind, x, y, r){
    g.fillStyle = kind === 'mech' ? '#ffc21a' : '#14a06a'; g.strokeStyle = '#1a0f2e'; g.lineWidth = Math.max(1.5, r * 0.22);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = kind === 'mech' ? '#1a1a22' : '#ffffff';
    if (kind === 'mech'){ g.save(); g.translate(x, y); g.rotate(-0.78); g.fillRect(-r * 0.14, -r * 0.15, r * 0.28, r * 0.8); g.beginPath(); g.arc(0, -r * 0.3, r * 0.34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffc21a'; g.fillRect(-r * 0.12, -r * 0.72, r * 0.24, r * 0.4); g.restore(); }
    else { g.fillRect(x - r * 0.42, y - r * 0.5, r * 0.5, r * 1.0); g.fillStyle = '#14a06a'; g.fillRect(x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.26); g.fillStyle = '#ffffff'; g.fillRect(x + r * 0.16, y - r * 0.3, r * 0.14, r * 0.62); }
  }
  wrap('cMapDots', _cmd => function(dot){ _cmd(dot);
      const t = mm.getTransform(), s = Math.hypot(t.a, t.b), rot = Math.atan2(t.b, t.a), f = focus(); if (!f || !s) return;
      for (const S of MFX.sites){ if (S.kind === 'fuel' && !MFX.fuelOn) continue; if (Math.abs(S.x - f.x) > 700 || Math.abs(S.z - f.z) > 700) continue;
        mm.save(); mm.translate(S.x, S.z); mm.rotate(-rot); mm.scale(1 / s, 1 / s); mfxIcon(mm, S.kind, 0, 0, 10); mm.restore(); } });
  MAP_DRAWERS.push({ places(add){ if (game.mode !== 'free') return; MFX.sites.forEach((S, i) => { if (S.kind === 'mech') add({ id: 'mfx' + i, kind: 'shop', ic: 'wrench', col: '#ffc21a', x: S.x, z: S.z, name: S.name, what: 'Mechanic · repairs your car', imp: 34, k0: 0.075, lk: 0.4 }); else if (MFX.fuelOn) add({ id: 'mfx' + i, kind: 'shop', ic: 'pump', col: '#14a06a', x: S.x, z: S.z, name: S.name, lab: 'Fuel', what: 'Petrol and charging', imp: 33, k0: 0.075, lk: 0.4 }); }); } });
  // the phone map lists them too
  wrap('phPlaces', _pp => function(){ const L_ = _pp();
      MFX.sites.filter(S => S.kind === 'mech').forEach((S, i) => L_.push({ sec: i ? null : 'Car help', ic: '🔧', col: '#ffc21a', name: S.name, sub: 'Mechanic · ' + S.area, x: S.x, z: S.z }));
      if (MFX.fuelOn) MFX.sites.filter(S => S.kind === 'fuel').forEach(S => L_.push({ ic: '⛽', col: '#14a06a', name: S.name, sub: 'Petrol and charging', x: S.x, z: S.z }));
      return L_; });
  // ...and a Roadside help app: the nearest mechanic and bunk, and a fuel can delivered
  wrap('phRender', _pr => function(soft){
      if (!L.PH.open) return;
      if (L.PH.app !== 'mfx'){ _pr(soft); if (L.PH.app === 'home'){ const grid = $('phApp').querySelector('.phGrid'); if (grid && !grid.querySelector('[data-go="mfx"]')) grid.insertAdjacentHTML('beforeend', '<button class="phIco" data-go="mfx"><span style="background:linear-gradient(140deg,#ffc21a,#ff6a1a)">🛠️</span>Roadside</button>'); } return; }
      $('phTime').textContent = ($('clock').textContent.split('·')[0] || '').trim();
      const f = focus() || { x: 0, z: 0 }, inCar = game.player && !game.onFoot && game.player.spec && game.player.spec.size, m = mfxSiteNear(f, ['mech']), b = mfxSiteNear(f, ['fuel']);
      let h = L.phHead('Roadside', 'help for your car');
      if (inCar){ const hp = Math.round((1 - (game.player.dmg || 0)) * 100); h += `<div class="phWid"><small>CAR HEALTH</small><b>${hp}%</b><span>${hp < 100 ? 'Repair at a mechanic: ' + fmtR(mfxRepairPrice(game.player)) : 'Perfect shape'}</span></div>`; }
      if (m) h += `<button class="phRow" data-mfxr="${MFX.sites.indexOf(m.S)}"><div class="phAv" style="background:#ffc21a">🔧</div><div class="tx"><b>${L.phEsc(m.S.name)}</b><span>Nearest mechanic · tap for a route</span></div><span class="d">${L.phDist(m.d)}</span></button>`;
      if (MFX.fuelOn){
        if (inCar){ const ev = mfxEV(game.player.spec); h += `<div class="phWid"><small>${ev ? 'BATTERY' : 'PETROL'}</small><b>${Math.ceil(mfxFuel(game.player) * 100)}%</b><span>${ev ? 'Electric: charge at any bunk' : 'Fill up at Chennai Fuels'}</span></div>`; }
        if (b) h += `<button class="phRow" data-mfxr="${MFX.sites.indexOf(b.S)}"><div class="phAv" style="background:#14a06a">⛽</div><div class="tx"><b>${L.phEsc(b.S.name)}</b><span>Nearest bunk · tap for a route</span></div><span class="d">${L.phDist(b.d)}</span></button>`;
        h += `<div class="phActs"><button class="btn primary" data-mfxcan="1">${MFX.canT > 0 ? 'On the way…' : '🛵 Fuel can delivery · ' + fmtR(150)}</button></div>`;
      } else h += '<div class="phEmpty">Fuel is switched off. Turn it on in the menu to need petrol.</div>';
      $('phApp').innerHTML = h;
    });
  $('phApp').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mfxr !== undefined){ const S = MFX.sites[+b.dataset.mfxr]; if (S){ setWaypoint({ x: S.x, z: S.z, name: S.name }); banner('ROUTE SET', S.name, 'var(--cyan)'); L.phRender(); } }
    else if (b.dataset.mfxcan){ mfxFuelCan(); L.phRender(); }
  });
}
