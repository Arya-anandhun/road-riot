// @ts-nocheck — converted from src/legacy/410-P-weather-speed-fx.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, api, clamp, define, game, keys, lerp, onHook, override, store, wrap } from '@core';

/** boots exactly where src/legacy/410-P-weather-speed-fx.js used to run (src/modules/index.ts) */
export const slot = '410-P-weather-speed-fx';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly FXS: any;
    readonly PW: any;
    readonly pHigh: any;
    readonly PX: any;
    readonly wetAmt: any;
    readonly pov3: any;
    tyrePuff: any;
    pSplashSnd: any;
  }
}

export function init(): void {
  const { GFX_HIGH, scene, fog, camera, post, dyn, noiseTex, groundMat, refl, skyU, sunSprite, cloudU, SURF,
    puddleAt, IST, hash3, env, LT, lightPos, lightGeo, lightning, noiseBuffer, toBus, adminLog, smokeTex, rearWheel,
    emitSmoke, emitSparks, placeSkid, PHO } = LG;
  define({ tyrePuff: tyrePuffBase });   // wrappable: wrap('tyrePuff', next => …)
  provide({ get FXS(){ return FXS; }, get PW(){ return PW; }, get pHigh(){ return pHigh; }, get PX(){ return PX; }, get SPK(){ return SPK; },
    get wetAmt(){ return wetAmt; }, get pov3(){ return pov3; }, tyrePuff, pSplashSnd });
  // ---
  /*@@JS_P@@*/
  /* ================= group P: weather and speed effects =================
     Screen raindrops (and cockpit wipers), puddles that splash and slow you a little, brighter lightning bolts and storms in
     the game sky too, morning fog, speed lines, tyre smoke / dust / spray that depends on the ground, streaky sparks,
     car-on-car scrapes, a bumpy camera on rough ground, and two switches in Settings. Particles are two instanced meshes
     (one draw call each) instead of one sprite per puff. */
  const FXS = Object.assign({ speed: true, shake: true }, (() => { try { return JSON.parse(store.get('roadRiot.fxP') || '{}') || {}; } catch(e){ return {}; } })());
  game.camShakeK = FXS.shake ? 1 : 0;
  {
    const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'justify-content:flex-start;gap:8px';
    row.innerHTML = '<button class="btn" id="setSpdFx"></button><button class="btn" id="setShake"></button>';
    $('setSec').appendChild(row);
    const lab = () => { $('setSpdFx').textContent = 'Speed effects: ' + (FXS.speed ? 'On' : 'Off'); $('setShake').textContent = 'Camera shake: ' + (FXS.shake ? 'On' : 'Off'); };
    const sv = () => { store.set('roadRiot.fxP', JSON.stringify(FXS)); game.camShakeK = FXS.shake ? 1 : 0; lab(); };
    $('setSpdFx').onclick = () => { FXS.speed = !FXS.speed; sv(); };
    $('setShake').onclick = () => { FXS.shake = !FXS.shake; sv(); };
    lab();
  }
  const PW = { lens: 0, wipeP: 0, wipeOn: 0, speed: 0, fogK: 0, fogForce: null, stormForce: null, lastRainT: 0, gameDay: 0, lastDayT: 0, pud: 0, inPud: false, brakeT: 0, scrape: 0, contact: new Set() };
  const pHigh = () => GFX_HIGH && dyn.detail > 0.7;

  // ---------- particles: soft puffs (smoke, dust, spray) and streaky sparks, each one instanced draw call ----------
  const PX = (() => {
    const N = GFX_HIGH ? 640 : 320;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const iP = new Float32Array(N * 4), iC = new Float32Array(N * 4), iR = new Float32Array(N);
    const aP = new THREE.InstancedBufferAttribute(iP, 4).setUsage(THREE.DynamicDrawUsage), aC = new THREE.InstancedBufferAttribute(iC, 4).setUsage(THREE.DynamicDrawUsage), aR = new THREE.InstancedBufferAttribute(iR, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iP', aP); g.setAttribute('iC', aC); g.setAttribute('iR', aR); g.instanceCount = 0;
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]); u.map = { value: smokeTex };
    const mat = new THREE.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 iP, iC; attribute float iR; varying vec2 vUv; varying vec4 vC;
      #include <fog_pars_vertex>
      void main(){ vUv = position.xy * 0.5 + 0.5; vC = iC; float c = cos(iR), s = sin(iR);
        vec4 mvPosition = modelViewMatrix * vec4(iP.xyz, 1.0); mvPosition.xy += mat2(c, s, -s, c) * position.xy * iP.w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC;
      #include <fog_pars_fragment>
      void main(){ float a = texture2D(map, vUv).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh); refl.hide.push(mesh);
    // per particle: position, velocity, age, life, size start/end, colour, alpha, spin, rise (+up, -falls), drag
    const D = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N),
      age: new Float32Array(N).fill(1e9), life: new Float32Array(N).fill(1), s0: new Float32Array(N), s1: new Float32Array(N), r: new Float32Array(N), gg: new Float32Array(N), b: new Float32Array(N),
      a: new Float32Array(N), rot: new Float32Array(N), spin: new Float32Array(N), rise: new Float32Array(N), drag: new Float32Array(N) };
    let idx = 0;
    function emit(x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, a, rise, drag){
      const i = idx++ % N; D.x[i] = x; D.y[i] = y; D.z[i] = z; D.vx[i] = vx; D.vy[i] = vy; D.vz[i] = vz; D.age[i] = 0; D.life[i] = life; D.s0[i] = s0; D.s1[i] = s1;
      D.r[i] = r; D.gg[i] = gg; D.b[i] = b; D.a[i] = a; D.rot[i] = Math.random() * 6.28; D.spin[i] = (Math.random() - 0.5) * 1.6; D.rise[i] = rise; D.drag[i] = drag;
    }
    function update(dt){
      let n = 0; const L = 1 - game.darkness * 0.72 + LT.flash * 0.8;
      for (let i = 0; i < N; i++){
        if (D.age[i] >= D.life[i]) continue;
        const age = D.age[i] += dt; if (age >= D.life[i]) continue;
        const k = age / D.life[i], dk = Math.exp(-D.drag[i] * dt);
        D.vx[i] *= dk; D.vz[i] *= dk; D.vy[i] = D.vy[i] * dk + D.rise[i] * dt;
        D.x[i] += D.vx[i] * dt; D.y[i] = Math.max(0.05, D.y[i] + D.vy[i] * dt); D.z[i] += D.vz[i] * dt; D.rot[i] += D.spin[i] * dt;
        const o = n * 4; iP[o] = D.x[i]; iP[o + 1] = D.y[i]; iP[o + 2] = D.z[i]; iP[o + 3] = D.s0[i] + (D.s1[i] - D.s0[i]) * Math.sqrt(k);
        iC[o] = D.r[i] * L; iC[o + 1] = D.gg[i] * L; iC[o + 2] = D.b[i] * L; iC[o + 3] = D.a[i] * Math.min(1, age * 12) * (1 - k) * (1 - k); iR[n] = D.rot[i]; n++;
      }
      g.instanceCount = n; mesh.visible = n > 0;
      if (n){ aP.needsUpdate = aC.needsUpdate = aR.needsUpdate = true; }
    }
    return { emit, update, mesh, N };
  })();
  const SPK = (() => {
    const N = GFX_HIGH ? 260 : 140;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const iP = new Float32Array(N * 4), iV = new Float32Array(N * 3), iC = new Float32Array(N * 4);
    const aP = new THREE.InstancedBufferAttribute(iP, 4).setUsage(THREE.DynamicDrawUsage), aV = new THREE.InstancedBufferAttribute(iV, 3).setUsage(THREE.DynamicDrawUsage), aC = new THREE.InstancedBufferAttribute(iC, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iP', aP); g.setAttribute('iV', aV); g.setAttribute('iC', aC); g.instanceCount = 0;
    const U = { uW: { value: 0.004 }, uAsp: { value: 1.6 } };
    // each spark is a short glowing streak along its own motion, a few pixels wide whatever the distance
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 iP, iC; attribute vec3 iV; uniform float uW, uAsp; varying vec4 vC; varying float vA;
      void main(){
        vec4 a = projectionMatrix * modelViewMatrix * vec4(iP.xyz, 1.0), b = projectionMatrix * modelViewMatrix * vec4(iP.xyz - iV * 0.045, 1.0);
        if (b.w < 0.1) b = a;
        vec2 d = a.xy / a.w - b.xy / b.w; d.x *= uAsp; float L = length(d); d = L > 1e-5 ? d / L : vec2(1.0, 0.0);
        vec2 nr = vec2(-d.y, d.x); nr.x /= uAsp;
        vec4 p = mix(b, a, position.x); p.xy += nr * position.y * uW * iP.w * p.w;
        gl_Position = p; vC = iC; vA = position.y;
      }`,
      fragmentShader: `varying vec4 vC; varying float vA; void main(){ gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - vA * vA)); }` });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh); refl.hide.push(mesh);
    const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N), age = new Float32Array(N).fill(9), life = new Float32Array(N).fill(1), pink = new Uint8Array(N);
    let idx = 0;
    function emit(px, py, pz, n, bvx, bvz, isPink){
      for (let k = 0; k < n; k++){ const i = idx++ % N; x[i] = px; y[i] = py; z[i] = pz; vx[i] = (bvx || 0) + (Math.random() - .5) * 12; vy[i] = 1.5 + Math.random() * 5; vz[i] = (bvz || 0) + (Math.random() - .5) * 12; age[i] = 0; life[i] = 0.3 + Math.random() * 0.45; pink[i] = isPink ? 1 : 0; }
    }
    function update(dt){
      let n = 0;
      for (let i = 0; i < N; i++){
        if (age[i] >= life[i]) continue;
        const a = age[i] += dt; if (a >= life[i]) continue;
        vy[i] -= 16 * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt; z[i] += vz[i] * dt;
        if (y[i] < 0.04){ y[i] = 0.04; vy[i] = Math.abs(vy[i]) * 0.35; vx[i] *= 0.7; vz[i] *= 0.7; }
        const k = a / life[i], o = n * 4, o3 = n * 3;
        iP[o] = x[i]; iP[o + 1] = y[i]; iP[o + 2] = z[i]; iP[o + 3] = 1.4 - k * 0.6; iV[o3] = vx[i]; iV[o3 + 1] = vy[i]; iV[o3 + 2] = vz[i];
        // white-hot, then orange, then a dull red as it cools (pink ones are for the golden blossoms)
        if (pink[i]){ iC[o] = 3; iC[o + 1] = 1.6; iC[o + 2] = 2.2; } else { iC[o] = 3.2; iC[o + 1] = 2.6 - k * 2.1; iC[o + 2] = 1.4 - k * 1.35; }
        iC[o + 3] = 1 - k * k; n++;
      }
      g.instanceCount = n; mesh.visible = n > 0;
      if (n){ aP.needsUpdate = aV.needsUpdate = aC.needsUpdate = true; U.uW.value = 2 * 1.5 / Math.max(300, innerHeight); U.uAsp.value = camera.aspect; }
    }
    return { emit, update };
  })();
  // the game's own spark / smoke calls now use these (cheaper and nicer); everything that calls them keeps working
  override('emitSparks', function(x, y, z, n){
    const near = game.player && !game.onFoot && Math.abs(x - game.player.x) < 5 && Math.abs(z - game.player.z) < 5;
    SPK.emit(x, y, z, Math.ceil(n * 1.3), near ? game.player.vx * 0.55 : 0, near ? game.player.vz * 0.55 : 0);
    if (near) PW.scrape = Math.min(1, PW.scrape + n * 0.12);
  });
  override('emitSparksAt', function(x, y, z){ SPK.emit(x, y, z, 18, 0, 0, true); });
  const wetAmt = () => Math.max(game.rainI, game.roadWet);
  const deck = () => { const c = LG.cockpits && LG.cockpits.liner; return c && c.visible ? c : null; };   // the airliner's cockpit, while you look out of it
  const pov3 = () => game.camMode === 3 && !game.onFoot && !game.inPlane && !game.inRocket;
  // what the tyres throw up depends on the ground: grey smoke on tarmac, spray on a wet road, dust on dirt and sand
  function tyrePuff(...a){ return api.tyrePuff.apply(this, a); }   // wrappable: wrap('tyrePuff', next => …)
  function tyrePuffBase(x, z, k, hard){
    const s = game.player.surf || SURF.road, gy = (game.player.gy || 0), vx = game.player.vx, vz = game.player.vz;
    const j = () => (Math.random() - 0.5);
    if (game.player.onWater || s === SURF.water || (s === SURF.road && wetAmt() > 0.3)){
      PX.emit(x, gy + 0.25, z, j() * 3 - vx * 0.12, 1 + Math.random() * 2, j() * 3 - vz * 0.12, 0.7, 0.3, 1.6, 0.86, 0.9, 0.95, 0.24 * k, -5, 1.5);
      if (!hard) return;
    }
    if (s === SURF.road){ const c = 0.62 + Math.random() * 0.1; PX.emit(x, gy + 0.4, z, j() * 1.6 - vx * 0.05, 0.4, j() * 1.6 - vz * 0.05, 1.7 + Math.random() * 0.5, 0.8, 5.5, c, c, c * 1.03, 0.6 * k, 1.2, 1); }
    else if (s === SURF.sand) PX.emit(x, gy + 0.3, z, j() * 2 - vx * 0.1, 0.8, j() * 2 - vz * 0.1, 1.8, 0.8, 6, 0.86, 0.74, 0.55, 0.55 * k, 0.5, 1.3);
    else if (s === SURF.dirt) PX.emit(x, gy + 0.3, z, j() * 2 - vx * 0.1, 0.8, j() * 2 - vz * 0.1, 1.9, 0.9, 6, 0.62, 0.5, 0.36, 0.7 * k, 0.5, 1.3);
    else if (s === SURF.grass) PX.emit(x, gy + 0.25, z, j() * 2 - vx * 0.1, 0.6, j() * 2 - vz * 0.1, 1.2, 0.6, 3.5, 0.55, 0.58, 0.4, 0.4 * k, 0.2, 1.5);
    else if (s === SURF.snow || s === SURF.ice) PX.emit(x, gy + 0.3, z, j() * 2.5 - vx * 0.1, 1.2, j() * 2.5 - vz * 0.1, 1.4, 0.6, 4.5, 0.96, 0.98, 1, 0.6 * k, -0.4, 1.4);
  }
  game.pSmokeAcc = 0; game.pSide = 1;
  override('emitSmoke', function(dt, rate){
    game.pSmokeAcc += dt * 34 * rate * (pHigh() ? 1 : 0.6);
    while (game.pSmokeAcc > 1){ game.pSmokeAcc--; game.pSide = -game.pSide; const [x, z] = rearWheel(game.pSide); tyrePuff(x, z, 1, true); }
  });
  override('emitSpray', function(n){
    game.pSmokeAcc += n * 1.6;
    while (game.pSmokeAcc > 1){ game.pSmokeAcc--; game.pSide = -game.pSide; const [x, z] = rearWheel(game.pSide); const j = () => Math.random() - 0.5;
      PX.emit(x, 0.15, z, j() * 4 - game.player.vx * 0.15, 1.5 + Math.random() * 2.5, j() * 4 - game.player.vz * 0.15, 0.9, 0.4, 2.2, 0.88, 0.94, 1, 0.5, -6, 1); }
  });

  // ---------- puddles: the same deep patches the road shader draws, so what you see is what you splash through ----------
  const PUD = (() => {
    const c = noiseTex.image, S = c.width, data = c.getContext('2d').getImageData(0, 0, S, S).data, G = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) G[i] = data[i * 4 + 1] / 255;
    const at = (x, y) => G[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
    // the texture is flipped when it goes to the GPU, so v = 1 is the top row of the canvas
    function g(wx, wz){ const u = wx * 0.011 + 0.3, v = wz * 0.011 + 0.3, px = (u - Math.floor(u)) * S - 0.5, py = (1 - (v - Math.floor(v))) * S - 0.5, x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
      return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy; }
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    return { deep: (x, z) => ss(0.64, 0.68, g(x, z)), g };
  })();
  // only city ground has the puddle shader; elsewhere there are no puddles
  const pudOK = (x, z) => x >= -497 && x <= 500 && z >= -497 && z <= 497 && (game.player ? (game.player.surf || SURF.road) === SURF.road : true) && !(game.player && (game.player.y || 0) > 0.6);
  override('puddleAt', function(x, z){ return pudOK(x, z) ? PUD.deep(x, z) : 0; });
  const PUD_U = { uPudW: { value: 0 }, uPudT: { value: 0 }, uPudR: { value: 0 }, uPudSky: { value: new THREE.Color() } };
  {
    const prev = groundMat.onBeforeCompile;
    groundMat.onBeforeCompile = sh => {
      prev(sh); Object.assign(sh.uniforms, PUD_U);
      sh.fragmentShader = sh.fragmentShader.replace('uniform float uWet, uReflOn;', `uniform float uWet, uReflOn, uPudW, uPudT, uPudR; uniform vec3 uPudSky;
      float pudRing(vec2 rp, float sd){ vec2 ci = floor(rp), cf = fract(rp) - 0.5; float h1 = fract(sin(dot(ci, vec2(127.1, 311.7)) + sd) * 43758.5453), h2 = fract(h1 * 17.31 + sd);
        float t = fract(uPudT * (0.9 + h2 * 0.5) + h1); vec2 dv = cf - (vec2(h1, h2) - 0.5) * 0.5; float dl = length(dv);
        return (1.0 - smoothstep(0.0, 0.05, abs(dl - t * 0.45))) * (1.0 - t); }`)
        .replace('outgoingLight = outgoingLight * (1.0 - ra * 0.5) + rc * ra * 0.9;', `$&
      // group P: deep puddles on the road are dark mirrors, and rain rings spread across them
      if (uPudW > 0.01){
        float lumP = dot(sampledDiffuseColor.rgb, vec3(0.3333)), satP = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b)) - min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));
        float deep = smoothstep(0.64, 0.68, texture2D(tNoise, vWXZ * 0.011 + 0.3).g) * uPudW * (1.0 - smoothstep(0.3, 0.4, lumP)) * (1.0 - smoothstep(0.06, 0.12, satP));
        if (deep > 0.002){
          float nearR = (1.0 - smoothstep(15.0, 60.0, length(vViewPosition))) * uPudR, ring = 0.0;
          if (nearR > 0.01) ring = (pudRing(vWXZ * 1.3, 0.0) + pudRing(vWXZ * 1.3 + 0.5, 3.1)) * nearR;
          vec3 rcp = mix(uPudSky, texture2D(tRefl, vReflUv.xy / vReflUv.w + vec2(ring * 0.012, ring * 0.008)).rgb, uReflOn);
          float fr2 = 0.3 + 0.7 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 4.0);
          outgoingLight = mix(outgoingLight, outgoingLight * 0.35 + rcp * fr2, deep * 0.85) + ring * deep * 0.05 * (uPudSky + 0.3);
        }
      }`);
    };
    groundMat.needsUpdate = true;
  }

  // ---------- audio: a grinding scrape and puddle splashes ----------
  let pScrapeSnd = null;
  function pScrapeAudio(dt){
    PW.scrape = Math.max(0, PW.scrape - dt * 5);
    if (!game.actx) return;
    if (!pScrapeSnd){ const src = game.actx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true; const bp = game.actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.2; const g = game.actx.createGain(); g.gain.value = 0; src.connect(bp); bp.connect(g); toBus(g, 0.1); src.start(); pScrapeSnd = { g, bp }; }
    const v = game.muted || game.state !== 'play' ? 0 : PW.scrape * 0.16;
    pScrapeSnd.g.gain.setTargetAtTime(v, game.actx.currentTime, 0.04); pScrapeSnd.bp.frequency.setTargetAtTime(1800 + PW.speed * 30 + Math.random() * 600, game.actx.currentTime, 0.05);
  }
  function pSplashSnd(k){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime, src = game.actx.createBufferSource(); src.buffer = noiseBuffer(); const lp = game.actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.5);
    const g = game.actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * k, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    src.connect(lp); lp.connect(g); toBus(g, 0.15); src.start(t, Math.random()); src.stop(t + 0.6);
  }

  // ---------- lightning: a thick glowing bolt (the old one was a 1-pixel line) ----------
  const BOLT = (() => {
    const M = 60, pos = new Float32Array(M * 4 * 3), side = new Float32Array(M * 4), idx = [];
    for (let i = 0; i < M; i++){ const o = i * 4; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); side.set([-1, 1, -1, 1], o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute float side; varying float vS; void main(){ vS = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uK; varying float vS; void main(){ float c = exp(-vS * vS * 9.0), core = 1.0 - smoothstep(0.08, 0.25, abs(vS)); gl_FragColor = vec4(vec3(0.75, 0.72, 1.0) * c * 1.6 + vec3(2.4) * core, (c * 0.7 + core) * uK); }' });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); refl.hide.push(mesh);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), tc = new THREE.Vector3(), n = new THREE.Vector3();
    function build(){
      const cnt = Math.min(M, (lightGeo.drawRange.count || 0) / 2 | 0);
      for (let i = 0; i < cnt; i++){
        a.fromArray(lightPos, i * 6); b.fromArray(lightPos, i * 6 + 3); d.subVectors(b, a); tc.subVectors(camera.position, a);
        n.crossVectors(d, tc).normalize(); const w = (2 + a.distanceTo(camera.position) * 0.006) * (i < 30 ? 1 : 0.6);
        n.multiplyScalar(w); const o = i * 12;
        pos[o] = a.x - n.x; pos[o + 1] = a.y - n.y; pos[o + 2] = a.z - n.z; pos[o + 3] = a.x + n.x; pos[o + 4] = a.y + n.y; pos[o + 5] = a.z + n.z;
        pos[o + 6] = b.x - n.x; pos[o + 7] = b.y - n.y; pos[o + 8] = b.z - n.z; pos[o + 9] = b.x + n.x; pos[o + 10] = b.y + n.y; pos[o + 11] = b.z + n.z;
      }
      g.setDrawRange(0, cnt * 6); g.attributes.position.needsUpdate = true;
    }
    return { mesh, mat, build };
  })();
  {
    wrap('strike', _strike => function(){ _strike(); BOLT.build(); });
  }

  // ---------- admin console: storm and fog ----------
  {
    wrap('runAdmin', _ra => function(line){
      const [cmd, a0] = line.trim().split(/\s+/), c = (cmd || '').toLowerCase(), arg = (a0 || '').toLowerCase();
      if (game.adminOk && (c === 'storm' || c === 'fog')){
        adminLog('› ' + line, 'dim');
        if (c === 'storm'){
          if (arg === 'on'){ PW.stormForce = 1; game.WX.storm = 1; game.WX.manual = true; game.rainTarget = 1; game.rainI = Math.max(game.rainI, 0.6); game.weatherT = 600; LT.next = 0.5; adminLog('Thunderstorm on', 'ok'); }
          else if (arg === 'off'){ PW.stormForce = null; game.WX.storm = 0; adminLog('Thunderstorm off', 'ok'); }
          else adminLog('Type storm on or storm off', 'bad');
        } else {
          if (arg === 'on'){ PW.fogForce = 1; adminLog('Fog on', 'ok'); } else if (arg === 'off'){ PW.fogForce = 0; adminLog('Fog off', 'ok'); } else if (arg === 'auto'){ PW.fogForce = null; adminLog('Fog comes on some mornings', 'ok'); }
          else adminLog('Type fog on, fog off or fog auto', 'bad');
        }
        return;
      }
      _ra(line);
      if (game.adminOk && c === 'help') adminLog('storm on/off · fog on/off/auto', 'dim');
    });
  }
  wrap('wxDesc', _wx => function(){ return PW.fogK > 0.45 && game.rainI < 0.2 ? 'Fog' : _wx(); });

  // ---------- every frame: weather ----------
  const _fogC = new THREE.Color(), _pC = new THREE.Color();
  onHook('frame', (realDt, dt) => {
    // the game sky changes on its own too: rain comes in different strengths and some of it brings thunder
    if (game.rainTarget > 0 && PW.lastRainT <= 0){
      if (!game.WX.live && !game.WX.manual) game.rainTarget = 0.35 + Math.random() * 0.65;
      if (!game.WX.live) game.WX.storm = game.rainTarget > 0.6 && Math.random() < 0.55 ? 1 : 0;
    } else if (game.rainTarget <= 0 && PW.lastRainT > 0 && !game.WX.live) game.WX.storm = 0;
    PW.lastRainT = game.rainTarget;
    if (PW.stormForce != null) game.WX.storm = PW.stormForce;
    // morning fog: some days (more in the cool months) a thick mist sits over the city until the sun burns it off
    if (game.dayT < PW.lastDayT - 0.5) PW.gameDay++; PW.lastDayT = game.dayT;
    let fogT = 0;
    if (PW.fogForce != null) fogT = PW.fogForce;
    else {
      const t = IST(), day = game.WX.live && game.WX.clock ? t.mo * 31 + t.d + t.y * 400 : PW.gameDay * 7 + 3, mo = game.WX.live && game.WX.clock ? t.mo : PW.gameDay % 12;
      const chance = [0.55, 0.45, 0.3, 0.12, 0.08, 0.08, 0.1, 0.1, 0.12, 0.2, 0.4, 0.55][mo];
      const morning = clamp((game.dayT - 0.19) / 0.04, 0, 1) * (1 - clamp((game.dayT - 0.31) / 0.07, 0, 1));
      fogT = (hash3(day, 41, 7) < chance ? morning : 0) * (1 - clamp(game.rainI * 2, 0, 1));
      if (game.WX.live && game.WX.haze > 0.8) fogT = Math.max(fogT, 0.6);
    }
    PW.fogK += clamp(fogT - PW.fogK, -dt * 0.04, dt * 0.04) + (PW.fogForce != null ? (fogT - PW.fogK) * Math.min(1, realDt * 0.6) : 0);
    const fk = PW.fogK * (game.inSpace ? 0 : 1) * (1 - clamp((camera.position.y - 60) / 200, 0, 1));
    if (fk > 0.003){
      _fogC.copy(env.fog).lerp(_pC.setRGB(0.84, 0.86, 0.88), 0.75).multiplyScalar(1 - game.darkness * 0.75);
      fog.near = lerp(fog.near, 1, fk); fog.far = lerp(fog.far, 95, fk); fog.color.lerp(_fogC, fk);
      skyU.uTop.value.copy(env.top).lerp(_fogC, fk * 0.7); skyU.uMid.value.copy(env.mid).lerp(_fogC, fk * 0.9); skyU.uBot.value.copy(env.bot).lerp(_fogC, fk);
      sunSprite.material.opacity *= 1 - fk * 0.8; cloudU.uOp.value *= 1 - fk * 0.7; skyU.uSunCol.value.multiplyScalar(1 - fk * 0.6);
    }
    // lightning bolt glow follows the flicker of the old line
    BOLT.mesh.visible = lightning.visible; if (BOLT.mesh.visible) BOLT.mat.uniforms.uK.value = Math.random() < 0.8 ? 1 : 0.3;
    // wet ground: puddles fill when it rains and dry up slowly
    const wa = wetAmt();
    PUD_U.uPudW.value = clamp(wa * 1.4 - 0.1, 0, 1); PUD_U.uPudR.value = pHigh() ? clamp(game.rainI * 1.5, 0, 1) : 0; PUD_U.uPudT.value = game.time % 1000; PUD_U.uPudSky.value.copy(env.mid).lerp(env.fog, 0.4);
    PX.update(dt); SPK.update(dt); pScrapeAudio(realDt);
    // screen raindrops: build up in the rain, dry off slowly after
    const pov = game.camMode === 3 && !game.onFoot && !game.inPlane && !game.inRocket;
    const lensT = game.inSpace || game.inSurface ? 0 : game.rainI * (pov ? 1 : game.inPlane ? 0.8 : 0.6);
    PW.lens += (lensT - PW.lens) * Math.min(1, realDt * (lensT > PW.lens ? 0.6 : 0.08));
    PW.wipeOn = (deck() || pov && !(game.player && LG.carType(game.player.spec) === 'bike')) && (game.rainI > 0.1 || PW.lens > 0.15) ? 1 : 0;
    if (PW.wipeOn || PW.wipeP > 0){ PW.wipeP += realDt / (game.rainI > 0.6 ? 1.1 : 1.7); if (PW.wipeP >= 1) PW.wipeP = PW.wipeOn ? PW.wipeP - 1 : 0; }
  });

  // ---------- while driving: smoke, dust, spray, puddles, scrapes, bumpy ground ----------
  onHook('play', (dt, speed) => {
    PW.speed = speed;
    if (!game.player || game.onFoot || game.inPlane || game.inRocket || game.inSpace || game.inSurface || game.loopRun) { PW.inPud = false; return; }
    const air = game.player.y - (game.player.gy || 0) > 0.05, s = game.player.surf || SURF.road, q = pHigh() ? 1 : 0.55, fwd = game.player.vx * Math.sin(game.player.h) + game.player.vz * Math.cos(game.player.h);
    // dust trail on dirt, sand and snow; spray rooster-tails on a wet road
    if (!air && speed > 8){
      const dusty = s === SURF.sand || s === SURF.dirt || s === SURF.snow || (s === SURF.grass && speed > 16);
      const wet = s === SURF.road && wetAmt() > 0.3 && !game.player.onWater;
      if (dusty || wet){ PW.trail = (PW.trail || 0) + dt * Math.min(24, speed * (dusty ? 0.5 : 0.4 * wetAmt())) * q;
        while (PW.trail > 1){ PW.trail--; game.pSide = -game.pSide; const [x, z] = rearWheel(game.pSide); tyrePuff(x, z, dusty ? 0.9 : 0.8, false); } }
    }
    // hard braking at speed locks the wheels for a moment: smoke and dark marks
    if (keys.brake && !keys.gas && fwd > 16 && !air){ PW.brakeT += dt; if (PW.brakeT < 0.9){ emitSmoke(dt, 0.45); placeSkid(dt); } } else PW.brakeT = 0;
    // puddles: a big splash, spray off every wheel, and the water drags the car back a little
    const pd = !air && wetAmt() > 0.15 ? puddleAt(game.player.x, game.player.z) * clamp(wetAmt() * 1.4 - 0.1, 0, 1) : 0;
    if (pd > 0.25 && speed > 5){
      const k = Math.min(1, speed / 30), sh = Math.sin(game.player.h), ch = Math.cos(game.player.h), hw = game.player.spec.size[0] / 2, hl = game.player.spec.size[2] / 2 - 0.7;
      if (!PW.inPud){ pSplashSnd(0.4 + k * 0.6); if (!pov3()) PW.lens = Math.min(1, PW.lens + 0.35 * k); }
      PW.pudAcc = (PW.pudAcc || 0) + 4 * 30 * dt * pd * (0.3 + k) * q;
      while (PW.pudAcc > 1){ PW.pudAcc--; const w = Math.random() * 4 | 0, sx = w & 1 ? 1 : -1, sz = w & 2 ? 1 : -1, x = game.player.x + sh * hl * sz + ch * sx * hw, z = game.player.z + ch * hl * sz - sh * sx * hw, out = 2 + Math.random() * 6 * k;
        PX.emit(x, (game.player.gy || 0) + 0.15, z, ch * sx * out + game.player.vx * 0.25 + (Math.random() - .5) * 2, 2.5 + Math.random() * 4 * k, -sh * sx * out + game.player.vz * 0.25 + (Math.random() - .5) * 2, 0.75, 0.3, 1.1 + k * 0.9, 0.85, 0.9, 0.96, 0.48, -11, 0.6); }
      const dk = Math.exp(-dt * 0.3 * pd); game.player.vx *= dk; game.player.vz *= dk;
      PW.inPud = true;
    } else PW.inPud = false;
    // other cars throw spray on a wet road too (only the ones near you)
    if (wetAmt() > 0.35 && q > 0.9){ let c = 0;
      for (const t of game.traffic){ if (c > 6) break; const dx = t.x - camera.position.x, dz = t.z - camera.position.z; if (dx * dx + dz * dz > 3600) continue; const v = Math.hypot(t.vx || 0, t.vz || 0); if (v < 8 || Math.random() > dt * v * 0.5) continue; c++;
        PX.emit(t.x - (t.vx / v) * 2 + (Math.random() - .5), 0.3, t.z - (t.vz / v) * 2 + (Math.random() - .5), -t.vx * 0.1, 1, -t.vz * 0.1, 0.7, 0.4, 2.2, 0.85, 0.9, 0.95, 0.3, -4, 1.4); } }
    // scraping along another car: a shower of sparks for as long as you touch, and a bang when you first hit
    if (speed > 5){
      const chk = (o, i) => { const dx = o.x - game.player.x, dz = o.z - game.player.z; if (Math.abs(dx) > 4.2 || Math.abs(dz) > 4.2 || Math.abs((o.y || 0) - game.player.y) > 1.5) { PW.contact.delete(o); return; }
        const d = Math.hypot(dx, dz); if (d > 3.95){ PW.contact.delete(o); return; }
        const nx = dx / (d || 1), nz = dz / (d || 1), rvx = game.player.vx - (o.vx || 0), rvz = game.player.vz - (o.vz || 0), tang = Math.abs(rvx * -nz + rvz * nx), cx = game.player.x + nx * 1.6, cz = game.player.z + nz * 1.6;
        if (!PW.contact.has(o)){ PW.contact.add(o); if (Math.hypot(rvx, rvz) > 6) emitSparks(cx, 0.7, cz, 8); }
        else if (tang > 4 && Math.random() < dt * 30) emitSparks(cx, 0.55, cz, 2); };
      for (const t of game.traffic) chk(t); for (const p of game.police) chk(p); for (const r of game.rivals) chk(r);
    } else PW.contact.clear();
    if (PW.contact.size > 40) PW.contact.clear();
    // bumpy ride off the tarmac
    if (FXS.shake && !air && s !== SURF.road && s !== SURF.ice && speed > 4) game.shake = Math.max(game.shake, Math.min(0.08, (s === SURF.dirt ? 0.0025 : 0.0018) * speed));
  });

  // ---------- the picture: raindrops, wipers, speed lines (hidden in photo mode and menus) ----------
  {
    const _render = post.render, _gm = new THREE.Matrix4();
    post.render = function(sc, cam, thr){
      const U = post.u, live = sc === scene && game.state === 'play' && !PHO.on;
      U.uDropT.value = game.time % 1000;
      U.uDrop.value = live ? clamp(PW.lens * 1.25, 0, 1) : 0;
      U.uDropV.value = clamp(PW.speed / 45, 0, 1) * (game.onFoot ? 0 : 1);
      U.uWipe.value = live && PW.wipeOn && (game.povOn || deck()) ? (game.rainI > 0.6 ? 1.1 : 1.7) : 0; U.uWipeP.value = PW.wipeP;
      // sitting inside something? then drops and speed lines stay out of the cabin, and in a car or an airliner they sit on the windscreen
      const cab = live && game.povRigOn && game.povRigOn.visible && game.povOn ? game.povRigOn : live ? deck() : null, ck = LG.cockpits; U.uCabin.value = cab ? 2 : ck && (ck.jet && ck.jet.visible || ck.capsule && ck.capsule.visible) ? 1 : 0;
      if (cab){ const D = cab.userData; cam.updateMatrixWorld(); _gm.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix).multiply(cab.matrixWorld).multiply(D.GM); const e = _gm.elements; U.uGlass.value.set(e[0], e[4], e[12], e[1], e[5], e[13], e[3], e[7], e[15]).invert(); U.uGlassB.value.set(D.hw, D.GH, D.px[0], D.px[1]); }
      const vehicle = !game.onFoot && !game.inSpace, base = game.inPlane ? clamp((PW.speed - 70) / 90, 0, 1) : clamp((PW.speed - 30) / 35, 0, 1);
      U.uLines.value = live && vehicle && FXS.speed ? Math.min(1, base * 0.7 + (game.nosOn ? 0.55 : 0)) * (game.povOn ? 0.5 : 1) * (pHigh() ? 1 : 0.7) : 0;
      if (!FXS.speed && sc === scene) U.uSpeed.value = 0;
      return _render.call(this, sc, cam, thr);
    };
  }
}
