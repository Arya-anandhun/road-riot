// @ts-nocheck — same style as ./index.ts
import { loft, wing, secAt, secSpan, hinged, mirrorX, planUV, crease, canvasTex } from '../../vehicles/aircraft/shapes';

/* ================= the Storm Hawk X-9: an original single-engine stealth fighter =================
   A smooth body with sharp side edges, curved air intakes, real airfoil wings with moving flaps and ailerons, all-moving
   tail planes, rudders, a see-through canopy with an ejection seat and a pilot (while you fly it), a petal nozzle, and
   landing gear with doors that fold away. The shapes are made once and shared by every jet in the world. */
export function fighterKit(X){
  const { GFX_HIGH, game, HDR, chromeMat, tireMat, navRed, navGreen, strobeMat, lampMat, bakeGroup, addAfterburner, canopyMat, V2 } = X;
  const HI = !!GFX_HIGH, SEG = HI ? 40 : 24, V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

  /* ---- the skin: panel lines, rivets, fuel-stained patches and little warning words, drawn once as seen from above ---- */
  const N = HI ? 2048 : 1024, k = N / 16, U = x => (x + 8) * k, W = z => N - (z + 8) * k;
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const lines = [];
  for (const z of [6.7, 5.95, 5.1, 2.35, 1.2, 0.1, -1.0, -2.1, -3.2, -4.3, -5.3, -6.2]) lines.push([-1.72, z, 1.72, z]);
  for (const s of [-1, 1]){ lines.push([s * 0.42, 5.1, s * 0.42, -6.6]);
    lines.push([s * 1.5, 0.9, s * 5.2, -2.35], [s * 1.5, -0.9, s * 5.2, -2.75], [s * 1.5, -2.2, s * 5.2, -3.0]); for (const x of [2.2, 3.0, 3.8, 4.6]) lines.push([s * x, 1.2, s * x, -3.6]);
    lines.push([s * 1.4, -5.4, s * 3, -6.25], [s * 2.1, -5.2, s * 2.1, -7]); }
  const draw = bump => (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#e4e6ea'; g.fillRect(0, 0, w, h);
    if (!bump){
      // every panel a slightly different grey, streaks blown back by the wind, darker round the engine
      for (let i = 0; i < 260; i++){ const x = Math.round((rnd() * 16 - 8) / 0.44) * 0.44, z = Math.round((rnd() * 16 - 8) / 1.1) * 1.1; g.fillStyle = rnd() < 0.5 ? `rgba(40,46,56,${rnd() * 0.09})` : `rgba(255,255,255,${rnd() * 0.12})`; g.fillRect(U(x), W(z), 0.44 * k * (1 + Math.floor(rnd() * 2)), 1.1 * k); }
      for (let i = 0; i < 420; i++){ g.fillStyle = `rgba(40,38,36,${0.02 + rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 20 + rnd() * 150 * w / 2048); }
      const gr = g.createLinearGradient(0, W(-4.6), 0, W(-7.4)); gr.addColorStop(0, 'rgba(50,46,44,0)'); gr.addColorStop(1, 'rgba(50,46,44,.55)'); g.fillStyle = gr; g.fillRect(U(-1), W(-4.6), 2 * k, 2.8 * k);
      g.fillStyle = 'rgba(46,50,58,.55)'; g.fillRect(U(-0.55), W(7.9), 1.1 * k, 1.15 * k);   // the dark radar nose
    }
    g.lineCap = 'round'; g.strokeStyle = bump ? '#303030' : 'rgba(38,42,50,.62)'; g.lineWidth = Math.max(1, w / 1024 * (bump ? 1.6 : 1.1));
    for (const [a, b, c, d] of lines){ g.beginPath(); g.moveTo(U(a), W(b)); g.lineTo(U(c), W(d)); g.stroke(); }
    // rivets along the lines
    g.fillStyle = bump ? '#a8a8a8' : 'rgba(50,54,62,.38)'; const r = w / 2048 * 1.1;
    for (const [a, b, c, d] of lines){ const L = Math.hypot(c - a, d - b), n = Math.floor(L / 0.09), nx = (d - b) / L * 0.035, nz = -(c - a) / L * 0.035; for (let i = 0; i <= n; i++) for (const s of [-1, 1]){ g.beginPath(); g.arc(U(a + (c - a) * i / n + nx * s), W(b + (d - b) * i / n + nz * s), r, 0, 7); g.fill(); } }
    if (!bump){
      g.strokeStyle = 'rgba(40,44,52,.5)'; for (const s of [-1, 1]) for (const [x, z, a, b] of [[2.6, -0.9, 0.5, 0.36], [3.4, -1.7, 0.42, 0.3], [0.3, -3.6, 0.34, 0.7]]) g.strokeRect(U(s * x - a / 2), W(z + b / 2), a * k, b * k);
      g.fillStyle = 'rgba(40,44,52,.75)'; g.textAlign = 'center'; g.font = `700 ${Math.round(0.13 * k)}px "Chakra Petch", sans-serif`; for (const s of [-1, 1]){ g.fillText('NO STEP', U(s * 2.9), W(-2.75)); g.fillText('NO STEP', U(s * 4.3), W(-3.0)); }
    }
  };
  const map = canvasTex(N, N, draw(false)), bump = canvasTex(N / 2, N / 2, draw(true));
  const badge = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#23262c'; g.textAlign = 'center'; g.font = '700 74px Teko, "Arial Narrow", sans-serif'; g.fillText('X-9', w / 2, 66); g.font = '700 30px "Chakra Petch", sans-serif'; g.fillText('STORM HAWK', w / 2, 104); });
  const badgeMat = new THREE.MeshStandardMaterial({ map: badge, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.6 });

  /* ---- shapes ---- */
  const S = (z, w, t, b, y, n) => ({ z, w, t, b, y: y || 0, n: n || 1.72 });
  const body = loft([S(7.95, 0.012, 0.012, 0.012, -0.06, 2), S(7.6, 0.1, 0.085, 0.08, -0.05, 1.95), S(7.0, 0.25, 0.2, 0.18, -0.04, 1.85), S(6.2, 0.42, 0.33, 0.29, -0.02), S(5.3, 0.6, 0.45, 0.4), S(4.4, 0.76, 0.54, 0.5), S(3.4, 0.9, 0.6, 0.58), S(2.4, 1.0, 0.64, 0.64), S(1.2, 1.08, 0.68, 0.69), S(-0.2, 1.12, 0.69, 0.71), S(-1.8, 1.08, 0.67, 0.69), S(-3.4, 0.96, 0.62, 0.62, 0, 1.85), S(-4.8, 0.8, 0.57, 0.56, 0, 1.95), S(-6.0, 0.66, 0.54, 0.54, 0, 2), S(-6.9, 0.58, 0.53, 0.53, 0, 2)], SEG);
  const spine = loft([S(2.75, 0.42, 0.42, 0.2, 0.55, 2), S(2.2, 0.44, 0.44, 0.2, 0.55, 2), S(1.0, 0.42, 0.37, 0.2, 0.55, 2), S(-1.0, 0.36, 0.28, 0.2, 0.52, 2), S(-3.2, 0.26, 0.2, 0.2, 0.45, 2), S(-5.4, 0.1, 0.1, 0.1, 0.44, 2)], 20);
  // intakes: a tube whose front edge folds back inside, so you see a rounded lip and look down a dark tunnel
  const I = (z, x, w, t, b) => ({ z, x, y: -0.04, w, t, b, n: 3.4 });
  const intake = loft([I(1.3, 1.22, 0.27, 0.3, 0.32), I(2.55, 1.3, 0.3, 0.36, 0.38), I(2.68, 1.31, 0.335, 0.4, 0.42), I(2.6, 1.31, 0.37, 0.435, 0.455), I(1.9, 1.29, 0.42, 0.48, 0.5), I(0.6, 1.24, 0.46, 0.5, 0.53), I(-1.2, 1.12, 0.46, 0.47, 0.52), I(-3.0, 0.92, 0.4, 0.4, 0.44), I(-4.6, 0.68, 0.28, 0.3, 0.32)], HI ? 32 : 20, { capA: false });
  const tunnel = loft([I(2.5, 1.3, 0.285, 0.345, 0.365), I(0.6, 1.15, 0.26, 0.3, 0.32)], 20);
  // wings
  const WG = [{ x: 0.9, y: -0.03, z: 2.35, c: 6.5, th: 0.3 }, { x: 1.5, y: -0.03, z: 1.55, c: 5.6, th: 0.27 }, { x: 5.12, y: -0.08, z: -2.0, c: 1.5, th: 0.075 }, { x: 5.32, y: -0.085, z: -2.3, c: 1.1, th: 0.035 }];
  const HG = 0.79, wingMain = wing(WG, 0, HG), pcs = [[0.95, 1.52], [5.0, 5.32]].map(([a, b]) => wing(secSpan(WG, a, b), HG, 1));
  const hp = (secs, x, f) => { const s = secAt(secs, x); return V3(s.x, s.y, s.z - s.c * f); };
  const flapG = wing(secSpan(WG, 1.55, 3.3), HG + 0.004, 1), ailG = wing(secSpan(WG, 3.34, 4.97), HG + 0.004, 1);
  const CN = [{ x: 0.75, y: 0.3, z: 3.5, c: 1.45, th: 0.1 }, { x: 2.42, y: 0.42, z: 2.45, c: 0.5, th: 0.035 }, { x: 2.52, y: 0.425, z: 2.3, c: 0.32, th: 0.015 }];
  const TP = [{ x: 0.55, y: 0.02, z: -4.7, c: 2.5, th: 0.13 }, { x: 2.95, y: 0.0, z: -5.95, c: 0.95, th: 0.045 }, { x: 3.1, y: 0.0, z: -6.12, c: 0.65, th: 0.02 }];
  const FN = [{ x: 0, y: 0, z: -3.5, c: 3.1, th: 0.16 }, { x: 1.72, y: 0, z: -5.05, c: 1.55, th: 0.08 }, { x: 2.15, y: 0, z: -5.45, c: 1.12, th: 0.05 }, { x: 2.22, y: 0, z: -5.6, c: 0.9, th: 0.02 }];
  const canG = wing(CN), tailG = wing(TP), finG = wing(secSpan(FN, 0, 1.76), 0, 0.72), finTip = wing(secSpan(FN, 1.76, 2.22)), finRoot = wing(secSpan(FN, 0, 0.12), 0.72, 1), rudG = wing(secSpan(FN, 0.14, 1.74), 0.725, 1);
  // canopy: one smooth teardrop bubble
  const C = (z, w, t) => ({ z, y: 0.5, w, t, b: 0.03, n: 2 });
  const bubble = loft([C(5.95, 0.03, 0.02), C(5.75, 0.17, 0.12), C(5.35, 0.31, 0.29), C(4.8, 0.42, 0.47), C(4.2, 0.47, 0.6), C(3.6, 0.48, 0.63), C(3.05, 0.47, 0.58), C(2.65, 0.44, 0.47)], 36);
  const hoop = (z, w, t, r) => { const g = new THREE.TorusGeometry(1, r, 8, 30, PI); g.scale(w, t, 1); g.translate(0, 0.5, z); return g; };
  // nozzle: 18 overlapping petals with a zig-zag edge
  const petals = (() => { const n = 18, m = 6, pos = [], idx = [], Q = n * m; const rows = [[-6.85, 0.565], [-7.25, 0.56], [-7.6, 0.51], [-7.95, 0.44], [-7.93, 0.415], [-7.55, 0.47]];
    for (const [z, r] of rows) for (let i = 0; i < Q; i++){ const a = i / Q * PI * 2, p = (i % m) / m, tri = 1 - Math.abs(p * 2 - 1), rr = r + (p > 0.12 && p < 0.88 ? 0.014 : -0.006), zz = z < -7.9 ? z + 0.16 * (1 - tri) : z; pos.push(Math.cos(a) * rr, Math.sin(a) * rr, zz); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < Q; i++){ const a = j * Q + i, b = j * Q + (i + 1) % Q; idx.push(a, b + Q, b, a, a + Q, b + Q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // facing out: the first row's normals must point away from the middle
    const q = g.attributes.normal; if (q.getX(3) * pos[9] + q.getY(3) * pos[10] < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); }
    return planUV(crease(g, 25)); })();
  const tyre = (() => { const p = [[0.15, -0.1], [0.24, -0.115], [0.285, -0.09], [0.3, -0.045], [0.3, 0.045], [0.285, 0.09], [0.24, 0.115], [0.15, 0.1]].map(([r, y]) => V2(r, y)); return new THREE.LatheGeometry(p, 26).rotateZ(PI / 2); })();
  const hub = (() => { const p = [[0.0, -0.075], [0.06, -0.09], [0.07, -0.06], [0.14, -0.05], [0.155, -0.1], [0.155, 0.1], [0.14, 0.05], [0.07, 0.06], [0.06, 0.09], [0, 0.075]].map(([r, y]) => V2(r, y)); return new THREE.LatheGeometry(p, 20).rotateZ(PI / 2); })();
  const cyl = (r0, r1, l, n = 12) => new THREE.CylinderGeometry(r0, r1, l, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);

  /* ---- paints ---- */
  const std = (color, metalness, roughness, o) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness, roughness, envMap: game.envMap }, o));
  const dark = std(0x1d1f24, 0.55, 0.42), black = std(0x0b0c0e, 0.1, 0.85), alu = std(0xb9bec6, 0.85, 0.32), wellW = std(0xe6e8ea, 0.1, 0.6), cloth = std(0x3c4632, 0, 0.95), strap = std(0x20242a, 0, 0.9), helmet = std(0xd9dce0, 0.1, 0.35), visor = std(0x14100a, 0.9, 0.08), yellow = std(0xf2c230, 0, 0.6), misMat = std(0xdfe2e6, 0.15, 0.4), warm = std(0x3a2f2a, 0.8, 0.4);
  const inside = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.9, side: THREE.BackSide });
  const screenM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.75, 0.42) }), hudGlass = new THREE.MeshStandardMaterial({ color: 0x7affc0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });

  function make(color, accent){
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    const skin = std(new THREE.Color(color).lerp(new THREE.Color(0x7b838e), 0.86).getHex(), 0.32, 0.5, { map, bumpMap: bump, bumpScale: 1.2, envMapIntensity: 0.85 }), acc = std(accent, 0.3, 0.38, { envMapIntensity: 0.9 });
    const add = (geo, mat, x, y, z, parent, sh) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = sh !== false; m.receiveShadow = true; (parent || g).add(m); return m; };
    add(body, skin); add(spine, skin);
    // the air-data probe on the nose, blade antennas, a refuelling door, and little sensor windows
    add(cyl(0.008, 0.016, 0.7, 6).rotateX(PI / 2), alu, 0, -0.06, 8.22, g, false);
    add(box(0.025, 0.16, 0.3), dark, 0, 0.9, -0.2, g, false); add(box(0.025, 0.14, 0.26), dark, 0, -0.76, 1.6, g, false);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.09, 12, 8), visor, s * 0.36, 0.2, 6.05, g, false).scale.set(0.5, 0.7, 1.4);
    const flaps = [], ailerons = [], tails = [], rudders = [];
    for (const s of [-1, 1]){
      const F = q => s > 0 ? q : mirrorX(q), P = v => V3(v.x * s, v.y, v.z);
      add(F(intake), skin); add(F(tunnel), inside, 0, 0, 0, g, false); add(box(0.5, 0.6, 0.02), black, s * 1.15, -0.04, 0.62, g, false);
      add(F(wingMain), skin); for (const q of pcs) add(F(q), skin);
      const fl = hinged(F(flapG), skin, P(hp(WG, 1.55, HG)), P(hp(WG, 3.3, HG))), al = hinged(F(ailG), skin, P(hp(WG, 3.34, HG)), P(hp(WG, 4.97, HG))); al.userData.s = s; g.add(fl, al); flaps.push(fl); ailerons.push(al);
      // flap-track fairings under the wing
      for (const x of [2.1, 3.0, 4.2]){ const q = hp(WG, x, HG - 0.06); add(new THREE.SphereGeometry(1, 10, 8), skin, s * x, q.y - 0.1, q.z, g, false).scale.set(0.05, 0.06, 0.42); }
      add(F(canG), skin); add(box(0.05, 0.02, 0.4), acc, s * 2.45, 0.422, 2.15, g, false);
      const tp = new THREE.Group(); tp.position.set(s * 0.62, 0.02, -5.95); tp.add(new THREE.Mesh(F(tailG).clone().translate(-s * 0.62, -0.02, 5.95), skin)); tp.children[0].castShadow = tp.children[0].receiveShadow = true; g.add(tp); tails.push(tp);
      // tail fins lean outward; the tip is the jet's own colour
      const fin = new THREE.Group(), cant = 0.45; fin.position.set(s * 0.93, 0.4, 0); fin.rotation.z = s > 0 ? PI / 2 - cant : -(PI / 2 - cant); g.add(fin);
      add(F(finG), skin, 0, 0, 0, fin); add(F(finTip), acc, 0, 0, 0, fin); add(F(finRoot), skin, 0, 0, 0, fin);
      add(box(0.05, 0.1, 1.7), acc, s * 1.6, 0, -5.55, fin, false).scale.set(1, 0.92, 0.75);
      const bd = add(new THREE.PlaneGeometry(1.0, 0.5), badgeMat, s * 0.95, -0.088, -5.1, fin, false); bd.rotation.set(PI / 2, 0, s > 0 ? PI / 2 : -PI / 2);
      const rp = [hp(FN, 0.14, 0.72), hp(FN, 1.74, 0.72)].map(P), rd = hinged(F(rudG), skin, rp[0], rp[1]); rd.userData.s = s; fin.add(rd); bakeGroup(fin, []); rudders.push(rd);
      // missiles on slim pylons
      for (const x of [2.45, 3.75]){ const y = -0.44, z = -1.35 - (x - 2.45) * 0.75;
        add(box(0.06, 0.24, 1.0), skin, s * x, -0.2, z - 0.1); add(cyl(0.075, 0.075, 2.2, 16).rotateX(PI / 2), misMat, s * x, y, z);
        add(new THREE.SphereGeometry(0.075, 14, 8), visor, s * x, y, z + 1.1, g, false).scale.set(1, 1, 1.7); add(cyl(0.077, 0.077, 0.06, 16).rotateX(PI / 2), yellow, s * x, y, z + 0.55, g, false); add(cyl(0.077, 0.077, 0.05, 16).rotateX(PI / 2), warm, s * x, y, z - 0.45, g, false); add(cyl(0.05, 0.06, 0.08, 12).rotateX(PI / 2), black, s * x, y, z - 1.13, g, false);
        for (const [zz, w, c] of [[z + 0.68, 0.24, 0.16], [z - 0.95, 0.4, 0.3]]) for (const r of [PI / 4, -PI / 4]) add(box(w, 0.012, c), misMat, s * x, y, zz, g, false).rotation.z = r; }
      add(new THREE.SphereGeometry(0.055, 10, 8), s > 0 ? navRed : navGreen, s * 5.31, -0.085, -2.62, g, false).scale.set(0.8, 0.7, 2.2);
      add(new THREE.SphereGeometry(0.075, 12, 8), lampMat, s * 0.13, -0.86, 4.72, g, false);
    }
    /* cockpit: a dark tub, side consoles, a hooded panel with green screens, a head-up glass, the ejection seat, the pilot */
    const tub = add(loft([{ z: 5.3, y: 0.5, w: 0.27, t: 0.02, b: 0.3, n: 3 }, { z: 4.4, y: 0.52, w: 0.4, t: 0.02, b: 0.6, n: 3 }, { z: 2.95, y: 0.52, w: 0.42, t: 0.02, b: 0.6, n: 3 }], 20), black, 0, 0.02, 0, g, false); void tub;
    add(loft([{ z: 5.35, y: 0.52, w: 0.24, t: 0.1, b: 0.05, n: 2.4 }, { z: 4.95, y: 0.52, w: 0.35, t: 0.27, b: 0.05, n: 2.4 }, { z: 4.62, y: 0.52, w: 0.37, t: 0.33, b: 0.05, n: 2.4 }], 20), dark, 0, 0, 0, g, false);
    for (const x of [-0.2, 0, 0.2]) add(new THREE.PlaneGeometry(0.16, 0.13), screenM, x, 0.68, 4.61, g, false).rotation.y = PI;
    const hg = add(new THREE.PlaneGeometry(0.3, 0.24), hudGlass, 0, 0.94, 4.72, g, false); hg.rotation.x = 0.5;
    const seat = new THREE.Group(); g.add(seat); const sadd = (q, m, x, y, z) => add(q, m, x, y, z, seat, false);
    sadd(box(0.4, 0.62, 0.12), dark, 0, 0.72, 3.24).rotation.x = 0.16; sadd(box(0.34, 0.2, 0.14), strap, 0, 0.94, 3.17).rotation.x = 0.16; sadd(box(0.4, 0.12, 0.42), cloth, 0, 0.42, 3.5); for (const x of [-0.19, 0.19]) sadd(box(0.03, 0.75, 0.1), alu, x, 0.72, 3.16).rotation.x = 0.16;
    for (const x of [-0.07, 0.07]) sadd(new THREE.TorusGeometry(0.04, 0.012, 6, 14), yellow, x, 1.03, 3.2);
    const pilot = new THREE.Group(); pilot.visible = false; g.add(pilot); const padd = (q, m, x, y, z) => add(q, m, x, y, z, pilot, false);
    padd(new THREE.SphereGeometry(0.135, 22, 16), helmet, 0, 0.98, 3.44).scale.set(0.95, 1.03, 1.08); const vz = padd(new THREE.SphereGeometry(0.138, 20, 10, -PI * 0.05, PI * 1.1, PI * 0.3, PI * 0.3), visor, 0, 0.98, 3.45); vz.scale.set(0.96, 1.03, 1.1);
    padd(cyl(0.045, 0.06, 0.09, 12).rotateX(PI / 2), strap, 0, 0.9, 3.58); padd(new THREE.CapsuleGeometry(0.15, 0.24, 6, 14), cloth, 0, 0.66, 3.4).scale.set(1.15, 1, 0.8);
    for (const x of [-1, 1]){ const a = padd(new THREE.CapsuleGeometry(0.05, 0.28, 4, 10), cloth, x * 0.2, 0.62, 3.6); a.rotation.x = 1.0; padd(new THREE.SphereGeometry(0.05, 10, 8), strap, x * 0.17, 0.54, 3.8); padd(box(0.03, 0.26, 0.17), strap, x * 0.09, 0.72, 3.45); }
    bakeGroup(seat, []); bakeGroup(pilot, []);
    // canopy: clear smoked-gold glass in a thin frame
    const can = add(bubble, canopyMat, 0, 0, 0, g, false); can.renderOrder = 2;
    add(hoop(4.72, 0.435, 0.49, 0.022), dark, 0, 0, 0, g, false); add(hoop(2.68, 0.44, 0.45, 0.035), skin, 0, 0, 0, g, false);
    /* engine: hot petals, a glowing liner, a flame-holder ring and turbine blades deep inside */
    add(cyl(0.585, 0.565, 0.24, 40).rotateX(-PI / 2), warm, 0, 0, -6.95);
    const petalMat = std(0x46423f, 0.85, 0.36, { emissive: 0x000000 }), linerMat = new THREE.MeshBasicMaterial({ color: 0x181010, side: THREE.BackSide });
    add(petals, petalMat); add(cyl(0.47, 0.43, 0.9, 32).rotateX(PI / 2).toNonIndexed(), linerMat, 0, 0, -7.35, g, false);
    const blades = new THREE.Group(); blades.position.z = -7.0; g.add(blades); for (let i = 0; i < 22; i++){ const a = i / 22 * PI * 2, b = add(box(0.05, 0.3, 0.012), alu, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0, blades, false); b.rotation.set(0.6, 0, a - PI / 2); } add(new THREE.ConeGeometry(0.12, 0.26, 20).rotateX(-PI / 2), alu, 0, 0, -0.1, blades, false); bakeGroup(blades, []);
    add(new THREE.TorusGeometry(0.27, 0.014, 6, 30), warm, 0, 0, -7.18, g, false);
    const burner = add(new THREE.CircleGeometry(0.44, 24).rotateY(PI), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, -7.2, g, false), flame = new THREE.Group(); flame.visible = false; g.add(flame);
    const strobe = add(new THREE.SphereGeometry(0.06, 8, 6), strobeMat, 0.93 + 2.2 * Math.sin(0.45), 0.4 + 2.2 * Math.cos(0.45), -6.4, g, false), beacon = add(new THREE.SphereGeometry(0.075, 10, 6), navRed, 0, -0.71, -0.5, g, false);
    /* landing gear: oil struts, scissor links, brakes, fat tyres; wells and doors */
    const gear = new THREE.Group(), wheels = [], doors = []; g.add(gear);
    for (const [x, z] of [[0, 4.6], [1.3, -1.2], [-1.3, -1.2]]){
      const leg = new THREE.Group(), sx = Math.sign(x); leg.position.set(x, -0.45, z); gear.add(leg); leg.userData.side = sx; const L = (q, m, a, b, c) => add(q, m, a, b, c, leg);
      L(cyl(0.065, 0.075, 0.4, 14), wellW, 0, -0.14, 0); L(cyl(0.04, 0.04, 0.32, 12), chromeMat, 0, -0.4, 0);
      for (const [y, r] of [[-0.3, 0.55], [-0.43, -0.55]]){ const q = L(box(0.05, 0.19, 0.022), wellW, 0, y, 0.105); q.rotation.x = r; }   // scissor link
      const br = L(cyl(0.025, 0.025, 0.62, 8), alu, 0, -0.12, x ? 0.24 : -0.24); br.rotation.x = x ? 0.95 : -0.95;
      const ax = new THREE.Group(); ax.position.set(0, -0.55, 0); leg.add(ax); wheels.push(ax);
      const pairs = x ? [[sx * 0.15, 1]] : [[-0.1, 0.62], [0.1, 0.62]];
      for (const [a, w] of pairs){ const t = add(tyre, tireMat, a, 0, 0, ax), h = add(hub, wellW, a, 0, 0, ax); t.scale.x = h.scale.x = w; for (let i = 0; i < 6; i++) add(cyl(0.012, 0.012, 0.02, 6).rotateZ(PI / 2), dark, a + (sx || Math.sign(a)) * 0.052 * w, Math.cos(i * PI / 3) * 0.1, Math.sin(i * PI / 3) * 0.1, ax, false); }
      bakeGroup(ax, []); L(cyl(0.03, 0.03, x ? 0.22 : 0.26, 10).rotateZ(PI / 2), alu, x ? sx * 0.06 : 0, -0.55, 0); bakeGroup(leg, []);
      // the dark well and its doors
      add(box(x ? 0.42 : 0.34, 0.02, 1.25), black, x ? x * 0.86 : 0, x ? -0.59 : -0.485, z - (x ? 0.1 : 0.3), g, false);
      for (const s of x ? [sx] : [-1, 1]){ const d = new THREE.Group(); d.position.set(x ? x + sx * 0.22 : s * 0.17, x ? -0.5 : -0.48, z - (x ? 0.1 : 0.3)); g.add(d); add(box(0.02, x ? 0.42 : 0.2, 1.2), skin, 0, x ? -0.2 : -0.1, 0, d); add(box(0.012, x ? 0.4 : 0.18, 1.16), wellW, -s * 0.012, x ? -0.2 : -0.1, 0, d, false); d.userData.s = s; doors.push(d); }
    }
    g.userData = { burner, flame, gear, flaps, ailerons, tails, rudders, doors, wheels, blades, strobe, beacon, seat, pilot, canopy: can, gearT: 0, fans: [], wingTip: 5.32, wingTipZ: -2.7, nozzleZ: -7.7 };
    bakeGroup(g, [burner, strobe, beacon, can]);
    addAfterburner(g, petalMat, linerMat);
    return g;
  }
  // moving parts: pl is the jet's flight state; steer and pitch are what the pilot is asking for (-1..1)
  function pose(pl, ud, dt, time, steer, pitch){
    const K = Math.min(1, dt * 7), to = (o, v) => { o.rotation.x += ((o.userData.x0 || 0) + v - o.rotation.x) * K; };
    const slow = pl.y < 60 && pl.v < 70, fl = slow ? 0.5 : 0, brake = pl.y <= 0.05 && pl.v > 8 && pl.thr < 0.05;
    for (const f of ud.flaps) to(f, -fl);
    for (const a of ud.ailerons) to(a, -(slow ? 0.18 : 0) + steer * a.userData.s * 0.32 + (brake ? 0.5 : 0));
    for (const t of ud.tails) to(t, pitch * 0.24);
    for (const r of ud.rudders) to(r, (brake ? 0.5 : 0) - steer * r.userData.s * 0.3);
    const open = 1 - Math.min(1, Math.max(0, (ud.gearT - 0.72) / 0.25)); for (const d of ud.doors) d.rotation.z = d.userData.s * (open * 0.12 - (1 - open) * 1.5);
    if (pl.y <= 0.05) for (const w of ud.wheels) w.rotation.x += pl.v / 0.3 * dt;
    ud.blades.rotation.z += dt * (3 + pl.thr * 26);
  }
  return { make, pose };
}
