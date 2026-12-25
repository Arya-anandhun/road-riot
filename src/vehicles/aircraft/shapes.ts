// @ts-nocheck — plain geometry helpers (THREE is the page's global, as in the other vehicle files)

/* ================= shapes for aircraft and rockets =================
   loft: a smooth body through a row of rounded cross-sections. wing: a panel with a real airfoil section; it can be cut
   front to back, so flaps, ailerons and rudders are separate pieces that fit the wing exactly. Everything comes out with a
   flat "looking from above" texture layout in metres, so one panel-line picture fits every part. */
const sgnPow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

// make sure the outside is the outside (works for any closed shape)
export function outward(g){
  const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, at = i => I ? I.getX(i) : i; let vol = 0;
  for (let i = 0; i < n; i += 3){ const a = at(i), b = at(i + 1), c = at(i + 2);
    vol += p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) - p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c)); }
  if (vol < 0 && I) for (let i = 0; i < n; i += 3){ const b = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, b); }
  return g;
}
// smooth shading, but with crisp edges where two faces meet at more than `deg` degrees
export function crease(g, deg = 38){
  const G = g.index ? g.toNonIndexed() : g, p = G.attributes.position, n = p.count, lim = Math.cos(deg * Math.PI / 180), fn = [], map = new Map(), key = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3){ a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const N = b.sub(a).cross(c.sub(a)).clone(); fn.push({ N, u: N.clone().normalize() }); }
  for (let i = 0; i < n; i++){ const k = Math.round(p.getX(i) * 5e3) + ',' + Math.round(p.getY(i) * 5e3) + ',' + Math.round(p.getZ(i) * 5e3); key.push(k); let LS = map.get(k); if (!LS) map.set(k, LS = []); LS.push(fn[(i / 3) | 0]); }
  const out = new Float32Array(n * 3), s = new THREE.Vector3();
  for (let i = 0; i < n; i++){ const f = fn[(i / 3) | 0]; s.set(0, 0, 0); for (const o of map.get(key[i])) if (o === f || o.u.dot(f.u) > lim) s.add(o.N); s.normalize(); out.set([s.x, s.y, s.z], i * 3); }
  G.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return G;
}
// texture layout seen from above (or from the side with side = true): 16 m across the picture
export function planUV(g, side, size = 16){
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++){ uv[i * 2] = (side ? p.getY(i) : p.getX(i)) / size + 0.5; uv[i * 2 + 1] = p.getZ(i) / size + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function mirrorX(g){
  const G = (g.index ? g.toNonIndexed() : g.clone()); G.scale(-1, 1, 1);
  for (const k in G.attributes){ const A = G.attributes[k], s = A.itemSize, a = A.array; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < s; c++){ const x = (i + 1) * s + c, y = (i + 2) * s + c, t = a[x]; a[x] = a[y]; a[y] = t; } }
  return G;
}
/* st: rows of { z, x, y, w, t, b, n } = place, half width, height above and below the middle, how square (2 = round,
   4 = rounded box, under 2 = sharp-edged like a stealth jet) */
export function loft(st, seg = 32, o = {}){
  const pos = [], idx = [], R = st.length;
  for (const s of st){ const n = s.n || 2; for (let k = 0; k < seg; k++){ const a = k / seg * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      pos.push((s.x || 0) + sgnPow(c, 2 / n) * s.w, (s.y || 0) + sgnPow(q, 2 / n) * (q > 0 ? s.t : s.b), s.z); } }
  for (let i = 0; i < R - 1; i++) for (let k = 0; k < seg; k++){ const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(a, b, b + seg, a, b + seg, a + seg); }
  for (const [i, on] of [[0, o.capA !== false], [R - 1, o.capB !== false]]) if (on){ const s = st[i], c = pos.length / 3; pos.push(s.x || 0, s.y || 0, s.z); for (let k = 0; k < seg; k++){ const a = i * seg + k, b = i * seg + (k + 1) % seg; i ? idx.push(a, b, c) : idx.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return planUV(crease(outward(g), o.crease || 38), o.side, o.size);
}
/* secs: rows of { x, y, z (front edge), c (front to back), th (thickness in metres) } from the root to the tip.
   f0..f1: which part of it, front to back (0 = front edge, 1 = back edge) */
const foil = f => 2.6 * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4) / 0.26 * 0.5;
export function wing(secs, f0 = 0, f1 = 1, o = {}){
  const N = 9, ring = [], pos = [], idx = [], fs = [];
  for (let i = 0; i <= N; i++){ const u = i / N; fs.push(f0 + (f1 - f0) * (f0 === 0 ? 1 - Math.cos(u * Math.PI / 2) : u)); }
  for (const f of fs) ring.push([f, 1]); for (const f of fs.slice().reverse()) ring.push([f, -1]);
  const M = ring.length; for (const s of secs) for (const [f, e] of ring) pos.push(s.x, s.y + e * s.th * 0.5 * Math.max(foil(f), 0.02), s.z - f * s.c);
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < M; k++){ const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, b, b + M, a, b + M, a + M); }
  for (const i of [0, secs.length - 1]) for (let k = 1; k < M - 1; k++) i ? idx.push(i * M, i * M + k, i * M + k + 1) : idx.push(0, k + 1, k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return planUV(crease(outward(g), 30), false, o.size);
}
// the section at x between the given ones
export function secAt(secs, x){
  let i = 0; while (i < secs.length - 2 && secs[i + 1].x < x) i++; const a = secs[i], b = secs[i + 1], k = (x - a.x) / (b.x - a.x), m = (p, q) => p + (q - p) * k;
  return { x, y: m(a.y, b.y), z: m(a.z, b.z), c: m(a.c, b.c), th: m(a.th, b.th) };
}
export const secSpan = (secs, x0, x1) => [secAt(secs, x0), ...secs.filter(s => s.x > x0 + 1e-3 && s.x < x1 - 1e-3), secAt(secs, x1)];
// a hinged piece (flap, aileron, rudder): a group on the hinge line; turn it with group.rotation.x
export function hinged(geo, mat, p0, p1){
  const g = new THREE.Group(), d = new THREE.Vector3().subVectors(p1, p0).normalize(); if (d.x < 0) d.negate();
  g.position.copy(p0).add(p1).multiplyScalar(0.5);
  const zA = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), yA = new THREE.Vector3().crossVectors(zA, d), m = new THREE.Matrix4().makeBasis(d, yA, zA);
  g.quaternion.setFromRotationMatrix(m); g.rotation.order = 'ZYX'; g.rotation.setFromQuaternion(g.quaternion, 'ZYX');   // x turns first, so rotation.x is the hinge
  g.updateMatrix(); const G = geo.clone().applyMatrix4(g.matrix.clone().invert()), me = new THREE.Mesh(G, mat); me.castShadow = me.receiveShadow = true; g.add(me); g.userData.x0 = g.rotation.x; return g;
}
export const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// more rows between the given ones, on a smooth curve through them
export function dense(st, n = 5){
  const out = [], ks = ['x', 'y', 'z', 'w', 't', 'b', 'n'], v = (s, k) => s[k] === undefined ? (k === 'n' ? 2 : 0) : s[k];
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < n; j++){ const t = j / n, a = st[Math.max(0, i - 1)], b = st[i], c = st[i + 1], d = st[Math.min(st.length - 1, i + 2)], s = {};
      for (const k of ks){ const A = v(a, k), B = v(b, k), C = v(c, k), D = v(d, k); s[k] = 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3); }
      s.w = Math.max(0.01, s.w); s.t = Math.max(0.01, s.t); s.b = Math.max(0.01, s.b); out.push(s); }
  out.push(st[st.length - 1]); return out;
}
/* a piece of a loft's skin (a window, a stripe): the rows between z0 and z1, and the angles a0..a1 (0 = right side, 90 = top;
   numbers or functions of z). grow lifts it off the skin a little */
export function patch(rows, z0, z1, a0, a1, grow = 0, seg = 12){
  const lo = Math.min(z0, z1), hi = Math.max(z0, z1), at = z => { let i = 0; while (i < rows.length - 2 && (rows[i + 1].z - z) * (rows[0].z - z) > 0) i++; const a = rows[i], b = rows[i + 1], k = Math.min(1, Math.max(0, (z - a.z) / ((b.z - a.z) || 1))), s = { z }; for (const q of ['x', 'y', 'w', 't', 'b', 'n']){ const A = a[q] === undefined ? (q === 'n' ? 2 : 0) : a[q], B = b[q] === undefined ? (q === 'n' ? 2 : 0) : b[q]; s[q] = A + (B - A) * k; } return s; };
  const R = [at(hi), ...rows.filter(r => r.z < hi - 1e-3 && r.z > lo + 1e-3).sort((a, b) => b.z - a.z), at(lo)], pos = [], idx = [], f = (v, z) => (typeof v === 'function' ? v(z) : v) * Math.PI / 180, M = seg + 1;
  for (const s of R){ const p0 = f(a0, s.z), p1 = f(a1, s.z); for (let k = 0; k <= seg; k++){ const a = p0 + (p1 - p0) * k / seg, c = Math.cos(a), q = Math.sin(a); pos.push(s.x + sgnPow(c, 2 / s.n) * (s.w + grow), s.y + sgnPow(q, 2 / s.n) * ((q > 0 ? s.t : s.b) + grow), s.z); } }
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < seg; k++){ const a = i * M + k; idx.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; let d = 0; for (let i = 0; i < R.length; i++) for (let k = 0; k <= seg; k++){ const j = i * M + k; d += N.getX(j) * (pos[j * 3] - R[i].x) + N.getY(j) * (pos[j * 3 + 1] - R[i].y); }
  if (d < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return planUV(g.toNonIndexed());
}
/* an airliner wing: flat on top, curved underneath. y = the flat top. Coloured in bands front to back, so the slats, the
   main wing and the flaps look like separate pieces: bands = [[up to this part of it, colour], ...] */
export function flatWing(secs, bands){
  const fs = [0, 0.012, 0.04, 0.085, 0.125, 0.13, 0.3, 0.5, 0.7, 0.735, 0.74, 0.88, 1], top = f => f < 0.085 ? 0.38 * (1 - Math.sqrt(Math.max(0, 1 - (1 - f / 0.085) ** 2))) : 0, bot = f => f < 0.3 ? 0.38 + 0.62 * Math.sqrt(f / 0.3) : 0.07 + 0.93 * (1 - ((f - 0.3) / 0.7) ** 1.35);
  const ring = [...fs.map(f => [f, -top(f)]), ...fs.slice(1).reverse().map(f => [f, -bot(f)])], M = ring.length, pos = [], idx = [], bandOf = [];
  for (const s of secs) for (const [f, y] of ring) pos.push(s.x, (s.y || 0) + y * s.th, s.z - f * s.c);
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < M; k++){ const a = i * M + k, b = i * M + (k + 1) % M; idx.push(a, b, b + M, a, b + M, a + M); }
  for (const i of [0, secs.length - 1]) for (let k = 1; k < M - 1; k++) i ? idx.push(i * M, i * M + k, i * M + k + 1) : idx.push(0, k + 1, k);
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g0.setIndex(idx); outward(g0);
  // which part of the wing, front to back, each triangle belongs to
  const I = g0.index; for (let i = 0; i < I.count; i += 3) bandOf.push((ring[I.getX(i) % M][0] + ring[I.getX(i + 1) % M][0] + ring[I.getX(i + 2) % M][0]) / 3);
  const g = crease(g0, 30), n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++){ const f = bandOf[(i / 3) | 0], b = bands.find(q => f <= q[0]) || bands[bands.length - 1]; c.setHex(b[1]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return planUV(g);
}
