// @ts-nocheck — same style as ./index.ts
import { crease, canvasTex } from '../../vehicles/aircraft/shapes';

/* ================= the Storm Hawk's two engines, seen from behind =================
   A deep tunnel with a ribbed burnt-metal wall full of cooling holes, turbine blades and a tail cone at the far end, and the
   afterburner's fuel rings and struts in front of them. Outside: 18 overlapping plates that squeeze in at normal power and
   open wide for the afterburner. The whole end part tilts when the pilot steers. Shapes are made once for every jet; both engines share one set of materials. */
export function nozzleKit({ HI, HDR, std, nitroU }){
  const PI = Math.PI, PV = -6.95, NP = 18;
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  /* ---- pictures: metal coloured by heat, soot, scratches ---- */
  // plates: 3 different ones side by side, repeated 6 times round. v = 0 at the jet's body, 1 at the hot end
  const S = HI ? 512 : 256, plateTex = canvasTex(S, S, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); [[0, '#a9adb3'], [0.14, '#a3a6ab'], [0.28, '#8f8f90'], [0.4, '#7d7a7c'], [0.52, '#6f7686'], [0.66, '#626a76'], [0.79, '#464a52'], [0.9, '#2b2c30'], [1, '#141416']].forEach(([a, c]) => gr.addColorStop(a, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let p = 0; p < 3; p++){ g.fillStyle = [`rgba(255,235,200,.10)`, `rgba(20,24,60,.16)`, `rgba(60,30,20,.12)`][p]; g.fillRect(p * w / 3, 0, w / 3, h); }
    for (let i = 0; i < 26; i++){ const x = rnd() * w, y = h * (0.2 + rnd() * 0.55), r = w * (0.03 + rnd() * 0.09), q = g.createRadialGradient(x, y, 0, x, y, r), c = ['90,110,190', '150,90,140', '200,160,90'][i % 3]; q.addColorStop(0, `rgba(${c},.14)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 60; i++){ const x = rnd() * w, L = h * (0.25 + rnd() * 0.5), q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, `rgba(12,10,10,${0.12 + rnd() * 0.3})`); q.addColorStop(1, 'rgba(12,10,10,0)'); g.fillStyle = q; g.fillRect(x, 0, w * (0.01 + rnd() * 0.05), L); }   // soot blown up from the hot end
    for (let i = 0; i < 620; i++){ g.fillStyle = rnd() < 0.68 ? `rgba(20,17,16,${0.04 + rnd() * 0.15})` : `rgba(240,235,225,${0.02 + rnd() * 0.08})`; const L = h * (0.05 + rnd() * 0.4); g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * w / 200, L); }
    // seams, a stiffening rib line and bolts
    for (let p = 0; p < 3; p++){ const x = p * w / 3; g.fillStyle = 'rgba(14,12,12,.6)'; g.fillRect(x, 0, w * 0.018, h); g.fillRect(x + w / 3 - w * 0.018, 0, w * 0.018, h);
      for (const v of [0.08, 0.36, 0.66]){ g.fillStyle = 'rgba(20,18,18,.45)'; g.fillRect(x, h * (1 - v), w / 3, Math.max(1, h / 200)); for (const u of [0.24, 0.76]){ g.fillStyle = 'rgba(18,16,16,.7)'; g.beginPath(); g.arc(x + w / 3 * u, h * (1 - v - 0.025), w / 150, 0, 7); g.fill(); } } }
  });
  // the tunnel wall: rows of tiny cooling holes between ribs, long soot streaks
  const wallTex = canvasTex(S, S, (g, w, h) => {
    g.fillStyle = '#8f8b85'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 340; i++){ const c = ['40,32,28', '120,96,70', '86,92,120', '20,18,18'][i % 4]; g.fillStyle = `rgba(${c},${0.05 + rnd() * 0.16})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * w / 60, h * (0.08 + rnd() * 0.5)); }
    for (let r = 0; r < 8; r++){ const y = (r + 0.5) * h / 8; g.fillStyle = 'rgba(16,13,12,.55)'; g.fillRect(0, y + h / 22, w, h / 60); g.fillStyle = 'rgba(230,220,205,.22)'; g.fillRect(0, y + h / 22 + h / 60, w, h / 150);
      g.fillStyle = '#0c0a0a'; for (let k = 0; k < 24; k++) for (const o of [-1, 1]){ g.beginPath(); g.arc((k + (o > 0 ? 0.5 : 0)) * w / 24 + 2, y + o * h / 70, w / 190, 0, 7); g.fill(); } }
  });
  for (const t of [plateTex, wallTex]) t.wrapS = t.wrapT = THREE.RepeatWrapping;

  /* ---- shapes ---- */
  // rows of points round the engine -> a surface with a picture on it. shade: how much light gets in (dark deep inside)
  const surf = (Q, rows, at, uv, deg, out) => {
    const pos = [], tx = [], sh = [], idx = [];
    rows.forEach((r, j) => { for (let i = 0; i <= Q; i++){ const [x, y, z] = at(r, i, j); pos.push(x, y, z); tx.push(...uv(r, i, j)); const s = r.s === undefined ? 1 : r.s; sh.push(s, s, s); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < Q; i++){ const a = j * (Q + 1) + i, b = a + 1, c = a + Q + 1, d = c + 1; out ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(sh, 3)); g.setIndex(idx);
    return crease(g, deg);
  };
  const M = HI ? 8 : 6, QP = NP * M, bump = p => p < 0.07 || p > 0.93 ? -0.012 : p > 0.42 && p < 0.58 ? 0.008 : 0;
  const plate = (sign, zig) => (r, i) => { const a = i / QP * PI * 2, p = (i % M) / M, flat = Math.cos(PI / NP) / Math.cos((p - 0.5) * PI * 2 / NP), rr = r.r * (0.35 + 0.65 * flat) + sign * bump(p), tri = 1 - Math.abs(p * 2 - 1), z = r.tip ? r.z + zig * (1 - tri) : r.z; return [Math.cos(a) * rr, Math.sin(a) * rr, z - PV]; };
  const pUV = (z0, z1) => (r, i) => [i / QP * 6, Math.min(0.98, Math.max(0, (z0 - r.z) / (z0 - z1)))];
  // outside plates, then the inside ones: they narrow to a throat and widen again, like a real afterburner's
  const outer = surf(QP, [{ z: -6.72, r: 0.523 }, { z: -6.79, r: 0.55 }, { z: -6.87, r: 0.567 },   /* rounded like a ball joint, so no gap opens when it tilts */ { z: -7.02, r: 0.572 }, { z: -7.3, r: 0.562 }, { z: -7.62, r: 0.525 }, { z: -7.99, r: 0.468, tip: 1 }, { z: -7.985, r: 0.447, tip: 1, s: 0.5 }], plate(1, 0.13), pUV(-6.84, -7.99), 24, true);
  const inner = surf(QP, [{ z: -7.985, r: 0.447, tip: 1, s: 0.8 }, { z: -7.7, r: 0.425, s: 0.75 }, { z: -7.42, r: 0.405, s: 0.58 }, { z: -7.18, r: 0.43, s: 0.42 }, { z: -6.78, r: 0.45, s: 0.4 }], plate(-0.6, 0.13), pUV(-6.7, -8.1), 24, true);
  const QT = HI ? 56 : 36, wrows = []; for (let k = 0; k <= 16; k++){ const u = k / 16; wrows.push({ z: -6.85 + u * 2.05, r: 0.47 - (k % 2 ? 0.014 : 0) - u * 0.02, s: 0.5 * Math.pow(1 - u, 1.1) + 0.2 }); }
  wrows.unshift({ z: -7.16, r: 0.53, s: 0.4 }, { z: -6.98, r: 0.525, s: 0.42 });   // a wider sleeve round the plates' front end, so no gap shows when they tilt
  const tunnel = surf(QT, wrows, (r, i) => { const a = i / QT * PI * 2; return [Math.cos(a) * r.r, Math.sin(a) * r.r, r.z]; }, (r, i) => [i / QT * 4, (r.z + 6.85) / 2.05], 40, true);
  // the smooth collar where the plates meet the jet's body
  const collar = surf(QT, [{ z: -6.74, r: 0.578 }, { z: -6.76, r: 0.594 }, { z: -6.9, r: 0.594 }, { z: -6.95, r: 0.58 }], (r, i) => { const a = i / QT * PI * 2; return [Math.cos(a) * r.r, Math.sin(a) * r.r, r.z]; }, (r, i) => [i / QT * 6, 0.1], 30, true);
  const tint = (g, s) => { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(s); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

  // join a group's parts into one shape (the shared bakeGroup drops the per-point shading, so this keeps it). The first jet
  // builds each shape; the other jets use the same one again
  const made = {};
  const fused = (key, mat, par, build) => {
    if (!made[key]){
      const G = new THREE.Group(), A = { position: [], normal: [], uv: [], color: [] }; build(G);
      for (const m of G.children){ m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); for (const k in A) for (const v of g.attributes[k].array) A[k].push(v); g.dispose(); }
      const g = made[key] = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3));
    }
    const m = new THREE.Mesh(made[key], mat); m.castShadow = m.receiveShadow = true; par.add(m); return m;
  };

  /* ---- metal that glows when it is hot, and plates that open: both done on the graphics card ---- */
  const hotMat = (o, U, plates) => {
    const m = std(o.color || 0xffffff, o.metal, o.rough, { map: o.map || null, vertexColors: true, envMapIntensity: o.env, side: o.side || THREE.FrontSide });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform float uOpen; varying float vNz; varying vec3 vNc;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vNz = position.z${plates ? ` + ${PV.toFixed(2)}` : ''}; vNc = vec3(color.r);
        ${plates ? 'transformed.xy *= 1.0 + mix(-0.33, 0.2, uOpen) * (1.0 - smoothstep(-1.04, -0.05, position.z));' : ''}`);
      s.fragmentShader = 'uniform float uHeat; varying float vNz; varying vec3 vNc;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float h = uHeat * ${plates ? '(vNc.r > 0.95 ? 0.42 * (1.0 - smoothstep(-8.0, -7.1, vNz)) : 1.0 - 0.45 * (1.0 - smoothstep(-8.0, -7.2, vNz)))' : '1.0'}, l = 0.35 + 0.65 * dot(diffuseColor.rgb / max(vNc.r, 0.04), vec3(0.6));
          totalEmissiveRadiance += vec3(1.05 * h * h, 0.36 * h * h * h, 0.08 * h * h * h * h) * l * ${(0.9 + HDR * 0.25).toFixed(3)}; }`); };
    m.customProgramCacheKey = () => 'jetNozzle' + (plates ? 1 : 0); return m;
  };
  // the fire on the fuel rings: blue at normal power, orange and white with the afterburner
  const fireMat = U => new THREE.ShaderMaterial({ uniforms: Object.assign({ uTime: nitroU.uTime, uHDR: nitroU.uHDR }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uHDR, uFire, uBlue; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(vP) / 0.44; vec2 q = vP * 9.0; float w = n(q + vec2(uTime * 9.0, -uTime * 7.0)) * 0.6 + n(q * 2.3 - vec2(uTime * 13.0, uTime * 11.0)) * 0.4;
        float rings = exp(-pow((r - 0.8) * 9.0, 2.0)) + exp(-pow((r - 0.48) * 9.0, 2.0)) * 0.9, soft = 1.0 - smoothstep(0.55, 1.0, r);
        vec3 blue = vec3(0.22, 0.42, 1.0) * (rings * 0.6 + soft * 0.1) * uBlue, hot = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.82, 0.5), clamp(rings * w * 1.5, 0.0, 1.0)) * (rings * 0.55 + 0.12 * soft) * uFire;
        gl_FragColor = vec4((blue + hot) * (0.45 + w * 0.9) * (0.5 + uHDR * 0.35) * (1.0 - smoothstep(0.94, 1.0, r)), 1.0); }` });
  const disc = new THREE.CircleGeometry(0.44, 36).rotateY(PI);

  // xs: where the engines sit, left and right of the middle
  function make(g, add, xs){
    const U = { uOpen: { value: 0.75 }, uHeat: { value: 0 }, uFire: { value: 0 }, uBlue: { value: 0 } };
    const plates = hotMat({ map: plateTex, metal: 0.62, rough: 0.34, env: 1.5 }, U, true), wall = hotMat({ map: wallTex, metal: 0.2, rough: 0.7, env: 0.7 }, U, false), parts = hotMat({ color: 0x6b645d, metal: 0.55, rough: 0.4, env: 1.2 }, U, false);
    const collarM = std(0x9a9da2, 0.8, 0.34), holeM = std(0x050506, 0.2, 0.9), fm = fireMat(U), vecs = [], blades = [], fire = new THREE.Group(), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, l, n) => new THREE.CylinderGeometry(a, b, l, n).rotateX(PI / 2);
    for (const x of xs){
      // the part that tilts
      const vec = new THREE.Group(); vec.position.set(x, 0, PV); g.add(vec); vecs.push(vec); fused('plates', plates, vec, G => { add(outer, plates, 0, 0, 0, G); add(inner, plates, 0, 0, 0, G); }).frustumCulled = false;
      add(collar, collarM, x, 0, 0, g);
      // turbine: a dark plate and two rows of twisted blades (they spin)
      add(new THREE.CircleGeometry(0.46, 32).rotateY(PI), holeM, x, 0, -4.82, g, false);
      const bl = new THREE.Group(); bl.position.set(x, 0, -5.05); g.add(bl); blades.push(bl);
      fused('blades', parts, bl, G => {
        for (const [n, z, tw, s] of [[HI ? 44 : 26, 0, 0.75, 1], [HI ? 36 : 20, 0.13, -0.7, 0.5]]) for (let i = 0; i < n; i++){ const a = i / n * PI * 2, b = add(tint(box(0.055, 0.27, 0.01), s), parts, Math.cos(a) * 0.305, Math.sin(a) * 0.305, z, G); b.rotation.set(0, tw, a - PI / 2, 'ZYX'); }
        add(tint(cyl(0.18, 0.18, 0.2, 24), 0.4), parts, 0, 0, 0.02, G); }).castShadow = false;
      for (const [z, s] of [[-6.02, 1], [-6.3, 0.98], [-6.6, 0.96]]){ const d = add(disc, fm, x, 0, z, fire, false); d.scale.setScalar(s); d.receiveShadow = false; }
    }
    // the parts that stay still: one shape for both engines
    const still = new THREE.Group(); g.add(still); fused('tubes', wall, still, G => { for (const x of xs) add(tunnel, wall, x, 0, 0, G); }).castShadow = false;
    fused('rig', parts, still, G => { for (const x of xs){
      const put = (geo, s, px, py, z) => add(tint(geo, s), parts, x + px, py, z, G), at = (geo, s, a, r, z, tw = 0) => { const b = put(geo, s, Math.cos(a) * r, Math.sin(a) * r, z); b.rotation.set(0, tw, a - PI / 2, 'ZYX'); return b; }, ring = (r, t, s, z, n = HI ? 44 : 30) => put(new THREE.TorusGeometry(r, t, 6, n), s, 0, 0, z);
      // the smooth tail cone, and fuel rings held by struts in front of the blades
      put(new THREE.LatheGeometry([[0.175, 0], [0.165, 0.12], [0.125, 0.3], [0.07, 0.44], [0.02, 0.52], [0, 0.53]].map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateX(-PI / 2), 0.8, 0, 0, -5.12);
      ring(0.355, 0.016, 0.9, -5.95); ring(0.215, 0.014, 0.9, -5.95);
      for (let i = 0; i < 10; i++){ const a = (i + 0.5) / 10 * PI * 2; at(box(0.026, 0.3, 0.07), 0.6, a, 0.31, -5.86); for (const r of [0.355, 0.215]) put(cyl(0.008, 0.012, 0.05, 6), 0.6, Math.cos(a + 0.16) * r, Math.sin(a + 0.16) * r, -5.985); }
      // still vanes behind the spinning blades' outer rim, a bolted ring, fuel pipes along the wall, and the cone's plates and bolts
      for (let i = 0; i < (HI ? 24 : 14); i++) at(box(0.016, 0.1, 0.12), 0.9, i / (HI ? 24 : 14) * PI * 2, 0.405, -5.28, 0.35);
      ring(0.352, 0.012, 0.9, -5.3); ring(0.446, 0.02, 0.8, -5.5);
      for (let i = 0; i < 20; i++) at(cyl(0.009, 0.009, 0.03, 6), 1.2, i / 20 * PI * 2, 0.436, -5.53);
      for (let i = 0; i < 10; i++){ const a = i / 10 * PI * 2; at(cyl(0.011, 0.011, 1.05, 6), 0.85, a, 0.432, -6.0); at(box(0.05, 0.03, 0.04), 1, a, 0.436, -6.3); at(box(0.05, 0.03, 0.04), 0.8, a, 0.436, -5.75); }
      for (const [r, z] of [[0.171, -5.22], [0.14, -5.36]]) ring(r, 0.005, 0.35, z, 28);
      for (let i = 0; i < 12; i++) at(new THREE.SphereGeometry(0.007, 6, 4), 1.3, i / 12 * PI * 2, 0.158, -5.29);
    } }).castShadow = false;
    g.add(fire); fire.visible = false;
    return { U, vecs, blades, fire, PV, spin: 0 };
  }
  // k: afterburner 0..1, heat 0..1, thr: engine power 0..1, on: somebody is flying it
  function pose(N, dt, k, heat, thr, on, steer, pitch){
    const U = N.U, mv = (o, v, s) => { o.value += (v - o.value) * Math.min(1, dt * s); }, mil = Math.min(1, Math.max(0, (thr - 0.05) / 0.45));
    mv(U.uOpen, k > 0.25 ? 1 : 0.75 - 0.75 * mil, 3.2); U.uHeat.value = heat; mv(U.uFire, k, 9); mv(U.uBlue, on ? thr * 0.55 * (1 - k * 0.6) : 0, 4);
    N.fire.visible = U.uFire.value > 0.01 || U.uBlue.value > 0.01;
    const q = Math.min(1, dt * 6); for (const v of N.vecs){ const roll = Math.sign(v.position.x) * steer * 0.12; v.rotation.x += ((on ? pitch * 0.3 + roll : 0) - v.rotation.x) * q; v.rotation.y += ((on ? -steer * 0.24 : 0) - v.rotation.y) * q; }   // one up, one down when it rolls
    N.spin += ((on ? 5 + thr * 42 + k * 12 : 0) - N.spin) * Math.min(1, dt * (on ? 0.9 : 0.35)); for (const b of N.blades) b.rotation.z += dt * N.spin;
  }
  return { make, pose };
}
