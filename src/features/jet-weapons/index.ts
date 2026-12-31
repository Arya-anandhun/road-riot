// @ts-nocheck — the Storm Hawk's weapons and the practice range out at sea.
//  - hold J: the gun (tracers, heat: let it cool or it locks up for a moment). K: a missile that homes on whatever is locked
//  - keep the nose near a target and the box closes in on it; when it turns pink the lock is on
//  - fly through the ring east of the airport (or use the hangar panel) for a 90 second score run
// Only the practice targets in ./targets.ts can be hit. Shots at the city, cars, people or planes do nothing but a puff.
import { L as LG, provide, $, MAP_DRAWERS, clamp, fmtR, game, gameEvent, onHook, raw, wrap } from '@core';
import { fxKit, missileKit } from './fx';
import { soundKit } from './sound';
import { targetKit, RC, RING } from './targets';

/** after the vehicle feel (738) and before the game starts (740) */
export const slot = '739-a-jet-weapons';

declare module '../../core/legacy-api' {
  interface ModuleApi {
    /** the practice range: start(), stop(), active, best (used by the hangar panel) */
    jetRange: any;
    jetWeapons: any;
  }
}

const RUN_T = 90, RELOAD = 5, GUN_V = 1000, GUN_RANGE = 1250, LOCK_RANGE = 2300, RATE = 18, FULL_PAY = 5;   // seconds, metres per second, metres, shots per second, fully paid runs a day
const CSS = `#jwHud{position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden;display:none}body.jwOn #jwHud{display:block}
#jwHud>*{position:absolute;left:0;top:0;will-change:transform}
#jwAim{width:34px;height:34px;margin:-17px 0 0 -17px;opacity:.85;background:linear-gradient(#fff,#fff) 50% 0/2px 10px,linear-gradient(#fff,#fff) 50% 100%/2px 10px,linear-gradient(#fff,#fff) 0 50%/10px 2px,linear-gradient(#fff,#fff) 100% 50%/10px 2px,radial-gradient(circle,#fff 1.6px,transparent 2.2px);background-repeat:no-repeat;filter:drop-shadow(0 0 2px #000)}
#jwAim.hit{filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 5px #ff4fa3) hue-rotate(0);transform-origin:50% 50%}#jwAim::after{content:'';position:absolute;inset:3px;opacity:0;background:linear-gradient(45deg,transparent 47%,#ff5a4a 47% 53%,transparent 53%),linear-gradient(-45deg,transparent 47%,#ff5a4a 47% 53%,transparent 53%);-webkit-mask:radial-gradient(circle,transparent 5px,#000 6px);mask:radial-gradient(circle,transparent 5px,#000 6px)}#jwAim.hit::after{opacity:1}
#jwLead{width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #ffd166;border-radius:50%;box-sizing:border-box;box-shadow:0 0 3px #000,inset 0 0 3px #000}#jwLead::after{content:'';position:absolute;inset:9px;border-radius:50%;background:#ffd166}#jwLead.on{border-color:#6dff8a;box-shadow:0 0 9px #6dff8a}#jwLead.on::after{background:#6dff8a}
#jwBox{color:#5ef2ff;--c:linear-gradient(currentColor,currentColor)}#jwBox i{position:absolute;inset:0;background:var(--c) 0 0/28% 2.5px,var(--c) 0 0/2.5px 28%,var(--c) 100% 0/28% 2.5px,var(--c) 100% 0/2.5px 28%,var(--c) 0 100%/28% 2.5px,var(--c) 0 100%/2.5px 28%,var(--c) 100% 100%/28% 2.5px,var(--c) 100% 100%/2.5px 28%;background-repeat:no-repeat;filter:drop-shadow(0 0 2px #000)}
#jwBox u{position:absolute;inset:9%;border:2.5px solid;transform:rotate(45deg) scale(.72);display:none;filter:drop-shadow(0 0 2px #000)}#jwBox.on{color:#ff4f7e}#jwBox.on u{display:block}
#jwBox b,#jwArrow b{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:5px;white-space:nowrap;font:700 11px/1.2 var(--ui);letter-spacing:.1em;text-shadow:0 0 3px #000,0 1px 2px #000}
#jwArrow{width:30px;height:30px;margin:-15px 0 0 -15px;color:#ffd166}#jwArrow i{position:absolute;inset:0;background:currentColor;clip-path:polygon(100% 50%,20% 8%,42% 50%,20% 92%);filter:drop-shadow(0 0 3px #000)}
#jwPop{font:600 30px/1 var(--display);color:#ffd166;white-space:nowrap;text-shadow:0 0 4px #000,0 2px 2px #000}
#jwAmmo{display:none;align-items:center;gap:12px;font:700 11px/1 var(--ui);letter-spacing:.12em;padding:5px 10px 4px;border-radius:7px;background:rgba(10,6,22,.55)}body.jwOn #jwAmmo{display:flex}
#jwAmmo span{display:flex;align-items:center;gap:4px}#jwAmmo .m{width:7px;height:22px;border-radius:4px 4px 1px 1px;background:linear-gradient(0deg,#ffd166 var(--f,100%),rgba(255,255,255,.2) 0)}#jwAmmo .m.ok{background:#ffd166;box-shadow:0 0 6px rgba(255,209,102,.7)}
#jwAmmo .h{width:74px;height:7px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}#jwAmmo .h i{display:block;height:100%;width:100%;transform:scaleX(0);transform-origin:0 50%;background:linear-gradient(90deg,#5ef2ff,#ffd166 60%,#ff4f3a)}#jwAmmo.hot{color:#ff6a4a}#jwAmmo.hot .h i{background:#ff4f3a}
#jwRun{display:grid;grid-template-columns:auto auto auto;gap:0 18px;align-items:baseline;justify-content:center;background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:5px 16px 6px;box-sizing:border-box}#jwRun[hidden]{display:none}
#jwRun b{font:600 34px/.95 var(--display);font-variant-numeric:tabular-nums}#jwRun b:nth-child(1){color:#5ef2ff}#jwRun b:nth-child(2){color:#ffd166}#jwRun b:nth-child(3){color:#ff7ab8}#jwRun.low b:nth-child(1){color:#ff5a4a}#jwRun small{grid-column:1/-1;font-size:11px;letter-spacing:.08em;color:var(--mute);text-align:center}#jwRun u{grid-column:1/-1;height:3px;border-radius:2px;background:#ff7ab8;transform-origin:0 50%;transform:scaleX(0)}
#touch .jw-only{display:none}body.jwOn #touch .jw-only,body.afEditing #touch .jw-only{display:grid}
body.afLay #touch [data-af=jgun]{border-color:rgba(255,209,102,.95);background:radial-gradient(circle at 50% 30%,rgba(255,209,102,.34),rgba(70,44,8,.5) 72%)}body.afLay #touch [data-af=jmis]{border-color:rgba(255,90,110,.95);background:radial-gradient(circle at 50% 30%,rgba(255,90,110,.32),rgba(70,8,24,.5) 72%)}body.jwLock #touch [data-af=jmis]{box-shadow:0 0 16px #ff4f7e,inset 0 0 12px rgba(255,79,126,.6);opacity:1}
@media (max-height:480px),(max-width:640px){#jwRun{padding:3px 12px 4px;gap:0 14px}#jwRun b{font-size:25px}#jwRun small{font-size:10px}#jwAmmo{gap:9px}#jwPop{font-size:24px}#jwBox b,#jwArrow b{font-size:10px}}`;
const HTML = `<div id="jwHud"><div id="jwAim"></div><div id="jwLead" hidden></div><div id="jwBox" hidden><i></i><u></u><b></b></div><div id="jwArrow" hidden><i></i><b></b></div><div id="jwPop" hidden></div></div>`;

export function init(): void {
  const { scene, camera, isTouch, banner, addCash, renderer, groundAt, hasGround, onLand, inHillBox, hillH, grid, islandBoxes, skyCones, PAD } = LG;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const tmp = document.createElement('div'); tmp.innerHTML = HTML; document.body.append(...tmp.childNodes);
  const ammo = document.createElement('div'); ammo.id = 'jwAmmo'; ammo.innerHTML = `<span>${'<i class="m ok"></i>'.repeat(4)}</span><span><em style="font-style:normal">GUN</em><i class="h"><i></i></i></span>`; $('br').prepend(ammo);
  const runBox = document.createElement('div'); runBox.id = 'jwRun'; runBox.hidden = true; runBox.innerHTML = '<b></b><b></b><b></b><u></u><small></small>'; $('tc').append(runBox);
  const uAim = $('jwAim'), uLead = $('jwLead'), uBox = $('jwBox'), uBoxT = uBox.querySelector('b'), uArrow = $('jwArrow'), uArrowI = uArrow.querySelector('i'), uArrowT = uArrow.querySelector('b'), uPop = $('jwPop'), uMis = [...ammo.querySelectorAll('.m')], uHeat = ammo.querySelector('.h i'), uGun = ammo.querySelector('em'), uRun = [...runBox.children];
  const snd = soundKit(), V = () => new THREE.Vector3(), vA = V(), vB = V(), vN = V(), vL = V(), vD = V();
  const txt = (el, t) => { if (el._t !== t){ el._t = t; el.textContent = t; } }, vis = (el, on) => { if (el.hidden === !!on) el.hidden = !on; }, cls = (el, c, on) => { if (el['_' + c] !== !!on){ el['_' + c] = !!on; el.classList.toggle(c, !!on); } };
  const shake = k => { if (game.camShakeK !== 0) game.shake = Math.max(game.shake, k); };

  /* ================= what is going on right now ================= */
  const S = { on: false, pl: null, firing: false, heat: 0, hot: false, acc: 0, coolT: 0, tgt: null, lock: 0, locked: false, beepT: 0, toneT: 0, aimT: 0, hitT: 0, popT: 0, tipT: 0, tipped: false, near: false };
  const mis = [0, 1, 2, 3].map(() => ({ ready: true, t: 0 })), ORDER = [0, 3, 1, 2];   // on the wings: ready, or seconds until the next one is there
  const POS = [[-3.75, -0.44, -2.33], [-2.45, -0.44, -1.35], [2.45, -0.44, -1.35], [3.75, -0.44, -2.33]];   // used when the jet model has no missiles of its own to hide
  const RUN = { st: '', t: 0, score: 0, combo: 0, comboT: 0, hits: 0, wait: 0 };
  const T = { gun: false }, padB = {};
  // the models and effects are only made the first time you sit in a jet
  let W = null;
  function kit(){
    if (W) return W; const fx = fxKit(), tg = targetKit(fx.root), mk = missileKit(fx.root);
    W = { fx, tg, fly: [0, 1, 2, 3].map(() => ({ g: mk(), on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dy: 0, dz: 1, sp: 0, t: 0, tgt: null, trail: null })), busy: false };
    setTimeout(() => { try { renderer.compile(fx.root, camera, scene); } catch (e){ console.warn('jet weapons', e); } }, 700);   // get the shaders ready now, so the first shot doesn't stutter
    return W;
  }
  const isJet = () => { const p = game.inPlane; return !!p && !p.acKind && LG.planes.includes(p); };
  const wingMissile = (pl, i) => { const L = pl.mesh.userData.missiles; return L && L[i]; };
  function showMissiles(pl){ for (let i = 0; i < 4; i++){ const m = wingMissile(pl, i); if (m) m.visible = mis[i].ready; } }
  function getIn(pl){
    kit(); Object.assign(S, { on: true, pl, firing: false, heat: 0, hot: false, acc: 0, tgt: null, lock: 0, locked: false }); for (const m of mis) m.ready = true; showMissiles(pl);
    if (!S.tipped) S.tipT = 6;
  }
  // out of the jet, crashed, or another game mode: everything quiet and put away. Missiles in the air just finish their flight
  function getOut(){
    if (!S.on) return; S.on = false; for (const m of mis) m.ready = true; showMissiles(S.pl); S.pl = null; S.tgt = null; S.firing = S.locked = T.gun = false; S.lock = S.heat = 0; S.hot = false; snd.hush();
    if (RUN.st) endRun('stop'); ui(false);
  }
  function ui(on){ cls(document.body, 'jwOn', on); if (!on){ cls(document.body, 'jwLock', false); for (const e of [uLead, uBox, uArrow, uPop, runBox]) vis(e, false); S.popT = 0; } }

  /* ================= hitting things ================= */
  // the nearest distance between a point and one step of a flight, squared
  function segD2(p, x0, y0, z0, x1, y1, z1){ const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = dx * dx + dy * dy + dz * dz || 1, k = clamp(((p.x - x0) * dx + (p.y - y0) * dy + (p.z - z0) * dz) / l, 0, 1), a = x0 + dx * k - p.x, b = y0 + dy * k - p.y, c = z0 + dz * k - p.z; return a * a + b * b + c * c; }
  function inBox(x, y, z){
    if (y > 200) return false; if (Math.abs(x) < 480 && Math.abs(z) < 480){ const c = grid[Math.floor((x + 480) / 80)], L = c && c[Math.floor((z + 480) / 80)]; if (L) for (const B of L) if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1 && y < B.h) return true; }
    for (const B of islandBoxes) if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1 && y < B.h) return true; return false;
  }
  // what a shot runs into that is not a target: 0 nothing, 1 the ground or a building (a puff), 2 the sea (a splash)
  function solid(x, y, z){
    if (y > 360) return 0; for (const c of skyCones) if (y > 2){ const d = Math.hypot(x - c.x, z - c.z); if (d < c.R && y < c.H * (1 - d / c.R)) return 1; }
    if (inBox(x, y, z)) return 1; if (y > 120 && !inHillBox(x, z)) return 0;
    if (!onLand(x, z)) return y < 0 ? 2 : 0; const g = inHillBox(x, z) ? Math.max(0, hillH(x, z)) : hasGround(x, z) ? groundAt(x, z, y + 4) : 0; return y < g ? 1 : 0;
  }
  function bulletHit(b, x0, y0, z0){
    if (S.near) for (const t of W.tg.list) if (t.on && segD2(t, x0, y0, z0, b.x, b.y, b.z) < (t.K.r + 1.5) ** 2){ hit(t, 'gun', b.x, b.y, b.z); return true; }
    const s = solid(b.x, b.y, b.z) || solid((b.x + x0) / 2, (b.y + y0) / 2, (b.z + z0) / 2); if (!s) return false;
    const k = b.vy < -1 ? clamp((0 - y0) / (b.y - y0 || -1), 0, 1) : 1; if (s === 2) W.fx.splash(x0 + (b.x - x0) * k, z0 + (b.z - z0) * k, 1); else W.fx.smoke(x0, Math.max(0.4, y0), z0, 1, 2.2, 0.72, 0.5); return true;
  }
  function hit(t, how, x, y, z){
    const pl = S.pl, d = pl ? Math.hypot(t.x - pl.x, t.y - pl.y, t.z - pl.z) : 600; S.hitT = 0.12;
    if (how === 'gun' && --t.hp > 0){ t.hurt = 0.18; snd.tick(); for (let i = 0; i < 5; i++) W.fx.puff(3, x, y, z, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.35, 1.6, 0.6, 1, 1, -10); return; }
    const big = how === 'missile', far = clamp(d / 300, 1, 2.2), col = t.kind === 'balloon' ? 0xff6a1a : t.kind === 'raft' ? 0xf6f4ee : 0xff6a1a, raft = t.kind === 'raft';
    W.tg.kill(t, RUN.st === 'on' ? 9 : 25);
    if (t.kind === 'balloon'){ W.fx.pop(t.x, t.y, t.z, 0xff6a1a, 0xf6f4ee); snd.pop(d); if (big){ W.fx.explode(t.x, t.y, t.z, 0.85 * far, col); snd.boom(d, 0.8); } }
    else { W.fx.explode(t.x, raft ? 3.5 : t.y, t.z, (raft ? 1.25 : 1) * far, col, t.vx, t.vy, t.vz); snd.boom(d, 1); if (raft) W.fx.splash(t.x, t.z, 7); }
    if (big || t.kind !== 'balloon') shake(clamp(0.75 - d / 700, 0.05, 0.7)); if (S.tgt === t){ S.tgt = null; S.lock = 0; }
    let got = 0; if (RUN.st === 'on'){ RUN.combo = Math.min(5, RUN.combo + 1); RUN.comboT = 7; RUN.hits++; got = t.K.pts * RUN.combo; RUN.score += got; }
    S.popT = 1.1; S.px = t.x; S.py = t.y + 5; S.pz = t.z; txt(uPop, got ? `+${got}${RUN.combo > 1 ? ` ×${RUN.combo}` : ''}` : how === 'bump' ? 'BUMP!' : 'HIT!');
    if (RUN.st === 'on' && game.actx && !game.muted) LG.blip(660 + RUN.combo * 130, .1, 'triangle'); gameEvent('jetHit', { kind: t.kind, how, pts: got, run: RUN.st === 'on' });
  }

  /* ================= missiles ================= */
  function launch(){
    const pl = S.pl; if (!S.on || !pl || pl.crash > 0 || game.faint > 0 || game.state !== 'play') return false; if (pl.y < 4){ banner('', 'Take off first, then fire'); snd.dry(); return false; }
    const i = ORDER.find(k => mis[k].ready), m = W.fly.find(q => !q.on); if (i === undefined || !m){ snd.dry(); return false; }
    const wm = wingMissile(pl, i), M = pl.mesh; M.updateMatrixWorld(); if (wm) wm.getWorldPosition(vA); else vA.fromArray(POS[i]).applyMatrix4(M.matrixWorld); vB.set(0, -1, 0).transformDirection(M.matrixWorld);
    mis[i].ready = false; if (!mis.some(q => q.t > 0)) mis[i].t = RELOAD; if (wm) wm.visible = false;
    noseOf(pl, vN); Object.assign(m, { on: true, t: 0, x: vA.x, y: vA.y, z: vA.z, dx: vN.x, dy: vN.y, dz: vN.z, vx: vN.x * pl.v + vB.x * 5, vy: vN.y * pl.v + vB.y * 5, vz: vN.z * pl.v + vB.z * 5, sp: Math.max(60, pl.v), tgt: S.locked ? S.tgt : null, trail: null, h: pl.h, p: pl.p });
    m.g.visible = true; m.g.userData.flame.visible = false; m.g.position.copy(vA); m.g.rotation.set(-pl.p, pl.h, -pl.r); snd.launch(); shake(0.1); if (!m.tgt) say(S.tgt ? 'NO LOCK YET' : 'NO TARGET'); gameEvent('jetMissile', { locked: !!m.tgt }); return true;
  }
  const say = t => { S.popT = 0.9; S.px = null; txt(uPop, t); };
  function missileEnd(m, how){ m.on = m.g.visible = false; if (m.trail){ m.trail.live = false; m.trail = null; } if (how === 1) W.fx.smoke(m.x, Math.max(0.6, m.y), m.z, 5, 5, 0.6, 0.55); else if (how === 2) W.fx.splash(m.x, m.z, 4); else if (how === 3) W.fx.smoke(m.x, m.y, m.z, 4, 4, 0.75, 0.5); }
  function stepMissiles(dt){
    let any = false; for (const m of W.fly){ if (!m.on) continue; any = true; m.t += dt; const x0 = m.x, y0 = m.y, z0 = m.z;
      if (m.t < 0.3){ m.vy -= 16 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; }   // it drops off the wing first
      else {
        if (!m.trail){ m.trail = W.fx.trailStart(); m.g.userData.flame.visible = true; for (let i = 0; i < 4; i++) W.fx.puff(0, m.x - m.dx * 2, m.y - m.dy * 2, m.z - m.dz * 2, m.vx * 0.8, m.vy, m.vz * 0.8, 0.45, 0.5, 1.9, 1, 1, 0.5); W.fx.puff(1, m.x - m.dx * 1.5, m.y, m.z - m.dz * 1.5, m.vx, m.vy, m.vz, 0.12, 4, 6, 0.8); }
        m.sp = Math.min(640, m.sp + (m.sp < 300 ? 420 : 240) * dt); const t = m.tgt;
        if (t && t.on){ const d = Math.hypot(t.x - m.x, t.y - m.y, t.z - m.z), k = d / m.sp; vD.set(t.x + t.vx * k - m.x, t.y + t.vy * k - m.y, t.z + t.vz * k - m.z).normalize(); const a = Math.acos(clamp(vD.x * m.dx + vD.y * m.dy + vD.z * m.dz, -1, 1)), mx = (1.1 + Math.min(3, (m.t - 0.3) * 3.5) + (d < 260 ? 3 : 0)) * dt, q = a > 1e-4 ? Math.min(1, mx / a) : 1; m.dx += (vD.x - m.dx) * q; m.dy += (vD.y - m.dy) * q; m.dz += (vD.z - m.dz) * q; const l = Math.hypot(m.dx, m.dy, m.dz) || 1; m.dx /= l; m.dy /= l; m.dz /= l; }
        else m.tgt = null;
        m.x += m.dx * m.sp * dt; m.y += m.dy * m.sp * dt; m.z += m.dz * m.sp * dt; m.h = Math.atan2(m.dx, m.dz); m.p = Math.asin(clamp(m.dy, -1, 1)); m.g.rotation.set(-m.p, m.h, m.t * 3); const f = m.g.userData.flame; f.scale.set(1, 1, 0.8 + Math.random() * 0.5);
        W.fx.trailPt(m.trail, m.x - m.dx * 1.4, m.y - m.dy * 1.4, m.z - m.dz * 1.4, m.dx, m.dy, m.dz, dt);
      }
      m.g.position.set(m.x, m.y, m.z); let got = null; if (S.near) for (const t of W.tg.list) if (t.on && segD2(t, x0, y0, z0, m.x, m.y, m.z) < (t.K.r + (t === m.tgt ? 3 : 1)) ** 2){ got = t; break; }
      if (got){ hit(got, 'missile', m.x, m.y, m.z); for (const t of W.tg.list) if (t.on && Math.hypot(t.x - got.x, t.y - got.y, t.z - got.z) < 22) hit(t, 'missile', t.x, t.y, t.z); missileEnd(m, 0); continue; }
      const s = solid(m.x, m.y, m.z) || solid((m.x + x0) / 2, (m.y + y0) / 2, (m.z + z0) / 2); if (s) missileEnd(m, s); else if (m.t > 6.5) missileEnd(m, 3);
    } return any;
  }

  /* ================= flying with it: trigger, heat, lock ================= */
  const noseOf = (pl, v) => { const c = Math.cos(pl.p); return v.set(Math.sin(pl.h) * c, Math.sin(pl.p), Math.cos(pl.h) * c); };
  function pollPad(){   // RB held = gun, D-pad up = missile (the rest of the controller is in src/systems/more-to-do)
    if (!PAD.on || !navigator.getGamepads) return false; let g = null; for (const p of navigator.getGamepads()) if (p && p.connected){ g = p; break; } if (!g) return false;
    const dn = i => !!g.buttons[i] && g.buttons[i].pressed, up = dn(12); if (up && !padB.up) launch(); padB.up = up; return dn(5);
  }
  function shoot(pl, dt){
    const want = !(game.faint > 0) && !!(raw.KeyJ || T.gun || pollPad()), fire = want && !S.hot;
    if (want && S.hot && !S.want) snd.dry(); S.want = want;
    if (fire !== S.firing){ S.firing = fire; snd.gunOn(fire); if (fire) S.acc = 1; } else if (fire) snd.gunOn(true);
    if (!fire){ if ((S.coolT -= dt) <= 0) S.heat = Math.max(0, S.heat - dt * (S.hot ? 0.36 : 0.5)); if (S.hot && S.heat < 0.25){ S.hot = false; snd.ready(); } return; }
    S.heat += dt * 0.27; S.coolT = 0.25; S.aimT = 3; if (S.heat >= 1){ S.heat = 1; S.hot = true; S.firing = false; snd.gunOn(false); snd.hot(); }
    pl.mesh.updateMatrixWorld(); const u = pl.mesh.userData.gun || { x: 0.8, y: 0.34, z: 4.3 };
    for (S.acc += dt * RATE; S.acc >= 1; S.acc--){
      vA.set(u.x, u.y, u.z).applyMatrix4(pl.mesh.matrixWorld); noseOf(pl, vN); vD.copy(vN).multiplyScalar(900).add(vB.set(pl.x, pl.y + 1.3, pl.z)).sub(vA).normalize();
      // a little help: when the nose is nearly on the lead marker the shots go exactly there
      if (S.leadOk){ const a = Math.acos(clamp(vN.dot(vL), -1, 1)); if (a < 0.062){ vB.copy(S.lead).sub(vA).normalize(); vD.lerp(vB, clamp((0.062 - a) / 0.024, 0, 1)); } }
      vD.x += (Math.random() - 0.5) * 0.004; vD.y += (Math.random() - 0.5) * 0.004; vD.z += (Math.random() - 0.5) * 0.004; vD.normalize(); const v = GUN_V + pl.v, jx = vN.x * pl.v, jy = vN.y * pl.v, jz = vN.z * pl.v;
      W.fx.tracer(vA.x, vA.y, vA.z, vD.x * v, vD.y * v, vD.z * v, GUN_RANGE / GUN_V); shake(0.045);
      W.fx.puff(1, vA.x + vN.x * 0.5, vA.y + vN.y * 0.5, vA.z + vN.z * 0.5, jx, jy, jz, 0.055, 3.4 + Math.random() * 2, 4.5, 1.5); W.fx.puff(1, vA.x + vN.x * 1.5, vA.y + vN.y * 1.5, vA.z + vN.z * 1.5, jx, jy, jz, 0.04, 1.2, 1.7, 1);
      if (Math.random() < 0.35 && LG.PX) LG.PX.emit(vA.x, vA.y, vA.z, jx * 0.9, jy * 0.9 + 1, jz * 0.9, 0.35, 0.3, 1.5, 0.7, 0.7, 0.7, 0.28, 1, 2);
    }
  }
  const inChallenge = () => !!(LG.jetChallenges && LG.jetChallenges.now), STOP = () => PAD.on ? ' · D-pad down to stop' : ' · X to stop';   // no lock-on and no tips in the middle of a race
  function findLock(pl, dt){
    noseOf(pl, vN); let best = null, bs = 1e9; S.leadOk = false; if (S.near && pl.y > 5 && !inChallenge()) for (const t of W.tg.list){ if (!t.on) continue; const dx = t.x - pl.x, dy = t.y - pl.y - 1.3, dz = t.z - pl.z, d = Math.hypot(dx, dy, dz); if (d > LOCK_RANGE || d < 25) continue;
      const a = Math.acos(clamp((dx * vN.x + dy * vN.y + dz * vN.z) / d, -1, 1)), keep = t === S.tgt; if (a > (keep ? 0.42 : 0.27)) continue; const s = a * (keep ? 0.55 : 1) + d * 0.00005; if (s < bs){ bs = s; best = t; } }
    if (best !== S.tgt){ S.tgt = best; S.lock = 0; S.beepT = 0; }
    const was = S.locked; if (best) S.lock = Math.min(1, S.lock + dt / 1.05); S.locked = !!best && S.lock >= 1; if (S.locked && !was) S.toneT = 0.9;
    // beeps come faster and faster, then one steady tone that fades to a whisper so it never gets on your nerves
    if (best && !S.locked){ if ((S.beepT -= dt) <= 0){ S.beepT = 0.3 - S.lock * 0.22; snd.beep(880 + S.lock * 240); } } S.toneT -= dt; snd.lockTone(S.locked ? S.toneT > 0 ? 0.035 : S.toneT > -2.5 ? 0.008 : 0 : 0);
    if (best){ const d = Math.hypot(best.x - pl.x, best.y - pl.y, best.z - pl.z); S.dist = d; if (d < GUN_RANGE + 100){ const k = d / (GUN_V + pl.v); S.leadOk = true; S.lead = (S.lead || V()).set(best.x + best.vx * k, best.y + best.vy * k, best.z + best.vz * k); vL.set(S.lead.x - pl.x, S.lead.y - pl.y - 1.3, S.lead.z - pl.z).normalize(); S.aimT = Math.max(S.aimT, 1); } }
  }
  function fly(pl, dt){
    if (!S.on || S.pl !== pl){ if (S.on) getOut(); if (pl.crash > 0) return; getIn(pl); } if (pl.crash > 0){ if (RUN.st) endRun('crash'); getOut(); return; }
    findLock(pl, dt); shoot(pl, dt); const q = mis.find(m => m.t > 0); if (q && (q.t -= dt) <= 0){ q.t = 0; q.ready = true; showMissiles(pl); snd.ready(); const n = ORDER.map(k => mis[k]).find(m => !m.ready); if (n) n.t = RELOAD; }
    if (S.near) for (const t of W.tg.list) if (t.on && Math.hypot(t.x - pl.x, t.y - pl.y - 1.3, t.z - pl.z) < t.K.r + 5) hit(t, 'bump', t.x, t.y, t.z);
    if (S.tipT > 0 && !inChallenge() && (S.tipT -= dt) <= 0){ S.tipped = true; banner('WEAPONS READY', isTouch ? 'Hold GUN · tap MISSILE · targets float over the sea to the east' : PAD.on ? 'Hold RB gun · D-pad up missile · targets float over the sea to the east' : `Hold ${LG.keyName('zap')} gun · K missile · targets float over the sea to the east`, 'var(--gold)'); }
    stepRun(pl, dt);
  }

  /* ================= the practice range ================= */
  const save = () => { const s = game.save.jetRange; return s && typeof s === 'object' ? s : (game.save.jetRange = { best: 0, day: '', runs: 0 }); };
  const jetRange = {
    /** go to the range: the 90 seconds start when you get there */
    start(){ if (!isJet() || game.inPlane.crash > 0){ banner('', 'Climb into a Storm Hawk first'); return false; } if (RUN.st) return true; kit(); Object.assign(RUN, { st: 'go', t: RUN_T, score: 0, combo: 0, comboT: 0, hits: 0 }); if (Math.hypot(game.inPlane.x - RC.x, game.inPlane.z - RC.z) > RC.r + 150) banner('TARGET PRACTICE', 'Follow the yellow arrow to the range over the sea', 'var(--gold)'); return true; },
    stop(){ if (RUN.st) endRun('stop'); },
    get active(){ return !!RUN.st; }, get best(){ const s = game.save.jetRange; return s && +s.best || 0; }, get score(){ return RUN.score; }, get time(){ return RUN.t; }, get stage(){ return RUN.st; },
    x: RC.x, z: RC.z };
  function begin(){ Object.assign(RUN, { st: 'on', t: RUN_T, score: 0, combo: 0, comboT: 0, hits: 0 }); W.tg.reset(); banner('GO!', `${RUN_T} seconds · hit targets fast to build a combo`, 'var(--cyan)'); LG.blip(880, .3, 'triangle'); gameEvent('jetRange', { start: true }); }
  function endRun(why){
    const was = RUN.st, sc = RUN.score; RUN.st = ''; RUN.wait = 8; vis(runBox, false); if (was !== 'on') return;
    if (why !== 'time'){ banner(why === 'crash' ? 'RUN OVER' : 'RUN STOPPED', `${fmtN(sc)} points · fly the full ${RUN_T} seconds to get paid`, 'var(--pink)'); return; }
    // half a rupee a point, at most ₹6,000; after five runs in a day only a quarter, so it stays a sport and not a money machine
    const s = save(), d = new Date().toDateString(), rec = sc > (s.best || 0); if (s.day !== d){ s.day = d; s.runs = 0; } s.runs = (s.runs || 0) + 1; const pay = Math.round(Math.min(6000, sc * 0.5) * (s.runs > FULL_PAY ? 0.25 : 1) / 10) * 10; if (rec) s.best = sc; addCash(pay);
    banner(`${fmtN(sc)} POINTS`, `${rec ? 'New best score! · ' : `Best ${fmtN(s.best)} · `}${RUN.hits} hits · +${fmtR(pay)}`, 'var(--gold)', 3); game.bannerT = 5; if (rec && sc) LG.blip(1320, .35, 'triangle'); gameEvent('jetRange', { score: sc, best: s.best, record: rec, hits: RUN.hits, pay });
  }
  const fmtN = n => Math.round(n).toLocaleString('en-IN');
  function stepRun(pl, dt){
    const inR = Math.hypot(pl.x - RC.x, pl.z - RC.z), ringD = Math.hypot(pl.y - RING.y, pl.z - RING.z), cross = S.lx !== undefined && (S.lx < RING.x) !== (pl.x < RING.x) && Math.abs(pl.x - S.lx) < 60 && ringD < RING.r; S.lx = pl.x; if (RUN.wait > 0) RUN.wait -= dt;
    if (cross && RUN.st !== 'on' && RUN.wait <= 0 && !inChallenge() || RUN.st === 'go' && inR < RC.r + 150 && pl.y > 15) begin();
    if (RUN.st !== 'on') return; const t0 = Math.ceil(RUN.t); RUN.t -= dt; if (RUN.combo && (RUN.comboT -= dt) <= 0) RUN.combo = 0; const t1 = Math.ceil(RUN.t); if (t1 < t0 && t1 <= 5 && t1 > 0) LG.blip(700, .08, 'square'); if (RUN.t <= 0) endRun('time');
  }

  /* ================= the marks on the screen ================= */
  const at = (el, x, y, more) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${more || ''}`; };
  const P = { x: 0, y: 0, ok: false, cx: 0, cy: 0 };
  function proj(x, y, z){ vA.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); P.cx = vA.x; P.cy = vA.y; P.ok = vA.z < -0.5; vA.applyMatrix4(camera.projectionMatrix); P.x = (vA.x * 0.5 + 0.5) * innerWidth; P.y = (0.5 - vA.y * 0.5) * innerHeight; if (P.ok) P.ok = Math.abs(vA.x) < 1.02 && Math.abs(vA.y) < 1.02; return P; }
  function draw(pl, dt){
    camera.updateMatrixWorld(); const H = innerHeight, t = S.tgt, now = game.time; S.aimT -= dt; S.hitT -= dt; noseOf(pl, vN);
    const show = S.aimT > 0 && pl.y > 1 || S.firing; if (show){ proj(pl.x + vN.x * 900, pl.y + 1.3 + vN.y * 900, pl.z + vN.z * 900); at(uAim, P.x, P.y); } vis(uAim, show); cls(uAim, 'hit', S.hitT > 0);
    let box = false, lead = false, arrow = null;
    if (t){ proj(t.x, t.y + (t.kind === 'balloon' ? -2.2 : 0), t.z); if (P.ok){ box = true; const sz = clamp(t.K.r * 3 * H / (2 * Math.tan(camera.fov * Math.PI / 360)) / Math.max(20, S.dist), 34, 170) * (1.9 - 0.9 * S.lock); uBox.style.width = uBox.style.height = sz.toFixed(1) + 'px'; at(uBox, P.x - sz / 2, P.y - sz / 2); cls(uBox, 'on', S.locked); txt(uBoxT, `${S.locked ? 'LOCKED' : t.K.name} · ${Math.round(S.dist / 10) * 10} M`); }
      if (S.leadOk){ proj(S.lead.x, S.lead.y, S.lead.z); if (P.ok){ lead = true; at(uLead, P.x, P.y); cls(uLead, 'on', vN.dot(vL) > 0.99925); } } }
    vis(uBox, box); vis(uLead, lead); cls(document.body, 'jwLock', S.locked && mis.some(m => m.ready));
    // the yellow arrow: to the range first, then to the nearest target when none is in front of you
    if (RUN.st === 'go') arrow = [RC.x, 110, RC.z, 'RANGE']; else if (RUN.st === 'on' && !box){ let b = 1e9; for (const q of W.tg.list) if (q.on && q.range){ const d = Math.hypot(q.x - pl.x, q.y - pl.y, q.z - pl.z); if (d < b){ b = d; arrow = q; } } if (arrow) arrow = [arrow.x, arrow.y, arrow.z, arrow.K.name]; }
    if (RUN.st && LG.arrow) LG.arrow.visible = false;   // the map's own arrow would only confuse now
    if (arrow){ proj(arrow[0], arrow[1], arrow[2]); let x = P.x, y = P.y, a = Math.PI / 2; const R = Math.min(innerWidth * 0.22, H * 0.3); if (!P.ok){ a = Math.atan2(-P.cy, P.cx); x = innerWidth / 2 + Math.cos(a) * R; y = H * 0.46 + Math.sin(a) * R * 0.85; } else y -= 34; at(uArrow, x, y); uArrowI.style.transform = `rotate(${a.toFixed(2)}rad)`; const d = Math.hypot(arrow[0] - pl.x, arrow[2] - pl.z); txt(uArrowT, `${arrow[3]} · ${d > 950 ? (d / 1000).toFixed(1) + ' KM' : Math.round(d / 10) * 10 + ' M'}`); }
    vis(uArrow, !!arrow);
    if (S.popT > 0){ S.popT -= dt; let ok = true, x = innerWidth / 2, y = H * 0.6; if (S.px !== null){ proj(S.px, S.py, S.pz); ok = P.ok; x = P.x; y = P.y; } if (ok){ at(uPop, x, y - (1.1 - S.popT) * 26, ' translate(-50%,-100%)'); uPop.style.opacity = Math.min(1, S.popT * 3).toFixed(2); } vis(uPop, ok); } else vis(uPop, false);
    // ammo, heat, and the run's clock
    for (let i = 0; i < 4; i++){ const m = mis[i], e = uMis[i]; cls(e, 'ok', m.ready); if (!m.ready){ const f = m.t > 0 ? Math.round((1 - m.t / RELOAD) * 20) * 5 : 0; if (e._f !== f){ e._f = f; e.style.setProperty('--f', f + '%'); } } }
    const h = Math.round(S.heat * 50) / 50; if (uHeat._h !== h){ uHeat._h = h; uHeat.style.transform = `scaleX(${h})`; } cls(ammo, 'hot', S.hot && now % 0.4 < 0.28 || S.heat > 0.85); txt(uGun, S.hot ? 'HOT' : 'GUN');
    const on = RUN.st === 'on'; vis(runBox, !!RUN.st); if (RUN.st){ txt(uRun[0], on ? `0:${String(Math.max(0, Math.ceil(RUN.t))).padStart(2, '0')}`.replace(/^0:(9\d|[67]\d|8\d)$/, (_, s) => `1:${String(s - 60).padStart(2, '0')}`) : '1:30'); cls(runBox, 'low', on && RUN.t < 10); txt(uRun[1], fmtN(RUN.score)); txt(uRun[2], RUN.combo > 1 ? '×' + RUN.combo : ''); uRun[3].style.transform = `scaleX(${RUN.combo ? clamp(RUN.comboT / 7, 0, 1).toFixed(2) : 0})`; txt(uRun[4], on ? `Best ${fmtN(jetRange.best)}${isTouch ? '' : STOP()}` : `Fly to the range: the clock starts there${isTouch ? '' : STOP()}`); }
  }

  /* ================= plugging it in ================= */
  wrap('updatePlane', next => function(dt){ const r = next.apply(this, arguments); if (isJet()) fly(game.inPlane, dt); return r; });
  wrap('planeCam', next => function(dt){ const r = next.apply(this, arguments); if (S.on && game.inPlane === S.pl) draw(S.pl, dt); return r; });
  wrap('exitPlane', next => function(){ const r = next.apply(this, arguments); if (S.on && game.inPlane !== S.pl) getOut(); return r; });
  // J and the controller's RB call this: in the jet they are the gun (shoot() reads them), so no blaster and no tank shell
  wrap('fireBlaster', next => function(){ if (isJet()) return; return next.apply(this, arguments); });
  onHook('play', dt => {
    if (!W) return; if (S.on && game.inPlane !== S.pl) getOut(); if (!S.on && !W.busy && !S.near) return;   // nothing to do on the ground
    const p = S.on ? S.pl : null, n = !!p && (Math.hypot(p.x - RC.x, p.z - RC.z) < 5200); W.tg.step(dt, !!RUN.st, n); S.near = n;
    if (S.on || W.busy){ const m = stepMissiles(dt); W.busy = W.fx.step(dt, bulletHit) || m; }
  });
  onHook('frame', () => {   // paused, photo mode, the map, a menu: no marks on the screen and no sound; everything waits
    if (!S.on) return; const show = game.state === 'play' && !(S.pl.crash > 0); if (!show && (S.firing || S.locked || T.gun)){ S.firing = T.gun = false; S.lock = 0; S.locked = false; snd.hush(); } if (show !== !!document.body._jwOn) ui(show);
  });
  onHook('start', () => { if (!W) return; getOut(); for (const m of W.fly) if (m.on) missileEnd(m, 0); W.fx.clear(); W.busy = false; });
  addEventListener('keydown', e => {
    if (e.repeat || !S.on || game.rebinding || game.state !== 'play' || e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const c = LG.keyCode(e.code);
    if (c === 'KeyK') launch(); else if (c === 'KeyX' && RUN.st && !game.mission) endRun('stop');
  });
  // phone buttons (their places are in src/features/water-phone-controls, AF_DEF)
  for (const [id, label, word] of [['jgun', 'GUN', 'Gun'], ['jmis', 'MISSILE', 'Missile']]){
    const b = document.createElement('button'); b.dataset.af = id; b.className = 'jw-only'; b.textContent = label; b.setAttribute('aria-label', word); const off = () => { b.classList.remove('on'); if (id === 'jgun') T.gun = false; };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (game.state !== 'play') return; b.classList.add('on'); if (id === 'jmis') launch(); else { T.gun = true; try { b.setPointerCapture(e.pointerId); } catch (_){} } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(n, off); (document.querySelector('#touch .pad') || $('touch')).append(b);
  }
  // two devices, one save: keep the better score
  wrap('mergeSaves', next => function(a, b){ const m = next.apply(this, arguments), x = a && a.jetRange, y = b && b.jetRange; if (x || y) m.jetRange = Object.assign({}, x, y, m.jetRange, { best: Math.max(x && +x.best || 0, y && +y.best || 0) }); return m; });
  MAP_DRAWERS.push({
    mini(g, s){ if (!S.on || !S.near) return; for (const t of W.tg.list) if (t.on){ g.fillStyle = t.kind === 'drone' ? '#ff4f7e' : t.kind === 'raft' ? '#fff3f8' : '#ffb347'; g.beginPath(); g.arc(t.x, t.z, 4.5 / s, 0, Math.PI * 2); g.fill(); } },
    world(g, X, Z, k, label, on){ if (game.mode !== 'free' || !on('air')) return; const x = X(RC.x), z = Z(RC.z); g.strokeStyle = 'rgba(255,209,102,.7)'; g.lineWidth = 1.5; g.setLineDash([6, 5]); for (const r of [1, 0.6, 0.2]){ g.beginPath(); g.arc(x, z, RC.r * k * r, 0, Math.PI * 2); g.stroke(); } g.setLineDash([]); },
    places(add){ if (game.mode === 'free') add({ id: 'range', kind: 'air', ic: 'target', col: '#ffd166', x: RC.x, z: RC.z, name: 'Target range', what: 'Shoot targets at sea with your jet', imp: 63, lk: 0.05 }); } });
  const jetWeapons = { S, RUN, launch, get kit(){ return W; }, mis, RC, RING };   // for the tests
  provide({ jetRange, jetWeapons });
}
