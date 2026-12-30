// @ts-nocheck — converted from src/legacy/320-F-levels-festival-floods.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, MAP_DRAWERS, MARK_FINDERS, ST, api, clamp, define, fmt, fmtR, game, gameEvent, keys, lerp, onHook, raw, store, wrapA } from '@core';

/** boots exactly where src/legacy/320-F-levels-festival-floods.js used to run (src/modules/index.ts) */
export const slot = '320-F-levels-festival-floods';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly FX: any;
    readonly starStr: any;
    readonly starsOf: any;
    readonly inCar: any;
    chainBanner: any;
    readonly FLOOD_SPOTS: any;
    readonly FL: any;
    floodAt: any;
    readonly FEST: any;
    festCleanup: any;
    festMini: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, renderer, HDR, scene, camera, hemi, sun, post, extraBoxes, groundUni, refl,
    hillRoad, makeLabel, makeBeacon, mergeStatic, paintGeo, mergeColored, makePerson, animPerson, persist, focus,
    arrow, env, noiseBuffer, isTouch, toBus, blip, banner, addCash, ISLANDS, BRIDGES, combo, addStyle,
    emitSmoke, emitSpray, mtof, keyCode, playerLevel, levelXP, addXP } = L;
  define({ startFestEvent: startFestEventBase });   // wrappable: wrap('startFestEvent', next => …)
  provide({ get FX(){ return FX; }, get starStr(){ return starStr; }, get starsOf(){ return starsOf; },
    get inCar(){ return inCar; }, chainBanner, get FLOOD_SPOTS(){ return FLOOD_SPOTS; }, get FL(){ return FL; },
    floodAt, get FEST(){ return FEST; }, festCleanup, festMini });
  // ---
  /*@@JS_F@@*/
  /* ================= group F: levels & skill chains, Marina Rush Fest, speed cameras & danger signs, monsoon floods, golden hour ================= */
  const FX = { ev: null, hudT: 0, lvTxt: '', chainTxt: '', bigT: 0 };
  const T2 = () => { const t = game.save.traps2 || (game.save.traps2 = {}); if (!t.s) t.s = {}; if (!t.d) t.d = {}; return t; };   // best speed (km/h) per camera, best jump (m) per danger sign
  const FSAVE = () => game.save.fest || (game.save.fest = { stars: {} });
  const starStr = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  const starsOf = (v, th) => th.reduce((n, t) => n + (v >= t ? 1 : 0), 0);
  const inCar = () => game.player && !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface;

  // ---------- XP from everything you do ----------
  onHook('event', (type, d) => {
    if (type === 'trick') addXP((d.pts || 0) / 20, 'Tricks');
    else if (type === 'race') addXP(([300, 200, 120][d.place - 1] || 60) * (d.online ? 1.5 : 1), 'Race');
    else if (type === 'mission' && d.ok) addXP(d.story >= 0 ? 400 : 250, 'Mission');
    else if (type === 'escape') addXP(d.stars * 120 + (d.hidden ? 60 : 0), 'Escaped the police');
    else if (type === 'takedown') addXP(d.swat ? 80 : 40, 'Takedown');
    if (type === 'trick') chainTrick();
  });

  // ---------- HUD: level bar under the cash, chain-level bar in the combo box ----------
  $('cash').insertAdjacentHTML('afterend', '<div id="lvBox"><b id="lvN">LV 1</b><span class="lvBar"><i id="lvFill"></i></span></div>');
  document.querySelector('#combo .cbar').insertAdjacentHTML('afterend', '<div id="chainRow"><span id="chainLv">CHAIN</span><span class="chBar"><i id="chainFill"></i></span></div>');
  $('tc').insertAdjacentHTML('beforeend', '<div id="festBox" hidden><div id="fbT"></div><div id="fbO"></div><div id="fbTime"></div></div>');
  $('clock').insertAdjacentHTML('afterend', '<div id="monsoonTag" hidden>MONSOON SEASON · FLOODS</div>');
  function updLevelHud(){
    const lv = playerLevel(), a = levelXP(lv), b = levelXP(lv + 1), txt = 'LV ' + lv;
    if (txt !== FX.lvTxt){ FX.lvTxt = txt; $('lvN').textContent = txt; }
    $('lvFill').style.width = (clamp((ST.xp - a) / (b - a), 0, 1) * 100).toFixed(1) + '%';
  }

  // ---------- skill chains: every trick in one combo grows the chain; milestones pay a bonus and get a big banner ----------
  const CHAIN = [[0, 'CHAIN'], [3, 'NICE CHAIN'], [6, 'GREAT CHAIN'], [10, 'AWESOME CHAIN'], [15, 'INSANE CHAIN'], [22, 'LEGENDARY CHAIN'], [30, 'RIOT MASTER']];
  const SK = { cnt: 0, lvl: 0, sd: 0, sdCd: 0, slip: 0, slipCd: 0, wrong: 0, wrongCd: 0, two: 0, twoCd: 0, burn: 0, burnCd: 0, land: -99, wasAir: false, wasDrift: false, driftJump: false, ph: 0, passCd: 0, splashCd: 0 };
  function chainTrick(){
    SK.cnt++;
    let lv = 0; while (lv < CHAIN.length - 1 && SK.cnt >= CHAIN[lv + 1][0]) lv++;
    if (lv > SK.lvl){
      SK.lvl = lv; const bonus = 250 * lv * lv;
      combo.pts += bonus; combo.t = 3.5; combo.feed.unshift({ label: CHAIN[lv][1] + ' BONUS', pts: bonus, t: 2.6, cls: 'good' }); if (combo.feed.length > 4) combo.feed.length = 4;
      chainBanner(CHAIN[lv][1] + '!', `${SK.cnt} tricks in a row · +${fmtR(bonus)}`);
      blip(990, .12, 'triangle'); setTimeout(() => blip(1320, .14, 'triangle'), 90); setTimeout(() => blip(1760, .2, 'triangle'), 180);
    }
  }
  function chainBanner(main, sub){
    banner(main, sub, 'var(--gold)', 1);   // small and at the top like every other message now (group AG)
  }
  function updChainHud(){
    if (combo.pts <= 0 && SK.cnt){ SK.cnt = 0; SK.lvl = 0; }
    const lo = CHAIN[SK.lvl][0], hi = SK.lvl < CHAIN.length - 1 ? CHAIN[SK.lvl + 1][0] : lo + 1, k = SK.lvl < CHAIN.length - 1 ? (SK.cnt - lo) / (hi - lo) : 1;
    const txt = CHAIN[SK.lvl][1] + ' · ' + SK.cnt;
    if (txt !== FX.chainTxt){ FX.chainTxt = txt; $('chainLv').textContent = txt; $('chainFill').style.width = (clamp(k, 0, 1) * 100) + '%'; $('chainRow').className = 'cl' + SK.lvl; }
  }
  // new tricks, spotted while you drive in Free Roam
  function detectTricks(dt, speed){
    const kmh = speed * 3.6, hy = game.player.y - (game.player.gy || 0), air = hy > 0.02 && !game.player.onRamp;
    const fx = Math.sin(game.player.h), fz = Math.cos(game.player.h);
    // Speed Demon: hold 200+ km/h
    SK.sdCd -= dt;
    if (kmh > 200 && !air){ SK.sd += dt; if (SK.sd > 1.5 && SK.sdCd <= 0){ addStyle('SPEED DEMON', Math.round(kmh * 2)); SK.sdCd = 5; SK.sd = 0; } } else SK.sd = 0;
    // Slipstream: tuck in close behind a car going your way (and get a little tow)
    let draft = false; SK.slipCd -= dt; SK.passCd -= dt;
    if (speed > 12 && !air) for (const t of game.traffic){
      const dx = t.x - game.player.x, dz = t.z - game.player.z; if (Math.abs(dx) > 22 || Math.abs(dz) > 22){ t.fAh = undefined; continue; }
      const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx), same = Math.cos(wrapA(t.h - game.player.h)) > 0.75;
      if (!t.hit && same && ahead > 3.5 && ahead < 16 && side < 1.8) draft = true;
      // Clean Pass: overtake a car close by without touching it
      if (t.fAh !== undefined && t.fAh > 0.5 && ahead <= 0.5 && side > 3 && side < 6.5 && same && !t.hit && speed > (t.speed || 0) + 3 && SK.passCd <= 0){ addStyle('CLEAN PASS', 220); SK.passCd = 0.8; }
      t.fAh = ahead;
    }
    if (draft){ SK.slip += dt; game.player.vx += fx * 2.4 * dt; game.player.vz += fz * 2.4 * dt; if (SK.slip > 0.9 && SK.slipCd <= 0){ addStyle('SLIPSTREAM', 260); SK.slipCd = 4; } } else SK.slip = Math.max(0, SK.slip - dt * 2);
    // Wrong Way: fast down the other side of a city road
    let wrong = false, junction = false; SK.wrongCd -= dt;
    if (!air && speed > 14 && Math.abs(game.player.x) < 490 && Math.abs(game.player.z) < 490){
      const ox = game.player.x - nearestRoad(game.player.x), oz = game.player.z - nearestRoad(game.player.z);
      if (Math.abs(ox) < 8.5 && Math.abs(oz) > 11 && Math.abs(game.player.vz) > Math.abs(game.player.vx) * 2) wrong = ox * Math.sign(game.player.vz) < -1.5;
      else if (Math.abs(oz) < 8.5 && Math.abs(ox) > 11 && Math.abs(game.player.vx) > Math.abs(game.player.vz) * 2) wrong = oz * Math.sign(game.player.vx) > 1.5;
      else junction = Math.abs(ox) < 11 && Math.abs(oz) < 11;   // crossing a junction doesn't break the run
    }
    if (junction && SK.wrong > 0) SK.wrong += dt;
    else if (wrong){ SK.wrong += dt; if (SK.wrong > 1.6 && SK.wrongCd <= 0){ addStyle('WRONG WAY', 120 + Math.round(speed * 4)); SK.wrongCd = 2.5; SK.wrong = 0; } } else SK.wrong = 0;
    // Two-Wheeler: a tight turn at speed lifts the inside wheels
    const dh = wrapA(game.player.h - SK.ph) / Math.max(dt, 1e-3); SK.ph = game.player.h; SK.twoCd -= dt;
    const vR = Math.abs(game.player.vx * fz - game.player.vz * fx), lat = Math.abs(dh) * speed;
    if (!air && speed > 20 && lat > 11 && vR < 4 && !game.player.spec.bike){ SK.two += dt; game.player.roll = (game.player.roll || 0) + (Math.sign(dh) * clamp(SK.two * 0.5, 0, 0.32) - (game.player.roll || 0)) * Math.min(1, dt * 10); if (SK.two > 0.7 && SK.twoCd <= 0){ addStyle('TWO-WHEELER', 300); SK.twoCd = 3; } }
    else SK.two = 0;
    // Burnout: gas and brake together, standing still
    SK.burnCd -= dt;
    if (keys.gas && keys.brake && speed < 8 && !air){
      // hold the car on the spot while the tyres spin and smoke; let go of the brake to launch
      game.player.vx *= 0.75; game.player.vz *= 0.75; SK.burn += dt; if (SK.burn > 1.5 && !SK.burnDone && SK.burnCd <= 0){ addStyle('BURNOUT', 200); SK.burnCd = 4; SK.burnDone = true; }
    } else {
      if (SK.burn > 1 && keys.gas && !keys.brake){ game.player.vx += fx * 9; game.player.vz += fz * 9; emitSmoke(0.2, 4); blip(240, .2, 'sawtooth'); }
      SK.burn = 0; SK.burnDone = false;
    }
    // Air + Drift combos: leave the ground in a drift, or drift the moment you land
    if (air && !SK.wasAir && (game.drift.on || vR > 3.5)) SK.driftJump = true;
    if (!air && SK.wasAir){ SK.land = game.time; if (SK.driftJump) addStyle('DRIFT JUMP', 350); SK.driftJump = false; }
    if (game.drift.on && !SK.wasDrift && game.time - SK.land < 1.2) addStyle('AIR DRIFT', 400);
    SK.wasAir = air; SK.wasDrift = game.drift.on;
  }

  // ---------- speed cameras and danger signs ----------
  const camMatF = new THREE.MeshLambertMaterial({ color: 0x2a2238 }), signYellow = new THREE.MeshLambertMaterial({ color: 0xffc81e }), poleMatF = new THREE.MeshLambertMaterial({ color: 0x9a96a6 });
  const SCAMS = (() => {
    const [S, D] = ISLANDS, B = BRIDGES[0], hi = Math.floor(hillRoad.n * 0.42);
    return [
      { name: 'Beach Road North', x: 480, z: -360, ux: 0, uz: 1, w: 9.5, th: [140, 190, 240] },
      { name: 'Beach Road South', x: 480, z: 200, ux: 0, uz: 1, w: 9.5, th: [140, 190, 240] },
      { name: 'Mylapore Mile', x: -400, z: 120, ux: 0, uz: 1, w: 9.5, th: [120, 160, 200] },
      { name: 'T. Nagar Dash', x: 200, z: -160, ux: 1, uz: 0, w: 9.5, th: [120, 160, 200] },
      { name: 'Sakura Bridge', x: B.x0 + B.dx * 0.47, z: B.z0 + B.dz * 0.47, ux: B.ux, uz: B.uz, w: 7.4, po: 1.2, th: [160, 220, 280] },
      { name: 'Sea View Climb', x: hillRoad.x[hi], z: hillRoad.z[hi], y: hillRoad.y[hi], ux: hillRoad.tx[hi], uz: hillRoad.tz[hi], w: 6, th: [80, 110, 140] },
      { name: 'Sakura Runway', x: S.x - 170, z: S.z + 120, ux: 0, uz: 1, w: 20, th: [170, 230, 290] },
      { name: 'Dune Runway', x: D.x - 170, z: D.z - 60, ux: 0, uz: 1, w: 20, th: [170, 230, 290] },
    ];
  })();
  const DSIGNS = [
    { name: 'Anna Salai Kicker', kx: 0, kz: -200, ux: 0, uz: -1, th: [20, 40, 60] },
    { name: 'Garage Kicker', kx: 160, kz: 40, ux: 0, uz: 1, th: [20, 40, 60] },
    { name: 'Mylapore Kicker', kx: -320, kz: -40, ux: 0, uz: -1, th: [20, 40, 60] },
    { name: 'T. Nagar Kicker', kx: 400, kz: 280, ux: 0, uz: 1, th: [20, 40, 60] },
    { name: 'Beach Road Kicker', kx: 480, kz: -40, ux: 0, uz: 1, th: [20, 40, 60] },
    { name: 'Mega Ramp', kx: 0, kz: -560, ux: 0, uz: -1, th: [45, 85, 125] },
    { name: 'Docks North Kicker', kx: ISLANDS[4].x + 95, kz: ISLANDS[4].z - 120, ux: 0, uz: 1, th: [20, 40, 60] },
    { name: 'Docks South Kicker', kx: ISLANDS[4].x + 95, kz: ISLANDS[4].z + 120, ux: 0, uz: -1, th: [20, 40, 60] },
  ];
  const signTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.translate(64, 64); g.rotate(Math.PI / 4); g.fillStyle = '#1a1420'; g.fillRect(-44, -44, 88, 88); g.fillStyle = '#ffc81e'; g.fillRect(-39, -39, 78, 78); g.rotate(-Math.PI / 4);
    g.fillStyle = '#1a1420'; g.font = '700 30px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JUMP', 0, 14);
    g.beginPath(); g.moveTo(-16, -6); g.lineTo(0, -30); g.lineTo(16, -6); g.closePath(); g.fill(); return new THREE.CanvasTexture(c); })();
  {
    const parts = [], lineMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.7, depthWrite: false });
    for (const C of SCAMS){
      const px = -C.uz, pz = C.ux; C.y = C.y || 0; C.cd = 0;
      const po = C.w + (C.po || 1.6), sx = C.x + px * po, sz = C.z + pz * po;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.5, 8), poleMatF); pole.position.set(sx, C.y + 3.25, sz); parts.push(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 3), poleMatF); arm.position.set(sx - px * 1.4, C.y + 6.3, sz - pz * 1.4); arm.rotation.y = Math.atan2(px, pz); parts.push(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.9), camMatF); box.position.set(sx - px * 2.6, C.y + 5.85, sz - pz * 2.6); box.rotation.y = Math.atan2(C.ux, C.uz); parts.push(box);
      C.light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR) })); C.light.position.set(sx - px * 2.6, C.y + 6.45, sz - pz * 2.6); scene.add(C.light);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(C.w * 2, 0.8), lineMat); line.rotation.set(-Math.PI / 2, Math.atan2(C.ux, C.uz), 0, 'YXZ'); line.position.set(C.x, C.y + 0.07, C.z); scene.add(line);
      const lab = makeLabel('SPEED CAM', '#5ef2ff', 9); lab.position.set(sx, C.y + 8.4, sz); scene.add(lab);
      game.statics.push({ x: sx, z: sz, r: 0.4, perm: true });
    }
    const signMat = new THREE.MeshLambertMaterial({ map: signTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    for (const D of DSIGNS){
      const px = -D.uz, pz = D.ux; D.gx = D.kx - D.ux * 34; D.gz = D.kz - D.uz * 34;
      const sx = D.gx + px * 10.6, sz = D.gz + pz * 10.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 8), poleMatF); pole.position.set(sx, 1.6, sz); parts.push(pole);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), signMat); s.position.set(sx, 3.6, sz); s.rotation.y = Math.atan2(-D.ux, -D.uz); scene.add(s);
      const lab = makeLabel('DANGER · JUMP', '#ffc81e', 9); lab.position.set(sx, 6.2, sz); scene.add(lab);
      game.statics.push({ x: sx, z: sz, r: 0.35, perm: true });
      // yellow chevrons on the road toward the ramp
      for (let k = 0; k < 3; k++){ const ch = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.7), new THREE.MeshBasicMaterial({ color: 0xffc81e, transparent: true, opacity: 0.75, depthWrite: false })); ch.rotation.order = 'YXZ'; ch.rotation.y = Math.atan2(D.ux, D.uz); ch.rotation.x = -Math.PI / 2; ch.position.set(D.gx + D.ux * (8 + k * 6), 0.07, D.gz + D.uz * (8 + k * 6)); scene.add(ch); }
    }
    mergeStatic(parts);
  }
  const JMP = { sign: -1, armT: 0, sx: 0, sz: 0, flying: false };
  function camsAndSigns(dt, speed){
    const flash = (game.time * 2 | 0) % 2 === 0; for (const C of SCAMS) C.light.visible = flash || C.cd > game.time;
    if (!inCar() || game.mode !== 'free') return;
    const p = game.player;
    for (let i = 0; i < SCAMS.length; i++){
      const C = SCAMS[i], dx = p.x - C.x, dz = p.z - C.z; if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      const along = dx * C.ux + dz * C.uz, across = -dx * C.uz + dz * C.ux;
      if (Math.abs(along) < 2.6 && Math.abs(across) < C.w && Math.abs(p.y - C.y) < 5 && C.cd < game.time && speed > 8){
        C.cd = game.time + 3; const kmh = Math.round(speed * 3.6), T = T2(), best = T.s[i] || 0, st = starsOf(kmh, C.th), was = starsOf(best, C.th);
        if (kmh > best){ T.s[i] = kmh; persist(); }
        if (st > was) addXP((st - was) * 60, 'Speed camera');
        banner(`${kmh} KM/H`, `${C.name} · ${starStr(st)}${kmh > best ? ' · NEW BEST' : ' · best ' + best}`, st >= 3 ? 'var(--gold)' : 'var(--cyan)');
        addStyle('SPEED CAM', kmh * 2); gameEvent('speedcam', { i, kmh, stars: st });
        $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90); blip(1800, .05, 'square'); setTimeout(() => blip(2400, .05, 'square'), 70);
        if (FX.ev) FX.ev.onCam && FX.ev.onCam(i, kmh);
      }
    }
    // danger signs: pass the sign heading for the ramp, then your jump is measured from take-off to landing
    JMP.armT -= dt;
    for (let i = 0; i < DSIGNS.length; i++){
      const D = DSIGNS[i], dx = p.x - D.gx, dz = p.z - D.gz; if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue;
      const along = dx * D.ux + dz * D.uz, across = -dx * D.uz + dz * D.ux;
      if (Math.abs(along) < 3 && Math.abs(across) < 9 && p.vx * D.ux + p.vz * D.uz > 8 && JMP.sign !== i){ JMP.sign = i; JMP.armT = 5; JMP.flying = false; banner('DANGER!', D.name + ' · jump far!', '#ffc81e'); blip(700, .08, 'square'); }
    }
    if (JMP.sign >= 0){
      const air = p.y - (p.gy || 0) > 0.02 && !p.onRamp;
      if (air && !JMP.flying && JMP.armT > 0){ JMP.flying = true; JMP.sx = p.x; JMP.sz = p.z; }
      else if (JMP.flying && !air){
        const i = JMP.sign, D = DSIGNS[i], m = Math.round(Math.hypot(p.x - JMP.sx, p.z - JMP.sz)); JMP.flying = false; JMP.sign = -1;
        if (m >= 4){
          const T = T2(), best = T.d[i] || 0, st = starsOf(m, D.th), was = starsOf(best, D.th);
          if (m > best){ T.d[i] = m; persist(); }
          if (st > was) addXP((st - was) * 70, 'Danger sign');
          banner(`${m} M JUMP`, `${D.name} · ${starStr(st)}${m > best ? ' · NEW BEST' : ' · best ' + best + ' m'}`, '#ffc81e');
          addStyle('LONG JUMP ' + m + ' M', m * 12); gameEvent('dangerjump', { i, m, stars: st });
          if (FX.ev) FX.ev.onJump && FX.ev.onJump(i, m);
        }
      } else if (!JMP.flying && JMP.armT <= 0) JMP.sign = -1;
    }
  }

  // ---------- monsoon floods: low roads fill with water when it rains hard ----------
  const FLOOD_SPOTS = [['z', -400, -200], ['z', -240, -120], ['z', -80, 120], ['z', 80, -280], ['z', 240, 120], ['z', 320, -120], ['x', -400, -40], ['x', 160, 280],
    ['x', -240, 120], ['x', 320, -200], ['z', 480, 120], ['z', 480, 360], ['x', -240, 440]].map(([ax, c, s]) => ({ x: ax === 'z' ? c : s, z: ax === 'z' ? s : c, ax, hl: 14, hw: 7.6 }));
  const FL = { k: 0, in: 0, was: 0 };
  const MS = { mode: store.get('roadRiot.monsoon') || 'auto', on: false, touched: false, t: 0 };
  function floodAt(x, z){
    if (FL.k < 0.05) return 0;
    for (const F of FLOOD_SPOTS){
      const a = (F.ax === 'z' ? z - F.z : x - F.x) / F.hl, b = (F.ax === 'z' ? x - F.x : z - F.z) / F.hw; if (Math.abs(a) > 1 || Math.abs(b) > 1) continue;
      const r = mixF(0.35, 1, FL.k), q = (a * a + b * b) / (r * r); if (q < 1) return clamp((1 - q) * 3, 0, 1) * FL.k;
    }
    return 0;
  }
  function mixF(a, b, t){ return a + (b - a) * t; }
  const floodMesh = (() => {
    const pos = [], lp = [], idx = [];
    FLOOD_SPOTS.forEach((F, i) => { const L_ = F.ax === 'z' ? F.hw : F.hl, W = F.ax === 'z' ? F.hl : F.hw;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){ pos.push(F.x + u * L_, 0.075, F.z + v * W); lp.push(F.ax === 'z' ? v : u, F.ax === 'z' ? u : v); }
      idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lp', new THREE.Float32BufferAttribute(lp, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uK: { value: 0 }, uTime: { value: 0 }, uRain: { value: 0 }, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uLight: { value: 1 } }]);
    u.tRefl = groundUni.tRefl; u.tNoise = groundUni.tNoise; u.uTexMat = groundUni.uTexMat; u.uReflOn = groundUni.uReflOn;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `attribute vec2 lp; uniform mat4 uTexMat; varying vec2 vLp; varying vec3 vW; varying vec4 vR;
      #include <fog_pars_vertex>
      void main(){ vLp = lp; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = uTexMat * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
      fragmentShader: `uniform sampler2D tRefl, tNoise; uniform float uReflOn, uK, uTime, uRain, uLight; uniform vec3 uSky, uHor; varying vec2 vLp; varying vec3 vW; varying vec4 vR;
      #include <fog_pars_fragment>
      void main(){
        float n = texture2D(tNoise, vW.xz * 0.045).r, r = mix(0.35, 1.0, uK);
        float q = length(vLp) + (n - 0.5) * 0.55, a = (1.0 - smoothstep(r * 0.72, r, q)) * smoothstep(0.02, 0.2, uK);
        if (a < 0.01) discard;
        // rain rings and wind ripples wobble the mirror image
        vec2 wob = (texture2D(tNoise, vW.xz * 0.5 + uTime * vec2(0.07, 0.11)).rg - 0.5) * (0.012 + 0.03 * uRain) + (texture2D(tNoise, vW.xz * 1.7 - uTime * vec2(0.13, 0.05)).rg - 0.5) * 0.01 * uRain;
        vec3 V = normalize(cameraPosition - vW); float fres = 0.28 + 0.72 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
        vec3 sky = mix(uHor, uSky, clamp(V.y * 1.5, 0.0, 1.0));
        vec3 rc = mix(sky * 0.62, texture2D(tRefl, vR.xy / vR.w + wob).rgb, uReflOn);
        vec3 mud = vec3(0.16, 0.13, 0.09) * (0.35 + 0.65 * uLight);
        vec3 col = mix(mud, rc, fres) + (n - 0.5) * 0.03;
        gl_FragColor = vec4(col, a * 0.93);
        #include <fog_fragment>
      }` }));
    m.renderOrder = 1; m.visible = false; m.frustumCulled = false; scene.add(m); refl.hide.push(m); return m;
  })();
  const monsoonOnNow = () => MS.mode === 'on' || (MS.mode === 'auto' && [5, 6, 0].includes(new Date(Date.now() + 5.5 * 3600e3).getUTCDay()));   // Friday to Sunday, Chennai time
  function monsoonLabel(){ const el = $('monsoonBtn'); if (el) el.textContent = 'Monsoon: ' + { auto: 'Weekends', on: 'Always', off: 'Off' }[MS.mode]; }
  $('monsoonBtn').onclick = () => { MS.mode = { auto: 'on', on: 'off', off: 'auto' }[MS.mode]; store.set('roadRiot.monsoon', MS.mode); MS.t = 0; monsoonLabel(); };
  monsoonLabel();
  function updMonsoon(dt){
    if ((MS.t -= dt) <= 0){ MS.t = 1;
      const on = monsoonOnNow();
      if (on !== MS.on){ MS.on = on; if (on && game.state === 'play' && game.mode === 'free') banner('MONSOON SEASON', 'Heavy rain · low roads flood', 'var(--cyan)');
        if (!on && MS.touched){ MS.touched = false; game.WX.nextT = 0; game.weatherT = 0; } }
      $('monsoonTag').hidden = !MS.on;
    }
    // monsoon season: heavy bursts of rain with short breaks (unless you switched the rain yourself)
    if (MS.on && !game.WX.manual && !FX.forceRain){
      const r = (game.time / 200) % 1 < 0.72 ? 0.95 : 0.45; MS.touched = true;
      if (game.WX.live) game.WX.rain = Math.max(game.WX.rain, r); else { game.rainTarget = Math.max(game.rainTarget, r); game.weatherT = Math.max(game.weatherT, 5); }
    }
    const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const target = FX.forceRain ? 1 : Math.max(sm(0.6, 0.9, game.rainI), MS.on ? sm(0.35, 0.75, game.rainI) : 0);
    FL.k = clamp(FL.k + clamp(target - FL.k, -dt / 60, dt / 18), 0, 1);
    floodMesh.visible = FL.k > 0.02 && !game.inSpace;
    if (floodMesh.visible){ const U = floodMesh.material.uniforms; U.uK.value = FL.k; U.uTime.value = game.time; U.uRain.value = game.rainI; U.uSky.value.copy(env.mid); U.uHor.value.copy(env.bot); U.uLight.value = lerp(1, 0.25, game.darkness); }
  }
  // driving through flood water: spray, drag, and the tyres skim on the water (aquaplaning, in updatePlayerCar)
  function floodDrive(dt, speed){
    const f = inCar() ? floodAt(game.player.x, game.player.z) : 0; SK.splashCd -= dt;
    if (f > 0.15 && speed > 3 && game.player.y - (game.player.gy || 0) < 0.3){
      if (FL.was < 0.15){ for (let k = 0; k < 16; k++) emitSpray(1); blip(170, .25, 'triangle'); if (speed > 18 && SK.splashCd <= 0){ addStyle('SPLASH', 80); SK.splashCd = 3; } }
      emitSpray(dt * speed * 1.4 * f);
      const drag = Math.exp(-dt * 0.6 * f * Math.min(1, speed / 18)); game.player.vx *= drag; game.player.vz *= drag;
      // a little sideways wander while skimming
      if (speed > 22){ const w = Math.sin(game.time * 3.1) * f * 0.6 * dt; game.player.h += w * Math.min(1, speed / 40); }
    }
    FL.was = f;
  }

  // ---------- Marina Rush Fest: a beach festival with a stage, neon arches, flags, lights, music and an event board ----------
  const FEST = { x: 534, z: -240, bx: 512, bz: -256 };
  {
    const X0 = 497, X1 = 575, Z0 = -268, Z1 = -212;
    // clear the beach things (umbrellas, boats, shells, nets) out of the festival ground
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const im of scene.children) if (im.isInstancedMesh && !im.userData.dynamic){ let ch = false; for (let i = 0; i < im.count; i++){ im.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (P.x > X0 && P.x < X1 && P.z > Z0 && P.z < Z1 && P.y < 3){ im.setMatrixAt(i, Z); ch = true; } } if (ch) im.instanceMatrix.needsUpdate = true; }
  }
  const festG = new THREE.Group(); scene.add(festG);
  const FESTV = { arches: [], cones: [], dancers: [], screen: null, signMat: null, bulbs: null, flags: null };
  {
    const neon = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(HDR * 0.9) });
    // plaza: a painted festival floor with kolam rings
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 900; const g = pc.getContext('2d');
    g.fillStyle = '#34203f'; g.fillRect(0, 0, 1024, 900);
    for (let r = 420; r > 20; r -= 34){ g.strokeStyle = ['#ff4fa3', '#5ef2ff', '#ffd166', '#ffb08a'][(r / 34 | 0) % 4]; g.lineWidth = 3; g.beginPath(); g.arc(512, 450, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = 'rgba(255,243,248,.9)'; for (let r = 37; r < 440; r += 34){ const n = Math.round(r / 7); for (let a = 0; a < n; a++){ g.beginPath(); g.arc(512 + Math.cos(a / n * 6.283) * r, 450 + Math.sin(a / n * 6.283) * r, 2.2, 0, 6.283); g.fill(); } }
    for (let a = 0; a < 8; a++){ g.save(); g.translate(512, 450); g.rotate(a / 8 * 6.283); g.strokeStyle = 'rgba(255,209,102,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -120, 34, 100, 0, 0, 6.283); g.stroke(); g.restore(); }
    const ptex = new THREE.CanvasTexture(pc); ptex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(50, 44), new THREE.MeshLambertMaterial({ map: ptex })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(525, 0.028, -240); plaza.receiveShadow = true; festG.add(plaza);
    // stage: deck, back wall with an LED screen, truss with lights, all facing the beach road (west)
    const parts = [];
    const bx = (w, h, d, x, y, z, c) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); parts.push(paintGeo(b, c)); };
    bx(20, 1.4, 34, 561, 0.7, -240, 0x2a1d3a); bx(20.4, 0.15, 34.4, 561, 1.45, -240, 0x14101e);
    for (const z of [-257, -223]) for (const x of [551.5, 570.5]) bx(0.7, 15, 0.7, x, 7.5, z, 0x3a3448);
    bx(0.7, 0.7, 34.7, 551.5, 15, -240, 0x3a3448); bx(0.7, 0.7, 34.7, 570.5, 15, -240, 0x3a3448); for (const z of [-257, -223]) bx(19.7, 0.7, 0.7, 561, 15, z, 0x3a3448);
    bx(1.2, 11, 32, 569.5, 6.9, -240, 0x1e1828);
    for (const z of [-255, -225]) bx(3, 6, 3, 554, 4.4, z, 0x121018);   // speaker stacks
    for (let k = 0; k < 5; k++) bx(4, 0.35, 1.6, 549.6, 0.17 + k * 0.28, -240 + 0, 0x2a1d3a);   // steps
    const stage = new THREE.Mesh(mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); stage.castShadow = stage.receiveShadow = GFX_HIGH; festG.add(stage);
    extraBoxes.push({ x0: 551, x1: 571, z0: -257.5, z1: -222.5, h: 16 });
    // LED screen: bars that dance to the beat
    FESTV.screen = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uGain: { value: 1 } }, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uGain; varying vec2 vUv;
      void main(){ float col = floor(vUv.x * 28.0), h = 0.25 + 0.6 * abs(sin(col * 1.7 + uTime * 3.9) * sin(col * 0.37 + uTime * 1.3));
        float cell = step(0.12, fract(vUv.x * 28.0)) * step(0.15, fract(vUv.y * 14.0)), on = step(vUv.y, h) * cell;
        vec3 c = mix(vec3(1.0, 0.31, 0.64), vec3(0.37, 0.95, 1.0), vUv.y) ; c = mix(c, vec3(1.0, 0.82, 0.4), step(0.8, vUv.y));
        vec3 bg = vec3(0.06, 0.03, 0.1) + vec3(0.12, 0.02, 0.1) * (0.5 + 0.5 * sin(uTime * 2.0 + vUv.x * 6.0));
        gl_FragColor = vec4(mix(bg, c * uGain, on), 1.0); }` });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(28, 8.5), FESTV.screen); scr.position.set(568.8, 7.4, -240); scr.rotation.y = -Math.PI / 2; festG.add(scr);
    // the festival name: big neon letters on top of the truss
    const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 192; const sg = sc.getContext('2d');
    sg.fillStyle = 'rgba(26,15,46,.9)'; sg.fillRect(6, 18, 1012, 166); sg.strokeStyle = '#5ef2ff'; sg.lineWidth = 6; sg.strokeRect(6, 18, 1012, 166);
    sg.font = '700 150px Teko, "Arial Narrow", sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
    sg.shadowColor = '#ff4fa3'; sg.shadowBlur = 26; sg.lineWidth = 10; sg.strokeStyle = '#ff4fa3'; sg.strokeText('MARINA RUSH FEST', 512, 104); sg.shadowBlur = 0; sg.fillStyle = '#fff3f8'; sg.fillText('MARINA RUSH FEST', 512, 104);
    FESTV.signMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(36, 6.75), FESTV.signMat); sign.position.set(551, 19.6, -240); sign.rotation.y = -Math.PI / 2; festG.add(sign);
    // neon arches over the way in from the beach road
    [[499, 0xff4fa3], [509, 0x5ef2ff], [519, 0xffd166]].forEach(([x, c], i) => {
      const a = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.32, 8, 48, Math.PI), neon(c)); a.position.set(x, 0, -240); a.rotation.y = Math.PI / 2; festG.add(a); FESTV.arches.push(a);
      for (const z of [-250.6, -229.4]) game.statics.push({ x, z, r: 0.5, perm: true });
    });
    // spotlights hanging from the front truss: soft light cones that sweep the crowd after sunset
    const coneGeo = new THREE.ConeGeometry(3.2, 15, 18, 1, true); coneGeo.translate(0, -7.5, 0);
    [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xff8a3a, 0x8a6cff].forEach((c, i) => {
      const m = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.set(551.5, 14.6, -254 + i * 5.6); festG.add(m); FESTV.cones.push(m); refl.hide.push(m);
    });
    // flag poles along both sides with strings of pennants and light bulbs between them
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.14, 8, 6), poleM = new THREE.MeshLambertMaterial({ color: 0xe8e0f0 }), poles = [];
    for (const z of [-265, -215]) for (let x = 503; x <= 547; x += 11){ const p = new THREE.Mesh(poleGeo, poleM); p.position.set(x, 4, z); poles.push(p); game.statics.push({ x, z, r: 0.3, perm: true }); }
    mergeStatic(poles);
    const flagGeo = new THREE.BufferGeometry(); flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.9, 0, 0.45, -0.45, 0], 3)); flagGeo.rotateY(Math.PI / 2); flagGeo.computeVertexNormals();
    const flags = [], bulbs = [], FC = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xff8a3a, 0xfff3f8];
    for (const z of [-265, -215]) for (let x = 503; x < 547; x += 11) for (let k = 0; k < 11; k++){ const t = (k + 0.5) / 11, y = 7.6 - Math.sin(t * Math.PI) * 1.4; flags.push([x + t * 11, y, z, FC[(k + (z > -240 ? 3 : 0)) % FC.length]]); if (k % 2 === 0) bulbs.push([x + t * 11, y - 0.05, z + (z > -240 ? -0.1 : 0.1)]); }
    // strings across the plaza from the arches to the stage
    for (const z of [-252, -240, -228]) for (let k = 0; k < 22; k++){ const t = (k + 0.5) / 22, y = 9.5 - Math.sin(t * Math.PI) * 2.2 + t * 4; bulbs.push([519 + t * 32, y, z]); if (k % 2) flags.push([519 + t * 32, y, z, FC[(k + (z + 252) / 12) % FC.length]]); }
    const fM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), fl = new THREE.InstancedMesh(flagGeo, fM, flags.length), q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1.4, 1.4, 1.4), col = new THREE.Color(), M = new THREE.Matrix4();
    flags.forEach(([x, y, z, c], i) => { fl.setMatrixAt(i, M.compose(V.set(x, y, z), q, S1)); fl.setColorAt(i, col.setHex(c)); });
    fl.userData.dynamic = true; festG.add(fl); FESTV.flags = { im: fl, list: flags };
    const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length);
    bulbs.forEach(([x, y, z], i) => { bm.setMatrixAt(i, M.compose(V.set(x, y, z), q, V.clone().set(1, 1, 1))); bm.setColorAt(i, col.setHex(FC[i % 4]).multiplyScalar(HDR)); });
    bm.userData.dynamic = true; festG.add(bm); FESTV.bulbs = bm;
    // the festival board: stop next to it and press F
    const bc = document.createElement('canvas'); bc.width = 512; bc.height = 320; const bg = bc.getContext('2d');
    bg.fillStyle = '#1a0f2e'; bg.fillRect(0, 0, 512, 320); bg.strokeStyle = '#ff4fa3'; bg.lineWidth = 10; bg.strokeRect(8, 8, 496, 304);
    bg.textAlign = 'center'; bg.font = '700 74px Teko, "Arial Narrow", sans-serif'; bg.fillStyle = '#ffd166'; bg.fillText('FESTIVAL EVENTS', 256, 100);
    bg.font = '600 40px Teko, "Arial Narrow", sans-serif'; bg.fillStyle = '#5ef2ff'; ['Speed Trap Tour', 'Danger Signs · Beach Drift', 'Flood Run · Neon Sprint'].forEach((t, i) => bg.fillText(t, 256, 160 + i * 44));
    bg.fillStyle = '#ff6fb5'; bg.fillText('STOP HERE · PRESS F', 256, 300);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), side: THREE.DoubleSide })); board.position.set(FEST.bx, 3.6, FEST.bz - 6); festG.add(board);
    for (const dx of [-3.2, 3.2]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.6, 6), poleM); p.position.set(FEST.bx + dx, 1.8, FEST.bz - 6); festG.add(p); game.statics.push({ x: FEST.bx + dx, z: FEST.bz - 6, r: 0.35, perm: true }); }
    FESTV.beacon = makeBeacon(0xff4fa3, 'FESTIVAL'); FESTV.beacon.position.set(FEST.bx, 0, FEST.bz); FESTV.beacon.userData.label.position.y = 11;
    // the crowd dancing in front of the stage
    const SH = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xff8a3a, 0x8a6cff, 0xfff3f8];
    for (let i = 0; i < 10; i++){ const p = makePerson(SH[i % SH.length]); const x = 535 + (i % 3) * 4 + Math.random() * 1.2, z = -252 + Math.floor(i / 3) * 6.5 + (i === 9 ? 3 : 0) + Math.random() * 2; p.position.set(x, 0, z); p.rotation.y = Math.PI / 2 + (Math.random() - 0.5) * 0.6; game.statics.push({ x, z, r: 0.45, perm: true }); FESTV.dancers.push({ m: p, ph: Math.random() * 6, wave: i % 3 === 0 }); }
  }
  MARK_FINDERS.push((speed, f) => !FX.ev && Math.hypot(f.x - FEST.bx, f.z - FEST.bz) < 12 ? { label: 'Festival events', go: openFestBoard } : null);
  // festival music: a looping beat with a bright reedy melody; it gets louder as you drive closer (sound on only)
  const FM = { g: null, next: 0, step: 0 };
  const FEST_BPM = 118, FEST_ROOTS = [50, 46, 53, 48], FEST_MEL = [12, null, 14, 15, null, 19, 17, null, 15, 14, null, 12, 14, null, 10, null, 12, null, 15, 17, 19, null, 22, 19, 17, null, 15, 14, 12, null, null, null];
  function festNote(type, f, t, dur, gain, cut){
    const o = game.actx.createOscillator(), a = game.actx.createGain(); o.type = type; o.frequency.value = f; let n = o;
    if (cut){ const fl = game.actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); n = fl; }
    n.connect(a); a.connect(FM.g); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(gain, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function festHit(t, dur, gain, type, freq){ const s = game.actx.createBufferSource(); s.buffer = noiseBuffer(); const f = game.actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const a = game.actx.createGain(); s.connect(f); f.connect(a); a.connect(FM.g); a.gain.setValueAtTime(gain, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  function festStep(st, t){
    const s = st % 16, bar = Math.floor(st / 16) % 4, root = FEST_ROOTS[bar];
    if (s % 4 === 0){ const o = game.actx.createOscillator(), a = game.actx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.13); a.gain.setValueAtTime(0.9, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(a); a.connect(FM.g); o.start(t); o.stop(t + 0.32); }
    if (s === 4 || s === 12) festHit(t, 0.16, 0.45, 'bandpass', 1500);
    if (s % 4 === 2) festHit(t, 0.05, 0.16, 'highpass', 7500);
    if (s === 7 || s === 15 || s === 10){ const o = game.actx.createOscillator(), a = game.actx.createGain(); o.frequency.setValueAtTime(s === 10 ? 330 : 220, t); o.frequency.exponentialRampToValueAtTime(s === 10 ? 250 : 160, t + 0.12); a.gain.setValueAtTime(0.35, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(a); a.connect(FM.g); o.start(t); o.stop(t + 0.2); }
    if ([0, 3, 6, 8, 11, 14].includes(s)) festNote('sawtooth', mtof(root - 24 + (s === 6 || s === 14 ? 7 : 0)), t, 0.2, 0.22, 480);
    const m = FEST_MEL[st % 32]; if (m !== null){ const o = festNote('square', mtof(root + m), t, 0.24, 0.07, 2400); o.frequency.setValueAtTime(mtof(root + m) * 0.985, t); o.frequency.linearRampToValueAtTime(mtof(root + m), t + 0.05); }
    if (s === 0) for (const k of [0, 7, 12]) festNote('triangle', mtof(root + k), t, 60 / FEST_BPM * 4 * 0.95, 0.035, 1500);
  }
  function festMusic(d){
    if (!game.actx) return;
    const want = game.muted || !(game.state === 'play' || game.state === 'fest') || game.inSpace ? 0 : Math.pow(clamp(1 - d / 330, 0, 1), 2) * 0.55;
    if (!FM.g){ if (want <= 0) return; FM.g = game.actx.createGain(); FM.g.gain.value = 0; toBus(FM.g, 0.2); }
    FM.g.gain.setTargetAtTime(want, game.actx.currentTime, 0.3);
    if (want <= 0.001){ FM.next = 0; return; }
    const spb = 60 / FEST_BPM / 4; if (FM.next < game.actx.currentTime) FM.next = game.actx.currentTime + 0.05;
    while (FM.next < game.actx.currentTime + 0.18){ festStep(FM.step++, FM.next); FM.next += spb; }
  }
  function festAnim(dt, d){
    const near = d < 420; festG.visible = d < 1400; FESTV.beacon.userData.ring.rotation.z += dt;
    for (const D of FESTV.dancers) D.m.visible = d < 170;
    if (!near) return;
    const beat = (game.time * FEST_BPM / 60) % 1, pulse = 1 - beat, night = clamp(game.darkness * 1.4 + 0.15, 0, 1);
    FESTV.screen.uniforms.uTime.value = game.time; FESTV.screen.uniforms.uGain.value = lerp(1, HDR * 0.8, night);
    FESTV.arches.forEach((a, i) => a.material.color.setHex([0xff4fa3, 0x5ef2ff, 0xffd166][i]).multiplyScalar(HDR * (0.5 + 0.25 * night) * (0.75 + 0.25 * Math.sin(game.time * 4 + i * 2))));
    FESTV.signMat.color.setScalar(lerp(1, 1.25, night) * (0.92 + pulse * 0.08));
    FESTV.cones.forEach((c, i) => { c.material.opacity = night * (0.1 + pulse * 0.08); c.visible = night > 0.2; c.rotation.z = Math.sin(game.time * 0.9 + i * 1.3) * 0.55 + 0.2; c.rotation.x = Math.sin(game.time * 0.7 + i) * 0.35; });
    if (d < 170) FESTV.dancers.forEach(D => { D.ph += dt * (FEST_BPM / 60) * Math.PI; animPerson(D.m, D.ph, 0.6, D.wave && Math.sin(game.time + D.ph * 0.1) > 0); D.m.position.y = Math.abs(Math.sin(D.ph)) * 0.18; });
    // flags flutter in the sea breeze
    const F = FESTV.flags, M = _fM, q = _fQ;
    F.list.forEach(([x, y, z], i) => { q.setFromAxisAngle(_fA, Math.sin(game.time * 6 + i * 0.7) * 0.5); F.im.setMatrixAt(i, M.compose(_fV.set(x, y, z), q, _fS)); }); F.im.instanceMatrix.needsUpdate = true;
  }
  const _fM = new THREE.Matrix4(), _fQ = new THREE.Quaternion(), _fA = new THREE.Vector3(0, 1, 0), _fV = new THREE.Vector3(), _fS = new THREE.Vector3(1.4, 1.4, 1.4);

  // ---------- festival events: short timed challenges that unlock as you level up ----------
  const NEON_ROUTE = [[480, -160], [320, -160], [320, 0], [160, 0], [160, 160], [320, 160], [320, 320], [480, 320]];
  const FEV = [
    { id: 'trap', name: 'Speed Trap Tour', lv: 1, time: 150, pay: 15000, xp: 200, desc: 'Flash 3 different speed cameras at 120+ km/h', stars: E => starsOf(E.sum / 3, [0, 160, 200]) },
    { id: 'danger', name: 'Danger Sign Challenge', lv: 2, time: 150, pay: 20000, xp: 250, desc: 'Jump 25 m or more after 2 different danger signs', stars: E => starsOf(E.sum, [0, 80, 120]) },
    { id: 'drift', name: 'Beach Drift Showdown', lv: 3, time: 60, pay: 25000, xp: 300, desc: 'Score 8,000 drift points by the beach (east of T. Nagar)', stars: E => starsOf(E.sum, [8000, 14000, 20000]) },
    { id: 'flood', name: 'Monsoon Flood Run', lv: 4, time: 110, pay: 30000, xp: 350, desc: 'Splash through 6 flooded streets in a monsoon storm', stars: E => 1 + (E.t <= 85 ? 1 : 0) + (E.t <= 65 ? 1 : 0) },
    { id: 'neon', name: 'Night Neon Sprint', lv: 6, time: 90, pay: 40000, xp: 450, desc: 'Race through 8 neon gates in the night city', stars: E => 1 + (E.t <= 62 ? 1 : 0) + (E.t <= 48 ? 1 : 0) },
  ];
  const gate = (() => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(8, 0.45, 8, 40), new THREE.MeshBasicMaterial({ color: 0xff4fa3 })); ring.position.y = 7.6; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 120, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fa3, transparent: true, opacity: 0.25, depthWrite: false })); beam.position.y = 60; g.add(beam);
    g.userData.ring = ring; g.userData.beam = beam; g.visible = false; scene.add(g); return g; })();
  const fArrow = arrow.clone(); fArrow.traverse(o => { if (o.material) o.material = new THREE.MeshBasicMaterial({ color: 0xff4fa3 }); }); fArrow.visible = false; scene.add(fArrow);
  function setGate(E){
    const p = E.cps[E.cp], q = E.cps[E.cp - 1] || E.from, col = E.def.id === 'flood' ? 0x5ef2ff : 0xff4fa3;
    gate.position.set(p[0], 0, p[1]); gate.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1]); gate.visible = true;
    gate.userData.ring.material.color.setHex(col).multiplyScalar(HDR); gate.userData.beam.material.color.setHex(col);
  }
  function startFestEvent(...a){ return api.startFestEvent.apply(this, a); }   // wrappable: wrap('startFestEvent', next => …)
  function startFestEventBase(def){
    if (FX.ev || game.mission || game.mode !== 'free' || !inCar()) return;
    const E = FX.ev = { def, t: 0, sum: 0, hit: new Set(), cp: 0, cps: null, lastDrift: 0, from: [game.player.x, game.player.z] };
    if (def.id === 'trap') E.onCam = (i, kmh) => { if (kmh >= 120 && !E.hit.has(i)){ E.hit.add(i); E.sum += kmh; blip(1320, .15, 'triangle'); if (E.hit.size >= 3) festDone(true); } };
    if (def.id === 'danger') E.onJump = (i, m) => { if (m >= 25 && !E.hit.has(i)){ E.hit.add(i); E.sum += m; blip(1320, .15, 'triangle'); if (E.hit.size >= 2) festDone(true); } };
    if (def.id === 'flood'){
      E.prevManual = game.WX.manual; FX.forceRain = true; game.WX.manual = true; game.rainTarget = 1; game.rainI = Math.max(game.rainI, 0.75); FL.k = Math.max(FL.k, 0.85);
      const left = FLOOD_SPOTS.slice(); let px = game.player.x, pz = game.player.z; E.cps = [];
      while (E.cps.length < 6){ left.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)); const s = left.shift(); E.cps.push([s.x, s.z]); px = s.x; pz = s.z; }
    }
    if (def.id === 'neon'){ E.prevClock = game.WX.clock; E.prevDay = game.dayT; game.WX.clock = false; game.dayT = 0.93; game.skyTimer = 0; E.cps = NEON_ROUTE.slice(); }
    if (E.cps) setGate(E);
    $('festBox').hidden = false; $('fbT').textContent = def.name;
    banner(def.name.toUpperCase(), def.desc, 'var(--pink)'); blip(660, .15, 'triangle'); setTimeout(() => blip(990, .2, 'triangle'), 120);
  }
  function festCleanup(){
    const E = FX.ev; if (!E) return;
    if (E.def.id === 'flood'){ FX.forceRain = false; game.WX.manual = E.prevManual; if (!game.WX.manual){ game.rainTarget = game.WX.live ? game.WX.rain : 0; game.weatherT = 40; } }
    if (E.def.id === 'neon'){ game.WX.clock = E.prevClock; if (!game.WX.live || !game.WX.clock) game.dayT = E.prevDay; game.skyTimer = 0; }
    gate.visible = false; fArrow.visible = false; $('festBox').hidden = true; FX.ev = null;
  }
  function festDone(ok){
    const E = FX.ev; if (!E) return; const def = E.def;
    if (ok){
      const st = clamp(def.stars(E), 1, 3), FS = FSAVE(), prev = FS.stars[def.id] || 0, cashW = Math.round(def.pay * (0.5 + 0.25 * (st - 1)) / 50) * 50;
      if (st > prev){ FS.stars[def.id] = st; persist(); }
      addCash(cashW); addXP(def.xp * (0.6 + 0.2 * st) + (st > prev ? 100 * (st - prev) : 0), def.name);
      chainBanner(starStr(st), `${def.name} · +${fmtR(cashW)}${st > prev ? ' · NEW BEST' : ''}`); gameEvent('festival', { id: def.id, stars: st, ok: true });
      blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); setTimeout(() => blip(1760, .35, 'triangle'), 280);
    } else { banner('EVENT OVER', 'Try again at the festival board', 'var(--pink)'); blip(180, .4, 'sawtooth'); gameEvent('festival', { id: def.id, stars: 0, ok: false }); }
    festCleanup();
  }
  function festTick(dt, speed){
    const E = FX.ev; if (!E) return;
    if (game.mode !== 'free' || game.mission || game.inPlane || game.inSpace || game.inRocket){ festCleanup(); return; }
    E.t += dt; const left = E.def.time - E.t, d = E.def;
    if (d.id === 'flood'){ game.rainTarget = 1; FL.k = Math.max(FL.k, 0.85); }
    if (d.id === 'neon'){ game.dayT = 0.93; }
    let obj = '';
    if (d.id === 'trap') obj = `Cameras ${E.hit.size} / 3 · go 120+ km/h`;
    if (d.id === 'danger') obj = `Big jumps ${E.hit.size} / 2 · 25 m or more`;
    if (d.id === 'drift'){
      const zone = game.player.x > 400 && Math.abs(game.player.z) < 500;
      if (game.drift.on && zone && inCar()){ if (game.drift.pts > E.lastDrift) E.sum += game.drift.pts - E.lastDrift; }
      E.lastDrift = game.drift.on ? game.drift.pts : 0;
      obj = `${Math.round(E.sum).toLocaleString('en-IN')} / 8,000 drift points${zone ? '' : ' · go to the beach road!'}`;
      if (left <= 0){ festDone(E.sum >= 8000); return; }
    }
    if (E.cps){
      const p = E.cps[E.cp], f = focus();
      obj = `Gate ${E.cp + 1} / ${E.cps.length}`;
      gate.userData.ring.rotation.z = game.time; fArrow.visible = true; fArrow.position.set(f.x, (f.y || 0) + (game.onFoot ? 3 : 4.6) + Math.sin(game.time * 4) * .15, f.z); fArrow.rotation.y = Math.atan2(p[0] - f.x, p[1] - f.z);
      if (Math.hypot(f.x - p[0], f.z - p[1]) < 13){ E.cp++; blip(1000 + E.cp * 60, .1, 'triangle'); if (E.cp >= E.cps.length){ festDone(true); return; } setGate(E); }
    }
    $('fbO').textContent = obj; $('fbTime').textContent = fmt(Math.max(0, left)); $('fbTime').classList.toggle('low', left < 10);
    if (left <= 0) festDone(false);
  }
  function renderFestBoard(){
    const lv = playerLevel(), FS = FSAVE(), el = $('fbList'); el.textContent = '';
    $('fbLv').textContent = `You are level ${lv}`;
    for (const d of FEV){
      const row = document.createElement('div'), open = lv >= d.lv, st = FS.stars[d.id] || 0; row.className = 'fevRow' + (open ? '' : ' locked');
      const info = document.createElement('div'); info.innerHTML = `<b></b><span></span><small></small>`;
      info.children[0].textContent = d.name; info.children[1].textContent = d.desc; info.children[2].textContent = `${fmt(d.time).replace(/\.0$/, '')} · up to ${fmtR(d.pay)} + ${d.xp} XP`;
      const stars = document.createElement('em'); stars.textContent = starStr(st);
      const b = document.createElement('button'); b.className = 'btn' + (open ? ' primary' : ''); b.textContent = open ? 'Start' : 'LV ' + d.lv; b.disabled = !open;
      b.onclick = () => { closeFestBoard(); startFestEvent(d); };
      row.append(info, stars, b); el.append(row);
    }
    const T = T2(); let cs = 0, ds = 0; SCAMS.forEach((C, i) => cs += starsOf(T.s[i] || 0, C.th)); DSIGNS.forEach((D, i) => ds += starsOf(T.d[i] || 0, D.th));
    $('fbRec').textContent = `Speed cameras ${cs} / ${SCAMS.length * 3} ★ · Danger signs ${ds} / ${DSIGNS.length * 3} ★`;
  }
  function openFestBoard(){ if (game.state !== 'play') return; game.player.vx = game.player.vz = 0; game.state = 'fest'; FX.openT = performance.now(); renderFestBoard(); $('festBoard').hidden = false; $('touch').hidden = true; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; }
  function closeFestBoard(){ $('festBoard').hidden = true; if (game.state === 'fest'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  $('fbClose').onclick = closeFestBoard;
  addEventListener('keydown', e => { if (game.state !== 'fest' || e.repeat || performance.now() - (FX.openT || 0) < 300) return; const c = keyCode(e.code); if (c === 'Escape' || c === 'KeyF' || c === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); closeFestBoard(); } }, true);
  onHook('start', () => { festCleanup(); closeFestBoard(); JMP.sign = -1; });

  // ---------- minimap and world map marks ----------
  function festMini(g, s, dot){
    dot(FEST.bx, FEST.bz, 11, '#ff4fa3');
    g.fillStyle = '#5ef2ff'; for (const C of SCAMS){ const r = 5 / s; g.fillRect(C.x - r, C.z - r, r * 2, r * 2); }
    g.fillStyle = '#ffc81e'; for (const D of DSIGNS){ const r = 6 / s; g.beginPath(); g.moveTo(D.gx, D.gz - r); g.lineTo(D.gx + r, D.gz + r * 0.8); g.lineTo(D.gx - r, D.gz + r * 0.8); g.closePath(); g.fill(); }
    if (FL.k > 0.15){ g.fillStyle = `rgba(90,180,255,${(0.35 + FL.k * 0.45).toFixed(2)})`; for (const F of FLOOD_SPOTS){ g.beginPath(); g.ellipse(F.x, F.z, (F.ax === 'z' ? F.hw : F.hl) * FL.k, (F.ax === 'z' ? F.hl : F.hw) * FL.k, 0, 0, Math.PI * 2); g.fill(); } }
    if (FX.ev && FX.ev.cps){ const p = FX.ev.cps[FX.ev.cp]; dot(p[0], p[1], 10, FX.ev.def.id === 'flood' ? '#5ef2ff' : '#ff4fa3'); }
  }
  MAP_DRAWERS.push({ places(add){
    if (game.mode !== 'free') return;
    SCAMS.forEach((C, i) => add({ id: 'scam' + i, kind: 'fun', ic: 'speed', col: '#5ef2ff', x: C.x, z: C.z, name: C.name, what: 'Speed camera · drive past fast for stars', imp: 22, k0: 0.12, lk: 0.5 }));
    DSIGNS.forEach((D, i) => add({ id: 'dsign' + i, kind: 'fun', ic: 'jump', col: '#ffc81e', x: D.gx, z: D.gz, name: D.name, what: 'Danger sign · jump as far as you can', imp: 21, k0: 0.12, lk: 0.5 }));
    add({ id: 'fest', kind: 'fun', ic: 'star', col: '#ff6fb5', x: FEST.x, z: FEST.z, name: 'Chennai Street Fest', lab: 'Festival', what: 'Showcases, speed cameras and danger signs', imp: 64, lk: 0.1 });
  } });

  // ---------- golden hour and midday heat haze ----------
  const _warm = new THREE.Color(1, 0.8, 0.56), _hz = new THREE.Vector3(), _hd = new THREE.Vector3();
  function lookTweaks(){
    const bump = (c, w) => { const t = clamp(1 - Math.abs(game.dayT - c) / w, 0, 1); return t * t * (3 - 2 * t); };
    const gold = (bump(0.735, 0.085) + bump(0.29, 0.04) * 0.5) * (1 - game.rainI) * (game.inSpace ? 0 : 1);
    if (gold > 0){ post.u.uSat.value += 0.14 * gold; post.u.uLift.value.x += 0.016 * gold; post.u.uLift.value.y += 0.006 * gold; hemi.color.lerp(_warm, 0.28 * gold); sun.intensity *= 1 + 0.12 * gold; }
    let hz = 0;
    if (GFX_HIGH && game.state === 'play' && !game.inSpace && !game.inSurface && !game.inRocket && camera.position.y < 70){
      const clouds = game.WX.live ? clamp((game.WX.cloud - 0.35) / 0.5, 0, 1) : 0, hot = game.WX.live ? clamp((game.WX.temp - 25) / 8, 0.35, 1) : 0.8;
      hz = bump(0.54, 0.14) * (1 - clouds) * hot * (1 - clamp(game.rainI * 3, 0, 1)) * (1 - clamp(game.roadWet * 2, 0, 1));
    }
    post.u.uRoadHaze.value = hz;
    if (hz > 0){ camera.getWorldDirection(_hd); _hd.y = 0; if (_hd.lengthSq() > 1e-6){ _hd.normalize(); _hz.set(camera.position.x + _hd.x * 700, 0, camera.position.z + _hd.z * 700).project(camera); post.u.uHazeY.value = clamp(_hz.y * 0.5 + 0.5, 0, 1); } else post.u.uRoadHaze.value = 0; }
  }

  // ---------- per-frame ----------
  onHook('frame', (realDt, dt) => {
    updMonsoon(dt); lookTweaks();
    const f = focus(), d = f ? Math.hypot(f.x - FEST.x, f.z - FEST.z) : 1e9;
    festAnim(dt, game.mode ? d : 1e9); festMusic(game.mode ? d : 1e9);
    if (FX.bigT > 0 && (FX.bigT -= realDt) <= 0) $('banner').classList.remove('chainBig');
    if ((FX.hudT -= realDt) <= 0){ FX.hudT = 0.25; updLevelHud(); }
    updChainHud();
  });
  onHook('play', (dt, speed) => {
    camsAndSigns(dt, speed); floodDrive(dt, speed); festTick(dt, speed);
    if (game.mode === 'free' && inCar() && !game.loopRun) detectTricks(dt, speed);
  });
  updLevelHud();
}
