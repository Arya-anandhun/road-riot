// @ts-nocheck — converted from src/legacy/520-water.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, api, clamp, define, game, lerp, onHook, override } from '@core';

/** boots exactly where src/legacy/520-water.js used to run (src/modules/index.ts) */
export const slot = '520-water';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly WTQ: any;
    readonly WTU: any;
    waterSurf: any;
    wtSplashY: any;
    wtBoat: any;
    readonly wtWake: any;
  }
}

export function init(): void {
  const { hasGround, GFX_HIGH, GFX_ULTRA, cloudU, renderer, scene, camera, dyn, groundUni, refl, WATER_SHORE, seaHeight, inHillBox,
    hillH, groundAt, SURF, env, rainLines, LT, isTouch, netRemotes, onLand, rearWheel } = LG;
  define({ waterSurf: waterSurfBase, wtLevel: wtLevelBase });   // wrappable: wrap('waterSurf', next => …)
  provide({ get WTQ(){ return WTQ; }, get WTU(){ return WTU; }, waterSurf, wtSplashY, wtBoat,
    get wtWake(){ return wtWake; } });
  /* ================= water: better water, thin rain streaks, floating cars =================
     One water shader for every sea, lake, river, creek and pool: moving ripples from a generated ripple map, rain rings,
     real reflections of the world (the road-reflection pass, also switched on near water on High), Fresnel, sun and moon
     glints, sand and caustics in the shallows, whitecaps in storms. Rain is thousands of thin streaks worked out on the
     GPU (stretched by fall speed and how fast you drive), and the lens drops stay off the chase camera at speed (they were
     the grey blobs). Every car floats in deep water: slow, bobbing, with bow spray and a foamy V wake. */
  const WTQ = { hi: GFX_HIGH && !isTouch, near: 0, nearT: 0, camV: new THREE.Vector3(), camP: new THREE.Vector3(), wakeT: 0, inT: 0 };
  // ripple map: a tileable height field of many small waves (integer wave numbers, so it repeats), stored as slopes
  const wtNormTex = (() => {
    const S = 256, d = new Uint8Array(S * S * 4), W = [];
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 28; k++){ const a = rnd() * Math.PI * 2, m = 2 + Math.floor(rnd() * rnd() * 14), kx = Math.round(Math.cos(a) * m), kz = Math.round(Math.sin(a) * m); if (!kx && !kz) continue; W.push([kx, kz, 1 / Math.pow(Math.hypot(kx, kz), 1.25), rnd() * 6.283]); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++){ let gx = 0, gz = 0, h = 0; const u = i / S * 6.2832, v = j / S * 6.2832;
      for (const [kx, kz, A, ph] of W){ const a = kx * u + kz * v + ph, c = Math.cos(a) * A; gx += c * kx; gz += c * kz; h += Math.sin(a) * A; }
      const o = (j * S + i) * 4; d[o] = clamp(128 + gx * 9, 0, 255); d[o + 1] = clamp(128 + gz * 9, 0, 255); d[o + 2] = clamp(128 + h * 60, 0, 255); d[o + 3] = 255; }
    const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  const WTU = { tWN: { value: wtNormTex }, uDark: { value: 0 }, uRefOn: { value: 0 }, uRefY: { value: 0 },
    // group AF: a map of how far each bit of inland water is from its shore, worked out around the camera (lakes, rivers, ponds)
    tSh: { value: (() => { const t = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; })() }, uShB: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const WT_FRAG = `uniform vec3 uSun, uSunCol, uZen, uHor, uShal; uniform float uLight, uRain, uPool, uTime, uAmp, uDark, uRefOn, uRefY; uniform sampler2D tN, tWN, tRefl, tSh; uniform mat4 uTexMat; uniform vec4 uShB, uShK;
  varying vec3 vW; varying float vShore0; varying vec2 vD;
  ${WATER_SHORE}
  #if ${GFX_ULTRA ? 1 : 0}
  uniform sampler2D tCloud; uniform vec2 uWind; uniform float uCov, uOp, uUltraK; uniform vec3 uLit, uShade;
  #endif
  #include <fog_pars_fragment>
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  vec2 rring(vec2 p, float s){ vec2 ci = floor(p), cf = fract(p) - 0.5; float h1 = hash(ci + s), h2 = hash(ci + s + 7.7);
    float t = fract(uTime * (0.8 + h2 * 0.6) + h1); vec2 dv = cf - (vec2(h1, h2) - 0.5) * 0.5; float dl = length(dv) + 1e-4;
    float w = sin((dl - t * 0.42) * 70.0) * (1.0 - smoothstep(0.0, 0.07, abs(dl - t * 0.42))) * (1.0 - t); return dv / dl * w; }
  vec2 wn(vec2 uv){ return texture2D(tWN, uv).xy * 2.0 - 1.0; }
  void main(){
    float vShore = uPool > 0.5 ? 60.0 : shoreD(vW.xz); if (vShore < -1.5) discard;
    // lakes, rivers and pools: how far from the bank, from the shore map around the camera (lake = 1 inside it)
    float lake = 0.0, sPool = uShK.x;
    if (uPool > 0.5 && uShB.w > 0.5){ vec2 su = (vW.xz - uShB.xy) * uShB.z; float e = min(min(su.x, su.y), min(1.0 - su.x, 1.0 - su.y));
      if (e > 0.0){ lake = smoothstep(0.0, 0.06, e); vShore = mix(60.0, texture2D(tSh, su).r * 40.0, lake); } }
    float dist = distance(vW, cameraPosition), far = smoothstep(60.0, 1400.0, dist), near = 1.0 - smoothstep(20.0, 160.0, dist);
    // ripples: three layers of the ripple map drifting with the wind; lakes are calmer, storms rougher
    float rough = (uPool > 0.5 ? 0.35 + uRain * 0.8 : 0.55) * (0.45 + 0.4 * uAmp);
    vec2 g = wn(vW.xz * 0.021 + vec2(0.011, 0.006) * uTime) + wn(vec2(vW.x * 0.047 - vW.z * 0.02, vW.z * 0.047 + vW.x * 0.02) - vec2(0.017, -0.009) * uTime) * 0.7;
    #if ${GFX_HIGH ? 1 : 0}
    g += wn(vW.xz * 0.16 + vec2(-0.03, 0.045) * uTime) * 0.45 * near;
    if (uRain > 0.05 && dist < 40.0) g += (rring(vW.xz * 1.1, 0.0) + rring(vW.xz * 1.1 + 0.5, 3.7)) * uRain * (1.0 - smoothstep(12.0, 40.0, dist)) * 1.6;
    #endif
    #if ${GFX_ULTRA ? 1 : 0}
    g += (wn(vW.xz * 0.43 + vec2(0.07, -0.05) * uTime) * 0.65 + wn(vec2(vW.x - vW.z, vW.z + vW.x) * 0.71 - vec2(0.05, 0.08) * uTime) * 0.45) * (1.0 - smoothstep(8.0, 90.0, dist)) * uUltraK;
    #endif
    g *= rough * (1.0 - far * 0.85);
    vec3 n = normalize(vec3(-vD.x - g.x * 0.22, 1.0, -vD.y - g.y * 0.22));
    vec3 V = normalize(cameraPosition - vW); float ndv = max(dot(n, V), 0.0);
    float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0); fres = mix(fres, 0.55, far * 0.35);
    vec3 R = reflect(-V, n); R.y = abs(R.y);
    vec3 refl = mix(uHor, uZen, pow(clamp(R.y, 0.0, 1.0), 0.5));
    #if ${GFX_ULTRA ? 1 : 0}
    // Ultra: the real clouds overhead show in the sea
    if (uUltraK > 0.5 && R.y > 0.02){ vec2 cp = (vW.xz + R.xz / max(R.y, 0.08) * 650.0) / 2400.0 + uWind; float cn = texture2D(tCloud, cp).r * 0.75 + texture2D(tCloud, cp * 3.1 + 0.37).r * 0.25;
      refl = mix(refl, mix(uShade, uLit, smoothstep(uCov + 0.05, uCov + 0.35, cn)), smoothstep(uCov, uCov + 0.2, cn) * uOp * smoothstep(0.02, 0.3, R.y) * 0.8); }
    #endif
    // the world in the water: the mirror picture from the reflection pass, wobbled more up-and-down (long streaks of light)
    if (uRefOn > 0.5 && abs(vW.y - uRefY) < 0.7){ vec4 rp = uTexMat * vec4(vW.x, uRefY, vW.z, 1.0); vec2 ruv = rp.xy / rp.w + vec2(g.x * 0.012, g.y * 0.035) * (1.0 - far * 0.7);
      refl = mix(refl, min(texture2D(tRefl, clamp(ruv, 0.001, 0.999)).rgb, vec3(1.4)), 0.92); }   // capped so headlight glows don't bloom into big blobs
    vec3 Ls = normalize(uSun); float sd = max(dot(R, Ls), 0.0);
    float glint = (pow(sd, 700.0) * 7.0 + pow(sd, 70.0) * 0.3 + pow(sd, 10.0) * 0.04) * (1.0 - uRain * 0.85);
    #if ${GFX_ULTRA ? 1 : 0}
    // Ultra: sparkles that twinkle on the path of the sun
    if (uUltraK > 0.5 && dist < 260.0 && sd > 0.5){ vec2 gp = vW.xz * 7.0 + g * 1.5, gi = floor(gp); float gh = hash(gi), gw = max(sin(uTime * (2.5 + gh * 5.0) + gh * 40.0), 0.0);
      glint += smoothstep(0.8, 1.0, hash(gi + 5.3)) * gw * gw * smoothstep(0.4, 0.0, length(fract(gp) - 0.5)) * pow(sd, 22.0) * 5.0 * (1.0 - smoothstep(70.0, 260.0, dist)) * (1.0 - uRain); }
    #endif
    // under the surface: dark blue deep down, turquoise over the shallows, sand and dancing caustics right by the beach
    float sh = uPool > 0.5 ? mix(0.3, exp(-max(vShore, 0.0) / 7.0), lake * (1.0 - sPool)) : exp(-max(vShore, 0.0) / 34.0);
    vec3 deep = uPool > 0.5 ? uShal * 0.32 : vec3(0.02, 0.085, 0.14);
    vec3 body = mix(deep, uShal, sh) * (0.22 + 0.78 * uLight);
    if (uPool < 0.5 && vShore < 10.0){ float c1 = texture2D(tWN, vW.xz * 0.09 + uTime * 0.03).z, c2 = texture2D(tWN, vW.xz * 0.11 - uTime * 0.025).z;
      float ca = smoothstep(0.88, 1.0, 1.0 - abs(c1 - c2) * 3.0) * near; vec3 bed = vec3(0.78, 0.7, 0.52) * (0.75 + ca * 0.9) * uLight;
      body = mix(body, bed * mix(vec3(1.0), uShal * 1.6, 0.35), smoothstep(10.0, 0.5, vShore) * 0.7); }
    else if (lake > 0.01 && vShore < 8.0 && sPool < 0.5){ float c1 = texture2D(tWN, vW.xz * 0.12 + uTime * 0.03).z, c2 = texture2D(tWN, vW.xz * 0.15 - uTime * 0.025).z;
      float ca = smoothstep(0.9, 1.0, 1.0 - abs(c1 - c2) * 3.0) * near; vec3 bed = vec3(0.5, 0.45, 0.32) * (0.75 + ca * 0.7) * uLight;   // muddy lake bed showing through near the bank
      body = mix(body, bed * mix(vec3(1.0), uShal * 1.5, 0.4), smoothstep(8.0, 0.3, vShore) * 0.6 * lake); }
    if (sPool > 0.5){ float c1 = texture2D(tWN, vW.xz * 0.3 + uTime * 0.05).z, c2 = texture2D(tWN, vW.xz * 0.37 - uTime * 0.04).z;   // swimming pools: dancing light on the floor, pale tiles at the edge
      body += vec3(0.5, 0.75, 0.8) * smoothstep(0.9, 1.0, 1.0 - abs(c1 - c2) * 3.0) * near * 0.35 * uLight;
      body = mix(body, vec3(0.8, 0.92, 0.96) * (0.3 + 0.7 * uLight), smoothstep(0.9, 0.2, vShore) * lake * 0.7); }
    body += vec3(0.02, 0.09, 0.08) * clamp(vD.x * 2.0 + vD.y, 0.0, 1.0) * uLight;
    #if ${GFX_ULTRA ? 1 : 0}
    // Ultra: looking toward the sun, light glows green-blue through the waves
    if (uPool < 0.5) body += vec3(0.03, 0.3, 0.27) * pow(max(dot(-V.xz, normalize(Ls.xz + 1e-4)), 0.0), 2.0) * clamp(length(vD) * 4.0 + length(g) * 0.25, 0.0, 1.0) * uLight * uUltraK * 0.7;
    #endif
    vec3 col = mix(body, refl, fres) + uSunCol * glint;
    // moonlight: a silver path on the water at night
    col += vec3(0.6, 0.66, 0.85) * (pow(sd, 260.0) * 2.5 + pow(sd, 30.0) * 0.12) * uDark * (1.0 - uRain);
    if (uPool < 0.5){
      float fn = vnoise(vW.xz * 0.35 + uTime * 0.3) * 0.6 + vnoise(vW.xz * 1.3 - uTime * 0.2) * 0.4;
      float band = smoothstep(0.55, 0.95, sin(vShore * 0.55 + uTime * 1.25) * 0.5 + 0.5 + fn * 0.5 - 0.3);
      float foam = smoothstep(16.0, 1.0, vShore) * band + smoothstep(3.0, -1.0, vShore) * 0.85 * fn;
      // whitecaps on the crests when the wind is up
      foam += smoothstep(0.7, 0.95, fn + length(vD) * 0.6) * smoothstep(1.2, 2.2, uAmp) * (1.0 - far) * 0.8;
      col = mix(col, vec3(0.9, 0.93, 0.95) * (0.3 + 0.7 * uLight), clamp(foam, 0.0, 1.0) * 0.9);
    } else {
      col = mix(col, vec3(0.85, 0.88, 0.9) * (0.3 + 0.7 * uLight), smoothstep(0.82, 0.98, vnoise(vW.xz * 0.8 + uTime * 0.2)) * uRain * near * 0.35);
      // little waves lapping at the bank of lakes and rivers: a thin moving foam line and a frothy edge
      if (lake > 0.01 && sPool < 0.5 && vShore < 5.0){ float fn = vnoise(vW.xz * 0.6 + uTime * 0.25) * 0.6 + vnoise(vW.xz * 2.3 - uTime * 0.35) * 0.4;
        float lap = smoothstep(0.55, 0.92, sin(vShore * 1.9 + uTime * 1.7) * 0.5 + 0.5 + fn * 0.45 - 0.25) * smoothstep(3.6, 0.5, vShore);
        float fo = (lap * (0.62 + uRain * 0.3) + smoothstep(1.7, 0.2, vShore) * (0.45 + fn * 0.55)) * lake * (1.0 - far);
        col = mix(col, vec3(0.88, 0.92, 0.9) * (0.3 + 0.7 * uLight), clamp(fo, 0.0, 1.0) * 0.8); }
    }
    col *= 1.0 - uRain * 0.18;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
  const WT_MATS = new Set();
  function wtUpgrade(m){
    if (WT_MATS.has(m)) return; WT_MATS.add(m);
    Object.assign(m.uniforms, WTU); if (GFX_ULTRA) Object.assign(m.uniforms, { tCloud: cloudU.tCloud, uWind: cloudU.uWind, uCov: cloudU.uCov, uOp: cloudU.uOp, uLit: cloudU.uLit, uShade: cloudU.uShade, uUltraK: dyn.ultraK }); m.uniforms.tRefl = groundUni.tRefl; m.uniforms.uTexMat = groundUni.uTexMat;
    m.uniforms.uShK = { value: new THREE.Vector4(m.uniforms.uShal.value.getHex() === 0x38b8c8 ? 1 : 0, 0, 0, 0) };   // x = a swimming pool (tiles, no foam)
    m.fragmentShader = WT_FRAG; m.needsUpdate = true;
  }
  const wtScan = () => scene.traverse(o => { const m = o.material; if (o.isMesh && m && m.isShaderMaterial && m.uniforms && m.uniforms.uPool && m.uniforms.uShal){ wtUpgrade(m); if (!o.userData.wtHid){ o.userData.wtHid = 1; refl.hide.push(o); } } });
  wtScan();

  // height of the water under a car: the sea swell, flat (with a little lap) on lakes
  function waterSurf(...a){ return api.waterSurf.apply(this, a); }   // wrappable: wrap('waterSurf', next => …)
  function waterSurfBase(x, z){ const s = seaHeight(x, z); if (x > 560) return s; return { h: 0.05 + (s.h + 0.2) * 0.15, dx: s.dx * 0.15, dz: s.dz * 0.15 }; }
  // where a raindrop splash ring sits: on the ground (hills, countryside) or on the water
  function wtSplashY(x, z){ if (!onLand(x, z)) return -0.12; if (inHillBox(x, z)) return Math.max(0, hillH(x, z)) + 0.03; return (hasGround(x, z) ? groundAt(x, z, 50) : 0) + 0.03; }
  // plain cars float like a slow boat; boat-cars stay fast
  function wtBoat(P){ if (game.player.spec.amphib) return; P.max = Math.min(P.max, 9); P.accel *= 0.35; P.turn *= 0.55; P.grip *= 0.45; }

  // ---------- rain: thin streaks, worked out on the GPU around the camera ----------
  const wtRain = (() => {
    const N = WTQ.hi ? 9000 : GFX_HIGH ? 5000 : 2400, BX = 64, BY = 34;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    const sd = new Float32Array(N * 4); for (let i = 0; i < N; i++){ sd[i * 4] = Math.random(); sd[i * 4 + 1] = Math.random(); sd[i * 4 + 2] = Math.random(); sd[i * 4 + 3] = (Math.random() * 5 | 0); }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 4)); g.instanceCount = 0;
    const U = { uFall: { value: 0 }, uWind: { value: new THREE.Vector2() }, uVel: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uA: { value: 0 }, uPx: { value: new THREE.Vector2(1, 1) } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aS; uniform float uFall; uniform vec2 uWind, uPx; uniform vec3 uVel; varying float vA, vX;
      void main(){
        float sp = 0.8 + aS.w * 0.1; vec3 B = vec3(${BX}.0, ${BY}.0, ${BX}.0);
        vec3 p0 = aS.xyz * B + vec3(uWind.x, -uFall * sp, uWind.y);
        vec3 p = cameraPosition + mod(p0 - cameraPosition + B * 0.5, B) - B * 0.5; p.y += 4.0;
        vec3 v = vec3(uWind.x * 0.05, -13.0 * sp, uWind.y * 0.05) - uVel;
        vec3 q = p - v * 0.03;
        vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0), b = projectionMatrix * viewMatrix * vec4(q, 1.0);
        float d = distance(p, cameraPosition);
        vA = smoothstep(1.2, 4.5, d) * (1.0 - smoothstep(${(BX * 0.32).toFixed(1)}, ${(BX * 0.5).toFixed(1)}, d)) * smoothstep(0.0, 4.0, p.y - cameraPosition.y + ${BY * 0.5}.0 - 4.0);
        if (a.w < 0.2 || b.w < 0.2){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 sa = a.xy / a.w, sb = b.xy / b.w, dd = (sb - sa) / uPx; float L = length(dd); dd = L > 1e-4 ? dd / L : vec2(0.0, 1.0);
        vec2 nr = vec2(-dd.y, dd.x) * uPx * 0.75;
        vec4 o = mix(a, b, position.x); o.xy += nr * position.y * o.w; gl_Position = o; vX = position.y;
      }`,
      fragmentShader: `uniform vec3 uCol; uniform float uA; varying float vA, vX; void main(){ gl_FragColor = vec4(uCol, uA * vA * (1.0 - vX * vX)); }` });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh); refl.hide.push(mesh);
    return { mesh, U, N, g };
  })();
  rainLines.userData.off = true; rainLines.visible = false;

  // ---------- wake: flat foam patches spreading in a V behind anything moving on water ----------
  const wtWake = (() => {
    const N = WTQ.hi ? 220 : 120, c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    for (let k = 0; k < 140; k++){ const a = Math.random() * 6.283, r = Math.random() * 24; x.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.35})`; x.beginPath(); x.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1 + Math.random() * 4, 0, 6.283); x.fill(); }
    const gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }), N);
    im.frustumCulled = false; im.userData.dynamic = true; im.renderOrder = 2; im.count = 0; scene.add(im); refl.hide.push(im);
    for (let i = 0; i < N; i++) im.setColorAt(i, new THREE.Color(0));
    const D = Array.from({ length: N }, () => ({ age: 9, life: 1 })); let idx = 0;
    const q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), M = new THREE.Matrix4(), C = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    function emit(x, y, z, vx, vz, s0, s1, life, a){ const d = D[idx++ % N]; Object.assign(d, { x, y, z, vx, vz, s0, s1, life, a, age: 0, r: Math.random() * 6.28 }); }
    function update(dt){
      let n = 0; const L = 0.35 + 0.65 * (1 - game.darkness * 0.8);
      for (const d of D){ if (d.age >= d.life) continue; d.age += dt; if (d.age >= d.life) continue; const k = d.age / d.life; d.x += d.vx * dt; d.z += d.vz * dt; d.vx *= Math.exp(-dt * 0.8); d.vz *= Math.exp(-dt * 0.8);
        const sc = d.s0 + (d.s1 - d.s0) * Math.sqrt(k); M.compose(p.set(d.x, d.y, d.z), q.setFromAxisAngle(Y, d.r), s.set(sc, 1, sc)); im.setMatrixAt(n, M); im.setColorAt(n, C.setScalar(d.a * L * (1 - k) * Math.min(1, d.age * 8))); n++; }
      im.count = n; if (n){ im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    }
    return { emit, update, im };
  })();
  // water droplets: small fast white bits (the old spray was big soft puffs)
  const wtDrop = (x, y, z, vx, vy, vz, big) => LG.PX.emit(x, y, z, vx, vy, vz, 0.55 + Math.random() * 0.4, big ? 0.22 : 0.14, big ? 0.9 : 0.5, 0.9, 0.95, 1, 0.55, -9.8, 0.4);
  override('emitSpray', function(n){
    game.pSmokeAcc += n * 1.6;
    while (game.pSmokeAcc > 1){ game.pSmokeAcc--; game.pSide = -game.pSide; const [x, z] = rearWheel(game.pSide), j = () => Math.random() - 0.5, y = (game.player.onWater ? game.player.mesh.position.y + 0.3 : (game.player.gy || 0) + 0.2);
      wtDrop(x, y, z, j() * 4 - game.player.vx * 0.12, 2 + Math.random() * 3, j() * 4 - game.player.vz * 0.12, false); }
  });
  // the water level under a point, for wakes in shallow lakes and rivers too
  function wtLevel(...a){ return api.wtLevel.apply(this, a); }   // wrappable: wrap('wtLevel', next => …)
  function wtLevelBase(x, z){
    if (game.player && game.player.onWater) return game.player.mesh.position.y + (game.player.spec.amphib ? 0.18 : 0.5) - 0.02;
    if (typeof lakeD === 'function' && lakeD(x, z) < 8) return LAKE.y + 0.03;
    if (typeof riverNear === 'function'){ const r = riverNear(x, z); if (r.d < 12) return r.y + 0.03; }
    return (game.player.gy || 0) + 0.7;
  }

  onHook('frame', (realDt, dt) => {
    if ((WTQ.nearT -= realDt) <= 0){ WTQ.nearT = 0.4; wtScan();
      // is there open water in view? then the reflection pass runs even on a dry day (High only)
      const cp = camera.position; let w = 0; const f = new THREE.Vector3(); camera.getWorldDirection(f);
      for (const dd of [15, 40, 90, 160]) for (const sx of [-0.5, 0, 0.5]){ const x = cp.x + (f.x + f.z * sx) * dd, z = cp.z + (f.z - f.x * sx) * dd; if (!onLand(x, z) || (game.player && game.player.surf === SURF.water)) w++; }
      WTQ.near = w;
    }
    WTU.uDark.value = clamp((game.darkness - 0.45) / 0.4, 0, 1);
    // camera speed for the rain streaks
    const cp = camera.position; if (dt > 0){ WTQ.camV.lerp(_wtV.copy(cp).sub(WTQ.camP).divideScalar(Math.max(1e-3, dt)), 0.3); if (WTQ.camV.length() > 120) WTQ.camV.set(0, 0, 0); } WTQ.camP.copy(cp);
    const R = wtRain, on = game.rainI > 0.02 && !game.inSpace && cp.y < 400;
    R.mesh.visible = on;
    if (on){ R.g.instanceCount = Math.floor(R.N * clamp(game.rainI * 1.1, 0, 1)); R.U.uFall.value = (game.time * 13) % (34 * 10); R.U.uWind.value.set((game.time * game.WX.wx * 2.4) % 64, (game.time * game.WX.wz * 2.4) % 64); R.U.uVel.value.copy(WTQ.camV);
      const sz = renderer.getDrawingBufferSize(_wtV2); R.U.uPx.value.set(1 / Math.max(1, sz.x) * 2, 1 / Math.max(1, sz.y) * 2);
      R.U.uCol.value.copy(env.fog).lerp(_wtW, 0.55).multiplyScalar(lerp(1.0, 0.35, game.darkness) + LT.flash * 0.8); R.U.uA.value = (0.22 + 0.2 * game.rainI) * (game.inPlane ? 0.6 : 1); }
    wtWake.update(dt);
    // lens drops: only a few on the chase camera, and the wind blows them away at speed (in the cockpit view the windscreen keeps them)
    if (!LG.pov3()){ const cap = game.rainI * 0.22 * (1 - clamp(LG.PW.speed / 18, 0, 1)); if (LG.PW.lens > cap) LG.PW.lens = Math.max(cap, LG.PW.lens - realDt * 1.5); }
  });
  const _wtV = new THREE.Vector3(), _wtV2 = new THREE.Vector2(), _wtW = new THREE.Color(1, 1, 1);
  // reflections: on High, also when the road is dry if there is water in view
  {
    const _wtRU = refl.update;
    refl.update = (cam, wet) => {
      const want = refl.on && !dyn.noRefl && WTQ.near > 0 && WTQ.hi;
      if (want && wet < 0.03){ _wtRU(cam, 0.035); groundUni.uWet.value = wet; } else _wtRU(cam, wet);
      WTU.uRefOn.value = groundUni.uReflOn.value;
    };
  }

  // ---------- floating: bow spray, wake, a splash going in, dirt washing off ----------
  onHook('play', (dt, speed) => {
    if (!game.player || game.onFoot || game.inPlane || game.inRocket || game.inSpace || game.inSurface || !game.player.mesh) return;
    const s = game.player.surf, wet = game.player.onWater || s === SURF.water;
    if (game.player.onWater !== WTQ.was){ if (game.player.onWater && dt > 0){ for (let k = 0; k < 40; k++){ const a = Math.random() * 6.283, r = 0.5 + Math.random() * 1.8; wtDrop(game.player.x + Math.cos(a) * r, game.player.mesh.position.y + 0.4, game.player.z + Math.sin(a) * r, Math.cos(a) * (2 + Math.random() * 4) + game.player.vx * 0.2, 3 + Math.random() * 6, Math.sin(a) * (2 + Math.random() * 4) + game.player.vz * 0.2, true); }
        for (let k = 0; k < 10; k++) wtWake.emit(game.player.x + (Math.random() - 0.5) * 3, wtLevel(game.player.x, game.player.z), game.player.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2, 7, 2.2, 0.5); }
      WTQ.was = game.player.onWater; }
    // floating cars rise on the swell a little at speed (bow up) and wobble
    if (game.player.onWater){ game.player.wtLift = Math.min(0.25, speed * (game.player.spec.amphib ? 0.004 : 0.012)) + Math.sin(game.time * 2.3) * 0.03;
      const D = game.save.srDirt; if (game.player.owned && D && D[game.player.spec.id] > 0) D[game.player.spec.id] = Math.max(0, D[game.player.spec.id] - dt * 0.03); }
    else game.player.wtLift = 0;
    if (!wet || speed < 2.5) return;
    const sh = Math.sin(game.player.h), ch = Math.cos(game.player.h), hl = game.player.spec.size[2] / 2, hw = game.player.spec.size[0] / 2, y = wtLevel(game.player.x, game.player.z), k = Math.min(1, speed / 25);
    WTQ.wakeT += dt * (6 + speed * 0.5);
    while (WTQ.wakeT > 1){ WTQ.wakeT--;
      // Kelvin wake: two arms opening at ~20 degrees, plus churned water straight behind
      for (const sd of [-1, 1]){ const bx = game.player.x - sh * hl * 0.8 + ch * sd * hw, bz = game.player.z - ch * hl * 0.8 - sh * sd * hw, out = speed * 0.36;
        wtWake.emit(bx, y, bz, ch * sd * out + game.player.vx * 0.05, -sh * sd * out + game.player.vz * 0.05, 1.2, 3.5 + k * 2.5, 2.6 + k, 0.32 + 0.2 * k); }
      wtWake.emit(game.player.x - sh * hl, y + 0.01, game.player.z - ch * hl, game.player.vx * 0.1, game.player.vz * 0.1, hw * 1.6, hw * 3, 2, 0.45);
    }
    // bow spray and droplets from the sides
    if (Math.random() < dt * speed * (WTQ.hi ? 1.6 : 0.8)){ for (const sd of [-1, 1]){ const bx = game.player.x + sh * hl * 0.8 + ch * sd * hw, bz = game.player.z + ch * hl * 0.8 - sh * sd * hw;
      wtDrop(bx, y + 0.2, bz, ch * sd * (2 + speed * 0.15) + game.player.vx * 0.6, 1.5 + speed * 0.12 * Math.random(), -sh * sd * (2 + speed * 0.15) + game.player.vz * 0.6, speed > 15); } }
  });
  // friends online and swan boats leave gentle wakes too
  onHook('frame', (realDt, dt) => {
    if (!(dt > 0) || game.state !== 'play') return;
    if (typeof netRemotes !== 'undefined') for (const R of netRemotes.values()){ const m = R.mesh || R.car; if (!m || !m.position || m.position.y > 0.2) continue; const p = m.position;
      if (!onLand(p.x, p.z) && Math.random() < dt * 8){ const v = R.lp ? Math.hypot(p.x - R.lp.x, p.z - R.lp.z) / dt : 0; if (v > 2) wtWake.emit(p.x, -0.12, p.z, 0, 0, 1.5, 5, 2.5, 0.3); } if (R.lp) R.lp.copy(p); else R.lp = p.clone(); }
  });
}
