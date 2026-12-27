// @ts-nocheck — the things you see when the jet shoots: tracers, fire, smoke trails, flying bits. Everything is pooled:
// a fixed number of each, drawn with one draw call per kind, and hidden (no work at all) when nothing is going on
import { L as LG, game } from '@core';

export function fxKit(){
  const { scene, camera, GFX_HIGH, HDR, isTouch, refl } = LG, HI = GFX_HIGH && !isTouch, R = Math.random, J = k => (R() - 0.5) * 2 * k;
  const root = new THREE.Group(); root.name = 'jetFx'; scene.add(root);
  const add = m => { m.frustumCulled = false; m.visible = false; root.add(m); if (refl && refl.hide) refl.hide.push(m); return m; };
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), D3 = new THREE.Vector3();

  /* ---- tracers: long glowing streaks with a thin tail, never thinner than about two pixels so you can follow them far away ---- */
  const TN = 48, tr = []; for (let i = 0; i < TN; i++) tr.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1 });
  const tim = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.08, 1, 6, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5 * HDR, 0.8 * HDR, 0.22 * HDR), transparent: true, opacity: 0.92, depthWrite: false, fog: false }), TN)); let ti = 0;
  function tracer(x, y, z, vx, vy, vz, life){ const b = tr[ti++ % TN]; b.on = true; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.t = 0; b.life = life; }
  // hit(b, x0, y0, z0) says whether this piece of the flight hit something
  function stepTracers(dt, hit){
    let n = 0; const cp = camera.position;
    for (const b of tr){ if (!b.on) continue;
      const x0 = b.x, y0 = b.y, z0 = b.z; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.t > b.life || hit(b, x0, y0, z0)){ b.on = false; continue; }
      const v = Math.hypot(b.vx, b.vy, b.vz), d = Math.hypot(b.x - cp.x, b.y - cp.y, b.z - cp.z), w = Math.max(0.26, d * 0.0036), len = Math.min(75, v * b.t), q = len / 2 / v;
      Q4.setFromUnitVectors(Z, D3.set(b.vx / v, b.vy / v, b.vz / v)); tim.setMatrixAt(n++, M4.compose(P3.set(b.x - b.vx * q, b.y - b.vy * q, b.z - b.vz * q), Q4, S3.set(w, w, len)));
    }
    tim.count = n; tim.visible = n > 0; if (n) tim.instanceMatrix.needsUpdate = true;
  }

  /* ---- fire: soft puffs that start white-hot, cool to orange and red, and end as dark smoke. One shader draws all of it:
     kind 0 = burning puff, 1 = flash of light, 2 = shock ring, 3 = small glowing spark ---- */
  const N = HI ? 300 : 130, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aP = at('iP', 4), aA = at('iA', 4); g.instanceCount = 0;
  const fu = { uHot: { value: HDR }, uLit: { value: 1 }, fogColor: { value: new THREE.Color() }, uFog: { value: new THREE.Vector2(1000, 3000) } };
  const fire = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: fu, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: `attribute vec4 iP, iA; varying vec2 vU; varying vec4 vA; varying float vD;
    void main(){ vU = position.xy; vA = iA; float c = cos(iA.w), s = sin(iA.w); vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.0); vec2 q = position.xy; if (iA.y > 2.5){ q.x *= 0.13; float m = -mv.z * 0.0011 / max(iP.w, 1e-3); q.x *= max(1.0, m / 0.13); } mv.xy += mat2(c, s, -s, c) * q * iP.w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uHot, uLit; uniform vec3 fogColor; uniform vec2 uFog; varying vec2 vU; varying vec4 vA; varying float vD;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float ns(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){ float k = vA.x, kind = vA.y, am = vA.z, d = length(vU); if (d > 1.0) discard; vec4 c;
      if (kind < 0.5){
        vec2 q = vU * 2.1 + vA.w * 7.0; float n = ns(q) * 0.55 + ns(q * 2.3 + k) * 0.3 + ns(q * 5.1) * 0.15;
        float e = smoothstep(1.0, 0.2, d + (n - 0.5) * 1.1), heat = clamp(am * 1.5 - k * 3.1 - d * 0.55 + (n - 0.5) * 1.5, 0.0, 1.0);
        vec3 f = mix(vec3(0.75, 0.07, 0.01), vec3(1.0, 0.42, 0.06), smoothstep(0.0, 0.45, heat)); f = mix(f, vec3(1.0, 0.88, 0.55), smoothstep(0.5, 1.0, heat));
        float a = e * smoothstep(0.0, 0.05, k) * pow(1.0 - k, 1.25) * 0.88; vec3 sm = mix(vec3(0.05), vec3(0.42), n * 0.55 + k * 0.4) * (0.75 + 0.35 * vU.y) * uLit;
        c = vec4(mix(sm, f * uHot, smoothstep(0.0, 0.3, heat)) * a, a);
        float ff = smoothstep(uFog.x, uFog.y, vD) * (1.0 - 0.7 * heat); c.rgb = mix(c.rgb, fogColor * a, ff);
      } else if (kind < 1.5){ float s = max(0.0, 1.0 - abs(vU.x) * 9.0) * (1.0 - abs(vU.y)) + max(0.0, 1.0 - abs(vU.y) * 9.0) * (1.0 - abs(vU.x));
        float l = (exp(-d * d * 7.0) - 0.0009) * 1.1 + s * s * 0.35; c = vec4(vec3(1.0, 0.72, 0.4) * l * uHot * am * (1.0 - k) * (1.0 - k), 0.0); }
      else if (kind < 2.5){ float r = smoothstep(0.72, 0.93, d) * smoothstep(1.0, 0.95, d); c = vec4(vec3(1.0, 0.9, 0.8) * r * am * (1.0 - k) * (1.0 - k), 0.0); }
      else c = vec4(mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.85, 0.5), 1.0 - k) * exp(-d * d * 5.0) * uHot * 1.6 * (1.0 - k * k) * am, 0.0);
      gl_FragColor = c; }` }))); fire.renderOrder = 4;
  const F = []; for (let i = 0; i < N; i++) F.push({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, kind: 0, am: 1, rot: 0, drag: 0, rise: 0 }); let fi = 0;
  function puff(kind, x, y, z, vx, vy, vz, life, s0, s1, am, drag, rise){ const p = F[fi++ % N]; p.t = 0; p.kind = kind; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.s0 = s0; p.s1 = s1; p.am = am; p.drag = drag || 0; p.rise = rise || 0; p.rot = kind === 1 ? R() * 0.6 : R() * 6.28; }
  function stepFire(dt){
    let n = 0; const P = aP.array, A = aA.array;
    for (const p of F){ if (p.t >= p.life) continue; p.t += dt; if (p.t >= p.life) continue;
      const k = p.t / p.life, dk = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx *= dk; p.vz *= dk; p.vy = p.vy * dk + p.rise * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0 && p.kind === 3) p.t = p.life;
      const o = n++ * 4; P[o] = p.x; P[o + 1] = p.y; P[o + 2] = p.z; P[o + 3] = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)); A[o] = k; A[o + 1] = p.kind; A[o + 2] = p.am; A[o + 3] = p.rot;
      if (p.kind === 3){ D3.set(p.vx, p.vy, p.vz).transformDirection(camera.matrixWorldInverse); A[o + 3] = Math.atan2(-D3.x, D3.y); } }   // a spark is a streak along the way it flies
    g.instanceCount = n; fire.visible = n > 0; if (n){ aP.needsUpdate = aA.needsUpdate = true; fu.uLit.value = 1 - game.darkness * 0.75; if (scene.fog){ fu.fogColor.value.copy(scene.fog.color); fu.uFog.value.set(scene.fog.near, scene.fog.far); } }
  }

  /* ---- bits that fly off: tumbling pieces in the target's colours, some of them smoking ---- */
  const BN = HI ? 48 : 24, bits = []; for (let i = 0; i < BN; i++) bits.push({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, a: 0, w: 0, hot: false, soft: false, pt: 0 });
  const bim = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 0.7), new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), BN)), AX = new THREE.Vector3(0.6, 0.7, 0.39).normalize(), CC = new THREE.Color(); let bi = 0; for (let i = 0; i < BN; i++) bim.setColorAt(i, CC.setRGB(1, 1, 1));
  function bit(x, y, z, v, s, col, hot, soft){ const i = bi++ % BN, b = bits[i]; b.t = 0; b.life = soft ? 1.6 + R() : 1.6 + R() * 1.4; b.x = x; b.y = y; b.z = z; b.vx = J(v); b.vy = J(v) + v * 0.35; b.vz = J(v); b.s = s * (0.5 + R()); b.a = R() * 6; b.w = J(12); b.hot = hot; b.soft = soft; b.pt = 0; bim.setColorAt(i, CC.setHex(col)); bim.instanceColor.needsUpdate = true; }
  function stepBits(dt){
    let on = false; for (let i = 0; i < BN; i++){ const b = bits[i]; let s = 0;
      if (b.t < b.life){ b.t += dt; const dk = Math.exp(-(b.soft ? 2.2 : 0.5) * dt); b.vx *= dk; b.vz *= dk; b.vy = b.vy * dk - (b.soft ? 6 : 13) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt; s = b.s * Math.min(1, (b.life - b.t) * 3); if (b.y < 0.1 || b.t >= b.life){ b.t = b.life; s = 0; } else on = true;
        if (b.hot && s && (b.pt -= dt) <= 0){ b.pt = HI ? 0.045 : 0.09; puff(0, b.x, b.y, b.z, J(1), 1, J(1), 0.9, 0.7, 2.4, 0.75 - b.t * 0.5, 0.5, 1); } }
      bim.setMatrixAt(i, M4.compose(P3.set(b.x, b.y, b.z), Q4.setFromAxisAngle(AX, b.a), S3.setScalar(s))); }
    bim.visible = on; if (on) bim.instanceMatrix.needsUpdate = true; return on;
  }
  let bitsOn = false;

  /* ---- a missile's smoke trail: a ribbon that turns to face you, thin and bright behind the missile, wide and fading later ---- */
  const TP = 260, trails = [];
  function makeTrail(){
    const q = new THREE.BufferGeometry(), pos = new Float32Array(TP * 6), dir = new Float32Array(TP * 6), inf = new Float32Array(TP * 4), idx = []; for (let i = 0; i < TP; i++){ inf[i * 4 + 1] = -1; inf[i * 4 + 3] = 1; if (i < TP - 1){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('dir', new THREE.BufferAttribute(dir, 3)); q.setAttribute('inf', new THREE.BufferAttribute(inf, 2)); q.setIndex(idx); q.setDrawRange(0, 0);
    const u = { uT: { value: 0 }, uLit: fu.uLit, uHot: { value: HDR } }, m = add(new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 dir; attribute vec2 inf; uniform float uT; varying vec3 vI; varying float vN;
      void main(){ float a = uT - inf.x; vec3 s = cross(dir, cameraPosition - position); float l = length(s); s = l > 1e-3 ? s / l : vec3(0.0, 1.0, 0.0); float w = 0.32 + 2.3 * (1.0 - exp(-a * 1.5)); w = max(w, length(cameraPosition - position) * 0.0016);
        vN = smoothstep(9.0, 60.0, l > 0.0 ? length(cameraPosition - position) : 0.0); vI = vec3(a, inf.y, inf.x); gl_Position = projectionMatrix * viewMatrix * vec4(position + s * w * inf.y, 1.0); }`,
      fragmentShader: `uniform float uLit, uHot; varying vec3 vI; varying float vN; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float ns(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){ float a = vI.x, e = 1.0 - vI.y * vI.y, n = ns(vec2(vI.z * 26.0, vI.y * 1.6 + a * 0.4)) * 0.6 + ns(vec2(vI.z * 70.0, vI.y * 3.0)) * 0.4, k = clamp(a / 5.0, 0.0, 1.0);
        float al = smoothstep(0.0, 0.5, e - (1.0 - n) * (0.35 + k * 0.6)) * pow(1.0 - k, 1.6) * 0.86 * vN; if (al < 0.004) discard;
        vec3 c = vec3(0.84, 0.85, 0.88) * (0.72 + 0.3 * n - 0.14 * vI.y) * uLit; c = mix(c, vec3(1.0, 0.6, 0.25) * uHot, exp(-a * 28.0) * e); gl_FragColor = vec4(c, al); }` }))); m.renderOrder = 3;
    const T = { m, n: 0, t: 0, u, live: false, on: false, pos, dir, inf, q, acc: 0 }; trails.push(T); return T;
  }
  function trailStart(){ const T = trails.find(t => !t.on) || (trails.length < 6 ? makeTrail() : trails.reduce((a, b) => a.t > b.t ? a : b)); T.n = 0; T.t = 0; T.acc = 1; T.live = T.on = true; T.q.setDrawRange(0, 0); return T; }
  function trailPt(T, x, y, z, dx, dy, dz, dt){   // the last point rides with the missile; every 1/40 s it is left behind
    T.acc += dt; if (T.acc > 0.025 && T.n < TP){ T.acc = 0; T.n++; } const i = T.n - 1; if (i < 0) return;
    for (let s = 0; s < 2; s++){ const o = (i * 2 + s) * 3; T.pos[o] = x; T.pos[o + 1] = y; T.pos[o + 2] = z; T.dir[o] = dx; T.dir[o + 1] = dy; T.dir[o + 2] = dz; T.inf[(i * 2 + s) * 2] = T.t; }
    const A = T.q.attributes; A.position.needsUpdate = A.dir.needsUpdate = A.inf.needsUpdate = true; T.q.setDrawRange(0, Math.max(0, i) * 6);
  }
  function stepTrails(dt){ let on = false; for (const T of trails){ if (!T.on) continue; T.t += dt; T.u.uT.value = T.t; T.m.visible = true; on = true; if (T.live) T.end = T.t; else if (T.t - T.end > 5){ T.on = false; T.m.visible = false; } } return on; }

  /* ---- whole effects ---- */
  // a real blast: a flash, a rolling fireball that turns to black smoke, a shock ring, sparks and burning pieces
  function explode(x, y, z, k, col, vx = 0, vy = 0, vz = 0){
    puff(1, x, y, z, 0, 0, 0, 0.28, 16 * k, 30 * k, 1.5); puff(1, x, y, z, 0, 0, 0, 0.7, 9 * k, 15 * k, 0.55); puff(2, x, y, z, 0, 0, 0, 0.5, 2 * k, 26 * k, 0.2);
    const n = HI ? 20 : 11; for (let i = 0; i < n; i++){ const s = i < n / 2 ? 9 : 17, a = R() * 6.28, b = J(1), c = Math.sqrt(1 - b * b), q = s * (0.5 + R() * 0.7) * k; puff(0, x + c * Math.cos(a) * k, y + b * k, z + c * Math.sin(a) * k, c * Math.cos(a) * q + vx * 0.3, b * q + vy * 0.3, c * Math.sin(a) * q + vz * 0.3, 1.3 + R() * 1.7, 2.2 * k, (5.5 + R() * 3.5) * k, 0.75 + R() * 0.35, 1.9, 2.2); }
    for (let i = 0, m = HI ? 26 : 10; i < m; i++) puff(3, x, y, z, J(46) * k + vx * 0.4, J(40) * k + 8, J(46) * k + vz * 0.4, 0.5 + R() * 0.9, 2.2 * k, 0.8 * k, 1, 0.9, -16);
    for (let i = 0, m = HI ? 9 : 5; i < m; i++) bit(x, y, z, 24, 1.1 * k, i % 3 ? col : 0x2a2a2e, i < 4, false);
  }
  // a balloon only pops: scraps of its skin flutter down
  function pop(x, y, z, col, col2){ puff(1, x, y, z, 0, 0, 0, 0.16, 5, 9, 0.7); puff(2, x, y, z, 0, 0, 0, 0.35, 2, 12, 0.35); for (let i = 0, m = HI ? 14 : 8; i < m; i++) bit(x + J(2), y + J(2), z + J(2), 15, 1.0, i % 2 ? col : col2, false, true); smoke(x, y, z, 5, 3, 0.9, 0.35); }
  // light grey-white puffs from the shared particle pool: dust, spray, gun smoke
  function smoke(x, y, z, n, size, c, a){ const PX = LG.PX; if (PX) for (let i = 0; i < n; i++) PX.emit(x + J(1), y + J(0.5), z + J(1), J(3), 1 + R() * 2, J(3), 0.8 + R() * 0.7, size * 0.35, size, c, c, c, a, 0.6, 1.2); }
  function splash(x, z, k){ const PX = LG.PX; if (PX) for (let i = 0, n = k > 1 ? 9 : 2; i < n; i++) PX.emit(x + J(k), 0.1, z + J(k), J(2 * k), (9 + R() * 7) * Math.sqrt(k), J(2 * k), 0.8 + 0.3 * k, 0.7 * k, 2.6 * k, 0.9, 0.95, 1, 0.75, -20, 0.3); }
  function step(dt, hit){ stepTracers(dt, hit); bitsOn = stepBits(dt); stepFire(dt); return stepTrails(dt) || bitsOn || fire.visible || tim.visible; }
  function clear(){ for (const b of tr) b.on = false; for (const p of F) p.t = p.life; for (const b of bits) b.t = b.life; for (const T of trails) T.on = T.live = T.m.visible = false; tim.visible = fire.visible = bim.visible = false; }
  makeTrail();   // one ready, so its shader is warmed up with the rest
  return { root, tracer, puff, explode, pop, smoke, splash, trailStart, trailPt, step, clear };
}

/* ---- the missile that flies (one shape, four of them) ---- */
export function missileKit(root){
  const { HDR, paintGeo, mergeColored } = LG, cyl = (a, b, l, z, col, n = 12) => paintGeo(new THREE.CylinderGeometry(a, b, l, n).rotateX(Math.PI / 2).translate(0, 0, z), col), box = (w, h, d, z, r, col) => paintGeo(new THREE.BoxGeometry(w, h, d).rotateZ(r).translate(0, 0, z), col), q = Math.PI / 4;
  const geo = mergeColored([cyl(0.085, 0.085, 2.1, 0, 0xe4e7ea), cyl(0.012, 0.085, 0.42, 1.26, 0x23262c), cyl(0.088, 0.088, 0.07, 0.55, 0xf2c230), cyl(0.088, 0.088, 0.05, -0.45, 0xd8402a), cyl(0.06, 0.05, 0.1, -1.1, 0x1a1a1c), box(0.5, 0.014, 0.3, -0.9, q, 0xcfd3d8), box(0.5, 0.014, 0.3, -0.9, -q, 0xcfd3d8), box(0.34, 0.014, 0.18, 0.75, q, 0xcfd3d8), box(0.34, 0.014, 0.18, 0.75, -q, 0xcfd3d8)]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, envMap: game.envMap }), fg = new THREE.ConeGeometry(0.1, 1.9, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -2.0), fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3 * HDR, 0.75 * HDR, 0.3 * HDR), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  return () => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; const m = new THREE.Mesh(geo, mat); m.castShadow = true; const f = new THREE.Mesh(fg, fm); g.add(m, f); g.userData.flame = f; g.visible = false; root.add(g); return g; };
}
