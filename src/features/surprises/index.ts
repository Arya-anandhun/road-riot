// @ts-nocheck — converted from src/legacy/640-AL-street-surprises-velu.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, MARK_FINDERS, SET, ST, clamp, game, gameEvent, lerp, onHook, store, wrap } from '@core';

/** boots exactly where src/legacy/640-AL-street-surprises-velu.js used to run (src/modules/index.ts) */
export const slot = '640-AL-street-surprises-velu';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AL_SOLID: any;
    readonly ALX: any;   // read by the smoke test (__ev)
  }
}

export function init(): void {
  const { nearestRoad, scene, ramps, makeLabel, makeBeacon, makeCar, newCar, freeObj, CARS, SEDAN, TRAFFIC_SPECS,
    makePerson, animPerson, collideWorld, syncMesh, persist, statsFor, objMarker, setObjective, endMission, cine, RI,
    stepRunner, blip, touchText, banner, toast, dispatchMsg, emitSparks, damageCar, addXP, PH, phData, PH_PEOPLE,
    phText, phPost, inCar, RX, RLY, RP, ahRaceOn } = LG;
  provide({ get AL_SOLID(){ return AL_SOLID; }, get ALX(){ return ALX; } });
  // ---
  /*@@JS_AL@@*/
  const AL_SOLID = [];
  const AL_LORRY = { id: 'al_lorry', name: 'Runaway Lorry', lorry: true, max: 28, accel: 11, grip: 7.6, turn: 1.6, size: [2.5, 1.4, 6.6], cabin: [2.4, 1.2, 1.9, 1.1], lift: 0.8, mass: 3, kg: 9000 };   // the port's lorry shape (group AE draws spec.lorry cars)   // the event's cars you can bump into (the player's car-vs-car code checks them)
  /* ===== AL: surprise street events while you free-roam, and Vroom Velu, the daily rival =====
     A director waits for 45-120 s of normal city driving (slower when the police chase you, never in races, missions,
     replays or menus, one event at a time), then puts a short event near you: a beacon, a small top message and a line
     of talk. Drive into it (or stop and press F) to take it; drive away to ignore it. Taken events run as small missions.
     Vroom Velu texts you (phone) or pulls up beside you once every in-game day with a race, drift or jump contest; he gets
     a bit better after every loss, and after 5 wins he asks for one last race to settle it. Everything is saved in save.al. */
  const ALX = (() => {
    const PI = Math.PI, TAU = PI * 2, CITY = 455;
    const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const A = () => { const s = game.save.al || (game.save.al = {}); if (!s.st) s.st = {}; if (!(s.rep >= 0)) s.rep = 0; if (!(s.days >= 0)) s.days = 0;
      if (!s.rv) s.rv = { r: 0, w: 0, l: 0, ch: -1, met: 0, fin: 0 }; return s; };
    const AL = { on: store.get('roadRiot.surprises') !== 'off', next: rnd(45, 90), ev: null, recent: [], lastDayT: -1, rvT: rnd(50, 120), rvGo: 0, rvWait: 0, retry: 0, lm: null };
    const AL_G = { name: 'Street surprise', cd: 0 };
    const inCity = (x, z) => Math.abs(x) < CITY && Math.abs(z) < CITY;
    const pd = o => Math.hypot(game.player.x - o.x, game.player.z - o.z);
    const spd = v => SET.mph ? Math.round(v * 2.237) + ' mph' : Math.round(v * 3.6) + ' km/h';
    const css = c => '#' + new THREE.Color(c).getHexString();
    const racing = () => ahRaceOn() || !!(RX && RX.drag) || !!(RLY && RLY.run) || !!game.sprint || (game.mode === 'race' && game.race.state !== 'off');
    // may a new event start now? (strict) / may an offered event stay? (looser: the phone being open is fine)
    const keepOk = () => game.state === 'play' && game.mode === 'free' && !game.mission && !racing() && !RP.on && !game.inSpace && !game.inRocket && !game.inSurface && !!game.player;
    const spawnOk = () => keepOk() && AL.on && !cine.active && !PH.open && !game.inPlane && !game.onFoot && !game.loopRun && game.heat < 2 && inCity(game.player.x, game.player.z) && (game.player.y || 0) < 1.5;

    // ---------- shared looks: one merged mesh per prop, cached geometry and materials ----------
    const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    function merge(parts){   // parts: [geometry, colour] -> one geometry with vertex colours
      const P = [], N = [], C = [], col = new THREE.Color();
      for (const [g0, c] of parts){ const g = g0.index ? g0.toNonIndexed() : g0; col.setHex(c);
        const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++){ P.push(p[i]); N.push(n[i]); }
        for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G; }
    const box = (w, h, d, x, y, z, rx) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };
    const GEO = {};
    const geo = (k, f) => GEO[k] || (GEO[k] = f());
    const cowGeo = c => geo('cow' + c, () => merge([[box(0.85, 0.75, 1.7, 0, 1.05, 0), c], [box(0.5, 0.5, 0.62, 0, 1.25, 1.05), c], [box(0.3, 0.22, 0.2, 0, 1.12, 1.4), 0xd89a8a],
      [box(0.14, 0.75, 0.14, -0.3, 0.38, 0.6), c], [box(0.14, 0.75, 0.14, 0.3, 0.38, 0.6), c], [box(0.14, 0.75, 0.14, -0.3, 0.38, -0.6), c], [box(0.14, 0.75, 0.14, 0.3, 0.38, -0.6), c],
      [box(0.07, 0.32, 0.07, -0.2, 1.62, 1.0), 0x2a1a10], [box(0.07, 0.32, 0.07, 0.2, 1.62, 1.0), 0x2a1a10], [box(0.36, 0.3, 0.4, 0, 1.48, -0.05), c === 0xf2ede4 ? 0xe2d8c8 : c], [box(0.08, 0.6, 0.08, 0, 0.95, -0.9), 0x2a1a10]]));
    const scooterGeo = () => geo('scoot', () => merge([[box(0.5, 0.5, 1.5, 0, 0.55, 0), 0xd8302a], [box(0.12, 0.6, 0.6, 0, 0.32, 0.72), 0x1a1a22], [box(0.12, 0.6, 0.6, 0, 0.32, -0.62), 0x1a1a22],
      [box(0.4, 0.2, 0.7, 0, 0.88, -0.2), 0x2a2a30], [box(0.08, 0.9, 0.08, 0, 1.05, 0.62), 0x888890], [box(0.7, 0.08, 0.08, 0, 1.5, 0.62), 0x888890], [box(0.62, 0.62, 0.62, 0, 1.25, -0.55), 0xff7a1a]]));
    const parcelGeo = () => geo('parcel', () => merge([[box(0.7, 0.45, 0.7, 0, 0.23, 0), 0xff7a1a], [box(0.72, 0.08, 0.2, 0, 0.47, 0), 0xffd166]]));
    const drumGeo = () => geo('drum', () => { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.5, 12); g.rotateZ(PI / 2); return merge([[g, 0xd8302a], [box(0.7, 0.05, 0.05, 0, 0.3, 0), 0xffd166]]); });
    const archGeo = () => geo('arch', () => merge([[box(0.2, 4, 0.2, -3.2, 2, 0), 0xffd166], [box(0.2, 4, 0.2, 3.2, 2, 0), 0xffd166], [box(6.8, 0.5, 0.3, 0, 4.1, 0), 0xff4fa3], [box(6.2, 0.18, 0.32, 0, 3.7, 0), 0xffffff], [box(5.8, 0.18, 0.32, 0, 3.4, 0), 0xff8f00]]));
    const kickGeo = () => geo('kick', () => merge([[box(6, 0.5, 6.4, 0, 1, -2.9, 0.32), 0xffb08a], [box(6, 0.5, 6.4, 0, 1, 2.9, -0.32), 0x2a1840], [box(6.2, 0.1, 0.4, 0, 2.05, 0), 0xffd166]]));
    const waterMat = new THREE.MeshPhongMaterial({ color: 0x3f7aa8, transparent: true, opacity: 0.72, shininess: 90, depthWrite: false });
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.55, depthWrite: false });
    const lightMat = [new THREE.MeshBasicMaterial({ color: 0xff2a3a }), new THREE.MeshBasicMaterial({ color: 0x2a6aff })];
    // a few soft puffs for smoke and spray (made once, hidden when unused)
    const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const PUFF = [];
    for (let i = 0; i < 10; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); PUFF.push({ s, life: 0, vx: 0, vy: 0, vz: 0, k: 0 }); }
    let puffI = 0;
    function puff(x, y, z, col, vy, size){ const p = PUFF[puffI++ % PUFF.length]; p.s.position.set(x, y, z); p.s.material.color.setHex(col); p.life = 1; p.vx = rnd(-0.6, 0.6); p.vz = rnd(-0.6, 0.6); p.vy = vy; p.k = size; p.s.visible = true; }
    function puffTick(dt){ for (const p of PUFF){ if (!p.s.visible) continue; p.life -= dt * 0.7; if (p.life <= 0){ p.s.visible = false; continue; }
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.setScalar(p.k * (1.6 - p.life)); p.s.material.opacity = p.life * 0.55; } }

    // ---------- the little talk toast (who says what) ----------
    const sayEl = $('alSay');
    function say(who, text, col){
      if (!sayEl || !text) return; text = touchText(text);
      toast('alsay', 2, 3.8, () => { sayEl.querySelector('b').textContent = who; sayEl.querySelector('b').style.color = col || 'var(--gold)'; sayEl.querySelector('span').textContent = text; sayEl.hidden = false; },
        () => { sayEl.hidden = true; });
    }
    try { LG.AGL_MOVE.push(['#alSay', 'toast']); } catch (e){}

    // ---------- places on the city grid ----------
    // the road you are driving on, and a point dMin..dMax ahead of you on it (null if you're not on a grid road)
    function roadAhead(dMin, dMax, mid){
      const s = Math.sin(game.player.h), c = Math.cos(game.player.h), alongX = Math.abs(s) > Math.abs(c), dir = alongX ? Math.sign(s) : Math.sign(c);
      if (Math.abs(alongX ? s : c) < 0.85) return null;
      const rc = nearestRoad(alongX ? game.player.z : game.player.x), lat = (alongX ? game.player.z : game.player.x) - rc; if (Math.abs(lat) > 9) return null;
      const p0 = alongX ? game.player.x : game.player.z; let a = p0 + dir * rnd(dMin, dMax);
      if (mid){ a = Math.round((a + 440) / 80) * 80 - 440; if ((a - p0) * dir < dMin) a += 80 * dir;
        // keep clear of the city's own kick ramps (they sit in the middle of some blocks)
        const free = v => !ramps.some(r => Math.abs((alongX ? r.x : r.z) - v) < 16 && Math.abs((alongX ? r.z : r.x) - rc) < 12);
        const c = [a, a + 20 * dir, a - 20 * dir].find(v => free(v) && (v - p0) * dir > dMin * 0.6); if (c === undefined) return null; a = c; }
      if (Math.abs(a) > CITY - 12) return null;
      const lane = (alongX ? -4.5 : 4.5) * dir, side = lane > 0 ? 1 : -1;
      return { alongX, dir, rc, a, lane, side, h: alongX ? (dir > 0 ? PI / 2 : -PI / 2) : (dir > 0 ? 0 : PI) };
    }
    const at = (R, a, off) => R.alongX ? { x: a, z: R.rc + off } : { x: R.rc + off, z: a };
    const alongOf = (R, o) => R.alongX ? o.x : o.z, latOf = (R, o) => (R.alongX ? o.z : o.x) - R.rc;
    // a pavement spot next to a road near (x, z), away from junctions
    function walkSpot(x, z){
      const rx = nearestRoad(x), rz = nearestRoad(z), fix = v => { v = clamp(v, -CITY + 10, CITY - 10); const r = nearestRoad(v); return Math.abs(v - r) < 18 ? r + 22 * (Math.sign(v - r) || 1) : v; };
      return Math.abs(x - rx) < Math.abs(z - rz) ? { x: rx + 11 * (Math.sign(x - rx) || 1), z: fix(z) } : { x: fix(x), z: rz + 11 * (Math.sign(z - rz) || 1) };
    }
    function landmarks(){
      if (AL.lm) return AL.lm;
      const L = [['Mylapore', -320, 150], ['T. Nagar', 120, 250], ['Marina Beach', 420, -160], ['Egmore', -150, -330], ['Anna Nagar', -330, -200], ['Guindy', 250, 380], ['Royapettah', 120, -80]].map(([n, x, z]) => ({ n, x, z }));
      for (const a of AREAS) if (inCity(a.x, a.z) && /Station|Hospital|Promenade|Temple/i.test(a.name) && !L.some(l => l.n === a.name)) L.push({ n: a.name, x: a.x, z: a.z });
      return AL.lm = L.map(l => Object.assign(l, walkSpot(l.x, l.z)));
    }
    function dest(minD, maxD, prefer){
      const L = landmarks().filter(l => { const d = pd(l); return d >= minD && d <= maxD; });
      const P = prefer ? L.filter(l => prefer.test(l.n)) : [];
      if (P.length) return pick(P); if (L.length) return pick(L);
      const far = landmarks().slice().sort((a, b) => pd(b) - pd(a))[0]; return far;
    }

    // ---------- actors ----------
    function person(E, col, x, z, h, sc){ const m = makePerson(col); m.position.set(x, 0, z); m.rotation.y = h || 0; if (sc) m.scale.setScalar(sc); E.objs.push(m); return m; }
    function car(E, spec, col, x, z, h){ const c = newCar(makeCar(spec, col, 'rival'), spec); Object.assign(c, { x, z, h, vmax: 20, stuck: 0, hp: 999, cd: 0, mode: 'goal', goal: { x, z } }); syncMesh(c); E.cars.push(c); return c; }
    function prop(E, g, mat, x, z, h, y){ const m = new THREE.Mesh(g, mat || vcMat); m.position.set(x, y || 0, z); m.rotation.y = h || 0; m.castShadow = true; E.grp.add(m); return m; }
    // put a story-style grid driver onto the road it's on, facing h
    function onGrid(c, h){
      const alongX = Math.abs(Math.sin(h)) > Math.abs(Math.cos(h)); c.ax = alongX ? 'x' : 'z'; c.dir = alongX ? Math.sign(Math.sin(h)) : Math.sign(Math.cos(h));
      c.road = RI(alongX ? c.z : c.x); const p = (alongX ? c.x : c.z) + 480; c.next = clamp(c.dir > 0 ? Math.ceil(p / 80 + 0.08) : Math.floor(p / 80 - 0.08), 0, 12); c.h = h; c.cd = 0;
    }
    // a racer rolling along beside you (same road, the next lane over), revving, until you pass the START beacon
    function beside(E, dt){ const R = E.R, c = E.rc, pl = clamp(latOf(R, game.player), -8, 8); const lat = pl + (pl > 0 ? -3.6 : 3.6);
      const ax = R.alongX, v = ax ? game.player.vx : game.player.vz, a0 = alongOf(R, c), a1 = E.t < 0.05 ? alongOf(R, game.player) - R.dir : lerp(a0, alongOf(R, game.player) - 0.6 * R.dir, 1 - Math.exp(-4 * dt));
      const p = at(R, clamp(a1, -CITY, CITY), lerp(latOf(R, c), lat, 1 - Math.exp(-3 * dt))); c.vx = ax ? v : 0; c.vz = ax ? 0 : v; c.x = p.x; c.z = p.z; c.h = R.h; c.steerVis = 0; syncMesh(c); }
    const relTo = (o, c) => { const dx = o.x - c.x, dz = o.z - c.z, s = Math.sin(c.h), co = Math.cos(c.h); return { lf: dx * s + dz * co, lr: dx * co - dz * s }; };

    // ---------- Vroom Velu ----------
    const VELU = { name: 'Vroom Velu', col: 0x9dff3a, css: '#9dff3a', car: 'Pachai Puyal' };
    PH_PEOPLE.velu = { name: VELU.name, sub: 'your rival', color: VELU.css, ini: 'V', yes: 'Ha! See you on the road 😎', no: 'Scared? 😜 Okay, tomorrow then!', ok: '😏' };
    const rvPool = () => CARS.filter(c => !c.bike && !c.auto && !c.secret && !c.lorry && !c.plane && c.max >= 60 && c.max <= 100).sort((a, b) => a.max - b.max);
    function rvSpec(){ const P = rvPool(), w = A().rv.w; if (!P.length) return CARS.find(c => c.id === 'kaze') || SEDAN; return P[Math.min(P.length - 1, Math.floor(P.length * (0.3 + Math.min(w, 5) * 0.12)))]; }
    const rvMk = () => 'Mk ' + (1 + Math.min(5, A().rv.w));
    const rvKind = () => { const R = A().rv; if (R.w >= 5 && !R.fin) return 'final'; return ['race', 'drift', 'jump'][(A().days + R.w + R.l) % 3]; };
    const RV_TXT = {
      race: ['Oi! Heard you think you\'re fast 😏 Race me today? Loser buys filter kaapi ☕', 'Race today? My {car} is warmed up and hungry 🏁', 'You. Me. A race across town. Today! 🏁'],
      drift: ['Drift battle today! My tyres are hungry for smoke 💨 You in?', 'Bet you can\'t drift like me. Prove it today 💨'],
      jump: ['Bet I fly further than you off a ramp 🚀 Jump contest?', 'Ramp contest today! Biggest air wins 🚀'],
      final: ['Okay. 5 wins. FIVE. One last race to settle it. Winner is King of Chennai roads 👑', 'Final race. No more games. Winner takes the crown 👑'],
    };
    const RV_HI = ['Vanakkam, slowpoke! It\'s me, Vroom Velu 😎', 'Oho, look who it is! Ready to lose? 😜', 'My {car} says hi. Vroom vroom! 💚', 'Again you? Good. I need practice 😏'];
    const RV_WIN = ['Haha! Too slow, macha 😜 Practice and come back!', 'Ayyo, did you take the scenic route? 🐢', 'Kaapi is on you! ☕😂'];
    const RV_LOSE = ['Lucky! I\'m tuning my {car} tonight 🔧 Tomorrow you\'re toast!', 'Hmph. Fine. You\'re good. But I\'m getting better 😤', 'Okay okay, you win today. My amma is laughing at me 😭'];
    const rvLine = a => pick(a).replace('{car}', VELU.car);
    // how good Velu is right now: a little better after every loss
    const rvNeed = kind => { const r = Math.min(A().rv.r, 8); return kind === 'drift' ? Math.round((2200 + r * 650) / 50) * 50 : kind === 'jump' ? +(0.8 + r * 0.09).toFixed(2) : 0; };
    const rvSpeed = extra => clamp(statsFor(game.player).max * 0.56, 30, 46) + Math.min(A().rv.r, 8) * 1.4 + (extra || 0);

    // ---------- the events ----------
    const LINES = {
      robbery: { who: 'Shop uncle', hi: ['THIEF! He took the cash box! Stop that car! 😱', 'Help! The robber is getting away in that car!'], win: ['Thank you, hero! Free murukku for life! 🥨', 'Police: Nice driving, citizen. We\'ll take it from here 👮'], fail: ['Ayyo, he got away! 💨'] },
      crash: { who: 'Driver', hi: ['Ayyo, small crash! Can someone help? 🚗💥', 'We bumped! Nobody hurt, but the road is blocked 😅'], win: ['Thanks! The road is clear again 👍', 'Super! The ambulance uncle says you\'re a star ⭐'] },
      racer: { who: 'Street racer', hi: ['Nice ride. Race me to {d}? Loser buys kaapi! ☕', 'Vroom vroom! First to {d} wins. Drive past the START!'], win: ['No way! You\'re fast da 😮', 'Okay okay, kaapi is on me ☕'], fail: ['Kaapi is on you! 😜'] },
      lorry: { who: 'Lorry driver', hi: ['AYYO! NO BRAKES! Somebody help!! 😱', 'My brakes are gone! Get in front and slow me down! 🚚'], win: ['Phew! You saved me and my bananas 🍌', 'Romba thanks! I owe you one, boss 🙏'], fail: ['Crash into the market... sorry, sorry! 🍅'] },
      kid: { who: 'Lost kid', hi: ['I can\'t find my amma! 😢 Can you take me home?', 'Anna! I\'m lost. My house is near {d} 😢'], win: ['Amma! Thank you anna! 😊', 'Amma says you can come for dinner! 🍛'] },
      wedding: { who: 'Wedding uncle', hi: ['Wedding party! Drive slowly behind us, okay? 🥁', 'Dum dum dum! Escort us slowly, no honking! 💐'], win: ['Romba thanks! Take some sweets! 🍬', 'The bride says you\'re the best driver 💐'], fail: ['Ayyo! Careful with the band! 🥁'] },
      taxi: { who: 'Passenger', hi: ['Auto strike today! Can you take me to {d}? FAST! ⏰', 'My train leaves soon! {d}, please! 🚆'], win: ['Made it! Super driving! 🙏', 'Just in time! Here, keep the change 😄'] },
      flood: { who: 'Bus stop aunty', hi: ['Pipe burst! Drive slowly or you\'ll splash us! 💦', 'Water everywhere! Go slow, go slow! 💦'], win: ['Thank you for going slow! 😊', 'Not one drop on my saree! Good driver 👍'], fail: ['SPLASH! Everyone is soaked 😂'] },
      cows: { who: 'Cow herder', hi: ['Slowly, slowly! The cows are crossing 🐄', 'Wait one minute! Lakshmi and her friends are crossing 🐄'], win: ['Thank you for waiting! Moo! 🐄', 'Good driver! The cows say thanks 🐄'], fail: ['MOO! 🐄 The cows are upset!'] },
      vip: { who: 'Security', hi: ['VIP coming through! Keep your distance, please 🕶️', 'Convoy! Follow behind. Do NOT cut through 🕶️'], win: ['Good. Very good. The VIP waves at you 👋', 'Nice and safe. Thank you, sir 🕶️'], fail: ['You cut through the convoy! Not cool 😬'] },
      dare: { who: 'Teens', hi: ['Bro! Jump that ramp! We\'re filming! 📱', 'Ramp dare! Go faster than 50 km/h, go go go! 📱'], win: ['VIRAL! 1 million views! 🚀', 'Semma jump bro! Subscribe! 📱'], fail: ['Chicken! 🐔 Hahaha'] },
      food: { who: 'Delivery anna', hi: ['Ayyo! My biryani orders fell everywhere! 🍛', 'My food boxes fell off! Help me pick them up? 🍛'], win: ['Saved! Customers will be happy 😋', 'You\'re a hero! Free biryani coupon for you 🍗'] },
    };
    const L = (id, k, vars) => { const a = LINES[id][k]; return a ? pick(a).replace('{d}', vars && vars.d || 'there') : ''; };

    const KINDS = [
      { id: 'robbery', name: 'Robbery!', tag: 'THIEF!', icon: '🚨', col: 0xff4f6a, w: 1.1, accR: 32, sub: 'Chase the getaway car and ram it',
        make(E){ const R = roadAhead(70, 120); if (!R) return false; const p = at(R, R.a, R.lane), c = car(E, TRAFFIC_SPECS[4], 0x2a2a34, p.x, p.z, R.h); onGrid(c, R.h); c.mode = 'flee'; c.vmax = 13;
          const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff4f6a })); r.rotation.x = PI / 2; r.position.y = 3.2; c.mesh.add(r); c.ringMesh = r; E.follow = c; E.rob = c; },
        tick(E, dt){ stepRunner(E.rob, dt); },
        start(E, m){ const c = E.rob; c.vmax = clamp(statsFor(game.player).max * 0.5, 28, 40); c.hp = 3; m.limit = 90; m.reward = 5000; m.cars.push(c);
          m.onHit = (m, c) => { c.vmax = Math.max(18, c.vmax - 3); if (c.hp > 0){ banner('', `HIT ${3 - c.hp} / 3 · keep ramming!`, 'var(--pink)'); if (c.hp === 1) dispatchMsg('Units on the way. Keep him busy, driver!', true); } };
          dispatchMsg('All units: robbery! A driver is chasing the getaway car', true); try { LG.HFX.sfx('siren', 0.5, 2); } catch (e){} },
        upd(E, m, dt){ const c = E.rob; if (!c.dead) stepRunner(c, dt); m.arrowTo = c.dead ? null : c; const d = pd(c);
          if (c.dead) return win(E, m, 'Thief stopped!'); if (d > 330) return { fail: 'The thief got away! 💨' };
          return `Ram the getaway car · ${3 - c.hp} / 3 hits · ${Math.round(d)} m`; },
        pay: { xp: 250, rep: 4 } },

      { id: 'crash', name: 'Crash ahead', tag: 'CRASH', icon: '💥', col: 0xffb08a, w: 1, accR: 16, sub: 'Stop to call help, then push the car aside',
        make(E){ const R = roadAhead(60, 110, true); if (!R) return false; E.R = R; const p = at(R, R.a, R.lane * 0.6), q = at(R, R.a + 6 * R.dir, R.lane);
          const a = car(E, pick(TRAFFIC_SPECS.slice(1).filter(s => !s.auto)), pick([0xd8302a, 0xf2f2f2, 0x2a6ad8]), p.x, p.z, R.h + PI / 2 + rnd(-0.4, 0.4));
          const b = car(E, pick(TRAFFIC_SPECS.slice(1).filter(s => !s.auto)), pick([0x1f9a5a, 0xffc21a, 0x333338]), q.x, q.z, R.h + PI + rnd(-0.5, 0.5));
          damageCar(a, 0.5, Math.sin(a.h), Math.cos(a.h)); damageCar(b, 0.4, -Math.sin(b.h), -Math.cos(b.h)); a.hp = 999; a.loose = b.loose = true; a.x0 = a.x; a.z0 = a.z; E.push = a; E.smk = a;
          const w = at(R, R.a + 3 * R.dir, R.side * 11); E.man = person(E, 0xffd166, w.x, w.z, R.h); E.bx = a.x; E.bz = a.z; },
        tick(E, dt){ animPerson(E.man, game.time * 7, 0.2, true); },
        start(E, m){ m.limit = 70; m.reward = 3000; m.stage = 0; m.hold = 0; },
        upd(E, m, dt, sp){ const a = E.push;
          if (m.stage === 0){ const d = pd(a); if (d < 18 && sp < 1.6) m.hold += dt; else m.hold = 0; m.arrowTo = a;
            if (m.hold > 1.2){ m.stage = 1; say('You', '📞 Calling 108... ambulance on the way!', 'var(--cyan)'); blip(990, .1, 'triangle'); setTimeout(() => blip(1320, .12, 'triangle'), 140); }
            return d < 18 ? 'Stop next to the crash to call for help…' : `Stop next to the crash · ${Math.round(d)} m`; }
          const moved = Math.hypot(a.x - a.x0, a.z - a.z0), off = Math.abs(latOf(E.R, a));
          if (moved > 7 || off > 9.5) return win(E, m, 'Road cleared!');
          m.arrowTo = a; return `Push the broken car to the side · ${Math.min(99, Math.round(Math.max(moved / 7, (off - 2) / 7.5) * 100))}%`; },
        pay: { xp: 180, rep: 3 } },

      { id: 'racer', name: 'Street racer', tag: 'START', icon: '🏁', col: 0x5ef2ff, w: 1, accR: 9, sub: 'Drive past START to race',
        make(E){ const R = roadAhead(45, 50); if (!R) return false; E.R = R; E.dst = dest(350, 700); if (!E.dst) return false;
          const p = at(R, alongOf(R, game.player), 0), c = car(E, pick(rvPool()) || SEDAN, pick([0xff4fa3, 0xffd166, 0xc04cff]), p.x, p.z, R.h); onGrid(c, R.h); c.mode = 'goal'; c.goal = E.dst; c.ghost = true;
          E.rc = c; E.vars = { d: E.dst.n }; const s = at(R, R.a, 0); E.bx = s.x; E.bz = s.z; E.revT = 0; },
        tick(E, dt){ beside(E, dt); if ((E.revT -= dt) <= 0 && pd(E.rc) < 40){ E.revT = 0.9; blip(70 + Math.random() * 30, .18, 'sawtooth'); } },
        start(E, m){ const c = E.rc; onGrid(c, E.R.h); c.vmax = clamp(statsFor(game.player).max * 0.55, 28, 44); m.reward = 4000; m.cars.push(c); m.goal = E.dst; setObjective(E.dst, 0x5ef2ff);
          m.limit = Math.round(pd(E.dst) / 13 + 30); banner('GO!', `Race to ${E.dst.n}`, 'var(--cyan)'); },
        upd(E, m, dt){ const c = E.rc; stepRunner(c, dt); const dp = pd(m.goal), dr = Math.hypot(c.x - m.goal.x, c.z - m.goal.z);
          if (!game.onFoot && dp < 14) return win(E, m, 'You won the race!'); if (dr < 22) return { fail: L('racer', 'fail') };
          return `Race to ${m.goal.n} · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'the racer is ahead'}`; },
        pay: { xp: 220, rep: 3 } },

      { id: 'lorry', name: 'Runaway lorry', tag: 'NO BRAKES!', icon: '🚚', col: 0xffc21a, w: 0.9, accR: 26, sub: 'Get in front of it and brake gently',
        make(E){ const R = roadAhead(1, 2); if (!R) return false; const pa = alongOf(R, game.player) - 75 * R.dir; if (Math.abs(pa) > CITY - 20) return false;
          const p = at(R, pa, R.lane), c = car(E, Object.assign({}, AL_LORRY), pick([0xff7a1a, 0x2a6ad8, 0x1f9a5a, 0xd8302a, 0xffc21a]), p.x, p.z, R.h); onGrid(c, R.h); c.mode = 'goal';
          c.goal = dest(500, 1300, /Nagar|Market/) || { x: -p.x, z: -p.z }; c.vmax = 22; E.follow = c; E.lor = c; E.hornT = 0; },
        tick(E, dt){ stepRunner(E.lor, dt); if ((E.hornT -= dt) <= 0 && pd(E.lor) < 120){ E.hornT = 1.3; blip(150, .35, 'square'); setTimeout(() => blip(180, .3, 'square'), 180); } },
        start(E, m){ const c = E.lor; c.vmax = 25; m.limit = 80; m.reward = 6000; m.cars.push(c); m.slow = 0; },
        upd(E, m, dt, sp){ const c = E.lor; stepRunner(c, dt); m.arrowTo = c; const r = relTo(game.player, c), v = Math.hypot(c.vx, c.vz);
          const front = !game.onFoot && r.lf > 2 && r.lf < 11 && Math.abs(r.lr) < 3.4;
          if (front){ c.vmax = Math.max(0, c.vmax - dt * (sp < v + 1 ? 4.2 : 1.5)); if (Math.random() < dt * 8) emitSparks(c.x + Math.sin(c.h) * 3.6, 0.4, c.z + Math.cos(c.h) * 3.6, 2); }
          if ((E.hornT -= dt) <= 0){ E.hornT = 2; blip(150, .3, 'square'); }
          if (c.vmax < 3 && v < 3.5) return win(E, m, 'Lorry stopped!');
          if (Math.hypot(c.x - c.goal.x, c.z - c.goal.z) < 30) return { fail: L('lorry', 'fail') };
          return front ? `Good! Stay in front and brake gently · lorry ${spd(v)}` : `Get in FRONT of the lorry · lorry ${spd(v)} · ${Math.round(pd(c))} m`; },
        pay: { xp: 300, rep: 5 } },

      { id: 'kid', name: 'Lost kid', tag: 'LOST KID', icon: '🧒', col: 0xffd166, w: 0.9, accR: 14, sub: 'Give the kid a ride home',
        make(E){ const R = roadAhead(60, 120, true); if (!R) return false; E.dst = dest(280, 650); if (!E.dst) return false; E.vars = { d: E.dst.n };
          const p = at(R, R.a, R.side * 11); E.kid = person(E, pick([0xff4fa3, 0x5ef2ff, 0x9dff3a]), p.x, p.z, R.h + PI / 2, 0.62); E.bx = p.x; E.bz = p.z; },
        tick(E){ animPerson(E.kid, game.time * 3, 0.15, Math.sin(game.time * 2) > 0); },
        start(E, m){ m.limit = 60; m.reward = 3500; m.stage = 0; m.scared = 0; },
        onCrash(E, m, d){ if (m.stage === 1 && d.amt > 0.12 && (m.scT || 0) <= 0){ m.scared++; m.scT = 2; say('Kid', pick(['Anna, slow down! 😨', 'Ayyo! Careful! 😨', 'My tummy! 🤢']), '#ffd166'); } },
        upd(E, m, dt, sp){ m.scT = (m.scT || 0) - dt;
          if (m.stage === 0){ const d = pd(E.kid.position); m.arrowTo = { x: E.kid.position.x, z: E.kid.position.z };
            if (d < 12.5 && sp < 3 && !game.onFoot){ m.stage = 1; E.kid.visible = false; m.t = 0; m.limit = Math.round(pd(E.dst) / 11 + 45); m.arrowTo = null; setObjective(E.dst, 0xffd166); say('Kid', `Home is near ${E.dst.n}. Drive slowly please! 🙏`, '#ffd166'); blip(990, .12, 'triangle'); }
            return d < 16 ? 'Stop next to the kid' : `Pick up the kid · ${Math.round(d)} m`; }
          const d = pd(E.dst);
          if (!game.onFoot && d < 12 && sp < 4){ m.reward = Math.max(1000, 3500 - m.scared * 600); return win(E, m, m.scared ? 'Home safe (a bit bumpy!)' : 'Home safe and smooth!'); }
          return `Take the kid home to ${E.dst.n} · ${Math.round(d)} m${m.scared ? ' · bumps: ' + m.scared : ''}`; },
        pay: { xp: 200, rep: 4 } },

      { id: 'wedding', name: 'Wedding procession', tag: 'WEDDING', icon: '💐', col: 0xff4fa3, w: 0.8, accR: 30, sub: 'Escort them slowly from behind',
        make(E){ const R = roadAhead(55, 80); if (!R) return false; if (Math.abs(R.a + R.dir * 90) > CITY) return false; E.R = R; E.a = R.a; E.walk = [];
          const cols = [0xd81b60, 0xffd166, 0xff8f00, 0x9dff3a, 0x5ef2ff, 0xffffff, 0xc04cff];
          for (let i = 0; i < 7; i++){ const lat = (i % 3 - 1) * 2.2 + R.lane * 0.4, back = Math.floor(i / 3) * 2.4; const p = at(R, E.a - back * R.dir, lat); E.walk.push({ m: person(E, cols[i], p.x, p.z, R.h), lat, back, ph: Math.random() * 6 }); }
          const dr = prop(E, drumGeo(), null, 0, 0, 0, 1.0); E.drum = dr; E.walk[1].m.add(dr); E.keep = [dr]; dr.position.set(0, 1.0, 0.35); dr.rotation.y = 0;
          E.arch = prop(E, archGeo(), null, 0, 0, R.h); E.beatT = 0; E.follow = E.walk[0].m.position; },
        tick(E, dt){ const R = E.R; if (Math.abs(E.a + R.dir * 3) < CITY - 6) E.a += R.dir * 1.4 * dt;
          for (const w of E.walk){ const p = at(R, E.a - w.back * R.dir, w.lat); w.m.position.set(p.x, Math.abs(Math.sin(game.time * 5 + w.ph)) * 0.12, p.z); w.m.rotation.y = R.h + Math.sin(game.time * 2 + w.ph) * 0.4; animPerson(w.m, game.time * 5 + w.ph, 0.5, w.lat > 1 && Math.sin(game.time * 3 + w.ph) > 0.2); }
          const p = at(R, E.a + 2.5 * R.dir, 0); E.arch.position.set(p.x, 0, p.z);
          if ((E.beatT -= dt) <= 0 && pd(E.walk[0].m.position) < 70){ E.beatT = 0.42; blip(Math.random() < 0.3 ? 220 : 110, .07, 'triangle'); } },
        start(E, m){ m.limit = 50; m.reward = 3000; m.need = 30; m.ok = 0; },
        upd(E, m, dt, sp){ const R = E.R, gA = E.a - 4.8 * R.dir, pA = alongOf(R, game.player), behind = (gA - pA) * R.dir;
          for (const w of E.walk) if (Math.hypot(w.m.position.x - game.player.x, w.m.position.z - game.player.z) < 2.6 && sp > 1.2) return { fail: L('wedding', 'fail') };
          if (behind < -2 && Math.abs(latOf(R, game.player)) < 9) return { fail: 'You cut through the wedding! Paati is angry 😤' };
          if (pd(E.walk[0].m.position) > 90) return { fail: 'You left the party 😢' };
          const good = behind > 4 && behind < 38 && sp < 6.5; if (good) m.ok += dt;
          if (m.ok >= m.need) return win(E, m, 'Wedding escorted!');
          m.arrowTo = null; return good ? `Escorting nicely… ${Math.ceil(m.need - m.ok)} s · stay slow` : sp >= 6.5 ? `Too fast! Under ${spd(6.5)} behind the band` : `Drive slowly behind the band · ${Math.ceil(m.need - m.ok)} s left`; },
        pay: { xp: 200, rep: 4 } },

      { id: 'taxi', name: 'Passenger in a hurry', tag: 'TAXI?', icon: '🧳', col: 0xffd166, w: 0.9, accR: 14, sub: 'Give them a fast ride',
        make(E){ const R = roadAhead(60, 120, true); if (!R) return false; E.dst = dest(380, 800, /Station|Hospital/); if (!E.dst) return false; E.vars = { d: E.dst.n };
          const p = at(R, R.a, R.side * 11); E.pax = person(E, pick([0x2a6ad8, 0xffffff, 0x8e24aa]), p.x, p.z, R.h + PI / 2); E.bx = p.x; E.bz = p.z; },
        tick(E){ animPerson(E.pax, game.time * 6, 0.1, true); },
        start(E, m){ m.limit = 60; m.reward = 2500; m.stage = 0; },
        upd(E, m, dt, sp){
          if (m.stage === 0){ const d = pd(E.pax.position); m.arrowTo = { x: E.pax.position.x, z: E.pax.position.z };
            if (d < 12.5 && sp < 3 && !game.onFoot){ m.stage = 1; E.pax.visible = false; m.t = 0; m.limit = Math.round(pd(E.dst) / 14 + 22); m.arrowTo = null; setObjective(E.dst, 0xffd166); say('Passenger', `${E.dst.n}! Fast fast! ⏰`, '#ffd166'); blip(990, .12, 'triangle'); }
            return d < 16 ? 'Stop next to the passenger' : `Pick up the passenger · ${Math.round(d)} m`; }
          const d = pd(E.dst);
          if (!game.onFoot && d < 12 && sp < 5){ m.reward = Math.round((2500 + Math.max(0, m.limit - m.t) * 80) / 50) * 50; return win(E, m, `${Math.round(m.limit - m.t)} s to spare`); }
          return `Rush to ${E.dst.n} · ${Math.round(d)} m`; },
        pay: { xp: 180, rep: 2 } },

      { id: 'flood', name: 'Burst water pipe', tag: 'FLOOD', icon: '💦', col: 0x5ec8ff, w: 0.9, accR: 40, sub: `Cross the water slowly`,
        make(E){ const R = roadAhead(70, 130, true); if (!R) return false; E.R = R; const c = at(R, R.a, 0); E.cx = c.x; E.cz = c.z; E.bx = c.x; E.bz = c.z;
          const w = new THREE.Mesh(geo('water', () => new THREE.CircleGeometry(8.5, 32).rotateX(-PI / 2)), waterMat); w.position.set(c.x, 0.06, c.z); E.grp.add(w);
          const j = at(R, R.a + 2 * R.dir, R.side * 9.5); E.jet = new THREE.Mesh(geo('jet', () => new THREE.CylinderGeometry(0.12, 0.55, 5, 8, 1, true).translate(0, 2.5, 0)), jetMat); E.jet.position.set(j.x, 0, j.z); E.grp.add(E.jet); E.jx = j.x; E.jz = j.z;
          E.folk = []; for (let i = 0; i < 3; i++){ const p = at(R, R.a - (i - 1) * 2.2, R.side * 12); E.folk.push(person(E, pick([0xd81b60, 0x1565c0, 0xfdd835]), p.x, p.z, R.h + (R.side > 0 ? -PI / 2 : PI / 2))); } E.sprT = 0; },
        tick(E, dt){ E.jet.scale.set(1, 0.85 + Math.sin(game.time * 9) * 0.15, 1); if ((E.sprT -= dt) <= 0 && pd(E) < 160){ E.sprT = 0.18; puff(E.jx, 4.6, E.jz, 0xdff4ff, -1.2, 2.2); } },
        start(E, m){ m.limit = 45; m.reward = 1500; m.lim = 6.2; m.inW = false; m.max = 0; m.was = false; },
        upd(E, m, dt, sp){ const d = Math.hypot(game.player.x - E.cx, game.player.z - E.cz), inW = d < 8.6 && !game.onFoot;
          if (inW){ m.was = true; m.max = Math.max(m.max, sp); const k = Math.exp(-0.9 * dt); game.player.vx *= k; game.player.vz *= k; if (sp > 2 && Math.random() < dt * 10) puff(game.player.x, 0.3, game.player.z, 0xdff4ff, 1.5, 1.6);
            if (sp > m.lim + 1.5){ for (let i = 0; i < 4; i++) puff(game.player.x + rnd(-2, 2), 0.5, game.player.z + rnd(-2, 2), 0xdff4ff, 3, 3); return { fail: L('flood', 'fail') }; } }
          if (m.was && !inW && d > 9) return m.max <= m.lim + 1.5 ? win(E, m, 'Nobody got wet!') : { fail: L('flood', 'fail') };
          m.arrowTo = d > 20 ? { x: E.cx, z: E.cz } : null;
          return inW ? `Slowly… ${spd(sp)} (keep under ${spd(m.lim)})` : `Cross the flooded road under ${spd(m.lim)} · ${Math.round(d)} m`; },
        pay: { xp: 120, rep: 3 } },

      { id: 'cows', name: 'Cows crossing', tag: 'COWS!', icon: '🐄', col: 0xf2ede4, w: 0.9, accR: 45, sub: 'Wait for the herd to cross',
        make(E){ const R = roadAhead(55, 95, true); if (!R) return false; E.R = R; E.cows = [];
          for (let i = 0; i < 5; i++){ const col = pick([0xf2ede4, 0xf2ede4, 0x8a5a3a, 0x3a2a24]), m = prop(E, cowGeo(col), null, 0, 0, 0); E.cows.push({ m, a: R.a + rnd(-5, 5), lat: -R.side * (10 + rnd(0, 1.5)), sp: rnd(1.0, 1.3), wait: i * 1.8 }); }
          const h = at(R, R.a + 6 * R.dir, -R.side * 12); E.herder = person(E, 0xffffff, h.x, h.z, R.h); const c = at(R, R.a, 0); E.bx = c.x; E.bz = c.z; E.cx = c.x; E.cz = c.z; },
        tick(E, dt){ const R = E.R; let n = 0;
          for (const C of E.cows){ if ((C.wait -= dt) > 0){} else if (C.lat * R.side < 10) C.lat += R.side * C.sp * dt; else n++; const p = at(R, C.a, C.lat); C.m.position.set(p.x, 0, p.z); C.m.rotation.y = R.alongX ? (R.side > 0 ? 0 : PI) : (R.side > 0 ? PI / 2 : -PI / 2); C.m.rotation.z = Math.sin(game.time * 4 + C.a) * 0.03; }
          E.done = n === E.cows.length; animPerson(E.herder, game.time * 4, 0.2, true); },
        start(E, m){ m.limit = 60; m.reward = 1200; },
        upd(E, m, dt, sp){ const R = E.R;
          for (const C of E.cows) if (Math.hypot(C.m.position.x - game.player.x, C.m.position.z - game.player.z) < 2.9 && sp > 1.5){ blip(110, .5, 'sawtooth'); return { fail: L('cows', 'fail') }; }
          if (E.done) return win(E, m, 'Patient driver!');
          const past = (alongOf(R, game.player) - R.a) * R.dir;
          if (past > 4 && Math.abs(latOf(R, game.player)) < 10) return { fail: 'You squeezed past the cows! Not cool 🐄' };
          m.arrowTo = null;
          return `Wait for the cows to cross · ${E.cows.filter(C => C.lat * R.side >= 10).length} / ${E.cows.length} across`; },
        pay: { xp: 120, rep: 3 } },

      { id: 'vip', name: 'VIP convoy', tag: 'VIP', icon: '🕶️', col: 0xc04cff, w: 0.8, accR: 40, sub: 'Follow at a safe distance, don\'t cut through',
        make(E){ const R = roadAhead(60, 80); if (!R) return false; E.R = R; const spec = TRAFFIC_SPECS.find(s => s.id === 'suv') || SEDAN;
          const p = at(R, R.a, R.lane), lead = car(E, spec, 0x111114, p.x, p.z, R.h); onGrid(lead, R.h); lead.mode = 'goal'; lead.goal = dest(500, 1300) || { x: -p.x, z: -p.z }; lead.vmax = 12; E.lead = lead;
          E.trail = []; for (let k = 40; k >= 0; k--){ const q = at(R, R.a - k * 1.0 * R.dir, R.lane); E.trail.push({ x: q.x, z: q.z, h: R.h }); }
          E.fol = [1, 2].map(i => car(E, spec, 0x111114, p.x, p.z, R.h));
          E.lights = lightMat.map((mt, i) => { const l = new THREE.Mesh(geo('lt', () => new THREE.BoxGeometry(0.35, 0.18, 0.35)), mt); l.position.set(i ? 0.3 : -0.3, 2.05, 0.2); lead.mesh.add(l); return l; });
          E.keep = E.lights; E.follow = E.fol[1]; this.place(E, 0); },
        place(E, dt){ const T = E.trail, L0 = E.lead; const last = T[T.length - 1]; if (Math.hypot(L0.x - last.x, L0.z - last.z) > 1){ T.push({ x: L0.x, z: L0.z, h: L0.h }); if (T.length > 120) T.shift(); }
          E.fol.forEach((c, i) => { let need = 9 * (i + 1), j = T.length - 1; while (j > 0 && need > 0){ need -= Math.hypot(T[j].x - T[j - 1].x, T[j].z - T[j - 1].z); j--; }
            const q = T[j], ox = c.x, oz = c.z; c.x = q.x; c.z = q.z; c.h = q.h; if (dt > 0){ c.vx = (c.x - ox) / dt; c.vz = (c.z - oz) / dt; } syncMesh(c); });
          const on = Math.sin(game.time * 14) > 0; E.lights[0].visible = on; E.lights[1].visible = !on; },
        tick(E, dt){ stepRunner(E.lead, dt); this.place(E, dt); },
        start(E, m){ m.limit = 50; m.reward = 3500; m.need = 25; m.ok = 0; m.cars.push(E.lead, ...E.fol); m.onHit = m => { m.hitCar = true; }; E.lead.vmax = 14; },
        upd(E, m, dt, sp){ stepRunner(E.lead, dt); this.place(E, dt); if (m.hitCar) return { fail: L('vip', 'fail') };
          for (const c of E.cars) if (pd(c) < 4.2) return { fail: L('vip', 'fail') };
          const r = relTo(game.player, E.lead); if (r.lf > -3 && Math.abs(r.lr) < 14 && pd(E.lead) < 30) return { fail: 'You overtook the VIP! Security is NOT happy 😬' };
          const d = pd(E.fol[1]), good = d > 9 && d < 45; if (good) m.ok += dt;
          if (m.ok >= m.need) return win(E, m, 'Safe escort!');
          if (d > 160) return { fail: 'You lost the convoy' };
          m.arrowTo = E.fol[1]; return good ? `Good distance… ${Math.ceil(m.need - m.ok)} s` : d <= 9 ? 'Too close! Drop back a little' : `Catch up behind the convoy · ${Math.round(d)} m`; },
        pay: { xp: 200, rep: 4 } },

      { id: 'dare', name: 'Stunt dare', tag: 'DARE!', icon: '📱', col: 0xff4fa3, w: 0.9, accR: 55, sub: 'Jump the ramp faster than 50 km/h',
        make(E){ const R = roadAhead(80, 140, true); if (!R) return false; makeRamp(E, R, R.a, R.lane);
          E.teens = []; for (let i = 0; i < 3; i++){ const p = at(R, R.a + (i - 1) * 2 + 8 * R.dir, R.side * 11.5); E.teens.push(person(E, pick([0xff4fa3, 0x5ef2ff, 0x1a1a22, 0x9dff3a]), p.x, p.z, R.h + (R.side > 0 ? -PI / 2 : PI / 2))); } },
        tick(E){ E.teens.forEach((t, i) => animPerson(t, game.time * 5 + i, 0.15, i !== 1)); },
        start(E, m){ m.limit = 40; m.reward = 2500; m.best = 0; },
        upd(E, m){ m.best = Math.max(m.best, game.airT); m.arrowTo = game.airT > 0 ? null : { x: E.rpX, z: E.rpZ };
          if (game.airT === 0 && m.best >= 0.9){ try { phPost('trick', { x: 'ramp jump' }); } catch (e){} return win(E, m, `${m.best.toFixed(1)} s of air!`); }
          if (m.t > m.limit - 0.3) return { fail: L('dare', 'fail') };
          return game.airT > 0 ? `Flying! ${game.airT.toFixed(1)} s` : `Jump the ramp (over ${spd(14)}) · best ${m.best.toFixed(1)} s / 0.9 s`; },
        pay: { xp: 200, rep: 3 } },

      { id: 'food', name: 'Food boxes fell', tag: 'FOOD!', icon: '🍛', col: 0xff7a1a, w: 0.9, accR: 26, sub: 'Pick up the food boxes',
        make(E){ const R = roadAhead(55, 90); if (!R) return false; if (Math.abs(R.a + R.dir * 70) > CITY) return false; E.R = R; const b = at(R, R.a, R.side * 9.5);
          E.scoot = prop(E, scooterGeo(), null, b.x, b.z, R.h + 0.4); E.scoot.rotation.order = 'YXZ'; E.scoot.rotation.z = 1.35; E.scoot.position.y = 0.32;
          const r = at(R, R.a - 2 * R.dir, R.side * 11.5); E.rider = person(E, 0xff7a1a, r.x, r.z, R.h + PI / 2); E.bx = b.x; E.bz = b.z;
          E.boxes = []; for (let i = 0; i < 4; i++){ const p = at(R, R.a + (12 + i * 12 + rnd(-3, 3)) * R.dir, rnd(-6.5, 6.5)); E.boxes.push(prop(E, parcelGeo(), null, p.x, p.z, rnd(0, TAU))); } },
        tick(E){ animPerson(E.rider, game.time * 6, 0.12, true); for (const b of E.boxes) if (b.visible) b.position.y = 0.05 + Math.abs(Math.sin(game.time * 3 + b.position.x)) * 0.08; },
        start(E, m){ m.limit = 60; m.reward = 2000; m.got = 0; },
        upd(E, m, dt, sp){
          for (const b of E.boxes) if (b.visible && Math.hypot(b.position.x - game.player.x, b.position.z - game.player.z) < 3.8 && !game.onFoot){ b.visible = false; m.got++; blip(900 + m.got * 120, .1, 'triangle'); }
          const left = E.boxes.filter(b => b.visible);
          if (left.length){ let n = left[0], bd = 1e9; for (const b of left){ const d = pd(b.position); if (d < bd){ bd = d; n = b; } } m.arrowTo = { x: n.position.x, z: n.position.z }; return `Pick up the food boxes · ${m.got} / ${E.boxes.length}`; }
          const d = pd(E.rider.position); m.arrowTo = { x: E.rider.position.x, z: E.rider.position.z };
          if (d < 11 && sp < 4) return win(E, m, 'All food saved!');
          return `Bring the boxes back to the rider · ${Math.round(d)} m`; },
        pay: { xp: 160, rep: 3 } },

      { id: 'rival', name: 'Vroom Velu', tag: 'START', icon: '💚', col: VELU.col, w: 0, accR: 9, rival: true, sub: 'Your rival wants a contest',
        make(E){ const kind = E.kind || rvKind(); E.kind = kind; const R = roadAhead(45, 50, kind !== 'race' && kind !== 'final'); if (!R) return false; E.R = R;
          if (kind === 'race' || kind === 'final'){ E.dst = kind === 'final' ? dest(650, 1400) : dest(400, 800); if (!E.dst) return false; }
          const p = at(R, alongOf(R, game.player), 0), c = car(E, rvSpec(), VELU.col, p.x, p.z, R.h); onGrid(c, R.h); c.mode = 'goal'; c.goal = E.dst || { x: -p.x, z: -p.z }; c.ghost = true;
          c.label = makeLabel('VELU', VELU.css, 5); scene.add(c.label); E.objs.push(c.label); E.rc = c; E.revT = 0;
          if (kind === 'jump') makeRamp(E, R, R.a + 40 * R.dir, R.lane);
          const s = at(R, R.a, 0); E.bx = s.x; E.bz = s.z;
          E.name = kind === 'final' ? 'Settle it with Velu' : kind === 'race' ? 'Velu: race' : kind === 'drift' ? 'Velu: drift battle' : 'Velu: jump contest';
          E.subTxt = kind === 'race' || kind === 'final' ? `Race to ${E.dst.n} · drive past START` : kind === 'drift' ? `Beat ${rvNeed('drift').toLocaleString('en-IN')} drift points · drive past START` : `Beat ${rvNeed('jump')} s of air · drive past START`; },
        tick(E, dt){ const c = E.rc; beside(E, dt); c.label.position.set(c.x, 3.6, c.z);
          if ((E.revT -= dt) <= 0 && pd(c) < 40){ E.revT = 0.8; blip(80 + Math.random() * 30, .2, 'sawtooth'); } },
        start(E, m){ const c = E.rc, k = E.kind, R = A().rv; onGrid(c, E.R.h); m.cars.push(c); R.met = 1; R.ch = A().days;
          m.title = `💚 ${E.name}`;
          if (k === 'race' || k === 'final'){ c.vmax = rvSpeed(k === 'final' ? 4 : 0); m.goal = E.dst; setObjective(E.dst, VELU.col); m.limit = Math.round(pd(E.dst) / 13 + 30); m.reward = k === 'final' ? 50000 : 5000 + Math.min(R.r, 8) * 1000; banner('GO!', `Beat Velu to ${E.dst.n}`, VELU.css); }
          else { c.vmax = 0; m.limit = 45; m.need = rvNeed(k); m.count = 0; m.last = 0; m.best = 0; m.reward = 4000 + Math.min(R.r, 8) * 800;
            banner(k === 'drift' ? 'DRIFT BATTLE!' : 'JUMP CONTEST!', k === 'drift' ? `Velu scored ${m.need.toLocaleString('en-IN')}. Beat it in 45 s!` : `Velu flew ${m.need} s. Beat it in 45 s!`, VELU.css); }
          say(VELU.name, k === 'final' ? 'This is it. Winner is King of Chennai roads! 👑' : pick(['Ready... steady... VROOM! 💚', 'Don\'t cry when you lose! 😜', 'My ' + VELU.car + ' is faster today 😏']), VELU.css); },
        upd(E, m, dt){ const c = E.rc, k = E.kind; stepRunner(c, dt); c.label.position.set(c.x, 3.6, c.z);
          if (k === 'race' || k === 'final'){ const dp = pd(m.goal), dr = Math.hypot(c.x - m.goal.x, c.z - m.goal.z);
            if (!game.onFoot && dp < 14) return win(E, m, k === 'final' ? 'YOU ARE THE KING OF CHENNAI ROADS! 👑' : 'You beat Velu!'); if (dr < 22) return { fail: 'Velu got there first! 😜' };
            return `Race Velu to ${m.goal.n} · ${Math.round(dp)} m · ${dp < dr ? 'you are ahead!' : 'Velu is ahead'}`; }
          if (k === 'drift'){ if (game.drift.on && inCar() && game.drift.pts > m.last) m.count += game.drift.pts - m.last; m.last = game.drift.on ? game.drift.pts : 0;
            if (m.count >= m.need) return win(E, m, 'You out-drifted Velu!'); if (m.t > m.limit - 0.3) return { fail: `Velu wins · ${m.need.toLocaleString('en-IN')} vs ${Math.round(m.count).toLocaleString('en-IN')}` };
            return `Your drift ${Math.round(m.count).toLocaleString('en-IN')} · Velu ${m.need.toLocaleString('en-IN')} · hold Space and slide!`; }
          m.best = Math.max(m.best, game.airT); m.arrowTo = game.airT > 0 ? null : { x: E.rpX, z: E.rpZ };
          if (game.airT === 0 && m.best > m.need) return win(E, m, `${m.best.toFixed(2)} s beats Velu's ${m.need} s!`);
          if (m.t > m.limit - 0.3) return { fail: `Velu wins · ${m.need} s vs ${m.best.toFixed(2)} s` };
          return `Jump the ramp! Your best ${m.best.toFixed(2)} s · Velu ${m.need} s`; },
        pay: { xp: 300, rep: 5 } },
    ];
    const KIND = {}; for (const K of KINDS) KIND[K.id] = K;
    // a kick ramp on the road (it joins the game's own ramps while the event lasts)
    function makeRamp(E, R, a, off){ const p = at(R, a, off), m = prop(E, kickGeo(), null, p.x, p.z, R.alongX ? PI / 2 : 0); m.receiveShadow = true;
      E.ramp = { kind: 'kick', x: p.x, z: p.z, ax: R.alongX ? 'x' : 'z', cd: 0 }; ramps.push(E.ramp); E.bx = p.x; E.bz = p.z; E.rpX = p.x; E.rpZ = p.z; }

    // ---------- starting, accepting, finishing ----------
    function offer(K, opt){
      const E = Object.assign({ K, id: K.id, phase: 'offer', t: 0, grp: new THREE.Group(), objs: [], cars: [] }, opt || {});
      scene.add(E.grp);
      let ok = false; try { ok = K.make(E) !== false; } catch (e){ console.warn('AL event', K.id, e); }
      if (!ok){ cleanup(E); return false; }
      E.solid = E.cars.filter(c => !c.ghost);
      if (E.bx === undefined){ const f = E.follow; E.bx = f ? f.x : game.player.x; E.bz = f ? f.z : game.player.z; }
      E.beacon = makeBeacon(K.col, K.tag); E.beacon.position.set(E.bx, 0, E.bz);
      AL.ev = E; AL.recent.unshift(K.id); AL.recent.length = Math.min(AL.recent.length, 4);
      const nm = E.name || K.name, sub = E.subTxt || K.sub + (K.accR < 20 ? ' · drive into it or stop and press F' : '');
      banner(`${K.icon} ${nm}`, sub, css(K.col), 2); blip(1180, .08, 'triangle'); setTimeout(() => blip(1480, .1, 'triangle'), 110);
      if (K.rival) setTimeout(() => say(VELU.name, rvLine(RV_HI), VELU.css), 900);
      else setTimeout(() => say(LINES[K.id].who, L(K.id, 'hi', E.vars)), 900);
      gameEvent('alOffer', { id: K.id });
      return true;
    }
    function accept(){
      const E = AL.ev; if (!E || E.phase !== 'offer' || game.mission) return;
      const K = E.K; E.phase = 'run';
      const m = game.mission = { g: AL_G, type: 'alEv', alE: E, noHeat: true, t: 0, count: 0, limit: 60, reward: 1000, cars: [], title: `${K.icon} ${E.name || K.name}`, upd: (m, dt, sp) => K.upd.call(K, E, m, dt, sp) };
      E.m = m;
      objMarker.visible = false; $('missionBox').hidden = false; $('mTitle').textContent = m.title;
      if (E.beacon){ freeObj(E.beacon); E.beacon = null; }
      K.start.call(K, E, m); E.solid = E.cars.filter(c => !c.ghost && !m.cars.includes(c));
      blip(880, .12, 'triangle'); gameEvent('alAccept', { id: K.id });
    }
    function win(E, m, msg){
      const K = E.K, P = K.pay, S = A(); m.arrowTo = null; E.won = true;
      let rep = P.rep;
      if (K.rival){ const R = S.rv; R.w++; R.r++; if (E.kind === 'final'){ R.fin = 1; rep += 20; } }
      S.rep += rep; addXP(P.xp, E.name || K.name); ST.alWins = ST.alWins + 1;
      persist(); endMission(true, `${msg} · +${rep} respect`);
      return '';
    }
    function finish(E){
      const K = E.K, S = A(), st = S.st[K.id] || (S.st[K.id] = [0, 0, 0]);
      if (E.phase === 'run'){ if (E.won) st[0]++; else st[1]++; }
      else st[2]++;
      if (E.phase === 'run'){
        if (E.won){ blip(1320, .2, 'triangle'); if (!K.rival) setTimeout(() => say(LINES[K.id].who, L(K.id, 'win')), 1200); }
        else if (!K.rival && LINES[K.id].fail) setTimeout(() => say(LINES[K.id].who, L(K.id, 'fail')), 1200);
        if (K.rival) rivalAfter(E);
        gameEvent('alDone', { id: K.id, ok: !!E.won });
      }
      persist(); cleanup(E); if (AL.ev === E) AL.ev = null;
      AL.next = rnd(45, 120);
    }
    function cleanup(E){
      const i = E.ramp ? ramps.indexOf(E.ramp) : -1; if (i >= 0) ramps.splice(i, 1);
      if (E.grp.parent) scene.remove(E.grp);
      for (const o of E.keep || []) if (o.parent) o.parent.remove(o);
      const roots = [E.beacon, ...E.objs, ...E.cars.map(c => c.mesh)].filter(Boolean); if (roots.length) freeObj(...roots);
      E.beacon = null; E.objs.length = 0; E.cars.length = 0; E.solid = []; AL_SOLID.length = 0;
    }
    function cancel(why){ const E = AL.ev; if (!E) return; if (E.phase === 'run' && game.mission === E.m) endMission(false, why || ''); finish(E); }

    // ---------- Velu between contests: texts, taunts, the daily challenge ----------
    function rivalAfter(E){
      const R = A().rv;
      if (E.won){ const fin = E.kind === 'final'; if (!fin && R.w > 0 && R.w % 2 === 0) setTimeout(() => phText('velu', `New upgrade! My ${VELU.car} is now ${rvMk()} 🔧💚`), 9000);
        setTimeout(() => phText('velu', fin ? 'Okay okay, you\'re the King 👑 Friends? Let\'s get kaapi at Marina sometime 🤝' : R.w === 5 ? 'FIVE wins?! That\'s it. Tomorrow we settle it. One final race 👑' : rvLine(RV_LOSE), { rep: ['😎', 'Anytime!'] }), 4000); }
      else { R.l++; setTimeout(() => phText('velu', rvLine(RV_WIN), { rep: ['Rematch tomorrow! 😤', 'You got lucky'] }), 4000); }
      persist();
    }
    function rivalText(){
      const R = A().rv, k = rvKind(); R.ch = A().days; AL.rvKind = k; AL.rvWait = 150;
      phText('velu', pick(RV_TXT[k]).replace('{car}', VELU.car), { alCh: 1, rep: ['Bring it on! 🏁', 'Not today'], ans: ['Ha! I\'m coming to find you 😎', PH_PEOPLE.velu.no] });
      persist();
    }
    wrap('phReply', phReply0 => function(id, k){
      const m = phData().msgs.find(x => x.id === id), fresh = m && m.done === undefined; phReply0(id, k);
      if (fresh && m.alCh && m.done === k){ if (k === 0){ AL.rvGo = 1; AL.rvWait = 0; } else { AL.rvWait = 0; AL.rvGo = 0; } }
    });

    // ---------- the director ----------
    function choose(){
      const opts = KINDS.filter(K => K.w > 0 && !AL.recent.slice(0, 3).includes(K.id));
      let tot = 0; for (const K of opts) tot += K.w; let r = Math.random() * tot;
      for (const K of opts){ r -= K.w; if (r <= 0) return K; } return opts[0];
    }
    function tryRival(kind){ return offer(KIND.rival, { kind: kind || AL.rvKind || rvKind() }); }
    onHook('play', (dt, sp) => {
      if (!game.save) return;
      const S = A();
      if (AL.lastDayT >= 0 && game.dayT < AL.lastDayT - 0.5){ S.days++; persist(); } AL.lastDayT = game.dayT;
      puffTick(dt);
      const E = AL.ev;
      AL_SOLID.length = 0;
      if (E){
        E.t += dt;
        for (const c of E.solid) AL_SOLID.push(c);
        for (const c of E.cars) if (c.loose && (c.vx || c.vz)){ c.x += c.vx * dt; c.z += c.vz * dt; const k = Math.exp(-2.6 * dt); c.vx *= k; c.vz *= k; if (Math.abs(c.vx) + Math.abs(c.vz) < 0.05) c.vx = c.vz = 0; collideWorld(c); syncMesh(c); }
        if (E.phase === 'run'){ if (game.mission !== E.m){ finish(E); return; } if (E.K.tick && E.K.id !== 'racer' && E.K.id !== 'rival' && E.K.id !== 'robbery' && E.K.id !== 'lorry' && E.K.id !== 'vip') E.K.tick.call(E.K, E, dt, sp);
          if (E.smk && Math.random() < dt * 5) puff(E.smk.x + rnd(-0.5, 0.5), 1.2, E.smk.z + rnd(-0.5, 0.5), 0x6a6a70, 1.6, 2.5); return; }
        if (!keepOk()){ finish(E); return; }
        if (E.K.tick) E.K.tick.call(E.K, E, dt, sp);
        if (E.smk && Math.random() < dt * 5) puff(E.smk.x + rnd(-0.5, 0.5), 1.2, E.smk.z + rnd(-0.5, 0.5), 0x6a6a70, 1.6, 2.5);
        if (E.follow){ E.bx = E.follow.x; E.bz = E.follow.z; }
        const b = E.beacon; if (b){ b.position.set(E.bx, 0, E.bz); b.userData.ring.rotation.z += dt * 2; const s = 1 + Math.sin(game.time * 6) * 0.08; b.userData.ring.scale.set(s, s, 1); }
        const d = Math.hypot(game.player.x - E.bx, game.player.z - E.bz);
        if (inCar() && E.t > 0.6 && d < E.K.accR){ accept(); return; }
        if (d > 260 || E.t > 50 || (E.K.rival || E.K.id === 'racer') && pd(E.rc) > 140){ if (E.K.rival) setTimeout(() => phText('velu', 'You ran away?! 🐔 Hahaha. Next time!'), 2500); finish(E); }
        return;
      }
      if (!spawnOk()) return;
      if ((AL.retry -= dt) > 0) return;
      // Velu: once per in-game day he texts you or turns up
      const R = S.rv;
      if (AL.rvGo){ AL.rvGo = 0; if (!tryRival()) AL.retry = 3, AL.rvGo = 1; return; }
      if (AL.rvWait > 0 && (AL.rvWait -= dt) <= 0){ if (!tryRival()) AL.rvWait = 3; return; }
      if (R.ch !== S.days && sp > 3 && (AL.rvT -= dt) <= 0){ AL.rvT = rnd(50, 120);
        if (!R.met || Math.random() < 0.5){ R.ch = S.days; if (!tryRival()){ R.ch = -1; AL.retry = 4; AL.rvT = 4; } } else rivalText(); return; }
      // everyday surprises: only while you're really driving, slower when the police are after you
      if (sp < 2) return;
      AL.next -= dt * (game.heat > 0 ? 0.3 : (game.drift.on || game.airT > 0 ? 0.5 : 1));
      if (AL.next > 0) return;
      const K = choose(); if (!K || !offer(K)) AL.retry = 3; else AL.next = rnd(45, 120);
    });
    onHook('event', (type, d) => {
      const E = AL.ev; if (!E || E.phase !== 'run') return;
      if (type === 'mission' && game.mission === E.m && !d.ok) E.won = false;
      if (type === 'crash' && E.K.onCrash) E.K.onCrash(E, E.m, d);
    });
    onHook('start', () => { const E = AL.ev; if (E && E.phase === 'offer') finish(E); });
    MARK_FINDERS.push((speed, f) => {
      const E = AL.ev; if (!E || E.phase !== 'offer') return null;
      const d = Math.hypot(f.x - E.bx, f.z - E.bz), near = E.K.rival || E.K.id === 'racer' ? pd(E.rc) < 24 : d < 60;
      return near ? { label: `${E.K.icon} ${E.K.rival ? 'Accept Velu\'s challenge' : 'Help: ' + (E.name || E.K.name)}`, go: accept } : null;
    });

    // ---------- menu: on/off and the street log ----------
    const onBtn = $('alOnBtn'), logBtn = $('alLogBtn');
    const onLabel = () => { if (onBtn) onBtn.textContent = 'Street surprises: ' + (AL.on ? 'On' : 'Off'); };
    if (onBtn) onBtn.onclick = () => { AL.on = !AL.on; store.set('roadRiot.surprises', AL.on ? 'on' : 'off'); onLabel(); blip(660, .05, 'triangle'); if (!AL.on) cancel(); };
    onLabel();
    function logOpen(){
      const S = A(), R = S.rv, rows = KINDS.filter(K => !K.rival).map(K => { const s = S.st[K.id] || [0, 0, 0]; return `<div class="alRow"><span>${K.icon} ${K.name}</span><b>${s[0]}</b><i>${s[1]}</i><em>${s[2]}</em></div>`; }).join('');
      const tot = KINDS.reduce((a, K) => a + ((S.st[K.id] || [0])[0]), 0);
      $('alLogBody').innerHTML = `<div class="alRep"><b>${S.rep}</b> respect · <b>${tot}</b> people helped</div>`
        + `<div class="alRow alHead"><span>Surprise</span><b>won</b><i>lost</i><em>missed</em></div>${rows}`
        + `<div class="alRv"><div class="alAv">V</div><div><b style="color:${VELU.css}">${VELU.name}</b><small>${R.met ? `Your rival · ${VELU.car} ${rvMk()} · level ${1 + Math.min(R.r, 8)}` : 'Someone is watching you drive… 👀'}</small>`
        + `<span>You ${R.w} – ${R.l} Velu${R.fin ? ' · 👑 You settled it!' : R.w >= 5 ? ' · final race waiting!' : ` · ${Math.max(0, 5 - R.w)} more wins to the final race`}</span></div></div>`;
      $('alLog').hidden = false;
    }
    if (logBtn) logBtn.onclick = () => { logOpen(); blip(660, .05, 'triangle'); };
    const closeBtn = $('alLogClose'); if (closeBtn) closeBtn.onclick = () => { $('alLog').hidden = true; };

    return { AL, A, KINDS, KIND, why: () => ({ keep: keepOk(), spawn: spawnOk(), racing: racing(), heat: game.heat, cine: cine.active, ph: PH.open, loop: !!game.loopRun, foot: game.onFoot, plane: !!game.inPlane, city: inCity(game.player.x, game.player.z), y: game.player.y }), force: (id, opt) => { if (AL.ev) cancel(); return offer(KIND[id], opt); }, accept, cancel, rivalText, tryRival, logOpen, get ev(){ return AL.ev; }, landmarks, VELU, rvNeed, rvSpeed };
  })();
  /* ===== /AL ===== */
}
