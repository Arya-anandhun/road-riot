// @ts-nocheck — converted from src/legacy/060-cars.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, api, define, game } from '@core';

/** boots exactly where src/legacy/060-cars.js used to run (src/modules/index.ts) */
export const slot = '060-cars';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly blobTex: any;
    readonly pmrem: any;
    readonly envNight: any;
    readonly envDay: any;
    setEnvMap: any;
    readonly matCache: any;
    readonly cached: any;
    readonly stdPaint: any;
    readonly fancyPaint: any;
    readonly glassMat: any;
    readonly trimMat: any;
    readonly chromeMat: any;
    readonly caliperMat: any;
    readonly lampMat: any;
    readonly tailMat: any;
    readonly amberMat: any;
    readonly drlMat: any;
    readonly quadPipeGeo: any;
    readonly pipeHoleGeo: any;
    readonly pipeHoleMat: any;
    readonly bigPipeGeo: any;
    readonly bigPipeHoleGeo: any;
    readonly UP: any;
    readonly hyperPipeGeo: any;
    readonly wingGeo: any;
    readonly endPlateGeo: any;
    readonly slatGeo: any;
    readonly scoopMat: any;
    readonly louvreMat: any;
    readonly ledRedMat: any;
    readonly plateGeo: any;
    readonly wellMat: any;
    readonly barCoverMat: any;
    readonly policeDecalMat: any;
    readonly policeHoodMat: any;
    readonly plateMat: any;
    readonly decalMatCache: any;
    decalMat: any;
    readonly flameMat: any;
    readonly RIMS: any;
    readonly GLOWS: any;
    readonly rimMat: any;
    readonly WR: any;
    readonly V2: any;
    readonly tireMat: any;
    readonly tireGeo: any;
    readonly rimGeo: any;
    readonly rimFaceGeo: any;
    readonly lipGeo: any;
    readonly spokeGeo: any;
    readonly capGeo: any;
    readonly discGeo: any;
    readonly discMat2: any;
    readonly caliperGeo: any;
    extrudeSide: any;
    sculpt: any;
    makeWheel: any;
    bakeGroup: any;
    readonly lodCars: any;
    buildFar: any;
    updateLOD: any;
    bakeDeep: any;
  }
}

export function init(): void {
  const { weld, renderer, HDR, scene, camera } = L;
  define({ buildFar: buildFarBase });   // wrappable: wrap('buildFar', next => …)
  provide({ get blobTex(){ return blobTex; }, get pmrem(){ return pmrem; }, get envNight(){ return envNight; },
    get envDay(){ return envDay; }, setEnvMap, get matCache(){ return matCache; }, get cached(){ return cached; },
    get stdPaint(){ return stdPaint; }, get fancyPaint(){ return fancyPaint; }, get glassMat(){ return glassMat; },
    get trimMat(){ return trimMat; }, get chromeMat(){ return chromeMat; }, get caliperMat(){ return caliperMat; },
    get lampMat(){ return lampMat; }, get tailMat(){ return tailMat; }, get amberMat(){ return amberMat; },
    get drlMat(){ return drlMat; }, get quadPipeGeo(){ return quadPipeGeo; },
    get pipeHoleGeo(){ return pipeHoleGeo; }, get pipeHoleMat(){ return pipeHoleMat; },
    get bigPipeGeo(){ return bigPipeGeo; }, get bigPipeHoleGeo(){ return bigPipeHoleGeo; }, get UP(){ return UP; },
    get hyperPipeGeo(){ return hyperPipeGeo; }, get wingGeo(){ return wingGeo; },
    get endPlateGeo(){ return endPlateGeo; }, get slatGeo(){ return slatGeo; }, get scoopMat(){ return scoopMat; },
    get louvreMat(){ return louvreMat; }, get ledRedMat(){ return ledRedMat; }, get plateGeo(){ return plateGeo; },
    get wellMat(){ return wellMat; }, get barCoverMat(){ return barCoverMat; },
    get policeDecalMat(){ return policeDecalMat; }, get policeHoodMat(){ return policeHoodMat; },
    get plateMat(){ return plateMat; }, get decalMatCache(){ return decalMatCache; }, decalMat,
    get flameMat(){ return flameMat; }, get RIMS(){ return RIMS; }, get GLOWS(){ return GLOWS; },
    get rimMat(){ return rimMat; }, get WR(){ return WR; }, get V2(){ return V2; }, get tireMat(){ return tireMat; },
    get tireGeo(){ return tireGeo; }, get rimGeo(){ return rimGeo; }, get rimFaceGeo(){ return rimFaceGeo; },
    get lipGeo(){ return lipGeo; }, get spokeGeo(){ return spokeGeo; }, get capGeo(){ return capGeo; },
    get discGeo(){ return discGeo; }, get discMat2(){ return discMat2; }, get caliperGeo(){ return caliperGeo; },
    extrudeSide, sculpt, makeWheel, bakeGroup, get lodCars(){ return lodCars; }, buildFar, updateLOD, bakeDeep });
  /* ================= cars ================= */
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  // studio-style reflection map so paint, glass and chrome have real highlights
  const pmrem = new THREE.PMREMGenerator(renderer);
  // reflection maps: a sunny sky with a bright horizon for the day, the old neon studio at night
  function makeEnv(topC, horC, botC, panels){
    const s = new THREE.Scene();
    const geo = new THREE.SphereGeometry(50, 32, 16), cols = [], c = new THREE.Color(), top = new THREE.Color(topC), hor = new THREE.Color(horC), bot = new THREE.Color(botC);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){ const y = pos.getY(i) / 50; if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.6)); else c.copy(hor).lerp(bot, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [w, h, x, y, z, col, k] of panels){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k || 1), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    return pmrem.fromScene(s, 0.03).texture;
  }
  const envNight = makeEnv('#3a2a70', '#ffb08a', '#1a1222', [[40, 8, 0, 30, 0, 0xffffff], [24, 5, 35, 10, 12, 0xffe0f0], [24, 5, -35, 10, -12, 0xc0f0ff], [30, 3, 0, 6, 40, 0xffffff]]);
  const envDay = makeEnv('#2f6cd0', '#e6eef4', '#55574f', [[7, 7, -30, 28, 12, 0xfff4e0, 6], [26, 5, 32, 9, 20, 0xffffff, 1.1], [18, 4, -20, 7, -38, 0xffffff, 1.05], [30, 6, 10, 12, -40, 0xf4f8ff, 1.1], [40, 2, 0, 1.5, 48, 0xd8e4ee, 1]]);
  game.envMap = envDay;
  // swap every reflective material between the day and night maps (only the texture changes, so nothing recompiles)
  function setEnvMap(night){
    const want = night ? envNight : envDay; if (game.envMap === want) return;
    const old = game.envMap; game.envMap = want;
    const fix = m => { if (m && m.envMap === old) m.envMap = want; };
    scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(fix); });
    for (const k in matCache) fix(matCache[k]);
    for (const m of envMats) fix(m);
  }
  const matCache = {};
  const cached = (key, make) => matCache[key] || (matCache[key] = make());
  const stdPaint = color => cached('p' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.35, envMap: game.envMap, envMapIntensity: 1 }));
  const fancyPaint = color => new THREE.MeshPhysicalMaterial({ color, metalness: 0.4, roughness: 0.44, clearcoat: 1, clearcoatRoughness: 0.04, envMap: game.envMap, envMapIntensity: 1.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b0a14, metalness: 0.9, roughness: 0.1, envMap: game.envMap, envMapIntensity: 1.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111116, metalness: 0.4, roughness: 0.45, envMap: game.envMap, envMapIntensity: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 1, roughness: 0.12, envMap: game.envMap, envMapIntensity: 1.5 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0, roughness: 0.92 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x6a6a72, metalness: 0.9, roughness: 0.35, envMap: game.envMap });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xd8202a, metalness: 0.3, roughness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.3, metalness: 0.2, roughness: 0.1, envMap: game.envMap });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x4a0206, emissive: 0xe8060c, emissiveIntensity: 1.1, metalness: 0.2, roughness: 0.12, envMap: game.envMap });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0x402000, emissive: 0xffa020, emissiveIntensity: 0.9 });
  const envMats = [glassMat, trimMat, chromeMat, discMat, lampMat, tailMat];
  const lensGeo = new THREE.SphereGeometry(1, 20, 10); lensGeo.scale(0.24, 0.07, 0.2);
  const drlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf0f6ff).multiplyScalar(HDR * 0.9) });
  const roundLensGeo = new THREE.SphereGeometry(0.095, 16, 10); roundLensGeo.scale(1, 1, 0.55);
  const roundRingGeo = new THREE.TorusGeometry(0.1, 0.014, 6, 20);
  const roundTailGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.05, 20).rotateX(Math.PI / 2);
  const roundTailRingGeo = new THREE.TorusGeometry(0.1, 0.016, 6, 20);
  const ledRingGeo = new THREE.TorusGeometry(0.07, 0.011, 6, 24);
  const haloLensGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 28).rotateX(Math.PI / 2);
  const haloRingGeo = new THREE.TorusGeometry(0.13, 0.026, 8, 32);
  const haloBezelGeo = new THREE.TorusGeometry(0.17, 0.03, 8, 32);
  const quadPipeGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.24, 16).rotateX(Math.PI / 2);
  const pipeHoleGeo = new THREE.CircleGeometry(0.045, 14).rotateY(Math.PI);
  const pipeHoleMat = new THREE.MeshBasicMaterial({ color: 0x050506 });
  const bigPipeGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.26, 20).rotateX(Math.PI / 2), bigPipeHoleGeo = new THREE.CircleGeometry(0.085, 18).rotateY(Math.PI);
  const ventMat = new THREE.MeshStandardMaterial({ color: 0x08080a, metalness: 0.3, roughness: 0.6 });
  const UP = new THREE.Vector3(0, 1, 0);
  const hyperPipeGeo = new THREE.CylinderGeometry(0.05, 0.052, 0.12, 16).rotateX(Math.PI / 2);
  // aerofoil wing: rounded leading edge, thin trailing edge that kicks up; extruded across the car
  const wingCache = {}, wingGeo = width => wingCache[width] || (wingCache[width] = (() => {
    const s = new THREE.Shape(); s.moveTo(0.2, 0.0); s.bezierCurveTo(0.22, 0.04, 0.12, 0.045, 0.0, 0.03); s.bezierCurveTo(-0.1, 0.02, -0.17, 0.05, -0.2, 0.075);
    s.lineTo(-0.2, 0.06); s.bezierCurveTo(-0.15, 0.025, -0.05, -0.01, 0.06, -0.012); s.bezierCurveTo(0.15, -0.012, 0.19, -0.008, 0.2, 0.0);
    const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 10 }); g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0); return g; })());
  const endPlateGeo = (() => { const s = new THREE.Shape(); s.moveTo(0.26, -0.06); s.lineTo(0.22, 0.13); s.lineTo(-0.27, 0.17); s.lineTo(-0.24, -0.04); s.lineTo(0.26, -0.06);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(0.01, 0, 0); return g; })();
  const roundPopGeo = new THREE.SphereGeometry(0.085, 16, 8).scale(1, 0.4, 1), roundPopRingGeo = new THREE.TorusGeometry(0.09, 0.012, 6, 20).rotateX(Math.PI / 2);
  const slimLensGeo = new THREE.SphereGeometry(1, 20, 10).scale(0.22, 0.035, 0.1), slimDrlGeo = new THREE.BoxGeometry(0.3, 0.012, 0.022), amberGeo = new THREE.BoxGeometry(0.12, 0.02, 0.035);
  const slatCache = {}, slatGeo = w => slatCache[w] || (slatCache[w] = new THREE.BoxGeometry(w, 0.018, 0.045));
  // black mesh for air intakes, and slatted louvres for bonnet vents
  const meshMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#020203'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#26262c';
    for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 * 4; x < 64; x += 8) g.fillRect(x + 1, y + 1, 4, 4);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 2); return new THREE.MeshStandardMaterial({ map: tx, metalness: 0.4, roughness: 0.6 }); })();
  const scoopMat = (() => { const m = meshMat.clone(); m.map = meshMat.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(6, 6); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; return m; })();
  const meshPanelMat = (() => { const m = meshMat.clone(); m.map = meshMat.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(8, 3); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; return m; })();
  const louvreMat = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#030304'; g.fillRect(0, 0, 16, 64); g.fillStyle = '#2c2c34';
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 16, 3); return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const ledRedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1a10).multiplyScalar(HDR * 0.8), side: THREE.DoubleSide });
  const haloLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3a12).multiplyScalar(HDR * 0.8) });
  // boomerang tail lamp: a swept, pointed shape; the LED strip traces its top edge
  const boomerangCache = {};
  function boomerangGeo(sx){
    return boomerangCache['b' + sx] || (boomerangCache['b' + sx] = (() => {
      const s = new THREE.Shape(), P = [[0, 0.035], [0.36, 0.075], [0.52, 0.0], [0.47, -0.1], [0.41, -0.1], [0.42, -0.01], [0.32, 0.015], [0, -0.03]];
      s.moveTo(P[0][0] * sx, P[0][1]); for (const [x, y] of P.slice(1)) s.lineTo(x * sx, y); s.lineTo(P[0][0] * sx, P[0][1]);
      return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
    })());
  }
  function boomerangLedGeo(sx){
    return boomerangCache['l' + sx] || (boomerangCache['l' + sx] = (() => {
      const s = new THREE.Shape(), P = [[0.02, 0.022], [0.35, 0.058], [0.48, -0.005], [0.45, -0.075], [0.44, -0.075], [0.455, -0.008], [0.345, 0.042], [0.02, 0.008]];
      s.moveTo(P[0][0] * sx, P[0][1]); for (const [x, y] of P.slice(1)) s.lineTo(x * sx, y); s.lineTo(P[0][0] * sx, P[0][1]);
      return new THREE.ShapeGeometry(s);
    })());
  }
  const plateGeo = new THREE.PlaneGeometry(0.52, 0.13);
  const mirrorGeo = new THREE.SphereGeometry(1, 12, 8); mirrorGeo.scale(0.12, 0.075, 0.09);
  const mirrorGlassGeo = new THREE.PlaneGeometry(0.18, 0.1).rotateY(Math.PI);
  const mirrorStalkGeo = new THREE.BoxGeometry(0.14, 0.03, 0.05);
  const handleGeo = new THREE.BoxGeometry(0.02, 0.035, 0.2);
  const shutGeoCache = {}, shutGeo = h => shutGeoCache[h.toFixed(3)] || (shutGeoCache[h.toFixed(3)] = new THREE.BoxGeometry(0.01, h, 0.012));
  const shutMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0d });
  // the inside of each wheel arch is dark, so the wheels sit in shadow instead of showing bright paint around them
  const wellGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.4, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
  const wellMat = new THREE.MeshBasicMaterial({ color: 0x060607, side: THREE.DoubleSide });
  const barCoverMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.5, envMap: game.envMap, depthWrite: false });
  // police livery: a navy band with a red pin stripe and POLICE lettering (drawn here, nothing copied)
  const policeDecalMat = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#14214f'; g.fillRect(0, 38, 512, 52); g.fillStyle = '#d8202a'; g.fillRect(0, 92, 512, 7); g.fillStyle = '#f2c230'; g.fillRect(0, 30, 512, 5);
    g.fillStyle = '#ffffff'; g.font = '700 40px "Teko", "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 256, 66);
    for (let x = 20; x < 150; x += 26){ g.fillRect(x, 50, 13, 13); g.fillRect(x + 13, 63, 13, 13); } for (let x = 362; x < 492; x += 26){ g.fillRect(x, 50, 13, 13); g.fillRect(x + 13, 63, 13, 13); }
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const policeHoodMat = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#14214f'; g.font = '700 54px "Teko", "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 128, 34);
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const plateMat = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#16121c'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#8a8496'; g.lineWidth = 4; g.strokeRect(3, 3, 250, 58);
    g.fillStyle = '#fff3f8'; g.font = '700 38px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ROAD RIOT', 128, 36, 240);
    g.font = '600 11px sans-serif'; g.fillStyle = '#b8a8c8'; g.fillText('SUNSET COAST', 128, 11);
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.4, metalness: 0.2 }); })();
  // side decals: original flame swoosh painted on a transparent canvas
  const decalGeoCache = {}, decalMatCache = {};
  const decalGeo = (l, H) => decalGeoCache[l + '_' + H] || (decalGeoCache[l + '_' + H] = new THREE.PlaneGeometry(l * 0.62, H * 0.62));
  function decalMat(col){
    return decalMatCache[col] || (decalMatCache[col] = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
      const hex = '#' + new THREE.Color(col).getHexString();
      // five tapering flame tongues with gaps between them, licking backwards from the front wheel
      for (let k = 0; k < 5; k++){
        const y = 44 + k * 19, len = 330 - Math.abs(k - 2) * 60 + (k % 2) * 40, th = 9 - Math.abs(k - 2) * 1.6, wave = 10 + k * 2;
        const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, hex); gr.addColorStop(0.8, hex); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, y - th);
        g.bezierCurveTo(len * 0.3, y - th - wave, len * 0.6, y - th + wave, len, y - wave * 0.8);
        g.bezierCurveTo(len * 0.62, y + th * 0.2 + wave * 0.6, len * 0.3, y + th - wave * 0.4, 0, y + th); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(20,10,20,.55)'; g.lineWidth = 2; g.stroke();
      }
      return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    })());
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x66e8ff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
  const grilleMat = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#0c0c10'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#9a9aa6'; for (let y = 2; y < 32; y += 4) g.fillRect(2, y, 124, 1.5); return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), metalness: 0.8, roughness: 0.3, envMap: game.envMap }); })();
  const RIMS = { gold: 0xc9a14a, black: 0x1c1c22, silver: 0xd0d4dc, bronze: 0x8a5a2a };
  const GLOWS = { off: 0, lime: 0x9dff3a, pink: 0xff4fa3, cyan: 0x5ef2ff, orange: 0xff8a2a };
  const rimMat = col => cached('r' + col, () => new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.22, envMap: game.envMap, envMapIntensity: 1.3 }));
  const WR = 0.36;
  const V2 = (x, y) => new THREE.Vector2(x, y);
  // tyre: lathe profile with rounded shoulders, plus a tread/sidewall texture so you can see the wheels turn
  const tireTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#1a1a1e'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#0c0c0e';
    for (let x = 0; x < 256; x += 8){ g.fillRect(x, 22, 3, 20); g.save(); g.translate(x + 4, 32); g.rotate(0.5); g.fillRect(-1, -12, 2, 8); g.fillRect(-1, 4, 2, 8); g.restore(); }
    g.fillStyle = '#26262c'; g.fillRect(0, 0, 256, 6); g.fillRect(0, 58, 256, 6); g.fillStyle = '#303036'; g.fillRect(0, 9, 256, 2); g.fillRect(0, 53, 256, 2);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  const tireMat = new THREE.MeshStandardMaterial({ map: tireTex, metalness: 0, roughness: 0.88, side: THREE.DoubleSide });
  const tireGeo = (() => {
    const pts = [], w = 0.15;
    for (let k = 0; k <= 16; k++){ const a = -Math.PI / 2 + k / 16 * Math.PI, r = WR - 0.05 + Math.cos(a) * 0.05, y = Math.sin(a) * w; pts.push(V2(k === 0 || k === 16 ? 0.25 : r + (k > 2 && k < 14 ? 0 : 0), y)); }
    pts[1].x = 0.28; pts[15].x = 0.28;
    const g = new THREE.LatheGeometry(pts, 36); g.rotateZ(Math.PI / 2); return g;
  })();
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.28, 28, 1, true); rimGeo.rotateZ(Math.PI / 2);
  const rimFaceGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.02, 28); rimFaceGeo.rotateZ(Math.PI / 2);
  const lipGeo = new THREE.TorusGeometry(0.255, 0.018, 6, 32); lipGeo.rotateY(Math.PI / 2);
  // twin five-spoke design: each spoke is a tapered wedge from hub to lip
  const spokeGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.022, 0.05); s.lineTo(-0.045, 0.245); s.lineTo(0.045, 0.245); s.lineTo(0.022, 0.05); s.lineTo(-0.022, 0.05);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 }); g.rotateY(Math.PI / 2); return g; })();
  const capGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.05, 16); capGeo.rotateZ(Math.PI / 2);
  const discTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8a8a92'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,40,46,.6)'; for (let r = 30; r < 64; r += 3){ g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } g.fillStyle = '#222'; for (let k = 0; k < 24; k++){ const a = k / 24 * 6.283, r = 40 + (k % 3) * 7; g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2.4, 0, 7); g.fill(); } g.fillStyle = '#3a3a40'; g.beginPath(); g.arc(64, 64, 28, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();
  const discGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.025, 28); discGeo.rotateZ(Math.PI / 2);
  const discMat2 = new THREE.MeshStandardMaterial({ map: discTex, metalness: 0.85, roughness: 0.35, envMap: game.envMap });
  const caliperGeo = new THREE.BoxGeometry(0.07, 0.1, 0.17);
  function extrudeSide(shape, width, bevel, hq){
    const depth = Math.max(0.1, width - 2 * bevel);
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: hq ? 6 : 3, curveSegments: hq ? 20 : 10, steps: hq ? 3 : 1 });
    g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); return g;
  }
  // bend the slab-sided extrusion into a real car shape: sides tuck in at the top and bottom (tumblehome)
  // and the corners round off in plan view, so the car is curvy from every angle, not a box
  function sculpt(g, f, fy){
    const p = g.attributes.position, n = p.count, x0 = new Float32Array(n);
    let half = 0; for (let i = 0; i < n; i++){ x0[i] = p.getX(i); half = Math.max(half, Math.abs(x0[i])); }
    for (let i = 0; i < n; i++){ const y = p.getY(i), z = p.getZ(i); p.setX(i, x0[i] * f(y, z)); if (fy) p.setY(i, y + fy(x0[i] / half, y, z)); }
    g.computeVertexNormals();
    // smooth shading: the big flat side panels get exact normals of the curved surface; everything else
    // averages normals with neighbours at the same spot (keeping hard creases sharper than ~60°)
    const nr = g.attributes.normal, e = 0.01, fl = new Float32Array(nr.array), groups = new Map();
    for (let i = 0; i < n; i++){
      const y = p.getY(i), z = p.getZ(i), sx = Math.sign(x0[i]);
      if (Math.abs(x0[i]) > half - 1e-3 && Math.abs(fl[i * 3]) > 0.6){
        const X = Math.abs(x0[i]), fy = (f(y + e, z) - f(y - e, z)) / (2 * e), fz = (f(y, z + e) - f(y, z - e)) / (2 * e), l = Math.hypot(1, X * fy, X * fz);
        nr.setXYZ(i, sx / l, -X * fy / l, -X * fz / l); continue;
      }
      const key = Math.round(p.getX(i) * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
      let arr = groups.get(key); if (!arr) groups.set(key, arr = []); arr.push(i);
    }
    for (const arr of groups.values()) for (const i of arr){
      let ax = 0, ay = 0, az = 0;
      for (const j of arr){ const d = fl[i * 3] * fl[j * 3] + fl[i * 3 + 1] * fl[j * 3 + 1] + fl[i * 3 + 2] * fl[j * 3 + 2]; if (d > 0.5){ ax += fl[j * 3]; ay += fl[j * 3 + 1]; az += fl[j * 3 + 2]; } }
      const l = Math.hypot(ax, ay, az) || 1; nr.setXYZ(i, ax / l, ay / l, az / l);
    }
    nr.needsUpdate = true; return g;
  }
  function makeWheel(fancy, rm, side){
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin);
    const tire = new THREE.Mesh(tireGeo, tireMat); tire.castShadow = true; spin.add(tire);
    spin.add(new THREE.Mesh(rimGeo, rm));
    if (fancy){
      const face = new THREE.Mesh(rimFaceGeo, trimMat); face.position.x = side * 0.02; spin.add(face);
      for (let k = 0; k < 10; k++){ const s = new THREE.Mesh(spokeGeo, rm); s.rotation.x = (k + (k % 2) * 0.32) / 10 * Math.PI * 2; s.position.x = side * 0.11; spin.add(s); }
      const lip = new THREE.Mesh(lipGeo, chromeMat); lip.position.x = side * 0.14; spin.add(lip);
      const cap = new THREE.Mesh(capGeo, chromeMat); cap.position.x = side * 0.14; spin.add(cap);
      const disc = new THREE.Mesh(discGeo, discMat2); disc.position.x = side * 0.04; spin.add(disc);
      const cal = new THREE.Mesh(caliperGeo, caliperMat); cal.position.set(side * 0.075, 0.12, -0.1); cal.rotation.x = -0.6; pivot.add(cal);
    } else {
      const cap = new THREE.Mesh(rimFaceGeo, rm); cap.position.x = side * 0.1; spin.add(cap);
      for (let k = 0; k < 5; k++){ const s = new THREE.Mesh(spokeGeo, trimMat); s.rotation.x = k / 5 * Math.PI * 2; s.position.x = side * 0.115; s.scale.set(0.6, 0.85, 0.85); spin.add(s); }
    }
    return { pivot, spin };
  }
  // traffic and police cars are built from ~50 small parts; weld the parts that share a material into one mesh
  // (keeping the body and windows separate so dents and cracked glass still work) so each car costs a handful of draw calls
  // (weld and mergeStatic are in src/world/geo-helpers: the city build uses them while it loads)
  function bakeGroup(grp, keep){
    const groups = new Map();
    for (const m of grp.children.slice()){
      if (!m.isMesh || m.children.length || keep.includes(m) || Array.isArray(m.material)) continue;
      m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
      if (!groups.has(m.material)) groups.set(m.material, { list: [], cast: false });
      const G = groups.get(m.material); G.list.push(g); G.cast = G.cast || m.castShadow; grp.remove(m);
    }
    for (const [mat, G] of groups){
      const mesh = new THREE.Mesh(weld(G.list), mat); mesh.castShadow = G.cast; mesh.receiveShadow = true; grp.add(mesh);
    }
  }
  // Far-away version of a traffic car: every part merged into two meshes (lit parts and glowing lamps) coloured per
  // vertex, so a car in the distance costs 2 draw calls instead of ~25. updateLOD() swaps between the two versions.
  const farLitMat = new THREE.MeshLambertMaterial({ vertexColors: true }), farGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lodCars = [];
  // the average colour of a painted texture (so far-away cars get black tyres, not white ones)
  const _avgTex = new Map();
  function avgTexColor(tex){
    if (_avgTex.has(tex)) return _avgTex.get(tex);
    const c = new THREE.Color(0.5, 0.5, 0.5);
    try { const img = tex.image, cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4){ r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; c.setRGB(r / n, gg / n, b / n); } catch (e){}
    _avgTex.set(tex, c); return c;
  }
  function buildFar(...a){ return api.buildFar.apply(this, a); }   // wrappable: wrap('buildFar', next => …)
  function buildFarBase(g){
    const ud = g.userData, inv = new THREE.Matrix4(), mw = new THREE.Matrix4(), lit = [], glow = [];
    g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    const take = m => {
      const mat = m.material; if (!m.isMesh || !m.visible || Array.isArray(mat) || mat.transparent) return;
      const glows = mat.isMeshBasicMaterial || (mat.emissive && mat.emissiveIntensity > 0.5 && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.3);
      const col = mat.isMeshBasicMaterial ? mat.color : glows ? mat.emissive.clone().multiplyScalar(mat.emissiveIntensity) : mat.map ? mat.color.clone().multiply(avgTexColor(mat.map)) : mat.color;
      const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(mw.multiplyMatrices(inv, m.matrixWorld));
      const n = geo.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++){ ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(ca, 3)); (glows ? glow : lit).push(geo);
    };
    ud.bodyG.traverse(take); for (const w of ud.wheels) w.pivot.traverse(take);
    const merge = list => { const out = weld(list), n = out.attributes.position.count, ca = new Float32Array(n * 3); let o = 0; for (const q of list){ ca.set(q.attributes.color.array, o * 3); o += q.attributes.position.count; } out.setAttribute('color', new THREE.BufferAttribute(ca, 3)); return out; };
    ud.farLit = new THREE.Mesh(merge(lit), farLitMat); ud.farLit.castShadow = true; ud.farLit.visible = false; g.add(ud.farLit);
    if (glow.length){ ud.farGlow = new THREE.Mesh(merge(glow), farGlowMat); ud.farGlow.visible = false; g.add(ud.farGlow); }
    ud.far = false; lodCars.push(g);
  }
  const _lodV = new THREE.Vector3();
  function updateLOD(){
    const cp = camera.position;
    for (const g of lodCars){
      if (!g.parent || !g.visible) continue;
      const ud = g.userData, d2 = _lodV.copy(g.position).sub(cp).lengthSq(), far = ud.far ? d2 > 62 * 62 : d2 > 72 * 72;
      if (far === ud.far) continue;
      ud.far = far; ud.bodyG.visible = !far; for (const w of ud.wheels) w.pivot.visible = !far;
      ud.farLit.visible = far; if (ud.farGlow) ud.farGlow.visible = far;
    }
  }
  // merge every mesh under a group (nested groups too) into one mesh per material; for parts that never move
  function bakeDeep(grp){
    const inv = new THREE.Matrix4(), mw = new THREE.Matrix4(), groups = new Map(), drop = [];
    grp.updateMatrixWorld(true); inv.copy(grp.matrixWorld).invert();
    grp.traverse(m => { if (!m.isMesh || Array.isArray(m.material) || !m.visible) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(mw.multiplyMatrices(inv, m.matrixWorld));
      if (!groups.has(m.material)) groups.set(m.material, []); groups.get(m.material).push(g); drop.push(m); });
    for (const m of drop) m.parent.remove(m);
    for (const c of grp.children.slice()) if (!c.isMesh) grp.remove(c);
    for (const [mat, list] of groups){ const mesh = new THREE.Mesh(weld(list), mat); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh); }
  }
}
