// @ts-nocheck — converted from src/legacy/680-AP-surfaces-haze.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, clamp, game, lerp, onHook } from '@core';

/** boots exactly where src/legacy/680-AP-surfaces-haze.js used to run (src/modules/index.ts) */
export const slot = '680-AP-surfaces-haze';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    apWallHQ: any;
    readonly AP_HZP: any;   // read by the smoke test (__ev)
  }
}

export function init(): void {
  const { GFX_HIGH, GFX_ULTRA, dyn, skyU, cloudU, scene, fog, sunDir, buildings, groundUni, groundMat, beachDistrict, tileRoofMat, fadeParts,
    paintGeo, mergeColored, inBuilding } = L;
  provide({ apWallHQ, get AP_HZP(){ return AP_HZP; } });
  // ---
  /*@@JS_AP@@*/
  /* ===== group AP: real-looking surfaces, building clutter and distance haze =====
     1. Ground (High): worn lane paint, oil drips and skid marks in the lanes, pavement stains, patchy sun-dried grass,
        and a bumpy surface (asphalt grain, cracks, paving joints) that catches the sun; asphalt is dull, paint and tyre tracks a bit slicker.
     2. Walls (High): every building gets its own faded paint shade, damp patches near the ground, peeling paint showing old
        plaster or brick, and plaster grain lit by the sun; flat roofs get clay weathering tiles or stained concrete;
        sloped roofs get rows of clay tiles.
     3. Clutter (High): TV antennas, dish antennas and clothes lines on the roofs, washing hung over balcony railings.
     4. Haze (all): air between you and far things turns blue-grey (stronger on hot, humid afternoons and in the wet);
        near things stay crisp. No extra draw calls for 1, 2 and 4. */
  const AP_SUN = { value: sunDir };
  const AP_HZP = { x: 0, y: 400, z: 25, w: 0 }, AP_HZC = { x: 0.6, y: 0.66, z: 0.75 };   // shared by every material (plain objects are not copied per material)
  function apWallHQ(sh, mat){
    if (!GFX_HIGH) return;
    sh.uniforms.apSun = AP_SUN;
    sh.fragmentShader = (mat.userData.apPlaster ? '#define AP_PLASTER\n' : '') + sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 apSun;')
      .replace('#include <emissivemap_fragment>', `{
      float apId = floor(vMapUv.x / 32.0);
      float h1 = fract(sin(apId * 12.9898 + 4.1) * 43758.5453), h2 = fract(h1 * 57.31 + 0.13), h3 = fract(h2 * 23.17 + 0.71);
      float apNear = 1.0 - smoothstep(18.0, 75.0, length(vFW - cameraPosition));
      if (vFN.y > 0.6){
        // flat roofs: about half have pressed-clay weathering tiles, the rest bare concrete; both with dark water marks
        vec2 tp = vFW.xz / 0.6, tf = fract(tp), ti = floor(tp);
        float th = fract(sin(dot(ti, vec2(12.9898, 78.233))) * 43758.5453);
        float jn = 1.0 - smoothstep(0.0, 0.07, min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y)));
        float wm = texture2D(tNoise, vFW.xz * 0.021 + h1).r;
        vec3 tile = vec3(0.47, 0.34, 0.28) * (0.84 + th * 0.26) * (1.0 - jn * 0.35 * (0.25 + 0.75 * apNear));
        tile = mix(tile, vec3(0.36, 0.34, 0.31), 0.25 + smoothstep(0.4, 0.8, wm) * 0.45);
        #ifdef AP_PLASTER
          diffuseColor.rgb = mix(diffuseColor.rgb, tile, step(0.68, h2));
        #endif
        diffuseColor.rgb *= 1.0 - smoothstep(0.55, 0.78, wm) * 0.3;
      } else {
        vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
        // sun-faded paint: a bit less bright, and every building a slightly different shade
        c = mix(vec3(l), c, 0.68 + h1 * 0.22) * (0.86 + h2 * 0.22) * mix(vec3(1.0), vec3(1.05, 1.0, 0.9), h3 * 0.7);
        float wx = vFW.x * abs(vFN.z) + vFW.z * abs(vFN.x);
        #ifdef AP_PLASTER
          // rising damp: a dark greenish band at the foot of the wall with a ragged top
          float dn = texture2D(tNoise, vec2(wx * 0.23, 0.17 + h3)).r;
          float damp = (1.0 - smoothstep(0.3 + dn * 1.5, 0.8 + dn * 2.2, vFW.y)) * (0.45 + h1 * 0.55);
          c = mix(c, c * vec3(0.58, 0.63, 0.55), damp * 0.85);
          // peeling paint: old grey plaster (or brick, up close on some buildings) shows through, with a pale lifted edge
          float pn = texture2D(tNoise, vec2(wx, vFW.y) * 0.12 + h2 * 5.0).g, pt = 0.72 - h3 * 0.04;
          float pz = smoothstep(0.5, 0.7, texture2D(tNoise, vec2(wx, vFW.y) * 0.02 + h1 * 3.0).r) * step(0.35, h3);   // only some walls, in a few areas
          float peel = smoothstep(pt, pt + 0.012, pn) * pz, pedge = smoothstep(pt - 0.014, pt, pn) * pz * (1.0 - peel);
          vec2 bp = vec2(wx / 0.24, vFW.y / 0.085); bp.x += mod(floor(bp.y), 2.0) * 0.5; vec2 bf = fract(bp);
          float mort = 1.0 - smoothstep(0.0, 0.1, min(min(bf.x, 1.0 - bf.x) * 0.36, min(bf.y, 1.0 - bf.y)));
          vec3 brick = mix(vec3(0.56, 0.29, 0.21) * (0.82 + fract(sin(dot(floor(bp), vec2(7.13, 3.71))) * 917.3) * 0.32), vec3(0.6, 0.58, 0.54), mort);
          vec3 under = mix(vec3(0.74, 0.72, 0.67), brick, apNear * step(0.45, h1));
          c = mix(c, under, peel * 0.9) * (1.0 + pedge * 0.22);
          // black monsoon streaks running down from the top of the wall
          float sk = texture2D(tNoise, vec2(wx * 0.37, 0.61)).g;
          c *= 1.0 - smoothstep(0.55, 0.85, sk) * (0.35 * smoothstep(0.0, 1.0, (vFW.y - 2.0) * 0.08)) * h2;
        #endif
        // plaster grain catching the sun: two extra noise taps make a cheap bump
        vec2 gp = vec2(wx, vFW.y) * 1.7; float g0 = texture2D(tNoise, gp).r;
        float gu = texture2D(tNoise, gp + vec2(0.025, 0.0)).r - g0, gv = texture2D(tNoise, gp + vec2(0.0, 0.025)).r - g0;
        vec3 tW = normalize(vec3(-vFN.z, 0.0, vFN.x) + 1e-5);
        c *= 1.0 + clamp((gu * dot(apSun, tW) + gv * apSun.y) * 7.0, -0.25, 0.25) * apNear;
        diffuseColor.rgb = c;
      }
    }
    #include <emissivemap_fragment>`);
    if (!GFX_ULTRA) return;
    // Ultra: window panes reflect the sky, the drifting clouds and the sun. The panes are the blue-grey bits of the wall picture;
    // each one is tilted a tiny bit differently, like real windows
    Object.assign(sh.uniforms, { ugTop: skyU.uTop, ugMid: skyU.uMid, ugBot: skyU.uBot, ugSunC: skyU.uSunCol, tCloud: cloudU.tCloud, uWind: cloudU.uWind, uCov: cloudU.uCov, ugLit: cloudU.uLit, uUltraK: dyn.ultraK });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 ugTop, ugMid, ugBot, ugSunC, ugLit; uniform sampler2D tCloud; uniform vec2 uWind; uniform float uCov, uUltraK;')
      .replace('#include <opaque_fragment>', `if (uUltraK > 0.5 && abs(vFN.y) < 0.5){
        float uD = length(vFW - cameraPosition), pane;
        #ifdef AP_PLASTER
          // Chennai walls: the panes of the 4 x 8 windows in the picture (src/world/buildings chennaiFacade), behind their bars
          vec2 uq = fract(vec2(vMapUv.x * 4.0, -vMapUv.y * 8.0)) * vec2(64.0, 32.0);
          pane = step(19.0, uq.x) * step(uq.x, 45.0) * step(11.0, uq.y) * step(uq.y, 27.0);
          pane *= 1.0 - (1.0 - step(0.24, fract((uq.x - 23.0) / 5.0))) * (1.0 - smoothstep(25.0, 60.0, uD)) * 0.8;
        #else
          vec3 ug = texture2D(map, vMapUv).rgb; float ud = ug.b - ug.r;
          pane = smoothstep(0.07, 0.13, ud) * smoothstep(0.4, 0.5, (ug.b - ug.g) / max(ud, 0.01));
        #endif
        pane *= 1.0 - smoothstep(180.0, 420.0, uD);
        if (pane > 0.01){
          vec2 uc = floor(vMapUv * 8.0); float u1 = fract(sin(dot(uc, vec2(12.9898, 78.233))) * 43758.5453), u2 = fract(u1 * 61.7);
          vec3 uV = normalize(vFW - cameraPosition), uN = normalize(vFN + vec3(u1 - 0.5, (u2 - 0.5) * 0.7, u2 - 0.5) * 0.05), uR = reflect(uV, uN);
          float uF = 0.3 + 0.7 * pow(1.0 - abs(dot(uV, uN)), 4.0);
          vec3 us = mix(ugMid, ugTop, smoothstep(0.1, 0.85, uR.y)); us = mix(ugBot, us, smoothstep(-0.02, 0.2, uR.y));
          if (uR.y > 0.04){ vec2 cp = (vFW.xz + uR.xz / uR.y * 650.0) / 2400.0 + uWind; float cn = texture2D(tCloud, cp).r * 0.75 + texture2D(tCloud, cp * 3.1 + 0.37).r * 0.25; us = mix(us, ugLit, smoothstep(uCov, uCov + 0.25, cn) * smoothstep(0.04, 0.3, uR.y) * 0.75); }
          us *= mix(0.45, 1.0, smoothstep(-0.05, 0.12, uR.y));   // low down they see the other side of the street, not the sky
          float uS = max(dot(uR, normalize(apSun)), 0.0); us += ugSunC * (pow(uS, 350.0) * 5.0 + pow(uS, 40.0) * 0.35);
          outgoingLight = mix(outgoingLight, vec3(0.035, 0.045, 0.055) + totalEmissiveRadiance, pane * 0.85);   // dark glass (lit rooms still glow), no wall paint on it
          outgoingLight = mix(outgoingLight, us, clamp(uF * pane, 0.0, 0.85));
        }
      }
      #include <opaque_fragment>`);
  }
  {
    /* ---- 4. aerial perspective: an extra blue-grey haze in the fog shader, before the normal fog ---- */
    const C = THREE.ShaderChunk, endLine = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
    if (C.fog_fragment.includes(endLine) && !C.fog_fragment.includes('apHz')){
      C.fog_pars_fragment = C.fog_pars_fragment.replace('uniform vec3 fogColor;', 'uniform vec3 fogColor; uniform vec4 hazeP; uniform vec3 hazeC;');
      C.fog_fragment = C.fog_fragment.replace(endLine, `float apHz = hazeP.x * (1.0 - exp(-max(vFogDepth - hazeP.z, 0.0) / max(hazeP.y, 1.0)));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(hazeC, fogColor, fogFactor), apHz * (1.0 - fogFactor));
      ` + endLine);
      const add = u => { if (u && u.fogColor && !u.hazeP){ u.hazeP = { value: AP_HZP }; u.hazeC = { value: AP_HZC }; } };
      add(THREE.UniformsLib.fog); for (const k in THREE.ShaderLib) add(THREE.ShaderLib[k].uniforms);
    }
    const hc = new THREE.Color(), blueGrey = new THREE.Color(0.6, 0.67, 0.78);
    onHook('frame', () => {
      // stronger in the hot afternoon, in humid or wet air; a little at night (city glow in the damp air)
      const hr = game.dayT * 24, aft = clamp(1 - Math.abs(hr - 15) / 4, 0, 1), wet = window.AO_WET !== undefined ? +window.AO_WET || 0 : game.rainI;
      const hum = game.WX.live ? clamp(game.WX.haze || 0, 0, 1) : 0.35, day = 1 - game.darkness;
      const air = typeof game.inPlane !== 'undefined' && game.inPlane ? 0.5 : 1;   // flying already gets a long fog
      AP_HZP.x = clamp((0.3 + aft * 0.14 + hum * 0.16 + wet * 0.12) * lerp(0.55, 1, day) * air, 0, 0.6);
      AP_HZP.y = lerp(lerp(420, 260, aft * 0.6 + hum * 0.4), 150, wet);
      AP_HZP.z = 22;
      hc.copy(fog.color).lerp(blueGrey, 0.5 * day * (1 - wet * 0.5)).multiplyScalar(lerp(1, 0.75, game.darkness));
      AP_HZC.x = hc.r; AP_HZC.y = hc.g; AP_HZC.z = hc.b;
    });
  }
  if (GFX_HIGH){
    /* ---- 1. ground ---- */
    const prev = groundMat.onBeforeCompile;
    groundMat.onBeforeCompile = sh => {
      prev(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
      float apBump = 0.0;
      {
        float lum = dot(sampledDiffuseColor.rgb, vec3(0.3333)), sat = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b)) - min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));
        float road = (1.0 - smoothstep(0.22, 0.32, lum)) * (1.0 - smoothstep(0.04, 0.09, sat));
        float walk = smoothstep(0.44, 0.5, lum) * (1.0 - smoothstep(0.6, 0.66, lum)) * (1.0 - smoothstep(0.05, 0.1, sat));
        float grass = smoothstep(0.04, 0.1, sampledDiffuseColor.g - max(sampledDiffuseColor.r, sampledDiffuseColor.b));
        float yel = smoothstep(0.12, 0.25, sampledDiffuseColor.r - sampledDiffuseColor.b) * smoothstep(0.45, 0.6, sampledDiffuseColor.r) * (1.0 - grass);
        float wht = smoothstep(0.6, 0.72, lum) * (1.0 - smoothstep(0.06, 0.12, sat));
        float paint = max(yel, wht);
        float near = 1.0 - smoothstep(16.0, 80.0, length(vViewPosition));
        // worn paint: blotches where the paint is gone and the asphalt shows
        float wr = texture2D(tNoise, vWXZ * 0.83).g * 0.65 + texture2D(tNoise, vWXZ * 3.7 + 0.2).r * 0.35;
        float worn = paint * smoothstep(0.5, 0.7, wr);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.22, 0.235) * (0.9 + wr * 0.25), worn * 0.75);
        // lanes of the city grid (a road every 80 m, lanes 4.5 m either side of the middle)
        vec2 off = mod(vWXZ + 520.0, 80.0) - 40.0, ln = abs(abs(off) - 4.5), onR = step(abs(off), vec2(9.0));
        float oil = max((1.0 - smoothstep(0.25, 0.7, ln.x)) * onR.x * smoothstep(0.55, 0.8, texture2D(tNoise, vec2(vWXZ.y * 0.21, vWXZ.x * 0.9)).r),
                        (1.0 - smoothstep(0.25, 0.7, ln.y)) * onR.y * smoothstep(0.55, 0.8, texture2D(tNoise, vec2(vWXZ.x * 0.21, vWXZ.y * 0.9)).g)) * road;
        diffuseColor.rgb *= 1.0 - oil * 0.35;
        float skid = max((1.0 - smoothstep(0.05, 0.13, abs(ln.x - 0.8))) * onR.x * smoothstep(0.76, 0.8, texture2D(tNoise, vec2(vWXZ.y * 0.012, sign(off.x) * 0.31 + floor((vWXZ.x + 520.0) / 80.0) * 0.137)).g),
                         (1.0 - smoothstep(0.05, 0.13, abs(ln.y - 0.8))) * onR.y * smoothstep(0.76, 0.8, texture2D(tNoise, vec2(vWXZ.x * 0.012, sign(off.y) * 0.29 + floor((vWXZ.y + 520.0) / 80.0) * 0.151)).r));
        skid *= road * (0.55 + 0.45 * texture2D(tNoise, vWXZ * 0.6).r);
        diffuseColor.rgb *= 1.0 - skid * 0.5;
        float trk = max((1.0 - smoothstep(0.3, 0.9, abs(ln.x - 0.8))) * onR.x, (1.0 - smoothstep(0.3, 0.9, abs(ln.y - 0.8))) * onR.y) * road;
        // pavement: old stains and chewing-gum dots
        float stn = smoothstep(0.6, 0.85, texture2D(tNoise, vWXZ * 0.19 + 0.55).r) + smoothstep(0.86, 0.9, texture2D(tNoise, vWXZ * 3.1).g) * near;
        diffuseColor.rgb *= 1.0 - stn * walk * 0.22;
        // grass: patchy, sun-dried in places, darker clumps up close
        float gA = texture2D(tNoise, vWXZ * 0.09).r, gB = texture2D(tNoise, vWXZ * 1.7).g;
        vec3 gc = diffuseColor.rgb * (0.78 + gB * 0.4);
        gc = mix(gc, gc * vec3(1.25, 1.08, 0.62), smoothstep(0.5, 0.75, gA) * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, gc, grass);
        // how shiny: dull asphalt, slicker paint, tyre-polished tracks and oil; matt grass
        specularStrength *= mix(1.0, 0.45 + trk * 0.45 + paint * 0.7 + oil * 1.2, road) * (1.0 - grass * 0.85);
        // height for the bump below
        float g1 = texture2D(tNoise, vWXZ * 2.7).r, g2 = texture2D(tNoise, vWXZ * 8.3 + 0.37).g;
        float crk = (1.0 - smoothstep(0.0, 0.018, abs(texture2D(tNoise, vWXZ * 0.11).r - 0.5))) * smoothstep(0.58, 0.72, texture2D(tNoise, vWXZ * 0.021 + 0.5).g);
        vec2 tlw = fract(vWXZ / 1.25); float jw = 1.0 - smoothstep(0.0, 0.04, min(min(tlw.x, 1.0 - tlw.x), min(tlw.y, 1.0 - tlw.y)));
        apBump = (road * ((g1 * 0.004 + g2 * 0.0025) * (1.0 - paint * 0.7) - crk * 0.006) + walk * (-jw * 0.006 + g1 * 0.002) + grass * gB * 0.008) * near;
      }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #if __VERSION__ >= 300
      {
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
        vec2 dh = vec2(dFdx(apBump), dFdy(apBump)); normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
      }
      #endif`);
    };
    groundMat.needsUpdate = true;

    /* ---- 2b. sloped clay-tile roofs ---- */
    tileRoofMat.onBeforeCompile = sh => {
      sh.uniforms.tNoise = groundUni.tNoise;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vApW;').replace('#include <project_vertex>', '#include <project_vertex>\nvApW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise; varying vec3 vApW;')
        .replace('#include <map_fragment>', `#include <map_fragment>
      {
        float ry = vApW.y * 3.2, row = fract(ry), rid = floor(ry);
        vec2 cell = vec2(floor((vApW.x + vApW.z) * 2.3 + rid * 0.5), rid);
        float th = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), gm = texture2D(tNoise, vApW.xz * 0.05 + vApW.y * 0.02).r;
        float near = 1.0 - smoothstep(40.0, 200.0, length(vApW - cameraPosition));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.25, 0.19), 0.7);
        diffuseColor.rgb *= mix(1.0, (0.82 + th * 0.28) * (0.62 + 0.38 * smoothstep(0.0, 0.3, row)), near);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.29, 0.25), smoothstep(0.5, 0.85, gm) * 0.5);   // black mould and dust
        diffuseColor.rgb *= vec3(0.92, 0.9, 0.88);
      }`);
    };
    tileRoofMat.needsUpdate = true;

    /* ---- 3. roof and balcony clutter: instanced, split into map squares and faded with distance like the street detail ---- */
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UPV = new THREE.Vector3(0, 1, 0);
    const col = (g, hex) => paintGeo(g, hex);
    const antGeo = mergeColored([col(new THREE.CylinderGeometry(0.035, 0.05, 3.4, 5).translate(0, 1.7, 0), 0x8a8a8e),
      col(new THREE.BoxGeometry(1.5, 0.035, 0.035).translate(0, 2.6, 0), 0x9a9aa0), col(new THREE.BoxGeometry(1.1, 0.035, 0.035).translate(0, 2.95, 0), 0x9a9aa0), col(new THREE.BoxGeometry(0.7, 0.035, 0.035).translate(0, 3.3, 0), 0x9a9aa0),
      col(new THREE.BoxGeometry(0.04, 0.04, 0.9).translate(0, 3.3, 0), 0x9a9aa0), col(new THREE.BoxGeometry(0.5, 0.25, 0.5).translate(0, 0.12, 0), 0x6a6862)]);
    const dishGeo = mergeColored([col(new THREE.SphereGeometry(0.55, 12, 4, 0, Math.PI * 2, 0, 0.55).scale(1, 0.6, 1).rotateX(-1.0).translate(0, 1.0, 0), 0xe4e2dc),
      col(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5).translate(0, 0.5, 0), 0x6a6a6e), col(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4).rotateX(-1.0).translate(0, 1.18, 0.25), 0x3a3a3e)]);
    const CLOTH = [0xd83a3a, 0x2a6ad8, 0xf0c030, 0xf4f0e8, 0x3aa85a, 0xd85aa8, 0xe07a2a, 0x6a3a8a, 0x2ab0b8];
    const lineGeo = (() => { const parts = [col(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 5).translate(-2, 1.0, 0), 0x5a5048), col(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 5).translate(2, 1.0, 0), 0x5a5048),
        col(new THREE.BoxGeometry(4.0, 0.015, 0.015).translate(0, 1.92, 0), 0x2a2a2a)];
      for (let k = 0; k < 5; k++){ const w = 0.45 + Math.random() * 0.4, h = 0.5 + Math.random() * 0.6; parts.push(col(new THREE.BoxGeometry(w, h, 0.02).rotateY((Math.random() - 0.5) * 0.3).translate(-1.6 + k * 0.78, 1.92 - h / 2, 0), CLOTH[Math.floor(Math.random() * CLOTH.length)])); }
      return mergeColored(parts); })();
    // washing draped over a balcony railing: local x along the wall, z out of it; the rail's top is at +0.5
    const drapeGeo = (() => { const parts = [];
      for (let k = 0; k < 3; k++){ const w = 0.6 + Math.random() * 0.5, h = 0.5 + Math.random() * 0.4; parts.push(col(new THREE.BoxGeometry(w, h, 0.025).translate(-1.6 + k * 1.4 + Math.random() * 0.3, 0.5 - h / 2 + 0.04, 0.05), CLOTH[Math.floor(Math.random() * CLOTH.length)])); }
      return mergeColored(parts); })();
    const ants = [], dishes = [], lines = [], drapes = [];
    const rnd = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    for (const b of buildings){
      const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = b.x0 + w / 2, cz = b.z0 + d / 2;
      if (!b.sak && beachDistrict(cx)) continue;
      const tall = !b.sak && b.h > 60;
      if (!b.sak && w > 10 && d > 10){
        const r1 = rnd(cx, cz), r2 = rnd(cz, cx), pick = (k, m) => [b.x0 + m + rnd(cx + k, cz) * (w - 2 * m), b.z0 + m + rnd(cz + k, cx) * (d - 2 * m)];
        if (r1 < 0.6){ const [x, z] = pick(1, 2.5); ants.push([x, b.h, z, r2 * 6]); }
        if (r2 < 0.45 || tall){ const [x, z] = pick(2, 2); dishes.push([x, b.h, z, Math.PI * 0.75 + (r1 - 0.5) * 0.6]); }
        if (!tall && rnd(cx + 3, cz) < 0.5){ const [x, z] = pick(3, 4.5); lines.push([x, b.h, z, rnd(cx, cz + 3) < 0.5 ? 0 : Math.PI / 2]); }
      }
      // same balconies as the street detail above: some have washing drying on the railing
      if ((!b.sak && beachDistrict(cx)) || tall) continue;
      const faces = [{ nx: 1, nz: 0, len: d, ox: b.x1, oz: b.z1, ux: 0, uz: -1 }, { nx: -1, nz: 0, len: d, ox: b.x0, oz: b.z0, ux: 0, uz: 1 }, { nx: 0, nz: 1, len: w, ox: b.x0, oz: b.z1, ux: 1, uz: 0 }, { nx: 0, nz: -1, len: w, ox: b.x1, oz: b.z0, ux: -1, uz: 0 }];
      for (const F of faces){
        const mx = F.ox + F.ux * F.len / 2 + F.nx * 2, mz = F.oz + F.uz * F.len / 2 + F.nz * 2; if (inBuilding(mx, mz, 1)) continue;
        const ry = Math.atan2(F.nx, F.nz);
        for (let k = 0; ; k++){ const u = k * 8 + 4; if (u > F.len - 2.4) break; const px = F.ox + F.ux * u, pz = F.oz + F.uz * u;
          for (let j = 0; ; j++){ const yh = 3.375 + 4 * j; if (yh > b.h - 1.2) break;
            if (((k % 4) + (j % 8)) % 3 === 0 && yh - 3.75 > 1.5 && rnd(px + j, pz) < 0.4) drapes.push([px + F.nx * 1.08, yh - 3.25, pz + F.nz * 1.08, ry]);
          }
        }
      }
    }
    // everything in a 240 m map square is welded into one mesh (one draw call per square, about 4 near you), hidden past ~300 m
    const kitMat = new THREE.MeshLambertMaterial({ vertexColors: true }); kitMat.name = 'apKit';
    const cells = new Map();
    const put = (geo, list) => { const P = geo.attributes.position.array, N = geo.attributes.normal.array, K = geo.attributes.color.array;
      for (const [x, y, z, ry] of list){
        const key = Math.floor(x / 240) + ',' + Math.floor(z / 240); let C = cells.get(key); if (!C) cells.set(key, C = { p: [], n: [], c: [] });
        const cs = Math.cos(ry), sn = Math.sin(ry);
        for (let i = 0; i < P.length; i += 3){ C.p.push(x + P[i] * cs + P[i + 2] * sn, y + P[i + 1], z - P[i] * sn + P[i + 2] * cs); C.n.push(N[i] * cs + N[i + 2] * sn, N[i + 1], -N[i] * sn + N[i + 2] * cs); C.c.push(K[i], K[i + 1], K[i + 2]); }
      } };
    put(antGeo, ants); put(dishGeo, dishes); put(lineGeo, lines); put(drapeGeo, drapes);
    for (const C of cells.values()){
      let cx = 0, cz = 0; const n = C.p.length / 3; for (let i = 0; i < C.p.length; i += 3){ cx += C.p[i]; cz += C.p[i + 2]; } cx /= n; cz /= n;
      for (let i = 0; i < C.p.length; i += 3){ C.p[i] -= cx; C.p[i + 2] -= cz; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(C.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(C.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C.c, 3)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, kitMat); m.position.set(cx, 0, cz); m.receiveShadow = true; m.userData.city = true; m.name = 'apKit'; scene.add(m);
      fadeParts.push({ o: m, maxD: 300 + g.boundingSphere.radius });
    }
  }
  /* ===== /AP ===== */
}
