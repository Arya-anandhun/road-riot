// @ts-nocheck — same style as ./index.ts
/* ================= the body of the Storm Hawk X-9 =================
   The body is drawn like a landscape: top(x, z) says how high the skin is above each point, bot(x, z) how low it hangs
   below. The two meet in a sharp edge (the chine) that runs from the nose, over the intakes, to the wings. Because it is
   all one smooth landscape, the canopy, the back and the two engine humps flow into each other without seams.
   z is forward, y up, everything in metres. */
const { min, max, abs, sqrt, cos, PI } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// a smooth line through [z, value] points (z going down); it never swings past the points
function curve(P){
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => { if (z >= P[0][0]) return P[0][1]; if (z <= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] > z) i++; const h = P[i + 1][0] - P[i][0], t = (z - P[i][0]) / h, u = 1 - t; return P[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + P[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u; };
}
// the larger of two heights, with a soft fillet of size k where they meet
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; }, smin = (a, b, k) => -smax(-a, -b, k);

export const ENGX = 0.68, TAILZ = -6.75;   // the engines' middle, and where the skin ends and the nozzles begin
const edgeY = curve([[8, -0.1], [7, -0.07], [5, 0], [3, 0.06], [1, 0.08], [-4, 0.06], [-7, 0.03]]);
// front half: half width, height and depth
const foreW = curve([[7.98, 0.012], [7.6, 0.14], [7, 0.3], [6, 0.52], [5, 0.72], [4, 0.88], [3, 0.98], [2, 1.02]]);
const foreT = curve([[7.98, -0.09], [7.6, 0.0], [7, 0.12], [6, 0.31], [5, 0.46], [4, 0.54], [3, 0.58], [2, 0.6]]);
const foreB = curve([[7.98, -0.11], [7.6, -0.2], [7, -0.29], [6, -0.43], [5, -0.54], [4, -0.62], [3, -0.68], [2, -0.7]]);
// canopy and spine: half width and top height
const humpW = curve([[5.95, 0.05], [5.6, 0.22], [5.1, 0.36], [4.5, 0.46], [3.9, 0.515], [3.2, 0.54], [2.7, 0.55], [1.5, 0.6], [0, 0.66], [-2, 0.62], [-5, 0.4]]);
const humpT = curve([[5.95, 0.3], [5.6, 0.44], [5.1, 0.6], [4.5, 0.745], [3.9, 0.83], [3.3, 0.865], [2.7, 0.865], [1.7, 0.855], [0, 0.81], [-1.5, 0.73], [-3, 0.58], [-5, 0.3], [-6.7, 0.0]]), HB = 0.2;
// rear half: half width, height of the flat back, depth of the belly, slope of the sides, and the engine humps
export const aftW = curve([[3.2, 1.82], [2, 1.86], [0, 1.86], [-2, 1.82], [-4, 1.7], [-5.5, 1.5], [-6.75, 1.31]]);
const aftT = curve([[3.2, 0.56], [2, 0.6], [0, 0.58], [-2, 0.5], [-4, 0.38], [-5.5, 0.24], [-6.75, 0.08]]), aftD = curve([[3.2, 0.74], [1, 0.78], [-1, 0.77], [-3, 0.68], [-5, 0.42], [-6.75, 0.08]]), aftS = curve([[3.2, 1.7], [0, 1.5], [-4, 0.9], [-6.75, 0.3]]);
const engT = curve([[2.4, 0.2], [1.2, 0.46], [0, 0.66], [-1.6, 0.77], [-3.5, 0.76], [-5.2, 0.68], [-6.75, 0.592]]), engB = curve([[1, 0.3], [-1, 0.64], [-3.5, 0.72], [-5.2, 0.67], [-6.75, 0.592]]), engW = curve([[2.4, 0.5], [0, 0.66], [-3, 0.68], [-5, 0.64], [-6.75, 0.592]]), engX = curve([[2, 0.86], [0, 0.8], [-3, 0.72], [-6, ENGX]]);

const round = s => s < 0.92 ? sqrt(1 - s * s) : 0.3919 - 2.347 * (s - 0.92);   // a half circle whose sides run on downwards
const flare = s => 0.7 * (1 - s ** 1.9) + 0.15 * (1 + cos(PI * s));             // a nose section: round on top, flattening to a sharp edge
const foreTop = (x, z) => { const c = edgeY(z); return c + (foreT(z) - c) * flare(min(1, abs(x) / foreW(z))); };
const foreBot = (x, z) => { const c = edgeY(z); return c + (foreB(z) - c) * (1 - min(1, abs(x) / foreW(z)) ** 2.3); };
const spine = (x, z) => HB + max(0.03, humpT(z) - HB) * round(abs(x) / humpW(z));
const eng = (x, z, h) => h * round(abs(abs(x) - engX(z)) / engW(z));
// how much of the rear shape is there: all of it outside the intakes' inner edge, growing smoothly behind the cockpit
const grown = (a, z, z0) => max(step(0.8, 0.96, a), step(0, 1.5, z0 - z));
export function top(x, z){
  const a = abs(x), g = grown(a, z, 2.75), k = mix(0.05, 0.24, step(-6.7, -5, z)), c = edgeY(z), F = z > 2 ? smax(foreTop(x, z), spine(x, z), 0.16) : -9; if (g <= 0) return F;
  let y = c + (aftT(z) - c) * (1 - min(1, a / aftW(z)) ** 2.5); if (z > 0) y = smax(y, z > 2 ? F : foreTop(x, z) * step(0, 1, z), 0.1);
  y = smax(smax(y, eng(x, z, engT(z)), k), z > -6.6 ? spine(x, z) : -9, k); return z > 2 ? mix(F, y, g) : y;
}
export function bot(x, z){
  const a = abs(x), g = grown(a, z, 2.3), c = edgeY(z), F = foreBot(x, z); if (g <= 0) return F;
  const k = mix(0.05, 0.2, step(-6.7, -5, z)), D = smin(aftD(z), aftS(z) * (aftW(z) - a), 0.09), y = smax(D, z < 1 ? eng(x, z, engB(z)) : -9, k); return mix(F, c - y, g);
}

export function bodyShapes(HI){
  const E = 0.012;
  /* a sheet of skin: s across (-1..1), t front to back. Y is the height, W the half width, zA and zB where it starts and ends */
  function sheet(S, rows, zA, zB, W, Y, up, uv, off = 0, inset = 0){
    const pos = [], nor = [], tx = [], idx = [], M = S.length;
    for (let j = 0; j <= rows; j++) for (const s of S){
      const z = mix(zA(s), zB(s), j / rows), w = W(z) - inset, x = s * w, x1 = min(w - 1e-3, x + E), x0 = max(1e-3 - w, x - E), f = q => (Y(x, z + q) - Y(x, z - q)) / (2 * q);
      const dx = (Y(x1, z) - Y(x0, z)) / max(1e-4, x1 - x0), dz = f(E), l = (up ? 1 : -1) / sqrt(dx * dx + dz * dz + 1);
      pos.push(x, Y(x, z) + off, z); nor.push(-dx * l, l, -dz * l); tx.push(...uv(x, z));
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < M - 1; i++){ const a = j * M + i, b = a + 1, c = a + M, d = c + 1; up ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
    return geo(pos, nor, tx, idx);
  }
  const geo = (p, n, t, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); if (i) g.setIndex(i); return g; };
  const upUV = (x, z) => [x / 16 + 0.5, z / 16 + 0.5], downUV = (x, z) => [(-5.85 - abs(x)) / 16 + 0.5, z / 16 + 0.5];   // the belly has its own strip of the picture
  const span = n => Array.from({ length: n * 2 + 1 }, (_, i) => i / n - 1), SF = span(HI ? 20 : 11), SA = span(HI ? 50 : 26), A = s => abs(s) * 1.82;
  // the front edge of the intakes leans forward towards the outside and back towards the bottom
  const zTop = s => 2.72 + max(0, A(s) - 0.93) * 0.7, zBot = s => 2.3 + max(0, A(s) - 0.7) * 0.93, end = () => TAILZ;
  // sill(z): how far out the glass meets the body. Under the glass the skin sinks, so the seat and the pilot sit in a real well
  const sill = z => { let x = 0; while (x < 0.7 && spine(x, z) > foreTop(x, z)) x += 0.005; return x; }, sills = new Map(), sillAt = z => { let v = sills.get(z); if (v === undefined) sills.set(z, v = sill(z)); return v; };
  const deck = (x, z) => foreTop(x, z) - (z < 2.7 || z > 5.5 ? 0 : 0.32 * step(0.06, 0.16, sillAt(z) - abs(x)) * (1 - step(4.9, 5.4, z)));
  const skins = [
    sheet(SF, HI ? 40 : 22, () => 7.98, () => 2.5, foreW, deck, true, upUV), sheet(SF, HI ? 40 : 22, () => 7.98, () => 1.6, foreW, foreBot, false, downUV),
    sheet(SA, HI ? 76 : 40, zTop, end, aftW, top, true, upUV), sheet(SA, HI ? 60 : 34, zBot, end, aftW, bot, false, downUV)];
  // intake: the lip, and the dark tunnel behind it
  const lip = [], T = 0.05, quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...b, ...d, ...c), dark = [];
  for (const q of [-1, 1]){
    const s = SA.filter(v => v * q >= 0.93 / 1.82).sort((a, b) => abs(a) - abs(b)), P = (v, Y, z, o, i) => { const x = v * (aftW(z) - i); return [x, Y(x * aftW(z) / (aftW(z) - i), z) + o, z]; };
    for (const [Y, zf, o] of [[top, zTop, -T], [bot, zBot, T]]) for (let i = 0; i < s.length - 1; i++){
      const a = s[i], b = s[i + 1], back = 1.1, R = z => [P(a, Y, z(a), o, T), P(b, Y, z(b), o, T)], [a1, b1] = R(v => zf(v) - 0.03), [a2, b2] = R(() => back);
      quad(lip, P(a, Y, zf(a), 0, 0), P(b, Y, zf(b), 0, 0), a1, b1); quad(dark, a1, b1, a2, b2);
      if (o < 0) quad(dark, a2, b2, P(a, bot, back, T, T), P(b, bot, back, T, T));
    }
  }
  const flat = (P, uv) => { const g = geo(P, new Array(P.length).fill(0), Array.from({ length: P.length / 3 }, (_, i) => uv(P[i * 3], P[i * 3 + 2])).flat()); g.computeVertexNormals(); return g; };
  // the wall between and beside the nozzles, with round holes for the engines
  const wall = [], hole = x => { const d = abs(abs(x) - ENGX) / 0.585; return d < 1 ? 0.585 * sqrt(1 - d * d) : 0; };
  for (let i = 0; i < SA.length - 1; i++){ const W = aftW(TAILZ), a = SA[i] * W, b = SA[i + 1] * W, z = TAILZ + 0.004, h = [hole(a), hole(b)]; quad(wall, [a, max(h[0], top(a, z)), z], [b, max(h[1], top(b, z)), z], [a, h[0], z], [b, h[1], z]); quad(wall, [a, -h[0], z], [b, -h[1], z], [a, min(-h[0], bot(a, z)), z], [b, min(-h[1], bot(b, z)), z]); }
  // the canopy follows the same curve as the spine behind it.
  const canopy = []; for (let i = 0; i <= 26; i++){ const z = 5.95 - i / 26 * 3.27; canopy.push({ z, y: HB, w: humpW(z), t: humpT(z) - HB, b: 0.02, n: 2 }); }
  return { skins, lip: flat(lip, upUV), dark: flat(dark, upUV), wall: flat(wall, upUV), canopy, sill, hump: z => ({ w: humpW(z), t: humpT(z) - HB, y: HB }) };
}
// a picture or a light strip laid on a curved surface: middle (cx, cz), size along x and z, turned by `turn`; uv: its place in the picture
export function onSkin(Y, cx, cz, w, l, uv = [0, 0, 1, 1], o = {}){
  const n = o.n || 6, pos = [], tx = [], idx = [], c = cos(o.turn || 0), q = Math.sin(o.turn || 0), up = o.down ? -1 : 1;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++){ const a = (i / n - 0.5) * w, b = (j / n - 0.5) * l, x = cx + a * c - b * q, z = cz + a * q + b * c; pos.push(x, Y(x, z) + up * (o.lift || 0.008), z); tx.push(mix(uv[0], uv[2], o.flip ? i / n : 1 - i / n), mix(uv[1], uv[3], j / n)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; up > 0 ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
