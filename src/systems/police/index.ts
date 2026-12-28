// @ts-nocheck — converted from src/legacy/120-police-code-red.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, EXTRA_SPOTS, ST, clamp, fmtR, game, gameEvent, wrapA } from '@core';

/** boots exactly where src/legacy/120-police-code-red.js used to run (src/modules/index.ts) */
export const slot = '120-police-code-red';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly policePool: any;
    readonly swatPool: any;
    spawnPolice: any;
    removePolice: any;
    readonly heli: any;
    readonly spikes: any;
    readonly roadblocks: any;
    spawnSpike: any;
    spawnRoadblock: any;
    rebuildStatics: any;
    clearHeatStuff: any;
    readonly COP_ROLES: any;
    readonly chase: any;
    readonly wrecks: any;
    readonly chasePay: any;
    copTactic: any;
    relToPlayer: any;
    hurtCop: any;
    clearWrecks: any;
    updateWrecks: any;
    shotCam: any;
    cineCam: any;
  }
}

export function init(): void {
  const { nearestRoad, inBuilding, scene, camera, XMIN, ZMAX, hillRoad, inHillBox, roadNear, hillH, groundAt, ramps,
    trimMat, chromeMat, makeCar, newCar, COP, SWAT, collideWorld, syncMesh, seenByCam, focus } = L;
  provide({ get policePool(){ return policePool; }, get swatPool(){ return swatPool; }, spawnPolice, removePolice,
    get heli(){ return heli; }, get spikes(){ return spikes; }, get roadblocks(){ return roadblocks; }, spawnSpike,
    spawnRoadblock, rebuildStatics, clearHeatStuff, get COP_ROLES(){ return COP_ROLES; },
    get chase(){ return chase; }, get wrecks(){ return wrecks; }, get chasePay(){ return chasePay; }, copTactic,
    relToPlayer, hurtCop, clearWrecks, updateWrecks, shotCam, cineCam });
  /* ================= police, helicopter, spikes, roadblocks ================= */
  game.police = []; const policePool = [], swatPool = [];
  function spawnPolice(swat){
    let m = (swat ? swatPool : policePool).pop(); if (!m) m = swat ? makeCar(SWAT, 0x1d2240, 'police') : makeCar(COP, 0, 'police'); m.visible = true;
    const c = newCar(m, swat ? SWAT : COP); c.stuck = 0; c.swat = !!swat; c.ph = Math.random(); const f0 = focus();
    const f = L.SLS.on && game.heat > 0 && game.mode === 'free' && L.AHP().fan ? { x: L.SLS.x, z: L.SLS.z, y: 0, h: f0.h, vx: 0, vz: 0 } : f0;   // while they search, new cars join the search, not you (group AH)
    c.role = swat ? 'ram' : COP_ROLES[game.copN++ % COP_ROLES.length]; c.side = Math.random() < 0.5 ? -1 : 1; c.hp = swat ? 2.2 : 1;
    if (m.userData.flash) m.userData.flash.visible = true;
    for (let k = 0; k < 12; k++){
      const a = Math.random() * Math.PI * 2, d = 130 + Math.random() * 50;
      let x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d;
      if (Math.random() < .5) x = nearestRoad(x); else z = nearestRoad(z);
      if (x > XMIN && x < 490 && z > -490 && z < ZMAX && !inBuilding(x, z, 1) && (k > 8 || !seenByCam(x, z))){ c.x = x; c.z = z; break; }
      c.x = nearestRoad(f.x); c.z = clamp(f.z + 150, -480, 480);
    }
    // out of the city (an island, the beach, the airport): the local police turn up near you instead of driving 2 km
    if (!(f.x > XMIN - 20 && f.x < 500 && f.z > -500 && f.z < ZMAX + 20)){
      for (let k = 0; k < 40; k++){ const a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 60, x = f.x + Math.sin(a) * d, z = f.z + Math.cos(a) * d;
        if (L.onLand(x, z) && !inBuilding(x, z, 1) && L.clearAt(x, z, 3)){ c.x = x; c.z = z; break; } }
    }
    c.h = Math.atan2(f.x - c.x, f.z - c.z);
    // chasing you up the hill: start on the hill road some way behind you
    const rn = inHillBox(f.x, f.z) && f.z > 505 ? roadNear(f.x, f.z, f.y) : null;
    if (rn && rn.i > 75){ const k = rn.i - 60 - Math.floor(Math.random() * 25); c.x = hillRoad.x[k]; c.z = hillRoad.z[k]; c.y = c.gy = hillRoad.y[k]; c.h = Math.atan2(hillRoad.tx[k], hillRoad.tz[k]); }
    if (L.planeChase.active) L.planeChase.place(c);   // after a plane you took: through the airport gate
    game.police.push(c);
  }
  function removePolice(c){ const i = game.police.indexOf(c); if (i >= 0) game.police.splice(i, 1); L.repairCar(c); c.mesh.visible = false; (c.swat ? swatPool : policePool).push(c.mesh); }
  function clearPolice(){ while (game.police.length) removePolice(game.police[0]); }
  // helicopter
  const heli = { active: false, x: 0, z: 0, y: 45, mesh: new THREE.Group() };
  {
    const body = new THREE.MeshLambertMaterial({ color: 0x1c1a2c }), stripe = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); heli.mesh.add(m); return m; };
    add(new THREE.SphereGeometry(2.2, 14, 10), body, 0, 0, 0.5).scale.set(1, 0.85, 1.4);
    add(new THREE.BoxGeometry(0.6, 0.6, 7), body, 0, 0.4, -4.5);
    add(new THREE.BoxGeometry(4.6, 0.12, 0.3), stripe, 0, -0.2, 0.5);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.15, 0.15, 4), body, sx * 1.4, -2.1, 0.5);
    heli.rotor = add(new THREE.BoxGeometry(12, 0.08, 0.5), body, 0, 2.1, 0.5);
    heli.tail = add(new THREE.BoxGeometry(0.08, 2.4, 0.3), body, 0.4, 0.8, -7.8);
    heli.light = add(new THREE.BoxGeometry(0.5, 0.3, 0.5), new THREE.MeshBasicMaterial({ color: 0xff2040 }), 0, -1.8, 1.8);
    heli.cone = new THREE.Mesh(new THREE.ConeGeometry(9, 44, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide }));
    heli.cone.position.y = -22; heli.mesh.add(heli.cone);
    // the searchlight hangs in the scene itself, not under the (hidden) helicopter: a light that appears or disappears
    // changes the light count every shader was built for, and three then rebuilds them all (a long freeze). It is
    // always there, dark (intensity 0) until the helicopter switches it on; chases-drag moves it with the helicopter.
    heli.spot = new THREE.SpotLight(0xfff6d8, 0, 140, 0.3, 0.5, 1); scene.add(heli.spot, heli.spot.target);
    heli.mesh.visible = false; scene.add(heli.mesh);
  }
  const spikes = [], roadblocks = [];
  const spikeBase = new THREE.MeshLambertMaterial({ color: 0x2a2433 }), spikeTip = new THREE.MeshLambertMaterial({ color: 0xd8d0e0 });
  // a spot on the road ahead of you for spikes and roadblocks: on the city grid, up the hill road, or on the roads of the
  // new districts, highway and islands. Nowhere sensible (open sand, the sea, a field)? Then nothing is placed.
  function aheadOnRoad(dist){
    const f = focus(), fx = Math.sin(f.h), fz = Math.cos(f.h);
    if (Math.abs(f.x) < 476 && Math.abs(f.z) < 476){
      if (Math.abs(fx) > Math.abs(fz)){ const z = nearestRoad(f.z); return { x: clamp(f.x + Math.sign(fx) * dist, -470, 470), z, h: Math.PI / 2, y: 0 }; }
      const x = nearestRoad(f.x); return { x, z: clamp(f.z + Math.sign(fz) * dist, -470, 470), h: 0, y: 0 };
    }
    if (inHillBox(f.x, f.z) && f.z > 505){
      const R = roadNear(f.x, f.z, f.y); if (!R) return null;
      const dir = Math.sign(fx * hillRoad.tx[R.i] + fz * hillRoad.tz[R.i]) || 1, step = hillRoad.len / hillRoad.n, k = clamp(R.i + dir * Math.round(dist / step), 2, hillRoad.n - 3);
      return { x: hillRoad.x[k], z: hillRoad.z[k], y: hillRoad.y[k], h: Math.atan2(hillRoad.tx[k], hillRoad.tz[k]) };
    }
    let best = null, bs = 1e9;
    for (const p of EXTRA_SPOTS){ const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); if (d < dist - 45 || d > dist + 45) continue;
      const off = Math.abs(wrapA(Math.atan2(dx, dz) - f.h)); if (off > 0.55) continue; const sc = off * 60 + Math.abs(d - dist); if (sc < bs){ bs = sc; best = p; } }
    return best ? { x: best.x, z: best.z, y: groundAt(best.x, best.z), h: best.h || 0 } : null;
  }
  function spawnSpike(at, half){
    const p = at || aheadOnRoad(85); if (!p) return; const g = new THREE.Group(), hw = half || 8;   // half: half the strip's length across the road
    const b = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.12, 1.2), spikeBase); b.position.y = 0.06; g.add(b);
    for (let k = -hw + 0.5; k <= hw - 0.5; k += 1){ const s = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 4), spikeTip); s.position.set(k, 0.28, 0); g.add(s); }
    g.position.set(p.x, p.y || 0, p.z); g.rotation.y = p.h;
    scene.add(g); spikes.push({ x: p.x, z: p.z, y: p.y || 0, h: p.h, mesh: g, life: 30, half: hw + 0.5 });
  }
  function spawnRoadblock(){
    const p = aheadOnRoad(130), cars = []; if (!p) return;
    const cx = Math.cos(p.h), cz = -Math.sin(p.h);   // across the road
    for (const off of [-6, 0, 6]){
      const m = policePool.pop() || makeCar(COP, 0, 'police'); m.visible = true; m.rotation.set(0, 0, 0);
      m.position.set(p.x + cx * off, p.y || 0, p.z + cz * off); m.rotation.y = p.h + Math.PI / 2; cars.push(m);
    }
    const rb = { x: p.x, z: p.z, h: p.h, cars, life: 40 }; roadblocks.push(rb); rebuildStatics();
    // a spike strip on one side of the road just before the block: swerve to the other side, through the gap (group R)
    const f = focus(), ux = Math.sin(p.h), uz = Math.cos(p.h), sg = Math.sign((f.x - p.x) * ux + (f.z - p.z) * uz) || 1, side = Math.random() < 0.5 ? -1 : 1;
    spawnSpike({ x: p.x + ux * sg * 26 + cx * side * 4.4, z: p.z + uz * sg * 26 + cz * side * 4.4, y: p.y || 0, h: p.h }, 4.8);
    if (game.mode === 'free') L.dispatchMsg(L.RX_LINES.block[Math.floor(Math.random() * L.RX_LINES.block.length)]);
  }
  function rebuildStatics(){
    game.statics = game.statics.filter(s => s.perm);
    for (const rb of roadblocks) for (const m of rb.cars){ const cx = Math.cos(rb.h), cz = -Math.sin(rb.h); for (const o of [-1.2, 1.2]) game.statics.push({ x: m.position.x + cx * o, z: m.position.z + cz * o, r: 1.3 }); }
  }
  function clearHeatStuff(){
    clearPolice(); for (const s of spikes) scene.remove(s.mesh); spikes.length = 0;
    for (const rb of roadblocks) for (const m of rb.cars){ m.visible = false; policePool.push(m); } roadblocks.length = 0; rebuildStatics();
    heli.active = false; heli.mesh.visible = false; heli.spot.intensity = 0;
  }

  /* ================= Code Red: police tactics, takedowns, wrecks and the getaway ================= */
  // every police car gets a job: rammers drive straight into you, flankers ride alongside to box you in,
  // blockers race ahead and brake in front of you
  const COP_ROLES = ['ram', 'flank', 'box', 'flank', 'ram', 'box'];
  game.copN = 0;
  const chase = { t: 0, takedowns: 0, bounty: 0 };
  const wrecks = [];
  game.tdCam = null; let tdNext = 0; game.getaway = null; game.pitCD = 0;
  const chasePay = () => chase.bounty + 1000 * game.heat + Math.round(chase.t) * 20 * game.heat;
  // change where a police car is heading depending on its job (only once it can see you and is close)
  function copTactic(p, T, f, dist){
    if (T.way || dist > 50 || game.onFoot || game.inPlane) return T;
    const fs = Math.sin(f.h), fc = Math.cos(f.h), sp = Math.hypot(f.vx || 0, f.vz || 0);
    if (sp < 8) return T;
    if (p.role === 'box'){ const a = 12 + sp * 0.35; return { x: f.x + fs * a, z: f.z + fc * a, way: false }; }
    if (p.role === 'flank') return { x: f.x + fs * 1.5 + fc * 3.4 * p.side, z: f.z + fc * 1.5 - fs * 3.4 * p.side, way: false };
    return T;
  }
  // where a car is compared with the player: lf = metres in front, lr = metres to the side
  function relToPlayer(o){ const dx = o.x - game.player.x, dz = o.z - game.player.z, s = Math.sin(game.player.h), c = Math.cos(game.player.h); return { lf: dx * s + dz * c, lr: dx * c - dz * s }; }
  function hurtCop(c, amt, wx, wz, byPlayer){
    if (c.wreckT !== undefined || amt <= 0) return;
    c.hp -= amt; L.damageCar(c, Math.min(0.5, amt * 0.5), wx, wz);
    if (c.hp <= 0) wreckCop(c, byPlayer);
  }
  function wreckCop(c, byPlayer){ if (L.planeChase.active) byPlayer = false;   // the chase after a plane never pays
    const i = game.police.indexOf(c); if (i >= 0) game.police.splice(i, 1);
    c.wreckT = 25; c.spin = (Math.random() - 0.5) * 6; c.dmg = Math.max(c.dmg || 0, 0.9); wrecks.push(c);
    const ud = c.mesh.userData; if (ud.bar) ud.bar.forEach(m => m.color.setHex(0x16161c)); if (ud.flash) ud.flash.visible = false;
    L.emitSparks(c.x, 0.7, c.z, 20); L.emitShards(c.x, 1, c.z, 22, c.vx, c.vz); emitDebris(c);
    L.blip(65, .5, 'sawtooth'); L.blip(2400, .07, 'square'); game.shake = Math.max(game.shake, 0.6);
    if (!byPlayer || game.mode !== 'free') return;
    chase.takedowns++; ST.cops++; gameEvent('takedown', { swat: !!c.swat }); const r = (c.swat ? 3000 : 1500) * Math.max(1, game.heat); chase.bounty += r;
    L.addStyle(c.swat ? 'SWAT TAKEDOWN' : 'COP TAKEDOWN', 600);
    L.banner('TAKEDOWN!', `+${fmtR(r)} · bounty ${fmtR(chase.bounty)}`, 'var(--gold)', 1);
    L.dispatchMsg(c.swat ? 'SWAT unit down! Send backup' : 'Unit down! Unit down!');
    // slow-motion replay of the crash (not every single time, or it gets in the way)
    const now = performance.now();
    if (now > tdNext && !game.onFoot){ tdNext = now + 7000; game.tdCam = { c, t: 0, dur: 1.7, side: Math.random() < 0.5 ? -1 : 1 }; }
  }
  function clearWrecks(){ while (wrecks.length) parkWreck(wrecks.pop()); }
  function parkWreck(c){ L.repairCar(c); delete c.wreckT; const ud = c.mesh.userData; if (ud.flash) ud.flash.visible = true; c.mesh.visible = false; (c.swat ? swatPool : policePool).push(c.mesh); }
  // wrecked police cars slide to a stop and sit there smoking, then get towed away once you're not looking
  function updateWrecks(dt){
    const f = focus();
    for (let i = wrecks.length - 1; i >= 0; i--){
      const c = wrecks[i], k = Math.exp(-2.4 * dt);
      c.vx *= k; c.vz *= k; c.spin *= Math.exp(-2 * dt); c.h += c.spin * dt; c.x += c.vx * dt; c.z += c.vz * dt;
      collideWorld(c); syncMesh(c);
      c.smk = (c.smk || 0) + dt * 9;
      while (c.smk > 1){ c.smk--; const p = L.smokePool[game.smokeIdx++ % L.smokePool.length]; p.s.position.set(c.x + Math.sin(c.h) * 1.4 + (Math.random() - .5) * 0.6, (c.y || 0) + 1.1, c.z + Math.cos(c.h) * 1.4 + (Math.random() - .5) * 0.6); p.life = 1.8; p.vx = (Math.random() - .5) * 0.6; p.vz = (Math.random() - .5) * 0.6; p.s.visible = true; p.s.scale.setScalar(0.7); p.spinR = (Math.random() - .5); p.s.material.color.setRGB(0.32, 0.31, 0.34); }
      c.wreckT -= dt;
      if (c.wreckT <= 0 && (!f || Math.hypot(f.x - c.x, f.z - c.z) > 80 || !seenByCam(c.x, c.z))){ wrecks.splice(i, 1); parkWreck(c); }
    }
    updateDebris(dt);
  }
  // big bits that fly off in a crash: a bumper, a door panel and a wheel trim
  const debris = [];
  {
    const geos = [new THREE.BoxGeometry(1.5, 0.2, 0.26), new THREE.BoxGeometry(0.8, 0.04, 0.55), new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14).rotateZ(Math.PI / 2)];
    for (let i = 0; i < 9; i++){ const m = new THREE.Mesh(geos[i % 3], trimMat); m.visible = false; m.castShadow = true; scene.add(m); debris.push({ m, kind: i % 3, life: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0 }); }
  }
  let debrisIdx = 0;
  function emitDebris(c){
    for (let k = 0; k < 3; k++){
      const d = debris[debrisIdx++ % debris.length], m = d.m;
      m.material = d.kind === 2 ? chromeMat : (c.mesh.userData.bodyMat || trimMat);
      m.position.set(c.x + (Math.random() - .5) * 2, (c.y || 0) + 0.8, c.z + (Math.random() - .5) * 2); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      d.vx = c.vx * 0.6 + (Math.random() - .5) * 8; d.vz = c.vz * 0.6 + (Math.random() - .5) * 8; d.vy = 2.6 + Math.random() * 3.2; d.sx = (Math.random() - .5) * 14; d.sy = (Math.random() - .5) * 14; d.life = 12; d.gy = c.gy || 0; m.visible = true;
    }
  }
  function updateDebris(dt){
    for (const d of debris){ if (d.life <= 0) continue; d.life -= dt; const m = d.m;
      if (m.position.y > d.gy + 0.08 || d.vy > 0){ d.vy -= game.GRAV * dt; m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt; m.rotation.x += d.sx * dt; m.rotation.y += d.sy * dt;
        if (m.position.y <= d.gy + 0.08){ m.position.y = d.gy + 0.08; d.vy = d.vy < -3 ? -d.vy * 0.3 : 0; d.vx *= 0.45; d.vz *= 0.45; d.sx *= 0.4; d.sy *= 0.4; if (!d.vy){ m.rotation.x = d.kind === 2 ? 0 : 0; m.rotation.z = d.kind === 2 ? Math.PI / 2 : 0; } } }
      if (d.life <= 0) m.visible = false; }
  }
  // cinematic cameras: a slow-motion shot of a police car crashing, and a roadside shot of you driving away after an escape
  function cinePos(x, y, z, fx, fz, ahead, side){
    for (const [a, sd] of [[ahead, side], [ahead, -side], [ahead * 0.6, side * 0.7], [ahead * 0.6, -side * 0.7]]){
      const px = x + fx * a + fz * sd, pz = z + fz * a - fx * sd;
      if (inBuilding(px, pz, 1.5) || !L.lineClear(px, pz, x, z)) continue;
      let py = y; if (inHillBox(px, pz)) py = Math.max(py, hillH(px, pz) + 1.3);
      return new THREE.Vector3(px, py, pz);
    }
    return null;
  }
  // camShot: a scripted camera (cutscene shots, the switch swoop); it returns false when it has nothing to show
  game.camShot = null;
  // cutscene shots: a cutscene line can carry a shot as its 4th item: 'orbit' circles you, 'low' looks up at the car from the road,
  // 'close' is a close-up from beside the window, 'wide' is a high view over the city, 'top' looks down from above.
  // { shot, at: { x, z } } points the shot at a place instead of at you.
  function shotCam(s){
    const o = typeof s === 'string' ? { shot: s } : s, side = Math.random() < 0.5 ? -1 : 1;
    let t = 0, a0 = null, last = null;
    const fn = realDt => {
      t += realDt;
      const f = o.at || focus(); if (!f) return false;
      const x = f.x, z = f.z, y = o.at ? (o.at.y !== undefined ? o.at.y : groundAt(x, z)) : (f.y || 0), h = o.at ? (o.at.h || 0) : f.h, fx = Math.sin(h), fz = Math.cos(h);
      const foot = !o.at && game.onFoot;
      // a spot beside the subject that isn't inside a wall or a stunt ramp, and can see it
      const pick = (py, ahead, sd) => { for (const [a, q] of [[ahead, sd], [ahead, -sd], [ahead * 0.6, sd * 0.7], [ahead * 0.6, -sd * 0.7], [-ahead, sd]]){
        const px = x + fx * a + fz * q, pz = z + fz * a - fx * q;
        if (inBuilding(px, pz, py + 0.5) || !L.lineClear(px, pz, x, z) || ramps.some(r => r.kind === 'slope' && Math.abs(px - r.x) < r.w / 2 + 1 && Math.abs(pz - r.z) < r.len / 2 + 1)) continue;
        return new THREE.Vector3(px, inHillBox(px, pz) ? Math.max(py, hillH(px, pz) + 0.6) : py, pz); } return null; };
      let P = null, ly = y + 1.1;
      if (o.shot === 'orbit'){
        if (a0 === null) a0 = h + side * 0.9;
        const a = a0 + t * 0.3 * side;
        for (const r of o.at ? [16, 11, 7] : [8, 5.5, 3.6]){ const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (!inBuilding(px, pz, y + 2.5)){ P = new THREE.Vector3(px, y + (o.at ? 4 : 2.3), pz); break; } }
      } else if (o.shot === 'low'){ P = pick(y + 0.5, Math.max(4.5, 7 - t * 0.35), 2.6 * side); ly = y + 1.3; }
      else if (o.shot === 'close'){ P = pick(y + (foot ? 1.65 : 1.5), foot ? 1.8 : 1.2, (foot ? 1.2 : 3.6) * side); ly = y + (foot ? 1.55 : 1.15); }
      else if (o.shot === 'wide'){
        if (a0 === null) a0 = h + Math.PI + side * 0.6;
        for (const k of [0, 1.2, -1.2, 2.4, -2.4]){ const a = a0 + k + t * 0.04 * side, px = x + Math.sin(a) * 80, pz = z + Math.cos(a) * 80; if (!inBuilding(px, pz, y + 40)){ P = new THREE.Vector3(px, y + 40, pz); break; } }
        ly = y + 3;
      } else if (o.shot === 'top'){ const a = h + t * 0.15; P = new THREE.Vector3(x + Math.sin(a) * 6, y + 32, z + Math.cos(a) * 6); ly = y; }
      if (!P) P = last;   // blocked for a moment: hold the camera where it was
      if (!P && o.at){ P = new THREE.Vector3(x + 6, y + 32, z + 6); ly = y; }
      if (!P) return false;
      last = P; camera.position.copy(P); camera.lookAt(x, ly, z); return true;
    };
    fn.cine = true; return fn;
  }
  function cineCam(realDt){
    if (!game.tdCam && !game.getaway) return game.camShot(realDt) !== false;
    const T = game.tdCam || game.getaway; T.t += realDt;
    const c = game.tdCam ? game.tdCam.c : focus(), cy = c.y || 0;
    if (!T.pos){
      const sp = Math.hypot(c.vx || 0, c.vz || 0), fx = sp > 2 ? c.vx / sp : Math.sin(c.h), fz = sp > 2 ? c.vz / sp : Math.cos(c.h);
      T.pos = game.tdCam ? cinePos(c.x, cy + 1.5, c.z, fx, fz, 6, 7 * T.side) : cinePos(c.x, cy + 0.9, c.z, fx, fz, 24, 3.6);
      if (!T.pos){ if (game.tdCam) game.tdCam = null; else game.getaway = null; return false; }
    }
    camera.position.copy(T.pos); camera.lookAt(c.x, cy + 0.8, c.z);
    if (T.t > T.dur){ if (game.tdCam) game.tdCam = null; else game.getaway = null; }
    return true;
  }
}
