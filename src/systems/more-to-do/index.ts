// @ts-nocheck — converted from src/legacy/260-main-loop-plug-in-points.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, MARK_FINDERS, ST, api, clamp, define, fmt, fmtR, game, gameEvent, keys, lerp, store, wrapA } from '@core';

/** boots exactly where src/legacy/260-main-loop-plug-in-points.js used to run (src/modules/index.ts) */
export const slot = '260-main-loop-plug-in-points';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly STEP: any;
    statEscape: any;
    statJump: any;
    statRace: any;
    daily: any;
    readonly BADGES: any;
    readonly PAINT_SHOPS: any;
    readonly HIDE_SPOTS: any;
    hideSpotAt: any;
    findMark: any;
    readonly DIFFS: any;
    readonly TRACKS: any;
    setupTrack: any;
    raceBack: any;
    startGhost: any;
    updateGhost: any;
    endGhost: any;
    openRacePick: any;
    updateInvite: any;
    readonly ACTIONS: any;
    readonly ACT_DEF: any;
    buildTR: any;
    keyCode: any;
    hintKeys: any;
    readonly keyLabel: any;
    readonly PAD: any;
    keyName: any;
    pollPad: any;
    readonly TUT: any;
    startTutorial: any;
    menuSec: any;
    updateMore: any;
    readonly playerLevel: any;
    readonly levelXP: any;
    addXP: any;
  }
}

export function init(): void {
  const { makeLabel, scene, camera, hillRoad, makeBeacon, makeCar, newCar, freeObj, CARS, syncMesh, COLORS, persist,
    equipCurrent, focus, GIVERS, garageSpot, startMission, STORY, COAST, RW, cityRW, IST, hash3, blip, banner,
    addCash, setHeat, dispatchMsg, cycleCam, placePlayer, resetCar, useAction, startMode, openMenu, resume,
    openGarage, SLOTS, renderSlots, fireBlaster, netRemotes, ISLANDS, clearNear, toggleWorldMap, emitSparks, repairCar } = L;
  define({ renderStats: renderStatsBase, findMark: findMarkBase, openRacePick: openRacePickBase, addXP: addXPBase });   // wrappable: wrap('renderStats', next => …)
  provide({ get STEP(){ return STEP; }, statEscape, statJump, statRace, daily, get BADGES(){ return BADGES; },
    get PAINT_SHOPS(){ return PAINT_SHOPS; }, get HIDE_SPOTS(){ return HIDE_SPOTS; }, hideSpotAt, findMark,
    get DIFFS(){ return DIFFS; }, get TRACKS(){ return TRACKS; }, setupTrack, raceBack, startGhost, updateGhost,
    endGhost, openRacePick, updateInvite, get ACTIONS(){ return ACTIONS; }, get ACT_DEF(){ return ACT_DEF; },
    buildTR, keyCode, hintKeys, get keyLabel(){ return keyLabel; }, get PAD(){ return PAD; }, keyName, pollPad,
    get TUT(){ return TUT; }, startTutorial, menuSec, updateMore, get playerLevel(){ return playerLevel; },
    get levelXP(){ return levelXP; }, addXP });
  /* ================= main loop ================= */
  game.last = performance.now(); game.playT = 0; game.simAcc = 0;
  // The game runs on a fixed clock: every update is exactly 1/60 s, so driving and physics behave the same on any screen.
  // Each screen refresh runs as many updates as real time needs (at most 4, so a slow moment can't snowball) and then
  // draws once. On a 120 Hz screen that means drawing every other refresh, an even 60 fps, instead of a jumpy mix of
  // fast and slow frames.
  const STEP = 1 / 60;
  /* ================= more to do: race tracks, ghost car, stats, badges, daily challenges, hiding spots,
     controller, your own keys, a first-drive tutorial and races with online friends ================= */
  game.nearMark = null; game.hidNow = false; game.raceNet = null; game.padSteer = 0; game.lookYaw = 0; game.rebinding = null;

  // ---------- stats (kept in your save, so they follow your account and your save slots) ----------
  // ST (the stats in the save) is in src/core/stats.ts
  function statEscape(stars, t){ gameEvent('escape', { stars, t, hidden: game.hidNow }); ST.escapes++; ST.bestChase = Math.max(ST.bestChase, t); ST.maxStars = Math.max(ST.maxStars, stars); if (game.hidNow) ST.hidden = 1; dailyBest('stars', stars); }
  function statJump(a){ ST.jump = Math.max(ST.jump, a); dailyBest('jump', a); }
  function statRace(place){ ST.races++; if (place === 1) ST.wins++; }

  // ---------- daily challenges: three new ones every day (Chennai time) ----------
  const DAILY_POOL = [
    { id: 'dist', text: 'Drive 5 km', goal: 5000, stat: 'dist', show: v => (v / 1000).toFixed(1) + ' / 5 km', pay: 10000 },
    { id: 'cops', text: 'Wreck 4 police cars', goal: 4, stat: 'cops', pay: 12000 },
    { id: 'esc3', text: 'Escape a chase with 3 or more stars', goal: 3, best: 'stars', show: v => v >= 3 ? 'done' : 'not yet', pay: 15000 },
    { id: 'jump', text: 'Stay in the air 2 seconds in one jump', goal: 2, best: 'jump', show: v => v.toFixed(1) + ' / 2 s', pay: 10000 },
    { id: 'win', text: 'Win a street race', goal: 1, stat: 'wins', pay: 12000 },
    { id: 'coins', text: 'Collect 15 cash coins', goal: 15, stat: 'coins', pay: 8000 },
    { id: 'miss', text: 'Pass 2 missions', goal: 2, stat: 'missions', pay: 12000 },
    { id: 'style', text: 'Score 20,000 style points (drifts, jumps, near misses)', goal: 20000, stat: 'style', show: v => Math.round(v).toLocaleString('en-IN') + ' / 20,000', pay: 10000 },
    { id: 'esc', text: 'Escape the police 3 times', goal: 3, stat: 'escapes', pay: 12000 },
  ];
  const DAILY_BY = Object.fromEntries(DAILY_POOL.map(q => [q.id, q]));
  function daily(){
    const t = IST(), key = t.y + '-' + (t.mo + 1) + '-' + t.d; let D = game.save.daily;
    if (!D || D.day !== key || !Array.isArray(D.list)){
      const base = {}; for (const q of DAILY_POOL) if (q.stat) base[q.stat] = ST[q.stat];
      const list = []; for (let n = 0; list.length < 3 && n < 50; n++){ const q = DAILY_POOL[Math.floor(hash3(t.y, t.mo * 31 + t.d, n) * DAILY_POOL.length)]; if (!list.includes(q.id)) list.push(q.id); }
      D = game.save.daily = { day: key, base, best: {}, list, done: [] };
    }
    return D;
  }
  function dailyBest(k, v){ const D = daily(); D.best[k] = Math.max(D.best[k] || 0, v); }
  const dailyProg = (q, D) => q.best ? (D.best[q.best] || 0) : ST[q.stat] - (D.base[q.stat] || 0);
  function checkDaily(){
    const D = daily();
    for (const id of D.list){
      const q = DAILY_BY[id]; if (!q || D.done.includes(id) || dailyProg(q, D) < q.goal) continue;
      D.done.push(id); ST.dailies++; addCash(q.pay); banner('DAILY CHALLENGE DONE', `${q.text} · +${fmtR(q.pay)}`, 'var(--gold)'); blip(990, .25, 'triangle');
      if (D.done.length === D.list.length) setTimeout(() => { addCash(25000); banner('ALL 3 DAILIES DONE!', '+₹25,000 bonus · new challenges tomorrow', 'var(--gold)'); }, 2800);
      persist(); return;
    }
  }
  function renderDaily(){
    const D = daily(), el = $('dailyList'); el.textContent = '';
    for (const id of D.list){
      const q = DAILY_BY[id]; if (!q) continue; const v = dailyProg(q, D), done = D.done.includes(id);
      const row = document.createElement('div'); row.className = 'drow' + (done ? ' done' : '');
      const a = document.createElement('b'); a.textContent = (done ? '✓ ' : '') + q.text;
      const b = document.createElement('span'); b.textContent = done ? 'Done · +' + fmtR(q.pay) : (q.show ? q.show(v) : Math.min(v, q.goal) + ' / ' + q.goal) + ' · ' + fmtR(q.pay);
      row.append(a, b); el.append(row);
    }
  }

  // ---------- badges ----------
  const BADGES = [
    ['road', 'Road Trip', 'Drive 10 km', () => ST.dist >= 10000],
    ['long', 'Long Hauler', 'Drive 100 km', () => ST.dist >= 100000],
    ['getaway', 'Getaway Driver', 'Escape the police', () => ST.escapes >= 1],
    ['wanted', 'Most Wanted', 'Escape a 5-star chase', () => ST.maxStars >= 5],
    ['crusher', 'Cop Crusher', 'Wreck 25 police cars', () => ST.cops >= 25],
    ['hide', 'Now You See Me', 'Lose the police at a car wash or paint shop', () => ST.hidden >= 1],
    ['flyer', 'Air Time', 'Stay in the air 3 seconds in one jump', () => ST.jump >= 3],
    ['winner', 'Winner', 'Win a street race', () => ST.wins >= 1],
    ['champ', 'Champion', 'Win 10 street races', () => ST.wins >= 10],
    ['ghost', 'Ghost Buster', 'Beat your own ghost car', () => ST.ghostBeat >= 1],
    ['ready', 'Mission Ready', 'Pass 10 missions', () => ST.missions >= 10],
    ['coins', 'Coin Collector', 'Collect 100 cash coins', () => ST.coins >= 100],
    ['style', 'Style Master', 'Score 100,000 style points', () => ST.style >= 100000],
    ['hero', 'Story Hero', 'Beat Vex', () => (game.save.story || 0) >= 5],
    ['legend', 'Street Legend', 'Beat Rook too', () => (game.save.story || 0) >= 8],
    ['cars', 'Car Collector', 'Own 10 cars', () => game.save.owned.length >= 10],
    ['space', 'Sky High', 'Fly a plane to the edge of space', () => !!game.save.edgeVisit],
    ['daily', 'Daily Driver', 'Finish 10 daily challenges', () => ST.dailies >= 10],
  ];
  function checkBadges(){
    const B = game.save.badges || (game.save.badges = {});
    for (const [id, name, desc, ok] of BADGES) if (!B[id] && ok()){ B[id] = Date.now(); persist(); banner('BADGE UNLOCKED', name + ' · ' + desc, 'var(--gold)'); blip(1320, .2, 'triangle'); return; }
  }
  function renderStats(...a){ return api.renderStats.apply(this, a); }   // wrappable: wrap('renderStats', next => …)
  function renderStatsBase(){
    const t = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    const rows = [['Distance driven', (ST.dist / 1000).toFixed(1) + ' km'], ['Police escapes', ST.escapes], ['Longest chase escaped', t(ST.bestChase)], ['Most stars escaped', ST.maxStars + ' ★'],
      ['Police cars wrecked', ST.cops], ['Longest jump', ST.jump.toFixed(1) + ' s'], ['Races won', ST.wins + ' of ' + ST.races], ['Missions passed', ST.missions], ['Cash coins', ST.coins],
      ['Style points', Math.round(ST.style).toLocaleString('en-IN')], ['Daily challenges', ST.dailies], ['Story', `${Math.min(game.save.story || 0, STORY.length)} / ${STORY.length} chapters`]];
    const el = $('statList'); el.textContent = '';
    for (const [a, b] of rows){ const r = document.createElement('div'); r.className = 'srow'; const x = document.createElement('span'); x.textContent = a; const y = document.createElement('b'); y.textContent = b; r.append(x, y); el.append(r); }
    const bl = $('badgeList'), B = game.save.badges || {}; bl.textContent = '';
    for (const [id, name, desc] of BADGES){ const d = document.createElement('div'); d.className = 'badge' + (B[id] ? ' got' : ''); const n = document.createElement('b'); n.textContent = (B[id] ? '★ ' : '☆ ') + name; const s = document.createElement('span'); s.textContent = desc; d.append(n, s); bl.append(d); }
    $('badgeCount').textContent = `${Object.keys(B).filter(k => BADGES.some(b => b[0] === k)).length} / ${BADGES.length}`;
  }

  // ---------- paint shops and car washes: ways to lose the police ----------
  const PAINT_SHOPS = [{ x: -227.5, z: 60 }, { x: 252.5, z: -120 }, { x: -12.5, z: 280 }];
  const HIDE_SPOTS = [{ x: -80, z: 280, ax: 'z' }, { x: 360, z: -240, ax: 'x' }, { x: 240, z: 40, ax: 'z' }];
  {
    const wall = new THREE.MeshLambertMaterial({ color: 0x2c3040 }), lime = new THREE.MeshLambertMaterial({ color: 0x9dff3a }), roofM = new THREE.MeshLambertMaterial({ color: 0x3a4a6a });
    const brush = new THREE.MeshLambertMaterial({ color: 0x3fa8ff }), stripe = new THREE.MeshLambertMaterial({ color: 0xffd166 });
    for (const P of PAINT_SHOPS){
      P.beacon = makeBeacon(0x9dff3a, 'RESPRAY'); P.beacon.position.set(P.x, 0, P.z);
      // a little spray booth on the pavement, open to the road
      const d = Math.sign(P.x - Math.round(P.x / 80) * 80) || 1, g = new THREE.Group(); g.position.set(P.x + d * 2.6, 0, P.z); scene.add(g);
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      add(new THREE.BoxGeometry(0.3, 4.4, 7), wall, d * 1.4, 2.2, 0);
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(2.8, 4.4, 0.3), wall, 0, 2.2, s * 3.5);
      add(new THREE.BoxGeometry(3.2, 0.3, 7.4), lime, 0, 4.5, 0);
    }
    for (const H of HIDE_SPOTS){
      // a long car wash roof over the road: drive under it to hide from the police and the helicopter
      const g = new THREE.Group(); g.position.set(H.x, 0, H.z); if (H.ax === 'x') g.rotation.y = Math.PI / 2; scene.add(g);
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      add(new THREE.BoxGeometry(21, 0.5, 26), roofM, 0, 6.6, 0);
      for (const sx of [-1, 1]){ for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.5, 6.6, 0.5), wall, sx * 10.3, 3.3, sz * 12.6); add(new THREE.BoxGeometry(0.4, 1.4, 26), stripe, sx * 10.3, 5.9, 0); }
      for (const sz of [-8, 0, 8]) for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.7, 0.7, 4.6, 10), brush, sx * 9.3, 3.3, sz);
      const lab = makeLabel('CAR WASH · HIDE HERE', '#5ef2ff', 3); lab.position.set(0, 9, 0); g.add(lab);
    }
  }
  function hideSpotAt(x, z){ for (const H of HIDE_SPOTS){ const a = H.ax === 'z' ? Math.abs(z - H.z) : Math.abs(x - H.x), c = H.ax === 'z' ? Math.abs(x - H.x) : Math.abs(z - H.z); if (a < 13 && c < 10) return H; } return null; }
  // what's next to you that F starts: missions, the garage, the paint shop
  function findMark(...a){ return api.findMark.apply(this, a); }   // wrappable: wrap('findMark', next => …)
  function findMarkBase(speed){
    if (game.mission || game.loopRun || speed > 8 || !game.player || game.inPlane) return null;
    const f = focus(), near = o => Math.hypot(f.x - o.x, f.z - o.z) < 11;
    for (const g of GIVERS) if (g.beacon.visible && g.cd <= 0 && near(g)) return { label: 'Start ' + g.name, go: () => { game.player.vx = game.player.vz = 0; startMission(g); } };
    if (near(garageSpot)) return game.heat > 0 ? { label: 'Lose the police first', go: () => banner('', 'The garage is shut while the police chase you') } : { label: 'Enter the garage', go: () => { game.player.vx = game.player.vz = 0; openGarage('play'); } };
    for (const P of PAINT_SHOPS) if (near(P)){ const cost = game.heat > 0 ? 2000 * game.heat : 500; return { label: game.heat > 0 ? `Respray · ${fmtR(cost)} · lose the police` : `Respray · ${fmtR(cost)} · new colour`, go: () => respray(cost) }; }
    for (const fm of MARK_FINDERS){ const r = fm(speed, f); if (r) return r; }   // feature groups add their own F spots
    return null;
  }
  // MARK_FINDERS.push((speed, f) => near something ? { label: 'Buy the tea shop', go: () => … } : null)   (src/core/registry.ts)
  function respray(cost){
    if (game.heat > 0 && game.police.some(p => Math.hypot(p.x - game.player.x, p.z - game.player.z) < 45)){ banner('', 'Too late, they can see you! Get further away first', 'var(--pink)'); return; }
    if (!game.infMoney && game.cash < cost){ banner('', `A respray costs ${fmtR(cost)}`); return; }
    addCash(-cost); game.player.vx = game.player.vz = 0;
    const M = game.player.mesh.userData.bodyMat, col = COLORS[(COLORS.indexOf(M ? M.color.getHex() : -1) + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length];
    if (game.player.owned){ game.save.color = COLORS.indexOf(col); persist(); equipCurrent(); } else if (M) M.color.setHex(col);
    emitSparks(game.player.x, 1.5, game.player.z, 24); blip(520, .3, 'sawtooth'); setTimeout(() => blip(780, .2, 'triangle'), 300);
    if (game.heat > 0){ ST.hidden = 1; setHeat(0); dispatchMsg('Lost the suspect. Different car, maybe?'); banner('FRESH PAINT', 'The police don\'t recognise you (no bounty this time)', 'var(--cyan)'); }
    else banner('FRESH PAINT', 'Looking good!', 'var(--cyan)');
  }

  // ---------- race tracks, rival skill and the ghost car ----------
  const DIFFS = {
    easy: { name: 'Easy', k: 0.86, ahead: 0.82, behind: 1.02, pay: 0.6 },
    normal: { name: 'Normal', k: 1, ahead: 0.9, behind: 1.04, pay: 1 },
    hard: { name: 'Hard', k: 1.07, ahead: 0.97, behind: 1.06, pay: 1.6 },
  };
  const TRACKS = [
    { id: 'coast', name: 'Coast Loop', desc: 'The big loop round the city and along the beach · 1 lap', laps: 1 },
    { id: 'circuit', name: 'City Circuit', desc: 'A tight square in the middle of town · 3 laps', laps: 3 },
    { id: 'hill', name: 'Hill Climb', desc: 'Up the twisty Sea View Hill road to the top', laps: 1 },
    { id: 'dune', name: 'Dune Rally', desc: 'Round Dune Isle on the sand · 2 laps', laps: 2 },
  ];
  game.raceCfg = { track: store.get('roadRiot.track') || 'coast', diff: store.get('roadRiot.diff') || 'normal', ghost: store.get('roadRiot.ghostOn') !== '0', online: null };
  if (!DIFFS[game.raceCfg.diff]) game.raceCfg.diff = 'normal';
  if (!TRACKS.some(t => t.id === game.raceCfg.track)) game.raceCfg.track = 'coast';
  function setupTrack(id){
    const T = TRACKS.find(t => t.id === id) || TRACKS[0]; game.raceCfg.track = T.id; game.race.laps = T.laps; game.race.narrow = false;
    if (T.id === 'coast' || T.id === 'circuit'){
      const loop = T.id === 'circuit' ? [[-80, -160], [160, -160], [160, 160], [-160, 160], [-160, -160], [-80, -160]] : COAST;
      game.ROUTE = [loop[0]]; for (let l = 0; l < T.laps; l++) game.ROUTE.push(...loop.slice(1)); cityRW();
    } else if (T.id === 'hill'){
      const R = hillRoad, a = 6, b = R.n - 3, n = 10, ci = k => Math.round(a + (b - a) * k / n);
      game.ROUTE = []; for (let k = 0; k <= n; k++) game.ROUTE.push([R.x[ci(k)], R.z[ci(k)]]);
      RW.length = 0; let cp = 1; for (let i = a + 2; i <= b; i += 2){ while (cp < n && ci(cp) < i) cp++; RW.push({ x: R.x[i], z: R.z[i], cp }); }
      game.race.narrow = true;
    } else {
      const I = ISLANDS[1], pts = [];
      for (let k = 0; k < 8; k++){ const ang = -Math.PI / 2 + k / 8 * Math.PI * 2, r = I.r * (k % 2 ? 0.48 : 0.6), p = clearNear(I.x + Math.cos(ang) * r, I.z + Math.sin(ang) * r, 7); pts.push([p.x, p.z]); }
      game.ROUTE = [pts[0]]; for (let l = 0; l < T.laps; l++) game.ROUTE.push(...pts.slice(1), pts[0]);
      RW.length = 0; for (let i = 1; i < game.ROUTE.length; i++) RW.push({ x: game.ROUTE[i][0], z: game.ROUTE[i][1], cp: i });
    }
    // the starting grid: two by two, behind the start line
    const [x0, z0] = game.ROUTE[0], [x1, z1] = T.id === 'hill' ? [hillRoad.x[12], hillRoad.z[12]] : game.ROUTE[1];
    // group AH: the gaps come from the biggest car on the grid (yours too), so no two cars ever start inside each other
    const GD = L.ahGridDims(), single = T.id === 'hill' && GD.w > 2.5;   // a wide car on the narrow hill road: one car per row
    const h = Math.atan2(x1 - x0, z1 - z0), fx = Math.sin(h), fz = Math.cos(h), lat = single ? 0 : Math.max(T.id === 'hill' ? 2.2 : T.id === 'dune' ? 3.5 : 4.5, GD.w / 2 + 0.9), gap = Math.max(T.id === 'hill' ? 6.5 : 9, GD.l + (single ? 2.5 : 3));
    game.race.h = h; game.race.grid = [];
    for (let k = 0; k < 6; k++){ const row = single ? k : k >> 1, side = single ? 0 : k & 1 ? 1 : -1; game.race.grid.push([x0 - fx * gap * row + fz * side * lat, z0 - fz * gap * row - fx * side * lat]); }
    game.race.grid.y = T.id === 'hill';
    return T;
  }
  const raceBest = id => +(store.get(id === 'coast' ? 'marinaHeat.best' : 'roadRiot.best.' + id) || 0);
  // put you back at the last checkpoint you went through, pointing at the next one
  function raceBack(){
    const p = game.ROUTE[game.race.cp - 1], n = game.ROUTE[game.race.cp]; if (!p || !n) return;
    if (game.player.dmg) repairCar(game.player);
    placePlayer(p[0], p[1], Math.atan2(n[0] - p[0], n[1] - p[1])); banner('', 'Back to your last checkpoint');
  }
  game.ghost = null;
  function startGhost(){
    endGhost(); game.ghost = { rec: [], next: 0, play: null, car: null, label: null };
    if (game.race.online || !game.raceCfg.ghost) return;
    let g = null; try { g = JSON.parse(store.get('roadRiot.ghost.' + game.raceCfg.track) || 'null'); } catch(e){}
    if (!g || !Array.isArray(g.p) || g.p.length < 8) return;
    const spec = CARS.find(c => c.id === g.car) || CARS[0], m = makeCar(spec, 0x9fe8ff, 'traffic');
    // see-through: its own copies of the paint, so the real cars stay solid
    m.traverse(o => { if (!o.material) return; const one = !Array.isArray(o.material), list = (one ? [o.material] : o.material).map(x => { const c = x.clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false; return c; }); o.material = one ? list[0] : list; o.castShadow = false; });
    game.ghost.play = g; game.ghost.car = newCar(m, spec);
    game.ghost.label = makeLabel('GHOST · ' + fmt(g.t), '#9fe8ff', 5); scene.add(game.ghost.label);
  }
  function updateGhost(dt){
    if (!game.ghost) return;
    if (game.race.t >= game.ghost.next){ game.ghost.next += 0.1; game.ghost.rec.push(Math.round(game.player.x * 10) / 10, Math.round((game.player.y || 0) * 10) / 10, Math.round(game.player.z * 10) / 10, Math.round(game.player.h * 100) / 100); }
    const G = game.ghost.play; if (!G) return;
    const p = G.p, n = p.length / 4, u = game.race.t / 0.1, i = Math.min(n - 2, Math.floor(u)), k = Math.min(1, u - i), a = i * 4, b = a + 4;
    if (i < 0 || u >= n){ game.ghost.car.mesh.visible = game.ghost.label.visible = false; return; }
    const c = game.ghost.car; c.x = lerp(p[a], p[b], k); c.y = lerp(p[a + 1], p[b + 1], k); c.z = lerp(p[a + 2], p[b + 2], k); c.h = p[a + 3] + wrapA(p[b + 3] - p[a + 3]) * k;
    syncMesh(c, 0); c.mesh.visible = true;
    game.ghost.label.position.set(c.x, c.y + 3.6, c.z); game.ghost.label.visible = camera.position.distanceTo(game.ghost.label.position) > 12;
  }
  function endGhost(t, best){
    if (!game.ghost) return;
    if (t && game.ghost.play && t < game.ghost.play.t) ST.ghostBeat = 1;
    if (t && best && game.ghost.rec.length > 8 && !game.race.online){ try { store.set('roadRiot.ghost.' + game.raceCfg.track, JSON.stringify({ t, car: game.player.spec.id, p: game.ghost.rec })); } catch(e){} }
    if (game.ghost.car) freeObj(game.ghost.car.mesh); if (game.ghost.label) freeObj(game.ghost.label);
    game.ghost = null;
  }
  // the race picker
  function openRacePick(...a){ return api.openRacePick.apply(this, a); }   // wrappable: wrap('openRacePick', next => …)
  function openRacePickBase(){
    const box = $('rpTracks'); box.textContent = '';
    for (const T of TRACKS){
      const b = document.createElement('button'); b.className = 'mode' + (game.raceCfg.track === T.id ? ' on' : '');
      const h = document.createElement('h3'); h.textContent = T.name; const p = document.createElement('p'); p.textContent = T.desc;
      const best = raceBest(T.id), s = document.createElement('span'); s.className = 'go'; s.textContent = best ? 'Best ' + fmt(best) : 'No time yet';
      b.append(h, p, s); b.onclick = () => { game.raceCfg.track = T.id; store.set('roadRiot.track', T.id); openRacePick(); }; box.append(b);
    }
    document.querySelectorAll('#rpDiff button').forEach(b => { b.classList.toggle('primary', b.dataset.d === game.raceCfg.diff); b.onclick = () => { game.raceCfg.diff = b.dataset.d; store.set('roadRiot.diff', b.dataset.d); openRacePick(); }; });
    $('rpGhost').checked = game.raceCfg.ghost; L.renderAids();
    const friends = [...netRemotes.values()].filter(R => R.world).length;
    $('rpOnline').disabled = !game.netRoom || !friends;
    $('rpNote').textContent = !game.netLobby ? 'Online races work on the claude.ai game page when you are signed in.' : !game.netRoom ? 'Make a crew in Drive with friends, then race your crew here.' : friends ? `${friends} friend${friends === 1 ? '' : 's'} online: they get 15 seconds to join your race.` : 'No friends online right now. When they open the game, you can race them here.';
    $('racePick').hidden = false; $('menu').hidden = true;
  }
  $('rpGhost').onchange = () => { game.raceCfg.ghost = $('rpGhost').checked; store.set('roadRiot.ghostOn', game.raceCfg.ghost ? '1' : '0'); };
  $('rpBack').onclick = () => { $('racePick').hidden = true; openMenu(); };
  $('rpGo').onclick = () => { $('racePick').hidden = true; game.raceCfg.online = null; startMode('race'); };
  $('rpOnline').onclick = () => {
    if (!game.netRoom) return; $('racePick').hidden = true;
    game.raceCfg.online = { id: (game.netMe || 'me') + ':' + Date.now(), at: Date.now() + 15000, host: true }; startMode('race');
    banner('ONLINE RACE', 'Waiting 15 seconds for friends to join', 'var(--cyan)');
  };
  // someone online started a race: offer to join it
  function updateInvite(){
    let inv = null;
    if (game.netRoom && !(game.mode === 'race' && game.race.online)) for (const R of netRemotes.values()){ const q = R.race; if (q && q.host && q.at - Date.now() > 2500 && q.at - Date.now() < 30000 && TRACKS.some(t => t.id === q.track)){ inv = { R, q }; break; } }
    const el = $('raceInvite');
    if (!inv){ if (!el.hidden) el.hidden = true; return; }
    $('invText').textContent = `${inv.R.name} is starting a ${(TRACKS.find(t => t.id === inv.q.track) || {}).name} race · ${Math.ceil((inv.q.at - Date.now()) / 1000)} s`;
    el.hidden = false; el.onclick = null;
    $('invJoin').onclick = () => { el.hidden = true; $('racePick').hidden = true; game.raceCfg.track = inv.q.track; game.raceCfg.online = { id: inv.q.id, at: inv.q.at }; startMode('race'); };
  }

  // ---------- your own keys, mouse look, game controller ----------
  const ACTIONS = [['gas', 'Drive', 'KeyW'], ['brake', 'Brake / reverse', 'KeyS'], ['left', 'Steer left', 'KeyA'], ['right', 'Steer right', 'KeyD'], ['hand', 'Drift · air brake', 'Space'], ['nos', 'Nitro', 'ShiftLeft'],
    ['use', 'Get out · start · respray', 'KeyF'], ['cam', 'Camera', 'KeyC'], ['reset', 'Reset car', 'KeyR'], ['map', 'World map', 'KeyV'], ['zap', 'Neon blaster · jet gun', 'KeyJ'], ['quit', 'Quit mission', 'KeyX']];
  const ACT_DEF = Object.fromEntries(ACTIONS.map(a => [a[0], a[2]]));
  game.userKeys = {}; try { game.userKeys = JSON.parse(store.get('roadRiot.keys') || '{}') || {}; } catch(e){ game.userKeys = {}; }
  let TR = {};
  function buildTR(){
    TR = {};
    for (const [a, , def] of ACTIONS){ const c = game.userKeys[a]; if (c && c !== def) TR[c] = def; }
    for (const [a, , def] of ACTIONS){ const c = game.userKeys[a]; if (c && c !== def && TR[def] === undefined) TR[def] = ''; }   // the old key no longer does it
  }
  buildTR();
  function keyCode(c){ return TR[c] === undefined ? c : TR[c]; }
  function hintKeys(){
    // the key bar: short labels, each kept on one line; the extras drop out on small screens; the admin key only once the console is unlocked (group AG)
    const el = $('blKeys'); if (!el) return; el.textContent = '';
    const k = a => keyLabel(game.userKeys[a] || ACT_DEF[a]), mv = ['gas', 'left', 'brake', 'right'].map(k).join(''), pl = game.inPlane, jet = !!pl && !pl.acKind && L.planes.includes(pl);
    const parts = pl && pl.acKind === 'liner' ? [[`${k('gas')} ${k('brake')}`, 'power'], [`${k('left')} ${k('right')}`, 'turn'], ['↑ ↓', 'climb, dive'], [k('hand'), 'brakes'], [k('nos'), 'extra power'], [k('gear'), 'wheels'], [k('use'), 'get out'], [k('reset'), 'new plane'], [k('cam'), 'camera'], [k('map'), 'map', 1], ['Esc', 'menu']] : jet ? [[`${k('gas')} ${k('brake')}`, 'power'], [`${k('left')} ${k('right')}`, 'turn'], ['↑ ↓', 'climb, dive'], [k('nos'), 'afterburner'], [k('hand'), 'air brake'], [k('gear'), 'wheels'], [k('zap'), 'gun'], ['K', 'missile'], [k('heliDown'), 'hangar'], [k('use'), 'get out'], [k('cam'), 'camera'], [k('map'), 'map', 1], ['Esc', 'menu']] : [[mv.length === 4 ? mv : `${k('gas')} ${k('left')} ${k('brake')} ${k('right')}`, 'drive'], [k('hand'), 'drift'], [k('nos'), 'nitro'], [k('use'), 'get in/out'], [k('zap'), 'zap'], [k('cam'), 'camera'], [k('reset'), 'reset'],
      [k('map'), 'map', 1], ['Q', 'radio', 1], ['T', 'time', 1], ['Y', 'rain', 1], ['M', 'sound', 1], ['Esc', 'menu']];
    if (typeof game.adminOk !== 'undefined' && game.adminOk) parts.push(['`', 'admin', 1]);
    parts.forEach(([key, what, extra], i) => { const s = document.createElement('span'); s.className = 'agK' + (extra ? ' agX' : ''); const b = document.createElement('kbd'); b.textContent = key; s.append(b, ' ' + what); el.append(...(i ? [' · '] : []), s); });
  }
  const keyLabel = c => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Tab: 'Tab' }[c] || c.replace(/^Key|^Digit|^Numpad/, ''));
  const PAD = { on: false, last: {}, btn: [], look: false };
  hintKeys();
  function keyName(a){
    if (document.body.classList.contains('touch')) return { gas: 'GAS', brake: 'BRAKE', left: '◀', right: '▶', hand: 'DRIFT', nos: 'NOS', use: 'F', cam: 'CAM', map: 'MAP', reset: 'MORE, then RESET', zap: 'ZAP', quit: 'X', gear: 'WHEELS' }[a] || a;
    if (PAD.on) return { gas: 'RT', brake: 'LT', left: 'the left stick', right: 'the left stick', hand: 'A', nos: 'B', use: 'X', cam: 'Y', map: 'Back', reset: 'LB', zap: 'RB', quit: 'X', gear: 'D-pad left' }[a] || a;
    return keyLabel(game.userKeys[a] || ACT_DEF[a]);
  }
  function renderKeys(){
    const el = $('keyList'); el.textContent = '';
    for (const [a, name] of ACTIONS){
      const r = document.createElement('div'); r.className = 'krow'; const n = document.createElement('span'); n.textContent = name;
      const b = document.createElement('button'); b.className = 'btn' + (game.rebinding === a ? ' primary' : ''); b.textContent = game.rebinding === a ? 'Press a key…' : keyLabel(game.userKeys[a] || ACT_DEF[a]);
      b.onclick = () => { game.rebinding = game.rebinding === a ? null : a; renderKeys(); };
      r.append(n, b); el.append(r);
    }
    $('sensIn').value = SENS(); $('sensVal').textContent = SENS().toFixed(1) + '×';
    $('padStatus').textContent = PAD.on ? '🎮 Controller connected: RT drive · LT brake · left stick steer · A drift · B nitro · X get out · Y camera · LB reset · RB blaster or jet gun · D-pad up jet missile, left jet wheels, down quits a jet challenge · Back map · Start menu · right stick look around'
      : '🎮 Plug in a game controller and press any button on it to use it.';
  }
  addEventListener('keydown', e => {
    if (!game.rebinding) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const a = game.rebinding, code = e.code;
    setTimeout(() => {   // finish after this key press, so the game doesn't also act on it
      game.rebinding = null;
      if (code !== 'Escape' && code !== 'Backquote'){
        const old = game.userKeys[a] || ACT_DEF[a];
        for (const [o] of ACTIONS) if (o !== a && (game.userKeys[o] || ACT_DEF[o]) === code) game.userKeys[o] = old;   // that key belonged to something else: swap them
        game.userKeys[a] = code; store.set('roadRiot.keys', JSON.stringify(game.userKeys)); buildTR(); hintKeys();
      }
      renderKeys();
    }, 0);
  }, true);
  const SENS = () => clamp(+(store.get('roadRiot.sens') || 1), 0.3, 2.5);
  $('sensIn').oninput = () => { store.set('roadRiot.sens', $('sensIn').value); $('sensVal').textContent = SENS().toFixed(1) + '×'; };
  $('keysReset').onclick = () => { game.userKeys = {}; store.set('roadRiot.keys', '{}'); buildTR(); hintKeys(); renderKeys(); };
  // hold the right mouse button and move the mouse to look around
  let lookDrag = false;
  $('game').addEventListener('contextmenu', e => e.preventDefault());
  $('game').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 2 && game.state === 'play'){ lookDrag = true; } });
  // on a phone: drag a finger over the view to look around the jet's, the airliner's or the rocket's cockpit
  let lookTouch = null; const inCockpit = () => game.state === 'play' && game.camMode === 3 && (game.inPlane && (!game.inPlane.acKind || game.inPlane.acKind === 'liner') || game.inRocket || game.inSpace || !game.onFoot && !game.inPlane && !game.inSurface && game.player && game.player.mesh.userData.pov && game.player.mesh.userData.pov.cabin);
  $('game').addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !lookTouch && inCockpit()){ lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY }; lookDrag = true; } });
  addEventListener('pointermove', e => { const T = lookTouch; if (!T || T.id !== e.pointerId) return; const dx = e.clientX - T.x, dy = e.clientY - T.y; T.x = e.clientX; T.y = e.clientY; game.lookYaw = clamp(game.lookYaw + dx * 0.006, -2.4, 2.4); game.lookPitch = clamp(game.lookPitch + dy * 0.005, -1.1, 0.9); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (lookTouch && lookTouch.id === e.pointerId){ lookTouch = null; lookDrag = false; } });
  addEventListener('pointermove', e => { if (lookDrag && !lookTouch){ game.lookYaw = clamp(game.lookYaw - (e.movementX || 0) * 0.006 * SENS(), -Math.PI * 0.95, Math.PI * 0.95); game.lookPitch = clamp(game.lookPitch - (e.movementY || 0) * 0.005 * SENS(), -1.1, 0.9); } });   // up and down: only the cockpits use it
  addEventListener('pointerup', e => { if (e.button === 2) lookDrag = false; });
  addEventListener('gamepadconnected', e => { PAD.on = true; banner('CONTROLLER CONNECTED', 'RT drive · LT brake · A drift · B nitro · X get out', 'var(--cyan)'); if (!$('ctrlSec').hidden) renderKeys(); });
  addEventListener('gamepaddisconnected', () => { PAD.on = [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(p => p && p.connected); game.padSteer = 0; if (!PAD.on) banner('', 'Controller disconnected'); });
  function pollPad(dt){
    if (!lookDrag && !PAD.look) game.lookYaw *= Math.exp(-4 * dt); if (!lookDrag && !PAD.lookY) game.lookPitch *= Math.exp(-4 * dt);
    if (!PAD.on || !navigator.getGamepads) return;
    const g = [...navigator.getGamepads()].find(p => p && p.connected); if (!g) return;
    const btn = i => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4);
    const ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85; };
    const sx = ax(0), hold = { gas: btn(7), brake: btn(6), hand: btn(0), nos: btn(1), left: sx < -0.5, right: sx > 0.5 };
    for (const k in hold) if (hold[k] !== PAD.last[k]){ keys[k] = hold[k]; PAD.last[k] = hold[k]; }
    game.padSteer = game.state === 'play' ? -sx : 0;
    const lx = ax(2); PAD.look = Math.abs(lx) > 0; if (PAD.look) game.lookYaw = -lx * 1.6; const ly = ax(3); PAD.lookY = Math.abs(ly) > 0; if (PAD.lookY) game.lookPitch = -ly * 0.9;
    const press = i => { const p = btn(i), was = PAD.btn[i]; PAD.btn[i] = p; return p && !was; };
    if (press(9)){ if (game.state === 'play') openMenu(); else if (game.state === 'menu' && game.mode) resume(); }
    if (press(8) && (game.state === 'play' || game.state === 'map')) toggleWorldMap();
    if (game.state !== 'play'){ for (const i of [2, 3, 4, 5]) press(i); return; }
    if (press(2)) useAction();
    if (press(3)) cycleCam();
    if (press(4)) resetCar();
    if (press(5)) fireBlaster();
  }

  // ---------- the first-drive tutorial ----------
  // group AG: tips learn. Anything you have already done (even with quick taps) is ticked off and skipped, players who already
  // know the game (level 3+, 2 km driven, or the tips finished once) never see them, and Skip tips sticks for good.
  const TUT = { on: false, i: 0, t: 0, steer: 0, taps: 0, lr: false, cam: 0, map: false, did: {} };
  const TUT_STEPS = [
    { say: () => `Hold ${keyName('gas')} to drive`, done: () => TUT.did.drive },
    { say: () => keyName('left') === keyName('right') ? `Steer with ${keyName('left')}` : `Steer with ${keyName('left')} and ${keyName('right')}`, done: () => TUT.did.steer },
    { say: () => `Hold ${keyName('hand')} going round a corner to drift`, done: () => TUT.did.drift },
    { say: () => `Hold ${keyName('nos')} for a nitro boost`, done: () => TUT.did.nos },
    { say: () => `Press ${keyName('cam')} to change the camera (there are 4 views)`, done: () => TUT.did.cam },
    { say: () => `Press ${keyName('map')} to open the world map, and again to close it`, done: () => TUT.did.map },
    { say: () => `Stop, then press ${keyName('use')} to get out. Press it again next to a car to get in`, done: () => TUT.did.foot },
    { say: () => `Missions wait at coloured markers on the pavement: stop next to one and press ${keyName('use')}. Have fun!`, done: () => TUT.t > 8 },
  ];
  const tutKnown = () => !!store.get('roadRiot.tutDone') || playerLevel() >= 3 || (ST.dist || 0) > 2000;
  function startTutorial(force){ if (!force && tutKnown()){ if (!store.get('roadRiot.tutDone')) store.set('roadRiot.tutDone', '1'); return; }
    Object.assign(TUT, { on: true, i: 0, t: 0, steer: 0, taps: 0, lr: false, cam: game.camMode, map: false, did: {} }); $('tut').hidden = false; showTut(); }
  function showTut(){ $('tutStep').textContent = `Tip ${TUT.i + 1} / ${TUT_STEPS.length}`; $('tutText').textContent = TUT_STEPS[TUT.i].say(); }
  function endTutorial(){ TUT.on = false; $('tut').hidden = true; store.set('roadRiot.tutDone', '1'); }
  $('tutSkip').onclick = endTutorial;
  function updateTutorial(dt, speed){
    if (!TUT.on) return;
    if (game.state === 'map') TUT.map = true;
    // not in other modes, nor in a rocket or in space (these are driving tips), nor as a passenger on a flight (the flight neither shows nor ticks off tips)
    if (game.state !== 'play' || game.mode !== 'free' || game.inSpace || game.inSurface || game.inRocket || !!game.inPlane && game.inPlane === L.liner.pl || document.body.classList.contains('acPax')){ $('tut').hidden = true; TUT.lr = false; return; }
    $('tut').hidden = false; TUT.t += dt;
    // remember everything the player does, whichever tip is showing
    const lr = !!(keys.left || keys.right || Math.abs(game.padSteer) > 0.3); if (lr){ TUT.steer += dt; if (!TUT.lr) TUT.taps++; } TUT.lr = lr;
    const D = TUT.did; if (speed > 8) D.drive = true; if (TUT.steer > 0.6 || TUT.taps >= 3) D.steer = true; if (keys.hand && speed > 8) D.drift = true;
    if (game.nosOn) D.nos = true; if (game.camMode !== TUT.cam) D.cam = true; if (TUT.map) D.map = true; if (game.onFoot) D.foot = true;
    let moved = false; while (TUT.i < TUT_STEPS.length && TUT_STEPS[TUT.i].done({ speed })){ TUT.i++; TUT.t = 0; moved = true; }
    if (moved){ blip(880, .1, 'triangle'); if (TUT.i >= TUT_STEPS.length){ endTutorial(); banner('READY TO ROLL', 'Have fun in Chennai!', 'var(--cyan)'); return; } showTut(); }
  }
  $('tutAgain').onclick = () => { store.set('roadRiot.tutDone', ''); $('ctrlSec').hidden = true; startMode('free'); startTutorial(true); };

  // ---------- menu panels: daily, stats & badges, controls ----------
  function menuSec(id){
    for (const s of ['slots', 'dailySec', 'statsSec', 'ctrlSec', 'setSec']) if (s !== id) $(s).hidden = true;
    const el = $(id); el.hidden = !el.hidden; game.rebinding = null;
    if (!el.hidden){ if (id === 'dailySec') renderDaily(); if (id === 'statsSec') renderStats(); if (id === 'ctrlSec') renderKeys(); if (id === 'setSec') L.renderSettings(); if (id === 'slots') renderSlots(); }
  }
  $('dailyBtn').onclick = () => menuSec('dailySec');
  $('statsBtn').onclick = () => menuSec('statsSec');
  $('ctrlBtn').onclick = () => menuSec('ctrlSec');
  $('slotsBtn').onclick = () => { SLOTS.sure = -1; menuSec('slots'); };
  let moreT = 0;
  function updateMore(dt, speed){
    updateTutorial(dt, speed);
    if ((moreT -= dt) > 0) return; moreT = 1;
    if (game.mode){ checkDaily(); checkBadges(); }
    if (TUT.on && TUT.i < TUT_STEPS.length) showTut();   // keeps the key names right if you plug in a controller
    updateInvite();
  }

  /* ================= plug-in points: feature groups hook in here instead of editing the main loop ================= */
  // onHook('frame', (realDt, dt) => …)   every simulation step, any state
  // onHook('play',  (dt, speed) => …)    every step while you are playing
  // onHook('start', m => …)              a mode just started ('free', 'race', 'park', 'fly', 'space')
  // onHook('event', (type, data) => …)   something happened: trick, escape, busted, takedown, race, mission, levelup, crash
  // HOOKS / onHook / runHooks / gameEvent live in src/core/events.ts (typed, with an optional { order })
  // experience points and levels (shared by the festival, wheelspins and the phone)
  const playerLevel = () => Math.floor(Math.sqrt(ST.xp / 400)) + 1;
  const levelXP = lv => (lv - 1) * (lv - 1) * 400;
  function addXP(...a){ return api.addXP.apply(this, a); }   // wrappable: wrap('addXP', next => …)
  function addXPBase(n, why){
    if (!(n > 0)) return; const before = playerLevel(); ST.xp += Math.round(n); const after = playerLevel();
    if (after > before){ banner('LEVEL ' + after + '!', why ? 'Level up · ' + why : 'Level up', 'var(--gold)'); blip(1320, .25, 'triangle'); gameEvent('levelup', { level: after }); }
  }
}
