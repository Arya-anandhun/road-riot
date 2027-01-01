// @ts-nocheck — same style as the game code around it
// Things to do with the Storm Hawk jet: ring races, landings scored out of 100, a low-flying run, and the HANGAR panel
// (G while stopped in the jet) that starts them, opens target practice and sells paint jobs.
//   courses.ts  the numbers: ring places, medals, marks      rings.ts  the glowing rings and the pointer
//   panel.ts    the hangar panel and the result card         index.ts  the rules (this file)
import { L as LG, provide, $, MAP_DRAWERS, clamp, fmt, fmtR, game, keys, onHook, raw, wrap, wrapA } from '@core';
import { COURSES, GLIDE, LOW_FULL, LOW_ZERO, approach, better, landScore, medalFor, mergeBest } from './courses';
import { ringKit } from './rings';
import { BOX, CSS, HTML, initPanel, shown } from './panel';

/** after the vehicle feel (738) and before the game starts (740) */
export const slot = '739-b-jet-challenges';
declare module '../../core/legacy-api' { interface ModuleApi { jetPanel: { open(): boolean; close(): void; isOpen(): boolean }; jetChallenges: any } }

export function init(): void {
  const { planes, AIRPORTS, respawnPlane, setWaypoint, banner, setPrompt, addCash, blip } = LG, X = LG as any;
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  { const d = document.createElement('div'); d.innerHTML = HTML; document.body.append(...d.childNodes); d.innerHTML = BOX; $('tc').append(d.firstChild); }
  const RG = ringKit(), byId = id => COURSES.find(c => c.id === id), MEDAL = ['', 'BRONZE', 'SILVER', 'GOLD'], isJet = pl => !!pl && !pl.acKind && planes.includes(pl);
  let C = null;       // the challenge you are flying now: { C: its numbers, pl: the jet, … }
  let stopped = null; // one that the menu stopped: offered again when you come back
  const txt = {}, put = (id, t) => { if (txt[id] !== t) $(id).textContent = txt[id] = t; };   // only touch the page when the words change
  const tell = (t, bad) => { put('jcTell', t); if (txt.bad !== !!bad) $('jcTell').classList.toggle('bad', txt.bad = !!bad); };

  /* ---------- saved results and rewards ----------
     game.save.jetCh = { id: { b: best result, m: best medal, n: repeat rewards already paid } } */
  const NONE = { b: null, m: 0, n: 0 }, saved = id => (game.save.jetCh && game.save.jetCh[id]) || NONE, TIER = [0, 3000, 5000, 8000];   // the first time you get bronze, silver, gold
  const tierPay = (c, from, to) => { let p = 0; for (let i = from + 1; i <= to; i++) p += TIER[i]; return p * c.pay; }, againPay = (c, n) => { const p = Math.round(600 * c.pay / 2 ** n / 50) * 50; return p >= 100 ? p : 0; };   // flying it again pays less each time, then nothing
  const nextPay = (c, s) => s.m < 3 ? `Next medal <b>${fmtR(TIER[s.m + 1] * c.pay)}</b>` : againPay(c, s.n) ? `Again <b>${fmtR(againPay(c, s.n))}</b>` : 'All rewards won';
  function award(c, val, m){
    const all = game.save.jetCh || (game.save.jetCh = {}), s = all[c.id] || (all[c.id] = { b: null, m: 0, n: 0 }), rec = better(c, val, s.b), first = m > s.m;
    let pay = 0; if (first) pay = tierPay(c, s.m, m); else if (m > 0){ pay = againPay(c, s.n); if (pay) s.n++; }
    if (rec && (val > 0 || c.kind === 'race')) s.b = Math.round(val * 100) / 100; if (first) s.m = m; addCash(pay);   // addCash also writes the save
    return { pay, rec, first };
  }
  // two devices, one save: keep the best of both
  wrap('mergeSaves', next => function(a, b){
    const r = next.apply(this, arguments), m = mergeBest(a && a.jetCh, b && b.jetCh); if (m) r.jetCh = m;
    return r;
  });

  /* ---------- starting and ending ---------- */
  function put3(pl, x, y, z, h, p, v){ Object.assign(pl, { x, y, z, h, p, v, r: 0, rv: 0, stick: 0, crash: 0, out: false, landed: false, stall: false, air: 1, supersonic: false }); }
  function fade(){ const f = $('jcFade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function start(id){
    const c = byId(id), pl = game.inPlane; if (!c || !isJet(pl) || game.mode !== 'free' || game.state !== 'play') return false;
    if (game.mission){ banner('', 'Finish your mission first'); return false; } if (game.heat > 0){ banner('', 'Lose the police first'); return false; }
    if (C) end(); if (X.jetRange && X.jetRange.active) X.jetRange.stop(); stopped = null;
    const from = LG.nearestAirport ? LG.nearestAirport(pl.x, pl.z) : AIRPORTS[0], way = game.waypoint; respawnPlane(pl, from); setWaypoint(null); setPrompt(''); LG.bannerClear(); game.nos = LG.nosCap(); game.lookYaw = game.lookPitch = 0;
    C = { c, pl, way, i: 0, t: 0, count: 3.2, missed: 0, got: 0, pts: 0, mult: 1, low: 0, done: 0, say: 0, far: 0, best: 0, s: null }; tell('');
    if (c.kind === 'land'){
      const A = C.A = AIRPORTS[c.port], ap = C.ap = approach(c, A); C.set = RG.show(ap.rings, 24, true, ap.rings.map(() => [0, 0, 1])); C.dirs = C.set.dirs; C.rings = ap.rings;
      line(ap.start, [0, -GLIDE, 1], c.v, true); pl.thr = 0.12; pl.fromA = A; C.st = 'air'; C.bounces = 0;   // fromA: landing here is not a trip, so no trip bonus on top
    } else {
      C.rings = c.rings; C.set = RG.show(c.rings, c.R); C.dirs = C.set.dirs; const r = c.rings[0], d = C.dirs[0], back = c.v * C.count + 330;
      line([r[0] - d[0] * back, r[1], r[2] - d[2] * back], [d[0], 0, d[2]], c.v); pl.thr = hold(c.v); pl.fromA = from;
    }
    fade(); document.body.classList.add('jcOn'); $('jcBox').hidden = false; put('jcName', c.name); put('jcQuit', document.body.classList.contains('touch') ? '✕ Quit' : LG.PAD.on ? 'D-pad down · Quit' : 'X · Quit'); hud(); return true;
  }
  // the jet flies itself along a straight line while the numbers count down, so you always start pointing the right way
  function line(at, d, v){ const L = Math.hypot(...d); C.at = at; C.d = d.map(q => q / L); C.v = v; C.from = C.count; const pl = C.pl; put3(pl, at[0], at[1], at[2], Math.atan2(d[0], d[2]), Math.asin(C.d[1]), v); LG.wheelRules.reset(pl, true); }   // in the air with the wheels up
  const hold = v => 9.2e-5 * v * v / 7.2 + 0.01;   // the throttle that keeps this speed, so you can do a whole course without touching W
  function end(){ if (!C) return; const w = C.way; RG.hide(); RG.point(null); $('jcBox').hidden = $('jcCount').hidden = true; document.body.classList.remove('jcOn'); C = null; if (w) setWaypoint(w); }
  function quit(){ if (!C) return; const c = C.c; end(); banner('', `${c.name} stopped`); }
  // R in a challenge starts it again (it used to put you on a runway with the clock still running)
  wrap('resetCar', next => function(){ if (C && game.inPlane === C.pl){ if (C.done || C.pl.crash > 0) return; if (start(C.c.id)) return; quit(); } return next.apply(this, arguments); });
  const level = pl => { pl.p = Math.max(pl.p, 0.12); pl.r = pl.rv = 0; pl.v = Math.max(pl.v, 95); pl.thr = Math.max(pl.thr, 0.4); };   // flying on after a card: safely up and level
  function home(){ const pl = game.inPlane; if (!isJet(pl)) return; if (pl.y > 0.05 || Math.abs(pl.v) > 6 || pl.crash > 0){ fade(); respawnPlane(pl, LG.nearestAirport(pl.x, pl.z)); } P.open(); }

  /** the end: work out the medal, pay, and show the card */
  function finish(val, rows, title, why){
    const { c, pl, missed, got } = C, few = c.kind !== 'land' && got < c.rings.length * 0.7, m = why ? 0 : few ? 0 : medalFor(c, val), r = why ? null : award(c, few && c.kind === 'race' ? 1e9 : val, m), air = c.kind !== 'land';
    end(); const nx = m < 3 ? c.medal[m] : null, u = v => c.kind === 'race' ? fmt(v) : v.toLocaleString('en-IN');
    const note = why || (few ? `You need at least ${Math.ceil(c.rings.length * 0.7)} of the ${c.rings.length} rings for a medal.` : (r.pay ? `+${fmtR(r.pay)}${r.first ? '' : ' for flying it again'}. ` : m ? 'You already won every reward here. ' : '') + (r.rec && saved(c.id).b != null ? 'New best! ' : '') + (nx != null ? `${MEDAL[m + 1][0] + MEDAL[m + 1].slice(1).toLowerCase()} needs ${u(nx)}.` : 'You can\'t do better than gold!'));
    if (m){ blip(780, .14, 'triangle'); setTimeout(() => blip(1040, .14, 'triangle'), 130); setTimeout(() => blip(m === 3 ? 1560 : 1300, .3, 'triangle'), 260); } else blip(260, .25, 'triangle');
    LG.bannerClear(); P.card({ id: c.id, name: c.name, m, title: title || (m ? MEDAL[m] + '!' : few ? 'NOT QUITE' : 'GOOD TRY'), val: why ? '' : shown(c, val), rows, note, go: air && !(pl.crash > 0) ? 'Keep flying' : 'Done', onGo: () => { if (air && !(pl.crash > 0) && game.inPlane === pl) level(pl); } });
  }

  /* ---------- the rules, once per step while you fly ---------- */
  wrap('updatePlane', next => function(dt){
    if (!C || game.inPlane !== C.pl) return next.apply(this, arguments);
    const pl = C.pl, o = { x: pl.x, y: pl.y, z: pl.z, p: pl.p, v: pl.v, crash: pl.crash > 0 }, r = next.apply(this, arguments);
    if (C) step(pl, o, Math.min(dt, 0.1)); return r;
  });
  function step(pl, o, dt){
    const c = C.c; RG.tick(dt, C.i);
    if (C.done > 0){ if ((C.done -= dt) <= 0) C.after(); return; }
    if (C.count > 0){   // 3, 2, 1
      const n = Math.ceil(C.count), t = C.from - (C.count -= dt), k = C.v * t; Object.assign(pl, { x: C.at[0] + C.d[0] * k, y: C.at[1] + C.d[1] * k, z: C.at[2] + C.d[2] * k, h: Math.atan2(C.d[0], C.d[2]), p: Math.asin(C.d[1]), r: 0, rv: 0, stick: 0, v: C.v, crash: 0 });
      const m = Math.ceil(C.count); if (C.count <= 0){ $('jcCount').hidden = true; if (!C.again){ banner('GO!', '', 'var(--cyan)'); say(c.kind === 'land' ? 'Follow the rings down' : c.kind === 'low' ? 'Low and fast = more points' : 'Fly through the rings', false, 3); } blip(880, .3, 'triangle'); C.s = null; } else if (m <= 3 && (m !== n || $('jcCount').hidden)){ put('jcCount', String(m)); $('jcCount').hidden = false; blip(440, .12, 'triangle'); }
      hud(); return;
    }
    C.t += dt; if (C.say > 0 && (C.say -= dt) <= 0) tell('');
    if (pl.crash > 0) return crashed(pl, dt);
    if (c.kind === 'land') landing(pl, o, dt); else { if (c.kind === 'low') lowRun(pl, o, dt); if (C) rings(pl, o); }
    if (C && !C.done) hud();
  }
  const AB = () => LG.keyName('hand') === 'DRIFT' ? 'AIR BRAKE' : LG.keyName('hand');   // what the air brake is called on this device
  const say = (t, bad, s = 2) => { tell(t, bad); C.say = s; };

  function crashed(pl, dt){
    if (C.c.kind !== 'low'){ if (pl.crash < 1.1) finish(0, null, 'CRASHED', C.c.kind === 'race' ? `You got ${C.got} of ${C.rings.length} rings. Slow down with ${AB()} before a tight turn, and have another go.` : 'Come in slower and flatter next time: about 250 km/h, nose just above level.'); return; }
    // the low run: straight back to the last checkpoint, a little higher, for a few points
    if (pl.crash > 1.2) return;
    const k = Math.max(0, C.i - 1), r = C.rings[k], q = C.rings[C.i], d = [q[0] - r[0], 0, q[2] - r[2]]; if (!C.i){ const e = C.dirs[0]; d[0] = e[0]; d[2] = e[2]; }
    const L = Math.hypot(d[0], d[2]), b = C.i ? 0 : 500; C.count = 1.6; C.again = true; C.pts = Math.max(0, C.pts - 150); C.mult = 1; C.low = 0; line([r[0] - d[0] / L * b, Math.max(34, r[1] + 8), r[2] - d[2] / L * b], d, 115); pl.thr = hold(115); fade(); LG.bannerClear(); say('Back to the checkpoint · −150', true, 3);
  }

  // flying through a ring: did the path from the last step to this one cross the ring's flat face inside the hole?
  function rings(pl, o){
    const c = C.c, r = C.rings[C.i], d = C.dirs[C.i], side = (x, y, z) => (x - r[0]) * d[0] + (y - r[1]) * d[1] + (z - r[2]) * d[2], a = side(o.x, o.y, o.z), b = side(pl.x, pl.y, pl.z);
    if ((a < 0) === (b < 0)) return; const t = a / (a - b), x = o.x + (pl.x - o.x) * t - r[0], y = o.y + (pl.y - o.y) * t - r[1], z = o.z + (pl.z - o.z) * t - r[2], off = Math.hypot(x, y, z), hit = off <= c.R + 3;   // a wing tip through counts
    if (!hit && (a > 0 || off > 700)) return;   // far away or flying back: not a miss, the ring just waits for you
    RG.burst(C.i, hit); const n = C.rings.length, last = C.i === n - 1;
    const up = Math.min(12, C.i);
    if (hit){ C.got++; blip(620 + 40 * up, .13, 'triangle'); setTimeout(() => blip(930 + 60 * up, .16, 'triangle'), 70);
      if (c.kind === 'low'){ C.pts += 200; const arch = c.id === 'low1' && C.i === 2 && Math.hypot(pl.y + 1.3, z) < 18; if (arch) C.pts += 500; say(arch ? 'THROUGH THE ARCH! +500' : 'Checkpoint +200'); } else say(off < c.R * 0.3 ? 'Right in the middle!' : 'Nice!'); }
    else { C.missed++; if (c.kind === 'race') C.t += 5; blip(200, .25, 'sawtooth'); say(c.kind === 'race' ? 'Missed! +5 seconds' : 'Missed the checkpoint', true, 2.5); }
    C.i++; RG.mark(C.i);
    if (last){ const T = C.t, pts = C.pts, got = C.got, miss = C.missed; C.done = 1.1; hud(); banner('FINISH!', '', 'var(--gold)'); RG.point(null);
      C.after = () => c.kind === 'race' ? finish(T, [['Rings', '', `${got} / ${n}`], ['Missed', '5 seconds each', miss ? `+${miss * 5} s` : '0']]) : finish(Math.round(pts), [['Checkpoints', '200 each', `${got} / ${n}`], ['Time', '', fmt(T)], ['Best multiplier', '', '×' + C0.toFixed(1)]]); }
  }
  let C0 = 1;   // the best multiplier of this run

  function lowRun(pl, o, dt){
    const r = C.rings[C.i], h = pl.y, dist = (x, z) => Math.hypot(r[0] - x, r[2] - z), gain = clamp(dist(o.x, o.z) - dist(pl.x, pl.z), 0, pl.v * dt * 1.05), k = clamp(1 - (h - LOW_FULL) / (LOW_ZERO - LOW_FULL), 0, 1);
    // staying under 40 m makes everything worth more: up to four times
    if (h < 40) C.mult = Math.min(4, C.mult + dt * 0.22); else if (h > 60) C.mult = Math.max(1, C.mult - dt * 1.5); if (C.t < dt * 1.5) C0 = 1; C0 = Math.max(C0, C.mult);
    C.pts += gain * k ** 1.5 * clamp(pl.v / 120, 0.4, 2.5) * C.mult * 0.5;   // only metres towards the next checkpoint count, so flying in circles earns nothing
    if (C.say <= 0) tell(k <= 0 ? `Too high for points: get under ${LOW_ZERO} m` : h > 50 ? 'Lower = more points' : '');
    // the jet watches the ground for you: about to touch and not pushing down on purpose? It lifts the nose
    const vy = Math.sin(pl.p) * pl.v, dive = raw.ArrowDown || keys.down; if (h > 0.05 && vy < 0 && h + vy * 1.1 < 6){ pl.p += (dive ? 0.35 : 1.3) * dt; if (!dive && !C.up){ C.up = true; say('Auto pull-up', false, 1); } } else if (vy > 0) C.up = false;
  }

  function landing(pl, o, dt){
    const A = C.A, c = C.c, down = pl.y <= 0.05, on = Math.abs(pl.x - A.rx) < 22 && pl.z > A.rz0 && pl.z < A.rz1;
    while (C.i < 3 && pl.z > C.rings[C.i][2]){ RG.burst(C.i, Math.hypot(pl.x - C.rings[C.i][0], pl.y - C.rings[C.i][1]) < 24); C.i++; RG.mark(C.i); }
    if (C.st === 'air' && down && o.y > 0){ C.st = 'roll'; C.td = { sink: Math.max(0, -Math.sin(o.p) * o.v + Math.max(0, 62 - o.v) * 0.5), off: pl.x - A.rx, along: pl.z - A.rz0, len: A.rz1 - A.rz0, on, x: pl.x, z: pl.z }; RG.hide(); C.belly = !!pl.belly; }
    else if (C.st === 'roll'){
      if (pl.thr < 0.5 && !game.nosOn) pl.p = Math.min(pl.p, down ? 0 : -0.03);   // once it is down it stays down, even with ↑ still held
      if (!down && pl.y > 1.2 && !C.hop){ C.hop = true; C.bounces++; } if (down) C.hop = false;
      if (pl.y > 12){ C.st = 'air'; C.i = 3; C.bounces = 0; C.hop = false; say('Going round: turn back and try again', false, 4); return; }   // took off again: a fresh landing
      if (down && Math.abs(pl.v) < 2.5){ const T = C.td, roll = Math.hypot(pl.x - T.x, pl.z - T.z), S = landScore({ ...T, roll, bounces: C.bounces, belly: C.belly }); C.done = 0.5; pl.v = 0; pl.thr = 0;
        const rows = [['Soft touchdown', `${T.sink.toFixed(1)} m/s down`, `${S.soft} / 30`], ['Centre line', T.on ? `${Math.abs(T.off).toFixed(1)} m off` : 'not on the runway', `${S.line} / 25`], ['Right spot', T.on ? `${Math.round(T.along)} m along` : 'not on the runway', `${S.spot} / 25`], ['Stopping', `${Math.round(roll)} m`, `${S.stop} / 20`]]; if (S.less) rows.push(['Bounces', String(C.bounces), `−${S.less}`]); if (C.belly) rows.push(['Wheels', 'still up: belly landing', 'half']);
        C.after = () => finish(S.total, rows); return; }
      if (C.say <= 0) tell(C.belly ? 'On the belly: the wheels were up' : down ? 'Down! Hold ' + LG.keyName('brake') + ' to stop' : 'Easy: let it settle'); return;
    }
    // landing help: close to the ground with the engine low, small nose movements only, so a nervous tap of ↑ or ↓ can't throw the landing away.
    // Push the throttle past half (or use the afterburner) and you have full control again to go round
    if (!down && pl.y < 14 && pl.thr < 0.5 && !game.nosOn) pl.p = clamp(pl.p, -0.09, 0.015);
    // the little coach: one hint at a time, the most useful first
    if (C.say > 0) return; const go = C.ap.aim - pl.z, want = Math.max(0, go * GLIDE), dy = pl.y - want, k = v => Math.round(v * 3.6 / 10) * 10, left = wrapA(pl.h);
    if (pl.z > A.rz1 + 150){ tell('Past the runway: turn round, or quit', true); return; }
    if (!pl.gearDown){ tell(`Wheels down: ${LG.keyName('gear') === 'WHEELS' ? 'tap WHEELS' : 'press ' + LG.keyName('gear')}`, true); return; }
    tell(pl.v < 66 && pl.y > 6 ? `Too slow: ${LG.keyName('gas')} for power` : go < -120 && pl.y > 1 ? 'Put it down: nose gently down' : go < 420 && pl.y < 16 ? `Almost there: engine off, ${AB()} on` : pl.v > 100 && go < 1500 ? `${k(pl.v)} km/h: slow down with ${AB()}` : dy > 22 + go * 0.012 ? 'Too high: nose down a bit' : dy < -14 - go * 0.008 ? 'Too low: nose up a bit' : Math.abs(pl.x - A.rx) > 18 && go > 0 ? (pl.x > A.rx ? 'The runway is to your right' : 'The runway is to your left') : pl.v > 92 ? 'On the way down: slow to about 270 km/h' : 'Looking good', dy < -14 - go * 0.008 || pl.v < 66);
  }

  /* ---------- words on the screen ---------- */
  function hud(){
    const c = C.c, n = C.rings.length, pl = C.pl;
    if (c.kind === 'race'){ put('jcBig', fmt(C.t)); put('jcSub', `Ring ${Math.min(n, C.i + 1)} / ${n}${C.missed ? ` · ${C.missed} missed` : ''}`); }
    else if (c.kind === 'low'){ put('jcBig', Math.round(C.pts).toLocaleString('en-IN')); put('jcSub', `×${C.mult.toFixed(1)} · ${Math.round(pl.y)} m high · Gate ${Math.min(n, C.i + 1)} / ${n}`); }
    else { put('jcBig', C.st === 'roll' ? `${Math.round(Math.abs(pl.v) * 3.6)} km/h` : `${Math.round(pl.y)} m`); const g = C.ap.aim - pl.z; put('jcSub', C.st === 'roll' ? 'Rolling out' : g > 0 ? `${(g / 1000).toFixed(1)} km to the runway` : 'Over the runway'); }
  }
  const AIM = [0, 0, 0];
  wrap('planeCam', next => function(){ const r = next.apply(this, arguments);
    if (C && !C.done && game.inPlane === C.pl && !(C.pl.crash > 0)){ let q = C.rings[C.i], nm = ''; if (C.c.kind === 'land'){ if (C.st === 'roll'){ RG.point(null); return r; } if (!q){ AIM[0] = C.A.rx; AIM[1] = 0; AIM[2] = C.ap.aim; q = AIM; nm = 'Runway'; } }
      RG.point(q, Math.hypot(q[0] - C.pl.x, q[1] - C.pl.y, q[2] - C.pl.z), nm); } else if (C) RG.point(null); return r; });

  // the minimap: the next ring in gold, joined to the two after it
  MAP_DRAWERS.push({ mini(mm, s){ if (!C || C.c.kind === 'land') return; const q = C.rings, k = 1 / s; mm.strokeStyle = 'rgba(94,242,255,.75)'; mm.lineWidth = 3 * k; mm.beginPath(); for (let i = C.i; i < Math.min(q.length, C.i + 4); i++) i === C.i ? mm.moveTo(q[i][0], q[i][2]) : mm.lineTo(q[i][0], q[i][2]); mm.stroke();
    if (q[C.i]){ mm.fillStyle = '#ffd166'; mm.beginPath(); mm.arc(q[C.i][0], q[C.i][2], 9 * k, 0, 7); mm.fill(); } } });

  /* ---------- the hangar: G, a tap on the button, or up on the D-pad ---------- */
  const slow = () => { const pl = game.inPlane; return game.state === 'play' && game.mode === 'free' && !C && isJet(pl) && pl.y <= 0.05 && Math.abs(pl.v) < 12 && !(pl.crash > 0) && !(X.jetRange && X.jetRange.stage === 'on'); };
  const words = () => document.body.classList.contains('touch') ? 'HANGAR' : LG.PAD.on ? 'D-pad up · Hangar' : `${LG.keyName('heliDown')} · Hangar`;   // the same key as "helicopter down", so your own key choice works here too
  let hintOn = false; const hint = on => { if (on !== hintOn){ hintOn = on; if (on) put('jcHint', words()); $('jcHint').hidden = !on; } };
  const P = initPanel({ saved, nextPay, start, home, hint, canOpen: slow });
  function hangarKey(){ if (C || LG.planeChase.armed && game.inPlane && game.inPlane.y >= 3) return;   // (then the same key drops flares)
    if (P.open()) return blip(700, .08, 'triangle'); if (isJet(game.inPlane) && game.state === 'play' && !(X.jetRange && X.jetRange.stage === 'on')) banner('', 'Land and slow down to open the hangar'); }
  addEventListener('keydown', e => { if (e.repeat || game.state !== 'play' || game.rebinding || !game.inPlane || !isJet(game.inPlane) || e.target && e.target.tagName === 'INPUT') return; const k = LG.keyCode(e.code); if (k === 'KeyG') hangarKey(); else if (k === 'KeyX' && C) quit(); });
  $('jcHint').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); $('jcHint').addEventListener('click', () => { P.open(); $('jcHint').blur(); }); $('jcQuit').addEventListener('click', () => { quit(); $('jcQuit').blur(); });
  let keysFor = false;
  onHook('frame', () => {
    if (isJet(game.inPlane) !== keysFor){ keysFor = !keysFor; LG.hintKeys(); }   // the key list at the bottom: the jet's keys while you are in it
    if (C){
      if (game.inPlane !== C.pl || game.mode !== 'free') end();                                     // got out, or another mode
      else if (game.state === 'menu'){ stopped = { id: C.c.id, name: C.c.name, pl: C.pl }; end(); }   // the menu
    } else if (stopped && game.state === 'play'){ const s = stopped; stopped = null; if (game.inPlane === s.pl && s.pl.y > 0.05) P.card({ id: s.id, name: s.name, title: 'STOPPED', note: 'The menu stopped this one. Start it again from the beginning, or just fly on.', go: 'Keep flying', onGo: () => level(s.pl) }); }
    hint(!!game.inPlane && slow()); P.poll(() => slow() && hangarKey(), () => { if (C) quit(); else if (X.jetRange && X.jetRange.active) X.jetRange.stop(); });
  });
  provide({ jetPanel: { open: () => P.open(), close: () => P.close(), isOpen: () => P.isOpen() }, jetChallenges: { COURSES, start, stop: quit, get now(){ return C; }, saved, cardOpen: () => P.cardOpen(), landScore, medalFor } });
}
