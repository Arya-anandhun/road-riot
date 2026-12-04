// @ts-nocheck — converted from src/legacy/130-coins-missions-story.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, ST, clamp, fmt, fmtR, game, gameEvent, keys, wrapA } from '@core';

/** boots exactly where src/legacy/130-coins-missions-story.js used to run (src/modules/index.ts) */
export const slot = '130-coins-missions-story';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly coins: any;
    placeCoin: any;
    readonly coinIM: any;
    readonly _cm: any;
    readonly _cq: any;
    readonly _cv: any;
    readonly _cs: any;
    readonly GIVERS: any;
    readonly garageSpot: any;
    readonly objMarker: any;
    readonly passenger: any;
    roadPoint: any;
    setObjective: any;
    startMission: any;
    endMission: any;
    updateSprint: any;
    updateMission: any;
    readonly cine: any;
    playCine: any;
    endCine: any;
    nextCine: any;
    readonly storyLeft: any;
    readonly RI: any;
    spawnRunner: any;
    stepRunner: any;
    storyHit: any;
    readonly nearestCar: any;
    readonly VEX: any;
    readonly ROOK: any;
    readonly YOU: any;
    readonly STORY: any;
  }
}

export function init(): void {
  const { nearestRoad, scene, ROADS, hillRoad, inHillBox, roadNear, makeBeacon, makeCar, newCar, disposeCar, CARS,
    SEDAN, makePerson, animPerson, stepCar, collideWorld, syncMesh, persist, focus, shotCam } = L;
  provide({ get coins(){ return coins; }, placeCoin, get coinIM(){ return coinIM; }, get _cm(){ return _cm; },
    get _cq(){ return _cq; }, get _cv(){ return _cv; }, get _cs(){ return _cs; }, get GIVERS(){ return GIVERS; },
    get garageSpot(){ return garageSpot; }, get objMarker(){ return objMarker; },
    get passenger(){ return passenger; }, roadPoint, setObjective, startMission, endMission, updateSprint,
    updateMission, get cine(){ return cine; }, playCine, endCine, nextCine, get storyLeft(){ return storyLeft; },
    get RI(){ return RI; }, spawnRunner, stepRunner, storyHit, get nearestCar(){ return nearestCar; },
    get VEX(){ return VEX; }, get ROOK(){ return ROOK; }, get YOU(){ return YOU; }, get STORY(){ return STORY; } });
  /* ================= coins ================= */
  const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.25, 20); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshLambertMaterial({ color: 0xffd166, emissive: 0xb07a10, emissiveIntensity: 0.9 });
  const coins = [];
  function placeCoin(c){
    if (Math.random() < 0.15){ c.x = -240 + Math.random() * 480; c.z = -740 + Math.random() * 230; }
    else { const c0 = ROADS[Math.floor(Math.random() * ROADS.length)], s = -470 + Math.random() * 940, off = (Math.random() - .5) * 10; if (Math.random() < .5){ c.x = c0 + off; c.z = s; } else { c.x = s; c.z = c0 + off; } }
  }
  // all 70 coins are one instanced mesh; their spin and bob are written into it every update
  const coinIM = new THREE.InstancedMesh(coinGeo, coinMat, 70), _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cs = new THREE.Vector3(1, 1, 1);
  coinIM.frustumCulled = false; coinIM.userData.dynamic = true; scene.add(coinIM);
  for (let n = 0; n < 70; n++){ const c = { i: n }; placeCoin(c); coins.push(c); }

  /* ================= missions ================= */
  const GIVERS = [
    { type: 'delivery', name: 'Parcel Rush', x: 172.5, z: -40, color: 0xffb08a, desc: 'Deliver the parcel before time runs out' },
    { type: 'taxi', name: 'Auto Taxi', x: -147.5, z: 120, color: 0xffd166, desc: 'Pick up the passenger and drive them home' },
    { type: 'smash', name: 'Demolition', x: 307.5, z: 200, color: 0xff4fa3, desc: 'Smash 8 traffic cars in 60 seconds' },
    { type: 'stunt', name: 'Air Time', x: 12.5, z: -430, color: 0x5ef2ff, desc: 'Get 6 seconds of air in 75 seconds' },
    { type: 'story', name: 'Vex\'s Crew', x: -67.5, z: -200, color: 0xc04cff, desc: 'Story mission' },
  ];
  for (const g of GIVERS){ g.beacon = makeBeacon(g.color, g.name.toUpperCase()); g.beacon.position.set(g.x, 0, g.z); g.cd = 0; }
  // the markers stand on the pavement beside the road: stop next to one and press F to go in
  const garageSpot = { x: 92.5, z: 40, lock: false }; garageSpot.beacon = makeBeacon(0x8a6cff, 'GARAGE'); garageSpot.beacon.position.set(garageSpot.x, 0, garageSpot.z);
  const objMarker = makeBeacon(0xffd166); objMarker.visible = false; objMarker.userData.beam.scale.set(3, 2.4, 3); objMarker.userData.beam.position.y = 72; objMarker.userData.ring.scale.set(2, 2, 2);
  const passenger = makePerson(0xffd166); passenger.visible = false;
  game.mission = null;
  function roadPoint(fx, fz, minD, maxD){
    for (let k = 0; k < 60; k++){
      const c = ROADS[Math.floor(Math.random() * ROADS.length)], s = -460 + Math.random() * 920, side = Math.random() < .5 ? -11 : 11;
      const p = Math.random() < .5 ? { x: c + side, z: s } : { x: s, z: c + side };
      if (ROADS.some(r => Math.abs(r - (p.x === c + side ? p.z : p.x)) < 12)) continue;
      const d = Math.hypot(p.x - fx, p.z - fz); if (d >= minD && d <= maxD) return p;
    }
    return { x: nearestRoad(fx) + 11, z: clamp(fz + 300, -460, 460) };
  }
  function setObjective(p, color){ objMarker.position.set(p.x, 0, p.z); objMarker.visible = true; objMarker.userData.ring.material.color.setHex(color); objMarker.userData.beam.material.color.setHex(color); game.mission.target = p; }
  function startMission(g){
    if (g.type === 'story') return startStory(g);
    game.mission = { g, type: g.type, t: 0, count: 0 };
    if (g.act && L.actStart(game.mission) === false){ game.mission = null; g.cd = 4; return; }
    const f = focus();
    if (g.type === 'delivery'){ const p = roadPoint(f.x, f.z, 300, 650), d = Math.hypot(p.x - f.x, p.z - f.z); game.mission.limit = Math.round(d / 21 + 18); game.mission.reward = Math.round((1500 + d * 6) / 50) * 50; game.mission.stage = 'drop'; setObjective(p, 0xffb08a); }
    if (g.type === 'taxi'){ const p = roadPoint(f.x, f.z, 120, 260); game.mission.limit = 45; game.mission.stage = 'pickup'; setObjective(p, 0xffd166); passenger.position.set(p.x, 0, p.z); passenger.visible = true; }
    if (g.type === 'smash'){ game.mission.limit = 60; game.mission.need = 8; objMarker.visible = false; }
    if (g.type === 'stunt'){ game.mission.limit = 75; game.mission.need = 6; objMarker.visible = false; }
    L.setHeat(0);
    L.banner(g.name.toUpperCase(), g.desc, '#' + new THREE.Color(g.color).getHexString()); L.blip(660, .15, 'triangle');
    $('missionBox').hidden = false;
  }
  function endMission(ok, msg){
    if (!game.mission) return;
    const story = game.mission.type === 'story' ? game.mission : null;
    if (story){ storyCleanup(story); if (cine.active) endCine(); }
    gameEvent('mission', { ok, name: game.mission.g && game.mission.g.name, story: game.mission.type === 'story' ? game.mission.ch : -1 });
    if (ok){ ST.missions++; L.addCash(game.mission.reward); L.banner('MISSION PASSED', `+${fmtR(game.mission.reward)}${msg ? ' · ' + msg : ''}`, 'var(--gold)'); L.blip(880, .25, 'triangle'); setTimeout(() => L.blip(1320, .3, 'triangle'), 140); }
    else { L.banner('MISSION FAILED', msg || 'Out of time', 'var(--pink)'); L.blip(180, .4, 'sawtooth'); }
    game.mission.g.cd = 8; game.mission = null; objMarker.visible = false; L.actCleanup(); passenger.visible = false; $('missionBox').hidden = true; L.arrow.visible = false;
    if (story && ok) storyPassed(story);
  }
  // hill sprint: drive past the start of the hill road and race to the lookout; your best time is saved
  game.sprint = null;
  function endSprint(){ game.sprint = null; if (!game.mission){ $('missionBox').hidden = true; $('mHint').textContent = 'X to quit mission'; } }
  function updateSprint(dt){
    if (game.mission || game.onFoot || game.inPlane || !game.player){ if (game.sprint) endSprint(); return; }
    const R = inHillBox(game.player.x, game.player.z) ? roadNear(game.player.x, game.player.z, game.player.y) : null;
    if (!game.sprint){
      if (R && R.s > 8 && R.s < 22 && game.player.vx * hillRoad.tx[R.i] + game.player.vz * hillRoad.tz[R.i] > 3){
        game.sprint = { t: 0 }; $('missionBox').hidden = false; $('mTitle').textContent = 'Hill Sprint'; $('mObj').textContent = 'Race up to the Sea View Point';
        $('mHint').textContent = game.save.hillBest ? 'Your best: ' + fmt(game.save.hillBest) : 'Set a time!'; L.banner('HILL SPRINT', 'Go! Race to the top', 'var(--gold)'); L.blip(880, .2, 'triangle');
      }
      return;
    }
    game.sprint.t += dt; $('mTime').textContent = fmt(game.sprint.t);
    if (!R || game.player.z < 480){ endSprint(); return; }
    if (R.s > hillRoad.len - 14){
      const best = !game.save.hillBest || game.sprint.t < game.save.hillBest, prize = best ? 15000 : 5000;
      if (best){ game.save.hillBest = game.sprint.t; persist(); }
      L.addCash(prize); L.banner(best ? 'NEW BEST!' : 'SPRINT DONE', `${fmt(game.sprint.t)} · +${fmtR(prize)}`, 'var(--gold)'); L.blip(990, .3, 'triangle'); endSprint();
    }
  }
  function updateMission(dt, speed){
    for (const g of GIVERS){ g.cd -= dt; g.beacon.visible = (game.mode === 'free' || game.mode === 'fly') && !game.mission && (g.type !== 'story' || storyLeft()); g.beacon.userData.ring.rotation.z += dt; }
    if (!game.mission){
      if (game.onFoot || game.inPlane || (game.mode !== 'free' && game.mode !== 'fly')) return;
      return;
    }
    if (cine.active) return;
    const m = game.mission; m.t += dt; const left = m.limit - m.t;
    const f = focus();
    let obj = '';
    if (m.type === 'delivery'){
      obj = `Deliver the parcel · ${Math.round(Math.hypot(m.target.x - f.x, m.target.z - f.z))} m`;
      if (!game.onFoot && Math.hypot(game.player.x - m.target.x, game.player.z - m.target.z) < 10){ endMission(true, `${Math.round(left)}s to spare`); return; }
    } else if (m.type === 'taxi'){
      const d = Math.hypot(m.target.x - f.x, m.target.z - f.z);
      if (m.stage === 'pickup'){
        obj = `Pick up the passenger · ${Math.round(d)} m${d < 20 ? ' · stop next to them' : ''}`;
        animPerson(passenger, game.time * 6, 0, true); passenger.lookAt(f.x, 0, f.z);
        if (!game.onFoot && d < 9 && speed < 4){
          passenger.visible = false; const p = roadPoint(game.player.x, game.player.z, 260, 560), dd = Math.hypot(p.x - game.player.x, p.z - game.player.z);
          m.stage = 'drop'; m.t = 0; m.limit = Math.round(dd / 19 + 20); m.reward = Math.round((1800 + dd * 6) / 50) * 50; setObjective(p, 0xffd166);
          L.banner('PASSENGER IN', 'Drive them to the marker', 'var(--gold)'); L.blip(990, .15, 'triangle'); return;
        }
      } else {
        obj = `Drop off · ${Math.round(d)} m${d < 20 ? ' · stop at the marker' : ''}`;
        if (!game.onFoot && d < 10 && speed < 4){ m.reward += Math.round(left) * 20; endMission(true, `Tip ${fmtR(Math.round(left) * 20)}`); return; }
      }
    } else if (m.type === 'smash'){
      obj = `Cars smashed: ${m.count} / ${m.need}`; m.reward = 3500;
      if (m.count >= m.need){ endMission(true); return; }
    } else if (m.type === 'stunt'){
      obj = `Air time: ${m.count.toFixed(1)} / ${m.need} s · the stunt park is just north`; m.reward = 4000;
      if (m.count >= m.need){ endMission(true); return; }
    } else if (m.upd){
      const r = m.upd(m, dt, speed);
      if (r === true){ endMission(true); return; }
      if (r && r.fail){ endMission(false, r.fail); return; }
      obj = r;
    } else if (m.g.act){
      const r = L.actUpdate(m, dt, speed);
      if (r === true){ endMission(true); return; }
      if (r && r.fail){ endMission(false, r.fail); return; }
      obj = r;
    } else if (m.type === 'story'){
      m.arrowTo = null;
      for (const c of m.cars) if (!c.dead) stepRunner(c, dt);
      const r = STORY[m.ch].update(m, dt, speed);
      if (r === true){ endMission(true); return; }
      if (r && r.fail){ endMission(false, r.fail); return; }
      obj = r;
    }
    $('mTitle').textContent = m.title || m.g.name; $('mObj').textContent = obj; $('mTime').textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left) % 60)).padStart(2, '0')}`;
    $('mTime').style.color = left < 10 ? 'var(--pink)' : 'var(--ink)';
    const at = m.arrowTo || (m.target && objMarker.visible ? m.target : null);
    if (at){ L.arrow.visible = true; L.arrowMat.color.setHex(m.arrowTo ? 0xc04cff : objMarker.userData.ring.material.color.getHex()); L.pointArrow(at.x, at.z); } else L.arrow.visible = false;
    if (left <= 0) endMission(false);
  }

  /* ================= story: five chapters against Vex and her crew ================= */
  const cine = { active: false, lines: [], i: 0, t: 0, done: null };
  function playCine(lines, done){ cine.active = true; cine.lines = lines; cine.i = -1; cine.done = done; for (const k in keys) keys[k] = false; $('cine').hidden = false; nextCine(); }
  function endCine(){ cine.active = false; cine.done = null; $('cine').hidden = true; if (game.camShot && game.camShot.cine) game.camShot = null; }
  function nextCine(){
    cine.i++;
    if (cine.i >= cine.lines.length){ const d = cine.done; endCine(); if (d) d(); return; }
    const [who, text, col, shot] = cine.lines[cine.i];
    if (shot) game.camShot = shotCam(shot);   // this line has its own camera angle (the last one stays until a new one)
    $('cineWho').textContent = who; $('cineWho').style.color = col || '#c04cff'; $('cineText').textContent = L.touchText(text); cine.t = 0; L.blip(520, .05, 'triangle');
  }
  $('cine').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (cine.active) nextCine(); });
  const storyLeft = () => (game.save.story || 0) < STORY.length;
  // story drivers follow the road grid and pick a turn at every junction
  const RI = v => clamp(Math.round((v + 480) / 80), 0, 12);
  function runnerTarget(c){ const lane = c.ax === 'z' ? (c.dir > 0 ? 4.5 : -4.5) : (c.dir > 0 ? -4.5 : 4.5);
    return c.ax === 'z' ? { x: ROADS[c.road] + lane, z: ROADS[c.next] } : { x: ROADS[c.next], z: ROADS[c.road] + lane }; }
  function chooseTurn(c, i, j){
    // i, j: the junction we are at (column, row). Options: keep going, or turn onto the cross road
    const opts = [];
    const push = (ax, dir) => { const ni = ax === 'x' ? i + dir : i, nj = ax === 'z' ? j + dir : j; if (ni < 0 || nj < 0 || ni > 12 || nj > 12) return; if (c.ax === ax && c.dir === -dir) return; opts.push({ ax, dir, ni, nj }); };
    push('x', 1); push('x', -1); push('z', 1); push('z', -1);
    if (!opts.length){ opts.push({ ax: c.ax, dir: -c.dir, ni: c.ax === 'x' ? i - c.dir : i, nj: c.ax === 'z' ? j - c.dir : j }); }
    const f = focus();
    let best = opts[0], bs = -1e9;
    for (const o of opts){
      const x = ROADS[o.ni], z = ROADS[o.nj];
      let sc = Math.random() * 40;
      if (c.mode === 'goal') sc -= Math.hypot(x - c.goal.x, z - c.goal.z);
      if (c.mode === 'flee') sc += Math.hypot(x - f.x, z - f.z) * 0.8;
      if (o.ax === c.ax && o.dir === c.dir) sc += 15;
      if (sc > bs){ bs = sc; best = o; }
    }
    c.ax = best.ax; c.dir = best.dir;
    if (c.ax === 'x'){ c.road = j; c.next = best.ni; } else { c.road = i; c.next = best.nj; }
  }
  function spawnRunner(spec, color, x0, z0, mode, opts){
    const c = newCar(makeCar(spec, color, 'rival'), spec); Object.assign(c, { mode, vmax: 40, stuck: 0, hp: 1, cd: 0 }, opts || {});
    const i = RI(x0), j = RI(z0); c.ax = 'x'; c.dir = 1; chooseTurn(c, i, j);
    const t = runnerTarget(c), sx = c.ax === 'x' ? ROADS[i] : t.x, sz = c.ax === 'z' ? ROADS[j] : t.z;
    c.x = sx; c.z = sz; c.h = Math.atan2(t.x - sx, t.z - sz); syncMesh(c);
    if (c.ring){ const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24), new THREE.MeshBasicMaterial({ color: c.ring })); r.rotation.x = Math.PI / 2; r.position.y = 3.2; c.mesh.add(r); c.ringMesh = r; }
    return c;
  }
  function stepRunner(c, dt){
    const t = runnerTarget(c), along = c.ax === 'z' ? t.z - c.z : t.x - c.x;
    if (Math.abs(along) < 6 || along * c.dir < -2){ const i = c.ax === 'x' ? c.next : c.road, j = c.ax === 'z' ? c.next : c.road; chooseTurn(c, i, j); }
    const tt = runnerTarget(c), diff = wrapA(Math.atan2(tt.x - c.x, tt.z - c.z) - c.h);
    const vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h), want = Math.abs(diff) > 0.45 ? 15 : c.vmax;
    c.steerVis = clamp(diff * 2.5, -1, 1);
    stepCar(c, { gas: vF < want, brake: vF > want + 6, hand: false, steer: c.steerVis }, dt, { accel: 24, max: c.vmax, grip: 9, turn: 2.6 });
    collideWorld(c);
    if (Math.abs(vF) < 3) c.stuck += dt; else c.stuck = 0;
    if (c.stuck > 2){ c.stuck = 0; const p = runnerTarget(c); if (c.ax === 'z') c.x = p.x; else c.z = p.z; c.h = Math.atan2(p.x - c.x, p.z - c.z); c.vx = c.vz = 0; }
    c.cd -= dt; if (c.ringMesh) c.ringMesh.rotation.z += dt * 3;
    syncMesh(c);
  }
  function storyCleanup(m){ for (const c of m.cars) disposeCar(c); m.cars.length = 0; }
  // the player rams a story car
  function storyHit(c, force){
    if (c.dead || c.cd > 0 || force < 3) return; c.cd = 0.9; c.hp--;
    L.damageCar(c, 0.25, game.player.x - c.x, game.player.z - c.z); L.emitSparks(c.x, 1, c.z, 10); game.shake = 0.5; L.blip(110, .2, 'sawtooth');
    if (c.hp <= 0){ c.dead = true; c.vx *= 0.2; c.vz *= 0.2; if (c.ringMesh) c.ringMesh.visible = false; }
    if (game.mission && game.mission.type === 'story' && STORY[game.mission.ch].onHit) STORY[game.mission.ch].onHit(game.mission, c);
    else if (game.mission && game.mission.onHit) game.mission.onHit(game.mission, c);
  }
  const nearestCar = list => { const f = focus(); let b = null, bd = 1e9; for (const c of list){ const d = Math.hypot(c.x - f.x, c.z - f.z); if (d < bd){ bd = d; b = c; } } return b; };
  const VEX = '#c04cff', ROOK = '#5ef2ff', YOU = '#ffd166';
  const STORY = [
    { title: 'The New Kid', reward: 8000,
      intro: [['VEX', 'So you\'re the new driver everyone keeps talking about.'], ['VEX', 'Nobody drives in my city without proving it. Rook, show them how it\'s done.'], ['ROOK', 'First one to the purple marker wins. Try to keep up!', ROOK]],
      start(m){ const f = focus(); m.goal = roadPoint(f.x, f.z, 420, 620); setObjective(m.goal, 0xc04cff); m.limit = 110;
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'kaze'), 0x5ef2ff, f.x, f.z, 'goal', { goal: m.goal, vmax: 44 })); },
      update(m){ const r = m.cars[0], dp = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z), dr = Math.hypot(r.x - m.goal.x, r.z - m.goal.z);
        if (!game.onFoot && dp < 12) return true; if (dr < 12) return { fail: 'Rook got there first' };
        return `Beat Rook to the marker · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'Rook is ahead'}`; } },
    { title: 'Crew Crush', reward: 12000,
      intro: [['VEX', 'Beginner\'s luck. My crew is cruising downtown right now.'], [ 'YOU', 'Then I\'ll go say hello.', YOU], ['VEX', 'Ha! Ram all three of their cars before they get away. Bet you can\'t.']],
      start(m){ const f = focus(); m.limit = 120;
        for (let k = 0; k < 3; k++){ const a = k / 3 * 6.28 + Math.random(), d = 150 + Math.random() * 80; m.cars.push(spawnRunner(SEDAN, [0xff2a6a, 0x1a1626, 0xc04cff][k], clamp(f.x + Math.sin(a) * d, -470, 470), clamp(f.z + Math.cos(a) * d, -470, 470), 'flee', { vmax: 34, hp: 2, ring: 0xff2040 })); } },
      update(m){ const left = m.cars.filter(c => !c.dead); if (!left.length) return true;
        const n = nearestCar(left); m.arrowTo = n; return `Ram Vex's crew cars (red rings) · ${3 - left.length} / 3 wrecked · ${Math.round(Math.hypot(n.x - game.player.x, n.z - game.player.z))} m`; } },
    { title: 'Hot Parcel', reward: 15000,
      intro: [['VEX', 'Okay, you can drive. But can you handle heat?'], ['VEX', 'Take this parcel across town. Oh, and I told the police it was you.'], ['YOU', 'You did WHAT?', YOU]],
      start(m){ const f = focus(); m.goal = roadPoint(f.x, f.z, 500, 750); setObjective(m.goal, 0xc04cff); m.limit = Math.round(Math.hypot(m.goal.x - f.x, m.goal.z - f.z) / 18 + 30); L.setHeat(3); },
      update(m){ const d = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z); if (!game.onFoot && d < 11) return true; return `Deliver the parcel with the police on your tail · ${Math.round(d)} m`; } },
    { title: 'Neon Run', reward: 18000,
      intro: [['ROOK', 'Vex says you\'re getting good. I set up a neon run, just for you.', ROOK], ['ROOK', 'Five checkpoints. Hit them all before the clock runs out.', ROOK]],
      start(m){ m.limit = 120; m.cp = 0; const f = focus(); m.goal = roadPoint(f.x, f.z, 140, 260); setObjective(m.goal, 0x5ef2ff); },
      update(m){ const d = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z);
        if (!game.onFoot && d < 11){ m.cp++; L.blip(1200 + m.cp * 100, .12, 'triangle'); if (m.cp >= 5) return true; m.goal = roadPoint(m.goal.x, m.goal.z, 140, 260); setObjective(m.goal, 0x5ef2ff); }
        return `Checkpoint ${m.cp + 1} / 5 · ${Math.round(d)} m`; } },
    { title: 'Showdown', reward: 50000,
      intro: [['VEX', 'Fine. You beat my crew, my racer and the police.'], ['VEX', 'But nobody beats me. Catch my Phantom if you can!'], ['ROOK', 'Ram her five times before she gets away. Go go go!', ROOK]],
      start(m){ const f = focus(); m.limit = 160; m.hits = 0;
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'phantom'), 0x14101e, clamp(f.x + 60, -470, 470), f.z, 'flee', { vmax: 40, hp: 99, ring: 0xc04cff })); },
      onHit(m, c){ m.hits++; c.vmax = 40 + m.hits * 2; L.banner(`HIT ${m.hits} / 5`, m.hits < 5 ? 'Keep ramming her!' : '', VEX); },
      update(m){ const v = m.cars[0], d = Math.hypot(v.x - game.player.x, v.z - game.player.z); m.arrowTo = v;
        if (m.hits >= 5) return true; if (d > 380) return { fail: 'Vex got away' };
        return `Ram Vex's Phantom · ${m.hits} / 5 hits · ${Math.round(d)} m away`; } },
    // part two: Rook wants to be number one
    { title: 'Rook\'s Challenge', reward: 30000,
      intro: [['ROOK', 'Vex is out. That makes me the fastest driver left in Chennai.', ROOK], ['YOU', 'Not for long.', YOU], ['ROOK', 'Big words! Race me across the city. Winner takes the crown.', ROOK]],
      start(m){ const f = focus(); m.goal = roadPoint(f.x, f.z, 650, 900); setObjective(m.goal, 0x5ef2ff); m.limit = 140;
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'kaze'), 0x5ef2ff, f.x, f.z, 'goal', { goal: m.goal, vmax: 47 })); },
      update(m){ const r = m.cars[0], dp = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z), dr = Math.hypot(r.x - m.goal.x, r.z - m.goal.z);
        if (!game.onFoot && dp < 12) return true; if (dr < 12) return { fail: 'Rook got there first' };
        return `Beat Rook across the city · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'Rook is ahead'}`; } },
    { title: 'Rook\'s Crew', reward: 35000,
      intro: [['ROOK', 'Okay, you\'re quick. But I have a crew too, and they\'re faster than Vex\'s.', ROOK], ['ROOK', 'Four cars with blue rings. Catch them all before they vanish!', ROOK]],
      start(m){ const f = focus(); m.limit = 150;
        for (let k = 0; k < 4; k++){ const a = k / 4 * 6.28 + Math.random(), d = 160 + Math.random() * 90; m.cars.push(spawnRunner(CARS.find(c => c.id === 'rally') || SEDAN, [0x5ef2ff, 0x3fa8ff, 0x8a6cff, 0xfff3f8][k], clamp(f.x + Math.sin(a) * d, -470, 470), clamp(f.z + Math.cos(a) * d, -470, 470), 'flee', { vmax: 38, hp: 2, ring: 0x3fa8ff })); } },
      update(m){ const left = m.cars.filter(c => !c.dead); if (!left.length) return true;
        const n = nearestCar(left); m.arrowTo = n; return `Ram Rook's crew (blue rings) · ${4 - left.length} / 4 wrecked · ${Math.round(Math.hypot(n.x - game.player.x, n.z - game.player.z))} m`; } },
    { title: 'Crown of Chennai', reward: 80000,
      intro: [['ROOK', 'Last one. I called the police on both of us, so it\'s a real chase!', ROOK], ['VEX', 'Ha! Get him, new kid. I want to see this.'], ['ROOK', 'Ram me six times before I get away. If you can!', ROOK]],
      start(m){ const f = focus(); m.limit = 170; m.hits = 0; L.setHeat(2);
        m.cars.push(spawnRunner(CARS.find(c => c.id === 'kaze'), 0x5ef2ff, clamp(f.x + 60, -470, 470), f.z, 'flee', { vmax: 42, hp: 99, ring: 0x5ef2ff })); },
      onHit(m, c){ m.hits++; c.vmax = 42 + m.hits * 2; L.banner(`HIT ${m.hits} / 6`, m.hits < 6 ? 'Keep going!' : '', ROOK); },
      update(m){ const v = m.cars[0], d = Math.hypot(v.x - game.player.x, v.z - game.player.z); m.arrowTo = v;
        if (m.hits >= 6) return true; if (d > 380) return { fail: 'Rook got away' };
        return `Ram Rook's car · ${m.hits} / 6 hits · ${Math.round(d)} m away`; } },
  ];
  function startStory(g){
    const ch = game.save.story || 0, S = STORY[ch];
    game.mission = { g, type: 'story', t: 0, count: 0, ch, limit: 999, reward: S.reward, cars: [], title: `Story ${ch + 1}/${STORY.length} · ${S.title}` };
    L.setHeat(0); objMarker.visible = false; $('missionBox').hidden = false;
    $('mTitle').textContent = game.mission.title; $('mObj').textContent = S.wait || 'Vex wants a word…'; $('mTime').textContent = '';
    game.player.vx = game.player.vz = 0;
    playCine(S.intro, () => { if (!game.mission || game.mission.type !== 'story') return; S.start(game.mission); L.banner(S.title.toUpperCase(), `Story ${ch + 1} / ${STORY.length}`, S.col || (ch >= 5 ? ROOK : VEX)); L.blip(660, .15, 'triangle'); });
  }
  function storyPassed(m){
    game.save.story = Math.max(game.save.story || 0, m.ch + 1); persist();
    if (STORY[m.ch].done) STORY[m.ch].done(m);   // later chapters bring their own ending
    else if (m.ch === 7){
      setTimeout(() => playCine([['ROOK', 'Okay... you win. You really are the best in Chennai.', ROOK], ['VEX', 'Told you, Rook. Nobody beats the new kid.'], ['ROOK', 'Take my Kaze. And the crown. See you on the streets, legend!', ROOK]], () => {
        if (!game.save.owned.includes('kaze')) game.save.owned.push('kaze'); L.addCash(300000); persist();
        L.banner('CROWN OF CHENNAI', 'Rook\'s Kaze is in your garage · +₹3,00,000', ROOK); L.blip(880, .3, 'triangle'); setTimeout(() => L.blip(1320, .4, 'triangle'), 160);
      }), 1600);
    } else if (m.ch === 4){
      setTimeout(() => playCine([['VEX', 'Okay, okay! You win. You\'re the best driver in Chennai.'], ['VEX', 'Take my Phantom. You earned it. Just... be nice to her.'], ['ROOK', 'Legend! See you on the streets.', ROOK]], () => {
        if (!game.save.owned.includes('phantom')) game.save.owned.push('phantom'); L.addCash(200000); persist();
        L.banner('STORY COMPLETE', 'Phantom Vex is waiting in your garage', VEX); L.blip(880, .3, 'triangle'); setTimeout(() => L.blip(1320, .4, 'triangle'), 160);
      }), 1600);
    }
  }
}
