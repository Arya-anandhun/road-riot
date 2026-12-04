// @ts-nocheck — converted from src/legacy/400-O-shiny-cars-glowing-city.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, AREAS, COLLIDE_FNS, clamp, game, keys, lerp, onHook } from '@core';

/** boots exactly where src/legacy/400-O-shiny-cars-glowing-city.js used to run (src/modules/index.ts) */
export const slot = '400-O-shiny-cars-glowing-city';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly OVIS: any;
  }
}

export function init(): void {
  const { GFX_HIGH, renderer, HDR, scene, camera, sun, sunDir, ROADS, buildings, refl, beachDistrict, shopSigns,
    addSway, lampHeadMat, pmrem, envNight, envDay, matCache, glassMat, weld, zbPlan, TRAFFIC_SPECS, paintGeo,
    mergeColored, wallBounce, focus, GIVERS, garageSpot, hash3, env, LT, isTouch, inBuilding, PAINT_SHOPS,
    HIDE_SPOTS, LEADS, PROPS, CROWD, MFX, SIG } = LG;
  provide({ get OVIS(){ return OVIS; } });
  // ---
  /*@@JS_O@@*/
  /* ================= group O: shinier cars and a busier, glowing city =================
     Cars: the paint, glass and chrome reflect a live picture of the sky and the city around them (sky colours, sun, clouds,
     a ring of buildings whose windows light up at night). It is rebuilt only when the sky has changed enough, and copied
     into the two reflection maps every car material already uses, so nothing has to be swapped or recompiled.
     Lamps: soft glows on every car's head and tail lights (one draw call for all of them), brake lights that flare when a car
     slows or waits at a light, a pool of light on the road in front of your headlights, and halos on the street lights.
     City: pavement trees, scooters parked outside the shops, rooftop hoardings with made-up ads, shop windows and signboards
     that light up after dark, and strings of festival lights across some streets. */
  const OVIS = (() => {
    const LOWQ = !GFX_HIGH || isTouch, nightK = () => clamp(game.darkness * 1.3, 0, 1);
    const noRay = o => { o.raycast = () => {}; return o; };

    /* ---------- 1. a live reflection map ---------- */
    // (everything here is opaque: the reflection map is stored in a packed format that blending would scramble)
    const EScn = new THREE.Scene(), ER = 50;
    const skyGeo = new THREE.SphereGeometry(ER, 64, 32), skyCol = new Float32Array(skyGeo.attributes.position.count * 3);
    skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCol, 3));
    EScn.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    // fluffy cloud cover painted into the sky colours (it gives the paint long soft streaks by day)
    const cloudAt = new Float32Array(skyGeo.attributes.position.count);
    { const p = skyGeo.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i) / ER, y = p.getY(i) / ER, z = p.getZ(i) / ER;
      const n = Math.sin(x * 7.1 + z * 2.3) * Math.cos(z * 6.3 - y * 3.1) + 0.6 * Math.sin(x * 13.7 - z * 11.9 + y * 5) + 0.35 * Math.cos(x * 23 + z * 19);
      cloudAt[i] = y > 0.05 ? clamp((n + 0.05) * 1.1, 0, 1) * Math.min(1, (y - 0.05) * 4) * (1 - y * 0.5) : 0; } }
    const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 24), discMat); EScn.add(disc);
    // a soft glow around the sun (a disc whose colour fades from bright in the middle to the sky at its edge)
    const haloGeo = new THREE.CircleGeometry(1, 32), haloCol = new Float32Array(haloGeo.attributes.position.count * 3); haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
    const sunHalo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); EScn.add(sunHalo);
    const place = (geo, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.lookAt(0, 0, 0); o.updateMatrix(); return geo.applyMatrix4(o.matrix); };
    // neon signs near the horizon (pink, cyan, gold) that show up in the paint at night
    const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    { const ne = [], NC = [0xff4fa3, 0x5ef2ff, 0xffd166, 0xff7ad8, 0x9dff6a, 0x7ff0ff];
      for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2 + 0.2; ne.push(paintGeo(place(new THREE.PlaneGeometry(4.5, 1.1), Math.cos(a) * 29, 3 + (i % 3) * 2.5, Math.sin(a) * 29), NC[i % NC.length])); }
      EScn.add(new THREE.Mesh(mergeColored(ne), neonMat)); }
    // a ring of buildings around the horizon: painted walls by day, rows of windows (some lit) at night
    const wallMat = new THREE.MeshBasicMaterial({ vertexColors: true }), litMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), darkMat = new THREE.MeshBasicMaterial({ color: 0x0c0e14 });
    const skyline = new THREE.Group(); EScn.add(skyline);
    {
      const walls = [], lit = [], dark = [], WC = [0xf2d16b, 0x9ad6b8, 0xf4a6a0, 0x8fc4e8, 0xf3ead8, 0xe08a5a, 0xc8a6e0, 0xb8b8b8, 0x9aa6b0];
      for (let i = 0; i < 46; i++){
        const a = i / 46 * Math.PI * 2 + hash3(i, 1, 7) * 0.08, r = 31 + hash3(i, 2, 7) * 7, w = 5 + hash3(i, 3, 7) * 6, h = 2 + Math.pow(hash3(i, 4, 7), 1.6) * 13;
        const o = new THREE.Object3D(); o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.lookAt(0, 0, 0); o.updateMatrix();
        walls.push(paintGeo(new THREE.BoxGeometry(w, h + 8, 3).translate(0, (h - 8) / 2, 0).applyMatrix4(o.matrix), WC[i % WC.length]));
        for (let y = -6.5; y < h - 0.6; y += 1.25) for (let x = -w / 2 + 0.6; x < w / 2 - 0.6; x += 1.05){
          const q = new THREE.PlaneGeometry(0.62, 0.62).rotateY(Math.PI).translate(x + 0.3, y + 0.3, 1.52).applyMatrix4(o.matrix).toNonIndexed(); (hash3(i, Math.round(x * 10), Math.round(y * 10)) < 0.45 ? lit : dark).push(q); }
      }
      skyline.add(new THREE.Mesh(mergeColored(walls), wallMat), new THREE.Mesh(weld(lit), litMat), new THREE.Mesh(weld(dark), darkMat));
    }
    const cloudC = new THREE.Color(), top = new THREE.Color(), mid = new THREE.Color(), bot = new THREE.Color(), grd = new THREE.Color(), tmp = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
    const towns = () => { const f = focus(); if (!f) return 1; if (Math.abs(f.x) < 560 && Math.abs(f.z) < 560) return 1;
      for (const A of AREAS) if ((A.x - f.x) ** 2 + (A.z - f.z) ** 2 < (A.r + 80) ** 2) return 0.7; return 0.2; };
    function paintEnv(){
      const n = nightK(), day = lerp(1, 0.07, game.darkness) * (1 - game.rainI * 0.35), wet = Math.max(game.rainI, game.roadWet || 0);
      // a touch brighter than the real sky, so the paint and glass pick it up by day
      top.copy(env.top).lerp(WHITE, 0.22 * (1 - game.darkness)); mid.copy(env.mid).lerp(WHITE, 0.15 * (1 - game.darkness)); bot.copy(env.bot);
      grd.setRGB(0.2, 0.2, 0.21).multiplyScalar(day).lerp(tmp.copy(bot).multiplyScalar(0.55), wet * 0.6);
      const cloudK = clamp((game.WX.live ? game.WX.cloud : 0.3) * 0.7 + 0.45 + game.rainI * 0.4, 0, 1);
      cloudC.copy(sun.color).lerp(WHITE, 0.55).multiplyScalar(lerp(1.6, 0.14, game.darkness) * (1 - game.rainI * 0.45)).lerp(mid, 0.12);
      const p = skyGeo.attributes.position;
      for (let i = 0; i < p.count; i++){ const y = p.getY(i) / ER;
        if (y > 0.02){ const t = Math.pow(y, 0.6); tmp.copy(bot).lerp(mid, Math.min(1, t * 1.6)); if (t > 0.6) tmp.lerp(top, (t - 0.6) / 0.4); }
        else tmp.copy(bot).lerp(grd, Math.min(1, -y * 5 + 0.1));
        if (cloudAt[i] > 0) tmp.lerp(cloudC, cloudAt[i] * cloudK);
        skyCol[i * 3] = tmp.r; skyCol[i * 3 + 1] = tmp.g; skyCol[i * 3 + 2] = tmp.b; }
      skyGeo.attributes.color.needsUpdate = true;
      // the sun by day, a pale moon at night (as bright as the light it gives, so noon paint gets a hot white highlight)
      const sk = Math.max(sun.intensity * 3.2, n * 0.5); discMat.color.copy(sun.color).lerp(WHITE, 0.35).multiplyScalar(sk);
      disc.position.copy(sunDir).multiplyScalar(44); disc.lookAt(0, 0, 0); disc.scale.setScalar(game.darkness > 0.6 ? 1.6 : 3.2); disc.visible = game.rainI < 0.6;
      sunHalo.position.copy(sunDir).multiplyScalar(45.5); sunHalo.lookAt(0, 0, 0); sunHalo.scale.setScalar(game.darkness > 0.6 ? 5 : 13); sunHalo.visible = disc.visible;
      { const e = tmp.copy(bot).lerp(mid, 0.5), cR = discMat.color.r * 0.3 + e.r, cG = discMat.color.g * 0.3 + e.g, cB = discMat.color.b * 0.3 + e.b;
        for (let i = 0; i < haloCol.length / 3; i++){ const c = i === 0; haloCol[i * 3] = c ? cR : e.r; haloCol[i * 3 + 1] = c ? cG : e.g; haloCol[i * 3 + 2] = c ? cB : e.b; } haloGeo.attributes.color.needsUpdate = true; }
      neonMat.color.setScalar(n * 3); neonMat.visible = n > 0.05;
      wallMat.color.copy(WHITE).lerp(env.fog, 0.4).multiplyScalar(lerp(0.85, 0.06, game.darkness) * (1 - game.rainI * 0.3));
      litMat.color.setRGB(1, 0.85, 0.6).multiplyScalar(n * 2.2).lerp(tmp.copy(mid).multiplyScalar(0.5), 1 - n);   // by day the glass just shows the sky
      darkMat.color.copy(mid).multiplyScalar(0.35 * day + 0.02);
      skyline.scale.set(1, oEnvTown, 1);
    }
    // the old studio maps, rebuilt on demand for the garage (cars look best there under the neon panels)
    const studio = {};
    function studioRT(night){
      if (studio[night]) return studio[night];
      const s = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 32, 16), cols = [], c = new THREE.Color();
      const [tc, hc, bc, panels] = night ? ['#3a2a70', '#ffb08a', '#1a1222', [[40, 8, 0, 30, 0, 0xffffff], [24, 5, 35, 10, 12, 0xffe0f0], [24, 5, -35, 10, -12, 0xc0f0ff], [30, 3, 0, 6, 40, 0xffffff]]]
        : ['#2f6cd0', '#e6eef4', '#55574f', [[7, 7, -30, 28, 12, 0xfff4e0, 6], [26, 5, 32, 9, 20, 0xffffff, 1.1], [18, 4, -20, 7, -38, 0xffffff, 1.05], [30, 6, 10, 12, -40, 0xf4f8ff, 1.1], [40, 2, 0, 1.5, 48, 0xd8e4ee, 1]]];
      const T = new THREE.Color(tc), Hh = new THREE.Color(hc), B = new THREE.Color(bc), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++){ const y = pos.getY(i) / 50; if (y > 0) c.copy(Hh).lerp(T, Math.pow(y, 0.6)); else c.copy(Hh).lerp(B, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      for (const [w, h, x, y, z, col, k] of panels){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k || 1), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
      return (studio[night] = pmrem.fromScene(s, 0.03));
    }
    /* the reflection maps keep their texture objects (hundreds of materials point at envDay / envNight); a new map is copied
       into them. Since r18x a PMREM is a cube render target with one mip level per roughness step, so the copy goes face
       by face and level by level (three's copy helpers only do 2D textures). */
    let copyFB = null;
    function copyCube(src, dst){
      const gl = renderer.getContext(), P = renderer.properties, st = P.get(src).__webglTexture, dt = P.get(dst).__webglTexture;
      if (!st || !dt || src === dst) return;
      copyFB = copyFB || gl.createFramebuffer();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, copyFB); gl.bindTexture(gl.TEXTURE_CUBE_MAP, dt);
      const levels = src.mipmaps && src.mipmaps.length ? src.mipmaps : [src.image[0]];
      for (let lod = 0; lod < levels.length; lod++) for (let f = 0; f < 6; f++){
        gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, st, lod);
        gl.copyTexSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, lod, 0, 0, 0, 0, levels[lod].width, levels[lod].height);
      }
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
      renderer.resetState();   // three caches GL bindings: tell it they changed
    }
    function blit(rt){ const prev = renderer.getRenderTarget(); copyCube(rt.texture, envDay); copyCube(rt.texture, envNight); renderer.setRenderTarget(prev); }
    let oEnvTown = 1, lastRef = -99, envMode = '', refreshes = 0, refMs = 0;
    const sig = new Float32Array(15), sig2 = new Float32Array(15);
    function readSig(o){ o[0] = env.top.r; o[1] = env.top.g; o[2] = env.top.b; o[3] = env.mid.r; o[4] = env.mid.g; o[5] = env.mid.b; o[6] = env.bot.r; o[7] = env.bot.g; o[8] = env.bot.b;
      o[9] = game.darkness; o[10] = game.rainI; o[11] = sunDir.x * 0.5; o[12] = sunDir.y * 0.5; o[13] = oEnvTown; o[14] = Math.min(2, sun.intensity) * 0.3; }
    function refreshEnv(force){
      const now = performance.now() / 1000;
      if (!force && now - lastRef < (LOWQ ? 5 : 1.2)) return;
      oEnvTown = towns(); readSig(sig2);
      let d = 0; for (let i = 0; i < 15; i++) d = Math.max(d, Math.abs(sig2[i] - sig[i]));
      if (!force && d < 0.025 && !(d > 0.006 && now - lastRef > 20)) return;
      const t0 = performance.now();
      sig.set(sig2); lastRef = now; paintEnv();
      const rt = pmrem.fromScene(EScn, 0.02); blit(rt); rt.dispose(); refreshes++; refMs = performance.now() - t0;
    }
    onHook('frame', () => {
      if (game.state === 'garage' || game.state === 'character'){ const want = game.darkness > 0.5 ? 'sN' : 'sD'; if (envMode !== want){ envMode = want; blit(studioRT(want === 'sN')); } return; }
      if (envMode){ envMode = ''; refreshEnv(true); return; }
      if (game.inSpace || LT.flash > 0) return;
      refreshEnv(false);
    });

    /* ---------- 2. glossier paint on traffic and police (the player's paint already has a clear coat) ---------- */
    // windows: less like black metal, more like real glass (dark inside, mirror-bright at shallow angles)
    glassMat.metalness = 0.35; glassMat.roughness = 0.04; glassMat.envMapIntensity = 2.1;
    const tunePaint = () => { for (const k in matCache){ if (k[0] !== 'p') continue; const m = matCache[k]; if (m.userData.oGloss) continue; m.userData.oGloss = 1; m.roughness = 0.24; m.metalness = 0.42; m.envMapIntensity = 1.3; } };

    /* ---------- 3. glows: one shader for every lamp glow (camera-facing, soft, brighter when the lamp faces you) ---------- */
    const glowVS = `attribute vec3 iPos; attribute vec3 iCol; attribute vec4 iDir; uniform float uFar, uK; varying vec3 vCol; varying vec2 vUv;
    void main(){
      vec4 mv = viewMatrix * vec4(iPos, 1.0); float dist = -mv.z;
      vec3 toCam = normalize(cameraPosition - iPos);
      float face = dot(iDir.xyz, iDir.xyz) > 0.5 ? 0.12 + 0.88 * smoothstep(-0.25, 0.75, dot(iDir.xyz, toCam)) : 1.0;
      float near = smoothstep(2.0, 22.0, dist);   // close up a lamp is a lamp, not a sun: smaller and dimmer
      float size = max(iDir.w * (0.55 + 0.45 * near), dist * 0.006) * (0.55 + 0.45 * face);
      mv.xyz += normalize(-mv.xyz) * min(0.9, dist * 0.3);
      mv.xy += position.xy * size;
      vCol = iCol * uK * face * (0.45 + 0.55 * near) * (1.0 - smoothstep(uFar * 0.55, uFar, dist)); vUv = position.xy;
      gl_Position = projectionMatrix * mv;
      if (dist < 0.3 || dot(vCol, vCol) < 1e-7) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
    const glowFS = `varying vec3 vCol; varying vec2 vUv;
    void main(){ float d = dot(vUv, vUv); if (d > 1.0) discard; float a = exp(-d * 4.5) - 0.011 + smoothstep(0.07, 0.0, d) * 1.1; gl_FragColor = vec4(vCol * a, 1.0); }`;
    function glowMesh(cap, far){
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const P = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), D = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      for (const a of [P, C, D]) a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iPos', P); g.setAttribute('iCol', C); g.setAttribute('iDir', D); g.instanceCount = 0;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uFar: { value: far }, uK: { value: 1 } }, vertexShader: glowVS, fragmentShader: glowFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.frustumCulled = false; m.renderOrder = 6; m.visible = false; noRay(m); scene.add(m);
      return { m, g, P: P.array, C: C.array, D: D.array, aP: P, aC: C, aD: D, n: 0, cap };
    }
    const G = glowMesh(1800, 340);
    function gPut(x, y, z, dx, dz, r, g, b, size){
      if (G.n >= G.cap) return; const i = G.n++;
      G.P[i * 3] = x; G.P[i * 3 + 1] = y; G.P[i * 3 + 2] = z; G.C[i * 3] = r; G.C[i * 3 + 1] = g; G.C[i * 3 + 2] = b;
      G.D[i * 4] = dx; G.D[i * 4 + 1] = 0; G.D[i * 4 + 2] = dz; G.D[i * 4 + 3] = size;
    }
    // where each kind of car has its lamps (car space: +z forward)
    const lampOf = new Map();
    function lamps(spec){
      let L = lampOf.get(spec); if (L) return L;
      if (spec.auto) L = { hx: 0, hy: 1.25, hz: 1.12, tx: 0.55, ty: 0.75, tz: -1.34, one: 1 };
      else if (spec.bike) L = { hx: 0, hy: 1.05, hz: 0.95, tx: 0, ty: 0.92, tz: -1.0, one: 1, tone: 1 };
      else if (spec.size && spec.cabin && !spec.tank){ const Z = zbPlan(spec, false, 'l').lamps; L = { hx: Z.hx, hy: Z.hy, hz: Z.hz, tx: Z.tx, ty: Z.ty, tz: Z.tz }; }   // group Z's lamp positions
      else { const [w, h, l] = spec.size || [1.9, 0.6, 4.4], bb = (spec.lift || 0.42) - 0.22, t = Math.max(bb + Math.max(h, 0.5) * 0.9 + 0.22, bb + 0.7), L2 = l / 2;
        L = { hx: w / 2 - 0.42, hy: bb + (t - bb) * 0.6, hz: L2 - 0.06, tx: (w / 2 - 0.3) * 0.92, ty: t - 0.17, tz: -L2 - 0.16 }; }
      lampOf.set(spec, L); return L;
    }
    const crowdTypes = []; for (const s of TRAFFIC_SPECS) if (!crowdTypes.includes(s)) crowdTypes.push(s);
    const HEAD = [1, 0.93, 0.8], TAIL = [1, 0.05, 0.07];
    let hK = 0, camX = 0, camZ = 0, cdx = 0, cdz = 1, R2 = 0;
    const _cd = new THREE.Vector3();
    function carGlow(x, y, z, h, spec, brake, k, lampK){
      const dx = x - camX, dz = z - camZ, d2 = dx * dx + dz * dz; if (d2 > R2) return;
      if (d2 > 900 && dx * cdx + dz * cdz < -0.3 * Math.sqrt(d2)) return;   // behind the camera
      const L = lamps(spec), s = Math.sin(h), c = Math.cos(h), K = k || 1;
      const put = (lx, ly, lz, fwd, col, kk, size) => gPut(x + (lx * c + lz * s) * K, y + ly * K, z + (-lx * s + lz * c) * K, fwd * s, fwd * c, col[0] * kk, col[1] * kk, col[2] * kk, size * K);
      if (hK > 0.01){ const kk = hK * HDR * 1.5 * (lampK == null ? 1 : lampK); if (L.one) put(0, L.hy, L.hz, 1, HEAD, kk * 1.2, 1.3); else { put(L.hx, L.hy, L.hz, 1, HEAD, kk, 1.15); put(-L.hx, L.hy, L.hz, 1, HEAD, kk, 1.15); } }
      const tk = (hK * 0.5 + (brake ? 1.3 : 0)) * HDR; if (tk < 0.02) return;
      const ts = brake ? 0.66 : 0.5;
      if (L.tone) put(0, L.ty, L.tz, -1, TAIL, tk, ts); else { put(L.tx, L.ty, L.tz, -1, TAIL, tk, ts); put(-L.tx, L.ty, L.tz, -1, TAIL, tk, ts); }
    }
    // brake lights: slowing down hard, or standing still in traffic
    let lastT = game.time;
    const braking = (o, sp, dt) => { const p = o.oSp == null ? sp : o.oSp; o.oSp = sp; const dec = dt > 0 ? (p - sp) / dt : 0; o.oBr = Math.max((o.oBr || 0) - dt, dec > 2.2 || sp < 0.4 ? 0.35 : 0); return o.oBr > 0; };
    // a pool of light on the road ahead of your headlights
    const poolTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), im = g.createImageData(64, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++){ const v = 1 - y / 127, u = (x - 31.5) / 31.5, half = 0.18 + v * 0.82, lat = Math.abs(u) / half;
        const a = lat >= 1 ? 0 : Math.pow(1 - lat * lat, 1.5) * Math.pow(Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5), 0.7) * Math.pow(1 - v, 0.55) * (1 - Math.exp(-v * 14));
        const i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(clamp(a, 0, 1) * 255); }
      g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); })();
    const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xfff0d8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const pool = noRay(new THREE.Mesh(new THREE.PlaneGeometry(9, 26).rotateX(-Math.PI / 2).translate(0, 0, 14.5), poolMat)); pool.rotation.order = 'YXZ'; pool.visible = false; pool.renderOrder = 2; scene.add(pool);

    function carGlows(){
      const dt = Math.max(0, game.time - lastT); lastT = game.time;
      hK = clamp((game.darkness - 0.22) * 2.4 + game.rainI * 0.7, 0, 1);
      const cp = camera.position; camX = cp.x; camZ = cp.z; camera.getWorldDirection(_cd); const l = Math.hypot(_cd.x, _cd.z) || 1; cdx = _cd.x / l; cdz = _cd.z / l;
      R2 = hK > 0.05 ? 340 * 340 : 130 * 130; G.n = 0;
      const playing = game.state === 'play' || game.state === 'photo';
      if (playing && !game.inSpace){
        if (game.player && game.player.mesh && game.player.mesh.visible && !game.onFoot && !game.inPlane) carGlow(game.player.x, game.player.y || 0, game.player.z, game.player.h, game.player.spec, !!keys.brake, 1, game.player.lampK);
        for (const t of game.traffic) if (t.mesh && !t.crushed) carGlow(t.x, t.y || 0, t.z, t.h, t.spec, t.braking || (t.speed || 0) < 0.4, t.mesh.scale.x, 1);
        for (const p of game.police) if (p.mesh && p.mesh.visible && !p.dead) carGlow(p.x, p.y || 0, p.z, p.h, p.spec, braking(p, Math.hypot(p.vx || 0, p.vz || 0), dt), 1, 1);
        for (const r of game.rivals) if (r && r.mesh && r.mesh.visible && r.spec) carGlow(r.x, r.y || 0, r.z, r.h, r.spec, r.braking, 1, 1);
        if (!CROWD.asleep){ const gk = LG.abuseOn('giant') ? 2.6 : 1; for (const k of CROWD.cars){ const sp = crowdTypes[k.ty]; if (sp) carGlow(k.x, 0, k.z, k.h, sp, braking(k, Math.hypot(k.vx, k.vz), dt), gk, 1); } }
      }
      G.g.instanceCount = G.n; G.m.visible = G.n > 0;
      if (G.n){ for (const [a, w] of [[G.aP, 3], [G.aC, 3], [G.aD, 4]]){ a.clearUpdateRanges(); a.addUpdateRange(0, G.n * w); a.needsUpdate = true; } }
      // headlight pool
      const on = playing && game.player && game.player.mesh && game.player.mesh.visible && !game.onFoot && !game.inPlane && !game.inSpace && hK > 0.02;
      pool.visible = !!on;
      if (on){ const w = game.player.spec.bike ? 0.65 : game.player.spec.auto ? 0.8 : 1; pool.position.set(game.player.x, (game.player.y || 0) + 0.05, game.player.z); pool.rotation.set(game.player.mesh.rotation.x || 0, game.player.h, 0); pool.scale.set(w, 1, 1);
        poolMat.opacity = hK * 0.34 * (game.player.lampK == null ? 1 : game.player.lampK); }
    }

    /* ---------- 4. halos on every street light ---------- */
    const halo = (() => {
      const pts = [], v = new THREE.Vector3(), M = new THREE.Matrix4();
      scene.updateMatrixWorld();
      scene.traverse(o => {
        if (!o.isMesh || o.material !== lampHeadMat) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()); c.y -= 0.12;
        if (o.isInstancedMesh){ for (let i = 0; i < o.count; i++){ o.getMatrixAt(i, M); v.copy(c).applyMatrix4(M).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); } }
        else { v.copy(c).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); }
      });
      const H = glowMesh(Math.max(1, pts.length / 3), 760), n = pts.length / 3;
      for (let i = 0; i < n; i++){ H.P.set(pts.slice(i * 3, i * 3 + 3), i * 3); H.C.set([1 * HDR * 0.8, 0.78 * HDR * 0.8, 0.5 * HDR * 0.8], i * 3); H.D.set([0, 0, 0, 1.5], i * 4); }
      for (const a of [H.aP, H.aC, H.aD]){ a.setUsage(THREE.StaticDrawUsage); a.needsUpdate = true; }
      H.g.instanceCount = n; H.m.renderOrder = 5; return H;
    })();

    /* ---------- 5. busier streets ---------- */
    const busy = [];
    const addBusy = (list, r) => { for (const p of list || []) if (p && isFinite(p.x) && isFinite(p.z)) busy.push([p.x, p.z, r]); };
    addBusy(GIVERS, 9); addBusy([garageSpot], 14); addBusy(PAINT_SHOPS, 12); addBusy(HIDE_SPOTS, 12); addBusy(PROPS, 10); addBusy(LEADS.map(L => L.mark), 10);
    addBusy(MFX.sites, 20); addBusy(SIG.list, 26); addBusy(game.statics.map(s => ({ x: s.x, z: s.z })), 3);
    const lampSpots = []; { const P = halo.P; for (let i = 0; i < halo.g.instanceCount; i++) lampSpots.push([P[i * 3], P[i * 3 + 2]]); }
    const poleSpots = []; for (const c of ROADS) for (let s = -470; s <= 470; s += 31) if (!ROADS.some(r => Math.abs(r - s) < 13)) poleSpots.push([c + 11.4, s], [s, c + 11.4]);
    // a coarse grid of everything already on the pavements, so a new thing can check its neighbours quickly
    const occ = new Map(), occKey = (x, z) => Math.floor(x / 12) * 4096 + Math.floor(z / 12);
    const occAdd = (x, z, r) => { const k = occKey(x, z); if (!occ.has(k)) occ.set(k, []); occ.get(k).push([x, z, r]); };
    for (const [x, z] of lampSpots) occAdd(x, z, 3.6); for (const [x, z] of poleSpots) occAdd(x, z, 1.6);
    const clear = (x, z, r) => {
      if (inBuilding(x, z, 1)) return false;
      for (const [bx, bz, br] of busy) if ((bx - x) ** 2 + (bz - z) ** 2 < (br + r) ** 2) return false;
      const i = Math.floor(x / 12), j = Math.floor(z / 12);
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){ const L = occ.get(a * 4096 + b); if (L) for (const [ox, oz, orr] of L) if ((ox - x) ** 2 + (oz - z) ** 2 < (orr + r) ** 2) return false; }
      return true;
    };
    const nearJ = s => ROADS.some(R => Math.abs(R - s) < 24);
    const UPV = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), COL = new THREE.Color();

    // pavement trees (neem and rain trees) where the city had none: the middle districts, and every east–west street
    const trees = [], treeMat = new THREE.MeshLambertMaterial({ vertexColors: true }), scootMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    {
      const R = (a, b, c) => hash3(Math.round(a * 10), Math.round(b * 10), c);
      const tryTree = (x, z, along) => { if (Math.abs(x) > 472 || Math.abs(z) > 472 || !clear(x, z, 2.2)) return; trees.push([x, z, along, R(x, z, 3)]); occAdd(x, z, 2.2); };
      for (const c of ROADS) for (let s = -466; s <= 470; s += 19){
        if (nearJ(s)) continue;
        for (const sd of [-1, 1]){
          const j = (R(c, s, sd) - 0.5) * 4, ss = s + j;
          if (c >= -150 && c < 330 && R(c, s, sd + 5) < 0.78) tryTree(c + sd * 9.95, ss, 'z');                 // along north–south roads
          if (ss >= -150 && ss < 326 && R(s, c, sd + 9) < 0.72) tryTree(ss, c + sd * 9.95, 'x');             // along east–west roads
        }
      }
      if (trees.length){
        const parts = [paintGeo(new THREE.CylinderGeometry(0.15, 0.27, 4.4, 7).translate(0, 2.2, 0), 0x5e4634)];
        for (const [a, l] of [[0.4, 1.9], [2.5, 1.7], [4.3, 1.8]]) parts.push(paintGeo(new THREE.CylinderGeometry(0.05, 0.11, l, 5).translate(0, l / 2, 0).rotateZ(0.8).rotateY(a).translate(0, 3.3, 0), 0x5e4634));
        for (const [x, y, z, r, c] of [[0, 5.7, 0, 1.9, 0x3e7a32], [1.35, 5.1, 0.25, 1.45, 0x4a8a3a], [-1.35, 5.2, -0.2, 1.5, 0x36702c], [0.4, 5.0, 0.8, 1.25, 0x4f9440], [-0.3, 5.0, -0.85, 1.25, 0x3a7530], [0.2, 6.6, 0.1, 1.25, 0x5aa048]]){
          const b = new THREE.IcosahedronGeometry(r, 1), bp = b.attributes.position;
          for (let i = 0; i < bp.count; i++){ const k = 1 + Math.sin(bp.getX(i) * 3.3 + bp.getY(i) * 2.1) * Math.cos(bp.getZ(i) * 2.9) * 0.17; bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k * 0.82, bp.getZ(i) * k * 0.72); }
          const bn = b.attributes.normal; for (let i = 0; i < bp.count; i++){ V.set(bp.getX(i), bp.getY(i) * 1.3, bp.getZ(i) * 1.4).normalize(); bn.setXYZ(i, V.x, V.y, V.z); }   // round, soft shading
          b.translate(x, y, z); const pg = paintGeo(b, c), ca = pg.attributes.color;
          for (let i = 0; i < ca.count; i++){ const k = 0.82 + hash3(i, Math.round(x * 10), 5) * 0.32; ca.setXYZ(i, ca.getX(i) * k, ca.getY(i) * k, ca.getZ(i) * k); }
          parts.push(pg);
        }
        const mat = treeMat; if (GFX_HIGH) addSway(mat, 0.03, 3.4);
        const im = new THREE.InstancedMesh(mergeColored(parts), mat, trees.length);
        trees.forEach(([x, z, along, r], i) => { const k = 0.85 + r * 0.35; Q.setFromAxisAngle(UPV, (along === 'z' ? Math.PI / 2 : 0) + (r - 0.5) * 0.5); M4.compose(V.set(x, 0, z), Q, S.set(k, k * (0.92 + r * 0.2), k)); im.setMatrixAt(i, M4);
          im.setColorAt(i, COL.setRGB(0.86 + r * 0.22, 0.9 + r * 0.14, 0.82 + (1 - r) * 0.2)); });
        im.castShadow = GFX_HIGH; im.receiveShadow = true; im.userData.cell = 320; im.userData.maxD = LOWQ ? 300 : 420; scene.add(im);
        // the trunks are solid (a small circle, so cars on the road brush past the leaves)
        const tg = new Map(); for (const [x, z] of trees){ const k = Math.floor(x / 20) * 4096 + Math.floor(z / 20); if (!tg.has(k)) tg.set(k, []); tg.get(k).push(x, z); }
        COLLIDE_FNS.push((c, r) => {
          if (c.y > 4 || Math.abs(c.x) > 480 || Math.abs(c.z) > 480) return 0;
          const i = Math.floor(c.x / 20), j = Math.floor(c.z / 20), m = r * 0.72 + 0.28; let hit = 0;
          for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){ const L = tg.get(a * 4096 + b); if (!L) continue;
            for (let q = 0; q < L.length; q += 2){ const dx = c.x - L[q], dz = c.z - L[q + 1]; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz);
              if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = L[q] + nx * m; c.z = L[q + 1] + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); } } }
          return hit;
        });
      }
    }

    // scooters and motorbikes parked outside the shops, nose to the kerb
    const scooters = [];
    if (GFX_HIGH){
      const SC = [0xc8202a, 0x1f4fb8, 0x18181c, 0xeeeeea, 0xa8acb4, 0xe8b820, 0x2a8a4a, 0x7a1a2a, 0x2ab0c8];
      shopSigns.flat().forEach(([x, z, ry], fi) => {
        if (hash3(Math.round(x), Math.round(z), 11) > 0.42) return;
        const nx = Math.round(Math.sin(ry)), nz = Math.round(Math.cos(ry)); if (Math.abs(nx) + Math.abs(nz) !== 1) return;
        // the road this shop faces, and a spot one metre in from its kerb
        const lat = nx ? x : z, rc = ROADS.reduce((b, R) => Math.abs(R - (lat + (nx || nz) * 12)) < Math.abs(b - (lat + (nx || nz) * 12)) ? R : b, ROADS[0]);
        const side = Math.sign(lat - rc); if (!side || Math.abs(lat - rc) > 16) return;
        const n = 2 + Math.floor(hash3(Math.round(x), Math.round(z), 12) * 4), h0 = Math.atan2(-side * (nx ? 1 : 0), -side * (nz ? 1 : 0));
        for (let k = 0; k < n; k++){
          const u = (k - (n - 1) / 2) * 0.95 + (hash3(fi, k, 13) - 0.5) * 0.3, px = nx ? rc + side * 10.2 : x + u, pz = nx ? z + u : rc + side * 10.2;
          if (nearJ(nx ? pz : px) || !clear(px, pz, 0.7)) continue;
          scooters.push([px, pz, h0 + (hash3(fi, k, 14) - 0.5) * 0.5, SC[Math.floor(hash3(fi, k, 15) * SC.length)]]);
        }
      });
      if (scooters.length){
        const W = 0x18181a, P = 0xffffff, D = 0x26262a;
        const parts = [
          paintGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 10).rotateZ(Math.PI / 2).translate(0, 0.26, 0.6), W), paintGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10).rotateZ(Math.PI / 2).translate(0, 0.26, -0.62), W),
          paintGeo(new THREE.BoxGeometry(0.34, 0.12, 0.8).translate(0, 0.36, -0.05), D), paintGeo(new THREE.BoxGeometry(0.42, 0.36, 0.66).translate(0, 0.6, -0.42), P),
          paintGeo(new THREE.BoxGeometry(0.32, 0.1, 0.66).translate(0, 0.83, -0.36), D), paintGeo(new THREE.BoxGeometry(0.4, 0.78, 0.1).rotateX(-0.22).translate(0, 0.72, 0.5), P),
          paintGeo(new THREE.BoxGeometry(0.3, 0.18, 0.34).translate(0, 0.5, 0.62), P), paintGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5).rotateX(-0.25).translate(0, 1.05, 0.58), 0x9a9aa0),
          paintGeo(new THREE.BoxGeometry(0.66, 0.05, 0.05).translate(0, 1.28, 0.53), D), paintGeo(new THREE.BoxGeometry(0.16, 0.12, 0.07).translate(0, 1.14, 0.66), 0xf4f0e0),
          paintGeo(new THREE.BoxGeometry(0.12, 0.06, 0.04).translate(0, 0.86, -0.77), 0xc01010)];
        const im = new THREE.InstancedMesh(mergeColored(parts), scootMat, scooters.length), lean = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
        scooters.forEach(([x, z, h, c], i) => { Q.setFromAxisAngle(UPV, h).multiply(lean.setFromAxisAngle(Z, 0.1)); M4.compose(V.set(x, 0, z), Q, S.set(1, 1, 1)); im.setMatrixAt(i, M4); im.setColorAt(i, COL.setHex(c)); });
        im.castShadow = true; im.receiveShadow = true; im.userData.cell = 160; im.userData.maxD = 170; scene.add(im);
      }
    }

    // rooftop hoardings with made-up ads, lit by little floodlights after dark (all of them one mesh)
    const ADS = [['KAAPI KADAI', 'Strong filter coffee · ₹15', 'காபி', '#5a2e14', '#b8702a', '#ffe8c0'], ['SUPER SELVI MOBILES', 'New 5G phones · easy EMI', 'மொபைல்', '#0a5a7a', '#1fb0c8', '#ffffff'],
      ['AMMA TIFFIN CENTRE', 'Idli · Dosa · Pongal · Vada', 'டிபன்', '#c8501a', '#f0a030', '#fffbe8'], ['VELAN SILKS', 'Wedding sarees · 1000 colours', 'பட்டு', '#7a0a3a', '#d02a6a', '#ffe0a0'],
      ['PODHIGAI TAILORS', 'Stitched in one day!', 'தையல்', '#2a3a7a', '#4a6ad8', '#ffffff'], ['MARINA ICE CREAM', 'Cool cool · 20 flavours', 'ஐஸ்கிரீம்', '#d84a8a', '#ffa8cc', '#3a0a2a'],
      ['THANGAM JEWELLERS', 'Gold for every festival', 'தங்கம்', '#3a2a0a', '#c89a2a', '#fff2c0'], ['VEGAM AUTO', 'Book an auto in one tap', 'ஆட்டோ', '#ffc21a', '#ffe070', '#1a1a1a'],
      ['KOLAM PAINTS', 'Colour your home!', 'பெயிண்ட்', '#2a8a4a', '#8ad84a', '#ffffff'], ['SURYA SOLAR', 'Free power from the sun', 'சூரியன்', '#d86a0a', '#ffd040', '#3a1a00'],
      ['MALLIGAI CINEMAS', 'Now showing: MONSOON KINGS', 'சினிமா', '#2a0a3a', '#8a2ab8', '#ffe0ff'], ['PATTU SWEETS', 'Mysore pak · Jangiri · Laddu', 'இனிப்பு', '#a8201a', '#f05a3a', '#fff0d0'],
      ['KADAL FISH FRY', 'Fresh from the sea', 'மீன்', '#0a4a7a', '#2a9ad8', '#ffffff'], ['ROAD RIOT CUP', 'Race this Sunday!', 'ரேஸ்', '#1a0f2e', '#ff4fa3', '#ffffff'],
      ['NILA SCOOTERS', 'Ride home today', 'பைக்', '#3a3a44', '#7a8aa0', '#ffffff'], ['THENI TEA', 'Fresh hill tea, every cup', 'தேநீர்', '#1a5a2a', '#3aa85a', '#f4ffe0']];
    const AC = 3, AR = 6, AW = 512, AH = 128, atlas = document.createElement('canvas'); atlas.width = AC * AW; atlas.height = AR * AH;
    const drawAds = () => {
      const g = atlas.getContext('2d');
      ADS.forEach(([name, tag, ta, b1, b2, fg], i) => {
        const x0 = (i % AC) * AW, y0 = Math.floor(i / AC) * AH, gr = g.createLinearGradient(x0, y0, x0 + AW, y0 + AH); gr.addColorStop(0, b1); gr.addColorStop(1, b2);
        g.fillStyle = gr; g.fillRect(x0, y0, AW, AH); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x0 + AW - 60, y0 + 20, 110, 0, Math.PI * 2); g.fill();
        g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'left';
        g.font = '700 62px Teko, "Arial Narrow", sans-serif'; g.fillText(name, x0 + 18, y0 + 46, AW - 150);
        g.font = '600 24px "Chakra Petch", sans-serif'; g.fillText(tag, x0 + 20, y0 + 96, AW - 150);
        g.textAlign = 'center'; g.font = '700 30px "Tamil Sangam MN", "Noto Sans Tamil", "Latha", sans-serif'; g.fillText(ta, x0 + AW - 66, y0 + 64, 120);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.strokeRect(x0 + 3, y0 + 3, AW - 6, AH - 6);
      });
      // the last cell: dark steel for the frames, and a white patch for the floodlight lenses
      const fx = ((AC * AR - 1) % AC) * AW, fy = (AR - 1) * AH; g.fillStyle = '#34343a'; g.fillRect(fx, fy, AW, AH); g.fillStyle = '#ffffff'; g.fillRect(fx + AW - 64, fy, 64, AH);
    };
    drawAds();
    const adTex = new THREE.CanvasTexture(atlas); adTex.anisotropy = 4;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawAds(); adTex.needsUpdate = true; });
    const hoardMat = new THREE.MeshLambertMaterial({ map: adTex, emissive: 0xffffff, emissiveMap: adTex, emissiveIntensity: 0 });
    let hoardings = 0; const hoardSpots = [];
    {
      const cellUV = (i, u0, u1, v0, v1) => [((i % AC) + u0) / AC, 1 - (Math.floor(i / AC) + 1 - v0) / AR, ((i % AC) + u1) / AC, 1 - (Math.floor(i / AC) + 1 - v1) / AR];
      const setUV = (geo, r) => { const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, r[0] + (r[2] - r[0]) * uv.getX(k), r[1] + (r[3] - r[1]) * uv.getY(k)); return geo; };
      const FRAME = cellUV(AC * AR - 1, 0.05, 0.8, 0.1, 0.9), LENS = cellUV(AC * AR - 1, 0.9, 0.98, 0.2, 0.8), parts = [];
      let ad = 0;
      buildings.forEach((b, bi) => {
        const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
        if (b.sak || beachDistrict(cx) || b.h > 58 || b.h < 11 || hash3(bi, 3, 21) > 0.26) return;
        const bx0 = -480 + 80 * Math.floor((b.x0 + 480) / 80) + 12, bz0 = -480 + 80 * Math.floor((b.z0 + 480) / 80) + 12, faces = [];
        if (b.x0 - bx0 < 3) faces.push([-1, 0, d]); if (bx0 + 56 - b.x1 < 3) faces.push([1, 0, d]); if (b.z0 - bz0 < 3) faces.push([0, -1, w]); if (bz0 + 56 - b.z1 < 3) faces.push([0, 1, w]);
        if (!faces.length) return;
        const [nx, nz, len] = faces[Math.floor(hash3(bi, 4, 21) * faces.length)], bw = Math.min(len * 0.75, 15), bh = bw / 4, ry = Math.atan2(nx, nz);
        const fx = nx ? (nx > 0 ? b.x1 : b.x0) - nx * 1.6 : cx + (hash3(bi, 5, 21) - 0.5) * (len - bw) * 0.6, fz = nz ? (nz > 0 ? b.z1 : b.z0) - nz * 1.6 : cz + (hash3(bi, 6, 21) - 0.5) * (len - bw) * 0.6;
        const y0 = b.h + 1.7, o = new THREE.Object3D(); o.position.set(fx, 0, fz); o.rotation.y = ry; o.updateMatrix();
        const i = ad++ % ADS.length, add = (geo, r) => parts.push(setUV(geo, r).applyMatrix4(o.matrix).toNonIndexed());
        add(new THREE.PlaneGeometry(bw, bh).translate(0, y0 + bh / 2, 0.06), cellUV(i, 0, 1, 0, 1));                                   // the ad
        add(new THREE.BoxGeometry(bw + 0.3, bh + 0.3, 0.1).translate(0, y0 + bh / 2, -0.02), FRAME);                                   // the frame behind it
        for (const sx of [-0.33, 0.33]){ add(new THREE.BoxGeometry(0.22, y0 + bh - b.h, 0.22).translate(sx * bw, b.h + (y0 + bh - b.h) / 2, -0.2), FRAME);
          add(new THREE.BoxGeometry(0.16, 0.16, 1.6).rotateX(-0.6).translate(sx * bw, b.h + 0.85, -0.85), FRAME); }
        add(new THREE.BoxGeometry(bw, 0.08, 0.7).translate(0, y0 - 0.04, 0.3), FRAME);                                                  // catwalk
        for (const sx of [-0.36, 0, 0.36]){ add(new THREE.BoxGeometry(0.06, 0.06, 0.8).translate(sx * bw, y0 + bh + 0.25, 0.35), FRAME); add(new THREE.BoxGeometry(0.34, 0.16, 0.22).rotateX(0.7).translate(sx * bw, y0 + bh + 0.2, 0.78), LENS); }
        hoardings++; hoardSpots.push([fx, y0 + bh / 2, fz, nx, nz]);
      });
      if (parts.length){ const m = noRay(new THREE.Mesh(weld(parts), hoardMat)); m.geometry.computeBoundingSphere(); m.castShadow = GFX_HIGH; m.receiveShadow = false; scene.add(m); }   // (no self-shadow: the frame right behind the ad would stripe it)
    }

    // shop windows and stalls glow after dark; the signboards brighten with the neon
    const shopMats = [], signMats = [];
    {
      const em = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
        for (let k = 0; k < 4; k++) for (let bay = 0; bay < 4; bay++){
          const x0 = bay * 128 + 6, y0 = k * 128, w = 116, kind = (k + bay) % 4;
          if (kind === 0){ g.fillStyle = 'rgba(255,240,210,.55)'; g.fillRect(x0 + 10, y0 + 2, w - 20, 5); }
          else if (kind === 3){ const gr = g.createLinearGradient(0, y0 + 8, 0, y0 + 128); gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(1, '#a8682a'); g.fillStyle = gr; g.fillRect(x0, y0 + 8, w, 120); }
          else { const gr = g.createLinearGradient(0, y0 + 8, 0, y0 + 128); gr.addColorStop(0, bay % 2 ? '#f4fbff' : '#fff0d0'); gr.addColorStop(1, bay % 2 ? '#8a9aa8' : '#a88a5a'); g.fillStyle = gr; g.fillRect(x0 + 2, y0 + 10, w - 4, 116); }
        }
        return new THREE.CanvasTexture(c); })();
      for (const o of scene.children){
        if (!o.isInstancedMesh || !o.material || !o.material.map || !o.material.map.image) continue;
        const img = o.material.map.image, mt = o.material;
        if (mt.isMeshBasicMaterial && img.width === 512 && img.height === 128 && mt.color.getHex() === 0xe8e8e8 && !signMats.includes(mt)) signMats.push(mt);   // shop signboards
        else if (mt.isMeshLambertMaterial && img.width === 512 && img.height === 512 && o.count){ o.getMatrixAt(0, M4); M4.decompose(V, Q, S);
          if (Math.abs(V.y - 1.45) < 0.01 && Math.abs(S.y - 2.9) < 0.01 && !shopMats.includes(mt)){ mt.emissive.setRGB(1, 0.92, 0.8); mt.emissiveMap = em; mt.emissiveIntensity = 0; mt.needsUpdate = true; shopMats.push(mt); } }
      }
    }

    // strings of festival lights across a few busy streets, chasing along at night
    const fest = (() => {
      const pos = [], col = [], ph = [], C = [[1, 0.2, 0.25], [0.2, 1, 0.35], [0.3, 0.5, 1], [1, 0.85, 0.2], [1, 0.3, 0.9], [1, 1, 1]];
      const span = (ax, c, s, seed) => { const n = 44, y0 = 6.3;
        for (let k = 0; k <= n; k++){ const t = k / n, lat = -10.6 + 21.2 * t, y = y0 - 0.75 * 4 * t * (1 - t) + Math.sin(t * Math.PI * 9) * 0.05;
          if (ax === 'z') pos.push(c + lat, y, s); else pos.push(s, y, c + lat); const cc = C[(k + seed) % C.length]; col.push(cc[0], cc[1], cc[2]); ph.push(k / 6 + seed * 0.37); } };
      for (const c of [-80, 0, 80, 160]) for (const R of ROADS){ const s = R + 40; if (s > 470 || hash3(c, R, 31) > 0.7) continue; if (busy.some(([x, z, r]) => (x - c) ** 2 + (z - s) ** 2 < (r + 6) ** 2)) continue; span('z', c, s, (c + R) & 7); }
      for (const c of [-160, 80, -400]) for (const R of ROADS){ const s = R + 40; if (s > 330 || hash3(R, c, 32) > 0.7) continue; if (busy.some(([x, z, r]) => (x - s) ** 2 + (z - c) ** 2 < (r + 6) ** 2)) continue; span('x', c, s, (c - R) & 7); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1));
      const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
      const U = { uT: { value: 0 } }, mat = new THREE.PointsMaterial({ size: 0.42, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      mat.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.vertexShader = 'attribute float aPh;\nuniform float uT;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= 0.3 + 0.7 * step(0.45, fract(aPh - uT));'); };
      mat.customProgramCacheKey = () => 'oFest';
      const P = noRay(new THREE.Points(g, mat)); P.frustumCulled = false; P.visible = false; scene.add(P); return { P, U, mat, n: pos.length / 3 };
    })();

    // every frame (just before the world is drawn): glows, headlight pool, night lighting of the new things
    let tuned = 0;
    const _ru = refl.update;
    let gMs = 0;
    refl.update = (cam, wet) => {
      const t0 = performance.now();
      try {
        const n = nightK();
        carGlows();
        halo.m.visible = n > 0.02; halo.m.material.uniforms.uK.value = n;
        hoardMat.emissiveIntensity = n * 0.8;
        for (const m of shopMats) m.emissiveIntensity = n * 1.05;
        for (const m of signMats) m.color.setScalar(lerp(0.91, 1.3, n));
        fest.P.visible = n > 0.08 && !game.inSpace; fest.mat.color.setScalar(n * HDR * 1.1); fest.U.uT.value = game.time * 1.4;
        if (++tuned % 120 === 1) tunePaint();
      } catch (e){ console.error('[O glow]', e); }
      gMs = gMs * 0.95 + (performance.now() - t0) * 0.05;
      _ru(cam, wet);
    };
    return { mats: () => [G.m.material, halo.m.material, poolMat, fest.mat, hoardMat, treeMat, scootMat], G, halo, fest, trees, scooters, get hoardings(){ return hoardings; }, hoardSpots, shopMats, signMats, refreshEnv, get refreshes(){ return refreshes; }, get refMs(){ return refMs; }, get glowMs(){ return gMs; }, pool, EScn };
  })();
}
