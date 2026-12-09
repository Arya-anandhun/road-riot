// @ts-nocheck — converted from src/legacy/230-space.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, TP, clamp, fmtR, game, keys } from '@core';

/** boots exactly where src/legacy/230-space.js used to run (src/modules/index.ts) */
export const slot = '230-space';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    makeRocket: any;
    readonly rocket: any;
    updateRocketSmoke: any;
    enterRocket: any;
    exitRocket: any;
    updateRocket: any;
    jetPovCam: any;
    rocketCam: any;
    readonly spaceCam: any;
    readonly shipVel: any;
    readonly spaceBodies: any;
    readonly SPACE_BODIES: any;
    planetMaps: any;
    prewarmPlanets: any;
    planetTexture: any;
    planetMaterial: any;
    alienExtras: any;
    sunMaterial: any;
    readonly coronaTex: any;
    spaceLabel: any;
    buildSpace: any;
  }
}

export function init(): void {
  const { mergeGeos, makeLabel, GFX_HIGH, HDR, scene, camera, glassMat, flameMat, V2, glowTex, nosCap, blip, banner,
    addCash, setHeat, setPrompt, wobble, camPos, camLook, _camAim, ISLANDS, islandBoxes, lambert, smokeTexEarly,
    canopyMat, HUDG, cockpitFor, hideCockpits, placeCockpit, drawJetHUD, drawGauge, drawRadar } = L;
  provide({ makeRocket, get rocket(){ return rocket; }, updateRocketSmoke, enterRocket, exitRocket, updateRocket,
    jetPovCam, rocketCam, get spaceCam(){ return spaceCam; }, get shipVel(){ return shipVel; },
    get spaceBodies(){ return spaceBodies; }, get SPACE_BODIES(){ return SPACE_BODIES; }, planetMaps, prewarmPlanets,
    planetTexture, planetMaterial, alienExtras, sunMaterial, get coronaTex(){ return coronaTex; }, spaceLabel,
    buildSpace });
  /* ================= space: Space Center rocket, launch, the solar system and TON 618 ================= */
  // the Space Center sits on Dune Isle (drive there over the sea bridge); board the rocket, hold W to launch
  const rocketFlameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb060).multiplyScalar(HDR * 1.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  function makeRocket(target){
    const g = new THREE.Group();
    const skin = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
      x.fillStyle = '#f4f2f6'; x.fillRect(0, 0, 256, 512);
      x.fillStyle = '#16121c'; x.fillRect(0, 60, 256, 26); x.fillRect(0, 300, 256, 14); for (let k = 0; k < 4; k++) x.fillRect(k * 64, 420, 32, 40);
      x.fillStyle = '#ff4fa3'; x.fillRect(0, 96, 256, 6); x.fillStyle = '#5ef2ff'; x.fillRect(0, 106, 256, 3);
      x.save(); x.translate(64, 200); x.rotate(Math.PI / 2); x.fillStyle = '#16121c'; x.font = '700 40px Teko, "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.fillText('ROAD RIOT', 0, 14, 230); x.restore();
      return new THREE.MeshPhysicalMaterial({ map: new THREE.CanvasTexture(c), metalness: 0.2, roughness: 0.35, clearcoat: 0.6, envMap: game.envMap }); })();
    const prof = [[0.0, 3.2], [2.0, 4.2], [2.2, 5], [2.2, 23], [2.0, 25.5], [1.5, 28], [0.8, 30.5], [0.2, 32], [0.0, 32.3]].map(([r, y]) => V2(r, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), skin); body.castShadow = true; g.add(body);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1820, metalness: 0.7, roughness: 0.35, envMap: game.envMap });
    for (const [x, z] of [[0, 0], [1.0, 0.6], [-1.0, 0.6], [0, -1.15]]){ const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 1.9, 16, 1, true), dark); bell.position.set(x * 0.9, 2.4, z * 0.9); g.add(bell); }
    const fin = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(2.4, -1.2); sh.lineTo(2.4, -3.4); sh.lineTo(0, -1.6); sh.lineTo(0, 0); const f = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }); f.translate(1.9, 8.6, -0.09); return f; })();
    const finMat = new THREE.MeshPhysicalMaterial({ color: 0xff4fa3, metalness: 0.4, roughness: 0.3, clearcoat: 1, envMap: game.envMap });
    for (let k = 0; k < 4; k++){ const m = new THREE.Mesh(fin, finMat); m.rotation.y = k * Math.PI / 2 + Math.PI / 4; m.castShadow = true; g.add(m); }
    for (let k = 0; k < 4; k++){ const a = k * Math.PI / 2, leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), dark); leg.position.set(Math.cos(a) * 2.8, 2.1, Math.sin(a) * 2.8); leg.rotation.set(-Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); g.add(leg); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.15, 10), dark); foot.position.set(Math.cos(a) * 3.55, 0.08, Math.sin(a) * 3.55); g.add(foot); }
    const win = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), glassMat); win.scale.set(1, 1, 0.4); win.position.set(0, 26, 1.75); g.add(win);
    const flame = new THREE.Group(); flame.visible = false; g.add(flame);
    const core = new THREE.Mesh(new THREE.ConeGeometry(1.6, 12, 16, 1, true), rocketFlameMat); core.rotation.x = Math.PI; core.position.y = -4.6; flame.add(core);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(2.4, 18, 16, 1, true), flameMat); outer.rotation.x = Math.PI; outer.position.y = -7; flame.add(outer);
    g.userData.flame = flame;
    (target || scene).add(g); return g;
  }
  const rocket = { x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, phase: 'pad', mesh: null, padX: 0, padZ: 0, t: 0 };
  game.inRocket = false; game.inSpace = false;
  const rocketSmoke = [];
  {
    const D = ISLANDS[1], px = D.x + 200, pz = D.z + 150; rocket.padX = rocket.x = px; rocket.padZ = rocket.z = pz;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 0.5, 40), lambert(0x8a8492)); pad.position.set(px, 0.02, pz); pad.receiveShadow = true; scene.add(pad);
    const ring = new THREE.Mesh(new THREE.RingGeometry(12, 13, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(HDR * 0.8) })); ring.rotation.x = -Math.PI / 2; ring.position.set(px, 0.3, pz); scene.add(ring);
    const trench = new THREE.Mesh(new THREE.BoxGeometry(6, 0.1, 30), new THREE.MeshBasicMaterial({ color: 0x0c0a10 })); trench.position.set(px, 0.29, pz + 8); scene.add(trench);
    // launch tower: lattice columns with cross braces and a crew arm
    const steel = new THREE.MeshStandardMaterial({ color: 0xc83a3a, metalness: 0.5, roughness: 0.5 }), parts = [];
    const tx = px - 9, tz = pz;
    for (const [ox, oz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]){ const c = new THREE.BoxGeometry(0.3, 40, 0.3); c.translate(tx + ox, 20, tz + oz); parts.push(c); }
    for (let y = 2; y < 40; y += 3) for (const r of [0, Math.PI / 2]){ const b = new THREE.BoxGeometry(3.3, 0.18, 0.18); b.rotateY(r); b.translate(tx, y, tz + (r ? 0 : 1.5)); parts.push(b); const b2 = b.clone(); b2.translate(0, 0, r ? 0 : -3); parts.push(b2); }
    const arm = new THREE.BoxGeometry(6, 0.6, 1.2); arm.translate(tx + 4, 27, tz); parts.push(arm);
    const tower = new THREE.Mesh(mergeGeos(parts), steel); tower.castShadow = GFX_HIGH; scene.add(tower);
    islandBoxes.push({ x0: tx - 1.8, x1: tx + 1.8, z0: tz - 1.8, z1: tz + 1.8, h: 40 });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2040).multiplyScalar(HDR) })); beacon.position.set(tx, 40.6, tz); scene.add(beacon);
    const lab = makeLabel('SPACE CENTER', '#ffd166', 40); lab.position.set(px, 48, pz); scene.add(lab);
    rocket.mesh = makeRocket(); rocket.mesh.position.set(px, 0.3, pz);
    game.statics.push({ x: px, z: pz, r: 3, perm: true });
    for (let i = 0; i < 70; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexEarly(), color: 0xe8e0e8, transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; scene.add(sp); rocketSmoke.push({ s: sp, life: 0, vx: 0, vz: 0, vy: 0 }); }
    TP.rocket = [px - 30, pz, Math.PI / 2];
  }
  let rsIdx = 0;
  function puffRocketSmoke(n, y){
    for (let k = 0; k < n; k++){ const p = rocketSmoke[rsIdx++ % rocketSmoke.length], a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 14;
      p.s.position.set(rocket.x + Math.cos(a) * 2, Math.max(0.5, y), rocket.z + Math.sin(a) * 2); p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = 1 + Math.random() * 3; p.life = 3; p.s.visible = true; p.s.scale.setScalar(4); }
  }
  function updateRocketSmoke(dt){
    for (const p of rocketSmoke){ if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0){ p.s.visible = false; continue; } const a = 1 - p.life / 3; p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += p.vy * dt; p.vx *= 1 - dt * 0.8; p.vz *= 1 - dt * 0.8; p.s.scale.setScalar(4 + a * 16); p.s.material.opacity = (1 - a) * 0.6; }
  }
  function enterRocket(){
    game.inRocket = true; game.onFoot = false; game.ped.mesh.visible = false; rocket.phase = 'pad'; rocket.t = 0; rocket.y = 0; rocket.vy = 0;
    banner('READY FOR LAUNCH', 'Hold W to fire the engines · F to climb out', 'var(--gold)'); blip(500, .15, 'triangle');
  }
  function exitRocket(){
    if (rocket.phase !== 'pad'){ banner('', 'Land first!'); return; }
    game.inRocket = false; game.onFoot = true; Object.assign(game.ped, { x: rocket.padX - 18, z: rocket.padZ, h: -Math.PI / 2, y: 0, vy: 0, vx: 0, vz: 0 }); game.ped.mesh.visible = true;
  }
  function updateRocket(dt){
    const m = rocket.mesh, ud = m.userData; rocket.t += dt;
    if (rocket.phase === 'pad'){
      ud.flame.visible = false; rocket.y = 0;
      if (keys.gas){ rocket.phase = 'ascent'; rocket.vy = 0; rocket.t = 0; rocket.fuel = 1; banner('LIFT OFF!', 'Hold W for full thrust · Shift to boost · A/D to lean', 'var(--peach)'); blip(120, .6, 'sawtooth'); game.shake = 0.8; }
      setPrompt('W · Launch   F · Climb out');
    } else if (rocket.phase === 'ascent'){
      // real rocket physics: thrust minus gravity minus air drag (the air thins as you climb), and the rocket gets lighter
      // as it burns its fuel, so it speeds up faster and faster. The computer throttles back to keep it under 4 g for the crew
      const full = rocket.fuel > 0 ? (keys.gas ? 1 : 0.62) * (keys.nos ? 1.35 : 1) : 0, mass = 0.35 + 0.65 * rocket.fuel;
      let acc = 18 * full / mass; acc = Math.min(acc, 4 * 9.81 + 9.81);
      const rho = Math.exp(-rocket.y / 250), drag = 0.0016 * rho * rocket.vy * Math.abs(rocket.vy);
      rocket.g = (acc - drag) / 9.81; rocket.vy += (acc - 9.81 - drag) * dt; rocket.fuel = Math.max(0, rocket.fuel - full * dt / 70);
      if (rocket.fuel <= 0 && !rocket.dry){ rocket.dry = true; banner('OUT OF FUEL', 'The computer brings you back down to the pad', 'var(--pink)'); }
      if (rocket.dry && rocket.vy < 0){ rocket.phase = 'descent'; rocket.dry = false; }
      rocket.y += rocket.vy * dt;
      const lean = (keys.left ? 1 : 0) - (keys.right ? 1 : 0); m.rotation.z += (lean * 0.12 - m.rotation.z) * Math.min(1, dt * 2); rocket.x -= m.rotation.z * rocket.vy * 0.3 * dt;
      ud.flame.visible = full > 0; ud.flame.scale.set(1, (0.85 + Math.random() * 0.3 + Math.min(1, rocket.vy / 120) * 0.6) * (0.5 + full * 0.5), 1);
      if (rocket.y < 60) puffRocketSmoke(3, 1); game.shake = Math.max(game.shake, 0.25 * Math.max(0, 1 - rocket.y / 300));
      if (game.heat > 0 && rocket.y > 60){ const r = 2000 * game.heat; setHeat(0); addCash(r); banner('ESCAPED TO SPACE', `+${fmtR(r)}`, 'var(--cyan)'); }
      setPrompt(rocket.y < 900 ? `Altitude ${Math.round(rocket.y)} m · ${Math.round(rocket.vy)} m/s · fuel ${Math.round(rocket.fuel * 100)}% · ${(rocket.g || 0).toFixed(1)} g · space at 900 m` : '');
      if (rocket.y > 900) L.enterSpace();
    } else if (rocket.phase === 'descent'){
      // automatic landing: slow down near the pad, touch down gently
      const target = -Math.max(6, Math.min(70, rocket.y * 0.25)); rocket.vy += (target - rocket.vy) * Math.min(1, dt * 2); rocket.y = Math.max(0, rocket.y + rocket.vy * dt);
      rocket.x += (rocket.padX - rocket.x) * Math.min(1, dt); rocket.z += (rocket.padZ - rocket.z) * Math.min(1, dt); m.rotation.z *= 1 - Math.min(1, dt * 2);
      ud.flame.visible = true; ud.flame.scale.set(1, 0.5 + Math.random() * 0.2, 1); if (rocket.y < 40) puffRocketSmoke(2, 1);
      if (rocket.y <= 0){ rocket.phase = 'pad'; rocket.x = rocket.padX; rocket.z = rocket.padZ; ud.flame.visible = false; game.shake = 0.4; banner('TOUCHDOWN', 'Welcome home! F to climb out', 'var(--cyan)'); blip(660, .2, 'triangle'); }
      setPrompt('Landing…');
    }
    m.position.set(rocket.x, rocket.y + 0.3, rocket.z);
    return rocket.vy;
  }
  // sitting in the plane: the camera rides at the pilot's eye, with the cockpit around it
  function jetPovCam(dt){
    const pl = game.inPlane, M = pl.mesh, ud = M.userData; M.updateMatrixWorld();
    if (ud.canopy === undefined){ ud.canopy = M.children.find(o => o.isMesh && o.material === canopyMat) || null; }
    if (ud.canopy) ud.canopy.visible = false;
    camera.position.set(0, 1.02, 3.55).applyMatrix4(M.matrixWorld); M.getWorldQuaternion(camera.quaternion); camera.rotateY(Math.PI);
    if (game.shake > 0){ camera.rotateX(wobble(game.time * 31) * game.shake * 0.01); camera.rotateY(wobble(game.time * 27 + 3) * game.shake * 0.01); game.shake = Math.max(0, game.shake - dt * 2); }
    if (pl.gLoad > 4) camera.rotateX(-(pl.gLoad - 4) * 0.004);
    camPos.copy(camera.position); camLook.copy(camera.position).add(new THREE.Vector3(0, 0, -10).applyQuaternion(camera.quaternion));
    const rig = cockpitFor('jet', scene); hideCockpits(rig); placeCockpit(rig, camera);
    const R = rig.userData; R.hud.t -= dt; if (R.hud.t <= 0){ R.hud.t = 1 / 20; drawJetHUD(R.hud, pl);
      drawGauge(R.scr[0], 'ENGINE', [['THROTTLE', Math.round(pl.thr * 100) + '%', pl.thr], ['AFTERBURNER', game.nosOn ? 'ON' : 'OFF', game.nos / nosCap()], ['AIR', Math.round(clamp(1 - (pl.y - 450) / 450, 0, 1) * 100) + '%', clamp(1 - (pl.y - 450) / 450, 0, 1)]], '#ffb040');
      drawGauge(R.scr[1], 'FLIGHT', [['SPEED', Math.round(pl.v * 3.6) + ' km/h', pl.v / 450], ['HEIGHT', Math.round(pl.y) + ' m', pl.y / 900], ['G LOAD', (pl.gLoad || 1).toFixed(1) + ' g', (pl.gLoad || 1) / 9]], HUDG);
      drawRadar(R.scr[2], pl); }
  }
  function rocketCam(dt){
    if (game.camMode === 3){
      // inside the capsule, lying on your back and looking straight up through the window as you climb
      const m = rocket.mesh; m.visible = false; camera.position.set(rocket.x, rocket.y + 27.5, rocket.z); camera.up.set(0, 0, -1); camera.lookAt(rocket.x, rocket.y + 200, rocket.z); camera.up.set(0, 1, 0);
      if (game.shake > 0){ camera.rotateX(wobble(game.time * 31) * game.shake * 0.02); camera.rotateY(wobble(game.time * 27 + 3) * game.shake * 0.02); game.shake = Math.max(0, game.shake - dt * 1.5); }
      const rig = cockpitFor('capsule', scene); hideCockpits(rig); placeCockpit(rig, camera); L.capsuleScreens(rig, dt, Math.abs(rocket.vy), rocket.y, rocket.fuel === undefined ? 1 : rocket.fuel, rocket.g || 1, rocket.phase === 'pad' ? 'ON THE PAD' : rocket.phase === 'ascent' ? 'CLIMBING' : 'LANDING');
      return;
    }
    rocket.mesh.visible = true; hideCockpits();
    const tgt = new THREE.Vector3(rocket.x - 48, Math.max(6, rocket.y * 0.85 + 10), rocket.z + 48);
    camPos.lerp(tgt, 1 - Math.exp(-4 * dt)); camLook.lerp(_camAim.set(rocket.x, rocket.y + 16, rocket.z), 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos);
    if (game.shake > 0){ camera.position.x += wobble(game.time * 23) * game.shake; camera.position.y += wobble(game.time * 19 + 7) * game.shake; game.shake = Math.max(0, game.shake - dt * 1.5); }
    camera.lookAt(camLook);
  }

  // ---- the solar system (built the first time you reach space) ----
  const spaceCam = new THREE.PerspectiveCamera(62, 1, 1, 400000);
  game.spaceScene = null; game.ship = null; let shipVel = new THREE.Vector3(), spaceBodies = []; game.ton = null; game.asteroidBelt = null; let spaceFactT = 0; game.lastFact = '';
  const SPACE_BODIES = [
    { name: 'SUN', r: 1400, d: 0, ang: 0, col: '#ffb040', sun: true, fact: 'Our star! About 1.3 million Earths could fit inside it.' },
    { name: 'MERCURY', r: 70, d: 3200, ang: 0.4, col: '#9a8a80', land: 'mercury', fact: 'Closest planet to the Sun. A year there lasts only 88 days. Fly into it to land!' },
    { name: 'VENUS', r: 150, d: 4800, ang: 2.3, col: '#e8c890', land: 'venus', fact: 'The hottest planet, even hotter than Mercury, because of its thick clouds. Fly into it to land!' },
    { name: 'EARTH', r: 160, d: 6800, ang: 0.9, col: '#3a7ad8', earth: true, fact: 'Home! Fly into Earth to land back at the Space Center.' },
    { name: 'MARS', r: 95, d: 9200, ang: 1.6, col: '#c8502a', land: 'mars', fact: 'The Red Planet. It has Olympus Mons, the tallest volcano in the solar system. Fly into it to land and drive a rover!' },
    { name: 'JUPITER', r: 650, d: 15000, ang: 3.6, col: '#d8a878', bands: ['#e8d0b0', '#c89060', '#f0e0c8', '#a87048'], fact: 'The biggest planet. Its Great Red Spot is a storm bigger than Earth.' },
    { name: 'SATURN', r: 540, d: 21000, ang: 5.1, col: '#e8d098', bands: ['#f0e0b0', '#d8b880', '#e8d4a0'], rings: true, fact: 'Its rings are made of ice and rock. Saturn is so light it could float in water.' },
    { name: 'URANUS', r: 270, d: 27000, ang: 0.2, col: '#8ad8e0', tilt: 1.7, fact: 'Uranus spins on its side, like a rolling ball.' },
    { name: 'NEPTUNE', r: 260, d: 32000, ang: 2.8, col: '#3a5ad8', fact: 'The windiest planet. Its winds blow faster than 2,000 km/h.' },
  ];
  /* detailed planets: every texture is painted from 3D noise on the sphere (so there are no seams or pinched poles).
     Real planets follow what they really look like; imaginary ones get a style of their own (lava, ice, ocean, desert,
     toxic, jungle, gas giant, crystal), varied by their name so no two look alike */
  function noise3(seed){
    const p = new Uint16Array(512), v = new Float32Array(256); let s = (seed * 9301 + 49297) % 2147483647 || 1;
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--){ s = (s * 16807) % 2147483647; const j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 256; i++){ p[i + 256] = p[i]; s = (s * 16807) % 2147483647; v[i] = s / 2147483647; }
    return (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, w = y - Y, q = z - Z; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); q = q * q * (3 - 2 * q);
      const a = X & 255, b = Y & 255, c = Z & 255, A = p[a] + b, B = p[a + 1] + b, AA = p[A] + c, AB = p[A + 1] + c, BA = p[B] + c, BB = p[B + 1] + c;
      const l1 = v[p[AA]] + (v[p[BA]] - v[p[AA]]) * u, l2 = v[p[AB]] + (v[p[BB]] - v[p[AB]]) * u, l3 = v[p[AA + 1]] + (v[p[BA + 1]] - v[p[AA + 1]]) * u, l4 = v[p[AB + 1]] + (v[p[BB + 1]] - v[p[AB + 1]]) * u;
      const m1 = l1 + (l2 - l1) * w, m2 = l3 + (l4 - l3) * w; return m1 + (m2 - m1) * q;
    };
  }
  const SOLAR_STYLE = { sun: 'sun', mercury: 'mercury', venus: 'venus', earth: 'earth', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', moon: 'moon', europa: 'ice', titan: 'desert' };
  const ALIEN_STYLES = { ice: ['ice', 'ocean'], toxic: ['toxic', 'jungle'], desert: ['desert', 'gas'], dark: ['crystal', 'gas', 'dark'], lava: ['lava'], zyra: ['crystal'], pyron: ['lava'] };
  function planetStyle(B, seed){
    const k = B.sun ? 'sun' : B.earth ? 'earth' : SOLAR_STYLE[(B.style || B.name || '').toLowerCase()];
    if (k) return k;
    const list = ALIEN_STYLES[B.kind] || ['lava', 'ice', 'ocean', 'desert', 'toxic', 'jungle', 'gas', 'crystal', 'dark']; return list[seed % list.length];
  }
  function* planetMapsGen(B){
    const seed = [...String(B.name || B.col)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7), style = planetStyle(B, seed);
    const N = noise3(seed % 9973 + 3), N2 = noise3(seed % 7919 + 11);
    const fbm = (n, x, y, z, o) => { let a = 0, f = 1, amp = 0.5, t = 0; for (let i = 0; i < o; i++){ a += n(x * f, y * f, z * f) * amp; t += amp; f *= 2.03; amp *= 0.5; } return a / t; };
    const big = style === 'earth' || style === 'jupiter' || style === 'saturn';
    const W = big ? (GFX_HIGH && style === 'earth' ? 1024 : 768) : 512, H = W / 2, tint = new THREE.Color(B.col || '#888888'), r1 = ((seed >> 3) % 1000) / 1000, r2 = ((seed >> 13) % 1000) / 1000;
    const C = (h) => new THREE.Color(h), mix = (o, a, b, t) => { o[0] = a.r + (b.r - a.r) * t; o[1] = a.g + (b.g - a.g) * t; o[2] = a.b + (b.b - a.b) * t; };
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // craters: random spots on the sphere with dark floors, bright rims and (for young ones) rays
    const craters = []; const nCr = { mercury: 260, moon: 200, mars: 70, dark: 160, ice: 30, desert: 30, crystal: 20 }[style] || 0;
    let cs = seed || 1; const rnd = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < nCr; i++){ const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - z * z), rr = 0.012 + Math.pow(rnd(), 3) * 0.16; craters.push([q * Math.cos(a), z, q * Math.sin(a), Math.cos(rr), rr, rnd() < 0.12]); }
    const crater = (x, y, z) => { let k = 1;
      for (const c of craters){ const d = x * c[0] + y * c[1] + z * c[2]; if (d < c[3] - c[4] * 2.2) continue; const ang = Math.acos(Math.min(1, d)) / c[4];
        if (ang < 1) k *= 0.78 + 0.22 * ang * ang; else if (ang < 1.25) k *= 1 + 0.35 * (1 - Math.abs(ang - 1.08) / 0.17); else if (c[5] && ang < 3.2) k *= 1 + 0.25 * (1 - (ang - 1.25) / 1.95) * (N2(x * 60, y * 60, z * 60) > 0.55 ? 1 : 0); }
      return k; };
    const P = { sea: C('#081a44'), shallow: C('#145888'), sand: C('#c9b088'), forest: C('#24451c'), grass: C('#55682e'), desert: C('#b8915e'), rock: C('#5e5244'), snow: C('#f2f5fa'), tundra: C('#6e6a52') };
    const col = new Uint8ClampedArray(W * H * 4), emi = new Uint8ClampedArray(W * H * 4), rough = new Uint8ClampedArray(W * H * 4), cloud = new Uint8ClampedArray(W * H * 4);
    let hasE = false, hasC = false, hasR = false; const o = [0, 0, 0], tA = new THREE.Color(), tB = new THREE.Color();
    for (let j = 0; j < H; j++){
      if (j > 0) yield;   // let the game run a frame now and then while painting in the background (one row at a time: a step stays short)
      const lat = (0.5 - (j + 0.5) / H) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat), alat = Math.abs(lat) / (Math.PI / 2);
      for (let i = 0; i < W; i++){
        const lon = (i + 0.5) / W * Math.PI * 2, x = cl * Math.cos(lon), z = cl * Math.sin(lon), k4 = (j * W + i) * 4;
        let e = 0, ec = null, ro = 0.9, cA = 0;
        if (style === 'sun'){ const g = fbm(N, x * 9, y * 9, z * 9, 4), gr = N2(x * 70, y * 70, z * 70), spot = sm(0.7, 0.76, fbm(N2, x * 3, y * 3, z * 3, 3)) * sm(0.55, 0.15, alat) * (alat > 0.1 ? 1 : 0);
          mix(o, C('#ff7a1a'), C('#fff0b0'), g * 0.8 + gr * 0.3); const d = 1 - spot * 0.75; o[0] *= d; o[1] *= d; o[2] *= d; }
        else if (style === 'mercury' || style === 'moon' || style === 'dark'){
          const g = fbm(N, x * 4, y * 4, z * 4, 5), mare = style === 'moon' ? sm(0.55, 0.6, fbm(N2, x * 1.7, y * 1.7, z * 1.7, 4)) : 0;
          if (style === 'moon') mix(o, C('#a9a7a3'), C('#5a5854'), mare); else if (style === 'dark') mix(o, C('#2a2838'), tint, 0.35); else mix(o, C('#8f8479'), C('#a59a8c'), g);
          const k = (0.7 + g * 0.6) * crater(x, y, z); o[0] *= k; o[1] *= k; o[2] *= k; }
        else if (style === 'venus'){ const q = fbm(N, x * 2, y * 2, z * 2, 4), b = Math.sin(lat * 9 + q * 7 + fbm(N2, x * 7, y * 7, z * 7, 3) * 2.5) * 0.5 + 0.5;
          mix(o, C('#c9a15c'), C('#f2e2b8'), b * 0.8 + q * 0.2); }
        else if (style === 'earth' || style === 'ocean' || style === 'jungle'){
          const wq = fbm(N2, x * 2.5, y * 2.5, z * 2.5, 3) - 0.5, h = fbm(N, x * 1.5 + wq, y * 1.5 + wq, z * 1.5 + wq, 6) - (style === 'ocean' ? 0.64 : style === 'jungle' ? 0.46 : 0.52);
          if (h < 0){ mix(o, style === 'jungle' ? C('#1f5a6a') : P.shallow, P.sea, sm(0, 0.1, -h)); ro = 0.25; }
          else { const m = fbm(N2, x * 5 + 9, y * 5, z * 5, 4), mtn = sm(0.12, 0.24, h);
            if (style === 'jungle'){ mix(o, C('#2a7a2a'), C('#14501a'), m); }
            else {
              // green where it's wet, deserts in the dry belts either side of the tropics, tundra and snow towards the poles
              const m2 = fbm(N, x * 11, y * 11, z * 11, 3), belt = sm(0.08, 0.2, alat) * sm(0.46, 0.34, alat), dry = sm(0.58, 0.42, m) * belt;
              mix(o, P.forest, P.grass, sm(0.3, 0.75, m2) * 0.7 + alat * 0.3); tA.setRGB(o[0], o[1], o[2]); tB.copy(P.desert).lerp(P.sand, m2); mix(o, tA, tB, dry);
              tA.setRGB(o[0], o[1], o[2]); mix(o, tA, P.tundra, sm(0.55, 0.72, alat + (m - 0.5) * 0.2)); tA.setRGB(o[0], o[1], o[2]); mix(o, tA, P.snow, sm(0.74, 0.86, alat + (m2 - 0.5) * 0.1)); }
            tA.setRGB(o[0], o[1], o[2]); mix(o, tA, P.rock, mtn); if (h > 0.25){ tA.setRGB(o[0], o[1], o[2]); mix(o, tA, P.snow, 0.8); }
            if (h < 0.012){ tA.setRGB(o[0], o[1], o[2]); mix(o, tA, P.sand, 0.5); }
            // city lights on the night side
            if (style === 'earth' && alat < 0.72 && sm(0.58, 0.42, m) * sm(0.08, 0.2, alat) * sm(0.46, 0.34, alat) < 0.5){ const city = sm(0.6, 0.72, fbm(N2, x * 30, y * 30, z * 30, 3)) * sm(0.46, 0.6, fbm(N, x * 6, y * 6, z * 6, 3)); if (city > 0){ e = city; ec = [1, 0.72, 0.38]; } } }
          if (alat > 0.88 + (fbm(N2, x * 8, y * 8, z * 8, 2) - 0.5) * 0.12){ o[0] = o[1] = 0.95; o[2] = 0.98; ro = 0.7; }
          // clouds: swirls that curl one way north of the equator and the other way south, plus a band of storms at the equator
          const cw = (fbm(N, x * 2 + 5, y * 2, z * 2, 3) - 0.5) * 2.2, sw = lat * 1.4 + cw, cx = x * Math.cos(sw) - z * Math.sin(sw), cz = x * Math.sin(sw) + z * Math.cos(sw);
          cA = sm(0.5, 0.74, fbm(N2, cx * 3 + 4, y * 3.6, cz * 3, 6) + (alat < 0.1 ? 0.06 : 0) - (alat > 0.18 && alat < 0.36 ? 0.08 : 0) + (alat > 0.45 && alat < 0.75 ? 0.05 : 0)) * (style === 'jungle' ? 1.2 : 1);
          if (style === 'ocean'){ tA.setRGB(o[0], o[1], o[2]); tB.copy(tint); mix(o, tA, tB, 0.2); } }
        else if (style === 'mars'){
          const g = fbm(N, x * 3, y * 3, z * 3, 5), dark = sm(0.5, 0.62, fbm(N2, x * 2.2, y * 2.2, z * 2.2, 5));
          mix(o, C('#c4642f'), C('#5e2a1a'), dark * 0.85); const k = (0.8 + g * 0.4) * crater(x, y, z); o[0] *= k; o[1] *= k; o[2] *= k;
          const vlon = lon - 1.2, valles = lat > -0.2 && lat < -0.08 && vlon > 0 && vlon < 1.1 ? sm(0.03, 0, Math.abs(lat + 0.14 + Math.sin(vlon * 9) * 0.015 + (N(x * 20, y * 20, z * 20) - 0.5) * 0.03)) : 0;
          o[0] *= 1 - valles * 0.55; o[1] *= 1 - valles * 0.6; o[2] *= 1 - valles * 0.6;
          const om = Math.hypot((lon - 2.4) * cl, lat - 0.32); if (om < 0.09){ const t = om / 0.09; const k2 = t < 0.25 ? 0.7 : 1.15 - t * 0.2; o[0] *= k2; o[1] *= k2; o[2] *= k2; }
          if (alat > 0.86 + (g - 0.5) * 0.1){ mix(o, C('#e6dcd6'), C('#fbf6f2'), g); } }
        else if (style === 'jupiter' || style === 'saturn' || style === 'gas' || style === 'toxic'){
          const sat = style === 'saturn', warp = fbm(N, x * 3, y * 1.2, z * 3, 4) - 0.5, edge = fbm(N2, x * 14, y * 26, z * 14, 3) - 0.5;
          const b = lat * (sat ? 9 : 7.5) + warp * (sat ? 0.8 : 1.6) + edge * (sat ? 0.15 : 0.45), band = (Math.floor(b) % 4 + 4) % 4, f = b - Math.floor(b);
          const pal = style === 'jupiter' ? ['#efe2c8', '#b9835a', '#e6c99a', '#9c5c3c'] : sat ? ['#efe0b8', '#d9bf88', '#e8d4a6', '#c9aa74'] : style === 'toxic' ? ['#c8e86a', '#5a9a2a', '#e8f0a0', '#3a7a3a']
            : ['#' + tint.clone().offsetHSL(0, 0, 0.25).getHexString(), '#' + tint.getHexString(), '#' + tint.clone().offsetHSL(0.08, 0, 0.1).getHexString(), '#' + tint.clone().offsetHSL(-0.06, 0, -0.15).getHexString()];
          tA.set(pal[band]); tB.set(pal[(band + 1) % 4]); mix(o, tA, tB, sm(0.75, 1, f));
          const k = 0.9 + fbm(N2, x * 8, y * 30, z * 8, 3) * 0.2; o[0] *= k; o[1] *= k; o[2] *= k;
          if (style === 'jupiter'){ const dl = (lon - 2.4) * cl / 0.17, dt = (lat + 0.38) / 0.075, rr = dl * dl + dt * dt; if (rr < 1.4){ const a = Math.atan2(dt, dl) + rr * 3, sw = 0.5 + 0.5 * Math.sin(a * 3 + rr * 8); tA.setRGB(o[0], o[1], o[2]); mix(o, tA, C(rr < 1 ? '#c0583a' : '#e8c8a8'), (rr < 1 ? 0.75 : 0.4) * (0.7 + sw * 0.3)); } }
          if (style === 'jupiter' || style === 'gas'){ for (let w = 0; w < 4; w++){ const ol = 1 + w * 1.3 + r1, la = -0.55 + w * 0.08; const rr = Math.hypot((lon - ol) * cl / 0.05, (lat - la) / 0.03); if (rr < 1){ tA.setRGB(o[0], o[1], o[2]); mix(o, tA, C('#fbf6ee'), 0.8 * (1 - rr * rr)); } } } }
        else if (style === 'uranus' || style === 'neptune'){
          const nep = style === 'neptune', b = Math.sin(lat * (nep ? 10 : 6) + (fbm(N, x * 3, y * 3, z * 3, 3) - 0.5) * 2) * 0.5 + 0.5;
          mix(o, nep ? C('#1f46b8') : C('#8fd4dc'), nep ? C('#3a6ae0') : C('#b4e8ec'), b * (nep ? 0.7 : 0.35) + (nep ? 0 : alat * 0.3));
          if (nep){ const ds = Math.hypot((lon - 3.4) * cl / 0.12, (lat + 0.36) / 0.06); if (ds < 1){ const k = 0.55 + ds * 0.45; o[0] *= k; o[1] *= k; o[2] *= k; }
            const st = sm(0.66, 0.78, fbm(N2, x * 6, y * 40, z * 6, 3)) * (Math.abs(Math.abs(lat) - 0.45) < 0.12 ? 1 : 0.2); tA.setRGB(o[0], o[1], o[2]); mix(o, tA, C('#f4f8ff'), st * 0.85); } }
        else if (style === 'lava'){
          const g = fbm(N, x * 4, y * 4, z * 4, 5), ridge = 1 - Math.abs(fbm(N2, x * 7, y * 7, z * 7, 4) * 2 - 1), sea = sm(0.42, 0.36, fbm(N, x * 1.6 + 7, y * 1.6, z * 1.6, 4));
          mix(o, C('#120c0a'), C('#3e2c24'), g); const crack = sm(0.9, 0.97, ridge); const hot = Math.max(crack, sea);
          if (hot > 0){ e = hot; ec = [1, 0.35 + g * 0.3, 0.05]; tA.setRGB(o[0], o[1], o[2]); mix(o, tA, C('#ff6a1a'), hot); } }
        else if (style === 'ice'){
          const g = fbm(N, x * 4, y * 4, z * 4, 5), ridge = 1 - Math.abs(fbm(N2, x * 6, y * 6, z * 6, 4) * 2 - 1);
          mix(o, C('#dfeefa'), C('#9ec4e8'), g); const cr = sm(0.9, 0.96, ridge); tA.setRGB(o[0], o[1], o[2]); mix(o, tA, C('#4a7ab8'), cr * 0.8); const k = crater(x, y, z); o[0] *= k; o[1] *= k; o[2] *= k; ro = 0.4; }
        else if (style === 'desert'){
          const g = fbm(N, x * 3, y * 3, z * 3, 5), dunes = Math.sin((x * 0.6 + z * 0.8) * 140 + fbm(N2, x * 6, y * 6, z * 6, 3) * 14) * 0.5 + 0.5;
          tA.copy(tint).offsetHSL(0, -0.1, 0.05); mix(o, tA, C('#7a4a28'), sm(0.55, 0.7, g)); const k = 0.88 + dunes * 0.14 * sm(0.6, 0.4, g); o[0] *= k; o[1] *= k; o[2] *= k;
          const kc = crater(x, y, z); o[0] *= kc; o[1] *= kc; o[2] *= kc; }
        else if (style === 'crystal'){
          const g = fbm(N, x * 5, y * 5, z * 5, 4), facet = Math.floor(g * 9) / 9, sp = N2(x * 90, y * 90, z * 90);
          tA.copy(tint); tB.set('#5ef2ff'); mix(o, tA, tB, facet); if (sp > 0.82){ e = (sp - 0.82) * 5; ec = [0.6, 0.95, 1]; } ro = 0.3; }
        col[k4] = o[0] * 255; col[k4 + 1] = o[1] * 255; col[k4 + 2] = o[2] * 255; col[k4 + 3] = 255;
        if (e > 0){ hasE = true; emi[k4] = ec[0] * e * 255; emi[k4 + 1] = ec[1] * e * 255; emi[k4 + 2] = ec[2] * e * 255; } emi[k4 + 3] = 255;
        if (ro < 0.85) hasR = true; rough[k4] = rough[k4 + 1] = rough[k4 + 2] = ro * 255; rough[k4 + 3] = 255;
        if (cA > 0) hasC = true; cloud[k4] = cloud[k4 + 1] = cloud[k4 + 2] = Math.min(1, cA) * 255; cloud[k4 + 3] = 255;
      }
    }
    const tex = arr => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(arr, W, H), 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    return { style, map: tex(col), emissive: hasE ? tex(emi) : null, rough: hasR ? tex(rough) : null, clouds: hasC ? tex(cloud) : null };
  }
  function planetMaps(B){ const g = planetMapsGen(B); let r; while (!(r = g.next()).done); return r.value; }
  const planetCache = {};
  // paint the Solar System's planets a little each frame before you reach space, so going to space doesn't freeze the game
  game.warmQ = null; let warmGen = null;
  function prewarmPlanets(budgetMs){
    if (game.warmQ === null) game.warmQ = SPACE_BODIES.slice().reverse().concat([{ name: 'MOON', col: '#b8b4b0' }]);
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs){
      if (!warmGen){ const B = game.warmQ.shift(); if (!B){ game.warmQ = false; return; } const k = (B.name || '') + B.col; if (planetCache[k]) continue; warmGen = { k, g: planetMapsGen(B) }; }
      const r = warmGen.g.next(); if (r.done){ planetCache[warmGen.k] = r.value; warmGen = null; }
    }
  }
  function mapsFor(B){
    const k = (B.name || '') + B.col; if (planetCache[k]) return planetCache[k];
    if (warmGen && warmGen.k === k){ let r; while (!(r = warmGen.g.next()).done); warmGen = null; return (planetCache[k] = r.value); }
    return (planetCache[k] = planetMaps(B));
  }
  function planetTexture(B){ return mapsFor(B).map; }
  // a planet's material: city lights only show on the night side, lava and crystals glow, oceans shine
  function planetMaterial(B, extra){
    const M = mapsFor(B);
    const bumpK = { moon: 1.2, mercury: 1.2, mars: 0.9, dark: 1, ice: 0.7, desert: 0.6, lava: 0.9, earth: 0.35, crystal: 0.8 }[M.style] || 0;
    const mat = new THREE.MeshStandardMaterial(Object.assign({ map: M.map, roughness: 1, metalness: 0, roughnessMap: M.rough || null, bumpMap: GFX_HIGH && bumpK ? M.map : null, bumpScale: bumpK * 2, emissive: M.emissive ? 0xffffff : 0x000000, emissiveMap: M.emissive, emissiveIntensity: M.emissive ? HDR * 0.9 : 0 }, extra || {}));
    if (M.style === 'earth') mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN, vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWN = normalize(mat3(modelMatrix) * normal); vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN, vWP;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(0.1, -0.2, dot(normalize(vWN), normalize(-vWP)));');
    };
    return { mat, M };
  }
  // thin glowing air round a planet, brightest at the edge and on the sunny side
  function addAtmosphere(mesh, r, color, power){
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * 1.045, 48, 32), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: power || 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vertexShader: 'varying vec3 vN, vV, vS; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vS = normalize(-w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec3 vN, vV, vS; void main(){ float rim = pow(clamp(1.0 + dot(vN, vV) * 1.0, 0.0, 1.0), 3.0); float day = clamp(dot(-vN, vS) * 0.8 + 0.45, 0.08, 1.0); gl_FragColor = vec4(uC * rim * day * uK * 1.6, 1.0); }' }));
    mesh.add(m); return m;
  }
  // imaginary planets: clouds and air for the wet ones, rings for some gas giants, a glow for lava and crystal worlds
  function alienExtras(m, r, M, col){
    if (M.clouds){ const c = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 56, 36), new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: M.clouds, transparent: true, depthWrite: false })); m.add(c); }
    const air = { ocean: '#6ab0ff', jungle: '#8affb0', toxic: '#b8ff6a', gas: col, lava: '#ff7a3a', ice: '#cfe8ff', crystal: '#7af0ff', desert: '#ffc890' }[M.style];
    if (air) addAtmosphere(m, r, air, M.style === 'lava' ? 0.7 : 0.55);
    if ((M.style === 'gas' || M.style === 'toxic') && r > 250){ const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2.1, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.4), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2 + 0.35; m.add(ring); }
  }
  // a star's surface: boiling granules that move, dark sunspots, darker edges (limb darkening), bright faculae
  function sunMaterial(col){
    return new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uCol: { value: new THREE.Color(col || 0xffb040) }, uHDR: { value: HDR } },
      vertexShader: 'varying vec3 vP, vN, vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uTime, uHDR; uniform vec3 uCol; varying vec3 vP, vN, vV;
      float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main(){ vec3 d = normalize(vP);
        float g = n3(d * 38.0 + vec3(uTime * 0.25)) * 0.5 + n3(d * 80.0 - vec3(uTime * 0.4)) * 0.3 + n3(d * 9.0 + vec3(0.0, uTime * 0.05, 0.0)) * 0.2;
        float sn = n3(d * 7.0 + 3.1) * 0.7 + n3(d * 23.0) * 0.3, belt = 1.0 - smoothstep(0.35, 0.55, abs(d.y));
        float spots = smoothstep(0.76, 0.8, sn) * belt, pen = smoothstep(0.72, 0.76, sn) * belt * (1.0 - spots);
        float fac = smoothstep(0.64, 0.72, sn) * belt * (1.0 - spots - pen);
        float mu = clamp(dot(vN, vV), 0.0, 1.0), limb = 0.42 + 0.58 * pow(mu, 0.6);
        vec3 c = mix(uCol * vec3(0.95, 0.5, 0.18), mix(uCol, vec3(1.0, 0.93, 0.75), 0.3), smoothstep(0.3, 0.75, g)) * limb * vec3(1.0, 0.94 + 0.06 * mu, 0.85 + 0.15 * mu);
        c = mix(c, c * 0.55, pen); c = mix(c, c * 0.12, spots); c += vec3(1.0, 0.8, 0.5) * fac * 0.3 * (1.0 - mu);
        gl_FragColor = vec4(c * (0.6 + uHDR * 0.45), 1.0); }` });
  }
  // a fuzzy streaky corona around a star
  const coronaTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 36, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,210,0.9)'); gr.addColorStop(0.35, 'rgba(255,190,120,0.25)'); gr.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 90; k++){ const a = Math.random() * Math.PI * 2, l = 60 + Math.random() * 64, w = 0.01 + Math.random() * 0.03; const gg = g.createLinearGradient(128, 128, 128 + Math.cos(a) * l, 128 + Math.sin(a) * l); gg.addColorStop(0, 'rgba(255,220,170,0.25)'); gg.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gg; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, l, a - w, a + w); g.fill(); }
    return new THREE.CanvasTexture(c); })();
  function spaceLabel(text, color){ const l = makeLabel(text, color, 1); l.material.sizeAttenuation = false; l.scale.set(0.16, 0.04, 1); return l; }
  function buildSpace(){
    game.spaceScene = new THREE.Scene(); game.spaceScene.background = new THREE.Color(0x020108);
    // stars: a full sky plus a dense Milky Way band
    const N = 9000, pos = new Float32Array(N * 3), cols = new Float32Array(N * 3), c = new THREE.Color();
    for (let i = 0; i < N; i++){
      let x, y, z; if (i < 3500){ const a = Math.random() * Math.PI * 2; x = Math.cos(a); z = Math.sin(a); y = (Math.random() - 0.5) * 0.18; } else { x = Math.random() * 2 - 1; y = Math.random() * 2 - 1; z = Math.random() * 2 - 1; }
      const l = Math.hypot(x, y, z) || 1, R = 180000; pos[i * 3] = x / l * R; pos[i * 3 + 1] = y / l * R; pos[i * 3 + 2] = z / l * R;
      c.setHSL(Math.random() < 0.3 ? 0.6 : Math.random() < 0.5 ? 0.08 : 0.9, 0.5, 0.7 + Math.random() * 0.3).multiplyScalar(Math.random() < 0.06 ? HDR : 0.9); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    game.spaceScene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })));
    game.spaceScene.userData.amb = new THREE.AmbientLight(0x505870, 0.8); game.spaceScene.add(game.spaceScene.userData.amb);
    const sunLight = new THREE.PointLight(0xfff2e0, 1.35, 0, 0); game.spaceScene.add(sunLight); game.spaceScene.userData.sunLight = sunLight;
    for (const B of SPACE_BODIES){
      const p = new THREE.Vector3(Math.cos(B.ang) * B.d, 0, Math.sin(B.ang) * B.d); B.pos = p;
      const geo = new THREE.SphereGeometry(B.r, 72, 48);
      const mat = B.sun ? (GFX_HIGH ? sunMaterial(0xffa63a) : new THREE.MeshBasicMaterial({ map: planetTexture(B), color: new THREE.Color(1, 1, 1).multiplyScalar(HDR * 0.9) })) : planetMaterial(B).mat;
      const m = new THREE.Mesh(geo, mat); B.spin = B.sun ? 0.004 : B.bands ? 0.02 : 0.008;
      const ATM = { VENUS: ['#f0d8a0', 0.9], MARS: ['#e09a6a', 0.35], JUPITER: ['#f0dcc0', 0.3], SATURN: ['#f0e0b8', 0.3], URANUS: ['#a8f0f8', 0.6], NEPTUNE: ['#6a9aff', 0.75] }[B.name];
      if (ATM) addAtmosphere(m, B.r, ATM[0], ATM[1]); m.position.copy(p); if (B.tilt) m.rotation.z = B.tilt; game.spaceScene.add(m); B.mesh = m;
      if (B.sun && GFX_HIGH){
        const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTex, color: new THREE.Color(1, 0.85, 0.65).multiplyScalar(HDR * 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); cor.scale.setScalar(B.r * 4.6); m.add(cor);
        // prominences: glowing loops of gas arching off the surface
        B.proms = []; const pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.45, 0.15).multiplyScalar(HDR * 0.8), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
        for (let k = 0; k < 7; k++){ const loop = new THREE.Mesh(new THREE.TorusGeometry(B.r * (0.08 + Math.random() * 0.1), B.r * 0.012, 8, 40, Math.PI), pm); const dir = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.8, Math.random() - 0.5).normalize();
          loop.position.copy(dir).multiplyScalar(B.r * 0.98); loop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); loop.rotateY(Math.random() * Math.PI); m.add(loop); B.proms.push(loop); }
      }
      if (B.sun){ const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xffa040), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(B.r * 3.4); glow.material.opacity = 0.7; m.add(glow); }
      if (B.earth){
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(B.r * 1.012, 72, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: planetCache[(B.name || '') + B.col].clouds, transparent: true, depthWrite: false, roughness: 1 })); m.add(clouds); B.clouds = clouds;
        addAtmosphere(m, B.r, '#4a9aff', 1.3);
        const moon = new THREE.Mesh(new THREE.SphereGeometry(44, 48, 32), planetMaterial({ name: 'MOON', col: '#b8b4b0' }).mat); moon.position.set(520, 60, 0); m.add(moon);
        const ml = spaceLabel('MOON', '#e8e4e0'); ml.position.set(520, 140, 0); m.add(ml);
        spaceBodies.push({ name: 'MOON', r: 44, land: 'moon', mesh: moon, label: ml, get pos(){ return moon.getWorldPosition(new THREE.Vector3()); }, fact: 'Astronauts first walked on the Moon in 1969. Fly into it to land!' });
      }
      // two moons you can land on: icy Europa round Jupiter, and hazy orange Titan round Saturn
      for (const [host, nm, land, r, dist, col, fact] of [['JUPITER', 'EUROPA', 'europa', 40, 1500, '#d8d0c0', 'Europa, one of Jupiter’s moons. Under its ice there is a huge salty ocean! Fly into it to land.'],
        ['SATURN', 'TITAN', 'titan', 52, 1750, '#d8a040', 'Titan, Saturn’s biggest moon, with thick orange air and lakes of liquid gas. Fly into it to land!']]){
        if (B.name !== host) continue;
        const mm = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), planetMaterial({ name: nm, col }).mat); mm.position.set(dist, 40, dist * 0.3); m.add(mm);
        if (land === 'titan') addAtmosphere(mm, r, '#e0a050', 1.1);
        const ml2 = spaceLabel(nm, '#f0e8d8'); ml2.position.set(dist, 40 + r + 90, dist * 0.3); m.add(ml2);
        spaceBodies.push({ name: nm, r, land, mesh: mm, label: ml2, get pos(){ return mm.getWorldPosition(new THREE.Vector3()); }, fact });
      }
      if (B.rings){
        const rg = new THREE.RingGeometry(B.r * 1.3, B.r * 2.3, 96, 4), rp = rg.attributes.position, uv = rg.attributes.uv;
        for (let i = 0; i < rp.count; i++){ const r = Math.hypot(rp.getX(i), rp.getY(i)); uv.setXY(i, (r - B.r * 1.3) / (B.r), 0.5); }
        // hundreds of thin ringlets, the dark Cassini Division, the narrow Encke Gap and a faint inner C ring
        const rc = document.createElement('canvas'); rc.width = 512; rc.height = 4; const rx = rc.getContext('2d'); let rs = 7; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
        for (let x = 0; x < 512; x++){ const t = x / 512; let a = t < 0.18 ? 0.18 : t < 0.55 ? 0.75 : t < 0.6 ? 0.04 : t < 0.9 ? 0.55 : 0.25; if (t > 0.82 && t < 0.83) a = 0.05; a *= 0.6 + 0.4 * rr() + 0.25 * Math.sin(x * 0.9);
          const c = t < 0.18 ? [150, 140, 128] : t < 0.55 ? [236, 220, 186] : [214, 196, 160]; rx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`; rx.fillRect(x, 0, 1, 4); }
        const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(rc), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })); ring.rotation.x = -Math.PI / 2 + 0.45; m.add(ring);
      }
      if (B.name === 'URANUS'){ const ur = new THREE.Mesh(new THREE.RingGeometry(B.r * 1.6, B.r * 2.0, 96), new THREE.MeshBasicMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); ur.rotation.x = -Math.PI / 2; m.add(ur); }
      const lab = spaceLabel(B.name, B.sun ? '#ffd166' : '#ffffff'); lab.position.set(p.x, p.y + B.r * 1.35, p.z); game.spaceScene.add(lab); B.label = lab;
      spaceBodies.push(B);
    }
    // asteroid belt between Mars and Jupiter
    const rockG = new THREE.IcosahedronGeometry(1, 0), rocks = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 1, flatShading: true }), 900), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < 900; i++){ const a = Math.random() * Math.PI * 2, r = 11500 + Math.random() * 1400, k = 6 + Math.random() * 30; q.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); M4.compose(v.set(Math.cos(a) * r, (Math.random() - 0.5) * 300, Math.sin(a) * r), q, sc.set(k, k * 0.7, k * 0.9)); rocks.setMatrixAt(i, M4); }
    game.asteroidBelt = rocks; game.spaceScene.add(rocks);
    // TON 618: an ultramassive black hole far out in space — black event horizon, blazing accretion disk, lensed halo and jets
    game.ton = { pos: new THREE.Vector3(-30000, 4000, -62000), r: 2600, group: new THREE.Group() };
    game.ton.group.position.copy(game.ton.pos); game.spaceScene.add(game.ton.group);
    game.ton.group.add(new THREE.Mesh(new THREE.SphereGeometry(game.ton.r, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const diskMat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uHDR: { value: HDR }, uIn: { value: game.ton.r * 1.25 }, uOut: { value: game.ton.r * 4.2 }, uAlpha: { value: 0.85 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uHDR, uIn, uOut, uAlpha; varying vec3 vP;
      void main(){ float r = length(vP.xy), t = clamp((r - uIn) / (uOut - uIn), 0.0, 1.0), a = atan(vP.y, vP.x);
        float swirl = 0.55 + 0.45 * sin(a * 7.0 + log(r) * 18.0 - uTime * 2.5) * sin(a * 3.0 - uTime * 1.3 + r * 0.002);
        vec3 col = mix(vec3(1.0, 0.95, 0.85), mix(vec3(1.0, 0.55, 0.15), vec3(0.6, 0.12, 0.05), smoothstep(0.3, 1.0, t)), smoothstep(0.0, 0.35, t));
        float alpha = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.7, 1.0, t)) * swirl;
        gl_FragColor = vec4(col * (0.35 + uHDR * 0.45) * (1.25 - t), alpha * uAlpha); }` });
    const disk = new THREE.Mesh(new THREE.RingGeometry(game.ton.r * 1.25, game.ton.r * 4.2, 160, 8), diskMat); disk.rotation.x = -Math.PI / 2 + 0.22; game.ton.group.add(disk); game.ton.disk = disk;
    const haloMat = diskMat.clone(); haloMat.uniforms = THREE.UniformsUtils.clone(diskMat.uniforms); haloMat.uniforms.uIn.value = game.ton.r * 1.05; haloMat.uniforms.uOut.value = game.ton.r * 2.2; haloMat.uniforms.uAlpha.value = 0.45;
    const halo = new THREE.Mesh(new THREE.RingGeometry(game.ton.r * 1.05, game.ton.r * 2.2, 128, 4), haloMat); game.ton.haloMat = haloMat; game.ton.group.add(halo); game.ton.halo = halo;
    const photon = new THREE.Mesh(new THREE.TorusGeometry(game.ton.r * 1.06, game.ton.r * 0.018, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(HDR * 0.9) })); game.ton.group.add(photon); game.ton.photon = photon;
    const jetMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6ab0ff), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const jets = new THREE.Group(); jets.rotation.x = 0.22; game.ton.group.add(jets);
    for (const sd of [-1, 1]){ const jet = new THREE.Mesh(new THREE.ConeGeometry(game.ton.r * 0.4, game.ton.r * 6, 24, 1, true), jetMat); jet.position.y = sd * game.ton.r * 3; if (sd > 0) jet.rotation.x = Math.PI; jets.add(jet); }
    game.ton.diskMat = diskMat;
    for (const c of game.ton.group.children) c.visible = false;
    game.ton.vis = L.makeBHVisual(game.ton.r * 0.45, { tilt: 0.22, jetCol: 0x6ab0ff }); game.ton.group.add(game.ton.vis.group);
    const tl = spaceLabel('TON 618', '#ff9a5a'); tl.position.set(game.ton.pos.x, game.ton.pos.y + game.ton.r * 5, game.ton.pos.z); game.spaceScene.add(tl); game.ton.label = tl;
    spaceBodies.push({ name: 'TON 618', r: game.ton.r, pos: game.ton.pos, blackHole: true, grp: game.ton.group, label: tl, fact: 'One of the biggest black holes ever found, over 40 billion times heavier than the Sun. Its pull is strong. Don’t get too close!' });
    // the player's rocket in space: the model's nose points along -z of the ship group
    game.ship = new THREE.Group(); const rk = makeRocket(game.ship); rk.rotation.x = -Math.PI / 2; rk.position.z = 14; game.spaceScene.add(game.ship); game.ship.userData.flame = rk.userData.flame;
    L.buildSpaceFun();
  }
}
