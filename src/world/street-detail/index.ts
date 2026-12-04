// @ts-nocheck — converted from src/legacy/050-street-detail-beach-ramps-labels.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, clamp, game, lerp } from '@core';
import * as RR_CORE from '@core';

/** boots exactly where src/legacy/050-street-detail-beach-ramps-labels.js used to run (src/modules/index.ts) */
export const slot = '050-street-detail-beach-ramps-labels';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly lampHeadMat: any;
    readonly lampPoolMat: any;
    updateStreetLife: any;
    readonly ramps: any;
    addKick: any;
    readonly loops: any;
    readonly rings: any;
    makeBeacon: any;
  }
}

export function init(): void {
  const { inBuilding, mergeGeos, mergeColored, paintGeo, makeLabel, mergeStatic, GFX_HIGH, HDR, scene, ROADS,
    buildings, extraBoxes, beachDistrict, neonEdge2, neonMats, fadeParts } = LG;
  provide({ get lampHeadMat(){ return lampHeadMat; }, get lampPoolMat(){ return lampPoolMat; }, updateStreetLife,
    get ramps(){ return ramps; }, addKick, get loops(){ return loops; }, get rings(){ return rings; }, makeBeacon });
  /* ================= street detail (High graphics): real Chennai streets up close ================= */
  if (GFX_HIGH){
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    const inst = (geo, mat, list, opts) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length), col = new THREE.Color();
      list.forEach((t, i) => { Q.setFromAxisAngle(UPV, t[3] || 0); M4.compose(V.set(t[0], t[1], t[2]), Q, S.set(t[4] || 1, t[5] || 1, t[6] || 1)); im.setMatrixAt(i, M4); if (t[7] !== undefined) im.setColorAt(i, col.setHex(t[7])); });
      im.receiveShadow = true; im.castShadow = !!(opts && opts.cast); im.userData.city = true; im.userData.cell = 320; im.userData.maxD = (opts && opts.far) || 260; scene.add(im); return im; };
    // concrete sunshades (chajjas) over every window, balconies with railings, and AC units, lined up with the painted windows
    const shades = [], slabs = [], rails = [], acs = [];
    for (const b of buildings){
      const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = b.x0 + w / 2, cz = b.z0 + d / 2;
      if ((!b.sak && beachDistrict(cx)) || (!b.sak && b.h > 60)) continue;
      const faces = [{ nx: 1, nz: 0, len: d, ox: b.x1, oz: b.z1, ux: 0, uz: -1 }, { nx: -1, nz: 0, len: d, ox: b.x0, oz: b.z0, ux: 0, uz: 1 }, { nx: 0, nz: 1, len: w, ox: b.x0, oz: b.z1, ux: 1, uz: 0 }, { nx: 0, nz: -1, len: w, ox: b.x1, oz: b.z0, ux: -1, uz: 0 }];
      for (const F of faces){
        const mx = F.ox + F.ux * F.len / 2 + F.nx * 2, mz = F.oz + F.uz * F.len / 2 + F.nz * 2; if (inBuilding(mx, mz, 1)) continue;   // a neighbour's wall is right there
        const ry = Math.atan2(F.nx, F.nz);
        for (let k = 0; ; k++){ const u = k * 8 + 4; if (u > F.len - 2.4) break; const px = F.ox + F.ux * u, pz = F.oz + F.uz * u;
          for (let j = 0; ; j++){ const yh = 3.375 + 4 * j; if (yh > b.h - 1.2) break;
            shades.push([px + F.nx * 0.3, yh, pz + F.nz * 0.3, ry]);
            const wi = k % 4, fl = j % 8, hsh = Math.abs(Math.sin(px * 12.9898 + pz * 78.233 + j * 3.1)) % 1;
            if ((wi + fl) % 3 === 0 && yh - 3.75 > 1.5){ slabs.push([px + F.nx * 0.55, yh - 3.75, pz + F.nz * 0.55, ry]); rails.push([px + F.nx * 1.08, yh - 3.25, pz + F.nz * 1.08, ry]); }
            else if (hsh < 0.22) acs.push([px + F.nx * 0.28 + F.ux * 2.7, yh - 2.5, pz + F.nz * 0.28 + F.uz * 2.7, ry]);
          }
        }
      }
    }
    const concrete = new THREE.MeshLambertMaterial({ color: 0xd8d2c4 });
    const shadeGeo = new THREE.BoxGeometry(4.5, 0.1, 0.6); shadeGeo.rotateX(0.12);
    inst(shadeGeo, concrete, shades);
    inst(new THREE.BoxGeometry(5.2, 0.16, 1.1), concrete, slabs);
    const railTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2c2a30';
      g.fillRect(0, 0, 256, 6); g.fillRect(0, 56, 256, 5); for (let x = 2; x < 256; x += 11){ g.fillRect(x, 0, 3, 64); } g.strokeStyle = '#2c2a30'; g.lineWidth = 2; for (let x = 0; x < 256; x += 22){ g.beginPath(); g.arc(x + 11, 32, 8, 0, Math.PI * 2); g.stroke(); }
      const t = new THREE.CanvasTexture(c); return t; })();
    inst(new THREE.PlaneGeometry(5.2, 1.0), new THREE.MeshLambertMaterial({ map: railTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), rails);
    // split AC units: a pale box with a dark round fan grille on the front
    const acTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#5a5a60'; g.beginPath(); g.arc(40, 24, 17, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#d0d0d0'; g.lineWidth = 1.5; for (let r = 4; r < 17; r += 4){ g.beginPath(); g.arc(40, 24, r, 0, Math.PI * 2); g.stroke(); } g.fillStyle = '#c8c6c0'; for (let y = 6; y < 44; y += 4) g.fillRect(4, y, 14, 1.5); return new THREE.CanvasTexture(c); })();
    const acGeo = new THREE.BoxGeometry(0.9, 0.62, 0.34); { const uv = acGeo.attributes.uv; for (let i = 0; i < uv.count; i++) if (i < 16 || i >= 20) uv.setXY(i, 0.05, 0.9); }
    inst(acGeo, new THREE.MeshLambertMaterial({ map: acTex }), acs);
    // black-and-white painted kerbs along every road, broken at the junctions
    const kerbTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 64, 4); g.fillStyle = '#1c1c20'; g.fillRect(32, 0, 32, 4); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(28, 1); return t; })();
    const kerbs = [];
    for (const c of ROADS) for (let k = 0; k < ROADS.length - 1; k++){ const m = (ROADS[k] + ROADS[k + 1]) / 2; for (const s of [-9.25, 9.25]){ kerbs.push([c + s, 0.09, m, 0]); kerbs.push([m, 0.09, c + s, Math.PI / 2]); } }
    const kerbGeo = new THREE.BoxGeometry(0.3, 0.18, 56); { const uv = kerbGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); kerbGeo.rotateY(Math.PI / 2); kerbGeo.rotateY(-Math.PI / 2); }
    { const uv = kerbGeo.attributes.uv; const pos = kerbGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setX(i, (pos.getZ(i) + 28) / 56); }
    inst(kerbGeo, new THREE.MeshLambertMaterial({ map: kerbTex }), kerbs, { far: 340 });
    // electricity poles with crossbars and sagging wires along one side of every road
    const poles = [], wirePts = [];
    for (const c of ROADS) for (const axis of ['z', 'x']){
      let prev = null;
      for (let s = -470; s <= 470; s += 31){
        if (ROADS.some(r => Math.abs(r - s) < 13)){ prev = null; continue; }
        const x = axis === 'z' ? c + 11.4 : s, z = axis === 'z' ? s : c + 11.4, ry = axis === 'z' ? 0 : Math.PI / 2;
        poles.push([x, 0, z, ry]);
        if (prev) for (const o of [-0.85, 0, 0.85]){ const ax = axis === 'z' ? o : 0, az = axis === 'z' ? 0 : o, y0 = 8.4;
          for (let k = 0; k < 10; k++){ const t0 = k / 10, t1 = (k + 1) / 10, sag = t => -1.1 * 4 * t * (1 - t);
            wirePts.push(prev[0] + ax + (x - prev[0]) * t0, y0 + sag(t0), prev[1] + az + (z - prev[1]) * t0, prev[0] + ax + (x - prev[0]) * t1, y0 + sag(t1), prev[1] + az + (z - prev[1]) * t1); } }
        prev = [x, z];
      }
    }
    const poleGeo = mergeGeos([new THREE.CylinderGeometry(0.11, 0.16, 9, 8).translate(0, 4.5, 0), new THREE.BoxGeometry(2.0, 0.12, 0.12).translate(0, 8.5, 0), new THREE.CylinderGeometry(0.05, 0.05, 0.2, 6).translate(-0.85, 8.65, 0), new THREE.CylinderGeometry(0.05, 0.05, 0.2, 6).translate(0.85, 8.65, 0), new THREE.CylinderGeometry(0.05, 0.05, 0.2, 6).translate(0, 8.65, 0), new THREE.BoxGeometry(0.5, 0.7, 0.35).translate(0, 6.6, 0.25)]);
    inst(poleGeo, new THREE.MeshLambertMaterial({ color: 0x8c8a86 }), poles, { cast: true, far: 420 });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
    const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1a1a1e })); wires.userData.city = true; scene.add(wires); fadeParts.push({ o: wires, maxD: 1e9 });
    // tea stalls on the pavements near junctions: a cart, a striped canopy on poles, a big kettle and a bench
    const stalls = [];
    for (let n = 0; n < 70; n++){ const a = ROADS[Math.floor(Math.random() * ROADS.length)], b = ROADS[Math.floor(Math.random() * ROADS.length)], sx = Math.random() < .5 ? -1 : 1, sz = Math.random() < .5 ? -1 : 1;
      const x = a + sx * 10.9, z = b + sz * (15 + Math.random() * 6); if (inBuilding(x, z, 1) || Math.abs(x) > 470 || Math.abs(z) > 470 || x > 330) continue; stalls.push([x, 0, z, sx > 0 ? Math.PI / 2 : -Math.PI / 2]); }
    const stallGeo = mergeColored([paintGeo(new THREE.BoxGeometry(1.8, 0.9, 1.0).translate(0, 0.55, 0), 0x2a6aa8), paintGeo(new THREE.BoxGeometry(1.9, 0.06, 1.1).translate(0, 1.02, 0), 0xd8c8a8),
      paintGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.42, 12).translate(-0.5, 1.26, 0), 0xb8b8c0), paintGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6).translate(-0.25, 1.32, 0), 0xb8b8c0),
      ...[[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].map(([x, z]) => paintGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 5).translate(x, 1.15, z), 0x5a4a3a)),
      paintGeo(new THREE.BoxGeometry(2.4, 0.06, 1.6).translate(0, 2.3, 0), 0xd83a2a), paintGeo(new THREE.BoxGeometry(2.4, 0.07, 0.3).translate(0, 2.32, -0.4), 0xf4e8c8), paintGeo(new THREE.BoxGeometry(2.4, 0.07, 0.3).translate(0, 2.32, 0.4), 0xf4e8c8),
      paintGeo(new THREE.BoxGeometry(1.6, 0.08, 0.35).translate(0, 0.45, 1.3), 0x6a4a2a), paintGeo(new THREE.BoxGeometry(0.08, 0.45, 0.3).translate(-0.7, 0.22, 1.3), 0x4a3a2a), paintGeo(new THREE.BoxGeometry(0.08, 0.45, 0.3).translate(0.7, 0.22, 1.3), 0x4a3a2a)]);
    inst(stallGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), stalls, { cast: true, far: 220 });
    // potholes, repair patches and manhole covers on the roads
    const holes = [], manholes = [];
    for (let n = 0; n < 360; n++){ const c = ROADS[Math.floor(Math.random() * ROADS.length)], s = -470 + Math.random() * 940, o = (Math.random() - 0.5) * 14; if (ROADS.some(r => Math.abs(r - s) < 10)) continue;
      const t = Math.random() < 0.5 ? [c + o, s] : [s, c + o], k = 0.4 + Math.random() * 0.9; if (Math.random() < 0.3) manholes.push([t[0], 0.035, t[1], 0, 1, 1, 1]); else holes.push([t[0], 0.03, t[1], Math.random() * 6, k * (1 + Math.random()), 1, k]); }
    const holeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(18,16,16,.95)'); gr.addColorStop(0.7, 'rgba(28,26,26,.85)'); gr.addColorStop(0.85, 'rgba(110,104,96,.6)'); gr.addColorStop(1, 'rgba(60,58,56,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    inst(new THREE.PlaneGeometry(1.4, 1.0).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), holes);
    const manTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#4a4846'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#2a2826'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; for (let k = -20; k <= 20; k += 6){ g.beginPath(); g.moveTo(32 + k, 10); g.lineTo(32 + k, 54); g.stroke(); } return new THREE.CanvasTexture(c); })();
    inst(new THREE.CircleGeometry(0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: manTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), manholes);
  }
  /* ================= street lights ================= */
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lampPoolMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xffc890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); })();
  {
    const spots = [];
    for (const c of ROADS) for (let s = -460, n = 0; s <= 470; s += 40, n++){
      if (ROADS.some(r => Math.abs(r - s) < 14)) continue;
      const side = n % 2 ? 1 : -1;
      spots.push([c + side * 10.6, s, side > 0 ? Math.PI : 0]);           // along north–south roads; arm points at the road
      spots.push([s, c + side * 10.6, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    const pole = new THREE.CylinderGeometry(0.08, 0.14, 7.6, 8); pole.translate(0, 3.8, 0);
    const arm = new THREE.BoxGeometry(2.4, 0.1, 0.12); arm.translate(1.1, 7.5, 0);
    const head = new THREE.BoxGeometry(0.9, 0.16, 0.36); head.translate(2.2, 7.38, 0);
    const pool = new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2); pool.translate(2.6, 0.04, 0);
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a3444, metalness: 0.7, roughness: 0.45 });
    const parts = [[mergeGeos([pole, arm]), metal], [head, lampHeadMat], [pool, lampPoolMat]];
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (const [geo, mat] of parts){
      const im = new THREE.InstancedMesh(geo, mat, spots.length);
      // rotation 0 points the arm along +x, so turn each lamp to face its road
      spots.forEach(([x, z, r], i) => { q.setFromAxisAngle(Y, r); M.compose(v.set(x, 0, z), q, s1); im.setMatrixAt(i, M); });
      if (mat === metal) im.castShadow = GFX_HIGH;
      scene.add(im);
    }
  }

  /* ================= Flamingo Bay beach: boardwalk, ferris wheel, lifeguard towers, umbrellas ================= */
  const ferris = { group: new THREE.Group(), cabins: [], R: 20, cx: 545, cy: 23.5, cz: -380 };
  {
    const plankTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); for (let y = 0; y < 256; y += 8){ g.fillStyle = `hsl(25,${30 + Math.random() * 15}%,${34 + Math.random() * 10}%)`; g.fillRect(0, y, 64, 7); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 7, 64, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 120); return t; })();
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(8, 980), new THREE.MeshLambertMaterial({ map: plankTex })); bw.rotation.x = -Math.PI / 2; bw.position.set(496, 0.02, 0); bw.receiveShadow = true; scene.add(bw);
    // ferris wheel: the rim turns, cabins stay upright
    const F = ferris, steel = new THREE.MeshStandardMaterial({ color: 0xf4eef8, metalness: 0.6, roughness: 0.35 });
    const rimNeon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4fa3).multiplyScalar(HDR) }), hubNeon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR) });
    for (const sx of [-1.4, 1.4]){
      const rim = new THREE.Mesh(new THREE.TorusGeometry(F.R, 0.22, 8, 96), steel); rim.rotation.y = Math.PI / 2; rim.position.x = sx; F.group.add(rim);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(F.R + 0.3, 0.09, 6, 96), rimNeon); glow.rotation.y = Math.PI / 2; glow.position.x = sx; F.group.add(glow);
    }
    const spokes = [];
    for (let k = 0; k < 16; k++){ const s = new THREE.BoxGeometry(0.12, F.R, 0.12); s.translate(0, F.R / 2, 0); s.rotateX(k / 16 * Math.PI * 2); for (const sx of [-1.4, 1.4]){ const c = s.clone(); c.translate(sx, 0, 0); spokes.push(c); } }
    F.group.add(new THREE.Mesh(mergeGeos(spokes), steel));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.6, 20).rotateZ(Math.PI / 2), hubNeon); F.group.add(hub);
    F.group.position.set(F.cx, F.cy, F.cz); scene.add(F.group);
    const legs = [];
    for (const sx of [-3.2, 3.2]) for (const sz of [-10, 10]){ const L = Math.hypot(sz, F.cy); const leg = new THREE.CylinderGeometry(0.35, 0.5, L, 8); leg.translate(0, L / 2, 0); leg.rotateX(Math.atan2(-sz, F.cy)); leg.translate(F.cx + sx, 0, F.cz + sz); legs.push(leg); }
    const legMesh = new THREE.Mesh(mergeGeos(legs), steel); legMesh.castShadow = GFX_HIGH; scene.add(legMesh);
    game.statics.push({ x: F.cx, z: F.cz - 10, r: 2.5, perm: true }, { x: F.cx, z: F.cz + 10, r: 2.5, perm: true });
    const cabinGeo = new THREE.CylinderGeometry(1.1, 1.1, 1.8, 12), cabCols = [0xff9ac0, 0x7ff0e0, 0xffd166, 0xc8a8ff];
    for (let k = 0; k < 16; k++){ const m = new THREE.Mesh(cabinGeo, new THREE.MeshLambertMaterial({ color: cabCols[k % 4], emissive: cabCols[k % 4], emissiveIntensity: 0.15 })); scene.add(m); F.cabins.push(m); }
    const sign = makeLabel('MARINA BEACH', '#ff6fb5', 34); sign.position.set(F.cx, F.cy + F.R + 6, F.cz); scene.add(sign);
    // lifeguard towers
    const pastel = [0xff9ac0, 0x7ff0e0, 0xffd166, 0xff8a6a, 0xc8a8ff], wood = new THREE.MeshLambertMaterial({ color: 0xe8dcc8 });
    [-300, -120, 80, 260, 420].forEach((z, k) => {
      const g = new THREE.Group(), x = 556;
      for (const a of [-1, 1]) for (const b of [-1, 1]){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3), wood); st.position.set(a * 1.2, 1.5, b * 1.2); g.add(st); }
      const hut = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 3), new THREE.MeshLambertMaterial({ color: pastel[k] })); hut.position.y = 4.1; hut.castShadow = GFX_HIGH; g.add(hut);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 4.2), wood); deck.position.set(0, 3, -0.3); g.add(deck);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.8, 1.2, 4), new THREE.MeshLambertMaterial({ color: 0xfbf6ee })); roof.rotation.y = Math.PI / 4; roof.position.y = 5.8; g.add(roof);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 4), wood); ramp.rotation.x = 0.7; ramp.position.set(0, 1.5, -3.4); g.add(ramp);
      g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; scene.add(g); game.statics.push({ x, z, r: 2.2, perm: true });
    });
    // umbrellas and towels
    const um = [];
    for (let n = 0; n < 70; n++){ const z = -470 + Math.random() * 940; if (Math.abs(z) < 16 || Math.abs(z - F.cz) < 26) continue; um.push([508 + Math.random() * 52, z]); }
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6); pole.translate(0, 1.3, 0);
    const canopy = new THREE.ConeGeometry(1.7, 0.6, 10, 1, true); canopy.translate(0, 2.55, 0);
    const towel = new THREE.PlaneGeometry(0.9, 1.9).rotateX(-Math.PI / 2); towel.translate(1.1, 0.03, 0.4);
    const UCOL = [0xff6fa8, 0x4fd8c8, 0xffd166, 0xfbf6ee, 0xff8a6a, 0x8a6cff];
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), col = new THREE.Color();
    for (const [geo, mat] of [[pole, new THREE.MeshLambertMaterial({ color: 0xeeeeee })], [canopy, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })], [towel, new THREE.MeshLambertMaterial({ color: 0xffffff })]]){
      const im = new THREE.InstancedMesh(geo, mat, um.length);
      um.forEach(([x, z], i) => { q.setFromEuler(new THREE.Euler(0, (x * 7 + z) % 6.28, 0)); M.compose(v.set(x, 0, z), q, s1); im.setMatrixAt(i, M); col.setHex(UCOL[(i * 7 + (geo === towel ? 3 : 0)) % UCOL.length]); im.setColorAt(i, col); });
      im.castShadow = geo === canopy && GFX_HIGH; scene.add(im);
    }
  }
  // per-frame: street lamps and neon signs brighten at dusk, the ferris wheel turns, pedestrians walk
  function updateStreetLife(dt){
    const night = clamp(game.darkness * 1.3, 0, 1);
    lampHeadMat.color.setRGB(1, 0.86, 0.66).multiplyScalar(lerp(0.35, HDR * 1.1, night));
    lampPoolMat.opacity = night * 0.42;
    for (const m of neonMats) m.color.setScalar(lerp(0.85, HDR, night));
    const LH = lighthouse; LH.beam.rotation.y += dt * 0.9; LH.beamMat.uniforms.uOp.value = night * 0.5; LH.beam.visible = night > 0.05; LH.lamp.material.color.setRGB(1, 0.94, 0.7).multiplyScalar(lerp(0.9, HDR * 1.6, night));
    const F = ferris; F.group.rotation.x += dt * 0.08;
    F.cabins.forEach((m, k) => { const a = F.group.rotation.x + k / 16 * Math.PI * 2; m.position.set(F.cx, F.cy + Math.cos(a) * F.R - 1.4, F.cz + Math.sin(a) * F.R); });
    if (typeof LG.updatePeds === 'function') LG.updatePeds(dt);
  }

  // Marina lighthouse: red and white bands, a glowing lamp room and a sweeping beam at night
  const lighthouse = { x: 548, z: 170 };
  {
    const parts = [], L = lighthouse;
    for (let k = 0; k < 8; k++){ const r0 = 3.2 - k * 0.12, r1 = 3.2 - (k + 1) * 0.12, c = new THREE.CylinderGeometry(r1, r0, 5, 20); c.translate(0, k * 5 + 2.5, 0); parts.push(RR_CORE.L.paintGeo(c, k % 2 ? 0xfaf6ee : 0xd8282a)); }
    const gal = new THREE.CylinderGeometry(3.1, 3.1, 0.5, 20); gal.translate(0, 40.25, 0); parts.push(RR_CORE.L.paintGeo(gal, 0x2a2430));
    const dome = new THREE.SphereGeometry(1.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(0, 43.6, 0); parts.push(RR_CORE.L.paintGeo(dome, 0xd8282a));
    const m = new THREE.Mesh(RR_CORE.L.mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = GFX_HIGH; m.position.set(L.x, 0, L.z); scene.add(m);
    L.lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3.1, 16), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); L.lamp.position.set(L.x, 42, L.z); scene.add(L.lamp);
    L.beam = new THREE.Group(); L.beam.position.set(L.x, 42, L.z); scene.add(L.beam);
    // the beam: narrow at the lamp and widening out, brightest in the middle with soft edges, fading away into the night
    L.beamMat = new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying float vT, vF; void main(){ vT = (80.0 - position.y) / 160.0; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uOp; varying float vT, vF; void main(){ float a = uOp * pow(vF, 1.6) * pow(1.0 - clamp(vT, 0.0, 1.0), 1.4) * smoothstep(0.0, 0.04, vT); gl_FragColor = vec4(vec3(1.0, 0.95, 0.78) * a, 1.0); }' });
    for (const d of [1, -1]){ const c = new THREE.Mesh(new THREE.ConeGeometry(14, 160, 24, 1, true), L.beamMat); c.rotation.z = -d * Math.PI / 2; c.position.x = -d * 80; L.beam.add(c); }
    game.statics.push({ x: L.x, z: L.z, r: 3.6, perm: true });
  }

  /* ================= guardrail on the beach road ================= */
  {
    const rail = new THREE.MeshLambertMaterial({ color: 0xc8c0d0 }), parts = [];
    for (let k = 0; k < 12; k++){
      const z0 = -480 + 80 * k + 11, z1 = z0 + 58;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, z1 - z0), rail); m.position.set(491, 0.75, (z0 + z1) / 2); parts.push(m);
      for (let z = z0; z <= z1; z += 4){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 0.2), rail); p.position.set(491.2, 0.37, z); parts.push(p); }
      extraBoxes.push({ x0: 490.6, x1: 491.4, z0, z1, h: 1.2 });
    }
    mergeStatic(parts);   // ~190 rails and posts become a few meshes
  }

  /* ================= kicker ramps (city) ================= */
  const ramps = [];
  const kickMat = new THREE.MeshLambertMaterial({ color: 0xffb08a }), kickStripe = new THREE.MeshLambertMaterial({ color: 0x2a1840 });
  function addKick(x, z, ax){
    const g = new THREE.Group();
    for (const side of [-1, 1]){ const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 6.4), side > 0 ? kickMat : kickStripe); m.rotation.x = side * 0.32; m.position.set(0, 1, side * -2.9); g.add(m); }
    g.position.set(x, 0, z); if (ax === 'x') g.rotation.y = Math.PI / 2; scene.add(g);
    ramps.push({ kind: 'kick', x, z, ax, cd: 0 });
  }
  for (const [a, b, ax] of [[0,-200,'z'],[160,40,'z'],[-320,-40,'z'],[400,280,'z'],[480,-40,'z'],[-120,160,'x'],[200,-120,'x'],[-280,400,'x'],[40,320,'x'],[-400,-280,'x'],[320,-400,'x']]) addKick(ax === 'z' ? a : b, ax === 'z' ? b : a, ax);

  /* ================= stunt park (north of the city) ================= */
  const loops = [], rings = [];
  {
    const pc = document.createElement('canvas'); pc.width = 1040; pc.height = 520; const g = pc.getContext('2d');
    g.fillStyle = '#5c5b60'; g.fillRect(0, 0, 1040, 520);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (let x = 0; x < 1040; x += 40){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 520); g.stroke(); } for (let y = 0; y < 520; y += 40){ g.beginPath(); g.moveTo(0, y); g.lineTo(1040, y); g.stroke(); }
    g.fillStyle = 'rgba(255,79,163,.6)'; g.font = '700 70px sans-serif'; g.textAlign = 'center'; g.fillText('STUNT PARK', 520, 470);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshPhongMaterial({ map: new THREE.CanvasTexture(pc), shininess: 10 }));
    pm.rotation.x = -Math.PI / 2; pm.position.set(0, 0.015, -630); pm.receiveShadow = true; scene.add(pm);
    // walls
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xffb08a }), wallMat2 = new THREE.MeshLambertMaterial({ color: 0x2a1840 });
    const wall = (x0, x1, z0, z1, alt) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.4, z1 - z0), alt ? wallMat2 : wallMat); m.position.set((x0 + x1) / 2, 0.7, (z0 + z1) / 2); scene.add(m); };
    wall(-263, -260, -760, -500); wall(260, 263, -760, -500); wall(-263, 263, -763, -760, 1);
    wall(-495, -263, -499, -496, 1); wall(263, 500, -499, -496, 1);
    extraBoxes.push({ x0: -700, x1: -260, z0: -900, z1: -496.5, h: 60 }, { x0: 260, x1: 552, z0: -900, z1: -496.5, h: 60 }, { x0: -300, x1: 300, z0: -900, z1: -759, h: 60 });
    // directional ramps: dir = -1 means you drive toward -z (away from the city)
    const addSlope = (x, z, dir, len, h, w, strength, col) => {
      const grp = new THREE.Group(), L = Math.hypot(len, h), ang = Math.atan2(h, len);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, L), new THREE.MeshLambertMaterial({ color: col })); top.rotation.x = dir < 0 ? ang : -ang; top.position.y = h / 2; grp.add(top);
      const sup = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.5), wallMat2); sup.position.set(0, h / 2, dir * (len / 2 - 0.75)); grp.add(sup);
      for (const sx of [-1, 1]){ const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, L), neonEdge2); rail.rotation.x = top.rotation.x; rail.position.set(sx * w / 2, h / 2 + 0.4, 0); grp.add(rail); }
      grp.position.set(x, 0, z); scene.add(grp);
      ramps.push({ kind: 'slope', x, z, ax: 'z', dir, len, h, w, strength, cd: 0 });
    };
    addSlope(0, -560, -1, 18, 6.5, 11, 23, 0xff4fa3);           // mega ramp
    for (const z of [-545, -605, -665, -725]) addSlope(-150, z, -1, 8, 2.2, 8, 11, 0xffb08a);
    for (const z of [-735, -675, -615]) addSlope(-200, z, 1, 8, 2.6, 8, 12, 0x5ef2ff);
    addSlope(210, -720, 1, 14, 4.5, 10, 18, 0xffd166);
    // air rings after the mega ramp
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    for (const [z, y] of [[-590, 9.5], [-612, 12], [-636, 10]]){ const m = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.35, 8, 32), ringMat); m.position.set(0, y, z); scene.add(m); rings.push({ x: 0, y, z, cd: 0, mesh: m }); }
    // loop: enter heading -z at (lx, lz)
    const lx = 120, lz = -560, R = 12, N = 56, trackMat = new THREE.MeshLambertMaterial({ color: 0x5ef2ff, side: THREE.DoubleSide }), edgeMat = new THREE.MeshBasicMaterial({ color: 0xff4fa3 });
    const loopPos = th => [lx + th / (Math.PI * 2) * 7, R * (1 - Math.cos(th)), lz - R * Math.sin(th)];
    for (let k = 0; k < N; k++){
      const th = (k + .5) / N * Math.PI * 2, [x, y, z] = loopPos(th), seg = Math.PI * 2 * R / N * 1.08;
      const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.35, seg), k % 2 ? trackMat : trackMat); m.position.set(x, y - Math.cos(th) * 0.2, z - Math.sin(th) * 0.2); m.rotation.x = -th; scene.add(m);
      for (const sx of [-3.6, 3.6]){ const e = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, seg), edgeMat); e.position.copy(m.position); e.position.x += sx; e.rotation.x = -th; scene.add(e); }
    }
    mergeStatic(scene.children.filter(o => o.isMesh && (o.material === trackMat || o.material === edgeMat)));
    loops.push({ lx, lz, R, pos: loopPos });
    // tyre stacks
    const tyre = new THREE.MeshLambertMaterial({ color: 0x1e1828 }), tyres = [], tyreGeo = new THREE.TorusGeometry(0.9, 0.4, 6, 12);
    for (const [x, z] of [[-60, -700], [60, -700], [-250, -510], [250, -510], [-250, -750], [250, -750], [40, -520], [-40, -520], [160, -640], [-90, -620]]){
      for (let k = 0; k < 3; k++){ const t = new THREE.Mesh(tyreGeo, tyre); t.rotation.x = Math.PI / 2; t.position.set(x, 0.4 + k * 0.75, z); tyres.push(t); }
      game.statics.push({ x, z, r: 1.3, perm: true });
    }
    mergeStatic(tyres);
  }

  /* ================= labels & beacons ================= */
  function makeBeacon(color, label){
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.2, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .3, depthWrite: false })); beam.position.y = 30; g.add(beam);
    if (label){ const l = makeLabel(label, '#' + new THREE.Color(color).getHexString()); l.position.y = 9; g.add(l); g.userData.label = l; }
    g.userData.ring = ring; g.userData.beam = beam; scene.add(g); return g;
  }
}
