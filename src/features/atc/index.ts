// @ts-nocheck — the control tower (ATC). While you fly a Storm Hawk or an airliner your pilot and the tower talk by themselves, in
// writing: real radio words, with an easy line under them. It keeps the runway free for you, warns you once, and then a star follows.
//   what it says and when: ./brain.ts      how things are written: ./words.ts      this file: what it can see, and the box on the screen
import { L as LG, $, SET, game, onHook, provide, store, wrap } from '@core';
import { pastEdge } from '../../world/world-size';
import { radio, tower } from './brain';
import { town, wind } from './words';

/** after the police chase of a taken plane (739-f) */
export const slot = '739-g-atc';
declare module '../../core/legacy-api' { interface ModuleApi { /** the control tower */ atc: { on: boolean; readonly line: any; readonly phase: string; readonly busy: boolean } } }

const CSS = `#atc{position:fixed;left:16px;top:45vh;z-index:5;box-sizing:border-box;width:330px;padding:6px 11px 8px;border-radius:8px;background:rgba(6,14,26,.82);border-left:3px solid #5ef2ff;color:#eaf6ff;font:600 14px/1.3 var(--ui);pointer-events:none}#atc[hidden]{display:none}
#atc .f{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;letter-spacing:.12em;color:#8fd8e8;margin-bottom:1px}#atc p{margin:0}#atc .e{margin-top:3px;color:#ffe08a;font-weight:700}#atc .e::before{content:'➜ '}#atc .e:empty{display:none}
#atc.you{border-left-color:#fff}#atc.you p{color:#fff}#atc.other{border-left-color:#8a93a8}#atc.other p{color:#b9c2d4}#atc.warn{border-left-color:#ff5a4a;background:rgba(60,8,14,.88)}#atc.warn .f{color:#ffb0a0}
body.cinematic #atc,body.acPax #atc{display:none}body.touch.atcOn #tut{visibility:hidden!important}@media (max-width:640px){body.touch.atcOn :is(#clock,#radio,#monsoonTag,#blossoms){visibility:hidden!important}}
@media (max-height:480px),(max-width:640px){#atc{width:264px;font-size:12px;padding:4px 8px 5px}#atc .f{font-size:9px}}`;

export function init(): void {
  const { AC, AIRPORTS, banner, addCash, setHeat, blip, planes } = LG;
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = document.createElement('div'); el.id = 'atc'; el.hidden = true; el.setAttribute('aria-live', 'off'); el.innerHTML = '<div class="f"><span></span><span></span></div><p></p><div class="e"></div>'; document.body.append(el);
  const [who, freq] = el.firstChild.children, text = el.children[1], easy = el.children[2], NAME = { tower: 'TOWER', you: 'YOU', other: 'OTHER PLANE' };
  try { LG.AGL_MOVE.push(['#atc', 'radio']); } catch (e){}
  let on = store.get('roadRiot.atc') !== '0', help = '';
  const PORTS = AIRPORTS.map((A, i) => ({ i, name: town(A.name), x: A.rx, z0: A.rz0, z1: A.rz1 })), MINE = { atc: true };   // MINE: Chennai's runway is kept free for you
  function show(l){
    if (!l){ el.hidden = true; help = ''; document.body.classList.remove('atcOn'); return; } document.body.classList.add('atcOn'); if (l.who === 'tower') help = l.help || ''; else if (l.who === 'other') help = '';
    who.textContent = NAME[l.who]; freq.textContent = `${l.from} · ${l.from.includes('RADAR') ? '127.9' : '118.1'}`; text.textContent = l.text; easy.textContent = help; el.className = l.warn ? 'warn' : l.who; el.hidden = false; LG.agLayoutSoon();
    if (l.warn){ blip(880, .09, 'square'); setTimeout(() => blip(880, .09, 'square'), 170); } else if (l.who !== 'other') blip(l.who === 'you' ? 1500 : 1250, .035, 'square');   // the click of the radio
  }
  const RADIO = radio(show), T = tower(l => RADIO.say(l), d => {
    if (d === 'pay'){ addCash(500); blip(990, .2, 'triangle'); return; }
    if (!(game.heat > 0) && !(LG.ABUSE && LG.ABUSE.invis)){ const m = game.mode; game.mode = 'plane'; try { setHeat(1); } finally { game.mode = m; } }   // (its own words instead of the police radio's)
  });

  /* ---------- what the tower sees ---------- */
  const isJet = p => !!p && !p.acKind && planes.includes(p), LIV = ['Mayil Air', 'Kuruvi', 'Thendral', 'Kadal Air'], callOf = P => `${LIV[P.k % 4]} ${312 + P.k * 97}`;
  const callMe = p => p.acKind === 'liner' ? `${LIV[(p.li || 0) % 4]} ${214 + (p.li || 0) * 31}` : 'Hawk 27';
  // who has Chennai's runway: from the push back to the take-off, and from the last miles to the turn-off
  function runway(){ for (const P of AC.ai) if (!P.held && AC.rwy === P && P.ph !== 'climb' && !(P.ph === 'app' && P.z <= -2300)) return { call: callOf(P), what: P.ph === 'app' || P.ph === 'roll' || P.ph === 'vacate' ? 'land' : 'go' }; return null; }
  function nearest(p){ let b = null; for (const P of AC.ai) if (P.y > 15 && P.m.visible){ const d = Math.hypot(P.x - p.x, P.y - p.y, P.z - p.z); if (!b || d < b.d) b = { call: callOf(P), d, dx: P.x - p.x, dz: P.z - p.z }; } return b; }
  const ids = new WeakMap(); let n = 0, oy = 0, last = null, idT = 0;
  const idOf = p => { if (!ids.has(p)) ids.set(p, ++n); return ids.get(p); };
  const quiet = () => game.mode !== 'free' || !!game.mission || !!(LG.jetChallenges && LG.jetChallenges.now) || !!(LG.jetRange && LG.jetRange.active) || !!LG.gForce && game.faint > 0 || !!(LG.RX && LG.RX.drag);
  function look(p, dt){
    const liner = p.acKind === 'liner', A = LG.nearestAirport(p.x, p.z), W = game.WX, D = p.dmg, ground = liner ? !(p.airT > 0) : p.y <= 0.05, vy = last === p ? (p.y - oy) / dt : 0; oy = p.y; last = p;
    return { id: idOf(p) + idT, call: callMe(p), liner, x: p.x, y: p.y, z: p.z, h: p.h, v: Math.abs(p.v), vy, ground, gear: !!p.gearDown, port: PORTS[AIRPORTS.indexOf(A)], wind: wind(W.wx || 0, W.wz || 0), qnh: Math.round(1012 - (W.storm || 0) * 8 - (game.rainI || 0) * 3),
      busy: runway(), near: nearest(p), city: Math.abs(p.x) < 500 && Math.abs(p.z) < 500, edge: pastEdge(p.x, p.z, 900), hp: D ? D.hp : 100, engine: !!D && (liner ? D.el > 1 || D.er > 1 : D.el > 1), stolen: !!p.taken, chase: !!LG.planeChase.active, quiet: quiet(),
      gearKey: document.body.classList.contains('touch') ? 'Tap WHEELS to put the wheels down' : `Press ${LG.keyName('gear')} to put the wheels down` };
  }
  /* ---------- keep Chennai's runway free for you while it starts or lands. Only when nobody is on it ---------- */
  function keep(p){
    // you are next: a plane that still waits at its gate, or far out, does not take the runway before you
    if (on && !T.S.mute && !(p.crash > 0) && T.S.port && T.S.port.i === 0 && (T.S.ph === 'hold' || T.S.ph === 'inbound' || T.S.ph === 'final' || T.S.around) && Math.hypot(p.x - 690, p.z) < 6000) for (const P of AC.ai) if (AC.rwy !== P && (P.ph === 'gate' || P.ph === 'away')) P.t = Math.max(P.t, 1);
    const want = on && (isJet(p) || p.acKind === 'liner') && !(p.crash > 0) && !T.S.mute && (T.S.ph === 'cleared' || T.S.ph === 'final' || T.S.ph === 'roll' || T.S.ph === 'ground' && p.y < 1) && Math.hypot(p.x - 690, p.z) < 4500 && (p.y > 1 || Math.abs(p.x - 690) < 40);
    if (want && AC.rwy === null) AC.rwy = MINE; else if (!want && AC.rwy === MINE) AC.rwy = null;
  }
  /* ---------- the other planes at Chennai talk too, when it is quiet ---------- */
  const was = new Map();
  function others(p){
    const far = Math.hypot(p.x - 690, p.z) > 6000; for (const P of AC.ai){ const a = was.get(P); if (a === P.ph) continue; was.set(P, P.ph); if (a === undefined || far || SET.few || T.S.mute) continue; const c = callOf(P);
      const t = { push: `Chennai Ground, ${c}, request pushback`, to: `Runway 18, cleared for take-off, ${c}`, app: `Chennai Tower, ${c}, 2 miles final runway 18`, gate: `${c}, runway vacated, good day` }[P.ph]; if (t) RADIO.say({ who: 'other', text: t, from: 'CHENNAI TOWER' }); }
  }

  let t = 0;
  onHook('play', dt => {
    const p = game.inPlane, mine = on && p && (isJet(p) || p.acKind === 'liner'); if (!mine){ if (T.S.id){ T.off(); RADIO.clear(); last = null; } if (AC.rwy === MINE) AC.rwy = null; if (RADIO.busy && !p) RADIO.clear(); return; }
    if (LG.liner.evac){ return; } RADIO.tick(dt); if ((t += dt) < 0.25) return; const d = t; t = 0; if (p.crash > 0){ keep(p); return; } T.step(look(p, d), d); keep(p); others(p);
  });
  onHook('event', (k, e) => { if (!on || !e) return;
    if (k === 'planeCrash' && e.pl === game.inPlane && T.S.id){ T.S.mute || quiet() ? T.off() : T.crashed(callMe(e.pl), PORTS[AIRPORTS.indexOf(LG.nearestAirport(e.pl.x, e.pl.z))].name); last = null; }
    else if (k === 'planeRespawn'){ T.off(); last = null; idT += 1000; }
  });
  // R puts your jet back on the runway: that is a new flight, not a landing
  wrap('resetCar', next => function(){ const p = game.inPlane, x = p && p.x, z = p && p.z, r = next.apply(this, arguments); if (isJet(p) && (p.x !== x || p.z !== z)){ T.off(); RADIO.clear(); last = null; idT += 1000; } return r; });
  onHook('start', () => { T.off(); RADIO.clear(); last = null; if (AC.rwy === MINE) AC.rwy = null; });
  onHook('frame', () => { if (!el.hidden) el.style.visibility = game.state === 'play' ? '' : 'hidden'; });

  /* ---------- Settings: on or off ---------- */
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'setAtc'; b.title = 'Pilot and tower radio messages while you fly'; const label = () => { b.textContent = 'Control tower: ' + (on ? 'On' : 'Off'); };
  const set = v => { on = v; store.set('roadRiot.atc', v ? '1' : '0'); if (!v){ T.off(); RADIO.clear(); if (AC.rwy === MINE) AC.rwy = null; } label(); }; b.onclick = () => { set(!on); blip(660, .05, 'triangle'); }; label(); const few = $('setFew'); if (few) few.after(b);
  provide({ atc: { get on(){ return on; }, set on(v){ set(!!v); }, get line(){ return RADIO.now; }, get phase(){ return T.S.mute ? 'quiet' : T.S.ph; }, get busy(){ return RADIO.busy; }, S: T.S, MINE } });
}
