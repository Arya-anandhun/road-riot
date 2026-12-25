// @ts-nocheck — same style as ./shapes.ts
import { wing, mirrorX, canvasTex } from './shapes';

/* ================= the Road Riot rocket =================
   A two-stage rocket that lands on its tail: a painted tank with weld lines, rivets and soot, a black ring between the
   stages, steering grids that fold out, nine engine bells, landing legs with gas struts that fold up along the body, and a
   crew capsule with windows and little steering jets. Feet at y = 0, nose tip at about 32 m.
   userData.flame is the engine fire (stretch it with scale.y), userData.legs(k) folds the legs (0 = standing, 1 = folded),
   userData.grids(k) opens the steering grids (1 = open). The shapes are made once and shared by every copy. */
export function rocketKit(X){
  const { GFX_HIGH, HDR, game, paintGeo, mergeColored, V2 } = X, HI = !!GFX_HIGH, PI = Math.PI;
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  const G = (geo, hex, x, y, z, rx, ry, rz) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M.compose(P.set(x || 0, y || 0, z || 0), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), S1)); return paintGeo(g, hex); };
  const cyl = (a, b, h, n = 14, open) => new THREE.CylinderGeometry(a, b, h, n, 1, !!open), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), lathe = (p, n) => new THREE.LatheGeometry(p.map(([r, y]) => V2(r, y)), n || (HI ? 48 : 28));
  // a rod from a to b
  const rod = (a, b, r, hex) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return paintGeo(g.toNonIndexed(), hex); };

  /* ---- the painted skin, y 3.4 to 32.3 ---- */
  const Y0 = 3.4, Y1 = 32.3, prof = [[2.02, 3.4], [2.2, 3.55], [2.2, 21.6], [2.2, 24.4], [2.17, 25.2], [2.02, 26.6], [1.78, 28], [1.44, 29.4], [1.0, 30.7], [0.6, 31.6], [0.3, 32.1], [0.0, 32.3]];
  const skinG = lathe(prof); { const p = skinG.attributes.position, u = skinG.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) - Y0) / (Y1 - Y0)); }
  const W = HI ? 1024 : 512, H = HI ? 2048 : 1024, y = v => (1 - (v - Y0) / (Y1 - Y0)) * H, k = W / 1024;
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const rings = [5.2, 7.4, 9.6, 11.8, 14, 16.2, 18.4, 20.6, 24.9, 26.4, 28.2, 29.8];
  const paint = bump => g => {
    sd = 9; g.fillStyle = bump ? '#808080' : '#dfe2e6'; g.fillRect(0, 0, W, H);
    if (!bump){
      for (let i = 0; i < 150; i++){ const a = Math.floor(rnd() * 16) * W / 16, b = y(Y0 + rnd() * 21); g.fillStyle = rnd() < 0.5 ? `rgba(90,96,108,${rnd() * 0.06})` : `rgba(255,255,255,${rnd() * 0.14})`; g.fillRect(a, b, W / 16, H * 0.076); }
      // black: the ring between the stages, the bottom, and a chequer for the tracking cameras
      g.fillStyle = '#17181c'; g.fillRect(0, y(24.4), W, y(21.6) - y(24.4)); g.fillRect(0, y(4.5), W, H); for (let i = 0; i < 8; i++) g.fillRect(i * W / 8, i % 2 ? y(20.6) : y(19.7), W / 8, y(19.7) - y(20.6));
      g.fillStyle = '#ff4fa3'; g.fillRect(0, y(24.75), W, y(24.55) - y(24.75)); g.fillStyle = '#38bcd0'; g.fillRect(0, y(24.95), W, y(24.85) - y(24.95));
      // the name down two sides
      g.fillStyle = '#17181c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(190 * k)}px Teko, "Arial Narrow", sans-serif`; for (const u of [0.125, 0.625]){ g.save(); g.translate(W * u, y(12.8)); g.scale(1, (H / (Y1 - Y0)) / (W / (2 * PI * 2.2))); g.rotate(-PI / 2); g.fillText('ROAD RIOT', 0, 14 * k); g.restore(); }
      // soot from earlier landings: dark at the bottom, thin streaks higher up
      const s = g.createLinearGradient(0, y(12), 0, y(4)); s.addColorStop(0, 'rgba(40,36,34,0)'); s.addColorStop(1, 'rgba(40,36,34,.6)'); g.fillStyle = s; g.fillRect(0, y(12), W, y(4) - y(12));
      for (let i = 0; i < 260; i++){ const l = (0.6 + rnd() * 5) * H / 29, b = y(4.4 + rnd() * rnd() * 14); g.fillStyle = `rgba(44,40,38,${0.02 + rnd() * 0.06})`; g.fillRect(rnd() * W, b - l, (1 + rnd() * 7) * k, l); }
    }
    g.lineWidth = Math.max(1, 2 * k); g.strokeStyle = bump ? '#3c3c3c' : 'rgba(60,66,78,.5)'; for (const v of rings){ g.beginPath(); g.moveTo(0, y(v)); g.lineTo(W, y(v)); g.stroke(); }
    for (let i = 0; i < 8; i++){ g.beginPath(); g.moveTo(i * W / 8, y(24.4)); g.lineTo(i * W / 8, y(31)); g.stroke(); }
    g.fillStyle = bump ? '#b4b4b4' : 'rgba(60,66,78,.4)'; for (const v of rings) for (let i = 0; i < 180; i++) for (const o of [-7, 7]) g.fillRect(i * W / 180, y(v) + o * k, 2 * k, 2 * k);
    // hatches
    for (const [u, v, w, h] of [[0.3, 6.3, 60, 80], [0.8, 8.6, 50, 50], [0.42, 22.9, 70, 70], [0.9, 25.7, 60, 60], [0.25, 15.1, 40, 60]]) g.strokeRect(W * u, y(v), w * k, h * k);
  };
  const map = canvasTex(W, H, paint(false)), bump = canvasTex(W / 2, H / 2, g => { g.scale(0.5, 0.5); paint(true)(g); });
  const skin = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1, metalness: 0.15, roughness: 0.42, clearcoat: HI ? 0.35 : 0, clearcoatRoughness: 0.3, envMap: game.envMap, envMapIntensity: 0.9 });
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.42, envMap: game.envMap, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1016, metalness: 0.9, roughness: 0.05, envMap: game.envMap, envMapIntensity: 1.6 });

  /* ---- everything that does not move ---- */
  const dk = 0x1f2126, st = 0x8d939c, wh = 0xdadde2, parts = [];
  const bell = lathe([[0.17, 0], [0.13, -0.18], [0.22, -0.42], [0.36, -0.8], [0.45, -1.2], [0.49, -1.5], [0.47, -1.5], [0.42, -1.18], [0.1, -0.2]], 26);
  for (let i = 0; i < 9; i++){ const a = i / 8 * PI * 2 + PI / 8, r = i === 8 ? 0 : 1.38, x = Math.cos(a) * r, z = Math.sin(a) * r;
    parts.push(G(bell, 0x5a4c44, x, 3.1, z), G(cyl(0.2, 0.2, 0.5, 12), st, x, 3.25, z)); for (const v of [-0.5, -0.8, -1.1, -1.4]) parts.push(G(new THREE.TorusGeometry(0.2 + (-v) * 0.205, 0.014, 5, 24).rotateX(PI / 2), 0x7a6a60, x, 3.1 + v, z)); }
  parts.push(G(lathe([[0, 3.15], [1.95, 3.15], [2.06, 3.42]], 40), dk)); for (let i = 0; i < 8; i++){ const a = i / 8 * PI * 2; parts.push(G(box(1.9, 0.4, 0.06), dk, Math.cos(a) * 1.0, 3.0, Math.sin(a) * 1.0, 0, -a)); }
  // pipes and cable covers up the side, camera pods, steering jets, a hatch frame with a handle
  for (const a of [0.35, PI + 0.35]){ const c = Math.cos(a), s = Math.sin(a); parts.push(G(box(0.16, 17.2, 0.3), wh, c * 2.25, 12.9, s * 2.25, 0, -a), G(cyl(0.05, 0.05, 17.4, 8), st, Math.cos(a + 0.13) * 2.25, 12.9, Math.sin(a + 0.13) * 2.25)); for (let v = 5; v < 21; v += 1.6) parts.push(G(box(0.2, 0.08, 0.62), st, c * 2.25, v, s * 2.25, 0, -a)); }
  for (let i = 0; i < 4; i++){ const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); parts.push(G(box(0.14, 0.5, 0.5), wh, c * 2.2, 25.4, s * 2.2, 0, -a)); for (const o of [-0.13, 0.13]) parts.push(G(cyl(0.05, 0.08, 0.14, 12), dk, c * 2.3 - s * o, 25.4, s * 2.3 + c * o, 0, -a, PI / 2)); }
  parts.push(G(new THREE.TorusGeometry(2.21, 0.05, 6, 56).rotateX(PI / 2), st, 0, 24.42, 0), G(new THREE.TorusGeometry(2.21, 0.05, 6, 56).rotateX(PI / 2), st, 0, 21.58, 0), G(cyl(0.02, 0.05, 0.9, 8), st, 0, 32.6, 0));
  // four small swept fins in the rocket's own pink
  const finG = wing([{ x: 1.9, y: 0, z: 1.5, c: 2.6, th: 0.2 }, { x: 3.2, y: 0, z: 0.3, c: 1.3, th: 0.09 }, { x: 3.3, y: 0, z: 0.15, c: 1.05, th: 0.04 }]).rotateX(-PI / 2); for (let i = 0; i < 4; i++) parts.push(G(finG, i % 2 ? 0xc93a7e : 0xc93a7e, 0, 7.4, 0, 0, i * PI / 2, 0));
  const fixedG = mergeColored(parts);
  // capsule windows (with frames)
  const winG = [], frameG = []; for (const a of [-0.62, -0.2, 0.2, 0.62, PI]){ const r = 1.98, c = Math.sin(a), s = Math.cos(a), t = [c * r, 26.75, s * r]; const w = new THREE.CircleGeometry(0.27, 24); w.scale(0.8, 1.15, 1); winG.push(G(w, 0xffffff, t[0] * 1.022, t[1], t[2] * 1.022, 0, a, 0)); const f = new THREE.TorusGeometry(0.29, 0.05, 8, 26); f.scale(0.8, 1.15, 1); frameG.push(G(f, st, t[0] * 1.012, t[1], t[2] * 1.012, 0, a, 0)); }
  const winM = mergeColored(winG), frameM = mergeColored(frameG);
  /* ---- a landing leg, hinge at (0,0,0), pointing out along +x and down ---- */
  const legG = mergeColored([rod([0, 0, 0.42], [1.95, -3.35, 0.06], 0.1, dk), rod([0, 0, -0.42], [1.95, -3.35, -0.06], 0.1, dk), rod([0.62, -1.08, 0.3], [0.62, -1.08, -0.3], 0.05, dk), rod([1.2, -2.06, 0.2], [1.2, -2.06, -0.2], 0.05, dk), rod([0.02, 1.7, 0], [0.9, -0.5, 0], 0.13, st), rod([0.5, 0.5, 0], [1.75, -3.0, 0], 0.075, 0xd8dbe0), G(cyl(0.16, 0.5, 0.2, 18), dk, 2.0, -3.4, 0), G(cyl(0.5, 0.54, 0.08, 20), st, 2.0, -3.52, 0), G(box(0.09, 2.6, 0.8), wh, 0.78, -1.08, 0, 0, 0, 0.527)]);
  /* ---- a steering grid, hinge at (0,0,0), folded flat along the body (open = sticking out) ---- */
  const gp = [G(box(0.1, 0.1, 0.3), st, 0, 0, 0)]; for (const o of [-0.5, 0.5]) gp.push(G(box(0.14, 1.3, 0.04), dk, 0, 0.85, o)); for (const v of [0.2, 1.5]) gp.push(G(box(0.14, 0.04, 1.04), dk, 0, v, 0)); for (let i = -3; i < 7; i++) for (const s of [-1, 1]){ const c = 0.2 + i * 0.2 + 0.1; if (c < 0.2 || c > 1.5) continue; gp.push(G(box(0.12, 0.018, 1.02), st, 0, Math.min(1.42, Math.max(0.28, c)), 0, 0, 0, 0)); if (Math.abs(i) < 4) gp.push(G(box(0.12, 1.28, 0.018), st, 0, 0.85, i * 0.145 * s)); }
  const gridG = mergeColored(gp);

  /* ---- fire: white-hot at the bells, orange further down, with bright knots (shock diamonds) and a ragged edge ---- */
  const uT = { value: 0 }, plume = (r0, r1, len, hot) => {
    const g = new THREE.CylinderGeometry(r0, r1, len, 28, 24, true); g.translate(0, -len / 2, 0);
    return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT, uH: { value: HDR }, uHot: { value: hot } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uT, uHot; varying float vD, vF; varying vec3 vP; void main(){ vD = 1.0 - uv.y; vP = position; vec3 q = position; float a = uv.x * 6.2832; q.xz *= 1.0 + vD * 0.16 * (sin(a * 3.0 + uT * 23.0 + vD * 9.0) + sin(a * 5.0 - uT * 31.0)) * (1.0 - uHot * 0.7); vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(q, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uT, uH, uHot; varying float vD, vF; varying vec3 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float a = atan(vP.z, vP.x); float t = n(vec2(a * 2.5 + 20.0, vD * 7.0 - uT * 11.0)) * 0.6 + n(vec2(a * 6.0 + 50.0, vD * 18.0 - uT * 24.0)) * 0.4;
          float d = pow(0.5 + 0.5 * cos(vD * 40.0), 6.0) * (1.0 - smoothstep(0.1, 0.65, vD)); float k = (1.0 - smoothstep(0.25 + t * 0.35, 1.0, vD)) * smoothstep(0.0, 0.5, vF) * (0.55 + 0.6 * t);
          vec3 c = mix(vec3(1.0, 0.9, 0.7), mix(vec3(1.0, 0.52, 0.16), vec3(0.85, 0.2, 0.05), smoothstep(0.4, 1.0, vD)), smoothstep(0.0, 0.45, vD) * (1.0 - uHot * 0.55)); c += vec3(0.6, 0.55, 0.5) * d * uHot;
          gl_FragColor = vec4(c * uH * (0.75 + uHot * 0.5), k * (0.7 + 0.3 * uHot)); }` })); };

  return function make(){
    const g = new THREE.Group(), add = (geo, mat, par, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; m.receiveShadow = true; (par || g).add(m); return m; };
    add(skinG, skin); add(fixedG, vc); add(winM, glass, g, false); add(frameM, vc, g, false);
    const legs = [], grids = [];
    for (let i = 0; i < 4; i++){ const a = i * PI / 2, o = new THREE.Group(), l = new THREE.Group(); o.rotation.y = a; l.position.set(1.95, 3.6, 0); o.add(l); g.add(o); add(legG, vc, l); legs.push(l);
      const p = new THREE.Group(), q = new THREE.Group(); p.rotation.y = a + PI / 4; q.position.set(2.28, 22.2, 0); p.add(q); g.add(p); add(gridG, vc, q); grids.push(q); }
    const flame = new THREE.Group(); flame.visible = false; flame.position.y = 1.75; g.add(flame);
    const core = plume(1.35, 0.35, 11, 1), outer = plume(1.75, 2.3, 21, 0); core.onBeforeRender = () => { uT.value = game.time % 1000; }; flame.add(outer, core); core.renderOrder = 3; outer.renderOrder = 2; core.frustumCulled = outer.frustumCulled = false;
    const ud = g.userData; ud.flame = flame; ud.legK = 0; ud.gridK = 0;
    ud.legs = v => { ud.legK = v; for (const l of legs){ l.rotation.z = v * (PI - 0.53); l.position.x = 1.95 + v * 0.46; } };
    ud.grids = v => { ud.gridK = v; for (const q of grids) q.rotation.z = -v * PI / 2; };
    return g;
  };
}
