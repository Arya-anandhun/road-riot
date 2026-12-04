// @ts-nocheck — converted from src/legacy/030-buildings-landmarks.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, rand } from '@core';

/** boots exactly where src/legacy/030-buildings-landmarks.js used to run (src/modules/index.ts) */
export const slot = '030-buildings-landmarks';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly decoFacades: any;
    readonly beachDistrict: any;
    readonly allFacades: any;
    readonly chFacades: any;
    readonly chHouseFacades: any;
    readonly glassFacades: any;
    readonly cityGlow: any;
    readonly shopSigns: any;
    boxUV: any;
    weatherWalls: any;
    readonly tileRoofMat: any;
    readonly neonEdge: any;
    readonly neonEdge2: any;
    readonly neonMats: any;
    readonly templeMat: any;
    makePagoda: any;
    readonly stationPark: any;
  }
}

export function init(): void {
  const { mergeStatic, weld, paintGeo, mergeColored, makeLabel, GFX_HIGH, HDR, scene, grid, parks, buildings,
    pagodaSpots, groundUni } = L;
  provide({ get decoFacades(){ return decoFacades; }, get beachDistrict(){ return beachDistrict; },
    get allFacades(){ return allFacades; }, get chFacades(){ return chFacades; },
    get chHouseFacades(){ return chHouseFacades; }, get glassFacades(){ return glassFacades; },
    get cityGlow(){ return cityGlow; }, get shopSigns(){ return shopSigns; }, boxUV, weatherWalls,
    get tileRoofMat(){ return tileRoofMat; }, get neonEdge(){ return neonEdge; },
    get neonEdge2(){ return neonEdge2; }, get neonMats(){ return neonMats; }, get templeMat(){ return templeMat; },
    makePagoda, get stationPark(){ return stationPark; } });
  /* ================= buildings ================= */
  function facade(bodyCol, litCols, litP){
    const a = document.createElement('canvas'), e = document.createElement('canvas'); a.width = a.height = e.width = e.height = 256;
    const g = a.getContext('2d'), h = e.getContext('2d');
    g.fillStyle = bodyCol; g.fillRect(0, 0, 256, 256); h.fillStyle = '#000'; h.fillRect(0, 0, 256, 256);
    // concrete grime and floor slabs
    for (let n = 0; n < 400; n++){ g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 30, 2 + Math.random() * 30); }
    for (let y = 0; y < 8; y++){ g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y * 32 + 2, 256, 3); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y * 32 + 5, 256, 1); }
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++){
      const lit = rand() < litP, px = x * 32 + 6, py = y * 32 + 8, col = litCols[Math.floor(rand() * litCols.length)];
      g.fillStyle = 'rgba(10,4,20,.55)'; g.fillRect(px - 1.5, py - 1.5, 23, 19);
      if (lit){
        const gr = g.createLinearGradient(px, py, px + 20, py + 16); gr.addColorStop(0, '#9cb4cc'); gr.addColorStop(0.5, '#3c4c64'); gr.addColorStop(1, '#5a6a84'); g.fillStyle = gr; g.fillRect(px, py, 20, 16);
        g.fillStyle = 'rgba(255,240,220,.18)'; g.fillRect(px + 1, py + 1, 7, 14);
        h.fillStyle = col; h.fillRect(px, py, 20, 16); h.fillStyle = 'rgba(0,0,0,.45)'; if (Math.random() < .5) h.fillRect(px + (Math.random() < .5 ? 0 : 10), py, 10, 16);
      } else {
        const gr = g.createLinearGradient(px, py, px + 20, py + 16); gr.addColorStop(0, '#8ea8c4'); gr.addColorStop(0.5, '#2c3a52'); gr.addColorStop(1, '#4a5a74'); g.fillStyle = gr; g.fillRect(px, py, 20, 16);
      }
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(px + 9.5, py, 1, 16); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(px - 1.5, py + 16.5, 23, 1.5);
    }
    const ta = new THREE.CanvasTexture(a), te = new THREE.CanvasTexture(e);
    for (const t of [ta, te]){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    return new THREE.MeshLambertMaterial({ map: ta, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.85 });
  }
  // Flamingo Bay art-deco hotels: pastel walls, white "eyebrow" ledges over ribbon windows, a coloured centre pilaster
  function decoFacade(bodyCol, accent, litCols){
    const a = document.createElement('canvas'), e = document.createElement('canvas'); a.width = a.height = e.width = e.height = 256;
    const g = a.getContext('2d'), h = e.getContext('2d');
    g.fillStyle = bodyCol; g.fillRect(0, 0, 256, 256); h.fillStyle = '#000'; h.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 300; n++){ g.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; g.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 40, 2 + Math.random() * 20); }
    for (let y = 0; y < 8; y++){
      const py = y * 32;
      g.fillStyle = '#fbf6ee'; g.fillRect(0, py + 5, 256, 4); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, py + 9, 256, 3);
      for (let x = 0; x < 256; x += 16){
        if (x >= 112 && x < 144) continue;
        const lit = Math.random() < 0.42, col = litCols[Math.floor(Math.random() * litCols.length)];
        const gr = g.createLinearGradient(0, py + 12, 0, py + 26); gr.addColorStop(0, '#a8c4dc'); gr.addColorStop(1, '#2a3a54'); g.fillStyle = gr; g.fillRect(x + 1, py + 13, 14, 13);
        if (lit){ h.fillStyle = col; h.fillRect(x + 1, py + 13, 14, 13); }
      }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, py + 26, 256, 1.5);
    }
    g.fillStyle = accent; g.fillRect(114, 0, 28, 256); g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 0; y < 256; y += 8) g.fillRect(118, y, 20, 2);
    const ta = new THREE.CanvasTexture(a), te = new THREE.CanvasTexture(e);
    for (const t of [ta, te]){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    return new THREE.MeshLambertMaterial({ map: ta, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.6 });
  }
  const decoFacades = [decoFacade('#f7b8c8', '#4fd8c8', ['#ffd7a8', '#ff9ad0']), decoFacade('#a8ecd8', '#ff6fa8', ['#ffe0b0', '#7ff0ff']), decoFacade('#f4ecdf', '#ff8a6a', ['#ffd7a8', '#ffb3e6']), decoFacade('#ffd0a8', '#3fb8d8', ['#ffe0b0']), decoFacade('#d8c8f4', '#ffd166', ['#ff9ad0', '#7ff0ff'])];
  const DECO_COL = [0xf7b8c8, 0xa8ecd8, 0xf4ecdf, 0xffd0a8, 0xd8c8f4], DECO_NEON = [0xff4fa3, 0x5ef2ff, 0x9dff6a, 0xffd166, 0xff7ad8];
  const beachDistrict = x => x > 330;
  const neonFacades = [facade('#4a2a5e', ['#ff9ad0', '#ffd7a8'], .45), facade('#5e3060', ['#ffd7a8', '#ff7fc0'], .4), facade('#33285a', ['#7ff0ff', '#c8a8ff'], .45), facade('#6a3a5a', ['#ffb3e6', '#ffe0b0'], .4), facade('#2a2050', ['#ff6fb5', '#7ff0ff'], .5)];
  const sakFacades = [facade('#6e5058', ['#ffd59a'], .35), facade('#5a4652', ['#ffe2b0', '#ffb08a'], .35), facade('#7a5a5a', ['#ffd59a'], .3)];
  const allFacades = neonFacades.concat(sakFacades);
  allFacades.forEach(weatherWalls); decoFacades.forEach(weatherWalls);
  // Chennai walls: bright painted plaster with monsoon stains, small barred windows under concrete sunshades,
  // wooden shutters and the odd balcony; windows glow warm or tube-light white at night
  function chennaiFacade(wall, shutter, litP){
    const a = document.createElement('canvas'), e = document.createElement('canvas'); a.width = a.height = e.width = e.height = 256;
    const g = a.getContext('2d'), h = e.getContext('2d');
    g.fillStyle = wall; g.fillRect(0, 0, 256, 256); h.fillStyle = '#000'; h.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 70; n++){ g.fillStyle = `rgba(30,20,10,${0.03 + Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 20 + Math.random() * 110); }
    for (let n = 0; n < 200; n++){ g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 20, 3 + Math.random() * 10); }
    for (let y = 0; y < 8; y++){
      const fy = y * 32; g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, fy + 30, 256, 2);
      for (let x = 0; x < 4; x++){
        const px = x * 64 + 19, py = fy + 10, lit = Math.random() < litP, col = Math.random() < 0.6 ? '#ffe2a8' : '#eaf6ff';
        g.fillStyle = '#8a8278'; g.fillRect(px - 5, py - 5, 36, 4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(px - 5, py - 1, 36, 3);
        if (lit){ const gr = g.createLinearGradient(0, py, 0, py + 16); gr.addColorStop(0, '#5a6470'); gr.addColorStop(1, '#2a2228'); g.fillStyle = gr; g.fillRect(px, py + 1, 26, 16); h.fillStyle = col; h.fillRect(px, py + 1, 26, 16); }
        else { g.fillStyle = '#2a2228'; g.fillRect(px, py + 1, 26, 16); g.fillStyle = shutter; g.fillRect(px - 4, py + 1, 5, 16); g.fillRect(px + 25, py + 1, 5, 16); }
        g.fillStyle = 'rgba(25,20,20,.7)'; for (let k = 4; k < 26; k += 5) g.fillRect(px + k, py + 1, 1, 16); g.fillRect(px, py + 9, 26, 1);
        if ((x + y) % 3 === 0){ g.fillStyle = 'rgba(40,36,40,.85)'; g.fillRect(px - 7, py + 18, 40, 2); for (let k = 0; k <= 40; k += 4) g.fillRect(px - 7 + k, py + 18, 1, 7); g.fillRect(px - 7, py + 24, 40, 1.5); }
        // group AP: painted window frame and sill, dirt washed down from the sill and from the sunshade's ends
        g.strokeStyle = 'rgba(232,226,212,.55)'; g.lineWidth = 1.2; g.strokeRect(px - 0.6, py + 0.4, 27.2, 17.2);
        g.fillStyle = 'rgba(214,206,190,.8)'; g.fillRect(px - 2, py + 17.4, 30, 1.6);
        for (let s = 0; s < 4; s++){ const sx = px + Math.random() * 24, sl = 5 + Math.random() * 14, gr = g.createLinearGradient(0, py + 19, 0, py + 19 + sl); gr.addColorStop(0, 'rgba(45,35,25,.22)'); gr.addColorStop(1, 'rgba(45,35,25,0)'); g.fillStyle = gr; g.fillRect(sx, py + 19, 1 + Math.random() * 3, sl); }
        for (const ex of [px - 5, px + 30]){ const sl = 4 + Math.random() * 9, gr = g.createLinearGradient(0, py - 1, 0, py - 1 + sl); gr.addColorStop(0, 'rgba(30,32,26,.3)'); gr.addColorStop(1, 'rgba(30,32,26,0)'); g.fillStyle = gr; g.fillRect(ex, py - 1, 1.5, sl); }
      }
    }
    const ta = new THREE.CanvasTexture(a), te = new THREE.CanvasTexture(e);
    for (const t of [ta, te]){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    const m = new THREE.MeshLambertMaterial({ map: ta, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0.75 }); m.userData.apPlaster = true; return m;
  }
  const CH_WALLS = [['#f2d16b', '#2f6a8a'], ['#9ad6b8', '#8a4a2a'], ['#f4a6a0', '#2a6a4a'], ['#8fc4e8', '#7a3a2a'], ['#f3ead8', '#3a6a8a'], ['#e08a5a', '#2a4a6a'], ['#c8a6e0', '#5a3a2a'], ['#f6c08a', '#2a5a6a']];
  const chFacades = CH_WALLS.map(([w, sh]) => weatherWalls(chennaiFacade(w, sh, 0.42)));
  const chHouseFacades = [['#b8d86a', '#7a3a2a'], ['#ff9ec0', '#2a5a6a'], ['#ffd84a', '#3a6a8a'], ['#7ac8f0', '#8a4a2a']].map(([w, sh]) => weatherWalls(chennaiFacade(w, sh, 0.35)));
  const glassFacades = [facade('#2a4a6a', ['#eaf6ff', '#ffe8c0'], .5), facade('#34566e', ['#eaf6ff'], .45), facade('#3a4a5a', ['#ffe8c0', '#eaf6ff'], .5), facade('#2a5a6a', ['#eaf6ff'], .45), facade('#4a5a6e', ['#ffe8c0'], .4)].map(weatherWalls);
  // Chennai walls and glass towers: windows light up only after dark (by day they're plain glass)
  const cityGlow = chFacades.concat(chHouseFacades, glassFacades);
  const chIdx = (x, z, n) => ((Math.floor(x * 0.37 + z * 0.61) % n) + n) % n;
  // shop signboards along the street, in Tamil and English
  const SHOPS = [['SRI GANESH STORES', 'ஸ்டோர்ஸ்', '#d8282a'], ['ANNAI TIFFIN CENTRE', 'உணவகம்', '#1f6fd0'], ['VEL MEDICALS', 'மருந்தகம்', '#1f8a3c'], ['THENDRAL BAKERY', 'பேக்கரி', '#f0a020'],
    ['RAJA TEA STALL', 'டீ கடை', '#7a2ab0'], ['MEENA TEXTILES', 'ஜவுளி', '#d02a7a'], ['SELVI MOBILES', 'மொபைல்ஸ்', '#0a8a8a'], ['KAVERI SWEETS', 'இனிப்பகம்', '#e05a10']];
  const shopSigns = SHOPS.map(() => []);
  function boxUV(geo, w, h, d){
    const uv = geo.attributes.uv;
    for (let f = 0; f < 6; f++){
      let su, sv; if (f < 2){ su = d / 32; sv = h / 32; } else if (f < 4){ su = 0.001; sv = 0.001; } else { su = w / 32; sv = h / 32; }
      for (let k = 0; k < 4; k++){ const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    }
    uv.needsUpdate = true;
  }
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x8f897e });
  /* every building wall gets a little weathering in the shader: flat roofs become stained concrete, walls get darker and
     dirtier near the street (splashes and shade), with faint rain streaks running down. Costs no extra draw calls */
  function weatherWalls(mat){
    mat.onBeforeCompile = sh => {
      sh.uniforms.tNoise = groundUni.tNoise;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW, vFN;')
        .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 fwp = vec4(transformed, 1.0); vec3 fwn = objectNormal;
        #ifdef USE_INSTANCING
          fwp = instanceMatrix * fwp; fwn = mat3(instanceMatrix) * fwn;
        #endif
        fwp = modelMatrix * fwp; vFW = fwp.xyz; vFN = normalize(mat3(modelMatrix) * fwn);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise; varying vec3 vFW, vFN;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        if (vFN.y > 0.6){
          float r1 = texture2D(tNoise, vFW.xz * 0.06).r, r2 = texture2D(tNoise, vFW.xz * 0.45).g;
          diffuseColor.rgb = vec3(0.46, 0.44, 0.41) * (0.74 + r1 * 0.34 + (r2 - 0.5) * 0.14);
        } else {
          float st = texture2D(tNoise, vec2((vFW.x + vFW.z) * 0.09, vFW.y * 0.01)).r;
          diffuseColor.rgb *= mix(0.66, 1.0, smoothstep(0.0, 5.5, vFW.y)) * (0.9 + st * 0.18);
        }`);
      L.apWallHQ(sh, mat);   // group AP: real plaster, brick, damp and roof tiles on High
    };
    mat.customProgramCacheKey = () => 'ww' + (mat.userData.apPlaster ? 1 : 0);
    return mat;
  }   // stair and lift rooms on the roof: bare concrete
  const tileRoofMat = new THREE.MeshLambertMaterial({ color: 0xb5532e });
  const neonEdge = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4fa3).multiplyScalar(HDR * 0.8) });
  const neonEdge2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ef2ff).multiplyScalar(HDR * 0.8) });
  // instanced extras: art-deco towers, ledges and neon outlines; rooftop AC units and water tanks
  const decoParts = { tower: [], ledge: [], neon: [], ac: [], tank: [] };
  const signSpots = [];
  for (const b of buildings){
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = b.x0 + w / 2, cz = b.z0 + d / 2;
    const deco = !b.sak && beachDistrict(cx);
    if (deco) b.h = 10 + (b.h * 7.31 % 1) * 16;
    const geo = new THREE.BoxGeometry(w, b.h, d); boxUV(geo, w, b.h, d);
    { const uv = geo.attributes.uv, k = 32 * (Math.floor(Math.abs(Math.sin(cx * 12.9898 + cz * 78.233)) * 43758.5) % 16); for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + k); }   // group AP: a building number hidden in the texture coords (whole repeats, so the picture is the same) for per-building colour and wear
    const pick = Math.floor(rand() * (b.sak ? 3 : 5)), tall = !b.sak && b.h > 60;
    const m = new THREE.Mesh(geo, deco ? decoFacades[pick] : tall ? glassFacades[pick] : b.sak ? chHouseFacades[chIdx(cx, cz, chHouseFacades.length)] : chFacades[chIdx(cx, cz, chFacades.length)]);
    m.position.set(cx, b.h / 2, cz); m.castShadow = m.receiveShadow = GFX_HIGH; m.userData.city = true; scene.add(m);
    if (deco){
      const bi = Math.floor((b.x0 + 480) / 80), bj = Math.floor((b.z0 + 480) / 80), bx0 = -480 + 80 * bi + 12, bz0 = -480 + 80 * bj + 12;
      const west = b.x0 - bx0 < 3, east = bx0 + 56 - b.x1 < 3, north = b.z0 - bz0 < 3, south = bz0 + 56 - b.z1 < 3;
      const col = DECO_COL[pick], neon = DECO_NEON[(pick + bi + bj) % DECO_NEON.length];
      if ((west || east) && (north || south)){
        const r = Math.min(w, d) * 0.2, tx = west ? b.x0 + r * 0.5 : b.x1 - r * 0.5, tz = north ? b.z0 + r * 0.5 : b.z1 - r * 0.5;
        decoParts.tower.push([tx, 0, tz, r, b.h + 4, r, col]);
        decoParts.tower.push([tx, b.h + 4, tz, r * 0.7, 3, r * 0.7, 0xfbf6ee]);
        decoParts.neon.push([tx, b.h + 4.1, tz, r * 1.02, 0.35, r * 1.02, neon, 'ring']);
        decoParts.tower.push([tx, b.h + 7, tz, 0.15, 5, 0.15, 0xfbf6ee]);
      }
      for (let y = 4; y < b.h - 1; y += 8) decoParts.ledge.push([cx, y, cz, w + 0.9, 0.3, d + 0.9, 0xfbf6ee]);
      decoParts.ledge.push([cx, b.h + 0.6, cz, w + 0.4, 1.2, d + 0.4, col]);
      for (const [x, z, sx, sz] of [[cx, b.z0 - 0.25, w + 0.6, 0.25], [cx, b.z1 + 0.25, w + 0.6, 0.25], [b.x0 - 0.25, cz, 0.25, d + 0.6], [b.x1 + 0.25, cz, 0.25, d + 0.6]]) decoParts.neon.push([x, b.h + 1.3, z, sx, 0.22, sz, neon]);
      if (west && d > 20) signSpots.push({ x: b.x0 - 1.5, z: cz, y: Math.min(b.h - 6, 9), rot: 0, neon });
      else if (east && d > 20) signSpots.push({ x: b.x1 + 1.5, z: cz, y: Math.min(b.h - 6, 9), rot: 0, neon });
      continue;
    }
    if (!b.sak){
      const n = 1 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) decoParts.ac.push([b.x0 + 3 + Math.random() * (w - 6), b.h + 0.6, b.z0 + 3 + Math.random() * (d - 6), 2 + Math.random() * 2, 1.2, 2 + Math.random(), 0x8a8494]);
      const nt = tall ? (Math.random() < 0.35 ? 1 : 0) : 1 + Math.floor(Math.random() * 2);
      for (let k = 0; k < nt; k++) decoParts.tank.push([b.x0 + 4 + Math.random() * (w - 8), b.h, b.z0 + 4 + Math.random() * (d - 8), 1.3, 2.2, 1.3, 0x18181c]);
      // parapet wall around the flat roof
      if (!tall) for (const [x, z, sx, sz] of [[cx, b.z0, w + 0.3, 0.3], [cx, b.z1, w + 0.3, 0.3], [b.x0, cz, 0.3, d], [b.x1, cz, 0.3, d]]) decoParts.ledge.push([x, b.h, z, sx, 1.0, sz, 0xe8dfcc]);
    }
    if (!tall){
      // shop boards on the sides that face a road
      const bi = Math.floor((b.x0 + 480) / 80), bj = Math.floor((b.z0 + 480) / 80), bx0 = -480 + 80 * bi + 12, bz0 = -480 + 80 * bj + 12;
      const faces = [];
      if (b.x0 - bx0 < 3) faces.push([b.x0 - 0.12, cz, -Math.PI / 2, d]); if (bx0 + 56 - b.x1 < 3) faces.push([b.x1 + 0.12, cz, Math.PI / 2, d]);
      if (b.z0 - bz0 < 3) faces.push([cx, b.z0 - 0.12, Math.PI, w]); if (bz0 + 56 - b.z1 < 3) faces.push([cx, b.z1 + 0.12, 0, w]);
      faces.forEach(([x, z, ry, len], k) => { shopSigns[chIdx(x + k * 7, z, SHOPS.length)].push([x, z, ry, Math.min(len * 0.7, 13)]); });
    }
    if (b.sak){
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 5, 4), tileRoofMat); roof.rotation.y = Math.PI / 4; roof.position.set(cx, b.h + 2.5, cz); roof.userData.city = true; scene.add(roof);
    } else {
      if (rand() < 0.45){ const r = new THREE.Mesh(new THREE.BoxGeometry(w * .35, 2.5, d * .35), roofMat); r.position.set(cx, b.h + 1.25, cz); r.userData.city = true; scene.add(r); }
      if (tall){ const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), rand() < .5 ? neonEdge : neonEdge2); t.position.set(cx, b.h - 0.3, cz); t.userData.city = true; scene.add(t); }
    }
  }
  mergeStatic(scene.children.filter(o => o.isMesh && o.userData.city));
  const neonMats = [];   // glowing signs: brighter at night
  {
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    const inst = (list, geo, mat, shadow, hdr) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, sx, sy, sz, c], i) => { M4.compose(v.set(x, y, z), q, s.set(sx, sy, sz)); im.setMatrixAt(i, M4); col.setHex(c); if (hdr) col.multiplyScalar(hdr); im.setColorAt(i, col); });
      im.castShadow = shadow && GFX_HIGH; im.receiveShadow = GFX_HIGH; scene.add(im); return im;
    };
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 28); cyl.translate(0, 0.5, 0);
    const ring = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); ring.translate(0, 0.5, 0);
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
    inst(decoParts.tower, cyl, white, true);
    inst(decoParts.ledge, box, white, true);
    inst(decoParts.ac, box, white, true);
    inst(decoParts.tank, cyl, white, true);
    const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    inst(decoParts.neon.filter(p => !p[7]), box, neonMat, false, HDR * 0.85);
    inst(decoParts.neon.filter(p => p[7]), ring, neonMat, false, HDR * 0.85);
    {
      const pl = new THREE.PlaneGeometry(1, 1);
      SHOPS.forEach(([en, ta, bg], si) => {
        const list = shopSigns[si]; if (!list.length) return;
        const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
        g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff6e0'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
        g.font = '600 34px "Tamil Sangam MN", "Noto Sans Tamil", "Latha", sans-serif'; g.fillText(ta, 256, 38);
        g.font = '700 46px Teko, "Arial Narrow", sans-serif'; g.fillText(en, 256, 90, 480);
        const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xe8e8e8 });
        const im = new THREE.InstancedMesh(pl, mat, list.length), M4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
        list.forEach(([x, z, ry, len], i) => { qq.setFromAxisAngle(up, ry); M4.compose(v3.set(x, 3.45 + len / 9.2, z), qq, s3.set(len, len / 4.6, 1)); im.setMatrixAt(i, M4); });   // above the awning
        scene.add(im);
      });
    }
    // shop fronts under the signboards: rolling shutters, glass windows full of goods, open stalls; plus striped awnings
    {
      const all = shopSigns.flat(), N = all.length;
      if (N){
        const FW = 512, FH = 128, kinds = 4, c = document.createElement('canvas'); c.width = FW; c.height = FH * kinds; const g = c.getContext('2d');
        const goods = ['#e04a3a', '#f0b030', '#3a9ad8', '#5ac85a', '#d85aa8', '#f4f0e0', '#8a5a3a'];
        for (let k = 0; k < kinds; k++){
          const y0 = k * FH; g.fillStyle = '#3a3634'; g.fillRect(0, y0, FW, FH);
          for (let bay = 0; bay < 4; bay++){
            const x0 = bay * 128 + 6, w = 116, kind = (k + bay) % 4;
            if (kind === 0){ // rolling metal shutter
              const gr = g.createLinearGradient(0, y0, 0, y0 + FH); gr.addColorStop(0, '#9a9ea4'); gr.addColorStop(1, '#6a6e74'); g.fillStyle = gr; g.fillRect(x0, y0 + 8, w, FH - 8);
              g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = y0 + 10; yy < y0 + FH; yy += 5) g.fillRect(x0, yy, w, 1.5);
              g.fillStyle = '#4a4e54'; g.fillRect(x0 + w / 2 - 8, y0 + FH - 10, 16, 4);
            } else if (kind === 1 || kind === 2){ // glass window with shelves of goods
              g.fillStyle = '#20262c'; g.fillRect(x0, y0 + 8, w, FH - 8);
              for (let sy = 0; sy < 3; sy++){ g.fillStyle = '#c8b898'; g.fillRect(x0 + 4, y0 + 40 + sy * 28, w - 8, 3);
                for (let ix = x0 + 6; ix < x0 + w - 10; ix += 7 + Math.random() * 6){ g.fillStyle = goods[Math.floor(Math.random() * goods.length)]; const hh = 8 + Math.random() * 14; g.fillRect(ix, y0 + 40 + sy * 28 - hh, 5 + Math.random() * 4, hh); } }
              const gl = g.createLinearGradient(x0, y0, x0 + w, y0 + FH); gl.addColorStop(0, 'rgba(200,225,255,.35)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(200,225,255,.18)'); g.fillStyle = gl; g.fillRect(x0, y0 + 8, w, FH - 8);
              g.strokeStyle = '#8a8e94'; g.lineWidth = 3; g.strokeRect(x0, y0 + 8, w, FH - 8);
            } else { // open stall: dark inside, a counter and hanging things
              g.fillStyle = '#1a1614'; g.fillRect(x0, y0 + 8, w, FH - 8); g.fillStyle = '#ffe2a8'; g.fillRect(x0 + 20, y0 + 14, w - 40, 3);
              for (let ix = x0 + 8; ix < x0 + w - 8; ix += 10){ g.fillStyle = goods[Math.floor(Math.random() * goods.length)]; g.fillRect(ix, y0 + 20, 6, 14 + Math.random() * 12); }
              g.fillStyle = '#7a5a3a'; g.fillRect(x0, y0 + FH - 34, w, 34); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0, y0 + FH - 34, w, 4);
              for (let ix = x0 + 6; ix < x0 + w - 12; ix += 14){ g.fillStyle = goods[Math.floor(Math.random() * goods.length)]; g.beginPath(); g.arc(ix + 6, y0 + FH - 40, 6, 0, Math.PI * 2); g.fill(); }
            }
          }
          g.fillStyle = '#5a5450'; for (let bay = 0; bay <= 4; bay++) g.fillRect(bay * 128 - 3, y0, 9, FH);
        }
        const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
        const M4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
        for (let k = 0; k < kinds; k++){
          const list = all.filter((_, i) => i % kinds === k); if (!list.length) continue;
          const pg = new THREE.PlaneGeometry(1, 1), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (kinds - 1 - k + uv.getY(i)) / kinds);
          const im = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ map: tex }), list.length);
          list.forEach(([x, z, ry, len], i) => { qq.setFromAxisAngle(up, ry); M4.compose(v3.set(x + Math.sin(ry) * 0.02, 1.45, z + Math.cos(ry) * 0.02), qq, s3.set(len, 2.9, 1)); im.setMatrixAt(i, M4); });
          im.receiveShadow = GFX_HIGH; scene.add(im);
        }
        // awnings: a striped cloth canopy sloping out over the footpath
        const ac = document.createElement('canvas'); ac.width = 64; ac.height = 8; const ag = ac.getContext('2d'); for (let x = 0; x < 64; x += 16){ ag.fillStyle = '#ffffff'; ag.fillRect(x, 0, 8, 8); ag.fillStyle = '#d8d0c4'; ag.fillRect(x + 8, 0, 8, 8); }
        const atex = new THREE.CanvasTexture(ac); atex.wrapS = THREE.RepeatWrapping; atex.repeat.set(6, 1);
        const AW = ['#d83a3a', '#2a7ad8', '#2a9a5a', '#e0a020', '#8a3ab8', '#e05a8a'];
        const ag2 = new THREE.BoxGeometry(1, 0.06, 1); ag2.translate(0, 0, 0.5);
        const aim = new THREE.InstancedMesh(ag2, new THREE.MeshLambertMaterial({ map: atex }), N), col = new THREE.Color(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
        all.forEach(([x, z, ry, len], i) => { qq.setFromAxisAngle(up, ry).multiply(tilt.setFromAxisAngle(X, 0.32)); M4.compose(v3.set(x, 3.05, z), qq, s3.set(len * 0.96, 1, 1.7)); aim.setMatrixAt(i, M4); aim.setColorAt(i, col.set(AW[i % AW.length])); });
        aim.castShadow = aim.receiveShadow = GFX_HIGH; scene.add(aim);
      }
    }
    // vertical blade signs with invented hotel names
    const NAMES = ['SEA BREEZE', 'BAY VIEW', 'MARINA', 'COROMANDEL', 'SURYA', 'MALLI', 'KADAL', 'NILA'];
    // every sign is painted into one big texture (16 across, 4 down) and all of them are one mesh: one draw call
    const COLS = 16, ROWS = Math.max(1, Math.ceil(signSpots.length / COLS)), atlas = document.createElement('canvas'); atlas.width = 128 * COLS; atlas.height = 512 * ROWS;
    const g = atlas.getContext('2d'), parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    signSpots.forEach((sp, i) => {
      const name = NAMES[i % NAMES.length], cx = (i % COLS) * 128, cy = Math.floor(i / COLS) * 512;
      const hex = '#' + new THREE.Color(sp.neon).getHexString();
      g.save(); g.translate(cx, cy);
      g.fillStyle = '#1a1028'; g.fillRect(0, 0, 128, 512); g.strokeStyle = hex; g.lineWidth = 6; g.strokeRect(8, 8, 112, 496);
      g.font = '700 64px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6fb'; g.shadowColor = hex; g.shadowBlur = 18;
      const step = 470 / name.length; for (let k = 0; k < name.length; k++) g.fillText(name[k], 64, 30 + step * (k + 0.5));
      g.restore();
      const y = Math.max(6, Math.min(sp.y, 9));
      for (const side of [0, 1]){
        const q = new THREE.PlaneGeometry(2.4, 9), uv = q.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % COLS + uv.getX(k)) / COLS, (ROWS - 1 - Math.floor(i / COLS) + uv.getY(k)) / ROWS);
        parts.push(q.toNonIndexed().applyMatrix4(M.compose(V.set(sp.x, y, sp.z + (side ? -0.04 : 0.04)), Q.setFromAxisAngle(Y, side * Math.PI), S)));
      }
    });
    if (parts.length){ const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(atlas), color: 0xffffff }); neonMats.push(mat); scene.add(new THREE.Mesh(weld(parts), mat)); }
  }

  /* ================= Chennai landmarks: temple gopurams, the Central station clock tower ================= */
  // gopuram: a tall stepped temple gateway tower, each storey painted and lined with little figures,
  // topped with a barrel-vault roof and golden kalasam pots. One merged mesh per tower keeps it cheap.
  const templeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const GOP_COLS = [0xf2d7a0, 0x6ac4c0, 0xf28a8a, 0xf5c45a, 0x9ab8f0, 0xf0a0c8];
  const FIG_COLS = [0xff5a5a, 0x3aa0ff, 0xffd166, 0x5ad18a, 0xffffff, 0xff8a2a, 0x8a6cff];
  function boxAt(w, h, d, x, y, z, col){ const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return paintGeo(g, col); }
  function makePagoda(x, z, tiers, s){
    const parts = [], n = tiers + 3, W0 = 10 * s, D0 = 6.5 * s, h = 2.3 * s;
    parts.push(boxAt(15 * s, 2 * s, 11 * s, 0, s, 0, 0x8a7a6a), boxAt(4 * s, 3.4 * s, 0.4 * s, 0, 1.7 * s, 5.5 * s, 0x2a1a16));
    let y = 2 * s;
    for (let t = 0; t < n; t++){
      const k = 1 - t * 0.085, w = W0 * k, d = D0 * k;
      parts.push(boxAt(w, h, d, 0, y + h / 2, 0, GOP_COLS[t % GOP_COLS.length]));
      parts.push(boxAt(w + 0.7 * s, 0.35 * s, d + 0.7 * s, 0, y + h - 0.1 * s, 0, 0xfff3e0));
      const cols = Math.max(3, Math.round(w / (1.3 * s)));
      for (let i = 0; i < cols; i++){ const fx = -w / 2 + (i + 0.5) * w / cols, fc = FIG_COLS[(i + t * 3) % FIG_COLS.length];
        for (const sz of [-1, 1]) parts.push(boxAt(0.55 * s, 1.15 * s, 0.35 * s, fx, y + h * 0.48, sz * (d / 2 + 0.12 * s), fc)); }
      y += h;
    }
    const w = W0 * (1 - n * 0.085), d = D0 * (1 - n * 0.085);
    const vault = new THREE.CylinderGeometry(d * 0.55, d * 0.55, w * 1.05, 14, 1, false, 0, Math.PI); vault.rotateZ(Math.PI / 2); vault.rotateX(-Math.PI / 2); vault.translate(0, y, 0);
    parts.push(paintGeo(vault, 0xe8a050));
    for (let i = 0; i < 5; i++){ const kx = (i - 2) * w * 0.22, pot = new THREE.SphereGeometry(0.42 * s, 10, 8); pot.translate(kx, y + d * 0.55 + 0.4 * s, 0); const tip = new THREE.ConeGeometry(0.2 * s, 0.9 * s, 8); tip.translate(kx, y + d * 0.55 + 1.15 * s, 0); parts.push(paintGeo(pot, 0xffc840), paintGeo(tip, 0xffc840)); }
    const m = new THREE.Mesh(mergeColored(parts), templeMat); m.castShadow = GFX_HIGH; m.receiveShadow = true; m.position.set(x, 0, z); scene.add(m);
    return { x0: x - 7.5 * s, x1: x + 7.5 * s, z0: z - 5.5 * s, z1: z + 5.5 * s, h: y };
  }
  // red-brick railway station with corner towers and a tall clock tower, in the style of Chennai's old buildings
  function makeStation(cx, cz, S){
    const parts = [], red = 0xb5382c, cream = 0xf2e6cf, dark = 0x24161c, roof = 0x7a2a22, W = S * 0.82, D = S * 0.32, H = 10;
    parts.push(boxAt(W, H, D, 0, H / 2, 0, red), boxAt(W + 0.5, 0.5, D + 0.5, 0, H, 0, cream), boxAt(W + 0.3, 0.35, D + 0.3, 0, 4.2, 0, cream), boxAt(W + 1.2, 0.6, D + 1.2, 0, 0.3, 0, 0x8a7a6a));
    for (let i = 0; i < Math.floor(W / 3.2); i++){ const x = -W / 2 + 1.6 + i * 3.2;
      for (const [y, hh] of [[2.2, 2.6], [6.9, 2.8]]) for (const sz of [-1, 1]){
        parts.push(boxAt(1.5, hh, 0.12, x, y, sz * (D / 2 + 0.05), dark));
        const arch = new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12, 1, false, -Math.PI / 2, Math.PI); arch.rotateX(Math.PI / 2); arch.translate(x, y + hh / 2, sz * (D / 2 + 0.05)); parts.push(paintGeo(arch, dark)); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){ const tx = sx * (W / 2 - 1.5), tz = sz * (D / 2 - 1.5);
      parts.push(boxAt(4, H + 5, 4, tx, (H + 5) / 2, tz, red), boxAt(4.5, 0.5, 4.5, tx, H + 5, tz, cream));
      const dome = new THREE.SphereGeometry(1.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(tx, H + 5.2, tz); parts.push(paintGeo(dome, roof));
      const sp = new THREE.ConeGeometry(0.25, 2, 8); sp.translate(tx, H + 8, tz); parts.push(paintGeo(sp, 0xffc840)); }
    // clock tower at the front centre
    const tz = D / 2 + 1.5, TH = H + 18;
    parts.push(boxAt(7, TH, 7, 0, TH / 2, tz, red), boxAt(7.6, 0.6, 7.6, 0, TH, tz, cream), boxAt(7.4, 0.4, 7.4, 0, H, tz, cream));
    for (const [fx, fz, ry] of [[0, tz + 3.55, 0], [3.55, tz, Math.PI / 2], [-3.55, tz, Math.PI / 2], [0, tz - 3.55, 0]]){
      const face = new THREE.CylinderGeometry(2.2, 2.2, 0.2, 24); face.rotateX(Math.PI / 2); face.rotateY(ry); face.translate(fx, TH - 3.2, fz); parts.push(paintGeo(face, 0xfffaf0));
      const hand1 = new THREE.BoxGeometry(0.18, 1.6, 0.1); hand1.translate(0, 0.7, 0.12); hand1.rotateY(ry); hand1.translate(fx, TH - 3.2, fz); parts.push(paintGeo(hand1, dark));
      const hand2 = new THREE.BoxGeometry(1.2, 0.16, 0.1); hand2.translate(0.5, 0, 0.13); hand2.rotateY(ry); hand2.translate(fx, TH - 3.2, fz); parts.push(paintGeo(hand2, dark)); }
    const top = new THREE.ConeGeometry(5.4, 7, 4); top.rotateY(Math.PI / 4); top.translate(0, TH + 3.5, tz); parts.push(paintGeo(top, roof));
    const spire = new THREE.ConeGeometry(0.35, 3, 8); spire.translate(0, TH + 8.5, tz); parts.push(paintGeo(spire, 0xffc840));
    const m = new THREE.Mesh(mergeColored(parts), templeMat); m.castShadow = GFX_HIGH; m.receiveShadow = true; m.position.set(cx, 0, cz); scene.add(m);
    const sign = makeLabel('CENTRAL STATION', '#ffd166', 26); sign.position.set(cx, TH + 13, cz + tz); scene.add(sign);
    return [{ x0: cx - W / 2, x1: cx + W / 2, z0: cz - D / 2, z1: cz + D / 2, h: H + 5 }, { x0: cx - 3.5, x1: cx + 3.5, z0: cz + tz - 3.5, z1: cz + tz + 3.5, h: TH }];
  }
  const stationPark = parks.filter(p => !p.sak).sort((a, b) => Math.hypot(a.x0 + a.S / 2 - 160, a.z0 + a.S / 2 - 60) - Math.hypot(b.x0 + b.S / 2 - 160, b.z0 + b.S / 2 - 60))[0];
  if (stationPark){ const p = stationPark, cx = p.x0 + p.S / 2, cz = p.z0 + p.S / 2; for (const B of makeStation(cx, cz - 4, p.S)) grid[p.i][p.j].push(B); }
  for (const p of parks) if (p.sak){ const cx = p.x0 + p.S / 2, cz = p.z0 + p.S / 2; const B = makePagoda(cx, cz, 3 + Math.floor(rand() * 3), 1); grid[p.i][p.j].push(B); pagodaSpots.push([cx, cz]); }
}
