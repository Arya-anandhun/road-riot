// @ts-nocheck — same style as ./index.ts
import { L as LG, game } from '@core';
import { crease, planUV } from '../../vehicles/aircraft/shapes';

/* ================= slowing down: the air brake and reverse thrust =================
   Air brake: a big panel on the jet's back, hinged at the front, pushed up into the wind by a strut.
   Reverse thrust: two curved doors slide back from the rear body and close behind the engine, so the blast is turned
   round and blows forwards. Both lie flat on the skin when shut, and are only drawn while they are open, so the parked
   jets cost nothing extra. The shapes are made once and shared by every jet. */
export function brakeKit({ dark, black, alu }){
  const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;

  // a bent plate: out(u, v) and inn(u, v) give its two faces for u, v in 0..1. Returns [outside + edges, inside]
  function plate(nu, nv, out, inn){
    const face = (f, away) => {
      const pos = [], idx = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
      const p = k => V3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), mid = Math.floor(nv / 2) * W + Math.floor(nu / 2), n = p(mid + 1).sub(p(mid)).cross(p(mid + W).sub(p(mid)));
      const a = V3(...f(0.5, 0.5)).sub(V3(...away(0.5, 0.5))), turn = n.dot(a) < 0;   // which way round the triangles must go to face outwards
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const q = j * W + i; turn ? idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1) : idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); }
      return { pos, idx, turn };
    };
    const O = face(out, inn), I = face(inn, out), geo = F => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F.pos, 3)); g.setIndex(F.idx); return g; };
    const rim = [], quad = (a, b) => { const A = V3(...out(...a)), B = V3(...out(...b)), C = V3(...inn(...a)), D = V3(...inn(...b)); for (const q of O.turn ? [A, C, B, B, C, D] : [A, B, C, B, D, C]) rim.push(q.x, q.y, q.z); };
    for (let i = 0; i < nu; i++){ quad([(i + 1) / nu, 0], [i / nu, 0]); quad([i / nu, 1], [(i + 1) / nu, 1]); }
    for (let j = 0; j < nv; j++){ quad([0, j / nv], [0, (j + 1) / nv]); quad([1, (j + 1) / nv], [1, j / nv]); }
    const og = geo(O).toNonIndexed(), all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.Float32BufferAttribute([...og.attributes.position.array, ...rim], 3));
    return [planUV(crease(all, 40)), planUV(crease(geo(I), 40))];
  }

  /* ---- the panel on the back: it follows the curve of the jet's spine (the same numbers as spine in ./fighter.ts) ---- */
  const HZ = 1.7, EZ = -0.05, SP = [[2.2, 0.44, 0.44, 0.55], [1.0, 0.42, 0.37, 0.55], [-1.0, 0.36, 0.28, 0.52]];
  const spineY = (x, z) => { const i = z > 1 ? 0 : 1, [z0, w0, t0, y0] = SP[i], [z1, w1, t1, y1] = SP[i + 1], k = (z0 - z) / (z0 - z1); return lerp(y0, y1, k) + lerp(t0, t1, k) * Math.sqrt(Math.max(0, 1 - (x / lerp(w0, w1, k)) ** 2)); };
  const HY = spineY(0, HZ), on = (hw, off, inset = 0) => (u, v) => { const x = (u * 2 - 1) * hw, z = lerp(HZ - inset, EZ + inset, v); return [x, spineY(x, z) + off, z]; };
  const [panelOut, panelIn] = plate(8, 8, on(0.35, 0.022), on(0.35, -0.012)).map(g => g.translate(0, -HY, -HZ)), well = plate(8, 8, on(0.33, 0.01, 0.03), on(0.33, 0, 0.03))[0];

  // three stiffening ribs under it, bent along the same curve
  const panelRibs = [-0.45, -0.9, -1.35].map(z0 => { const f = off => (u, v) => { const x = (u * 2 - 1) * 0.31, z = HZ + z0 + (v - 0.5) * 0.05; return [x, spineY(x, z) + off, z]; }; return plate(8, 1, f(-0.05), f(-0.01))[0].translate(0, -HY, -HZ); });

  /* ---- a door: part of a tube round the engine. The rear edge is cut in a curve, so the two doors meet when they close ---- */
  const R = 0.64, ARC = 0.9, LEN = 1.25, TILT = 0.89, CUT = R * Math.cos(TILT) / Math.sin(TILT);
  const shell = r => (u, v) => { const a = (u * 2 - 1) * ARC, back = -LEN / 2 + CUT * (1 - Math.cos(a)); return [Math.sin(a) * r, Math.cos(a) * r - R, lerp(LEN / 2, back, v)]; };
  const [doorOut, doorIn] = plate(12, 4, shell(R + 0.02), shell(R - 0.02));
  const rib = new THREE.TorusGeometry(R - 0.03, 0.014, 6, 14, ARC * 1.8).rotateZ(PI / 2 - ARC * 0.9).translate(0, -R, 0), rod = new THREE.BoxGeometry(1, 1, 1), tubeG = new THREE.CylinderGeometry(1, 1, 1, 10);
  const SHUT = { y: 0.62, z: -6.12 }, OPEN = { y: 0.62 * Math.sin(TILT), z: -8.72 };
  planUV(doorOut.translate(0, 0, SHUT.z)).translate(0, 0, -SHUT.z);   // the skin's lines run on across the shut door

  function make(g, skin, acc){
    const mesh = (geo, mat, par) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
    const air = new THREE.Group(), panel = new THREE.Group(); panel.position.set(0, HY, HZ); air.add(panel); mesh(panelOut, skin, panel); mesh(panelIn, acc, panel); mesh(well, black, air);
    for (const q of panelRibs) mesh(q, alu, panel);
    const ram = mesh(tubeG, alu, air), ramCase = mesh(tubeG, dark, air); air.visible = false; g.add(air);
    const rev = new THREE.Group(), doors = [1, -1].map(s => { const f = new THREE.Group(), d = new THREE.Group(); f.rotation.z = s > 0 ? 0 : PI; f.add(d); rev.add(f); mesh(doorOut, skin, d); mesh(doorIn, dark, d); for (const z of [-0.25, 0.15, 0.5]) mesh(rib, alu, d).position.z = z;
      return { d, arms: [-1, 1].map(x => ({ x, m: mesh(rod, alu, f) })) }; });
    rev.visible = false; g.add(rev); return { air, panel, ram, ramCase, rev, doors };
  }
  // stretch a bar between two points
  const _a = V3(0, 0, 0), _b = V3(0, 0, 0), _d = V3(0, 0, 0), UP = V3(0, 1, 0);
  const span = (m, a, b, wx, wz) => { _d.subVectors(b, a); const L = _d.length() || 1e-3; m.position.copy(a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(L)); m.scale.set(wx, L, wz); };
  const smooth = t => t * t * (3 - 2 * t);
  // brk and rev: how far each one is open, 0..1. shiver: the wind shakes the panel
  function pose(B, brk, rev, shiver){
    if (B.air.visible = brk > 0.005){
      const a = smooth(brk) * 1.0 + shiver; B.panel.rotation.x = a;
      _a.set(0, 0.62, 0.35); const y = -0.05, z = -1.02; _b.set(0, HY + y * Math.cos(a) - z * Math.sin(a), HZ + y * Math.sin(a) + z * Math.cos(a)); span(B.ram, _a, _b, 0.022, 0.022);
      _b.lerp(_a, 0.45); span(B.ramCase, _a, _b, 0.036, 0.036);
    }
    if (B.rev.visible = rev > 0.005){
      const k = smooth(rev), t = smooth(Math.max(0, Math.min(1, (rev - 0.35) / 0.65)));   // slide back first, then swing shut
      const y = lerp(SHUT.y, OPEN.y, k) + Math.sin(k * PI) * 0.3, z = lerp(SHUT.z, OPEN.z, k);
      for (const D of B.doors){ D.d.position.set(0, y, z); D.d.rotation.x = -t * TILT; for (const A of D.arms){ _a.set(A.x * 0.51, 0.3, -6.65); _b.set(A.x * 0.47, y - 0.2, z + 0.05); span(A.m, _a, _b, 0.03, 0.07); } }
    }
  }
  return { make, pose };
}

/* The blast blown forwards over the runway: dust when it is dry, spray when it is wet.
   at: where it leaves the engines ([[x across, z along], ...] from the middle of the plane), v: the plane's speed, k: how hard 0..1 */
let owed = 0;
export function reverseBlast(P, at, v, k, dt){
  const PX = LG.PX; if (!PX || k < 0.15) return;
  const s = Math.sin(P.h), c = Math.cos(P.h), wet = Math.max(game.roadWet || 0, game.rainI || 0) > 0.25, lit = 1 - (game.darkness || 0) * 0.78, r = () => Math.random() - 0.5;
  owed = Math.min(8, owed + dt * k * (LG.GFX_HIGH ? 60 : 28));
  for (; owed >= 1; owed--){
    const [ax, az] = at[Math.floor(Math.random() * at.length)], side = Math.sign(ax || r()), x = P.x + c * ax + s * az + r() * 0.8, z = P.z - s * ax + c * az + r() * 0.8;
    const f = v * 0.3 + 9 + Math.random() * 9, o = side * (2 + Math.random() * 7), vx = s * f + c * o, vz = c * f - s * o;
    if (wet) PX.emit(x, 0.35, z, vx, 1.6 + Math.random() * 2.6, vz, 0.9 + Math.random() * 0.5, 0.5, 3.4, 0.86 * lit, 0.91 * lit, 0.96 * lit, 0.34, -3.5, 1.5);
    else PX.emit(x, 0.3, z, vx, 0.5 + Math.random() * 1.3, vz, 1.1 + Math.random() * 0.8, 0.6, 4.2, 0.74 * lit, 0.68 * lit, 0.59 * lit, 0.26, 0.5, 1.7);
  }
}
