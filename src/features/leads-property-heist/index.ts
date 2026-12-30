// @ts-nocheck — converted from src/legacy/290-C-two-leads-property-heist.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, L as LG, provide, $, MARK_FINDERS, ST, api, clamp, define, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrap } from '@core';

/** boots exactly where src/legacy/290-C-two-leads-property-heist.js used to run (src/modules/index.ts) */
export const slot = '290-C-two-leads-property-heist';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly LEADS: any;
    readonly PROPS: any;
    propSave: any;
    readonly HEIST: any;
    cMapDots: any;
  }
}

export function init(): void {
  const { nearestRoad, scene, camera, groundAt, makeLabel, makeBeacon, RIMS, GLOWS, makeCar, newCar, freeObj,
    disposeCar, CARS, SEDAN, cleanLook, makePerson, syncMesh, COLORS, persist, nosCap, parked, equipCurrent, focus,
    removePolice, objMarker, roadPoint, setObjective, cine, playCine, endCine, spawnRunner, stepRunner, STORY,
    isTouch, blip, banner, addCash, setHeat, dispatchMsg, setPrompt, placePlayer, findEnterable, resume, openGarage,
    setWaypoint, addStyle, emitSparks, repairCar, keyCode, PAD, keyName, addXP } = L;
  define({ restHome: restHomeBase, lockupVisit: lockupVisitBase, cMapDots: cMapDotsBase });   // wrappable: wrap('restHome', next => …)
  provide({ get LEADS(){ return LEADS; }, get PROPS(){ return PROPS; }, propSave, get HEIST(){ return HEIST; },
    cMapDots });
  // ---
  /*@@JS_C@@*/
  /* ================= two leads (Z switches), property you can buy, and the Gold Palace heist ================= */
  // ---- the two leads: Nila and Vikram. Each has a look, a car, a spot in the city and two missions of their own.
  // The one you play keeps their look in save.look and their car in save.current, so the character screen and the garage
  // work on whoever you are right now. The other one waits where you left them, in their car or on foot.
  const NILA_C = '#ff4fa3', VIK_C = '#3fa8ff';
  const LEADS = [
    { name: 'Nila', col: NILA_C, hex: 0xff4fa3, mark: { x: -307.5, z: -40 } },
    { name: 'Vikram', col: VIK_C, hex: 0x3fa8ff, mark: { x: 332.5, z: 120 } },
  ];
  const VIK_LOOK = { skin: 4, hair: 0x1a1018, style: 'short', hat: 'cap', hatCol: 0xffd166, glasses: 'shades', shirt: 0x2f6bff, pants: 0x1a1a22, shoes: 0x8c6a4a };
  function leads(){
    let S = game.save.leads;
    if (!S || !Array.isArray(S.list) || S.list.length !== 2 || !S.list.every(d => d && typeof d === 'object')){
      // an older save: the player so far becomes Nila, and Vikram joins with his own look
      const other = game.save.owned.find(id => id !== game.save.current) || game.save.current;
      S = game.save.leads = { cur: 0, tw: 1, list: [{ look: cleanLook(game.save.look), car: game.save.current, color: game.save.color, m: 0 }, { look: VIK_LOOK, car: game.save.owned.includes('tusker') ? 'tusker' : other, color: 8, m: 0 }] };
    }
    S.cur = S.cur === 1 ? 1 : 0; if (!S.tw && untwin(game.save)){ persist(); LG.applyLook(); }
    for (const d of S.list){ if (!game.save.owned.includes(d.car)) d.car = game.save.owned[0] || 'hatch'; if (!(d.color >= 0 && d.color < COLORS.length)) d.color = 1; d.m = Math.max(0, Math.min(2, d.m | 0)); }
    return S;
  }
  // Joining two saves: who you are (look, car, colour, and both leads) must all come from the same save. A brand new save
  // has no look yet, so mixing them made both leads look like Vikram. Finished missions count from either one.
  const styled = s => !!(s && s.look), leadsOf = s => s && s.leads && Array.isArray(s.leads.list) && s.leads.list.length === 2 ? s.leads : null;
  wrap('mergeSaves', next => function(a, b){
    const m = next.apply(this, arguments), nw = (b.t || 0) > (a.t || 0) ? b : a, old = nw === a ? b : a, who = !styled(nw) && styled(old) && leadsOf(old) ? old : nw, L0 = leadsOf(who);
    if (who === old){ m.look = who.look; if (m.owned.includes(who.current)) m.current = who.current; if (who.color !== undefined) m.color = who.color; }
    if (L0){ m.leads = JSON.parse(JSON.stringify(L0)); for (const s of [a, b]){ const L = leadsOf(s); if (L) m.leads.list.forEach((d, i) => { if (d && L.list[i]) d.m = Math.max(d.m | 0, L.list[i].m | 0); }); } }
    untwin(m); return m;
  });
  // saves that were already mixed up: when both leads look exactly the same, each gets their own look back.
  // Checked once per save (tw), so dressing them the same on purpose later stays that way
  function untwin(s){
    const S = leadsOf(s); if (!S || !S.list.every(d => d && typeof d === 'object') || S.tw) return false; S.tw = 1;
    const c = S.cur === 1 ? 1 : 0, key = l => JSON.stringify(cleanLook(l)), mine = key(s.look), o = S.list[1 - c]; if (key(o.look) !== mine) return false;
    const plain = mine === key(null), i = plain ? 1 : 0, own = S.list[i].look, look = key(own) !== mine ? cleanLook(own) : plain ? cleanLook(VIK_LOOK) : cleanLook(null);   // the plain look is Nila's, so then it is Vikram who changes
    S.list[i].look = look; if (i === c) s.look = look; return true;
  }
  // a spot in the lane beside a roadside marker (the markers stand next to north-south roads)
  function lanePos(M, off){ const r = nearestRoad(M.x), o = off || 4.5; return M.x > r ? { x: r + o, z: M.z, h: 0 } : { x: r - o, z: M.z, h: Math.PI }; }
  const LS = { stand: [null, null], sw: null, of: null };   // stand[i]: the lead you are not playing ({ car } or { mesh }); sw: the switch swoop; of: the save they belong to
  function dropStand(i){
    const s = LS.stand[i]; LS.stand[i] = null; if (!s) return;
    if (s.car){ const k = parked.indexOf(s.car); if (k >= 0 && s.car !== game.player){ parked.splice(k, 1); disposeCar(s.car); } }
    if (s.mesh && s.mesh !== game.ped.mesh) freeObj(s.mesh);
  }
  function spawnStand(i){
    dropStand(i); LS.of = leads();
    const d = LS.of.list[i], p = d.pos || Object.assign(lanePos(LEADS[i].mark), { foot: false }), look = cleanLook(d.look), g = groundAt(p.x, p.z);
    if (p.foot){ const m = makePerson(0, look); m.position.set(p.x, g, p.z); m.rotation.y = p.h; LS.stand[i] = { mesh: m }; return; }
    const spec = CARS.find(c => c.id === d.car) || CARS[0];
    const c = newCar(makeCar(spec, COLORS[d.color], 'player', null, { rim: RIMS[game.save.rim], glow: GLOWS[game.save.glow], look }), spec);
    Object.assign(c, { owned: true, fixed: true, lead: i, x: p.x, z: p.z, h: p.h, y: g, gy: g }); syncMesh(c); parked.push(c); LS.stand[i] = { car: c };
  }
  if (untwin(game.save)){ persist(); LG.applyLook(); }
  function standPos(i){ const s = LS.stand[i]; return s ? (s.car && parked.includes(s.car) ? s.car : s.mesh ? s.mesh.position : null) : null; }
  // swap who you are: the one you leave stays put, the other one takes over where they were
  function becomeLead(to){
    const S = leads(), from = S.cur, A = S.list[from], B = S.list[to];
    A.look = cleanLook(game.save.look); A.car = game.save.current; A.color = game.save.color;
    const f = game.onFoot ? game.ped : game.player; A.pos = { x: f.x, z: f.z, h: f.h, foot: game.onFoot };
    dropStand(from);
    const old = game.ped.mesh;
    if (game.onFoot){ LS.stand[from] = { mesh: old }; game.ped.vx = game.ped.vz = 0; }
    else { game.player.vx = game.player.vz = 0; Object.assign(game.player, { fixed: true, lead: from }); parked.push(game.player); LS.stand[from] = { car: game.player }; freeObj(old); }
    S.cur = to; game.save.look = cleanLook(B.look); game.save.current = B.car; game.save.color = B.color;
    const st = LS.stand[to]; LS.stand[to] = null;
    if (st && st.mesh){
      game.ped.mesh = st.mesh; const p = st.mesh.position; Object.assign(game.ped, { x: p.x, z: p.z, y: p.y, h: st.mesh.rotation.y, vx: 0, vz: 0, vy: 0 }); game.onFoot = true; game.ped.mesh.visible = true;
    } else {
      game.ped.mesh = makePerson(0, cleanLook(game.save.look)); game.ped.mesh.visible = false;
      if (st && st.car && parked.includes(st.car)){ const c = st.car; parked.splice(parked.indexOf(c), 1); c.fixed = false; delete c.lead; c.vx = c.vz = 0; game.player = c; game.onFoot = false; }
      else { const p = B.pos || lanePos(LEADS[to].mark); game.onFoot = true; equipCurrent(p.x, p.z, p.h); placePlayer(p.x, p.z, p.h); }
    }
    game.nos = nosCap(); persist();
    gameEvent('switch', { lead: to, name: LEADS[to].name });
  }
  const switchWhy = () => game.mode !== 'free' ? 'Only in Free Roam' : game.mission ? 'Finish the mission first (or press X)' : game.heat > 0 ? 'Lose the police first' : (game.inPlane || game.inSpace || game.inRocket || game.inSurface) ? 'Land first' : '';
  function switchLead(force, after){
    if (game.state !== 'play' || LS.sw || cine.active || !game.player) return;
    if (!force){ const w = switchWhy(); if (w){ banner('', w); return; } if (game.loopRun) return; }
    const S = leads(), to = 1 - S.cur, A = focus();
    let B = standPos(to); if (!B){ spawnStand(to); B = standPos(to); }
    const dist = Math.hypot(B.x - A.x, B.z - A.z);
    if (!game.onFoot){ game.player.vx = game.player.vz = 0; }
    for (const k in keys) keys[k] = false;
    let dx = B.x - A.x, dz = B.z - A.z; if (dist < 1){ dx = Math.sin(A.h); dz = Math.cos(A.h); } const n = Math.hypot(dx, dz);
    LS.sw = { t: 0, dur: force ? 1.6 : 2.0 + Math.min(1.4, dist / 500), to, H: clamp(45 + dist * 0.35, 45, 220), dx: dx / n, dz: dz / n, after,
      a: { x: A.x, y: A.y || 0, z: A.z }, b: { x: B.x, y: B.y || 0, z: B.z }, c0: camera.position.clone() };
    game.camShot = swoopCam; document.body.classList.add('leadSwap'); setPrompt('');
    banner(LEADS[to].name.toUpperCase(), force ? 'Swap!' : '', LEADS[to].col); blip(300, .5, 'sine'); setTimeout(() => blip(600, .3, 'sine'), 250);
  }
  // the switch camera: up into the sky above you, across the city, and down behind the other lead
  function swoopCam(realDt){
    const W = LS.sw; if (!W) return false;
    W.t += realDt; const p = Math.min(1, W.t / W.dur), e = k => k * k * (3 - 2 * k), H = W.H, back = H * 0.35;
    if (!W.done && p >= 0.5){ W.done = true; becomeLead(W.to); const f = focus(); W.b = { x: f.x, y: f.y || 0, z: f.z, h: f.h }; if (W.after) W.after(); }
    const A = W.a, B = W.b, topA = { x: A.x - W.dx * back, y: A.y + H, z: A.z - W.dz * back }, topB = { x: B.x - W.dx * back, y: B.y + H, z: B.z - W.dz * back };
    let P, L_;
    if (p < 0.35){ const k = e(p / 0.35); P = { x: lerp(W.c0.x, topA.x, k), y: lerp(W.c0.y, topA.y, k), z: lerp(W.c0.z, topA.z, k) }; L_ = A; }
    else if (p < 0.65){ const k = e((p - 0.35) / 0.3); P = { x: lerp(topA.x, topB.x, k), y: lerp(topA.y, topB.y, k), z: lerp(topA.z, topB.z, k) }; L_ = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), z: lerp(A.z, B.z, k) }; }
    else {
      const k = e((p - 0.65) / 0.35), h = B.h || 0, onF = game.onFoot, d = onF ? 6 : 11, up = onF ? 2.6 : 4.6;
      P = { x: lerp(topB.x, B.x - Math.sin(h) * d, k), y: lerp(topB.y, B.y + up, k), z: lerp(topB.z, B.z - Math.cos(h) * d, k) }; L_ = { x: B.x, y: B.y + 1.4 * k, z: B.z };
    }
    camera.position.set(P.x, P.y, P.z); camera.lookAt(L_.x, L_.y, L_.z);
    if (p >= 1){
      LS.sw = null; game.camShot = null; document.body.classList.remove('leadSwap');
      const f = focus(); game.camH = f.h; game.camDist = game.onFoot ? 6 : 11; game.camY = (f.y || 0) + (game.onFoot ? 2.6 : 4.6); game.camLookY = (f.y || 0) + 1.4;
    }
    return true;
  }

  // ---- each lead's own missions (offered at their marker, one after the other) ----
  const leadTrail = (m, col, n, near, far) => { const f = focus(); m.goal = roadPoint(f.x, f.z, near, far); setObjective(m.goal, col); };
  const LM = [
    [ { title: 'Tiffin Rush', reward: 12000,
        intro: [['NILA', 'Amma\'s tiffin shop just got three big lunch orders!', NILA_C, 'orbit'], ['NILA', 'Three offices, hot food, no spills. Let\'s go!', NILA_C, 'low']],
        start(m){ m.limit = 100; m.cp = 0; leadTrail(m, 0xff4fa3, 0, 150, 280); },
        update(m){ const f = focus(), d = Math.hypot(f.x - m.goal.x, f.z - m.goal.z);
          if (!game.onFoot && d < 11){ m.cp++; blip(1100 + m.cp * 120, .12, 'triangle'); if (m.cp >= 3) return true; banner('', `Lunch ${m.cp} of 3 delivered!`, NILA_C); m.goal = roadPoint(m.goal.x, m.goal.z, 150, 280); setObjective(m.goal, 0xff4fa3); }
          return `Deliver lunch ${m.cp + 1} / 3 · ${Math.round(d)} m`; } },
      { title: 'Flag Snatcher', reward: 20000,
        intro: [['NILA', 'Someone swiped the festival flags from the temple!', NILA_C, 'wide'], ['NILA', 'There! The silly yellow pickup. Bump it three times and he\'ll give them back.', NILA_C, 'close']],
        start(m){ const f = focus(); m.limit = 120; m.hits = 0;
          m.cars.push(spawnRunner(CARS.find(c => c.id === 'tusker') || SEDAN, 0xffd166, clamp(f.x + 70, -470, 470), f.z, 'flee', { vmax: 36, hp: 99, ring: 0xff4fa3 })); },
        onHit(m, c){ m.hits++; c.vmax = 36 + m.hits * 2; banner(`BUMP ${m.hits} / 3`, m.hits < 3 ? 'Again!' : '', NILA_C); },
        update(m){ const v = m.cars[0], f = focus(), d = Math.hypot(v.x - f.x, v.z - f.z); m.arrowTo = v;
          if (m.hits >= 3) return true; if (d > 380) return { fail: 'The pickup got away' };
          return `Bump the yellow pickup · ${m.hits} / 3 · ${Math.round(d)} m`; } } ],
    [ { title: 'Spare Parts', reward: 15000,
        intro: [['VIKRAM', 'My workshop is out of spare parts, and three cars are waiting.', VIK_C, 'close'], ['VIKRAM', 'Four boxes of parts are lying around town. Fetch them and bring them back here.', VIK_C, 'top']],
        start(m){ m.limit = 160; m.cp = 0; m.home = LEADS[1].mark; leadTrail(m, 0x3fa8ff, 0, 120, 240); },
        update(m){ const f = focus(), d = Math.hypot(f.x - m.goal.x, f.z - m.goal.z);
          if (!game.onFoot && d < 10){ m.cp++; blip(900 + m.cp * 100, .12, 'triangle');
            if (m.cp > 4) return true;
            if (m.cp === 4){ m.goal = m.home; setObjective(m.home, 0x3fa8ff); banner('ALL PARTS!', 'Back to the workshop', VIK_C); }
            else { m.goal = roadPoint(m.goal.x, m.goal.z, 120, 240); setObjective(m.goal, 0x3fa8ff); } }
          return m.cp < 4 ? `Pick up parts box ${m.cp + 1} / 4 · ${Math.round(d)} m` : `Bring the parts home · ${Math.round(d)} m`; } },
      { title: 'Bolt Bala', reward: 25000,
        intro: [['VIKRAM', 'Bala the Bolt says the cars I fix are slow. Ha!', VIK_C, 'orbit'], ['BALA', 'Race me to the marker, mechanic. Loser buys the chai!', '#ffb08a', 'low'], ['VIKRAM', 'You\'re on.', VIK_C, 'close']],
        start(m){ const f = focus(); m.goal = roadPoint(f.x, f.z, 600, 850); setObjective(m.goal, 0x3fa8ff); m.limit = 140;
          m.cars.push(spawnRunner(CARS.find(c => c.id === 'sunset') || SEDAN, 0xffb08a, f.x, f.z, 'goal', { goal: m.goal, vmax: 45 })); },
        update(m){ const r = m.cars[0], dp = Math.hypot(game.player.x - m.goal.x, game.player.z - m.goal.z), dr = Math.hypot(r.x - m.goal.x, r.z - m.goal.z);
          if (!game.onFoot && dp < 12) return true; if (dr < 12) return { fail: 'Bala got there first' };
          return `Beat Bala to the marker · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'Bala is ahead'}`; } } ],
  ];
  function startLeadMission(i){
    const S = leads(), d = S.list[i], idx = d.m, M = LM[i][idx]; if (!M) return;
    game.mission = { g: { name: M.title, cd: 0 }, type: 'lead', lead: i, idx, t: 0, count: 0, limit: 999, reward: M.reward, cars: [], onHit: M.onHit,
      title: `${LEADS[i].name} ${idx + 1}/2 · ${M.title}`, upd: (m, dt, sp) => { for (const c of m.cars) if (!c.dead) stepRunner(c, dt); return M.update(m, dt, sp); } };
    setHeat(0); objMarker.visible = false; $('missionBox').hidden = false; $('mTitle').textContent = game.mission.title; $('mObj').textContent = ''; $('mTime').textContent = '';
    game.player.vx = game.player.vz = 0;
    playCine(M.intro, () => { if (!game.mission || game.mission.type !== 'lead') return; game.mission.t = 0; M.start(game.mission); banner(M.title.toUpperCase(), `${LEADS[i].name} · mission ${idx + 1} / 2`, LEADS[i].col); blip(660, .15, 'triangle'); });
  }
  function leadPassed(m){
    const S = leads(), d = S.list[m.lead]; d.m = Math.max(d.m, m.idx + 1); persist(); addXP(800, LEADS[m.lead].name + '\'s mission');
    const H = heistSave();
    if (heistOpen() && !H.told){
      H.told = true; persist();
      setTimeout(() => {
        if (game.state !== 'play' || game.mission || cine.active){ banner('HEIST UNLOCKED', 'Go to the Crew Hideout (gold marker)', 'var(--gold)'); return; }
        playCine([['NILA', 'Vikram! Gold Palace Jewellers is empty every night. Not a soul inside.', NILA_C, { shot: 'wide', at: HEIST.shop }],
          ['VIKRAM', 'And their alarm is older than my toolbox. Time for a cheeky heist!', VIK_C, 'orbit'],
          ['NILA', 'Meet at the Crew Hideout. The gold marker!', NILA_C, { shot: 'top', at: HEIST.hide }]],
          () => { banner('HEIST UNLOCKED', 'Plan it at the Crew Hideout', 'var(--gold)'); blip(880, .3, 'triangle'); });
      }, 2600);
    } else if (d.m === 1) setTimeout(() => banner('NEW JOB', `${LEADS[m.lead].name} has one more mission at the marker`, LEADS[m.lead].col), 2600);
    else setTimeout(() => banner('', `Press Z to play as ${LEADS[1 - m.lead].name}`, LEADS[1 - m.lead].col), 2600);
  }

  // ---- property: a house, a lockup garage and three little businesses ----
  const PROPS = [
    { id: 'house', kind: 'home', name: 'Sea Breeze House', short: 'HOUSE', price: 250000, x: 467.5, z: -200, color: 0xffb08a, desc: 'You start here. Rest to fix your car.' },
    { id: 'lockup', kind: 'garage', name: 'Lockup Garage', short: 'LOCKUP', price: 150000, x: -147.5, z: -280, color: 0x8a6cff, desc: 'Free repair and paint, and all your cars.' },
    { id: 'chai', kind: 'biz', name: 'Chai Corner', short: 'CHAI CORNER', price: 80000, x: 12.5, z: 120, color: 0xffd166, pay: 4000, cap: 20000, desc: 'A tea shop.' },
    { id: 'autos', kind: 'biz', name: 'Auto Stand', short: 'AUTO STAND', price: 120000, x: -92.5, z: 360, color: 0x9dff3a, pay: 6000, cap: 30000, desc: 'Five autos for hire.' },
    { id: 'cinema', kind: 'biz', name: 'Star Talkies', short: 'STAR TALKIES', price: 300000, x: 147.5, z: 280, color: 0xff4fa3, pay: 15000, cap: 75000, desc: 'A small cinema.' },
  ];
  const PROP_BY = {}; for (const p of PROPS){ PROP_BY[p.id] = p; p.css = '#' + new THREE.Color(p.color).getHexString(); }
  function propSave(){ if (!game.save.props || typeof game.save.props !== 'object') game.save.props = {}; const P = game.save.props; if (!P.owned) P.owned = {}; if (!P.stash) P.stash = {}; P.acc = +P.acc || 0; return P; }
  function propBeacon(p){ if (p.beacon) freeObj(p.beacon); const own = propSave().owned[p.id]; p.beacon = makeBeacon(own ? p.color : 0xd9b8d6, own ? p.short : 'FOR SALE · ' + p.short); p.beacon.position.set(p.x, 0, p.z); p.beacon.visible = false; }
  PROPS.forEach(propBeacon);
  function buyProp(p){
    const P = propSave(); if (P.owned[p.id]) return;
    if (!game.infMoney && game.cash < p.price){ banner('', `You need ${fmtR(p.price)} to buy ${p.name}`, 'var(--pink)'); blip(200, .2, 'sawtooth'); return; }
    addCash(-p.price); P.owned[p.id] = true; P.stash[p.id] = 0; persist(); propBeacon(p); p.beacon.visible = true;
    banner('IT\'S YOURS!', p.name + (p.kind === 'biz' ? ' · earns money every day' : p.kind === 'home' ? ' · your new home' : ''), 'var(--gold)');
    blip(880, .2, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); addXP(600, 'New property'); gameEvent('property', { id: p.id, price: p.price });
  }
  // businesses fill up a till every morning in the game (and every 8 minutes of driving, for when the clock follows the real day)
  function payDay(){
    const P = propSave(); let any = false; P.acc = 0;
    for (const p of PROPS) if (p.kind === 'biz' && P.owned[p.id]){ const before = P.stash[p.id] || 0; P.stash[p.id] = Math.min(p.cap, before + p.pay); if (P.stash[p.id] > before) any = true; }
    if (any){ persist(); if (!game.mission) banner('', 'Your businesses made money · collect it with ' + keyName('use'), 'var(--gold)'); }
  }
  function restHome(...a){ return api.restHome.apply(this, a); }   // wrappable: wrap('restHome', next => …)
  function restHomeBase(){
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    game.player.vx = game.player.vz = 0; if (game.player.dmg) repairCar(game.player); game.nos = nosCap();
    if (game.darkness > 0.45){ game.WX.clock = false; game.dayT = 0.28; game.skyTimer = 0; payDay(); }
    banner('HOME SWEET HOME', 'Car fixed · fully rested', 'var(--peach)'); blip(660, .2, 'triangle');
    if (heistOpen()) setTimeout(() => { if (game.state === 'play' && !game.mission) openBoard(); }, 1100);
  }
  function lockupVisit(...a){ return api.lockupVisit.apply(this, a); }   // wrappable: wrap('lockupVisit', next => …)
  function lockupVisitBase(){
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    game.player.vx = game.player.vz = 0; if (game.player.dmg) repairCar(game.player);
    if (game.player.owned){ game.save.color = (game.save.color + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length; persist(); equipCurrent(); }
    emitSparks(game.player.x, 1.5, game.player.z, 20); blip(520, .3, 'sawtooth');
    banner('FIXED & PAINTED', 'Free at your lockup · pick any of your cars', 'var(--cyan)');
    openGarage('play');
  }
  function collectBiz(p){
    const P = propSave(), amt = P.stash[p.id] || 0;
    if (!amt){ banner('', `${p.name} has no money yet. Come back tomorrow`); return; }
    P.stash[p.id] = 0; addCash(amt); ST.bizCash += amt; banner('CASH COLLECTED', `+${fmtR(amt)} from ${p.name}`, 'var(--gold)'); blip(1200, .12); setTimeout(() => blip(1600, .12), 70);
  }
  function propMark(p){
    const P = propSave();
    if (!P.owned[p.id]) return { label: `Buy ${p.name} · ${fmtR(p.price)}`, go: () => buyProp(p) };
    if (p.kind === 'home') return { label: heistOpen() ? 'Home · rest & plan the heist' : 'Home · rest & fix your car', go: restHome };
    if (p.kind === 'garage') return { label: 'Lockup · free fix, new paint, swap cars', go: lockupVisit };
    const s = P.stash[p.id] || 0; return { label: s ? `Collect ${fmtR(s)} from ${p.name}` : `${p.name} · no money yet`, go: () => collectBiz(p) };
  }

  // ---- the heist: plan it (scout, getaway car, crew), then grab the loot from an empty shop at night and get away ----
  const HEIST = { name: 'Gold Palace Jewellers', shop: { x: 412.5, z: -360 }, swap: { x: 227.5, z: -280 }, hide: { x: -387.5, z: 200 }, base: 300000 };
  const CREW = {
    hack: { role: 'Hacker', what: 'opens the safe faster', list: [['Pixel Pandi', 1, 5], ['Byte Bharathi', 2, 10], ['Doctor Wi-Fi', 3, 16]] },
    look: { role: 'Lookout', what: 'fewer police after the car swap', list: [['Binocular Babu', 1, 4], ['Owl-Eye Oviya', 2, 9], ['Radar Ravi', 3, 15]] },
    pack: { role: 'Packer', what: 'carries more loot', list: [['Butterfingers Balu', 1, 5], ['Quick Kavya', 2, 11], ['Big Bag Bhaskar', 3, 18]] },
  };
  function heistSave(){
    if (!game.save.heist || typeof game.save.heist !== 'object') game.save.heist = {};
    const H = game.save.heist; if (!H.crew || typeof H.crew !== 'object') H.crew = {};
    if (H.car && !game.save.owned.includes(H.car)) H.car = null;
    for (const k in CREW) if (!(H.crew[k] >= 0 && H.crew[k] < 3)) delete H.crew[k];
    H.runs = H.runs | 0; H.best = +H.best || 0; return H;
  }
  const heistOpen = () => leads().list.every(d => d.m >= 2);
  const crewSkill = k => { const i = heistSave().crew[k]; return i >= 0 ? CREW[k].list[i][1] : 1; };
  const crewCut = () => { const H = heistSave(); let c = 0; for (const k in CREW) if (H.crew[k] >= 0) c += CREW[k].list[H.crew[k]][2]; return c; };
  const heistTake = () => Math.round(HEIST.base * (0.8 + 0.25 * crewSkill('pack')) / 1000) * 1000;
  const heistShare = () => Math.round(heistTake() * (1 - crewCut() / 100) / 100) * 100;
  const heistReady = () => { const H = heistSave(); return !!(H.scouted && H.car && Object.keys(CREW).every(k => H.crew[k] >= 0)); };
  const grabTime = () => 13 - 2.5 * crewSkill('hack');
  // the shop: a gold sign and an alarm bell over the door; the Crew Hideout marker is the planning board and the safehouse
  const shopG = new THREE.Group(); scene.add(shopG); shopG.visible = false;
  const bellMat = new THREE.MeshBasicMaterial({ color: 0x401018 });
  { const sign = makeLabel('GOLD PALACE JEWELLERS', '#ffd166', 15); sign.position.set(HEIST.shop.x + 4, 7.5, HEIST.shop.z); shopG.add(sign);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), bellMat); bell.position.set(HEIST.shop.x + 4, 4.6, HEIST.shop.z); shopG.add(bell); }
  const hideB = makeBeacon(0xffd166, 'CREW HIDEOUT'); hideB.position.set(HEIST.hide.x, 0, HEIST.hide.z); hideB.visible = false;
  for (const L_ of LEADS){ L_.beacon = makeBeacon(L_.hex, L_.name.toUpperCase()); L_.beacon.position.set(L_.mark.x, 0, L_.mark.z); L_.beacon.visible = false; }
  const ALARM = { on: false, t: 0, k: 0 };
  const FH = { held: false };
  const fHeld = () => { if (FH.held || raw.KeyF || raw.KeyE) return true; const tb = document.querySelector('#touch [data-a=use]'); if (tb && tb.classList.contains('on')) return true;
    if (PAD.on && navigator.getGamepads){ const g = [...navigator.getGamepads()].find(q => q && q.connected); if (g && g.buttons[2] && g.buttons[2].pressed) return true; } return false; };
  function openBoard(){
    if (game.mission){ banner('', 'Finish the mission first'); return; }
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    if (!game.onFoot && game.player) game.player.vx = game.player.vz = 0;
    game.state = 'heist'; $('heistBoard').hidden = false; $('touch').hidden = true; setPrompt(''); renderBoard();
  }
  function closeBoard(){ $('heistBoard').hidden = true; resume(); }
  function renderBoard(){
    const H = heistSave(), other = LEADS[1 - leads().cur].name;
    const step = (n, title, done, body) => `<div class="hbStep${done ? ' done' : ''}"><h3>${done ? '✓' : n} · ${title}</h3>${body}</div>`;
    const cars = game.save.owned.map(id => CARS.find(c => c.id === id)).filter(Boolean);
    let html = step(1, 'Scout the shop', H.scouted, H.scouted ? '<p>Two doors, one old alarm, nobody inside at night.</p>' : '<p>Drive to the shop and stop near it for 5 seconds.</p><div><button class="btn primary" data-hb="scout">Go and scout it</button></div>');
    html += step(2, 'Getaway car', !!H.car, `<p>${other} waits in it at the swap point. Swap cars there and the police lose track of you.</p><div class="hbCars">${cars.map(c => `<button class="cpill" data-car="${c.id}" aria-pressed="${H.car === c.id}">${c.name}</button>`).join('')}</div>`);
    html += step(3, 'Pick your crew', Object.keys(CREW).every(k => H.crew[k] >= 0), Object.entries(CREW).map(([k, R]) => `<div class="rpLab">${R.role} · ${R.what}</div><div class="crewRow">${R.list.map(([nm, sk, cut], i) =>
    `<button class="crew" data-role="${k}" data-i="${i}" aria-pressed="${H.crew[k] === i}"><b>${nm}</b><span class="stars">${'★'.repeat(sk)}${'☆'.repeat(3 - sk)}</span><span>Takes ${cut}%</span></button>`).join('')}</div>`).join(''));
    $('hbSteps').innerHTML = html;
    $('hbSum').innerHTML = `Loot about <b>${fmtR(heistTake())}</b> · crew takes ${crewCut()}% · your share <b>${fmtR(heistShare())}</b>` + (H.runs ? `<br><small>Heists done: ${H.runs} · best ${fmtR(H.best)}</small>` : '');
    $('hbGo').disabled = !heistReady();
  }
  $('heistBoard').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const H = heistSave();
    if (b.id === 'hbClose') return closeBoard();
    if (b.id === 'hbGo') return startHeist();
    if (b.dataset.hb === 'scout') return startScout();
    if (b.dataset.car) H.car = b.dataset.car;
    if (b.dataset.role) H.crew[b.dataset.role] = +b.dataset.i;
    persist(); blip(880, .05, 'triangle'); renderBoard();
  });
  function startScout(){
    closeBoard();
    game.mission = { g: { name: 'Scout the shop', cd: 0 }, type: 'scout', t: 0, count: 0, limit: 150, reward: 1000, hold: 0, title: 'Heist · Scout the shop',
      upd: (m, dt, sp) => { const f = focus(), d = Math.hypot(f.x - HEIST.shop.x, f.z - HEIST.shop.z);
        if (d < 25 && sp < 3) m.hold += dt; else m.hold = Math.max(0, m.hold - dt * 2);
        if (m.hold >= 5) return true;
        return d < 25 ? (sp < 3 ? `Watching the shop… ${Math.ceil(5 - m.hold)} s` : 'Stop the car and watch') : `Drive to ${HEIST.name} · ${Math.round(d)} m`; } };
    setHeat(0); setObjective(HEIST.shop, 0xffd166); $('missionBox').hidden = false;
    banner('SCOUT THE SHOP', 'Drive there and stop nearby for 5 seconds', 'var(--gold)'); blip(660, .15, 'triangle');
  }
  function startHeist(){
    if (!heistReady()) return;
    const H = heistSave(), S = leads(), o = 1 - S.cur, me = LEADS[S.cur], them = LEADS[o];
    closeBoard();
    if (game.darkness < 0.5){ game.WX.clock = false; game.dayT = 0.94; game.skyTimer = 0; }   // it happens at night, when the shop is empty
    // the other lead waits in the getaway car at the swap point
    dropStand(o); const sp = lanePos(HEIST.swap, 7); S.list[o].pos = { x: sp.x, z: sp.z, h: sp.h, foot: false }; S.list[o].car = H.car; spawnStand(o); persist();
    game.mission = { g: { name: 'The Gold Palace Heist', cd: 0 }, type: 'heist', t: 0, count: 0, limit: 999, reward: 0, stage: 'drive', grab: 0, title: 'Heist · Gold Palace', upd: heistUpd };
    setHeat(0); objMarker.visible = false; $('missionBox').hidden = false; $('mTitle').textContent = game.mission.title; $('mObj').textContent = ''; $('mTime').textContent = '';
    if (!game.onFoot) game.player.vx = game.player.vz = 0;
    playCine([[me.name.toUpperCase(), 'Midnight. Gold Palace Jewellers is shut, and nobody is inside.', me.col, { shot: 'wide', at: HEIST.shop }],
      [them.name.toUpperCase(), 'I\'m waiting in the getaway car at the swap point.', them.col, { shot: 'orbit', at: sp }],
      [me.name.toUpperCase(), 'Grab the loot, swap cars, lose the police, then hide. Easy!', me.col, 'low']],
      () => { if (!game.mission || game.mission.type !== 'heist') return; game.mission.limit = 420; game.mission.t = 0; setObjective(HEIST.shop, 0xffd166); banner('THE HEIST', 'Drive to Gold Palace Jewellers', 'var(--gold)'); blip(660, .15, 'triangle'); });
  }
  function heistUpd(m, dt, speed){
    const f = focus(), S = leads(), o = 1 - S.cur, other = LEADS[o].name, dd = p => Math.round(Math.hypot(f.x - p.x, f.z - p.z));
    if (m.stage === 'drive'){
      const d = dd(HEIST.shop);
      if (d < 18 && speed < 4){ m.stage = 'grab'; ALARM.on = true; objMarker.visible = false; banner('HOLD ' + keyName('use'), 'Your crew fills the bags', 'var(--gold)'); dispatchMsg('Alarm at Gold Palace Jewellers!'); }
      return `Drive to ${HEIST.name} · ${d} m`;
    }
    if (m.stage === 'grab'){
      const d = dd(HEIST.shop);
      if (d < 22 && fHeld()) m.grab = Math.min(1, m.grab + dt / grabTime());
      $('grabBox').hidden = false; $('grabFill').style.width = (m.grab * 100).toFixed(1) + '%'; document.body.classList.add('grabbing');
      if (m.grab >= 1){
        m.stage = 'swap'; $('grabBox').hidden = true; document.body.classList.remove('grabbing'); setHeat(4); addStyle('LOOT GRABBED', 800);
        banner('LOOT GRABBED!', `Get to ${other} in the getaway car!`, 'var(--pink)'); blip(990, .2, 'triangle');
        const c = standPos(o); setObjective(c ? { x: c.x, z: c.z } : HEIST.swap, LEADS[o].hex);
      }
      return d < 22 ? `Hold ${keyName('use')} to grab the loot · ${Math.round(m.grab * 100)}%` : `Go back to the shop · ${d} m`;
    }
    if (m.stage === 'swap'){
      let c = standPos(o); if (!c){ spawnStand(o); c = standPos(o); }
      const d = dd(c);
      if (d < 10 && (game.onFoot || speed < 7) && !LS.sw){ m.stage = 'swapping'; switchLead(true, () => heistSwapped(m)); }
      return `Get to ${other} in the getaway car · ${d} m`;
    }
    if (m.stage === 'swapping') return 'Swapping cars…';
    if (m.stage === 'lose'){
      if (game.heat === 0){ m.stage = 'home'; banner('POLICE LOST', 'Now hide at the Crew Hideout', 'var(--cyan)'); }
      return `Lose the police (${game.heat}★), then hide at the Crew Hideout`;
    }
    if (m.stage === 'home'){
      if (game.heat > 0){ m.stage = 'lose'; banner('SPOTTED!', 'Lose the police again', 'var(--pink)'); return 'Lose the police!'; }
      const d = dd(HEIST.hide);
      if (d < 12 && speed < 5){ m.reward = heistShare(); return true; }
      return `Hide at the Crew Hideout · ${d} m`;
    }
    return '';
  }
  function heistSwapped(m){
    if (!game.mission || game.mission !== m) return;
    m.stage = 'lose'; const H = heistSave(), lk = CREW.look.list[H.crew.look] || CREW.look.list[0], stars = Math.max(1, 4 - lk[1]);
    setHeat(stars);
    // the lookout sends some of the police the wrong way
    const f = focus(); for (const p of game.police.slice()) if (game.police.length > 1 + stars && Math.hypot(p.x - f.x, p.z - f.z) > 50) removePolice(p);
    dispatchMsg('Suspect switched cars! Check every car!');
    setTimeout(() => banner('CARS SWAPPED', `${lk[0]} sent the police the wrong way · ${stars}★`, 'var(--cyan)'), 400);
    setObjective(HEIST.hide, 0xffd166);
  }
  function heistEnd(m, ok){
    ALARM.on = false; bellMat.color.setHex(0x401018); $('grabBox').hidden = true; document.body.classList.remove('grabbing');
    if (!ok){ gameEvent('heist', { ok: false }); return; }
    const H = heistSave(), pay = m.reward; H.runs++; H.best = Math.max(H.best, pay); H.scouted = false; persist();
    ST.heists++; addXP(2000, 'Heist'); gameEvent('heist', { ok: true, payout: pay });
    const S = leads(), me = LEADS[S.cur], them = LEADS[1 - S.cur];
    setTimeout(() => { if (game.state !== 'play' || game.mission || cine.active) return;
      playCine([[me.name.toUpperCase(), 'We did it! Not a single scratch on anyone.', me.col, 'orbit'],
        [them.name.toUpperCase(), `Our share is ${fmtR(pay)}. The crew is happy too!`, them.col, 'close'],
        [me.name.toUpperCase(), 'Lie low for a bit. Scout it again when you want another go.', me.col, 'wide']], () => {}); }, 1700);
  }
  function scoutPassed(){
    const H = heistSave(); H.scouted = true; persist();
    setTimeout(() => { if (game.state !== 'play' || game.mission || cine.active) return;
      const me = LEADS[leads().cur];
      playCine([[me.name.toUpperCase(), 'Two doors, one creaky alarm, and nobody inside at night. Perfect.', me.col, { shot: 'wide', at: HEIST.shop }],
        [me.name.toUpperCase(), 'Back to the planning board!', me.col, 'close']], () => { if (game.state === 'play' && !game.mission) openBoard(); }); }, 1500);
  }

  // ---- hooking it all into the game ----
  MARK_FINDERS.push((speed, f) => {
    const near = o => Math.hypot(f.x - o.x, f.z - o.z) < 11, S = leads(), i = S.cur, d = S.list[i];
    if (d.m < 2 && near(LEADS[i].mark)) return { label: `${LEADS[i].name}'s mission: ${LM[i][d.m].title}`, go: () => { game.player.vx = game.player.vz = 0; startLeadMission(i); } };
    if (heistOpen() && near(HEIST.hide)) return game.heat > 0 ? { label: 'Lose the police first', go: () => banner('', 'Lose the police first', 'var(--pink)') } : { label: 'Open the heist planning board', go: openBoard };
    for (const p of PROPS) if (near(p)) return propMark(p);
    return null;
  });
  onHook('event', (type, d) => {
    if (type !== 'mission' || !game.mission) return;
    const m = game.mission;
    if (m.type !== 'lead' && m.type !== 'heist' && m.type !== 'scout') return;
    if (cine.active) endCine();
    if (m.cars){ for (const c of m.cars) disposeCar(c); m.cars.length = 0; }
    if (m.type === 'heist') heistEnd(m, d.ok);
    if (m.type === 'lead' && d.ok) leadPassed(m);
    if (m.type === 'scout' && d.ok) scoutPassed();
  });
  onHook('start', m => {
    LS.sw = null; if (game.camShot && !game.camShot.cine) game.camShot = null; document.body.classList.remove('leadSwap');
    dropStand(0); dropStand(1); ALARM.on = false; $('grabBox').hidden = true; document.body.classList.remove('grabbing'); PROPS.forEach(propBeacon);
    if (game.mode === 'free'){
      spawnStand(1 - leads().cur);
      if (m === 'free' && propSave().owned.house){ const p = lanePos(PROP_BY.house); placePlayer(p.x, p.z, p.h); }
    }
    cVis();
  });
  let cPrevDay = null, cSnapT = 0;
  function cVis(){
    const free = game.mode === 'free', S = leads(), idle = free && !game.mission && game.state === 'play';
    for (let i = 0; i < 2; i++) LEADS[i].beacon.visible = idle && S.cur === i && S.list[i].m < 2;
    hideB.visible = free && ((idle && heistOpen()) || !!(game.mission && game.mission.type === 'heist' && (game.mission.stage === 'lose' || game.mission.stage === 'home')));
    for (const p of PROPS) p.beacon.visible = idle;
    shopG.visible = free;
    for (const s of LS.stand) if (s && s.mesh) s.mesh.visible = free;
    const tag = free ? `◆ ${LEADS[S.cur].name}` + (isTouch ? '' : ' · Z switch') : '', el = $('leadTag');
    if (el.textContent !== tag){ el.textContent = tag; el.style.color = LEADS[S.cur].col; el.hidden = !tag; }
    $('swapBtn').hidden = !free;
  }
  onHook('play', (dt, speed) => {
    if (LS.sw){ for (const k in keys) keys[k] = false; if (!game.onFoot && game.player){ game.player.vx *= 0.8; game.player.vz *= 0.8; } }
    cVis();
    if (game.mode !== 'free') return;
    const S = leads();
    // a loaded save can swap who you are: keep the waiting lead's stand-in right
    if ((LS.stand[S.cur] || LS.of && LS.of !== S && !game.mission) && !LS.sw){ const o = 1 - S.cur, fresh = LS.of !== S && !game.mission; dropStand(S.cur); if (fresh) dropStand(o); if (!LS.stand[o]) spawnStand(o); }
    for (const L_ of LEADS) if (L_.beacon.visible) L_.beacon.userData.ring.rotation.z += dt;
    for (const p of PROPS) if (p.beacon.visible) p.beacon.userData.ring.rotation.z += dt;
    if (hideB.visible) hideB.userData.ring.rotation.z += dt;
    // remember where the waiting lead's car is (it can get pushed about)
    if ((cSnapT -= dt) <= 0){ cSnapT = 3; const o = 1 - S.cur, s = LS.stand[o]; if (s && s.car && parked.includes(s.car)) S.list[o].pos = { x: s.car.x, z: s.car.z, h: s.car.h, foot: false }; }
    // business days
    const P = propSave();
    if (PROPS.some(p => p.kind === 'biz' && P.owned[p.id])){
      P.acc += dt;
      if ((cPrevDay !== null && cPrevDay < 0.25 && game.dayT >= 0.25 && game.dayT - cPrevDay < 0.3) || P.acc > 480) payDay();
    }
    cPrevDay = game.dayT;
    // the alarm bell rings while the loot is grabbed and until you are well away
    if (ALARM.on){
      if (!game.mission || game.mission.type !== 'heist' || Math.hypot(focus().x - HEIST.shop.x, focus().z - HEIST.shop.z) > 160){ ALARM.on = false; bellMat.color.setHex(0x401018); }
      else if ((ALARM.t -= dt) <= 0){ ALARM.t = 0.3; ALARM.k ^= 1; bellMat.color.setHex(ALARM.k ? 0xff2040 : 0x401018); if (!game.muted) blip(ALARM.k ? 980 : 760, .13, 'square'); }
    }
  });
  // Z: switch leads. F near the other lead's car only says whose it is; while grabbing the loot F belongs to the heist.
  addEventListener('keydown', e => {
    if (e.target && (e.target.id === 'adminIn' || e.target.id === 'nameIn') || game.rebinding) return;
    const code = keyCode(e.code);
    if (game.state === 'heist'){ if (code === 'Escape' && !e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); closeBoard(); } return; }
    if (game.state !== 'play') return;
    if (code === 'KeyZ' && !e.repeat){ switchLead(); return; }
    if (code === 'KeyF' || code === 'KeyE'){
      if (game.mission && game.mission.type === 'heist' && game.mission.stage === 'grab'){ e.preventDefault(); e.stopImmediatePropagation(); FH.held = true; return; }
      if (game.onFoot && !e.repeat){ const n = findEnterable(); if (n && n[1] === 'parked' && n[0].lead !== undefined && n[0].lead !== leads().cur){ e.stopImmediatePropagation(); banner('', `That's ${LEADS[n[0].lead].name}'s ride · press Z to switch`, LEADS[n[0].lead].col); } }
    }
  }, true);
  addEventListener('keyup', e => { const code = keyCode(e.code); if (code === 'KeyF' || code === 'KeyE') FH.held = false; });
  addEventListener('blur', () => { FH.held = false; });
  { const b = document.createElement('button'); b.id = 'swapBtn'; b.className = 'ground-only'; b.textContent = 'SWAP'; b.hidden = true; $('tbar').appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); switchLead(); }); }
  { const t = document.createElement('div'); t.id = 'leadTag'; t.hidden = true; $('modeLabel').after(t); }
  // minimap: your property, the lead markers, where the other lead is waiting, the heist spots
  function cMapDots(...a){ return api.cMapDots.apply(this, a); }   // wrappable: wrap('cMapDots', next => …)
  function cMapDotsBase(dot){
    const S = leads(), P = propSave();
    for (const p of PROPS) dot(p.x, p.z, P.owned[p.id] ? 9 : 5, P.owned[p.id] ? p.css : 'rgba(255,243,248,.45)');
    if (!game.mission){ const i = S.cur; if (S.list[i].m < 2) dot(LEADS[i].mark.x, LEADS[i].mark.z, 9, LEADS[i].col); if (heistOpen()) dot(HEIST.hide.x, HEIST.hide.z, 10, '#ffd166'); }
    const o = 1 - S.cur, q = standPos(o); if (q) dot(q.x, q.z, 8, LEADS[o].col);
    if (game.mission && game.mission.type === 'heist'){ dot(HEIST.shop.x, HEIST.shop.z, 8, '#ffd166'); dot(HEIST.hide.x, HEIST.hide.z, 9, '#ffd166'); }
  }
  // the Property panel in the menu
  $('slots').before($('propSec'));
  function renderProps(){
    const P = propSave(), S = leads(), H = heistSave();
    const leadsTxt = LEADS.map((L_, i) => `<div class="prow"><b style="color:${L_.col}">${L_.name}</b><span>Missions ${S.list[i].m} / 2${i === S.cur ? ' · playing now' : ''}</span></div>`).join('');
    const heistTxt = `<div class="prow"><b style="color:var(--gold)">Heist</b><span>${heistOpen() ? `Plan it at the Crew Hideout${H.runs ? ` · done ${H.runs}× · best ${fmtR(H.best)}` : ''}` : 'Finish all four of Nila\'s and Vikram\'s missions to unlock it'}</span>${heistOpen() && game.mode === 'free' ? '<button class="btn" data-wp="hide">Show on map</button>' : ''}</div>`;
    const rows = PROPS.map(p => { const own = P.owned[p.id], s = P.stash[p.id] || 0;
      const info = own ? (p.kind === 'biz' ? `Yours · earns ${fmtR(p.pay)} a day · ${fmtR(s)} waiting` : 'Yours · ' + p.desc) : `${p.desc}${p.kind === 'biz' ? ` Earns ${fmtR(p.pay)} a day.` : ''} For sale: ${fmtR(p.price)}`;
      return `<div class="prow${own ? ' own' : ''}"><b style="color:${own ? p.css : 'var(--ink)'}">${p.name}</b><span>${info}</span>${game.mode === 'free' ? `<button class="btn" data-wp="${p.id}">Show on map</button>` : ''}</div>`; }).join('');
    $('propList').innerHTML = leadsTxt + heistTxt + '<div class="slotsHead" style="margin-top:6px">Property<small>Stop at a marker and press F to buy. Shops fill their till every day: go and collect it.</small></div>' + rows;
  }
  $('propBtn').onclick = () => { for (const s of ['slots', 'dailySec', 'statsSec', 'ctrlSec']) $(s).hidden = true; const el = $('propSec'); el.hidden = !el.hidden; if (!el.hidden) renderProps(); };
  for (const id of ['dailyBtn', 'statsBtn', 'ctrlBtn', 'slotsBtn']) $(id).addEventListener('click', () => { $('propSec').hidden = true; });
  $('propList').addEventListener('click', e => {
    const b = e.target.closest('button[data-wp]'); if (!b) return;
    const p = b.dataset.wp === 'hide' ? Object.assign({ name: 'Crew Hideout' }, HEIST.hide) : PROP_BY[b.dataset.wp]; if (!p) return;
    setWaypoint({ rx: p.x, rz0: p.z - 60, name: p.name }); resume(); banner('WAYPOINT SET', p.name, 'var(--cyan)');
  });
  // the character screen styles whoever you are playing
  $('mChar').addEventListener('click', () => { const h = $('charEd').querySelector('.hint'); if (h) h.textContent = `Styling ${LEADS[leads().cur].name}. Press Z in Free Roam to switch to ${LEADS[1 - leads().cur].name}.`; });
  // a few camera shots for the story's opening scenes
  { const shot = (ch, i, s) => { const L_ = STORY[ch] && STORY[ch].intro[i]; if (L_ && !L_[3]){ while (L_.length < 3) L_.push(undefined); L_[3] = s; } };
    shot(0, 0, 'wide'); shot(0, 1, 'orbit'); shot(0, 2, 'low'); shot(1, 0, 'orbit'); shot(1, 1, 'close'); shot(2, 1, 'low'); shot(2, 2, 'close');
    shot(3, 0, 'wide'); shot(4, 0, 'orbit'); shot(4, 1, 'low'); shot(5, 0, 'wide'); shot(5, 1, 'close'); shot(7, 0, 'top'); shot(7, 2, 'low'); }
}
