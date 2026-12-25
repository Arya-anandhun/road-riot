// @ts-nocheck — plain geometry helpers (THREE is the page's global, as in the other vehicle files)
import { crease, loft, mirrorX, outward } from '../../vehicles/aircraft/shapes';

/* ================= building kit for the sea features =================
   Kit: collects coloured pieces by material and welds each material into one mesh, so a whole boat is 3 or 4 draw calls.
   hull: a real boat hull (keel, chine, flared topsides, raked bow) made from a few numbers. z is forward, y = 0 is the waterline. */
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

let _c, _m, _q, _e, _v, _s;
/** makes the shared helpers; called once when the sea boots (modules may not do work while they load) */
export function initKit(){ _c = new THREE.Color(); _m = new THREE.Matrix4(); _q = new THREE.Quaternion(); _e = new THREE.Euler(); _v = new THREE.Vector3(); _s = new THREE.Vector3(); }
export function paint(g, col){
  const G = g.index ? g.toNonIndexed() : g, n = G.attributes.position.count, a = new Float32Array(n * 3), p = G.attributes.position;
  if (typeof col === 'function') for (let i = 0; i < n; i += 3){ const k = (i / 3) | 0; _c.set(col((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, k)); for (let j = 0; j < 3; j++) a.set([_c.r, _c.g, _c.b], (i + j) * 3); }
  else { _c.set(col); for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3); }
  G.setAttribute('color', new THREE.BufferAttribute(a, 3)); return G;
}
export function weldAll(list){
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list){ pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); col.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); return out;
}
export class Kit {
  constructor(){ this.b = {}; }
  /** add a piece: bucket name, geometry, colour (or a function of x, y, z), place, turn */
  add(k, g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0){
    const G = paint(g, col); _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1)); G.applyMatrix4(_m); (this.b[k] || (this.b[k] = [])).push(G); return this; }
  box(k, w, h, d, col, x, y, z, rx, ry, rz){ return this.add(k, new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); }
  cyl(k, r0, r1, h, col, x, y, z, rx, ry, rz, seg = 12){ return this.add(k, new THREE.CylinderGeometry(r0, r1, h, seg), col, x, y, z, rx, ry, rz); }
  ball(k, r, col, x, y, z, sx = 1, sy = 1, sz = 1){ return this.add(k, new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz), col, x, y, z); }
  /** a round-edged box: soft cushions, consoles, cabins */
  soft(k, w, h, d, col, x, y, z, rx, ry, rz, n = 5){ return this.add(k, loft([{ z: -d / 2, w: w * 0.42, t: h * 0.4, b: h * 0.4, n }, { z: -d * 0.46, w: w / 2, t: h / 2, b: h / 2, n }, { z: d * 0.46, w: w / 2, t: h / 2, b: h / 2, n }, { z: d / 2, w: w * 0.42, t: h * 0.4, b: h * 0.4, n }], 20), col, x, y, z, rx, ry, rz); }
  tube(k, pts, r, col, seg = 6){ const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'); return this.add(k, new THREE.TubeGeometry(c, Math.max(4, pts.length * 5), r, seg), col); }
  both(k, g, col){ this.add(k, g.clone(), col); return this.add(k, mirrorX(g), col); }
  build(mats){
    const G = new THREE.Group();
    for (const k in this.b){ const m = new THREE.Mesh(weldAll(this.b[k]), mats[k]); m.castShadow = k !== 'glass'; m.receiveShadow = true; m.name = k; G.add(m); }
    return G; }
}

/** a grid of points → a smooth surface; rows[i][j] = [x, y, z] */
export function sheet(rows, flip){
  const M = rows[0].length, pos = [], idx = []; for (const r of rows) for (const p of r) pos.push(...p);
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < M - 1; j++){ const a = i * M + j, b = a + 1, c = a + M, d = c + 1; if (flip) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* o: L length, W beam, H freeboard in the middle, draft, sheer (how much the bow rises), sternW (0..1), full (where the widest part is),
   rake (how far the bow leans forward), flare (chine width at the bow) */
export function hullShape(o){
  const { L: LEN, W, H, draft } = o, sheer = o.sheer ?? 0.35, sternW = o.sternW ?? 0.88, m = o.full ?? 0.45, rake = o.rake ?? 0.08, sternUp = o.sternUp ?? 0;
  const half = u => W / 2 * (u < m ? mix(sternW, 1, Math.sin(u / m * Math.PI / 2)) : Math.pow(Math.max(0, 1 - Math.pow((u - m) / (1 - m), o.p || 2.3)), o.q || 0.8));
  const top = u => H * (1 + sheer * Math.pow(Math.max(0, u - 0.25) / 0.75, 2) + sternUp * Math.pow(Math.max(0, 0.35 - u) / 0.35, 2));
  const keel = u => mix(-draft, top(u) * 0.86, Math.pow(Math.max(0, (u - 0.62) / 0.38), 2.4));
  const chineY = u => mix(-draft * 0.25, top(u) * 0.88, Math.pow(Math.max(0, (u - 0.5) / 0.5), 1.9));
  const chineX = u => half(u) * mix(o.box ?? 0.9, o.flare ?? 0.45, smooth(0.45, 1, u));
  const zAt = (u, y) => -LEN / 2 + u * LEN + rake * LEN * Math.pow(u, 7) * Math.max(0, (y + draft) / (H * (1 + sheer) + draft));
  // half width at any height and place (for decks and floors inside)
  const at = (u, y) => { const yc = chineY(u), yt = top(u); if (y >= yc) return mix(chineX(u), half(u), Math.pow(Math.min(1, (y - yc) / (yt - yc || 1)), 0.8)); const yk = keel(u); return chineX(u) * Math.max(0, (y - yk) / (yc - yk || 1)); };
  return { half, top, keel, chineY, chineX, zAt, at, LEN };
}
/** the outside of the hull: bands = [[up to this part of the side (0 = chine, 1 = top), colour], …], under = colour below the water */
export function addHull(K, k, o, bands, under, N = 26){
  const S = hullShape(o), side = [], bot = [], V = 9;
  for (let i = 0; i <= N; i++){ const u = Math.min(0.9995, 1 - Math.pow(1 - i / N, 1.25)), yk = S.keel(u), yc = S.chineY(u), yt = S.top(u), xc = S.chineX(u), a = [], b = [];
    for (let j = 0; j <= 3; j++){ const t = j / 3, y = mix(yk, yc, t); b.push([xc * Math.pow(t, 0.92), y, S.zAt(u, y)]); }
    for (let j = 0; j <= V; j++){ const t = j / V, y = mix(yc, yt, t); a.push([mix(xc, S.half(u), Math.pow(t, 0.8)) , y, S.zAt(u, y)]); }
    side.push(a); bot.push(b); }
  const fix = g => { const n = g.attributes.normal; let d = 0; const p = g.attributes.position; for (let i = 0; i < n.count; i++) d += n.getX(i) * Math.max(0.01, p.getX(i)) - (g.userData.down ? n.getY(i) : 0); if (d < 0){ const I = g.index; for (let i = 0; i < I.count; i += 3){ const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); } g.computeVertexNormals(); } return g; };
  for (let j = 0; j < V; j++){ const f = (j + 0.5) / V, c = (bands.find(q => f <= q[0]) || bands[bands.length - 1])[1]; side.c = side.c || []; side.c.push(c); }
  const sg = fix(sheet(side)), nPer = V * 2; const col = (x, y, z, tri) => side.c[((tri % nPer) / 2) | 0];
  // smooth normals along the whole side, crisp colour bands
  K.add(k, sg.clone(), col); K.add(k, mirrorX(sg), col);
  const bg = sheet(bot); bg.userData.down = 1; fix(bg); K.add(k, bg.clone(), under); K.add(k, mirrorX(bg), under);
  // the transom (flat back)
  const T = [], n = 8, y0 = S.keel(0), y1 = S.top(0); for (let i = 0; i <= n; i++){ const y = mix(y0, y1, i / n), w = S.at(0, y); T.push([[w, y, -o.L / 2], [-w, y, -o.L / 2]]); }
  const tg = sheet(T), nz = tg.attributes.normal.getZ(4); K.add(k, nz > 0 ? sheet(T, true) : tg, o.transom || bands[0][1]);
  return S;
}
/** a flat (slightly curved) deck between u0 and u1: y above/below the top edge, in = how far in from the side */
export function deckSheet(S, u0, u1, dy, inn, N = 14, flat){
  const R = []; for (let i = 0; i <= N; i++){ const u = mix(u0, u1, i / N), y = flat === undefined ? S.top(u) + dy : Math.max(flat, S.keel(u) + 0.12), w = Math.max(0.005, S.at(u, Math.min(y, S.top(u))) - inn), z = S.zAt(u, y); R.push([[-w, y, z], [-w * 0.5, y + (flat === undefined ? 0.03 : 0), z], [0, y + (flat === undefined ? 0.045 : 0), z], [w * 0.5, y + (flat === undefined ? 0.03 : 0), z], [w, y, z]]); }
  const g = sheet(R); return g.attributes.normal.getY(6) < 0 ? sheet(R, true) : g;
}
/** the inside wall of an open boat, from the top edge down to a floor */
export function innerWall(S, u0, u1, floor0, thick, N = 14){
  const R = []; for (let i = 0; i <= N; i++){ const u = mix(u0, u1, i / N), floor = Math.max(floor0, S.keel(u) + 0.12), yt = S.top(u), w = Math.max(0.01, S.half(u) - thick), wf = Math.max(0.005, Math.min(w, S.at(u, floor) - thick)); R.push([[w, yt, S.zAt(u, yt)], [mix(w, wf, 0.5), mix(yt, floor, 0.5), S.zAt(u, floor)], [wf, floor, S.zAt(u, floor)]]); }
  const g = sheet(R); return g.attributes.normal.getX(4) > 0 ? sheet(R, true) : g;
}
/** a cap running along the top edge (gunwale / rubbing strip) */
export function gunwale(S, u0, u1, w, h, dy = 0, N = 22){
  const R = []; for (let i = 0; i <= N; i++){ const u = mix(u0, u1, i / N), y = S.top(u) + dy, x = S.half(u), z = S.zAt(u, y); R.push([[x - w, y - h * 0.4, z], [x - w, y + h * 0.5, z], [x + 0.02, y + h * 0.5, z], [x + 0.035, y, z], [x + 0.01, y - h * 0.5, z]]); }
  const g = sheet(R); let up = 0; for (let i = 0; i < g.attributes.normal.count; i++) up += g.attributes.normal.getY(i); return crease(up < 0 ? sheet(R, true) : g, 50);
}
export { crease, loft, mirrorX, outward };
