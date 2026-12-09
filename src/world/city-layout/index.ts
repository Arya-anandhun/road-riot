// @ts-nocheck — converted from src/legacy/020-city-layout-ground-backdrop.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, clamp, game, rand } from '@core';

/** boots exactly where src/legacy/020-city-layout-ground-backdrop.js used to run (src/modules/index.ts) */
export const slot = '020-city-layout-ground-backdrop';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly ROADS: any;
    readonly XMIN: any;
    readonly ZMAX: any;
    readonly grid: any;
    readonly parks: any;
    readonly buildings: any;
    readonly pagodaSpots: any;
    readonly extraBoxes: any;
    valueNoise: any;
    noiseTexture: any;
    readonly noiseTex: any;
    readonly groundUni: any;
    readonly groundMat: any;
    readonly ground: any;
    readonly refl: any;
    readonly base: any;
    readonly base2: any;
    readonly waveTex: any;
    readonly waveTex2: any;
    readonly sea: any;
    readonly foamTex: any;
    readonly foam: any;
    readonly waterU: any;
    readonly WATER_SHORE: any;
    makeWaterMat: any;
    seaHeight: any;
    mountainGeo: any;
    readonly mountainMat: any;
    readonly skyU: any;
    readonly skyDome: any;
    readonly sunSprite: any;
    readonly cloudTex: any;
    readonly cloudU: any;
    readonly clouds: any;
  }
}

export function init(): void {
  const { GFX_HIGH, renderer, floatRT, scene, fog, CULL, dyn } = LG;
  provide({ get ROADS(){ return ROADS; }, get XMIN(){ return XMIN; }, get ZMAX(){ return ZMAX; },
    get grid(){ return grid; }, get parks(){ return parks; }, get buildings(){ return buildings; },
    get pagodaSpots(){ return pagodaSpots; }, get extraBoxes(){ return extraBoxes; }, valueNoise, noiseTexture,
    get noiseTex(){ return noiseTex; }, get groundUni(){ return groundUni; }, get groundMat(){ return groundMat; },
    get ground(){ return ground; }, get refl(){ return refl; }, get base(){ return base; },
    get base2(){ return base2; }, get waveTex(){ return waveTex; }, get waveTex2(){ return waveTex2; },
    get sea(){ return sea; }, get foamTex(){ return foamTex; }, get foam(){ return foam; },
    get waterU(){ return waterU; }, get WATER_SHORE(){ return WATER_SHORE; }, makeWaterMat, seaHeight, mountainGeo,
    get mountainMat(){ return mountainMat; }, get skyU(){ return skyU; }, get skyDome(){ return skyDome; },
    get sunSprite(){ return sunSprite; }, get cloudTex(){ return cloudTex; }, get cloudU(){ return cloudU; },
    get clouds(){ return clouds; } });
  /* ================= city layout ================= */
  const ROADS = []; for (let k = 0; k <= 12; k++) ROADS.push(-480 + 80 * k);
  const XMIN = -495, XMAX = 560, ZMIN = -755, ZMAX = 495;
  const grid = [], parks = [], buildings = [], pagodaSpots = [];
  const sakura = x => x < -150;
  for (let i = 0; i < 12; i++){ grid.push([]); for (let j = 0; j < 12; j++){
    grid[i].push([]);
    const x0 = -480 + 80 * i + 12, z0 = -480 + 80 * j + 12, S = 56, cx = x0 + S / 2, cz = z0 + S / 2;
    const sak = sakura(cx);
    const down = sak ? 0 : Math.max(0, 1 - Math.hypot(cx - 140, cz) / 320);
    if (rand() < (sak ? 0.22 : 0.09) && down < 0.6){ parks.push({ x0, z0, S, sak, i, j }); continue; }
    const add = (bx, bz, w, d) => {
      const h = sak ? 6 + rand() * 9 : 9 + rand() * 16 + down * down * (30 + rand() * 70);
      const b = { x0: bx, x1: bx + w, z0: bz, z1: bz + d, h, sak }; buildings.push(b); grid[i][j].push(b);
    };
    const r = rand();
    if (r < 0.3) add(x0 + 2, z0 + 2, S - 4, S - 4);
    else if (r < 0.6){ add(x0, z0, S, 26); add(x0, z0 + 30, 26, 26); if (rand() < .8) add(x0 + 30, z0 + 30, 26, 26); }
    else { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (rand() < .9) add(x0 + a * 30, z0 + b * 30, 26, 26); }
  }}
  const extraBoxes = [];   // park walls, guardrails, pagodas outside grid
  game.statics = [];        // circles: roadblocks, tyre stacks

  /* ================= ground ================= */
  const GT = 2048, GS = GT / 1000;
  const gc = document.createElement('canvas'); gc.width = gc.height = GT;
  {
    const g = gc.getContext('2d'); const P = v => (v + 500) * GS;
    g.fillStyle = '#8c877c'; g.fillRect(0, 0, GT, GT);
    for (const p of parks){ g.fillStyle = p.sak ? '#5f7f3c' : '#4f7a36'; g.fillRect(P(p.x0), P(p.z0), p.S * GS, p.S * GS); if (p.sak){ g.fillStyle = 'rgba(255,120,50,.35)'; for (let n = 0; n < 60; n++) g.fillRect(P(p.x0 + rand() * p.S), P(p.z0 + rand() * p.S), 3, 3); } }
    // sidewalks with paving joints and a bright kerb line
    g.fillStyle = '#8f8b82';
    for (const c of ROADS){ g.fillRect(P(c - 12.5), 0, 25 * GS, GT); g.fillRect(0, P(c - 12.5), GT, 25 * GS); }
    g.fillStyle = 'rgba(40,38,34,.28)';
    for (let v = -500; v < 500; v += 2.5) for (const c of ROADS){ g.fillRect(P(c - 12.5), P(v), 3.5 * GS, 1); g.fillRect(P(c + 9), P(v), 3.5 * GS, 1); g.fillRect(P(v), P(c - 12.5), 1, 3.5 * GS); g.fillRect(P(v), P(c + 9), 1, 3.5 * GS); }
    g.fillStyle = '#b8b4aa';
    for (const c of ROADS){ for (const s of [-9.4, 9]){ g.fillRect(P(c + s), 0, 0.4 * GS, GT); g.fillRect(0, P(c + s), GT, 0.4 * GS); } }
    g.fillStyle = '#45464a';
    for (const c of ROADS){ g.fillRect(P(c - 9), 0, 18 * GS, GT); g.fillRect(0, P(c - 9), GT, 18 * GS); }
    // asphalt patches and tyre-worn lanes
    for (const c of ROADS) for (const s of [-4.5, 4.5]){ g.fillStyle = 'rgba(22,22,24,.22)'; g.fillRect(P(c + s - 1.6), 0, 3.2 * GS, GT); g.fillRect(0, P(c + s - 1.6), GT, 3.2 * GS); }
    for (let n = 0; n < 500; n++){ const c = ROADS[Math.floor(Math.random() * ROADS.length)], s = -500 + Math.random() * 1000, o = (Math.random() - .5) * 14, w = 1.5 + Math.random() * 5, h = 1 + Math.random() * 4; g.fillStyle = Math.random() < .5 ? 'rgba(96,96,96,.3)' : 'rgba(22,22,24,.32)'; if (Math.random() < .5) g.fillRect(P(c + o), P(s), w * GS, h * GS); else g.fillRect(P(s), P(c + o), h * GS, w * GS); }
    g.strokeStyle = '#f2c14e'; g.lineWidth = 0.5 * GS; g.setLineDash([4 * GS, 5 * GS]);
    for (const c of ROADS){ g.beginPath(); g.moveTo(P(c), 0); g.lineTo(P(c), GT); g.stroke(); g.beginPath(); g.moveTo(0, P(c)); g.lineTo(GT, P(c)); g.stroke(); }
    g.setLineDash([]); g.strokeStyle = 'rgba(245,245,240,.6)'; g.lineWidth = 0.3 * GS;
    for (const c of ROADS) for (const s of [-8.2, 8.2]){ g.beginPath(); g.moveTo(P(c + s), 0); g.lineTo(P(c + s), GT); g.stroke(); g.beginPath(); g.moveTo(0, P(c + s)); g.lineTo(GT, P(c + s)); g.stroke(); }
    for (const a of ROADS) for (const b of ROADS){
      g.fillStyle = '#45464a'; g.fillRect(P(a - 9), P(b - 9), 18 * GS, 18 * GS);
      g.fillStyle = 'rgba(235,235,228,.42)';
      for (let k = -7; k <= 7; k += 2.4){ g.fillRect(P(a + k), P(b - 11.5), 1.2 * GS, 2.2 * GS); g.fillRect(P(a + k), P(b + 9.3), 1.2 * GS, 2.2 * GS); g.fillRect(P(a - 11.5), P(b + k), 2.2 * GS, 1.2 * GS); g.fillRect(P(a + 9.3), P(b + k), 2.2 * GS, 1.2 * GS); }
    }
  }
  const groundTex = new THREE.CanvasTexture(gc); groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // tileable value noise (cosmetic only, so it uses Math.random and leaves the seeded city layout alone)
  function valueNoise(S, octaves){
    const out = new Float32Array(S * S);
    const layers = octaves.map(([cells, amp]) => { const L = new Float32Array(cells * cells); for (let i = 0; i < L.length; i++) L[i] = Math.random(); return { cells, amp, L }; });
    let tot = 0; for (const o of layers) tot += o.amp;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      let v = 0;
      for (const { cells: n, amp, L } of layers){
        const fx = x / S * n, fy = y / S * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
        v += amp * ((L[y0 * n + x0] * (1 - sx) + L[y0 * n + x1] * sx) * (1 - sy) + (L[y1 * n + x0] * (1 - sx) + L[y1 * n + x1] * sx) * sy);
      }
      out[y * S + x] = v / tot;
    }
    return out;
  }
  function noiseTexture(S, octaves, asNormal, strength){
    const v = valueNoise(S, octaves), c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const k = (y * S + x) * 4, h = v[y * S + x];
      if (asNormal){
        const dx = (v[y * S + (x + 1) % S] - v[y * S + (x + S - 1) % S]) * strength, dy = (v[((y + 1) % S) * S + x] - v[((y + S - 1) % S) * S + x]) * strength, l = Math.hypot(dx, dy, 1);
        d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255;
      } else { d[k] = h * 255; d[k + 1] = v[((y + S / 2) % S) * S + (x + S / 3 | 0) % S] * 255; d[k + 2] = h * 255; }
      d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const noiseTex = noiseTexture(256, [[8, 1], [32, 0.5], [128, 0.25]]);
  // wet roads: a mirrored camera renders the city into a small texture that the road blends in by "wetness" and puddles
  const groundUni = { tRefl: { value: null }, tNoise: { value: noiseTex }, uTexMat: { value: new THREE.Matrix4() }, uWet: { value: 0 }, uReflOn: { value: 0 } };
  const groundMat = new THREE.MeshPhongMaterial({ map: groundTex, shininess: 30, specular: 0x222222 });
  groundMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, groundUni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTexMat; varying vec4 vReflUv; varying vec2 vWXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 rwp = modelMatrix * vec4(transformed, 1.0); vReflUv = uTexMat * rwp; vWXZ = rwp.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl, tNoise; uniform float uWet, uReflOn; varying vec4 vReflUv; varying vec2 vWXZ;')
      .replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D( map, vMapUv ); diffuseColor *= sampledDiffuseColor;   // = map_fragment, keeping the texel (r154 dropped the name)
      float nz = texture2D(tNoise, vWXZ * 0.37).r, nz2 = texture2D(tNoise, vWXZ * 0.031).r;
      float pud = smoothstep(0.42, 0.62, texture2D(tNoise, vWXZ * 0.011 + 0.3).g);
      float wetK = uWet * (0.3 + 0.7 * pud);
      diffuseColor.rgb *= (0.84 + nz * 0.24 + (nz2 - 0.5) * 0.14) * (1.0 - wetK * 0.4);
      // close-up detail, faded out with distance so it never shimmers: asphalt grain with bright stone chips, a few
      // thin cracks and darker repair patches on the roads; paving slabs with joints on the footpaths
      {
        float lum = dot(sampledDiffuseColor.rgb, vec3(0.3333)), sat = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b)) - min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));
        float road = (1.0 - smoothstep(0.22, 0.32, lum)) * (1.0 - smoothstep(0.04, 0.09, sat));
        float walk = smoothstep(0.44, 0.5, lum) * (1.0 - smoothstep(0.6, 0.66, lum)) * (1.0 - smoothstep(0.05, 0.1, sat));
        float nearK = 1.0 - smoothstep(25.0, 110.0, length(vViewPosition));
        float g1 = texture2D(tNoise, vWXZ * 2.7).r, g2 = texture2D(tNoise, vWXZ * 8.3 + 0.37).g;
        float chips = smoothstep(0.72, 0.86, g2) * nearK;
        float crk = (1.0 - smoothstep(0.0, 0.018, abs(texture2D(tNoise, vWXZ * 0.11).r - 0.5))) * smoothstep(0.58, 0.72, texture2D(tNoise, vWXZ * 0.021 + 0.5).g);
        float patchK = smoothstep(0.66, 0.7, texture2D(tNoise, vWXZ * 0.035 + 0.21).r) * 0.14;
        diffuseColor.rgb *= mix(1.0, (1.0 + (g1 - 0.5) * 0.24 * nearK) * (1.0 + chips * 0.32) * (1.0 - crk * 0.3) * (1.0 - patchK), road);
        vec2 tl = fract(vWXZ / 1.25), tid = floor(vWXZ / 1.25);
        float joint = (1.0 - smoothstep(0.0, 0.035, min(min(tl.x, 1.0 - tl.x), min(tl.y, 1.0 - tl.y)))) * nearK;
        float th = fract(sin(dot(tid, vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= mix(1.0, (0.9 + th * 0.16) * (1.0 - joint * 0.32) * (1.0 + (g1 - 0.5) * 0.12), walk);
      }`)
      .replace('#include <envmap_fragment>', `#include <envmap_fragment>
      float fres = 0.2 + 0.8 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      vec2 wob = (texture2D(tNoise, vWXZ * 0.45).rg - 0.5) * 0.02 * (1.0 - pud * 0.7);
      vec3 rc = texture2D(tRefl, vReflUv.xy / vReflUv.w + wob).rgb;
      float ra = wetK * fres * uReflOn;
      outgoingLight = outgoingLight * (1.0 - ra * 0.5) + rc * ra * 0.9;`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const refl = (() => {
    const rt = GFX_HIGH ? new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType }) : null;
    if (rt) groundUni.tRefl.value = rt.texture; else groundUni.tRefl.value = noiseTex;
    const cam = new THREE.PerspectiveCamera(), p = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(), sz = new THREE.Vector2();
    const hide = [ground];
    let fresh = false;   // the mirror picture was drawn last frame
    function update(srcCam, wet){
      groundUni.uWet.value = wet;
      if (!rt || wet < 0.03 || dyn.noRefl){ groundUni.uReflOn.value = 0; fresh = false; return; }
      groundUni.uReflOn.value = 1;
      renderer.getDrawingBufferSize(sz); const w = Math.max(1, sz.x >> 1), h = Math.max(1, sz.y >> 1);
      if (rt.width !== w || rt.height !== h){ rt.setSize(w, h); fresh = false; }
      // the mirror picture is drawn every other frame (it is a second drawing of the whole city: about a third of a frame's
      // work in the rain and every night on High). In between, the last one is used with the camera it was drawn with
      // (uTexMat), so it stays in place on the road; nobody can see it is 1/30 s old under the ripples.
      if (fresh){ fresh = false; return; }
      fresh = true;
      srcCam.updateMatrixWorld(); p.setFromMatrixPosition(srcCam.matrixWorld); srcCam.getWorldDirection(d);
      const Y2 = 2 * (refl.planeY || 0);   // the mirror can sit at a lake's level (group AF), not just the sea's
      cam.position.set(p.x, Y2 - p.y, p.z); up.set(0, 1, 0).applyQuaternion(srcCam.quaternion); up.y = -up.y; cam.up.copy(up);
      cam.lookAt(p.x + d.x, Y2 - (p.y + d.y), p.z + d.z);
      cam.fov = srcCam.fov; cam.aspect = srcCam.aspect; cam.near = srcCam.near; cam.far = srcCam.far; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      groundUni.uTexMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const bg = scene.background; scene.background = fog.color;
      for (const o of hide) o.userData.wasVis = o.visible, o.visible = false;
      // group T: the reflection is soft and half-size, so far things and small bits are left out of it
      CULL.from(cam, Math.min(fog.far, 420), 6, h); CULL.im = 110;
      renderer.setRenderTarget(rt); renderer.render(scene, cam); CULL.off();
      for (const o of hide) o.visible = o.userData.wasVis;
      scene.background = bg;
    }
    return { update, hide, on: !!rt };
  })();
  // the land around the city sits just under the city ground; polygon offset pushes it back in the depth test so it can never show through the streets
  const base = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x6f7a48, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8 }));
  base.rotation.x = -Math.PI / 2; base.position.set(-2400, -0.05, 0); base.scale.set(5480 / 6000, 1, 1); base.position.x = -5400 + 2740; scene.add(base);
  const base2 = new THREE.Mesh(new THREE.PlaneGeometry(520, 3000), base.material); base2.rotation.x = -Math.PI / 2; base2.position.set(340, -0.05, -1500 + 495); scene.add(base2);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(75, 1000), new THREE.MeshLambertMaterial({ color: 0xc9b08a }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(537.5, 0.01, 0); scene.add(sand);
  // sea: two scrolling wave normal maps give moving sparkles where the sun and neon hit the water
  const waveTex = noiseTexture(256, [[16, 1], [48, 0.45]], true, 5); waveTex.repeat.set(1900, 1900);
  const waveTex2 = waveTex.clone(); waveTex2.needsUpdate = true; waveTex2.repeat.set(90, 180);
  const seaMat = new THREE.MeshPhongMaterial({ color: 0x1f6f9a, shininess: 160, specular: 0xffffff, normalMap: waveTex, normalScale: new THREE.Vector2(0.55, 0.55) });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000, 120, 120), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set(3000, -0.2, 0); scene.add(sea);
  // shallow turquoise water next to the beach
  const shallow = new THREE.Mesh(new THREE.PlaneGeometry(60, 1000), new THREE.MeshPhongMaterial({ color: 0x3fc0c0, transparent: true, opacity: 0.55, shininess: 120, specular: 0xffffff, normalMap: waveTex2, normalScale: new THREE.Vector2(0.4, 0.4), depthWrite: false }));
  shallow.rotation.x = -Math.PI / 2; shallow.position.set(604, -0.12, 0); scene.add(shallow);
  const foamTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); for (let n = 0; n < 900; n++){ const x = Math.random() * 64, y = Math.random() * 512; g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7 * (1 - x / 64)})`; g.beginPath(); g.ellipse(x * (1 - x / 140), y, 2 + Math.random() * 5, 1 + Math.random() * 8, 0, 0, Math.PI * 2); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8); return t; })();
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(9, 1000), new THREE.MeshBasicMaterial({ map: foamTex, color: 0xfff0f5, transparent: true, opacity: .75, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(577, 0.03, 0); scene.add(foam);
  /* water: one shader for the sea, lagoons and pools. Swells are real deep-water waves (longer waves travel faster,
     speed = sqrt(g·wavelength/2π)) and get calmer near the shore; the surface reflects the sky more at low angles
     (Fresnel), glitters where the sun hits it, goes turquoise over the shallows and breaks into foam at the beach */
  const WAVES = [[-0.95, 0.3, 46, 0.26], [-0.7, -0.71, 27, 0.14], [-0.45, 0.89, 16, 0.08], [0.2, -0.98, 9.5, 0.045], [-0.99, -0.1, 5.5, 0.022]].map(([dx, dz, L, A], i) => {
    const k = Math.PI * 2 / L; return { dx, dz, k, A, w: Math.sqrt(9.81 * k), ph: i * 1.7 }; });
  const WATER_SHORES = [];   // land the waves break against: [x, z, radius]
  const waterU = { uTime: { value: 0 }, uAmp: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
    uLight: { value: 1 }, uRain: { value: 0 }, uBr: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) }, uIsl: { value: Array.from({ length: 16 }, () => new THREE.Vector3(1e6, 1e6, 0)) }, tN: { value: null } };
  const WAVE_GLSL = WAVES.map(w => `{ float a = ${(w.dx * w.k).toFixed(5)} * p.x + ${(w.dz * w.k).toFixed(5)} * p.y - ${w.w.toFixed(5)} * uTime + ${w.ph.toFixed(2)}; h += ${w.A} * sin(a); d += ${w.A} * cos(a) * vec2(${(w.dx * w.k).toFixed(5)}, ${(w.dz * w.k).toFixed(5)}); }`).join('\n');
  const WATER_SHORE = `uniform vec3 uIsl[16]; uniform vec4 uBr[6];
  float boxD(vec2 p, vec2 a, vec2 b){ vec2 q = max(a - p, p - b); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
  float shoreD(vec2 p){
    float d = boxD(p, vec2(-500.0, -760.0), vec2(575.0, 497.0));
    d = min(d, boxD(p, vec2(-5400.0, -3000.0), vec2(80.0, 3000.0)));   // the countryside west of the city
    d = min(d, boxD(p, vec2(80.0, -2505.0), vec2(600.0, -497.0)));     // land north of the city round the stunt park
    d = min(d, boxD(p, vec2(617.0, -483.0), vec2(768.0, 483.0)));   // airport pier
    d = min(d, boxD(p, vec2(555.0, -13.0), vec2(635.0, 13.0)));     // bridge from the beach to the pier
    for (int i = 0; i < 6; i++){ vec2 a = uBr[i].xy, b = uBr[i].zw, ab = b - a; float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); d = min(d, length(p - a - ab * t) - 11.0); }   // sea bridges
    for (int i = 0; i < 16; i++) d = min(d, length(p - uIsl[i].xy) - uIsl[i].z);
    return d; }`;
  const WATER_COMMON = `uniform float uTime, uAmp; ${WATER_SHORE}
  vec3 swell(vec2 p){ float h = 0.0; vec2 d = vec2(0.0); ${WAVE_GLSL} return vec3(h, d); }`;
  function makeWaterMat(pool, shallowHex){
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uPool: { value: pool ? 1 : 0 }, uShal: { value: new THREE.Color(shallowHex || 0x2f9c98) } }]);
    for (const k in waterU) u[k] = waterU[k];
    return new THREE.ShaderMaterial({ uniforms: u, fog: true,
      vertexShader: `${WATER_COMMON} uniform float uPool; varying vec3 vW; varying float vShore0; varying vec2 vD;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); float sd = uPool > 0.5 ? 60.0 : shoreD(w.xz);
        float fade = uPool > 0.5 ? 0.0 : uAmp * smoothstep(-2.0, 30.0, sd) * (0.35 + 0.65 * smoothstep(-2.0, 120.0, sd)) * (1.0 - smoothstep(250.0, 700.0, distance(w.xz, cameraPosition.xz)));
        vec3 s = swell(w.xz); w.y += s.x * fade; vW = w.xyz; vShore0 = sd; vD = s.yz * fade;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
      fragmentShader: `uniform vec3 uSun, uSunCol, uZen, uHor, uShal; uniform float uLight, uRain, uPool, uTime; uniform sampler2D tN; varying vec3 vW; varying float vShore0; varying vec2 vD;
      ${WATER_SHORE}
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        // under land the sea is never drawn (the land sits only a hand's width above it, too close to trust the depth test far away)
        float vShore = uPool > 0.5 ? 60.0 : shoreD(vW.xz); if (vShore < -1.5) discard;
        float dist = distance(vW, cameraPosition), far = smoothstep(150.0, 2500.0, dist);
        // ripples: two scrolling detail layers, plus rain pocking the surface; they blur out with distance like real water
        vec3 n1 = texture2D(tN, vW.xz * 0.045 + vec2(0.021, 0.013) * uTime).xyz * 2.0 - 1.0, n2 = texture2D(tN, vW.xz * 0.13 - vec2(0.017, 0.031) * uTime).xyz * 2.0 - 1.0;
        vec3 n3 = texture2D(tN, vW.xz * 0.9 + vec2(uTime * 0.7, -uTime * 0.4)).xyz * 2.0 - 1.0;
        vec2 det = (n1.xy * 0.55 + n2.xy * 0.35 + n3.xy * uRain * 0.9) * (1.0 - far * 0.8) * (uPool > 0.5 ? 0.35 : 1.0);
        vec3 n = normalize(vec3(-vD.x - det.x * 0.35, 1.0, -vD.y - det.y * 0.35));
        vec3 V = normalize(cameraPosition - vW); float ndv = max(dot(n, V), 0.0);
        float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0); fres = mix(fres, 0.5, far * 0.5) * (1.0 - uRain * 0.25);
        vec3 R = reflect(-V, n); R.y = abs(R.y);
        vec3 sky = mix(uHor, uZen, pow(clamp(R.y, 0.0, 1.0), 0.5));
        float sd = max(dot(R, normalize(uSun)), 0.0), glint = pow(sd, 900.0) * 9.0 + pow(sd, 90.0) * 0.35 + pow(sd, 12.0) * 0.06;
        float shallow = uPool > 0.5 ? 0.85 : exp(-max(vShore, 0.0) / 38.0);
        vec3 deep = vec3(0.035, 0.16, 0.22), body = mix(deep, uShal, shallow) * (0.25 + 0.75 * uLight);
        // light passing through the thin crest of a swell turns it green-blue
        body += vec3(0.02, 0.09, 0.08) * clamp(vD.x * 2.0 + vD.y, 0.0, 1.0) * uLight;
        vec3 col = mix(body, sky, fres) + uSunCol * glint * (1.0 - uRain * 0.85);
        // foam: lines of broken waves rolling up to the beach, and whitecaps far out when the wind is strong
        if (uPool < 0.5){
          float fn = vnoise(vW.xz * 0.35 + uTime * 0.3) * 0.6 + vnoise(vW.xz * 1.3 - uTime * 0.2) * 0.4;
          float band = smoothstep(0.55, 0.95, sin(vShore * 0.55 + uTime * 1.25) * 0.5 + 0.5 + fn * 0.5 - 0.3);
          float foam = smoothstep(16.0, 1.0, vShore) * band + smoothstep(3.0, -1.0, vShore) * 0.85 * fn;
          foam += smoothstep(0.82, 0.95, fn) * smoothstep(0.6, 1.4, uRain + 0.4) * (1.0 - far) * 0.6;
          col = mix(col, vec3(0.9, 0.93, 0.95) * (0.3 + 0.7 * uLight), clamp(foam, 0.0, 1.0) * 0.9);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  }
  waterU.tN.value = waveTex; const waterMat = makeWaterMat(false);
  // the sea mesh is a disc of rings, fine near the middle and coarse far out; it follows the camera, so there are lots of
  // small triangles to carry the waves wherever you are, and it still reaches the horizon
  {
    const RINGS = 100, SEG = 160, pos = [0, 0, 0], idx = [], a0 = 0.55 / 0.09;
    for (let k = 1; k <= RINGS; k++){ const r = a0 * (Math.pow(1.09, k) - 1); for (let j = 0; j < SEG; j++){ const a = j / SEG * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let j = 0; j < SEG; j++) idx.push(0, 1 + (j + 1) % SEG, 1 + j);
    for (let k = 1; k < RINGS; k++) for (let j = 0; j < SEG; j++){ const a = 1 + (k - 1) * SEG + j, b = 1 + (k - 1) * SEG + (j + 1) % SEG; idx.push(a, b, b + SEG, a, b + SEG, a + SEG); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    sea.geometry.dispose(); sea.geometry = g; sea.rotation.x = 0; sea.material = waterMat; sea.frustumCulled = false; sea.userData.dynamic = true;
    shallow.visible = false; foam.visible = false;
  }
  // height of the sea at a point (the same waves as the shader), so boats ride the swell
  function seaHeight(x, z){
    let h = 0, dx = 0, dz = 0; const t = waterU.uTime.value;
    for (const w of WAVES){ const a = w.dx * w.k * x + w.dz * w.k * z - w.w * t + w.ph; h += w.A * Math.sin(a); const c = w.A * Math.cos(a); dx += c * w.dx * w.k; dz += c * w.dz * w.k; }
    const A = waterU.uAmp.value; return { h: -0.2 + h * A, dx: dx * A, dz: dz * A };
  }
  // wet sand strip where the waves reach
  const wetSand = new THREE.Mesh(new THREE.PlaneGeometry(12, 1000), new THREE.MeshPhongMaterial({ color: 0xb89c76, shininess: 60, specular: 0x555544, transparent: true, opacity: 0.8 }));
  wetSand.rotation.x = -Math.PI / 2; wetSand.position.set(569, 0.015, 0); scene.add(wetSand);

  /* ================= backdrop: mountain, hills, sun ================= */
  // a natural mountain: ridges and gullies round the sides, concave slopes and a rounded top instead of a perfect cone;
  // green forest low down, bare rock on the steep upper slopes, snow only where asked for
  function mountainGeo(R, H, low, high, snow, seed, haze, hk){
    const RINGS = 20, SEG = 80, pos = [], col = [], idx = [], c = new THREE.Color(), lo = new THREE.Color(low), hi = new THREE.Color(high), rock = new THREE.Color('#6e675c'), sn = snow ? new THREE.Color(snow) : null, hz = haze ? new THREE.Color(haze) : null;
    const ridge = a => 1 + 0.17 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 7 + seed * 2.3) + 0.05 * Math.sin(a * 13 + seed * 0.7);
    const hAt = (u, a) => u >= 1 ? -1 : H * (0.5 * Math.exp(-4.2 * u * u) + 0.5 * Math.pow(1 - u, 1.7)) * (1 + 0.07 * Math.sin(u * 17 + a * 9 + seed) * u);
    pos.push(0, hAt(0, 0) * 0.97, 0); col.push(...(sn ? sn : hi).toArray());
    for (let k = 1; k <= RINGS; k++) for (let j = 0; j < SEG; j++){
      const a = j / SEG * Math.PI * 2, rr = ridge(a), u = k / RINGS * 1.02, r = R * rr * u, y = Math.max(-1, hAt(u, a + Math.sin(u * 6) * 0.08)), t = Math.max(0, y) / H;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      const gully = 0.5 + 0.5 * Math.sin(a * 11 + seed * 3 + u * 4), steep = t > 0.35 && t < 0.8 ? gully * 0.6 : 0;
      c.copy(lo).lerp(hi, Math.min(1, t * 1.6)).lerp(rock, clamp((t - 0.45) * 1.6, 0, 0.85) * (0.5 + 0.5 * gully) + steep * 0.2);
      if (sn && t > 0.6 + Math.sin(a * 7 + seed) * 0.06 - gully * 0.08) c.copy(sn);
      if (hz) c.lerp(hz, hk);
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < SEG; j++) idx.push(0, 1 + (j + 1) % SEG, 1 + j);
    for (let k = 1; k < RINGS; k++) for (let j = 0; j < SEG; j++){ const a = 1 + (k - 1) * SEG + j, b = 1 + (k - 1) * SEG + (j + 1) % SEG, c2 = a + SEG, d = b + SEG; idx.push(a, b, d, a, d, c2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const mountainMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  {
    // the low green Eastern Ghats far inland, softened by Chennai's humid haze
    const m = new THREE.Mesh(mountainGeo(560, 170, '#3d5a35', '#5d7148', null, 1.3, '#b4c2c8', 0.5), mountainMat); m.position.set(-1900, -1, -260); scene.add(m);
    for (let k = 0; k < 9; k++){ const r = 200 + rand() * 240, h = 45 + rand() * 75; const hm = new THREE.Mesh(mountainGeo(r, h, '#46603a', '#61744c', null, k * 1.7, '#bcc8cc', 0.58), mountainMat); hm.position.set(-1500 - rand() * 300, -1, -1100 + k * 260 + rand() * 80); scene.add(hm); }
  }
  // sky dome: colour by height above the horizon, a pale hazy band low down (thicker on humid days) and a soft glow round the sun
  const skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uHaze: { value: 0.35 } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3400, 32, 24), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop, uMid, uBot, uSun, uSunCol; uniform float uHaze; varying vec3 vD;
    void main(){ float e = vD.y, band = 0.06 + uHaze * 0.16;
      vec3 c = mix(uMid, uTop, smoothstep(band, 0.85, e)); c = mix(uBot, c, smoothstep(-0.02, band * 1.6, e));
      float sd = max(dot(normalize(vD), normalize(uSun)), 0.0); c += uSunCol * (pow(sd, 6.0) * 0.18 + pow(sd, 60.0) * 0.35) * (0.5 + uHaze);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  skyDome.renderOrder = -2; skyDome.frustumCulled = false; skyDome.userData.dynamic = true; scene.add(skyDome);
  const sunTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gl = g.createRadialGradient(128, 128, 60, 128, 128, 128); gl.addColorStop(0, 'rgba(255,230,200,.55)'); gl.addColorStop(1, 'rgba(255,150,170,0)'); g.fillStyle = gl; g.fillRect(0, 0, 256, 256);
    const gr = g.createLinearGradient(0, 40, 0, 216); gr.addColorStop(0, '#fff6e0'); gr.addColorStop(1, '#ffc0a0'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 70, 0, Math.PI * 2); g.fill();
    return new THREE.CanvasTexture(c); })();
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, transparent: true })); sunSprite.scale.set(700, 700, 1); scene.add(sunSprite);
  sunSprite.renderOrder = -1;
  // clouds: one big layer high above the city that follows the camera; the cloud pattern stays put in the world and drifts with the wind
  const cloudTex = (() => { const S = 256, v = valueNoise(S, [[4, 1], [8, 0.55], [16, 0.3], [32, 0.16], [64, 0.08]]), c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), img = g.createImageData(S, S); for (let i = 0; i < S * S; i++){ const n = v[i] * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = n; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const cloudU = { tCloud: { value: cloudTex }, uWind: { value: new THREE.Vector2() }, uCov: { value: 0.52 }, uLit: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.75, 0.8, 0.88) }, uOp: { value: 1 } };
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShaderMaterial({ uniforms: cloudU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tCloud; uniform vec2 uWind; uniform float uCov, uOp; uniform vec3 uLit, uShade; varying vec3 vW;
    void main(){
      vec2 p = vW.xz / 2400.0 + uWind;
      float n = texture2D(tCloud, p).r * 0.75 + texture2D(tCloud, p * 3.1 + 0.37).r * 0.25;
      float a = smoothstep(uCov, uCov + 0.2, n);
      float r = length(vW.xz - cameraPosition.xz) / 4300.0;
      a *= 1.0 - smoothstep(0.45, 1.0, r);
      vec3 col = mix(uShade, uLit, smoothstep(uCov + 0.05, uCov + 0.35, n));
      col = mix(col, uShade * 1.05, smoothstep(0.3, 1.0, r) * 0.5);
      gl_FragColor = vec4(col, a * uOp);
    }` }));
  clouds.rotation.x = -Math.PI / 2; clouds.position.y = 650; clouds.frustumCulled = false; scene.add(clouds);
}
