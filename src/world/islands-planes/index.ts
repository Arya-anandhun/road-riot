// @ts-nocheck — converted from src/legacy/210-world-airports-islands-planes.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, LAND_TESTS, MAP_DRAWERS, api, clamp, define, game, keys, rand, raw } from '@core';

/** boots exactly where src/legacy/210-world-airports-islands-planes.js used to run (src/modules/index.ts) */
export const slot = '210-world-airports-islands-planes';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly ISLANDS: any;
    readonly BRIDGES: any;
    readonly onBridge: any;
    readonly islandBoxes: any;
    readonly skyCones: any;
    readonly AIRPORTS: any;
    onLand: any;
    readonly lambert: any;
    buildIsland: any;
    smokeTexEarly: any;
    buildBridges: any;
    applyHeatHaze: any;
    readonly heatHaze: any;
    readonly canopyMat: any;
    readonly planes: any;
    respawnPlane: any;
    nearestAirport: any;
    readonly boom: any;
    enterPlane: any;
    exitPlane: any;
    updatePlane: any;
    readonly HUDG: any;
    readonly cockpits: any;
    cockpitFor: any;
    hideCockpits: any;
    placeCockpit: any;
    drawJetHUD: any;
    drawGauge: any;
    drawRadar: any;
    planeCam: any;
    spawnIslandCars: any;
    clearAt: any;
    clearNear: any;
    readonly hdrCol: any;
    readonly actPick: any;
    actCleanup: any;
    actStart: any;
    actUpdate: any;
    setWaypoint: any;
    readonly WM: any;
    readonly wmC: any;
    readonly wmX: any;
    readonly wmZ: any;
    drawWorldMap: any;
    toggleWorldMap: any;
  }
}

export function init(): void {
  const { mergeStatic, makeLabel, mergeGeos, paintGeo, mergeColored, GFX_HIGH, renderer, HDR, scene, camera, post,
    ROADS, grid, waterU, makeWaterMat, seaHeight, mountainGeo, neonEdge, neonEdge2, makePagoda, TREE, windU, addSway,
    HILL_C, hillRoad, inHillBox, hillH, lampHeadMat, addKick, makeBeacon, blobTex, fancyPaint, glassMat, chromeMat,
    lampMat, V2, tireMat, bakeGroup, makeCar, nitroU, glowTex, newCar, CARS, massKg, collideWorld, syncMesh, nosCap,
    parked, focus, GIVERS, objMarker, setObjective, thunder, isTouch, blip, afterburnerBang, afterburnerPop, banner,
    addCash, setHeat, setPrompt, wobble, camPos, camLook, _camAim, admin } = LG;
  define({ exitPlane: exitPlaneBase, updatePlane: updatePlaneBase, planeCam: planeCamBase });   // wrappable: wrap('exitPlane', next => …)
  provide({ get ISLANDS(){ return ISLANDS; }, get BRIDGES(){ return BRIDGES; }, get onBridge(){ return onBridge; },
    get islandBoxes(){ return islandBoxes; }, get skyCones(){ return skyCones; }, get AIRPORTS(){ return AIRPORTS; },
    onLand, get lambert(){ return lambert; }, buildIsland, smokeTexEarly, buildBridges, applyHeatHaze, get heatHaze(){ return heatHaze; },
    get canopyMat(){ return canopyMat; }, get planes(){ return planes; }, respawnPlane, nearestAirport,
    get boom(){ return boom; }, enterPlane, exitPlane, updatePlane, get HUDG(){ return HUDG; },
    get cockpits(){ return cockpits; }, cockpitFor, hideCockpits, placeCockpit, drawJetHUD, drawGauge, drawRadar,
    planeCam, spawnIslandCars, clearAt, clearNear, get hdrCol(){ return hdrCol; }, get actPick(){ return actPick; },
    actCleanup, actStart, actUpdate, setWaypoint, get WM(){ return WM; }, get wmC(){ return wmC; },
    get wmX(){ return wmX; }, get wmZ(){ return wmZ; }, drawWorldMap, toggleWorldMap });
  /* ================= world: airports, islands, planes ================= */
  const ISLANDS = [
    { name: 'Sakura Isle', theme: 'sakura', x: 2400, z: -1700, r: 480, ground: 0x5f7d4e },
    { name: 'Dune Isle', theme: 'desert', x: 2700, z: 1700, r: 480, ground: 0xe2b77a },
    { name: 'Frost Isle', theme: 'snow', x: 4400, z: -150, r: 480, ground: 0xe8eef6 },
    { name: 'Ember Isle', theme: 'volcano', x: 1300, z: 3100, r: 460, ground: 0x46703e },
    { name: 'Neon Docks', theme: 'docks', x: 900, z: -3500, r: 500, ground: 0x5a5662 },
    { name: 'Jungle Isle', theme: 'jungle', x: 5200, z: -2500, r: 520, ground: 0x3f6a34 },
    { name: 'Canyon Mesa', theme: 'canyon', x: 4400, z: 3300, r: 520, ground: 0xc8784a },
    { name: 'Coral Atoll', theme: 'atoll', x: 6300, z: 900, r: 460, ground: 0xd4bc8e, lagoon: { dx: 170, dz: 40, r: 120 } },
  ];
  // drivable sea bridges from the beach to Sakura Isle and Dune Isle
  const BRIDGES = [{ x0: 565, z0: -492, x1: 2016, z1: -1447, w: 18 }, { x0: 565, z0: 492, x1: 2300, z1: 1474, w: 18 }];
  for (const B of BRIDGES){ B.dx = B.x1 - B.x0; B.dz = B.z1 - B.z0; B.len = Math.hypot(B.dx, B.dz); B.ux = B.dx / B.len; B.uz = B.dz / B.len; }
  const onBridge = (x, z) => BRIDGES.some(B => { const t = (x - B.x0) * B.ux + (z - B.z0) * B.uz; if (t < -2 || t > B.len + 6) return false; return Math.abs((x - B.x0) * B.uz - (z - B.z0) * B.ux) < B.w / 2 - 1.2; });
  for (const I of ISLANDS) I.hex = '#' + new THREE.Color(I.ground).getHexString();
  const islandBoxes = [], skyCones = [{ x: -1900, z: -260, R: 520, H: 350 }];
  const AIRPORTS = [{ name: 'Chennai Intl', rx: 690, rz0: -460, rz1: 460 }];
  function onLand(x, z){
    for (const t of LAND_TESTS) if (t(x, z)) return true;
    if (x >= -497 && x <= 568 && z >= -497 && z <= 497) return true;
    if (x >= -262 && x <= 262 && z >= -760 && z <= -495) return true;
    if (x >= 560 && x <= 630 && Math.abs(z) <= 11) return true;
    if (x >= 620 && x <= 765 && z >= -480 && z <= 480) return true;
    if (inHillBox(x, z) && hillH(x, z) > -0.3) return true;
    for (const I of ISLANDS){ const dx = x - I.x, dz = z - I.z; if (dx * dx + dz * dz < (I.r - 4) * (I.r - 4)){ if (I.lagoon && Math.hypot(dx - I.lagoon.dx, dz - I.lagoon.dz) < I.lagoon.r) return false; return true; } }
    return onBridge(x, z);
  }
  const runwayTex = GFX_HIGH ? (() => {
    // threshold "piano keys", runway numbers, touchdown-zone bars, aiming-point blocks, centre-line dashes, edge lines,
    // and dark rubber marks where planes touch down
    const W = 128, H = 4096, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#2d2a30'; g.fillRect(0, 0, W, H);
    for (let n = 0; n < 2600; n++){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 6, 2 + Math.random() * 30); }
    for (const y0 of [260, H - 560]) for (let n = 0; n < 160; n++){ g.fillStyle = `rgba(8,8,10,${0.08 + Math.random() * 0.15})`; g.fillRect(W * 0.3 + (Math.random() - 0.5) * 40 + (n % 2 ? 26 : -26), y0 + Math.random() * 300, 3 + Math.random() * 4, 20 + Math.random() * 90); }
    g.fillStyle = '#eeeef2'; g.fillRect(4, 0, 3, H); g.fillRect(W - 7, 0, 3, H);
    for (let y = 300; y < H - 300; y += 56) g.fillRect(W / 2 - 1.5, y, 3, 30);
    for (const [y0, flip] of [[10, false], [H - 10, true]]){
      const d = flip ? -1 : 1;
      for (let x = 12; x < W - 12; x += 9) if (Math.abs(x + 3 - W / 2) > 6) g.fillRect(x, flip ? y0 - 70 : y0, 5, 70);
      g.save(); g.translate(W / 2, y0 + d * 120); if (flip) g.rotate(Math.PI); g.font = '700 46px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(flip ? '36' : '18', 0, 0); g.restore();
      for (const k of [0, 1, 2]) for (const sx of [-1, 1]) g.fillRect(W / 2 + sx * (16 + k * 0) - (sx < 0 ? 18 : 0), y0 + d * (210 + k * 60), 18, d * 22);
      for (const sx of [-1, 1]) g.fillRect(W / 2 + sx * 18 - (sx < 0 ? 24 : 0), y0 + d * 420, 24, d * 60);
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  })() : (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#2b2730'; g.fillRect(0, 0, 64, 1024);
    g.fillStyle = '#eeeef2'; g.fillRect(3, 0, 2, 1024); g.fillRect(59, 0, 2, 1024);
    for (let y = 60; y < 964; y += 28) g.fillRect(31, y, 2, 14);
    for (const y0 of [8, 994]) for (let x = 8; x < 58; x += 6) g.fillRect(x, y0, 3, 22);
    return new THREE.CanvasTexture(c);
  })();
  const runwayLightMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
  function makeRunway(x, z0, z1){
    const len = z1 - z0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, len), new THREE.MeshPhongMaterial({ map: runwayTex, shininess: 12 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
    const n = Math.floor(len / 30) + 1, lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.35, 0.6), runwayLightMat, n * 2), M4 = new THREE.Matrix4();
    for (let k = 0; k < n; k++) for (const s of [0, 1]){ M4.makeTranslation(x + (s ? 21 : -21), 0.2, z0 + k * 30); lights.setMatrixAt(k * 2 + s, M4); }
    scene.add(lights);
  }
  const towerMat = new THREE.MeshLambertMaterial({ color: 0xd8d0e0 }), darkRoof = new THREE.MeshLambertMaterial({ color: 0x2a2238 });
  function makeTower(x, z){
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, 22, 12), towerMat); shaft.position.y = 11; g.add(shaft);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 3.5, 4, 10), glassMat); cab.position.y = 24; g.add(cab);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.6, 10), darkRoof); roof.position.y = 26.3; g.add(roof);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2040 })); bl.position.y = 27.2; g.add(bl);
    g.position.set(x, 0, z); scene.add(g); islandBoxes.push({ x0: x - 3.5, x1: x + 3.5, z0: z - 3.5, z1: z + 3.5, h: 27 });
  }
  function makeHangar(x, z, col){
    const geo = new THREE.CylinderGeometry(14, 14, 34, 20, 1, true, -Math.PI / 2, Math.PI); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col || 0x8a8296, side: THREE.DoubleSide })); m.position.set(x, 0, z); scene.add(m);
    islandBoxes.push({ x0: x - 14, x1: x + 14, z0: z - 17, z1: z + 17, h: 14 });
  }
  // home airport on a pier, reached by a bridge from the beach road at z = 0
  {
    const pierMat = new THREE.MeshPhongMaterial({ color: 0x6a6070, shininess: 8 });
    const pier = new THREE.Mesh(new THREE.BoxGeometry(147, 2, 962), pierMat); pier.position.set(692.5, -0.98, 0); pier.receiveShadow = true; scene.add(pier);
    const br = new THREE.Mesh(new THREE.BoxGeometry(72, 1.6, 22), pierMat); br.position.set(595, -0.78, 0); br.receiveShadow = true; scene.add(br);
    for (const s of [-1, 1]){ const rl = new THREE.Mesh(new THREE.BoxGeometry(72, 0.8, 0.4), neonEdge2); rl.position.set(595, 0.4, s * 11.2); scene.add(rl); }
    const pil = new THREE.MeshLambertMaterial({ color: 0x4a4258 });
    const pillars = [], pilGeo = new THREE.CylinderGeometry(1.5, 1.5, 10, 8);
    for (let z = -460; z <= 460; z += 60) for (const x of [625, 760]){ const p = new THREE.Mesh(pilGeo, pil); p.position.set(x, -5, z); pillars.push(p); }
    mergeStatic(pillars);
    makeRunway(690, -460, 460); makeTower(745, -150); makeHangar(742, 140, 0x9a8aa8);
    const lab = makeLabel('CHENNAI INTL', '#5ef2ff', 60); lab.position.set(690, 40, 0); scene.add(lab);
  }
  // Chennai Intl, up close: a glass terminal on the west side of the pier with jet bridges, a concrete apron with yellow
  // taxi lines and two parked fighters, approach lights before each end, glide-slope lights beside the touchdown zone, a windsock
  game.windSock = null;
  function chennaiAirportDetail(){
    const M4 = new THREE.Matrix4();
    const apronTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#8a8890'; g.fillRect(0, 0, 128, 1024);
      g.strokeStyle = 'rgba(40,40,46,.35)'; g.lineWidth = 1; for (let y = 0; y < 1024; y += 16){ g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } for (let x = 0; x < 128; x += 16){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
      for (let n = 0; n < 300; n++){ g.fillStyle = `rgba(30,28,30,${Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 1024, 2 + Math.random() * 10, 2 + Math.random() * 20); }
      g.fillStyle = '#f2c14e'; g.fillRect(94, 0, 3, 1024); g.lineWidth = 3; g.strokeStyle = '#f2c14e'; for (const y of [300, 560]){ g.beginPath(); g.arc(94, y, 40, -Math.PI / 2, 0); g.stroke(); g.fillRect(94, y - 2, 34, 3); }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; })();
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(46, 360), new THREE.MeshLambertMaterial({ map: apronTex })); apron.rotation.x = -Math.PI / 2; apron.position.set(644, 0.03, 300); apron.receiveShadow = true; scene.add(apron);
    const glassT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#9ac0d8'); gr.addColorStop(1, '#3a5a78'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
      g.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 2, 64); g.fillRect(0, 30, 256, 2); for (let n = 0; n < 40; n++){ g.fillStyle = `rgba(255,230,180,${Math.random() * 0.5})`; g.fillRect(Math.random() * 256, 34 + Math.random() * 26, 8, 3); }
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; })();
    const wall = new THREE.MeshLambertMaterial({ color: 0xd8dce4 }), glassM = new THREE.MeshLambertMaterial({ map: glassT, emissive: 0xffffff, emissiveMap: glassT, emissiveIntensity: 0.15 });
    const term = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 150), [glassM, wall, wall, wall, wall, wall]);
    term.position.set(627, 4.5, 300); term.castShadow = term.receiveShadow = true; scene.add(term); islandBoxes.push({ x0: 620, x1: 634, z0: 224, z1: 376, h: 11 });
    const roofG = new THREE.PlaneGeometry(16, 156, 4, 40), rp = roofG.attributes.position; for (let i = 0; i < rp.count; i++) rp.setZ(i, Math.sin(rp.getY(i) * 0.08) * 0.8 + Math.cos(rp.getX(i) * 0.3) * 0.3); roofG.computeVertexNormals();
    const roof = new THREE.Mesh(roofG, new THREE.MeshLambertMaterial({ color: 0xf6f8fb, side: THREE.DoubleSide })); roof.rotation.x = -Math.PI / 2; roof.position.set(627, 10.2, 300); roof.castShadow = true; scene.add(roof);
    const colM = new THREE.MeshLambertMaterial({ color: 0xe0e4ea }), colG = new THREE.CylinderGeometry(0.25, 0.25, 10, 8);
    for (let z = 228; z <= 372; z += 12) for (const x of [633.6, 620.4]){ const col = new THREE.Mesh(colG, colM); col.position.set(x, 5, z); scene.add(col); }
    const lab = makeLabel('CHENNAI INTERNATIONAL', '#5ef2ff', 40); lab.position.set(627, 16, 300); scene.add(lab);
    for (const z of [262, 338]){ const br = new THREE.Mesh(new THREE.BoxGeometry(14, 2.8, 2.8), new THREE.MeshLambertMaterial({ color: 0xc8ccd4 })); br.position.set(640, 4.4, z); br.castShadow = true; scene.add(br);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 3.6), new THREE.MeshLambertMaterial({ color: 0x9aa0aa })); cab.position.set(648, 4.4, z); scene.add(cab);
      for (const x of [638, 646]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3, 8), chromeMat); leg.position.set(x, 1.5, z); scene.add(leg); } }
    for (const z of [290, 360]){ const pf = makePlane(0xffffff, 0x2f6bff); pf.position.set(657, 1.3, z); pf.rotation.y = -Math.PI / 2; islandBoxes.push({ x0: 650, x1: 664, z0: z - 6, z1: z + 6, h: 3 }); }
    const al = []; for (const [z0, d] of [[-460, -1], [460, 1]]) for (let k = 1; k <= 10; k++){ const z = z0 + d * k * 12; for (let x = -6; x <= 6; x += 2) al.push([690 + x, 0.4, z, k <= 2 ? 0xff3030 : 0xffffff]); }
    const alm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }), al.length), col = new THREE.Color();
    al.forEach(([x, y, z, c], i) => { M4.makeTranslation(x, y, z); alm.setMatrixAt(i, M4); alm.setColorAt(i, col.setHex(c).multiplyScalar(HDR * 0.8)); }); scene.add(alm);
    for (const [z0, d] of [[-460, -1], [460, 1]]) for (let k = 1; k <= 10; k++){ const post = new THREE.Mesh(new THREE.BoxGeometry(14, 0.15, 0.2), chromeMat); post.position.set(690, 0.2, z0 + d * k * 12); scene.add(post); }
    for (const z of [-380, 380]) for (let k = 0; k < 4; k++){ const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.8), new THREE.MeshLambertMaterial({ color: 0x3a3a40 })); box.position.set(668 - k * 2.2, 0.3, z); scene.add(box);
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(k < 2 ? 0xffffff : 0xff2a2a).multiplyScalar(HDR) })); l.position.set(668 - k * 2.2, 0.4, z + (z < 0 ? -0.41 : 0.41)); l.rotation.y = z < 0 ? Math.PI : 0; scene.add(l); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 8), chromeMat); pole.position.set(714, 3, -330); scene.add(pole);
    const sockTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); for (let k = 0; k < 5; k++){ g.fillStyle = k % 2 ? '#ffffff' : '#ff6a1a'; g.fillRect(k * 12.8, 0, 12.8, 8); } return new THREE.CanvasTexture(c); })();
    const sockG = new THREE.CylinderGeometry(0.45, 0.22, 2.6, 16, 1, true); sockG.rotateZ(Math.PI / 2); sockG.translate(1.3, 0, 0); { const uv = sockG.attributes.uv, q = sockG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / 2.6, 0.5); }
    game.windSock = new THREE.Mesh(sockG, new THREE.MeshLambertMaterial({ map: sockTex, side: THREE.DoubleSide })); game.windSock.position.set(714, 5.7, -330); scene.add(game.windSock);
  }
  // islands
  const TREE_SPOTS = [];
  function instTrees(spots, parts){
    for (const sp of spots) TREE_SPOTS.push(sp);
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    for (const p of parts){
      const im = new THREE.InstancedMesh(p.geo, p.mat, spots.length);
      spots.forEach(([x, z, k], i) => { q.setFromEuler(new THREE.Euler(0, (x * 13.7 + z) % 6.28, 0)); const sc = k || 1; s.set(sc, sc, sc); M4.compose(v.set(x, 0, z), q, s); im.setMatrixAt(i, M4); if (p.color){ p.color(col, i); im.setColorAt(i, col); } });
      scene.add(im);
    }
  }
  function snowCone(x, z, R, H, low, high, snow){
    const m = new THREE.Mesh(mountainGeo(R, H, low, high, snow, x * 0.01, null, 0), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, -0.5, z); scene.add(m);
    skyCones.push({ x, z, R, H }); game.statics.push({ x, z, r: R * 0.8, perm: true });
    return m;
  }
  const G = {
    palmTrunk: TREE.palmTrunk,
    palmFrond: TREE.palmFrond,
    cherryTrunk: TREE.cherryTrunk,
    cherryA: TREE.cherryA,
    pineTrunk: (() => { const g = new THREE.CylinderGeometry(0.3, 0.45, 3, 6); g.translate(0, 1.5, 0); return g; })(),
    pineA: (() => { const g = new THREE.ConeGeometry(3.2, 6, 8); g.translate(0, 5, 0); return g; })(),
    pineB: (() => { const g = new THREE.ConeGeometry(2.3, 4.5, 8); g.translate(0, 8.5, 0); return g; })(),
    pineTip: (() => { const g = new THREE.ConeGeometry(1.2, 2.2, 8); g.translate(0, 11, 0); return g; })(),
    cactus: (() => { const g = new THREE.CylinderGeometry(0.55, 0.65, 6, 8); g.translate(0, 3, 0); return g; })(),
    cactusArm: (() => { const a = new THREE.CylinderGeometry(0.35, 0.4, 2.4, 8); a.translate(1.1, 3.8, 0); const b = new THREE.CylinderGeometry(0.35, 0.4, 2, 8); b.translate(-1.1, 3, 0); const h = new THREE.BoxGeometry(2.6, 0.5, 0.5); h.translate(0, 2.6, 0); return mergeGeos([a, b, h]); })(),
  };
  const lambert = c => new THREE.MeshLambertMaterial({ color: c });
  function buildIsland(I){
    const top = new THREE.Mesh(new THREE.CircleGeometry(I.r, 72), new THREE.MeshPhongMaterial({ color: I.ground, shininess: I.theme === 'snow' ? 40 : 4 }));
    top.rotation.x = -Math.PI / 2; top.position.set(I.x, 0.01, I.z); top.receiveShadow = true; scene.add(top);
    const shore = new THREE.Mesh(new THREE.CylinderGeometry(I.r + 1, I.r + 45, 3, 72, 1, true), lambert(I.theme === 'snow' ? 0xd8e2ee : 0xe8c49a)); shore.position.set(I.x, -1.5, I.z); scene.add(shore);
    const rx = I.x - 170, rz0 = I.z - 330, rz1 = I.z + 330;
    makeRunway(rx, rz0, rz1); AIRPORTS.push({ name: I.name, rx, rz0, rz1 });
    makeTower(rx + 55, I.z - 200); makeHangar(rx + 60, I.z - 90);
    const road = new THREE.Mesh(new THREE.RingGeometry(300, 314, 120), new THREE.MeshPhongMaterial({ color: 0x2b2730, shininess: 10 })); road.rotation.x = -Math.PI / 2; road.position.set(I.x, 0.025, I.z); road.receiveShadow = true; scene.add(road);
    const lab = makeLabel(I.name.toUpperCase(), '#ffffff', 140); lab.position.set(I.x, 150, I.z); scene.add(lab);
    I.carSpot = [rx + 32, rz0 + 70];
    const avoid = (x, z, pad) => (Math.abs(x - rx) < 30 + (pad || 0) && z > rz0 - 20 && z < rz1 + 20) || (x > rx + 20 && x < rx + 90 && z > I.z - 230 && z < I.z - 60);
    const spots = (n, rmin, rmax, extra) => { const out = []; let t = 0; while (out.length < n && t < n * 30){ t++; const a = rand() * Math.PI * 2, d = rmin + rand() * (rmax - rmin), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (avoid(x, z, 6) || (extra && extra(x, z))) continue; out.push([x, z, 0.8 + rand() * 0.5]); } return out; };
    const far = (cx, cz, r) => (x, z) => Math.hypot(x - cx, z - cz) < r;
    if (I.theme === 'sakura'){
      const mx = I.x + 190, mz = I.z - 80; snowCone(mx, mz, 240, 280, '#2f5a2c', '#5e7d44', null);
      for (const [px, pz, t] of [[I.x + 40, I.z + 170, 5], [I.x + 170, I.z + 240, 3], [I.x - 30, I.z + 300, 4]]) islandBoxes.push(makePagoda(px, pz, t, 1.2));
      const toriiMat = lambert(0xd03a3a);
      for (let k = 0; k < 5; k++){ const tz = I.z + 40 + k * 22, tx = I.x + 20; for (const s of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 7, 8), toriiMat); p.position.set(tx + s * 3.5, 3.5, tz); scene.add(p); } const b1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 0.9), toriiMat); b1.position.set(tx, 7.2, tz); scene.add(b1); const b2 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 0.7), toriiMat); b2.position.set(tx, 6, tz); scene.add(b2); }
      instTrees(spots(110, 60, I.r - 25, (x, z) => far(mx, mz, 245)(x, z) || Math.abs(x - (I.x + 20)) < 9 && z > I.z + 30 && z < I.z + 140), [
        { geo: G.cherryTrunk, mat: lambert(0x4a2c34) },
        { geo: G.cherryA, mat: lambert(0xffffff), color: (c) => c.setHSL(0.93 + rand() * 0.04, 0.75, 0.8 + rand() * 0.08) }]);
    } else if (I.theme === 'desert'){
      const sandStone = lambert(0xd8a860);
      for (const [px, pz, R, H] of [[I.x + 160, I.z - 150, 75, 85], [I.x + 260, I.z - 20, 52, 60], [I.x + 90, I.z - 30, 36, 42]]){
        const m = new THREE.Mesh(new THREE.ConeGeometry(R, H, 4), sandStone); m.rotation.y = Math.PI / 4; m.position.set(px, H / 2, pz); m.castShadow = true; scene.add(m);
        skyCones.push({ x: px, z: pz, R: R * 1.1, H }); game.statics.push({ x: px, z: pz, r: R * 0.75, perm: true });
      }
      const ox = I.x + 70, oz = I.z + 220;
      const pond = new THREE.Mesh(new THREE.CircleGeometry(42, 40), makeWaterMat(true, 0x2f9cb0)); pond.rotation.x = -Math.PI / 2; pond.position.set(ox, 0.05, oz); scene.add(pond);
      game.statics.push({ x: ox, z: oz, r: 40, perm: true });
      const palms = []; for (let k = 0; k < 16; k++){ const a = k / 16 * Math.PI * 2; palms.push([ox + Math.cos(a) * 50, oz + Math.sin(a) * 50, 0.9 + rand() * 0.3]); }
      instTrees(palms, [{ geo: G.palmTrunk, mat: lambert(0x7a5a3a) }, { geo: G.palmFrond, mat: new THREE.MeshLambertMaterial({ color: 0x2f7a3a, side: THREE.DoubleSide }) }]);
      const cs = spots(60, 60, I.r - 25, (x, z) => far(I.x + 160, I.z - 150, 90)(x, z) || far(I.x + 260, I.z - 20, 65)(x, z) || far(I.x + 90, I.z - 30, 48)(x, z) || far(ox, oz, 60)(x, z));
      instTrees(cs, [{ geo: G.cactus, mat: lambert(0x3f7a3a) }, { geo: G.cactusArm, mat: lambert(0x3f7a3a) }]);
      for (let k = 0; k < 10; k++){ const a = rand() * Math.PI * 2, d = I.r - 70 - rand() * 60, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (avoid(x, z, 30)) continue; const du = new THREE.Mesh(new THREE.SphereGeometry(26, 16, 10), lambert(0xe8c08a)); du.scale.set(1.4, 0.16, 1); du.position.set(x, 0, z); du.rotation.y = a; scene.add(du); }
    } else if (I.theme === 'snow'){
      const mx = I.x + 210, mz = I.z - 190; snowCone(mx, mz, 200, 260, '#9ab0cc', '#dfe8f4', '#ffffff');
      const lx = I.x + 110, lz = I.z + 140;
      const lake = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshPhongMaterial({ color: 0xbfe6f6, shininess: 120, specular: 0xffffff })); lake.rotation.x = -Math.PI / 2; lake.position.set(lx, 0.05, lz); scene.add(lake);
      const iceMat = new THREE.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.75, shininess: 100, emissive: 0x1a4a5a });
      for (let k = 0; k < 14; k++){ const a = k / 14 * Math.PI * 2, x = lx + Math.cos(a) * 85, z = lz + Math.sin(a) * 85; const c = new THREE.Mesh(new THREE.OctahedronGeometry(2.5, 0), iceMat); c.scale.set(1, 2.6 + rand() * 2, 1); c.position.set(x, 4, z); c.rotation.y = rand(); scene.add(c); }
      const snowMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 30 });
      for (const [x, z] of [[I.x - 40, I.z + 60], [I.x - 20, I.z + 100], [I.x + 10, I.z + 70], [I.x - 60, I.z + 120], [I.x + 30, I.z + 130]]){ const ig = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), snowMat); ig.position.set(x, 0, z); ig.castShadow = true; scene.add(ig); game.statics.push({ x, z, r: 4.5, perm: true }); }
      instTrees(spots(140, 50, I.r - 25, (x, z) => far(mx, mz, 215)(x, z) || far(lx, lz, 100)(x, z) || (x > I.x - 75 && x < I.x + 45 && z > I.z + 45 && z < I.z + 140)), [
        { geo: G.pineTrunk, mat: lambert(0x4a3428) }, { geo: G.pineA, mat: lambert(0x1f4a3a) }, { geo: G.pineB, mat: lambert(0x24583f) }, { geo: G.pineTip, mat: lambert(0xffffff) }]);
    } else if (I.theme === 'volcano'){
      const vx = I.x + 170, vz = I.z - 60, R = 250, H = 230;
      const geo = new THREE.CylinderGeometry(42, R, H, 48, 6, true).toNonIndexed(), pos = geo.attributes.position, cols = [], c = new THREE.Color(), lo = new THREE.Color('#2f4a2c'), mid = new THREE.Color('#3a2a2a'), hi = new THREE.Color('#1e1618');
      for (let i = 0; i < pos.count; i++){ const t = (pos.getY(i) + H / 2) / H; if (t < 0.35) c.copy(lo).lerp(mid, t / 0.35); else c.copy(mid).lerp(hi, (t - 0.35) / 0.65); cols.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
      const vol = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); vol.position.set(vx, H / 2 - 0.5, vz); scene.add(vol);
      const lava = new THREE.Mesh(new THREE.CircleGeometry(41, 32), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); lava.rotation.x = -Math.PI / 2; lava.position.set(vx, H - 6, vz); scene.add(lava);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a2a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(180, 120, 1); glow.position.set(vx, H + 20, vz); scene.add(glow);
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4a10 });
      for (const a of [0.4, 1.9, 3.6]){ const len = Math.hypot(R - 42, H); const s = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, len), lavaMat); const mx = vx + Math.cos(a) * (42 + R) / 2, mz = vz + Math.sin(a) * (42 + R) / 2; s.position.set(mx, H / 2 + 1.5, mz); s.rotation.order = 'YXZ'; s.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); s.rotation.x = Math.atan2(H, R - 42); scene.add(s); }
      skyCones.push({ x: vx, z: vz, R, H }); game.statics.push({ x: vx, z: vz, r: R * 0.85, perm: true });
      I.smoke = []; const smokeMat = new THREE.MeshLambertMaterial({ color: 0x6a6070, transparent: true, opacity: 0.5 });
      for (let k = 0; k < 8; k++){ const s = new THREE.Mesh(new THREE.SphereGeometry(14 + k * 3, 10, 8), smokeMat); s.position.set(vx, H + 15 + k * 22, vz); s.userData.base = k * 22; scene.add(s); I.smoke.push(s); }
      const hutWall = lambert(0x8a6a4a), hutRoof = lambert(0xd8b46a);
      for (let k = 0; k < 8; k++){ const a = -0.6 + k * 0.22, x = I.x - 40 + Math.cos(a) * 120, z = I.z + 160 + Math.sin(a) * 60; const w = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 4, 10), hutWall); w.position.set(x, 2, z); scene.add(w); const r = new THREE.Mesh(new THREE.ConeGeometry(5.5, 4, 10), hutRoof); r.position.set(x, 6, z); scene.add(r); game.statics.push({ x, z, r: 4, perm: true }); }
      instTrees(spots(90, 60, I.r - 20, (x, z) => far(vx, vz, R + 10)(x, z) || far(I.x + 50, I.z + 170, 90)(x, z)), [
        { geo: G.palmTrunk, mat: lambert(0x6a4a32) }, { geo: G.palmFrond, mat: new THREE.MeshLambertMaterial({ color: 0x2f7a3a, side: THREE.DoubleSide }) }]);
    } else buildNewIsland(I, rx, rz0, rz1, spots, far);
    if (GFX_HIGH) islandDetail(I);
  }
  // High graphics: every island gets a little village in its own style, boulders and grass
  function islandDetail(I){
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), col = new THREE.Color();
    const T = I.theme, prism = (w, h, d) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-w / 2, 0), V2(w / 2, 0), V2(0, h)]), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); return g; };
    const STYLE = {
      sakura: { wall: 0xf2ece0, roof: 0x2a2a34, n: 10, flat: false, rock: 0x6a6a62, grass: true },
      desert: { wall: 0xd8b07a, roof: 0xc89a62, n: 12, flat: true, rock: 0xc0905a, grass: false },
      snow: { wall: 0x6a4a32, roof: 0xf4f8ff, n: 9, flat: false, rock: 0x8a909a, grass: false },
      volcano: { wall: 0x8a6a4a, roof: 0x3a2a24, n: 6, flat: false, rock: 0x2a2224, grass: true },
      docks: { wall: 0x7a8a9a, roof: 0x3a4a5a, n: 6, flat: true, rock: 0x5a5a62, grass: false },
      jungle: { wall: 0x8a6a42, roof: 0xb89a52, n: 9, flat: false, rock: 0x4a5a3a, grass: true, stilts: true },
      canyon: { wall: 0xb06a3a, roof: 0x7a3a22, n: 8, flat: true, rock: 0xa0502a, grass: false },
      atoll: { wall: 0xf4e8d0, roof: 0xd8b46a, n: 8, flat: false, rock: 0xb8a888, grass: true },
    }[T]; if (!STYLE) return;
    // houses: walls, a roof (pitched, or flat with a low parapet), a door and windows; jungle huts stand on stilts
    const parts = [], wh = STYLE.stilts ? 1.6 : 0;
    parts.push(paintGeo(new THREE.BoxGeometry(6, 3.2, 5).translate(0, 1.6 + wh, 0), 0xffffff));
    if (STYLE.flat){ parts.push(paintGeo(new THREE.BoxGeometry(6.3, 0.35, 5.3).translate(0, 3.35 + wh, 0), STYLE.roof)); parts.push(paintGeo(new THREE.BoxGeometry(1.4, 0.9, 1.4).translate(1.6, 3.9 + wh, -1), STYLE.wall)); }
    else parts.push(paintGeo(prism(5.8, 2.2, 7).translate(0, 3.2 + wh, 0), STYLE.roof));
    parts.push(paintGeo(new THREE.BoxGeometry(1.1, 2.0, 0.08).translate(0, 1.0 + wh, 2.52), 0x3a2a1e));
    for (const x of [-2.0, 2.0]) parts.push(paintGeo(new THREE.BoxGeometry(1.0, 0.9, 0.08).translate(x, 1.9 + wh, 2.52), 0x24303a));
    for (const z of [-1.2, 1.2]) parts.push(paintGeo(new THREE.BoxGeometry(0.08, 0.9, 1.0).translate(3.02, 1.9 + wh, z), 0x24303a));
    if (STYLE.stilts){ for (const [x, z] of [[-2.7, -2.2], [2.7, -2.2], [-2.7, 2.2], [2.7, 2.2]]) parts.push(paintGeo(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 6).translate(x, 0.8, z), 0x5a4030)); parts.push(paintGeo(new THREE.BoxGeometry(1.0, 0.12, 2.4).rotateX(0.55).translate(0, 0.8, 3.4), 0x6a4a2a)); }
    if (T === 'snow') parts.push(paintGeo(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8).translate(1.8, 5.2, -1), 0x5a5050));   // chimney
    const houseGeo = mergeColored(parts), houses = [];
    // a village near the airport road, laid out along a little lane
    const vx = I.x - 40, vz = I.z - 300;
    for (let k = 0, tries = 0; k < STYLE.n && tries < 200; tries++){
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * (I.r - 120), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
      if (!clearAt(x, z, 6) || houses.some(h => Math.hypot(h[0] - x, h[2] - z) < 14) || Math.abs(Math.hypot(x - I.x, z - I.z) - 307) < 14 || Math.abs(x - (I.x - 170)) < 30) continue;
      const ry = Math.atan2(I.x - x, I.z - z) + (Math.random() - 0.5) * 0.5; houses.push([x, 0, z, ry]); islandBoxes.push({ x0: x - 3.4, x1: x + 3.4, z0: z - 3.4, z1: z + 3.4, h: 4.5 + wh }); k++;
    }
    void vx; void vz;
    if (houses.length){ const im = new THREE.InstancedMesh(houseGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), houses.length);
      houses.forEach(([x, y, z, ry], i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); M4.compose(V.set(x, y, z), Q, S.set(1, 1, 1)); im.setMatrixAt(i, M4); im.setColorAt(i, col.setHex(STYLE.wall).offsetHSL(0, 0, (Math.random() - 0.5) * 0.12)); });
      im.castShadow = im.receiveShadow = true; im.userData.cell = 320; im.userData.maxD = 1000; scene.add(im); }
    // boulders, from pebbles to rocks as big as a car (the big ones block the way)
    const rockGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++){ const k = 0.75 + 0.45 * Math.abs(Math.sin(q.getX(i) * 5.1 + q.getY(i) * 3.7 + q.getZ(i) * 4.3)); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.7, q.getZ(i) * k); } g.computeVertexNormals(); return g; })();
    const rocks = [];
    for (let k = 0, tries = 0; k < 140 && tries < 600; tries++){ const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * (I.r - 40), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, r = 0.3 + Math.pow(Math.random(), 3) * 2.6;
      if (!clearAt(x, z, r + 1) || Math.abs(Math.hypot(x - I.x, z - I.z) - 307) < 12 || Math.abs(x - (I.x - 170)) < 26) continue;
      rocks.push([x, r * 0.25, z, r]); if (r > 1.4) game.statics.push({ x, z, r: r * 0.8, perm: true }); k++; }
    if (rocks.length){ const im = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks.length);
      rocks.forEach(([x, y, z, r], i) => { Q.setFromEuler(E.set(Math.random() * 0.4, Math.random() * 6, Math.random() * 0.4)); M4.compose(V.set(x, y, z), Q, S.set(r, r, r)); im.setMatrixAt(i, M4); im.setColorAt(i, col.setHex(STYLE.rock).offsetHSL(0, 0, (Math.random() - 0.5) * 0.1)); });
      im.castShadow = im.receiveShadow = true; im.userData.cell = 320; im.userData.maxD = 420; scene.add(im); }
    // grass on the green islands
    if (STYLE.grass && windU){ const tufts = [];
      for (let k = 0; k < 2200; k++){ const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (I.r - 12), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (Math.abs(d - 307) < 9 || Math.abs(x - (I.x - 170)) < 22 || !onLand(x, z)) continue; tufts.push([x, z]); }
      if (!islandDetail.tuft){ islandDetail.tuft = new THREE.PlaneGeometry(1.0, 0.6).translate(0, 0.3, 0); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
        for (let k = 0; k < 14; k++){ const x = 4 + Math.random() * 56, h = 28 + Math.random() * 34, lean = (Math.random() - 0.5) * 14; g.fillStyle = `hsl(${85 + Math.random() * 25},${45 + Math.random() * 20}%,${28 + Math.random() * 18}%)`; g.beginPath(); g.moveTo(x - 2.5, 64); g.quadraticCurveTo(x + lean * 0.4, 64 - h * 0.6, x + lean, 64 - h); g.quadraticCurveTo(x + lean * 0.4 + 1, 64 - h * 0.6, x + 2.5, 64); g.fill(); }
        islandDetail.mat = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), alphaTest: 0.45, side: THREE.DoubleSide }); addSway(islandDetail.mat, 0.25, 0.05); }
      const im = new THREE.InstancedMesh(islandDetail.tuft, islandDetail.mat, tufts.length * 2);
      tufts.forEach(([x, z], i) => { const k = 0.7 + Math.random() * 0.8; for (const o of [0, 1]){ Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o * Math.PI / 2 + i); M4.compose(V.set(x, 0, z), Q, S.set(k, k, k)); im.setMatrixAt(i * 2 + o, M4); } });
      im.receiveShadow = true; im.userData.cell = 160; im.userData.maxD = 130; scene.add(im); }
  }
  ISLANDS.forEach(buildIsland);
  // waves calm down and break into foam around each island and the hill
  ISLANDS.forEach((I, i) => waterU.uIsl.value[i].set(I.x, I.z, I.r + 8)); waterU.uIsl.value[ISLANDS.length].set(HILL_C.x, HILL_C.z, HILL_C.r + 30);
  BRIDGES.forEach((B, i) => waterU.uBr.value[i].set(B.x0, B.z0, B.x1, B.z1));
  buildBridges();
  // ---- new islands: Neon Docks, Jungle Isle, Canyon Mesa, Coral Atoll ----
  function buildNewIsland(I, rx, rz0, rz1, spots, far){
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    const box = (w, h, d, mat, x, y, z, solid) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = GFX_HIGH; scene.add(m); if (solid) islandBoxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h }); return m; };
    I.blossomSpots = [];
    if (I.theme === 'docks'){
      // container yard: colourful stacks in rows with driving lanes between
      const CC = [0xc8302a, 0x2a5ac8, 0x1f9a8a, 0xe8892a, 0x3a8a3a, 0x7a3ac8, 0xd8c8a0, 0x2a2a32];
      const list = [];
      for (let gx = -40; gx <= 240; gx += 20) for (let gz = -220; gz <= 220; gz += 40){
        if (Math.abs(gz) < 30 || (gx > 80 && gx < 110)) continue;
        const x = I.x + gx, z = I.z + gz; if (Math.hypot(gx, gz) > 290 || Math.hypot(gx, gz) < 60 && gz < 0) continue;
        const n = 1 + Math.floor(Math.random() * 4);
        for (let k = 0; k < n; k++) list.push([x, k * 2.6, z, CC[Math.floor(Math.random() * CC.length)]]);
        islandBoxes.push({ x0: x - 1.4, x1: x + 1.4, z0: z - 6.2, z1: z + 6.2, h: n * 2.6 });
      }
      const cg = new THREE.BoxGeometry(2.6, 2.6, 12.2); cg.translate(0, 1.3, 0);
      const ribTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(0,0,0,.28)'; for (let x = 0; x < 64; x += 4) g.fillRect(x, 0, 1.5, 16); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); return t; })();
      const im = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ map: ribTex }), list.length);
      list.forEach(([x, y, z, c], i) => { M4.compose(v.set(x, y, z), q.identity(), sc.set(1, 1, 1)); im.setMatrixAt(i, M4); im.setColorAt(i, col.setHex(c)); });
      im.castShadow = im.receiveShadow = GFX_HIGH; scene.add(im);
      // gantry cranes along the quay
      const craneMat = new THREE.MeshLambertMaterial({ color: 0xe84a3a }), white = new THREE.MeshLambertMaterial({ color: 0xf4f0ea });
      for (const dz of [-160, 0, 160]){
        const x = I.x + 400, z = I.z + dz;
        for (const ox of [-9, 9]) for (const oz of [-7, 7]) box(1.4, 34, 1.4, craneMat, x + ox, 0, z + oz, true);
        box(20, 3, 16, craneMat, x, 34, z); box(110, 2.6, 4, white, x + 40, 38, z); box(6, 5, 6, craneMat, x - 6, 37, z);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(110, 0.3, 0.3), neonEdge2); neon.position.set(x + 40, 37.5, z + 2.2); scene.add(neon);
      }
      // cargo ship moored past the quay
      const hullMat = new THREE.MeshLambertMaterial({ color: 0x1f2f5a }), redMat = new THREE.MeshLambertMaterial({ color: 0xa82a2a });
      const sx = I.x + 560, sz = I.z;
      box(30, 4, 170, redMat, sx, -3, sz); box(30, 8, 170, hullMat, sx, 1, sz, true);
      const bow = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 12, 3, 1), hullMat); bow.rotation.y = Math.PI / 2; bow.scale.set(0.6, 1, 1); bow.position.set(sx, 3, sz + 89); scene.add(bow);
      box(26, 14, 14, white, sx, 9, sz - 70, true); box(18, 3, 10, white, sx, 23, sz - 70);
      const deck = []; for (let k = -5; k <= 4; k++) for (const ox of [-8.5, -5.8, -3.1, 3.1, 5.8, 8.5]) for (let h = 0; h < 2 + (k + 7) % 3; h++) deck.push([sx + ox, 9 + h * 2.6, sz + k * 13, CC[(k * 3 + h + Math.round(ox)) & 7]]);
      const dm = new THREE.InstancedMesh(cg, im.material, deck.length); deck.forEach(([x, y, z, c], i) => { M4.compose(v.set(x, y, z), q.identity(), sc.set(1, 1, 1)); dm.setMatrixAt(i, M4); dm.setColorAt(i, col.setHex(c)); }); scene.add(dm);
      islandBoxes.push({ x0: sx - 15, x1: sx + 15, z0: sz - 85, z1: sz + 85, h: 18 });
      // neon warehouses and kicker ramps for jumping between lanes
      const wh = new THREE.MeshLambertMaterial({ color: 0x4a4258 });
      for (const [dx, dz] of [[-60, -240], [40, -260], [-80, 230]]){ box(36, 12, 24, wh, I.x + dx, 0, I.z + dz, true); const n = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.4, 0.4), neonEdge); n.position.set(I.x + dx, 11.6, I.z + dz + 12.1); scene.add(n); }
      addKick(I.x + 95, I.z - 120, 'z'); addKick(I.x + 95, I.z + 120, 'z'); addKick(I.x + 150, I.z, 'x');
      const lab = makeLabel('NEON DOCKS', '#ff6fb5', 60); lab.position.set(I.x + 200, 60, I.z); scene.add(lab);
      I.blossomSpots.push([I.x + 307, 1.6, I.z + 90], [sx, 14, sz + 30]);
    } else if (I.theme === 'jungle'){
      // cliff with a waterfall pouring into a pool
      const rock = new THREE.MeshLambertMaterial({ color: 0x5a5a4a }), cx = I.x + 160, cz = I.z - 150;
      snowCone(I.x + 230, I.z - 230, 160, 210, '#2f4a2c', '#4a6a3a', null);
      box(70, 60, 30, rock, cx, 0, cz, true);
      const fallTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#9fe0f0'; g.fillRect(0, 0, 64, 256); for (let n = 0; n < 220; n++){ g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 8 + Math.random() * 30); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; })();
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(18, 60), new THREE.MeshLambertMaterial({ map: fallTex, emissive: 0x3a6a7a, transparent: true, opacity: 0.92 }));
      fall.position.set(cx, 30, cz + 15.2); scene.add(fall); I.fallTex = fallTex;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(22, 32), makeWaterMat(true, 0x38b8c8)); pool.rotation.x = -Math.PI / 2; pool.position.set(cx, 0.06, cz + 34); scene.add(pool);
      const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexEarly(), color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); mist.scale.set(30, 14, 1); mist.position.set(cx, 5, cz + 22); scene.add(mist);
      // stepped temple with a glowing shrine
      const stone = new THREE.MeshLambertMaterial({ color: 0x8a8670 }), tx = I.x - 40, tz = I.z + 170;
      for (let k = 0; k < 6; k++) box(44 - k * 7, 4, 44 - k * 7, stone, tx, k * 4, tz, k === 0);
      islandBoxes.push({ x0: tx - 22, x1: tx + 22, z0: tz - 22, z1: tz + 22, h: 24 });
      box(6, 5, 6, stone, tx, 24, tz); const glow = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7dffb0).multiplyScalar(HDR) })); glow.position.set(tx, 31, tz); scene.add(glow);
      for (let k = 0; k < 10; k++){ const a = k / 10 * Math.PI * 2, x = tx + Math.cos(a) * 40, z = tz + Math.sin(a) * 40; if (k % 3 === 2) continue; box(2.2, 6 + (k % 2) * 4, 2.2, stone, x, 0, z, true); }
      instTrees(spots(170, 40, I.r - 20, (x, z) => far(I.x + 230, I.z - 230, 170)(x, z) || far(tx, tz, 50)(x, z) || far(cx, cz + 20, 50)(x, z)), [
        { geo: G.cherryTrunk, mat: lambert(0x4a3a2a) }, { geo: G.cherryA, mat: lambert(0xffffff), color: c => c.setHSL(0.25 + Math.random() * 0.1, 0.55, 0.22 + Math.random() * 0.1) }]);
      instTrees(spots(60, 40, I.r - 20, (x, z) => far(tx, tz, 50)(x, z) || far(cx, cz + 20, 50)(x, z)), [{ geo: G.palmTrunk, mat: lambert(0x6a4a32) }, { geo: G.palmFrond, mat: new THREE.MeshLambertMaterial({ color: 0x2f8a3a, side: THREE.DoubleSide }) }]);
      I.blossomSpots.push([tx, 33, tz], [cx, 1.6, cz + 50]);
    } else if (I.theme === 'canyon'){
      // red rock mesas with striped layers, and a natural arch you can drive under
      const layers = [0xa8502a, 0xc8703a, 0x8a3a20, 0xd8905a];
      for (const [dx, dz, R, H] of [[120, -150, 55, 70], [230, 60, 40, 95], [40, 230, 34, 55], [-60, -40, 26, 40], [280, -230, 30, 60], [150, 200, 22, 75]]){
        const x = I.x + dx, z = I.z + dz;
        for (let k = 0; k < 4; k++){ const h = H / 4, m = new THREE.Mesh(new THREE.CylinderGeometry(R * (1 - k * 0.06) - 1, R * (1 - k * 0.06), h, 9), lambert(layers[k])); m.position.set(x, h * k + h / 2, z); m.rotation.y = k; m.castShadow = GFX_HIGH; scene.add(m); }
        islandBoxes.push({ x0: x - R * 0.8, x1: x + R * 0.8, z0: z - R * 0.8, z1: z + R * 0.8, h: H });
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(26, 6, 10, 28, Math.PI), lambert(0xb8603a)); arch.position.set(I.x + 20, 0, I.z - 200); arch.rotation.y = Math.PI / 2; arch.castShadow = GFX_HIGH; scene.add(arch);
      game.statics.push({ x: I.x + 20, z: I.z - 226, r: 6, perm: true }, { x: I.x + 20, z: I.z - 174, r: 6, perm: true });
      addKick(I.x - 20, I.z + 90, 'x'); addKick(I.x + 60, I.z - 60, 'z'); addKick(I.x - 80, I.z + 200, 'z');
      instTrees(spots(70, 40, I.r - 20, (x, z) => Math.hypot(x - I.x - 120, z - I.z + 150) < 70 || Math.hypot(x - I.x - 230, z - I.z - 60) < 55), [{ geo: G.cactus, mat: lambert(0x4a7a3a) }, { geo: G.cactusArm, mat: lambert(0x4a7a3a) }]);
      I.blossomSpots.push([I.x + 20, 3, I.z - 200], [I.x + 230, 98, I.z + 60]);
    } else if (I.theme === 'atoll'){
      // turquoise lagoon (real water: cars stop at its edge)
      const L = I.lagoon, lx = I.x + L.dx, lz = I.z + L.dz;
      const lag = new THREE.Mesh(new THREE.CircleGeometry(L.r, 48), makeWaterMat(true, 0x30d0c4)); lag.rotation.x = -Math.PI / 2; lag.position.set(lx, 0.05, lz); scene.add(lag);
      const ring = new THREE.Mesh(new THREE.RingGeometry(L.r, L.r + 6, 48), new THREE.MeshBasicMaterial({ color: 0xf4f0e0, transparent: true, opacity: 0.7 })); ring.rotation.x = -Math.PI / 2; ring.position.set(lx, 0.06, lz); scene.add(ring);
      // striped lighthouse with a turning beam
      const hx = I.x + 280, hz = I.z - 290, red = lambert(0xd83030), wht = lambert(0xf8f4f0);
      for (let k = 0; k < 6; k++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(3.4 - k * 0.3, 3.7 - k * 0.3, 5, 18), k % 2 ? red : wht); m.position.set(hx, 2.5 + k * 5, hz); m.castShadow = GFX_HIGH; scene.add(m); }
      const top = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 14), glassMat); top.position.set(hx, 31.5, hz); scene.add(top);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.5, 14), red); cap.position.set(hx, 34.2, hz); scene.add(cap);
      const lampG = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c0).multiplyScalar(HDR * 1.2) })); lampG.position.set(hx, 31.5, hz); scene.add(lampG);
      const beam = new THREE.Group(); beam.position.set(hx, 31.5, hz); scene.add(beam);
      const bm = new THREE.Mesh(new THREE.ConeGeometry(9, 120, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); bm.rotation.z = Math.PI / 2; bm.position.x = 60; beam.add(bm);
      I.beam = beam; islandBoxes.push({ x0: hx - 3.7, x1: hx + 3.7, z0: hz - 3.7, z1: hz + 3.7, h: 36 });
      // shipwreck on the beach and thatched huts around the lagoon
      const wood = lambert(0x6a4a32), wx = I.x + 60, wz = I.z + 380;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 36), wood); hull.position.set(wx, 1.5, wz); hull.rotation.set(0.12, 0.6, 0.35); hull.castShadow = GFX_HIGH; scene.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 18, 8), wood); mast.position.set(wx + 3, 9, wz - 2); mast.rotation.z = 0.6; scene.add(mast);
      game.statics.push({ x: wx, z: wz, r: 12, perm: true });
      const thatch = lambert(0xd8b46a), hutW = lambert(0x9a7a5a);
      for (let k = 0; k < 7; k++){ const a = -1.4 + k * 0.45, x = lx + Math.cos(a) * (L.r + 28), z = lz + Math.sin(a) * (L.r + 28); const w = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 3.4, 10), hutW); w.position.set(x, 1.7, z); scene.add(w); const r = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.6, 10), thatch); r.position.set(x, 5.2, z); r.castShadow = GFX_HIGH; scene.add(r); game.statics.push({ x, z, r: 3.2, perm: true }); }
      instTrees(spots(90, 40, I.r - 15, (x, z) => Math.hypot(x - lx, z - lz) < L.r + 40 || far(hx, hz, 20)(x, z) || far(wx, wz, 25)(x, z)), [{ geo: G.palmTrunk, mat: lambert(0x7a5a3a) }, { geo: G.palmFrond, mat: new THREE.MeshLambertMaterial({ color: 0x3a9a4a, side: THREE.DoubleSide }) }]);
      I.blossomSpots.push([hx, 38, hz], [wx, 4, wz - 16]);
    }
  }
  var _smokeTexEarly = null;
  function smokeTexEarly(){ return _smokeTexEarly || (_smokeTexEarly = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })()); }
  // ---- sea bridges: road deck on piers, neon rails, cable-stayed towers and street lamps ----
  function buildBridges(list){
    const roadTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#45464a'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#f2c14e'; for (let y = 0; y < 256; y += 64) g.fillRect(31, y, 2, 32); g.fillStyle = '#d8d0e0'; g.fillRect(3, 0, 2, 256); g.fillRect(59, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
    const concrete = lambert(0x8a8884), tower = new THREE.MeshStandardMaterial({ color: 0xe8e0f0, metalness: 0.3, roughness: 0.5 }), towerLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2040).multiplyScalar(HDR) });
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
    for (const B of list || BRIDGES){
      const ang = Math.atan2(B.dx, B.dz), mx = (B.x0 + B.x1) / 2, mz = (B.z0 + B.z1) / 2, tex = roadTex.clone(); tex.needsUpdate = true; tex.repeat.set(1, B.len / 30);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(B.w, 1.2, B.len + 8), [concrete, concrete, new THREE.MeshPhongMaterial({ map: tex, shininess: 30 }), concrete, concrete, concrete]);
      deck.position.set(mx, -0.58, mz); deck.rotation.y = ang; deck.receiveShadow = true; scene.add(deck);
      for (const sd of [-1, 1]){ const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, B.len + 8), sd > 0 ? neonEdge : neonEdge2); rail.position.set(mx + B.uz * sd * (B.w / 2), 0.45, mz - B.ux * sd * (B.w / 2)); rail.rotation.y = ang; scene.add(rail); }
      const piers = [], lamps = [];
      for (let t = 30; t < B.len; t += 60) piers.push([B.x0 + B.ux * t, B.z0 + B.uz * t]);
      for (let t = 20, n = 0; t < B.len; t += 50, n++) lamps.push([B.x0 + B.ux * t + B.uz * (n % 2 ? 1 : -1) * (B.w / 2 - 0.5), B.z0 + B.uz * t - B.ux * (n % 2 ? 1 : -1) * (B.w / 2 - 0.5), ang + (n % 2 ? -Math.PI / 2 : Math.PI / 2)]);
      const pg = new THREE.CylinderGeometry(2.2, 2.6, 14, 10); pg.translate(0, -7.6, 0);
      const pi = new THREE.InstancedMesh(pg, concrete, piers.length); piers.forEach(([x, z], i) => { M4.makeTranslation(x, 0, z); pi.setMatrixAt(i, M4); }); scene.add(pi);
      const pole = new THREE.CylinderGeometry(0.08, 0.12, 7, 8); pole.translate(0, 3.5, 0); const arm = new THREE.BoxGeometry(2.2, 0.1, 0.12); arm.translate(1.0, 6.9, 0); const head = new THREE.BoxGeometry(0.9, 0.16, 0.36); head.translate(2.0, 6.8, 0);
      for (const [geo, mat] of [[mergeGeos([pole, arm]), concrete], [head, lampHeadMat]]){ const im = new THREE.InstancedMesh(geo, mat, lamps.length); lamps.forEach(([x, z, r], i) => { q.setFromAxisAngle(Y, r - Math.PI / 2); M4.compose(v.set(x, 0, z), q, s1); im.setMatrixAt(i, M4); }); scene.add(im); }
      // cable-stayed towers: two pylons per tower, fans of cables down to the deck edges
      const cables = [];
      for (const f of [0.25, 0.5, 0.75]){
        const tx = B.x0 + B.ux * B.len * f, tz = B.z0 + B.uz * B.len * f;
        for (const sd of [-1, 1]){
          const px = tx + B.uz * sd * (B.w / 2 + 1.5), pz = tz - B.ux * sd * (B.w / 2 + 1.5);
          const p = new THREE.Mesh(new THREE.BoxGeometry(2, 46, 2), tower); p.position.set(px, 23, pz); p.rotation.y = ang; p.castShadow = GFX_HIGH; scene.add(p);
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), towerLight); tip.position.set(px, 46.6, pz); scene.add(tip);
          for (let k = 1; k <= 6; k++) for (const dir of [-1, 1]){ const d = k * 16 * dir; cables.push(px, 44 - k * 2, pz, px + B.ux * d, 0.8, pz + B.uz * d); }
          game.statics.push({ x: px, z: pz, r: 1.2, perm: true });
        }
        const beamM = new THREE.Mesh(new THREE.BoxGeometry(B.w + 5, 1.6, 1.6), tower); beamM.position.set(tx, 40, tz); beamM.rotation.y = ang + Math.PI / 2; scene.add(beamM);
      }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cables, 3));
      scene.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0xf4eef8 })));
    }
  }

  // planes
  // planes: a sleek private jet — lathe-turned fuselage, cockpit glass, cabin windows, swept wings with winglets,
  // T-tail, twin rear engines, moving flaps, folding landing gear and blinking navigation lights
  const PLANE_GEO = (() => {
    // fuselage profile: radius along the length (tail at -7, nose at +6.9). The tail cone sweeps up and the nose droops,
    // like a real business jet, instead of a straight tube with a point on each end
    const prof = [[-7.0, 0.06], [-6.6, 0.2], [-5.6, 0.45], [-4.2, 0.7], [-2.6, 0.84], [-1.0, 0.86], [3.2, 0.86], [4.3, 0.8], [5.2, 0.68], [5.9, 0.5], [6.4, 0.32], [6.75, 0.14], [6.9, 0.0]];
    const R = 0.86, lathe = (pts, seg, p0, pl, k) => { const g = new THREE.LatheGeometry(pts.map(([z, r]) => V2(r * (k || 1), z)), seg, p0, pl); g.rotateX(Math.PI / 2); g.scale(1, 1.05, 1); return bend(g); };
    function bend(g){
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++){ const z = p.getZ(i), r = rAt(z); p.setY(i, p.getY(i) + (R - r) * (z < 0 ? 0.85 : -0.3)); }
      g.computeVertexNormals(); return g;
    }
    function rAt(z){ for (let k = 1; k < prof.length; k++) if (z <= prof[k][0]){ const [z0, r0] = prof[k - 1], [z1, r1] = prof[k]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0); } return 0; }
    const body = lathe(prof, 32);
    // wrap-around windscreen and an accent stripe, both lying just on the skin
    const span = (z0, z1) => { const out = [[z0, rAt(z0)]]; for (const q of prof) if (q[0] > z0 && q[0] < z1) out.push(q); out.push([z1, rAt(z1)]); return out; };
    const cockpit = lathe(span(4.25, 5.15), 24, Math.PI - 1.15, 2.3, 1.006);
    const posts = mergeGeos([-0.62, 0, 0.62].map(a => lathe(span(4.22, 5.18), 1, Math.PI + a - 0.025, 0.05, 1.01)));
    const stripe = mergeGeos([lathe(span(-5.2, 5.7), 4, 1.36, 0.1, 1.004), lathe(span(-5.2, 5.7), 4, 2 * Math.PI - 1.46, 0.1, 1.004)]);
    const shape = (P, depth, bev) => { const s = new THREE.Shape(); s.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) s.lineTo(x, y); s.lineTo(P[0][0], P[0][1]); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3 }); };
    // main wing: swept and tapered, thick at the root and thin at the tips, angled up toward the tips (dihedral)
    const wing = shape([[0, 1.6], [6.3, -0.9], [6.6, -1.5], [6.0, -1.7], [0, -1.2], [-6.0, -1.7], [-6.6, -1.5], [-6.3, -0.9]], 0.2, 0.06); wing.rotateX(Math.PI / 2); wing.translate(0, -0.55, 0.4);
    { wing.computeBoundingBox(); const cy = (wing.boundingBox.min.y + wing.boundingBox.max.y) / 2, p = wing.attributes.position;
      for (let i = 0; i < p.count; i++){ const ax = Math.abs(p.getX(i)); p.setY(i, cy + (p.getY(i) - cy) * (1 - 0.6 * ax / 6.6) + ax * 0.085); } wing.computeVertexNormals(); }
    // winglets stand up from the tips, edge-on to the wind
    const winglet = shape([[0, 0], [0.8, 0], [0.32, 1.05], [0.04, 1.05]], 0.04, 0.02); winglet.rotateY(-Math.PI / 2); winglet.translate(0, 0, -0.5);
    const hstab = shape([[0, 0.6], [2.3, -0.4], [2.35, -0.8], [0, -0.7], [-2.35, -0.8], [-2.3, -0.4]], 0.05, 0.03); hstab.rotateX(Math.PI / 2);
    const fin = shape([[-0.3, 0], [2.7, 0], [1.25, 2.4], [-0.35, 2.4]], 0.1, 0.05); fin.rotateY(-Math.PI / 2); fin.translate(0.05, 0, 0);
    const nacelle = new THREE.LatheGeometry([V2(0.0, -1.3), V2(0.2, -1.3), V2(0.32, -1.1), V2(0.42, -0.5), V2(0.46, 0.4), V2(0.43, 1.0), V2(0.37, 1.2)], 22); nacelle.rotateX(Math.PI / 2);
    const intake = new THREE.CircleGeometry(0.35, 22), lip = new THREE.TorusGeometry(0.355, 0.035, 8, 26), spinner = new THREE.ConeGeometry(0.1, 0.2, 14).rotateX(Math.PI / 2);
    const windows = []; for (let k = 0; k < 7; k++) for (const sx of [-1, 1]){ const w = new THREE.SphereGeometry(0.15, 10, 8); w.scale(0.25, 1, 1.15); w.translate(sx * 0.835, 0.24, 2.6 - k * 0.72); windows.push(w); }
    return { body, wing, winglet, hstab, fin, nacelle, intake, lip, spinner, windows: mergeGeos(windows), cockpit, posts, stripe };
  })();
  const navRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2040).multiplyScalar(HDR) }), navGreen = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x30ff70).multiplyScalar(HDR) });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), intakeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.8, roughness: 0.3, envMap: game.envMap });
  /* the Storm Hawk X-9: an original single-seat stealth fighter. A faceted, chined body (flat panels to scatter radar),
     small canard wings at the front, cropped-delta wings, two tails tilted outward, side intakes, a gold-tinted bubble
     canopy, one big engine with a serrated nozzle and afterburner, and missiles on the wing pylons */
  const FIGHTER = (() => {
    // the body: rings of 8 points (a flattened diamond with sharp chines at the sides), joined into flat facets
    const ST = [[7.9, 0, 0, 0], [7.0, 0.22, 0.2, 0.16], [6.0, 0.48, 0.42, 0.34], [5.0, 0.72, 0.62, 0.48], [4.0, 0.9, 0.74, 0.56], [3.0, 1.15, 0.78, 0.62], [2.0, 1.55, 0.76, 0.7],
      [0.5, 1.8, 0.72, 0.76], [-1.5, 1.75, 0.66, 0.72], [-3.5, 1.5, 0.6, 0.64], [-5.3, 1.05, 0.52, 0.55], [-6.6, 0.66, 0.46, 0.48], [-7.0, 0.6, 0.44, 0.46]];
    const ring = ([z, w, t, b]) => [[0, t], [w * 0.55, t * 0.82], [w, 0.04], [w * 0.62, -b * 0.82], [0, -b], [-w * 0.62, -b * 0.82], [-w, 0.04], [-w * 0.55, t * 0.82]].map(([x, y]) => [x, y, z]);
    const pos = [], R = ST.map(ring);
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < 8; k++){ const a = R[i][k], b = R[i][(k + 1) % 8], c = R[i + 1][(k + 1) % 8], d = R[i + 1][k]; tri(a, c, d); tri(a, b, c); }
    const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.computeVertexNormals();
    // flat-topped trapezoid panels (wings, canards, tails) made from an outline in the x–z plane
    const plan = (pts, th) => { const sh = new THREE.Shape(pts.map(([x, z]) => V2(x, z))); const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: th * 0.35, bevelSize: th * 0.5, bevelSegments: 1 }); g.rotateX(Math.PI / 2); g.translate(0, th / 2, 0); return g; };
    const wingR = plan([[1.5, 1.4], [5.3, -2.15], [5.3, -3.15], [1.5, -4.3]], 0.1), wingL = wingR.clone().scale(-1, 1, 1);
    const canR = plan([[1.1, 3.25], [2.5, 2.35], [2.5, 1.95], [1.1, 1.95]], 0.06), canL = canR.clone().scale(-1, 1, 1);
    const stabR = plan([[0.8, -4.7], [3.1, -5.95], [3.1, -6.65], [0.8, -6.9]], 0.07), stabL = stabR.clone().scale(-1, 1, 1);
    // a tail fin: outline in the y–z plane, extruded thin across x
    const fin = (() => { const sh = new THREE.Shape([V2(-3.5, 0), V2(-5.6, 2.15), V2(-6.55, 2.15), V2(-6.45, 0)].map(v => V2(v.x, v.y))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1 }); g.rotateY(-Math.PI / 2); g.translate(0.04, 0, 0); return g; })();
    return { body, wingR, wingL, canR, canL, stabR, stabL, fin };
  })();
  /* ---- the jet afterburner: a real-looking flame out of the Storm Hawk's one big engine ----
     The nozzle petals glow orange-hot, then a long flame comes out: white-hot at the nozzle, yellow-orange in the middle,
     fading to blue at the tip, with a row of bright "shock diamonds" inside (the glowing knots real jet exhausts make when
     the gas comes out faster than sound). From behind you see the diamonds as bright rings stacked down the flame */
  const abGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 30, true); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2);
    const q = g.attributes.position; for (let i = 0; i < q.count; i++){ const t = -q.getZ(i), k = (1 + 0.18 * Math.sin(Math.min(1, t * 5) * Math.PI)) * (1 - 0.5 * t) * (1 - 0.65 * Math.pow(Math.max(0, (t - 0.7) / 0.3), 2)); q.setX(i, q.getX(i) * k); q.setY(i, q.getY(i) * k); }
    g.computeVertexNormals(); return g; })();
  const abMat = core => new THREE.ShaderMaterial({ uniforms: { uTime: nitroU.uTime, uHDR: nitroU.uHDR, uCore: { value: core ? 1 : 0 }, uK: { value: 0 }, uDry: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vT, vF, vAx, vAng; void main(){ vT = -position.z; vAng = atan(position.y, position.x); vec3 n = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 vd = normalize(-mv.xyz); float ln = length(n); vF = ln > 1e-5 ? abs(dot(n / ln, vd)) : 0.0; if (!(vF >= 0.0)) vF = 0.0;
    vec3 ax = (modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz; float la = length(ax); vAx = la > 1e-5 ? abs(dot(ax / la, vd)) : 0.0;
    gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uHDR, uCore, uK, uDry; varying float vT, vF, vAx, vAng;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      float t = clamp(vT, 0.0, 1.0), x = 1.0 - vF;                       // x: 0 down the middle of the flame, 1 at its edge
      float turb = n2(vec2(t * 9.0 - uTime * 26.0, vAng * 1.6)) * 0.6 + n2(vec2(t * 23.0 - uTime * 41.0, vAng * 3.2 + 7.0)) * 0.4;
      float body = max(pow(vF, mix(1.15, 2.2, uCore)), vAx * 0.35) * smoothstep(0.0, 0.035, t) * pow(1.0 - t, mix(1.1, 1.7, uCore)) * (0.65 + 0.55 * turb);
      vec3 c = mix(vec3(1.0, 0.92, 0.75), vec3(1.0, 0.6, 0.2), smoothstep(0.0, 0.12, t));
      c = mix(c, vec3(1.0, 0.33, 0.07), smoothstep(0.15, 0.5, t));
      c = mix(c, vec3(0.38, 0.42, 1.0), smoothstep(0.55, 0.95, t) * (1.0 - uCore * 0.6));
      c = mix(c, mix(vec3(0.75, 0.85, 1.0), vec3(0.3, 0.5, 1.0), t), uDry);   // engine on but no afterburner: a faint blue flame
      // shock diamonds: bright diamond-shaped knots in a row, getting smaller down the flame
      float ph = t * 6.0 - 0.15, tri = abs(fract(ph) - 0.5) * 2.0, w = 0.62 * (1.0 - tri) * (1.0 - t * 0.6);
      float dia = smoothstep(w, w - 0.16, x) * smoothstep(0.04, 0.1, t) * (1.0 - smoothstep(0.35, 0.8, t)) * uCore * (1.0 - uDry);
      vec3 o = c * body * (uCore > 0.5 ? 0.3 : 0.21) + vec3(1.0, 0.8, 0.5) * dia * 0.85;
      gl_FragColor = vec4(max(o * uK * (0.55 + uHDR * 0.42), vec3(0.0)), 1.0); }` });
  // a soft round spot used for the end-on shock-diamond rings and the glow on the runway
  const abRingTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,240,210,.85)'); r.addColorStop(0.62, 'rgba(255,170,90,.32)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  function addAfterburner(g, petalMat, linerMat){
    const N = -7.7, fl = new THREE.Group(); fl.position.set(0, 0, N); fl.visible = false; g.add(fl);
    const outer = new THREE.Mesh(abGeo, abMat(false)); outer.scale.set(0.62, 0.62, 1); fl.add(outer);
    const core = new THREE.Mesh(abGeo, abMat(true)); core.scale.set(0.4, 0.4, 0.62); fl.add(core);
    // end-on rings at each diamond: from behind they stack up into the bright knots you see looking into a real afterburner
    const rings = [];
    for (let i = 0; i < 5; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: abRingTex, color: new THREE.Color(1, 0.8, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.userData.t = (i + 0.65) / 6; fl.add(m); rings.push(m); }
    // a warm glow right at the nozzle (small: the flame itself does the work now)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, 0.62, 0.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.z = -0.15; fl.add(glow);
    for (const o of fl.children) o.castShadow = o.receiveShadow = false;
    // orange light thrown on the runway behind the jet
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 30), new THREE.MeshBasicMaterial({ map: abRingTex, color: 0xff7a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ground.rotation.order = 'YXZ'; ground.visible = false; scene.add(ground);
    // hot sparks and glowing bits that spit out of the nozzle
    const SN = 90, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 3), sl = new Float32Array(SN), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.16, map: glowTex, color: new THREE.Color(1, 0.7, 0.35).multiplyScalar(HDR), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    sparks.frustumCulled = false; sparks.visible = false; g.add(sparks);
    g.userData.ab = { fl, outer, core, rings, glow, ground, sparks, sp, sv, sl, petalMat, linerMat, k: 0, dry: 0, heat: 0, flash: 0, was: false, len: 0 };
  }
  const _abA = new THREE.Vector3(), _abB = new THREE.Vector3(), _abC = new THREE.Vector3();
  const heatHaze = { on: false, a: new THREE.Vector3(), b: new THREE.Vector3(), r: 1, k: 0 };
  function updateAfterburner(pl, ud, dt, on){
    const A = ud.ab; if (!A) return;
    const thr = pl && !pl.out ? pl.thr : 0;
    // switching it on: a bright flash, a deep "whump" and a kick
    if (on && !A.was){ A.flash = 1; A.k = Math.max(A.k, 0.5); game.shake = Math.max(game.shake, 0.5); afterburnerBang(); }
    if (!on && A.was && A.k > 0.4) afterburnerPop();
    A.was = on;
    A.k += ((on ? 1 : 0) - A.k) * Math.min(1, dt * (on ? 9 : 5));
    A.dry += ((!on && thr > 0.55 ? (thr - 0.55) / 0.45 : 0) - A.dry) * Math.min(1, dt * 4);
    A.heat += ((on ? 1 : thr * 0.32) - A.heat) * Math.min(1, dt * (on ? 1.4 : 0.45));   // metal heats fast and cools slowly
    A.flash = Math.max(0, A.flash - dt * 3.2);
    const vis = A.k > 0.01 || A.dry > 0.02; A.fl.visible = vis;
    // the nozzle petals and the inside of the engine glow from dull red to orange-white
    const h = A.heat;
    A.petalMat.emissive.setRGB(1.0 * h * h, 0.32 * h * h * h, 0.06 * h * h * h).multiplyScalar(0.9 + HDR * 0.25);
    A.linerMat.color.setRGB(0.09 + 1.1 * h, 0.05 + 0.6 * h * h, 0.04 + 0.25 * h * h * h).multiplyScalar(1 + (HDR - 1) * h * 0.6);
    if (vis){
      const fk = A.k + A.flash * 0.35, flick = 0.92 + Math.random() * 0.16, len = Math.max(A.k * 10.5 * (1 + A.flash * 0.35), A.dry * 2.4) * flick; A.len = len;
      A.outer.scale.set(0.62 * (1 + A.flash * 0.25), 0.62 * (1 + A.flash * 0.25), Math.max(0.01, len));
      A.core.scale.set(0.4, 0.4, Math.max(0.01, len * 0.66));
      A.outer.material.uniforms.uK.value = Math.max(fk, A.dry * 0.35); A.outer.material.uniforms.uDry.value = A.k > 0.3 ? 0 : A.dry;
      A.core.material.uniforms.uK.value = Math.max(fk, A.dry * 0.45); A.core.material.uniforms.uDry.value = A.k > 0.3 ? 0 : A.dry;
      for (const r of A.rings){ const t = r.userData.t, s = 0.62 * (1 - t * 0.55) * (0.9 + Math.random() * 0.15); r.position.z = -t * len * 0.66; r.scale.set(s, s, 1); r.material.opacity = A.k * (1 - t * 0.8) * 0.45; r.visible = A.k > 0.05; }
      A.glow.material.opacity = Math.min(1, A.k * 0.4 + A.dry * 0.2 + A.flash); A.glow.scale.setScalar(1.6 + A.k * 0.6 + A.flash * 9);
    }
    // runway glow: strongest on the ground, gone by about 30 m up
    const gk = (A.k * 0.85 + A.dry * 0.12 + A.flash * 0.6) * (pl ? clamp(1 - pl.y / 30, 0, 1) : 0);
    A.ground.visible = gk > 0.01;
    if (A.ground.visible){ const M = pl.mesh; M.updateMatrixWorld(); _abA.set(0, 0, -7.7 - 9).applyMatrix4(M.matrixWorld);
      A.ground.position.set(_abA.x, 0.07, _abA.z); A.ground.rotation.set(-Math.PI / 2, pl.h, 0); A.ground.material.opacity = Math.min(1, gk) * (0.85 + Math.random() * 0.15); }
    // sparks
    let alive = false; const SN = A.sl.length;
    for (let i = 0; i < SN; i++){
      if (A.sl[i] <= 0){ if (A.k > 0.3 && Math.random() < dt * (14 + A.flash * 120)){ const a = Math.random() * 6.283, r = Math.random() * 0.35; A.sp.set([Math.cos(a) * r, Math.sin(a) * r, -7.8], i * 3);
          A.sv.set([(Math.random() - 0.5) * 5, (Math.random() - 0.3) * 4, -(14 + Math.random() * 22)], i * 3); A.sl[i] = 0.25 + Math.random() * 0.45; }
        else { A.sp[i * 3 + 1] = -1e4; continue; } }
      A.sl[i] -= dt; alive = true; A.sv[i * 3 + 1] -= 6 * dt; for (let k = 0; k < 3; k++) A.sp[i * 3 + k] += A.sv[i * 3 + k] * dt;
    }
    A.sparks.visible = alive; if (alive) A.sparks.geometry.attributes.position.needsUpdate = true;
    // heat ripple: the hot gas behind the engine bends the light, so the picture wobbles there (drawn in the post-processing)
    heatHaze.k = pl && !pl.out ? Math.max(A.k, thr * 0.35, A.dry * 0.5) : 0;
    if (heatHaze.k > 0.01 && pl){ const M = pl.mesh; M.updateMatrixWorld(); heatHaze.a.set(0, 0, -7.9).applyMatrix4(M.matrixWorld); heatHaze.b.set(0, 0, -7.9 - 6 - A.len * 1.2).applyMatrix4(M.matrixWorld); heatHaze.r = 0.7 + A.k * 0.5; }
  }
  function hideAfterburner(ud){ const A = ud && ud.ab; if (!A) return; A.k = A.dry = A.flash = 0; A.was = false; A.fl.visible = false; A.ground.visible = false; A.sparks.visible = false; A.sl.fill(0); heatHaze.k = 0; }
  // put the heat ripple on screen: find where the nozzle and the end of the hot gas are in the picture
  function applyHeatHaze(cam){
    const u = post.u; if (!(heatHaze.k > 0.01) || !game.inPlane){ u.uHeatK.value = 0; return; }
    // work in the camera's own space so the end of the hot gas can be cut off where it passes the camera
    cam.updateMatrixWorld(); _abA.copy(heatHaze.a).applyMatrix4(cam.matrixWorldInverse); _abB.copy(heatHaze.b).applyMatrix4(cam.matrixWorldInverse);
    const zc = -(cam.near || 0.1) * 4; if (_abA.z > zc){ u.uHeatK.value = 0; return; }
    if (_abB.z > zc) _abB.lerp(_abA, (_abB.z - zc) / (_abB.z - _abA.z));
    _abA.applyMatrix4(cam.projectionMatrix); _abB.applyMatrix4(cam.projectionMatrix);
    _abC.set(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(heatHaze.r).add(heatHaze.a).project(cam);
    const asp = cam.aspect || 1, w = Math.hypot((_abC.x - _abA.x) * 0.5 * asp, (_abC.y - _abA.y) * 0.5);
    u.uHeatA.value.set(_abA.x * 0.5 + 0.5, _abA.y * 0.5 + 0.5); u.uHeatB.value.set(_abB.x * 0.5 + 0.5, _abB.y * 0.5 + 0.5);
    u.uHeatW.value = clamp(w, 0.004, 0.25); u.uHeatK.value = heatHaze.k * (game.camMode === 3 ? 0 : 1);
  }
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x3a2a10, metalness: 1, roughness: 0.08, envMap: game.envMap, envMapIntensity: 1.8, transparent: true, opacity: 0.88 });
  function makePlane(color, accent){
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    // stealth grey with a hint of the airport's colour, and the colour as an accent on the tails and stripes
    const body = fancyPaint(new THREE.Color(color).lerp(new THREE.Color(0x565d66), 0.84).getHex()), acc = fancyPaint(accent), F = FIGHTER;
    const dark = new THREE.MeshStandardMaterial({ color: 0x23252b, metalness: 0.5, roughness: 0.45, envMap: game.envMap }), lineMat = new THREE.MeshBasicMaterial({ color: 0x2c3036 });
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (parent || g).add(m); return m; };
    add(F.body, body);
    add(F.wingR, body, 0, -0.05, 0); add(F.wingL, body, 0, -0.05, 0);
    for (const [geo, sx] of [[F.canR, 1], [F.canL, -1]]){ const c = add(geo, acc, 0, 0.32, 0); c.rotation.z = sx * 0.08; }
    add(F.stabR, body, 0, 0.05, 0); add(F.stabL, body, 0, 0.05, 0);
    for (const sx of [-1, 1]){ const f = add(F.fin, acc, sx * 0.95, 0.42, 0); f.rotation.z = -sx * 0.45; }
    // bubble canopy with a frame, a seat and a head-up display glass inside
    const can = add(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), canopyMat, 0, 0.66, 4.0); can.scale.set(0.5, 0.48, 1.75);
    add(new THREE.TorusGeometry(0.5, 0.025, 6, 20, Math.PI), dark, 0, 0.66, 3.2).scale.set(1, 0.96, 1);
    add(new THREE.BoxGeometry(0.42, 0.55, 0.3), dark, 0, 0.9, 3.4).castShadow = false;
    // side intakes with a bump in front (no splitter plate) and a dark mouth
    for (const sx of [-1, 1]){
      const bump = add(new THREE.SphereGeometry(0.5, 12, 8), body, sx * 1.12, 0.12, 2.6); bump.scale.set(0.55, 0.7, 1.3);
      const mouth = add(new THREE.BoxGeometry(0.6, 0.66, 0.06), intakeMat, sx * 1.36, 0.06, 1.95); mouth.rotation.y = sx * 0.35;
      // weapons-bay door lines and panel seams on top and underneath
      for (const [z, l] of [[0.0, 3.2], [-3.4, 2.4]]) add(new THREE.BoxGeometry(0.015, 0.012, l), lineMat, sx * 0.45, -0.72, z).castShadow = false;
      add(new THREE.BoxGeometry(0.012, 0.012, 6), lineMat, sx * 0.62, 0.67, -1.5).castShadow = false;
      // missiles on pylons under each wing
      for (const x of [2.5, 3.9]){ add(new THREE.BoxGeometry(0.08, 0.22, 0.9), body, sx * x, -0.25, -2.1);
        const mis = add(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8dade, roughness: 0.4 }), sx * x, -0.48, -1.9);
        add(new THREE.ConeGeometry(0.09, 0.35, 10).rotateX(Math.PI / 2), dark, sx * x, -0.48, -0.53);
        for (let k = 0; k < 4; k++){ const fn = add(new THREE.BoxGeometry(0.02, 0.24, 0.3), dark, sx * x, -0.48, -2.95); fn.rotation.z = k * Math.PI / 2; fn.geometry = fn.geometry.clone().translate(0, 0.12, 0); }
        void mis; }
    }
    // the engine: a nozzle with serrated petals and a glowing burner disc
    add(new THREE.CylinderGeometry(0.5, 0.56, 0.8, 24, 1, true).rotateX(Math.PI / 2), dark, 0, 0.0, -7.25);
    // the petals and the inside of the nozzle get their own materials so they can glow hot when the afterburner is on
    const petalMat = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.75, roughness: 0.38, envMap: game.envMap, emissive: 0x000000 }), linerMat = new THREE.MeshBasicMaterial({ color: 0x181010, side: THREE.BackSide });
    add(new THREE.CylinderGeometry(0.47, 0.47, 0.75, 24, 1, true).rotateX(Math.PI / 2), linerMat, 0, 0, -7.3).castShadow = false;
    for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2, p = add(new THREE.BoxGeometry(0.22, 0.03, 0.34), petalMat, Math.cos(a) * 0.5, Math.sin(a) * 0.5, -7.72); p.rotation.set(0, 0, a + Math.PI / 2); p.rotateX(0.15); }
    for (let k = 0; k < 12; k++){ const a = (k + 0.5) / 12 * Math.PI * 2, p = add(new THREE.BoxGeometry(0.05, 0.02, 0.3), dark, Math.cos(a) * 0.53, Math.sin(a) * 0.53, -7.68); p.rotation.set(0, 0, a + Math.PI / 2); p.rotateX(0.15); }
    // turbine blades you can just see deep inside
    for (let k = 0; k < 16; k++){ const a = k / 16 * Math.PI * 2, b = add(new THREE.BoxGeometry(0.035, 0.36, 0.02), dark, Math.cos(a) * 0.2, Math.sin(a) * 0.2, -7.0); b.rotation.set(0.5, 0, a - Math.PI / 2); b.castShadow = false; }
    const burnerMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a }), flame = new THREE.Group(); flame.visible = false; g.add(flame);
    const burner = add(new THREE.CircleGeometry(0.44, 24).rotateY(Math.PI), burnerMat, 0, 0, -7.6);
    // flaps on the inner trailing edge
    const flaps = [];
    for (const sx of [-1, 1]){ const piv = new THREE.Group(); piv.position.set(sx * 2.6, -0.05, -3.7); g.add(piv); add(new THREE.BoxGeometry(1.8, 0.05, 0.5), body, 0, 0, -0.25, piv); flaps.push(piv); }
    // lights: red left tip, green right tip, white strobe on the tail, red belly beacon, landing lamps by the nose gear
    add(new THREE.SphereGeometry(0.09, 8, 6), navRed, 5.32, -0.02, -2.7); add(new THREE.SphereGeometry(0.09, 8, 6), navGreen, -5.32, -0.02, -2.7);
    const strobe = add(new THREE.SphereGeometry(0.1, 8, 6), strobeMat, 0.95 + 2.15 * Math.sin(0.45), 0.42 + 2.15 * Math.cos(0.45), -6.1);
    const beacon = add(new THREE.SphereGeometry(0.12, 8, 6), navRed, 0, -0.78, -0.5);
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.08, 10, 8), lampMat, sx * 0.25, -0.6, 4.9);
    // landing gear: nose leg plus two mains that fold up into the belly
    const gear = new THREE.Group(); g.add(gear);
    const wheelG = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16).rotateZ(Math.PI / 2);
    for (const [x, z] of [[0, 4.6], [1.3, -1.2], [-1.3, -1.2]]){
      const leg = new THREE.Group(); leg.position.set(x, -0.45, z); gear.add(leg);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 8), chromeMat); st.position.y = -0.3; leg.add(st);
      const wh = new THREE.Mesh(wheelG, tireMat); wh.position.set(0, -0.55, 0); wh.castShadow = true; leg.add(wh);
      leg.userData.side = x === 0 ? 0 : Math.sign(x);
    }
    g.userData = { burner, flame, gear, flaps, strobe, beacon, gearT: 0, fans: [], wingTip: 5.32, wingTipZ: -2.7, nozzleZ: -7.7 };
    bakeGroup(g, [burner, strobe, beacon]);
    // afterburner: a real jet flame with shock diamonds, a hot nozzle, sparks and light on the runway
    addAfterburner(g, petalMat, linerMat);
    // a white cloud cone round the plane as it gets close to the speed of sound
    const coneMat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uTime: nitroU.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; varying float vF; void main(){ vP = position; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uK, uTime; varying vec3 vP; varying float vF;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main(){ float t = clamp(-vP.z / 5.0 + 0.5, 0.0, 1.0), cl = n3(vP * 2.2 + vec3(0.0, 0.0, uTime * 3.0)) * 0.6 + n3(vP * 6.0 - vec3(uTime)) * 0.4;
        float a = uK * smoothstep(0.35, 0.75, cl) * (1.0 - t) * smoothstep(0.0, 0.15, t) * (0.4 + 0.6 * (1.0 - vF)); gl_FragColor = vec4(vec3(0.96, 0.97, 1.0), a * 0.85); }` });
    const vcone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5, 40, 6, true).rotateX(-Math.PI / 2), coneMat); vcone.position.set(0, 0.1, -0.6); vcone.visible = false; g.add(vcone); g.userData.vcone = vcone;
    scene.add(g); return g;
  }
  // white ribbons that trail behind the plane: wingtip vapour when going fast, contrails from the engines high up
  function makeTrail(n, width, col){
    col = col || [0.97, 0.98, 1.0];
    const pos = new Float32Array(n * 2 * 3), al = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < n - 1; i++){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(${col.map(v => v.toFixed(3)).join(', ')}, vA * uOp); }` }));
    m.frustumCulled = false; scene.add(m);
    const pts = []; return { m, pts, n, width, push(p, side){ pts.unshift([p.clone(), side.clone()]); if (pts.length > n) pts.pop();
        for (let i = 0; i < n; i++){ const q = pts[Math.min(i, pts.length - 1)], w = width * (1 + i / n * 2.5) * 0.5, k = i < pts.length ? (1 - i / n) : 0;
          pos.set([q[0].x - q[1].x * w, q[0].y - q[1].y * w, q[0].z - q[1].z * w, q[0].x + q[1].x * w, q[0].y + q[1].y * w, q[0].z + q[1].z * w], i * 6); al[i * 2] = al[i * 2 + 1] = k * k; }
        g.attributes.position.needsUpdate = true; g.attributes.aA.needsUpdate = true; } };
  }
  const SOUND = 343;   // the speed of sound at sea level, in metres per second
  const planeShadowMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 });
  if (GFX_HIGH) chennaiAirportDetail();
  const PLANE_COLS = [[0xfff3f8, 0xff4fa3], [0xff7a1a, 0x1c1c22], [0x5ef2ff, 0xfff3f8], [0xffd166, 0x8a6cff], [0x26203a, 0xff4fa3], [0xf4f4f8, 0x2f6bff], [0x1c1c22, 0xffd166], [0xff4fa3, 0xfff3f8], [0x9dff6a, 0x26203a]];
  const planes = [];
  game.inPlane = null; game.waypoint = null;
  AIRPORTS.forEach((A, i) => {
    const [c1, c2] = PLANE_COLS[i % PLANE_COLS.length];
    const pl = { mesh: makePlane(c1, c2), home: A, x: 0, y: 0, z: 0, h: 0, p: 0, r: 0, v: 0, thr: 0, crash: 0, air: 0 };
    pl.shadow = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), planeShadowMat.clone()); pl.shadow.rotation.x = -Math.PI / 2; scene.add(pl.shadow);
    respawnPlane(pl, A); planes.push(pl);
  });
  function respawnPlane(pl, A){ Object.assign(pl, { x: A.rx, z: A.rz0 + 40, y: 0, h: 0, p: 0, r: 0, v: 0, thr: 0, crash: 0, air: 0 }); pl.mesh.visible = true; syncPlane(pl); }
  function nearestAirport(x, z){ let best = AIRPORTS[0], bd = 1e12; for (const A of AIRPORTS){ const d = (A.rx - x) ** 2 + ((A.rz0 + A.rz1) / 2 - z) ** 2; if (d < bd){ bd = d; best = A; } } return best; }
  function syncPlane(pl){
    pl.mesh.position.set(pl.x, pl.y + 1.3, pl.z); pl.mesh.rotation.set(-pl.p, pl.h, -pl.r);
    const ud = pl.mesh.userData;
    ud.gearT += ((pl.y > 8 ? 1 : 0) - ud.gearT) * Math.min(1, game.gdt * 1.5);
    ud.gear.children.forEach(leg => { leg.rotation.x = ud.gearT * (leg.userData.side ? 1.5 : -1.6); leg.rotation.z = -leg.userData.side * ud.gearT * 0.3; });
    ud.gear.visible = ud.gearT < 0.97;
    const flapT = pl.y < 60 && pl.v < 70 ? -0.45 : 0; ud.flaps.forEach(f => { f.rotation.x += (flapT - f.rotation.x) * Math.min(1, game.gdt * 2); });
    ud.strobe.visible = (game.time * 1.6 % 1) < 0.08; ud.beacon.visible = (game.time * 1.1 % 1) < 0.5;
    const land = onLand(pl.x, pl.z);
    pl.shadow.visible = land && pl.y < 150 && pl.mesh.visible; pl.shadow.position.set(pl.x, 0.07, pl.z); pl.shadow.rotation.z = pl.h; pl.shadow.material.opacity = 0.55 * (1 - pl.y / 150);
  }
  const boom = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(boom);
  game.boomT = 0;
  function crashPlane(pl, msg){
    pl.out = false; pl.spaceVisit = false; pl.crash = 2.2; pl.mesh.visible = false; pl.shadow.visible = false; hideAfterburner(pl.mesh.userData);
    boom.position.set(pl.x, Math.max(1, pl.y + 1), pl.z); game.boomT = 1.2; game.shake = 1;
    banner(msg, 'Respawning at the nearest airport', 'var(--pink)'); blip(70, .6, 'sawtooth'); thunder(60);
    return 0;
  }
  function planeHits(pl){
    if (pl.y < 160){
      if (pl.x > -480 && pl.x < 480 && pl.z > -480 && pl.z < 480){ const i = Math.floor((pl.x + 480) / 80), j = Math.floor((pl.z + 480) / 80); for (const B of grid[i][j]) if (pl.x > B.x0 - 1.5 && pl.x < B.x1 + 1.5 && pl.z > B.z0 - 1.5 && pl.z < B.z1 + 1.5 && pl.y < B.h + 0.5) return true; }
      for (const B of islandBoxes) if (pl.x > B.x0 - 1.5 && pl.x < B.x1 + 1.5 && pl.z > B.z0 - 1.5 && pl.z < B.z1 + 1.5 && pl.y < B.h + 0.5) return true;
    }
    for (const c of skyCones){ const d = Math.hypot(pl.x - c.x, pl.z - c.z); if (d < c.R && pl.y < c.H * (1 - d / c.R) - 2) return true; }
    return false;
  }
  function enterPlane(pl){
    if (pl.crash > 0) return;
    game.inPlane = pl; game.onFoot = false; game.ped.mesh.visible = false; document.body.classList.add('flying');
    banner('STORM HAWK X-9', 'W throttle up · hold ↑ to lift off · A/D turn · Shift afterburner', 'var(--cyan)'); blip(500, .15, 'triangle');
  }
  function exitPlane(...a){ return api.exitPlane.apply(this, a); }   // wrappable: wrap('exitPlane', next => …)
  function exitPlaneBase(){
    const pl = game.inPlane;
    if (pl.y > 0.2 || pl.v > 6){ banner('', 'Land and stop to get out'); return; }
    Object.assign(game.ped, { x: pl.x + Math.cos(pl.h) * 8, z: pl.z - Math.sin(pl.h) * 8, h: pl.h, y: 0, vy: 0, vx: 0, vz: 0 });
    if (!onLand(game.ped.x, game.ped.z)){ game.ped.x = pl.x - Math.cos(pl.h) * 8; game.ped.z = pl.z + Math.sin(pl.h) * 8; }
    game.inPlane = null; game.onFoot = true; game.ped.mesh.visible = true; document.body.classList.remove('flying'); game.nosOn = false; pl.mesh.userData.flame.visible = false; hideAfterburner(pl.mesh.userData);
  }
  function updatePlane(...a){ return api.updatePlane.apply(this, a); }   // wrappable: wrap('updatePlane', next => …)
  function updatePlaneBase(dt){
    const pl = game.inPlane;
    if (pl.crash > 0){ pl.crash -= dt; if (pl.crash <= 0) respawnPlane(pl, nearestAirport(pl.x, pl.z)); setPrompt(''); return 0; }
    const up = raw.KeyW || (keys.gas && !raw.ArrowUp), dn = raw.KeyS || (keys.brake && !raw.ArrowDown);
    const climb = raw.ArrowUp || keys.up, dive = raw.ArrowDown || keys.down, steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    pl.thr = clamp(pl.thr + ((up ? 1 : 0) - (dn ? 1 : 0)) * 0.7 * dt, 0, 1);
    const cap = nosCap(), boost = !!keys.nos && game.nos > 0;
    // the afterburner drinks from the nitro tank, but slowly enough for a good long burn
    if (boost) game.nos = Math.max(0, game.nos - dt * 0.28); else game.nos = Math.min(cap, game.nos + dt * 0.15);
    if (admin.infNitro) game.nos = cap; game.nosOn = boost;
    // the air gets thinner the higher you go; jet engines need its oxygen, so they lose power and finally cut out
    const air = clamp(1 - (pl.y - 450) / 450, 0, 1);
    if (!pl.out && pl.y > 860){
      pl.out = true; pl.thr = 0; game.shake = 0.6; blip(90, .5, 'sawtooth'); setTimeout(() => blip(60, .5, 'sawtooth'), 180);
      banner('NO OXYGEN!', 'Edge of space! Jet engines need air to burn fuel, so yours just stopped. Falling back to Earth', 'var(--pink)'); game.bannerT = 5;
      if (!game.save.edgeVisit){ game.save.edgeVisit = true; addCash(5000); }   // once ever, not once per plane
    }
    if (pl.out){
      pl.thr = 0; game.nosOn = false;
      if (pl.y < 380){ pl.out = false; pl.thr = 0.6; banner('ENGINE RESTARTED', 'Thick air again! Pull up!', 'var(--cyan)'); game.bannerT = 3; blip(440, .2, 'triangle'); }
    }
    // ---- flight physics, real but friendly: engine thrust (less in thin air), air drag that jumps up near the speed of
    // sound (you need the afterburner to break through), extra drag when you pull hard turns, and gravity along your climb
    const ground = pl.y <= 0.05, pitchIn = (climb ? 1 : 0) - (dive ? 1 : 0), mach = pl.v / SOUND, VS = 62;
    const thrust = pl.out ? 0 : (pl.thr * 7.2 * admin.speed + (boost ? 20 : 0)) * (0.35 + 0.65 * air);
    const wave = 1 + 0.6 * LG.smoothK(0.82, 1.0, mach) * (1 - 0.45 * LG.smoothK(1.1, 1.5, mach));
    const drag = 9.2e-5 * pl.v * pl.v * wave * (0.3 + 0.7 * air) + (ground ? 0.25 + (keys.hand || (dn && pl.thr === 0) ? 9 : 0) : 0);
    const induced = ground ? 0 : 1.6 * Math.max(0, (pl.gLoad || 1) - 1) ** 2 * clamp(90 / Math.max(pl.v, 40), 0.3, 2.2);
    pl.v = Math.max(0, pl.v + (thrust - drag - induced - (ground ? 0 : 9.81 * Math.sin(pl.p))) * dt);
    // the wings only lift with enough speed: below about 220 km/h you stall, the nose drops and you sink.
    // How hard you can pull (and turn) grows with the square of your speed, up to 9 g
    const nMax = Math.min(9, (pl.v / VS) ** 2); pl.stall = !ground && pl.v < VS;
    if (ground){
      pl.h += steer * 1.0 * dt * clamp(pl.v / 6, 0, 1) * (pl.v > 30 ? 0.35 : 1);
      pl.r += (0 - pl.r) * Math.min(1, dt * 5); pl.gLoad = 1;
      if (pl.v > VS - 4 && pitchIn > 0) pl.p = Math.min(0.35, pl.p + 0.6 * dt); else pl.p = Math.max(0, pl.p - 0.8 * dt);
    } else {
      const qMax = Math.min(1.1, nMax * 9.81 / Math.max(pl.v, 20)); pl.p = clamp(pl.p + pitchIn * qMax * dt, -1.3, 1.3);
      pl.r += (steer * 1.15 - pl.r) * Math.min(1, dt * 2.8);
      let turn = 9.81 * Math.tan(pl.r) / Math.max(pl.v, 45) * 1.8; const tMax = nMax * 9.81 / Math.max(pl.v, 20); turn = clamp(turn, -tMax, tMax); pl.h += turn * dt;
      pl.gLoad = Math.min(9.5, Math.hypot(1, pl.v * turn / 9.81) + (pitchIn > 0 ? pl.v * qMax / 9.81 : pitchIn < 0 ? -0.6 : 0));
      if (pl.stall) pl.p -= (1 - (pl.v / VS) ** 2) * 1.2 * dt;
      if (pl.out) pl.p += (-0.9 - pl.p) * Math.min(1, dt * 0.5);   // no engine: the nose falls and you plunge
      // stall warning: a beeping horn
      if (pl.stall && pl.y > 5){ pl.warnT = (pl.warnT || 0) - dt; if (pl.warnT <= 0){ pl.warnT = 0.35; blip(880, .12, 'square'); } }
    }
    const vy = Math.sin(pl.p) * pl.v - (ground ? 0 : Math.max(0, VS - pl.v) * 0.5), cp = Math.cos(pl.p);
    pl.x += Math.sin(pl.h) * cp * pl.v * dt; pl.z += Math.cos(pl.h) * cp * pl.v * dt; pl.y += vy * dt;
    if (Math.abs(pl.x - 2500) > 8000 || Math.abs(pl.z) > 7000){ pl.x = clamp(pl.x, -5500, 10500); pl.z = clamp(pl.z, -7000, 7000); pl.h += Math.PI * dt; if (game.bannerT <= 0) banner('', 'Edge of the world · turning back'); }
    if (pl.y > 1400){ pl.y = 1400; pl.p = Math.min(pl.p, 0); }
    if (pl.y <= 0){
      if (!onLand(pl.x, pl.z)) return crashPlane(pl, 'SPLASH!');
      if (!ground && (vy < -15 || pl.p < -0.3 || Math.abs(pl.r) > 0.65)) return crashPlane(pl, 'CRASHED');
      if (!ground && pl.air > 4){ const A = nearestAirport(pl.x, pl.z), onRunway = Math.abs(pl.x - A.rx) < 22 && pl.z > A.rz0 && pl.z < A.rz1;
        // the bonus is for a real trip: landing back where you took off pays nothing
        if (onRunway && pl.fromA && A !== pl.fromA){ addCash(2000); banner('SMOOTH LANDING', `+₹2,000 · Welcome to ${A.name}`, 'var(--cyan)'); }
        else if (onRunway) banner('SMOOTH LANDING', `Welcome back to ${A.name} · fly to another airport for a bonus`, 'var(--cyan)');
        else banner('LANDED', 'Off-runway landing!', 'var(--peach)'); }
      pl.y = 0; if (pl.p < 0) pl.p = 0; pl.air = 0;
    } else if (pl.y > 3){ if (!pl.air) pl.fromA = nearestAirport(pl.x, pl.z); pl.air += dt; }
    if (planeHits(pl)) return crashPlane(pl, 'CRASHED');
    // flying away from the police works, but only after staying up and far away for a while, and it pays nothing
    if (game.heat > 0 && pl.y > 40){ pl.flee = (pl.flee || 0) + dt; if (pl.flee > 25){ pl.flee = 0; setHeat(0); banner('LOST THEM', 'Flying away earns no bounty', 'var(--cyan)'); } else if (game.bannerT <= 0) banner('', `Stay in the air to lose the police · ${Math.ceil(25 - pl.flee)} s`); }
    else pl.flee = 0;
    const ud = pl.mesh.userData; ud.flame.visible = false; updateAfterburner(pl, ud, dt, boost && !pl.out);
    { const hk = ud.ab ? ud.ab.heat : 0; if (pl.out || pl.thr < 0.05 && hk < 0.05) ud.burner.material.color.setHex(0x3a2a2a); else ud.burner.material.color.setRGB(1, 0.45 + hk * 0.45, 0.15 + hk * 0.55).multiplyScalar(0.7 + pl.thr * 0.5 + hk * (HDR - 0.4)); }
    if (ud.fans) for (const f of ud.fans) f.rotation.z += dt * (pl.out ? 1 : 6 + pl.thr * 40 + (boost ? 30 : 0));
    planeFx(pl, dt, boost);
    syncPlane(pl);
    setPrompt(pl.v > 240 && !pl.out ? `MACH ${(pl.v / SOUND).toFixed(2)}${pl.v >= SOUND ? ' · SUPERSONIC' : ' · Shift for afterburner'}` : ground && pl.v < 6 ? 'F · Get out' : pl.out ? `Engine off · no oxygen · falling (restarts below 380 m)` : pl.y > 450 ? `Thin air · oxygen ${Math.round(air * 100)}% · space at 900 m` : '');
    return pl.v;
  }
  // supersonic: a vapour cone near Mach 1, a sonic boom when you pass it, vapour from the wingtips, contrails up high
  const _fxv = new THREE.Vector3(), _fxs = new THREE.Vector3();
  function planeFx(pl, dt, boost){
    const ud = pl.mesh.userData, v = pl.v, mach = v / SOUND;
    if (!pl.trails) pl.trails = { wl: makeTrail(40, 0.18), wr: makeTrail(40, 0.18), el: makeTrail(60, 0.9), er: makeTrail(60, 0.9), sm: makeTrail(70, 1.3, [0.62, 0.6, 0.6]), boomT: 0 };
    const T = pl.trails, M = pl.mesh; M.updateMatrixWorld(); _fxs.set(1, 0, 0).transformDirection(M.matrixWorld);
    const pt = (x, y, z) => _fxv.set(x, y, z).applyMatrix4(M.matrixWorld);
    const wt = ud.wingTip || 6.62, wz = ud.wingTipZ || -1.6, nz = ud.nozzleZ || -6.5;
    T.wl.push(pt(wt, 0, wz), _fxs); T.wr.push(pt(-wt, 0, wz), _fxs); T.el.push(pt(0.25, 0, nz - 1), _fxs); T.er.push(pt(-0.25, 0, nz - 1), _fxs); T.sm.push(pt(0, 0, nz - 1.5), _fxs);
    const wingK = clamp((v - 110) / 120, 0, 1) * (pl.y > 2 ? 1 : 0), conK = clamp((pl.y - 180) / 150, 0, 1) * clamp(v / 80, 0, 1);
    for (const t of [T.wl, T.wr]) t.m.material.uniforms.uOp.value += (wingK * 0.8 - t.m.material.uniforms.uOp.value) * Math.min(1, dt * 4);
    for (const t of [T.el, T.er]) t.m.material.uniforms.uOp.value += (conK * 0.75 - t.m.material.uniforms.uOp.value) * Math.min(1, dt * 2);
    // a light smoke trail while the afterburner burns low down (thin air higher up carries it away)
    const smK = (ud.ab ? ud.ab.k : 0) * clamp(1 - (pl.y - 200) / 250, 0, 1) * 0.13; T.sm.m.material.uniforms.uOp.value += (smK - T.sm.m.material.uniforms.uOp.value) * Math.min(1, dt * 3);
    // the cone shows up just around Mach 1 and fades once you're through
    const ck = clamp(1 - Math.abs(mach - 0.98) / 0.1, 0, 1); ud.vcone.visible = ck > 0.01; ud.vcone.material.uniforms.uK.value = ck;
    if (mach >= 1 && !pl.supersonic){ pl.supersonic = true; T.boomT = 0.01; game.shake = Math.max(game.shake, 0.9); thunder(40); setTimeout(() => thunder(120), 120); banner('SONIC BOOM!', 'You broke the sound barrier: faster than 1,235 km/h!', 'var(--cyan)'); game.bannerT = 3;
      if (!T.ring){ T.ring = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide })); scene.add(T.ring); }
      T.ring.position.set(pl.x, pl.y + 1.3, pl.z); }
    if (mach < 0.93) pl.supersonic = false;
    if (T.ring && T.boomT > 0){ T.boomT += dt; const a = T.boomT / 1.4; T.ring.visible = a < 1; T.ring.scale.setScalar(5 + a * 160); T.ring.material.opacity = 0.35 * (1 - a); if (a >= 1) T.boomT = 0; }
    if (boost) game.shake = Math.max(game.shake, 0.12 + mach * 0.12);
  }
  /* cockpit views (press C to Driver view): a jet cockpit with a glass head-up display, and a rocket capsule with a round
     window and glowing screens. The cockpit is a model that sits around the camera */
  const HUDG = '#39ff8a';
  function screenTex(w, h){ const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); return { cv, ctx: cv.getContext('2d'), tex, t: 0 }; }
  const cockpits = {};
  function jetCockpit(){
    const g = new THREE.Group(), dark = new THREE.MeshLambertMaterial({ color: 0x24262c, emissive: 0x0c0d10 }), metal = new THREE.MeshLambertMaterial({ color: 0x4a4e58, emissive: 0x111216 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const panel = add(new THREE.BoxGeometry(1.1, 0.34, 0.3), dark, 0, -0.42, -0.74); panel.rotation.x = -0.45;
    add(new THREE.BoxGeometry(1.2, 0.05, 0.4), metal, 0, -0.215, -0.8).rotation.x = -0.1;
    // three screens: engine, attitude and radar
    const scr = [screenTex(256, 192), screenTex(256, 192), screenTex(256, 192)];
    scr.forEach((S, i) => { const m = add(new THREE.PlaneGeometry(0.24, 0.18), new THREE.MeshBasicMaterial({ map: S.tex }), (i - 1) * 0.29, -0.3, -0.585); m.rotation.x = -0.45; });
    // the head-up display: a tilted green glass in front of you
    const hud = screenTex(512, 420); const hm = add(new THREE.PlaneGeometry(0.3, 0.246), new THREE.MeshBasicMaterial({ map: hud.tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -0.1, -0.62); hm.rotation.x = -0.12;
    add(new THREE.BoxGeometry(0.34, 0.012, 0.06), metal, 0, -0.235, -0.6);
    // canopy frame: a hoop over your head, side rails, and the frame in front
    const bow = add(new THREE.TorusGeometry(0.62, 0.025, 6, 30, Math.PI), metal, 0, -0.18, -0.95); bow.scale.set(1, 1.05, 1);
    for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(0.05, 0.05, 1.8), metal, sx * 0.6, -0.2, -0.2); add(new THREE.BoxGeometry(0.22, 0.12, 0.7), dark, sx * 0.48, -0.42, -0.15); }
    // the stick between your knees and the throttle on the left
    add(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), dark, 0.0, -0.62, -0.4).rotation.x = 0.3;
    add(new THREE.BoxGeometry(0.06, 0.1, 0.06), dark, 0.0, -0.48, -0.45);
    add(new THREE.BoxGeometry(0.06, 0.09, 0.1), metal, -0.42, -0.36, -0.25);
    for (let k = 0; k < 10; k++){ const b = add(new THREE.BoxGeometry(0.018, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: [0x39ff8a, 0xffb040, 0xff4040][k % 3] }), -0.45 + k * 0.1, -0.415, -0.53); b.rotation.x = -0.45; }
    g.userData = { hud, scr }; return g;
  }
  function capsuleCockpit(){
    // the wall round the window: dark painted metal panels with rivets, darker toward the edges and shadowed next to the window
    const g = new THREE.Group(), wallTex = (() => { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#4a4f59'; x.fillRect(0, 0, N, N);
      x.strokeStyle = '#2c3038'; x.lineWidth = 3; for (let i = 0; i <= 8; i++){ const a = i / 8 * Math.PI * 2; x.beginPath(); x.moveTo(N / 2 + Math.cos(a) * N * 0.09, N / 2 + Math.sin(a) * N * 0.09); x.lineTo(N / 2 + Math.cos(a) * N * 0.7, N / 2 + Math.sin(a) * N * 0.7); x.stroke(); }
      for (const rr of [0.16, 0.3]){ x.beginPath(); x.arc(N / 2, N / 2, N * rr, 0, Math.PI * 2); x.stroke(); }
      x.fillStyle = '#6a707c'; for (let i = 0; i < 48; i++){ const a = i / 48 * Math.PI * 2; for (const rr of [0.175, 0.315]){ x.beginPath(); x.arc(N / 2 + Math.cos(a) * N * rr, N / 2 + Math.sin(a) * N * rr, 3, 0, Math.PI * 2); x.fill(); } }
      let gr = x.createRadialGradient(N / 2, N / 2, N * 0.08, N / 2, N / 2, N * 0.5); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.12, 'rgba(0,0,0,0.1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.85)');
      x.fillStyle = gr; x.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })();
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const W = 3; const wg = new THREE.RingGeometry(0.5, W, 64, 1), wp = wg.attributes.position, wuv = wg.attributes.uv; for (let i = 0; i < wp.count; i++) wuv.setXY(i, 0.5 + wp.getX(i) / (W * 2), 0.5 + wp.getY(i) / (W * 2));
    add(wg, new THREE.MeshBasicMaterial({ map: wallTex }), 0, 0, -0.62);
    // a chunky window frame: dark outer collar, a bright chrome lip catching the light, and a black rubber seal against the glass
    add(new THREE.TorusGeometry(0.515, 0.045, 16, 96), new THREE.MeshBasicMaterial({ color: 0x23262d }), 0, 0, -0.6);
    const lip = add(new THREE.TorusGeometry(0.478, 0.012, 10, 96), new THREE.MeshBasicMaterial({ color: 0x9aa3b0 }), 0, 0, -0.585);
    const hi = add(new THREE.TorusGeometry(0.535, 0.006, 6, 96, Math.PI * 0.7), new THREE.MeshBasicMaterial({ color: 0x7c8592 }), 0, 0, -0.565); hi.rotation.z = Math.PI * 0.15;
    add(new THREE.RingGeometry(0.455, 0.47, 96), new THREE.MeshBasicMaterial({ color: 0x07080a }), 0, 0, -0.588);
    for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; add(new THREE.CylinderGeometry(0.011, 0.013, 0.02, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: k % 3 ? 0x5a616c : 0x7a828e }), Math.cos(a) * 0.515, Math.sin(a) * 0.515, -0.548); }
    const scr = [screenTex(256, 192), screenTex(256, 192)];
    scr.forEach((S, i) => { const m = add(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshBasicMaterial({ map: S.tex }), (i ? 1 : -1) * 0.4, -0.29, -0.55); m.rotation.y = (i ? -1 : 1) * 0.3; });
    for (let k = 0; k < 12; k++) add(new THREE.CircleGeometry(0.008, 8), new THREE.MeshBasicMaterial({ color: [0x39ff8a, 0xffb040, 0x5ef2ff, 0xff4040][k % 4] }), -0.3 + (k % 6) * 0.12, -0.42 - Math.floor(k / 6) * 0.04, -0.6);
    g.userData = { scr }; return g;
  }
  function cockpitFor(kind, sc){ const key = kind + (sc === scene ? 'm' : 's'); if (!cockpits[key]){ cockpits[key] = kind === 'jet' ? jetCockpit() : capsuleCockpit(); sc.add(cockpits[key]); } return cockpits[key]; }
  function hideCockpits(except){ for (const k in cockpits) if (cockpits[k] !== except) cockpits[k].visible = false; }
  function placeCockpit(rig, cam){ rig.visible = true; rig.position.copy(cam.position); rig.quaternion.copy(cam.quaternion); }
  // the jet's head-up display: a pitch ladder that tilts with the wings, heading tape, speed, height, Mach and g
  function drawJetHUD(S, pl){
    const c = S.ctx, W = S.cv.width, H = S.cv.height; c.clearRect(0, 0, W, H); c.strokeStyle = c.fillStyle = HUDG; c.lineWidth = 2.5; c.font = '600 22px "Chakra Petch", monospace'; c.textAlign = 'center';
    c.save(); c.translate(W / 2, H / 2); c.rotate(pl.r); const ppd = 9;
    for (let d = -40; d <= 40; d += 5){ if (!d) continue; const y = (pl.p * 57.3 - d) * ppd; if (Math.abs(y) > H * 0.42) continue; const w = d % 10 ? 40 : 70; c.setLineDash(d < 0 ? [8, 6] : []); c.beginPath(); c.moveTo(-w - 30, y); c.lineTo(-30, y); c.moveTo(30, y); c.lineTo(w + 30, y); c.stroke(); c.setLineDash([]); if (!(d % 10)) { c.fillText(String(Math.abs(d)), -w - 52, y + 7); c.fillText(String(Math.abs(d)), w + 52, y + 7); } }
    const hy = pl.p * 57.3 * ppd; if (Math.abs(hy) < H * 0.45){ c.beginPath(); c.moveTo(-W * 0.4, hy); c.lineTo(-40, hy); c.moveTo(40, hy); c.lineTo(W * 0.4, hy); c.stroke(); }
    c.restore();
    c.beginPath(); c.moveTo(W / 2 - 30, H / 2); c.lineTo(W / 2 - 10, H / 2); c.lineTo(W / 2, H / 2 + 10); c.lineTo(W / 2 + 10, H / 2); c.lineTo(W / 2 + 30, H / 2); c.stroke();
    const hd = ((pl.h * 57.3) % 360 + 360) % 360; c.beginPath(); c.moveTo(W * 0.2, 40); c.lineTo(W * 0.8, 40); c.stroke();
    for (let d = Math.floor(hd / 10) * 10 - 30; d <= hd + 30; d += 10){ const x = W / 2 + (d - hd) * 5; c.beginPath(); c.moveTo(x, 40); c.lineTo(x, d % 30 ? 30 : 24); c.stroke(); if (!(d % 30)) c.fillText(String(((d % 360) + 360) % 360 / 10 | 0).padStart(2, '0'), x, 20); }
    c.textAlign = 'left'; c.strokeRect(14, H / 2 - 20, 92, 36); c.fillText(String(Math.round(pl.v * 3.6)), 22, H / 2 + 7);
    c.textAlign = 'right'; c.strokeRect(W - 106, H / 2 - 20, 92, 36); c.fillText(String(Math.round(pl.y)), W - 22, H / 2 + 7);
    c.textAlign = 'left'; c.fillText(`M ${(pl.v / SOUND).toFixed(2)}`, 18, H - 70); c.fillText(`G ${(pl.gLoad || 1).toFixed(1)}`, 18, H - 42); c.fillText(`THR ${Math.round(pl.thr * 100)}${game.nosOn ? ' AB' : ''}`, 18, H - 14);
    c.textAlign = 'right'; c.fillText('KM/H · M', W - 18, H - 14);
    if (pl.stall && game.time % 0.6 < 0.35){ c.textAlign = 'center'; c.font = '700 40px "Chakra Petch", monospace'; c.fillStyle = '#ff5a4a'; c.fillText('STALL', W / 2, H * 0.75); }
    S.tex.needsUpdate = true;
  }
  function drawGauge(S, title, rows, col){
    const c = S.ctx, W = S.cv.width, H = S.cv.height; c.fillStyle = '#05080a'; c.fillRect(0, 0, W, H); c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(4, 4, W - 8, H - 8);
    c.fillStyle = col; c.font = '700 20px "Chakra Petch", monospace'; c.textAlign = 'left'; c.fillText(title, 14, 30);
    rows.forEach(([k, v, f], i) => { const y = 64 + i * 38; c.font = '600 17px "Chakra Petch", monospace'; c.fillStyle = col; c.fillText(k, 14, y); c.textAlign = 'right'; c.fillText(v, W - 14, y); c.textAlign = 'left';
      if (f !== undefined){ c.strokeRect(14, y + 6, W - 28, 8); c.fillRect(14, y + 6, (W - 28) * clamp(f, 0, 1), 8); } });
    S.tex.needsUpdate = true;
  }
  function drawRadar(S, pl){
    const c = S.ctx, W = S.cv.width, H = S.cv.height; c.fillStyle = '#04080a'; c.fillRect(0, 0, W, H); c.strokeStyle = HUDG; c.lineWidth = 1.5;
    for (const r of [30, 60, 90]){ c.beginPath(); c.arc(W / 2, H - 10, r, Math.PI, 2 * Math.PI); c.stroke(); }
    const a = game.time * 2 % Math.PI; c.beginPath(); c.moveTo(W / 2, H - 10); c.lineTo(W / 2 - Math.cos(a) * 95, H - 10 - Math.sin(a) * 95); c.stroke();
    c.fillStyle = '#5ef2ff'; for (const A of AIRPORTS){ const dx = A.rx - pl.x, dz = (A.rz0 + A.rz1) / 2 - pl.z, s = Math.sin(-pl.h), co = Math.cos(-pl.h), rx = dx * co + dz * s, rz = -dx * s + dz * co, k = 90 / 3000; if (rz < 0 || Math.hypot(rx, rz) * k > 92) continue; c.fillRect(W / 2 - rx * k - 3, H - 10 - rz * k - 3, 6, 6); }
    c.fillStyle = HUDG; c.font = '700 18px "Chakra Petch", monospace'; c.fillText('RADAR', 12, 24); S.tex.needsUpdate = true;
  }
  function planeCam(...a){ return api.planeCam.apply(this, a); }   // wrappable: wrap('planeCam', next => …)
  function planeCamBase(dt){
    if (game.camMode === 3) return LG.jetPovCam(dt);
    hideCockpits(); if (game.inPlane.mesh.userData.canopy) game.inPlane.mesh.userData.canopy.visible = true;
    const pl = game.inPlane, fx = Math.sin(pl.h), fz = Math.cos(pl.h), back = 24 + pl.v * 0.05;
    const tgt = new THREE.Vector3(pl.x - fx * back, pl.y + 1.3 + 7 - Math.sin(pl.p) * back * 0.5, pl.z - fz * back);
    tgt.y = Math.max(tgt.y, 1.5);
    const k = 1 - Math.exp(-4 * dt), cp = Math.cos(pl.p);
    camPos.lerp(tgt, k); camLook.lerp(_camAim.set(pl.x + fx * 24 * cp, pl.y + 2.5 + Math.sin(pl.p) * 24, pl.z + fz * 24 * cp), Math.min(1, k * 2));
    camera.position.copy(camPos);
    if (game.shake > 0){ camera.position.x += wobble(game.time * 23) * game.shake * 2; camera.position.y += wobble(game.time * 19 + 7) * game.shake * 2; game.shake = Math.max(0, game.shake - dt * 2); }
    camera.lookAt(camLook); camera.rotateZ(-pl.r * 0.3);
  }
  function spawnIslandCars(){
    const spec = CARS.find(c => c.id === 'rally');
    for (const I of ISLANDS){ const c = newCar(makeCar(spec, 0xffd166, 'traffic'), spec); c.owned = false; c.fixed = true; c.x = I.carSpot[0]; c.z = I.carSpot[1]; c.h = 0; parked.push(c); syncMesh(c); }
    // a boat-car waits at the Coral Atoll dock for the lagoon race
    const tide = CARS.find(c => c.id === 'tide'), b = newCar(makeCar(tide, 0x30d0c4, 'traffic'), tide); b.owned = false; b.fixed = true; b.x = ACT_DOCK.x; b.z = ACT_DOCK.z; b.h = ACT_DOCK.h; parked.push(b); syncMesh(b);
  }

  /* ================= island activities: something different to do on every island ================= */
  // is there room here (on land, away from buildings, rocks and, if asked, trees)?
  function clearAt(x, z, r, trees){
    if (!onLand(x, z) || !onLand(x + r, z) || !onLand(x - r, z) || !onLand(x, z + r) || !onLand(x, z - r)) return false;
    for (const B of islandBoxes) if (x > B.x0 - r && x < B.x1 + r && z > B.z0 - r && z < B.z1 + r) return false;
    for (const S of game.statics) if (Math.hypot(x - S.x, z - S.z) < S.r + r) return false;
    for (const c of skyCones) if (Math.hypot(x - c.x, z - c.z) < c.R + r) return false;
    if (trees) for (const t of TREE_SPOTS) if (Math.abs(t[0] - x) < r + 3 && Math.abs(t[1] - z) < r + 3) return false;
    return true;
  }
  function clearNear(x, z, r, trees){
    for (let k = 0; k < 400; k++){ const a = k * 2.399, d = Math.sqrt(k) * 6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (clearAt(px, pz, r, trees)) return { x: px, z: pz }; }
    return { x, z };
  }
  const ACTS = [
    { type: 'blossom', name: 'Blossom Dash', color: 0xff9ec8, desc: 'Collect 12 glowing blossoms in 90 seconds' },
    { type: 'rally', name: 'Dune Rally', color: 0xffc46a, desc: 'Race through 8 gates over the sand. Sand is slippery, so brake early!' },
    { type: 'drift', name: 'Ice Drift', color: 0x9fe8ff, desc: 'Slide sideways on the snow and the frozen lake: score 6,000 drift points' },
    { type: 'lava', name: 'Lava Escape', color: 0xff5a1a, desc: 'The volcano is erupting! Dodge the lava bombs for 60 seconds' },
    { type: 'cargo', name: 'Cargo Run', color: 0x5ef2ff, desc: 'Pick up 3 containers in the yard and take them to the ship' },
    { type: 'relic', name: 'Lost Relics', color: 0x7dffb0, desc: 'Find 5 golden relics hidden in the jungle' },
    { type: 'football', name: 'Car Football', color: 0xffd166, desc: 'Push the giant ball into the goal 3 times' },
    { type: 'boat', name: 'Lagoon Boat Race', color: 0x30d0c4, desc: 'Sail the Tide Runner round 8 buoys: out to sea, then across into the lagoon' },
  ];
  const ACT_TYPES = {}; for (const a of ACTS) ACT_TYPES[a.type] = a;
  const ACT_DOCK = (() => { const I = ISLANDS[7], p = clearNear(I.x, I.z + I.r - 30, 4); return { x: p.x, z: p.z, h: 0 }; })();
  ACTS.forEach((A, i) => {
    const I = ISLANDS[i], p = A.type === 'boat' ? clearNear(ACT_DOCK.x + 12, ACT_DOCK.z - 6, 5) : clearNear(I.x - 108, I.z - 292, 6);
    const g = Object.assign({ x: p.x, z: p.z, act: true, isl: I, cd: 0 }, A); g.beacon = makeBeacon(A.color, A.name.toUpperCase()); g.beacon.position.set(g.x, 0, g.z); GIVERS.push(g); A.giver = g;
  });
  // shared props: glowing pickups, lava bombs, the football and goal, buoys, a container to carry
  const hdrCol = c => new THREE.Color(c).multiplyScalar(HDR * 0.9);
  const actPick = []; { const geo = new THREE.OctahedronGeometry(0.9, 0);
    for (let i = 0; i < 12; i++){ const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), m = new THREE.Mesh(geo, mat); m.position.y = 1.7; g.add(m);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(6, 6, 1); gl.position.y = 1.7; g.add(gl);
      g.visible = false; scene.add(g); actPick.push({ g, m, gl, on: false, x: 0, z: 0 }); } }
  const actBombs = []; for (let i = 0; i < 7; i++){
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10), new THREE.MeshBasicMaterial({ color: hdrCol(0xff6a1a) })), ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a10, transparent: true, depthWrite: false }));
    m.visible = ring.visible = false; scene.add(m, ring); actBombs.push({ m, ring, on: false }); }
  const ballTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1a1a22';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++){ const x = i * 42.7 + (j % 2) * 21, y = 16 + j * 32; g.beginPath(); for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 9); } g.fill(); }
    return new THREE.CanvasTexture(c); })();
  const ball = { m: new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 18), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.5, metalness: 0 })), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1.5, kg: 90 };
  ball.m.castShadow = true; ball.m.visible = false; scene.add(ball.m);
  const goalG = new THREE.Group(); { const post = new THREE.MeshLambertMaterial({ color: 0xffffff }), net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
    for (const s of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 10), post); p.position.set(s * 7, 3, 0); goalG.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14.6, 10), post); bar.rotation.z = Math.PI / 2; bar.position.y = 6; goalG.add(bar);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6, 14, 6), net); back.position.set(0, 3, -4); goalG.add(back);
    for (const s of [-1, 1]){ const side = new THREE.Mesh(new THREE.PlaneGeometry(4, 6, 4, 6), net); side.rotation.y = Math.PI / 2; side.position.set(s * 7, 3, -2); goalG.add(side); }
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(14, 4, 14, 4), net); roof.rotation.x = Math.PI / 2; roof.position.set(0, 6, -2); goalG.add(roof);
    goalG.visible = false; scene.add(goalG); }
  const fieldLines = new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); fieldLines.visible = false; scene.add(fieldLines);
  const actBuoys = []; { const geo = new THREE.CylinderGeometry(0.9, 1.2, 2.6, 14), band = new THREE.CylinderGeometry(1.0, 1.05, 0.5, 14);
    for (let i = 0; i < 8; i++){ const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xff6a1a }))); const w = new THREE.Mesh(band, new THREE.MeshLambertMaterial({ color: 0xffffff })); w.position.y = 0.6; g.add(w); g.visible = false; scene.add(g); actBuoys.push(g); } }
  const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 3.6), new THREE.MeshLambertMaterial({ color: 0xc8302a })); cargoBox.visible = false; scene.add(cargoBox);
  function actCleanup(){
    for (const p of actPick){ p.on = false; p.g.visible = false; } for (const b of actBombs){ b.on = false; b.m.visible = b.ring.visible = false; }
    ball.m.visible = goalG.visible = fieldLines.visible = false; for (const b of actBuoys) b.visible = false; cargoBox.visible = false;
  }
  function placePicks(m, n, col, rmin, rmax, trees){
    const I = m.g.isl; m.picks = [];
    for (let i = 0; i < n; i++){
      let p = null; for (let k = 0; k < 80 && !p; k++){ const a = Math.random() * Math.PI * 2, d = rmin + Math.random() * (rmax - rmin), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (clearAt(x, z, 2.5, trees) && m.picks.every(q => Math.hypot(q.x - x, q.z - z) > 40)) p = { x, z }; }
      if (!p) p = clearNear(I.x + (Math.random() - .5) * 300, I.z + (Math.random() - .5) * 300, 2.5);
      const P = actPick[i]; P.on = true; P.x = p.x; P.z = p.z; P.g.position.set(p.x, 0, p.z); P.g.visible = true; P.m.material.color.copy(hdrCol(col)); P.gl.material.color.setHex(col); m.picks.push(P);
    }
  }
  function gateCourse(m, n, radii){
    const I = m.g.isl; m.gates = [];
    for (let i = 0; i < n; i++){ const a = -Math.PI / 2 + (i + 1) / (n + 1) * Math.PI * 2 * 0.95, r = radii[i % radii.length]; m.gates.push(clearNear(I.x + Math.cos(a) * r, I.z + Math.sin(a) * r, 5)); }
    m.gi = 0; setObjective(m.gates[0], m.g.color);
  }
  function actStart(m){
    const g = m.g, I = g.isl, t = g.type; m.count = 0;
    if (t === 'blossom'){ m.limit = 90; m.reward = 6000; placePicks(m, 12, 0xff9ec8, 50, I.r - 40, false); objMarker.visible = false; }
    if (t === 'rally'){ m.limit = 110; m.reward = 8000; gateCourse(m, 8, [210, 380, 150, 330]); }
    if (t === 'drift'){ m.limit = 60; m.reward = 7000; m.need = 6000; m.combo = 0; objMarker.visible = false; }
    if (t === 'lava'){ m.limit = 60; m.reward = 9000; m.hits = 0; m.next = 1.5; m.crater = { x: I.x + 170, y: 226, z: I.z - 60 }; objMarker.visible = false; }
    if (t === 'cargo'){ m.limit = 150; m.reward = 9000; m.need = 3; m.stage = 'pick'; cargoPoint(m); }
    if (t === 'relic'){ m.limit = 180; m.reward = 10000; placePicks(m, 5, 0xffd166, 80, I.r - 40, false); for (const P of m.picks) P.gl.scale.set(3, 3, 1); objMarker.visible = false; }
    if (t === 'football'){ m.limit = 120; m.reward = 8000; m.need = 3; footballSetup(m); objMarker.visible = false; }
    if (t === 'boat'){
      if (!game.player.spec.amphib){ banner('NEED A BOAT', 'Get in the Tide Runner parked at the dock', 'var(--cyan)'); return false; }
      m.limit = 150; m.reward = 12000; m.gates = [];
      for (let i = 0; i < 6; i++){ const a = Math.PI / 2 - (i + 1) / 7 * Math.PI * 2, r = I.r + 70; m.gates.push({ x: I.x + Math.cos(a) * r, z: I.z + Math.sin(a) * r, sea: true }); }
      const L = I.lagoon; m.gates.push({ x: I.x + L.dx - L.r * 0.4, z: I.z + L.dz, lag: true }, { x: I.x + L.dx + L.r * 0.45, z: I.z + L.dz + 20, lag: true });
      m.gates.forEach((q, i) => { actBuoys[i].position.set(q.x + 7, 0, q.z); actBuoys[i].visible = true; });
      m.gi = 0; setObjective(m.gates[0], g.color);
    }
    return true;
  }
  function cargoPoint(m){
    const I = m.g.isl;
    if (m.stage === 'pick'){ let p = null; for (let k = 0; k < 60 && !p; k++){ const x = I.x + Math.random() * 260 - 30, z = I.z + (Math.random() - .5) * 420; if (clearAt(x, z, 4)) p = { x, z }; } setObjective(p || clearNear(I.x + 90, I.z, 4), 0x5ef2ff); }
    else setObjective(clearNear(I.x + 470, I.z + (Math.random() - .5) * 140, 5), 0xffd166);
  }
  function footballSetup(m){
    const I = m.g.isl; let best = null;
    for (let k = 0; k < 300; k++){
      const a = Math.random() * Math.PI * 2, d = Math.random() * 250, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = Math.random() * Math.PI;
      let bad = 0; for (let u = -1; u <= 1; u += 0.25) for (const v of [-1, 0, 1]){ const px = x + Math.sin(h) * u * 42 + Math.cos(h) * v * 16, pz = z + Math.cos(h) * u * 42 - Math.sin(h) * v * 16; if (!clearAt(px, pz, 3)) bad += 10; }
      for (const t of TREE_SPOTS) if (Math.hypot(t[0] - x, t[1] - z) < 45) bad++;
      if (!best || bad < best.bad) best = { x, z, h, bad };
    }
    m.field = best; const fx = Math.sin(best.h), fz = Math.cos(best.h);
    m.goal = { x: best.x + fx * 40, z: best.z + fz * 40, fx, fz };
    goalG.position.set(m.goal.x, 0, m.goal.z); goalG.rotation.y = best.h + Math.PI; goalG.visible = true;
    fieldLines.position.set(best.x, 0.04, best.z); fieldLines.visible = true; resetBall(m);
  }
  function resetBall(m){ m.prevA = m.prevS = undefined; Object.assign(ball, { x: m.field.x, y: 6, z: m.field.z, vx: 0, vy: 0, vz: 0 }); ball.m.visible = true; }
  // the ball: real gravity, bounces that lose energy, rolling friction, air drag, and car hits shared by weight
  const _bq = new THREE.Quaternion(), _bax = new THREE.Vector3();
  function stepBall(dt){
    ball.vy -= game.GRAV * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    const sp = Math.hypot(ball.vx, ball.vz), drag = Math.exp(-0.012 * sp * dt);
    if (ball.y <= ball.r){ ball.y = ball.r; if (ball.vy < -1.5){ ball.vy = -ball.vy * 0.55; blip(140, .06, 'triangle'); } else ball.vy = 0;
      const roll = Math.max(0, 1 - 0.9 * dt / Math.max(sp, 0.01)); ball.vx *= roll * drag; ball.vz *= roll * drag; } else { ball.vx *= drag; ball.vz *= drag; }
    const pre = { x: ball.x, z: ball.z }; collideWorld(ball, ball.r);
    if (!game.onFoot && game.player && ball.y < 3.5){
      const dx = ball.x - game.player.x, dz = ball.z - game.player.z, d = Math.hypot(dx, dz), R = ball.r + 1.7;
      if (d < R && d > 1e-3){ const nx = dx / d, nz = dz / d; ball.x = game.player.x + nx * R; ball.z = game.player.z + nz * R;
        const rel = (ball.vx - game.player.vx) * nx + (ball.vz - game.player.vz) * nz;
        if (rel < 0){ const m1 = ball.kg, m2 = massKg(game.player), J = -(1.6) * rel / (1 / m1 + 1 / m2); ball.vx += J * nx / m1; ball.vz += J * nz / m1; ball.vy += Math.min(8, J / m1 * 0.25); game.player.vx -= J * nx / m2; game.player.vz -= J * nz / m2; blip(110, .1, 'square'); } }
    }
    ball.m.position.set(ball.x, ball.y, ball.z);
    const mv = Math.hypot(ball.x - pre.x, ball.z - pre.z) + sp * dt; if (sp > 0.05){ _bax.set(ball.vz, 0, -ball.vx).normalize(); _bq.setFromAxisAngle(_bax, sp * dt / ball.r); ball.m.quaternion.premultiply(_bq); }
  }
  function updateBombs(m, dt){
    m.next -= dt;
    if (m.next <= 0){ const b = actBombs.find(q => !q.on); m.next = Math.max(0.7, 2.2 - m.t * 0.025);
      const F = game.onFoot ? game.ped : game.player;   // the bombs follow you whether you drive or run
      if (b){ const lead = 0.8 + Math.random() * 0.8, tx = F.x + (F.vx || 0) * lead + (Math.random() - .5) * (game.onFoot ? 12 : 24), tz = F.z + (F.vz || 0) * lead + (Math.random() - .5) * (game.onFoot ? 12 : 24), T = 2.6;
        Object.assign(b, { on: true, t: 0, T, x: m.crater.x, y: m.crater.y, z: m.crater.z, tx, tz, vx: (tx - m.crater.x) / T, vz: (tz - m.crater.z) / T, vy: (0 - m.crater.y + 0.5 * game.GRAV * T * T) / T });
        b.m.visible = b.ring.visible = true; b.ring.position.set(tx, 0.06, tz); } }
    for (const b of actBombs){ if (!b.on) continue;
      b.t += dt; b.vy -= game.GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.m.position.set(b.x, b.y, b.z);
      const k = b.t / b.T; b.ring.material.opacity = 0.25 + 0.6 * k; b.ring.scale.setScalar(1.3 - k * 0.3);
      if (b.y <= 0.5){ b.on = false; b.m.visible = b.ring.visible = false; LG.emitSparks(b.tx, 0.6, b.tz, 26); blip(70, .35, 'sawtooth');
        const F = game.onFoot ? game.ped : game.player, d = Math.hypot(F.x - b.tx, F.z - b.tz); game.shake = Math.max(game.shake, clamp(1 - d / 40, 0, 0.7));
        if (d < 4 && game.onFoot){ m.hits++; game.ped.vx = (game.ped.x - b.tx) / (d || 1) * 8; game.ped.vz = (game.ped.z - b.tz) / (d || 1) * 8; game.ped.vy = 6; banner('', `HIT BY LAVA! ${3 - m.hits} left`, 'var(--pink)'); }
        else if (d < 5.5 && !game.onFoot){ m.hits++; LG.damageCar(game.player, 0.18, (game.player.x - b.tx) / (d || 1), (game.player.z - b.tz) / (d || 1)); game.player.vx += (game.player.x - b.tx) / (d || 1) * 9; game.player.vz += (game.player.z - b.tz) / (d || 1) * 9; game.player.vy = 4; game.player.y += 0.05; banner('', `HIT BY LAVA! ${3 - m.hits} left`, 'var(--pink)'); } } }
  }
  function actUpdate(m, dt, speed){
    const t = m.type, I = m.g.isl, f = focus();
    if (Math.hypot(f.x - I.x, f.z - I.z) > I.r + (t === 'boat' ? 260 : 120)) return { fail: 'You left ' + I.name };
    for (const P of actPick) if (P.on){ P.m.rotation.y += dt * 2; P.m.position.y = 1.7 + Math.sin(game.time * 3 + P.x) * 0.3; }
    if (t === 'blossom' || t === 'relic'){
      if (game.onFoot) return t === 'blossom' ? 'Get back in a car to collect blossoms' : 'Get back in a car to find the relics';   // these are driving activities
      for (const P of m.picks) if (P.on && Math.hypot(f.x - P.x, f.z - P.z) < 5){ P.on = false; P.g.visible = false; m.count++; blip(900 + m.count * 80, .12, 'triangle'); LG.emitSparks(P.x, 1.6, P.z, 10); }
      const left = m.picks.filter(P => P.on), n = m.picks.length;
      if (!left.length) return true;
      if (t === 'blossom') return `Blossoms: ${m.count} / ${n}`;
      const d = Math.min(...left.map(P => Math.hypot(f.x - P.x, f.z - P.z)));
      return `Relics: ${m.count} / ${n} · nearest ${Math.round(d)} m ${d < 40 ? '· very close!' : d < 120 ? '· warm' : '· cold'}`;
    }
    if (t === 'rally' || t === 'boat'){
      const G = m.gates[m.gi], d = Math.hypot(f.x - G.x, f.z - G.z);
      if (t === 'boat' && !game.player.spec.amphib) return { fail: 'You left the boat' };
      if (!game.onFoot && d < (t === 'boat' ? 14 : 11)){ m.gi++; blip(700 + m.gi * 70, .12, 'triangle'); if (t === 'boat') actBuoys[m.gi - 1].visible = false; if (m.gi >= m.gates.length) return true; setObjective(m.gates[m.gi], m.g.color); }
      if (t === 'boat') actBuoys.forEach((b, i) => { if (b.visible){ const W = seaHeight(b.position.x, b.position.z); b.position.y = m.gates[i].lag ? -0.3 : W.h - 0.4; b.rotation.z = W.dx * 0.5; } });
      return `${t === 'boat' ? 'Buoy' : 'Gate'} ${m.gi + 1} / ${m.gates.length} · ${Math.round(d)} m${game.player.surf ? ' · on ' + game.player.surf.name : ''}`;
    }
    if (t === 'drift'){
      const slip = Math.abs(game.player.slip || 0);
      if (!game.onFoot && slip > 1.5 && speed > 5){ m.combo += dt; m.count += slip * speed * dt * (1 + Math.min(2, m.combo * 0.5)) * 1.8; } else m.combo = Math.max(0, m.combo - dt * 2);
      if (m.count >= m.need) return true;
      return `Drift points: ${Math.round(m.count).toLocaleString()} / ${m.need.toLocaleString()}${m.combo > 1 ? ' · combo x' + (1 + Math.min(2, m.combo * 0.5)).toFixed(1) : ''}`;
    }
    if (t === 'lava'){
      updateBombs(m, dt);
      if (m.hits >= 3) return { fail: 'Melted by the lava' };
      if (m.t >= m.limit - 0.05){ m.reward += (3 - m.hits) * 1000; return true; }
      m.limit = 60.5; return `Survive! ${Math.ceil(60 - m.t)} s left · hits ${m.hits} / 3 · watch for red rings`;
    }
    if (t === 'cargo'){
      const d = Math.hypot(f.x - m.target.x, f.z - m.target.z);
      cargoBox.visible = m.stage === 'drop' && !game.onFoot; if (cargoBox.visible){ cargoBox.position.set(game.player.x, game.player.y + 1.9 + (game.player.sus ? game.player.sus.heave : 0), game.player.z); cargoBox.rotation.y = game.player.h; }
      if (!game.onFoot && d < 8 && speed < 6){
        if (m.stage === 'pick'){ m.stage = 'drop'; blip(520, .2, 'square'); banner('', 'Container loaded: take it to the ship', 'var(--cyan)'); }
        else { m.count++; m.stage = 'pick'; blip(990, .2, 'triangle'); if (m.count >= m.need) return true; banner('', `Delivered ${m.count} / ${m.need}`, 'var(--gold)'); }
        cargoPoint(m);
      }
      return `${m.stage === 'pick' ? 'Pick up a container' : 'Deliver to the ship'} · ${Math.round(d)} m · ${m.count} / ${m.need} done${d < 25 ? ' · stop on the marker' : ''}`;
    }
    if (t === 'football'){
      stepBall(dt);
      const G = m.goal; let along = (ball.x - G.x) * G.fx + (ball.z - G.z) * G.fz, side = (ball.x - G.x) * G.fz - (ball.z - G.z) * G.fx;
      const pa = m.prevA === undefined ? along : m.prevA, ps = m.prevS === undefined ? side : m.prevS;
      if (ball.y < 6 + ball.r){
        // in goal space: va points into the goal, vs along the goal line
        let va = ball.vx * G.fx + ball.vz * G.fz, vs = ball.vx * G.fz - ball.vz * G.fx; const r = ball.r, W = 7, D = 4; let hit = false;
        // back net, from inside or from behind
        if (Math.abs(side) < W && pa <= D - r && along > D - r){ along = D - r; va = -va * 0.3; hit = true; }
        if (Math.abs(side) < W && pa >= D + r && along < D + r){ along = D + r; va = -va * 0.5; hit = true; }
        // side nets, from inside or outside
        if (along > 0 && along < D) for (const sg of [-1, 1]){
          if (sg * ps <= W - r && sg * side > W - r){ side = sg * (W - r); vs = -vs * 0.3; hit = true; }
          if (sg * ps >= W + r && sg * side < W + r){ side = sg * (W + r); vs = -vs * 0.5; hit = true; }
        }
        // the two posts
        for (const sg of [-1, 1]){ const da = along, ds = side - sg * W, dd = Math.hypot(da, ds), R = r + 0.3; if (dd < R && dd > 1e-3){ const na = da / dd, ns = ds / dd, vn = va * na + vs * ns; along = na * R; side = sg * W + ns * R; if (vn < 0){ va -= 1.7 * vn * na; vs -= 1.7 * vn * ns; } hit = true; } }
        if (hit){ ball.x = G.x + along * G.fx + side * G.fz; ball.z = G.z + along * G.fz - side * G.fx; ball.vx = va * G.fx + vs * G.fz; ball.vz = va * G.fz - vs * G.fx; ball.m.position.set(ball.x, ball.y, ball.z); blip(200, .05, 'triangle'); }
      }
      m.prevA = along; m.prevS = side;
      if (pa <= 0.5 && along > 0.5 && along < 4 && Math.abs(side) < 6.5 && ball.y < 6){ m.prevA = m.prevS = undefined; m.count++; banner('GOAL!', `${m.count} / ${m.need}`, 'var(--gold)'); blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); LG.emitSparks(ball.x, 3, ball.z, 30); if (m.count >= m.need) return true; resetBall(m); }
      if (Math.hypot(ball.x - m.field.x, ball.z - m.field.z) > 140) resetBall(m);
      return `Goals: ${m.count} / ${m.need} · ball ${Math.round(Math.hypot(f.x - ball.x, f.z - ball.z))} m away`;
    }
    return '';
  }
  const wpMarker = makeBeacon(0x5ef2ff); wpMarker.visible = false; wpMarker.userData.beam.scale.set(4, 8, 4); wpMarker.userData.beam.position.y = 240; wpMarker.userData.ring.scale.set(4, 4, 4);
  function setWaypoint(A){
    if (!A){ game.waypoint = null; wpMarker.visible = false; return; }
    game.waypoint = A.rx !== undefined ? { x: A.rx, z: A.rz0 + 60, name: A.name } : { x: A.x, z: A.z, name: A.name }; wpMarker.position.set(game.waypoint.x, 0, game.waypoint.z); wpMarker.visible = true;
  }

  /* ================= world map overlay ================= */
  const WM = { x0: -3000, x1: 7900, z0: -4250, z1: 4879 };   // keeps the canvas shape (1194 x 1000)
  const wmC = $('wmCanvas'), wmG = wmC.getContext('2d');
  const wmX = x => (x - WM.x0) / (WM.x1 - WM.x0) * wmC.width, wmZ = z => (z - WM.z0) / (WM.z1 - WM.z0) * wmC.height;
  function drawWorldMap(){
    const g = wmG, W = wmC.width, H = wmC.height, k = W / (WM.x1 - WM.x0);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1f5f8e'); gr.addColorStop(1, '#2f78a6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let x = -2000; x < 5100; x += 500){ g.beginPath(); g.moveTo(wmX(x), 0); g.lineTo(wmX(x), H); g.stroke(); } for (let z = -2500; z < 3700; z += 500){ g.beginPath(); g.moveTo(0, wmZ(z)); g.lineTo(W, wmZ(z)); g.stroke(); }
    g.fillStyle = '#5c6e4c'; g.fillRect(0, 0, wmX(80), H); g.fillRect(wmX(80), 0, wmX(575) - wmX(80), wmZ(495));
    g.fillStyle = '#5f8a44'; g.beginPath(); g.arc(wmX(HILL_C.x), wmZ(HILL_C.z), HILL_C.r * k, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e8e6e0'; g.lineWidth = Math.max(2, 10 * k); g.beginPath(); for (let i = 0; i < hillRoad.n; i += 4) g.lineTo(wmX(hillRoad.x[i]), wmZ(hillRoad.z[i])); g.stroke();
    g.fillStyle = '#7a7a70'; g.beginPath(); g.arc(wmX(-1900), wmZ(-260), 520 * k, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff4f8'; g.beginPath(); g.arc(wmX(-1900), wmZ(-260), 170 * k, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7a7680'; g.fillRect(wmX(-497), wmZ(-497), 994 * k, 994 * k); g.fillStyle = '#76757a'; g.fillRect(wmX(-262), wmZ(-760), 524 * k, 265 * k);
    g.strokeStyle = 'rgba(230,214,240,.5)'; g.lineWidth = 1; for (const c of ROADS){ g.beginPath(); g.moveTo(wmX(c), wmZ(-480)); g.lineTo(wmX(c), wmZ(480)); g.stroke(); g.beginPath(); g.moveTo(wmX(-480), wmZ(c)); g.lineTo(wmX(480), wmZ(c)); g.stroke(); }
    g.fillStyle = '#e2cc9e'; g.fillRect(wmX(500), wmZ(-500), 75 * k, 1000 * k); g.fillStyle = '#7a7080'; g.fillRect(wmX(620), wmZ(-480), 145 * k, 960 * k); g.fillRect(wmX(560), wmZ(-11), 70 * k, 22 * k);
    for (const I of ISLANDS){ g.fillStyle = '#e8c49a'; g.beginPath(); g.arc(wmX(I.x), wmZ(I.z), (I.r + 40) * k, 0, Math.PI * 2); g.fill(); g.fillStyle = I.hex; g.beginPath(); g.arc(wmX(I.x), wmZ(I.z), I.r * k, 0, Math.PI * 2); g.fill(); }
    for (const I of ISLANDS) if (I.lagoon){ g.fillStyle = '#2fc8c0'; g.beginPath(); g.arc(wmX(I.x + I.lagoon.dx), wmZ(I.z + I.lagoon.dz), I.lagoon.r * k, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#d8d0e0'; g.lineCap = 'round'; g.lineWidth = Math.max(3, 18 * k); for (const B of BRIDGES){ g.beginPath(); g.moveTo(wmX(B.x0), wmZ(B.z0)); g.lineTo(wmX(B.x1), wmZ(B.z1)); g.stroke(); }
    for (const c of skyCones.slice(1)){ g.fillStyle = 'rgba(40,20,50,.45)'; g.beginPath(); g.arc(wmX(c.x), wmZ(c.z), c.R * k, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#2b2730'; for (const A of AIRPORTS) g.fillRect(wmX(A.rx - 20), wmZ(A.rz0), Math.max(3, 40 * k), (A.rz1 - A.rz0) * k);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = (t, x, z, size, col) => { g.font = `700 ${size}px Teko, "Arial Narrow", sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(20,10,30,.85)'; g.strokeText(t, x, z); g.fillStyle = col; g.fillText(t, x, z); };
    label('CHENNAI', wmX(0), wmZ(0), 34, '#ffc6dc'); label('Mylapore', wmX(-320), wmZ(150), 18, '#ffb08a'); label('T. Nagar', wmX(120), wmZ(250), 18, '#ffd166'); label('Marina Beach', wmX(470), wmZ(-160), 18, '#5ef2ff'); label('Stunt Park', wmX(0), wmZ(-630), 20, '#ffb08a'); label('CHENNAI INTL ✈', wmX(700), wmZ(560), 22, '#5ef2ff'); label('▲ SPACE CENTER', wmX(LG.rocket.padX), wmZ(LG.rocket.padZ + 120), 20, '#ffd166');
    for (const d of MAP_DRAWERS) if (d.world) d.world(g, wmX, wmZ, k, label);
    ACTS.forEach((A, i) => { const I = ISLANDS[i]; label('★ ' + A.name, wmX(I.x), wmZ(I.z - I.r - 10), 22, '#' + new THREE.Color(A.color).getHexString()); });
    for (const I of ISLANDS){ label(I.name.toUpperCase(), wmX(I.x), wmZ(I.z - I.r - 70), 34, '#ffffff'); label('✈', wmX(I.x - 170), wmZ(I.z), 26, '#5ef2ff'); }
    if (game.waypoint){ g.strokeStyle = '#5ef2ff'; g.lineWidth = 4; g.beginPath(); g.arc(wmX(game.waypoint.x), wmZ(game.waypoint.z), 18 + Math.sin(game.time * 5) * 3, 0, Math.PI * 2); g.stroke(); }
    for (const pl of planes) if (pl !== game.inPlane && pl.mesh.visible){ g.fillStyle = '#fff3f8'; g.beginPath(); g.arc(wmX(pl.x), wmZ(pl.z), 4, 0, Math.PI * 2); g.fill(); }
    LG.festWorld(g, label, k);   // festival, speed cameras, danger signs
    LG.slWorldMap(g, k);
    const f = focus();
    if (f){ const x = wmX(f.x), z = wmZ(f.z); g.save(); g.translate(x, z); g.rotate(-f.h + Math.PI); g.fillStyle = '#ffd166'; g.strokeStyle = '#1a0f2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); label('YOU', x, z + 28, 22, '#ffd166'); }
  }
  function toggleWorldMap(force){
    const open = force !== undefined ? force : $('worldmap').hidden;
    if (open && game.state !== 'play') return;
    $('worldmap').hidden = !open; game.state = open ? 'map' : 'play'; $('touch').hidden = open || !isTouch;
    for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false;
  }
  wmC.addEventListener('click', e => {
    const r = wmC.getBoundingClientRect(), x = WM.x0 + (e.clientX - r.left) / r.width * (WM.x1 - WM.x0), z = WM.z0 + (e.clientY - r.top) / r.height * (WM.z1 - WM.z0);
    let best = null, bd = 1e12;
    for (const I of ISLANDS){ const d = Math.hypot(x - I.x, z - I.z); if (d < I.r * 1.6 && d < bd){ bd = d; best = AIRPORTS.find(A => A.name === I.name); } }
    if (!best && Math.hypot(x - 300, z) < 900) best = AIRPORTS[0];
    if (best){ setWaypoint(best); banner('WAYPOINT SET', best.name, 'var(--cyan)'); blip(880, .1, 'triangle'); }
  });
  $('wmClose').onclick = () => toggleWorldMap(false);
  $('wmClear').onclick = () => { setWaypoint(null); };
  $('minimap').addEventListener('click', () => toggleWorldMap(true));
}
