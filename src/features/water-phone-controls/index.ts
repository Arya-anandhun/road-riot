// @ts-nocheck — converted from src/legacy/580-AF-lakes-phone-controls.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, clamp, game, gameEvent, keys, onHook, override, store, wrap } from '@core';

/** boots exactly where src/legacy/580-AF-lakes-phone-controls.js used to run (src/modules/index.ts) */
export const slot = '580-AF-lakes-phone-controls';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    afSwanWake: any;
    readonly AFC: any;
    afcApply: any;
    readonly afDeck: any;
  }
}

export function init(): void {
  const { GFX_HIGH, scene, camera, dyn, groundUni, refl, waterU, seaHeight, groundAt, SURF, isTouch, toBus, banner,
    openMenu, PAD, QE, RX, WTQ, WTU, wtWake } = LG;
  provide({ afSwanWake, afShoreD, get AFC(){ return AFC; }, afFovAdd,   // afFovAdd: read by src/systems/frame
    afcApply, get afDeck(){ return afDeck; },   // afDeck: where the airliner's screens are on a phone, for the cockpit, the tidy HUD and the banner
    get AFW(){ return AFW; }, get AFS(){ return AFS; }, afEdOpen, afEdClose });   // AFW / AFS / afEdOpen / afEdClose: for the tests (__ev)
  // ---
  /*@@JS_AF@@*/
  /* ================= group AF: lake shores, lake reflections, water sounds, softer wakes; easy phone controls =================
     Water: every lake, river, pond and pool gets a shore map worked out around the camera (how far each bit of water is
     from its bank), so they get lapping foam, a muddy-green shallow edge and pale pool tiles like the sea has; on High the
     mirror pass moves up to the level of the nearest raised water (Lotus Lake, the river) so trees and hills show in it.
     Floating sounds muffled with water sloshing around, splashes going in, finer lacy wake foam, swan boats leave wakes,
     and cars float on the real swell everywhere in the open sea.
     Phones: bigger see-through buttons you can move and resize (saved), tilt / thumb-wheel / button steering, auto gas,
     buzz on crashes, smart buttons that only show when they're useful, and play upright too. All in Settings → Phone controls. */
  const AFW = { list: [], seen: new WeakSet(), scanT: 0, N: GFX_HIGH && !isTouch ? 512 : 256, S: 640, cx: 1e9, cz: 1e9, job: null, mask: null, x0: 0, z0: 0, cell: 1, near: 0, nearT: 0, planeY: 0, ms: 0 };
  // find every still-water mesh (lakes, ponds, pools, rivers, the rally creek) and keep its triangles flat on the map
  function afwScan(){
    scene.traverse(o => {
      if (!o.isMesh || AFW.seen.has(o)) return; const m = o.material;
      if (!m || !m.isShaderMaterial || !m.uniforms || !m.uniforms.uPool || m.uniforms.uPool.value < 0.5 || !m.uniforms.uShal) return;
      AFW.seen.add(o); o.updateMatrixWorld(true);
      const P = o.geometry.attributes.position, n = P.count, v = new THREE.Vector3(), X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < n; i++){ v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); X[i] = v.x; Y[i] = v.y; Z[i] = v.z;
        if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; }
      const I = o.geometry.index;
      AFW.list.push({ o, X, Y, Z, idx: I ? I.array : null, nt: ((I ? I.count : n) / 3) | 0, bb: [x0, z0, x1, z1], flat: y1 - y0 < 0.08 ? (y0 + y1) / 2 : null });
    });
  }
  // build the shore map in three steps over three frames (draw the water, then a distance pass each way)
  function afwStart(cx, cz){
    const N = AFW.N, S = AFW.S, cell = S / N, x0 = Math.round((cx - S / 2) / cell) * cell, z0 = Math.round((cz - S / 2) / cell) * cell;
    const hit = AFW.list.filter(W => W.bb[2] > x0 && W.bb[0] < x0 + S && W.bb[3] > z0 && W.bb[1] < z0 + S);
    AFW.cx = cx; AFW.cz = cz;
    if (!hit.length){ WTU.uShB.value.w = 0; AFW.mask = null; AFW.job = null; return; }
    AFW.job = { step: 0, N, S, cell, x0, z0, hit };
  }
  function afwStep(){
    const J = AFW.job, N = J.N, cell = J.cell, t0 = performance.now(), CH = N >= 512 ? 64 : 128, R2 = Math.SQRT2, D = J.D;   // a few rows per frame so it never stutters
    const fwd = () => { const j1 = Math.min(N, J.row + CH);
      for (let j = J.row; j < j1; j++) for (let i = 0; i < N; i++){ const k = j * N + i; let d = D[k]; if (!d) continue;
        if (i > 0 && D[k - 1] + 1 < d) d = D[k - 1] + 1;
        if (j > 0){ if (D[k - N] + 1 < d) d = D[k - N] + 1; if (i > 0 && D[k - N - 1] + R2 < d) d = D[k - N - 1] + R2; if (i < N - 1 && D[k - N + 1] + R2 < d) d = D[k - N + 1] + R2; }
        D[k] = d; }
      J.row = j1; return j1 >= N; };
    const bwd = () => { const j1 = Math.max(-1, J.row - CH);
      for (let j = J.row; j > j1; j--) for (let i = N - 1; i >= 0; i--){ const k = j * N + i; let d = D[k]; if (!d) continue;
        if (i < N - 1 && D[k + 1] + 1 < d) d = D[k + 1] + 1;
        if (j < N - 1){ if (D[k + N] + 1 < d) d = D[k + N] + 1; if (i < N - 1 && D[k + N + 1] + R2 < d) d = D[k + N + 1] + R2; if (i > 0 && D[k + N - 1] + R2 < d) d = D[k + N - 1] + R2; }
        D[k] = d; }
      J.row = j1; return j1 < 0; };
    if (J.step === 0){
      // draw every lake, river and pool near the camera from above
      const c = AFW.cv || (AFW.cv = document.createElement('canvas')); if (c.width !== N){ c.width = c.height = N; }
      const g = AFW.g || (AFW.g = c.getContext('2d', { willReadFrequently: true })); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff';
      for (const W of J.hit){ g.beginPath(); const { X, Z, idx } = W;
        for (let t = 0; t < W.nt; t++){ const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c2 = idx ? idx[t * 3 + 2] : t * 3 + 2;
          g.moveTo((X[a] - J.x0) / cell, (Z[a] - J.z0) / cell); g.lineTo((X[b] - J.x0) / cell, (Z[b] - J.z0) / cell); g.lineTo((X[c2] - J.x0) / cell, (Z[c2] - J.z0) / cell); g.closePath(); }
        g.fill(); }
      const id = g.getImageData(0, 0, N, N).data, DD = J.D = new Float32Array(N * N), W8 = J.w8 = new Uint8Array(N * N);
      for (let k = 0; k < N * N; k++) if (id[k * 4] > 127){ DD[k] = 1e6; W8[k] = 1; }
      J.row = 0; J.step = 1; J.lv = new Map();
    } else if (J.step === 1){ if (fwd()){ J.step = 2; J.row = N - 1; } }
    else if (J.step === 2){ if (bwd()){ J.step = 3; J.row = 0; } }
    else if (J.step === 3){
      // near the edge, the real bank is where the ground rises above the water (the meshes run on under the land)
      const W8 = J.w8, j1 = Math.min(N, J.row + CH), band = 14 / cell;
      for (let j = J.row; j < j1; j++){ const z = J.z0 + (j + 0.5) * cell;
        for (let i = 0; i < N; i++){ const k = j * N + i; if (!W8[k]) continue;
          if (D[k] < band){ const x = J.x0 + (i + 0.5) * cell, key = (Math.floor(x / 8) * 4096 + Math.floor(z / 8)); let lv = J.lv.get(key); if (lv === undefined){ lv = afwLevel(x, z); J.lv.set(key, lv); }
            if (groundAt(x, z) > lv + 0.02) W8[k] = 0; }
          D[k] = W8[k] ? 1e6 : 0; } }
      J.row = j1; if (j1 >= N){ J.step = 4; J.row = 0; }
    } else if (J.step === 4){ if (fwd()){ J.step = 5; J.row = N - 1; } }
    else if (J.step === 5){ if (bwd()){ J.step = 6; } }
    else {
      const u8 = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) if (D[k]) u8[k] = Math.min(255, Math.max(0, (D[k] - 0.5) * cell) * 6.375);   // metres to bytes (0..40 m)
      let T = WTU.tSh.value;
      if (!T.image || T.image.width !== N){ T = new THREE.DataTexture(u8, N, N, THREE.RedFormat); T.magFilter = T.minFilter = THREE.LinearFilter; T.generateMipmaps = false; T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping; WTU.tSh.value = T; }
      else T.image.data.set(u8);
      T.needsUpdate = true; WTU.uShB.value.set(J.x0, J.z0, 1 / J.S, 1);
      AFW.mask = J.w8; AFW.x0 = J.x0; AFW.z0 = J.z0; AFW.cell = cell; AFW.job = null;
    }
    AFW.ms = Math.max(AFW.ms * 0.9, performance.now() - t0);
  }
  const afwWaterAt = (x, z) => { if (!AFW.mask) return false; const N = AFW.N, i = Math.floor((x - AFW.x0) / AFW.cell), j = Math.floor((z - AFW.z0) / AFW.cell); return i >= 0 && j >= 0 && i < N && j < N && AFW.mask[j * N + i] === 1; };
  // the water level of the lake or river at a point
  function afwLevel(x, z){
    let best = null, bd = 1e18;
    for (const W of AFW.list){ const b = W.bb; if (x < b[0] - 3 || x > b[2] + 3 || z < b[1] - 3 || z > b[3] + 3) continue;
      if (W.flat !== null) return W.flat;
      for (let i = 0; i < W.X.length; i += 2){ const d = (W.X[i] - x) ** 2 + (W.Z[i] - z) ** 2; if (d < bd){ bd = d; best = W.Y[i]; } } }
    return best === null ? 0 : best;
  }
  onHook('frame', (realDt) => {
    if (game.inSpace) return;
    if ((AFW.scanT -= realDt) <= 0){ AFW.scanT = 3; afwScan(); }
    const cp = camera.position;
    if (AFW.job) afwStep();
    else if (Math.hypot(cp.x - AFW.cx, cp.z - AFW.cz) > AFW.S * 0.25 && AFW.list.length) afwStart(cp.x, cp.z);
    // a mirror at the level of the raised water in view (High only): trees and hills reflect in Lotus Lake and the river
    if ((AFW.nearT -= realDt) <= 0){ AFW.nearT = 0.35; let lv = null;
      if (WTQ.hi && refl.on && AFW.mask){ const f = _afV.set(0, 0, -1).applyQuaternion(camera.quaternion);
        outer: for (const dd of [6, 18, 40, 75, 120, 180]) for (const sx of [0, -0.5, 0.5]){ const x = cp.x + (f.x + f.z * sx) * dd, z = cp.z + (f.z - f.x * sx) * dd; if (afwWaterAt(x, z)){ lv = afwLevel(x, z); break outer; } } }
      AFW.near = lv !== null && cp.y > lv + 0.2 ? 1 : 0; AFW.planeY = AFW.near && Math.abs(lv) > 0.3 ? lv : 0;
      refl.planeY = AFW.planeY; WTU.uRefY.value = AFW.planeY; }
  });
  const _afV = new THREE.Vector3();
  // wakes sit on the real level of lakes and rivers too (group L keeps its lake and river private)
  override('wtLevel', function(x, z){
    if (game.player && game.player.onWater) return game.player.mesh.position.y + (game.player.spec.amphib ? 0.18 : 0.5) - 0.02;
    if (afwWaterAt(x, z)) return afwLevel(x, z) + 0.03;
    return (game.player.gy || 0) + 0.7;
  });
  { const _u = refl.update; refl.update = (cam, wet) => { if (AFW.near && WTQ.hi && refl.on && !dyn.noRefl && wet < 0.03){ _u(cam, 0.035); groundUni.uWet.value = wet; } else _u(cam, wet); }; }

  // cars float on the real swell in all of the open sea (the west and south of the city too), flat on lagoons
  function afShoreD(x, z){
    const box = (x0, z0, x1, z1) => { const qx = Math.max(x0 - x, x - x1), qz = Math.max(z0 - z, z - z1); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); };
    let d = Math.min(box(-500, -760, 575, 497), box(-5400, -3000, 80, 3000), box(80, -2505, 600, -497), box(617, -483, 768, 483), box(555, -13, 635, 13));
    for (const b of waterU.uBr.value){ if (b.x > 9e5) continue; const ax = b.x, az = b.y, abx = b.z - ax, abz = b.w - az, t = clamp(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax - abx * t, z - az - abz * t) - 11); }
    for (const I of waterU.uIsl.value){ if (I.x > 9e5) continue; d = Math.min(d, Math.hypot(x - I.x, z - I.y) - I.z); }
    return d;
  }
  override('waterSurf', function(x, z){
    const sd = afShoreD(x, z), s = seaHeight(x, z);
    if (sd < -1) return { h: 0.05 + (s.h + 0.2) * 0.15, dx: s.dx * 0.15, dz: s.dz * 0.15 };   // lagoons inside the islands: flat with a little lap
    const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const cp = camera.position, f = ss(-2, 30, sd) * (0.35 + 0.65 * ss(-2, 120, sd)) * (1 - ss(250, 700, Math.hypot(x - cp.x, z - cp.z)));
    return { h: -0.2 + (s.h + 0.2) * f, dx: s.dx * f, dz: s.dz * f };
  });

  // wake foam: thin lacy webs of bubbles instead of round blobs (they looked lumpy close up)
  {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N), P = [];
    for (let k = 0; k < 110; k++) P.push([Math.random() * N, Math.random() * N]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      let f1 = 1e9, f2 = 1e9; for (const [px, py] of P){ const d = (px - i) ** 2 + (py - j) ** 2; if (d < f1){ f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
      const e = Math.sqrt(f2) - Math.sqrt(f1), web = Math.max(0, 1 - e / 3.2), r = Math.hypot(i - N / 2, j - N / 2) / (N / 2), fade = Math.max(0, 1 - Math.max(0, r - 0.45) / 0.55);
      const a = Math.min(1, 0.2 + web * (0.6 + Math.random() * 0.4) + (Math.random() < 0.04 ? 0.6 : 0)) * fade * fade, o = (j * N + i) * 4;   // a milky base so it still reads as foam far away
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = a * 255; }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const m = wtWake.im.material; if (m.map) m.map.dispose(); m.map = t; m.needsUpdate = true;
  }
  // swan boats on the city lake leave small V wakes as they paddle about
  const AFSW = [];
  function afSwanWake(i, x, z){
    if (!(game.gdt > 0) || game.state !== 'play') return; const p = AFSW[i] || (AFSW[i] = { x, z, t: Math.random() * 0.3 });
    const vx = (x - p.x) / game.gdt, vz = (z - p.z) / game.gdt; p.x = x; p.z = z;
    if ((p.t -= game.gdt) > 0) return; p.t = 0.3; const sp = Math.hypot(vx, vz); if (sp < 0.15 || sp > 15) return;
    const sh = vx / sp, ch = vz / sp;
    for (const sd of [-1, 1]) wtWake.emit(x - sh * 1.7 + ch * sd * 0.8, 0.1, z - ch * 1.7 - sh * sd * 0.8, ch * sd * 0.5, -sh * sd * 0.5, 0.7, 2.6, 4, 0.2);
  }

  // ---------- water sounds: engine muffled while floating, water sloshing round the hull, a splash going in ----------
  const AFS = { lp: null, ev: false, buf: null, sG: null, sBP: null, hG: null, fx: null, was: false, wasW: false, cd: 0 };
  function afsBuild(){
    const A = game.actx, g = v => { const n = A.createGain(); n.gain.value = v; return n; };
    AFS.buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = AFS.buf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++){ b = b * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = b; }
    const src = () => { const s = A.createBufferSource(); s.buffer = AFS.buf; s.loop = true; s.start(0, Math.random() * 2); return s; };
    AFS.lp = A.createBiquadFilter(); AFS.lp.type = 'lowpass'; AFS.lp.frequency.value = 20000; AFS.lp.Q.value = 0.6;
    game.engGain.disconnect(); game.engGain.connect(AFS.lp); toBus(AFS.lp, 0.07);
    AFS.sBP = A.createBiquadFilter(); AFS.sBP.type = 'bandpass'; AFS.sBP.frequency.value = 380; AFS.sBP.Q.value = 0.9; AFS.sG = g(0); src().connect(AFS.sBP); AFS.sBP.connect(AFS.sG); toBus(AFS.sG, 0.15);
    const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; AFS.hG = g(0); src().connect(hp); hp.connect(AFS.hG); toBus(AFS.hG, 0.1);
    AFS.fx = g(1); toBus(AFS.fx, 0.25);
  }
  function afsSplash(v){
    if (!game.actx || !AFS.fx || game.muted) return; const A = game.actx, t = A.currentTime;
    const s = A.createBufferSource(); s.buffer = AFS.buf; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.8);
    const g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 1.4, t + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    s.connect(f); f.connect(g); g.connect(AFS.fx); s.start(t, Math.random()); s.stop(t + 1.05);
    for (let k = 0; k < 4; k++){ const o = A.createOscillator(), og = A.createGain(), t1 = t + 0.12 + k * 0.07 + Math.random() * 0.05; o.type = 'sine';
      o.frequency.setValueAtTime(280 + Math.random() * 380, t1); o.frequency.exponentialRampToValueAtTime(90, t1 + 0.12);
      og.gain.setValueAtTime(0.0001, t1); og.gain.exponentialRampToValueAtTime(v * 0.12, t1 + 0.015); og.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.14);
      o.connect(og); og.connect(AFS.fx); o.start(t1); o.stop(t1 + 0.16); }
  }
  onHook('frame', (realDt) => {
    if (!game.actx || !game.engGain) return;
    if (!AFS.lp){ try { afsBuild(); } catch(e){ AFS.lp = { off: 1 }; return; } }
    if (AFS.lp.off) return;
    if (!AFS.ev && typeof QE !== 'undefined' && QE.evOut){ AFS.ev = true; try { QE.evOut.disconnect(); QE.evOut.connect(AFS.lp); } catch(e){} }
    const T = game.actx.currentTime, P = game.state === 'play' && game.player && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket, sp = P ? Math.abs(game.curSpeed) : 0;
    const fl = P && !!game.player.onWater, wade = P && !fl && game.player.surf === SURF.water;
    AFS.lp.frequency.setTargetAtTime(fl ? (game.player.spec.amphib ? 1600 : 520) : wade ? 3200 : 20000, T, 0.12);
    const sw = 0.55 + 0.45 * Math.sin(game.time * 1.3) * Math.sin(game.time * 0.47 + 1);
    AFS.sG.gain.setTargetAtTime(game.muted ? 0 : fl ? (0.05 + Math.min(0.09, sp * 0.004)) * sw : wade && sp > 1 ? Math.min(0.08, 0.02 + sp * 0.003) : 0, T, 0.15);
    AFS.sBP.frequency.setTargetAtTime(300 + sp * 14 + 90 * Math.sin(game.time * 0.9), T, 0.2);
    AFS.hG.gain.setTargetAtTime(game.muted ? 0 : (fl || wade) ? Math.min(0.05, sp * 0.0025) : 0, T, 0.15);
    if (fl && !AFS.was){ afsSplash(clamp(0.35 + sp * 0.02, 0.35, 0.9)); afBuzz(45); }
    if (wade && !AFS.wasW && sp > 6 && AFS.cd <= 0){ afsSplash(clamp(0.2 + sp * 0.012, 0.2, 0.6)); AFS.cd = 1.2; }
    AFS.cd -= realDt; AFS.was = fl; AFS.wasW = wade;
  });

  /* ---------- phone controls ---------- */
  const AFC = Object.assign({ steer: 'buttons', sens: 1, auto: false, haptic: true, size: 1, alpha: 0.8, ctx: true, upright: true, cal: 0 }, (() => { try { return JSON.parse(store.get('roadRiot.phoneCtl') || '{}') || {}; } catch(e){ return {}; } })());
  const afcSave = () => store.set('roadRiot.phoneCtl', JSON.stringify(AFC));
  let AFL = (() => { try { return JSON.parse(store.get('roadRiot.touchLayout') || '{}') || {}; } catch(e){ return {}; } })();
  const aflSave = () => store.set('roadRiot.touchLayout', JSON.stringify(AFL));
  function afBuzz(ms){ if (isTouch && AFC.haptic && navigator.vibrate) try { navigator.vibrate(ms); } catch(e){} }
  function afFovAdd(){ return isTouch && camera.aspect < 0.9 ? 16 : 0; }
  // where each button sits by default: [side, from that side to its middle, from the bottom to its middle, size] in px
  const AF_DEF = {
    land: { left: ['l', 64, 72, 82], right: ['l', 164, 72, 82], wheel: ['l', 118, 100, 170], horn: ['l', 56, 178, 52], zap: ['l', 150, 182, 52], down: ['l', 262, 64, 60], up: ['l', 262, 146, 60],
      gas: ['r', 68, 78, 96], brake: ['r', 178, 58, 74], hand: ['r', 168, 158, 64], nos: ['r', 70, 192, 64], use: ['r', 262, 120, 62], jgun: ['r', 160, 240, 68], jmis: ['r', 248, 200, 60], jgear: ['l', 222, 190, 52], lock: ['l', 56, 178, 52], hyper: ['l', 150, 182, 52] },
    port: { left: ['l', 56, 80, 84], right: ['l', 152, 80, 84], wheel: ['l', 104, 112, 174], horn: ['l', 50, 200, 54], zap: ['l', 140, 204, 54], down: ['l', 50, 286, 58], up: ['l', 140, 286, 58],
      gas: ['r', 62, 86, 98], brake: ['r', 164, 62, 76], hand: ['r', 158, 166, 66], nos: ['r', 62, 200, 66], use: ['r', 62, 300, 64], jgun: ['l', 214, 236, 66], jmis: ['l', 206, 320, 60], jgear: ['l', 116, 230, 58], lock: ['l', 50, 200, 54], hyper: ['l', 140, 204, 54] } };
  // the captain's view of the airliner: the buttons go below the screens and at the edges of the window. Side 't': from the right, just above the screens, or above the menu row there (its third number is not used). W: with the thumb wheel. free: how high the buttons reach, wide: the width they need
  const AF_POV = {
    land: { left: ['l', 58, 56, 80], right: ['l', 146, 56, 80], wheel: ['l', 96, 88, 150], down: ['l', 228, 44, 58], up: ['l', 294, 44, 58], jgear: ['l', 210, 126, 52], gas: ['r', 62, 58, 92], brake: ['r', 152, 48, 70], hand: ['r', 226, 44, 62], nos: ['t', 46, 0, 56], use: ['t', 110, 0, 56], free: 104, wide: 640 },
    port: { left: ['l', 50, 56, 76], right: ['l', 134, 56, 76], wheel: ['l', 74, 72, 130], down: ['l', 44, 134, 58], up: ['l', 110, 134, 58], gas: ['r', 58, 64, 92], brake: ['r', 144, 52, 70], hand: ['r', 46, 148, 64], nos: ['r', 114, 142, 58], use: ['r', 178, 140, 58], jgear: ['t', 40, 0, 54], free: 180, wide: 356, W: { down: ['l', 44, 172, 58], up: ['l', 110, 172, 58], free: 201 } } };
  let afDeck = null;
  const AF_LBL = { gas: 'GAS', brake: 'BRAKE', hand: 'DRIFT', nos: 'NOS', use: 'F', zap: 'ZAP', horn: 'HORN', jgun: 'JET GUN', jmis: 'MISSILE', jgear: 'WHEELS', lock: 'LOCK', hyper: 'HYPER' };
  const afOri = () => innerHeight > innerWidth ? 'port' : 'land';
  const afId = el => el.dataset.af || el.dataset.k || el.dataset.a || el.id || '?';
  // the thumb wheel, a horn, the tilt meter, and the tilt permission button (iPhones ask first)
  const afWheelEl = document.createElement('div'); afWheelEl.id = 'afWheel'; afWheelEl.dataset.af = 'wheel'; afWheelEl.setAttribute('aria-label', 'Steering wheel');
  afWheelEl.innerHTML = '<svg viewBox="-50 -50 100 100"><circle r="43" fill="rgba(16,10,30,.35)" stroke="rgba(255,255,255,.8)" stroke-width="7"/><path d="M-41 4H-12M12 4H41M0 15V42" stroke="rgba(255,255,255,.75)" stroke-width="8" stroke-linecap="round"/><circle cy="4" r="13" fill="rgba(255,255,255,.35)" stroke="rgba(255,255,255,.8)" stroke-width="3"/><rect x="-4" y="-50" width="8" height="12" rx="3" fill="#ff4fa3"/></svg>';
  const afHornEl = document.createElement('button'); afHornEl.dataset.af = 'horn'; afHornEl.className = 'ground-only'; afHornEl.textContent = 'HORN';
  { const g = document.querySelector('#touch .grp') || $('touch'); g.prepend(afWheelEl); g.append(afHornEl); }
  const afMeter = document.createElement('div'); afMeter.id = 'afTiltM'; afMeter.innerHTML = '<i></i><small>TILT · tap to level</small>'; $('touch').append(afMeter);
  const afAsk = document.createElement('button'); afAsk.id = 'afTiltAsk'; afAsk.className = 'btn primary'; afAsk.textContent = 'Tap to steer by tilting'; afAsk.hidden = true; document.body.append(afAsk);
  let afSafeB = 0; { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px)'; document.body.append(p); const cs = getComputedStyle(p); afSafeB = parseFloat(cs.paddingBottom) || 0; AFW.safeL = parseFloat(cs.paddingLeft) || 0; p.remove(); }
  // put every on-screen button where the player wants it (or the default spot), at the chosen size
  function afcApply(){
    if (!isTouch && !document.body.classList.contains('afEditing')) return;
    document.body.classList.add('afLay');
    const o = afOri(), W = innerWidth, H = innerHeight, L = AFL[o] || {}, V = afPovSet(o, W, H), D = V ? { ...AF_DEF[o], ...V } : AF_DEF[o], S = V ? V.S : AFC.size, put = V ? [[V.map.left + V.map.width / 2, V.map.top + V.map.height / 2, V.map.width / 2 - 3]] : []; let extra = 0, els = [...document.querySelectorAll('#touch button, #afWheel')];
    if (V){ const own = e => { const u = L[afId(e)]; return !u ? 2 : u.x != null ? 0 : 1; }; els.sort((a, b) => own(a) - own(b)); }   // the player's own places first, then the ones made bigger or smaller, then the rest: each keeps clear of those before it, and of the round map
    for (const el of els){
      const id = afId(el); let d = D[id];
      if (!d){ d = ['l', 56 + (extra % 2) * 92, (o === 'port' ? 380 : 250) + (extra >> 1) * 72, 56]; extra++; }   // buttons other groups add later
      const u = L[id] || {}, mine = V && L[id] && AF_DEF[o][id], sz = Math.max(V && !u.s ? 44 : 0, mine ? Math.round(mine[3] * AFC.size * (u.s || 1)) : Math.round(d[3] * S * (u.s || 1)));   // mine: a button the player changed keeps the size it has everywhere else
      let cx = u.x != null ? u.x * W : d[0] === 'l' ? d[1] * S + AFW.safeL : W - d[1] * S - AFW.safeL, cy = u.y != null ? u.y * H : d[0] === 't' ? afDeck.lim - 6 - V.lean - sz / 2 : H - d[2] * S - afSafeB;
      if (d[0] === 't' && u.x == null){ const m = V.map, r = m.width / 2; if (cy - sz / 2 < m.bottom && Math.hypot(W - AFW.safeL - 46 * S - m.left - r, cy - m.top - r) < r + sz / 2 + 1) cx -= W - m.left - AFW.safeL - 18; }   // a low screen: beside the round map, not on it
      cx = clamp(cx, sz / 2 + 2, W - sz / 2 - 2); cy = clamp(cy, sz / 2 + 2, H - sz / 2 - 2);
      if (V && V[id] && V.uses(id)){ if (u.x == null) [cx, cy] = afFree(put, cx, cy, sz / 2, W, H); put.push([cx, cy, sz / 2]); }
      if (V && id === 'use' && !V.mid && cx > W / 2 + 90) document.documentElement.style.setProperty('--povW', 2 * (cx - sz / 2 - 6 - W / 2) + 'px');   // the tip over the window stops before the F button
      el.style.left = (cx - sz / 2) + 'px'; el.style.top = (cy - sz / 2) + 'px'; el.style.width = el.style.height = sz + 'px';
      if (el.tagName === 'BUTTON') el.style.fontSize = Math.round(clamp(sz * 0.26, 12, 30)) + 'px';
    }
    document.documentElement.style.setProperty('--afA', AFC.alpha);
    document.body.classList.toggle('afUp', !!AFC.upright);
  }
  // the captain's view: the table of places, the size, and where the screens are. Everywhere else: null, and the page forgets it
  function afPovSet(o, W, H){
    const B = document.body, R = document.documentElement.style; if (!isTouch || !B.classList.contains('linerPov') || B.classList.contains('afEditing')){ if (afDeck){ afDeck = null; B.classList.remove('povTip'); for (const k of ['--povX', '--povW', '--povB', '--povT']) R.removeProperty(k); } return null; }
    const wh = AFC.steer === 'wheel', T = wh && AF_POV[o].W ? { ...AF_POV[o], ...AF_POV[o].W } : AF_POV[o], S = Math.min(AFC.size, (W - AFW.safeL * 2) / T.wide); lean = Math.max(W, H) > 900 ? W * 0.008 : 0; afDeck = LG.liner.fit(H, T.free * S + afSafeB + 7 + lean, o === 'port');   // lean: your head leans in a turn, so on a big screen the far ends of the dashboard dip a little
    // upright, the menu buttons lie in a row on the dark hood just above the screens, so the runway stays in sight; lim: messages and tips end above this. The tip goes between the screens and the buttons if there is room (povTip)
    const up = o === 'port'; afDeck.lim = afDeck.top - (up ? 54 : 0); R.setProperty('--povT', H - afDeck.top + 6 + 'px'); const low = T.free * S + afSafeB + 5; B.classList.toggle('povTip', up && W <= 520 && H - low - afDeck.bottom >= 44);
    // sideways, the one-line tip sits between the two groups of buttons, or over the window on a narrow phone
    const x0 = 323 * S + AFW.safeL + 8, x1 = W - 257 * S - AFW.safeL - 8, mid = x1 - x0 >= 190; R.setProperty('--povX', (mid ? (x0 + x1) / 2 : W / 2) + 'px'); R.setProperty('--povW', (mid ? x1 - x0 : W - 2 * (138 * S + AFW.safeL + 8)) + 'px'); R.setProperty('--povB', (up ? low : mid ? afSafeB + 8 : H - afDeck.top + 6) + 'px');
    return { ...T, S, mid, lean, map: $('minimap').getBoundingClientRect(), uses: id => wh ? id !== 'left' && id !== 'right' : id !== 'wheel' };
  }
  // the nearest free place for a round button: off the other buttons, off the screens and inside the picture
  function afFree(put, x, y, r, W, H){
    const hit = (a, b) => put.some(p => Math.hypot(p[0] - a, p[1] - b) < p[2] + r + 3); if (!hit(x, y)) return [x, y];
    for (const deck of [true, false]) for (let d = 8; d < 260; d += 8) for (let i = 0; i < 16; i++){ const a = x + Math.cos(i * Math.PI / 8) * d, b = y + Math.sin(i * Math.PI / 8) * d; if (a > r + 2 && b > r + 50 && a < W - r - 2 && b < H - r - 2 - afSafeB && !hit(a, b) && !(deck && b + r > afDeck.top && b - r < afDeck.bottom)) return [a, b]; }
    return [x, y];
  }
  addEventListener('resize', () => setTimeout(afcApply, 60)); addEventListener('orientationchange', () => setTimeout(afcApply, 300));
  new MutationObserver(() => afcApply()).observe($('touch'), { childList: true, subtree: true });
  // the top buttons work as soon as you touch them; when you let go, the phone also sends a click to whatever is there by then (the menu that just opened: FREE ROAM, and your plane was gone). That click is dropped
  if (isTouch){ let top = false; addEventListener('pointerdown', e => { top = !!(e.target.closest && e.target.closest('#tbar')); }, true); addEventListener('click', e => { if (top && e.detail && !(e.target.closest && e.target.closest('#tbar'))){ e.preventDefault(); e.stopPropagation(); } }, true); }

  // steering: thumb wheel (drag it), tilt (the phone is the wheel), or the arrow buttons
  const AFT = { on: false, raw: 0, sm: 0, wheel: 0, wid: null, wx: 0, lk: false, rk: false, gasAuto: false, ctxT: 0, seen: 0, asked: false, hornN: null, hornG: null };
  addEventListener('deviceorientation', e => {
    if (e.beta == null || e.gamma == null) return; AFT.on = true; AFT.seen = game.time;
    const R = Math.PI / 180, b = e.beta * R, g = e.gamma * R, gx = Math.sin(g) * Math.cos(b), gy = -Math.sin(b);
    const th = ((screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0)) * R;
    AFT.raw = Math.asin(clamp(Math.cos(th) * gx - Math.sin(th) * gy, -1, 1)) / R;   // how far the screen is turned like a steering wheel, in degrees
  });
  function afTiltPerm(then){
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then(r => { AFT.asked = true; if (r !== 'granted') banner('', 'Tilt needs motion access. Using the buttons for now.', 'var(--pink)'); if (then) then(); }).catch(() => { if (then) then(); });
    else if (then) then();
  }
  const afTiltVal = () => { const dz = 1.5, d = AFT.raw - (AFC.cal || 0), a = Math.max(0, Math.abs(d) - dz); return clamp(Math.sign(d) * a / (24 / AFC.sens), -1, 1); };
  afWheelEl.addEventListener('pointerdown', e => { if (document.body.classList.contains('afEditing')) return; e.preventDefault(); AFT.wid = e.pointerId; const r = afWheelEl.getBoundingClientRect(); AFT.wx = r.left + r.width / 2; AFT.wr = r.width / 2; afWheelMove(e); try { afWheelEl.setPointerCapture(e.pointerId); } catch(_){} });
  function afWheelMove(e){ if (e.pointerId !== AFT.wid) return; AFT.wheel = clamp((e.clientX - AFT.wx) / (AFT.wr * 0.7), -1, 1); }
  afWheelEl.addEventListener('pointermove', afWheelMove);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) afWheelEl.addEventListener(ev, e => { if (e.pointerId === AFT.wid){ AFT.wid = null; AFT.wheel = 0; } });
  afMeter.addEventListener('pointerdown', e => { e.preventDefault(); AFC.cal = AFT.raw; afcSave(); banner('', 'Tilt levelled: hold it like this to go straight', 'var(--cyan)'); });
  afAsk.addEventListener('click', () => afTiltPerm(() => { afAsk.hidden = true; }));
  // the horn: two notes together, like a real car horn
  afHornEl.addEventListener('pointerdown', e => { e.preventDefault(); afHorn(true); afHornEl.classList.add('on'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) afHornEl.addEventListener(ev, () => { afHorn(false); afHornEl.classList.remove('on'); });
  function afHorn(on){
    if (!game.actx || game.muted) return; const A = game.actx, T = A.currentTime;
    if (!AFT.hornG){ AFT.hornG = A.createGain(); AFT.hornG.gain.value = 0; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; AFT.hornG.connect(lp); toBus(lp, 0.12);
      for (const f of [392, 494]){ const o = A.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(AFT.hornG); o.start(); } }
    AFT.hornG.gain.setTargetAtTime(on ? 0.07 : 0, T, on ? 0.01 : 0.03);
    if (on) gameEvent('horn', { x: game.player ? game.player.x : 0, z: game.player ? game.player.z : 0 });
  }

  onHook('frame', (realDt) => {
    if (!isTouch) return;
    const play = game.state === 'play', B = document.body, car = play && game.player && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket;
    // steering by tilt or wheel turns into the same smooth steering a game controller gives
    const tiltOK = AFC.steer === 'tilt' && AFT.on && game.time - AFT.seen < 3;
    let st = null; if (play && !(PAD && PAD.on)){ if (tiltOK){ AFT.sm += (afTiltVal() - AFT.sm) * Math.min(1, realDt * 14); st = AFT.sm; } else if (AFC.steer === 'wheel') st = AFT.wheel; }
    if (st !== null){ game.padSteer = Math.abs(st) < 0.02 ? 0 : -st; const L = st < -0.35, R = st > 0.35; if (L !== AFT.lk){ keys.left = L; AFT.lk = L; } if (R !== AFT.rk){ keys.right = R; AFT.rk = R; } }
    else if (AFT.lk || AFT.rk || AFT.usedSt){ keys.left = keys.right = false; AFT.lk = AFT.rk = false; if (!(PAD && PAD.on)) game.padSteer = 0; }
    AFT.usedSt = st !== null;
    // auto gas: the car drives itself forward; hold BRAKE to slow down or reverse (off in drag races: you launch on green yourself)
    const autoOn = AFC.auto && car && !(typeof RX !== 'undefined' && RX.drag);
    if (autoOn){ keys.gas = !keys.brake; AFT.gasAuto = true; } else if (AFT.gasAuto){ AFT.gasAuto = false; const gb = document.querySelector('#touch [data-k=gas]'); keys.gas = !!(gb && gb.classList.contains('on')); }
    // which steering shows
    const wantWheel = AFC.steer === 'wheel', wantBtns = AFC.steer === 'buttons' || (AFC.steer === 'tilt' && !tiltOK);
    B.classList.toggle('afStW', wantWheel); B.classList.toggle('afStB', wantBtns); B.classList.toggle('afStT', AFC.steer === 'tilt' && tiltOK);
    afWheelEl.querySelector('svg').style.transform = `rotate(${AFT.wheel * 100}deg)`;
    if (AFC.steer === 'tilt' && tiltOK){ const m = afMeter.firstChild; m.style.left = (50 + AFT.sm * 46) + '%'; }
    afAsk.hidden = !(play && AFC.steer === 'tilt' && !AFT.on && !AFT.asked && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function');
    // smart buttons: only the ones that make sense right now, with the right words on them
    if ((AFT.ctxT -= realDt) > 0) return; AFT.ctxT = 0.15;
    const q = id => document.querySelector(`#touch [data-k="${id}"], #touch [data-a="${id}"], #touch [data-af="${id}"]`), sm = AFC.ctx && !B.classList.contains('afEditing');
    const sp = Math.abs(game.curSpeed || 0), foot = !!game.onFoot, fly = !!game.inPlane, P = game.inPlane, sea = !P ? '' : P.acKind === 'boat' ? P.kind : P.acKind === 'dive' || P.acKind === 'deck' ? P.acKind : '', walk = game.inSurface && game.surf && game.surf.walk || '', own = game.inSpace && !game.inSurface;   // boats and diving (src/features/sea) use these buttons too
    const vis = { use: !sm || foot || own || game.inSurface || !!game.nearMark || sp < 7 || fly, nos: !sm || foot || fly || own || game.inSurface || !car || game.nos > 0.25, hand: !sm || !fly || !P.acKind || P.acKind === 'liner' || sea === 'jet' || sea === 'fish' || sea === 'dive', horn: !sm || car, zap: !sea && !walk && !own };
    for (const id in vis){ const el = q(id); if (el) el.classList.toggle('afHide', !vis[id]); }
    const lbl = { gas: foot || walk || sea === 'deck' ? 'GO' : sea === 'dive' ? 'SWIM' : 'GAS', brake: foot || walk || sea === 'deck' || sea === 'dive' ? 'BACK' : P && P.acKind === 'liner' ? 'SLOW' : 'BRAKE', hand: own ? 'FIRE' : sea === 'dive' || walk === 'float' ? 'UP' : sea === 'fish' ? 'NET' : foot || walk || game.inSurface || sea === 'jet' ? 'JUMP' : P && !P.acKind ? 'AIR BRAKE' : P && P.acKind === 'liner' ? 'BRAKES' : 'DRIFT', nos: own ? 'WARP' : sea === 'dive' || walk === 'float' ? 'DOWN' : foot || walk || sea === 'deck' ? 'RUN' : fly ? 'BOOST' : 'NOS' };
    for (const id in lbl){ const el = q(id); if (el && el.textContent !== lbl[id]) el.textContent = lbl[id]; }
    B.classList.toggle('afAuto', !!AFC.auto && !!car);
  });
  // a buzz on crashes (phones that can)
  wrap('damageCar', _dc => function(c, amt){ const r = _dc.apply(this, arguments); if (c === game.player && !game.onFoot && amt > 0.015 && (AFT.bz || 0) < game.time){ AFT.bz = game.time + 0.25; afBuzz(amt > 0.06 ? 90 : 35); } return r; });

  // ---------- the button editor: drag buttons, make them bigger or smaller, reset ----------
  const AFE = { sel: null, id: null, drag: null };
  function afEdOpen(){
    game.state = 'afedit'; $('menu').hidden = true; $('touch').hidden = false; document.body.classList.add('afEditing'); $('afEd').hidden = false; afcApply(); afEdSel(null);
  }
  function afEdClose(){ document.body.classList.remove('afEditing'); $('afEd').hidden = true; afEdSel(null); openMenu(); if (!isTouch){ document.body.classList.remove('afLay'); } else afcApply(); }
  function afEdSel(el){ if (AFE.sel) AFE.sel.classList.remove('afSel'); AFE.sel = el; if (el) el.classList.add('afSel'); $('afEdWho').textContent = el ? (AF_LBL[afId(el)] || afId(el).toUpperCase()) : 'Tap a button'; }
  addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('afEditing')) return; const el = e.target.closest && e.target.closest('#touch button, #afWheel'); if (!el) return;
    e.preventDefault(); e.stopPropagation(); afEdSel(el); const r = el.getBoundingClientRect(); AFE.drag = { id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) };
  }, true);
  addEventListener('pointermove', e => {
    const D = AFE.drag; if (!D || D.id !== e.pointerId || !AFE.sel) return; e.preventDefault();
    const o = afOri(), L = AFL[o] || (AFL[o] = {}), id = afId(AFE.sel), u = L[id] || (L[id] = {});
    u.x = clamp((e.clientX - D.dx) / innerWidth, 0, 1); u.y = clamp((e.clientY - D.dy) / innerHeight, 0, 1); afcApply();
  }, true);
  addEventListener('pointerup', e => { if (AFE.drag && AFE.drag.id === e.pointerId){ AFE.drag = null; aflSave(); } }, true);
  function afEdSize(k){ if (!AFE.sel) return; const o = afOri(), L = AFL[o] || (AFL[o] = {}), id = afId(AFE.sel), u = L[id] || (L[id] = {}); u.s = clamp((u.s || 1) * k, 0.6, 1.8); aflSave(); afcApply(); }

  // ---------- Settings → Phone controls ----------
  {
    const sec = document.createElement('div'); sec.id = 'afSet';
    sec.innerHTML = `<div class="slotsHead">Phone controls<small id="afNote"></small></div>
    <div class="afRow"><span>Steering</span><span class="afSeg"><button class="btn" data-st="buttons">Buttons</button><button class="btn" data-st="wheel">Wheel</button><button class="btn" data-st="tilt">Tilt</button></span></div>
    <div class="krow" id="afTiltRow"><span>Tilt strength <b id="afSensV"></b> <small id="afTiltNow"></small></span><input id="afSens" type="range" min="0.4" max="2.2" step="0.1"></div>
    <div class="row afBtns" id="afTiltBtns"><button class="btn" id="afLevel">Level here (hold it how you like)</button></div>
    <div class="krow"><span>Button size <b id="afSizeV"></b></span><input id="afSize" type="range" min="0.75" max="1.5" step="0.05"></div>
    <div class="krow"><span>See-through <b id="afAlphaV"></b></span><input id="afAlpha" type="range" min="0.3" max="1" step="0.05"></div>
    <div class="row afBtns"><button class="btn" id="afAuto"></button><button class="btn" id="afBuzz"></button><button class="btn" id="afCtx"></button><button class="btn" id="afUpr"></button></div>
    <div class="row afBtns"><button class="btn primary" id="afEdit">Move buttons</button><button class="btn" id="afReset">Reset buttons</button></div>`;
    $('setSec').append(sec);
    sec.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { AFC.steer = b.dataset.st; afcSave(); if (afDeck) afcApply(); if (AFC.steer === 'tilt') afTiltPerm(() => { AFT.asked = true; afcRender(); }); afcRender(); });
    $('afSens').oninput = () => { AFC.sens = +$('afSens').value; afcSave(); afcRender(); };
    $('afSize').oninput = () => { AFC.size = +$('afSize').value; afcSave(); afcRender(); afcApply(); };
    $('afAlpha').oninput = () => { AFC.alpha = +$('afAlpha').value; afcSave(); afcRender(); afcApply(); };
    $('afLevel').onclick = () => afTiltPerm(() => { AFC.cal = AFT.raw; afcSave(); afcRender(); banner('', 'Tilt levelled', 'var(--cyan)'); });
    $('afAuto').onclick = () => { AFC.auto = !AFC.auto; afcSave(); afcRender(); };
    $('afBuzz').onclick = () => { AFC.haptic = !AFC.haptic; afcSave(); afcRender(); afBuzz(40); };
    $('afCtx').onclick = () => { AFC.ctx = !AFC.ctx; afcSave(); afcRender(); };
    $('afUpr').onclick = () => { AFC.upright = !AFC.upright; afcSave(); afcRender(); afcApply(); };
    $('afEdit').onclick = () => afEdOpen();
    $('afReset').onclick = () => { AFL = {}; aflSave(); afcApply(); banner('', 'Buttons are back where they started', 'var(--cyan)'); };
    $('afEdMinus').onclick = () => afEdSize(1 / 1.12); $('afEdPlus').onclick = () => afEdSize(1.12);
    $('afEdReset').onclick = () => { AFL[afOri()] = {}; aflSave(); afcApply(); };
    $('afEdDone').onclick = () => afEdClose();
  }
  function afcRender(){
    if (!$('afSet')) return;
    $('afNote').textContent = isTouch ? 'Drive the way that feels best for your thumbs.' : 'These are for phones and tablets. On a computer you drive with the keyboard (see Controls).';
    document.querySelectorAll('#afSet [data-st]').forEach(b => b.classList.toggle('primary', b.dataset.st === AFC.steer));
    $('afTiltRow').hidden = $('afTiltBtns').hidden = AFC.steer !== 'tilt';
    $('afSens').value = AFC.sens; $('afSensV').textContent = Math.round(AFC.sens * 100) + '%';
    $('afTiltNow').textContent = AFT.on ? '· now ' + Math.round(AFT.raw - (AFC.cal || 0)) + '°' : isTouch ? '· waiting for the tilt sensor' : '';
    $('afSize').value = AFC.size; $('afSizeV').textContent = Math.round(AFC.size * 100) + '%';
    $('afAlpha').value = AFC.alpha; $('afAlphaV').textContent = Math.round(AFC.alpha * 100) + '%';
    $('afAuto').textContent = 'Auto gas: ' + (AFC.auto ? 'On' : 'Off');
    $('afBuzz').textContent = 'Buzz on crashes: ' + (AFC.haptic ? 'On' : 'Off') + (navigator.vibrate ? '' : ' (not on this device)');
    $('afCtx').textContent = 'Smart buttons: ' + (AFC.ctx ? 'On' : 'Off');
    $('afUpr').textContent = 'Play upright too: ' + (AFC.upright ? 'On' : 'Off');
  }
  wrap('renderSettings', _rs => function(){ _rs.apply(this, arguments); afcRender(); });
  setInterval(() => { if (!$('setSec').hidden && AFC.steer === 'tilt') afcRender(); }, 400);
  afcApply();
}
