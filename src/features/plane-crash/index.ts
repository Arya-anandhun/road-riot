// @ts-nocheck — plane damage and big crashes, for the Storm Hawks and the airliners. Small hits bend or break a part and the plane
// gets harder to fly; big hits break it into pieces, the pilot floats down under a parachute, and you start again at the airport.
//   what touches what: ./hits.ts     bending and cutting the models: ./shapes.ts     the pieces, fire, parachute and camera: ./show.ts
import { L as LG, SET, clamp, game, gameEvent, onHook, provide, wrap } from '@core';
import { hitKit } from './hits';
import { shapeKit } from './shapes';
import { showKit } from './show';

/** after the airliner (739-d) and before the game starts (740) */
export const slot = '739-e-plane-crash';

/** how damage changes the handling: multiply by the first six, add the pulls (radians a second) */
export interface PlaneFactors { thrust: number; drag: number; stall: number; roll: number; turn: number; brake: number; rollPull: number; pitchPull: number; yawPull: number }
export interface PlaneCrash {
  /** after moving, before placing the model: finds and handles hits */ check(pl: any, dt: number): '' | 'bump' | 'hit' | 'big';
  /** at touchdown; vy is negative */ touch(pl: any, vy: number, r: number, p: number): 'ok' | 'hard' | 'big';
  /** the handling; always the same object, so read it straight away */ f(pl: any): PlaneFactors;
  /** the big crash. It does not bring the plane back: its owner counts pl.crash down and does that */ big(pl: any, why: 'hit' | 'land' | 'water' | 'scrape'): void;
  /** shots and heat: costs health, and parts break on the way down. part: where a missile hit. keep: never below this health */ shot(pl: any, hp: number, part?: string, keep?: number): void;
  /** clear all damage, show the clean model */ reset(pl: any): void;
  /** true during the crash */ readonly busy: boolean;
  /** true while the crash camera is on: black bars, no HUD (read in src/systems/frame) */ readonly cine: boolean;
}
declare module '../../core/legacy-api' { interface ModuleApi { /** plane damage and big crashes */ planeCrash: PlaneCrash } }


export function init(): void {
  const { banner, blip, scene, camera, renderer, planes } = LG, J = (k: number) => (Math.random() - 0.5) * 2 * k, SLOW = 3, HITS = hitKit(), CUT = shapeKit(), { bendKit, breakUp, drop } = CUT;
  const isJet = pl => !!pl && !pl.acKind && planes.includes(pl), isLiner = pl => !!pl && pl.acKind === 'liner', chal = pl => { const c = LG.jetChallenges && LG.jetChallenges.now; return !!c && c.pl === pl; }, shake = k => { game.shake = Math.max(game.shake || 0, k * (game.camShakeK === undefined ? 1 : game.camShakeK)); };
  const F: PlaneFactors = { thrust: 1, drag: 1, stall: 1, roll: 1, turn: 1, brake: 1, rollPull: 0, pitchPull: 0, yawPull: 0 };
  let show = null, parts = null, partsKey = '', bend = null, last = null, slowT = 0, skipT = 0, faded = false, jobs = [], jobT = 0, warmFor = null, cool = 0, scrapeT = 0;
  const SHOW = () => show || (show = showKit(CUT));
  const fine = () => ({ wl: 0, wr: 0, tail: 0, el: 0, er: 0, leg: 0, hp: 100, kick: 0, side: 0, legSide: 1, flew: false, told: false, stop: 0, belly: false, smoke: 0 }), dmgOf = pl => pl.dmg || (pl.dmg = fine());

  /* ---------- the models: made ready in quiet moments after you climb in, or at once if something happens before that ---------- */
  const keyOf = pl => pl.acKind ? 'liner' + (pl.mesh.userData.li || 0) : 'jet';
  function pieces(pl){ const k = keyOf(pl); if (partsKey !== k){ if (parts) drop(parts); parts = breakUp(pl); partsKey = k; } return parts; }
  function bends(pl){ if (!bend || bend.mesh !== pl.mesh){ if (bend) unbend(); bend = bendKit(pl); } return bend; }
  function unbend(){ const w = bend.worn; bend.end(); bend = null; if (w && w.dmg) w.dmg = null; }   // only one plane at a time can be bent: the one you left behind is repaired
  function warm(pl){ warmFor = pl.mesh; jobs = [() => pieces(pl), () => bends(pl), () => SHOW().warm(), () => { const S = SHOW(), was = S.pilot.g.visible; S.pilot.g.visible = true; try { for (const p of parts) if (!p.g.parent) S.root.add(p.g); renderer.compile(S.root, camera, scene); renderer.compile(S.fx.root, camera, scene); } catch (e){ console.warn('plane crash', e); } S.pilot.g.visible = was; }]; jobT = 1.2; }
  const wear = pl => bends(pl).set(pl);

  /* ---------- damage ---------- */
  const SIDE = { wl: ['left', 'right'], wr: ['right', 'left'] };
  function tell(pl, part, lv){
    const t = part === 'wl' || part === 'wr' ? [lv > 1 ? 'WING TIP GONE' : 'WING TIP BENT', `It pulls to the ${SIDE[part][0]}. Steer ${SIDE[part][1]}${lv > 1 ? ' and land' : ''}`]
      : part === 'tail' ? [lv > 1 ? 'TAIL BROKEN' : 'TAIL BENT', lv > 1 ? 'The nose wobbles a lot. Fly gently and land' : 'The nose wobbles a little. Fly gently'] : part === 'el' || part === 'er' ? ['ENGINE OUT', isJet(pl) ? 'Half the power, no afterburner. Land when you can' : 'One engine left. Land when you can']
      : part === 'leg' ? ['HARD LANDING', lv > 1 ? 'The wheels gave way' : 'A wheel is bent. Brake early'] : ['OUCH!', 'A big dent. Be careful'];
    banner(t[0], t[1], 'var(--peach)'); game.bannerT = 3;
  }
  // one part gets worse. chip: which loose bit breaks off
  function hurt(pl, part, lv, hp){
    const D = dmgOf(pl); D.hp = Math.max(0, D.hp - hp); D.stop = 0; D.told = false; D.flew = D.flew || pl.y > 3; const was = part ? D[part] || 0 : 0; if (part && lv > was) D[part] = Math.min(2, lv);
    if (isJet(pl) && D.hp <= 40 && !D.el && part !== 'leg'){ D.el = 2; part = part && D[part] > was && part !== 'tail' ? part : 'el'; }
    const now = part ? D[part] : 0; if (now > 1 && was < 2 && (part === 'wl' || part === 'wr' || part === 'tail')){ const c = bends(pl).chips[part === 'wl' ? 0 : part === 'wr' ? 1 : 2]; if (c.g.children.length){ const S = SHOW(), s = part === 'wl' ? 1 : part === 'wr' ? -1 : 0; paint(c, pl); S.start(c, pl, 6, 0.75); c.vx += Math.cos(pl.h) * s * 6 + J(2); c.vz -= Math.sin(pl.h) * s * 6 + J(2); c.vy += 5; c.wx = J(5); c.wy = J(3); c.wz = J(7); } }
    wear(pl); shake(0.35); if (LG.HFX) LG.HFX.sfx('crash_small', 0.5, 0.4); blip(110, .16, 'sawtooth'); if (!part || now > was) tell(pl, part || 'body', now); gameEvent('planeHit', { pl, part: part || 'body', level: now }); return D;
  }
  function shot(pl, hp, part = '', keep = 0){
    if (!pl || pl.crash > 0 || LG.admin.god || chal(pl)) return; const D = dmgOf(pl), a = D.hp; if (a <= keep) return; if (part) hurt(pl, part, (D[part] || 0) + 1, Math.min(hp, a - keep)); else { D.hp = Math.max(keep, a - hp); D.flew = true; D.stop = 0; D.told = false; }
    if (D.hp <= 0) return big(pl, 'hit'); const over = k => a > k && D.hp <= k;
    if (!part && over(70)) hurt(pl, Math.random() < 0.5 ? 'wl' : 'wr', 1, 0); if (!part && over(40) && D.el < 2) hurt(pl, 'el', 2, 0); if (over(20)) hurt(pl, 'tail', 1, 0);
  }
  const paint = (c, pl) => { const ud = pl.mesh.userData, fuse = isLiner(pl) && pl.mesh.children.find(o => o.isMesh && o.material.map); for (const m of c.g.children) if (m.userData.ch !== 'vc') m.material = fuse ? fuse.material : ud.mats[m.userData.ch]; };
  const sparks = (h, n) => { LG.emitSparks(h.x, h.y, h.z, n); };

  /* ---------- after every step: hits ---------- */
  function check(pl, dt){
    if (pl.crash > 0) return ''; if (cool > 0) cool -= dt; const D = pl.dmg;
    if (D && D.kick > 0){ const k = Math.min(dt, D.kick) / 0.3; D.kick -= dt; pl.h -= 0.12 * D.side * k; pl.r -= 0.25 * D.side * k; }   // knocked away from the wall
    if (chal(pl)){ if (!LG.planeHits(pl)) return ''; big(pl, 'hit'); return 'big'; }   // challenges keep their own simple rule, so times and medals stay fair
    const h = HITS.find(pl, dt); if (!h) return '';
    const part = h.part, tip = part === 'tipL' || part === 'tipR', v = Math.abs(pl.v), nose = part === 'nose' || part === 'body', side = part === 'tipL' ? 1 : -1; let s = h.s; if (tip) s = Math.max(s, v * 0.25);   // a wing tip that scrapes along a wall suffers too
    const n = h.n, out = d => { pl.x += n[0] * d; pl.z += n[2] * d; if (n[1] > 0.5) pl.y += n[1] * d; };
    if (LG.admin.god || s < 8){   // a gentle bump: it stops at the wall, or slides along it
      out(Math.min(h.deep, 3) + 0.1); const slide = !tip && v - h.s > 12; if (cool <= 0 && v > 0.8){ cool = 0.6; shake(0.15); blip(80, .12, 'sawtooth'); if (v > 12) sparks(h, 6); if (LG.HFX && v > 4) LG.HFX.sfx('crash_small', 0.25, 0.4); }
      if (slide || LG.admin.god && pl.y > 0.05){ const c = Math.cos(pl.h) * n[0] - Math.sin(pl.h) * n[2]; pl.h += Math.sign(c || 1) * Math.min(0.06, 0.02 + h.s * 0.006); pl.v *= 0.985; if (n[1] > 0.3) pl.p = Math.max(pl.p, 0.12); } else pl.v = 0; return 'bump'; }
    if (cool > 0 && !nose) return '';
    if (cool > 0 && s <= 28){ out(Math.min(h.deep, 3) + 0.1); const c = Math.cos(pl.h) * n[0] - Math.sin(pl.h) * n[2]; if (Math.abs(n[1]) < 0.7) pl.h += Math.sign(c || 1) * 0.02; pl.v *= 0.98; return 'bump'; }   // still the same knock: it scrapes along, but the health goes down only once
    if (tip){ const k = side > 0 ? 'wl' : 'wr', was = D ? D[k] : 0; if (was > 1) return big(pl, 'hit', n), 'big';
      const lv = was ? 2 : s >= 35 ? 2 : 1, d = hurt(pl, k, lv, lv > 1 ? 35 : 20); if (d.hp <= 0) return big(pl, 'hit', n), 'big';
      cool = 0.6; d.kick = 0.3; d.side = side; pl.v *= 0.88; pl.x -= Math.cos(pl.h) * side * 1.5; pl.z += Math.sin(pl.h) * side * 1.5; sparks(h, 18); return 'hit'; }
    if (s > 28) return big(pl, 'hit', n), 'big';
    let d; if (part === 'tail') d = hurt(pl, 'tail', (D ? D.tail : 0) + 1, 25); else if (part === 'engL' || part === 'engR'){ const k = part === 'engL' ? 'el' : 'er'; if (D && D[k] > 1) return big(pl, 'hit', n), 'big'; d = hurt(pl, k, 2, 30); } else d = hurt(pl, '', 0, 40);
    if (d.hp <= 0) return big(pl, 'hit', n), 'big';
    cool = 0.6; sparks(h, 14); out(Math.min(h.deep, 3) + 0.3); if (nose && pl.y < 0.6) pl.v = 0; else { pl.v *= 0.75; const c = Math.cos(pl.h) * n[0] - Math.sin(pl.h) * n[2]; pl.h += Math.sign(c || 1) * 0.12; }
    return 'hit';
  }

  /* ---------- touching the ground ---------- */
  function touch(pl, vy, r, p){
    if (pl.crash > 0) return 'big'; const jet = !isLiner(pl), a = Math.abs(r);
    if (jet && chal(pl)){ if (vy < -15 || p < -0.3 || a > 0.65){ big(pl, 'land'); return 'big'; } return 'ok'; }
    const B = jet ? [-10, -15, 0.35, 0.65, -0.3] : [-7, -12, 0.22, 0.4, -0.16]; if (!LG.admin.god && (vy < B[1] || a > B[3] || p < B[4])){ big(pl, 'land'); return 'big'; }
    let res = 'ok';
    if (a > B[2]){ const k = r > 0 ? 'wl' : 'wr', s = r > 0 ? 1 : -1, w = jet ? 5.5 : 12.4, c = Math.cos(pl.h), q = Math.sin(pl.h);   // the low wing tip scrapes along the ground
      if (!LG.admin.god && hurt(pl, k, (pl.dmg ? pl.dmg[k] : 0) + 1, 20).hp <= 0){ big(pl, 'scrape'); return 'big'; } LG.emitSparks(pl.x + c * w * s, 0.3, pl.z - q * w * s, 20); scrapeT = 0.6; res = 'hard'; }
    if (vy < B[0] && !LG.admin.god){ const D = hurt(pl, 'leg', (pl.dmg ? pl.dmg.leg : 0) + 1, 25); D.legSide = Math.random() < 0.5 ? 1 : -1; if (D.hp <= 0){ big(pl, 'land'); return 'big'; } shake(0.7); if (D.leg > 1 && !jet) pl.belly = 1; res = 'hard'; }
    return res;
  }

  /* ---------- how a damaged plane flies ---------- */
  function f(pl){
    F.thrust = F.drag = F.stall = F.roll = F.turn = F.brake = 1; F.rollPull = F.pitchPull = F.yawPull = 0; const D = pl && pl.dmg; if (!D) return F; const jet = isJet(pl), air = pl.y > 0.05;
    for (const [k, s] of TIPS){ const l = D[k]; if (l === 1){ F.rollPull += 0.05 * s; F.drag *= 1.08; } else if (l > 1){ F.rollPull += 0.14 * s; F.drag *= 1.2; F.roll = 0.8; F.stall = 1.1; } } if (D.wl > 1 && D.wr > 1){ F.stall = 1.2; F.turn = 0.75; }
    if (D.tail){ const w = Math.sin(game.time * 2.51) * 0.7 + Math.sin(game.time * 4.1) * 0.3; F.pitchPull = w * (D.tail > 1 ? 0.06 : 0.03); F.turn *= D.tail > 1 ? 0.65 : 0.85; }
    if (jet){ if (D.el > 1) F.thrust = 0.6; F.rollPull *= 2.5; } else { if (D.el > 1){ F.thrust *= 0.55; F.yawPull += 0.02; } if (D.er > 1){ F.thrust *= 0.55; F.yawPull -= 0.02; } }
    if (!air) F.yawPull = D.leg ? 0.035 * D.legSide * clamp(Math.abs(pl.v) / 20, 0, 1) : 0; if (D.leg) F.brake = 0.6;
    F.thrust = Math.max(0.5, F.thrust); F.stall = Math.min(1.25, F.stall); return F;
  }
  const TIPS = [['wl', 1], ['wr', -1]];

  /* ---------- the big crash ---------- */
  // slow motion only when nothing else depends on the clock
  const maySlow = pl => SET.crashSlow !== false && game.state === 'play' && game.mode === 'free' && !game.mission && !game.raceNet && !(LG.netRemotes && LG.netRemotes.size) && !chal(pl);
  function big(pl, why, n){ if (pl.crash > 0) return; if (isJet(pl)){ wall = n || null; reason = why; LG.crashPlane(pl, why === 'water' ? 'SPLASH!' : 'CRASHED'); wall = null; reason = ''; return; } boom(pl, why, n); }
  let wall = null, reason = '';
  function boom(pl, why, n, msg){   // pl still has its speed here
    const plain = chal(pl), S = SHOW(), list = pieces(pl), nn = n ? [n[0], n[1], n[2]] : null; last = pl; pl.crash = 2.2; S.run(pl, list, why, nn, plain); if (!plain) pl.v = 0; pl.mesh.visible = false; if (pl.shadow) pl.shadow.visible = false; pl.out = false; game.nosOn = false; game.boomT = 0; LG.boom.visible = false; skipT = 0; jobs = [];
    if (!isJet(pl)){ blip(70, .6, 'sawtooth'); LG.thunder(60); } if (LG.HFX) LG.HFX.sfx('crash_big', 0.8, 0.3); shake(1); LG.setPrompt('');
    if (plain) banner(msg || 'CRASHED', 'Respawning at the nearest airport', 'var(--pink)');
    else { LG.bannerClear(); /* or an older WING TIP GONE comes back over the new plane */ banner(why === 'water' ? 'SPLASH!' : 'CRASH!', 'You floated down safely. New plane coming', 'var(--pink)', 4); game.bannerT = 4; if (maySlow(pl)){ game.planeSlow = true; slowT = SLOW; } }
    gameEvent('planeCrash', { pl, why });
  }
  wrap('crashPlane', next => function(pl, msg){ if (!isJet(pl)) return next.apply(this, arguments); if (pl.crash > 0) return 0; const r = next.apply(this, arguments); try { boom(pl, reason || (msg === 'SPLASH!' ? 'water' : 'land'), wall, msg); } catch (e){ console.error('[plane crash]', e); } return r; });
  function endSlow(){ if (slowT > 0 || game.planeSlow){ slowT = 0; game.planeSlow = false; } }
  function skip(){ if (!last || !(last.crash > 0) || skipT < 0.7 || !show || !show.S.on) return; endSlow(); last.crash = Math.min(last.crash, 0.3); }   // any new key or tap goes straight to the new plane
  addEventListener('keydown', e => { if (!e.repeat && last) skip(); }); addEventListener('pointerdown', () => { if (last) skip(); });
  let padWas = 0; function pad(){ if (!LG.PAD || !LG.PAD.on || !navigator.getGamepads) return; let k = 0; for (const g of navigator.getGamepads()) if (g && g.connected){ for (const b of g.buttons) k += b.pressed ? 1 : 0; break; } if (k > padWas) skip(); padWas = k; }
  const black = Object.assign(document.createElement('div'), { id: 'pcFade' }); black.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:5;transition:opacity .22s'; document.body.append(black);
  function fade(on){ if (on === faded) return; faded = on; black.style.transitionDuration = on ? '.2s' : '.5s'; black.style.opacity = on ? '1' : '0'; }

  function reset(pl){ if (!pl) return; pl.dmg = null; pl.mesh.visible = true; if (bend && bend.worn === pl) bend.off(); if (last === pl) last = null; cool = 0; }
  function clear(){ endSlow(); fade(false); if (show) show.clear(); if (last && last.crash > 0 && last !== game.inPlane) last.crash = 0; last = null; jobs = []; }

  /* ---------- once per step ---------- */
  // smoke from a broken engine or a badly hurt plane, repairs, and a pat on the back for bringing it home
  const _p = new THREE.Vector3(), at = (pl, x, y, z) => _p.set(x, y, z).applyEuler(_e.set(-pl.p, pl.h, -pl.r)).add(_o.set(pl.x, pl.y + (pl.acKind ? 0 : 1.3), pl.z)), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _o = new THREE.Vector3();
  function puff(pl, x, y, z, c, a){ const q = at(pl, x, y, z), s = Math.sin(pl.h) * pl.v, k = Math.cos(pl.h) * pl.v; if (LG.PX) LG.PX.emit(q.x + J(0.3), q.y + J(0.3), q.z + J(0.3), s * 0.9 + J(1), 2.4 + J(0.6), k * 0.9 + J(1), 1.1 + Math.random() * 0.6, 1.5, 4.6, c, c, c * 1.03, a, 1, 0.5); }
  function tick(pl, dt){
    const D = pl.dmg; if (!D || pl.crash > 0) return; const jet = isJet(pl), v = Math.abs(pl.v), onG = pl.y <= 0.05; if (pl.y > 3) D.flew = true;
    if ((D.smoke -= dt) <= 0){ D.smoke = LG.GFX_HIGH ? 0.03 : 0.06; const lit = 1 - (game.darkness || 0) * 0.7; if (jet){ if (D.el > 1) puff(pl, 0.75, 0.3, -7.2, (0.3 + Math.random() * 0.3) * lit, 0.6); else if (D.hp < 60) puff(pl, 0, 0.6, -5, 0.6 * lit, 0.2); } else { if (D.el > 1) puff(pl, 4.8, 1.5, -1.6, 0.3 * lit, 0.45); if (D.er > 1) puff(pl, -4.8, 1.5, -1.6, 0.3 * lit, 0.45); if (D.hp < 40) puff(pl, 0, 5, -5, 0.6 * lit, 0.2); } }
    if (scrapeT > 0){ scrapeT -= dt; if (onG && v > 10){ const s = D.wl >= D.wr ? 1 : -1, q = at(pl, s * (jet ? 5.4 : 12), 0, jet ? -2.3 : -4.6); LG.emitSparks(q.x, 0.2, q.z, 1); } }
    if (!jet) for (const [i, k] of [[0, 'er'], [1, 'el']]) if (D[k] > 1){ const fan = pl.mesh.userData.fans && pl.mesh.userData.fans[i]; if (fan) fan.rotation.z += (game.gdt || 0) * 22; }   // its fan stands still
    if (jet && D.leg > 1){ if (pl.belly) D.belly = true; else if (D.belly){ D.leg = 0; D.belly = false; } }   // the ground crew sorts out the wheels
    if (!onG || v > 6){ D.stop = 0; return; }
    if (D.flew && !D.told){ D.told = true; D.flew = false; banner('NICE SAVE!', 'You brought it home in one piece. Well, nearly', 'var(--green, #6dff9c)'); game.bannerT = 3; blip(620, .12, 'triangle'); setTimeout(() => blip(880, .2, 'triangle'), 130); }
    if (v > 0.5 || pl.belly || LG.planeChase.active){ D.stop = 0; return; } const A = LG.nearestAirport(pl.x, pl.z); if (Math.abs(pl.x - A.rx) > 110 || pl.z < A.rz0 - 60 || pl.z > A.rz1 + 60) return;
    if ((D.stop += dt) > 3 && game.bannerT <= 0){ reset(pl); banner('GOOD AS NEW', 'The ground crew fixed your plane', 'var(--cyan)'); blip(520, .08, 'triangle'); setTimeout(() => blip(780, .12, 'triangle'), 110); }
  }
  // the camera of the crash (real seconds, so it moves on in slow motion)
  let camDt = 0.016;
  wrap('planeCam', next => function(dt){ const S = show && show.S; if (S && S.on && game.inPlane === S.pl && S.pl.crash > 0){ show.cam(camDt); return; } return next.apply(this, arguments); });
  onHook('play', dt => { const pl = game.inPlane; if (pl && pl.dmg) tick(pl, dt); if (show && show.alive) show.step(dt, camDt); });
  let slowLook = 0, cineWas = false;
  onHook('frame', (rdt, dt) => {
    camDt = Math.min(rdt, 0.1); const pl = game.inPlane, play = game.state === 'play';
    if (last){
      if (!(last.crash > 0) || game.inPlane !== last){ if (!(last.crash > 0)) last = null; endSlow(); }
      else if (play){ skipT += rdt; pad(); if (slowT > 0 && (slowT -= rdt) <= 0) endSlow(); } if (!play) endSlow();
    } else if (game.planeSlow) endSlow();
    const cine = play && planeCrash.cine; if (cine !== cineWas) document.body.classList.toggle('pcCine', cineWas = cine);   // hides the small buttons on phones
    fade(!!last && play && game.inPlane === last && last.crash < 0.25 && !!show && show.S.on);
    // get ready in quiet moments: one job at a time, a while after you climbed in
    if (pl && play && (isJet(pl) || isLiner(pl))){ if (warmFor !== pl.mesh && !(pl.crash > 0) && !(show && show.alive)) warm(pl); if (jobs.length && (jobT -= rdt) <= 0){ jobT = 0.3; if (!(show && show.alive && parts && show.uses(parts))) jobs.shift()(); } }
    // a damaged plane you left behind is repaired when you are far away
    if (bend && bend.worn && bend.worn !== pl && game.time > slowLook){ slowLook = game.time + 1; const w = bend.worn, q = game.onFoot ? game.ped : game.player; if (q && Math.hypot(w.x - q.x, w.z - q.z) > 400) reset(w); } else if (slowLook > game.time + 2) slowLook = 0;
  });
  onHook('start', clear);
  onHook('event', (t, d) => { if (t === 'planeRespawn'){ endSlow(); fade(false); const m = LG.BQ && LG.BQ.cur; if (m && (m.main === 'CRASH!' || m.main === 'SPLASH!')) LG.bannerClear(); } });
  const planeCrash: PlaneCrash = { check, touch, f, big, shot, reset, get busy(){ return !!last && last.crash > 0; }, get cine(){ return !!last && last.crash > 0 && !!show && show.S.on; }, get show(){ return show; }, get bend(){ return bend; }, get parts(){ return parts; }, skip, bends, pieces };
  provide({ planeCrash });
}
