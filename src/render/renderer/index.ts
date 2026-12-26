// @ts-nocheck — converted from src/legacy/010-renderer-post.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, game, store } from '@core';

/** boots exactly where src/legacy/010-renderer-post.js used to run (src/modules/index.ts) */
export const slot = '010-renderer-post';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly GFX_HIGH: any;
    readonly renderer: any;
    readonly GFX_ULTRA: any;
    readonly floatRT: any;
    readonly HDR: any;
    readonly scene: any;
    readonly fog: any;
    readonly skyG: any;
    readonly skyTex: any;
    readonly camera: any;
    readonly hemi: any;
    readonly sun: any;
    readonly sunDir: any;
    readonly CULL: any;
    readonly post: any;
    readonly dyn: any;
    adaptResolution: any;
    warmShader: any;
    readonly warmList: any;
  }
}

export function init(): void {
  // things that only appear later (made on the first crash, ...): their shaders are built at the start with the city's
  // (src/systems/start); the samples stay hidden in the scene so their shaders are kept even when the real ones go
  const warmList = [], warmShader = (...objs) => { warmList.push(...objs); };
  provide({ get GFX_HIGH(){ return GFX_HIGH; }, get renderer(){ return renderer; },
    get GFX_ULTRA(){ return GFX_ULTRA; }, get floatRT(){ return floatRT; }, get HDR(){ return HDR; },
    get scene(){ return scene; }, get fog(){ return fog; }, get skyG(){ return skyG; },
    get skyTex(){ return skyTex; }, get camera(){ return camera; }, get hemi(){ return hemi; },
    get sun(){ return sun; }, get sunDir(){ return sunDir; }, get CULL(){ return CULL; }, get post(){ return post; },
    get dyn(){ return dyn; }, adaptResolution, warmShader, warmList });
  /* ================= renderer & scene ================= */
  /* colour (three r152+): the game was made on r128 without colour management. Hex colours are used as they are (not
     converted from sRGB), textures are not decoded unless marked sRGB, and nothing is encoded on the way to the screen:
     the post pass (below) writes the final picture itself. */
  THREE.ColorManagement.enabled = false;
  const canvas = $('game');
  const GFX_HIGH = (store.get('roadRiot.gfx') || (matchMedia('(pointer: coarse)').matches ? 'low' : 'high')) !== 'low';   // phones start on Low so they stay smooth
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(GFX_HIGH ? Math.min(devicePixelRatio || 1, 1.5) : 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  // checking each new shader for mistakes makes the game wait for it to finish building (a freeze when new things appear);
  // the dev / test builds (which have the frame pump) keep checking, so the tests still catch broken shaders
  renderer.debug.checkShaderErrors = typeof window.__pump === 'function';
  /* three.js upgrade (refactor Step 5): keep the look the game was designed with on r128. Each patch says so in the
     console if its anchor is gone after another upgrade (tools/shader-anchors.mjs lists those warnings). */
  const chunkPatch = (name, from, to) => {
    const C = THREE.ShaderChunk, hit = C[name] && (typeof from === 'string' ? C[name].includes(from) : from.test(C[name]));
    if (!hit){ console.warn('[three-compat] ' + name + ': anchor not found: ' + String(from).slice(0, 80)); return; }
    C[name] = C[name].replace(from, to);
  };
  // r155+ lights are physical: no built-in x PI on light colours, and point / spot lights fade with the inverse square of
  // the distance. Every light in the game was tuned with the old "legacy" lights, so put both back for all materials:
  // light colours x PI (ambient, hemisphere, sun, point, spot; not the light probe, like before), and the old falloff
  // (none without a distance, else (1 - d / distance) ^ decay).
  chunkPatch('lights_pars_begin', 'vec3 irradiance = ambientLightColor;', 'vec3 irradiance = ambientLightColor * PI;');
  chunkPatch('lights_pars_begin', 'light.color = directionalLight.color;', 'light.color = directionalLight.color * PI;');
  chunkPatch('lights_pars_begin', 'light.color = pointLight.color;', 'light.color = pointLight.color * PI;');
  chunkPatch('lights_pars_begin', 'light.color = spotLight.color * spotAttenuation;', 'light.color = spotLight.color * PI * spotAttenuation;');
  chunkPatch('lights_pars_begin', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;');
  chunkPatch('lights_pars_begin', /float getDistanceAttenuation\(([^)]*)\) \{[\s\S]*?\n\}\n/, `float getDistanceAttenuation($1) {
	if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
	return 1.0;
}
`);
  /* shadows: r181+ has no PCFSoftShadowMap; its PCFShadowMap reads the depth with hardware compare (each read already
     bilinear). The game's r128 PCFSoft was a 3x3 bilinear grid: the same thing is 3x3 hardware reads one texel apart
     (exactly the same weights), so that replaces three's 5 noisy reads. Ultra (group AO) instead reads 16 taps on a
     spiral turned a little per pixel, 2.4 texels wide: softer edges at the same cost. */
  const ULTRA_WANTED = GFX_HIGH && store.get('roadRiot.gfx') === 'ultra';
  chunkPatch('shadowmap_pars_fragment', /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \([\s\S]*?\) \* 0\.2;/, ULTRA_WANTED ? `float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = 0.0;
				for ( int i = 0; i < 16; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * texelSize * 3.8, shadowCoord.z ) );
				shadow *= 1.0 / 16.0;` : `shadow = 0.0;
				for ( int i = - 1; i <= 1; i ++ ) for ( int j = - 1; j <= 1; j ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( float( i ), float( j ) ) * texelSize, shadowCoord.z ) );
				shadow *= 1.0 / 9.0;`);
  // group AO: Graphics "Ultra" (above High): soft shadows, ambient occlusion, sun rays, film colour, wet shine. Needs WebGL2.
  const GFX_ULTRA = ULTRA_WANTED;   // three r162+ is WebGL2 only, so Ultra no longer needs a check
  if (GFX_ULTRA){
    const C = THREE.ShaderChunk;
    // paint, chrome and glass mirror their surroundings a bit more (the first of these returns is the reflection)
    chunkPatch('envmap_physical_pars_fragment', 'return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * 1.25;');
    // wet surfaces in the rain: the wetness rides in the (otherwise unused) last light-probe number, so every lit material
    // gets it without its own uniform. Darker colour (more on things facing up), glossier Phong/Standard surfaces.
    C.lights_pars_begin += `\n#define AO_WET_LIT 1\n#ifdef USE_LIGHT_PROBES\nfloat aoWet(){ return clamp( lightProbe[ 8 ].x * 1000.0, 0.0, 1.0 ); }\n#else\nfloat aoWet(){ return 0.0; }\n#endif\n`;   // r159+ declares lightProbe only in scenes with a probe
    C.color_fragment += `
    #ifdef AO_WET_LIT
      float aoWk = aoWet();
      #if ( defined( PHONG ) || defined( STANDARD ) ) && ! defined( FLAT_SHADED )
        aoWk *= 0.25 + 0.75 * clamp( dot( normalize( vNormal ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) * 1.5, 0.0, 1.0 );
        diffuseColor.rgb *= 1.0 - aoWk * 0.3;
      #else
        diffuseColor.rgb *= 1.0 - aoWk * 0.2;
      #endif
    #endif`;
    C.roughnessmap_fragment += `
    #ifdef AO_WET_LIT
      roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.22 + 0.06, aoWk );
    #endif`;
    C.lights_phong_fragment += `
    #ifdef AO_WET_LIT
      material.specularShininess = mix( material.specularShininess, max( material.specularShininess, 90.0 ), aoWk );
      material.specularColor = mix( material.specularColor, max( material.specularColor, vec3( 0.32 ) ), aoWk );
    #endif`;
  }
  // half-float render targets let neon, lamps and lit windows go "brighter than white" so the bloom pass can make them glow
  const floatRT = !!(renderer.capabilities.isWebGL2 && renderer.extensions.get('EXT_color_buffer_float'));
  const HDR = floatRT ? 2.4 : 1;
  game.gdt = 0.016;
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0xe0708e, 140, 680); scene.fog = fog;
  const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256;
  const skyG = skyC.getContext('2d'); const skyTex = new THREE.CanvasTexture(skyC); scene.background = skyTex;
  const camera = new THREE.PerspectiveCamera(65, 1, 0.5, 4000);
  const hemi = new THREE.HemisphereLight(0xffe0ec, 0x3a2050, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb48a, 0.85); scene.add(sun, sun.target);
  const SHR = GFX_HIGH ? 68 : 45;   // group T: a bit smaller, and pushed ahead of the camera (see simFrame) so it still covers what you see
  sun.castShadow = true; sun.shadow.mapSize.set(GFX_HIGH ? 4096 : 2048, GFX_HIGH ? 4096 : 2048); Object.assign(sun.shadow.camera, { left: -SHR, right: SHR, top: SHR, bottom: -SHR, near: 1, far: 500 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const sunDir = new THREE.Vector3(-1, 0.6, 0.3).normalize();
  /* ===== group T: speed-ups for phones and slower laptops =====
     1. CULL: while the city is drawn, things fully hidden in the fog and tiny far-away bits (a few pixels big) are skipped.
        Only lit materials (no glow) are dropped for being small, so lamps and neon still sparkle from far away.
     2. Matrices of things that didn't move aren't worked out again every frame (most of the 8,000 objects stand still). */
  const CULL = { d: 0, k: 0, im: 0, all: false, p: new THREE.Vector3(), f: new THREE.Vector3() };
  {
    const _s = new THREE.Sphere();
    const fogged = m => Array.isArray(m) ? m.every(fogged) : !!m && m.fog === true;
    const dull = m => Array.isArray(m) ? m.every(dull) : !!m && (m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial) && !m.transparent && (!m.emissive || m.emissiveIntensity === 0 || (m.emissive.r + m.emissive.g + m.emissive.b) < 0.05);
    THREE.Frustum.prototype.intersectsObject = function(o){
      if (CULL.all) return true;   // the shader warm-up picture (src/systems/start) draws everything, shadows included
      const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere();
      _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      if (CULL.d > 0){
        const c = _s.center, p = CULL.p, f = CULL.f, dep = (c.x - p.x) * f.x + (c.y - p.y) * f.y + (c.z - p.z) * f.z;
        if (dep - _s.radius > CULL.d && fogged(o.material)) return false;              // deeper than the fog: only fog colour would show
        if (CULL.k > 0 && dep > 30 && !o.isInstancedMesh && !o.userData.noCull && _s.radius < dep * CULL.k * (this === sun.shadow._frustum ? 4 : 1) && dull(o.material)) return false;   // smaller than a few pixels (small shadows sooner)
        if (CULL.im > 0 && o.isInstancedMesh && dep > CULL.im && !o.userData.crowd && dull(o.material)) return false;   // reflection: far trees and wall details
      }
      return this.intersectsSphere(_s);
    };
    // the fog depth limit and the smallest size worth drawing (in pixels) for a camera
    CULL.from = (cam, far, px, hPx) => { cam.updateMatrixWorld(); CULL.p.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(CULL.f); CULL.d = far; CULL.k = px > 0 ? px * Math.tan(cam.fov * Math.PI / 360) / Math.max(120, hPx) : 0; };
    CULL.off = () => { CULL.d = 0; CULL.k = 0; CULL.im = 0; };
    const O3 = THREE.Object3D.prototype;
    O3.updateMatrixWorld = function(force){
      if (this.matrixAutoUpdate){
        const p = this.position, q = this.quaternion, s = this.scale; let c = this._mk;
        if (c === undefined) c = this._mk = [NaN, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        if (c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q.x || c[4] !== q.y || c[5] !== q.z || c[6] !== q.w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z){
          this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
          c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
        }
      }
      if (this.matrixWorldNeedsUpdate || force){
        if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
        this.matrixWorldNeedsUpdate = false; force = true;
      }
      const ch = this.children;
      // the once-a-frame update before drawing skips hidden things (nothing under them is drawn); they catch up when shown
      if (CULL.skipHidden) for (let i = 0, l = ch.length; i < l; i++){ const c = ch[i]; if (!c.visible){ c._mws = true; continue; } if (c._mws){ c._mws = false; c.updateMatrixWorld(true); } else c.updateMatrixWorld(force); }
      else for (let i = 0, l = ch.length; i < l; i++) ch[i].updateMatrixWorld(force);
    };
    // something moved to a new parent must work out its world matrix again even if it didn't move itself
    const add0 = O3.add; O3.add = function(...objs){ for (const o of objs) if (o && o.isObject3D) o.matrixWorldNeedsUpdate = true; return add0.apply(this, objs); };
  }

  /* ================= post-processing: MSAA, bloom glow, film colour grade, speed blur ================= */
  const post = (() => {
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false };
    const msaa = GFX_HIGH && renderer.capabilities.isWebGL2;
    const main = new THREE.WebGLRenderTarget(1, 1, Object.assign({}, opt, { depthBuffer: true, samples: msaa ? 4 : 0 }));
    if (GFX_ULTRA){ main.depthTexture = new THREE.DepthTexture(1, 1); main.depthTexture.type = THREE.UnsignedIntType; }   // group AO: the depth feeds ambient occlusion and sun rays
    const LV = GFX_HIGH ? 5 : 3, ITER = GFX_HIGH ? 6 : 2;
    const bright = new THREE.WebGLRenderTarget(1, 1, opt), blurA = [], blurB = [];
    for (let i = 0; i < LV; i++){ blurA.push(new THREE.WebGLRenderTarget(1, 1, opt)); blurB.push(new THREE.WebGLRenderTarget(1, 1, opt)); }
    const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qScene.add(quad);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const pass = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    const brightMat = pass({ tSrc: { value: null }, uThr: { value: 1 }, uKnee: { value: 0.35 } }, `
    uniform sampler2D tSrc; uniform float uThr, uKnee; varying vec2 vUv;
    void main(){ vec3 c = min(texture2D(tSrc, vUv).rgb, vec3(3.0)); float b = max(c.r, max(c.g, c.b));
      float s = clamp(b - uThr + uKnee, 0.0, 2.0 * uKnee); s = s * s / (4.0 * uKnee + 1e-4);
      gl_FragColor = vec4(c * max(s, b - uThr) / max(b, 1e-4), 1.0); }`);
    const blurMat = pass({ tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, `
    uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.227027;
      c += (texture2D(tSrc, vUv + uDir * 1.3846).rgb + texture2D(tSrc, vUv - uDir * 1.3846).rgb) * 0.3162162;
      c += (texture2D(tSrc, vUv + uDir * 3.2308).rgb + texture2D(tSrc, vUv - uDir * 3.2308).rgb) * 0.0702703;
      gl_FragColor = vec4(c, 1.0); }`);
    const cu = { uSharp: { value: 0.35 }, uTexel: { value: new THREE.Vector2(1, 1) }, tScene: { value: null }, uBloom: { value: 0.8 }, uSpeed: { value: 0 }, uTime: { value: 0 }, uVig: { value: 0.35 }, uSat: { value: 1.1 }, uExpo: { value: 1.04 }, uLift: { value: new THREE.Vector3(0.035, 0.0, 0.055) }, uHeatA: { value: new THREE.Vector2() }, uHeatB: { value: new THREE.Vector2() }, uHeatW: { value: 0.02 }, uHeatK: { value: 0 } };
    cu.uRoadHaze = { value: 0 }; cu.uHazeY = { value: 0.5 };   // midday heat haze over the roads
    cu.uDrop = { value: 0 }; cu.uDropT = { value: 0 }; cu.uDropV = { value: 0 }; cu.uWipe = { value: 0 }; cu.uWipeP = { value: 0 }; cu.uLines = { value: 0 }; cu.uCabin = { value: 0 }; cu.uGlass = { value: new THREE.Matrix3() }; cu.uGlassB = { value: new THREE.Vector4(1, 1, 0, 0) };   // group P: raindrops on the screen, wipers, speed lines
    for (let i = 0; i < 5; i++) cu['tB' + i] = { value: null };
    const compMat = pass(cu, `
    #define LV ${LV}
    #define ITER ${ITER}
    uniform sampler2D tScene, tB0, tB1, tB2, tB3, tB4; uniform float uBloom, uSpeed, uTime, uVig, uSat, uExpo, uSharp; uniform vec2 uTexel; uniform vec3 uLift; varying vec2 vUv;
    uniform vec2 uHeatA, uHeatB; uniform float uHeatW, uHeatK;
    uniform float uRoadHaze, uHazeY;
    uniform float uDrop, uDropT, uDropV, uWipe, uWipeP, uLines, uCabin; uniform mat3 uGlass; uniform vec4 uGlassB;   // uCabin: 1 jet or rocket cockpit, 2 car (uGlass turns a screen spot into a spot on the windscreen, in metres)
    float pH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    // group P: one layer of raindrops on the lens. Each drop bends the picture behind it; at speed they slide outwards and stretch
    vec3 dropLayer(vec2 uv, float asp, float sc, float sd){
      vec2 q = vec2(uv.x * asp, uv.y) * sc, id = floor(q), f = fract(q) - 0.5;
      float r1 = pH(id + sd), r2 = pH(id + sd + 7.13), r3 = pH(id + sd + 3.71);
      if (r2 > 0.2 + 0.6 * uDrop) return vec3(0.0);
      float life = fract(uDropT * (0.1 + r3 * 0.15 + uDropV * 0.8) + r1);
      vec2 dir = normalize(vec2((uv.x - 0.5) * 2.2, 0.7)), c = (vec2(r1, r3) - 0.5) * 0.24 + dir * uDropV * life * 0.18, p = f - c;
      float al = dot(p, dir), ac = dot(p, vec2(-dir.y, dir.x)); if (al < 0.0) al /= 1.0 + uDropV * 2.6;
      float rad = (0.07 + r3 * 0.08) * (1.0 - uDropV * 0.35); vec2 pp = vec2(al, ac) / rad;
      float m = (1.0 - smoothstep(0.5, 1.0, length(pp))) * smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.7, 1.0, life));
      return vec3((dir * pp.x + vec2(-dir.y, dir.x) * pp.y) * m / sc, m);
    }
    // cockpit wipers: a blade sweeps across and back; drops it passed come back slowly
    float wipeK(vec2 uv, float asp, out float blade){
      blade = 0.0; vec2 p = vec2((uv.x - 0.5) * asp, uv.y + 0.3); float L = length(p); if (L > 1.35) return 1.0;
      float k = clamp((atan(p.y, p.x) - 0.3) / 2.54, 0.0, 1.0), ph = uWipeP, pu = 0.3 * k, pd = 0.6 - 0.3 * k;
      float since = ph >= pd ? ph - pd : ph >= pu ? ph - pu : ph + 1.0 - pd;
      float kb = ph < 0.3 ? ph / 0.3 : ph < 0.6 ? 1.0 - (ph - 0.3) / 0.3 : 0.0, ab = 0.3 + kb * 2.54;
      blade = (1.0 - smoothstep(0.006, 0.011, abs(sin(atan(p.y, p.x) - ab)) * L)) * step(0.45, L) * step(0.0, cos(atan(p.y, p.x) - ab));
      return smoothstep(0.0, 0.8, since * uWipe);
    }
    // a car's two wipers, on the glass itself: how dry-wiped this spot still is
    float wipeG(vec2 q){
      float w = 1.0, ph = uWipeP;
      for (int i = 0; i < 2; i++){ vec2 p = q - vec2(i == 0 ? uGlassB.z : uGlassB.w, 0.025); float r = length(p), k = (atan(p.y, p.x) - 0.05) / 1.75; if (r < 0.09 || r > 0.59 || k < 0.0 || k > 1.0) continue;
        float pu = 0.3 * k, pd = 0.6 - 0.3 * k, since = ph >= pd ? ph - pd : ph >= pu ? ph - pu : ph + 1.0 - pd; w = min(w, smoothstep(0.0, 0.8, since * uWipe)); }
      return w;
    }
    float speedLines(vec2 uv, float asp){
      vec2 d = (uv - 0.5) * vec2(asp, 1.0); float r = length(d), s = atan(d.y, d.x) * 22.0, id = floor(s), rn = pH(vec2(id, 1.7));
      float line = 1.0 - smoothstep(0.03 + rn * 0.05, 0.06 + rn * 0.09, abs(fract(s) - 0.5));
      float dash = fract(r * (1.2 + rn) - uDropT * (1.6 + rn * 2.5) + rn * 9.0);
      return line * smoothstep(0.0, 0.1, dash) * (1.0 - smoothstep(0.3, 0.55, dash)) * step(0.5, rn) * smoothstep(0.3, 0.85, r);
    }
    void main(){
      vec2 uv = vUv;
      #if ${GFX_HIGH ? 1 : 0}
      // heat haze over hot roads at midday: the far road just under the horizon shimmers (cheap: a few sines, High graphics only)
      if (uRoadHaze > 0.001){
        float hb = smoothstep(uHazeY - 0.13, uHazeY - 0.035, uv.y) * (1.0 - smoothstep(uHazeY - 0.015, uHazeY + 0.02, uv.y));
        uv.x += (sin(uv.y * 410.0 + uTime * 7.3) * 0.6 + sin(uv.y * 173.0 - uTime * 4.1 + uv.x * 23.0) * 0.4) * 0.0011 * uRoadHaze * hb;
        uv.y += sin(uv.x * 131.0 + uTime * 5.2) * 0.0005 * uRoadHaze * hb;
      }
      #endif
      // heat ripple behind a jet engine: wobble the picture inside a soft tube from the nozzle down the exhaust
      if (uHeatK > 0.001){
        float asp = uTexel.y / uTexel.x; vec2 ab = uHeatB - uHeatA; ab.x *= asp; vec2 pa = uv - uHeatA; pa.x *= asp;
        float L2 = max(dot(ab, ab), 1e-7), hh = clamp(dot(pa, ab) / L2, 0.0, 1.0); vec2 dd = pa - ab * hh;
        float w = uHeatW * (0.8 + 2.2 * hh), m = exp(-dot(dd, dd) / (w * w)) * (1.0 - hh * hh) * uHeatK;
        vec2 q = uv * vec2(asp, 1.0) / clamp(uHeatW * 0.5, 0.004, 0.012);   // small quick ripples, also when the camera is close
        uv += vec2(sin(q.y * 2.7 + uTime * 23.0) + sin(q.x * 1.9 - uTime * 17.0) * 0.6, cos(q.x * 2.3 + uTime * 19.0) + cos(q.y * 3.1 - uTime * 29.0) * 0.5) * m * min(uHeatW, 0.03) * 0.035;
      }
      float dropM = 0.0, blade = 0.0, cabM = uCabin > 0.5 ? smoothstep(0.4, 0.95, texture2D(tScene, uv).a) : 1.0;   // 0 on everything inside the cabin
      if (uDrop > 0.001){   // group P: raindrops on the screen
        float asp = uTexel.y / uTexel.x, wk = uWipe > 0.0 ? wipeK(vUv, asp, blade) : 1.0;
        vec2 du = vUv; float da = asp;
        if (uCabin > 1.5){ wk = 1.0; blade = 0.0; vec3 gg = uGlass * vec3(vUv * 2.0 - 1.0, 1.0); if (gg.z > 0.0){ vec2 q = gg.xy / gg.z; if (abs(q.x) < uGlassB.x && q.y > -0.05 && q.y < uGlassB.y){ du = q * 1.5 + 0.5; da = 1.0; if (uWipe > 0.0) wk = wipeG(q); } } }
        vec3 dr = dropLayer(du, da, 7.0, 0.0);
        #if ${GFX_HIGH ? 1 : 0}
        dr += dropLayer(du, da, 13.0, 4.3) * 0.8;
        #endif
        if (uWipe > 0.0 && uCabin < 0.5) wk *= smoothstep(0.3, 0.4, vUv.y);   // cockpit: only on the windscreen, not the dashboard
        wk *= cabM; vec2 u2 = uv - dr.xy * 0.9 * wk; if (uCabin < 0.5 || texture2D(tScene, u2).a > 0.5) uv = u2; dropM = min(1.0, dr.z) * wk; blade *= smoothstep(0.3, 0.36, vUv.y);
      }
      vec2 d = uv - 0.5; float r = length(d);
      float sb = uSpeed * smoothstep(0.12, 0.75, r), ca = 0.00025 + sb * 0.003;
      vec3 col = vec3(0.0);
      // the speed-blur steps all read the same spot where there is no blur (the middle of the screen, or standing still): read it once there
      int its = sb > 0.0005 ? ITER : 1;
      for (int i = 0; i < ITER; i++){ if (i >= its) break; vec2 u = uv - d * (float(i) / float(its) * sb * 0.07);
        col += vec3(texture2D(tScene, u - d * ca).r, texture2D(tScene, u).g, texture2D(tScene, u + d * ca).b); }
      col /= float(its);
      // sharpen: push each pixel away from the average of its neighbours (stronger when drawing below full resolution)
      vec3 nb = texture2D(tScene, uv + vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, uv - vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, uv + vec2(0.0, uTexel.y)).rgb + texture2D(tScene, uv - vec2(0.0, uTexel.y)).rgb;
      col = max(col + (col - nb * 0.25) * uSharp * (1.0 - sb), vec3(0.0));
      vec3 bl = texture2D(tB0, uv).rgb * 0.55 + texture2D(tB1, uv).rgb * 0.7 + texture2D(tB2, uv).rgb * 0.85;
      #if LV > 3
      bl += texture2D(tB3, uv).rgb * 0.95 + texture2D(tB4, uv).rgb * 1.05;
      #endif
      col = (col + bl * uBloom) * uExpo;
      // soft shoulder: everything under 0.75 stays as designed, highlights roll off smoothly to white
      vec3 hi = 0.75 + 0.25 * (1.0 - exp(-(max(col, 0.75) - 0.75) / 0.25));
      col = mix(col, hi, step(0.75, col));
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat);
      col += uLift * (1.0 - smoothstep(0.0, 0.45, l));
      col = clamp(col, 0.0, 1.0); col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
      if (uLines > 0.001) col = mix(col, vec3(1.0), speedLines(vUv, uTexel.y / uTexel.x) * uLines * 0.3 * cabM);   // group P: speed lines
      col = col * (1.0 + dropM * 0.08) * (1.0 - blade * 0.85);
      col *= 1.0 - uVig * smoothstep(0.38, 0.9, r);
      col += (fract(sin(dot(uv + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012;
      gl_FragColor = vec4(col, 1.0);
    }`);
    const sz = new THREE.Vector2();
    function setSize(){
      renderer.getDrawingBufferSize(sz); const W = Math.max(1, sz.x), H = Math.max(1, sz.y);
      main.setSize(W, H); bright.setSize(Math.max(1, W >> 1), Math.max(1, H >> 1)); cu.uTexel.value.set(1 / W, 1 / H);
      cu.uSharp.value = renderer.getPixelRatio() < (devicePixelRatio || 1) - 0.01 ? 0.3 : 0.15;
      for (let i = 0; i < LV; i++){ const w = Math.max(1, W >> (i + 1)), h = Math.max(1, H >> (i + 1)); blurA[i].setSize(w, h); blurB[i].setSize(w, h); }
    }
    function draw(mat, target){ quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }
    function render(sc, cam, thr){
      renderer.shadowMap.needsUpdate = !dyn.noShadow;
      renderer.setRenderTarget(main); renderer.render(sc, cam);
      if (api.mid) api.mid(sc, cam, main);   // group AO: Ultra passes (ambient occlusion, sun rays) read the picture and its depth here
      brightMat.uniforms.tSrc.value = main.texture; brightMat.uniforms.uThr.value = floatRT ? (thr || 1) : 0.85; draw(brightMat, bright);
      let src = bright.texture;
      for (let i = 0; i < LV; i++){
        const a = blurA[i], b = blurB[i];
        blurMat.uniforms.tSrc.value = src; blurMat.uniforms.uDir.value.set(1 / a.width, 0); draw(blurMat, a);
        blurMat.uniforms.tSrc.value = a.texture; blurMat.uniforms.uDir.value.set(0, 1 / a.height); draw(blurMat, b);
        src = b.texture; cu['tB' + i].value = b.texture;
      }
      for (let i = LV; i < 5; i++) cu['tB' + i].value = blurB[LV - 1].texture;
      cu.tScene.value = main.texture; cu.uTime.value = performance.now() / 1000;
      draw(compMat, null);
    }
    const api = { setSize, render, u: cu, comp: compMat, main, mid: null };
    return api;
  })();
  function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(); }
  addEventListener('resize', resize); resize();
  // automatic resolution: if frames get slow, render fewer pixels (and never climb back above a level that was too slow)
  const dyn = { ultraK: { value: 1 }, pr: renderer.getPixelRatio(), ceil: GFX_HIGH ? Math.min(devicePixelRatio || 1, 1.5) : 1, acc: 0, n: 0, cool: 4, detail: 1, good: 0, cpu: 0 };
  function adaptResolution(realDt){
    dyn.acc += realDt; dyn.n++; dyn.cool -= realDt;
    if (dyn.acc < 1.5) return;
    const avg = dyn.acc / dyn.n; dyn.acc = 0; dyn.n = 0;
    if (dyn.cool > 0 || document.hidden) return;
    let pr = dyn.pr;
    // slow (under ~48 fps), one step at a time (group T): sharp screens first drop to normal resolution, then small details
    // are drawn closer in, wet-road reflections switch off, the shadow map halves, the resolution goes a bit lower and,
    // as the very last step, shadows switch off. When it's fast again resolution and details come back.
    const slow = avg > 1 / 48, minPr = GFX_HIGH ? 0.85 : 0.75;
    // too slow because the computer can't PREPARE the frames fast enough (dyn.cpu: the frame's own work, measured in
    // src/systems/frame)? Then fewer pixels would only make it blurry, not faster: first draw fewer things (details
    // closer in, no road reflection) and keep the resolution; only then the usual steps below.
    if (slow && dyn.cpu > avg * 1000 * 0.8){
      if (dyn.detail > 0.6){ dyn.detail = Math.max(0.6, dyn.detail - 0.2); dyn.cool = 2; return; }
      if (L.refl.on && !dyn.noRefl){ dyn.noRefl = true; dyn.cool = 3; return; }
    }
    if (slow && GFX_ULTRA && !dyn.ultraLow){ dyn.ultraLow = true; dyn.cool = 3; return; }   // group AO: Ultra's extra passes go first (it then looks like High)
    else if (slow && pr > 1){ pr = Math.max(1, pr - 0.25); }
    else if (slow && dyn.detail > 0.6){ dyn.detail = Math.max(0.6, dyn.detail - 0.2); dyn.cool = 2; return; }
    else if (slow && L.refl.on && !dyn.noRefl){ dyn.noRefl = true; dyn.cool = 3; return; }
    else if (slow && !dyn.lowShadow){ dyn.lowShadow = true; dyn.cool = 3; sun.shadow.mapSize.set(sun.shadow.mapSize.x >> 1, sun.shadow.mapSize.y >> 1); if (sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map = null; } return; }
    else if (slow && pr > minPr){ pr = Math.max(minPr, pr - 0.1); }
    else if (slow && !dyn.noShadow){ dyn.noShadow = true; sun.shadow.intensity = 0; dyn.cool = 4; return; }   // not castShadow = false: that rebuilds every shader at once (a long freeze); the map just stops updating
    else if (avg < 1 / 62){ dyn.good += 1.5; if (dyn.good > 6){ dyn.good = 0; if (pr < dyn.ceil) pr = Math.min(dyn.ceil, pr + 0.15); else if (dyn.detail < 1) dyn.detail = Math.min(1, dyn.detail + 0.2); } }
    if (avg > 1 / 58) dyn.good = 0;
    if (pr !== dyn.pr){ dyn.pr = pr; renderer.setPixelRatio(pr); resize(); dyn.cool = 3; }
  }
}
