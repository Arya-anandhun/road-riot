// @ts-nocheck — converted from src/legacy/420-Q-driving-feel-crashes.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, RESET_FNS, SET, ST, api, clamp, define, game, gameEvent, keys, onHook, saveSet, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/420-Q-driving-feel-crashes.js used to run (src/modules/index.ts) */
export const slot = '420-Q-driving-feel-crashes';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly QD: any;
    qDriveMods: any;
    qDriftRate: any;
    qDriftEnd: any;
    readonly QA: any;
    readonly QE: any;
  }
}

export function init(): void {
  const { GFX_HIGH, HDR, scene, updateNitroFx, glowTex, CARS, vFr, collideWorld, syncMesh, cine, isTouch, toBus,
    ENGINE_VOICE, ENGINE_PROFILES, ENGINE_OF, engineProfile, ES, landThud, blip, banner, combo, addStyle, comboBreak,
    renderCombo, emitSparks, emitShards, damageCar, engineSmoke, keyName, aidOn, RWD, mfxEV } = L;
  define({ qDriveMods: qDriveModsBase });   // wrappable: wrap('qDriveMods', next => …)
  provide({ get QD(){ return QD; }, qDriveMods, qDriftRate, qDriftEnd, get QA(){ return QA; }, get QE(){ return QE; } });
  // ---
  /*@@JS_Q@@*/
  /* ===== group Q: driving feel. Drifts you can hold, big crashes (flips and rolls, flying parts, a slow-mo crash cam),
     a different engine voice for every car (electric whine, harmonics, backfire flames) and flips and rolls off jumps ===== */
  const Q_TAU = Math.PI * 2;
  const qSteerIn = () => game.padSteer || (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  const qOnline = () => game.mode === 'race' && !!game.race.online;
  // how much the game helps you: Arcade more than Real; in races the Stability help switch and Easy add more
  function qAssist(){
    let a = game.driveArcade ? 1 : 0.6;
    if (game.mode === 'race'){ a *= aidOn.stab ? 1.1 : 0.55; if (game.raceCfg.diff === 'easy') a *= 1.25; }
    return a;
  }

  // ---------- 1. drifting: start a slide with the handbrake or a quick flick, then hold it with gas and steering ----------
  const QD = { on: false, t: 0, lowT: 0, offT: 0, exitT: 0, ang: 0, dir: 1, spinT: 0, A: 1, max: 40, st: 0, chain: 0, lastEnd: -99, flickS: 0, flickT: 0, hudT: 0, lostT: 0, shown: false };
  function qDriveMods(...a){ return api.qDriveMods.apply(this, a); }   // wrappable: wrap('qDriveMods', next => …)
  function qDriveModsBase(P, inp, dt){
    const c = game.player; if (!c || !c.spec || c.spec.bike || c.onWater) { QD.on = false; return; }
    const sp = Math.hypot(c.vx, c.vz), air = c.y > (c.gy || 0) + 0.02 && !c.onRamp;
    const slip = sp > 3 ? wrapA(Math.atan2(c.vx, c.vz) - c.h) : 0, a = Math.abs(slip);
    QD.ang = a; QD.A = qAssist(); QD.max = P.max; if (QD.spinT > 0) QD.spinT -= dt;
    // the flick: steer hard one way, then hard the other way quickly, at speed
    const s = inp.steer, ss = Math.abs(s) > 0.55 ? Math.sign(s) : 0;
    if (ss && ss !== QD.flickS){ if (QD.flickS && game.time - QD.flickT < 0.45 && sp > 16 && !air && !QD.on){ QD.on = true; QD.t = QD.lowT = QD.offT = 0; c.h += ss * 0.14; c.yr = (c.yr || 0) + ss * 0.8; } QD.flickS = ss; QD.flickT = game.time; }
    if (!QD.on){
      if (!air && sp > 11 && ((inp.hand && Math.abs(s) > 0.2) || (a > 0.32 && sp > 14 && Math.abs(s) > 0.3))){ QD.on = true; QD.t = QD.lowT = QD.offT = 0; }
    } else {
      QD.t += dt; QD.lowT = a < 0.12 ? QD.lowT + dt : 0; QD.offT = !inp.gas && !inp.hand ? QD.offT + dt : 0;
      if (QD.lowT > 0.3 || sp < 6 || QD.offT > 0.7 || air || qFrozen()){ QD.on = false; QD.exitT = 0.6; }
    }
    const stab = P.stabK === undefined ? 1 : P.stabK;
    if (QD.on){
      QD.dir = Math.sign(slip) || QD.dir;
      P.latK = (P.latK || 1) * (inp.gas ? 0.62 : 0.8);
      P.stabK = Math.min(stab, QD.spinT > 0 ? 0 : 0.08);
      P.post = qDriftPost;
    } else if (QD.exitT > 0){ QD.exitT -= dt; P.stabK = stab * (1 - Math.max(0, QD.exitT) / 0.6 * 0.85); }   // ease back into grip, no snap
  }
  const qFrozen = () => (game.mode === 'race' && game.race.state === 'countdown') || cine.active;
  // runs inside each physics step: steers the car's angle toward the slide you're asking for
  function qDriftPost(c, inp, dt, arc){
    if (!QD.on || QD.spinT > 0) return;
    const sp = Math.hypot(c.vx, c.vz); if (sp < 4) return;
    const vd = Math.atan2(c.vx, c.vz), slip = wrapA(vd - c.h), s = Math.sign(slip) || QD.dir, a = Math.abs(slip);
    const into = Math.max(0, -inp.steer * s), counter = Math.max(0, inp.steer * s);   // steering into the turn, or against it
    const tgt = clamp(0.45 + into * 0.3 - counter * 0.6 + (inp.gas ? 0.06 : -0.15) + (inp.hand ? 0.2 : 0), 0.02, 1.0);
    // overdo it (handbrake + full lock into a huge slide) and you spin out
    if (a > 1.4 && into > 0.6 && inp.hand){ QD.spinT = 1.2; return; }
    // counter-steering has caught the slide: straighten out and grip (no swinging back the other way)
    if (counter > 0.3 && a < 0.16){ QD.on = false; QD.exitT = 0.6; c.yr *= 0.5; return; }
    const K = (arc ? 4.5 : 2.8) * QD.A;
    c.h += s * (a - tgt) * Math.min(1, K * dt);
    if (a > tgt) c.yr *= Math.exp(-K * (counter > 0 ? 1.5 : 0.6) * dt);
    // gas keeps the speed up through the slide (the push goes the way the car is travelling)
    if (inp.gas && sp < QD.max * 0.85){ const k = (arc ? 2.4 : 1.3) * dt; c.vx += Math.sin(vd) * k; c.vz += Math.cos(vd) * k; }
  }
  // drift points: bigger angle, more speed and a longer slide all score more
  function qDriftRate(dt, speed, vR){
    if (game.drift.pts === 0) QD.st = 0;
    QD.st += dt;
    const deg = Math.min(75, QD.ang * 57.3), tm = 1 + Math.min(2, QD.st / 2.5);
    QD.mult = tm;
    return Math.pow(Math.max(0, deg) / 25, 1.15) * Math.max(speed, Math.abs(vR)) * 5.2 * tm * dt;
  }
  function qDriftEnd(pts){
    QD.chain = game.time - QD.lastEnd < 3.2 && combo.pts > 0 ? QD.chain + 1 : 1; QD.lastEnd = game.time;
    let label = pts > 4000 ? 'MEGA DRIFT' : pts > 1800 ? 'HUGE DRIFT' : pts > 700 ? 'GREAT DRIFT' : 'DRIFT';
    if (QD.chain > 1){ label += ' · CHAIN x' + QD.chain; pts *= 1 + Math.min(1, (QD.chain - 1) * 0.25); }
    addStyle(label, Math.round(pts));
  }
  function qDriftLost(){
    if (!game.drift.on) return;
    if (game.drift.pts > 40 && game.mode === 'free'){ combo.feed.unshift({ label: 'DRIFT LOST', pts: 0, t: 2, cls: 'bad' }); combo.feed.length = Math.min(4, combo.feed.length); renderCombo(); QD.lostT = 1; $('qdPts').textContent = Math.round(game.drift.pts).toLocaleString('en-IN'); }
    game.drift.on = false; game.drift.pts = 0; QD.chain = 0; QD.on = false;
  }
  function qDriftHud(dt){
    const show = (game.state === 'play' && game.mode === 'free' && !game.onFoot && !game.inPlane && game.drift.on && game.drift.pts > 25) || QD.lostT > 0;
    if (QD.lostT > 0) QD.lostT -= dt;
    if (show !== QD.shown){ QD.shown = show; $('qDrift').hidden = !show; }
    $('qDrift').classList.toggle('lost', QD.lostT > 0);
    if (!show || QD.lostT > 0) return;
    QD.hudT -= dt; if (QD.hudT > 0) return; QD.hudT = 0.06;
    $('qdPts').textContent = Math.round(game.drift.pts).toLocaleString('en-IN');
    $('qdX').textContent = 'x' + (QD.mult || 1).toFixed(1);
    $('qdAng').style.width = clamp(QD.ang / 1.1, 0, 1) * 100 + '%';
  }

  // ---------- 2. crashes: flips and rolls, bits flying off, slow-mo crash cam ----------
  // flying parts: a small pool of bumper pieces, mirrors, hubcaps and trim (hidden when not in use, so they cost nothing)
  const QB = (() => {
    const geos = { bumper: new THREE.BoxGeometry(1.0, 0.17, 0.12), panel: new THREE.BoxGeometry(0.6, 0.05, 0.42), mirror: new THREE.BoxGeometry(0.2, 0.13, 0.09),
      hubcap: new THREE.CylinderGeometry(0.21, 0.21, 0.045, 12).rotateZ(Math.PI / 2), trim: new THREE.BoxGeometry(0.45, 0.06, 0.07) };
    const pool = [];
    for (let i = 0; i < 22; i++){ const m = new THREE.Mesh(geos.panel, new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.4, roughness: 0.45 })); m.visible = false; m.castShadow = false; scene.add(m); pool.push({ m, life: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, g: 0, s: 1 }); }
    return { geos, pool, i: 0 };
  })();
  function qDebris(c, n, wx, wz){
    if (!c || !c.mesh || n <= 0) return;
    n = Math.min(n, GFX_HIGH ? 6 : 3);
    const ud = c.mesh.userData, paint = (ud.bodyMat && ud.bodyMat.color) || null, g0 = c.gy || 0;
    const kinds = ['panel', 'mirror', 'hubcap', 'trim', 'panel', 'bumper'];
    for (let k = 0; k < n; k++){
      const p = QB.pool[QB.i++ % QB.pool.length], kind = k === 0 && n >= 3 ? 'bumper' : kinds[Math.floor(Math.random() * kinds.length)], m = p.m;
      m.geometry = QB.geos[kind];
      if (kind === 'hubcap'){ m.material.color.setHex(0xc8ccd4); m.material.metalness = 0.9; m.material.roughness = 0.25; }
      else if (kind === 'trim'){ m.material.color.setHex(0x1a1a1f); m.material.metalness = 0.2; m.material.roughness = 0.7; }
      else { if (paint) m.material.color.copy(paint); else m.material.color.setHex(0x9a9aa6); m.material.metalness = 0.5; m.material.roughness = 0.35; }
      const side = (Math.random() - 0.5) * 1.6;
      m.position.set(c.x + wx * 1.3 - wz * side, (c.y || 0) + 0.6 + Math.random() * 0.5, c.z + wz * 1.3 + wx * side);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); m.scale.setScalar(1);
      p.vx = (c.vx || 0) * 0.55 - wx * (2 + Math.random() * 4) + (Math.random() - 0.5) * 6; p.vz = (c.vz || 0) * 0.55 - wz * (2 + Math.random() * 4) + (Math.random() - 0.5) * 6;
      p.vy = 2.5 + Math.random() * 4.5; p.wx = (Math.random() - 0.5) * 18; p.wy = (Math.random() - 0.5) * 14; p.wz = (Math.random() - 0.5) * 18;
      p.g = g0; p.life = 7 + Math.random() * 3; p.kind = kind; m.visible = true;
    }
  }
  function qDebrisStep(dt){
    for (const p of QB.pool){
      if (p.life <= 0) continue;
      p.life -= dt; const m = p.m;
      if (p.life <= 0){ m.visible = false; continue; }
      const g = p.g + 0.04;
      if (m.position.y > g || p.vy > 0){
        p.vy -= game.GRAV * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt;
        m.rotation.x += p.wx * dt; m.rotation.y += p.wy * dt; m.rotation.z += p.wz * dt;
        if (m.position.y <= g){ m.position.y = g; if (p.vy < -2.5){ p.vy *= -0.3; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; p.wz *= 0.5; } else { p.vy = 0; p.vx *= 0.3; p.vz *= 0.3; m.rotation.x = p.kind === 'hubcap' ? 0 : Math.round(m.rotation.x / Math.PI) * Math.PI; m.rotation.z = p.kind === 'hubcap' ? Math.PI / 2 : Math.round(m.rotation.z / Math.PI) * Math.PI; } }
      } else if (p.kind === 'hubcap' && Math.hypot(p.vx, p.vz) > 0.5){ m.position.x += p.vx * dt; m.position.z += p.vz * dt; p.vx *= Math.exp(-1.2 * dt); p.vz *= Math.exp(-1.2 * dt); m.rotation.y += p.wy * dt * 0.3; }
      if (p.life < 0.8) m.scale.setScalar(Math.max(0.01, p.life / 0.8));
    }
  }
  // every real hit on a car can knock bits off it (on top of the dents and glass the damage system already does)
  wrap('damageCar', _dq => function(c, amt, wx, wz){
      const was = (c && c.dmg) || 0; _dq(c, amt, wx, wz);
      if (c && c.mesh && amt > 0.07 && (c.dmg || 0) > was) qDebris(c, Math.round(1 + amt * 10), wx || 0, wz || 0);
    });

  // the tumble: your car leaves the ground, rolls and flips with simple physics, lands, and you drive on (or flip back)
  game.QT = { on: false, car: null, roll: 0, pitch: 0, wr: 0, wp: 0, t: 0, rest: 0, righting: false, hc: 0.7, said: false, camCD: 0, slideA: 0 };
  const qHalf = c => { const s = c.spec.size, lift = c.spec.lift || 0.42; return { w: s[0] / 2, hh: Math.max(0.45, (s[1] + lift + ((c.spec.cabin && c.spec.cabin[1]) || 0.5)) / 2 - 0.05), L: s[2] / 2 }; };
  function qStartTumble(dv, nx, nz, o){
    const c = game.player; o = o || {};
    if (!c || game.QT.on || game.onFoot || c.onWater || game.loopRun || game.inPlane || game.state !== 'play') return;
    const sh = Math.sin(c.h), ch = Math.cos(c.h), side = nx * ch - nz * sh, fwd = nx * sh + nz * ch;
    const mag = clamp((dv - 12) * 0.45, 3.5, 11);
    game.QT.on = true; game.QT.car = c; game.QT.t = 0; game.QT.rest = 0; game.QT.righting = false; game.QT.said = false; game.QT.slideA = 0;
    game.QT.hc = qHalf(c).hh;
    game.QT.roll = o.roll || 0; game.QT.pitch = o.pitch || 0;
    game.QT.wr = o.wr !== undefined ? o.wr : -side * mag + (Math.random() - 0.5) * 2;
    game.QT.wp = o.wp !== undefined ? o.wp : -fwd * mag * 0.7 + (Math.random() - 0.5) * 1.5;
    if (Math.abs(game.QT.wr) + Math.abs(game.QT.wp) < 3) game.QT.wr = (Math.random() < 0.5 ? -1 : 1) * mag;
    c.vy = o.vy !== undefined ? o.vy : clamp(dv * 0.2, 3.5, 7.2); c.y += 0.05; c.onRamp = null; c.yr = (c.yr || 0) * 0.5;
    QD.on = false; qDriftLost(); comboBreak(); game.nosOn = false;
    game.shake = Math.max(game.shake, Math.min(1, dv / 25)); blip(80, .35, 'sawtooth'); emitShards(c.x, 1.2, c.z, 14, c.vx, c.vz);
    if (game.mode === 'free') gameEvent('flip', { dv });
    // the slow-mo crash cam for very big crashes (a Settings switch; never in online races)
    if ((dv > 27 || o.cam) && SET.crashSlow !== false && !qOnline() && !game.tdCam && !game.getaway && game.QT.camCD <= 0){ game.QT.camCD = 6; game.tdCam = { c, t: 0, dur: 1.7, side: Math.random() < 0.5 ? -1 : 1, q: true }; }
  }
  function qEndTumble(snap){
    if (!game.QT.on) return;
    const c = game.QT.car; game.QT.on = false;
    if (c){ c.roll = 0; c.slopeP = 0; if (snap){ c.vy = 0; } const b = c.mesh && c.mesh.userData.blob; if (b) b.visible = true; }
  }
  // lowest point of the tumbling body below its middle (a box turned by pitch and roll)
  const qExt = (H, r, p) => Math.abs(Math.cos(p) * Math.sin(r)) * H.w + Math.abs(Math.cos(p) * Math.cos(r)) * H.hh + Math.abs(Math.sin(p)) * H.L;
  function qPose(c, roll, pitch, hc){
    // turn the car round its middle instead of round its wheels: move it so the middle stays put
    const m = c.mesh, sr = Math.sin(roll), cr = Math.cos(roll), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const lx = -hc * sr, ly = hc * cr * cp, lz = hc * cr * sp, sh = Math.sin(c.h), ch = Math.cos(c.h);
    m.position.x -= lx * ch + lz * sh; m.position.y += hc - ly; m.position.z -= -lx * sh + lz * ch;
  }
  function qTumbleStep(dt){
    const c = game.player, H = qHalf(c); game.QT.t += dt; game.QT.camCD -= dt;
    c.x += c.vx * dt; c.z += c.vz * dt; c.vy -= game.GRAV * dt; c.y += c.vy * dt;
    const wall = collideWorld(c);
    if (wall > 6){ emitSparks(c.x, c.y + 0.6, c.z, 6); blip(110, .15, 'sawtooth'); game.QT.wr *= 0.7; }
    const g = c.gy || 0;
    game.QT.roll += game.QT.wr * dt; game.QT.pitch += game.QT.wp * dt; c.h += (c.yr || 0) * dt * 0.5; c.yr = (c.yr || 0) * Math.exp(-1.5 * dt);
    const low = c.y + game.QT.hc - qExt(H, game.QT.roll, game.QT.pitch);
    let touch = false;
    if (low <= g + 0.01){
      touch = true; c.y += g - low;
      const hitV = -c.vy;
      if (hitV > 2.5 && !game.QT.righting){
        c.vy = hitV * 0.32; game.QT.wr *= 0.72; game.QT.wp *= 0.68; c.vx *= 0.82; c.vz *= 0.82;
        const k = Math.min(1, hitV / 9); game.shake = Math.max(game.shake, 0.25 + k * 0.5); blip(70 + Math.random() * 40, .22, 'sawtooth'); landThud(0.5 + k);
        emitSparks(c.x, g + 0.3, c.z, 6 + Math.round(k * 8));
        if (hitV > 4.5){ const a = Math.random() * Q_TAU; damageCar(c, 0.02 + k * 0.035, Math.sin(a), Math.cos(a)); }
      } else if (c.vy < 0) c.vy = 0;
    }
    const sp = Math.hypot(c.vx, c.vz), up = Math.abs(wrapA(game.QT.roll)) < 0.35 && Math.abs(wrapA(game.QT.pitch)) < 0.35;
    const kr = Math.round(game.QT.roll / Math.PI), kp = Math.round(game.QT.pitch / Math.PI), dr = game.QT.roll - kr * Math.PI, dp = game.QT.pitch - kp * Math.PI;
    const upright = ((kr + kp) & 1) === 0;
    if (touch && !game.QT.righting){
      // on the ground: scrape along, and gravity tips it onto its wheels or its roof (it won't stay on its side or nose)
      const f = Math.exp(-(upright && Math.abs(dr) < 0.3 && Math.abs(dp) < 0.3 ? 1.2 : 3.2) * dt); c.vx *= f; c.vz *= f;
      game.QT.wr += -Math.sin(2 * dr) * 14 * dt; game.QT.wp += -Math.sin(2 * dp) * 14 * dt; game.QT.wr *= Math.exp(-2.6 * dt); game.QT.wp *= Math.exp(-3.2 * dt);
      // balanced on its nose, tail or side (gravity can't decide which way): tip it back onto its wheels
      const rr = wrapA(game.QT.roll), pp = wrapA(game.QT.pitch);
      if (Math.abs(Math.abs(pp) - Math.PI / 2) < 0.3) game.QT.wp += -Math.sign(pp) * 9 * dt;
      if (Math.abs(Math.abs(rr) - Math.PI / 2) < 0.3) game.QT.wr += -Math.sign(rr) * 9 * dt;
      if (!upright && sp > 3){ game.QT.slideA += dt * sp; if (game.QT.slideA > 3){ game.QT.slideA = 0; emitSparks(c.x, g + 0.2, c.z, 2); if (Math.random() < 0.5) blip(300 + Math.random() * 200, .05, 'sawtooth'); } }
    }
    // flipping back over (R, or by itself): once the hop is done, put it on its wheels for sure (it used to keep spinning)
    if (game.QT.righting){
      game.QT.rt = (game.QT.rt || 0) + dt;
      if ((touch && game.QT.rt > 0.7) || game.QT.rt > 1.6){
        let kr2 = Math.round(game.QT.roll / Math.PI); const kp2 = Math.round(game.QT.pitch / Math.PI); if ((kr2 + kp2) & 1) kr2++;
        if (kp2 & 1) c.h += Math.PI;
        game.QT.roll = game.QT.pitch = game.QT.wr = game.QT.wp = 0; c.y = g; qEndTumble(true); blip(660, .12, 'triangle');
        syncMesh(c, 0); return Math.abs(vFr(c));
      }
    }
    // stuck for far too long whatever happened: just put it back on its wheels
    if (game.QT.t > 14){ game.QT.roll = game.QT.pitch = game.QT.wr = game.QT.wp = 0; c.y = g; qEndTumble(true); syncMesh(c, 0); return Math.abs(vFr(c)); }
    // back on its wheels: drive on straight away
    if (touch && upright && Math.abs(dr) < 0.28 && Math.abs(dp) < 0.28 && Math.abs(game.QT.wr) < 3 && Math.abs(game.QT.wp) < 3 && c.vy < 1.5 && game.QT.t > 0.25){
      if (kp & 1) c.h += Math.PI;
      c.y = g; qEndTumble(true); if (game.QT.righting){ blip(660, .12, 'triangle'); }
      syncMesh(c, 0); return Math.abs(vFr(c));
    }
    // resting on its roof or side: flip it back by itself after a moment (or press R)
    if (touch && !upright && sp < 2.5 && Math.abs(game.QT.wr) < 1 && Math.abs(game.QT.wp) < 1){
      game.QT.rest += dt;
      if (!game.QT.said && game.QT.rest > 0.4){ game.QT.said = true; banner('', isTouch ? 'Flipping back over…' : keyName('reset') + ' · flip back over (or wait)', 'var(--peach)'); }
      if (game.QT.rest > 1.2) qRight();
    } else game.QT.rest = 0;
    if (game.QT.t > 5.5) qRight();
    c.roll = game.QT.roll; c.slip = 0;
    syncMesh(c, game.QT.pitch);
    qPose(c, game.QT.roll, game.QT.pitch, game.QT.hc);
    const ud = c.mesh.userData; if (ud.blob) ud.blob.visible = up;
    updateNitroFx(ud, false, dt); engineSmoke(dt, c);
    return sp;
  }
  // hop and roll back onto the wheels
  function qRight(){
    if (!game.QT.on || game.QT.righting) return;
    const c = game.QT.car, kr = Math.round(game.QT.roll / Math.PI), kp = Math.round(game.QT.pitch / Math.PI);
    game.QT.roll = kr * Math.PI; game.QT.pitch = kp * Math.PI; game.QT.righting = true; game.QT.rest = 0; game.QT.rt = 0;
    const air = 0.85; c.vy = game.GRAV * air / 2; c.y += 0.05;
    if ((kr + kp) & 1){ if (kr & 1) game.QT.wr = (Math.random() < 0.5 ? -1 : 1) * Math.PI / air; else game.QT.wp = Math.PI / air; } else { game.QT.wr = game.QT.wp = 0; }
    blip(300, .15, 'triangle');
  }
  RESET_FNS.unshift(() => { if (!game.QT.on || game.QT.car !== game.player) return false; if (game.QT.righting) return true; qRight(); return true; });
  wrap('placePlayer', _pp => function(x, z, h){ qEndTumble(true); QA.air = false; QA.p = QA.r = 0; return _pp(x, z, h); });

  // ---------- 4. stunts: flips and rolls in the air off ramps and jumps ----------
  const QA = { air: false, ok: false, p: 0, r: 0, wp: 0, wr: 0, yaw: 0, ph: 0, t: 0, x0: 0, z0: 0, held: {}, vy: 0, landP: 0, landR: 0, tips: +(store.get('roadRiot.qTips') || 0) };
  function qAirStep(dt){
    // the admin flying-car power: Space lifts and the arrows steer, so no flips or spins (they made the car spin while flying)
    if (typeof L.ABUSE !== 'undefined' && L.ABUSE.fly){ QA.air = false; QA.p = QA.r = QA.wp = QA.wr = QA.landP = QA.landR = 0; return; }
    const c = game.player, gy = c.gy || 0, air = c.y - gy > 0.02 && !c.onRamp;
    const st = qSteerIn();
    if (air && !QA.air){
      QA.air = true; QA.ok = c.vy > 3.5 && !game.loopRun; QA.p = QA.r = QA.wp = QA.wr = QA.yaw = 0; QA.t = 0; QA.ph = c.h; QA.x0 = c.x; QA.z0 = c.z;
      QA.held = { gas: !!keys.gas, brake: !!keys.brake, steer: st !== 0 };
      if (QA.ok && QA.tips < 3 && c.vy > 6){ QA.tips++; store.set('roadRiot.qTips', QA.tips); banner('STUNT TIME!', isTouch ? 'In the air: gas = front flip · brake = back flip · steer = roll' : `In the air: ${keyName('gas')} front flip · ${keyName('brake')} back flip · ${keyName('left')}/${keyName('right')} roll · ${keyName('hand')}+steer spin`, 'var(--cyan)'); }
    }
    if (air && QA.air){
      QA.t += dt; QA.yaw += wrapA(c.h - QA.ph); QA.ph = c.h; QA.vy = c.vy;
      if (!QA.ok && c.y - gy > 3 && QA.t > 0.3) QA.ok = !game.loopRun;
      if (!keys.gas) QA.held.gas = false; if (!keys.brake) QA.held.brake = false; if (!st) QA.held.steer = false;
      if (QA.ok){
        const gasIn = keys.gas && !QA.held.gas, brIn = keys.brake && !QA.held.brake, stIn = QA.held.steer ? 0 : st;
        const tp = (gasIn ? 1 : 0) - (brIn ? 1 : 0), tr = keys.hand ? 0 : stIn, ty = keys.hand ? stIn : 0;
        // hold a key to spin, let go and the spin stops quickly
        QA.wp += (tp * 6.4 - QA.wp) * Math.min(1, dt * (tp ? 5 : 9));
        QA.wr += (-tr * 6.6 - QA.wr) * Math.min(1, dt * (tr ? 5 : 9));
        if (ty){ c.h += ty * 5.2 * dt; QA.yaw += ty * 5.2 * dt; QA.ph = c.h; }
        QA.p += QA.wp * dt; QA.r += QA.wr * dt;
        QA.idle = tp || tr ? 0 : (QA.idle || 0) + dt;
        // no keys held: the car levels itself out if it's close (faster near the ground, and more help in Arcade)
        if (QA.idle > 0.12){
          const near = c.vy < 0 && c.y - gy < Math.max(1.5, -c.vy * 0.45), k = Math.min(1, dt * (near ? 6 : 2.5) * qAssist()), tP = Math.round(QA.p / Q_TAU) * Q_TAU, tR = Math.round(QA.r / Q_TAU) * Q_TAU;
          if (Math.abs(QA.p - tP) < 1.2){ QA.p += (tP - QA.p) * k; QA.wp *= 1 - k; }
          if (Math.abs(QA.r - tR) < 1.2){ QA.r += (tR - QA.r) * k; QA.wr *= 1 - k; }
        }
      }
    }
    if (!air && QA.air){ QA.air = false; if (QA.ok) qLand(); else { QA.p = QA.r = 0; } }
    // the extra spin on top of the normal pose
    const ex = QA.air ? [QA.p, QA.r] : [QA.landP, QA.landR];
    if (!QA.air && (QA.landP || QA.landR)){ const k = Math.exp(-14 * dt); QA.landP *= k; QA.landR *= k; if (Math.abs(QA.landP) + Math.abs(QA.landR) < 0.01) QA.landP = QA.landR = 0; }
    if (ex[0] || ex[1]){ c.mesh.rotation.x += ex[0]; c.mesh.rotation.z += ex[1]; qPose(c, ex[1], ex[0], qHalf(c).hh); const b = c.mesh.userData.blob; if (b) b.visible = Math.abs(wrapA(ex[0])) < 0.6 && Math.abs(wrapA(ex[1])) < 0.6; }
  }
  function qLand(){
    const c = game.player, kp = Math.round(QA.p / Q_TAU), kr = Math.round(QA.r / Q_TAU), ep = QA.p - kp * Q_TAU, er = QA.r - kr * Q_TAU;
    if (Math.abs(ep) > 0.8 || Math.abs(er) > 0.8){
      // landed on the nose, the roof or a side: crash!
      qTrickPop([['CRASH LANDING', 0]], true);
      const imp = Math.max(4, -QA.vy), sp = Math.hypot(c.vx, c.vz);
      QA.p = QA.r = 0;
      qStartTumble(12 + imp * 1.5, 0, 0, { roll: er, pitch: ep, wr: QA.wr * 0.6 + (Math.abs(er) > 0.8 ? Math.sign(er) * 3 : 0), wp: QA.wp * 0.6 + (Math.abs(ep) > 0.8 ? Math.sign(ep) * 3 : 0), vy: Math.min(4, imp * 0.3), cam: imp > 12 && sp > 20 });
      damageCar(c, 0.05 + Math.min(0.12, imp * 0.008), 0, 0);
      return;
    }
    const T = [], n = (k, w) => (k > 1 ? (['', '', 'DOUBLE ', 'TRIPLE ', 'QUAD '][k] || k + 'x ') : '') + w;
    if (kp) T.push([n(Math.abs(kp), kp > 0 ? 'FRONT FLIP' : 'BACK FLIP'), Math.round((kp > 0 ? 900 : 1050) * Math.abs(kp) * (Math.abs(kp) > 1 ? 1.3 : 1))]);
    if (kr) T.push([n(Math.abs(kr), 'BARREL ROLL'), Math.round(800 * Math.abs(kr) * (Math.abs(kr) > 1 ? 1.3 : 1))]);
    const spins = Math.floor((Math.abs(QA.yaw) + 0.6) / Q_TAU); if (spins) T.push([(spins * 360) + ' SPIN', 600 * spins]);
    const dist = Math.hypot(c.x - QA.x0, c.z - QA.z0); if (dist > 38) T.push([`LONG JUMP ${Math.round(dist)} M`, Math.round(dist * 8)]);
    const rot = kp || kr || spins;
    if (rot && Math.abs(ep) < 0.15 && Math.abs(er) < 0.15) T.push(['PERFECT LANDING', 300]);
    if (T.filter(t => !/LANDING|LONG/.test(t[0])).length > 1) T.push(['STUNT COMBO', 500]);
    QA.landP = ep; QA.landR = er; QA.p = QA.r = 0;
    if (!T.length) return;
    qTrickPop(T);
    if (game.mode === 'free') for (const [l, p] of T) addStyle(l, p);
    ST.flips = (ST.flips || 0) + Math.abs(kp) + Math.abs(kr);
    if (rot){ blip(1320, .12, 'triangle'); setTimeout(() => blip(1760, .16, 'triangle'), 90); }
  }
  // big trick names in the middle of the screen (in every mode; the combo feed shows them in Free Roam too)
  let qTrickT = 0;
  function qTrickPop(list, bad){   // group AG: through the one-at-a-time message line, as a small low-priority message
    const pts = list.reduce((a, [, p]) => a + (p || 0), 0);
    banner(list.map(([l]) => l).join(' + '), pts ? '+' + pts.toLocaleString('en-IN') : '', bad ? 'var(--pink)' : 'var(--peach)', 0);
  }

  // ---------- the player's car each frame: crash check, tumble, stunts ----------
  wrap('updatePlayerCar', _upc => function(dt){
      const c = game.player;
      if (game.QT.on && (game.QT.car !== c || (typeof RWD !== 'undefined' && RWD.on))) qEndTumble(true);
      if (game.QT.on) return qTumbleStep(dt);
      const vx0 = c.vx, vz0 = c.vz, x0 = c.x, z0 = c.z, sp0 = Math.hypot(vx0, vz0), loop0 = !!game.loopRun, rw = typeof RWD !== 'undefined' && RWD.on, d0 = game.drift.on;
      const speed = _upc(dt);
      if (game.player !== c || game.state !== 'play') return speed;
      game.QT.camCD -= dt;
      // a sudden big change of speed in one step = you hit something hard
      const dvx = c.vx - vx0, dvz = c.vz - vz0, dv = Math.hypot(dvx, dvz), moved = Math.hypot(c.x - x0, c.z - z0);
      if (!rw && !loop0 && !game.loopRun && !c.onWater && !(c.pit > 0) && moved < sp0 * dt * 2 + 4 && !(typeof L.ABUSE !== 'undefined' && L.ABUSE.fly)){
        if (dv > 9 && d0) qDriftLost();
        // the harder the hit, the likelier a flip (heavy trucks hardly ever; races flip less so a wall doesn't ruin them)
        const race1 = game.mode === 'race', need = (c.spec.monster || c.spec.swat ? 32 : 22) + (race1 ? 8 : 0);
        if (sp0 > 16 && dv > need && Math.random() < Math.min(0.9, (dv - need) / (race1 ? 20 : 12) + 0.15)){ qStartTumble(dv, dvx / dv, dvz / dv); QA.air = false; return speed; }
      }
      qAirStep(dt);
      qPopsQuiet(dt, speed);
      if (QE.flameT > 0) qFlameStep(dt);
      return speed;
    });

  // traffic cars can flip too when you hit them hard
  const QTR = [];
  function qTrafficStep(dt){
    for (const t of game.traffic){
      const h = t.hit || 0;
      if (h > (t._qh || 0) + 0.5 && !t.qT && !t.crushed && t.mesh.visible !== false && game.player && !game.onFoot && Math.hypot(t.x - game.player.x, t.z - game.player.z) < 8){
        const hs = Math.hypot(t.vx - (t._qvx || 0), t.vz - (t._qvz || 0));   // how hard your car shoved it
        if (hs > 11 && Math.random() < clamp((hs - 11) / 10, 0.3, 0.9)){
          const s = Math.random() < 0.5 ? -1 : 1;
          t.qT = { roll: 0, pitch: 0, wr: s * clamp(hs * 0.5, 4, 10), wp: (Math.random() - 0.5) * 3, rest: 0, right: false, x: t.x, z: t.z };
          t.vy = clamp(hs * 0.24, 3, 7); t.y = Math.max(t.y || 0, 0.05); t.hit = Math.max(t.hit, 6); QTR.push(t);
          qDebris(t, 2 + (Math.random() * 2 | 0), -Math.sin(t.h), -Math.cos(t.h)); emitShards(t.x, 1.2, t.z, 10, t.vx, t.vz);
          if (game.mode === 'free') addStyle('FLIPPED IT!', 300);
        }
      }
      t._qh = t.hit || 0; t._qvx = t.vx || 0; t._qvz = t.vz || 0;
    }
    for (let i = QTR.length - 1; i >= 0; i--){
      const t = QTR[i], T = t.qT;
      if (!T || Math.hypot(t.x - T.x, t.z - T.z) > 25){ if (T) t.qT = null; QTR.splice(i, 1); continue; }   // towed away / reused
      T.x = t.x; T.z = t.z;
      T.roll += T.wr * dt; T.pitch += T.wp * dt;
      const ground = !(t.y > 0.001) && !(t.vy > 0);
      const kr = Math.round(T.roll / Math.PI), kp = Math.round(T.pitch / Math.PI), dr = T.roll - kr * Math.PI, dp = T.pitch - kp * Math.PI;
      if (ground){
        if (Math.abs(T.wr) > 4 && !T.right){ t.vy = Math.abs(T.wr) * 0.35; t.y = 0.02; T.wr *= 0.6; emitSparks(t.x, 0.4, t.z, 4); }
        else { T.wr += -Math.sin(2 * dr) * 14 * dt; T.wp += -Math.sin(2 * dp) * 14 * dt; T.wr *= Math.exp(-3 * dt); T.wp *= Math.exp(-3.5 * dt); }
        const upright = ((kr + kp) & 1) === 0;
        if (upright && Math.abs(dr) < 0.08 && Math.abs(dp) < 0.08 && Math.abs(T.wr) < 0.6){ if (kp & 1) t.h += Math.PI; t.qT = null; QTR.splice(i, 1); t.mesh.rotation.x = 0; t.mesh.rotation.z = 0; continue; }
        if (!upright && Math.abs(T.wr) < 0.8){ T.rest += dt; t.hit = Math.max(t.hit, 0.8); if (T.rest > 4){ T.rest = 0; T.roll = kr * Math.PI; T.pitch = kp * Math.PI; t.vy = 4.2; t.y = 0.05; if (kr & 1) T.wr = Math.PI / 0.85; else T.wp = Math.PI / 0.85; T.right = true; } }
      }
      t.mesh.rotation.x = T.pitch; t.mesh.rotation.z = T.roll; qPose(t, T.roll, T.pitch, 0.7);
    }
  }

  // ---------- 3. engines: a voice for every car ----------
  // electric cars get their own silent-motor profile (no petrol bangs, pops or gear changes) and a motor whine instead
  ENGINE_PROFILES.electric = { cyl: 4, style: 'even', idle: 800, red: 3000, f: [[200, 1, 0], [600, 1, 0], [1500, 1, 0]], echo: 2, muf: [1000, 3000], sub: 0, howl: [1, 0], vol: 0 };
  for (const c of CARS) if (mfxEV(c)){ ENGINE_OF[c.id] = 'electric'; ENGINE_VOICE[c.id] = [4, 0, 'even']; }
  const QE = { built: false, ev: false, flameT: 0, vid: null, var: 1, mix: [0.3, 1, 0.35], hl: 0.06, flames: [] };
  // a little bit different for every car: its exhaust notes move up or down a few percent with the car (and its power)
  const qHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; };
  const Q_MIX = { muscle: [0.55, 1, 0.25, 0.08], supercar: [0.1, 0.8, 0.7, 0.05], racer: [0.08, 0.7, 0.8, 0.05], six: [0.25, 1, 0.4, 0.06], four: [0.2, 1, 0.45, 0.055], boxer: [0.45, 1, 0.3, 0.07], bike: [0.1, 0.8, 0.7, 0.05], single: [0.6, 1, 0.2, 0.06] };
  function qBuildAudio(){
    if (QE.built || !game.actx || !game.engGain) return; QE.built = true;
    const A = game.actx, gain = v => { const g = A.createGain(); g.gain.value = v; return g; }, osc = t => { const o = A.createOscillator(); o.type = t; o.start(); return o; };
    // harmonics: half, one and two times the firing note, soft and filtered by the revs, under the exhaust sound
    QE.hLP = A.createBiquadFilter(); QE.hLP.type = 'lowpass'; QE.hLP.frequency.value = 600; QE.hLP.Q.value = 0.7; QE.hOut = gain(0); QE.hLP.connect(QE.hOut); QE.hOut.connect(game.engGain);
    QE.h = ['sine', 'triangle', 'sine'].map(t => { const o = osc(t), g = gain(0); o.connect(g); g.connect(QE.hLP); return { o, g }; });
    // electric motor: a rising whine (two tones), a faint high inverter note and a soft hum
    QE.evOut = gain(0); toBus(QE.evOut, 0.06); const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.connect(QE.evOut);
    QE.e = [['sine', 1], ['triangle', 0.22], ['sine', 0.05], ['sine', 0.35]].map(([t, v]) => { const o = osc(t), g = gain(v); o.connect(g); g.connect(lp); return { o, g, v }; });
  }
  wrap('setEngineVoice', _sv => function(id){
      const was = ES.voice; _sv(id);
      if (ES.voice !== id || was === id || !ES.pipe) return;
      const P = engineProfile(id), spec = CARS.find(c => c.id === id) || (game.player && game.player.spec) || {}, h = qHash(id), t = game.actx.currentTime;
      QE.var = 0.9 + h * 0.2 + clamp(((spec.max || 50) - 50) / 60, -0.1, 0.12);   // faster cars sit a little higher
      P.f.forEach(([hz, q, g], i) => ES.pipe[i].frequency.setValueAtTime(hz * QE.var * (1 + (i - 1) * (h - 0.5) * 0.08), t));
      const name = ENGINE_OF[id] || 'four'; QE.mix = Q_MIX[name] || Q_MIX.four; QE.ev = name === 'electric';
    });
  // gear changes cut the power for a moment; backfires pop out of the pipes with a flash of flame (not on electric cars)
  wrap('exhaustPop', _ep => function(big){ if (QE.ev && !game.onFoot && !game.inPlane) return; _ep(big); if (!game.onFoot && !game.inPlane && game.player && game.state === 'play') qFlame(big); });
  wrap('blowOff', _bo => function(){ if (QE.ev) return; _bo(); });
  wrap('gearClunk', _gc => function(s){ if (QE.ev) return; _gc(s); });
  const qFlameMat = () => new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, 0.38, 0.06).multiplyScalar(HDR * 0.85), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (let i = 0; i < 6; i++){ const s = new THREE.Sprite(qFlameMat()); s.visible = false; scene.add(s); QE.flames.push({ s, life: 0, max: 0.1 }); }
  const _qv = new THREE.Vector3(), _qd = new THREE.Vector3();
  function qFlame(big){
    const ud = game.player.mesh && game.player.mesh.userData, N = ud && ud.nitroFx; if (!N || !N.tips || !N.tips.length || game.camMode === 3) return;
    ud.bodyG.updateWorldMatrix(true, false);
    N.tips.forEach((T, i) => {
      const F = QE.flames[(QE.fi = (QE.fi || 0) + 1) % QE.flames.length];
      _qv.copy(T.pos).addScaledVector(T.dir, 0.12 + Math.random() * 0.1); ud.bodyG.localToWorld(_qv);
      F.s.position.copy(_qv); F.life = F.max = (big ? 0.14 : 0.09) + Math.random() * 0.04; F.size = (big ? 0.95 : 0.6) * (0.8 + Math.random() * 0.4) * Math.max(0.6, (T.r || 0.06) / 0.06 * 0.6);
      F.s.visible = true; F.s.material.opacity = 1; F.s.scale.setScalar(F.size * 0.5);
    });
    QE.flameT = 0.2;
  }
  // with the sound off there are no pops to hear, but you still see the flames when you lift off at high revs
  function qPopsQuiet(dt, speed){
    const gas = !!(keys.gas || game.nosOn);
    if (game.actx && !game.muted){ QE.gasT = 0; QE.qPop = 0; return; }
    const id = game.player.spec.id, sporty = (engineProfile(id).cyl >= 6 || !!(ENGINE_VOICE[id] || [])[1] || (game.player.owned && game.save.up.turbo)) && !mfxEV(game.player.spec);
    if (QE.wasGasQ && !gas && speed > 14 && QE.gasT > 0.6 && sporty) QE.qPop = 1;
    QE.gasT = gas ? (QE.gasT || 0) + dt : 0; QE.wasGasQ = gas;
    if (QE.qPop > 0){ QE.qPop -= dt; if (Math.random() < dt * 5) qFlame(Math.random() < 0.3); }
  }
  function qFlameStep(dt){
    QE.flameT -= dt;
    for (const F of QE.flames){ if (F.life <= 0) continue; F.life -= dt; if (F.life <= 0){ F.s.visible = false; continue; } const k = F.life / F.max; F.s.scale.setScalar(F.size * (1.2 - k * 0.6)); F.s.material.opacity = k; F.s.material.rotation += dt * 9; }
  }
  wrap('updateEngineSound', _ues => function(dt, speed){
      _ues(dt, speed);
      if (!game.actx || !ES.o1) return;
      qBuildAudio(); if (!QE.h) return;
      const t = game.actx.currentTime, set = (p, v, tc) => p.setTargetAtTime(v, t, tc || 0.04);
      const kind = game.onFoot ? 'off' : game.inSurface ? 'rover' : game.inSpace ? 'space' : game.inRocket ? 'rocket' : game.inPlane ? 'jet' : 'car', mute = game.muted || game.state !== 'play';
      const car = kind === 'car' && game.player && !mute;
      if (car && !QE.ev){
        const EP = engineProfile(game.player.spec.id), gas = !!(keys.gas || game.nosOn) && game.mode !== null, r = clamp(ES.rpm / EP.red, 0, 1.05), f = ES.rpm / 60 * EP.cyl / 2;
        const M = QE.mix, load = gas ? 1 : 0.3, cut = ES.shiftT > 0 ? 0.25 : 1;
        set(QE.h[0].o.frequency, Math.max(18, f * 0.5)); set(QE.h[1].o.frequency, f); set(QE.h[2].o.frequency, f * 2);
        for (let i = 0; i < 3; i++) set(QE.h[i].g.gain, M[i] * 0.33);
        set(QE.hLP.frequency, 180 + f * (gas ? 2.2 : 1.3) + r * 900);
        set(QE.hOut.gain, M[3] * (0.55 + load * 0.45) * cut * (game.QT.on ? 0.6 : 1), 0.05);
        // louder overall (the mixer's compressor stops it getting harsh), with a deeper dip on each gear change
        const master = (0.11 + (gas ? 0.07 : 0.02) + r * 0.07) * EP.vol * (ES.shiftT > 0 ? 0.42 : 1) * (game.camMode === 3 ? 0.85 : 1) * 1.25;
        set(game.engGain.gain, master, 0.05);
        // the turbo spooling up: a whoosh you can hear
        const bst = ES.boost || 0; if (bst > 0.02) set(ES.tAirG.gain, bst * 0.013 + (game.nosOn ? 0.012 : 0), 0.1);
      } else set(QE.hOut.gain, 0, 0.05);
      // electric cars: whine rises with speed, louder when you press the gas
      if (car && QE.ev){
        const gas = !!(keys.gas || game.nosOn), sp = Math.abs(speed), w = 70 + sp * 34 * QE.var, vol = sp < 0.5 && !gas ? 0 : (0.025 + (gas ? 0.04 : 0.012)) * clamp(0.35 + sp / 30, 0, 1.2);
        set(QE.e[0].o.frequency, w); set(QE.e[1].o.frequency, w * 2.02); set(QE.e[2].o.frequency, 5200 + sp * 40 + (gas ? 600 : 0)); set(QE.e[3].o.frequency, w * 0.5);
        set(QE.evOut.gain, vol * (game.nosOn ? 1.4 : 1), 0.06); set(game.engGain.gain, 0, 0.05);
      } else set(QE.evOut.gain, 0, 0.08);
    });

  // ---------- per-frame bits: crash cam skip, debris, traffic flips, HUD ----------
  const qSkip = e => { if (game.tdCam && game.tdCam.q && game.tdCam.t > 0.25 && !(e.code && /^(Shift|Control|Alt|Meta)/.test(e.code))) game.tdCam.t = game.tdCam.dur; };
  addEventListener('keydown', qSkip); addEventListener('pointerdown', qSkip);
  onHook('frame', (realDt, dt) => {
    qDebrisStep(dt);
    if (QTR.length || game.state === 'play') qTrafficStep(dt);
    if (QE.flameT > 0 && (game.state !== 'play' || game.onFoot)) qFlameStep(dt);
    qDriftHud(realDt);
    if (qTrickT > 0){ qTrickT -= realDt; if (qTrickT <= 0 || game.state !== 'play') $('qTrick').hidden = true; }
    if (game.tdCam && game.tdCam.q && game.state === 'play' && (qOnline() || SET.crashSlow === false)) game.tdCam.t = game.tdCam.dur;
  });
  onHook('start', () => { game.QT.on = false; QA.air = false; QA.p = QA.r = QA.landP = QA.landR = 0; QD.on = false; QD.chain = 0; });
  // Settings: switch the slow-mo crash cam on or off
  setTimeout(() => {
    const b = $('setCB'); if (!b || $('setCrash')) return;
    b.insertAdjacentHTML('afterend', '<button class="btn" id="setCrash">Crash slow-mo: On</button>');
    const lab = () => { $('setCrash').textContent = 'Crash slow-mo: ' + (SET.crashSlow === false ? 'Off' : 'On'); };
    $('setCrash').onclick = () => { SET.crashSlow = SET.crashSlow === false; saveSet(); lab(); };
    wrap('renderSettings', _rs => function(){ _rs(); lab(); }); lab();
  }, 0);
}
