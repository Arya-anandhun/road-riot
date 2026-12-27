// @ts-nocheck — same style as the game code around it
import { L as LG, $, game } from '@core';
import { ringDirs } from './courses';

/* ================= the glowing rings and the pointer to the next one =================
   Built the first time a challenge starts, then used again: one ring shape and four colours for every course, so a course
   costs a handful of simple draws and nothing at all when no challenge is running. */
export function ringKit(){
  const { scene, camera, GFX_HIGH, HDR } = LG, V3 = (x, y, z) => new THREE.Vector3(x, y, z), Z = V3(0, 0, 1);
  let K = null, set = null;
  function build(){
    const seg = GFX_HIGH ? 72 : 40, tube = new THREE.TorusGeometry(1.05, 0.044, GFX_HIGH ? 10 : 6, seg), rim = new THREE.TorusGeometry(1.16, 0.011, 5, seg);
    // eight little arrowheads on the outside, pointing the way through
    const parts = [tube, rim]; for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2, c = new THREE.ConeGeometry(0.045, 0.16, 4).rotateX(Math.PI / 2); c.translate(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0); parts.push(c); }
    const geo = LG.mergeGeos(parts), mat = (c, k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: o < 1, opacity: o, fog: false });
    const M = { next: mat(0xffb81c, Math.max(1, HDR * 0.62), 1), last: mat(0xff4fa3, Math.max(1, HDR * 0.62), 1), soon: mat(0x35c8f0, Math.max(1, HDR * 0.42), 1), far: mat(0x35c8f0, 1, 0.45) };
    // a faint skin over the next ring, with ripples running into the middle
    const skin = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color(0xffd98a) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t; uniform vec3 c; varying vec2 v; void main(){ float r = length(v), w = pow(0.5 + 0.5 * sin(r * 16.0 + t * 5.0), 6.0); gl_FragColor = vec4(c, r * r * (0.05 + 0.17 * w)); }' }));
    // the ring you just flew through bursts outwards and fades
    const pop = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); pop.visible = false;
    const g = new THREE.Group(); g.add(skin, pop); K = { geo, M, skin, pop, g, pool: [], popT: 0, popR: 1 };
  }
  /** put a course in the sky. ghost: guide rings that you don't have to fly through */
  function show(rings, R, ghost, dirs){
    if (!K) build(); hide(); scene.add(K.g); dirs = dirs || ringDirs(rings);
    while (K.pool.length < rings.length){ const m = new THREE.Mesh(K.geo, K.M.far); K.pool.push(m); K.g.add(m); }
    const q = rings.map((r, i) => { const m = K.pool[i]; m.position.set(r[0], r[1] + 1.3, r[2]); m.quaternion.setFromUnitVectors(Z, V3(...dirs[i])); m.scale.setScalar(R); m.visible = true; return m; });
    set = { q, dirs, R, ghost }; mark(0); return set;
  }
  /** ring i is next: light it up, dim the ones after it, put away the ones behind */
  function mark(i){
    if (!set) return; const n = set.q.length;
    set.q.forEach((m, k) => { m.visible = set.ghost ? k >= i : k >= i && k < i + 5; m.material = k === i ? (k === n - 1 && !set.ghost ? K.M.last : K.M.next) : k === i + 1 ? K.M.soon : K.M.far; });
    const m = set.q[i]; if (K.skin.visible = !!m && !set.ghost){ K.skin.position.copy(m.position); K.skin.quaternion.copy(m.quaternion); K.skin.scale.setScalar(set.R); K.skin.material.uniforms.c.value.setHex(i === n - 1 ? 0xff9ccc : 0xffd98a); }
  }
  function burst(i, ok){ const m = set && set.q[i]; if (!m) return; K.pop.position.copy(m.position); K.pop.quaternion.copy(m.quaternion); K.pop.material.color.setHex(ok ? 0xffd166 : 0x7a2030); K.popR = set.R; K.popT = 1; K.pop.visible = true; }
  function tick(dt, i){
    if (!set) return; K.skin.material.uniforms.t.value += dt;
    const m = set.q[i]; if (m && !set.ghost){ const s = set.R * (1 + 0.025 * Math.sin(game.time * 5)); m.scale.setScalar(s); K.skin.scale.setScalar(s); }
    if (K.pop.visible){ K.popT -= dt * 1.8; if (K.popT <= 0) K.pop.visible = false; else { K.pop.scale.setScalar(K.popR * (1 + (1 - K.popT) * 0.9)); K.pop.material.opacity = K.popT * 0.8; } }
  }
  function hide(){ if (!set) return; for (const m of K.pool) m.visible = false; K.skin.visible = K.pop.visible = false; scene.remove(K.g); set = null; }

  /* ---- the pointer: a small frame round the next ring with how far it is, or an arrow at the edge of the screen when
     the ring is out of view (turn that way) ---- */
  const el = $('jcMark'), arr = $('jcArr'), txt = $('jcDist'), P = V3(0, 0, 0); let W = innerWidth, H = innerHeight, was = '', off = null;
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; });
  function point(p, dist, name){
    if (!p){ if (!el.hidden) el.hidden = true; return; }
    if (el.hidden) el.hidden = false; camera.updateMatrixWorld(); P.set(p[0], p[1] + 1.3, p[2]).applyMatrix4(camera.matrixWorldInverse); const behind = P.z > -1; if (behind) P.z = -Math.max(1, Math.abs(P.z)); P.applyMatrix4(camera.projectionMatrix);
    let x = P.x, y = P.y; const mx = 1 - 110 / W, my = 1 - 150 / H, out = behind || Math.abs(x) > mx || Math.abs(y) > my;
    if (out){ if (behind && Math.abs(x) < 0.05) x = 0.05; const k = Math.max(Math.abs(x) / mx, Math.abs(y) / my, 1e-3); if (behind || k > 1){ x /= k; y /= k; } if (x > 1 - 520 / W) y = Math.max(y, -Math.max(0, 1 - 700 / H)); }   // not under the speed dial
    el.style.transform = `translate(${((x * 0.5 + 0.5) * W).toFixed(1)}px,${((0.5 - y * 0.5) * H).toFixed(1)}px)`;
    if (out !== off){ off = out; el.classList.toggle('out', out); }
    if (out) arr.style.transform = `rotate(${Math.atan2(x * W, y * H).toFixed(3)}rad)`;
    const t = (name ? name + ' ' : '') + (dist > 950 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist / 10) * 10 + ' m'); if (t !== was) txt.textContent = was = t;
  }
  return { show, mark, burst, tick, hide, point, get set(){ return set; } };
}
