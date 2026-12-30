// @ts-nocheck — converted from src/legacy/630-AK-road-hazards-landmarks.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_FNS, MAP_DRAWERS, RAISED_TESTS, ST, SURF_FNS, TP, clamp, game, lerp, onHook, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/630-AK-road-hazards-landmarks.js used to run (src/modules/index.ts) */
export const slot = '630-AK-road-hazards-landmarks';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AKX: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, scene, camera, ROADS, parks, stationPark, groundAt, lampHeadMat, paintGeo,
    mergeColored, makePerson, animPerson, SURF, collideBox, wallBounce, seenByCam, focus, peds, env, isTouch, toBus,
    sfxOsc, sfxNoise, blip, dispatchMsg, mergeGeos, addStyle, smokePool, damageCar, PH_CAP, PH_ICON, phPost,
    SL_BLOCK, slSay, slVol, slVoice, slPhoneOn, slRole, slNote, slRaise, FLOOD_SPOTS, FL, floodAt, CROWD, SIG,
    pSplashSnd, RX, ABX } = LG;
  provide({ get AKX(){ return AKX; } });
  // ---
  /*@@JS_AK@@*/
  /* ================= group AK: road hazards, Chennai landmarks, and people who react =================
     Road hazards in the old city (Free Roam only; switched off in races, sprints and the drag strip, and with Options >
     Road hazards): potholes (a jolt, a thud, a little shake, a tiny dent if you hit one very fast, a splash when they are
     full of rain water), yellow-and-black speed breakers (they throw you in the air if you are fast; traffic slows down for
     them), cows wandering and sitting on the roads all year (cars wait or steer round; you only nudge them; they moo and
     walk off), two road works (barriers, cones, a digger and a flagman; one lane is shut so traffic squeezes past on the
     other side), and deeper monsoon water on the low streets (group F floods: it slows cars, and throws up big spray).
     Landmarks: Kathipara Junction (a cloverleaf flyover north of the city: four loops climb to the deck), OMR and ECR
     road signs (the IT corridor by Neelam IT Park, the coast road), T. Nagar's crowded shopping street (silk and gold shop
     fronts, vendors, crowds, slow traffic), the Marina promenade (twin-globe lamps, three sculptures) and the Central
     Station name on the maps. People who nearly get hit dive out of the way, then shout and shake a fist, or film you on
     their phones: filmers are witnesses (group B) and their videos turn up on the Macha! feed.
     Potholes and breakers are registered with group AI's bump hook (aiAddBump) when it is there; window.AK_BUMP(x, z)
     gives the bump at any point too. Everything static is merged; repeats are instanced. */
  const AKX = (() => {
    const C0 = scene.children.length;
    const PI = Math.PI, TAU = PI * 2, HQ = GFX_HIGH && !isTouch;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), YA = new THREE.Vector3(0, 1, 0), C1 = new THREE.Color(), EU = new THREE.Euler(0, 0, 0, 'YXZ');
    const HID = new THREE.Matrix4().makeScale(0, 0, 0);
    let sd = 0xA4C4F1; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const AK = { on: store.get('roadRiot.hazards') !== 'off', postT: 40, filmN: 0, crimeFilm: false, bumpCD: 0, near: { city: false } };
    const AIB = typeof LG.aiAddBump === 'function';
    const nightK = () => clamp(game.darkness * 1.5 - 0.15, 0, 1);
    // hazards only in Free Roam, not in any kind of race
    const hazOff = () => !AK.on || game.mode !== 'free' || !!(RX && RX.drag) || !!game.sprint || !!(game.mission && /race|sprint|drag|rally|chase/i.test(String(game.mission.type || '')));

    /* ---------- geometry helpers: quads with colours, merged with typed arrays (no giant spreads) ---------- */
    function GB(){
      const P = [], C = [];
      const B = {
        P, C,
        tri(a, b, c, hex){ C1.setHex(hex); P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) C.push(C1.r, C1.g, C1.b); },
        quad(a, b, c, d, hex){ B.tri(a, b, c, hex); B.tri(a, c, d, hex); },
        // an axis-aligned box (rotated about y by ry round its centre)
        box(cx, cy, cz, w, h, d, hex, ry){
          const s = Math.sin(ry || 0), c = Math.cos(ry || 0), p = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c], hw = w / 2, hh = h / 2, hd = d / 2;
          const v = [p(-hw, -hh, -hd), p(hw, -hh, -hd), p(hw, hh, -hd), p(-hw, hh, -hd), p(-hw, -hh, hd), p(hw, -hh, hd), p(hw, hh, hd), p(-hw, hh, hd)];
          B.quad(v[0], v[1], v[2], v[3], hex); B.quad(v[5], v[4], v[7], v[6], hex); B.quad(v[4], v[0], v[3], v[7], hex); B.quad(v[1], v[5], v[6], v[2], hex); B.quad(v[3], v[2], v[6], v[7], hex);
        },
        geo(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
      };
      return B;
    }
    function akMerge(list){
      let n = 0; const gs = list.map(g => { g = g.index ? g.toNonIndexed() : g; n += g.attributes.position.count; return g; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const g of gs){ pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + g.attributes.position.count) * 3); o += g.attributes.position.count; }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out;
    }
    const colMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    function addStatic(geo, mat, near){ const m = new THREE.Mesh(geo, mat || colMat); m.receiveShadow = true; m.castShadow = GFX_HIGH; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); if (near) NEARS.push({ m, x: near[0], z: near[1], d: near[2] }); return m; }
    const NEARS = [];
    // instanced meshes are culled by their geometry's sphere: make it hold every instance (so off-screen ones cost nothing)
    function fitSphere(im, pts, pad){ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pts){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const g = im.geometry; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + (pad || 5)); im.frustumCulled = true; }   // things only drawn when the camera is within d metres of (x, z)
    // put away instanced beach props, palms and the like that stand where something new is built (y < 12 only)
    function clearArea(test){
      scene.traverse(im => {
        if (!im.isInstancedMesh || im.userData.dynamic || im.userData.crowd || im.userData.ak) return; let ch = false; im.updateMatrixWorld();
        for (let i = 0; i < im.count; i++){ im.getMatrixAt(i, M4); M4.premultiply(im.matrixWorld); V.setFromMatrixPosition(M4); if (V.y < 12 && test(V.x, V.z)){ im.setMatrixAt(i, HID); ch = true; } }
        if (ch) im.instanceMatrix.needsUpdate = true;
      });
    }

    /* ---------- sign boards: one canvas atlas (16 boards of 512 x 128) shared by every AK sign ---------- */
    const SIGNC = document.createElement('canvas'); SIGNC.width = 1024; SIGNC.height = 1024; const sg = SIGNC.getContext('2d'); let signN = 0;
    function signCell(main, sub, bg, fg, ta){
      const i = signN++, x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
      sg.fillStyle = bg; sg.fillRect(x, y, 512, 128); sg.strokeStyle = fg; sg.lineWidth = 5; sg.strokeRect(x + 7, y + 7, 498, 114);
      sg.fillStyle = fg; sg.textAlign = 'center'; sg.textBaseline = 'middle';
      sg.font = `700 ${sub ? 64 : 78}px Teko, "Arial Narrow", sans-serif`; sg.fillText(main, x + 256, y + (sub ? 50 : 68), 480);
      if (sub){ sg.font = '600 30px "Chakra Petch", Arial, sans-serif'; sg.fillText(sub, x + 256, y + 100, 480); }
      if (ta){ sg.font = '600 22px sans-serif'; sg.textAlign = 'right'; sg.fillText(ta, x + 498, y + 22); }
      return [x / 1024, 1 - (y + 128) / 1024, (x + 512) / 1024, 1 - y / 1024];
    }
    const signP = [], signU = [];
    // a board w x h at (x, y, z) facing direction ry (it is seen from both sides)
    function board(cell, x, y, z, ry, w, h){
      const s = Math.sin(ry), c = Math.cos(ry), hw = w / 2, hh = h / 2, P = (u, v) => [x + u * c, y + v, z - u * s];
      for (const flip of [1, -1]){
        const a = P(-hw * flip, -hh), b = P(hw * flip, -hh), cc = P(hw * flip, hh), d = P(-hw * flip, hh), off = [s * 0.03 * flip, 0, c * 0.03 * flip];
        const q = [a, b, cc, a, cc, d].map(p => [p[0] + off[0], p[1], p[2] + off[2]]); for (const p of q) signP.push(...p);
        const [u0, v0, u1, v1] = cell; signU.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      }
    }
    const signTex = new THREE.CanvasTexture(SIGNC); signTex.anisotropy = 4;
    const signMat = new THREE.MeshLambertMaterial({ map: signTex, side: THREE.DoubleSide });

    /* =====================================================================================================
       1. ROAD HAZARDS
       ===================================================================================================== */
    const TN = { c: 240, s0: 0, s1: 160 };   // T. Nagar's shopping street: the road along x at z = 240, from x = 0 to 160
    const onTN = (x, z, pad) => Math.abs(z - TN.c) < 13 + (pad || 0) && x > TN.s0 - 10 - (pad || 0) && x < TN.s1 + 10 + (pad || 0);
    const WORKS = [{ axis: 'z', c: -240, s0: 134, s1: 156, dir: 1 }, { axis: 'x', c: 160, s0: -306, s1: -284, dir: -1 }];
    const xzOf = (axis, c, s, lat) => axis === 'z' ? [c + lat, s] : [s, c + lat];
    const zebraNear = (axis, c, s) => ABX.CROSS.some(X => X.ax === axis && X.c === c && Math.abs(X.s - s) < 9);
    const floodNear = (x, z, r) => FLOOD_SPOTS.some(F => Math.abs(F.x - x) < F.hl + r && Math.abs(F.z - z) < F.hl + r);
    const worksNear = (axis, c, s, r) => WORKS.some(W => W.axis === axis && W.c === c && s > W.s0 - 16 - r && s < W.s1 + r);
    const sigAt = (x, z) => SIG.list.some(S => Math.hypot(S.x - x, S.z - z) < 40);

    // ---- speed breakers: mid-block, never next to traffic lights, crossings, floods or the road works ----
    const BRK = [], brkBy = {};
    for (let tries = 0; BRK.length < 16 && tries < 400; tries++){
      const axis = rnd() < .5 ? 'z' : 'x', c = ROADS[1 + Math.floor(rnd() * 11)], k = Math.floor(rnd() * 12), r0 = ROADS[k], s = r0 + (rnd() < .5 ? 24 : 56);
      const [x, z] = xzOf(axis, c, s, 0);
      if (zebraNear(axis, c, s) || floodNear(x, z, 6) || worksNear(axis, c, s, 10) || onTN(x, z, 20) || sigAt(x, z) && rnd() < 0.7) continue;
      if (BRK.some(B => B.axis === axis && B.c === c && Math.abs(B.s - s) < 70)) continue;
      const B = { axis, c, s, x, z, cd: 0 }; BRK.push(B); (brkBy[axis + c] || (brkBy[axis + c] = [])).push(B);
    }
    // ---- potholes: in the lanes, never on a breaker, a crossing or in a junction ----
    const HOLES = [], holeGrid = new Map(), HG = 20, hKey = (i, j) => i * 1000 + j;
    for (let tries = 0; HOLES.length < (HQ ? 95 : 70) && tries < 900; tries++){
      const axis = rnd() < .5 ? 'z' : 'x', c = ROADS[Math.floor(rnd() * 13)], k = Math.floor(rnd() * 12), r0 = ROADS[k], s = r0 + (rnd() < .5 ? rr(17, 31) : rr(49, 63)), lat = (rnd() < .5 ? -1 : 1) * rr(2.2, 7);
      const [x, z] = xzOf(axis, c, s, lat), r = rr(0.55, 1.25);
      if (zebraNear(axis, c, s) || worksNear(axis, c, s, 4) || onTN(x, z, 4) || BRK.some(B => B.axis === axis && B.c === c && Math.abs(B.s - s) < 6)) continue;
      if (HOLES.some(H => Math.hypot(H.x - x, H.z - z) < 7)) continue;
      const H = { x, z, r, cd: 0, ry: rnd() * TAU, i: HOLES.length }; HOLES.push(H);
      const key = hKey(Math.floor((x + 500) / HG), Math.floor((z + 500) / HG)); (holeGrid.get(key) || holeGrid.set(key, []).get(key)).push(H);
    }
    function holeAt(x, z){
      const i = Math.floor((x + 500) / HG), j = Math.floor((z + 500) / HG);
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){ const L = holeGrid.get(hKey(a, b)); if (L) for (const H of L){ const d = Math.hypot(x - H.x, z - H.z); if (d < H.r) return H; } }
      return null;
    }
    const brkAt = (x, z) => { for (const B of BRK){ const along = B.axis === 'z' ? z - B.s : x - B.s, lat = B.axis === 'z' ? x - B.c : z - B.c; if (Math.abs(along) < 1.2 && Math.abs(lat) < 8.9) return B; } return null; };
    // the bump (0..1) a wheel feels at (x, z): potholes and breakers
    const bumpAt = (x, z) => { if (hazOff() || Math.abs(x) > 500 || Math.abs(z) > 500) return 0; const H = holeAt(x, z); if (H) return 0.7; const B = brkAt(x, z); if (B){ const a = B.axis === 'z' ? z - B.s : x - B.s; return 1 - (a / 1.2) * (a / 1.2); } return 0; };
    window.AK_BUMP = (x, z) => bumpAt(x, z);
    if (AIB) LG.aiAddBump((x, z) => bumpAt(x, z));

    // ---- pothole look: a crumbly dark crater; in the rain a water disc that mirrors the sky sits in it ----
    const holeTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.translate(64, 64); g.beginPath(); for (let k = 0; k <= 24; k++){ const a = k / 24 * TAU, r = 50 + Math.sin(a * 3 + 1) * 6 + Math.sin(a * 7) * 4 + (Math.random() - .5) * 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
      g.fillStyle = '#6a665e'; g.fill(); g.scale(0.82, 0.82); g.fillStyle = '#211f1d'; g.fill(); g.scale(0.75, 0.75); g.fillStyle = '#121110'; g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
      for (let n = 0; n < 40; n++){ const a = Math.random() * TAU, r = 30 + Math.random() * 30; g.fillStyle = Math.random() < .5 ? 'rgba(150,145,135,.8)' : 'rgba(30,28,26,.9)'; g.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + Math.random() * 4, 2 + Math.random() * 4); }
      const t = new THREE.CanvasTexture(c); return t;
    })();
    const discTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 14, 32, 32, 25); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const flatGeo = new THREE.PlaneGeometry(2, 2); flatGeo.rotateX(-PI / 2);
    const holeIM = new THREE.InstancedMesh(flatGeo, new THREE.MeshLambertMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), HOLES.length);
    const wetIM = new THREE.InstancedMesh(flatGeo, new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: true }), HOLES.length);
    for (const H of HOLES){ Q.setFromAxisAngle(YA, H.ry); M4.compose(V.set(H.x, 0.035, H.z), Q, S3.set(H.r * 1.15, 1, H.r * 1.15)); holeIM.setMatrixAt(H.i, M4); M4.compose(V.set(H.x, 0.04, H.z), Q, S3.set(H.r * 0.8, 1, H.r * 0.8)); wetIM.setMatrixAt(H.i, M4); }
    for (const im of [holeIM, wetIM]){ im.receiveShadow = true; im.userData.ak = true; im.renderOrder = 1; scene.add(im); }
    { const g2 = flatGeo.clone(); wetIM.geometry = g2; const pts = HOLES.map(H => [H.x, H.z]); fitSphere(holeIM, pts, 3); fitSphere(wetIM, pts, 3); }
    wetIM.visible = false;

    // ---- breakers: a rounded hump painted in yellow and black stripes, and a yellow warning sign each side ----
    const brkTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const g = c.getContext('2d'); for (let i = 0; i < 16; i++){ g.fillStyle = i % 2 ? '#1c1a18' : '#f2c21a'; g.fillRect(i * 16, 0, 16, 16); } g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * 256, Math.random() * 16, 3, 2); return new THREE.CanvasTexture(c); })();
    const humpGeo = (() => {
      const P = [], U = [], N = 10; for (let k = 0; k < N; k++){ const z0 = -0.5 + k / N, z1 = z0 + 1 / N, y = z => 0.13 * Math.pow(Math.max(0, 1 - 4 * z * z), 0.7);
        const q = [[-0.5, y(z0), z0, 0, k / N], [0.5, y(z0), z0, 1, k / N], [0.5, y(z1), z1, 1, (k + 1) / N], [-0.5, y(z1), z1, 0, (k + 1) / N]];
        for (const i of [0, 2, 1, 0, 3, 2]){ P.push(q[i][0], q[i][1], q[i][2]); U.push(q[i][3], q[i][4]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
    })();
    const brkIM = new THREE.InstancedMesh(humpGeo, new THREE.MeshLambertMaterial({ map: brkTex }), Math.max(1, BRK.length));
    BRK.forEach((B, i) => { Q.setFromAxisAngle(YA, B.axis === 'z' ? 0 : PI / 2); M4.compose(V.set(B.x, 0.01, B.z), Q, S3.set(17.6, 1, 2.4)); brkIM.setMatrixAt(i, M4); });
    fitSphere(brkIM, BRK.map(B => [B.x, B.z]), 12); brkIM.receiveShadow = true; brkIM.userData.ak = true; scene.add(brkIM);
    {
      // warning signs: a yellow diamond with a bump drawn on it, on a pole at the kerb before each breaker
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.translate(64, 64); g.rotate(PI / 4); g.fillStyle = '#1a1410'; g.fillRect(-44, -44, 88, 88); g.fillStyle = '#ffcc1a'; g.fillRect(-39, -39, 78, 78); g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(30, 78); g.quadraticCurveTo(64, 38, 98, 78); g.closePath(); g.fill(); g.fillRect(28, 78, 72, 5);
      const geo = new THREE.PlaneGeometry(1.2, 1.2); geo.translate(0, 2.5, 0);
      const pole = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6); pole.translate(0, 1.1, -0.03);
      const n = BRK.length * 2, im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), Math.max(1, n));
      const pm = new THREE.InstancedMesh(pole, new THREE.MeshLambertMaterial({ color: 0x8a8e98 }), Math.max(1, n));
      BRK.forEach((B, i) => [-1, 1].forEach((sd2, k) => {
        const lane = sd2 * 10.2, s = B.s - sd2 * 14, [x, z] = xzOf(B.axis, B.c, s, lane), ry = B.axis === 'z' ? (sd2 > 0 ? 0 : PI) : (sd2 > 0 ? PI / 2 : -PI / 2);
        Q.setFromAxisAngle(YA, ry); M4.compose(V.set(x, 0, z), Q, S3.set(1, 1, 1)); im.setMatrixAt(i * 2 + k, M4); pm.setMatrixAt(i * 2 + k, M4);
      }));
      for (const m of [im, pm]){ fitSphere(m, BRK.map(B => [B.x, B.z]), 20); m.userData.ak = true; scene.add(m); } AK.brkSigns = [im, pm];
    }

    // ---- sounds ----
    function akOut(v){ const o = game.actx.createGain(); o.gain.value = v; toBus(o, 0.05); return o; }
    function thud(k, metal){
      if (!game.actx || game.muted) return; const t = game.actx.currentTime + 0.005, out = akOut(clamp(0.35 + k * 0.5, 0, 1));
      sfxOsc('sine', 95 + Math.random() * 20, t, 0.22, 0.6, out, 0.002, 38); sfxNoise('lowpass', 380, 0.9, t, 0.12, 0.35, out);
      if (metal) { sfxNoise('bandpass', 1500, 3, t + 0.02, 0.09, 0.12 * k, out); sfxOsc('triangle', 210, t + 0.01, 0.12, 0.08 * k, out, 0.002, 160); }
    }
    function splashAt(x, z, n, big){
      for (let k = 0; k < n; k++){
        const p = smokePool[game.smokeIdx++ % smokePool.length], a = Math.random() * TAU, r = Math.random() * (big ? 1.4 : 0.7);
        p.s.position.set(x + Math.cos(a) * r, 0.2 + Math.random() * (big ? 1.4 : 0.6), z + Math.sin(a) * r); p.life = big ? 1.1 : 0.8;
        p.vx = Math.cos(a) * (big ? 4 : 2) + (game.player ? game.player.vx * 0.2 : 0); p.vz = Math.sin(a) * (big ? 4 : 2) + (game.player ? game.player.vz * 0.2 : 0);
        p.s.visible = true; p.s.scale.setScalar(big ? 1.2 + Math.random() * 1.2 : 0.6 + Math.random() * 0.5); p.s.material.rotation = Math.random() * 6.28; p.spinR = (Math.random() - .5) * 2; p.s.material.color.setRGB(0.9, 0.96, 1);
      }
    }

    // ---- the player's car meets a pothole or a breaker ----
    const wetK = () => Math.max(clamp((game.rainI - 0.15) * 2.5, 0, 1), FL.k);
    function wheelPts(){ const sz = game.player.spec.size || [2, 0.6, 4.4], L = sz[2] / 2 - 0.8, W = sz[0] / 2 - 0.2, s = Math.sin(game.player.h), c = Math.cos(game.player.h); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, side]) => [game.player.x + s * L * f + c * W * side, game.player.z + c * L * f - s * W * side]); }
    function hazardsPlayer(dt, speed){
      if (!game.player || game.onFoot || game.inPlane || !game.player.spec || game.player.y - (game.player.gy || 0) > 0.15 || Math.abs(game.player.x) > 497 || Math.abs(game.player.z) > 497) { AK.lastA = null; return; }
      for (const H of HOLES) if (H.cd > 0) H.cd -= dt;
      if (speed > 1.5) for (const [x, z] of wheelPts()){
        const H = holeAt(x, z); if (!H || H.cd > 0) continue; H.cd = 0.5;
        const k = clamp(speed / 22, 0.25, 1.3), wet = wetK();
        if (!AIB){ game.player.vy = Math.max(game.player.vy || 0, 0.35 + k * 0.85); game.shake = Math.max(game.shake, 0.1 + 0.22 * k); game.player.h += (Math.random() - .5) * 0.025 * k; }
        if (AK.bumpCD <= 0){ thud(k, false); AK.bumpCD = 0.12; }
        if (speed > 25) damageCar(game.player, Math.min(0.03, 0.006 + (speed - 25) * 0.0012), x - game.player.x, z - game.player.z);
        if (wet > 0.3){ splashAt(x, z, Math.round(4 + k * 8), speed > 12); if (typeof pSplashSnd === 'function') pSplashSnd(0.5 * k); }
        ST.potholes = (ST.potholes || 0) + 1;
      }
      AK.bumpCD -= dt;
      // breakers: crossing the hump line (the middle of the car passing over it)
      for (const B of BRK){
        if (B.cd > 0) { B.cd -= dt; continue; }
        const along = B.axis === 'z' ? game.player.z - B.s : game.player.x - B.s, lat = B.axis === 'z' ? game.player.x - B.c : game.player.z - B.c;
        if (Math.abs(lat) > 9 || Math.abs(along) > 3) continue;
        const v = Math.abs(B.axis === 'z' ? game.player.vz : game.player.vx); if (Math.abs(along) > 0.6 + v * dt) continue;
        B.cd = 0.8;
        if (v > 12){
          game.player.vy = Math.max(game.player.vy || 0, clamp(1.4 + (v - 12) * 0.17, 0, 5.8)); game.shake = Math.max(game.shake, 0.35); thud(1.2, true);
          if (v > 28) damageCar(game.player, 0.015, 0, -1);
          if (v > 19 && typeof addStyle === 'function') addStyle('BREAKER JUMP', Math.round(40 + (v - 19) * 6));
          ST.breakerJumps = (ST.breakerJumps || 0) + 1;
        } else if (!AIB){ game.player.vy = Math.max(game.player.vy || 0, v > 6 ? 1.1 : 0.45); game.shake = Math.max(game.shake, v > 6 ? 0.18 : 0.06); thud(v > 6 ? 0.7 : 0.35, true); }
        else thud(v > 6 ? 0.7 : 0.35, true);
      }
    }

    // ---- traffic slows for breakers, T. Nagar and deep water ----
    function slowCar(t, f){
      if (t.hit > 0 || t.turn || t.axis === undefined) return;
      if (Math.abs(t.x - f.x) > 240 || Math.abs(t.z - f.z) > 240) return;
      let cap = 1e9;
      const L = brkBy[t.axis + t.c]; if (L) for (const B of L){ const a = (B.s - t.s) * t.dir; if (a > -2.5 && a < 32){ cap = Math.min(cap, 3.2 + Math.max(0, a - 2) * 0.42); if (t.mesh && Math.abs(a) < 1.3) t.mesh.position.y += 0.13 * (1 - (a / 1.3) ** 2); } }
      if (t.axis === 'x' && t.c === TN.c && t.s > TN.s0 - 20 && t.s < TN.s1 + 20) cap = Math.min(cap, 5.5);
      if (FL.k > 0.15){ const w = floodAt(t.x, t.z); if (w > 0.2){ cap = Math.min(cap, 5 + (1 - w) * 6); if (w > 0.4 && Math.random() < 0.15 && Math.abs(t.x - f.x) + Math.abs(t.z - f.z) < 70) splashAt(t.x + (Math.random() - .5) * 2, t.z + (Math.random() - .5) * 2, 1, true); } }
      if (t.speed > cap){ t.speed = Math.max(cap, t.speed - 9 * game.gdt); t.braking = true; }
    }

    /* ---------- 2. cows on the road, all year round: some wander, some sit right in the lane ---------- */
    const NC = HQ ? 5 : 3;
    function cowGeo(sit){
      const L = [], legF = [], b = (w, h, d, x, y, z, c, leg) => { L.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)); legF.push(leg || 0); };
      const g2 = (geo, c) => { L.push(paintGeo(geo, c)); legF.push(0); };
      const by = sit ? 0.55 : 1.08;
      g2(new THREE.CylinderGeometry(0.42, 0.4, 1.7, 10).rotateX(PI / 2).scale(0.92, 0.95, 1).translate(0, by, 0), 0xffffff);
      g2(new THREE.SphereGeometry(0.42, 10, 8).scale(0.92, 0.95, 0.5).translate(0, by, -0.85), 0xffffff);
      g2(new THREE.SphereGeometry(0.3, 8, 6).scale(1, 0.85, 1.2).translate(0, by + 0.4, 0.45), 0xf2f2f2);   // the hump
      b(0.38, 0.4, 0.55, 0, by + 0.38, 1.02, 0xffffff); b(0.32, 0.2, 0.18, 0, by + 0.26, 1.33, 0x6a5650); b(0.4, 0.12, 0.12, 0, by + 0.56, 0.98, 0xffffff);
      for (const sx of [-1, 1]){ g2(new THREE.ConeGeometry(0.055, 0.42, 6).rotateZ(-sx * 0.55).translate(sx * 0.22, by + 0.78, 0.92), 0x5a4a3a); b(0.2, 0.08, 0.1, sx * 0.3, by + 0.5, 0.94, 0xe8dcd0); b(0.06, 0.06, 0.02, sx * 0.15, by + 0.46, 1.3, 0x14100c); }
      g2(new THREE.SphereGeometry(0.06, 6, 4).translate(0, by + 0.05, 0.85), 0xb03028);   // a little red cloth tied on, as in Chennai
      if (sit){ for (const [x, z] of [[-0.42, 0.45], [0.42, 0.45], [-0.42, -0.45], [0.42, -0.45]]) b(0.18, 0.18, 0.62, x, 0.12, z, 0xf0ece4); }
      else for (const [x, z, s] of [[-0.22, 0.55, 1], [0.22, 0.55, -1], [-0.22, -0.55, -1], [0.22, -0.55, 1]]){ b(0.15, 0.78, 0.15, x, 0.39, z, 0xffffff, s); L.push(paintGeo(new THREE.BoxGeometry(0.17, 0.08, 0.17).translate(x, 0.04, z), 0x3a2a20)); legF.push(s); }
      b(0.05, 0.62, 0.05, 0, by - 0.1, -0.88, 0xffffff); b(0.1, 0.16, 0.1, 0, by - 0.45, -0.88, 0x2a2018);   // tail
      const geo = mergeColored(L), n = geo.attributes.position.count, leg = new Float32Array(n); let o = 0; L.forEach((g, i) => { const c = g.attributes.position.count; leg.fill(legF[i], o, o + c); o += c; });
      geo.setAttribute('aLeg', new THREE.BufferAttribute(leg, 1)); return geo;
    }
    const COWU = { value: 0 };
    const cowMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    cowMat.onBeforeCompile = sh => { sh.uniforms.uT = COWU; sh.vertexShader = 'attribute float aLeg;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aLeg != 0.0){ float ph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 1.3; transformed.z += (0.78 - position.y) * sin(uT * 3.2 + ph) * 0.35 * aLeg; }'); };
    cowMat.customProgramCacheKey = () => 'akCow';
    const cowIM = [new THREE.InstancedMesh(cowGeo(false), cowMat, NC), new THREE.InstancedMesh(cowGeo(true), cowMat, NC)];
    const COW_COL = [0xf4efe6, 0xe8d8c0, 0xc8a27a, 0xb8b2aa, 0xf0e6dc, 0x9a7a5a];
    for (const im of cowIM){ for (let i = 0; i < NC; i++){ im.setMatrixAt(i, HID); im.setColorAt(i, C1.setHex(COW_COL[i % COW_COL.length])); } im.frustumCulled = false; im.castShadow = GFX_HIGH && im === cowIM[0]; im.userData.ak = im.userData.dynamic = true; scene.add(im); }
    const COWS = []; for (let i = 0; i < NC; i++) COWS.push({ on: false, i, x: 0, z: 0, y: 0, h: 0, st: 'walk', t: 0, blk: { x: 0, z: 0, h: 0, speed: 0, spec: { size: [1.5, 1.4, 2.9] }, akCow: 1 } });
    function moo(x, z){
      if (!game.actx || game.muted) return; const v = slVol(x, z, 90); if (v < 0.04) return;
      const t = game.actx.currentTime + 0.02, o = game.actx.createOscillator(), fl = game.actx.createBiquadFilter(), g = game.actx.createGain(), base = 135 + Math.random() * 30;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.12, t + 0.3); o.frequency.linearRampToValueAtTime(base * 0.75, t + 1.2);
      fl.type = 'lowpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(950, t + 0.4); fl.frequency.linearRampToValueAtTime(330, t + 1.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(fl); fl.connect(g); toBus(g, 0.2); o.start(t); o.stop(t + 1.4);
    }
    function cowPlace(C, f){
      for (let k = 0; k < 24; k++){
        const axis = Math.random() < .5 ? 'z' : 'x', c = nearestRoad(clamp((axis === 'z' ? f.x : f.z) + (Math.random() - .5) * 360, -480, 480)), s = clamp((axis === 'z' ? f.z : f.x) + (Math.random() - .5) * 340, -470, 470);
        if (Math.abs(s - nearestRoad(s)) < 15 || onTN(...xzOf(axis, c, s, 0), 10) || worksNear(axis, c, s, 12)) continue;
        const lat = (Math.random() < .5 ? -1 : 1) * (Math.random() < .6 ? 4.5 : 2 + Math.random() * 5), [x, z] = xzOf(axis, c, s, lat), d = Math.hypot(x - f.x, z - f.z);
        if (d < 50 || d > 190 || seenByCam(x, z) || COWS.some(o => o !== C && o.on && Math.hypot(o.x - x, o.z - z) < 40)) continue;
        Object.assign(C, { on: true, axis, c, s, lat, x, z, st: Math.random() < 0.55 ? 'sit' : 'walk', t: 15 + Math.random() * 25, dir: Math.random() < .5 ? 1 : -1, mooT: 3 + Math.random() * 8, tl: lat, nudge: 0 });
        C.h = axis === 'z' ? (C.dir > 0 ? 0 : PI) : (C.dir > 0 ? PI / 2 : -PI / 2); C.h += (Math.random() - .5) * 0.6; return;
      }
      C.on = false;
    }
    function cowsStep(dt, f){
      COWU.value = game.time; const off = hazOff() || Math.abs(f.x) > 520 || Math.abs(f.z) > 520;
      for (const C of COWS){
        if (off){ if (C.on){ C.on = false; cowIM[0].setMatrixAt(C.i, HID); cowIM[1].setMatrixAt(C.i, HID); } continue; }
        if (!C.on || Math.hypot(C.x - f.x, C.z - f.z) > 240) cowPlace(C, f);
        if (!C.on){ cowIM[0].setMatrixAt(C.i, HID); cowIM[1].setMatrixAt(C.i, HID); continue; }
        C.t -= dt; C.nudge = Math.max(0, C.nudge - dt);
        if (C.st === 'sit'){ if (C.t <= 0){ C.st = 'walk'; C.t = 12 + Math.random() * 20; } }
        else {
          const sp = C.st === 'leave' ? 1.1 : 0.55; C.s += C.dir * sp * dt;
          if (C.st === 'leave'){ C.lat += (C.tl - C.lat) * Math.min(1, dt * 0.5); if (Math.abs(C.lat - C.tl) < 0.3 && C.t <= 0){ C.st = 'walk'; C.t = 20; } }
          else { C.lat += Math.sin(game.time * 0.3 + C.i) * dt * 0.25; if (C.t <= 0 && Math.abs(C.s - nearestRoad(C.s)) > 15){ C.st = 'sit'; C.t = 18 + Math.random() * 30; } }
          if (Math.abs(C.s) > 470 || Math.abs(C.s - nearestRoad(C.s)) < 11 && C.st !== 'leave') { C.dir *= -1; C.s += C.dir * 0.5; }
          C.lat = clamp(C.lat, -11.5, 11.5);
          const want = (C.axis === 'z' ? (C.dir > 0 ? 0 : PI) : (C.dir > 0 ? PI / 2 : -PI / 2)) + (C.st === 'leave' ? Math.sign(C.tl - C.lat) * C.dir * (C.axis === 'z' ? 1 : -1) * 0.5 : Math.sin(game.time * 0.4 + C.i * 2) * 0.25);
          C.h += wrapA(want - C.h) * Math.min(1, dt * 1.5);
        }
        [C.x, C.z] = xzOf(C.axis, C.c, C.s, C.lat);
        const walking = C.st !== 'sit', im = cowIM[walking ? 0 : 1], other = cowIM[walking ? 1 : 0];
        Q.setFromAxisAngle(YA, C.h + (walking ? 0 : Math.sin(game.time * 0.5 + C.i) * 0.04)); M4.compose(V.set(C.x, walking ? Math.abs(Math.sin(game.time * 3.2 + C.i)) * 0.025 : 0, C.z), Q, S3.set(1, 1, 1)); im.setMatrixAt(C.i, M4); other.setMatrixAt(C.i, HID);
        // on the road: lane cars treat the cow like a parked car (stop, then steer round it)
        if (Math.abs(C.lat) < 8.6){ const B = C.blk; B.x = C.x; B.z = C.z; B.h = C.axis === 'z' ? 0 : PI / 2; SL_BLOCK.push(B); }
        if ((C.mooT -= dt) <= 0){ C.mooT = 9 + Math.random() * 14; if (Math.hypot(C.x - f.x, C.z - f.z) < 45){ moo(C.x, C.z); if (Math.random() < 0.4) slSay(C, 'Mooo!', 1.4, '#ffffff', 2.3); } }
      }
      cowIM[0].instanceMatrix.needsUpdate = cowIM[1].instanceMatrix.needsUpdate = true;
    }
    // a car bumping a cow: the car is eased back (no crash, no damage); the cow moos and gets up and walks off
    COLLIDE_FNS.push((c, r) => {
      if (c.y > 2 || !COWS[0]) return 0;
      for (const C of COWS){ if (!C.on) continue; const dx = c.x - C.x, dz = c.z - C.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
        const d = Math.hypot(dx, dz), m = r * 0.55 + 0.95; if (d >= m || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, vn = c.vx * nx + c.vz * nz; c.x = C.x + nx * m; c.z = C.z + nz * m;
        if (vn < 0){ c.vx -= nx * vn * 1.15; c.vz -= nz * vn * 1.15; c.vx *= 0.9; c.vz *= 0.9; }
        if (c === game.player && C.nudge <= 0){ C.nudge = 2.5; game.shake = Math.max(game.shake, 0.06); moo(C.x, C.z); slSay(C, pick(['MOOO!', 'Moo?!', 'Mooo...']), 1.6, '#ffffff', 2.3);
          if (C.st !== 'leave'){ C.st = 'leave'; C.t = 6; C.tl = (C.lat >= 0 ? 1 : -1) * 11; C.dir = Math.random() < .5 ? 1 : -1; } ST.cowNudges = (ST.cowNudges || 0) + 1; }
      }
      return 0;
    });

    /* ---------- 3. road works: barriers, cones, a digger and a flagman; one lane is shut ---------- */
    const CONES = [], WB = [];
    {
      const B = GB(), cones = [];
      for (const W of WORKS){
        const lsg = W.axis === 'z' ? (W.dir > 0 ? 1 : -1) : (W.dir > 0 ? -1 : 1);   // which side of the centre line the shut lane is (laneOf)
        W.lsg = lsg; W.lane = W.c + lsg * 4.5; W.len = W.s1 - W.s0; const sm = (W.s0 + W.s1) / 2;
        const at = (s, lat) => xzOf(W.axis, W.c, s, lat), ry = W.axis === 'z' ? 0 : PI / 2;
        // orange-and-white water barriers along the inside edge and across both ends
        for (let s = W.s0; s < W.s1 - 0.1; s += 2.05){ const [x, z] = at(s + 1, lsg * 1.9); B.box(x, 0.45, z, W.axis === 'z' ? 0.5 : 2, 0.9, W.axis === 'z' ? 2 : 0.5, Math.round(s / 2.05) % 2 ? 0xf4f0ea : 0xff6a1a); }
        for (const se of [W.s0, W.s1]) for (let l = 2.4; l < 8.5; l += 2.05){ const [x, z] = at(se, lsg * (l + 0.9)); B.box(x, 0.45, z, W.axis === 'z' ? 2 : 0.5, 0.9, W.axis === 'z' ? 0.5 : 2, Math.round(l) % 2 ? 0xff6a1a : 0xf4f0ea); }
        // the dug-up road and a heap of earth
        { const [x, z] = at(sm + 2, lsg * 5.2); B.box(x, 0.02, z, W.axis === 'z' ? 4.5 : 9, 0.04, W.axis === 'z' ? 9 : 4.5, 0x3a2e24); const [hx, hz] = at(W.s1 - 4, lsg * 6.2); const heap = new THREE.SphereGeometry(2.2, 10, 6, 0, TAU, 0, PI / 2).scale(1, 0.55, 1.3).translate(hx, 0, hz); W.heap = heap; }
        // the digger: tracks, a yellow body, a cab, a boom and a bucket reaching into the hole
        { const [dx, dz] = at(sm - 4, lsg * 5.6), r2 = ry + (lsg > 0 ? 0 : PI), s = Math.sin(r2), c = Math.cos(r2), P = (u, y, v) => [dx + u * c + v * s, y, dz - u * s + v * c];
          for (const u of [-1.05, 1.05]){ const p = P(u, 0.45, 0); B.box(p[0], p[1], p[2], 0.6, 0.9, 3.6, 0x24221e, r2); }
          let p = P(0, 1.25, -0.2); B.box(p[0], p[1], p[2], 2.6, 0.8, 3.0, 0xf2b417, r2);
          p = P(-0.55, 2.3, 0.4); B.box(p[0], p[1], p[2], 1.3, 1.4, 1.4, 0xf2b417, r2); p = P(-0.55, 2.4, 0.4); B.box(p[0], p[1], p[2], 1.36, 0.9, 1.2, 0x2a3a4a, r2);
          p = P(0.4, 2.0, -1.3); B.box(p[0], p[1], p[2], 1.8, 0.9, 0.9, 0xe0a810, r2);
          // boom: up and forward, then the arm down into the trench
          const seg = (a, b2, w, col) => { const mx = (a[0] + b2[0]) / 2, my = (a[1] + b2[1]) / 2, mz = (a[2] + b2[2]) / 2, L = Math.hypot(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]), g = new THREE.BoxGeometry(w, w, L);
            g.lookAt(new THREE.Vector3(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2])); g.translate(mx, my, mz); W.parts = W.parts || []; W.parts.push(paintGeo(g, col)); };
          const p0 = P(0.5, 1.8, 1.2), p1 = P(0.5, 4.2, 3.6), p2 = P(0.5, 1.0, 5.6); seg(p0, p1, 0.45, 0xf2b417); seg(p1, p2, 0.36, 0xf2b417);
          const bk = P(0.5, 0.6, 5.9); B.box(bk[0], bk[1], bk[2], 1.0, 0.8, 0.8, 0x3a3a3a, r2); W.dig = { x: dx, z: dz }; }
        // a ROAD WORK board on a stand before the shut lane
        const sIn = W.dir > 0 ? W.s0 : W.s1;
        { const [x, z] = at(sIn - W.dir * 22, lsg * 10.6); board(signCell('ROAD WORK AHEAD', 'one lane only · go slow', '#ff7a1a', '#1a1410'), x, 1.7, z, W.axis === 'z' ? (W.dir > 0 ? 0 : PI) : (W.dir > 0 ? PI / 2 : -PI / 2), 3.2, 0.8); B.box(x, 0.65, z, 0.08, 1.3, 0.08, 0x8a8e98); }
        // cones in a taper: from the kerb out to the barrier line, before the start (traffic comes from s0's side when dir > 0)
        for (let k = 0; k < 7; k++){ const s = sIn - W.dir * (12 - k * 1.8), lat = lsg * (8.2 - k * 0.95); cones.push(at(s, lat)); }
        for (let k = 0; k < 6; k++) cones.push(at(W.s0 + 1 + k * (W.len - 2) / 5, lsg * 8.4));
        // collisions: the shut lane is one solid box (barriers, digger, heap), and the traffic block that makes cars go round
        const a0 = W.s0, a1 = W.s1, l0 = Math.min(lsg * 1.6, lsg * 9.2), l1 = Math.max(lsg * 1.6, lsg * 9.2);
        W.box = W.axis === 'z' ? { x0: W.c + l0, x1: W.c + l1, z0: a0, z1: a1, h: 3 } : { x0: a0, x1: a1, z0: W.c + l0, z1: W.c + l1, h: 3 };
        WB.push(W.box);
        W.blks = [-8, 0, 8, 16].map(o => { const s = sIn + W.dir * o, [x, z] = at(s, lsg * 4.5); return { x, z, h: W.axis === 'z' ? 0 : PI / 2, speed: 0, spec: { size: [4.2, 1.2, 64] }, akWork: 1 }; });
        // the flagman, in an orange vest, waving traffic past
        const fm = makePerson(0xff7a12); fm.traverse(o => { o.castShadow = false; }); const [fx, fz] = at(sIn - W.dir * 4, lsg * 1.0);
        const flag = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5), new THREE.MeshLambertMaterial({ color: 0x5a4030 })); stick.position.y = -0.45; flag.add(stick);
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshLambertMaterial({ color: 0xff2a2a, side: THREE.DoubleSide })); cloth.position.set(0, -0.78, 0.22); cloth.rotation.y = PI / 2; flag.add(cloth);
        const arm = fm.userData.arms[1], hand = arm.userData.knee || arm; hand.add(flag); flag.position.set(0, -0.35, 0); flag.rotation.x = PI;
        fm.position.set(fx, 0, fz); fm.rotation.y = W.axis === 'z' ? (W.dir > 0 ? PI : 0) : (W.dir > 0 ? -PI / 2 : PI / 2); scene.add(fm); W.fm = fm; W.fx = fx; W.fz = fz;
        game.statics.push({ x: fx, z: fz, r: 0.35, perm: true });
      }
      const parts = [B.geo()]; for (const W of WORKS){ parts.push(paintGeo(W.heap, 0x7a5a3a)); if (W.parts) parts.push(...W.parts); }
      const m = addStatic(akMerge(parts)); AK.worksMesh = m;
      // cones you can knock flying
      const cg = new THREE.ConeGeometry(0.22, 0.7, 10).translate(0, 0.35, 0), band = new THREE.CylinderGeometry(0.135, 0.165, 0.12, 10).translate(0, 0.38, 0), base = new THREE.BoxGeometry(0.5, 0.05, 0.5).translate(0, 0.025, 0);
      const coneIM = new THREE.InstancedMesh(mergeColored([paintGeo(cg, 0xff5a10), paintGeo(band, 0xffffff), paintGeo(base, 0x222222)]), new THREE.MeshLambertMaterial({ vertexColors: true }), cones.length);
      cones.forEach(([x, z], i) => CONES.push({ i, x0: x, z0: z, x, z, y: 0, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, hit: 0 }));
      fitSphere(coneIM, cones, 25); coneIM.userData.ak = coneIM.userData.dynamic = true; scene.add(coneIM); AK.coneIM = coneIM; AK.coneDirty = true;
    }
    COLLIDE_FNS.push((c, r) => { if (AK.worksOff || c.y > 3) return 0; let hit = 0; for (const B of WB){ if (c.x < B.x0 - r - 1 || c.x > B.x1 + r + 1 || c.z < B.z0 - r - 1 || c.z > B.z1 + r + 1) continue; hit = Math.max(hit, collideBox(c, B, r)); } return hit; });
    function worksStep(dt, f, speed){
      const off = hazOff(); AK.worksOff = off;
      const vis = !off && Math.abs(f.x - (-80)) < 900;
      AK.worksMesh.visible = AK.coneIM.visible = vis;
      for (const W of WORKS){
        const d = Math.hypot(W.fx - f.x, W.fz - f.z); W.fm.visible = vis && d < 160;
        if (off || d > 260) continue;
        for (const b of W.blks) SL_BLOCK.push(b);
        if (W.fm.visible){ W.ph = (W.ph || 0) + dt * 2.2; animPerson(W.fm, W.ph, 0, true); const a = W.fm.userData.arms[1]; a.rotation.z = 1.9 + Math.sin(W.ph * 1.6) * 0.7; }
      }
      // cones: a car that touches one sends it tumbling; they are put back when nobody is looking
      let dirty = AK.coneDirty; AK.coneDirty = false;
      for (const K of CONES){
        if (!off && game.player && !game.onFoot && K.hit <= 0 && Math.abs(game.player.x - K.x) < 2.6 && Math.abs(game.player.z - K.z) < 2.6 && Math.hypot(game.player.x - K.x, game.player.z - K.z) < 1.9 && speed > 1.5){
          const v = Math.max(speed, 4); K.vx = game.player.vx * 0.9 + (K.x - game.player.x) * 2; K.vz = game.player.vz * 0.9 + (K.z - game.player.z) * 2; K.vy = 2 + v * 0.12; K.hit = 20; blip(520, .05, 'triangle'); ST.conesHit = (ST.conesHit || 0) + 1;
        }
        if (K.hit > 0){
          K.hit -= dt; dirty = true;
          if (K.y > 0 || K.vy > 0){ K.vy -= 18 * dt; K.y = Math.max(0, K.y + K.vy * dt); K.rx += dt * 9; K.x += K.vx * dt; K.z += K.vz * dt; if (K.y <= 0){ K.vy = Math.abs(K.vy) > 3 ? -K.vy * 0.3 : 0; K.vx *= 0.6; K.vz *= 0.6; } }
          else { K.vx *= Math.exp(-4 * dt); K.vz *= Math.exp(-4 * dt); K.x += K.vx * dt; K.z += K.vz * dt; K.rx = PI / 2; }
          if (K.hit <= 0){ if (seenByCam(K.x0, K.z0) && Math.hypot(f.x - K.x0, f.z - K.z0) < 120) K.hit = 3; else Object.assign(K, { x: K.x0, z: K.z0, y: 0, rx: 0, vx: 0, vz: 0, vy: 0 }); }
        }
      }
      if (dirty){ for (const K of CONES){ EU.set(K.rx, Math.atan2(K.vx, K.vz) || 0, 0); Q.setFromEuler(EU); M4.compose(V.set(K.x, K.y + (K.rx ? 0.2 : 0), K.z), Q, S3.set(1, 1, 1)); AK.coneIM.setMatrixAt(K.i, M4); } AK.coneIM.instanceMatrix.needsUpdate = true; }
    }

    /* ---------- 4. monsoon water on the low streets is deeper: it slows cars and throws up big spray ---------- */
    const DEEP = { mu: 0.62, roll: 2.4, name: 'flood', bump: 0.15 };
    SURF_FNS.push((x, z) => { if (FL.k < 0.2 || Math.abs(x) > 500 || Math.abs(z) > 500) return undefined; return floodAt(x, z) > 0.35 ? DEEP : undefined; });
    function floodSpray(dt, speed){
      if (!game.player || game.onFoot || FL.k < 0.15 || game.player.y - (game.player.gy || 0) > 0.3) return;
      const w = floodAt(game.player.x, game.player.z); if (w < 0.25 || speed < 5) return;
      AK.sprayAcc = (AK.sprayAcc || 0) + dt * speed * w * 0.9;
      const sz = game.player.spec.size || [2, 0.6, 4.4], s = Math.sin(game.player.h), c = Math.cos(game.player.h), L = sz[2] / 2 - 0.6, Wd = sz[0] / 2 + 0.2;
      while (AK.sprayAcc > 1){ AK.sprayAcc--; const side = Math.random() < .5 ? 1 : -1, x = game.player.x + s * L + c * Wd * side, z = game.player.z + c * L - s * Wd * side;
        const p = smokePool[game.smokeIdx++ % smokePool.length]; p.s.position.set(x, 0.4 + Math.random() * 0.9, z); p.life = 1.0; p.vx = c * side * (2 + speed * 0.12) + game.player.vx * 0.35; p.vz = -s * side * (2 + speed * 0.12) + game.player.vz * 0.35;
        p.s.visible = true; p.s.scale.setScalar(1 + Math.random() * 1.6 * Math.min(1, speed / 25)); p.s.material.rotation = Math.random() * 6.28; p.spinR = (Math.random() - .5) * 2; p.s.material.color.setRGB(0.88, 0.95, 1); }
    }

    /* =====================================================================================================
       LANDMARKS
       ===================================================================================================== */
    /* ---------- Kathipara Junction: a cloverleaf north of the city, between the x = 320 and x = 480 streets ----------
       A flyover runs north-south along x = 400 (deck 7 m up over the cross road), a ground road crosses under it at z = -690,
       and four loops (one in each corner) climb 270 degrees from the cross road up to the deck. */
    const KJ = { x: 400, z: -690, H: 7, dw: 6, open: 45, rampEnd: 130, R: 22, lw: 3.5, off: 31 };
    const LOOPS = [];
    for (const sx of [-1, 1]) for (const sz2 of [-1, 1]){
      const cx = KJ.x + KJ.off * sx, cz = KJ.z + KJ.off * sz2, aG = Math.atan2(-sz2, 0), aF = Math.atan2(0, -sx), short = wrapA(aF - aG), dirA = -Math.sign(short);
      LOOPS.push({ sx, sz: sz2, cx, cz, aG, aF, dirA, span: TAU - Math.abs(short) });
    }
    const kss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    const deckH = dz => { const a = Math.abs(dz); return a <= KJ.open ? KJ.H : KJ.H * kss((KJ.rampEnd - a) / (KJ.rampEnd - KJ.open)); };
    // where on a loop a point is: u = 0 at the cross road, 1 at the deck (outside 0..1 it isn't on the loop)
    function loopU(L, x, z){ let a = (Math.atan2(z - L.cz, x - L.cx) - L.aG) * L.dirA; a = ((a % TAU) + TAU) % TAU; if (a > TAU - 0.35) a -= TAU; return a / L.span; }
    const loopH = u => KJ.H * kss(u);
    const KB = { x0: KJ.x - 58, x1: KJ.x + 58, z0: KJ.z - KJ.rampEnd - 1, z1: KJ.z + KJ.rampEnd + 1 };
    const inKB = (x, z) => x > KB.x0 && x < KB.x1 && z > KB.z0 && z < KB.z1;
    // every surface above the ground at (x, z): [height, kind] (kind 0 deck, 1..4 loop)
    function kSurfs(x, z, out){
      out.length = 0; const dx = x - KJ.x, dz = z - KJ.z;
      if (Math.abs(dx) <= KJ.dw + 0.05 && Math.abs(dz) <= KJ.rampEnd){ out.push(deckH(dz)); }
      const L = LOOPS[(dx >= 0 ? 2 : 0) + (dz >= 0 ? 1 : 0)];
      const d = Math.hypot(x - L.cx, z - L.cz); if (Math.abs(d - KJ.R) <= KJ.lw + 0.05){ const u = loopU(L, x, z); if (u >= -0.04 && u <= 1.1) out.push(loopH(u)); }
      return out;
    }
    const KS = [];
    function kGround(x, z, y){
      kSurfs(x, z, KS); let best = 0;
      for (const h of KS) if (h > best && (y === undefined || y > h - 1.6)) best = h;
      return best;
    }
    RAISED_TESTS.push(inKB);
    GROUND_FNS.unshift((x, z, y) => inKB(x, z) ? kGround(x, z, y) : undefined);
    // my ground roads (as SURF road, so the grass doesn't slow you)
    const KROADS = [[KJ.x - 80, KJ.z - 7.5, KJ.x + 80, KJ.z + 7.5], [KJ.x - 6.5, -873, KJ.x + 6.5, KJ.z - KJ.rampEnd + 2], [KJ.x - 6.5, KJ.z + KJ.rampEnd - 2, KJ.x + 6.5, -520], [KJ.x - 80, -534, KJ.x + 80, -522]];
    const onKRoad = (x, z) => KROADS.some(R => x > R[0] && x < R[2] && z > R[1] && z < R[3]);
    SURF_FNS.unshift((x, z) => { if (x < KJ.x - 82 || x > KJ.x + 82 || z < -875 || z > -518) return undefined; if (onKRoad(x, z)) return SURF.road; if (inKB(x, z) && kSurfs(x, z, KS).length) return SURF.road; return undefined; });
    // walls: parapets keep you on top (the deck and the loops are one shape, so you can drive from one onto the other);
    // below, the low parts of the ramps are solid, the high parts you can drive under (round the pillars)
    const PILLARS = [];
    function kInside(x, z){
      const dx = x - KJ.x, dz = z - KJ.z;
      if (Math.abs(dx) <= KJ.dw + 0.05 && Math.abs(dz) <= KJ.rampEnd) return true;
      const L = LOOPS[(dx >= 0 ? 2 : 0) + (dz >= 0 ? 1 : 0)], d = Math.hypot(x - L.cx, z - L.cz);
      if (Math.abs(d - KJ.R) <= KJ.lw + 0.05){ const u = loopU(L, x, z); if (u >= -0.04 && u <= 1.1) return true; }
      return false;
    }
    COLLIDE_FNS.push((c, r) => {
      if (!inKB(c.x, c.z) && !(c.x > KB.x0 - 3 && c.x < KB.x1 + 3 && c.z > KB.z0 - 3 && c.z < KB.z1 + 3)) return 0;
      let hit = 0; const m = r * 0.5;
      for (const P of PILLARS){ const dx = c.x - P.x, dz = c.z - P.z; if (Math.abs(dx) > r + P.r || Math.abs(dz) > r + P.r || c.y > P.h) continue; const d = Math.hypot(dx, dz), mm = r * 0.8 + P.r; if (d < mm && d > 1e-4){ c.x = P.x + dx / d * mm; c.z = P.z + dz / d * mm; hit = Math.max(hit, wallBounce(c, dx / d, dz / d)); } }
      if (c.y > 1.1){
        // up on the structure: stay inside it
        if (!kInside(c.x, c.z)){
          const dx = c.x - KJ.x, dz = c.z - KJ.z, L = LOOPS[(dx >= 0 ? 2 : 0) + (dz >= 0 ? 1 : 0)];
          let bx = null, bz = null, bd = 1e9, nx = 0, nz = 0, bh = 0;
          if (Math.abs(dz) <= KJ.rampEnd){ const lim = KJ.dw - m, px = KJ.x + clamp(dx, -lim, lim), dd = Math.abs(c.x - px); if (dd < bd){ bd = dd; bx = px; bz = c.z; nx = -Math.sign(dx); nz = 0; bh = deckH(dz); } }
          const ld = Math.hypot(c.x - L.cx, c.z - L.cz) || 1, u = loopU(L, c.x, c.z);
          if (u >= -0.04 && u <= 1.1){ const lim = KJ.lw - m, rr2 = clamp(ld, KJ.R - lim, KJ.R + lim), dd = Math.abs(ld - rr2); if (dd < bd){ bd = dd; bx = L.cx + (c.x - L.cx) / ld * rr2; bz = L.cz + (c.z - L.cz) / ld * rr2; const sgn = ld > rr2 ? -1 : 1; nx = (c.x - L.cx) / ld * sgn; nz = (c.z - L.cz) / ld * sgn; bh = loopH(u); }
          else if (u > 1.08 && u < 1.5 && Math.abs(ld - KJ.R) < KJ.lw + 1){   // the loop's far end is a wall
            const a = L.aG + L.dirA * 1.08 * L.span, ex = L.cx + Math.cos(a) * ld, ez = L.cz + Math.sin(a) * ld, dd = Math.hypot(c.x - ex, c.z - ez); if (dd < bd && dd > 1e-4){ bd = dd; bx = ex; bz = ez; nx = (ex - c.x) / dd; nz = (ez - c.z) / dd; bh = KJ.H; } } }
          if (bx !== null && bd < 3.5 && c.y > bh - 1.0 && bh > 0.9){ c.x = bx; c.z = bz; hit = Math.max(hit, wallBounce(c, nx, nz)); }
        }
      } else {
        // on the ground beside a ramp's low (solid) part: it is a wall
        kSurfs(c.x, c.z, KS);
        for (const h of KS) if (h > 0.5 && c.y < h - 1.4 && h < 3.6){
          const dx = c.x - KJ.x, dz = c.z - KJ.z;
          if (Math.abs(dx) <= KJ.dw + 0.05 && Math.abs(dz) <= KJ.rampEnd && Math.abs(deckH(dz) - h) < 0.01){ const sg2 = Math.sign(dx) || 1; c.x = KJ.x + sg2 * (KJ.dw + 0.1 + r * 0.6); hit = Math.max(hit, wallBounce(c, sg2, 0)); }
          else { const L = LOOPS[(dx >= 0 ? 2 : 0) + (dz >= 0 ? 1 : 0)], ld = Math.hypot(c.x - L.cx, c.z - L.cz) || 1, out = ld > KJ.R ? 1 : -1, rr2 = KJ.R + out * (KJ.lw + 0.1 + r * 0.6); c.x = L.cx + (c.x - L.cx) / ld * rr2; c.z = L.cz + (c.z - L.cz) / ld * rr2; hit = Math.max(hit, wallBounce(c, (c.x - L.cx) / ld * out, (c.z - L.cz) / ld * out)); }
          break;
        }
      }
      c.gy = Math.max(0, groundAt(c.x, c.z, c.y));
      return hit;
    });
    // the look: concrete decks and loops with parapets, pillars, lane lines, ground roads, signs
    {
      const B = GB(), CON = 0xb8b4aa, SIDE = 0xa29e94, ASP = 0x45464a, PAR = 0xd8d4ca, WHITE = 0xe8e8e0, YEL = 0xf2c14e, Y0 = 0.035;
      // ground roads: asphalt, edge lines and a dashed centre line
      const flat = (x0, z0, x1, z1, y, col) => B.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col);
      flat(KJ.x - 71, KJ.z - 7.5, KJ.x + 71, KJ.z + 7.5, Y0, ASP);
      flat(KJ.x - 6.5, -871, KJ.x + 6.5, KJ.z - KJ.rampEnd + 1, Y0, ASP); flat(KJ.x - 6.5, KJ.z + KJ.rampEnd - 1, KJ.x + 6.5, -522, Y0, ASP);
      flat(329, -534, 471, -522, Y0, ASP);
      for (let x = KJ.x - 68; x < KJ.x + 68; x += 6) flat(x, KJ.z - 0.12, x + 3, KJ.z + 0.12, Y0 + 0.01, YEL);
      for (let x = 332; x < 468; x += 6) flat(x, -528.12, x + 3, -527.88, Y0 + 0.01, YEL);
      for (const z of [KJ.z - 6.8, KJ.z + 6.8]) flat(KJ.x - 71, z - 0.1, KJ.x + 71, z + 0.1, Y0 + 0.01, WHITE);
      for (const [a, b] of [[-868, KJ.z - KJ.rampEnd], [KJ.z + KJ.rampEnd, -525]]) for (let z = a; z < b - 3; z += 6) flat(KJ.x - 0.12, z, KJ.x + 0.12, z + 3, Y0 + 0.01, YEL);
      // the flyover: a solid ramp up each side, an open deck on pillars over the cross road
      const st = 2;
      for (let z = -KJ.rampEnd; z < KJ.rampEnd - 0.01; z += st){
        const z2 = z + st, h1 = deckH(z), h2 = deckH(z2), Z1 = KJ.z + z, Z2 = KJ.z + z2, X0 = KJ.x - KJ.dw, X1 = KJ.x + KJ.dw, open = Math.abs(z) < KJ.open && Math.abs(z2) <= KJ.open;
        B.quad([X0, h1, Z1], [X1, h1, Z1], [X1, h2, Z2], [X0, h2, Z2], ASP);
        for (const X of [X0, X1]){ const b1 = open ? h1 - 1.3 : 0, b2 = open ? h2 - 1.3 : 0; B.quad([X, b1, Z1], [X, h1, Z1], [X, h2, Z2], [X, b2, Z2], SIDE); }
        if (open) B.quad([X0, h1 - 1.3, Z1], [X1, h1 - 1.3, Z1], [X1, h2 - 1.3, Z2], [X0, h2 - 1.3, Z2], CON);
        // parapets, with gaps where the loops join (dz 18..44 on each side)
        const az = Math.abs(z + 1);
        if (h1 > 0.4 && !(az > 25 && az < 37)) for (const sx of [-1, 1]){ const X = KJ.x + sx * (KJ.dw - 0.18); B.box(X, (h1 + h2) / 2 + 0.42, KJ.z + z + 1, 0.35, 0.84, st, PAR); }
        // lane line
        if (Math.round(z / st) % 3 === 0) B.quad([KJ.x - 0.1, h1 + 0.02, Z1], [KJ.x + 0.1, h1 + 0.02, Z1], [KJ.x + 0.1, h2 + 0.02, Z2], [KJ.x - 0.1, h2 + 0.02, Z2], WHITE);
      }
      for (const z of [-KJ.open, KJ.open]) B.quad([KJ.x - KJ.dw, 0, KJ.z + z], [KJ.x + KJ.dw, 0, KJ.z + z], [KJ.x + KJ.dw, KJ.H - 1.3, KJ.z + z], [KJ.x - KJ.dw, KJ.H - 1.3, KJ.z + z], SIDE);
      for (const z of [-34, -17, 17, 34]) PILLARS.push({ x: KJ.x, z: KJ.z + z, r: 1.1, h: KJ.H - 1.3 });
      // the loops
      for (const L of LOOPS){
        const N = 80, u0 = -0.04, u1 = 1.08;
        const pt = (u, rad) => { const a = L.aG + L.dirA * u * L.span; return [L.cx + Math.cos(a) * rad, L.cz + Math.sin(a) * rad]; };
        for (let k = 0; k < N; k++){
          const ua = u0 + (u1 - u0) * k / N, ub = u0 + (u1 - u0) * (k + 1) / N, ha = loopH(ua), hb = loopH(ub);
          const ia = pt(ua, KJ.R - KJ.lw), oa = pt(ua, KJ.R + KJ.lw), ib = pt(ub, KJ.R - KJ.lw), ob = pt(ub, KJ.R + KJ.lw);
          B.quad([ia[0], ha + 0.04, ia[1]], [oa[0], ha + 0.04, oa[1]], [ob[0], hb + 0.04, ob[1]], [ib[0], hb + 0.04, ib[1]], ASP);
          const ba = ha > 1.2 ? ha - 1.1 : 0, bb = hb > 1.2 ? hb - 1.1 : 0;
          if (ha > 0.1){ for (const [p, q] of [[ia, ib], [oa, ob]]) B.quad([p[0], ba, p[1]], [p[0], ha + 0.04, p[1]], [q[0], hb + 0.04, q[1]], [q[0], bb, q[1]], SIDE);
            if (ba > 0) B.quad([ia[0], ba, ia[1]], [oa[0], ba, oa[1]], [ob[0], bb, ob[1]], [ib[0], bb, ib[1]], CON); }
          // parapets: inner all the way up, outer except where it meets the cross road and the deck
          const um = (ua + ub) / 2;
          if (ha > 0.35 || um > 0.1) for (const [side, ok] of [[-1, um > 0.08], [1, um > 0.12 && um < 0.86]]) if (ok){
            const pa = pt(ua, KJ.R + side * (KJ.lw - 0.18)), pb = pt(ub, KJ.R + side * (KJ.lw - 0.18));
            B.quad([pa[0], ha + 0.04, pa[1]], [pb[0], hb + 0.04, pb[1]], [pb[0], hb + 0.88, pb[1]], [pa[0], ha + 0.88, pa[1]], PAR); }
          if (k === N - 1){ const pa = pt(ub, KJ.R - KJ.lw), pb = pt(ub, KJ.R + KJ.lw); B.quad([pa[0], hb + 0.04, pa[1]], [pb[0], hb + 0.04, pb[1]], [pb[0], hb + 0.88, pb[1]], [pa[0], hb + 0.88, pa[1]], PAR); }
          if (k % 4 === 0){ const ca = pt(ua, KJ.R), cb = pt(ub, KJ.R); B.quad([ca[0] - 0.1, ha + 0.06, ca[1]], [ca[0] + 0.1, ha + 0.06, ca[1]], [cb[0] + 0.1, hb + 0.06, cb[1]], [cb[0] - 0.1, hb + 0.06, cb[1]], WHITE); }
          if (k % 10 === 5 && ha > 3.6){ const p = pt(ua, KJ.R); PILLARS.push({ x: p[0], z: p[1], r: 0.7, h: ha - 1.1 }); }
        }
      }
      const pillarGeos = PILLARS.map(P => paintGeo(new THREE.CylinderGeometry(P.r, P.r * 1.1, P.h, 10).translate(P.x, P.h / 2, P.z), 0xa8a49c));
      // gantries over the flyover's two ramps, and a big name board on the deck
      const gantry = (z, ry, cell) => { for (const sx of [-1, 1]) B.box(KJ.x + sx * (KJ.dw + 1.2), 3.6, z, 0.35, 7.2, 0.35, 0x6a7078); B.box(KJ.x, 7.1, z, 2 * KJ.dw + 2.8, 0.3, 0.3, 0x6a7078); board(cell, KJ.x, 6, z + (ry ? 0.25 : -0.25), ry, 9, 2.25); };
      const kCell = signCell('KATHIPARA FLYOVER', 'Guindy ↑  ·  loops to the cross road', '#17804a', '#ffffff', 'கத்திப்பாரா');
      gantry(-860, 0, kCell); gantry(-546, PI, kCell);
      PILLARS.push({ x: KJ.x - KJ.dw - 1.2, z: -860, r: 0.3, h: 7 }, { x: KJ.x + KJ.dw + 1.2, z: -860, r: 0.3, h: 7 }, { x: KJ.x - KJ.dw - 1.2, z: -546, r: 0.3, h: 7 }, { x: KJ.x + KJ.dw + 1.2, z: -546, r: 0.3, h: 7 });
      const jCell = signCell('KATHIPARA JUNCTION', 'cloverleaf · drive up the loops!', '#1f5fae', '#ffffff');
      for (const sx of [-1, 1]){ const x = KJ.x + sx * 62, z = KJ.z - 12; B.box(x, 2, z, 0.25, 4, 0.25, 0x6a7078); board(jCell, x, 4.4, z, sx > 0 ? -PI / 2 : PI / 2, 6.4, 1.6); PILLARS.push({ x, z, r: 0.3, h: 4 }); }
      const m = addStatic(akMerge([B.geo(), ...pillarGeos]), null, [KJ.x, KJ.z, 900]); AK.kMesh = m;
      // clear palms and lamps off the new roads and out from under the loops
      clearArea((x, z) => onKRoad(x, z) || inKB(x, z) && (kSurfs(x, z, KS).length || Math.abs(x - KJ.x) < 10));
      for (const L of LOOPS) EXTRA_SPOTS.push({ x: KJ.x + L.sx * 40, z: KJ.z + L.sz * 3.5, h: L.sz > 0 ? (L.sx > 0 ? -PI / 2 : PI / 2) : (L.sx > 0 ? -PI / 2 : PI / 2), area: 'Kathipara Junction' });
      EXTRA_SPOTS.push({ x: KJ.x + 3, z: -850, h: 0, area: 'Kathipara Junction' });
    }
    AREAS.push({ name: 'Kathipara Junction', sub: 'A cloverleaf flyover: four loops up to the deck', x: KJ.x, z: KJ.z, r: 90 });

    /* ---------- OMR and ECR: green gantry signs over the IT corridor (the ring road by Neelam IT Park) and the coast road ---------- */
    {
      const B = GB(), omr = signCell('OMR · IT CORRIDOR', 'Old Mahabalipuram Road · Neelam IT Park', '#17804a', '#ffffff', 'ஓ.எம்.ஆர்'), ecr = signCell('ECR · EAST COAST ROAD', 'Alai Beach Town · Kappal Harbour', '#17804a', '#ffffff', 'ஈ.சி.ஆர்');
      const gz = (x, z, ry, cell, half) => { const s = Math.sin(ry), c = Math.cos(ry); for (const sx of [-1, 1]){ const px = x + c * sx * half, pz = z - s * sx * half; B.box(px, 3.8, pz, 0.4, 7.6, 0.4, 0x6a7078); game.statics.push({ x: px, z: pz, r: 0.35, perm: true }); }
        const side = Math.abs(s) > 0.5; B.box(x, 7.4, z, side ? 0.35 : 2 * half, 0.35, side ? 2 * half : 0.35, 0x6a7078); board(cell, x - s * 0.3, 6.2, z - c * 0.3, ry, 10, 2.5); };
      gz(-560, -760, 0, omr, 10.8); gz(-560, -380, PI, omr, 10.8);
      gz(-180, -880, PI / 2, ecr, 10.8); gz(200, -880, -PI / 2, ecr, 10.8);
      addStatic(B.geo());
      AREAS.push({ name: 'OMR', sub: 'The IT corridor: glass IT parks', x: -560, z: -560, r: 120 }, { name: 'ECR', sub: 'East Coast Road along the sea', x: 0, z: -880, r: 120 });
    }

    /* ---------- Marina promenade: twin-globe lamp posts along the boardwalk and three sculptures on the sand ---------- */
    const SCULPT = [[524, 60], [526, -120], [524, 312]];
    {
      const spots = []; for (let z = -470; z <= 470; z += 26){ if (Math.abs(z) < 18 || (z > -420 && z < -200) || Math.abs(z - 170) < 14 || SCULPT.some(([, sz2]) => Math.abs(sz2 - z) < 6)) continue; spots.push(z); }
      const pole = mergeColored([paintGeo(new THREE.CylinderGeometry(0.09, 0.16, 4.6, 8).translate(0, 2.3, 0), 0x1e3a34), paintGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 8).translate(0, 0.2, 0), 0x1e3a34), paintGeo(new THREE.BoxGeometry(1.5, 0.08, 0.08).translate(0, 4.3, 0), 0x1e3a34)]);
      const globes = mergeGeos([new THREE.SphereGeometry(0.26, 12, 8).translate(-0.7, 4.6, 0), new THREE.SphereGeometry(0.26, 12, 8).translate(0.7, 4.6, 0), new THREE.SphereGeometry(0.2, 10, 8).translate(0, 4.85, 0)]);
      const pim = new THREE.InstancedMesh(pole, new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length), gim = new THREE.InstancedMesh(globes, lampHeadMat, spots.length);
      spots.forEach((z, i) => { M4.makeTranslation(502, 0, z); pim.setMatrixAt(i, M4); gim.setMatrixAt(i, M4); game.statics.push({ x: 502, z, r: 0.3, perm: true }); });
      for (const m of [pim, gim]){ fitSphere(m, spots.map(z => [502, z]), 6); m.userData.ak = true; scene.add(m); } pim.castShadow = GFX_HIGH;
      // sculptures: a twisted steel knot, a stack of turning cubes, and a big wave arch
      const parts = [], [a, b2, c3] = SCULPT;
      parts.push(paintGeo(new THREE.CylinderGeometry(2.2, 2.5, 0.8, 16).translate(a[0], 0.4, a[1]), 0xd8d0c0), paintGeo(new THREE.TorusKnotGeometry(1.6, 0.42, 96, 10, 2, 3).translate(a[0], 3.6, a[1]), 0x9fd8e8));
      parts.push(paintGeo(new THREE.CylinderGeometry(2.0, 2.3, 0.6, 16).translate(b2[0], 0.3, b2[1]), 0xd8d0c0));
      [[2.2, 0xff7a4a], [1.8, 0x3ab0c8], [1.45, 0xf2c14e], [1.1, 0xff4fa3]].reduce((y, [s, col], k) => { parts.push(paintGeo(new THREE.BoxGeometry(s, s, s).rotateY(k * 0.5).rotateX(0.2 * (k % 2 ? 1 : -1)).translate(b2[0], y + s / 2, b2[1]), col)); return y + s * 0.92; }, 0.6);
      parts.push(paintGeo(new THREE.TorusGeometry(4.2, 0.45, 10, 40, PI).translate(c3[0], 0, c3[1]), 0x2fa8c8), paintGeo(new THREE.TorusGeometry(3.2, 0.3, 8, 32, PI).rotateY(0.25).translate(c3[0], 0, c3[1] + 0.6), 0xf4efe6));
      const sm = new THREE.Mesh(mergeColored(parts), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.38 })); sm.castShadow = GFX_HIGH; sm.receiveShadow = true; scene.add(sm);
      for (const [x, z] of [a, b2]) game.statics.push({ x, z, r: 2.3, perm: true });
      for (const sx of [-1, 1]) game.statics.push({ x: c3[0] + sx * 4.2, z: c3[1], r: 0.6, perm: true });
      clearArea((x, z) => SCULPT.some(([sx2, sz2]) => Math.hypot(x - sx2, z - sz2) < 6.5) || (Math.abs(x - 502) < 1.2 && spots.some(s => Math.abs(s - z) < 1.2)));
      AREAS.push({ name: 'Marina Promenade', sub: 'Lamps and sculptures by the sea', x: 512, z: 60, r: 60 });
    }

    /* ---------- Central Station: it already stands in the city; give it a name on the maps ---------- */
    if (stationPark) AREAS.push({ name: 'Central Station', sub: 'Red-brick railway terminus with a clock tower', x: stationPark.x0 + stationPark.S / 2, z: stationPark.z0 + stationPark.S / 2, r: 45 });

    /* ---------- T. Nagar: a packed shopping street of silk and gold shops, vendors and crowds ---------- */
    const TNG = { crowd: [], im: null, hd: null };
    {
      const SHOPS = [['Kuyil Silks', 'Pattu sarees · wedding silks', '#b0122a', '#ffd166', 'saree'], ['Nila Gold House', 'Gold · diamonds · bangles', '#6a1a6a', '#ffe08a', 'gold'], ['Rangoli Sarees', 'Cotton · silk · 1000 colours', '#0d6a5a', '#fff2c8', 'saree'],
        ['Muthu Pearl Jewels', 'Pearls · temple jewellery', '#1a3a8a', '#ffe9a8', 'gold'], ['Kalyana Pattu Mahal', 'Bridal silk sarees', '#c0306a', '#fff0d0', 'saree'], ['Vaanavil Textiles', 'Clothes for the whole family', '#e06a10', '#ffffff', 'saree'],
        ['Tamarai Silk House', 'Kanchi silks · since 1962', '#8a1a1a', '#ffd166', 'saree'], ['Ponni Gold & Silver', 'Chains · rings · coins', '#2a2a5a', '#ffd88a', 'gold']];
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
      SHOPS.forEach(([name, sub, bg, fg, kind], i) => {
        const x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
        // the upper floor: a huge sign board
        g.fillStyle = bg; g.fillRect(x, y, 256, 118); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 246, 108);
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 44px Teko, "Arial Narrow", sans-serif'; g.fillText(name, x + 128, y + 52, 236); g.font = '600 17px "Chakra Petch", Arial, sans-serif'; g.fillText(sub, x + 128, y + 92, 236);
        // the shop floor: lit glass with sarees or gold on show
        g.fillStyle = '#2a1a14'; g.fillRect(x, y + 118, 256, 138); g.fillStyle = '#fff4d8'; g.fillRect(x + 8, y + 126, 240, 124);
        if (kind === 'saree'){ const cols = ['#d4145a', '#ff8a00', '#1a8a5a', '#7a2ac8', '#e8c020', '#c81e1e', '#1a6ac8', '#ff4fa3']; for (let k = 0; k < 9; k++){ g.fillStyle = cols[(k + i) % cols.length]; g.fillRect(x + 14 + k * 26, y + 130, 20, 112); g.fillStyle = '#e8c040'; g.fillRect(x + 14 + k * 26, y + 226, 20, 8); } }
        else { for (let k = 0; k < 6; k++){ g.fillStyle = '#3a1a2a'; g.fillRect(x + 16 + k * 39, y + 150, 32, 70); g.fillStyle = '#ffcc33'; for (let n = 0; n < 4; n++){ g.beginPath(); g.arc(x + 32 + k * 39, y + 166 + n * 15, 8, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#ffcc33'; g.stroke(); } } }
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 8, y + 126, 240, 20);
      });
      const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
      const fMat = new THREE.MeshBasicMaterial({ map: tex }); TNG.fMat = fMat;
      const P = [], U = [], B = GB(); let si = 0;
      const rowZ = [[TN.c - 11.92, 0], [TN.c + 11.92, PI]];
      for (let x0 = TN.s0 + 12; x0 < TN.s1; x0 += 80) for (const [fz, ry] of rowZ){
        const pk = parks.find(p => p.x0 === x0 && (ry ? p.z0 === TN.c + 12 : p.z0 + p.S === TN.c - 12)); if (pk) continue;
        for (let k = 0; k < 4; k++){
          const xa = x0 + k * 14, xb = xa + 13.4, cell = si++ % 8, u0 = (cell % 4) / 4, u1 = u0 + 0.25, v1 = 1 - Math.floor(cell / 4) * 0.5, v0 = v1 - 0.5, zf = fz + (ry ? 0.02 : -0.02);
          const q = ry ? [[xb, 0, zf], [xa, 0, zf], [xa, 9, zf], [xb, 9, zf]] : [[xa, 0, zf], [xb, 0, zf], [xb, 9, zf], [xa, 9, zf]];
          for (const i of [0, 1, 2, 0, 2, 3]) P.push(...q[i]); U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
          // a striped awning over the door, and a frame round the shop
          const zo = fz + (ry ? -1 : 1) * 1.4, cols = [0xffd166, 0xc81e1e, 0xffffff, 0x1a8a5a, 0xff8a00];
          for (let n = 0; n < 6; n++){ const a = xa + n * (13.4 / 6), b = a + 13.4 / 6; B.quad([a, 4.6, fz + (ry ? -0.05 : 0.05)], [b, 4.6, fz + (ry ? -0.05 : 0.05)], [b, 3.9, zo], [a, 3.9, zo], n % 2 ? cols[(k + si) % 5] : 0xfff8ea); }
          B.box(xa + 6.7, 9.15, fz, 13.6, 0.3, 0.4, 0xe8d8b0);
        }
      }
      const fg2 = new THREE.BufferGeometry(); fg2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg2.computeBoundingSphere();
      const fm = new THREE.Mesh(fg2, fMat); fm.matrixAutoUpdate = false; scene.add(fm); NEARS.push({ m: fm, x: 80, z: TN.c, d: 520 });
      // vendors on the pavement edges: flower, fruit, bangle and snack carts with umbrellas
      const vend = [];
      for (let k = 0; k < 14; k++){ const side = k % 2 ? 1 : -1, x = TN.s0 + 6 + k * 11.2 + (k % 3) * 1.5; if (x < TN.s0 + 14 || Math.abs(x - 80) < 14 || x > TN.s1 - 14) continue; vend.push([x, TN.c + side * 9.9, k]); }
      for (const [x, z, k] of vend){
        const top = [0xff4fa3, 0xffd166, 0x5ad18a, 0xffffff, 0xff8a00][k % 5];
        B.box(x, 0.85, z, 2.0, 0.12, 1.1, 0x7a5030); for (const [a, b] of [[-0.9, -0.45], [0.9, -0.45], [-0.9, 0.45], [0.9, 0.45]]) B.box(x + a, 0.4, z + b, 0.08, 0.8, 0.08, 0x3a2a20);
        B.box(x, 0.98, z, 1.9, 0.16, 1.0, top);   // flowers, fruit or bangles piled on top
        for (let n = 0; n < 6; n++) B.box(x - 0.75 + n * 0.3, 1.12, z + (n % 2 ? 0.2 : -0.2), 0.22, 0.14, 0.22, [0xff3030, 0xffd166, 0x5ad18a, 0xff8a00, 0xffffff][(n + k) % 5]);
        B.box(x, 1.6, z, 0.05, 1.4, 0.05, 0x3a3a3a);
        const um = paintGeo(new THREE.ConeGeometry(1.4, 0.5, 8).translate(x, 2.45, z), [0xd4145a, 0x1a6ac8, 0xff8a00, 0x5a2ac8][k % 4]); (TNG.ums || (TNG.ums = [])).push(um);
        game.statics.push({ x, z, r: 0.9, perm: true });
      }
      // festoon flags across the street
      for (let x = TN.s0 + 20; x < TN.s1 - 8; x += 22){ if (Math.abs(x - 80) < 12) continue; for (let n = 0; n < 16; n++){ const z = TN.c - 11 + n * 1.45, y = 6.4 - Math.sin(n / 15 * PI) * 0.9; B.tri([x - 0.3, y, z], [x + 0.3, y, z], [x, y - 0.55, z + 0.1], [0xff4fa3, 0xffd166, 0x5ef2ff, 0x9dff6a, 0xff8a00][n % 5]); } }
      addStatic(akMerge([B.geo(), ...(TNG.ums || [])]), null, [80, TN.c, 520]).castShadow = false;
      clearArea((x, z) => onTN(x, z, 0) && Math.abs(z - TN.c) > 9.5 && vend.some(([vx, vz]) => Math.hypot(vx - x, vz - z) < 2));
      // the crowd: cheap instanced people (body + head) walking the pavements and spilling onto the road edge
      const NT = HQ ? 96 : isTouch ? 44 : 70;
      const body = mergeGeos([new THREE.CylinderGeometry(0.2, 0.27, 1.1, 7).translate(0, 0.95, 0), new THREE.CylinderGeometry(0.1, 0.1, 0.45, 5).translate(-0.1, 0.22, 0), new THREE.CylinderGeometry(0.1, 0.1, 0.45, 5).translate(0.1, 0.22, 0)]);
      const head = mergeColored([paintGeo(new THREE.SphereGeometry(0.14, 8, 6).translate(0, 1.62, 0), 0x8a5a3a), paintGeo(new THREE.SphereGeometry(0.145, 8, 5, 0, TAU, 0, PI / 2).translate(0, 1.66, -0.02), 0x14100c)]);
      TNG.im = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial({ color: 0xffffff }), NT); TNG.hd = new THREE.InstancedMesh(head, new THREE.MeshLambertMaterial({ vertexColors: true }), NT);
      const TCOLS = [0xd4145a, 0xff8a00, 0x1a8a5a, 0x7a2ac8, 0xe8c020, 0xc81e1e, 0x1a6ac8, 0xff4fa3, 0xfbf6ee, 0x2f3a5c, 0x9dff6a, 0xe8dcd8];
      for (let i = 0; i < NT; i++){
        const side = i % 2 ? 1 : -1, road = rnd() < 0.22, lane = TN.c + side * (road ? rr(7.6, 8.8) : rr(10, 12.2));
        TNG.crowd.push({ i, x: rr(TN.s0 + 2, TN.s1 - 2), z: lane, lane, dir: rnd() < .5 ? 1 : -1, sp: rr(0.7, 1.3), ph: rnd() * 6, stop: rnd() < 0.3 ? rr(0, 8) : 0, dv: 0, dx: 0, y: 0 });
        TNG.im.setColorAt(i, C1.setHex(TCOLS[i % TCOLS.length]));
      }
      for (const m of [TNG.im, TNG.hd]){ fitSphere(m, [[TN.s0 - 8, TN.c - 14], [TN.s1 + 8, TN.c + 14]], 4); m.userData.ak = m.userData.dynamic = m.userData.crowd = true; m.castShadow = false; scene.add(m); }
      AREAS.push({ name: 'T. Nagar', sub: 'Silk sarees, gold, vendors and crowds', x: 80, z: TN.c, r: 90 });
    }
    function tnStep(dt, f, speed){
      const d = Math.hypot(f.x - 80, f.z - TN.c), show = d < 260 && !game.inPlane && (game.mode === 'free' || game.mode === 'race');
      TNG.im.visible = TNG.hd.visible = show; if (!show) return;
      const car = game.player && !game.onFoot && speed > 4;
      for (const P of TNG.crowd){
        if (P.dv > 0){ P.dv -= dt; P.z += P.dx * dt * 6; P.y = Math.max(0, Math.sin((1 - P.dv / 0.6) * PI) * 0.5); if (P.dv <= 0){ P.lane = clamp(P.z, TN.c - 12.4, TN.c + 12.4); P.y = 0; } }
        else if (P.stop > 0) P.stop -= dt;
        else { P.x += P.dir * P.sp * dt; P.ph += dt * P.sp * 5; if (P.x < TN.s0 - 4 || P.x > TN.s1 + 4){ P.dir *= -1; } if (Math.random() < dt * 0.04) P.stop = rr(1, 5); P.z += (P.lane - P.z) * Math.min(1, dt); }
        // a car comes at them: a quick jump back to the pavement
        if (car && P.dv <= 0 && Math.abs(P.x - game.player.x) < 7 && Math.abs(P.z - game.player.z) < 4){
          const ahead = (P.x - game.player.x) * game.player.vx + (P.z - game.player.z) * game.player.vz; if (ahead > -1){ P.dv = 0.6; P.dx = P.z >= TN.c ? 1 : -1; if (Math.random() < 0.3) slSay(P, pick(['Hey!', 'Paathu po!', 'Aiyyo!', 'Slow!']), 1.4, '#ffd0d8', 2.1); }
        }
        const bob = P.stop > 0 || P.dv > 0 ? 0 : Math.abs(Math.sin(P.ph)) * 0.05, ry = P.stop > 0 ? (P.z > TN.c ? PI : 0) : P.dir > 0 ? PI / 2 : -PI / 2;
        Q.setFromAxisAngle(YA, ry); M4.compose(V.set(P.x, P.y + bob, P.z), Q, S3.set(1, 1, 1)); TNG.im.setMatrixAt(P.i, M4); TNG.hd.setMatrixAt(P.i, M4);
      }
      TNG.im.instanceMatrix.needsUpdate = TNG.hd.instanceMatrix.needsUpdate = true;
    }

    // sign boards (built last: every board above is in the atlas)
    {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(signP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(signU, 2)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, signMat); m.matrixAutoUpdate = false; scene.add(m); signTex.needsUpdate = true;
    }
    Object.assign(TP, { kathipara: [KJ.x + 3, -850, 0], tnagar: [10, TN.c - 4.5, PI / 2], omr: [-555.5, -700, 0], ecr: [-100, -884.5, PI / 2], roadworks: [WORKS[0].c + 4.5, WORKS[0].s0 - 40, 0], promenade: [505, 30, PI] });

    /* =====================================================================================================
       PEOPLE WHO REACT: dive out of the way, then shout and shake a fist, or film you (filmers are witnesses)
       ===================================================================================================== */
    const AK_SHOUT = ['Dei!!', 'Crazy driver!', 'Paathu po!', 'Aiyyo!', 'Slow down da!', 'My heart!', 'Are you mad?!', 'Enna da!'];
    const AK_FILM = ['Recording!', 'Going viral!', 'Macha, see this!', 'Got it on video!', 'Live now!'];
    PH_CAP.filmed = ['Almost got flattened by this driver 😱 Got it on video!', 'This car came flying down my street! 🎥', 'I dived like a cricket fielder 🏏😂 Filmed it!', 'Who taught this person to drive?! 😤🎥', 'Street-la full action movie scene today 🎬'];
    PH_CAP.filmedCrime = ['Caught it all on camera 📹 Sent to the police!', 'Police uncle, see this video! 🚓🎥', 'Filmed the whole thing. Not cool, driver 😠'];
    PH_ICON.filmed = PH_ICON.filmedCrime = '🎥';
    function pedReact(dt, f, speed){
      if (!game.player || game.inPlane) return;
      let filming = 0; for (const p of peds) if (p.akFilm && p.slRole === 'film') filming++;
      for (const p of peds){
        if (!p.on || p.ko > 0){ if (p.akR){ p.akR = null; p.m.rotation.x = 0; } continue; }
        const R = p.akR;
        if (!R){
          if (!game.onFoot && p.dodge > 1.1 && speed > 9 && p.m.visible){ p.akR = { ph: 'dive', t: 0 }; p.vx *= 1.25; p.vz *= 1.25; p.vy = 3.4; }
          // a filmer whose clip ended: maybe it goes on the feed
          if (p.akFilm && p.slRole !== 'film'){ p.akFilm = false; if (AK.postT <= 0 && game.mode === 'free'){ AK.postT = 150; phPost(AK.crimeFilm ? 'filmedCrime' : 'filmed', { big: 1.2 }); AK.crimeFilm = false; } }
          continue;
        }
        R.t += dt; const ud = p.m.userData, A = ud.arms;
        if (R.ph === 'dive'){
          p.m.rotation.y = Math.atan2(p.vx, p.vz); p.m.rotation.x = Math.min(1.35, R.t * 6);
          A.forEach(a => { a.rotation.x = -2.9; a.rotation.z = 0; a.userData.knee.rotation.x = -0.1; });
          if (!(p.dodge > 0)){ R.ph = 'lie'; R.t = 0; p.stay = 2; }
        } else if (R.ph === 'lie'){
          p.m.rotation.x = 1.45; p.m.position.y = 0.12; A.forEach(a => { a.rotation.x = -2.6; });
          if (R.t > 0.6){ R.ph = 'up'; R.t = 0; }
        } else if (R.ph === 'up'){
          p.m.rotation.x = 1.45 * (1 - R.t / 0.45); if (R.t > 0.45){ p.m.rotation.x = 0; const r = Math.random();
            if (r < 0.48 || game.mode !== 'free'){ R.ph = 'fist'; R.t = 0; p.stay = 2.4; slSay(p, pick(AK_SHOUT), 1.9, '#ffd0d8'); if (game.actx) slVoice(p.x, p.z, Math.random() < .5); }
            else if (r < 0.85 && filming < 3 && !p.slRole){ p.akR = null; slRole(p, 'film', 5 + Math.random() * 2.5); slPhoneOn(p, 'film'); p.akFilm = true; slSay(p, pick(AK_FILM), 1.8, '#fff2b0'); filming++; ST.filmedBy = (ST.filmedBy || 0) + 1; }
            else { p.akR = null; p.stay = 0; } }
        } else if (R.ph === 'fist'){
          p.m.rotation.y = Math.atan2(f.x - p.x, f.z - p.z); p.m.rotation.x = 0;
          A[1].rotation.x = -0.2; A[1].rotation.z = 2.5 + Math.sin(R.t * 22) * 0.3; A[1].userData.knee.rotation.x = -1.5; A[0].rotation.x = 0.1; A[0].rotation.z = -0.3;
          if (R.t > 2.2 || !(p.stay > 0)){ p.akR = null; p.stay = 0; A[1].rotation.z = 0.08; A[0].rotation.z = 0; }
        }
      }
    }
    // a crime in front of somebody filming you: the video is the proof, so it is reported straight away
    wrap('slCrime', _slCrime => function(kind, n, x, z, victim){
      if (game.mode === 'free' && !(game.mission && game.mission.type === 'smash')){
        const w = peds.find(p => p.on && p.slRole === 'film' && p !== victim && !(p.ko > 0) && Math.hypot(p.x - x, p.z - z) < 60);
        if (w){ slRaise(n, x, z); slNote('🎥 FILMED! THE VIDEO WENT TO THE POLICE', 'var(--pink)'); AK.crimeFilm = true; if (game.heat) dispatchMsg('Video sent in: ' + kind); return; }
      }
      return _slCrime(kind, n, x, z, victim);
    });

    /* =====================================================================================================
       MAPS, OPTIONS, EVERY FRAME
       ===================================================================================================== */
    MAP_DRAWERS.push({
      land(g, X, Z, k, T){
        const p = new Path2D(); p.moveTo(KJ.x, -875); p.lineTo(KJ.x, -522); p.moveTo(329, KJ.z); p.lineTo(471, KJ.z); T.road(p, 12, 1.4, '#efece2', { z: 2 });
        const q = new Path2D(); for (const L of LOOPS){ q.moveTo(L.cx + KJ.R, L.cz); q.arc(L.cx, L.cz, KJ.R, 0, TAU); } T.road(q, 7, 0.8, '#efece2', { z: 1 });
      },
      places(add){
        for (const [id, name, x, z, imp] of [['kath', 'Kathipara', KJ.x, KJ.z, 46], ['omr', 'OMR', -560, -640, 44], ['ecr', 'ECR', 60, -880, 43]]) add({ id: 'a-' + id, name, x, z, imp, col: '#c9ffb0', size: 13, k0: 0.16, r: 8 });
        if (stationPark) add({ id: 'central', kind: 'air', ic: 'train', col: '#ff9a7a', x: stationPark.x0 + 28, z: stationPark.z0 - 6, name: 'Central Station', lab: 'Central', what: 'The big railway station', imp: 40, lk: 0.3 });
      },
      mini(mm, s){
        mm.strokeStyle = '#e8e6e0'; mm.lineWidth = 12; mm.beginPath(); mm.moveTo(KJ.x, -875); mm.lineTo(KJ.x, -522); mm.moveTo(329, KJ.z); mm.lineTo(471, KJ.z); mm.moveTo(329, -528); mm.lineTo(471, -528); mm.stroke();
        mm.lineWidth = 7; for (const L of LOOPS){ mm.beginPath(); mm.arc(L.cx, L.cz, KJ.R, 0, TAU); mm.stroke(); }
      }
    });
    const hzBtn = $('akHazBtn');
    const hzLabel = () => { if (hzBtn) hzBtn.textContent = 'Road hazards: ' + (AK.on ? 'On' : 'Off'); };
    if (hzBtn) hzBtn.onclick = () => { AK.on = !AK.on; store.set('roadRiot.hazards', AK.on ? 'on' : 'off'); hzLabel(); blip(660, .05, 'triangle'); };
    hzLabel();

    let wasOff = null;
    onHook('frame', (realDt, dt) => {
      const off = hazOff() || game.inSpace;
      if (off !== wasOff){ wasOff = off; holeIM.visible = brkIM.visible = !off; for (const m of AK.brkSigns) m.visible = !off; if (off){ wetIM.visible = false; for (const im of cowIM){ for (let i = 0; i < NC; i++) im.setMatrixAt(i, HID); im.instanceMatrix.needsUpdate = true; } } }
      if (!off){ const w = wetK(); wetIM.visible = w > 0.05; if (wetIM.visible){ const mt = wetIM.material; mt.opacity = 0.75 * w; mt.color.copy(env.mid).lerp(env.bot, 0.4).multiplyScalar(lerp(0.9, 0.35, game.darkness)); } }
      TNG.fMat.color.setScalar(lerp(0.82, 1.12, nightK()));   // shop fronts glow a little at night (not the full neon bloom)
      const cx = camera.position.x, cz = camera.position.z;
      for (const N of NEARS) N.m.visible = !game.inSpace && (cx - N.x) ** 2 + (cz - N.z) ** 2 < N.d * N.d;
    });
    onHook('play', (dt, speed) => {
      const f = focus(); if (!f || game.inSpace || game.inRocket || game.inPlane) return;
      AK.postT -= dt;
      if (!hazOff()){
        hazardsPlayer(dt, speed);
        for (const t of game.traffic) slowCar(t, f);
        for (const k of CROWD.cars) slowCar(k, f);
      }
      cowsStep(dt, f); worksStep(dt, f, speed); floodSpray(dt, speed); tnStep(dt, f, speed); pedReact(dt, f, speed);
    });
    onHook('start', () => { for (const C of COWS) C.on = false; for (const p of peds){ p.akR = null; p.akFilm = false; } });
    for (const o of scene.children.slice(C0)) if (!o.name) o.name = 'ak';
    return { HOLES, BRK, COWS, WORKS, KJ, LOOPS, TNG, kGround, bumpAt, get on(){ return AK.on; }, get hazVisible(){ return holeIM.visible && brkIM.visible; }, AK };
  })();
  /* ===== /AK ===== */
}
