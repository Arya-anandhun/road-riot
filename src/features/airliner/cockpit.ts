// @ts-nocheck — same style as ./index.ts
import { L as LG, game } from '@core';

/* the airliner's cockpit, as the captain sees it: the window posts, the panel with three live screens, the levers.
   Made the first time you look out of it. Its own middle is the captain's eyes; +z is ahead, +x is to the left. */
export function cockpit(){
  const { scene, camera, paintGeo, mergeColored, drawGauge, drawRadar } = LG, PI = Math.PI; let rig = null, scr = [], lever = null, wheel = null, t = 0; const EYE = new THREE.Vector3(0.45, 3.72, 12.0).multiplyScalar(0.92), _v = new THREE.Vector3();
  const G = (g, hex, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return paintGeo(q, hex); }, box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  // a straight post between two points
  const bar = (a, b, w, hex) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = box(w, w * 0.8, d.length()); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()))); const m = A.add(new THREE.Vector3(...b)).multiplyScalar(0.5); return G(g, hex, m.x, m.y, m.z); };
  function make(){
    rig = new THREE.Group(); rig.rotation.order = 'YXZ'; const p = [], WALL = 0x5a616c, DARK = 0x1c1f25, MID = 0x3a3f48, X = -0.45;   // X: the middle of the cockpit; you sit on the left
    p.push(G(box(2.5, 0.07, 0.5), DARK, X, -0.36, 1.2, 0.16), G(box(2.44, 0.95, 0.08), MID, X, -0.8, 1.06, -0.18), G(box(2.5, 0.06, 2.4), DARK, X, -1.26, 0), G(box(0.42, 0.12, 0.9), MID, X, -0.82, 0.62, -0.1), G(box(2.5, 0.12, 0.7), WALL, X, 0.72, 0.5, -0.2), G(box(1.1, 0.06, 0.5), MID, X, 0.63, 0.55, -0.2));
    const T = 0.6, B = -0.36; for (const [a, b] of [[0, 0], [-0.8, -0.9], [0.8, 0.9], [-1.12, -1.2], [1.12, 1.2]]){ const z = Math.abs(a) > 1 ? 0.55 : Math.abs(a) > 0.1 ? 1.12 : 1.28; p.push(bar([X + b, B, z + 0.12], [X + a, T, z - 0.28], Math.abs(a) > 0.1 ? 0.075 : 0.05, WALL)); }
    for (const s of [-1, 1]) p.push(G(box(0.08, 0.7, 2), WALL, X + s * 1.24, -0.68, 0.1), G(box(0.08, 0.3, 2), WALL, X + s * 1.2, 0.72, 0.1), G(box(0.14, 0.05, 0.9), DARK, X + s * 1.18, -0.34, 0.1));
    for (let i = 0; i < 9; i++) p.push(G(box(0.035, 0.035, 0.02), [0xff5a4a, 0x7dff8a, 0xffd166][i % 3], X - 0.4 + i * 0.1, 0.585, 0.5 + (i % 2) * 0.12));   // lit buttons overhead
    p.push(G(new THREE.CylinderGeometry(0.018, 0.022, 0.6, 8), DARK, 0, -0.8, 0.78, -0.1));
    const m = new THREE.Mesh(mergeColored(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide, emissive: 0x14161c })); rig.add(m);
    wheel = new THREE.Mesh(mergeColored([G(new THREE.TorusGeometry(0.14, 0.015, 8, 22, PI * 1.25), DARK, 0, 0, 0, 0, 0, -PI * 0.125 + PI), G(box(0.26, 0.032, 0.025), DARK, 0, -0.02, 0), G(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 14), 0xd8a83a, 0, -0.02, 0, PI / 2)]), m.material); wheel.position.set(0, -0.49, 0.74); rig.add(wheel);
    lever = new THREE.Mesh(mergeColored([-0.05, 0.05].flatMap(x => [G(box(0.03, 0.2, 0.03), 0xb8bec8, x, 0.1, 0), G(box(0.07, 0.05, 0.06), 0xf4f6f8, x, 0.21, 0)])), m.material); lever.position.set(X, -0.78, 0.8); rig.add(lever);
    scr = [0, 1, 2].map(i => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const tex = new THREE.CanvasTexture(cv), q = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.31).rotateY(PI), new THREE.MeshBasicMaterial({ map: tex })); q.position.set(0.02 - i * 0.48, -0.55, 0.968); q.rotation.x = -0.18; rig.add(q); return { cv, ctx: cv.getContext('2d'), tex }; });
    scene.add(rig);
  }
  function show(pl, M, dt, st){
    if (!rig) make(); rig.visible = true; M.updateMatrixWorld(); _v.copy(EYE).divideScalar(0.92).applyMatrix4(M.matrixWorld); rig.position.copy(_v); rig.rotation.copy(M.rotation); rig.updateMatrixWorld();
    camera.position.copy(_v); camera.quaternion.copy(rig.quaternion); camera.rotateY(PI + (game.lookYaw || 0)); camera.rotateX(-0.1 + (game.lookPitch || 0) * 0.6);
    wheel.rotation.z = -st * 0.6; lever.rotation.x = -0.45 + pl.thr * 0.9;
    if ((t -= dt) > 0) return; t = 0.1; const k = Math.round(Math.abs(pl.v) * 3.6), y = Math.max(0, Math.round(pl.y)), g = pl.mesh.userData.gear.t;
    drawGauge(scr[0], 'FLIGHT', [['SPEED', k + ' km/h', k / 620], ['HEIGHT', y + ' m', y / 650], ['CLIMB', pl.vy.toFixed(1) + ' m/s', 0.5 + pl.vy / 60]], '#46f0a0'); drawRadar(scr[1], pl);
    drawGauge(scr[2], 'ENGINES', [['POWER', pl.rev ? 'REVERSE' : Math.round(pl.thr * 100) + '%', pl.rev ? pl.revP : pl.thr], ['WHEELS', g === 0 ? 'DOWN' : g === 1 ? 'UP' : 'MOVING', 1 - g], ['BANK', Math.round(Math.abs(pl.r) * 57) + '°', Math.abs(pl.r) / 0.55]], '#ffb040');
  }
  return { show, hide(){ if (rig && rig.visible) rig.visible = false; } };
}
