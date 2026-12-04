// @ts-nocheck — converted from src/legacy/140-race.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, clamp, game, lerp, wrapA } from '@core';

/** boots exactly where src/legacy/140-race.js used to run (src/modules/index.ts) */
export const slot = '140-race';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly COAST: any;
    readonly RW: any;
    cityRW: any;
    readonly RIVALS: any;
    readonly cpRing: any;
    readonly cpGroup: any;
    readonly nextGroup: any;
    readonly arrow: any;
    readonly arrowMat: any;
    pointArrow: any;
    showCheckpoint: any;
    clearRivals: any;
    spawnRivals: any;
    readonly progOf: any;
    updateRivals: any;
    racePosition: any;
    readonly ord: any;
  }
}

export function init(): void {
  const { makeLabel, scene, camera, groundAt, RIMS, makeCar, newCar, freeObj, CARS, vFr, stepCar, collideWorld,
    syncMesh, focus } = L;
  provide({ get COAST(){ return COAST; }, get RW(){ return RW; }, cityRW, get RIVALS(){ return RIVALS; },
    get cpRing(){ return cpRing; }, get cpGroup(){ return cpGroup; }, get nextGroup(){ return nextGroup; },
    get arrow(){ return arrow; }, get arrowMat(){ return arrowMat; }, pointArrow, showCheckpoint, clearRivals,
    spawnRivals, get progOf(){ return progOf; }, updateRivals, racePosition, get ord(){ return ord; } });
  /* ================= race ================= */
  const COAST = [[0,-320],[160,-320],[400,-320],[480,-160],[480,160],[320,320],[80,400],[-160,400],[-400,320],[-400,80],[-240,-80],[-240,-320],[0,-320]];
  game.ROUTE = COAST.slice();   // the checkpoints of the track being raced (see TRACKS)
  const RW = [];               // the points the rival drivers aim for
  // city tracks run along the roads: where two checkpoints aren't on the same road, the rivals turn at the corner between them
  function cityRW(){ RW.length = 0; for (let i = 1; i < game.ROUTE.length; i++){ const [x1, z1] = game.ROUTE[i - 1], [x2, z2] = game.ROUTE[i]; if (x1 !== x2 && z1 !== z2) RW.push({ x: x2, z: z1, cp: i }); RW.push({ x: x2, z: z2, cp: i }); } }
  cityRW();
  const RIVALS = [['Arjun', 'sunset', 0x5ef2ff], ['Meera', 'kaze', 0xffd166], ['Kabir', 'rally', 0x8a6cff], ['Zoya', 'sunset', 0xfff3f8], ['Dev', 'kaze', 0xffb08a]];
  game.rivals = [];
  const cpMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: .9 });
  const cpRing = new THREE.Mesh(new THREE.TorusGeometry(10, 0.7, 8, 48), cpMat);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: .35, depthWrite: false });
  const cpBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 140, 8, 1, true), beamMat); cpBeam.position.y = 70;
  const cpGroup = new THREE.Group(); cpGroup.add(cpRing, cpBeam); cpRing.position.y = 9.5; scene.add(cpGroup); cpGroup.visible = false;
  const nextGroup = new THREE.Group(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 80, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .18, depthWrite: false })); m.position.y = 40; nextGroup.add(m); } scene.add(nextGroup); nextGroup.visible = false;
  const arrow = new THREE.Group(); const arrowMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff });
  { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 4), arrowMat); cone.rotation.x = Math.PI / 2; arrow.add(cone); }
  scene.add(arrow); arrow.visible = false;
  function pointArrow(tx, tz){ const f = focus(); arrow.position.set(f.x, (f.y || 0) + (game.onFoot ? 3 : game.inPlane ? 7 : 4.2) + Math.sin(game.time * 4) * .15, f.z); arrow.rotation.y = Math.atan2(tx - f.x, tz - f.z); }
  game.race = { state: 'off', t: 0, cp: 1, count: 0, order: [] };
  function showCheckpoint(){
    const [x, z] = game.ROUTE[game.race.cp], [px, pz] = game.ROUTE[game.race.cp - 1];
    cpGroup.position.set(x, 0, z); cpRing.rotation.y = Math.atan2(x - px, z - pz); cpGroup.visible = true;
    const last = game.race.cp === game.ROUTE.length - 1, col = last ? 0xffd166 : 0x5ef2ff, laps = game.race.laps || 1, per = (game.ROUTE.length - 1) / laps;
    cpMat.color.setHex(col); beamMat.color.setHex(col);
    if (!last){ nextGroup.position.set(game.ROUTE[game.race.cp + 1][0], 0, game.ROUTE[game.race.cp + 1][1]); nextGroup.visible = true; } else nextGroup.visible = false;
    $('raceInfo').textContent = last ? 'Final checkpoint · Finish' : (laps > 1 ? `Lap ${Math.floor((game.race.cp - 1) / per) + 1} / ${laps} · ` : '') + `Checkpoint ${(game.race.cp - 1) % per + 1} / ${per}`;
  }
  function clearRivals(){ freeObj(...game.rivals.flatMap(r => [r.mesh, r.label, r.rspLab])); game.rivals = []; }
  function spawnRivals(){
    clearRivals();
    if (game.race.online) return;   // racing friends online: no computer drivers
    const slots = game.race.slots || game.race.grid.slice(1), dk = L.DIFFS[game.raceCfg.diff].k; game.race.slots = null;
    RIVALS.forEach(([name, id, col], k) => {
      const spec = CARS.find(c => c.id === id); const r = newCar(makeCar(spec, col, 'player', null, { rim: [RIMS.black, RIMS.silver, RIMS.bronze, RIMS.gold][k % 4], glow: 0 }), spec);
      Object.assign(r, { name, x: slots[k][0], z: slots[k][1], h: game.race.h, idx: 0, done: false, stuck: 0, ox: (Math.random() - .5) * (game.race.narrow ? 2 : 5), oz: (Math.random() - .5) * (game.race.narrow ? 2 : 5), skill: (0.93 + k * 0.025 * (k % 2 ? 1 : -0.4) + Math.random() * 0.04) * dk });
      if (game.race.grid.y) r.y = r.gy = groundAt(r.x, r.z);
      r.label = makeLabel(name, '#ffffff', 5); scene.add(r.label); game.rivals.push(r); syncMesh(r);
    });
    L.shadowRival();   // one rival drives your own best line (group D)
  }
  const progOf = (cp, x, z) => cp * 10000 - Math.hypot(x - game.ROUTE[cp][0], z - game.ROUTE[cp][1]);
  function updateRivals(dt, frozen){
    const pProg = game.race.state === 'done' ? 1e9 : progOf(game.race.cp, game.player.x, game.player.z);
    for (const r of game.rivals){
      if (r.shadow){ L.shadowStep(r, dt, frozen); continue; }
      if (r.done || frozen){ if (r.done){ r.vx *= Math.exp(-2 * dt); r.vz *= Math.exp(-2 * dt); r.x += r.vx * dt; r.z += r.vz * dt; collideWorld(r); } syncMesh(r); r.label.position.set(r.x, 4, r.z); continue; }
      // a stuck rival doesn't just jump: it flickers out, reappears on the road and flickers for a moment, with a RESPAWNING tag
      if (r.respawn){ const R = r.respawn; R.t += dt;
        if (!r.rspLab){ r.rspLab = makeLabel('↻ RESPAWNING', '#5ef2ff', 4); scene.add(r.rspLab); }
        if (R.t > 0.6 && !R.moved){ R.moved = true; r.stuck = 9; }
        r.mesh.visible = Math.floor(game.time * 18) % 2 === 0; r.rspLab.visible = true; r.rspLab.position.set(r.x, 6, r.z);
        if (R.t > 1.8){ r.respawn = null; r.mesh.visible = true; r.rspLab.visible = false; L.emitSparks(r.x, 1.2, r.z, 14); }
        if (!R.moved || R.t > 0.6 && r.stuck !== 9){ r.vx *= Math.exp(-4 * dt); r.vz *= Math.exp(-4 * dt); syncMesh(r); r.label.position.set(r.x, 4, r.z); continue; }
      }
      const pit = L.rivalPit(r, dt); if (pit === true){ syncMesh(r); r.label.position.set(r.x, 4, r.z); continue; }
      const wp = pit || RW[r.idx], tx = wp.x + (pit ? 0 : r.ox), tz = wp.z + (pit ? 0 : r.oz), dx = tx - r.x, dz = tz - r.z, dist = Math.hypot(dx, dz);
      if (dist < 14 && !pit){ r.idx++; if (r.idx >= RW.length){ r.done = true; r.time = game.race.t; game.race.order.push({ name: r.name, t: game.race.t }); continue; } }
      const diff = wrapA(Math.atan2(dx, dz) - r.h);
      let max = r.spec.max * r.skill;
      const myProg = progOf(RW[Math.min(r.idx, RW.length - 1)].cp, r.x, r.z);
      if (myProg - pProg > 9000) max *= L.DIFFS[game.raceCfg.diff].ahead; else if (pProg - myProg > 9000) max *= L.DIFFS[game.raceCfg.diff].behind;
      let target = max; const nx = RW[r.idx + 1];
      // rivals drive with the same real tyre grip as you, so they slow for corners (more in the wet) and brake earlier at speed
      const rMu = (1 - game.roadWet * 0.3) * (r.tg || 1), cornerV = (game.driveArcade ? 21 : 15) * Math.sqrt(rMu);
      if (nx){ const ang = Math.abs(wrapA(Math.atan2(nx.x - wp.x, nx.z - wp.z) - Math.atan2(wp.x - r.x, wp.z - r.z))); const brakeD = Math.max(0, (vFr(r) * vFr(r) - cornerV * cornerV) / (2 * 9.81 * (game.driveArcade ? 1.8 : 0.9) * rMu)) + 16; if (ang > 0.6 && dist < brakeD + 14) target = lerp(cornerV, max, clamp((dist - 14) / Math.max(1, brakeD), 0, 1)); }
      if (Math.abs(diff) > 0.6) target = Math.min(target, cornerV);   // waypoint off to the side: slow down so it can turn in instead of circling round it
      if (pit) target = Math.min(target, pit.v);
      const vF = r.vx * Math.sin(r.h) + r.vz * Math.cos(r.h);
      r.steerVis = clamp(diff * 2.6, -1, 1);
      r.braking = vF > target + 4;
      stepCar(r, { gas: vF < target, brake: vF > target + 2, hand: false, steer: clamp(diff * 2.6, -1, 1) }, dt, { real: true, arcade: game.driveArcade, max: max * 1.05, accel: r.spec.accel, grip: r.spec.grip, turn: r.spec.turn, mu: (1 - game.roadWet * 0.3) * (r.tg || 1), gk: 1.12 + (r.spec.grip - 8) * 0.085, df: r.spec.size[1] <= 0.55 ? 0.00011 : 0.00003, wb: Math.max(1.4, r.spec.size[2] * 0.6), roll: 0.15 });
      collideWorld(r);
      for (const t of game.traffic) if (!t.hit && Math.abs(t.x - r.x) < 3.4 && Math.abs(t.z - r.z) < 3.4){ t.hit = 3; t.vx = r.vx * 0.8; t.vz = r.vz * 0.8; t.spin = (Math.random() - .5) * 6; r.vx *= 0.7; r.vz *= 0.7; }
      if (Math.abs(vF) < 4) r.stuck += dt; else r.stuck = Math.max(0, r.stuck - dt);
      if (r.stuck > 2.5 && !r.respawn){ r.respawn = { t: 0, moved: false }; r.stuck = 0; L.emitSparks(r.x, 1.2, r.z, 18); continue; }
      if (r.stuck > 2.5){ const p = RW[r.stuckIdx === r.idx ? r.idx : Math.max(0, r.idx - 1)]; r.stuckIdx = r.idx;   /* stuck twice at the same spot: put it past the blockage */ r.x = p.x; r.z = p.z; if (game.race.grid.y) r.y = r.gy = groundAt(p.x, p.z); r.vx = r.vz = 0; r.h = Math.atan2(wp.x - p.x, wp.z - p.z); r.stuck = 0; }
      syncMesh(r); r.label.position.set(r.x, 4, r.z);
    }
    for (const r of game.rivals) r.label.visible = camera.position.distanceTo(r.label.position) > 14;
    // rivals push each other apart
    for (let a = 0; a < game.rivals.length; a++) for (let b = a + 1; b < game.rivals.length; b++){
      const A = game.rivals[a], B = game.rivals[b], dx = A.x - B.x, dz = A.z - B.z, d = Math.hypot(dx, dz);
      if (d < 3.6 && d > 0.01){ const o = (3.6 - d) / 2, nx = dx / d, nz = dz / d; A.x += nx * o; A.z += nz * o; B.x -= nx * o; B.z -= nz * o; }
    }
  }
  function racePosition(){
    if (game.race.state === 'done') return game.race.order.findIndex(o => o.name === 'You') + 1;
    const p = progOf(game.race.cp, game.player.x, game.player.z); let pos = 1;
    for (const r of game.rivals) if (r.done || progOf(RW[Math.min(r.idx, RW.length - 1)].cp, r.x, r.z) > p) pos++;
    for (const R of L.netRemotes.values()) if (R.race && game.race.online && R.race.id === game.race.online && (R.race.fin || (R.race.prog || 0) > p)) pos++;
    return pos;
  }
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)] || 'th');
}
