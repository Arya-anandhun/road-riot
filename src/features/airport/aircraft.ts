// @ts-nocheck — same style as ./index.ts
import { loft, wing, flatWing, dense, patch, mirrorX, crease, planUV, canvasTex } from '../../vehicles/aircraft/shapes';

/* ================= the shapes of the airliners and the helicopter =================
   Everything is made once and shared. Sizes are in metres, nose towards +z, wheels (or skids) on y = 0. */
export function aircraftKit(X){
  const { GFX_HIGH, game, acG, acMesh, acVC, acVCs } = X, HI = !!GFX_HIGH, PI = Math.PI;
  const cyl = (a, b, h, n = 14, open) => new THREE.CylinderGeometry(a, b, h, n, 1, !!open), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), V = (x, y, z) => new THREE.Vector3(x, y, z);
  // a turned shape; if the outline was listed top to bottom it comes out inside-out, so turn it the right way round
  const lathe = (p, n) => { let v = 0; for (let i = 0; i < p.length - 1; i++) v += (p[i][0] + p[i + 1][0]) ** 2 * (p[i + 1][1] - p[i][1]); return new THREE.LatheGeometry((v < 0 ? p.slice().reverse() : p).map(([r, y]) => new THREE.Vector2(r, y)), n || (HI ? 40 : 22)); };
  const tube = (pts, r, n = 16, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, m);
  // keep a shape's own colours, just move it
  const put = (g, x, y, z, rz) => { const q = g.clone(); if (rz) q.rotateZ(rz); q.translate(x || 0, y || 0, z || 0); return q; };

  /* ===== airliner ===== */
  // wings: flat on top (the window-seat view lays its flaps, slats and panel lines on this surface), 12.4 m long each
  const WS = [{ x: 0.5, z: 3.1, c: 6.5, th: 0.85 }, { x: 1.2, z: 3.0, c: 6.4, th: 0.78 }, { x: 5.6, z: 0.4, c: 4.0, th: 0.46 }, { x: 13.45, z: -3.53, c: 1.42, th: 0.17 }, { x: 13.6, z: -3.72, c: 1.2, th: 0.09 }];
  const wingL = flatWing(WS, [[0.127, 0xbcc2ca], [0.737, 0x949ba6], [1, 0xa6adb7]]).rotateZ(0.07), wingR = mirrorX(wingL);
  const wingletG = wing([{ x: 0, y: 0, z: 0, c: 1.35, th: 0.13 }, { x: 0.35, y: -0.03, z: -0.25, c: 1.15, th: 0.12 }, { x: 2.1, y: 0, z: -1.45, c: 0.55, th: 0.05 }, { x: 2.2, y: 0, z: -1.6, c: 0.35, th: 0.02 }]);
  const stabG = wing([{ x: 0.2, y: 0, z: 0, c: 3.1, th: 0.3 }, { x: 5.0, y: 0, z: -2.2, c: 1.15, th: 0.11 }, { x: 5.2, y: 0, z: -2.42, c: 0.85, th: 0.04 }]);
  const finG = wing([{ x: 0, y: 0, z: -8.2, c: 7.0, th: 0.32 }, { x: 0.9, y: 0, z: -10.0, c: 5.2, th: 0.33 }, { x: 6.2, y: 0, z: -13.9, c: 2.4, th: 0.2 }, { x: 6.45, y: 0, z: -14.3, c: 1.9, th: 0.06 }]).rotateZ(PI / 2);
  // engines: a smooth pod with a polished rounded lip, a fan inside, the cold-air ring and the hot nozzle with its cone
  const pod = lathe([[0.84, 3.3], [0.84, 3.75], [0.87, 3.92], [0.93, 3.97], [0.99, 3.9], [1.05, 3.6], [1.09, 2.9], [1.08, 1.8], [1.055, 1.3], [0.9, 1.28], [0.88, 1.6]]).rotateX(PI / 2);
  // the back of the pod is a sleeve: after landing it slides back and opens a ring of vents that turn the blast forwards
  const sleeveG = lathe([[0.95, 1.2], [1.0, 1.3], [1.055, 1.3], [1.0, 0.6], [0.88, -0.35], [0.85, -0.36], [0.83, 0.3], [0.95, 1.2]]).rotateX(PI / 2), ventG = cyl(0.9, 0.9, 0.85, HI ? 40 : 22, true).rotateX(PI / 2), slatG = new THREE.TorusGeometry(0.915, 0.018, 5, HI ? 40 : 22);
  const sleeves = body => [-1, 1].map(s => acG(sleeveG, new THREE.Color(body).multiplyScalar(0.84).getHex(), s * 5.2, 1.55, 0));
  const lipG = lathe([[0.835, 3.62], [0.845, 3.78], [0.875, 3.93], [0.93, 3.985], [0.995, 3.915], [1.045, 3.66]]).rotateX(PI / 2);
  const coreG = lathe([[0.7, 0.4], [0.68, -0.4], [0.52, -1.05], [0.49, -1.05], [0.47, -0.6]]).rotateX(PI / 2), plugG = new THREE.ConeGeometry(0.33, 1.1, 20).rotateX(-PI / 2);
  const pylonG = loft(dense([{ z: 3.0, y: 1.2, w: 0.05, t: 0.06, b: 0.05, n: 2 }, { z: 2.2, y: 1.2, w: 0.13, t: 0.3, b: 0.1, n: 2 }, { z: 0.6, y: 1.05, w: 0.16, t: 0.52, b: 0.3, n: 2 }, { z: -1.2, y: 0.9, w: 0.13, t: 0.45, b: 0.3, n: 2 }, { z: -2.6, y: 0.95, w: 0.03, t: 0.2, b: 0.08, n: 2 }], 3), 12);
  const fanG = (() => { const p = [], n = 20; for (let k = 0; k < n; k++){ const a = k / n * PI * 2, b = new THREE.PlaneGeometry(0.24, 0.62, 1, 3), q = b.attributes.position; for (let i = 0; i < q.count; i++){ const h = q.getY(i) + 0.31, tw = 1.0 - h * 0.9, x = q.getX(i); q.setXYZ(i, x * Math.cos(tw) + h * h * 0.18, q.getY(i), x * Math.sin(tw)); } b.translate(0, 0.51, 0); b.rotateZ(a); b.computeVertexNormals(); p.push(acG(b, 0x8f959e), acG(b.clone().scale(1, 1, 1).rotateY(PI).rotateZ(0), 0x60656d)); }
    p.push(acG(new THREE.SphereGeometry(0.25, 18, 10), 0x2a2d34, 0, 0, 0.02, 0, 0, 0, 1, 1, 1.5), acG(new THREE.TorusGeometry(0.13, 0.018, 5, 20, 4.4), 0xf4f6f8, 0, 0, 0.32)); return p; })();
  const FAN = (() => { const m = acMesh(fanG, acVC); return m.geometry; })();
  const belly = loft(dense([{ z: 5.2, y: 1.95, w: 0.3, t: 0.1, b: 0.1, n: 2.6 }, { z: 3.6, y: 1.95, w: 1.5, t: 0.45, b: 0.62, n: 2.8 }, { z: 0.5, y: 1.95, w: 1.95, t: 0.55, b: 0.8, n: 3 }, { z: -3.6, y: 1.95, w: 1.75, t: 0.5, b: 0.72, n: 2.8 }, { z: -6.4, y: 2.05, w: 0.3, t: 0.1, b: 0.1, n: 2.6 }], 4), HI ? 28 : 18);
  // a wheel: tyre with rounded shoulders and a bright hub, axle along x
  const wheel = (r, w, x, y, z) => [acG(lathe([[r * 0.5, -w * 0.4], [r * 0.86, -w * 0.5], [r * 0.97, -w * 0.36], [r, -w * 0.12], [r, w * 0.12], [r * 0.97, w * 0.36], [r * 0.86, w * 0.5], [r * 0.5, w * 0.4]], 22), 0x1c1d21, x, y, z, 0, 0, PI / 2), acG(lathe([[0.001, -w * 0.3], [r * 0.2, -w * 0.42], [r * 0.24, -w * 0.25], [r * 0.52, -w * 0.38], [r * 0.52, w * 0.38], [r * 0.24, w * 0.25], [r * 0.2, w * 0.42], [0.001, w * 0.3]], 16), 0xc9cdd3, x, y, z, 0, 0, PI / 2)];
  // three legs, each built round its own hinge: [hinge x, y, z, side, parts]
  function linerGear(body){
    const st = 0xd8dbe0, ch = 0xf2f4f6, dk = 0x3a3d44, LN = [];
    const nose = [acG(cyl(0.13, 0.13, 1.0), st, 0, -0.45, 0), acG(cyl(0.085, 0.085, 0.8), ch, 0, -1.2, 0), acG(cyl(0.05, 0.05, 1.3), st, 0, -0.55, 0.42, 0.62, 0, 0), acG(box(0.12, 0.05, 0.4), dk, 0, -1.0, -0.16, 0.7), acG(box(0.12, 0.05, 0.4), dk, 0, -1.28, -0.16, -0.7), acG(cyl(0.06, 0.06, 0.6), st, 0, -1.68, 0, 0, 0, PI / 2), acG(cyl(0.11, 0.09, 0.12, 14), 0xfff4d8, 0, -0.72, 0.18, PI / 2)];
    for (const s of [-1, 1]) nose.push(...wheel(0.42, 0.24, s * 0.25, -1.68, 0), acG(box(0.03, 0.5, 1.5), body, s * 0.42, -0.62, 0.1)); LN.push([0, 2.1, 10.5, 0, nose]);
    for (const s of [-1, 1]){ const m = [acG(cyl(0.17, 0.17, 1.1), st, 0, -0.5, 0), acG(cyl(0.12, 0.12, 0.8), ch, 0, -1.25, 0), acG(cyl(0.07, 0.07, 1.5), st, -s * 0.5, -0.55, 0, 0, 0, -s * 0.75), acG(box(0.16, 0.06, 0.5), dk, 0, -1.05, -0.24, 0.75), acG(box(0.16, 0.06, 0.5), dk, 0, -1.42, -0.24, -0.75), acG(box(0.18, 0.16, 1.5), st, 0, -1.7, 0), acG(tube([[0.1 * s, -0.2, 0.18], [0.16 * s, -0.9, 0.2], [0.1 * s, -1.6, 0.3]], 0.022, 10, 5), 0x16171a), acG(box(0.05, 1.15, 0.95), body, s * 0.42, -0.62, 0)];
      for (const z of [-0.62, 0.62]) for (const x of [-0.3, 0.3]) m.push(...wheel(0.58, 0.36, x, -1.72, z)); LN.push([s * 2.4, 2.3, -0.8, s, m]); }
    return LN;
  }
  // flap panels that slide out behind the wing for take-off and landing
  const flapG = [[1.5, 4.6], [5.9, 10.6]].map(([a, b]) => { const te = x => x < 5.6 ? -3.4 - (x - 1.2) / 4.4 * 0.2 : -3.6 - (x - 5.6) / 8 * 1.4, w = x => 1.05 - x * 0.05; return wing([a, b].map(x => ({ x, y: -0.12, z: te(x) + w(x), c: w(x), th: 0.12 }))).rotateZ(0.07); });
  function linerParts(LN){
    const p = [], W = new THREE.Color(LN.body).multiplyScalar(0.84).getHex(), M = LN.main;
    for (const s of [-1, 1]){
      p.push(put(s > 0 ? wingL : wingR, 0, 2.3, -1.2), acG(s > 0 ? wingletG : mirrorX(wingletG), M, s * 13.5, 3.2, -4.8, 0, 0, s * (PI / 2 - 0.22)), acG(s > 0 ? stabG : mirrorX(stabG), 0xe2e5ea, 0, 4.25, -12.3, 0, 0, s * 0.12));
      const e = s * 5.2; p.push(acG(pod, W, e, 1.55, 0), acG(ventG, 0x15161a, e, 1.55, 0.88), ...[0.62, 0.74, 0.86, 0.98, 1.1, 1.22].map(z => acG(slatG, 0x8b9098, e, 1.55, z)), acG(lipG, 0xe8ecf2, e, 1.55, 0), acG(cyl(1.095, 1.095, 0.16, 36, true), M, e, 1.55, 2.5, PI / 2), acG(new THREE.CircleGeometry(0.84, 28), 0x0d0e11, e, 1.55, 3.18), acG(coreG, 0x6e6a68, e, 1.55, 0), acG(plugG, 0x54504e, e, 1.55, -1.1), acG(new THREE.RingGeometry(0.6, 0.86, 28).rotateY(PI), 0x17181b, e, 1.55, -0.1), acG(pylonG, 0xc3c8d0, e, 1.55, 0.2));
      p.push(acG(box(0.05, 0.35, 0.9), W, e - s * 0.85, 2.3, 2.3, 0, 0, s * 0.7));   // the little fin on the engine
      for (const x of [3.4, 7.4, 10.0]) p.push(acG(new THREE.SphereGeometry(1, 12, 8), 0xaab0b9, s * x, 2.3 + x * 0.07 - 0.24, -1.2 - 3.35 - Math.max(0, x - 5.6) * 0.17, 0, 0, 0, 0.13, 0.15, 0.95));
      for (const [r, c, o] of [[1.25, LN.acc, 0], [0.88, LN.main === 0x0f8f8a ? 0x1fc8b8 : 0xffffff, 0.008], [0.5, LN.dark, 0.016]]) p.push(acG(new THREE.CircleGeometry(r, 32), c, s * (0.165 + o), 8.0, -14.0, 0, s * PI / 2, 0, 1, 1.25, 1));
      for (const y of [2.6, 2.75]) p.push(acG(cyl(0.02, 0.03, 0.3, 6), 0x8a9098, s * 1.02, y + 0.3, 13.75, PI / 2 - 0.2, 0, 0));   // speed probes
    }
    p.push(acG(finG, M, 0, 4.4, 0), acG(belly, 0xc9ccd2), acG(cyl(0.16, 0.2, 0.35, 16), 0x3a3d44, 0, 4.42, -15.5, PI / 2), acG(box(0.05, 0.36, 0.55), 0xe2e5ea, 0, 5.24, 6.2, -0.25), acG(box(0.05, 0.36, 0.55), 0xe2e5ea, 0, 1.38, 7.4, 0.25), acG(new THREE.SphereGeometry(1, 16, 8), W, 0, 5.05, -2.6, 0, 0, 0, 0.42, 0.24, 1.5));
    return p;
  }
  // fine lines on the body: skin joints, rivets, hatches, streaks (drawn on top of the livery; same picture, 512 x 1024 units)
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function fuseDetail(g, U, Y){
    sd = 5; g.strokeStyle = 'rgba(70,76,88,.28)'; g.lineWidth = 0.6; for (const z of [13.6, 12, 9.4, 6.3, 3.1, 0, -3.1, -6.2, -9, -11.4, -13.4]){ g.beginPath(); g.moveTo(0, Y(z)); g.lineTo(512, Y(z)); g.stroke(); }
    for (const u of [0.06, 0.16, 0.31, 0.42, 0.5, 0.58, 0.69, 0.84, 0.94]){ g.beginPath(); g.moveTo(U(u), Y(12)); g.lineTo(U(u), Y(-13.4)); g.stroke(); }
    g.fillStyle = 'rgba(70,76,88,.22)'; for (const z of [12, 9.4, 6.3, 3.1, 0, -3.1, -6.2, -9, -11.4]) for (let x = 2; x < 512; x += 5) g.fillRect(x, Y(z) - 1.8, 0.7, 0.7);
    for (let i = 0; i < 90; i++){ g.fillStyle = `rgba(60,56,52,${0.015 + rnd() * 0.035})`; const u = rnd() < 0.5 ? rnd() * 0.18 : 1 - rnd() * 0.18; g.fillRect(U(u), rnd() * 900, 1 + rnd() * 3, 30 + rnd() * 120); }
    g.strokeStyle = 'rgba(60,64,74,.45)'; for (const [u, z, w, h] of [[0.12, 5, 26, 34], [0.88, -5, 26, 34], [0.05, -2, 40, 26], [0.93, 8, 18, 18]]) g.strokeRect(U(u) - w / 2, Y(z) - h / 2, w, h);
  }

  /* ===== helicopter: the Kuruvi K-2 ===== */
  const HB = dense([{ z: 2.52, y: 1.32, w: 0.04, t: 0.05, b: 0.05, n: 2 }, { z: 2.34, y: 1.34, w: 0.46, t: 0.3, b: 0.3, n: 2.1 }, { z: 1.85, y: 1.42, w: 0.84, t: 0.68, b: 0.58, n: 2.3 }, { z: 1.05, y: 1.5, w: 1.06, t: 1.02, b: 0.8, n: 2.5 }, { z: 0.0, y: 1.55, w: 1.12, t: 1.12, b: 0.9, n: 2.7 }, { z: -1.1, y: 1.62, w: 1.02, t: 1.06, b: 0.86, n: 2.6 }, { z: -2.0, y: 1.86, w: 0.7, t: 0.72, b: 0.68, n: 2.4 }, { z: -2.9, y: 2.08, w: 0.38, t: 0.4, b: 0.38, n: 2.1 }, { z: -4.6, y: 2.2, w: 0.27, t: 0.28, b: 0.27, n: 2 }, { z: -6.5, y: 2.3, w: 0.19, t: 0.2, b: 0.19, n: 2 }], 5);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2a33, metalness: 0.85, roughness: 0.05, envMap: game.envMap, envMapIntensity: 1.5, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  function heli(C, label){
    const p = [], dk = 0x23262c, mt = 0x9aa0a9, seg = HI ? 36 : 22, wLow = z => 12 + (z - 1.0) * -6;
    // the shell, with the front left open for the big windows
    p.push(acG(patch(HB, 1.0, -6.5, 0, 360, 0, seg), C.a), acG(patch(HB, 2.52, 1.0, z => 180 - wLow(z), z => 360 + wLow(z), 0, seg), C.a));
    p.push(acG(patch(HB, 2.5, -2.6, z => 212 + Math.max(0, -z - 0.6) * 28, z => 328 - Math.max(0, -z - 0.6) * 28, 0.006, 16), C.b));   // pale belly
    // a sweeping stripe along each side, up onto the tail
    for (const s of [0, 1]){ const f = (o) => z => { const v = -14 + Math.max(0, -z - 0.6) * 9 + o; return s ? 180 - Math.min(40, v) : Math.min(40, v); }; p.push(acG(patch(HB, 1.9, -5.4, f(0), f(z => 0) && (z => { const v = -14 + Math.max(0, -z - 0.6) * 9 + 11 + Math.max(0, -z) * 1.5; return s ? 180 - Math.min(62, v) : Math.min(62, v); }), 0.008, 4), C.b)); }
    // the window posts and frames
    for (const [a0, a1] of [[86, 94], [36, 40], [140, 144]]) p.push(acG(patch(HB, 2.5, 0.98, a0, a1, 0.012, 3), dk)); p.push(acG(patch(HB, 1.04, 0.9, -4, 184, 0.012, 24), dk));
    // doors: a dark gap round them and a handle
    for (const s of [0, 1]){ const A = v => s ? 180 - v : v, k = s ? -1 : 1; for (const z of [0.86, -0.12, -1.12]) p.push(acG(patch(HB, z + 0.012, z - 0.012, A(-46), A(56), 0.007, 10), dk)); p.push(acG(patch(HB, 0.86, -1.12, A(-47), A(-45), 0.007, 2), dk));
      p.push(acG(box(0.03, 0.04, 0.2), mt, k * 1.13, 1.42, 0.05), acG(box(0.03, 0.04, 0.2), mt, k * 1.05, 1.45, -0.95), acG(box(0.24, 0.03, 1.7), dk, k * 1.12, 0.5, 0.0)); }
    for (const s of [0, 1]) for (const [a, b] of [[0.78, -0.04], [-0.2, -1.02]]) p.push(acG(patch(HB, a, b, s ? 172 : 8, s ? 130 : 50, 0.005, 6), 0x12161a));   // dark behind the door windows
    // engine housing with air intakes, exhausts and grilles
    p.push(acG(loft(dense([{ z: 0.95, y: 2.62, w: 0.2, t: 0.12, b: 0.2, n: 2.4 }, { z: 0.45, y: 2.62, w: 0.52, t: 0.38, b: 0.3, n: 2.6 }, { z: -0.7, y: 2.62, w: 0.64, t: 0.5, b: 0.4, n: 2.8 }, { z: -1.8, y: 2.5, w: 0.5, t: 0.4, b: 0.5, n: 2.6 }, { z: -2.8, y: 2.35, w: 0.16, t: 0.14, b: 0.3, n: 2.2 }], 4), 26), C.a));
    for (const s of [-1, 1]){ p.push(acG(box(0.1, 0.3, 0.42), 0x101114, s * 0.56, 2.72, 0.16, 0, s * -0.25), acG(cyl(0.15, 0.17, 0.62, 18, true), 0x6a625c, s * 0.42, 2.72, -1.95, PI / 2 + 0.1, 0, s * 0.35), acG(new THREE.CircleGeometry(0.15, 16).rotateY(PI), 0x0a0a0b, s * 0.42, 2.72, -1.9)); for (let i = 0; i < 5; i++) p.push(acG(box(0.02, 0.2, 0.05), dk, s * 0.64, 2.68, -0.5 - i * 0.12)); }
    // mast, swash plate, push rods and hub
    p.push(acG(cyl(0.1, 0.13, 0.75, 14), mt, 0, 3.25, 0), acG(cyl(0.3, 0.3, 0.07, 20), dk, 0, 3.24, 0), acG(cyl(0.24, 0.28, 0.06, 20), mt, 0, 3.31, 0));
    // tail: fin, the duct round the fan, stabilizer with end plates, guard
    p.push(acG(wing([{ x: 0, y: 0, z: 0.2, c: 1.6, th: 0.24 }, { x: 1.25, y: 0, z: -0.62, c: 0.85, th: 0.13 }, { x: 1.36, y: 0, z: -0.78, c: 0.6, th: 0.05 }]).rotateZ(PI / 2), C.b, 0, 2.75, -6.25), acG(wing([{ x: 0, y: 0, z: 0, c: 1.0, th: 0.2 }, { x: 0.8, y: 0, z: -0.45, c: 0.5, th: 0.08 }]).rotateZ(-PI / 2), C.a, 0, 1.78, -6.65));
    p.push(acG(crease(lathe([[0.5, -0.17], [0.48, 0], [0.5, 0.17], [0.6, 0.19], [0.74, 0.1], [0.78, 0], [0.74, -0.1], [0.6, -0.19], [0.5, -0.17]], 34), 30), C.a, 0, 2.3, -7.05, 0, 0, PI / 2)); for (const r of [0.4, 1.97, 3.5]) p.push(acG(box(0.04, 0.5, 0.05), mt, 0.06, 2.3 + Math.cos(r) * 0.26, -7.05 + Math.sin(r) * 0.26, r));
    for (const s of [-1, 1]) p.push(acG(s > 0 ? wing([{ x: 0.1, y: 0, z: 0, c: 0.62, th: 0.1 }, { x: 1.15, y: 0, z: -0.12, c: 0.45, th: 0.07 }]) : mirrorX(wing([{ x: 0.1, y: 0, z: 0, c: 0.62, th: 0.1 }, { x: 1.15, y: 0, z: -0.12, c: 0.45, th: 0.07 }])), C.c, 0, 2.27, -5.5), acG(box(0.05, 0.62, 0.62), C.b, s * 1.16, 2.32, -5.84, -0.2));
    // skids: bent tubes with curved cross-legs and steps
    for (const s of [-1, 1]) p.push(acG(tube([[s * 1.12, 0.42, 2.35], [s * 1.12, 0.14, 2.05], [s * 1.12, 0.07, 1.6], [s * 1.12, 0.07, 0], [s * 1.12, 0.07, -1.7]], 0.06, 24), dk)); for (const z of [1.05, -0.95]) p.push(acG(tube([[-1.12, 0.08, z], [-0.95, 0.5, z], [-0.45, 0.72, z], [0.45, 0.72, z], [0.95, 0.5, z], [1.12, 0.08, z]], 0.055, 24), dk));
    // belly hook, landing light, antennas, wire cutter
    p.push(acG(cyl(0.11, 0.13, 0.1, 16), 0xfff4d8, 0, 0.78, 1.55), acG(box(0.03, 0.3, 0.2), dk, 0, 0.55, -1.0), acG(cyl(0.012, 0.012, 1.0, 5), dk, 0.0, 2.85, -3.6, -0.5), acG(box(0.02, 0.3, 0.12), dk, 0, 2.72, 0.95, 0.5));
    /* inside: floor, instrument panel with lit screens, five seats, sticks */
    p.push(acG(box(1.5, 0.06, 2.4), 0x2b2e34, 0, 0.95, 0.2), acG(box(1.5, 1.3, 0.05), 0x34373e, 0, 1.65, -1.1), acG(loft([{ z: 2.02, y: 1.38, w: 0.42, t: 0.16, b: 0.4, n: 3 }, { z: 1.72, y: 1.4, w: 0.55, t: 0.28, b: 0.5, n: 3 }], 20), 0x17181b), acG(box(0.24, 0.42, 0.9), 0x1d1f23, 0, 1.08, 1.25)); for (const x of [-0.32, 0, 0.32]) p.push(acG(new THREE.PlaneGeometry(0.26, 0.2).rotateY(PI), 0x46d8b0, x, 1.48, 1.715));
    for (const [x, z] of [[-0.46, 0.75], [0.46, 0.75], [-0.62, -0.75], [0, -0.75], [0.62, -0.75]]) p.push(acG(box(0.46, 0.14, 0.46), 0x4a4038, x, 1.08, z), acG(box(0.46, 0.66, 0.12), 0x4a4038, x, 1.42, z - 0.24, -0.12), acG(box(0.26, 0.2, 0.1), 0x3a322c, x, 1.86, z - 0.3)); for (const x of [-0.46, 0.46]) p.push(acG(tube([[x, 0.88, 1.35], [x, 1.1, 1.3], [x, 1.32, 1.18]], 0.016, 8, 6), 0x101114), acG(box(0.05, 0.1, 0.05), 0x101114, x, 1.35, 1.17));
    const body = acMesh(p, acVCs, true);
    // glass: the big front bubble, and a window in each of the four doors
    const gl = [patch(HB, 2.42, 1.0, z => wLow(z), z => 180 - wLow(z), 0.002, 26)]; for (const s of [0, 1]) for (const [a, b] of [[0.78, -0.04], [-0.2, -1.02]]) gl.push(patch(HB, a, b, s ? 172 : 8, s ? 130 : 50, 0.009, 6));
    const glass = new THREE.Mesh(X.mergeGeos(gl), glassMat); glass.renderOrder = 2;
    // what the pilot sees from the seat: the window posts, door frames and roof from inside, seats are part of the body
    const inn = []; for (const [a0, a1] of [[87, 93], [36, 40], [140, 144]]) inn.push(acG(patch(HB, 2.5, 0.98, a0, a1, -0.03, 3), 0x2a2d33)); inn.push(acG(patch(HB, 1.06, 0.86, -40, 220, -0.03, 26), 0x2a2d33), acG(patch(HB, 0.86, -1.1, 52, 128, -0.03, 14), 0x4a4d55), acG(patch(HB, 2.5, 0.9, z => 178 - wLow(z), z => 362 + wLow(z), -0.03, 20), 0x24272c)); for (const s of [0, 1]) inn.push(acG(patch(HB, 0.86, -1.1, s ? 174 : 6, s ? 235 : -55, -0.03, 8), 0x34373e), acG(patch(HB, 0.02, -0.26, s ? 174 : 6, s ? 128 : 52, -0.03, 6), 0x2a2d33));
    const inner = new THREE.Mesh(X.mergeColored(inn), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1, side: THREE.DoubleSide })); inner.visible = false;
    // three live screens on the panel: engine, flight, radar
    const scr = [0, 1, 2].map(i => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const tex = new THREE.CanvasTexture(cv), m = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.22).rotateY(PI), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0.33 - i * 0.33, 1.48, 1.705); inner.add(m); return { cv, ctx: cv.getContext('2d'), tex }; });
    // pilot (only while someone flies it)
    const q = []; { const x = 0.46, z = 0.72; q.push(acG(new THREE.CapsuleGeometry(0.19, 0.34, 5, 12), 0xd8622a, x, 1.46, z, 0, 0, 0, 1.1, 1, 0.8), acG(new THREE.SphereGeometry(0.155, 18, 14), 0xf2f3f5, x, 1.96, z + 0.02), acG(new THREE.SphereGeometry(0.158, 16, 8, PI * 0.02, PI * 0.96, PI * 0.36, PI * 0.26), 0x15120c, x, 1.96, z + 0.03)); for (const s of [-1, 1]) q.push(acG(new THREE.CapsuleGeometry(0.06, 0.36, 4, 8), 0xd8622a, x + s * 0.19, 1.42, z + 0.24, 1.05), acG(new THREE.CapsuleGeometry(0.085, 0.4, 4, 8), 0x2c3340, x + s * 0.11, 1.18, z + 0.3, PI / 2)); }
    const pilot = acMesh(q, acVCs); pilot.visible = false;
    // the name on the tail boom
    const t = canvasTex(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#' + new THREE.Color(C.c).getHexString(); g.font = '700 84px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h * 0.56); });
    const dm = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), decal = new THREE.Group(); for (const s of [-1, 1]){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), dm); m.position.set(s * 0.32, 2.2, -4.35); m.rotation.y = s * PI / 2 - 0.045 * s; decal.add(m); }
    // rotor: hub, grips and four blades with a slight droop and bright tips
    const bl = [acG(cyl(0.2, 0.26, 0.2, 18), mt, 0, 0, 0), acG(new THREE.SphereGeometry(0.17, 14, 8), dk, 0, 0.12, 0)], bg = wing([{ x: 0.75, y: 0, z: 0.1, c: 0.2, th: 0.09 }, { x: 1.15, y: 0, z: 0.13, c: 0.34, th: 0.06 }, { x: 3.6, y: -0.05, z: 0.13, c: 0.34, th: 0.045 }, { x: 5.3, y: -0.14, z: 0.13, c: 0.34, th: 0.035 }]), tg = wing([{ x: 5.3, y: -0.14, z: 0.13, c: 0.34, th: 0.036 }, { x: 5.6, y: -0.16, z: 0.02, c: 0.24, th: 0.02 }]);
    for (let k = 0; k < 4; k++){ const r = k * PI / 2; bl.push(acG(bg, 0x2a2d33, 0, 0, 0, 0, r), acG(tg, 0xf2c230, 0, 0, 0, 0, r), acG(cyl(0.07, 0.085, 0.7, 12), mt, Math.cos(r) * 0.48, 0, -Math.sin(r) * 0.48, 0, r, PI / 2), acG(cyl(0.016, 0.016, 0.34, 6), mt, Math.cos(r + 0.5) * 0.26, -0.2, -Math.sin(r + 0.5) * 0.26)); }
    const blades = acMesh(bl, acVCs), tl = [acG(cyl(0.12, 0.12, 0.16, 14), mt, 0, 0, 0, 0, 0, PI / 2)]; for (let k = 0; k < 8; k++) tl.push(acG(box(0.03, 0.36, 0.1), 0x2a2d33, 0, Math.cos(k * PI / 4) * 0.29, Math.sin(k * PI / 4) * 0.29, k * PI / 4, 0.0, 0)); const tail = acMesh(tl, acVC);
    return { body, glass, pilot, decal, blades, tail, inner, scr };
  }
  return { sleeves, linerParts, linerGear, fuseDetail, FAN, flapG, heli, put };
}
