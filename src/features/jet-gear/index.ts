// @ts-nocheck — the Storm Hawk's wheels, everything round them: the key (N), the D-pad and the phone button, the hints, the
// "WHEELS!" warning, sounds, tyre smoke, and sparks and jacks for a belly landing.
//   the model and how it folds: src/world/islands-planes/gear.ts      how it behaves: src/world/islands-planes/gear-rules.ts
import { L as LG, provide, $, clamp, game, onHook, wrap } from '@core';
import { legUp, LOCK } from '../../world/islands-planes/gear';
import { soundKit } from './sound';

/** after the jet's weapons and challenges (739-a, 739-b) and before the game starts (740) */
export const slot = '739-c-jet-gear';
declare module '../../core/legacy-api' { interface ModuleApi { /** the jet's wheels: toggle(), hint(pl), warn */ jetGear: any } }

const CSS = `#jgWarn{display:flex;align-items:center;gap:10px;padding:5px 14px 6px;border-radius:8px;background:rgba(150,10,16,.86);border:2px solid #ff6a5a;color:#fff;font:600 30px/1 var(--display);letter-spacing:.04em;white-space:nowrap;animation:jgW .55s steps(2,jump-none) infinite}#jgWarn[hidden]{display:none}
#jgWarn kbd{font:700 19px/1 var(--ui);background:#fff;color:#7a0a10;border-radius:5px;padding:4px 9px;letter-spacing:0}@keyframes jgW{to{background:rgba(255,60,50,.92);border-color:#fff}}
#jgDots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.2)}#jgDots i.g{background:#4dff7c;box-shadow:0 0 6px rgba(77,255,124,.8)}#jgDots i.r{background:#ff4a3a;box-shadow:0 0 6px rgba(255,74,58,.8)}
body.afLay #touch [data-af=jgear]{border-color:rgba(120,255,160,.9);background:radial-gradient(circle at 50% 30%,rgba(120,255,160,.26),rgba(8,50,24,.5) 72%)}body.jgBad #touch [data-af=jgear]{border-color:#ff6a5a;background:rgba(200,20,20,.7);box-shadow:0 0 18px #ff4a3a;opacity:1}
@media (max-height:480px),(max-width:640px){#jgWarn{font-size:21px;padding:4px 10px}#jgWarn kbd{font-size:14px;padding:3px 7px}#jgDots em{display:none}}`;

export function init(): void {
  const { ACTIONS, ACT_DEF, buildTR, banner, scene, planes, onLand, PAD, wheelRules: GR } = LG, snd = soundKit(), touch = () => document.body.classList.contains('touch');
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const isJet = pl => !!pl && !pl.acKind && planes.includes(pl), chal = () => LG.jetChallenges && LG.jetChallenges.now;

  /* ---------- the key: N, D-pad left, or the WHEELS button on a phone ---------- */
  ACTIONS.push(['gear', 'Jet wheels up · down', 'KeyN']); ACT_DEF.gear = 'KeyN';
  // you already use N for something else? Then the wheels get the first free key
  if (!game.userKeys.gear){ const used = ACTIONS.map(a => a[0] === 'gear' ? '' : game.userKeys[a[0]] || a[2]); if (used.includes('KeyN')) game.userKeys.gear = ['KeyI', 'Digit9', 'Digit0', 'Digit8'].find(c => !used.includes(c)) || 'KeyN'; }
  buildTR();
  const word = () => touch() ? 'WHEELS' : PAD.on ? 'D-pad left' : LG.keyName('gear');
  function press(){
    const pl = game.inPlane; if (!isJet(pl) || game.state !== 'play') return; const r = GR.toggle(pl); if (!r) return; pl.gearTold = true;
    if (r === 'ground' || r === 'belly'){ if (game.bannerT <= 0) banner('', r === 'ground' ? 'The wheels stay down on the ground' : 'Wait for the ground crew'); LG.blip(240, .1, 'triangle'); }
    else LG.blip(r === 'down' ? 520 : 680, .06, 'triangle');
  }
  addEventListener('keydown', e => { if (e.repeat || game.rebinding || !isJet(game.inPlane) || e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (LG.keyCode(e.code) === 'KeyN') press(); });
  const btn = document.createElement('button'); btn.dataset.af = 'jgear'; btn.className = 'jw-only'; btn.textContent = 'WHEELS'; btn.setAttribute('aria-label', 'Wheels up or down');   // its place is in src/features/water-phone-controls, AF_DEF
  btn.addEventListener('pointerdown', e => { e.preventDefault(); if (game.state !== 'play') return; btn.classList.add('on'); press(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(n, () => btn.classList.remove('on')); (document.querySelector('#touch .pad') || $('touch')).append(btn);
  let padWas = false;
  function pollPad(){ if (!PAD.on || !navigator.getGamepads) return; let on = false; for (const g of navigator.getGamepads()) if (g && g.connected){ on = !!g.buttons[14] && g.buttons[14].pressed; break; } if (on && !padWas) press(); padWas = on; }

  /* ---------- words: a hint after take-off, a warning before a landing without wheels, three small lights by the ammo ---------- */
  const warnEl = document.createElement('div'); warnEl.id = 'jgWarn'; warnEl.hidden = true; warnEl.innerHTML = '<span>WHEELS!</span><kbd></kbd>'; $('tc').append(warnEl);
  const dots = document.createElement('span'); dots.id = 'jgDots'; dots.innerHTML = '<em style="font-style:normal">WHEELS</em><i></i><i></i><i></i>'; if ($('jwAmmo')) $('jwAmmo').append(dots); const dot = [...dots.querySelectorAll('i')];
  function hint(pl){
    if (pl.belly === 1) return 'Sliding on the belly'; if (pl.belly) return 'The ground crew is putting it back on its wheels';
    const k = word(), C = chal(); if (C) return ''; if (pl.gearDown && !pl.gearTold && pl.air > 1 && pl.air < 11 && pl.y > 5 && !pl.trick && Math.sin(pl.p) * pl.v > -1) return touch() ? 'Tap WHEELS · Wheels up' : `${k} · Wheels up`;
    return '';
  }
  let warn = false, low = 0, beepT = 0;
  function setWarn(on, pl){ if (on === warn) return; warn = on; if (pl) pl.gearWarn = on; beepT = 0; if (on) warnEl.lastChild.textContent = touch() ? 'TAP' : word(); warnEl.hidden = !on; document.body.classList.toggle('jgBad', on); }
  // coming in to land: low, slow and sinking, over or close to land. Races, the canyon run and target practice never warn
  function watch(pl, dt){
    if (pl.y <= 0.05) pl.gearTold = false;   // the hint shows once each flight, until you have used the key
    const vy = Math.sin(pl.p) * pl.v - Math.max(0, 62 - pl.v) * 0.5, C = chal(), quiet = pl.gearDown || pl.y <= 0.05 || pl.belly || pl.trick || pl.crash > 0 || C && (C.c.kind !== 'land' || C.count > 0 || C.done > 0) || LG.jetRange && LG.jetRange.stage === 'on';
    if (warn){ if (quiet || pl.y > 150 || pl.v > 118 || vy > 2.5) setWarn(false, pl); }
    else { const t = 6 * pl.v, bad = !quiet && pl.y < (C ? 70 : 125) && pl.v < 104 && vy < -0.8 && (onLand(pl.x, pl.z) || onLand(pl.x + Math.sin(pl.h) * t, pl.z + Math.cos(pl.h) * t)); low = bad ? low + dt : 0; if (low > 0.3){ low = 0; setWarn(true, pl); } }
    if (warn && (beepT -= dt) <= 0){ beepT = 0.62; snd.warn(); }
  }

  /* ---------- smoke, spray, sparks ---------- */
  let owed = 0, owedS = 0, wasT = -1, sus = null; const R = () => Math.random() - 0.5, WET = () => Math.max(game.roadWet || 0, game.rainI || 0) > 0.3, HOT = [[0.55, 2.2], [-0.55, 2.2], [0.9, -0.6], [-0.9, -0.6], [0.7, -3.6], [-0.7, -3.6]];
  function fx(pl, dt){
    const PX = LG.PX, SPK = LG.SPK, S = pl.sus, v = Math.abs(pl.v), s = Math.sin(pl.h), c = Math.cos(pl.h); if (!PX || pl.y > 0.05 || v < 4){ owed = owedS = 0; return; }
    const lit = 1 + (game.darkness || 0) * 0.6, wet = WET();
    if (pl.belly === 1){
      // white-hot bits fly back from where it touches, and a long streak of smoke stays behind
      owedS = Math.min(9, owedS + dt * (LG.GFX_HIGH ? 190 : 80) * clamp(v / 55, 0.15, 1)); owed = Math.min(7, owed + dt * (LG.GFX_HIGH ? 140 : 60) * clamp(v / 45, 0.2, 1));
      for (; owedS >= 1; owedS--){ const p = HOT[Math.floor(Math.random() * 6)], x = p[0] + R() * 0.7, z = p[1] + R() * 1.6; if (SPK) SPK.emit(pl.x + c * x + s * z, 0.08, pl.z - s * x + c * z, wet ? 1 : 2, s * v * 0.55, c * v * 0.55); }
      for (; owed >= 1; owed--){ const x = R() * 2.4, z = -2 - Math.random() * 4, g = wet ? 0.88 : 0.7 + Math.random() * 0.16; PX.emit(pl.x + c * x + s * z, 0.25, pl.z - s * x + c * z, s * v * 0.4 + R() * 2, 0.7 + Math.random() * 1.4, c * v * 0.4 + R() * 2, wet ? 0.9 : 2, 0.8, 5.4, g * lit, g * lit, g * lit * 1.03, wet ? 0.3 : 0.5, wet ? -2 : 0.9, 1.1); }
      return;
    }
    if (pl.belly) return;
    // tyres: a burst of smoke as they start to spin (spray on a wet runway), and spray all the way when it is wet
    const burst = S && S.smoke > 0 ? Math.min(1, S.smoke / 0.4) : 0, rate = burst * (LG.GFX_HIGH ? 210 : 80) + (wet && v > 18 ? clamp(v / 60, 0, 1) * (LG.GFX_HIGH ? 60 : 24) : 0); if (rate < 1){ owed = 0; return; }
    owed = Math.min(10, owed + dt * rate); for (; owed >= 1; owed--){ const k = Math.random(), x = k < 0.2 && !burst ? 0 : k < 0.6 ? 1.41 : -1.41, z = (x ? -1.45 : 4.1) + R() * 0.3, px = pl.x + c * x + s * z + R() * 0.2, pz = pl.z - s * x + c * z + R() * 0.2;
      if (wet) PX.emit(px, 0.15, pz, s * v * 0.35 + R() * 4, 1.5 + Math.random() * 3, c * v * 0.35 + R() * 4, 0.6 + Math.random() * 0.3, 0.3, 2.4, 0.88 * lit, 0.93 * lit, 0.98 * lit, 0.34, -7, 1.2);
      else PX.emit(px, 0.3, pz, s * v * 0.38 + R() * 1.8, 0.6 + Math.random() * 1.3, c * v * 0.38 + R() * 1.8, 1.4 + Math.random() * 0.9, 0.6, 5.2, 0.86 * lit, 0.86 * lit, 0.89 * lit, 0.42, 0.6, 1.1); }   // it is dragged along behind the jet, grows and thins out softly
  }
  /* the ground crew's three yellow jacks: made the first time they are needed */
  let jacks = null; const AT = [[0, 3.3, -0.66], [1.05, -2.5, -0.64], [-1.05, -2.5, -0.64]];
  function lift(pl){
    const on = !!pl && pl.belly === 3 && pl.mesh.visible; if (!on){ if (jacks) jacks.visible = false; return; }
    if (!jacks){ const M = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: game.envMap }), Y = M(0xe8b020, 0.1, 0.5), St = M(0xd0d4da, 0.9, 0.25), foot = new THREE.CylinderGeometry(0.2, 0.42, 0.14, 6).translate(0, 0.07, 0), post = new THREE.CylinderGeometry(0.09, 0.09, 1, 14).translate(0, 0.5, 0), head = new THREE.CylinderGeometry(0.17, 0.1, 0.07, 14); jacks = new THREE.Group();
      for (const a of AT){ const g = new THREE.Group(); g.position.set(a[0], 0, a[1]); for (const [q, m] of [[foot, Y], [post, Y], [post, St], [head, Y]]){ const o = new THREE.Mesh(q, m); o.castShadow = true; g.add(o); } jacks.add(g); } scene.add(jacks); }
    jacks.visible = true; jacks.position.set(pl.x, 0, pl.z); jacks.rotation.y = pl.h; const T = pl.mesh.userData.gearT, away = clamp(1 - (T - 0.02) / 0.1, 0, 1);
    jacks.children.forEach((g, i) => { const h = Math.max(0.2, pl.sus.h + AT[i][2] - 0.03 - away * 0.35); g.children[1].scale.y = Math.min(h, 0.42); g.children[2].scale.set(0.62, h, 0.62); g.children[3].position.y = h; });
  }

  /* ---------- once per step while you fly ---------- */
  wrap('updatePlane', next => function(dt){
    const r = next.apply(this, arguments), pl = game.inPlane; if (!isJet(pl)) return r; watch(pl, dt); fx(pl, dt); sus = pl;
    const T = pl.mesh.userData.gearT, moving = wasT >= 0 && T !== wasT && !(pl.belly === 1 || pl.belly === 2); if (moving && (T === 1 || T === 0)) snd.doors(); wasT = T;
    snd.run('motor', moving ? 0.11 : 0, moving ? (pl.gearDown ? -0.08 : 0.04) + Math.sin(T * 9) * 0.05 : 0);
    snd.run('wind', pl.y > 0.5 ? (1 - T * 0.96) * clamp((pl.v - 45) / 170, 0, 1) ** 1.3 * 0.2 : 0, clamp(pl.v / 260, 0, 1) * 0.9);
    snd.run('grind', pl.belly === 1 ? clamp(pl.v / 40, 0.12, 1) * 0.42 : 0, clamp(pl.v / 70, 0, 1) * 0.5 + R() * 0.16);
    if (pl.belly === 1) game.shake = Math.max(game.shake, 0.1 + 0.3 * clamp(pl.v / 60, 0, 1)); else if (T > 0 && T < 1) game.shake = Math.max(game.shake, 0.012);
    for (let i = 0; i < 3; i++){ const u = legUp(T, i), k = u === 0 && !pl.belly ? 'g' : u === 1 && !warn && T === 1 ? '' : 'r'; if (dot[i].className !== k) dot[i].className = k; }
    return r;
  });
  onHook('event', (type, d) => { if (type === 'jetGearLock' && d.pl === game.inPlane) snd.clunk(d.leg, d.down); else if (type === 'jetBelly') snd.thud(); });
  let look = 0;
  onHook('frame', () => {
    if (game.time > look || game.time < look - 1){ look = game.time + 0.3; const c = LG.camera.position; for (const p of planes) if (!p.acKind){ const G = p.mesh.userData.gearKit, near = p === game.inPlane || Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < 75; if (G.near !== near){ G.near = near; for (const o of G.fine) o.visible = near; } } }   // the thin links of far jets are not drawn
    const pl = game.inPlane, jet = isJet(pl); if (jet) pollPad(); if (!jet && !sus && !warn) return;
    if (!jet || game.state !== 'play'){ setWarn(false, sus); snd.hush(); wasT = -1; }
    lift(jet ? pl : sus && sus.belly ? sus : null); if (!jet && !(sus && sus.belly)) sus = null;
  });
  provide({ jetGear: { toggle: press, hint, get warn(){ return warn; }, LOCK } });
}
