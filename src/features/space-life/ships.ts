// @ts-nocheck — flying your own ship: buying, upgrades, lasers, shields, mining, pirates, the cockpit and the space HUD
import { L as LG, $, clamp, fmtR, game, keys, onHook, raw, wrap } from '@core';
import { SX, sv } from './shared';
import { hash } from '../sea/kit';
/** loaded by index.ts, so it boots in the same place */
export const slot = '706-space-life';

/* ================= your own spaceship =================
   Ships are bought and changed at the Orbit Hub. SX.use(kind) swaps the rocket for a ship (or back with null) and sets
   game.shipK, the numbers the older flying code in src/world/solar-system reads. SX.tick(dt) runs once a frame while you
   fly: weapons, rocks, pirates, docking and the HUD. Only the big rocket has no shield, so pirates leave it alone. */
export const KINDS = {
  explorer: { name: 'Vaanam', what: 'Explorer', price: 500000, v: 1.1, acc: 1.5, warp: 1.5, turn: 1.15, assist: 2.2, cam: 0.95, shield: 100, hold: 12, gun: 9, pay: 1.15, note: 'A good all-rounder with a huge front window. Longest warp jumps.' },
  miner: { name: 'Erumbu', what: 'Mining ship', price: 700000, v: 0.98, acc: 1.25, warp: 1.1, turn: 1, assist: 2.2, cam: 1, shield: 120, hold: 24, gun: 0, pay: 1.1, beam: true, note: 'Its laser beam melts asteroids fast, and the grabbers pull ore in from far away.' },
  fighter: { name: 'Kazhugu', what: 'Fast fighter', price: 800000, v: 1.35, acc: 2, warp: 1.25, turn: 1.45, assist: 3.2, cam: 0.72, shield: 75, hold: 4, gun: 15, pay: 1, note: 'Tiny and super quick. Best for races and for chasing pirates away.' },
  hauler: { name: 'Yaanai', what: 'Cargo hauler', price: 1000000, v: 0.86, acc: 0.95, warp: 1.15, turn: 0.72, assist: 1.8, cam: 1.5, shield: 170, hold: 40, gun: 10, pay: 2, note: 'Slow, strong and enormous. Cargo missions pay double.' },
};
export const COLS = [0xd8342a, 0x1f9ad0, 0xe8a020, 0x2fae6a, 0x8a4ad0, 0xe04a90, 0x30343c, 0xf0f2f4];
export const UPS = [['e', 'Engine', 'faster and quicker to speed up'], ['s', 'Shield', 'takes more hits'], ['c', 'Cargo', 'bigger hold, better cargo pay']];
export const upPrice = l => [100000, 250000, 500000][l];
export const ORES = [['ice', 'Ice', 3000, 0x9adcff], ['iron', 'Iron', 5000, 0xff9a5a], ['gold', 'Gold', 15000, 0xffc83a], ['gem', 'Space gems', 30000, 0xff6ae0]];

export function initShips(){
  const { banner, blip, setPrompt, addCash, persist, sfxOsc, sfxNoise, toBus, keyName, keyLabel, glowTex, HDR, GFX_HIGH, SF, spaceBodies, spaceCam, shipVel, currentSpaceScene, drawGauge, wobble, SPACE_BODIES } = LG;
  const V = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), UZ = new THREE.Vector3(0, 0, 1), PI = Math.PI, O = new THREE.Object3D();
  const spec = k => { const K = KINDS[k], u = sv().up[k] || {}, e = u.e || 0, s = u.s || 0, c = u.c || 0; return { ...K, v: K.v * (1 + e * 0.08), acc: K.acc * (1 + e * 0.2), warp: K.warp * (1 + e * 0.12), shield: Math.round(K.shield * (1 + s * 0.35)), hold: Math.round(K.hold * (1 + c * 0.5)), pay: K.pay * (1 + c * 0.2) }; };
  SX.spec = spec; SX.held = () => ORES.reduce((n, o) => n + (sv().ore[o[0]] || 0), 0);
  const sound = f => { if (!game.actx || game.muted) return; const g = game.actx.createGain(); g.gain.value = 0.5; toBus(g, 0.1); f(game.actx.currentTime, g); };
  const pew = red => sound((t, g) => { sfxOsc('triangle', red ? 520 : 1250, t, 0.14, 0.12, g, 0.002, red ? 160 : 260); sfxNoise('bandpass', 2600, 2, t, 0.05, 0.05, g, 0.001); });
  const boomS = k => sound((t, g) => { sfxOsc('sine', 90, t, 0.6, 0.55 * k, g, 0.004, 30); sfxNoise('lowpass', 700, 0.8, t, 0.5, 0.4 * k, g, 0.004); });
  const inSpace = () => game.inSpace && !game.inSurface;

  /* ---------- swap the ship you fly ---------- */
  const proxy = new THREE.Object3D(); let holder = null, bubble = null, bubU = null;
  SX.use = kind => {
    const sh = game.ship; if (!sh) return; if (!SX.rk){ SX.rk = sh.children[0]; SX.rkFlame = sh.userData.flame; }
    if (holder){ sh.remove(holder); holder = null; } SX.ship = null; game.shipK = { v: 1, acc: 1, warp: 1, turn: 1, assist: 0, cam: 1, race: !!SX.race };
    SX.rk.visible = !kind; sh.userData.flame = kind ? proxy : SX.rkFlame; document.body.classList.toggle('sxShip', !!kind); if (!kind) return;
    const S = spec(kind), m = SX.kit.makeShip(kind, sv().col[kind] ?? COLS[Object.keys(KINDS).indexOf(kind)]); holder = new THREE.Group(); const flip = new THREE.Group(); flip.rotation.y = PI; flip.add(m); holder.add(flip); sh.add(holder);
    Object.assign(game.shipK, { v: S.v, acc: S.acc, warp: S.warp, turn: S.turn, assist: S.assist, cam: S.cam }); SX.ship = { kind, S, m, sh: S.shield, hitT: 9, fireT: 0, hold: holder }; sv().cur = kind;
    if (!bubble){ bubU = { uK: { value: 0 }, uH: { value: HDR } }; bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: bubU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vF; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uK, uH; varying float vF; varying vec3 vP; void main(){ vec3 q = abs(fract(vP * 7.0) - 0.5); float h = smoothstep(0.4, 0.5, max(q.x, max(q.y, q.z))); gl_FragColor = vec4(vec3(0.3, 0.75, 1.0) * (pow(vF, 2.5) + h * 0.12) * uK * uH, 1.0); }' })); bubble.visible = false; }
    bubble.scale.set(S.cam * 4 + m.userData.wid * 0.62, S.cam * 3 + m.userData.wid * 0.45, m.userData.len * 0.62); holder.add(bubble);
  };
  SX.entered = () => { keysBar(); SX.use(null); clearFight(); SX.jobReset && SX.jobReset(); hudShow(false); };
  // the key bar at the bottom left talks about flying while you are in space
  function keysBar(walk){ const bar = $('blKeys'); if (!bar) return; let el = $('sxKeys'); if (!el){ el = document.createElement('div'); el.id = 'sxKeys'; el.className = bar.className; bar.after(el); } el.textContent = ''; (walk ? [[keyName('gas'), 'go'], [keyName('brake'), 'back'], [keyName('left') + ' ' + keyName('right'), 'turn'], [keyName('hand'), walk === 'float' ? 'up' : 'jump'], [keyName('nos'), walk === 'float' ? 'down' : 'run'], [keyName('use'), 'use'], [keyName('cam'), 'camera'], ['Esc', 'menu']] : [[keyName('gas'), 'push'], [keyName('brake'), 'stop'], [keyName('left') + ' ' + keyName('right') + ' ↑ ↓', 'turn'], [keyName('hand'), 'fire'], [keyName('nos'), 'warp'], [keyName('use'), 'dock'], ['G', 'pick a target'], ['H', 'hyperjump'], [keyName('cam'), 'camera'], ['Esc', 'menu']]).forEach(([k, t], i) => { const s = document.createElement('span'), b = document.createElement('kbd'); s.className = 'agK'; b.textContent = k; s.append(b, ' ' + t); el.append(...(i ? [' · '] : []), s); }); }
  SX.left = () => {  clearFight(); SX.use(null); hudShow(false); };
  const clearFight = () => { for (const P of SX.pirates) P.g.visible = false; SX.pirates.length = 0; for (const b of bolts) b.life = 0; };

  /* ---------- bolts of light, sparks and ore ---------- */
  const bolts = Array.from({ length: 70 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, foe: false, d: 0 })); let boltM = null, beam = null, oreM = null, sparks = [], si = 0, bi = 0;
  const ore = Array.from({ length: 90 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), k: 0, a: 0, t: 0 }));
  function build(){
    if (boltM) return; const sc = game.spaceScene, add = o => { o.frustumCulled = false; sc.add(o); return o; };
    boltM = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 26, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), bolts.length)); boltM.count = 0; boltM.setColorAt(0, new THREE.Color(1, 1, 1));
    beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 10, 1, true).rotateX(PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1, 0.7).multiplyScalar(HDR), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }))); beam.visible = false;
    oreM = add(new THREE.InstancedMesh(new THREE.DodecahedronGeometry(3.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.3, envMap: game.envMap, emissive: 0x555555 }), ore.length)); oreM.count = 0; oreM.setColorAt(0, new THREE.Color(1, 1, 1));
    for (let i = 0; i < 70; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; sc.add(s); sparks.push({ s, v: new THREE.Vector3(), life: 0, max: 1, size: 1 }); }
    field(sc);
  }
  SX.build = build;
  function burst(p, col, n, size, sp){ for (let i = 0; i < n; i++){ const q = sparks[si = (si + 1) % sparks.length]; q.s.position.copy(p); q.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(i ? sp * (0.3 + Math.random()) : 0); q.life = q.max = (i ? 0.5 : 0.35) + Math.random() * 0.5; q.size = size * (i ? 0.25 + Math.random() * 0.4 : 1.6); q.s.material.color.set(col).multiplyScalar(HDR * (i ? 0.7 : 1)); q.s.visible = true; } }
  SX.burst = burst;
  function shoot(p, dir, base, foe, d){ const b = bolts[bi = (bi + 1) % bolts.length]; b.p.copy(p); b.v.copy(dir).multiplyScalar(foe ? 1500 : 2600).add(base); b.life = foe ? 1.6 : 1.3; b.foe = foe; b.d = d; }

  /* ---------- Kolar Field: asteroids you can mine ---------- */
  const FIELD = new THREE.Vector3(Math.cos(1.15) * 12250, 0, Math.sin(1.15) * 12250); let rockIM = [];
  SX.field = FIELD;
  function field(sc){
    const vn = (x, y, z) => { let s = 0, a = 0.5; for (let o = 0; o < 4; o++){ s += a * Math.sin(x * 1.7 + o * 1.3 + Math.sin(y * 1.9 + o)) * Math.sin(y * 1.6 - o + Math.sin(z * 1.5)) * Math.sin(z * 1.8 + o * 2.1 + Math.sin(x * 1.3)); x *= 2.1; y *= 2.1; z *= 2.1; a *= 0.5; } return s; };
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.05 });
    mat.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vRP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP = position + vec3(instanceMatrix[3].x * 0.01, 0.0, 0.0);');
      s.fragmentShader = `varying vec3 vRP; float rh(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float rn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(rh(i), rh(i + vec3(1,0,0)), f.x), mix(rh(i + vec3(0,1,0)), rh(i + vec3(1,1,0)), f.x), f.y), mix(mix(rh(i + vec3(0,0,1)), rh(i + vec3(1,0,1)), f.x), mix(rh(i + vec3(0,1,1)), rh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat r1 = rn(vRP * 5.0) * 0.6 + rn(vRP * 19.0) * 0.4, vein = (1.0 - smoothstep(0.0, 0.05, abs(rn(vRP * 3.2 + 7.0) - 0.5))) * smoothstep(0.42, 0.62, rn(vRP * 2.1 + 3.0)); diffuseColor.rgb = mix(vec3(0.17, 0.14, 0.12), vec3(0.42, 0.37, 0.33), r1);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vein * (0.5 + r1);'); };
    const geos = [0, 1, 2].map(k => { const g = new THREE.IcosahedronGeometry(1, GFX_HIGH ? 14 : 7), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++){ V.fromBufferAttribute(p, i).normalize(); const id = V.toArray().map(v => Math.round(v * 1e4)).join(); let r = m.get(id); if (r === undefined){ r = 1 + vn(V.x * 1.1 + k * 5, V.y * 1.1, V.z * 1.1) * 0.55 + vn(V.x * 4 + k, V.y * 4, V.z * 4) * 0.14; for (let c = 0; c < 9; c++){ W.set(hash(c, k, 1) - 0.5, hash(c, k, 2) - 0.5, hash(c, k, 3) - 0.5).normalize(); const d = V.distanceTo(W) / (0.18 + hash(c, k, 4) * 0.3); if (d < 1) r -= 0.11 * (1 - d * d); else if (d < 1.3) r += 0.035 * (1 - (d - 1) / 0.3); } m.set(id, r); } p.setXYZ(i, V.x * r, V.y * r * (0.8 + k * 0.08), V.z * r); }
      g.deleteAttribute('uv'); g.deleteAttribute('normal'); const pos = p.array, nor = new Float32Array(pos.length), acc = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), id = i => Math.round(pos[i * 3] * 5e3) + ',' + Math.round(pos[i * 3 + 1] * 5e3) + ',' + Math.round(pos[i * 3 + 2] * 5e3); for (let i = 0; i < p.count; i += 3){ A.fromArray(pos, i * 3); B.fromArray(pos, i * 3 + 3); C.fromArray(pos, i * 3 + 6); const n = B.sub(A).cross(C.sub(A)); for (let j = 0; j < 3; j++){ const q = id(i + j), s = acc.get(q); if (s) s.add(n); else acc.set(q, n.clone()); } } for (let i = 0; i < p.count; i++){ const n = acc.get(id(i)).clone().normalize(); nor.set([n.x, n.y, n.z], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; });
    const N = 48; for (let i = 0; i < N; i++){ const a = hash(i, 1) * 6.283, d = Math.sqrt(hash(i, 2)) * 1500, r = 24 + Math.pow(hash(i, 3), 2) * 82, w = hash(i, 4), o = w < 0.32 ? 0 : w < 0.66 ? 1 : w < 0.88 ? 2 : 3; SX.rocks.push({ i, g: i % 3, p: new THREE.Vector3(FIELD.x + Math.cos(a) * d, (hash(i, 5) - 0.5) * 700, FIELD.z + Math.sin(a) * d), r, hp: r * 1.3, max: r * 1.3, o, ax: new THREE.Vector3(hash(i, 6) - 0.5, hash(i, 7) - 0.5, hash(i, 8) - 0.5).normalize(), sp: (hash(i, 9) - 0.5) * 0.25, an: i, gone: 0 }); }
    rockIM = geos.map(g => { const im = new THREE.InstancedMesh(g, mat, N / 3); im.frustumCulled = false; sc.add(im); return im; }); for (const R of SX.rocks) rockIM[R.g].setColorAt((R.i / 3) | 0, new THREE.Color(ORES[R.o][3]).multiplyScalar(HDR * 0.6));
    const lab = LG.spaceLabel('KOLAR FIELD', '#ffd166'); lab.position.set(FIELD.x, 620, FIELD.z); sc.add(lab); spaceBodies.push({ name: 'KOLAR FIELD', r: 0, pos: FIELD, noCrash: true, label: lab, fact: 'A crowded patch of asteroids full of ice, iron, gold and gems. Shoot the rocks with your own ship and scoop up the ore!' });
  }
  function hitRock(R, d, at){ R.hp -= d; if (R.hp > 0) return; R.gone = 90; burst(R.p, 0xffb070, 14, R.r * 2.2, R.r * 2.4); boomS(0.7); game.shake = Math.max(game.shake, 0.25); let n = Math.ceil(R.r / 13); for (const q of ore){ if (q.on) continue; if (n-- <= 0) break; q.on = true; q.t = 60; q.k = R.o; q.a = Math.random() * 6; q.p.copy(R.p).add(V.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(R.r)); q.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(40); } }

  /* ---------- shields ---------- */
  function hurt(d){ const S = SX.ship; if (!S) return; S.sh -= d; S.hitT = 0; game.shake = Math.max(game.shake, 0.25 + d * 0.012); if (S.sh > 0) return;
    const o = sv().ore; for (const k in o) o[k] = Math.floor(o[k] / 2); burst(game.ship.position, 0xff8a4a, 12, 60, 120); boomS(1); clearFight(); SX.cool = 160; if (SX.race) SX.raceEnd && SX.raceEnd(false); LG.spaceRespawn('SHIELDS DOWN!', 'Your ship jumped back to Earth by itself. It is safe' + (SX.held() ? ', but half the ore fell out' : '')); S.sh = S.S.shield * 0.6; persist(); }
  SX.hurt = hurt;

  /* ---------- pirates ---------- */
  const pool = [];
  SX.spawnPirates = (n, why) => { const sc = game.spaceScene; F.set(0, 0, -1).applyQuaternion(game.ship.quaternion);
    for (let i = 0; i < n; i++){ let P = pool.find(q => !SX.pirates.includes(q)); if (!P){ const g = new THREE.Group(), m = SX.kit.makeShip('pirate', 0xffffff); g.add(m); sc.add(g); pool.push(P = { g, m, p: g.position, v: new THREE.Vector3(), off: new THREE.Vector3() }); }
      P.p.copy(game.ship.position).addScaledVector(F, 1900 + i * 160).add(V.set((i - (n - 1) / 2) * 260, 120 + i * 60, i * 90)); P.v.set(0, 0, 0); P.hp = 34; P.t = i * 0.8; P.fire = 2 + i * 0.7; P.mode = 'in'; P.g.visible = true; P.g.lookAt(game.ship.position); SX.pirates.push(P); }
    banner('SPACE PIRATES!', why || (keyLabel && !LG.isTouch ? 'Shoot with Space, or hold Shift to warp away' : 'Press FIRE, or hold WARP to get away'), 'var(--pink)'); game.bannerT = 4; blip(160, .4, 'sawtooth'); };
  function piratesStep(dt){
    for (let i = SX.pirates.length - 1; i >= 0; i--){ const P = SX.pirates[i], d = P.p.distanceTo(game.ship.position); P.t -= dt; P.fire -= dt;
      if (d > 8000){ P.g.visible = false; SX.pirates.splice(i, 1); if (!SX.pirates.length){ banner('YOU GOT AWAY', 'The pirates gave up', 'var(--cyan)'); SX.cool = 150; } continue; }
      if (P.mode === 'in' && d < 230){ P.mode = 'out'; P.t = 2.2; P.off.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1100); } else if (P.mode === 'out' && P.t <= 0) P.mode = 'in';
      if (P.mode === 'in') V.copy(game.ship.position).addScaledVector(shipVel, Math.min(1, d / 1500)); else V.copy(game.ship.position).add(P.off);
      for (const o of SX.pirates) if (o !== P && o.p.distanceTo(P.p) < 90) V.addScaledVector(W.subVectors(P.p, o.p), 4);
      O.position.copy(P.p); O.lookAt(V); P.g.quaternion.slerp(O.quaternion, Math.min(1, dt * 1.7)); F.copy(UZ).applyQuaternion(P.g.quaternion); W.copy(F).multiplyScalar(d > 1400 ? 900 : 470); P.v.lerp(W, Math.min(1, dt * 1.6)); P.p.addScaledVector(P.v, dt); SX.kit.setJets(P.m, d > 1400 ? 1.4 : 0.8);
      W.subVectors(game.ship.position, P.p).normalize(); if (P.mode === 'in' && P.fire <= 0 && d < 1300 && F.dot(W) > 0.97 && SX.ship){ P.fire = P.n > 0 ? 0.16 : 1.7 + Math.random(); P.n = P.n > 0 ? P.n - 1 : 3; W.copy(game.ship.position).addScaledVector(shipVel, d / 1500 * 0.8).sub(P.p).normalize().add(V.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.05)).normalize(); shoot(V.copy(P.p).addScaledVector(F, 12), W, S3.set(0, 0, 0), true, 7); if (d < 900) pew(true); } }
  }
  function killPirate(P){ P.g.visible = false; SX.pirates.splice(SX.pirates.indexOf(P), 1); burst(P.p, 0xff9a4a, 16, 70, 150); boomS(1); game.shake = Math.max(game.shake, 0.4); addCash(40000); sv().beat = (sv().beat || 0) + 1; SX.onPirate && SX.onPirate(); persist(); banner(SX.pirates.length ? 'PIRATE BEATEN!' : 'ALL CLEAR!', `+${fmtR(40000)} · its crew escaped in a pod and is flying home, very embarrassed`, 'var(--gold)'); if (!SX.pirates.length) SX.cool = 170 + Math.random() * 90; }

  /* ---------- shooting ---------- */
  function aim(p, range, cone){ let best = null, bk = cone; F.set(0, 0, -1).applyQuaternion(game.ship.quaternion); const list = SX.pirates.concat(SX.rocks.filter(r => !r.gone)); for (const T of list){ V.subVectors(T.p, p); const d = V.length(); if (d > range) continue; const c = V.dot(F) / d + (T.g && T.hp && T.m ? 0.02 : 0) + Math.min(0.2, (T.r || 20) / d * 0.5) * (T.r ? 1 : 0); if (c > bk){ bk = c; best = T; } } return best; }
  function guns(dt){
    const S = SX.ship; beam.visible = false; if (!S) return; S.fireT -= dt; const on = keys.hand && game.hyperT <= 0 && !SX.busy; if (!on) return; const m = S.m, G = m.userData.guns; m.updateWorldMatrix(true, false);
    if (S.S.beam){ const at = V.set(...G[0]).applyMatrix4(m.matrixWorld).clone(), T = aim(at, 1000, 0.86); F.set(0, 0, -1).applyQuaternion(game.ship.quaternion); const end = T ? T.p.clone() : at.clone().addScaledVector(F, 700); let L1 = at.distanceTo(end) - (T && T.r ? T.r * 0.75 : 0); beam.visible = true; beam.position.copy(at); beam.lookAt(end); const w = 0.8 + Math.random() * 0.5; beam.scale.set(w, w, L1); if (T){ end.copy(at).addScaledVector(W.subVectors(T.p, at).normalize(), L1); if (Math.random() < dt * 26) burst(end, 0x8affc8, 2, 16, 70); if (T.r) hitRock(T, 46 * dt); else { T.hp -= 24 * dt; if (T.hp <= 0) killPirate(T); } } if (S.fireT <= 0){ S.fireT = 0.22; sound((t, g) => sfxOsc('sawtooth', 210, t, 0.24, 0.05, g, 0.02, 190)); } return; }
    if (S.fireT > 0) return; S.fireT = S.kind === 'fighter' ? 0.13 : 0.2; S.gi = ((S.gi || 0) + 1) % G.length; const at = V.set(...G[S.gi]).applyMatrix4(m.matrixWorld).clone(), T = aim(at, 2600, 0.955); F.set(0, 0, -1).applyQuaternion(game.ship.quaternion);
    if (T){ const t = T.p.distanceTo(at) / 2600; W.copy(T.p); if (T.v) W.addScaledVector(T.v, t); W.addScaledVector(shipVel, -t).sub(at).normalize(); } else W.copy(F); shoot(at, W, shipVel, false, S.S.gun); pew();
  }
  const seg = (a, b, c) => { S3.subVectors(b, a); const l = S3.lengthSq(), t = l ? clamp(V.subVectors(c, a).dot(S3) / l, 0, 1) : 0; return V.copy(a).addScaledVector(S3, t).distanceTo(c); }, old = new THREE.Vector3(), col = new THREE.Color();
  function boltsStep(dt){ let n = 0; const P = game.ship.position;
    for (const b of bolts){ if (b.life <= 0) continue; b.life -= dt; old.copy(b.p); b.p.addScaledVector(b.v, dt);
      if (b.foe){ if (SX.ship && seg(old, b.p, P) < SX.ship.m.userData.wid * 0.55 + 5){ b.life = 0; burst(b.p, 0x6ac8ff, 4, 14, 60); hurt(b.d); } }
      else { let hit = false; for (const E of SX.pirates.slice()) if (seg(old, b.p, E.p) < 20){ hit = true; burst(b.p, 0xffc070, 3, 12, 60); E.hp -= b.d; if (E.hp <= 0) killPirate(E); break; } if (!hit) for (const R of SX.rocks) if (!R.gone && seg(old, b.p, R.p) < R.r){ hit = true; W.copy(b.v).normalize(); burst(V.copy(R.p).addScaledVector(W, -R.r), 0xffc890, 3, 16, 60); hitRock(R, b.d); break; } if (hit) b.life = 0; }
      if (b.life > 0){ Q.setFromUnitVectors(UZ, W.copy(b.v).normalize()); boltM.setMatrixAt(n, M4.compose(b.p, Q, S3.set(1, 1, 1))); boltM.setColorAt(n++, col.set(b.foe ? 0xff4a2a : 0x5ae0ff).multiplyScalar(HDR)); } }
    boltM.count = n; boltM.instanceMatrix.needsUpdate = true; if (boltM.instanceColor) boltM.instanceColor.needsUpdate = true; }
  function rocksStep(dt){ const P = game.ship.position, near = P.distanceTo(FIELD) < 30000; for (const im of rockIM) im.visible = near; if (near){
      for (const R of SX.rocks){ if (R.gone){ R.gone -= dt; if (R.gone <= 0 && P.distanceTo(R.p) > 900){ R.gone = 0; R.hp = R.max; } else R.gone = Math.max(0.01, R.gone); } R.an += R.sp * dt; rockIM[R.g].setMatrixAt((R.i / 3) | 0, M4.compose(R.p, Q.setFromAxisAngle(R.ax, R.an), S3.setScalar(R.gone ? 0.0001 : R.r)));
        if (!R.gone && P.distanceTo(R.p) < R.r + 9){ W.subVectors(P, R.p).normalize(); const vn = shipVel.dot(W); P.copy(R.p).addScaledVector(W, R.r + 10); if (vn < 0) shipVel.addScaledVector(W, -1.5 * vn); if (vn < -120){ hurt(Math.min(35, -vn * 0.04)); game.shake = 0.6; boomS(0.6); } } }
      for (const im of rockIM) im.instanceMatrix.needsUpdate = true; }
    let n = 0; const S = SX.ship, room = S ? S.S.hold - SX.held() : 0, reach = S && S.S.beam ? 1100 : 520; for (const q of ore){ if (!q.on) continue; q.t -= dt; q.a += dt; const d = q.p.distanceTo(P); if (room > 0 && d < reach){ W.subVectors(P, q.p).normalize().multiplyScalar(shipVel.length() + 420); q.v.lerp(W, Math.min(1, dt * 4)); } else q.v.multiplyScalar(Math.exp(-dt)); q.p.addScaledVector(q.v, dt);
      if (room > 0 && d < 30){ q.on = false; const o = ORES[q.k]; sv().ore[o[0]] = (sv().ore[o[0]] || 0) + 1; blip(900 + q.k * 160, .08, 'triangle'); SX.onOre && SX.onOre(o[0]); SX.oreT = 1.4; SX.oreName = o[1]; if (SX.held() >= S.S.hold) banner('CARGO HOLD FULL', 'Sell your ore at the Orbit Hub market', 'var(--gold)'); } else if (q.t <= 0) q.on = false; else { oreM.setMatrixAt(n, M4.compose(q.p, Q.setFromAxisAngle(S3.set(0.6, 0.8, 0), q.a * 2), S3.set(1, 1, 1))); oreM.setColorAt(n++, col.set(ORES[q.k][3])); } }
    oreM.count = n; oreM.instanceMatrix.needsUpdate = true; if (oreM.instanceColor) oreM.instanceColor.needsUpdate = true; if (SX.oreT > 0){ SX.oreT -= dt; if (SX.oreT <= 0) persist(); } }

  /* ---------- the cockpit: a window frame, a dashboard with two screens, and glowing switches ---------- */
  let rig = null, scr = null;
  SX.cockpit = off => { if (off || !SX.ship){ if (rig) rig.visible = false; return null; } if (!rig){ rig = new THREE.Group(); const dark = new THREE.MeshLambertMaterial({ color: 0x2a2e36, emissive: 0x0e1014 }), lite = new THREE.MeshLambertMaterial({ color: 0x565c68, emissive: 0x14161a }), gl = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR * 0.6) }), add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); rig.add(q); return q; };
      const bar = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = add(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), dark, 0, 0, 0); q.position.copy(A).add(B).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
      add(new THREE.BoxGeometry(2.6, 0.5, 0.6), dark, 0, -0.78, -1.0, -0.35); add(new THREE.BoxGeometry(2.7, 0.05, 0.5), lite, 0, -0.5, -1.08, -0.1); for (const s of [-1, 1]){ add(new THREE.BoxGeometry(0.4, 0.5, 1.6), dark, s * 1.15, -0.75, -0.4); bar([s * 0.72, -0.5, -1.35], [s * 0.42, 0.78, -1.15], 0.028); bar([s * 1.5, -0.5, -0.9], [s * 1.0, 0.85, -0.5], 0.035); add(new THREE.BoxGeometry(0.02, 0.02, 0.9), gl, s * 0.97, -0.49, -0.6); for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.05, 0.02, 0.035), i % 3 ? lite : gl, s * (0.1 + 0.075 * i), -0.545, -0.8, -0.35); }
      bar([-0.42, 0.78, -1.15], [0.42, 0.78, -1.15], 0.028); bar([-1.0, 0.85, -0.5], [1.0, 0.85, -0.5], 0.035); bar([-0.42, 0.78, -1.15], [-1.0, 0.85, -0.5], 0.03); bar([0.42, 0.78, -1.15], [1.0, 0.85, -0.5], 0.03); scr = [-1, 1].map(s => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 190; const tex = new THREE.CanvasTexture(cv); add(new THREE.PlaneGeometry(0.36, 0.26), new THREE.MeshBasicMaterial({ map: tex }), s * 0.46, -0.34, -1.02, -0.16, s * -0.22, 0); add(new THREE.BoxGeometry(0.4, 0.3, 0.03), dark, s * 0.463, -0.343, -1.045, -0.16, s * -0.22, 0); return { cv, ctx: cv.getContext('2d'), tex, t: 0 }; });
      rig.traverse(o => { o.frustumCulled = false; }); } const sc = currentSpaceScene(); if (rig.parent !== sc) sc.add(rig); return rig; };
  let scrT = 0; SX.cockpitTick = (dt, G, d) => { scrT -= dt; if (scrT > 0) return; scrT = 0.12; const S = SX.ship, v = shipVel.length(); drawGauge(scr[0], S.S.name.toUpperCase(), [['SPEED', Math.round(v) + '', v / (700 * S.S.v)], ['SHIELD', Math.round(S.sh / S.S.shield * 100) + '%', S.sh / S.S.shield], ['HOLD', SX.held() + '/' + S.S.hold, SX.held() / S.S.hold]], '#5ef2ff'); drawGauge(scr[1], 'NAVIGATION', [['NEAR', G ? G.B.name : 'DEEP SPACE'], ['HEIGHT', G ? Math.round(d).toLocaleString('en-IN') : '-'], ['PIRATES', String(SX.pirates.length), SX.pirates.length / 3]], '#ffb040'); };

  /* ---------- the HUD ---------- */
  const box = document.createElement('div'); box.innerHTML = '<div id="sxHud" hidden><b id="sxName"></b><span>SHIELD</span><i><u id="sxSh"></u></i><span id="sxHoldT">ORE</span><i><u id="sxHo"></u></i><p id="sxJob"></p></div><div id="sxCross" hidden></div><div class="sxFoe" hidden></div><div class="sxFoe" hidden></div><div class="sxFoe" hidden></div>'; document.body.append(...box.childNodes);
  const foes = [...document.querySelectorAll('.sxFoe')], hudShow = on => { $('sxHud').hidden = !on; if (!on){ $('sxCross').hidden = true; foes.forEach(f => { f.hidden = true; }); } }; SX.hudShow = hudShow;
  const spot = (el, p, edge) => { V.copy(p).project(spaceCam); let x = V.x, y = V.y; if (V.z > 1){ x = -x; y = -y; } const out = V.z > 1 || Math.abs(x) > 0.94 || Math.abs(y) > 0.88; if (out){ if (!edge){ el.hidden = true; return; } const k = 0.9 / Math.max(Math.abs(x) / 0.94, Math.abs(y) / 0.88, 1e-3); x *= k; y *= k; } el.hidden = false; el.style.left = (x + 1) * 50 + '%'; el.style.top = (1 - y) * 50 + '%'; };
  function hud(dt){
    const S = SX.ship, show = S || SX.job || SX.race || LG.SF.cargo; if (!show){ hudShow(false); return; } $('sxHud').hidden = false; F.set(0, 0, -1).applyQuaternion(game.ship.quaternion); if (S && !SX.race) spot($('sxCross'), W.copy(game.ship.position).addScaledVector(F, 1400)); else $('sxCross').hidden = true; foes.forEach((f, i) => { const P = SX.pirates[i]; if (P) spot(f, P.p, true); else f.hidden = true; });
    if ((SX.hudT -= dt) > 0) return; SX.hudT = 0.12; $('sxHud').classList.toggle('rk', !S); $('sxName').textContent = S ? S.S.name.toUpperCase() : 'ROCKET'; if (S){ $('sxSh').style.width = clamp(S.sh / S.S.shield, 0, 1) * 100 + '%'; $('sxSh').classList.toggle('low', S.sh < S.S.shield * 0.35); const h = SX.held(); $('sxHoldT').textContent = `ORE ${h} / ${S.S.hold}`; $('sxHo').style.width = clamp(h / S.S.hold, 0, 1) * 100 + '%'; } $('sxJob').textContent = SX.jobText ? SX.jobText() : '';
  }

  /* ---------- once a frame while flying ---------- */
  SX.cool = 110; let bank = 0, walkMode = '';
  onHook('frame', () => { const w = game.inSurface && game.surf && game.surf.walk || ''; if (w !== walkMode){ walkMode = w; document.body.classList.toggle('sxWalk', !!w); keysBar(w); } });
  SX.tick = dt => {
    if (!inSpace()) return; build(); const S = SX.ship, solar = game.spaceRegion === 'solar', P = game.ship.position; SX.kit.jetTick(game.time);
    if (S){ const f = proxy, on = f.visible; SX.kit.setJets(S.m, on ? (game.warpOn ? 2 : 1) : 0.08); const yaw = (keys.left ? 1 : 0) - (keys.right ? 1 : 0); bank += (yaw * 0.6 - bank) * Math.min(1, dt * 4); S.hold.rotation.z = bank; S.hitT += dt; if (S.hitT > 5) S.sh = Math.min(S.S.shield, S.sh + S.S.shield * 0.09 * dt); bubU.uK.value = Math.max(0, 1 - S.hitT * 1.8); bubble.visible = S.hitT < 0.6 && game.camMode !== 3; }
    if (solar && game.hyperT <= 0){ guns(dt); piratesStep(dt); boltsStep(dt); rocksStep(dt);
      // now and then a few pirates turn up, never near the Hub or Earth, never in a race
      if (S && !SX.pirates.length && !SX.race && P.distanceTo(SF.station.pos) > 3000 && !game.warpOn && !game.eater){ SX.cool -= dt; if (SX.cool <= 0){ SX.cool = 200; SX.spawnPirates(Math.random() < 0.5 ? 1 : 2); } } }
    else if (!solar && SX.pirates.length) clearFight();
    for (const q of sparks){ if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0){ q.s.visible = false; continue; } const k = q.life / q.max; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(q.size * (1.3 - k * 0.5)); q.s.material.opacity = k; }
    SX.near = null; if (solar && game.hyperT <= 0 && !SX.race){ const d = P.distanceTo(SF.station.pos); if (d < 520){ SX.near = { go: () => SX.dock(), text: 'Dock at the Orbit Hub' }; } else for (const n of SX.secrets) if (n.near && P.distanceTo(n.pos) < n.reach){ SX.near = n.near; break; } }
    if (SX.near) setPrompt(`${keyName('use')} · ${SX.near.text}`); for (const t of SX.ticks) t(dt); if (inSpace()) hud(dt);
  };
  wrap('useAction', n => function(){ if (inSpace() && game.state === 'play'){ if (SX.near && game.hyperT <= 0) SX.near.go(); return; } return n.apply(this, arguments); });
}
