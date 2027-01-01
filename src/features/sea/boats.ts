// @ts-nocheck — driveable boats: a new group, plain game code like its neighbours
import { L as LG, $, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, ST, clamp, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrap, wrapA } from '@core';
import { pastEdge } from '../../world/world-size';
import { SEA, sv } from './shared';
import { makeFisher, makeJetSki, makeSpeedboat, makeYacht, boatMats } from './models';
import { hash, smooth } from './kit';

/* ================= boats and jet skis =================
   A boat you drive is `game.inPlane` with acKind 'boat', like the helicopter, so the city's traffic, police and people know
   you are not in a car. Boats ride the same waves the sea shader draws, take off from the crests, lean into turns, and leave
   a foam wake that lies on the water. F: step ashore when you are next to land, dive in when you are out at sea, or walk
   about on the deck (yacht). */
/** boots with ./index.ts (the name check in tests/unit reads this) */
export const slot = '705-sea';

export const KINDS = {
  fish: { name: 'Vallam fishing boat', sub: 'Slow and steady · cast a net and catch fish', price: 0, rent: 0, make: makeFisher, cols: [0x1f78c8, 0xd2382c, 0x1f9a5a, 0xe07a1a], top: 12, acc: 3.4, turn: 0.8, grip: 1.8, lean: 0.05, ride: -0.02, trim: 0.05, cam: [12, 5], snd: [30, 62, 420, 0.75], mass: 1.2 },
  jet: { name: 'Thumbi jet ski', sub: 'Jump off waves · hold Space in the air to flip', price: 8000, rent: 200, make: makeJetSki, cols: [0x18b6d9, 0xff4fa3, 0xffb020, 0x7ed321], top: 32, acc: 15, turn: 2.0, grip: 2.3, lean: 0.5, ride: 0.0, trim: 0.09, cam: [7, 2.9], snd: [70, 250, 1500, 0.6], mass: 0.3 },
  speed: { name: 'Minnal speedboat', sub: 'Two big engines · the fastest thing on the water', price: 30000, rent: 600, make: makeSpeedboat, cols: [0x1746a8, 0xc02a2a, 0x127a5a, 0x2a2d36], top: 40, acc: 10.5, turn: 1.15, grip: 1.7, lean: 0.28, ride: 0.02, trim: 0.085, cam: [12.5, 4.6], snd: [44, 150, 900, 0.9], mass: 1 },
  yacht: { name: 'Raani yacht', sub: 'Three decks and a whirlpool · walk around on board', price: 150000, rent: 2500, make: makeYacht, cols: [0xffffff], top: 18, acc: 2.6, turn: 0.42, grip: 1.3, lean: -0.035, ride: 0, trim: 0.012, cam: [34, 13], snd: [24, 52, 300, 0.8], mass: 30 },
};

export function initBoats(){
  const { scene, camera, camPos, camLook, seaHeight, waterSurf, wtWake, onLand, parked, banner, blip, setPrompt, addCash, addXP, persist, humPose, animPerson, collideWorld, keyName, keyLabel, sfxOsc, sfxNoise, toBus, noiseBuffer, wobble, makeLabel, isTouch, resume, freeObj, setHeat, GFX_HIGH, HDR, startMode, waterU, glowTex } = LG;
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), X1 = new THREE.Vector3(1, 0, 0);
  const drop = (x, y, z, vx, vy, vz, s = 0.16, life = 0.8) => LG.PX.emit(x, y, z, vx, vy, vz, life * (0.7 + Math.random() * 0.6), s * 0.7, s * 2.4, 0.95, 0.98, 1, 0.5, -9.8, 0.5);

  /* ---------- making and placing ---------- */
  function newBoat(kind, col){
    const S = KINDS[kind], mesh = S.make(col === undefined ? S.cols[(sv().col || {})[kind] || 0] : col); scene.add(mesh); mesh.traverse(o => { o.userData.dynamic = true; });
    return { acKind: 'boat', kind, S, mesh, ud: mesh.userData, x: 0, y: 0, z: 0, h: 0, vf: 0, vs: 0, vy: 0, yawV: 0, p: 0, r: 0, v: 0, thr: 0, air: false, airT: 0, flip: 0, spin: 0, crash: 0, out: true, gear: '⚓', unit: 'KM/H', bumpT: 0, safeT: 0, safe: null, trail: null, seat: S.name };
  }
  // is this whole boat on open water?
  function fits(B, x, z, h, pad = 0){
    const s = Math.sin(h), c = Math.cos(h), hl = B.ud.len / 2 + pad, hw = B.ud.wid / 2 + pad;
    for (const [a, b] of [[1, 0], [0.62, 0.8], [0.62, -0.8], [0, 1], [0, -1], [-0.95, 0.8], [-0.95, -0.8]]) if (SEA.dry(x + s * hl * a + c * hw * b, z + c * hl * a - s * hw * b)) return false;
    return true;
  }
  SEA.dry = (x, z) => onLand(x, z) || SEA.solids.some(q => Math.abs(q.x - x) < q.r + 1 && Math.abs(q.z - z) < q.r + 1 && Math.hypot(q.x - x, q.z - z) < q.r);
  // a place on land close to (x, z), or null
  SEA.shoreNear = (x, z, r) => { for (let d = 1.5; d <= r; d += 1.5) for (let k = 0; k < 16; k++){ const a = k / 16 * Math.PI * 2, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (onLand(X, Z) && onLand(X + Math.sin(a) * 0.9, Z + Math.cos(a) * 0.9)) return { x: X + Math.sin(a) * 0.9, z: Z + Math.cos(a) * 0.9, h: a }; } return null; };
  function put(B, x, z, h){ Object.assign(B, { x, z, h, vf: 0, vs: 0, vy: 0, yawV: 0, p: 0, r: 0, v: 0, flip: 0, spin: 0, air: false }); B.y = waterSurf(x, z).h; B.safe = { x, z, h }; pose(B, 0); B.mesh.visible = true; }

  /* ---------- riding the waves ---------- */
  function heights(B){
    const s = Math.sin(B.h), c = Math.cos(B.h), a = B.ud.len * 0.36, b = B.ud.wid * 0.42;
    const f = waterSurf(B.x + s * a, B.z + c * a).h, k = waterSurf(B.x - s * a, B.z - c * a).h, l = waterSurf(B.x + c * b, B.z - s * b).h, r = waterSurf(B.x - c * b, B.z + s * b).h;
    return { avg: (f + k + l + r) / 4, p: -Math.atan2(f - k, a * 2), r: Math.atan2(l - r, b * 2) };
  }
  function pose(B, dt){
    const M = B.mesh, ud = B.ud; M.position.set(B.x, B.y + B.S.ride, B.z); M.rotation.order = 'YXZ'; M.rotation.set(B.p, B.h + B.spin, B.r);
    if (B.flip) M.quaternion.multiply(QF.setFromAxisAngle(X1, -B.flip));
    if (ud.helm){ if (B.kind === 'jet') ud.helm.rotation.y = (B.steer || 0) * 0.4; else ud.helm.rotation.z = -(B.steer || 0) * 1.6; }
    if (ud.flag){ const P = ud.flag.geometry.attributes.position, t = game.time * 7; for (let i = 0; i < P.count; i++){ const x = P.getX(i); P.setZ(i, Math.sin(x * 7 + t) * 0.09 * -x); } P.needsUpdate = true; }
  }
  const floatStep = (B, dt) => { const W = heights(B), k = Math.min(1, dt * 5); B.y = lerp(B.y, W.avg, k); B.p = lerp(B.p, W.p, k); B.r = lerp(B.r, W.r, k); };
  SEA.floatStep = floatStep; SEA.pose = pose; SEA.newBoat = newBoat; SEA.put = put; SEA.fits = fits;

  function splash(B, k){
    const n = Math.round(14 + 40 * k), y = B.y + 0.2; for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, r = B.ud.wid * (0.4 + Math.random() * 0.4), sp = (1.5 + Math.random() * 4) * (0.5 + k); drop(B.x + Math.cos(a) * r, y, B.z + Math.sin(a) * r * 1.6, Math.cos(a) * sp + Math.sin(B.h) * B.vf * 0.4, 2 + Math.random() * 5 * k, Math.sin(a) * sp + Math.cos(B.h) * B.vf * 0.4, 0.18, 0.9); }
    for (let i = 0; i < 6; i++) wtWake.emit(B.x + (Math.random() - 0.5) * B.ud.wid, B.y - 0.02, B.z + (Math.random() - 0.5) * B.ud.wid, 0, 0, 1.4, 5, 2, 0.5);
    if (game.actx && !game.muted){ const t = game.actx.currentTime + 0.01, g = game.actx.createGain(); g.gain.value = 0.5 + k * 0.5; toBus(g, 0.15); sfxNoise('lowpass', 900 + k * 700, 0.7, t, 0.5 + k * 0.4, 0.28, g, 0.01); sfxNoise('highpass', 2600, 0.5, t + 0.05, 0.6, 0.06, g, 0.05); sfxOsc('sine', 85, t, 0.2, 0.2 * k, g, 0.005, 45); setTimeout(() => g.disconnect(), 2500); }
  }
  SEA.splash = splash;

  function step(dt){
    const B = SEA.cur, S = B.S; if (!B) return 0;
    const steerIn = clamp((keys.left ? 1 : 0) - (keys.right ? 1 : 0) + (game.padSteer || 0), -1, 1); B.steer = lerp(B.steer || 0, steerIn, Math.min(1, dt * (B.kind === 'yacht' ? 2 : 7)));
    const locked = SEA.race && SEA.race.count > 0, gas = keys.gas && !locked, brk = keys.brake && !locked;
    const boost = keys.nos && gas && game.nos > 0 && !B.air && B.kind !== 'fish' && B.kind !== 'yacht'; game.nosOn = !!boost; if (boost) game.nos = Math.max(0, game.nos - dt * 11); else game.nos = Math.min(LG.nosCap(), game.nos + dt * 3);
    const top = S.top * (boost ? 1.28 : 1), hull = 1 - 0.12 * Math.abs(B.steer);
    if (!B.air){
      if (gas) B.vf += S.acc * (boost ? 1.6 : 1) * Math.max(-0.4, 1 - Math.pow(Math.max(0, B.vf) / (top * hull), 1.6)) * dt;
      else if (brk) B.vf += (B.vf > 0 ? -S.acc * 1.1 - 2 : -S.acc * 0.35) * dt * (B.vf < -S.top * 0.2 ? 0 : 1);
      B.vf *= Math.exp(-(gas ? 0.02 : 0.32 + 1.2 / (S.mass + 2)) * dt); if (B.vf > top) B.vf += (top - B.vf) * dt * 0.9;
      B.vs *= Math.exp(-S.grip * dt);
      const t = B.steer * S.turn * clamp(Math.abs(B.vf) / 5 + (gas ? 0.25 : 0), 0, 1) * (B.vf < -0.3 ? -1 : 1) / (1 + Math.abs(B.vf) / 70); B.yawV += (t - B.yawV) * Math.min(1, dt * (B.kind === 'yacht' ? 1.2 : 4));
    } else B.yawV *= Math.exp(-dt * 1.5);
    const dh = B.yawV * dt; B.h += dh; { const f = B.vf * Math.cos(dh) - B.vs * Math.sin(dh), s2 = B.vs * Math.cos(dh) - B.vf * Math.sin(dh); if (!B.air){ B.vf = f; B.vs = clamp(s2, -12, 12); } }   // the boat turns first, then the water pulls it round
    const s = Math.sin(B.h), c = Math.cos(B.h), ox = B.x, oz = B.z; B.x += (s * B.vf + c * B.vs) * dt; B.z += (c * B.vf - s * B.vs) * dt;
    // land, jetties, buoys
    B.bumpT -= dt;
    if (!fits(B, B.x, B.z, B.h)){
      const hit = Math.hypot(B.vf, B.vs); B.x = ox; B.z = oz; B.h -= dh;
      if (fits(B, ox, oz, B.h)){ B.vf *= -0.3; B.vs *= -0.3; B.yawV *= -0.3; }
      else { let best = null; for (let d = 0.4; d < 9 && !best; d += 0.6) for (let k = 0; k < 16; k++){ const a = k / 16 * 6.283; if (fits(B, ox + Math.sin(a) * d, oz + Math.cos(a) * d, B.h)){ best = [Math.sin(a), Math.cos(a)]; break; } }
        if (best){ B.x += best[0] * Math.max(0.05, dt * 5); B.z += best[1] * Math.max(0.05, dt * 5); B.vf *= 0.9; } else if (B.safe) put(B, B.safe.x, B.safe.z, B.safe.h); }
      if (hit > 3 && B.bumpT <= 0){ B.bumpT = 0.5; game.shake = Math.max(game.shake, clamp(hit / 30, 0.1, 0.6)); blip(95, 0.16, 'sawtooth'); splash(B, clamp(hit / 40, 0.1, 0.7)); }
    } else if ((B.safeT -= dt) <= 0){ B.safeT = 1; if (fits(B, B.x, B.z, B.h, 3)) B.safe = { x: B.x, z: B.z, h: B.h }; }
    if (pastEdge(B.x, B.z, 600)){ B.x = ox; B.z = oz; B.vf *= -0.4; if (game.bannerT <= 0) banner('', 'Edge of the map · turning back'); }
    // up and down: the hull follows the water, but it can't be pulled down faster than gravity, so quick boats fly off the crests
    const W = heights(B), plane = smooth(5, S.top * 0.6, B.vf), lift = plane * (B.kind === 'yacht' ? 0.05 : B.kind === 'fish' ? 0.06 : 0.2), wy = W.avg + lift, vw = dt > 0 ? clamp((wy - (B.wy ?? wy)) / dt, -6, 6) : 0; B.wy = wy;
    for (const R of SEA.ramps){ const dx = B.x - R.x, dz = B.z - R.z, a = dx * R.s + dz * R.c, b = dx * R.c - dz * R.s; if (Math.abs(b) < R.w && a > -R.l && a < R.l && !B.air && B.vf > 9 && wrapA(B.h - R.h) < 0.8 && wrapA(B.h - R.h) > -0.8){ B.air = true; B.airT = 0; B.flip = 0; B.spin = 0; B.vy = clamp(B.vf * 0.36, 5, 12.5); B.y += 0.4; SEA.whoosh(); } }
    if (B.kind === 'jet' && !B.air && keys.hand && !B.handWas && B.vf > 9){ B.air = true; B.airT = 0; B.flip = 0; B.spin = 0; B.vy = 5.4 + B.vf * 0.05; SEA.whoosh(); }
    B.handWas = !!keys.hand;
    B.vy -= 9.81 * dt; B.y += B.vy * dt;
    if (B.y <= wy){
      const imp = vw - B.vy;
      if (B.air || (B.airT > 0.25)){
        if (B.airT > 0.35){ splash(B, clamp(imp / 13, 0.12, 1)); game.shake = Math.max(game.shake, clamp(imp / 28, 0, 0.4)); landTrick(B); }
        B.air = false; B.airT = 0; }
      B.y = lerp(B.y, wy, B.vy < -6 ? 0.6 : 1); B.vy = Math.max(B.vy, vw * (B.S.mass > 5 ? 0.3 : 0.85));
    } else { B.airT += dt; if (B.y > wy + 0.35 && B.airT > 0.12) B.air = true; }
    if (B.air && B.kind === 'jet' && B.airT > 0.15){ if (keys.hand) B.flip += dt * 6.4; B.spin += steerIn * dt * 5; }
    const k = Math.min(1, dt * (B.air ? 1.6 : S.mass > 5 ? 1.6 : 7));
    const pT = B.air ? -clamp(B.vy * 0.035, -0.35, 0.35) : W.p * (S.mass > 5 ? 0.7 : 0.9) - S.trim * Math.sin(Math.PI * clamp(B.vf / S.top, 0, 1) * 0.85) - (gas && B.vf < S.top * 0.35 ? S.trim * 0.8 : 0), rT = (B.air ? 0 : W.r * 0.9) - B.steer * S.lean * clamp(B.vf / 14, 0, 1);
    B.p += (pT - B.p) * k; B.r += (rT - B.r) * Math.min(1, dt * (S.mass > 5 ? 1.5 : 6));
    B.v = Math.hypot(B.vf, B.vs); B.thr = clamp(B.v / (S.top * 1.05), 0, 1); B.gas = lerp(B.gas || 0, gas ? 1 : 0.15, Math.min(1, dt * 4));
    pose(B, dt); seatRider(B, dt); wake(B, dt); ribbon(B, dt);
    // the police have no boats: stay out at sea for a while and they give up
    if (game.heat > 0){ game.bustT = 0; if (!SEA.shoreNear(B.x, B.z, 40)){ B.fleeT = (B.fleeT || 0) + dt; if (B.fleeT > 15){ B.fleeT = 0; setHeat(0); banner('LOST THEM', 'The police have no boats!', 'var(--cyan)'); } } }
    for (const f of SEA.onBoat) f(B, dt);
    if (SEA.race) raceStep(B, dt);
    prompt(B, dt);
    return B.v;
  }
  function landTrick(B){
    const turns = Math.floor((B.flip + 0.9) / 6.283), spins = Math.floor((Math.abs(B.spin) + 0.7) / 3.1416), off = Math.abs(wrapA(B.flip)), hx = B.spin;
    B.h += hx; if (spins % 2){ B.h -= Math.PI; } B.h = wrapA(B.h); B.spin = 0; const f0 = B.flip; B.flip = 0;
    if (f0 > 0.6 && off > 1.05){ B.vf *= 0.15; banner('WIPEOUT!', 'Let go of Space when you are upright again', 'var(--pink)'); splash(B, 1); return; }
    const pts = turns * 400 + spins * 150 + (B.airT > 1.1 ? 100 : 0); if (!pts) return;
    const nm = [turns > 1 ? turns + '× BACKFLIP' : turns ? 'BACKFLIP' : '', spins ? spins * 180 + ' SPIN' : '', !turns && !spins ? 'BIG AIR' : ''].filter(Boolean).join(' + ');
    addCash(pts); banner(nm + '!', '+' + fmtR(pts), 'var(--gold)'); addXP(Math.round(pts / 20), 'Sea trick'); ST.seaTricks = (ST.seaTricks || 0) + 1; blip(880, 0.1, 'triangle');
  }
  // you, sitting at the helm (your own character)
  function seatRider(B){
    const m = game.ped.mesh, st = B.ud.seat, pov = game.camMode === 3; m.visible = true;
    humPose(m, 'sit', game.time); const A = m.userData.arms, LGs = m.userData.legs;
    if (B.kind === 'jet'){ LGs.forEach((l, i) => { l.rotation.x = -1.15; l.rotation.z = (i ? 1 : -1) * 0.42; l.userData.knee.rotation.x = 1.45; }); A.forEach((a, i) => { a.rotation.x = -1.15; a.rotation.z = (i ? 1 : -1) * 0.12; a.userData.knee.rotation.x = -0.35; }); if (m.userData.spine) m.userData.spine.rotation.x = 0.3; }
    else if (B.kind === 'fish'){ A[0].rotation.x = -0.6; A[1].rotation.x = 0.7; A[1].rotation.z = 0.3; A[1].userData.knee.rotation.x = -0.3; }
    else A.forEach((a, i) => { a.rotation.x = -1.0; a.rotation.z = (i ? 1 : -1) * 0.05; a.userData.knee.rotation.x = -0.75; });
    if (pov){ m.visible = false; return; }
    B.mesh.updateMatrixWorld(); V.set(st[0], st[1] - 0.95 + 0.02, st[2]).applyMatrix4(B.mesh.matrixWorld); m.position.copy(V); m.quaternion.copy(B.mesh.quaternion);
  }
  const freePed = () => { game.ped.mesh.rotation.order = 'XYZ'; game.ped.mesh.rotation.set(0, game.ped.h, 0); };

  /* ---------- foam: spray at the bow, white water behind, and a long wake that lies on the waves ---------- */
  function wake(B, dt){
    if (B.air || B.v < 1.5 || dt <= 0) return;
    const s = Math.sin(B.h), c = Math.cos(B.h), hl = B.ud.len / 2, hw = B.ud.wid / 2, big = B.ud.wid / 2.4, k = clamp(B.vf / 26, 0, 1), y = B.wy - (B.kind === 'yacht' ? 0 : 0.12);
    B.wk = (B.wk || 0) + dt * (5 + B.v * 0.45);
    while (B.wk > 1){ B.wk--; for (const sd of [-1, 1]) wtWake.emit(B.x - s * hl * 0.6 + c * sd * hw, y, B.z - c * hl * 0.6 - s * sd * hw, c * sd * (1 + B.v * 0.14), -s * sd * (1 + B.v * 0.14), 0.8 * big, (2.4 + k * 2.4) * big, 2 + k, 0.3 + 0.25 * k); }
    const n = dt * B.v * (GFX_HIGH ? 5 : 1.6) * (0.6 + Math.abs(B.steer) * 0.7); B.sp = (B.sp || 0) + n;
    while (B.sp > 1){ B.sp--; const sd = Math.random() < 0.5 - B.steer * 0.3 ? -1 : 1, u = 0.1 + Math.random() * 0.35 * (1 - k * 0.5); drop(B.x + s * hl * u + c * sd * hw * 0.95, y + 0.15, B.z + c * hl * u - s * sd * hw * 0.95, c * sd * (2 + B.v * 0.16) + s * B.vf * 0.55, 1 + B.v * 0.1 * Math.random() * Math.sqrt(big), -s * sd * (2 + B.v * 0.16) + c * B.vf * 0.55, 0.13 * Math.sqrt(big), 0.7); }
    // a rooster tail from the jet and the propellers
    if (B.gas > 0.5 && B.kind !== 'yacht'){ B.rt = (B.rt || 0) + dt * (B.kind === 'jet' ? 90 : B.kind === 'speed' ? 90 : 20) * (GFX_HIGH ? 1 : 0.4) * k; while (B.rt > 1){ B.rt--; const j = Math.random() - 0.5; drop(B.x - s * hl + c * j * hw, y + 0.1, B.z - c * hl - s * j * hw, -s * 3 + j * 2.4, 2.2 + Math.random() * 4.5 * k, -c * 3 - j * 2.4, 0.17, 0.85); } }
  }
  // the ribbon: the last few seconds of where the stern was, widening and fading, following the waves
  const RN = GFX_HIGH ? 90 : 46, rb = (() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(RN * 5 * 3), col = new Float32Array(RN * 5 * 4), uv = new Float32Array(RN * 5 * 2), idx = [];
    for (let i = 0; i < RN - 1; i++) for (let j = 0; j < 4; j++){ const a = i * 5 + j; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), img = x.createImageData(N, N), P = []; for (let k = 0; k < 170; k++) P.push([hash(k, 1) * N, hash(k, 2) * N]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ let f1 = 1e9, f2 = 1e9; for (const [px, py] of P){ let dx = Math.abs(px - i), dy = Math.abs(py - j); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy; if (d < f1){ f2 = f1; f1 = d; } else if (d < f2) f2 = d; } const e = Math.sqrt(f2) - Math.sqrt(f1), w = Math.max(0, 1 - e / 5.5), o = (j * N + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.min(255, (0.12 + w * 0.88) * 255); }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; m.userData.dynamic = true; scene.add(m); LG.refl.hide.push(m);
    return { m, g, pos, col, uv, P: [], d: 0 };
  })();
  function ribbon(B, dt){
    const s = Math.sin(B.h), c = Math.cos(B.h), hl = B.ud.len / 2 * 0.86, x = B.x - s * hl, z = B.z - c * hl, L0 = rb.P[0], step = Math.max(1.1, B.v * 4.5 / RN);
    if (!L0 || Math.hypot(L0.x - x, L0.z - z) > step){ if (L0) rb.d += Math.hypot(L0.x - x, L0.z - z); rb.P.unshift({ x, z, c, s, age: 0, a: B.air ? 0 : smooth(1.5, 12, B.v), w: B.ud.wid * 0.42, d: rb.d, v: B.v }); if (rb.P.length > RN) rb.P.length = RN; }
    drawRibbon(dt, { x, z, c, s, age: 0, a: B.air ? 0 : smooth(1.5, 12, B.v), w: B.ud.wid * 0.42, d: rb.d + (L0 ? Math.hypot(L0.x - x, L0.z - z) : 0), v: B.v });
  }
  function drawRibbon(dt, head){
    let any = false; const day = 0.3 + 0.7 * (1 - game.darkness * 0.85), E = [-1, -0.62, 0, 0.62, 1], A = [0, 1, 0.62, 1, 0];
    for (const p of rb.P) p.age += dt;
    for (let i = 0; i < RN; i++){ const p = i === 0 && head ? head : rb.P[Math.min(rb.P.length - 1, head ? i - 1 : i)] || head; if (!p) return;
      const w = p.w * (1 + Math.min(5, p.age * (0.5 + p.v * 0.03))), a = p.a * Math.max(0, 1 - p.age / 7) * day * (i >= rb.P.length ? 0 : 1); if (a > 0.01) any = true;
      for (let j = 0; j < 5; j++){ const o = (i * 5 + j), X = p.x + p.c * E[j] * w, Z = p.z - p.s * E[j] * w; rb.pos[o * 3] = X; rb.pos[o * 3 + 1] = waterSurf(X, Z).h + 0.05; rb.pos[o * 3 + 2] = Z; rb.col[o * 4] = rb.col[o * 4 + 1] = rb.col[o * 4 + 2] = day; rb.col[o * 4 + 3] = a * A[j] * 0.8; rb.uv[o * 2] = E[j] * w * 0.3; rb.uv[o * 2 + 1] = p.d * 0.3; } }
    rb.m.visible = any; for (const k of ['position', 'color', 'uv']) rb.g.attributes[k].needsUpdate = true;
  }

  /* ---------- sound: the engine, water rushing past, a whoosh when you take off ---------- */
  let snd = null; SEA.whoosh = () => { if (!game.actx || game.muted) return; const t = game.actx.currentTime + 0.01, g = game.actx.createGain(); g.gain.value = 0.7; toBus(g, 0.1); const f = sfxNoise('bandpass', 500, 1, t, 0.5, 0.12, g, 0.08); f.frequency.exponentialRampToValueAtTime(1800, t + 0.4); setTimeout(() => g.disconnect(), 1500); };
  function engine(B){
    if (!game.actx) return; const A = game.actx, on = B && game.state === 'play' && !game.muted && game.inPlane === B;
    if (!snd){ if (!on) return; const o1 = A.createOscillator(), o2 = A.createOscillator(), lp = A.createBiquadFilter(), eg = A.createGain(), am = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(), n = A.createBufferSource(), nf = A.createBiquadFilter(), ng = A.createGain(), out = A.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.Q.value = 0.8; am.gain.value = 0.7; lfo.type = 'square'; lg.gain.value = 0.3; lfo.connect(lg); lg.connect(am.gain); o1.connect(lp); const h = A.createGain(); h.gain.value = 0.4; o2.connect(h); h.connect(lp); lp.connect(am); am.connect(eg); eg.connect(out);
      n.buffer = noiseBuffer(); n.loop = true; nf.type = 'bandpass'; nf.Q.value = 0.5; n.connect(nf); nf.connect(ng); ng.connect(out); out.gain.value = 0; toBus(out, 0.06); for (const x of [o1, o2, lfo, n]) x.start(); snd = { o1, o2, lp, eg, lfo, nf, ng, out }; }
    const t = A.currentTime, set = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k); set(snd.out.gain, on ? 1 : 0, 0.15); if (!on) return;
    const [f0, f1, cut, vol] = B.S.snd, r = clamp(B.thr * 0.75 + B.gas * 0.25 + (B.air ? 0.3 : 0), 0, 1.2), f = f0 + (f1 - f0) * r;
    set(snd.o1.frequency, f); set(snd.o2.frequency, f * 0.5); set(snd.lp.frequency, cut * (0.35 + r * 0.9)); set(snd.eg.gain, (0.035 + 0.06 * r) * vol); set(snd.lfo.frequency, B.kind === 'fish' ? 8 + r * 14 : f / 4);
    const w = B.air ? 0 : clamp(B.v / 26, 0, 1); set(snd.nf.frequency, 420 + w * 900); set(snd.ng.gain, 0.012 + w * 0.085);
  }

  /* ---------- camera ---------- */
  let cy = 0, ch = 0;
  function cam(dt){
    const B = SEA.cur, m = game.camMode;
    if (m === 3){ const e = B.ud.eye; B.mesh.updateMatrixWorld(); camera.position.set(e[0], e[1], e[2]).applyMatrix4(B.mesh.matrixWorld); camera.quaternion.copy(B.mesh.quaternion).multiply(Q.setFromAxisAngle(UP, Math.PI + game.lookYaw)); camera.rotateX(-0.08); camPos.copy(camera.position); ch = B.h; return; }
    const k = [1, 0.72, 1.8][m] || 1, D = B.S.cam[0] * k * (1 + clamp(B.v / 60, 0, 1) * 0.16), H = B.S.cam[1] * (m === 2 ? 2 : k);
    ch += wrapA(B.h + (B.air ? 0 : B.yawV * 0.12) - ch) * (1 - Math.exp(-(B.kind === 'yacht' ? 1.6 : 4) * dt)); const s = Math.sin(ch + game.lookYaw), c = Math.cos(ch + game.lookYaw);
    cy = lerp(cy, B.y, 1 - Math.exp(-4 * dt)); if (Math.abs(cy - B.y) > 30) cy = B.y;
    V.set(B.x - s * D, cy + H, B.z - c * D); const g = waterSurf(V.x, V.z).h + 0.9; if (V.y < g) V.y = g; if (onLand(V.x, V.z) && V.y < 2.2) V.y = 2.2;
    camPos.copy(V); camLook.set(B.x + Math.sin(B.h) * B.ud.len * 0.3, cy + (B.kind === 'yacht' ? 3.4 : 1.1), B.z + Math.cos(B.h) * B.ud.len * 0.3);
    camera.position.copy(V); const sh = (game.shake + clamp(B.v / 50, 0, 1) * 0.02) * game.camShakeK; camera.position.x += wobble(game.time * 23) * sh; camera.position.y += wobble(game.time * 19 + 7) * sh; game.shake = Math.max(0, game.shake - dt * 2.4);
    camera.lookAt(camLook); camera.rotateZ(B.r * 0.12);
  }

  /* ---------- getting in and out ---------- */
  const hud = $('seaHud');
  function keysHud(title, parts){ hud.innerHTML = '<b></b><div></div>'; hud.firstChild.textContent = title; parts.forEach(([k, w], i) => { const e = document.createElement('kbd'); e.textContent = k; hud.lastChild.append(...(i ? [' · '] : []), e, ' ' + w); }); hud.hidden = false; }
  SEA.keysHud = keysHud; const HAND = () => keyLabel(game.userKeys.hand || 'Space');
  function enter(B){
    if (game.inPlane || game.inSpace || game.inRocket || game.inSurface) return;
    if (game.mode !== 'free') startMode('free');
    if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); }
    if (SEA.boat && SEA.boat !== B) scrap(SEA.boat); SEA.boat = B; helm(B);
    banner(B.S.name.toUpperCase(), B.kind === 'jet' ? 'Space to jump · hold it in the air to flip!' : B.kind === 'fish' ? 'Stop where you see birds and press Space to cast the net' : B.kind === 'yacht' ? 'F to walk around on the deck' : 'Shift for turbo · F to dive in or step ashore', 'var(--cyan)'); game.bannerT = 4;
    ST.boatTrips = (ST.boatTrips || 0) + 1; gameEvent('boat', { kind: B.kind });
  }
  function helm(B){
    SEA.cur = B; game.inPlane = B; game.onFoot = false; B.vy = 0; B.wy = undefined; ch = B.h; cy = B.y; document.body.classList.add('boating'); rb.P.length = 0;
    keysHud(B.S.name.toUpperCase(), [['W / S', 'go / back'], ['A / D', 'steer'], ...(B.kind === 'jet' ? [['Shift', 'turbo'], [HAND(), 'jump, hold to flip']] : B.kind === 'speed' ? [['Shift', 'turbo']] : B.kind === 'fish' ? [[HAND(), 'cast the net']] : []), ['F', B.kind === 'yacht' ? 'walk on deck' : 'get out / dive'], ['C', 'camera'], ['R', 'unstick']]); blip(420, 0.1, 'triangle');
  }
  function leave(){ const B = SEA.cur; SEA.cur = null; if (game.inPlane === B) game.inPlane = null; game.nosOn = false; document.body.classList.remove('boating'); hud.hidden = true; if (B){ B.vf = B.vs = B.yawV = 0; B.steer = 0; B.spin = B.flip = 0; } if (SEA.race) raceEnd(null); freePed(); }
  function scrap(B){ if (!B) return; scene.remove(B.mesh); B.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (SEA.boat === B) SEA.boat = null; }
  function ashore(P){
    if (game.inPlane) game.inPlane = null; leave(); document.body.classList.remove('flying'); Object.assign(game.ped, { x: P.x, z: P.z, h: P.h || 0, y: 0, vy: 0, vx: 0, vz: 0, gy: 0 }); game.onFoot = true; game.ped.mesh.visible = true; collideWorld(game.ped, 0.6); game.ped.y = game.ped.gy || 0; freePed();
    game.camH = game.ped.h; camPos.set(P.x - Math.sin(game.ped.h) * 6, game.ped.y + 3, P.z - Math.cos(game.ped.h) * 6); blip(300, 0.08, 'triangle');
  }
  Object.assign(SEA, { enter, helm, leave, scrap, ashore, seatRider });
  function exit(){
    const B = SEA.cur; if (B.v > 5 || (B.air && B.y > (B.wy ?? 0) + 0.8)){ banner('', 'Slow down first', 'var(--peach)'); return; }
    const P = SEA.shoreNear(B.x, B.z, B.ud.len / 2 + 5); if (P){ ashore(P); return; }
    if (B.kind === 'yacht'){ deckStart(B); return; }
    SEA.dive(B);
  }
  let prT = 0; function prompt(B, dt){
    if ((prT -= dt) > 0) return; prT = 0.15; if (SEA.promptText){ setPrompt(SEA.promptText); return; } if (B.v > 5 || SEA.race){ setPrompt(''); return; }
    setPrompt(keyName('use') + ' · ' + (SEA.shoreNear(B.x, B.z, B.ud.len / 2 + 5) ? 'Step ashore' : B.kind === 'yacht' ? 'Walk on the deck' : 'Dive into the sea'));
  }

  /* ---------- the yacht's decks: walk about while it floats ---------- */
  const DK = { acKind: 'deck', mesh: null, x: 0, y: 0, z: 0, h: 0, v: 0, vf: 0, p: 0, r: 0, thr: 0, crash: 0, out: true, gear: '⚓', unit: 'KM/H', lx: 0, ly: 0, lz: 0, lh: 0, ph: 0, sp: 0 };
  function deckH(B, x, z, y){ let best = null; for (const [x0, x1, z0, z1, h0, h1] of B.ud.walk) if (x >= x0 && x <= x1 && z >= z0 && z <= z1){ const h = lerp(h0, h1, (z - z0) / (z1 - z0)); if (Math.abs(h - y) < 0.42 && (best === null || h > best)) best = h; }
    if (best === null) return null; for (const [x0, x1, z0, z1, h] of B.ud.solid) if (Math.abs(h - best) < 0.7 && x > x0 && x < x1 && z > z0 && z < z1) return null; return best; }
  function deckStart(B){ leave(); SEA.boat = B; const [x, y, z] = B.ud.helmAt; Object.assign(DK, { B, mesh: B.mesh, lx: x, ly: y, lz: z, lh: Math.PI, sp: 0 }); if (deckH(B, x, z, y) === null){ const s = B.ud.start; DK.lx = s[0]; DK.ly = s[1]; DK.lz = s[2]; } game.inPlane = DK; game.onFoot = false; document.body.classList.add('boating'); keysHud('ON DECK', [['W A S D', 'walk'], ['Shift', 'run'], ['F', 'drive (at the wheel) / dive (at the back)']]); game.ped.mesh.visible = true; }
  function deckStep(dt){
    const B = DK.B; floatStep(B, dt); pose(B, dt);
    const run = keys.nos ? 5 : 2.6, f = (keys.gas ? 1 : 0) - (keys.brake ? 1 : 0); DK.lh += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * 2.8 * dt; DK.sp = lerp(DK.sp, f * run * (f < 0 ? 0.5 : 1), Math.min(1, dt * 9));
    const dx = Math.sin(DK.lh) * DK.sp * dt, dz = Math.cos(DK.lh) * DK.sp * dt; let y = deckH(B, DK.lx + dx, DK.lz + dz, DK.ly);
    if (y !== null){ DK.lx += dx; DK.lz += dz; } else if ((y = deckH(B, DK.lx + dx, DK.lz, DK.ly)) !== null) DK.lx += dx; else if ((y = deckH(B, DK.lx, DK.lz + dz, DK.ly)) !== null) DK.lz += dz; else y = DK.ly; DK.ly = lerp(DK.ly, y, Math.min(1, dt * 14));
    DK.ph += Math.abs(DK.sp) * dt * 1.6 * Math.sign(DK.sp || 1); const m = game.ped.mesh; m.visible = true; animPerson(m, DK.ph, Math.min(1.3, Math.abs(DK.sp) / 3.6), false);
    B.mesh.updateMatrixWorld(); V.set(DK.lx, DK.ly + 0.02, DK.lz).applyMatrix4(B.mesh.matrixWorld); m.position.copy(V); m.quaternion.copy(B.mesh.quaternion).multiply(Q.setFromAxisAngle(UP, DK.lh)); DK.x = V.x; DK.y = V.y; DK.z = V.z; DK.h = B.h + DK.lh; DK.v = Math.abs(DK.sp);
    DK.at = Math.hypot(DK.lx - B.ud.helmAt[0], DK.lz - B.ud.helmAt[2]) < 1.5 && Math.abs(DK.ly - B.ud.helmAt[1]) < 1 ? 'helm' : DK.lz < -10.4 && DK.ly < 2.5 ? 'stern' : ''; const L2 = DK.ly < 2.5 && SEA.shoreNear(DK.x, DK.z, 8); DK.land = L2;
    setPrompt(DK.at === 'helm' ? keyName('use') + ' · Drive the yacht' : L2 ? keyName('use') + ' · Step ashore' : DK.at === 'stern' ? keyName('use') + ' · Dive in' : 'Wheel: top deck · dive: at the back'); return DK.v;
  }
  function deckExit(){ const B = DK.B; if (DK.at === 'helm'){ game.inPlane = null; freePed(); helm(B); } else if (DK.land){ game.inPlane = null; ashore(DK.land); } else if (DK.at === 'stern'){ game.inPlane = null; document.body.classList.remove('boating'); hud.hidden = true; freePed(); SEA.dive(B); } else banner('', 'Go to the wheel on the top deck, or to the back to dive in', 'var(--cyan)'); }
  function deckCam(dt){ const a = DK.h + game.lookYaw, d = 5.2; V.set(DK.x - Math.sin(a) * d, DK.y + 2.7, DK.z - Math.cos(a) * d); if (camPos.distanceTo(V) > 25) camPos.copy(V); else camPos.lerp(V, 1 - Math.exp(-7 * dt)); camera.position.copy(camPos); camLook.set(DK.x, DK.y + 1.45, DK.z); camera.lookAt(camLook); }

  /* ---------- hooking into the game ---------- */
  wrap('updatePlane', n => function(dt){ const P = game.inPlane; if (P && P.acKind === 'boat') return step(dt); if (P && P.acKind === 'deck') return deckStep(dt); return n.apply(this, arguments); });
  wrap('planeCam', n => function(dt){ const P = game.inPlane; if (P && P.acKind === 'boat') return cam(dt); if (P && P.acKind === 'deck') return deckCam(dt); return n.apply(this, arguments); });
  wrap('exitPlane', n => function(){ const P = game.inPlane; if (P && P.acKind === 'boat') return exit(); if (P && P.acKind === 'deck') return deckExit(); return n.apply(this, arguments); });
  wrap('resetCar', n => function(){ const P = game.inPlane; if (P && P.acKind === 'boat'){ const s = P.safe; if (s) put(P, s.x, s.z, s.h); return; } if (P && P.acKind === 'deck'){ const s = P.B.ud.start; P.lx = s[0]; P.ly = s[1]; P.lz = s[2]; return; } return n.apply(this, arguments); });
  // no jet engine noise from a boat or a diver
  wrap('updateEngineSound', n => function(){ const P = game.inPlane; if (!P || !['boat', 'deck', 'dive'].includes(P.acKind)) return n.apply(this, arguments); const f = game.onFoot; game.onFoot = true; try { return n.apply(this, arguments); } finally { game.onFoot = f; } });
  onHook('frame', (real, dt) => {
    const P = game.inPlane;
    if (SEA.cur && P !== SEA.cur) leave();   // a new game mode was started from the menu
    if (!P && (document.body.classList.contains('boating'))){ document.body.classList.remove('boating'); hud.hidden = true; }
    if (SEA.boat && !SEA.cur && !(P && P.acKind === 'deck') && dt > 0){ const B = SEA.boat, d = Math.hypot(B.x - camera.position.x, B.z - camera.position.z); B.mesh.visible = d < 1500; if (d < 400){ floatStep(B, dt); pose(B, dt); } }
    if (!SEA.cur && rb.m.visible) drawRibbon(dt, null);
    engine(SEA.cur);
  });

  /* ---------- docks: where boats are kept ---------- */
  const dockAt = (x, z, r) => SEA.docks.find(D => Math.hypot(D.x - x, D.z - z) < (r || 7));
  const footSpot = () => {
    if (!game.onFoot || game.mode !== 'free' || game.inPlane) return null; const p = game.ped, B = SEA.boat;
    for (const f of SEA.footSpots){ const s = f(p); if (s) return s; }
    if (B && Math.hypot(B.x - p.x, B.z - p.z) < B.ud.len / 2 + 5.5) return { label: 'Get in the ' + B.S.name.split(' ').slice(1).join(' '), go: () => enter(B) };
    const D = dockAt(p.x, p.z); return D ? { label: 'Boats and jet skis', go: () => shop(D) } : null;
  };
  wrap('updatePed', n => function(){ n.apply(this, arguments); const s = footSpot(); if (s) setPrompt('F · ' + s.label); });
  wrap('useAction', n => function(){ if (game.state === 'play' && game.onFoot && !game.inPlane){ const s = footSpot(); if (s){ s.go(); return; } } return n.apply(this, arguments); });
  MARK_FINDERS.push((speed, f) => { if (game.mode !== 'free' || speed > 6 || game.inPlane || game.onFoot) return null; const D = dockAt(f.x, f.z, 9); return D ? { label: 'Boats and jet skis', go: () => { game.player.vx = game.player.vz = 0; shop(D); } } : null; });

  /* ---------- the boat menu: rent, buy, race, ferry ---------- */
  let dock = null, pick = 'jet';
  const owns = k => KINDS[k].price === 0 || !!(sv().own || {})[k];
  function shop(D){
    if (game.mission){ banner('', 'Finish the mission first (or press X)', 'var(--pink)'); return; } if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    dock = D; game.state = 'result'; $('touch').hidden = true; for (const k in keys) keys[k] = false; $('seaDockName').textContent = D.name; render(); $('seaShop').hidden = false; setTimeout(() => $('seaGo').focus(), 30);
  }
  function render(){
    const l = $('seaList'); l.textContent = '';
    for (const k in KINDS){ const S = KINDS[k], b = document.createElement('button'); b.className = 'btn acDest' + (k === pick ? ' on' : ''); b.innerHTML = '<i></i><b></b><span></span>'; b.children[0].style.background = '#' + S.cols[(sv().col || {})[k] || 0].toString(16).padStart(6, '0'); b.children[1].textContent = S.name; b.children[2].textContent = owns(k) ? (S.price ? 'Yours' : 'Free to use') : 'Rent ' + fmtR(S.rent) + ' · buy ' + fmtR(S.price); b.onclick = () => { pick = k; render(); }; l.append(b); }
    const S = KINDS[pick], mine = owns(pick), can = n => game.infMoney || game.cash >= n; $('seaNote').textContent = S.sub + ' · ' + Math.round(S.top * 3.6) + ' km/h';
    $('seaGo').textContent = mine ? 'Go!' : 'Rent ' + fmtR(S.rent); $('seaGo').disabled = !mine && !can(S.rent); $('seaBuy').hidden = mine; $('seaBuy').textContent = 'Buy ' + fmtR(S.price); $('seaBuy').disabled = !can(S.price);
    const c = $('seaCols'); c.textContent = ''; if (S.cols.length > 1) S.cols.forEach((h, i) => { const b = document.createElement('button'); b.className = 'seaCol' + (((sv().col || {})[pick] || 0) === i ? ' on' : ''); b.style.background = '#' + h.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Colour ' + (i + 1)); b.onclick = () => { (sv().col || (sv().col = {}))[pick] = i; persist(); render(); }; c.append(b); });
    $('seaFerry').hidden = !dock.ferry; if (dock.ferry) $('seaFerry').textContent = 'Ferry to ' + dock.ferry.name + ' · ' + fmtR(20); $('seaRace').hidden = !dock.race;
  }
  const close = () => { $('seaShop').hidden = true; resume(); };
  function launch(kind){ if (SEA.cur) leave(); if (game.inPlane && ['deck', 'dive'].includes(game.inPlane.acKind)) game.inPlane = null; const D = dock, B = newBoat(kind), s = kind === 'yacht' && D.big ? D.big : D.spawn; put(B, s.x, s.z, s.h); if (!fits(B, B.x, B.z, B.h)){ for (let d = 4; d < 90; d += 4){ const X = s.x + Math.sin(s.h) * d, Z = s.z + Math.cos(s.h) * d; if (fits(B, X, Z, s.h, 1)){ put(B, X, Z, s.h); break; } } } enter(B); return B; }
  SEA.launch = (kind, D) => { dock = D || SEA.docks[0]; return launch(kind); };
  $('seaBack').onclick = close;
  $('seaGo').onclick = () => { if (!owns(pick)) addCash(-KINDS[pick].rent); close(); launch(pick); };
  $('seaBuy').onclick = () => { const S = KINDS[pick]; if (!game.infMoney && game.cash < S.price) return; addCash(-S.price); (sv().own || (sv().own = {}))[pick] = 1; persist(); banner('IT\'S YOURS!', S.name + ' · waiting at every dock', 'var(--gold)'); addXP(100, 'New boat'); render(); };
  $('seaFerry').onclick = () => { const F = dock.ferry, D = SEA.docks.find(d => d.name === F.name); if (!game.infMoney && game.cash < 20){ banner('', 'Not enough rupees', 'var(--pink)'); return; } addCash(-20); close(); if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); }
    const el = $('acFade'); el.style.transition = 'opacity .4s'; el.style.opacity = 1; setTimeout(() => { ashore({ x: D.x + (D.off ? D.off[0] : 3), z: D.z + (D.off ? D.off[1] : 0), h: D.fh || 0 }); banner(D.name.toUpperCase(), D.sub || '', 'var(--cyan)'); el.style.opacity = 0; }, 450); };

  /* ---------- races: gates of buoys, three rivals in the same kind of boat ---------- */
  const gateMats = [new THREE.MeshLambertMaterial({ color: 0xff3a3a, emissive: 0x551010 }), new THREE.MeshLambertMaterial({ color: 0x2ad860, emissive: 0x0c4a1c })], buoyG = new THREE.CylinderGeometry(0.35, 1.1, 3.2, 14).translate(0, 1.1, 0), arrowM = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR * 0.45), fog: false })); arrowM.visible = false; scene.add(arrowM);
  SEA.point = (B, x, z) => { arrowM.visible = true; arrowM.position.set(B.x, B.y + (B.kind === 'yacht' ? 11 : 4.4) + Math.sin(game.time * 4) * 0.15, B.z); arrowM.rotation.y = Math.atan2(x - B.x, z - B.z); arrowM.scale.setScalar(B.kind === 'yacht' ? 2.4 : 1); };
  SEA.unpoint = () => { arrowM.visible = false; };
  $('seaRace').onclick = () => { if (!owns(pick)){ if (!game.infMoney && game.cash < KINDS[pick].rent) return; addCash(-KINDS[pick].rent); } const C = dock.race; close(); const B = launch(pick); raceStart(B, C); };
  function raceStart(B, C){
    const pts = C.pts, a = Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), gates = pts.slice(1).map(([x, z], i) => { const p = pts[i], q = pts[Math.min(pts.length - 1, i + 2)], h = Math.atan2(q[0] - p[0], q[1] - p[1]), W = 11, g = [-1, 1].map((sd, k) => { const m = new THREE.Mesh(buoyG, gateMats[k]); m.position.set(x + Math.cos(h) * W * sd, 0, z - Math.sin(h) * W * sd); scene.add(m); return m; }); return { x, z, h, W, g }; });
    const riv = [0, 1, 2].map(i => { const R = newBoat(B.kind, B.S.cols[(i + 1) % B.S.cols.length]); const o = (i + 1) * (B.ud.wid + 3); put(R, pts[0][0] + Math.cos(a) * o * (i % 2 ? -0.6 : 0.8), pts[0][1] - Math.sin(a) * o * (i % 2 ? -0.6 : 0.8), a); R.cp = 0; R.k = 0.8 + i * 0.045; R.man = LG.makePerson([0xff5a5a, 0xffd23a, 0x7ef29a][i]); R.wob = i * 2; return R; });
    put(B, pts[0][0], pts[0][1], a); ch = a; SEA.race = { C, gates, riv, cp: 0, t: 0, count: 3.6, last: 4, fin: 0 }; $('seaInfo').hidden = false; banner('BOAT RACE', C.name + ' · between the red and green buoys', 'var(--gold)');
  }
  function raceStep(B, dt){
    const R = SEA.race; if (R.count > 0){ R.count -= dt; const n = Math.ceil(R.count - 0.6); if (n !== R.last && n >= 0){ R.last = n; banner(n ? String(n) : 'GO!', '', n ? 'var(--gold)' : 'var(--cyan)'); blip(n ? 520 : 1040, n ? 0.12 : 0.35, 'triangle'); } } else R.t += dt;
    const N = R.gates.length, pass = (o, prev) => { const G = R.gates[o.cp]; if (!G) return false; const dx = o.x - G.x, dz = o.z - G.z; return Math.hypot(dx, dz) < G.W + 3; };
    for (const O of R.riv){ const G = R.gates[Math.min(N - 1, O.cp)];
      if (R.count <= 0 && O.cp < N){ const off = Math.sin(O.wob) * 5, a = Math.atan2(G.x + Math.cos(G.h) * off - O.x, G.z - Math.sin(G.h) * off - O.z), d = wrapA(a - O.h); O.steer = clamp(d * 2.5, -1, 1); O.h += clamp(d, -1, 1) * dt * Math.min(1.6, O.S.turn * 1.4); const my = R.cp * 200 - Math.hypot(B.x - (R.gates[R.cp] || G).x, B.z - (R.gates[R.cp] || G).z), his = O.cp * 200 - Math.hypot(O.x - G.x, O.z - G.z), rub = clamp((my - his) / 500, -0.12, 0.16); O.vf += (O.S.top * (O.k + rub) * (1 - Math.min(0.4, Math.abs(d) * 0.35)) - O.vf) * Math.min(1, dt * O.S.acc / 14); if (pass(O)){ O.cp++; if (O.cp === N) O.place = ++R.fin; } } else O.vf *= Math.exp(-dt * 0.8);
      const nx = O.x + Math.sin(O.h) * O.vf * dt, nz = O.z + Math.cos(O.h) * O.vf * dt; if (!SEA.dry(nx, nz)){ O.x = nx; O.z = nz; } else O.h += dt * 2; O.v = O.vf; O.gas = 1; const W = heights(O); O.wy = W.avg; O.y = lerp(O.y, W.avg + 0.12 * smooth(5, 20, O.vf), Math.min(1, dt * 8)); O.p = lerp(O.p, W.p - O.S.trim * smooth(4, 20, O.vf), Math.min(1, dt * 6)); O.r = lerp(O.r, W.r - (O.steer || 0) * O.S.lean * 0.7, Math.min(1, dt * 5)); pose(O, dt); if (Math.hypot(O.x - B.x, O.z - B.z) < 220) wake(O, dt);
      const m = O.man; humPose(m, 'sit', game.time); m.userData.arms.forEach(q => { q.rotation.x = -1.1; }); O.mesh.updateMatrixWorld(); m.position.copy(V.set(O.ud.seat[0], O.ud.seat[1] - 0.93, O.ud.seat[2]).applyMatrix4(O.mesh.matrixWorld)); m.quaternion.copy(O.mesh.quaternion);
      const dx = B.x - O.x, dz = B.z - O.z, d = Math.hypot(dx, dz), m0 = (B.ud.len + B.ud.wid) * 0.32; if (d < m0 && d > 0.01){ B.x += dx / d * (m0 - d) * 0.5; B.z += dz / d * (m0 - d) * 0.5; O.x -= dx / d * (m0 - d) * 0.5; O.z -= dz / d * (m0 - d) * 0.5; } }
    for (const G of R.gates) for (const m of G.g){ m.position.y = waterSurf(m.position.x, m.position.z).h; m.visible = true; } R.gates.forEach((G, i) => { for (const m of G.g){ m.visible = i >= R.cp; m.scale.setScalar(i === R.cp ? 1.35 : 1); } });
    if (R.count <= 0 && pass({ x: B.x, z: B.z, cp: R.cp })){ R.cp++; blip(1000, 0.1, 'triangle'); if (R.cp >= N){ raceEnd(++R.fin); return; } }
    const G = R.gates[R.cp]; SEA.point(B, G.x, G.z); const ahead = R.riv.filter(O => O.cp > R.cp || (O.cp === R.cp && Math.hypot(O.x - G.x, O.z - G.z) < Math.hypot(B.x - G.x, B.z - G.z))).length;
    info(`${['1st', '2nd', '3rd', '4th'][ahead]} of 4 · gate ${R.cp + 1}/${N} · ${R.t.toFixed(1)} s`);
  }
  const info = t => { const e = $('seaInfo'); if (e.textContent !== t) e.textContent = t; e.hidden = !t; }; SEA.info = info;
  function raceEnd(place){
    const R = SEA.race; if (!R) return; SEA.race = null; SEA.unpoint(); info(''); for (const G of R.gates) for (const m of G.g) scene.remove(m); for (const O of R.riv){ freeObj(O.man); scene.remove(O.mesh); O.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    if (!place) return; const pay = [0, 4000, 2000, 1000, 300][place], best = sv().best || (sv().best = {}), nb = place === 1 && (!best[R.C.name] || R.t < best[R.C.name]); if (nb) best[R.C.name] = Math.round(R.t * 10) / 10; addCash(pay); addXP(place === 1 ? 150 : 50, 'Boat race'); if (place === 1) ST.boatWins = (ST.boatWins || 0) + 1; persist();
    banner(place === 1 ? 'YOU WIN!' : ['', '', '2ND PLACE', '3RD PLACE', '4TH PLACE'][place], `${R.t.toFixed(1)} s · +${fmtR(pay)}${nb ? ' · new best time!' : ''}`, place === 1 ? 'var(--gold)' : 'var(--cyan)'); game.bannerT = 4; gameEvent('boatRace', { place });
  }
  SEA.raceStart = raceStart;

  /* ---------- floating stunt ramps near the island ---------- */
  function ramp(x, z, h){ const g = new THREE.Group(), pts = [[-2.6, 0.02, -4], [2.6, 0.02, -4], [2.6, 1.9, 4], [-2.6, 1.9, 4]], geo = new THREE.BufferGeometry(), P = [], I = [0, 2, 1, 0, 3, 2, 3, 6, 2, 3, 7, 6, 1, 2, 6, 1, 6, 5, 0, 7, 3, 0, 4, 7]; for (const p of pts) P.push(...p); for (const p of pts) P.push(p[0], -0.5, p[2]); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); const G2 = geo.toNonIndexed(); G2.computeVertexNormals(); const n = G2.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++){ const w = i < 6; c.set(w ? [1, 0.45, 0.1] : [0.95, 0.95, 0.95], i * 3); } G2.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.add(new THREE.Mesh(G2, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); for (let k = 0; k < 4; k++){ const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.03, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); b.position.set(0, 0.36 + k * 0.45, -2.7 + k * 1.9); b.rotation.x = -0.23; g.add(b); } g.position.set(x, -0.2, z); g.rotation.y = h; g.traverse(o => { o.userData.dynamic = true; }); scene.add(g); SEA.ramps.push({ x, z, h, s: Math.sin(h), c: Math.cos(h), w: 2.9, l: 3.8, g }); }
  SEA.addRamp = ramp;
  onHook('frame', () => { for (const R of SEA.ramps){ const d = Math.abs(R.x - camera.position.x) + Math.abs(R.z - camera.position.z); if (d < 700){ const W = waterSurf(R.x, R.z); R.g.position.y = W.h; } } });
}
