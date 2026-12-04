// @ts-nocheck — converted from src/legacy/300-D-circuit-racing-rewind.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, ST, clamp, fmt, game, lerp, onHook, store, wrapA } from '@core';

/** boots exactly where src/legacy/300-D-circuit-racing-rewind.js used to run (src/modules/index.ts) */
export const slot = '300-D-circuit-racing-rewind';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly aidOn: any;
    aidBonus: any;
    renderAids: any;
    rivalPit: any;
    raceAidsCar: any;
    qualFinish: any;
    shadowRival: any;
    shadowStep: any;
    readonly RWD: any;
    rewindCar: any;
    raceResultExtras: any;
  }
}

export function init(): void {
  const { scene, camera, post, groundAt, makeLabel, RIMS, makeCar, newCar, freeObj, CARS, syncMesh, placeTraffic,
    cine, RW, RIVALS, cpGroup, nextGroup, arrow, showCheckpoint, clearRivals, spawnRivals, ord, blip, banner,
    setPrompt, placePlayer, resume, repairCar, DIFFS, TRACKS, startGhost, endGhost, keyCode } = L;
  provide({ get aidOn(){ return aidOn; }, aidBonus, renderAids, rivalPit, raceAidsCar, qualFinish, shadowRival,
    shadowStep, get RWD(){ return RWD; }, rewindCar, raceResultExtras });
  // ---
  /*@@JS_D@@*/
  // ===== group D: circuit racing (qualifying, start lights, tyre wear and pit stops), rewind (B), the Shadow rival,
  // the driving line and race helpers that pay more when you switch them off =====
  // helpers: each one you switch off adds this much to the race prize
  const RACE_AIDS = [['line', 'Driving line', 10], ['stab', 'Stability help', 20], ['abrake', 'Auto-brake in corners', 10]];
  const aidOn = {}; for (const [k] of RACE_AIDS) aidOn[k] = store.get('roadRiot.aid.' + k) !== '0';
  game.raceCfg.qual = store.get('roadRiot.qual') === '1';
  function aidBonus(){ return RACE_AIDS.reduce((a, [k, , p]) => a + (aidOn[k] ? 0 : p), 0) / 100; }
  const aidPickBox = document.createElement('div'); aidPickBox.id = 'rpAids'; $('rpGhost').parentNode.after(aidPickBox);
  function renderAids(){
    const T = TRACKS.find(t => t.id === game.raceCfg.track) || TRACKS[0], laps = T.laps > 1;
    aidPickBox.textContent = '';
    const q = document.createElement('label'); q.className = 'rpLab' + (laps ? '' : ' off');
    const qi = document.createElement('input'); qi.type = 'checkbox'; qi.id = 'rpQual'; qi.checked = game.raceCfg.qual && laps; qi.disabled = !laps;
    qi.onchange = () => { game.raceCfg.qual = qi.checked; store.set('roadRiot.qual', qi.checked ? '1' : '0'); };
    q.append(qi, laps ? ' Qualifying lap first · your lap time picks your starting spot' : ' Qualifying lap first (only races with laps)');
    const h = document.createElement('div'); h.className = 'rpLab'; h.textContent = 'Helpers · switch them off for more cash';
    const row = document.createElement('div'); row.className = 'aidRow';
    for (const [k, name, pct] of RACE_AIDS){
      const b = document.createElement('button'); b.className = 'btn aid' + (aidOn[k] ? ' on' : ''); b.dataset.aid = k;
      const n = document.createElement('b'), s = document.createElement('span'); n.textContent = name; s.textContent = aidOn[k] ? 'On' : `Off · +${pct}% cash`;
      b.append(n, s); b.onclick = () => { aidOn[k] = !aidOn[k]; store.set('roadRiot.aid.' + k, aidOn[k] ? '1' : '0'); renderAids(); };
      row.append(b);
    }
    const tot = document.createElement('span'), bn = Math.round(aidBonus() * 100); tot.className = 'aidTot' + (bn ? ' on' : ''); tot.textContent = bn ? `Cash bonus +${bn}%` : 'No bonus';
    row.append(tot); aidPickBox.append(q, h, row);
  }
  renderAids();

  // ---- HUD bits: start lights, tyre bar, qualifying tag, rewind effect ----
  const raceBoxEl = $('raceBox');
  const qualTagEl = document.createElement('div'); qualTagEl.id = 'qualTag'; qualTagEl.textContent = 'Qualifying lap'; qualTagEl.hidden = true; raceBoxEl.prepend(qualTagEl);
  const tyreBoxEl = document.createElement('div'); tyreBoxEl.id = 'tyreBox'; tyreBoxEl.hidden = true;
  tyreBoxEl.innerHTML = '<span id="tyreTxt">Tyres 100%</span><div class="bar"><i id="tyreFill"></i></div><span id="pitHint"></span>';
  raceBoxEl.append(tyreBoxEl);
  const aidTagEl = document.createElement('div'); aidTagEl.id = 'aidTag'; aidTagEl.textContent = 'Auto-brake'; aidTagEl.hidden = true; raceBoxEl.append(aidTagEl);
  { const b = document.createElement('button'); b.id = 'rwdBtn'; b.textContent = '◀◀'; b.setAttribute('aria-label', 'Rewind'); $('tbar').append(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); RWD.key = true; startRewind(); try { b.setPointerCapture(e.pointerId); } catch(_){} });
    const off = () => { RWD.key = false; stopRewind(); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); }

  // ---- tyres and the pit box ----
  const TYRES = { wear: 0, on: false };
  const tyreGrip = w => 1 - 0.38 * Math.pow(clamp(w, 0, 1), 1.2);   // brand-new 100%, fully worn about 60%
  const PITB = { on: false, x: 0, z: 0, dx: 0, dz: 1, per: 1, stop: 0, n: 0, hint: 0 };
  const pitGroup = new THREE.Group(); pitGroup.visible = false; scene.add(pitGroup);
  {
    const c = document.createElement('canvas'); c.width = 128; c.height = 352; const g = c.getContext('2d');
    g.fillStyle = 'rgba(20,10,30,.55)'; g.fillRect(0, 0, 128, 352);
    g.save(); g.beginPath(); g.rect(0, 0, 128, 352); g.clip(); g.strokeStyle = 'rgba(255,209,102,.35)'; g.lineWidth = 9;
    for (let y = -140; y < 352; y += 34){ g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 128); g.stroke(); } g.restore();
    g.strokeStyle = '#ffd166'; g.lineWidth = 10; g.strokeRect(5, 5, 118, 342);
    g.fillStyle = '#ffd166'; g.font = '700 74px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(64, 176); g.rotate(-Math.PI / 2); g.fillText('PIT', 0, 6); g.restore();
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(5, 14); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.position.y = 0.06; m.renderOrder = 2; pitGroup.add(m);
    const lab = makeLabel('PIT · NEW TYRES', '#ffd166', 7); lab.position.set(0, 3.6, 0); pitGroup.add(lab); pitGroup.userData.label = lab;
  }
  // the pit box sits on the side of the road just before the start/finish line
  function setupPit(){
    PITB.on = TYRES.on; PITB.stop = 0; PITB.n = 0; PITB.done = false; pitGroup.visible = PITB.on;
    if (!PITB.on) return;
    const per = (game.ROUTE.length - 1) / game.race.laps, S = game.ROUTE[per], B = game.ROUTE[per - 1];
    let dx = S[0] - B[0], dz = S[1] - B[1]; const L_ = Math.hypot(dx, dz) || 1; dx /= L_; dz /= L_;
    const back = Math.min(32, L_ * 0.45), side = game.race.narrow ? 3.5 : 6.5;
    Object.assign(PITB, { per, dx, dz, x: S[0] - dx * back + dz * side, z: S[1] - dz * back - dx * side });
    pitGroup.position.set(PITB.x, groundAt(PITB.x, PITB.z), PITB.z); pitGroup.rotation.y = Math.atan2(dx, dz);
  }
  function inPitBox(x, z){ const ex = x - PITB.x, ez = z - PITB.z, a = ex * PITB.dx + ez * PITB.dz, l = ex * PITB.dz - ez * PITB.dx; return Math.abs(a) < 7.5 && Math.abs(l) < 3.2; }
  // rivals wear their tyres too, and most of them stop once for fresh ones
  function rivalPit(r, dt){
    if (!PITB.on || game.race.state === 'countdown') return null;
    if (r.pitLap === undefined){ r.wk = 0.85 + Math.random() * 0.3; r.wear = 0; r.tg = 1; r.pitLap = Math.random() < 0.7 ? 1 + Math.floor(Math.random() * (game.race.laps - 1)) : 0; }
    r.wear = Math.min(1, r.wear + Math.hypot(r.vx, r.vz) * dt * 0.00013 * r.wk); r.tg = tyreGrip(r.wear);
    if (r.pitS === 'stop'){ r.vx = r.vz = 0; r.yr = 0; if ((r.pitT -= dt) <= 0){ r.pitS = 'done'; r.wear = 0; r.tg = 1; r.stuck = 0; } return true; }
    const w = RW[r.idx];
    if (!r.pitS && r.pitLap && w && w.cp === PITB.per * r.pitLap) r.pitS = 'in';
    if (r.pitS === 'in'){
      const ex = r.x - PITB.x, ez = r.z - PITB.z, d = Math.hypot(ex, ez), along = ex * PITB.dx + ez * PITB.dz;
      if (d < 3.2){ r.pitS = 'stop'; r.pitT = 3 + Math.random() * 0.8; r.vx = r.vz = 0; return true; }
      if (along > 6){ r.pitS = 'done'; return null; }   // missed the box: carry on
      return { x: PITB.x, z: PITB.z, v: Math.max(4.5, Math.sqrt(2 * 5 * Math.max(0, d - 2.5))) };
    }
    return null;
  }

  // ---- the driving line: chevrons on the road ahead, green = full speed, yellow = lift, red = brake ----
  const DLINE = { pts: [], s: null, k: null, seg: 0, sp: 0, ok: false, g: 12, ab: 0 };
  function buildLine(){
    const P = [];
    for (const p of [{ x: game.ROUTE[0][0], z: game.ROUTE[0][1], cp: 1 }, ...RW.map(w => ({ x: w.x, z: w.z, cp: w.cp }))])
      if (!P.length || Math.hypot(p.x - P[P.length - 1].x, p.z - P[P.length - 1].z) > 0.5) P.push(p);
    const n = P.length, s = new Float32Array(n), k = new Float32Array(n);
    for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    for (let i = 1; i < n - 1; i++){
      const a1 = Math.atan2(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z), a2 = Math.atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z), ang = Math.abs(wrapA(a2 - a1));
      const L_ = clamp(Math.min(s[i] - s[i - 1], s[i + 1] - s[i]), 6, 30); k[i] = ang < 0.06 ? 0 : ang / L_;   // how tight the bend is (1 / radius)
    }
    Object.assign(DLINE, { pts: P, s, k, seg: 0, sp: 0, ok: n > 1 });
  }
  // the fastest you can be going at path distance sq and still make every bend ahead
  function allowAt(sq){
    const { s, k, pts } = DLINE, aB = DLINE.g * (game.driveArcade ? 1.15 : 0.97) * 0.72; let best = 1e9;
    for (let j = Math.max(1, DLINE.seg - 1); j < pts.length - 1 && s[j] - sq < 280; j++){
      if (!k[j] || s[j] < sq - 8) continue;
      const vc = Math.sqrt(DLINE.g / k[j]), d = Math.max(0, s[j] - sq - 6);
      best = Math.min(best, Math.sqrt(vc * vc + 2 * aB * d));
    }
    return best;
  }
  function lineProgress(x, z){
    const P = DLINE.pts, n = P.length, near = (lo, hi, cpOk) => {
      let best = 1e9, bi = -1, bt = 0;
      for (let i = Math.max(0, lo); i <= Math.min(n - 2, hi); i++){
        if (cpOk && !cpOk(P[i + 1].cp)) continue;
        const ax = P[i].x, az = P[i].z, ux = P[i + 1].x - ax, uz = P[i + 1].z - az, L2 = ux * ux + uz * uz || 1;
        const t = clamp(((x - ax) * ux + (z - az) * uz) / L2, 0, 1), d = Math.hypot(x - ax - ux * t, z - az - uz * t);
        if (d < best){ best = d; bi = i; bt = t; }
      }
      return [best, bi, bt];
    };
    let [d, i, t] = near(DLINE.seg - 4, DLINE.seg + 8);
    if (d > 40 || i < 0){ const r = near(0, n - 2, cp => Math.abs(cp - game.race.cp) <= 1); if (r[1] >= 0) [d, i, t] = r; }
    if (i < 0) return;
    DLINE.seg = i; DLINE.sp = DLINE.s[i] + (DLINE.s[i + 1] - DLINE.s[i]) * t;
  }
  const DLINE_N = 30, lineChevCol = [new THREE.Color(0x3dff7a), new THREE.Color(0xffd166), new THREE.Color(0xff3b5c)];
  const lineChev = (() => {
    const sh = new THREE.Shape(); sh.moveTo(-1.6, 0.45); sh.lineTo(0, -0.7); sh.lineTo(1.6, 0.45); sh.lineTo(1.6, -0.2); sh.lineTo(0, -1.35); sh.lineTo(-1.6, -0.2); sh.closePath();
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), DLINE_N);
    m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.userData.dynamic = true;
    for (let i = 0; i < DLINE_N; i++) m.setColorAt(i, lineChevCol[0]);
    scene.add(m); return m;
  })();
  const _cm4 = new THREE.Matrix4(), _cq4 = new THREE.Quaternion(), _cv4 = new THREE.Vector3(), _cs4 = new THREE.Vector3(1, 1, 1), _cy = new THREE.Vector3(0, 1, 0);
  function drawLine(v){
    const show = aidOn.line && DLINE.ok && game.mode === 'race' && !game.onFoot && (game.race.state === 'running' || game.race.state === 'countdown' || game.race.state === 'rewind');
    lineChev.visible = show; if (!show) return;
    const { pts, s } = DLINE; let j = DLINE.seg, k = 0;
    for (let c = 0; c < DLINE_N; c++){
      const sq = DLINE.sp + 8 + c * 6;
      while (j < pts.length - 2 && s[j + 1] < sq) j++;
      if (sq > s[pts.length - 1]) break;
      const A = pts[j], B = pts[j + 1], L_ = s[j + 1] - s[j] || 1, t = clamp((sq - s[j]) / L_, 0, 1), x = lerp(A.x, B.x, t), z = lerp(A.z, B.z, t);
      _cv4.set(x, groundAt(x, z) + 0.07, z); _cq4.setFromAxisAngle(_cy, Math.atan2(B.x - A.x, B.z - A.z)); _cm4.compose(_cv4, _cq4, _cs4);
      lineChev.setMatrixAt(k, _cm4);
      const lim = allowAt(sq); lineChev.setColorAt(k, lineChevCol[v < lim * 0.93 ? 0 : v < lim * 1.06 ? 1 : 2]); k++;
    }
    lineChev.count = k; lineChev.instanceMatrix.needsUpdate = true; if (lineChev.instanceColor) lineChev.instanceColor.needsUpdate = true;
  }

  // ---- your car in a race: worn tyres, the pit stop, stability help and the gentle auto-brake ----
  function raceAidsCar(P, inp, dt){
    const v = Math.hypot(game.player.vx, game.player.vz), running = game.race.state === 'running';
    if (!aidOn.stab) P.stabK = 0.15;   // a little is kept so the car can still be caught
    if (TYRES.on){
      if (running && PITB.stop <= 0){
        const side = Math.abs(Math.sin(wrapA(Math.atan2(game.player.vx, game.player.vz) - game.player.h))) * v;
        TYRES.wear = Math.min(1, TYRES.wear + dt * (v * 0.00011 + side * 0.0011 + (inp.hand && v > 8 ? 0.01 : 0) + (inp.brake && v > 15 ? 0.006 : 0)));
      }
      P.mu *= tyreGrip(TYRES.wear);
    }
    PITB.hint = 0;
    if (PITB.on && running){
      if (PITB.stop > 0){
        PITB.stop -= dt; inp.gas = inp.brake = inp.hand = false; inp.steer = 0; game.player.vx = game.player.vz = 0; game.player.yr = 0;
        if (PITB.stop <= 0){ TYRES.wear = 0; PITB.n++; PITB.done = true; ST.pits++; banner('FRESH TYRES', 'Go go go!', 'var(--cyan)'); blip(990, .2, 'triangle'); setTimeout(() => blip(1320, .2, 'triangle'), 120); }
      } else if (!inPitBox(game.player.x, game.player.z)) PITB.done = false;   // drive out of the box before the next stop
      else if (!PITB.done){
        if (v < 2.2 && !inp.gas){ PITB.stop = 3; banner('PIT STOP', 'New tyres in 3 seconds', 'var(--gold)'); blip(520, .2, 'square'); }
        else PITB.hint = 1;
      }
    }
    DLINE.g = P.mu * game.GRAV * P.gk * (game.driveArcade ? 1.9 : 1);
    if (aidOn.abrake && running && DLINE.ok && v > 8 && !inp.brake && PITB.stop <= 0){
      const lim = allowAt(DLINE.sp + v * 0.3);
      if (v > lim * 1.04){
        inp.gas = false; DLINE.ab = 0.3;
        if (v > lim * 1.1){ const a = Math.min(game.driveArcade ? 7 : 4.5, (v - lim) * 1.2), f = Math.max(0, 1 - a * dt / v); game.player.vx *= f; game.player.vz *= f; }
      }
    }
  }

  // ---- qualifying: one solo lap before a race with laps; your time against the rivals' decides the grid ----
  const QUAL = { on: false, full: null, laps: 1, per: 1, slots: null, myIdx: 0, start: null };
  const QUAL_REF = { circuit: 46, dune: 50, coast: 120, hill: 60 };   // a normal rival's lap (seconds, Arcade driving)
  function startQual(){
    const per = (game.ROUTE.length - 1) / game.race.laps;
    Object.assign(QUAL, { on: true, full: game.ROUTE, laps: game.race.laps, per });
    game.ROUTE = game.ROUTE.slice(0, per + 1); game.race.laps = 1; game.race.cp = 1;
    clearRivals(); endGhost(); showCheckpoint();
    banner('QUALIFYING', 'One fast lap on your own · it picks your starting spot', 'var(--gold)');
  }
  function shadowGhost(){
    if (game.race.online) return null;
    let g = null; try { g = JSON.parse(store.get('roadRiot.ghost.' + game.raceCfg.track) || 'null'); } catch(e){}
    if (!g || !Array.isArray(g.p) || g.p.length < 80 || !(g.t > 0)) return null;
    return { g, sc: ({ easy: 1.1, normal: 1.03, hard: 0.98 })[game.raceCfg.diff] || 1.03 };
  }
  const shadowName = () => 'Shadow ' + game.netName;
  function qualFinish(){
    if (!QUAL.on) return false;
    QUAL.on = false; const myT = game.race.t;
    game.race.state = 'qual'; cpGroup.visible = nextGroup.visible = arrow.visible = false;
    const dk = DIFFS[game.raceCfg.diff].k, ref = (QUAL_REF[game.raceCfg.track] || 60) * (game.driveArcade ? 1 : 1.18), S = shadowGhost();
    const list = RIVALS.map(([name], k) => ({ name, k, t: ref / dk * (0.96 + Math.random() * 0.1) }));
    if (S){
      // the Shadow's lap: when your best run first came back round to the start line
      const p = S.g.p, [lx, lz] = QUAL.full[QUAL.per]; let lap = S.g.t / QUAL.laps;
      for (let i = 100; i < p.length / 4; i++) if (Math.hypot(p[i * 4] - lx, p[i * 4 + 2] - lz) < 14){ lap = i * 0.1; break; }
      list[4] = { name: shadowName(), k: 4, t: lap * S.sc };
    }
    list.push({ name: 'You', k: -1, t: myT }); list.sort((a, b) => a.t - b.t);
    QUAL.myIdx = list.findIndex(o => o.k < 0); QUAL.slots = [];
    list.forEach((o, i) => { if (o.k >= 0) QUAL.slots[o.k] = game.race.grid[i]; });
    $('qrPlace').textContent = `You start ${ord(QUAL.myIdx + 1)}`; $('qrPlace').style.color = QUAL.myIdx === 0 ? 'var(--gold)' : 'var(--ink)';
    $('qrTime').textContent = fmt(myT) + (QUAL.myIdx === 0 ? ' · Pole position!' : '');
    const box = $('qrList'); box.textContent = '';
    list.forEach((o, i) => { const d = document.createElement('div'); if (o.k < 0) d.className = 'me'; d.textContent = `${ord(i + 1)} · ${o.name} · ${fmt(o.t)}`; box.append(d); });
    blip(880, .25, 'triangle');
    setTimeout(() => { if (game.mode !== 'race' || game.race.state !== 'qual') return; $('qualRes').hidden = false; $('touch').hidden = true; game.state = 'qualres'; setPrompt(''); }, 900);
    return true;
  }
  function qualGo(){
    $('qualRes').hidden = true; if (game.mode !== 'race' || game.race.state !== 'qual') return;
    game.ROUTE = QUAL.full; game.race.laps = QUAL.laps; QUAL.start = QUAL.myIdx;
    Object.assign(game.race, { cp: 1, t: 0, order: [], state: 'countdown', count: 3.5, hold: true, ahG: null });   // the lights wait for you (group AH)
    if (game.player.dmg) repairCar(game.player);
    const g = game.race.grid[QUAL.myIdx]; placePlayer(g[0], g[1], game.race.h);
    game.race.slots = QUAL.slots; spawnRivals(); startGhost(); showCheckpoint(); game.camShot = L.ahGridCam();   // the grid intro again (group AH)
    arrow.visible = true; $('raceTime').textContent = fmt(0);
    for (const t of game.traffic) if (Math.hypot(t.x - game.player.x, t.z - game.player.z) < 70) placeTraffic(t, game.player);
    raceReset(); resume();
  }
  $('qrGo').onclick = qualGo;

  // ---- the Shadow: a rival that drives your own best line on this track (from your saved ghost run) ----
  function shadowRival(){
    const S = shadowGhost(); if (!S || !game.rivals.length) return;
    const old = game.rivals.pop(); freeObj(old.mesh, old.label);
    const spec = CARS.find(c => c.id === S.g.car) || CARS[0];
    const r = newCar(makeCar(spec, 0x2a1840, 'player', null, { rim: RIMS.black, glow: 0xb06cff }), spec);
    Object.assign(r, { name: shadowName(), shadow: S, x: old.x, z: old.z, y: old.y || 0, h: game.race.h, idx: 0, scp: 1, done: false, sx: old.x, sz: old.z, sy: old.y || 0 });
    const ud = r.mesh.userData; if (ud.under) ud.under.material.opacity = 0.6;
    r.label = makeLabel(r.name, '#c9a8ff', 6); scene.add(r.label); game.rivals.push(r); syncMesh(r, 0);
  }
  function shadowStep(r, dt, frozen){
    const S = r.shadow, p = S.g.p, n = p.length / 4;
    if (!r.done && !frozen && game.race.state !== 'countdown'){
      // after you finish the race clock stops, so the Shadow keeps its own
      r.st = game.race.state === 'done' ? (r.st || game.race.t) + dt : game.race.t;
      const ts = Math.max(0, r.st / S.sc), u = ts / 0.1;
      if (u >= n - 1){ r.done = true; r.time = r.st; r.vx = r.vz = 0; game.race.order.push({ name: r.name, t: r.st }); }
      else {
        const i = Math.floor(u), k = u - i, a = i * 4, b = a + 4;
        // it starts from its own grid spot and slides onto your line over the first seconds
        const m0 = Math.max(0, 1 - ts / 2.5), m = m0 * m0 * (3 - 2 * m0);
        const x = lerp(p[a], p[b], k) + (r.sx - p[0]) * m, y = lerp(p[a + 1], p[b + 1], k) + (r.sy - p[1]) * m, z = lerp(p[a + 2], p[b + 2], k) + (r.sz - p[2]) * m;
        const idt = 1 / Math.max(dt, 1e-3); r.vx = (x - r.x) * idt; r.vz = (z - r.z) * idt;
        r.x = x; r.y = y; r.z = z; r.h = p[a + 3] + wrapA(p[b + 3] - p[a + 3]) * k; r.steerVis = 0;
        while (r.scp < game.ROUTE.length - 1 && Math.hypot(r.x - game.ROUTE[r.scp][0], r.z - game.ROUTE[r.scp][1]) < 16) r.scp++;
        const ix = RW.findIndex(w => w.cp >= r.scp); r.idx = ix < 0 ? RW.length - 1 : ix;
      }
    }
    syncMesh(r, 0); r.label.position.set(r.x, (r.y || 0) + 4, r.z);
  }

  // ---- rewind: hold B to play your car back up to 10 seconds ----
  const RWD = { buf: [], on: false, pos: 0, acc: 0, car: null, left: 3, used: 0, key: false };
  const RWD_HZ = 15, RWD_MAX = 150;
  const rwdOk = () => game.state === 'play' && game.player && !game.onFoot && !game.inPlane && !game.inRocket && !game.inSpace && !game.inSurface && !game.loopRun && !cine.active && (game.mode === 'free' || (game.mode === 'race' && game.race.state === 'running'));
  function startRewind(){
    if (RWD.on || !rwdOk() || PITB.stop > 0) return;
    if (RWD.buf.length < 4){ banner('', 'Nothing to rewind yet'); return; }
    if (game.mode === 'race'){
      if (RWD.left <= 0){ banner('', 'No rewinds left this race'); blip(200, .15, 'square'); return; }
      RWD.left--; RWD.used++; game.race.state = 'rewind';
    }
    RWD.on = true; RWD.pos = RWD.buf.length - 1; document.body.classList.add('rewinding');
    $('rwdLeft').textContent = game.mode === 'race' ? (RWD.left ? `${RWD.left} rewind${RWD.left > 1 ? 's' : ''} left this race` : 'Last rewind this race!') : 'Let go to drive on';
    blip(700, .12, 'sawtooth'); setTimeout(() => blip(500, .12, 'sawtooth'), 90);
  }
  function stopRewind(){
    if (!RWD.on) return;
    RWD.on = false; document.body.classList.remove('rewinding');
    RWD.buf.length = Math.max(1, Math.floor(RWD.pos) + 1); RWD.acc = 0;
    const A = RWD.buf[RWD.buf.length - 1]; if (A && game.player){ game.player.vx = A.vx; game.player.vz = A.vz; game.player.vy = A.vy; game.player.yr = A.yr; }
    if (game.mode === 'race' && game.race.state === 'rewind'){
      game.race.state = 'running';
      // your ghost recording forgets the bit you rewound
      if (game.ghost){ const c = Math.floor(game.race.t / 0.1) + 1; if (game.ghost.rec.length > c * 4){ game.ghost.rec.length = c * 4; game.ghost.next = c * 0.1; } }
    }
    blip(900, .08, 'triangle');
  }
  function rewindCar(dt){
    if (!RWD.on) return false;
    if (!RWD.key || game.state !== 'play' || game.onFoot || !game.player){ stopRewind(); return false; }
    RWD.pos = Math.max(0, RWD.pos - dt * RWD_HZ * 2);   // twice as fast as it happened
    const i = Math.floor(RWD.pos), k = RWD.pos - i, A = RWD.buf[i], B = RWD.buf[Math.min(i + 1, RWD.buf.length - 1)];
    Object.assign(game.player, { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), z: lerp(A.z, B.z, k), h: A.h + wrapA(B.h - A.h) * k, vx: A.vx, vz: A.vz, vy: A.vy, yr: A.yr, gy: A.gy, onRamp: null });
    game.player.steerVis *= 0.9; game.nosOn = false;
    if (game.mode === 'race'){
      game.race.t = lerp(A.t, B.t, k); TYRES.wear = A.w; $('raceTime').textContent = fmt(game.race.t);
      if (A.cp !== game.race.cp){ game.race.cp = A.cp; showCheckpoint(); }
    }
    syncMesh(game.player, game.player.slopeP || 0);
    return true;
  }
  addEventListener('keydown', e => {
    if (game.rebinding || keyCode(e.code) !== 'KeyB' || (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) return;
    RWD.key = true; if (!e.repeat && game.state === 'play') startRewind();
  });
  addEventListener('keyup', e => { if (keyCode(e.code) === 'KeyB'){ RWD.key = false; stopRewind(); } });
  addEventListener('blur', () => { RWD.key = false; stopRewind(); });

  // ---- start lights: five reds come on one by one, then GO ----
  const SLIGHT = { lit: -1, goT: 0 };
  function updateLights(dt){
    const el = $('startLights'), lights = el.querySelectorAll('i');
    if (game.mode === 'race' && game.race.state === 'countdown' && game.state === 'play'){
      const lit = clamp(Math.floor((3.0 - game.race.count) / 0.5) + 1, 0, 5);
      if (lit !== SLIGHT.lit){ if (lit > Math.max(0, SLIGHT.lit)) blip(440, .15, 'triangle'); SLIGHT.lit = lit; lights.forEach((l, i) => l.classList.toggle('on', i < lit)); }
      $('slTxt').textContent = lit ? 'Wait for the lights to go out' : 'Get ready · B = rewind';
      SLIGHT.goT = 0.9; el.className = 'show';
    } else if (SLIGHT.goT > 0 && game.mode === 'race'){ SLIGHT.goT -= dt; SLIGHT.lit = -1; el.className = 'show go'; $('slTxt').textContent = 'GO!'; }
    else if (el.className){ el.className = ''; SLIGHT.goT = 0; SLIGHT.lit = -1; }
  }

  // ---- a race (or the qualifying lap) is starting ----
  function raceReset(){
    TYRES.wear = 0; TYRES.on = game.mode === 'race' && game.race.laps > 1 && !QUAL.on; setupPit();
    RWD.buf.length = 0; RWD.left = 3; RWD.used = 0; SLIGHT.lit = -1; SLIGHT.goT = 0;
    buildLine();
  }
  onHook('start', m => {
    RWD.key = false; stopRewind(); RWD.buf.length = 0; RWD.car = game.player;
    QUAL.on = false; QUAL.start = null; $('qualRes').hidden = true;
    if (game.mode !== 'race'){ TYRES.on = PITB.on = false; pitGroup.visible = false; DLINE.ok = false; return; }
    if (game.raceCfg.qual && game.race.laps > 1 && !game.race.online) startQual();
    raceReset();
  });
  function raceResultExtras(){
    let el = $('resExtra'); if (!el){ el = document.createElement('div'); el.id = 'resExtra'; $('resCash').after(el); }
    const bits = [], bn = Math.round(aidBonus() * 100);
    if (bn) bits.push(`Helpers off: +${bn}% cash`);
    if (QUAL.start !== null) bits.push(`Started ${ord(QUAL.start + 1)}`);
    if (PITB.n) bits.push(`${PITB.n} pit stop${PITB.n > 1 ? 's' : ''}`);
    if (RWD.used) bits.push(`${RWD.used} rewind${RWD.used > 1 ? 's' : ''}`);
    el.textContent = bits.join(' · '); el.hidden = !bits.length;
  }

  // ---- every step ----
  let dHudTimer = 0;
  onHook('play', (dt, speed) => {
    if (!RWD.on){
      if (game.player !== RWD.car){ RWD.buf.length = 0; RWD.car = game.player; }
      if (rwdOk()){
        RWD.acc += dt;
        if (RWD.acc >= 1 / RWD_HZ){ RWD.acc = 0; RWD.buf.push({ x: game.player.x, y: game.player.y || 0, z: game.player.z, h: game.player.h, vx: game.player.vx, vz: game.player.vz, vy: game.player.vy || 0, yr: game.player.yr || 0, gy: game.player.gy || 0, t: game.race.t, cp: game.race.cp, w: TYRES.wear }); if (RWD.buf.length > RWD_MAX) RWD.buf.shift(); }
      } else if (game.onFoot || game.inPlane || game.inRocket || game.inSpace || (game.mode === 'race' && game.race.state !== 'running')) RWD.buf.length = 0;
    }
    updateLights(dt);
    if (game.mode === 'race' && DLINE.ok && !game.onFoot && game.race.state !== 'done' && game.race.state !== 'qual') lineProgress(game.player.x, game.player.z);
    drawLine(game.onFoot ? 0 : Math.hypot(game.player.vx, game.player.vz));
    if (DLINE.ab > 0) DLINE.ab -= dt;
  });
  onHook('frame', (realDt) => {
    if (RWD.on) post.u.uSat.value = 0.25;   // washed-out colours while rewinding
    if (game.mode !== 'race'){ if (lineChev.visible) lineChev.visible = false; if (pitGroup.visible) pitGroup.visible = false; }
    else if (PITB.on) pitGroup.userData.label.visible = camera.position.distanceTo(pitGroup.position) > 18;
    if ((dHudTimer -= realDt) > 0) return; dHudTimer = 0.1;
    const inRace = game.mode === 'race';
    qualTagEl.hidden = !(inRace && QUAL.on); $('racePos').style.visibility = qualTagEl.hidden && game.race.state !== 'qual' ? '' : 'hidden';
    tyreBoxEl.hidden = !(inRace && TYRES.on && game.race.state !== 'done');
    if (!tyreBoxEl.hidden){
      const left = Math.round((1 - TYRES.wear) * 100);
      $('tyreTxt').textContent = `Tyres ${left}%`; const f = $('tyreFill'); f.style.width = left + '%'; f.style.background = left > 60 ? 'var(--cyan)' : left > 35 ? 'var(--gold)' : 'var(--pink)';
      $('pitHint').textContent = PITB.stop > 0 ? `Pit stop · ${PITB.stop.toFixed(1)} s` : PITB.hint ? 'Stop in the box' : DLINE.ab > 0 ? 'Auto-brake' : left < 55 ? 'Worn! Stop in the PIT box' : '';
    }
    aidTagEl.hidden = !(inRace && DLINE.ab > 0 && tyreBoxEl.hidden);
    $('rwdBtn').hidden = !(game.mode === 'free' || inRace);
  });
}
