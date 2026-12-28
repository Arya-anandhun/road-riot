// @ts-nocheck — same style as ./index.ts
import { L as LG, clamp, game } from '@core';

/* ================= everyone gets off, safely and in a funny way =================
   On the ground: a yellow slide pops out of the front door, eight people whizz down one after another, bounce, wave and jog
   away, the captain last (he salutes). In the air: ten bright parachutes open behind the tail and drift down.
   It is all made the first time it is needed, kept, and hidden in between. */
export function offBoard(){
  const { scene, camera, paintGeo, mergeColored, makePerson, animPerson, humPose, slSay, SHIRTS } = LG, PI = Math.PI, R = () => Math.random();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), put = (g, hex, x = 0, y = 0, z = 0) => { const q = g.index ? g.toNonIndexed() : g; q.translate(x, y, z); return paintGeo(q, hex); };
  const N = 8, STEP = 0.3, FIRST = 0.4, SLIDE = 0.62, HOP = 0.5, DOOR = 9.84, SIDE = 1.55, SILL = 2.78, LEN = 4.9;   // LEN: how far out the slide reaches
  const SAY = ['Wheee!', 'Best slide ever!', 'Again! Again!', 'My hat!', 'Woohoo!', 'I left my idli inside!'], CAP = ['Mind my plane, da!', 'Bring it back shiny!', 'She likes gentle turns!'], any = L => L[Math.floor(R() * L.length)];
  let slide = null, folk = [], chutes = null;
  // the height of the slide, u: 0 at the door, 1 at the end
  const drop = u => SILL * (1 - u) ** 1.25 + 0.12 * u;
  function makeSlide(){
    const p = [], pts = s => Array.from({ length: 9 }, (_, i) => V(s, drop(i / 8) + 0.16, i / 8 * LEN)), Y = 0xffcf1a, O = 0xff8a1a;
    for (const s of [-0.62, 0.62]) p.push(put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts(s)), 16, 0.2, 8), Y), put(new THREE.SphereGeometry(0.2, 8, 6), O, s, drop(1) + 0.16, LEN), put(new THREE.SphereGeometry(0.2, 8, 6), O, s, SILL + 0.16, 0));
    const bed = new THREE.PlaneGeometry(1.2, 1, 1, 16), q = bed.attributes.position; for (let i = 0; i < q.count; i++){ const u = 0.5 - q.getY(i); q.setXYZ(i, q.getX(i), drop(u) + 0.08, u * LEN); } p.push(put(bed, 0xffe27a));
    for (const u of [0.25, 0.5, 0.75, 1]) p.push(put(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8).rotateZ(PI / 2), O, 0, drop(u) - 0.02, u * LEN));
    p.push(put(new THREE.BoxGeometry(1.06, 1.75, 0.06), 0x14161b, 0, SILL + 0.95, -0.02));   // the open door
    slide = new THREE.Mesh(mergeColored(p), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); slide.castShadow = true; slide.visible = false; scene.add(slide);
  }
  function person(i){
    const cap = i === N - 1, m = cap ? makePerson(0, { skin: 3, hair: 0x1a1018, style: 'short', hat: 'cap', hatCol: 0x1a2440, glasses: 'none', shirt: 0xf6f8fa, pants: 0x1a2440, shoes: 0x1a1a22 }) : makePerson(SHIRTS[(i * 3 + 1) % SHIRTS.length]);
    m.traverse(o => { o.castShadow = false; }); m.visible = false; return folk[i] = { m, x: 0, y: 0, z: 0, ph: R() * 6, say: false, a: 0 };
  }
  const D = { x: 0, z: 0, a: 0, s: 1, t: 0, on: false };   // the door, which way the slide points, how long it has been going
  /** pl stands still at x, z, h; s: 1 the left side, -1 the right side */
  function start(pl, s){
    if (!slide) makeSlide(); const f = Math.sin(pl.h), g = Math.cos(pl.h); Object.assign(D, { x: pl.x + f * DOOR + g * s * SIDE, z: pl.z + g * DOOR - f * s * SIDE, a: pl.h + s * PI / 2, s, t: 0, on: true, squeak: false, quiet: 0 });
    slide.position.set(D.x, 0, D.z); slide.rotation.y = D.a; slide.scale.set(0.01, 0.01, 0.01); slide.visible = true; for (const P of folk){ P.m.visible = false; }
  }
  function step(dt){
    if (!D.on) return; D.t += dt; const t = D.t, sx = Math.sin(D.a), cx = Math.cos(D.a);
    const k = clamp(t / 0.35, 0, 1), pop = k < 1 ? k * (1.9 - 0.9 * k) : 1 + Math.sin((t - 0.35) * 16) * 0.05 * Math.exp(-(t - 0.35) * 3); slide.scale.set(0.35 + 0.65 * pop, pop, pop);
    if (!D.squeak && game.actx && !game.muted){ D.squeak = true; const T = game.actx.currentTime + 0.01, o = game.actx.createGain(); LG.toBus(o, 0.1); LG.sfxNoise('bandpass', 1400, 1, T, 0.4, 0.16, o, 0.03); LG.sfxOsc('sine', 420, T + 0.22, 0.2, 0.06, o, 0.02, 900); setTimeout(() => o.disconnect(), 1500); }
    if (folk.length < N) person(folk.length);   // one a frame, so nothing stutters
    for (let i = 0; i < folk.length; i++){
      const P = folk[i], m = P.m, q = t - FIRST - i * STEP, cap = i === N - 1; if (q < 0){ m.visible = false; continue; } if (!m.visible){ m.visible = true; P.a = (i % 2 ? 1 : -1) * (0.25 + (i >> 1) * 0.24); P.g = 0; P.say = i === 0 || i === 3 || cap; if (game.actx && !cap) LG.blip(520 + i * 60, .12, 'sine'); }
      let out, y = 0, side = 0, face = D.a, lean = 0;
      if (q < SLIDE){ const u = (q / SLIDE) ** 1.35; out = u * LEN; y = drop(u) - 0.16; humPose(m, 'sit', game.time); const A = m.userData.arms; if (A) for (const j of [0, 1]){ A[j].rotation.x = 0; A[j].rotation.z = (j ? 1 : -1) * (2.5 + Math.sin(game.time * 14 + i) * 0.25); } lean = -0.35; y -= 0.18; }
      else if (q < SLIDE + HOP){ const u = (q - SLIDE) / HOP; out = LEN + u * 1.7; y = Math.sin(u * PI) * 0.85; animPerson(m, 0, 0.02, true); }
      else { // off they jog, a fan of happy people; the captain stays by the slide and salutes
        const w = q - SLIDE - HOP, d = cap ? 0 : Math.min(12, w * 4.6); P.ph += dt * 11; out = LEN + 1.7 + Math.cos(P.a) * d; side = Math.sin(P.a) * d; face = D.a + P.a;
        if (cap){ face = D.a - 0.3; animPerson(m, 0, 0.02, false); const A = m.userData.arms; if (A){ A[1].rotation.x = -1.2; A[1].rotation.z = 0.75; A[1].userData.knee.rotation.x = -2.1; } } else animPerson(m, P.ph, 1.35, i % 2 === 0 && w < 1.2); }
      P.x = D.x + sx * out + cx * side; P.z = D.z + cx * out - sx * side; P.y = Math.max(0, y); if (P.say){ P.say = false; slSay(P, cap ? any(CAP) : SAY[(D.line = (D.line || 0) + 1 + Math.floor(R() * 3)) % SAY.length], 1.7, '#fff6d8'); } m.position.set(P.x, y, P.z); m.rotation.set(lean, face, 0, 'YXZ'); if (m.userData.blob) m.userData.blob.position.y = 0.04 - y;
    }
  }
  const LAST = FIRST + (N - 1) * STEP + SLIDE + HOP + 0.55;
  function clear(){ if (!D.on) return; D.on = false; slide.visible = false; for (const P of folk){ P.m.visible = false; P.m.rotation.set(0, 0, 0, 'XYZ'); } }

  /* ---------- parachutes: two instanced shapes, the canopies and the people under them ---------- */
  const C = { t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, list: [] }, NC = 10, LIFE = 5.5, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(0, 0, 0), _s = V(1, 1, 1);
  function makeChutes(){
    const cap = new THREE.SphereGeometry(2.3, 20, 6, 0, PI * 2, 0, PI * 0.42).toNonIndexed(), q = cap.attributes.position, col = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i += 3){ const a = Math.atan2(q.getX(i) + q.getX(i + 1) + q.getX(i + 2), q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)), w = Math.floor((a + PI) / PI * 5) % 2 ? 1 : 0.38; col.fill(w, i * 3, i * 3 + 9); }
    cap.setAttribute('color', new THREE.BufferAttribute(col, 3)); cap.scale(1, 0.8, 1); cap.translate(0, 2.9, 0); cap.computeVertexNormals();
    const b = []; for (let i = 0; i < 6; i++){ const a = i / 6 * PI * 2, g = new THREE.CylinderGeometry(0.018, 0.018, 3.1, 3); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(a) * 0.72, 0, -Math.sin(a) * 0.72))); b.push(put(g, 0xf4f4f8, Math.sin(a) * 1.05, 1.95, Math.cos(a) * 1.05)); }
    b.push(put(new THREE.CapsuleGeometry(0.22, 0.5, 3, 8), 0xffffff, 0, 0, 0), put(new THREE.SphereGeometry(0.19, 10, 8), 0xb9785a, 0, 0.66, 0), put(new THREE.SphereGeometry(0.2, 10, 5, 0, PI * 2, 0, PI * 0.5), 0x1a1018, 0, 0.7, 0));
    for (const s of [-1, 1]) b.push(put(new THREE.CapsuleGeometry(0.075, 0.5, 2, 6).rotateZ(-s * 0.55), 0xb9785a, s * 0.38, 0.55, 0), put(new THREE.CapsuleGeometry(0.095, 0.5, 2, 6).rotateX(-0.5), 0x2a3a5a, s * 0.13, -0.6, 0.14));
    chutes = [new THREE.InstancedMesh(cap, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x332a2a }), NC), new THREE.InstancedMesh(mergeColored(b), new THREE.MeshLambertMaterial({ vertexColors: true }), NC)];
    const c = new THREE.Color(), HUE = [0xff4fa3, 0xffc21a, 0x3ad0ff, 0x7dff5a, 0xff7a1a, 0xa06aff, 0xff3a4a, 0x2affc0, 0xfff04a, 0x4a8aff], SH = [0xff8a3a, 0x3a9ad8, 0xf4f0e6, 0xe05a9a, 0x5ac88a];
    for (let i = 0; i < NC; i++){ chutes[0].setColorAt(i, c.setHex(HUE[i])); chutes[1].setColorAt(i, c.setHex(SH[i % 5])); C.list.push({ x: 0, y: 0, z: 0, a: 0, k: 0 }); }
    for (const m of chutes){ m.frustumCulled = false; m.visible = false; m.userData.dynamic = true; scene.add(m); }
  }
  function jump(pl){
    if (!chutes) makeChutes(); const f = Math.sin(pl.h), g = Math.cos(pl.h), v = pl.v; Object.assign(C, { t: 0, x: pl.x - f * 14, y: pl.y + 2, z: pl.z - g * 14, vx: f * v * 0.9, vy: 0, vz: g * v * 0.9 });
    C.list.forEach((q, i) => { const a = i / NC * PI * 2 + R() * 0.5, d = 5 + (i % 3) * 4.5; Object.assign(q, { x: Math.cos(a) * d * 1.25, y: (R() - 0.5) * 11 + 3, z: Math.sin(a) * d, a: R() * 6, k: i * 0.055 }); }); for (const m of chutes) m.visible = true;
  }
  function chuteStep(dt){
    if (C.t >= LIFE) return; C.t += dt; if (C.t >= LIFE){ for (const m of chutes) m.visible = false; return; }
    const br = Math.exp(-2.6 * dt); C.vx *= br; C.vz *= br; C.vy += (-3.6 - C.vy) * Math.min(1, dt * 1.6); C.x += C.vx * dt; C.y += C.vy * dt; C.z += C.vz * dt;
    const end = clamp((LIFE - C.t) / 0.7, 0, 1);
    C.list.forEach((q, i) => { const t = C.t - q.k, o = clamp(t / 1.1, 0, 1), go = o * (2 - o), open = clamp((t - 0.25) / 0.45, 0, 1), s = (t < 0 ? 0 : 1) * end, w = game.time * 2.1 + q.a;
      _p.set(C.x + q.x * go, C.y + q.y * go, C.z + q.z * go); _e.set(Math.sin(w) * 0.16, q.a, Math.sin(w * 1.3) * 0.2); _q.setFromEuler(_e); const b = open + Math.sin(open * PI) * 0.25;
      chutes[0].setMatrixAt(i, _m.compose(_p, _q, _s.set(s * (0.15 + 0.85 * b), s * (1.25 - 0.25 * open), s * (0.15 + 0.85 * b)))); chutes[1].setMatrixAt(i, _m.compose(_p, _q, _s.set(s, s, s))); });
    chutes[0].instanceMatrix.needsUpdate = chutes[1].instanceMatrix.needsUpdate = true;
  }
  function chutesOff(){ if (C.t < LIFE){ C.t = LIFE; for (const m of chutes) m.visible = false; } }
  return { start, step, clear, jump, chuteStep, chutesOff, D, C, LAST };
}
