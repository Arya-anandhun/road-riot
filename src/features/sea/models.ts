// @ts-nocheck — boat models, built once from the kit
import { L as LG, game } from '@core';
import { Kit, addHull, deckSheet, gunwale, hullShape, innerWall, loft, mix } from './kit';

/* ================= the boats =================
   Jet ski, speedboat, a painted Chennai fishing boat and a 24 m yacht. z forward, y = 0 is the waterline. Each returns a
   Group; userData has the helm seat, the camera spot for the inside view and the moving parts (wheel, motors, flag). */
/** boots with ./index.ts (the name check in tests/unit reads this) */
export const slot = '705-sea';

let M = null;
export function boatMats(){
  if (M) return M;
  const phys = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMap: game.envMap, envMapIntensity: 0.9 }, o));
  M = { paint: phys({}), matte: new THREE.MeshLambertMaterial({ vertexColors: true }),
    chrome: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.16, envMap: game.envMap, envMapIntensity: 1.4 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.06, envMap: game.envMap, envMapIntensity: 1.5, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.08, envMap: game.envMap, envMapIntensity: 1.5 }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  return M;
}
const TEAK = (x, y, z) => { const k = Math.floor(x / 0.09 + 500); return k % 2 ? 0xb58350 : 0xa87646; };
function wheelMesh(r, mats){ const K = new Kit(); K.add('matte', new THREE.TorusGeometry(r, 0.022, 8, 28), 0x16161a); for (let k = 0; k < 3; k++){ const a = k / 3 * 6.283 + 0.5; K.box('chrome', r, 0.022, 0.014, 0xd8dce4, Math.cos(a) * r / 2, Math.sin(a) * r / 2, 0, 0, 0, a); } K.cyl('chrome', 0.05, 0.05, 0.04, 0xe8ecf2, 0, 0, 0, Math.PI / 2); return K.build(mats); }
function outboard(K, x, y, z, col, s = 1){
  K.add('paint', loft([{ z: -0.3 * s, w: 0.17 * s, t: 0.2 * s, b: 0.26 * s, n: 3.4 }, { z: -0.22 * s, w: 0.23 * s, t: 0.27 * s, b: 0.32 * s, n: 3.4 }, { z: 0.2 * s, w: 0.23 * s, t: 0.25 * s, b: 0.32 * s, n: 3.4 }, { z: 0.3 * s, w: 0.17 * s, t: 0.17 * s, b: 0.26 * s, n: 3.4 }], 20), (X, Y) => Y > 0.08 * s ? col : Y > 0.02 * s ? 0xdfe3e8 : 0x1b1d22, x, y + 0.62 * s, z - 0.18 * s);
  K.add('paint', loft([{ z: 0, w: 0.09 * s, t: 0.19 * s, b: 0.2 * s, n: 2.4 }, { z: 1.05 * s, w: 0.05 * s, t: 0.15 * s, b: 0.13 * s, n: 2.2 }], 14).rotateX(Math.PI / 2), 0x23262c, x, y + 0.36 * s, z - 0.2 * s);
  K.add('chrome', new THREE.TorusGeometry(0.13 * s, 0.03 * s, 6, 18), 0x9aa0a8, x, y - 0.62 * s, z - 0.4 * s); K.box('matte', 0.3 * s, 0.03 * s, 0.4 * s, 0x23262c, x, y - 0.4 * s, z - 0.26 * s); K.box('matte', 0.2 * s, 0.34 * s, 0.2 * s, 0x2a2d33, x, y + 0.2 * s, z + 0.05 * s);
}

export function makeJetSki(col = 0x18b6d9){
  const mats = boatMats(), K = new Kit(), dark = 0x15171c, S = addHull(K, 'paint', { L: 3.3, W: 1.18, H: 0.3, draft: 0.26, sheer: 0.55, sternW: 0.86, full: 0.4, rake: 0.05, flare: 0.5, transom: dark }, [[0.34, dark], [0.45, 0xf4f6f8], [1, col]], dark);
  K.both('matte', gunwale(S, 0, 0.93, 0.05, 0.06), 0x202329);
  // footwells and the back platform with rubber mats
  K.add('paint', deckSheet(S, 0, 0.62, -0.05, 0.02), (x, y, z) => Math.abs(x) > 0.2 || z < -1.0 ? 0x2b2f36 : col);
  for (let k = 0; k < 7; k++) K.box('matte', 0.9, 0.012, 0.035, 0x3d434c, 0, 0.275, -1.55 + k * 0.075);
  // the body: a long nose rising to the handlebars, then the saddle
  K.add('paint', loft([{ z: 1.56, y: 0.44, w: 0.05, t: 0.03, b: 0.06, n: 2.2 }, { z: 1.4, y: 0.44, w: 0.25, t: 0.09, b: 0.14, n: 2.4 }, { z: 1.05, y: 0.45, w: 0.42, t: 0.2, b: 0.2, n: 2.5 }, { z: 0.65, y: 0.48, w: 0.43, t: 0.32, b: 0.25, n: 2.5 }, { z: 0.35, y: 0.5, w: 0.33, t: 0.36, b: 0.28, n: 2.6 }, { z: 0.1, y: 0.5, w: 0.25, t: 0.24, b: 0.28, n: 3 }], 28), (x, y, z) => y > 0.7 ? 0x1b1e24 : y > 0.6 && z > 0.5 ? 0xf4f6f8 : Math.abs(x) > 0.3 && y < 0.44 ? dark : col);
  K.add('paint', loft([{ z: 0.2, y: 0.4, w: 0.24, t: 0.2, b: 0.2, n: 3 }, { z: -0.6, y: 0.4, w: 0.26, t: 0.18, b: 0.2, n: 3 }, { z: -1.05, y: 0.38, w: 0.22, t: 0.16, b: 0.18, n: 3 }], 22), (x, y) => y > 0.46 ? 0xf4f6f8 : col);
  K.add('matte', loft([{ z: 0.24, y: 0.62, w: 0.13, t: 0.1, b: 0.08, n: 2.6 }, { z: 0.02, y: 0.62, w: 0.18, t: 0.1, b: 0.1, n: 2.8 }, { z: -0.35, y: 0.6, w: 0.21, t: 0.09, b: 0.1, n: 3 }, { z: -0.48, y: 0.63, w: 0.21, t: 0.1, b: 0.12, n: 3 }, { z: -0.95, y: 0.64, w: 0.2, t: 0.09, b: 0.12, n: 3 }, { z: -1.06, y: 0.6, w: 0.15, t: 0.06, b: 0.1, n: 2.6 }], 24), (x, y, z) => Math.abs(z + 0.4) < 0.03 ? col : 0x17181c);
  K.add('glass', loft([{ z: 0.98, y: 0.62, w: 0.12, t: 0.05, b: 0.02, n: 2.2 }, { z: 0.78, y: 0.76, w: 0.22, t: 0.12, b: 0.03, n: 2.2 }, { z: 0.62, y: 0.86, w: 0.24, t: 0.14, b: 0.03, n: 2.2 }], 18, { capA: false, capB: false }), 0x20303a);
  K.tube('chrome', [[-0.18, 0.5, -1.08], [-0.17, 0.62, -1.3], [0.17, 0.62, -1.3], [0.18, 0.5, -1.08]], 0.018, 0xc8ced6);
  for (const s of [-1, 1]){ K.add('dark', loft([{ z: -0.02, w: 0.09, t: 0.05, b: 0.05, n: 3 }, { z: 0.05, w: 0.06, t: 0.03, b: 0.03, n: 2.4 }], 14), 0x8fa4b4, s * 0.45, 0.74, 0.72); K.tube('matte', [[s * 0.3, 0.62, 0.72], [s * 0.42, 0.72, 0.73]], 0.018, 0x17181c); K.ball('lamp', 0.05, 0xf6fbff, s * 0.2, 0.52, 1.38, 1.4, 0.6, 0.6); }
  K.cyl('matte', 0.12, 0.14, 0.2, 0x0c0d10, 0, -0.06, -1.7, Math.PI / 2);
  const g = K.build(mats), bar = new Kit();
  bar.tube('matte', [[-0.4, 0.05, -0.12], [-0.2, 0.07, -0.02], [0, 0.04, 0.02], [0.2, 0.07, -0.02], [0.4, 0.05, -0.12]], 0.02, 0x17181c, 7); for (const s of [-1, 1]) bar.cyl('matte', 0.028, 0.028, 0.15, 0x33363d, s * 0.36, 0.055, -0.095, 0, 0, Math.PI / 2 - s * 0.3); bar.soft('matte', 0.2, 0.09, 0.14, 0x22252b, 0, 0.06, 0.0); bar.box('lamp', 0.13, 0.002, 0.08, 0x59e0ff, 0, 0.108, -0.01);
  const b = bar.build(mats); b.position.set(0, 0.92, 0.34); g.add(b);
  g.userData = { helm: b, seat: [0, 0.71, -0.28], eye: [0, 1.52, -0.3], len: 3.3, wid: 1.18 }; return g;
}

export function makeSpeedboat(col = 0x1746a8){
  const mats = boatMats(), K = new Kit(), W = 0xf6f7f9, o = { L: 7.6, W: 2.5, H: 0.82, draft: 0.5, sheer: 0.34, sternW: 0.92, full: 0.42, rake: 0.1, flare: 0.42, transom: W }, S = addHull(K, 'paint', o, [[0.13, 0x14161c], [0.52, col], [0.6, 0xd9b45a], [1, W]], 0x7a1f1f, 34);
  K.both('chrome', gunwale(S, 0, 0.985, 0.03, 0.05, -0.06), 0xc9ced6);
  // foredeck, side decks, the open cockpit with a teak floor
  K.add('paint', deckSheet(S, 0.56, 0.985, 0, 0.01), W); K.both('paint', gunwale(S, 0, 0.6, 0.24, 0.05), W); K.both('paint', innerWall(S, 0, 0.57, 0.2, 0.24), 0xe9e7e0);
  K.add('matte', deckSheet(S, 0, 0.6, 0, 0.2, 40, 0.2), TEAK); K.box('paint', 1.95, 0.78, 0.06, W, 0, 0.58, 0.55); K.box('paint', 2.1, 0.7, 0.08, W, 0, 0.55, -3.72);
  K.add('matte', loft([{ z: 1.35, y: 0.93, w: 0.62, t: 0.11, b: 0.02, n: 5 }, { z: 2.35, y: 1.0, w: 0.42, t: 0.11, b: 0.02, n: 4 }], 24), (x, y, z) => Math.abs(x) < 0.02 ? 0xbfa98a : 0xe8dcc6);   // sun pad on the bow
  // a wrap-round windscreen in a chrome frame
  const ws = []; for (let k = 0; k <= 16; k++){ const a = (k / 16 - 0.5) * 2.5; ws.push([Math.sin(a) * 1.02, 0.86, 0.35 + Math.cos(a) * 0.62]); }
  const R = [ws.map(p => [p[0], 0.9, p[2]]), ws.map(p => [p[0] * 0.93, 1.36, p[2] - 0.32])]; { const n = R[0].length, pos = [], idx = []; for (const r of R) for (const p of r) pos.push(...p); for (let j = 0; j < n - 1; j++) idx.push(j, j + 1, j + n + 1, j, j + n + 1, j + n); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); K.add('glass', g, 0x2a3c48); }
  K.tube('chrome', R[1], 0.018, 0xdfe4ea); K.tube('chrome', R[0], 0.014, 0xdfe4ea); for (const s of [-0.36, 0.36]) K.tube('chrome', [[s * 1.0, 0.9, 0.93], [s * 0.93, 1.36, 0.61]], 0.012, 0xdfe4ea);
  // dashboard, gauges, seats, the back bench and the engine hatch
  K.soft('paint', 1.9, 0.34, 0.4, 0x20242b, 0, 0.84, 0.42, -0.35); for (let k = 0; k < 4; k++){ K.cyl('chrome', 0.055, 0.055, 0.02, 0xd4d9e0, -0.24 - k * 0.13, 0.965, 0.235, 0.9); K.cyl('lamp', 0.044, 0.044, 0.024, 0x7fe9ff, -0.24 - k * 0.13, 0.967, 0.232, 0.9); }
  const cream = (x, y, z) => 0xefe6d6, seat = (x, z) => { K.cyl('chrome', 0.05, 0.09, 0.3, 0xc8ced6, x, 0.34, z); K.soft('matte', 0.52, 0.16, 0.5, 0xefe6d6, x, 0.55, z); K.soft('matte', 0.52, 0.5, 0.13, 0xefe6d6, x, 0.84, z - 0.27, -0.12); K.soft('matte', 0.1, 0.44, 0.14, col, x, 0.84, z - 0.262, -0.12); };
  seat(0.48, -0.35); seat(-0.48, -0.35); K.soft('matte', 1.75, 0.28, 0.6, 0xefe6d6, 0, 0.38, -2.2); K.soft('matte', 1.75, 0.42, 0.16, 0xefe6d6, 0, 0.72, -2.52, -0.15); K.soft('matte', 1.8, 0.2, 0.85, 0xf2eadb, 0, 0.82, -3.1);
  // rails, cleats, lights, a ski tower
  for (const s of [-1, 1]){ const P = []; for (let k = 0; k <= 6; k++){ const u = mix(0.62, 0.965, k / 6); P.push([s * Math.max(0.05, S.half(u) - 0.09), S.top(u) + 0.26 - (k === 0 ? 0.22 : 0), S.zAt(u, S.top(u))]); } K.tube('chrome', P, 0.017, 0xe2e7ed); for (let k = 1; k < 6; k += 2) K.cyl('chrome', 0.012, 0.012, 0.26, 0xe2e7ed, P[k][0], P[k][1] - 0.13, P[k][2]);
    K.tube('chrome', [[s * 1.02, 0.9, -1.1], [s * 0.98, 1.7, -1.35], [s * 0.72, 2.12, -1.5], [0, 2.18, -1.52]], 0.032, 0xdfe4ea, 8); K.tube('chrome', [[s * 1.02, 0.9, -1.75], [s * 0.9, 1.75, -1.55]], 0.024, 0xdfe4ea); K.box('chrome', 0.05, 0.04, 0.2, 0xd8dde4, s * 0.96, 0.89, -3.4); outboard(K, s * 0.42, 0.32, -4.0, 0xf2f4f7, 1.12); }
  K.ball('lamp', 0.05, 0xffffff, 0, 2.26, -1.52); K.ball('lamp', 0.04, 0xff3030, -0.16, 1.16, 3.5); K.ball('lamp', 0.04, 0x30ff70, 0.16, 1.16, 3.5);
  const g = K.build(mats), w = wheelMesh(0.17, mats); w.position.set(-0.48, 0.98, 0.17); w.rotation.x = -0.5; g.add(w);
  g.userData = { helm: w, seat: [-0.48, 0.64, -0.32], eye: [-0.48, 1.46, -0.28], len: 7.6, wid: 2.5, lamps: 1 }; return g;
}

/** a Chennai fishing boat: long and narrow with a high painted bow, plank seats, nets, crates and a loud little motor */
export function makeFisher(col = 0x1f78c8, second = 0xf2c21c){
  const mats = boatMats(), K = new Kit(), o = { L: 9.2, W: 2.2, H: 0.78, draft: 0.34, sheer: 1.15, sternUp: 0.18, sternW: 0.62, full: 0.46, rake: 0.13, flare: 0.5, box: 0.8, p: 2, q: 0.85, transom: col }, S = addHull(K, 'matte', o, [[0.12, 0x8c2a22], [0.62, col], [0.75, 0xf6f2e6], [0.88, second], [1, 0xd2382c]], 0x6a2a22, 34);
  K.both('matte', gunwale(S, 0, 0.99, 0.09, 0.08), 0xf2ead8); K.both('matte', innerWall(S, 0, 0.93, 0.12, 0.08, 22), 0x2f9aa8); K.add('matte', deckSheet(S, 0, 0.93, 0, 0.06, 40, 0.12), (x, y, z) => Math.floor(x / 0.16 + 90) % 2 ? 0x8a6a48 : 0x7c5e3e);
  K.add('matte', deckSheet(S, 0.8, 0.985, -0.1, 0.05), 0xb0885a); K.add('matte', deckSheet(S, 0, 0.1, -0.12, 0.05), 0xb0885a);
  for (const u of [0.24, 0.42, 0.6, 0.72]){ const w = S.at(u, 0.56) * 2 - 0.12; K.box('matte', w, 0.06, 0.3, 0xa77c4e, 0, 0.56, S.zAt(u, 0.5)); }
  for (let u = 0.12; u < 0.66; u += 0.085){ for (const s of [-1, 1]) K.box('matte', 0.05, 0.62, 0.07, 0x25808e, s * (S.at(u, 0.42) - 0.1), 0.42, S.zAt(u, 0.5), 0, 0, -s * 0.12); }   // ribs
  // painted eyes on the bow
  for (const s of [-1, 1]){ const u = 0.8, x = s * (S.at(u, 0.95) + 0.015), z = S.zAt(u, 0.95), t = s * (Math.PI / 2 - 0.42 * 1); K.add('matte', new THREE.CircleGeometry(0.17, 20), 0xffffff, x, 1.0, z, 0, t); K.add('matte', new THREE.CircleGeometry(0.09, 16), 0x111318, x + s * 0.012, 1.0, z + 0.006, 0, t); }
  // a heap of green net with floats, blue drum, fish crates, coiled rope, oars and a small flag
  for (let k = 0; k < 9; k++) K.ball('matte', 0.34 + (k % 3) * 0.07, [0x2f8f5a, 0x3aa56a, 0x277a4d][k % 3], -0.25 + (k * 0.37) % 0.6, 0.28 + (k % 2) * 0.12, 2.15 - k * 0.12, 1, 0.55, 1); for (let k = 0; k < 14; k++) K.ball('matte', 0.055, 0xff7a1f, Math.sin(k * 2.4) * 0.45, 0.5 + Math.cos(k * 3.1) * 0.06, 1.7 + Math.cos(k * 1.7) * 0.55);
  K.cyl('matte', 0.24, 0.24, 0.6, 0x1d5fb4, -0.5, 0.43, -2.3); for (const [x, y, z, c] of [[0.42, 0.26, -1.35, 0xe8572a], [0.42, 0.55, -1.35, 0x2a8fe0], [-0.42, 0.26, -1.4, 0xf0b51e]]){ K.box('matte', 0.62, 0.05, 0.44, c, x, y - 0.12, z); for (const [w, d, X, Z] of [[0.62, 0.03, 0, 0.21], [0.62, 0.03, 0, -0.21], [0.03, 0.44, 0.3, 0], [0.03, 0.44, -0.3, 0]]) K.box('matte', w, 0.24, d, c, x + X, y, z + Z); }
  K.add('matte', new THREE.TorusGeometry(0.22, 0.05, 6, 20).rotateX(Math.PI / 2), 0xd9c08a, 0.4, 0.2, 0.6); K.cyl('matte', 0.025, 0.025, 3.6, 0xc49a62, 0.5, 0.62, -0.2, Math.PI / 2); K.box('matte', 0.16, 0.03, 0.7, 0xc49a62, 0.5, 0.62, 1.7);
  outboard(K, 0, 0.42, -4.72, 0x2a2d33, 1); K.tube('matte', [[0, 1.12, -4.6], [0.05, 1.18, -4.1], [0.08, 1.12, -3.75]], 0.026, 0x17181c);
  K.cyl('matte', 0.03, 0.04, 2.6, 0xd8c8a0, 0, 2.0, 3.35); K.ball('lamp', 0.07, 0xffe0a0, 0, 3.32, 3.35);
  const g = K.build(mats), flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.46, 8, 1).translate(-0.4, 0, 0), new THREE.MeshLambertMaterial({ color: 0xff5a1f, side: THREE.DoubleSide })); flag.rotation.y = Math.PI / 2; flag.position.set(0, 2.95, 3.35); g.add(flag);
  g.userData = { seat: [0, 0.59, -3.3], eye: [0, 1.42, -3.2], len: 9.2, wid: 2.2, flag, fish: [0.42, 0.62, -1.35] }; return g;
}

/** a 24 m motor yacht with a walk-round main deck, a saloon behind dark glass, stairs and an open top deck */
export function makeYacht(){
  const mats = boatMats(), K = new Kit(), W = 0xf7f8fa, o = { L: 24, W: 5.8, H: 1.75, draft: 1.1, sheer: 0.5, sternW: 0.9, full: 0.44, rake: 0.09, flare: 0.4, transom: W, p: 2.5 }, S = addHull(K, 'paint', o, [[0.08, 0x11151c], [0.14, 0xc9ced6], [1, W]], 0x18222e, 40);
  const D = 1.45;   // main deck height
  K.add('matte', deckSheet(S, 0, 0.6, 0, 0.12, 60, D), TEAK); K.both('paint', innerWall(S, 0, 0.62, D, 0.13), W); K.both('paint', gunwale(S, 0, 0.985, 0.16, 0.08), W);
  K.add('matte', deckSheet(S, 0.6, 0.97, -0.28, 0.1, 40), TEAK); K.both('paint', innerWall(S, 0.6, 0.97, 1.55, 0.12), W); K.box('paint', 4.9, 0.32, 0.1, W, 0, 1.55, 2.4);
  // long dark windows in the hull
  for (const s of [-1, 1]) for (const [u0, u1] of [[0.32, 0.45], [0.48, 0.6]]){ const R = []; for (let k = 0; k <= 8; k++){ const u = mix(u0, u1, k / 8), z = S.zAt(u, 0.8); R.push([[s * (S.at(u, 0.72) + 0.015), 0.72, z], [s * (S.at(u, 1.12) + 0.015), 1.12, z]]); } const pos = [], idx = []; for (const r of R) for (const p of r) pos.push(...p); for (let i = 0; i < 8; i++){ const a = i * 2; if (s > 0) idx.push(a, a + 3, a + 1, a, a + 2, a + 3); else idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); K.add('dark', g, 0x1a2630); }
  // the saloon: rounded walls, one band of dark glass, the roof is the top deck
  const cab = (z0, z1, w, y, h, n, k, c, nose) => K.add(k, loft([{ z: z0, y, w, t: h, b: 0, n }, { z: mix(z0, z1, 0.72), y, w, t: h, b: 0, n }, { z: z1, y, w: w * nose, t: h * 0.55, b: 0, n }].map(s => Object.assign(s, { b: 0.01 })), 36), c);
  cab(-5.2, 5.6, 2.02, D, 2.3, 7, 'paint', W, 0.8); cab(-5.24, 4.9, 2.045, D + 0.75, 0.98, 9, 'dark', 0x16222c, 0.92);
  K.box('dark', 2.6, 1.95, 0.06, 0x16222c, 0, D + 0.98, -5.22); for (const x of [-1.32, -0.44, 0.44, 1.32]) K.box('chrome', 0.05, 1.95, 0.08, 0xd8dde4, x, D + 0.98, -5.23);
  K.box('paint', 5.3, 0.16, 9.6, W, 0, D + 2.36, -3.6); K.box('matte', 5.0, 0.03, 9.3, 0xb58350, 0, D + 2.455, -3.6); for (const s of [-1, 1]) for (const z of [-8.1, -6.4]) K.cyl('chrome', 0.06, 0.06, 2.3, 0xe2e7ed, s * 2.4, D + 1.15, z);
  // wheelhouse and windscreen on the top deck, radar arch, mast
  const T = D + 2.47; K.soft('paint', 3.2, 0.74, 0.9, (x, y) => y > 0.26 ? 0x1d2127 : W, 0, T + 0.38, 0.75); for (const x of [-0.5, 0.5]) K.box('lamp', 0.42, 0.24, 0.03, 0x3fb8d8, x, T + 0.86, 0.52, -0.5); K.add('glass', new THREE.CylinderGeometry(1.9, 2.05, 0.6, 28, 1, true, -1.15, 2.3), 0x24343f, 0, T + 1.18, -0.55); K.soft('matte', 0.62, 0.18, 0.6, 0xefe6d6, 0, T + 0.62, -0.55); K.soft('matte', 0.62, 0.65, 0.14, 0xefe6d6, 0, T + 0.95, -0.88); K.cyl('chrome', 0.06, 0.12, 0.6, 0xd8dde4, 0, T + 0.3, -0.55);
  for (const s of [-1, 1]) K.add('paint', loft([{ z: 0, w: 0.09, t: 0.5, b: 0.5, n: 3 }, { z: 2.1, w: 0.07, t: 0.34, b: 0.34, n: 3 }], 14).rotateX(-Math.PI / 2 - 0.28), W, s * 2.2, T, -4.3); K.soft('paint', 4.6, 0.16, 0.9, W, 0, T + 2.05, -4.9); K.cyl('paint', 0.42, 0.46, 0.34, W, -1.0, T + 2.3, -4.9); K.soft('paint', 1.5, 0.12, 0.16, W, 0.6, T + 2.42, -4.9, 0, 0.4); K.cyl('paint', 0.05, 0.07, 1.6, W, 0, T + 2.9, -4.9); K.ball('lamp', 0.08, 0xffffff, 0, T + 3.72, -4.9);
  // stairs from the back deck up to the top deck (right side)
  for (let k = 0; k < 10; k++) K.box('matte', 0.78, 0.05, 0.34, 0xb58350, 1.95, D + 0.24 + k * 0.24, -11.1 + k * 0.32); for (const s of [1.55, 2.36]) K.tube('chrome', [[s, D + 0.95, -11.2], [s, D + 3.4, -8.2]], 0.022, 0xe2e7ed);
  // sofas, tables, sun beds, a round whirlpool on the bow
  const sofa = (x, y, z, w, ry) => { K.soft('matte', w, 0.4, 0.8, 0xe9e0d0, x, y + 0.22, z, 0, ry); K.soft('matte', w, 0.5, 0.2, 0xdccfb8, x - Math.sin(ry) * 0.34, y + 0.56, z - Math.cos(ry) * 0.34, 0, ry); for (const p of [-0.3, 0.3]) K.soft('matte', 0.42, 0.3, 0.14, 0x1f6f9a, x + Math.cos(ry) * w * p, y + 0.56, z - Math.sin(ry) * w * p, -0.2, ry); };
  sofa(-0.6, D, -11.0, 3.2, 0); K.cyl('matte', 0.62, 0.62, 0.05, 0x7c5630, -0.4, D + 0.62, -9.7); K.cyl('chrome', 0.05, 0.2, 0.6, 0xd8dde4, -0.4, D + 0.3, -9.7);
  sofa(-1.7, T, -3.0, 3.2, Math.PI / 2); sofa(0.3, T, -7.6, 2.8, 0); for (const x of [-0.75, 0.75]){ K.soft('matte', 0.8, 0.2, 2.0, 0xe9e0d0, x, 1.86, 5.0 + 1.0); K.soft('matte', 0.8, 0.16, 0.5, 0x1f6f9a, x, 2.02, 5.25, 0.3); }
  K.add('paint', new THREE.CylinderGeometry(1.05, 1.1, 0.5, 32, 1, true), W, 0, 2.05, 8.2); K.add('paint', new THREE.TorusGeometry(1.02, 0.09, 8, 36).rotateX(Math.PI / 2), W, 0, 2.3, 8.2); K.cyl('lamp', 0.98, 0.98, 0.02, 0x58cfe0, 0, 2.2, 8.2, 0, 0, 0, 32);
  // steel rails all round, the swim platform and a ladder
  for (const s of [-1, 1]){ for (const h of [0.45, 0.85]){ const P = []; for (let k = 0; k <= 14; k++){ const u = mix(0.6, 0.965, k / 14); P.push([s * Math.max(0.06, S.half(u) - 0.1), S.top(u) + h, S.zAt(u, S.top(u))]); } K.tube('chrome', P, h > 0.6 ? 0.026 : 0.014, 0xe2e7ed); if (h > 0.6) for (let k = 0; k <= 14; k += 2) K.cyl('chrome', 0.018, 0.018, 0.85, 0xe2e7ed, P[k][0], P[k][1] - 0.42, P[k][2]); }
    for (const h of [0.5, 0.95]) K.tube('chrome', [[s * 2.5, T + h, 0.4], [s * 2.5, T + h, -8.2]], h > 0.6 ? 0.024 : 0.014, 0xe2e7ed); for (let z = 0.4; z > -8.4; z -= 1.43) K.cyl('chrome', 0.018, 0.018, 0.95, 0xe2e7ed, s * 2.5, T + 0.47, z); }
  for (const h of [0.5, 0.95]) K.tube('chrome', [[-2.5, T + h, -8.2], [1.45, T + h, -8.2]], h > 0.6 ? 0.024 : 0.014, 0xe2e7ed);
  K.box('matte', 4.8, 0.12, 1.5, 0xb58350, 0, 0.42, -12.7); K.box('paint', 5.0, 0.12, 1.6, W, 0, 0.32, -12.7); for (const x of [-0.25, 0.25]) K.tube('chrome', [[x, 0.9, -13.35], [x, 0.4, -13.55], [x, -0.7, -13.55]], 0.02, 0xe2e7ed);
  K.ball('lamp', 0.08, 0xff3030, -0.3, 3.0, 11.6); K.ball('lamp', 0.08, 0x30ff70, 0.3, 3.0, 11.6);
  const g = K.build(mats), w = wheelMesh(0.24, mats); w.position.set(0, T + 0.86, 0.14); w.rotation.x = -0.4; g.add(w);
  /* where you can walk: [x0, x1, z0, z1, height at z0, height at z1] in the boat's own space */
  const walk = [[-2.35, 2.35, -11.7, -5.35, D, D], [2.07, 2.5, -5.4, 2.4, D, D], [-2.5, -2.07, -5.4, 2.4, D, D], [1.6, 2.34, -11.3, -8.0, D, T], [-2.35, 2.35, -8.05, 0.15, T, T], [-1.9, 1.9, 5.3, 7.0, 1.62, 1.8], [-2.45, 2.45, 2.3, 5.4, D, 1.62], [-1.5, 1.5, 6.9, 9.6, 1.8, 1.95]];
  const solid = [[-2.2, 1.05, -11.5, -10.6, D], [-1.1, 0.3, -10.4, -9.1, D], [-2.1, 2.1, 2.2, 5.6, D], [-1.6, 1.6, 0.2, 1.2, T], [-2.2, -1.25, -4.6, -1.4, T], [-1.15, 1.75, -8.1, -7.2, T], [-1.15, 1.15, 5.0, 6.95, 1.7], [-1.15, 1.15, 7.05, 9.35, 1.8], [-0.35, 0.35, -0.95, -0.2, T]];
  g.userData = { helm: w, seat: [0, T + 0.72, -0.5], eye: [0, T + 1.72, -0.5], len: 25, wid: 5.8, walk, solid, start: [1.0, D, -7.4], helmAt: [0, T, -1.4], sternAt: [0, D, -11.6] }; return g;
}
export { hullShape };
