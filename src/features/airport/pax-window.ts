// @ts-nocheck — same style as ./index.ts (legacy names come in through L)
import { L as LG, $, SET, clamp, game, lerp } from '@core';

/* ---------- the window seat on a passenger flight ----------
   Everything here is built once, the first time you fly, and only shows while you sit at the window:
   - the cabin: wall panels with seams round a deep oval window, a sliding window shade (B), the seat in front and the
     armrest, the overhead panel with a reading light and the seat-belt sign (it lights up with a "ding"). The cabin is
     lit by the daylight coming in through the window, and by warm cabin lights at night.
   - the glass: rain drops that run sideways faster and faster, a scratched inner pane with its little breather hole, frost
     round the edges up high, a white-out inside a cloud, a faint reflection of the cabin at night.
   - the wing: flaps and slats that slide out for take-off and landing, spoilers that pop up when the wheels touch, panel
     lines, a blinking green light and white strobe, a spinning engine fan, hot shimmering air behind it on the runway.
   - outside: cloud puffs to fly through, taxiway signs and runway distance boards at every airport.
   The cabin is a little stage set fixed to the camera (drawn after the world, so nothing outside pokes through it). */
export function paxWindow(X){
  const { AC, acCanvas, acG, acCyl, acMesh, acVCs, acVC, acDotTex, acNight, acNoise } = X;
  const { renderer, scene, camera, GFX_HIGH, toBus, blip, AIRPORTS } = X;
  const HI = !!GFX_HIGH;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _c = new THREE.Color();
  // where you sit (in the plane's own space, before its 0.92 scale) and where you look: back along the wing, a bit down
  const EYE = V3(-1.95, 4.3, 6.2), LOOK = V3(-1, -0.58, -1.02).normalize(), LOOK2 = V3(-1, -0.5, -1.65).normalize(), _gz = new THREE.Vector3();
  // the eye drifts: engine and its fan on the ground, the wing (slats, flaps, spoilers) once flying and on the landing roll
  let W = null;

  /* ===== small helpers ===== */
  // a piece of the cabin: non-indexed, with a colour per vertex (attribute cc)
  function piece(geo, hex){
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++){ a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('cc', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g;
  }
  function join(list){
    const out = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['cc', 3]]){ let len = 0; for (const g of list) len += g.attributes[k].array.length; const a = new Float32Array(len); let o = 0; for (const g of list){ a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, n)); }
    return out;
  }
  const moved = (g, x, y, z, rx, ry, rz) => { g.rotateX(rx || 0); g.rotateY(ry || 0); g.rotateZ(rz || 0); g.translate(x || 0, y || 0, z || 0); return g; };
  // a soft rounded block (an extruded rounded rectangle): w across, h tall, d deep
  function softBox(w, h, d, r, seg){
    const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2; r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const b = Math.min(r * 0.6, d * 0.3), g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: seg || 3, curveSegments: seg || 3 });
    g.translate(0, 0, -(d - b * 2) / 2); return g;
  }
  // a thin plate between four corners (a, b along one edge, c, d along the other), th thick, pushed down
  function plate(a, b, c, d, th){
    const P = [a, b, c, d].map(p => p.clone()), Q = P.map(p => p.clone().add(V3(0, -th, 0)));
    const pos = [], add = (...v) => v.forEach(p => pos.push(p.x, p.y, p.z));
    add(P[0], P[2], P[1], P[1], P[2], P[3]); add(Q[0], Q[1], Q[2], Q[1], Q[3], Q[2]);
    for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) add(P[i], P[j], Q[i], P[j], Q[j], Q[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  const hash = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };

  /* ===== the cabin's light: daylight through the window, warm lamps at night ===== */
  const CU = {
    uAmb: { value: new THREE.Color() }, uWin: { value: new THREE.Color() }, uWarm: { value: new THREE.Color() }, uWinP: { value: V3(0, 0, -1.3) },
    uLamp: { value: new THREE.Color() }, uLampP: { value: V3(0.6, 0.6, -0.9) }, uBelt: { value: 0 }, uLampOn: { value: 0 },
  };
  const CAB_VS = `attribute vec3 cc; varying vec2 vUv; varying vec3 vC, vN, vP;
    void main(){ vUv = uv; vC = cc; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const CAB_FS = `uniform sampler2D map; uniform vec3 uAmb, uWin, uWarm, uWinP, uLamp, uLampP; uniform float uBelt, uLampOn, uTrans;
    #ifdef EM
    uniform sampler2D emMap;
    #endif
    varying vec2 vUv; varying vec3 vC, vN, vP;
    void main(){
      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
      vec3 alb = texture2D(map, vUv).rgb * vC;
      // daylight from the window: strongest on what faces it and close to it
      vec3 Lw = uWinP - vP; float dw = length(Lw); Lw /= dw;
      vec3 win = uWin * (0.25 + 0.75 * max(dot(N, Lw), 0.0)) / (1.0 + dw * dw * 0.55);
      // the warm cabin lights from the ceiling, and the reading light's pool
      vec3 warm = uWarm * (0.55 + 0.45 * N.y);
      vec3 Ll = uLampP - vP; float dl = length(Ll); vec3 lamp = uLamp * max(dot(N, Ll / dl), 0.0) / (1.0 + dl * dl * 5.0);
      vec3 col = alb * (uAmb + win + warm + lamp + uWin * uTrans);   // uTrans: the shade glows with the light behind it
      #ifdef EM
      vec3 em = texture2D(emMap, vUv).rgb;
      col += em.r * vec3(1.0, 0.62, 0.16) * 1.6 * uBelt + em.g * vec3(1.0, 0.85, 0.6) * 1.4 * uLampOn;
      #endif
      gl_FragColor = vec4(col, 1.0);
    }`;
  function cabMat(map, em, trans){
    const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ map: { value: map }, uTrans: { value: trans || 0 } }, em ? { emMap: { value: em } } : {}, CU), vertexShader: CAB_VS, fragmentShader: CAB_FS, transparent: true, depthWrite: true });
    if (em) m.defines = { EM: 1 }; return m;
  }

  /* ===== textures (all drawn here) ===== */
  // the wall: 4.8 m across (x -2.4..2.4), 3.4 m tall (y -1.8..1.6) around the window at the middle
  const WX0 = -2.4, WX1 = 2.4, WY0 = -1.8, WY1 = 1.6;
  function wallTex(){
    const S = HI ? 1 : 0.5;
    return acCanvas(1024 * S, 728 * S, (g, w, h) => {
      const X = x => (x - WX0) / (WX1 - WX0) * w, Y = y => (1 - (y - WY0) / (WY1 - WY0)) * h, U = m => m / (WX1 - WX0) * w;
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#efeae2'); gr.addColorStop(0.62, '#e8e2d6'); gr.addColorStop(1, '#d6cfc2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      // the fine grain of the plastic
      for (let n = 0; n < 9000 * S; n++){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,80,70' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      // the lower sidewall: a darker panel with an air grille near the floor
      g.fillStyle = 'rgba(120,110,95,.18)'; g.fillRect(0, Y(-1.02), w, h);
      g.fillStyle = 'rgba(40,36,32,.55)'; for (let x = -2.3; x < 2.3; x += 0.06) g.fillRect(X(x), Y(-1.5), U(0.03), Y(-1.66) - Y(-1.5));
      // seams between the panels: a dark gap with a light edge
      const seamV = x => { g.fillStyle = 'rgba(70,62,54,.55)'; g.fillRect(X(x) - 1.5 * S, 0, 3 * S, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X(x) + 1.5 * S, 0, 1.5 * S, h); };
      const seamH = y => { g.fillStyle = 'rgba(70,62,54,.5)'; g.fillRect(0, Y(y) - 1.5 * S, w, 3 * S); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(0, Y(y) + 1.5 * S, w, 1.5 * S); };
      for (const x of [-0.81, 0.81, -2.43 + 0.81 * 0, 2.43]) seamV(x);
      seamH(-1.02); seamH(1.3);
      // little screws along the seams
      g.fillStyle = 'rgba(90,84,76,.6)'; for (const x of [-0.84, 0.84]) for (let y = -0.9; y < 1.3; y += 0.36){ g.beginPath(); g.arc(X(x), Y(y), 2.2 * S, 0, 7); g.fill(); }
      // the windows next to yours (their shades are down)
      for (const cx of [-1.62, 1.62]){
        const a = 0.36, b = 0.5;
        g.save(); g.translate(X(cx), Y(0)); g.scale(U(a), Y(0) - Y(b));
        g.beginPath(); g.arc(0, 0, 1.24, 0, 7); const rg = g.createRadialGradient(0, -0.2, 0.2, 0, 0, 1.25); rg.addColorStop(0, '#f6f2ea'); rg.addColorStop(0.85, '#e4ddd0'); rg.addColorStop(1, '#bdb4a5'); g.fillStyle = rg; g.fill();
        g.beginPath(); g.arc(0, 0, 1.0, 0, 7); g.fillStyle = '#c9c1b2'; g.fill();
        g.beginPath(); g.arc(0, 0, 0.94, 0, 7); g.fillStyle = '#ebe6dc'; g.fill();
        g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = -0.9; y < 0.9; y += 0.12) g.fillRect(-1, y, 2, 0.02);
        g.fillStyle = '#b3aa9a'; g.fillRect(-0.4, 0.62, 0.8, 0.1);
        g.restore();
      }
      // a faint smudge where heads lean on the wall
      const sm = g.createRadialGradient(X(-0.55), Y(0.35), 0, X(-0.55), Y(0.35), U(0.4)); sm.addColorStop(0, 'rgba(120,100,80,.07)'); sm.addColorStop(1, 'rgba(120,100,80,0)'); g.fillStyle = sm; g.fillRect(0, 0, w, h);
    });
  }
  const fabricTex = () => { const t = acCanvas(HI ? 256 : 128, HI ? 256 : 128, (g, w, h) => {
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2){ const v = 170 + ((x / 2 + y / 2) % 2) * 30 + Math.random() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
    // a little pattern woven in (small diamonds)
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32){ g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.closePath(); g.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; };
  // the overhead panel: grey plastic, two reading lights, the seat-belt sign, a call button, two air nozzles. EM: what glows
  function psuTex(em){
    return acCanvas(HI ? 1024 : 512, HI ? 192 : 96, (g, w, h) => {
      const k = w / 1024;
      if (em){ g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      else { g.fillStyle = '#d9d5cd'; g.fillRect(0, 0, w, h); for (let n = 0; n < 2500 * k; n++){ g.fillStyle = `rgba(80,70,60,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.fillStyle = 'rgba(60,54,48,.5)'; g.fillRect(0, 0, w, 5 * k); g.fillRect(0, h - 5 * k, w, 5 * k); for (const x of [250, 420, 740]) g.fillRect(x * k, 0, 3 * k, h); }
      // reading lights (round), left one is yours
      for (const [x, mine] of [[330, false], [840, true]]){
        if (!em){ g.fillStyle = '#9a958c'; g.beginPath(); g.arc(x * k, 96 * k, 40 * k, 0, 7); g.fill(); g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(x * k, 96 * k, 30 * k, 0, 7); g.fill(); }
        else if (mine){ const r = g.createRadialGradient(x * k, 96 * k, 0, x * k, 96 * k, 34 * k); r.addColorStop(0, '#0f0'); r.addColorStop(0.8, '#0a0'); r.addColorStop(1, '#000'); g.fillStyle = r; g.beginPath(); g.arc(x * k, 96 * k, 34 * k, 0, 7); g.fill(); }
      }
      // air nozzles
      if (!em) for (const x of [110, 190]){ g.fillStyle = '#8a857c'; g.beginPath(); g.arc(x * k, 96 * k, 26 * k, 0, 7); g.fill(); g.fillStyle = '#3a3733'; g.beginPath(); g.arc(x * k, 96 * k, 8 * k, 0, 7); g.fill(); }
      // the seat-belt sign: a lit box with a buckled belt
      const bx = 520 * k, by = 50 * k, bw = 160 * k, bh = 92 * k;
      if (!em){ g.fillStyle = '#2b2925'; g.fillRect(bx - 6 * k, by - 6 * k, bw + 12 * k, bh + 12 * k); g.fillStyle = '#4a463e'; g.fillRect(bx, by, bw, bh); }
      g.strokeStyle = em ? '#f00' : '#7a7266'; g.fillStyle = em ? '#f00' : '#7a7266'; g.lineWidth = 9 * k; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx + 22 * k, by + 58 * k); g.quadraticCurveTo(bx + 50 * k, by + 30 * k, bx + 70 * k, by + 46 * k); g.stroke();
      g.beginPath(); g.moveTo(bx + 138 * k, by + 58 * k); g.quadraticCurveTo(bx + 110 * k, by + 30 * k, bx + 92 * k, by + 46 * k); g.stroke();
      g.fillRect(bx + 66 * k, by + 34 * k, 30 * k, 24 * k);
      // the call button (an attendant figure)
      if (!em){ g.fillStyle = '#ece8df'; g.beginPath(); g.arc(960 * k, 96 * k, 26 * k, 0, 7); g.fill(); g.fillStyle = '#4a7fd0'; g.beginPath(); g.arc(960 * k, 86 * k, 7 * k, 0, 7); g.fill(); g.fillRect(952 * k, 95 * k, 16 * k, 18 * k); }
    });
  }
  const shadeTex = () => acCanvas(HI ? 256 : 128, HI ? 512 : 256, (g, w, h) => {
    g.fillStyle = '#ece7dc'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += h / 40){ g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, w, h / 120); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y + h / 120, w, h / 160); }
    for (let n = 0; n < 1500; n++){ g.fillStyle = `rgba(90,80,70,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    // the handle at the bottom edge
    g.fillStyle = '#b6ad9c'; g.fillRect(0, h * 0.94, w, h * 0.06); g.fillStyle = '#958b79'; g.fillRect(w * 0.3, h * 0.955, w * 0.4, h * 0.03);
  });
  // the inner pane: fine scratches and a few smears (white on black: how much each spot catches the light)
  const scratchTex = () => acCanvas(HI ? 512 : 256, HI ? 512 : 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let n = 0; n < (HI ? 140 : 70); n++){
      const x = Math.random() * w, y = Math.random() * h, l = 8 + Math.random() * (Math.random() < 0.15 ? 120 : 40), a = Math.random() * Math.PI;
      g.strokeStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.45})`; g.lineWidth = 0.6 + Math.random() * 0.8;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // circular wiping marks
    for (let n = 0; n < 6; n++){ g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 10; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 30 + Math.random() * 80, Math.random() * 6, Math.random() * 6 + 2); g.stroke(); }
  });
  // the engine fan: swept blades round a dark hub; the blurred one is what you see when it spins fast
  function fanTex(blur){
    return acCanvas(256, 256, (g, w) => {
      const c = w / 2; g.fillStyle = '#16181c'; g.fillRect(0, 0, w, w);
      const n = 22;
      if (blur){
        const r = g.createRadialGradient(c, c, 20, c, c, c); r.addColorStop(0, '#3a3e46'); r.addColorStop(0.5, '#5c626c'); r.addColorStop(0.9, '#6a707a'); r.addColorStop(1, '#2a2d33'); g.fillStyle = r; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
        for (let k = 0; k < 40; k++){ g.strokeStyle = `rgba(${k % 2 ? '200,205,215' : '20,22,26'},.08)`; g.lineWidth = 3; g.beginPath(); g.arc(c, c, 24 + k * 2.6, 0, 7); g.stroke(); }
      } else {
        for (let i = 0; i < n; i++){
          const a0 = i / n * Math.PI * 2;
          g.beginPath(); g.moveTo(c + Math.cos(a0) * 22, c + Math.sin(a0) * 22);
          for (let r = 22; r <= c - 4; r += 6){ const a = a0 + (r - 22) / (c - 26) * 0.55; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
          for (let r = c - 4; r >= 22; r -= 6){ const a = a0 + (r - 22) / (c - 26) * 0.55 + 0.17; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
          g.closePath(); const lg = g.createLinearGradient(c, c, c + Math.cos(a0 + 0.3) * c, c + Math.sin(a0 + 0.3) * c); lg.addColorStop(0, '#4a4f58'); lg.addColorStop(1, i % 2 ? '#9aa1ac' : '#8a919c'); g.fillStyle = lg; g.fill();
        }
      }
      g.fillStyle = '#2a2d33'; g.beginPath(); g.arc(c, c, 24, 0, 7); g.fill();
      // the dark ring round the edge makes the intake look deep
      const e = g.createRadialGradient(c, c, c * 0.78, c, c, c); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = e; g.fillRect(0, 0, w, w);
    });
  }
  // the spinner's white swirl (it shows how fast the fan turns)
  const swirlTex = () => acCanvas(128, 64, (g, w, h) => { g.fillStyle = '#23262c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f2f2'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.35, h * 0.35, w * 0.5, 0); g.stroke(); });
  // panel lines, rivets and walkway marks on top of the wing (u: root → tip, v: trailing → leading edge)
  function wingTex(){
    return acCanvas(HI ? 1024 : 512, HI ? 512 : 256, (g, w, h) => {
      const k = w / 1024; g.clearRect(0, 0, w, h);
      // wing shape (in its own units): x 1.2..13.6 out from the body, z -5..3 back to front (before the -1.2 shift)
      const X = x => (x - 1.0) / 12.8 * w, Z = z => (1 - (z + 5.2) / 8.4) * h;
      const le = x => x < 5.6 ? 3.0 - (x - 1.2) / 4.4 * 2.6 : 0.4 - (x - 5.6) / 8 * 4.0, te = x => x < 5.6 ? -3.4 - (x - 1.2) / 4.4 * 0.2 : -3.6 - (x - 5.6) / 8 * 1.4;
      const line = (pts, col, lw) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); };
      const span = f => { const p = []; for (let x = 1.3; x <= 13.5; x += 0.25) p.push([x, te(x) + (le(x) - te(x)) * f]); return p; };
      // spars and stringers (spanwise), ribs (chordwise)
      for (const f of [0.18, 0.72]) line(span(f), 'rgba(40,44,52,.55)', 3);
      for (const f of [0.32, 0.45, 0.58]) line(span(f), 'rgba(40,44,52,.22)', 2);
      for (let x = 1.8; x < 13.4; x += 0.95) line([[x, te(x) + 0.12], [x, le(x) - 0.12]], 'rgba(40,44,52,.28)', 2);
      // rivets along the spars
      g.fillStyle = 'rgba(30,34,40,.5)'; for (const f of [0.18, 0.72]) for (let x = 1.4; x < 13.4; x += 0.16){ const z = te(x) + (le(x) - te(x)) * f; g.fillRect(X(x) - 1.5 * k, Z(z) + 5 * k, 3 * k, 3 * k); g.fillRect(X(x) - 1.5 * k, Z(z) - 8 * k, 3 * k, 3 * k); }
      // the flap, spoiler and slat edges (darker lines)
      line(span(0.16), 'rgba(20,22,26,.7)', 3); line(span(0.92), 'rgba(20,22,26,.55)', 3);
      // a dark walkway by the body with its edge marks, and a "NO STEP" note
      g.fillStyle = 'rgba(45,48,56,.55)'; g.beginPath(); g.moveTo(X(1.3), Z(te(1.3) + 1.2)); g.lineTo(X(3.2), Z(te(3.2) + 1.2)); g.lineTo(X(3.2), Z(le(3.2) - 1.6)); g.lineTo(X(1.3), Z(le(1.3) - 1.6)); g.fill();
      g.fillStyle = 'rgba(20,22,26,.6)'; g.font = `700 ${30 * k}px sans-serif`; g.textAlign = 'center';
      for (const x of [5.2, 8.2]){ g.save(); g.translate(X(x), Z((le(x) + te(x)) / 2 - 0.3)); g.fillText('NO STEP', 0, 0); g.restore(); }
      // the fuel cap
      g.strokeStyle = 'rgba(20,22,26,.6)'; g.lineWidth = 3 * k; g.beginPath(); g.arc(X(9.6), Z((le(9.6) + te(9.6)) / 2 + 0.5), 14 * k, 0, 7); g.stroke();
      // a soft dirty streak behind the engine
      const sg = g.createLinearGradient(X(5.2), 0, X(6.6), 0); sg.addColorStop(0, 'rgba(60,60,64,0)'); sg.addColorStop(0.5, 'rgba(60,60,64,.18)'); sg.addColorStop(1, 'rgba(60,60,64,0)'); g.fillStyle = sg; g.fillRect(X(5.2), Z(1.0), X(6.6) - X(5.2), Z(-4.2) - Z(1.0));
    });
  }
  // a soft cloud puff (white, alpha in the red channel... no: plain RGBA)
  const puffTex = () => acCanvas(HI ? 128 : 64, HI ? 128 : 64, (g, w) => {
    g.clearRect(0, 0, w, w);
    for (let n = 0; n < 26; n++){ const a = Math.random() * 6.28, r = Math.random() * w * 0.22, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * 0.7, s = w * (0.12 + Math.random() * 0.16);
      const rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, w); }
  });

  /* ===== build (once) ===== */
  function build(){
    W = { TW: 0.52, EYE, LOOK, LOOK2, cull: new THREE.Matrix4(), cullOn: true, rig: new THREE.Group(), detail: new THREE.Group(), shade: 0.55, shadeT: 0.55, belt: 1, beltOn: true, flap: 0, spoil: 0, fanA: 0, fanW: 0, puffs: [], wk: 0, frost: 0, lay: '', snd: null, bump: 0, bumpT: 0, lampK: 0, parent: null };
    const rig = W.rig; rig.visible = false; rig.matrixAutoUpdate = true; scene.add(rig);
    const R = W.rig, A = 0.46, B = 0.62;   // the window's opening (half width, half height)
    W.A = A; W.B = B; cullPatch();
    /* the wall: one mesh of rings from the pane deep in the window, up over the rounded bezel, out to the edges */
    const wall = new THREE.Group(); wall.position.set(0, 0.02, -1.3); wall.rotation.set(0.08, 0.14, 0); R.add(wall); W.wall = wall;
    {
      const N = HI ? 72 : 44, rings = [[0.86, -0.17, 0xf2efe9], [0.875, -0.14, 0xf0ede7], [0.9, -0.1, 0xefebe4], [0.94, -0.055, 0xede8e0], [0.98, -0.02, 0xebe6dd], [1.01, 0.004, 0xf3efe8], [1.06, 0.018, 0xf6f2eb], [1.13, 0.014, 0xf1ece4], [1.19, 0.0, 0xe2dbcf], [1.21, -0.004, 0xffffff]];
      const OUT = [0.06, 0.16, 0.3, 0.5, 0.75, 1];
      const pos = [], uv = [], col = [], idx = [];
      const edge = (cx, cy) => { const tx = cx > 0 ? WX1 / cx : WX0 / cx, ty = cy > 0 ? WY1 / cy : WY0 / cy; const t = Math.min(Math.abs(tx), Math.abs(ty)); return [cx * t, cy * t]; };
      const nR = rings.length + OUT.length;
      for (let j = 0; j < nR; j++) for (let i = 0; i <= N; i++){
        const a = i / N * Math.PI * 2, ox = Math.cos(a) * A, oy = Math.sin(a) * B;
        let x, y, z, c;
        if (j < rings.length){ const [s, zz, hex] = rings[j]; x = ox * s; y = oy * s; z = zz; c = hex; }
        else { const t = OUT[j - rings.length], [ex, ey] = edge(ox, oy), s0 = rings[rings.length - 1][0]; x = lerp(ox * s0, ex, t); y = lerp(oy * s0, ey, t); z = 0; c = 0xffffff; }
        // the cabin wall curves in toward you at the top (and a little at the bottom)
        z += y > 0 ? y * y * 0.2 : y * y * 0.05;
        pos.push(x, y, z); uv.push((x - WX0) / (WX1 - WX0), (y - WY0) / (WY1 - WY0)); _c.setHex(c); col.push(_c.r, _c.g, _c.b);
      }
      for (let j = 0; j < nR - 1; j++) for (let i = 0; i < N; i++){ const a = j * (N + 1) + i, b = (j + 1) * (N + 1) + i; idx.push(a, b, b + 1, a, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cc', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      // drawn over anything of the plane that pokes in (and writes its depth for the rest)
      const m = new THREE.Mesh(g, cabMat(wallTex())); m.material.depthFunc = THREE.AlwaysDepth; m.renderOrder = 50; m.frustumCulled = false; wall.add(m);
    }
    /* the window shade: slides down inside the opening, behind the bezel */
    {
      const g = piece(new THREE.PlaneGeometry(A * 2.6, B * 2.7), 0xffffff); g.translate(0, B * 1.35, 0);
      const lip = piece(softBox(A * 1.5, 0.05, 0.035, 0.015, 2), 0xd4ccbd); lip.translate(0, 0.012, 0.016);
      const m = new THREE.Mesh(join([g, lip]), cabMat(shadeTex(), null, 0.55)); m.position.z = -0.05; m.renderOrder = 51; m.frustumCulled = false; wall.add(m); W.shadeM = m;
    }
    /* the glass: the pane deep in the window, with drops, frost, scratches and white-out drawn on it */
    {
      const g = new THREE.CircleGeometry(1, HI ? 48 : 32); g.scale(A * 0.875, B * 0.875, 1);
      const GU = W.GU = { uT: { value: 0 }, uRain: { value: 0 }, uSpd: { value: 0 }, uFrost: { value: 0 }, uWhite: { value: 0 }, uDay: { value: 1 }, uRefl: { value: 0 }, uAsp: { value: A / B }, uFogC: { value: new THREE.Color(1, 1, 1) }, tScr: { value: scratchTex() } };
      const mat = new THREE.ShaderMaterial({ uniforms: GU, transparent: true, depthWrite: false, premultipliedAlpha: true,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uT, uRain, uSpd, uFrost, uWhite, uDay, uRefl, uAsp; uniform vec3 uFogC; uniform sampler2D tScr; varying vec2 vUv;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
        vec4 C = vec4(0.0);
        void over(vec3 c, float k){ k = clamp(k, 0.0, 1.0); C = C * (1.0 - k) + vec4(c * k, k); }
        // one layer of rain on the outside of the glass: each column of drops slides along the air flow at its own pace
        vec3 drops(vec2 uv, float sc, float sd){
          vec2 dir = normalize(vec2(0.08 + uSpd * 2.6, -1.0 + uSpd * 0.55)), per = vec2(-dir.y, dir.x);
          vec2 r = vec2(dot(uv, per), dot(uv, dir)) * sc; float col = floor(r.x);
          r.y += uT * (0.05 + uSpd * 2.2) * (0.5 + h21(vec2(col, sd))) * sc * 0.35;
          vec2 id = vec2(col, floor(r.y)), f = fract(r) - 0.5;
          if (h21(id + sd) > 0.15 + uRain * 0.75) return vec3(0.0);
          vec2 p = f - (vec2(h21(id + sd + 3.1), h21(id + sd + 5.3)) - 0.5) * vec2(0.5, 0.4);
          float rad = 0.09 + 0.1 * h21(id + sd + 7.7), st = 1.0 + uSpd * 2.5;
          vec2 q = vec2(p.x, p.y * (p.y < 0.0 ? 1.0 / st : 1.0));
          float body = 1.0 - smoothstep(rad * 0.65, rad, length(q));
          float hl = (1.0 - smoothstep(0.0, rad * 0.45, length(q - vec2(-rad * 0.3, rad * 0.35)))) * body;
          float trail = (1.0 - smoothstep(0.012, 0.03 + rad * 0.15, abs(p.x))) * step(p.y, 0.0) * smoothstep(-0.5, -0.05, p.y) * min(1.0, uSpd * 4.0 + 0.15);
          return vec3(body, hl, trail);
        }
        void main(){
          vec2 p = vUv * 2.0 - 1.0; float r = length(p); vec2 u2 = vec2(vUv.x * uAsp, vUv.y);
          float lit = 0.12 + 0.88 * uDay;
          // thick glass at the rim looks darker
          over(vec3(0.05, 0.08, 0.09), smoothstep(0.78, 1.0, r) * 0.3);
          // inside a cloud: everything goes white, swirling
          if (uWhite > 0.001) over(uFogC, uWhite * (0.82 + 0.18 * vn(p * 3.0 + vec2(uT * 0.7, uT * 0.3))));
          // rain on the outside
          if (uRain > 0.001){
            vec3 d = drops(u2, 9.0, 0.0);
            #if ${HI ? 1 : 0}
            d = max(d, drops(u2 + 0.37, 15.0, 4.3) * 0.85);
            #endif
            over(vec3(0.78, 0.82, 0.88) * (0.3 + lit), d.z * 0.4);
            over(mix(vec3(0.1, 0.12, 0.14) * lit, vec3(1.0) * (0.4 + lit), d.y), d.x * 0.5 + d.y * 0.4);
          }
          // frost on the inner pane, up high: feathery crystals creeping in from the edge
          if (uFrost > 0.001){
            float fr = smoothstep(0.5, 1.0, r + (vn(p * 7.0) - 0.5) * 0.5 + (vn(p * 23.0) - 0.5) * 0.18) * uFrost;
            over(vec3(0.85, 0.92, 1.0) * (0.3 + lit * 0.8), fr * 0.75);
          }
          // scratches catch the light; at night the warm cabin shows faintly in the glass
          float sc = texture2D(tScr, vUv).r; over(vec3(1.0) * (0.5 + lit), sc * (0.02 + 0.06 * uDay));
          over(vec3(1.0, 0.72, 0.45), uRefl * (0.1 + 0.06 * (1.0 - r)));
          // the tiny breather hole near the bottom of the inner pane
          vec2 hp = vec2((vUv.x - 0.5) * uAsp, vUv.y - 0.12); over(vec3(0.05), (1.0 - smoothstep(0.006, 0.011, length(hp))) * 0.8);
          over(vec3(1.0), (1.0 - smoothstep(0.011, 0.016, length(hp))) * smoothstep(0.009, 0.011, length(hp)) * 0.35 * lit);
          gl_FragColor = C;
        }` });
      const m = new THREE.Mesh(g, mat); m.position.z = -0.168; m.renderOrder = 60; m.frustumCulled = false; wall.add(m); W.glass = m;
    }
    /* the seat in front (its back, at the left edge) and your armrest; fabric in the airline's colour, a white headrest cover */
    {
      const fab = fabricTex(), L = [];
      const sb = piece(softBox(0.62, 1.5, 0.26, 0.1, 3), 0x8a8f96); sb.rotateY(Math.PI / 2); L.push(sb);
      const cover = piece(softBox(0.46, 0.3, 0.04, 0.04, 2), 0xf4f2ee); cover.rotateY(Math.PI / 2); cover.translate(0.135, 0.5, 0.0); L.push(cover);
      const tray = piece(softBox(0.4, 0.32, 0.025, 0.03, 2), 0x6c6f75); tray.rotateY(Math.PI / 2); tray.translate(0.135, -0.08, 0.0); L.push(tray);
      const latch = piece(new THREE.BoxGeometry(0.02, 0.04, 0.08), 0x3a3c40); latch.translate(0.15, 0.1, 0); L.push(latch);
      const seat = new THREE.Mesh(join(L), cabMat(fab)); seat.renderOrder = 52; seat.frustumCulled = false; R.add(seat); W.seat = seat;
      const AL = [];
      const arm = piece(softBox(1.6, 0.075, 0.17, 0.035, 3), 0x8a8f96); AL.push(arm);
      const base = piece(softBox(1.6, 0.09, 0.14, 0.025, 2), 0x55585e); base.translate(0, -0.075, 0.01); AL.push(base);
      const ash = piece(new THREE.BoxGeometry(0.1, 0.012, 0.05), 0x9a9ca0); ash.translate(0.45, 0.04, 0.04); AL.push(ash);
      const armM = new THREE.Mesh(join(AL), cabMat(fab)); armM.renderOrder = 52; armM.frustumCulled = false; R.add(armM); W.arm = armM;
      W.nSeat = sb.attributes.position.count; W.nArm = arm.attributes.position.count;
    }
    /* the overhead panel: reading light, seat-belt sign, call button */
    {
      const g = piece(new THREE.PlaneGeometry(1.7, 0.32), 0xffffff);
      const lip = piece(softBox(1.74, 0.05, 0.07, 0.02, 2), 0xcdc8bf); lip.translate(0, -0.18, 0.015);
      const m = new THREE.Mesh(join([g, lip]), cabMat(psuTex(false), psuTex(true))); m.renderOrder = 52; m.frustumCulled = false; R.add(m); W.psu = m;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: acDotTex, color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
      glow.renderOrder = 70; R.add(glow); W.lampGlow = glow;
      const bg = new THREE.Sprite(new THREE.SpriteMaterial({ map: acDotTex, color: 0xffa030, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
      bg.renderOrder = 70; R.add(bg); W.beltGlow = bg;
    }
    buildWing(); buildSky(); buildSigns();
  }

  /* ===== the wing seen from the window (the right wing: x < 0 in the plane's space) ===== */
  const topY = x => 2.3 - 0.0701 * x;
  const zLE = x => { x = -x; return x < 5.6 ? 1.8 - (x - 1.2) / 4.4 * 2.6 : -0.8 - (x - 5.6) / 8 * 4.0; };
  const zTE = x => { x = -x; return x < 5.6 ? -4.6 - (x - 1.2) / 4.4 * 0.2 : -4.8 - (x - 5.6) / 8 * 1.4; };
  function buildWing(){
    const D = W.detail; D.visible = false;
    const grey = 0xc6cad1, dark = 0x9ea3ab;
    // a moving panel: geometry where it sits folded away, a hinge line, and how it moves out
    const mover = (geo, hex, hinge0, hinge1, out, shadow) => {
      const m = acMesh([acG(geo, hex)], acVCs, shadow); m.matrixAutoUpdate = false; D.add(m);
      return { m, h: hinge0.clone(), ax: hinge1.clone().sub(hinge0).normalize(), out: out.clone() };
    };
    const at = (x, f, dy) => V3(x, topY(x) + (dy || 0), zTE(x) + (zLE(x) - zTE(x)) * f);
    // flaps: tucked under the trailing edge; they slide back and turn down
    W.flaps = [[-1.5, -4.7], [-5.9, -10.4]].map(([x0, x1]) => {
      const c = 0.95, a = V3(x0, topY(x0) - 0.07, zTE(x0) + c - 0.12), b = V3(x1, topY(x1) - 0.07, zTE(x1) + c - 0.12);
      const g = plate(a, b, V3(x0, topY(x0) - 0.1, zTE(x0) + 0.02), V3(x1, topY(x1) - 0.1, zTE(x1) + 0.02), 0.08);
      return mover(g, grey, a, b, V3(0, -0.12, -0.72), true);
    });
    // the aileron near the tip (only a line, it doesn't move here): a darker plate on the trailing edge
    // spoilers: panels on top, ahead of the flaps; they flip up when the wheels touch
    W.spoils = [[-1.7, -4.6], [-6.1, -10.2]].map(([x0, x1]) => {
      const L = []; const n = x0 > -5 ? 2 : 3, step = (x1 - x0) / n;
      for (let i = 0; i < n; i++){ const a0 = x0 + i * step + 0.04, a1 = x0 + (i + 1) * step - 0.04;
        L.push(plate(at(a0, 0.32, 0.016), at(a1, 0.32, 0.016), at(a0, 0.14, 0.016), at(a1, 0.14, 0.016), 0.03)); }
      const g = new THREE.BufferGeometry(); const pos = []; for (const q of L) pos.push(...q.attributes.position.array); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      return mover(g, 0x8d939c, at(x0, 0.32, 0.016), at(x1, 0.32, 0.016), V3(0, 0, 0), false);
    });
    // slats along the leading edge: they slide forward and droop
    W.slats = [[-1.6, -4.6], [-6.2, -13.0]].map(([x0, x1]) => {
      const g = plate(V3(x0, topY(x0) - 0.02, zLE(x0) + 0.05), V3(x1, topY(x1) - 0.02, zLE(x1) + 0.05), V3(x0, topY(x0) + 0.004, zLE(x0) - 0.3), V3(x1, topY(x1) + 0.004, zLE(x1) - 0.3), 0.07);
      return mover(g, 0xb4bac2, V3(x0, topY(x0), zLE(x0) - 0.3), V3(x1, topY(x1), zLE(x1) - 0.3), V3(0, -0.08, 0.3), false);
    });
    // flap track fairings under the wing (long canoes) and the panel-line skin on top
    {
      const L = [];
      for (const x of [-3.2, -7.2, -9.6]){ const z = zTE(x); L.push(acG(new THREE.SphereGeometry(1, 12, 8), 0xb3b8c0, x, topY(x) - 0.42, z + 0.2, 0, 0, 0, 0.17, 0.2, 1.45)); }
      D.add(acMesh(L, acVCs, false));
      const s = new THREE.Shape(); [[1.2, 3.0], [5.6, 0.4], [13.6, -3.6], [13.6, -5.0], [5.6, -3.6], [1.2, -3.4]].forEach(([a, b], i) => i ? s.lineTo(-a, b) : s.moveTo(-a, b));
      const g = new THREE.ShapeGeometry(s); const P = g.attributes.position, UV = g.attributes.uv;
      for (let i = 0; i < P.count; i++){ const xs = P.getX(i), ys = P.getY(i); UV.setXY(i, (-xs - 1.0) / 12.8, (ys + 5.2) / 8.4); }
      g.rotateX(Math.PI / 2); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3){ const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      g.computeVertexNormals(); g.rotateZ(-0.07); g.translate(0, 2.3 + 0.006, -1.2);
      const dm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: wingTex(), transparent: true, depthWrite: false, metalness: 0.35, roughness: 0.5, envMap: game.envMap, envMapIntensity: 1.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      dm.receiveShadow = true; dm.renderOrder = 2; D.add(dm);
    }
    // the engine: a fan that spins (and blurs) and a spinner with a swirl, just inside the intake
    {
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.8, 36), new THREE.MeshLambertMaterial({ map: fanTex(false) })); fan.position.set(-5.2, 1.55, 3.575); D.add(fan); W.fan = fan;
      if (HI){ const fb = new THREE.Mesh(new THREE.CircleGeometry(0.8, 36), new THREE.MeshLambertMaterial({ map: fanTex(true), transparent: true, opacity: 0, depthWrite: false })); fb.position.set(-5.2, 1.55, 3.585); fb.renderOrder = 1; D.add(fb); W.fanBlur = fb; }
      const sp = new THREE.ConeGeometry(0.3, 0.55, 20, 1, true); sp.rotateX(Math.PI / 2);
      const spin = new THREE.Mesh(sp, new THREE.MeshLambertMaterial({ map: swirlTex() })); spin.position.set(-5.2, 1.55, 3.86); D.add(spin); W.spin = spin;
    }
    // the green light at the tip, the white strobe (it flashes twice), and a flash of light on the wing at night
    const spr = (hex, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: acDotTex, color: hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.scale.set(s, s, 1); D.add(m); return m; };
    W.green = spr(0x30ff70, 1.6); W.green.position.set(-13.6, 2.95, -4.4);
    W.strobe = spr(0xffffff, 5); W.strobe.position.set(-13.75, 3.0, -4.6);
    W.wash = spr(0xffffff, 9); W.wash.position.set(-11.5, 3.3, -3.6);
  }

  /* ===== clouds to fly through ===== */
  const CL_Y = 205, CL_H = 30;   // the cloud layer: about 175..235 m up
  function buildSky(){
    const n = HI ? 44 : 18, g = new THREE.PlaneGeometry(1, 1);
    const U = W.CU = { map: { value: puffTex() }, uDay: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.7, 0.74, 0.8) }, uOp: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; varying float vD, vR;
        void main(){ vUv = uv; vec3 c = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]); float s = length(instanceMatrix[0].xyz);
          vec4 mv = viewMatrix * vec4(c, 1.0); vR = fract(sin(dot(c.xz, vec2(12.9898, 78.233))) * 43758.5); float a = vR * 6.283;
          vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy; mv.xy += q * s * vec2(1.0, 0.62); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uDay, uShade; uniform float uOp; varying vec2 vUv; varying float vD, vR;
        void main(){ float a = texture2D(map, vUv).a * uOp * smoothstep(6.0, 40.0, vD) * (1.0 - smoothstep(1400.0, 2200.0, vD)); if (a < 0.004) discard;
          vec3 c = mix(uShade, uDay, clamp(vUv.y * 1.3 - 0.1, 0.0, 1.0)); gl_FragColor = vec4(c, a); }` });
    const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.renderOrder = 4; im.visible = false; scene.add(im); W.puffIM = im;
    for (let i = 0; i < n; i++) W.puffs.push({ x: 0, y: -1e5, z: 0, s: 1 });
  }
  function puffPlace(Pf, i, P, fx, fz, near){
    const rx = -fz, rz = fx;   // the plane's right (= the window side)
    if (near){ const d = 40 + Math.random() * 260, side = 12 + Math.random() * 70; Pf.x = P.x + fx * d + rx * side; Pf.z = P.z + fz * d + rz * side; Pf.y = P.y + (Math.random() - 0.5) * 30; Pf.s = 30 + Math.random() * 40; }
    else { const d = 200 + Math.random() * 1300, side = (Math.random() - 0.5) * 1600; Pf.x = P.x + fx * d + rx * side; Pf.z = P.z + fz * d + rz * side; Pf.y = CL_Y + (Math.random() - 0.5) * CL_H * 1.6; Pf.s = 70 + Math.random() * 110; }
    _m.makeScale(Pf.s, Pf.s, Pf.s).setPosition(Pf.x, Pf.y, Pf.z); W.puffIM.setMatrixAt(i, _m);
  }

  /* ===== taxiway signs and runway distance boards (every airport) ===== */
  function buildSigns(){
    const cells = [['B', '#111', '#ffd21f', 1], ['A', '#111', '#ffd21f', 1], ['18-36', '#c8102e', '#fff', 0], ['← B', '#ffd21f', '#111', 0], ['A3 ↗', '#ffd21f', '#111', 0], ['HOLD', '#c8102e', '#fff', 0], ['PARK →', '#ffd21f', '#111', 0], ['', '', '', 2]];
    for (let d = 1; d <= 9; d++) cells.push([String(d), '#111', '#fff', 0]);
    const CW = 4, CH = Math.ceil(cells.length / CW), cw = 256, ch = 96;
    const tex = acCanvas(cw * CW, ch * CH, (g) => {
      cells.forEach(([t, bg, fg, kind], i) => {
        const x = (i % CW) * cw, y = Math.floor(i / CW) * ch;
        if (kind === 2){ g.fillStyle = '#5a5850'; g.fillRect(x, y, cw, ch); g.fillStyle = '#ffd21f'; for (const yy of [10, 26]) g.fillRect(x, y + yy, cw, 8); for (const yy of [58, 74]) for (let xx = 0; xx < cw; xx += 40) g.fillRect(x + xx, y + yy, 24, 8); return; }
        g.fillStyle = bg; g.fillRect(x, y, cw, ch);
        if (kind === 1){ g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 70, y + 10, cw - 140, ch - 20); }
        g.fillStyle = fg; g.font = '700 64px "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + cw / 2, y + ch / 2 + 3);
      });
    });
    const uvOf = i => [(i % CW) / CW, 1 - (Math.floor(i / CW) + 1) / CH, 1 / CW, 1 / CH];
    const boards = [], frames = [];
    // a sign: one or more boards side by side on a dark frame with two short legs; facing = the way its front looks
    const sign = (x, z, face, list) => {
      const n = list.length, bw = 2.0, bh = 0.75, tot = bw * n, c = Math.cos(face), s = Math.sin(face);
      const R = (dx, y, dz) => [x + dx * c + dz * s, y, z - dx * s + dz * c];
      list.forEach((ci, k) => {
        const g = new THREE.PlaneGeometry(bw, bh).toNonIndexed(), [u0, v0, du, dv] = uvOf(ci), UV = g.attributes.uv;
        for (let i = 0; i < UV.count; i++) UV.setXY(i, u0 + UV.getX(i) * du, v0 + UV.getY(i) * dv);
        g.rotateY(face); const [px, py, pz] = R(-tot / 2 + bw * (k + 0.5), 0.95, 0.09); g.translate(px, py, pz); boards.push(g);
      });
      const [fx, fy, fz] = R(0, 0.95, 0); frames.push(acG(new THREE.BoxGeometry(tot + 0.2, bh + 0.2, 0.16), 0x23252a, fx, fy, fz, 0, face, 0));
      for (const sx of [-1, 1]){ const [lx, , lz] = R(sx * (tot / 2 - 0.2), 0, 0); frames.push(acG(new THREE.BoxGeometry(0.12, 0.6, 0.12), 0x6a6d72, lx, 0.3, lz)); }
    };
    const DIG = d => cells.findIndex(c => c[0] === String(d));
    for (const A of AIRPORTS){
      const home = A === AIRPORTS[0], len = A.rz1 - A.rz0;
      // distance-to-go boards along both edges: the west ones face the runway (east), the east ones face west
      for (let d = 100; d < len - 40; d += 100){
        const n1 = Math.floor((len - d) / 100), n2 = Math.floor(d / 100);
        if (n1 >= 1 && n1 <= 9) sign(A.rx - 25, A.rz0 + d, Math.PI / 2, [DIG(n1)]);
        if (n2 >= 1 && n2 <= 9) sign(A.rx + 25, A.rz0 + d, -Math.PI / 2, [DIG(n2)]);
      }
      if (home){
        // the taxiway stub you leave from (east of the runway): hold here, then onto the runway
        const c = A.rz0 + 68;
        sign(A.rx + 26, c - 9, 0, [cells.findIndex(c => c[0] === '18-36'), 0]);
        sign(A.rx + 37, c - 9, 0, [3]);
        sign(A.rx + 37, c + 9, Math.PI, [6, 0]);
        sign(A.rx - 24, -60, Math.PI / 2, [4, 1]);
        sign(A.rx - 24, 160, Math.PI / 2, [1, 4]);
        // the hold-short lines painted across the stub
        const hg = new THREE.PlaneGeometry(1.4, 14).toNonIndexed(), [u0, v0, du, dv] = uvOf(7), UV = hg.attributes.uv;
        for (let i = 0; i < UV.count; i++){ const ux = UV.getX(i), uy = UV.getY(i); UV.setXY(i, u0 + uy * du, v0 + ux * dv); }
        hg.rotateX(-Math.PI / 2); hg.translate(A.rx + 30, 0.075, c); boards.push(hg);
      }
    }
    const geo = (() => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']){ const arr = []; for (const b of boards) arr.push(...b.attributes[k].array); g.setAttribute(k, new THREE.Float32BufferAttribute(arr, k === 'uv' ? 2 : 3)); } return g; })();
    const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const bm = new THREE.Mesh(geo, mat), fm = acMesh(frames, acVC, false);
    const grp = new THREE.Group(); grp.add(bm, fm); grp.visible = false; scene.add(grp); W.signs = grp; W.signMat = mat;
  }

  /* ===== the cabin hum (and the rumble on the runway) ===== */
  function soundOn(){
    if (W.snd || !game.actx) return;
    try {
      const A = game.actx, src = A.createBufferSource(); src.buffer = AC.noiseBuf || (AC.noiseBuf = acNoise()); src.loop = true;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; const out = A.createGain(); out.gain.value = 0;
      const wh = A.createOscillator(); wh.type = 'triangle'; wh.frequency.value = 180; const wg = A.createGain(); wg.gain.value = 0.015;
      src.connect(lp); lp.connect(out); wh.connect(wg); wg.connect(out); toBus(out); src.start(0, Math.random()); wh.start();
      W.snd = { src, lp, out, wh };
    } catch (e){ W.snd = null; }
  }
  function soundOff(){ const S = W && W.snd; if (!S) return; W.snd = null; try { S.out.gain.setTargetAtTime(0, game.actx.currentTime, 0.1); setTimeout(() => { try { S.src.stop(); S.wh.stop(); S.out.disconnect(); } catch (e){} }, 400); } catch (e){} }
  const ding = () => { blip(988, 0.3, 'sine'); };

  /* ===== show / hide ===== */
  function start(P){
    if (!W) build();
    if (W.parent !== P.mesh){ P.mesh.add(W.detail); W.parent = P.mesh; }
    // the engine pylon was a plain block sticking up in front of the wing: slope its top down to the engine (this plane only)
    const ud = P.mesh.userData; if (!ud.pylonK){ ud.pylonK = true; const pos = ud.body.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++){ const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
        if (x > 5.0 && x < 5.4 && y > 2.5 && y < 2.7 && z > -0.5 && z < 2.3 && Math.abs(z - 1.3) > 0.05) pos.setY(i, lerp(2.6, 2.28, clamp((z + 0.4) / 2.6, 0, 1))); }
      pos.needsUpdate = true; ud.body.geometry.computeBoundingSphere(); }
    // the seat fabric takes the airline's colour
    const L = P.mesh.userData.livery; if (L){ _c.setHex(L.dark).lerp(new THREE.Color(L.main), 0.35);
      for (const [mesh, n] of [[W.seat, W.nSeat], [W.arm, W.nArm]]){ const col = mesh.geometry.attributes.cc; for (let i = 0; i < n; i++) col.setXYZ(i, _c.r, _c.g, _c.b); col.needsUpdate = true; } }
    Object.assign(W, { shade: 0.55, shadeT: 0.55, belt: 1, beltOn: true, flap: 0, spoil: 0, wk: 0, frost: 0, bump: 0, lay: '', touched: false, shadeAuto: 0, gz: null });
    W.signs.visible = true; for (let i = 0; i < W.puffs.length; i++){ W.puffs[i].y = -1e5; _m.makeScale(1, 1, 1).setPosition(0, -1e5, 0); W.puffIM.setMatrixAt(i, _m); } W.puffIM.instanceMatrix.needsUpdate = true;
    W.P = P; view(P.view === 'window'); soundOn(); AC.win = W;
  }
  function view(on){ if (!W) return; W.on = on; if (!on && W.P) W.P.fovFix = 0; W.rig.visible = on; W.detail.visible = on; if (W.P && W.P.mesh.userData.flaps[0]) W.P.mesh.userData.flaps[0].visible = !on; W.puffIM.visible = on; $('acPaxShade').hidden = !on; if (!on){ const H = LG.heatHaze; if (H) H.k = 0; } }
  function end(){
    if (!W) return; view(false); W.signs.visible = false; soundOff();
    const H = LG.heatHaze; if (H) H.k = 0;
  }
  function shadeToggle(){ if (!W || !W.on) return; W.shadeT = W.shadeT > 0.5 ? 0 : 1; W.shadeAuto = 0; blip(W.shadeT > 0.5 ? 520 : 700, 0.08, 'triangle'); }

  /* ===== every frame while flying ===== */
  function step(P, dt){
    if (!W) return;
    const ph = P.ph, k = ph === 'air' ? P.u / P.R.L : ph === 'land' ? 1 : 0;
    // seat belts: on until we are well up, on again for the landing (and in bumpy clouds); a ding each time it changes
    const beltOn = ph !== 'air' || P.y < 150 || k > 0.78 || W.wk > 0.25;
    if (beltOn !== W.beltOn){ W.beltOn = beltOn; ding(); }
    W.belt += ((beltOn ? 1 : 0) - W.belt) * Math.min(1, dt * 12);
    // shades up for take-off and landing (the crew asks); after that it's yours (B)
    if (ph === 'taxi' && W.shadeT > 0.05 && !W.shadeAuto){ W.shadeAuto = 1; W.shadeT = 0; if (W.on) X.note('Window shades up for take-off!'); }
    if (ph === 'air' && k > 0.8 && W.shadeT > 0.05 && W.shadeAuto < 2){ W.shadeAuto = 2; W.shadeT = 0; if (W.on) X.note('Shades up, we are landing!'); }
    W.shade += clamp(W.shadeT - W.shade, -dt * 0.9, dt * 0.9);
    // flaps out on the taxi, in after take-off, out again for landing; spoilers up when the wheels touch
    let fl = 0;
    if (ph === 'taxi' || ph === 'roll') fl = 0.4;
    else if (ph === 'air') fl = k < 0.5 ? 0.4 * clamp(1 - (P.y - 110) / 80, 0, 1) : k > 0.78 ? (P.y < 70 ? 1 : 0.5) : 0;
    else if (ph === 'land') fl = 1;
    W.flap += clamp(fl - W.flap, -dt * 0.18, dt * 0.18);
    const sp = ph === 'land' ? (P.t < 6 ? 1 : 0.2) : 0;
    if (ph === 'land' && !W.touched){ W.touched = true; W.bump = 1; }
    W.spoil += clamp(sp - W.spoil, -dt * 0.8, dt * 4);
    // the engine fan: idle on the ground, roaring on the take-off run
    const thr = P.thr || 0; W.fanW += ((ph === 'board' ? 9 : 14 + thr * 58) - W.fanW) * Math.min(1, dt * 0.8); W.fanA += W.fanW * dt;
    // clouds: thick in the layer (white-out), wispy at its edges, with bumps
    const dy = Math.abs(P.y - CL_Y), inC = ph === 'air' ? 1 - clamp((dy - 8) / 20, 0, 1) : 0;
    const patch = 0.78 + 0.22 * Math.sin(game.time * 0.9 + Math.sin(game.time * 2.3) * 1.5);
    W.wk += (inC * patch - W.wk) * Math.min(1, dt * 2.5);
    if (W.wk > 0.2 && (W.bumpT -= dt) <= 0){ W.bumpT = 0.25 + Math.random() * 0.9; W.bump = Math.max(W.bump, 0.25 + Math.random() * 0.45); }
    const G = P.mesh.userData.gear; if (G.thump){ W.bump = Math.max(W.bump, G.thump * 0.8); G.thump = 0; }   // a leg locks under your feet
    W.bump = Math.max(0, W.bump - dt * 2.2);
    // frost creeps in at the edges when it's cold up high, and melts on the way down
    W.frost += ((ph === 'air' && P.y > 240 ? 1 : 0) - W.frost) * Math.min(1, dt * (P.y > 240 ? 0.12 : 0.3));
    // cloud puffs: the far ones lie on the layer; near the layer some come right past the window
    if (W.on && ph === 'air'){
      const fx = Math.sin(P.h), fz = Math.cos(P.h), near = dy < 60;
      let moved = 0;
      for (let i = 0; i < W.puffs.length && moved < 6; i++){ const Pf = W.puffs[i], ax = Pf.x - P.x, az = Pf.z - P.z, al = ax * fx + az * fz;
        if (Pf.y < -1e4 || al < -80 || ax * ax + az * az > 2300 * 2300){ puffPlace(Pf, i, P, fx, fz, near && i % 3 === 0); moved++; } }
      if (moved) W.puffIM.instanceMatrix.needsUpdate = true;
    }
    // the cabin hum: louder on the take-off run, a deep rumble on the runway
    if (W.snd && game.actx){ const t = game.actx.currentTime, ground = ph !== 'air', v = Math.min(1, P.v / 80), rv = P.mesh.userData.revT || 0, wh = ground ? 0 : X.gearDrag(G) * clamp(P.v / 90, 0, 1);   // rv: the roar of reverse thrust, wh: wind round the wheels
      W.snd.out.gain.setTargetAtTime(game.muted || !W.on ? 0 : 0.05 + thr * 0.07 + (ground ? v * 0.08 : 0) + rv * 0.09 + wh * 0.075, t, 0.3);
      W.snd.lp.frequency.setTargetAtTime(160 + thr * 260 + (ground ? v * 200 : 0) + rv * 260 + wh * 240, t, 0.3); W.snd.wh.frequency.setTargetAtTime(120 + thr * 140, t, 0.5); }
  }

  // place the seat, armrest and overhead panel at the edges of the picture (wide screens see more of them)
  function layout(){
    const th = Math.tan(camera.fov * Math.PI / 360), tw = th * camera.aspect, key = th.toFixed(3) + tw.toFixed(3);
    if (key === W.lay) return; W.lay = key;
    const tall = camera.aspect < 1, at = (nx, ny, d) => V3(nx * tw * d, ny * th * d, -d);   // a point on the screen (-1..1) at a depth
    // the seat in front: a slice of its back at the left edge
    W.seat.position.copy(at(tall ? -1.02 : -0.86, -0.22, 1.12)).add(V3(-0.13, 0, 0)); W.seat.rotation.set(0, 0.22, 0);
    // the armrest along the bottom
    W.arm.position.copy(at(0.1, tall ? -0.86 : -0.9, 1.1)).add(V3(0, -0.04, 0)); W.arm.rotation.set(0.05, 0.14, 0);
    // the overhead panel at the top right, tipped down toward you (below the flight panel and closer on a phone, where the
    // wall curves in above the window)
    W.psu.position.copy(at(tall ? 0.35 : 0.62, tall ? 0.72 : 0.84, tall ? 1.04 : 1.25)); W.psu.rotation.set(0.62, -0.2, 0.03);
    W.psu.updateMatrix(); W.lampGlow.position.set(0.55, 0, 0.03).applyMatrix4(W.psu.matrix); W.lampGlow.scale.set(0.2, 0.2, 1);
    W.beltGlow.position.set(0.0, 0.01, 0.03).applyMatrix4(W.psu.matrix); W.beltGlow.scale.set(0.3, 0.22, 1);
    CU.uLampP.value.copy(W.lampGlow.position).add(V3(0, -0.1, 0.1));
    W.wall.updateMatrix(); CU.uWinP.value.set(0, 0, -0.25).applyMatrix4(W.wall.matrix);
    // the part of the picture the window shows (screen -1..1): only things in there need drawing
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; _v.set(Math.cos(a) * W.A * 1.02, Math.sin(a) * W.B * 1.02, 0).applyMatrix4(W.wall.matrix);
      const nx = _v.x / -_v.z / tw, ny = _v.y / -_v.z / th; x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny); }
    const m = 0.06; x0 = Math.max(-1, x0 - m); x1 = Math.min(1, x1 + m); y0 = Math.max(-1, y0 - m); y1 = Math.min(1, y1 + m);
    W.cull.set(2 / (x1 - x0), 0, 0, -(x1 + x0) / (x1 - x0), 0, 2 / (y1 - y0), 0, -(y1 + y0) / (y1 - y0), 0, 0, 1, 0, 0, 0, 0, 1);
  }
  // three.js skips what is outside the camera's view; at the window seat the cabin hides everything but the window, so the
  // main picture's view is narrowed to the window (far fewer things to draw). Only for the main camera, only at the window.
  function cullPatch(){
    const FP = THREE.Frustum.prototype, base = FP.setFromProjectionMatrix, pv = new THREE.Matrix4(), mm = new THREE.Matrix4();
    FP.setFromProjectionMatrix = function(m, cs, rd){
      if (W && W.on && W.cullOn && LG.CULL.d > 0){
        pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const a = pv.elements, b = m.elements; let same = true;
        for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-6 * (1 + Math.abs(a[i]))){ same = false; break; }
        if (same) return base.call(this, mm.multiplyMatrices(W.cull, m), cs, rd);
      }
      return base.call(this, m, cs, rd);
    };
  }

  const _sh = new THREE.Vector3(), _e = new THREE.Euler(), _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4();
  function cam(P, dt){
    const M = P.mesh; M.updateMatrixWorld();
    // upright phones: a wider view, so the whole window, some wall round it and the wing fit across the narrow screen
    // (src/systems/frame uses it instead of the plane's speed FOV and the phone's own widening)
    const asp = camera.aspect, base = 64 + Math.min(1, (P.v || 0) / 140) * 14;
    P.fovFix = asp < 1.25 ? Math.max(base, 2 * Math.atan(W.TW / asp) * 180 / Math.PI) : 0;
    const gT = P.ph === 'air' || P.ph === 'land' ? 1 : 0; W.gz = W.gz == null ? gT : W.gz + (gT - W.gz) * Math.min(1, dt * 0.6);
    const g = W.gz * W.gz * (3 - 2 * W.gz); _gz.copy(LOOK).lerp(LOOK2, g).normalize();
    _m.lookAt(_v.set(0, 0, 0), _gz, LG.UP); _q.setFromRotationMatrix(_m);
    M.getWorldQuaternion(camera.quaternion); camera.quaternion.multiply(_q);
    camera.position.copy(EYE).applyMatrix4(M.matrixWorld);
    W.rig.position.copy(camera.position); W.rig.quaternion.copy(camera.quaternion);
    layout();
    // rumble on the runway (more with speed), bumps in clouds and at touchdown: the world shakes, the cabin a bit less
    const ground = P.ph === 'taxi' || P.ph === 'roll' || P.ph === 'land', v = P.v || 0, t = game.time;
    const rum = (ground ? 0.004 + Math.min(1, v / 70) * 0.016 + (P.mesh.userData.revT || 0) * 0.008 : 0.0012) + W.bump * 0.05 + (game.shake || 0) * 0.04;
    game.shake = Math.max(0, (game.shake || 0) - dt * 2);
    if (LG.FXS && LG.FXS.shake === false){ /* the player turned shaking off */ } else {
      const ox = (Math.sin(t * 37.1) + Math.sin(t * 23.7 + 1.3)) * 0.5 * rum, oy = (Math.sin(t * 41.3 + 0.7) + Math.sin(t * 29.9 + 2.1)) * 0.5 * rum;
      _sh.set(ox, oy, 0).applyQuaternion(camera.quaternion); camera.position.add(_sh); W.rig.position.addScaledVector(_sh, 0.55);
      _e.set(oy * 0.4, 0, ox * 0.35); camera.quaternion.multiply(_q.setFromEuler(_e));
    }
    LG.camPos.copy(camera.position);
    if (!W.on) return;
    // the shade slides between up (hidden above) and down (closed)
    W.shadeM.position.y = lerp(0.5 * 1.02, -0.5 * 1.0, W.shade);
    // light: daylight through the window (dimmer with the shade down, white inside a cloud), warm lamps at night
    const night = acNight(), dark = game.darkness, rain = game.rainI || 0, day = clamp(1 - dark * 1.1, 0, 1);
    const open = 1 - W.shade * 0.8, strobeOn = (t * 1.3 + M.userData.li * 0.17) % 1 < 0.07 || ((t * 1.3 + M.userData.li * 0.17) % 1 > 0.16 && (t * 1.3 + M.userData.li * 0.17) % 1 < 0.2);
    const wk = W.wk, wb = (0.07 + 0.75 * day) * (1 - rain * 0.35) * open + wk * 0.3 * day + (strobeOn && night > 0.3 ? 0.25 : 0);
    CU.uWin.value.setRGB(1.0, 0.97, 0.93).multiplyScalar(wb).lerp(_c.setRGB(0.25, 0.3, 0.5).multiplyScalar(wb), night * 0.6);
    CU.uAmb.value.setRGB(0.5, 0.5, 0.53).multiplyScalar(0.3 + 0.7 * day).lerp(_c.setRGB(0.1, 0.075, 0.06), night);
    CU.uWarm.value.setRGB(0.36, 0.26, 0.15).multiplyScalar(0.1 + night * 0.75);
    W.lampK += ((night > 0.4 ? 1 : 0) - W.lampK) * Math.min(1, dt * 3);
    CU.uLamp.value.setRGB(1.0, 0.8, 0.5).multiplyScalar(W.lampK * 0.55); CU.uLampOn.value = W.lampK; CU.uBelt.value = W.belt;
    W.lampGlow.material.opacity = W.lampK * 0.8; W.lampGlow.visible = W.lampK > 0.02;
    W.beltGlow.material.opacity = W.belt * (0.25 + night * 0.45); W.beltGlow.visible = W.belt > 0.02;
    // the glass
    const G = W.GU; G.uT.value = t % 1000; G.uRain.value = clamp(rain * 1.3, 0, 1); G.uSpd.value = clamp((v - 4) / 90, 0, 1); G.uFrost.value = W.frost * (HI ? 0.9 : 0.6);
    G.uWhite.value = Math.min(1, wk * 1.05); G.uDay.value = clamp(day * (1 - rain * 0.3), 0, 1); G.uRefl.value = night * (1 - W.shade);
    const fog = LG.fog; G.uFogC.value.copy(fog.color).lerp(_c.setRGB(1, 1, 1), 0.6 * day).multiplyScalar(0.35 + 0.65 * day);
    // in a cloud the wing fades into white too
    if (wk > 0.01){ fog.color.lerp(G.uFogC.value, wk); fog.near = lerp(fog.near, 1, wk); fog.far = lerp(fog.far, 40, wk); }
    // the full-screen rain drops are for a car's windscreen: here the rain is on the glass instead
    if (LG.PW) LG.PW.lens = 0;
    // the wing: flaps, slats and spoilers
    const fe = W.flap, se = Math.min(1, fe * 2.5);
    const mv = (o, ang, k) => { o.m.matrix.makeTranslation(o.out.x * k + o.h.x, o.out.y * k + o.h.y, o.out.z * k + o.h.z).multiply(_mA.makeRotationAxis(o.ax, ang)).multiply(_mB.makeTranslation(-o.h.x, -o.h.y, -o.h.z)); o.m.matrixWorldNeedsUpdate = true; };
    for (const o of W.flaps) mv(o, fe * 0.5, Math.min(1, fe * 1.6));
    for (const o of W.slats) mv(o, -se * 0.3, se);
    for (const o of W.spoils) mv(o, -W.spoil * 1.0, 0);
    // the fan and spinner turn; fast, they blur
    W.fan.rotation.z = -W.fanA; W.spin.rotation.z = -W.fanA;
    if (W.fanBlur){ W.fanBlur.rotation.z = -W.fanA * 0.13; W.fanBlur.material.opacity = clamp((W.fanW - 12) / 18, 0, 1); }
    // lights: the green one glows, the strobe double-flashes (and lights up the wing at night)
    W.green.material.opacity = 0.35 + night * 0.65; W.green.scale.setScalar(1.2 + night * 1.6);
    W.strobe.visible = strobeOn; W.strobe.material.opacity = 0.7 + night * 0.3;
    W.wash.visible = strobeOn && night > 0.2; W.wash.material.opacity = 0.35 * night;
    // clouds: lit by the sky
    const CUc = W.CU; CUc.uDay.value.setRGB(1, 1, 1).multiplyScalar(0.12 + 0.95 * day).lerp(_c.setRGB(1.0, 0.82, 0.7), clamp((dark - 0.2) * 2, 0, 0.4) * day);
    CUc.uShade.value.copy(CUc.uDay.value).multiplyScalar(0.72); CUc.uOp.value = 0.95 * (1 - rain * 0.3);
    // signs glow at night
    W.signMat.emissiveIntensity = 0.1 + night * 0.9;
    // hot air shimmering behind the engine while it works on the ground
    const H = LG.heatHaze;
    if (H){ if (HI && ground && P.y < 3){ H.a.set(-5.4, 1.45, -6.8).applyMatrix4(M.matrixWorld); H.b.set(-5.9, 1.05, -26).applyMatrix4(M.matrixWorld); H.r = 0.75; H.k = 0.35 + (P.thr || 0) * 0.65; } else H.k = 0; }
  }

  return { start, step, cam, view, end, shadeToggle, EYE, LOOK, LOOK2, get W(){ return W; } };
}
