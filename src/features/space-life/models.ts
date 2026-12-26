// @ts-nocheck — plain geometry code (THREE is the page's global, as in the other vehicle files)
import { dense, loft, mirrorX, outward, patch, wing } from '../../vehicles/aircraft/shapes';
import { Kit, hash } from '../sea/kit';

/* ================= spaceships, pirates, aliens and the astronaut =================
   Every ship is modelled nose forward along z and welded into one mesh per material (paint, hull, dark metal, glass,
   lights), so a whole ship is five draw calls. Panel lines, plates of slightly different tint and soot come from a small
   shader that works from the position on the ship, so there is no texture to load.
   makeShip(kind, colour) → a group; userData: jets (the engine flames), len, guns, paint (the material that takes your colour). */
const PI = Math.PI;
export function modelKit(X){
  const { HDR, glowTex, game } = X;
  const PANEL = `
    vec3 pn = abs(vPN); vec2 pq = pn.y > max(pn.x, pn.z) ? vPP.xz : pn.x > pn.z ? vPP.zy : vPP.xy; pq /= uPS;
    vec2 pc = floor(pq), pf = fract(pq); float pk = fract(sin(dot(pc, vec2(12.7, 78.2))) * 43758.5453), sx = pk < 0.4 ? 2.0 : 1.0, sy = pk > 0.3 && pk < 0.75 ? 2.0 : 1.0; pq *= vec2(sx, sy); pc = floor(pq) + pk; pf = fract(pq); vec2 pw = fwidth(vPP.xz + vPP.y) / uPS * vec2(sx, sy) + 0.008;
    float pln = max(1.0 - smoothstep(0.0, pw.x + 0.012, min(pf.x, 1.0 - pf.x)), 1.0 - smoothstep(0.0, pw.y + 0.018, min(pf.y, 1.0 - pf.y))) * clamp(0.3 / max(pw.x, pw.y), 0.0, 1.0);
    float ph = fract(sin(dot(pc, vec2(127.1, 311.7))) * 43758.5453), ph2 = fract(ph * 57.31);
    float soot = smoothstep(0.35, 1.0, fract(sin(floor(pq.x * 7.0) * 91.7) * 4375.5) * (1.0 - pf.y)) * 0.12;`;
  function skin(o, scale, soft = 0.55){
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, envMap: game.envMap, envMapIntensity: 0.7 }, o)), u = { value: new THREE.Vector2(scale || 1.5, (scale || 1.5) * 1.25) }, uL = { value: soft };
    m.onBeforeCompile = s => { s.uniforms.uPS = u; s.uniforms.uL = uL;
      s.vertexShader = 'varying vec3 vPP, vPN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPP = position; vPN = normal;');
      s.fragmentShader = 'uniform vec2 uPS; uniform float uL; varying vec3 vPP, vPN;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${PANEL}\ndiffuseColor.rgb *= (1.0 + (ph * 0.1 - 0.07 - soot) * uL) * (1.0 - pln * 0.34 * uL);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (ph2 - 0.5) * 0.22 + pln * 0.3 * uL, 0.05, 1.0);'); };
    m.customProgramCacheKey = () => 'shipskin'; return m;
  }
  let shared = null;
  const mats = col => { shared = shared || { hull: skin({ color: 0xaeb2b8, metalness: 0.45, roughness: 0.42 }), dark: skin({ color: 0xffffff, metalness: 0.75, roughness: 0.42 }, 0.8),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9ab8d0, metalness: 0.9, roughness: 0.06, envMap: game.envMap, envMapIntensity: 1.6 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1, 1, 1).multiplyScalar(HDR * 0.9) }) };
    return Object.assign({ paint: skin({ color: col, metalness: 0.4, roughness: 0.34 }) }, shared); };

  /* ---- engine flames: a soft cone with bright diamonds in it, longer when you push harder ---- */
  let jetGeo = null, jetMats = {};
  function jet(r, col){
    if (!jetGeo){ jetGeo = new THREE.CylinderGeometry(1, 0.12, 1, 18, 8, true); jetGeo.translate(0, -0.5, 0); jetGeo.rotateX(PI / 2); }   // mouth at z = 0, tail at z = -1
    const m = jetMats[col] || (jetMats[col] = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 }, uH: { value: HDR } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vT, vF; void main(){ vT = -position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * vec3(normal.xy, 0.0)), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uC; uniform float uT, uH; varying float vT, vF; void main(){ float a = pow(clamp(1.0 - vT, 0.0, 1.0), 1.7) * pow(clamp(vF, 0.0, 1.0), 1.2), d = 0.75 + 0.45 * pow(abs(sin(vT * 16.0 - uT * 30.0)), 6.0) * (1.0 - vT); vec3 c = mix(vec3(1.0), uC, smoothstep(0.0, 0.35, vT + (1.0 - vF) * 0.5)); gl_FragColor = vec4(c * a * d * (0.5 + uH * 0.55), 1.0); }' }));
    const g = new THREE.Group(), c = new THREE.Mesh(jetGeo, m); g.add(c); c.frustumCulled = false;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(col).multiplyScalar(HDR * 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(r * 5); g.add(s); g.cone = c; g.halo = s; g.r = r; return g;
  }
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, h, n = 20, open) => new THREE.CylinderGeometry(a, b, h, n, 1, !!open);
  const lathe = (p, n = 24) => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n); g.rotateX(PI / 2); return outward(g); };   // profile [radius, z]
  // an engine bell seen from behind: outer shroud, dark inside, hot ring
  function bell(K, x, y, z, r, col, len = 1.6){
    K.add('dark', lathe([[r * 0.7, len * 0.9], [r * 0.95, len * 0.75], [r * 1.04, len * 0.2], [r * 1.0, 0], [r * 0.9, 0], [r * 0.72, len * 0.35], [r * 0.3, len * 0.5], [0.01, len * 0.52]]), (X1, Y1, Z1) => Math.hypot(X1, Y1) < r * 0.85 && Z1 > 0.05 ? 0x2a2420 : 0x6c727c, x, y, z);
    K.add('glow', new THREE.TorusGeometry(r * 0.62, r * 0.06, 6, 24), col, x, y, z + len * 0.3); K.add('glow', new THREE.CircleGeometry(r * 0.3, 16).rotateY(PI), col, x, y, z + len * 0.4);
  }
  const slot = (K, x, y, z, w, d, n) => { for (let i = 0; i < n; i++) K.box('dark', w, 0.06, d / n * 0.45, 0x23262c, x, y, z + (i + 0.5) * d / n - d / 2); };
  const nav = (K, x, y, z, c) => K.ball('glow', 0.13, c, x, y, z);
  const mirror = (K, k, g, col) => { K.add(k, g.clone(), col); K.add(k, mirrorX(g), col); };

  const B = {};
  /* ---- Kazhugu (eagle): the small fast fighter, 19 m ---- */
  B.fighter = K => {
    const body = dense([{ z: 10.6, w: 0.05, t: 0.05, b: 0.05, y: -0.2 }, { z: 9.2, w: 0.42, t: 0.26, b: 0.24, y: -0.15, n: 2.3 }, { z: 6, w: 0.95, t: 0.66, b: 0.5, n: 2.5 }, { z: 2.6, w: 1.25, t: 0.95, b: 0.72, n: 2.7 }, { z: -1.4, w: 1.6, t: 1.0, b: 0.8, n: 3 }, { z: -5, w: 1.75, t: 0.9, b: 0.75, n: 3.2 }, { z: -7.4, w: 1.5, t: 0.7, b: 0.62, n: 3.2 }], 5);
    K.add('hull', loft(body, 40), (x, y, z) => y < -0.35 ? 0x8d939c : 0xe4e7ea);
    K.add('paint', patch(body, 9.0, -6.6, 62, 118, 0.03), 0xffffff); for (const s of [0, 1]) K.add('paint', patch(body, 5.4, -6.8, s ? 168 : -4, s ? 184 : 12, 0.03), 0xffffff);
    // canopy: a long bubble in a dark frame
    const can = dense([{ z: 6.3, w: 0.06, t: 0.05, b: 0.1, y: 0.5 }, { z: 5.0, w: 0.52, t: 0.46, b: 0.2, y: 0.55 }, { z: 3.4, w: 0.66, t: 0.72, b: 0.2, y: 0.62 }, { z: 1.8, w: 0.6, t: 0.6, b: 0.2, y: 0.72 }, { z: 0.2, w: 0.3, t: 0.22, b: 0.1, y: 0.86 }], 5); K.add('glass', loft(can, 24), 0x40505f);
    for (const z of [4.7, 3.1, 1.7]) K.add('dark', patch(can, z + 0.07, z - 0.07, 4, 176, 0.03), 0x2b2f36);
    // forward-swept wings with a coloured leading strip, and little front wings
    const W = [{ x: 1.2, y: -0.1, z: 1.4, c: 6.2, th: 0.55 }, { x: 4.4, y: -0.35, z: 1.0, c: 3.9, th: 0.3 }, { x: 7.4, y: -0.62, z: 2.6, c: 1.9, th: 0.14 }]; mirror(K, 'hull', wing(W), (x, y, z) => y > -0.3 - Math.abs(x) * 0.05 ? 0xd5d9de : 0x9aa0a8); mirror(K, 'paint', wing(W.map(s => ({ ...s, th: s.th * 1.12 })), 0, 0.16), 0xffffff); mirror(K, 'paint', wing(W.map(s => ({ ...s, th: s.th * 1.1 })), 0.8, 1), 0xffffff);
    mirror(K, 'paint', wing([{ x: 0.8, y: 0.1, z: 6.2, c: 1.9, th: 0.16 }, { x: 2.7, y: 0.02, z: 5.0, c: 0.8, th: 0.06 }]), 0xffffff);
    // two tilted fins, engines, side air scoops, guns under the wings, missiles of light at the tips
    for (const s of [-1, 1]){
      const f = wing([{ x: 0, y: 0, z: -3.2, c: 3.6, th: 0.24 }, { x: 2.7, y: 0, z: -5.3, c: 1.5, th: 0.08 }]); f.rotateZ(PI / 2 - s * 0.38); K.add('paint', f, 0xffffff, s * 1.25, 0.6, 0); nav(K, s * 2.32, 3.12, -5.9, 0xff4a4a);
      K.add('dark', loft([{ z: 3.0, w: 0.36, t: 0.5, b: 0.5, n: 4 }, { z: -4, w: 0.6, t: 0.62, b: 0.62, n: 3 }, { z: -7.4, w: 0.78, t: 0.78, b: 0.78, n: 2 }], 24), 0x747b85, s * 1.75, -0.05, 0); K.add('dark', box(0.5, 0.75, 0.1), 0x111317, s * 1.75, -0.05, 3.02);
      bell(K, s * 1.75, -0.05, -8.5, 0.8, 0x66c8ff); slot(K, s * 1.75, 0.6, -2, 0.7, 3, 7);
      K.cyl('dark', 0.13, 0.17, 3.4, 0x3a3f47, s * 4.2, -0.62, 1.5, PI / 2); K.cyl('dark', 0.09, 0.09, 1.2, 0x8a9098, s * 4.2, -0.62, 3.7, PI / 2); K.box('dark', 0.24, 0.4, 1.4, 0x4a4f58, s * 4.2, -0.48, 0.8);
      K.cyl('paint', 0.12, 0.12, 2.6, 0xffffff, s * 7.45, -0.62, 1.9, PI / 2); nav(K, s * 7.45, -0.62, 3.3, s > 0 ? 0xff3a3a : 0x3aff6a);
    }
    for (let i = 0; i < 6; i++) K.box('dark', 0.5, 0.08, 0.3, 0x3c414a, (i % 2 - 0.5) * 0.7, 1.0, -1.2 - i * 0.7);
    return { len: 19, wid: 15, jets: [[1.75, -0.05, -8.5, 0.72], [-1.75, -0.05, -8.5, 0.72]], jc: 0x4aa8ff, guns: [[4.2, -0.62, 4.4], [-4.2, -0.62, 4.4]], eye: [0, 1.05, 3.6] };
  };
  /* ---- Vaanam (sky): the explorer with the big front window, 27 m ---- */
  B.explorer = K => {
    const body = dense([{ z: 13, w: 0.6, t: 0.3, b: 0.3, y: -0.7, n: 2.4 }, { z: 11.6, w: 2.0, t: 1.1, b: 0.7, y: -0.5, n: 2.6 }, { z: 8, w: 3.1, t: 2.3, b: 1.3, y: -0.1, n: 2.7 }, { z: 3, w: 3.5, t: 2.7, b: 1.6, n: 2.9 }, { z: -4, w: 3.5, t: 2.6, b: 1.6, n: 3 }, { z: -9.5, w: 3.0, t: 2.0, b: 1.4, n: 3 }, { z: -12, w: 2.3, t: 1.4, b: 1.1, n: 3 }], 5);
    K.add('hull', loft(body, 48), (x, y, z) => y < -0.75 ? 0x767d88 : 0xeceef0); for (const s of [0, 1]) K.add('paint', patch(body, 6.4, -11.6, s ? 160 : -10, s ? 190 : 20, 0.04), 0xffffff); K.add('paint', patch(body, 3, -11.6, 78, 102, 0.04), 0xffffff);
    // the big window: three rows of panes between thin frames
    K.add('dark', patch(body, 12.4, 5.2, 18, 162, 0.03, 28), 0x23272e); const rows = [[12.2, 10.9], [10.75, 8.9], [8.75, 7.1], [6.95, 5.4]]; for (const [a, b] of rows) for (let i = 0; i < 6; i++) K.add('glass', patch(body, a, b, 21 + i * 23.2, 21 + i * 23.2 + 21.4, 0.06, 5), 0x3a5064);
    // side cabin windows, lit from inside
    for (const s of [0, 1]) for (let i = 0; i < 6; i++) K.add('glow', patch(body, 3.6 - i * 1.7, 2.6 - i * 1.7, s ? 138 : 32, s ? 148 : 42, 0.05, 4), 0x9a8460);
    // round lookout dome on the back, dish and masts
    K.add('dark', new THREE.CylinderGeometry(1.35, 1.6, 0.5, 28), 0x5a616b, 0, 2.75, -2.6); K.add('glass', new THREE.SphereGeometry(1.25, 28, 12, 0, PI * 2, 0, PI / 2), 0x4a6478, 0, 2.95, -2.6); for (let i = 0; i < 6; i++) K.add('dark', new THREE.TorusGeometry(1.27, 0.04, 5, 14, PI / 2), 0x3a3f47, 0, 2.95, -2.6, 0, i / 6 * PI * 2, 0);
    K.cyl('dark', 0.1, 0.16, 1.4, 0x7a808a, 0, 2.9, -7.6); K.add('hull', new THREE.SphereGeometry(1.1, 22, 8, 0, PI * 2, 0, 0.95), 0xdfe3e8, 0, 3.1, -7.6, 2.4, 0.5, 0); K.cyl('dark', 0.03, 0.03, 1.4, 0xb0b4ba, 0, 4.0, -6.9, 0.7); K.cyl('dark', 0.03, 0.05, 3.2, 0xb0b4ba, 0.8, -2.6, 8, 0.4);
    // engine pods on short curved wings: a ring of fins round each
    for (const s of [-1, 1]){
      const w = wing([{ x: 2.8, y: -0.2, z: 1.2, c: 8.4, th: 0.9 }, { x: 6.6, y: 0.5, z: -2.4, c: 6, th: 0.55 }]); K.add('hull', s > 0 ? w : mirrorX(w), (x, y) => 0xd8dce1); const w2 = wing([{ x: 2.8, y: -0.2, z: 1.28, c: 8.4, th: 1.0 }, { x: 6.6, y: 0.5, z: -2.32, c: 6, th: 0.62 }], 0, 0.14); K.add('paint', s > 0 ? w2 : mirrorX(w2), 0xffffff);
      const pod = dense([{ z: 1.6, w: 0.2, t: 0.2, b: 0.2 }, { z: 0.4, w: 1.1, t: 1.1, b: 1.1 }, { z: -3, w: 1.45, t: 1.45, b: 1.45 }, { z: -7, w: 1.35, t: 1.35, b: 1.35 }, { z: -9.4, w: 1.05, t: 1.05, b: 1.05 }], 4); K.add('hull', loft(pod, 30), (x, y, z) => z > 0.2 ? 0x3a3f47 : 0xe4e7ea, s * 7.4, 0.6, 0); K.add('paint', new THREE.CylinderGeometry(1.5, 1.5, 0.8, 30, 1, true).rotateX(PI / 2), 0xffffff, s * 7.4, 0.6, -2.4); K.add('glow', new THREE.TorusGeometry(1.42, 0.07, 6, 34), 0x5ef2ff, s * 7.4, 0.6, -4.6);
      for (let i = 0; i < 6; i++){ const a = i / 6 * PI * 2 + 0.5; K.box('dark', 0.12, 0.9, 2.6, 0x5a616b, s * 7.4 + Math.cos(a) * 1.45, 0.6 + Math.sin(a) * 1.45, -6.8, 0, 0, a - PI / 2); }
      bell(K, s * 7.4, 0.6, -10.6, 1.05, 0x7ae8ff, 1.8); nav(K, s * 8.95, 0.6, -1.4, s > 0 ? 0xff3a3a : 0x3aff6a);
      const f = wing([{ x: 0, y: 0, z: -7.6, c: 4, th: 0.35 }, { x: 2.8, y: 0, z: -10, c: 1.9, th: 0.12 }]); f.rotateZ(PI / 2 - s * 0.5); K.add('paint', f, 0xffffff, s * 1.8, 1.4, 0); K.cyl('dark', 0.12, 0.12, 1.8, 0x7a808a, s * 1.9, -1.3, 10.4, PI / 2);
    }
    bell(K, 0, 0.1, -13.2, 1.15, 0x7ae8ff, 1.8); slot(K, 0, 2.62, -10.2, 1.8, 2, 5); K.soft('dark', 2.6, 0.7, 9, 0x4c525c, 0, -1.7, -2);
    return { len: 27, wid: 19, jets: [[7.4, 0.6, -10.6, 0.95], [-7.4, 0.6, -10.6, 0.95], [0, 0.1, -13.2, 1.0]], jc: 0x5ef2ff, guns: [[1.9, -1.3, 11.4], [-1.9, -1.3, 11.4]], eye: [0, 1.0, 8.6] };
  };
  /* ---- Yaanai (elephant): the cargo hauler, 45 m of boxes ---- */
  B.hauler = K => {
    const head = dense([{ z: 22, w: 1.7, t: 1.0, b: 1.4, y: -0.4, n: 4 }, { z: 21, w: 2.6, t: 1.7, b: 1.8, n: 4 }, { z: 17.4, w: 3.0, t: 2.7, b: 2.1, n: 4.4 }, { z: 13.4, w: 3.0, t: 2.8, b: 2.1, n: 4.6 }, { z: 12.4, w: 2.5, t: 2.3, b: 1.8, n: 4 }], 4);
    K.add('hull', loft(head, 44), (x, y, z) => y < -1 ? 0x5e656f : 0xe8e6e0); K.add('dark', patch(head, 21.5, 17.8, 34, 146, 0.04, 20), 0x20242a); for (let i = 0; i < 5; i++) for (const [a, b] of [[21.3, 19.9], [19.75, 18.1]]) K.add('glass', patch(head, a, b, 37 + i * 21.6, 37 + i * 21.6 + 19.6, 0.07, 5), 0x3a5064);
    for (const s of [0, 1]) K.add('paint', patch(head, 17.4, 13.0, s ? 150 : -22, s ? 202 : 30, 0.05), 0xffffff); K.add('paint', patch(head, 17.4, 13.0, 60, 120, 0.05), 0xffffff);
    for (const s of [-1, 1]){ K.cyl('dark', 0.36, 0.36, 0.3, 0x40454e, s * 1.5, -1.3, 21.4, PI / 2); K.cyl('glow', 0.28, 0.28, 0.1, 0xfff2d0, s * 1.5, -1.3, 21.6, PI / 2); }
    // the spine: a lattice of steel tubes with pipes inside
    for (const x of [-1, 1]) for (const y of [-1, 1]) K.cyl('dark', 0.2, 0.2, 27, 0x8a9098, x * 1.1, y * 1.1, -0.8, PI / 2);
    for (let i = 0; i < 10; i++){ const z = 12 - i * 2.7; for (const s of [-1, 1]){ K.cyl('dark', 0.11, 0.11, 3.3, 0x747b85, s * 1.1, 0, z - 1.3, s * (i % 2 ? 0.75 : -0.75)); K.cyl('dark', 0.11, 0.11, 3.3, 0x747b85, 0, s * 1.1, z - 1.3, PI / 2, 0, s * (i % 2 ? 0.75 : -0.75)); } }
    K.cyl('paint', 0.42, 0.42, 26, 0xffffff, 0.35, 0.2, -0.8, PI / 2); K.cyl('dark', 0.25, 0.25, 26, 0xa07a3a, -0.5, -0.3, -0.8, PI / 2);
    // eight containers in clamps, each its own colour, with ribs and doors
    const CC = [0xc8553a, 0x3a78a8, 0xd8a83a, 0x4a9a6a, 0xd8d4cc, 0xb84a78, 0x5a68b0, 0x8a9098]; let n = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++){ const z = 8.2 - i * 6, x = s * 4.0, c = CC[n++]; K.box('hull', 4.6, 4.4, 5.3, c, x, 0, z); for (let k = 0; k < 7; k++) for (const e of [-1, 1]){ K.box('hull', 4.7, 0.14, 0.24, new THREE.Color(c).multiplyScalar(0.78).getHex(), x, e * 2.24, z - 2.2 + k * 0.74); K.box('hull', 0.14, 4.2, 0.24, new THREE.Color(c).multiplyScalar(0.78).getHex(), x + e * 2.34, 0, z - 2.2 + k * 0.74); }
      for (const e of [-1, 1]) for (const f of [-1, 1]) K.box('dark', 0.34, 0.34, 5.6, 0x3a3f47, x + e * 2.2, f * 2.1, z); K.box('dark', 1.4, 0.7, 0.9, 0x5a616b, s * 1.5, 0, z); for (const e of [-1, 1]) K.box('dark', 1.6, 0.24, 0.7, 0x6a717b, s * 2.2, e * 2.35, z); }
    // round tanks on top, the engine block and four big engines
    for (let i = 0; i < 3; i++){ K.ball('hull', 1.55, 0xe4e2dc, 0, 2.6, 7.4 - i * 4.4); K.add('paint', new THREE.TorusGeometry(1.56, 0.12, 6, 28), 0xffffff, 0, 2.6, 7.4 - i * 4.4, PI / 2); }
    const E = dense([{ z: -13.2, w: 2.6, t: 2.4, b: 2.2, n: 4 }, { z: -15, w: 4.6, t: 3.6, b: 3.2, n: 4.4 }, { z: -19.6, w: 4.8, t: 3.7, b: 3.3, n: 4.4 }, { z: -20.8, w: 4.2, t: 3.2, b: 2.9, n: 4 }], 4); K.add('hull', loft(E, 40), (x, y) => y < -1.4 ? 0x5e656f : 0xdedcd6); K.add('paint', patch(E, -15.4, -19.4, 58, 122, 0.05), 0xffffff); for (const s of [0, 1]) K.add('paint', patch(E, -15.4, -19.4, s ? 158 : -22, s ? 202 : 22, 0.05), 0xffffff); slot(K, 0, 3.78, -17.4, 2.2, 3, 7);
    for (const x of [-1, 1]) for (const y of [-1, 1]) bell(K, x * 2.25, y * 1.55, -23, 1.45, 0xffb060, 2.6);
    for (const s of [-1, 1]){ nav(K, s * 6.4, 2.3, 10.6, s > 0 ? 0xff3a3a : 0x3aff6a); nav(K, s * 6.4, 2.3, -12.4, 0xffe0a0); K.cyl('dark', 0.14, 0.14, 2, 0x7a808a, s * 2.3, 1.9, 17.6, PI / 2); } K.cyl('dark', 0.04, 0.07, 3, 0xb0b4ba, 0.6, 4.2, 15); K.add('hull', new THREE.SphereGeometry(0.9, 20, 8, 0, PI * 2, 0, 0.95), 0xdfe3e8, -0.9, 3.4, 14.4, 0.8, 0, 0);
    return { len: 45, wid: 13, jets: [[2.25, 1.55, -23, 1.3], [-2.25, 1.55, -23, 1.3], [2.25, -1.55, -23, 1.3], [-2.25, -1.55, -23, 1.3]], jc: 0xffa04a, guns: [[2.3, 1.9, 18.8], [-2.3, 1.9, 18.8]], eye: [0, 1.4, 18.6] };
  };
  /* ---- Erumbu (ant): the mining ship with a laser and two grabber arms, 29 m ---- */
  B.miner = K => {
    const cab = dense([{ z: 9.4, w: 1.2, t: 0.8, b: 1.1, y: 0.8, n: 3 }, { z: 8.4, w: 2.1, t: 1.7, b: 1.8, y: 0.7, n: 3.2 }, { z: 5.4, w: 2.5, t: 2.2, b: 2.1, y: 0.6, n: 3.6 }, { z: 2.6, w: 2.5, t: 2.0, b: 2.1, y: 0.6, n: 3.6 }], 4), HZ = (x, y, z) => ((x + y + z) * 0.75 % 1 + 1) % 1 < 0.5 ? 0x1c1e22 : 0xf2b01e;
    K.add('hull', loft(cab, 40), (x, y) => y < -0.6 ? 0x5e656f : 0xe4e2dc); K.add('dark', patch(cab, 9.0, 5.4, 10, 170, 0.03, 24), 0x20242a); for (let i = 0; i < 5; i++) for (const [a, b] of [[8.8, 7.3], [7.15, 5.6]]) K.add('glass', patch(cab, a, b, 14 + i * 31, 14 + i * 31 + 28, 0.06, 6), 0x3a5064); K.add('paint', patch(cab, 5.2, 2.8, 20, 160, 0.05), 0xffffff);
    const mid = [{ z: 3, w: 3.1, t: 2.4, b: 2.4, n: 5 }, { z: 2.4, w: 3.6, t: 2.9, b: 2.8, n: 5 }, { z: -9.4, w: 3.6, t: 2.9, b: 2.8, n: 5 }, { z: -10.4, w: 3.0, t: 2.4, b: 2.3, n: 5 }]; K.add('hull', loft(mid, 40), 0xcfccc4);
    // open ore bins on the back, with rock and gold in them
    K.box('dark', 5.4, 1.2, 9.8, 0x3a3f47, 0, 3.0, -3.6); for (let b = 0; b < 3; b++){ const z = -0.4 - b * 3.2; for (const s of [-1, 1]) K.box('paint', 0.22, 1.7, 3.0, 0xffffff, s * 2.6, 3.7, z); for (const e of [-1.5, 1.5]) K.box('paint', 5.2, 1.7, 0.2, 0xffffff, 0, 3.7, z + e); for (let i = 0; i < 26; i++){ const r = 0.3 + hash(i, b) * 0.45; K.add(hash(i, b, 5) > 0.82 ? 'glow' : 'hull', new THREE.DodecahedronGeometry(r, 0), hash(i, b, 5) > 0.82 ? [0xffc040, 0x5ae0ff, 0xff7ad8][b] : [0x6a5a4c, 0x7d7064, 0x54483e][i % 3], (hash(i, b, 1) - 0.5) * 4.3, 3.7 + hash(i, b, 2) * 0.9, z + (hash(i, b, 3) - 0.5) * 2.4, i, i * 2, 0); } }
    for (const s of [-1, 1]){
      K.box('hull', 0.16, 0.9, 11.2, HZ, s * 3.62, -1.5, -3.4); K.add('paint', patch(mid, 2.2, -9.2, s > 0 ? -14 : 166, s > 0 ? 24 : 204, 0.05), 0xffffff);
      // the arm: shoulder, two beams with a piston, and a three-finger grabber
      const x = s * 3.7; K.ball('dark', 0.85, 0x6a717b, x, -0.4, 2.8); K.add('paint', loft([{ z: 0, w: 0.5, t: 0.5, b: 0.5, n: 4 }, { z: 4.8, w: 0.36, t: 0.36, b: 0.36, n: 4 }], 16), 0xffffff, x, -0.4, 2.8, 0.2, s * 0.3, 0); K.ball('dark', 0.6, 0x6a717b, x + s * 1.4, -1.35, 7.4); K.add('hull', loft([{ z: 0, w: 0.36, t: 0.36, b: 0.36, n: 4 }, { z: 4.0, w: 0.28, t: 0.28, b: 0.28, n: 4 }], 16), 0xd8d4cc, x + s * 1.4, -1.35, 7.4, -0.12, -s * 0.5, 0); K.cyl('dark', 0.11, 0.11, 4, 0xc0c4ca, x + s * 0.5, 0.35, 5.2, PI / 2 + 0.28, 0, 0);
      const hx = x - s * 0.5, hz = 11.0; K.ball('dark', 0.55, 0x5a616b, hx, -0.9, hz); for (let k = 0; k < 3; k++){ const a = k / 3 * PI * 2 + 0.5; K.tube('dark', [[hx, -0.9, hz], [hx + Math.cos(a) * 0.95, -0.9 + Math.sin(a) * 0.95, hz + 0.7], [hx + Math.cos(a) * 0.8, -0.9 + Math.sin(a) * 0.8, hz + 1.7], [hx + Math.cos(a) * 0.2, -0.9 + Math.sin(a) * 0.2, hz + 2.3]], 0.16, 0x9aa0a8); }
      K.add('hull', loft(dense([{ z: 0, w: 0.9, t: 0.9, b: 0.9 }, { z: -3, w: 1.5, t: 1.5, b: 1.5 }, { z: -7.4, w: 1.4, t: 1.4, b: 1.4 }], 3), 26), 0xb8bcc2, s * 4.6, 0.6, -5); bell(K, s * 4.6, 0.6, -13.8, 1.25, 0xffd070, 2.2); K.box('dark', 1.6, 0.5, 3, 0x4c525c, s * 3.8, 0.6, -8); nav(K, s * 6.1, 0.6, -7, s > 0 ? 0xff3a3a : 0x3aff6a);
      K.cyl('dark', 0.3, 0.3, 0.3, 0x40454e, s * 1.7, 2.9, 5.6, PI / 2); K.cyl('glow', 0.24, 0.24, 0.1, 0xfff2d0, s * 1.7, 2.9, 5.8, PI / 2);
    }
    // the mining laser under the chin: rings round a glowing rod
    K.soft('dark', 1.6, 1.3, 4, 0x4c525c, 0, -1.9, 4.6); K.cyl('glow', 0.17, 0.17, 4.6, 0x6affc0, 0, -1.9, 8.2, PI / 2); for (let i = 0; i < 5; i++) K.add('dark', new THREE.TorusGeometry(0.46 - i * 0.04, 0.12, 8, 22), 0x9aa0a8, 0, -1.9, 7 + i * 0.75);
    bell(K, 0, -0.4, -12.4, 1.1, 0xffd070, 2); K.cyl('dark', 0.05, 0.08, 2.6, 0xb0b4ba, 1.2, 3.8, 3.4);
    return { len: 29, wid: 13, jets: [[4.6, 0.6, -13.8, 1.1], [-4.6, 0.6, -13.8, 1.1], [0, -0.4, -12.4, 0.95]], jc: 0xffc860, guns: [[0, -1.9, 10.8]], eye: [0, 1.7, 6.6], beam: true };
  };
  /* ---- the space pirates: patched-up black and red raiders with spikes ---- */
  B.pirate = K => {
    const body = dense([{ z: 9, w: 0.2, t: 0.12, b: 0.12, n: 1.6 }, { z: 5, w: 1.1, t: 0.6, b: 0.5, n: 1.7 }, { z: 0, w: 1.8, t: 1.1, b: 0.8, n: 1.8 }, { z: -5, w: 1.9, t: 1.0, b: 0.8, n: 2 }, { z: -7, w: 1.5, t: 0.8, b: 0.7, n: 2 }], 4);
    K.add('dark', loft(body, 26), (x, y, z) => hash(Math.floor(z * 0.8), Math.floor(x * 1.2)) > 0.86 ? 0x7a4a30 : 0x3c3f46); K.add('hull', patch(body, 3, -5.4, 66, 114, 0.05), 0xd02a2a); K.add('glow', patch(body, 5.2, 3.2, 40, 140, 0.05), 0xff3a1a);
    for (const s of [-1, 1]){ const w = wing([{ x: 1.4, y: 0, z: 1, c: 7, th: 0.6 }, { x: 5.4, y: 0.7, z: -2.6, c: 3, th: 0.3 }, { x: 7.8, y: -1.2, z: 1.6, c: 1.4, th: 0.12 }]); K.add('dark', s > 0 ? w : mirrorX(w), (x, y, z) => Math.abs(Math.abs(x) - 4) < 0.7 ? 0xd02a2a : 0x4a4d55);
      const sp = new THREE.ConeGeometry(0.16, 3.6, 8); K.add('hull', sp, 0xc8ccd2, s * 7.8, -1.2, 2.6, PI / 2); K.add('hull', new THREE.ConeGeometry(0.12, 1.8, 8), 0xc8ccd2, s * 1.4, 1.2, -3, 0.5, 0, -s * 0.5); K.cyl('dark', 0.14, 0.16, 2.8, 0x2a2c31, s * 3, -0.4, 2, PI / 2); bell(K, s * 1.1, 0, -8.2, 0.9, 0xff5a3a); }
    return { len: 17, wid: 16, jets: [[1.1, 0, -8.2, 0.8], [-1.1, 0, -8.2, 0.8]], jc: 0xff4a2a, guns: [[3, -0.4, 3.6], [-3, -0.4, 3.6]] };
  };
  const cache = {};
  function makeShip(kind, col){
    if (!cache[kind]){ const K = new Kit(), d = B[kind](K), G = K.build(mats(0xffffff)); cache[kind] = { geos: G.children.map(m => [m.name, m.geometry]), d }; }
    const { geos, d } = cache[kind], M = mats(col ?? 0xffffff), g = new THREE.Group(); for (const [n, geo] of geos){ const m = new THREE.Mesh(geo, M[n]); m.name = n; m.castShadow = n !== 'glow'; g.add(m); }
    const jets = d.jets.map(([x, y, z, r]) => { const j = jet(r, d.jc); j.position.set(x, y, z); g.add(j); return j; });
    g.userData = Object.assign({ jets, paint: M.paint, kind, jc: d.jc }, d, { jets }); setJets(g, 0); return g;
  }
  /** k: 0 = engines ticking over, 1 = full push, 2 = warp */
  function setJets(g, k){ for (const j of g.userData.jets){ const l = j.r * (1.2 + k * 8) * (0.9 + Math.random() * 0.2); j.cone.scale.set(j.r * (0.85 + k * 0.1), j.r * (0.85 + k * 0.1), l); j.halo.scale.setScalar(j.r * (2 + k * 1.6)); } }
  const jetTick = t => { for (const k in jetMats) jetMats[k].uniforms.uT.value = t; };

  /* ---- friendly aliens: a soft round body, big shiny eyes, two feelers with glowing tips; arms and legs can move ---- */
  function makeAlien(col = 0x6ad87a, sc = 1){
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xc8c8c8, roughness: 0.55, metalness: 0.02, envMap: game.envMap, envMapIntensity: 0.35 }), gl = shared ? shared.glow : mats(0).glow, c = new THREE.Color(col), lite = c.clone().lerp(new THREE.Color(0xffffff), 0.45).getHex(), dk = c.clone().multiplyScalar(0.72).getHex();
    const g = new THREE.Group(), part = (f, x, y, z) => { const K = new Kit(); f(K); const p = K.build({ m, g: gl, e: eyeM() }); p.position.set(x, y, z); g.add(p); return p; };
    const spots = (x, y, z) => hash(Math.floor(x * 9), Math.floor(y * 9), Math.floor(z * 9)) > 0.88 ? dk : z > 0.09 && y < 0.72 && Math.abs(x) < 0.13 ? lite : col;
    part(K => { K.add('m', loft(dense([{ z: 0.32, w: 0.1, t: 0.09, b: 0.09 }, { z: 0.42, w: 0.2, t: 0.17, b: 0.16 }, { z: 0.6, w: 0.21, t: 0.18, b: 0.17 }, { z: 0.8, w: 0.12, t: 0.1, b: 0.1 }, { z: 0.86, w: 0.08, t: 0.07, b: 0.07 }], 4), 24).rotateX(-PI / 2), spots); K.add('m', new THREE.TorusGeometry(0.115, 0.03, 8, 22).rotateX(PI / 2), 0xf2d060, 0, 0.8, 0); K.ball('g', 0.035, 0x5ef2ff, 0, 0.77, 0.12); }, 0, 0, 0);
    const head = part(K => { K.add('m', new THREE.SphereGeometry(0.27, 30, 22).scale(1.12, 0.86, 0.95), (x, y, z) => y > 0.12 && hash(Math.floor(x * 14), Math.floor(z * 14)) > 0.8 ? dk : col, 0, 0.2, 0);
      for (const s of [-1, 1]){ K.add('e', new THREE.SphereGeometry(0.1, 20, 16).scale(0.85, 1.15, 0.55), 0x0a0c14, s * 0.115, 0.22, 0.2, -0.1, s * 0.4, s * -0.18); K.ball('g', 0.02, 0xffffff, s * 0.1 + 0.02, 0.275, 0.265); K.tube('m', [[s * 0.1, 0.4, 0], [s * 0.15, 0.52, -0.02], [s * 0.23, 0.6, 0.03]], 0.014, dk); K.ball('g', 0.034, 0x8affc8, s * 0.235, 0.61, 0.03); K.ball('m', 0.05, lite, s * 0.2, 0.12, 0.18, 1, 0.6, 0.5); }
      K.tube('m', [[-0.06, 0.085, 0.235], [0, 0.065, 0.25], [0.06, 0.085, 0.235]], 0.011, 0x3a1a2a); }, 0, 0.84, 0);
    const limb = (s, arm) => part(K => { if (arm){ K.tube('m', [[0, 0, 0], [s * 0.05, -0.13, 0.01], [s * 0.04, -0.28, 0.04]], 0.036, col); for (let k = -1; k < 2; k++) K.tube('m', [[s * 0.04, -0.28, 0.04], [s * 0.04 + k * 0.03, -0.33, 0.06], [s * 0.04 + k * 0.035, -0.36, 0.07]], 0.016, lite); } else { K.cyl('m', 0.055, 0.045, 0.28, col, 0, -0.14, 0); K.ball('m', 0.075, dk, 0, -0.28, 0.04, 0.9, 0.6, 1.5); } }, s * (arm ? 0.17 : 0.09), arm ? 0.68 : 0.34, 0);
    const legs = [limb(-1), limb(1)], arms = [limb(-1, 1), limb(1, 1)]; g.scale.setScalar(sc); g.userData = { legs, arms, head, seed: Math.random() * 50 }; return g;
  }
  let _eye = null; const eyeM = () => _eye || (_eye = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.3, envMap: game.envMap, envMapIntensity: 1.5 }));
  function poseAlien(g, t, walk = 0, wave){ const u = g.userData, q = t + u.seed, s = Math.sin(q * 9); u.legs[0].rotation.x = s * 0.6 * walk; u.legs[1].rotation.x = -s * 0.6 * walk; u.arms[0].rotation.x = -s * 0.5 * walk; u.arms[1].rotation.x = s * 0.5 * walk; u.arms[0].rotation.z = -0.15 - Math.sin(q * 1.6) * 0.06; u.arms[1].rotation.z = wave ? 2.5 + Math.sin(q * 8) * 0.35 : 0.15 + Math.sin(q * 1.6) * 0.06; u.head.rotation.z = Math.sin(q * 1.1) * 0.1; u.head.rotation.y = Math.sin(q * 0.6) * 0.3 * (1 - walk); u.head.position.y = 0.84 + Math.abs(s) * 0.02 * walk; }

  /* ---- Zibu's flying saucer ---- */
  function makeSaucer(){
    const K = new Kit(), st = (x, y, z) => (Math.floor(Math.atan2(z, x) / PI * 12) & 1) ? 0xaab2c4 : 0xc6cddb, lz = p => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), 48); return outward(g); };
    K.add('hull', lz([[0.01, -3], [2.4, -2.9], [5, -2.2], [10.4, -0.5], [11.4, 0], [10.4, 0.45], [6.4, 1.7], [4.2, 2.3], [3.9, 2.35]]), st); K.add('dark', new THREE.TorusGeometry(11.2, 0.34, 10, 64).rotateX(PI / 2), 0x5a6072, 0, 0, 0); K.add('dark', new THREE.TorusGeometry(4.0, 0.28, 10, 44).rotateX(PI / 2), 0x5a6072, 0, 2.3, 0);
    for (let i = 0; i < 24; i++){ const a = i / 24 * PI * 2; K.ball('glow', 0.38, [0x5affb0, 0xff7ad8, 0x5ac8ff][i % 3], Math.cos(a) * 9.2, 0.86, Math.sin(a) * 9.2, 1, 0.5, 1); } K.add('glow', new THREE.TorusGeometry(3.4, 0.3, 8, 40).rotateX(PI / 2), 0x8affc8, 0, -2.75, 0); K.add('glow', new THREE.CircleGeometry(2, 30).rotateX(PI / 2), 0x4affa0, 0, -3.05, 0);
    const g = K.build(mats(0xffffff)), dome = new THREE.Mesh(new THREE.SphereGeometry(3.9, 36, 16, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8fff0, transparent: true, opacity: 0.2, metalness: 0.6, roughness: 0.04, envMap: game.envMap, depthWrite: false })); dome.position.y = 2.35; g.add(dome); return g;
  }
  /* ---- the astronaut: white suit, gold visor, backpack; legs and arms move like the game's people ---- */
  function makeAstro(){
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xb4b8bc, roughness: 0.8, metalness: 0.05, envMap: game.envMap, envMapIntensity: 0.4 }), v = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 1, envMap: game.envMap, envMapIntensity: 1.5 }), gl = mats(0).glow, W = 0xeef0f2, GR = 0x8a9098, OR = 0xff7a2a, g = new THREE.Group();
    const part = (f, x, y, z, to = g) => { const K = new Kit(); f(K); const p = K.build({ m, v, g: gl }); p.position.set(x, y, z); to.add(p); return p; };
    part(K => { K.add('m', loft(dense([{ z: 0.86, w: 0.2, t: 0.15, b: 0.16, n: 2.6 }, { z: 1.0, w: 0.21, t: 0.16, b: 0.16, n: 2.6 }, { z: 1.3, w: 0.26, t: 0.18, b: 0.17, n: 2.8 }, { z: 1.46, w: 0.22, t: 0.16, b: 0.15, n: 2.6 }, { z: 1.54, w: 0.13, t: 0.13, b: 0.13 }], 4), 26).rotateX(-PI / 2), (x, y) => Math.abs(y - 1.0) < 0.022 ? GR : W);
      K.soft('m', 0.44, 0.62, 0.22, 0xdcdfe3, 0, 1.24, -0.25); K.soft('m', 0.26, 0.16, 0.1, GR, 0, 1.28, 0.19); for (let i = 0; i < 4; i++) K.ball('g', 0.014, [0xff5a4a, 0x5aff8a, 0x5ac8ff, 0xffd040][i], -0.08 + i * 0.053, 1.29, 0.245); K.tube('m', [[0.1, 1.24, 0.2], [0.28, 1.12, 0.14], [0.24, 1.14, -0.2]], 0.022, GR); K.box('m', 0.12, 0.08, 0.02, OR, 0.15, 1.4, 0.165, -0.15); }, 0, 0, 0);
    const head = part(K => { K.ball('m', 0.2, W, 0, 0.14, 0, 1, 1.05, 1); K.add('v', new THREE.SphereGeometry(0.185, 26, 18).scale(0.9, 0.78, 0.75), 0xffc860, 0, 0.15, 0.075); K.add('m', new THREE.TorusGeometry(0.15, 0.03, 8, 24).rotateX(PI / 2), GR, 0, -0.02, 0); for (const s of [-1, 1]){ K.box('m', 0.045, 0.06, 0.1, GR, s * 0.2, 0.2, 0.03); K.ball('g', 0.022, 0xfff2d0, s * 0.2, 0.2, 0.09); } }, 0, 1.55, 0);
    const limb = (s, arm) => { const a = part(K => { K.ball('m', arm ? 0.1 : 0.115, W, 0, 0, 0); K.cyl('m', arm ? 0.088 : 0.108, arm ? 0.078 : 0.095, arm ? 0.3 : 0.42, W, 0, arm ? -0.16 : -0.21, 0); K.cyl('m', arm ? 0.09 : 0.112, arm ? 0.09 : 0.112, 0.05, arm ? OR : GR, 0, arm ? -0.12 : -0.14, 0); }, s * (arm ? 0.32 : 0.115), arm ? 1.42 : 0.88, 0);
      const k = part(K => { K.ball('m', arm ? 0.08 : 0.098, 0xd8dbe0, 0, 0, 0); K.cyl('m', arm ? 0.078 : 0.092, arm ? 0.07 : 0.088, arm ? 0.26 : 0.36, W, 0, arm ? -0.14 : -0.19, 0); if (arm){ K.cyl('m', 0.08, 0.08, 0.035, GR, 0, -0.27, 0); K.ball('m', 0.075, GR, 0, -0.34, 0.01, 0.8, 1.1, 0.9); } else K.soft('m', 0.2, 0.13, 0.34, GR, 0, -0.4, 0.04); }, 0, arm ? -0.31 : -0.42, 0, a); a.userData.knee = k; return a; };
    const legs = [limb(-1), limb(1)], arms = [limb(-1, 1), limb(1, 1)], root = g; g.userData = { legs, arms, head, spine: null, root: new THREE.Object3D(), seed: 1 }; return g;
  }
  return { makeShip, setJets, jetTick, makeAlien, poseAlien, makeSaucer, makeAstro, mats, skin, jet };
}
