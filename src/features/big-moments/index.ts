// @ts-nocheck — converted from src/legacy/660-AN-big-moments.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, COLLIDE_FNS, GROUND_BOXES, GROUND_FNS, RAISED_TESTS, ST, TP, clamp, fmtR, game, gameEvent, keys, lerp, onHook } from '@core';

/** boots exactly where src/legacy/660-AN-big-moments.js used to run (src/modules/index.ts) */
export const slot = '660-AN-big-moments';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AN: any;   // read by the smoke test (__ev)
  }
}

export function init(): void {
  const { GFX_HIGH, HDR, scene, camera, ROADS, groundUni, refl, neonMats, groundAt, lampHeadMat, lampPoolMat,
    makeLabel, makeBeacon, UP, makeCar, freeObj, CARS, paintGeo, mergeColored, makePerson, collideBox, COLORS,
    persist, focus, SHIRTS, cine, playCine, arrow, setWind, env, strike, noiseBuffer, toBus, blip, banner, addCash,
    setHeat, inBuilding, placePlayer, startMode, resume, mergeGeos, addStyle, emitSpray, emitSparks, keyCode,
    playerLevel, addXP, FX, inCar, FL, festCleanup, OVIS, RX, AC, ahRaceOn } = LG;
  provide({ get AN(){ return AN; } });
  // ---
  /*@@JS_AN@@*/
  /* ===== group AN: Big moments — four spectacular set pieces (runaway train, lift-bridge jump, flood escape, cyclone night) =====
     Each one is a scripted-but-playable event of a minute or two: a cinematic intro (playCine), its own camera moments and
     slow motion, sound, a reward, and a best time. They are replayed from the "Big moments" tile in Places and unlock one by
     one (finish the one before, or reach its level). Every event saves the sky, rain, wind and the bits of the world it
     borrows (the countryside train, street lamps) and puts them back exactly when it ends. Story code can start one with
     window.anStart(id, { story: true, done: ok => ... }); window.AN_LIST lists them. Nothing here runs during races. */
  const AN = { cur: null, slow: 1, slowT: 0, snd: null, vis: 0 };
  const anSave = () => { const s = game.save.anBig || (game.save.anBig = {}); if (!s.done) s.done = {}; if (!s.best) s.best = {}; return s; };
  const AN_DEFS = [
    { id: 'train', name: 'Runaway Train', ic: 'truck', place: 'Pudur railway line', desc: 'A goods train has no brakes! Catch it and pass the brake key to the driver.', lvl: 1, pay: 15000, xp: 600, limit: 150 },
    { id: 'bridge', name: 'Lift-Bridge Jump', ic: 'ramp', place: 'Kattur Gorge', desc: 'The lift bridge is opening over the gorge. Gun it and jump the gap!', lvl: 3, pay: 18000, xp: 700, limit: 120 },
    { id: 'flood', name: 'Flood Escape', ic: 'rain', place: 'South Chennai', desc: 'A sudden flood! Rescue a family and race them to high ground.', lvl: 5, pay: 22000, xp: 850, limit: 170 },
    { id: 'cyclone', name: 'Cyclone Night', ic: 'bolt', place: 'Chennai, at night', desc: 'A cyclone hits the city. Rush medicine to the hospital through the storm.', lvl: 7, pay: 30000, xp: 1100, limit: 200 },
  ];
  const anUnlocked = i => i === 0 || !!anSave().done[AN_DEFS[i - 1].id] || playerLevel() >= AN_DEFS[i].lvl;
  const anMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const anGlowMat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(HDR) });
  const anBox = (w, h, d, x, y, z, col) => paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
  const anCyl = (r1, r2, h, x, y, z, col, n) => paintGeo(new THREE.CylinderGeometry(r1, r2, h, n || 8).translate(x, y, z), col);
  // our own arrow and beacon (the game's arrow belongs to missions and waypoints)
  const anArrowMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const anArrow = arrow.clone(true); anArrow.traverse(o => { if (o.isMesh) o.material = anArrowMat; }); anArrow.visible = false; scene.add(anArrow);
  const anBeacon = makeBeacon(0xffd166, 'GOAL'); anBeacon.visible = false;
  function anPoint(x, z){ const f = focus(); anArrow.visible = true; anArrow.position.set(f.x, (f.y || 0) + (game.onFoot ? 3 : 4.2) + Math.sin(game.time * 4) * .15, f.z); anArrow.rotation.y = Math.atan2(x - f.x, z - f.z); }
  function anGoal(x, z, y, label, col){ anBeacon.position.set(x, y || 0, z); anBeacon.visible = true; const c = col || 0xffd166; anBeacon.userData.ring.material.color.setHex(c); anBeacon.userData.beam.material.color.setHex(c);
    if (anBeacon.userData.label){ anBeacon.remove(anBeacon.userData.label); freeObj(anBeacon.userData.label); } const l = makeLabel(label, '#' + new THREE.Color(c).getHexString()); l.position.y = 9; anBeacon.add(l); anBeacon.userData.label = l; }
  // a scripted camera for a few seconds: fn(t) gives [camera position, look-at point]
  function anShot(dur, fn){ let t = 0; const f = realDt => { t += realDt; if (t > dur || !AN.cur){ if (game.camShot === f) game.camShot = null; return false; } const r = fn(t); if (!r){ if (game.camShot === f) game.camShot = null; return false; } camera.position.copy(r[0]); camera.lookAt(r[1]); return true; }; f.an = true; game.camShot = f; return f; }
  const anV = (x, y, z) => new THREE.Vector3(x, y, z);
  function anSlow(k, realSec){ AN.slow = k; AN.slowT = realSec; }
  // one looping noise voice for rumble / wind / rushing water
  function anLoop(type){ if (!game.actx) return null; if (AN.snd) return AN.snd; const s = game.actx.createBufferSource(); s.buffer = noiseBuffer(); s.loop = true; const f = game.actx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = 300; f.Q.value = 0.8; const g = game.actx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); toBus(g); s.start(); return AN.snd = { s, f, g }; }
  function anLoopSet(freq, vol, q){ const S = anLoop(); if (!S) return; const t = game.actx.currentTime; S.f.frequency.setTargetAtTime(Math.max(20, freq), t, 0.12); S.g.gain.setTargetAtTime(game.muted ? 0 : clamp(vol, 0, 1), t, 0.15); if (q) S.f.Q.value = q; }
  function anLoopStop(){ const S = AN.snd; if (!S) return; AN.snd = null; try { S.g.gain.setTargetAtTime(0, game.actx.currentTime, 0.2); setTimeout(() => { try { S.s.stop(); S.g.disconnect(); } catch(e){} }, 900); } catch(e){} }
  const anSfx = (n, v, r) => { try { if (typeof LG.HFX !== 'undefined' && LG.HFX.sfx) LG.HFX.sfx(n, v, 0, r); } catch(e){} };
  const anHorn = () => { blip(392, .55, 'square'); setTimeout(() => blip(330, .8, 'square'), 600); };
  const anSpeed = () => game.player ? Math.hypot(game.player.vx, game.player.vz) : 0;
  const anMMSS = t => Math.floor(t / 60) + ':' + String(Math.round(t) % 60).padStart(2, '0');
  function anObj(t){ $('anObj').textContent = t; }
  function anBar(k){ const b = $('anBar'); b.hidden = k == null; if (k != null) $('anBarIn').style.width = Math.round(clamp(k, 0, 1) * 100) + '%'; }

  /* ---------------- 1. Runaway Train: the Pudur line (group L's countryside railway) ---------------- */
  const SP = {};
  SP.train = (() => {
    const R = LG.LX.RAIL, T = LG.LX.TRAIN, LC = LG.LX.LC;
    const at = (t, lat) => ({ x: R.ax + R.ux * t + R.uz * lat, z: R.az + R.uz * t - R.ux * lat });
    const ry = t => lerp(R.ya, R.yb, clamp(t / R.len, 0, 1));
    const S2 = LG.LX.S2, START = 360, STOP = 112, FAIL = 178;
    let parked = null, key = null, lab = null;
    return {
      setup(E){
        E.saveT = { t: T.t, dir: T.dir, v: T.v, wait: T.wait, horn: T.horn };
        E.tt = R.len - 50; E.v = 2.5; E.k = 0; E.horn = 2; E.side = 1;
        T.dir = -1; T.wait = 1e9; T.t = E.tt;
        if (!parked){ parked = new THREE.Mesh(T.mesh.geometry, T.mesh.material); parked.rotation.copy(T.mesh.rotation); scene.add(parked);
          key = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), anGlowMat(0xffd166)); scene.add(key);
          lab = makeLabel('DRIVER', '#ffd166', 9); scene.add(lab); }
        const p = at(62, 0); parked.position.set(p.x, ry(62) + 0.26, p.z); parked.visible = true; key.visible = false; lab.visible = true;
        const i = START, j = START - 6; placePlayer(S2.x[i], S2.z[i], Math.atan2(S2.x[j] - S2.x[i], S2.z[j] - S2.z[i]));
        anShot(12, t => { const c = at(E.tt - 60 + t * 2, 26), y = ry(E.tt); return [anV(c.x, y + 7, c.z), anV(T.mesh.position.x, y + 3, T.mesh.position.z)]; });
      },
      intro: () => [['Station master', 'Help! A goods train at Kadalur rolled away. Its brakes are stuck!', '#ffd166'],
        ['Station master', 'A passenger train is waiting at Pudur Road station. Take this brake key to the driver!', '#ffd166'],
        ['You', 'Catch a train? Easy!', '#5ef2ff', 'close']],
      go(E){ banner('RUNAWAY TRAIN!', 'Drive beside the engine to pass the key', 'var(--gold)'); anHorn(); },
      tick(E, dt, speed){
        const f = focus();
        // the train: speeds up downhill, brakes hard once the driver has the key
        if (E.phase === 'go') E.v = Math.min(17, E.v + 0.45 * dt);
        else if (E.phase === 'brake' || E.phase === 'fail'){ const front = E.tt - T.half, dec = Math.max(E.phase === 'fail' ? 3 : 1.8, E.v * E.v / (2 * Math.max(6, front - STOP)));
          E.v = Math.max(0, E.v - dec * dt);
          if (E.v > 0.5 && Math.random() < 0.6){ const c = at(E.tt - 37 + (Math.random() - 0.5) * 80, (Math.random() < 0.5 ? 1 : -1) * 1.3); emitSparks(c.x, ry(E.tt) + 0.5, c.z, 2); } }
        else E.v = Math.max(E.v, 2.5);
        E.tt -= E.v * dt; T.t = E.tt;
        const y = ry(E.tt); T.mesh.position.set(R.ax + R.ux * E.tt, y + 0.26, R.az + R.uz * E.tt); T.mesh.visible = true;
        // the level crossing shuts while the train is near it
        const shut = Math.abs(R.cross.t - E.tt) < T.half + 90;
        LC.shut = clamp(LC.shut + (shut ? 0.8 : -0.5) * dt, 0, 1); for (const b of LC.booms) b.rotation.z = (1 - LC.shut) * 1.45;
        const cab = at(E.tt - 37, 0); lab.position.set(cab.x, y + 7.5, cab.z);
        const d = Math.hypot(f.x - cab.x, f.z - cab.z);
        anLoopSet(70 + E.v * 5, clamp(1 - d / 450, 0, 1) * 0.55 * Math.min(1, E.v / 6 + 0.2), 1.2);
        if (E.v > 6 && (E.horn -= dt) <= 0){ E.horn = 7; if (d < 600) anHorn(); }
        const front = E.tt - T.half;
        if (E.phase === 'go'){
          const dx = f.x - R.ax, dz = f.z - R.az, ft = dx * R.ux + dz * R.uz, lat = dx * R.uz - dz * R.ux, along = ft - (E.tt - 37);
          const near = !game.onFoot && Math.abs(along) < 8 && Math.abs(lat) > 3 && Math.abs(lat) < 11;
          E.k = clamp(E.k + (near ? dt / 2.4 : -dt * 0.35), 0, 1); if (near) E.side = Math.sign(lat) || 1;
          anBar(E.k > 0 ? E.k : null);
          if (near && Math.random() < dt * 3) blip(700 + E.k * 600, .05, 'triangle');
          const tgt = at(E.tt - 37, (Math.abs(lat) > 2 ? Math.sign(lat) : 1) * 7); anPoint(tgt.x, tgt.z);
          anObj(game.onFoot ? 'Get back in your car!' : near ? 'Hold steady beside the engine…' : d > 60 ? `Catch the runaway train · ${Math.round(d)} m` : 'Drive right beside the engine cab');
          if (E.k >= 1){
            E.phase = 'brake'; anBar(null); key.visible = true; E.keyT = 0; anArrow.visible = false;
            banner('GOT THE KEY!', 'The driver is braking!', 'var(--gold)'); blip(880, .2, 'triangle'); setTimeout(() => blip(1320, .25, 'triangle'), 140);
            anSfx('screech', 0.9, 0.7); anSlow(0.4, 1.6);
            const stopAt = Math.max(STOP, front - E.v * E.v / (2 * Math.max(1.8, E.v * E.v / (2 * Math.max(6, front - STOP))))), cp = at(stopAt - 28, 9 * E.side);
            anShot(1.8, () => { const c = at(E.tt - 37, 0), off = at(E.tt - 37 + 14, 13 * E.side); return [anV(off.x, y + 3.2, off.z), anV((c.x + game.player.x) / 2, y + 2.2, (c.z + game.player.z) / 2)]; });
            setTimeout(() => { if (AN.cur === E) anShot(6, () => [anV(cp.x, ry(stopAt) + 2.2, cp.z), anV(T.mesh.position.x - R.ux * T.half * 0.8, ry(E.tt) + 2.5, T.mesh.position.z - R.uz * T.half * 0.8)]); }, 1800);
          }
          if (front < FAIL){ E.phase = 'fail'; anBar(null); anArrow.visible = false; E.failT = 0; banner('TOO LATE!', 'The signalman switched the points just in time', 'var(--pink)'); anSfx('screech', 0.8, 0.8); }
        } else if (E.phase === 'brake'){
          if (key.visible){ E.keyT += dt; const k = Math.min(1, E.keyT / 0.9), c = at(E.tt - 37, 1.2 * E.side); key.position.set(lerp(game.player.x, c.x, k), lerp((game.player.y || 0) + 1.5, y + 3, k) + Math.sin(k * Math.PI) * 3, lerp(game.player.z, c.z, k)); key.rotation.y += dt * 8; if (k >= 1) key.visible = false; }
          anObj(E.v > 0.3 ? `Braking… ${Math.round(E.v * 3.6)} km/h` : 'Stopped!');
          if (E.v <= 0 && !E.endT){ E.endT = 1; lab.visible = false; anSfx('cheer', 0.8); playCine([['Train driver', 'Phew! Stopped just in time. Thank you, superstar!', '#ffd166', { shot: 'orbit', at: { x: T.mesh.position.x, z: T.mesh.position.z, y: ry(E.tt) } }]], () => anEnd(true, 'The train stopped safely')); }
        } else if (E.phase === 'fail'){ E.failT += dt; anObj('The train missed the station'); if (E.failT > 3) anEnd(false, 'Pass the key before the station!'); }
      },
      clean(E){ T.t = E.saveT.t; T.dir = E.saveT.dir; T.v = E.saveT.v; T.wait = E.saveT.wait; T.horn = E.saveT.horn; if (parked){ parked.visible = false; key.visible = false; lab.visible = false; } },
    };
  })();

  /* ---------------- 2. Lift-Bridge Jump: the Kattur Gorge bascule bridge (new, permanent) ---------------- */
  const ANB = (() => {
    // rebuild the countryside river's curve (group L) to sit the bridge across it where it runs through a deep gorge
    const pts = [[-2640, 2060], [-2450, 2110], [-2250, 2160], [-2020, 2120], [-1800, 2215], [-1560, 2290], [-1390, 2340]];
    const cv = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), P = cv.getSpacedPoints(Math.ceil(cv.getLength() / 5));
    let bi = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.abs(p.x + 2075); if (d < bd){ bd = d; bi = i; } });
    const tx = P[bi + 2].x - P[bi - 2].x, tz = P[bi + 2].z - P[bi - 2].z, tl = Math.hypot(tx, tz);
    const B = { cx: P[bi].x, cz: P[bi].z, ux: -tz / tl, uz: tx / tl, hw: 5.2, LEAF: 30, FIX: 46, RAMP: 82, a: 0, gate: 0, flash: 0, built: false, rx: tx / tl, rz: tz / tl };
    B.wx = B.uz; B.wz = -B.ux;   // across the deck
    B.Y = 0; B.gE = [0, 0];
    // the deck height along the bridge (s from the middle), or undefined where there is no deck (the gap, or past the ends)
    B.h = s => {
      const a = Math.abs(s);
      if (a > B.RAMP) return undefined;
      if (a > B.FIX){ const k = (B.RAMP - a) / (B.RAMP - B.FIX); return lerp(B.gE[s > 0 ? 1 : 0], B.Y, k * k * (3 - 2 * k)); }
      if (a > B.LEAF) return B.Y;
      const d = B.LEAF - a;   // how far out along the leaf from its hinge
      if (d > B.LEAF * Math.cos(B.a) + 0.01) return undefined;   // the gap between the lifted tips
      return B.Y + d * Math.tan(B.a);
    };
    B.sw = (x, z) => { const dx = x - B.cx, dz = z - B.cz; return [dx * B.ux + dz * B.uz, dx * B.wx + dz * B.wz]; };
    B.pt = (s, w) => ({ x: B.cx + B.ux * s + B.wx * (w || 0), z: B.cz + B.uz * s + B.wz * (w || 0) });
    const gAt = s => { const p = B.pt(s); return groundAt(p.x, p.z); };
    B.Y = Math.max(gAt(-(B.FIX + 2)), gAt(B.FIX + 2)) + 0.7; B.gE = [gAt(-B.RAMP) - 0.05, gAt(B.RAMP) - 0.05];
    return B;
  })();
  const inANB = (x, z) => { const B = ANB; if (Math.abs(x - B.cx) > 90 || Math.abs(z - B.cz) > 90) return false; const [s, w] = B.sw(x, z); return Math.abs(s) <= B.RAMP && Math.abs(w) <= B.hw; };
  GROUND_FNS.unshift((x, z, y) => { if (!inANB(x, z)) return undefined; const [s] = ANB.sw(x, z), h = ANB.h(s); if (h === undefined) return undefined; return y === undefined || y > h - 1.6 ? h : undefined; });
  RAISED_TESTS.push(inANB);
  GROUND_BOXES.push([ANB.cx - 90, ANB.cz - 90, ANB.cx + 90, ANB.cz + 90]);
  AREAS.push({ name: 'Kattur Lift Bridge', sub: 'A bascule bridge over Kattur Gorge', x: ANB.cx, z: ANB.cz, r: 70 });
  TP.liftbridge = [ANB.pt(120).x, ANB.pt(120).z, Math.atan2(-ANB.ux, -ANB.uz)];
  // the bridge itself: stone piers down into the gorge, steel towers with red lamps, fixed decks, ramps, two lifting leaves
  {
    const B = ANB, grp = new THREE.Group(); grp.position.set(B.cx, 0, B.cz); grp.rotation.y = Math.atan2(B.ux, B.uz); scene.add(grp);   // local +z = along the bridge, +x = across (−w)
    const parts = [], Y = B.Y, STEEL = 0x2f6f8f, STONE = 0x9a8a78, DECK = 0x4a4a52, YEL = 0xf2c14e;
    for (const sd of [-1, 1]){
      const sh = sd * (B.LEAF + 1.5);
      // a stone pier at each hinge, from deck level down to the gorge floor
      const gy = groundAt(B.pt(sh).x, B.pt(sh).z, -50); parts.push(anBox(12.5, Y - gy + 3, 4, 0, (Y + gy) / 2 - 1.5, sh, STONE));
      // the machinery houses and steel towers either side of the deck, joined by a beam overhead
      for (const w of [-1, 1]){ parts.push(anBox(1.6, 13, 1.6, w * 6.6, Y + 6.5, sd * (B.LEAF + 3), STEEL), anBox(1.6, 13, 1.6, w * 6.6, Y + 6.5, sd * (B.LEAF + 9), STEEL), anBox(1.2, 1.2, 7.6, w * 6.6, Y + 12.4, sd * (B.LEAF + 6), STEEL), anBox(0.4, 9, 0.4, w * 6.6, Y + 7.5, sd * (B.LEAF + 6), STEEL));
        parts.push(anBox(3, 3.2, 5, w * 8.6, Y + 1.6, sd * (B.LEAF + 6), 0xc8b89a), anBox(3.2, 0.4, 5.2, w * 8.6, Y + 3.4, sd * (B.LEAF + 6), 0x8a3a2a)); }
      parts.push(anBox(14.8, 1.2, 1.2, 0, Y + 12.4, sd * (B.LEAF + 3), STEEL), anBox(14.8, 1.2, 1.2, 0, Y + 12.4, sd * (B.LEAF + 9), STEEL));
      // the fixed deck between the hinge and the bank, with kerbs
      parts.push(anBox(B.hw * 2, 0.7, B.FIX - B.LEAF, 0, Y - 0.36, sd * (B.LEAF + B.FIX) / 2, DECK), anBox(0.4, 0.9, B.FIX - B.LEAF, B.hw, Y + 0.1, sd * (B.LEAF + B.FIX) / 2, 0xd8d8d0), anBox(0.4, 0.9, B.FIX - B.LEAF, -B.hw, Y + 0.1, sd * (B.LEAF + B.FIX) / 2, 0xd8d8d0));
      // a sign on the tower beam
    }
    // the ramps: strips that follow the deck height down to the ground, with low walls
    { const pos = [], col = [], c1 = new THREE.Color(DECK), c2 = new THREE.Color(0xbdbdb5);
      const quad = (a, b, c, d, cc) => { for (const p of [a, b, c, a, c, d]){ pos.push(p[0], p[1], p[2]); col.push(cc.r, cc.g, cc.b); } };
      for (const sd of [-1, 1]) for (let s = B.FIX; s < B.RAMP; s += 2){ const s2 = Math.min(B.RAMP, s + 2), h1 = B.h(sd * s) + 0.02, h2 = B.h(sd * s2) + 0.02, z1 = sd * s, z2 = sd * s2;
        if (sd > 0){ quad([-B.hw, h1, z1], [-B.hw, h2, z2], [B.hw, h2, z2], [B.hw, h1, z1], c1); } else { quad([B.hw, h1, z1], [B.hw, h2, z2], [-B.hw, h2, z2], [-B.hw, h1, z1], c1); }
        for (const w of [-B.hw, B.hw]){ quad([w, h1 - 3, z1], [w, h2 - 3, z2], [w, h2 + 0.6, z2], [w, h1 + 0.6, z1], c2); quad([w, h1 + 0.6, z1], [w, h2 + 0.6, z2], [w, h2 - 3, z2], [w, h1 - 3, z1], c2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); parts.push(g); }
    const stat = new THREE.Mesh(mergeColored(parts), anMat); stat.castShadow = GFX_HIGH; stat.receiveShadow = true; grp.add(stat);
    // the two leaves: each hinges at its pier and lifts its tip toward the sky
    const leafGeo = mergeColored([anBox(B.hw * 2, 0.8, B.LEAF, 0, -0.4, B.LEAF / 2, DECK), anBox(0.35, 1.0, B.LEAF, B.hw - 0.2, 0.3, B.LEAF / 2, STEEL), anBox(0.35, 1.0, B.LEAF, -B.hw + 0.2, 0.3, B.LEAF / 2, STEEL),
      anBox(B.hw * 2, 1.6, 1.2, 0, -1.4, B.LEAF / 2, STEEL), anBox(B.hw * 2, 1.6, 1.2, 0, -1.4, 4, STEEL),
      ...[...Array(5)].map((_, k) => anBox(B.hw * 2 / 5 - 0.1, 0.05, 0.9, -B.hw + B.hw / 5 + k * B.hw * 2 / 5, 0.03, B.LEAF - 0.6, k % 2 ? 0x1a1a1a : YEL)),
      ...[...Array(7)].map((_, k) => anBox(0.25, 0.04, 3, 0, 0.02, 3 + k * 4, 0xf2f2f2))]);
    B.leaves = [-1, 1].map(sd => { const L = new THREE.Group(); L.rotation.order = 'YXZ'; L.position.set(0, Y, sd * B.LEAF); L.rotation.y = sd > 0 ? Math.PI : 0; const m = new THREE.Mesh(leafGeo, anMat); m.castShadow = GFX_HIGH; L.add(m); grp.add(L); return L; });
    // boom gates on each bank and red warning lamps on the towers
    const boomGeo = mergeColored([anBox(0.25, 0.25, 9, 0, 0, 4.5, 0xffffff), ...[0, 2, 4, 6, 8].map(z => anBox(0.27, 0.27, 1, 0, 0, z + 0.5, 0xd02020))]);
    B.booms = [-1, 1].map(sd => { const b = new THREE.Group(); b.position.set(-B.hw - 0.4, Y + 1.1, sd * (B.FIX + 4)); b.add(new THREE.Mesh(boomGeo, anMat)); b.rotation.order = 'YXZ'; b.rotation.y = Math.PI / 2; grp.add(b);
      const post = new THREE.Mesh(anBox(0.5, 1.4, 0.5, 0, 0.7, 0, 0xd8d8d0), anMat); post.position.set(-B.hw - 0.4, Y, sd * (B.FIX + 4)); grp.add(post); return b; });
    B.lampMat = new THREE.MeshBasicMaterial({ color: 0x401010 });
    const lg = []; for (const sd of [-1, 1]) for (const w of [-1, 1]) lg.push(new THREE.SphereGeometry(0.45, 8, 6).translate(w * 6.6, Y + 13.4, sd * (B.LEAF + 3)), new THREE.SphereGeometry(0.45, 8, 6).translate(w * 6.6, Y + 13.4, sd * (B.LEAF + 9)));
    grp.add(new THREE.Mesh(mergeGeos(lg), B.lampMat));
    const nm = makeLabel('KATTUR LIFT BRIDGE', '#ffd166', 16); nm.position.set(0, Y + 16, 0); grp.add(nm); B.label = nm;
    // a tall-masted river boat that sails under the open bridge during the event
    const boat = new THREE.Group(); boat.add(new THREE.Mesh(mergeColored([anBox(4, 1.6, 12, 0, 0.8, 0, 0x7a3a22), anBox(3.6, 0.3, 11.6, 0, 1.65, 0, 0xc8a878), anBox(2.4, 1.8, 3, 0, 2.7, -2.5, 0xf2efe6), anCyl(0.18, 0.22, 22, 0, 12, 1.5, 0x5a4030), anBox(0.1, 9, 6, 0, 13, 1.5, 0xf2efe6), anBox(4, 0.1, 0.1, 0, 22.5, 1.5, 0xd02020)]), anMat)); boat.visible = false; scene.add(boat); B.boat = boat;
    B.grp = grp; B.wy = groundAt(B.cx, B.cz, -50);
  }
  function anBridgePose(){ const B = ANB; for (const L of B.leaves) L.rotation.x = -B.a; for (const b of B.booms) b.rotation.z = 0, b.rotation.x = 0, b.rotation.y = Math.PI / 2, b.children[0].rotation.x = (1 - B.gate) * -1.35; }
  anBridgePose();
  SP.bridge = (() => {
    const B = ANB, S0 = 380, GOAL = -230;
    const ground = s => { const p = B.pt(s); return groundAt(p.x, p.z); };
    return {
      setup(E){
        const p = B.pt(S0); placePlayer(p.x, p.z, Math.atan2(-B.ux, -B.uz)); E.a = 0; E.jump = 0; E.landed = false; E.bell = 0; B.boat.visible = false; E.boatT = 0;
        anShot(14, t => { const c = B.pt(-20 + t * 3, 55), y = B.Y; return [anV(c.x, y + 10 + t * 0.6, c.z), anV(B.cx, y + 3, B.cz)]; });
      },
      intro: () => [['Radio', 'Breaking news: the Kattur lift bridge is opening early for a tall ship!', '#5ef2ff'],
        ['Coach Meena', 'Our cricket team is on the other side and you have their trophy. The final starts in two minutes!', '#ffd166'],
        ['You', 'Then I am going over that bridge. Up or down!', '#5ef2ff', 'low']],
      go(E){ banner('JUMP THE BRIDGE!', 'Full speed · hold Shift for nitro', 'var(--gold)'); const p = B.pt(GOAL); anGoal(p.x, p.z, ground(GOAL), 'CRICKET GROUND', 0x9dff6a); },
      tick(E, dt, speed){
        const f = focus(), [s, w] = B.sw(f.x, f.z);
        // the bridge starts to lift as you come near, a bell rings and the lamps flash
        if (E.phase === 'go' && !E.lift && s < 330) { E.lift = true; banner('THE BRIDGE IS LIFTING!', 'Faster! Faster!', 'var(--pink)'); }
        if (E.lift && !E.lower){ B.a = Math.min(30 * Math.PI / 180, B.a + dt * 2.6 * Math.PI / 180); B.gate = Math.min(1, B.gate + dt * 0.6); }
        if (E.lower){ B.a = Math.max(0, B.a - dt * 4 * Math.PI / 180); B.gate = Math.max(0, B.gate - dt * 0.4); }
        if (B.gate > 0){ E.bell -= dt; if (E.bell <= 0){ E.bell = 0.55; if (Math.hypot(f.x - B.cx, f.z - B.cz) < 500) blip(1500, .12, 'triangle'); } B.lampMat.color.setHex((game.time * 2 | 0) % 2 ? 0xff2020 : 0x401010).multiplyScalar((game.time * 2 | 0) % 2 ? HDR : 1); } else B.lampMat.color.setHex(0x401010);
        anBridgePose();
        // the tall ship sails down the gorge while the bridge is up
        if (B.a > 0.3){ E.boatT += dt; const k = E.boatT * 6 - 120; B.boat.visible = true; B.boat.position.set(B.cx + B.rx * k, B.wy + 0.2, B.cz + B.rz * k); B.boat.rotation.y = Math.atan2(B.rx, B.rz); }
        const deck = B.h(s), y = f.y || 0;
        // the jump: slow motion and a side-on camera from the tower while you fly over the gap
        if (!E.jump && !game.onFoot && Math.abs(w) < 7 && s < B.LEAF * 0.8 && s > -B.LEAF && y > B.Y + 1.2 && deck === undefined || (!E.jump && !game.onFoot && s < 8 && s > -8 && y > B.Y + 3)){
          E.jump = 1; E.jt = 0; E.y0 = y; anSlow(0.32, 1.5); anSfx('cheer', 0.5, 1.1); game.shake = Math.max(game.shake, 0.4);
          const sd = Math.random() < 0.5 ? 1 : -1; anShot(3.4, t => { const c = B.pt(-6, sd * 30); return [anV(c.x, B.Y + 9, c.z), anV(game.player.x, (game.player.y || 0) + 1, game.player.z)]; });
        }
        if (E.jump === 1){ E.jt += dt; if (y < B.Y + 0.6 && s < -B.LEAF * 0.2 && E.jt > 0.3 && Math.abs(w) < B.hw + 1){ E.jump = 2; E.lower = true; anSlow(1, 0); if (game.camShot && game.camShot.an) game.camShot = null; game.shake = Math.max(game.shake, 0.8); anSfx('crash_small', 0.6); addStyle('BRIDGE JUMP!', 1500); banner('WHAT A JUMP!', 'Now get the trophy to the cricket ground', 'var(--gold)'); } }
        // fell into the gorge
        if (y < B.Y - 6 && Math.abs(s) < B.FIX && Math.abs(w) < 40 && !E.splash){ E.splash = 1; for (let k = 0; k < 30; k++) emitSpray(1); anSfx('crash_big', 0.6, 0.6); blip(140, .5, 'sine'); E.failT = 0; banner('SPLASH!', 'Into the river…', 'var(--pink)'); }
        if (E.splash){ E.failT += dt; anObj('Splash! Into the gorge'); if (E.failT > 2.2){ const p = B.pt(B.RAMP + 40); placePlayer(p.x, p.z, Math.atan2(-B.ux, -B.uz)); anEnd(false, 'Go faster before the bridge gets too steep!'); } return; }
        anLoopSet(180 + B.a * 300, B.gate * 0.12 + (E.jump === 1 ? 0.25 : 0), 0.7);
        if (E.jump === 2){ const p = B.pt(GOAL), d = Math.hypot(f.x - p.x, f.z - p.z); anPoint(p.x, p.z); anObj(`Trophy to the cricket ground · ${Math.round(d)} m`);
          if (d < 12 && speed < 6 && !E.endT){ E.endT = 1; playCine([['Coach Meena', 'The trophy! And you jumped a bridge for it?! Legend!', '#ffd166', 'orbit']], () => anEnd(true, 'You jumped the Kattur lift bridge')); } }
        else { anPoint(B.cx, B.cz); const dd = Math.max(0, s - B.LEAF); anObj(game.onFoot ? 'Get back in your car!' : E.jump ? 'Flying!' : dd > 5 ? `Jump the lift bridge · ${Math.round(dd)} m · ${Math.round(B.a * 180 / Math.PI)}°` : 'GO GO GO!'); }
        if (s < -B.FIX && !E.jump && y > B.Y - 3 && Math.abs(w) < 10){ E.jump = 2; E.lower = true; }   // got across somehow (crept over before it opened)
      },
      clean(E){ B.a = 0; B.gate = 0; anBridgePose(); B.boat.visible = false; B.lampMat.color.setHex(0x401010); },
    };
  })();

  /* ---------------- 3. Flood Escape: water rises through South Chennai ---------------- */
  SP.flood = (() => {
    const FB = { x0: -520, x1: 140, z0: 40, z1: 640 }, START = [60, 160, -Math.PI / 2], FAM = [-311, 391], HIGH = [-240, 660];
    let water = null, cars = [], fam = [], bars = null, stop = null;
    const BARS = [[-200, 240, 'x'], [-80, 320, 'z'], [-160, 400, 'x'], [-320, 300, 'z']];   // road closed: [x, z, which road it blocks]
    const build = () => {
      const geo = new THREE.PlaneGeometry(FB.x1 - FB.x0, FB.z1 - FB.z0, 1, 1).rotateX(-Math.PI / 2).translate((FB.x0 + FB.x1) / 2, 0, (FB.z0 + FB.z1) / 2);
      const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uLight: { value: 1 }, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uB: { value: new THREE.Vector4(FB.x0, FB.z0, FB.x1, FB.z1) } }]);
      u.tNoise = groundUni.tNoise;
      water = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false,
        vertexShader: `varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
        fragmentShader: `uniform sampler2D tNoise; uniform float uTime, uLight; uniform vec3 uSky, uHor; uniform vec4 uB; varying vec3 vW;
        #include <fog_pars_fragment>
        void main(){
          vec2 p = vW.xz;
          float n = texture2D(tNoise, p * 0.021 + uTime * vec2(0.011, 0.017)).r, n2 = texture2D(tNoise, p * 0.09 - uTime * vec2(0.04, 0.025)).r, n3 = texture2D(tNoise, p * 0.31 + uTime * vec2(0.09, -0.06)).r;
          vec3 V = normalize(cameraPosition - vW); float fres = 0.2 + 0.8 * pow(1.0 - clamp(V.y + (n2 - 0.5) * 0.25, 0.0, 1.0), 3.0);
          vec3 sky = mix(uHor, uSky, clamp(V.y * 1.4, 0.0, 1.0));
          vec3 mud = mix(vec3(0.27, 0.21, 0.12), vec3(0.36, 0.30, 0.18), n) * (0.3 + 0.7 * uLight);
          vec3 col = mix(mud, sky * 0.85, fres * 0.55) + smoothstep(0.66, 0.8, n2 * 0.6 + n3 * 0.5) * 0.12 * uLight;
          float e = min(min(p.x - uB.x, uB.z - p.x), min(p.y - uB.y, uB.w - p.y));
          gl_FragColor = vec4(col, 0.92 * smoothstep(0.0, 30.0, e));
          #include <fog_fragment>
        }` }));
      water.renderOrder = 1; water.frustumCulled = false; water.visible = false; scene.add(water); if (typeof refl !== 'undefined' && refl.hide) refl.hide.push(water);
      // floating cars: parked along the side streets, they lift off and drift once the water is deep
      const spots = [[-75, 210, 0], [-165, 255, 1.57], [-245, 330, 0.2], [-235, 405, 1.5], [-330, 360, 3.1], [-405, 410, 1.6], [-325, 470, 0.1], [-250, 520, 1.4]];
      cars = spots.map(([x, z, h], i) => { const spec = CARS.filter(c => !c.bike && !c.auto && !c.secret)[(i * 7) % 20] || CARS[0], m = makeCar(spec, COLORS[i % COLORS.length], 'traffic', scene); m.visible = false; return { m, x, z, h, x0: x, z0: z, h0: h, vx: 0, vz: 0, sp: (i % 2 ? 1 : -1) * (0.1 + i * 0.03) }; });
      // the family: waving from the bus stop
      fam = [0, 1, 2, 3].map(k => { const m = makePerson(SHIRTS[(k * 3 + 1) % SHIRTS.length]); m.visible = false; if (k > 1) m.scale.setScalar(0.62); return m; });
      // the family waits on a raised bus-stop platform (a concrete plinth with a little roof)
      stop = new THREE.Mesh(mergeColored([anBox(6, 1.5, 3.2, 0, 0.75, 0, 0x9a968c), anBox(6.2, 0.15, 3.4, 0, 1.55, 0, 0xc8c4b8), anBox(0.15, 2.6, 0.15, -2.8, 2.85, -1.4, 0x3a3a40), anBox(0.15, 2.6, 0.15, 2.8, 2.85, -1.4, 0x3a3a40), anBox(6.4, 0.2, 2.2, 0, 4.2, -0.6, 0x2a7a6a), anBox(2.6, 0.6, 0.1, 0, 3.6, -1.45, 0xffd166)]), anMat); stop.position.set(FAM[0], 0, FAM[1] + 0.4); stop.visible = false; scene.add(stop);
      // ROAD CLOSED barricades (striped boards on legs)
      const bg = mergeColored([...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => anBox(2.2, 0.9, 0.25, -9 + k * 2.25, 1.1, 0, k % 2 ? 0xffffff : 0xff7a1a)), ...[-9, -4.5, 0, 4.5, 9].map(x => anBox(0.2, 1.6, 0.2, x, 0.8, 0, 0x3a3a3a)), anBox(4.6, 1.1, 0.12, 0, 2.2, 0, 0xffd166)]);
      bars = new THREE.InstancedMesh(bg, anMat, BARS.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      BARS.forEach(([x, z, ax], i) => { Q.setFromAxisAngle(UP, ax === 'x' ? Math.PI / 2 : 0); M.compose(anV(x, 0, z), Q, anV(1, 1, 1)); bars.setMatrixAt(i, M); }); bars.visible = false; scene.add(bars);
    };
    const depthAt = (E, x, z) => { if (x < FB.x0 || x > FB.x1 || z < FB.z0 || z > FB.z1) return 0; return Math.max(0, E.lv - groundAt(x, z)); };
    return {
      BARS,
      setup(E){
        if (!water) build();
        E.lv = -0.3; E.fam = 0; E.hold = 0; E.sky = { day: 0.62, rain: 1 };
        placePlayer(...START); water.visible = true; stop.visible = true; water.position.y = E.lv; bars.visible = true;
        for (const c of cars){ Object.assign(c, { x: c.x0, z: c.z0, h: c.h0, vx: 0, vz: 0 }); c.m.visible = true; c.m.position.set(c.x, 0, c.z); c.m.rotation.set(0, c.h, 0); }
        fam.forEach((m, k) => { m.visible = true; m.position.set(FAM[0] + (k - 1.5) * 1.1, 1.6, FAM[1] + (k % 2) * 0.8); m.rotation.y = Math.PI * 0.75; });
        anShot(13, t => { const a = 0.6 + t * 0.06; return [anV(START[0] + Math.cos(a) * 90, 38 - t * 1.2, START[1] + Math.sin(a) * 90), anV(START[0] - 60, 0, START[1] + 40)]; });
      },
      intro: () => [['Flood alert', 'Warning! The canal has burst its banks. Water is rising fast in South Chennai!', '#5ef2ff'],
        ['Flood alert', 'A family is stuck at the bus stop on Kovil Street. Roads are closing!', '#5ef2ff'],
        ['You', 'Hold on, I am coming to get you!', '#ffd166', 'close']],
      go(E){ banner('FLOOD!', 'Reach the family before the water gets too deep', 'var(--cyan)'); anGoal(FAM[0] + 4, FAM[1], 0, 'FAMILY', 0x5ef2ff); },
      tick(E, dt, speed){
        const f = focus();
        // the water rises (fast at first, then steady), the sky stays dark with heavy rain
        E.lv = Math.min(1.55, E.lv + dt * (E.lv < 0.4 ? 0.05 : 0.0105)); water.position.y = E.lv;
        const U = water.material.uniforms; U.uTime.value = game.time; U.uLight.value = lerp(1, 0.25, game.darkness); U.uSky.value.copy(env.mid); U.uHor.value.copy(env.bot);
        // your car pushes through the water: drag, spray, a little wander when it is deep
        const dp = inCar() ? depthAt(E, game.player.x, game.player.z) : 0;
        if (dp > 0.3){ const c = 0.85 * (dp - 0.3), k = Math.exp(-dt * c * Math.min(1, speed / 8)); game.player.vx *= k; game.player.vz *= k; if (speed > 3) emitSpray(dt * speed * 0.6 * Math.min(1, dp));
          if (dp > 1.05){ game.player.h += Math.sin(game.time * 1.7) * dt * 0.25 * (dp - 1); } }
        anLoopSet(300 + speed * 18, 0.12 + Math.min(0.25, dp * 0.18) * Math.min(1, speed / 10), 0.6);
        // floating cars lift off, turn slowly and drift with the current
        for (const c of cars){ const d = E.lv - 0.75; if (d > 0){ c.vx += (-0.6 + Math.sin(game.time * 0.3 + c.x0) * 0.4) * dt * 0.4; c.vz += (0.25 + Math.cos(game.time * 0.27 + c.z0) * 0.4) * dt * 0.4; c.vx *= Math.exp(-dt * 0.5); c.vz *= Math.exp(-dt * 0.5);
            c.x += c.vx * dt; c.z += c.vz * dt; c.h += c.sp * dt * Math.min(1, d * 2); if (inBuilding(c.x, c.z, 1)){ c.x -= c.vx * dt * 2; c.z -= c.vz * dt * 2; c.vx *= -0.5; c.vz *= -0.5; }
            c.m.position.set(c.x, Math.min(d, 0.55) + Math.sin(game.time * 1.6 + c.x0) * 0.12 * Math.min(1, d * 3), c.z); c.m.rotation.set(Math.sin(game.time * 1.1 + c.z0) * 0.05, c.h, Math.sin(game.time * 1.3 + c.x0) * 0.06); } }
        // the family
        if (!E.fam){
          fam.forEach((m, k) => { m.position.y = 1.6 + Math.abs(Math.sin(game.time * 6 + k)) * 0.25; m.rotation.y = Math.atan2(f.x - m.position.x, f.z - m.position.z); });
          const d = Math.hypot(f.x - FAM[0], f.z - FAM[1]); anPoint(FAM[0], FAM[1]);
          const close = !game.onFoot && d < 14 && speed < 4; E.hold = clamp(E.hold + (close ? dt / 1.6 : -dt), 0, 1); anBar(E.hold > 0 ? E.hold : null);
          anObj(game.onFoot ? 'Get back in your car!' : close ? 'Family climbing in…' : d < 30 ? 'Stop next to the family' : `Rescue the family · ${Math.round(d)} m · water ${E.lv.toFixed(1)} m`);
          if (E.hold >= 1){ E.fam = 1; anBar(null); for (const m of fam) m.visible = false; anSfx('cheer', 0.7); banner('FAMILY SAFE IN THE CAR!', 'Now race to high ground!', 'var(--gold)'); anGoal(HIGH[0], HIGH[1], groundAt(HIGH[0], HIGH[1]), 'HIGH GROUND', 0x9dff6a);
            anShot(2.2, t => [anV(game.player.x + Math.sin(game.player.h + 2.2) * 7, (game.player.y || 0) + 2.2, game.player.z + Math.cos(game.player.h + 2.2) * 7), anV(game.player.x, (game.player.y || 0) + 1, game.player.z)]); }
        } else {
          const d = Math.hypot(f.x - HIGH[0], f.z - HIGH[1]); anPoint(HIGH[0], HIGH[1]); anObj(game.onFoot ? 'Get back in your car!' : `Race to high ground · ${Math.round(d)} m`);
          if (d < 16 && !E.endT && !game.onFoot){ E.endT = 1; anSlow(0.5, 1.2); playCine([['Amma', 'We are safe up here! Thank you, thank you!', '#ffd166', { shot: 'wide' }]], () => anEnd(true, 'Family rescued from the flood')); }
        }
        if (E.t > E.d.limit && !E.endT){ E.endT = 1; anEnd(false, 'The water got too deep. A rescue boat took the family'); }
      },
      collide(E, c, r){ let hit = 0; if (!bars || !bars.visible) return 0;
        if (Math.abs(c.x - FAM[0]) < 9 && Math.abs(c.z - FAM[1]) < 9) hit = collideBox(c, { x0: FAM[0] - 3, x1: FAM[0] + 3, z0: FAM[1] - 1.2, z1: FAM[1] + 2, h: 1.5 }, r);
        for (const [x, z, ax] of BARS){ if (Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14) continue; hit = Math.max(hit, collideBox(c, ax === 'x' ? { x0: x - 0.4, x1: x + 0.4, z0: z - 10, z1: z + 10, h: 2.5 } : { x0: x - 10, x1: x + 10, z0: z - 0.4, z1: z + 0.4, h: 2.5 }, r)); }
        return hit; },
      clean(E){ if (water) water.visible = false; if (stop) stop.visible = false; if (bars) bars.visible = false; for (const c of cars) c.m.visible = false; for (const m of fam) m.visible = false; },
    };
  })();

  /* ---------------- 4. Cyclone Night: wind, sideways rain, flying debris, falling trees and hoardings, power cuts ---------------- */
  SP.cyclone = (() => {
    const START = [-400, -394, Math.PI * 0.25], HOS = () => AC.hosp && AC.hosp.carSpot ? AC.hosp.carSpot : { x: 164.5, z: 200 };
    let deb = null, obs = [], C0 = null;
    const ND = 56, DB = [];
    const build = () => {
      const g = new THREE.BoxGeometry(1.4, 0.05, 0.9);
      deb = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), ND); deb.frustumCulled = false; deb.visible = false; deb.userData.dynamic = true; scene.add(deb);
      const cols = [0x9aa0a6, 0x6a8a3a, 0xc8a070, 0x3a6a2a, 0xb05a3a, 0xe8e0cc];
      for (let i = 0; i < ND; i++){ DB.push({ x: 0, y: 0, z: 0, vy: 0, a: 0, b: 0, s: 0.5 + Math.random() * 1.1, sp: 2 + Math.random() * 6 }); deb.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
      // fallen trees and hoardings: upright, they topple across the road in front of you
      const tree = mergeColored([anCyl(0.35, 0.5, 8, 0, 4, 0, 0x5a4028), paintGeo(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 8.5, 0), 0x2f6a2a), paintGeo(new THREE.IcosahedronGeometry(2.1, 0).translate(1.6, 7.2, 0.6), 0x3a7a30), paintGeo(new THREE.IcosahedronGeometry(2, 0).translate(-1.4, 7.6, -0.5), 0x2a5a26), paintGeo(new THREE.IcosahedronGeometry(1.8, 0).translate(0.3, 10.4, 0), 0x3f8034)]);
      const hc = document.createElement('canvas'); hc.width = 512; hc.height = 192; const x = hc.getContext('2d');
      const ads = [['MEGA DOSA DAYS', '#ff4fa3', '#fff3f8'], ['KOOL KULFI', '#5ef2ff', '#1a0f2e'], ['SUPER SILK SAREES', '#ffd166', '#6a1a3a']];
      const hoardMats = ads.map(([t, bg, fg]) => { x.fillStyle = bg; x.fillRect(0, 0, 512, 192); x.fillStyle = fg; x.font = '700 78px Teko, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 100); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(10, 10, 492, 172); const tx = new THREE.CanvasTexture(hc); const m = new THREE.MeshLambertMaterial({ map: tx }); const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 192; c2.getContext('2d').drawImage(hc, 0, 0); m.map = new THREE.CanvasTexture(c2); return m; });
      const hpost = mergeColored([anBox(0.3, 6, 0.3, 0, 3, -3.5, 0x6a6a70), anBox(0.3, 6, 0.3, 0, 3, 3.5, 0x6a6a70), anBox(0.25, 3.6, 9.6, -0.15, 7.6, 0, 0x2a2a30)]), panel = new THREE.PlaneGeometry(9.2, 3.3).rotateY(Math.PI / 2).translate(0.02, 7.6, 0);
      for (let i = 0; i < 6; i++){ const G = new THREE.Group(); G.rotation.order = 'YXZ';
        if (i % 2 === 0) G.add(new THREE.Mesh(tree, anMat)); else { G.add(new THREE.Mesh(hpost, anMat)); const p = new THREE.Mesh(panel, hoardMats[(i >> 1) % hoardMats.length]); G.add(p); const p2 = new THREE.Mesh(panel.clone().rotateY(Math.PI), hoardMats[((i >> 1) + 1) % hoardMats.length]); p2.position.x = -0.3; G.add(p2); }
        G.visible = false; scene.add(G); obs.push({ G, on: false, a: 0, box: null }); }
    };
    // power cuts: the street lamp glows go dark in waves that sweep out from a point (and come back from the hospital at the end)
    const lampsSet = (E) => { const H = OVIS.halo, n = H.g.instanceCount, C = H.C; let ch = false;
      for (let i = 0; i < n; i++){ const x = H.P[i * 3], z = H.P[i * 3 + 2]; let dark = false;
        for (const w of E.waves){ const d = Math.hypot(x - w.x, z - w.z), r = w.r; if (w.on ? d < r : d > r) { dark = w.on ? true : dark; } if (w.on && d < r && d > r - 25 && Math.random() < 0.5) dark = !dark; }
        if (E.restore){ const d = Math.hypot(x - E.restore.x, z - E.restore.z); if (d < E.restore.r) dark = false; }
        const k = dark ? 0 : 1, o = i * 3; if ((C[o] > 0) !== (k > 0)){ C[o] = C0[o] * k; C[o + 1] = C0[o + 1] * k; C[o + 2] = C0[o + 2] * k; ch = true; } }
      if (ch) H.aC.needsUpdate = true; };
    return {
      setup(E){
        if (!deb) build();
        E.sky = { day: 0.96, rain: 1, wind: [135, 80] }; E.waves = []; E.waveT = 3; E.strikeT = 1.5; E.obsT = 6; E.nObs = 0; E.restore = null; E.dark = 0;
        const H = OVIS.halo; C0 = H.C.slice(); E.C0 = C0;
        placePlayer(...START); deb.visible = true;
        for (const D of DB){ D.x = START[0] + (Math.random() - 0.5) * 120; D.z = START[1] + (Math.random() - 0.5) * 120; D.y = Math.random() * 12; }
        for (const o of obs){ o.on = false; o.G.visible = false; o.box = null; }
        anShot(12, t => [anV(START[0] + 70 - t * 2, 46 - t, START[1] + 70), anV(START[0], 4, START[1])]);
        setTimeout(() => { if (AN.cur === E) strike(); }, 900);
      },
      intro: () => [['Weather radio', 'Cyclone Vaayu has hit the coast! Stay indoors. Winds over 130 km/h!', '#5ef2ff'],
        ['Doctor Priya', 'The City Hospital has lost power and we have run out of medicine. Please hurry!', '#7dffb0'],
        ['You', 'Medicine box loaded. Hold on, doctor!', '#ffd166', 'close']],
      go(E){ banner('CYCLONE!', 'Get the medicine to the City Hospital', 'var(--pink)'); const h = HOS(); anGoal(h.x, h.z, 0, '✚ HOSPITAL', 0x7dffb0); },
      tick(E, dt, speed){
        const f = focus(), h = HOS();
        // gusts push the car about
        const gust = 0.6 + 0.4 * Math.sin(game.time * 0.9) * Math.sin(game.time * 2.3 + 1);
        if (inCar() && !E.endT){ game.player.vx += game.WX.wx * 0.035 * gust * dt * 4; game.player.vz += game.WX.wz * 0.035 * gust * dt * 4; }
        anLoopSet(380 + gust * 420 + Math.sin(game.time * 5.3) * 60, 0.28 + gust * 0.22, 1.6);
        // lightning
        if ((E.strikeT -= dt) <= 0){ E.strikeT = 2.5 + Math.random() * 4.5; strike(); }
        // flying debris round you
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), eu = new THREE.Euler(), wl = Math.hypot(game.WX.wx, game.WX.wz) || 1, ux = game.WX.wx / wl, uz = game.WX.wz / wl;
        DB.forEach((D, i) => { D.x += ux * (14 + D.sp * 3) * gust * dt; D.z += uz * (14 + D.sp * 3) * gust * dt; D.y += Math.sin(game.time * D.sp + i) * dt * 3; D.a += dt * D.sp; D.b += dt * D.sp * 0.7;
          const dx = D.x - f.x, dz = D.z - f.z; if (dx * dx + dz * dz > 75 * 75 || D.y < 0.3 || D.y > 18){ const a = Math.random() * 2 - 1; D.x = f.x - ux * 60 + uz * a * 60 + (game.player.vx || 0) * 1.5; D.z = f.z - uz * 60 - ux * a * 60 + (game.player.vz || 0) * 1.5; D.y = 1 + Math.random() * 10; }
          M.compose(anV(D.x, D.y, D.z), Q.setFromEuler(eu.set(D.a, D.b, D.a * 0.5)), anV(D.s, D.s, D.s)); deb.setMatrixAt(i, M); }); deb.instanceMatrix.needsUpdate = true;
        // power cuts in waves
        if ((E.waveT -= dt) <= 0 && E.waves.length < 6 && !E.restore){ E.waveT = 9 + Math.random() * 6; const a = Math.random() * 6.28; E.waves.push({ x: f.x + Math.cos(a) * 120, z: f.z + Math.sin(a) * 120, r: 0, on: true }); anSfx('crash_small', 0.25, 0.5); blip(90, .6, 'sawtooth'); }
        for (const w of E.waves) w.r = Math.min(900, w.r + dt * 140);
        if (E.restore) E.restore.r += dt * 260;
        E.lampT = (E.lampT || 0) - dt; if (E.lampT <= 0){ E.lampT = 0.2; lampsSet(E);
          let n = 0, dk = 0; const H = OVIS.halo; for (let i = 0; i < H.g.instanceCount; i += 3){ const x = H.P[i * 3], z = H.P[i * 3 + 2]; if (Math.abs(x - f.x) < 250 && Math.abs(z - f.z) < 250){ n++; if (H.C[i * 3] === 0) dk++; } } E.dark = n ? dk / n : 0; }
        // trees and hoardings fall across the road ahead of you
        E.obsT -= dt;
        if (E.obsT <= 0 && E.nObs < 6 && inCar() && speed > 6 && Math.hypot(f.x - h.x, f.z - h.z) > 170){
          const ax = Math.abs(game.player.vx) > Math.abs(game.player.vz) ? 'x' : 'z', v = ax === 'x' ? game.player.vx : game.player.vz, dir = Math.sign(v), along = ax === 'x' ? f.x : f.z, across = ax === 'x' ? f.z : f.x;
          const road = ROADS.find(R => Math.abs(R - across) < 9);
          if (road !== undefined && Math.abs(along) < 470){
            let best = null; for (const R of ROADS){ const s = R + 40 * dir; const ahead = (s - along) * dir; if (ahead > 45 && ahead < 125 && Math.abs(s) < 470 && (best === null || ahead < (best - along) * dir)) best = s; }
            const o = obs.find(o => !o.on) || obs[E.nObs % obs.length];
            if (best !== null && o){ const sd = Math.random() < 0.5 ? 1 : -1, px = ax === 'z' ? road + sd * 11 : best, pz = ax === 'z' ? best : road + sd * 11, fx = ax === 'z' ? -sd : 0, fz = ax === 'z' ? 0 : -sd;
              o.on = true; o.a = 0; o.v = 0; o.G.visible = true; o.G.position.set(px, 0, pz); o.G.rotation.set(0, Math.atan2(-fz, fx), 0); o.fx = fx; o.fz = fz; o.ax = ax; o.road = road; o.s = best; o.box = null;
              E.nObs++; E.obsT = 8 + Math.random() * 4; anSfx('crash_small', 0.35, 0.6);
              if (E.nObs === 1 || Math.random() < 0.35){ anSlow(0.45, 1.3); const cx = f.x - (ax === 'x' ? dir * 8 : 0), cz = f.z - (ax === 'z' ? dir * 8 : 0); anShot(1.6, () => [anV(cx + (ax === 'z' ? -sd * 6 : 0), (f.y || 0) + 4, cz + (ax === 'x' ? -sd * 6 : 0)), anV(px + fx * 5, 3, pz + fz * 5)]); } } }
        }
        for (const o of obs){ if (!o.on || o.a >= Math.PI / 2) continue; o.v += dt * (1.4 + o.a * 2.5); o.a = Math.min(Math.PI / 2, o.a + o.v * dt); o.G.rotation.z = -o.a;
          if (o.a >= Math.PI / 2){ game.shake = Math.max(game.shake, Math.hypot(o.G.position.x - f.x, o.G.position.z - f.z) < 90 ? 0.6 : 0.1); anSfx('crash_big', 0.55, 0.8); for (let k = 0; k < 3; k++) emitSparks(o.G.position.x + o.fx * (4 + k * 3), 0.6, o.G.position.z + o.fz * (4 + k * 3), 4);
            o.box = o.ax === 'z' ? { x0: o.road - 11.5, x1: o.road + 11.5, z0: o.s - 1.4, z1: o.s + 1.4, h: 2.4 } : { x0: o.s - 1.4, x1: o.s + 1.4, z0: o.road - 11.5, z1: o.road + 11.5, h: 2.4 }; } }
        // delivery
        const d = Math.hypot(f.x - h.x, f.z - h.z); anPoint(h.x, h.z);
        anObj(game.onFoot ? 'Get back in your car!' : E.endT ? 'Delivered!' : d < 25 ? 'Stop at the hospital door' : `Medicine to the hospital · ${Math.round(d)} m${E.dark > 0.5 ? ' · power cut!' : ''}`);
        if (d < 12 && speed < 5 && !game.onFoot && !E.endT){ E.endT = 1; E.restore = { x: h.x, z: h.z, r: 0 }; anSfx('cheer', 0.8); blip(660, .2, 'triangle'); setTimeout(() => blip(990, .3, 'triangle'), 160);
          playCine([['Doctor Priya', 'The medicine! And look, the generator is back on. You are a hero!', '#7dffb0', { shot: 'wide', at: { x: h.x + 30, z: h.z, y: 0 } }]], () => anEnd(true, 'You beat Cyclone Vaayu')); }
        if (E.t > E.d.limit && !E.endT){ E.endT = 1; anEnd(false, 'The storm was too strong this time'); }
      },
      after(){ // runs after the street-life update each frame: lamp heads and pools dim with the power cut
        const E = AN.cur; if (!E) return; const k = 1 - E.dark * 0.85; lampHeadMat.color.multiplyScalar(k); lampPoolMat.opacity *= k; for (const m of neonMats) m.color.multiplyScalar(0.25 + 0.75 * k); },
      collide(E, c, r){ let hit = 0; for (const o of obs) if (o.box && Math.abs(c.x - (o.box.x0 + o.box.x1) / 2) < 16 && Math.abs(c.z - (o.box.z0 + o.box.z1) / 2) < 16) hit = Math.max(hit, collideBox(c, o.box, r)); return hit; },
      clean(E){ if (deb) deb.visible = false; for (const o of obs){ o.on = false; o.G.visible = false; o.box = null; }
        if (E.C0){ const H = OVIS.halo; H.C.set(E.C0); H.aC.needsUpdate = true; } },
    };
  })();

  /* ---------------- running them ---------------- */
  function anStart(id, opt){
    opt = opt || {};
    const d = AN_DEFS.find(x => x.id === id); if (!d || !game.player) return false;
    if (ahRaceOn() || (game.mission && !opt.story) || (typeof RX !== 'undefined' && RX.drag)){ banner('', 'Finish what you are doing first', 'var(--pink)'); return false; }
    if (AN.cur) anEnd(false, '', true);
    if (game.mode !== 'free' || game.inPlane || game.inSpace || game.inRocket || game.inSurface) startMode('free');
    resume(); if (game.onFoot){ game.onFoot = false; game.ped.mesh.visible = false; }
    if (FX.ev) festCleanup(); if (game.heat > 0) setHeat(0);
    AN.saved = { clock: game.WX.clock, manual: game.WX.manual, day: game.dayT, rainT: game.rainTarget, rain: game.rainI, wind: game.WX.wind, wx: game.WX.wx, wz: game.WX.wz, flk: FL.k };
    const E = AN.cur = { d, id, t: 0, phase: 'intro', story: !!opt.story, done: opt.done, sky: null };
    for (const k in keys) keys[k] = false;
    SP[id].setup(E);
    if (E.sky){ game.WX.clock = false; game.WX.manual = true; game.dayT = E.sky.day; game.skyTimer = 0; game.rainTarget = E.sky.rain; game.rainI = Math.max(game.rainI, E.sky.rain * 0.85); if (E.sky.wind) setWind(E.sky.wind[0], E.sky.wind[1]); }
    $('anHud').hidden = false; $('anT').textContent = d.name; anObj(''); anBar(null); $('anTime').textContent = '';
    playCine(SP[id].intro(E), () => { if (AN.cur !== E) return; E.phase = 'go'; if (game.camShot && game.camShot.an) game.camShot = null; SP[id].go(E); });
    gameEvent('setpiece', { id, start: true });
    return true;
  }
  function anEnd(ok, msg, quiet){
    const E = AN.cur; if (!E) return; AN.cur = null;
    try { SP[E.id].clean(E, ok); } catch(e){ console.error(e); }
    const s = AN.saved; if (s){ game.WX.clock = s.clock; game.WX.manual = s.manual; if (!game.WX.live || !game.WX.clock) game.dayT = s.day; game.skyTimer = 0; game.rainTarget = s.manual || !game.WX.live ? s.rainT : game.WX.rain; game.rainI = s.rain; game.WX.wind = s.wind; game.WX.wx = s.wx; game.WX.wz = s.wz; FL.k = s.flk; AN.saved = null; }
    $('anHud').hidden = true; anArrow.visible = false; anBeacon.visible = false; if (game.camShot && game.camShot.an) game.camShot = null; AN.slow = 1; AN.slowT = 0; anLoopStop();
    if (cine.active && !quiet){ /* the closing line is already showing */ }
    if (quiet){ gameEvent('setpiece', { id: E.id, ok: false }); if (E.done) try { E.done(false); } catch(e){} return; }
    const d = E.d;
    if (ok){
      const S = anSave(), first = !S.done[d.id], tm = Math.round(E.t), was = S.best[d.id];
      S.done[d.id] = (S.done[d.id] || 0) + 1; if (!was || tm < was) S.best[d.id] = tm; persist();
      const pay = first ? d.pay : Math.round(d.pay * 0.4 / 50) * 50; addCash(pay); addXP(first ? d.xp : Math.round(d.xp / 3), d.name); ST.anDone = (ST.anDone || 0) + 1;
      const i = AN_DEFS.indexOf(d), nx = AN_DEFS[i + 1];
      banner(d.name.toUpperCase() + '!', `${msg} · +${fmtR(pay)} · ${anMMSS(tm)}${was && tm < was ? ' · NEW BEST' : ''}${first && nx ? ' · ' + nx.name + ' unlocked' : ''}`, 'var(--gold)');
      blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140);
    } else banner('TRY AGAIN', msg || 'Big moment over', 'var(--pink)');
    gameEvent('setpiece', { id: E.id, ok: !!ok });
    if (E.done) try { E.done(!!ok); } catch(e){}
  }
  window.anStart = (id, opt) => anStart(id, opt);
  window.AN_LIST = AN_DEFS.map((d, i) => ({ id: d.id, name: d.name, desc: d.desc, place: d.place, get unlocked(){ return anUnlocked(i); }, get done(){ return !!anSave().done[d.id]; } }));
  COLLIDE_FNS.push((c, r) => { const E = AN.cur; if (!E || !SP[E.id].collide) return 0; return SP[E.id].collide(E, c, r); });
  onHook('start', () => { if (AN.cur) anEnd(false, '', true); });
  onHook('frame', (realDt, dt) => {
    const E = AN.cur; if (!E) return;
    if (game.mode !== 'free' || ahRaceOn() || game.inPlane || game.inSpace || game.inRocket || (game.mission && !E.story)){ anEnd(false, '', true); return; }
    // keep the event's sky (the live clock and weather would pull it back)
    if (E.sky){ game.WX.clock = false; game.WX.manual = true; game.dayT = E.sky.day; game.rainTarget = E.sky.rain; if (E.sky.wind) setWind(E.sky.wind[0], E.sky.wind[1]); }
    if (SP[E.id].after) SP[E.id].after();
    if (AN.slowT > 0){ AN.slowT -= realDt; if (game.state === 'play') game.timeScale = Math.min(game.timeScale, AN.slow); if (AN.slowT <= 0) AN.slow = 1; }
    if (game.state !== 'play' || !(dt > 0)) return;
    if (E.phase !== 'intro') E.t += dt;
    SP[E.id].tick(E, dt, anSpeed());
    if (AN.cur === E){ const left = Math.max(0, E.d.limit - E.t); $('anTime').textContent = E.phase === 'intro' ? '' : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; $('anTime').classList.toggle('low', left < 15);
      if (E.id !== 'flood' && E.id !== 'cyclone' && E.t > E.d.limit && !E.endT){ E.endT = 1; anEnd(false, 'Out of time'); } }
  });
  addEventListener('keydown', e => { if (game.state !== 'play' || e.repeat || !AN.cur || cine.active) return; if (keyCode(e.code) === 'KeyX'){ e.preventDefault(); anEnd(false, 'Big moment quit'); } });
  $('anQuit').onclick = e => { e.stopPropagation(); if (AN.cur) anEnd(false, 'Big moment quit'); };
  // the "Big moments" page: a tile in Places
  function anPanel(open){
    const P = $('anPanel'); P.hidden = !open; if (!open) return;
    const S = anSave();
    $('anList').innerHTML = AN_DEFS.map((d, i) => { const u = anUnlocked(i), done = S.done[d.id], b = S.best[d.id];
      return `<button class="btn anItem${u ? '' : ' locked'}${done ? ' done' : ''}" data-an="${d.id}" ${u ? '' : 'disabled'}><b>${u ? d.name : '🔒 ' + d.name}</b><span>${u ? d.desc : `Finish ${AN_DEFS[i - 1].name} or reach level ${d.lvl}`}</span><i>${d.place}${done && b ? ' · best ' + anMMSS(b) : ''} · ${fmtR(d.pay)}</i></button>`; }).join('');
    $('anList').querySelectorAll('[data-an]').forEach(b => b.onclick = () => { anPanel(false); anStart(b.dataset.an); });
  }
  $('anBack').onclick = () => anPanel(false);
  if ($('tc')) $('tc').append($('anHud'));
  { const tiles = document.querySelector('#menu .mPlaces .mtiles'), b = $('anMenuBtn'); if (tiles && b) tiles.prepend(b); if (b) b.onclick = () => anPanel(true); }
  /* ===== /AN ===== */
}
