// @ts-nocheck — converted from src/legacy/200-frame-player-blaster-online-police.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, api, clamp, define, fmtR, game, keys, lerp, store, wrapA } from '@core';
import * as RR_CORE from '@core';

/** boots exactly where src/legacy/200-frame-player-blaster-online-police.js used to run (src/modules/index.ts) */
export const slot = '200-frame-player-blaster-online-police';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    updatePlayerCar: any;
    updatePed: any;
    readonly zapCD: any;
    fireBlaster: any;
    updateBlaster: any;
    readonly netRemotes: any;
    netStatus: any;
    netSend: any;
    netUpdatePeer: any;
    netDrop: any;
    updateNet: any;
    lineClear: any;
    copTarget: any;
    updateHeat: any;
  }
}

export function init(): void {
  const { hasGround, makeLabel, inBuilding, nearestRoad, HDR, scene, hillRoad, inHillBox, roadNear, raisedAt,
    groundAt, ramps, loops, rings, RIMS, GLOWS, makeCar, updateNitroFx, newCar, freeObj, CARS, SEDAN, TRAFFIC_SPECS,
    cleanLook, makePerson, animPerson, massKg, SURF, surfaceAt, puddleAt, stepCar, collideWorld, syncMesh, COLORS,
    statsFor, nosCap, acctUI, cloudSave, acctInit, parked, seenByCam, focus, peds, policePool, spawnPolice,
    removePolice, heli, spikes, roadblocks, spawnSpike, spawnRoadblock, rebuildStatics, chase, wrecks, chasePay,
    copTactic, relToPlayer, hurtCop, updateWrecks, cine, storyHit, ES, landThud, blip, banner, addCash, setHeat,
    dispatchMsg, setPrompt, findEnterable, admin, slotsCloud } = LG;
  define({ updatePlayerCar: updatePlayerCarBase, updatePed: updatePedBase, fireBlaster: fireBlasterBase });   // wrappable: wrap('updatePlayerCar', next => …)
  provide({ updatePlayerCar, updatePed, get zapCD(){ return zapCD; }, fireBlaster, updateBlaster,
    get netRemotes(){ return netRemotes; }, netStatus, netSend, netUpdatePeer, netDrop, updateNet, lineClear,
    copTarget, updateHeat });
  /* ================= per-frame: player car ================= */
  function updatePlayerCar(...a){ return api.updatePlayerCar.apply(this, a); }   // wrappable: wrap('updatePlayerCar', next => …)
  function updatePlayerCarBase(dt){
    if (LG.rewindCar(dt)) return Math.hypot(game.player.vx, game.player.vz);   // holding B: play your car backwards (group D)
    const frozen = (game.mode === 'race' && game.race.state === 'countdown') || cine.active;
    if (frozen){ game.player.vx = game.player.vz = 0; }
    const P = statsFor(game.player), grip0 = P.grip;
    // real tyres: grip comes from the ground (sand, grass, snow, ice) and drops on a wet road; the rally car's tyres cope better
    const surf = game.player.onWater ? SURF.water : surfaceAt(game.player.x, game.player.z); game.player.surf = surf;
    const wetK = surf === SURF.road ? 1 - game.rainI * (game.player.spec.rain ? 0.12 : 0.3) - puddleAt(game.player.x, game.player.z) * game.rainI * Math.min(1, Math.hypot(game.player.vx, game.player.vz) / 40) * 0.35 : 1 - game.rainI * 0.1;
    Object.assign(P, { real: true, arcade: game.driveArcade, gk: (1.12 + (grip0 - 8) * 0.085 + (game.player.spec.rain && surf !== SURF.road ? 0.18 : 0) + (game.player.spec.monster && surf !== SURF.road ? 0.25 : 0)) * (1 + (P.susp || 0) * (surf === SURF.road ? 0.06 : -0.12)),
      df: (game.player.spec.size[1] <= 0.55 ? 0.00011 : 0.00003) * (P.dfK || 1), wb: Math.max(1.4, game.player.spec.size[2] * 0.6), roll: surf.roll * (game.player.spec.monster || game.player.spec.rain ? 0.4 : 1) * (P.rollK || 1), mu: surf.mu * wetK });
    game.player.susK = 1 - (P.susp || 0) * 0.5;   // tuned springs: soft ones lean more
    P.mu *= 1 - LG.floodAt(game.player.x, game.player.z) * Math.min(1, Math.hypot(game.player.vx, game.player.vz) / 30) * 0.4;   // flood water: the tyres skim (aquaplaning)
    if (game.player.burst > 0){ game.player.burst -= dt; P.max *= 0.5; P.grip *= 0.55; }
    // spun out by a police car (PIT): the back steps out and the car rotates for a moment
    if (game.player.pit > 0){ game.player.pit -= dt; P.grip *= 0.3; game.player.h += game.player.pitR * Math.min(1, game.player.pit / 0.35) * dt; }
    const cap = nosCap();
    game.nosOn = !!keys.nos && game.nos > 0 && !frozen && !game.onFoot;
    if (game.nosOn){ P.accel *= 1.9; P.max *= 1.32; game.nos = Math.max(0, game.nos - dt); } else game.nos = Math.min(cap, game.nos + dt * (keys.hand && Math.hypot(game.player.vx, game.player.vz) > 15 ? 0.35 : 0.12));
    if (admin.infNitro) game.nos = cap;
    P.max *= admin.speed; P.accel *= admin.speed;
    if (typeof LG.mfxCarMods === 'function') LG.mfxCarMods(P, dt);   // damage, empty tank, standing at the mechanic (group M)
    const inp = frozen ? { gas: 0, brake: 0, steer: 0, hand: 0 } : { gas: keys.gas || game.nosOn, brake: keys.brake, hand: keys.hand, steer: game.padSteer || (keys.left ? 1 : 0) - (keys.right ? 1 : 0) };
    // keys are on/off, so the wheel turns in over a moment (and comes back to centre a bit quicker), like a real steering wheel
    const sIn = inp.steer, back = sIn === 0 || Math.sign(sIn) !== Math.sign(game.player.steerVis);
    game.player.steerVis += (sIn - game.player.steerVis) * (1 - Math.exp(-(back ? 11 : 6.5) * dt));
    inp.steer = game.player.steerVis; game.player.yawK = 16;
    if (game.mode === 'race') LG.raceAidsCar(P, inp, dt);   // tyre wear, pit stop, stability + auto-brake helpers (group D)
    if (typeof LG.qDriveMods === 'function') LG.qDriveMods(P, inp, dt);   // drifts you can hold (group Q)
    let speed = 0, pitch = 0;
    if (game.loopRun){
      if (game.loopRun.run) return game.loopRun.run(dt);   // stunt park lock-ons: loops, corkscrew, half-pipe, wall ride (group S)
      game.loopRun.t += dt; const L = game.loopRun.L, th = Math.min(1, game.loopRun.t / game.loopRun.dur) * Math.PI * 2; const [x, y, z] = L.pos(th);
      game.player.x = x; game.player.y = y; game.player.z = z; game.player.h = Math.PI; pitch = -th; speed = game.loopRun.speed;
      if (game.loopRun.t >= game.loopRun.dur){ game.player.y = 0; game.player.vx = 0; game.player.vz = -game.loopRun.speed; game.loopRun = null; RR_CORE.L.addStyle('LOOP THE LOOP', 1000); blip(1100, .3, 'triangle'); }
      syncMesh(game.player, pitch);
      return speed;
    }
    const wasAir = game.player.y - (game.player.gy || 0) > 0.02 && !game.player.onRamp, wasWater = game.player.onWater;
    if (game.player.onWater){ P.max *= 0.85; P.turn *= 0.85; LG.wtBoat(P); }   // water helper: plain cars float slowly
    P.mu *= P.grip / grip0; if (ES.shiftT > 0.1 && !(game.player.shiftCut > 0)) game.player.shiftCut = 0.12;
    // small physics steps at high speed, so a fast car can never jump through a wall in one frame
    const nSub = clamp(Math.ceil(Math.hypot(game.player.vx, game.player.vz) * dt / 0.7), 1, 8);
    let vF = 0, vR = 0, hit = 0, nx = 0, nz = 0;
    for (let k = 0; k < nSub; k++){
      ({ vF, vR } = stepCar(game.player, inp, dt / nSub, P));
      const preX = game.player.x, preZ = game.player.z, pvx = game.player.vx, pvz = game.player.vz;
      const h = collideWorld(game.player);
      if (h > hit){
        // the push-out direction tells us which side of the car touched the wall
        hit = h; nx = game.player.x - preX; nz = game.player.z - preZ;
        if (Math.hypot(nx, nz) < 1e-4){ nx = -pvx; nz = -pvz; }
      }
    }
    speed = Math.abs(vF);
    // slopes: gravity slows you uphill and pulls you downhill, and the car tilts with the road
    let slopeP = 0, slopeR = 0;
    if ((hasGround(game.player.x, game.player.z) || raisedAt(game.player.x, game.player.z)) && game.player.y - (game.player.gy || 0) < 0.3){
      const fx = Math.sin(game.player.h), fz = Math.cos(game.player.h), y = game.player.y;
      const gF = groundAt(game.player.x + fx * 1.6, game.player.z + fz * 1.6, y), gB = groundAt(game.player.x - fx * 1.6, game.player.z - fz * 1.6, y);
      const gL = groundAt(game.player.x + fz * 0.9, game.player.z - fx * 0.9, y), gR = groundAt(game.player.x - fz * 0.9, game.player.z + fx * 0.9, y);
      const grade = clamp((gF - gB) / 3.2, -0.6, 0.6); slopeP = -Math.atan(grade); slopeR = Math.atan(clamp((gL - gR) / 1.8, -0.5, 0.5));
      game.player.vx -= fx * 9.8 * grade * dt * 0.8; game.player.vz -= fz * 9.8 * grade * dt * 0.8;
    }
    game.player.slopeP = lerp(game.player.slopeP || 0, slopeP, Math.min(1, dt * 12)); game.player.roll = lerp(game.player.roll || 0, slopeR, Math.min(1, dt * 12));
    const dmgK = game.player.spec.monster ? 0.4 : 1;
    if (hit > 0.2){
      const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      // scraping along a wall turns the nose to follow it instead of grinding to a stop
      if (vF > 4 && hit < 11){ const along = Math.atan2(game.player.vx, game.player.vz); if (Math.abs(wrapA(along - game.player.h)) < 1.2) game.player.h += wrapA(along - game.player.h) * Math.min(1, dt * 6); }
      const cx = game.player.x - nx * 1.1, cz = game.player.z - nz * 1.1;
      if (hit > 11){ game.shake = Math.min(1, hit / 30); blip(90, .2, 'sawtooth'); LG.emitSparks(cx, 0.8, cz, 10); LG.damageCar(game.player, (hit - 9) / 55 * dmgK, -nx, -nz); }
      else if (speed > 9){ game.scrapeT -= dt; if (game.scrapeT <= 0){ game.scrapeT = 0.03; LG.emitSparks(cx, 0.45, cz, 2); } if (Math.random() < dt * 8) blip(300 + Math.random() * 200, .05, 'sawtooth'); }
    }
    if (hit > 16) LG.comboBreak();
    if (game.player.onWater !== wasWater){ for (let k = 0; k < 14; k++) LG.emitSpray(1); blip(game.player.onWater ? 140 : 260, .25, 'triangle'); if (game.player.onWater) banner('SPLASH!', 'You are sailing. Drive to any island', 'var(--cyan)'); }
    if (game.player.onWater && speed > 4) LG.emitSpray(dt * speed * 0.6);
    if (game.player.dmg > 0.6) P.max *= 1 - (game.player.dmg - 0.6) * 0.6;
    // ramps
    for (const r of ramps){
      r.cd -= dt;
      if (r.kind === 'kick'){
        const along = r.ax === 'z' ? game.player.z - r.z : game.player.x - r.x, across = r.ax === 'z' ? game.player.x - r.x : game.player.z - r.z;
        if (r.cd <= 0 && game.player.y < 0.1 && Math.abs(along) < 3 && Math.abs(across) < 4 && speed > 12){ game.player.vy = clamp(speed * 0.3, 7, 17) * 0.62; game.player.y = 0.05; r.cd = 1.5; blip(220, .25, 'triangle'); }
      } else {
        const a = (game.player.z - r.z) * r.dir, u = (a + r.len / 2) / r.len, across = Math.abs(game.player.x - r.x), vAlong = game.player.vz * r.dir;
        if (game.player.onRamp === r){
          if (across > r.w / 2 + 0.5 || u < 0){ game.player.onRamp = null; }
          else if (u >= 1){ game.player.onRamp = null; game.player.y = r.h; game.player.vy = clamp(r.strength * clamp(speed / 40, 0.6, 1.25), 6, 30) * 0.62; blip(200, .3, 'triangle'); }
          else { game.player.y = u * r.h; game.player.vy = 0; }
        } else if (across < r.w / 2 && u > 0 && u < 0.35 && vAlong > 3 && game.player.y <= u * r.h + 0.6){ game.player.onRamp = r; }
      }
    }
    // loops
    for (const L of loops){
      if (Math.abs(game.player.x - L.lx) < 4 && Math.abs(game.player.z - L.lz) < 2.5 && game.player.y < 0.5 && Math.abs(wrapA(game.player.h - Math.PI)) < 0.7 && game.player.vz < 0){
        if (speed > 22){ game.loopRun = { L, t: 0, speed, dur: clamp(Math.PI * 2 * L.R / speed * 1.15, 0.9, 2.2) }; }
        else if (!L.warned){ L.warned = 2; banner('', 'Need more speed for the loop!'); }
      }
      if (L.warned) L.warned = Math.max(0, L.warned - dt);
    }
    // rings
    for (const g of rings){ g.cd -= dt; g.mesh.rotation.z += dt; if (g.cd <= 0 && Math.hypot(game.player.x - g.x, game.player.y + 1 - g.y, game.player.z - g.z) < 4.2){ g.cd = 3; LG.addStyle('AIR RING', 500); blip(1500, .15, 'triangle'); } }
    const air = game.player.y - (game.player.gy || 0) > 0.02 && !game.player.onRamp;
    if (air){ game.airT += dt; if (game.mission && game.mission.type === 'stunt') game.mission.count += dt; }
    else if (wasAir){
      if (game.mode === 'free') LG.statJump(game.airT);
      if (game.airT > 0.6 && game.mode === 'free'){ LG.addStyle(`BIG AIR ${game.airT.toFixed(1)}s`, Math.round(game.airT * 300)); game.nos = Math.min(nosCap(), game.nos + 0.5); }
      if (game.airT > 0.4) game.shake = 0.4;
      if (game.airT > 0.3) landThud(game.airT * 0.8);
      game.airT = 0;
    }
    if (game.player.onRamp){ pitch = -Math.atan2(game.player.onRamp.h, game.player.onRamp.len); }
    else if (air) pitch = clamp(-game.player.vy * 0.025, -0.4, 0.4) + game.player.slopeP;
    else pitch = game.player.slopeP;
    // collisions with cars
    game.heatCD -= dt;
    const mass = game.player.spec.mass || 1;
    const bump = (o, kind) => {
      const dx = game.player.x - o.x, dz = game.player.z - o.z, d2 = dx * dx + dz * dz;
      if (d2 > 3.7 * 3.7 || Math.abs(game.player.y - (o.y || 0)) > 1.6) return;
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d, ov = 3.7 - d;
      game.player.x += nx * ov * .6; game.player.z += nz * ov * .6; o.x -= nx * ov * .4; o.z -= nz * ov * .4;
      const rel = (game.player.vx - o.vx) * nx + (game.player.vz - o.vz) * nz;
      if (game.player.spec.monster && kind === 'traffic' && !o.crushed && Math.hypot(game.player.vx, game.player.vz) > 6){
        o.crushed = true; o.mesh.scale.y = 0.32; o.hit = 4; o.vx *= 0.1; o.vz *= 0.1; o.spin = 0; game.player.vy = 3.1; game.player.y = 0.05; game.shake = 0.5;
        LG.emitSparks(o.x, 0.6, o.z, 12); LG.emitShards(o.x, 1, o.z, 18, 0, 0); blip(80, .3, 'sawtooth'); blip(1900, .08, 'square');
        if (game.mode === 'free') LG.addStyle('CRUSHED!', 400);
        if (game.mission && game.mission.type === 'smash') game.mission.count++;
        else if (game.mode === 'free' && game.heatCD <= 0){ game.heatCD = 2; LG.slCrime('a crushed car', 1, o.x, o.z); }
        return;
      }
      if (rel >= 0) return;
      // momentum: the lighter car takes most of the change in speed (a little bounce, the rest crumples)
      const m1 = massKg(game.player), m2 = o.parkedHeavy ? 6000 : massKg(o), J = -(1.25) * rel / (1 / m1 + 1 / m2);
      game.player.vx += J * nx / m1; game.player.vz += J * nz / m1;
      if (kind === 'traffic'){ const fresh = !o.hit; o.vx -= J * nx / m2; o.vz -= J * nz / m2; if (m2 < 500 && -rel > 9){ o.vy = Math.min(6, -rel * 0.18); o.y = (o.y || 0) + 0.05; } o.hit = 3; o.spin = (Math.random() - .5) * 7; if (fresh && -rel > 5 && game.mode === 'free') LG.addStyle('TAKEDOWN', 150);
        if (fresh && -rel > 5 && game.mission && game.mission.type === 'smash'){ game.mission.count++; blip(500 + game.mission.count * 60, .1); } }
      else { o.vx -= J * nx / m2 * 0.85; o.vz -= J * nz / m2 * 0.85; if (kind === 'story') storyHit(o, -rel); }
      if (kind === 'police'){
        // ram a police car hard enough and it's wrecked
        if (-rel > 7) hurtCop(o, (-rel - 5) / 13 * mass, nx, nz, true);
        // a police car tapping your back corner spins you out
        const r = relToPlayer(o), sp = Math.hypot(game.player.vx, game.player.vz);
        if (o.wreckT === undefined && o.role !== 'box' && game.heat >= 2 && game.pitCD <= 0 && sp > 10 && r.lf < -0.8 && r.lf > -4.4 && Math.abs(r.lr) > 0.8 && !admin.god){
          game.pitCD = 7; game.player.pit = 0.8; game.player.pitR = Math.sign(r.lr) * 2.8; game.shake = Math.max(game.shake, 0.5); blip(150, .25, 'sawtooth');
          banner('', 'SPUN OUT BY POLICE! Steer to recover', 'var(--pink)');
        }
      }
      if (-rel > 8){ game.shake = Math.min(1, -rel / 25); blip(120, .18, 'sawtooth'); LG.damageCar(game.player, (-rel - 7) / 70 * dmgK, -nx, -nz); }
      if (game.mode === 'free' && (kind === 'traffic' || kind === 'police') && -(game.player.vx * nx + game.player.vz * nz) > 6 && (keys.gas || game.nosOn) && game.heatCD <= 0 && !(game.mission && game.mission.type === 'smash')){ game.heatCD = 2; if (kind === 'police' || o.patrol) LG.slRaise(1, game.player.x, game.player.z); else LG.slCrime('a car crash', 1, o.x, o.z); }
    };
    for (const t of game.traffic) bump(t, 'traffic');
    for (const p of game.police) bump(p, 'police');
    for (const w of wrecks) bump(w, 'parked');
    for (const p of parked) bump(p, 'parked');
    for (const r of game.rivals) bump(r, 'rival');
    if (game.mission && game.mission.cars) for (const c of game.mission.cars) bump(c, 'story');
    for (const c of LG.AL_SOLID) bump(c, 'al');   // group AL: cars of a street surprise
    // spikes
    for (const s of spikes){ const dx = game.player.x - s.x, dz = game.player.z - s.z, along = dx * Math.sin(s.h) + dz * Math.cos(s.h), across = dx * Math.cos(s.h) - dz * Math.sin(s.h);
      if (Math.abs(along) < 1.2 && Math.abs(across) < (s.half || 8.5) && game.player.y < (s.y || 0) + 0.5 && !(game.player.burst > 0) && !admin.god){ game.player.burst = 8; banner('TYRES BURST!', 'Slow for 8 seconds', 'var(--pink)'); blip(160, .5, 'sawtooth'); game.shake = .6; } }
    game.player.slip = vR; LG.funCar(dt, speed, vR); LG.engineSmoke(dt, game.player);
    // flames + neon underglow
    const ud = game.player.mesh.userData;
    updateNitroFx(ud, game.nosOn, dt);
    if (ud.under) ud.under.material.opacity = ud.glow && !game.player.onWater ? 0.12 + game.darkness * 0.78 : 0;
    const wheelie = game.player.spec.bike && game.nosOn && !air && !game.player.onRamp && speed > 8;
    if (wheelie) pitch = -0.3;
    syncMesh(game.player, pitch);
    if (wheelie) game.player.mesh.position.y += 0.3;
    return speed;
  }

  /* ================= per-frame: on foot ================= */
  function updatePed(...a){ return api.updatePed.apply(this, a); }   // wrappable: wrap('updatePed', next => …)
  function updatePedBase(dt){
    const run = keys.nos ? 8 : 4.6, fwd = (keys.gas ? 1 : 0) - (keys.brake ? 1 : 0);
    game.ped.h += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * 3 * dt;
    const tx = Math.sin(game.ped.h) * fwd * run * (fwd < 0 ? 0.5 : 1), tz = Math.cos(game.ped.h) * fwd * run * (fwd < 0 ? 0.5 : 1);
    const pg = game.ped.gy || 0, k = game.ped.y > pg + 0.02 ? 0.02 : Math.min(1, dt * 10);
    game.ped.vx += (tx - game.ped.vx) * k; game.ped.vz += (tz - game.ped.vz) * k;
    game.ped.x += game.ped.vx * dt; game.ped.z += game.ped.vz * dt;
    if (keys.hand && game.ped.y <= pg + 0.01){ game.ped.vy = 4.2; game.ped.y = pg + 0.01; }
    collideWorld(game.ped, 0.6);
    const g = game.ped.gy || 0;
    if (game.ped.y < g || (game.ped.vy <= 0 && game.ped.y - g < 0.4)){ game.ped.y = g; game.ped.vy = Math.max(0, game.ped.vy); }
    if (game.ped.y > g || game.ped.vy > 0){ game.ped.vy -= game.GRAV * dt; game.ped.y += game.ped.vy * dt; if (game.ped.y <= g){ game.ped.y = g; game.ped.vy = 0; } }
    const sp = Math.hypot(game.ped.vx, game.ped.vz); game.ped.phase += sp * dt * 1.6;
    animPerson(game.ped.mesh, game.ped.phase, Math.min(1, sp / 5), false);
    game.ped.mesh.position.set(game.ped.x, game.ped.y, game.ped.z); game.ped.mesh.rotation.y = game.ped.h; game.ped.mesh.userData.blob.position.y = 0.04 + (game.ped.gy || 0) - game.ped.y;
    const near = findEnterable();
    setPrompt(near ? (near[1] === 'rocket' ? 'F · Board the rocket' : near[1] === 'plane' ? 'F · Fly the Storm Hawk X-9' : near[1] === 'parked' ? 'F · Get in' : near[1] === 'police' ? 'F · Steal police car (+2 stars)' : 'F · Steal this car') : 'Walk up to any car');
  }

  /* ================= neon blaster ================= */
  // a cartoon zapper: bolts knock people over (they get up dizzy somewhere else), spin cars out and rile up the police
  const bolts = [], boltGeo = new THREE.BoxGeometry(0.16, 0.16, 2.4);
  let zapCD = 0, zapStun = 0, zapHeatCD = 0;
  const BLASTER_MODES = ['free', 'park'];
  const canBlast = () => game.state === 'play' && game.player && BLASTER_MODES.includes(game.mode) && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && !game.loopRun && zapStun <= 0;
  function spawnBolt(o, d, col, mine){
    let b = bolts.find(q => !q.on);
    if (!b){ b = { m: new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })), on: false }; scene.add(b.m); bolts.push(b); }
    b.on = true; b.life = 0.7; b.mine = mine; b.p = o.clone(); b.d = d.clone().normalize();
    b.m.material.color.set(col).multiplyScalar(HDR * 1.4); b.m.visible = true; b.m.position.copy(o); b.m.lookAt(o.clone().add(b.d));
  }
  // targets the blaster can hit: people on the pavement, traffic, police and other online players
  function blastTargets(){
    const T = [];
    for (const p of peds) if (p.on && p.m.visible && !(p.ko > 0)) T.push({ kind: 'ped', o: p, x: p.x, y: p.y + 1, z: p.z, r: 0.9 });
    for (const c of game.traffic) if (c.mesh.visible) T.push({ kind: 'traffic', o: c, x: c.x, y: c.y + 0.9, z: c.z, r: 2.1 });
    for (const c of game.police) T.push({ kind: 'police', o: c, x: c.x, y: c.y + 0.9, z: c.z, r: 2.1 });
    for (const R of netRemotes.values()) if (R.shown) T.push({ kind: 'player', o: R, x: R.x, y: R.y + (R.foot ? 1 : 0.9), z: R.z, r: R.foot ? 1 : 2.1 });
    return T;
  }
  function fireBlaster(...a){ return api.fireBlaster.apply(this, a); }   // wrappable: wrap('fireBlaster', next => …)
  function fireBlasterBase(){
    if (!canBlast() || zapCD > 0) return;
    zapCD = 0.22;
    const f = focus(), car = !game.onFoot, fx = Math.sin(f.h), fz = Math.cos(f.h);
    const o = new THREE.Vector3(f.x + fx * (car ? 2.6 : 0.7), (f.y || 0) + (car ? 1.0 : 1.3), f.z + fz * (car ? 2.6 : 0.7));
    // gentle auto-aim toward whatever is closest to straight ahead (good for phones)
    let d = new THREE.Vector3(fx, 0, fz), best = 0.32;
    for (const t of blastTargets()){
      const dx = t.x - o.x, dz = t.z - o.z, L = Math.hypot(dx, dz); if (L > 75 || L < 1) continue;
      const ang = Math.acos(clamp((dx * fx + dz * fz) / L, -1, 1)); if (ang < best){ best = ang; d.set(dx, t.y - o.y, dz); }
    }
    d.normalize(); spawnBolt(o, d, 0x5ef2ff, true); blip(1500, .07, 'square'); setTimeout(() => blip(900, .06, 'square'), 30);
    netShot = { n: (netShot ? netShot.n : 0) + 1, o: [o.x, o.y, o.z].map(v => Math.round(v * 10) / 10), d: [d.x, d.y, d.z].map(v => Math.round(v * 100) / 100) };
    netSend(true);
  }
  function zapTarget(t){
    const free = game.mode === 'free';
    if (t.kind === 'ped'){ const p = t.o; p.ko = 2.2; p.dodge = 0; p.vy = 0; p.y = 0; blip(320, .12, 'triangle'); }
    else if (t.kind === 'player'){ netHit(t.o); }
    else { const c = t.o; c.vx *= 0.15; c.vz *= 0.15; c.spin = (c.spin || 0) + 4; c.hit = 0.6; blip(180, .15, 'sawtooth'); }
    if (free && t.kind !== 'player' && zapHeatCD <= 0 && !(game.mission && game.mission.type === 'smash')){ zapHeatCD = 3; if (t.kind === 'police'){ setHeat(game.heat + 1); if (game.heat === 1) banner('', 'The police saw that!', 'var(--pink)'); } else LG.slCrime('a blaster zap', 1, t.x, t.z, t.kind === 'ped' ? t.o : null); }
  }
  function updateBlaster(dt){
    zapCD -= dt; zapHeatCD -= dt;
    const T = bolts.some(b => b.on && b.mine) ? blastTargets() : null;
    for (const b of bolts){
      if (!b.on) continue;
      b.life -= dt;
      let hit = null;
      for (let k = 0; k < 4 && !hit; k++){
        b.p.addScaledVector(b.d, 150 * dt / 4);
        if (b.mine) for (const t of T){ if (Math.hypot(t.x - b.p.x, t.y - b.p.y, t.z - b.p.z) < t.r){ hit = t; break; } }
        if (b.p.y < 0) b.life = 0;
      }
      b.m.position.copy(b.p);
      if (hit){ zapTarget(hit); b.life = 0; }
      if (b.life <= 0){ b.on = false; b.m.visible = false; }
    }
    // getting zapped: the car spins out, or you fall over for a moment on foot
    if (zapStun > 0){
      zapStun -= dt;
      if (game.onFoot){ game.ped.mesh.rotation.x = zapStun > 0 ? -1.4 : 0; game.ped.vx = game.ped.vz = 0; }
      else if (game.player && !game.inPlane && !game.inSpace && !game.inRocket){ game.player.h += dt * 9 * Math.min(1, zapStun); game.player.vx *= Math.exp(-3 * dt); game.player.vz *= Math.exp(-3 * dt); }
    }
  }
  addEventListener('keydown', e => { if (!game.rebinding && LG.keyCode(e.code) === 'KeyJ' && !e.repeat && game.state === 'play' && !(e.target && e.target.id === 'adminIn')) fireBlaster(); });
  // clicking the game only focuses it: the blaster is the J key (remappable) or the ZAP button on phones (group AG)

  /* ================= online play ================= */
  // on the claude.ai page, everyone who has the game open drives in the same city and sees each other live;
  // anywhere else (a saved file) the room never answers and the game just stays single-player
  game.netRoom = null; game.netMe = ''; let netShot = null, netZap = null, netScore = 0, netSendT = 0, netBoardT = 0; game.netLastKey = '';
  const netRemotes = new Map(), netSeenZap = {}, netSeenShot = {};
  game.netName = (store.get('roadRiot.name') || '').slice(0, 14) || 'Racer ' + (10 + Math.floor(Math.random() * 90));
  $('nameIn').value = game.netName;
  $('nameIn').addEventListener('input', () => { game.netName = $('nameIn').value.replace(/[^\w .!-]/g, '').slice(0, 14) || 'Racer'; store.set('roadRiot.name', game.netName); netSend(true); cloudSave(); });
  $('nameIn').addEventListener('keydown', e => e.stopPropagation());
  game.bootDone = true; acctUI(); acctInit().then(slotsCloud);
  function netStatus(t){ $('netStatus').textContent = t; }
  game.netLobby = null;   // the game's lobby room: who's online and invites (group X); netRoom is the crew you drive with
  (async () => {
    if (!window.claude || !window.claude.use){ netStatus('Offline · play together on the claude.ai page'); return; }
    netStatus('Connecting…');
    let room = null; try { room = await window.claude.use('room'); } catch (e){}
    if (!room){ netStatus('Offline · sign in to claude.ai to play together'); return; }
    game.netLobby = room; netStatus('Online');
    LG.crewLobby(room);
  })();
  // what everyone else sees of you
  function netSend(force){
    if (!game.netRoom) return;
    const f = game.player ? focus() : null, world = !game.player || game.state === 'menu' && !game.mode ? 'menu' : game.inSpace || game.inSurface || game.inRocket && LG.rocket.y > 200 ? 'space' : 'city';
    const P = { v: 1, name: game.netName, col: COLORS[game.save.color], score: netScore, world,
      x: f ? Math.round(f.x * 10) / 10 : 0, y: f ? Math.round((f.y || 0) * 10) / 10 : 0, z: f ? Math.round(f.z * 10) / 10 : 0, h: f ? Math.round(f.h * 100) / 100 : 0,
      foot: !!game.onFoot, plane: !!game.inPlane, car: game.player && game.player.spec ? game.player.spec.id : 'sedan', stun: zapStun > 0, shot: netShot, zap: netZap, look: cleanLook(game.save.look), race: game.raceNet, ...LG.crewSendExtra(f) };
    const key = JSON.stringify(P); if (!force && key === game.netLastKey) return; game.netLastKey = key;
    game.netRoom.presence(P).catch(() => {});
  }
  function netUpdatePeer(p){
    const P = p.presence; if (!P || P.v !== 1) return;
    let R = netRemotes.get(p.peer);
    if (!R){ R = { peer: p.peer, x: +P.x || 0, y: +P.y || 0, z: +P.z || 0, h: +P.h || 0, car: null, foot: false, mesh: null, label: null, name: '' }; netRemotes.set(p.peer, R); netSeenZap[p.peer] = P.zap ? P.zap.n : 0; netSeenShot[p.peer] = P.shot ? P.shot.n : 0; }
    R.tx = clamp(+P.x || 0, -2e4, 2e4); R.ty = clamp(+P.y || 0, -500, 5000); R.tz = clamp(+P.z || 0, -2e4, 2e4); R.th = clamp(+P.h || 0, -1e3, 1e3); R.world = P.world; R.score = R.zaps || 0;
    R.vx = clamp(+P.vx || 0, -120, 120); R.vz = clamp(+P.vz || 0, -120, 120); R.rt = performance.now(); R.by = p.by || null; if (R.car) R.car.braking = !!P.br;
    const q = P.race; R.race = q && typeof q === 'object' ? { id: String(q.id || '').slice(0, 60), track: String(q.track || ''), at: +q.at || 0, host: !!q.host, prog: +q.prog || 0, fin: Math.max(0, +q.fin || 0) } : null; R.stun = !!P.stun; R.plane = !!P.plane;
    const name = LG.crewShowName(p.by, P.name), col = (Number(P.col) || 0xffffff) & 0xffffff, carId = String(P.car || 'sedan').slice(0, 40), foot = !!P.foot;
    const look = cleanLook(P.look), cv = LG.crewCleanCV(P.cv), lookKey = JSON.stringify(look) + JSON.stringify(cv); R.cv = cv;
    if (!R.mesh || R.foot !== foot || R.carId !== carId || R.col !== col || R.lookKey !== lookKey){ R.look = look; R.lookKey = lookKey; netBuild(R, foot, carId, col); }
    if (R.name !== name){ R.name = name; if (R.label){ freeObj(R.label); } R.label = makeLabel(name, '#5ef2ff', 1); R.label.scale.set(5.2, 1.3, 1); scene.add(R.label); }
    // their bolts: draw them (only the shooter decides what got hit)
    if (P.shot && P.shot.n !== netSeenShot[p.peer] && R.world === 'city'){ netSeenShot[p.peer] = P.shot.n; const o = P.shot.o, d = P.shot.d; if (Array.isArray(o) && Array.isArray(d)) spawnBolt(new THREE.Vector3(+o[0], +o[1], +o[2]), new THREE.Vector3(+d[0], +d[1], +d[2]), 0xff4fa3, false); }
    // did they zap ME?
    // only believe a zap that could really have happened: not too often, and the target near the shooter.
    // Their score on your board is the zaps you saw them make, not the number they say they have
    if (P.zap && P.zap.n !== netSeenZap[p.peer]){ netSeenZap[p.peer] = P.zap.n;
      const me = P.zap.to === game.netMe, T = me ? (game.player ? focus() : null) : netRemotes.get(P.zap.to), real = T && R.world === 'city' && game.time - (R.zapT || -9) > 0.9 && Math.hypot((me ? T.x : T.tx) - R.tx, (me ? T.z : T.tz) - R.tz) < 120;
      if (real){ R.zapT = game.time; R.zaps = (R.zaps || 0) + 1; R.score = R.zaps; }
      if (real && me && game.state === 'play' && !game.inSpace && !game.inSurface){ zapStun = 1.4; game.shake = 1; banner('ZAPPED!', `${name} got you!`, 'var(--pink)'); blip(140, .4, 'sawtooth'); } }
  }
  function netBuild(R, foot, carId, col){
    if (R.mesh){ freeObj(R.mesh); }
    R.foot = foot; R.carId = carId; R.col = col;
    if (foot){ R.mesh = makePerson(col, R.look); R.car = null; }
    else { const spec = CARS.find(c => c.id === carId) || TRAFFIC_SPECS.find(c => c.id === carId) || SEDAN, cv = R.cv || {};
      // their own car as they set it up: paint, finish, rims, underglow (stickers stay at home); 'show' gives it its own brake lights
      R.car = newCar(makeCar(spec, col, 'show', null, { look: R.look, rim: RIMS[cv.r || 'gold'], glow: GLOWS[cv.g || 'off'] }), spec); R.mesh = R.car.mesh;
      if (cv.f && R.mesh.userData.bodyMat) LG.applyFinish(R.mesh.userData.bodyMat, cv.f); }
    scene.add(R.mesh);
  }
  function netDrop(peer){ const R = netRemotes.get(peer); if (!R) return; freeObj(R.mesh, R.label); netRemotes.delete(peer); }
  function netHit(R){ netZap = { to: R.peer, n: (netZap ? netZap.n : 0) + 1 }; netScore++; netSend(true); banner('ZAP!', `You got ${R.name} · ${netScore} zap${netScore === 1 ? '' : 's'}`, 'var(--cyan)'); blip(1200, .15, 'triangle'); }
  function updateNet(dt){
    if (!game.netRoom) return;
    netSendT -= dt; if (netSendT <= 0){ netSendT = 1 / 10; netSend(false); }
    const myWorld = game.inSpace || game.inSurface || game.inRocket && LG.rocket.y > 200 ? 'space' : 'city', list = [];
    for (const R of netRemotes.values()){
      R.shown = game.state !== 'menu' && myWorld === 'city' && R.world === 'city' && !R.plane;
      // glide smoothly toward where they should be by now (their last position plus a little of their speed)
      const age = Math.min(0.3, (performance.now() - (R.rt || 0)) / 1000), px = R.tx + (R.vx || 0) * age, pz = R.tz + (R.vz || 0) * age;
      const k = 1 - Math.exp(-12 * dt); R.x += (px - R.x) * k; R.y += (R.ty - R.y) * k; R.z += (pz - R.z) * k; R.h += wrapA(R.th - R.h) * k;
      if (Math.hypot(R.tx - R.x, R.tz - R.z) > 60){ R.x = R.tx; R.z = R.tz; }
      const far = game.player && Math.hypot(R.x - focus().x, R.z - focus().z) > 450;
      if (R.mesh){ R.mesh.visible = R.shown && !far; if (R.car){ Object.assign(R.car, { x: R.x, y: R.y, z: R.z, h: R.h }); syncMesh(R.car, 0); R.mesh.rotation.z = R.stun ? Math.sin(game.time * 30) * 0.15 : 0; } else { R.mesh.position.set(R.x, R.y, R.z); R.mesh.rotation.y = R.h; R.mesh.rotation.x = R.stun ? -1.4 : 0; animPerson(R.mesh, game.time * 6, 0.6, false); } }
      if (R.label){ R.label.visible = R.shown && !far; R.label.position.set(R.x, R.y + (R.foot ? 2.6 : 3.2), R.z); }
      if (R.world) list.push(R);
    }
    // scoreboard, refreshed a few times a second
    if ((netBoardT -= dt) > 0) return; netBoardT = 0.4;
    const el = $('netInfo'); el.hidden = !list.length; if (!list.length) return;
    const rows = [{ name: game.netName + ' (you)', score: netScore }].concat(list).sort((a, b) => b.score - a.score).slice(0, 6);
    el.replaceChildren(document.createTextNode('Online · zaps'), ...rows.flatMap(r => [document.createElement('br'), Object.assign(document.createElement('b'), { textContent: r.name }), document.createTextNode(' ' + r.score)]));
  }

  /* ================= per-frame: police & heat ================= */
  let swatT = 0;
  // two real lights ride with the closest police car, so after dark the strobes splash red and blue over the road, the buildings and your car
  const copLightR = new THREE.PointLight(0xff2040, 0, 26, 2), copLightB = new THREE.PointLight(0x2f6bff, 0, 26, 2); scene.add(copLightR, copLightB);
  function copGlow(m, red, d){
    if (!m || d > 90){ copLightR.intensity = copLightB.intensity = 0; return; }
    const k = game.darkness * 5 + 0.4; copLightR.position.set(m.position.x, m.position.y + 2.2, m.position.z); copLightB.position.copy(copLightR.position);
    copLightR.intensity = red ? k : 0; copLightB.intensity = red ? 0 : k * 1.3;
  }
  // light bar strobe: the reds double-flash (outer, inner), then the blues; returns true while red is showing
  function copLights(m, ph){
    const b = m.userData.bar; if (!b) return false;
    const k = ((game.time + ph) * 11 | 0) % 8, on = [k === 0 || k === 2, k === 1 || k === 3, k === 4 || k === 6, k === 5 || k === 7];
    b.forEach((mat, i) => mat.color.setHex(on[i] ? (i < 2 ? (SET.cb ? 0xffa000 : 0xff2040) : 0x2f6bff) : (i < 2 ? (SET.cb ? 0x2a1a00 : 0x2a0810) : 0x0a1030)).multiplyScalar(on[i] ? HDR : 1));
    return k < 4;
  }
  function copFlash(m, on){ const f = m.userData.flash; if (!f) return; f.material.color.setHex(on ? (SET.cb ? 0xffa000 : 0xff2040) : 0x2f6bff); f.material.opacity = 0.25 + game.darkness * 0.45; }
  // Police drive the streets: straight at you when nothing is in the way, otherwise along the roads to your street,
  // slowing for the corner so they don't plough into buildings
  function lineClear(ax, az, bx, bz){ const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 4); for (let k = 1; k < n; k++){ const u = k / n; if (inBuilding(ax + (bx - ax) * u, az + (bz - az) * u, 1)) return false; } return true; }
  function copTarget(p, f){
    if (inHillBox(f.x, f.z) && f.z > 505){
      // the player is on the hill: get to the bottom of the hill road, then follow it
      if (!inHillBox(p.x, p.z) || p.z < 494) return Math.hypot(p.x - 400, p.z - 470) < 26 ? { x: 400, z: 540, way: false } : copTarget(p, { x: 400, z: 470, vx: 0, vz: 0 });
      const a = roadNear(p.x, p.z, p.y), b = roadNear(f.x, f.z, f.y);
      if (a && b && Math.abs(b.i - a.i) > 8){ const k = clamp(a.i + Math.sign(b.i - a.i) * 8, 0, hillRoad.n - 1); return { x: hillRoad.x[k], z: hillRoad.z[k], way: true }; }
      return { x: f.x, z: f.z, way: false };
    }
    const pk = game.mode === 'free' ? LG.AHP().pred : 0.5, px = f.x + (f.vx || 0) * pk, pz = f.z + (f.vz || 0) * pk;   // Hard police guess where you're going (group AH)
    if (Math.abs(p.x) > 495 || Math.abs(p.z) > 495 || Math.hypot(f.x - p.x, f.z - p.z) < 14 || lineClear(p.x, p.z, f.x, f.z)) return { x: px, z: pz, way: false };
    const rx = nearestRoad(p.x), rz = nearestRoad(p.z), onNS = Math.abs(p.x - rx) < 9, onEW = Math.abs(p.z - rz) < 9;
    const fxr = nearestRoad(clamp(f.x, -480, 480)), fzr = nearestRoad(clamp(f.z, -480, 480));
    const A = { x: rx, z: fzr }, B = { x: fxr, z: rz };
    let w;
    if (onNS && onEW){
      const okA = Math.abs(fzr - rz) > 1 && lineClear(A.x, A.z, f.x, f.z), okB = Math.abs(fxr - rx) > 1 && lineClear(B.x, B.z, f.x, f.z);
      w = okA && !okB ? A : okB && !okA ? B : Math.abs(fzr - rz) >= Math.abs(fxr - rx) ? A : B;
    } else if (onNS) w = A; else if (onEW) w = B;
    else w = Math.abs(p.x - rx) < Math.abs(p.z - rz) ? { x: rx, z: p.z } : { x: p.x, z: rz };
    if (Math.hypot(w.x - p.x, w.z - p.z) < 8) w = { x: fxr, z: fzr };
    return { x: w.x, z: w.z, way: true };
  }
  const pv0 = p => p.vx * Math.sin(p.h) + p.vz * Math.cos(p.h);   // its speed straight ahead
  function updateHeat(dt, speed){
    updateWrecks(dt); game.pitCD -= dt; const PC = LG.planeChase; if (PC.on) PC.tick(dt);   // the chase after a plane you took: its fighter jets
    if (game.mode !== 'free' || game.heat <= 0){ if (game.actx) game.sirenGain.gain.setTargetAtTime(0, game.actx.currentTime, .1); copGlow(null); return; }
    if (PC.airborne){ PC.airHeat(dt); copGlow(null); if (game.actx) game.sirenGain.gain.setTargetAtTime(0, game.actx.currentTime, .3); return; }   // the plane is up in the air: the cars stay down
    const f = focus(), pc = PC.active ? PC : null, ride = !!pc && pc.riding;   // ride: you sit in it, on the ground
    const AP = LG.AHP(), want0 = Math.min(1 + Math.floor(game.heat * 1.1) + AP.units, 6 + AP.units), want = pc ? pc.carCap(want0) : want0;   // more units on Normal / Hard (group AH)
    if (game.police.length < want) spawnPolice();
    swatT -= dt; if (!pc && game.heat >= 5 && swatT <= 0 && game.police.filter(p => p.swat).length < 2){ spawnPolice(true); swatT = 8; }
    chase.t += dt;
    const PP = { accel: 21 * AP.acc, max: 56 + game.heat * 2.5 + AP.vmax, grip: 7, turn: 2.5 }, PS = { accel: 27 * AP.acc, max: 60 + game.heat * 3 + AP.vmax, grip: 8, turn: 2.3 };
    let nearest = 1e9, glowD = 1e9, glowM = null, glowRed = false, copSeen = false;
    for (const p of game.police.slice()){
      if (pc && pc.spin(p, dt)) continue;
      const dist = ride ? pc.dist(p.x, p.z) : Math.hypot(f.x - p.x, f.z - p.z), T = pc && pc.target(p, f) || (LG.SLS.on ? LG.slSearchTarget(p, dt) : copTactic(p, copTarget(p, f), f, dist)), tx = T.x, tz = T.z, pvF = p.vx * Math.sin(p.h) + p.vz * Math.cos(p.h);
      const diff = wrapA(Math.atan2(tx - p.x, tz - p.z) - p.h);
      const corner = T.way && Math.hypot(tx - p.x, tz - p.z) < 45 && pvF > 20;
      nearest = Math.min(nearest, dist); if (LG.slSeenBy(p, f, dist, dt)) copSeen = true;
      const reverse = p.stuck > 1.2, close = !ride && dist < 8 && speed < 5, hold = ride && T.hold;
      // a blocker that has got in front of you brakes to slow you down
      let block = false; if (p.role === 'box' && !ride && !game.onFoot && game.player && speed > 8){ const r = relToPlayer(p); block = r.lf > 3 && r.lf < 16 && Math.abs(r.lr) < 3.5 && pvF > speed - 6; }
      const ram = p.role === 'ram' && !ride && dist < 25 && !T.way, PC = p.swat ? PS : PP, PR = ram ? Object.assign({}, PC, { accel: PC.accel * 1.3, max: PC.max + 8 }) : PC;
      p.steerVis = clamp(diff * 2.2, -1, 1);
      const redB = LG.copAtRed(p, pvF);   // a red light ahead: slow down, siren on, then cross carefully (group R)
      const { vF: pv } = stepCar(p, { gas: !reverse && !close && !corner && !block && !redB && !hold, brake: reverse || close || corner || block || redB || hold && pv0(p) > 1, hand: Math.abs(diff) > 1.2 && dist > 20, steer: clamp(diff * 2.2, -1, 1) * (reverse ? -1 : 1) }, dt, PR);
      const wallHit = collideWorld(p); if (ride) pc.keep(p);
      // slamming into a wall at speed wrecks a police car (and you get the credit if you were close)
      if (wallHit > 12){ hurtCop(p, (wallHit - 9) / 14, Math.sin(p.h), Math.cos(p.h), !pc && dist < 70); if (p.wreckT !== undefined) continue; }
      // shove traffic and other police cars aside instead of driving through them
      for (const o of game.traffic){ const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01){ const ov = 3.6 - d; p.x -= dx / d * ov * 0.5; p.z -= dz / d * ov * 0.5; if (!o.hit){ o.hit = 1.5; o.vx = p.vx * 0.6 + dx / d * 4; o.vz = p.vz * 0.6 + dz / d * 4; o.spin = (Math.random() - .5) * 4; } } }
      for (const o of game.police){ if (o === p) continue; const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01){ const ov = (3.6 - d) * 0.5; p.x -= dx / d * ov; p.z -= dz / d * ov; o.x += dx / d * ov; o.z += dz / d * ov; } }
      for (const o of wrecks){ const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01){ const ov = 3.6 - d; p.x -= dx / d * ov; p.z -= dz / d * ov; } }
      if (game.onFoot && dist < 2.6){ game.ped.vx += (game.ped.x - p.x) * 3; game.ped.vz += (game.ped.z - p.z) * 3; }
      if (Math.abs(pv) < 4 && dist > 15) p.stuck += dt; else p.stuck = Math.max(0, p.stuck - dt);
      // a car that is truly stuck gets called off, but only once it's out of sight, so cars don't vanish in front of you
      if (p.stuck > 3.5 && (dist > 70 || !seenByCam(p.x, p.z))){ removePolice(p); continue; }
      syncMesh(p);
      const red = copLights(p.mesh, p.ph || 0); copFlash(p.mesh, red);
      if (dist < glowD){ glowD = dist; glowM = p.mesh; glowRed = red; }
    }
    for (const rb of roadblocks){ rb.cars.forEach((m, i) => { const red = copLights(m, i * 0.4); copFlash(m, red); const d = Math.hypot(f.x - m.position.x, f.z - m.position.z); if (d < glowD){ glowD = d; glowM = m; glowRed = red; } }); nearest = Math.min(nearest, Math.hypot(f.x - rb.x, f.z - rb.z) + 30); }
    copGlow(glowM, glowRed, glowD);
    // spikes and roadblocks
    if (!pc && game.heat >= AP.spikeAt){ game.spikeT -= dt; if (game.spikeT <= 0){ spawnSpike(); game.spikeT = 14; } }   // 4 stars: spike strips and roadblocks (group R; sooner on Normal / Hard, group AH)
    if (!pc && game.heat >= AP.blockAt){ game.blockT -= dt; if (game.blockT <= 0){ spawnRoadblock(); game.blockT = AP.blockT; } }
    for (let i = spikes.length - 1; i >= 0; i--){ const s = spikes[i]; s.life -= dt; if (s.life <= 0){ scene.remove(s.mesh); spikes.splice(i, 1); } }
    for (let i = roadblocks.length - 1; i >= 0; i--){ const rb = roadblocks[i]; rb.life -= dt; if (rb.life <= 0 && Math.hypot(f.x - rb.x, f.z - rb.z) > 60){ rb.cars.forEach(m => { m.visible = false; policePool.push(m); }); roadblocks.splice(i, 1); rebuildStatics(); } }
    // helicopter
    // helicopter from 3 stars: it follows you, and at night its searchlight finds you (group R: heliStep)
    let heliSees = false;
    if (!pc && game.heat >= 3){ heliSees = LG.heliStep(dt, f); if (heliSees) nearest = Math.min(nearest, 40); }
    else if (heli.active) LG.heliOff();
    // bust / evade
    // hiding under a car wash roof: the police and the helicopter lose sight of you (unless they're right next to you)
    game.hidNow = !!LG.hideSpotAt(f.x, f.z) && nearest > 25;
    if (game.hidNow){ nearest = Math.max(nearest, 200); heliSees = false; }
    const bustNeed = ride ? pc.bustNeed : game.onFoot ? 1.2 : 2.2;
    const ring = game.police.filter(p => Math.hypot(p.x - f.x, p.z - f.z) < 7.5).length;
    if (ride){ if (pc.bust(dt, nearest)) return; copSeen = true; }   // (nobody loses sight of a whole plane)
    else if (nearest < 8 && (game.onFoot || speed < 5)) game.bustT += dt; else if (ring >= 3 && speed < 11) game.bustT += dt * 0.8; else game.bustT = Math.max(0, game.bustT - dt);
    if (admin.god) game.bustT = 0;
    if (!ride && game.bustT > bustNeed){ LG.ahBusted(); if (pc) pc.clear('busted'); return; }   // caught: pay the fine or talk your way out (group AH)
    const need = (game.heat >= 4 ? 10 : 8) * AP.need;
    const escaped = LG.slSearch(dt, f, copSeen || heliSees, need);   // out of sight: the police search a circle where they last saw you
    const busting = game.bustT > 0.05, ef = $('evadeFill');
    $('evade').hidden = false; ef.style.width = (busting ? game.bustT / bustNeed : game.evadeT / need) * 100 + '%'; ef.classList.toggle('bust', busting);
    const lab = ride ? pc.label() : busting ? (ring >= 3 ? 'BOXED IN! DRIVE OUT!' : 'PULLING YOU OVER!') : game.hidNow ? 'HIDING… STAY HERE' : heliSees ? 'IN THE SEARCHLIGHT' : escaped && (AP.cool || pc) ? LG.ahCoolLabel(AP) : LG.slEvadeLabel(need), el = $('evade').querySelector('b');
    if (el.textContent !== lab) el.textContent = lab;
    const bt = pc ? '' : 'BOUNTY ' + fmtR(chasePay()); if ($('evBounty').textContent !== bt) $('evBounty').textContent = bt;
    if (LG.ahCoolStep(escaped, dt, AP, need)){   // stars drop one at a time while you stay hidden (group AH)
      if (pc){ pc.clear('escaped'); return; }   // a plane pays nothing
      LG.statEscape(Math.max(game.heat, LG.AHC.peak), chase.t);
      const r = chasePay(), tk = chase.takedowns, secs = Math.round(chase.t);
      setHeat(0); addCash(r); dispatchMsg('We lost them. All units stand down', true);
      banner('GOT AWAY!', `+${fmtR(r)} · ${tk} takedown${tk === 1 ? '' : 's'} · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} chase`, 'var(--cyan)');
      blip(660, .2, 'triangle'); setTimeout(() => blip(990, .3, 'triangle'), 120); setTimeout(() => blip(1320, .4, 'triangle'), 260);
      if (!game.onFoot && !game.inPlane) game.getaway = { t: 0, dur: 3 };
    }
    if (game.actx){ const sd = clamp(1 - nearest / 180, 0, 1); game.siren.frequency.setTargetAtTime(700 + 260 * Math.sin(game.time * 5), game.actx.currentTime, .03); if (game.siren2) game.siren2.frequency.setTargetAtTime(700 + 260 * Math.sin(game.time * 5), game.actx.currentTime, .03); game.sirenGain.gain.setTargetAtTime(game.muted ? 0 : sd * 0.03, game.actx.currentTime, .1); }
  }
}
