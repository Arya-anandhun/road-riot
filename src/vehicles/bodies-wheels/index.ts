// @ts-nocheck — converted from src/legacy/510-Z-ZZ-wheels-cabins-dirt.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, clamp, game, keys, onHook, override, wrap } from '@core';

/** boots exactly where src/legacy/510-Z-ZZ-wheels-cabins-dirt.js used to run (src/modules/index.ts) */
export const slot = '510-Z-ZZ-wheels-cabins-dirt';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly zzGlassMat: any;
  }
}

export function init(): void {
  const { GFX_HIGH, HDR, scene, camera, glassMat, chromeMat, RIMS, WR, V2, caliperGeo, weld, COP, SWAT, SURF,
    persist, parked, policePool, swatPool, isTouch } = LG;
  provide({ get zzGlassMat(){ return zzGlassMat; } });
  // ---
  /*@@JS_Z@@*/
  // ---
  /*@@JS_ZZ@@*/
  /* ================= group ZZ: better wheels, a cabin you can see into, and cars that get dirty =================
     Wheels: round tyres with bulging sidewalls, real grooves and a tread/lettering texture with a normal map, a slotted and
     drilled brake disc that glows when you brake hard from high speed, and a coloured calliper (Wheels tab: Callipers).
     Each wheel is 3–4 meshes (tyre + dark rim backing, rim, chrome, brake), no more than before.
     Cabins: the windows are now see-through glass with black frames and pillars; inside sit seats, a dashboard with dials
     that glow at night, a console, a steering wheel that turns with yours and a driver (cap or helmet, hands on the wheel).
     The whole cabin is ONE mesh per car (the steering wheel turns in its shader), hidden far away and in Driver view.
     Dirt: dust and mud are drawn by the paint's own shader (no extra meshes), heavier low down and around the wheels,
     using group S's dirt value (save.srDirt) so the car meet rating matches what you see. */
  const ZZ = { night: { value: 0 }, seq: 0, ms: 0, n: 0, saveT: 0, noInt: false, defU: { uZZDirt: { value: 0 }, uZZMud: { value: 0.4 } } };
  const ZZ_GLSL = `float zzH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// the lattice is turned at an odd angle so the noise never lines up with the car's flat panels into little squares (group AG)
float zzN(vec3 x){ x = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64) * x; vec3 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(zzH(i), zzH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(zzH(i + vec3(0.0, 1.0, 0.0)), zzH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(zzH(i + vec3(0.0, 0.0, 1.0)), zzH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(zzH(i + vec3(0.0, 1.0, 1.0)), zzH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
`;
  const zzRng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const zzDefOBC = THREE.Material.prototype.onBeforeCompile;

  // ---------- dirt in the shaders ----------
  // dust and mud shared by the paint and the wheels: roughness goes up and the shine goes away where the car is dirty
  const ZZ_DIRT_SURF = s => s.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.93, zzA);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - zzA * 0.9;')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef CLEARCOAT\nmaterial.clearcoat *= 1.0 - zzA;\n#endif');
  // paint: zzD = (top of the body, wheel z, wheel radius, 2 + the car's own dirt) on every vertex, so the grime can sit low down
  // and spray up behind each wheel; w < 1.5 means a mesh without it (then a plain height rule is used)
  function zzPaintOBC(sh, r){
    if (this.zzPrev) this.zzPrev(sh, r);
    Object.assign(sh.uniforms, this.zzU || ZZ.defU);
    sh.vertexShader = 'attribute vec4 zzD;\nvarying vec4 vZZ;\nvarying vec3 vZZp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZZ = zzD; vZZp = position;');
    sh.fragmentShader = 'uniform float uZZDirt, uZZMud;\nvarying vec4 vZZ;\nvarying vec3 vZZp;\n' + ZZ_GLSL + ZZ_DIRT_SURF(sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  // metallic paint: it gets deeper where the body curves away from you, with tiny flakes that show close up
  { float fc = abs(dot(normalize(vNormal), normalize(vViewPosition))), fd = 1.0 - smoothstep(2.5, 8.0, length(vViewPosition));
    diffuseColor.rgb *= mix(0.55, 1.08, smoothstep(0.05, 0.9, fc)); if (fd > 0.01) diffuseColor.rgb *= 1.0 + (zzH(floor(vZZp * 900.0)) - 0.5) * 0.11 * fd; }
  float zzA = 0.0;
  {
    float en = step(1.5, vZZ.w), T = mix(0.95, vZZ.x, en), Wz = mix(1.3, vZZ.y, en), R = mix(0.36, vZZ.z, en);
    float lvl = max(uZZDirt, max(vZZ.w - 2.0, 0.0) * en);
    if (lvl > 0.003){
      vec3 p = vZZp;
      float low = pow(clamp(1.0 - (p.y - 0.1) / max(T - 0.1, 0.25), 0.0, 1.0), 1.25), wh = 0.0;
      for (int k = 0; k < 2; k++){ float wz = k == 0 ? Wz : -Wz; vec2 d = vec2(p.z - wz, p.y - R); float L = length(d);
        wh = max(wh, exp(-pow((L - R * 1.3) / (R * 0.6), 2.0)) * mix(1.0, 0.4, smoothstep(-0.5 * R, 0.5 * R, d.x)) * (1.0 - smoothstep(R * 1.9, R * 2.9, p.y))); }
      float n1 = zzN(p * 2.6), n2 = zzN(p * vec3(5.0, 12.0, 2.6) + 4.1) * 0.7 + zzN(p * 23.0 + 2.3) * 0.3, n3 = zzN(p * 31.0 + 1.7) * 0.5 + zzN(p * 73.0 + 5.9) * 0.3 + zzN(p * 157.0 + 0.7) * 0.2;
      float m = clamp(max(low, wh), 0.0, 1.0);
      float film = lvl * (0.2 + 0.4 * n1) * (0.45 + 0.55 * m);
      float mud = clamp((m - (1.0 - lvl * 0.78)) * 3.2 + (n2 - 0.5) * 1.1 + (n3 - 0.5) * 0.4, 0.0, 1.0) * smoothstep(0.02, 0.2, lvl);
      // flecks thrown up above the mud line
      mud = max(mud, smoothstep(0.8 - lvl * 0.1, 0.88 - lvl * 0.1, zzN(p * vec3(40.0, 26.0, 18.0)) * 0.75 + zzN(p * 97.0 + 3.3) * 0.25) * smoothstep(0.15, 0.9, m + lvl * 0.25) * smoothstep(0.1, 0.4, lvl) * 0.85);
      vec3 dust = vec3(0.6, 0.53, 0.42), mc = mix(vec3(0.46, 0.38, 0.27), vec3(0.2, 0.14, 0.09), uZZMud);
      diffuseColor.rgb = mix(diffuseColor.rgb, dust * (0.85 + 0.3 * n3), clamp(film, 0.0, 0.72));
      diffuseColor.rgb = mix(diffuseColor.rgb, mc * (0.75 + 0.45 * n2), mud);
      zzA = clamp(max(film * 1.25, mud), 0.0, 1.0);
    }
  }`)).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n// the sun on shiny paint: bright, but not a white blob that hides the colour\n{ float zzM = max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b); if (zzM > 0.95) gl_FragColor.rgb *= (0.95 + 0.75 * (1.0 - exp(-(zzM - 0.95) * 0.45))) / zzM; }');
  }
  function zzPatchPaint(mat){
    if (!mat || mat.zzU || !mat.isMeshStandardMaterial) return mat;
    mat.zzU = { uZZDirt: { value: 0 }, uZZMud: { value: 0.4 } };
    if (mat.onBeforeCompile !== zzDefOBC && mat.onBeforeCompile !== zzPaintOBC) mat.zzPrev = mat.onBeforeCompile;
    mat.onBeforeCompile = zzPaintOBC; mat.customProgramCacheKey = function(){ return 'zzPaint' + (this.zzPrev ? this.zzPrev.toString() : ''); };
    mat.needsUpdate = true; return mat;
  }
  // wheels: an even film of dust and dried mud
  function zzPlainOBC(sh){
    Object.assign(sh.uniforms, this.zzU || ZZ.defU);
    sh.vertexShader = 'varying vec3 vZZp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZZp = position;');
    sh.fragmentShader = 'uniform float uZZDirt, uZZMud;\nvarying vec3 vZZp;\n' + ZZ_GLSL + ZZ_DIRT_SURF(sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float zzA = 0.0;
  if (uZZDirt > 0.003){ float n = zzN(vZZp * 9.0) * 0.5 + zzN(vZZp * 33.0) * 0.3 + zzN(vZZp * 89.0) * 0.2;
    zzA = clamp(uZZDirt * (0.3 + 1.1 * n) - 0.08, 0.0, 0.88);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.5, 0.43, 0.33), vec3(0.22, 0.16, 0.1), uZZMud) * (0.7 + 0.5 * n), zzA); }`));
  }
  function zzPlain(mat, dirt){
    mat.zzU = { uZZDirt: { value: dirt || 0 }, uZZMud: { value: 0.3 } }; mat.onBeforeCompile = zzPlainOBC; mat.customProgramCacheKey = () => 'zzPlain'; mat.needsUpdate = true; return mat;
  }

  // ---------- tyre texture: tread blocks, sidewall rings and invented lettering, plus a normal map made from a height map ----------
  // rows (v): 0–0.03 bead, 0.03–0.3 inner sidewall, 0.3–0.36 shoulder, 0.36–0.64 tread, then the same mirrored for the outer side
  const zzTyreTex = (() => {
    const W = 1024, H = 256, c = document.createElement('canvas'), hc = document.createElement('canvas'); c.width = hc.width = W; c.height = hc.height = H;
    const g = c.getContext('2d'), q = hc.getContext('2d'), Y = v => (1 - v) * H;
    const band = (v0, v1, col, hcol) => { g.fillStyle = col; g.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); q.fillStyle = hcol; q.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); };
    band(0, 1, '#1c1c20', '#808080');
    band(0, 0.03, '#0b0b0d', '#808080'); band(0.97, 1, '#0b0b0d', '#808080');
    // sidewall rings
    for (const [a, b] of [[0.03, 0.3], [0.7, 0.97]]){
      for (const f of [0.12, 0.2, 0.82, 0.9]){ const v = a + (b - a) * f; band(v, v + 0.006, '#26262b', '#b0b0b0'); }
    }
    // tread: chevron blocks with sipes, around 60 times
    const t0 = Y(0.64), t1 = Y(0.36), N = 60, bw = W / N;
    for (let i = 0; i < N; i++){
      const x = i * bw;
      g.fillStyle = '#0d0d10'; q.fillStyle = '#202020';
      for (const [y0, y1, dx] of [[t0, (t0 + t1) / 2, 1], [(t0 + t1) / 2, t1, -1]]){
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 3, y0); g.lineTo(x + 3 + dx * 6, y1); g.lineTo(x + dx * 6, y1); g.closePath(); g.fill();
        q.beginPath(); q.moveTo(x, y0); q.lineTo(x + 3, y0); q.lineTo(x + 3 + dx * 6, y1); q.lineTo(x + dx * 6, y1); q.closePath(); q.fill();
      }
      g.fillStyle = '#141417'; q.fillStyle = '#606060';
      for (const y of [t0 + (t1 - t0) * 0.22, t0 + (t1 - t0) * 0.78]){ g.fillRect(x + bw * 0.45, y - 4, 1.5, 8); q.fillRect(x + bw * 0.45, y - 4, 1.5, 8); }
    }
    // shoulder notches
    for (let i = 0; i < N; i++){ const x = i * bw + bw * 0.5; g.fillStyle = '#0e0e11'; q.fillStyle = '#303030';
      for (const [a, b] of [[0.3, 0.36], [0.64, 0.7]]){ g.fillRect(x, Y(b), 3, Y(a) - Y(b)); q.fillRect(x, Y(b), 3, Y(a) - Y(b)); } }
    // lettering on the outer sidewall, upside down so it reads round the rim (raised rubber, a touch lighter)
    const word = (txt, v, size, col) => {
      for (const k of [0, 0.5]) for (const [cv, cc] of [[g, col], [q, '#e0e0e0']]){
        cv.save(); cv.translate(W * (k + 0.25), Y(v)); cv.rotate(Math.PI); cv.font = `bold ${size}px Arial, sans-serif`; cv.textAlign = 'center'; cv.textBaseline = 'middle';
        cv.fillStyle = cc; cv.fillText(txt, 0, 0); cv.restore(); }
    };
    word('RIOT GRIP  ·  STREET RADIAL', 0.8, 26, '#5a5a62');
    word('225/45 R17  ·  91W  ·  TUBELESS', 0.89, 13, '#45454c');
    const map = new THREE.CanvasTexture(c); map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8;
    // normal map from the height map
    const hd = q.getImageData(0, 0, W, H).data, nc = document.createElement('canvas'); nc.width = W; nc.height = H;
    const ng = nc.getContext('2d'), out = ng.createImageData(W, H), od = out.data, hv = (x, y) => hd[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
      const dx = (hv(x + 1, y) - hv(x - 1, y)) * 2.2, dy = (hv(x, y + 1) - hv(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
      od[o] = (-dx / l * 0.5 + 0.5) * 255; od[o + 1] = (dy / l * 0.5 + 0.5) * 255; od[o + 2] = (1 / l * 0.5 + 0.5) * 255; od[o + 3] = 255;
    }
    ng.putImageData(out, 0, 0); const nrm = new THREE.CanvasTexture(nc); nrm.wrapS = THREE.RepeatWrapping;
    return { map, nrm };
  })();
  const zzTyreBase = () => new THREE.MeshStandardMaterial({ map: zzTyreTex.map, normalMap: zzTyreTex.nrm, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.86, metalness: 0, side: THREE.DoubleSide, envMap: game.envMap, envMapIntensity: 0.35, emissive: 0xff5a00, emissiveIntensity: 0 });
  const zzTyreShared = zzPlain(zzTyreBase(), 0.22);   // traffic and police tyres: a little road dust

  // ---------- tyre shape: a lathe with bulging sidewalls, rounded shoulders and real grooves (knobbly on chunky tyres) ----------
  const zzGeo = {};
  const zzKeepGeo = g => { g.userData.zzKeep = true; return g; };
  function zzTyreGeo(Ri, hw, hq, chunky, flip){
    const key = 'T' + [Ri, hw, hq, chunky, flip].join('|'); if (zzGeo[key]) return zzGeo[key];
    const Ro = WR, S = hq ? 64 : 36, sh = Math.min(0.05, (Ro - Ri) * 0.42), bul = Math.min(0.02, (Ro - Ri) * 0.16) * (chunky ? 1.25 : 1), inner = [];
    inner.push([Ri, -hw * 0.82, 0], [Ri + 0.006, -hw * 0.97, 0.03]);
    const n1 = hq ? 6 : 3;
    for (let k = 1; k <= n1; k++){ const s = k / (n1 + 1); inner.push([Ri + 0.006 + (Ro - sh - Ri - 0.006) * s, -hw - bul * Math.sin(Math.PI * s), 0.03 + 0.27 * s]); }
    const ns = hq ? 4 : 2;
    for (let k = 0; k <= ns; k++){ const a = k / ns * Math.PI / 2; inner.push([Ro - sh + sh * Math.sin(a), -hw + sh - sh * Math.cos(a) - bul * 0.25 * Math.cos(a), 0.3 + 0.06 * k / ns]); }
    const xt0 = -hw + sh, xt1 = hw - sh, tv = x => 0.36 + 0.28 * (x - xt0) / (xt1 - xt0), tread = [];
    const grooves = hq ? (hw > 0.17 ? [-0.6, -0.2, 0.2, 0.6] : [-0.5, 0, 0.5]) : [-0.4, 0.4], gw = 0.009, gd = chunky ? 0.011 : 0.007;
    for (const f of grooves){ const xc = f * xt1; for (const [r, x] of [[Ro, xc - gw], [Ro - gd, xc - gw * 0.55], [Ro - gd, xc + gw * 0.55], [Ro, xc + gw]]) tread.push([r, x, tv(x)]); }
    const P = [...inner, ...tread, ...inner.slice().reverse().map(([r, x, v]) => [r, -x, 1 - v])], NP = P.length;
    const pos = new Float32Array((S + 1) * NP * 3), uv = new Float32Array((S + 1) * NP * 2), idx = [];
    for (let i = 0; i <= S; i++){
      const a = i / S * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), ii = i % S;
      for (let j = 0; j < NP; j++){
        let [r, x, v] = P[j];
        if (chunky && r > Ro - sh * 0.6 && (ii + (x > 0 ? 1 : 0)) % 2) r -= 0.012;   // knobbly blocks
        const o = i * NP + j; pos[o * 3] = x; pos[o * 3 + 1] = r * ca; pos[o * 3 + 2] = r * sa; uv[o * 2] = flip ? 1 - i / S : i / S; uv[o * 2 + 1] = v;
      }
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < NP - 1; j++){ const a = i * NP + j, b = (i + 1) * NP + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j < NP; j++){ const a = j, b = S * NP + j; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return (zzGeo[key] = zzKeepGeo(g.toNonIndexed()));
  }
  // the tyre with the dark backing of the rim welded in (it samples the plain dark bead row of the tyre texture)
  function zzWheelSet(style, Ri, hw, hq, chunky){
    const key = 'W' + [style, Ri, hw, hq, chunky].join('|'); if (zzGeo[key]) return zzGeo[key];
    const G = LG.wkWheelGeo(style, Ri, hw), tyre = [];
    for (const flip of [false, true]){
      const parts = [zzTyreGeo(Ri, hw, hq, chunky, flip)];
      if (G.dark){ const d = G.dark.clone(), u = d.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.012); parts.push(d); }
      const w = weld(parts); w.computeBoundingSphere(); tyre.push(zzKeepGeo(w));
    }
    let rimT = null;
    if (!hq){ rimT = zzKeepGeo(G.chrome ? weld([G.rim, G.chrome]) : G.rim); rimT.computeBoundingSphere(); }
    return (zzGeo[key] = { tyre, rim: G.rim, chrome: G.chrome, rimT, deep: G.deep });
  }

  // ---------- brakes: a slotted, drilled disc with its bell, and a calliper over the top-back of the disc (one mesh) ----------
  const zzDiscTex = (() => {
    const S = 256, c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = S;
    const g = c.getContext('2d'), q = e.getContext('2d'), C = S / 2;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); q.fillStyle = '#000'; q.fillRect(0, 0, S, S);
    const ring = (r, col) => { g.beginPath(); g.arc(C, C, r, 0, 7); g.fillStyle = col; g.fill(); };
    ring(C, '#9c9ca4');
    for (let r = C * 0.55; r < C; r += 2.2){ g.beginPath(); g.arc(C, C, r, 0, 7); g.strokeStyle = `rgba(${r % 3 < 1.1 ? '255,255,255,.10' : '40,40,48,.18'})`; g.lineWidth = 1; g.stroke(); }
    // curved slots and three rings of drilled holes
    g.strokeStyle = '#2a2a30'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = 0; k < 6; k++){ const a = k / 6 * 6.283; g.beginPath(); g.arc(C, C, C * 0.8, a, a + 0.45); g.stroke(); }
    g.fillStyle = '#18181c';
    for (let k = 0; k < 36; k++){ const a = k / 36 * 6.283 + 0.25, r = C * (0.66 + (k % 3) * 0.1); g.beginPath(); g.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 2.6, 0, 7); g.fill(); }
    // glow map: the friction ring heats up (brighter in the middle of the ring), the bell stays dark
    const gr = q.createRadialGradient(C, C, C * 0.52, C, C, C); gr.addColorStop(0, '#000'); gr.addColorStop(0.15, '#a83a10'); gr.addColorStop(0.55, '#ffffff'); gr.addColorStop(0.92, '#c04a14'); gr.addColorStop(1, '#000');
    q.fillStyle = gr; q.beginPath(); q.arc(C, C, C, 0, 7); q.fill();
    q.fillStyle = '#000'; for (let k = 0; k < 36; k++){ const a = k / 36 * 6.283 + 0.25, r = C * (0.66 + (k % 3) * 0.1); q.beginPath(); q.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 2.6, 0, 7); q.fill(); }
    // the bell (hat) in the middle with lug holes
    ring(C * 0.5, '#5a5a62'); ring(C * 0.18, '#0c0c0e');
    g.fillStyle = '#202024'; for (let k = 0; k < 5; k++){ const a = k / 5 * 6.283; g.beginPath(); g.arc(C + Math.cos(a) * C * 0.32, C + Math.sin(a) * C * 0.32, 5, 0, 7); g.fill(); }
    const map = new THREE.CanvasTexture(c), glow = new THREE.CanvasTexture(e); map.anisotropy = 4; return { map, glow };
  })();
  const zzBrakeBase = () => new THREE.MeshStandardMaterial({ map: zzDiscTex.map, vertexColors: true, metalness: 0.55, roughness: 0.3, envMap: game.envMap, envMapIntensity: 0.9, emissive: 0xff3205, emissiveMap: zzDiscTex.glow, emissiveIntensity: 0 });
  const zzBrakeShared = zzBrakeBase();
  function zzBrakeGeo(Ri, hq, col, deep){
    const key = 'B' + [Ri, hq, col, deep].join('|'); if (zzGeo[key]) return zzGeo[key];
    const Rd = Ri - 0.035, xd = deep ? -0.012 : 0.018, parts = [], cols = [], white = new THREE.Color(1, 1, 1), cc = new THREE.Color(col);
    const push = (geo, c, uvFix) => { const g = geo.index ? geo.toNonIndexed() : geo; if (uvFix){ const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.03, 0.97); } parts.push(g); cols.push(c); };
    push(new THREE.CylinderGeometry(Rd, Rd, 0.026, hq ? 40 : 20).rotateZ(-Math.PI / 2).translate(xd, 0, 0), white);
    push(new THREE.CylinderGeometry(Rd * 0.5, Rd * 0.55, 0.05, hq ? 24 : 12).rotateZ(-Math.PI / 2).translate(xd + 0.03, 0, 0), white);
    // calliper: a rounded block bent round the edge of the disc
    const a0 = 0.62, a1 = 1.42, r0 = Rd - 0.065, r1 = Rd + 0.016, s = new THREE.Shape();
    s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true);
    const cal = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: hq ? 2 : 1, curveSegments: hq ? 10 : 5 });
    cal.rotateY(Math.PI / 2).translate(xd - 0.035, 0, 0);
    push(cal, cc, true);
    const g = weld(parts), n = g.attributes.position.count, ca = new Float32Array(n * 3); let o = 0;
    parts.forEach((p, i) => { const c = cols[i]; for (let k = 0; k < p.attributes.position.count; k++, o++){ ca[o * 3] = c.r; ca[o * 3 + 1] = c.g; ca[o * 3 + 2] = c.b; } });
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.computeBoundingSphere();
    return (zzGeo[key] = zzKeepGeo(g));
  }

  // ---------- the Callipers row in the Wheels tab (free colours) ----------
  LG.WK_SLOTS.cal = { tab: 'wheels', name: 'Callipers', free: 1, st: [['stock', 'Silver', 0, 0x8c9098], ['red', 'Red', 0, 0xd8202a], ['yellow', 'Yellow', 0, 0xf5c518], ['orange', 'Orange', 0, 0xff7a1a],
    ['pink', 'Pink', 0, 0xff4fa3], ['cyan', 'Cyan', 0, 0x5ef2ff], ['lime', 'Lime', 0, 0x9dff3a], ['blue', 'Blue', 0, 0x2f6bff], ['gold', 'Gold', 0, 0xc9a14a], ['black', 'Black', 0, 0x1c1c22]] };
  override('wkRate', function(id){
    const K = LG.wkOf(id); if (!K) return null; const n = Object.keys(K.f).filter(k => k !== 'rc' && k !== 'ride' && k !== 'cal').length;
    return n >= 5 ? [0.8, 'That body kit is WILD 🔥'] : n >= 3 ? [0.5, 'Love the kit and the wheels!'] : n >= 1 ? [0.25, K.f.rim ? 'Those rims though 👌' : 'Nice parts on it!'] : null;
  });
  wrap('renderETab', _zzRT => function(){ const r = _zzRT(); if (game.eTab === 'wheels') document.querySelectorAll('#eTabBox [data-wk="cal"]').forEach(b => {
      const S = LG.WK_SLOTS.cal.st.find(s => s[0] === b.dataset.wv); if (S && !b.querySelector('.wkDot')) b.insertAdjacentHTML('afterbegin', `<i class="wkDot" style="background:${LG.wkHex(S[3])}"></i>`); }); return r; });
  // group W places the wheels (tyre size, track, ride height); the meshes are built below for every car
  override('wkWheels', function(g, D, f){
    const ud = g.userData, T = LG.wkSt('tyre', f.tyre)[3], track = f.arch === 'wide' ? 0.06 : f.arch === 'flare' ? 0.03 : 0;
    for (const wh of ud.wheels){ const p = wh.pivot, sx = Math.sign(p.position.x) || 1, k0 = p.scale.y, fx = Math.abs(p.position.x) + 0.15 * k0, K = k0 * T.K;
      p.scale.setScalar(K); wh.baseY = D.WRk * T.K; p.position.y = wh.baseY; p.position.x = sx * (fx + track - T.hw * K); }
    if (T.K !== 1 || ud.wheelR) ud.wheelR = D.WRk * T.K;
    return (T.K - 1) * D.WRk;
  });
  const zzFree = geo => { if (geo && !geo.userData.zzKeep && !LG.wkSharedGeo.has(geo) && geo !== caliperGeo) geo.dispose(); };
  const ZZ_TRAFFIC_RIMS = ['steel', 'five', 'multi', 'stock', 'y', 'rally', 'turbine', 'split'];
  function zzWheels(g, spec, kind, f, opts){
    const ud = g.userData; if (ud.zzWh || !ud.wheels || ud.wheels.length !== 4 || !ud.dims) return; ud.zzWh = true;
    const own = kind === 'player' || kind === 'show', hq = own, rnd = zzRng(++ZZ.seq * 7919), T = LG.wkSt('tyre', f.tyre)[3];
    const chunky = f.tyre === 'chunky' || !!(spec && (spec.monster || spec.offroad));
    const style = f.rim || (own ? 'stock' : kind === 'police' ? 'steel' : ZZ_TRAFFIC_RIMS[Math.floor(rnd() * ZZ_TRAFFIC_RIMS.length)]);
    const G = zzWheelSet(style, T.Ri, T.hw, hq, chunky);
    const rimAuto = opts && opts.rim != null ? opts.rim : own ? RIMS.gold : kind === 'police' ? 0x1c1c22 : 0x6c7078;
    let rm = LG.wkRimMat(f.rc, rimAuto);
    const calS = f.cal && LG.WK_SLOTS.cal.st.find(s => s[0] === f.cal), calCol = calS ? calS[3] : own ? 0x8c9098 : kind === 'rival' ? 0xd8202a : 0x3c3e44;
    let tm = zzTyreShared, bm = zzBrakeShared;
    if (own){ tm = zzPlain(zzTyreBase(), 0); rm = zzPlain(rm.clone(), 0); bm = zzBrakeBase(); ud.hotTire = tm; ud.zzOwn = { tm, rm, bm }; }
    else if (!rm.zzU) zzPlain(rm, 0.12);
    const list = [];
    for (const wh of ud.wheels){
      const p = wh.pivot, spin = wh.spin, sx = Math.sign(p.position.x) || 1;
      for (const m of spin.children.slice()){ spin.remove(m); zzFree(m.geometry); }
      for (const c of p.children.slice()) if (c !== spin){ p.remove(c); zzFree(c.geometry); }
      const mk = (geo, mat, parent, shadow) => { const m = new THREE.Mesh(geo, mat); m.scale.x = sx; m.castShadow = !!shadow; m.receiveShadow = true; parent.add(m); return m; };
      const W = { tyre: mk(G.tyre[sx > 0 ? 0 : 1], tm, spin, true) };
      if (hq){ W.rim = mk(G.rim, rm, spin); if (G.chrome) W.chrome = mk(G.chrome, chromeMat, spin); }
      else W.rim = mk(G.rimT, rm, spin);
      W.brake = mk(zzBrakeGeo(T.Ri, hq, calCol, G.deep), bm, p);
      W.hi = W.tyre.geometry; W.lo = hq ? zzWheelSet(style, T.Ri, T.hw, false, chunky).tyre[sx > 0 ? 0 : 1] : null;
      list.push(W);
    }
    ud.zzW = list;
  }
  // traffic cars get their wheels before their far-away copy is made, so the copy and the instanced shapes match
  wrap('buildFar', _zzBF => function(g){ try { zzWheels(g, null, 'traffic', {}, null); } catch (e){ console.warn('zz wheels', e); } return _zzBF(g); });

  // ---------- see-through windows: dark glass with black frames and pillars ----------
  // zzG on the glass = (z from the middle pillar, height 0..1 up the glass, side -1..1 across, 1 when there is a middle pillar)
  const zzGlassMat = new THREE.MeshStandardMaterial({ color: 0x0c1018, metalness: 0.35, roughness: 0.05, envMap: game.envMap, envMapIntensity: 2.1, transparent: true, opacity: 0.5 });
  zzGlassMat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 zzG;\nattribute vec2 zzG2;\nvarying vec4 vZZg;\nvarying vec2 vZZe;\nvarying vec3 vZZn;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvZZn = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZZg = zzG; vZZe = zzG2;');
    sh.fragmentShader = 'varying vec4 vZZg;\nvarying vec2 vZZe;\nvarying vec3 vZZn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float side = step(0.6, abs(normalize(vZZn).x)), y = vZZg.y, zzF = 0.0;
  zzF = max(zzF, 1.0 - smoothstep(0.07, 0.12, y));
  zzF = max(zzF, smoothstep(0.86, 0.93, y));
  zzF = max(zzF, (1.0 - side) * smoothstep(0.86 - 0.2 * y, 0.92 - 0.2 * y, abs(vZZg.z)));
  zzF = max(zzF, side * vZZg.w * (1.0 - smoothstep(0.035, 0.05, abs(vZZg.x))));
  zzF = max(zzF, side * (1.0 - smoothstep(0.06, 0.085, vZZe.x)));
  zzF = max(zzF, side * (1.0 - smoothstep(0.1, 0.13, vZZe.y)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.012, 0.016), zzF);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.45, zzF);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.1, zzF);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat zzFr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);\ngl_FragColor = vec4( outgoingLight, mix(clamp(diffuseColor.a + zzFr * 0.45, 0.0, 1.0), 1.0, zzF) );');
  };
  zzGlassMat.customProgramCacheKey = () => 'zzGlass';
  function zzGlass(g){
    const ud = g.userData, cab = ud.cabin, D = ud.dims; if (!cab || !D || cab.material !== glassMat) return;
    const geo = cab.geometry, p = geo.attributes.position, n = p.count, zr = D.cz - D.cl / 2, ez = D.zf - 0.85;
    const hasB = D.cl > 1.7 && ez - 0.47 > zr + 0.35, zB = hasB ? ez - 0.47 : -99, cb = D.t - 0.05;
    let top = cb + 0.1; for (let i = 0; i < n; i++) top = Math.max(top, p.getY(i));
    const a = new Float32Array(n * 4), hx = D.cw / 2;
    for (let i = 0; i < n; i++){ a[i * 4] = p.getZ(i) - zB; a[i * 4 + 1] = (p.getY(i) - cb) / (top - cb); a[i * 4 + 2] = p.getX(i) / hx; a[i * 4 + 3] = hasB ? 1 : 0; }
    geo.setAttribute('zzG', new THREE.BufferAttribute(a, 4));
    // signed distance (m) inside the sloping front and back edges of the side window, so the A and C pillars show from the side
    const yT = D.t + D.ch * 0.9, lineD = (z0, y0, z1, y1, s) => { const dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy); return (z, y) => s * ((z - z0) * dy - (y - y0) * dz) / l; };
    const fE = lineD(D.zf + 0.62, cb, D.zf - 0.35, yT, -1), rE = lineD(zr - 0.45, cb, zr + 0.05, D.t + D.ch * 0.8, 1), b2 = new Float32Array(n * 2);
    for (let i = 0; i < n; i++){ b2[i * 2] = fE(p.getZ(i), p.getY(i)); b2[i * 2 + 1] = rE(p.getZ(i), p.getY(i)); }
    geo.setAttribute('zzG2', new THREE.BufferAttribute(b2, 2));
    cab.material = zzGlassMat; cab.castShadow = false; ud.zzGlass = true;
  }
  // cracked glass is put back to plain glass when the car is fixed: put the see-through glass back instead
  wrap('repairCar', _zzRep => function(c){ const r = _zzRep(c); const ud = c && c.mesh && c.mesh.userData; if (ud && ud.zzGlass && ud.cabin && ud.cabin.material === glassMat) ud.cabin.material = zzGlassMat; return r; });

  // ---------- the cabin: seats, dashboard, dials, console, steering wheel and a driver, merged into one mesh ----------
  // zzK per vertex = (turns with the steering wheel, part of the driver, glows at night)
  function zzIntOBC(sh){
    Object.assign(sh.uniforms, this.zzU, { uZZNight: ZZ.night });
    sh.vertexShader = 'attribute vec3 zzK;\nuniform float uZZS, uZZDrv;\nuniform vec3 uZZC, uZZA;\nvarying float vZZg;\n' +
      'vec3 zzRot(vec3 v, float a){ float c = cos(a), s = sin(a); return v * c + cross(uZZA, v) * s + uZZA * dot(uZZA, v) * (1.0 - c); }\n' +
      sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (zzK.x > 0.5) objectNormal = zzRot(objectNormal, uZZS);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (zzK.x > 0.5) transformed = uZZC + zzRot(transformed - uZZC, uZZS);\nif (zzK.y > 0.5 && uZZDrv < 0.5) transformed = vec3(0.0);\nvZZg = zzK.z;');
    sh.fragmentShader = 'uniform float uZZNight;\nvarying float vZZg;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - vZZg * 0.8;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vZZg * (0.15 + uZZNight * 2.4);');
  }
  const zzM4 = new THREE.Matrix4(), zzQ = new THREE.Quaternion(), zzE = new THREE.Euler(), zzV1 = new THREE.Vector3(), zzV2 = new THREE.Vector3(), zzUp = new THREE.Vector3(0, 1, 0);
  const ZZ_SKIN = [0x8d5a3b, 0x6b4128, 0xa8714a, 0xc48a5c, 0x5a3622, 0x7a4a30];
  const ZZ_SHIRT = [0xf2f2f2, 0x2f6bff, 0xd8202a, 0x3a8a4a, 0xffd166, 0x6a4a8a, 0x2a2a30, 0xff8a5c, 0x5ef2ff, 0x9a9a9a];
  const ZZ_SEAT = [0x1e1e22, 0x1e1e22, 0x6e4128, 0x7a1c22, 0x44444c, 0x2a3442];
  function zzInterior(g, spec, kind){
    const ud = g.userData, D = ud.dims; if (!D || !ud.bodyG || ud.zzInt) return;
    if (kind === 'traffic' && (!GFX_HIGH || isTouch)) return;   // Low quality and phones: street traffic keeps empty cabins
    const { t, ch, cw, cz, cl, zf, bev } = D, hq = kind !== 'traffic', driver = kind !== 'show', rnd = zzRng(++ZZ.seq * 104729);
    const dx = -cw * 0.23, ez = zf - 0.85, B = t + 0.05, Bs = t + bev * 0.8 + 0.025, ey = Math.max(B + 0.2, Math.min(Bs + 0.21, t + ch * 0.9 - 0.13)), zr = cz - cl / 2;
    const yG0 = t - 0.05, zG0 = zf + 0.62, yG1 = t + ch * 0.9, zG1 = zf - 0.35, zD = zG0 + (B - yG0) / (yG1 - yG0) * (zG1 - zG0);
    const L = [], seg = hq ? 1 : 0;
    const put = (geo, x, y, z, rx, ry, rz, col, k, sc) => { const gg = geo.index ? geo.toNonIndexed() : geo; zzM4.compose(zzV1.set(x, y, z), zzQ.setFromEuler(zzE.set(rx || 0, ry || 0, rz || 0)), zzV2.set(...(sc || [1, 1, 1]))); gg.applyMatrix4(zzM4); L.push({ g: gg, c: col, k: k || [0, 0, 0] }); };
    const rod = (a, b, r, col, k) => { const d = zzV1.copy(b).sub(a), len = d.length(), gg = new THREE.CylinderGeometry(r, r * 0.88, len, hq ? 8 : 5, 1).translate(0, len / 2, 0); gg.applyMatrix4(zzM4.makeRotationFromQuaternion(zzQ.setFromUnitVectors(zzUp, d.normalize()))); gg.translate(a.x, a.y, a.z); L.push({ g: gg.toNonIndexed(), c: col, k: k || [0, 0, 0] }); };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a, b) => new THREE.SphereGeometry(r, a || (hq ? 12 : 7), b || (hq ? 8 : 5));
    const seatC = kind === 'police' ? 0x1e1e22 : ZZ_SEAT[Math.floor(rnd() * ZZ_SEAT.length)], dash = 0x1c1c21, trim = 0x2c2c33;
    // dashboard top, the hood over the dials, two glowing dials and a centre screen
    const dl = Math.max(0.2, zD - 0.02 - (zf - 0.36)), dw = cw * 0.9;
    put(box(dw, 0.1, dl), 0, B - 0.03, zf - 0.36 + dl / 2, 0, 0, 0, dash);
    put(new THREE.CylinderGeometry(0.13, 0.13, 0.3, hq ? 14 : 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), dx, B + 0.02, zf - 0.27, 0, 0, 0, trim, [0, 0, 0], [1, 0.55, 0.7]);
    for (const o of [-0.07, 0.07]) put(new THREE.CircleGeometry(0.048, hq ? 16 : 8), dx + o, B + 0.035, zf - 0.335, 0, Math.PI, 0, kind === 'police' ? 0xff8a5c : 0x7ff3ff, [0, 0, 1]);
    put(box(0.24, 0.13, 0.015), 0, B + 0.07, zf - 0.3, -0.25, 0, 0, 0x4aa8ff, [0, 0, 1]);
    put(box(0.18, 0.016, 0.02), 0, B + 0.07, zf - 0.29, -0.25, 0, 0, trim);
    // centre console with a gear lever
    put(box(0.2, 0.2, 0.7), 0, B - 0.2, zf - 0.75, 0, 0, 0, trim); put(ball(0.03), 0, B - 0.03, ez - 0.05, 0, 0, 0, 0x101012); put(box(0.015, 0.1, 0.015), 0, B - 0.09, ez - 0.05, 0, 0, 0, 0x2a2a30);
    // rear-view mirror, and a fabric headliner under the painted roof (it follows the roof's curve)
    put(box(0.24, 0.06, 0.03), 0, t + ch * 0.9 - 0.1, zf - 0.2, 0, 0, 0, 0x16161a);
    { const hs = new THREE.Shape(), d = 0.035, z0 = zr + 0.16, z1 = zf - 0.46;
      hs.moveTo(z0, t + ch * 0.8 - d); hs.splineThru([V2(cz - 0.1, t + ch - d), V2(z1, t + ch * 0.9 - d)]); hs.lineTo(z1, t + ch * 0.9 - d - 0.018);
      hs.splineThru([V2(cz - 0.1, t + ch - d - 0.018), V2(z0, t + ch * 0.8 - d - 0.018)]); hs.lineTo(z0, t + ch * 0.8 - d);
      const hw = cw * 0.72, hg = new THREE.ExtrudeGeometry(hs, { depth: hw, bevelEnabled: false, curveSegments: hq ? 8 : 4 }); hg.rotateY(-Math.PI / 2); hg.translate(hw / 2, 0, 0);
      L.push({ g: hg, c: 0x5a5862, k: [0, 0, 0] }); }
    // seats: backs and headrests stand above the window line, the cushions hide inside the body
    const cy = Math.max(t - 0.5, ey - 0.72);   // height of the seat cushions
    const seat = x => { const top = ey - 0.06, bot = cy - 0.02, h = top - bot;
      put(box(0.46, 0.15, 0.5), x, cy, ez - 0.08, -0.1, 0, 0, seatC); if (hq) for (const s of [-1, 1]) put(box(0.08, 0.19, 0.46), x + s * 0.21, cy + 0.02, ez - 0.08, -0.1, 0, 0, seatC);
      put(box(0.46, h, 0.1), x, bot + h / 2, ez - 0.34, -0.16, 0, 0, seatC);
      if (hq) for (const s of [-1, 1]) put(box(0.07, h * 0.7, 0.14), x + s * 0.22, bot + h * 0.4, ez - 0.31, -0.16, 0, 0, seatC);
      put(box(0.25, 0.16, 0.08), x, ey + 0.05, ez - 0.43, -0.12, 0, 0, seatC);
      put(box(0.04, 0.06, 0.04), x, ey - 0.04, ez - 0.43, 0, 0, 0, 0x3a3a40); };
    seat(dx); seat(-dx);
    if (cl > 1.6 && ez - 1.05 > zr + 0.12){ const zb = Math.max(zr + 0.2, ez - 1.0), top = Math.min(ey - 0.12, t + ch * 0.75 - 0.08), bot = cy - 0.02, h = top - bot; put(box(cw * 0.78, 0.16, 0.42), 0, cy, zb + 0.24, -0.08, 0, 0, seatC);
      if (h > 0.12){ put(box(cw * 0.78, h, 0.12), 0, bot + h / 2, zb, -0.12, 0, 0, seatC); for (const s of [-1, 1]) put(box(0.22, 0.13, 0.07), s * cw * 0.24, top + 0.06, zb - 0.03, -0.1, 0, 0, seatC); } }
    // steering wheel: rim, three spokes and a hub, tilted towards the driver; it turns in the shader
    const tilt = 0.36, C = new THREE.Vector3(dx, B - 0.11, ez + 0.43), A = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
    const W0 = L.length;
    L.push({ g: new THREE.TorusGeometry(0.17, 0.019, hq ? 8 : 4, hq ? 28 : 14).toNonIndexed(), c: 0x141416, k: [1, 0, 0] });
    for (const a of [0, Math.PI, -Math.PI / 2]){ const s = box(0.13, 0.03, 0.014).toNonIndexed(); s.rotateZ(a).translate(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.004); L.push({ g: s, c: 0x202024, k: [1, 0, 0] }); }
    L.push({ g: new THREE.CylinderGeometry(0.055, 0.06, 0.04, hq ? 14 : 8).rotateX(Math.PI / 2).toNonIndexed(), c: 0x18181b, k: [1, 0, 0] });
    const wm = new THREE.Matrix4().compose(C, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), new THREE.Vector3(1, 1, 1));
    for (let i = W0; i < L.length; i++) L[i].g.applyMatrix4(wm);
    put(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 8), dx, B - 0.2, ez + 0.55, Math.PI / 2 + tilt, 0, 0, 0x18181b);
    // the driver: cap (or helmet for racers, police cap for police), shirt, hands at ten to two on the wheel
    if (driver){
      const skin = ZZ_SKIN[Math.floor(rnd() * ZZ_SKIN.length)], dk = [0, 1, 0], hk = [1, 1, 0];
      const shirt = kind === 'police' ? 0xb49a6a : kind === 'rival' ? [0xd8202a, 0x2f6bff, 0xffd166, 0x1c1c22, 0x9dff3a][Math.floor(rnd() * 5)] : ZZ_SHIRT[Math.floor(rnd() * ZZ_SHIRT.length)];
      const hx = dx, hy = ey + 0.03, hz = ez - 0.06, helmet = kind === 'rival' || (kind === 'player' && game.mode === 'race' && !game.player);
      // torso: a rounded, slightly tapered body leaning back into the seat, with soft shoulders
      const hip = cy + 0.13, sh = ey - 0.17, tl = sh - hip;
      put(new THREE.CylinderGeometry(0.2, 0.165, tl, hq ? 14 : 8), dx, (sh + hip) / 2, ez - 0.19, -0.16, 0, 0, shirt, dk, [1, 1, 0.6]);
      // legs: thighs along the cushion, shins down to the pedals, and shoes
      const jeans = kind === 'police' ? 0x8a744c : [0x27344f, 0x2c2c32, 0x4a4238, 0x3a4a66][Math.floor(rnd() * 4)];
      for (const s of [-1, 1]){ const A0 = new THREE.Vector3(dx + s * 0.09, hip, ez - 0.16), K = new THREE.Vector3(dx + s * 0.13, hip + 0.09, ez + 0.26), F = new THREE.Vector3(dx + s * 0.11, hip - 0.2, ez + 0.56);
        rod(A0, K, 0.082, jeans, dk); put(ball(0.074), K.x, K.y, K.z, 0, 0, 0, jeans, dk); rod(K, F, 0.066, jeans, dk); put(box(0.085, 0.07, 0.22), F.x, F.y - 0.02, F.z + 0.05, -0.35, 0, 0, 0x1a1a1e, dk); }
      put(new THREE.SphereGeometry(0.2, hq ? 14 : 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), dx, ey - 0.175, ez - 0.155, -0.16, 0, 0, shirt, dk, [1, 0.42, 0.6]);
      put(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 8), hx, ey - 0.12, hz - 0.02, 0, 0, 0, skin, dk);
      if (helmet){
        const hc = [0xffffff, 0xd8202a, 0xffd166, 0x5ef2ff, 0xff4fa3, 0x1c1c22][Math.floor(rnd() * 6)];
        put(ball(0.135, hq ? 16 : 8, hq ? 12 : 6), hx, hy + 0.01, hz, 0, 0, 0, hc, dk);
        put(new THREE.SphereGeometry(0.138, hq ? 12 : 6, 4, Math.PI / 2 - 0.95, 1.9, 1.15, 0.6), hx, hy + 0.01, hz, 0, 0, 0, 0x0a0c12, dk);
      } else {
        put(ball(0.095), hx, hy, hz, 0, 0, 0, skin, dk, [0.92, 1.05, 1]);
        if (hq){ // a face: jaw, nose, ears, eyes, eyebrows and hair at the back
          put(ball(0.07), hx, hy - 0.045, hz + 0.018, 0, 0, 0, skin, dk, [0.95, 0.8, 1]); put(ball(0.016, 8, 6), hx, hy - 0.012, hz + 0.1, 0, 0, 0, skin, dk, [0.8, 1.3, 1]);
          put(ball(0.088), hx, hy + 0.005, hz - 0.022, 0, 0, 0, 0x15110e, dk, [1.03, 1.02, 0.98]); put(box(0.04, 0.007, 0.01), hx, hy - 0.052, hz + 0.087, 0, 0, 0, 0x6a3428, dk);
          for (const s of [-1, 1]){ put(ball(0.02, 8, 6), hx + s * 0.088, hy - 0.008, hz + 0.004, 0, 0, 0, skin, dk, [0.5, 1.2, 0.9]); put(ball(0.013, 8, 6), hx + s * 0.033, hy + 0.008, hz + 0.084, 0, 0, 0, 0xf4f0ea, dk); put(ball(0.007, 6, 5), hx + s * 0.033, hy + 0.007, hz + 0.095, 0, 0, 0, 0x1a1210, dk); put(box(0.032, 0.007, 0.01), hx + s * 0.033, hy + 0.027, hz + 0.088, 0, 0, s * -0.1, 0x15110e, dk); } }
        const capCol = kind === 'police' ? 0x2a2f4a : kind === 'player' ? 0xff4fa3 : rnd() < 0.45 ? [0xffffff, 0x2f6bff, 0xd8202a, 0x1c1c22][Math.floor(rnd() * 4)] : 0x15110e;
        const isCap = kind === 'police' || kind === 'player' || capCol !== 0x15110e;
        put(new THREE.SphereGeometry(0.1, hq ? 12 : 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), hx, hy + 0.012, hz - 0.006, -0.12, 0, 0, capCol, dk);
        if (isCap) put(new THREE.CylinderGeometry(0.085, 0.09, 0.012, hq ? 12 : 7, 1, false, -Math.PI / 2, Math.PI), hx, hy + 0.035, hz + 0.05, 0.12, 0, 0, capCol, dk, [1, 1, 1.15]);
      }
      // arms: upper arms stay with the body, forearms and hands turn with the wheel
      for (const s of [-1, 1]){
        const S = new THREE.Vector3(dx + s * 0.18, ey - 0.21, ez - 0.16), H = new THREE.Vector3(s * 0.155, 0.075, -0.02).applyMatrix4(wm);
        const E = S.clone().add(H).multiplyScalar(0.5).add(new THREE.Vector3(s * 0.08, -0.12, -0.02));
        rod(S, E, 0.05, shirt, dk); rod(E, H, 0.036, skin, hk); put(ball(0.058, hq ? 10 : 6, hq ? 8 : 5), S.x, S.y, S.z, 0, 0, 0, shirt, dk); put(ball(0.045, hq ? 10 : 6, hq ? 8 : 5), E.x, E.y, E.z, 0, 0, 0, shirt, dk);
        put(ball(0.038, hq ? 8 : 5, hq ? 6 : 4), H.x, H.y, H.z, 0, 0, 0, skin, hk);
      }
    }
    // merge everything into one geometry: position, normal, colour and zzK
    let n = 0; for (const p of L){ if (!p.g.attributes.normal) p.g.computeVertexNormals(); n += p.g.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kk = new Float32Array(n * 3), c3 = new THREE.Color();
    let o = 0;
    for (const p of L){ const c = p.g.attributes.position.count; pos.set(p.g.attributes.position.array, o * 3); nor.set(p.g.attributes.normal.array, o * 3); c3.setHex(p.c);
      for (let i = 0; i < c; i++){ const j = (o + i) * 3; col[j] = c3.r; col[j + 1] = c3.g; col[j + 2] = c3.b; kk[j] = p.k[0]; kk[j + 1] = p.k[1]; kk[j + 2] = p.k[2]; }
      o += c; p.g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('zzK', new THREE.BufferAttribute(kk, 3)); geo.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 });
    mat.zzU = { uZZS: { value: 0 }, uZZDrv: { value: 1 }, uZZC: { value: C }, uZZA: { value: A } }; mat.onBeforeCompile = zzIntOBC; mat.customProgramCacheKey = () => 'zzInt';
    const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; m.userData.zzInt = true; ud.bodyG.add(m); ud.zzInt = m;
  }
  // the driver's view has its own cockpit: hide this one while you sit in it
  wrap('povRig', _zzPov => function(mesh){ const had = mesh && mesh.userData.pov, P = _zzPov(mesh); if (P && !had && mesh.userData.zzInt) P.hide.push(mesh.userData.zzInt); return P; });

  // ---------- paint: give every painted part the measurements the dirt shader needs ----------
  function zzPaintCar(g, spec, kind){
    const ud = g.userData; if (!ud.bodyMat) return;
    const mats = new Set([ud.bodyMat]); if (ud.roof && ud.roof.material && ud.roof.material.isMeshStandardMaterial) mats.add(ud.roof.material);
    for (const m of mats) zzPatchPaint(m);
    let T = ud.dims ? ud.dims.t : 0, Wz = 1.3, R = ud.wheelR || WR;
    if (!T){ const b = new THREE.Box3().setFromObject(ud.bodyG || g); T = Math.max(0.6, (b.max.y - g.position.y) * 0.55); }
    if (ud.wheels && ud.wheels.length) Wz = Math.max(...ud.wheels.map(w => Math.abs(w.pivot.position.z)));
    const rnd = zzRng(++ZZ.seq * 31337), big = spec && spec.size && spec.size[2] > 5;
    const base = kind === 'traffic' ? (spec && (spec.auto || big) ? 0.15 + rnd() * 0.35 : rnd() < 0.35 ? 0.02 : 0.05 + rnd() * 0.25) : kind === 'police' ? 0.06 : kind === 'rival' ? rnd() * 0.15 : 0;
    ud.zzDims = [T, Wz, R, 2 + base];
    g.traverse(o => { if (o.isMesh && mats.has(o.material)) zzAttr(o.geometry, ud.zzDims); });
  }
  function zzAttr(geo, v){
    const n = geo.attributes.position.count; let a = geo.attributes.zzD;
    if (!a || a.count !== n){ a = new THREE.BufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('zzD', a); }
    for (let i = 0; i < n; i++) a.setXYZW(i, v[0], v[1], v[2], v[3]); a.needsUpdate = true;
  }
  // stickers sit on the paint, so they get the same dirt (they live on your own cars only)
  const ZZ_STK = { uZZDirt: { value: 0 }, uZZMud: { value: 0.4 } };
  wrap('dressCar', _zzDress => function(g, id){ const r = _zzDress(g, id); const ud = g && g.userData;
      if (ud && ud.eStk && ud.zzDims) for (const m of ud.eStk){ if (!m.material.zzU){ zzPatchPaint(m.material); m.material.zzU = ZZ_STK; } zzAttr(m.geometry, ud.zzDims); }
      return r; });

  // ---------- every car goes through here once it is built ----------
  const zzDirtOf = id => (game.save.srDirt && game.save.srDirt[id]) || 0, zzMudOf = id => (game.save.zzMud && game.save.zzMud[id] != null ? game.save.zzMud[id] : 0.35);
  function zzSetDirt(ud, d, mud){
    if (ud.bodyMat && ud.bodyMat.zzU){ ud.bodyMat.zzU.uZZDirt.value = d; ud.bodyMat.zzU.uZZMud.value = mud; }
    if (ud.roof && ud.roof.material && ud.roof.material.zzU && ud.roof.material !== ud.bodyMat){ ud.roof.material.zzU.uZZDirt.value = d; ud.roof.material.zzU.uZZMud.value = mud; }
    const O = ud.zzOwn; if (O){ O.tm.zzU.uZZDirt.value = Math.min(1, d * 1.3 + 0.03); O.tm.zzU.uZZMud.value = mud; O.rm.zzU.uZZDirt.value = d; O.rm.zzU.uZZMud.value = mud; }
  }

    wrap('makeCar', _zzMake => function(spec, color, kind, target, opts){
      const g = _zzMake(spec, color, kind, target, opts);
      const t0 = performance.now();
      try {
        const ud = g && g.userData, car = ud && spec && spec.size && spec.cabin && !spec.bike && !spec.auto && !spec.tank;
        if (car) zzWheels(g, spec, kind, ud.wkFit || {}, opts || {});
        if (ud && !(spec && spec.tank)) zzPaintCar(g, spec, kind);
        if (car && ud.dims){ zzGlass(g); zzInterior(g, spec, kind); }
        if (ud && kind === 'show' && spec && game.save.owned && game.save.owned.includes(spec.id)) zzSetDirt(ud, zzDirtOf(spec.id), zzMudOf(spec.id));
      } catch (e){ console.warn('zz', e); }
      ZZ.ms += performance.now() - t0; ZZ.n++;
      return g;
    });

  // cars that were built before this code ran (the first traffic, parked cars, the police pool, the car meet) are dressed now
  function zzRetro(g, spec, kind){
    const ud = g && g.userData; if (!ud || ud.zzDims || !ud.bodyMat) return;
    try {
      const car = !!(ud.dims && ud.wheels && ud.wheels.length === 4 && !(spec && (spec.bike || spec.auto || spec.tank)));
      if (car) zzWheels(g, spec, kind, {}, {});
      zzPaintCar(g, spec, kind);
      if (car){ zzGlass(g); zzInterior(g, spec, kind); }
    } catch (e){ console.warn('zz retro', e); }
  }
  { const known = new Map();
    for (const c of game.traffic) known.set(c.mesh, [c.spec, 'traffic']); for (const c of parked) known.set(c.mesh, [c.spec, 'traffic']);
    for (const c of game.police) known.set(c.mesh, [c.spec, 'police']); for (const m of policePool) known.set(m, [COP, 'police']); for (const m of swatPool) known.set(m, [SWAT, 'police']);
    for (const [m, [sp, k]] of known) zzRetro(m, sp, k);
    const more = []; scene.traverse(o => { if (o.userData && o.userData.bodyG && o.userData.bodyMat && !o.userData.zzDims && !known.has(o)) more.push(o); });
    for (const o of more) zzRetro(o, null, o.userData.bar ? 'police' : 'traffic');
    if (typeof LG.RRUI !== 'undefined' && LG.RRUI.S) LG.RRUI.S.key = null;   // the menu car is built again with the new look
  }
  // ---------- every frame, per car: steering wheel, who sits inside, near/far detail, your car's dirt and hot brakes ----------
  const _zzCam = new THREE.Vector3();

    wrap('syncMesh', _zzSync => function(c, pitch){
      _zzSync(c, pitch);
      const ud = c.mesh && c.mesh.userData; if (!ud || (!ud.zzInt && !ud.zzW)) return;
      const d2 = c.mesh.position.distanceToSquared(camera.position), me = c === game.player;
      const I = ud.zzInt;
      if (I){
        I.visible = !ZZ.noInt && d2 < (ud.zzW && ud.zzOwn ? 70 * 70 : 45 * 45) && !(game.povOn === c && game.camMode === 3);
        if (I.visible){ const U = I.material.zzU; U.uZZS.value = -(c.steerVis || 0) * 1.6; U.uZZDrv.value = (me ? !game.onFoot : !c.fixed && !parked.includes(c)) ? 1 : 0; }
      }
      const W = ud.zzW;
      if (W && !me && W[0].lo){ const far = d2 > 55 * 55; if (far !== !!ud.zzFar){ ud.zzFar = far; for (const w of W){ w.tyre.geometry = far ? w.lo : w.hi; w.brake.visible = !far; if (w.chrome) w.chrome.visible = !far; } } }
      if (me && W){
        // a car you took from the street gets its own tyre/brake materials the first time you drive it
        if (!ud.zzOwn){ const tm = zzPlain(zzTyreBase(), 0), rm = zzPlain(W[0].rim.material.clone(), 0), bm = zzBrakeBase(); ud.zzOwn = { tm, rm, bm }; ud.hotTire = tm; for (const w of W){ w.tyre.material = tm; w.rim.material = rm; w.brake.material = bm; } }
        // brakes: hard braking from high speed heats the discs until they glow, then they cool down over several seconds
        const vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h), hard = keys.brake && !game.onFoot && !game.inPlane && vF > 9;
        ud.zzHeat = clamp((ud.zzHeat || 0) + (hard ? game.gdt * (vF / 28) * 0.9 : -game.gdt * 0.11), 0, 1);
        ud.zzOwn.bm.emissiveIntensity = Math.pow(ud.zzHeat, 1.6) * HDR * 1.7;
        const id = game.player.owned && game.player.spec && game.player.spec.id; zzSetDirt(ud, id ? zzDirtOf(id) : 0, id ? zzMudOf(id) : 0.35);
        ZZ_STK.uZZDirt.value = id ? zzDirtOf(id) : 0; ZZ_STK.uZZMud.value = id ? zzMudOf(id) : 0.35;
      }
    });
  onHook('frame', () => { const k = clamp((game.darkness - 0.25) / 0.45, 0, 1); ZZ.night.value = k; });

  // ---------- dirt builds up off the road and washes off in rain or at a mechanic ----------
  onHook('play', (dt, speed) => {
    if (!game.player || !game.player.owned || game.onFoot || game.inPlane || !game.player.spec || !game.player.surf) return;
    const D = game.save.srDirt || (game.save.srDirt = {}), M = game.save.zzMud || (game.save.zzMud = {}), id = game.player.spec.id, s = game.player.surf, nm = s.name || '';
    let d = D[id] || 0, mud = M[id] != null ? M[id] : 0.35; const d0 = d;
    if (s !== SURF.road && nm !== 'water'){
      if (speed > 2){ const k = nm === 'sand' || nm === 'dirt' || nm === 'gravel' || nm === 'red soil' ? 0.00045 : nm === 'mud' ? 0.0006 : 0.00012; d += dt * speed * k;
        const tgt = nm === 'mud' || (game.rainI > 0.4 && nm !== 'sand') ? 1 : nm === 'grass' || nm === 'dry grass' || nm === 'sugarcane' ? 0.55 : nm === 'red soil' ? 0.5 : 0.15;
        mud += (tgt - mud) * Math.min(1, dt * speed * 0.004); }
    } else if (nm === 'water' && speed > 2) d -= dt * speed * 0.0012;   // splashing through a river rinses it a bit
    else {
      if (game.rainI > 0.2) d -= dt * 0.0012 * game.rainI * (speed > 3 ? 1 : 0.6);      // rain slowly washes it off (group S washes a little more while you drive)
      else if (speed > 3 && d < 0.18) d += dt * speed * 0.000012;              // a little grime from the road
    }
    d = clamp(d, 0, 1); mud = clamp(mud, 0, 1);
    if (Math.abs(d - d0) > 1e-6 || M[id] !== mud){ D[id] = d; M[id] = mud; if ((ZZ.saveT -= dt) <= 0){ ZZ.saveT = 30; persist(); } }
  });
  const zzWash = () => { if (!game.player || !game.player.owned || !game.player.spec) return; (game.save.srDirt || (game.save.srDirt = {}))[game.player.spec.id] = 0; persist(); };
  onHook('event', type => { if (type === 'repair') zzWash(); });
  wrap('restHome', _zzRH => function(...a){ const h = game.heat; const r = _zzRH(...a); if (!(h > 0)) zzWash(); return r; });
  wrap('lockupVisit', _zzLV => function(...a){ const h = game.heat; const r = _zzLV(...a); if (!(h > 0)) zzWash(); return r; });

  // ---
}
