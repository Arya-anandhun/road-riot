// @ts-nocheck — same style as ../world/islands-planes/cockpit.ts
import { wrapA } from '@core';
import { canvasTex } from './aircraft/shapes';
import { LORRY_STYLE, lorryInside } from './lorry-cabin';

/* ================= inside your car =================
   Seven different insides (family, sport, super, lux, classic, truck, race) and the lorry's cab (./lorry-cabin.ts), each built the first time you sit in one.
   Metres with the driver's eye at 0,0,0 looking along -z; the driver sits on the right, so the middle of the car is at -c.
   It is made with the jet cockpit's tools (./world/islands-planes/cockpit.ts): its own light with sun shadows through the
   windows, small parts melted into a few meshes, drawn in the nearest slice of the depth range, and marked in the picture's
   alpha channel so raindrops stay on the windows. */
export function cabinKit({ T, HI, LG, game, keys, clamp }){
  const PI = Math.PI, { V3, M4, bag, box, cyl, ball, tube, soft, cabinMat, glassMat, glowMat, hand, light, panel, panelMesh, headOf, ease, sit, night, FONT, WHITE } = T;
  const hex = c => '#' + c.toString(16).padStart(6, '0'), rough = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(977);

  /* ---- surfaces: light grey pictures that are tinted by each part's own colour ---- */
  const tex = {}, surf = k => tex[k] || (tex[k] = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = k === 'carbon' ? '#777' : '#e4e4e4'; g.fillRect(0, 0, w, h);
    if (k === 'leather'){ for (let i = 0; i < 2600; i++){ const x = rough() * w, y = rough() * h, r = 1.5 + rough() * 3.2; g.strokeStyle = `rgba(0,0,0,${0.07 + rough() * 0.13})`; g.lineWidth = 0.8; for (const ox of [0, -w]) for (const oy of [0, -h]){ g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.7, rough() * 3, 0, 7); g.stroke(); } } }
    if (k === 'cloth') for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4){ g.fillStyle = `rgba(0,0,0,${((x + y) / 4 & 1 ? 0.05 : 0.17) + rough() * 0.07})`; g.fillRect(x, y, 3, 3); }
    if (k === 'plastic') for (let i = 0; i < 9000; i++){ g.fillStyle = rough() < 0.5 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.2)'; g.fillRect(rough() * w, rough() * h, 1.4, 1.4); }
    if (k === 'wood'){ for (let y = 0; y < h; y++){ const v = Math.sin(y * PI * 2 / h * 5 + Math.sin(y * PI * 2 / h * 2) * 2.4) * 0.5 + 0.5; g.fillStyle = `rgba(40,12,0,${0.1 + v * 0.34})`; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * PI * 2 / w + y * 0.05) * 5); g.lineWidth = 1.3; g.strokeStyle = g.fillStyle; g.stroke(); } }
    if (k === 'carbon') for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){ const q = (x + y) % 4 < 2, a = g.createLinearGradient(x * 16, y * 16, x * 16 + (q ? 16 : 0), y * 16 + (q ? 0 : 16)); a.addColorStop(0, q ? '#3a3a3a' : '#8c8c8c'); a.addColorStop(0.5, q ? '#e2e2e2' : '#4e4e4e'); a.addColorStop(1, q ? '#3a3a3a' : '#8c8c8c'); g.fillStyle = a; g.fillRect(x * 16, y * 16, 16, 16); }
    if (k === 'metal') for (let y = 0; y < h; y++){ g.fillStyle = `rgba(0,0,0,${rough() * 0.2})`; g.fillRect(0, y, w, 1); }
  }, true));

  /* ---- the seven styles. sk: what the dashboard is covered with, tk: the shiny strip ---- */
  const ST = {
    family:  { c: 0.38, hw: 0.76, R: 0.31, up: 0x3a3c42, lo: 0x8b857b, sk: 'plastic', tk: 'metal', trim: 0xa8adb4, roof: 0xb9b5ab, seat: [0x4b5059, 0x32445e, 0x5a4b42], sk2: 'cloth', stitch: 0x8f98a6, wheel: 'plain', r: 0.183, dial: 'round', vents: 'slat', lever: 'auto', sleeve: 0x3d5a80 },
    sport:   { c: 0.35, hw: 0.71, R: 0.25, up: 0x2b2c31, lo: 0x35363c, sk: 'leather', tk: 'carbon', trim: 0x8a8e96, roof: 0x55565c, seat: [0x3a3b41, 0x5c1217, 0x2a2b30], sk2: 'leather', stitch: 0xd8262c, wheel: 'flat', r: 0.176, dial: 'sport', vents: 'round', lever: 'stick', sleeve: 0x23252b, mark: 1 },
    super:   { c: 0.34, hw: 0.7, R: 0.225, up: 0x26272b, lo: 0x33343a, sk: 'suede', tk: 'carbon', trim: 0x6f747c, roof: 0x46474d, seat: [0xb8441a, 0x1e1f23, 0xc9a21a], sk2: 'leather', stitch: 0xff7a1a, wheel: 'yoke', r: 0.17, dial: 'digital', vents: 'slat', lever: 'buttons', sleeve: 0x202227, glove: 1, mark: 1 },
    lux:     { c: 0.4, hw: 0.8, R: 0.32, up: 0x33261f, lo: 0xcdb898, sk: 'leather', tk: 'wood', trim: 0xa8632c, roof: 0xd5cab8, seat: [0xd2bd9c, 0x8a4f2c, 0xe0dbd2], sk2: 'leather', stitch: 0xf1e3c8, wheel: 'plain', r: 0.187, dial: 'digital', vents: 'slat', lever: 'auto', wide: 1, sleeve: 0xe8e4dc },
    classic: { c: 0.35, hw: 0.7, R: 0.27, up: 0x2a2220, lo: 0x6d3b26, sk: 'leather', tk: 'wood', trim: 0xb5702f, roof: 0xcfc3a8, seat: [0x7a3f26, 0x8a2a22, 0xc2a57a], sk2: 'leather', stitch: 0xd9b98c, wheel: 'thin', r: 0.2, dial: 'chrome', vents: 'round', lever: 'stick', sleeve: 0x8a5a34 },
    truck:   { c: 0.46, hw: 0.9, R: 0.38, up: 0x2e2f31, lo: 0x4a4c4e, sk: 'plastic', tk: 'metal', trim: 0x9a9ea3, roof: 0x8f9092, seat: [0x4c463c, 0x3b3d40, 0x5c5340], sk2: 'cloth', stitch: 0xd8a820, wheel: 'plain', r: 0.205, dial: 'round', vents: 'slat', lever: 'stick', grab: 1, tough: 1, sleeve: 0x7d3b30 },
    race:    { c: 0.35, hw: 0.72, R: 0.27, up: 0x303136, lo: 0x656a72, sk: 'suede', tk: 'metal', trim: 0x9aa0a8, roof: 0x9a9fa6, seat: [0x1f2f78, 0x9c1a1a, 0x1b1c20], sk2: 'cloth', stitch: 0xf0d020, wheel: 'flat', r: 0.172, dial: 'sport', vents: 'round', lever: 'stick', cage: 1, sleeve: 0x26408f, glove: 1, mark: 1, tough: 1 }, lorry: LORRY_STYLE };
  
  const KIND = { kei: 'family', hatch: 'family', sedan: 'family', van: 'family', amphib: 'truck', suv: 'truck', pickup: 'truck', monster: 'truck', coupe: 'sport', muscle: 'sport', supercar: 'super', hyper: 'super', ev: 'lux', limo: 'lux', retro: 'classic', rally: 'race' };
  const styleOf = spec => spec.lorry ? 'lorry' : KIND[LG.carType(spec)] || 'family', hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

  /* ---- live pictures (dials, map, mirrors) are painted again many times a second, so sending them to the graphics chip must be cheap:
     as many pixels as they cover on the screen (not more), and no smaller copies (mipmaps). ---- */
  const fit = (part, min, max) => clamp(Math.ceil(innerWidth * Math.min(devicePixelRatio || 1, HI ? 1.5 : 1) * part / 64) * 64, min, max);   // 1.5: the sharpest the game draws (dyn.ceil in src/render/renderer)
  const sizes = () => [fit(0.26, 640, HI ? 1024 : 640), fit(0.21, 512, HI ? 768 : 512)];   // how wide the dials and the map are
  const liveTex = cv => { const t = new THREE.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 8; return t; };

  // a smooth sheet through rows of points; prof(u) gives one row [[x, y, z], ...], all rows equally long
  function loft(prof, n, sub = 4){
    const rows = []; for (let i = 0; i <= n; i++){ const p = prof(i / n).map(a => new V3(...a)); rows.push(new THREE.CatmullRomCurve3(p, false, 'centripetal').getPoints((p.length - 1) * sub)); }
    const m = rows[0].length, pos = [], idx = []; for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++){ const a = i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // dotted stitches along a line of points
  function stitch(B, pts, col, gap = 0.011){ const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n = Math.max(2, Math.round(c.getLength() / gap)), z = new V3(0, 0, 1), q = new THREE.Quaternion(), one = new V3(1, 1, 1); for (let i = 0; i < n; i++){ const u = (i + 0.5) / n; B.add(box(0.0013, 0.0013, gap * 0.62), col, 0.05, new THREE.Matrix4().compose(c.getPointAt(u), q.setFromUnitVectors(z, c.getTangentAt(u)), one)); } }

  // the two wipers, lying on the glass (GM: its place)
  const wiperArms = (g, GM, px, plain) => px.map(x => { const o = new THREE.Group(), b = bag(); b.add(box(0.36, 0.007, 0.007), 0x0c0c0e, 0.3, M4(0.18, 0, -0.016)); b.add(box(0.5, 0.011, 0.005), 0x060607, 0.1, M4(0.34, 0, -0.011)); b.add(cyl(0.013, 0.014, 0.02, 14), 0x0c0c0e, 0.3, M4(0, 0, -0.018, PI / 2)); o.add(b.mesh(plain)); const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(GM).multiply(M4(x, 0.025, 0)); h.add(o); g.add(h); return o; });

  /* ================= building one ================= */
  function build(kind, spec){
    const S = ST[kind], hs = hash(spec.id), g = new THREE.Group(), LT = light(); g.name = 'cabin'; LT.uJet.value = 2;
    const { c, hw, R } = S, WL = c + hw, WR = hw - c, seat = S.seat[hs % S.seat.length], accent = kind === 'super' || kind === 'sport' ? (spec.decal || [S.stitch, 0x2f7bff, 0xffc21a, 0x35d07f][hs % 4]) : S.stitch;
    LT.uBoxA.value.set(WL, WR, R, -0.19); LT.uBoxB.value.set(1.2, 1.35, 0.25, S.cage ? 1 : 0);
    const plain = cabinMat(LT), B = bag(), LE = bag(), LS = bag(), TR = bag(), DK = 0x17181b, CH = 0xc6cbd2, skin = S.sk === 'suede' ? 'cloth' : S.sk;
    // pictures are laid on by position, so the grain has the same size everywhere
    const mk = (b, k, s) => { const m = b.mesh(cabinMat(LT, surf(k)), shade), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++){ const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); u.setXY(i, (ax > ay && ax > az ? p.getZ(i) : p.getX(i)) * s, (ay > ax && ay > az ? p.getZ(i) : p.getY(i)) * s); } g.add(m); return m; };
    const shade = (x, y, z) => clamp(1.12 + y * 0.75, 0.42, 1);   // darker toward the floor
    const mir = (f) => { f(1, WR); f(-1, -WL); };

    // ---- dashboard: a padded top, a shiny strip and a softer lower half, with a swell in front of the driver ----
    const zg = -1.24, dz = S.tough ? 0.02 : 0, topY = x => -0.212 + 0.012 * Math.exp(-x * x * 22) - (x < -0.2 ? 0.006 * Math.sin(clamp((-x - 0.2) / (WL - 0.2), 0, 1) * PI) : 0), bow = x => 0.05 * Math.pow(clamp((x + c) / hw, -1, 1), 2);
    const X = u => -WL - 0.02 + u * (WL + WR + 0.04);
    LE.add(loft(u => { const x = X(u), y = topY(x), b = bow(x); return [[x, y - 0.012, zg - 0.08 + b], [x, y + 0.004, zg + 0.14 + b], [x, y + 0.008, -0.92 + b * 0.6], [x, y, -0.79 + b * 0.4], [x, y - 0.012, -0.745 + b * 0.4], [x, y - 0.032, -0.732 + b * 0.4], [x, y - 0.05, -0.742 + b * 0.4]]; }, 44), S.up, S.sk === 'suede' ? 0.02 : 0.14);
    TR.add(loft(u => { const x = X(u), y = topY(x) - 0.05, b = bow(x) * 0.4; return [[x, y + 0.004, -0.746 + b], [x, y - 0.012, -0.736 + b], [x, y - 0.03, -0.734 + b], [x, y - 0.046, -0.744 + b]]; }, 44), S.trim, 0.75);
    LE.add(loft(u => { const x = X(u), y = topY(x) - 0.094, b = bow(x) * 0.4; return [[x, y, -0.748 + b], [x, y - 0.012, -0.728 + b], [x, y - 0.06, -0.722 + b + dz], [x, y - 0.15, -0.75 + b + dz], [x, y - 0.3, -0.83 + b], [x, y - 0.42, -0.96 + b]]; }, 44), S.lo, 0.12);
    for (const [dy, z] of [[-0.02, -0.734], [-0.113, -0.7255]]){ const p = []; for (let i = 0; i <= 30; i++){ const x = -WL + 0.03 + i / 30 * (WL + WR - 0.06); p.push([x, topY(x) + dy, z + bow(x) * 0.4]); } if (!S.tough || dy > -0.1) stitch(B, p, S.stitch); }
    // a thin light strip that glows at night
    const mood = bag(); { const p = []; for (let i = 0; i <= 30; i++){ const x = -WL + 0.05 + i / 30 * (WL + WR - 0.1); p.push([x, topY(x) - 0.0955, -0.7415 + bow(x) * 0.4]); } mood.add(tube(p, 0.0032, 60, 5), 0xffffff, 0); mir((s, w) => mood.add(tube([[w - s * 0.03, -0.29, -0.62], [w - s * 0.032, -0.3, -0.3], [w - s * 0.03, -0.3, 0.05]], 0.0021, 30, 5), 0xffffff, 0)); }
    const moodM = mood.mesh(glowMat(WHITE)); g.add(moodM);
    // glove box, badge plate, screws on tough cars
    { const x = -2 * c, y = topY(x) - 0.17; for (const [a, b, w, h] of [[0, 0.045, 0.34, 0.0022], [0, -0.075, 0.34, 0.0022], [-0.17, -0.015, 0.0022, 0.12], [0.17, -0.015, 0.0022, 0.12]]) B.add(box(w, h, 0.005), 0x08080a, 0, M4(x + a, y + b, (b > 0 ? -0.7235 : b < -0.05 ? -0.7495 : -0.7335) + bow(x) * 0.4 + dz, w < 0.01 ? 0.2 : 0)); B.add(soft(0.07, 0.014, 0.012, 0.004), CH, 0.8, M4(x, y + 0.022, -0.719 + bow(x) * 0.4 + dz)); }
    if (S.tough) for (let i = 0; i < 9; i++){ const x = -WL + 0.1 + i * (WL + WR - 0.2) / 8; B.add(cyl(0.006, 0.006, 0.006, 6), 0x9aa0a8, 0.7, M4(x, topY(x) - 0.073, -0.733 + bow(x) * 0.4, PI / 2)); }
    if (S.grab) B.add(tube([[-2 * c - 0.16, -0.255, -0.735], [-2 * c - 0.15, -0.25, -0.68], [-2 * c, -0.25, -0.67], [-2 * c + 0.15, -0.25, -0.68], [-2 * c + 0.16, -0.255, -0.735]], 0.014, 40, 10), 0x232427, 0.2);

    // ---- air vents ----
    const vent = (x, y, z, w, ry = 0) => { const M = M4(x, y, z, -0.06, ry); if (S.vents === 'round'){ const r = 0.031; B.add(cyl(r, r, 0.012, 28), 0x050506, 0, M.clone().multiply(M4(0, 0, 0, PI / 2))); B.add(new THREE.TorusGeometry(r, 0.0052, 10, 36), kind === 'classic' ? 0xe2e5e9 : 0x9aa0a8, 0.95, M.clone().multiply(M4(0, 0, 0.008))); for (let i = 0; i < 9; i++) B.add(box(0.0022, r * 0.82, 0.008), 0x3a3d43, 0.4, M.clone().multiply(M4(0, 0, 0.007, 0, 0, i / 9 * PI * 2)).multiply(M4(0, r * 0.52, 0, 0, 0.5))); B.add(cyl(0.007, 0.008, 0.012, 14), CH, 0.9, M.clone().multiply(M4(0, 0, 0.01, PI / 2))); }
      else { const h = 0.044; B.add(box(w, h, 0.012), 0x050506, 0, M); for (const s of [-1, 1]){ B.add(soft(w + 0.012, 0.0055, 0.018, 0.002), CH, 0.75, M.clone().multiply(M4(0, s * (h / 2 + 0.002), 0.004))); B.add(soft(0.0055, h, 0.018, 0.002), CH, 0.75, M.clone().multiply(M4(s * (w / 2 + 0.003), 0, 0.004))); } for (let i = 0; i < 4; i++) B.add(box(w - 0.003, 0.0022, 0.014), 0x33363c, 0.35, M.clone().multiply(M4(0, -0.0145 + i * 0.0098, 0.007, 0.45))); for (let i = 1; i < 6; i++) B.add(box(0.0015, h - 0.004, 0.006), 0x1d1f23, 0.2, M.clone().multiply(M4(-w / 2 + i * w / 6, 0, 0.0))); B.add(soft(0.012, 0.009, 0.012, 0.003), 0xb8bdc4, 0.7, M.clone().multiply(M4(0.01, -0.005, 0.014))); } };
    const vy = -0.287; vent(-c - 0.062, vy, -0.733, 0.105); vent(-c + 0.062, vy, -0.733, 0.105); vent(WR - 0.085, vy, -0.722, 0.1, -0.12); vent(-WL + 0.095, vy, -0.722, 0.1, 0.12);

    // ---- the dials: a deep hood with a leather rim, chrome rings, glass over a live picture ----
    const cw = kind === 'lux' ? 0.36 : 0.335, ch = cw * 0.375, CM = M4(0, -0.166, -0.79, -0.16), cv = document.createElement('canvas'), nv = document.createElement('canvas'); [cv.width, nv.width] = sizes(); cv.height = cv.width * 0.375; const ct = liveTex(cv);
    const clu = { ctx: cv.getContext('2d'), tex: ct, w: 640, h: 240, k: cv.width / 640 }, cm = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch).applyMatrix4(CM), glowMat(ct)); cm.frustumCulled = false; g.add(cm);
    { const a = cw / 2 + 0.028, b = 0.15, y0 = -0.236, arc = (z, k, n = 26) => { const p = []; for (let i = 0; i <= n; i++){ const q = i / n * PI, sx = Math.sign(Math.cos(q)) * Math.pow(Math.abs(Math.cos(q)), 0.5); p.push([sx * a * k, y0 + Math.pow(Math.sin(q), 0.5) * b * k, z]); } return p; };
      LE.add(loft(u => arc(-0.735 - u * 0.2, 1 - u * 0.08), 5, 1), S.up, 0.08); LE.add(tube(arc(-0.735, 1), 0.0085, 80, 10), S.up, 0.16); LE.add(loft(u => arc(-0.735 - u * 0.075, 0.955 - u * 0.02), 3, 1), 0x0c0c0e, 0.02, 0, 0.6); stitch(B, arc(-0.752, 1.012).slice(2, -2), S.stitch);
      B.add(box(cw + 0.012, ch + 0.01, 0.006), 0x08080a, 0.1, CM.clone().multiply(M4(0, 0, -0.006)));
      if (S.dial !== 'digital') for (const s of [-1, 1]) B.add(new THREE.TorusGeometry(ch * 0.455, S.dial === 'chrome' ? 0.0045 : 0.0032, 10, 48), S.dial === 'chrome' ? 0xe6e9ed : 0x5c6068, 0.95, CM.clone().multiply(M4(s * cw * 0.317, 0, 0.004))); }
    const cg = bag().add(new THREE.PlaneGeometry(cw + 0.02, ch + 0.02), 0xffffff, 0, CM.clone().multiply(M4(0, 0, 0.014, -0.08))).mesh(glassMat(LT, 0.4, 0xaab4c0)); cg.renderOrder = 61; g.add(cg);

    // ---- the centre screen with the map ----
    const nw = S.wide ? 0.33 : kind === 'classic' ? 0.2 : 0.265, nh = nw * 0.586, NM = M4(-c, -0.212 + nh / 2 + (kind === 'classic' ? 0.012 : 0.008), -0.775, -0.1, 0.3); nv.height = nv.width * 0.5859 | 0; const nt = liveTex(nv);
    const nav = { ctx: nv.getContext('2d'), tex: nt, w: 512, h: 300, k: nv.width / 512 }, nm = new THREE.Mesh(new THREE.PlaneGeometry(nw, nh).applyMatrix4(NM.clone().multiply(M4(0, 0, 0.0085))), glowMat(nt)); nm.frustumCulled = false; g.add(nm);
    B.add(soft(nw + 0.02, nh + 0.02, 0.015, 0.008), 0x0a0a0c, 0.7, NM); B.add(soft(nw + 0.024, nh + 0.024, 0.008, 0.009), S.tough ? 0x2b2d31 : CH, 0.7, NM.clone().multiply(M4(0, 0, -0.005))); B.add(soft(0.09, 0.05, 0.03, 0.006), DK, 0.3, M4(-c, -0.205, -0.79, 0, 0.3));
    { const gl = bag().add(new THREE.PlaneGeometry(nw, nh), 0xffffff, 0, NM.clone().multiply(M4(0, 0, 0.0095))).mesh(glassMat(LT, 0.5, 0x9fb0c0)); gl.renderOrder = 61; g.add(gl); }

    // ---- middle: climate and radio buttons, gear lever, cup holders, arm rest ----
    const PM = M4(-c, -0.386, -0.708 + dz, -0.12), cp = panel(B, PM, 0.21, 0.1, kind === 'race' ? [{ x: 0, y: 0.022, w: 0.2, h: 0.05, t: 'SWITCHES', k: 'guards', n: 5, names: ['PUMP', 'IGN', 'FAN', 'LAMP', 'RADIO'] }, { x: 0, y: -0.027, w: 0.2, h: 0.04, k: 'toggles', n: 6, names: ['WIPE', 'HORN', 'AUX', 'HEAT', 'COOL', 'MAP'] }]
      : [{ x: 0, y: 0.03, w: 0.2, h: 0.03, bg: 'rgba(0,0,0,.35)', k: 'buttons', n: 7, c: 0x2a2c31 }, { x: -0.068, y: -0.016, w: 0.06, h: 0.052, k: 'knobs', n: 1 }, { x: 0.068, y: -0.016, w: 0.06, h: 0.052, k: 'knobs', n: 1 }, { x: 0, y: -0.01, w: 0.066, h: 0.026, k: 'lcd', v: '22°' }, { x: 0, y: -0.036, w: 0.066, h: 0.018, k: 'buttons', n: 4, c: 0x2a2c31 }], { col: hex(DK), glow: hex(kind === 'classic' ? 0xffc070 : 0xcfe6ff), ink: '#dfe5ec' }); g.add(panelMesh(LT, cp, 1, 0.3));
    if (kind !== 'race') for (const s of [-1, 1]){ B.add(cyl(0.0165, 0.018, 0.02, 30), 0x2b2d32, 0.4, PM.clone().multiply(M4(s * 0.068, -0.016, 0.012, PI / 2))); B.add(new THREE.TorusGeometry(0.0172, 0.0018, 8, 32), CH, 0.9, PM.clone().multiply(M4(s * 0.068, -0.016, 0.021))); }
    const ty = -0.5; LE.add(loft(u => { const z = -0.76 + u * 1.15, y = ty + (u < 0.25 ? (0.25 - u) * 0.36 : 0), w = 0.115; return [[-c - w - 0.01, y - 0.3, z], [-c - w, y - 0.02, z], [-c - w + 0.014, y, z], [-c, y + 0.004, z], [-c + w - 0.014, y, z], [-c + w, y - 0.02, z], [-c + w + 0.01, y - 0.3, z]]; }, 16), S.lo, 0.12, null, 0.85);
    TR.add(loft(u => { const z = -0.7 + u * 0.52, y = ty + 0.007 + (u < 0.38 ? (0.38 - u) * 0.27 : 0), w = 0.082; return [[-c - w, y, z], [-c, y + 0.003, z], [-c + w, y, z]]; }, 14), S.trim, 0.75);
    for (const z of [-0.24, -0.33]){ B.add(new THREE.TorusGeometry(0.036, 0.004, 8, 30), CH, 0.85, M4(-c - 0.03, ty + 0.012, z, PI / 2)); B.add(cyl(0.034, 0.03, 0.004, 26), 0x060607, 0.1, M4(-c - 0.03, ty + 0.0105, z)); }
    LS.add(soft(0.2, 0.07, 0.34, 0.02), seat, 0.12, M4(-c, ty + 0.03, 0.12)); B.add(cyl(0.011, 0.012, 0.15, 12), 0x202226, 0.3, M4(-c + 0.075, ty + 0.03, -0.12, 1.25)); B.add(cyl(0.006, 0.006, 0.02, 10), CH, 0.9, M4(-c + 0.075, ty + 0.055, -0.2, 1.25));
    const lx = -c + 0.012, lz = -0.52, ly = -0.395;
    { const y0 = ty + 0.055; if (S.lever === 'stick'){ LE.add(new THREE.ConeGeometry(0.05, 0.085, 20, 4, true), S.up, 0.08, M4(lx, y0 + 0.03, lz + 0.01)); B.add(cyl(0.0065, 0.008, 0.11, 12), CH, 0.95, M4(lx, y0 + 0.08, lz)); if (kind === 'classic') B.add(ball(0.024, 20, 14), 0x7a3a16, 0.7, M4(lx, ly + 0.022, lz)); else B.add(ball(0.024, 20, 14), S.tk === 'metal' ? 0x1a1b1e : 0xb9bec6, 0.8, M4(lx, ly + 0.022, lz, 0, 0, 0, [1, 1.15, 1])); B.add(cyl(0.014, 0.014, 0.003, 20), accent, 0.4, M4(lx, ly + 0.047, lz)); }
      else if (S.lever === 'auto'){ B.add(soft(0.05, 0.012, 0.13, 0.005), 0x0b0b0d, 0.6, M4(lx, y0 + 0.004, lz + 0.02, -0.2)); B.add(cyl(0.007, 0.009, 0.08, 12), CH, 0.9, M4(lx, y0 + 0.05, lz)); LE.add(soft(0.036, 0.062, 0.048, 0.014), S.up, 0.2, M4(lx, ly + 0.012, lz)); B.add(box(0.012, 0.004, 0.02), CH, 0.9, M4(lx, ly + 0.045, lz)); }
      else ['P', 'R', 'N', 'D'].forEach((_, i) => { B.add(soft(0.05, 0.016, 0.026, 0.005), i === 3 ? accent : 0x2d3036, 0.5, M4(lx, y0 + 0.012 - i * 0.012, lz - 0.05 + i * 0.036, -0.27)); }); if (S.lever === 'buttons'){ B.add(cyl(0.021, 0.022, 0.014, 28), 0xc01c18, 0.7, M4(lx - 0.055, y0 + 0.006, lz + 0.02, -0.25)); B.add(new THREE.TorusGeometry(0.0225, 0.003, 8, 30), CH, 0.9, M4(lx - 0.055, y0 + 0.013, lz + 0.022, PI / 2 - 0.25)); } }

    // ---- doors: padded cards, arm rests, handles, window switches, speakers ----
    mir((s, w) => {
      LE.add(loft(u => { const z = -1.02 + u * 1.3; return [[w + s * 0.05, -0.2, z], [w + s * 0.012, -0.186, z], [w - s * 0.018, -0.192, z], [w - s * 0.027, -0.215, z], [w - s * 0.012, -0.25, z], [w - s * 0.008, -0.285, z]]; }, 14), S.up, 0.12);
      TR.add(loft(u => { const z = -0.98 + u * 1.24, k = 0.02 * (1 - u); return [[w - s * 0.012, -0.283 - k, z], [w - s * 0.02, -0.295 - k, z], [w - s * 0.02, -0.312 - k, z], [w - s * 0.012, -0.324 - k, z]]; }, 10), S.trim, 0.75);
      LS.add(loft(u => { const z = -1.02 + u * 1.3; return [[w - s * 0.012, -0.32, z], [w - s * 0.022, -0.36, z], [w - s * 0.016, -0.42, z], [w - s * 0.002, -0.55, z], [w - s * 0.0, -0.9, z]]; }, 14), seat, 0.1, null, 0.85);
      const p = []; for (let i = 0; i <= 12; i++) p.push([w - s * 0.0205, -0.198, -0.95 + i * 0.095]); stitch(B, p, S.stitch);
      LE.add(soft(0.075, 0.05, 0.5, 0.018), S.up, 0.14, M4(w - s * 0.045, -0.405, -0.28)); B.add(soft(0.05, 0.008, 0.12, 0.003), 0x0b0b0d, 0.6, M4(w - s * 0.045, -0.378, -0.42)); for (let i = 0; i < (s > 0 ? 4 : 1); i++) B.add(soft(0.017, 0.008, 0.022, 0.003), 0x3b3e44, 0.5, M4(w - s * (0.034 + (i & 1) * 0.022), -0.372, -0.445 + (i >> 1) * 0.034, 0.2));
      B.add(soft(0.014, 0.022, 0.1, 0.005), CH, 0.95, M4(w - s * 0.032, -0.345, -0.52)); B.add(soft(0.008, 0.044, 0.13, 0.004), 0x101113, 0.4, M4(w - s * 0.018, -0.345, -0.52));
      B.add(cyl(0.062, 0.066, 0.01, 34), 0x26282c, 0.4, M4(w - s * 0.012, -0.56, -0.66, 0, 0, PI / 2)); B.add(new THREE.TorusGeometry(0.064, 0.0035, 8, 40), CH, 0.8, M4(w - s * 0.018, -0.56, -0.66, 0, PI / 2)); for (let i = 1; i < 5; i++) B.add(new THREE.TorusGeometry(i * 0.012, 0.0016, 4, 30), 0x5a5e65, 0.5, M4(w - s * 0.019, -0.56, -0.66, 0, PI / 2));
      // rear door and side behind you
      LS.add(loft(u => { const z = 0.28 + u * 1.1; return [[w + s * 0.03, -0.19, z], [w - s * 0.02, -0.2, z], [w - s * 0.014, -0.4, z], [w, -0.9, z]]; }, 8), S.lo, 0.1, null, 0.8);
      // window frames: slanted front post, middle post, rear post, rail over the doors
      const post = (a, b, r, col, fl = 1.7) => { const v = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), v.normalize()); LS.add(new THREE.CapsuleGeometry(r, L, 4, 14), col, 0.04, new THREE.Matrix4().compose(new V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new V3(1, 1, fl))); };
      post([w + s * 0.005, -0.215, -1.17], [w - s * 0.045, R, -0.42], 0.025, S.roof, 1.5); post([w + s * 0.012, -0.22, 0.25], [w - s * 0.045, R, 0.2], 0.04, S.roof, 1.6); post([w, -0.22, 1.3], [w - s * 0.07, R, 0.98], 0.07, S.roof, 2);
      LS.add(tube([[w - s * 0.045, R, -0.44], [w - s * 0.04, R + 0.005, 0], [w - s * 0.05, R, 0.5], [w - s * 0.07, R - 0.01, 1.05]], 0.026, 40, 10), S.roof, 0.04);
      B.add(tube([[w - s * 0.06, R - 0.012, -0.22], [w - s * 0.085, R - 0.045, -0.19], [w - s * 0.085, R - 0.045, -0.05], [w - s * 0.06, R - 0.012, -0.02]], 0.008, 24, 8), S.tough ? 0x232427 : S.roof, 0.15);
      B.add(box(0.012, 0.012, 1.3), 0x08080a, 0.05, M4(w + s * 0.022, -0.186, -0.36));   // window rubber
      // sun visor
      LS.add(soft(0.3, 0.014, 0.13, 0.006), S.roof, 0.05, M4(s > 0 ? 0.02 : -2 * c - 0.02, R - 0.012, -0.36, 0.12), 0.93);
      // door mirror outside
      const m = M4(w + s * 0.16, -0.15, -0.9, 0, s > 0 ? -0.3 : 0.48); B.add(soft(0.17, 0.105, 0.05, 0.02), 0x111215, 0.5, m.clone().multiply(M4(0, 0, -0.028))); B.add(tube([[w + s * 0.02, -0.2, -0.93], [w + s * 0.1, -0.195, -0.93]], 0.016, 8, 8), 0x111215, 0.4);
    });
    // roof lining, rail over the windscreen, lamp and rear shelf
    LS.add(loft(u => { const z = -0.45 + u * 1.5; return [[-WL + 0.04, R, z], [-WL + 0.16, R + 0.022, z], [-c, R + 0.03, z], [WR - 0.16, R + 0.022, z], [WR - 0.04, R, z]]; }, 6), S.roof, 0.03); LS.add(tube([[-WL + 0.04, R - 0.004, -0.42], [-c, R + 0.016, -0.46], [WR - 0.04, R - 0.004, -0.42]], 0.027, 40, 10), S.roof, 0.04);
    B.add(soft(0.12, 0.02, 0.12, 0.008), S.roof, 0.1, M4(-c, R + 0.005, -0.3)); for (const s of [-1, 1]) B.add(soft(0.036, 0.006, 0.05, 0.003), 0xe8e6dc, 0.4, M4(-c + s * 0.03, R - 0.007, -0.29));
    LS.add(box(WL + WR, 0.02, 0.4), S.up, 0.05, M4(-c, -0.2, 1.25)); LS.add(box(WL + WR + 0.1, 0.8, 0.02), S.up, 0.05, M4(-c, -0.6, 1.42)); LS.add(box(WL + WR - 0.1, 0.05, 0.05), S.roof, 0.05, M4(-c, R - 0.01, 1.03));
    // floor and the wall in front of your feet
    LS.add(box(WL + WR + 0.1, 0.02, 2.6), 0x1b1c1f, 0.02, M4(-c, -0.93, 0.15)); LS.add(box(WL + WR + 0.1, 0.8, 0.02), 0x1b1c1f, 0.02, M4(-c, -0.62, -1.12)); for (const [x, w, h] of [[0.09, 0.05, 0.13], [-0.02, 0.075, 0.075], [-0.13, 0.055, 0.075]]){ if (x < -0.1 && S.lever !== 'stick') continue; B.add(soft(w, h, 0.014, 0.006), S.tough || kind === 'family' ? 0x1e1f22 : 0xb4b9c0, 0.6, M4(x, -0.76, -0.94, -0.5)); for (let i = 0; i < 4; i++) B.add(box(w * 0.7, 0.004, 0.004), 0x0c0c0e, 0, M4(x, -0.76 + (i - 1.5) * h * 0.2, -0.931, -0.5)); }

    // ---- seats with side bolsters, seams and head rests ----
    const chair = (x, me) => { const col = seat, T0 = (w, h, d, r, X0, Y, Z, rx, sh = 1, cc = col) => LS.add(soft(w, h, d, r), cc, 0.13, M4(x + X0, Y, Z, rx || 0), sh);
      if (!me){ T0(0.44, 0.13, 0.5, 0.04, 0, -0.62, -0.08, -0.1); } T0(0.42, 0.62, 0.13, 0.05, 0, -0.27, me ? 0.33 : 0.26, 0.2); for (const s of [-1, 1]){ T0(0.09, 0.52, 0.2, 0.035, s * 0.22, -0.3, me ? 0.29 : 0.22, 0.2, 0.92, S.up); if (!me) T0(0.09, 0.15, 0.46, 0.035, s * 0.22, -0.59, -0.08, -0.1, 0.92, S.up); B.add(cyl(0.006, 0.006, 0.1, 8), CH, 0.9, M4(x + s * 0.06, 0.045, me ? 0.4 : 0.33, 0.1)); stitch(B, [[x + s * 0.165, 0.0, me ? 0.32 : 0.25], [x + s * 0.165, -0.25, me ? 0.26 : 0.19], [x + s * 0.165, -0.5, me ? 0.2 : 0.13]], S.stitch); } T0(0.26, 0.17, 0.1, 0.045, 0, 0.12, me ? 0.41 : 0.34, 0.1); if (kind === 'sport' || kind === 'super' || kind === 'race') for (let i = 0; i < 5; i++) T0(0.26, 0.055, 0.02, 0.008, 0, -0.05 - i * 0.075, (me ? 0.29 : 0.22) - i * 0.0155, 0.2, 0.9); };
    chair(-2 * c, false); chair(0, true); LS.add(soft(WL + WR - 0.2, 0.55, 0.14, 0.05), seat, 0.12, M4(-c, -0.38, 1.0, 0.2)); LS.add(soft(WL + WR - 0.2, 0.14, 0.4, 0.05), seat, 0.12, M4(-c, -0.65, 0.76));
    // seat belt, your legs and shoes
    B.add(tube([[WR - 0.05, 0.02, 0.24], [0.17, -0.18, 0.12], [0.02, -0.4, 0.03], [-0.16, -0.58, 0.05]], 0.012, 30, 6), kind === 'race' ? 0xc02020 : 0x202125, 0.1);
    for (const s of [-1, 1]){ LS.add(tube([[s * 0.1, -0.62, 0.1], [s * 0.12, -0.57, -0.2], [s * 0.13, -0.56, -0.44], [s * 0.115, -0.68, -0.66], [s * 0.1, -0.84, -0.8]], 0.075, 30, 16), kind === 'race' ? 0x26408f : 0x2f4468, 0.03); B.add(soft(0.085, 0.07, 0.24, 0.03), kind === 'race' ? 0xd8d8d8 : 0x24201d, 0.3, M4(s * 0.09, -0.87, -0.86, 0.35)); }
    LS.add(new THREE.CapsuleGeometry(0.17, 0.3, 6, 20), S.sleeve, 0.04, M4(0, -0.5, 0.2, 0.15, 0, 0, [1.05, 1, 0.75]));

    // ---- rally cars: a steel cage; trucks: a CB radio; everyone: something hanging from the mirror ----
    if (S.cage){ const Y = 0xd8dade, t2 = pts => B.add(tube(pts, 0.021, 50, 12), Y, 0.35); mir((s, w) => { t2([[w - s * 0.06, -0.9, -0.98], [w - s * 0.055, -0.24, -1.0], [w - s * 0.09, R - 0.03, -0.44], [w - s * 0.09, R - 0.03, 0.3], [w - s * 0.06, -0.3, 0.34], [w - s * 0.06, -0.9, 0.34]]); t2([[w - s * 0.075, -0.62, -0.9], [w - s * 0.07, -0.44, -0.2], [w - s * 0.07, -0.52, 0.34]]); }); t2([[-WL + 0.09, R - 0.03, -0.44], [WR - 0.09, R - 0.03, -0.44]]); t2([[-WL + 0.09, R - 0.03, 0.3], [WR - 0.09, R - 0.03, 0.3]]); t2([[-WL + 0.09, R - 0.03, 0.3], [WR - 0.06, -0.8, 0.36]]); B.add(cyl(0.05, 0.05, 0.26, 20), 0xc01818, 0.6, M4(-c, -0.6, 0.42, 0, 0, PI / 2)); }
    if (kind === 'truck'){ B.add(soft(0.17, 0.04, 0.12, 0.006), 0x141518, 0.4, M4(-c, R - 0.03, -0.38, 0.1)); for (let i = 0; i < 3; i++) B.add(cyl(0.008, 0.009, 0.012, 14), 0xb0b5bc, 0.7, M4(-c - 0.05 + i * 0.05, R - 0.03, -0.316, PI / 2)); }
    g.add(B.mesh(plain, shade)); mk(LE, skin, 5); mk(LS, S.sk2, 5); mk(TR, S.tk, S.tk === 'wood' ? 3 : 9);

    // ---- mirrors: the road behind you, painted live ----
    const mv = document.createElement('canvas'); mv.width = HI ? 768 : 512; mv.height = mv.width / 4; const mt = liveTex(mv), mirr = { ctx: mv.getContext('2d', { willReadFrequently: true }),   // painted in normal memory: sending it from the graphics chip's own canvas made every frame wait 2 ms
       tex: mt, w: 768, h: 192, k: mv.width / 768 }, MG = bag(), my = Math.min(R - 0.075, 0.185), RM = M4(-c + 0.05, my, -0.6, 0.1, 0.42);
    const pane = (w, h, M, u0, u1) => { const p = new THREE.PlaneGeometry(w, h, 1, 1), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u0 + u.getX(i) * (u1 - u0)); MG.add(p, 0xffffff, 0, M); };
    pane(0.215, 0.054, RM.clone().multiply(M4(0, 0, 0.0125)), 0.22, 0.78); mir((s, w) => pane(0.148, 0.085, M4(w + s * 0.16, -0.15, -0.9, 0, s > 0 ? -0.3 : 0.48).multiply(M4(0, 0, 0.0005)), s > 0 ? 0.62 : 0.02, s > 0 ? 0.98 : 0.38)); g.add(MG.mesh(glowMat(mt)));
    { const b = bag(); b.add(soft(0.23, 0.066, 0.022, 0.02), 0x0d0d0f, 0.6, RM); b.add(tube([[-c + 0.045, my + 0.02, -0.61], [-c + 0.04, my + 0.06, -0.6], [-c + 0.03, R + 0.01, -0.5]], 0.009, 14, 10), 0x18191c, 0.4); g.add(b.mesh(plain)); }
    const toy = new THREE.Group(); { const b = bag(), y = -0.085; b.add(cyl(0.0008, 0.0008, 0.07, 5), 0xd8c8a0, 0, M4(0, -0.035, 0)); const pal = [[0xff8a1a, 0x2f9e44], [0xffd23a, 0xff4fa3], [0xffffff, 0xd02020]][hs % 3]; for (let i = 0; i < 7; i++) b.add(ball(0.0085, 10, 8), pal[i % 2], 0.1, M4(Math.cos(i / 7 * PI * 2) * 0.012, y + Math.sin(i / 7 * PI * 2) * 0.014, 0)); for (let i = 0; i < 3; i++) b.add(ball(0.006 - i * 0.001, 8, 6), pal[i & 1], 0.1, M4(0, y - 0.024 - i * 0.01, 0)); toy.add(b.mesh(plain)); toy.position.set(-c + 0.05, my - 0.03, -0.592); g.add(toy); }

    // ---- steering wheel ----
    const wheel = new THREE.Group(), piv = new THREE.Group(), r = S.r; piv.position.set(0, -0.36 - (r - 0.18) * 0.6, -0.56); piv.rotation.x = S.tough && kind !== 'race' ? -0.5 : -0.36; piv.add(wheel); g.add(piv);
    { const w = bag(), l = bag(), t = kind === 'classic' ? 0.0105 : 0.0165, flat = S.wheel === 'flat' || S.wheel === 'yoke', rim = []; for (let i = 0; i < 64; i++){ const a = i / 64 * PI * 2; let x = Math.cos(a) * r, y = Math.sin(a) * r; if (flat && y < -r * 0.8) y = -r * 0.8 - (Math.abs(y) - r * 0.8) * 0.12; if (S.wheel === 'yoke' && y > r * 0.86) y = r * 0.86 + (y - r * 0.86) * 0.25; rim.push(new V3(x, y, 0)); }
      const cr = new THREE.CatmullRomCurve3(rim, true), tg = new THREE.TubeGeometry(cr, HI ? 140 : 90, t, HI ? 16 : 11, true); (kind === 'classic' ? w : l).add(tg, kind === 'classic' ? 0x6b3413 : S.up, kind === 'classic' ? 0.8 : 0.16);
      if (kind !== 'classic'){ const n = 150; for (let i = 0; i < n; i++){ const p = cr.getPointAt(i / n), q = cr.getTangentAt(i / n), L = Math.hypot(p.x, p.y) || 1; w.add(box(0.0014, 0.0075, 0.0014), S.stitch, 0.05, M4(p.x * (1 - t / L), p.y * (1 - t / L), 0.004, 0, 0, Math.atan2(q.y, q.x) + 0.5)); } for (const s of [-1, 1]) l.add(new THREE.TorusGeometry(r, t * 1.13, 12, 20, 0.62), 0x141416, 0.03, M4(0, 0, 0, 0, 0, s > 0 ? 0.02 : PI - 0.64)); }
      else for (let i = 0; i < 44; i++){ const a = i / 44 * PI * 2; w.add(ball(0.0024, 6, 5), 0x3a1a08, 0.4, M4(Math.cos(a) * r, Math.sin(a) * r, -0.0095)); }
      if (S.mark) w.add(new THREE.TorusGeometry(S.wheel === 'yoke' ? r * 0.9 : r, t * 1.06, 12, 6, 0.13), accent, 0.2, M4(0, 0, 0, 0, 0, PI / 2 - 0.065));
      const spokes = S.wheel === 'thin' ? [0.35, PI - 0.35, -PI / 2] : [0.05, PI - 0.05, -PI / 2];
      for (const a of spokes){ const len = (Math.abs(a + PI / 2) < 0.01 && flat ? r * 0.8 : r) - 0.04; if (S.wheel === 'thin'){ w.add(soft(len, 0.022, 0.005, 0.003), 0xd6dade, 0.95, M4(Math.cos(a) * (0.035 + len / 2), Math.sin(a) * (0.035 + len / 2), -0.004, 0, 0, a)); for (let i = 0; i < 3; i++) w.add(cyl(0.006, 0.006, 0.0075, 16), 0x141414, 0.1, M4(Math.cos(a) * (0.07 + i * 0.033), Math.sin(a) * (0.07 + i * 0.033), -0.004, PI / 2)); }
        else { l.add(soft(len, Math.abs(a + PI / 2) < 0.01 ? 0.05 : 0.036, 0.016, 0.007), S.up, 0.15, M4(Math.cos(a) * (0.03 + len / 2), Math.sin(a) * (0.03 + len / 2), -0.008, 0, 0, a)); w.add(soft(len * 0.6, 0.0045, 0.004, 0.0015), 0xb4b9c1, 0.9, M4(Math.cos(a) * (0.06 + len / 2) - Math.sin(a) * -0.019, Math.sin(a) * (0.06 + len / 2) - 0.019 * Math.abs(Math.cos(a)), 0.002, 0, 0, a)); } }
      if (S.wheel === 'thin'){ w.add(cyl(0.036, 0.042, 0.024, 36), 0x2a1a12, 0.5, M4(0, 0, 0.004, PI / 2)); w.add(new THREE.TorusGeometry(0.037, 0.004, 10, 40), 0xe6e9ed, 0.95, M4(0, 0, 0.014)); }
      else { l.add(ball(0.06, 28, 16), S.up, 0.14, M4(0, -0.004, 0.002, 0, 0, 0, [1.08, 0.92, 0.42])); for (const s of [-1, 1]){ w.add(soft(0.036, 0.03, 0.008, 0.006), 0x0b0b0d, 0.6, M4(s * 0.088, 0.004, 0.006)); for (let i = 0; i < 4; i++) w.add(soft(0.0125, 0.0095, 0.005, 0.002), 0x4a4e55, 0.5, M4(s * 0.088 + (i & 1 ? 0.0075 : -0.0075), 0.004 + (i & 2 ? 0.0065 : -0.0065), 0.011)); }
        if (S.wheel === 'yoke' || kind === 'race'){ w.add(cyl(0.0095, 0.01, 0.012, 20), 0xd02018, 0.6, M4(0.052, -0.05, 0.012, PI / 2)); w.add(cyl(0.0095, 0.01, 0.012, 20), kind === 'race' ? 0x2f9e44 : 0x2f6bff, 0.6, M4(-0.052, -0.05, 0.012, PI / 2)); } }
      // the maker's badge: a small round sun with a road through it
      w.add(cyl(0.0165, 0.0165, 0.004, 30), 0xd9dde2, 0.95, M4(0, 0, 0.0275, PI / 2)); w.add(cyl(0.0138, 0.0138, 0.0045, 30), accent, 0.6, M4(0, 0, 0.028, PI / 2)); for (const [x, q] of [[-0.0035, -0.35], [0.0035, 0.35]]) w.add(box(0.0017, 0.02, 0.001), 0xf4f4f4, 0.4, M4(x, 0, 0.0307, 0, 0, q));
      const lm = l.mesh(cabinMat(LT, surf(skin))), pp = lm.geometry.attributes.position, uu = lm.geometry.attributes.uv; for (let i = 0; i < pp.count; i++) uu.setXY(i, pp.getX(i) * 7, pp.getY(i) * 7); wheel.add(lm); wheel.add(w.mesh(plain)); }
    // paddles and the two stalks behind it
    { const b = bag(); if (kind === 'super' || kind === 'sport' || kind === 'lux') for (const s of [-1, 1]) b.add(soft(0.045, 0.1, 0.005, 0.004), S.tk === 'carbon' ? 0x2a2b2f : 0xb4b9c1, 0.8, M4(s * (r - 0.045), 0.045, -0.03, 0, 0, -s * 0.25)); for (const s of [-1, 1]){ b.add(cyl(0.0055, 0.007, 0.13, 10), 0x1b1c1f, 0.35, M4(s * 0.12, 0.028, -0.052, 0, 0, -s * 1.35)); b.add(cyl(0.009, 0.009, 0.034, 14), 0x25272b, 0.4, M4(s * 0.185, 0.043, -0.052, 0, 0, -s * 1.35)); b.add(box(0.012, 0.0012, 0.001), 0xf0f0f0, 0, M4(s * 0.185, 0.043, -0.0425, 0, 0, -s * 0.2)); } piv.add(b.mesh(plain)); }
    { const b = bag(); b.add(cyl(0.05, 0.065, 0.24, 24), 0x141518, 0.15, M4(0, piv.position.y - 0.02, -0.7, PI / 2 + 0.3)); g.add(b.mesh(plain)); }

    // ---- your hands: they turn the wheel, and the left one reaches for the gear lever ----
    const SK = S.glove ? { glove: 0x1d1e22, pad: kind === 'race' ? 0xc02020 : accent, seam: 0x3a3c42, sleeve: S.sleeve } : { glove: 0x84604b, pad: 0x8b6752, seam: 0x6d4c3a, sleeve: S.sleeve, cuff: new THREE.Color(S.sleeve).multiplyScalar(0.55).getHex() }, H = {};
    for (const s of [1, -1]){ const b = bag(); hand(b, M4(), s, s < 0 && !S.glove ? { ...SK, ring: 0xc9a23a } : SK); b.add(tube([[s * 0.123, -0.115, 0.31], [s * 0.15, -0.14, 0.44], [s * 0.15, -0.16, 0.6], [s * 0.1, -0.17, 0.76]], 0.0665, 24, 24), SK.sleeve, 0.05); b.add(ball(0.0665, 24, 18), SK.sleeve, 0.05, M4(s * 0.123, -0.115, 0.31)); b.add(ball(0.085, 18, 14), SK.sleeve, 0.05, M4(s * 0.095, -0.17, 0.77)); const o = new THREE.Group(); o.matrixAutoUpdate = false; o.add(b.mesh(plain)); g.add(o); H[s] = o; }
    // ---- windows and wipers ----
    const gb = [new V3(-c, -0.2, -1.2), new V3(-c, R, -0.42)], up = gb[1].clone().sub(gb[0]), GH = up.length(); up.normalize(); const nrm = new V3(1, 0, 0).cross(up).normalize(), GM = new THREE.Matrix4().makeBasis(new V3(1, 0, 0), up, nrm).setPosition(gb[0]);
    const quad = (a, b, d, e) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d, ...a, ...d, ...e], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); q.computeVertexNormals(); return q; };
    const GL = bag(); GL.add(quad([-WL, -0.2, -1.2], [WR, -0.2, -1.2], [WR - 0.04, R, -0.42], [-WL + 0.04, R, -0.42]), 0xffffff, 0); mir((s, w) => GL.add(quad([w, -0.19, -1.1], [w, -0.19, 0.25], [w - s * 0.04, R, 0.2], [w - s * 0.04, R, -0.42]), 0xffffff, 0)); const glass = GL.mesh(glassMat(LT, 1.4, 0xb8c8d6)); glass.renderOrder = 60; g.add(glass);
    const px = [-hw * 0.62, hw * 0.12], wipers = wiperArms(g, GM, px, plain);
    g.userData = { kind, S, LT, clu, nav, mirr, mood: moodM, wheel, piv, H, lever: [lx, ly + 0.012, lz], toy, wipers, accent, GM, GH, hw, r, px }; g.visible = false; return g;
  }

  /* ================= the live pictures ================= */
  const begin = P => { const c = P.ctx; c.setTransform(P.k, 0, 0, P.k, 0, 0); return c; }, F = (c, s, w = 600) => { c.font = `${w} ${s}px ${FONT}`; };
  const txt = (c, s, x, y, size, col, al = 'center', w = 600) => { F(c, s === '' ? 10 : size, w); c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const LOOK = {
    round: { face: ['#23262d', '#0b0c0f'], ink: '#eef1f5', num: '#e4e8ee', needle: '#ff5a2a', red: '#ff3b4a' }, sport: { face: ['#191a1f', '#050506'], ink: '#ffffff', num: '#ffffff', needle: '#ff2a2a', red: '#ff2a2a' }, chrome: { face: ['#f6efdc', '#d9cba8'], ink: '#2a2320', num: '#2a2320', needle: '#c8281c', red: '#c8281c' } };
  const dialAt = (x, max) => PI * 0.75 + PI * 1.5 * clamp(x / max, 0, 1);
  function dialFace(c, cx, cy, r, max, step, label, red, TH){
    const an = x => dialAt(x, max), f = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); f.addColorStop(0, TH.face[0]); f.addColorStop(1, TH.face[1]); c.fillStyle = f; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    if (red){ c.strokeStyle = TH.red; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, r - 7, an(red), an(max)); c.stroke(); }
    const n = Math.round(max / step) * 5; for (let i = 0; i <= n; i++){ const x = i * step / 5, a = an(x), b = i % 5 === 0; c.strokeStyle = red && x >= red - 1e-6 ? TH.red : TH.ink; c.globalAlpha = b ? 1 : 0.6; c.lineWidth = b ? 3.2 : 1.3; const r1 = r - (b ? 17 : 10); c.beginPath(); c.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); c.globalAlpha = 1; if (b) txt(c, String(Math.round(x)), cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30), max > 99 ? 15 : 19, red && x >= red ? TH.red : TH.num, 'center', 700); }
    txt(c, label, cx, cy + r * 0.72, 11, TH.num);
  }
  function needle(c, cx, cy, r, v, max, TH){
    const a = dialAt(v, max), nx = Math.cos(a), ny = Math.sin(a); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(cx - ny * 4 + 2, cy + nx * 4 + 4); c.lineTo(cx + nx * (r - 14) + 2, cy + ny * (r - 14) + 4); c.lineTo(cx + ny * 4 + 2, cy - nx * 4 + 4); c.fill(); c.fillStyle = TH.needle; c.beginPath(); c.moveTo(cx - ny * 4 - nx * 16, cy + nx * 4 - ny * 16); c.lineTo(cx + nx * (r - 13) - ny, cy + ny * (r - 13) + nx); c.lineTo(cx + nx * (r - 13) + ny, cy + ny * (r - 13) - nx); c.lineTo(cx + ny * 4 - nx * 16, cy - nx * 4 - ny * 16); c.fill(); const k = c.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 12); k.addColorStop(0, '#7d828a'); k.addColorStop(1, '#17181b'); c.fillStyle = k; c.beginPath(); c.arc(cx, cy, 11, 0, 7); c.fill();
  }
  // the parts of a picture that never change are painted once and copied from then on (again until the letters have loaded)
  function still(P, key, paint){
    const c = P.ctx; if (P.still && P.stillKey === key){ c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(P.still, 0, 0); begin(P); return; }
    const cv = document.createElement('canvas'); cv.width = c.canvas.width; cv.height = c.canvas.height; const q = begin({ ctx: cv.getContext('2d'), k: P.k }); paint(q);
    if (document.fonts.status === 'loaded'){ P.still = cv; P.stillKey = key; } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); begin(P);
  }
  // the little warning pictures
  const ICON = {
    left: c => { c.beginPath(); c.moveTo(-11, 0); c.lineTo(0, -9); c.lineTo(0, -4); c.lineTo(10, -4); c.lineTo(10, 4); c.lineTo(0, 4); c.lineTo(0, 9); c.fill(); }, right: c => { c.scale(-1, 1); ICON.left(c); },
    brake: c => { c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.stroke(); for (const s of [0, PI]){ c.beginPath(); c.arc(0, 0, 11, s - 0.8, s + 0.8); c.stroke(); } c.fillRect(-1.2, -4.5, 2.4, 5.5); c.fillRect(-1.2, 2.4, 2.4, 2.4); },
    engine: c => { c.beginPath(); c.moveTo(-11, -2); c.lineTo(-8, -2); c.lineTo(-8, -5); c.lineTo(-4, -5); c.lineTo(-4, -8); c.lineTo(3, -8); c.lineTo(3, -5); c.lineTo(6, -5); c.lineTo(8, -2); c.lineTo(11, -4); c.lineTo(11, 6); c.lineTo(8, 4); c.lineTo(6, 8); c.lineTo(-5, 8); c.lineTo(-8, 4); c.lineTo(-11, 4); c.closePath(); c.stroke(); },
    nitro: c => { c.beginPath(); c.moveTo(3, -11); c.lineTo(-7, 2); c.lineTo(-1, 2); c.lineTo(-3, 11); c.lineTo(7, -3); c.lineTo(1, -3); c.closePath(); c.fill(); }, lamp: c => { c.beginPath(); c.arc(2, 0, 7, -PI / 2, PI / 2); c.closePath(); c.fill(); for (const y of [-5, 0, 5]) c.fillRect(-11, y - 1, 9, 2); },
    rain: c => { c.beginPath(); c.arc(0, 6, 13, -PI * 0.8, -PI * 0.2); c.stroke(); c.beginPath(); c.moveTo(0, 8); c.lineTo(6, -6); c.stroke(); }, slip: c => { c.strokeRect(-6, -8, 12, 7); for (const s of [-1, 1]){ c.beginPath(); c.moveTo(s * 5, 1); c.quadraticCurveTo(s * 1, 4, s * 5, 6); c.quadraticCurveTo(s * 9, 8, s * 5, 11); c.stroke(); } } };
  const icon = (c, k, x, y, on, col, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = on ? col : 'rgba(150,155,165,.16)'; c.lineWidth = 2; ICON[k](c); c.restore(); };
  function lamps(c, o, y, xs){ const [a, b] = xs, on = o.W; icon(c, 'left', a, 22, on.left, '#3cff6a', 1.1); icon(c, 'right', b, 22, on.right, '#3cff6a', 1.1); [['brake', '#ff3b3b'], ['engine', '#ffae20'], ['nitro', '#ffae20'], ['lamp', '#3cff6a'], ['rain', '#5ec8ff'], ['slip', '#ffae20']].forEach(([k, col], i) => icon(c, k, a + (i + 0.5) * (b - a) / 6, y, on[k], col, 0.78)); }
  function drawCluster(R, o){
    const P = R.clu, c = begin(P), S = R.S, ac = hex(R.accent), max = o.vmax, st = max > 320 ? 80 : max > 240 ? 40 : 20, mx = Math.ceil(max / st) * st, red = o.redk;
    if (S.dial === 'digital'){
      const bg = c.createLinearGradient(0, 0, 0, 240); bg.addColorStop(0, '#0c1018'); bg.addColorStop(1, '#040508'); c.fillStyle = bg; c.fillRect(0, 0, 640, 240); const lux = R.kind === 'lux';
      // the road ahead, drawn between the numbers
      c.save(); c.beginPath(); c.rect(190, 40, 260, 156); c.clip(); const rg = c.createLinearGradient(0, 90, 0, 200); rg.addColorStop(0, 'rgba(80,110,150,0)'); rg.addColorStop(1, 'rgba(80,110,150,.5)'); c.fillStyle = rg; c.beginPath(); c.moveTo(300 - o.steer * 24, 92); c.lineTo(340 - o.steer * 24, 92); c.lineTo(450, 200); c.lineTo(190, 200); c.fill(); c.strokeStyle = '#e8eef6'; for (let i = 0; i < 6; i++){ const q = mod(i - o.dist * 0.12, 6) / 6, z = 1 / (0.12 + (1 - q) * 1.1), y = 92 + z * 13; if (y > 210) continue; c.lineWidth = 0.8 + z * 0.35; c.beginPath(); c.moveTo(320 - o.steer * 24 * Math.max(0, 1 - z / 8), y); c.lineTo(320 - o.steer * 24 * Math.max(0, 1 - z / 8), y + z * 2.4); c.stroke(); } c.restore();
      const arc = (cx, f, col, rd) => { c.lineCap = 'butt'; c.lineWidth = 13; const by = {}; for (let i = 0; i < 40; i++){ const u = i / 39, k = u <= f ? (rd && u > rd ? '#ff3040' : col) : rd && u > rd ? 'rgba(255,48,64,.25)' : 'rgba(255,255,255,.11)'; (by[k] = by[k] || []).push(PI * 0.78 + u * PI * 1.44); }
        for (const k in by){ c.strokeStyle = k; c.beginPath(); for (const a of by[k]){ c.moveTo(cx + Math.cos(a) * 90, 124 + Math.sin(a) * 90); c.arc(cx, 124, 90, a, a + 0.085); } c.stroke(); } };
      arc(108, o.rpm / o.rmax, lux ? '#e8d2a4' : ac, red / o.rmax); arc(532, o.kmh / mx, lux ? '#e8d2a4' : '#5ef2ff'); txt(c, String(o.gear), 108, 118, 74, '#fff', 'center', 700); txt(c, `${(o.rpm).toFixed(1)} x1000`, 108, 172, 14, '#a8b4c4'); txt(c, String(o.kmh), 532, 116, 58, '#fff', 'center', 700); txt(c, 'KM/H', 532, 156, 15, '#a8b4c4'); txt(c, o.clock, 320, 54, 20, '#dfe6ee'); if (!lux && o.rpm > red - 0.3){ c.fillStyle = Math.sin(o.t * 40) > 0 ? '#ff3040' : '#ffd23a'; for (let i = 0; i < 9; i++){ c.beginPath(); c.arc(248 + i * 18, 76, 5, 0, 7); c.fill(); } }
    } else {
      const th = LOOK[S.dial];
      still(P, [S.dial, o.rmax, red, mx, st].join(), c => { c.fillStyle = '#050506'; c.fillRect(0, 0, 640, 240); dialFace(c, 117, 122, 104, o.rmax, 1, 'RPM x1000', red, th); dialFace(c, 523, 122, 104, mx, st, 'KM/H', 0, th);
        c.fillStyle = '#0a0b0e'; c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(240, 48, 160, 112, 10); c.fill(); c.stroke(); txt(c, 'KM/H', 306, 126, 13, '#98a2b0'); txt(c, 'GEAR', 374, 126, 11, '#98a2b0'); });
      needle(c, 117, 122, 104, o.rpm, o.rmax, th); needle(c, 523, 122, 104, o.kmh, mx, th); txt(c, String(o.kmh), 306, 92, 54, '#f6f8fb', 'center', 700); txt(c, String(o.gear), 374, 90, 34, ac === '#8f98a6' ? '#5ef2ff' : ac, 'center', 700); txt(c, o.clock, 320, 148, 12, '#98a2b0');
    }
    // nitro and car health bars, warning lamps
    const by = 178; [['nitro', o.nos, '#ff8a2a', 244], ['engine', o.health, o.health < 0.35 ? '#ff3b3b' : '#3cd070', 326]].forEach(([k, f, col, x]) => { icon(c, k, x + 3, by, true, col, 0.62); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 16, by - 4, 54, 8); c.fillStyle = col; c.fillRect(x + 16, by - 4, 54 * clamp(f, 0, 1), 8); }); lamps(c, o, 214, [218, 422]);
    P.tex.needsUpdate = true;
  }
  function drawNav(R, o){
    const P = R.nav, c = begin(P), ac = R.kind === 'classic' ? '#ffc070' : '#5ef2ff', src = LG.mm.canvas; c.fillStyle = '#0b1320'; c.fillRect(0, 0, 512, 300);
    // the real map: the same roads, places and cars as the round map, cut to a wide picture
    c.imageSmoothingQuality = 'high'; c.drawImage(src, 36, 58, 268, 157, 0, 0, 512, 300); if (o.night){ c.fillStyle = 'rgba(6,12,34,.42)'; c.fillRect(0, 0, 512, 300); }
    const cx = (170 - 36) / 268 * 512, cy = (170 - 58) / 157 * 300; c.fillStyle = 'rgba(94,242,255,.22)'; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#1577ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy - 17); c.lineTo(cx + 12, cy + 13); c.lineTo(cx, cy + 6); c.lineTo(cx - 12, cy + 13); c.closePath(); c.stroke(); c.fill();
    c.fillStyle = 'rgba(7,10,17,.88)'; c.fillRect(0, 0, 512, 40); c.fillRect(0, 262, 512, 38); txt(c, '♪', 18, 21, 20, ac, 'center', 700); txt(c, String(o.radio).slice(0, 22), 34, 21, 18, '#f3f6fa', 'left', 700); if (o.play) for (let i = 0; i < 5; i++){ const h = 4 + Math.abs(Math.sin(o.t * (5 + i) + i * 2)) * 14; c.fillStyle = ac; c.fillRect(384 + i * 7, 30 - h, 4.5, h); } txt(c, o.clock, 498, 21, 19, '#f3f6fa', 'right', 700);
    txt(c, o.to || 'FREE DRIVE', 14, 282, 16, o.to ? '#ffd166' : '#a9b6c6', 'left', 700); txt(c, o.toD || `${o.kmh} KM/H`, 498, 282, 16, '#f3f6fa', 'right', 700); if (o.heat > 0){ c.fillStyle = Math.sin(o.t * 14) > 0 ? '#ff2f4f' : '#2f6bff'; c.fillRect(0, 40, 512, 5); c.fillRect(0, 257, 512, 5); }
    P.tex.needsUpdate = true;
  }
  const mod = (a, m) => ((a % m) + m) % m;   // stays positive when you reverse
  // what is behind you: sky, houses, road, and every car that really is there
  function drawRear(R, o){ const P = R.mirr, c = begin(P); rearView(c, o, 768, 192, 78, 330, 384, 0, 1.2); c.fillStyle = 'rgba(190,205,225,.07)'; c.fillRect(0, 0, 768, 192); P.tex.needsUpdate = true; }
  // W, H: the picture; hz: where the horizon is; f: how strong the zoom is; cx: where straight back is; mx, eh: how far the mirror sits from the middle of the car, and how high
  function rearView(c, o, W, H, hz, f, cx, mx, eh){
    const N = o.dark, mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * N)), css = a => `rgb(${a[0]},${a[1]},${a[2]})`, wet = o.wet, sky = c.createLinearGradient(0, 0, 0, hz), ln = Math.PI / 180;
    sky.addColorStop(0, css(mix(wet ? [128, 138, 152] : [108, 160, 216], [10, 14, 34]))); sky.addColorStop(1, css(mix(wet ? [176, 182, 190] : [214, 226, 232], [40, 38, 66]))); c.fillStyle = sky; c.fillRect(0, 0, W, hz);
    const g0 = o.city ? [104, 104, 106] : [98, 128, 72]; c.fillStyle = css(mix(g0, [22, 22, 30])); c.fillRect(0, hz, W, H - hz);
    // houses slide past while you drive
    if (o.city) for (const s of [-1, 1]) for (let i = 9; i >= 0; i--){ const z = 9 + mod(i * 13 + o.dist, 130), k = f / z, n = Math.floor((i * 13 + o.dist) / 130) * 10 + i, q = mod(n * 37 + (s > 0 ? 5 : 0), 6), h = (7 + mod(n * 7919 + (s > 0 ? 3 : 0), 9)) * k, x = cx + (s * 11 - mx) * k, w = 11 * k; c.fillStyle = css(mix([[176, 142, 112], [128, 152, 150], [190, 168, 120], [148, 134, 164], [196, 128, 112], [168, 172, 176]][q], [26, 24, 38])); c.fillRect(s > 0 ? x : x - w, hz + eh * k - h, w, h); { c.fillStyle = N > 0.4 ? 'rgba(255,214,130,.75)' : 'rgba(40,52,66,.6)'; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if ((n + a * 3 + b * 5) % 3) c.fillRect((s > 0 ? x : x - w) + w * (0.16 + a * 0.28), hz + eh * k - h * (0.88 - b * 0.28), w * 0.14, h * 0.1); } }
    c.fillStyle = css(mix(wet ? [70, 74, 82] : [84, 84, 88], [20, 20, 26])); c.beginPath(); const kH = (H - hz) / eh, half = 108 / 19; c.moveTo(cx - 4, hz); c.lineTo(cx + 4, hz); c.lineTo(cx + (half - mx) * kH, H); c.lineTo(cx - (half + mx) * kH, H); c.fill();
    c.fillStyle = css(mix([236, 230, 206], [120, 118, 110])); for (let i = 0; i < 12; i++){ const z = 2.6 + mod(i * 6 + o.dist, 72), k = f / z, k2 = f / (z + 2.4), y = hz + eh * k, y2 = hz + eh * k2; c.beginPath(); c.moveTo(cx + (2 - mx) * k, y); c.lineTo(cx + (2.16 - mx) * k, y); c.lineTo(cx + (2.16 - mx) * k2, y2); c.lineTo(cx + (2 - mx) * k2, y2); c.fill(); }
    const list = []; for (const [arr, t] of o.cars) for (const q of arr){ const dx = q.x - o.x, dz = q.z - o.z, d = -(dx * o.sh + dz * o.ch), rx = -(dx * o.ch - dz * o.sh); if (d > 3.5 && d < 120 && Math.abs(rx) < d * 1.3 + 3) list.push([d, rx, q, t]); } list.sort((a, b) => b[0] - a[0]);
    for (const [d, rx, q, t] of list.slice(-14)){ const k = f / d, sp = q.spec || {}, z = sp.size || [1.9, 0.6, 4.4], w = z[0] * k, big = (z[1] > 0.8 ? 2.1 : 1.45) * k, x = cx + (rx - mx) * k, y = hz + eh * k, pm = q.mesh && q.mesh.userData.bodyMat, col = pm && pm.color ? pm.color.getHex() : 0xb8bcc2, cc = t === 1 ? [238, 240, 244] : [col >> 16 & 255, col >> 8 & 255, col & 255];
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - w * 0.52, y - k * 0.08, w * 1.04, k * 0.16); c.fillStyle = css(mix(cc, cc.map(v => v * 0.25))); c.beginPath(); c.roundRect(x - w / 2, y - big * 0.62, w, big * 0.55, w * 0.08); c.fill(); c.beginPath(); c.moveTo(x - w * 0.43, y - big * 0.58); c.lineTo(x - w * 0.33, y - big); c.lineTo(x + w * 0.33, y - big); c.lineTo(x + w * 0.43, y - big * 0.58); c.fill(); c.fillStyle = css(mix([52, 66, 82], [12, 14, 20])); c.beginPath(); c.moveTo(x - w * 0.37, y - big * 0.6); c.lineTo(x - w * 0.29, y - big * 0.94); c.lineTo(x + w * 0.29, y - big * 0.94); c.lineTo(x + w * 0.37, y - big * 0.6); c.fill(); c.fillStyle = '#141416'; c.fillRect(x - w * 0.46, y - big * 0.14, w * 0.17, big * 0.14); c.fillRect(x + w * 0.29, y - big * 0.14, w * 0.17, big * 0.14); c.fillRect(x - w * 0.22, y - big * 0.32, w * 0.44, big * 0.13);
      for (const s of [-1, 1]){ const lx = x + s * w * 0.37, lyy = y - big * 0.4; if (N > 0.3){ const gl = c.createRadialGradient(lx, lyy, 0, lx, lyy, w * 0.5); gl.addColorStop(0, 'rgba(255,248,220,.95)'); gl.addColorStop(0.25, 'rgba(255,240,200,.4)'); gl.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = gl; c.fillRect(lx - w * 0.5, lyy - w * 0.5, w, w); } else { c.fillStyle = '#f2f0e4'; c.fillRect(lx - w * 0.07, lyy - big * 0.04, w * 0.14, big * 0.08); } }
      if (t === 1){ const f = Math.sin(o.t * 16) > 0; for (const s of [-1, 1]){ c.fillStyle = (s > 0) === f ? (s > 0 ? '#ff2f45' : '#2f7bff') : '#30303a'; c.fillRect(x + (s > 0 ? 0 : -w * 0.2), y - big * 1.08, w * 0.2, big * 0.08); } } }
  }

  /* ================= sitting in it ================= */
  const _m = new THREE.Matrix4(), _p = new V3(), _q = new THREE.Quaternion(), _p2 = new V3(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), one = new V3(1, 1, 1), _c = new THREE.Color();
  const pose = (R, s, ang) => _m.compose(_p.set(0, 0, 0), _q.setFromEuler(_e.set(0, 0, ang)), one).premultiply(R.piv.matrix).multiply(M4(s * Math.cos(R.S.grip || 0.36) * R.r, Math.sin(R.S.grip || 0.36) * R.r, 0, R.S.wrist || 0, 0, s * (R.S.grip || 0.36) - ang * 0.6));   // grip: how high up the wheel you hold it; wrist: hands bent down on a flat wheel, so your arms do not stick up
  function tick(rig, cam, car, dt, speed){
    const R = rig.userData, h = headOf(R), LT = R.LT, N = night(), S = R.S, t = game.time, P = LG.statsFor(car), sus = car.sus || { pitch: 0, roll: 0 }, fx = Math.sin(car.h), fz = Math.cos(car.h), fwd = car.vx * fx + car.vz * fz;
    if (Math.abs(fwd - h.v) > 25) h.v = fwd; ease(h, 'acc', dt > 0 ? clamp((fwd - h.v) / dt, -30, 30) : 0, 6, dt); h.v = fwd;
    const lat = clamp(car.steerVis * Math.min(1, speed / 22), -1, 1), slip = speed > 4 ? wrapA(Math.atan2(car.vx, car.vz) - car.h) : 0, sl = Math.abs(slip) < 1.2 ? slip : 0, bump = clamp(car.surf && LG.SURF && car.surf !== LG.SURF.road ? speed / 30 : 0, 0, 1);
    // lean in turns, dip when you brake, pushed back when you speed up; your eyes look into the turn and level the horizon a bit
    ease(h, 'x', lat * 0.045, 3.2, dt); ease(h, 'y', -Math.abs(lat) * 0.006, 4, dt); ease(h, 'z', clamp(h.acc * 0.0032, -0.055, 0.04) + (game.nosOn ? 0.022 : 0), 5, dt); ease(h, 'yaw', car.steerVis * 0.13 + sl * 0.35, 4, dt); ease(h, 'pitch', clamp(h.acc * 0.0016, -0.03, 0.02) + sus.pitch * 0.5, 6, dt); ease(h, 'roll', lat * 0.022 + sus.roll * 0.5, 5, dt);
    ease(h, 'buf', Math.min(1, speed / 75) * 0.0011 + bump * 0.0035 + (game.nosOn ? 0.0022 : 0) + (S.tough ? Math.min(1, speed / 40) * 0.0007 : 0) + Math.min(1, game.shake) * 0.016, 9, dt); if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.5);
    const P0 = h.pitch; h.pitch -= S.down || 0.07; sit(rig, cam, h, dt, h.buf); h.pitch = P0;
    // light: the sun through the windows, less sky than outside; soft lamps at night
    const s = LG.sun, a = LG.hemi; LT.uSunD.value.copy(LG.sunDir); LT.uSunC.value.copy(s.color).multiplyScalar(s.intensity * 0.92 * (1 - N * 0.8)); LT.uAmb.value.copy(a.color).multiplyScalar(a.intensity * 0.95 * (1 - N * 0.7)).addScalar(0.34 * (1 - N) + 0.1); _c.setHex(R.accent).lerp(_c.clone().setRGB(0.7, 0.8, 1), 0.55); LT.uFlood.value.setRGB(_c.r, _c.g, _c.b).multiplyScalar(0.6 * N); LT.uGlow.value = 0.06 + N * 1.1; _c.setHex(R.kind === 'classic' || R.kind === 'lux' ? 0xffc890 : R.accent); R.mood.material.color.copy(_c).multiplyScalar(0.12 + N * 1.6);
    // wheel, hands and gear changes
    const ang = car.steerVis * 1.9; R.wheel.rotation.z = ang; R.piv.updateMatrix(); const G = LG.AIG && LG.AIG.ok ? LG.AIG : null, rev = fwd < -0.6, drag = LG.RX && LG.RX.drag, part = speed / P.max * 5.4, gear = rev ? 'R' : speed < 0.8 ? 'N' : G ? G.label : drag ? drag.gear + 1 : Math.min(6, 1 + Math.floor(speed / P.max * 5.4)); R.gt = Math.max(0, (R.gt || 0) - dt);
    if (gear !== R.gear){ if (R.gear !== undefined && R.gt <= 0 && S.lever !== 'buttons') R.gt = 0.62; R.gear = gear; } R.H[1].matrix.copy(pose(R, 1, ang * (S.follow || 0.42))); const left = pose(R, -1, ang * (S.follow || 0.42)), k = R.gt > 0 ? clamp(Math.min((0.62 - R.gt) / 0.16, R.gt / 0.2), 0, 1) : 0, e = k * k * (3 - 2 * k);
    if (e > 0){ left.decompose(_p, _q, _p2); const L = R.lever, tug = Math.sin(clamp((0.62 - R.gt - 0.16) / 0.26, 0, 1) * PI) * 0.03; _p.lerp(_p2.set(L[0], L[1], L[2] + tug), e); _p.y += Math.sin(e * PI) * 0.03; _q.slerp(_q2.setFromEuler(_e.set(-0.15, -0.25, 0.1)), e); R.H[-1].matrix.compose(_p, _q, one); } else R.H[-1].matrix.copy(left);
    // the charm on the mirror swings
    const T = R.toy.rotation; R.tv = R.tv || [0, 0]; const to = [clamp(-h.acc * 0.035, -0.9, 0.9), clamp(lat * 0.7, -0.9, 0.9)]; [['x', 0], ['z', 1]].forEach(([ax, i]) => { R.tv[i] += ((to[i] - T[ax]) * 60 - R.tv[i] * 2.4) * Math.min(dt, 0.033); T[ax] = clamp(T[ax] + R.tv[i] * Math.min(dt, 0.033), -1.2, 1.2); });
    if (R.extra) R.extra(R, car, dt, h, lat, gear);
    // wipers follow the same clock as the cleaned part of the glass (src/render/renderer)
    const ph = LG.PW.wipeP, kb = ph < 0.3 ? ph / 0.3 : ph < 0.6 ? 1 - (ph - 0.3) / 0.3 : 0; for (const w of R.wipers) w.rotation.z = 0.05 + kb * 1.75;
    // pictures: at most one for each frame you see (a slow frame runs this twice, and two pictures would make it slower still)
    R.dist = (R.dist || 0) + fwd * dt; R.ct = (R.ct || 0) - dt; R.nt = (R.nt || 0) - dt; const seen = LG.renderer.info.render.frame, free = R.seen !== seen;
    const sm = R.rv = R.rv || { r: 1, k: 0 }, EP = LG.engineProfile(car.spec.id), redk = clamp((EP && EP.red || 6500) / 1000, S.redMin || 4, 14), rmax = Math.ceil(redk + 0.8), rk = (G ? clamp(G.r, 0, 1.03) : drag ? clamp(drag.u || 0, 0.12, 1.03) : speed > 0.8 ? 0.25 + 0.7 * (part % 1) : 0.12) * redk; ease(sm, 'r', Math.max(S.idle || (speed < 1 && !keys.gas ? 0.8 : 0.9), rk), 14, dt); const kmh = Math.round(Math.abs(speed) * 3.6), blink = t * 1.5 % 1 < 0.5, hz = (car.dmg || 0) > 0.85;
    ease(sm, 'k', kmh, 16, dt); const turnL = keys.left && speed < 13 && speed > 0.5, turnR = keys.right && speed < 13 && speed > 0.5; if (turnL) R.tl = 1.2, R.tr = 0; if (turnR) R.tr = 1.2, R.tl = 0; R.tl = Math.max(0, (R.tl || 0) - dt); R.tr = Math.max(0, (R.tr || 0) - dt);
    const hr = Math.floor(game.dayT * 24) % 24, mn = Math.floor(game.dayT * 24 % 1 * 60), clock = String(hr).padStart(2, '0') + ':' + String(mn).padStart(2, '0'), nos = game.nos / LG.nosCap();
    if (!free) return;
    if (R.ct <= 0 && !(R.nt <= 0 && R.dial)){ R.ct = 1 / 30; R.seen = seen; R.dial = true; (R.draw || drawCluster)(R, { rpm: sm.r, rmax, redk, kmh, vmax: Math.max(S.topMin || 160, P.max * 3.6 * 1.15), gear, nos, health: 1 - clamp(car.dmg || 0, 0, 1), clock, t, steer: car.steerVis, dist: R.dist, W: { left: blink && (R.tl > 0 || hz), right: blink && (R.tr > 0 || hz), brake: !!keys.hand || speed < 0.3 && !keys.gas, engine: (car.dmg || 0) > 0.4 && ((car.dmg || 0) < 0.7 || blink), nitro: nos < 0.15, lamp: game.darkness > 0.25, rain: LG.PW.wipeOn > 0, slip: Math.abs(sl) > 0.22 && speed > 8 && t * 5 % 1 < 0.6 } }); return; }
    if (R.nt > 0) return; R.nt = 1 / 24; R.seen = seen; R.dial = false; R.turn = ((R.turn ?? 2) + 1) % 3;   // dial: the dials went last, so at 30 pictures a second or less the map and mirrors still get their turn
    if (R.turn === 0){ const st = LG.STATIONS[game.save.radio], m = game.mission, w = m ? m.arrowTo || (m.target && LG.objMarker.visible ? m.target : null) : game.waypoint, d = w ? Math.hypot(w.x - car.x, w.z - car.z) : 0; drawNav(R, { radio: st ? st.name : 'Radio off', play: st && game.save.radio > 0 && !/off/i.test(st.name), clock, t, night: N > 0.5, kmh, heat: game.heat, to: m ? 'YOUR JOB' : w ? 'YOUR PLACE' : '', toD: w ? (d > 999 ? (d / 1000).toFixed(1) + ' KM' : Math.round(d) + ' M') : '' }); }
    else (R.rear || drawRear)(R, { t, dist: R.dist, x: car.x, z: car.z, sh: fx, ch: fz, dark: N, wet: game.rainI > 0.25, city: Math.abs(car.x) < 560 && Math.abs(car.z) < 560, cars: [[game.traffic, 0], [game.rivals || [], 0], [game.police, 1]] });
  }

  // the newest few stay ready, older ones are thrown away
  let lorry = null; const made = new Map(), keyOf = spec => spec.lorry ? 'lorry:' + sizes() : styleOf(spec) + ':' + hash(spec.id) % 12 + ':' + (spec.decal || 0) + ':' + sizes();   // a new window size gets fresh, sharp pictures
  function get(spec, scene){
    const k = keyOf(spec); let g = made.get(k); if (g){ made.delete(k); made.set(k, g); return g; }
    g = spec.lorry ? (lorry || (lorry = lorryInside({ T, HI, LG, game, clamp, surf, loft, stitch, sizes, liveTex, wiperArms, begin, txt, still, dialFace, needle, icon, rearView, LOOK }))).build() : build(styleOf(spec), spec); made.set(k, g); scene.add(g);
    if (made.size > 3){ const [ok, o] = made.entries().next().value; made.delete(ok); scene.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material){ for (const u of Object.values(m.material.uniforms || {})) if (u.value && u.value.isTexture && !Object.values(tex).includes(u.value) && u.value.image && u.value.image.width > 1 && !T.shared.has(u.value)) u.value.dispose(); if (m.material.map && m.material.map !== WHITE) m.material.map.dispose(); m.material.dispose(); } }); }
    return g;
  }
  // built and handed to the graphics chip before you need it, so changing to the driver's seat does not stutter
  function warm(spec, scene, cam){ const g = get(spec, scene); LG.renderer.compile(g, cam, scene); g.traverse(m => { const u = m.material && m.material.uniforms; if (u && u.map && u.map.value) LG.renderer.initTexture(u.map.value); }); }
  return { get, tick, warm, styleOf, made, hide(){ for (const g of made.values()) g.visible = false; } };
}
