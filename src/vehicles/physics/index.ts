// @ts-nocheck — converted from src/legacy/090-physics.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, COLLIDE_FNS, SURF_FNS, api, clamp, define, game, keys, lerp, store, wrapA, afterBoot } from '@core';
import { pastEdge } from '../../world/world-size';

/** boots exactly where src/legacy/090-physics.js used to run (src/modules/index.ts) */
export const slot = '090-physics';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    massKg: any;
    readonly SURF: any;
    surfaceAt: any;
    puddleAt: any;
    readonly vFr: any;
    stepCar: any;
    collideBox: any;
    wallBounce: any;
    collideWorld: any;
    syncMesh: any;
  }
}

export function init(): void {
  const { hasGround, HDR, grid, parks, extraBoxes, HILL_HALF, hillRoad, inHillBox, roadNear, hillH, raisedAt,
    groundAt, tailMat, WR, tireMat } = L;
  define({ puddleAt: puddleAtBase, syncMesh: syncMeshBase });   // wrappable: wrap('puddleAt', next => …)
  provide({ massKg, get SURF(){ return SURF; }, surfaceAt, puddleAt, get vFr(){ return vFr; }, stepCar, collideBox,
    wallBounce, collideWorld, syncMesh });
  // late binds (src/core/legacy-api.ts › afterBoot): names of modules that boot later, read from L once every module has
  // booted instead of through the facade on every call (this runs per car, per frame); before that, through L
  let onBridge = (x, z) => L.onBridge(x, z), onLand = (x, z) => L.onLand(x, z), aiSus = c => L.aiSus(c), waterSurf = (x, z) => L.waterSurf(x, z);
  let ISLANDS = null, islandBoxes = null;
  afterBoot(() => { ({ onBridge, onLand, aiSus, waterSurf, ISLANDS, islandBoxes } = L); });
  /* ================= physics ================= */
  // real-world physics: Earth gravity, engine power that fades with speed, air drag, tyres with a grip limit
  game.GRAV = 9.81;   // the admin's low-gravity event changes it for a while
  // how heavy each vehicle is (kg): crashes trade speed by weight, so an auto flies off a truck and a truck barely notices
  function massKg(c){
    const s = c.spec || {};
    if (s.kg) return s.kg;
    if (s.bike) return 240; if (s.auto) return 380; if (s.monster) return 4300; if (s.swat) return 5200;
    const sz = s.size || [2, 0.6, 4.4];
    return Math.round(1050 + Math.max(0, sz[0] * sz[2] - 7) * 210 + Math.max(0, sz[1] - 0.6) * 1400);
  }
  // the ground under the wheels: grip (mu, 1 = dry road) and rolling drag (m/s²)
  const SURF = { road: { mu: 1, roll: 0.15, name: 'road' }, grass: { mu: 0.72, roll: 0.9, name: 'grass' }, sand: { mu: 0.58, roll: 2.2, name: 'sand' },
    dirt: { mu: 0.78, roll: 0.7, name: 'dirt' }, snow: { mu: 0.45, roll: 1.0, name: 'snow' }, ice: { mu: 0.2, roll: 0.1, name: 'ice' }, water: { mu: 0.3, roll: 1.6, name: 'water' } };
  function surfaceAt(x, z){
    for (const fn of SURF_FNS){ const v = fn(x, z); if (v) return v; }
    if (onBridge(x, z)) return SURF.road;
    if (x >= -497 && x <= 568 && z >= -497 && z <= 497){
      if (x > 500) return SURF.sand;
      for (const p of parks) if (x > p.x0 && x < p.x0 + p.S && z > p.z0 && z < p.z0 + p.S) return SURF.grass;
      return SURF.road;
    }
    for (const I of ISLANDS || L.ISLANDS){
      const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz); if (d > I.r + 2) continue;
      if ((d > 298 && d < 316) || (Math.abs(x - (I.x - 170)) < 22 && z > I.z - 335 && z < I.z + 335)) return SURF.road;
      if (I.theme === 'snow') return Math.hypot(x - (I.x + 110), z - (I.z + 140)) < 70 ? SURF.ice : SURF.snow;
      if (I.theme === 'desert' || I.theme === 'atoll') return SURF.sand;
      if (I.theme === 'docks') return SURF.road;
      return SURF.dirt;
    }
    return SURF.road;
  }
  // standing water on the road in the rain: hit a puddle fast and the tyres skim (aquaplane) for a moment
  function puddleAt(...a){ return api.puddleAt.apply(this, a); }   // wrappable: wrap('puddleAt', next => …)
  function puddleAtBase(x, z){ const n = Math.sin(x * 0.07) * Math.sin(z * 0.083) + Math.sin(x * 0.031 + z * 0.047) * 0.6; return clamp((n - 0.75) / 0.4, 0, 1); }
  // the player's car: forces instead of fixed turn rates. The car points where you steer, but the tyres can only pull it
  // round so hard (about 1 g on a dry road, much less on sand, snow, ice or in the rain); ask for more and it slides
  function stepCarReal(c, inp, dt, P){
    const gy = c.gy || 0, air = c.y > gy + 0.02 && !c.onRamp, arc = !!P.arcade;
    let sh = Math.sin(c.h), ch = Math.cos(c.h), vF = c.vx * sh + c.vz * ch, vR = c.vx * ch - c.vz * sh;
    if (!air){
      // Arcade: about twice the grip of real tyres, a punchier engine and sharper steering, but you can still slide and drift
      const mu = arc ? 1 - (1 - P.mu) * 0.5 : P.mu, sp = Math.abs(vF), gripA = mu * game.GRAV * P.gk * (arc ? 1.9 : 1) * (1 + P.df * vF * vF);
      // engine: full shove off the line (as much as the tyres can take), then power-limited so it pulls less as speed rises
      const a0 = Math.min(P.accel * (arc ? 0.85 : 0.45), gripA * (arc ? 1.6 : 1.05)), pw = a0 * P.max * (arc ? 0.75 : 0.4), drag = Math.max(0, pw / P.max - P.roll) / (P.max * P.max);
      let aL = 0;
      if (inp.gas){ if (vF < -0.5) aL = gripA * 0.95; else aL = Math.min(a0, pw / Math.max(sp, 1)) * (c.shiftCut > 0 ? 0.35 : 1); }
      const bb = P.bias || 0, brk = inp.brake && vF > 0.5;   // tuned brake balance: -1 front (steady) .. 1 rear (swings round)
      if (inp.brake){ if (vF > 0.5) aL = -gripA * (arc ? 1.15 : 0.97) * (1 - Math.abs(bb) * 0.08); else if (vF > -14) aL = -Math.min(a0, arc ? 9 : 4.5); }
      if (inp.hand) aL -= Math.sign(vF) * gripA * 0.4;
      aL -= Math.sign(vF) * (drag * vF * vF + P.roll + (!inp.gas && !inp.brake ? 0.45 : 0));
      let nF = vF + aL * dt;
      if ((!inp.gas || vF > 0.5) && !(inp.brake && vF <= 0.5) && vF * nF < 0) nF = 0;
      c.vx += sh * (nF - vF); c.vz += ch * (nF - vF); vF = nF;
      // steering: the front wheels turn less at speed; the turn rate can't ask more of the tyres than they have
      const st = Math.abs(vF), sv = arc ? 42 : 26, dmax = (arc ? 0.7 : 0.6) * (P.turn / 2.4) / (1 + (st / sv) * (st / sv));
      let yr = vF * Math.tan(inp.steer * dmax) / P.wb;
      const cap = gripA * (inp.hand ? 2.4 : arc ? 1.35 : 1.15) * (brk ? 1 + bb * 0.35 : 1) * (P.capK || 1) / Math.max(st, 3); yr = clamp(yr, -cap, cap);   // capK: front-tyre grip (weight transfer, understeer: group AI)
      c.yr = (c.yr || 0) + (yr - (c.yr || 0)) * (1 - Math.exp(-(c.yawK || 16) * (arc ? 1.5 : 1) * dt));
      c.h += c.yr * dt; sh = Math.sin(c.h); ch = Math.cos(c.h);
      // the tyres drag the car's movement round to where it points; past the limit it keeps sliding (and slides
      // more easily once it's already sideways, like real tyres)
      vF = c.vx * sh + c.vz * ch; vR = c.vx * ch - c.vz * sh;
      const used = Math.min(Math.abs(aL), gripA), lat = Math.sqrt(Math.max(0, gripA * gripA - used * used * 0.6)) * (inp.hand ? 0.38 : 1) * (Math.abs(vR) > 3.5 ? 0.82 : 1) * (brk && bb > 0 ? 1 - bb * 0.4 : 1) * (P.latK || 1);
      vR -= Math.sign(vR) * Math.min(Math.abs(vR), lat * dt);
      c.vx = sh * vF + ch * vR; c.vz = ch * vF - sh * vR;
      if (P.post) P.post(c, inp, dt, arc);   // drift helper (group Q)
      // stability assist: unless you're drifting on purpose (Space), the car straightens itself up instead of spinning round
      if (!inp.hand && vF > 3){ const slip = wrapA(Math.atan2(c.vx, c.vz) - c.h), k = (1 - Math.exp(-(arc ? 5 : 1.6) * (brk ? 1 - bb * 0.6 : 1) * dt)) * (P.stabK === undefined ? 1 : P.stabK); if (Math.abs(slip) > 0.06){ c.h += slip * k; c.yr *= 1 - k * 0.6; } }
    } else {
      // in the air only drag acts; the car keeps its spin
      c.h += (c.yr || 0) * dt * 0.6;
      const k = Math.exp(-0.004 * Math.hypot(c.vx, c.vz) * dt); c.vx *= k; c.vz *= k;
    }
    if (c.shiftCut > 0) c.shiftCut -= dt;
    return carMove(c, vF, vR, gy, air, dt);
  }
  const vFr = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
  // Arcade driving (the default) is fast and forgiving; Real is the full real-world physics
  game.driveArcade = store.get('rush.drive') !== 'real';
  function stepCar(c, inp, dt, P){
    if (P.real) return stepCarReal(c, inp, dt, P);
    let sh = Math.sin(c.h), ch = Math.cos(c.h);
    let vF = c.vx * sh + c.vz * ch, vR = c.vx * ch - c.vz * sh;
    const gy = c.gy || 0, air = c.y > gy + 0.02 && !c.onRamp;
    if (!air){
      if (inp.gas) vF += (vF < 0 ? P.accel * 2.2 : P.accel * Math.max(0.05, 1 - vF / P.max)) * dt;
      if (vF > P.max) vF -= (vF - P.max) * 1.5 * dt;
      if (inp.brake){ if (vF > 0.5) vF -= P.accel * 2.2 * dt; else { vF -= P.accel * 0.6 * dt; if (vF < -15) vF = -15; } }
      if (!inp.gas && !inp.brake) vF -= vF * 0.45 * dt;
      if (inp.hand) vF -= vF * 0.5 * dt;
      vR *= Math.exp(-(inp.hand ? 1.1 : P.grip) * dt);
      const a = Math.abs(vF), sf = Math.min(1, a / 9) * (1 - 0.42 * Math.min(1, a / Math.max(P.max, 1)));
      // the car's spin builds up and settles over a moment instead of snapping, so turns feel weighty and smooth
      const yr = inp.steer * P.turn * sf * (inp.hand ? 1.5 : 1) * Math.sign(vF);
      c.yr = (c.yr || 0) + (yr - (c.yr || 0)) * (1 - Math.exp(-(c.yawK || 40) * dt));
      c.h += c.yr * dt;
      sh = Math.sin(c.h); ch = Math.cos(c.h);
    }
    c.vx = sh * vF + ch * vR; c.vz = ch * vF - sh * vR;
    return carMove(c, vF, vR, gy, air, dt);
  }
  function carMove(c, vF, vR, gy, air, dt){
    const ox = c.x, oz = c.z;
    c.x += c.vx * dt; c.z += c.vz * dt;
    // on the hill the ground has a height: climb gentle slopes, stay glued to the road over small dips, stop at steep banks
    let g = 0;
    if (hasGround(c.x, c.z) || raisedAt(c.x, c.z)){
      g = groundAt(c.x, c.z, c.y);
      if (g - Math.max(c.y, gy) > 0.3 + Math.hypot(c.x - ox, c.z - oz) * 0.9){ c.x = ox; c.z = oz; c.vx *= -0.2; c.vz *= -0.2; g = gy; }
    }
    c.gy = g;
    if (c.y < g){ c.y = g; if (c.vy < 0) c.vy = 0; }
    else if (!air && !c.onRamp && c.vy <= 0 && c.y - g < 0.3 + Math.hypot(c.vx, c.vz) * dt * 0.7) c.y = g;
    if (!c.onRamp && (c.y > g || c.vy > 0)){ c.vy -= game.GRAV * dt; c.y += c.vy * dt; if (c.y <= g){ c.y = g; c.vy = 0; } }
    return { vF, vR };
  }
  function collideBox(c, B, r){
    if (c.y > B.h) return 0;
    const px = clamp(c.x, B.x0, B.x1), pz = clamp(c.z, B.z0, B.z1);
    const dx = c.x - px, dz = c.z - pz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return 0;
    let nx, nz;
    if (d2 < 1e-6){
      const o = [[c.x - B.x0, -1, 0], [B.x1 - c.x, 1, 0], [c.z - B.z0, 0, -1], [B.z1 - c.z, 0, 1]].sort((p, q) => p[0] - q[0]);
      nx = o[0][1]; nz = o[0][2];
      if (nx) c.x = (nx < 0 ? B.x0 : B.x1) + nx * r; else c.z = (nz < 0 ? B.z0 : B.z1) + nz * r;
    } else { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; c.x = px + nx * r; c.z = pz + nz * r; }
    return wallBounce(c, nx, nz);
  }
  // bounce a little off a wall and keep sliding along it (friction only eats speed in proportion to how hard you hit)
  function wallBounce(c, nx, nz){
    const vn = c.vx * nx + c.vz * nz;
    if (vn >= 0) return 0;
    const vt = c.vz * nx - c.vx * nz, vtn = Math.sign(vt) * Math.max(0, Math.abs(vt) * 0.995 - 0.3 * -vn);
    c.vx = -nz * vtn - nx * vn * 0.3; c.vz = nx * vtn - nz * vn * 0.3;
    return -vn;
  }
  function collideWorld(c, r){
    r = r || 1.9; let hit = 0;
    const i = Math.floor((c.x + 480) / 80), j = Math.floor((c.z + 480) / 80);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){
      if (a < 0 || b < 0 || a > 11 || b > 11) continue;
      for (const B of grid[a][b]) hit = Math.max(hit, collideBox(c, B, r));
    }
    for (const B of extraBoxes) hit = Math.max(hit, collideBox(c, B, r));
    for (const fn of COLLIDE_FNS) hit = Math.max(hit, fn(c, r) || 0);
    for (const s of game.statics){
      if (c.y > 3) continue;
      const dx = c.x - s.x, dz = c.z - s.z, d = Math.hypot(dx, dz), m = r + s.r;
      if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = s.x + nx * m; c.z = s.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); }
    }
    for (const B of islandBoxes || L.islandBoxes) if (!B.air) hit = Math.max(hit, collideBox(c, B, r));
    if (inHillBox(c.x, c.z)) hit = Math.max(hit, hillCollide(c, r)); else if (raisedAt(c.x, c.z)) {} else c.gy = hasGround(c.x, c.z) ? groundAt(c.x, c.z, c.y) : 0;
    if (!onLand(c.x, c.z)){ if (c.spec && (c.spec.amphib || c === game.player) && inSea(c.x, c.z)){ c.onWater = true; c.lx = c.x; c.lz = c.z; } else { if (c.lx !== undefined){ c.x = c.lx; c.z = c.lz; } c.vx *= -0.25; c.vz *= -0.25; hit = Math.max(hit, 5); } }
    else { c.onWater = false; c.lx = c.x; c.lz = c.z; }
    return hit;
  }
  // the hill road's steel rails: push back onto the road and slide along them
  function hillCollide(c, r){
    const R = roadNear(c.x, c.z, c.y);
    if (!R || Math.abs(R.lat) > HILL_HALF + 2 || Math.abs(R.y - c.y) > 4){ c.gy = hillH(c.x, c.z); return 0; }
    c.gy = Math.max(R.y, 0);
    const lim = HILL_HALF - r * 0.55;
    if (!R.rail || Math.abs(R.lat) <= lim) return 0;
    const sg = Math.sign(R.lat), nx = hillRoad.tz[R.i] * sg, nz = -hillRoad.tx[R.i] * sg, over = Math.abs(R.lat) - lim;
    c.x += nx * over; c.z += nz * over;
    return wallBounce(c, nx, nz);
  }
  const inSea = (x, z) => !pastEdge(x, z, 600) && (x > -1000 || Math.abs(z) > 6000);   // (not along the back of the mainland)
  function syncMesh(...a){ return api.syncMesh.apply(this, a); }   // wrappable: wrap('syncMesh', next => …)
  function syncMeshBase(c, pitch){
    c.mesh.position.set(c.x, c.y, c.z); c.mesh.rotation.y = c.h; c.mesh.rotation.x = pitch || 0;
    const gy = c.gy || 0, b = c.mesh.userData.blob; if (b){ b.position.y = 0.03 + gy - c.y; b.material.opacity = Math.max(0.1, 0.55 - (c.y - gy) / 15); b.visible = Math.abs(pitch || 0) < 0.6; }
    const ud = c.mesh.userData, ws = ud.wheels;
    const vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h), dt = game.gdt;
    // suspension: springs lean the body out of turns, dip the nose under braking and squash it on landings
    const S = c.sus || (c.sus = { roll: 0, rv: 0, pitch: 0, pv: 0, heave: 0, hv: 0, pvF: vF, ph: c.h, air: false, lvy: 0, droop: 0 });
    if (ud.bodyG && dt > 0){
      const air = c.y > gy + 0.05 && !c.onRamp, looping = Math.abs(pitch || 0) > 0.6;
      let tr = 0, tp = 0;
      // group AI: each car has its own springs and dampers (aiSus): a low sports car barely leans, an SUV leans and
      // bobs more, a lorry or the monster truck wallows. S.aF / S.aY keep the smoothed g-forces for the tyre-load sums
      const W = aiSus(c);
      if (!air && !looping){
        const dh = wrapA(c.h - S.ph), yaw = Math.abs(dh) < 0.5 ? dh / dt : 0, aF = clamp((vF - S.pvF) / dt, -40, 40), k = 1 - Math.exp(-dt * 14);
        S.aF = (S.aF || 0) + (aF - (S.aF || 0)) * k; S.aY = (S.aY || 0) + (vF * yaw - (S.aY || 0)) * k;
        tr = clamp(S.aY * W.rk * (c.susK || 1), -W.rm, W.rm);
        tp = clamp(-S.aF * W.pk * (c.susK || 1), -W.pm * 0.75, W.pm);
      } else S.aF = S.aY = 0;
      if (air) S.lvy = c.vy; else if (S.air) S.hv -= Math.min(2.4, Math.abs(S.lvy) * 0.11) * W.land;
      S.air = air;
      S.rv += ((tr - S.roll) * W.kr - S.rv * W.cr) * dt; S.roll = clamp(S.roll + S.rv * dt, -W.rm * 1.5, W.rm * 1.5);
      S.pv += ((tp - S.pitch) * W.kp - S.pv * W.cp) * dt; S.pitch = clamp(S.pitch + S.pv * dt, -W.pm * 1.4, W.pm * 1.4);
      S.hv += (-S.heave * W.kh / (c.susK || 1) - S.hv * W.ch) * dt; S.heave = clamp(S.heave + S.hv * dt, -0.2 * W.land, 0.12 * W.land);
      S.droop += ((air ? -0.09 : 0) - S.droop) * Math.min(1, dt * 10);
      ud.bodyG.rotation.set(S.pitch, 0, S.roll); ud.bodyG.position.y = S.heave + (ud.ride || 0);   // ride: kit ride height (group W)
      if (ud.tail && ud.tail !== tailMat) ud.tail.emissiveIntensity = (c === game.player ? keys.brake && !game.onFoot && !game.inPlane : c.braking) ? HDR * 1.9 : tailMat.emissiveIntensity * 1.1;
    }
    S.pvF = vF; S.ph = c.h;
    // hard braking heats the tyres until they glow orange, then they cool down
    if (ws && dt > 0){
      const hard = c === game.player && keys.brake && !game.onFoot && !game.inPlane && vF > 10 && c.y < 0.3;
      ud.tyreHeat = clamp((ud.tyreHeat || 0) + (hard ? 1.6 : -0.7) * dt, 0, 1);
      if (ud.tyreHeat > 0 && !ud.hotTire){ ud.hotTire = tireMat.clone(); ud.hotTire.emissive.setHex(0xff5a00); for (const wh of ws) wh.spin.children[0].material = ud.hotTire; }
      if (ud.hotTire){ ud.hotTire.emissiveIntensity = ud.tyreHeat * ud.tyreHeat * HDR * 1.4; ud.hotTire.color.setRGB(1, 1 - ud.tyreHeat * 0.35, 1 - ud.tyreHeat * 0.75); }
    }
    c.mesh.rotation.z = (c.spec && c.spec.bike ? clamp(-(c.steerVis || 0) * Math.min(1, Math.abs(vF) / 22) * 0.5, -0.5, 0.5) : 0) + (c.roll || 0);
    if (c.onWater){
      // floating: the hull sits on the wave under it and tips with the slope of the water (buoyancy keeps it level-ish)
      const W = waterSurf(c.x, c.z), sh = Math.sin(c.h), chh = Math.cos(c.h), slF = W.dx * sh + W.dz * chh, slR = W.dx * chh - W.dz * sh;
      c.bob = lerp(c.bob === undefined ? W.h : c.bob, W.h, Math.min(1, dt * 6)); c.mesh.position.y = c.bob - (c.spec && c.spec.amphib ? 0.18 : 0.5) + (c.wtLift || 0);
      c.mesh.rotation.x += Math.atan(-slF) * 0.8; c.mesh.rotation.z += Math.atan(slR) * 0.8; if (ud.prop) ud.prop.rotation.z += dt * 40; }
    if (ws){ ud.spinA += vF * dt / (ud.wheelR || WR); for (const wh of ws){ wh.spin.rotation.x = ud.spinA; wh.pivot.position.y = (wh.baseY || WR) + S.droop; if (wh.front) wh.pivot.rotation.y = (c.steerVis || 0) * 0.45; } }
  }
}
