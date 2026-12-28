// @ts-nocheck — same dense style as src/world/islands-planes
import { L as LG, game } from '@core';

/* ================= does a part of the plane touch something? =================
   A few points on the plane (nose, body, tail, wing tips, engines) are tested against the buildings, the island's boxes, the
   mountains, the hill and the other airliners. find() fills H with the most serious hit and never makes new objects. */
const RANK = { tipL: 1, tipR: 1, tail: 2, engL: 3, engR: 3, body: 4, nose: 5 };
const JET = [['nose', 0, 0, 7.2, 1], ['body', 0, 0, 0, 1.5], ['tail', 0, 0.9, -6.2, 1], ['tipL', 5.55, 0, -2.3, 0.4], ['tipR', -5.55, 0, -2.3, 0.4]];
const LINER = [['nose', 0, 3, 13.6, 1], ['body', 0, 3, 0, 1.2], ['tail', 0, 6, -13.6, 1], ['tipL', 12.4, 3, -4.6, 0.5], ['tipR', -12.4, 3, -4.6, 0.5], ['engL', 4.8, 1.4, 2, 1], ['engR', -4.8, 1.4, 2, 1]];
// airliners on the move never hurt you (one could roll into you on the runway): only the standing ones are solid
const MOVING = new Set(['app', 'roll', 'vacate', 'push', 'taxi', 'pivot', 'to', 'climb']);
export function hitKit(){
  const { grid, islandBoxes, skyCones, inHillBox, hillH } = LG, M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), near = [], others = [];
  const H = { part: '', x: 0, y: 0, z: 0, n: [0, 0, 0], s: 0, deep: 0, v: [0, 0, 0] };
  const take = (part, nx, ny, nz, deep) => { if (H.part && RANK[H.part] >= RANK[part]) return; H.part = part; H.x = P.x; H.y = P.y; H.z = P.z; H.n[0] = nx; H.n[1] = ny; H.n[2] = nz; H.deep = deep; H.s = Math.max(0, -(H.v[0] * nx + H.v[1] * ny + H.v[2] * nz)); };
  // which face of the box did the point come through? The one it crossed last
  function box(part, B, m){
    const v = H.v; let best = 1e9, k = 4, deep = 0; const face = (i, d, sp) => { const t = sp > 0.5 ? d / sp : 40 + d; if (t < best){ best = t; k = i; deep = d; } };
    face(0, P.x - B.x0 + m, v[0]); face(1, B.x1 + m - P.x, -v[0]); face(2, P.z - B.z0 + m, v[2]); face(3, B.z1 + m - P.z, -v[2]); face(4, B.h + 0.8 - P.y, -v[1]);
    take(part, k === 0 ? -1 : k === 1 ? 1 : 0, k === 4 ? 1 : 0, k === 2 ? -1 : k === 3 ? 1 : 0, deep);
  }
  // another airliner standing there: its body is a long tube, its wings a swept plank
  function plane(part, m){ const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), dx = P.x - m.position.x, dz = P.z - m.position.z, y = P.y - m.position.y, x = dx * c - dz * s, z = dx * s + dz * c, ax = Math.abs(x);
    if (y > 6 || y < -1) return; const tube = ax < 2.4 && Math.abs(z) < 14.5, wing = !tube && ax < 13 && y > 1 && y < 4.4 && z < 3.2 - ax * 0.55 && z > -3.6 - ax * 0.2; if (!tube && !wing) return;
    if (tube && Math.abs(z) < 13){ const q = Math.sign(x) || 1; take(part, q * c, 0, -q * s, 2.4 - ax); } else { const q = z > 0 || wing && H.v[0] * s + H.v[2] * c < 0 ? 1 : -1; take(part, q * s, 0, q * c, 1); } }
  const cells = (x, z, r) => { const f = q => Math.max(0, Math.min(11, Math.floor((q + 480) / 80))); if (x < -480 - r || x > 480 + r || z < -480 - r || z > 480 + r) return; for (let i = f(x - r); i <= f(x + r); i++) for (let j = f(z - r); j <= f(z + r); j++) for (const B of grid[i][j]) if (B.x0 < x + r && B.x1 > x - r && B.z0 < z + r && B.z1 > z - r) near.push(B); };
  function find(pl, dt, back){
    H.part = ''; const liner = pl.acKind === 'liner', R = (liner ? 16 : 9) + Math.abs(pl.v) * dt; if (Math.abs(pl.v) < 0.3 && pl.y < 0.05) return null;
    near.length = others.length = 0; let cone = false; for (const c of skyCones) if (pl.y < c.H && (pl.x - c.x) ** 2 + (pl.z - c.z) ** 2 < (c.R + R) ** 2) cone = true;
    const hill = pl.y < 260 && inHillBox(pl.x, pl.z);
    if (pl.y < 160){ cells(pl.x, pl.z, R); for (const B of islandBoxes) if (B.x0 < pl.x + R && B.x1 > pl.x - R && B.z0 < pl.z + R && B.z1 > pl.z - R && pl.y - 6 < B.h) near.push(B);
      if (LG.AC) for (const l of [LG.AC.parked, LG.AC.ai]) for (const q of l){ const m = q.mesh || q.m; if (m && m.visible && m !== pl.mesh && !q.taken && !MOVING.has(q.ph) && Math.abs(m.position.x - pl.x) < 32 && Math.abs(m.position.z - pl.z) < 32 && Math.abs(m.position.y - pl.y) < 9) others.push(m); } }
    if (!near.length && !others.length && !cone && !hill) return null;
    const cp = Math.cos(pl.p), v = H.v; v[0] = Math.sin(pl.h) * cp * pl.v; v[1] = liner ? pl.vy || 0 : Math.sin(pl.p) * pl.v - (pl.y > 0.05 ? Math.max(0, 62 - pl.v) * 0.5 : 0); v[2] = Math.cos(pl.h) * cp * pl.v;
    M.makeRotationFromEuler(E.set(-pl.p, pl.h, -pl.r)); const y0 = pl.y + (liner ? 0 : 1.3), D = pl.dmg;
    // a fast plane moves several metres a step, so half-way is tested too
    for (let k = Math.abs(pl.v) * dt > 3 ? 1 : 0; k >= 0; k--) for (const q of liner ? LINER : JET){
      const part = q[0], gone = D && (part === 'tipL' ? D.wl : part === 'tipR' ? D.wr : 0) > 1; P.set(gone ? q[1] * (liner ? 0.74 : 0.65) : q[1], q[2], q[3]).applyMatrix4(M); P.x += pl.x - v[0] * dt * 0.5 * k; P.y += y0 - v[1] * dt * 0.5 * k; P.z += pl.z - v[2] * dt * 0.5 * k; const m = q[4];
      for (const B of near) if (P.x > B.x0 - m && P.x < B.x1 + m && P.z > B.z0 - m && P.z < B.z1 + m && P.y - 0.8 < B.h) box(part, B, m);
      for (const o of others) plane(part, o);
      if (cone) for (const c of skyCones){ const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz) || 1, top = c.H * (1 - d / c.R) - 2; if (d < c.R && P.y - 0.8 < top){ const l = Math.hypot(c.H, c.R); take(part, dx / d * c.H / l, c.R / l, dz / d * c.H / l, 1); } }
      if (hill && inHillBox(P.x, P.z)){ const h = hillH(P.x, P.z); if (h > 1 && h > P.y + (part === 'body' ? 0 : 0.8)){ const nx = h - hillH(P.x + 3, P.z), nz = h - hillH(P.x, P.z + 3), l = Math.hypot(nx, 3, nz); take(part, nx / l, 3 / l, nz / l, h - P.y); } }
    }
    return H.part ? H : null;
  }
  return { find, H };
}
