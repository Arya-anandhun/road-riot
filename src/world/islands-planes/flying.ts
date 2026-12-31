// @ts-nocheck — same style as ./index.ts
import { L as LG, $, game, gameEvent, keys, raw } from '@core';

/* ================= how the jet flies: turns, loops, barrel rolls, the chase camera, the feeling of speed =================
   pl.h (heading), pl.p (nose up or down) and pl.r (bank) always say which way the jet points, also upside down: then pl.p
   stays between straight down and straight up, and pl.r is near half a turn. So "which way am I going" is always right.
   A loop keeps its own angle (F.a, 0 to a full turn) and is turned into h, p and r every step.
   F = pl.fly holds it all. F.mode: '' normal, 'loop', 'roll' (barrel roll), 'level' (getting back upright by itself). */
export function flyKit({ camera, camPos, camLook, wobble, clamp, onLand, islandBoxes, grid }){
  const PI = Math.PI, TAU = PI * 2, G = 9.81, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V3 = () => new THREE.Vector3();
  const BANK = 1.15, STEEP = 1.25, LOOP_V = 95, CEIL = 845;   // steepest bank, steepest normal climb, slowest speed for a loop, loops stay below this height
  const clear = F => Object.assign(F, { mode: '', a: 0, h0: 0, r0: 0, q: 0, R: 0, t: 0, T: 1, dir: 0, hold: 0, charge: 0, rel: 0, turn: 0, lock: false });
  const stateOf = pl => pl.fly || (pl.fly = clear({ h: pl.h, p: pl.p, r: pl.r, si: 0, w: 0.22, tapIn: 0, tapR: 0, tapT: -9, tapS: 0, tapOn: 0, want: 0 }));
  // the angle of the loop -> h, p, r
  function put(pl, F){ const over = Math.cos(F.a) < 0; pl.p = Math.asin(clamp(Math.sin(F.a), -1, 1)); pl.h = F.h0 + (over ? PI : 0); pl.r = wrap(F.r0 + (over ? PI : 0)); }

  // ---------- what the pilot asks for: keys, phone buttons, tilting the phone or a controller stick ----------
  const I = { steer: 0, pitch: 0 };
  function input(pl){
    if (game.faint > 0){ I.steer = I.pitch = 0; stateOf(pl).want = 0; return I; }   // passed out from high g (src/features/g-force)
    const S = game.padSteer || 0; I.steer = Math.abs(S) > 0.02 ? clamp(S, -1, 1) : (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    I.pitch = (raw.ArrowUp || keys.up ? 1 : 0) - (raw.ArrowDown || keys.down ? 1 : 0);
    // a controller: left stick up climbs, down dives, the same way round as the arrow keys (the cross is for missiles, the hangar and quitting)
    if (LG.PAD && LG.PAD.on && !I.pitch && navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && g.connected){
      const y = g.axes[1] || 0; I.pitch = Math.abs(y) < 0.25 ? 0 : -clamp((y - Math.sign(y) * 0.25) / 0.65, -1, 1); break; }
    // two quick taps to the same side ask for a barrel roll. A tap is short; holding A or D to turn never counts
    const F = stateOf(pl), now = game.time, s = Math.abs(I.steer) > 0.7 ? Math.sign(I.steer) : Math.abs(I.steer) < 0.25 ? 0 : F.tapIn;
    if (s !== F.tapIn){
      if (F.tapIn && now - F.tapOn < 0.22 && F.tapR < 0.3){ F.tapS = F.tapIn; F.tapT = now; }
      if (s){ if (s === F.tapS && now - F.tapT < 0.26){ F.want = s; F.tapS = 0; } F.tapOn = now; F.tapR = Math.abs(pl.r); }   // small corrections in a turn are not a roll: the first tap must start nearly level
      F.tapIn = s;
    }
    return I;
  }
  // phones without steering buttons (tilt or wheel): double tap the left or right half of the picture
  let tapAt = 0, tapSide = 0;
  $('game').addEventListener('pointerdown', e => {
    const pl = game.inPlane; if (e.pointerType === 'mouse' || game.state !== 'play' || !pl || pl.acKind || !LG.planes.includes(pl)) return;
    const s = e.clientX < innerWidth / 2 ? 1 : -1, t = performance.now(); if (s === tapSide && t - tapAt < 320){ stateOf(pl).want = s; tapSide = 0; } else { tapSide = s; tapAt = t; }
  });

  // ---------- turning the jet ----------
  // n: how hard the wings can pull right now (in g), slow: below the stall speed
  function fly(pl, dt, n, stick){
    const F = stateOf(pl), v = pl.v;
    // somebody put the jet somewhere else (a reset, a test, a challenge): forget the loop or roll it was in
    if (F.mode && Math.abs(wrap(pl.h - F.h)) + Math.abs(pl.p - F.p) + Math.abs(wrap(pl.r - F.r)) > 0.5) clear(F);
    pl.r = wrap(pl.r);
    if (F.want){ const w = F.want; F.want = 0; if (F.mode === ''){ if (canRoll(pl)) startRoll(pl, F, w); else if (!pl.out && pl.y > 1 && game.bannerT <= 0) LG.banner('', bent(pl) ? 'Too broken for tricks' : pl.v < 70 ? 'Fly faster to roll' : 'Climb a little higher to roll'); } }
    if (pl.out && F.mode && F.mode !== 'level') level(pl, F);
    if (game.faint > 0 && F.mode !== 'level' && Math.abs(pl.r) + Math.abs(pl.p) > 0.3) level(pl, F);   // the pilot has passed out: the jet levels itself
    // small steps, so it flies the same on a slow computer
    const N = Math.max(1, Math.ceil(dt / 0.0171)), d = dt / N; let g = 1; pl.yaw = 0;
    for (let i = 0; i < N; i++){
      F.si += (I.steer - F.si) * Math.min(1, d * 9);
      g = F.mode === 'loop' ? loop(pl, F, d) : F.mode === 'roll' ? roll(pl, F, d) : normal(pl, F, d, n, stick);
    }
    pl.gLoad = Math.min(9.5, g); F.h = pl.h; F.p = pl.p; F.r = pl.r; pl.trick = F.mode;
  }
  function normal(pl, F, d, n, stick){
    const v = Math.max(pl.v, 20), up = F.mode === 'level', over = Math.abs(pl.r) > 1.3, q = Math.min(1.1, n * G / v), c = Math.cos(pl.r), s = Math.sin(pl.r);
    if (up || over) stick *= clamp((1.2 - Math.abs(pl.r)) / 0.5, 0, 1);
    // rolling: the stick moves smoothly, and the heavy jet needs a moment to start and to stop
    const k = clamp(v / 110, 0.55, 1.15), rv = pl.rv || 0; const top = up ? 2.5 : 3.6; const D = pl.df; pl.rv = clamp(rv + ((F.si * BANK * (D ? D.roll : 1) + (D ? D.rollPull * 1.15 : 0) - pl.r) * 22 * k - rv * 9) * d, -top, top); pl.r = wrap(pl.r + pl.rv * d);
    // turning: the bank pulls the nose round, and pulling up while banked pulls it round much harder
    const most = n * G / v, wing = clamp((1.7 - Math.abs(pl.r)) / 0.4, 0, 1);
    const turn = clamp((G * Math.tan(clamp(pl.r, -BANK, BANK)) / Math.max(v, 45) * 1.9 + Math.max(0, stick) * q * s * 0.9) * wing * (D ? D.turn : 1), -most, most); pl.h += turn * d; if (D){ pl.h += D.yawPull * d; pl.p += D.pitchPull * d; } pl.yaw = turn;
    // nose up and down. The climb gets stiffer near the steepest angle: only a firm, long pull with enough speed goes over
    let dp = stick * q * Math.max(0.55, Math.abs(c)); if (dp > 0) dp *= clamp((STEEP - pl.p) / 0.22, 0, 1); else if (dp < 0) dp *= clamp((STEEP + pl.p) / 0.12, 0, 1);
    pl.p += dp * d;
    if (up){ const to = clamp(pl.p, -0.3, 0.12); pl.p += clamp((to - pl.p) * 2.5, -1.1, 1.1) * d; if (Math.abs(pl.r) < 0.5 && Math.abs(pl.p) < 0.55) F.mode = ''; }
    else if (Math.abs(stick) < 0.1 && !pl.stall && !pl.out){   // let go: a very steep climb or dive eases off, and nearly level becomes level
      if (Math.abs(pl.p) > 0.5) pl.p -= Math.sign(pl.p) * Math.min(Math.abs(pl.p) - 0.5, 0.45 * d); else if (Math.abs(pl.p) < 0.02 && pl.y > 60) pl.p *= 1 - Math.min(1, d * 0.8); }
    if (pl.stall) pl.p -= (1 - (pl.v / (pl.VS || 62)) ** 2) * 1.2 * d;
    if (pl.out) pl.p += (-0.9 - pl.p) * Math.min(1, d * 0.5);   // no engine: the nose falls and you plunge
    pl.p = clamp(pl.p, -1.3, 1.3 + (up ? 0.28 : 0));
    // a loop: keep pulling with enough speed and height
    if (stick > 0.75) F.hold += d; else { F.hold = F.charge = 0; F.lock = false; }
    if (F.hold > 1.2 && pl.p > 0.95 && canLoop(pl, F)){ F.charge += d; if (F.charge > 0.45){ Object.assign(F, { mode: 'loop', a: pl.p, h0: pl.h, r0: pl.r, q, R: loopSize(pl), rel: 0, turn: 0, charge: 0 }); pl.rv = 0; } } else F.charge = 0;
    return Math.hypot(1, pl.v * turn / G) + (stick > 0 ? stick * pl.v * q / G * (1 - Math.abs(s) * 0.8) : stick * 0.6);
  }
  // ---------- loops ----------
  const loopSize = pl => Math.min(clamp(pl.v * 0.9, 80, 260), (CEIL - pl.y) / (1 + Math.cos(pl.p)));
  const bent = pl => !!pl.dmg && (pl.dmg.wl > 1 || pl.dmg.wr > 1 || pl.dmg.tail > 1 || pl.dmg.el > 1);   // no tricks with a broken part
  const canLoop = (pl, F) => !F.lock && !bent(pl) && !pl.out && !pl.stall && F.mode === '' && pl.v > LOOP_V && Math.abs(pl.r) < 0.6 && loopSize(pl) > pl.v * 0.5 && pl.y > 60 + loopSize(pl) * 0.75;
  // stop the loop here and get upright by itself (letting go near the top turns the loop into a half loop and a half roll)
  function level(pl, F){ if (F.mode === 'loop' && Math.abs(pl.r) > 1.5) pl.r = I.steer > 0 ? -Math.abs(pl.r) : Math.abs(pl.r); F.mode = 'level'; F.charge = 0; F.lock = true; pl.rv = 0; }
  function loop(pl, F, d){
    const low = Math.max(4, pl.y - 40);
    let q = pl.v / F.R; if (F.a > PI * 0.9) q = Math.max(q, Math.min(2.6, pl.v * (1 - Math.cos(F.a)) / low));   // coming down: pull hard enough to stay well above the ground
    F.q += (q - F.q) * Math.min(1, d * 3.5); F.a += F.q * d; F.r0 *= Math.exp(-2.5 * d);
    F.rel = I.pitch > 0.5 ? 0 : F.rel + d; F.turn = Math.abs(I.steer) > 0.6 ? F.turn + d : 0;
    if (F.a >= TAU){ F.a = 0; F.mode = ''; F.lock = true; F.hold = 0; put(pl, F); pl.loops = (pl.loops || 0) + 1; learn('loop'); gameEvent('jetTrick', { kind: 'loop' }); return 3; }
    put(pl, F);
    // let go or steer before or at the top: level out there. Past the top the jet always finishes the loop for you
    if (F.a < 3.5 && (F.rel > 0.12 || F.turn > 0.25 || (pl.v < 52 && F.a < 2.7))) level(pl, F);
    return clamp(1.5 + pl.v * F.q / G * 0.4 + Math.cos(F.a), 1, 7.4);
  }
  // ---------- barrel rolls ----------
  const canRoll = pl => !bent(pl) && !pl.out && !pl.stall && pl.v > 70 && pl.y > 18 && pl.y + Math.sin(pl.p) * pl.v * 1.5 > 10;
  function startRoll(pl, F, dir){ Object.assign(F, { mode: 'roll', dir, t: 0, a: 0, r0: pl.r, T: clamp(150 / pl.v, 1.1, 1.5) }); whoosh(0.5, dir * 0.4); }
  function roll(pl, F, d){
    F.t += d; const t = Math.min(1, F.t / F.T), s = t * t * (3 - 2 * t), a = TAU * s, da = a - F.a; F.a = a; pl.r = wrap(F.r0 * (1 - s) + F.dir * a);
    // it winds round a line in the air, like flying along the inside of a barrel, and comes back to that line
    const l = F.dir * 3 * Math.cos(a) * da; pl.x += Math.cos(pl.h) * l; pl.z -= Math.sin(pl.h) * l; pl.y += 3 * Math.sin(a) * da;
    if (t >= 1){ F.mode = ''; pl.r = 0; pl.rv = 0; F.si = 0; pl.rolls = (pl.rolls || 0) + 1; learn('roll'); gameEvent('jetTrick', { kind: 'roll' }); }
    return 1 + 1.6 * Math.sin(PI * t);
  }
  // on the ground nothing is left of it
  function ground(pl){ const F = stateOf(pl); if (F.mode || F.hold) clear(F); F.want = 0; F.h = pl.h; F.p = pl.p; F.r = pl.r; pl.r = wrap(pl.r); pl.trick = ''; pl.yaw = 0; F.si = 0; }

  // small hints, only until you have done each trick once
  function learn(k){ const T = game.save.jetTricks || (game.save.jetTricks = {}); T[k] = 1; }
  function hint(pl){
    const F = pl.fly, up = LG.isTouch ? '▲' : '↑'; if (!F || pl.y < 1 || pl.dmg) return '';
    if (F.charge > 0) return `Keep holding ${up} · over the top!`;
    if (F.mode === 'loop' && F.a < 3) return `Keep holding ${up} for a full loop · let go to roll upright`;
    if (F.hold > 2.5 && pl.p > 1 && pl.v < LOOP_V && pl.v > 66) return `Too slow for a loop · ${LG.isTouch ? 'BOOST' : 'Shift'} first`;
    const T = game.save.jetTricks || {}; if (!(LG.jetChallenges && LG.jetChallenges.now) && pl.air > 5 && pl.v > 110 && pl.y > 40 && !F.mode){
      if (!T.roll && pl.air < 14) return LG.isTouch ? 'Double tap ◀ or ▶ · Barrel roll' : `Double tap ${LG.keyName('left')} or ${LG.keyName('right')} · Barrel roll`;
      if (!T.loop && pl.air < 24 && pl.air > 15) return `Fly fast and keep holding ${up} · Loop`; }
    return '';
  }

  // ---------- the feeling of speed: spray and dust, wind, buildings rushing past ----------
  let owed = 0, foam = 0, nearD = 99, nearT = 0;
  function whoosh(k, pan){
    if (!game.actx || game.muted || game.state !== 'play') return; const A = game.actx, t = A.currentTime + 0.003, out = A.createGain(), P = A.createStereoPanner ? A.createStereoPanner() : null;
    if (P){ P.pan.value = clamp(pan, -0.8, 0.8); out.connect(P); } LG.toBus(P || out, 0.1); setTimeout(() => { out.disconnect(); if (P) P.disconnect(); }, 1500);
    const f = LG.sfxNoise('bandpass', 500, 0.8, t, 0.6, 0.2 * k, out, 0.14); f.frequency.setTargetAtTime(1900, t, 0.07); f.frequency.setTargetAtTime(350, t + 0.2, 0.12);
  }
  function near(B, pl){ const dx = Math.max(B.x0 - pl.x, 0, pl.x - B.x1), dz = Math.max(B.z0 - pl.z, 0, pl.z - B.z1), dy = Math.max(0, pl.y - B.h); if (dx < 16 && dz < 16 && dy < 12){ const d = Math.hypot(dx, dz, dy); if (d < best){ best = d; bestB = B; } } }
  let best = 99, bestB = null;
  function rush(pl, dt){
    const v = pl.v, low = clamp(1.25 - pl.y / 42, 0, 1) * clamp((v - 60) / 110, 0, 1) * (pl.y > 0.05 ? 1 : 0.35);
    pl.low = (pl.low || 0) + (low - (pl.low || 0)) * Math.min(1, dt * 4); pl.wide = pl.low * 5 + clamp((v - 140) / 200, 0, 1) * 3;   // the view gets a little wider (read in src/systems/frame)
    // how close is the nearest building? When it starts to get further away again you have just passed it
    nearT -= dt; best = 99; bestB = null;
    if (v > 60 && pl.y > 0.5 && pl.y < 175){
      if (Math.abs(pl.x) < 480 && Math.abs(pl.z) < 480){ const i0 = Math.max(0, Math.floor((pl.x + 464) / 80)), i1 = Math.min(11, Math.floor((pl.x + 496) / 80)), j0 = Math.max(0, Math.floor((pl.z + 464) / 80)), j1 = Math.min(11, Math.floor((pl.z + 496) / 80)); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const B of grid[i][j]) near(B, pl); }
      else for (const B of islandBoxes) near(B, pl);
    }
    if (best > nearD + 0.01 && nearD < 15 && nearT <= 0){ const k = 1 - nearD / 18; nearT = 0.35; pl.passed = (pl.passed || 0) + 1; game.shake = Math.max(game.shake, 0.1 + k * 0.16); whoosh(0.5 + k * 0.9, lastSide * 0.7); }
    if (bestB) lastSide = ((bestB.x0 + bestB.x1) / 2 - pl.x) * Math.cos(pl.h) - ((bestB.z0 + bestB.z1) / 2 - pl.z) * Math.sin(pl.h) > 0 ? -1 : 1;
    nearD = best;
    // spray off the sea, dust off the land. It is thrown up beside and behind the jet and carried along by its wind
    const k = pl.low * clamp(1.3 - pl.y / 32, 0, 1), PX = LG.PX; if (!PX || k < 0.12 || pl.y < 0.05 || pl.crash > 0){ owed = 0; return; }
    const sea = !onLand(pl.x, pl.z), s = Math.sin(pl.h), c = Math.cos(pl.h), lit = 1 - (game.darkness || 0) * 0.75, wet = sea || (game.roadWet || 0) > 0.3, r = () => Math.random() - 0.5;
    owed = Math.min(12, owed + dt * k * (LG.GFX_HIGH ? 230 : 90));
    for (; owed >= 1; owed--){
      const sd = Math.random() < 0.5 ? 1 : -1, x = sd * (1.5 + Math.random() * 2.5), z = 3 - Math.random() * 9, o = sd * (5 + Math.random() * 8), f = v * (0.94 + Math.random() * 0.04), px = pl.x + c * x + s * z, pz = pl.z - s * x + c * z;
      if (wet) PX.emit(px, 0.3, pz, s * f + c * o, 3 + Math.random() * 12 * k, c * f - s * o, 0.6 + Math.random() * 0.6, 0.35, 2.9, 0.92 * lit, 0.97 * lit, lit, 0.3 * k + 0.06, -9, 0.1);
      else PX.emit(px, 0.3, pz, s * f + c * o, 2 + Math.random() * 5 * k, c * f - s * o, 0.6 + Math.random() * 0.5, 0.5, 3.4, 0.78 * lit, 0.71 * lit, 0.6 * lit, 0.2 * k + 0.04, 0, 0.12);
    }
    const W = LG.wtWake; if (sea && W && (foam += dt * v) > 7){ foam = 0; for (const sd of [-1, 1]) W.emit(pl.x + c * sd * 2.6 - s * 6, -0.1, pl.z - s * sd * 2.6 - c * 6, c * sd * 7, -s * sd * 7, 3, 11, 2.2, 0.35 * k); }
  }
  let lastSide = 1;

  // ---------- the chase camera ----------
  // It rides along with the jet and eases only its place round it (o), where it looks (l) and which way is up for it (u).
  // In a loop its "up" turns with the jet, so the picture never flips; in a barrel roll it stays level and the jet spins.
  const C = { pl: null, o: V3(), l: V3(), u: V3().set(0, 1, 0), x: 0, y: 0, z: 0, pull: 0, t: 0, w: 0.22, cut: false }, f = V3(), T = V3(), X = V3(), to = V3();
  function upOf(pl, F, dt){
    // in a loop the picture goes by the loop's own angle; elsewhere the camera leans a little into the turn, and fully when upside down
    const lp = F.mode === 'loop', full = lp || F.mode === 'level', h = lp ? F.h0 : pl.h, sp = Math.sin(lp ? F.a : pl.p), cp = Math.cos(lp ? F.a : pl.p);
    C.w += ((full ? 1 : 0.22) - C.w) * Math.min(1, dt * (lp ? 8 : 4));
    const e = 1 - Math.min(1, F.t / F.T), r = lp ? F.r0 * C.w : F.mode === 'roll' ? F.dir * 0.3 * Math.sin(PI * e) + F.r0 * C.w * e : pl.r * C.w;
    X.set(Math.cos(h), 0, -Math.sin(h)); return T.set(-Math.sin(h) * sp, cp, -Math.cos(h) * sp).multiplyScalar(Math.cos(r)).addScaledVector(X, Math.sin(r));
  }
  function cam(dt, mode){
    const pl = game.inPlane, F = stateOf(pl), v = Math.max(0, pl.v), cp = Math.cos(pl.p); f.set(Math.sin(pl.h) * cp, Math.sin(pl.p), Math.cos(pl.h) * cp); upOf(pl, F, dt);
    if (C.pl !== pl){ C.pl = pl; C.pull = 0; C.t = 0; C.o.set(camPos.x - pl.x, camPos.y - pl.y - 1.3, camPos.z - pl.z); C.l.set(camLook.x - pl.x, camLook.y - pl.y - 1.3, camLook.z - pl.z); C.u.set(0, 1, 0); if (C.o.lengthSq() > 2500) C.cut = true; }
    if ((pl.x - C.x) ** 2 + (pl.y - C.y) ** 2 + (pl.z - C.z) ** 2 > 1e4 && C.t){ C.cut = true; pl.mapH = pl.h; } C.x = pl.x; C.y = pl.y; C.z = pl.z;   // put somewhere else: jump there
    C.t += dt;
    // the views: normal, close (right behind the engine), far. Speed and the afterburner pull it back
    const view = mode === 1 ? NEAR : mode === 2 ? FAR : MID, spd = Math.min(1, v / 330);
    C.pull += (spd * spd * 5.5 + (game.nosOn ? 3 : 0) - (pl.brk || 0) * 2.5 * Math.min(1, v / 120) - C.pull) * Math.min(1, dt * 2);
    const back = view[0] + C.pull, k = C.cut ? 1 : 1 - Math.exp(-(F.mode === 'loop' ? 4.6 : 3.8) * dt), ku = C.cut ? 1 : 1 - Math.exp(-6 * dt);
    if (C.cut || C.u.dot(T) < -0.97) C.u.copy(T); else C.u.lerp(T, ku).normalize();
    C.o.lerp(to.copy(f).multiplyScalar(-back).addScaledVector(T, view[1]), k);
    C.l.lerp(to.copy(f).multiplyScalar(24).addScaledVector(T, 1 + pl.low * 0.6).addScaledVector(X, clamp(pl.yaw || 0, -0.6, 0.6) * 5), Math.min(1, k * 1.8)); C.cut = false;
    const len = C.o.length(), min = back * 0.82 * Math.min(1, C.t); if (len < min) C.o.multiplyScalar(min / Math.max(len, 0.01));   // never inside the jet
    camPos.set(pl.x, pl.y + 1.3, pl.z).add(C.o); camLook.set(pl.x, pl.y + 1.3, pl.z).add(C.l);
    camera.position.copy(camPos);
    // a fine trembling with speed, more just above the ground, on top of the knocks (game.shake)
    const sh = ((game.shake || 0) * 2 + spd * spd * 0.05 + (pl.low || 0) * 0.09 + (pl.y <= 0.05 ? Math.min(1, v / 70) * 0.03 : 0)) * (game.camShakeK === 0 ? 0 : 1), t = game.time;
    if (sh > 0){ camera.position.x += wobble(t * 23) * sh; camera.position.y += wobble(t * 19 + 7) * sh; camera.position.z += wobble(t * 21 + 3) * sh; }
    game.shake = Math.max(0, (game.shake || 0) - dt * 2);
    // never under the ground or in a hill
    let gy = 0; if (camera.position.y < 130 && LG.groundAt && onLand(camera.position.x, camera.position.z)) gy = Math.min(LG.groundAt(camera.position.x, camera.position.z, camera.position.y) || 0, pl.y + 3);
    if (camera.position.y < gy + 1.5) camera.position.y = camPos.y = gy + 1.5;
    camera.up.copy(C.u); camera.lookAt(camLook); camera.up.set(0, 1, 0);
  }
  const MID = [18.5, 5.2], NEAR = [13.5, 3.4], FAR = [34, 10];
  // the small map turns smoothly, also when a loop swaps the heading round
  function mapTurn(pl, dt){ if (pl.mapH === undefined) pl.mapH = pl.h; const e = wrap(pl.h - pl.mapH); pl.mapH += e * Math.min(1, dt * (Math.abs(e) > 0.5 || pl.trick ? 4 : 20)); }
  return { input, fly, ground, hint, rush, cam, mapTurn, cut: () => { C.cut = true; } };
}
