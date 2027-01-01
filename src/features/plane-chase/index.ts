// @ts-nocheck — the chase after a plane you took: police cars on the ground, two fighter jets in the air. The fighters never
// shoot at an airliner: they fly beside you, cross in front of you, drop bright flares and ask you to land. After a taken fighter
// jet many come, and they do shoot: that fight is in ./fight.ts. Stars never reach 0 in the air:
// land somewhere else, get out, leave the red circle and hide. It never pays any money, and the plane goes back to its crew.
// systems/player-frame (updateHeat) asks this module what the police cars should do while a chase is on.
import { L as LG, provide, $, clamp, game, gameEvent, onHook, wrapA } from '@core';
import { fightKit } from './fight';
import { fighterFleet } from './fighters';

/** after the plane crashes (739-e) and before the game starts (740) */
export const slot = '739-f-plane-chase';

export interface Fighter { m: any; x: number; y: number; z: number; h: number; p: number; r: number; v: number; st: string }
export interface PlaneChase {
  /** from taking a plane until the stars are gone */ readonly active: boolean;
  /** the plane they are after, or null */ readonly pl: any;
  readonly fighters: Fighter[];
  /** begin, or go up to at least this many stars */ start(pl: any, stars: number): void;
  clear(why: 'escaped' | 'busted' | 'crash' | 'start' | 'admin'): void;
  /** is this point within d metres of the plane's body? */ nearPlane(x: number, z: number, d: number): boolean;
  /** the plane is up in the air (or crashing): police cars stay away */ readonly airborne: boolean;
  /** something to do this frame (also while the fighters fly home) */ readonly on: boolean;
  /** after a fighter jet: the police jets shoot */ readonly armed: boolean;
  /** the fight, for the tests */ readonly fight: any;
  /** you sit in the plane, on the ground */ readonly riding: boolean;
  /** after the plane has moved */ tick(dt: number): void;
  // for the police cars (updateHeat, spawnPolice, the stars): how many, where they start, where they drive, how far they stay away
  airHeat(dt: number): void; carCap(n: number): number; place(c: any): void; target(p: any, f: any): any; dist(x: number, z: number): number; keep(p: any): void; spin(p: any, dt: number): boolean;
  bust(dt: number, near: number): boolean; readonly bustNeed: number; label(): string | null; mini(mm: any, s: number, f: any): void;
}
declare module '../../core/legacy-api' { interface ModuleApi { /** the chase after a plane you took */ planeChase: PlaneChase } }

// by difficulty: how many fighters, when the first one comes (s after take-off), how long hidden before they lose you, seconds of
// standing next to a police car, when the cars come after you landed far away, the size of the red circle, and how well radar follows you
const BY = {
  easy:   { jets: [1, 1], first: 20, lose: 10, bust: 3, cops: 18, circle: 120, radar: 14 },
  normal: { jets: [1, 2], first: 14, lose: 15, bust: 2, cops: 12, circle: 120, radar: 4 },
  hard:   { jets: [2, 2], first: 10, lose: 22, bust: 2, cops: 10, circle: 130, radar: 2.5 },
};
const SAY = {
  escort: ['Nice flying! Now please land it', 'The captain would like his plane back. And his lunch', 'Follow me down. There is cake at the airport', 'Lovely day for it. Shall we land?'],
  block: ['Excuse me, coming through!', 'Watch out for the bumpy air!', 'Peekaboo!'],
  flares: ['Look, fireworks! Now land, please', 'Bright enough for you?'],
  gap: ['Falling back for a moment. Do not go anywhere!', 'Taking a wider look around'],
  lost: ['Where did it go? It was huge!', 'Lost it. How do you lose a whole plane?'],
  found: ['There it is! Hello again', 'Found it! Did you miss us?'],
};
const GATE = [[600, 0], [650, 0], [690, 0]];   // the road from the city onto Chennai's runway

export function init(): void {
  const { banner, dispatchMsg, setHeat, blip, focus, AIRPORTS, seenByCam, syncMesh, collideWorld, removePolice, chase } = LG;
  const B = () => BY[game.raceCfg.diff] || BY.normal, pick = a => a[Math.floor(Math.random() * a.length)], say = (k, imp) => dispatchMsg(Array.isArray(SAY[k]) ? pick(SAY[k]) : k, imp !== false);
  let fleet = null; const NONE = [];
  const C = { active: false, pl: null, t: 0, ride: false, air: false, flown: false, landed: false, far: false, crash: 0, busy: false, ap: -1, x0: 0, z0: 0, tellT: 0, sayT: 0, up: false, cars: 0, copsAt: 0, sendT: 0, buildT: 0, helloT: 0, watch: 0, unseen: 0, met: false, search: 0, wake: 0, wakeS: 1, hint: false, y: 0, px: 0, pz: 0, eyeT: 0, hudT: 0, foot: false, armed: false, fleet: () => fleet || (fleet = fighterFleet()) };
  const G = { x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0, turn: 0 };   // where they think the plane is: the real place while a fighter sees it, a guess after that

  /* ---------- begin and end ---------- */
  // stars without the usual car-chase messages ("chopper inbound"): this chase has its own
  function stars(n){ const m = game.mode; game.mode = 'plane'; try { setHeat(n); } finally { game.mode = m; } }
  const apAt = (x, z) => AIRPORTS.findIndex(A => Math.abs(x - A.rx) < 150 && z > A.rz0 - 120 && z < A.rz1 + 120);
  function start(pl, n){
    if (!pl || game.mode !== 'free' || LG.ABUSE && LG.ABUSE.invis) return;
    const fresh = !C.active || C.pl !== pl; if (game.heat < n) stars(n); if (!(game.heat > 0)) return;   // (a mission without police)
    if (!fresh) return;
    if (fleet) fleet.leave();
    Object.assign(C, { active: true, pl, t: 0, ride: game.inPlane === pl, air: pl.y > 40, flown: false, landed: false, far: false, crash: 0, busy: false, ap: pl.y > 40 ? -1 : apAt(pl.x, pl.z), x0: pl.x, z0: pl.z, cars: 0, copsAt: game.time + 1.5, sendT: 1e9, buildT: 0, helloT: 0, watch: 0, unseen: 0, met: false, search: 0, wake: 0, tellT: 0, sayT: 0, hint: false, y: pl.y, px: pl.x, pz: pl.z, foot: false });
    C.armed = pl.acKind !== 'liner'; FT.stop(); if (C.armed) FT.start(); game.bustT = 0; gameEvent('chaseState', { st: 'on', stars: game.heat });
  }
  function taken(pl, src){
    const up = src === 'pax' || pl.y > 40; start(pl, up ? 3 : 2); if (!C.active || C.pl !== pl) return;
    C.t = 0; C.up = up; C.tellT = pl.acKind === 'liner' ? 2.6 : 0.01; C.sayT = C.tellT + 3.2;   // one after the other: YOU HAVE THE PLANE, then POLICE!, then the radio
  }
  const police = () => banner('POLICE!', C.up ? C.armed ? 'They want the jet back. Fly faster than sound to lose them' : 'They want the plane back. Land far away and hide' : 'They want the plane back. Take off or give it back', 'var(--pink)');
  function end(why){
    if (!C.active) return; const pl = C.pl, n = game.heat; C.active = C.air = C.ride = false; const fast = C.armed && FT.S.lost >= 1; FT.stop(); C.armed = false; C.pl = null; game.bustT = 0; LG.SLS.fix = 0; pill('');
    if (fleet) why === 'start' || why === 'admin' ? fleet.hide() : fleet.leave();
    if (pl && pl.acKind !== 'liner') pl.taken = false;
    if (why !== 'busted' && game.heat > 0) setHeat(0);   // (busted: the police talk to you first)
    if ((why === 'busted' || why === 'escaped') && pl && pl.acKind === 'liner' && game.inPlane !== pl) try { LG.liner.remove(); } catch (e){}   // back to its crew
    if (why === 'escaped'){ banner('YOU GOT AWAY!', fast ? 'Too fast for them! Enjoy your jet' : 'The plane is back with its crew', 'var(--cyan)'); say(fast ? 'We lost them. They flew faster than sound!' : 'We lost them. At least we have the plane back'); blip(660, .2, 'triangle'); setTimeout(() => blip(990, .3, 'triangle'), 120); setTimeout(() => blip(1320, .4, 'triangle'), 260); }
    if (why === 'escaped' || why === 'busted') gameEvent('chaseState', { st: why, stars: n });
  }

  /* ---------- what happens to the plane ---------- */
  function tookOff(){ if (C.flown) return; C.flown = true; const b = C.armed ? { first: FT.D.first } : B(); FT.S.t = 0; if (game.heat < 3) stars(3); C.helloT = 3; C.sendT = C.armed ? 0 : b.first; C.buildT = 0.5; blip(740, .15, 'triangle'); }
  const isFar = ap => ap >= 0 && ap !== C.ap || Math.hypot(C.pl.x - C.x0, C.pl.z - C.z0) >= 1500;
  function landed(ap){
    if (C.landed) return; C.landed = true; C.far = isFar(ap);
    if (C.far) banner('SAFE LANDING', 'Get out and run before the police come', 'var(--cyan)'); else banner('THEY ARE WAITING HERE', 'Fly somewhere else, or run for it', 'var(--gold)');
  }
  // you got out: far away the police search a red circle round the plane; giving it straight back is nearly forgiven
  function left(){
    C.ride = C.air = false; C.foot = true; FT.rest(); if (fleet && C.far) fleet.leave(); const pl = C.pl, b = B(), S = LG.SLS;
    if (!C.flown && C.t < 20){ stars(1); banner('Plane returned. Thank you!', 'One star left. Walk away and hide', 'var(--cyan)'); say('The plane is back. No harm done'); return; }
    if (!C.far) return;
    while (game.police.length) removePolice(game.police[0]);   // (none are near yet)
    Object.assign(S, { live: true, on: true, x: pl.x, z: pl.z, lx: pl.x, lz: pl.z, vx: 0, vz: 0, t: 0, r: b.circle, fix: b.circle, ahSeen: -99, in: true }); S.gen++; game.evadeT = 0; C.copsAt = game.time + b.cops;
    banner('RUN!', 'Leave the red circle and hide', 'var(--gold)');
  }
  function crashed(){ if (C.crash > 0) return; C.crash = 2.5; C.air = false; if (fleet) fleet.leave(); FT.stop(); pill(''); }

  /* ---------- every frame, right after the plane has moved ---------- */
  function tick(dt){
    if (!(dt > 0)) return; if (fleet) fleet.stepFlares(dt);
    if (!C.active){ if (fleet) for (let i = fleet.list.length - 1; i >= 0; i--) fleet.fly(fleet.list[i], dt, G, focus(), 0.7, 0); return; }
    const pl = C.pl, inP = game.inPlane === pl; C.t += dt;
    if (C.crash > 0){ C.crash -= dt / Math.max(0.1, game.timeScale); fly(dt); if (C.crash <= 0) end('crash'); return; }
    if (!(game.heat > 0)){ end('admin'); return; }   // the stars went some other way (a new coat of paint, an admin power)
    if (inP){
      if (C.tellT > 0 && (C.tellT -= dt) <= 0) police(); if (C.sayT > 0 && (C.sayT -= dt) <= 0) say('That plane left without its captain! All units!');
      if (pl.flee) pl.flee = 0;   // no giving up after 25 s in the air: that is for ordinary stars
      if (pl.crash > 0){ crashed(); return; }
      const jump = Math.abs(pl.x - C.px) + Math.abs(pl.z - C.pz); C.px = pl.x; C.pz = pl.z;
      if (jump > 60 && !pl.v && !pl.y && pl.acKind !== 'liner'){ end('crash'); banner('NEW PLANE', 'The police let you off this time', 'var(--cyan)'); return; }   // Reset: a clean start, like after a crash (the airliner says so itself)
      const vy = clamp((pl.y - C.y) / dt, -80, 80); C.y = pl.y; G.vy += (vy - G.vy) * Math.min(1, dt * 4);
      if (!C.ride){ C.ride = true; C.foot = false; LG.SLS.fix = 0; LG.SLS.on = false; }
      if (C.air && !C.flown) tookOff();   // taken up in the air
      if (!C.air && pl.y > 40){ C.air = true; C.landed = false; tookOff(); }
      else if (C.air && pl.y < 25){ C.air = false; C.cars = 0; C.copsAt = game.time + (isFar(apAt(pl.x, pl.z)) ? B().cops + 10 : 0); }
      if (pl.y > 8) C.landed = false; else if (C.flown && !C.landed && pl.y < 0.6 && Math.abs(pl.v) < 6) landed(apAt(pl.x, pl.z));
      if (C.wake > 0){ const a = Math.min(dt, C.wake); C.wake -= a; pl.r += C.wakeS * 0.05 * Math.PI * 2 * Math.cos((1 - C.wake) * Math.PI * 2) * a; game.shake = Math.max(game.shake, 0.3 * C.wake); }
      if (C.flown) sky(dt);
    } else if (C.ride) left();
    else fly(dt);
    if ((C.hudT -= dt) <= 0){ C.hudT = 0.2; hud(); }
    if (LG.RX) LG.RX.chatT = Math.max(LG.RX.chatT, 2);   // the usual radio talk is about cars
  }
  const mine = () => { let n = 0; if (fleet) for (const F of fleet.list) if (F.st !== 'leave') n++; return n; };
  function sky(dt){
    const pl = C.pl, b = B(), A = C.armed;
    if (A){ if (FT.step(pl, fleet ? fleet.list : NONE, dt)){ end('escaped'); return; } if (pl.crash > 0) return; }
    if (C.buildT > 0 && (C.buildT -= dt) <= 0){ if (!fleet){ fleet = fighterFleet(); fleet.prep(); C.buildT = 0.5; } else { const m = A ? FT.D.jets[1] : b.jets[1]; if (fleet.made.length < m){ fleet.build(); if (fleet.made.length < m) C.buildT = A ? 1.5 : 0.5; } } }
    if (C.helloT > 0 && (C.helloT -= dt) <= 0){ say(A ? pick(['Fighters are on their way. Land that jet!', 'All jets, take off! Somebody has one of ours!']) : b.jets[0] > 1 ? 'Two friends are coming up to say hello' : 'A friend is coming up to say hello'); gameEvent('chaseState', { st: 'fighters', stars: game.heat }); }
    if (C.air && mine() < (A ? FT.want() : b.jets[game.heat >= 4 ? 1 : 0]) && (C.sendT -= dt) <= 0){ C.sendT = A ? 3 : 6; if (!fleet) fleet = fighterFleet(); fleet.send(C.met ? G : pl, mine(), 900); }
    // can one of them see you? Low down they lose you sooner
    let seen = false; const reach = A ? pl.y < 60 ? 500 : 1000 : pl.y < 60 ? 140 : 260;
    if (fleet) for (const F of fleet.list){ if (F.st === 'leave') continue; if ((F.eyeT -= dt) <= 0){ F.eyeT = 0.25; F.sees = F.dist < reach && fleet.clear(F, pl); } if (F.sees) seen = true; }
    if (seen || !C.met){ G.x = pl.x; G.y = pl.y; G.z = pl.z; G.h = pl.h; G.v = pl.v; }
    if (seen){
      if (C.search > 0 || C.unseen > 5) say('found'); if (C.search > 0) blip(520, .2, 'square'); C.met = true; C.search = C.unseen = 0; if (game.heat < 3) stars(3);
      C.watch += dt; if ((A ? mine() > 3 : C.watch > 45) && game.heat < 4){ stars(4); say(A ? 'Send everyone!' : 'Still flying? Sending more friends'); } if (C.watch > 105 && b === BY.hard && game.heat < 5) stars(5);
    } else if (C.met && C.air){
      C.unseen += dt; const r = pl.y < 60 ? b.radar * 10 : b.radar, k = C.search > 0 ? 0 : 1 - Math.exp(-dt / r);   // they guess you flew straight on; radar puts the guess right, slowly
      if (!(C.search > 0)){ G.x += Math.sin(G.h) * G.v * dt; G.z += Math.cos(G.h) * G.v * dt; } G.vy *= Math.exp(-dt);
      G.x += (pl.x - G.x) * k; G.y += (Math.max(60, pl.y) - G.y) * k; G.z += (pl.z - G.z) * k; G.h += wrapA(pl.h - G.h) * k; G.v += (pl.v - G.v) * k;
      if (C.search > 0){ if ((C.search -= dt) <= 0){ C.unseen = 0; C.met = false; for (const F of fleet.list) if (F.st !== 'leave') F.st = 'join'; } }   // a new radar report: here they come again
      else if (C.unseen > b.lose){ C.search = 25; stars(Math.min(2, game.heat)); say('lost'); banner('HIDDEN!', 'They lost you. Now land far away and get out', 'var(--cyan)'); blip(880, .2, 'triangle'); gameEvent('chaseState', { st: 'hidden', stars: game.heat }); }
    }
    fly(dt);
  }
  function fly(dt){
    if (!fleet) return; const pl = C.pl, jet = pl.acKind !== 'liner', orbit = !C.air && !(C.crash > 0) ? 350 : C.search > 0 ? 450 : 0, T = orbit === 350 ? pl : G;
    for (let i = fleet.list.length - 1; i >= 0; i--){ const F = fleet.list[i]; F.top = C.armed && F.st !== 'leave' ? FT.TOP : 0;
      if (F.st !== 'leave'){ if (!orbit) C.armed ? hunt(F) : phase(F, dt); else { F.st = 'join'; F.off = 1e9; } if (Math.hypot(F.x - T.x, F.z - T.z) > 3200 && !(C.armed && pl.v > 300)){ const o = C.armed ? 1600 + F.n * 60 : 900; F.x = T.x - Math.sin(T.h) * o; F.z = T.z - Math.cos(T.h) * o; F.y = Math.max(F.y, T.y + 60); } }
      fleet.fly(F, dt, T, pl, jet ? 0.9 : 0.35, orbit); }
  }
  // join > fly beside you > cross in front > flares > fall back > again
  function phase(F, dt){
    const to = (st, t) => { F.st = st; F.t = F.t0 = t; }, two = mine() > 1;
    if (F.st === 'join'){ if (F.off < 45){ to('escort', 10 + Math.random() * 6); F.rock = 2.6; if (F.sees) say('escort'); } }
    else if (F.st === 'escort'){ if (F.t <= 0){ if (F.off > 70 || fleet.list.some(o => o !== F && (o.st === 'block' || o.st === 'flares'))) F.t = 1.5; else { to('block', two ? 6.5 : 4.2); F.back2 = two; F.crossed = false; say('block'); } } }
    else if (F.st === 'block'){ const u = 1 - F.t / F.t0; if (!F.crossed && u > (F.back2 ? 0.25 : 0.5)){ F.crossed = true; if (F.off < 60 && F.sees){ C.wake = 1; C.wakeS = F.side; whoosh(); } } if (F.t <= 0){ if (!F.back2) F.side = -F.side; to('flares', 3.4); F.fl = 0; say('flares'); } }
    else if (F.st === 'flares'){ if (F.off < 90 && (F.fl -= dt) <= 0){ F.fl = 0.11; fleet.flare(F); } if (F.t <= 0){ F.back = 400 + Math.random() * 300; to('gap', 8 + Math.random() * 4); say('gap'); if (!C.hint){ C.hint = true; banner('', 'They fell back. Fly low and turn away to hide!', 'var(--cyan)'); } } }
    else if (F.st === 'gap' && F.t <= 0) to('join', 0);
  }
  // after a fighter jet: get behind you > come closer and shoot > fly past in front of you > fall back > again. Only a few shoot at the same time
  function hunt(F){
    const to = (st, t) => { F.st = st; F.t = F.t0 = t; };
    if (F.st === 'join'){ if (F.off < 160){ to('hunt', 1.5 + Math.random() * 3); if (F.sees) FT.talk('hunt'); } }
    else if (F.st === 'hunt'){ if (F.t <= 0){ let n = 0; for (const o of fleet.list) if (o.st === 'attack') n++; if (n < FT.D.guns && F.sees && F.dist < 700){ to('attack', 5 + Math.random() * 3); F.burst = 0.8; F.talked = false; } else F.t = 0.5; } }
    else if (F.st === 'attack'){ if (F.t <= 0){ F.side = -F.side; to('pass', 4.5); whoosh(); } }
    else if (F.st === 'pass'){ if (F.t <= 0){ F.back = 330 + Math.random() * 160; to('gap', 3 + Math.random() * 3); } }
    else if (F.st === 'gap' && F.t <= 0) to('hunt', 1 + Math.random() * 2); else if (F.st === 'escort' || F.st === 'block' || F.st === 'flares') to('hunt', 1);
  }
  function whoosh(){ if (!game.actx || game.muted) return; const t = game.actx.currentTime + 0.003, o = game.actx.createGain(); LG.toBus(o, 0.2); const f = LG.sfxNoise('bandpass', 1500, 0.8, t, 1.5, 0.32, o, 0.4); f.frequency.setTargetAtTime(260, t + 0.35, 0.3); LG.sfxOsc('sawtooth', 120, t, 1.3, 0.05, o, 0.4, 55); }

  /* ---------- the police cars ---------- */
  // up in the air there are none: those left behind roll to a stop and go once they are far away or out of sight
  function airHeat(dt){
    const f = focus(); game.bustT = 0; if (!$('evade').hidden) $('evade').hidden = true; if (LG.heli.active) LG.heliOff();
    for (let i = game.police.length - 1; i >= 0; i--){ const p = game.police[i], d = Math.hypot(p.x - f.x, p.z - f.z), k = Math.exp(-1.2 * dt); if (d > 250 || d > 60 && !seenByCam(p.x, p.z)){ removePolice(p); continue; } p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt; collideWorld(p); syncMesh(p); }
    for (const s of LG.spikes) s.life = 0; if (LG.roadblocks.length || LG.spikes.length){ for (const r of LG.roadblocks) for (const m of r.cars){ m.visible = false; LG.policePool.push(m); } LG.roadblocks.length = 0; for (const s of LG.spikes) LG.scene.remove(s.mesh); LG.spikes.length = 0; LG.rebuildStatics(); }
  }
  function carCap(n){ return game.time < C.copsAt || C.crash > 0 ? 0 : C.ride ? Math.min(n, 4) : C.far ? Math.min(n, 3) : n; }
  const onStrip = (x, z) => x > 620 && x < 765 && Math.abs(z) < 490;
  // at Chennai they come through the airport gate; elsewhere they turn up around you, if possible where you are not looking
  function place(c){
    if (!C.active) return; const f = focus(), n = C.cars++; c.pcW = -1;
    if (onStrip(f.x, f.z) && Math.hypot(f.x - 575, f.z) > 90){ c.x = 575 - (n % 4) * 11; c.z = n % 2 ? 3 : -3; c.h = Math.PI / 2; c.vx = 20; c.vz = 0; c.pcW = 0; return; }
    // you landed far away and ran: they come from the other side of the plane, so that you have a fair start
    if (C.far && C.foot && LG.SLS.fix){ const pl = C.pl, a0 = Math.atan2(pl.x - f.x, pl.z - f.z);
      for (let k = 0; k < 40; k++){ const a = a0 + (Math.random() - 0.5) * (0.8 + k * 0.05), d = 190 - k * 2 - Math.random() * 40, x = pl.x + Math.sin(a) * d, z = pl.z + Math.cos(a) * d; if (LG.clearAt(x, z, 3) && Math.hypot(x - f.x, z - f.z) > 110){ c.x = x; c.z = z; c.h = Math.atan2(pl.x - x, pl.z - z); return; } } }
    if (Math.abs(f.x) < 500 && Math.abs(f.z) < 500 || !seenByCam(c.x, c.z)) return;
    for (let k = 0; k < 24; k++){ const a = Math.random() * 6.283, d = 120 + Math.random() * 60, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d; if (!seenByCam(x, z) && LG.clearAt(x, z, 3)){ c.x = x; c.z = z; c.h = Math.atan2(f.x - x, f.z - z); return; } }
  }
  // the plane's body is a long thin shape: half its length, half its width (the wings are above the cars and do not count)
  const HL = pl => pl.acKind === 'liner' ? 13 : 7, HW = pl => pl.acKind === 'liner' ? 1.7 : 1.1;
  function dist(x, z){ const pl = C.pl || game.inPlane; if (!pl) return 1e9; const s = Math.sin(pl.h), c = Math.cos(pl.h), dx = x - pl.x, dz = z - pl.z, a = dx * s + dz * c, b = dx * c - dz * s, l = HL(pl); return Math.max(0, Math.hypot(a - clamp(a, -l, l), b) - HW(pl)); }
  const T = { x: 0, z: 0, way: false, hold: false }, REST = [[7, 6.8], [7, -6.8], [18.5, 2.5], [-5, 6.8], [-5, -6.8], [18.5, -3]];
  function target(p, f){
    if (p.pcW >= 0){ const w = GATE[p.pcW]; if (Math.hypot(w[0] - p.x, w[1] - p.z) < 15 || p.x > w[0]) p.pcW = p.pcW < 2 ? p.pcW + 1 : -1; else { T.x = w[0]; T.z = w[1]; T.way = T.hold = false; return T; } }
    if (!C.ride) return null;
    // rolling: beside the body, in front of the nose and behind the tail. Standing: close around it
    const pl = C.pl, v = pl.v, i = Math.max(0, game.police.indexOf(p)), l = HL(pl), roll = Math.abs(v) > 5; let a, b;
    if (roll){ const s = p.side; if (p.role === 'box'){ a = l + 14 + v * 0.35; b = s * 4.5; } else if (p.role === 'flank'){ a = i % 2 ? 9 : -4; b = s * (HW(pl) + 10.5); } else { a = -l - 12; b = s * 4; } }
    else { const q = REST[i % 6]; a = q[0] > 13 ? l + 5.5 : q[0] * l / 13; b = q[1]; }
    const s = Math.sin(pl.h), c = Math.cos(pl.h); T.x = pl.x + s * a + c * b; T.z = pl.z + c * a - s * b; T.way = false;
    // the plane is in the way? Go round its nose or tail first
    const dx = p.x - pl.x, dz = p.z - pl.z, pa = dx * s + dz * c, pb = dx * c - dz * s; if (!roll && pb * b < 0 && Math.abs(pa) < l + 6){ const e = (pa > 0 ? 1 : -1) * (l + 10), g = pb > 0 ? 7 : -7; T.x = pl.x + s * e + c * g; T.z = pl.z + c * e - s * g; }
    const d = Math.hypot(T.x - p.x, T.z - p.z), pv = Math.hypot(p.vx, p.vz) - (roll ? Math.max(0, v) : 0); T.hold = pv > 0 && pv * pv > 18 * Math.max(0, d - 2) || !roll && d < 4; if (!roll && d < 4) p.stuck = 0;
    if (roll){ T.x += s * Math.min(40, v * 0.8); T.z += c * Math.min(40, v * 0.8); } return T;
  }
  // a police car that meets the plane's body just stops there. In front of a fast plane it dives out of the way, spinning
  function keep(p){
    const pl = C.pl, s = Math.sin(pl.h), c = Math.cos(pl.h), dx = p.x - pl.x, dz = p.z - pl.z, a = dx * s + dz * c, b = dx * c - dz * s, l = HL(pl), v = pl.v;
    if (v > 25 && !(p.pcS > 0) && a > l - 2 && a < l + 6 + v * 0.7 && Math.abs(b) < HW(pl) + 5){ const q = b >= 0 ? 1 : -1; p.pcS = 1.7; p.pcR = q * (7 + Math.random() * 4); p.vx += c * q * 17; p.vz -= s * q * 17; try { LG.HFX.sfx('screech', 0.35, 0.8); } catch (e){} return; }
    const na = a - clamp(a, -l, l), m = HW(pl) + (v > 5 ? 5.5 : 2.4), d = Math.hypot(na, b); if (d >= m || pl.y > 3) return;
    const ua = d > 0.05 ? na / d : 0, ub = d > 0.05 ? b / d : 1, k = (m - d) * 0.25, nx = s * ua + c * ub, nz = c * ua - s * ub, w = p.vx * nx + p.vz * nz; p.x += nx * k; p.z += nz * k; if (w < 0){ p.vx -= nx * w; p.vz -= nz * w; }
  }
  function spin(p, dt){
    if (!(p.pcS > 0)) return false; p.pcS -= dt; const k = Math.exp(-1.5 * dt); p.vx *= k; p.vz *= k; p.pcR *= Math.exp(-0.9 * dt); p.h = wrapA(p.h + p.pcR * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.stuck = 0; collideWorld(p); syncMesh(p); return true;
  }
  // caught: a police car beside the body while the plane stands still
  function bust(dt, near){
    if (C.t > 6 && near < 8 && Math.abs(C.pl.v) < 5 && C.pl.y < 1) game.bustT += dt; else game.bustT = Math.max(0, game.bustT - dt);
    if (LG.admin.god) game.bustT = 0; if (game.bustT <= B().bust) return false;
    const pl = C.pl; C.busy = true; pl.v = 0; pl.thr = 0;
    try { if (pl.acKind === 'liner') LG.liner.leave(true); else { pl.y = Math.min(pl.y, 0.1); LG.exitPlane(); } } catch (e){ console.warn('plane chase', e); }
    if (game.inPlane === pl){ const s = Math.sin(pl.h), c = Math.cos(pl.h); Object.assign(game.ped, { x: pl.x + c * 6, z: pl.z - s * 6, y: 0, h: pl.h, vx: 0, vz: 0, vy: 0 }); game.inPlane = null; game.onFoot = true; game.ped.mesh.visible = true; document.body.classList.remove('flying'); }
    LG.ahBusted(); C.busy = false; end('busted'); return true;
  }

  /* ---------- what you read: a small line under the stars, and the police box ---------- */
  const el = document.createElement('div'); el.id = 'pcEye'; el.hidden = true; $('stars').after(el); let was = '';
  function pill(t, hid){ if (t === was) return; was = t; el.hidden = !t; el.textContent = t; el.classList.toggle('hid', !!hid); try { LG.agLayoutSoon(); } catch (e){} }
  const FT = fightKit(C, say, pick);
  function hud(){ if (!C.air || !C.met) return pill(''); if (C.search > 0) return pill('HIDDEN', true); if (C.unseen > 0.6) return pill('HIDDEN ' + Math.max(1, Math.ceil(B().lose - C.unseen)), true); pill('SEEN'); }
  function label(){ return !C.ride ? null : game.bustT > 0.05 ? 'PULLING YOU OVER!' : !C.flown ? 'TAKE OFF OR GIVE IT BACK' : C.pl.y > 3 ? isFar(apAt(C.pl.x, C.pl.z)) ? 'LAND SOMEWHERE FLAT AND STOP' : 'FLY FAR AWAY' : (C.landed ? C.far : isFar(apAt(C.pl.x, C.pl.z))) ? 'STOP AND GET OUT' : C.landed ? 'FLY SOMEWHERE ELSE' : 'THEY ARE WAITING HERE'; }
  // missiles are red dots on the small map. Blue arrows are the jets; one that is too far away sits on the edge
  function mini(mm, s, f){ if (!fleet) return; for (const m of FT.missiles) if (m.on){ mm.fillStyle = game.time % 0.3 < 0.15 ? '#ffffff' : '#ff3048'; mm.beginPath(); mm.arc(m.x, m.z, 7 / s, 0, 7); mm.fill(); } for (const F of fleet.list){ if (F.st === 'leave') continue; let dx = F.x - f.x, dz = F.z - f.z; const d = Math.hypot(dx, dz), m = 156 / s, k = d > m ? m / d : 1; mm.save(); mm.translate(f.x + dx * k, f.z + dz * k); mm.rotate(-F.h); mm.scale(1 / s, 1 / s); mm.fillStyle = game.time % 0.5 < 0.25 ? '#5fa0ff' : '#1f55ff'; mm.strokeStyle = '#ffffff'; mm.lineWidth = 1.5; mm.beginPath(); mm.moveTo(0, 18); mm.lineTo(13, -12); mm.lineTo(0, -5); mm.lineTo(-13, -12); mm.closePath(); mm.fill(); mm.stroke(); mm.restore(); } }

  const planeChase: PlaneChase = { get active(){ return C.active; }, get pl(){ return C.pl; }, get fighters(){ return fleet ? fleet.list : NONE; }, start, clear: end, nearPlane: (x, z, d) => !!C.pl && dist(x, z) <= d,
    get airborne(){ return C.active && (C.air || C.crash > 0); }, get on(){ return C.active || !!fleet && fleet.flying; }, get armed(){ return C.active && C.armed; }, fight: FT, get riding(){ return C.active && C.ride; }, tick, airHeat, carCap, place, target, dist, keep, spin, bust, get bustNeed(){ return B().bust; }, label, mini };
  provide({ planeChase });

  onHook('event', (name, d) => {
    if (name === 'planeTaken') taken(d.pl, d.src); else if (!C.active || !d) return;
    else if (name === 'planeRespawn' && d.pl && d.pl.acKind === C.pl.acKind) end('crash');   // (a new airliner is a new object)
    else if (d.pl !== C.pl) return;
    else if (name === 'planeAir') tookOff(); else if (name === 'planeLanded'){ if (C.flown) landed(d.ap === undefined ? apAt(d.pl.x, d.pl.z) : d.ap); }
    else if (name === 'planeLeft'){ if (C.ride && !C.busy && game.inPlane !== C.pl) left(); } else if (name === 'planeCrash') crashed();
  });
  onHook('start', () => { end('start'); if (fleet) fleet.hide(); });
}
