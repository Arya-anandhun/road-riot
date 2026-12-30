// @ts-nocheck — converted from src/legacy/570-AE-container-port-lorries.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, BUILD_TESTS, COLLIDE_FNS, EXTRA_SPOTS, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, RESET_FNS, SET, ST, SURF_FNS, TP, clamp, fmt, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/570-AE-container-port-lorries.js used to run (src/modules/index.ts) */
export const slot = '570-AE-container-port-lorries';

export function init(): void {
  const { hasGround, nearestRoad, GFX_HIGH, renderer, HDR, scene, camera, groundMat, refl, base, base2, seaHeight,
    neonMats, templeMat, raisedAt, groundAt, fadeParts, lampHeadMat, lampPoolMat, makeBeacon, blobTex, fancyPaint,
    glassMat, chromeMat, lampMat, tailMat, makeCar, newCar, freeObj, disposeCar, paintGeo, mergeColored, cleanLook,
    makePerson, SURF, collideBox, wallBounce, collideWorld, syncMesh, persist, nosCap, parked, focus, peds,
    objMarker, setObjective, endMission, isTouch, toBus, ENGINE_VOICE, ENGINE_PROFILES, ENGINE_OF, sfxOsc, sfxNoise,
    blip, banner, setHeat, dispatchMsg, mm, placePlayer, startMode, mergeGeos, setWaypoint, emitSparks, damageCar,
    keyCode, keyName, addXP, SL, slSay } = LG;
  // ---
  /*@@JS_AE@@*/
  /* ===== group AE: Kappal Container Port on the north coast, and lorry + trailer jobs =====
     A new container terminal on reclaimed land north of the old harbour: two giant ships at the quay, six ship-to-shore
     gantry cranes that really move containers (trolley, spreader, cables), a yard of colourful stacks laid out as a maze,
     yard trucks and straddle carriers driving round, warehouses, a breakwater with a lighthouse, tugboats, floodlights.
     Drivable decorated lorries tow a trailer on a proper hitch (the trailer follows the fifth wheel, swings wide, jack-knifes
     if you brake hard in a turn, and pushes back when you reverse). Lorry jobs start at Kappal Freight (port) and the Lorry
     Park (old harbour); the Container Maze is a police escape among the stacks.
     Static parts are welded per map square into a few vertex-coloured meshes, repeats are instanced, moving things are cheap
     and only update near the camera. */
  var AEX = null;   // handle for tests
  provide({ get AEX(){ return AEX; } });   // for the tests (__ev)
  {
  const A = AEX = { trailers: [], lorries: [], cranes: [], boards: {}, stats: null, c0: scene.children.length };
  const PI = Math.PI, UPV = new THREE.Vector3(0, 1, 0);
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
  let sd = 0xae2612;
  const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LOWQ = !GFX_HIGH || isTouch;

  /* ---------- layout ---------- */
  const T = { x0: -400, x1: 540, z0: -2160, z1: -1700 };            // the terminal: reclaimed land
  const inT = (x, z) => x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1;
  const nearPort = (x, z, pad) => x > T.x0 - pad && x < T.x1 + pad + 120 && z > -2340 - pad && z < T.z1 + pad;
  const PC = { x: 70, z: -1960 };                                      // middle of the port (for distance checks)
  const RAIL_S = -2150, RAIL_L = -2120, APRON = -2135;                 // crane rails (sea leg, land leg) and the lane under them
  // the container maze: 10 columns x 9 rows of blocks (4 bays of 40 ft boxes x 4 rows), lanes 14 m wide
  const MZ = { x0: -330, z0: -2092, C: 10, R: 9, BW: 50.4, BD: 10.4, LN: 14 };
  MZ.x1 = MZ.x0 + MZ.C * MZ.BW + (MZ.C + 1) * MZ.LN; MZ.z1 = MZ.z0 + MZ.R * MZ.BD + (MZ.R + 1) * MZ.LN;
  const laneX = i => MZ.x0 + MZ.LN / 2 + i * (MZ.BW + MZ.LN);          // centre of the i-th lane along z
  const laneZ = j => MZ.z0 + MZ.LN / 2 + j * (MZ.BD + MZ.LN);          // centre of the j-th lane along x
  const blkX = i => MZ.x0 + MZ.LN + i * (MZ.BW + MZ.LN);               // west edge of block column i
  const blkZ = j => MZ.z0 + MZ.LN + j * (MZ.BD + MZ.LN);               // north edge of block row j
  const AVENUES = [3, 6];                                              // lanes along x that are always open (straddle carriers)
  const LOG = { x0: 400, x1: 540 };                                    // logistics yard (east)
  const SHIPS = [{ x0: -345, x1: -75, zc: -2183, B: 38, hull: 0x1f4a6e, name: 'MV KADAL VEERAN', funnel: 0xe8742a }, { x0: 45, x1: 315, zc: -2183, B: 38, hull: 0x2c5a3a, name: 'MV MEGHA RANI', funnel: 0xffc21a }];
  const CRANE_X = [-290, -210, -130, 100, 180, 260];
  const BW_PTS = [[-420, -2160], [-420, -2330], [640, -2330]];         // breakwater line, lighthouse at the end
  const LH = { x: 640, z: -2330 };
  const BOARD_PORT = { x: 508, z: -1795, sx: 470, sz: -1782, sh: 0, name: 'Kappal Freight', key: 'port' };
  const BOARD_PARK = { x: -252, z: -1505, sx: -196, sz: -1505, sh: PI / 2, name: 'Kappal Lorry Park', key: 'park' };
  A.boards = { port: BOARD_PORT, park: BOARD_PARK };
  const MAZE_START = { x: 200, z: -1838 };
  const CONT_COLS = [0xc0392b, 0x2a6ad8, 0x2a9a5a, 0xe8a020, 0x8a8a90, 0x6a3a8a, 0xd8d0c0, 0x1a5a7a, 0xb85a20, 0x3a3a40, 0xd84a8a, 0x40a8a0];

  /* ---------- collision boxes in a grid, and a few round things ---------- */
  const GX0 = -480, GZ0 = -2380, BC = 40, GW = Math.ceil((780 - GX0) / BC), GH = Math.ceil((-1680 - GZ0) / BC);
  const cellsB = new Array(GW * GH).fill(null);
  function addBox(x0, z0, x1, z1, h){
    const B = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h };
    for (let i = Math.floor((B.x0 - GX0) / BC); i <= Math.floor((B.x1 - GX0) / BC); i++) for (let j = Math.floor((B.z0 - GZ0) / BC); j <= Math.floor((B.z1 - GZ0) / BC); j++){
      if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const k = j * GW + i; (cellsB[k] || (cellsB[k] = [])).push(B); }
    return B;
  }
  const rounds = [];
  const boxesNear = (x, z, r, fn) => {
    const i0 = Math.floor((x - r - GX0) / BC), i1 = Math.floor((x + r - GX0) / BC), j0 = Math.floor((z - r - GZ0) / BC), j1 = Math.floor((z + r - GZ0) / BC);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){ if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const L = cellsB[j * GW + i]; if (L) for (const B of L) fn(B); }
  };

  /* ---------- static parts: welded per material per map square ---------- */
  const PARTS = new Map();
  function weldList(list){
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const hasC = list.every(g => g.attributes.color), hasU = list.every(g => g.attributes.uv);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = hasC ? new Float32Array(n * 3) : null, U = hasU ? new Float32Array(n * 2) : null; let o = 0;
    for (const g of list){ const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); if (!g.attributes.normal) g.computeVertexNormals(); N.set(g.attributes.normal.array, o * 3); if (C) C.set(g.attributes.color.array, o * 3); if (U) U.set(g.attributes.uv.array, o * 2); o += c; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (C) out.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (U) out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return out;
  }
  function addPart(geo, mat, o){
    o = o || {}; if (geo.index) geo = geo.toNonIndexed();
    geo.computeBoundingBox(); const bb = geo.boundingBox, C = o.cell || 480;
    const key = mat.uuid + '|' + Math.floor((bb.min.x + bb.max.x) / 2 / C) + ',' + Math.floor((bb.min.z + bb.max.z) / 2 / C) + '|' + (o.fade || 0) + (o.noCast ? 'n' : 'c');
    let P = PARTS.get(key); if (!P) PARTS.set(key, P = { mat, fade: o.fade || 0, cast: !o.noCast, list: [] }); P.list.push(geo);
  }
  const SM = templeMat;                                                  // vertex-coloured Lambert, shared with the temples
  const IMM = new THREE.MeshLambertMaterial({ vertexColors: true });     // my instanced sets without their own colours (a material can't mix both)
  const DET = { fade: 650 }, DET2 = { fade: 380, noCast: true };
  const cg = (geo, hex) => paintGeo(geo, hex);
  function sBox(x0, y0, z0, x1, y1, z1, hex, o){ const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); addPart(cg(g, hex), SM, o); }
  function sCyl(r0, r1, h, seg, x, y, z, hex, o){ const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y + h / 2, z); addPart(cg(g, hex), SM, o); }
  // a straight bar between two points (cranes' stays, ladders)
  function barGeo(ax, ay, az, bx, by, bz, t){ const d = new THREE.Vector3(bx - ax, by - ay, bz - az), L = d.length(), g = new THREE.BoxGeometry(t, t, L); Q4.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); M4.compose(V3.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q4, S3.set(1, 1, 1)); g.applyMatrix4(M4); return g; }
  const GLOW = [];   // night-lit bits (lamps, lit windows): one mesh on the street lamps' glowing material
  const gBox = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); GLOW.push(g.toNonIndexed()); };
  function gable(x0, z0, x1, z1, y, rise, hex, o){
    const w = x1 - x0, d = z1 - z0, alongX = w >= d, L = alongX ? w : d, S = alongX ? d : w;
    const sh = new THREE.Shape(); sh.moveTo(-S / 2 - 0.4, 0); sh.lineTo(S / 2 + 0.4, 0); sh.lineTo(0, rise); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: L + 0.6, bevelEnabled: false }); g.translate(0, 0, -(L + 0.6) / 2); if (alongX) g.rotateY(PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); addPart(cg(g, hex), SM, o);
  }

  /* ---------- containers (instanced): a ribbed steel box with door bars at one end ---------- */
  const contTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 64);
    for (let x = 2; x < 254; x += 5){ g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 3, 2, 58); g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(x + 2, 3, 1, 58); }
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 61, 256, 3); g.fillRect(0, 0, 4, 64); g.fillRect(252, 0, 4, 64);
    g.fillStyle = 'rgba(20,20,20,.55)'; for (const x of [10, 22, 234, 246]) g.fillRect(x, 6, 2, 52);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(40, 10, 26, 6); g.fillRect(40, 19, 16, 4);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  })();
  const contMat = new THREE.MeshLambertMaterial({ map: contTex });
  const CONT = [];   // [x, y (bottom), z, ry, colour, length scale]
  const contGeo = new THREE.BoxGeometry(12.2, 2.6, 2.44).translate(0, 1.3, 0);

  /* ---------- the ground: one painted canvas, 1.4 px per metre ---------- */
  const GK = 1.4, GC = document.createElement('canvas'); GC.width = Math.round((T.x1 - T.x0) * GK); GC.height = Math.round((T.z1 - T.z0) * GK);
  const gg = GC.getContext('2d');
  const fr = (col, x0, z0, x1, z1) => { gg.fillStyle = col; gg.fillRect((Math.min(x0, x1) - T.x0) * GK, (Math.min(z0, z1) - T.z0) * GK, Math.abs(x1 - x0) * GK, Math.abs(z1 - z0) * GK); };
  const ftxt = (t, x, z, px, col, rot) => { gg.save(); gg.translate((x - T.x0) * GK, (z - T.z0) * GK); gg.rotate(rot || 0); gg.fillStyle = col; gg.font = `700 ${px * GK}px Teko, "Arial Narrow", sans-serif`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(t, 0, 0); gg.restore(); };
  // minimap / world map picture: 1 px per metre over the port, breakwater and ships
  const MP = { x0: -470, z0: -2360, x1: 720, z1: -1695 };
  const MC = document.createElement('canvas'); MC.width = MP.x1 - MP.x0; MC.height = MP.z1 - MP.z0; const mg = MC.getContext('2d');
  const mr = (col, x0, z0, x1, z1) => { mg.fillStyle = col; mg.fillRect(Math.min(x0, x1) - MP.x0, Math.min(z0, z1) - MP.z0, Math.abs(x1 - x0), Math.abs(z1 - z0)); };
  {
    fr('#5f5d59', T.x0, T.z0, T.x1, T.z1); mr('#8c8984', T.x0, T.z0, T.x1, T.z1);
    for (let n = 0; n < 9000; n++){ const x = rr(T.x0, T.x1 - 4), z = rr(T.z0, T.z1 - 4); fr(rnd() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)', x, z, x + rr(0.6, 4), z + rr(0.6, 4)); }
    for (let x = T.x0; x < T.x1; x += 7.5) fr('rgba(0,0,0,.09)', x, T.z0, x + 0.18, T.z1);
    for (let z = T.z0; z < T.z1; z += 7.5) fr('rgba(0,0,0,.09)', T.x0, z, T.x1, z + 0.18);
    // apron and crane rails, the quay's yellow and black edge
    fr('#55534f', T.x0, T.z0, T.x1, -2100);
    for (const z of [RAIL_S, RAIL_L]){ fr('#2a2a2c', T.x0, z - 0.7, T.x1, z + 0.7); fr('#9a9aa0', T.x0, z - 0.15, T.x1, z + 0.15); }
    for (let x = T.x0; x < T.x1; x += 3){ fr('#f0c020', x, T.z0, x + 1.5, T.z0 + 1.6); fr('#1a1a1a', x + 1.5, T.z0, x + 3, T.z0 + 1.6); }
    for (let x = T.x0 + 10; x < T.x1 - 10; x += 9) fr('rgba(255,255,255,.55)', x, APRON - 0.2, x + 4.5, APRON + 0.2);
    // perimeter road, the logistics lane, the entrances from the old harbour
    const asph = (x0, z0, x1, z1) => { fr('#45464a', x0, z0, x1, z1); mr('#e8e6e0', x0, z0, x1, z1); };
    asph(T.x0, -1731, T.x1, -1713); for (let x = T.x0; x < T.x1; x += 9) fr('#f2c14e', x, -1722.25, x + 4, -1721.75);
    asph(462, -2100, 478, -1713); for (let z = -2100; z < -1713; z += 9) fr('#f2c14e', 469.75, z, 470.25, z + 4);
    asph(151, -1713, 169, -1700); asph(311, -1713, 329, -1700);
    fr('#e8e8e0', 312, -1712, 328, -1711.3);
    // the yard: lanes with white dashes, blocks with yellow corners and a painted name
    mr('#9a978f', MZ.x0, MZ.z0, MZ.x1, MZ.z1);
    for (let i = 0; i <= MZ.C; i++){ const x = laneX(i); for (let z = MZ.z0; z < MZ.z1; z += 8) fr('rgba(255,255,255,.5)', x - 0.15, z, x + 0.15, z + 4); }
    for (let j = 0; j <= MZ.R; j++){ const z = laneZ(j); for (let x = MZ.x0; x < MZ.x1; x += 8) fr('rgba(255,255,255,.5)', x, z - 0.15, x + 4, z + 0.15); }
    for (let i = 0; i < MZ.C; i++) for (let j = 0; j < MZ.R; j++){ const x0 = blkX(i), z0 = blkZ(j); fr('#4c4a47', x0 - 0.6, z0 - 0.6, x0 + MZ.BW + 0.6, z0 + MZ.BD + 0.6); fr('#e8c020', x0 - 0.8, z0 - 0.8, x0 + MZ.BW + 0.8, z0 - 0.5); fr('#e8c020', x0 - 0.8, z0 + MZ.BD + 0.5, x0 + MZ.BW + 0.8, z0 + MZ.BD + 0.8);
      ftxt(String.fromCharCode(65 + j) + (i + 1), x0 + MZ.BW / 2, z0 + MZ.BD + 4.2, 4.2, 'rgba(255,255,255,.7)'); }
    // logistics yard: bays with numbers
    fr('#67645d', LOG.x0, -2100, LOG.x1, -1735); mr('#a29e94', LOG.x0, -2100, LOG.x1, -1735); asph(462, -2100, 478, -1713);
    for (let k = 0; k < 8; k++){ const z = -2090 + k * 36; for (const [x0, x1] of [[408, 456], [484, 532]]){ fr('#f4f4ee', x0, z, x1, z + 0.3); ftxt('BAY ' + (k + 1), (x0 + x1) / 2, z + 6, 4, 'rgba(255,255,255,.75)'); } }
    // maze entrance arrows
    ftxt('CONTAINER MAZE', MAZE_START.x, MAZE_START.z + 9, 7, '#ffd166'); for (let k = 0; k < 3; k++) ftxt('▲', MAZE_START.x, MAZE_START.z - 2 - k * 7, 7, 'rgba(255,209,102,.8)');
    ftxt('KAPPAL CONTAINER PORT', 320, -1745, 8, 'rgba(255,255,255,.55)');
  }
  const groundMesh = (() => {
    const tex = new THREE.CanvasTexture(GC); tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 30, specular: 0x222222 }); mat.onBeforeCompile = groundMat.onBeforeCompile;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(T.x1 - T.x0, T.z1 - T.z0), mat); m.rotation.x = -PI / 2; m.position.set((T.x0 + T.x1) / 2, 0, (T.z0 + T.z1) / 2); m.receiveShadow = true;
    scene.add(m); refl.hide.push(m); return m;
  })();
  // quay walls (the land is a raised slab of concrete), fenders and bollards along the berth
  sBox(T.x0 - 1.2, -6, T.z0 - 1.2, T.x1 + 1.2, 0.02, T.z0, 0x8a867e); sBox(T.x0 - 1.2, -6, T.z0, T.x0, 0.02, T.z1, 0x8a867e); sBox(T.x1, -6, T.z0, T.x1 + 1.2, 0.02, T.z1, 0x8a867e);
  for (let x = T.x0 + 6; x < T.x1 - 4; x += 14){ sBox(x - 1.2, -2.6, T.z0 - 2.1, x + 1.2, -0.2, T.z0 - 1.2, 0x1a1a1c, DET); sCyl(0.35, 0.45, 0.8, 8, x + 7, 0, T.z0 + 1.1, 0x2a2a2e, DET2); }

  /* ---------- open sea north of the coast: the olive land plane around the city no longer covers x -900..600 north of z -1700 ---------- */
  const SEA_CUT = { x0: -900, x1: 600, z0: -3000, z1: -1700 };
  {
    const pl = (x0, z0, x1, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    base.geometry = mergeGeos([pl(-5400, -3000, SEA_CUT.x0, 3000), pl(SEA_CUT.x0, SEA_CUT.z1, 80, 3000)]); base.rotation.set(0, 0, 0); base.scale.set(1, 1, 1); base.position.set(0, -0.05, 0);
    base2.geometry = mergeGeos([pl(80, SEA_CUT.z1, 600, 495)]); base2.rotation.set(0, 0, 0); base2.position.set(0, -0.05, 0);
  }

  /* ---------- the maze: blocks of stacks, some lanes walled off ---------- */
  const MAZE = { hBlock: new Set(), vBlock: new Set(), blocks: [] };
  {
    const N = (i, j) => j * (MZ.C + 1) + i, seen = new Set(), tree = new Set();
    const stack = [N(0, 0)]; seen.add(N(0, 0));
    while (stack.length){
      const n = stack[stack.length - 1], i = n % (MZ.C + 1), j = (n / (MZ.C + 1)) | 0;
      const nb = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a <= MZ.C && b <= MZ.R && !seen.has(N(a, b)));
      if (!nb.length){ stack.pop(); continue; }
      const [a, b] = nb[Math.floor(rnd() * nb.length)]; seen.add(N(a, b)); tree.add(Math.min(n, N(a, b)) + ':' + Math.max(n, N(a, b))); stack.push(N(a, b));
    }
    const inTree = (n1, n2) => tree.has(Math.min(n1, n2) + ':' + Math.max(n1, n2));
    // lane j along x, beside block column i (between nodes (i, j) and (i + 1, j))
    for (let j = 1; j < MZ.R; j++) for (let i = 0; i < MZ.C; i++) if (!AVENUES.includes(j) && !inTree(N(i, j), N(i + 1, j)) && rnd() < 0.72) MAZE.hBlock.add(i + ',' + j);
    // lane i along z, beside block row j (between nodes (i, j) and (i, j + 1))
    for (let i = 1; i < MZ.C; i++) for (let j = 0; j < MZ.R; j++) if (!inTree(N(i, j), N(i, j + 1)) && rnd() < 0.72) MAZE.vBlock.add(i + ',' + j);
    // the entrance in the middle of the south side stays open, and so does the lane up from it
    // stacks: 40 ft boxes along x; 2 to 4 high so you can't see over them
    const stackAt = (x, z, sx, hmax) => { const n = 2 + Math.floor(rnd() * (hmax - 1.4)); for (let s = 0; s < n; s++) CONT.push([x, s * 2.6, z, 0, pick(CONT_COLS), sx || 1]); return n; };
    for (let i = 0; i < MZ.C; i++) for (let j = 0; j < MZ.R; j++){
      const x0 = blkX(i), z0 = blkZ(j); let top = 0;
      for (let b = 0; b < 4; b++) for (let r = 0; r < 4; r++) top = Math.max(top, stackAt(x0 + 6.3 + b * 12.6, z0 + 1.3 + r * 2.6, 1, 4.4));
      MAZE.blocks.push(addBox(x0, z0, x0 + MZ.BW, z0 + MZ.BD, top * 2.6));
    }
    for (const k of MAZE.hBlock){ const [i, j] = k.split(',').map(Number), x0 = blkX(i), z0 = blkZ(j) - MZ.LN; let top = 0;
      for (let b = 0; b < 4; b++) for (let r = 0; r < 5; r++) top = Math.max(top, stackAt(x0 + 6.3 + b * 12.6, z0 + 1.4 + r * 2.8, 1, 4.4));
      addBox(x0, z0, x0 + MZ.BW, z0 + MZ.LN, top * 2.6); }
    for (const k of MAZE.vBlock){ const [i, j] = k.split(',').map(Number), x0 = blkX(i) - MZ.LN, z0 = blkZ(j); let top = 0;
      for (let r = 0; r < 4; r++) top = Math.max(top, stackAt(x0 + 7, z0 + 1.3 + r * 2.6, 1.1, 4.4));
      addBox(x0 + 0.3, z0, x0 + MZ.LN - 0.3, z0 + MZ.BD, top * 2.6); }
    // paint the walled lanes on the map
    for (let i = 0; i < MZ.C; i++) for (let j = 0; j < MZ.R; j++) mr(pick(['#c0392b', '#2a6ad8', '#2a9a5a', '#e8a020', '#6a3a8a', '#1a5a7a']), blkX(i), blkZ(j), blkX(i) + MZ.BW, blkZ(j) + MZ.BD);
    for (const k of MAZE.hBlock){ const [i, j] = k.split(',').map(Number); mr('#b85a20', blkX(i), blkZ(j) - MZ.LN, blkX(i) + MZ.BW, blkZ(j)); }
    for (const k of MAZE.vBlock){ const [i, j] = k.split(',').map(Number); mr('#b85a20', blkX(i) - MZ.LN, blkZ(j), blkX(i), blkZ(j) + MZ.BD); }
  }

  /* ---------- ships at the berth: original designs (hull, stern tower, funnel, deck full of boxes) ---------- */
  for (const S of SHIPS){
    const len = S.x1 - S.x0, hb = S.B / 2, sh = new THREE.Shape();
    sh.moveTo(0, -hb + 3); sh.quadraticCurveTo(0, -hb, 4, -hb); sh.lineTo(len * 0.74, -hb); sh.bezierCurveTo(len * 0.9, -hb, len * 0.985, -hb * 0.42, len, 0);
    sh.bezierCurveTo(len * 0.985, hb * 0.42, len * 0.9, hb, len * 0.74, hb); sh.lineTo(4, hb); sh.quadraticCurveTo(0, hb, 0, hb - 3); sh.closePath();
    const ext = (d, y, hex) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-PI / 2); g.translate(S.x0, y, S.zc); addPart(cg(g, hex), SM, { cell: 480 }); };
    ext(6.6, -7, 0xa8302a); ext(0.5, -0.4, 0xf4f4ee); ext(9.9, 0.1, S.hull);
    const x0 = S.x0, zc = S.zc;
    // stern tower: white block, window bands, bridge with wings, a funnel in the company colours
    sBox(x0 + 7, 10, zc - hb + 4, x0 + 25, 33, zc + hb - 4, 0xf4f4f0, { cell: 480 });
    for (let y = 12.4; y < 33; y += 2.8){ sBox(x0 + 24.95, y, zc - hb + 5, x0 + 25.1, y + 0.9, zc + hb - 5, 0x2a3a4a, DET); for (let z = zc - hb + 6; z < zc + hb - 6; z += 2.4) if (hsh(z, y + x0) < 0.45) gBox(x0 + 25.12, y + 0.1, z, x0 + 25.2, y + 0.8, z + 1.4); }
    sBox(x0 + 19, 33, zc - hb - 1.5, x0 + 26, 36.2, zc + hb + 1.5, 0xf4f4f0, { cell: 480 }); sBox(x0 + 25.95, 34, zc - hb - 1.4, x0 + 26.1, 35.6, zc + hb + 1.4, 0x1a2a3a, DET);
    sBox(x0 + 2, 10, zc - 4.2, x0 + 9, 41, zc + 4.2, S.funnel, { cell: 480 }); sBox(x0 + 1.9, 37, zc - 4.3, x0 + 9.1, 41.2, zc + 4.3, 0x1a1a1c, DET); sBox(x0 + 1.95, 30, zc - 4.25, x0 + 9.05, 32, zc + 4.25, 0xf4f4f0, DET);
    sCyl(0.25, 0.25, 9, 6, x0 + 22, 36.2, zc, 0xd8d8d8, DET2); gBox(x0 + 21.7, 45, zc - 0.3, x0 + 22.3, 45.6, zc + 0.3);
    sCyl(0.3, 0.3, 14, 6, x0 + len - 14, 10, zc, 0xd8d8d8, DET2); gBox(x0 + len - 14.3, 24, zc - 0.3, x0 + len - 13.7, 24.6, zc + 0.3);
    sBox(x0 + len - 26, 10, zc - hb + 6, x0 + len - 22, 12.5, zc + hb - 6, 0xd8d8d0, DET);   // breakwater on the foredeck
    // hatch covers and containers: bays along the ship, 13 rows across, a "skyline" that is higher amidships
    const nb = Math.floor((len - 58) / 13.2);
    for (let b = 0; b < nb; b++){
      const bx = x0 + 34 + b * 13.2; sBox(bx - 6.3, 10, zc - hb + 2.5, bx + 6.3, 10.5, zc + hb - 2.5, 0x5a5a60, DET);
      const tiersB = 2 + Math.round(Math.sin((b + 0.5) / nb * PI) * 2 + rnd() * 1.2);
      for (let r = 0; r < 13; r++){ const z = zc - 15 + r * 2.5, t = Math.max(1, tiersB - (r === 0 || r === 12 ? 1 : 0) - (rnd() < 0.15 ? 1 : 0)); for (let s = 0; s < t; s++) CONT.push([bx, 10.5 + s * 2.6, z, 0, pick(CONT_COLS), 1]); }
      S.top = Math.max(S.top || 0, 10.5 + (tiersB + 1) * 2.6);
    }
    // mooring lines to the bollards
    for (const [sx, bx] of [[x0 + 6, x0 - 8], [x0 + 18, x0 + 10], [x0 + len - 30, x0 + len - 20], [x0 + len - 12, x0 + len + 4]]) addPart(cg(barGeo(sx, 9.6, zc + hb - 0.5, bx, 0.7, T.z0 + 1.1, 0.12), 0xd8c8a0), SM, DET2);
    addBox(S.x0, zc - hb, S.x1, zc + hb, 10);
    mg.fillStyle = '#26324a'; mg.beginPath(); mg.moveTo(S.x0 - MP.x0, zc - hb - MP.z0); mg.lineTo(S.x0 + len * 0.78 - MP.x0, zc - hb - MP.z0); mg.lineTo(S.x1 - MP.x0, zc - MP.z0); mg.lineTo(S.x0 + len * 0.78 - MP.x0, zc + hb - MP.z0); mg.lineTo(S.x0 - MP.x0, zc + hb - MP.z0); mg.fill();
    for (let b = 0; b < nb; b++) mr(pick(['#c0392b', '#2a6ad8', '#2a9a5a', '#e8a020', '#8a8a90']), x0 + 28 + b * 13.2, zc - 15, x0 + 39.5 + b * 13.2, zc + 15);
    mr('#f4f4f0', x0 + 7, zc - hb + 4, x0 + 25, zc + hb - 4);
  }

  /* ---------- warehouses (CFS sheds), the freight office, the gate, decorative trailers ---------- */
  const shedTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#a8b0b6'; g.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 8){ g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 3, 64); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 4, 0, 1, 64); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const shedMat = new THREE.MeshLambertMaterial({ map: shedTex });
  function ribBox(x0, z0, x1, z1, h, y0){
    const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), uv = g.attributes.uv, nor = g.attributes.normal;
    for (let i = 0; i < uv.count; i++){ const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)); const su = nx > 0.5 ? d / 6 : ny > 0.5 ? w / 6 : w / 6, sv = ny > 0.5 ? d / 6 : h / 6; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    g.translate((x0 + x1) / 2, (y0 || 0) + h / 2, (z0 + z1) / 2); addPart(g, shedMat);
  }
  for (const [x0, x1, n] of [[-330, -150, 1], [-120, 60, 2]]){
    const z0 = -1842, z1 = -1792; ribBox(x0, z0, x1, z1, 13); gable(x0, z0, x1, z1, 13, 4.5, 0x5a6a7a); addBox(x0, z0, x1, z1, 13);
    for (let x = x0 + 14; x < x1 - 10; x += 26){ sBox(x - 3.2, 0, z1, x + 3.2, 6.5, z1 + 0.15, 0x3a4450, DET); sBox(x - 3.5, 6.5, z1, x + 3.5, 6.8, z1 + 0.5, 0xe8c020, DET2); gBox(x - 0.6, 7.2, z1 + 0.2, x + 0.6, 7.6, z1 + 0.6); }
    A.signs = A.signs || []; A.signs.push(['cfs' + n, (x0 + x1) / 2, 10.5, z1 + 0.2, 0, 22, 3]);
    mr('#6c7480', x0, z0, x1, z1);
  }
  // Kappal Freight office: two floors of glass and concrete, the jobs board out front
  { const x0 = 516, x1 = 538, z0 = -1835, z1 = -1765;
    sBox(x0, 0, z0, x1, 8, z1, 0xe8e4da); sBox(x0 - 0.5, 8, z0 - 0.5, x1 + 0.5, 8.6, z1 + 0.5, 0x2a6ad8); addBox(x0, z0, x1, z1, 8.6);
    for (const y of [1.2, 4.8]) { sBox(x0 - 0.08, y, z0 + 3, x0, y + 2.2, z1 - 3, 0x2a3a4a, DET); for (let z = z0 + 4; z < z1 - 4; z += 5) if (hsh(z, y) < 0.6) gBox(x0 - 0.14, y + 0.3, z, x0 - 0.08, y + 1.9, z + 3.4); }
    A.signs.push(['freight', x0 - 0.3, 10.6, (z0 + z1) / 2, -PI / 2, 30, 3.6]);
    mr('#5a6a8a', x0, z0, x1, z1);
  }
  // the board itself (both offices): a painted board on two posts
  for (const B of [BOARD_PORT, BOARD_PARK]){
    sBox(B.x - 2.6, 0, B.z - 0.15, B.x - 2.3, 4.6, B.z + 0.15, 0x3a3a40, DET); sBox(B.x + 2.3, 0, B.z - 0.15, B.x + 2.6, 4.6, B.z + 0.15, 0x3a3a40, DET);
    A.signs.push(['board', B.x, 3.3, B.z + 0.2, 0, 5.6, 2.8], ['board', B.x, 3.3, B.z - 0.2, PI, 5.6, 2.8]);
    addBox(B.x - 2.7, B.z - 0.3, B.x + 2.7, B.z + 0.3, 4.6);
  }
  // the gate from the old harbour road
  { const gx = 320, gz = -1708;
    for (const s of [-1, 1]){ sBox(gx + s * 12 - 1, 0, gz - 1, gx + s * 12 + 1, 10, gz + 1, 0x1a3a5a); addBox(gx + s * 12 - 1, gz - 1, gx + s * 12 + 1, gz + 1, 10); }
    sBox(gx - 13, 8, gz - 0.9, gx + 13, 10.6, gz + 0.9, 0x0c1a3a); A.signs.push(['gate', gx, 9.3, gz + 0.95, 0, 24, 2.2], ['gate', gx, 9.3, gz - 0.95, PI, 24, 2.2]);
    sBox(gx + 14, 0, gz - 2, gx + 17, 3, gz + 2, 0xf4f4f0); sBox(gx + 13.7, 3, gz - 2.3, gx + 17.3, 3.3, gz + 2.3, 0xe8742a); addBox(gx + 14, gz - 2, gx + 17, gz + 2, 3.3);
  }
  // decorative trailers waiting in the logistics bays
  for (const [x, z] of [[432, -2070], [432, -2034], [508, -2070], [508, -1998], [432, -1926]]){
    sBox(x - 1.2, 1.0, z - 6.8, x + 1.2, 1.35, z + 6.8, 0x2a2a2e, DET); for (const wz of [z - 5.6, z - 4.4]) for (const s of [-1, 1]) sBox(x + s * 1.2 - 0.3, 0, wz - 0.5, x + s * 1.2 + 0.3, 1.0, wz + 0.5, 0x141416, DET2);
    sBox(x - 0.15, 0, z + 4, x + 0.15, 1.1, z + 4.3, 0x6a6a70, DET2); CONT.push([x, 1.35, z, PI / 2, pick(CONT_COLS), 1]); addBox(x - 1.3, z - 6.9, x + 1.3, z + 6.9, 4);
  }

  /* ---------- breakwater (rock armour and a concrete crest) and the lighthouse at its end ---------- */
  const ROCKS = [];
  for (let k = 0; k < BW_PTS.length - 1; k++){
    const [ax, az] = BW_PTS[k], [bx, bz] = BW_PTS[k + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 0; s < L; s += 6.5) for (const o of [-5.5, 5.5]) ROCKS.push([ax + ux * s - uz * o + rr(-1, 1), az + uz * s + ux * o + rr(-1, 1), rr(3.2, 5), rr(0, 6.3)]);
    const x0 = Math.min(ax, bx) - 4, x1 = Math.max(ax, bx) + 4, z0 = Math.min(az, bz) - 4, z1 = Math.max(az, bz) + 4;
    sBox(x0, -3, z0, x1, 3.2, z1, 0xa8a49a, { cell: 480 }); addBox(x0 - 3, z0 - 3, x1 + 3, z1 + 3, 3.2); mr('#a8a49a', x0 - 4, z0 - 4, x1 + 4, z1 + 4);
  }
  { const { x, z } = LH; sCyl(7, 8, 3, 16, x, 0, z, 0xa8a49a, { cell: 480 });
    for (let k = 0; k < 6; k++) sCyl(2.9 - k * 0.18, 2.9 - (k + 1) * 0.18, 4.5, 16, x, 3 + k * 4.5, z, k % 2 ? 0xd83a3a : 0xf4f4f0, { cell: 480 });
    sCyl(2.4, 2.4, 0.4, 16, x, 30, z, 0x2a2a2e, DET); sCyl(2.5, 2.5, 0.3, 16, x, 33.6, z, 0x2a2a2e, DET); { const g = new THREE.ConeGeometry(2.3, 2, 16); g.translate(x, 34.9, z); addPart(cg(g, 0xd83a3a), SM, DET); }
    rounds.push({ x, z, r: 8, h: 36 }); mg.fillStyle = '#d83a3a'; mg.beginPath(); mg.arc(x - MP.x0, z - MP.z0, 6, 0, PI * 2); mg.fill(); }
  const lhLamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 12).translate(LH.x, 32, LH.z), lhLamp); scene.add(m); }
  const lhBeam = (() => {
    const g = new THREE.ConeGeometry(9, 160, 16, 1, true); g.rotateZ(PI / 2); g.translate(80, 0, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(LH.x, 32, LH.z); m.visible = false; scene.add(m); return m;
  })();

  /* ---------- gantry cranes: a welded frame each, plus a trolley, cables, spreader and the box it carries ---------- */
  function craneGeo(hex){
    const L = [], W = 0xf2f2ec, D = 0x3a3a40;
    const b = (x0, y0, z0, x1, y1, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(cg(g, c)); };
    const bar = (a, c2, t, c) => L.push(cg(barGeo(a[0], a[1], a[2], c2[0], c2[1], c2[2], t), c));
    for (const sx of [-9, 9]) for (const z of [0, 30]){ b(sx - 0.8, 1.4, z - 0.8, sx + 0.8, 45, z + 0.8, hex); b(sx - 1.6, 0, z - 2.8, sx + 1.6, 1.4, z + 2.8, D); }
    for (const sx of [-9, 9]){ b(sx - 0.7, 12, 0, sx + 0.7, 14, 30, hex); bar([sx, 14, 1], [sx, 42, 29], 0.5, hex); }
    for (const z of [0, 30]) b(-9.8, 42, z - 1, 9.8, 45, z + 1, hex);
    for (const sx of [-2.4, 2.4]) b(sx - 0.5, 42.5, -62, sx + 0.5, 45.5, 50, W);
    for (let z = -60; z <= 48; z += 6) b(-2.9, 42.5, z - 0.25, 2.9, 43, z + 0.25, W);
    b(-2.9, 45.5, -62, 2.9, 45.8, -58, W);
    const apex = [0, 68, 10];
    for (const sx of [-9, 9]) for (const z of [0, 30]) bar([sx, 45, z], [sx * 0.18, apex[1], apex[2]], 1.1, hex);
    for (const sx of [-1.6, 1.6]){ bar([sx, 68, 10], [sx * 1.5, 45.6, -60], 0.35, D); bar([sx, 68, 10], [sx * 1.5, 45.6, -30], 0.35, D); bar([sx, 68, 10], [sx * 1.5, 45.6, 48], 0.4, D); }
    b(-1.8, 66, 8.5, 1.8, 69, 11.5, hex);
    b(-4.5, 45.5, 36, 4.5, 51.5, 49, W); b(-4.7, 51.5, 35.8, 4.7, 52.1, 49.2, hex); b(-4.55, 47.5, 35.95, 4.55, 48.3, 49.05, D);
    b(-3.2, 40.5, 46, 3.2, 42.5, 50, D);   // counterweight
    for (let y = 2; y < 44; y += 3) b(9.9, y, 13.5, 10.6, y + 0.15, 16.5, D);   // ladder
    return weldList(L.map(g => g.index ? g.toNonIndexed() : g));
  }
  const craneMat = SM;
  const CR_GEO = [craneGeo(0xe8742a), craneGeo(0x2a8a9a)];
  const trolleyGeo = (() => { const L = []; const b = (x0, y0, z0, x1, y1, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(cg(g, c).toNonIndexed ? cg(g, c) : g); };
    b(-3.2, 40.6, -3.6, 3.2, 42.4, 3.6, 0x3a3a40); b(1.0, 38.0, -1.2, 3.3, 40.6, 1.4, 0xf2f2ec); b(1.0, 38.6, 1.35, 3.3, 39.9, 1.45, 0x1a2a3a); return weldList(L); })();
  const cableGeo = (() => { const L = []; for (const sx of [-4.6, 4.6]) for (const sz of [-0.9, 0.9]){ const g = new THREE.BoxGeometry(0.08, 1, 0.08); g.translate(sx, -0.5, sz); L.push(cg(g, 0x1a1a1c)); } return weldList(L); })();
  const spreaderGeo = (() => { const L = []; const g = new THREE.BoxGeometry(12.4, 0.6, 2.7); g.translate(0, -0.3, 0); L.push(cg(g, 0xe8c020)); const h = new THREE.BoxGeometry(2.2, 0.8, 1.8); h.translate(0, 0.4, 0); L.push(cg(h, 0x3a3a40)); return weldList(L); })();
  const hangGeo = new THREE.BoxGeometry(12.2, 2.6, 2.44).translate(0, -1.9, 0);
  // all six cranes are drawn as a handful of instanced sets: frames (two colour schemes), trolleys, cables, spreaders,
  // the hanging boxes and the boxes set down on the apron (a hidden one is scaled to nothing)
  const crBoxMat = new THREE.MeshLambertMaterial({ map: contTex });
  function crIM(geo, mat, n, cast){ const im = new THREE.InstancedMesh(geo, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.dynamic = true; im.userData.noCull = true; im.castShadow = !!cast; im.receiveShadow = true;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(PC.x, 30, RAIL_S), 520); scene.add(im); return im; }
  const CRI = { frame: [crIM(CR_GEO[0], IMM, 4, true), crIM(CR_GEO[1], IMM, 2, true)], trolley: crIM(trolleyGeo, IMM, 6, true), cables: crIM(cableGeo, IMM, 6), spr: crIM(spreaderGeo, IMM, 6, true),
    box: crIM(hangGeo, crBoxMat, 6, true), apron: crIM(contGeo.clone(), crBoxMat, 6, true) };
  CRANE_X.forEach((cx, k) => {
    const sch = k % 3 === 1 ? 1 : 0, C = { x: cx, base: cx, k, sch, fi: 0, xo: 0 };
    C.fi = A.cranes.filter(o => o.sch === sch).length;
    CRI.box.setColorAt(k, COL.setHex(CONT_COLS[k % CONT_COLS.length])); CRI.apron.setColorAt(k, COL);
    A.cranes.push(C); mr('#e8742a', cx - 9, RAIL_S - 62, cx + 9, RAIL_S + 50);
  });
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // one crane cycle: unload a box from the ship onto the apron, then load one back; the crane moves a bay along the rail first
  const CY = 38;
  function craneState(C, t){
    const ph = t / CY + C.k * 0.37, k = Math.floor(ph), u = ph - k, pair = Math.floor(k / 2), unload = k % 2 === 0;
    const xoOf = p => [-6.4, 0, 6.4, 0][((p % 4) + 4) % 4];
    let xo = xoOf(pair); if (unload && u < 0.06) xo = lerp(xoOf(pair - 1), xoOf(pair), sstep(0, 0.06, u));
    const zs = -46 + hsh(pair, C.k) * 28, S = SHIPS[C.base < 0 ? 0 : 1], ys = 10.5 + (2 + Math.floor(hsh(C.k, pair) * 3)) * 2.6 + 3.2, ya = 3.2, top = 38.5, zA = 22;
    const pickZ = unload ? zs : zA, pickY = unload ? ys : ya, dropZ = unload ? zA : zs, dropY = unload ? ya : ys;
    let tz = 0, y = top;
    if (u < 0.06){ tz = 0; }
    else if (u < 0.22) tz = lerp(0, pickZ, sstep(0.06, 0.22, u));
    else if (u < 0.32){ tz = pickZ; y = lerp(top, pickY, sstep(0.22, 0.32, u)); }
    else if (u < 0.36){ tz = pickZ; y = pickY; }
    else if (u < 0.46){ tz = pickZ; y = lerp(pickY, top, sstep(0.36, 0.46, u)); }
    else if (u < 0.62) tz = lerp(pickZ, dropZ, sstep(0.46, 0.62, u));
    else if (u < 0.72){ tz = dropZ; y = lerp(top, dropY, sstep(0.62, 0.72, u)); }
    else if (u < 0.76){ tz = dropZ; y = dropY; }
    else if (u < 0.86){ tz = dropZ; y = lerp(dropY, top, sstep(0.76, 0.86, u)); }
    else tz = lerp(dropZ, 0, sstep(0.86, 1, u));
    void S;
    return { xo, tz, y, loaded: u >= 0.34 && u < 0.74, apron: unload ? u >= 0.74 : u < 0.34, col: CONT_COLS[Math.floor(hsh(pair * 3.1, C.k * 7.7) * CONT_COLS.length)], pair };
  }
  function updateCranes(){
    for (const C of A.cranes){
      const s = craneState(C, game.time), x = C.base + s.xo, z = RAIL_S + s.tz, k = C.k; C.x = x;
      M4.makeTranslation(x, 0, RAIL_S); CRI.frame[C.sch].setMatrixAt(C.fi, M4);
      M4.makeTranslation(x, 0, z); CRI.trolley.setMatrixAt(k, M4);
      M4.makeScale(1, Math.max(0.5, 40.6 - s.y), 1).setPosition(x, 40.6, z); CRI.cables.setMatrixAt(k, M4);
      M4.makeTranslation(x, s.y, z); CRI.spr.setMatrixAt(k, M4); CRI.box.setMatrixAt(k, s.loaded ? M4 : ZERO);
      M4.makeTranslation(x, 0, RAIL_S + 22); CRI.apron.setMatrixAt(k, s.apron ? M4 : ZERO);
      if (C.pair !== s.pair){ C.pair = s.pair; COL.setHex(s.col); CRI.box.setColorAt(k, COL); CRI.apron.setColorAt(k, COL); CRI.box.instanceColor.needsUpdate = CRI.apron.instanceColor.needsUpdate = true; }
    }
    for (const im of [...CRI.frame, CRI.trolley, CRI.cables, CRI.spr, CRI.box, CRI.apron]) im.instanceMatrix.needsUpdate = true;
  }
  updateCranes();

  /* ---------- moving yard traffic: terminal tractors round the yard, straddle carriers along the open avenues ---------- */
  const truckGeo = (() => { const L = []; const b = (x0, y0, z0, x1, y1, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(cg(g, c)); };
    b(-1.25, 0.6, 5.2, 1.25, 3.0, 7.4, 0xffc21a); b(-1.2, 2.0, 7.38, 1.2, 2.8, 7.45, 0x1a2a3a); b(-1.3, 0.5, -7, 1.3, 1.1, 5.0, 0x2a2a2e); b(-1.0, 0.95, 4.6, 1.0, 1.25, 5.3, 0x3a3a40);
    for (const z of [6.4, -4.6, -5.8]) for (const s of [-1, 1]){ const g = new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10); g.rotateZ(PI / 2); g.translate(s * 1.05, 0.55, z); L.push(cg(g, 0x141416)); }
    b(-0.12, 3.0, 6.0, 0.12, 3.3, 6.3, 0xff8a1a); return weldList(L.map(g => g.index ? g.toNonIndexed() : g)); })();
  const stradGeo = (() => { const L = []; const b = (x0, y0, z0, x1, y1, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(cg(g, c)); };
    for (const sx of [-2.6, 2.6]){ b(sx - 0.35, 0.8, -4.6, sx + 0.35, 1.5, 4.6, 0xd83a3a); for (const z of [-4.2, 4.2]) b(sx - 0.3, 1.5, z - 0.3, sx + 0.3, 13.5, z + 0.3, 0xd83a3a); for (const z of [-3.5, 3.5]){ const g = new THREE.CylinderGeometry(0.6, 0.6, 0.45, 10); g.rotateZ(PI / 2); g.translate(sx, 0.6, z); L.push(cg(g, 0x141416)); } }
    b(-3, 13.5, -4.6, 3, 14.5, 4.6, 0xd83a3a); b(-1.2, 14.5, 2.6, 1.2, 16.5, 4.6, 0xf2f2ec); b(-1.15, 15.2, 4.58, 1.15, 16.2, 4.65, 0x1a2a3a); b(-2.5, 9.4, -0.5, 2.5, 9.8, 0.5, 0xe8c020);
    return weldList(L.map(g => g.index ? g.toNonIndexed() : g)); })();
  const tugGeo = (() => { const L = []; const b = (x0, y0, z0, x1, y1, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(cg(g, c)); };
    const sh = new THREE.Shape(); sh.moveTo(-4.2, -12); sh.lineTo(4.2, -12); sh.lineTo(4.6, 4); sh.quadraticCurveTo(4.2, 10, 0, 13); sh.quadraticCurveTo(-4.2, 10, -4.6, 4); sh.closePath();
    for (const [d, y, c] of [[1.6, -1.2, 0xb8302a], [1.8, 0.4, 0x1a1a1e]]){ const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, y, 0); L.push(cg(g.toNonIndexed(), c)); }
    b(-3, 2.2, -2, 3, 5.0, 5, 0xf4f4f0); b(-2.4, 5.0, 1, 2.4, 7.2, 5, 0xf4f4f0); b(-2.45, 6.0, 4.95, 2.45, 6.8, 5.05, 0x1a2a3a); b(-0.8, 5, -3.5, 0.8, 9, -1.5, 0x1a1a1e); b(-0.85, 7.4, -3.55, 0.85, 8.2, -1.45, 0xffc21a);
    for (let z = -10; z < 10; z += 2.5) for (const s of [-1, 1]){ const g = new THREE.TorusGeometry(0.45, 0.22, 6, 10); g.rotateY(PI / 2); g.translate(s * 4.7, 1.2, z); L.push(cg(g.toNonIndexed(), 0x141416)); }
    return weldList(L.map(g => g.index ? g.toNonIndexed() : g)); })();
  function dynIM(geo, mat, n){ const im = new THREE.InstancedMesh(geo, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.dynamic = true; im.castShadow = true; im.receiveShadow = true;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(PC.x, 10, PC.z - 60), 900); scene.add(im); return im; }
  const YT = { path: null, list: [], im: dynIM(truckGeo, IMM, 5), st: [], stIm: dynIM(stradGeo, IMM, 4), boxIm: dynIM(contGeo.clone(), new THREE.MeshLambertMaterial({ map: contTex }), 9), tugs: [], tugIm: dynIM(tugGeo, IMM, 3) };
  {
    const X0 = laneX(0), X1 = MZ.x1 + 34, Z0 = APRON, Z1 = laneZ(MZ.R), c = 14;
    const pts = [[X0 + c, Z0], [X1 - c, Z0], [X1, Z0 + c], [X1, Z1 - c], [X1 - c, Z1], [X0 + c, Z1], [X0, Z1 - c], [X0, Z0 + c]];
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'), P = curve.getSpacedPoints(600);
    YT.path = { x: P.map(p => p.x), z: P.map(p => p.z), n: P.length - 1, len: curve.getLength() };
    for (let k = 0; k < 5; k++){ YT.list.push({ s: k / 5 * YT.path.len, v: 7, x: 0, z: 0, h: 0 }); YT.boxIm.setColorAt(k, COL.setHex(CONT_COLS[(k * 5 + 2) % CONT_COLS.length])); }
    for (let k = 0; k < 4; k++){ const z = laneZ(AVENUES[k % 2]); YT.st.push({ z, xa: MZ.x0 + 20, xb: MZ.x1 - 20, u: k * 0.31, dir: k % 2 ? -1 : 1, v: 4.5, x: 0, h: 0 }); YT.boxIm.setColorAt(5 + k, COL.setHex(CONT_COLS[(k * 3 + 1) % CONT_COLS.length])); }
    for (let k = 0; k < 3; k++) YT.tugs.push({ cx: [-200, 250, 600][k], cz: [-2262, -2258, -2290][k], rx: [150, 170, 60][k], rz: [26, 30, 22][k], w: [0.02, -0.017, 0.03][k], a: k * 2, x: 0, z: 0, h: 0 });
    YT.boxIm.instanceColor.needsUpdate = true;
  }
  const pathAt = (s, out) => { const P = YT.path, f = ((s % P.len) + P.len) % P.len / P.len * P.n, i = Math.floor(f), k = f - i; out.x = lerp(P.x[i], P.x[i + 1], k); out.z = lerp(P.z[i], P.z[i + 1], k); out.h = Math.atan2(P.x[i + 1] - P.x[i], P.z[i + 1] - P.z[i]); return out; };
  function updateYard(dt, f){
    const P = YT.path, fx = f ? f.x : 1e9, fz = f ? f.z : 1e9;
    // tractors: keep a gap to the one in front and stop for you (and the police) in their way
    YT.list.forEach((t, k) => {
      const ahead = YT.list[(k + YT.list.length - 1) % YT.list.length]; let gap = ((ahead.s - t.s) % P.len + P.len) % P.len; if (YT.list.length === 1) gap = 1e9;
      const sh = Math.sin(t.h), ch = Math.cos(t.h); let block = false;
      const look = (ox, oz) => { const dx = ox - t.x, dz = oz - t.z, a = dx * sh + dz * ch; if (a > 3 && a < 16 && Math.abs(dx * ch - dz * sh) < 3.2) block = true; };
      look(fx, fz); for (const p of game.police) look(p.x, p.z); for (const tr of A.trailers) look(tr.cx, tr.cz);
      const vt = block || gap < 22 ? 0 : 7.5; t.v += clamp(vt - t.v, -6 * dt, 2 * dt); t.s += t.v * dt; pathAt(t.s, t);
      Q4.setFromAxisAngle(UPV, t.h); M4.compose(V3.set(t.x, 0, t.z), Q4, S3.set(1, 1, 1)); YT.im.setMatrixAt(k, M4);
      M4.compose(V3.set(t.x - sh * 1.0, 1.1, t.z - ch * 1.0), Q4.setFromAxisAngle(UPV, t.h + PI / 2), S3.set(1, 1, 1)); YT.boxIm.setMatrixAt(k, M4);
    });
    YT.st.forEach((c, k) => {
      let block = false; const look = (ox, oz) => { if (Math.abs(oz - c.z) < 5 && (ox - c.x) * c.dir > 2 && (ox - c.x) * c.dir < 14) block = true; };
      look(fx, fz); for (const p of game.police) look(p.x, p.z);
      const vt = block ? 0 : 4.5; c.v += clamp(vt - c.v, -5 * dt, 1.5 * dt);
      if (c.x === 0) c.x = lerp(c.xa, c.xb, c.u);
      c.x += c.dir * c.v * dt; if (c.x > c.xb){ c.x = c.xb; c.dir = -1; } if (c.x < c.xa){ c.x = c.xa; c.dir = 1; }
      Q4.setFromAxisAngle(UPV, PI / 2); M4.compose(V3.set(c.x, 0, c.z), Q4, S3.set(1, 1, 1)); YT.stIm.setMatrixAt(k, M4);
      M4.compose(V3.set(c.x, 6.5, c.z), Q4.identity(), S3.set(1, 1, 1)); YT.boxIm.setMatrixAt(5 + k, M4);
    });
    YT.tugs.forEach((g, k) => {
      g.a += g.w * dt * 3; const x = g.cx + Math.cos(g.a) * g.rx, z = g.cz + Math.sin(g.a) * g.rz, h = Math.atan2(-Math.sin(g.a) * g.rx * Math.sign(g.w), Math.cos(g.a) * g.rz * Math.sign(g.w));
      g.x = x; g.z = z; g.h = h; const s = seaHeight(x, z); Q4.setFromEuler(new THREE.Euler(clamp(-s.dz * 3, -0.2, 0.2), h, clamp(s.dx * 3, -0.2, 0.2), 'YXZ')); M4.compose(V3.set(x, s.h - 0.1, z), Q4, S3.set(1, 1, 1)); YT.tugIm.setMatrixAt(k, M4);
    });
    YT.im.instanceMatrix.needsUpdate = YT.stIm.instanceMatrix.needsUpdate = YT.boxIm.instanceMatrix.needsUpdate = YT.tugIm.instanceMatrix.needsUpdate = true;
  }

  /* ---------- floodlight masts: poles, glowing lamp heads and big pools of light on the ground at night ---------- */
  const MASTS = [];
  for (let i = 1; i < MZ.C; i += 3) for (let j = 1; j < MZ.R; j += 3) MASTS.push([laneX(i), laneZ(j)]);
  for (const x of [-360, -170, 20, 210, 380]) MASTS.push([x, -2108]);
  for (const z of [-2060, -1950, -1850]) MASTS.push([492, z]);
  for (const x of [-250, -30, 120, 300]) MASTS.push([x, -1760]);
  {
    const pole = mergeColored([cg(new THREE.CylinderGeometry(0.35, 0.6, 32, 8).translate(0, 16, 0), 0x6a6a72), cg(new THREE.BoxGeometry(5.6, 0.5, 0.5).translate(0, 32, 0), 0x3a3a40), cg(new THREE.CylinderGeometry(1.1, 1.3, 1, 8).translate(0, 0.5, 0), 0xa8a49a)]);
    const heads = new THREE.BoxGeometry(1.3, 0.9, 0.7); const hg = mergeGeos([-2.1, -0.7, 0.7, 2.1].map(x => heads.clone().translate(x, 31.3, 0.35)));
    const pool = new THREE.PlaneGeometry(56, 56).rotateX(-PI / 2).translate(0, 0.06, 0);
    const mk = (geo, mat, cast) => { const im = new THREE.InstancedMesh(geo, mat, MASTS.length); MASTS.forEach(([x, z], i) => { Q4.setFromAxisAngle(UPV, ((x * 13 + z * 7) | 0) % 4 * PI / 2); M4.compose(V3.set(x, 0, z), Q4, S3.set(1, 1, 1)); im.setMatrixAt(i, M4); }); im.castShadow = !!cast; im.userData.dynamic = true;
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(PC.x, 16, PC.z), 700); scene.add(im); return im; };
    A.poolMat = lampPoolMat.clone(); A.poolMat.color.setHex(0xffd8a8);
    A.masts = [mk(pole, IMM, true), mk(hg, lampHeadMat), mk(pool, A.poolMat)];
    for (const [x, z] of MASTS) rounds.push({ x, z, r: 1.3, h: 32 });
  }

  /* ---------- signs: one canvas atlas, one draw call, brighter at night like the city's neon ---------- */
  const SIGN = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
    const R = { gate: [0, 0, 1024, 96], freight: [0, 96, 1024, 120], cfs1: [0, 216, 512, 72], cfs2: [512, 216, 512, 72], board: [0, 288, 512, 256], ship0: [512, 288, 512, 64], ship1: [512, 352, 512, 64], park: [512, 416, 512, 64], maze: [0, 544, 512, 128], tail: [512, 480, 512, 256] };
    const draw = () => {
      g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
      const F = (px, w) => `${w || 700} ${px}px Teko, "Arial Narrow", sans-serif`;
      const box = (r, bg, fg, t1, t2, s1, s2) => { const [x, y, w, h] = r; g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = fg; g.font = F(s1); g.fillText(t1, x + w / 2, y + h * (t2 ? 0.4 : 0.54)); if (t2){ g.font = F(s2, 500); g.fillText(t2, x + w / 2, y + h * 0.8); } };
      box(R.gate, '#0c1a3a', '#ffd166', 'KAPPAL CONTAINER PORT', 'கப்பல் சரக்கு முனையம்', 60, 30); g.fillStyle = '#e8742a'; g.fillRect(0, 88, 1024, 8);
      box(R.freight, '#1a3a8a', '#ffffff', 'KAPPAL FREIGHT · LORRY JOBS', 'லாரி வேலை · containers · fuel · cane · cement', 70, 34); g.fillStyle = '#ffd166'; g.fillRect(0, 208, 1024, 8);
      box(R.cfs1, '#2a3a4a', '#ffd166', 'CFS 1 · KAPPAL STORES', '', 52); box(R.cfs2, '#2a3a4a', '#ffd166', 'CFS 2 · KAPPAL STORES', '', 52);
      { const [x, y, w, h] = R.board; g.fillStyle = '#ffc21a'; g.fillRect(x, y, w, h); g.fillStyle = '#1a1a22'; g.fillRect(x + 10, y + 10, w - 20, h - 20); g.fillStyle = '#ffd166'; g.font = F(64); g.fillText('LORRY JOBS', x + w / 2, y + 60);
        g.font = F(30, 500); g.fillStyle = '#ffffff'; ['📦 CONTAINERS → VILLAGES', '⛽ FUEL → TOWNS', '🎋 CANE · 🧱 CEMENT'].forEach((t, i) => g.fillText(t, x + w / 2, y + 120 + i * 38)); g.fillStyle = '#5ef2ff'; g.font = F(28); g.fillText('STOP HERE · PRESS F', x + w / 2, y + 232); }
      box(R.ship0, '#ffffff', '#1f4a6e', 'KADAL VEERAN · CHENNAI', '', 50); box(R.ship1, '#ffffff', '#2c5a3a', 'MEGHA RANI · CHENNAI', '', 50);
      box(R.park, '#3a1a5a', '#ffd166', 'KAPPAL LORRY PARK · JOBS', '', 48);
      box(R.maze, '#1a1a22', '#ff9a3a', 'CONTAINER MAZE', 'lose the police between the stacks!', 70, 30);
    };
    draw(); const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; });
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xe8e8e8 }); neonMats.push(mat);
    return { R, tex, mat, c, W: 1024, H: 1024 };
  })();
  {
    const list = [], put = (key, x, y, z, ry, w, h) => { const [px, py, pw, ph] = SIGN.R[key], g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + uv.getX(i) * pw) / SIGN.W, 1 - (py + (1 - uv.getY(i)) * ph) / SIGN.H);
      g.rotateY(ry); g.translate(x, y, z); list.push(g); };
    for (const s of A.signs) put(...s);
    for (const [k, S] of SHIPS.entries()){ put('ship' + k, S.x0 + (S.x1 - S.x0) * 0.55, 5.6, S.zc + S.B / 2 + 0.08, 0, 52, 6.5); put('ship' + k, S.x0 + 12, 7.4, S.zc + S.B / 2 + 0.08, 0, 22, 2.8); }
    // lorry park board (old harbour) and the maze sign over the entrance
    put('park', BOARD_PARK.x, 5.6, BOARD_PARK.z + 0.25, 0, 7, 0.9);
    sBox(MAZE_START.x - 9, 0, MAZE_START.z - 0.3, MAZE_START.x - 8.4, 7.5, MAZE_START.z + 0.3, 0x3a3a40, DET); sBox(MAZE_START.x + 8.4, 0, MAZE_START.z - 0.3, MAZE_START.x + 9, 7.5, MAZE_START.z + 0.3, 0x3a3a40, DET);
    addBox(MAZE_START.x - 9.2, MAZE_START.z - 0.5, MAZE_START.x - 8.2, MAZE_START.z + 0.5, 7.5); addBox(MAZE_START.x + 8.2, MAZE_START.z - 0.5, MAZE_START.x + 9.2, MAZE_START.z + 0.5, 7.5);
    put('maze', MAZE_START.x, 6.6, MAZE_START.z + 0.35, 0, 16, 4); put('maze', MAZE_START.x, 6.6, MAZE_START.z - 0.35, PI, 16, 4);
    const m = new THREE.Mesh(weldList(list), SIGN.mat); m.userData.noCull = true; scene.add(m);
  }

  /* ---------- build the welded statics, the container and rock instances, the night glow ---------- */
  const AEMESH = [];
  for (const P of PARTS.values()){
    const g = weldList(P.list); g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); c.y = 0; g.translate(-c.x, 0, -c.z); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, P.mat); m.position.copy(c); m.castShadow = GFX_HIGH && P.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); AEMESH.push(m);
    if (P.fade) fadeParts.push({ o: m, maxD: P.fade + g.boundingSphere.radius });
  }
  PARTS.clear();
  if (GLOW.length){ const g = weldList(GLOW); g.computeBoundingSphere(); const m = new THREE.Mesh(g, lampHeadMat); scene.add(m); }
  {
    const im = new THREE.InstancedMesh(contGeo, contMat, CONT.length);
    CONT.forEach(([x, y, z, ry, hex, sx], i) => { Q4.setFromAxisAngle(UPV, ry); M4.compose(V3.set(x, y, z), Q4, S3.set(sx || 1, 1, 1)); im.setMatrixAt(i, M4); im.setColorAt(i, COL.setHex(hex)); });
    im.castShadow = true; im.receiveShadow = true; im.userData.maxD = LOWQ ? 900 : 1500; im.userData.cell = 320; im.frustumCulled = false; scene.add(im); A.contIm = im; A.nCont = CONT.length;
    const rg = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); rg.computeVertexNormals();
    const ri = new THREE.InstancedMesh(paintGeo(rg, 0x8a867e), A.rockMat = new THREE.MeshLambertMaterial({ vertexColors: true }), ROCKS.length);
    ROCKS.forEach(([x, z, s, a], i) => { Q4.setFromEuler(new THREE.Euler(a, a * 1.7, a * 0.6)); M4.compose(V3.set(x, 0.2, z), Q4, S3.set(s, s * 0.7, s)); ri.setMatrixAt(i, M4); COL.setHSL(0.08, 0.06, 0.42 + hsh(x, z) * 0.18); ri.setColorAt(i, COL); });
    ri.castShadow = true; ri.userData.maxD = 1400; ri.userData.cell = 640; ri.frustumCulled = false; scene.add(ri);
  }

  /* ---------- how the port behaves: land, surface, walls, line of sight ---------- */
  LAND_TESTS.push((x, z) => x > T.x0 && x < T.x1 && z > T.z0 && z < -1699);
  SURF_FNS.push((x, z) => inT(x, z) ? SURF.road : undefined);
  BUILD_TESTS.push((x, z, y) => {
    if (!nearPort(x, z, 10)) return false;
    const i = Math.floor((x - GX0) / BC), j = Math.floor((z - GZ0) / BC); if (i < 0 || j < 0 || i >= GW || j >= GH) return false;
    const L = cellsB[j * GW + i]; if (L) for (const B of L) if (y < B.h && x > B.x0 - 0.4 && x < B.x1 + 0.4 && z > B.z0 - 0.4 && z < B.z1 + 0.4) return true;
    return false;
  });
  // oriented box push-out (trailers, yard machines): returns the wall-hit strength
  function obbPush(c, r, cx, cz, h, hw, hl, top){
    if ((c.y || 0) > top) return 0;
    const s = Math.sin(h), co = Math.cos(h), dx = c.x - cx, dz = c.z - cz;
    let lx = dx * co - dz * s, lz = dx * s + dz * co; const ex = hw + r, ez = hl + r;
    if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) return 0;
    let nx, nz;
    if (ex - Math.abs(lx) < ez - Math.abs(lz)){ const sg = Math.sign(lx) || 1; lx = sg * ex; nx = sg * co; nz = -sg * s; }
    else { const sg = Math.sign(lz) || 1; lz = sg * ez; nx = sg * s; nz = sg * co; }
    c.x = cx + lx * co + lz * s; c.z = cz - lx * s + lz * co;
    return wallBounce(c, nx, nz);
  }
  COLLIDE_FNS.push((c, r) => {
    let hit = 0;
    if (nearPort(c.x, c.z, 60)){
      boxesNear(c.x, c.z, r, B => { hit = Math.max(hit, collideBox(c, B, r)); });
      for (const R of rounds){ const dx = c.x - R.x, dz = c.z - R.z; if (Math.abs(dx) > R.r + r || Math.abs(dz) > R.r + r || (c.y || 0) > R.h) continue;
        const d = Math.hypot(dx, dz), m = R.r + r; if (d < m && d > 1e-4){ c.x = R.x + dx / d * m; c.z = R.z + dz / d * m; hit = Math.max(hit, wallBounce(c, dx / d, dz / d)); } }
      // crane legs (they move along the rails) and the yard machines
      if (c.z < RAIL_L + 6) for (const C of A.cranes){ const x = C.x === undefined ? C.base : C.x; if (Math.abs(c.x - x) > 14) continue;
        for (const lx of [x - 9, x + 9]) for (const lz of [RAIL_S, RAIL_L]){ const dx = c.x - lx, dz = c.z - lz, d = Math.hypot(dx, dz), m = 1.7 + r; if (d < m && d > 1e-4){ c.x = lx + dx / d * m; c.z = lz + dz / d * m; hit = Math.max(hit, wallBounce(c, dx / d, dz / d)); } } }
      if (A.near) {
        for (const t of YT.list) if (Math.abs(c.x - t.x) < 12 && Math.abs(c.z - t.z) < 12) hit = Math.max(hit, obbPush(c, r, t.x - Math.sin(t.h) * 0.3, t.z - Math.cos(t.h) * 0.3, t.h, 1.3, 7.3, 4.2));
        for (const t of YT.st) if (Math.abs(c.x - t.x) < 10 && Math.abs(c.z - t.z) < 10) hit = Math.max(hit, obbPush(c, r, t.x, t.z, PI / 2, 3, 6.2, 16));
      }
    }
    // trailers (yours and the parked ones) are solid, except to their own lorry and to the trailer's own probes
    if (!c.aeProbe) for (const tr of A.trailers){ if (tr.lorry === c || Math.abs(c.x - tr.cx) > 14 || Math.abs(c.z - tr.cz) > 14) continue; hit = Math.max(hit, obbPush(c, r, tr.cx, tr.cz, tr.h, 1.3, 5.5, 4.2)); }
    return hit;
  });

  /* ================= the lorry: a decorated Indian-style tractor (all invented art) ================= */
  const DECO = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const R = { face: [0, 0, 512, 256], crown: [512, 0, 512, 128], door: [512, 128, 512, 128], tail: [0, 256, 512, 256], flap: [512, 256, 256, 256], skirt: [768, 256, 256, 256] };
    const F = (px, w) => `${w || 700} ${px}px Teko, "Arial Narrow", sans-serif`;
    const flower = (x, y, r, petal, mid) => { g.fillStyle = petal; for (let k = 0; k < 8; k++){ const a = k / 8 * PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, r * 0.22, a, 0, PI * 2); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * 0.3, 0, PI * 2); g.fill(); };
    const eye = (x, y, s) => { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, s, s * 0.45, 0, 0, PI * 2); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x, y, s * 0.32, 0, PI * 2); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = s * 0.12; g.beginPath(); g.ellipse(x, y, s, s * 0.45, 0, 0, PI * 2); g.stroke();
      g.beginPath(); g.moveTo(x - s * 1.1, y - s * 0.55); g.quadraticCurveTo(x, y - s * 1.05, x + s * 1.1, y - s * 0.55); g.stroke(); };
    const zig = (x, y, w, h, a, b) => { g.fillStyle = a; g.fillRect(x, y, w, h); g.fillStyle = b; for (let k = 0; k < w; k += h){ g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h / 2, y); g.lineTo(x + k + h, y + h); g.fill(); } };
    const draw = () => {
      g.clearRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle';
      // face: the grille panel and bumper: stripes, two painted eyes, flowers and a big lucky star
      { const [x, y, w, h] = R.face; g.fillStyle = '#ffc21a'; g.fillRect(x, y, w, h); zig(x, y, w, 26, '#d8302a', '#1f9a5a');
        for (let k = 0; k < 9; k++){ g.fillStyle = k % 2 ? '#c8ccd4' : '#7a808a'; g.fillRect(x + 120 + k * 30, y + 40, 18, 110); }
        eye(x + 70, y + 80, 34); eye(x + w - 70, y + 80, 34); flower(x + 60, y + 170, 28, '#ff4fa3', '#ffd166'); flower(x + w - 60, y + 170, 28, '#5ef2ff', '#ff4fa3');
        g.fillStyle = '#d8302a'; g.fillRect(x, y + 196, w, 60); zig(x, y + 196, w, 18, '#ffffff', '#2a6ad8'); g.fillStyle = '#ffffff'; g.font = F(36); g.fillText('★ KAVERI ★', x + w / 2, y + 236); }
      // crown: the visor over the windscreen
      { const [x, y, w, h] = R.crown, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#ff4fa3'); gr.addColorStop(0.5, '#ff7a1a'); gr.addColorStop(1, '#ff4fa3'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        zig(x, y, w, 14, '#ffd166', '#1f9a5a'); flower(x + 52, y + 70, 34, '#ffffff', '#d8302a'); flower(x + w - 52, y + 70, 34, '#ffffff', '#d8302a');
        g.fillStyle = '#ffffff'; g.font = F(56); g.fillText('BEEP BEEP!', x + w / 2, y + 56); g.font = F(30, 500); g.fillText('பார்த்து போ · go slow', x + w / 2, y + 100); }
      // doors: the transport company's name and a peacock-feather swirl
      { const [x, y, w, h] = R.door; g.fillStyle = '#1a3a8a'; g.fillRect(x, y, w, h); zig(x, y + h - 16, w, 16, '#ffd166', '#d8302a');
        for (let k = 0; k < 3; k++){ const cx = x + 60 + k * 14, cy = y + 60; g.strokeStyle = ['#5ef2ff', '#1f9a5a', '#ffd166'][k]; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, 34 - k * 8, 46 - k * 10, 0.4, 0, PI * 2); g.stroke(); }
        g.fillStyle = '#ffd166'; g.font = F(50); g.fillText('KAVERI ROADWAYS', x + w / 2 + 40, y + 50); g.fillStyle = '#ffffff'; g.font = F(28, 500); g.fillText('CHENNAI · ALL INDIA PERMIT', x + w / 2 + 40, y + 92); }
      // tailboard of the trailer
      { const [x, y, w, h] = R.tail; g.fillStyle = '#ffd166'; g.fillRect(x, y, w, h); for (let k = 0; k < w; k += 32){ g.fillStyle = (k / 32) % 2 ? '#d8302a' : '#1a1a1a'; g.fillRect(x + k, y, 32, 18); g.fillRect(x + k, y + h - 18, 32, 18); }
        g.fillStyle = '#d8302a'; g.font = F(86); g.fillText('BEEP & PASS', x + w / 2, y + 86); g.fillStyle = '#1a3a8a'; g.font = F(40); g.fillText('SEE YOU SOON!', x + w / 2, y + 150);
        g.fillStyle = '#1f9a5a'; g.font = F(30, 500); g.fillText('drive slow · paati is waiting', x + w / 2, y + 196); flower(x + 52, y + 150, 30, '#ff4fa3', '#ffffff'); flower(x + w - 52, y + 150, 30, '#ff4fa3', '#ffffff'); }
      // mud flaps: black rubber with red and white diamonds and two reflectors
      { const [x, y, w, h] = R.flap; g.fillStyle = '#141416'; g.fillRect(x, y, w, h); for (let k = 0; k < 4; k++){ g.fillStyle = k % 2 ? '#ffffff' : '#d8302a'; g.beginPath(); g.moveTo(x + w / 2, y + 30 + k * 50); g.lineTo(x + w / 2 + 40, y + 55 + k * 50); g.lineTo(x + w / 2, y + 80 + k * 50); g.lineTo(x + w / 2 - 40, y + 55 + k * 50); g.fill(); }
        g.fillStyle = '#ff3a2a'; for (const sx of [40, w - 40]){ g.beginPath(); g.arc(x + sx, y + h - 40, 18, 0, PI * 2); g.fill(); } }
      // skirt: tassel-and-flower strip for the trailer's sides
      { const [x, y, w, h] = R.skirt; zig(x, y, w, 64, '#ff7a1a', '#ffd166'); zig(x, y + 64, w, 64, '#1f9a5a', '#5ef2ff'); zig(x, y + 128, w, 64, '#d8302a', '#ffffff'); zig(x, y + 192, w, 64, '#2a6ad8', '#ff4fa3'); }
    };
    draw(); const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05, envMap: game.envMap, envMapIntensity: 0.5 });
    return { R, mat, W: 1024, H: 512 };
  })();
  // a flat painted panel using one region of the decoration atlas
  function decoPlane(key, w, h, flip){ const [px, py, pw, ph] = DECO.R[key], g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++){ const u = flip ? 1 - uv.getX(i) : uv.getX(i); uv.setXY(i, (px + u * pw) / DECO.W, 1 - (py + (1 - uv.getY(i)) * ph) / DECO.H); } return g; }
  const at = (g, x, y, z, ry) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  const bxg = (x0, y0, z0, x1, y1, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
  const LORRY_COLS = [0xff7a1a, 0x2a6ad8, 0x1f9a5a, 0xd8302a, 0x7a3ab8, 0xffc21a];
  const LORRY = { id: 'ae_lorry', name: 'Kaveri Lorry', lorry: true, max: 28, accel: 11, grip: 7.6, turn: 1.6, size: [2.5, 1.4, 6.6], cabin: [2.4, 1.2, 1.9, 1.1], lift: 0.8, mass: 3, kg: 9000, desc: 'A decorated lorry. Tows a trailer.' };
  const HITCH = 1.9, TL = 8.8, TWR = 0.52;   // cab centre to fifth wheel, kingpin to the trailer's axles, wheel radius
  ENGINE_PROFILES.diesel = { cyl: 6, style: 'even', idle: 600, red: 2800, f: [[70, 1.2, 12], [210, 1.4, 7], [640, 1.3, 3]], echo: 6.2, muf: [380, 1500], sub: 0.32, howl: [1.0, 0.1], vol: 1.1 };
  ENGINE_OF.ae_lorry = 'diesel'; ENGINE_VOICE.ae_lorry = [6, 1, 'even'];
  function wheelGeo(dual, hub){
    const L = [], tire = new THREE.CylinderGeometry(TWR, TWR, dual ? 0.62 : 0.34, 16); tire.rotateZ(PI / 2);
    L.push(cg(tire, 0x18181a)); const rim = new THREE.CylinderGeometry(0.3, 0.3, (dual ? 0.62 : 0.34) + 0.02, 12); rim.rotateZ(PI / 2); L.push(cg(rim, 0xc8ccd2));
    const cap = new THREE.CylinderGeometry(0.13, 0.13, (dual ? 0.62 : 0.34) + 0.06, 8); cap.rotateZ(PI / 2); L.push(cg(cap, hub || 0xd8302a));
    for (let k = 0; k < 6; k++){ const n = new THREE.BoxGeometry((dual ? 0.62 : 0.34) + 0.04, 0.05, 0.05); n.translate(0, Math.cos(k / 6 * PI * 2) * 0.21, Math.sin(k / 6 * PI * 2) * 0.21); L.push(cg(n, 0x3a3a40)); }
    return weldList(L.map(g => g.index ? g.toNonIndexed() : g));
  }
  const WG1 = wheelGeo(false), WG2 = wheelGeo(true), WGA = (() => { const L = [-0.92, 0.92].map(x => { const g = WG2.clone(); g.translate(x, 0, 0); return g; }); return weldList(L); })();
  function makeLorry(spec, color, kind, target, opts){
    color = color || LORRY_COLS[0];
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; const bodyG = new THREE.Group(); g.add(bodyG);
    const bodyMat = fancyPaint(color);
    const P = [], D = [], Ch = [], Gl = [], Lp = [], Dc = [];
    // painted body: bonnet, cab, crown visor, front mudguards
    P.push(bxg(-0.95, 0.95, 2.0, 0.95, 1.85, 3.0), bxg(-1.2, 1.0, 0.15, 1.2, 3.15, 2.0), bxg(-1.25, 2.95, 1.95, 1.25, 3.45, 2.35), bxg(-1.25, 0.95, -0.15, 1.25, 1.35, 0.2));
    for (const s of [-1, 1]){ const fg = new THREE.CylinderGeometry(0.66, 0.66, 0.4, 12, 1, true, 0, PI); fg.rotateZ(PI / 2); P.push(at(fg.toNonIndexed(), s * 1.05, 0.55, 2.35)); }
    // chassis, fifth wheel, roof, bumper, rear mudguards, tassels (dark, vertex coloured)
    D.push(cg(bxg(-0.6, 0.72, -3.4, -0.38, 1.02, 2.95), 0x1c1c20), cg(bxg(0.38, 0.72, -3.4, 0.6, 1.02, 2.95), 0x1c1c20), cg(bxg(-0.7, 1.02, -2.75, 0.7, 1.24, -1.25), 0x2a2a2e), cg(bxg(-0.08, 1.24, -2.6, 0.08, 1.27, -1.6), 0x5a5a60));
    D.push(cg(bxg(-1.18, 3.15, 0.2, 1.18, 3.26, 1.95), 0x2a2a2e), cg(bxg(-1.28, 0.42, 3.0, 1.28, 0.62, 3.28), 0x2a2a2e), cg(bxg(-1.3, 1.1, -3.4, -0.65, 1.18, -1.0), 0x1c1c20), cg(bxg(0.65, 1.1, -3.4, 1.3, 1.18, -1.0), 0x1c1c20));
    for (let k = 0; k < 8; k++) D.push(cg(bxg(-1.05 + k * 0.3, 0.12, 3.24, -1.0 + k * 0.3, 0.44, 3.27), k % 2 ? 0x1a1a1a : 0xd8302a));
    D.push(cg(bxg(-1.3, 0.62, -3.42, 1.3, 0.72, -3.3), 0xffc21a));
    // chrome: exhaust stack, air horns, fuel tank, mirrors, grille surround
    { const ex = new THREE.CylinderGeometry(0.09, 0.09, 2.5, 10); Ch.push(at(ex.toNonIndexed(), 1.05, 2.45, 0.05)); const tank = new THREE.CylinderGeometry(0.32, 0.32, 1.3, 14); tank.rotateX(PI / 2); Ch.push(at(tank.toNonIndexed(), -1.0, 0.95, -0.6));
      for (const s of [-0.35, 0.35]){ const hn = new THREE.CylinderGeometry(0.07, 0.14, 0.9, 10); hn.rotateX(PI / 2); Ch.push(at(hn.toNonIndexed(), s, 3.38, 1.3)); }
      for (const s of [-1, 1]){ Ch.push(bxg(s * 1.32 - 0.04, 2.0, 1.92, s * 1.32 + 0.04, 2.7, 1.98), bxg(s * 1.25, 2.6, 1.9, s * 1.33, 2.65, 1.95)); }
      Ch.push(bxg(-0.98, 0.93, 3.0, 0.98, 0.98, 3.05), bxg(-0.98, 1.82, 3.0, 0.98, 1.87, 3.05)); }
    // glass, lamps, painted panels
    Gl.push(bxg(-1.05, 2.05, 1.99, 1.05, 2.9, 2.03)); for (const s of [-1, 1]) Gl.push(bxg(s * 1.2 - 0.02, 2.05, 1.0, s * 1.2 + 0.02, 2.8, 1.85));
    for (const s of [-1, 1]){ const hl = new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14); hl.rotateX(PI / 2); Lp.push(at(hl.toNonIndexed(), s * 0.72, 1.32, 3.04)); }
    Dc.push(at(decoPlane('face', 1.9, 0.9), 0, 1.4, 3.01), at(decoPlane('crown', 2.5, 0.5), 0, 3.2, 2.36), at(decoPlane('door', 1.75, 0.8), 1.205, 1.55, 1.05, PI / 2), at(decoPlane('door', 1.75, 0.8), -1.205, 1.55, 1.05, -PI / 2));
    for (const s of [-1, 1]) Dc.push(at(decoPlane('flap', 0.55, 0.65), s * 0.98, 0.72, -3.43, PI));
    const add = (geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; bodyG.add(m); return m; };
    const body = add(weldList(P), bodyMat), cabin = add(weldList(Gl), glassMat); add(weldList(D), SM); const chrome = add(weldList(Ch), chromeMat), art = add(weldList(Dc), DECO.mat), lamp = add(weldList(Lp), lampMat, false);
    const tl = tailMat.clone(); add(weldList([bxg(-1.25, 0.88, -3.44, -0.95, 1.02, -3.4), bxg(0.95, 0.88, -3.44, 1.25, 1.02, -3.4)]), tl, false);
    // festoon lamps along the visor
    const fl = new THREE.Mesh(weldList(Array.from({ length: 9 }, (_, k) => bxg(-1.12 + k * 0.28, 3.46, 2.2, -1.04 + k * 0.28, 3.54, 2.28))), lampHeadMat); bodyG.add(fl);
    // the driver sits on the right (Chennai lorries are right-hand drive)
    const driver = opts && opts.look ? makePerson(0, opts.look) : kind === 'player' || kind === 'show' ? makePerson(0, cleanLook(game.save.look)) : makePerson(0xe8dcd8); scene.remove(driver); if (driver.userData.blob) driver.userData.blob.visible = false; bodyG.add(driver);
    driver.position.set(-0.55, 1.3, 1.25); const du = driver.userData; if (du.legs) du.legs.forEach(l => { l.rotation.x = -1.45; if (l.userData.knee) l.userData.knee.rotation.x = 1.5; }); if (du.arms) du.arms.forEach(a => { a.rotation.x = -0.9; });
    // wheels: steering fronts, twin-tyre rear axles
    const wheels = [];
    for (const [x, z, front] of [[-1.05, 2.35, true], [1.05, 2.35, true]]){ const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin); const w = new THREE.Mesh(WG1, SM); w.castShadow = true; spin.add(w); pivot.position.set(x, TWR, z); g.add(pivot); wheels.push({ pivot, spin, front, baseY: TWR }); }
    for (const z of [-1.55, -2.85]){ const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin); const w = new THREE.Mesh(WGA, SM); w.castShadow = true; spin.add(w); pivot.position.set(0, TWR, z); g.add(pivot); wheels.push({ pivot, spin, front: false, baseY: TWR }); }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.6), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.7 })); blob.rotation.x = -PI / 2; blob.position.y = 0.03; g.add(blob);
    Object.assign(g.userData, { wheels, spinA: 0, wheelR: TWR, tail: tl, blob, bodyMat, bodyG, body, cabin, driver, screen: cabin, lamp, povHide: [driver, cabin, chrome, art, lamp, fl], aeLorry: true, hotTire: new THREE.MeshStandardMaterial() });
    (target || scene).add(g); return g;
  }
  wrap('makeCar', _mk => function(spec, color, kind, target, opts){ return spec && spec.lorry ? makeLorry(spec, color, kind, target, opts) : _mk(spec, color, kind, target, opts); });
  function spawnLorry(x, z, h, col){
    const spec = Object.assign({}, LORRY), c = newCar(makeCar(spec, col || pick(LORRY_COLS), 'parked'), spec);
    c.aeLorry = true; c.aeTr = null; Object.assign(c, { x, z, h, y: 0, gy: 0 }); syncMesh(c); A.lorries.push(c); return c;
  }
  const lorryAlive = L => !!(L && L.mesh && L.mesh.parent && (L === game.player || parked.includes(L)));

  /* ================= trailers: container, fuel tanker, sugarcane, cement ================= */
  const CARGO = {
    box: { name: 'Container', ic: '📦', k: 1.0, kg: 14000, fragile: 1.0, say: 'Containers off the big ships' },
    fuel: { name: 'Fuel tanker', ic: '⛽', k: 1.35, kg: 18000, fragile: 1.35, say: 'Petrol for the bunks · careful, no bumps!' },
    cane: { name: 'Sugarcane', ic: '🎋', k: 0.9, kg: 12000, fragile: 0.7, say: 'Sweet cane for the juice shops' },
    cement: { name: 'Cement', ic: '🧱', k: 1.15, kg: 20000, fragile: 0.9, say: 'Cement for new houses' },
  };
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 0.7, roughness: 0.28, envMap: game.envMap, envMapIntensity: 1.2 });
  const caneTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#5a6a2a'; g.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 90; k++){ const x = Math.random() * 128, y = Math.random() * 128, r = 3 + Math.random() * 4; g.fillStyle = ['#7a8a3a', '#a89a4a', '#6a4a2a', '#8a9a3a', '#c8b86a'][k % 5]; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x, y, r * 0.35, 0, PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const caneMat = new THREE.MeshLambertMaterial({ map: caneTex });
  function makeTrailerMesh(kind, col){
    const g = new THREE.Group(); g.rotation.order = 'YXZ';
    const D = [], Dc = [];
    D.push(cg(bxg(-0.55, 0.95, -3.4, -0.3, 1.3, 9.9), 0x1c1c20), cg(bxg(0.3, 0.95, -3.4, 0.55, 1.3, 9.9), 0x1c1c20), cg(bxg(-0.7, 1.28, 8.3, 0.7, 1.33, 9.6), 0x3a3a40));
    for (const s of [-1, 1]){ D.push(cg(bxg(s * 0.9 - 0.08, 0.15, 6.9, s * 0.9 + 0.08, 1.0, 7.1), 0x8a8a90), cg(bxg(s * 0.9 - 0.2, 0.05, 6.8, s * 0.9 + 0.2, 0.15, 7.2), 0x3a3a40), cg(bxg(s * 1.25 - 0.05, 0.6, 2.2, s * 1.25 + 0.05, 0.85, 6.6), 0xffc21a)); }
    D.push(cg(bxg(-1.25, 0.55, -3.5, 1.25, 0.72, -3.38), 0xd8302a), cg(bxg(-1.25, 1.05, -2.2, 1.25, 1.12, 2.0), 0x1c1c20));
    for (const s of [-1, 1]) Dc.push(at(decoPlane('flap', 0.6, 0.6), s * 1.0, 0.65, -2.12, PI));
    let cargo;
    if (kind === 'box'){ D.push(cg(bxg(-1.25, 1.3, -3.4, 1.25, 1.42, 9.9), 0x2a2a2e)); const cm = new THREE.MeshLambertMaterial({ map: contTex, color: col }); cargo = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.6, 2.44).rotateY(PI / 2).translate(0, 2.72, 3.25), cm); }
    else if (kind === 'fuel'){ const t = new THREE.CylinderGeometry(1.2, 1.2, 11.6, 24); t.rotateX(PI / 2); t.translate(0, 2.75, 3.3); const L = [t.toNonIndexed()];
      for (const z of [-2.5, 9.1]){ const e = new THREE.SphereGeometry(1.2, 18, 8, 0, PI * 2, 0, PI / 2); e.rotateX(z < 0 ? -PI / 2 : PI / 2); e.scale(1, 1, 0.35); e.translate(0, 2.75, z); L.push(e.toNonIndexed()); }
      cargo = new THREE.Mesh(weldList(L), tankMat);
      D.push(cg(bxg(-0.4, 3.95, -1.5, 0.4, 4.02, 8.0), 0x5a5a60), cg(bxg(-1.22, 2.5, -2.4, 1.22, 2.75, 9.0), col === undefined ? 0xd8302a : col));
      for (const z of [0, 4, 8]) D.push(cg(bxg(-0.3, 3.9, z - 0.3, 0.3, 4.1, z + 0.3), 0x3a3a40));
      Dc.push(at(decoPlane('skirt', 10, 0.35), 1.21, 2.62, 3.3, PI / 2), at(decoPlane('skirt', 10, 0.35), -1.21, 2.62, 3.3, -PI / 2)); }
    else if (kind === 'cane'){ D.push(cg(bxg(-1.25, 1.3, -3.4, 1.25, 1.42, 9.9), 0x6a4a2a)); for (const s of [-1, 1]) for (let z = -3.2; z < 9.9; z += 1.6) D.push(cg(bxg(s * 1.22 - 0.06, 1.42, z, s * 1.22 + 0.06, 2.9, z + 0.14), 0x8a5a3a));
      const heap = new THREE.CylinderGeometry(1.3, 1.3, 13.4, 12, 1, false, 0, PI); heap.rotateX(PI / 2); heap.rotateZ(PI / 2); heap.scale(1, 1.25, 1); heap.translate(0, 2.4, 3.25); const L = [heap.toNonIndexed(), bxg(-1.18, 1.42, -3.35, 1.18, 2.4, 9.85)];
      const uvs = l => { const uv = l.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3); return l; }; cargo = new THREE.Mesh(weldList(L.map(uvs)), caneMat);
      for (let k = 0; k < 40; k++){ const st = new THREE.CylinderGeometry(0.04, 0.05, 2.2, 5); st.rotateX(PI / 2 + (Math.random() - 0.5) * 0.3); st.translate((Math.random() - 0.5) * 2, 2.6 + Math.random() * 1.3, -3.6 - Math.random() * 0.4); D.push(cg(st.toNonIndexed(), Math.random() < 0.5 ? 0x8a9a3a : 0x6a4a2a)); } }
    else { const t = new THREE.CylinderGeometry(1.15, 1.15, 10.6, 20); t.rotateX(PI / 2); t.translate(0, 3.0, 3.4); const L = [t.toNonIndexed()];
      for (const z of [0.8, 5.8]){ const h = new THREE.ConeGeometry(1.0, 1.4, 14); h.rotateX(PI); h.translate(0, 1.85, z); L.push(h.toNonIndexed()); }
      for (const z of [-1.9, 8.7]){ const e = new THREE.SphereGeometry(1.15, 16, 6, 0, PI * 2, 0, PI / 2); e.rotateX(z < 3 ? -PI / 2 : PI / 2); e.scale(1, 1, 0.3); e.translate(0, 3.0, z); L.push(e.toNonIndexed()); }
      cargo = new THREE.Mesh(mergeColored(L.map(l => cg(l, 0xc8c6be))), SM); D.push(cg(bxg(-1.17, 2.7, -1.0, 1.17, 3.2, 7.8), 0x2a6ad8)); }
    Dc.push(at(decoPlane('tail', 2.4, 0.9), 0, 0.62, -3.52, PI));
    const add = (geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; g.add(m); return m; };
    add(weldList(D.map(x => x.index ? x.toNonIndexed() : x)), SM); add(weldList(Dc), DECO.mat, false); cargo.castShadow = true; cargo.receiveShadow = true; g.add(cargo);
    const tl = tailMat.clone(); add(weldList([bxg(-1.2, 0.82, -3.53, -0.85, 0.98, -3.5), bxg(0.85, 0.82, -3.53, 1.2, 0.98, -3.5)]), tl, false);
    const wheels = [];
    for (const z of [-1.3, 0, 1.3]){ const spin = new THREE.Mesh(WGA, SM); spin.castShadow = true; spin.position.set(0, TWR, z); g.add(spin); wheels.push(spin); }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 14), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.65 })); blob.rotation.x = -PI / 2; blob.position.set(0, 0.03, 3.2); g.add(blob);
    g.userData = { wheels, tail: tl, cargo };
    scene.add(g); return g;
  }
  function spawnTrailer(kind, x, z, h, job){
    const col = kind === 'box' ? pick(CONT_COLS) : kind === 'fuel' ? pick([0xd8302a, 0x2a6ad8, 0x1f9a5a]) : undefined;
    const tr = { kind, col, mesh: makeTrailerMesh(kind, col), x, z, h, y: 0, pitch: 0, spin: 0, dmg: 0, lorry: null, job: !!job, cx: x, cz: z, vx: 0, vz: 0, hitCD: 0, jkCD: 0 };
    A.trailers.push(tr); trailerPose(tr); return tr;
  }
  function removeTrailer(tr, puff){
    const i = A.trailers.indexOf(tr); if (i >= 0) A.trailers.splice(i, 1);
    if (tr.lorry){ tr.lorry.aeTr = null; tr.lorry = null; }
    if (puff) for (let k = 0; k < 5; k++) emitSparks(tr.cx + (Math.random() - 0.5) * 3, 2, tr.cz + (Math.random() - 0.5) * 8, 4);
    freeObj(tr.mesh);
  }
  function trailerPose(tr){
    const s = Math.sin(tr.h), c = Math.cos(tr.h);
    tr.cx = tr.x + s * 3.25; tr.cz = tr.z + c * 3.25;
    const gy = (hasGround(tr.x, tr.z) || raisedAt(tr.x, tr.z)) ? groundAt(tr.x, tr.z, (tr.lorry ? tr.lorry.y : tr.y) + 1) : 0;
    tr.y = gy; const front = tr.lorry ? tr.lorry.y : (hasGround(tr.x + s * TL, tr.z + c * TL) || raisedAt(tr.x + s * TL, tr.z + c * TL)) ? groundAt(tr.x + s * TL, tr.z + c * TL, gy + 1) : 0;
    tr.pitch = -Math.atan2(front - gy, TL);
    const m = tr.mesh; m.position.set(tr.x, gy, tr.z); m.rotation.y = tr.h; m.rotation.x = tr.pitch;
  }
  // hitch the trailer to the lorry: it snaps onto the fifth wheel
  function hitch(L, tr, quiet){
    tr.lorry = L; L.aeTr = tr; A.armed = false; A.armFrom = null;
    const s = Math.sin(L.h), c = Math.cos(L.h), hx = L.x - s * HITCH, hz = L.z - c * HITCH, dx = tr.x - hx, dz = tr.z - hz, d = Math.hypot(dx, dz) || 1;
    tr.x = hx + dx / d * TL; tr.z = hz + dz / d * TL; tr.h = Math.atan2(hx - tr.x, hz - tr.z); trailerPose(tr);
    if (!quiet){ banner('HITCHED!', 'The trailer is on · drive gently, it swings wide', 'var(--cyan)'); aeSound('clunk'); setTimeout(() => aeSound('hiss'), 250); }
  }
  function unhitch(L, quiet){
    const tr = L.aeTr; if (!tr) return; L.aeTr = null; tr.lorry = null; A.armed = false; A.armFrom = tr;
    if (!quiet){ banner('UNHITCHED', 'Back up under it again and press ' + keyName('use') + ' to hitch', 'var(--gold)'); aeSound('hiss'); }
  }
  // can this lorry hitch a trailer right now? (the fifth wheel under the trailer's kingpin, roughly lined up)
  function hitchable(L){
    if (!L || L.aeTr) return null;
    const s = Math.sin(L.h), c = Math.cos(L.h), hx = L.x - s * HITCH, hz = L.z - c * HITCH; let best = null, bd = 1e9;
    for (const tr of A.trailers){ if (tr.lorry) continue; const kx = tr.x + Math.sin(tr.h) * TL, kz = tr.z + Math.cos(tr.h) * TL, d = Math.hypot(kx - hx, kz - hz); if (d < bd){ bd = d; best = tr; } }
    if (!best) return null;
    const ok = bd < 1.5 && Math.abs(wrapA(L.h - best.h)) < 0.75 && (A.armed || A.armFrom !== best);
    return { tr: best, d: bd, ok };
  }
  const _probe = { x: 0, z: 0, y: 0, vx: 0, vz: 0, gy: 0, aeProbe: true, spec: { amphib: true } };
  const PROBES = [[-1.0, -2.6, 1.0], [1.0, -2.6, 1.0], [0, 3.3, 1.3]];
  function trailerStep(L, tr, dt){
    const s = Math.sin(L.h), c = Math.cos(L.h), hx = L.x - s * HITCH, hz = L.z - c * HITCH, vF = L.vx * s + L.vz * c;
    // a big jump (reset, teleport): put the trailer straight behind
    let jumped = false; if (Math.hypot(tr.x + Math.sin(tr.h) * TL - hx, tr.z + Math.cos(tr.h) * TL - hz) > 6){ tr.h = L.h; tr.x = hx - s * TL; tr.z = hz - c * TL; jumped = true; }
    const ox = tr.x, oz = tr.z;
    // the axles are dragged (or pushed, when reversing) by the hitch
    let dx = tr.x - hx, dz = tr.z - hz, d = Math.hypot(dx, dz) || 1e-6;
    let ax = hx + dx / d * TL, az = hz + dz / d * TL, th = Math.atan2(hx - ax, hz - az);
    let phi = wrapA(L.h - th);
    // reversing is naturally unstable (the trailer swings out more and more); Arcade driving damps it a bit
    if (vF < -0.3) th += phi * Math.min(1, -vF * dt / TL * (game.driveArcade ? 0.55 : 0.2));
    // jack-knife: brake hard while turning and the trailer pushes the cab round
    if (L === game.player && keys.brake && vF > 7 && Math.abs(phi) > 0.05) th -= Math.sign(phi) * clamp((vF - 7) / 14, 0, 1) * 0.85 * dt * Math.min(1, Math.abs(phi) * 5);
    phi = wrapA(L.h - th);
    if (Math.abs(phi) > 1.42){ phi = Math.sign(phi) * 1.42; th = L.h - phi; }
    tr.jkCD = Math.max(0, tr.jkCD - dt);
    const braking = L === game.player && keys.brake && vF > 6;
    if (Math.abs(phi) > (braking ? 0.9 : 1.3) && vF > (braking ? 6 : 11) && tr.jkCD <= 0 && L === game.player){
      tr.jkCD = 5; tr.dmg += 0.07 * CARGO[tr.kind].fragile; game.shake = 0.7; L.vx *= 0.55; L.vz *= 0.55;
      banner('JACK-KNIFE!', 'Don\'t brake hard while turning with a trailer', 'var(--pink)'); try { LG.HFX.sfx('screech', 0.8, 0.5); } catch (e){}
    }
    if (tr.jkCD > 3.5 && L === game.player){ L.vx *= Math.exp(-2.5 * dt); L.vz *= Math.exp(-2.5 * dt); }
    ax = hx - Math.sin(th) * TL; az = hz - Math.cos(th) * TL;
    // the trailer bumps into walls: push its back end out of the way (and the whole rig, when reversing into something)
    const ts = Math.sin(th), tc = Math.cos(th); let hit = 0;
    for (const [px, pz, r] of PROBES){
      const wx = ax + tc * px + ts * pz, wz = az - ts * px + tc * pz;
      _probe.x = wx; _probe.z = wz; _probe.y = tr.y + 0.5; _probe.gy = tr.y; _probe.vx = (ax - ox) / Math.max(dt, 1e-3); _probe.vz = (az - oz) / Math.max(dt, 1e-3); _probe.lx = undefined; _probe.onWater = false;
      const h = collideWorld(_probe, r); const mx = _probe.x - wx, mz = _probe.z - wz;
      if (h > 0 || mx * mx + mz * mz > 1e-6){
        hit = Math.max(hit, h);
        ax += mx; az += mz;
        const along = mx * ts + mz * tc;   // pushed toward the hitch: the rig can't go back any further
        if (along > 0.002 && pz < 0){ L.x += ts * along; L.z += tc * along; const vn = L.vx * ts + L.vz * tc; if (vn < 0){ L.vx -= ts * vn; L.vz -= tc * vn; } }
      }
    }
    if (hit > 0){
      const s2 = Math.sin(L.h), c2 = Math.cos(L.h), hx2 = L.x - s2 * HITCH, hz2 = L.z - c2 * HITCH; dx = ax - hx2; dz = az - hz2; d = Math.hypot(dx, dz) || 1e-6;
      ax = hx2 + dx / d * TL; az = hz2 + dz / d * TL; th = Math.atan2(hx2 - ax, hz2 - az);
      tr.hitCD = Math.max(0, tr.hitCD - dt);
      if (hit > 2.5 && L === game.player && !jumped){ tr.dmg += Math.min(0.25, (hit - 2) * 0.012) * CARGO[tr.kind].fragile; if (tr.hitCD <= 0){ tr.hitCD = 0.25; emitSparks(ax, 1.2, az, 6); blip(140 + Math.random() * 60, .12, 'sawtooth'); if (hit > 8) game.shake = Math.max(game.shake, 0.4); } }
      else if (L === game.player && Math.random() < dt * 6) emitSparks(ax, 0.9, az, 2);
    }
    const moved = (ax - ox) * Math.sin(th) + (az - oz) * Math.cos(th);
    tr.vx = (ax - ox) / Math.max(dt, 1e-3); tr.vz = (az - oz) / Math.max(dt, 1e-3);
    tr.x = ax; tr.z = az; tr.h = th; tr.spin += moved / TWR;
    for (const w of tr.mesh.userData.wheels) w.rotation.x = tr.spin;
    trailerPose(tr);
    // brake lights follow the lorry's
    const tl = tr.mesh.userData.tail; if (tl) tl.emissiveIntensity = (L === game.player ? keys.brake && !game.onFoot : false) ? HDR * 1.9 : tailMat.emissiveIntensity * 1.1;
    if (L === game.player) bumpCars(tr, dt);
  }
  // traffic and police that touch the trailer get shoved aside (and the cargo takes a knock)
  function bumpCars(tr, dt){
    const push = (o, light) => {
      if (Math.abs(o.x - tr.cx) > 12 || Math.abs(o.z - tr.cz) > 12) return;
      const ox = o.x, oz = o.z, ovx = o.vx || 0, ovz = o.vz || 0; o.vx = ovx - tr.vx; o.vz = ovz - tr.vz;
      const h = obbPush(o, 1.6, tr.cx, tr.cz, tr.h, 1.3, 6.6, 4.3);
      const mx = o.x - ox, mz = o.z - oz; o.vx = ovx; o.vz = ovz;
      if (mx * mx + mz * mz > 1e-6){
        if (light){ o.hit = Math.max(o.hit || 0, 1.5); o.vx = tr.vx * 0.5 + mx / dt * 0.3; o.vz = tr.vz * 0.5 + mz / dt * 0.3; o.spin = (Math.random() - 0.5) * 3; }
        if (o.bump !== undefined){ o.bump = 2.5; o.v *= 0.5; }
        if (h > 4){ tr.dmg += Math.min(0.12, h * 0.006) * CARGO[tr.kind].fragile; if (tr.hitCD <= 0){ tr.hitCD = 0.3; blip(110, .15, 'sawtooth'); emitSparks((o.x + tr.cx) / 2, 1, (o.z + tr.cz) / 2, 6); } }
      }
    };
    for (const o of game.traffic) push(o, true);
    for (const o of game.police) push(o, false);
    for (const o of htCars()) if (o.mesh.visible) push(o, false);
  }
  // expressway and city traffic slow down behind the trailer instead of driving into it
  wrap('trafficGap', _tg => function(t, fx, fz){
      let gap = _tg(t, fx, fz);
      for (const tr of A.trailers){ if (Math.abs(tr.cx - t.x) > 30 || Math.abs(tr.cz - t.z) > 30) continue;
        for (const k of [-5, 0, 5]){ const x = tr.cx + Math.sin(tr.h) * k, z = tr.cz + Math.cos(tr.h) * k, dx = x - t.x, dz = z - t.z, a = dx * fx + dz * fz; if (a > 0.5 && a < 22 && Math.abs(dx * fz - dz * fx) < 2.8) gap = Math.min(gap, a); } }
      return gap; });
  const htCars = () => (typeof LG.LX !== 'undefined' && LG.LX && LG.LX.cars) || [];
  function hwyYield(){
    const HC = htCars(); if (!HC.length) return;
    for (const tr of A.trailers){ if (!tr.lorry) continue;
      for (const c of HC){ if (!c.mesh.visible || Math.abs(c.x - tr.cx) > 40 || Math.abs(c.z - tr.cz) > 40) continue;
        const fx = Math.sin(c.h), fz = Math.cos(c.h); for (const k of [-6, 0, 6]){ const dx = tr.cx + Math.sin(tr.h) * k - c.x, dz = tr.cz + Math.cos(tr.h) * k - c.z, a = dx * fx + dz * fz; if (a > 0 && a < 16 && Math.abs(dx * fz - dz * fx) < 2.6){ c.bump = Math.max(c.bump || 0, 0.35); } } } }
  }

  /* ================= sounds: air brakes, a big two-tone air horn, the reversing beeper, the hitch clunk ================= */
  function aeSound(kind){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.01, out = game.actx.createGain(); out.gain.value = 1; toBus(out, 0.2);
    if (kind === 'hiss'){ sfxNoise('highpass', 2600, 0.8, t, 0.75, 0.22, out, 0.01); sfxNoise('bandpass', 5200, 1.2, t, 0.5, 0.12, out, 0.005); }
    else if (kind === 'clunk'){ sfxOsc('square', 120, t, 0.14, 0.25, out, 0.002, 60); sfxNoise('lowpass', 900, 1, t, 0.12, 0.3, out); }
    else if (kind === 'beep'){ sfxOsc('square', 1080, t, 0.18, 0.06, out, 0.004); }
    else if (kind === 'horn'){
      const lp = game.actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(out); out.gain.value = 0.9;
      for (const f of [155, 196, 233]){ const o = game.actx.createOscillator(), g = game.actx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.95, t); o.frequency.linearRampToValueAtTime(f, t + 0.08);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.05); g.gain.setValueAtTime(0.11, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 1.05); }
    }
  }
  // H in a lorry: the big air horn instead of the car horn
  addEventListener('keydown', e => {
    if (e.repeat || game.state !== 'play' || !game.player || !game.player.aeLorry || game.onFoot || keyCode(e.code) !== 'KeyH') return;
    if (typeof SL !== 'undefined') SL.hornCD = 0.6; aeSound('horn');
    const p = peds.find(p => p.on && p.m.visible && Math.hypot(p.x - game.player.x, p.z - game.player.z) < 18); if (p && typeof slSay === 'function' && Math.random() < 0.7) slSay(p, pick(['Aiyo!', 'So loud!', 'Lorry anna!', 'Super horn!']), 1.3);
  }, true);

  /* ================= driving the lorry: weight, wider turns, extra probes front and back, the rig's sounds ================= */
  const _cabProbe = { x: 0, z: 0, y: 0, vx: 0, vz: 0, gy: 0, aeProbe: true, spec: { amphib: true } };
  let revBeepT = 0, hissArm = 0;
  function lorryDrive(dt, speed){
    const L = game.player, tr = L.aeTr, sp = L.spec;
    const load = tr ? CARGO[tr.kind].kg : 0;
    sp.max = tr ? 25 - load / 4000 : 28; sp.accel = tr ? 8.2 - load / 5000 : 11; sp.turn = tr ? 1.5 : 1.6; sp.kg = 9000 + (tr ? 6000 + load : 0);
    // the nose and the back of the cab push off walls too (the car's own circle only covers the middle)
    const s = Math.sin(L.h), c = Math.cos(L.h);
    for (const [o, r] of [[2.2, 1.3], [-2.4, 1.25]]){
      const x = L.x + s * o, z = L.z + c * o; Object.assign(_cabProbe, { x, z, y: L.y + 0.5, gy: L.gy || 0, vx: L.vx, vz: L.vz, lx: undefined, onWater: false });
      const h = collideWorld(_cabProbe, r), mx = _cabProbe.x - x, mz = _cabProbe.z - z;
      if (mx * mx + mz * mz > 1e-6){ L.x += mx; L.z += mz; L.vx = _cabProbe.vx; L.vz = _cabProbe.vz; if (h > 11){ game.shake = Math.min(1, h / 30); blip(90, .2, 'sawtooth'); damageCar(L, (h - 9) / 70, mx, mz); } }
    }
    if (tr) trailerStep(L, tr, dt);
    // reversing beeper, air brakes letting off when you stop
    const vF = L.vx * s + L.vz * c;
    if (vF < -0.6){ revBeepT -= dt; if (revBeepT <= 0){ revBeepT = 0.55; aeSound('beep'); } } else revBeepT = 0;
    if (keys.brake && vF > 3) hissArm = 2; else hissArm -= dt;
    if (hissArm > 0 && Math.abs(vF) < 0.4){ hissArm = 0; aeSound('hiss'); }
    L.mesh.position.set(L.x, L.y, L.z);
  }
  wrap('updatePlayerCar', _upc => function(dt){ const sp = _upc(dt); if (game.player && game.player.aeLorry && !game.onFoot) lorryDrive(dt, sp); return sp; });

  /* ================= F spots: hitch/unhitch, unload, the job boards, the maze ================= */
  function aeMark(speed){
    if (!game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket || game.state !== 'play' || game.mode !== 'free') return null;
    const m = game.mission;
    if (m && m.type === 'aeHaul' && m.ae.inZone && speed < 2.5) return { label: 'Unload here · or back the trailer into the yellow bay for a bonus', go: () => { m.ae.unload = true; } };
    if (game.player.aeLorry && speed < 2.5){
      if (game.player.aeTr) return { label: 'Unhitch the trailer', go: () => unhitch(game.player) };
      const H = hitchable(game.player);
      if (H && H.ok) return { label: 'Hitch the trailer', go: () => hitch(game.player, H.tr) };
      if (H && H.d < 7 && (A.armed || A.armFrom !== H.tr)) return { label: 'Back up slowly under the trailer', go: () => banner('', 'Reverse until the back of the lorry is under the front of the trailer', 'var(--gold)') };
    }
    return null;
  }
  wrap('findMark', _fm => function(speed){ const r = aeMark(speed); return r || _fm(speed); });
  MARK_FINDERS.push((speed, f) => {
    if (game.heat > 0) return null;
    for (const B of [BOARD_PORT, BOARD_PARK]) if (Math.hypot(f.x - B.x, f.z - B.z) < 13) return { label: 'Lorry jobs · ' + B.name, go: () => openBoard(B.key) };
    if (Math.hypot(f.x - MAZE_START.x, f.z - MAZE_START.z - 6) < 12) return { label: 'Container Maze · lose the police!', go: startMaze };
    return null;
  });
  const beacons = [];
  for (const [B, col, lab] of [[BOARD_PORT, 0xffb08a, 'LORRY JOBS'], [BOARD_PARK, 0xffb08a, 'LORRY JOBS'], [MAZE_START, 0xff9a3a, 'CONTAINER MAZE']]){ const b = makeBeacon(col, lab); b.position.set(B.x, 0, B.z + (B === MAZE_START ? 6 : 5)); b.visible = false; beacons.push(b); }
  // a glowing ring where the trailer's kingpin is, when you are in a lorry without one
  const pinRing = (() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 24), new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; m.visible = false; scene.add(m); return m; })();

  /* ================= lorry jobs: offers, the board, the run, the delivery bay ================= */
  const AE_EXCL = /Isle|Rally|Ridge|Dust Bowl|Mudbath|Teak|Kappal|Stunt|Ring Road|Coast Road|Tea Stall|Speed Straight|Night Meet/;
  function destinations(from){
    const by = new Map();
    for (const s of EXTRA_SPOTS){ if (!s.area || AE_EXCL.test(s.area)) continue; let L = by.get(s.area); if (!L) by.set(s.area, L = []); L.push(s); }
    const out = [];
    for (const [name, L] of by){ if (L.length < 2) continue; const s = L[Math.floor(L.length / 2)], d = Math.hypot(s.x - from.x, s.z - from.z); if (d > 600) out.push({ name, spots: L, d }); }
    // two drops inside the city too
    for (const [name, px, pz] of [['Chennai City Market', 90, 120], ['Marina Warehouses', 330, 330]]){ const c = nearestRoad(px); out.push({ name, spots: [{ x: c + 4.5, z: pz, h: 0 }], d: Math.hypot(c - from.x, pz - from.z) }); }
    return out;
  }
  const BOARD_CARGO = { port: ['box', 'box', 'fuel', 'box', 'cement', 'fuel'], park: ['cane', 'cement', 'fuel', 'cane', 'box', 'cement'] };
  function makeOffers(key){
    const B = A.boards[key], D = destinations(B).sort(() => Math.random() - 0.5), out = [];
    BOARD_CARGO[key].forEach((cargo, i) => {
      const dst = D[i % Math.max(1, D.length)]; if (!dst) return;
      const sp = dst.spots[Math.floor(Math.random() * dst.spots.length)], dist = Math.hypot(sp.x - B.x, sp.z - B.z) * 1.35, C = CARGO[cargo];
      out.push({ cargo, board: key, dest: { name: dst.name, x: sp.x, z: sp.z, h: sp.h || 0 }, dist, time: Math.round(dist / 13 + 75), pay: Math.round((900 + dist * 2.2) * C.k / 50) * 50 });
    });
    return out.sort((a, b) => a.dist - b.dist);
  }
  const haulSave = () => game.save.aeHaul || (game.save.aeHaul = { n: 0, earn: 0, perfect: 0, km: 0, best: 0, maze: 0 });
  function openBoard(key){
    if (game.state !== 'play') return;
    A.board = key; A.offers = makeOffers(key); A.openT = performance.now(); game.state = 'aeBoard';
    if (game.player) game.player.vx = game.player.vz = 0; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true;
    const S = haulSave(), B = A.boards[key];
    $('aeKick').textContent = B.name + ' · லாரி வேலை'; $('aeSum').textContent = `Deliveries ${S.n} · earned ${fmtR(S.earn)} · perfect reversing ${S.perfect}`;
    $('aeList').replaceChildren(...A.offers.map((o, i) => { const C = CARGO[o.cargo], b = document.createElement('button'); b.className = 'aeOff'; b.dataset.i = i;
      const km = (o.dist / 1000).toFixed(1), mm = `${Math.floor(o.time / 60)}:${String(o.time % 60).padStart(2, '0')}`;
      b.innerHTML = `<i>${C.ic}</i><span><b>${i + 1} · ${C.name} → ${phEscA(o.dest.name)}</b><small>${km} km · ${mm} · ${C.say}</small></span><em>${fmtR(o.pay)}</em>`;
      b.onclick = e => { e.stopPropagation(); startHaul(o); }; return b; }));
    $('aePanel').hidden = false;
  }
  const phEscA = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function closeBoard(){ $('aePanel').hidden = true; if (game.state === 'aeBoard'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  addEventListener('keydown', e => {
    if (game.state !== 'aeBoard' || e.repeat || performance.now() - (A.openT || 0) < 250) return;
    const c = keyCode(e.code), n = /^Digit([1-6])$/.exec(e.code);
    if (n){ e.preventDefault(); e.stopImmediatePropagation(); const o = A.offers[+n[1] - 1]; if (o) startHaul(o); }
    else if (c === 'Escape' || c === 'KeyF' || c === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); closeBoard(); }
  }, true);
  // the yellow delivery bay painted on the road
  const bayTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 250);
    for (let y = 0; y < 40; y += 10){ g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 22); g.lineTo(64, y + 28); g.lineTo(0, y + 6); g.fill(); }
    g.save(); g.translate(32, 150); g.rotate(-PI / 2); g.fillStyle = '#ffd166'; g.font = '700 30px Teko, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('UNLOAD', 0, 0); g.restore();
    return new THREE.CanvasTexture(c); })();
  const bayMesh = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 17).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: bayTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; })();
  const HAUL_G = { name: 'Lorry Job', color: 0xffb08a, cd: 0, desc: '' };
  function startHaul(o){
    closeBoard();
    if (game.mission) endMission(false, ''); if (game.heat > 0) setHeat(0);
    const B = A.boards[o.board], C = CARGO[o.cargo];
    let L = !game.onFoot && game.player && game.player.aeLorry ? game.player : null;
    for (const t of A.trailers.slice()) if (t.job || (L && t.lorry === L)) removeTrailer(t);
    if (!L){
      if (game.onFoot){ game.onFoot = false; game.ped.mesh.visible = false; }
      else { game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); while (parked.filter(q => !q.fixed).length > 3){ const i = parked.findIndex(q => !q.fixed); disposeCar(parked[i]); parked.splice(i, 1); } }
      L = spawnLorry(B.sx, B.sz, B.sh); game.player = L; game.nos = Math.min(game.nos, nosCap());
    } else { const i = parked.indexOf(L); if (i >= 0) parked.splice(i, 1); }
    placePlayer(B.sx, B.sz, B.sh);
    const s = Math.sin(B.sh), c = Math.cos(B.sh), tr = spawnTrailer(o.cargo, B.sx - s * (HITCH + TL), B.sz - c * (HITCH + TL), B.sh, true); hitch(L, tr, true);
    const bay = { x: o.dest.x, z: o.dest.z, h: o.dest.h, y: hasGround(o.dest.x, o.dest.z) ? groundAt(o.dest.x, o.dest.z) : 0 };
    bayMesh.position.set(bay.x, bay.y + 0.08, bay.z); bayMesh.rotation.y = bay.h; bayMesh.visible = true;
    game.mission = { g: HAUL_G, type: 'aeHaul', t: 0, count: 0, limit: o.time, reward: 0, noHeat: true, title: `${C.ic} ${C.name} → ${o.dest.name}`, upd: haulUpd, ae: { o, tr, L, dmg0: L.dmg || 0, bay, inZone: false, still: 0, revT: 0, unload: false } };
    setObjective({ x: bay.x, z: bay.z }, 0xffd166); $('missionBox').hidden = false; $('aeCargoRow').hidden = false;
    banner('LORRY JOB', `${C.name} to ${o.dest.name} · ${(o.dist / 1000).toFixed(1)} km · H for the big horn`, 'var(--gold)'); aeSound('hiss'); blip(660, .15, 'triangle');
  }
  function haulUpd(m, dt, speed){
    const E = m.ae, tr = E.tr, L = E.L, C = CARGO[tr.kind];
    if (!A.trailers.includes(tr)) return { fail: 'The trailer is gone' };
    if (!lorryAlive(L)) return { fail: 'You left the lorry behind' };
    if (game.player === L){ const d = L.dmg || 0; if (d > E.dmg0){ tr.dmg += (d - E.dmg0) * 0.6 * C.fragile; } E.dmg0 = d; }
    const dmg = clamp(tr.dmg, 0, 1), pct = Math.round((1 - dmg) * 100);
    const fill = $('aeCargoFill'); fill.style.width = pct + '%'; fill.style.background = SET.cb ? (pct > 60 ? '#3f8cff' : pct > 30 ? '#ffd166' : '#ff9a1a') : (pct > 60 ? '#5ef28a' : pct > 30 ? '#ffd166' : '#ff4f6a'); $('aeCargoPct').textContent = pct + '%';
    if (dmg >= 1) return { fail: 'The cargo is ruined!' };
    const bay = E.bay, bs = Math.sin(bay.h), bc = Math.cos(bay.h);
    const dT = Math.hypot(tr.cx - bay.x, tr.cz - bay.z), dL = Math.hypot(L.x - bay.x, L.z - bay.z);
    E.inZone = game.player === L && !game.onFoot && Math.min(dT, dL) < 24;
    const vF = L.vx * Math.sin(L.h) + L.vz * Math.cos(L.h);
    if (game.player === L && vF < -0.5 && dT < 45) E.revT = 3; E.revT = Math.max(0, E.revT - dt);
    const lx = (tr.cx - bay.x) * bc - (tr.cz - bay.z) * bs, lz = (tr.cx - bay.x) * bs + (tr.cz - bay.z) * bc, al = Math.abs(Math.sin(tr.h - bay.h));
    const inBay = Math.abs(lx) < 1.9 && Math.abs(lz) < 4.5 && al < 0.26;
    if (inBay && speed < 1){ E.still += dt; if (E.still > 0.8) return finishHaul(m, true); } else E.still = 0;
    if (E.unload && E.inZone) return finishHaul(m, false); E.unload = false;
    if (!tr.lorry) return dT < 30 ? 'Unloading needs the trailer in the bay · or hitch it again' : `Hitch your trailer again! Back up to it and press ${keyName('use')}`;
    if (E.inZone) return inBay ? 'In the bay! Stop…' : 'Back the trailer into the yellow bay for a bonus · or press ' + keyName('use') + ' to unload';
    return `${C.ic} ${C.name} → ${E.o.dest.name} · ${dT > 1000 ? (dT / 1000).toFixed(1) + ' km' : Math.round(dT) + ' m'}`;
  }
  function finishHaul(m, inBay){
    const E = m.ae, tr = E.tr, C = CARGO[tr.kind], dmg = clamp(tr.dmg, 0, 1), left = Math.max(0, m.limit - m.t), rev = inBay && E.revT > 0;
    const base = E.o.pay, cut = Math.round(base * dmg / 50) * 50, timeB = Math.round(left * 8 / 50) * 50, bayB = inBay ? (rev ? 2500 : 1000) : 0;
    m.reward = Math.max(500, base - cut + timeB + bayB);
    const S = haulSave(); S.n++; S.earn += m.reward; S.km += E.o.dist / 1000; if (rev) S.perfect++; S.best = Math.max(S.best, m.reward); persist();
    ST.aeDeliveries = (ST.aeDeliveries || 0) + 1; ST.aeLorryKm = Math.round(S.km);
    const msg = (rev ? 'REVERSED INTO THE BAY +' + fmtR(bayB) : inBay ? 'Parked in the bay +' + fmtR(bayB) : 'Unloaded') + (cut ? ` · damage -${fmtR(cut)}` : ' · not a scratch!');
    if (tr.lorry) unhitch(tr.lorry, true); removeTrailer(tr, true); aeSound('hiss'); try { LG.HFX.sfx('cash', 0.8); } catch (e){}
    endMission(true, msg); banner(rev ? 'PERFECT DELIVERY!' : 'DELIVERED!', `+${fmtR(m.reward)} · ${msg}`, 'var(--gold)');
    addXP(120 + Math.round(E.o.dist / 1000 * 40) + (rev ? 100 : 0), 'Lorry delivery'); gameEvent('aeDelivery', { pay: m.reward, cargo: tr.kind, km: E.o.dist / 1000, rev });
    setWaypoint({ x: BOARD_PORT.x, z: BOARD_PORT.z, name: 'Kappal Freight · next load' });
    return '';
  }
  onHook('event', (type, d) => {
    if (type !== 'mission' || !game.mission) return;
    if (game.mission.type === 'aeHaul'){ bayMesh.visible = false; $('aeCargoRow').hidden = true; if (!d.ok && game.mission.ae.tr) game.mission.ae.tr.job = false; }
  });

  /* ================= the Container Maze: start a chase in the yard and lose the police among the stacks ================= */
  const MAZE_G = { name: 'Container Maze', color: 0xff9a3a, cd: 0, desc: '' };
  function startMaze(){
    if (game.mission) return;
    game.mission = { g: MAZE_G, type: 'aeMaze', t: 0, count: 0, limit: 180, reward: 0, title: 'Container Maze', upd: mazeUpd };
    objMarker.visible = false; $('missionBox').hidden = false;
    setHeat(2); dispatchMsg('Suspect at the container port! All units!');
    banner('CONTAINER MAZE', 'The police are coming! Lose them between the stacks', 'var(--pink)'); blip(520, .2, 'square');
  }
  function mazeUpd(m){
    const f = focus();
    if (m.t > 1.5 && game.heat === 0){
      const S = haulSave(), first = !S.maze || m.t < S.maze; if (first){ S.maze = m.t; persist(); }
      m.reward = 6000 + Math.max(0, Math.round((120 - m.t) * 50 / 50) * 50) + (first ? 2000 : 0);
      endMission(true, `Escaped in ${fmt(m.t)}${first ? ' · new best!' : ''}`); addXP(250, 'Container Maze'); return '';
    }
    if (!nearPort(f.x, f.z, 220)) return { fail: 'You left the port!' };
    return m.t < 1.5 ? 'Here they come…' : 'Lose the police in the container maze!';
  }

  /* ================= places: area, road spots, teleports, entry banner, the free practice lorry ================= */
  AREAS.push({ name: 'Kappal Container Port', x: PC.x, z: PC.z, r: 330 });
  {
    const area = 'Kappal Container Port';
    for (let x = T.x0 + 20; x < T.x1 - 20; x += 30) if (Math.abs(x - 470) > 12) EXTRA_SPOTS.push({ x, z: -1718, h: PI / 2, area }, { x, z: -1726, h: -PI / 2, area });
    for (let z = -2080; z < -1745; z += 30) EXTRA_SPOTS.push({ x: 466, z, h: PI, area }, { x: 474, z, h: 0, area });
    for (let x = -320; x < 330; x += 40) if (!CRANE_X.some(c => Math.abs(c - x) < 16)) EXTRA_SPOTS.push({ x, z: APRON, h: PI / 2, area });
  }
  Object.assign(TP, { port: [470, -1745, PI], freight: [BOARD_PORT.sx, BOARD_PORT.sz, 0], maze: [MAZE_START.x, MAZE_START.z + 14, PI], lorrypark: [BOARD_PARK.sx, BOARD_PARK.sz, PI / 2] });
  let zoneIn = false, zoneT = 0;
  const CAMK = { d: 0, y: 0 };
  onHook('play', dt => {
    const big = game.player && !game.onFoot && game.player.aeLorry && !game.inPlane && (game.camMode === 0 || game.camMode === 2), k = 1 - Math.exp(-2.5 * dt);
    CAMK.d += ((big ? (game.player.aeTr ? 1 : 0.55) : 0) - CAMK.d) * k;
    if (CAMK.d < 0.01 || !game.player || game.onFoot) return;
    const base = game.camMode === 2 ? [20, 9] : [11, 4.6], want = [base[0] * (1 + CAMK.d * (game.camMode === 2 ? 0.9 : 1.55)), base[1] * (1 + CAMK.d * 1.1)];
    game.camDist = Math.max(game.camDist, want[0]); game.camY = Math.max(game.camY, (game.player.y || 0) + want[1]);
  });
  onHook('play', () => {
    if ((zoneT -= game.gdt) > 0) return; zoneT = 0.25;
    if (game.inPlane || game.inSpace || game.inRocket || game.mode !== 'free') return;
    const f = focus(); if (!f) return;
    const inside = inT(f.x, f.z) && f.z < -1712;
    if (inside && !zoneIn){
      zoneIn = true; banner('KAPPAL CONTAINER PORT', 'கப்பல் சரக்கு முனையம் · cranes · lorry jobs · container maze', 'var(--peach)'); blip(660, .12, 'triangle'); setTimeout(() => blip(990, .14, 'triangle'), 110);
      const seen = game.save.areasSeen || (game.save.areasSeen = []); if (!seen.includes('KAPPAL CONTAINER PORT')){ seen.push('KAPPAL CONTAINER PORT'); persist(); addXP(150, 'New place: Kappal Container Port'); ST.placesFound = (ST.placesFound || 0) + 1; }
    } else if (!inside && zoneIn && !nearPort(f.x, f.z, -30)) zoneIn = false;
  });
  onHook('start', m => {
    for (const t of A.trailers.slice()) removeTrailer(t); A.lorries.length = 0; bayMesh.visible = false; $('aeCargoRow').hidden = true; A.armed = false; A.armFrom = null;
    if (game.mode !== 'free') return;
    // a lorry and an empty container trailer waiting in bay 5 to practise hitching
    const L = spawnLorry(452, -1934, 0, LORRY_COLS[0]); L.fixed = true; parked.push(L);
    spawnTrailer('box', 452, -1934 - HITCH - TL - 2.5, 0, false); A.practice = L;
  });
  RESET_FNS.push(() => {
    if (!game.player || game.onFoot || !inT(game.player.x, game.player.z)) return false;
    let b = null, bd = 1e12; for (const q of EXTRA_SPOTS){ if (q.area !== 'Kappal Container Port') continue; const d = (q.x - game.player.x) ** 2 + (q.z - game.player.z) ** 2; if (d < bd){ bd = d; b = q; } }
    if (!b) return false; placePlayer(b.x, b.z, b.h); return true;
  });

  /* ================= every frame: cranes, yard traffic, tugs, trailers, lights, map dots ================= */
  onHook('frame', (realDt, dt) => {
    if (game.state === 'menu' && !game.mode) return;
    const cp = camera.position, dC = Math.hypot(cp.x - PC.x, cp.z - PC.z), f = focus();
    A.near = dC < 1700;
    // far away: hide the moving parts, update nothing
    const show = dC < 1500;
    if (show !== A.shown){ A.shown = show; for (const im of [CRI.trolley, CRI.cables, CRI.spr, CRI.box, CRI.apron, YT.im, YT.stIm, YT.boxIm, YT.tugIm, ...A.masts]) im.visible = show; lhBeam.visible = false; }
    const cast = dC < 700; if (cast !== A.cast){ A.cast = cast; for (const im of [...CRI.frame, CRI.trolley, CRI.spr, CRI.box, CRI.apron, YT.im, YT.stIm, YT.boxIm, A.masts[0]]) im.castShadow = cast; }
    if (A.near){ updateCranes(); updateYard(dt, f); }

    const night = clamp(game.darkness * 1.3, 0, 1); A.poolMat.opacity = night * 0.36;
    lhLamp.color.copy(lampHeadMat.color).multiplyScalar(1.4); lhBeam.visible = night > 0.08 && dC < 3500; if (lhBeam.visible){ lhBeam.rotation.y = game.time * 0.8; lhBeam.material.opacity = night * 0.16; }
    for (const b of beacons) b.visible = game.mode === 'free' && !game.mission && dC < 700; for (const b of beacons) if (b.visible) b.userData.ring.rotation.z += dt;
    beacons[1].visible = game.mode === 'free' && !game.mission && !!f && Math.hypot(cp.x - BOARD_PARK.x, cp.z - BOARD_PARK.z) < 500;
    // trailers behind lorries that aren't yours right now (parked, bumped) still follow them
    for (const tr of A.trailers){ const L = tr.lorry; if (!L) continue; if (!lorryAlive(L)){ L.aeTr = null; tr.lorry = null; continue; }
      if (L !== game.player || game.onFoot){ const k = L.x * 7.31 + L.z * 3.17 + L.h; if (k !== tr._k){ tr._k = k; trailerStep(L, tr, Math.max(dt, 1e-3)); } } else tr._k = NaN; }
    const jobL = game.mission && game.mission.type === 'aeHaul' ? game.mission.ae.L : null;
    for (const L of A.lorries){ const d = L.mesh.userData.driver; if (d) d.visible = L === game.player && !game.onFoot && game.povOn !== L; L.mesh.visible = L === game.player || Math.abs(L.x - cp.x) + Math.abs(L.z - cp.z) < 1100; }
    for (const tr of A.trailers) tr.mesh.visible = (tr.lorry && tr.lorry === game.player) || Math.abs(tr.x - cp.x) + Math.abs(tr.z - cp.z) < 1100;
    for (let i = A.lorries.length - 1; i >= 0; i--){ const L = A.lorries[i]; if (L === game.player && !game.onFoot) continue; if (!L.mesh.parent){ A.lorries.splice(i, 1); continue; } if (parked.includes(L)) L.fixed = L === A.practice || L === jobL; }
    // get the inside of the cab ready the first time you sit in a lorry (it is standing still then)
    if (!A.warm && !LOWQ && game.state === 'play' && game.player && game.player.aeLorry && !game.onFoot){ A.warm = true; if (game.camMode !== 3) setTimeout(() => { try { if (game.player && game.player.spec.lorry) LG.CABIN.warm(game.player.spec, scene, camera); } catch (e){ console.warn('lorry cab', e); } }, 350); }
    hwyYield();
    // the kingpin ring helps you line up
    const H = game.state === 'play' && game.player && !game.onFoot && game.player.aeLorry ? hitchable(game.player) : null;
    if (H && H.d < 30){ const tr = H.tr; pinRing.visible = true; pinRing.position.set(tr.x + Math.sin(tr.h) * TL, tr.y + 1.36, tr.z + Math.cos(tr.h) * TL); pinRing.material.color.setHex(H.ok ? 0x9dff3a : 0x5ef2ff); pinRing.scale.setScalar(1 + Math.sin(game.time * 6) * 0.12); }
    else pinRing.visible = false;
    if (game.player && game.player.aeLorry && !game.player.aeTr && A.armFrom){ const k = A.armFrom, d = Math.hypot(game.player.x - Math.sin(game.player.h) * HITCH - (k.x + Math.sin(k.h) * TL), game.player.z - Math.cos(game.player.h) * HITCH - (k.z + Math.cos(k.h) * TL)); if (d > 3.5) A.armed = true; }
  });

  /* ================= maps: the port on the minimap and the world map; trailers drawn on top of the minimap ================= */
  MAP_DRAWERS.push({
    mini(m, s, f){ const R = 200 / s; if (f.x + R < SEA_CUT.x0 || f.x - R > SEA_CUT.x1 || f.z + R < SEA_CUT.z0 || f.z - R > SEA_CUT.z1 + 40) return; m.fillStyle = '#2f78a6'; m.fillRect(SEA_CUT.x0, SEA_CUT.z0, SEA_CUT.x1 - SEA_CUT.x0 + 1, SEA_CUT.z1 - SEA_CUT.z0); m.drawImage(MC, MP.x0, MP.z0); },
    land(g, X, Z, k, T){ if (T.see(MP.x0, MP.z0, MP.x1, MP.z1)) g.drawImage(MC, X(MP.x0), Z(MP.z0), (MP.x1 - MP.x0) * k, (MP.z1 - MP.z0) * k); },
    places(add){ add({ id: 'a-port', name: 'Container Port', x: 70, z: -1990, imp: 74, col: '#ffd0b8', size: 15, k0: 0.055 }); }
  });
  wrap('drawMinimap', _dm => function(){
      _dm();
      if (!A.trailers.length && !(game.mission && game.mission.type === 'aeHaul')) return;
      const f = focus(); if (!f) return;
      const range = game.inPlane ? clamp(700 + game.inPlane.y * 5 + game.inPlane.v * 6, 700, 3200) : 380, R = 170, s = (2 * R) / range;
      mm.save(); mm.beginPath(); mm.arc(R, R, R, 0, PI * 2); mm.clip(); mm.translate(R, R); mm.rotate(f.h - PI); mm.scale(s, s); mm.translate(-f.x, -f.z);
      if (game.mission && game.mission.type === 'aeHaul'){ const b = game.mission.ae.bay; mm.save(); mm.translate(b.x, b.z); mm.rotate(-b.h); mm.fillStyle = '#ffd166'; mm.fillRect(-2.4, -8.5, 4.8, 17); mm.restore(); }
      for (const tr of A.trailers){ if (Math.abs(tr.cx - f.x) > range || Math.abs(tr.cz - f.z) > range) continue;
        mm.save(); mm.translate(tr.cx, tr.cz); mm.rotate(-tr.h); mm.fillStyle = tr.job ? '#ff9a3a' : '#d8d0c0'; mm.strokeStyle = '#1a0f2e'; mm.lineWidth = 2 / s; const w = Math.max(1.3, 2.5 / s); mm.fillRect(-w, -7.5, w * 2, 15); mm.strokeRect(-w, -7.5, w * 2, 15); mm.restore(); }
      mm.restore();
    });

  /* ================= menu tiles (Places) and the HUD's cargo bar ================= */
  {
    const tiles = document.querySelector('#menu .mPlaces .mtiles');
    for (const id of ['aePortBtn', 'aeJobsBtn']){ const b = $(id); if (b && tiles) tiles.appendChild(b); }
    const go = (x, z, h) => { startMode('free'); placePlayer(x, z, h); };
    $('aePortBtn').onclick = () => { go(470, -1745, PI); banner('KAPPAL CONTAINER PORT', 'Lorry jobs at Kappal Freight · the Container Maze · watch the cranes', 'var(--peach)'); };
    $('aeJobsBtn').onclick = () => { go(BOARD_PORT.x - 9, BOARD_PORT.z + 2, PI / 2); setTimeout(() => openBoard('port'), 60); };
    const row = document.createElement('div'); row.id = 'aeCargoRow'; row.hidden = true; row.innerHTML = '<span>CARGO</span><i><b id="aeCargoFill"></b></i><em id="aeCargoPct">100%</em>';
    $('missionBox').insertBefore(row, $('mHint'));
    $('aeClose').onclick = e => { e.stopPropagation(); closeBoard(); };
  }
  A.c1 = scene.children.length; for (const o of scene.children.slice(A.c0)) o.traverse(c => { c.userData.ae = 1; });
  A.api = { spawnLorry, spawnTrailer, hitch, unhitch, hitchable, startHaul, makeOffers, openBoard, closeBoard, startMaze, trailerStep, craneState, updateCranes, MZ, MAZE, T, BOARD_PORT, BOARD_PARK, MAZE_START, CARGO, YT, laneX, laneZ };
  }
}
