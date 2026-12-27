// @ts-nocheck — converted from src/legacy/670-AO-ultra-shaders.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, clamp, game, lerp, onHook } from '@core';

/** boots exactly where src/legacy/670-AO-ultra-shaders.js used to run (src/modules/index.ts) */
export const slot = '670-AO-ultra-shaders';

// for the tests and the console only (__ev); no legacy file reads it
declare module '../../core/legacy-api' { interface ModuleApi { readonly AOX: any } }

export function init(): void {
  const { renderer, GFX_ULTRA, floatRT, scene, fog, post, dyn, groundMat, sunSprite, env, PHO, clouds, cloudU, skyU } = L;
  provide({ get AOX(){ return AOX; } });   // for the tests and the console: __ev('AOX…')
  // ---
  /*@@JS_AO@@*/
  /* ===== group AO: the Ultra shaders pack (Graphics: Ultra in Options). On top of High:
     1. ambient occlusion: dark contact shading in corners, under cars and round buildings, worked out from the depth of the picture
     2. sun rays through trees and buildings, lens flare ghosts and glare when you look toward the sun; a soft glow round the moon
     3. film colour: a filmic curve, teal shadows and warm highlights, golden sunsets, deep nights, fine grain and a little colour fringing at the edges
     4. wet shine in the rain (darker, glossier surfaces; see GFX_ULTRA at the top), sky light on shiny materials, a sheen on the roads.
     window.AO_WET (0..1) is how wet things are right now, for other materials (group AP's bumpy textures) to use. ===== */
  const AOX = (() => {
    const wetNow = () => game.state === 'play' && !game.inSpace ? clamp(Math.max(game.rainI, game.roadWet * 0.85), 0, 1) : 0;
    window.AO_WET = 0;
    if (!GFX_ULTRA){ onHook('frame', () => { window.AO_WET = wetNow(); }); return { on: false }; }
    const probe = new THREE.LightProbe(); scene.add(probe);   // the wetness rides in its last number to every lit material
    const U = post.u, HF = floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: HF, depthBuffer: false };
    const aoA = new THREE.WebGLRenderTarget(1, 1, rtOpt), aoB = new THREE.WebGLRenderTarget(1, 1, rtOpt);
    const rayA = new THREE.WebGLRenderTarget(1, 1, rtOpt), rayB = new THREE.WebGLRenderTarget(1, 1, rtOpt), visRT = new THREE.WebGLRenderTarget(1, 1, rtOpt);
    const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qScene.add(quad);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const pass = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    const DEPTH = `uniform sampler2D tDepth; uniform float uNear, uFar; uniform vec2 uTan;
    float vz(vec2 uv){ float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    vec3 vp(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uTan * z, -z); }`;
    const camU = () => ({ tDepth: { value: null }, uNear: { value: 0.5 }, uFar: { value: 4000 }, uTan: { value: new THREE.Vector2(1, 1) } });
    // 1. ambient occlusion (half size): 12 samples on a spiral round each pixel; things that stick up over its surface darken it
    const aoMat = pass(Object.assign(camU(), { uTexel: { value: new THREE.Vector2() }, uRad: { value: 1.5 }, uK: { value: 1.3 } }), `${DEPTH}
    uniform vec2 uTexel; uniform float uRad, uK; varying vec2 vUv;
    void main(){
      if (texture2D(tDepth, vUv).r >= 0.99999){ gl_FragColor = vec4(1.0, 999.0, 0.0, 1.0); return; }
      float z = vz(vUv);
      if (z > 170.0){ gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
      vec3 P = vp(vUv, z);
      vec2 dx = vec2(uTexel.x * 2.0, 0.0), dy = vec2(0.0, uTexel.y * 2.0);
      vec3 Pr = vp(vUv + dx, vz(vUv + dx)), Pl = vp(vUv - dx, vz(vUv - dx)), Pu = vp(vUv + dy, vz(vUv + dy)), Pd = vp(vUv - dy, vz(vUv - dy));
      vec3 ex = abs(Pr.z - P.z) < abs(Pl.z - P.z) ? Pr - P : P - Pl, ey = abs(Pu.z - P.z) < abs(Pd.z - P.z) ? Pu - P : P - Pd;
      vec3 N = normalize(cross(ex, ey));
      float rUV = min(uRad / (z * 2.0 * uTan.y), 0.12), asp = uTan.y / uTan.x;
      float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, occ = 0.0;
      for (int i = 0; i < 12; i++){
        float t = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.3999632;
        vec2 s = vUv + vec2(cos(a) * asp, sin(a)) * rUV * t;
        vec3 v = vp(s, vz(s)) - P; float vv = dot(v, v);
        occ += max(0.0, dot(v, N) * inversesqrt(vv + 1e-4) - 0.12) * max(0.0, 1.0 - vv / (uRad * uRad * 2.2));
      }
      float ao = clamp(1.0 - occ / 12.0 * uK * 1.6, 0.0, 1.0);
      ao = mix(ao, 1.0, smoothstep(90.0, 170.0, z));
      gl_FragColor = vec4(ao, z, 0.0, 1.0);
    }`);
    // ...blurred, but not across edges (it compares depths)
    const aoBlur = pass({ tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec2 c = texture2D(tSrc, vUv).rg; float s = c.r, w = 1.0, tol = 0.04 * c.g + 0.15;
      for (int i = -3; i <= 3; i++){ if (i == 0) continue; vec2 o = texture2D(tSrc, vUv + uDir * float(i)).rg; float k = (1.0 - smoothstep(tol * 0.5, tol, abs(o.g - c.g))) * (1.0 - abs(float(i)) * 0.12); s += o.r * k; w += k; }
      gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`);
    // 2. sun rays (quarter size): bright open sky round the sun, then smeared toward the sun in two passes (16 x 16 steps)
    const rayMask = pass(Object.assign(camU(), { tScene: { value: null }, uSun: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uTexel: { value: new THREE.Vector2() } }), `${DEPTH}
    uniform sampler2D tScene; uniform vec2 uSun, uTexel; uniform float uAsp; varying vec2 vUv;
    void main(){
      float sky = 0.0; vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++){ vec2 o = vec2(i == 1 || i == 3 ? 1.0 : -1.0, i >= 2 ? 1.0 : -1.0) * uTexel * 1.5; sky += step(0.99999, texture2D(tDepth, vUv + o).r); }
      c = min(texture2D(tScene, vUv).rgb, vec3(2.0));
      float d = length((vUv - uSun) * vec2(uAsp, 1.0)), fall = pow(max(0.0, 1.0 - d / 0.85), 2.2);
      gl_FragColor = vec4(c * (sky * 0.25) * fall * (0.6 + 2.0 * exp(-d * 14.0)), 1.0);
    }`);
    const rayBlur = pass({ tSrc: { value: null }, uSun: { value: new THREE.Vector2() }, uLen: { value: 0.6 }, uDecay: { value: 0.96 } }, `uniform sampler2D tSrc; uniform vec2 uSun; uniform float uLen, uDecay; varying vec2 vUv;
    void main(){ vec2 dv = (uSun - vUv) * uLen / 16.0, p = vUv; vec3 s = vec3(0.0); float w = 1.0, tw = 0.0;
      for (int i = 0; i < 16; i++){ s += texture2D(tSrc, p).rgb * w; tw += w; w *= uDecay; p += dv; }
      gl_FragColor = vec4(s / tw, 1.0); }`);
    // how much of the sun disc is open sky (1 x 1): drives the flare and the glare
    const visMat = pass({ tDepth: { value: null }, uSun: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2() } }, `uniform sampler2D tDepth; uniform vec2 uSun, uR; varying vec2 vUv;
    void main(){ float v = 0.0;
      for (int i = 0; i < 16; i++){ float t = sqrt((float(i) + 0.5) / 16.0), a = float(i) * 2.3999632; vec2 p = uSun + vec2(cos(a), sin(a)) * uR * t;
        v += step(0.99999, texture2D(tDepth, p).r) * step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0); }
      gl_FragColor = vec4(v / 16.0, 0.0, 0.0, 1.0); }`);
    function draw(mat, target){ quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }

    // 3. the final picture: the composite pass (MSAA, bloom, grade, speed blur, raindrops) gets the extras spliced in
    Object.assign(U, { tAO: { value: aoB.texture }, tRay: { value: rayB.texture }, tVis: { value: visRT.texture }, uAOK: { value: 0 }, uRayCol: { value: new THREE.Vector3() },
      uSunUV: { value: new THREE.Vector2(-9, -9) }, uSunTint: { value: new THREE.Vector3() }, uFlare: { value: 0 }, uGlare: { value: 0 }, uGrain: { value: 0.022 }, uCA: { value: 0.0022 },
      uWarm: { value: 0 }, uNightK: { value: 0 }, uTeal: { value: 1 }, uFilm: { value: 0.55 } });
    {
      const cm = post.comp; let fs = cm.fragmentShader;
      const rep = (a, b) => { if (!fs.includes(a)) throw new Error('AO: composite changed: ' + a); fs = fs.replace(a, b); };
      rep('void main(){\n      vec2 uv = vUv;', `uniform sampler2D tAO, tRay, tVis; uniform float uAOK, uFlare, uGlare, uGrain, uCA, uWarm, uNightK, uTeal, uFilm; uniform vec2 uSunUV; uniform vec3 uRayCol, uSunTint;
    vec3 aoFilmic(vec3 x){ x *= 0.92; return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float aoGhost(vec2 uv, float asp, float k, float rad){ vec2 g = uSunUV + (vec2(0.5) - uSunUV) * k; float d = length((uv - g) * vec2(asp, 1.0)); return smoothstep(rad, rad * 0.7, d) * (0.6 + 0.4 * smoothstep(rad * 0.4, rad, d)); }
    vec3 aoFlare(vec2 uv, float asp){
      float vis = texture2D(tVis, vec2(0.5)).r; if (vis < 0.01) return vec3(0.0);
      vec2 d = (uv - uSunUV) * vec2(asp, 1.0); float r = length(d);
      vec3 f = uSunTint * (exp(-r * 8.0) * 0.2 + exp(-r * 34.0) * 0.4 + exp(-abs(d.y) * 240.0) * exp(-abs(d.x) * 2.2) * 0.16) * uGlare;
      if (uFlare > 0.001){
        f += (vec3(0.35, 0.6, 1.0) * aoGhost(uv, asp, 0.55, 0.035) + vec3(1.0, 0.55, 0.25) * aoGhost(uv, asp, 0.95, 0.06) + vec3(0.4, 1.0, 0.6) * aoGhost(uv, asp, 1.3, 0.025)
            + vec3(0.8, 0.4, 1.0) * aoGhost(uv, asp, 1.6, 0.09) * 0.6 + vec3(1.0, 0.85, 0.5) * aoGhost(uv, asp, 2.05, 0.045)) * 0.05 * uFlare;
        float hr = length((uv - (vec2(1.0) - uSunUV)) * vec2(asp, 1.0));   // a faint rainbow ring opposite the sun
        f += vec3(smoothstep(0.03, 0.0, abs(hr - 0.34)), smoothstep(0.03, 0.0, abs(hr - 0.32)), smoothstep(0.03, 0.0, abs(hr - 0.3))) * 0.025 * uFlare;
      }
      return f * vis;
    }
    void main(){
      vec2 uv = vUv;`);
      rep('ca = 0.00025 + sb * 0.003', 'ca = 0.00025 + sb * 0.003 + uCA * r * r');
      rep('col = max(col + (col - nb * 0.25) * uSharp * (1.0 - sb), vec3(0.0));', `col = max(col + (col - nb * 0.25) * uSharp * (1.0 - sb), vec3(0.0));
      if (uAOK > 0.001){ float ao = texture2D(tAO, uv).r, lum0 = dot(col, vec3(0.3333)); col *= mix(1.0, ao, cabM * uAOK * (1.0 - smoothstep(0.9, 2.2, lum0))); }
      if (uRayCol.x + uRayCol.y + uRayCol.z > 0.001) col += texture2D(tRay, uv).rgb * uRayCol;
      if (uGlare > 0.001) col += aoFlare(uv, uTexel.y / uTexel.x);`);
      rep('col = (col + bl * uBloom) * uExpo;', 'col = (col + bl * uBloom) * uExpo; vec3 aoPre = col;');
      rep('col = mix(col, hi, step(0.75, col));', 'col = mix(col, hi, step(0.75, col)); col = mix(col, aoFilmic(aoPre), uFilm);');
      rep('      if (uLines > 0.001)', `      {
        float lg = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col += uTeal * (vec3(-0.014, 0.004, 0.024) * (1.0 - smoothstep(0.04, 0.5, lg)) + vec3(0.026, 0.008, -0.024) * smoothstep(0.5, 1.0, lg));
        col *= mix(vec3(1.0), vec3(1.1, 0.99, 0.82), uWarm);
        col = mix(col, pow(max(col, 0.0), vec3(1.15)) + vec3(0.0, 0.002, 0.008), uNightK);
        float gn = fract(sin(dot(vUv * 1.37 + fract(uTime * 7.31), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        col = clamp(col + gn * uGrain * (0.45 + 0.55 * (1.0 - lg)), 0.0, 1.0);
      }
      if (uLines > 0.001)`);
      cm.fragmentShader = fs; cm.needsUpdate = true;
    }

    // 4. clouds: the same clouds in the same places, with fine wispy edges, lit from the side the sun is on: bright toward it, grey
    // behind, silver edges round the sun and pink-orange bellies at sunrise and sunset
    {
      Object.assign(cloudU, { uSunD: skyU.uSun, uSunC: skyU.uSunCol, uUltraK: dyn.ultraK });
      const m = clouds.material; m.fragmentShader = `uniform sampler2D tCloud; uniform vec2 uWind; uniform float uCov, uOp, uUltraK; uniform vec3 uLit, uShade, uSunD, uSunC; varying vec3 vW;
      float cl(vec2 p){ return texture2D(tCloud, p).r * 0.75 + texture2D(tCloud, p * 3.1 + 0.37).r * 0.25; }
      void main(){
        float r = length(vW.xz - cameraPosition.xz) / 4300.0, edge = 1.0 - smoothstep(0.45, 1.0, r); if (edge < 0.004) discard;
        vec2 p = vW.xz / 2400.0 + uWind; float n = cl(p), a, body = n; vec3 col;
        if (uUltraK > 0.5){
          body += ((texture2D(tCloud, p * 9.7 + uWind * 1.6).r - 0.5) * 0.13 + (texture2D(tCloud, p * 24.0 - uWind * 2.0).r - 0.5) * 0.06) * (1.0 - smoothstep(0.25, 0.7, r) * 0.7);
          a = smoothstep(uCov, uCov + 0.17, body) * edge; if (a < 0.004) discard;
          vec3 S = normalize(uSunD), V = normalize(vW - cameraPosition); vec2 q = S.xz / max(length(S.xz), 0.05) * 0.016; float occ = 0.0;
          for (int i = 1; i <= 4; i++) occ += max(cl(p + q * float(i)) - uCov, 0.0) * (1.15 - 0.2 * float(i));
          float thick = smoothstep(uCov + 0.04, uCov + 0.4, body), lit = exp(-occ * 3.2) * (1.0 - thick * 0.25), mu = max(dot(V, S), 0.0), low = 1.0 - smoothstep(0.05, 0.5, S.y);
          col = mix(uShade * 0.86, uLit * 1.08, clamp(lit * 1.15, 0.0, 1.0));
          col += uSunC * (vec3(1.0, 0.5, 0.32) * low * lit * 0.3 + pow(mu, 9.0) * (1.0 - thick) * 0.55);
        } else { a = smoothstep(uCov, uCov + 0.2, n) * edge; col = mix(uShade, uLit, smoothstep(uCov + 0.05, uCov + 0.35, n)); }
        col = mix(col, uShade * 1.05, smoothstep(0.3, 1.0, r) * 0.5);
        gl_FragColor = vec4(col, a * uOp);
      }`; m.needsUpdate = true;
    }
    // 5. wet roads: the mirror picture is smeared up and down like on real wet asphalt (sharp in the puddles), and a bit stronger
    {
      const prev = groundMat.onBeforeCompile, anchor = 'vec3 rc = texture2D(tRefl, vReflUv.xy / vReflUv.w + wob).rgb;', mixA = '+ rc * ra * 0.9;';
      groundMat.onBeforeCompile = sh => {
        prev(sh); sh.uniforms.uUltraK = dyn.ultraK;
        if (!sh.fragmentShader.includes(anchor) || !sh.fragmentShader.includes(mixA)) throw new Error('AO: road shader changed');
        sh.fragmentShader = sh.fragmentShader.replace('uniform sampler2D tRefl, tNoise;', 'uniform sampler2D tRefl, tNoise; uniform float uUltraK;')
          .replace(anchor, `vec2 ruv = vReflUv.xy / vReflUv.w + wob; vec3 rc = texture2D(tRefl, ruv).rgb;
      if (uUltraK > 0.5 && uReflOn * wetK > 0.02){ float sm = 0.02 * (1.0 - pud * 0.85);
        rc = rc * 0.4 + (texture2D(tRefl, ruv + vec2(0.0, sm * 0.45)).rgb + texture2D(tRefl, ruv - vec2(0.0, sm * 0.45)).rgb) * 0.18 + (texture2D(tRefl, ruv + vec2(0.0, sm)).rgb + texture2D(tRefl, ruv - vec2(0.0, sm)).rgb) * 0.12; }`)
          .replace(mixA, '+ rc * ra * (0.9 + 0.6 * uUltraK);');
      };
    }

    const sp = new THREE.Vector3(), fw = new THREE.Vector3(), ts = new THREE.Vector3(), tint = new THREE.Color(), MOON = new THREE.Color(0.7, 0.8, 1);
    const A = { on: true, k: { rays: 0, flare: 0, glare: 0 }, t: { aoA, rayA, visRT }, envOn: true, envMats: new Set(),
      passes: [aoMat, aoBlur, rayMask, rayBlur, visMat] };   // passes: built at the start (src/systems/start); the sun-ray ones are only drawn when you look toward the sun
    const off = () => { U.uAOK.value = 0; U.uRayCol.value.set(0, 0, 0); U.uGlare.value = 0; U.uFlare.value = 0; };
    post.mid = (sc, cam, main) => {
      if (sc !== scene || game.inSpace || dyn.ultraLow || !main.depthTexture){ off(); return; }
      const W = main.width, H = main.height, hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1), qw = Math.max(1, W >> 2), qh = Math.max(1, H >> 2);
      if (aoA.width !== hw || aoA.height !== hh){ aoA.setSize(hw, hh); aoB.setSize(hw, hh); }
      if (rayA.width !== qw || rayA.height !== qh){ rayA.setSize(qw, qh); rayB.setSize(qw, qh); }
      const ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), tx = ty * cam.aspect, dep = main.depthTexture;
      // ambient occlusion
      const au = aoMat.uniforms; au.tDepth.value = dep; au.uNear.value = cam.near; au.uFar.value = cam.far; au.uTan.value.set(tx, ty); au.uTexel.value.set(1 / W, 1 / H);
      draw(aoMat, aoA);
      aoBlur.uniforms.tSrc.value = aoA.texture; aoBlur.uniforms.uDir.value.set(1 / hw, 0); draw(aoBlur, aoB);
      aoBlur.uniforms.tSrc.value = aoB.texture; aoBlur.uniforms.uDir.value.set(0, 1 / hh); draw(aoBlur, aoA);
      U.tAO.value = aoA.texture; U.uAOK.value = (game.state === 'play' || PHO.on ? 0.9 : 0.75) * lerp(1, 0.75, game.darkness);
      // sun (by day) or moon (at night): where it is on screen, and how strong rays, flare and glare are
      const el = Math.sin((game.dayT - 0.25) * Math.PI * 2), night = el <= -0.05;
      cam.getWorldDirection(fw); ts.copy(sunSprite.position).sub(cam.position).normalize();
      const face = clamp((fw.dot(ts) - 0.1) / 0.5, 0, 1);
      sp.copy(sunSprite.position).project(cam);
      const sx = sp.x * 0.5 + 0.5, sy = sp.y * 0.5 + 0.5;
      const weather = Math.pow(1 - clamp(game.rainI * 1.3, 0, 1), 2) * clamp((fog.far - 250) / 500, 0, 1) * (game.WX.live ? 1 - clamp((game.WX.cloud - 0.6) / 0.4, 0, 0.7) : 1);
      const low = 1 - clamp((el - 0.05) / 0.5, 0, 1);   // low sun: sunrise and sunset
      let rays, flare, glare;
      if (night){ tint.copy(MOON); rays = 0.25 * face; flare = 0; glare = 0.35 * face; }
      else { tint.copy(env.sunCol).lerp(sunSprite.material.color, 0.3); rays = (0.55 + 0.75 * low) * face; flare = 0.9 * face; glare = (0.7 + 0.5 * low) * face; }
      const sunK = weather * (game.state === 'play' || PHO.on ? 1 : 0.6) * (game.inPlane && game.inPlane.y > 900 ? 0.5 : 1);
      A.k.rays = rays *= sunK; A.k.flare = flare *= sunK; A.k.glare = glare *= sunK;
      if (rays > 0.01 || glare > 0.01){
        U.uSunUV.value.set(sx, sy);
        const rm = rayMask.uniforms; rm.tDepth.value = dep; rm.tScene.value = main.texture; rm.uSun.value.set(sx, sy); rm.uAsp.value = W / H; rm.uTexel.value.set(1 / W, 1 / H);
        draw(rayMask, rayA);
        const rb = rayBlur.uniforms; rb.uSun.value.set(sx, sy);
        rb.tSrc.value = rayA.texture; rb.uLen.value = 0.65; rb.uDecay.value = 0.965; draw(rayBlur, rayB);
        rb.tSrc.value = rayB.texture; rb.uLen.value = 0.65 / 16; rb.uDecay.value = 0.995; draw(rayBlur, rayA);
        U.tRay.value = rayA.texture; U.uRayCol.value.set(tint.r, tint.g, tint.b).multiplyScalar(rays * 2.2);
        const vu = visMat.uniforms; vu.tDepth.value = dep; vu.uSun.value.set(sx, sy); vu.uR.value.set(0.012 * H / W, 0.012); draw(visMat, visRT);
        U.uSunTint.value.set(tint.r, tint.g, tint.b); U.uGlare.value = glare; U.uFlare.value = flare;
      } else { U.uRayCol.value.set(0, 0, 0); U.uGlare.value = 0; U.uFlare.value = 0; }
    };
    // film look: golden-hour warmth and deep nights follow the clock; everything is set just before each picture
    { const _r = post.render; post.render = function(sc, cam, thr){
        dyn.ultraK.value = dyn.ultraLow ? 0 : 1;   // too slow: the clouds, water, windows and roads go back to how High draws them
        if (sc === scene){
          const el = Math.sin((game.dayT - 0.25) * Math.PI * 2);
          U.uWarm.value = (1 - clamp(Math.abs(el - 0.12) / 0.25, 0, 1)) * (1 - game.darkness) * (1 - game.rainI * 0.7);
          U.uNightK.value = clamp((game.darkness - 0.4) / 0.5, 0, 1) * 0.6; U.uTeal.value = lerp(1, 0.7, game.darkness); U.uFilm.value = 0.55;
          U.uVig.value = lerp(0.28, 0.4, game.darkness); U.uCA.value = PHO.on ? 0.0012 : 0.0022; U.uGrain.value = 0.02;
          const w = wetNow(); window.AO_WET = w; probe.sh.coefficients[8].set(A.noWet ? 0 : w * 0.001, 0, 0);
          // the sky light: standard (shiny) materials without their own reflection map reflect the sky too, gently (so walls don't
          // wash out; skyEnv below gives it to each one). r128 did this with scene.environment, but since r163 that also
          // lights Lambert / Phong and ignores the material's envMapIntensity, so each material gets the map itself.
          const ev = A.noEnv ? null : game.envMap;
          if (!ev !== !A.envOn){ A.envOn = !!ev; for (const m of A.envMats){ m.envMap = ev; m.needsUpdate = true; } }
          if (A.noGrade){ U.uFilm.value = 0; U.uTeal.value = 0; U.uWarm.value = 0; U.uNightK.value = 0; }
          groundMat.specular.setScalar(Math.max(groundMat.specular.r, 0.16)); groundMat.shininess = Math.max(groundMat.shininess, 42);
        } else { U.uWarm.value = 0; U.uNightK.value = 0; U.uTeal.value = 0.5; U.uGrain.value = 0.012; U.uCA.value = 0.001; U.uFilm.value = 0.3; }
        return _r.call(this, sc, cam, thr);
      }; }
    // the sky light goes on each standard material the first time it is drawn in the city, just before its shader is
    // built (three calls material.onBeforeRender right before it picks the program). Before, a scan every 4 s added it
    // to materials that were already drawn, so each new one built its shader twice (a 100-400 ms hitch on Ultra).
    const skyEnv = m => { m.userData.aoEnv = 1; m.envMapIntensity *= 0.4; A.envMats.add(m); const ev = A.noEnv ? null : game.envMap; if (ev){ m.envMap = ev; m.needsUpdate = true; } };
    THREE.MeshStandardMaterial.prototype.onBeforeRender = function(r, sc){ if (sc === scene && !this.envMap && this.userData.aoEnv === undefined) skyEnv(this); };
    // the same for everything under root at once: the shader warm-up (src/systems/start) runs this before it builds them
    A.prepEnv = root => root.traverse(o => { const ms = o.material; if (!ms) return; for (const m of Array.isArray(ms) ? ms : [ms]) if (m.isMeshStandardMaterial && !m.envMap && m.userData.aoEnv === undefined) skyEnv(m); });
    return A;
  })();
}
