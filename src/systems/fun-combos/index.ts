// @ts-nocheck — converted from src/legacy/250-fun-combos-drift-radio.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, ST, api, define, fmtR, game, gameEvent, keys, rand } from '@core';

/** boots exactly where src/legacy/250-fun-combos-drift-radio.js used to run (src/modules/index.ts) */
export const slot = '250-fun-combos-drift-radio';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly combo: any;
    addStyle: any;
    comboBreak: any;
    renderCombo: any;
    readonly smokePool: any;
    readonly smokeTex: any;
    readonly rearWheel: any;
    emitSmoke: any;
    emitSpray: any;
    emitSparks: any;
    readonly crackTex: any;
    readonly crackedGlassMat: any;
    emitShards: any;
    dentCar: any;
    damageCar: any;
    repairCar: any;
    engineSmoke: any;
    readonly skidMesh: any;
    placeSkid: any;
    updateBlossomHud: any;
    funCar: any;
    readonly STATIONS: any;
    readonly mtof: any;
    cycleRadio: any;
    updateFun: any;
  }
}

export function init(): void {
  const { makeLabel, scene, ROADS, parks, stationPark, glassMat, chromeMat, glowTex, persist, focus, env, toBus,
    initAudio, blip, banner, addCash, admin, ISLANDS, onLand } = LG;
  define({ emitSmoke: emitSmokeBase, emitSpray: emitSprayBase, emitSparks: emitSparksBase,
    emitShards: emitShardsBase, dentCar: dentCarBase, damageCar: damageCarBase, repairCar: repairCarBase,
    emitSparksAt: emitSparksAtBase, musicTick: musicTickBase });   // wrappable: wrap('emitSmoke', next => …)
  provide({ get combo(){ return combo; }, addStyle, comboBreak, renderCombo, get smokePool(){ return smokePool; },
    get smokeTex(){ return smokeTex; }, get rearWheel(){ return rearWheel; }, emitSmoke, emitSpray, emitSparks,
    get crackTex(){ return crackTex; }, get crackedGlassMat(){ return crackedGlassMat; }, emitShards, dentCar,
    damageCar, repairCar, engineSmoke, get skidMesh(){ return skidMesh; }, placeSkid, updateBlossomHud, funCar,
    get STATIONS(){ return STATIONS; }, get mtof(){ return mtof; }, cycleRadio, updateFun });
  /* ================= fun: combos, drift, smash props, speed traps, blossoms, radio ================= */
  game.timeScale = 1; game.slowmo = false;
  // ---- style combo ----
  const combo = { pts: 0, mult: 1, t: 0, feed: [] };
  function addStyle(label, pts){
    if (game.mode !== 'free' || game.inPlane) return;
    const gained = Math.round(pts * combo.mult);
    gameEvent('trick', { label, pts: gained }); ST.style += gained; combo.pts += gained; combo.mult = Math.min(10, combo.mult + 0.5); combo.t = 3.5;
    combo.feed.unshift({ label, pts: gained, t: 2.4 }); if (combo.feed.length > 4) combo.feed.length = 4;
    renderCombo(); blip(620 + combo.mult * 70, .06, 'triangle');
  }
  function comboBreak(){ if (combo.pts > 0){ combo.feed.unshift({ label: 'COMBO LOST', pts: 0, t: 2, cls: 'bad' }); combo.feed.length = Math.min(4, combo.feed.length); combo.pts = 0; combo.mult = 1; combo.t = 0; renderCombo(); blip(150, .25, 'sawtooth'); } }
  function bankCombo(){ const n = Math.round(combo.pts); if (n > 0){ addCash(n); combo.feed.unshift({ label: `BANKED ${fmtR(n)}`, pts: 0, t: 2.6, cls: 'good' }); combo.feed.length = Math.min(4, combo.feed.length); blip(990, .15, 'triangle'); } combo.pts = 0; combo.mult = 1; renderCombo(); }
  function renderCombo(){
    $('combo').hidden = !(combo.pts > 0 || combo.feed.length);
    $('comboMult').textContent = combo.pts > 0 ? 'x' + (combo.mult % 1 ? combo.mult.toFixed(1) : combo.mult) : '';
    $('comboPts').textContent = combo.pts > 0 ? fmtR(combo.pts) : '';
    $('comboFeed').innerHTML = combo.feed.map(f => `<div class="${f.cls || ''}">${f.label}${f.pts ? ` <b>+${f.pts.toLocaleString('en-IN')}</b>` : ''}</div>`).join('');
  }
  // ---- particles: smoke, sparks, skid marks ----
  const smokePool = [], sparkPool = [], _white = new THREE.Color(1, 1, 1);
  // billowy tyre smoke: soft noisy puffs that spin, grow and pick up the colour of the sky
  const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let n = 0; n < 26; n++){ const x = 64 + (Math.random() - .5) * 60, y = 64 + (Math.random() - .5) * 60, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(64, 64, 20, 64, 64, 64); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c); })();
  for (let i = 0; i < 140; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xe8e0f0, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); smokePool.push({ s, life: 0, vx: 0, vz: 0 }); }
  for (let i = 0; i < 60; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; s.scale.setScalar(0.5); scene.add(s); sparkPool.push({ s, life: 0, vx: 0, vy: 0, vz: 0 }); }
  game.smokeIdx = 0; let sparkIdx = 0, smokeAcc = 0, skidAcc = 0, skidIdx = 0;
  const rearWheel = (side) => { const L = game.player.spec.size[2] / 2 - 0.85, w = game.player.spec.size[0] / 2 - 0.14, sh = Math.sin(game.player.h), ch = Math.cos(game.player.h); return [game.player.x - sh * L + ch * side * w, game.player.z - ch * L - sh * side * w]; };
  function emitSmoke(...a){ return api.emitSmoke.apply(this, a); }   // wrappable: wrap('emitSmoke', next => …)
  function emitSmokeBase(dt, rate){
    smokeAcc += dt * 45 * rate;
    while (smokeAcc > 1){ smokeAcc--; const p = smokePool[game.smokeIdx++ % smokePool.length], [x, z] = rearWheel(game.smokeIdx % 2 ? 1 : -1);
      p.s.position.set(x, 0.45, z); p.life = 1.8; p.vx = (Math.random() - .5) * 1.6 - game.player.vx * 0.05; p.vz = (Math.random() - .5) * 1.6 - game.player.vz * 0.05; p.s.visible = true; p.s.scale.setScalar(1); p.s.material.rotation = Math.random() * 6.28; p.spinR = (Math.random() - .5) * 1.2; p.s.material.color.copy(env.fog).lerp(_white, 0.55); }
  }
  function emitSpray(...a){ return api.emitSpray.apply(this, a); }   // wrappable: wrap('emitSpray', next => …)
  function emitSprayBase(n){
    smokeAcc += n;
    while (smokeAcc > 1){ smokeAcc--; const p = smokePool[game.smokeIdx++ % smokePool.length], [x, z] = rearWheel(game.smokeIdx % 2 ? 1 : -1);
      p.s.position.set(x, 0.1, z); p.life = 1.2; p.vx = (Math.random() - .5) * 3 - game.player.vx * 0.15; p.vz = (Math.random() - .5) * 3 - game.player.vz * 0.15; p.s.visible = true; p.s.scale.setScalar(0.8); p.s.material.rotation = Math.random() * 6.28; p.spinR = (Math.random() - .5) * 2; p.s.material.color.setRGB(0.92, 0.97, 1); }
  }
  function emitSparks(...a){ return api.emitSparks.apply(this, a); }   // wrappable: wrap('emitSparks', next => …)
  function emitSparksBase(x, y, z, n){
    for (let k = 0; k < n; k++){ const p = sparkPool[sparkIdx++ % sparkPool.length]; p.s.position.set(x, y, z); p.life = 0.5 + Math.random() * 0.4; p.vx = (Math.random() - .5) * 14; p.vy = 2 + Math.random() * 4.5; p.vz = (Math.random() - .5) * 14; p.s.visible = true; }
  }
  // ---- crash damage: dented panels, cracked glass, flying glass, engine smoke ----
  const crackTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#e8eef8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(40,48,70,.75)'; g.lineCap = 'round';
    for (let n = 0; n < 3; n++){ const cx = 40 + Math.random() * 176, cy = 40 + Math.random() * 176;
      for (let k = 0; k < 11; k++){ let a = Math.random() * 6.28, x = cx, y = cy; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++){ a += (Math.random() - .5) * 0.6; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); }
      for (let r = 10; r < 60; r += 14 + Math.random() * 10){ g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 16; k++){ const a = k / 16 * 6.28, rr = r * (0.8 + Math.random() * 0.4); k ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + rr, cy); } g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const crackedGlassMat = new THREE.MeshStandardMaterial({ color: 0xb8c4dc, map: crackTex, metalness: 0.55, roughness: 0.3, envMap: game.envMap, envMapIntensity: 1.2 });
  const shardGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.09, 0, 0), new THREE.Vector3(0.1, 0.02, 0), new THREE.Vector3(0, 0.13, 0)]);
  const shardMat = new THREE.MeshBasicMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const shards = []; let shardIdx = 0;
  for (let i = 0; i < 60; i++){ const m = new THREE.Mesh(shardGeo, shardMat); m.visible = false; scene.add(m); shards.push({ m, life: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0 }); }
  function emitShards(...a){ return api.emitShards.apply(this, a); }   // wrappable: wrap('emitShards', next => …)
  function emitShardsBase(x, y, z, n, vx, vz){
    for (let k = 0; k < n; k++){ const p = shards[shardIdx++ % shards.length]; p.m.position.set(x + (Math.random() - .5) * 1.2, y + Math.random() * 0.4, z + (Math.random() - .5) * 1.2);
      p.vx = vx * 0.35 + (Math.random() - .5) * 9; p.vy = 1.3 + Math.random() * 3.8; p.vz = vz * 0.35 + (Math.random() - .5) * 9; p.sx = (Math.random() - .5) * 24; p.sy = (Math.random() - .5) * 24;
      p.life = 3 + Math.random() * 1.5; p.m.scale.setScalar(0.6 + Math.random()); p.m.visible = true; }
  }
  function updateShards(dt){
    for (const p of shards){ if (p.life <= 0) continue; p.life -= dt; const m = p.m;
      if (m.position.y > 0.03 || p.vy > 0){ p.vy -= game.GRAV * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt; m.rotation.x += p.sx * dt; m.rotation.y += p.sy * dt;
        if (m.position.y <= 0.03){ m.position.y = 0.03; p.vy = p.vy < -3 ? -p.vy * 0.25 : 0; p.vx *= 0.4; p.vz *= 0.4; if (!p.vy){ m.rotation.set(-Math.PI / 2, 0, m.rotation.z); } } }
      if (p.life < 0.6) m.scale.multiplyScalar(0.9); if (p.life <= 0) m.visible = false; }
  }
  const noise1 = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  // push the body in around the impact point; the triangles that move get flat normals so they look crumpled
  function dentCar(...a){ return api.dentCar.apply(this, a); }   // wrappable: wrap('dentCar', next => …)
  function dentCarBase(c, wx, wz, amt){
    const ud = c.mesh.userData, geo = ud.body.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, a = pos.array;
    if (!ud.dentBase){ ud.dentBase = a.slice(); ud.normBase = nor.array.slice(); geo.computeBoundingBox(); }
    const bb = geo.boundingBox, sh = Math.sin(c.h), ch = Math.cos(c.h);
    const lx = wx * ch - wz * sh, lz = wx * sh + wz * ch, ln = Math.hypot(lx, lz) || 1, nx = lx / ln, nz = lz / ln;
    const hw = (bb.max.x - bb.min.x) / 2, hl = (bb.max.z - bb.min.z) / 2, cy = bb.min.y + (bb.max.y - bb.min.y) * 0.6;
    const k = 1 / Math.max(Math.abs(nx) / hw, Math.abs(nz) / hl), px = nx * k, pz = nz * k;
    const R = 0.8 + amt * 1.2, depth = Math.min(0.3, 0.07 + amt * 0.8), base = ud.dentBase, hitTri = new Set();
    for (let i = 0; i < a.length; i += 3){
      const dx = a[i] - px, dy = (a[i + 1] - cy) * 1.5, dz = a[i + 2] - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > R) continue;
      const f = 1 - d / R, push = depth * f * f * (0.6 + 0.8 * noise1(i + (c.dmg * 97 | 0)));
      let ox = a[i] - nx * push, oy = a[i + 1] - push * 0.3, oz = a[i + 2] - nz * push;
      const mx = ox - base[i], my = oy - base[i + 1], mz = oz - base[i + 2], ml = Math.hypot(mx, my, mz);
      if (ml > 0.36){ const q = 0.36 / ml; ox = base[i] + mx * q; oy = base[i + 1] + my * q; oz = base[i + 2] + mz * q; }
      a[i] = ox; a[i + 1] = oy; a[i + 2] = oz; hitTri.add((i / 9) | 0);
    }
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), na = nor.array;
    for (const t of hitTri){ const o = t * 9; A.fromArray(a, o); B.fromArray(a, o + 3); C.fromArray(a, o + 6); B.sub(A); C.sub(A); B.cross(C).normalize(); for (let v = 0; v < 3; v++) B.toArray(na, o + v * 3); }
    pos.needsUpdate = true; nor.needsUpdate = true;
  }
  function damageCar(...a){ return api.damageCar.apply(this, a); }   // wrappable: wrap('damageCar', next => …)
  function damageCarBase(c, amt, wx, wz){
    const ud = c.mesh.userData; if (!ud.body || amt < 0.01 || admin.god) return;
    const was = c.dmg || 0; c.dmg = Math.min(1, was + amt);
    dentCar(c, wx, wz, amt);
    if (amt > 0.06){ emitShards(c.x + wx * 1.4, 1.1, c.z + wz * 1.4, Math.round(5 + amt * 50), c.vx, c.vz); blip(2200 + Math.random() * 900, .06, 'square'); }
    if (c.dmg > 0.3 && ud.cabin && !ud.cracked){ ud.cracked = true; ud.cabin.material = crackedGlassMat; emitShards(c.x, 1.5, c.z, 16, c.vx, c.vz); }
    if (c === game.player && was < 0.6 && c.dmg >= 0.6) banner('CAR SMOKING', game.mode === 'free' ? 'Find a mechanic 🔧 on the map' : 'Press R to fix it', 'var(--pink)');
    if (c === game.player && was < 1 && c.dmg >= 1) banner('WRECKED!', game.mode === 'free' ? 'Drive to a mechanic 🔧 to fix it' : 'Press R to fix your car', 'var(--pink)');
  }
  function repairCar(...a){ return api.repairCar.apply(this, a); }   // wrappable: wrap('repairCar', next => …)
  function repairCarBase(c){
    const ud = c.mesh.userData; c.dmg = 0;
    if (ud.dentBase){ const g = ud.body.geometry; g.attributes.position.array.set(ud.dentBase); g.attributes.normal.array.set(ud.normBase); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
    if (ud.cracked){ ud.cabin.material = glassMat; ud.cracked = false; }
  }
  let engAcc = 0;
  function engineSmoke(dt, c){
    const d = c.dmg || 0; if (d < 0.45) return;
    engAcc += dt * (d - 0.4) * 30; const L = c.spec.size[2] / 2 - 0.9, x = c.x + Math.sin(c.h) * L, z = c.z + Math.cos(c.h) * L, y = c.spec.size[1] + (c.spec.lift || 0.42) + 0.2;
    while (engAcc > 1){ engAcc--; const p = smokePool[game.smokeIdx++ % smokePool.length];
      p.s.position.set(x + (Math.random() - .5) * 0.6, y, z + (Math.random() - .5) * 0.6); p.life = 1.8; p.vx = (Math.random() - .5) - c.vx * 0.04; p.vz = (Math.random() - .5) - c.vz * 0.04; p.s.visible = true; p.s.scale.setScalar(0.6); p.spinR = (Math.random() - .5);
      p.s.material.color.setRGB(0.62, 0.6, 0.66).multiplyScalar(1.6 - d * 0.8); }
    if (d > 0.85 && Math.random() < dt * 30){ const p = sparkPool[sparkIdx++ % sparkPool.length]; p.s.position.set(x + (Math.random() - .5) * 0.8, y - 0.1, z + (Math.random() - .5) * 0.8); p.life = 0.35 + Math.random() * 0.3; p.vx = (Math.random() - .5) * 2; p.vy = 2 + Math.random() * 3; p.vz = (Math.random() - .5) * 2; p.s.material.color.setHex(0xff4a10); p.s.visible = true; }
  }
  const SKID_N = 800, skidMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c0a10, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), SKID_N);
  skidMesh.frustumCulled = false; scene.add(skidMesh);
  { const M4 = new THREE.Matrix4().makeTranslation(0, -100, 0); for (let i = 0; i < SKID_N; i++) skidMesh.setMatrixAt(i, M4); }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s1 = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function placeSkid(dt){
    if (game.player.onWater) return;
    skidAcc += dt; if (skidAcc < 0.025) return; skidAcc = 0;
    _q.setFromAxisAngle(_up, game.player.h);
    for (const side of [-1, 1]){ const [x, z] = rearWheel(side); _m4.compose(_v.set(x, (game.player.gy || 0) + 0.09, z), _q, _s1); skidMesh.setMatrixAt(skidIdx++ % SKID_N, _m4); }
    skidMesh.instanceMatrix.needsUpdate = true;
  }
  // ---- smashable props ----
  const crateTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#b8864a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a5e2e'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2); g.strokeStyle = '#6a4420'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(6, 6); g.lineTo(58, 58); g.stroke(); return new THREE.CanvasTexture(c); })();
  const coneTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ff6a1a'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#ffffff'; g.fillRect(0, 22, 8, 10); g.fillRect(0, 40, 8, 6); return new THREE.CanvasTexture(c); })();
  const propGeo = {
    cone: (() => { const c = new THREE.ConeGeometry(0.32, 0.85, 12); c.translate(0, 0.5, 0); return c; })(),
    crate: (() => { const g = new THREE.BoxGeometry(1.1, 1.1, 1.1); g.translate(0, 0.55, 0); return g; })(),
    barrel: (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 1.1, 14); g.translate(0, 0.55, 0); return g; })(),
    bin: (() => { const g = new THREE.CylinderGeometry(0.36, 0.3, 0.95, 12); g.translate(0, 0.475, 0); return g; })(),
  };
  const propMat = { cone: new THREE.MeshLambertMaterial({ map: coneTex }), crate: new THREE.MeshLambertMaterial({ map: crateTex }), barrel: new THREE.MeshStandardMaterial({ color: 0xd8203a, metalness: 0.5, roughness: 0.4, envMap: game.envMap }), bin: new THREE.MeshLambertMaterial({ color: 0x2f5a4a }) };
  const props = [];
  function addProp(type, x, z, y){
    props.push({ type, ox: x, oz: z, oy: y || 0, x, z, y: y || 0, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, state: 0, t: 0, r: type === 'crate' ? 0.75 : 0.45 });
  }
  for (let k = 0; k < 260; k++){
    const c = ROADS[Math.floor(rand() * ROADS.length)], s = -470 + rand() * 940;
    if (ROADS.some(r => Math.abs(r - s) < 14)) continue;
    const side = rand() < .5 ? -10.2 : 10.2, along = rand() < .5, type = ['cone', 'cone', 'crate', 'barrel', 'bin'][Math.floor(rand() * 5)];
    if (along) addProp(type, c + side, s); else addProp(type, s, c + side);
  }
  function crateWall(cx, cz, cols, rows, alongX){
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols - r; i++){ const o = (i - (cols - r - 1) / 2) * 1.12; addProp('crate', alongX ? cx + o : cx, alongX ? cz : cz + o, r * 1.1); }
  }
  crateWall(-60, -640, 7, 5, true); crateWall(60, -690, 6, 4, true); crateWall(200, -620, 5, 4, false); crateWall(80, 120, 5, 3, true); crateWall(-240, 300, 5, 3, false);
  for (let k = 0; k < 12; k++) addProp('cone', -100 + k * 2.2, -520); for (let k = 0; k < 10; k++) addProp('barrel', 140 + k * 1.2, -740);
  // all props of one kind are a single instanced mesh: one draw per kind instead of one draw per cone
  const _pm = new THREE.Matrix4(), _pe = new THREE.Euler(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _ps = new THREE.Vector3(1, 1, 1);
  function setPropMatrix(p){ _pm.compose(_pv.set(p.x, p.y, p.z), _pq.setFromEuler(_pe.set(p.rx, 0, p.rz)), _ps); p.im.setMatrixAt(p.i, _pm); p.im.instanceMatrix.needsUpdate = true; }
  for (const type in propGeo){
    const list = props.filter(p => p.type === type), im = new THREE.InstancedMesh(propGeo[type], propMat[type], list.length);
    im.castShadow = type === 'crate'; im.frustumCulled = false; im.userData.dynamic = true; scene.add(im);
    list.forEach((p, i) => { p.im = im; p.i = i; setPropMatrix(p); });
  }
  function knock(p, vx, vz, speed, primary){
    p.state = 1; p.t = 0; const k = primary ? 1.1 : 0.55;
    p.vx = vx * k + (Math.random() - .5) * 4; p.vz = vz * k + (Math.random() - .5) * 4; p.vy = (3 + speed * (primary ? 0.22 : 0.12) + Math.random() * 3) * 0.66;
    p.sx = (Math.random() - .5) * 12; p.sz = (Math.random() - .5) * 12;
    if (primary){
      emitSparks(p.x, p.y + 0.6, p.z, 6); blip(220 + Math.random() * 160, .07, 'square');
      addStyle(p.type === 'crate' ? 'CRATE SMASH' : p.type === 'cone' ? 'CONE' : 'SMASH', p.type === 'crate' ? 60 : 40);
      for (const q of props) if (q !== p && q.state !== 1 && Math.abs(q.x - p.x) < 2.6 && Math.abs(q.z - p.z) < 2.6) knock(q, vx, vz, speed, false);
    }
  }
  function smashProps(x, z, y, vx, vz, speed, rad){
    if (speed < 3) return;
    for (const p of props){ if (p.state === 1) continue; const dx = p.x - x, dz = p.z - z; if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue; if (Math.hypot(dx, dz) < rad + p.r && y < p.y + 1.6) knock(p, vx, vz, speed, true); }
  }
  function updateProps(dt, f){
    for (const p of props){
      if (p.state === 1){
        p.t += dt; p.vy -= game.GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sx * dt; p.rz += p.sz * dt;
        const land = onLand(p.x, p.z);
        if (land && p.y <= 0){
          p.y = 0;
          if (Math.abs(p.vy) > 2.5){ p.vy = -p.vy * 0.35; p.vx *= 0.6; p.vz *= 0.6; p.sx *= 0.5; p.sz *= 0.5; }
          else { p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; if (Math.hypot(p.vx, p.vz) < 0.4){ p.state = 2; p.t = 0; const q = Math.PI / 2; p.rx = Math.round(p.rx / q) * q; p.rz = Math.round(p.rz / q) * q; } }
        }
        if (!land && p.y < -4){ p.state = 2; p.t = 0; }
        setPropMatrix(p);
      } else if (p.state === 2){
        p.t += dt;
        if (p.t > 25 && f && Math.hypot(f.x - p.ox, f.z - p.oz) > 90){ p.state = 0; p.x = p.ox; p.z = p.oz; p.y = p.oy; p.rx = p.rz = 0; setPropMatrix(p); }
      }
    }
  }
  // ---- speed traps ----
  const TRAPS = [[160, 200, 'z'], [-80, -200, 'z'], [400, 120, 'z'], [400, 280, 'x'], [-80, -280, 'x'], [-320, 40, 'x']].map(([road, along, ax], i) => {
    const x = ax === 'z' ? road : along, z = ax === 'z' ? along : road, g = new THREE.Group();
    const px = ax === 'z' ? road + 10.5 : along, pz = ax === 'z' ? along : road + 10.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), chromeMat); pole.position.set(px, 3, pz); g.add(pole);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), new THREE.MeshLambertMaterial({ color: 0x2a2238 })); cam.position.set(px, 6.2, pz); g.add(cam);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2040 })); light.position.set(px, 6.9, pz); g.add(light);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ax === 'z' ? 18 : 1, ax === 'z' ? 1 : 18), new THREE.MeshBasicMaterial({ color: 0xfff3f8, transparent: true, opacity: 0.8 })); line.rotation.x = -Math.PI / 2; line.position.set(x, 0.06, z); g.add(line);
    const lab = makeLabel('SPEED TRAP', '#ff6a8a', 10); lab.position.set(px, 8.6, pz); g.add(lab);
    scene.add(g);
    return { i, road, along, ax, x, z, light, cd: 0 };
  });
  // ---- golden blossoms (collectibles) ----
  const BLOSSOMS = [];
  parks.slice(0, 8).forEach(p => { const cx = p.x0 + p.S / 2, cz = p.z0 + p.S / 2; BLOSSOMS.push(p.sak || p === stationPark ? [cx + 18, 1.6, cz + p.S / 2 - 4] : [cx, 1.6, cz]); });
  BLOSSOMS.push([540, 1.6, -300], [548, 1.6, 260], [700, 1.6, 470]);
  BLOSSOMS.push([123.5, 23.5, -560], [0, 15, -604], [-150, 4, -562], [240, 1.6, -740]);
  BLOSSOMS.push([0, 2.2, -191], [160, 2.2, 49], [-320, 2.2, -31]);
  { const [S, D, F, E] = ISLANDS;
    BLOSSOMS.push([S.x + 40, 1.6, S.z + 110], [S.x + 170, 1.6, S.z + 215], [S.x - 60, 1.6, S.z - 250]);
    BLOSSOMS.push([D.x + 70, 1.6, D.z + 165], [D.x + 160, 1.6, D.z - 60], [D.x + 300, 1.6, D.z + 150]);
    BLOSSOMS.push([F.x + 110, 1.6, F.z + 140], [F.x - 20, 1.6, F.z + 85], [F.x + 300, 1.6, F.z + 200]);
    BLOSSOMS.push([E.x - 55, 1.6, E.z - 60], [E.x + 60, 1.6, E.z + 160], [E.x, 1.6, E.z + 400]);
    for (const I of ISLANDS) if (I.blossomSpots) BLOSSOMS.push(...I.blossomSpots); }
  if (!game.save.blossoms) game.save.blossoms = []; if (!game.save.traps) game.save.traps = {}; if (game.save.radio === undefined) game.save.radio = 1;
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x8a5a00, emissiveIntensity: 0.8, metalness: 1, roughness: 0.2, envMap: game.envMap });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0x5a5448, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.3, envMap: game.envMap });
  const blossomMeshes = BLOSSOMS.map(([x, y, z], i) => {
    const g = new THREE.Group(), fl = new THREE.Group(); fl.rotation.x = Math.PI / 2; fl.scale.setScalar(1.4); g.add(fl);
    fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), goldMat));
    for (let k = 0; k < 5; k++){ const p = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), petalMat); const a = k / 5 * Math.PI * 2; p.scale.set(1, 0.35, 0.7); p.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); p.rotation.y = -a; fl.add(p); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff6e0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(4); g.add(glow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.25, depthWrite: false })); beam.position.y = 15 - y; g.add(beam);
    g.position.set(x, y, z); g.visible = !game.save.blossoms.includes(i); scene.add(g); return g;
  });
  function updateBlossomHud(){ $('blossoms').textContent = `✿ Jasmine ${game.save.blossoms.length} / ${BLOSSOMS.length}`; }
  updateBlossomHud();
  function checkBlossoms(f){
    const r = game.inPlane ? 7 : game.onFoot ? 2.4 : 3.8, fy = (f.y || 0) + (game.onFoot ? 1 : 0.8);
    BLOSSOMS.forEach(([x, y, z], i) => {
      if (!blossomMeshes[i].visible) return;
      const dx = f.x - x, dz = f.z - z; if (dx * dx + dz * dz > 400) return;
      if (Math.hypot(dx, fy - y, dz) < r){
        blossomMeshes[i].visible = false; game.save.blossoms.push(i); persist(); updateBlossomHud(); addCash(25000); emitSparksAt(x, y, z);
        const n = game.save.blossoms.length, all = n === BLOSSOMS.length;
        if (all){ addCash(10000000); banner('ALL BLOSSOMS FOUND!', '+₹1,00,00,000 bonus', 'var(--gold)'); }
        else banner('GOLDEN BLOSSOM', `${n} / ${BLOSSOMS.length} · +₹25,000`, 'var(--sakura)');
        blip(1320, .12, 'triangle'); setTimeout(() => blip(1760, .2, 'triangle'), 90);
      }
    });
  }
  function emitSparksAt(...a){ return api.emitSparksAt.apply(this, a); }   // wrappable: wrap('emitSparksAt', next => …)
  function emitSparksAtBase(x, y, z){ emitSparks(x, y, z, 14); sparkPool.forEach(p => { if (p.life > 0) p.s.material.color.setHex(0xffc6dc); }); }
  // ---- per-car fun (called from updatePlayerCar) ----
  game.drift = { on: false, pts: 0, off: 0 };
  function funCar(dt, speed, vR){
    const hy = game.player.y - (game.player.gy || 0), air = hy > 0.02 && !game.player.onRamp;
    const sliding = !air && Math.abs(vR) > 3.5 && speed > 10;
    if (sliding){ game.drift.on = true; game.drift.off = 0; game.drift.pts += typeof LG.qDriftRate === 'function' ? LG.qDriftRate(dt, speed, vR) : Math.abs(vR) * speed * dt * 0.9; emitSmoke(dt, 1); placeSkid(dt); }
    else if (game.drift.on){ game.drift.off += dt; if (game.drift.off > 0.35){ if (game.drift.pts > 40){ if (typeof LG.qDriftEnd === 'function') LG.qDriftEnd(game.drift.pts); else addStyle('DRIFT', Math.round(game.drift.pts)); } game.drift.on = false; game.drift.pts = 0; } }
    if (!air && keys.gas && keys.brake && speed < 6){ emitSmoke(dt, 1.5); placeSkid(dt); }
    if (speed > 20 && !air) for (const t of game.traffic){ if (t.hit || (t.nm || 0) > game.time) continue; const dx = t.x - game.player.x, dz = t.z - game.player.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const d = Math.hypot(dx, dz); if (d > 3.8 && d < 5.4){ t.nm = game.time + 3; addStyle('NEAR MISS', 150); } }
    // big-air slow motion, but never while the admin flying car is on (it stays high, so the whole flight was in slow motion)
    if (air){ game.player.peak = Math.max(game.player.peak || 0, hy); game.slowmo = game.mode === 'free' && game.player.peak > 6.5 && game.player.vy < 3 && hy > 1.5 && !(typeof LG.ABUSE !== 'undefined' && LG.ABUSE.fly); } else { game.player.peak = 0; game.slowmo = false; }
    smashProps(game.player.x, game.player.z, game.player.y, game.player.vx, game.player.vz, speed, 2.0);
    if (game.mode === 'free') for (const tr of TRAPS){
      const along = tr.ax === 'z' ? game.player.z - tr.along : game.player.x - tr.along, across = tr.ax === 'z' ? game.player.x - tr.road : game.player.z - tr.road;
      if (Math.abs(along) < 2.5 && Math.abs(across) < 10 && tr.cd < game.time && speed > 8){
        tr.cd = game.time + 3; const kmh = Math.round(speed * 3.6), best = game.save.traps[tr.i] || 0;
        if (kmh > best){ game.save.traps[tr.i] = kmh; persist(); }
        addStyle(`SPEED TRAP ${kmh} KM/H${kmh > best ? ' · RECORD' : ''}`, kmh * 3);
        $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90); blip(1800, .05, 'square');
      }
    }
  }
  // ---- radio ----
  const STATIONS = [
    { name: 'Radio off' },
    { name: 'Sunset FM', bpm: 100, roots: [57, 53, 48, 55], minor: [1, 0, 0, 0], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', arp: [0, 2, 3, 2, 1, 2, 3, 4], arpEvery: 1, wave: 'square', bass: [0, 0, 0, 0, 0, 0, 0, 0], swing: 0, pad: 'sawtooth' },
    { name: 'Marina Lo-Fi', bpm: 78, roots: [50, 55, 48, 57], minor: [1, 0, 0, 1], seventh: true, kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', arp: [0, 1, 2, 3, 2, 1, 4, 2], arpEvery: 2, wave: 'triangle', bass: [0, null, null, 0, null, 7, null, null], swing: 0.045, pad: 'triangle' },
    { name: 'Turbo Drive', bpm: 128, roots: [52, 48, 55, 50], minor: [1, 0, 0, 0], kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', arp: [0, 4, 2, 4, 1, 4, 2, 4], arpEvery: 1, wave: 'sawtooth', bass: [0, 12, 0, 12, 0, 12, 0, 12], swing: 0, pad: 'sawtooth' },
  ];
  game.musicGain = null; let noiseBuf = null, mStep = 0, mNext = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function ensureMusic(){
    if (!game.actx || game.musicGain) return;
    game.musicGain = game.actx.createGain(); game.musicGain.gain.value = 0; toBus(game.musicGain, 0.12);
    noiseBuf = game.actx.createBuffer(1, game.actx.sampleRate, game.actx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(musicTick, 25);
  }
  function mNote(type, f, t, dur, g, cut, att){
    const o = game.actx.createOscillator(), a = game.actx.createGain(); o.type = type; o.frequency.value = f; let node = o;
    if (cut){ const fl = game.actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); node = fl; }
    node.connect(a); a.connect(game.musicGain);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + (att || 0.01)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function mNoise(t, dur, g, type, freq){ const s = game.actx.createBufferSource(); s.buffer = noiseBuf; const fl = game.actx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; const a = game.actx.createGain(); s.connect(fl); fl.connect(a); a.connect(game.musicGain); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t); s.stop(t + dur + 0.02); }
  function mKick(t){ const o = game.actx.createOscillator(), a = game.actx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); a.gain.setValueAtTime(0.7, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(a); a.connect(game.musicGain); o.start(t); o.stop(t + 0.3); }
  function musicStep(S, st, t){
    const s = st % 16, bar = Math.floor(st / 16) % 4, root = S.roots[bar], third = S.minor[bar] ? 3 : 4, sev = S.minor[bar] ? 10 : 11;
    const tones = S.seventh ? [0, third, 7, sev, 12, third + 12] : [0, third, 7, 12, third + 12, 19];
    if (S.kick[s] === 'x') mKick(t);
    if (S.snare[s] === 'x'){ mNoise(t, 0.18, 0.28, 'bandpass', 1800); mNote('triangle', 190, t, 0.08, 0.12); }
    if (S.hat[s] === 'x') mNoise(t, 0.04, 0.07, 'highpass', 7000);
    if (s % 2 === 0){ const b = S.bass[s / 2]; if (b !== null && b !== undefined) mNote('sawtooth', mtof(root - 24 + b), t, 60 / S.bpm / 2 * 0.95, 0.13, 520); }
    if (s % S.arpEvery === 0){ const idx = S.arp[(s / S.arpEvery) % S.arp.length]; mNote(S.wave, mtof(root + 12 + tones[idx % tones.length]), t, 60 / S.bpm / 4 * 1.6, S.arpEvery > 1 ? 0.05 : 0.045, S.wave === 'sawtooth' ? 2600 : 3600); }
    if (s === 0){ const len = 60 / S.bpm * 4; for (const k of [0, 1, 2]) mNote(S.pad, mtof(root + tones[k]), t, len * 0.98, 0.03, 1200, 0.4); }
  }
  function musicTick(...a){ return api.musicTick.apply(this, a); }   // wrappable: wrap('musicTick', next => …)
  function musicTickBase(){
    if (!game.actx || !game.musicGain) return;
    const S = STATIONS[game.save.radio]; if (!S || !S.bpm){ mNext = 0; return; }
    if (mNext < game.actx.currentTime) mNext = game.actx.currentTime + 0.05;
    while (mNext < game.actx.currentTime + 0.15){ musicStep(S, mStep, mNext + (mStep % 2 ? S.swing : 0)); mNext += 60 / S.bpm / 4; mStep++; }
  }
  function cycleRadio(){ game.save.radio = (game.save.radio + 1) % STATIONS.length; persist(); mStep = 0; updateRadioHud(); banner('', '♪ ' + STATIONS[game.save.radio].name); }
  function updateRadioHud(){ $('radio').textContent = '♪ ' + STATIONS[game.save.radio].name + ' · Q'; }
  updateRadioHud();
  $('radio').addEventListener('click', e => { e.stopPropagation(); initAudio(); cycleRadio(); });
  // ---- per-frame update for all fun systems ----
  function updateFun(dt, realDt){
    ensureMusic();
    if (game.musicGain) game.musicGain.gain.setTargetAtTime(game.muted ? 0 : 0.55 * game.radioDuck * SET.music, game.actx.currentTime, 0.2);
    if (game.onFoot || game.inPlane || game.state !== 'play') game.slowmo = false;
    document.body.classList.toggle('slowmo', game.timeScale < 0.8);
    const f = focus();
    // combo timer
    if (combo.pts > 0){ combo.t -= realDt; $('comboBar').style.width = Math.max(0, combo.t / 3.5 * 100) + '%'; if (combo.t <= 0) bankCombo(); }
    let changed = false; for (const fd of combo.feed) fd.t -= realDt; const before = combo.feed.length; combo.feed = combo.feed.filter(fd => fd.t > 0); if (combo.feed.length !== before) changed = true; if (changed) renderCombo();
    // particles
    for (const p of smokePool){ if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0){ p.s.visible = false; continue; } const a = 1 - p.life / 1.8; p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += dt * 1.1; p.vx *= 1 - dt; p.vz *= 1 - dt; p.s.material.rotation += p.spinR * dt; p.s.scale.setScalar(1.4 + Math.sqrt(a) * 6); p.s.material.opacity = (1 - a) * (1 - a) * 0.75; }
    updateShards(dt);
    for (const p of sparkPool){ if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0){ p.s.visible = false; p.s.material.color.setHex(0xffb040); continue; } p.vy -= game.GRAV * dt; p.s.position.x += p.vx * dt; p.s.position.y = Math.max(0.05, p.s.position.y + p.vy * dt); p.s.position.z += p.vz * dt; p.s.material.opacity = Math.min(1, p.life * 2); }
    updateProps(dt, f);
    for (const tr of TRAPS) tr.light.visible = (game.time * 2 | 0) % 2 === 0;
    blossomMeshes.forEach((g, i) => { if (g.visible){ g.rotation.y = game.time * 1.5 + i; g.position.y = BLOSSOMS[i][1] + Math.sin(game.time * 2 + i) * 0.25; } });
    if (game.state === 'play' && f && game.mode === 'free'){
      checkBlossoms(f);
      if (game.onFoot) smashProps(game.ped.x, game.ped.z, game.ped.y, game.ped.vx * 1.5, game.ped.vz * 1.5, Math.hypot(game.ped.vx, game.ped.vz) + 2, 0.7);
    }
  }
}
