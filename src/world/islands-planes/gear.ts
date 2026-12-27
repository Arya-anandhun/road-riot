// @ts-nocheck — same style as ./index.ts
import { L as LG, game } from '@core';

/* ================= the Storm Hawk's landing gear (its wheels) =================
   Three legs in three wells. Each well is really cut out of the belly, and the pieces that were cut out are the doors, so
   shut doors fit exactly. A leg is a chain of parts: the frame turns on its hinge, the tube turns round itself (the nose
   wheel steers; the main wheels turn flat so they fit in the wing root), the piston slides in the tube, the wheel spins.
   A side brace and a two-part torque link fold by themselves: their ends are known, so their middle joint is worked out.
   ud.gearT is where it is in the whole movement: 0 down and locked, 1 up with the doors shut. All shapes are made once.
   How it behaves (the key, bouncing, belly landings) is in ./gear-rules.ts. */
export const LOCK = 0.14, GEAR_S = 3;                       // below this gearT all three legs are locked down; seconds for the whole movement
const FOLD = [[0.14, 0.58], [0.23, 0.69], [0.31, 0.78]];    // when each leg moves: nose, left, right
export const legUp = (T, i) => { const t = Math.min(1, Math.max(0, (T - FOLD[i][0]) / (FOLD[i][1] - FOLD[i][0]))); return t * t * t * (t * (t * 6 - 15) + 10); };   // starts and stops gently
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const RIDE = 0.1;                                    // on its wheels the body stands this much higher than pl.y + 1.3

export function gearKit({ BODY, HI, bot, lampMat }){
  const { sin, cos, PI, abs, min, max, sqrt, hypot } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), SEG = HI ? 26 : 16;
  // x, z: where a leg hangs; y: its hinge; len: hinge to wheel; r: wheel; fold: how far it swings forward; poly: the well's outline
  const LEGS = [
    { x: 0, z: 4.3, y: -0.36, len: 0.81, r: 0.23, fold: 1.8, lean: 0, poly: [[0, 5.42], [0.21, 5.26], [0.21, 4.08], [-0.21, 4.08], [-0.21, 5.26]], cut: 4.56, roof: 0.13 },
    ...[1, -1].map(s => ({ s, x: s * 1.24, z: -1.2, y: -0.4, len: 0.73, r: 0.27, fold: 1.7, lean: 0.21, poly: [[0.8, -0.12], [1.46, -0.24], [1.46, -1.34], [0.8, -1.46]].map(p => [p[0] * s, p[1]]), cut: -1.03, roof: 0.08 }))];

  /* ---- one paint for all metal and rubber: the colour is in the points, and so is how shiny they are (alpha: under 0.5
     paint and rubber, over 0.5 bare metal), so every rigid part of a leg is a single draw ---- */
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, envMap: game.envMap, envMapIntensity: 1.1 });
  mat.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a > 0.5 ? 1.12 - vColor.a : 1.0 - vColor.a * 1.2;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vColor.a > 0.5 ? 1.0 : 0.0;'); }; mat.customProgramCacheKey = () => 'jetGear';
  const WHITE = [0xc6cace, 0.36], STEEL = [0xc9ced6, 0.86], CHROME = [0xf0f2f6, 1], RUBBER = [0x17181a, 0.08], GROOVE = [0x08090a, 0], DARK = [0x2a2d33, 0.62], HOSE = [0x111214, 0.3], WELL = [0xb9bec4, 0.25], RED = [0xc0281c, 0.3], GOLD = [0xc7a24a, 0.8];
  const c0 = new THREE.Color(), dye = (g, [hex, k], shade) => { g = g.index ? g.toNonIndexed() : g; c0.setHex(hex); const p = g.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++){ const q = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a.set([c0.r * q, c0.g * q, c0.b * q, k], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; };
  const join = list => { const out = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 4]]){ let N = 0; for (const g of list) N += g.attributes[k].array.length; const a = new Float32Array(N); N = 0; for (const g of list){ a.set(g.attributes[k].array, N); N += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, n)); } return out; };
  const cyl = (r0, r1, l, n = 14) => new THREE.CylinderGeometry(r0, r1, l, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), side = g => g.rotateZ(PI / 2), UP = V3(0, 1, 0);
  const rod = (a, b, r, n = 10) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), l = d.length(); return cyl(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
  const tube = (pts, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n, r, 6);

  /* ---- the wells: cut a piece out of the belly along an outline (any shape without dents) ---- */
  const KEYS = [['position', 3], ['normal', 3], ['uv', 2]];
  const soup = g => { const G = g.index ? g.toNonIndexed() : g, out = []; for (let i = 0; i < G.attributes.position.count; i += 3) out.push([0, 1, 2].map(j => KEYS.flatMap(([k, n]) => Array.from(G.attributes[k].array.slice((i + j) * n, (i + j + 1) * n))))); return out; };
  const geoOf = T => { const g = new THREE.BufferGeometry(), V = T.flat(); let o = 0; for (const [k, n] of KEYS){ g.setAttribute(k, new THREE.Float32BufferAttribute(V.flatMap(v => v.slice(o, o + n)), n)); o += n; } return g; };
  // split triangles along the line a x + b z = c: [the side where it is more, the other side]
  function split(T, a, b, c){
    const A = [], B = [], fan = (P, out) => { for (let i = 1; i < P.length - 1; i++) out.push([P[0], P[i], P[i + 1]]); };
    for (const t of T){ const d = t.map(v => { const q = v[0] * a + v[2] * b - c; return abs(q) < 1e-6 ? 0 : q; }); if (d.every(q => q >= 0)){ A.push(t); continue; } if (d.every(q => q <= 0)){ B.push(t); continue; }
      const p = [], n = []; for (let i = 0; i < 3; i++){ const j = (i + 1) % 3; if (d[i] >= 0) p.push(t[i]); if (d[i] <= 0) n.push(t[i]); if (d[i] * d[j] < 0){ const k = d[i] / (d[i] - d[j]), m = t[i].map((v, q) => v + (t[j][q] - v) * k); p.push(m); n.push(m); } } fan(p, A); fan(n, B); }
    return [A, B];
  }
  function cutOut(T, poly){
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, out = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; let a = q[1] - p[1], b = p[0] - q[0], c = a * p[0] + b * p[1]; if (a * cx + b * cz < c){ a = -a; b = -b; c = -c; } const [I, O] = split(T, a, b, c); out.push(...O); T = I; }); return [T, out];
  }
  const bellies = [soup(BODY.skins[1]), soup(BODY.skins[3])], doorsG = [], wells = [];
  LEGS.forEach((L, i) => {
    const w = i ? 1 : 0, [inside, rest] = cutOut(bellies[w], L.poly); bellies[w] = rest;
    // the leg's own door stays open while the wheels are down; the bigger wheel doors shut again behind the leg
    const [front, back] = split(inside, 0, 1, L.cut), put = (T, hx, open, leg, wide) => doorsG.push(doorOf(T, hx, open, leg, i, wide));
    if (!i){ const F = split(front, 1, 0, 0), B = split(back, 1, 0, 0); put(F[0], 0.21, 1.62, false); put(F[1], -0.21, 1.62, false); put(B[0], 0.21, 1.9, true); put(B[1], -0.21, 1.9, true); }
    else { put(front, L.s * 0.8, 1.55, false, true); put(back, L.s * 1.46, 2.0, true); }
    // the walls, the roof with its ribs, and a few pipes
    const pos = [], P = L.poly.flatMap((p, k) => { const q = L.poly[(k + 1) % L.poly.length], n = 10; return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); }), mx = P.reduce((s, p) => s + p[0], 0) / P.length, mz = P.reduce((s, p) => s + p[1], 0) / P.length;
    const tri = (a, b, c) => { const n = V3(...b).sub(V3(...a)).cross(V3(...c).sub(V3(...a))), m = V3(mx - (a[0] + b[0] + c[0]) / 3, L.roof - 0.25 - (a[1] + b[1] + c[1]) / 3, mz - (a[2] + b[2] + c[2]) / 3); n.dot(m) < 0 ? pos.push(...a, ...c, ...b) : pos.push(...a, ...b, ...c); };
    P.forEach((p, k) => { const q = P[(k + 1) % P.length], a = [p[0], bot(p[0], p[1]) - 0.002, p[1]], b = [q[0], bot(q[0], q[1]) - 0.002, q[1]], c = [p[0], L.roof, p[1]], d = [q[0], L.roof, q[1]]; tri(a, b, c); tri(b, d, c); tri(c, d, [mx, L.roof, mz]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const deep = (x, y) => 0.34 + 0.5 * clamp((L.roof - y) / 0.6, 0, 1); wells.push(dye(g, WELL, deep));
    const z0 = L.poly.reduce((s, p) => min(s, p[1]), 99), z1 = L.poly.reduce((s, p) => max(s, p[1]), -99), hw = i ? 0.3 : 0.19;
    for (let k = 1; k < 6; k++) wells.push(dye(box(hw * 2, 0.045, 0.022).translate(mx, L.roof - 0.02, z0 + (z1 - z0) * k / 6), WELL, () => 0.55));
    for (const [dx, r, C] of [[-0.75, 0.012, GOLD], [-0.62, 0.009, STEEL], [0.7, 0.013, HOSE]]) wells.push(dye(rod([mx + dx * hw, L.roof - 0.05, z0 + 0.06], [mx + dx * hw, L.roof - 0.05, z1 - 0.2], r, 7), C, () => 0.8));
  });
  BODY.skins[1] = geoOf(bellies[0]); BODY.skins[3] = geoOf(bellies[1]); const wellG = join(wells);

  // a door: the piece of skin, moved so its hinge is in the middle; a white inside with ribs; and a rim round the edge
  function doorOf(T, hx, open, leg, i, ribs){
    let zs = 0, n = 0; for (const t of T) for (const v of t){ zs += v[2]; n++; } const hz = zs / n, hy = bot(hx, hz) + 0.006, D = T.map(t => t.map(v => [v[0] - hx, v[1] - hy, v[2] - hz, ...v.slice(3)])), TH = 0.02, inn = v => [v[0] - v[3] * TH, v[1] - v[4] * TH, v[2] - v[5] * TH], edges = new Map(), key = v => v.slice(0, 3).map(q => Math.round(q * 2e4)).join();
    const pos = [], put = (a, b, c) => pos.push(...a, ...b, ...c); let w = 0;
    for (const t of D){ put(inn(t[0]), inn(t[2]), inn(t[1])); for (let j = 0; j < 3; j++){ const a = t[j], b = t[(j + 1) % 3], k = key(a) + '|' + key(b), back = key(b) + '|' + key(a); if (edges.has(back)) edges.delete(back); else edges.set(k, [a, b]); if (abs(a[0]) > abs(w)) w = a[0]; } }
    for (const [a, b] of edges.values()){ const A = a.slice(0, 3), B = b.slice(0, 3); put(A, inn(a), B); put(B, inn(a), inn(b)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const list = [dye(g, WHITE)];
    if (ribs) for (const z of [-0.32, -0.02, 0.28]) list.push(dye(box(abs(w) * 0.62, 0.026, 0.03).translate(w * 0.38, 0.02, z), WHITE, () => 0.8));
    for (const z of [-0.6, 0.6]){ let a = 0, b = 0; for (const t of D) for (const v of t){ a = min(a, v[2]); b = max(b, v[2]); } const y = z < 0 ? a * 0.62 : b * 0.62; list.push(dye(box(0.05, 0.03, 0.05).translate(Math.sign(w) * 0.03, 0.03, y), STEEL)); }   // hinges
    return { skin: geoOf(D), inn: join(list), x: hx, y: hy, z: hz, dir: Math.sign(w), open, leg, i };
  }
  const shutG = (() => { const g = geoOf(doorsG.flatMap(d => soup(d.skin).map(t => t.map(v => [v[0] + d.x, v[1] + d.y, v[2] + d.z, ...v.slice(3)])))); return g; })();   // all doors shut: one piece

  /* ---- wheels: grooved tyres, a rim with holes, the brake's steel discs ---- */
  function wheelG(r, w, xs, face){
    const list = [], W = w / 2, prof = [[0.56, -0.86], [0.8, -1], [0.93, -0.9], [0.985, -0.7], [1, -0.52], [1, -0.44], [0.955, -0.42], [0.955, -0.34], [1, -0.32], [1.002, -0.05], [0.96, -0.04], [0.96, 0.04], [1.002, 0.05], [1, 0.32], [0.955, 0.34], [0.955, 0.42], [1, 0.44], [1, 0.52], [0.985, 0.7], [0.93, 0.9], [0.8, 1], [0.56, 0.86]].map(([a, b]) => new THREE.Vector2(a * r, b * W));
    const rim = [[0, -0.3], [0.17, -0.34], [0.2, -0.1], [0.44, -0.16], [0.5, -0.8], [0.58, -0.86], [0.58, 0.86], [0.5, 0.8], [0.44, 0.16], [0.2, 0.1], [0.17, 0.34], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a * r, b * W));
    xs.forEach((x, k) => { const out = face || Math.sign(x);
      const t = side(new THREE.LatheGeometry(prof, SEG)), dark = (a, y, z) => hypot(y, z) < r * 0.975 && hypot(y, z) > r * 0.95 && abs(a) < W * 0.5 ? 0.35 : 1 + 0.35 * ramp(0.93, 0.7, hypot(y, z) / r); list.push(dye(t, RUBBER, dark).translate(x, 0, 0)); list.push(dye(side(new THREE.LatheGeometry(rim, SEG)), WHITE).translate(x, 0, 0));
      for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2; list.push(dye(side(cyl(r * 0.075, r * 0.075, W * 0.44, 7)), GROOVE).translate(x, cos(a) * r * 0.32, sin(a) * r * 0.32)); }
      for (let i = 0; i < 6; i++){ const a = (i + 0.5) / 6 * PI * 2; list.push(dye(side(cyl(r * 0.026, r * 0.026, W * 0.86, 5)), STEEL).translate(x, cos(a) * r * 0.13, sin(a) * r * 0.13)); }
      list.push(dye(box(0.006, r * 0.17, r * 0.05).translate(x + out * W * 0.97, r * 0.8, 0), RED), dye(box(0.006, r * 0.17, r * 0.05).translate(x + out * W * 0.97, -r * 0.8, 0), WHITE));   // paint marks: they show the wheel turning
    }); return join(list);
  }
  const L1 = 0.17, TZ = 0.085;   // the torque link: length of each half, and how far in front of or behind the tube it sits
  const linkG = (l, w) => join([dye(box(w, l, 0.022).translate(0, l / 2, 0), WHITE), dye(box(w * 0.5, l * 0.6, 0.026).translate(0, l * 0.5, 0), GROOVE), dye(side(cyl(0.02, 0.02, w * 1.25, 10)), STEEL), dye(side(cyl(0.017, 0.017, w * 0.9, 10)).translate(0, l, 0), STEEL)]);
  const legParts = LEGS.map((L, i) => {
    const s = L.s || 1, back = i ? -1 : 1, top = 0.4, R = i ? 0.068 : 0.056, wx = i ? s * 0.175 : 0;
    // the frame: a crossbar on the hinge, two stays, the collar the brace grips
    const fr = [dye(side(cyl(0.05, 0.05, i ? 0.35 : 0.34, 16)), WHITE), dye(side(cyl(0.032, 0.032, i ? 0.41 : 0.39, 12)), STEEL), dye(cyl(R * 1.28, R * 1.2, 0.09, 18).translate(0, -0.27, 0), WHITE)];
    for (const q of [-1, 1]) fr.push(dye(rod([q * (i ? 0.17 : 0.14), 0, 0], [q * R * 0.8, -0.27, 0], 0.021), WHITE));
    if (!i){ for (const q of [-1, 1]) fr.push(dye(rod([q * 0.05, -0.3, 0.05], [q * 0.105, -0.33, 0.07], 0.012), STEEL), dye(cyl(0.056, 0.042, 0.07, 16).rotateX(PI / 2).translate(q * 0.115, -0.33, 0.07), DARK)); }
    // the tube: the fat outer cylinder, a dark seal, a gold data plate, the hose, the lug for the torque link
    const tb = [dye(cyl(R, R, top + 0.03, 20).translate(0, -(top - 0.03) / 2, 0), WHITE), dye(cyl(R * 1.12, R * 1.12, 0.035, 20).translate(0, -top + 0.005, 0), STEEL), dye(cyl(R * 0.86, R * 0.86, 0.02, 16).translate(0, -top - 0.02, 0), HOSE), dye(box(0.05, 0.02, abs(TZ)).translate(0, -0.35, back * TZ / 2), WHITE), dye(box(0.035, 0.05, 0.006).translate(0, -0.17, -back * R), GOLD), dye(box(0.004, 0.045, 0.03).translate(s * R, -0.2, 0), RED),
      dye(tube([[-s * R * 0.9, -0.02, -back * 0.03], [-s * R * 1.25, -0.16, -back * 0.045], [-s * R * 1.25, -0.33, -back * 0.05], [-s * (R + 0.035), -0.44, -back * 0.06], [-s * (R + 0.03), -0.55, -back * 0.05], [-s * R * 0.7, -0.6, -back * 0.03]], 0.0095), HOSE)];
    if (!i) tb.push(dye(box(0.17, 0.07, 0.08).translate(0, -0.31, -0.06), WHITE), dye(side(cyl(0.022, 0.022, 0.23, 10)).translate(0, -0.31, -0.085), STEEL));   // the steering motor
    // the piston: polished steel, the axle, the brake. Its middle is the wheel's middle
    const ps = [dye(cyl(R * 0.7, R * 0.7, L.len - top + 0.2, 18).translate(0, (L.len - top + 0.2) / 2 + 0.02, 0), CHROME), dye(cyl(R * 0.95, R * 0.85, 0.12, 18).translate(0, 0.03, 0), WHITE), dye(box(0.05, 0.05, TZ).translate(0, 0.06, back * TZ / 2), WHITE)];
    if (i) ps.push(dye(side(cyl(0.036, 0.036, 0.2, 14)).translate(s * 0.09, 0, 0), STEEL), dye(side(cyl(0.125, 0.125, 0.018, SEG)).translate(s * 0.072, 0, 0), DARK), dye(side(cyl(0.135, 0.135, 0.012, SEG)).translate(s * 0.09, 0, 0), STEEL), dye(side(cyl(0.125, 0.125, 0.018, SEG)).translate(s * 0.108, 0, 0), DARK), dye(box(0.07, 0.075, 0.1).translate(s * 0.082, 0.045, -0.115), RED));
    else ps.push(dye(side(cyl(0.032, 0.032, 0.27, 14)), STEEL));
    return { frame: join(fr), tube: join(tb), piston: join(ps), link: linkG(L1, 0.05), wheel: wheelG(L.r, i ? 0.2 : 0.1, i ? [wx] : [-0.098, 0.098], i ? s : 0) };
  });
  legParts[2].link = legParts[1].link;   // same shape
  const braceG = (() => { const f = (l, C) => join([dye(cyl(0.021, 0.021, l, 10).translate(0, l / 2, 0), WHITE), dye(side(cyl(0.029, 0.029, 0.05, 12)), C), dye(cyl(0.027, 0.027, 0.04, 10).translate(0, l * 0.5, 0), C)]); return { nose: f(0.31, STEEL), main: f(0.262, STEEL) }; })();
  // where each brace is fixed inside its well, how far down the leg it grips, and which way its middle joint bends
  const BR = LEGS.map((L, i) => i ? { a: V3(L.s * 0.86, -0.34, L.z - 0.02), at: 0.27, l: 0.262, bend: V3(0, 0.35, -1).normalize() } : { a: V3(0, -0.2, L.z + 0.52), at: 0.27, l: 0.31, bend: V3(0, 1, 0.2).normalize() });

  /* ---- one jet's set ---- */
  function make(g, skin){
    const mesh = (geo, m, par, sh = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = sh; o.receiveShadow = true; par.add(o); return o; }, grp = (par, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
    const gear = grp(g), fine = [], legs = LEGS.map((L, i) => {
      const P = legParts[i], fold = grp(gear, L.x, L.y, L.z), turn = grp(fold), slide = grp(turn, 0, -L.len, 0), wheel = grp(slide); fold.rotation.order = 'YXZ';
      mesh(P.frame, mat, fold); mesh(P.tube, mat, turn); mesh(P.piston, mat, slide); mesh(P.wheel, mat, wheel);
      const k1 = mesh(P.link, mat, turn, false), k2 = mesh(P.link, mat, turn, false), q = braceG[i ? 'main' : 'nose'], b1 = mesh(q, mat, gear, false), b2 = mesh(q, mat, gear, false); fine.push(k1, k2, b1, b2);
      if (!i){ const l = new THREE.CircleGeometry(0.047, 16).translate(0, 0, 0.107); for (const x of [-1, 1]) mesh(l, lampMat, fold, false).position.set(x * 0.115, -0.33, 0); }   // landing lights
      return { L, fold, turn, slide, wheel, k1, k2, b1, b2, ext: 0, spin: 0, jolt: 0 };
    });
    mesh(wellG, mat, gear, false); const doors = doorsG.map(d => { const o = grp(gear, d.x, d.y, d.z); mesh(d.skin, skin, o); mesh(d.inn, mat, o, false); o.userData.d = d; return o; }), shut = mesh(shutG, skin, g); shut.visible = false;
    return { gear, fine, near: true, legs, doors, shut, on: null };   // fine: thin links and braces, only drawn on a jet close by
  }
  const _d = V3(0, 0, 0), _e = V3(0, 0, 0), _m = V3(0, 0, 0), aim = (o, from, to) => { o.position.copy(from); o.quaternion.setFromUnitVectors(UP, _e.subVectors(to, from).normalize()); };
  // steer: how far the nose wheel is turned. S: the suspension (from ./gear-rules.ts): S.on, S.y, S.p, S.r. crush: a belly landing squashes doors and legs flat
  function pose(G, T, dt, steer, S, crush){
    const up = T >= 0.999; if (G.on !== !up){ G.on = !up; G.gear.visible = !up; G.shut.visible = up; } if (up) return;
    for (const o of G.doors){ const d = o.userData.d, k = d.leg ? ramp(0.97, 0.8, T) : ramp(0, 0.17, T) * ramp(1, 0.82, T); o.rotation.z = -d.dir * d.open * k * (1 - crush); }
    for (let i = 0; i < 3; i++){
      const g = G.legs[i], L = g.L, u = legUp(T, i), s = L.s || 0; g.jolt *= Math.exp(-9 * dt); const j = g.jolt * sin(game.time * 60) * 0.02, a = u * L.fold + j, b = -s * L.lean * u, w = ramp(0.25, 0.95, u);
      g.fold.rotation.set(-a, b, 0); g.turn.rotation.y = i ? -s * PI / 2 * w : steer * (1 - w);
      // how long the leg is: hanging free it is at its longest; on the ground it reaches exactly down to the runway; folding pulls it in
      let e = 0.08; if (S && S.on && u < 0.02){ const x = L.x + s * 0.175, h = S.h + (-x * sin(S.R) - (1.3 + RIDE) * cos(S.R)) * cos(S.P) + L.z * sin(S.P); e = clamp(h, -0.15, 0.08); }
      e = e * (1 - w) - 0.07 * w; g.ext += (e - g.ext) * (S && S.on ? 1 : min(1, dt * 10)); g.slide.position.y = -L.len - g.ext;
      if (g.spin){ g.wheel.rotation.x = (g.wheel.rotation.x + g.spin * dt) % (PI * 2); }
      // the torque link: two equal halves between the tube and the piston
      const z = (i ? -1 : 1) * TZ, y0 = -0.35, y1 = -L.len - g.ext + 0.06, h = (y0 - y1) / 2, q = sqrt(max(0, L1 * L1 - h * h)), t = Math.atan2(q, h) * (i ? -1 : 1);
      g.k1.position.set(0, y0, z); g.k1.rotation.x = PI - t; g.k2.position.set(0, y1, z); g.k2.rotation.x = t;
      // the brace: from the well to the collar on the leg
      const B = BR[i]; _d.set(L.x + sin(b) * sin(a) * B.at, L.y - cos(a) * B.at, L.z + cos(b) * sin(a) * B.at); const D = _d.distanceTo(B.a), o = sqrt(max(0, B.l * B.l - D * D / 4)); _m.copy(B.a).add(_d).multiplyScalar(0.5).addScaledVector(B.bend, o); aim(g.b1, B.a, _m); aim(g.b2, _d, _m);
    }
  }
  // a jet that never moves (on show at the airport): put its legs down once and weld them into a few pieces, shared by all such jets
  let still = null;
  function park(ud){
    const G = ud.gearKit, H = 1.3 + RIDE; pose(G, 0, 1, 0, { on: true, h: H, R: 0, P: 0 }, 0); if (still) G.gear.clear();
    else { G.gear.parent.updateMatrixWorld(true); const inv = G.gear.matrixWorld.clone().invert(), by = new Map(); G.gear.traverse(o => { if (o.isMesh){ const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld.clone().premultiply(inv)); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); } }); G.gear.clear(); still = [];
      for (const [m, list] of by){ const g = new THREE.BufferGeometry(); for (const k of m === mat ? ['position', 'normal', 'color'] : ['position', 'normal', 'uv']){ const n = list[0].attributes[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].array.length, 0)); let i = 0; for (const q of list){ a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, n)); } still.push([g, m === mat || m === lampMat ? m : null]); } }
    const skin = G.shut.material; for (const [g, m] of still){ const o = new THREE.Mesh(g, m || skin); o.castShadow = m !== lampMat; o.receiveShadow = true; G.gear.add(o); }
    return H;   // how high its middle stands
  }
  return { make, pose, park, LEGS };
}
