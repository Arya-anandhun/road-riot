// @ts-nocheck — the practice targets: balloons, small unmanned drones and rafts with bullseyes. Nobody is ever on board.
// Each kind is one instanced mesh (one draw call), plus one more for all the blinking lamps
import { L as LG, game } from '@core';

/** the middle of the practice range: open sea east of the main airport, clear of the bridges and islands */
export const RC = { x: 1750, z: 40, r: 700 };
/** fly through this ring (between the airport and the range) to start a run */
export const RING = { x: 1010, y: 115, z: 0, r: 30 };
export const KINDS = { balloon: { r: 5.4, hp: 1, pts: 100, name: 'BALLOON' }, raft: { r: 8.5, hp: 4, pts: 150, name: 'RAFT' }, drone: { r: 6.4, hp: 3, pts: 250, name: 'DRONE' } };

export function targetKit(root){
  const { paintGeo, mergeColored, seaHeight, makeLabel, HDR, GFX_HIGH } = LG, PI = Math.PI, ORANGE = 0xff6a1a, WHITE = 0xf6f4ee, RED = 0xd8262a;
  const box = (w, h, d, x, y, z, c, ry) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return paintGeo(g.translate(x, y, z), c); };
  const eye = (r, tf) => [[0, 0.2, 0xffd23a], [0.2, 0.4, RED], [0.4, 0.6, WHITE], [0.6, 0.8, RED], [0.8, 1, WHITE]].map(([a, b, c]) => paintGeo(tf(new THREE.RingGeometry(a * r, b * r, GFX_HIGH ? 36 : 20)), c));   // a bullseye
  function balloonGeo(){
    const g = new THREE.SphereGeometry(3.7, 24, 16).toNonIndexed(), p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), a = new THREE.Color(ORANGE), b = new THREE.Color(WHITE);
    for (let i = 0; i < n; i += 3){ const cx = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), cz = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), c = Math.floor((Math.atan2(cz, cx) + PI) / (PI * 2) * 8) & 1 ? a : b; for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); }
    for (let i = 0; i < n; i++) if (p.getY(i) < 0){ const y = p.getY(i), k = 1 - 0.22 * (y / 3.7) ** 2; p.setXYZ(i, p.getX(i) * k, y * 1.22, p.getZ(i) * k); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv');
    return mergeColored([g, box(0.07, 3.4, 0.07, 0, -6, 0, 0x33302c), box(3.5, 3.5, 0.1, 0, -9.1, 0, 0x24303c), ...eye(1.65, q => q.translate(0, -9.1, 0.07)), ...eye(1.65, q => q.rotateY(PI).translate(0, -9.1, -0.07))]);
  }
  function droneGeo(){
    const cyl = (a, b, l, x, y, z, c) => paintGeo(new THREE.CylinderGeometry(a, b, l, 14).rotateX(PI / 2).translate(x, y, z), c);
    return mergeColored([cyl(0.5, 0.42, 4.6, 0, 0, 0, ORANGE), cyl(0.06, 0.5, 1.5, 0, 0, 3.05, 0x22262c), cyl(0.42, 0.18, 1.2, 0, 0, -2.9, WHITE), cyl(0.27, 0.22, 2.0, 0, 0.72, -1.2, 0x3a4048),
      box(8.2, 0.12, 1.15, 0, 0.05, 0.1, WHITE), box(1.3, 0.14, 1.2, 3.5, 0.05, 0.1, RED), box(1.3, 0.14, 1.2, -3.5, 0.05, 0.1, RED), box(3.2, 0.1, 0.75, 0, 0.05, -3.0, ORANGE), box(0.1, 1.5, 0.95, 1.5, 0.7, -3.05, WHITE), box(0.1, 1.5, 0.95, -1.5, 0.7, -3.05, WHITE), ...eye(0.95, q => q.rotateX(PI / 2).translate(2.0, -0.03, 0.1)), ...eye(0.95, q => q.rotateX(PI / 2).translate(-2.0, -0.03, 0.1))]);
  }
  function raftGeo(){
    const L = [box(17, 0.7, 17, 0, 0.5, 0, 0x2f4150), ...eye(7.9, q => q.rotateX(-PI / 2).translate(0, 0.9, 0)), box(8.6, 8.6, 0.25, 0, 7, -7.4, 0x24303c), ...eye(4, q => q.translate(0, 7, -7.25)), ...eye(4, q => q.rotateY(PI).translate(0, 7, -7.55))];
    for (const x of [-7, 0, 7]) L.push(paintGeo(new THREE.CylinderGeometry(1, 1, 18, 12).rotateX(PI / 2).translate(x, -0.2, 0), ORANGE)); for (const x of [-3.6, 3.6]) L.push(box(0.35, 11, 0.35, x, 5.5, -7.7, WHITE)); for (const [x, z] of [[-8, 8], [8, 8]]) L.push(box(0.2, 4, 0.2, x, 2.8, z, WHITE), box(1.6, 1, 0.08, x + 0.8, 4.3, z, RED));
    return mergeColored(L);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 }), gBase = new THREE.Color(0xffffff);
  // the same small shuffle every time (its own numbers, never the city's)
  let sd = 4242; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, list = [];
  const T = (kind, x, y, z, o) => list.push(Object.assign({ kind, K: KINDS[kind], x, y, z, bx: x, by: y, bz: z, vx: 0, vy: 0, vz: 0, h: rnd() * 6.28, r: 0, hp: KINDS[kind].hp, on: true, back: 0, ph: rnd() * 6.28, hurt: 0, grow: 1, range: true }, o));
  for (let i = 0; i < 11; i++){ const a = i / 11 * PI * 2 + rnd() * 0.3, d = 180 + rnd() * 480; T('balloon', RC.x + Math.cos(a) * d, 55 + rnd() * 170, RC.z + Math.sin(a) * d); }
  for (let i = 0; i < 6; i++){ const a = i / 6 * PI * 2 + 0.4, d = i ? 330 + rnd() * 250 : 40; T('raft', RC.x + Math.cos(a) * d, 0, RC.z + Math.sin(a) * d, i ? {} : { h: -PI / 2 }); }
  const PAT = ['circle', 'eight', 'wave', 'circle', 'eight', 'hill']; PAT.forEach((pat, i) => { const a = i / 6 * PI * 2; T('drone', RC.x + Math.cos(a) * 260, 95 + i * 24, RC.z + Math.sin(a) * 260, { pat, sp: 34 + (i % 3) * 7, R: 130 + (i % 3) * 45, dir: i & 1 ? 1 : -1 }); });
  // a few lonely balloons elsewhere over the water, just for fun
  for (const [x, y, z] of [[880, 120, 760], [840, 95, -820], [1500, 160, 900], [2050, 140, -900], [3300, 180, 700]]) T('balloon', x, y, z, { range: false });
  const byKind = k => list.filter(t => t.kind === k), IM = {}; for (const [k, geo] of [['balloon', balloonGeo()], ['drone', droneGeo()], ['raft', raftGeo()]]){ const L = byKind(k), m = new THREE.InstancedMesh(geo, mat, L.length); m.frustumCulled = false; m.visible = false; m.name = 'jetTarget-' + k; root.add(m); IM[k] = { m, L }; L.forEach((t, i) => { t.i = i; m.setColorAt(i, gBase); }); }
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3 * HDR, 0.16 * HDR, 0.1 * HDR), fog: false }), list.length); lamps.frustumCulled = false; lamps.visible = false; root.add(lamps);

  // the start ring: a glowing hoop with arrows pointing the way in
  const ring = new THREE.Group(); ring.position.set(RING.x, RING.y, RING.z); ring.rotation.y = PI / 2; ring.visible = false; root.add(ring);
  const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25 * HDR, 0.75 * HDR, 0.85 * HDR), fog: false }), rm2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95 * HDR, 0.25 * HDR, 0.5 * HDR), fog: false });
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(RING.r, 0.75, 10, 72), rm)); const seg = new THREE.Group(); for (let i = 0; i < 8; i++){ const s = new THREE.Mesh(new THREE.TorusGeometry(RING.r + 3.2, 0.9, 6, 12, 0.42), rm2); s.rotation.z = i * PI / 4; seg.add(s); } ring.add(seg);
  const lab = makeLabel('TARGET RANGE', '#5ef2ff', 74); lab.position.set(0, RING.r + 15, 0); ring.add(lab);

  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  function drone(t, time){   // where a drone is on its path at a moment
    const w = t.sp / t.R * t.dir, a = time * w + t.ph, R = t.R;
    if (t.pat === 'circle'){ P3.set(Math.cos(a) * R, Math.sin(a * 2) * 6, Math.sin(a) * R); }
    else if (t.pat === 'eight'){ const b = a * 0.8; P3.set(Math.sin(b) * R * 1.25, Math.cos(b * 2) * 12, Math.sin(b * 2) * R * 0.62); }
    else if (t.pat === 'wave'){ const b = a * 0.62; P3.set(Math.sin(b * 3) * R * 0.3, Math.sin(b * 2) * 10, Math.sin(b) * R * 1.5); }
    else { P3.set(Math.cos(a) * R, Math.sin(a * 3) * 26, Math.sin(a) * R * 0.75); }
    P3.x += t.bx; P3.y += t.by; P3.z += t.bz; return P3;
  }
  // near = how close the jet is matters: far away nothing is moved or drawn
  function step(dt, run, near){
    if (!near){ if (lamps.visible){ for (const k in IM) IM[k].m.visible = false; lamps.visible = ring.visible = false; } }
    const time = game.time, cp = LG.camera.position; let n = 0;
    for (const t of list){
      if (!t.on){ if ((t.back -= dt) <= 0){ t.on = true; t.hp = t.K.hp; t.grow = 0; t.hurt = 0; } }
      if (!near){ t.live = false; continue; }
      if (t.on && t.grow < 1) t.grow = Math.min(1, t.grow + dt * 1.6); if (t.hurt > 0) t.hurt -= dt;
      if (t.kind === 'drone'){ const ox = t.x, oy = t.y, oz = t.z; drone(t, time); t.x = P3.x; t.y = P3.y; t.z = P3.z; if (dt > 1e-4 && t.live){ const k = Math.min(1, dt * 8), nh = Math.atan2(t.x - ox, t.z - oz), dh = Math.atan2(Math.sin(nh - t.h), Math.cos(nh - t.h)); t.vx = (t.x - ox) / dt; t.vy = (t.y - oy) / dt; t.vz = (t.z - oz) / dt; t.h = nh; t.r += (Math.max(-0.9, Math.min(0.9, dh / dt * 1.6)) - t.r) * k; } t.live = true; E.set(-Math.atan2(t.vy, t.sp), t.h, -t.r + (t.hurt > 0 ? Math.sin(time * 40) * 0.12 : 0)); }
      else if (t.kind === 'raft'){ const s = seaHeight(t.bx, t.bz); t.y = s.h + 3; E.set(-s.dz * 1.4, t.h, s.dx * 1.4); }
      else { t.y = t.by + Math.sin(time * 0.5 + t.ph) * 5; t.x = t.bx + Math.sin(time * 0.23 + t.ph * 2) * 9; t.z = t.bz + Math.cos(time * 0.19 + t.ph) * 9; E.set(Math.sin(time * 0.8 + t.ph) * 0.06, t.h + time * 0.12, Math.cos(time * 0.7 + t.ph) * 0.06); }
      const s = t.on ? (t.grow < 1 ? 1 - (1 - t.grow) ** 3 : 1) * (t.kind === 'drone' ? 1.7 : t.kind === 'raft' ? 1.2 : 1.4) : 0; Q4.setFromEuler(E); IM[t.kind].m.setMatrixAt(t.i, M4.compose(P3.set(t.x, t.kind === 'raft' ? t.y - 3 : t.y, t.z), Q4, S3.setScalar(s)));
      if (t.on && (time * 1.3 + t.ph) % 1 < 0.45){ const d = Math.hypot(t.x - cp.x, t.y - cp.y, t.z - cp.z); P3.set(t.x, t.y + (t.kind === 'balloon' ? 4.5 : t.kind === 'raft' ? 10.6 : 1.3), t.z); lamps.setMatrixAt(n++, M4.compose(P3, Q4.identity(), S3.setScalar(Math.min(3.2, Math.max(0.22, d * 0.0017))))); }
    }
    if (!near) return; for (const k in IM){ IM[k].m.visible = true; IM[k].m.instanceMatrix.needsUpdate = true; } lamps.count = n; lamps.visible = true; lamps.instanceMatrix.needsUpdate = true;
    ring.visible = !run; if (!run){ seg.rotation.z = time * 0.5; const p = 1 + Math.sin(time * 3) * 0.02; ring.scale.set(p, p, 1); }
  }
  function kill(t, secs){ t.on = false; t.back = secs; }
  function reset(){ for (const t of list){ t.on = true; t.hp = t.K.hp; t.back = 0; t.hurt = 0; t.grow = 1; } }
  return { list, step, kill, reset };
}
