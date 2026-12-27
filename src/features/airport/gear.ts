// @ts-nocheck — same style as ./index.ts
import { L as LG, game, clamp, wrapA } from '@core';

/* ================= the airliners' wheels: they fold away by themselves =================
   A nose leg that folds forwards and two main legs with four wheels each that fold inwards, one after the other. Each leg
   has a shiny sliding part (the spring), a scissor link behind it, a brace that folds at its knee, and doors cut out of
   the plane's own skin, so they lie flush when shut.
   All of it is ONE mesh with one draw call: every vertex belongs to one moving part, and the graphics card moves the parts
   (like the bones of a character). The shape is made once and shared by all planes; with the wheels up the mesh is hidden,
   so a flying plane is even cheaper than before. Parked planes get the same legs baked into their body.
   Sizes: metres in the plane's own space (nose +z, tyres on y = 0), before its 0.92 scale. */
export function linerGear(X){
  const { GFX_HIGH, acG, acMesh, mat, mergeColored, skins, camera } = X, HI = !!GFX_HIGH, PI = Math.PI, S = 0.92, GROUND = 0.042;   // the runway lies 4 cm above zero
  const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
  const cyl = (a, b, h, n = HI ? 14 : 9, open) => new THREE.CylinderGeometry(a, b, h, n, 1, !!open), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  // where things are: hinges, leg lengths, wheel sizes, how far the springs reach out in the air
  const MX = 2.8, MY = 2.3, MZ = -0.8, ML = 1.72, MR = 0.58, AX = 0.62, NY = 2.1, NZ = 10.5, NL = 1.68, NR = 0.42, EM = 0.26, EN = 0.2, MFOLD = 1.47, NFOLD = 1.66, TILT = 0.28;
  // the moving parts. main legs: 0 = left (+x), 1 = right
  const B = { fix: 0, nLeg: 1, nSlide: 2, nWheel: 3, nT1: 4, nT2: 5, nB1: 6, nB2: 7, nDL: 8, nDR: 9, nAL: 10, nAR: 11, nBay: 12, mBay: 13, main: [14, 24] }, MP = { leg: 0, slide: 1, bogie: 2, axF: 3, axR: 4, t1: 5, t2: 6, b1: 7, b2: 8, door: 9 }, NB = 34;
  const TQ = 0.47, MB = 0.51, NBR = 0.7;   // link lengths: scissor links, main brace, nose brace
  const smooth = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ===== the skin under the plane, so doors and bays can follow it ===== */
  // skins: [geometry, colour]. Only the triangles over the wheel bays are kept
  const tris = [];
  for (const [g0, hex] of skins){ const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 9){ const x0 = Math.min(p[i], p[i + 3], p[i + 6]), x1 = Math.max(p[i], p[i + 3], p[i + 6]), z0 = Math.min(p[i + 2], p[i + 5], p[i + 8]), z1 = Math.max(p[i + 2], p[i + 5], p[i + 8]);
      if (x1 < 0 || x0 > 3.4 || Math.min(p[i + 1], p[i + 4], p[i + 7]) > 2.6 || !((z1 > -2.5 && z0 < 1) || (z1 > 10 && z0 < 13.2))) continue; tris.push([...p.slice(i, i + 9), hex]); } }
  let hitC = 0;
  function under(x, z){   // the lowest skin at (x, z), and its colour in hitC
    x = Math.abs(x) + 1e-4; let y = 9;
    for (const t of tris){ const ax = t[0], az = t[2], bx = t[3] - ax, bz = t[5] - az, cx = t[6] - ax, cz = t[8] - az, d = bx * cz - cx * bz; if (Math.abs(d) < 1e-9) continue;
      const px = x - ax, pz = z - az, u = (px * cz - cx * pz) / d, v = (bx * pz - px * bz) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue;
      const h = t[1] + u * (t[4] - t[1]) + v * (t[7] - t[1]); if (h < y){ y = h; hitC = t[9]; } }
    return y;
  }
  const _c = new THREE.Color();
  // a piece of skin between x0..x1 and z0..z1 (side s): out = how far below the skin, th = thickness (0: only the outside), paint: one colour instead of the skin's
  function sheet(s, x0, x1, z0, z1, out, th, paint, inner){
    const nx = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 0.13)), nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 0.3)), W = nx + 1, P = [], C = [], list = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++){ const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = under(x, z); P.push([x * s, y, z]); C.push(paint === undefined ? hitC : paint); }
    const face = (dy, down, col) => { const pos = [], c = [], idx = []; P.forEach((p, k) => { pos.push(p[0], p[1] + dy, p[2]); _c.setHex(col === undefined ? C[k] : col); c.push(_c.r, _c.g, _c.b); });
      const flip = (s > 0) === ((x1 > x0) === (z1 > z0)) ? down : !down; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++){ const a = j * W + i; flip ? idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W) : idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); list.push(g.toNonIndexed()); };
    face(-out, true, paint); if (!th) return list; face(th - out, false, inner);
    const pos = [], q = (a, b) => { const A = P[a], D = P[b], o = -out, t = th - out; for (const [p, y] of [[A, o], [D, o], [A, t], [D, o], [D, t], [A, t], [A, o], [A, t], [D, o], [D, o], [A, t], [D, t]]) pos.push(p[0], p[1] + y, p[2]); };   // the edges, seen from both sides
    for (let i = 0; i < nx; i++){ q(i, i + 1); q(nz * W + i, nz * W + i + 1); } for (let j = 0; j < nz; j++){ q(j * W, j * W + W); q(j * W + nx, j * W + W + nx); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); list.push(X.paintGeo(g, 0x26282d)); return list;
  }

  /* ===== the shapes: parts[k] = everything that moves with part k, in that part's own space ===== */
  const parts = Array.from({ length: NB }, () => []), st = 0xe4e7ea, ch = 0xf6f8fa, dk = 0x3a3d44, IN = 0xdfe3d2, DARK = 0x15171b, OUT = 0.024, TH = 0.036, GAP = 0.012;
  const lathe = (p, n) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n);
  // a wheel, axle along x: a tyre with round shoulders and grooves, a bright hub with holes, so you can see it turn
  const tyreG = (r, w) => lathe([[r * 0.55, -w * 0.4], [r * 0.86, -w * 0.5], [r * 0.97, -w * 0.38], [r, -w * 0.2], [r, w * 0.2], [r * 0.97, w * 0.38], [r * 0.86, w * 0.5], [r * 0.55, w * 0.4]], HI ? 22 : 14), hubG = (r, w) => lathe([[0.001, -w * 0.34], [r * 0.2, -w * 0.4], [r * 0.24, -w * 0.25], [r * 0.52, -w * 0.3], [r * 0.57, -w * 0.4], [r * 0.57, w * 0.4], [r * 0.52, w * 0.3], [r * 0.24, w * 0.25], [r * 0.2, w * 0.4], [0.001, w * 0.34]], HI ? 14 : 10);
  function wheel(r, w, x){
    const L = [acG(tyreG(r, w), 0x1d1e22, x, 0, 0, 0, 0, PI / 2), acG(hubG(r, w), 0xcdd1d7, x, 0, 0, 0, 0, PI / 2)]; for (const o of [-0.09, 0.09]) L.push(acG(cyl(r * 1.002, r * 1.002, w * 0.035, HI ? 22 : 14, true), 0x0c0d0f, x + o * w * 2, 0, 0, 0, 0, PI / 2));
    for (let k = 0; k < 5; k++){ const a = k / 5 * PI * 2; const s = Math.sign(x); L.push(acG(new THREE.CircleGeometry(r * 0.1, 7), 0x1a1b1f, x + s * w * 0.315, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, 0, s * PI / 2, 0)); }
    L.push(acG(box(w * 0.05, r * 0.16, r * 0.05), 0xd8a01c, x + Math.sign(x) * w * 0.44, r * 0.72, 0)); return L;   // a yellow mark on the tyre
  }
  const link = (l, w, up) => [acG(box(w, l, 0.05), dk, 0, (up ? 1 : -1) * l / 2, 0), acG(cyl(0.045, 0.045, w * 1.5, 8), ch, 0, 0, 0, 0, 0, PI / 2), acG(cyl(0.045, 0.045, w * 1.35, 8), ch, 0, (up ? 1 : -1) * l, 0, 0, 0, PI / 2)];
  // the nose leg
  parts[B.nLeg].push(acG(cyl(0.125, 0.125, 1.0), st, 0, -0.45, 0), acG(cyl(0.155, 0.155, 0.09), dk, 0, -0.93, 0), acG(cyl(0.15, 0.15, 0.07), st, 0, -0.66, 0), acG(cyl(0.07, 0.07, 0.7), st, 0, 0, 0, 0, 0, PI / 2), acG(cyl(0.04, 0.04, 0.42, 8), dk, 0, -0.85, 0, 0, 0, PI / 2),
    acG(cyl(0.05, 0.05, 0.4, 10), 0xc8a24a, 0, -0.74, 0.17, 0, 0, PI / 2), ...[-1, 1].flatMap(s => [acG(cyl(0.1, 0.07, 0.12), dk, s * 0.15, -0.5, 0.16, PI / 2), acG(new THREE.CircleGeometry(0.088, 14), 0xfff6dc, s * 0.15, -0.5, 0.225)]), acG(box(0.05, 0.05, 0.8), 0x16171a, 0.1, -0.5, -0.1, PI / 2));   // two taxi lights
  parts[B.nSlide].push(acG(cyl(0.082, 0.082, 1.2), ch, 0, -1.02, 0), acG(cyl(0.11, 0.09, 0.16), st, 0, -1.56, 0), acG(cyl(0.055, 0.055, 0.6), st, 0, -NL, 0, 0, 0, PI / 2), acG(box(0.1, 0.1, 0.14), dk, 0, -1.5, -0.1));
  for (const s of [-1, 1]) parts[B.nWheel].push(...wheel(NR, 0.24, s * 0.25));
  parts[B.nT1].push(...link(TQ, 0.13)); parts[B.nT2].push(...link(TQ, 0.13, 1));
  for (const k of [B.nB1, B.nB2]) for (const s of [-1, 1]) parts[k].push(acG(cyl(0.04, 0.04, NBR, 9), st, s * 0.17, -NBR / 2, 0), acG(cyl(0.055, 0.055, 0.08, 9), dk, s * 0.17, k === B.nB1 ? -NBR : 0, 0, 0, 0, PI / 2)); parts[B.nB1].push(acG(cyl(0.03, 0.03, 0.4, 8), dk, 0, -NBR, 0, 0, 0, PI / 2));
  // the main legs
  for (const i of [0, 1]){ const s = i ? -1 : 1, b = B.main[i], P = k => parts[b + MP[k]];
    P('leg').push(acG(cyl(0.165, 0.165, 1.1), st, 0, -0.5, 0), acG(cyl(0.2, 0.2, 0.12), dk, 0, -1.03, 0), acG(cyl(0.185, 0.185, 0.07), st, 0, -0.75, 0), acG(cyl(0.12, 0.12, 0.95), st, 0, 0, 0, PI / 2), acG(box(0.1, 0.12, 0.16), dk, -s * 0.13, -0.9, 0), acG(cyl(0.03, 0.03, 1.0, 7), 0x16171a, s * 0.12, -0.55, 0.16), acG(cyl(0.024, 0.024, 1.0, 7), 0xb03a2a, s * 0.03, -0.55, 0.19));
    P('slide').push(acG(cyl(0.112, 0.112, 1.25), ch, 0, -1.02, 0), acG(cyl(0.14, 0.15, 0.2), st, 0, -1.6, 0), acG(box(0.12, 0.14, 0.18), dk, 0, -1.52, -0.13));
    P('bogie').push(acG(box(0.19, 0.18, 1.3), st, 0, 0.01, 0), acG(cyl(0.12, 0.12, 0.24), dk, 0, 0, 0, 0, 0, PI / 2), acG(cyl(0.03, 0.03, 1.1, 7), dk, 0.0, -0.13, 0, PI / 2)); for (const z of [-AX, AX]){ P('bogie').push(acG(cyl(0.075, 0.075, 0.78), st, 0, 0, z, 0, 0, PI / 2)); for (const x of [-0.13, 0.13]) P('bogie').push(acG(cyl(0.27, 0.27, 0.1), 0x4a4640, x, 0, z, 0, 0, PI / 2)); }
    for (const k of ['axF', 'axR']) for (const x of [-0.31, 0.31]) P(k).push(...wheel(MR, 0.34, x));
    P('t1').push(...link(TQ, 0.17)); P('t2').push(...link(TQ, 0.17, 1));
    P('b1').push(acG(cyl(0.065, 0.065, MB, 10), st, 0, -MB / 2, 0), acG(cyl(0.085, 0.085, 0.2, 10), dk, 0, -MB, 0, PI / 2)); P('b2').push(acG(cyl(0.055, 0.055, MB, 10), ch, 0, -MB / 2, 0), acG(cyl(0.07, 0.07, 0.24, 10), dk, 0, 0, 0, PI / 2));
  }
  /* the doors: cut from the skin. Nose: two long ones that shut again behind the leg, two short ones that stay open with it.
     Main: one big one a side, hinged at the keel, and one on the leg itself */
  const NW = 0.46, N0 = 10.12, N1 = 10.92, N2 = 12.86, KX = 0.05, WX = 1.84, LX = 1.42, LX1 = 3.06, Z0 = -2.12, Z1 = 0.5, LZ0 = -1.32, LZ1 = -0.28;   // edges of the bays
  const hinge = (x, z0, z1) => ({ o: V(x, under(x, z0) - OUT, z0), ax: V(0, under(x, z1) - under(x, z0), z1 - z0).normalize() });
  const HNF = [1, -1].map(s => hinge(s * NW, N1, N2)), HNA = [1, -1].map(s => hinge(s * NW, N0, N1)), HM = [1, -1].map(s => hinge(s * KX, Z0, Z1));
  const addDoor = (k, h, L) => { for (const g of L) parts[k].push(g.translate(-h.o.x, -h.o.y, -h.o.z)); };
  [1, -1].forEach((s, i) => {
    addDoor(i ? B.nDR : B.nDL, HNF[i], [...sheet(s, NW - GAP, 0.001, N1 + GAP, N2 - GAP, OUT, TH, undefined, IN)]); addDoor(i ? B.nAR : B.nAL, HNA[i], [...sheet(s, NW - GAP, 0.001, N0 + GAP, N1 - GAP, OUT, TH, undefined, IN)]);
    const D = B.main[i] + MP.door; addDoor(D, HM[i], [...sheet(s, KX, LX - GAP, Z0 + GAP, Z1 - GAP, OUT, TH, undefined, IN), ...sheet(s, LX - GAP, WX - GAP, Z0 + GAP, LZ0 - GAP, OUT, TH, undefined, IN), ...sheet(s, LX - GAP, WX - GAP, LZ1 + GAP, Z1 - GAP, OUT, TH, undefined, IN)]);
    // stiffening ribs on the inside of the big door (they sit inside the plane when it is shut)
    for (const z of [-1.8, -1.45, -0.1, 0.22]) addDoor(D, HM[i], sheet(s, 0.2, 1.3, z - 0.03, z + 0.03, -0.05, 0.03, 0xb9bda9, 0xb9bda9));
    // the door on the leg: made where it lies when the leg is up, then carried back down with the leg
    const inv = M4().makeTranslation(s * MX, MY, MZ).multiply(M4().makeRotationZ(-s * MFOLD)).invert(), K = B.main[i] + MP.leg; for (const g of sheet(s, LX, LX1, LZ0, LZ1, OUT, TH, undefined, IN)) parts[K].push(g.applyMatrix4(inv));
    for (const [y, w] of [[-0.72, 0.36], [-0.98, 0.46]]) parts[K].push(acG(cyl(0.03, 0.03, w, 7), dk, s * (0.12 + w / 2), y, -0.12, 0, 0, PI / 2));   // the rods that hold it
    // the dark bays: always there round the leg, and under the big doors only while they are open
    parts[B.fix].push(...sheet(s, LX, LX1 - 0.02, LZ0 + 0.02, LZ1 - 0.02, 0.01, 0, DARK), ...sheet(s, NW - 0.02, 0, N0 + 0.02, N1, 0.01, 0, DARK));
    parts[B.nBay].push(...sheet(s, NW - 0.02, 0, N1, N2 - 0.02, 0.01, 0, DARK)); parts[B.mBay].push(...sheet(s, KX, LX, Z0 + 0.02, Z1 - 0.02, 0.01, 0, DARK), ...sheet(s, LX, WX - 0.02, Z0 + 0.02, LZ0, 0.01, 0, DARK), ...sheet(s, LX, WX - 0.02, LZ1, Z1 - 0.02, 0.01, 0, DARK));
    for (const z of [-1.7, -1.25, -0.35, 0.1]) parts[B.mBay].push(...sheet(s, KX + 0.05, LX - 0.05, z - 0.03, z + 0.03, 0.014, 0, 0x4d5348)); for (const z of [11.3, 11.8, 12.3]) parts[B.nBay].push(...sheet(s, NW - 0.05, 0, z - 0.025, z + 0.025, 0.014, 0, 0x4d5348));   // frames inside
  });
  // fine dark lines round every door, on all planes (so shut doors still show)
  const LINES = [1, -1].flatMap(s => { const q = 0.011, C = 0x5f656f, h = (x0, x1, z) => sheet(s, x0, x1, z - q, z + q, 0.013, 0, C), v = (x, z0, z1) => sheet(s, x - q, x + q, z0, z1, 0.013, 0, C); return [...h(0, NW, N0), ...h(0, NW, N1), ...h(0, NW, N2), ...v(NW, N0, N2), ...h(KX, WX, Z0), ...h(KX, WX, Z1), ...v(KX, Z0, Z1), ...v(LX, LZ0, LZ1), ...v(WX, Z0, LZ0), ...v(WX, LZ1, Z1), ...h(LX, LX1, LZ0), ...h(LX, LX1, LZ1), ...v(LX1, LZ0, LZ1)]; });

  /* ===== where every part is. G: the state of one plane ===== */
  const _m = M4(), _a = M4(), _l = M4(), _s = M4(), _r = M4(), mul = (o, a, b) => o.multiplyMatrices(a, b);
  const doorAt = (A, k, h, ang) => { _m.makeRotationAxis(h.ax, ang).setPosition(h.o); _m.toArray(A, k * 16); };
  // two equal links from C to Q (both in one plane: u, y), knee on the side n. out: the angles for shapes that hang down (-y)
  let k1 = 0, k2 = 0, ku = 0, ky = 0;
  function knee(cu, cy, qu, qy, l, n){ const du = qu - cu, dy = qy - cy, d = Math.min(Math.hypot(du, dy) || 1e-3, l * 1.999), h = Math.sqrt(l * l - d * d / 4), L = Math.hypot(du, dy) || 1e-3; ku = cu + du / 2 - n * dy / L * h; ky = cy + dy / 2 + n * du / L * h; k1 = Math.atan2(ku - cu, cy - ky); k2 = Math.atan2(ku - qu, qy - ky); }
  function pose(G, A){
    const t = G.t; _m.identity().toArray(A, 0);
    // nose: doors, leg, spring, wheels, links
    // each leg stops just short, so you see the wheels lying in their bay, and goes in the last bit behind the closing doors
    const nf = smooth(t, 0.12, 0.54) * 0.86 + smooth(t, 0.57, 0.68) * 0.14, nd = smooth(t, 0, 0.1) * (1 - smooth(t, 0.58, 0.72)), na = 1 - smooth(t, 0.56, 0.7), md = smooth(t, 0.03, 0.19) * (1 - smooth(t, 0.86, 1));
    doorAt(A, B.nDL, HNF[0], nd * 1.62); doorAt(A, B.nDR, HNF[1], -nd * 1.62); doorAt(A, B.nAL, HNA[0], na * 1.62); doorAt(A, B.nAR, HNA[1], -na * 1.62);
    _m.makeTranslation(0, nd > 0.001 ? 0 : 0.3, 0).toArray(A, B.nBay * 16); _m.makeTranslation(0, md > 0.001 ? 0 : 0.3, 0).toArray(A, B.mBay * 16);
    const th = nf * NFOLD, ne = G.en * (1 - nf); _l.makeRotationX(-th).setPosition(0, NY, NZ); _l.toArray(A, B.nLeg * 16);
    mul(_s, _l, _r.makeRotationY(G.steer * (1 - nf))); mul(_a, _s, _m.makeTranslation(0, -ne, 0)).toArray(A, B.nSlide * 16);
    mul(_a, _a, _r.makeRotationX(G.nSpin).setPosition(0, -NL, 0)).toArray(A, B.nWheel * 16); torque(A, B.nT1, B.nT2, 0.93, 1.5 + ne, 0.1);
    knee(NZ + 1.05, NY + 0.05, NZ + Math.sin(th) * 0.85, NY - Math.cos(th) * 0.85, NBR, -1); _m.makeRotationX(-k1).setPosition(0, NY + 0.05, NZ + 1.05); _m.toArray(A, B.nB1 * 16); _m.makeRotationX(-k2).setPosition(0, NY - Math.cos(th) * 0.85, NZ + Math.sin(th) * 0.85); _m.toArray(A, B.nB2 * 16);
    for (let i = 0; i < 2; i++){
      const s = i ? -1 : 1, b = B.main[i], f = (i ? smooth(t, 0.17, 0.72) : smooth(t, 0.25, 0.84)) * 0.78 + smooth(t, 0.875, 0.965) * 0.22, a = f * MFOLD, e = G.em * (1 - smooth(f, 0, 0.5)) + 0.2 * smooth(f, 0.6, 1), o = s * MX;   // the leg slides out again at the end, so the wheels lie well inside the body
      doorAt(A, b + MP.door, HM[i], -s * md * 1.52);
      _l.makeRotationZ(-s * a).setPosition(o, MY, MZ); _l.toArray(A, (b + MP.leg) * 16); mul(_a, _l, _m.makeTranslation(0, -e, 0)).toArray(A, (b + MP.slide) * 16);
      mul(_s, _a, _r.makeRotationX(G.tilt * (1 - smooth(f, 0.02, 0.35))).setPosition(0, -ML, 0)).toArray(A, (b + MP.bogie) * 16);
      mul(_a, _s, _r.makeRotationX(G.mSpin).setPosition(0, 0, AX)).toArray(A, (b + MP.axF) * 16); mul(_a, _s, _r.makeRotationX(G.mSpin + 0.5).setPosition(0, 0, -AX)).toArray(A, (b + MP.axR) * 16);
      _s.copy(_l); torque(A, b + MP.t1, b + MP.t2, 1.0, 1.52 + e, 0.14);
      const qx = o - s * Math.sin(a) * 0.9, qy = MY - Math.cos(a) * 0.9; knee(s * 1.9, 1.85, qx, qy, MB, s); _m.makeRotationZ(k1).setPosition(s * 1.9, 1.85, MZ); _m.toArray(A, (b + MP.b1) * 16); _m.makeRotationZ(k2).setPosition(qx, qy, MZ); _m.toArray(A, (b + MP.b2) * 16);
    }
  }
  // the scissor link behind a leg (its matrix is in _s): from y0 on the outer tube to y1 on the shiny one, z behind the leg
  function torque(A, a, b, y0, y1, z){ const d = Math.max(0.1, y1 - y0) / 2, k = Math.sqrt(Math.max(0.0004, TQ * TQ - d * d)), w = Math.atan2(k, d); mul(_a, _s, _r.makeRotationX(w).setPosition(0, -y0, -z)).toArray(A, a * 16); mul(_a, _s, _r.makeRotationX(-w).setPosition(0, -y1, -z)).toArray(A, b * 16); }

  /* ===== one shared shape: all parts in a row, each vertex knows its part ===== */
  let GEO = null; const REST = { t: 0, em: 0, en: 0, tilt: 0, steer: 0, nSpin: 0.3, mSpin: 0.2 };
  function shape(){
    if (GEO) return GEO; const all = [], si = []; parts.forEach((L, k) => { for (const g of L){ const n = g.index ? g.index.count : g.attributes.position.count; all.push(g.index ? g.toNonIndexed() : g); for (let i = 0; i < n; i++) si.push(k, 0, 0, 0); } });
    GEO = mergeColored(all); const n = si.length / 4, sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1;
    GEO.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Uint8Array(si), 4)); GEO.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); GEO.boundingSphere = new THREE.Sphere(V(0, 1.4, 5.4), 8.6); GEO.boundingBox = new THREE.Box3(V(-3.6, -1.2, -2.4), V(3.6, 3, 13)); return GEO;
  }
  // the legs standing on the ground, for parked planes: baked into the body (shut doors are left out: the skin is there)
  let BAKED = null;
  function baked(){
    if (BAKED) return BAKED; const A = new Float32Array(NB * 16), skip = new Set([B.nDL, B.nDR, B.nBay, B.mBay, B.main[0] + MP.door, B.main[1] + MP.door]); pose(REST, A);
    BAKED = parts.flatMap((L, k) => skip.has(k) ? [] : L.map(g => g.clone().applyMatrix4(_m.fromArray(A, k * 16)))); return BAKED;
  }
  const gm = X.bounce(mat.clone()), dummy = new THREE.Bone();
  function make(){
    const sk = new THREE.Skeleton(Array(NB).fill(dummy)); sk.computeBoneTexture(); sk.update = () => {};   // the parts are placed by pose(), only when something moved
    const m = new THREE.SkinnedMesh(shape(), gm); m.bindMode = 'detached'; m.bind(sk, M4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = GEO.boundingSphere.clone(); m.boundingBox = GEO.boundingBox.clone();
    m.userData.G = { mesh: m, sk, t: 0, em: 0, en: 0, tilt: 0, steer: 0, nSpin: 0, mSpin: 0, w: 0, b: 0, bv: 0, q: 0, qv: 0, v: 0, acc: 0, x: 1e9, y: 0, z: 0, h: 0, air: false, noseUp: false, slip: 0, owed: 0, whirrT: 0, want: 0, cabin: false, thump: 0, dirty: true, moving: false };
    return m;
  }

  /* ===== every frame: up = the wheels should be up. Call it after the plane has been placed; it sets the plane down on its springs ===== */
  const UPT = 7.4, DOWNT = 7.8;   // seconds
  function step(plane, up, dt){
    const G = plane.userData.gear, p = plane.position, y = p.y, h = plane.rotation.y, sh = Math.sin(h), chh = Math.cos(h), dx = p.x - G.x, dz = p.z - G.z; let ds = dx * sh + dz * chh;
    if (dx * dx + dz * dz > 6400){ ds = 0; Object.assign(G, { t: up ? 1 : 0, b: 0, bv: 0, q: 0, qv: 0, v: 0, acc: 0, w: 0, steer: 0, slip: 0, air: y > 1.5, noseUp: y > 1.5, h, y, dirty: true }); }   // put somewhere else: no animation
    const dh = wrapA(h - G.h), sink = dt > 0 ? (G.y - y) / dt : 0, v = dt > 0 ? ds / dt : G.v; G.x = p.x; G.y = y; G.z = p.z; G.h = h; if (dt > 0) G.acc += (clamp((v - G.v) / dt, -9, 9) - G.acc) * Math.min(1, dt * 3); G.v = v;
    const cx = p.x - camera.position.x, cy = y - camera.position.y, cz = p.z - camera.position.z, far = Math.sqrt(cx * cx + cy * cy + cz * cz), t0 = G.t, near = far < 900;
    // folding: 0 = down, 1 = up
    G.t = clamp(t0 + (up ? dt / UPT : -dt / DOWNT), 0, 1); G.moving = G.t !== t0; if (G.moving) locks(G, t0, far, dt);
    // on the springs. the plane squats when the main wheels touch, then again when the nose comes down, and dips when it brakes
    const pitch = -plane.rotation.x, on = y < EM * S && G.t < 0.05;
    if (y > 1.5) G.air = G.noseUp = true; else if (on && G.air){ G.air = false; G.bv = -clamp(sink * 0.55, 0.55, 1.5); G.slip = 1; if (near) touch(G, far, 1); }
    const h1 = Math.min(dt, 0.05), q0 = on ? clamp(G.acc * 0.0011, -0.008, 0.005) : 0;
    G.bv += (-52 * G.b - 5.2 * G.bv) * h1; G.b = clamp(G.b + G.bv * h1, -0.2, 0.12); G.qv += (-46 * (G.q - q0) - 5.6 * G.qv) * h1; G.q = clamp(G.q + G.qv * h1, -0.02, 0.02); if (!on && y > 0.3){ G.b *= 1 - h1 * 4; }
    const pv = pitch + G.q, sp = Math.sin(pv), gap = (y + G.b) / S, u = gap - EM, tau = Math.asin(clamp(u / AX, 0, Math.sin(TILT))), gn = gap + (NZ - MZ) * sp;
    if (on && G.noseUp && gn < EN){ G.noseUp = false; G.qv -= 0.085; if (near) touch(G, far, 0); }
    plane.position.y = GROUND + y + G.b - MZ * S * sp; plane.rotation.x = -pv;   // turn round the main wheels, so they stay on the runway while the nose moves
    // the tyres: roll with the ground, spin up when they touch, run down in the air and stop before they fold
    if (on){ if (G.slip > 0){ G.w += (v / (MR * S) - G.w) * Math.min(1, dt * 6); G.slip = Math.max(0, G.slip - dt * 2.6); G.mSpin += G.w * dt; } else { G.w = v / (MR * S); G.mSpin += ds / (MR * S); } } else { G.w *= Math.max(0, 1 - dt * (G.t > 0.02 || up ? 3.5 : 0.12)); G.mSpin += G.w * dt; }
    if (gn < EN && on) G.nSpin += ds / (NR * S); else G.nSpin += G.w * 1.38 * dt; G.mSpin %= PI * 2; G.nSpin %= PI * 2;
    const want = on ? (Math.abs(ds) > 0.002 ? clamp(Math.atan(10.4 * dh / ds), -1, 1) : Math.abs(dh) > 1e-4 ? Math.sign(dh) : G.steer) : 0; G.steer += (want - G.steer) * Math.min(1, dt * 3);
    if (near && on) ground(G, plane, v, dt, sh, chh);
    // only place the parts when they can be seen and something moved
    const m = G.mesh; m.visible = G.t < 1 && far < 2200; const still = !G.moving && Math.abs(ds) < 1e-4 && Math.abs(G.bv) < 1e-3 && Math.abs(G.w) < 0.02 && Math.abs(dh) < 1e-5 && !G.dirty;
    if (!m.visible || still) { if (!m.visible) G.dirty = true; return; }
    G.em = Math.max(-0.24, Math.min(EM, gap)); G.en = Math.max(-0.24, Math.min(EN, gn)); G.tilt = pv - tau; G.dirty = false; pose(G, G.sk.boneMatrices); G.sk.boneTexture.needsUpdate = true;
  }

  /* ===== smoke, spray and sounds ===== */
  const R = () => Math.random() - 0.5;
  function puff(P, sh, c, ax, az, v, wet, k){
    const PX = LG.PX; if (!PX) return; const lit = 1 - (game.darkness || 0) * 0.78, x = P.x + c * ax + sh * az + R() * 0.5, z = P.z - sh * ax + c * az + R() * 0.5, o = R() * 3 + Math.sign(ax) * 0.8, f = v * (wet ? 0.35 : 0.12) + R() * 2, vx = sh * f + c * o, vz = c * f - sh * o;
    if (wet) PX.emit(x, 0.3, z, vx, 1.6 + Math.random() * 3 * k, vz, 0.6 + Math.random() * 0.5, 0.35, 2.4 + k, 0.86 * lit, 0.91 * lit, 0.96 * lit, 0.3, -5, 1.2);
    else PX.emit(x, 0.35, z, vx, 0.7 + Math.random() * 1.3, vz, 1.3 + Math.random() * 1.1, 0.6, 4.2 + k * 1.5, 0.84 * lit, 0.84 * lit, 0.87 * lit, 0.62, 0.5, 1.4);
  }
  // rolling: tyre smoke while the wheels spin up on a dry runway, a fan of spray all the time on a wet one
  function ground(G, plane, v, dt, sh, c){
    const wet = Math.max(game.roadWet || 0, game.rainI || 0) > 0.25, k = wet ? (v > 14 ? v / 80 : 0) + G.slip : G.slip * (v > 20 ? 1 : 0); if (k < 0.05){ G.owed = 0; return; }
    G.owed = Math.min(10, G.owed + dt * k * (HI ? 80 : 36)); for (; G.owed >= 1; G.owed--){ const s = Math.random() < 0.5 ? -1 : 1; puff(plane.position, sh, c, s * MX * S, (MZ + (Math.random() < 0.5 ? AX : -AX)) * S - 0.3, v, wet, k); }
    if (wet && !G.noseUp && Math.random() < dt * 14) puff(plane.position, sh, c, R() * 0.8, NZ * S, v, wet, k * 0.5);
  }
  const ready = () => game.actx && !game.muted && game.state === 'play', bus = vol => { const g = game.actx.createGain(); g.gain.value = vol; LG.toBus(g, 0.08); setTimeout(() => g.disconnect(), 2500); return g; };
  // how loud it is for you: in the cabin right under your feet, outside only near the plane
  const loud = (G, far, reach) => G.cabin ? 1 : Math.pow(clamp(1 - far / reach, 0, 1), 1.7) * 0.6;
  function touch(G, far, main){
    if (main) G.thump = 1; const k = loud(G, far, 800); if (!ready() || k < 0.02) return; const t = game.actx.currentTime + 0.01, out = bus(k), wet = (game.roadWet || 0) > 0.25;
    if (main){ for (const d of [0, 0.06]){ const f = LG.sfxNoise('bandpass', wet ? 900 : G.cabin ? 1100 : 1900, wet ? 0.8 : 3, t + d, 0.28, G.cabin ? 0.14 : 0.3, out, 0.004); f.frequency.setTargetAtTime(700, t + d, 0.1); } LG.sfxOsc('sine', 68, t, 0.35, 0.34, out, 0.004, 34); }
    else { LG.sfxOsc('sine', 82, t, 0.22, 0.2, out, 0.004, 44); LG.sfxNoise('lowpass', 600, 0.8, t, 0.12, 0.12, out); }
  }
  // the whirr while things move, and a clunk each time a leg locks or a door shuts
  const CLUNK = [[0.12, 0.5, -1], [0.54, 0.7, 1], [0.17, 0.9, -1], [0.72, 0.9, 1], [0.25, 1, -1], [0.84, 1, 1], [0.995, 0.55, 1], [0.03, 0.55, -1]];   // [when, how hard, only on the way up (1) or down (-1)]
  function locks(G, t0, far, dt){
    const a = Math.min(t0, G.t), b = Math.max(t0, G.t), dir = G.t > t0 ? 1 : -1; let hit = 0; for (const [w, k, d] of CLUNK) if (d === dir && w > a && w <= b) hit = Math.max(hit, k);
    if (hit) G.thump = Math.max(G.thump, hit * 0.6); const k = loud(G, far, 420); G.whirrT -= dt; if (k < 0.02 || !ready()) return; const t = game.actx.currentTime + 0.01;
    if (G.whirrT <= 0){ G.whirrT = 0.42; const out = bus(k * 0.55), c = G.cabin; LG.sfxOsc(c ? 'triangle' : 'sawtooth', c ? 172 : 205, t, 0.52, c ? 0.09 : 0.035, out, 0.07, c ? 178 : 214); LG.sfxOsc('triangle', c ? 347 : 412, t, 0.52, 0.02, out, 0.07); LG.sfxNoise(c ? 'lowpass' : 'bandpass', c ? 210 : 520, 1, t, 0.55, c ? 0.16 : 0.05, out, 0.08); }   // the pump, and the doors rumbling in the wind
    if (hit){ const out = bus(k * hit * 0.9); LG.sfxOsc('sine', 78, t, 0.24, 0.34, out, 0.003, 40); LG.sfxNoise('lowpass', G.cabin ? 420 : 900, 0.8, t, 0.1, 0.2, out); }
  }
  // how much sticks out into the wind, 0..1 (the cabin gets louder)
  const drag = G => G.t >= 1 ? 0 : 0.55 + 0.45 * smooth(G.t, 0, 0.15) * (1 - smooth(G.t, 0.85, 1)) - 0.45 * smooth(G.t, 0.8, 1);
  return { make, step, baked, drag, under, lines: LINES, B, MP };
}
