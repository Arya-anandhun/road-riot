// @ts-nocheck — same style as ./index.ts
import { canvasTex } from '../../vehicles/aircraft/shapes';
import { legUp, LOCK } from './gear';

/* ================= the cockpits: Storm Hawk jet and space rocket =================
   Everything is in metres with the pilot's eye at 0,0,0 looking along -z. Small parts are melted together into a few big
   meshes, so hundreds of switches cost only a handful of draws. The cockpit has its own light: sun with the shadow of the
   canopy frame and dashboard hood, sky light, and soft lamps at night. It never uses the scene's lights, so it looks the
   same on Earth and in space. It is also drawn in the nearest thin slice of the depth range, so the world can never poke
   through it, however close the camera sits. */
export function cockpitKit({ HI, HDR, HUDG, LG, game, keys, clamp, SOUND, AIRPORTS, planes, drawJetHUD }){
  const PI = Math.PI, V3 = THREE.Vector3, M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new V3(s, s, s) : new V3(...s));
  const FONT = '"Chakra Petch", monospace', rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  let sd = 4711; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const NEAR = 'float d = gl_Position.w; gl_Position.z = -0.998 * d + 0.002 * (6.04 * d - 0.48) / 5.96;';   // 4 cm to 6 m, squeezed into the front of the depth range
  const flat = c => { const t = new THREE.DataTexture(new Uint8Array([c, c, c, 255]), 1, 1); t.needsUpdate = true; return t; }, WHITE = flat(255), BLACK = flat(0);

  /* ---- light and materials ---- */
  const light = () => ({ uSunD: { value: new V3(0, 1, 0) }, uSunC: { value: new THREE.Color(0, 0, 0) }, uAmb: { value: new THREE.Color(1, 1, 1) }, uFlood: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uJet: { value: 0 }, uBoxA: { value: new THREE.Vector4() }, uBoxB: { value: new THREE.Vector4() }, uInv: { value: new THREE.Matrix4() } });
  const cabinMat = (LT, map, glow, cut, out) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...LT, map: { value: map || WHITE }, eMap: { value: glow || BLACK }, uCut: { value: cut ? 0.5 : -1 }, uOut: { value: out ? 1 : 0 } },
    vertexShader: `attribute vec4 aC; varying vec4 vC; varying vec3 vN, vP; varying vec2 vU;
      void main(){ vC = aC; vU = uv; vN = mat3(modelMatrix) * normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${NEAR} }`,
    fragmentShader: `uniform mat4 uInv; uniform vec3 uSunD, uSunC, uAmb, uFlood; uniform float uGlow, uJet, uCut, uOut; uniform vec4 uBoxA, uBoxB; uniform sampler2D map, eMap; varying vec4 vC; varying vec3 vN, vP; varying vec2 vU;
      void main(){
        vec4 t = texture2D(map, vU); if (t.a < uCut) discard;
        vec3 E = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, E) < 0.0) N = -N;
        vec3 base = t.rgb * vC.rgb; float sh = 1.0, fk = 1.0, low = 0.62, fill = 0.0;
        if (uJet > 2.5){
          // on the airliner's flight deck: follow the light back to the sun through the two big front windows and the side windows, past the posts and the hood
          vec3 p = (uInv * vec4(vP, 1.0)).xyz - vec3(0.5, 0.0, 0.0), s = normalize(mat3(uInv) * uSunD); float sx = abs(s.x) < 0.02 ? 0.02 : s.x, den = s.z - 0.655 * s.y;
          float tx = (sign(sx) * 1.08 - p.x) / sx, ty = s.y > 0.02 ? (0.38 - p.y) / s.y : 1000.0, tz = den < -0.02 ? (-1.156 + 0.3 * abs(p.x) - p.z + 0.655 * p.y) / den : 1000.0, t0 = min(tx, min(ty, tz));
          if (t0 > 0.0){ vec3 q = p + s * t0; float ax = abs(q.x);
            if (t0 == ty) sh = 0.0;
            else if (t0 == tx) sh = smoothstep(-0.2, -0.17, q.y) * (1.0 - smoothstep(0.32, 0.35, q.y)) * smoothstep(0.03, 0.05, abs(q.z + 0.3)) * (1.0 - smoothstep(0.17, 0.2, q.z)) * smoothstep(-0.98, -0.95, q.z);
            else sh = smoothstep(-0.21, -0.18, q.y) * (1.0 - smoothstep(0.32, 0.35, q.y)) * smoothstep(0.02, 0.04, ax) * smoothstep(0.02, 0.04, abs(ax - 0.94)); }
          if (p.y < -0.225 && s.y > 0.02){ vec3 q = p + s * ((-0.215 - p.y) / s.y); sh *= 1.0 - (1.0 - smoothstep(-0.66, -0.63, q.z)) * step(p.z, -0.63); }
          low = 0.8; vec3 n = mat3(uInv) * N; fill = (0.1 + 0.33 * max(dot(n, vec3(-0.28, 0.5, 0.82)), 0.0)) * smoothstep(-0.2, -0.27, p.y) * (0.35 + 0.65 * smoothstep(-1.0, -0.5, p.y));   // daylight from the windows that bounces back onto the dashboard under the hood
          fk = 0.22 + 1.05 * exp(-max(0.0, -0.24 - p.y) * 4.5) * (1.0 - smoothstep(-0.7, -0.1, p.z)) + 0.12 * smoothstep(-0.5, 0.4, p.y);   // at night: a row of small lamps under the hood, and a weak one overhead
        } else if (uJet > 1.5){
          // in a car: follow the light back to the sun. It gets in through the windscreen and side windows, not through the roof, doors or posts
          vec3 p = (uInv * vec4(vP, 1.0)).xyz, s = normalize(mat3(uInv) * uSunD); float sx = abs(s.x) < 0.02 ? 0.02 : s.x, sz = abs(s.z) < 0.02 ? 0.02 : s.z;
          float tx = ((sx > 0.0 ? uBoxA.y : -uBoxA.x) - p.x) / sx, ty = s.y > 0.02 ? (uBoxA.z - p.y) / s.y : 1000.0, tz = ((sz < 0.0 ? -uBoxB.x : uBoxB.y) - p.z) / sz, t0 = min(tx, min(ty, tz));
          if (t0 > 0.0){ vec3 q = p + s * t0;
            if (uBoxB.w > 1.5) sh = t0 == ty || sz > 0.0 && t0 == tz ? 0.0 : t0 == tx ? smoothstep(uBoxA.w - 0.02, uBoxA.w + 0.02, q.y) * (1.0 - smoothstep(uBoxB.z - 0.04, uBoxB.z, q.z)) : smoothstep(uBoxA.w - 0.02, uBoxA.w + 0.02, q.y) * (1.0 - smoothstep(0.38, 0.42, q.y)) * smoothstep(0.012, 0.022, abs(q.x + 0.55));   // a lorry: solid roof and back wall, upright glass with a post in the middle
            else if (t0 == ty) sh = 1.0 - smoothstep(-0.52, -0.45, q.z);
            else if (t0 == tx) sh = smoothstep(uBoxA.w - 0.02, uBoxA.w + 0.02, q.y) * smoothstep(0.03, 0.06, abs(q.z - uBoxB.z));
            else sh = smoothstep(-0.23, -0.19, q.y); }
        } else if (uJet > 0.5){
          // sun shadows worked out from the cockpit's shape: side walls, dashboard hood and the two canopy hoops
          vec3 p = (uInv * vec4(vP, 1.0)).xyz, s = normalize(mat3(uInv) * uSunD); float sx = abs(s.x) < 0.02 ? 0.02 : s.x;
          float side = p.y + s.y * (sign(sx) * 0.66 - p.x) / sx; sh *= smoothstep(-0.24, -0.17, side);
          if (p.y < -0.13 && s.y > 0.02){ vec3 q = p + s * ((-0.14 - p.y) / s.y); sh *= 1.0 - (1.0 - smoothstep(-0.69, -0.64, q.z)) * (1.0 - smoothstep(0.54, 0.6, abs(q.x))) * step(p.z, -0.62); }
          for (int i = 0; i < 2; i++){ float z = i == 0 ? -0.95 : 0.12, k = (z - p.z) / (abs(s.z) < 0.02 ? 0.02 : s.z); if (k > 0.05){ vec2 q = p.xy + s.xy * k - vec2(0.0, -0.2); float r = length(q / vec2(0.66, 0.7)); sh *= 1.0 - 0.9 * smoothstep(0.93, 0.965, r) * (1.0 - smoothstep(1.03, 1.065, r)); } }
        }
        float nl = max(dot(N, uSunD), 0.0) * sh, fr = pow(clamp(1.0 - dot(N, E), 0.0, 1.0), 4.0), sp = pow(max(dot(N, normalize(uSunD + E)), 0.0), 8.0 + vC.a * 90.0) * sh;
        vec3 c = base * (uAmb * (low + (1.0 - low) * N.y + fill) + uSunC * nl + uFlood * fk) + (uSunC * sp * 0.9 + uAmb * fr * 0.35) * vC.a;
        c += texture2D(eMap, vU).rgb * uGlow; gl_FragColor = vec4(c, uOut);   // alpha 0 marks the inside: raindrops, speed lines and AO skip it (uOut 1: a bonnet seen through the wet glass)
        }` });
  // glass: brighter where you look along it, tiny round scratches that light up near the sun, smudges
  const scratch = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < (HI ? 900 : 400); i++){ const x = rnd() * w, y = rnd() * h, a = rnd() * 7, LT = 5 + rnd() * 34; g.strokeStyle = `rgba(255,255,255,${0.08 + rnd() * 0.4})`; g.lineWidth = 0.5 + rnd() * 0.7; for (const ox of [-w, 0]) { g.beginPath(); g.arc(x + ox, y, 40 + rnd() * 200, a, a + LT / 100); g.stroke(); } }
    for (let i = 0; i < 26; i++){ const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.07)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }, true);
  const glassMat = (LT, rep, tint) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...LT, map: { value: scratch }, uRep: { value: rep }, uTint: { value: new THREE.Color(tint) } },
    vertexShader: `varying vec3 vN, vP; varying vec2 vU; void main(){ vU = uv; vN = mat3(modelMatrix) * normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${NEAR} }`,
    fragmentShader: `uniform vec3 uSunD, uSunC, uAmb, uFlood, uTint; uniform float uRep; uniform sampler2D map; varying vec3 vN, vP; varying vec2 vU;
      void main(){ vec3 D = normalize(vP - cameraPosition); float fr = pow(max(1.0 - abs(dot(normalize(vN), D)), 0.0), 3.0), sc = texture2D(map, vU * uRep).r, s = max(dot(D, uSunD), 0.0);
        float glow = pow(s, 28.0) * 0.55 + pow(s, 5.0) * 0.06; vec3 c = uTint * (uAmb * (0.25 + fr) + uFlood * 0.6) + uSunC * glow * (0.12 + sc * 2.4); float a = 0.02 + fr * 0.26 + sc * 0.03 + min(glow * (0.12 + sc * 2.0), 0.6); gl_FragColor = vec4(c / max(a, 0.05) * 0.16 + c * 0.35, clamp(a, 0.0, 0.75)); }` });
  // things that shine by themselves: screens and lamps
  const glowMat = (map, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, fog: false, ...o }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ ${NEAR} }`); if (!o.transparent) s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a = 0.0; }'); }; m.customProgramCacheKey = () => 'cockpitGlow' + (o.transparent ? 'T' : ''); return m; };

  /* ---- melting small parts together ---- */
  function bag(){
    const P = [], N = [], U = [], C = [], v = new V3(), nm = new THREE.Matrix3();
    const B = { add(geo, col, gloss, m, shade = 1){
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = typeof col === 'number' ? rgb(col) : col; m = m || M4(); nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); C.push(c[0] * shade, c[1] * shade, c[2] * shade, gloss || 0); }
      return B; },
    mesh(mat, bake){
      if (bake) for (let i = 0; i < P.length / 3; i++){ const k = bake(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); for (let j = 0; j < 3; j++) C[i * 4 + j] *= typeof k === 'number' ? k : k[j]; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4));
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; } };
    return B;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
  const tube = (pts, r, seg = 24, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, rad);
  // a box with soft edges
  const soft = (w, h, d, r = 0.006) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.quadraticCurveTo(a + r, -b - r, a + r, -b); s.lineTo(a + r, b); s.quadraticCurveTo(a + r, b + r, a, b + r); s.lineTo(-a, b + r); s.quadraticCurveTo(-a - r, b + r, -a - r, b); s.lineTo(-a - r, -b); s.quadraticCurveTo(-a - r, -b - r, -a, -b - r);
    return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - r), bevelEnabled: true, bevelSize: r * 0.35, bevelThickness: r * 0.5, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -d / 2 + r * 0.5); };

  /* ---- instrument panels: a painted picture (plus a second one of what glows) with real 3D switches on top ----
     mods: { x, y, w, h, t: title, k: kind, n, r } in metres from the panel's middle */
  const WORDS = ['MAIN', 'AUX', 'PUMP', 'GEN', 'ANTI ICE', 'NAV', 'TEST', 'ARM', 'L FUEL', 'R FUEL', 'OXY', 'TEMP', 'RADIO', 'VOL', 'DIM', 'BATT', 'APU', 'COOL', 'FLAP', 'BRK', 'GEAR', 'HOOK', 'SEAT', 'FAN'];
  function panel(B, M, w, h, mods, o = {}){
    const ppm = HI ? 1500 : 850, W = Math.min(2048, Math.round(w * ppm)), H = Math.min(2048, Math.round(h * ppm)), sx = W / w, sy = H / h, col = o.col || '#34373c', ink = o.ink || '#d7dcd6', gl = o.glow || '#7dffb4', big = o.big || 1, seed = sd;
    const X = x => (x + w / 2) * sx, Y = y => (h / 2 - y) * sy, put = (geo, c, gloss, x, y, z, rx = 0, ry = 0, rz = 0) => B.add(geo, c, gloss, M.clone().multiply(M4(x, y, z, rx, ry, rz)));
    const each = f => { for (const m of mods){ const n = m.n || 0, r = m.r || 1; for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) f(m, m.x - m.w / 2 + (i + 0.5) * m.w / n, m.y + m.h / 2 - (m.t ? 0.011 : 0) - (j + 0.5) * (m.h - (m.t ? 0.011 : 0)) / r, i + j * n); } };
    const draw = glow => (g) => { sd = seed; if (glow){ g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } else { g.fillStyle = col; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++){ g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 3); }
        for (let i = 0; i < 40; i++){ g.strokeStyle = `rgba(210,215,220,${0.05 + rnd() * 0.14})`; g.lineWidth = 0.7; g.beginPath(); const x = rnd() * W, y = rnd() * H; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 24); g.stroke(); } }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const m of mods){ const x = X(m.x - m.w / 2), y = Y(m.y + m.h / 2), a = m.w * sx, b = m.h * sy;
        if (!glow){ if (m.bg !== null){ g.fillStyle = m.bg || 'rgba(16,18,21,.55)'; g.fillRect(x, y, a, b); } g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.strokeRect(x, y, a, b); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.strokeRect(x + 2, y + 2, a - 4, b - 4);
          for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]){ const cx = x + (i ? a - 7 : 7), cy = y + (j ? b - 7 : 7); g.fillStyle = '#14161a'; g.beginPath(); g.arc(cx, cy, 4.6, 0, 7); g.fill(); g.fillStyle = '#80868e'; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill(); g.strokeStyle = '#25282d'; g.lineWidth = 1.2; const q = rnd() * 3; g.beginPath(); g.moveTo(cx - Math.cos(q) * 3, cy - Math.sin(q) * 3); g.lineTo(cx + Math.cos(q) * 3, cy + Math.sin(q) * 3); g.stroke(); } }
        g.fillStyle = glow ? gl : ink; if (m.t){ g.font = `700 ${Math.round(0.0072 * big * sy)}px ${FONT}`; g.fillText(m.t, x + a / 2, y + 0.007 * sy); }
        if (m.k === 'lcd'){ if (!glow){ g.fillStyle = '#0a1410'; g.fillRect(x + 8, y + b * 0.2, a - 16, b * 0.7); } g.fillStyle = gl; g.font = `600 ${Math.round(b * 0.42)}px ${FONT}`; g.fillText(m.v || '', x + a / 2, y + b * 0.57); }
        if (m.k === 'hazard'){ if (!glow) for (let i = -2; i < a / 14 + 2; i++){ g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.fillStyle = i & 1 ? '#d8a820' : '#16161a'; g.beginPath(); g.moveTo(x + i * 14, y + b); g.lineTo(x + i * 14 + 14, y + b); g.lineTo(x + i * 14 + 26, y); g.lineTo(x + i * 14 + 12, y); g.fill(); g.restore(); } } }
      each((m, x, y, i) => { const cx = X(x), cy = Y(y); g.fillStyle = glow ? gl : ink; g.font = `${big > 1 ? 700 : 600} ${Math.round(0.0052 * big * sy)}px ${FONT}`; const wd = WORDS[Math.floor(rnd() * WORDS.length)];
        if (m.k === 'toggles' || m.k === 'guards'){ g.fillText(m.names ? m.names[i % m.names.length] : wd, cx, cy + 0.0135 * sy); if (!glow){ g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(cx, cy, 0.0075 * sx, 0, 7); g.fill(); } }
        if (m.k === 'knobs'){ if (m.h / (m.r || 1) > 0.03) g.fillText(m.names ? m.names[i % m.names.length] : wd, cx, cy + 0.0165 * sy); g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; for (let q = 0; q < 9; q++){ const A = PI * 0.75 + q / 8 * PI * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(A) * 0.0115 * sx, cy + Math.sin(A) * 0.0115 * sy); g.lineTo(cx + Math.cos(A) * 0.0138 * sx, cy + Math.sin(A) * 0.0138 * sy); g.stroke(); } }
        if (m.k === 'dials'){ const R = Math.min(m.w / m.n, m.h) * 0.42; if (!glow){ g.fillStyle = '#07090b'; g.beginPath(); g.arc(cx, cy, R * sx, 0, 7); g.fill(); } g.strokeStyle = glow ? gl : '#e8ece8'; g.fillStyle = g.strokeStyle; for (let q = 0; q <= 40; q++){ const A = PI * 0.75 + q / 40 * PI * 1.5, LT = q % 5 ? 0.9 : 0.8; g.lineWidth = q % 5 ? 1 : 2.2; g.beginPath(); g.moveTo(cx + Math.cos(A) * R * LT * sx, cy + Math.sin(A) * R * LT * sy); g.lineTo(cx + Math.cos(A) * R * 0.97 * sx, cy + Math.sin(A) * R * 0.97 * sy); g.stroke(); if (!(q % 10)){ g.font = `700 ${Math.round(R * 0.24 * sy)}px ${FONT}`; g.fillText(String(q / 5), cx + Math.cos(A) * R * 0.6 * sx, cy + Math.sin(A) * R * 0.6 * sy); } } g.font = `600 ${Math.round(R * 0.2 * sy)}px ${FONT}`; g.fillText(m.names[i], cx, cy + R * 0.72 * sy); } }); };
    // the 3D pieces
    each((m, x, y, i) => { const q = rnd();
      if (m.k === 'toggles' || m.k === 'guards'){ const up = q < 0.6; put(cyl(0.0052, 0.006, 0.005, 6), 0x8d939b, 0.6, x, y, 0.002, PI / 2); put(cyl(0.0024, 0.0017, 0.019, 7), 0xc9ced4, 0.9, x, y + (up ? 0.005 : -0.005), 0.01, PI / 2 + (up ? -0.55 : 0.55)); put(ball(0.0029, 8, 6), 0xd7dce0, 0.9, x, y + (up ? 0.0098 : -0.0098), 0.0178); if (m.k === 'guards') put(soft(0.017, 0.026, 0.012, 0.003), 0xb02018, 0.35, x, y + 0.004, 0.017, -0.35); }
      if (m.k === 'knobs'){ put(cyl(0.0092, 0.0098, 0.011, 18), 0x17191c, 0.35, x, y, 0.006, PI / 2); put(cyl(0.0068, 0.0084, 0.006, 18), 0x2b2e33, 0.45, x, y, 0.0142, PI / 2); const A = q * 5; put(box(0.0014, 0.007, 0.0012), 0xf0f0e8, 0, x + Math.sin(A) * 0.004, y + Math.cos(A) * 0.004, 0.0176, 0, 0, -A); }
      if (m.k === 'buttons'){ const a = m.w / m.n * 0.76, b = (m.h - (m.t ? 0.011 : 0)) / (m.r || 1) * 0.72; put(soft(a, b, 0.007, Math.min(a, b) * 0.18), m.c || (q < 0.12 ? 0x7a5a1c : 0x43474d), 0.3, x, y, 0.004); }
      if (m.k === 'dials'){ const R = Math.min(m.w / m.n, m.h) * 0.42; put(new THREE.TorusGeometry(R * 1.05, R * 0.1, 8, 36), 0x23262b, 0.6, x, y, 0.003); } });
    const map = canvasTex(W, H, draw(false)), em = canvasTex(W, H, draw(true)); return { map, em, geo: new THREE.PlaneGeometry(w, h).applyMatrix4(M) };
  }
  const panelMesh = (LT, P, shade, gloss = 0.12, bake) => bag().add(P.geo, [shade, shade, shade], gloss).mesh(cabinMat(LT, P.map, P.em), bake);
  // a screen in a thick frame with little buttons all round it
  function screen(B, g, M, w, h, px, bezel = 0.017){
    const ph = Math.round(px * h / w), cv = document.createElement('canvas'); cv.width = px; cv.height = ph; const tex = new THREE.CanvasTexture(cv), S = { cv, ctx: cv.getContext('2d'), tex, t: 0 }, at = (x, y, z, rx = 0) => M.clone().multiply(M4(x, y, z, rx));
    tex.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).applyMatrix4(at(0, 0, 0.004)), glowMat(tex)); m.frustumCulled = false; g.add(m); S.mesh = m;
    for (const s of [-1, 1]){ B.add(soft(w + bezel * 2, bezel, 0.018, 0.004), 0x1d2024, 0.35, at(0, s * (h + bezel) / 2, 0.004)); B.add(soft(bezel, h, 0.018, 0.003), 0x1d2024, 0.35, at(s * (w + bezel) / 2, 0, 0.004)); }
    const n = 5; for (let i = 0; i < n; i++){ const u = (i - 2) * 0.17; for (const s of [-1, 1]){ B.add(soft(0.017, 0.0092, 0.007, 0.002), 0x565b62, 0.3, at(u * w, s * (h + bezel) / 2, 0.0145)); B.add(soft(0.0092, 0.0145, 0.007, 0.002), 0x565b62, 0.3, at(s * (w + bezel) / 2, u * h, 0.0145)); } }
    return S;
  }
  /* a gloved hand closed round a grip that stands along y. side: 1 right hand, -1 left hand */
  function hand(B, M, side, C){
    const at = (x, y, z, rx = 0, ry = 0, rz = 0, s) => M.clone().multiply(M4(x * side, y, z, rx, ry * side, rz * side, s)), seg = HI ? 16 : 10;
    for (let i = 0; i < 4; i++){ const y = 0.032 - i * 0.0205, R = 0.0285 - (i === 3 ? 0.002 : 0), pts = [], end = [2.9, 3.15, 3.05, 2.75][i]; for (let k = 0; k <= 9; k++){ const a = -0.15 + k / 9 * end, q = R + (k < 4 ? 0.004 : 0); pts.push([Math.cos(a) * q * side, y - k * 0.0006, -Math.sin(a) * q * 1.05]); }
      B.add(tube(pts, 0.0098 - i * 0.0004, seg, HI ? 10 : 7), C.glove, 0.12, M); B.add(ball(0.0098, 10, 8), C.glove, 0.12, at(Math.cos(-0.15 + end) * R, y - 0.0054, -Math.sin(-0.15 + end) * R * 1.05));
      B.add(ball(0.0118, 10, 8), C.pad, 0.14, at(0.03, y, -0.0185, 0, 0, 0, [1, 0.84, 1])); B.add(new THREE.TorusGeometry(0.0099, 0.0011, 5, 14), C.seam, 0.05, at(-0.004, y - 0.003, -0.0298, 0, PI / 2)); }
    B.add(ball(0.05, HI ? 22 : 14, 14), C.glove, 0.1, at(0.043, -0.001, 0.012, 0, 0.28, 0, [0.4, 0.92, 0.82]));                           // back of the hand
    B.add(ball(0.03, 14, 10), C.pad, 0.12, at(0.057, 0.004, 0.004, 0, 0.3, 0, [0.38, 0.95, 0.95]));
    B.add(tube([[0.036 * side, 0.02, 0.034], [0.018 * side, 0.036, 0.034], [-0.006 * side, 0.044, 0.024], [-0.022 * side, 0.044, 0.008]], 0.0112, seg, 9), C.glove, 0.12, M); B.add(ball(0.0112, 10, 8), C.glove, 0.12, at(-0.022, 0.044, 0.008));   // thumb
    const f = [[0.05, -0.006, 0.045], [0.066, -0.022, 0.085], [0.09, -0.06, 0.17], [0.135, -0.125, 0.36]];
    const arm = new THREE.CatmullRomCurve3(f.map(p => new V3(p[0] * side, p[1], p[2])));
    const T = new THREE.TubeGeometry(arm, 26, 1, HI ? 18 : 12), p = T.attributes.position, c = new V3(), v = new V3(); for (let i = 0; i < p.count; i++){ const u = Math.floor(i / ((HI ? 18 : 12) + 1)) / 26; arm.getPointAt(u, c); v.fromBufferAttribute(p, i).sub(c); const r = 0.027 + u * 0.028 + (u > 0.17 ? 0.0055 : 0) + Math.sin(u * 46 + v.x * 3) * 0.0016 * (u > 0.2 ? 1 : 0.3); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); } T.computeVertexNormals();
    B.add(T, C.sleeve, 0.05, M); const w = arm.getPointAt(0.17), t = arm.getTangentAt(0.17), ring = new THREE.Matrix4().compose(w, new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), t), new V3(1, 1, 1)); B.add(new THREE.TorusGeometry(0.033, C.ring ? 0.008 : 0.0042, 8, 26), C.ring || C.cuff || C.seam, C.ring ? 0.7 : 0.1, M.clone().multiply(ring));
  }
  const lamp = (g, M, w, h, text, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).applyMatrix4(M), glowMat(canvasTex(192, Math.round(192 * h / w), (c, a, b) => { c.fillStyle = '#fff'; c.fillRect(0, 0, a, b); c.fillStyle = '#0a0a0a'; c.font = `700 ${Math.round(b * 0.5)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a / 2, b * 0.54); }))); m.frustumCulled = false; m.userData.c = new THREE.Color(col); m.userData.k = -1; g.add(m); return m; };
  const setLamp = (m, on) => { const k = on ? HDR * 0.85 : 0.1; if (m.userData.k !== k){ m.userData.k = k; m.material.color.copy(m.userData.c).multiplyScalar(k); } };
  const cable = (B, pts, r, col, ribs) => { B.add(tube(pts, r, 40, 9), col, 0.15); if (ribs){ const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))); for (let i = 1; i < ribs; i++){ const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), c.getTangentAt(i / ribs)); B.add(new THREE.TorusGeometry(r, r * 0.22, 5, 12), col, 0.2, new THREE.Matrix4().compose(c.getPointAt(i / ribs), q, new V3(1, 1, 1))); } } };

  /* ================= the jet ================= */
  function jet(){
    const g = new THREE.Group(), LT = light(), B = bag(); LT.uJet.value = 1; const plain = cabinMat(LT), DK = 0x34383e, GY = 0x5a6068;
    // dashboard
    const PM = M4(0, -0.345, -0.745, -0.3), pw = 1.2, main = panel(B, PM, pw, 0.36, [
      { x: -0.505, y: 0.075, w: 0.15, h: 0.13, t: 'WHEELS', k: 'x' }, { x: 0.505, y: 0.075, w: 0.15, h: 0.13, t: 'ENGINE START', k: 'guards', n: 3, r: 2, names: ['ENG', 'IGN', 'PUMP'] },
      { x: -0.505, y: -0.06, w: 0.15, h: 0.11, t: 'AIR', k: 'knobs', n: 3, r: 2 }, { x: 0.505, y: -0.06, w: 0.15, h: 0.11, t: 'RADAR', k: 'knobs', n: 3, r: 2 },
      { x: 0, y: -0.125, w: 0.24, h: 0.085, k: 'dials', n: 3, names: ['KM/H', 'HEIGHT', 'G'] }, { x: -0.29, y: -0.15, w: 0.22, h: 0.04, k: 'toggles', n: 7 }, { x: 0.29, y: -0.15, w: 0.22, h: 0.04, k: 'toggles', n: 7 } ]);
    g.add(panelMesh(LT, main, 0.95));
    const at = (x, y, z = 0) => PM.clone().multiply(M4(x, y, z)), px = HI ? 512 : 320, scr = [screen(B, g, at(-0.292, 0.018, 0.012), 0.21, 0.19, px), screen(B, g, at(0, 0.03, 0.012), 0.2, 0.18, px), screen(B, g, at(0.292, 0.018, 0.012), 0.21, 0.19, px)];
    // little needles on the three round dials
    const needles = [-0.08, 0, 0.08].map(x => { const n = bag().add(box(0.0022, 0.03, 0.001).translate(0, 0.011, 0), 0xffe9a0, 0).add(cyl(0.004, 0.004, 0.003, 12).rotateX(PI / 2), 0x15171a, 0.5).mesh(plain), h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(at(x, -0.125, 0.005)); h.add(n); g.add(h); return n; });
    // the wheels: a lever with a wheel for a knob (up = wheels up), three lights set out like the wheels, and a red lamp in the knob
    const gearL = new THREE.Group(), GL3 = [[0, 0.028], [-0.021, -0.012], [0.021, -0.012]].map(([x, y]) => { const M = at(-0.542 + x, 0.056 + y, 0.004); B.add(cyl(0.0155, 0.0165, 0.008, 20).rotateX(PI / 2), 0x0c0d0f, 0.4, M); const m = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 20).applyMatrix4(M.clone().multiply(M4(0, 0, 0.0046))), glowMat(null)); m.frustumCulled = false; m.userData.s = -1; g.add(m); return m; });
    B.add(soft(0.036, 0.1, 0.012, 0.005), 0x1b1d21, 0.3, at(-0.466, 0.05, 0.002)); B.add(box(0.01, 0.082, 0.003), 0x050607, 0, at(-0.466, 0.05, 0.0085)); for (const y of [-0.05, 0.05]) B.add(box(0.03, 0.004, 0.003), 0xe8c030, 0, at(-0.466, 0.05 + y * 0.86, 0.0088));
    { const b = bag(); b.add(cyl(0.0042, 0.0055, 0.05, 10).rotateX(PI / 2), 0xb9bec6, 0.9, M4(0, 0, 0.025)); b.add(cyl(0.0185, 0.0185, 0.012, 24).rotateZ(PI / 2), 0x565b64, 0.3, M4(0, 0, 0.055)); b.add(new THREE.TorusGeometry(0.0165, 0.0052, 8, 24).rotateY(PI / 2), 0x6b717b, 0.35, M4(0, 0, 0.055)); b.add(cyl(0.0095, 0.0095, 0.0165, 16).rotateZ(PI / 2), 0xe6e9ec, 0.5, M4(0, 0, 0.055)); const m = b.mesh(plain); gearL.add(m); const r = new THREE.Mesh(cyl(0.006, 0.006, 0.0175, 12).rotateZ(PI / 2).translate(0, 0, 0.055), glowMat(null)); r.frustumCulled = false; r.userData.s = -1; gearL.add(r); gearL.userData.r = r; const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(at(-0.466, 0.05, 0.008)); h.add(gearL); g.add(h); }
    // the hood over the dashboard: soft black, curved, with a stitched rim
    { const nx = 28, nz = 8, geo = new THREE.PlaneGeometry(1, 1, nx, nz), p = geo.attributes.position, top = (x, k) => -0.138 - 0.085 * Math.pow(Math.abs(x) / 0.6, 2.4) - k * k * 0.05 + Math.sin(k * PI) * 0.012; for (let i = 0; i < p.count; i++){ const x = p.getX(i) * 1.24, k = p.getY(i) + 0.5; p.setXYZ(i, x * (1 - k * 0.22), top(x, k), -0.655 - k * 0.62); } geo.computeVertexNormals(); B.add(geo, 0x15171a, 0.06);
      const rim = [], st = []; for (let i = 0; i <= 24; i++){ const x = (i / 24 - 0.5) * 1.24; rim.push([x, top(x, 0) - 0.007, -0.655]); } B.add(tube(rim, 0.0115, 60, 10), 0x1a1c20, 0.12); for (let i = 1; i < 60; i++){ const x = (i / 60 - 0.5) * 1.2; B.add(box(0.009, 0.0012, 0.0012), 0x6b6f76, 0, M4(x, top(x, 0.04) + 0.0045, -0.678)); } }
    // keypad with a small display under the head-up display
    const KM = M4(0, -0.158, -0.632, -0.12); B.add(soft(0.17, 0.072, 0.05, 0.006), 0x24272b, 0.2, KM.clone().multiply(M4(0, 0, -0.027)));
    g.add(panelMesh(LT, panel(B, KM, 0.16, 0.064, [{ x: -0.036, y: 0.018, w: 0.08, h: 0.022, k: 'lcd', v: 'COM1 121.5' }, { x: -0.036, y: -0.013, w: 0.08, h: 0.034, k: 'buttons', n: 5, r: 2 }, { x: 0.042, y: 0.0, w: 0.068, h: 0.058, k: 'buttons', n: 3, r: 4 }]), 0.95));
    // warning lights each side of it
    const lamps = {}; [['pull', 'PULL UP', 0xff3020, -0.24], ['stall', 'STALL', 0xff3020, -0.17], ['g', 'HIGH G', 0xffa020, -0.31], ['fuel', 'AB FUEL', 0xffa020, 0.17], ['air', 'LOW AIR', 0xffa020, 0.24], ['ab', 'BURNER', 0x40ff80, 0.31], ['brk', 'AIR BRK', 0x50c8ff, -0.38], ['rev', 'REVERSE', 0x50c8ff, 0.38]].forEach(([k, t, c, x]) => { const y = -0.176 - 0.085 * Math.pow(Math.abs(x) / 0.6, 2.4), M = M4(x, y, -0.641, -0.12); B.add(soft(0.064, 0.027, 0.02, 0.003), 0x101215, 0.3, M.clone().multiply(M4(0, 0, -0.011))); lamps[k] = lamp(g, M.clone().multiply(M4(0, 0, 0.0028)), 0.056, 0.019, t, c); });
    // head-up display: two posts, a slanted sheet of glass, and the green picture
    const hud = (() => { const cv = document.createElement('canvas'); cv.width = HI ? 1024 : 512; cv.height = HI ? 840 : 420; const tex = new THREE.CanvasTexture(cv); return { cv, ctx: cv.getContext('2d'), tex, t: 0 }; })();
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.246), glowMat(hud.tex, { color: new THREE.Color(1, 1, 1).multiplyScalar(Math.max(1, HDR * 0.9)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); hm.position.set(0, -0.012, -0.66); hm.renderOrder = 62; hm.frustumCulled = false; g.add(hm);
    const hg = bag().add(new THREE.PlaneGeometry(0.31, 0.262, 1, 1), 0xffffff, 0, M4(0, -0.012, -0.664, -0.14)).mesh(glassMat(LT, 1, 0x9affc4)); hg.renderOrder = 61; g.add(hg);
    for (const s of [-1, 1]){ B.add(soft(0.008, 0.27, 0.014, 0.003), 0x1c1f23, 0.4, M4(s * 0.158, -0.016, -0.664, -0.14)); B.add(soft(0.014, 0.06, 0.07, 0.003), DK, 0.3, M4(s * 0.158, -0.142, -0.67)); } B.add(soft(0.2, 0.02, 0.09, 0.004), 0x14161a, 0.3, M4(0, -0.128, -0.69));
    // canopy: thick front hoop with rubber and bolts, rear hoop, side rails, latches and three mirrors
    const hoop = (z, r, n = 40) => { const a = []; for (let i = 0; i <= n; i++){ const q = i / n * PI; a.push([Math.cos(q) * 0.66, -0.2 + Math.sin(q) * 0.7, z]); } return tube(a, r, 80, 10); };
    B.add(hoop(-0.95, 0.024), GY, 0.3); B.add(hoop(-0.925, 0.013), 0x101214, 0.1); B.add(hoop(-0.978, 0.012), 0x101214, 0.1); B.add(hoop(0.12, 0.03), GY, 0.3); B.add(hoop(0.09, 0.013), 0x101214, 0.1);
    for (let i = 1; i < 26; i++){ const q = i / 26 * PI; B.add(ball(0.0042, 7, 5), 0x9aa0a8, 0.8, M4(Math.cos(q) * 0.637, -0.2 + Math.sin(q) * 0.677, -0.945)); }
    for (const s of [-1, 1]){ B.add(soft(0.05, 0.04, 1.4, 0.008), GY, 0.3, M4(s * 0.655, -0.215, -0.27)); B.add(soft(0.018, 0.014, 1.38, 0.004), 0x0f1113, 0.1, M4(s * 0.632, -0.192, -0.27)); for (let i = 0; i < 16; i++) B.add(ball(0.0038, 7, 5), 0x9aa0a8, 0.8, M4(s * 0.629, -0.213, -0.95 + i * 0.085));
      for (const z of [-0.72, -0.28]) B.add(soft(0.02, 0.026, 0.06, 0.004), 0x8a7a3a, 0.5, M4(s * 0.625, -0.225, z)); }
    const mirT = canvasTex(256, 96, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7fa6cf'); q.addColorStop(0.62, '#cfdfea'); q.addColorStop(0.66, '#6d7d78'); q.addColorStop(1, '#46534c'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#596069'; c.beginPath(); c.moveTo(70, h); c.lineTo(52, 18); c.lineTo(72, 18); c.lineTo(100, h); c.moveTo(186, h); c.lineTo(204, 18); c.lineTo(184, 18); c.lineTo(156, h); c.fill(); c.fillStyle = '#a03070'; c.fillRect(52, 18, 21, 8); c.fillRect(183, 18, 21, 8); c.fillStyle = '#757c86'; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(w / 2, h * 0.5, w, h); c.fill(); });
    const mir = bag(); for (const [q, rz] of [[PI / 2, 0], [PI * 0.3, -0.5], [PI * 0.7, 0.5]]){ const M = M4(Math.cos(q) * 0.6, -0.2 + Math.sin(q) * 0.62, -0.9, 0.12, 0, rz); B.add(soft(0.13, 0.05, 0.02, 0.009), 0x1b1e22, 0.4, M.clone().multiply(M4(0, 0, -0.011))); mir.add(new THREE.PlaneGeometry(0.115, 0.037), 0xffffff, 0.5, M.clone().multiply(M4(0, 0, 0.0015))); } g.add(mir.mesh(cabinMat(LT, mirT)));
    // the curved glass itself, in front of the hoop and over your head
    { const rows = [[-1.75, 0.3, 0.16, -0.24], [-1.5, 0.46, 0.4, -0.22], [-1.2, 0.6, 0.62, -0.2], [-0.95, 0.66, 0.7, -0.2], [-0.5, 0.68, 0.73, -0.2], [-0.1, 0.68, 0.73, -0.2], [0.3, 0.66, 0.7, -0.2]], nx = 40, pos = [], uv = [], idx = []; rows.forEach(([z, a, b, y], j) => { for (let i = 0; i <= nx; i++){ const q = i / nx * PI; pos.push(Math.cos(q) * a, y + Math.sin(q) * b, z); uv.push(i / nx * 2, z); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nx; i++){ const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const m = new THREE.Mesh(q, glassMat(LT, 1.6, 0xbfd4e6)); m.frustumCulled = false; m.renderOrder = 60; g.add(m); }
    // side walls and the two side desks full of switches
    for (const s of [-1, 1]){
      const wall = panel(B, M4(s * 0.632, -0.375, -0.33, 0, -s * PI / 2), 1.2, 0.29, [{ x: s * -0.34, y: 0.03, w: 0.3, h: 0.11, t: 'CIRCUIT BREAKERS', k: 'knobs', n: 8, r: 2 }, { x: s * 0.0, y: 0.04, w: 0.22, h: 0.09, t: 'LIGHTS', k: 'toggles', n: 5, r: 2 }, { x: s * 0.3, y: 0.04, w: 0.24, h: 0.09, t: 'COOLING', k: 'buttons', n: 5, r: 2 }, { x: 0, y: -0.075, w: 1.1, h: 0.05, k: 'x', bg: 'rgba(0,0,0,.25)' }], { col: '#2c2f34' }); g.add(panelMesh(LT, wall, 0.8));
      const DM = M4(s * 0.525, -0.345, -0.24, -PI / 2, s * -0.1, 0), desk = panel(B, DM, 0.2, 0.9, [
        { x: 0, y: 0.41, w: 0.18, h: 0.05, t: s < 0 ? 'FUEL / ELEC' : 'WEAPONS SAFE', k: s < 0 ? 'toggles' : 'guards', n: 4 }, { x: s * 0.06, y: 0.24, w: 0.06, h: 0.26, k: 'buttons', n: 2, r: 8 }, { x: 0, y: 0.06, w: 0.18, h: 0.075, t: 'RADIO', k: 'knobs', n: 5, r: 2 },
        { x: 0, y: -0.035, w: 0.18, h: 0.085, t: 'FUEL PUMPS', k: 'toggles', n: 5, r: 2 }, { x: 0, y: -0.13, w: 0.18, h: 0.07, t: 'NAVIGATION', k: 'buttons', n: 6, r: 2 }, { x: 0, y: -0.225, w: 0.18, h: 0.085, t: 'OXYGEN', k: 'knobs', n: 4, r: 2 }, { x: 0, y: -0.33, w: 0.18, h: 0.09, t: 'TEST', k: 'guards', n: 4, r: 2 }, { x: 0, y: -0.415, w: 0.18, h: 0.025, k: 'hazard' }]); g.add(panelMesh(LT, desk, 0.95));
      B.add(box(0.01, 0.3, 0.9), DK, 0.1, M4(s * 0.424, -0.49, -0.24), 0.6);
      cable(B, [[s * 0.62, -0.27, -0.7], [s * 0.615, -0.3, -0.5], [s * 0.618, -0.285, -0.25], [s * 0.61, -0.33, 0.05], [s * 0.62, -0.3, 0.3]], 0.0062, 0x15171a); cable(B, [[s * 0.62, -0.285, -0.75], [s * 0.612, -0.32, -0.45], [s * 0.615, -0.3, -0.15], [s * 0.61, -0.34, 0.2]], 0.0045, 0x6a3a1c);
      // the seat's side, head rest and straps, and the pilot's legs
      B.add(soft(0.07, 0.5, 0.5, 0.02), 0x2a2d28, 0.08, M4(s * 0.31, -0.66, 0.12), 0.7); B.add(soft(0.05, 0.26, 0.16, 0.02), 0x2e312c, 0.08, M4(s * 0.2, 0.02, 0.2));
      B.add(tube([[s * 0.13, -0.68, 0.05], [s * 0.15, -0.6, -0.25], [s * 0.17, -0.57, -0.5], [s * 0.175, -0.66, -0.68]], 0.082, 24, 16), 0x4a5238, 0.04); B.add(soft(0.1, 0.07, 0.012, 0.004), 0x3c432d, 0.05, M4(s * 0.16, -0.505, -0.36, -PI / 2 + 0.1)); B.add(tube([[s * 0.29, -0.6, -0.02], [s * 0.15, -0.512, -0.09], [s * 0.02, -0.56, -0.14]], 0.011, 20, 6), 0x8a8468, 0.05);
      B.add(tube([[s * 0.1, -0.18, 0.17], [s * 0.11, -0.3, 0.02], [s * 0.09, -0.46, -0.05], [s * 0.02, -0.56, -0.12]], 0.013, 24, 6), 0x8a8468, 0.05); }
    B.add(box(1.4, 0.02, 2.2), 0x2b2f34, 0.1, M4(0, -0.86, -0.2)); B.add(box(1.4, 0.8, 0.02), 0x2b2f34, 0.1, M4(0, -0.62, -0.98)); B.add(box(1.4, 0.75, 0.02), 0x33373c, 0.1, M4(0, -0.5, 0.5)); for (const s of [-1, 1]){ B.add(box(0.02, 0.72, 1.7), 0x2b2f34, 0.1, M4(s * 0.66, -0.56, -0.2)); B.add(soft(0.1, 0.24, 0.03, 0.01), 0x4a4f56, 0.5, M4(s * 0.17, -0.74, -0.88, -0.4)); }
    B.add(cyl(0.03, 0.03, 0.02, 18), 0xb8bcc2, 0.8, M4(0, -0.55, -0.145, 0.5)); B.add(new THREE.TorusGeometry(0.045, 0.009, 8, 24), 0xe0b020, 0.3, M4(0, -0.52, -0.3, 0.3)); B.add(soft(0.6, 0.9, 0.06, 0.03), 0x2a2d28, 0.06, M4(0, -0.35, 0.3), 0.8);
    cable(B, [[0.03, -0.3, -0.03], [-0.05, -0.42, -0.1], [-0.22, -0.46, -0.16], [-0.42, -0.36, -0.2]], 0.015, 0x3c4147, 34);   // oxygen hose
    g.add(B.mesh(plain, (x, y, z) => Math.min(1, Math.max(0.5, 1.25 + y * 1.0))));
    // stick and throttle, each with a hand on it
    const GL = { glove: 0x59603f, pad: 0x3a3f2c, seam: 0x2a2d20, sleeve: 0x4d553a }, stick = new THREE.Group(), thr = new THREE.Group();
    { const b = bag(); b.add(cyl(0.017, 0.02, 0.13, 14), 0x17191c, 0.3, M4(0, 0, 0)); b.add(soft(0.044, 0.036, 0.046, 0.01), 0x1d2024, 0.35, M4(0, 0.072, -0.004)); b.add(ball(0.0085, 10, 8), 0xa02018, 0.5, M4(-0.012, 0.092, 0)); b.add(cyl(0.007, 0.009, 0.01, 10), 0x7e848c, 0.6, M4(0.01, 0.093, -0.006)); b.add(soft(0.009, 0.026, 0.012, 0.003), 0x8a1c14, 0.4, M4(0, 0.03, -0.024)); b.add(cyl(0.012, 0.034, 0.05, 16), 0x101214, 0.08, M4(0, -0.085, 0)); hand(b, M4(0, 0.012, 0), 1, GL); const m = b.mesh(plain); m.position.y = 0.09; stick.add(m); stick.position.set(0.475, -0.345, -0.5); g.add(stick); }
    { const b = bag(); b.add(cyl(0.019, 0.019, 0.12, 14), 0x1d2024, 0.35, M4(0, 0, 0, 0, 0, PI / 2 - 0.2)); for (let i = 0; i < 4; i++) b.add(cyl(0.005, 0.005, 0.008, 8), [0x9aa0a8, 0xa02018, 0x9aa0a8, 0xd0a020][i], 0.6, M4(-0.036 + i * 0.022, 0.017 - i * 0.004, -0.012, -0.6)); b.add(soft(0.018, 0.09, 0.03, 0.005), 0x2a2d32, 0.4, M4(0.04, -0.055, 0.0)); hand(b, M4(0, 0.002, 0.002, 0.15, 0, -PI / 2 + 0.45), -1, GL); thr.add(b.mesh(plain)); thr.position.set(-0.485, -0.255, -0.46); g.add(thr); }
    { const b = bag(); b.add(box(0.012, 0.002, 0.2), 0x050607, 0, M4(-0.445, -0.342, -0.47)); g.add(b.mesh(plain)); }
    g.userData = { kind: 'jet', LT, hud, scr, lamps, needles, gearL, gearLights: GL3, stick, thr, plain }; return g;
  }

  /* ================= the space rocket's capsule ================= */
  function capsule(){
    const g = new THREE.Group(), LT = light(), B = bag(), plain = cabinMat(LT), WY = 0.13, WR = 0.33;
    // light baked into every part: two soft lamps above, the window, and the glow of the screens
    const bake = (x, y, z, nx, ny, nz) => { const L1 = [[0, 0.62, 0.05, 0.62], [-0.7, 0.45, 0, 0.3], [0.7, 0.45, 0, 0.3]]; let k = 0.2; for (const [a, b, c, i] of L1){ const dx = a - x, dy = b - y, dz = c - z, d = Math.hypot(dx, dy, dz) || 1; k += i * Math.abs(nx * dx + ny * dy + nz * dz) / d / (0.35 + d * d); } const s = 0.05 * Math.max(0, 1 - Math.hypot(x, y + 0.3, z + 0.6) * 1.3); return [Math.min(1.35, k), Math.min(1.35, k + s), Math.min(1.4, k * 1.03 + s * 1.4)]; };
    // the wall: soft white panels, bending round you, with holes cut for the windows
    const W = 1.5, SW = [[-0.79, 0.27], [0.79, 0.27]], SR = 0.135, wz = r => -0.7 + 0.42 * Math.pow(Math.max(0, r - 0.4), 1.7);
    const wallT = canvasTex(HI ? 2048 : 1024, HI ? 2048 : 1024, (c, n) => { const X = x => (x / W * 0.5 + 0.5) * n, Y = y => (0.5 - y / W * 0.5) * n, S = n / W / 2; c.fillStyle = '#b9bec4'; c.fillRect(0, 0, n, n);
      for (let i = 0; i < 5000; i++){ c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.04)'; c.fillRect(rnd() * n, rnd() * n, 2 + rnd() * 4, 2 + rnd() * 4); }
      c.save(); c.translate(X(0), Y(WY)); for (let i = 0; i < 12; i++){ const a = (i + 0.5) / 12 * PI * 2; c.strokeStyle = 'rgba(40,46,54,.75)'; c.lineWidth = n / 340; c.beginPath(); c.moveTo(Math.cos(a) * 0.43 * S, Math.sin(a) * 0.43 * S); c.lineTo(Math.cos(a) * 2 * S, Math.sin(a) * 2 * S); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = n / 900; c.beginPath(); c.moveTo(Math.cos(a + 0.006) * 0.43 * S, Math.sin(a + 0.006) * 0.43 * S); c.lineTo(Math.cos(a + 0.006) * 2 * S, Math.sin(a + 0.006) * 2 * S); c.stroke(); }
      for (const r of [0.5, 0.74, 1.05, 1.4]){ c.strokeStyle = 'rgba(40,46,54,.7)'; c.lineWidth = n / 380; c.beginPath(); c.arc(0, 0, r * S, 0, 7); c.stroke(); for (let i = 0; i < r * 90; i++){ const a = i / (r * 90) * PI * 2; c.fillStyle = '#6a717a'; c.beginPath(); c.arc(Math.cos(a) * (r + 0.018) * S, Math.sin(a) * (r + 0.018) * S, n / 620, 0, 7); c.fill(); } }
      for (let i = 0; i < 12; i++) if (i % 3 === 1){ const a = i / 12 * PI * 2; c.save(); c.rotate(a); c.strokeStyle = 'rgba(70,78,88,.5)'; c.lineWidth = n / 700; for (let q = -3; q <= 3; q++){ c.beginPath(); c.moveTo(0.76 * S, q * 0.05 * S); c.lineTo(1.03 * S, q * 0.066 * S); c.stroke(); } c.restore(); }
      c.restore(); c.fillStyle = '#39414c'; c.font = `700 ${Math.round(n / 80)}px ${FONT}`; c.textAlign = 'center'; for (const [t, x, y] of [['HATCH', -0.5, 0.55], ['CABIN AIR', 0.5, 0.55], ['STOWAGE 4', -1.0, -0.15], ['STOWAGE 7', 1.0, -0.15], ['CHENNAI SPACE CENTER', 0, 0.69]]) c.fillText(t, X(x), Y(y));
      c.fillStyle = '#c03028'; c.fillRect(X(-0.545), Y(0.6), 0.09 * S, 0.012 * S);
      c.globalCompositeOperation = 'destination-out'; for (const [x, y] of SW){ c.beginPath(); c.arc(X(x), Y(y), SR * 1.04 * S, 0, 7); c.fill(); } });
    { const rings = 34, nx = 72, pos = [], uv = [], idx = []; for (let j = 0; j <= rings; j++) for (let i = 0; i <= nx; i++){ const r = 0.4 + (j / rings) * 2.5, a = i / nx * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r + WY; pos.push(x, y, wz(r)); uv.push(x / W * 0.5 + 0.5, y / W * 0.5 + 0.5); } for (let j = 0; j < rings; j++) for (let i = 0; i < nx; i++){ const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); g.add(bag().add(q, 0xffffff, 0.08).mesh(cabinMat(LT, wallT, null, true), bake)); }
    // windows: a deep funnel through the wall, a thick bolted ring, rubber seals and glass
    const win = (x, y, z, r, R, dep, tilt, n) => { const M = M4(x, y, z, 0, tilt), at = (a, b, c, rx = 0) => M.clone().multiply(M4(a, b, c, rx)); B.add(new THREE.CylinderGeometry(R, r, dep, 72, 3, true), 0x8d949d, 0.25, at(0, 0, -dep / 2, PI / 2), 0.62); B.add(new THREE.TorusGeometry(R + 0.018, 0.02, 14, 90), 0xa8aeb6, 0.5, M); B.add(new THREE.TorusGeometry(R - 0.004, 0.0065, 8, 90), 0x15181c, 0.2, at(0, 0, 0.004)); B.add(new THREE.TorusGeometry(r, 0.0085, 8, 90), 0x0c0e11, 0.15, at(0, 0, -dep + 0.004)); B.add(new THREE.TorusGeometry((r + R) / 2, 0.0045, 8, 90), 0xc4cad1, 0.8, at(0, 0, -dep / 2));
      for (let i = 0; i < n; i++){ const a = i / n * PI * 2; B.add(cyl(0.0075, 0.0085, 0.01, 6), 0xd2d7dc, 0.8, at(Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.021, PI / 2)); }
      const gl = bag().add(new THREE.CircleGeometry(r, 48), 0xffffff, 0, at(0, 0, -dep + 0.008)).mesh(glassMat(LT, 1.2, 0xa8c8e8)); gl.renderOrder = 60; g.add(gl); };
    win(0, WY, -0.7, WR, 0.4, 0.17, 0, 24); for (const [x, y] of SW) win(x, y, wz(Math.hypot(x, y - WY)), 0.112, SR, 0.07, x < 0 ? 0.42 : -0.42, 10);
    // the desk under the window with three screens
    const PM = M4(0, -0.365, -0.6, -0.62), desk = panel(B, PM, 1.24, 0.27, [{ x: -0.5, y: 0.04, w: 0.19, h: 0.1, t: 'ENGINES', k: 'guards', n: 4, r: 2, names: ['ENG 1', 'ENG 2', 'ENG 3', 'IGN'] }, { x: 0.5, y: 0.04, w: 0.19, h: 0.1, t: 'CABIN', k: 'knobs', n: 4, r: 2 }, { x: -0.5, y: -0.065, w: 0.19, h: 0.09, t: 'POWER', k: 'toggles', n: 5, r: 2 }, { x: 0.5, y: -0.065, w: 0.19, h: 0.09, t: 'THRUSTERS', k: 'buttons', n: 5, r: 2 }, { x: 0, y: -0.115, w: 0.74, h: 0.034, k: 'buttons', n: 20 }], { col: '#5b626b', ink: '#f2f5f7', glow: '#8fd8ff' });
    g.add(panelMesh(LT, desk, 1, 0.15, bake)); B.add(tube([[-0.64, -0.3, -0.655], [-0.3, -0.262, -0.69], [0, -0.255, -0.7], [0.3, -0.262, -0.69], [0.64, -0.3, -0.655]], 0.014, 50, 10), 0x3a4048, 0.3);
    const px = HI ? 512 : 320, scr = [-0.255, 0, 0.255].map(x => screen(B, g, PM.clone().multiply(M4(x, 0.025, 0.012)), 0.205, 0.165, px));
    const lamps = {}; [['engine', 'ENGINE ON', 0x40ff80, -0.21], ['fuel', 'LOW FUEL', 0xffa020, -0.07], ['g', 'HIGH G', 0xff3020, 0.07], ['space', 'IN SPACE', 0x50c8ff, 0.21]].forEach(([k, t, c, x]) => { const M = M4(x, -0.262 + (Math.abs(x) > 0.1 ? -0.004 : 0), -0.672, -0.2); B.add(soft(0.086, 0.026, 0.02, 0.003), 0x14171b, 0.3, M.clone().multiply(M4(0, 0.002, -0.004))); lamps[k] = lamp(g, M.clone().multiply(M4(0, 0.002, 0.0095)), 0.078, 0.019, t, c); });
    // switch boxes left and right of the window, hand rails, hoses and an air vent
    for (const s of [-1, 1]){ const M = M4(s * 0.66, -0.07, -0.61, -0.05, -s * 0.38); B.add(soft(0.26, 0.21, 0.05, 0.01), 0x7a828c, 0.25, M.clone().multiply(M4(0, 0, -0.027))); g.add(panelMesh(LT, panel(B, M, 0.24, 0.19, [{ x: 0, y: 0.055, w: 0.22, h: 0.07, t: s < 0 ? 'LIFE SUPPORT' : 'RADIO', k: 'toggles', n: 6 }, { x: -0.055, y: -0.035, w: 0.1, h: 0.09, t: 'O2', k: 'knobs', n: 3, r: 2 }, { x: 0.057, y: -0.035, w: 0.1, h: 0.09, t: 'TEST', k: 'buttons', n: 4, r: 3 }], { col: '#525a63', ink: '#f2f5f7', glow: '#8fd8ff' }), 1, 0.15, bake));
      B.add(tube([[s * 0.42, 0.52, -0.67], [s * 0.42, 0.52, -0.61], [s * 0.5, 0.46, -0.59], [s * 0.575, 0.37, -0.59], [s * 0.6, 0.31, -0.6], [s * 0.6, 0.31, -0.67]], 0.0125, 40, 10), 0x2f7fd0, 0.35);
      cable(B, [[s * 0.95, 0.5, -0.45], [s * 0.93, 0.2, -0.45], [s * 0.88, -0.05, -0.5], [s * 0.8, -0.2, -0.52], [s * 0.72, -0.34, -0.55]], 0.017, 0xd8dce0, 40); cable(B, [[s * 1.0, 0.45, -0.42], [s * 0.97, 0.15, -0.44], [s * 0.91, -0.12, -0.48], [s * 0.78, -0.3, -0.52]], 0.007, 0xc86a20);
      B.add(cyl(0.055, 0.055, 0.03, 24), 0x8d949d, 0.3, M4(s * 0.86, -0.02, -0.52, PI / 2, 0, s * 0.4)); for (let i = -2; i <= 2; i++) B.add(box(0.09, 0.005, 0.02), 0x2a2f36, 0.2, M4(s * 0.86, -0.02 + i * 0.017, -0.505, 0.5)); }
    g.add(B.mesh(plain, bake));
    // white space gloves on the two hand controllers
    const GL = { glove: 0xdfe3e6, pad: 0x9aa3ad, seam: 0x6d757f, sleeve: 0xe6e9eb, ring: 0x3f7fc4 }, mk = (s) => { const b = bag(), G = new THREE.Group(); b.add(cyl(0.017, 0.02, 0.13, 14), 0x1b1e22, 0.35); b.add(soft(0.04, 0.032, 0.04, 0.009), 0x262a2f, 0.4, M4(0, 0.07, 0)); b.add(ball(0.0075, 10, 8), s > 0 ? 0xc03020 : 0x30a050, 0.5, M4(0, 0.09, 0)); b.add(cyl(0.013, 0.036, 0.05, 16), 0x15181c, 0.1, M4(0, -0.085, 0)); hand(b, M4(0, 0.01, 0), s, GL); const m = b.mesh(plain, bake); m.position.y = 0.09; G.add(m); G.position.set(s * 0.43, -0.395, -0.47); g.add(G); return G; };
    const stick = mk(1), thr = mk(-1); { const b = bag(); for (const s of [-1, 1]) b.add(soft(0.14, 0.4, 0.06, 0.02), 0x6a727c, 0.2, M4(s * 0.45, -0.425, -0.36, -PI / 2)); g.add(b.mesh(plain, bake)); }
    // a small toy auto-rickshaw on a string: when it starts to float, you are in space
    const toy = new THREE.Group(); { const b = bag(); b.add(cyl(0.0008, 0.0008, 0.1, 5), 0xe8e8e8, 0, M4(0, -0.05, 0)); b.add(soft(0.05, 0.026, 0.03, 0.008), 0xf0b818, 0.25, M4(0, -0.13, 0)); b.add(soft(0.042, 0.022, 0.028, 0.008), 0x1e6a3a, 0.2, M4(-0.002, -0.11, 0)); b.add(soft(0.018, 0.015, 0.031, 0.003), 0x202428, 0.5, M4(0.008, -0.114, 0)); for (const [x, z] of [[0.018, 0], [-0.016, 0.014], [-0.016, -0.014]]) b.add(cyl(0.0075, 0.0075, 0.006, 14), 0x15171a, 0.2, M4(x, -0.147, z, PI / 2)); b.add(ball(0.003, 6, 5), 0xfff4c0, 0.4, M4(0.026, -0.128, 0)); toy.add(b.mesh(plain, bake)); toy.position.set(0.385, 0.36, -0.6); g.add(toy); }
    g.userData = { kind: 'capsule', LT, scr, lamps, stick, thr, toy, plain }; return g;
  }

  /* ================= what the screens show ================= */
  const S0 = (S, bg, f) => { const c = S.ctx, W = 320, k = S.cv.width / W, H = S.cv.height / k; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; f(c, W, H); S.tex.needsUpdate = true; };
  const txt = (c, s, x, y, size, col, al = 'left', w = 600) => { c.font = `${w} ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y); };
  const keysRow = (c, W, H, a, col) => a.forEach((t, i) => txt(c, t, W * (0.16 + i * 0.17), H - 6, 11, col, 'center'));
  const dial = (c, x, y, r, f, col, name, val, red = 0.88) => { f = Math.max(0, Math.min(1, f)); const a0 = PI * 0.75, a1 = PI * 1.5; c.lineCap = 'butt'; c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(x, y, r, a0, a0 + a1); c.stroke(); c.strokeStyle = '#a02a20'; c.beginPath(); c.arc(x, y, r, a0 + a1 * red, a0 + a1); c.stroke(); c.strokeStyle = f > red ? '#ff5038' : col; c.beginPath(); c.arc(x, y, r, a0, a0 + a1 * f); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a0 + a1 * f) * r * 0.9, y + Math.sin(a0 + a1 * f) * r * 0.9); c.stroke(); txt(c, val, x, y + r * 0.62, 17, '#fff', 'center', 700); txt(c, name, x, y + r + 9, 11, col, 'center'); };
  // moving map: you stay in the middle, the world turns under you
  function mapScreen(S, W, o){ S0(S, o.sea || '#123a56', (c, w, h) => {
    const cx = w / 2, cy = h * 0.62, s = w / o.range; c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.translate(cx, cy); c.rotate(o.h - PI); c.scale(s, s); c.translate(-o.x, -o.z);
    c.fillStyle = '#33472f'; c.fillRect(-6000, -3000, 6575, 6000); for (const I of W.ISLANDS){ c.fillStyle = '#a8926a'; c.beginPath(); c.arc(I.x, I.z, I.r + 40, 0, 7); c.fill(); c.fillStyle = '#4a6a3e'; c.beginPath(); c.arc(I.x, I.z, I.r, 0, 7); c.fill(); }
    c.strokeStyle = '#b8c0d0'; c.lineWidth = 22; for (const B of W.BRIDGES){ c.beginPath(); c.moveTo(B.x0, B.z0); c.lineTo(B.x1, B.z1); c.stroke(); } c.globalAlpha = 0.75; c.drawImage(W.mapC, -500, -760); c.globalAlpha = 1;
    c.fillStyle = '#e8ecf0'; for (const A of W.AIRPORTS) c.fillRect(A.rx - 16, A.rz0, 32, A.rz1 - A.rz0); if (o.way){ c.strokeStyle = '#ff5ad0'; c.lineWidth = 3 / s; c.beginPath(); c.moveTo(o.x, o.z); c.lineTo(o.way.x, o.way.z); c.stroke(); } c.restore();
    c.strokeStyle = 'rgba(120,255,180,.45)'; c.lineWidth = 1; for (const r of [55, 110]){ c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx, cy - 11); c.lineTo(cx + 8, cy + 8); c.lineTo(cx, cy + 4); c.lineTo(cx - 8, cy + 8); c.fill();
    c.fillStyle = 'rgba(4,10,12,.8)'; c.fillRect(0, 0, w, 24); c.fillRect(0, h - 20, w, 20); txt(c, o.name, 8, 17, 14, HUDG, 'left', 700); txt(c, `${(o.range / 2000).toFixed(1)} KM`, w - 8, 17, 13, HUDG, 'right'); keysRow(c, w, h, ['MAP', 'WPT', 'ILS', 'WX', 'SET'], '#9ad8b4'); }); }
  function radarScreen(S, o){ S0(S, o.scope || '#020a07', (c, w, h) => {
    const cx = w / 2, cy = h * 0.56, R = h * 0.4; c.strokeStyle = 'rgba(57,255,138,.38)'; c.lineWidth = 1; for (const k of [0.33, 0.66, 1]){ c.beginPath(); c.arc(cx, cy, R * k, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
    const a = o.t * 2.2; for (let i = 0; i < 16; i++){ c.fillStyle = `rgba(57,255,138,${0.2 * (1 - i / 16)})`; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a - (i + 1) * 0.06, a - i * 0.06); c.fill(); }
    const si = Math.sin(-o.h), co = Math.cos(-o.h); let n = 0; for (const T of o.list){ const dx = T.x - o.x, dz = T.z - o.z, rx = dx * co + dz * si, rz = -dx * si + dz * co, d = Math.hypot(rx, rz), k = R / 4000; if (d * k > R) continue; const x = cx - rx * k, y = cy - rz * k, f = 1 - ((a - Math.atan2(y - cy, x - cx)) % (PI * 2) + PI * 2) % (PI * 2) / (PI * 2) * 0.7; c.globalAlpha = f; if (T.port){ c.strokeStyle = '#5ef2ff'; c.lineWidth = 1.5; c.strokeRect(x - 3.5, y - 3.5, 7, 7); } else { n++; c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y + 4); c.lineTo(x - 5, y + 4); c.fill(); txt(c, T.name, x + 8, y + 1, 10, '#ffd23a'); txt(c, `${Math.round(T.y || 0)} M`, x + 8, y + 11, 9, '#ffd23a'); } c.globalAlpha = 1; }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx, cy - 7); c.lineTo(cx + 5, cy + 5); c.lineTo(cx - 5, cy + 5); c.fill(); txt(c, 'RADAR', 8, 17, 14, HUDG, 'left', 700); txt(c, `${n} PLANE${n === 1 ? '' : 'S'}`, w - 8, 17, 13, n ? '#ffd23a' : HUDG, 'right'); keysRow(c, w, h, ['RNG', 'AIR', 'SEA', 'TRK', 'STBY'], '#6fc894'); }); }
  function engineScreen(S, o){ S0(S, '#080a0d', (c, w, h) => {
    txt(c, 'ENGINE', 8, 17, 14, '#ffb040', 'left', 700); txt(c, o.out ? 'FLAME OUT' : o.rev ? 'REVERSE' : o.ab ? 'AFTERBURNER' : 'NORMAL', w - 8, 17, 13, o.out ? '#ff5038' : o.rev ? '#50c8ff' : o.ab ? '#ff9a40' : HUDG, 'right'); dial(c, w * 0.24, 84, 46, o.rpm, '#5ef2ff', 'RPM %', String(Math.round(o.rpm * 100)), 0.96); dial(c, w * 0.7, 84, 46, o.heat / 1000, '#ffb040', 'HEAT °C', String(Math.round(o.heat)), 0.84);
    [['AB FUEL', o.fuel, o.fuel < 0.2 ? '#ff5038' : HUDG], ['AIR', o.air, o.air < 0.4 ? '#ff5038' : '#5ef2ff'], ['NOZZLE', o.noz, '#c8b8ff']].forEach(([n, f, col], i) => { const y = 168 + i * 27; txt(c, n, 10, y + 11, 13, '#cfd6dc'); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(86, y, 172, 13); c.fillStyle = col; for (let q = 0; q < 24; q++) if (q / 24 < f) c.fillRect(87 + q * 7.15, y + 1, 5.6, 11); txt(c, `${Math.round(f * 100)}%`, w - 8, y + 11, 13, col, 'right', 700); });
    keysRow(c, w, h, ['ENG', 'FUEL', 'HYD', 'ELEC', 'BIT'], '#a88a58'); }); }
  // rocket screens: your path into space, the flight ball with speed and g, and the tanks
  function pathScreen(S, o){ S0(S, '#040914', (c, w, h) => { const top = 34, bot = h - 34, y = a => bot - Math.min(1, a) * (bot - top); const gr = c.createLinearGradient(0, bot, 0, top); gr.addColorStop(0, '#5a9ad0'); gr.addColorStop(0.5, '#1c3a70'); gr.addColorStop(1, '#040914'); if (!o.space){ c.fillStyle = gr; c.fillRect(0, top, w, bot - top); c.fillStyle = '#3a6a3a'; c.fillRect(0, bot, w, 12); c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, top + 6); c.lineTo(w, top + 6); c.stroke(); c.setLineDash([]); txt(c, 'SPACE 900 M', w - 8, top + 20, 11, '#fff', 'right');
      const X = a => 50 + Math.pow(a, 1.6) * 190; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo(X(i / 30), y(i / 30)); c.stroke(); const a = Math.min(1, o.alt / 900); c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo(X(i / 30 * a), y(i / 30 * a)); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(a), y(a), 6, 0, 7); c.fill(); }
      else { for (let i = 0; i < 50; i++){ c.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.12})`; c.fillRect((i * 97) % w, 26 + (i * 53) % (h - 50), 1.5, 1.5); } const cx = w / 2, cy = h / 2, near = Math.max(0, Math.min(1, 1 - o.alt / 3000)); c.fillStyle = '#2f6fc0'; c.beginPath(); c.arc(cx, cy, 22 + near * 16, 0, 7); c.fill(); c.strokeStyle = '#8fd8ff'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy, 92, 52, -0.3, 0, 7); c.stroke(); const q = o.t * 0.5, ex = Math.cos(q) * 92, ey = Math.sin(q) * 52; c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(cx + ex * Math.cos(-0.3) - ey * Math.sin(-0.3), cy + ex * Math.sin(-0.3) + ey * Math.cos(-0.3), 5, 0, 7); c.fill(); }
      c.fillStyle = '#050b16'; c.fillRect(0, 0, w, 25); txt(c, o.status.slice(0, 24), 8, 17, 14, '#8fd8ff', 'left', 700); c.fillStyle = '#050b16'; c.fillRect(0, h - 22, w, 22); txt(c, `HEIGHT ${Math.round(o.alt).toLocaleString('en-IN')} ${o.space ? 'KM' : 'M'}`, w / 2, h - 6, 14, '#fff', 'center', 700); }); }
  function flightScreen(S, o){ S0(S, '#05080d', (c, w, h) => { const cx = w / 2, cy = h * 0.5, R = 74; c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); c.translate(cx, cy); c.rotate(o.roll); c.fillStyle = '#2f7fd0'; c.fillRect(-R, -R, R * 2, R * 2); const gy = o.space ? R * 0.35 : R * 0.72; c.fillStyle = '#6b4a2a'; c.fillRect(-R, gy, R * 2, R * 2); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-R, gy); c.lineTo(R, gy); c.stroke(); c.lineWidth = 1; for (let i = -3; i <= 3; i++){ const y = i * 18, l = i % 2 ? 12 : 24; c.beginPath(); c.moveTo(-l, y); c.lineTo(l, y); c.stroke(); } c.restore();
      c.strokeStyle = '#c4cad1'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R + 2, 0, 7); c.stroke(); c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 34, cy); c.lineTo(cx - 12, cy); c.lineTo(cx, cy + 9); c.lineTo(cx + 12, cy); c.lineTo(cx + 34, cy); c.stroke(); txt(c, 'FLIGHT', 8, 17, 14, HUDG, 'left', 700);
      txt(c, 'SPEED', 8, h - 26, 11, '#9fb0bc'); txt(c, String(Math.round(o.speed)), 8, h - 8, 19, '#fff', 'left', 700); txt(c, 'M/S', 62, h - 8, 11, '#9fb0bc'); txt(c, 'G FORCE', w - 8, h - 26, 11, '#9fb0bc', 'right'); txt(c, o.g.toFixed(1), w - 8, h - 8, 19, o.g > 3.6 ? '#ff5038' : '#fff', 'right', 700); }); }
  function tankScreen(S, o){ S0(S, '#070a0e', (c, w, h) => { txt(c, 'SYSTEMS', 8, 17, 14, '#8fd8ff', 'left', 700); txt(c, o.fuel > 0 ? (o.on ? 'ENGINES ON' : 'READY') : 'EMPTY', w - 8, 17, 13, o.fuel > 0 ? HUDG : '#ff5038', 'right');
      [['FUEL', o.fuel, '#ff9a40'], ['OXYGEN', o.fuel * 0.96 + 0.02, '#5ec8ff']].forEach(([n, f, col], i) => { const x = 26 + i * 66, y = 38, H = h - 96; c.strokeStyle = '#c4cad1'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, 42, H, 16); c.stroke(); c.save(); c.beginPath(); c.roundRect(x + 3, y + 3, 36, H - 6, 13); c.clip(); const lv = y + 3 + (H - 6) * (1 - f); c.fillStyle = col; c.beginPath(); c.moveTo(x, y + H); for (let q = 0; q <= 8; q++) c.lineTo(x + q * 5.3, lv + Math.sin(o.t * 5 + q) * 1.6); c.lineTo(x + 42, y + H); c.fill(); c.restore(); txt(c, n, x + 21, h - 40, 11, '#cfd6dc', 'center'); txt(c, `${Math.round(f * 100)}%`, x + 21, h - 22, 14, col, 'center', 700); });
      [['CABIN AIR', '98%'], ['TEMP', '22 °C'], ['POWER', '100%'], ['RADIO', 'OK'], ['HATCH', 'CLOSED']].forEach(([n, v], i) => { const y = 58 + i * 28; txt(c, n, 168, y, 13, '#9fb0bc'); txt(c, v, w - 10, y, 13, HUDG, 'right', 700); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(168, y + 7, w - 178, 1); }); }); }

  /* ================= sitting in it: head movement, shaking, lights, warnings ================= */
  const _o = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), night = () => clamp(game.darkness * 1.5 - 0.15, 0, 1);
  // every head movement is a soft spring, so nothing ever jumps
  const headOf = R => R.head || (R.head = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, acc: 0, buf: 0 });
  const ease = (h, k, to, r, dt) => { h[k] += (to - h[k]) * (1 - Math.exp(-r * dt)); };
  // put the cockpit where the camera is, then move the pilot's head inside it
  /* The inside is drawn in the front 0.2% of the depth range (NEAR above). Bodywork or a wall lying exactly on the camera's
     near limit lands in that same part and shows through as thin lines, so while you sit inside, everything else starts just
     behind it (a bit more than 0.2%, because smoothed edges reach slightly further). Set by two empty meshes (first and last drawn), so shadows and other pictures keep the full range. */
  function keepFront(rig){
    const range = near => r => r.getContext().depthRange(near, 1), all = range(0), rest = range(0.01);
    rig.traverse(m => { if (m.isMesh){ m.onBeforeRender = all; m.onAfterRender = rest; } });
    for (const last of [false, true]){
      const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: last }));
      m.frustumCulled = false; m.renderOrder = last ? 1e9 : -1e9; m[last ? 'onAfterRender' : 'onBeforeRender'] = last ? all : rest; rig.add(m);
    }
    rig.userData.front = true;
  }
  function sit(rig, cam, h, dt, buf){
    if (!rig.userData.front) keepFront(rig);
    const w = LG.wobble, t = game.time, sh = game.camShakeK === 0 ? 0 : 1, b = buf * sh, look = clamp(game.lookYaw || 0, -2.4, 2.4), side = Math.min(1, Math.abs(look) / 1.4);
    rig.visible = true; rig.position.copy(cam.position); rig.quaternion.copy(cam.quaternion); rig.updateMatrixWorld(true); rig.userData.LT.uInv.value.copy(rig.matrixWorld).invert();
    _o.set(h.x + Math.sin(-look) * 0.06 + w(t * 41) * b, h.y + w(t * 47 + 5) * b * 1.3, h.z + w(t * 37 + 9) * b * 0.5).applyQuaternion(cam.quaternion); cam.position.add(_o);
    _e.set(h.pitch + clamp(game.lookPitch || 0, -1.1, 0.9) + w(t * 33 + 2) * b * 0.5, h.yaw + look, h.roll + w(t * 29 + 4) * b * 0.4, 'YXZ'); cam.quaternion.multiply(_q.setFromEuler(_e)); cam.updateMatrixWorld();
  }
  const beep = (R, k, on, gap, dt, f) => { const T = R.beeps || (R.beeps = {}); if (!on){ T[k] = 0; return; } T[k] = (T[k] || 0) - dt; if (T[k] <= 0){ T[k] = gap; f(); } };
  const blink = r => game.time * r % 1 < 0.6;
  const gearLamp = (m, s) => { if (m.userData.s !== s){ m.userData.s = s; const k = s ? HDR * 0.9 : 1; s === 1 ? m.material.color.setRGB(0.1 * k, 0.8 * k, 0.2 * k) : s === 2 ? m.material.color.setRGB(1.0 * k, 0.1 * k, 0.06 * k) : m.material.color.setRGB(0.03, 0.05, 0.04); } };
  function jetTick(rig, cam, pl, dt){
    const R = rig.userData, h = headOf(R), LT = R.LT, N = night(), dead = pl.crash > 0, ab = game.nosOn && !pl.out && !dead, g = pl.gLoad || 1, mach = pl.v / SOUND, vy = Math.sin(pl.p) * pl.v;
    if (Math.abs(pl.v - h.v) > 40) h.v = pl.v; const acc = dt > 0 ? clamp((pl.v - h.v) / dt, -25, 25) : 0; h.v = pl.v; ease(h, 'acc', acc, 4, dt);
    // leaning into turns, sinking under g, pushed back by the engine; the eyes look a little into the turn
    const bank = Math.sin(pl.r) * (Math.cos(pl.r) > 0 ? 1.2 : 0.4);   // upside down you hang in your straps instead of leaning
    ease(h, 'x', -bank * 0.05, 3.5, dt); ease(h, 'y', clamp(-(g - 1) * 0.007, -0.05, 0.02), 5, dt); ease(h, 'z', clamp(h.acc * 0.0028, -0.03, 0.045) + (ab ? 0.02 : 0), 4, dt); ease(h, 'yaw', bank * 0.11, 3, dt); ease(h, 'pitch', clamp((pl.stick || 0) * 0.035 - (g > 5 ? (g - 5) * 0.01 : 0), -0.06, 0.05), 4, dt); ease(h, 'roll', -bank * 0.06, 3, dt);
    const ground = pl.y <= 0.05, nearMach = clamp(1 - Math.abs(mach - 0.98) / 0.09, 0, 1); ease(h, 'buf', clamp((pl.v - 140) / 260, 0, 1) * 0.0016 + nearMach * 0.0055 + (ab ? 0.0014 : 0) + (pl.stall ? 0.005 : 0) + (ground ? Math.min(1, pl.v / 60) * 0.0022 : 0) + clamp((g - 5) / 4, 0, 1) * 0.002 + (pl.low || 0) * 0.0035 + Math.min(1, game.shake) * 0.008, 6, dt);
    sit(rig, cam, h, dt, h.buf);
    // light: the real sun and sky outside; at night soft green lamps and glowing letters
    const s = LG.sun, a = LG.hemi; LT.uSunD.value.copy(LG.sunDir); LT.uSunC.value.copy(s.color).multiplyScalar(s.intensity * 0.95 * (1 - N * 0.75)); LT.uAmb.value.copy(a.color).multiplyScalar(a.intensity * 0.85 * (1 - N * 0.72)).addScalar(0.16 * (1 - N) + 0.03); LT.uFlood.value.setRGB(0.28 * N, 0.52 * N, 0.42 * N); LT.uGlow.value = 0.06 + N * 0.95;
    // your hands follow what you do
    const st = pl.stick || 0, si = (keys.left ? 1 : 0) - (keys.right ? 1 : 0); R.sx = (R.sx || 0) + (si - (R.sx || 0)) * Math.min(1, dt * 9); R.stick.rotation.set(st * 0.24, 0, R.sx * 0.26); R.thr.position.z = -0.4 + (pl.rev || 0) * 0.04 - (pl.thr || 0) * 0.12 - (ab ? 0.025 : 0);
    [pl.v * 3.6 / 1500, pl.y / 1000, g / 10].forEach((f, i) => { const n = R.needles[i], to = PI * 0.75 - clamp(f, 0, 1) * PI * 1.5; n.rotation.z += (to - n.rotation.z) * Math.min(1, dt * 8); });
    // the wheel lever follows your choice; a light is green when its leg is locked down, red while it moves (all blink red when you forgot them), dark when it is up
    { const T = pl.mesh.userData.gearT || 0, to = pl.gearDown ? 0.5 : -0.5; R.gk = R.gk === undefined ? to : R.gk + (to - R.gk) * Math.min(1, dt * 10); R.gearL.rotation.x = R.gk;
      R.gearLights.forEach((m, i) => { const u = legUp(T, i), s = u === 0 && !pl.belly ? 1 : pl.gearWarn || pl.belly ? (blink(3) ? 2 : 0) : u < 1 ? 2 : 0; gearLamp(m, s); }); gearLamp(R.gearL.userData.r, pl.gearWarn || pl.belly ? (blink(3) ? 2 : 0) : T > LOCK && T < 1 ? 2 : 0); }
    // warnings: lights and sounds
    const air = clamp(1 - (pl.y - 450) / 450, 0, 1), fuel = game.nos / LG.nosCap(), W = { pull: !ground && pl.trick !== 'loop' && vy < -12 && pl.y < -vy * 4.5, stall: !!pl.stall && pl.y > 5, g: g > 7.5, fuel: fuel < 0.18 || !!pl.abDry, air: !!pl.out || air < 0.45, ab, brk: pl.brk > 0.05, rev: pl.rev > 0.05 }; if (dead) for (const k in W) W[k] = false;
    for (const k in R.lamps) setLamp(R.lamps[k], W[k] && (k === 'ab' || k === 'brk' || (k === 'rev' && pl.rev > 0.95) || blink(k === 'pull' || k === 'stall' ? 4 : 1.6)));
    const b = LG.blip; beep(R, 'pull', W.pull, 0.42, dt, () => { b(700, 0.1, 'square'); setTimeout(() => b(1050, 0.14, 'square'), 130); }); beep(R, 'fuel', keys.nos && W.fuel, 2.4, dt, () => { b(520, 0.09, 'square'); setTimeout(() => b(420, 0.12, 'square'), 140); }); beep(R, 'air', W.air, 3, dt, () => b(620, 0.16, 'square')); beep(R, 'g', W.g, 0.8, dt, () => b(940, 0.07, 'square'));
    // screens: one picture at a time, so no single frame has to draw them all
    R.heat = (R.heat === undefined ? 200 : R.heat); R.heat += ((pl.out ? 120 : 260 + Math.max(pl.thr, (pl.revP || 0) * 0.6) * 420 + (ab ? 240 : 0)) - R.heat) * Math.min(1, dt * 0.8);
    R.hud.t -= dt; if (R.hud.t <= 0){ R.hud.t = 1 / 30; drawJetHUD(R.hud, pl); return; }
    R.next = (R.next || 0) - dt; if (R.next > 0) return; R.next = 1 / 24; const i = R.turn = ((R.turn || 0) + 1) % 3;
    if (i === 0){ let near = null, bd = 1e9; for (const A of [...LG.ISLANDS, ...AIRPORTS]){ const d = Math.hypot((A.rx || A.x) - pl.x, (A.rz0 === undefined ? A.z : (A.rz0 + A.rz1) / 2) - pl.z) - (A.r || 0); if (d < bd){ bd = d; near = A.name; } } const city = Math.hypot(pl.x, pl.z) < 900;
      mapScreen(R.scr[0], { ISLANDS: LG.ISLANDS, BRIDGES: LG.BRIDGES, AIRPORTS, mapC: LG.mapC }, { x: pl.x, z: pl.z, h: pl.h, range: clamp(900 + pl.y * 3 + pl.v * 4, 900, 3600), way: game.waypoint, name: (city ? 'CHENNAI' : bd < 900 ? near || 'SEA' : 'OPEN SEA').toUpperCase().slice(0, 22) }); }
    else if (i === 1){ const list = AIRPORTS.map(A => ({ x: A.rx, z: (A.rz0 + A.rz1) / 2, port: true })); for (const o of planes) if (o !== pl && o.mesh.visible) list.push({ x: o.x, z: o.z, y: o.y, name: 'JET' }); const AC = LG.AC; if (AC && AC.ai) for (const P of AC.ai) if (P.m.visible) list.push({ x: P.x, z: P.z, y: P.y, name: 'AIRLINER' }); if (AC && AC.heli && AC.heli.mesh && AC.heli.mesh.visible) list.push({ x: AC.heli.x, z: AC.heli.z, y: AC.heli.y, name: 'HELI' }); radarScreen(R.scr[1], { t: game.time, x: pl.x, z: pl.z, h: pl.h, list }); }
    else engineScreen(R.scr[2], { rpm: pl.out ? 0.12 : 0.28 + Math.max(pl.thr, (pl.revP || 0) * 0.75) * 0.7 + (ab ? 0.02 : 0), heat: R.heat, fuel, air, noz: ab ? 1 : pl.thr > 0.05 ? 0.55 - pl.thr * 0.35 : 0.8, ab, out: pl.out, rev: pl.rev > 0.05 });
  }
  // o: speed, alt, fuel, g, status, space, on (engines), roll
  function capsuleTick(rig, cam, dt, o){
    const R = rig.userData, h = headOf(R), LT = R.LT, steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), st = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), g = o.g || 1, warp = o.space && game.warpOn;
    ease(h, 'x', -steer * 0.03, 2.5, dt); ease(h, 'y', o.space ? Math.sin(game.time * 0.7) * 0.006 : 0, 3, dt); ease(h, 'z', o.space ? (warp ? 0.05 : keys.gas ? 0.018 : Math.sin(game.time * 0.5) * 0.004) : clamp((g - 1) * 0.02, -0.02, 0.06), 3, dt); ease(h, 'yaw', steer * 0.06, 2.5, dt); ease(h, 'pitch', st * 0.03, 3, dt); ease(h, 'roll', -steer * 0.05, 2.5, dt);
    // launch shakes hard near the ground and while you push through thick air; space is quiet
    const thick = o.space ? 0 : Math.exp(-o.alt / 260) * clamp(o.speed / 60, 0, 1); ease(h, 'buf', (o.on && !o.space ? 0.0022 + thick * 0.0055 + Math.max(0, 1 - o.alt / 80) * 0.004 : 0) + (warp ? 0.0025 : 0) + Math.min(1, game.shake) * 0.007, 5, dt);
    sit(rig, cam, h, dt, h.buf);
    const N = o.space ? 0.75 : Math.max(night(), clamp(o.alt / 900, 0, 1) * 0.7); LT.uAmb.value.setRGB(0.92, 0.95, 1).multiplyScalar(1.75 - N * 0.8); LT.uFlood.value.setRGB(0.03 * N, 0.06 * N, 0.1 * N); LT.uGlow.value = 0.12 + N * 0.9; LT.uSunC.value.setRGB(0, 0, 0);
    R.sx = (R.sx || 0) + (steer - (R.sx || 0)) * Math.min(1, dt * 7); R.sy = (R.sy || 0) + (st - (R.sy || 0)) * Math.min(1, dt * 7); R.tk = (R.tk || 0) + ((keys.gas ? 1 : 0) - (R.tk || 0)) * Math.min(1, dt * 5); R.stick.rotation.set(R.sy * 0.22, 0, R.sx * 0.24); R.thr.rotation.x = 0.12 - R.tk * 0.36;
    // the toy: pressed towards you by gravity and thrust, floating free in space
    const T = R.toy, t = game.time, fl = o.space && !keys.gas && !warp; if (fl){ ease(T.rotation, 'x', Math.sin(t * 0.43) * 0.55 - 0.95, 1.2, dt); ease(T.rotation, 'z', Math.sin(t * 0.31 + 1) * 1.0, 1.2, dt); } else { ease(T.rotation, 'x', -1.15 + LG.wobble(t * 9) * h.buf * 14, 3, dt); ease(T.rotation, 'z', steer * 0.3, 3, dt); }
    T.rotation.y = Math.sin(t * 0.37) * (fl ? 1.4 : 0.25);
    const W = { engine: o.on, fuel: !o.space && o.fuel < 0.2, g: !o.space && g > 3.7, space: o.space }; for (const k in R.lamps) setLamp(R.lamps[k], W[k] && (k === 'engine' || k === 'space' || blink(1.8)));
    const b = LG.blip; beep(R, 'fuel', W.fuel && o.fuel > 0, 1.6, dt, () => { b(520, 0.09, 'square'); setTimeout(() => b(420, 0.12, 'square'), 140); }); beep(R, 'g', W.g, 1.1, dt, () => b(900, 0.08, 'square'));
    R.next = (R.next || 0) - dt; if (R.next > 0) return; R.next = 1 / 24; const i = R.turn = ((R.turn || 0) + 1) % 3; o.t = t; [pathScreen, flightScreen, tankScreen][i](R.scr[i], o);
  }
  const parts = { V3, M4, bag, box, cyl, ball, tube, soft, cabinMat, glassMat, glowMat, hand, light, panel, panelMesh, headOf, ease, sit, night, FONT, WHITE, screen, lamp, setLamp, gearLamp, blink, cable, mapScreen, radarScreen, HDR, S0, txt, dial, seed: n => { const o = sd; sd = n; return o; }, shared: new Set([scratch, WHITE, BLACK]) };   // for the insides of cars (src/vehicles/cabin.ts) and the airliner (src/features/airliner/cockpit.ts)
  return { jet, capsule, jetTick, capsuleTick, parts };
}
