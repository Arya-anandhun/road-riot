// @ts-nocheck — converted from src/legacy/650-AM-career-mission-board.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, COLLIDE_FNS, MAP_DRAWERS, MARK_FINDERS, ST, clamp, fmtR, game, gameEvent, keys, onHook, raw, wrap } from '@core';

/** boots exactly where src/legacy/650-AM-career-mission-board.js used to run (src/modules/index.ts) */
export const slot = '650-AM-career-mission-board';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AMX: any;   // read by the smoke test (__ev)
  }
}

export function init(): void {
  const { HDR, scene, ROADS, raisedAt, groundAt, makeBeacon, freeObj, CARS, SEDAN, makePerson, animPerson, SURF,
    surfaceAt, collideBox, persist, focus, endMission, cine, playCine, spawnRunner, isTouch, blip, banner, addCash,
    setHeat, inBuilding, placePlayer, startMode, openMenu, resume, onLand, setWaypoint, repairCar, keyName, TUT,
    playerLevel, addXP, phEsc, PROPS, propSave, PHO, jbSave, jbDone, jbPick, jbR50, jbStars, jbNight, JT_KEYS,
    jbDest, jobsAll, jobById, jbD, jbAt, jbGo, jbTimeStars, jbSay, jbStart, jbUpd, mfxSetFuel, cySave, ahRaceOn } = LG;
  provide({ get AMX(){ return AMX; } });
  // ---
  /*@@JS_AM@@*/
  /* ===== group AM: Career story mode and a Mission board =====
     Career: six ranks (Delivery Rider → Taxi Driver → Street Racer → Crew Leader → Garage Owner → Chennai Legend). Each rank has
     3 to 5 milestones read from the stats other groups already keep (deliveries, races, crew bosses, property, lorry jobs, money
     earned), a garage you can drive to that grows with you (a rented shed first, Legend HQ last), and unlocks (new job types,
     twists, a car, crew who block the police, a mechanic who fixes your car for free). A small goal card sits top-left; Career in
     the menu (or a tap on the card, or F at your garage) opens the Career page and the Mission board.
     Mission board: six offers made from group K's 400 jobs, each with twists (rush, fragile cargo, no-damage bonus, hot cargo with
     police halfway, night shift, monsoon, a VIP who judges your driving, an extra stop, a rival courier, safe or risky route),
     harder as you rank up, never the same type twice in a row, rated 1 to 3 stars, replayable from the list of recent ones.
     Existing saves are placed at a fair rank from their stats; new players get a short intro from Velu Anna. */
  var AMX = null;
  {
  const AM = AMX = { t: 0, cardT: 0, visT: 0, chipT: 0, open: false, from: null, tab: 'career', pend: null, risk: {}, g: null, gi: -1, ready: false, crewT: 0, crewDone: false, noEarn: false, cineQ: null, ms: 0 };
  const MENTOR = 'VELU ANNA', MC = '#ffd166';
  const DEL_T = ['deliver', 'fragile', 'multi', 'urgent'], GOAL_T = ['deliver', 'fragile', 'urgent'];
  const tc = c => '#' + new THREE.Color(c).getHexString();

  // ---------- ranks: what you need, what you get ----------
  const RANKS = [
    { name: 'Delivery Rider', ic: '🛵', col: '#ffb08a', desc: 'An old hatch, a tiny rented shed and big dreams.',
      g: { name: 'Rented Shed', sign: 'RENTED SHED', x: -120, z: 280, w: 8, d: 7, kind: 0 },
      types: ['deliver', 'fragile', 'multi', 'urgent'], mods: ['clean', 'night', 'rain', 'extra'], nm: [1, 1], d: [1, 1], pay: 1,
      have: ['Delivery jobs on the Mission board', 'Your rented shed (with a leaky roof)'],
      next: [['del', 'Finish 3 deliveries', 3], ['con', 'Finish 2 Mission board jobs', 2], ['earn', 'Earn {v}', 20000], ['lv', 'Reach level 2', 2]] },
    { name: 'Taxi Driver', ic: '🚕', col: '#ffe14a', desc: 'Passengers, tips and a garage by the taxi stand.',
      g: { name: 'Taxi Stand Garage', sign: 'TAXI STAND GARAGE', x: 280, z: -120, w: 13, d: 10, kind: 1 },
      types: ['deliver', 'fragile', 'multi', 'urgent', 'taxi', 'tow', 'collect', 'runaway'], mods: ['clean', 'night', 'rain', 'extra', 'rush', 'vip', 'fragile'], nm: [1, 2], d: [1, 2], pay: 1.2, route: true,
      reward: { car: 'auto', cash: 15000, xp: 800 }, big: 'taxi',
      have: ['Taxi, tow, collect and runaway-car jobs', 'VIP passengers, rush jobs and fragile cargo', 'Pick a safe or a risky route', 'A Chennai Auto of your own'],
      next: [['ride', 'Give 3 taxi rides', 3], ['con', 'Finish 6 Mission board jobs', 6], ['earn', 'Earn {v}', 75000], ['win', 'Win a race', 1]] },
    { name: 'Street Racer', ic: '🏁', col: '#5ef2ff', desc: 'Fast cars, night races and a neon lockup by the lake.',
      g: { name: 'Neon Lockup', sign: 'NEON LOCKUP', x: -772, z: 95, w: 16, d: 11, kind: 2 },
      types: ['deliver', 'fragile', 'multi', 'urgent', 'taxi', 'tow', 'collect', 'runaway', 'rival', 'trial', 'stunt', 'smash'], mods: ['clean', 'night', 'rain', 'extra', 'rush', 'vip', 'fragile', 'rival'], nm: [2, 2], d: [2, 3], pay: 1.45, route: true,
      reward: { car: 'sunset', cash: 40000, xp: 1500 }, big: 'race',
      have: ['Race, time trial, stunt and smash jobs', 'Rival couriers to beat to the drop', 'The Sunset 84'],
      next: [['win', 'Win 4 races (street, drag, rally or meet)', 4], ['crew', 'Beat 2 street crew racers', 2], ['s3', 'Get 3 stars on 3 board jobs', 3], ['earn', 'Earn {v}', 200000]] },
    { name: 'Crew Leader', ic: '👊', col: '#ff4fa3', desc: 'Your own crew, a den in the IT park, and the police on your tail.',
      g: { name: 'Crew Den', sign: 'CREW DEN', x: -766, z: -526, w: 19, d: 13, kind: 3 },
      types: null, mods: ['clean', 'night', 'rain', 'extra', 'rush', 'vip', 'fragile', 'rival', 'chase'], nm: [2, 3], d: [3, 4], pay: 1.7, route: true,
      reward: { car: 'rally', cash: 100000, xp: 2500 }, big: 'heist',
      have: ['Every job type, police-chase jobs too', 'Your crew blocks a police car in long chases', 'The Monsoon Rally'],
      next: [['boss', 'Beat a crew boss', 1], ['prop', 'Buy a property', 1], ['lorry', 'Finish 2 lorry jobs', 2], ['con', 'Finish 15 Mission board jobs', 15], ['earn', 'Earn {v}', 500000]] },
    { name: 'Garage Owner', ic: '🔧', col: '#9dff3a', desc: 'Riot Motors: a big workshop, a mechanic and the best jobs in town.',
      g: { name: 'Riot Motors', sign: 'RIOT MOTORS', x: 440, z: 120, w: 26, d: 17, kind: 4 },
      types: null, mods: ['clean', 'night', 'rain', 'extra', 'rush', 'vip', 'fragile', 'rival', 'chase'], nm: [3, 3], d: [4, 5], pay: 2,  route: true,
      reward: { car: 'blaze', cash: 250000, xp: 4000 }, big: 'convoy',
      have: ['Mechanic Mani: free repairs and a full tank at your garage', 'The hardest jobs pay double', 'The Blaze 90'],
      next: [['boss', 'Beat 4 crew bosses', 4], ['prop', 'Own 2 properties', 2], ['jobs', 'Pass 60 missions and jobs', 60], ['s3', 'Get 3 stars on 10 board jobs', 10], ['earn', 'Earn {v}', 1500000]] },
    { name: 'Chennai Legend', ic: '👑', col: '#ffd166', desc: 'Everybody in Chennai knows your name. Legend HQ is yours.',
      g: { name: 'Legend HQ', sign: 'LEGEND HQ', x: 200, z: 280, w: 30, d: 19, kind: 5 },
      types: null, mods: ['clean', 'night', 'rain', 'extra', 'rush', 'vip', 'fragile', 'rival', 'chase'], nm: [3, 3], d: [4, 5], pay: 2.4, route: true,
      reward: { car: 'nebula', cash: 750000, xp: 8000 }, big: 'finale',
      have: ['Legend HQ in the middle of the city', 'Top pay on every board job', 'The Nebula V12'], next: [] },
  ];
  const MODS = {
    rush: { ic: '⏱️', name: 'Rush', tip: 'Less time on the clock', pay: 1.3, ok: J => J.tk !== 'escape' && J.tk !== 'photo' },
    fragile: { ic: '🥚', name: 'Fragile', tip: 'Breaks after a few bumps', pay: 1.35, ok: J => ['deliver', 'multi', 'urgent', 'taxi', 'tow', 'trial', 'escort', 'collect'].includes(J.tk) },
    clean: { ic: '✨', name: 'No-damage bonus', tip: '+50% pay if you never bump', pay: 1, ok: J => !['smash', 'thief', 'stunt', 'escape', 'runaway'].includes(J.tk) },
    chase: { ic: '🚨', name: 'Hot cargo', tip: 'Police chase you halfway', pay: 1.4, ok: J => !['escape', 'thief', 'runaway', 'escort', 'rival', 'smash'].includes(J.tk) },
    night: { ic: '🌙', name: 'Night shift', tip: 'Starts at night', pay: 1.2, ok: () => true },
    rain: { ic: '🌧️', name: 'Monsoon', tip: 'Heavy rain, slippery roads', pay: 1.2, ok: () => true },
    vip: { ic: '🎩', name: 'VIP', tip: 'A VIP rides along and judges your driving', pay: 1.3, ok: J => ['deliver', 'urgent', 'multi', 'taxi'].includes(J.tk) },
    extra: { ic: '📍', name: 'Extra stop', tip: 'Pick up the cargo first', pay: 1.25, ok: J => GOAL_T.includes(J.tk) },
    rival: { ic: '🏎️', name: 'Rival courier', tip: 'Beat a rival to the drop for +40%', pay: 1.15, ok: J => GOAL_T.includes(J.tk) && J.area && J.area.city },
  };
  const VIPS = ['Film Star Nilavu', 'Cricket Captain Raju', 'Judge Gopalan', 'Mayor\'s Nephew Kishore', 'Singer Thenmozhi', 'Chef Bala', 'Grandmaster Vishal', 'TV Host Priya'];
  const VIP_BUMP = ['Ow! I just had my hair done!', 'Careful! I am VERY important!', 'Is this a car or a washing machine?', 'My coffee! All over my shoes!', 'I will tell everyone about that bump.'];
  const VIP_FAST = ['Too fast! My heart!', 'Slow down, I want to arrive in one piece!', 'Are we flying? I did not buy a plane ticket!'];
  const VIP_AIR = ['WE WERE IN THE AIR!', 'My stomach is still up there!'];
  const VIP_HAPPY = ['Ah, smooth like filter coffee.', 'Now THIS is a driver.', 'I could sleep in this car. Lovely.', 'Five stars so far!', 'I will tell my friends about you!'];
  const OOPS = ['Careful! It wobbled!', 'Eek! Gently!', 'That was a big bump!'];
  const amS = () => { const s = game.save.am || (game.save.am = { v: 1 }); if (!s.ct || typeof s.ct !== 'object') s.ct = {}; if (!s.cs || typeof s.cs !== 'object') s.cs = {}; if (!Array.isArray(s.hist)) s.hist = []; if (!Array.isArray(s.board)) s.board = [];
    s.rank = clamp(s.rank | 0, 0, RANKS.length - 1); s.earned = +s.earned || 0; s.done = s.done | 0; s.s3 = s.s3 | 0; return s; };

  // ---------- reading progress from the rest of the game ----------
  const amBoss = () => { try { const c = cySave(); return Object.keys(c.boss || {}).filter(k => c.boss[k]).length + (c.fin ? 1 : 0); } catch (e){ return 0; } };
  const amProps = () => { try { const P = propSave().owned; return Object.keys(P).filter(k => P[k]).length; } catch (e){ return 0; } };
  function amVal(k){ const s = amS();
    switch (k){
      case 'del': return (s.ct.del || 0) + ST.aeDeliveries;
      case 'ride': return s.ct.ride || 0;
      case 'con': return s.done; case 'earn': return s.earned; case 'lv': return playerLevel();
      case 'win': return ST.wins + ST.dragWins + ST.rallyWins + ST.srMeetWins;
      case 'crew': return ST.crewWins; case 's3': return s.s3; case 'boss': return amBoss(); case 'prop': return amProps();
      case 'lorry': return ST.aeDeliveries; case 'jobs': return ST.missions;
    } return 0; }
  const amMsText = M => M[1].replace('{v}', fmtR(M[2]));
  const amMsShow = (M, v) => M[0] === 'earn' ? `${fmtR(Math.min(v, M[2]))} / ${fmtR(M[2])}` : `${Math.min(v, M[2])} / ${M[2]}`;
  function amProgress(){ const s = amS(), R = RANKS[s.rank]; let sum = 0, met = 0, nx = null, nf = -1;
    for (const M of R.next){ const v = amVal(M[0]), f = clamp(v / M[2], 0, 1); sum += f; if (f >= 1) met++; else if (f > nf){ nf = f; nx = [M, v]; } }
    return { R, s, frac: R.next.length ? sum / R.next.length : 1, met, all: R.next.length > 0 && met === R.next.length, nx }; }

  // money you earn (not the rewards a rank-up gives) counts for the "Earn" milestones
  wrap('addCash', _ac => function(n){ if (n > 0 && !game.infMoney && game.bootDone && !AM.noEarn && game.save){ amS().earned += n; } return _ac(n); });

  // ---------- placing a save: new players start at the bottom, old ones where their record puts them ----------
  function amPlace(){
    const s = amS(); if (s.placed) return; s.placed = 1;
    const exp = ST.xp > 0 || ST.missions > 0 || game.save.owned.length > 1 || (game.save.story || 0) > 0 || ST.races > 0 || jbDone().n > 0;
    if (!exp){ s.rank = 0; s.newbie = 1; persist(); return; }
    const S = jbSave().s; let del = 0, ride = 0;
    for (const k in S) if (S[k] > 0){ const J = jobById(+k); if (!J) continue; if (DEL_T.includes(J.tk)) del++; else if (J.tk === 'taxi') ride++; }
    const other = Math.max(0, ST.missions - ST.jobRuns - (game.save.story || 0)); del += Math.ceil(other / 2); ride += Math.floor(other / 2);
    s.ct.del = Math.max(s.ct.del || 0, del); s.ct.ride = Math.max(s.ct.ride || 0, ride);
    let worth = game.infMoney ? 0 : game.cash; for (const id of game.save.owned){ const c = CARS.find(q => q.id === id); if (c && c.price) worth += c.price; }
    try { const P = propSave().owned; for (const p of PROPS) if (P[p.id]) worth += p.price; } catch (e){}
    s.earned = Math.max(s.earned, Math.round(worth));
    let r = 0; while (r < RANKS.length - 1){ const ms = RANKS[r].next, met = ms.filter(M => amVal(M[0]) >= M[2]).length; if (met >= ms.length - 1) r++; else break; }   // one milestone may be missing per rank
    s.rank = r; s.welcome = 1; s.board = []; persist();
  }

  // ---------- the garage: one building per rank, built from a few welded meshes ----------
  const amRoad = (x, z) => (Math.abs(x) < 500 && Math.abs(z) < 500) ? ROADS.some(r => Math.abs(x - r) < 10 || Math.abs(z - r) < 10) : surfaceAt(x, z) === SURF.road;
  function amSpotOk(x, z, w, d){
    const R = Math.max(w, d) / 2 + 2, g0 = groundAt(x, z) || 0;
    for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.25){ const px = x + a * R, pz = z + b * R;
      if (!onLand(px, pz) || inBuilding(px, pz, 1) || inBuilding(px, pz, 6) || raisedAt(px, pz) || amRoad(px, pz) || Math.abs((groundAt(px, pz) || 0) - g0) > 0.6) return false; }
    for (const s of game.statics) if (Math.abs(s.x - x) < R + s.r && Math.abs(s.z - z) < R + s.r) return false;
    return true;
  }
  // where the garage door faces: the nearest road (snapped to the four directions so the walls stay square)
  function amDoor(x, z, w, d){ let best = 0, bl = 1e9;
    for (let q = 0; q < 4; q++){ const th = q * Math.PI / 2; for (let L = Math.max(w, d) / 2 + 3; L < 40; L += 2){ if (amRoad(x + Math.sin(th) * L, z + Math.cos(th) * L)){ if (L < bl){ bl = L; best = th; } break; } } }
    return best; }
  function amPlaceG(G){
    if (G.ok) return G; let x = G.x, z = G.z;
    if (!amSpotOk(x, z, G.w, G.d)){ let found = null;
      for (let r = 6; r < 180 && !found; r += 6){ const n = Math.round(r / 5); for (let k = 0; k < n; k++){ const t = k / n * 6.2832, px = G.x + Math.cos(t) * r, pz = G.z + Math.sin(t) * r; if (amSpotOk(px, pz, G.w, G.d)){ found = [px, pz]; break; } } }
      if (found){ x = Math.round(found[0]); z = Math.round(found[1]); } }
    G.x = x; G.z = z; G.h = amDoor(x, z, G.w, G.d); G.y = groundAt(x, z) || 0; G.ok = true;
    G.door = { x: x + Math.sin(G.h) * (G.d / 2 + 6), z: z + Math.cos(G.h) * (G.d / 2 + 6) };
    return G;
  }
  function amMesh(list, basic){
    let n = 0; for (const [g] of list) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), col = new THREE.Color(); let o = 0;
    for (const [g, c, k] of list){ const m = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); col.setHex(c); if (k) col.multiplyScalar(k);
      for (let i = 0; i < m; i++){ C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b; } o += m; g.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return new THREE.Mesh(G, basic ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
  function amSign(text, w, bg, fg){
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 192); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
    let fs = 150; g.font = `700 ${fs}px Teko, "Arial Narrow", sans-serif`; while (g.measureText(text).width > 940 && fs > 50){ fs -= 6; g.font = `700 ${fs}px Teko, "Arial Narrow", sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, 512, 104);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshBasicMaterial({ map: t, fog: true, color: 0x9a9a9a }));   // a bit dim so night bloom doesn't blow it out
  }
  // the look of each garage: walls with a door gap at the front (+z), a roof, and some trim
  const GLOOK = [
    { h: 3.2, wall: 0x7d8a96, trim: 0x9a5a36, roof: 0xa0623a, door: 3.6, bg: '#f3e6c8', fg: '#7a3a1a' },
    { h: 4.4, wall: 0xf2e4c4, trim: 0x1a1a22, roof: 0x5a5a66, door: 5, bg: '#ffe14a', fg: '#1a1a22' },
    { h: 5, wall: 0x2b2440, trim: 0xff4fa3, roof: 0x1a1628, door: 5, doors: 2, bg: '#1a1628', fg: '#ff4fa3', neon: [0xff4fa3, 0x5ef2ff] },
    { h: 6, wall: 0x3a3550, trim: 0x5ef2ff, roof: 0x221d33, door: 6, doors: 2, bg: '#221d33', fg: '#5ef2ff', neon: [0x5ef2ff, 0xff4fa3] },
    { h: 7.5, wall: 0xdfe3ea, trim: 0x2a6aff, roof: 0x8a8f9c, door: 6.5, doors: 3, bg: '#2a6aff', fg: '#ffffff', neon: [0x9dff3a] },
    { h: 8, wall: 0xf4f0ff, trim: 0xffd166, roof: 0xd8d0e8, door: 7, doors: 3, bg: '#1a0f2e', fg: '#ffd166', neon: [0xffd166, 0xff4fa3], tower: true },
  ];
  function amBuild(G){
    const L = [], E = [], lk = GLOOK[G.kind], w = G.w, d = G.d, H = lk.h, th = 0.35;
    const box = (A, bw, bh, bd, x, y, z, c, k, rx) => { const g = new THREE.BoxGeometry(bw, bh, bd).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(x, y, z); A.push([g, c, k]); };
    box(L, w, 0.12, d, 0, 0.06, 0, 0x4a4652);                                     // floor
    box(L, th, H, d, -w / 2 + th / 2, H / 2, 0, lk.wall); box(L, th, H, d, w / 2 - th / 2, H / 2, 0, lk.wall); box(L, w, H, th, 0, H / 2, -d / 2 + th / 2, lk.wall);
    // the front wall with 1 to 3 door gaps
    const nd = lk.doors || 1, dw = lk.door, gap = (w - nd * dw) / (nd + 1);
    let x0 = -w / 2; for (let i = 0; i <= nd; i++){ box(L, gap, H, th, x0 + gap / 2, H / 2, d / 2 - th / 2, lk.wall); x0 += gap + dw; }
    const hd = Math.min(H - 0.8, 3.4 + G.kind * 0.4); box(L, w, H - hd, th, 0, hd + (H - hd) / 2, d / 2 - th / 2, lk.wall);
    for (let i = 0; i < nd; i++){ const cx = -w / 2 + gap * (i + 1) + dw * i + dw / 2; box(L, dw, 0.6, 0.25, cx, hd - 0.3, d / 2 - 0.2, 0x6a6e78); }   // rolled-up shutters
    box(L, w + 0.2, 0.3, 0.3, 0, H - 0.15, d / 2 + 0.05, lk.trim);                                       // trim band
    if (G.kind === 0){ box(L, w + 0.8, 0.14, d + 1.2, 0, H + 0.25, 0.3, lk.roof, 0, -0.09); box(L, 1.6, 1.2, 0.05, -w / 2 + 1.4, 1.6, d / 2 + 0.02, lk.trim); box(L, 0.4, 0.9, 0.4, w / 2 - 1, 0.45, -d / 2 + 1, 0x3a7ad8); }   // tin roof, a rust patch, a blue water drum
    else box(L, w + 0.6, 0.3, d + 0.6, 0, H + 0.15, 0, lk.roof);
    if (G.kind === 1){ for (let i = 0; i < 10; i++) box(L, w / 10, 0.4, 0.06, -w / 2 + w / 20 + i * w / 10, H - 0.6, d / 2 + 0.03, i % 2 ? 0x1a1a22 : 0xffd100); box(E, 1.6, 0.6, 0.6, 0, H + 0.6, d / 2 - 1, 0xffd100, HDR * 0.6); }
    if (G.kind === 3){ for (let i = 0; i < 5; i++) box(L, 1.4, 2.2, 0.06, -w / 2 + 2 + i * 1.9, 1.6 + (i % 2) * 0.6, -d / 2 + th + 0.04, [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xc04cff][i]);
      box(L, 0.15, 9, 0.15, w / 2 - 1, H + 4.5, d / 2 - 1, 0xcfcfd8); box(L, 2.6, 1.6, 0.05, w / 2 - 2.35, H + 8, d / 2 - 1, 0xff4fa3); }
    if (G.kind === 4){ box(L, 6, 3, 4, w / 2 - 4, 1.5, -d / 2 + 3, 0x7fd0ff); for (const s of [-1, 1]) box(L, 0.4, 2.4, 0.4, -w / 4 + s * 1.6, 1.2, -1, 0xffd100); box(L, 3.6, 0.2, 5, -w / 4, 1.4, -1, 0xffd100);
      box(L, 3, 0.9, 0.8, w / 4, 0.45, -d / 2 + 1.2, 0xd83a3a); }   // glass office, a car lift, a red tool chest
    if (lk.tower){ box(L, 10, 16, 10, -w / 2 + 5.5, H + 8, -d / 2 + 5.5, 0xe8e2f6); for (let i = 0; i < 5; i++) box(E, 10.2, 0.5, 10.2, -w / 2 + 5.5, H + 2 + i * 3, -d / 2 + 5.5, 0x5ef2ff, HDR * 0.6);
      box(E, 2, 2, 2, -w / 2 + 5.5, H + 17, -d / 2 + 5.5, 0xffd166, HDR); }
    if (lk.neon) lk.neon.forEach((c, i) => box(E, w + 0.3, 0.12, 0.12, 0, H - 0.05 - i * 0.35, d / 2 + 0.25, c, HDR * 0.7));
    const grp = new THREE.Group(), m1 = amMesh(L, false); grp.add(m1); if (E.length) grp.add(amMesh(E, true));
    const sg = amSign(G.sign, Math.min(w * 0.8, 14), lk.bg, lk.fg); sg.position.set(0, Math.min(H - 0.2, hd + (H - hd) / 2 + 0.6), d / 2 + 0.08); if (G.kind === 0) sg.position.y = H - 0.55; grp.add(sg);
    grp.position.set(G.x, G.y, G.z); grp.rotation.y = G.h; scene.add(grp);
    grp.traverse(o => { if (o.isMesh){ o.matrixAutoUpdate = false; o.updateMatrix(); } }); grp.updateMatrixWorld(true);
    // walls you bump into: sides, back and the front wall pieces (world boxes; the garage is square to the world)
    const boxes = [], ca = Math.round(Math.cos(G.h)), sa = Math.round(Math.sin(G.h));
    const wb = (lx0, lz0, lx1, lz1) => { const pts = [[lx0, lz0], [lx1, lz1]].map(([a, b]) => [G.x + a * ca + b * sa, G.z - a * sa + b * ca]); boxes.push({ x0: Math.min(pts[0][0], pts[1][0]), z0: Math.min(pts[0][1], pts[1][1]), x1: Math.max(pts[0][0], pts[1][0]), z1: Math.max(pts[0][1], pts[1][1]), h: H }); };
    wb(-w / 2, -d / 2, -w / 2 + th, d / 2); wb(w / 2 - th, -d / 2, w / 2, d / 2); wb(-w / 2, -d / 2, w / 2, -d / 2 + th);
    x0 = -w / 2; for (let i = 0; i <= nd; i++){ wb(x0, d / 2 - th, x0 + gap, d / 2); x0 += gap + dw; }
    if (lk.tower) wb(-w / 2, -d / 2, -w / 2 + 11, -d / 2 + 11);
    return { grp, boxes, R: Math.hypot(w, d) / 2 + 3 };
  }
  function amGarage(){
    const s = amS(), G = amPlaceG(RANKS[s.rank].g);
    if (AM.g && AM.gi === s.rank) return AM.g;
    if (AM.g){ freeObj(AM.g.grp, AM.g.beacon); for (const p of AM.g.people) freeObj(p); AM.g = null; }
    const B = amBuild(G); B.G = G; B.beacon = makeBeacon(0xffd166, 'MY GARAGE'); B.beacon.position.set(G.door.x, G.y, G.door.z); if (B.beacon.userData.label) B.beacon.userData.label.position.y = GLOOK[G.kind].h + (GLOOK[G.kind].tower ? 22 : 7); B.people = []; B.pOn = false;
    AM.g = B; AM.gi = s.rank; return B;
  }
  function amPeople(B){
    if (B.people.length) return; const s = amS(), G = B.G, at = (lx, lz) => [G.x + lx * Math.cos(G.h) + lz * Math.sin(G.h), G.z - lx * Math.sin(G.h) + lz * Math.cos(G.h)];
    const add = (shirt, lx, lz, face) => { const p = makePerson(shirt); const [x, z] = at(lx, lz); p.position.set(x, G.y, z); p.rotation.y = G.h + (face || 0); p.userData.ph = Math.random() * 6; scene.add(p); B.people.push(p); };
    if (s.rank >= 3){ add(0xff4fa3, -G.w / 2 + 1.5, G.d / 2 + 2.2, 0.4); add(0x5ef2ff, -G.w / 2 + 2.6, G.d / 2 + 3, -0.3); }
    if (s.rank >= 4) add(0xff7a1a, 0, G.d / 2 - 2, 0);   // Mechanic Mani in his orange overalls
  }
  COLLIDE_FNS.push((c, r) => {
    const B = AM.g; if (!B || !B.grp.visible) return 0; const G = B.G;
    if (Math.abs(c.x - G.x) > B.R + r || Math.abs(c.z - G.z) > B.R + r || (c.y || 0) > G.y + 9) return 0;
    let hit = 0; for (const b of B.boxes) hit = Math.max(hit, collideBox(c, b, r)); return hit;
  });
  wrap('cMapDots', _cmd => function(dot){ _cmd(dot); const B = AM.g; if (B && B.grp.visible) dot(B.G.x, B.G.z, 8, '#ffd166'); });
  MAP_DRAWERS.push({ places(add){ const B = AM.g; if (B && game.mode === 'free') add({ id: 'amg', kind: 'shop', ic: 'garage', col: '#ffd166', x: B.G.x, z: B.G.z, name: B.G.name, what: 'Your home garage · Mission board', imp: 61, lk: 0.2, way: { x: B.G.door.x, z: B.G.door.z, name: B.G.name } }); } });

  // ---------- the Mission board: offers made from K's jobs ----------
  function amMake(avoid){
    const s = amS(), R = RANKS[s.rank], lv = playerLevel(), L = jobsAll(), recent = new Set(s.hist.map(h => h.job).concat(s.board.map(c => c.job)));
    const all = R.types || JT_KEYS, types = all.filter(t => !avoid.includes(t)), tk = jbPick(Math.random, types.length ? types : all.filter(t => t !== avoid[avoid.length - 1]));
    const base = J => J.tk === tk && !J.night && !J.rain && !recent.has(J.id);
    let C = L.filter(J => base(J) && J.lv <= lv && J.d >= R.d[0] && J.d <= R.d[1]);
    if (!C.length) C = L.filter(J => base(J) && J.lv <= lv); if (!C.length) C = L.filter(J => base(J) && J.d <= R.d[1]); if (!C.length) C = L.filter(J => J.tk === tk);
    // close to you first (new riders stay in the city), so a job is a drive, not a flight
    const f = (game.player && focus()) || { x: 4.5, z: 40 }, cityOnly = s.rank < 2 && C.some(J => J.area.city); if (cityOnly) C = C.filter(J => J.area.city);
    C.sort((a, b) => Math.hypot(a.spot.x - f.x, a.spot.z - f.z) - Math.hypot(b.spot.x - f.x, b.spot.z - f.z));
    const J = jbPick(Math.random, C.slice(0, 8));
    const n = R.nm[0] + (Math.random() < 0.5 ? 0 : R.nm[1] - R.nm[0]), pool = R.mods.filter(k => MODS[k].ok(J) && !(k === 'fragile' && J.tk === 'fragile')), mods = [];
    while (mods.length < n && pool.length){ const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if ((k === 'extra' && mods.includes('rival')) || (k === 'rival' && mods.includes('extra'))) continue; mods.push(k); }
    const route = !!R.route && GOAL_T.includes(J.tk) && !mods.includes('rival') && Math.random() < 0.45;
    let pay = J.reward * R.pay; for (const k of mods) pay *= MODS[k].pay;
    return { id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), job: J.id, tk: J.tk, mods, route, pay: jbR50(pay), rank: s.rank };
  }
  function amBoard(){
    const s = amS(); s.board = s.board.filter(C => C && jobById(C.job) && C.rank === s.rank);
    while (s.board.length < 6){ const used = s.board.map(C => C.tk); if (!s.board.length && s.last) used.push(s.last); s.board.push(amMake(used)); }
    return s.board;
  }
  function amRefill(){ const s = amS(); s.board = []; amBoard(); persist(); }

  // ---------- running a board job: K's job underneath, the twists on top ----------
  function amStart(C, risky){
    const J = jobById(C.job); if (!J || game.mission || !game.player || game.mode !== 'free') return false;
    if (game.onFoot){ banner('', 'Get in a car first', 'var(--pink)'); return false; }
    const s = amS(), rank = s.rank, mods = C.mods.slice(), T0 = J.T;
    if (mods.includes('night') && !jbNight()){ game.WX.clock = false; game.dayT = 21.5 / 24; game.skyTimer = 0; }
    if (mods.includes('rain')){ game.WX.manual = true; game.rainTarget = 1; game.rainI = Math.max(game.rainI, 0.55); game.weatherT = 300; }
    const vip = mods.includes('vip') ? (J.tk === 'taxi' && J.pass ? 'VIP ' + J.pass : jbPick(Math.random, VIPS)) : null;
    const T2 = Object.create(T0), base = jbR50(C.pay * (risky ? 1.5 : 1)), J2 = Object.assign({}, J, { T: T2, night: false, rain: false, lv: 1, reward: base });
    if (vip && J.tk === 'taxi'){ J2.pass = vip; J2.kind = 'picky'; }
    T2.stars = m => amStars(m);
    jbStart(J2);
    const m = game.mission; if (!m || m.job !== J2) return false;
    const A = m.am = { C, mods, risky: !!risky, T0, base, B: 0, last: 0, bcd: 0, mood: 100, vip, sayT: 5, happyT: 11, fast: 0, air: false, chased: false, rivalWon: false, stage: 'go', f: 1, lim: 0, allow: rank >= 3 ? 2 : 3 };
    A.f = Math.max(0.7, (mods.includes('rush') ? 0.75 : 1) * (C.route ? (risky ? 0.8 : 1.25) : 1) * (1 - 0.03 * rank));
    m.limit = Math.max(25, Math.round(m.limit * A.f)); A.lim = m.limit;
    m.title = `${RANKS[rank].ic} ${J.name}`;
    if (mods.includes('extra') && m.goal){ const f = focus(), goal = m.goal, stop = jbDest(J2, Math.random, f, 120, 260, [goal], 90);
      const d0 = Math.hypot(goal.x - f.x, goal.z - f.z), d1 = Math.hypot(stop.x - f.x, stop.z - f.z) + Math.hypot(goal.x - stop.x, goal.z - stop.z);
      A.stop = stop; A.stage = 'stop'; jbGo(m, stop); m.limit += Math.round(Math.max(0, d1 - d0) / 13 + 14); A.lim = m.limit; }
    if (mods.includes('rival') && m.goal && J.area.city){ const f = focus(); m.cars.push(spawnRunner(SEDAN, 0xffa040, f.x + 12, f.z + 12, 'goal', { goal: m.goal, vmax: 23 + rank * 2.2, hp: 99, ring: 0xffa040 })); A.rival = m.cars[m.cars.length - 1]; }
    if (mods.includes('chase') || risky) A.chaseAt = m.limit * (risky && !mods.includes('chase') ? 0.2 : 0.45);
    m.upd = amUpd;
    if (vip) setTimeout(() => { if (game.mission === m) jbSay(vip, J.tk === 'taxi' ? 'I am VERY important. Drive smoothly. I am watching.' : 'I am riding along today. Impress me!', '#ff8fd0'); }, 4800);
    else if (A.stage === 'stop') setTimeout(() => { if (game.mission === m) jbSay(J.giver.name, 'First pick up the cargo at the shop marker, then bring it here!', J.giver.col); }, 4800);
    else if (A.rival) setTimeout(() => { if (game.mission === m && A.rival) jbSay(J.giver.name, 'A rival courier wants this job too! Beat the orange ring to the drop!', J.giver.col); }, 4800);
    $('amMods').hidden = false; amChips(m);
    return true;
  }
  function amUpd(m, dt, sp){
    const A = m.am, J = m.job;
    if (m.limit !== A.lim){ m.limit = Math.max(20, Math.round(m.limit * A.f)); A.lim = m.limit; }   // K reset the clock for a new stage
    // bumps: your speed suddenly drops
    A.bcd -= dt; let bumped = false;
    if (!game.onFoot && A.last - sp > 4.5 && A.bcd <= 0 && m.t > 0.6 && A.stage !== 'stop'){ A.bcd = 0.8; A.B++; bumped = true; }
    A.last = sp;
    if (bumped){
      if (A.mods.includes('fragile')){ if (A.B > A.allow) return { fail: 'The fragile cargo broke!' }; jbSay(J.giver.name, jbPick(Math.random, OOPS) + ` (${A.B} / ${A.allow} bumps)`, J.giver.col); }
      if (A.vip){ A.mood -= 14; if (J.tk !== 'taxi' || m.stage === 'drop'){ A.sayT = 3; jbSay(A.vip, jbPick(Math.random, VIP_BUMP), '#ff8fd0'); } A.happyT = 11; }
    }
    if (A.vip && (J.tk !== 'taxi' || m.stage === 'drop')){
      A.sayT -= dt; A.happyT -= dt;
      if (!game.onFoot && sp > 36){ A.fast += dt; if (A.fast > 2.5){ A.fast = 0; A.mood -= 6; if (A.sayT <= 0){ A.sayT = 4; jbSay(A.vip, jbPick(Math.random, VIP_FAST), '#ff8fd0'); } } } else A.fast = Math.max(0, A.fast - dt);
      const up = game.airT > 0.6; if (up && !A.air){ A.mood -= 10; A.sayT = 3; jbSay(A.vip, jbPick(Math.random, VIP_AIR), '#ff8fd0'); } A.air = up;
      if (A.happyT <= 0){ A.happyT = 12; A.mood = Math.min(100, A.mood + 5); if (A.sayT <= 0){ A.sayT = 4; jbSay(A.vip, jbPick(Math.random, VIP_HAPPY), '#ff8fd0'); } }
      if (A.mood <= 0) return { fail: `${A.vip} got out in a huff!` };
    }
    // police halfway
    if (A.chaseAt !== undefined && !A.chased && m.t > A.chaseAt && A.stage !== 'stop'){ A.chased = true; m.noHeat = false; setHeat(A.mods.includes('chase') ? clamp(1 + Math.floor(amS().rank / 2), 1, 3) : 1);
      m.limit += 15; A.lim = m.limit; jbSay(J.giver.name, A.risky ? 'The shortcut goes past a police post... they saw you! Keep going!' : 'Uh oh, the police want a look at your cargo! Lose them or just keep going!', J.giver.col); }
    // the rival courier
    if (A.rival && !A.rivalWon && m.goal && Math.hypot(A.rival.x - m.goal.x, A.rival.z - m.goal.z) < 14){ A.rivalWon = true; jbSay(J.giver.name, 'The rival got there first! Still, finish the job.', J.giver.col); }
    if ((AM.chipT -= dt) <= 0){ AM.chipT = 0.25; amChips(m); }
    if (A.stage === 'stop'){
      const d = jbD(A.stop);
      if (jbAt(A.stop, 10) && sp < 6){ A.stage = 'go'; jbGo(m, m.goal); blip(990, .15, 'triangle'); jbSay(J.giver.name, 'Got it! Now to the drop marker.', J.giver.col); A.last = sp; }
      else return `Pick up the cargo at the shop · ${d} m${d < 20 ? ' · slow down at the marker' : ''}`;
    }
    return jbUpd(m, dt, sp);
  }
  function amStars(m){
    const A = m.am; let st = clamp(A.T0.stars ? A.T0.stars(m) : jbTimeStars(m), 1, 3);
    if (A.mods.includes('fragile')) st = Math.min(st, A.B === 0 ? 3 : A.B <= 1 ? 2 : 1);
    if (A.vip) st = Math.min(st, A.mood >= 70 ? 3 : A.mood >= 40 ? 2 : 1);
    if (A.rival && A.rivalWon) st = Math.min(st, 2);
    const bon = []; let b = 0;
    if (A.mods.includes('clean') && A.B === 0){ b += 0.5; bon.push('no bumps +50%'); }
    if (A.vip){ const t = Math.round(A.mood / 100 * 40); if (t > 0){ b += t / 100; bon.push(`VIP tip +${t}%`); } }
    if (A.rival && !A.rivalWon){ b += 0.4; bon.push('beat the rival +40%'); }
    m.job.reward = jbR50(A.base * (1 + b)); A.st = st; A.bon = bon; return st;
  }
  function amChips(m){
    const A = m && m.am, el = $('amMods'); if (!A){ el.hidden = true; return; }
    const out = [];
    for (const k of A.mods){ const M = MODS[k]; let t = M.ic + ' ' + M.name, cl = '';
      if (k === 'fragile'){ t += ` ${A.B}/${A.allow}`; if (A.B) cl = 'bad'; }
      if (k === 'clean'){ t = A.B ? '✨ Bumped: no bonus' : '✨ No bumps yet'; cl = A.B ? 'bad' : 'good'; }
      if (k === 'vip'){ t = `🎩 ${A.vip.split(' ').pop()} ${A.mood >= 70 ? '😊' : A.mood >= 40 ? '😐' : '😠'} ${Math.max(0, Math.round(A.mood))}%`; cl = A.mood < 40 ? 'bad' : A.mood >= 70 ? 'good' : ''; }
      if (k === 'rival' && A.rivalWon){ t = '🏎️ Rival won'; cl = 'bad'; }
      if (k === 'chase' && A.chased) t = '🚨 Police!';
      if (k === 'extra') t = A.stage === 'stop' ? '📍 Pick up first' : '📍 Picked up';
      out.push(`<span class="${cl}">${phEsc(t)}</span>`); }
    if (A.C.route) out.push(`<span>${A.risky ? '⚡ Risky shortcut' : '🛣️ Safe route'}</span>`);
    const h = out.join(''); if (el.dataset.h !== h){ el.innerHTML = h; el.dataset.h = h; }
  }
  function amDone(m){
    const A = m.am, C = A.C, s = amS(), prev = s.cs[C.id] || 0;
    s.done++; if (A.st > prev) s.cs[C.id] = A.st; if (A.st === 3 && prev < 3) s.s3++; s.last = C.tk;
    s.hist = s.hist.filter(h => h.id !== C.id); s.hist.unshift(C); if (s.hist.length > 8) s.hist.length = 8;
    const i = s.board.findIndex(c => c.id === C.id); if (i >= 0){ s.board.splice(i, 1); s.board.push(amMake(s.board.map(c => c.tk).concat([C.tk]))); }
    persist();
    if (A.bon && A.bon.length) setTimeout(() => banner('', 'Bonus: ' + A.bon.join(' · '), 'var(--gold)', 1), 3600);
  }
  onHook('event', (type, d) => {
    if (type !== 'mission' || !game.mission) return;
    const m = game.mission;
    if (m.am){ $('amMods').hidden = true; if (d.ok) amDone(m); }
    if (!d.ok) return;
    const tk = m.job ? m.job.tk : m.type, s = amS();
    if (DEL_T.includes(tk) || tk === 'delivery') s.ct.del = (s.ct.del || 0) + 1; else if (tk === 'taxi') s.ct.ride = (s.ct.ride || 0) + 1;
  });
  // jumping straight into a board job (like the Jobs board's Go)
  function amGoNow(C, risky){
    const J = jobById(C.job); if (!J) return;
    if (game.mode !== 'free') startMode('free'); else if (game.state === 'menu') resume();
    if (game.mission) endMission(false, '');
    if (game.onFoot){ banner('', 'Get in a car first', 'var(--pink)'); return; }
    if (game.heat > 0) setHeat(0);
    placePlayer(J.spot.lane.x, J.spot.lane.z, J.spot.lane.h); setWaypoint(null); AM.pend = null; amStart(C, risky);
  }
  function amDrive(C, risky){
    const J = jobById(C.job); if (!J) return;
    if (game.mode !== 'free') startMode('free'); else if (game.state === 'menu') resume();
    AM.pend = { C, risky }; setWaypoint({ x: J.spot.x, z: J.spot.z, name: 'Board job · ' + J.name }); banner('ROUTE SET', 'Drive to the marker and press ' + keyName('use'), 'var(--cyan)'); blip(880, .1, 'triangle');
  }
  MARK_FINDERS.unshift((speed, f) => {
    if (game.mode !== 'free' || game.mission) return null;
    const P = AM.pend; if (P){ const J = jobById(P.C.job); if (J && Math.hypot(f.x - J.spot.x, f.z - J.spot.z) < 11) return { label: `Board job: ${J.name} · ${fmtR(jbR50(P.C.pay * (P.risky ? 1.5 : 1)))}`, go: () => { AM.pend = null; setWaypoint(null); game.player.vx = game.player.vz = 0; amStart(P.C, P.risky); } }; }
    const B = AM.g; if (B && B.grp.visible && Math.hypot(f.x - B.G.door.x, f.z - B.G.door.z) < 10){
      const mech = amS().rank >= 4 && !game.onFoot && game.player;
      return { label: `${B.G.name}: Career & Mission board${mech ? ' · free repair' : ''}`, go: () => { if (mech){ repairCar(game.player); try { if (game.player.owned) mfxSetFuel(game.player, 1); } catch (e){} banner('', 'Mechanic Mani fixed your car and filled it up!', 'var(--gold)', 1); } amOpen('play', 'board'); } };
    }
    return null;
  });

  // ---------- rank ups, intro and the "welcome back" ----------
  function amRankUp(){
    const s = amS(); if (s.rank >= RANKS.length - 1) return;
    s.rank++; const R = RANKS[s.rank], W = R.reward || {}; let got = [];
    AM.noEarn = true;
    if (W.car){ const c = CARS.find(q => q.id === W.car); if (c && !game.save.owned.includes(c.id)){ game.save.owned.push(c.id); got.push('the ' + c.name); } else if (c) W.cash2 = c.price; }
    const money = (W.cash || 0) + (W.cash2 || 0); if (money) { addCash(money); got.push(fmtR(money)); }
    AM.noEarn = false;
    s.board = []; persist(); if (W.xp) addXP(W.xp, 'Rank up');
    const G = amGarage().G, msg = got.join(' + ');
    const say = [
      [], [['VELU ANNA', 'Deliveries done, money in your pocket. Look at you!', MC], ['VELU ANNA', `You are a Taxi Driver now! Here's ${got[0] || 'a little gift'}.`, MC], ['VELU ANNA', 'And no more leaky shed. Your new garage is by the taxi stand. Go and see it!', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }]],
      [['VELU ANNA', 'People say you drive like the wind. I say: Street Racer!', MC], ['VELU ANNA', 'Your new Neon Lockup is by Neelam Lake. Racers meet there at night.', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }], ['VELU ANNA', 'Race jobs, stunt jobs and rival couriers are on the board now!', MC]],
      [['KUTTY', 'Boss! We heard about you. Can we join your crew?', '#ff4fa3'], ['VELU ANNA', 'Crew Leader! Your crew has a den in the IT park.', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }], ['KUTTY', 'When the police chase you for long, we block one for you!', '#ff4fa3']],
      [['VELU ANNA', 'I am getting old, kanna. Riot Motors needs an owner. It is YOURS.', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }], ['MANI', 'Mechanic Mani at your service! Stop by and I fix your car for free.', '#ff7a1a'], ['VELU ANNA', 'The hardest jobs in Chennai are waiting on your board.', MC]],
      [['VELU ANNA', 'From a leaky shed to this... Chennai Legend!', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }], ['KUTTY', 'Legend HQ, right in the city! Everybody knows your name now!', '#ff4fa3'], ['VELU ANNA', 'I am so proud of you. Now go and have fun, Legend!', MC]],
    ][s.rank];
    AM.wait = true;
    playCine(say, () => { AM.wait = false; banner('RANK UP · ' + R.name.toUpperCase(), msg ? 'You got ' + msg : 'A new garage is yours', R.col, 3); try { LG.HFX.sfx('levelup', 0.8); } catch (e){ blip(1320, .3, 'triangle'); }
      setWaypoint({ x: G.door.x, z: G.door.z, name: G.name }); gameEvent('rankup', { rank: s.rank, name: R.name }); });
  }
  function amIntro(){
    const s = amS(), G = amGarage().G, tap = document.body.classList.contains('touch');
    s.newbie = 2; persist(); AM.wait = true;
    playCine([['VELU ANNA', 'Vanakkam! I am Velu. You rent that tiny shed from me. The roof leaks a little!', MC, { shot: 'wide', at: { x: G.x, z: G.z, h: G.h } }],
      ['VELU ANNA', 'You start as a Delivery Rider with your old hatch. Everybody starts small!', MC],
      ['VELU ANNA', 'Do jobs, earn money, climb up: Taxi Driver, Street Racer, Crew Leader, Garage Owner...', MC],
      ['VELU ANNA', `...and one day, Chennai Legend! Your next goal is at the top left. ${tap ? 'Tap it' : 'Click it'} for the Mission board.`, MC]], () => { AM.wait = false; setWaypoint({ x: G.door.x, z: G.door.z, name: G.name }); });
  }
  function amWelcome(){
    const s = amS(), R = RANKS[s.rank]; s.welcome = 2; persist(); AM.wait = true;
    playCine([['VELU ANNA', `Vanakkam! I have heard all about you. With your record, you are already a ${R.name}!`, MC],
      ['VELU ANNA', 'Your next career goal is at the top left. The Mission board has jobs with twists, with stars to win.', MC]], () => { AM.wait = false; });
  }

  // ---------- the goal card, top left ----------
  function amCard(){
    const el = $('amGoal'); if (!el) return;
    const show = game.state === 'play' && game.mode === 'free' && !game.mission && !ahRaceOn() && !cine.active && !game.inSpace && !game.inRocket && !game.inPlane && !(typeof PHO !== 'undefined' && PHO.on) && !document.body.classList.contains('aaRp');
    if (el.hidden === show) el.hidden = !show; if (!show) return;
    const P = amProgress(), R = P.R, nx = RANKS[P.s.rank + 1];
    const key = [P.s.rank, Math.round(P.frac * 100), P.nx ? amMsShow(P.nx[0], P.nx[1]) : ''].join('|'); if (el.dataset.k === key) return; el.dataset.k = key;
    el.style.setProperty('--amc', R.col); $('amgIc').textContent = R.ic; $('amgRank').textContent = R.name;
    $('amgTo').textContent = nx ? `→ ${nx.name} · ${P.met}/${R.next.length}` : 'Top rank!';
    $('amgBar').style.width = Math.round((nx ? P.frac : 1) * 100) + '%';
    $('amgNext').textContent = nx ? (P.nx ? `Next: ${amMsText(P.nx[0])} · ${amMsShow(P.nx[0], P.nx[1])}` : 'All done! Rank up coming...') : 'You made it! Keep playing the Mission board.';
  }

  // ---------- the Career page and the board ----------
  function amOpen(from, tab){
    if (from === 'play' && game.state !== 'play') return;
    AM.from = from; AM.tab = tab || AM.tab || 'career'; AM.openT = performance.now();
    if (from === 'menu') $('menu').hidden = true;
    else { if (game.player){ game.player.vx = game.player.vz = 0; } for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true; }
    game.state = 'ampanel'; AM.open = true; amRender(); $('amPanel').hidden = false; $('amBody').scrollTop = 0; $('banner').classList.remove('show');
  }
  function amClose(go){
    if (!AM.open) return; AM.open = false; $('amPanel').hidden = true;
    if (go) return;
    if (AM.from === 'menu') openMenu(); else if (game.state === 'ampanel'){ game.state = 'play'; $('touch').hidden = !isTouch; }
  }
  function amRender(){
    const s = amS(), P = amProgress(), R = P.R, nx = RANKS[s.rank + 1], G = amGarage().G;
    for (const b of document.querySelectorAll('[data-amtab]')) b.classList.toggle('on', b.dataset.amtab === AM.tab);
    $('amTitle').textContent = AM.tab === 'board' ? 'Mission Board' : 'My Career';
    let h = '';
    if (AM.tab === 'career'){
      h += '<div class="amLadder">' + RANKS.map((Q, i) => `<div class="amStep${i < s.rank ? ' done' : i === s.rank ? ' cur' : ''}"><i>${Q.ic}</i><b>${phEsc(Q.name)}</b><small>${i < s.rank ? 'done' : i === s.rank ? 'you' : 'rank ' + (i + 1)}</small></div>`).join('') + '</div>';
      h += `<div class="amBox"><h3 style="color:${R.col}">${R.ic} ${phEsc(R.name)}<small>${phEsc(R.desc)}</small></h3><ul class="amUl">${R.have.map(t => `<li>${phEsc(t)}</li>`).join('')}</ul>
      <div class="amRow"><button class="btn" data-amg="1">Route to ${phEsc(G.name)}</button><button class="btn primary" data-amtab="board">Mission board</button>${typeof window.anStart === 'function' && s.rank >= 2 && R.big ? `<button class="btn" data-ambig="1">Big job</button>` : ''}</div></div>`;
      if (nx){
        h += `<div class="amBox"><h3>Next rank: ${nx.ic} ${phEsc(nx.name)}<small>${P.met} / ${R.next.length} done</small></h3>` + R.next.map(M => { const v = amVal(M[0]), f = clamp(v / M[2], 0, 1);
          return `<div class="amMs${f >= 1 ? ' ok' : ''}"><em>${f >= 1 ? '✅' : '⬜'}</em><b>${phEsc(amMsText(M))}</b><span>${amMsShow(M, v)}</span><div class="amBar"><i style="width:${Math.round(f * 100)}%"></i></div></div>`; }).join('')
          + `<p>Unlocks: ${nx.have.map(phEsc).join(' · ')} · a new garage: ${phEsc(nx.g.name)}</p></div>`;
      } else h += '<div class="amBox"><h3>👑 You are a Chennai Legend!</h3><p>You climbed all the way from a leaky shed. Keep chasing 3 stars on the Mission board!</p></div>';
    } else {
      const B = amBoard(), lv = playerLevel();
      h += `<div class="amRow"><span style="font-size:13px;opacity:.85">${R.ic} ${phEsc(R.name)} jobs · ${s.done} done · ${s.s3} with ★★★ · harder twists as you rank up</span><button class="btn" data-amnew="1" style="margin-left:auto">New offers</button></div><div class="amCards">`;
      for (const C of B){ const J = jobById(C.job); if (!J) continue; const st = s.cs[C.id] || 0, rk = !!AM.risk[C.id], col = tc(J.T.col);
        h += `<div class="amC" style="--tc:${col}"><header><i>${J.T.ic}</i><div><b>${phEsc(J.name)}</b><small>${phEsc(J.T.label)} · ${phEsc(J.giver.name)} · ${phEsc(J.area.name)}</small></div></header><p>${phEsc(J.intro)}</p>
        <div class="amChips">${C.mods.map(k => `<span title="${phEsc(MODS[k].tip)}">${MODS[k].ic} ${phEsc(MODS[k].name)}</span>`).join('')}${C.mods.length ? '' : '<span>Plain job</span>'}</div>
        <p style="font-size:11px;opacity:.7">${C.mods.map(k => phEsc(MODS[k].tip)).join(' · ')}</p>
        ${C.route ? `<div class="amRt"><button class="${rk ? '' : 'on'}" data-amrt="${C.id}" data-v="0">🛣️ Safe · more time</button><button class="${rk ? 'on' : ''}" data-amrt="${C.id}" data-v="1">⚡ Risky · ×1.5 pay, police</button></div>` : ''}
        <div class="amPay"><strong>${fmtR(jbR50(C.pay * (rk ? 1.5 : 1)))}</strong><span class="${st ? 'got' : ''}">${jbStars(st)}</span></div>
        <div class="amBt"><button class="btn" data-amdrv="${C.id}">Drive there</button><button class="btn primary" data-amgo="${C.id}">Go now</button></div></div>`; }
      h += '</div>';
      if (s.hist.length){ h += '<div class="amBox"><h3>Recent jobs<small>replay for more stars</small></h3><div class="amHist">' + s.hist.map(C => { const J = jobById(C.job); if (!J) return ''; const st = s.cs[C.id] || 0;
        return `<div class="amH"><span>${J.T.ic}</span><b>${phEsc(J.name)}</b><small>${C.mods.map(k => MODS[k].ic).join(' ')}</small><span style="color:var(--gold)">${jbStars(st)}</span><button class="btn" data-amrep="${C.id}">${st >= 3 ? 'Play again' : 'Replay for ★'}</button></div>`; }).join('') + '</div></div>'; }
      persist();
    }
    $('amBody').innerHTML = h;
  }
  // a big set piece from group AN as this rank's chapter (only if AN is in the game)
  function amBig(){
    const s = amS(), R = RANKS[s.rank], L = window.AN_LIST; let id = R.big;
    if (Array.isArray(L) && L.length){ const e = L[Math.max(0, s.rank - 2) % L.length]; id = e && typeof e === 'object' ? (e.id || id) : (e || id); }
    try { window.anStart(id, { story: true, done: ok => { if (ok){ AM.noEarn = true; addCash(20000 * (s.rank + 1)); AM.noEarn = false; banner('', `Career chapter done! +${fmtR(20000 * (s.rank + 1))}`, 'var(--gold)', 2); } } }); }
    catch (err){ console.warn('[AM] big job', err); }
  }
  const amFind = id => amS().board.find(c => c.id === id) || amS().hist.find(c => c.id === id);
  $('amPanel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; blip(1000, .04, 'triangle');
    if (b.id === 'amClose'){ amClose(); return; }
    const d = b.dataset;
    if (d.amtab){ AM.tab = d.amtab; amRender(); $('amBody').scrollTop = 0; return; }
    if (d.amnew){ amRefill(); amRender(); return; }
    if (d.amrt){ AM.risk[d.amrt] = d.v === '1'; amRender(); return; }
    if (d.amg){ const G = amGarage().G; amClose(true); $('menu').hidden = true; if (game.mode !== 'free') startMode('free'); else if (game.state !== 'play') resume(); setWaypoint({ x: G.door.x, z: G.door.z, name: G.name }); banner('ROUTE SET', G.name, 'var(--cyan)'); return; }
    if (d.ambig){ const R = RANKS[amS().rank]; amClose(true); $('menu').hidden = true; if (game.mode !== 'free') startMode('free'); else if (game.state !== 'play') resume(); amBig(); return; }
    const C = amFind(d.amgo || d.amdrv || d.amrep); if (!C) return;
    const J = jobById(C.job), lv = playerLevel(); if (!J) return;
    amClose(true); $('menu').hidden = true; if (game.state === 'ampanel' && game.mode === 'free') resume();
    if (d.amdrv) amDrive(C, !!AM.risk[C.id]); else amGoNow(C, !!AM.risk[C.id]);
  });
  addEventListener('keydown', e => { if (!AM.open || e.repeat || performance.now() - AM.openT < 250) return; if (e.code === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); amClose(); } }, true);
  $('amBtn').onclick = () => amOpen('menu', 'career');
  $('amBoardBtn').onclick = () => amOpen('menu', 'board');
  $('amGoal').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); amOpen('play', 'career'); });
  { const P = document.querySelector('#menu .mPlaces .mtiles'); if (P){ P.prepend($('amBoardBtn')); P.prepend($('amBtn')); } }
  $('tl').appendChild($('amGoal'));
  { const mb = $('missionBox'), ch = document.createElement('div'); ch.id = 'amMods'; ch.hidden = true; mb.appendChild(ch); }

  // ---------- every step: garage on and off, crew help in chases, rank checks ----------
  onHook('start', () => { $('amMods').hidden = true; AM.crewT = 0; AM.crewDone = false; });
  onHook('play', dt => {
    if (game.mode !== 'free' || game.heat <= 0 || LG.planeChase.active || amS().rank < 3 || ahRaceOn() || (game.mission && game.mission.job && game.mission.job.tk === 'escape')){ if (game.heat <= 0){ AM.crewT = 0; AM.crewDone = false; } return; }
    AM.crewT += dt;
    if (AM.crewT > 14 && !AM.crewDone){ AM.crewDone = true; setHeat(game.heat - 1); banner('', 'Your crew blocked a police car! One star less', 'var(--cyan)', 1); blip(880, .12, 'triangle'); }
  });
  onHook('frame', realDt => {
    const t0 = performance.now();
    if ((AM.visT -= realDt) <= 0){ AM.visT = 0.4;
      if (!AM.ready && game.state === 'play' && game.mode === 'free' && game.player){ AM.ready = true; amPlace(); amGarage(); }
      const B = AM.g;
      if (B){ const f = focus(), d = f ? Math.hypot(f.x - B.G.x, f.z - B.G.z) : 1e9, on = game.mode === 'free' && !ahRaceOn() && !game.inSpace && !game.inRocket && d < 1100;
        B.grp.visible = on; B.beacon.visible = on && !game.mission;
        const pOn = on && d < 90; if (pOn) amPeople(B); for (const p of B.people) p.visible = pOn; B.pOn = pOn; }
      // (never while the police are after you: a talking scene holds you still)
      if (AM.ready && game.state === 'play' && game.mode === 'free' && !game.mission && !(game.heat > 0) && !cine.active && !AM.wait && !ahRaceOn() && !game.inPlane && !game.inSpace && !game.inRocket && !(typeof TUT !== 'undefined' && TUT.on)){
        const s = amS();
        if (s.rank !== AM.gi) amGarage();
        if (s.newbie === 1){ if ((AM.introT = (AM.introT || 0) + 0.4) > 2) amIntro(); }
        else if (s.welcome === 1){ if ((AM.introT = (AM.introT || 0) + 0.4) > 2) amWelcome(); }
        else if (amProgress().all) amRankUp();
      }
    }
    if (AM.g && AM.g.pOn) for (const p of AM.g.people){ p.userData.ph += realDt; animPerson(p, p.userData.ph * 2, 0, false); }
    if ((AM.cardT -= realDt) <= 0){ AM.cardT = 0.5; amCard(); }
    AM.ms = AM.ms * 0.95 + (performance.now() - t0) * 0.05;
  });
  // for tests
  AM.api = { RANKS, MODS, amS, amVal, amProgress, amMake, amBoard, amStart, amGoNow, amRankUp, amOpen, amClose, amPlace, amGarage, amSpotOk };
  }
}
