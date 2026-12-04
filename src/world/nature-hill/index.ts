// @ts-nocheck — converted from src/legacy/040-trees-nature-sea-view-hill.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, GROUND_FNS, RAISED_TESTS, clamp, game, lerp, rand } from '@core';

/** boots exactly where src/legacy/040-trees-nature-sea-view-hill.js used to run (src/modules/index.ts) */
export const slot = '040-trees-nature-sea-view-hill';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly TREE: any;
    readonly windU: any;
    addSway: any;
    readonly HILL_C: any;
    readonly HILL_HALF: any;
    readonly hillRoad: any;
    readonly HILL_TOP: any;
    readonly hillPath: any;
    readonly inHillBox: any;
    roadNear: any;
    hillH: any;
    readonly raisedAt: any;
    groundAt: any;
    readonly fadeParts: any;
    updateFade: any;
  }
}

export function init(): void {
  const { mergeGeos, inBuilding, mergeColored, paintGeo, makeLabel, GFX_HIGH, renderer, scene, camera, dyn, ROADS,
    parks, stationPark } = LG;
  provide({ get TREE(){ return TREE; }, get windU(){ return windU; }, addSway, get HILL_C(){ return HILL_C; },
    get HILL_HALF(){ return HILL_HALF; }, get hillRoad(){ return hillRoad; }, get HILL_TOP(){ return HILL_TOP; },
    get hillPath(){ return hillPath; }, get inHillBox(){ return inHillBox; }, roadNear, hillH,
    get raisedAt(){ return raisedAt; }, groundAt, get fadeParts(){ return fadeParts; }, updateFade });
  /* ================= trees: cherry blossoms & palms ================= */
  // tree models: bent, ringed palm trunks with arching fronds; fluffy many-blob cherry canopies
  const TREE = (() => {
    const trunk = new THREE.CylinderGeometry(0.2, 0.36, 11, 8, 16); trunk.translate(0, 5.5, 0);
    const p = trunk.attributes.position;
    for (let i = 0; i < p.count; i++){ const y = p.getY(i), t = y / 11, ring = 1 + 0.09 * Math.max(0, Math.sin(y * 7)); p.setX(i, p.getX(i) * ring + 1.4 * t * t); p.setZ(i, p.getZ(i) * ring); }
    trunk.computeVertexNormals();
    const nuts = [];
    for (let k = 0; k < 4; k++){ const s = new THREE.SphereGeometry(0.22, 8, 6); s.translate(1.4 + Math.cos(k * 1.6) * 0.3, 10.75, Math.sin(k * 1.6) * 0.3); nuts.push(s); }
    const palmTrunk = mergeGeos([trunk, ...nuts]);
    // each frond: a folded strip that arcs up from the crown, then droops, tapering to a point
    const pos = [], N = 10, top = new THREE.Vector3(1.4, 11, 0);
    for (let k = 0; k < 10; k++){
      const a = k / 10 * Math.PI * 2 + (k % 2) * 0.2, L = 4.6 + (k % 3) * 0.5, lift = 1.2 + (k % 2) * 0.7, ca = Math.cos(a), sa = Math.sin(a);
      const row = j => { const t = j / N, r = t * L, y = lift * t - (lift + 2.2) * t * t, w = 0.75 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)), 0.8) + 0.02;
        const cx = top.x + ca * r, cz = top.z + sa * r, cy = top.y + y;
        return [[cx - sa * w, cy - 0.12, cz + ca * w], [cx, cy + 0.12, cz], [cx + sa * w, cy - 0.12, cz - ca * w]]; };
      for (let j = 0; j < N; j++){ const A = row(j), B = row(j + 1);
        for (const [p0, p1, p2] of [[A[0], B[0], A[1]], [A[1], B[0], B[1]], [A[1], B[1], A[2]], [A[2], B[1], B[2]]]) pos.push(...p0, ...p1, ...p2); }
    }
    const palmFrond = new THREE.BufferGeometry(); palmFrond.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); palmFrond.computeVertexNormals();
    const ct = new THREE.CylinderGeometry(0.28, 0.5, 4.5, 8); ct.translate(0, 2.25, 0);
    const br = []; for (const [a, l] of [[0.7, 2.6], [-0.8, 2.2], [2.4, 2.0]]){ const b = new THREE.CylinderGeometry(0.1, 0.2, l, 6); b.translate(0, l / 2, 0); b.rotateZ(0.7); b.rotateY(a); b.translate(0, 3.6, 0); br.push(b); }
    const cherryTrunk = mergeGeos([ct, ...br]);
    const blobs = [];
    for (const [x, y, z, r] of [[0, 6.2, 0, 2.6], [1.8, 5.6, 0.9, 2.0], [-1.7, 5.7, -0.6, 2.1], [0.4, 5.4, -1.9, 1.9], [-0.5, 5.3, 1.9, 1.9], [0.6, 7.6, 0.3, 1.7], [-1.2, 7.0, 0.9, 1.4]]){
      const b = new THREE.IcosahedronGeometry(r, 1), bp = b.attributes.position;
      for (let i = 0; i < bp.count; i++){ const k = 1 + (Math.sin(bp.getX(i) * 3.1 + bp.getY(i) * 2.3) * Math.cos(bp.getZ(i) * 2.7)) * 0.16; bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k * 0.85, bp.getZ(i) * k); }
      b.translate(x, y, z); blobs.push(b);
    }
    const cherryA = mergeGeos(blobs);
    return { palmTrunk, palmFrond, cherryTrunk, cherryA };
  })();
  {
    const cherry = [], palms = [];
    for (const p of parks){
      if (p === stationPark) continue;
      const n = p.sak ? 14 : 9;
      for (let k = 0; k < n; k++){
        let x, z; do { x = p.x0 + 4 + rand() * (p.S - 8); z = p.z0 + 4 + rand() * (p.S - 8); } while (p.sak && Math.abs(x - (p.x0 + p.S / 2)) < 9 && Math.abs(z - (p.z0 + p.S / 2)) < 9);
        (p.sak ? cherry : palms).push([x, z]);
      }
    }
    // sidewalk trees: cherry blossoms in the west, palms along the beach side
    for (const c of ROADS){ for (let s = -470; s <= 470; s += 16){
      const near = ROADS.some(r => Math.abs(r - s) < 14); if (near) continue;
      if (c < -150){ if (rand() < .7) cherry.push([c + (rand() < .5 ? -10.5 : 10.5), s]); }
      else if (c >= 400 && rand() < .5) palms.push([c - 10.5, s]);
    }}
    for (let z = -490; z <= 490; z += 18) palms.push([496 + rand() * 3, z + rand() * 6]);
    for (let z = -480; z <= 480; z += 24) palms.push([545 + rand() * 14, z + rand() * 10]);
    // Flamingo Bay: palms line both sides of every street
    const clearOfJunction = s => !ROADS.some(r => Math.abs(r - s) < 14);
    for (const c of ROADS) for (let s = 336; s <= 470; s += 14) if (clearOfJunction(s)) palms.push([s + Math.random() * 2, c - 10.8], [s + Math.random() * 2, c + 10.8]);
    for (let s = -470; s <= 470; s += 14) if (clearOfJunction(s)) for (const x of [330.8, 410.8]) palms.push([x, s + Math.random() * 2]);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    // palms
    const pt = new THREE.InstancedMesh(TREE.palmTrunk, new THREE.MeshLambertMaterial({ color: 0xffffff }), palms.length);
    const pf = new THREE.InstancedMesh(TREE.palmFrond, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), palms.length);
    palms.forEach(([x, z], i) => { const k = 0.8 + rand() * 0.6; q.setFromEuler(new THREE.Euler((rand() - .5) * .2, rand() * 6, (rand() - .5) * .2)); sc.set(k, k * (0.9 + Math.random() * 0.35), k); M.compose(v.set(x, 0, z), q, sc); pt.setMatrixAt(i, M); pf.setMatrixAt(i, M);
      col.setHSL(0.07, 0.25, 0.32 + Math.random() * 0.1); pt.setColorAt(i, col); col.setHSL(0.27 + Math.random() * 0.08, 0.45 + Math.random() * 0.2, 0.26 + Math.random() * 0.08); pf.setColorAt(i, col); });
    pt.castShadow = pf.castShadow = GFX_HIGH;
    scene.add(pt, pf);
    // cherry
    const ct = new THREE.InstancedMesh(TREE.cherryTrunk, new THREE.MeshLambertMaterial({ color: 0x4a2c34 }), cherry.length);
    const ca = new THREE.InstancedMesh(TREE.cherryA, new THREE.MeshLambertMaterial({ color: 0xffffff }), cherry.length);
    cherry.forEach(([x, z], i) => { const k = 0.8 + rand() * 0.5; q.setFromEuler(new THREE.Euler(0, rand() * 6, 0)); sc.set(k, k, k); M.compose(v.set(x, 0, z), q, sc); ct.setMatrixAt(i, M); ca.setMatrixAt(i, M);
      if (rand() < 0.65) col.setHSL(0.02 + rand() * 0.04, 0.85, 0.5 + rand() * 0.08); else col.setHSL(0.27 + rand() * 0.06, 0.5, 0.27 + rand() * 0.08); ca.setColorAt(i, col); });
    ct.castShadow = ca.castShadow = GFX_HIGH;
    scene.add(ct, ca);
    if (GFX_HIGH){ addSway(pf.material, 0.045, 9.5); addSway(ca.material, 0.03, 2.5); }
  }
  /* ================= nature detail (High graphics) ================= */
  // leaves and grass sway in the wind: a little on calm days, a lot in a monsoon storm
  const windU = { uTime: { value: 0 }, uWind: { value: 0.6 } };
  function addSway(mat, k, base){
    mat.onBeforeCompile = sh => { sh.uniforms.uSwayT = windU.uTime; sh.uniforms.uSwayW = windU.uWind;
      sh.vertexShader = 'uniform float uSwayT, uSwayW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip = instanceMatrix[3].xz;
      #else
        vec2 ip = vec2(0.0);
      #endif
      float hk = max(0.0, position.y - ${base.toFixed(2)}), ph = uSwayT * 1.7 + ip.x * 0.13 + ip.y * 0.11;
      transformed.x += (sin(ph) + 0.35 * sin(ph * 2.7)) * hk * ${k.toFixed(3)} * uSwayW; transformed.z += cos(ph * 0.83) * hk * ${(k * 0.6).toFixed(3)} * uSwayW;`); };
    mat.customProgramCacheKey = () => 'sway' + k + base;
  }
  game.birds = null;
  if (GFX_HIGH){
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), col = new THREE.Color();
    const put = (geo, mat, list, cast) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((t, i) => { Q.setFromEuler(E.set(t[4] || 0, t[3] || 0, t[5] || 0)); M4.compose(V.set(t[0], t[1], t[2]), Q, S.set(t[6] || 1, t[7] || t[6] || 1, t[8] || t[6] || 1)); im.setMatrixAt(i, M4); if (t[9] !== undefined) im.setColorAt(i, col.setHex(t[9])); });
      im.castShadow = !!cast; im.receiveShadow = true; im.userData.cell = 320; im.userData.maxD = cast ? 600 : 140; scene.add(im); return im; };
    const inPark = (x, z) => parks.some(p => x > p.x0 + 1 && x < p.x0 + p.S - 1 && z > p.z0 + 1 && z < p.z0 + p.S - 1);
    // grass tufts: three crossed blades of grass with soft edges
    const bladeTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
      for (let k = 0; k < 14; k++){ const x = 4 + Math.random() * 56, h = 30 + Math.random() * 32, lean = (Math.random() - 0.5) * 14; g.fillStyle = `hsl(${85 + Math.random() * 25},${45 + Math.random() * 20}%,${28 + Math.random() * 18}%)`; g.beginPath(); g.moveTo(x - 2.5, 64); g.quadraticCurveTo(x + lean * 0.4, 64 - h * 0.6, x + lean, 64 - h); g.quadraticCurveTo(x + lean * 0.4 + 1, 64 - h * 0.6, x + 2.5, 64); g.fill(); }
      return new THREE.CanvasTexture(c); })();
    const tuftGeo = (() => { const parts = []; for (let k = 0; k < 3; k++){ const pg = new THREE.PlaneGeometry(0.9, 0.55); pg.translate(0, 0.27, 0); pg.rotateY(k / 3 * Math.PI); parts.push(pg); }
      const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Float32Array(n * 3), idx = []; let o = 0;
      for (const g of parts){ pos.set(g.attributes.position.array, o * 3); uv.set(g.attributes.uv.array, o * 2); for (let i = 0; i < g.attributes.position.count; i++) nor.set([0, 1, 0], (o + i) * 3); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setIndex(idx); return out; })();
    const tufts = [], flowers = [], bushes = [], neem = [];
    for (const p of parks){
      for (let k = 0; k < 160; k++){ const x = p.x0 + Math.random() * p.S, z = p.z0 + Math.random() * p.S; tufts.push([x, 0, z, Math.random() * 6, 0, 0, 0.7 + Math.random() * 0.8]); }
      for (let k = 0; k < 40; k++){ const cx = p.x0 + 3 + Math.random() * (p.S - 6), cz = p.z0 + 3 + Math.random() * (p.S - 6), hue = [0xff4f6a, 0xffd23f, 0xffffff, 0xff8ad8, 0xff7a1a][k % 5];
        for (let j = 0; j < 5; j++) flowers.push([cx + (Math.random() - 0.5) * 1.2, 0.28 + Math.random() * 0.15, cz + (Math.random() - 0.5) * 1.2, 0, 0, 0, 0.08 + Math.random() * 0.05, 0, 0, hue]); }
      for (let k = 0; k < 10; k++){ const t = Math.random() * 4, side = Math.floor(t), u = (t % 1) * (p.S - 4) + 2, x = side < 2 ? p.x0 + u : (side === 2 ? p.x0 + 1.5 : p.x0 + p.S - 1.5), z = side < 2 ? (side ? p.z0 + p.S - 1.5 : p.z0 + 1.5) : p.z0 + u, k2 = 0.8 + Math.random() * 0.7;
        bushes.push([x, 0.5 * k2, z, Math.random() * 6, 0, 0, k2, k2 * 0.8, k2, 0x3f6a2a + Math.floor(Math.random() * 3) * 0x050a02]); }
      if (!p.sak) for (let k = 0; k < 4; k++){ const x = p.x0 + 6 + Math.random() * (p.S - 12), z = p.z0 + 6 + Math.random() * (p.S - 12); if (inBuilding(x, z, 1)) continue; neem.push([x, 0, z, Math.random() * 6, 0, 0, 0.8 + Math.random() * 0.5]); }
    }
    // grass along the edges of the beach road and round the city
    for (let n = 0; n < 900; n++){ const z = -490 + Math.random() * 980, x = 488 + Math.random() * 10; if (ROADS.some(r => Math.abs(r - z) < 12)) continue; tufts.push([x, 0, z, Math.random() * 6, 0, 0, 0.6 + Math.random() * 0.6]); }
    const tuftMat = new THREE.MeshLambertMaterial({ map: bladeTex, alphaTest: 0.45, side: THREE.DoubleSide }); addSway(tuftMat, 0.25, 0.05);
    put(tuftGeo, tuftMat, tufts);
    put(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 }), flowers);
    const bushGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++){ const k = 0.8 + 0.35 * Math.abs(Math.sin(q.getX(i) * 7 + q.getZ(i) * 5)); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } g.computeVertexNormals(); return g; })();
    put(bushGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), bushes, true);
    // neem trees: a crooked trunk and a broad, lumpy crown of small leaves
    const neemTrunk = mergeGeos([new THREE.CylinderGeometry(0.25, 0.45, 5, 8).translate(0, 2.5, 0), new THREE.CylinderGeometry(0.12, 0.2, 3, 6).rotateZ(0.6).translate(-0.9, 5.2, 0), new THREE.CylinderGeometry(0.12, 0.2, 3, 6).rotateZ(-0.5).rotateY(2).translate(0.6, 5.3, 0.5)]);
    const neemCrown = (() => { const parts = []; for (const [x, y, z, r] of [[0, 7, 0, 2.6], [-1.9, 6.4, 0.6, 1.9], [1.7, 6.6, -0.8, 2.0], [0.4, 6.2, 1.9, 1.8], [-0.5, 8.4, -0.6, 1.8], [1.0, 7.8, 1.1, 1.6]]){ const g = new THREE.IcosahedronGeometry(r, 1), q = g.attributes.position;
        for (let i = 0; i < q.count; i++){ const k = 0.82 + 0.3 * Math.abs(Math.sin(q.getX(i) * 9 + q.getY(i) * 7 + q.getZ(i) * 5)); q.setXYZ(i, q.getX(i) * k + x, q.getY(i) * k * 0.8 + y, q.getZ(i) * k + z); } parts.push(g); }
      const m = mergeGeos(parts); return m; })();
    put(neemTrunk, new THREE.MeshLambertMaterial({ color: 0x5a4636 }), neem, true);
    const neemMat = new THREE.MeshLambertMaterial({ color: 0x3e6a2c }); addSway(neemMat, 0.03, 5.5);
    put(neemCrown, neemMat, neem, true);
    // Marina Beach: wooden fishing boats pulled up on the sand, nets, and shells along the wet sand
    const boatGeo = (() => { const hull = new THREE.BoxGeometry(1.3, 0.7, 6, 1, 1, 12), q = hull.attributes.position;
      for (let i = 0; i < q.count; i++){ const z = q.getZ(i) / 3, pinch = 1 - Math.pow(Math.abs(z), 2.2) * 0.85, lift = Math.pow(Math.abs(z), 3) * 0.6; q.setX(i, q.getX(i) * pinch * (q.getY(i) < 0 ? 0.6 : 1)); q.setY(i, q.getY(i) + (q.getY(i) > 0 ? lift : lift * 0.4)); }
      hull.computeVertexNormals(); hull.translate(0, 0.45, 0);
      const stripe = new THREE.BoxGeometry(1.32, 0.12, 4.2); stripe.translate(0, 0.62, 0);
      const mast = new THREE.CylinderGeometry(0.05, 0.05, 5, 6); mast.rotateX(Math.PI / 2); mast.translate(0.3, 0.9, 0.2);
      return mergeColored([paintGeo(hull, 0xffffff), paintGeo(stripe, 0x202020), paintGeo(mast, 0x7a5a3a)]); })();
    const boats = [], nets = [], shells = [];
    for (let z = -470; z <= 470; z += 38 + Math.random() * 30){ if (Math.abs(z) < 20) continue; boats.push([515 + Math.random() * 20, 0, z, Math.random() * 0.6 - 0.3 + Math.PI / 2 * (Math.random() < 0.5 ? 0 : 0.15), 0, 0.05, 1, 1, 1, [0x2a6ad8, 0xd83a2a, 0x1f9a6a, 0xf2b01e, 0x8a3ac8][Math.floor(Math.random() * 5)]]);
      if (Math.random() < 0.6) nets.push([510 + Math.random() * 20, 0.15, z + 5 + Math.random() * 6, Math.random() * 6, 0, 0, 1.2 + Math.random() * 0.6, 0.35, 1, 0x2a3a3a]); }
    for (let n = 0; n < 700; n++){ const k = 0.05 + Math.random() * 0.06; shells.push([563 + Math.random() * 10, 0.03, -495 + Math.random() * 990, Math.random() * 6, 0, 0, k, k * 0.4, k * 0.8, [0xfaf4ea, 0xf0d8c8, 0xe8e0d0][n % 3]]); }
    put(boatGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), boats, true);
    put(bushGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), nets);
    put(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), shells);
    // crows: a few flocks circling over the city, flapping and gliding
    const birdGeo = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -0.55, 0.12, -0.05, 0, 0, -0.15, 0, 0, 0.25, 0, 0, -0.15, 0.55, 0.12, -0.05, 0, -0.04, 0.3, 0, 0.02, -0.35, 0.06, 0, 0], 3)); g.computeVertexNormals(); return g; })();
    const NB = 36, bim = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ color: 0x141418, side: THREE.DoubleSide }), NB); bim.frustumCulled = false; bim.userData.dynamic = true; scene.add(bim);
    const flock = []; for (let i = 0; i < NB; i++){ const f = Math.floor(i / 12); flock.push({ f, cx: [-200, 150, 380][f], cz: [-150, 250, -300][f], r: 40 + Math.random() * 25, h: 45 + f * 12 + Math.random() * 8, a: Math.random() * 6.28, w: (0.25 + Math.random() * 0.08) * (f % 2 ? 1 : -1), ph: Math.random() * 6.28 }); }
    game.birds = dt => { for (let i = 0; i < NB; i++){ const b = flock[i]; b.a += b.w * dt; const flap = Math.sin(game.time * 9 + b.ph), glide = Math.sin(game.time * 0.6 + b.ph) > 0.3 ? 0.15 : 1;
        const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r, y = b.h + Math.sin(game.time * 0.8 + b.ph) * 3;
        Q.setFromEuler(E.set(0, Math.atan2(-Math.sin(b.a) * b.w, Math.cos(b.a) * b.w), -b.w * 0.8)); M4.compose(V.set(x, y, z), Q, S.set(1.4, 1.4 * (glide < 1 ? 0.3 : flap) + 0.05, 1.4)); bim.setMatrixAt(i, M4); }
      bim.instanceMatrix.needsUpdate = true; };
  }

  /* ================= Sea View Hill: a green hill south of Marina Beach, with a winding guard-railed road up to a lookout ================= */
  // The hill is a height grid (5 m squares). The road is a smooth curve; the ground is carved flat under it,
  // and cars on the hill ride on the road height (or the grass, off the road). Rails keep you on the road.
  const HILL = { x0: 70, x1: 700, z0: 492, z1: 1070, st: 5 }, HILL_C = { x: 330, z: 795, r: 250, h: 96 };
  HILL.nx = Math.round((HILL.x1 - HILL.x0) / HILL.st) + 1; HILL.nz = Math.round((HILL.z1 - HILL.z0) / HILL.st) + 1;
  const HILL_HALF = 6;
  const hillRoad = (() => {
    // from the city's last junction straight to the foot of the hill, then one climbing turn around it, ending on the north shoulder above the city
    const P = [[400, 488], [401, 512], [404, 536]];
    for (let k = 0; k <= 26; k++){ const t = k / 26, a = -1.27 + t * 5.62, r = HILL_C.r - 4 - t * 158; P.push([HILL_C.x + Math.cos(a) * r, HILL_C.z + Math.sin(a) * r]); }
    P.forEach(q => q.push(Math.max(0, hillShape(q[0], q[1]) - 1.2)));
    const curve = new THREE.CatmullRomCurve3(P.map(([x, z, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
    const n = Math.ceil(curve.getLength() / 2), pts = curve.getSpacedPoints(n);
    const R = { n: pts.length, x: [], z: [], y: [], tx: [], tz: [], s: [] };
    let s = 0;
    pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); R.x.push(p.x); R.z.push(p.z); R.y.push(p.y); R.s.push(s); });
    // the road follows the hillside, smoothed, never steeper than 12%, and flat where it leaves the city
    for (let i = 0; i < R.n; i++) R.y[i] = R.s[i] < 40 ? 0 : Math.max(0, hillShape(R.x[i], R.z[i]) - 1.2);
    for (let pass = 0; pass < 30; pass++) for (let i = 1; i < R.n - 1; i++) R.y[i] = (R.y[i - 1] + R.y[i] * 2 + R.y[i + 1]) / 4;
    for (let i = 1; i < R.n; i++) R.y[i] = Math.min(R.y[i], R.y[i - 1] + 0.12 * (R.s[i] - R.s[i - 1]));
    for (let i = R.n - 2; i >= 0; i--) R.y[i] = Math.min(R.y[i], R.y[i + 1] + 0.12 * (R.s[i + 1] - R.s[i]));
    for (let i = 0; i < R.n; i++) if (R.s[i] < 30) R.y[i] = 0;
    for (let i = 0; i < R.n; i++){ const a = Math.max(0, i - 1), b = Math.min(R.n - 1, i + 1), dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1; R.tx.push(dx / l); R.tz.push(dz / l); }
    R.len = s;
    // lookup buckets (16 m) so finding the nearest bit of road is quick
    R.cell = 16; R.cw = Math.ceil((HILL.x1 - HILL.x0) / 16); R.ch = Math.ceil((HILL.z1 - HILL.z0) / 16); R.b = [];
    for (let i = 0; i < R.cw * R.ch; i++) R.b.push([]);
    for (let i = 0; i < R.n; i++){
      const ci = Math.floor((R.x[i] - HILL.x0) / 16), cj = Math.floor((R.z[i] - HILL.z0) / 16);
      for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) if (a >= 0 && b >= 0 && a < R.cw && b < R.ch) R.b[b * R.cw + a].push(i);
    }
    return R;
  })();
  // the lookout: a paved circle just past the end of the road, on the shoulder above the city
  const HILL_TOP = (() => { const R = hillRoad, i = R.n - 1; return { x: R.x[i] + R.tx[i] * 12, z: R.z[i] + R.tz[i] * 12, y: R.y[i] }; })();
  const hillPath = (() => { const p = new Path2D(); for (let i = 0; i < hillRoad.n; i++) p.lineTo(hillRoad.x[i], hillRoad.z[i]); return p; })();
  const inHillBox = (x, z) => x > HILL.x0 && x < HILL.x1 && z > HILL.z0 && z < HILL.z1;
  // nearest point of road: lat = sideways offset from the centre line, y = road height there
  function roadNear(x, z, y){
    const R = hillRoad, ci = Math.floor((x - HILL.x0) / 16), cj = Math.floor((z - HILL.z0) / 16);
    if (ci < 0 || cj < 0 || ci >= R.cw || cj >= R.ch) return null;
    let best = -1, bs = 1e9, bd = 0;
    for (const i of R.b[cj * R.cw + ci]){ const d = Math.hypot(x - R.x[i], z - R.z[i]); const sc = d + (y === undefined ? 0 : Math.abs(R.y[i] - y) * 2.5); if (sc < bs){ bs = sc; best = i; bd = d; } }
    if (best < 0) return null;
    const i = best, dx = x - R.x[i], dz = z - R.z[i], along = dx * R.tx[i] + dz * R.tz[i], lat = dx * -R.tz[i] + dz * R.tx[i];
    const j = along > 0 ? Math.min(R.n - 1, i + 1) : Math.max(0, i - 1), seg = Math.abs(R.s[j] - R.s[i]) || 1;
    return { i, lat, d: bd, s: R.s[i] + along, y: R.y[i] + (R.y[j] - R.y[i]) * Math.min(1, Math.abs(along) / seg), rail: R.s[i] > 26 && R.s[i] < R.len - 30 };
  }
  // the hill's shape before the road is cut in: a big rounded hill, a steep rocky sea stack off the point, and sea cliffs to the east and south
  function hillShape(x, z){
    const r = Math.hypot(x - HILL_C.x, z - HILL_C.z) / HILL_C.r;
    let h = r < 1 ? HILL_C.h * Math.pow(1 - r * r, 1.6) : 0;
    h += (Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027) * 7 + Math.sin(x * 0.07 + z * 0.05) * 2.5) * Math.max(0, 1 - r);
    const ds = Math.hypot(x - 612, z - 960) / 74;
    if (ds < 1) h = Math.max(h, 128 * Math.pow(1 - ds * ds, 0.55));
    h *= clamp((z - 500) / 40, 0, 1) * clamp((x - 84) / 40, 0, 1);
    const coast = Math.max(0, x - 560 - Math.sin(z * 0.05) * 6) * 0.45 + Math.max(0, z - 1015 - Math.sin(x * 0.04) * 8) * 0.45;
    if (ds > 1) h -= coast * coast * 0.06 + coast * 0.3;
    return h;
  }
  const hillH0 = new Float32Array(HILL.nx * HILL.nz), hillHs = new Float32Array(HILL.nx * HILL.nz);
  for (let j = 0; j < HILL.nz; j++) for (let i = 0; i < HILL.nx; i++){
    const x = HILL.x0 + i * HILL.st, z = HILL.z0 + j * HILL.st, h0 = hillShape(x, z);
    hillH0[j * HILL.nx + i] = h0;
    // carve the road in: flat under the tarmac, blending back to the natural slope over 14 m
    let h = h0; const R = hillRoad, ci = Math.floor((x - HILL.x0) / 16), cj = Math.floor((z - HILL.z0) / 16);
    if (ci >= 0 && cj >= 0 && ci < R.cw && cj < R.ch){
      let bd = 1e9, by = 0; for (const k of R.b[cj * R.cw + ci]){ const d = Math.hypot(x - R.x[k], z - R.z[k]); if (d < bd){ bd = d; by = R.y[k]; } }
      if (bd < HILL_HALF + 16){ const w = 1 - clamp((bd - HILL_HALF - 1.5) / 14, 0, 1); h = lerp(h, by - 0.25, w * w * (3 - 2 * w)); }
    }
    const dl = Math.hypot(x - HILL_TOP.x, z - HILL_TOP.z); if (dl < 34){ const w = 1 - clamp((dl - 18) / 16, 0, 1); h = lerp(h, HILL_TOP.y - 0.25, w); }
    hillHs[j * HILL.nx + i] = h;
  }
  function hillH(x, z){
    const fx = clamp((x - HILL.x0) / HILL.st, 0, HILL.nx - 1.001), fz = clamp((z - HILL.z0) / HILL.st, 0, HILL.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, N = HILL.nx;
    return lerp(lerp(hillHs[j * N + i], hillHs[j * N + i + 1], u), lerp(hillHs[(j + 1) * N + i], hillHs[(j + 1) * N + i + 1], u), v);
  }
  // places off the hill where the ground is raised (flyovers, piers): cars there ask groundAt for the height too
  // RAISED_TESTS: (x, z) => true if the ground there is not flat (src/core/registry.ts)
  const raisedAt = (x, z) => { for (const t of RAISED_TESTS) if (t(x, z)) return true; return false; };
  // ground height under a car (or person) anywhere in the world: 0 on the flat, the road or the grass on the hill
  function groundAt(x, z, y){
    for (const fn of GROUND_FNS){ const v = fn(x, z, y); if (v !== undefined) return v; }
    if (!inHillBox(x, z)) return 0;
    const R = roadNear(x, z, y);
    if (R && Math.abs(R.lat) < HILL_HALF + 1.2 && (y === undefined || Math.abs(R.y - y) < 4)) return Math.max(R.y, 0);
    return hillH(x, z);
  }
  {
    // ground mesh: grass greens with darker woods, bare grey rock on steep faces and the sea stack, sand by the water
    const N = HILL.nx, geo = new THREE.PlaneGeometry(HILL.x1 - HILL.x0, HILL.z1 - HILL.z0, HILL.nx - 1, HILL.nz - 1); geo.rotateX(-Math.PI / 2);
    geo.translate((HILL.x0 + HILL.x1) / 2, 0, (HILL.z0 + HILL.z1) / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    const grass = new THREE.Color('#5d8a3a'), grass2 = new THREE.Color('#7a9a44'), wood = new THREE.Color('#2f5a2a'), rock = new THREE.Color('#8a8478'), rock2 = new THREE.Color('#6a6660'), sandC = new THREE.Color('#cdb48a'), dirt = new THREE.Color('#8a7456');
    for (let k = 0; k < pos.count; k++){
      const x = pos.getX(k), z = pos.getZ(k), i = Math.round((x - HILL.x0) / HILL.st), j = Math.round((z - HILL.z0) / HILL.st), h = hillHs[j * N + i];
      pos.setY(k, h);
      const hx = hillHs[j * N + Math.min(N - 1, i + 1)] - hillHs[j * N + Math.max(0, i - 1)], hz = hillHs[Math.min(HILL.nz - 1, j + 1) * N + i] - hillHs[Math.max(0, j - 1) * N + i];
      const slope = Math.hypot(hx, hz) / (2 * HILL.st), n1 = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.5 + 0.5, n2 = Math.sin(x * 0.023 + z * 0.031) * 0.5 + 0.5;
      c.copy(grass).lerp(grass2, n1 * 0.6).lerp(wood, clamp((n2 - 0.45) * 2.2, 0, 0.85) * clamp(h / 12, 0, 1));
      const stack = Math.hypot(x - 612, z - 960) < 80;
      c.lerp(dirt, clamp((slope - 0.45) * 2.5, 0, 0.5)).lerp(n1 > 0.5 ? rock : rock2, clamp((slope - 0.7) * 2.2, 0, 1) * (stack ? 1 : 0.85));
      if (stack && h > 30) c.lerp(wood, clamp((h - 105) / 15, 0, 0.8));
      if (h < 2.2 && (x > 500 || z > 940)) c.lerp(sandC, clamp((2.2 - h) / 2, 0, 1));
      cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; scene.add(ground);
    // the road: a ribbon of tarmac with white edges and a yellow centre line
    const rc = document.createElement('canvas'); rc.width = 128; rc.height = 256; const g = rc.getContext('2d');
    g.fillStyle = '#45464a'; g.fillRect(0, 0, 128, 256);
    for (let k = 0; k < 900; k++){ g.fillStyle = Math.random() < .5 ? 'rgba(90,90,90,.35)' : 'rgba(20,20,22,.35)'; g.fillRect(Math.random() * 128, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    g.fillStyle = 'rgba(20,20,22,.25)'; g.fillRect(22, 0, 18, 256); g.fillRect(88, 0, 18, 256);
    g.fillStyle = '#e8e6e0'; g.fillRect(5, 0, 4, 256); g.fillRect(119, 0, 4, 256);
    g.fillStyle = '#f2c14e'; g.fillRect(61, 0, 3, 256); g.fillRect(65, 0, 3, 256);
    const tex = new THREE.CanvasTexture(rc); tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const R = hillRoad, rp = [], ruv = [], idx = [];
    for (let i = 0; i < R.n; i++){
      const nx = -R.tz[i], nz = R.tx[i], y = Math.max(R.y[i], 0) + 0.05;
      rp.push(R.x[i] + nx * HILL_HALF, y, R.z[i] + nz * HILL_HALF, R.x[i] - nx * HILL_HALF, y, R.z[i] - nz * HILL_HALF);
      ruv.push(0, R.s[i] / 24, 1, R.s[i] / 24);
      if (i){ const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const road = new THREE.Mesh(rg, new THREE.MeshPhongMaterial({ map: tex, shininess: 20, specular: 0x222222, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); road.receiveShadow = true; scene.add(road);
    // steel guardrails on both sides: posts every 4 m and a two-beam rail
    const railG = [], postG = [];
    const beam = (x0, y0, z0, x1, y1, z1, h) => { const l = Math.hypot(x1 - x0, z1 - z0), b = new THREE.BoxGeometry(0.08, 0.32, l + 0.05); b.rotateX(-Math.atan2(y1 - y0, l)); b.rotateY(Math.atan2(x1 - x0, z1 - z0)); b.translate((x0 + x1) / 2, (y0 + y1) / 2 + h, (z0 + z1) / 2); railG.push(b); };
    for (const sd of [-1, 1]) for (let i = 0; i < R.n - 1; i++){
      if (R.s[i] < 26 || R.s[i] > R.len - 30) continue;
      const o = HILL_HALF + 0.4, x0 = R.x[i] - R.tz[i] * o * sd, z0 = R.z[i] + R.tx[i] * o * sd, x1 = R.x[i + 1] - R.tz[i + 1] * o * sd, z1 = R.z[i + 1] + R.tx[i + 1] * o * sd;
      const y0 = Math.max(R.y[i], 0), y1 = Math.max(R.y[i + 1], 0);
      beam(x0, y0, z0, x1, y1, z1, 0.72); beam(x0, y0, z0, x1, y1, z1, 0.38);
      if (i % 2 === 0){ const p = new THREE.BoxGeometry(0.14, 0.95, 0.14); p.translate(x0, y0 + 0.47, z0); postG.push(p); }
    }
    const steel = new THREE.MeshPhongMaterial({ color: 0xc4c8cc, specular: 0x888888, shininess: 60 });
    const rails = new THREE.Mesh(mergeGeos(railG), steel), posts = new THREE.Mesh(mergeGeos(postG), new THREE.MeshLambertMaterial({ color: 0x7a7e84 }));
    rails.castShadow = GFX_HIGH; scene.add(rails, posts);
    // the lookout at the top: a paved circle with a low stone wall and a stone sign
    const top = new THREE.Mesh(new THREE.CircleGeometry(18, 40), new THREE.MeshLambertMaterial({ color: 0x8a857a })); top.rotation.x = -Math.PI / 2; top.position.set(HILL_TOP.x, HILL_TOP.y + 0.03, HILL_TOP.z); top.receiveShadow = true; scene.add(top);
    const wallG = []; for (let a = -0.4; a <= Math.PI + 0.4; a += 0.08){ const w = new THREE.BoxGeometry(1.5, 0.9, 0.5); w.rotateY(-a + Math.PI / 2); w.translate(HILL_TOP.x + Math.cos(a) * 18, HILL_TOP.y + 0.4, HILL_TOP.z - Math.sin(a) * 18); wallG.push(w); }
    scene.add(new THREE.Mesh(mergeGeos(wallG), new THREE.MeshLambertMaterial({ color: 0xb8ae9a })));
    const sign = makeLabel('SEA VIEW POINT', '#ffd166', 8); sign.position.set(HILL_TOP.x + 21, HILL_TOP.y + 4, HILL_TOP.z + 2); scene.add(sign);
    // trees on the gentler slopes, away from the road
    const spots = [];
    for (let k = 0; k < 2600 && spots.length < (GFX_HIGH ? 320 : 140); k++){
      const x = HILL.x0 + 30 + Math.random() * (HILL.x1 - HILL.x0 - 60), z = HILL.z0 + 40 + Math.random() * (HILL.z1 - HILL.z0 - 60), h = hillH(x, z);
      if (h < 3 || Math.hypot(x - 612, z - 960) < 70 || Math.hypot(x - HILL_TOP.x, z - HILL_TOP.z) < 26) continue;
      const s = (Math.abs(hillH(x + 3, z) - hillH(x - 3, z)) + Math.abs(hillH(x, z + 3) - hillH(x, z - 3))) / 6;
      const rn = roadNear(x, z); if (s > 0.6 || (rn && rn.d < HILL_HALF + 6)) continue;
      spots.push([x, h - 0.3, z, 0.8 + Math.random() * 0.7]);
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    const tt = new THREE.InstancedMesh(TREE.cherryTrunk, new THREE.MeshLambertMaterial({ color: 0x5a4632 }), spots.length);
    const tc = new THREE.InstancedMesh(TREE.cherryA, new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
    spots.forEach(([x, y, z, k], i) => { q.setFromEuler(new THREE.Euler(0, Math.random() * 6.28, 0)); sc.set(k, k * (0.85 + Math.random() * 0.4), k); M.compose(v.set(x, y, z), q, sc); tt.setMatrixAt(i, M); tc.setMatrixAt(i, M); col.setHSL(0.24 + Math.random() * 0.08, 0.45 + Math.random() * 0.2, 0.22 + Math.random() * 0.1); tc.setColorAt(i, col); });
    tt.castShadow = tc.castShadow = GFX_HIGH; scene.add(tt, tc);
  }

  // small details are only drawn near the camera: past their distance they're too small to see anyway
  const fadeParts = [];
  function updateFade(){ const p = camera.position, k = dyn.detail * dyn.detail, air = game.inPlane || game.inRocket ? 9 : 1; for (const f of fadeParts){ const d2 = (f.o.position.x - p.x) ** 2 + (f.o.position.z - p.z) ** 2; f.o.visible = d2 < f.maxD * f.maxD * k * (f.air ? air : 1); } }
}
