// @ts-nocheck — converted from src/legacy/180-game-state.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, EXTRA_SPOTS, RESET_FNS, api, clamp, define, fmt, game, runHooks, store, wrapA } from '@core';

/** boots exactly where src/legacy/180-game-state.js used to run (src/modules/index.ts) */
export const slot = '180-game-state';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly wobble: any;
    readonly camPos: any;
    readonly camLook: any;
    readonly _camAim: any;
    cycleCam: any;
    readonly povFlip: any;
    setPov: any;
    povCam: any;
    camClear: any;
    placePlayer: any;
    resetCar: any;
    useAction: any;
    findEnterable: any;
    startMode: any;
    openMenu: any;
    resume: any;
    openGarage: any;
    closeGarage: any;
  }
}

export function init(): void {
  const { inBuilding, nearestRoad, renderer, camera, hillRoad, inHillBox, groundAt, V2, updateNitroFx, disposeCar,
    SEDAN, COP, collideWorld, syncMesh, statsFor, nosCap, parked, equipCurrent, placeTraffic, addTraffic,
    clearHeatStuff, clearWrecks, GIVERS, garageSpot, endMission, cpGroup, nextGroup, arrow, arrowMat, showCheckpoint,
    clearRivals, spawnRivals, isTouch, initAudio, blip, bannerClear, banner, addCash, setHeat, setPrompt } = L;
  define({ cycleCam: cycleCamBase, povRig: povRigBase, povCam: povCamBase, placePlayer: placePlayerBase,
    resetCar: resetCarBase, useAction: useActionBase, openGarage: openGarageBase, closeGarage: closeGarageBase });   // wrappable: wrap('cycleCam', next => …)
  provide({ get wobble(){ return wobble; }, get camPos(){ return camPos; }, get camLook(){ return camLook; },
    get _camAim(){ return _camAim; }, cycleCam, get povFlip(){ return povFlip; }, setPov, povCam, camClear,
    placePlayer, resetCar, useAction, findEnterable, startMode, openMenu, resume, openGarage, closeGarage });
  /* ================= game state ================= */
  game.camH = 0; game.camRoll = 0; game.camDist = 11; game.camY = 5; game.camLookY = 1.4;
  const wobble = t => Math.sin(t) * 0.5 + Math.sin(t * 2.3 + 1.3) * 0.3 + Math.sin(t * 5.1 + 4) * 0.2;
  game.state = 'menu'; game.mode = null; game.camMode = clamp(+store.get('marinaHeat.cam') || 0, 0, 3) | 0; game.airT = 0; game.shake = 0; game.time = 0; game.loopRun = null; let garageFrom = 'menu';
  const camPos = new THREE.Vector3(0, 120, 300), camLook = new THREE.Vector3(), _camAim = new THREE.Vector3();
  /* driver view (camMode 3): sit behind the wheel. Chennai cars are right-hand drive, so the seat is on the right.
     The cockpit is built the first time you sit in a car and rides on the body, so it leans and bounces with it. */
  const CAM_NAMES = ['CHASE CAM', 'CLOSE CAM', 'FAR CAM', 'COCKPIT VIEW'];
  function cycleCam(...a){ return api.cycleCam.apply(this, a); }   // wrappable: wrap('cycleCam', next => …)
  function cycleCamBase(){ game.camMode = (game.camMode + 1) % 4; store.set('marinaHeat.cam', game.camMode); banner('', CAM_NAMES[game.camMode], null, 4); game.bannerT = 1.2; }
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e1d22, roughness: 0.75, metalness: 0.05, emissive: 0x070709 });
  const dashTrim = new THREE.MeshStandardMaterial({ color: 0x34333b, roughness: 0.35, metalness: 0.6, envMap: game.envMap });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: 0x4c4b55, roughness: 0.95 });
  const dashMatD = new THREE.MeshStandardMaterial({ color: 0x121115, roughness: 0.85, side: THREE.DoubleSide });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4a2f22, roughness: 0.55, emissive: 0x060403 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18171b, roughness: 0.5, metalness: 0.05 });
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.7 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x7d7a83, roughness: 1, emissive: 0x141317 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x1a191d, roughness: 1, side: THREE.BackSide });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.8, emissive: 0x060607 });
  const pianoMat = new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.18, metalness: 0.3, envMap: game.envMap });
  const ventInMat = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 });
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6, metalness: 0.7 });
  const moodMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff, toneMapped: false });
  // the rear-view mirror shows a painted road behind: sky, buildings, the road and its lines
  function drawMirror(g){
    const W = 256, H = 72, sky = g.createLinearGradient(0, 0, 0, H * 0.55); sky.addColorStop(0, '#8fb3d9'); sky.addColorStop(1, '#d9c7b0');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 14 + (x * 7) % 11){ const h = 10 + (x * 13) % 22; g.fillStyle = ['#7a6a7d', '#5f7f86', '#8a7a5c', '#6b6f8a'][x % 4]; g.fillRect(x, H * 0.55 - h, 12, h); }
    g.fillStyle = '#3a3a40'; g.beginPath(); g.moveTo(0, H); g.lineTo(W * 0.38, H * 0.55); g.lineTo(W * 0.62, H * 0.55); g.lineTo(W, H); g.fill();
    g.strokeStyle = '#e8e2c8'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, H * 0.56); g.stroke();
  }
  game.povOn = null; game.povYaw = 0;
  const povQ = new THREE.Quaternion(), povFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  function povRig(...a){ return api.povRig.apply(this, a); }   // wrappable: wrap('povRig', next => …)
  function povRigBase(mesh){
    const ud = mesh.userData;
    if (ud.pov) return ud.pov;
    if (!ud.bodyG) return null;
    const P = ud.pov = { show: [], hide: [], wheel: null, screen: null };
    if (!ud.dims){
      // auto and bike: hide the rider and the dark windscreen and look over the handlebars
      P.eye = new THREE.Vector3(...(ud.eye || [0, 1.5, 0])); for (const o of [ud.driver, ud.screen, ud.lamp]) if (o && o.parent) P.hide.push(o);
      return P;
    }
    // the rounded edges make the body taller than t (about 14 cm on most cars), and the glass about 8 cm
    // the seat is the same height in every car; in low sports cars the lining sits above the glass (you can't see the glass from inside)
    const { w, t, ch, cw, cz, cl, zf, bev } = ud.dims, dx = -cw * 0.23, ez = zf - 0.85, Bs = t + bev * 0.8 + 0.025, B = t + 0.05, ey = Math.max(B + 0.2, Math.min(Bs + 0.21, t + ch * 0.9 - 0.13)), top = Math.max(t + ch * 0.9 + 0.07, ey + 0.14);
    P.eye = new THREE.Vector3(dx, ey, ez);
    const G = new THREE.Group(); ud.bodyG.add(G); P.show.push(G); G.visible = false;
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || G).add(m); return m; };
    // a real interior: a sculpted two-tone dashboard, round dials in a hood, a leather wheel, a centre screen, vents,
    // fabric-covered pillars and roof lining, door panels and a proper rear-view mirror
    // (the painted roof hangs too low inside, so it hides)
    if (ud.roof && ud.roof.parent) P.hide.push(ud.roof);
    const yG0 = t - 0.05, zG0 = zf + 0.62, yG1 = t + ch * 0.9, zG1 = zf - 0.35;
    const zD = zG0 + (B - yG0) / (yG1 - yG0) * (zG1 - zG0), hw0 = cw / 2 * 0.95 - 0.03, hw1 = cw / 2 * 0.8 - 0.03, yT = top - 0.02;
    // the dashboard is drawn as a side profile and stretched across the car
    const dashPiece = (pts, mat, wd) => {
      const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); s.splineThru(pts.slice(1).map(p => V2(p[0], p[1]))); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: wd, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 3, curveSegments: 14 });
      geo.rotateY(-Math.PI / 2); geo.translate(wd / 2, 0, 0); geo.computeVertexNormals(); return add(geo, mat, 0, 0, 0);
    };
    const Wd = hw0 * 2 - 0.04;
    dashPiece([[zD + 0.05, B - 0.07], [zf + 0.15, B - 0.005], [zf - 0.12, B + 0.012], [zf - 0.27, B - 0.004], [zf - 0.33, B - 0.05], [zf - 0.335, B - 0.115], [zf - 0.2, B - 0.125], [zD, B - 0.125]], dashMat, Wd);
    dashPiece([[zf - 0.2, B - 0.14], [zf - 0.325, B - 0.14], [zf - 0.345, B - 0.26], [zf - 0.4, B - 0.44], [zf - 0.33, B - 0.52], [zf - 0.05, B - 0.52]], leatherMat, Wd - 0.03);
    // silver strip and a soft glowing mood light between the two halves
    add(new THREE.BoxGeometry(Wd, 0.014, 0.012), dashTrim, 0, B - 0.128, zf - 0.343);
    const mood = add(new THREE.BoxGeometry(Wd - 0.1, 0.004, 0.004), moodMat, 0, B - 0.137, zf - 0.35); mood.renderOrder = 2;
    // glovebox seam on the passenger side
    add(new THREE.BoxGeometry(0.34, 0.004, 0.004), pianoMat, -dx, B - 0.33, zf - 0.37);
    // hood over the dials
    // (the dials stand on a raised base so the top of the dashboard doesn't hide their lower half,
    // and the hood sits just behind them so its rim never crosses the dials)
    add(new THREE.BoxGeometry(0.43, 0.04, 0.13), dashMatD, dx, B - 0.008, zf - 0.215);
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 28, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1.25, 0.78, 1), dashMatD, dx, B + 0.012, zf - 0.13);
    add(new THREE.TorusGeometry(0.17, 0.012, 6, 28, Math.PI).scale(1.25, 0.78, 1), dashMat, dx, B + 0.012, zf - 0.21);
    add(new THREE.PlaneGeometry(0.42, 0.15), pianoMat, dx, B + 0.08, zf - 0.12).rotation.y = Math.PI;
    // round dials (drawn on a canvas)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    const scr = add(new THREE.PlaneGeometry(0.38, 0.1425), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), dx, B + 0.08, zf - 0.235);
    scr.rotation.set(0.3, Math.PI, 0); P.screen = { cv, ctx: cv.getContext('2d'), tex, t: 0 };
    // centre touch screen with a map, standing on the dash
    const nv = document.createElement('canvas'); nv.width = 256; nv.height = 160;
    const ntex = new THREE.CanvasTexture(nv);
    const nav = new THREE.Group(); nav.position.set(0, B + 0.075, zf - 0.25); nav.rotation.set(0.12, Math.PI + 0.28, 0); G.add(nav);
    add(new THREE.BoxGeometry(0.25, 0.16, 0.014), pianoMat, 0, 0, 0.007, nav);
    add(new THREE.PlaneGeometry(0.235, 0.145), new THREE.MeshBasicMaterial({ map: ntex, toneMapped: false }), 0, 0, 0.0155, nav);
    add(new THREE.BoxGeometry(0.05, 0.08, 0.03), pianoMat, 0, -0.08, -0.02, nav);
    P.nav = { cv: nv, ctx: nv.getContext('2d'), tex: ntex, t: 0 };
    // air vents: a silver frame, dark inside and slats
    const vent = (x, wv) => {
      const f = add(new THREE.BoxGeometry(wv, 0.055, 0.02), dashTrim, x, B - 0.075, zf - 0.333);
      add(new THREE.BoxGeometry(wv - 0.014, 0.043, 0.021), ventInMat, x, B - 0.075, zf - 0.335);
      for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(wv - 0.02, 0.004, 0.012), dashTrim, x, B - 0.088 + i * 0.013, zf - 0.343).rotation.x = -0.4;
      return f;
    };
    vent(0.075, 0.1); vent(-0.075, 0.1); vent(hw0 - 0.12, 0.13); vent(-hw0 + 0.12, 0.13);
    // climate knobs and the hazard button below the centre vents
    for (const x of [0.12, -0.12]){ const k = add(new THREE.CylinderGeometry(0.024, 0.026, 0.02, 20).rotateX(Math.PI / 2), dashTrim, x, B - 0.2, zf - 0.36); k.rotation.x = -0.35; }
    add(new THREE.BoxGeometry(0.03, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: 0xff3b3b }), 0, B - 0.2, zf - 0.365);
    // centre console with a gear lever between the seats
    add(new THREE.BoxGeometry(0.22, 0.16, 0.8), pianoMat, 0, B - 0.47, zf - 0.78);
    add(new THREE.BoxGeometry(0.2, 0.03, 0.78), leatherMat, 0, B - 0.38, zf - 0.79);
    add(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 10), dashTrim, 0, B - 0.32, zf - 0.62);
    add(new THREE.SphereGeometry(0.03, 14, 10).scale(1, 1.25, 1), leatherMat, 0, B - 0.26, zf - 0.62);
    // door panels with an armrest, a handle and a speaker
    for (const sx of [-1, 1]){
      const dxp = sx * (hw0 + 0.01);
      add(new THREE.BoxGeometry(w / 2 - hw0 + 0.03, 0.07, zD - ez + 0.25), dashMat, sx * (w / 2 + hw0) / 2, Bs - 0.02, (zD + ez - 0.25) / 2);
      add(new THREE.BoxGeometry(0.03, 0.5, zD - ez + 0.2), dashMatD, dxp + sx * 0.02, Bs - 0.28, (zD + ez - 0.2) / 2);
      add(new THREE.BoxGeometry(0.07, 0.035, 0.5), leatherMat, dxp - sx * 0.02, Bs - 0.2, ez + 0.05);
      add(new THREE.BoxGeometry(0.015, 0.025, 0.12), dashTrim, dxp - sx * 0.005, Bs - 0.1, ez + 0.32);
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20).rotateZ(Math.PI / 2), speakerMat, dxp - sx * 0.002, Bs - 0.36, ez + 0.4);
    }
    // fabric pillars along the edges of the windscreen, wider at the bottom
    for (const sx of [-1, 1]){
      const a = new THREE.Vector3(sx * hw0, B - 0.02, zD + 0.02), b = new THREE.Vector3(sx * hw1, yT, zG1 + 0.02), d = b.clone().sub(a), len = d.length();
      const pil = add(new THREE.CylinderGeometry(0.026, 0.04, len, 10).scale(1.5, 1, 0.8), fabricMat, (a.x + b.x) / 2 + sx * 0.02, (a.y + b.y) / 2, (a.z + b.z) / 2);
      pil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      // grab handle-style trim along the side window top
      add(new THREE.BoxGeometry(0.05, 0.035, cl * 0.6), fabricMat, sx * (hw1 + 0.02), yT - 0.03, cz - 0.25);
    }
    // roof lining and a rounded rail above the windscreen
    add(new THREE.BoxGeometry(hw1 * 2 + 0.06, 0.03, zG1 - (cz - cl / 2)), fabricMat, 0, yT + 0.035, (zG1 + cz - cl / 2) / 2);
    add(new THREE.CylinderGeometry(0.035, 0.035, hw1 * 2, 12).rotateZ(Math.PI / 2).scale(1, 0.7, 1.4), fabricMat, 0, yT, zG1 - 0.03);
    // rear-view mirror on a stalk, with a painted view of the road behind
    const mz = zG1 + 0.02;
    add(new THREE.CylinderGeometry(0.008, 0.01, 0.05, 8), pianoMat, 0, yT - 0.025, mz);
    const ms = new THREE.Shape(), mw = 0.1, mh = 0.028;
    ms.moveTo(-mw + mh, -mh); ms.lineTo(mw - mh, -mh); ms.quadraticCurveTo(mw, -mh, mw, 0); ms.quadraticCurveTo(mw, mh, mw - mh, mh); ms.lineTo(-mw + mh, mh); ms.quadraticCurveTo(-mw, mh, -mw, 0); ms.quadraticCurveTo(-mw, -mh, -mw + mh, -mh);
    const mg = new THREE.ExtrudeGeometry(ms, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
    const mirror = add(mg, pianoMat, 0, yT - 0.055, mz - 0.01); mirror.rotation.set(-0.08, -0.12, 0);
    const mc = document.createElement('canvas'); mc.width = 256; mc.height = 72; drawMirror(mc.getContext('2d'));
    const mp = new THREE.Mesh(new THREE.ShapeGeometry(ms, 8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mc), color: 0xcfd3da }));
    const uv = mp.geometry.attributes.uv, pp = mp.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + mw) / (2 * mw), (pp.getY(i) + mh) / (2 * mh));
    mp.position.z = -0.007; mp.rotation.y = Math.PI; mirror.add(mp);
    // steering wheel on a column, tilted toward you, sitting low enough to see the dials over it
    const col = add(new THREE.CylinderGeometry(0.04, 0.055, 0.32, 14), dashMatD, dx, B - 0.25, zf - 0.47); col.rotation.x = Math.PI / 2 + 0.38;
    const wp = new THREE.Group(); wp.position.set(dx, B - 0.21, ez + 0.43); wp.rotation.x = 0.36; G.add(wp);
    const wh = new THREE.Group(); wp.add(wh); P.wheel = wh;
    add(new THREE.TorusGeometry(0.182, 0.024, 14, 56), wheelMat, 0, 0, 0, wh);
    for (const a of [0, Math.PI]) add(new THREE.TorusGeometry(0.182, 0.03, 12, 16, 0.7), wheelMat, 0, 0, 0, wh).rotation.z = a - 0.35;
    add(new THREE.TorusGeometry(0.182, 0.0025, 4, 56, Math.PI * 0.5), stitchMat, 0, 0, -0.024, wh).rotation.z = Math.PI * 0.25;
    for (const a of [0, Math.PI, -Math.PI / 2]){
      const sp = add(new THREE.BoxGeometry(0.13, 0.042, 0.018), wheelMat, Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.004, wh); sp.rotation.z = a;
      const ins = add(new THREE.BoxGeometry(0.1, 0.008, 0.004), dashTrim, Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.007, wh); ins.rotation.z = a;
    }
    add(new THREE.SphereGeometry(0.072, 22, 12).scale(1.15, 0.9, 0.35), wheelMat, 0, -0.005, -0.012, wh);
    add(new THREE.CircleGeometry(0.018, 4).rotateY(Math.PI), dashTrim, 0, 0, -0.038, wh);
    add(new THREE.BoxGeometry(0.035, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: 0xff4fa3 }), 0, 0.182, -0.008, wh);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.09, 0.008), dashTrim, sx * 0.15, 0.02, 0.035, wh);
    // the car body is a solid block up to the window line, so inside the cabin it is cut away while you sit in it,
    // and a carpeted tub, the seats and the floor take its place
    const yF = t - 0.55, zR = cz - cl / 2 - 0.1, hx = w / 2 - 0.03;
    add(new THREE.BoxGeometry(hx * 2, B - yF, zD - zR), carpetMat, 0, (B + yF) / 2, (zD + zR) / 2);
    for (const sx of [-1, 1]){
      const x = sx === 1 ? -dx : dx;
      add(new THREE.BoxGeometry(0.5, 0.12, 0.52), seatMat, x, yF + 0.33, ez - 0.05);
      const back = add(new THREE.BoxGeometry(0.5, 0.7, 0.12), seatMat, x, yF + 0.72, ez - 0.36); back.rotation.x = -0.2;
      add(new THREE.BoxGeometry(0.28, 0.18, 0.1), seatMat, x, yF + 1.15, ez - 0.45);
    }
    P.clip = [[1, 0, 0, -hx], [-1, 0, 0, -hx], [0, 0, 1, -zD], [0, 0, -1, zR], [0, -1, 0, yF]].map(([a, b, c, d]) => new THREE.Plane(new THREE.Vector3(a, b, c), d));
    P.clipW = P.clip.map(pl => pl.clone());
    for (const m of G.children) m.castShadow = m.receiveShadow = false;
    return P;
  }
  // cut the cabin out of the body while the driver's view is on (the planes follow the car)
  function povClip(c, on){
    const ud = c.mesh.userData, P = ud.pov, M = ud.bodyMat; if (!P || !P.clip || !M) return;
    renderer.localClippingEnabled = true;
    // from the driver's seat the shiny paint on the bonnet catches the whole bright sky and turns into a glaring strip,
    // so while you sit inside it reflects much less (outside it looks as shiny as ever)
    if (on && !M.userData.povSave){ M.userData.povSave = [M.envMapIntensity, M.clearcoat || 0]; M.envMapIntensity = 0.22; if (M.clearcoat !== undefined) M.clearcoat = 0.25; }
    if (!on && M.userData.povSave){ [M.envMapIntensity, M.clearcoat] = M.userData.povSave; if (M.clearcoat === undefined) delete M.clearcoat; M.userData.povSave = null; }
    if (!on){ M.clippingPlanes = null; M.clipIntersection = false; M.needsUpdate = true; return; }
    c.mesh.updateMatrixWorld(true);
    for (let i = 0; i < P.clip.length; i++) P.clipW[i].copy(P.clip[i]).applyMatrix4(ud.bodyG.matrixWorld);
    if (M.clippingPlanes !== P.clipW){ M.clippingPlanes = P.clipW; M.clipIntersection = true; M.needsUpdate = true; }
  }
  function setPov(c){
    if (game.povOn === c) return;
    const old = game.povOn && game.povOn.mesh.userData.pov;
    if (old){ for (const o of old.show) o.visible = false; for (const o of old.hide) o.visible = true; povClip(game.povOn, false); }
    game.povOn = c; game.povYaw = 0;
    const P = c && povRig(c.mesh);
    if (P){ for (const o of P.show) o.visible = true; for (const o of P.hide) o.visible = false; }
  }
  // two round dials like a real car: revs on the left, speed on the right, a digital read-out and the gear between them
  function dial(g, cx, cy, r, v, max, step, label, red){
    const a0 = Math.PI * 0.75, sweep = Math.PI * 1.5, ang = x => a0 + sweep * clamp(x / max, 0, 1);
    const bg = g.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); bg.addColorStop(0, '#1b1c26'); bg.addColorStop(1, '#07070b');
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a3b48'; g.lineWidth = 3; g.stroke();
    if (red){ g.strokeStyle = '#ff3b5c'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r - 7, ang(red), ang(max)); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let x = 0; x <= max + 1e-6; x += step / 2){
      const a = ang(x), big = Math.abs(x / step - Math.round(x / step)) < 1e-6, r1 = r - (big ? 16 : 11);
      g.strokeStyle = red && x >= red ? '#ff6b80' : '#e9e9f2'; g.lineWidth = big ? 3 : 1.5;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      if (big){ g.fillStyle = '#d8d8e4'; g.font = '600 15px Chakra Petch, sans-serif'; g.fillText(Math.round(x), cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30)); }
    }
    g.fillStyle = '#8a8a99'; g.font = '600 11px Chakra Petch, sans-serif'; g.fillText(label, cx, cy + r * 0.42);
    const a = ang(v); g.strokeStyle = '#ff4fa3'; g.lineWidth = 4; g.shadowColor = '#ff4fa3'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(cx - Math.cos(a) * 12, cy - Math.sin(a) * 12); g.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = '#2a2b36'; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
  }
  function drawDash(S, speed){
    const g = S.ctx, kmh = Math.round(speed * 3.6), top = statsFor(game.player).max, f = clamp(speed / top, 0, 1);
    g.fillStyle = '#030305'; g.fillRect(0, 0, 512, 192);
    // revs climb through each of six gears
    const gear = speed < 1 ? 0 : Math.min(6, Math.floor(f * 5.2) + 1), rpm = speed < 1 ? 0.9 : 1.8 + 5.6 * ((f * 5.2) % 1);
    const smax = Math.max(160, Math.ceil(top * 3.6 * 1.15 / 40) * 40);
    dial(g, 104, 100, 88, rpm, 8, 1, 'RPM x1000', 6.5);
    dial(g, 408, 100, 88, kmh, smax, smax > 320 ? 80 : smax > 240 ? 40 : 20, 'KM/H');
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#f2f2f7'; g.font = '600 46px Teko, Chakra Petch, sans-serif'; g.fillText(kmh, 256, 84);
    g.font = '600 12px Chakra Petch, sans-serif'; g.fillStyle = '#8a8a99'; g.fillText('KM/H', 256, 100);
    g.fillStyle = '#5ef2ff'; g.font = '600 34px Teko, Chakra Petch, sans-serif'; g.fillText(gear ? gear : 'N', 256, 140);
    g.fillStyle = '#1c1c26'; g.fillRect(216, 156, 80, 7); g.fillStyle = '#ff7a1a'; g.fillRect(216, 156, 80 * game.nos / nosCap(), 7);
    g.fillStyle = '#8a8a99'; g.font = '600 10px Chakra Petch, sans-serif'; g.fillText('NITRO', 256, 178);
    if (game.heat > 0){ g.fillStyle = Math.sin(game.time * 18) > 0 ? '#ff3b5c' : '#2f6bff'; g.beginPath(); g.arc(256, 26, 7, 0, Math.PI * 2); g.fill(); }
    S.tex.needsUpdate = true;
  }
  // the centre screen: a little map that turns with the car, the radio station and the clock
  function drawNav(S){
    const g = S.ctx, W = 256, H = 160;
    g.fillStyle = '#0d1420'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H * 0.62); g.rotate(game.player.h);
    const ox = game.player.x * 0.6, oz = game.player.z * 0.6, cell = 60;
    g.strokeStyle = '#2b3a52'; g.lineWidth = 7;
    for (let i = -5; i <= 5; i++){
      const gx = (Math.floor(ox / cell) + i) * cell - ox, gz = (Math.floor(oz / cell) + i) * cell - oz;
      g.beginPath(); g.moveTo(-gx, -300); g.lineTo(-gx, 300); g.stroke(); g.beginPath(); g.moveTo(-300, -gz); g.lineTo(300, -gz); g.stroke();
    }
    g.restore();
    g.fillStyle = '#5ef2ff'; g.beginPath(); g.moveTo(W / 2, H * 0.62 - 12); g.lineTo(W / 2 + 8, H * 0.62 + 8); g.lineTo(W / 2, H * 0.62 + 3); g.lineTo(W / 2 - 8, H * 0.62 + 8); g.fill();
    g.fillStyle = 'rgba(5,6,10,0.85)'; g.fillRect(0, 0, W, 26);
    g.fillStyle = '#f2f2f7'; g.font = '600 13px Chakra Petch, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const st = L.STATIONS[game.save.radio]; g.fillText('♪ ' + (st ? st.name : 'RADIO'), 8, 13);
    const hr = Math.floor(game.dayT * 24) % 24, mn = Math.floor((game.dayT * 24 % 1) * 60);
    g.textAlign = 'right'; g.fillText(String(hr).padStart(2, '0') + ':' + String(mn).padStart(2, '0'), W - 8, 13);
    S.tex.needsUpdate = true;
  }
  function povCam(...a){ return api.povCam.apply(this, a); }   // wrappable: wrap('povCam', next => …)
  function povCamBase(dt, speed){
    const P = povRig(game.player.mesh); if (!P) return false;
    setPov(game.player);
    const ud = game.player.mesh.userData;
    game.player.mesh.updateMatrixWorld(true);
    camera.position.copy(P.eye).applyMatrix4(ud.bodyG.matrixWorld);
    povClip(game.player, true);
    // glance a little into turns and slides, and dip the view slightly to see the road
    let look = game.player.steerVis * 0.1;
    if (speed > 4){ const slip = wrapA(Math.atan2(game.player.vx, game.player.vz) - game.player.h); if (Math.abs(slip) < 1.2) look += slip * 0.35; }
    game.povYaw += (look - game.povYaw) * (1 - Math.exp(-4 * dt));
    ud.bodyG.getWorldQuaternion(povQ); camera.quaternion.copy(povQ).multiply(povFlip);
    camera.rotateY(game.povYaw + game.lookYaw); camera.rotateX(-0.02);
    const sh = (game.shake * 0.5 + Math.min(1, speed / 75) * 0.006 + (game.nosOn ? 0.01 : 0)) * game.camShakeK;   // camShakeK: Settings > Camera shake (group P)
    if (sh > 0){ camera.position.x += wobble(game.time * 23) * sh; camera.position.y += wobble(game.time * 19 + 7) * sh; game.shake = Math.max(0, game.shake - dt * 2.5); }
    if (P.wheel) P.wheel.rotation.z = -game.player.steerVis * 1.9;
    if (P.screen && (P.screen.t -= dt) <= 0){ P.screen.t = 0.08; drawDash(P.screen, speed); }
    if (P.nav && (P.nav.t -= dt) <= 0){ P.nav.t = 0.25; drawNav(P.nav); }
    if (moodMat.userData.night !== (game.dayT < 0.25 || game.dayT > 0.8)){ moodMat.userData.night = game.dayT < 0.25 || game.dayT > 0.8; moodMat.color.setHex(moodMat.userData.night ? 0x5ef2ff : 0x2a7a85); }
    // keep the chase camera in step so switching back doesn't swoop
    game.camH = game.player.h; camPos.copy(camera.position); camLook.set(game.player.x + Math.sin(game.player.h) * 6, camera.position.y, game.player.z + Math.cos(game.player.h) * 6);
    return true;
  }
  function camClear(x, z, dx, dz, dist, y){
    for (let t = 2; t <= dist; t += 0.5) if (inBuilding(x + dx * t, z + dz * t, y)) return Math.max(2.5, t - 0.8);
    return dist;
  }
  function placePlayer(...a){ return api.placePlayer.apply(this, a); }   // wrappable: wrap('placePlayer', next => …)
  function placePlayerBase(x, z, h){ const g = groundAt(x, z); Object.assign(game.player, { x, z, h, y: g, gy: g, vy: 0, vx: 0, vz: 0, yr: 0, onRamp: null }); syncMesh(game.player); game.camH = h; camPos.set(x - Math.sin(h) * 11, 5, z - Math.cos(h) * 11); camLook.set(x, 1, z); }
  function resetCar(...a){ return api.resetCar.apply(this, a); }   // wrappable: wrap('resetCar', next => …)
  function resetCarBase(){
    if (game.mode === 'race' && game.race.state === 'running'){ L.raceBack(); return; }
    if (game.inPlane){ if (game.inPlane.crash <= 0) L.respawnPlane(game.inPlane, L.nearestAirport(game.inPlane.x, game.inPlane.z)); return; }
    if (game.onFoot){ game.ped.x = nearestRoad(game.ped.x) + 11; return; }
    game.loopRun = null; if (game.player.dmg && game.mode !== 'free') L.repairCar(game.player); else if (game.player.dmg > 0.3) banner('', 'R does not fix your car · find a mechanic 🔧 on the map', 'var(--gold)');   // repairs cost money in Free Roam (group M)
    if (game.player.z < -500 && game.player.z > -770 && Math.abs(game.player.x) < 260){ placePlayer(clamp(game.player.x, -240, 240), clamp(game.player.z, -740, -520), game.player.h); return; }   // the old stunt park (only when you are in it: group T)
    if (inHillBox(game.player.x, game.player.z) && game.player.z > 500){
      // back onto the hill road, at the nearest point, facing uphill
      let bi = 0, bd = 1e9; for (let i = 0; i < hillRoad.n; i++){ const d = Math.hypot(hillRoad.x[i] - game.player.x, hillRoad.z[i] - game.player.z) + Math.abs(hillRoad.y[i] - game.player.y) * 2; if (d < bd){ bd = d; bi = i; } }
      bi = clamp(bi, 2, hillRoad.n - 3); placePlayer(hillRoad.x[bi] - hillRoad.tz[bi] * 2.5, hillRoad.z[bi] + hillRoad.tx[bi] * 2.5, Math.atan2(hillRoad.tx[bi], hillRoad.tz[bi])); return;
    }
    for (const fn of RESET_FNS) if (fn()) return;
    // group T: outside the city grid (beach meet, harbour, north...), go to the nearest road spot there
    if (Math.abs(game.player.x) > 500 || Math.abs(game.player.z) > 500){ let b = null, bd = 450 * 450; for (const q of EXTRA_SPOTS){ const d = (q.x - game.player.x) ** 2 + (q.z - game.player.z) ** 2; if (d < bd){ bd = d; b = q; } } if (b){ placePlayer(b.x, b.z, b.h); return; } }
    const nx = nearestRoad(game.player.x), nz = nearestRoad(game.player.z);
    if (Math.abs(nx - game.player.x) < Math.abs(nz - game.player.z)) placePlayer(nx + 4.5, game.player.z, 0); else placePlayer(game.player.x, nz - 4.5, Math.PI / 2);
  }
  function clearParked(){ while (parked.length) disposeCar(parked.pop()); }
  function useAction(...a){ return api.useAction.apply(this, a); }   // wrappable: wrap('useAction', next => …)
  function useActionBase(){
    if (game.mode === 'race') return;
    if (!game.onFoot && game.nearMark && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface){ const m = game.nearMark; game.nearMark = null; m.go(); return; }
    if (game.inSurface){ L.surfaceAction(); return; }
    if (game.inSpace) return;
    if (game.inRocket){ L.exitRocket(); return; }
    if (game.inPlane){ L.exitPlane(); return; }
    if (!game.onFoot){
      const sp = Math.hypot(game.player.vx, game.player.vz);
      if (sp > 8 || game.player.y - (game.player.gy || 0) > 0.3 || game.loopRun){ banner('', 'Slow down to get out'); return; }
      game.player.vx = game.player.vz = 0; parked.push(game.player); if (game.player.mesh.userData.flames) updateNitroFx(game.player.mesh.userData, false, 0.1);
      while (parked.filter(q => !q.fixed).length > 3){ const i = parked.findIndex(q => !q.fixed); disposeCar(parked[i]); parked.splice(i, 1); }
      Object.assign(game.ped, { x: game.player.x + Math.cos(game.player.h) * 2.4, z: game.player.z - Math.sin(game.player.h) * 2.4, h: game.player.h, y: game.player.gy || 0, vy: 0, vx: 0, vz: 0 });
      game.onFoot = true; game.ped.mesh.visible = true; collideWorld(game.ped, 0.6); blip(300, .08, 'triangle');
      return;
    }
    const near = findEnterable(); if (!near) return;
    const [c, kind] = near;
    if (kind === 'plane'){ L.enterPlane(c); return; }
    if (kind === 'rocket'){ L.enterRocket(); return; }
    if (kind === 'parked'){ parked.splice(parked.indexOf(c), 1); c.fixed = false; }
    else if (kind === 'traffic' && c.patrol){ game.traffic.splice(game.traffic.indexOf(c), 1); c.patrol = false; c.owned = false; if (game.mode === 'free'){ setHeat(game.heat + 2); banner('COP CAR STOLEN', 'Bold move', 'var(--pink)'); } }   // a patrol car (group R)
    else if (kind === 'traffic'){ game.traffic.splice(game.traffic.indexOf(c), 1); addTraffic(game.ped); c.owned = false; c.spec = c.spec || SEDAN; if (game.mode === 'free'){ banner('CAR STOLEN', '', 'var(--pink)'); L.slCrime('a stolen car', 1, c.x, c.z); } }
    else if (kind === 'police'){ game.police.splice(game.police.indexOf(c), 1); c.owned = false; c.spec = c.spec || COP; setHeat(game.heat + 2); banner('COP CAR STOLEN', 'Bold move', 'var(--pink)'); }
    c.hit = 0; c.spin = 0; c.onRamp = null; c.vx = c.vz = 0; c.y = 0;
    game.player = c; game.onFoot = false; game.ped.mesh.visible = false; game.nos = Math.min(game.nos, nosCap()); blip(420, .1, 'triangle');
  }
  function findEnterable(){
    let best = null, bd = 4.8;
    const check = (c, kind) => { const d = Math.hypot(c.x - game.ped.x, c.z - game.ped.z); if (d < bd){ bd = d; best = [c, kind]; } };
    for (const p of parked) check(p, 'parked');
    for (const t of game.traffic) check(t, 'traffic');
    for (const p of game.police) check(p, 'police');
    if (L.rocket.phase === 'pad' && Math.hypot(L.rocket.x - game.ped.x, L.rocket.z - game.ped.z) < 14) return [L.rocket, 'rocket'];
    for (const pl of L.planes){ if (pl.crash > 0 || pl.y > 0.5) continue; const d = Math.hypot(pl.x - game.ped.x, pl.z - game.ped.z); if (d < 9 && (!best || d - 4 < bd)){ bd = d; best = [pl, 'plane']; } }
    return best;
  }
  function startMode(m){ game.sprint = null;
    initAudio(); clearHeatStuff(); clearWrecks(); setHeat(0); if (game.mission) endMission(false, ''); $('banner').classList.remove('show');
    clearParked(); clearRivals(); L.endGhost(); game.raceNet = null; game.onFoot = false; game.ped.mesh.visible = false; game.bustT = 0; game.airT = 0; game.loopRun = null;
    L.restoreEaten(); game.inSurface = false; game.spaceTarget = null; game.hyperT = 0; if (game.spaceRegion !== 'solar' && game.spaceScene){ game.spaceScene.add(game.ship); } game.spaceRegion = 'solar';
    game.inRocket = false; game.inSpace = false; Object.assign(L.rocket, { phase: 'pad', x: L.rocket.padX, z: L.rocket.padZ, y: 0, vy: 0 }); L.rocket.mesh.position.set(L.rocket.padX, 0.3, L.rocket.padZ); L.rocket.mesh.rotation.z = 0; L.rocket.mesh.userData.flame.visible = false;
    game.inPlane = null; document.body.classList.remove('flying'); L.planes.forEach(pl => L.respawnPlane(pl, pl.home)); L.setWaypoint(null); L.toggleWorldMap(false); $('worldmap').hidden = true;
    for (const id of ['tl', 'tr', 'tc', 'br', 'bl']) $(id).hidden = false;
    $('result').hidden = true; $('missionBox').hidden = true;
    game.mode = m === 'race' ? 'race' : 'free';
    equipCurrent(0, 0, 0);
    if (game.mode === 'free'){
      L.spawnIslandCars();
      if (m === 'park'){ placePlayer(-150, -505, Math.PI); banner('STUNT PARK', 'Loop · mega ramp · air rings', 'var(--peach)'); }
      else if (m === 'space'){ placePlayer(L.rocket.padX - 30, L.rocket.padZ, Math.PI / 2); game.player.vx = game.player.vz = 0; parked.push(game.player); L.enterRocket(); }
      else if (m === 'fly'){ placePlayer(660, -380, Math.PI); game.player.vx = game.player.vz = 0; parked.push(game.player); L.enterPlane(L.planes[0]); L.setWaypoint(L.AIRPORTS[1]); }
      else { placePlayer(4.5, 40, 0); banner('CHENNAI', 'Find mission markers · press F to get out', 'var(--sakura)'); L.startTutorial(); }
      $('modeLabel').textContent = m === 'space' ? 'Space Center · Dune Isle' : m === 'park' ? 'Stunt Park' : m === 'fly' ? 'World · Chennai Intl' : 'Free Roam · Chennai';
      $('cash').hidden = false; $('stars').hidden = false; $('raceBox').hidden = true;
      cpGroup.visible = nextGroup.visible = arrow.visible = false; game.race.state = 'off';
    } else {
      const TK = L.setupTrack(game.raceCfg.track);
      placePlayer(game.race.grid[0][0], game.race.grid[0][1], game.race.h); $('modeLabel').textContent = 'Street Race · ' + TK.name + (game.raceCfg.online ? ' · online' : ' · ' + L.DIFFS[game.raceCfg.diff].name);
      $('cash').hidden = true; $('stars').hidden = true; $('raceBox').hidden = false;
      game.race.online = game.raceCfg.online ? game.raceCfg.online.id : null;
      game.race.state = 'countdown'; game.race.t = 0; game.race.count = game.raceCfg.online ? Math.max(1.5, (game.raceCfg.online.at - Date.now()) / 1000 + 0.5) : 3.5; game.race.cp = 1; game.race.order = []; showCheckpoint();
      game.race.hold = !game.raceCfg.online; game.race.ahG = null;   // group AH: an intro on the grid, then the lights wait for you
      game.raceNet = game.race.online ? { id: game.race.online, track: game.raceCfg.track, at: game.raceCfg.online.at, host: !!game.raceCfg.online.host, name: TK.name, prog: 0, fin: 0 } : null;
      L.startGhost();
      arrow.visible = true; arrowMat.color.setHex(0x5ef2ff); $('raceTime').textContent = fmt(0);
      spawnRivals();
      for (const t of game.traffic) if (Math.hypot(t.x - game.player.x, t.z - game.player.z) < 70) placeTraffic(t, game.player);
    }
    for (const g of GIVERS) g.beacon.visible = game.mode === 'free';
    garageSpot.beacon.visible = game.mode === 'free'; garageSpot.lock = true;
    resume();
    runHooks('start', m);
  }
  function openMenu(){ setPrompt(''); bannerClear(); game.state = 'menu'; $('menu').hidden = false; $('resumeBtn').hidden = !game.mode; $('touch').hidden = true; addCash(0); }
  function resume(){ initAudio(); game.state = 'play'; $('menu').hidden = true; $('garage').hidden = true; $('touch').hidden = !isTouch; }
  function openGarage(...a){ return api.openGarage.apply(this, a); }   // wrappable: wrap('openGarage', next => …)
  function openGarageBase(from){ document.body.classList.add('inGarage'); garageFrom = from; game.showId = game.save.current; L.rebuildShowCar(); game.state = 'garage'; $('menu').hidden = true; $('garage').hidden = false; $('touch').hidden = true; L.renderGarage(); }
  function closeGarage(...a){ return api.closeGarage.apply(this, a); }   // wrappable: wrap('closeGarage', next => …)
  function closeGarageBase(){ document.body.classList.remove('inGarage'); $('garage').hidden = true; if (garageFrom === 'play'){ garageSpot.lock = true; resume(); } else openMenu(); }
  $('mFree').onclick = () => startMode('free');
  $('mRace').onclick = () => L.openRacePick();
  $('mPark').onclick = () => startMode('park');
  $('mFly').onclick = () => startMode('fly');
  $('mSpace').onclick = () => startMode('space');
  $('mGarage').onclick = () => openGarage('menu');
  $('resumeBtn').onclick = () => resume();
  $('gClose').onclick = () => closeGarage();
  $('againBtn').onclick = () => { game.raceCfg.online = null; startMode('race'); };
  $('menuBtn').onclick = () => { $('result').hidden = true; game.mode = null; openMenu(); for (const id of ['tl', 'tr', 'tc', 'br', 'bl']) $(id).hidden = true; clearRivals(); L.endGhost(); game.raceNet = null; };
}
