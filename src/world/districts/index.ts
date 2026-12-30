// @ts-nocheck — converted from src/legacy/350-J-new-districts.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, AREAS, BUILD_TESTS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_FNS, LAND_TESTS, MAP_DRAWERS, RAISED_TESTS, ST, SURF_FNS, TP, clamp, game, onHook } from '@core';

/** boots exactly where src/legacy/350-J-new-districts.js used to run (src/modules/index.ts) */
export const slot = '350-J-new-districts';

export function init(): void {
  const { GFX_HIGH, renderer, scene, camera, ROADS, extraBoxes, groundMat, refl, makeWaterMat, seaHeight, chFacades,
    chHouseFacades, glassFacades, cityGlow, boxUV, weatherWalls, neonEdge, neonEdge2, neonMats, templeMat,
    makePagoda, TREE, addSway, raisedAt, groundAt, fadeParts, lampHeadMat, lampPoolMat, makeLabel, paintGeo,
    mergeColored, SURF, collideBox, wallBounce, persist, focus, PED_PLACERS, blip, banner, mapC, inBuilding,
    mergeGeos, addXP } = L;
  // ---
  /*@@JS_J@@*/
  /* ================= group J: a bigger map — new districts joined to Chennai by road =================
     West of the city: Neelam IT Park (glass towers, campus lawns, a flyover, big car parks), Neelam Lake, and Kottai Fort
     Town (a stone fort with ramparts and gates, a temple and its tank, narrow lanes, a market). North along the coast:
     Alai Beach Town (painted houses, a promenade, fishing boats, a pier, a palm-grove village) and Kappal Harbour (cranes,
     stacked containers, warehouses, ships at the docks, an oil depot). A ring road at x = -560 picks up every city street
     on the west side; the coast road (z = -880) links the west to the north; three city streets run north to the coast.
     Everything static is welded per material per map square; repeats are instanced (and split into squares at load). */
  {
    let sd = 0x5eed7;
    const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
    const UPV = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
    const PI = Math.PI;

    /* ---------- collision boxes (spatial grid), round things, and where my land is ---------- */
    const GX0 = -1100, GZ0 = -1760, BC = 40, GW = Math.ceil((780 - GX0) / BC), GH = Math.ceil((700 - GZ0) / BC);
    const cellsB = new Array(GW * GH).fill(null);
    function addBox(x0, z0, x1, z1, h){
      const B = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h };
      for (let i = Math.floor((B.x0 - GX0) / BC); i <= Math.floor((B.x1 - GX0) / BC); i++) for (let j = Math.floor((B.z0 - GZ0) / BC); j <= Math.floor((B.z1 - GZ0) / BC); j++){
        if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const k = j * GW + i; (cellsB[k] || (cellsB[k] = [])).push(B); }
      return B;
    }
    // is there a box (or round thing) within pad metres of this point?
    function inBox(x, z, pad){
      const i = Math.floor((x - GX0) / BC), j = Math.floor((z - GZ0) / BC);
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){ if (a < 0 || b < 0 || a >= GW || b >= GH) continue; const L_ = cellsB[b * GW + a]; if (L_) for (const B of L_) if (x > B.x0 - pad && x < B.x1 + pad && z > B.z0 - pad && z < B.z1 + pad) return true; }
      for (const R of rounds) if (Math.hypot(x - R.x, z - R.z) < R.r + pad) return true;
      return false;
    }
    const rounds = [];   // { x, z, r, h }: oil tanks, bastions
    const inW = (x, z) => x > -1066 && x < -497 && z > -901 && z < 666;
    const inN = (x, z) => x > -501 && x < 746 && z > -1721 && z < -496;
    const inJ = (x, z) => inW(x, z) || inN(x, z);
    const inStunt = (x, z) => x > -263 && x < 263 && z > -761 && z < -494;

    /* ---------- the ground: two big painted canvases with the city's road look (alpha-cut where nothing is painted) ---------- */
    // surface kinds: 0 unpainted (grass), 1 road / paving, 2 sand, 3 dirt, 4 water (not land), 5 grass
    function makeG(x0, z0, x1, z1, k){
      const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = Math.round((z1 - z0) * k);
      const W = Math.ceil(x1 - x0), H = Math.ceil(z1 - z0), a = new Uint8Array(W * H);
      const S = { set(kind, ax0, az0, ax1, az1){ const i0 = clamp(Math.round(Math.min(ax0, ax1) - x0), 0, W), i1 = clamp(Math.round(Math.max(ax0, ax1) - x0), 0, W), j0 = clamp(Math.round(Math.min(az0, az1) - z0), 0, H), j1 = clamp(Math.round(Math.max(az0, az1) - z0), 0, H);
          for (let j = j0; j < j1; j++) a.fill(kind, j * W + i0, j * W + i1); },
        get(x, z){ const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= W || j >= H ? 0 : a[j * W + i]; } };
      return { c, g: c.getContext('2d'), x0, z0, x1, z1, k, S };
    }
    const GWst = makeG(-1060, -900, -500, 665, 1.6), GNth = makeG(-500, -1720, 600, -500, 1.6);
    const GS2 = [GWst, GNth];
    const surfAt = (x, z) => inW(x, z) ? GWst.S.get(x, z) : inN(x, z) ? GNth.S.get(x, z) : 0;
    // paint a rectangle on whichever canvas it falls on, and mark the surface
    function fr(col, x0, z0, x1, z1, kind){
      for (const G of GS2){
        if (x1 < G.x0 || x0 > G.x1 || z1 < G.z0 || z0 > G.z1) continue;
        if (col){ G.g.fillStyle = col; G.g.fillRect((x0 - G.x0) * G.k, (z0 - G.z0) * G.k, (x1 - x0) * G.k, (z1 - z0) * G.k); }
        if (kind !== undefined) G.S.set(kind, x0, z0, x1, z1);
      }
    }
    function fe(col, cx, cz, rx, rz, kind){
      for (const G of GS2){
        if (cx + rx < G.x0 || cx - rx > G.x1 || cz + rz < G.z0 || cz - rz > G.z1) continue;
        G.g.fillStyle = col; G.g.beginPath(); G.g.ellipse((cx - G.x0) * G.k, (cz - G.z0) * G.k, rx * G.k, rz * G.k, 0, 0, PI * 2); G.g.fill();
        if (kind !== undefined) for (let z = Math.ceil(cz - rz); z < cz + rz; z++){ const w = rx * Math.sqrt(Math.max(0, 1 - ((z + 0.5 - cz) / rz) ** 2)); G.S.set(kind, cx - w, z, cx + w, z + 1); }
      }
    }
    // grass with mowing stripes and a few blotches
    function lawn(x0, z0, x1, z1, base, stripe){
      fr(base || '#4f7a36', x0, z0, x1, z1, 5);
      for (let x = x0; x < x1; x += 8) fr(stripe || 'rgba(120,170,80,.12)', x, z0, Math.min(x1, x + 4), z1);
      for (let n = 0; n < (x1 - x0) * (z1 - z0) / 260; n++){ const x = rr(x0, x1 - 4), z = rr(z0, z1 - 4); fr(rnd() < 0.5 ? 'rgba(40,60,20,.16)' : 'rgba(150,170,90,.14)', x, z, x + rr(1, 4), z + rr(1, 4)); }
    }
    function dusty(col, x0, z0, x1, z1, kind){
      fr(col, x0, z0, x1, z1, kind);
      for (let n = 0; n < (x1 - x0) * (z1 - z0) / 90; n++){ const x = rr(x0, x1 - 3), z = rr(z0, z1 - 3); fr(rnd() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)', x, z, x + rr(0.6, 3), z + rr(0.6, 3)); }
    }

    /* ---------- roads: centre line along x or z, half width hw, pavement pw (city streets are hw 9, pw 3.5) ---------- */
    const RD = [];
    const road = (a, c, s0, s1, hw, pw, o) => { const r = Object.assign({ a, c, s0, s1, hw: hw || 9, pw: pw === undefined ? 3.5 : pw, median: 0 }, o || {}); RD.push(r); return r; };
    // west: the ring road, and every city street on the west side runs into it
    road('z', -560, -880, 640);
    for (const c of ROADS) road('x', c, c === -400 || c === -240 || c === 160 ? -1040 : -560, -500);
    road('x', -880, -1040, 480);                       // coast road: IT Park's north edge, then along the north to the beach
    road('x', -720, -1040, -560); road('x', -560, -1040, -560);
    road('z', -800, -880, -240, 15, 3.5, { median: 5 });  // flyover avenue: a road below, the flyover above
    road('z', -1040, -880, 640);
    road('x', 640, -1040, -560);
    road('x', 400, -1040, -560, 6, 3, { bazaar: true });   // Bazaar Street, through the fort's two gates
    road('x', 240, -1040, -560, 4.5, 2.5); road('x', 320, -740, -560, 4.5, 2.5); road('x', 480, -740, -560, 4.5, 2.5); road('x', 590, -1040, -560, 4.5, 2.5);
    road('z', -740, 240, 590, 4.5, 2.5); road('z', -650, 160, 640, 4.5, 2.5);
    // north: city streets run up to the coast; Beach Town lanes; the harbour roads
    road('z', -320, -1200, -500); road('z', 320, -1680, -500); road('z', 480, -1200, -500, 9, 3.5, { beach: true });
    road('z', 160, -1680, -880); road('z', 240, -1200, -880, 4.5, 2.5); road('z', 400, -1200, -880, 4.5, 2.5);
    road('x', -960, 160, 480, 4.5, 2.5); road('x', -1040, -320, 480); road('x', -1120, 160, 480, 4.5, 2.5);
    road('x', -1200, -320, 540, 9, 3.5, { d1: true }); road('x', -1440, 160, 540, 9, 3.5, { d1: true }); road('x', -1680, 160, 540, 9, 3.5, { d1: true });
    const roadE = r => r.hw + r.pw;
    // junctions: every place a road along z meets a road along x
    const JN = [];
    for (const A of RD) if (A.a === 'z') for (const B of RD) if (B.a === 'x'){
      if (A.c < B.s0 - 0.5 || A.c > B.s1 + 0.5 || B.c < A.s0 - 0.5 || B.c > A.s1 + 0.5) continue;
      JN.push({ A, B, x: A.c, z: B.c, w: B.s0 < A.c - 1, e: B.s1 > A.c + 1, n: A.s0 < B.c - 1, s: A.s1 > B.c + 1 });
    }
    const nearJn = (x, z, d) => JN.some(J => Math.abs(J.x - x) < d + J.A.hw && Math.abs(J.z - z) < d + J.B.hw);
    function paintRoads(){
      const rect = (r, l0, l1, a0, a1, col, kind) => r.a === 'z' ? fr(col, r.c + l0, a0, r.c + l1, a1, kind) : fr(col, a0, r.c + l0, a1, r.c + l1, kind);
      for (const r of RD){ const e = roadE(r); rect(r, -e, e, r.s0 - e, r.s1 + (r.d1 ? 0 : e), '#8f8b82', 1); }
      for (const r of RD){ const e = roadE(r); for (let v = r.s0 - e; v < r.s1 + e; v += 2.5){ rect(r, -e, -r.hw, v, v + 0.6, 'rgba(40,38,34,.28)'); rect(r, r.hw, e, v, v + 0.6, 'rgba(40,38,34,.28)'); } }
      // kerbs stop inside the crossing road at a junction (so they don't cut across its far pavement) and wrap round a dead end
      const endHw = (r, s) => { for (const J of JN){ if (J.A === r && Math.abs(J.z - s) < 1) return J.B.hw; if (J.B === r && Math.abs(J.x - s) < 1) return J.A.hw; } return null; };
      for (const r of RD){ const e = roadE(r), a0 = endHw(r, r.s0), a1 = endHw(r, r.s1), k0 = r.s0 - (a0 === null ? e : a0), k1 = r.s1 + (a1 === null ? e : a1); rect(r, -r.hw - 0.4, -r.hw, k0, k1, '#b8b4aa'); rect(r, r.hw, r.hw + 0.4, k0, k1, '#b8b4aa'); }
      for (const r of RD) rect(r, -r.hw, r.hw, r.s0, r.s1 + (r.d1 ? r.hw : 0), '#45464a');
      for (const r of RD){
        const L_ = r.s1 - r.s0;
        for (const s of r.median ? [-(r.median + r.hw) / 2, (r.median + r.hw) / 2] : r.hw >= 6 ? [-r.hw / 2, r.hw / 2] : [0]) rect(r, s - 1.4, s + 1.4, r.s0, r.s1, 'rgba(22,22,24,.22)');
        for (let n = 0; n < L_ / 14; n++){ const s = rr(r.s0, r.s1), o = rr(-r.hw + 1, r.hw - 3), w = rr(1.5, 5); rect(r, o, o + rr(1, 3), s, s + w, rnd() < 0.5 ? 'rgba(96,96,96,.3)' : 'rgba(22,22,24,.32)'); }
        if (r.median){ rect(r, -r.median, r.median, r.s0, r.s1, '#8f8b82'); for (const sg of [-1, 1]) rect(r, sg * r.median - 0.2 * sg - 0.2, sg * r.median - 0.2 * sg + 0.2, r.s0, r.s1, '#f2c14e'); }
        else if (r.hw >= 6){ for (let v = r.s0; v < r.s1; v += 9) rect(r, -0.25, 0.25, v, Math.min(r.s1, v + 4), '#f2c14e'); }
        else for (let v = r.s0; v < r.s1; v += 7) rect(r, -0.15, 0.15, v, Math.min(r.s1, v + 3), 'rgba(245,245,240,.6)');
        if (r.hw >= 6) for (const sg of [-1, 1]) rect(r, sg * (r.hw - 0.8) - 0.15, sg * (r.hw - 0.8) + 0.15, r.s0, r.s1, 'rgba(245,245,240,.6)');
      }
      for (const J of JN){
        const { A, B } = J;
        fr('#45464a', A.c - A.hw - (J.w ? 0.6 : 0), B.c - B.hw - (J.n ? 0.6 : 0), A.c + A.hw + (J.e ? 0.6 : 0), B.c + B.hw + (J.s ? 0.6 : 0), 1);
        const zc = 'rgba(235,235,228,.42)';
        for (let k = -A.hw + 2; k <= A.hw - 2; k += 2.4){ if (J.n) fr(zc, A.c + k, B.c - B.hw - 2.6, A.c + k + 1.2, B.c - B.hw - 0.4); if (J.s) fr(zc, A.c + k, B.c + B.hw + 0.4, A.c + k + 1.2, B.c + B.hw + 2.6); }
        for (let k = -B.hw + 2; k <= B.hw - 2; k += 2.4){ if (J.w) fr(zc, A.c - A.hw - 2.6, B.c + k, A.c - A.hw - 0.4, B.c + k + 1.2); if (J.e) fr(zc, A.c + A.hw + 0.4, B.c + k, A.c + A.hw + 2.6, B.c + k + 1.2); }
      }
    }

    /* ---------- static geometry: everything is collected here, then welded per material per map square ---------- */
    const PARTS = new Map();
    function addPart(geo, mat, o){
      o = o || {}; if (geo.index) geo = geo.toNonIndexed();
      geo.computeBoundingBox(); const bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, C = o.cell || 160;
      const key = mat.uuid + '|' + Math.floor(cx / C) + ',' + Math.floor(cz / C) + '|' + (o.fade || 0) + (o.noCast ? 'n' : 'c');
      let P = PARTS.get(key); if (!P) PARTS.set(key, P = { mat, fade: o.fade || 0, cast: !o.noCast, list: [] });
      P.list.push(geo);
    }
    function weldAll(list){
      let n = 0; for (const g of list) n += g.attributes.position.count;
      const hasUv = list.every(g => g.attributes.uv), hasCol = list.every(g => g.attributes.color);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = hasUv ? new Float32Array(n * 2) : null, col = hasCol ? new Float32Array(n * 3) : null;
      let o = 0;
      for (const g of list){ const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (!g.attributes.normal) g.computeVertexNormals(); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); if (col) col.set(g.attributes.color.array, o * 3); o += c; }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return out;
    }
    const JMESH = [];
    function flushParts(){
      for (const P of PARTS.values()){
        const g = weldAll(P.list); g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); c.y = 0; g.translate(-c.x, 0, -c.z); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, P.mat); m.position.copy(c); m.castShadow = GFX_HIGH && P.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); JMESH.push(m);
        if (P.fade) fadeParts.push({ o: m, maxD: P.fade + g.boundingSphere.radius });
      }
      PARTS.clear();
    }
    // coloured parts (one vertex-coloured material, like the temples): x, y, z is the bottom centre
    const colMat = templeMat;
    const cgeo = (geo, hex, x, y, z, ry, rx) => { if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); geo.translate(x, y, z); return paintGeo(geo, hex); };
    const cbox = (w, h, d, x, y, z, hex, ry, o) => addPart(cgeo(new THREE.BoxGeometry(w, h, d), hex, x, y + h / 2, z, ry), colMat, o);
    const cboxR = (x0, z0, x1, z1, y0, y1, hex, o) => cbox(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), (x0 + x1) / 2, y0, (z0 + z1) / 2, hex, 0, o);
    const ccyl = (r0, r1, h, seg, x, y, z, hex, o) => addPart(cgeo(new THREE.CylinderGeometry(r0, r1, h, seg), hex, x, y + h / 2, z), colMat, o);
    const DET = { fade: 520 }, DET2 = { fade: 320, noCast: true };   // small things fade out with distance
    // a gable roof: a triangular prism along x (or z) sitting on top of a box
    function gable(x0, z0, x1, z1, y, rise, hex, o){
      const w = x1 - x0, d = z1 - z0, alongX = w >= d, L_ = alongX ? w : d, S = alongX ? d : w;
      const sh = new THREE.Shape(); sh.moveTo(-S / 2 - 0.4, 0); sh.lineTo(S / 2 + 0.4, 0); sh.lineTo(0, rise); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: L_ + 0.6, bevelEnabled: false }); g.translate(0, 0, -(L_ + 0.6) / 2);
      if (alongX) g.rotateY(PI / 2);
      g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); addPart(paintGeo(g, hex), colMat, o);
    }

    /* ---------- wall materials: the city's own painted Chennai walls, packed into one atlas so a whole town is one draw call ---------- */
    const houseMat = (() => {
      const tiles = chFacades.concat(chHouseFacades), A = document.createElement('canvas'), E = document.createElement('canvas'); A.width = A.height = E.width = E.height = 1024;
      const ga = A.getContext('2d'), ge = E.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 1024, 1024);
      tiles.forEach((m, i) => { ga.drawImage(m.map.image, (i % 4) * 256, Math.floor(i / 4) * 256); ge.drawImage(m.emissiveMap.image, (i % 4) * 256, Math.floor(i / 4) * 256); });
      // tiles 12-15: old laterite stone with arched windows (fort), whitewash with blue trim (church, beach), corrugated shed, shutters (market)
      const stone = (x0, y0, base, trim, arch) => {
        ga.fillStyle = base; ga.fillRect(x0, y0, 256, 256);
        for (let n = 0; n < 500; n++){ ga.fillStyle = `rgba(${Math.random() < .5 ? '60,40,20' : '255,240,220'},${Math.random() * 0.08})`; ga.fillRect(x0 + Math.random() * 250, y0 + Math.random() * 250, 3 + Math.random() * 12, 2 + Math.random() * 5); }
        for (let y = 0; y < 8; y++){ ga.fillStyle = 'rgba(0,0,0,.12)'; ga.fillRect(x0, y0 + y * 32 + 30, 256, 2);
          for (let x = 0; x < 4; x++){ const px = x0 + x * 64 + 20, py = y0 + y * 32 + 9; ga.fillStyle = trim; ga.fillRect(px - 3, py - 3, 30, 22);
            ga.fillStyle = '#2a2026'; ga.beginPath(); if (arch){ ga.moveTo(px, py + 18); ga.lineTo(px, py + 7); ga.arc(px + 12, py + 7, 12, PI, 0); ga.lineTo(px + 24, py + 18); } else ga.rect(px, py, 24, 18); ga.fill();
            if (Math.random() < 0.4){ ge.fillStyle = Math.random() < 0.6 ? '#ffe2a8' : '#eaf6ff'; ge.fillRect(px + 2, py + 4, 20, 13); } } }
      };
      stone(0, 768, '#b8986e', '#d8c8a8', true); stone(256, 768, '#f4f1ea', '#3a7ab8', true);
      ga.fillStyle = '#9aa6b0'; ga.fillRect(512, 768, 256, 256); for (let x = 0; x < 256; x += 6){ ga.fillStyle = 'rgba(0,0,0,.18)'; ga.fillRect(512 + x, 768, 2, 256); ga.fillStyle = 'rgba(255,255,255,.12)'; ga.fillRect(512 + x + 3, 768, 1, 256); }
      for (let y = 0; y < 256; y += 64){ ga.fillStyle = '#5a6670'; ga.fillRect(512, 768 + y + 60, 256, 4); }
      stone(768, 768, '#e8c890', '#8a3a2a', false);
      const ta = new THREE.CanvasTexture(A), te = new THREE.CanvasTexture(E); ta.anisotropy = te.anisotropy = 8;
      const m = weatherWalls(new THREE.MeshLambertMaterial({ map: ta, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.75 })); cityGlow.push(m); return m;
    })();
    const T_FORT = 12, T_WHITE = 13, T_SHED = 14, T_OLD = 15, BRIGHT = [8, 9, 10, 11, 2, 3, 1, 0, 6, 7];
    // a box with a 32 m-per-tile wall texture from the atlas (walls up to 30 m)
    function hbox(x0, z0, x1, z1, h, tile, y0, o){
      const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, u0 = (tile % 4) / 4, v0 = 1 - (Math.floor(tile / 4) + 1) / 4;
      for (let f = 0; f < 6; f++){
        const su = f < 2 ? d / 32 : f < 4 ? 0 : w / 32, sv = f < 2 || f >= 4 ? h / 32 : 0;
        for (let q = 0; q < 4; q++){ const i = f * 4 + q; uv.setXY(i, u0 + (0.006 + Math.min(0.985, uv.getX(i) * su)) * 0.25 * 0.99, v0 + (0.006 + Math.min(0.985, uv.getY(i) * sv)) * 0.25 * 0.99); }
      }
      g.translate((x0 + x1) / 2, (y0 || 0) + h / 2, (z0 + z1) / 2); addPart(g, houseMat, o);
    }
    // tall glass towers use the city's glass facades directly (they repeat every 32 m)
    function gbox(x0, z0, x1, z1, h, mat, y0){ const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d); boxUV(g, w, h, d); g.translate((x0 + x1) / 2, (y0 || 0) + h / 2, (z0 + z1) / 2); addPart(g, mat, { cell: 320 }); }

    /* ---------- instanced repeats: collected as lists, built once at the end ---------- */
    const flyMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });   // hand-built ribbons (flyover, pier ramp)
    const WATERS = [], SWANS = [], MARKET = [], FLOATERS = [];
    function pond(cx, cz, rx, rz){ fe('#9a958a', cx, cz, rx + 3, rz + 3, 1); fe('#2e4a48', cx, cz, rx, rz, 4); WATERS.push(['ellipse', cx, cz, rx + 0.5, rz + 0.5]); }
    const PALMS = [], LAMPS = [], CARS_P = [], CONT = [], BOATS = [], AWN = [], STALLS = [], SIGNS = [], BENCH = [];
    const palm = (x, z, k) => PALMS.push([x, z, k || rr(0.8, 1.35)]);
    const lamp = (x, z, rot, y) => LAMPS.push([x, y || 0, z, rot]);
    const CAR_COLS = [0xe8e4dc, 0x2a2a30, 0x9aa0a8, 0xb0262c, 0x2a4a8a, 0xe8e4dc, 0x6a6a72, 0xd8c8a0, 0x1a5a4a, 0xe8e4dc, 0xc8a020, 0x8a2a5a];
    function parkCar(x, z, h, solid){ CARS_P.push([x, z, h, pick(CAR_COLS)]); if (solid !== false){ const a = Math.abs(Math.sin(h)) > 0.7; addBox(x - (a ? 2.3 : 1.05), z - (a ? 1.05 : 2.3), x + (a ? 2.3 : 1.05), z + (a ? 1.05 : 2.3), 1.5); } }
    // trees and lamps along a road, keeping clear of junctions
    function dressRoad(r, palmsStep, lampStep, sides){
      const e = roadE(r);
      for (const sg of sides || [-1, 1]){
        if (palmsStep) for (let s = r.s0 + 8; s <= r.s1 - 8; s += palmsStep){ if (nearJn(r.a === 'z' ? r.c : s, r.a === 'z' ? s : r.c, 6)) continue; const lat = r.c + sg * (e - 1.4); if (r.a === 'z') palm(lat, s + rr(-1, 1)); else palm(s + rr(-1, 1), lat); }
        if (lampStep) for (let s = r.s0 + lampStep / 2 + (sg > 0 ? lampStep / 2 : 0); s <= r.s1 - 10; s += lampStep){ if (nearJn(r.a === 'z' ? r.c : s, r.a === 'z' ? s : r.c, 4)) continue; const lat = r.c + sg * (r.hw + 1.6);
          if (r.a === 'z') lamp(lat, s, sg > 0 ? PI : 0); else lamp(s, lat, sg > 0 ? PI / 2 : -PI / 2); }
      }
    }

    /* ---------- signs: one painted atlas (shop boards in Tamil and English, company logos, gate boards) and one mesh ---------- */
    const SA = document.createElement('canvas'); SA.width = 2048; SA.height = 2048; const sag = SA.getContext('2d');
    const SIGN_CELLS = new Map(); let signN = 0;
    function signCell(key, draw){
      if (SIGN_CELLS.has(key)) return SIGN_CELLS.get(key);
      const i = signN++, cx = (i % 8) * 256, cy = Math.floor(i / 8) * 128; sag.save(); sag.translate(cx, cy); sag.beginPath(); sag.rect(0, 0, 256, 128); sag.clip(); draw(sag); sag.restore();
      const cell = { u0: (i % 8) / 8, v0: 1 - (Math.floor(i / 8) + 1) / 16 }; SIGN_CELLS.set(key, cell); return cell;
    }
    const TAMIL_FONT = '"Tamil Sangam MN", "Noto Sans Tamil", "Latha", sans-serif';
    const shopCell = (en, ta, bg) => signCell('shop:' + en, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#fff6e0'; g.lineWidth = 5; g.strokeRect(5, 5, 246, 118);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '600 30px ' + TAMIL_FONT; g.fillText(ta, 128, 40, 236); g.font = '700 40px Teko, "Arial Narrow", sans-serif'; g.fillText(en, 128, 92, 236); });
    const logoCell = (name, col) => signCell('logo:' + name, g => { g.fillStyle = '#0c1220'; g.fillRect(0, 0, 256, 128); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col; g.font = '700 70px Teko, "Arial Narrow", sans-serif'; g.fillText(name, 128, 68, 240); });
    const boardCell = (en, ta, bg, fg) => signCell('board:' + en, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 244, 116);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.font = '600 30px ' + TAMIL_FONT; g.fillText(ta, 128, 38, 236); g.font = '700 46px Teko, "Arial Narrow", sans-serif'; g.fillText(en, 128, 90, 236); });
    // the shop front under a board: shutters, a window of goods, an open stall
    const frontCell = k => signCell('front:' + k, g => {
      g.fillStyle = '#3a3634'; g.fillRect(0, 0, 256, 128);
      for (let bay = 0; bay < 2; bay++){ const x0 = bay * 128 + 5, w = 118, kind = (k + bay) % 3;
        if (kind === 0){ const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#9a9ea4'); gr.addColorStop(1, '#6a6e74'); g.fillStyle = gr; g.fillRect(x0, 8, w, 120); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 10; y < 128; y += 5) g.fillRect(x0, y, w, 1.5); }
        else if (kind === 1){ g.fillStyle = '#20262c'; g.fillRect(x0, 8, w, 120); for (let s = 0; s < 3; s++){ g.fillStyle = '#c8b898'; g.fillRect(x0 + 4, 40 + s * 28, w - 8, 3); for (let ix = x0 + 6; ix < x0 + w - 10; ix += 9){ g.fillStyle = ['#e04a3a', '#f0b030', '#3a9ad8', '#5ac85a', '#d85aa8', '#f4f0e0'][(ix + s * 3) % 6]; g.fillRect(ix, 40 + s * 28 - 12, 6, 12); } } }
        else { g.fillStyle = '#1a1614'; g.fillRect(x0, 8, w, 120); g.fillStyle = '#7a5a3a'; g.fillRect(x0, 94, w, 34); for (let ix = x0 + 8; ix < x0 + w - 8; ix += 12){ g.fillStyle = ['#ff6a3a', '#ffd84a', '#7ad84a', '#ff9ec0'][ix % 4]; g.beginPath(); g.arc(ix + 5, 88, 6, 0, PI * 2); g.fill(); } }
      }
      g.fillStyle = '#5a5450'; g.fillRect(0, 0, 6, 128); g.fillRect(125, 0, 6, 128); g.fillRect(250, 0, 6, 128); });
    const SIGN_Q = [];   // [cell, x, y, z, ry, w, h, glow]
    const sign = (cell, x, y, z, ry, w, h, glow) => SIGN_Q.push([cell, x, y, z, ry, w, h, glow]);
    const BAZAAR_SHOPS = [['KOTTAI SWEETS', 'இனிப்பகம்', '#d8282a'], ['MANJAL BRASS WORKS', 'பித்தளை', '#c08a10'], ['THAMARAI SILKS', 'பட்டு', '#b0206a'], ['PONNI MESS', 'உணவகம்', '#1f6fd0'],
      ['MALLIGAI FLOWERS', 'பூக்கடை', '#2a9a4a'], ['VAANAVIL BANGLES', 'வளையல்', '#8a2ab0'], ['KANNAN TEA STALL', 'டீ கடை', '#7a4a20'], ['SEMBU POTS', 'பானை', '#c0502a']];
    const BEACH_SHOPS = [['ALAI SUNDAL', 'சுண்டல்', '#e05a10'], ['MEEN FRY CORNER', 'மீன்', '#1f6fd0'], ['NEITHAL ICE CREAM', 'ஐஸ்கிரீம்', '#d02a7a'], ['KADAL NETS', 'வலை', '#0a8a8a'],
      ['PAVALAM STORES', 'ஸ்டோர்ஸ்', '#d8282a'], ['THONI BOAT REPAIRS', 'படகு', '#2a5a9a']];
    // a house whose front faces a street; side: 'n' | 's' | 'e' | 'w' (which edge of its block is the street)
    function house(side, a0, a1, edge, D, h, tile, shopList){
      let x0, x1, z0, z1, fx, fz, ry;
      if (side === 'n' || side === 's'){ x0 = a0; x1 = a1; z0 = side === 'n' ? edge : edge - D; z1 = z0 + D; fx = (a0 + a1) / 2; fz = side === 'n' ? edge - 0.12 : edge + 0.12; ry = side === 'n' ? PI : 0; }
      else { z0 = a0; z1 = a1; x0 = side === 'w' ? edge : edge - D; x1 = x0 + D; fz = (a0 + a1) / 2; fx = side === 'w' ? edge - 0.12 : edge + 0.12; ry = side === 'w' ? -PI / 2 : PI / 2; }
      hbox(x0, z0, x1, z1, h, tile); addBox(x0, z0, x1, z1, h);
      const roll = rnd();
      if (roll < 0.35) gable(x0, z0, x1, z1, h, Math.min(3.2, Math.min(x1 - x0, z1 - z0) * 0.32), pick([0xb5532e, 0xa84a2a, 0xc0603a]), DET);
      else { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pc = 0xe8dfcc;
        cbox(w, 0.8, 0.25, cx, h, z0 + 0.12, pc, 0, DET2); cbox(w, 0.8, 0.25, cx, h, z1 - 0.12, pc, 0, DET2); cbox(0.25, 0.8, d, x0 + 0.12, h, cz, pc, 0, DET2); cbox(0.25, 0.8, d, x1 - 0.12, h, cz, pc, 0, DET2);
        if (roll < 0.6) ccyl(0.65, 0.65, 1.6, 10, x0 + 2 + rnd() * (w - 4), h, z0 + 2 + rnd() * (d - 4), 0x18181c, DET2); }
      if (shopList){ const len = Math.min(a1 - a0 - 1, 9), sh = shopList[Math.floor(rnd() * shopList.length)];
        sign(shopCell(sh[0], sh[1], sh[2]), fx, 3.45 + len / 9.2, fz, ry, len, len / 4.6); sign(frontCell(Math.floor(rnd() * 3)), fx + Math.sin(ry) * 0.02, 1.45, fz + Math.cos(ry) * 0.02, ry, len, 2.9);
        AWN.push([fx, fz, ry, len]); }
    }
    // fill the street sides of a block with a row of houses
    function frontage(x0, z0, x1, z1, sides, o){
      o = o || {}; const D = o.depth || 11;
      for (const side of sides){
        const ns = side === 'n' || side === 's';
        let a0 = ns ? x0 : z0, a1 = ns ? x1 : z1;
        if (!ns){ if (sides.includes('n')) a0 += D; if (sides.includes('s')) a1 -= D; }
        const edge = side === 'n' ? z0 : side === 's' ? z1 : side === 'w' ? x0 : x1;
        let a = a0;
        while (a1 - a > 4){
          let w = rr(o.wMin || 7, o.wMax || 11); if (a1 - a - w < 5) w = a1 - a;
          if (!(o.skip && o.skip(side, a, a + w))){
            const h = o.hFn ? o.hFn() : 3.6 * (1 + Math.floor(rnd() * (o.storeys || 3))) + 0.6;
            house(side, a + 0.15, a + w - 0.15, edge, D * rr(0.85, 1), h, o.tiles ? pick(o.tiles) : pick(BRIGHT), o.shops && (!o.shopIf || o.shopIf(side)) ? o.shops : null);
          }
          a += w;
        }
      }
    }

    /* ================= WEST: base ground ================= */
    dusty('#8c877c', -1052.5, -892.5, -500, 652.5, 1);       // plain paving everywhere first (like the city's ground)
    lawn(-547.5, -892.5, -500, 652.5, '#5f7f3c');             // green verge between the city and the ring road

    /* ================= Neelam IT Park ================= */
    const IT_NAMES = [['ZYNTRA', '#5ef2ff'], ['ORBIX SOFT', '#ff7ad8'], ['NEELA TECH', '#7ab8ff'], ['TARANG DATA', '#9dff6a'], ['AKASH LABS', '#ffd166'], ['MEGHA CLOUD', '#c8a8ff'], ['VELLUM AI', '#ff9a5a'], ['KOVAM SYSTEMS', '#5ef2ff'], ['PIXELORA', '#ff4fa3'], ['SANGAM NET', '#9dff6a']];
    let itN = 0;
    function tower(cx, cz, w, d, h, logo){
      const mi = Math.floor(rnd() * glassFacades.length);
      gbox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h, glassFacades[mi]); addBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h);
      cbox(w + 0.6, 1.2, d + 0.6, cx, h, cz, 0xdfe6ea);
      if (rnd() < 0.6) cbox(w * 0.42, 4, d * 0.42, cx, h + 1.2, cz, 0x9aa4ac, 0, DET);
      if (rnd() < 0.4){ ccyl(4.5, 4.5, 0.3, 24, cx, h + 1.2, cz, 0x3a3e44, DET); }
      addPart(new THREE.BoxGeometry(w + 0.35, 0.45, d + 0.35).translate(cx, h - 0.6, cz), rnd() < 0.5 ? neonEdge : neonEdge2, { noCast: true, cell: 320 });
      // lobby: a glass box and a white canopy on the side facing south
      cbox(w * 0.5, 5, 4, cx, 0, cz + d / 2 + 2, 0x6a8aa8); cbox(w * 0.66, 0.4, 7, cx, 5, cz + d / 2 + 3.5, 0xf2f4f6); addBox(cx - w * 0.25, cz + d / 2, cx + w * 0.25, cz + d / 2 + 4, 5);
      if (logo !== false){ const [nm, col] = IT_NAMES[itN++ % IT_NAMES.length], c = logoCell(nm, col), lw = Math.min(w * 0.8, 20);
        sign(c, cx, h - 4.5, cz + d / 2 + 0.2, 0, lw, lw / 2, true); sign(c, cx + w / 2 + 0.2, h - 4.5, cz, PI / 2, lw, lw / 2, true); sign(c, cx, h - 4.5, cz - d / 2 - 0.2, PI, lw, lw / 2, true); }
    }
    function carPark(x0, z0, x1, z1, occ){
      fr('#45464a', x0, z0, x1, z1, 1);
      fr('#b8b4aa', x0, z0, x1, z0 + 0.4); fr('#b8b4aa', x0, z1 - 0.4, x1, z1); fr('#b8b4aa', x0, z0, x0 + 0.4, z1); fr('#b8b4aa', x1 - 0.4, z0, x1, z1);
      for (let z = z0 + 2; z + 18 <= z1 - 2; z += 19.5){
        for (const [zr, fwd] of [[z, 0], [z + 12.6, PI]]){
          for (let x = x0 + 3; x + 2.7 <= x1 - 3; x += 2.7){
            fr('rgba(240,240,235,.8)', x, zr, x + 0.15, zr + 5.4);
            if (rnd() < occ) parkCar(x + 1.35, zr + 2.7, fwd + rr(-0.04, 0.04));
          }
        }
        for (let x = x0 + 6; x < x1 - 6; x += 9) fr('rgba(240,240,235,.6)', x, z + 8.7, x + 3, z + 9.1);   // aisle arrows' dashes
      }
    }
    const ITX = [[-1027.5, -818.5], [-781.5, -572.5]], ITZ = [[-867.5, -732.5], [-707.5, -572.5], [-547.5, -412.5], [-387.5, -252.5]];
    lawn(-1027.5, -867.5, -572.5, -252.5);
    const block = (c, r) => ({ x0: ITX[c][0], x1: ITX[c][1], z0: ITZ[r][0], z1: ITZ[r][1], cx: (ITX[c][0] + ITX[c][1]) / 2, cz: (ITZ[r][0] + ITZ[r][1]) / 2 });
    const plaza = (x0, z0, x1, z1) => { fr('#9a958a', x0, z0, x1, z1, 1); for (let x = x0; x < x1; x += 6) fr('rgba(255,255,255,.08)', x, z0, x + 0.3, z1); };
    {
      // row 1: three towers / the big car park
      let B = block(0, 0); plaza(B.x0 + 10, B.cz - 26, B.x1 - 10, B.cz + 34);
      tower(B.x0 + 40, B.cz, 30, 30, 58); tower(B.cx, B.cz, 32, 32, 88); tower(B.x1 - 40, B.cz, 30, 30, 66);
      B = block(1, 0); carPark(B.x0 + 6, B.z0 + 6, B.x1 - 6, B.z1 - 6, 0.72);
      // row 2: a low campus round a pond / twin towers with a sky bridge
      B = block(0, 1); for (const z of [B.z0 + 14, B.z1 - 38]){ gbox(B.x0 + 30, z, B.x1 - 30, z + 24, 18, glassFacades[1]); addBox(B.x0 + 30, z, B.x1 - 30, z + 24, 18); cbox(B.x1 - B.x0 - 59, 0.8, 24.6, B.cx, 18, z + 12, 0xdfe6ea); }
      pond(B.cx, B.cz, 34, 16);
      B = block(1, 1); plaza(B.x0 + 20, B.z0 + 10, B.x1 - 20, B.z1 - 10);
      tower(B.cx - 45, B.cz, 34, 34, 112); tower(B.cx + 45, B.cz, 34, 34, 104); cbox(56, 6, 10, B.cx, 62, B.cz, 0xcfd8e0); cbox(56, 0.5, 10.6, B.cx, 61.8, B.cz, 0x5ef2ff, 0, { noCast: true });
      // row 3: car park with a parking tower / two towers
      B = block(0, 2); carPark(B.x0 + 6, B.z0 + 6, B.x0 + 140, B.z1 - 6, 0.62);
      { const x0 = B.x0 + 150, x1 = B.x1 - 8, z0 = B.z0 + 14, z1 = B.z1 - 14; for (let f = 0; f < 5; f++){ cboxR(x0, z0, x1, z1, f * 3.2, f * 3.2 + 0.5, 0xb8b4aa); cboxR(x0, z0, x1, z1, f * 3.2 + 0.5, f * 3.2 + 1.5, f % 2 ? 0x8a8a90 : 0x9a9aa0, DET); }
        for (let x = x0; x <= x1; x += (x1 - x0) / 4) for (const z of [z0, z1]) cboxR(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 0, 16, 0xa8a49c); cboxR(x0, z0, x1, z1, 16, 16.5, 0xb8b4aa); addBox(x0, z0, x1, z1, 16.5);
        sign(boardCell('PARKING', 'வாகன நிறுத்தம்', '#1f4fd0', '#ffffff'), (x0 + x1) / 2, 12, z1 + 0.3, 0, 14, 7); }
      B = block(1, 2); plaza(B.x0 + 14, B.cz - 22, B.x1 - 14, B.cz + 30); tower(B.x0 + 55, B.cz, 36, 30, 76); tower(B.x1 - 55, B.cz, 30, 36, 94);
      // row 4: food court and lawns / one tower and a car park
      B = block(0, 3); plaza(B.cx - 40, B.cz - 22, B.cx + 40, B.cz + 22);
      for (let k = 0; k < 4; k++){ const x = B.cx - 30 + k * 20; cboxR(x - 8, B.cz - 8, x + 8, B.cz + 8, 0, 4.5, pick([0xf2d16b, 0x9ad6b8, 0xf4a6a0, 0x8fc4e8])); cboxR(x - 9, B.cz - 9, x + 9, B.cz + 9, 4.5, 5, 0xf4f4f0); addBox(x - 8, B.cz - 8, x + 8, B.cz + 8, 5); }
      sign(boardCell('FOOD COURT', 'உணவகம்', '#e05a10', '#ffffff'), B.cx, 6.5, B.cz + 9.3, 0, 12, 6);
      gbox(B.x0 + 14, B.z0 + 12, B.x0 + 64, B.z1 - 12, 14, glassFacades[3]); addBox(B.x0 + 14, B.z0 + 12, B.x0 + 64, B.z1 - 12, 14);
      B = block(1, 3); tower(B.x0 + 40, B.cz, 32, 32, 72); carPark(B.x0 + 80, B.z0 + 8, B.x1 - 6, B.z1 - 8, 0.68);
      // palms round the lawns
      for (let n = 0; n < 160; n++){ const x = rr(-1024, -575), z = rr(-864, -256); if (inBox(x, z, 2.5) || surfAt(x, z) !== 5) continue; palm(x, z); }
      // the IT Park gateway over the road in from the ring road
      const gx = -592, gz = -400;
      for (const s of [-1, 1]){ cboxR(gx - 1.2, gz + s * 11 - 1.2, gx + 1.2, gz + s * 11 + 1.2, 0, 9.5, 0x3a4a6a); addBox(gx - 1.2, gz + s * 11 - 1.2, gx + 1.2, gz + s * 11 + 1.2, 9.5); }
      cboxR(gx - 1, gz - 12.2, gx + 1, gz + 12.2, 7.4, 9.8, 0x2a3a5a);
      const gc = boardCell('NEELAM IT PARK', 'நீலம் ஐடி பார்க்', '#0c1a3a', '#5ef2ff'); sign(gc, gx + 1.05, 8.6, gz, PI / 2, 17, 2.3, true); sign(gc, gx - 1.05, 8.6, gz, -PI / 2, 17, 2.3, true);
    }
    for (const r of RD) if (r.a === 'x' ? r.c >= -880 && r.c <= -240 && r.s0 <= -1000 : (r.c === -1040 || r.c === -560)) dressRoad(r, 22, 40);

    /* ---------- the flyover: up from the coast road, over three junctions, down to z = -240 ---------- */
    const FLY = { x: -800, hw: 5, za: -868, zb: -252, L: 90, H: 7.5 };
    const flyH = z => { const t = clamp(Math.min(z - FLY.za, FLY.zb - z) / FLY.L, 0, 1); return FLY.H * t * t * (3 - 2 * t); };
    const flyRamp = z => z < FLY.za + FLY.L || z > FLY.zb - FLY.L;
    {
      const pos = [], col = [], C = new THREE.Color(), push = (hex, ...v) => { C.setHex(hex); for (let i = 0; i < v.length; i += 3){ pos.push(v[i], v[i + 1], v[i + 2]); col.push(C.r, C.g, C.b); } };
      const quad = (hex, a, b, c, d) => push(hex, ...a, ...b, ...c, ...a, ...c, ...d);
      const X = FLY.x, W = FLY.hw, P = W + 0.35, concrete = 0xb4b0a6, side = 0xa29e94, asphalt = 0x45464a;
      for (let z = FLY.za; z < FLY.zb - 0.01; z += 2){
        const z2 = Math.min(FLY.zb, z + 2), h1 = flyH(z), h2 = flyH(z2), bot1 = flyRamp(z) ? 0 : FLY.H - 1.3, bot2 = flyRamp(z2) ? 0 : FLY.H - 1.3;
        quad(asphalt, [X - W, h1, z], [X - W, h2, z2], [X + W, h2, z2], [X + W, h1, z]);                     // road
        for (const s of [-1, 1]){
          const xo = X + s * P, xi = X + s * W;
          quad(side, [xo, Math.min(bot1, h1), z], [xo, Math.min(bot2, h2), z2], [xo, h2 + 0.95, z2], [xo, h1 + 0.95, z]);   // outer face, down to the ground on the ramps
          quad(concrete, [xi, h1, z], [xi, h2, z2], [xi, h2 + 0.95, z2], [xi, h1 + 0.95, z]);                              // parapet inner face
          quad(0xd8d4ca, [xi, h1 + 0.95, z], [xi, h2 + 0.95, z2], [xo, h2 + 0.95, z2], [xo, h1 + 0.95, z]);                // parapet top
          quad(0xf2c14e, [X + s * 0.1, h1 + 0.02, z], [X + s * 0.1, h2 + 0.02, z2], [X + s * 0.3, h2 + 0.02, z2], [X + s * 0.3, h1 + 0.02, z]);
          quad(0xeeeee8, [X + s * (W - 0.6), h1 + 0.02, z], [X + s * (W - 0.6), h2 + 0.02, z2], [X + s * (W - 0.4), h2 + 0.02, z2], [X + s * (W - 0.4), h1 + 0.02, z]);
        }
        if (!flyRamp(z)) quad(0x8a867e, [X - P, bot1, z], [X + P, bot1, z], [X + P, bot2, z2], [X - P, bot2, z2]);   // underside of the deck
      }
      for (const z of [FLY.za + FLY.L, FLY.zb - FLY.L]) quad(side, [X - P, 0, z], [X + P, 0, z], [X + P, FLY.H - 1.3, z], [X - P, FLY.H - 1.3, z]);   // where the solid ramp meets the open deck
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      // fix winding-dependent normals: flat-shade every triangle facing outwards
      addPart(g, flyMat, { cell: 320 });
      // piers in the median, clear of the junctions underneath
      for (let z = FLY.za + FLY.L + 14; z < FLY.zb - FLY.L - 10; z += 34){
        if ([-720, -560, -400].some(j => Math.abs(z - j) < 17)) continue;
        cboxR(X - 1.1, z - 1.6, X + 1.1, z + 1.6, 0, FLY.H - 2.2, 0xa8a49c); cboxR(X - 5.2, z - 1.7, X + 5.2, z + 1.7, FLY.H - 2.3, FLY.H - 1.3, 0x9a968e); addBox(X - 1.1, z - 1.6, X + 1.1, z + 1.6, FLY.H - 2.2);
      }
      for (let z = FLY.za + 30; z < FLY.zb - 20; z += 42){ const s = (Math.round(z / 42) % 2) ? 1 : -1; lamp(X + s * (W + 0.2), z, s > 0 ? PI : 0, flyH(z) + 0.95); }
      sign(boardCell('FLYOVER', 'மேம்பாலம்', '#1f7a3a', '#ffffff'), X, 5.2, FLY.za - 3, PI, 8, 4);
    }

    /* ================= Neelam Lake: a park between the IT Park and the Fort Town ================= */
    const LAKE = { x: -800, z: -40, rx: 170, rz: 110 };
    lawn(-1027.5, -227.5, -572.5, 147.5, '#5a8040');
    fe('#9a958a', LAKE.x, LAKE.z, LAKE.rx + 13, LAKE.rz + 13, 1); fe('#5a8040', LAKE.x, LAKE.z, LAKE.rx + 9, LAKE.rz + 9, 5);
    fe('#b8a888', LAKE.x, LAKE.z, LAKE.rx + 3, LAKE.rz + 3, 3); fe('#2e4a48', LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 4);
    WATERS.push(['ellipse', LAKE.x, LAKE.z, LAKE.rx + 0.6, LAKE.rz + 0.6]);
    for (let k = 0; k < 64; k++){ const a = k / 64 * PI * 2; palm(LAKE.x + Math.cos(a) * (LAKE.rx + 18 + rr(0, 6)), LAKE.z + Math.sin(a) * (LAKE.rz + 18 + rr(0, 6))); if (k % 4 === 0) lamp(LAKE.x + Math.cos(a) * (LAKE.rx + 11), LAKE.z + Math.sin(a) * (LAKE.rz + 11), -a + PI); if (k % 5 === 2) BENCH.push([LAKE.x + Math.cos(a) * (LAKE.rx + 6.5), LAKE.z + Math.sin(a) * (LAKE.rz + 6.5), -a + PI / 2]); }
    for (let n = 0; n < 90; n++){ const x = rr(-1020, -580), z = rr(-222, 142); if (((x - LAKE.x) / (LAKE.rx + 30)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 30)) ** 2 < 1) continue; palm(x, z); }
    sign(boardCell('NEELAM LAKE', 'நீலம் ஏரி', '#1f6a7a', '#ffffff'), -800, 2.2, LAKE.z + LAKE.rz + 16, 0, 6, 3);
    cboxR(-803.2, LAKE.z + LAKE.rz + 15.7, -802.8, LAKE.z + LAKE.rz + 16.1, 0, 2, 0x4a3a2a, DET2); cboxR(-797.2, LAKE.z + LAKE.rz + 15.7, -796.8, LAKE.z + LAKE.rz + 16.1, 0, 2, 0x4a3a2a, DET2);
    for (let k = 0; k < 5; k++) SWANS.push([LAKE.x + rr(-110, 110), LAKE.z + rr(-60, 60), rr(0, 6)]);

    /* ================= Kottai Fort Town ================= */
    const FT = { x0: -980, x1: -760, z0: 260, z1: 560, t: 5, h: 7, g0: 392, g1: 408 };
    const STONE = 0xb49470, STONE2 = 0x9a7c5a, STONE3 = 0xc8ab84, TEMPLE_RED = 0xb8382c, LIME = 0xf4efe6;
    dusty('#8c877c', -1027.5, 172.5, -572.5, 627.5, 1);
    // the glacis round the fort: bare earth with tufts, behind low stone walls
    dusty('#a89878', FT.x0 - 10, FT.z0 - 13, FT.x1 + 13, FT.z1 + 23, 3);
    dusty('#b8a888', FT.x0 + FT.t, FT.z0 + FT.t, FT.x1 - FT.t, FT.z1 - FT.t, 3);
    lawn(FT.x0 + 10, FT.z0 + 10, FT.x0 + 62, FT.g0 - 12); lawn(FT.x0 + 10, FT.g1 + 12, FT.x0 + 62, FT.z1 - 10);
    {
      // walls with stone courses, a walkway, and merlons along the outside edge
      const seg = (x0, z0, x1, z1, outer) => {
        cboxR(x0, z0, x1, z1, 0, FT.h, STONE); addBox(x0, z0, x1, z1, FT.h + 1.3);
        for (const y of [1.6, 3.2, 4.8]) cboxR(x0 - 0.06, z0 - 0.06, x1 + 0.06, z1 + 0.06, y, y + 0.14, STONE2, DET);
        cboxR(x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.15, FT.h - 0.4, FT.h, STONE3);
        const alongX = (x1 - x0) > (z1 - z0), L_ = alongX ? x1 - x0 : z1 - z0;
        for (let a = 1.2; a < L_ - 0.8; a += 2.6){
          const [mx, mz] = alongX ? [x0 + a, outer < 0 ? z0 + 0.5 : z1 - 0.5] : [outer < 0 ? x0 + 0.5 : x1 - 0.5, z0 + a];
          cbox(alongX ? 1.5 : 1, 1.3, alongX ? 1 : 1.5, mx, FT.h, mz, STONE3, 0, DET);
          const [ix, iz] = alongX ? [mx, outer < 0 ? z1 - 0.3 : z0 + 0.3] : [outer < 0 ? x1 - 0.3 : x0 + 0.3, mz];
          if (Math.round(a / 2.6) % 2 === 0) cbox(alongX ? 2.6 : 0.5, 0.6, alongX ? 0.5 : 2.6, ix, FT.h, iz, STONE2, 0, DET2);
        }
      };
      seg(FT.x0, FT.z0, FT.x1, FT.z0 + FT.t, -1); seg(FT.x0, FT.z1 - FT.t, FT.x1, FT.z1, 1);
      for (const [x, o] of [[FT.x0, -1], [FT.x1 - FT.t, 1]]){ seg(x, FT.z0 + FT.t, x + FT.t, FT.g0 - 8, o); seg(x, FT.g1 + 8, x + FT.t, FT.z1 - FT.t, o); }
      // corner bastions
      for (const [x, z] of [[FT.x0, FT.z0], [FT.x1, FT.z0], [FT.x0, FT.z1], [FT.x1, FT.z1]]){
        ccyl(9, 10.5, FT.h + 3, 22, x, 0, z, STONE3); ccyl(10.6, 10.6, 0.5, 22, x, FT.h + 2.6, z, STONE2, DET); rounds.push({ x, z, r: 10.5, h: FT.h + 4.5 });
        for (let k = 0; k < 16; k++){ const a = k / 16 * PI * 2; cbox(1.4, 1.3, 1, x + Math.cos(a) * 9.6, FT.h + 3, z + Math.sin(a) * 9.6, STONE3, -a + PI / 2, DET); }
      }
      // a saffron pennant on the north-east bastion
      ccyl(0.12, 0.15, 9, 6, FT.x1, FT.h + 3, FT.z0, 0x3a3030); cbox(0.1, 1.6, 3, FT.x1, FT.h + 10.2, FT.z0 + 1.5, 0xff8a1a, 0, DET);
      // gatehouses: two towers and an arch over Bazaar Street, on the east and west walls
      for (const gx of [FT.x0 + FT.t / 2, FT.x1 - FT.t / 2]){
        for (const [z0, z1] of [[FT.g0 - 8, FT.g0], [FT.g1, FT.g1 + 8]]){ cboxR(gx - 5, z0, gx + 5, z1, 0, 11, STONE3); addBox(gx - 5, z0, gx + 5, z1, 11); cboxR(gx - 5.3, z0 - 0.3, gx + 5.3, z1 + 0.3, 11, 11.6, STONE2, DET);
          for (let k = 0; k < 3; k++) for (const s of [-1, 1]) cbox(1.4, 1.2, 1, gx + s * 4.6, 11.6, z0 + 1.4 + k * 2.6, STONE3, PI / 2, DET);
          ccyl(0.9, 0.9, 2.4, 10, gx, 11.6, (z0 + z1) / 2, 0xe8c050, DET); }
        cboxR(gx - 5, FT.g0, gx + 5, FT.g1, 7.6, 11, STONE3); cboxR(gx - 5.2, FT.g0, gx + 5.2, FT.g1, 7.3, 7.6, STONE2);
        for (let k = 0; k < 7; k++){ const a = k / 6 * PI; cbox(0.8, 0.8, 0.6, gx + (gx < -870 ? -5.1 : 5.1), 6.4 + Math.sin(a) * 1.1, (FT.g0 + FT.g1) / 2 + Math.cos(a) * 7.4, STONE2, 0, DET2); }
        const gc = boardCell('KOTTAI FORT', 'கோட்டை', '#5a2a1a', '#ffd166'); sign(gc, gx + (gx < -870 ? -5.25 : 5.25), 9.3, (FT.g0 + FT.g1) / 2, gx < -870 ? -PI / 2 : PI / 2, 9, 2.6);
      }
      // two old cannons on the east rampart, looking out over the town
      for (const z of [FT.g0 - 30, FT.g1 + 30]){ const cg = new THREE.CylinderGeometry(0.32, 0.45, 3.2, 12); cg.rotateZ(-(PI / 2 - 0.12)); cg.translate(FT.x1 - 1.4, FT.h + 1, z); addPart(paintGeo(cg, 0x2a2a2e), colMat, DET);
        ccyl(0.7, 0.7, 0.3, 10, FT.x1 - 2.4, FT.h, z - 0.7, 0x5a3a20, DET); ccyl(0.7, 0.7, 0.3, 10, FT.x1 - 2.4, FT.h, z + 0.7, 0x5a3a20, DET); }
      // low stone walls round the glacis
      const low = (x0, z0, x1, z1) => { cboxR(x0, z0, x1, z1, 0, 1.1, STONE2, DET); cboxR(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, 1.1, 1.25, STONE3, DET2); addBox(x0, z0, x1, z1, 1.25); };
      low(FT.x1 + 11.6, FT.z0 - 11, FT.x1 + 12.4, FT.g0 - 10); low(FT.x1 + 11.6, FT.g1 + 10, FT.x1 + 12.4, FT.z1 + 21);
      low(FT.x0 - 9.5, FT.z0 - 12.4, FT.x1 + 12.4, FT.z0 - 11.6); low(FT.x0 - 9.5, FT.z1 + 21.6, FT.x1 + 12.4, FT.z1 + 22.4);
    }
    // temple: a gopuram over the gate, red-and-white striped walls, a shrine tower and a pillared hall
    {
      const tx = -870, gz = 372;
      const B = makePagoda(tx, gz, 4, 1); addBox(B.x0, B.z0, B.x1, B.z1, B.h);
      const pg = scene.children[scene.children.length - 1]; if (pg && pg.material === templeMat){ scene.remove(pg); pg.updateMatrix(); addPart(pg.geometry.clone().applyMatrix4(pg.matrix), templeMat, { cell: 320 }); }
      const striped = (x0, z0, x1, z1) => { const alongX = x1 - x0 > z1 - z0, L_ = alongX ? x1 - x0 : z1 - z0;
        for (let a = 0, k = 0; a < L_; a += 1.6, k++){ const b = Math.min(L_, a + 1.6); if (alongX) cboxR(x0 + a, z0, x0 + b, z1, 0, 3.2, k % 2 ? TEMPLE_RED : LIME); else cboxR(x0, z0 + a, x1, z0 + b, 0, 3.2, k % 2 ? TEMPLE_RED : LIME); }
        cboxR(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, 3.2, 3.5, LIME); addBox(x0, z0, x1, z1, 3.5); };
      const X0 = tx - 36, X1 = tx + 36, Z0 = 284;
      striped(X0, Z0, X1, Z0 + 1); striped(X0, Z0, X0 + 1, gz); striped(X1 - 1, Z0, X1, gz); striped(X0, gz - 1, B.x0, gz); striped(B.x1, gz - 1, X1, gz);
      fr('#d8ccb0', X0 + 1, Z0 + 1, X1 - 1, gz - 1, 1);
      const sx = tx, sz = 316;
      cboxR(sx - 9, sz - 9, sx + 9, sz + 9, 0, 6, 0xe8d8b8); addBox(sx - 9, sz - 9, sx + 9, sz + 9, 16);
      [[14, 3, 0xf2d7a0], [10.5, 3, 0x6ac4c0], [7.5, 2.6, 0xf28a8a], [5, 2.2, 0xf5c45a]].reduce((y, [w, h, c]) => { cbox(w, h, w, sx, y, sz, c); cbox(w + 0.6, 0.3, w + 0.6, sx, y + h - 0.15, sz, 0xfff3e0, 0, DET); return y + h; }, 6);
      addPart(cgeo(new THREE.SphereGeometry(2.8, 14, 8, 0, PI * 2, 0, PI / 2), 0xe8a050, sx, 16.8, sz), colMat); addPart(cgeo(new THREE.ConeGeometry(0.4, 1.8, 8), 0xffc840, sx, 20.4, sz), colMat);
      cboxR(sx - 8, sz + 12, sx + 8, sz + 40, 0, 0.6, 0xd8ccb0); cboxR(sx - 8.6, sz + 12, sx + 8.6, sz + 40, 4.6, 5.4, 0xe8d8b8); addBox(sx - 8, sz + 12, sx + 8, sz + 40, 5.4);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) ccyl(0.35, 0.4, 4, 8, sx - 6 + i * 4, 0.6, sz + 14 + j * 4.8, 0xf4ead8, DET);
      ccyl(0.22, 0.3, 11, 8, sx, 0.6, sz + 46, 0xe8b830); cbox(1.6, 0.8, 1.6, sx, 0, sz + 46, 0xc8a060);
    }
    // temple tank: stone steps down to green water, a little pavilion in the middle
    {
      const cx = -870, cz = 470, R0 = 28;
      fr('#3a4a48', cx - R0, cz - R0, cx + R0, cz + R0, 4);
      [[28, 0.95, STONE3], [25, 0.72, STONE], [22, 0.5, STONE3], [19, 0.28, STONE]].forEach(([r, h, c], k) => {
        const t = 3; cboxR(cx - r, cz - r, cx + r, cz - r + t, 0, h, c); cboxR(cx - r, cz + r - t, cx + r, cz + r, 0, h, c); cboxR(cx - r, cz - r + t, cx - r + t, cz + r - t, 0, h, c); cboxR(cx + r - t, cz - r + t, cx + r, cz + r - t, 0, h, c); });
      WATERS.push(['rect', cx - 16.2, cz - 16.2, cx + 16.2, cz + 16.2, 0.12]);
      addBox(cx - R0, cz - R0, cx + R0, cz - R0 + 2, 1); addBox(cx - R0, cz + R0 - 2, cx + R0, cz + R0, 1); addBox(cx - R0, cz - R0, cx - R0 + 2, cz + R0, 1); addBox(cx + R0 - 2, cz - R0, cx + R0, cz + R0, 1);
      cboxR(cx - 3.5, cz - 3.5, cx + 3.5, cz + 3.5, 0, 0.6, STONE3);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ccyl(0.3, 0.3, 3.2, 8, cx + a * 2.6, 0.6, cz + b * 2.6, LIME, DET);
      addPart(cgeo(new THREE.ConeGeometry(4.6, 2.4, 4), TEMPLE_RED, cx, 5, cz, PI / 4), colMat, DET); cbox(6.4, 0.4, 6.4, cx, 3.8, cz, LIME, 0, DET);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lamp(cx + a * (R0 + 2), cz + b * (R0 + 2), a > 0 ? PI : 0);
    }
    // old stone barracks inside the fort, by the east wall
    for (const [z0, z1] of [[278, 380], [420, 545]]){ for (let z = z0; z < z1 - 4; z += 26){ const zz = Math.min(z1, z + 24); hbox(-818, z, -790, zz, 9, T_FORT); addBox(-818, z, -790, zz, 9); gable(-818, z, -790, zz, 9, 3, 0x9a4a2a, DET); } }
    for (let n = 0; n < 30; n++){ const x = rr(FT.x0 + 14, FT.x0 + 58), z = rr(FT.z0 + 14, FT.z1 - 14); if (Math.abs(z - 400) < 20) continue; palm(x, z, rr(0.7, 1.1)); }
    // the old town: rows of painted houses along narrow lanes, shops all along Bazaar Street
    {
      const OLD = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, T_OLD, T_OLD];
      const B = (x0, z0, x1, z1, sides, o) => frontage(x0, z0, x1, z1, sides, Object.assign({ tiles: OLD, storeys: 3, depth: 11 }, o || {}));
      // east of the fort: two columns of blocks between the lanes
      for (const [x0, x1] of [[-733, -657], [-643, -572.5]]){
        B(x0, 172.5, x1, 233, ['n', 's', 'w', 'e']);
        B(x0, 247, x1, 313, ['n', 's', 'w', 'e']);
        B(x0, 327, x1, 391, ['n', 's', 'w', 'e'], { shops: BAZAAR_SHOPS, shopIf: s => s === 's' });
        if (x0 === -733) MARKET.push([x0, 409, x1, 473]); else B(x0, 409, x1, 473, ['n', 's', 'w', 'e'], { shops: BAZAAR_SHOPS, shopIf: s => s === 'n' });
        B(x0, 487, x1, 583, ['n', 's', 'w', 'e']);
        B(x0, 597, x1, 627.5, ['n', 's', 'w', 'e'], { depth: 9 });
      }
      // north and south of the fort, and the west side along the bypass
      B(-1027.5, 172.5, -747, 233, ['n', 's']); B(-1027.5, 597, -747, 627.5, ['n', 's'], { depth: 9 });
      B(-1027.5, 247, -992, 391, ['w'], { shops: BAZAAR_SHOPS, shopIf: () => false }); B(-1027.5, 409, -992, 583, ['w']);
    }
    // the market: rows of stalls under coloured canopies, just off Bazaar Street
    for (const [x0, z0, x1, z1] of MARKET){
      fr('#a39a88', x0, z0, x1, z1, 1); for (let x = x0; x < x1; x += 4) fr('rgba(0,0,0,.06)', x, z0, x + 0.2, z1);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++){
        const sx = x0 + 8 + i * ((x1 - x0 - 16) / 5), sz = z0 + 10 + j * ((z1 - z0 - 20) / 3);
        STALLS.push([sx, sz, pick([0xd83a3a, 0x2a7ad8, 0x2a9a5a, 0xe0a020, 0x8a3ab8, 0xe05a8a, 0xff8a1a])]);
        cbox(2.6, 0.9, 1.5, sx, 0, sz, 0x7a5a3a, 0, DET); addBox(sx - 1.4, sz - 0.9, sx + 1.4, sz + 0.9, 1.2);
        for (let k = 0; k < 5; k++) addPart(cgeo(new THREE.SphereGeometry(0.28, 6, 4), pick([0xe04a3a, 0xf0b030, 0x5ac85a, 0xffd84a, 0xff7a2a, 0x8a3a6a]), sx - 1 + k * 0.5, 1.05, sz + rr(-0.3, 0.3)), colMat, DET2);
      }
      sign(boardCell('KOTTAI SANDHAI', 'சந்தை', '#2a6a3a', '#ffe08a'), (x0 + x1) / 2, 4.2, z0 - 0.8, PI, 9, 3);
      cboxR((x0 + x1) / 2 - 4.8, z0 - 1, (x0 + x1) / 2 - 4.4, z0 - 0.6, 0, 4.4, 0x4a3a2a, DET2); cboxR((x0 + x1) / 2 + 4.4, z0 - 1, (x0 + x1) / 2 + 4.8, z0 - 0.6, 0, 4.4, 0x4a3a2a, DET2);
    }
    for (const r of RD) if (r.a === 'x' && (r.c === 160 || r.c === 640) && r.s0 <= -1000) dressRoad(r, 26, 40);
    for (const r of RD) if (r.bazaar || (r.hw < 5 && inW(r.a === 'z' ? r.c : r.s0 + 1, r.a === 'z' ? r.s0 + 1 : r.c))) dressRoad(r, 0, 36);

    /* ================= NORTH: base ground ================= */
    dusty('#8c877c', 172.5, -1187.5, 467.5, -892.5, 1);                 // Beach Town streets and yards
    lawn(-420, -1187.5, 147.5, -892.5, '#5f7f3c', 'rgba(140,150,80,.1)'); // the palm-grove village
    for (let n = 0; n < 40; n++){ const x = rr(-410, 140), z = rr(-1180, -900); dusty('#9a8a62', x, z, x + rr(6, 18), z + rr(6, 18), 3); }
    // promenade and beach, from the city's beach all the way up to the harbour
    fr('#8f8b82', 492.5, -1187.5, 530, -500, 1);
    for (let z = -1187.5; z < -500; z += 5) fr('rgba(255,250,240,.12)', 492.5, z, 530, z + 2.5);
    for (let z = -1187.5; z < -500; z += 2.5) fr('rgba(40,38,34,.25)', 492.5, z, 530, z + 0.6);
    fr('#b8b4aa', 529.6, -1187.5, 530.2, -500);
    dusty('#d6bc90', 530, -1187.5, 600, -500, 2); dusty('#b89c76', 589, -1187.5, 600, -500, 2);
    fr('#8f8b82', 530, -1046, 588, -1034, 1); for (let x = 530; x < 588; x += 2.5) fr('rgba(40,38,34,.25)', x, -1046, x + 0.6, -1034);
    // harbour: concrete yards, the quay, the oil depot and the lorry park
    dusty('#6d6b68', 147.5, -1700, 540, -1212.5, 1);
    dusty('#7a7874', 540, -1700, 600, -1187.5, 1);
    for (const x of [565.6, 593.6]) fr('#3a3a3c', x, -1700, x + 0.8, -1212.5);
    fr('#e8c020', 596.8, -1700, 597.4, -1212.5);
    lawn(-420, -1700, 147.5, -1212.5, '#5f7f3c', 'rgba(140,150,80,.1)');
    dusty('#7a7874', -250, -1440, 10, -1240, 1); dusty('#6d6b68', -260, -1660, 20, -1490, 1);
    fr('#7a7874', -140, -1240, -120, -1212.5, 1);

    /* ================= Alai Beach Town ================= */
    {
      const BX = [[172.5, 233], [247, 307.5], [332.5, 393], [407, 467.5]], BZ = [[-1187.5, -1127], [-1113, -1052.5], [-1027.5, -967], [-953, -892.5]];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){
        const [x0, x1] = BX[i], [z0, z1] = BZ[j];
        if (i === 2 && j === 2){   // the church by the square
          lawn(x0, z0, x1, z1); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          hbox(cx - 9, cz - 16, cx + 9, cz + 12, 11, T_WHITE); addBox(cx - 9, cz - 16, cx + 9, cz + 12, 11); gable(cx - 9, cz - 16, cx + 9, cz + 12, 11, 5, 0x8a3a2a);
          hbox(cx - 4.5, cz + 12, cx + 4.5, cz + 21, 24, T_WHITE); addBox(cx - 4.5, cz + 12, cx + 4.5, cz + 21, 24);
          addPart(cgeo(new THREE.ConeGeometry(4.2, 9, 4), 0xf4f1ea, cx, 28.5, cz + 16.5, PI / 4), colMat); cbox(0.3, 2.2, 0.3, cx, 33, cz + 16.5, 0xe8c050); cbox(1.4, 0.3, 0.3, cx, 34.3, cz + 16.5, 0xe8c050);
          for (let n = 0; n < 8; n++) palm(rr(x0 + 3, x1 - 3), rnd() < 0.5 ? rr(z0 + 3, z0 + 10) : rr(z1 - 10, z1 - 3));
          continue;
        }
        if (i === 1 && j === 1){   // a park with swings and a slide
          lawn(x0, z0, x1, z1); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          for (const s of [-1, 1]){ cboxR(cx - 6 + s * 0, cz + s * 12 - 0.15, cx + 6, cz + s * 12 + 0.15, 3, 3.3, 0xd83a3a, DET); for (const e of [-6, 6]) cboxR(cx + e - 0.15, cz + s * 12 - 0.15, cx + e + 0.15, cz + s * 12 + 0.15, 0, 3, 0xd83a3a, DET);
            for (const e of [-3, 0, 3]) cboxR(cx + e - 0.5, cz + s * 12 - 0.3, cx + e + 0.5, cz + s * 12 + 0.3, 0.6, 0.7, 0xffd166, DET2); }
          cboxR(cx - 1, cz - 4, cx + 1, cz + 4, 0, 0.5, 0x2a7ad8, DET);
          for (let n = 0; n < 10; n++) palm(rr(x0 + 3, x1 - 3), rr(z0 + 3, z1 - 3));
          for (const [bx, bz] of [[x0 + 6, z0 + 6], [x1 - 6, z1 - 6], [x0 + 6, z1 - 6], [x1 - 6, z0 + 6]]) BENCH.push([bx, bz, PI / 4]);
          continue;
        }
        const shops = i === 1 ? s => s === 'e' : i === 2 ? s => s === 'w' : i === 3 ? s => s === 'e' : j === 3 ? s => s === 's' : () => false;
        frontage(x0, z0, x1, z1, ['n', 's', 'w', 'e'], { tiles: BRIGHT.concat([T_WHITE, T_WHITE]), storeys: 2, depth: 10, wMin: 6.5, wMax: 10, shops: BEACH_SHOPS, shopIf: shops });
      }
      // palms down the main street and along the beach road; lamps everywhere
      for (const r of RD) if (r.a === 'z' && (r.c === 320 || r.c === 160 || r.c === -320)) dressRoad(r, 20, 40);
      for (const r of RD) if (r.beach) dressRoad(r, 18, 40, [-1]);
      for (const r of RD) if (r.a === 'x' && (r.c === -880 || r.c === -1040 || r.c === -1200) && inN(r.s1 - 1, r.c)) dressRoad(r, r.c === -880 ? 26 : 0, 40);
      for (const r of RD) if (r.hw < 5 && inN(r.a === 'z' ? r.c : r.s0 + 1, r.a === 'z' ? r.s0 + 1 : r.c)) dressRoad(r, 0, 36);
      // the promenade: two rows of palms, lamps, benches facing the sea, snack kiosks on the sand
      for (let z = -1180; z < -505; z += 18){ palm(496.5, z + rr(-1, 1)); if (Math.abs(z + 1040) > 10) palm(526, z + rr(-1, 1)); }
      for (let z = -1170; z < -510; z += 30){ lamp(511, z, z % 60 ? 0 : PI); if (Math.abs(z + 1040) > 12) BENCH.push([527.8, z + 9, PI / 2]); }
      for (let z = -1150; z < -520; z += 70){ if (Math.abs(z + 1040) < 20) continue; const c = pick([0xff4fa3, 0x2a9ad8, 0xffd166, 0x5ac85a, 0xff8a3a]);
        cboxR(533, z - 2, 537, z + 2, 0, 2.6, c); cboxR(532.6, z - 2.6, 538, z + 2.6, 2.6, 2.9, 0xfff3f8); addBox(533, z - 2, 537, z + 2, 2.9);
        const sh = BEACH_SHOPS[Math.floor(rnd() * 3)]; sign(shopCell(sh[0], sh[1], sh[2]), 532.85, 3.5, z, -PI / 2, 4.6, 1.2); }
      // fishing boats pulled up on the sand, nets in piles
      for (let z = -1175; z < -520; z += rr(9, 16)){ if (Math.abs(z + 1040) < 12 || ((z + 1150) % 70 + 70) % 70 < 6) continue; const x = rr(548, 582);
        BOATS.push([x, 0, z, PI / 2 + rr(-0.35, 0.35), pick([0x2a6ad8, 0xd83a3a, 0xf0c020, 0x2a9a5a, 0xff8a3a, 0x8a4ad8, 0xf4f4f0])]);
        if (rnd() < 0.4) addPart(cgeo(new THREE.SphereGeometry(1.1, 8, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.5, 1), pick([0x3a8a5a, 0x2a5a9a, 0xb04a3a]), x - 4, 0, z + rr(-3, 3)), colMat, DET2); }
      for (let n = 0; n < 9; n++) FLOATERS.push([rr(615, 720), rr(-1160, -900), rr(0, PI * 2), pick([0x2a6ad8, 0xd83a3a, 0xf0c020, 0x2a9a5a, 0xf4f4f0])]);
    }
    // the pier: a concrete deck on piles, out over the waves, with a little kiosk at the end
    const PIER = { x0: 586, x1: 742, z0: -1046, z1: -1034, h: 1.0, rx: 600 };
    {
      const zc = (PIER.z0 + PIER.z1) / 2, hw = (PIER.z1 - PIER.z0) / 2;
      const pos = [], col = [], C = new THREE.Color(), quad = (hex, a, b, c, d) => { C.setHex(hex); for (const v of [a, b, c, a, c, d]){ pos.push(...v); col.push(C.r, C.g, C.b); } };
      const pierH = x => x < PIER.rx ? PIER.h * clamp((x - PIER.x0) / (PIER.rx - PIER.x0), 0, 1) : PIER.h;
      for (let x = PIER.x0; x < PIER.rx; x += 2){ const a = pierH(x), b = pierH(x + 2); quad(0x9a958a, [x, a, PIER.z0], [x + 2, b, PIER.z0], [x + 2, b, PIER.z1], [x, a, PIER.z1]); for (const z of [PIER.z0, PIER.z1]) quad(0x8a867e, [x, 0, z], [x + 2, 0, z], [x + 2, b, z], [x, a, z]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      addPart(g, flyMat);
      cboxR(PIER.rx, PIER.z0, PIER.x1, PIER.z1, PIER.h - 0.5, PIER.h, 0x9a958a);
      for (let x = PIER.rx + 2; x <= PIER.x1; x += 10) for (const z of [PIER.z0 + 0.6, PIER.z1 - 0.6]) ccyl(0.4, 0.4, 5, 8, x, -4.5, z, 0x6a665e, DET);
      for (const z of [PIER.z0 + 0.15, PIER.z1 - 0.15]){ cboxR(PIER.rx, z - 0.08, PIER.x1, z + 0.08, PIER.h + 1, PIER.h + 1.12, 0xf4f4f0, DET); for (let x = PIER.rx; x <= PIER.x1; x += 2.5) cboxR(x - 0.06, z - 0.06, x + 0.06, z + 0.06, PIER.h, PIER.h + 1, 0xf4f4f0, DET2); }
      cboxR(PIER.x1 - 0.2, PIER.z0, PIER.x1, PIER.z1, PIER.h, PIER.h + 1.12, 0xf4f4f0, DET);
      for (let x = PIER.rx + 15; x < PIER.x1; x += 30) lamp(x, PIER.z0 + 0.4, -PI / 2, PIER.h);
      cboxR(PIER.x1 - 12, zc - 3, PIER.x1 - 4, zc + 3, PIER.h, PIER.h + 3, 0x2a9ad8); cboxR(PIER.x1 - 12.6, zc - 3.6, PIER.x1 - 3.4, zc + 3.6, PIER.h + 3, PIER.h + 3.3, 0xfff3f8);
      PIER.box = addBox(PIER.x1 - 12, zc - 3, PIER.x1 - 4, zc + 3, PIER.h + 3.3);
      PIER.pierH = pierH; PIER.zc = zc; PIER.hw = hw;
      sign(shopCell('ALAI PIER', 'அலை பாலம்', '#1f6fd0'), PIER.x1 - 12.05, PIER.h + 2.2, zc, -PI / 2, 5.5, 1.4);
    }

    /* ================= Kuppam: the palm-grove village west of Beach Town ================= */
    {
      const HUT = { tiles: BRIGHT, depth: 7, wMin: 5.5, wMax: 8, hFn: () => rr(3.2, 4) };
      const thatch = (side, a, b) => rnd() < 0.3;
      frontage(-307.5, -1100, 147.5, -1052.5, ['s'], Object.assign({ skip: thatch }, HUT)); frontage(-307.5, -1027.5, 147.5, -990, ['n'], Object.assign({ skip: thatch }, HUT));
      frontage(-405, -1187.5, -332.5, -1052.5, ['e'], Object.assign({ skip: thatch }, HUT)); frontage(-405, -1027.5, -332.5, -892.5, ['e'], Object.assign({ skip: thatch }, HUT));
      frontage(-307.5, -1187.5, -270, -1052.5, ['w'], Object.assign({ skip: thatch }, HUT)); frontage(-307.5, -1027.5, -270, -892.5, ['w'], Object.assign({ skip: thatch }, HUT));
      for (let n = 0; n < 420; n++){ const x = rr(-415, 142), z = rr(-1182, -898); if (inBox(x, z, 3) || surfAt(x, z) === 1) continue; palm(x, z); }
      // a small striped shrine under a banyan
      const sx = -180, sz = -950; for (let k = 0; k < 6; k++) cboxR(sx - 4 + k * 1.33, sz - 3, sx - 4 + (k + 1) * 1.33, sz + 3, 0, 3, k % 2 ? TEMPLE_RED : LIME); addBox(sx - 4, sz - 3, sx + 4, sz + 3, 3);
      addPart(cgeo(new THREE.ConeGeometry(3.8, 3.4, 4), 0xf2d7a0, sx, 3, sz, PI / 4), colMat); ccyl(0.3, 0.4, 1, 8, sx, 6.4, sz, 0xffc840, DET);
      ccyl(1.2, 1.6, 7, 10, sx + 12, 0, sz, 0x5a4a3a); addPart(cgeo(new THREE.IcosahedronGeometry(8, 1).scale(1, 0.6, 1), 0x3a6a2a, sx + 12, 10, sz), colMat); rounds.push({ x: sx + 12, z: sz, r: 1.6, h: 7 });
    }

    /* ================= Kappal Harbour ================= */
    const lhLamp = new THREE.MeshBasicMaterial({ color: 0xffffff });   // follows the street lamps' night glow
    const CONT_COLS = [0xc0392b, 0x2a6ad8, 0x2a9a5a, 0xe8a020, 0x8a8a90, 0x6a3a8a, 0xd8d0c0, 0x1a5a7a, 0xb85a20, 0x3a3a40];
    {
      // warehouses with ribbed walls, gable roofs and roller doors
      for (const [x0, x1] of [[180, 232], [248, 300]]) for (const [z0, z1] of [[-1415, -1225], [-1655, -1465]]){
        for (let z = z0; z < z1 - 0.1; z += 27.1) hbox(x0, z, x1, Math.min(z1, z + 27.1), 12, T_SHED);
        addBox(x0, z0, x1, z1, 12); gable(x0, z0, x1, z1, 12, 4, 0x6a7480);
        for (let z = z0 + 12; z < z1 - 8; z += 24) for (const x of [x0 - 0.1, x1 + 0.1]) cboxR(x - 0.12, z - 3, x + 0.12, z + 3, 0, 6.5, 0x3a4048, DET);
        sign(boardCell('KAPPAL LOGISTICS', 'சரக்கு', '#1a3a6a', '#ffd166'), (x0 + x1) / 2, 9, z1 + 0.15, 0, 14, 4.5);
      }
      // stacked containers in blocks, with lanes between them
      for (const [z0, z1] of [[-1427.5, -1212.5], [-1667.5, -1452.5]]) for (let i = 0; i < 5; i++) for (let zb = z0 + 12; zb + 15 <= z1 - 8; zb += 27){
        const bx = 345 + i * 37, maxS = 1 + Math.floor(rnd() * 4);
        fr('#e8c020', bx - 1.2, zb - 1.2, bx + 26.2, zb - 0.9); fr('#e8c020', bx - 1.2, zb + 15.9, bx + 26.2, zb + 16.2);
        for (let c = 0; c < 2; c++) for (let row = 0; row < 6; row++){
          const n = Math.max(1, Math.round(maxS * (0.45 + rnd() * 0.55)));
          for (let s = 0; s < n; s++) CONT.push([bx + 6.1 + c * 12.8, s * 2.6, zb + 1.25 + row * 2.5, 0, pick(CONT_COLS)]);
        }
        addBox(bx, zb, bx + 25.6, zb + 15, maxS * 2.6);
      }
      // the quay edge, bollards, and the gantry cranes on their rails
      cboxR(599.6, -1700, 601.2, -1187.5, -4, 0.05, 0x8a867e); cboxR(600.9, -1700, 601.4, -1187.5, -1.4, 0.2, 0x2a2a2e, DET);
      for (let z = -1695; z < -1192; z += 15) ccyl(0.35, 0.45, 0.7, 8, 598.6, 0, z, 0x2a2a2e, DET2);
      for (const [cz, hex] of [[-1290, 0xe8742a], [-1385, 0x2a7ad8], [-1565, 0xe8742a]]){
        for (const lx of [566, 594]) for (const s of [-1, 1]){ cboxR(lx - 0.8, cz + s * 9 - 0.8, lx + 0.8, cz + s * 9 + 0.8, 0, 34, hex); addBox(lx - 0.8, cz + s * 9 - 0.8, lx + 0.8, cz + s * 9 + 0.8, 34);
          cboxR(lx - 1.6, cz + s * 9 - 2.4, lx + 1.6, cz + s * 9 + 2.4, 0, 1.2, 0x3a3a40, DET); }
        for (const lx of [566, 594]) { cboxR(lx - 0.7, cz - 9, lx + 0.7, cz + 9, 14, 15.4, hex); cboxR(lx - 0.7, cz - 9, lx + 0.7, cz + 9, 32.6, 34, hex); }
        for (const s of [-1, 1]){ cboxR(566, cz + s * 9 - 0.7, 594, cz + s * 9 + 0.7, 32.6, 34, hex); cboxR(536, cz + s * 3 - 0.9, 672, cz + s * 3 + 0.9, 36, 38.2, hex); }
        cboxR(578, cz - 3, 584, cz + 3, 34, 54, hex); cboxR(577, cz - 3.5, 585, cz + 3.5, 54, 55, 0x3a3a40);
        for (const [x2, y2] of [[672, 38.2], [536, 38.2]]){ const dx = x2 - 581, dy = y2 - 54.5, L_ = Math.hypot(dx, dy); for (const s of [-1, 1]){ const g = new THREE.BoxGeometry(L_, 0.35, 0.35); g.rotateZ(Math.atan2(dy, dx)); g.translate(581 + dx / 2, 54.5 + dy / 2, cz + s * 2.6); addPart(paintGeo(g, 0x3a3a40), colMat, DET); } }
        cboxR(528, cz - 4, 540, cz + 4, 33, 39, 0x6a6a70);   // counterweight
        const tx = 630 + rnd() * 25; cboxR(tx - 3, cz - 3.5, tx + 3, cz + 3.5, 34.4, 36, 0x3a3a40); cboxR(tx - 2, cz + 3.6, tx + 2, cz + 7, 32.5, 35.5, 0xf4f4f0); cboxR(tx - 1.8, cz + 7, tx + 1.8, cz + 7.2, 33, 35, 0x2a4a6a, DET);
        for (const s of [-1, 1]) cboxR(tx + s * 2.4 - 0.05, cz - 0.05, tx + s * 2.4 + 0.05, cz + 0.05, 24.7, 34.4, 0x1a1a1c, DET2);
        cboxR(tx - 6.1, cz - 1.3, tx + 6.1, cz + 1.3, 22, 24.7, pick(CONT_COLS), DET);
      }
      // ships alongside: a hull, a white bridge at the stern, and a deck full of containers
      for (const [z0, z1, hullC] of [[-1420, -1250, 0x8a2a2a], [-1660, -1490, 0x2a3a5a]]){
        const xc = 629, B = 15, sh = new THREE.Shape();
        sh.moveTo(xc - B, -z1); sh.lineTo(xc + B, -z1); sh.lineTo(xc + B, -(z0 + 30)); sh.quadraticCurveTo(xc + B * 0.7, -(z0 + 4), xc, -z0); sh.quadraticCurveTo(xc - B * 0.7, -(z0 + 4), xc - B, -(z0 + 30)); sh.closePath();
        const lower = new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false, curveSegments: 6 }); lower.rotateX(-PI / 2); lower.translate(0, -4, 0); addPart(paintGeo(lower, hullC), colMat, { cell: 320 });
        const upper = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false, curveSegments: 6 }); upper.rotateX(-PI / 2); upper.translate(0, 1, 0); addPart(paintGeo(upper, 0x1a1a22), colMat, { cell: 320 });
        cboxR(xc - B + 0.4, z0 + 30, xc + B - 0.4, z1 - 0.4, 7.9, 8, 0x5a3a3a, DET);
        const bz = z1 - 14; cboxR(xc - 12, bz - 9, xc + 12, bz + 9, 8, 22, 0xf4f4f0); cboxR(xc - 14, bz - 6, xc + 14, bz - 2, 22, 26, 0xf4f4f0); cboxR(xc - 14.1, bz - 6.1, xc + 14.1, bz - 4.5, 23.5, 25, 0x1a2a3a, DET);
        for (let y = 10; y < 22; y += 3) cboxR(xc - 12.05, bz - 9.05, xc + 12.05, bz + 9.05, y, y + 0.8, 0x2a3a4a, DET2);
        cboxR(xc - 3, bz + 2, xc + 3, bz + 8, 22, 30, 0xd83a3a); cboxR(xc - 3.05, bz + 1.95, xc + 3.05, bz + 8.05, 28, 30, 0x1a1a1c);
        for (let z = z0 + 36; z < bz - 14; z += 13) for (let c = 0; c < 11; c++){ const n = 1 + Math.floor(rnd() * 4); for (let s = 0; s < n; s++) CONT.push([xc - 12.2 + c * 2.44, 8 + s * 2.6, z, PI / 2, pick(CONT_COLS)]); }
        const nm = makeLabel(hullC === 0x8a2a2a ? 'MV KADAL RANI' : 'MV NILA STAR', '#ffffff', 30); nm.position.set(xc, 30, z0 + 40); nm.material.fog = true; nm.material.opacity = 0.9; scene.add(nm); fadeParts.push({ o: nm, maxD: 420 });
      }
      // lighthouse at the end of the quay
      { const lx = 585, lz = -1690; for (let k = 0; k < 6; k++){ const y = k * 5; ccyl(3.2 - k * 0.22, 3.2 - (k + 1) * 0.22, 5, 16, lx, y, lz, k % 2 ? 0x2a8a4a : 0xf4f4f0); }
        ccyl(2.4, 2.4, 0.5, 16, lx, 30, lz, 0x2a2a2e); ccyl(2.6, 2.6, 0.3, 16, lx, 33.5, lz, 0x2a2a2e); addPart(cgeo(new THREE.ConeGeometry(2.4, 2.2, 16), 0xd83a3a, lx, 34.9, lz), colMat);
        addPart(new THREE.CylinderGeometry(1.6, 1.6, 3, 12).translate(lx, 32, lz), lhLamp, { noCast: true }); rounds.push({ x: lx, z: lz, r: 3.4, h: 36 }); }
      // harbour gate with a security booth
      { const gx = 320, gz = -1226; for (const s of [-1, 1]){ cboxR(gx + s * 11 - 1, gz - 1, gx + s * 11 + 1, gz + 1, 0, 9.5, 0x2a3a5a); addBox(gx + s * 11 - 1, gz - 1, gx + s * 11 + 1, gz + 1, 9.5); }
        cboxR(gx - 12.2, gz - 0.9, gx + 12.2, gz + 0.9, 7.4, 9.8, 0x1a2a4a);
        const gc = boardCell('KAPPAL HARBOUR', 'கப்பல் துறைமுகம்', '#0c1a3a', '#ffd166'); sign(gc, gx, 8.6, gz + 0.95, 0, 17, 2.3, true); sign(gc, gx, 8.6, gz - 0.95, PI, 17, 2.3, true);
        cboxR(gx + 13, gz - 2, gx + 16, gz + 2, 0, 3, 0xf4f4f0); cboxR(gx + 12.7, gz - 2.3, gx + 16.3, gz + 2.3, 3, 3.3, 0xd83a3a); addBox(gx + 13, gz - 2, gx + 16, gz + 2, 3.3); }
      // oil depot: big white tanks behind a wall, pipes between them
      { const X0 = -250, X1 = 10, Z0 = -1440, Z1 = -1240;
        const wall = (x0, z0, x1, z1) => { cboxR(x0, z0, x1, z1, 0, 2.2, 0xd8d4ca, DET); addBox(x0, z0, x1, z1, 2.2); };
        wall(X0, Z0, X1, Z0 + 0.6); wall(X0, Z0, X0 + 0.6, Z1); wall(X1 - 0.6, Z0, X1, Z1); wall(X0, Z1 - 0.6, -140, Z1); wall(-120, Z1 - 0.6, X1, Z1);
        for (const tz of [-1290, -1390]) for (const tx of [-200, -120, -40]){
          ccyl(15, 15, 16, 36, tx, 0, tz, 0xe8e8e4); addPart(cgeo(new THREE.CylinderGeometry(1, 15.3, 2.4, 36), 0xd8d8d4, tx, 17.2, tz), colMat);
          for (const y of [5, 10.5]) ccyl(15.08, 15.08, 0.35, 36, tx, y, tz, 0x9aa0a8, DET);
          for (let k = 0; k < 8; k++){ const a = k * 0.42, y = k * 2; cbox(3, 0.25, 1, tx + Math.cos(a) * 15.6, y, tz + Math.sin(a) * 15.6, 0x5a6068, -a, DET2); }
          rounds.push({ x: tx, z: tz, r: 15.3, h: 18.4 });
          sign(boardCell('KAPPAL OIL', 'எண்ணெய்', '#c03a2a', '#ffffff'), tx, 9, tz + 15.2, 0, 10, 3.2);
        }
        for (const tz of [-1290, -1390]) { const g = new THREE.CylinderGeometry(0.5, 0.5, 200, 10); g.rotateZ(PI / 2); g.translate(-120, 1.2, tz - 18); addPart(paintGeo(g, 0xb8b030), colMat, DET); }
      }
      // the lorry park: rows of brightly painted lorries
      for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++){
        if (rnd() < 0.2) continue;
        const x = -240 + k * 28, z = -1640 + row * 52, c = pick([0xff8a1a, 0xffd84a, 0x2a7ad8, 0xd83a3a, 0x2a9a5a, 0xff4fa3]);
        cboxR(x - 1.3, z, x + 1.3, z + 3.2, 0.6, 3.2, c); cboxR(x - 1.25, z + 0.3, x + 1.25, z + 0.45, 2.1, 2.9, 0x2a3a4a, DET2);
        cboxR(x - 1.3, z + 3.4, x + 1.3, z + 11, 0.9, 4, pick([0x6a4a2a, 0x2a5a3a, 0x8a2a2a, 0x2a3a6a])); cboxR(x - 1.32, z + 3.4, x + 1.32, z + 11, 3.6, 4.05, 0xffd84a, DET2);
        for (const wz of [z + 1.6, z + 7, z + 9.4]) for (const s of [-1, 1]){ const g = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10); g.rotateZ(PI / 2); g.translate(x + s * 1.2, 0.55, wz); addPart(paintGeo(g, 0x1a1a1c), colMat, DET2); }
        addBox(x - 1.3, z, x + 1.3, z + 11, 4);
      }
      for (let n = 0; n < 80; n++){ const x = rr(-415, 140), z = rr(-1695, -1218); if (inBox(x, z, 4) || surfAt(x, z) === 1) continue; palm(x, z); }
    }

    /* ================= build it all ================= */
    paintRoads();
    for (const G of GS2){
      const tex = new THREE.CanvasTexture(G.c); tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 30, specular: 0x222222, alphaTest: 0.5 }); mat.onBeforeCompile = groundMat.onBeforeCompile;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0), mat); m.rotation.x = -PI / 2; m.position.set((G.x0 + G.x1) / 2, 0, (G.z0 + G.z1) / 2); m.receiveShadow = true;
      scene.add(m); refl.hide.push(m);
    }
    // still water: the lake, the pond and the temple tank
    {
      const wm = makeWaterMat(true, 0x2f7a72);
      for (const W of WATERS){
        let g; if (W[0] === 'ellipse'){ g = new THREE.CircleGeometry(1, 64); g.rotateX(-PI / 2); g.scale(W[3], 1, W[4]); g.translate(W[1], 0.05, W[2]); }
        else { g = new THREE.PlaneGeometry(W[3] - W[1], W[4] - W[2]); g.rotateX(-PI / 2); g.translate((W[1] + W[3]) / 2, W[5] || 0.05, (W[2] + W[4]) / 2); }
        const m = new THREE.Mesh(g, wm); m.renderOrder = 1; scene.add(m);
      }
    }
    // signs: shop boards and logos (glowing logos get brighter at night)
    {
      const tex = new THREE.CanvasTexture(SA); tex.anisotropy = 8;
      const plain = new THREE.MeshBasicMaterial({ map: tex, color: 0xe8e8e8 }), glow = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }); neonMats.push(glow);
      for (const [cell, x, y, z, ry, w, h, gl] of SIGN_Q){
        const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, cell.u0 + (0.004 + uv.getX(i) * 0.992) / 8, cell.v0 + (0.006 + uv.getY(i) * 0.988) / 16);
        g.scale(w, h, 1); g.rotateY(ry); g.translate(x, y, z);
        addPart(g, gl ? glow : plain, { noCast: true, fade: gl ? 1600 : 380 });
      }
    }
    flushParts();
    // instanced meshes with per-copy colours get their own material (a material shared with plain meshes or with uncoloured
    // instanced meshes would be compiled for the wrong case in three r128)
    const icm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const inst = (geo, mat, list, place, o) => {
      if (!list.length) return null; o = o || {}; if (mat === icm && !o.col) o.col = () => 0xffffff;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((t, i) => { place(t, M4); im.setMatrixAt(i, M4); if (o.col) im.setColorAt(i, COL.setHex(o.col(t))); });
      im.castShadow = GFX_HIGH && !!o.cast; im.receiveShadow = true; if (o.maxD) im.userData.maxD = o.maxD; if (o.dynamic){ im.userData.dynamic = true; im.frustumCulled = false; }
      scene.add(im); return im;
    };
    // palms (the city's own palm models)
    {
      const tm = new THREE.MeshLambertMaterial({ color: 0xffffff }), fm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); if (GFX_HIGH) addSway(fm, 0.045, 9.5);
      const pl = PALMS.filter(([x, z]) => !inBox(x, z, 1.2) && surfAt(x, z) !== 4);
      const place = ([x, z, k], M) => { Q4.setFromEuler(new THREE.Euler((Math.sin(x * 7.1) * 0.1), (x * 0.37 + z * 0.61) % 6.28, Math.cos(z * 5.3) * 0.1)); M.compose(V3.set(x, 0, z), Q4, S3.set(k, k * (0.9 + (Math.abs(Math.sin(x + z)) * 0.35)), k)); };
      const t = inst(TREE.palmTrunk, tm, pl, place, { cast: true, maxD: 900 }), f = inst(TREE.palmFrond, fm, pl, place, { cast: true, maxD: 900 });
      pl.forEach(([x, z], i) => { COL.setHSL(0.07, 0.25, 0.32 + Math.abs(Math.sin(x * 3.1)) * 0.1); t.setColorAt(i, COL); COL.setHSL(0.27 + Math.abs(Math.sin(z * 2.3)) * 0.08, 0.5, 0.27 + Math.abs(Math.cos(x * 1.7)) * 0.07); f.setColorAt(i, COL); });
    }
    // street lights (the city's lamp heads and light pools, so they light up with the rest at night)
    {
      const pole = new THREE.CylinderGeometry(0.08, 0.14, 7.6, 8); pole.translate(0, 3.8, 0);
      const arm = new THREE.BoxGeometry(2.4, 0.1, 0.12); arm.translate(1.1, 7.5, 0);
      const head = new THREE.BoxGeometry(0.9, 0.16, 0.36); head.translate(2.2, 7.38, 0);
      const pool = new THREE.PlaneGeometry(11, 11).rotateX(-PI / 2); pool.translate(2.6, 0.04, 0);
      const metal = new THREE.MeshStandardMaterial({ color: 0x3a3444, metalness: 0.7, roughness: 0.45 });
      const L_ = LAMPS.filter(([x, y, z]) => y > 0 || !inBox(x, z, 0.3));
      const place = ([x, y, z, r], M) => { Q4.setFromAxisAngle(UPV, r); M.compose(V3.set(x, y, z), Q4, S3.set(1, 1, 1)); };
      inst(mergeGeos([pole, arm]), metal, L_, place, { cast: true, maxD: 700 }); inst(head, lampHeadMat, L_, place, { maxD: 900 }); inst(pool, lampPoolMat, L_, place, { maxD: 500 });
    }
    // parked cars: one simple welded car shape, painted per car
    {
      const P = [];
      P.push(paintGeo(new THREE.BoxGeometry(1.9, 0.62, 4.3).translate(0, 0.58, 0), 0xffffff), paintGeo(new THREE.BoxGeometry(1.66, 0.55, 2.2).translate(0, 1.16, -0.2), 0x2a2e36));
      P.push(paintGeo(new THREE.BoxGeometry(1.7, 0.08, 2.0).translate(0, 1.47, -0.2), 0xffffff), paintGeo(new THREE.BoxGeometry(1.92, 0.18, 0.12).translate(0, 0.5, 2.16), 0x222226), paintGeo(new THREE.BoxGeometry(1.92, 0.18, 0.12).translate(0, 0.5, -2.16), 0x222226));
      for (const [x, z] of [[-0.86, 1.35], [0.86, 1.35], [-0.86, -1.35], [0.86, -1.35]]) P.push(paintGeo(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12).rotateZ(PI / 2).translate(x, 0.33, z), 0x18181a));
      for (const x of [-0.6, 0.6]) P.push(paintGeo(new THREE.BoxGeometry(0.4, 0.14, 0.05).translate(x, 0.66, 2.16), 0xfff0d0), paintGeo(new THREE.BoxGeometry(0.4, 0.14, 0.05).translate(x, 0.66, -2.16), 0x8a1010));
      inst(mergeColored(P), icm, CARS_P, ([x, z, h], M) => { Q4.setFromAxisAngle(UPV, h); M.compose(V3.set(x, 0, z), Q4, S3.set(1, 1, 1)); }, { cast: true, maxD: 480, col: t => t[3] });
    }
    // shipping containers: ribbed steel boxes with doors at one end
    {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x += 5){ g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 2, 64); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, 0, 1, 64); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 61, 256, 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '700 14px "Chakra Petch", sans-serif'; g.fillText('KPPL 40\'', 18, 22);
      const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
      const geo = new THREE.BoxGeometry(12.2, 2.6, 2.44); geo.translate(0, 1.3, 0);
      inst(geo, new THREE.MeshLambertMaterial({ map: tex }), CONT, ([x, y, z, ry], M) => { Q4.setFromAxisAngle(UPV, ry); M.compose(V3.set(x, y, z), Q4, S3.set(1, 1, 1)); }, { cast: true, maxD: 1400, col: t => t[4] });
    }
    // boats: a pointed hull with a motor; the ones on the sand sit still, the ones on the water ride the waves
    const boatGeo = (() => {
      const sh = new THREE.Shape(); sh.moveTo(0, -4.2); sh.quadraticCurveTo(0.95, -2.4, 0.95, 0.5); sh.lineTo(0.8, 3.4); sh.lineTo(-0.8, 3.4); sh.lineTo(-0.95, 0.5); sh.quadraticCurveTo(-0.95, -2.4, 0, -4.2);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.95, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-PI / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.5) p.setX(i, p.getX(i) * 0.55);
      g.computeVertexNormals();
      const parts = [paintGeo(g, 0xffffff), paintGeo(new THREE.BoxGeometry(1.75, 0.12, 0.25).translate(0, 0.95, 2), 0xf4f4f0), paintGeo(new THREE.BoxGeometry(0.4, 0.7, 0.4).translate(0, 1.0, -3.45), 0x2a2a2e), paintGeo(new THREE.BoxGeometry(1.5, 0.1, 5.5).translate(0, 0.6, 0.2), 0x6a4a2a)];
      return mergeColored(parts);
    })();
    inst(boatGeo, icm, BOATS, ([x, y, z, h], M) => { Q4.setFromEuler(new THREE.Euler(0, h, 0.12)); M.compose(V3.set(x, 0.05, z), Q4, S3.set(1, 1, 1)); }, { cast: true, maxD: 600, col: t => t[4] });
    const FL = FLOATERS.filter(([x, z]) => Math.abs(z - PIER.zc) > 14);
    const floatIM = inst(boatGeo, icm, FL, ([x, z, h], M) => { Q4.setFromAxisAngle(UPV, h); M.compose(V3.set(x, -0.3, z), Q4, S3.set(1, 1, 1)); }, { dynamic: true, col: t => t[3] });
    const swanGeo = (() => { const b = new THREE.SphereGeometry(1.2, 12, 8, 0, PI * 2, 0, PI / 2); b.scale(1, 0.8, 1.6); return mergeColored([paintGeo(b, 0xf8f8f4), paintGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8).translate(0, 1.4, 1.3), 0xf8f8f4), paintGeo(new THREE.SphereGeometry(0.32, 8, 6).translate(0, 2.3, 1.45), 0xf8f8f4), paintGeo(new THREE.ConeGeometry(0.12, 0.4, 6).rotateX(PI / 2).translate(0, 2.25, 1.85), 0xff8a1a)]); })();
    const swanIM = inst(swanGeo, icm, SWANS, ([x, z, h], M) => { Q4.setFromAxisAngle(UPV, h); M.compose(V3.set(x, 0.1, z), Q4, S3.set(1, 1, 1)); }, { dynamic: true });
    // awnings over the shops and canopies over the market stalls
    {
      const ac = document.createElement('canvas'); ac.width = 64; ac.height = 8; const ag = ac.getContext('2d'); for (let x = 0; x < 64; x += 16){ ag.fillStyle = '#ffffff'; ag.fillRect(x, 0, 8, 8); ag.fillStyle = '#d8d0c4'; ag.fillRect(x + 8, 0, 8, 8); }
      const atex = new THREE.CanvasTexture(ac); atex.wrapS = THREE.RepeatWrapping; atex.repeat.set(6, 1);
      const ag2 = new THREE.BoxGeometry(1, 0.06, 1); ag2.translate(0, 0, 0.5);
      const AWC = [0xd83a3a, 0x2a7ad8, 0x2a9a5a, 0xe0a020, 0x8a3ab8, 0xe05a8a]; let k = 0;
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.32);
      inst(ag2, new THREE.MeshLambertMaterial({ map: atex }), AWN, ([x, z, ry, len], M) => { Q4.setFromAxisAngle(UPV, ry).multiply(tilt); M.compose(V3.set(x, 3.05, z), Q4, S3.set(len * 0.96, 1, 1.7)); }, { cast: true, maxD: 420, col: () => AWC[k++ % AWC.length] });
      const can = new THREE.BoxGeometry(3.4, 0.1, 2.6); can.translate(0, 2.5, 0);
      const poles = mergeColored([-1.5, 1.5].flatMap(x => [-1.1, 1.1].map(z => paintGeo(new THREE.BoxGeometry(0.08, 2.5, 0.08).translate(x, 1.25, z), 0x5a4a3a))));
      inst(can, new THREE.MeshLambertMaterial({ color: 0xffffff }), STALLS, ([x, z], M) => M.compose(V3.set(x, 0, z), Q4.set(0, 0, 0, 1), S3.set(1, 1, 1)), { cast: true, maxD: 380, col: t => t[2] });
      inst(poles, icm, STALLS, ([x, z], M) => M.compose(V3.set(x, 0, z), Q4.set(0, 0, 0, 1), S3.set(1, 1, 1)), { maxD: 300 });
      const bench = mergeColored([paintGeo(new THREE.BoxGeometry(1.8, 0.08, 0.5).translate(0, 0.45, 0), 0x8a5a3a), paintGeo(new THREE.BoxGeometry(1.8, 0.4, 0.06).translate(0, 0.72, -0.24), 0x8a5a3a), ...[-0.8, 0.8].map(x => paintGeo(new THREE.BoxGeometry(0.08, 0.45, 0.45).translate(x, 0.22, 0), 0x2a2a2e))]);
      inst(bench, icm, BENCH, ([x, z, ry], M) => { Q4.setFromAxisAngle(UPV, ry); M.compose(V3.set(x, 0, z), Q4, S3.set(1, 1, 1)); }, { maxD: 260 });
    }

    /* ================= how the new land behaves: land, height, grip, buildings, walls ================= */
    const onPier = (x, z) => x >= PIER.x0 && x <= PIER.x1 && z >= PIER.z0 && z <= PIER.z1;
    const onFly = (x, z) => Math.abs(x - FLY.x) < FLY.hw + 0.4 && z > FLY.za && z < FLY.zb;
    LAND_TESTS.push((x, z) => {
      if (x > -1066 && x < -497 && z > -901 && z < 666) return GWst.S.get(x, z) !== 4;
      if (x > -501 && x < 600.5 && z > -1721 && z < -496) return GNth.S.get(x, z) !== 4;
      return onPier(x, z);
    });
    RAISED_TESTS.push((x, z) => onFly(x, z) || onPier(x, z));
    GROUND_FNS.push((x, z, y) => {
      if (onFly(x, z)){ const h = flyH(z); return y === undefined || y > h - 1.6 ? h : 0; }
      if (onPier(x, z)){ const h = PIER.pierH(x); return y === undefined || y > h - 1.6 ? h : 0; }
      return undefined;
    });
    SURF_FNS.push((x, z) => {
      if (!inJ(x, z)) return undefined;
      if (onPier(x, z) || onFly(x, z)) return SURF.road;
      const k = surfAt(x, z);
      if (k === 1) return SURF.road; if (k === 2) return SURF.sand; if (k === 3) return SURF.dirt; if (k === 4) return SURF.water;
      if (k === 0 && (inStunt(x, z) || x > 600)) return undefined;
      return SURF.grass;
    });
    BUILD_TESTS.push((x, z, y) => {
      if (!inJ(x, z)) return false;
      const i = Math.floor((x - GX0) / BC), j = Math.floor((z - GZ0) / BC); if (i < 0 || j < 0 || i >= GW || j >= GH) return false;
      const L_ = cellsB[j * GW + i]; if (L_) for (const B of L_) if (y < B.h && x > B.x0 - 0.4 && x < B.x1 + 0.4 && z > B.z0 - 0.4 && z < B.z1 + 0.4) return true;
      for (const R of rounds) if (y < R.h && Math.abs(x - R.x) < R.r + 1 && Math.hypot(x - R.x, z - R.z) < R.r) return true;
      return false;
    });
    // north of the city used to be fenced off by three tall invisible boxes round the stunt park: open it up for the new
    // roads, give the stunt park's own low walls real collisions instead, and cut gaps in the city's north wall for the roads
    for (let i = extraBoxes.length - 1; i >= 0; i--){ const B = extraBoxes[i]; if (B.h === 60 && B.z0 === -900) extraBoxes.splice(i, 1); }
    extraBoxes.push({ x0: -263, x1: -260, z0: -760, z1: -500, h: 1.4 }, { x0: 260, x1: 263, z0: -760, z1: -500, h: 1.4 }, { x0: -263, x1: 263, z0: -763, z1: -760, h: 1.4 });
    for (const m of scene.children.filter(o => o.isMesh && o.geometry.parameters && o.geometry.parameters.width > 200 && Math.abs(o.position.z + 497.5) < 0.1 && o.geometry.parameters.height === 1.4)){
      scene.remove(m);
      for (const [x0, x1] of [[-495, -333], [-307, -263], [263, 307], [333, 467]]){ const w = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.4, 3), m.material); w.position.set((x0 + x1) / 2, 0.7, -497.5); scene.add(w); }
    }
    for (const [x0, x1] of [[-495, -333], [-307, -263], [263, 307], [333, 467]]) extraBoxes.push({ x0, x1, z0: -499, z1: -496, h: 1.4 });
    // the flyover's solid ramps end in a wall where the open deck begins
    addBox(FLY.x - FLY.hw - 0.35, FLY.za + FLY.L - 2, FLY.x + FLY.hw + 0.35, FLY.za + FLY.L, FLY.H - 1.3);
    addBox(FLY.x - FLY.hw - 0.35, FLY.zb - FLY.L, FLY.x + FLY.hw + 0.35, FLY.zb - FLY.L + 2, FLY.H - 1.3);
    COLLIDE_FNS.push((c, r) => {
      if (!inJ(c.x, c.z)) return 0;
      let hit = 0;
      const i0 = Math.floor((c.x - r - GX0) / BC), i1 = Math.floor((c.x + r - GX0) / BC), j0 = Math.floor((c.z - r - GZ0) / BC), j1 = Math.floor((c.z + r - GZ0) / BC);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){ if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const L_ = cellsB[j * GW + i]; if (L_) for (const B of L_) hit = Math.max(hit, collideBox(c, B, r)); }
      for (const R of rounds){
        const dx = c.x - R.x, dz = c.z - R.z; if (Math.abs(dx) > R.r + r || Math.abs(dz) > R.r + r || c.y > R.h) continue;
        const d = Math.hypot(dx, dz), m = R.r + r; if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = R.x + nx * m; c.z = R.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); }
      }
      // flyover: parapets keep you on top; beside a ramp it's a solid wall
      const fx = c.x - FLY.x;
      if (Math.abs(fx) < FLY.hw + 0.35 + r && c.z > FLY.za && c.z < FLY.zb){
        const h = flyH(c.z);
        if (h > 0.6 && c.y > h - 1.4){ const lim = FLY.hw - r * 0.55; if (Math.abs(fx) > lim){ const sg = Math.sign(fx); c.x = FLY.x + sg * lim; hit = Math.max(hit, wallBounce(c, -sg, 0)); } }
        else if (h > 0.6 && flyRamp(c.z)){ const sg = Math.sign(fx) || 1, out = FLY.hw + 0.35 + r; c.x = FLY.x + sg * out; hit = Math.max(hit, wallBounce(c, sg, 0)); }
      }
      // pier: railings down both sides and across the end
      if (c.x > PIER.rx - 1 && c.x < PIER.x1 + r && Math.abs(c.z - PIER.zc) < PIER.hw + r && c.y > PIER.h - 1.4){
        const lim = PIER.hw - 0.3 - r * 0.55, dz = c.z - PIER.zc;
        if (Math.abs(dz) > lim){ const sg = Math.sign(dz); c.z = PIER.zc + sg * lim; hit = Math.max(hit, wallBounce(c, 0, -sg)); }
        const ex = PIER.x1 - 0.3 - r * 0.55; if (c.x > ex){ c.x = ex; hit = Math.max(hit, wallBounce(c, -1, 0)); }
      }
      if (raisedAt(c.x, c.z)) c.gy = Math.max(0, groundAt(c.x, c.z, c.y));
      return hit;
    });

    /* ================= people on the new pavements (the city's own walkers, in sarees, veshtis and kurtas) ================= */
    const WALKS = [];
    for (const r of RD) for (const sg of [-1, 1]) WALKS.push({ axis: r.a, lane: r.c + sg * (r.hw + r.pw / 2), s0: r.s0 + 2, s1: r.s1 - 2 });
    WALKS.push({ axis: 'z', lane: 503, s0: -1185, s1: -505 }, { axis: 'z', lane: 519, s0: -1185, s1: -505 }, { axis: 'x', lane: PIER.zc - 2, s0: 535, s1: PIER.x1 - 14 });
    PED_PLACERS.push((p, f, near) => {
      if (f.x > -497 && f.z > -497) return false;
      if (!(f.x > -1150 && f.x < 760 && f.z > -1800 && f.z < 760)) return false;
      const cand = WALKS.filter(w => { const lat = w.axis === 'z' ? f.x : f.z, al = w.axis === 'z' ? f.z : f.x; return Math.abs(w.lane - lat) < 150 && al > w.s0 - 150 && al < w.s1 + 150; });
      if (!cand.length) return false;
      for (let k = 0; k < 20; k++){
        const w = cand[Math.floor(Math.random() * cand.length)], al = w.axis === 'z' ? f.z : f.x;
        const s = clamp(al + (Math.random() - 0.5) * 260, w.s0, w.s1), x = w.axis === 'z' ? w.lane + (Math.random() - 0.5) * 0.8 : s, z = w.axis === 'z' ? s : w.lane + (Math.random() - 0.5) * 0.8;
        const d = Math.hypot(x - f.x, z - f.z);
        if (d > (near ? 8 : 45) && d < (near ? 90 : 150) && !inBuilding(x, z, 1)){
          Object.assign(p, { axis: w.axis, lane: w.axis === 'z' ? x : z, s, s0: w.s0, s1: w.s1, dir: Math.random() < 0.5 ? 1 : -1, speed: 1.1 + Math.random() * 0.7, x, z, on: true, y: 0, vy: 0, dodge: 0, stay: 0 });
          return true;
        }
      }
      return false;
    });

    /* ================= named areas, entry banners, spots for missions and events, teleports ================= */
    const ZONES = [
      { name: 'NEELAM IT PARK', short: 'Neelam IT Park', ta: 'நீலம் ஐடி பார்க்', sub: 'Glass towers · drive up the flyover!', col: 'var(--cyan)', x0: -1053, x1: -547, z0: -893, z1: -228 },
      { name: 'NEELAM LAKE', short: 'Neelam Lake', ta: 'நீலம் ஏரி', sub: 'Swan boats on the lake', col: '#7ff0ff', x0: -1053, x1: -547, z0: -228, z1: 148 },
      { name: 'KOTTAI FORT TOWN', short: 'Kottai Fort Town', ta: 'கோட்டை', sub: 'Old fort · temple tank · market', col: 'var(--gold)', x0: -1053, x1: -547, z0: 148, z1: 653 },
      { name: 'ALAI BEACH TOWN', short: 'Alai Beach Town', ta: 'அலை', sub: 'Painted houses · fishing boats · the pier', col: 'var(--pink)', x0: -420, x1: 745, z0: -1200, z1: -868 },
      { name: 'KAPPAL HARBOUR', short: 'Kappal Harbour', ta: 'கப்பல் துறைமுகம்', sub: 'Cranes · containers · big ships', col: 'var(--peach)', x0: -420, x1: 700, z0: -1720, z1: -1200 },
    ];
    const zoneAt = (x, z, pad) => { pad = pad || 0; for (const Z of ZONES) if (x > Z.x0 + pad && x < Z.x1 - pad && z > Z.z0 + pad && z < Z.z1 - pad) return Z; return null; };
    for (const Z of ZONES) AREAS.push({ name: Z.short, x: (Z.x0 + Z.x1) / 2, z: (Z.z0 + Z.z1) / 2, r: Math.round(Math.hypot(Z.x1 - Z.x0, Z.z1 - Z.z0) / 2) });
    const areaName = (x, z) => { const Z = zoneAt(x, z); if (Z) return AREAS[ZONES.indexOf(Z)].name; return x < -497 ? 'West Ring Road' : 'Coast Road'; };
    for (const r of RD){
      const off = r.median ? (r.median + r.hw) / 2 : r.hw / 2;
      for (let s = r.s0 + 14; s <= r.s1 - 14; s += 30){
        const cx = r.a === 'z' ? r.c : s, cz = r.a === 'z' ? s : r.c; if (nearJn(cx, cz, 6)) continue;
        const area = areaName(cx, cz);
        if (r.a === 'z'){ EXTRA_SPOTS.push({ x: r.c + off, z: s, h: 0, area }, { x: r.c - off, z: s, h: PI, area }); }
        else { EXTRA_SPOTS.push({ x: s, z: r.c - off, h: PI / 2, area }, { x: s, z: r.c + off, h: -PI / 2, area }); }
      }
    }
    Object.assign(TP, { itpark: [-640, -555.5, -PI / 2], flyover: [-800, -880, 0], lake: [-555.5, -40, PI], fort: [-600, 403, -PI / 2], beachtown: [315.5, -1000, PI], pier: [560, -1040, PI / 2], harbour: [315.5, -1300, PI] });
    let curZone = null, zoneT = 0;
    onHook('play', () => {
      if ((zoneT -= game.gdt) > 0) return; zoneT = 0.25;
      if (game.inPlane || game.inSpace || game.inRocket || game.mode !== 'free' && game.mode !== 'race') return;
      const f = focus(); if (!f) return;
      const Z = zoneAt(f.x, f.z, 8);
      if (Z && Z !== curZone){
        curZone = Z; banner(Z.name, Z.ta + ' · ' + Z.sub, Z.col); blip(660, 0.12, 'triangle'); setTimeout(() => blip(990, 0.14, 'triangle'), 110);
        const seen = game.save.areasSeen || (game.save.areasSeen = []);
        if (!seen.includes(Z.name)){ seen.push(Z.name); persist(); addXP(150, 'New place: ' + AREAS[ZONES.indexOf(Z)].name); ST.placesFound = (ST.placesFound || 0) + 1; }
      } else if (!Z && curZone && !zoneAt(f.x, f.z, -20)) curZone = null;
    });
    // boats on the sea ride the swell; swan boats drift on the lake
    onHook('frame', () => {
      if (game.state === 'menu' && !game.mode) return;
      const cp = camera.position;
      lhLamp.color.copy(lampHeadMat.color).multiplyScalar(1.4);
      if (floatIM && Math.abs(cp.x - 660) < 700 && Math.abs(cp.z + 1030) < 700){
        FL.forEach(([x, z, h], i) => { const s = seaHeight(x, z); Q4.setFromEuler(new THREE.Euler(clamp(-s.dz * 3, -0.3, 0.3), h, clamp(s.dx * 3, -0.3, 0.3))); M4.compose(V3.set(x, s.h - 0.25, z), Q4, S3.set(1, 1, 1)); floatIM.setMatrixAt(i, M4); });
        floatIM.instanceMatrix.needsUpdate = true;
      }
      if (swanIM && Math.abs(cp.x - LAKE.x) < 600 && Math.abs(cp.z - LAKE.z) < 600){
        SWANS.forEach((S, i) => { S[2] += game.gdt * 0.06; const x = LAKE.x + (S[0] - LAKE.x) * 0.98 + Math.sin(game.time * 0.05 + i) * 20, z = LAKE.z + (S[1] - LAKE.z) * 0.98 + Math.cos(game.time * 0.04 + i * 2) * 14;
          Q4.setFromAxisAngle(UPV, Math.atan2(Math.cos(game.time * 0.05 + i) * 20 * 0.05, -Math.sin(game.time * 0.04 + i * 2) * 14 * 0.04)); M4.compose(V3.set(x, 0.08 + Math.sin(game.time * 1.3 + i) * 0.03, z), Q4, S3.set(1, 1, 1)); swanIM.setMatrixAt(i, M4); L.afSwanWake(i, x, z); });
        swanIM.instanceMatrix.needsUpdate = true;
      }
    });

    /* ================= maps: the new districts drawn once into map pictures (1 px per metre) ================= */
    const MAPS = [{ x0: -1060, z0: -900, x1: -500, z1: 665, G: GWst }, { x0: -500, z0: -1720, x1: 760, z1: -500, G: GNth }];
    const KCOL = [null, [110, 108, 102], [226, 204, 158], [154, 138, 106], [47, 120, 166], [79, 127, 68]];
    for (const Mp of MAPS){
      const c = Mp.c = document.createElement('canvas'); c.width = Mp.x1 - Mp.x0; c.height = Mp.z1 - Mp.z0; const g = Mp.g = c.getContext('2d');
      const img = g.createImageData(c.width, c.height), d = img.data;
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++){
        const x = Mp.x0 + i + 0.5, z = Mp.z0 + j + 0.5; let k = x < Mp.G.x1 + 0.5 ? Mp.G.S.get(x, z) : 0; if (k === 1 && Mp.G === GNth && z > -860) k = 0;
        const col = KCOL[k]; if (!col) continue; const o = (j * c.width + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    const mapDraw = (fn) => { for (const Mp of MAPS){ Mp.g.save(); Mp.g.translate(-Mp.x0, -Mp.z0); fn(Mp.g); Mp.g.restore(); }
      // the strip between the city and the coast is under the city's own map picture, so paint it there too
      const g = mapC.getContext('2d'); g.save(); g.beginPath(); g.rect(0, 0, 1100, 760 - 497); g.clip(); g.translate(500, 760); fn(g); g.restore(); };
    mapDraw(g => {
      g.fillStyle = '#e2cc9e'; g.fillRect(530, -860, 70, 360); g.fillStyle = '#9a958a'; g.fillRect(492, -860, 38, 360);
      g.fillStyle = '#e8e6e0'; for (const r of RD){ const w = r.hw >= 6 ? r.hw * 2 - 4 + (r.median ? 6 : 0) : r.hw * 2 - 1; if (r.a === 'z') g.fillRect(r.c - w / 2, r.s0 - w / 2, w, r.s1 - r.s0 + w); else g.fillRect(r.s0 - w / 2, r.c - w / 2, r.s1 - r.s0 + w, w); }
      g.fillStyle = '#7a7680'; for (const L_ of cellsB) if (L_) for (const B of L_) if (B.h >= 3 && (B.x1 - B.x0) * (B.z1 - B.z0) > 15) g.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
      g.fillStyle = '#a8865a'; g.fillRect(FT.x0, FT.z0, FT.x1 - FT.x0, FT.t); g.fillRect(FT.x0, FT.z1 - FT.t, FT.x1 - FT.x0, FT.t); g.fillRect(FT.x0, FT.z0, FT.t, FT.z1 - FT.z0); g.fillRect(FT.x1 - FT.t, FT.z0, FT.t, FT.z1 - FT.z0);
      g.fillStyle = '#e8e6e0'; g.fillRect(FT.x0 - 2, FT.g0, FT.t + 4, FT.g1 - FT.g0); g.fillRect(FT.x1 - FT.t - 2, FT.g0, FT.t + 4, FT.g1 - FT.g0);
      g.fillStyle = '#c03a44'; g.fillRect(-878, 362, 16, 16); g.fillStyle = '#cfd6dc'; g.fillRect(FLY.x - 5, FLY.za, 10, FLY.zb - FLY.za);
      for (const R of rounds){ g.fillStyle = R.r > 12 ? '#d8d8d4' : '#a8865a'; g.beginPath(); g.arc(R.x, R.z, R.r, 0, PI * 2); g.fill(); }
      g.fillStyle = '#9a958a'; g.fillRect(PIER.x0, PIER.z0, PIER.x1 - PIER.x0, PIER.z1 - PIER.z0);
      g.fillStyle = '#5a3a3a'; for (const [z0, z1] of [[-1420, -1250], [-1660, -1490]]) g.fillRect(614, z0, 30, z1 - z0);
    });
    MAP_DRAWERS.push({
      mini(m, s, f){ const R = 200 / s; MAPS.forEach(Mp => { if (f.x + R < Mp.x0 || f.x - R > Mp.x1 || f.z + R < Mp.z0 || f.z - R > Mp.z1) return; m.drawImage(Mp.c, Mp.x0, Mp.z0); }); },
      land(g, X, Z, k, T){
        for (const Mp of MAPS) if (T.see(Mp.x0, Mp.z0, Mp.x1, Mp.z1)) g.drawImage(Mp.c, X(Mp.x0), Z(Mp.z0), (Mp.x1 - Mp.x0) * k, (Mp.z1 - Mp.z0) * k);
        const big = new Path2D(), small = new Path2D(); for (const r of RD){ const p = r.hw >= 6 ? big : small; if (r.a === 'z'){ p.moveTo(r.c, r.s0); p.lineTo(r.c, r.s1); } else { p.moveTo(r.s0, r.c); p.lineTo(r.s1, r.c); } }
        T.road(small, 8, 0.6, k < 0.12 ? 'rgba(232,230,224,.5)' : '#dedbd2', { edge: k < 0.2 ? '' : undefined }); T.road(big, 15, 1.1, '#f0ede2', { z: 1, edge: k < 0.1 ? '' : undefined });
      },
      places(add){
        for (const [id, name, x, z, imp, col] of [['it', 'IT Park', -800, -640, 72, '#a8f0ff'], ['lake', 'Neelam Lake', -800, -40, 48, '#c9ecff'], ['fort', 'Fort Town', -800, 400, 71, '#ffe3a0'], ['beach', 'Beach Town', 240, -1030, 73, '#ffc4e4'], ['harb', 'Harbour', 240, -1460, 70, '#ffd0b8']]) add({ id: 'a-' + id, name, x, z, imp, col, size: 15, k0: imp > 60 ? 0.075 : 0.14 });
      }
    });
  }
}
