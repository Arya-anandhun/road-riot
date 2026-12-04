// @ts-nocheck — converted from src/legacy/110-traffic-pedestrians.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, api, clamp, define, game, wrapA, afterBoot } from '@core';

/** boots exactly where src/legacy/110-traffic-pedestrians.js used to run (src/modules/index.ts) */
export const slot = '110-traffic-pedestrians';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly TCOL: any;
    readonly laneOf: any;
    seenByCam: any;
    placeTraffic: any;
    syncTraffic: any;
    planJunction: any;
    addTraffic: any;
    readonly focus: any;
    updateTraffic: any;
    readonly SHIRTS: any;
    readonly peds: any;
    readonly PED_PLACERS: any;
    updatePeds: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, camera, dyn, ROADS, makeCar, newCar, TRAFFIC_SPECS, makePerson, animPerson,
    collideWorld, syncMesh } = L;
  define({ placeTraffic: placeTrafficBase, planJunction: planJunctionBase, addTraffic: addTrafficBase,
    trafficGap: trafficGapBase, updateTraffic: updateTrafficBase });   // wrappable: wrap('placeTraffic', next => …)
  provide({ get TCOL(){ return TCOL; }, get laneOf(){ return laneOf; }, seenByCam, placeTraffic, syncTraffic,
    planJunction, addTraffic, get focus(){ return focus; }, updateTraffic, get SHIRTS(){ return SHIRTS; },
    get peds(){ return peds; }, get PED_PLACERS(){ return PED_PLACERS; }, updatePeds });
  // late binds (src/core/legacy-api.ts › afterBoot): names of modules that boot later, read from L once every module has
  // booted instead of through the facade on every call (this runs per car, per frame); before that, through L
  let laneOvertake = (t, dt, target) => L.laneOvertake(t, dt, target), laneSteer = (t, dt) => L.laneSteer(t, dt), wrecks = null;
  afterBoot(() => { ({ laneOvertake, laneSteer, wrecks } = L); });
  /* ================= traffic ================= */
  const TCOL = [0x6a5a8a, 0xe8dcd8, 0x8c3050, 0x2f3a5c, 0xd9a43a, 0x6a6474, 0x7fb3c7, 0x3c3550, 0xffb0c8];
  game.traffic = [];
  // Traffic drives on the left (as in Chennai), keeps a gap to the car in front, waits at busy junctions and turns
  // left or right on a smooth curve. Cars that fall far behind you quietly reappear on a road you can't see.
  const laneOf = (axis, c, dir) => axis === 'z' ? c + (dir > 0 ? 4.5 : -4.5) : c + (dir > 0 ? -4.5 : 4.5);
  const camFwd = new THREE.Vector3();
  function seenByCam(x, z){ camera.getWorldDirection(camFwd); const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1; return (dx * camFwd.x + dz * camFwd.z) / d / Math.hypot(camFwd.x, camFwd.z || 1e-6) > 0.35 && d < 420; }
  function placeTraffic(...a){ return api.placeTraffic.apply(this, a); }   // wrappable: wrap('placeTraffic', next => …)
  function placeTrafficBase(t, away){
    for (let tries = 0; tries < 30; tries++){
      t.axis = Math.random() < .5 ? 'x' : 'z'; t.dir = Math.random() < .5 ? 1 : -1;
      if (away){
        // somewhere 120-260 m from you, on a road, and preferably out of the camera's view
        const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 140, px = away.x + Math.sin(a) * d, pz = away.z + Math.cos(a) * d;
        t.c = nearestRoad(t.axis === 'z' ? px : pz); t.s = clamp(t.axis === 'z' ? pz : px, -470, 470);
      } else { t.c = ROADS[Math.floor(Math.random() * ROADS.length)]; t.s = -470 + Math.random() * 940; }
      t.lane = laneOf(t.axis, t.c, t.dir);
      const x = t.axis === 'z' ? t.lane : t.s, z = t.axis === 'z' ? t.s : t.lane;
      if (!away) break;
      if (Math.hypot(x - away.x, z - away.z) > 110 && (tries > 20 || !seenByCam(x, z)) && !game.traffic.some(o => o !== t && Math.abs(o.x - x) + Math.abs(o.z - z) < 14)) break;
    }
    t.baseSpeed = t.speed = 11 + Math.random() * 7;
    t.hit = 0; t.spin = 0; t.y = 0; t.vy = 0; t.turn = null; t.lastR = null; t.off = 0; t.hOff = 0; t.wait = 0; t.ghost = 0; t.ov = null;
    if (t.crushed){ t.crushed = false; t.mesh.scale.y = 1; } syncTraffic(t);
  }
  function syncTraffic(t){
    if (t.turn){
      const T = t.turn, u = T.u, v = 1 - u;
      t.x = v * v * T.p[0] + 2 * v * u * T.p[2] + u * u * T.p[4]; t.z = v * v * T.p[1] + 2 * v * u * T.p[3] + u * u * T.p[5];
      t.h = Math.atan2(v * (T.p[2] - T.p[0]) + u * (T.p[4] - T.p[2]), v * (T.p[3] - T.p[1]) + u * (T.p[5] - T.p[3]));
    } else if (t.axis === 'z'){ t.x = t.lane + t.off; t.z = t.s; t.h = (t.dir > 0 ? 0 : Math.PI) + t.hOff; } else { t.x = t.s; t.z = t.lane + t.off; t.h = (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2) + t.hOff; }
    t.vx = Math.sin(t.h) * t.speed; t.vz = Math.cos(t.h) * t.speed;
  }
  // pick straight on, left or right at the junction coming up (never off the edge of the city)
  function planJunction(...a){ return api.planJunction.apply(this, a); }   // wrappable: wrap('planJunction', next => …)
  function planJunctionBase(t, r){
    const opts = [];
    if (Math.abs(r + t.dir * 80) <= 480) opts.push(0, 0);
    for (const nd of [-1, 1]) if (!(Math.abs(t.c) >= 480 && Math.sign(t.c) === nd)) opts.push(nd);
    const pick = opts[Math.floor(Math.random() * opts.length)];
    if (!pick) return;
    const nAxis = t.axis === 'z' ? 'x' : 'z', nLane = laneOf(nAxis, r, pick), k = Math.abs(nLane - t.s);
    // quadratic curve: from here, through the corner where the two lanes cross, out along the new road
    const corner = t.axis === 'z' ? [t.lane, nLane] : [nLane, t.lane];
    const end = t.axis === 'z' ? [t.lane + pick * k, nLane] : [nLane, t.lane + pick * k];
    t.turn = { p: [t.x, t.z, corner[0], corner[1], end[0], end[1]], u: 0, len: k * 1.6, next: { axis: nAxis, c: r, dir: pick, lane: nLane, s: t.lane + pick * k } };
  }
  function addTraffic(...a){ return api.addTraffic.apply(this, a); }   // wrappable: wrap('addTraffic', next => …)
  function addTrafficBase(away){ const spec = TRAFFIC_SPECS[game.traffic.length % TRAFFIC_SPECS.length], t = newCar(makeCar(spec, TCOL[Math.floor(Math.random() * TCOL.length)], 'traffic'), spec); placeTraffic(t, away); game.traffic.push(t); return t; }
  for (let n = 0; n < 34; n++) addTraffic();
  const focus = () => game.inSpace || game.inRocket ? L.rocket : game.inPlane ? game.inPlane : game.onFoot ? game.ped : game.player;
  function trafficGap(...a){ return api.trafficGap.apply(this, a); }   // wrappable: wrap('trafficGap', next => …)
  function trafficGapBase(t, fx, fz){
    // distance to whatever is in front of this car in its lane (other traffic, police, the player, a wreck)
    let gap = 1e9;
    const look = o => { const dx = o.x - t.x, dz = o.z - t.z, ahead = dx * fx + dz * fz; if (ahead > 0.5 && ahead < 22 && Math.abs(dx * fz - dz * fx) < 2.6) gap = Math.min(gap, ahead); };
    for (const o of game.traffic) if (o !== t) look(o);
    for (const o of game.police) look(o);
    for (const o of wrecks || L.wrecks) look(o);
    if (L.SL_BLOCK) for (const o of L.SL_BLOCK) look(o);   // street events block the road
    return gap;
  }
  function updateTraffic(...a){ return api.updateTraffic.apply(this, a); }   // wrappable: wrap('updateTraffic', next => …)
  function updateTrafficBase(dt){
    const f = focus();
    for (const t of game.traffic){
      if (t.hit > 0){
        t.hit -= dt; t.vx *= Math.exp(-1.6 * dt); t.vz *= Math.exp(-1.6 * dt); t.x += t.vx * dt; t.z += t.vz * dt; t.h += t.spin * dt; t.spin *= Math.exp(-2 * dt);
        if (t.y > 0 || t.vy > 0){ t.vy -= game.GRAV * dt; t.y = Math.max(0, t.y + t.vy * dt); if (!t.y) t.vy = 0; }
        collideWorld(t);
        if (t.hit <= 0){
          // back on its wheels: rejoin the nearest lane if it's close and roughly facing the right way, otherwise wait to be towed
          const ax = Math.abs(Math.sin(t.h)) > Math.abs(Math.cos(t.h)) ? 'x' : 'z', dir = ax === 'z' ? Math.sign(Math.cos(t.h)) : Math.sign(Math.sin(t.h));
          const c = nearestRoad(ax === 'z' ? t.x : t.z), lane = laneOf(ax, c, dir), off = (ax === 'z' ? t.x : t.z) - lane;
          if (!t.crushed && Math.abs(off) < 6 && Math.abs(ax === 'z' ? t.z : t.x) < 470){
            Object.assign(t, { axis: ax, dir, c, lane, off, s: ax === 'z' ? t.z : t.x, speed: 0, turn: null, lastR: null });
            t.hOff = wrapA(t.h - (ax === 'z' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2)));
          } else if (f && Math.hypot(t.x - f.x, t.z - f.z) > 90 && !seenByCam(t.x, t.z)) placeTraffic(t, f);
          else t.hit = 0.5;
        }
      } else {
        let target = t.baseSpeed;
        const fx = Math.sin(t.h), fz = Math.cos(t.h);
        if (f){
          const dx = f.x - t.x, dz = f.z - t.z;
          const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
          if (ahead > 0 && ahead < 16 && side < 3) target = 0;
          if (game.onFoot && ahead > -1 && ahead < 3 && side < 1.8 && t.speed > 4){ game.ped.vx = fx * 10 + (dx * fz - dz * fx > 0 ? 1 : -1) * fz * 4; game.ped.vz = fz * 10; game.ped.vy = 4; game.ped.y = 0.05; }
        }
        if (t.ghost > 0) t.ghost -= dt;
        else { const gap = trafficGap(t, fx, fz); if (gap < 22) target = Math.min(target, t.baseSpeed * clamp((gap - 6) / 12, 0, 1)); }
        // stuck behind something that isn't moving (you, a wreck, a parked car)? wait, then steer round it (laneOvertake)
        target = laneOvertake(t, dt, target);
        t.braking = target < t.speed - 1;
        t.speed += (target - t.speed) * Math.min(1, dt * (target < t.speed ? 4 : 1.5));
        if (t.turn){
          const T = t.turn; T.u += t.speed * dt / T.len;
          if (T.u >= 1){ Object.assign(t, T.next); t.turn = null; t.lastR = null; t.off = 0; t.hOff = 0; }
        } else {
          t.s += t.dir * t.speed * dt;
          if (!laneSteer(t, dt)){ t.off *= Math.exp(-1.2 * dt); t.hOff = wrapA(t.hOff) * Math.exp(-2 * dt); }
          // the next junction ahead: decide what to do just before reaching it
          const r = ROADS.find(R => (R - t.s) * t.dir > 0 && (R - t.s) * t.dir < 14.5);
          if (r !== undefined && r !== t.lastR && t.off * t.off < 1){ t.lastR = r; planJunction(t, r); }
          if (Math.abs(t.s) > 500 && f) placeTraffic(t, f);
        }
        syncTraffic(t);
      }
      syncMesh(t);
    }
    // keep traffic around you: cars left far behind come back on roads near you
    if (f && game.state === 'play') for (const t of game.traffic) if (t.hit <= 0 && !t.turn && Math.hypot(t.x - f.x, t.z - f.z) > 300 && Math.random() < dt * 2) placeTraffic(t, f);
  }

  /* ================= pedestrians ================= */
  // people stroll the sidewalks near you and hop out of the way of fast cars
  const SHIRTS = [0xff6fa8, 0x4fd8c8, 0xffd166, 0xfbf6ee, 0x8a6cff, 0xff8a6a, 0x2f3a5c, 0x9dff6a, 0xe8dcd8, 0xc8102e];
  const peds = [];
  for (let n = 0; n < 26; n++){ const m = makePerson(SHIRTS[n % SHIRTS.length]); m.visible = false; m.traverse(o => { o.castShadow = false; }); peds.push({ m, on: false, fresh: true, x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0, phase: Math.random() * 6, dodge: 0 }); }
  const PED_PLACERS = [];   // (p, f, near) => true if it placed the person somewhere outside the city grid (it can set p.s0/p.s1, the ends of the walk)
  function placePed(p, f, near){
    p.s0 = p.s1 = undefined;
    for (const fn of PED_PLACERS) if (fn(p, f, near)) return;
    for (let k = 0; k < 20; k++){
      const c = nearestRoad(f.x + (Math.random() - .5) * 260), c2 = nearestRoad(f.z + (Math.random() - .5) * 260), alongZ = Math.random() < .5;
      p.axis = alongZ ? 'z' : 'x'; p.lane = (alongZ ? c : c2) + (Math.random() < .5 ? -10.9 : 10.9) + (Math.random() - .5) * 0.8;
      p.s = (alongZ ? f.z : f.x) + (Math.random() - .5) * 260; p.dir = Math.random() < .5 ? 1 : -1; p.speed = 1.1 + Math.random() * 0.7;
      const x = alongZ ? p.lane : p.s, z = alongZ ? p.s : p.lane, d = Math.hypot(x - f.x, z - f.z);
      if (Math.abs(p.s) < 488 && d > (near ? 8 : 45) && d < (near ? 90 : 150)){ p.x = x; p.z = z; p.on = true; p.y = 0; p.vy = 0; p.dodge = 0; p.stay = 0; return; }
    }
    p.on = false;
  }
  function updatePeds(dt){
    const f = game.state === 'play' && game.player ? focus() : null, show = !!f && !game.inPlane && (game.mode === 'free' || game.mode === 'race');
    for (const p of peds){
      if (!show){ p.m.visible = false; p.on = false; p.fresh = true; continue; }
      if (p.ko > 0){ p.ko -= dt; p.m.rotation.x = -Math.PI / 2 + 0.1; p.m.position.set(p.x, 0.15, p.z); animPerson(p.m, 0, 0, false); if (p.ko <= 0){ p.m.rotation.x = 0; p.on = false; } continue; }
      if (!p.on || Math.hypot(p.x - f.x, p.z - f.z) > 175){ placePed(p, f, p.fresh); p.fresh = false; if (!p.on){ p.m.visible = false; continue; } }
      // dodge: if a fast car is heading for them, jump sideways out of its path
      const cars = game.onFoot ? game.traffic : [game.player];
      for (const c of cars){
        const cv = Math.hypot(c.vx, c.vz); if (cv < 6 || p.dodge > 0) continue;
        const dx = p.x - c.x, dz = p.z - c.z, ahead = (dx * c.vx + dz * c.vz) / cv, side = (dx * c.vz - dz * c.vx) / cv;
        if (ahead > -1 && ahead < cv * 0.6 + 3 && Math.abs(side) < 2.4){
          const sd = side >= 0 ? 1 : -1; p.vx = c.vz / cv * sd * 7; p.vz = -c.vx / cv * sd * 7; p.vy = 2.8; p.dodge = 1.2;
        }
      }
      if (p.dodge > 0){
        p.dodge -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vy -= 18 * dt; p.y = Math.max(0, p.y + p.vy * dt); p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2;
        p.m.rotation.x = p.y > 0.05 ? -0.5 : 0;
        if (p.dodge <= 0){ p.m.rotation.x = 0; if (p.axis === 'z'){ p.s = p.z; } else { p.s = p.x; } }
      } else if (p.stay > 0){ p.stay -= dt;   // stopped to film you, call the police or argue
      } else {
        p.s += p.dir * p.speed * dt;
        const tx = p.axis === 'z' ? p.lane : p.s, tz = p.axis === 'z' ? p.s : p.lane;
        p.x += (tx - p.x) * Math.min(1, dt * 2); p.z += (tz - p.z) * Math.min(1, dt * 2);
        if (p.s1 !== undefined ? (p.dir > 0 ? p.s > p.s1 : p.s < p.s0) : Math.abs(p.s) > 490) p.dir *= -1;
        p.m.rotation.y = p.axis === 'z' ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        p.phase += dt * p.speed * 4.2;
      }
      // group T: people far away are only a dot, so they aren't drawn or animated (they keep walking)
      const pdx = p.x - camera.position.x, pdz = p.z - camera.position.z, pD = (GFX_HIGH ? 130 : 85) * dyn.detail;
      if (pdx * pdx + pdz * pdz > pD * pD){ p.m.visible = false; continue; }
      animPerson(p.m, p.phase, p.dodge > 0 ? 0.3 : p.stay > 0 ? 0.04 : 0.75, false);
      p.m.position.set(p.x, p.y, p.z); p.m.visible = true;
    }
  }
}
