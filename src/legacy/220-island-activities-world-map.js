/* ================= island activities: something different to do on every island ================= */
// is there room here (on land, away from buildings, rocks and, if asked, trees)?
function clearAt(x, z, r, trees){
  if (!onLand(x, z) || !onLand(x + r, z) || !onLand(x - r, z) || !onLand(x, z + r) || !onLand(x, z - r)) return false;
  for (const B of islandBoxes) if (x > B.x0 - r && x < B.x1 + r && z > B.z0 - r && z < B.z1 + r) return false;
  for (const S of game.statics) if (Math.hypot(x - S.x, z - S.z) < S.r + r) return false;
  for (const c of skyCones) if (Math.hypot(x - c.x, z - c.z) < c.R + r) return false;
  if (trees) for (const t of TREE_SPOTS) if (Math.abs(t[0] - x) < r + 3 && Math.abs(t[1] - z) < r + 3) return false;
  return true;
}
function clearNear(x, z, r, trees){
  for (let k = 0; k < 400; k++){ const a = k * 2.399, d = Math.sqrt(k) * 6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (clearAt(px, pz, r, trees)) return { x: px, z: pz }; }
  return { x, z };
}
const ACTS = [
  { type: 'blossom', name: 'Blossom Dash', color: 0xff9ec8, desc: 'Collect 12 glowing blossoms in 90 seconds' },
  { type: 'rally', name: 'Dune Rally', color: 0xffc46a, desc: 'Race through 8 gates over the sand. Sand is slippery, so brake early!' },
  { type: 'drift', name: 'Ice Drift', color: 0x9fe8ff, desc: 'Slide sideways on the snow and the frozen lake: score 6,000 drift points' },
  { type: 'lava', name: 'Lava Escape', color: 0xff5a1a, desc: 'The volcano is erupting! Dodge the lava bombs for 60 seconds' },
  { type: 'cargo', name: 'Cargo Run', color: 0x5ef2ff, desc: 'Pick up 3 containers in the yard and take them to the ship' },
  { type: 'relic', name: 'Lost Relics', color: 0x7dffb0, desc: 'Find 5 golden relics hidden in the jungle' },
  { type: 'football', name: 'Car Football', color: 0xffd166, desc: 'Push the giant ball into the goal 3 times' },
  { type: 'boat', name: 'Lagoon Boat Race', color: 0x30d0c4, desc: 'Sail the Tide Runner round 8 buoys: out to sea, then across into the lagoon' },
];
const ACT_TYPES = {}; for (const a of ACTS) ACT_TYPES[a.type] = a;
const ACT_DOCK = (() => { const I = ISLANDS[7], p = clearNear(I.x, I.z + I.r - 30, 4); return { x: p.x, z: p.z, h: 0 }; })();
ACTS.forEach((A, i) => {
  const I = ISLANDS[i], p = A.type === 'boat' ? clearNear(ACT_DOCK.x + 12, ACT_DOCK.z - 6, 5) : clearNear(I.x - 108, I.z - 292, 6);
  const g = Object.assign({ x: p.x, z: p.z, act: true, isl: I, cd: 0 }, A); g.beacon = makeBeacon(A.color, A.name.toUpperCase()); g.beacon.position.set(g.x, 0, g.z); GIVERS.push(g); A.giver = g;
});
// shared props: glowing pickups, lava bombs, the football and goal, buoys, a container to carry
const hdrCol = c => new THREE.Color(c).multiplyScalar(HDR * 0.9);
const actPick = []; { const geo = new THREE.OctahedronGeometry(0.9, 0);
  for (let i = 0; i < 12; i++){ const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), m = new THREE.Mesh(geo, mat); m.position.y = 1.7; g.add(m);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(6, 6, 1); gl.position.y = 1.7; g.add(gl);
    g.visible = false; scene.add(g); actPick.push({ g, m, gl, on: false, x: 0, z: 0 }); } }
const actBombs = []; for (let i = 0; i < 7; i++){
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10), new THREE.MeshBasicMaterial({ color: hdrCol(0xff6a1a) })), ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a10, transparent: true, depthWrite: false }));
  m.visible = ring.visible = false; scene.add(m, ring); actBombs.push({ m, ring, on: false }); }
const ballTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1a1a22';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++){ const x = i * 42.7 + (j % 2) * 21, y = 16 + j * 32; g.beginPath(); for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 9); } g.fill(); }
  return new THREE.CanvasTexture(c); })();
const ball = { m: new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 18), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.5, metalness: 0 })), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1.5, kg: 90 };
ball.m.castShadow = true; ball.m.visible = false; scene.add(ball.m);
const goalG = new THREE.Group(); { const post = new THREE.MeshLambertMaterial({ color: 0xffffff }), net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
  for (const s of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 10), post); p.position.set(s * 7, 3, 0); goalG.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14.6, 10), post); bar.rotation.z = Math.PI / 2; bar.position.y = 6; goalG.add(bar);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6, 14, 6), net); back.position.set(0, 3, -4); goalG.add(back);
  for (const s of [-1, 1]){ const side = new THREE.Mesh(new THREE.PlaneGeometry(4, 6, 4, 6), net); side.rotation.y = Math.PI / 2; side.position.set(s * 7, 3, -2); goalG.add(side); }
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(14, 4, 14, 4), net); roof.rotation.x = Math.PI / 2; roof.position.set(0, 6, -2); goalG.add(roof);
  goalG.visible = false; scene.add(goalG); }
const fieldLines = new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); fieldLines.visible = false; scene.add(fieldLines);
const actBuoys = []; { const geo = new THREE.CylinderGeometry(0.9, 1.2, 2.6, 14), band = new THREE.CylinderGeometry(1.0, 1.05, 0.5, 14);
  for (let i = 0; i < 8; i++){ const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xff6a1a }))); const w = new THREE.Mesh(band, new THREE.MeshLambertMaterial({ color: 0xffffff })); w.position.y = 0.6; g.add(w); g.visible = false; scene.add(g); actBuoys.push(g); } }
const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 3.6), new THREE.MeshLambertMaterial({ color: 0xc8302a })); cargoBox.visible = false; scene.add(cargoBox);
function actCleanup(){
  for (const p of actPick){ p.on = false; p.g.visible = false; } for (const b of actBombs){ b.on = false; b.m.visible = b.ring.visible = false; }
  ball.m.visible = goalG.visible = fieldLines.visible = false; for (const b of actBuoys) b.visible = false; cargoBox.visible = false;
}
function placePicks(m, n, col, rmin, rmax, trees){
  const I = m.g.isl; m.picks = [];
  for (let i = 0; i < n; i++){
    let p = null; for (let k = 0; k < 80 && !p; k++){ const a = Math.random() * Math.PI * 2, d = rmin + Math.random() * (rmax - rmin), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (clearAt(x, z, 2.5, trees) && m.picks.every(q => Math.hypot(q.x - x, q.z - z) > 40)) p = { x, z }; }
    if (!p) p = clearNear(I.x + (Math.random() - .5) * 300, I.z + (Math.random() - .5) * 300, 2.5);
    const P = actPick[i]; P.on = true; P.x = p.x; P.z = p.z; P.g.position.set(p.x, 0, p.z); P.g.visible = true; P.m.material.color.copy(hdrCol(col)); P.gl.material.color.setHex(col); m.picks.push(P);
  }
}
function gateCourse(m, n, radii){
  const I = m.g.isl; m.gates = [];
  for (let i = 0; i < n; i++){ const a = -Math.PI / 2 + (i + 1) / (n + 1) * Math.PI * 2 * 0.95, r = radii[i % radii.length]; m.gates.push(clearNear(I.x + Math.cos(a) * r, I.z + Math.sin(a) * r, 5)); }
  m.gi = 0; setObjective(m.gates[0], m.g.color);
}
function actStart(m){
  const g = m.g, I = g.isl, t = g.type; m.count = 0;
  if (t === 'blossom'){ m.limit = 90; m.reward = 6000; placePicks(m, 12, 0xff9ec8, 50, I.r - 40, false); objMarker.visible = false; }
  if (t === 'rally'){ m.limit = 110; m.reward = 8000; gateCourse(m, 8, [210, 380, 150, 330]); }
  if (t === 'drift'){ m.limit = 60; m.reward = 7000; m.need = 6000; m.combo = 0; objMarker.visible = false; }
  if (t === 'lava'){ m.limit = 60; m.reward = 9000; m.hits = 0; m.next = 1.5; m.crater = { x: I.x + 170, y: 226, z: I.z - 60 }; objMarker.visible = false; }
  if (t === 'cargo'){ m.limit = 150; m.reward = 9000; m.need = 3; m.stage = 'pick'; cargoPoint(m); }
  if (t === 'relic'){ m.limit = 180; m.reward = 10000; placePicks(m, 5, 0xffd166, 80, I.r - 40, false); for (const P of m.picks) P.gl.scale.set(3, 3, 1); objMarker.visible = false; }
  if (t === 'football'){ m.limit = 120; m.reward = 8000; m.need = 3; footballSetup(m); objMarker.visible = false; }
  if (t === 'boat'){
    if (!game.player.spec.amphib){ banner('NEED A BOAT', 'Get in the Tide Runner parked at the dock', 'var(--cyan)'); return false; }
    m.limit = 150; m.reward = 12000; m.gates = [];
    for (let i = 0; i < 6; i++){ const a = Math.PI / 2 - (i + 1) / 7 * Math.PI * 2, r = I.r + 70; m.gates.push({ x: I.x + Math.cos(a) * r, z: I.z + Math.sin(a) * r, sea: true }); }
    const L = I.lagoon; m.gates.push({ x: I.x + L.dx - L.r * 0.4, z: I.z + L.dz, lag: true }, { x: I.x + L.dx + L.r * 0.45, z: I.z + L.dz + 20, lag: true });
    m.gates.forEach((q, i) => { actBuoys[i].position.set(q.x + 7, 0, q.z); actBuoys[i].visible = true; });
    m.gi = 0; setObjective(m.gates[0], g.color);
  }
  return true;
}
function cargoPoint(m){
  const I = m.g.isl;
  if (m.stage === 'pick'){ let p = null; for (let k = 0; k < 60 && !p; k++){ const x = I.x + Math.random() * 260 - 30, z = I.z + (Math.random() - .5) * 420; if (clearAt(x, z, 4)) p = { x, z }; } setObjective(p || clearNear(I.x + 90, I.z, 4), 0x5ef2ff); }
  else setObjective(clearNear(I.x + 470, I.z + (Math.random() - .5) * 140, 5), 0xffd166);
}
function footballSetup(m){
  const I = m.g.isl; let best = null;
  for (let k = 0; k < 300; k++){
    const a = Math.random() * Math.PI * 2, d = Math.random() * 250, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = Math.random() * Math.PI;
    let bad = 0; for (let u = -1; u <= 1; u += 0.25) for (const v of [-1, 0, 1]){ const px = x + Math.sin(h) * u * 42 + Math.cos(h) * v * 16, pz = z + Math.cos(h) * u * 42 - Math.sin(h) * v * 16; if (!clearAt(px, pz, 3)) bad += 10; }
    for (const t of TREE_SPOTS) if (Math.hypot(t[0] - x, t[1] - z) < 45) bad++;
    if (!best || bad < best.bad) best = { x, z, h, bad };
  }
  m.field = best; const fx = Math.sin(best.h), fz = Math.cos(best.h);
  m.goal = { x: best.x + fx * 40, z: best.z + fz * 40, fx, fz };
  goalG.position.set(m.goal.x, 0, m.goal.z); goalG.rotation.y = best.h + Math.PI; goalG.visible = true;
  fieldLines.position.set(best.x, 0.04, best.z); fieldLines.visible = true; resetBall(m);
}
function resetBall(m){ m.prevA = m.prevS = undefined; Object.assign(ball, { x: m.field.x, y: 6, z: m.field.z, vx: 0, vy: 0, vz: 0 }); ball.m.visible = true; }
// the ball: real gravity, bounces that lose energy, rolling friction, air drag, and car hits shared by weight
const _bq = new THREE.Quaternion(), _bax = new THREE.Vector3();
function stepBall(dt){
  ball.vy -= game.GRAV * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
  const sp = Math.hypot(ball.vx, ball.vz), drag = Math.exp(-0.012 * sp * dt);
  if (ball.y <= ball.r){ ball.y = ball.r; if (ball.vy < -1.5){ ball.vy = -ball.vy * 0.55; blip(140, .06, 'triangle'); } else ball.vy = 0;
    const roll = Math.max(0, 1 - 0.9 * dt / Math.max(sp, 0.01)); ball.vx *= roll * drag; ball.vz *= roll * drag; } else { ball.vx *= drag; ball.vz *= drag; }
  const pre = { x: ball.x, z: ball.z }; collideWorld(ball, ball.r);
  if (!game.onFoot && game.player && ball.y < 3.5){
    const dx = ball.x - game.player.x, dz = ball.z - game.player.z, d = Math.hypot(dx, dz), R = ball.r + 1.7;
    if (d < R && d > 1e-3){ const nx = dx / d, nz = dz / d; ball.x = game.player.x + nx * R; ball.z = game.player.z + nz * R;
      const rel = (ball.vx - game.player.vx) * nx + (ball.vz - game.player.vz) * nz;
      if (rel < 0){ const m1 = ball.kg, m2 = massKg(game.player), J = -(1.6) * rel / (1 / m1 + 1 / m2); ball.vx += J * nx / m1; ball.vz += J * nz / m1; ball.vy += Math.min(8, J / m1 * 0.25); game.player.vx -= J * nx / m2; game.player.vz -= J * nz / m2; blip(110, .1, 'square'); } }
  }
  ball.m.position.set(ball.x, ball.y, ball.z);
  const mv = Math.hypot(ball.x - pre.x, ball.z - pre.z) + sp * dt; if (sp > 0.05){ _bax.set(ball.vz, 0, -ball.vx).normalize(); _bq.setFromAxisAngle(_bax, sp * dt / ball.r); ball.m.quaternion.premultiply(_bq); }
}
function updateBombs(m, dt){
  m.next -= dt;
  if (m.next <= 0){ const b = actBombs.find(q => !q.on); m.next = Math.max(0.7, 2.2 - m.t * 0.025);
    const F = game.onFoot ? game.ped : game.player;   // the bombs follow you whether you drive or run
    if (b){ const lead = 0.8 + Math.random() * 0.8, tx = F.x + (F.vx || 0) * lead + (Math.random() - .5) * (game.onFoot ? 12 : 24), tz = F.z + (F.vz || 0) * lead + (Math.random() - .5) * (game.onFoot ? 12 : 24), T = 2.6;
      Object.assign(b, { on: true, t: 0, T, x: m.crater.x, y: m.crater.y, z: m.crater.z, tx, tz, vx: (tx - m.crater.x) / T, vz: (tz - m.crater.z) / T, vy: (0 - m.crater.y + 0.5 * game.GRAV * T * T) / T });
      b.m.visible = b.ring.visible = true; b.ring.position.set(tx, 0.06, tz); } }
  for (const b of actBombs){ if (!b.on) continue;
    b.t += dt; b.vy -= game.GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.m.position.set(b.x, b.y, b.z);
    const k = b.t / b.T; b.ring.material.opacity = 0.25 + 0.6 * k; b.ring.scale.setScalar(1.3 - k * 0.3);
    if (b.y <= 0.5){ b.on = false; b.m.visible = b.ring.visible = false; emitSparks(b.tx, 0.6, b.tz, 26); blip(70, .35, 'sawtooth');
      const F = game.onFoot ? game.ped : game.player, d = Math.hypot(F.x - b.tx, F.z - b.tz); game.shake = Math.max(game.shake, clamp(1 - d / 40, 0, 0.7));
      if (d < 4 && game.onFoot){ m.hits++; game.ped.vx = (game.ped.x - b.tx) / (d || 1) * 8; game.ped.vz = (game.ped.z - b.tz) / (d || 1) * 8; game.ped.vy = 6; banner('', `HIT BY LAVA! ${3 - m.hits} left`, 'var(--pink)'); }
      else if (d < 5.5 && !game.onFoot){ m.hits++; damageCar(game.player, 0.18, (game.player.x - b.tx) / (d || 1), (game.player.z - b.tz) / (d || 1)); game.player.vx += (game.player.x - b.tx) / (d || 1) * 9; game.player.vz += (game.player.z - b.tz) / (d || 1) * 9; game.player.vy = 4; game.player.y += 0.05; banner('', `HIT BY LAVA! ${3 - m.hits} left`, 'var(--pink)'); } } }
}
function actUpdate(m, dt, speed){
  const t = m.type, I = m.g.isl, f = focus();
  if (Math.hypot(f.x - I.x, f.z - I.z) > I.r + (t === 'boat' ? 260 : 120)) return { fail: 'You left ' + I.name };
  for (const P of actPick) if (P.on){ P.m.rotation.y += dt * 2; P.m.position.y = 1.7 + Math.sin(game.time * 3 + P.x) * 0.3; }
  if (t === 'blossom' || t === 'relic'){
    if (game.onFoot) return t === 'blossom' ? 'Get back in a car to collect blossoms' : 'Get back in a car to find the relics';   // these are driving activities
    for (const P of m.picks) if (P.on && Math.hypot(f.x - P.x, f.z - P.z) < 5){ P.on = false; P.g.visible = false; m.count++; blip(900 + m.count * 80, .12, 'triangle'); emitSparks(P.x, 1.6, P.z, 10); }
    const left = m.picks.filter(P => P.on), n = m.picks.length;
    if (!left.length) return true;
    if (t === 'blossom') return `Blossoms: ${m.count} / ${n}`;
    const d = Math.min(...left.map(P => Math.hypot(f.x - P.x, f.z - P.z)));
    return `Relics: ${m.count} / ${n} · nearest ${Math.round(d)} m ${d < 40 ? '· very close!' : d < 120 ? '· warm' : '· cold'}`;
  }
  if (t === 'rally' || t === 'boat'){
    const G = m.gates[m.gi], d = Math.hypot(f.x - G.x, f.z - G.z);
    if (t === 'boat' && !game.player.spec.amphib) return { fail: 'You left the boat' };
    if (!game.onFoot && d < (t === 'boat' ? 14 : 11)){ m.gi++; blip(700 + m.gi * 70, .12, 'triangle'); if (t === 'boat') actBuoys[m.gi - 1].visible = false; if (m.gi >= m.gates.length) return true; setObjective(m.gates[m.gi], m.g.color); }
    if (t === 'boat') actBuoys.forEach((b, i) => { if (b.visible){ const W = seaHeight(b.position.x, b.position.z); b.position.y = m.gates[i].lag ? -0.3 : W.h - 0.4; b.rotation.z = W.dx * 0.5; } });
    return `${t === 'boat' ? 'Buoy' : 'Gate'} ${m.gi + 1} / ${m.gates.length} · ${Math.round(d)} m${game.player.surf ? ' · on ' + game.player.surf.name : ''}`;
  }
  if (t === 'drift'){
    const slip = Math.abs(game.player.slip || 0);
    if (!game.onFoot && slip > 1.5 && speed > 5){ m.combo += dt; m.count += slip * speed * dt * (1 + Math.min(2, m.combo * 0.5)) * 1.8; } else m.combo = Math.max(0, m.combo - dt * 2);
    if (m.count >= m.need) return true;
    return `Drift points: ${Math.round(m.count).toLocaleString()} / ${m.need.toLocaleString()}${m.combo > 1 ? ' · combo x' + (1 + Math.min(2, m.combo * 0.5)).toFixed(1) : ''}`;
  }
  if (t === 'lava'){
    updateBombs(m, dt);
    if (m.hits >= 3) return { fail: 'Melted by the lava' };
    if (m.t >= m.limit - 0.05){ m.reward += (3 - m.hits) * 1000; return true; }
    m.limit = 60.5; return `Survive! ${Math.ceil(60 - m.t)} s left · hits ${m.hits} / 3 · watch for red rings`;
  }
  if (t === 'cargo'){
    const d = Math.hypot(f.x - m.target.x, f.z - m.target.z);
    cargoBox.visible = m.stage === 'drop' && !game.onFoot; if (cargoBox.visible){ cargoBox.position.set(game.player.x, game.player.y + 1.9 + (game.player.sus ? game.player.sus.heave : 0), game.player.z); cargoBox.rotation.y = game.player.h; }
    if (!game.onFoot && d < 8 && speed < 6){
      if (m.stage === 'pick'){ m.stage = 'drop'; blip(520, .2, 'square'); banner('', 'Container loaded: take it to the ship', 'var(--cyan)'); }
      else { m.count++; m.stage = 'pick'; blip(990, .2, 'triangle'); if (m.count >= m.need) return true; banner('', `Delivered ${m.count} / ${m.need}`, 'var(--gold)'); }
      cargoPoint(m);
    }
    return `${m.stage === 'pick' ? 'Pick up a container' : 'Deliver to the ship'} · ${Math.round(d)} m · ${m.count} / ${m.need} done${d < 25 ? ' · stop on the marker' : ''}`;
  }
  if (t === 'football'){
    stepBall(dt);
    const G = m.goal; let along = (ball.x - G.x) * G.fx + (ball.z - G.z) * G.fz, side = (ball.x - G.x) * G.fz - (ball.z - G.z) * G.fx;
    const pa = m.prevA === undefined ? along : m.prevA, ps = m.prevS === undefined ? side : m.prevS;
    if (ball.y < 6 + ball.r){
      // in goal space: va points into the goal, vs along the goal line
      let va = ball.vx * G.fx + ball.vz * G.fz, vs = ball.vx * G.fz - ball.vz * G.fx; const r = ball.r, W = 7, D = 4; let hit = false;
      // back net, from inside or from behind
      if (Math.abs(side) < W && pa <= D - r && along > D - r){ along = D - r; va = -va * 0.3; hit = true; }
      if (Math.abs(side) < W && pa >= D + r && along < D + r){ along = D + r; va = -va * 0.5; hit = true; }
      // side nets, from inside or outside
      if (along > 0 && along < D) for (const sg of [-1, 1]){
        if (sg * ps <= W - r && sg * side > W - r){ side = sg * (W - r); vs = -vs * 0.3; hit = true; }
        if (sg * ps >= W + r && sg * side < W + r){ side = sg * (W + r); vs = -vs * 0.5; hit = true; }
      }
      // the two posts
      for (const sg of [-1, 1]){ const da = along, ds = side - sg * W, dd = Math.hypot(da, ds), R = r + 0.3; if (dd < R && dd > 1e-3){ const na = da / dd, ns = ds / dd, vn = va * na + vs * ns; along = na * R; side = sg * W + ns * R; if (vn < 0){ va -= 1.7 * vn * na; vs -= 1.7 * vn * ns; } hit = true; } }
      if (hit){ ball.x = G.x + along * G.fx + side * G.fz; ball.z = G.z + along * G.fz - side * G.fx; ball.vx = va * G.fx + vs * G.fz; ball.vz = va * G.fz - vs * G.fx; ball.m.position.set(ball.x, ball.y, ball.z); blip(200, .05, 'triangle'); }
    }
    m.prevA = along; m.prevS = side;
    if (pa <= 0.5 && along > 0.5 && along < 4 && Math.abs(side) < 6.5 && ball.y < 6){ m.prevA = m.prevS = undefined; m.count++; banner('GOAL!', `${m.count} / ${m.need}`, 'var(--gold)'); blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); emitSparks(ball.x, 3, ball.z, 30); if (m.count >= m.need) return true; resetBall(m); }
    if (Math.hypot(ball.x - m.field.x, ball.z - m.field.z) > 140) resetBall(m);
    return `Goals: ${m.count} / ${m.need} · ball ${Math.round(Math.hypot(f.x - ball.x, f.z - ball.z))} m away`;
  }
  return '';
}
const wpMarker = makeBeacon(0x5ef2ff); wpMarker.visible = false; wpMarker.userData.beam.scale.set(4, 8, 4); wpMarker.userData.beam.position.y = 240; wpMarker.userData.ring.scale.set(4, 4, 4);
function setWaypoint(A){
  if (!A){ game.waypoint = null; wpMarker.visible = false; return; }
  game.waypoint = A.rx !== undefined ? { x: A.rx, z: A.rz0 + 60, name: A.name } : { x: A.x, z: A.z, name: A.name }; wpMarker.position.set(game.waypoint.x, 0, game.waypoint.z); wpMarker.visible = true;
}

/* ================= world map overlay ================= */
const WM = { x0: -3000, x1: 7900, z0: -4250, z1: 4879 };   // keeps the canvas shape (1194 x 1000)
const wmC = $('wmCanvas'), wmG = wmC.getContext('2d');
const wmX = x => (x - WM.x0) / (WM.x1 - WM.x0) * wmC.width, wmZ = z => (z - WM.z0) / (WM.z1 - WM.z0) * wmC.height;
function drawWorldMap(){
  const g = wmG, W = wmC.width, H = wmC.height, k = W / (WM.x1 - WM.x0);
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1f5f8e'); gr.addColorStop(1, '#2f78a6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let x = -2000; x < 5100; x += 500){ g.beginPath(); g.moveTo(wmX(x), 0); g.lineTo(wmX(x), H); g.stroke(); } for (let z = -2500; z < 3700; z += 500){ g.beginPath(); g.moveTo(0, wmZ(z)); g.lineTo(W, wmZ(z)); g.stroke(); }
  g.fillStyle = '#5c6e4c'; g.fillRect(0, 0, wmX(80), H); g.fillRect(wmX(80), 0, wmX(575) - wmX(80), wmZ(495));
  g.fillStyle = '#5f8a44'; g.beginPath(); g.arc(wmX(HILL_C.x), wmZ(HILL_C.z), HILL_C.r * k, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8e6e0'; g.lineWidth = Math.max(2, 10 * k); g.beginPath(); for (let i = 0; i < hillRoad.n; i += 4) g.lineTo(wmX(hillRoad.x[i]), wmZ(hillRoad.z[i])); g.stroke();
  g.fillStyle = '#7a7a70'; g.beginPath(); g.arc(wmX(-1900), wmZ(-260), 520 * k, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff4f8'; g.beginPath(); g.arc(wmX(-1900), wmZ(-260), 170 * k, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7a7680'; g.fillRect(wmX(-497), wmZ(-497), 994 * k, 994 * k); g.fillStyle = '#76757a'; g.fillRect(wmX(-262), wmZ(-760), 524 * k, 265 * k);
  g.strokeStyle = 'rgba(230,214,240,.5)'; g.lineWidth = 1; for (const c of ROADS){ g.beginPath(); g.moveTo(wmX(c), wmZ(-480)); g.lineTo(wmX(c), wmZ(480)); g.stroke(); g.beginPath(); g.moveTo(wmX(-480), wmZ(c)); g.lineTo(wmX(480), wmZ(c)); g.stroke(); }
  g.fillStyle = '#e2cc9e'; g.fillRect(wmX(500), wmZ(-500), 75 * k, 1000 * k); g.fillStyle = '#7a7080'; g.fillRect(wmX(620), wmZ(-480), 145 * k, 960 * k); g.fillRect(wmX(560), wmZ(-11), 70 * k, 22 * k);
  for (const I of ISLANDS){ g.fillStyle = '#e8c49a'; g.beginPath(); g.arc(wmX(I.x), wmZ(I.z), (I.r + 40) * k, 0, Math.PI * 2); g.fill(); g.fillStyle = I.hex; g.beginPath(); g.arc(wmX(I.x), wmZ(I.z), I.r * k, 0, Math.PI * 2); g.fill(); }
  for (const I of ISLANDS) if (I.lagoon){ g.fillStyle = '#2fc8c0'; g.beginPath(); g.arc(wmX(I.x + I.lagoon.dx), wmZ(I.z + I.lagoon.dz), I.lagoon.r * k, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#d8d0e0'; g.lineCap = 'round'; g.lineWidth = Math.max(3, 18 * k); for (const B of BRIDGES){ g.beginPath(); g.moveTo(wmX(B.x0), wmZ(B.z0)); g.lineTo(wmX(B.x1), wmZ(B.z1)); g.stroke(); }
  for (const c of skyCones.slice(1)){ g.fillStyle = 'rgba(40,20,50,.45)'; g.beginPath(); g.arc(wmX(c.x), wmZ(c.z), c.R * k, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#2b2730'; for (const A of AIRPORTS) g.fillRect(wmX(A.rx - 20), wmZ(A.rz0), Math.max(3, 40 * k), (A.rz1 - A.rz0) * k);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = (t, x, z, size, col) => { g.font = `700 ${size}px Teko, "Arial Narrow", sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(20,10,30,.85)'; g.strokeText(t, x, z); g.fillStyle = col; g.fillText(t, x, z); };
  label('CHENNAI', wmX(0), wmZ(0), 34, '#ffc6dc'); label('Mylapore', wmX(-320), wmZ(150), 18, '#ffb08a'); label('T. Nagar', wmX(120), wmZ(250), 18, '#ffd166'); label('Marina Beach', wmX(470), wmZ(-160), 18, '#5ef2ff'); label('Stunt Park', wmX(0), wmZ(-630), 20, '#ffb08a'); label('CHENNAI INTL ✈', wmX(700), wmZ(560), 22, '#5ef2ff'); label('▲ SPACE CENTER', wmX(rocket.padX), wmZ(rocket.padZ + 120), 20, '#ffd166');
  for (const d of MAP_DRAWERS) if (d.world) d.world(g, wmX, wmZ, k, label);
  ACTS.forEach((A, i) => { const I = ISLANDS[i]; label('★ ' + A.name, wmX(I.x), wmZ(I.z - I.r - 10), 22, '#' + new THREE.Color(A.color).getHexString()); });
  for (const I of ISLANDS){ label(I.name.toUpperCase(), wmX(I.x), wmZ(I.z - I.r - 70), 34, '#ffffff'); label('✈', wmX(I.x - 170), wmZ(I.z), 26, '#5ef2ff'); }
  if (game.waypoint){ g.strokeStyle = '#5ef2ff'; g.lineWidth = 4; g.beginPath(); g.arc(wmX(game.waypoint.x), wmZ(game.waypoint.z), 18 + Math.sin(game.time * 5) * 3, 0, Math.PI * 2); g.stroke(); }
  for (const pl of planes) if (pl !== game.inPlane && pl.mesh.visible){ g.fillStyle = '#fff3f8'; g.beginPath(); g.arc(wmX(pl.x), wmZ(pl.z), 4, 0, Math.PI * 2); g.fill(); }
  L.festWorld(g, label, k);   // festival, speed cameras, danger signs
  L.slWorldMap(g, k);
  const f = focus();
  if (f){ const x = wmX(f.x), z = wmZ(f.z); g.save(); g.translate(x, z); g.rotate(-f.h + Math.PI); g.fillStyle = '#ffd166'; g.strokeStyle = '#1a0f2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); label('YOU', x, z + 28, 22, '#ffd166'); }
}
function toggleWorldMap(force){
  const open = force !== undefined ? force : $('worldmap').hidden;
  if (open && game.state !== 'play') return;
  $('worldmap').hidden = !open; game.state = open ? 'map' : 'play'; $('touch').hidden = open || !isTouch;
  for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false;
}
wmC.addEventListener('click', e => {
  const r = wmC.getBoundingClientRect(), x = WM.x0 + (e.clientX - r.left) / r.width * (WM.x1 - WM.x0), z = WM.z0 + (e.clientY - r.top) / r.height * (WM.z1 - WM.z0);
  let best = null, bd = 1e12;
  for (const I of ISLANDS){ const d = Math.hypot(x - I.x, z - I.z); if (d < I.r * 1.6 && d < bd){ bd = d; best = AIRPORTS.find(A => A.name === I.name); } }
  if (!best && Math.hypot(x - 300, z) < 900) best = AIRPORTS[0];
  if (best){ setWaypoint(best); banner('WAYPOINT SET', best.name, 'var(--cyan)'); blip(880, .1, 'triangle'); }
});
$('wmClose').onclick = () => toggleWorldMap(false);
$('wmClear').onclick = () => { setWaypoint(null); };
$('minimap').addEventListener('click', () => toggleWorldMap(true));

