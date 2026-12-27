// @ts-nocheck — same style as ./index.ts
import { L as LG, game, gameEvent } from '@core';
import { GEAR_S, LOCK, RIDE, legUp } from './gear';

/* ================= how the Storm Hawk's wheels behave =================
   pl.gearDown: what the pilot chose (N); the wheels then take three seconds to follow (ud.gearT, see ./gear.ts).
   pl.belly: 0 normal, 1 sliding on its belly, 2 stopped and waiting for the ground crew, 3 being lifted back onto its wheels.
   pl.sus: the springs in the legs: how far the body sits from its normal height (y), its lean (p, r) and their speeds.
   Everything the player sees and hears round this (key, warning, sounds) is in src/features/jet-gear. */
export function gearRules({ clamp }){
  const { sin, cos, abs, max, min, PI } = Math, SINK = -0.51, FAST = 9;   // SINK: how much lower than pl.y + 1.3 the body lies on its belly
  const T = pl => pl.mesh.userData.gearT, locked = pl => T(pl) <= LOCK, onGround = pl => pl.y <= 0.05;
  const sus = pl => pl.sus || (pl.sus = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, R: 0, P: 0, h: 0, on: false, steer: 0, v: 0, a: 0, smoke: 0, wet: 0, lift: 0 });
  // wheels down at once: a new jet, or one that was put on the ground
  function reset(pl, up){ const S = sus(pl); pl.gearDown = !up; pl.belly = pl.bellyK = pl.bellyT = 0; pl.mesh.userData.gearT = up ? 1 : 0; Object.assign(S, { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, v: pl.v, a: 0, smoke: 0, lift: 0 }); for (const g of pl.mesh.userData.gearKit.legs) g.spin = g.jolt = g.wheel.rotation.x = 0; }
  // N: returns 'up' or 'down', or why it did not work
  function toggle(pl){
    if (pl.crash > 0) return ''; if (pl.belly) return 'belly'; if (onGround(pl)) return 'ground';
    pl.gearDown = !pl.gearDown; gameEvent('jetGear', { down: pl.gearDown }); return pl.gearDown ? 'down' : 'up';
  }
  // touching the runway: how hard, and is it on wheels or on the belly?
  function touch(pl, vy, ok){
    const S = sus(pl); if (ok){ S.vy = -clamp(0.3 - vy * 0.24, 0.35, 2); S.vp = -0.1; S.smoke = 0.65; return; }
    pl.belly = 1; pl.bellyT = 0; pl.landed = false; pl.p = min(pl.p, 0.08); game.shake = max(game.shake, 0.8); S.y = S.vy = 0; gameEvent('jetBelly', { v: pl.v });
  }
  /* once per step, before the jet moves. Also for the jets you have left, so the crew can finish */
  function step(pl, dt){
    const ud = pl.mesh.userData, S = sus(pl), g = onGround(pl);
    if (pl.belly && pl.y > 0.5){ pl.belly = 0; pl.bellyK = 0; }               // somebody put it in the air again
    if (g && !pl.belly && !locked(pl)) reset(pl);                            // or down on the runway
    if (g && !pl.belly) pl.gearDown = true;
    const was = ud.gearT; let sp = pl.gearDown ? -1 / GEAR_S : 1 / GEAR_S;
    if (pl.belly === 1 || pl.belly === 2){ sp = 3; pl.bellyK = min(1, (pl.bellyK || 0) + dt * 4.5); }   // whatever is hanging out is pushed in
    if (pl.belly === 1 && abs(pl.v) < 0.25){ pl.v = 0; pl.belly = 2; pl.bellyT = 2; }
    else if (pl.belly === 2 && (pl.bellyT -= dt) <= 0){ pl.belly = 3; pl.bellyT = 0; pl.gearDown = false; gameEvent('jetLift', {}); }
    else if (pl.belly === 3){ pl.v = 0; pl.bellyT += dt; const k = clamp(pl.bellyT / 2.2, 0, 1), q = k * k * (3 - 2 * k); pl.bellyK = 1 - q; S.lift = 0.2 * q; pl.gearDown = pl.bellyT > 0.9; sp = pl.gearDown ? -1 / GEAR_S : 0;
      if (pl.gearDown && ud.gearT <= 0){ pl.belly = 0; pl.bellyK = 0; } }
    if (!pl.belly && S.lift > 0) S.lift = max(0, S.lift - dt * 0.45);          // and gently down onto the tyres
    ud.gearT = clamp(was + sp * dt, 0, 1);
    for (let i = 0; i < 3; i++){ const L = ud.gearKit.legs[i], a = legUp(was, i), b = legUp(ud.gearT, i); if (a > 0 && b === 0 || a < 1 && b === 1){ L.jolt = b ? 0.4 : 1; if (!(pl.belly === 1)) gameEvent('jetGearLock', { leg: i, down: !b, pl }); } }
  }
  // what the pilot can still do on the belly: nothing but the air brake. drag: friction with the runway, or wheels in the wind
  const drag = pl => pl.belly ? (pl.belly === 1 ? 8.5 : 40) : onGround(pl) ? 0 : (1 - T(pl)) * 1.1e-5 * pl.v * pl.v;

  /* the springs, and where the body goes. Puts the result in S.h (height), S.P and S.R (nose up and lean, like pl.p and pl.r) */
  function body(pl, dt, steer){
    const S = sus(pl), ud = pl.mesh.userData, d = min(dt, 0.05), g = onGround(pl) && !(pl.crash > 0), roll = g && !pl.belly && locked(pl); S.on = pl.y < 0.6 && locked(pl) && !pl.bellyK;
    if (d > 0){ if (abs(pl.v - S.v) > 25) S.v = pl.v; S.a += (clamp((pl.v - S.v) / d, -22, 22) - S.a) * min(1, d * 6); S.v = pl.v; }
    const yaw = roll ? clamp(pl.v / 6, -1, 1) * (pl.v > 30 ? 0.35 : 1) * steer * pl.v : 0;
    const tp = roll ? clamp(S.a * 0.0014, -0.024, 0.01) : 0, tr = roll ? clamp(-yaw * 0.0022, -0.035, 0.035) : 0, N = max(1, Math.ceil(d / 0.017)), q = d / N;   // braking pushes the nose down, turning leans it outwards
    for (let i = 0; i < N; i++){ S.vy += (-85 * S.y - 5.2 * S.vy) * q; S.y += S.vy * q; if (S.y < -0.13){ S.y = -0.13; S.vy *= -0.2; } S.vp += (90 * (tp - S.p) - 6 * S.vp) * q; S.p += S.vp * q; S.vr += (90 * (tr - S.r) - 7 * S.vr) * q; S.r += S.vr * q; }
    if (!roll){ const k = Math.exp(-4 * d); S.y *= k; S.vy *= k; S.p *= k; S.r *= k; S.vp *= k; S.vr *= k; }
    const near = 1 - clamp(pl.y / 2.5, 0, 1), k = pl.bellyK || 0, v = clamp(abs(pl.v) / 60, 0, 1), rough = g ? (LG.wobble ? LG.wobble(game.time * 31) : 0) * v * (k ? 0.035 : 0.007) : 0;
    S.P = pl.p + (S.p * near) * (1 - k) - 0.022 * k + (pl.belly === 1 ? rough * 0.1 : 0); S.R = pl.r + S.r * near * (1 - k);
    // nose up on the ground: it turns round the main wheels, so they must not sink in
    const tip = near > 0 && S.P > 0 ? near * (1.4 * cos(S.P) - 1.4 + 1.2 * sin(S.P)) : 0;
    S.h = 1.3 + pl.y + (RIDE * near * near + S.y) * (1 - k) + SINK * k + (S.lift || 0) + tip + rough;
    // the nose wheel follows the pilot; the wheels turn with the ground, run on in the air and stop when they fold
    S.steer += ((roll ? steer * 0.75 * (1 - 0.88 * clamp(pl.v / 40, 0, 1)) : 0) - S.steer) * min(1, d * 6);
    for (const L of ud.gearKit.legs){ if (roll && L.ext < 0.075) L.spin += (pl.v / L.L.r - L.spin) * min(1, d * 14); else if (L.spin) L.spin *= Math.exp(-(T(pl) > 0.05 ? 4 : 0.22) * d); if (abs(L.spin) < 0.05) L.spin = 0; }
    if (S.smoke > 0) S.smoke -= d; return S;
  }
  return { reset, toggle, touch, step, drag, body, locked, onGround };
}
