// @ts-nocheck — same dense style as src/world/islands-planes
import { game } from '@core';

/* ================= cutting a plane into parts =================
   The planes are a few big meshes that all planes share, so nothing here ever changes those. The triangles are copied into a
   plain list ("soup") in metres in the plane's own space (nose +z, left +x), cut along flat planes, and put back together:
     breakUp()   ten loose pieces for the big crash, in the plane's real paint
     bendKit()   copies of the meshes that reach into the wing tips and the tail, so those can bend or break off
   Cut ends get a dark lid with torn edges, so you never look into an empty shell. */
export function shapeKit(){
  const W = 11, R = Math.random;   // numbers per corner: place 3, normal 3, picture 2, colour 3
  class Soup {
    constructor(n = 3072){ this.a = new Float32Array(n); this.n = 0; }
    room(k){ if (this.n + k <= this.a.length) return; const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b; }
    tri(s, i){ this.room(W * 3); const a = this.a, q = s.a; let n = this.n; for (let k = 0; k < W * 3; k++) a[n++] = q[i + k]; this.n = n; }
    pt(v){ this.room(W); this.a.set(v, this.n); this.n += W; }
    add(s){ this.room(s.n); this.a.set(s.a.subarray(0, s.n), this.n); this.n += s.n; return this; }
    get count(){ return this.n / W; }
  }
  const _v = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3();
  // the middle colour of a picture: loose pieces have no pictures of their own, and the dark engine nozzles would turn white
  const tones = new Map(); function tone(map){ let c = tones.get(map); if (c) return c; c = new THREE.Color(1, 1, 1); try { const e = document.createElement('canvas'); e.width = e.height = 1; const x = e.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(map.image, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; c.setHex(d[0] << 16 | d[1] << 8 | d[2]); } catch (e){} tones.set(map, c); return c; }
  // one mesh as soup. M: from the mesh's space to the plane's, in metres. t: a colour to mix in
  function soupOf(m, M, t){
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = m.material.vertexColors && g.attributes.color, I = g.index, n = I ? I.count : P.count, s = new Soup(n * W), a = s.a, mc = t ? t.clone().multiply(m.material.color) : m.material.color; _n3.getNormalMatrix(M); const flip = M.determinant() < 0; let o = 0;
    for (let k = 0; k < n; k++){ const q = flip ? k - k % 3 + (2 - k % 3) : k, i = I ? I.getX(q) : q;
      _v.fromBufferAttribute(P, i).applyMatrix4(M); a[o] = _v.x; a[o + 1] = _v.y; a[o + 2] = _v.z; if (N){ _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); a[o + 3] = _v.x; a[o + 4] = _v.y; a[o + 5] = _v.z; }
      if (U){ a[o + 6] = U.getX(i); a[o + 7] = U.getY(i); } a[o + 8] = (C ? C.getX(i) : 1) * (mc ? mc.r : 1); a[o + 9] = (C ? C.getY(i) : 1) * (mc ? mc.g : 1); a[o + 10] = (C ? C.getZ(i) : 1) * (mc ? mc.b : 1); o += W; }
    s.n = o; return s;
  }
  // cut along one axis (0 x, 1 y, 2 z) at val: [the lower side, the upper side]. seg collects the edges of the cut
  const _A = new Float32Array(W), _B = new Float32Array(W), mix = (o, q, i, j, t) => { for (let k = 0; k < W; k++) o[k] = q[i + k] + (q[j + k] - q[i + k]) * t; return o; };
  function cut(s, ax, val, seg){
    const lo = new Soup(), hi = new Soup(), q = s.a;
    for (let i = 0; i < s.n; i += W * 3){
      const d0 = q[i + ax] - val, d1 = q[i + W + ax] - val, d2 = q[i + W * 2 + ax] - val, u = (d0 >= 0) + (d1 >= 0) + (d2 >= 0);
      if (u === 3){ hi.tri(s, i); continue; } if (u === 0){ lo.tri(s, i); continue; }
      // the corner that is alone on its side, then the other two in order
      const odd = u === 1 ? (d0 >= 0 ? 0 : d1 >= 0 ? 1 : 2) : (d0 < 0 ? 0 : d1 < 0 ? 1 : 2), a = i + odd * W, b = i + (odd + 1) % 3 * W, c = i + (odd + 2) % 3 * W, da = q[a + ax] - val, A = mix(_A, q, a, b, da / (da - (q[b + ax] - val))), B = mix(_B, q, a, c, da / (da - (q[c + ax] - val))), one = u === 1 ? hi : lo, two = u === 1 ? lo : hi;
      one.pt(q.subarray(a, a + W)); one.pt(A); one.pt(B); two.pt(A); two.pt(q.subarray(b, b + W)); two.pt(q.subarray(c, c + W)); two.pt(A); two.pt(q.subarray(c, c + W)); two.pt(B);
      if (seg) seg.push(A[0], A[1], A[2], B[0], B[1], B[2]);
    }
    return [lo, hi];
  }
  const sift = (s, f) => { const no = new Soup(), yes = new Soup(), q = s.a; for (let i = 0; i < s.n; i += W * 3) (f((q[i] + q[i + W] + q[i + W * 2]) / 3, (q[i + 1] + q[i + W + 1] + q[i + W * 2 + 1]) / 3, (q[i + 2] + q[i + W + 2] + q[i + W * 2 + 2]) / 3) ? yes : no).tri(s, i); return [no, yes]; };
  // the lid over a cut: dark inside, and torn metal round the edge that sticks out by up to len towards dir (0 x, 1 y, 2 z)
  function lid(seg, ax, dir, len, out = new Soup()){
    const n = seg.length / 6; if (!n) return out; let x = 0, y = 0, z = 0; for (let i = 0; i < seg.length; i += 3){ x += seg[i]; y += seg[i + 1]; z += seg[i + 2]; } const k = seg.length / 3, c = [x / k, y / k, z / k], nor = [0, 0, 0]; nor[ax] = dir;
    const p = (a, b, d, f) => out.pt([a[0], a[1], a[2], nor[0], nor[1], nor[2], 0, 0, b * f, d * f, (b + d) * 0.45 * f]), both = (a, b, d, r, g) => { const f = 0.85 + R() * 0.3; p(a, r, g, f); p(b, r, g, f); p(d, r, g, f); p(b, r, g, f); p(a, r, g, f); p(d, r, g, f); };
    for (let i = 0; i < seg.length; i += 6){ const a = [seg[i], seg[i + 1], seg[i + 2]], b = [seg[i + 3], seg[i + 4], seg[i + 5]]; both(a, b, c, 0.035, 0.03);
      // a few broad torn strips, not a hair for every little edge
      const L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1e-3, w = Math.max(1, len * 0.55 / L); if (R() > L / (len * 0.42)) continue; const at = j => (a[j] + b[j]) / 2, e = [0, 1, 2].map(j => at(j) + (a[j] - at(j)) * w), g = [0, 1, 2].map(j => at(j) + (b[j] - at(j)) * w);
      both(e, g, [0, 1, 2].map(j => at(j) + (R() - 0.5) * (a[j] - b[j]) * w + (j === ax ? dir * len * (0.3 + R() * 0.7) : (c[j] - at(j)) * 0.1)), 0.3, 0.29); }
    return out;
  }
  function geoOf(s, what){
    const g = new THREE.BufferGeometry(), n = s.count, a = s.a; for (const [k, o, w] of [['position', 0, 3], ['normal', 3, 3], ['uv', 6, 2], ['color', 8, 3]]) if (what.includes(k)){ const q = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) q[i * w + j] = a[i * W + o + j]; g.setAttribute(k, new THREE.BufferAttribute(q, w)); }
    return g;
  }
  const PNU = ['position', 'normal', 'uv'], PNC = ['position', 'normal', 'color'];
  let vcM = null, lidM = null; const vcMat = () => vcM || (vcM = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.5, envMap: game.envMap }));
  const lidMat = () => lidM || (lidM = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.6, envMap: game.envMap }));

  /* every mesh of a plane that is part of its body, with its place. Flames, glows, the wheels, the pilot and the missiles are left out */
  function partsOf(pl, all){
    const mesh = pl.mesh, ud = mesh.userData, liner = pl.acKind === 'liner', skip = new Set([ud.gear, ud.seat, ud.pilot, ...(ud.missiles || [])]), out = [], S = new THREE.Matrix4().makeScale(mesh.scale.x, mesh.scale.y, mesh.scale.z);
    const walk = (o, M) => { for (const q of o.children){ if (skip.has(q) || q.isSkinnedMesh || q.isSprite || q.userData.pcLid) continue; q.updateMatrix(); const T = new THREE.Matrix4().multiplyMatrices(M, q.matrix), m = q.material;
      if ((q.isMesh || q.isPoints && all) && m && !m.isShaderMaterial && (all || q.isMesh && !(m.transparent && q !== ud.canopy) && !m.isMeshBasicMaterial)) out.push({ o: q, M: T, ch: liner ? (m.map ? 'skin' : 'vc') : m === ud.mats.skin ? 'skin' : m === ud.mats.fin ? 'fin' : m === ud.mats.acc ? 'acc' : 'vc' });
      walk(q, T); } };
    walk(mesh, S); return out;
  }

  /* ---- the ten pieces of a big crash ---- */
  const wheelSoup = r => { const M = new THREE.MeshBasicMaterial({ color: 0x1c1d20 }), D = new THREE.MeshBasicMaterial({ color: 0xd6dade }), I = new THREE.Matrix4(), t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, r * 0.32, 9, 18).rotateY(Math.PI / 2), M), h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.5, 14).rotateZ(Math.PI / 2), D), leg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, r * 3, 8).translate(r * 0.5, r * 1.5, 0), D); const s = soupOf(t, I).add(soupOf(h, I)).add(soupOf(leg, I)); for (const m of [t, h, leg]) m.geometry.dispose(); return s; };
  function breakUp(pl){
    const liner = pl.acKind === 'liner', P = {}, piece = n => P[n] || (P[n] = { skin: new Soup(), fin: new Soup(), acc: new Soup(), vc: new Soup() }), put = (n, ch, s) => { if (s.n) piece(n)[ch].add(s); };
    const segs = {}, seg = k => segs[k] || (segs[k] = []), [Z1, Z0, XW, ZW] = liner ? [7.4, -6.6, 1.7, -7] : [3.15, -3.4, 1.5, -4.6];
    for (const q of partsOf(pl)){ const ch = q.ch; let s = soupOf(q.o, q.M, ch === 'vc' && q.o.material.map ? tone(q.o.material.map) : null); const lidOn = ch !== 'vc' || liner;
      if (liner && ch === 'vc'){ let e; [s, e] = sift(s, (x, y, z) => (Math.abs(x) - 4.78) ** 2 + (y - 1.43) ** 2 < 1.3 && z > -1.7 && z < 3.8); if (e.n){ const [r, l] = cut(e, 0, 0); put('engR', ch, r); put('engL', ch, l); } [s, e] = sift(s, (x, y, z) => Math.abs(x) < 0.4 && y > 5 && z < -7.3); put('fin', ch, e); }
      if (!liner){ let e; [s, e] = sift(s, (x, y, z) => (ch === 'fin' || ch === 'acc') && z < -2.5 && Math.abs(x) > 0.9); if (e.n){ const [r, l] = cut(e, 0, 0); put('finR', ch, r); put('finL', ch, l); } }
      let [tail, front] = cut(s, 2, Z0, lidOn ? seg('t') : null); put('tail', ch, tail); const [mid, nose] = cut(front, 2, Z1, lidOn ? seg('n') : null); put('nose', ch, nose);
      const [a, l] = cut(mid, 0, XW, lidOn ? seg('l') : null), [r, b] = cut(a, 0, -XW, lidOn ? seg('r') : null); put('wingL', ch, l); put('wingR', ch, r); put('mid', ch, b); }
    const L = liner ? 0.9 : 0.6; if (segs.t){ lid(segs.t, 2, 1, L, piece('tail').vc); lid(segs.t, 2, -1, L, piece('mid').vc); } if (segs.n){ lid(segs.n, 2, 1, L, piece('mid').vc); lid(segs.n, 2, -1, L, piece('nose').vc); } if (segs.l){ lid(segs.l, 0, -1, L, piece('wingL').vc); lid(segs.l, 0, 1, 0.1, piece('mid').vc); } if (segs.r){ lid(segs.r, 0, 1, L, piece('wingR').vc); lid(segs.r, 0, -1, 0.1, piece('mid').vc); }
    const list = Object.keys(P).map(n => loose(n, P[n], n.startsWith('fin')));
    for (const s of [1, -1]){ const w = wheelSoup(liner ? 0.62 : 0.42), q = w.a; for (let i = 0; i < w.n; i += W){ q[i] += s * (liner ? 2.6 : 1.3); q[i + 1] += liner ? 0.7 : -0.9; q[i + 2] += liner ? -0.8 : -1.3; } list.push(loose('wheel', { vc: w }, true)); }
    return list;
  }
  // a group round its own middle; ch: the soups by material
  function loose(name, ch, side){
    const g = new THREE.Group(), box = new THREE.Box3(), b = new THREE.Box3(), geo = []; g.visible = false; g.userData.dynamic = true;
    for (const k of ['skin', 'fin', 'acc', 'vc']) if (ch[k] && ch[k].n){ const q = geoOf(ch[k], k === 'vc' ? PNC : PNU); q.computeBoundingBox(); box.union(b.copy(q.boundingBox)); geo.push([k, q]); }
    const at = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()); for (const [k, q] of geo){ q.translate(-at.x, -at.y, -at.z); q.computeBoundingSphere(); const m = new THREE.Mesh(q, k === 'vc' ? vcMat() : null); m.userData.ch = k; m.castShadow = true; m.receiveShadow = true; g.add(m); }
    return { name, g, at, side, low: (side ? size.x : size.y) / 2, big: size.length() / 2, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, t: 0, life: 0, gy: 0, look: 0, rest: 0, wet: false, fire: 0, ft: 0 };
  }
  const wearPaint = (list, pl) => { const ud = pl.mesh.userData, fuse = pl.acKind === 'liner' ? pl.mesh.children.find(o => o.isMesh && o.material.map) : null; for (const p of list) for (const m of p.g.children){ const k = m.userData.ch; if (k !== 'vc') m.material = fuse ? fuse.material : ud.mats[k]; } };
  const drop = list => { for (const p of list){ if (p.g.parent) p.g.parent.remove(p.g); for (const m of p.g.children) m.geometry.dispose(); } };

  /* ---- bent and broken parts ----
     set(dmg) moves the corners beyond the line: level 1 turned up round it, level 2 pulled together to nothing (and the lid shows) */
  function bendKit(pl){
    const liner = pl.acKind === 'liner', X = liner ? 9.2 : 3.6, Y = liner ? 7.5 : 1.25, ZT = liner ? -7 : -2, PX = liner ? 0 : 1.72, list = [], seg = [[], [], []], bits = [0, 1, 2].map(() => ({ skin: new Soup(), fin: new Soup(), acc: new Soup(), vc: new Soup() })), soot = [];
    for (const q of partsOf(pl, true)){ const o = q.o, src = o.geometry;
      if (o.isPoints){ const p = src.attributes.position, base = Float32Array.from(p.array), at = []; for (let i = 0; i < p.count; i++){ const x = base[i * 3], y = base[i * 3 + 1]; at.push(x > X ? 0 : x < -X ? 1 : -1); } if (at.some(k => k >= 0)){ const g = src.clone(); list.push({ o, src, g, dots: at, base }); } continue; }
      const lidOn = q.ch !== 'vc' || liner && src.attributes.position.count > 3000; let s = soupOf(o, q.M), l, r, t;
      [s, l] = cut(s, 0, X, lidOn ? seg[0] : null); [r, s] = cut(s, 0, -X, lidOn ? seg[1] : null); { const [a, b] = sift(s, (x, y, z) => z < ZT && y > Y - 1.4 && Math.abs(x) < (liner ? 0.6 : 3)); const [c, d] = cut(b, 1, Y, lidOn ? seg[2] : null); s = a.add(c); t = d; }
      const eng = liner && src.attributes.color && src.attributes.position.count > 700; if (!l.n && !r.n && !t.n && !eng) continue;
      const n0 = s.count, n1 = n0 + l.count, n2 = n1 + r.count, inv = q.M.clone().invert(); if (!q.o.material.isMeshBasicMaterial) [l, r, t].forEach((e, i) => { if (e.n) bits[i][q.ch].add(e); });
      s.add(l).add(r).add(t); const g = geoOf(s, Object.keys(src.attributes)), n = s.count; if (src.attributes.color && o.material.color){ const c = g.attributes.color.array, k = o.material.color; for (let i = 0; i < c.length; i += 3){ c[i] /= k.r || 1; c[i + 1] /= k.g || 1; c[i + 2] /= k.b || 1; } }
      // back into the mesh's own space
      const base = Float32Array.from(g.attributes.position.array), nor = g.attributes.normal ? Float32Array.from(g.attributes.normal.array) : null; list.push({ o, src, g, base, nor, inv, r: [n0, n1, n2, n], lv: [-1, -1, -1] });
      if (eng){ const c = g.attributes.color, a = [[], []]; for (let i = 0; i < n; i++){ const x = base[i * 3]; if ((Math.abs(x) - 4.78) ** 2 + (base[i * 3 + 1] - 1.43) ** 2 < 1.5 && base[i * 3 + 2] > -2.4 && base[i * 3 + 2] < 3.9) a[x > 0 ? 0 : 1].push(i); } soot.push({ c, base: Float32Array.from(c.array), a }); } }
    const half = (s, k) => { const o = []; for (let i = 0; i < s.length; i += 6) if (s[i] * k > 0) o.push(...s.slice(i, i + 6)); return o; };   // the jet has two fins: a lid for each
    const lids = [0, 1, 2].map(i => { const m = new THREE.Mesh(geoOf(i < 2 || liner ? lid(seg[i], i < 2 ? 0 : 1, i === 1 ? -1 : 1, liner ? 0.7 : 0.45) : lid(half(seg[2], 1), 1, 1, 0.45, lid(half(seg[2], -1), 1, 1, 0.45)), PNC), lidMat()); m.scale.setScalar(1 / pl.mesh.scale.x); m.visible = false; m.userData.pcLid = m.userData.dynamic = true; m.castShadow = true; return m; });
    const chips = bits.map((b, i) => { const p = loose(['tipL', 'tipR', 'top'][i], b, i === 2); return p; });
    const inner = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    let worn = null;
    // part 0, 1: the wing tips, 2: the tail. th: how far it is bent
    function shape(e, part, lv){
      if (e.lv[part] === lv) return; e.lv[part] = lv; const a = e.r[part], b = e.r[part + 1], P = e.g.attributes.position.array, N = e.nor && e.g.attributes.normal.array; if (a === b) return; nm.getNormalMatrix(e.inv);
      for (let i = a; i < b; i++){ let x = e.base[i * 3], y = e.base[i * 3 + 1], z = e.base[i * 3 + 2], nx = e.nor ? e.nor[i * 3] : 0, ny = e.nor ? e.nor[i * 3 + 1] : 0, nz = e.nor ? e.nor[i * 3 + 2] : 0;
        if (part < 2){ const s = part ? -1 : 1, d = x * s - X; if (lv === 2){ x = s * X; y = liner ? 2.7 : 0; z = liner ? -4 : -1.5; } else if (lv === 1){ const th = (liner ? 0.8 : 0.95) * Math.min(1, 0.45 + d * (liner ? 0.35 : 0.8)), y0 = liner ? 2.75 : 0, c = Math.cos(th), q = Math.sin(th), dy = y - y0; x = s * (X + d * c - dy * q); y = y0 + d * q + dy * c + Math.sin(z * 5) * 0.03; z -= d * 0.12; const m = nx * s; nx = s * (m * c - ny * q); ny = m * q + ny * c; } }
        else { const gone = lv === 2 && (liner || x > 0), px = PX * Math.sign(x || 1), d = y - Y; if (gone){ x = px; y = Y; z = liner ? -13 : -5; } else if (lv > 0){ const th = -0.75 * Math.min(1, 0.4 + d * (liner ? 0.4 : 0.9)), c = Math.cos(th), q = Math.sin(th), dx = x - px; x = px + dx * c - d * q; y = Y + dx * q + d * c; const m = nx; nx = m * c - ny * q; ny = m * q + ny * c; } }
        v.set(x, y, z).applyMatrix4(e.inv); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; if (N){ v.set(nx, ny, nz).applyMatrix3(nm).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; } }
      e.g.attributes.position.needsUpdate = true; if (N) e.g.attributes.normal.needsUpdate = true;
    }
    for (const e of list) if (!e.dots){ const n = e.r[0], P = e.g.attributes.position.array, N = e.nor && e.g.attributes.normal.array; nm.getNormalMatrix(e.inv); for (let i = 0; i < n; i++){ v.fromArray(e.base, i * 3).applyMatrix4(e.inv).toArray(P, i * 3); if (N) v.fromArray(e.nor, i * 3).applyMatrix3(nm).normalize().toArray(N, i * 3); } for (let k = 0; k < 3; k++) shape(e, k, 0); e.g.boundingSphere = e.src.boundingSphere; e.g.computeBoundingSphere(); }
    function set(q){ const D = q.dmg, L = D ? [D.wl, D.wr, D.tail] : [0, 0, 0]; if (worn !== q){ off(); worn = q; for (const e of list) e.o.geometry = e.g; q.mesh.add(...lids); }
      for (const e of list) if (e.dots){ const P = e.g.attributes.position.array; e.dots.forEach((k, i) => { const gone = k >= 0 && L[k] > 1; for (let j = 0; j < 3; j++) P[i * 3 + j] = gone ? 0 : e.base[i * 3 + j]; }); e.g.attributes.position.needsUpdate = true; } else for (let k = 0; k < 3; k++) shape(e, k, L[k]);
      lids.forEach((m, i) => { m.visible = L[i] > 0; }); for (const s of soot) [D ? D.el : 0, D ? D.er : 0].forEach((lv, k) => { const f = lv > 1 ? 0.22 : 1, c = s.c.array; for (const i of s.a[k]) for (let j = 0; j < 3; j++) c[i * 3 + j] = s.base[i * 3 + j] * f; s.c.needsUpdate = true; });
      const S = q.mesh.userData.strobe; if (S && !liner) S.scale.setScalar(L[2] > 0 ? 1e-3 : 1); }   // the jet's white lamps sit on its fin tips
    function off(){ if (!worn) return; for (const e of list) e.o.geometry = e.src; for (const m of lids) worn.mesh.remove(m); const S = worn.mesh.userData.strobe; if (S && !liner) S.scale.setScalar(1); worn = null; }
    return { mesh: pl.mesh, set, off, chips, get worn(){ return worn; }, end(){ off(); for (const e of list) e.g.dispose(); for (const m of lids) m.geometry.dispose(); drop(chips); } };
  }
  return { breakUp, wearPaint, drop, bendKit };
}
