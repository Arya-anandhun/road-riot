// @ts-nocheck — converted from src/legacy/540-AB-festival-nights-traffic.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, COLLIDE_FNS, MAP_DRAWERS, MARK_FINDERS, SET, clamp, fmt, fmtR, game, gameEvent, keys, lerp, onHook, store, wrap } from '@core';

/** boots exactly where src/legacy/540-AB-festival-nights-traffic.js used to run (src/modules/index.ts) */
export const slot = '540-AB-festival-nights-traffic';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly ABX: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, renderer, HDR, scene, camera, ROADS, grid, parks, buildings, refl, stationPark,
    makeBeacon, blobTex, paintGeo, mergeColored, animPerson, collideBox, wallBounce, persist, laneOf, seenByCam,
    syncTraffic, planJunction, focus, peds, PED_PLACERS, arrow, IST, hash3, noiseBuffer, isTouch, toBus, blip,
    banner, addCash, inBuilding, resume, adminLog, HELP, mergeGeos, setWaypoint, keyCode, addXP, SL_BLOCK, FX,
    starStr, starsOf, inCar, chainBanner, CROWD, SIG, OV_TYPES } = LG;
  provide({ get ABX(){ return ABX; } });
  // ---
  /*@@JS_AB@@*/
  /* ================= group AB: festival nights and smarter traffic =================
     Festivals come on their real dates (Chennai time): Pongal (14-17 Jan), Vinayaka Chathurthi, Navaratri Golu, Deepavali,
     Christmas (24-26 Dec) and New Year's Eve; Options > Festival (or the admin command "festival diwali") shows any of them
     on any day. Each festival dresses the old city with a few instanced meshes and merged decals, built the first time that
     festival is shown: lamps, kolams, lanterns, stars, fairy lights, kites, cows, a giant tree, fireworks with sound. A stall
     on Marina Beach (press F) has festival events with rewards. The traffic part only does its detailed work within about
     150 m of you: people wait at the kerb and cross at zebra crossings, cars stop for them, city buses stop at bus shelters
     where people get on and off, share-autos pull over, and cars blink their indicators before turns, lane changes and
     pull-overs (hazard lights when they are broken down). */
  const ABX = (() => {
    const HQ = GFX_HIGH && !isTouch, TAU = Math.PI * 2;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), YA = new THREE.Vector3(0, 1, 0), C1 = new THREE.Color(), EU = new THREE.Euler(0, 0, 0, 'YXZ');
    const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const nightK = () => clamp(game.darkness * 1.5 - 0.15, 0, 1);
    // [x, y, z, rotY, sx, sy, sz, colour, tiltX]
    function inst(geo, mat, list){
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      list.forEach((t, i) => { EU.set(t[8] || 0, t[3] || 0, 0); Q.setFromEuler(EU); M4.compose(V.set(t[0], t[1], t[2]), Q, S3.set(t[4] || 1, t[5] || t[4] || 1, t[6] || t[4] || 1)); im.setMatrixAt(i, M4); if (t[7] !== undefined) im.setColorAt(i, C1.setHex(t[7])); });
      im.count = list.length; im.frustumCulled = false; return im;
    }
    // a Lambert material that also glows in its own colour (instance colours included) by uGlow
    function glowLambert(U, opts){
      const m = new THREE.MeshLambertMaterial(Object.assign({ color: 0xffffff }, opts || {}));
      m.onBeforeCompile = sh => { sh.uniforms.uGlow = U; sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;'); };
      m.customProgramCacheKey = () => 'abGlow'; return m;
    }
    // camera-facing glow dots (one draw call for thousands): flames, bulbs, halos, indicator lamps
    function glowMat(kind){
      const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uK: { value: 1 }, uT: { value: 0 } }]);
      return new THREE.ShaderMaterial({ uniforms: U, fog: true, transparent: true, depthWrite: false, blending: kind === 'solid' ? THREE.NormalBlending : THREE.AdditiveBlending,
        defines: { FLAME: kind === 'flame' ? 1 : 0, TWINKLE: kind === 'twinkle' ? 1 : 0, SOLID: kind === 'solid' ? 1 : 0 },
        vertexShader: `uniform float uK, uT; varying vec2 vUv; varying vec3 vC;
        #include <fog_pars_vertex>
        void main(){
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
          vUv = position.xy; vec3 c = vec3(1.0);
          #ifdef USE_INSTANCING_COLOR
            c = instanceColor;
          #endif
          float k = uK, ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3 + instanceMatrix[3].y * 0.9;
          #if TWINKLE == 1
            k *= 0.4 + 0.6 * max(0.0, sin(uT * 2.2 + ph));
          #endif
          #if FLAME == 1
            k *= 0.86 + 0.14 * sin(uT * 13.0 + ph * 3.0);
          #endif
          vC = c * k; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
        fragmentShader: `varying vec2 vUv; varying vec3 vC;
        #include <fog_pars_fragment>
        void main(){
          float r2 = dot(vUv, vUv), a = 1.0; vec3 col;
          #if FLAME == 1
            vec2 q = vec2(vUv.x * 2.4, vUv.y + 0.3); float e = length(vec2(q.x, q.y * (q.y > 0.0 ? 0.62 : 1.6)));
            col = vC * ((1.0 - smoothstep(0.1, 0.5, e)) * vec3(1.0, 0.92, 0.75) * 1.7 + exp(-r2 * 3.0) * 0.45);
          #elif SOLID == 1
            float r = sqrt(r2); a = (1.0 - smoothstep(0.45, 1.0, r)); col = vC * (1.0 + (1.0 - smoothstep(0.0, 0.5, r)));
          #else
            col = vC * ((1.0 - smoothstep(0.0, 0.4, sqrt(r2))) * 1.3 + exp(-r2 * 5.0) * 0.55);
          #endif
          #ifdef USE_FOG
            float ff = smoothstep(fogNear, fogFar, vFogDepth);
            #if SOLID == 1
              col = mix(col, fogColor, ff);
            #else
              col *= 1.0 - ff;
            #endif
          #endif
          gl_FragColor = vec4(col, a);
        }` });
    }
    const quadGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const glowIM = (kind, list) => { const im = inst(quadGeo(), glowMat(kind), list); im.renderOrder = 2; return im; };

    /* ---------- the festival calendar ---------- */
    // [month (0 = Jan), day]; Diwali is the Tamil Nadu Deepavali day, Golu is the first of the nine Navaratri nights
    const DIWALI = { 2025: [9, 20], 2026: [10, 8], 2027: [9, 29], 2028: [9, 17], 2029: [10, 5], 2030: [9, 26] };
    const VINAYAKA = { 2025: [7, 27], 2026: [8, 14], 2027: [8, 4], 2028: [7, 23], 2029: [8, 11], 2030: [8, 1] };
    const GOLU = { 2025: [8, 22], 2026: [9, 11], 2027: [8, 30], 2028: [8, 19], 2029: [9, 9], 2030: [8, 28] };
    const INFO = {
      diwali: { name: 'Deepavali', tag: 'DEEPAVALI NIGHTS', hi: 'HAPPY DEEPAVALI!', sub: 'Lamps, kolams and fireworks all over the city', col: '#ffc14a', hex: 0xffb020, kick: 'Festival · Deepavali' },
      pongal: { name: 'Pongal', tag: 'PONGAL DAYS', hi: 'HAPPY PONGAL!', sub: 'Kolams on the streets, kites in the sky, decorated cows', col: '#b8ff5a', hex: 0x9dff3a, kick: 'Festival · Pongal' },
      christmas: { name: 'Christmas', tag: 'CHRISTMAS LIGHTS', hi: 'MERRY CHRISTMAS!', sub: 'Star lanterns on the houses and a giant tree at Marina', col: '#ff6b7d', hex: 0xff3b4a, kick: 'Festival · Christmas' },
      newyear: { name: "New Year's Eve", tag: 'NEW YEAR\'S EVE', hi: 'HAPPY NEW YEAR!', sub: 'Fireworks over Marina Beach at midnight', col: '#5ef2ff', hex: 0x5ef2ff, kick: 'Festival · New Year' },
      golu: { name: 'Navaratri Golu', tag: 'NAVARATRI GOLU', hi: 'HAPPY NAVARATRI!', sub: 'Golu dolls on the steps and lamps in every doorway', col: '#ff8fd0', hex: 0xff4fa3, kick: 'Festival · Golu' },
      vinayaka: { name: 'Vinayaka Chathurthi', tag: 'VINAYAKA CHATHURTHI', hi: 'HAPPY VINAYAKA CHATHURTHI!', sub: 'Colourful pandals and lights on the streets', col: '#ffa24a', hex: 0xff8a3a, kick: 'Festival · Vinayaka' },
    };
    const OPTS = ['auto', 'diwali', 'pongal', 'christmas', 'newyear', 'golu', 'vinayaka', 'off'];
    const OPT_NAME = { auto: 'Auto', diwali: 'Diwali', pongal: 'Pongal', christmas: 'Christmas', newyear: 'New Year', golu: 'Golu', vinayaka: 'Vinayaka', off: 'Off' };
    let setting = OPTS.includes(store.get('roadRiot.festival')) ? store.get('roadRiot.festival') : 'auto';
    function realFestival(){
      const t = IST(), y = t.y, mo = t.mo, d = t.d, n = Date.UTC(y, mo, d) / 864e5;
      const near = (tab, before, after) => { const e = tab[y]; if (!e) return false; const k = Date.UTC(y, e[0], e[1]) / 864e5; return n >= k - before && n <= k + after; };
      if (mo === 0 && d >= 14 && d <= 17) return 'pongal';
      if ((mo === 11 && d === 31) || (mo === 0 && d === 1 && t.h < 3)) return 'newyear';
      if (mo === 11 && d >= 24 && d <= 26) return 'christmas';
      if (near(DIWALI, 1, 1)) return 'diwali';
      if (near(GOLU, 0, 9)) return 'golu';
      if (near(VINAYAKA, 0, 2)) return 'vinayaka';
      return null;
    }
    let realF = realFestival(), realT = 0;
    const cur = () => setting === 'off' ? null : setting === 'auto' ? realF : setting;
    const nyYear = () => { const t = IST(); return t.mo === 11 ? t.y + 1 : t.y; };

    /* ---------- where the decorations go: every building face that looks onto a road ---------- */
    let FACES = null;
    function faces(){
      if (FACES) return FACES; FACES = [];
      for (const b of buildings){
        const w = b.x1 - b.x0, d = b.z1 - b.z0;
        for (const F of [{ nx: 1, nz: 0, len: d, ox: b.x1, oz: b.z1, ux: 0, uz: -1 }, { nx: -1, nz: 0, len: d, ox: b.x0, oz: b.z0, ux: 0, uz: 1 }, { nx: 0, nz: 1, len: w, ox: b.x0, oz: b.z1, ux: 1, uz: 0 }, { nx: 0, nz: -1, len: w, ox: b.x1, oz: b.z0, ux: -1, uz: 0 }]){
          if (F.len < 8) continue;
          const cx = F.ox + F.ux * F.len / 2, cz = F.oz + F.uz * F.len / 2;
          if (inBuilding(cx + F.nx * 2, cz + F.nz * 2, 1)) continue;
          const along = F.nx ? cx : cz, sg = F.nx || F.nz, road = nearestRoad(along + sg * 6), gap = (road - along) * sg;
          if (gap < 11.5 || gap > 17) continue;
          FACES.push(Object.assign(F, { b, cx, cz, h: b.h, ry: Math.atan2(F.nx, F.nz), gap, r: hash3(Math.round(cx * 3), Math.round(cz * 3), 77) }));
        }
      }
      return FACES;
    }
    const P = (f, u, out, y) => [f.ox + f.ux * u + f.nx * out, y, f.oz + f.uz * u + f.nz * out];

    /* ---------- kolams and rangoli: eight hand-drawn designs in one picture, laid on the ground as one mesh ---------- */
    let kolTex = null;
    function kolamTex(){
      if (kolTex) return kolTex;
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
      const dots = (n, R, r, col) => { g.fillStyle = col; for (let k = 0; k < n; k++){ const a = k / n * TAU; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, r, 0, TAU); g.fill(); } };
      const petals = (n, R, w, h, col, rot) => { g.fillStyle = col; for (let k = 0; k < n; k++){ g.save(); g.rotate(k / n * TAU + (rot || 0)); g.beginPath(); g.ellipse(0, -R, w, h, 0, 0, TAU); g.fill(); g.restore(); } };
      const ring = (R, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); };
      const star = (n, R1, R2, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < n * 2; k++){ const a = k / (n * 2) * TAU - Math.PI / 2, R = k % 2 ? R2 : R1; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fill(); };
      const designs = [
        () => { // Deepavali rangoli: rings of bright petals with a lamp in the middle
          g.fillStyle = '#3a1a4a'; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.fill();
          petals(16, 92, 16, 28, '#ff2d7a'); petals(16, 92, 8, 16, '#ffd23a'); petals(12, 62, 13, 22, '#22c55e', 0.26); petals(8, 36, 11, 18, '#3b82f6');
          ring(116, '#ffb000', 6); dots(40, 108, 3.5, '#fff6e0'); g.fillStyle = '#ffb000'; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.fillStyle = '#c2410c'; g.beginPath(); g.ellipse(0, 4, 13, 7, 0, 0, TAU); g.fill();
          g.fillStyle = '#fff3a0'; g.beginPath(); g.ellipse(0, -8, 4, 9, 0, 0, TAU); g.fill(); },
        () => { // Deepavali rangoli: a peacock-coloured flower
          petals(10, 70, 30, 48, '#0ea5a4'); petals(10, 70, 18, 32, '#1d4ed8'); petals(10, 66, 7, 14, '#fde047'); petals(20, 104, 9, 14, '#f97316', 0.16);
          ring(46, '#fff6e0', 5); petals(8, 22, 8, 14, '#e11d48'); dots(24, 118, 4, '#ffffff'); g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); },
        () => { // Pongal kolam: white dot-and-loop lines with coloured fills
          g.save(); g.rotate(Math.PI / 4); const sp = 30;
          for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++){ if (Math.abs(a) + Math.abs(b) > 4) continue; g.fillStyle = (a + b) & 1 ? '#f472b6' : '#facc15'; g.fillRect(a * sp - 11, b * sp - 11, 22, 22); }
          g.strokeStyle = '#fffdf5'; g.lineWidth = 4;
          for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++){ if (Math.abs(a) + Math.abs(b) > 4) continue; g.beginPath(); g.arc(a * sp, b * sp, 13, 0, TAU); g.stroke(); }
          for (let a = -4; a <= 4; a++){ g.beginPath(); g.moveTo(a * sp, -110); g.bezierCurveTo(a * sp + 20, -40, a * sp - 20, 40, a * sp, 110); g.stroke(); }
          g.restore(); ring(120, '#fffdf5', 4); dots(36, 112, 3, '#fffdf5'); },
        () => { // Pongal kolam: a lotus with loops
          petals(8, 64, 30, 56, '#fb923c'); petals(8, 64, 16, 34, '#fde68a'); petals(8, 34, 14, 24, '#ef4444', 0.39); g.strokeStyle = '#fffdf5'; g.lineWidth = 4;
          for (let k = 0; k < 8; k++){ g.save(); g.rotate(k / 8 * TAU + 0.39); g.beginPath(); g.ellipse(0, -96, 14, 22, 0, 0, TAU); g.stroke(); g.restore(); }
          ring(118, '#fffdf5', 3); dots(8, 20, 5, '#fffdf5'); g.fillStyle = '#22c55e'; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); },
        () => { // Pongal pot overflowing with sweet rice, sugarcane on both sides, the sun above
          g.strokeStyle = '#fffdf5'; g.lineWidth = 5; g.strokeRect(-112, -112, 224, 224);
          for (let k = -100; k <= 100; k += 20){ g.fillStyle = '#fffdf5'; for (const [x, y] of [[k, -100], [k, 100], [-100, k], [100, k]]){ g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }
          g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, -62, 22, 0, TAU); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 4; for (let k = 0; k < 12; k++){ const a = k / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 28, -62 + Math.sin(a) * 28); g.lineTo(Math.cos(a) * 38, -62 + Math.sin(a) * 38); g.stroke(); }
          g.fillStyle = '#c2410c'; g.beginPath(); g.ellipse(0, 40, 40, 36, 0, 0, TAU); g.fill(); g.fillStyle = '#ea580c'; g.fillRect(-24, 0, 48, 12);
          g.fillStyle = '#fffdf5'; for (let k = -2; k <= 2; k++){ g.beginPath(); g.arc(k * 11, -2 - (2 - Math.abs(k)) * 4, 10, 0, TAU); g.fill(); }
          g.fillStyle = '#16a34a'; g.fillRect(-36, 34, 72, 6);
          for (const sx of [-1, 1]){ g.strokeStyle = '#7e22ce'; g.lineWidth = 7; g.beginPath(); g.moveTo(sx * 70, 92); g.lineTo(sx * 58, -20); g.stroke(); g.strokeStyle = '#22c55e'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx * 58, -20); g.quadraticCurveTo(sx * 40, -44, sx * 30, -40); g.moveTo(sx * 58, -20); g.quadraticCurveTo(sx * 74, -48, sx * 86, -44); g.stroke(); } },
        () => { // Pongal sun with a ring of hearts
          petals(16, 84, 12, 22, '#ef4444'); petals(16, 84, 6, 11, '#fde047', 0.2); g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.fill();
          g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.fill(); ring(112, '#fffdf5', 5); dots(32, 102, 3, '#fffdf5'); dots(12, 20, 4, '#c2410c'); },
        () => { // Christmas star kolam
          g.fillStyle = '#166534'; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill(); star(8, 104, 44, '#dc2626'); star(8, 70, 30, '#fffdf5'); star(5, 36, 15, '#facc15');
          ring(112, '#facc15', 5); dots(32, 120, 3, '#fffdf5'); },
        () => { // lotus rangoli for Golu and Vinayaka Chathurthi
          petals(12, 70, 22, 44, '#ec4899'); petals(12, 70, 11, 26, '#fbcfe8'); petals(12, 34, 12, 20, '#f59e0b', 0.26); petals(24, 104, 7, 11, '#22c55e', 0.13);
          g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); ring(118, '#fffdf5', 4); dots(36, 112, 3, '#fffdf5'); },
      ];
      designs.forEach((fn, i) => { g.save(); g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); fn(); g.restore(); });
      kolTex = new THREE.CanvasTexture(c); kolTex.premultiplyAlpha = true; kolTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return kolTex;
    }
    // [x, z, size, rotY, design]
    function kolamMesh(list){
      const n = list.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
      list.forEach(([x, z, s, r, d], i) => {
        const c = Math.cos(r) * s / 2, sn = Math.sin(r) * s / 2, u0 = (d % 4) / 4 + 0.002, v1 = 1 - Math.floor(d / 4) / 2 - 0.002, u1 = u0 + 0.246, v0 = v1 - 0.496;
        const cs = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
        cs.forEach(([a, b, u, v], k) => { const o = i * 12 + k * 3; pos[o] = x + a * c + b * sn; pos[o + 1] = 0.045; pos[o + 2] = z - a * sn + b * c; nor[o + 1] = 1; uv[i * 8 + k * 2] = u; uv[i * 8 + k * 2 + 1] = v; });
        idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: kolamTex(), transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; return m;
    }

    /* ---------- shared shapes ---------- */
    const cupGeo = new THREE.CylinderGeometry(0.075, 0.048, 0.055, 6, 1, true).translate(0, 0.027, 0);
    const lanternGeo = (() => { const parts = [new THREE.CylinderGeometry(0.32, 0.32, 0.46, 6), new THREE.ConeGeometry(0.32, 0.26, 6).translate(0, 0.36, 0), new THREE.ConeGeometry(0.32, 0.26, 6).rotateX(Math.PI).translate(0, -0.36, 0), new THREE.BoxGeometry(0.03, 0.5, 0.03).translate(0, -0.7, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4).translate(0, 0.85, 0)]; return mergeGeos(parts); })();
    const starGeo = (() => {
      const s = new THREE.Shape(); for (let k = 0; k < 10; k++){ const a = k / 10 * TAU + Math.PI / 2, R = k % 2 ? 0.24 : 0.58; if (k) s.lineTo(Math.cos(a) * R, Math.sin(a) * R); else s.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); e.translate(0, 0, -0.06);
      const one = mergeGeos([e, new THREE.BoxGeometry(0.05, 0.7, 0.02).translate(-0.12, -0.75, 0), new THREE.BoxGeometry(0.05, 0.6, 0.02).translate(0.12, -0.7, 0)]);
      return mergeGeos([one.clone().rotateY(Math.PI / 4), one.rotateY(-Math.PI / 4)]);   // two crossed stars: they show from the front and from along the street
    })();
    const potGeo = (() => {
      const pts = [[0, 0], [0.2, 0.05], [0.27, 0.22], [0.2, 0.42], [0.17, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
      const L = []; const add = (g, c) => L.push(paintGeo(g, c));
      add(new THREE.LatheGeometry(pts, 8).translate(0, 0.24, 0), 0xb4532a);
      add(new THREE.SphereGeometry(0.17, 8, 3, 0, TAU, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.73, 0), 0xfffbef);
      add(new THREE.TorusGeometry(0.2, 0.025, 3, 8).rotateX(Math.PI / 2).translate(0, 0.62, 0), 0xfacc15);
      for (let k = 0; k < 3; k++){ const a = k / 3 * TAU; add(new THREE.BoxGeometry(0.14, 0.24, 0.24).translate(Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2), 0x9a3b23); }
      for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.05, 0.22, 0.012).rotateZ(0.5 - k * 0.33).translate(-0.06 + k * 0.04, 0.66, 0.16), 0x16a34a);
      return mergeColored(L);
    })();
    const caneGeo = (() => { const L = [];
      for (const dx of [-0.07, 0.07]){ L.push(paintGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 5, 1, true).translate(dx, 1.25, 0), 0x6b2a5a)); for (let k = 1; k < 7; k++) L.push(paintGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 5, 1, true).translate(dx, k * 0.36, 0), 0xc7b27a));
        for (let k = 0; k < 3; k++) L.push(paintGeo(new THREE.BoxGeometry(0.06, 0.9, 0.01).translate(0, 0.45, 0).rotateZ((k - 1) * 0.55).translate(dx, 2.5, 0), 0x3f9a2a)); }
      return mergeColored(L); })();
    const ringGeo = new THREE.RingGeometry(3.4, 4.3, 32).rotateX(-Math.PI / 2).translate(0, 0.08, 0);
    const beamGeo = new THREE.CylinderGeometry(0.55, 0.55, 70, 8, 1, true).translate(0, 35, 0);

    /* ---------- festival kits: built once per festival, shown while that festival is on ---------- */
    const KITS = {};
    function makeKit(id){
      const G = new THREE.Group(); G.visible = false; scene.add(G);
      const K = { id, G, glowU: { value: 0 }, halos: [], flames: [], tw: [], upd: [], spots: [], fwRate: 0, sparkle: false };
      const add = o => { G.add(o); return o; };
      const halo = (kind, list) => { if (!list.length) return null; const im = add(glowIM(kind, list)); (kind === 'flame' ? K.flames : kind === 'twinkle' ? K.tw : K.halos).push(im); return im; };
      const F = faces();
      const BUILD = {
        diwali(){
          const deco = [], cups = [], fl = [], lan = [], lanG = [], LC = [0xff4f8a, 0xffb020, 0x4fd8ff, 0x9dff3a, 0xc77dff, 0xff6a2a]; let nB = 0; const capB = HQ ? 9000 : 3000;
          for (const f of F){
            if (f.r < 0.55){
              const p = P(f, f.len / 2, 1.35, 0); deco.push([p[0], p[2], 2.0, f.ry, f.r < 0.28 ? 0 : 1]);
              for (let k = 0; k < 10; k++){ const a = k / 10 * TAU, x = p[0] + Math.cos(a) * 1.2, z = p[2] + Math.sin(a) * 1.2; cups.push([x, 0.02, z, 0, 1.9]); fl.push([x, 0.16, z, 0, 0.26, 0.26, 0.26, 0xffa040]); }
              if (f.r < 0.12) for (let u = 1; u < f.len - 1; u += 1.3) if (Math.abs(u - f.len / 2) > 1.9){ const q = P(f, u, 0.3, 0); cups.push([q[0], 0.02, q[2], 0, 1.9]); fl.push([q[0], 0.16, q[2], 0, 0.26, 0.26, 0.26, 0xffa040]); }
            }
            // lamps along the balcony rails (the same balconies the street detail draws on High)
            let nbf = 0;
            if (f.r > 0.3 && nB < capB) for (let k = 0; nbf < 3; k++){ const u = k * 8 + 4; if (u > f.len - 2.4) break;
              for (let j = 0; j < 5 && nbf < 3; j++){ const yh = 3.375 + 4 * j; if (yh > f.h - 1.2) break;
                if ((k % 4 + j % 8) % 3 === 0 && yh - 3.75 > 1.5){ nbf++; const y = GFX_HIGH ? yh - 2.73 : yh - 3.7, out = GFX_HIGH ? 1.1 : 0.35;
                  for (let e = -2.25; e <= 2.26; e += 0.75){ const q = P(f, u + e, out, y); cups.push([q[0], y, q[2], 0, 1.7]); fl.push([q[0], y + 0.15, q[2], 0, 0.34, 0.34, 0.34, 0xffa040]); nB++; } } } }
            if (f.r > 0.15 && f.r < 0.8 && f.h > 13){ const y = Math.min(f.h - 1.6, 10.4), q = P(f, f.len / 2 + (f.r > 0.47 ? 4 : -4), 1.25, y), c = LC[Math.floor(f.r * 997) % LC.length]; lan.push([q[0], y, q[2], f.ry, 1, 1, 1, c]); lanG.push([q[0], y, q[2], 0, 0.85, 0.85, 0.85, c]); }
          }
          add(kolamMesh(deco));
          const cm = add(inst(cupGeo, new THREE.MeshLambertMaterial({ color: 0xb4532a }), cups)); refl.hide.push(cm);
          halo('flame', fl);
          add(inst(lanternGeo, glowLambert(K.glowU, {}), lan)); halo('halo', lanG);
          K.fwRate = HQ ? 0.85 : 0.45; K.sparkle = true;
        },
        pongal(){
          const deco = [], pots = [], canes = [];
          for (const f of F){
            if (f.r < 0.7){ const p = P(f, f.len / 2, 1.4, 0); deco.push([p[0], p[2], f.r < 0.25 ? 2.4 : 2.0, f.ry, [2, 3, 4, 5][Math.floor(f.r * 401) % 4]]);
              if (f.r < 0.38){ const q = P(f, f.len / 2 + 2.3, 0.9, 0); pots.push([q[0], 0, q[2], f.ry + rnd(-0.5, 0.5), 1.15]); const c = P(f, f.len / 2 - 2.2, 0.45, 0); canes.push([c[0], 0, c[2], f.ry, 1, 1, 1, undefined, -0.17]); const c2 = P(f, f.len / 2 + 3.6, 0.45, 0); canes.push([c2[0], 0, c2[2], f.ry, 1, 1, 1, undefined, -0.14]); } }
          }
          // giant kolams on the street edge (the Kolam Tour visits some of them)
          for (const c of ROADS){ if (Math.abs(c) > 400) continue; for (let k = 0; k < 12; k++){ const R = ROADS[k]; for (const ax of ['z', 'x']){ if (hash3(c + 999, R, ax === 'z' ? 3 : 4) > 0.3) continue;
            const s = R + 22 + hash3(c, R, 9) * 36, side = hash3(c, R, 5) < 0.5 ? 1 : -1, pc = c + side * 6.6, x = ax === 'z' ? pc : s, z = ax === 'z' ? s : pc;
            deco.push([x, z, 3.6, ax === 'z' ? 0 : Math.PI / 2, [2, 3, 4, 5][((k + Math.round(c / 80) + 13) % 4 + 4) % 4]]); K.spots.push({ x, z }); } } }
          add(kolamMesh(deco));
          add(inst(potGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), pots));
          add(inst(caneGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), canes));
          K.cows = true; K.kites = true; K.fwRate = 0.02;
        },
        christmas(){
          const stars = [], starG = [], bulbs = [], deco = [], SC = [0xfff2d0, 0xff3b4a, 0xffd23a, 0x5ef2ff, 0xff4fa3, 0x7dff8a], BC = [0xff3048, 0x3dff7a, 0xffd23a, 0x4fa8ff, 0xfff2e0];
          for (const f of F){
            if (f.r < 0.62 && f.h > 7) for (const uu of f.r < 0.4 && f.len > 20 ? [0.28, 0.72] : [0.5 + (f.r - 0.3)]){ const y = clamp(f.h * (0.3 + f.r * 0.25), 4.6, 11), q = P(f, f.len * uu, 1.5, y), c = SC[Math.floor((f.r + uu) * 1009) % SC.length]; stars.push([q[0], y, q[2], f.ry, 1.8, 1.8, 1.8, c]); starG.push([q[0], y, q[2], 0, 2.3, 2.3, 2.3, c]); }
            if (f.r < 0.2 && f.h > 7){ const q = P(f, f.len / 2, 1.5, 0); K.spots.push({ x: q[0] + f.nx * 4, z: q[2] + f.nz * 4 }); }
            if (f.r > 0.5 && f.r < 0.86) for (let u = 0.4; u < f.len - 0.4; u += HQ ? 0.7 : 1.0){ const sag = 0.5 * Math.sin(Math.PI * ((u % 4) / 4)), q = P(f, u, 0.22, f.h - 0.35 - sag); bulbs.push([q[0], q[1], q[2], 0, 0.19, 0.19, 0.19, BC[(u * 1.43 | 0) % BC.length]]); }
            if (f.r > 0.9){ const p = P(f, f.len / 2, 1.4, 0); deco.push([p[0], p[2], 2.1, f.ry, 6]); }
          }
          // the giant tree on Marina Beach, little trees in the parks, and the church in Alai Beach Town outlined in lights
          const T = [], tree = (x, z, H, big) => {
            const R = H * 0.33; T.push(paintGeo(new THREE.CylinderGeometry(R * 0.08, R * 0.11, H * 0.16, 8).translate(x, H * 0.08, z), 0x5a3a22));
            const n = big ? 6 : 4;
            for (let k = 0; k < n; k++){ const r = R * (1 - k / (n + 0.6)), h = H * 0.3, y = H * 0.12 + k * H * 0.74 / n; T.push(paintGeo(new THREE.ConeGeometry(r, h, big ? 16 : 10).translate(x, y + h / 2, z), [0x1d6b35, 0x237a3d, 0x1a5f30][k % 3])); }
            const nb = big ? 520 : 70;
            for (let k = 0; k < nb; k++){ const u = k / nb, y = H * 0.14 + u * H * 0.8, r = R * (1 - (y - H * 0.12) / (H * 0.95)) * 1.02 + 0.12, a = u * (big ? 34 : 14) * Math.PI;
              bulbs.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, big ? 0.22 : 0.15, big ? 0.22 : 0.15, big ? 0.22 : 0.15, BC[k % BC.length]]); }
            if (big) for (let k = 0; k < 70; k++){ const y = H * 0.16 + Math.random() * H * 0.72, r = R * (1 - (y - H * 0.12) / (H * 0.95)) * 0.97, a = Math.random() * TAU;
              T.push(paintGeo(new THREE.SphereGeometry(0.32, 8, 6).translate(x + Math.cos(a) * r, y, z + Math.sin(a) * r), pick([0xd81b3c, 0xffc21a, 0x2f6bff, 0xe8e8f0, 0xff4fa3]))); }
            stars.push([x, H * 0.97, z, Math.PI / 2, big ? 3.2 : 0.9, big ? 3.2 : 0.9, big ? 3.2 : 0.9, 0xffd23a]); starG.push([x, H * 0.97, z, 0, big ? 5 : 1.6, big ? 5 : 1.6, big ? 5 : 1.6, 0xffc040]);
            if (big) for (let k = 0; k < 12; k++){ const a = k / 12 * TAU + 0.2, r = R * 0.75 + Math.random() * 2, s = 0.7 + Math.random() * 0.6, c = pick([0xd81b3c, 0x2f6bff, 0xffc21a, 0x9dff3a, 0xff4fa3]), gx = x + Math.cos(a) * r, gz = z + Math.sin(a) * r;
              T.push(paintGeo(new THREE.BoxGeometry(s, s, s).translate(gx, s / 2, gz), c), paintGeo(new THREE.BoxGeometry(s + 0.02, s + 0.02, 0.14).translate(gx, s / 2, gz), 0xfff6e0), paintGeo(new THREE.BoxGeometry(0.14, s + 0.02, s + 0.02).translate(gx, s / 2, gz), 0xfff6e0)); }
          };
          tree(XT.x, XT.z, 24, true);
          let nt = 0; for (const p of parks){ if (p === stationPark || nt >= 12 || hash3(p.i, p.j, 31) > 0.5) continue; tree(p.x0 + 5, p.z0 + 5, 6.5, false); nt++; }
          const tm = add(new THREE.Mesh(mergeColored(T), new THREE.MeshLambertMaterial({ vertexColors: true }))); tm.castShadow = GFX_HIGH; tm.frustumCulled = false;
          const CH = { x: 362.75, z: -997.25 }, line = (x0, y0, z0, x1, y1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 0.8)); for (let k = 0; k <= n; k++){ const u = k / n; bulbs.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, 0, 0.17, 0.17, 0.17, k % 2 ? 0xfff2c0 : 0xffd23a]); } };
          { const { x: cx, z: cz } = CH, X0 = cx - 9.15, X1 = cx + 9.15, Z0 = cz - 16.15, Z1 = cz + 12; line(X0, 11.1, Z0, X0, 11.1, Z1); line(X1, 11.1, Z0, X1, 11.1, Z1); line(X0, 11.1, Z0, X1, 11.1, Z0); line(X0, 11.1, Z0, cx, 16, Z0); line(X1, 11.1, Z0, cx, 16, Z0); line(cx, 16, Z0, cx, 16, Z1);
            for (const [x, z] of [[cx - 4.65, cz + 21.15], [cx + 4.65, cz + 21.15], [cx - 4.65, cz + 12], [cx + 4.65, cz + 12]]){ line(x, 0.5, z, x, 24.1, z); line(x, 24.1, z, cx, 33, cz + 16.5); }
            line(cx - 4.65, 24.1, cz + 21.15, cx + 4.65, 24.1, cz + 21.15); line(cx - 4.65, 24.1, cz + 12, cx + 4.65, 24.1, cz + 12); line(cx - 4.65, 24.1, cz + 12, cx - 4.65, 24.1, cz + 21.15); line(cx + 4.65, 24.1, cz + 12, cx + 4.65, 24.1, cz + 21.15);
            stars.push([cx, 36, cz + 16.5, Math.PI / 2, 1.8, 1.8, 1.8, 0xfff2d0]); starG.push([cx, 36, cz + 16.5, 0, 3, 3, 3, 0xfff2d0]); }
          add(kolamMesh(deco));
          add(inst(starGeo, glowLambert(K.glowU, { side: THREE.DoubleSide }), stars)); halo('halo', starG); halo('twinkle', bulbs);
          K.tree = true; K.fwRate = 0.04;
        },
        newyear(){
          const bulbs = [], BC = [0xffd23a, 0xfff2d0, 0x5ef2ff, 0xffd23a, 0xff4fa3];
          for (const f of F) if (f.r > 0.45 && f.r < 0.85) for (let u = 0.4; u < f.len - 0.4; u += HQ ? 0.7 : 1.0){ const sag = 0.5 * Math.sin(Math.PI * ((u % 4) / 4)), q = P(f, u, 0.22, f.h - 0.35 - sag); bulbs.push([q[0], q[1], q[2], 0, 0.19, 0.19, 0.19, BC[(u * 1.43 | 0) % BC.length]]); }
          halo('twinkle', bulbs);
          // a glowing sign on Marina Beach, facing the city
          const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
          g.fillStyle = 'rgba(20,10,40,.92)'; g.fillRect(8, 16, 1008, 224); g.strokeStyle = '#ffd23a'; g.lineWidth = 8; g.strokeRect(8, 16, 1008, 224);
          g.font = '700 150px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#5ef2ff'; g.shadowBlur = 28; g.fillStyle = '#fff8e0'; g.fillText('HAPPY NEW YEAR ' + nyYear(), 512, 134);
          const sm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }), sign = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 10), sm)); sign.position.set(556, 16, 40); sign.rotation.y = -Math.PI / 2; K.sign = sm;
          const legs = add(new THREE.Mesh(mergeGeos([new THREE.BoxGeometry(0.5, 11, 0.5).translate(556.6, 5.5, 22), new THREE.BoxGeometry(0.5, 11, 0.5).translate(556.6, 5.5, 58)]), new THREE.MeshLambertMaterial({ color: 0x2a2440 }))); legs.castShadow = GFX_HIGH;
          K.fwRate = 0.12;
        },
        golu(){
          const deco = [], golu = [], cups = [], fl = [], bulbs = [], BC = [0xffd23a, 0xfff2d0, 0xffb060];
          for (const f of F){
            if (f.r < 0.1){ const q = P(f, f.len / 2 - 3.2, 0.8, 0); golu.push([q[0], 0, q[2], f.ry, 1.1]); K.spots.push({ x: q[0] + f.nx * 3.5, z: q[2] + f.nz * 3.5 }); }
            if (f.r < 0.5){ const p = P(f, f.len / 2, 1.35, 0); deco.push([p[0], p[2], 2.0, f.ry, f.r < 0.3 ? 7 : 3]);
              for (let k = 0; k < 8; k++){ const a = k / 8 * TAU, x = p[0] + Math.cos(a) * 1.2, z = p[2] + Math.sin(a) * 1.2; cups.push([x, 0.02, z, 0, 1.9]); fl.push([x, 0.16, z, 0, 0.26, 0.26, 0.26, 0xffa040]); } }
            if (f.r > 0.72) for (let u = 0.4; u < f.len - 0.4; u += HQ ? 0.8 : 1.2){ const q = P(f, u, 0.22, f.h - 0.35 - 0.4 * Math.sin(Math.PI * ((u % 4) / 4))); bulbs.push([q[0], q[1], q[2], 0, 0.15, 0.15, 0.15, BC[(u * 1.43 | 0) % 3]]); }
          }
          add(kolamMesh(deco)); add(inst(goluGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), golu));
          const cm = add(inst(cupGeo, new THREE.MeshLambertMaterial({ color: 0xb4532a }), cups)); refl.hide.push(cm); halo('flame', fl); halo('twinkle', bulbs);
          K.fwRate = 0.06;
        },
        vinayaka(){
          const deco = [], pand = [], bulbs = [], BC = [0xff3048, 0x3dff7a, 0xffd23a, 0x4fa8ff, 0xff4fa3];
          for (const f of F){
            if (f.r < 0.35){ const p = P(f, f.len / 2, 1.35, 0); deco.push([p[0], p[2], 2.0, f.ry, f.r < 0.15 ? 7 : 2]); }
            if (f.r > 0.78) for (let u = 0.4; u < f.len - 0.4; u += HQ ? 0.8 : 1.2){ const q = P(f, u, 0.22, f.h - 0.35 - 0.4 * Math.sin(Math.PI * ((u % 4) / 4))); bulbs.push([q[0], q[1], q[2], 0, 0.19, 0.19, 0.19, BC[(u * 1.43 | 0) % BC.length]]); }
          }
          for (const p of parks){ if (p === stationPark || pand.length >= 12) continue; const x = p.x0 + 7, z = p.z0 + p.S / 2; pand.push([x, 0, z, 0, 1]); K.spots.push({ x: x - 9, z });
            for (let k = 0; k <= 16; k++){ const u = k / 16, lz = -3.2 + u * 6.4, ly = 4.6 + Math.sin(u * Math.PI) * 1.1; bulbs.push([x - 3.25, ly, z + lz, 0, 0.17, 0.17, 0.17, BC[k % BC.length]]); }
            for (let k = 0; k <= 8; k++) for (const sz of [-3.2, 3.2]) bulbs.push([x - 3.25, 0.6 + k * 0.45, z + sz, 0, 0.16, 0.16, 0.16, BC[(k + 2) % BC.length]]); }
          add(kolamMesh(deco)); add(inst(pandalGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), pand)); halo('twinkle', bulbs);
          K.fwRate = 0;
        },
      };
      BUILD[id]();
      return K;
    }
    // Golu: five steps covered in red cloth, crowded with little dolls
    function goluGeo(){
      const L = [], b = (w, h, d, x, y, z, c) => L.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      for (let k = 0; k < 5; k++){ b(2.2, 0.3, 0.36, 0, 0.15 + k * 0.3, -k * 0.36, 0xb91c1c); b(2.22, 0.04, 0.38, 0, 0.31 + k * 0.3, -k * 0.36, 0xfacc15);
        for (let d = 0; d < 6; d++){ const x = -0.9 + d * 0.36, y = 0.33 + k * 0.3, z = -k * 0.36, c = [0xff4fa3, 0x2f6bff, 0xffc21a, 0x16a34a, 0x9333ea, 0xf97316][(d + k) % 6];
          L.push(paintGeo(new THREE.CylinderGeometry(0.05, 0.09, 0.2, 5, 1, true).translate(x, y + 0.1, z), c), paintGeo(new THREE.OctahedronGeometry(0.06).translate(x, y + 0.25, z), 0xd9a07a), paintGeo(new THREE.BoxGeometry(0.09, 0.04, 0.09).translate(x, y + 0.3, z), 0x1a1018)); } }
      b(2.4, 1.9, 0.06, 0, 0.95, -1.75, 0xfde68a);
      return mergeColored(L);
    }
    // a festival pandal: bamboo poles, a striped cloth roof, a marigold garland and a little stage (it faces -x)
    function pandalGeo(){
      const L = [], b = (w, h, d, x, y, z, c) => L.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      for (const x of [-3.2, 3.2]) for (const z of [-3.2, 3.2]) L.push(paintGeo(new THREE.CylinderGeometry(0.09, 0.1, 4.5, 6).translate(x, 2.25, z), 0xc8a060));
      const C = [0xff3b6b, 0xffd23a, 0x22c55e, 0xff8a3a, 0x4fa8ff, 0xffffff];
      for (let k = 0; k < 4; k++){ const g = new THREE.ConeGeometry(4.8, 2.2, 1, 1, true, k * Math.PI / 2 + Math.PI / 4, Math.PI / 2); g.translate(0, 5.6, 0); L.push(paintGeo(g, C[k])); }
      b(0.1, 0.8, 6.6, -3.25, 4.1, 0, 0xff8a3a); b(6.6, 0.8, 0.1, 0, 4.1, 3.25, 0xff3b6b); b(6.6, 0.8, 0.1, 0, 4.1, -3.25, 0xff3b6b);
      for (let k = 0; k < 18; k++) L.push(paintGeo(new THREE.SphereGeometry(0.13, 6, 4).translate(-3.32, 3.6 - Math.sin(k / 17 * Math.PI) * 0.4, -3.1 + k * 6.2 / 17), k % 2 ? 0xff8a00 : 0xfacc15));
      b(4.4, 0.5, 4.4, 0.4, 0.25, 0, 0x7a1f3a); b(4.5, 0.06, 4.5, 0.4, 0.52, 0, 0xfacc15); b(0.15, 3, 5, 2.9, 2.0, 0, 0xfde68a);
      for (let k = 0; k < 5; k++) L.push(paintGeo(new THREE.SphereGeometry(0.45 - k * 0.04, 10, 8).translate(2.2, 1.0 + k * 0.5, -1.6 + k * 0.8), [0xff4fa3, 0xffd23a, 0x22c55e, 0x4fa8ff, 0xff8a3a][k]));
      return mergeColored(L);
    }
    const XT = { x: 532, z: -40 }, HUB = { x: 508, z: -70 };

    /* ---------- fireworks: every spark is worked out on the GPU from its launch time, so a burst costs nothing per frame ---------- */
    const FW = (() => {
      const N = HQ ? 6000 : 2600;
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4), D = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) A[i * 4 + 3] = -1e6;
      const mk = a => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage), aA = mk(A), aB = mk(B), aC = mk(C), aD = mk(D);
      g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.setAttribute('aC', aC); g.setAttribute('aD', aD); g.instanceCount = N;
      const U = { uT: { value: 0 }, uK: { value: 1 } };
      const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 aA, aB, aC, aD; uniform float uT, uK; varying vec2 vUv; varying vec3 vC;
        void main(){
          float age = uT - aA.w; vUv = position.xy;
          if (age < 0.0 || age > aB.w){ vC = vec3(0.0); gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          float k = aD.y, f = age / aB.w;
          vec3 p = aA.xyz + aB.xyz * (k > 0.001 ? (1.0 - exp(-k * age)) / k : age);
          p.y -= 4.9 * aD.x * age * age;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          mv.xy += position.xy * aC.w * (1.0 - 0.45 * f);
          float a = (1.0 - f) * (1.0 - f);
          if (aD.z > 0.0) a *= 0.25 + 0.75 * step(0.5, fract(sin(aD.w * 91.7 + floor(uT * 22.0) * 1.37) * 4375.85));
          vC = aC.rgb * a * uK; gl_Position = projectionMatrix * mv;
        }`,
        fragmentShader: `varying vec2 vUv; varying vec3 vC; void main(){ float r2 = dot(vUv, vUv); if (r2 > 1.0) discard; gl_FragColor = vec4(vC * (exp(-r2 * 5.0) + (1.0 - smoothstep(0.0, 0.35, sqrt(r2))) * 0.9), 1.0); }` });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; scene.add(mesh);
      let idx = 0, lo = N, hi = -1, until = 0;
      function put(x, y, z, t0, vx, vy, vz, life, r, gg, b, size, grav, drag, flick){
        const i = idx; idx = (idx + 1) % N; const o = i * 4;
        A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = t0; B[o] = vx; B[o + 1] = vy; B[o + 2] = vz; B[o + 3] = life;
        C[o] = r; C[o + 1] = gg; C[o + 2] = b; C[o + 3] = size; D[o] = grav; D[o + 1] = drag; D[o + 2] = flick; D[o + 3] = Math.random() * 100;
        if (i < lo) lo = i; if (i > hi) hi = i; if (t0 + life > until) until = t0 + life;
      }
      function flush(){
        U.uT.value = game.time; mesh.visible = game.time < until;
        if (hi < 0) return;
        for (const a of [aA, aB, aC, aD]){ a.clearUpdateRanges(); a.addUpdateRange(lo * 4, (hi - lo + 1) * 4); a.needsUpdate = true; }
        lo = N; hi = -1;
      }
      const PAL = [[1, 0.28, 0.6], [0.3, 0.92, 1], [1, 0.72, 0.2], [0.45, 1, 0.3], [0.68, 0.45, 1], [1, 0.25, 0.18], [1, 0.95, 0.85]];
      const _r = new THREE.Vector3(), _u = new THREE.Vector3();
      function burst(x, y, z, t0, type, big){
        const c1 = pick(PAL), c2 = pick(PAL), I = 2.6, n = Math.round((type === 'willow' ? 140 : type === 'ring' ? 80 : 120) * (HQ ? 1 : 0.6) * (big ? 1.4 : 1));
        put(x, y, z, t0, 0, 0, 0, 0.16, 0.8 * I, 0.7 * I, 0.55 * I, big ? 11 : 8, 0, 0, 0);
        if (type === 'heart'){ camera.getWorldDirection(_u); _r.set(-_u.z, 0, _u.x).normalize(); }
        const tilt = Math.random() * Math.PI, ta = Math.random() * TAU;
        for (let i = 0; i < n; i++){
          let dx, dy, dz, sp = rnd(28, 38) * (big ? 1.25 : 1), life = rnd(1.6, 2.4), grav = 0.3, drag = 1.0, flick = type === 'crackle' ? 1 : 0, c = (type === 'double' && i % 2) ? c2 : c1;
          if (type === 'ring'){ const a = i / n * TAU; dx = Math.cos(a); dy = Math.sin(a) * Math.cos(tilt); dz = Math.sin(a) * Math.sin(tilt); const ca = Math.cos(ta), sa = Math.sin(ta), ex = dx * ca - dz * sa; dz = dx * sa + dz * ca; dx = ex; sp = 34 * (big ? 1.25 : 1); }
          else if (type === 'heart'){ const a = i / n * TAU, hx = 16 * Math.pow(Math.sin(a), 3), hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); dx = _r.x * hx / 17; dz = _r.z * hx / 17; dy = hy / 17; sp = 40; drag = 1.5; grav = 0.15; c = [1, 0.3, 0.55]; }
          else { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u); dx = s * Math.cos(a); dy = u; dz = s * Math.sin(a); }
          if (type === 'willow'){ sp = rnd(18, 24); life = rnd(3, 4); grav = 0.55; drag = 1.5; c = [1, 0.7, 0.3]; flick = 1; }
          if (type === 'crackle') c = [1, 0.9, 0.6];
          const sz = rnd(1.5, 2.1) * (big ? 1.3 : 1);
          put(x, y, z, t0, dx * sp, dy * sp, dz * sp, life, c[0] * I, c[1] * I, c[2] * I, sz, grav, drag, flick);
          if (i % 3 === 0 && type !== 'willow') put(x, y, z, t0 + 0.05, dx * sp * 0.92, dy * sp * 0.92, dz * sp * 0.92, life * 0.8, c[0] * I * 0.5, c[1] * I * 0.5, c[2] * I * 0.5, sz * 0.6, grav * 1.4, drag, 1);
        }
      }
      // a rocket: a bright head that climbs with a sparkly trail, then bursts
      function launch(x, z, h, type, delay, big){
        const t0 = game.time + (delay || 0), y0 = 1.5, asc = 1.1 + h / 120, wx = rnd(-4, 4), wz = rnd(-4, 4), I = 2.2;
        put(x, y0, z, t0, wx / asc, (h - y0) / asc, wz / asc, asc, 1.3 * I, 1.0 * I, 0.6 * I, 0.8, 0, 0, 0);
        for (let k = 0; k < 16; k++){ const u = k / 16; put(x + wx * u, y0 + (h - y0) * u, z + wz * u, t0 + u * asc, rnd(-0.6, 0.6), rnd(-2, -0.5), rnd(-0.6, 0.6), 0.55, 1 * I, 0.6 * I, 0.25 * I, 0.5, 0.3, 1.2, 1); }
        burst(x + wx, h, z + wz, t0 + asc, type || pick(['peony', 'peony', 'double', 'ring', 'willow', 'crackle']), big);
        sound('launch', x, 0, z, delay || 0, asc); sound('boom', x + wx, h, z + wz, (delay || 0) + asc, 0, big); if (type === 'crackle' || type === 'willow') sound('crackle', x, h, z, (delay || 0) + asc + 0.5);
      }
      // sparkler and flower-pot sparks (CPU picks them, the GPU flies them)
      function spark(x, y, z, n, up){
        for (let k = 0; k < n; k++){ const a = Math.random() * TAU, s = up ? rnd(0.3, 1.4) : rnd(1, 3.2);
          put(x, y, z, game.time, Math.cos(a) * s, up ? rnd(5, 9) : rnd(-1, 2.5), Math.sin(a) * s, up ? rnd(0.7, 1.1) : rnd(0.25, 0.45), 3, 2.4, 1.2, up ? 0.09 : 0.06, up ? 1 : 0.5, up ? 0.4 : 1.6, 1); }
      }
      // sounds: a whoosh going up, a deep boom a moment later (sound is slower than light), a crackle for the sparkly ones
      let crk = null, booms = [];
      function sound(kind, x, y, z, delay, dur, big){
        if (!game.actx || game.muted || game.inSpace) return;
        const cp = camera.position, d = Math.hypot(x - cp.x, y - cp.y, z - cp.z), att = Math.pow(clamp(1 - d / 1200, 0, 1), 1.3) * (big ? 1.4 : 1); if (att < 0.03) return;
        const now = game.actx.currentTime, t = now + delay + (kind === 'launch' ? 0 : d / 340);
        if (kind === 'boom'){ booms = booms.filter(b => b > now - 0.6); if (booms.length > 4) return; booms.push(t); }
        const out = game.actx.createGain(); toBus(out, 0.35);
        const src = game.actx.createBufferSource(), f = game.actx.createBiquadFilter();
        if (kind === 'crackle'){
          if (!crk){ const sr = game.actx.sampleRate; crk = game.actx.createBuffer(1, Math.floor(sr * 1.6), sr); const ch = crk.getChannelData(0); for (let k = 0; k < 340; k++){ const p = Math.floor(Math.random() * (ch.length - 200)), a = 0.3 + Math.random() * 0.7; for (let j = 0; j < 120; j++) ch[p + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 18); } }
          src.buffer = crk; f.type = 'highpass'; f.frequency.value = 1800; out.gain.value = 0.22 * att;
        } else {
          src.buffer = noiseBuffer();
          if (kind === 'launch'){ f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3200, t + dur); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.05 * att, t + 0.15); out.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
          else { f.type = 'lowpass'; f.frequency.value = 320; out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.75 * att, t + 0.01); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
            const o = game.actx.createOscillator(), og = game.actx.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.4); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.5 * att, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.7); }
        }
        src.connect(f); f.connect(out); const len = kind === 'crackle' ? 1.6 : kind === 'launch' ? dur + 0.05 : 1.6;
        src.start(t, kind === 'crackle' ? 0 : Math.random() * 0.3, len); src.stop(t + len + 0.05);
      }
      return { launch, burst, spark, flush, mesh, U };
    })();
    // fireworks somewhere around you, mostly in front of the camera
    function randomFirework(big){
      const f = focus(); if (!f) return; camera.getWorldDirection(V); const ca = Math.atan2(V.x, V.z) + rnd(-1.1, 1.1), d = rnd(160, 480);
      const x = clamp(f.x + Math.sin(ca) * d, -480, 600), z = clamp(f.z + Math.cos(ca) * d, -480, 480);
      FW.launch(x, z, rnd(80, 160), null, 0, big);
    }

    /* ---------- Pongal: kites over the rooftops and decorated cows strolling the pavements ---------- */
    const kiteGeo = (() => { const L = [], tri = (a, b, c, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); L.push(paintGeo(g, col)); };
      const T = [0, 0.75, 0], Bm = [0, -0.9, 0], Lf = [-0.6, 0, 0], Rt = [0.6, 0, 0], M = [0, 0, 0];
      tri(T, Lf, M, 0xffffff); tri(T, M, Rt, 0xd8d8d8); tri(Lf, Bm, M, 0xd8d8d8); tri(M, Bm, Rt, 0xffffff);
      L.push(paintGeo(new THREE.BoxGeometry(0.03, 1.65, 0.03).translate(0, -0.07, 0.01), 0x6a4a2a), paintGeo(new THREE.BoxGeometry(1.2, 0.03, 0.03).translate(0, 0, 0.01), 0x6a4a2a));
      for (let k = 0; k < 5; k++){ L.push(paintGeo(new THREE.BoxGeometry(0.02, 0.4, 0.01).translate(Math.sin(k) * 0.1, -1.1 - k * 0.4, 0), 0xffffff), paintGeo(new THREE.BoxGeometry(0.22, 0.08, 0.01).translate(Math.sin(k) * 0.1, -1.25 - k * 0.4, 0), 0xffe0a0)); }
      return mergeColored(L); })();
    const KITE = { im: null, lines: null, list: [], n: HQ ? 30 : 16 };
    function kitesInit(G){
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      KITE.im = inst(kiteGeo, mat, Array.from({ length: KITE.n }, () => [0, -50, 0, 0, 1, 1, 1, pick([0xff4fa3, 0xffd23a, 0x5ef2ff, 0x9dff3a, 0xff6a2a, 0xc77dff, 0xff3048])])); G.add(KITE.im);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(KITE.n * 6), 3).setUsage(THREE.DynamicDrawUsage));
      KITE.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })); KITE.lines.frustumCulled = false; G.add(KITE.lines);
      for (let i = 0; i < KITE.n; i++) KITE.list.push({ on: false, ph: Math.random() * 10 });
    }
    function kitesUpdate(dt, f){
      const wx = game.WX.wx || -0.5, wz = game.WX.wz || 0.5, wl = Math.hypot(wx, wz) || 1, ux = wx / wl, uz = wz / wl, pa = KITE.lines.geometry.attributes.position.array;
      KITE.list.forEach((K, i) => {
        if (!K.on || Math.hypot(K.ax - f.x, K.az - f.z) > 300){
          K.on = false; for (let t = 0; t < 8; t++){ const x = f.x + rnd(-240, 240), z = f.z + rnd(-240, 240); if (Math.abs(x) > 470 || Math.abs(z) > 470) continue; const ii = Math.floor((x + 480) / 80), jj = Math.floor((z + 480) / 80); const L = grid[ii] && grid[ii][jj]; const b = L && L.length && pick(L); if (!b) continue;
            K.ax = (b.x0 + b.x1) / 2; K.az = (b.z0 + b.z1) / 2; K.ay = b.h + 1.2; K.len = rnd(18, 34); K.h = rnd(9, 24); K.on = true; break; }
          if (!K.on){ KITE.im.setMatrixAt(i, M4.makeTranslation(0, -60, 0)); return; }
        }
        const s1 = Math.sin(game.time * 0.8 + K.ph), s2 = Math.sin(game.time * 1.3 + K.ph * 1.7);
        const x = K.ax + ux * K.len + uz * s1 * 4, z = K.az + uz * K.len - ux * s1 * 4, y = K.ay + K.h + s2 * 2.5;
        EU.set(-0.5 + s2 * 0.15, Math.atan2(ux, uz) + Math.PI, s1 * 0.4); Q.setFromEuler(EU); M4.compose(V.set(x, y, z), Q, S3.set(2.6, 2.6, 2.6)); KITE.im.setMatrixAt(i, M4);
        pa.set([K.ax, K.ay, K.az, x, y - 0.4, z], i * 6);
      });
      KITE.im.instanceMatrix.needsUpdate = true; KITE.lines.geometry.attributes.position.needsUpdate = true;
    }
    const cowGeo = (() => {
      const L = [], legF = [], b = (w, h, d, x, y, z, c, leg) => { L.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)); legF.push(leg || 0); };
      const g2 = (geo, c) => { L.push(paintGeo(geo, c)); legF.push(0); };
      g2(new THREE.CylinderGeometry(0.4, 0.38, 1.6, 10).rotateX(Math.PI / 2).scale(0.92, 0.95, 1).translate(0, 1.08, 0), 0xf4efe6); g2(new THREE.SphereGeometry(0.4, 10, 8).scale(0.92, 0.95, 0.5).translate(0, 1.08, -0.8), 0xf4efe6); g2(new THREE.SphereGeometry(0.26, 8, 6).scale(1, 0.8, 1.1).translate(0, 1.45, 0.45), 0xf4efe6); b(0.3, 0.2, 0.6, 0.37, 1.2, -0.2, 0x8a5a3a); b(0.02, 0.3, 0.4, -0.37, 1.0, 0.3, 0x8a5a3a);
      b(0.4, 0.42, 0.55, 0, 1.42, 0.98, 0xf4efe6); b(0.34, 0.2, 0.16, 0, 1.3, 1.3, 0xd9a0a0); b(0.42, 0.12, 0.12, 0, 1.6, 0.95, 0xf4efe6);
      for (const sx of [-1, 1]){ g2(new THREE.ConeGeometry(0.06, 0.4, 6).rotateZ(-sx * 0.5).translate(sx * 0.24, 1.82, 0.9), sx > 0 ? 0x2f6bff : 0xff3048); b(0.18, 0.08, 0.1, sx * 0.3, 1.52, 0.92, 0xe8d8c8); }
      for (const [x, z, s] of [[-0.22, 0.55, 1], [0.22, 0.55, -1], [-0.22, -0.55, -1], [0.22, -0.55, 1]]) b(0.15, 0.76, 0.15, x, 0.38, z, 0xf4efe6, s);
      for (const [x, z] of [[-0.22, 0.55], [0.22, 0.55], [-0.22, -0.55], [0.22, -0.55]]){ L.push(paintGeo(new THREE.BoxGeometry(0.17, 0.08, 0.17).translate(x, 0.04, z), 0x3a2a20)); legF.push(z > 0 ? (x < 0 ? 1 : -1) : (x < 0 ? -1 : 1)); }
      b(0.76, 0.05, 0.9, 0, 1.46, -0.05, 0xc026d3); b(0.78, 0.25, 0.04, 0, 1.36, -0.5, 0xfacc15); b(0.78, 0.25, 0.04, 0, 1.36, 0.4, 0xfacc15); b(0.8, 0.4, 0.02, 0, 1.25, -0.05, 0xc026d3);
      for (let k = 0; k < 10; k++){ const a = k / 9 * Math.PI; g2(new THREE.SphereGeometry(0.07, 5, 4).translate(Math.cos(a) * 0.26, 1.2 - Math.sin(a) * 0.22, 0.75), k % 2 ? 0xff8a00 : 0xfacc15); }
      g2(new THREE.SphereGeometry(0.07, 6, 5).translate(0, 1.08, 0.82), 0xffc21a); b(0.05, 0.6, 0.05, 0, 0.95, -0.8, 0xf4efe6);
      const geo = mergeColored(L), n = geo.attributes.position.count, leg = new Float32Array(n); let o = 0; L.forEach((g, i) => { const c = g.attributes.position.count; leg.fill(legF[i], o, o + c); o += c; });
      geo.setAttribute('aLeg', new THREE.BufferAttribute(leg, 1)); return geo;
    })();
    const COW = { im: null, U: { value: 0 }, list: [], mooT: 6 };
    function cowsInit(G){
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      mat.onBeforeCompile = sh => { sh.uniforms.uT = COW.U; sh.vertexShader = 'attribute float aLeg;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aLeg != 0.0){ float ph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 1.3; transformed.z += (0.78 - position.y) * sin(uT * 5.0 + ph) * 0.4 * aLeg; }'); };
      mat.customProgramCacheKey = () => 'abCow';
      COW.im = inst(cowGeo, mat, Array.from({ length: 6 }, () => [0, -50, 0])); COW.im.castShadow = GFX_HIGH; G.add(COW.im);
      for (let i = 0; i < 6; i++) COW.list.push({ on: false, x: 0, z: 0, s: 0, lane: 0, axis: 'z', dir: 1 });
    }
    function cowPlace(C, f){
      for (let k = 0; k < 20; k++){ const alongZ = Math.random() < .5, c = nearestRoad((alongZ ? f.x : f.z) + rnd(-200, 200)); C.axis = alongZ ? 'z' : 'x'; C.lane = c + (Math.random() < .5 ? -10.7 : 10.7); C.s = (alongZ ? f.z : f.x) + rnd(-170, 170); C.dir = Math.random() < .5 ? 1 : -1;
        const x = alongZ ? C.lane : C.s, z = alongZ ? C.s : C.lane, d = Math.hypot(x - f.x, z - f.z);
        if (Math.abs(C.s) < 470 && d > 30 && d < 180 && !seenByCam(x, z)){ C.x = x; C.z = z; C.on = true; return; } }
      C.on = false;
    }
    function cowsUpdate(dt, f){
      COW.U.value = game.time;
      COW.list.forEach((C, i) => {
        if (!C.on || Math.hypot(C.x - f.x, C.z - f.z) > 220) cowPlace(C, f);
        if (!C.on){ COW.im.setMatrixAt(i, M4.makeTranslation(0, -60, 0)); return; }
        C.s += C.dir * 0.8 * dt; if (Math.abs(C.s) > 478) C.dir *= -1;
        const tx = C.axis === 'z' ? C.lane : C.s, tz = C.axis === 'z' ? C.s : C.lane; C.x += (tx - C.x) * Math.min(1, dt * 2); C.z += (tz - C.z) * Math.min(1, dt * 2);
        const h = C.axis === 'z' ? (C.dir > 0 ? 0 : Math.PI) : (C.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        Q.setFromAxisAngle(YA, h + Math.sin(game.time * 0.7 + i) * 0.06); M4.compose(V.set(C.x, Math.abs(Math.sin(game.time * 5 + i)) * 0.03, C.z), Q, S3.set(1, 1, 1)); COW.im.setMatrixAt(i, M4);
        // a cow on the road: everybody waits (cows always have right of way)
        if (Math.abs(C.s - nearestRoad(C.s)) < 9.6) block(C.axis === 'z' ? 'x' : 'z', nearestRoad(C.s), C.axis === 'z' ? C.x : C.z, 1.6);
        if (Math.hypot(C.x - f.x, C.z - f.z) < 22 && (COW.mooT -= dt) <= 0){ COW.mooT = 7 + Math.random() * 9; moo(); }
      });
      COW.im.instanceMatrix.needsUpdate = true;
    }
    function moo(){
      if (!game.actx || game.muted) return; const t = game.actx.currentTime + 0.02, o = game.actx.createOscillator(), fl = game.actx.createBiquadFilter(), g = game.actx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(165, t + 0.3); o.frequency.linearRampToValueAtTime(115, t + 1.2);
      fl.type = 'lowpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(900, t + 0.4); fl.frequency.linearRampToValueAtTime(350, t + 1.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(fl); fl.connect(g); toBus(g, 0.2); o.start(t); o.stop(t + 1.4);
    }
    COLLIDE_FNS.push((c, r) => {
      if (!COW.im || !COW.im.parent || !COW.im.parent.visible || c.y > 2) return 0; let hit = 0;
      for (const C of COW.list){ if (!C.on) continue; const dx = c.x - C.x, dz = c.z - C.z, d = Math.hypot(dx, dz), m = r * 0.5 + 0.7; if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = C.x + nx * m; c.z = C.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); } }
      // the giant Christmas tree
      if (KITS.christmas && KITS.christmas.G.visible){ const dx = c.x - XT.x, dz = c.z - XT.z, d = Math.hypot(dx, dz), m = r * 0.55 + 7.2; if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = XT.x + nx * m; c.z = XT.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); } }
      return hit;
    });
    // the beach things (umbrellas, boats) under the giant tree are put away while it stands, and put back after
    const beachSaved = [];
    function clearTreeSpot(on){
      if (on && !beachSaved.length){
        for (const im of scene.children) if (im.isInstancedMesh && !im.userData.dynamic && !im.userData.crowd){ let ch = false; for (let i = 0; i < im.count; i++){ im.getMatrixAt(i, M4); V.setFromMatrixPosition(M4); if (Math.hypot(V.x - XT.x, V.z - XT.z) < 10 && V.y < 3){ beachSaved.push([im, i, M4.clone()]); im.setMatrixAt(i, M4.makeScale(0, 0, 0)); ch = true; } } if (ch) im.instanceMatrix.needsUpdate = true; }
      } else if (!on && beachSaved.length){ for (const [im, i, m] of beachSaved){ im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } beachSaved.length = 0; }
    }

    /* ---------- which festival is on, and switching the city's look ---------- */
    let active = null, K = null;
    function apply(){
      const want = cur();
      if (want === active) return;
      if (K) K.G.visible = false;
      active = want; K = null;
      if (active){
        K = KITS[active] || (KITS[active] = makeKit(active));
        if (K.kites && !KITE.im) kitesInit(K.G); if (K.cows && !COW.im) cowsInit(K.G);
        K.G.visible = true;
      }
      clearTreeSpot(active === 'christmas');
      if (EV && EV.fest !== active) evEnd(false, true);
      hubBeacon(); tag(); newsCard(); label();
      if (active && game.state === 'play' && game.mode === 'free') banner(INFO[active].hi, INFO[active].sub, INFO[active].col);
    }
    const beacons = {};
    function hubBeacon(){
      for (const k in beacons) beacons[k].visible = false;
      if (!active) return;
      const b = beacons[active] || (beacons[active] = makeBeacon(INFO[active].hex, INFO[active].name.toUpperCase().replace("'S EVE", '')));
      b.position.set(HUB.x, 0, HUB.z); b.userData.label.position.y = 11; b.visible = true;
    }
    function tag(){ const t = $('abFestTag'); if (!t) return; t.hidden = !active; if (active){ t.textContent = '✦ ' + INFO[active].tag; t.style.color = INFO[active].col; } }
    function label(){ const b = $('abFestBtn'); if (!b) return; b.textContent = 'Festival: ' + OPT_NAME[setting] + (setting === 'auto' ? (realF ? ' (' + OPT_NAME[realF] + ')' : ' (none today)') : ''); }
    function setFestival(v){ setting = OPTS.includes(v) ? v : 'auto'; store.set('roadRiot.festival', setting); realF = realFestival(); apply(); label(); }

    /* ---------- festival events at the stall on Marina Beach ---------- */
    const tStars = (E, a, b) => 1 + (E.t <= E.def.time * a ? 1 : 0) + (E.t <= E.def.time * b ? 1 : 0);
    const EVENTS = {
      diwali: [{ id: 'light', name: 'Light the City', desc: 'Drive to 10 giant lamps and light every one', time: 240, pay: 40000, xp: 400, kind: 'visit', n: 10, night: true, what: 'Lamps lit' },
        { id: 'dshow', name: 'Fireworks Drift Show', desc: 'Drift! Every 600 points fires a rocket. Score 6,000', time: 60, pay: 30000, xp: 300, kind: 'drift', night: true }],
      pongal: [{ id: 'kite', name: 'Kite Chase', desc: 'A kite came loose! Stay under it for 25 seconds', time: 100, pay: 30000, xp: 300, kind: 'kite' },
        { id: 'kolam', name: 'Kolam Tour', desc: 'Visit 8 giant kolams on the streets', time: 200, pay: 25000, xp: 260, kind: 'visit', n: 8, what: 'Kolams seen' }],
      christmas: [{ id: 'gift', name: 'Gift Delivery Run', desc: 'Take 6 gifts to houses with big star lanterns', time: 200, pay: 35000, xp: 350, kind: 'visit', n: 6, night: true, what: 'Gifts delivered' },
        { id: 'xshow', name: 'Fireworks Drift Show', desc: 'Drift! Every 600 points fires a rocket. Score 6,000', time: 60, pay: 25000, xp: 260, kind: 'drift', night: true }],
      newyear: [{ id: 'count', name: 'Midnight Countdown', desc: 'Count down to the New Year and watch the show over Marina', time: 75, pay: 20270, xp: 300, kind: 'count', night: true },
        { id: 'nshow', name: 'Fireworks Drift Show', desc: 'Drift! Every 600 points fires a rocket. Score 6,000', time: 60, pay: 30000, xp: 300, kind: 'drift', night: true }],
      golu: [{ id: 'golu', name: 'Golu Visit', desc: 'Visit 9 houses to see their Golu dolls', time: 220, pay: 30000, xp: 300, kind: 'visit', n: 9, night: true, what: 'Golus seen' }],
      vinayaka: [{ id: 'pandal', name: 'Pandal Hop', desc: 'Visit 8 pandals around the city', time: 220, pay: 30000, xp: 300, kind: 'visit', n: 8, what: 'Pandals visited' }],
    };
    const SAVE = () => game.save.abFest || (game.save.abFest = { stars: {}, ny: 0 });
    let EV = null;
    const evArrow = (() => { const a = arrow.clone(); a.traverse(o => { if (o.material) o.material = new THREE.MeshBasicMaterial({ color: 0xffc14a }); }); a.visible = false; scene.add(a); return a; })();
    // markers for visit events: a gold ring and a light beam each (two draw calls for all of them)
    const MK = (() => { const mk = (geo, op) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffc14a, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }), 12); im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
      return { ring: mk(ringGeo, 0.85), beam: mk(beamGeo, 0.28) }; })();
    // the giant lamps for "Light the City"
    const BIG = (() => { const stand = mergeGeos([new THREE.CylinderGeometry(0.35, 0.6, 1.4, 10).translate(0, 0.7, 0), new THREE.CylinderGeometry(0.7, 0.4, 0.4, 10).translate(0, 1.6, 0)]);
      const s = new THREE.InstancedMesh(stand, new THREE.MeshLambertMaterial({ color: 0xc8962a }), 12), fl = glowIM('flame', Array.from({ length: 12 }, () => [0, -50, 0, 0, 0.9, 0.9, 0.9, 0xffa040]));
      s.count = 0; s.frustumCulled = false; fl.count = 0; scene.add(s, fl); return { s, fl }; })();
    function drawMarks(){
      const E = EV; let n = 0, nf = 0;
      if (E && E.spots) E.spots.forEach(p => {
        if (!p.done){ M4.makeTranslation(p.x, 0, p.z); MK.ring.setMatrixAt(n, M4); MK.beam.setMatrixAt(n, M4); n++; }
        if (E.def.id === 'light'){ BIG.s.setMatrixAt(nf, M4.makeTranslation(p.x, 0, p.z)); if (p.done){ Q.identity(); M4.compose(V.set(p.x, 2.25, p.z), Q, S3.set(0.9, 0.9, 0.9)); } else M4.makeTranslation(0, -60, 0); BIG.fl.setMatrixAt(nf, M4); nf++; }
      });
      MK.ring.count = MK.beam.count = n; MK.ring.instanceMatrix.needsUpdate = MK.beam.instanceMatrix.needsUpdate = true;
      BIG.s.count = BIG.fl.count = nf; BIG.s.instanceMatrix.needsUpdate = BIG.fl.instanceMatrix.needsUpdate = true;
    }
    function pickSpots(list, n, f){
      const out = [], L = list.filter(p => { const d = Math.hypot(p.x - f.x, p.z - f.z); return d > 60 && d < 460; }).sort(() => Math.random() - 0.5);
      for (const p of L){ if (out.length >= n) break; if (out.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 95)) out.push({ x: p.x, z: p.z }); }
      for (const p of L){ if (out.length >= n) break; if (out.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 40)) out.push({ x: p.x, z: p.z }); }
      return out;
    }
    function cornerSpots(){ const out = []; for (const a of ROADS) for (const b of ROADS){ if (Math.abs(a) > 400 || Math.abs(b) > 400) continue; for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (hash3(a, b, sx * 3 + sz) < 0.3) out.push({ x: a + sx * 11.3, z: b + sz * 11.3 }); } return out; }
    // the kite for the Kite Chase: a big one with a light beam so you can find it
    let bigKite = null;
    function kiteMesh(){ if (bigKite) return bigKite; const m = new THREE.Mesh(kiteGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0xff4fa3 })); m.scale.setScalar(4.5);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 8, 1, true).translate(0, -20, 0), new THREE.MeshBasicMaterial({ color: 0xffc14a, transparent: true, opacity: 0.3, depthWrite: false })); beam.scale.setScalar(1 / 4.5); m.add(beam);
      m.visible = false; scene.add(m); return (bigKite = m); }
    function evStart(def){
      if (EV || FX.ev || game.mission || game.mode !== 'free' || !inCar() || !active) return;
      const f = focus(), E = EV = { def, fest: active, t: 0, sum: 0, n: 0, spots: null, fired: 0 };
      if (def.night && game.darkness < 0.6){ E.prevClock = game.WX.clock; E.prevDay = game.dayT; game.WX.clock = false; game.dayT = 0.93; game.skyTimer = 0; E.forced = true; }
      if (def.kind === 'visit') E.spots = pickSpots(def.id === 'light' ? cornerSpots() : K.spots, def.n, f);
      if (def.kind === 'visit' && E.spots.length < def.n) def = E.def = Object.assign({}, def, { n: E.spots.length });
      if (def.kind === 'kite'){ const a = Math.random() * TAU; E.kx = clamp(f.x + Math.sin(a) * 60, -440, 440); E.kz = clamp(f.z + Math.cos(a) * 60, -440, 440); E.kh = Math.random() * TAU; kiteMesh().visible = true; }
      $('abBox').hidden = false; $('abbT').textContent = def.name; $('abbBar').hidden = def.kind !== 'kite';
      banner(def.name.toUpperCase(), def.desc, INFO[active].col); blip(660, .15, 'triangle'); setTimeout(() => blip(990, .2, 'triangle'), 120);
    }
    function evEnd(ok, quiet){
      const E = EV; if (!E) return; EV = null;
      if (E.forced){ game.WX.clock = E.prevClock; if (!game.WX.live || !game.WX.clock) game.dayT = E.prevDay; game.skyTimer = 0; }
      $('abBox').hidden = true; evArrow.visible = false; if (bigKite) bigKite.visible = false; drawMarks();
      if (quiet) return;
      const def = E.def;
      if (ok){
        const st = clamp(def.kind === 'drift' ? starsOf(E.sum, [6000, 10000, 15000]) : def.kind === 'count' ? 3 : tStars(E, 0.72, 0.5), 1, 3), S = SAVE(), prev = S.stars[def.id] || 0, cashW = Math.round(def.pay * (0.5 + 0.25 * (st - 1)) / 10) * 10;
        if (st > prev){ S.stars[def.id] = st; persist(); }
        addCash(cashW); addXP(def.xp * (0.6 + 0.2 * st) + (st > prev ? 100 * (st - prev) : 0), def.name);
        chainBanner(starStr(st), `${def.name} · +${fmtR(cashW)}${st > prev ? ' · NEW BEST' : ''}`); gameEvent('festival', { id: def.id, stars: st, ok: true, fest: E.fest });
        LG.HFX.sfx('cheer', 0.5); blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); setTimeout(() => blip(1760, .35, 'triangle'), 280);
        if (game.darkness > 0.4) for (let k = 0; k < 5; k++){ const f = focus(); FW.launch(f.x + rnd(-60, 60), f.z + rnd(-60, 60), rnd(50, 80), null, k * 0.35); }
      } else { banner('TIME UP!', 'Try again at the festival stall', 'var(--pink)'); blip(180, .4, 'sawtooth'); gameEvent('festival', { id: def.id, stars: 0, ok: false, fest: E.fest }); }
    }
    function evTick(dt){
      const E = EV; if (!E) return;
      if (game.mode !== 'free' || game.mission || FX.ev || game.inPlane || game.inSpace || game.inRocket || active !== E.fest){ evEnd(false, true); return; }
      E.t += dt; const def = E.def, left = def.time - E.t, f = focus(); let obj = '';
      if (E.forced) game.dayT = 0.93;
      if (def.kind === 'visit'){
        let best = null, bd = 1e9;
        for (const p of E.spots){ if (p.done) continue; const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < bd){ bd = d; best = p; }
          if (d < 10 && (f.y || 0) < 5){ p.done = true; E.n++; blip(1000 + E.n * 60, .12, 'triangle'); LG.HFX.sfx('cash', 0.35, 0.1);
            if (game.darkness > 0.4) FW.launch(p.x, p.z, rnd(45, 70), def.id === 'light' ? 'willow' : null); else FW.burst(p.x, 14, p.z, game.time, 'peony');
            if (def.id === 'gift') banner('GIFT DELIVERED!', `${E.n} of ${def.n}`, INFO.christmas.col); } }
        obj = `${def.what} ${E.n} / ${def.n}${best ? ' · ' + Math.round(bd) + ' m' : ''}`;
        if (best){ evArrow.visible = true; evArrow.position.set(f.x, (f.y || 0) + (game.onFoot ? 3 : 4.6) + Math.sin(game.time * 4) * .15, f.z); evArrow.rotation.y = Math.atan2(best.x - f.x, best.z - f.z); }
        drawMarks();
        if (E.n >= def.n){ evEnd(true); return; }
      }
      if (def.kind === 'drift'){
        if (game.drift.on && inCar()){ if (game.drift.pts > E.last) E.sum += game.drift.pts - E.last; }
        E.last = game.drift.on ? game.drift.pts : 0;
        while (E.sum >= (E.fired + 1) * 600){ E.fired++; const a = game.player.h + rnd(-0.8, 0.8), d = rnd(50, 90); FW.launch(game.player.x + Math.sin(a) * d, game.player.z + Math.cos(a) * d, rnd(45, 75), E.fired % 5 === 0 ? 'heart' : null); }
        obj = `${Math.round(E.sum).toLocaleString('en-IN')} / 6,000 drift points · ${E.fired} rockets`;
        if (left <= 0){ evEnd(E.sum >= 6000); return; }
      }
      if (def.kind === 'kite'){
        const k = kiteMesh(); E.kh += Math.sin(game.time * 0.3) * dt * 0.6;
        const nx = E.kx + Math.sin(E.kh) * 11 * dt, nz = E.kz + Math.cos(E.kh) * 11 * dt;
        if (Math.abs(nx) > 440 || Math.abs(nz) > 440) E.kh += Math.PI * 0.6; else { E.kx = nx; E.kz = nz; }
        k.position.set(E.kx, 24 + Math.sin(game.time * 1.3) * 2, E.kz); k.rotation.set(-0.4, E.kh + Math.PI, Math.sin(game.time * 1.7) * 0.3);
        const d = Math.hypot(f.x - E.kx, f.z - E.kz), under = d < 28;
        if (under) E.sum += dt;
        $('abbBar').firstChild.style.width = Math.min(100, E.sum / 25 * 100) + '%'; $('abbBar').firstChild.style.background = under ? 'var(--gold)' : (SET.cb ? 'var(--cyan)' : 'var(--mute)');
        obj = under ? `Under the kite! ${E.sum.toFixed(1)} / 25 s` : `Catch up with the kite · ${Math.round(d)} m`;
        evArrow.visible = !under; evArrow.position.set(f.x, (f.y || 0) + (game.onFoot ? 3 : 4.6) + Math.sin(game.time * 4) * .15, f.z); evArrow.rotation.y = Math.atan2(E.kx - f.x, E.kz - f.z);
        if (E.sum >= 25){ evEnd(true); return; }
      }
      if (def.kind === 'count'){
        const n = Math.ceil(10 - E.t);
        if (E.t < 10){ if (n !== E.lastN){ E.lastN = n; chainBanner(String(n), `Countdown to ${nyYear()}!`); blip(n <= 3 ? 1320 : 880, .12, 'triangle'); } obj = 'Watch the sky over Marina Beach!'; }
        else { if (!E.boom){ E.boom = true; chainBanner('HAPPY NEW YEAR!', String(nyYear()) + ' is here!'); LG.HFX.sfx('cheer', 0.7); show(55); } obj = 'Happy New Year! Enjoy the show'; }
        if (E.t > 60){ evEnd(Math.hypot(f.x - 560, f.z) < 900); return; }
      }
      $('abbO').textContent = obj; $('abbTime').textContent = fmt(Math.max(0, left)); $('abbTime').classList.toggle('low', left < 10);
      if (left <= 0) evEnd(false);
    }
    // the big show over Marina Beach
    let SHOW = 0;
    function show(sec){ SHOW = Math.max(SHOW, sec); }
    function showTick(dt){
      if (SHOW <= 0) return; SHOW -= dt;
      const rate = SHOW > 8 ? 3.2 : 7;   // a big finale at the end
      if (Math.random() < dt * rate * (HQ ? 1 : 0.6)) FW.launch(rnd(560, 640), rnd(-160, 160), rnd(70, 150), pick(['peony', 'double', 'ring', 'willow', 'crackle', 'heart', 'peony']), 0, true);
    }
    // the board at the stall
    function openBoard(){
      if (game.state !== 'play' || !active) return; game.player.vx = game.player.vz = 0; game.state = 'abfest'; EVB.t = performance.now();
      const I = INFO[active], el = $('abfList'), S = SAVE(); el.textContent = '';
      $('abfKick').textContent = 'Marina Beach · ' + I.name; $('abfTitle').textContent = I.hi.replace('!', ''); $('abfTitle').style.color = I.col; $('abfSub').textContent = I.sub;
      for (const d of EVENTS[active]){
        const row = document.createElement('div'); row.className = 'fevRow';
        const info = document.createElement('div'); info.innerHTML = '<b></b><span></span><small></small>'; info.children[0].textContent = d.name; info.children[1].textContent = d.desc; info.children[2].textContent = `${fmt(d.time).replace(/\.0$/, '')} · up to ${fmtR(d.pay)} + ${d.xp} XP`;
        const st = document.createElement('em'); st.textContent = starStr(S.stars[d.id] || 0);
        const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Start'; b.onclick = () => { closeBoard(); evStart(d); };
        row.append(info, st, b); el.append(row);
      }
      $('abFestBoard').hidden = false; $('touch').hidden = true; for (const k in keys) keys[k] = false;
    }
    const EVB = { t: 0 };
    function closeBoard(){ $('abFestBoard').hidden = true; if (game.state === 'abfest'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
    MARK_FINDERS.push((speed, f) => active && !EV && !FX.ev && Math.hypot(f.x - HUB.x, f.z - HUB.z) < 12 ? { label: INFO[active].name + ' fun', go: openBoard } : null);
    // a festival event of group F starting ends ours first
    wrap('startFestEvent', _sfe => def => { if (EV) evEnd(false, true); _sfe(def); });

    /* ================= smarter traffic ================= */
    const NEAR = 150;
    // ---- spots on the road that lane cars treat like something in the way (people on a crossing, a cow, a bus) ----
    const BLK = []; let nBlk = 0;
    function blockAt(x, z, bus){ let o = BLK[nBlk]; if (!o) o = BLK[nBlk] = { x: 0, z: 0, qT: 0, abBlk: 1, abBus: null }; nBlk++; o.x = x; o.z = z; o.qT = game.time; o.abBus = bus || null; SL_BLOCK.push(o); }
    // someone crossing the road along `axis` (its centre line at c) at `along`: both lanes wait
    function block(axis, c, along, w){ for (const l of [-4.5, 4.5]){ if (axis === 'z') blockAt(c + l, along); else blockAt(along, c + l); if (w) { if (axis === 'z') blockAt(c + l * 0.3, along); else blockAt(along, c + l * 0.3); } } }
    const vAlong = (o, axis) => axis === 'x' ? (o.vx || 0) : (o.vz || 0);
    // is a car coming along the road (axis, line c) towards the crossing at `along`, too close to walk out in front of?
    function carsComing(axis, c, along){
      let hit = false; const x0 = axis === 'x' ? along - 40 : c - 9, x1 = axis === 'x' ? along + 40 : c + 9, z0 = axis === 'x' ? c - 9 : along - 40, z1 = axis === 'x' ? c + 9 : along + 40;
      const test = o => { if (hit || o.abBlk || o === game.ped) return; const v = vAlong(o, axis), sp = Math.abs(v); if (sp < 2) return; const pos = axis === 'x' ? o.x : o.z, lat = axis === 'x' ? o.z : o.x; if (Math.abs(lat - c) > 9) return;
        const d = along - pos; if (d * v > 0 && Math.abs(d) < 8 + sp * 2.8) hit = true; };
      CROWD.each(x0, z0, x1, z1, test); for (const B of buses) if (B.on) test(B);
      return hit;
    }

    // ---- zebra crossings: at every junction with traffic lights, and mid-block where the bus stops are ----
    const CROSS = [], STOPS = [], STOPS_BY = {}, TOBJ = [];   // TOBJ: the traffic meshes (for counting draw calls in tests)
    const poleNear = s => { for (let m = 0; m < 31; m++){ const ps = -470 + 31 * m; if (Math.abs(ps - s) < 3.8 && !ROADS.some(r => Math.abs(r - ps) < 13)) return true; } return false; };
    for (const c of ROADS){ if (Math.abs(c) > 400) continue;
      for (const ax of ['z', 'x']) for (let k = 0; k < 12; k++){ const R = ROADS[k]; let any = false;
        for (const dir of [1, -1]){
          if (hash3(c * 3 + (ax === 'z' ? 1 : 2), R, dir + 5) > 0.3) continue;
          const lane = laneOf(ax, c, dir), side = Math.sign(lane - c), s = R + 40 - dir * 9;
          if (side > 0 && poleNear(s)) continue;
          const S = { ax, c, dir, side, s, bs: s - dir * 4.15, i: STOPS.length }; S.x = ax === 'z' ? c + side * 11.4 : s; S.z = ax === 'z' ? s : c + side * 11.4;
          STOPS.push(S); (STOPS_BY[ax + c + '|' + dir] || (STOPS_BY[ax + c + '|' + dir] = [])).push(S); any = true;
        }
        if (any || hash3(c + 7, R, ax === 'z' ? 11 : 12) < 0.18) CROSS.push({ ax, c, s: R + 40, x: ax === 'z' ? c : R + 40, z: ax === 'z' ? R + 40 : c });
      } }
    {
      const bars = [], zebra = (ax, c, s, half) => { for (let k = -8; k <= 8.01; k += 1){ const l0 = c + k - 0.25, l1 = c + k + 0.25, a0 = s - half, a1 = s + half; bars.push(ax === 'z' ? [l0, a0, l1, a1] : [a0, l0, a1, l1]); } };
      for (const S of SIG.list){ for (const sg of [-1, 1]){ zebra('z', S.x, S.z + sg * 10.75, 1.25); zebra('x', S.z, S.x + sg * 10.75, 1.25); } }
      for (const X of CROSS) zebra(X.ax, X.c, X.s, 1.4);
      const n = bars.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
      bars.forEach(([x0, z0, x1, z1], i) => { [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z], k) => { const o = i * 12 + k * 3; pos[o] = x; pos[o + 1] = 0.04; pos[o + 2] = z; nor[o + 1] = 1; uv[i * 8 + k * 2] = x * 0.3; uv[i * 8 + k * 2 + 1] = z * 0.3; }); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const wc = document.createElement('canvas'); wc.width = wc.height = 128; const wg = wc.getContext('2d'); wg.fillStyle = '#f4f4ee'; wg.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 900; k++){ wg.fillStyle = `rgba(${Math.random() < 0.5 ? '90,90,92' : '160,160,155'},${0.15 + Math.random() * 0.4})`; const r = 0.5 + Math.random() * 2.5; wg.fillRect(Math.random() * 128, Math.random() * 128, r, r); }
      const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
      const zm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: wt, color: 0xe6e6de, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      zm.receiveShadow = true; zm.frustumCulled = false; scene.add(zm); TOBJ.push(zm);
    }

    // ---- bus shelters: roof, bench, back panel, a lit poster and a bus-stop sign; a yellow bay on the road ----
    const shelterBoxes = {};
    {
      const L = [], GL = [];
      for (const S of STOPS){
        const sb = (acr, h, alg, lx, y, ls, col, glow) => { const g = S.ax === 'z' ? new THREE.BoxGeometry(acr, h, alg).translate(S.c + S.side * lx, y, S.s + ls) : new THREE.BoxGeometry(alg, h, acr).translate(S.s + ls, y, S.c + S.side * lx); (glow ? GL : L).push(paintGeo(g, col)); };
        sb(1.75, 0.1, 5.6, 11.3, 2.55, 0, 0x2c8a95); sb(0.08, 0.22, 5.62, 10.45, 2.48, 0, 0xe0457b);
        sb(0.08, 2.2, 5.2, 12.0, 1.35, 0, 0x9fbfc8);
        for (const z of [-2.65, 2.65]){ sb(0.1, 2.5, 0.1, 12.0, 1.25, z, 0xc8ccd0); sb(0.08, 2.5, 0.08, 10.7, 1.25, z, 0xc8ccd0); }
        sb(0.45, 0.06, 3.6, 11.65, 0.48, 0, 0x8a5a3a); for (const z of [-1.5, 1.5]) sb(0.06, 0.45, 0.06, 11.65, 0.23, z, 0x6a6e74);
        sb(1.05, 1.75, 0.06, 11.35, 1.3, -S.dir * 2.62, 0xfff2dc, true); sb(1.07, 0.3, 0.07, 11.35, 1.95, -S.dir * 2.62, 0xff4fa3, true);
        sb(0.07, 3.0, 0.07, 9.9, 1.5, S.dir * 3.1, 0x6a6e74); sb(0.05, 0.62, 0.62, 9.9, 2.8, S.dir * 3.1, 0x1d4ed8); sb(0.06, 0.3, 0.42, 9.9, 2.82, S.dir * 3.1, 0xfff6e0);
        for (let k = -3; k <= 3; k++) sb(0.14, 0.02, 1.0, 5.9, 0.035, -S.dir * 4.15 + k * 2, 0xf2c14e);
        for (const e of [-1, 1]) sb(3.3, 0.02, 0.14, 7.55, 0.035, -S.dir * 4.15 + e * 7, 0xf2c14e);
        const x0 = S.ax === 'z' ? Math.min(S.c + S.side * 10.6, S.c + S.side * 12.1) : S.s - 2.8, x1 = S.ax === 'z' ? Math.max(S.c + S.side * 10.6, S.c + S.side * 12.1) : S.s + 2.8;
        const z0 = S.ax === 'z' ? S.s - 2.8 : Math.min(S.c + S.side * 10.6, S.c + S.side * 12.1), z1 = S.ax === 'z' ? S.s + 2.8 : Math.max(S.c + S.side * 10.6, S.c + S.side * 12.1);
        const key = Math.floor(S.x / 80) + ',' + Math.floor(S.z / 80); (shelterBoxes[key] || (shelterBoxes[key] = [])).push({ x0, x1, z0, z1, h: 2.6 });
      }
      const m = new THREE.Mesh(mergeColored(L), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = GFX_HIGH; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); TOBJ.push(m);
      var shelterGlow = new THREE.Mesh(mergeColored(GL), new THREE.MeshBasicMaterial({ vertexColors: true })); shelterGlow.frustumCulled = false; scene.add(shelterGlow); TOBJ.push(shelterGlow);
    }
    COLLIDE_FNS.push((c, r) => { if (c.y > 2.6 || Math.abs(c.x) > 500 || Math.abs(c.z) > 500) return 0; const L = shelterBoxes[Math.floor(c.x / 80) + ',' + Math.floor(c.z / 80)]; if (!L) return 0; let hit = 0; for (const B of L) hit = Math.max(hit, collideBox(c, B, r * 0.6)); return hit; });

    // ---- city buses: cream and pink with teal skirts, two doors on the kerb side ----
    const BUS_W = 2.5, BUS_L = 10.6;
    const busGeos = (() => {
      const L = [], GL = [], b = (w, h, d, x, y, z, c, gl) => (gl ? GL : L).push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)), hl = BUS_L / 2;
      b(BUS_W, 0.55, BUS_L, 0, 0.74, 0, 0x1f6e78); b(BUS_W, 0.5, BUS_L, 0, 1.26, 0, 0xe0457b); b(BUS_W + 0.02, 0.06, BUS_L + 0.02, 0, 1.53, 0, 0xffd23a);
      b(BUS_W + 0.01, 0.92, BUS_L - 0.5, 0, 2.0, -0.1, 0x1a2230); b(BUS_W, 0.58, BUS_L, 0, 2.75, 0, 0xf2ead8); b(BUS_W - 0.12, 0.12, BUS_L - 0.3, 0, 3.08, 0, 0xd8d4c8);
      for (let z = -hl + 0.6; z < hl - 0.4; z += 1.15) b(BUS_W + 0.04, 0.92, 0.1, 0, 2.0, z, 0xf2ead8);
      b(BUS_W - 0.2, 1.25, 0.05, 0, 2.0, hl + 0.005, 0x1a2a3a); b(BUS_W - 0.3, 0.8, 0.05, 0, 2.1, -hl - 0.005, 0x1a2a3a);
      b(BUS_W + 0.04, 0.3, 0.16, 0, 0.62, hl + 0.06, 0x2a2a30); b(BUS_W + 0.04, 0.3, 0.16, 0, 0.62, -hl - 0.06, 0x2a2a30);
      for (const dz of [4.15, -1.3]){ b(0.04, 2.05, 1.0, BUS_W / 2 + 0.015, 1.5, dz, 0x2a3440); b(0.05, 2.1, 0.06, BUS_W / 2 + 0.02, 1.5, dz - 0.5, 0xffd23a); b(0.05, 2.1, 0.06, BUS_W / 2 + 0.02, 1.5, dz + 0.5, 0xffd23a); }
      for (const sx of [-1, 1]) b(0.06, 0.4, 0.22, sx * (BUS_W / 2 + 0.25), 2.2, hl - 0.2, 0x2a2a30);
      for (const [x, z] of [[-1, 2.75], [1, 2.75], [-1, -2.9], [1, -2.9]]){ L.push(paintGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12).rotateZ(Math.PI / 2).translate(x * (BUS_W / 2 - 0.13), 0.52, z), 0x18181c), paintGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.36, 10).rotateZ(Math.PI / 2).translate(x * (BUS_W / 2 - 0.13), 0.52, z), 0x9a9ca4)); }
      b(1.7, 0.3, 0.05, 0, 2.78, hl + 0.03, 0xffb020, true); b(1.3, 0.26, 0.05, 0, 2.78, -hl - 0.03, 0xffb020, true); b(0.05, 0.26, 0.9, BUS_W / 2 + 0.03, 2.65, 2.6, 0xffb020, true);
      for (const sx of [-1, 1]){ b(0.34, 0.22, 0.05, sx * 0.85, 0.92, hl + 0.03, 0xfff4e0, true); b(0.22, 0.4, 0.05, sx * 1.05, 1.0, -hl - 0.03, 0xff2030, true); }
      // one mesh per bus: the lamps and destination boards glow by a per-vertex flag (one draw call instead of two)
      const geo = mergeColored(L.concat(GL)), n = geo.attributes.position.count, gl = new Float32Array(n); let o = 0; for (const g of L) o += g.attributes.position.count; gl.fill(1, o);
      geo.setAttribute('aGlow', new THREE.BufferAttribute(gl, 1)); return geo;
    })();
    const busGlowU = { value: 1 }, busMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    busMat.onBeforeCompile = sh => { sh.uniforms.uBusGlow = busGlowU;
      sh.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = 'uniform float uBusGlow;\nvarying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uBusGlow;'); };
    busMat.customProgramCacheKey = () => 'abBus';
    const buses = [];
    for (let i = 0; i < (HQ ? 4 : 2); i++){
      const m = new THREE.Mesh(busGeos, busMat); m.castShadow = GFX_HIGH; m.receiveShadow = true; m.visible = false; scene.add(m);
      if (!GFX_HIGH){ const bl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 11.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); bl.position.y = 0.04; m.add(bl); }
      buses.push({ m, on: false, isBus: true, spec: { size: [BUS_W, 3.1, BUS_L] }, base: 9 + Math.random() * 2, speed: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, off: 0, hOff: 0, offGoal: 0, st: 'drive', turn: null, lastR: null, abPh: Math.random() });
    }
    function busPlace(B, f){
      for (let t = 0; t < 24; t++){
        const ax = Math.random() < .5 ? 'z' : 'x', dir = Math.random() < .5 ? 1 : -1, a = Math.random() * TAU, d = rnd(70, 230), px = f.x + Math.sin(a) * d, pz = f.z + Math.cos(a) * d;
        const c = nearestRoad(ax === 'z' ? px : pz), s = clamp(ax === 'z' ? pz : px, -440, 440);
        if (Math.abs(c) > 400 || Math.abs(s - nearestRoad(s)) < 20) continue;
        const lane = laneOf(ax, c, dir), x = ax === 'z' ? lane : s, z = ax === 'z' ? s : lane;
        if (t < 18 && seenByCam(x, z) && Math.hypot(x - f.x, z - f.z) < 200) continue;
        let busy = false; CROWD.each(x - 14, z - 14, x + 14, z + 14, o => { if (Math.hypot(o.x - x, o.z - z) < 13) busy = true; }); for (const o of buses) if (o.on && o !== B && Math.hypot(o.x - x, o.z - z) < 30) busy = true;
        if (busy && t < 20) continue;
        Object.assign(B, { axis: ax, c, dir, lane, s, speed: B.base * 0.6, turn: null, lastR: null, off: 0, hOff: 0, offGoal: 0, st: 'drive', stop: null, lastStop: null, on: true, abPR: undefined, abPk: undefined });
        syncTraffic(B); return;
      }
      B.on = false;
    }
    function busStep(B, dt){
      const fx = Math.sin(B.h), fz = Math.cos(B.h);
      let target = B.base;
      // what's in front: cars, people on a crossing, you
      let gap = 1e9; const cx = B.x + fx * 17, cz = B.z + fz * 17;
      CROWD.each(cx - 19, cz - 19, cx + 19, cz + 19, o => { if (o.abBus === B) return; const dx = o.x - B.x, dz = o.z - B.z, a = dx * fx + dz * fz; if (a > 0.5 && a < 36 && Math.abs(dx * fz - dz * fx) < 2.7) gap = Math.min(gap, a); });
      if (game.onFoot){ const dx = game.ped.x - B.x, dz = game.ped.z - B.z, a = dx * fx + dz * fz; if (a > 0 && a < 36 && Math.abs(dx * fz - dz * fx) < 2.2) gap = Math.min(gap, a + 2); }
      if (gap < 1e9) target = Math.min(target, B.base * clamp((gap - 10.5) / 12, 0, 1));
      if (B.turn) target = Math.min(target, 5.5);
      else {
        const R = B.dir > 0 ? -480 + 80 * Math.ceil((B.s + 480) / 80) : -480 + 80 * Math.floor((B.s + 480) / 80), a = (R - B.s) * B.dir;
        if (Math.abs(R) <= 480 && a > 0){
          const sg = SIG.rule(B, R, a);
          if (sg !== undefined){ if (sg < 1e9) target = Math.min(target, B.base * clamp((sg - 8) / 10, 0, 1)); }
          else if (a > 15 && a < 34){ const jx = B.axis === 'z' ? B.c : R, jz = B.axis === 'z' ? R : B.c; let busy = false;
            CROWD.each(jx - 10, jz - 10, jx + 10, jz + 10, o => { if (busy || o.abBlk) return; const v = o.speed !== undefined ? o.speed : Math.hypot(o.vx || 0, o.vz || 0); if (v > 1.5 && Math.abs(o.x - jx) < 9.5 && Math.abs(o.z - jz) < 9.5) busy = true; });
            if (busy){ target = Math.min(target, B.base * clamp((a - 18) / 10, 0, 1)); B.qT = game.time; } }
          if (B.abPk && a < 34) target = Math.min(target, 5.5 + Math.max(0, a - 16) * 0.3);
          if (a < 14.5 && R !== B.lastR && Math.abs(B.off) < 0.5){ B.lastR = R; planJunction(B, R); }
        }
      }
      // bus stops on this side of this road
      if (!B.turn && B.st === 'drive'){ const L = STOPS_BY[B.axis + B.c + '|' + B.dir]; if (L) for (const S of L){ const d = (S.bs - B.s) * B.dir; if (d > 4 && d < 48 && S !== B.lastStop){ B.st = 'in'; B.stop = S; break; } } }
      if (B.st === 'in'){
        const S = B.stop, d = (S.bs - B.s) * B.dir;
        if (B.turn || B.axis !== S.ax || B.c !== S.c || B.dir !== S.dir || d < -3){ B.st = 'drive'; B.offGoal = 0; }
        else { if (d < 34) B.offGoal = S.side * 2.9; target = Math.min(target, Math.sqrt(Math.max(0, 2 * 1.3 * (d - 0.2))) + (d > 1.5 ? 0.6 : 0));
          if (d < 0.7 && B.speed < 0.7){ B.st = 'stop'; B.stopT = 0; busArrive(B, S); } }
      } else if (B.st === 'stop'){ target = 0; B.stopT += dt; if ((B.stopT > 6.5 && !peds.some(p => p.abB && p.abB.B === B)) || B.stopT > 16){ B.st = 'out'; B.lastStop = B.stop; B.outT = 0; } }
      else if (B.st === 'out'){
        B.outT += dt; let clear = true; const back = 26;
        CROWD.each(B.x - back, B.z - back, B.x + back, B.z + back, o => { if (!clear || o.abBlk) return; const dx = o.x - B.x, dz = o.z - B.z, a = dx * fx + dz * fz, lat = (dx * fz - dz * fx); if (a < -2 && a > -back && Math.abs(Math.abs(lat) - 2.9) < 2.2 && (o.speed || Math.hypot(o.vx || 0, o.vz || 0)) > 1) clear = false; });
        if (clear || B.outT > 8) B.offGoal = 0; else target = 0;
        if (Math.abs(B.off) < 0.1 && B.offGoal === 0) B.st = 'drive';
      }
      B.speed += (target - B.speed) * Math.min(1, dt * (target < B.speed ? 3 : 0.8));
      if (B.turn){ const T = B.turn; T.u += B.speed * dt / T.len; if (T.u >= 1){ Object.assign(B, T.next); B.turn = null; B.lastR = null; B.off = 0; B.hOff = 0; } }
      else {
        B.s += B.dir * B.speed * dt;
        const vmax = 1.1 + 0.08 * B.speed, st = clamp(B.offGoal - B.off, -vmax * dt, vmax * dt); B.off += (B.speed > 0.4 || B.st === 'out' ? st : 0);
        const want = clamp((B.axis === 'z' ? 1 : -1) * B.dir * Math.atan2(st / Math.max(dt, 1e-3), Math.max(B.speed, 2.5)), -0.35, 0.35); B.hOff += (want - B.hOff) * Math.min(1, dt * 6);
      }
      syncTraffic(B);
    }
    COLLIDE_FNS.push((c, r) => {
      if (c.y > 3.2) return 0; let hit = 0;
      for (const B of buses){ if (!B.on || c === B) continue; const dx = c.x - B.x, dz = c.z - B.z; if (dx * dx + dz * dz > 81) continue;
        const ch = Math.cos(B.h), sh = Math.sin(B.h), lx = dx * ch - dz * sh, lz = dx * sh + dz * ch, hw = BUS_W / 2, hl = BUS_L / 2, rr = r * 0.6;
        const px = clamp(lx, -hw, hw), pz = clamp(lz, -hl, hl); let ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez);
        if (d >= rr) continue;
        if (d < 1e-4){ const o = [[hw - lx, 1, 0], [lx + hw, -1, 0], [hl - lz, 0, 1], [lz + hl, 0, -1]].sort((a, b) => a[0] - b[0])[0]; ex = o[1]; ez = o[2]; d = 0; }
        else { ex /= d; ez /= d; }
        const push = rr - d + (d === 0 ? Math.min(hw, hl) : 0), nx = ex * ch + ez * sh, nz = -ex * sh + ez * ch;
        c.x += nx * push; c.z += nz * push; hit = Math.max(hit, wallBounce(c, nx, nz));
      }
      return hit;
    });
    // the bus doors open: people get off, the people waiting get on
    const doorPos = (B, lx, lz) => [B.x + lx * Math.cos(B.h) + lz * Math.sin(B.h), B.z - lx * Math.sin(B.h) + lz * Math.cos(B.h)];
    function busArrive(B, S){
      for (const p of peds) if (p.abW === S && p.on && !(p.ko > 0) && !p.slRole) p.abB = { B, lx: B.isBus ? BUS_W / 2 + 0.2 : 0.9, lz: B.isBus ? 4.15 : 0, t: -Math.random() * 1.5 };
      let n = B.isBus ? 1 + (Math.random() < 0.6 ? 1 : 0) : (Math.random() < 0.5 ? 1 : 0);
      for (const p of peds){
        if (n <= 0) break; if (p.on && (p.m.visible || p.slRole || p.abW || p.abX || p.abB || p.ko > 0)) continue;
        const [x, z] = doorPos(B, B.isBus ? BUS_W / 2 + 0.3 : 1.0, B.isBus ? 4.15 : 0);
        Object.assign(p, { on: true, fresh: false, x, z, y: 0, vy: 0, dodge: 0, ko: 0, stay: n * 1.1, axis: S.ax, lane: S.c + S.side * 10.9, s: S.ax === 'z' ? z : x, dir: Math.random() < .5 ? 1 : -1, speed: 1.1 + Math.random() * 0.5, s0: undefined, s1: undefined, abW: null, abX: null, abB: null });
        p.m.position.set(x, 0, z); p.m.rotation.y = Math.atan2(S.ax === 'z' ? S.side : 0, S.ax === 'z' ? 0 : S.side); n--;
      }
    }
    // people waiting at a shelter or crossing at a zebra are placed by the pavement placer (PED_PLACERS)
    function nearPick(list, f, r0, r1){ const L = []; for (const o of list){ const d = Math.hypot(o.x - f.x, o.z - f.z); if (d > r0 && d < r1) L.push(o); } return L.length ? pick(L) : null; }
    PED_PLACERS.push((p, f, near) => {
      if (game.mode !== 'free' || Math.abs(f.x) > 500 || Math.abs(f.z) > 500 || Math.random() > 0.4) return false;
      const r0 = near ? 12 : 45, r1 = near ? 95 : 150;
      if (Math.random() < 0.5){
        const S = nearPick(STOPS, f, r0, r1); if (!S || peds.filter(q => q.abW === S).length >= 3) return false;
        const s = S.s + rnd(-2.3, 2.3), lane = S.c + S.side * rnd(10.1, 10.5), x = S.ax === 'z' ? lane : s, z = S.ax === 'z' ? s : lane;
        Object.assign(p, { axis: S.ax, lane, s, dir: 1, speed: 1.2, x, z, on: true, y: 0, vy: 0, dodge: 0, stay: 400, abW: S, abX: null, abB: null });
        p.m.rotation.y = S.ax === 'z' ? (S.side > 0 ? -Math.PI / 2 : Math.PI / 2) : (S.side > 0 ? Math.PI : 0);
        return true;
      }
      const X = nearPick(CROSS, f, r0, r1); if (!X) return false;
      const side = Math.random() < .5 ? 1 : -1, ax = X.ax === 'z' ? 'x' : 'z', s = X.c + side * 11.2, along = X.s + rnd(-0.8, 0.8);
      Object.assign(p, { axis: ax, lane: along, s, dir: -side, speed: 1.4 + Math.random() * 0.4, s0: X.c - 11.6, s1: X.c + 11.6, x: ax === 'z' ? along : s, z: ax === 'z' ? s : along, on: true, y: 0, vy: 0, dodge: 0, stay: 0, abX: X, abW: null, abB: null });
      return true;
    });
    // every step near you: people at kerbs and on crossings, buses, share-autos, and which cars should blink
    function pedsStep(f){
      for (const p of peds){
        if (!p.on || p.ko > 0 || p.dodge > 0) continue;
        if (p.abW && !(p.stay > 0)) p.abW = null;
        if (p.slRole || p.abB || p.abW) continue;
        if (Math.abs(p.x - f.x) > NEAR || Math.abs(p.z - f.z) > NEAR) continue;
        const X = p.abX;
        if (X){   // crossing mid-block at a zebra
          const d = Math.abs(p.s - X.c), side = Math.sign(p.s - X.c) || 1;
          if (d < 9.5) block(X.ax, X.c, X.s);
          else if ((X.c - p.s) * p.dir > 0){ if (carsComing(X.ax, X.c, X.s)) p.stay = Math.max(p.stay || 0, 0.15); }
          else if (d > 10.4){ p.axis = X.ax; p.lane = X.c + side * 10.9; p.s = X.s; p.dir = Math.random() < .5 ? 1 : -1; p.s0 = p.s1 = undefined; p.abX = null; p.speed = 1.1 + Math.random() * 0.6; }
          continue;
        }
        if (p.s1 !== undefined || Math.abs(p.s) > 486) continue;
        const c = nearestRoad(p.lane); if (Math.abs(Math.abs(p.lane - c) - 10.9) > 1.3) continue;
        const R = nearestRoad(p.s), d = Math.abs(p.s - R), xa = p.axis === 'z' ? 'x' : 'z', along = p.axis === 'z' ? p.x : p.z;
        if (d < 9.5) block(xa, R, along);
        else if (d < 11.9 && (R - p.s) * p.dir > 0 && !(p.axis === 'z' ? SIG.at(c, R) : SIG.at(R, c)) && carsComing(xa, R, along)) p.stay = Math.max(p.stay || 0, 0.15);
      }
    }

    // ---- share-autos: autos near you sometimes pull in at a bus stop to drop off and pick up people ----
    function shareAuto(t, dt, target){
      const A = t.abSA, S = A.S;
      if (t.axis !== S.ax || t.c !== S.c || t.dir !== S.dir || t.turn || t.hit > 0){ t.abSA = null; return target; }
      const d = (S.s - t.s) * t.dir, side = Math.sign(t.lane - t.c) || 1;
      if (A.ph === 0){
        if (!t.ov || !t.ov.pull) t.ov = { pull: true, ab: true, off: side * 2.7, ph: 0, T: 0 };
        t.ov.T = 0; t.ov.off = side * 2.7; target = Math.min(target, Math.sqrt(Math.max(0, 2 * 2.6 * (d - 0.4))) + 0.3);
        if (d < 0.9 || d < -2){ A.ph = 1; A.T = 0; busArrive(t, S); }
      } else if (A.ph === 1){ if (t.ov) t.ov.T = 0; target = 0; t.qT = game.time; A.T += dt; if (A.T > 4.5 && !peds.some(p => p.abB && p.abB.B === t)){ A.ph = 2; t.abLastS = S; } }
      else t.abSA = null;
      return target;
    }
    // ---- plans: near you, cars decide at which junction they'll turn well before they get there, so they can signal ----
    const sideOf = (axis, dir, pick) => { const fx = axis === 'z' ? 0 : dir, fz = axis === 'z' ? dir : 0, nx = axis === 'z' ? pick : 0, nz = axis === 'z' ? 0 : pick; return fx * nz - fz * nx < 0 ? 1 : -1; };   // 1 = left
    function prePlan(t){
      t.abA = 1e9; if (t.turn || t.axis === undefined) return;
      const R = t.dir > 0 ? -480 + 80 * Math.ceil((t.s + 480) / 80) : -480 + 80 * Math.floor((t.s + 480) / 80), a = (R - t.s) * t.dir;
      t.abA = t.abPR === R ? a : 1e9;
      if (Math.abs(R) > 480 || a < 15.5 || a > 60 || t.abPR === R) return;
      const opts = []; if (Math.abs(R + t.dir * 80) <= 480) opts.push(0, 0);
      for (const nd of [-1, 1]) if (!(Math.abs(t.c) >= 480 && Math.sign(t.c) === nd)) opts.push(nd);
      const pk = opts[Math.floor(Math.random() * opts.length)];
      t.abPR = R; t.abPk = pk; t.abPs = pk ? sideOf(t.axis, t.dir, pk) : 0; t.abA = a;
    }
    
      wrap('planJunction', _pj => (t, r) => {
        const pk = t.abPR === r ? t.abPk : undefined; t.abPR = undefined; t.abPk = undefined;
        if (pk !== undefined && (pk === 0 ? Math.abs(r + t.dir * 80) <= 480 : !(Math.abs(t.c) >= 480 && Math.sign(t.c) === pk))){
          if (pk){ const nAxis = t.axis === 'z' ? 'x' : 'z', nLane = laneOf(nAxis, r, pk), k = Math.abs(nLane - t.s), corner = t.axis === 'z' ? [t.lane, nLane] : [nLane, t.lane], end = t.axis === 'z' ? [t.lane + pk * k, nLane] : [nLane, t.lane + pk * k];
            t.turn = { p: [t.x, t.z, corner[0], corner[1], end[0], end[1]], u: 0, len: k * 1.6, next: { axis: nAxis, c: r, dir: pk, lane: nLane, s: t.lane + pk * k } }; }
        } else _pj(t, r);
        if (t.turn) t.turn.abSide = sideOf(t.axis, t.dir, t.turn.next.dir);
      });
    // lane cars near you: slow down for turns, pull in at bus stops (autos), signal first and steer out gently when overtaking
    
      wrap('laneOvertake', _lo => (t, dt, target) => {
        if (t.abN){
          if (t.turn) target = Math.min(target, 7.5);
          else if (t.abPk && t.abA < 40) target = Math.min(target, 7.5 + Math.max(0, t.abA - 16) * 0.45);
          if (t.abSA) target = shareAuto(t, dt, target);
        }
        return _lo(t, dt, target);
      });
    
      wrap('laneSteer', _ls => (t, dt) => { const O = t.ov; if (O && !O.pull && t.abN){ if (O.ph === 0 && O.T < 0.8) return true; return _ls(t, dt * 0.75); } return _ls(t, dt); });

    // ---- indicators and hazard lights: one draw call of small amber lamps ----
    const IND = glowIM('solid', Array.from({ length: 260 }, () => [0, -50, 0, 0, 0.2, 0.2, 0.2, 0xff8010])); IND.count = 0; scene.add(IND);
    const sideOff = (t, d) => (d * (t.axis === 'z' ? Math.cos(t.h) : -Math.sin(t.h)) > 0 ? 1 : -1);
    function indState(t){
      if (t.hit > 0 || t.crushed || (t.dmg > 0.55 && t.speed < 2)) return 2;
      if (t.isBus){ if (Math.abs(t.offGoal - t.off) > 0.2) return sideOff(t, t.offGoal - t.off); }
      else if (t.abSA && t.abSA.ph < 2) return sideOff(t, Math.sign(t.lane - t.c) || 1);
      if (t.turn) return t.turn.abSide || 0;
      const O = t.ov; if (O){ const d = (O.ph === 0 ? O.off : 0) - t.off; if (Math.abs(d) > 0.2) return sideOff(t, d); }
      if (t.abPk && t.abA > 15 && t.abA < 50) return t.abPs;
      return 0;
    }
    let nInd = 0;
    function indLamps(t, st, cp){
      if (nInd > 252) return;
      if (((game.time + (t.abPh || (t.abPh = Math.random()))) * 1.55) % 1 > 0.55) return;
      const sp = t.spec || OV_TYPES[t.ty], sz = (sp && sp.size) || [1.9, 0.6, 4.4], hw = sz[0] / 2 + 0.02, hl = sz[2] / 2 + 0.03, y = (t.y || 0) + (t.isBus ? 1.05 : sp && sp.auto ? 0.85 : 0.68);
      const ch = Math.cos(t.h), sh = Math.sin(t.h), s = 0.08 + game.darkness * 0.02 + Math.min(0.1, Math.hypot(t.x - cp.x, t.z - cp.z) * 0.001);
      for (const side of st === 2 ? [1, -1] : [st]) for (const lz of [hl, -hl]){ const lx = side * hw; M4.makeScale(s, s, s).setPosition(t.x + lx * ch + lz * sh, y, t.z - lx * sh + lz * ch); IND.setMatrixAt(nInd++, M4); }
    }
    function drawIndicators(){
      nInd = 0; const cp = camera.position, R2 = 95 * 95;
      if (game.mode && !game.inSpace && !game.inPlane){
        for (const t of game.traffic){ if ((t.x - cp.x) ** 2 + (t.z - cp.z) ** 2 > R2) continue; const st = indState(t); if (st) indLamps(t, st, cp); }
        for (const k of CROWD.cars){ if ((k.x - cp.x) ** 2 + (k.z - cp.z) ** 2 > R2) continue; const st = indState(k); if (st) indLamps(k, st, cp); }
        for (const B of buses){ if (!B.on || (B.x - cp.x) ** 2 + (B.z - cp.z) ** 2 > R2) continue; const st = indState(B); if (st) indLamps(B, st, cp); }
      }
      IND.count = nInd; IND.visible = nInd > 0; if (nInd){ IND.instanceMatrix.needsUpdate = true; IND.material.uniforms.uK.value = lerp(2.0, HDR * 0.9, game.darkness); }
    }

    // ---- every play step ----
    let wasLive = false;
    function trafficStep(dt){
      const f = focus(); nBlk = 0;
      const live = f && game.mode === 'free' && !game.inSpace && !game.inPlane && !game.inRocket && Math.abs(f.x) < 560 && Math.abs(f.z) < 560 && !LG.ahRaceOn();   // no buses during a race (group AH)
      if (!live){ for (const B of buses){ B.m.visible = false; } if (wasLive){ wasLive = false; for (const t of game.traffic) t.abN = false; for (const k of CROWD.cars) k.abN = false; } return; }
      wasLive = true;
      const N2 = NEAR * NEAR;
      for (const t of game.traffic){ const near = (t.x - f.x) ** 2 + (t.z - f.z) ** 2 < N2 && !(t.hit > 0) && t.cty !== undefined; t.abN = near; if (!near){ if (t.abSA) t.abSA = null; continue; } prePlan(t);
        if (t.spec && t.spec.auto && !t.abSA && !t.turn && !t.ov && !(t.speed < 3)){ const L = STOPS_BY[t.axis + t.c + '|' + t.dir]; if (L) for (const S of L){ const d = (S.s - t.s) * t.dir; if (d > 10 && d < 40 && S !== t.abLastS && hash3(S.i, Math.floor(game.time / 60), game.traffic.indexOf(t)) < 0.55){ t.abSA = { S, ph: 0, T: 0 }; break; } } } }
      for (const k of CROWD.cars){ const near = (k.x - f.x) ** 2 + (k.z - f.z) ** 2 < N2; k.abN = near; if (near) prePlan(k); }
      for (const B of buses){
        if (CROWD.level === 'off'){ if (B.on && B.st === 'drive') B.on = false; }   // Traffic: Off. A bus at a stop pulls out first, then goes
        else if (!B.on || Math.hypot(B.x - f.x, B.z - f.z) > 340 || Math.abs(B.s) > 492) busPlace(B, f);
        if (!B.on){ B.m.visible = false; continue; }
        prePlan(B); busStep(B, dt);
        B.m.position.set(B.x, 0, B.z); B.m.rotation.y = B.h; B.m.visible = (B.x - camera.position.x) ** 2 + (B.z - camera.position.z) ** 2 < 280 * 280;
        for (const e of [-4.3, 0, 4.3]) blockAt(B.x + Math.sin(B.h) * e, B.z + Math.cos(B.h) * e, B);
      }
      pedsStep(f);
    }
    // people getting on a bus or auto walk to its door (after the pavement code has moved everyone)
    function boardStep(dt){
      for (const p of peds){
        const Bd = p.abB; if (!Bd) continue;
        const B = Bd.B, stopped = B.isBus ? B.st === 'stop' : B.abSA && B.abSA.ph === 1;
        if (!p.on || !stopped || (Bd.t += dt) > 14){ p.abB = null; p.stay = 0; continue; }
        p.stay = 1; if (Bd.t < 0) continue;
        const [dx0, dz0] = doorPos(B, Bd.lx, Bd.lz), dx = dx0 - p.x, dz = dz0 - p.z, d = Math.hypot(dx, dz);
        if (d < 0.35){ p.on = false; p.m.visible = false; p.abB = null; p.stay = 0; continue; }
        const st = Math.min(d, 1.5 * dt); p.x += dx / d * st; p.z += dz / d * st; p.phase = (p.phase || 0) + dt * 6;
        p.m.rotation.y = Math.atan2(dx, dz); p.m.position.set(p.x, 0, p.z); if (p.m.visible) animPerson(p.m, p.phase, 0.75, false);
      }
    }

    /* ---------- the festival look every frame: glows by night, sparklers, flower pots, fireworks, kites, cows ---------- */
    const SPARK = { who: [], t: 0, pots: [], potT: 0 };
    function festFrame(dt){
      FW.flush();
      if (!K){ return; }
      const f = focus(), night = nightK(), inCity = f && !game.inSpace && Math.abs(f.x) < 900 && Math.abs(f.z) < 1300;
      K.G.visible = !game.inSpace;
      K.glowU.value = lerp(0.1, HDR * 0.95, night);
      for (const m of K.flames){ m.visible = night > 0.02; m.material.uniforms.uK.value = night * HDR * 1.25; m.material.uniforms.uT.value = game.time; }
      for (const m of K.halos){ m.visible = night > 0.02; m.material.uniforms.uK.value = night * HDR * 0.34; }
      for (const m of K.tw){ m.visible = night > 0.02; m.material.uniforms.uK.value = night * HDR * 1.1 + 0.05; m.material.uniforms.uT.value = game.time; }
      if (K.sign) K.sign.color.setScalar(lerp(0.9, 1.2, night));
      if (!inCity || !game.mode || dt <= 0) return;
      if (KITE.im && K.kites) kitesUpdate(dt, f);
      if (COW.im && K.cows) cowsUpdate(dt, f);
      // fireworks across the city at night
      const busy = game.state === 'play' && night > 0.5 && !game.inPlane;
      if (busy && K.fwRate && Math.random() < dt * K.fwRate) randomFirework(Math.random() < 0.15);
      // New Year's Eve: the real midnight (on the Live Chennai clock) starts the big show
      if (active === 'newyear' && game.WX.live && game.WX.clock){ const t = IST(), y = nyYear();
        if (t.mo === 11 && t.d === 31 && t.h > 23.99){ const n = Math.ceil((24 - t.h) * 3600); if (n >= 1 && n <= 10 && n !== SPARK.cd){ SPARK.cd = n; chainBanner(String(n), 'Countdown to ' + y + '!'); blip(n <= 3 ? 1320 : 880, .12, 'triangle'); } }
        if (t.mo === 0 && t.d === 1 && t.h < 0.02 && SAVE().ny !== y){ SAVE().ny = y; persist(); show(70); chainBanner('HAPPY NEW YEAR!', y + ' is here! Fireworks over Marina'); addCash(2027); } }
      // sparklers in people's hands and flower pots on the pavement (Deepavali)
      if (K.sparkle && busy && dt > 0){
        if ((SPARK.t -= dt) <= 0){ SPARK.t = 1.5; const cp = camera.position; SPARK.who = peds.filter(p => p.on && p.m.visible && !p.slRole && !p.abB && (p.x - cp.x) ** 2 + (p.z - cp.z) ** 2 < 50 * 50).slice(0, HQ ? 4 : 2); }
        for (const p of SPARK.who){ if (!p.on || !p.m.visible) continue; const ry = p.m.rotation.y, lx = 0.52, ly = 2.0, lz = 0.05; animPerson(p.m, p.phase || 0, p.stay > 0 ? 0.04 : 0.75, true);
          FW.spark(p.x + lx * Math.cos(ry) + lz * Math.sin(ry), ly + (p.y || 0), p.z - lx * Math.sin(ry) + lz * Math.cos(ry), HQ ? 3 : 2, false); }
        if ((SPARK.potT -= dt) <= 0){ SPARK.potT = 9; SPARK.pots = []; for (let k = 0; k < 8 && SPARK.pots.length < (HQ ? 3 : 2); k++){ const alongZ = Math.random() < .5, c = nearestRoad((alongZ ? f.x : f.z) + rnd(-60, 60)), lane = c + (Math.random() < .5 ? -10 : 10), s = (alongZ ? f.z : f.x) + rnd(-50, 50), x = alongZ ? lane : s, z = alongZ ? s : lane;
          if (Math.abs(s - nearestRoad(s)) > 14 && Math.abs(s) < 470) SPARK.pots.push([x, z]); } }
        for (const [x, z] of SPARK.pots) FW.spark(x, 0.25, z, HQ ? 5 : 3, true);
      }
      for (const B of [BIG.fl]) { B.material.uniforms.uK.value = 3; B.material.uniforms.uT.value = game.time; }
    }

    /* ---------- the menu: a festival tile in Options and a news card ---------- */
    function newsCard(){
      const row = $('uNewsRow'); if (!row) return; let b = $('abNews');
      if (!active){ if (b) b.remove(); return; }
      if (!b){ b = document.createElement('button'); b.className = 'uNew'; b.id = 'abNews'; const c = document.createElement('canvas'); c.width = 240; c.height = 150; b.append(c, document.createElement('small'), document.createElement('b'), document.createElement('span')); b.onclick = newsGo; }
      if (row.firstChild !== b) row.prepend(b);
      if (b.dataset.f === active) return; b.dataset.f = active;
      const I = INFO[active], [k, t, s] = b.querySelectorAll('small,b,span'); k.textContent = I.kick; t.textContent = I.hi.replace('!', ''); s.textContent = EVENTS[active].map(e => e.name).join(' · ');
      b.setAttribute('aria-label', I.kick + ': ' + I.sub);
      paintCard(b.querySelector('canvas'), active);
    }
    function paintCard(c, id){
      const g = c.getContext('2d'), W = c.width, H = c.height, lg = (y0, y1, ...st) => { const gr = g.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => gr.addColorStop(i / (st.length - 1), s)); return gr; };
      const burst = (x, y, r, col) => { g.strokeStyle = col; g.lineWidth = 2; for (let k = 0; k < 14; k++){ const a = k / 14 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } };
      const diya = (x, y) => { g.fillStyle = '#b4532a'; g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, Math.PI); g.fill(); g.fillStyle = '#ffd27a'; g.shadowColor = '#ffb020'; g.shadowBlur = 10; g.beginPath(); g.ellipse(x, y - 6, 2.5, 6, 0, 0, TAU); g.fill(); g.shadowBlur = 0; };
      g.clearRect(0, 0, W, H);
      if (id === 'pongal' || id === 'vinayaka'){ g.fillStyle = lg(0, H, id === 'pongal' ? '#7fd3ff' : '#ffb36a', '#ffe7a8'); g.fillRect(0, 0, W, H); }
      else { g.fillStyle = lg(0, H, '#0e0830', '#3a1a5a', '#6a2a5a'); g.fillRect(0, 0, W, H); }
      if (id === 'diwali' || id === 'newyear' || id === 'christmas'){ burst(60, 40, 30, '#ff4fa3'); burst(170, 34, 26, '#ffd23a'); burst(120, 62, 20, '#5ef2ff'); }
      if (id === 'diwali' || id === 'golu'){ for (let k = 0; k < 9; k++) diya(20 + k * 25, 128); g.fillStyle = '#ff2d7a'; g.beginPath(); g.arc(120, 100, 16, 0, TAU); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(120, 100, 8, 0, TAU); g.fill(); }
      if (id === 'golu'){ for (let k = 0; k < 4; k++){ g.fillStyle = '#b91c1c'; g.fillRect(60 + k * 14, 40 + k * 14, 120 - k * 28, 14); for (let d = 0; d < 5 - k; d++){ g.fillStyle = ['#ff4fa3', '#2f6bff', '#ffc21a', '#16a34a'][d % 4]; g.fillRect(66 + k * 14 + d * 22, 30 + k * 14, 8, 10); } } }
      if (id === 'pongal'){ g.fillStyle = '#facc15'; g.beginPath(); g.arc(200, 34, 18, 0, TAU); g.fill(); g.fillStyle = '#c2410c'; g.beginPath(); g.ellipse(110, 108, 34, 28, 0, 0, TAU); g.fill(); g.fillStyle = '#fffbef'; for (let k = -2; k <= 2; k++){ g.beginPath(); g.arc(110 + k * 9, 80 - (2 - Math.abs(k)) * 3, 9, 0, TAU); g.fill(); }
        g.strokeStyle = '#7e22ce'; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 145); g.lineTo(56, 40); g.moveTo(178, 145); g.lineTo(166, 40); g.stroke();
        for (const [x, y, c] of [[40, 28, '#ff4fa3'], [150, 20, '#5ef2ff'], [86, 40, '#9dff3a']]){ g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 9, y); g.lineTo(x, y + 14); g.lineTo(x - 9, y); g.closePath(); g.fill(); } }
      if (id === 'christmas'){ g.fillStyle = '#1d6b35'; for (let k = 0; k < 3; k++){ g.beginPath(); g.moveTo(120, 50 + k * 22); g.lineTo(80 - k * 8, 100 + k * 18); g.lineTo(160 + k * 8, 100 + k * 18); g.closePath(); g.fill(); }
        g.fillStyle = '#ffd23a'; g.beginPath(); for (let k = 0; k < 10; k++){ const a = k / 10 * TAU - Math.PI / 2, r = k % 2 ? 5 : 12; g.lineTo(120 + Math.cos(a) * r, 46 + Math.sin(a) * r); } g.fill();
        for (let k = 0; k < 16; k++){ g.fillStyle = ['#ff3048', '#3dff7a', '#ffd23a', '#4fa8ff'][k % 4]; g.beginPath(); g.arc(96 + (k * 37) % 50, 76 + (k * 23) % 60, 2.5, 0, TAU); g.fill(); } }
      if (id === 'newyear'){ g.font = '700 54px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff8e0'; g.shadowColor = '#5ef2ff'; g.shadowBlur = 14; g.fillText(String(nyYear()), 120, 128); g.shadowBlur = 0; }
      if (id === 'vinayaka'){ g.fillStyle = '#c8a060'; g.fillRect(70, 60, 5, 80); g.fillRect(165, 60, 5, 80); ['#ff3b6b', '#ffd23a', '#22c55e', '#4fa8ff'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(120, 22); g.lineTo(60 + k * 30, 62); g.lineTo(90 + k * 30, 62); g.closePath(); g.fill(); });
        for (let k = 0; k < 12; k++){ g.fillStyle = k % 2 ? '#ff8a00' : '#facc15'; g.beginPath(); g.arc(76 + k * 8, 70 + Math.sin(k / 11 * Math.PI) * 8, 3.5, 0, TAU); g.fill(); } }
    }
    function newsGo(){
      const go = () => { if (!active) return; setWaypoint({ x: HUB.x, z: HUB.z, name: INFO[active].name + ' fun' }); banner(INFO[active].hi, 'Follow the arrow to the festival stall on Marina Beach', INFO[active].col); };
      if (game.mode === 'free' && game.player){ resume(); setTimeout(go, 400); } else { $('mFree').click(); setTimeout(go, 1800); }
    }
    $('tc').insertAdjacentHTML('beforeend', '<div id="abBox" hidden><div id="abbT"></div><div id="abbO"></div><div id="abbBar" hidden><i></i></div><div id="abbTime"></div></div>');
    $('clock').insertAdjacentHTML('afterend', '<div id="abFestTag" hidden></div>');
    if ($('abFestBtn')) $('abFestBtn').onclick = () => { setFestival(OPTS[(OPTS.indexOf(setting) + 1) % OPTS.length]); blip(660, .05, 'triangle'); };
    $('abfClose').onclick = closeBoard;
    addEventListener('keydown', e => { if (game.state !== 'abfest' || e.repeat || performance.now() - EVB.t < 300) return; const c = keyCode(e.code); if (c === 'Escape' || c === 'KeyF' || c === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); closeBoard(); } }, true);
    // admin: festival <name> shows any festival today; fireworks puts on a show
    HELP.push('festival <auto|diwali|pongal|christmas|newyear|golu|vinayaka|off>  · see a festival any day', 'fireworks  · a fireworks show over you');
    
      wrap('runAdmin', _ra => line => {
        const [cmd, ...rest] = String(line).trim().split(/\s+/), c = (cmd || '').toLowerCase(), arg = (rest[0] || '').toLowerCase();
        if (game.adminOk && (c === 'festival' || c === 'fest')){
          adminLog('› ' + line, 'dim'); const map = { deepavali: 'diwali', xmas: 'christmas', ny: 'newyear', 'new': 'newyear', navaratri: 'golu', ganesh: 'vinayaka' }, v = map[arg] || arg;
          if (!OPTS.includes(v)){ adminLog('Try: festival ' + OPTS.join(' | '), 'bad'); return; }
          setFestival(v); adminLog('Festival: ' + OPT_NAME[v] + (active ? ' · ' + INFO[active].name + ' is on' : ' · none today'), 'ok'); return;
        }
        if (game.adminOk && c === 'fireworks'){ adminLog('› ' + line, 'dim'); show(25); const f = focus(); if (f) for (let k = 0; k < 6; k++) FW.launch(f.x + rnd(-70, 70), f.z + rnd(-70, 70), rnd(55, 95), null, k * 0.4); adminLog('Fireworks!', 'ok'); return; }
        return _ra(line);
      });
    // minimap: the stall, event spots and the bus stops near you (drawn on top of the city)
    { const _mini = CROWD.mini;
      CROWD.mini = (mm, s, f, range) => {
        _mini(mm, s, f, range);
        if (game.inPlane || game.inSpace || game.mode !== 'free') return;
        const lim = range * 0.62, r = 1 / s;
        mm.fillStyle = '#2c8a95'; mm.beginPath(); for (const S of STOPS){ if (Math.abs(S.x - f.x) > lim || Math.abs(S.z - f.z) > lim) continue; mm.rect(S.x - 4 * r, S.z - 4 * r, 8 * r, 8 * r); } mm.fill();
        if (active && Math.abs(HUB.x - f.x) < lim * 1.3 && Math.abs(HUB.z - f.z) < lim * 1.3){ mm.fillStyle = INFO[active].col; mm.beginPath(); mm.arc(HUB.x, HUB.z, 9 * r, 0, TAU); mm.fill(); }
        if (EV && EV.spots){ mm.fillStyle = '#ffc14a'; mm.strokeStyle = '#1a0f2e'; mm.lineWidth = 2 * r; for (const p of EV.spots) if (!p.done){ mm.beginPath(); mm.arc(p.x, p.z, 8 * r, 0, TAU); mm.fill(); mm.stroke(); } }
        if (EV && EV.def.kind === 'kite'){ mm.fillStyle = '#ff4fa3'; mm.beginPath(); mm.arc(EV.kx, EV.kz, 9 * r, 0, TAU); mm.fill(); }
      }; }
    MAP_DRAWERS.push({
      places(add){ if (active) add({ id: 'fair', kind: 'fun', ic: 'star', col: INFO[active].col, x: HUB.x, z: HUB.z, name: INFO[active].name, what: 'Festival stall on Marina Beach', imp: 65, lk: 0.1, way: { x: HUB.x, z: HUB.z, name: INFO[active].name + ' fun' } }); },
      world(g, X, Z){ if (!active || !EV || !EV.spots) return; g.fillStyle = '#ffc14a'; g.strokeStyle = '#1a0f2e'; g.lineWidth = 2; for (const p of EV.spots) if (!p.done){ g.beginPath(); g.arc(X(p.x), Z(p.z), 6, 0, TAU); g.fill(); g.stroke(); } } });

    /* ---------- hooks ---------- */
    onHook('start', m => { evEnd(false, true); closeBoard(); for (const B of buses) B.on = false; for (const p of peds){ p.abB = null; p.abW = null; p.abX = null; }
      if (m === 'free' && active) setTimeout(() => { if (game.mode === 'free' && game.state === 'play' && active && !EV) banner(INFO[active].hi, INFO[active].sub, INFO[active].col); }, 4500); });
    onHook('play', dt => { trafficStep(dt); evTick(dt); showTick(dt); });
    let chkT = 0;
    onHook('frame', (realDt, dt) => {
      if ((chkT -= realDt) <= 0){ chkT = 20; const r = realFestival(); if (r !== realF){ realF = r; label(); } apply(); }
      festFrame(dt); boardStep(dt); drawIndicators();
      shelterGlow.material.color.setScalar(lerp(0.85, HDR * 0.8, nightK()));
      busGlowU.value = lerp(0.6, HDR * 1.3, nightK());
      if (game.state === 'menu' && !$('menu').hidden && (EVB.nT = (EVB.nT || 0) - realDt) <= 0){ EVB.nT = 0.5; newsCard(); }
    });
    label(); apply();
    return { TOBJ, FW, KITS, COW, KITE, get active(){ return active; }, get K(){ return K; }, setFestival, buses, STOPS, CROSS, peds: () => peds.filter(p => p.abW || p.abX || p.abB).length, evStart: id => { const d = active && EVENTS[active].find(e => e.id === id); if (d) evStart(d); return !!d; }, get EV(){ return EV; }, show, IND, indState };
  })();
}
