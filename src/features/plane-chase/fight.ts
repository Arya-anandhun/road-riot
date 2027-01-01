// @ts-nocheck — the fight after you take a fighter jet: the police jets get behind you and shoot, and fire missiles that follow
// you. You can turn hard, roll, drop flares, hide, or fly faster than sound: then they slowly fall behind and give up one by one,
// but your jet gets hot. The numbers are in ./rules.ts, how the police jets fly is in ./fighters.ts, the chase itself in ./index.ts
import { L as LG, $, clamp, game, gameEvent, onHook, wrapA } from '@core';
import { fxKit, missileKit } from '../jet-weapons/fx';
import { soundKit } from '../jet-weapons/sound';
import { FIGHT, FLARES, FLARE_S, SOUND, TOP, dodges, heat, lose, wanted } from './rules';

const CSS = `#pcFight{display:grid;grid-template-columns:auto 84px auto;align-items:center;gap:2px 7px;width:fit-content;padding:4px 9px 4px;border-radius:4px;background:rgba(10,6,22,.66);font:700 12px/1.25 var(--ui);letter-spacing:.08em;color:#fff}#pcFight[hidden],#pcFight [hidden]{display:none}
#pcFight i{display:block;height:7px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}#pcFight i u{display:block;height:100%;transform-origin:0 50%;background:#4dff7c}#pcFight .b u{background:#ffb02e}#pcFight .c u{background:#ff4a3a}#pcFight .l u{background:#5ef2ff}#pcFight .h u{background:linear-gradient(90deg,#ffd166,#ff4f3a)}#pcFight em{font-style:normal;min-width:34px}#pcFight .hot{color:#ff6a4a}
#pcMis{display:flex;align-items:center;gap:10px;padding:5px 14px 6px;border-radius:8px;background:rgba(150,10,16,.86);border:2px solid #ff6a5a;color:#fff;font:600 30px/1 var(--display);letter-spacing:.04em;white-space:nowrap;animation:pcM .36s steps(2,jump-none) infinite}#pcMis[hidden]{display:none}#pcMis.warm{background:rgba(120,70,0,.86);border-color:#ffc04a}#pcMis kbd{font:700 17px/1 var(--ui);background:#fff;color:#7a0a10;border-radius:5px;padding:4px 9px;letter-spacing:0}#pcMis b{display:inline-block;font-weight:600}@keyframes pcM{to{background:rgba(255,60,50,.92);border-color:#fff}}
#pcOuch{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,40,20,0) 52%,rgba(255,40,20,.55))}
#touch .pc-only{display:none}body.pcArmed #touch .pc-only,body.afEditing #touch .pc-only{display:grid}body.pcMis #touch [data-af=jflr]{background:rgba(200,20,20,.75);border-color:#fff;box-shadow:0 0 20px #ff4a3a;opacity:1}
@media (max-height:480px),(max-width:640px){#pcFight{font-size:10.5px;grid-template-columns:auto 62px auto}#pcMis{font-size:21px;padding:4px 10px}#pcMis kbd{font-size:13px;padding:3px 7px}html body.touch.pcArmed :is(#radio,#jasTag){display:none}}@media (prefers-reduced-motion:reduce){#pcMis{animation:none}}`;
const SAY = {
  hunt: ['Land that jet now, or we open fire!', 'That jet is not yours! Last warning!'], guns: ['Guns, guns, guns!', 'Hold still, please!', 'I have you in my sights'], missile: ['Missile away!', 'Catch this one!'],
  flares: ['It went for the flares!', 'Hey! No fair!'], dodge: ['How did it miss?', 'What a turn!'], slow: ['Too fast! I am falling behind', 'I can not keep up!', 'My jet will not go any faster!'],
};

export function fightKit(C, say, pick){
  const { scene, camera, renderer, banner, blip, onLand } = LG, V = () => new THREE.Vector3(), q = V(), R = Math.random, J = k => (R() - 0.5) * 2 * k, snd = soundKit();
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const box = document.createElement('div'); box.id = 'pcFight'; box.hidden = true; box.innerHTML = '<span>JET</span><i class="j"><u></u></i><em></em><span>FLARES</span><em style="grid-column:2/4;letter-spacing:.2em"></em><span>LOSING THEM</span><i class="l"><u></u></i><em></em><span>HEAT</span><i class="h"><u></u></i><em></em>'; $('pcEye').after(box);
  const [, uJ, tJ, , tF, nL, uL, tL, nH, uH, tH] = box.children, warn = document.createElement('div'), ouch = document.createElement('div'); warn.id = 'pcMis'; warn.hidden = true; warn.innerHTML = '<b>➤</b><span></span><kbd></kbd>'; $('tc').append(warn); ouch.id = 'pcOuch'; document.body.append(ouch);
  const txt = (e, t) => { if (e._t !== t){ e._t = t; e.textContent = t; } }, bar = (e, k) => { k = Math.round(k * 50) / 50; if (e._k !== k){ e._k = k; e.firstChild.style.transform = `scaleX(${k})`; } }, vis = (e, on) => { if (e.hidden === !!on){ e.hidden = !on; return true; } return false; };
  const S = { on: false, t: 0, lost: 0, gone: 0, heat: 0, hurtT: 0, flares: FLARES, flareT: 0, safe: 0, misT: 0, aim: null, aimT: 0, sayT: 0, beep: 0, ouch: 0, vx: 0, vy: 0, vz: 0, hits: 0, shots: 0, dodged: 0, fooled: 0, told: false };
  let W = null, D = FIGHT.normal;
  const isJet = pl => !!pl && !pl.acKind && LG.planes.includes(pl), talk = k => { if (S.sayT > 0) return; S.sayT = 5; say(pick(SAY[k])); };
  function kit(){
    if (W) return W; const fx = fxKit(), mk = missileKit(fx.root); W = { fx, m: [0, 1, 2].map(() => ({ g: mk(), on: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, sp: 0, t: 0, trail: null, bait: null, miss: false })), busy: false };
    setTimeout(() => { try { renderer.compile(fx.root, camera, scene); } catch (e){ console.warn('plane chase', e); } }, 300); return W;
  }
  function start(){ D = FIGHT[game.raceCfg.diff] || FIGHT.normal; Object.assign(S, { on: true, t: 0, lost: 0, gone: 0, hurtT: 0, flares: FLARES, flareT: 0, safe: 0, misT: D.every * 0.6, aim: null, sayT: 0, hits: 0, shots: 0, dodged: 0, fooled: 0, told: false }); kit(); }
  // FLARES takes the place of F on a phone, so only while you fly
  const up = () => S.on && !!C.pl && game.inPlane === C.pl && C.pl.y >= 3 && !(C.pl.crash > 0); let armed = false;
  const arm = on => { if (on !== armed) document.body.classList.toggle('pcArmed', armed = on); };
  /** you got out: put the missiles and the words away. The fight goes on if you get back in */
  function rest(){ S.aim = null; snd.hush(); arm(false); document.body.classList.remove('pcMis'); warn.hidden = true; if (!box.hidden){ box.hidden = true; LG.agLayoutSoon(); } if (W) for (const m of W.m) if (m.on) gone(m, 1); }
  function stop(){
    if (!S.on) return; S.on = false; rest();
  }

  /* ---------- the police jets' guns ---------- */
  function guns(F, pl, dt){
    const dx = pl.x - F.x, dz = pl.z - F.z, d = F.dist, off = Math.abs(wrapA(Math.atan2(dx, dz) - F.h)); F.burst = (F.burst === undefined ? 0.6 : F.burst) - dt;
    if (F.burst <= -1.1){ F.burst = 0.9 + R() * 1.3; snd.gunOn(false); return; } if (F.burst > 0 || !F.sees || d > 520 || d < 30 || off > 0.6) return;
    if (!F.talked){ F.talked = true; talk('guns'); } for (F.acc = (F.acc || 0) + dt * 10; F.acc >= 1; F.acc--){
      // they aim at where you will be if you keep flying as you did a moment ago: turning makes them miss
      const v = 900 + F.v, t = d / v, a = D.miss * d * (1 + Math.max(0, (pl.gLoad || 1) - 1) * 0.7), sx = Math.sin(F.h) * 6, sz = Math.cos(F.h) * 6, x = F.x + sx, y = F.y + 0.2, z = F.z + sz; q.set(pl.x + S.vx * t + J(a) - x, pl.y + 1.3 + S.vy * t + J(a) - y, pl.z + S.vz * t + J(a) - z).normalize();
      W.fx.tracer(x, y, z, q.x * v, q.y * v, q.z * v, 0.75); W.fx.puff(1, x, y, z, Math.sin(F.h) * F.v, F.vy, Math.cos(F.h) * F.v, 0.06, 3.5, 5, 1.4); S.shots++; }
    W.busy = true; if (d < 420) S.gunS = 0.15;
  }
  function seg(p, x0, y0, z0, x1, y1, z1){ const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = dx * dx + dy * dy + dz * dz || 1, k = clamp(((p.x - x0) * dx + (p.y + 1.3 - y0) * dy + (p.z - z0) * dz) / l, 0, 1); return Math.hypot(x0 + dx * k - p.x, y0 + dy * k - p.y - 1.3, z0 + dz * k - p.z); }
  function bullet(b, x0, y0, z0){
    const pl = C.pl; if (S.on && pl && !(pl.crash > 0) && seg(pl, x0, y0, z0, b.x, b.y, b.z) < 3.6){ S.hits++; hurt(D.bullet, ''); snd.tick(); LG.emitSparks(pl.x + J(2), pl.y + 1 + J(1), pl.z + J(3), 5); return true; }
    if (b.y < 0 && !onLand(b.x, b.z)){ W.fx.splash(b.x, b.z, 1); return true; } return b.y < 0 || b.y < 165 && LG.inBuilding(b.x, b.z, b.y);
  }
  function hurt(hp, part, keep){ const pl = C.pl || game.inPlane; LG.planeCrash.shot(pl, hp, part, keep); if (LG.admin.god) return; S.ouch = Math.min(1, S.ouch + (part ? 1 : 0.35)); game.shake = Math.max(game.shake, part ? 0.8 : 0.18); }

  /* ---------- missiles ---------- */
  function aim(pl, list, dt){
    const live = W.m.filter(m => m.on).length; S.misT -= dt; S.safe -= dt; if (S.safe > 0 && S.aim){ S.aim = null; S.misT = 4; }
    if (!S.aim){ if (S.misT > 0 || live >= (D.guns > 2 ? 2 : 1) || pl.y < 45) return; let best = null; for (const F of list) if ((F.st === 'hunt' || F.st === 'attack') && F.sees && F.dist > 150 && F.dist < 800 && Math.abs(wrapA(Math.atan2(pl.x - F.x, pl.z - F.z) - F.h)) < 0.7 && (!best || F.dist < best.dist)) best = F; if (best){ S.aim = best; S.aimT = 1.7; } return; }
    const F = S.aim; if (F.st === 'leave' || F.st === 'off' || !F.sees || F.dist > 1000){ S.aim = null; S.misT = 3; return; } if ((S.aimT -= dt) > 0) return;
    S.aim = null; S.misT = D.every * (0.8 + R() * 0.5); const m = W.m.find(m => !m.on); if (!m) return; const s = Math.sin(F.h), c = Math.cos(F.h);
    Object.assign(m, { on: true, t: 0, x: F.x + c * 3, y: F.y - 1, z: F.z - s * 3, dx: s, dy: 0, dz: c, sp: F.v + 40, trail: W.fx.trailStart(), bait: null, miss: false, eta: 9 }); m.g.visible = true; m.g.userData.flame.visible = true; snd.launch(); talk('missile'); gameEvent('chaseMissile', { st: 'fired' }); W.busy = true;
  }
  function gone(m, boom){ m.on = m.g.visible = false; if (m.trail) m.trail.live = false; m.trail = null; if (boom){ const d = camera.position.distanceTo(q.set(m.x, m.y, m.z)); W.fx.explode(m.x, m.y, m.z, clamp(d / 260, 0.8, 1.8), 0xff8a3a); snd.boom(d, 0.8); } }
  function missiles(pl, dt){
    let near = null; for (const m of W.m){ if (!m.on) continue; m.t += dt; m.sp = Math.min(Math.max(470, Math.min(pl.v + 150, 540)), m.sp + 260 * dt); const T = m.bait || pl;
      if (m.bait){ m.bait.vy -= 7 * dt; m.bait.y += m.bait.vy * dt; m.bait.x += m.bait.vx * dt; m.bait.z += m.bait.vz * dt; }
      const ax = T.x - m.x, ay = T.y + 1 - m.y, az = T.z - m.z, d = Math.hypot(ax, ay, az), k = d / m.sp, lx = m.bait ? 0 : S.vx * k, ly = m.bait ? 0 : S.vy * k, lz = m.bait ? 0 : S.vz * k;
      const close = m.sp - (S.vx * m.dx + S.vy * m.dy + S.vz * m.dz); m.eta = m.bait ? 9 : d / Math.max(40, close);
      if (!m.bait && !m.miss && dodges(m.eta, pl.gLoad || 1, pl.trick === 'roll')){ m.miss = true; S.dodged++; talk('dodge'); gameEvent('chaseMissile', { st: 'dodged' }); m.end = m.t + 1.3; }
      if (!m.miss){ q.set(ax + lx, ay + ly, az + lz).normalize(); const a = Math.acos(clamp(q.x * m.dx + q.y * m.dy + q.z * m.dz, -1, 1)), g = a > 1e-4 ? Math.min(1, (d < 300 ? 2.4 : 1.1) * dt / a) : 1; m.dx += (q.x - m.dx) * g; m.dy += (q.y - m.dy) * g; m.dz += (q.z - m.dz) * g; const l = Math.hypot(m.dx, m.dy, m.dz) || 1; m.dx /= l; m.dy /= l; m.dz /= l; }
      const x0 = m.x, y0 = m.y, z0 = m.z; m.x += m.dx * m.sp * dt; m.y += m.dy * m.sp * dt; m.z += m.dz * m.sp * dt; m.g.position.set(m.x, m.y, m.z); m.g.rotation.set(-Math.asin(clamp(m.dy, -1, 1)), Math.atan2(m.dx, m.dz), m.t * 3); W.fx.trailPt(m.trail, m.x - m.dx * 1.4, m.y - m.dy * 1.4, m.z - m.dz * 1.4, m.dx, m.dy, m.dz, dt);
      if (m.bait ? d < 14 : !m.miss && seg(pl, x0, y0, z0, m.x, m.y, m.z) < 6){ const hit = !m.bait; gone(m, 1); if (hit){ const P = ['wl', 'wr', 'tail', 'el']; hurt(D.missile, pick(P)); gameEvent('chaseMissile', { st: 'hit' }); } continue; }
      if (m.t > 9 || m.end && m.miss && m.t > m.end || m.y < 1 || m.y < 165 && LG.inBuilding(m.x, m.z, m.y)){ gone(m, 1); continue; }
      if (!m.bait && !m.miss && (!near || m.eta < near.eta)) near = m;
    } return near;
  }
  /** drop flares: every missile that follows you goes for them instead */
  function flare(){
    const pl = C.pl; if (!up() || game.state !== 'play' || game.faint > 0) return false; if (S.flares < 1){ snd.dry(); return false; } S.flares--; S.safe = 1.6; const s = Math.sin(pl.h), c = Math.cos(pl.h);
    for (let i = 0; i < 10; i++) C.fleet().flare({ x: pl.x, y: pl.y, z: pl.z, h: pl.h, v: pl.v }, 1.06, 90); blip(300, .1, 'sawtooth');
    for (const m of W.m) if (m.on && !m.bait && !m.miss){ m.bait = { x: pl.x - s * 12, y: pl.y - 2, z: pl.z - c * 12, vx: s * pl.v * 0.5, vy: 3, vz: c * pl.v * 0.5 }; S.fooled++; talk('flares'); gameEvent('chaseMissile', { st: 'fooled' }); }
    return true;
  }

  /* ---------- once per step while you fly the jet you took ---------- */
  function step(pl, list, dt){
    S.t += dt; S.sayT -= dt; const k = Math.min(1, dt * 3), cp = Math.cos(pl.p) * pl.v, vx = Math.sin(pl.h) * cp, vy = Math.sin(pl.p) * pl.v, vz = Math.cos(pl.h) * cp; S.vx += (vx - S.vx) * k; S.vy += (vy - S.vy) * k; S.vz += (vz - S.vz) * k;
    if (S.flares < FLARES && (S.flareT += dt) > FLARE_S){ S.flareT = 0; S.flares++; }
    if (S.t > D.first){ const was = S.lost; S.lost = lose(D, S.lost, pl.v, dt); if (S.lost > 0.12 && was <= 0.12) talk('slow'); }
    const max = wanted(D, 1e9, S.lost); let n = 0; for (const F of list) if (F.st !== 'leave') n++; if (n > max){ let w = null; for (const F of list) if (F.st !== 'leave' && (!w || F.dist > w.dist)) w = F; w.st = 'leave'; w.t = 5; w.sees = false; S.gone++; S.sayT = 0; talk('slow'); blip(700 + S.gone * 80, .12, 'triangle'); }
    S.gunS = (S.gunS || 0) - dt; if (C.air && !(pl.crash > 0)){ for (const F of list) if (F.st === 'attack') guns(F, pl, dt); aim(pl, list, dt); } else if (S.aim){ S.aim = null; S.misT = 3; } snd.gunOn(S.gunS > 0);
    const m = missiles(pl, dt); if (!S.on) return false; words(pl, m, dt); return S.lost >= 1;
  }
  function words(pl, m, dt){
    const on = !!(m || S.aim) && game.state === 'play', hot = on && !!m; vis(warn, on); document.body.classList.toggle('pcMis', hot); if (on){
      const a = m || S.aim, r = wrapA(Math.atan2(a.x - pl.x, a.z - pl.z) - pl.h); warn.className = hot ? '' : 'warm'; warn.firstChild.style.transform = `rotate(${(-Math.PI / 2 - r).toFixed(2)}rad)`; txt(warn.children[1], hot ? 'MISSILE!' : 'MISSILE LOCK'); const t = hot && m.eta < 1.3 ? 'TURN HARD' : S.flares > 0 ? LG.isTouch ? 'FLARES' : LG.PAD.on ? 'R3 · flares' : LG.keyName('heliDown') + ' · flares' : 'TURN HARD'; txt(warn.children[2], t);
      if ((S.beep -= dt) <= 0){ S.beep = hot ? clamp(m.eta * 0.09, 0.07, 0.3) : 0.34; snd.beep(hot ? 1500 : 980); } }
    const d = pl.dmg ? pl.dmg.hp : 100; let ch = vis(box, C.air || S.lost > 0); bar(uJ, d / 100); uJ.className = d > 60 ? 'j' : d > 30 ? 'b' : 'c'; txt(tJ, Math.ceil(d) + '%'); txt(tF, '●'.repeat(S.flares) + '○'.repeat(FLARES - S.flares)); const l = S.lost > 0.01; for (const e of [nL, uL, tL]) ch = vis(e, l) || ch; if (l){ bar(uL, S.lost); txt(tL, Math.floor(S.lost * 100) + '%'); } hotRow(); if (ch) LG.agLayoutSoon();
  }
  function hotRow(){ const h = S.heat > 0.15; let ch = false; for (const e of [nH, uH, tH]) ch = vis(e, h) || ch; if (h){ bar(uH, S.heat); txt(tH, S.heat >= 1 ? 'TOO HOT' : ''); nH.classList.toggle('hot', S.heat > 0.75); } return ch; }

  /* ---------- faster than sound for too long: the jet gets too hot. Always, also without the police ---------- */
  let was = null;
  onHook('play', dt => {
    const pl = game.inPlane, jet = isJet(pl) && !(pl.crash > 0) && !(LG.jetChallenges && LG.jetChallenges.now) && !LG.admin.god; if (pl !== was){ was = pl; S.heat = 0; } if (!jet){ if (S.heat) S.heat = 0; if (!S.on && !box.hidden) box.hidden = true; }
    else { const a = S.heat; S.heat = heat(a, pl.v, dt); if (S.heat >= 1){ if ((S.hurtT -= dt) <= 0){ S.hurtT = 1; LG.planeCrash.shot(pl, 4, '', 25); game.shake = Math.max(game.shake, 0.3); blip(180, .18, 'sawtooth'); } if (a < 1){ banner('TOO HOT!', 'Fly slower than sound or parts will break', 'var(--peach)'); S.hurtT = 1; } }
      else if (S.heat > 0.7 && a <= 0.7 && pl.v >= SOUND) banner('', 'The jet is getting hot', 'var(--peach)');
      if (!S.on){ const show = S.heat > 0.15; let ch = vis(box, show); if (show){ const d = pl.dmg ? pl.dmg.hp : 100; bar(uJ, d / 100); uJ.className = d > 60 ? 'j' : d > 30 ? 'b' : 'c'; txt(tJ, Math.ceil(d) + '%'); txt(tF, '–'); for (const e of [nL, uL, tL]) vis(e, false); } ch = hotRow() || ch; if (ch) LG.agLayoutSoon(); } }
    if (W && W.busy){ const fly = W.m.some(m => m.on); W.busy = W.fx.step(dt, bullet) || fly; }
  });
  onHook('frame', rdt => { if (S.ouch > 0 || ouch._o){ S.ouch = Math.max(0, S.ouch - rdt * 1.6); const o = Math.round(S.ouch * 20) / 20; if (ouch._o !== o){ ouch._o = o; ouch.style.opacity = o; } } if (S.on && game.state !== 'play') snd.hush(); arm(up()); pad(); });
  onHook('start', () => { stop(); S.heat = 0; box.hidden = true; if (W){ for (const m of W.m) if (m.on) gone(m); W.fx.clear(); W.busy = false; } });

  /* ---------- the flares button: G, the right stick pressed, or FLARES on a phone ---------- */
  addEventListener('keydown', e => { if (e.repeat || !up() || game.rebinding || e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (LG.keyCode(e.code) === 'KeyG') flare(); });
  let padWas = false; function pad(){ if (!S.on || !LG.PAD.on || !navigator.getGamepads) return; let p = false; for (const g of navigator.getGamepads()) if (g && g.connected){ p = !!g.buttons[11] && g.buttons[11].pressed; break; } if (p && !padWas) flare(); padWas = p; }
  const b = document.createElement('button'); b.dataset.af = 'jflr'; b.className = 'pc-only'; b.textContent = 'FLARES'; b.setAttribute('aria-label', 'Drop flares'); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); flare(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); (document.querySelector('#touch .pad') || $('touch')).append(b);

  return { S, TOP, start, stop, rest, step, flare, talk, get D(){ return D; }, get missiles(){ return W ? W.m : []; }, want: () => wanted(D, S.t, S.lost) };
}
