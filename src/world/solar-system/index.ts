// @ts-nocheck — converted from src/legacy/240-solar-system-activities.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, clamp, fmtR, game, keys, lerp, raw } from '@core';

/** boots exactly where src/legacy/240-solar-system-activities.js used to run (src/modules/index.ts) */
export const slot = '240-solar-system-activities';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly SF: any;
    buildSpaceFun: any;
    readonly _cQ: any;
    updateSpaceFun: any;
    enterSpace: any;
    leaveSpace: any;
    readonly deepBodies: any;
    buildDeep: any;
    readonly currentSpaceScene: any;
    readonly regionBodies: any;
    makeBHVisual: any;
    enterGalaxy: any;
    hyperdrive: any;
    cycleTarget: any;
    updateSpace: any;
    capsuleScreens: any;
    spaceCamUpdate: any;
    readonly holes: any;
    readonly smoothK: any;
    summonBlackHole: any;
    restoreEaten: any;
    readonly earthEaten: any;
    landOn: any;
    surfaceAction: any;
    updateSurface: any;
    surfaceCamUpdate: any;
    readonly rover: any;
    spaceRespawn: any;
  }
}

export function init(): void {
  const { makeLabel, GFX_HIGH, HDR, scene, camera, valueNoise, noiseTexture, neonEdge2, glassMat, chromeMat, lampMat,
    tireMat, glowTex, persist, thunder, blip, banner, addCash, setPrompt, wobble, camPos, camLook, smokeTexEarly,
    HUDG, cockpits, cockpitFor, placeCockpit, drawGauge, makeRocket, rocket, spaceCam, shipVel, spaceBodies,
    SPACE_BODIES, planetTexture, planetMaterial, alienExtras, sunMaterial, coronaTex, spaceLabel, buildSpace } = LG;
  provide({ get SF(){ return SF; }, buildSpaceFun, get _cQ(){ return _cQ; }, updateSpaceFun, enterSpace, leaveSpace,
    get deepBodies(){ return deepBodies; }, buildDeep, get currentSpaceScene(){ return currentSpaceScene; },
    get regionBodies(){ return regionBodies; }, makeBHVisual, enterGalaxy, hyperdrive, cycleTarget, updateSpace,
    capsuleScreens, spaceCamUpdate, get holes(){ return holes; }, get smoothK(){ return smoothK; }, summonBlackHole,
    restoreEaten, get earthEaten(){ return earthEaten; }, landOn, surfaceAction, updateSurface, surfaceCamUpdate, get rover(){ return rover; }, spaceRespawn: respawnNearEarth });
  /* ================= things to do in the Solar System =================
     ORBIT HUB: a space station next to Earth. Fly into it to pick up a cargo job, then deliver it to a planet or moon.
     STAR CRYSTALS: glowing crystals hidden in the asteroid belt between Mars and Jupiter. Fly through one to grab it.
     COMETS: three icy comets swing round the Sun on long orbits with glowing tails. Catch one for a big reward.
     SATURN RING RACE: twelve gates weave round Saturn's rings. Fly through the first gate to start the clock. */
  const SF = { built: false, crystals: [], comets: [], gates: [], station: null, cargo: null, race: null, hintT: 0 };
  // your space scores live in the save (made on first use, so older saves and account syncs keep working)
  const SS = () => game.save.space || (game.save.space = { crystals: 0, comets: 0, jobs: 0, raceBest: 0 });
  const fmtSecs = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  function buildSpaceFun(){
    if (SF.built) return; SF.built = true;
    const sc = game.spaceScene, E = earthBody(), HD = c => new THREE.Color(c).multiplyScalar(HDR * 0.9);
    // ---- the Orbit Hub ----
    {
      const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.7, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3e48, metalness: 0.6, roughness: 0.5 });
      const panel = new THREE.MeshStandardMaterial({ color: 0x1a2c6a, metalness: 0.8, roughness: 0.25, emissive: 0x0a1440, emissiveIntensity: 0.6 });
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
      add(new THREE.CylinderGeometry(16, 16, 70, 24), metal); add(new THREE.SphereGeometry(16, 20, 12), metal, 0, 35, 0); add(new THREE.CylinderGeometry(9, 12, 18, 16), dark, 0, -42, 0);
      const ring = new THREE.Group(); g.add(ring);
      ring.add(new THREE.Mesh(new THREE.TorusGeometry(80, 7, 12, 64).rotateX(Math.PI / 2), metal));
      for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 64, 8).rotateZ(Math.PI / 2), dark); s.position.set(Math.cos(a) * 48, 0, Math.sin(a) * 48); s.rotation.y = -a; ring.add(s); }
      for (let k = 0; k < 24; k++){ const a = k / 24 * Math.PI * 2, w = new THREE.Mesh(new THREE.BoxGeometry(3, 3.5, 6), new THREE.MeshBasicMaterial({ color: HD(k % 3 ? 0xfff0c8 : 0x9ad8ff) })); w.position.set(Math.cos(a) * 87, 0, Math.sin(a) * 87); w.rotation.y = -a; ring.add(w); }
      for (const sx of [-1, 1]){ add(new THREE.BoxGeometry(70, 1, 3), dark, sx * 50, 10, 0); for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(34, 0.8, 30), panel, sx * (40 + k * 36), 10, 0); }
      const lights = []; for (const [x, y, z, c] of [[0, 46, 0, 0xff3040], [0, -52, 0, 0x40ff80], [100, 10, 0, 0xffffff], [-100, 10, 0, 0xffffff]]){ const l = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), new THREE.MeshBasicMaterial({ color: HD(c) })); l.position.set(x, y, z); g.add(l); lights.push(l); }
      const side = new THREE.Vector3(-E.pos.z, 0, E.pos.x).normalize();
      g.position.copy(E.pos).addScaledVector(side, E.r + 900).add(new THREE.Vector3(0, 180, 0)); g.rotation.z = 0.3; sc.add(g);
      const lab = spaceLabel('ORBIT HUB', '#9ad8ff'); lab.position.copy(g.position).add(new THREE.Vector3(0, 150, 0)); sc.add(lab);
      SF.station = { name: 'ORBIT HUB', r: 60, pos: g.position.clone(), vis: g, ring, lights, label: lab, noCrash: true, station: true, fact: 'A space station where astronauts live and work. Fly close and press F to dock: ships, missions and a walk inside!' };
      spaceBodies.push(SF.station);
    }
    // ---- star crystals in the asteroid belt ----
    {
      const N = 40, geo = new THREE.OctahedronGeometry(1, 0); geo.scale(0.7, 1.4, 0.7);
      const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), N), cols = [0x5ef2ff, 0xff7ad8, 0x9dff6a, 0xffd166], col = new THREE.Color();
      const gpos = new Float32Array(N * 3), gcol = new Float32Array(N * 3), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gpos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
      const glow = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex, size: 160, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      for (let i = 0; i < N; i++){ const c = cols[i % 4]; col.setHex(c).multiplyScalar(HDR); im.setColorAt(i, col); col.setHex(c); gcol.set([col.r * 0.8, col.g * 0.8, col.b * 0.8], i * 3); SF.crystals.push({ pos: new THREE.Vector3(), spin: Math.random() * 6 }); placeCrystal(i); }
      im.frustumCulled = glow.frustumCulled = false; sc.add(im, glow); SF.crystalMesh = im; SF.crystalGlow = glow;
    }
    // ---- comets: an icy head inside a glowing cloud, and a long tail that always points away from the Sun ----
    {
      const tailMat = new THREE.ShaderMaterial({ uniforms: { uHDR: { value: HDR } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying float vT, vF; void main(){ vT = position.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uHDR; varying float vT, vF; void main(){ float t = clamp(vT, 0.0, 1.0); float a = pow(1.0 - t, 1.6) * pow(vF, 1.4); vec3 c = mix(vec3(0.85, 0.95, 1.0), vec3(0.35, 0.6, 1.0), t); gl_FragColor = vec4(c * a * (0.35 + uHDR * 0.25), 1.0); }' });
      const tailGeo = new THREE.ConeGeometry(1, 1, 24, 1, true); tailGeo.translate(0, -0.5, 0); tailGeo.rotateX(Math.PI);   // tip at y = 1, open end at y = 0 (the head)
      { const q = tailGeo.attributes.position; for (let i = 0; i < q.count; i++){ const y = q.getY(i); q.setX(i, q.getX(i) * (0.25 + y * 0.75)); q.setZ(i, q.getZ(i) * (0.25 + y * 0.75)); } }
      const DEF = [{ name: 'COMET KIRA', a: 26000, b: 9000, c: 21000, w: 0.012, tilt: [0.5, 0.3, 0], ph: 0.4 }, { name: 'COMET NOVA', a: 20000, b: 7000, c: 15500, w: 0.016, tilt: [-0.35, 1.6, 0.2], ph: 2.6 }, { name: 'COMET TARA', a: 32000, b: 12000, c: 27000, w: 0.009, tilt: [0.25, 3.8, -0.3], ph: 4.4 }];
      for (const D of DEF){
        const g = new THREE.Group(); sc.add(g);
        g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(26, 1), new THREE.MeshStandardMaterial({ color: 0xc8d4dc, roughness: 1, flatShading: true })));
        const coma = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0.75, 0.9, 1).multiplyScalar(HDR * 0.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); coma.scale.setScalar(340); g.add(coma);
        const tail = new THREE.Mesh(tailGeo, tailMat); tail.scale.set(260, 2600, 260); g.add(tail);
        const lab = spaceLabel(D.name, '#bfe8ff'); sc.add(lab);
        const B = Object.assign({ r: 26, pos: new THREE.Vector3(), vis: g, tail, label: lab, noCrash: true, comet: true, th: D.ph, caughtT: 0, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...D.tilt)),
          fact: 'A comet: a dirty snowball of ice and dust. When it comes near the Sun the ice turns to gas and makes a tail millions of km long. Catch it!' }, D);
        SF.comets.push(B); spaceBodies.push(B); moveComet(B, 0);
      }
    }
    // ---- Saturn ring race: twelve gates weaving in and out of the ring plane ----
    {
      const S = SPACE_BODIES.find(b => b.name === 'SATURN'), N = 12, tq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.45);
      for (let i = 0; i < N; i++){
        const a = i / N * Math.PI * 2, r = S.r * (i % 2 ? 2.45 : 2.85), y = (i % 3 - 1) * 110;
        const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(tq).add(S.pos);
        const next = new THREE.Vector3(Math.cos(a + 0.2) * r, y, Math.sin(a + 0.2) * r).applyQuaternion(tq).add(S.pos);
        const m = new THREE.Mesh(new THREE.TorusGeometry(110, 7, 8, 44), new THREE.MeshBasicMaterial({ color: HD(0x5ef2ff) })); m.position.copy(p); m.lookAt(next); sc.add(m);
        SF.gates.push({ name: `RACE GATE ${i + 1}`, pos: p, r: 0, mesh: null, vis: m, gate: i });
      }
      const lab = spaceLabel('RING RACE START', '#5ef2ff'); lab.position.copy(SF.gates[0].pos).add(new THREE.Vector3(0, 160, 0)); sc.add(lab); SF.raceLabel = lab;
      SF.raceStart = { name: 'SATURN RING RACE', r: 0, pos: SF.gates[0].pos, noCrash: true, fact: 'Fly through the glowing gates round Saturn as fast as you can! The first gate starts the clock.' };
      spaceBodies.push(SF.raceStart);
    }
  }
  function placeCrystal(i){
    const C = SF.crystals[i], a = Math.random() * Math.PI * 2, r = 11600 + Math.random() * 1200;
    C.pos.set(Math.cos(a) * r, (Math.random() - 0.5) * 260, Math.sin(a) * r);
    if (SF.crystalGlow){ SF.crystalGlow.geometry.attributes.position.setXYZ(i, C.pos.x, C.pos.y, C.pos.z); SF.crystalGlow.geometry.attributes.position.needsUpdate = true; }
  }
  const _cM = new THREE.Matrix4(), _cQ = new THREE.Quaternion(), _cS = new THREE.Vector3(), _cE = new THREE.Euler(), _cV = new THREE.Vector3();
  function moveComet(B, dt){
    B.th += B.w * dt;
    B.pos.set(Math.cos(B.th) * B.a - B.c, 0, Math.sin(B.th) * B.b).applyQuaternion(B.q);   // the Sun sits at one end of the ellipse
    B.vis.position.copy(B.pos); B.label.position.copy(B.pos).add(_cV.set(0, 220, 0));
    // the tail points straight away from the Sun, and grows longer the closer the comet comes to it
    _cV.copy(B.pos).normalize(); B.tail.quaternion.setFromUnitVectors(_cS.set(0, 1, 0), _cV);
    const near = clamp(1 - (B.pos.length() - 3000) / 28000, 0.25, 1); B.tail.scale.set(200 + near * 160, 1200 + near * 4200, 200 + near * 160);
  }
  function cargoDone(){
    const C = SF.cargo; SF.cargo = null; SS().jobs++; addCash(C.reward); persist();
    banner('CARGO DELIVERED!', `+${fmtR(C.reward)} · ${SS().jobs} jobs done · the Orbit Hub has more missions`, 'var(--gold)'); game.bannerT = 6;
    blip(880, .25, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 140); game.spaceTarget = SF.station;
  }
  const CARGO = [['MERCURY', 'solar panels'], ['VENUS', 'heat shields'], ['MOON', 'moon-base snacks'], ['MARS', 'rover spare tyres'], ['JUPITER', 'storm sensors'], ['EUROPA', 'ice drills'], ['SATURN', 'ring cameras'], ['TITAN', 'a submarine'], ['URANUS', 'a telescope'], ['NEPTUNE', 'wind meters']];
  function updateSpaceFun(dt){
    if (game.sx) game.sx.tick(dt);   // your own ship, missions, pirates… (src/features/space-life)
    if (!game.inSpace || game.inSurface) return;
    if (!SF.built || game.spaceRegion !== 'solar' || game.hyperT > 0) return;
    const P = game.ship.position, t = game.time;
    // station: spin the ring, blink the lights, and hand out jobs
    const St = SF.station; St.ring.rotation.y += dt * 0.15; St.lights.forEach((l, k) => l.visible = (t * 1.5 + k * 0.25) % 1 < 0.5);
    SF.hintT -= dt;
    if (SF.cargo){ const D = SF.cargo.dest; if (P.distanceTo(D.pos) - D.r < D.r * 1.2 + 250) cargoDone(); }
    // crystals: spin, and collect when you fly close
    const im = SF.crystalMesh;
    for (let i = 0; i < SF.crystals.length; i++){
      const C = SF.crystals[i]; C.spin += dt * 1.5;
      if (P.distanceTo(C.pos) < 90){ SS().crystals++; addCash(25000); persist(); placeCrystal(i);
        banner('STAR CRYSTAL!', `+${fmtR(25000)} · ${SS().crystals} collected · more are hidden all round the asteroid belt`, 'var(--cyan)'); game.bannerT = 3; blip(1320, .12, 'triangle'); setTimeout(() => blip(1760, .2, 'triangle'), 90); }
      _cM.compose(C.pos, _cQ.setFromEuler(_cE.set(0, C.spin, 0.3)), _cS.setScalar(26)); im.setMatrixAt(i, _cM);
    }
    im.instanceMatrix.needsUpdate = true;
    // comets
    for (const B of SF.comets){
      moveComet(B, dt); B.caughtT = Math.max(0, B.caughtT - dt);
      if (B.caughtT <= 0 && P.distanceTo(B.pos) < 220){ B.caughtT = 90; SS().comets++; addCash(150000); persist(); game.shake = Math.max(game.shake, 0.4);
        banner('COMET CAUGHT!', `${B.name} · +${fmtR(150000)} · comets caught: ${SS().comets}`, '#bfe8ff'); game.bannerT = 5; blip(990, .2, 'triangle'); setTimeout(() => blip(1480, .3, 'triangle'), 120); }
    }
    // ring race
    const R = SF.race, G = SF.gates;
    G.forEach((g, i) => { const want = R ? R.next : 0; g.vis.material.color.setHex(i === want ? 0xffd166 : 0x5ef2ff).multiplyScalar(HDR * (i === want ? 1.1 : 0.45)); g.vis.rotation.z += dt * (i === want ? 1.2 : 0.2); });
    SF.raceCool = Math.max(0, (SF.raceCool || 0) - dt);
    if (!R){ if (SF.raceCool <= 0 && P.distanceTo(G[0].pos) < 140){ SF.race = { next: 1, t: 0 }; game.spaceTarget = G[1]; banner('RING RACE!', 'Fly through the gold gates · the autopilot aims, you hold W', 'var(--gold)'); game.bannerT = 3; blip(880, .2, 'triangle'); } }
    else {
      R.t += dt;
      // race flight assist: in space nothing stops you sliding sideways, so during the race the rocket's motion is
      // gently turned to follow its nose (like a racing spaceship in a game, not a real one)
      if (!keys.left && !keys.right && !keys.up && !keys.down && !raw.ArrowUp && !raw.ArrowDown){ _aim.position.copy(P); _aim.lookAt(G[R.next].pos); _aim.rotateY(Math.PI); game.ship.quaternion.slerp(_aim.quaternion, Math.min(1, dt * 7)); }
      { let v = shipVel.length(); if (v > 1){ v = Math.min(v, keys.nos ? 900 : 520); _cV.set(0, 0, -1).applyQuaternion(game.ship.quaternion).multiplyScalar(v); shipVel.lerp(_cV, Math.min(1, dt * 4)); } }
      if (P.distanceTo(G[R.next].pos) < 140){
        blip(1000 + R.next * 40, .1, 'triangle');
        if (R.next === 0){ const best = !SS().raceBest || R.t < SS().raceBest; if (best) SS().raceBest = R.t; addCash(best ? 300000 : 150000); persist();
          banner(best ? 'NEW RECORD!' : 'RACE FINISHED!', `${fmtSecs(R.t)} · +${fmtR(best ? 300000 : 150000)} · best ${fmtSecs(SS().raceBest)}`, 'var(--gold)'); game.bannerT = 6; SF.race = null; game.spaceTarget = null; SF.raceCool = 8; }
        else { R.next = (R.next + 1) % G.length; game.spaceTarget = G[R.next]; }
      }
      if (SF.race && P.distanceTo(G[R.next].pos) > 9000){ SF.race = null; game.spaceTarget = null; banner('RACE CANCELLED', 'You flew too far from the gates', 'var(--pink)'); }
      if (SF.race) setPrompt(`RING RACE · ${fmtSecs(R.t)} · ${R.next === 0 ? 'last gate!' : `gate ${R.next + 1} of ${G.length}`}${SS().raceBest ? ' · best ' + fmtSecs(SS().raceBest) : ''}`);
    }
  }
  const earthBody = () => SPACE_BODIES[3];
  // start beside Earth (so you can see it) with the nose pointing at the Sun; lookAt aims +z, the nose is -z, so turn around
  // gravity: each body's pull at its surface grows with its size; you feel only the one whose pull is strongest
  let spaceGrav = null;
  function gravityBody(){
    let best = null, bg = 0;
    for (const B of spaceBodies){ if (B.eaten || B.galaxy || B.blackHole || !B.r) continue; const GM = 5 * Math.sqrt(B.r / 160) * B.r * B.r * (B.sun ? 0.5 : 1), d = game.ship.position.distanceTo(B.pos); if (d > B.r * 25) continue; const g = GM / (d * d); if (g > bg){ bg = g; best = { B, GM, d, g }; } }
    return best;
  }
  function placeShipByEarth(){
    const E = earthBody(), side = new THREE.Vector3(-E.pos.z, 0, E.pos.x).normalize();
    game.ship.position.copy(E.pos).addScaledVector(side, E.r + 380).add(new THREE.Vector3(0, 60, 0));
    game.ship.lookAt(0, 0, 0); game.ship.rotateY(Math.PI); shipVel.set(0, 0, 0);
    // you arrive in orbit round Earth: moving sideways at just the right speed to keep falling round it
    { const rel = new THREE.Vector3().subVectors(game.ship.position, E.pos), d = rel.length(), GM = 5 * Math.sqrt(E.r / 160) * E.r * E.r, dir = new THREE.Vector3(0, 1, 0).cross(rel).normalize();
      shipVel.copy(dir).multiplyScalar(Math.sqrt(GM / d)); game.ship.lookAt(game.ship.position.clone().sub(dir)); }
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55);
  }
  function enterSpace(){
    if (!game.spaceScene) buildSpace();
    if (game.sx) game.sx.entered();
    game.inSpace = true; $('tr').hidden = true;
    placeShipByEarth(); game.lastFact = '';
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 120);
    banner('SPACE!', 'W thrust · ↑↓ pitch · A/D turn · Shift warp · G pick a target · H hyperdrive', 'var(--cyan)'); blip(880, .3, 'triangle');
    setTimeout(() => { if (game.inSpace && !game.inSurface && game.spaceRegion === 'solar'){ banner('THINGS TO DO', 'Fly to the ORBIT HUB and press F to dock: buy your own ship, take missions, walk inside · grab star crystals in the asteroid belt · catch a comet · race Saturn’s rings · land on Europa and Titan. Press G to pick one!', 'var(--gold)'); game.bannerT = 8; } }, 5000);
    $('modeLabel').textContent = 'Space · Solar System';
  }
  function leaveSpace(){
    if (game.sx) game.sx.left();
    restoreEaten();
    game.inSpace = false; $('tr').hidden = false;
    rocket.phase = 'descent'; rocket.y = 700; rocket.vy = -60; rocket.x = rocket.padX + 40; rocket.z = rocket.padZ; rocket.mesh.rotation.z = 0;
    camPos.set(rocket.x - 60, 500, rocket.z + 60); camLook.set(rocket.x, 690, rocket.z);
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 120);
    banner('RE-ENTRY', 'Landing back at the Space Center', 'var(--peach)');
    $('modeLabel').textContent = 'Free Roam · Space Center';
  }
  function respawnNearEarth(msg, sub){
    placeShipByEarth(); game.shake = 1; banner(msg, sub, 'var(--pink)'); blip(90, .5, 'sawtooth');
  }
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();
  game.warpOn = false;
  game.shipK = { v: 1, acc: 1, warp: 1, turn: 1, assist: 0, cam: 1, race: false };   // how the ship you fly handles (1 = the rocket)
  // ---- deep space: leave the Milky Way and visit other galaxies, nebulas and (imaginary) alien worlds ----
  game.spaceRegion = 'solar'; game.deepScene = null; let deepBodies = []; game.spaceTarget = null; game.hyperT = 0;
  const GALAXIES = [
    { name: 'MILKY WAY', pos: [0, 0, 0], r: 60000, core: '#ffe8b0', arm: '#9ab8ff', arms: 4, n: 26000, tilt: 0.25, home: true, fact: 'Our home galaxy, with 100 to 400 billion stars. The Sun is just one of them! Fly into the bright centre (or press H) to go home.' },
    { name: 'ANDROMEDA', pos: [520000, 60000, -700000], r: 95000, core: '#fff0d0', arm: '#b8c8ff', arms: 2, n: 22000, tilt: 1.1, fact: 'The nearest big galaxy, 2.5 million light-years away. In about 4.5 billion years it will crash into the Milky Way!' },
    { name: 'TRIANGULUM', pos: [-420000, -50000, -520000], r: 42000, core: '#ffe0e8', arm: '#a8d8ff', arms: 3, n: 11000, tilt: 0.6, fact: 'The third-biggest galaxy in our Local Group, with about 40 billion stars.' },
    { name: 'WHIRLPOOL', pos: [880000, -110000, 280000], r: 55000, core: '#ffe8c0', arm: '#ff9ad0', arms: 2, n: 15000, tilt: 0.3, fact: 'A gorgeous spiral galaxy pulling on a smaller companion galaxy next to it.' },
    { name: 'M87', pos: [320000, -210000, 920000], r: 70000, core: '#ffe8c8', arm: '#ffd8b0', arms: 0, n: 16000, tilt: 0.2, elliptical: true, fact: 'A giant ball-shaped galaxy with trillions of stars. Its black hole, M87*, was the first black hole ever photographed!' },
    { name: 'SOMBRERO', pos: [-720000, 130000, 420000], r: 48000, core: '#fff4d8', arm: '#ffd8a0', arms: 0, n: 13000, tilt: 1.45, sombrero: true, fact: 'It looks like a giant hat! A huge bright bulge with a dark ring of dust around it.' },
  ];
  const NEBULAS = [
    { name: 'ORION NEBULA', pos: [95000, 12000, 45000], r: 9000, cols: ['#ff6fa8', '#7ad8ff', '#ffd0a0'], kind: 'cloud', fact: 'A star nursery 1,300 light-years away, where new stars are being born right now.' },
    { name: 'CRAB NEBULA', pos: [-90000, -18000, 70000], r: 7000, cols: ['#ffb060', '#5ab0ff', '#ff5a3a'], kind: 'burst', fact: 'The leftovers of a star that exploded. People on Earth saw the explosion in the year 1054.' },
    { name: 'PILLARS OF CREATION', pos: [45000, 22000, -115000], r: 9000, cols: ['#c8a070', '#5ad8a8', '#ffd890'], kind: 'pillars', fact: 'Giant towers of gas and dust in the Eagle Nebula, where baby stars form.' },
    { name: 'HELIX NEBULA', pos: [-70000, 32000, -95000], r: 7500, cols: ['#ff5a5a', '#5ad8ff', '#ffd060'], kind: 'eye', fact: 'Nicknamed the Eye of God. It is what is left of a dying star like our Sun.' },
  ];
  const ALIEN_WORLDS = [
    { name: 'ZYRA', galaxy: 1, off: [30000, 50000, 125000], r: 700, col: '#7a4ad8', land: 'zyra', fact: 'Zyra is an imaginary alien world in Andromeda, covered in glowing crystal towers. Fly into it to land!' },
    { name: 'PYRON', galaxy: 3, off: [-20000, 30000, 75000], r: 650, col: '#c84a1a', land: 'pyron', fact: 'Pyron is an imaginary lava world in the Whirlpool Galaxy. Fly into it to land, but stay out of the lava!' },
  ];
  function galaxyPoints(G){
    const N = G.n, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), core = new THREE.Color(G.core), arm = new THREE.Color(G.arm), c = new THREE.Color();
    for (let i = 0; i < N; i++){
      let x, y, z, t;
      if (G.elliptical){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(Math.pow(Math.random(), 1.8) * G.r); x = v.x; y = v.y * 0.75; z = v.z; t = v.length() / G.r; }
      else if (G.sombrero){ const a = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), 1.6) * G.r; t = rr / G.r; const bulge = Math.random() < 0.45; x = Math.cos(a) * rr * (bulge ? 0.45 : 1); z = Math.sin(a) * rr * (bulge ? 0.45 : 1); y = (Math.random() - 0.5) * G.r * (bulge ? 0.45 * (1 - t) : 0.03); }
      else if (Math.random() < 0.18){ const rr = Math.pow(Math.random(), 2) * G.r * 0.22, a = Math.random() * Math.PI * 2; x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = (Math.random() - 0.5) * G.r * 0.08; t = 0; }
      else { const k = Math.floor(Math.random() * G.arms), rr = Math.pow(Math.random(), 0.75) * G.r; t = rr / G.r; const a = k / G.arms * Math.PI * 2 + t * 5.5 + (Math.random() - 0.5) * (0.5 + t * 0.4); x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = (Math.random() - 0.5) * G.r * 0.03 * (1.4 - t); }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      c.copy(core).lerp(arm, Math.min(1, t * 1.4)); if (Math.random() < 0.05) c.set('#ff7ab8'); c.multiplyScalar(0.55 + Math.random() * 0.6); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: G.r * 0.009, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    if (!GFX_HIGH || G.elliptical || G.sombrero || !G.arms) return m;
    // High graphics: a second layer of fine stars (hot blue ones along the arms, old yellow and red ones in the middle),
    // dark dust lanes on the inside edge of each arm, and pink glowing clouds where new stars are being born
    const grp = new THREE.Group(); grp.add(m);
    const armAt = (t, k, spread) => { const rr = t * G.r, a = k / G.arms * Math.PI * 2 + t * 5.5 + (Math.random() - 0.5) * spread; return [Math.cos(a) * rr, (Math.random() - 0.5) * G.r * 0.02 * (1 - t * 0.5), Math.sin(a) * rr]; };
    const N2 = Math.round(G.n * 1.2), p2 = new Float32Array(N2 * 3), c2 = new Float32Array(N2 * 3), cc = new THREE.Color();
    for (let i = 0; i < N2; i++){ const t = Math.pow(Math.random(), 0.8), q = armAt(t, Math.floor(Math.random() * G.arms), 0.35 + t * 0.3); p2.set(q, i * 3);
      const hue = Math.random(); cc.set(t < 0.25 ? (hue < 0.6 ? '#ffd9a0' : '#ffb27a') : (hue < 0.5 ? '#9fc4ff' : hue < 0.8 ? '#e8eeff' : '#ffe2b0')).multiplyScalar(0.4 + Math.random() * 0.5); c2.set([cc.r, cc.g, cc.b], i * 3); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g2.setAttribute('color', new THREE.BufferAttribute(c2, 3));
    grp.add(new THREE.Points(g2, new THREE.PointsMaterial({ size: G.r * 0.0045, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const ND = 900, pd = new Float32Array(ND * 3); for (let i = 0; i < ND; i++){ const t = 0.12 + Math.random() * 0.75, k = Math.floor(Math.random() * G.arms), q = armAt(t, k, 0.12); const a = Math.atan2(q[2], q[0]) - 0.13, rr = Math.hypot(q[0], q[2]); pd.set([Math.cos(a) * rr, q[1] * 0.4, Math.sin(a) * rr], i * 3); }
    const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.BufferAttribute(pd, 3));
    grp.add(new THREE.Points(gd, new THREE.PointsMaterial({ size: G.r * 0.05, map: smokeTexEarly(), color: 0x140a06, transparent: true, opacity: 0.32, depthWrite: false })));
    const NH = 160, ph = new Float32Array(NH * 3); for (let i = 0; i < NH; i++) ph.set(armAt(0.2 + Math.random() * 0.7, Math.floor(Math.random() * G.arms), 0.25), i * 3);
    const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.BufferAttribute(ph, 3));
    grp.add(new THREE.Points(gh, new THREE.PointsMaterial({ size: G.r * 0.03, map: glowTex, color: new THREE.Color(1, 0.35, 0.6).multiplyScalar(0.8), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
    return grp;
  }
  function buildDeep(){
    game.deepScene = new THREE.Scene(); game.deepScene.background = new THREE.Color(0x010006);
    const N = 4000, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(2.6e6); pos.set([v.x, v.y, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    game.deepScene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, color: 0x8a86a8 })));
    // far-away background galaxies: tiny smudges in every direction
    for (let k = 0; k < 60; k++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(2.2e6); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color().setHSL(Math.random(), 0.4, 0.6), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.copy(v); sp.scale.set(30000 + Math.random() * 30000, 12000 + Math.random() * 12000, 1); game.deepScene.add(sp); }
    game.deepScene.add(new THREE.AmbientLight(0x8080a0, 0.7)); const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(1, 0.5, 0.3); game.deepScene.add(key);
    for (const G of GALAXIES){
      const grp = new THREE.Group(); grp.position.set(...G.pos); grp.rotation.set(G.tilt, Math.random() * 6, G.tilt * 0.3); game.deepScene.add(grp);
      grp.add(galaxyPoints(G));
      const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(G.core).multiplyScalar(HDR * 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); coreGlow.scale.setScalar(G.r * (G.sombrero ? 0.55 : 0.45)); if (G.sombrero) coreGlow.material.color.multiplyScalar(0.6); grp.add(coreGlow);
      if (G.sombrero){ const dust = new THREE.Mesh(new THREE.TorusGeometry(G.r * 0.8, G.r * 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: 0x0a0604, transparent: true, opacity: 0.85 })); dust.rotation.x = Math.PI / 2; grp.add(dust); }
      if (G.name === 'WHIRLPOOL'){ const comp = galaxyPoints({ r: G.r * 0.3, core: '#ffe8c0', arm: '#ffd0a0', arms: 0, n: 3000, sombrero: true }); comp.position.set(G.r * 1.05, 0, G.r * 0.3); grp.add(comp); }
      G.group = grp; const lab = spaceLabel(G.name, '#d8c8ff'); lab.position.set(G.pos[0], G.pos[1] + G.r * 0.35, G.pos[2]); game.deepScene.add(lab);
      deepBodies.push({ name: G.name, r: G.r, pos: new THREE.Vector3(...G.pos), galaxy: true, group: grp, label: lab, home: G.home, coreR: G.r * 0.05, fact: G.fact, target: true });
    }
    for (const Nb of NEBULAS){
      const grp = new THREE.Group(); grp.position.set(...Nb.pos); game.deepScene.add(grp);
      const puff = (x, y, z, sc, col, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexEarly(), color: new THREE.Color(col), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.set(sc, sc, 1); sp.material.rotation = Math.random() * 6; grp.add(sp); };
      const R = Nb.r;
      if (Nb.kind === 'eye'){ for (let k = 0; k < 110; k++){ const a = k / 110 * Math.PI * 2, rr = R * (0.62 + Math.random() * 0.2); puff(Math.cos(a) * rr, Math.sin(a) * rr, (Math.random() - 0.5) * R * 0.1, R * 0.26, Nb.cols[k % 3 === 0 ? 2 : 0], 0.2); } for (let k = 0; k < 30; k++){ const a = Math.random() * Math.PI * 2, rr = Math.random() * R * 0.45; puff(Math.cos(a) * rr, Math.sin(a) * rr, 0, R * 0.3, Nb.cols[1], 0.12); } grp.userData.face = true; }
      else if (Nb.kind === 'pillars'){ for (const [px, h] of [[-0.35, 1.2], [0, 1.6], [0.35, 0.9]]) for (let k = 0; k < 30; k++){ const t = k / 30; puff(px * R + (Math.random() - 0.5) * R * 0.12, (t - 0.5) * R * h, (Math.random() - 0.5) * R * 0.12, R * (0.28 - t * 0.12), Nb.cols[0], 0.5); } for (let k = 0; k < 40; k++) puff((Math.random() - 0.5) * R * 2, (Math.random() - 0.5) * R * 1.6, (Math.random() - 0.5) * R, R * 0.7, Nb.cols[1 + (k % 2)], 0.18); }
      else if (Nb.kind === 'burst'){ for (let k = 0; k < 120; k++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(R * Math.pow(Math.random(), 0.5)); puff(v.x, v.y, v.z, R * (0.25 + Math.random() * 0.3), Nb.cols[k % 3], 0.3); } const pul = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xffffff).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pul.scale.setScalar(R * 0.12); grp.add(pul); }
      else { for (let k = 0; k < 140; k++){ const v = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.4).multiplyScalar(R); puff(v.x, v.y, v.z, R * (0.3 + Math.random() * 0.5), Nb.cols[k % 3], 0.13); } for (let k = 0; k < 4; k++){ const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xffffff).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); st.position.set((Math.random() - 0.5) * R * 0.3, (Math.random() - 0.5) * R * 0.2, (Math.random() - 0.5) * R * 0.2); st.scale.setScalar(R * 0.06); grp.add(st); } }
      const lab = spaceLabel(Nb.name, '#ffc6dc'); lab.position.set(Nb.pos[0], Nb.pos[1] + R * 0.9, Nb.pos[2]); game.deepScene.add(lab);
      deepBodies.push({ name: Nb.name, r: Nb.r, pos: new THREE.Vector3(...Nb.pos), nebula: true, fact: Nb.fact, target: true });
    }
    for (const W of ALIEN_WORLDS){
      const G = GALAXIES[W.galaxy], p = new THREE.Vector3(G.pos[0] + W.off[0], G.pos[1] + W.off[1], G.pos[2] + W.off[2]);
      const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(W.land === 'zyra' ? 0x9ad8ff : 0xffb060).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); star.position.copy(p).add(new THREE.Vector3(-W.r * 6, W.r * 2, -W.r * 4)); star.scale.setScalar(W.r * 4); game.deepScene.add(star);
      const PM = planetMaterial({ col: W.col, name: W.name, kind: W.land }), m = new THREE.Mesh(new THREE.SphereGeometry(W.r, 64, 40), PM.mat); m.position.copy(p); game.deepScene.add(m); alienExtras(m, W.r, PM.M, W.col);
      if (W.land === 'zyra'){ const ring = new THREE.Mesh(new THREE.RingGeometry(W.r * 1.4, W.r * 2.1, 96), new THREE.MeshBasicMaterial({ color: 0x9a7aff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2 + 0.4; m.add(ring); }
      const lab = spaceLabel(W.name, '#7dffb0'); lab.position.copy(p).add(new THREE.Vector3(0, W.r * 1.4, 0)); game.deepScene.add(lab);
      deepBodies.push({ name: W.name, r: W.r, pos: p, land: W.land, mesh: m, label: lab, fact: W.fact, target: true });
    }
    // the Phoenix Cluster: a crowd of galaxies swimming in hot glowing gas, far from everything. At its heart is a giant
    // galaxy making new stars very fast (blue streams of young stars), and in the middle of that, Phoenix A*,
    // one of the heaviest black holes ever found (about 100 billion Suns)
    const phxP = new THREE.Vector3(-150000, 260000, -980000), cl = new THREE.Group(); cl.position.copy(phxP); game.deepScene.add(cl);
    const haze = (sc, col, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(col).multiplyScalar(op), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(sc); cl.add(sp); return sp; };
    haze(700000, 0x3a2a8a, 0.12); haze(300000, 0x7a4ad0, 0.1);
    const big = galaxyPoints({ r: 170000, core: '#fff2dc', arm: '#ffc8a0', arms: 0, n: 14000, elliptical: true }); big.material.size *= 0.8; cl.add(big);
    // blue streams of brand-new stars curling out of the middle
    { const N = 4200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color();
      for (let i = 0; i < N; i++){ const k = i % 7, t = Math.pow(Math.random(), 0.7), a = k / 7 * Math.PI * 2 + t * 2.4 + (Math.random() - 0.5) * 0.25, rr = 60000 + t * 110000;
        pos.set([Math.cos(a) * rr, (Math.random() - 0.5) * 14000 + Math.sin(t * 7 + k) * 16000, Math.sin(a) * rr], i * 3);
        c.set(Math.random() < 0.2 ? '#ff8ad8' : Math.random() < 0.5 ? '#8ac8ff' : '#d8ecff').multiplyScalar(0.6 + Math.random() * 0.6); col.set([c.r, c.g, c.b], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      cl.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1800, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }
    // the other galaxies of the cluster, round and plump, a few spirals among them
    for (let k = 0; k < 14; k++){
      const a = k / 14 * Math.PI * 2 + Math.random() * 0.3, rr = 260000 + Math.random() * 200000, sp = k % 4 === 0;
      const gx = galaxyPoints({ r: 20000 + Math.random() * 22000, core: '#fff0d8', arm: sp ? '#a8c0ff' : '#ffd8b8', arms: sp ? 2 : 0, n: sp ? 3000 : 2200, elliptical: !sp });
      gx.position.set(Math.cos(a) * rr, (Math.random() - 0.5) * 200000, Math.sin(a) * rr); gx.rotation.set(Math.random() * 3, Math.random() * 3, 0); cl.add(gx);
    }
    const phx = makeBlackHole(12000, { jets: 16, jetCol: 0xff7ad8, warm: 0xffa040, tilt: 0.35 }); phx.group.position.copy(phxP); game.deepScene.add(phx.group); deepBHs.push(phx);
    const pl = spaceLabel('PHOENIX A*', '#ff9a5a'); pl.position.copy(phxP).add(new THREE.Vector3(0, 52000, 0)); game.deepScene.add(pl);
    const cll = spaceLabel('PHOENIX CLUSTER', '#ffc6dc'); cll.position.copy(phxP).add(new THREE.Vector3(0, -240000, 0)); game.deepScene.add(cll);
    deepBodies.push({ name: 'PHOENIX A*', r: 12000, pos: phxP.clone(), blackHole: true, bh: phx, grp: phx.group, label: pl, target: true, fact: 'Phoenix A* is one of the heaviest black holes ever found: about 100 billion Suns, even heavier than TON 618! It sits in the middle of the Phoenix Cluster, 5.8 billion light-years away. Press P to make your black hole fight it.' });
  }
  const deepBHs = [];
  const regionOf = B => B.home2 ? 'solar' : B.galKey ? 'gal:' + B.galKey : deepBodies.includes(B) ? 'deep' : 'solar';
  const curGal = () => game.spaceRegion.startsWith('gal:') ? galInteriors[game.spaceRegion.slice(4)] : null;
  const currentSpaceScene = () => game.spaceRegion === 'solar' ? game.spaceScene : game.spaceRegion === 'deep' ? game.deepScene : curGal().scene;
  const regionBodies = () => game.spaceRegion === 'solar' ? spaceBodies : game.spaceRegion === 'deep' ? deepBodies : curGal().bodies;
  // ---- black holes anywhere: event horizon, swirling accretion disk, lensed halo, photon ring and jets; they pull you in ----
  /* a detailed black hole, drawn by tracing light rays through its gravity (in units of its event-horizon size):
     - light bends round it, so the far side of the glowing disk shows up over the top and under the bottom, and a thin
       bright ring forms where light circles the hole before escaping
     - the side of the disk spinning toward you is brighter and bluer, the side spinning away dimmer and redder
       (Doppler beaming), and light from close to the hole is reddened as it climbs out (gravitational redshift)
     - stars behind it are bent and stretched round the edge
     - thin jets shoot out of the poles and sparks of hot gas spiral into the disk */
  const BH_FRAG = `uniform vec3 uCam, uHot, uCool, uOth; uniform float uTime, uHDR, uIn, uOut, uDisk, uBright, uOthR;
  varying vec3 vL;
  float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float hash1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float noise1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash1(i), hash1(i + 1.0), f); }
  vec3 starfield(vec3 d){ vec3 c = vec3(0.0);
    for (int k = 0; k < 2; k++){ float sc = k == 0 ? 90.0 : 210.0; vec3 q = d * sc, id = floor(q), f = fract(q) - 0.5; float h = hash3(id + float(k) * 17.3);
      if (h > 0.965) c += smoothstep(0.42, 0.0, length(f)) * mix(vec3(1.0, 0.82, 0.65), vec3(0.65, 0.78, 1.0), hash3(id + 5.1)) * (0.6 + 30.0 * (h - 0.965)); }
    return c; }
  // the glowing gas where a light ray crosses the thin disk: fine rings of hot gas that orbit (inner rings faster),
  // brightest at the inner edge, a bit brighter on the side spinning toward you
  vec4 diskAt(vec3 q, vec3 v){
    float rq = length(q.xz); if (rq < uIn * 0.92 || rq > uOut * max(uDisk, 0.05)) return vec4(0.0);
    float ang = atan(q.z, q.x), a2 = ang - uTime * 1.6 / pow(rq, 1.5), lr = log(rq);
    float rings = 0.45 + 0.55 * noise1(lr * 34.0) * (0.6 + 0.4 * noise1(lr * 9.0 + 3.0));
    float clump = 0.72 + 0.28 * sin(a2 * 3.0 + noise1(lr * 7.0) * 6.283) * sin(a2 * 2.0 + 1.3 + noise1(lr * 15.0 + 9.0) * 6.283);
    float edgeIn = smoothstep(uIn * 0.92, uIn * 1.12, rq), edgeOut = 1.0 - smoothstep(uOut * 0.45 * uDisk, uOut * uDisk, rq);
    float prof = pow(uIn / rq, 1.6) * edgeIn * edgeOut;
    float beta = min(0.55, sqrt(0.5 / rq)), gam = 1.0 / sqrt(1.0 - beta * beta);
    vec3 vel = beta * normalize(vec3(-q.z, 0.0, q.x));
    float dop = 1.0 / (gam * (1.0 - dot(vel, -v))), grav = sqrt(max(0.1, 1.0 - 1.0 / rq)), g = dop * grav;
    float temp = clamp(pow(uIn / rq, 0.8) * g, 0.0, 1.4);
    vec3 bb = mix(uCool, uHot, clamp(temp, 0.0, 1.0)); bb = mix(bb, vec3(1.0, 0.93, 0.8), clamp(temp - 1.0, 0.0, 0.4));
    float lum = prof * rings * clump * clamp(g * g * g, 0.25, 2.4) * min(1.0, uDisk * 1.5);
    return vec4(bb * lum, clamp(edgeIn * edgeOut * (0.35 + 0.6 * rings) * min(1.0, uDisk * 1.5), 0.0, 0.92));
  }
  void main(){
    vec3 ro = uCam, rd = normalize(vL - uCam); const float BOUND = 16.0;
    float b = dot(ro, rd), c = dot(ro, ro) - BOUND * BOUND, h = b * b - c;
    if (c > 0.0){ if (h < 0.0 || -b - sqrt(h) < 0.0) discard; ro += rd * (-b - sqrt(h)); }
    vec3 p = ro, v = rd, col = vec3(0.0); float T = 1.0; vec3 Lm = cross(p, v); float h2 = dot(Lm, Lm); bool hole = false; float minR = 99.0;
    // a tiny random nudge per pixel hides the steps of the ray march
    float jit = hash1(dot(gl_FragCoord.xy, vec2(1.0, 57.0)) + fract(uTime * 7.0) * 13.0);
    for (int i = 0; i < 150; i++){
      float r = length(p); minR = min(minR, r);
      if (r < 1.0){ hole = true; break; }
      if (r > BOUND + 0.5 && dot(p, v) > 0.0) break;
      if (T < 0.02) break;
      float dt = clamp(0.085 * r, 0.025, 0.9) * (i == 0 ? jit + 0.05 : 1.0);
      vec3 acc = -1.5 * h2 * p / pow(r, 5.0);
      // a second black hole nearby (in a fight) bends the light too, and swallows rays that come too close
      if (uOthR > 0.0){ vec3 dO = p - uOth; float rO = max(length(dO), 0.2); if (rO < uOthR){ hole = true; break; } acc -= uOthR * 1.2 * dO / (rO * rO * rO); dt = min(dt, max(0.03, 0.1 * rO)); }
      vec3 vn = v + acc * dt, pn = p + vn * dt;
      // the ray crosses the disk: take the exact crossing point, so the disk is crisp, both in front and bent over the top
      if (uDisk > 0.01 && p.y * pn.y < 0.0){
        vec3 q = mix(p, pn, p.y / (p.y - pn.y)); vec4 D = diskAt(q, normalize(vn));
        col += T * D.rgb * (0.9 + uHDR * 0.9) * uBright; T *= 1.0 - D.a;
      }
      p = pn; v = vn;
    }
    // the photon ring: light that just escapes after circling the hole makes a thin, sharp ring at the edge of the shadow
    float bImp = sqrt(h2), rw = max(0.018, length(uCam) * 0.0012);
    float ring = exp(-pow(max(0.0, bImp - 2.61) / rw, 2.0)) * step(2.585, bImp);
    if (!hole) col += T * vec3(1.0, 0.78, 0.48) * ring * (0.35 + 0.5 * uDisk) * (0.6 + uHDR * 0.35) * uBright;
    // a soft warm glow hanging round the disk
    col += vec3(1.0, 0.55, 0.22) * exp(-max(0.0, minR - 2.6) / 2.4) * 0.07 * uDisk * uBright * T;
    // keep the brightest gas golden instead of a white blob
    col = 2.6 * (1.0 - exp(-col / 2.6));
    if (hole){ gl_FragColor = vec4(col, 1.0); return; }
    vec3 dir = normalize(v); float bend = acos(clamp(dot(dir, rd), -1.0, 1.0)), ab = smoothstep(0.015, 0.2, bend);
    vec3 bg = starfield(dir) * ab * T;
    gl_FragColor = vec4(col + bg, clamp(1.0 - T * (1.0 - ab), 0.0, 1.0));
  }`;
  function makeBHVisual(rs, opts){
    opts = opts || {};
    const outer = new THREE.Group(), tiltG = new THREE.Group(); tiltG.rotation.x = opts.tilt || 0.22; outer.add(tiltG);
    const U = { uCam: { value: new THREE.Vector3(0, 0, 20) }, uTime: { value: 0 }, uHDR: { value: HDR }, uIn: { value: 2.6 }, uOut: { value: 12 }, uDisk: { value: opts.disk === undefined ? 1 : opts.disk }, uBright: { value: 1 }, uOth: { value: new THREE.Vector3() }, uOthR: { value: 0 }, uHot: { value: new THREE.Color(opts.hot || 0xffd894) }, uCool: { value: new THREE.Color(opts.cool || 0xc2400c) } };
    const lens = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: BH_FRAG }));
    lens.scale.setScalar(rs); lens.frustumCulled = false; lens.renderOrder = 2; tiltG.add(lens);
    // jets: huge beams shooting out of the poles: a wide glowing sheath round a bright white-hot core, with knots racing outwards
    const jetU = { uTime: U.uTime, uCol: { value: new THREE.Color(opts.jetCol || 0x8ac8ff).multiplyScalar(HDR * 0.9) }, uBoost: { value: 1 } }, jets = [];
    const jetFrag = core => 'uniform float uTime, uBoost; uniform vec3 uCol; varying vec2 vU; varying float vF; float h(float x){ return fract(sin(x * 91.3) * 437.5); } void main(){ float y = vU.y; float flow = 0.7 + 0.3 * sin(y * 30.0 - uTime * 9.0); float knots = pow(0.5 + 0.5 * sin(y * 16.0 - uTime * 3.5), 10.0) * 1.6; float a = pow(vF, ' + (core ? '1.5' : '3.0') + ') * pow(1.0 - y, 1.2) * smoothstep(0.0, 0.03, y) * (flow + knots) * uBoost; vec3 c = ' + (core ? 'mix(uCol, vec3(0.85, 0.95, 1.0), 0.25) * 1.3' : 'uCol * 0.6') + '; gl_FragColor = vec4(c * a, 1.0); }';
    const jetVS = 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }';
    const jetMats = [false, true].map(core => new THREE.ShaderMaterial({ uniforms: jetU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: jetVS, fragmentShader: jetFrag(core) }));
    for (const sd of [-1, 1]) for (const core of [false, true]){
      const L = 110, r0 = core ? 0.12 : 0.35, r1 = core ? 1.6 : 7.5, g = new THREE.CylinderGeometry(sd > 0 ? r1 : r0, sd > 0 ? r0 : r1, L, core ? 16 : 32, 16, true); const j = new THREE.Mesh(g, jetMats[core ? 1 : 0]); j.scale.setScalar(rs); j.frustumCulled = false; j.renderOrder = 3;
      if (sd < 0){ const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); } tiltG.add(j); jets.push({ m: j, sd, half: L / 2 }); }
    // sparks of hot gas spiralling in (they speed up as they fall, like real orbits)
    const SN = 420, sp = new Float32Array(SN * 3), sR = new Float32Array(SN), sA = new Float32Array(SN), sY = new Float32Array(SN);
    for (let i = 0; i < SN; i++){ sR[i] = 3 + Math.random() * 13; sA[i] = Math.random() * Math.PI * 2; sY[i] = (Math.random() - 0.5) * 0.5; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.22 * rs, map: glowTex, color: new THREE.Color(1, 0.7, 0.4).multiplyScalar(HDR), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sparks.scale.setScalar(rs); sparks.frustumCulled = false; tiltG.add(sparks);
    const _c = new THREE.Vector3(), _w = new THREE.Vector3();
    const V = { group: outer, tilt: tiltG, lens, U, jets, sparks, other: null, boostV: 1, brightV: 1 };
    V.setDisk = k => { U.uDisk.value = k; };
    V.blast = (jet, bright) => { V.boostV = Math.max(V.boostV, jet); V.brightV = Math.max(V.brightV, bright); };
    V.setOther = o => { V.other = o; if (!o) U.uOthR.value = 0; };
    function update(cam, t, dt){
      U.uTime.value = t; lens.updateMatrixWorld(); U.uCam.value.copy(_c.copy(cam.position)); lens.worldToLocal(U.uCam.value);
      // flares die down; jets only shine while it has a disk to feed them
      V.boostV = 1 + (V.boostV - 1) * Math.exp(-dt * 0.7); V.brightV = 1 + (V.brightV - 1) * Math.exp(-dt * 0.9);
      jetU.uBoost.value = V.boostV * Math.min(1, U.uDisk.value * 1.4); U.uBright.value = V.brightV;
      for (const J of jets){ J.m.visible = U.uDisk.value > 0.15; const k = 1 + (V.boostV - 1) * 0.5; J.m.scale.set(rs, rs * k, rs); J.m.position.y = J.sd * (J.half * k + 3.0) * rs; }
      sparks.visible = U.uDisk.value > 0.2; sparks.material.opacity = Math.min(1, U.uDisk.value * 1.5);
      if (V.other){ V.other.lens.getWorldPosition(_w); lens.worldToLocal(_w); U.uOth.value.copy(_w); U.uOthR.value = V.other.lens.getWorldScale(_c).x / lens.getWorldScale(_w.clone()).x; }
      for (let i = 0; i < SN; i++){ const r = sR[i]; sA[i] += dt * 2.2 / Math.pow(r, 1.5); let nr = r - dt * 0.5 / Math.sqrt(r); if (nr < 2.4){ nr = 12 + Math.random() * 4; sA[i] = Math.random() * Math.PI * 2; } sR[i] = nr;
        sp[i * 3] = Math.cos(sA[i]) * nr; sp[i * 3 + 1] = sY[i] * nr * 0.08; sp[i * 3 + 2] = Math.sin(sA[i]) * nr; }
      sg.attributes.position.needsUpdate = true;
    }
    V.update = update; return V;
  }
  function makeBlackHole(r, opts){
    opts = opts || {};
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const mk = (rin, rout, alpha) => new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uHDR: { value: HDR }, uIn: { value: rin }, uOut: { value: rout }, uAlpha: { value: alpha }, uHot: { value: new THREE.Color(opts.hot || 0xffffff) }, uWarm: { value: new THREE.Color(opts.warm || 0xff8c26) }, uCool: { value: new THREE.Color(opts.cool || 0x991f0d) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uHDR, uIn, uOut, uAlpha; uniform vec3 uHot, uWarm, uCool; varying vec3 vP;
      void main(){ float r = length(vP.xy), t = clamp((r - uIn) / (uOut - uIn), 0.0, 1.0), a = atan(vP.y, vP.x);
        float swirl = 0.55 + 0.45 * sin(a * 7.0 + log(r) * 18.0 - uTime * 2.5) * sin(a * 3.0 - uTime * 1.3 + r * 0.002);
        vec3 col = mix(uHot, mix(uWarm, uCool, smoothstep(0.3, 1.0, t)), smoothstep(0.0, 0.35, t));
        float alpha = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.7, 1.0, t)) * swirl;
        gl_FragColor = vec4(col * (0.35 + uHDR * 0.45) * (1.25 - t), alpha * uAlpha); }` });
    const diskMat = mk(r * 1.25, r * 4.2, 0.85), haloMat = mk(r * 1.05, r * 2.2, 0.45);
    const disk = new THREE.Mesh(new THREE.RingGeometry(r * 1.25, r * 4.2, 128, 6), diskMat); disk.rotation.x = -Math.PI / 2 + (opts.tilt || 0.22); grp.add(disk);
    const halo = new THREE.Mesh(new THREE.RingGeometry(r * 1.05, r * 2.2, 96, 4), haloMat); grp.add(halo);
    const photon = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.018, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(HDR * 0.9) })); grp.add(photon);
    if (opts.jets){ const jets = new THREE.Group(); jets.rotation.x = opts.tilt || 0.22; grp.add(jets); const jm = new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.jetCol || 0x6ab0ff), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      for (const sd of [-1, 1]){ const L = r * opts.jets, j = new THREE.Mesh(new THREE.ConeGeometry(r * 0.4, L, 24, 1, true), jm); j.position.y = sd * L / 2; if (sd > 0) j.rotation.x = Math.PI; jets.add(j); } }
    // the old flat disk is kept (other code still points at it) but hidden behind the new ray-traced one
    for (const c of grp.children) c.visible = false;
    const vis = makeBHVisual(r * 0.45, { tilt: opts.tilt || 0.22, cool: opts.cool, jetCol: opts.jetCol });
    if (opts.warm === 0x5ab0ff){ vis.group.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.uHot){ o.material.uniforms.uHot.value.set(0xe8f4ff); o.material.uniforms.uCool.value.set(0x2a4ad8); } }); }
    grp.add(vis.group);
    return { group: grp, diskMat, haloMat, halo, photon, r, vis };
  }
  function animBH(bh){ bh.diskMat.uniforms.uTime.value = game.time; bh.haloMat.uniforms.uTime.value = game.time; bh.halo.lookAt(spaceCam.position); bh.photon.lookAt(spaceCam.position); if (bh.vis) bh.vis.update(spaceCam, game.time, game.gdt); }

  // ---- inside every galaxy: star systems, planets to land on, gas clouds, black holes ----
  const GAL_INTERIOR = {
    'MILKY WAY': { bg: 0x02030c, bh: { name: 'SAGITTARIUS A*', r: 3200, fact: 'The giant black hole at the centre of our Milky Way, about 4 million times heavier than the Sun. Astronomers photographed it in 2022!' },
      extra: [{ kind: 'cygnus', name: 'CYGNUS X-1', fact: 'The first black hole ever discovered (in 1964). It is slowly eating a giant blue star right next to it!' }], solarLink: true, systems: 3, enter: 'You are inside our home galaxy! Find Sagittarius A* at the centre, Cygnus X-1, and the Solar System.' },
    'ANDROMEDA': { bg: 0x04030c, bh: { name: 'M31*', r: 4200, fact: 'The black hole at the heart of Andromeda is over 100 million times heavier than the Sun.' }, systems: 5, enter: 'Welcome to Andromeda! Its giant black hole M31* waits at the centre. Explore its star systems.' },
    'TRIANGULUM': { bg: 0x02060c, bh: null, cluster: true, systems: 4, enter: 'Triangulum is special: scientists have NOT found a giant black hole at its centre, just a bright crowd of stars!' },
    'WHIRLPOOL': { bg: 0x0a0310, bh: { name: 'WHIRLPOOL CORE', r: 3600, warm: 0xff5ab8, cool: 0x6a1a8a, fact: 'A hungry black hole sits in the Whirlpool’s centre, lighting up the swirling gas around it.' },
      extra: [{ kind: 'stellar', name: 'ROGUE BLACK HOLE', fact: 'Some black holes drift through space all alone. This one is just a pretend one, but real lonely black holes exist!' }], systems: 4, enter: 'Inside the Whirlpool Galaxy! Watch out for its black holes.' },
    'SOMBRERO': { bg: 0x0a0806, bh: { name: 'SOMBRERO CORE', r: 5200, fact: 'The Sombrero’s black hole is about a billion times heavier than the Sun, one of the heaviest in nearby galaxies.' }, systems: 3, enter: 'Inside the Sombrero Galaxy! A huge bright bulge of stars surrounds its giant black hole.' },
    'M87': { bg: 0x0a0604, bh: { name: 'M87*', r: 6800, jets: 22, jetCol: 0x7ab8ff, fact: 'The first black hole ever photographed (2019)! It is 6.5 billion times heavier than the Sun and shoots a jet thousands of light-years long.' }, systems: 3, enter: 'Inside the giant galaxy M87! Its famous black hole M87* fires a huge blue jet.' },
  };
  const STAR_TYPES = [{ t: 'Red dwarf', col: 0xff6a3a, r: 500 }, { t: 'Yellow star', col: 0xffe08a, r: 900 }, { t: 'Blue giant', col: 0x8ab8ff, r: 1500 }, { t: 'White dwarf', col: 0xf0f4ff, r: 260 }, { t: 'Orange star', col: 0xffa850, r: 750 }];
  const PLANET_NAMES = ['VELA PRIME', 'KRYOS', 'TUNDRIA', 'ZEPHRA', 'MIROX', 'SOLUN', 'AQUILO', 'FERRO', 'NYXA', 'ORIEL', 'GLACIA', 'VERDANT', 'CINDRA', 'HALCYON', 'OBSIDIA', 'LUMEN', 'TALOS', 'NIMBUS', 'SKARA', 'ELARA', 'BOREA', 'QUASIM', 'RHEA NOVA', 'DRAVEN', 'PYXIS', 'MAREL', 'ZANTHE', 'OKORO', 'VESPER', 'ILLYA'];
  const WORLD_KINDS = [
    { kind: 'ice', col: '#9ac8ff', s: { g: 0.3, sky: ['#0a1a3a', '#8ac8ff'], ground: ['#7a9ac8', '#f0f8ff'], hill: 100, craters: 14, fog: ['#6a9ad8', 400, 2400], stars: true, skyBody: 'moons', feature: 'crystals', crystalCols: [0xc8f0ff, 0x8ad8ff, 0xffffff], crystal: '#c8f0ff', fact: 'An imaginary ice world. Everything sparkles, and gravity is low!' } },
    { kind: 'toxic', col: '#7ad84a', s: { g: 0.5, sky: ['#0a2a0a', '#8aff6a'], ground: ['#1a3a14', '#7aa83a'], hill: 85, craters: 12, fog: ['#3a6a1a', 300, 2200], skyBody: 'redsun', feature: 'lavaSea', lava: -12, lavaCol: 0x6aff3a, lavaTitle: 'ACID!', lavaMsg: 'The rover drove into the glowing green acid. Respawned at the rocket.', crystal: '#d8ff6a', fact: 'An imaginary toxic world with lakes of glowing green acid. Stay on the rocks!' } },
    { kind: 'desert', col: '#e8a860', s: { g: 0.7, sky: ['#3a1a0a', '#ffb060'], ground: ['#6a4220', '#c89a62'], hill: 150, craters: 8, fog: ['#a06a3a', 500, 2800], skyBody: 'bigsun', feature: 'none', crystal: '#ffd166', fact: 'An imaginary desert world with huge dunes. Great for big jumps!' } },
    { kind: 'dark', col: '#5a4a8a', s: { g: 0.2, sky: ['#000000', '#100820'], ground: ['#14141e', '#4a4a6a'], hill: 120, craters: 40, fog: ['#05030a', 900, 3200], stars: true, skyBody: 'none', feature: 'crystals', crystalCols: [0xff3a5a, 0xff8a3a, 0xff5ad8], crystal: '#ff5a7a', fact: 'An imaginary dark world lit only by glowing red crystals. Super low gravity!' } },
    { kind: 'lava', col: '#c84a1a', s: { g: 0.6, sky: ['#200806', '#a8381a'], ground: ['#241614', '#5a3a30'], hill: 80, craters: 18, fog: ['#5a1a10', 400, 2200], skyBody: 'redsun', feature: 'lavaSea', lava: -14, crystal: '#ffd166', fact: 'An imaginary lava world. Stay on the dark rock!' } },
  ];
  const galInteriors = {};
  function buildGalaxyInterior(name){
    if (galInteriors[name]) return galInteriors[name];
    const D = GAL_INTERIOR[name], G = GALAXIES.find(g => g.name === name), sc = new THREE.Scene(), bodies = [], bhs = [], spinners = [];
    sc.background = new THREE.Color(D.bg); sc.add(new THREE.AmbientLight(0x8080a0, 0.6));
    let seed = name.length * 7919 + name.charCodeAt(0); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // the galaxy around you: a disc of stars you are inside, plus faint sky in every direction
    const N = 14000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), core = new THREE.Color(G.core), arm = new THREE.Color(G.arm), c = new THREE.Color();
    for (let i = 0; i < N; i++){
      let x, y, z, t;
      if (G.elliptical || name === 'SOMBRERO' && rnd() < 0.5){ const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(Math.pow(rnd(), 1.5) * 160000); x = v.x; y = v.y * 0.7; z = v.z; t = v.length() / 160000; }
      else { const a = rnd() * Math.PI * 2, rr = Math.pow(rnd(), 0.7) * 170000; t = rr / 170000; const arms = G.arms || 2, k = Math.floor(rnd() * arms), aa = k / arms * Math.PI * 2 + t * 5.5 + (rnd() - 0.5) * 0.7; x = Math.cos(rnd() < 0.7 ? aa : a) * rr; z = Math.sin(rnd() < 0.7 ? aa : a) * rr; y = (rnd() - 0.5) * 5000 * (1.2 - t); }
      pos.set([x, y, z], i * 3); c.copy(core).lerp(arm, Math.min(1, t * 1.6)).multiplyScalar(0.5 + rnd() * 0.6); col.set([c.r, c.g, c.b], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 260, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const fp = new Float32Array(2000 * 3); for (let i = 0; i < 2000; i++){ const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(1.4e6); fp.set([v.x, v.y, v.z], i * 3); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); sc.add(new THREE.Points(fg, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, color: 0x9a96b8 })));
    const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(G.core).multiplyScalar(D.cluster ? HDR * 0.7 : 0.22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); coreGlow.scale.setScalar(D.cluster ? 30000 : 90000); sc.add(coreGlow);
    // glowing gas clouds scattered through the disc
    for (let k = 0; k < 7; k++){ const a = rnd() * Math.PI * 2, rr = 30000 + rnd() * 110000, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, cc = ['#ff6fa8', '#7ad8ff', '#b89aff', '#ffb070', '#7dffb0'][k % 5];
      for (let n = 0; n < 18; n++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexEarly(), color: new THREE.Color(cc), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(cx + (rnd() - 0.5) * 9000, (rnd() - 0.5) * 3000, cz + (rnd() - 0.5) * 9000); sp.scale.setScalar(4000 + rnd() * 6000); sc.add(sp); } }
    // the central black hole (or, for Triangulum, a bright star cluster)
    if (D.bh){ const bh = makeBlackHole(D.bh.r, D.bh); sc.add(bh.group); bhs.push(bh); const lab = spaceLabel(D.bh.name, '#ff9a5a'); lab.position.set(0, D.bh.r * 4.6, 0); sc.add(lab);
      bodies.push({ name: D.bh.name, r: D.bh.r, pos: new THREE.Vector3(), blackHole: true, bh, grp: bh.group, label: lab, fact: D.bh.fact, galKey: name }); }
    if (D.cluster){ for (let k = 0; k < 60; k++){ const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color().setHSL(0.55 + rnd() * 0.15, 0.5, 0.8).multiplyScalar(HDR * 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); st.position.set((rnd() - 0.5) * 6000, (rnd() - 0.5) * 6000, (rnd() - 0.5) * 6000); st.scale.setScalar(400 + rnd() * 900); sc.add(st); }
      const lab = spaceLabel('STAR CLUSTER', '#a8d8ff'); lab.position.set(0, 5000, 0); sc.add(lab); bodies.push({ name: 'STAR CLUSTER', r: 3000, pos: new THREE.Vector3(), fact: 'No giant black hole here, just thousands of young stars packed together!', bounceMsg: 'Too many stars packed together to fly through! Bounce!', galKey: name }); }
    // extra black holes
    for (const X of D.extra || []){
      const a = rnd() * Math.PI * 2, rr = 50000 + rnd() * 40000, p = new THREE.Vector3(Math.cos(a) * rr, (rnd() - 0.5) * 6000, Math.sin(a) * rr);
      const bh = makeBlackHole(X.kind === 'cygnus' ? 700 : 900, { warm: X.kind === 'cygnus' ? 0x5ab0ff : 0xff8c26, cool: X.kind === 'cygnus' ? 0x2a3aa8 : 0x991f0d, tilt: 0.5 }); bh.group.position.copy(p); sc.add(bh.group); bhs.push(bh);
      if (X.kind === 'cygnus'){
        // a blue supergiant losing a stream of gas into the black hole
        const sp = p.clone().add(new THREE.Vector3(4200, 600, 0)), star = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8ab8ff).multiplyScalar(HDR * 0.8) })); star.position.copy(sp); sc.add(star);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6aa8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(6000); glow.position.copy(sp); sc.add(glow);
        const M = 300, sp2 = new Float32Array(M * 3), sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp2, 3));
        const stream = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 140, map: glowTex, color: 0x8ac8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(stream);
        spinners.push(() => { for (let i = 0; i < M; i++){ const u = ((i / M) + game.time * 0.08) % 1, ang = u * Math.PI * 1.5; const q = sp.clone().lerp(p, u); q.x += Math.sin(ang) * 1500 * (1 - u); q.z += Math.cos(ang) * 1500 * (1 - u) - 1500 * (1 - u); sp2.set([q.x, q.y + (Math.random() - 0.5) * 150, q.z], i * 3); } sgeo.attributes.position.needsUpdate = true; });
      }
      const lab = spaceLabel(X.name, '#ff9a5a'); lab.position.copy(p).add(new THREE.Vector3(0, 3500, 0)); sc.add(lab);
      bodies.push({ name: X.name, r: bh.r, pos: p, blackHole: true, bh, grp: bh.group, label: lab, fact: X.fact, galKey: name });
    }
    // a link back to our own Solar System, inside the Milky Way
    if (D.solarLink){ const p = new THREE.Vector3(80000, 1500, 35000), sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xffe08a).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sun.position.copy(p); sun.scale.setScalar(2600); sc.add(sun);
      const lab = spaceLabel('SOLAR SYSTEM (HOME)', '#ffd166'); lab.position.copy(p).add(new THREE.Vector3(0, 2500, 0)); sc.add(lab); bodies.push({ name: 'SOLAR SYSTEM', r: 500, pos: p, solarLink: true, fact: 'Our home! Fly into this little yellow star to go back to Earth.', galKey: name }); }
    // star systems with planets; some planets can be landed on
    let landables = 0, nameI = 0; const pool = PLANET_NAMES.slice(); for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const nextName = () => pool[nameI % pool.length] + (nameI++ >= pool.length ? ' II' : '');
    for (let k = 0; k < D.systems; k++){
      const a = (k / D.systems) * Math.PI * 2 + rnd() * 0.8, rr = 22000 + rnd() * 70000, sp = new THREE.Vector3(Math.cos(a) * rr, (rnd() - 0.5) * 5000, Math.sin(a) * rr), ST = STAR_TYPES[Math.floor(rnd() * STAR_TYPES.length)];
      const star = new THREE.Mesh(new THREE.SphereGeometry(ST.r, 48, 32), GFX_HIGH ? sunMaterial(new THREE.Color(ST.col).getHex()) : new THREE.MeshBasicMaterial({ color: new THREE.Color(ST.col).multiplyScalar(HDR * 0.85) })); star.position.copy(sp); sc.add(star);
      if (GFX_HIGH){ const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTex, color: new THREE.Color(ST.col).multiplyScalar(HDR * 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); cor.scale.setScalar(ST.r * 4.2); star.add(cor); spinners.push(() => { if (star.material.uniforms) star.material.uniforms.uTime.value = game.time; }); }
      const sglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(ST.col), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); sglow.scale.setScalar(ST.r * 6); sglow.position.copy(sp); sc.add(sglow);
      const light = new THREE.PointLight(ST.col, 1.4, 30000, 1); light.position.copy(sp); sc.add(light);
      const sname = nextName().split(' ')[0] + ' STAR';
      const sl = spaceLabel(sname, '#ffe8c0'); sl.position.copy(sp).add(new THREE.Vector3(0, ST.r * 2.2, 0)); sc.add(sl);
      bodies.push({ name: sname, r: ST.r, pos: sp, sun: true, mesh: star, light, glow: sglow, label: sl, fact: `A ${ST.t.toLowerCase()} with its own planets. Too hot to touch!`, galKey: name });
      const np = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < np; j++){
        const W = WORLD_KINDS[Math.floor(rnd() * WORLD_KINDS.length)], pr = 160 + rnd() * 320, pa = rnd() * Math.PI * 2, pd = ST.r * 2.5 + 1800 + j * 2400;
        const pp = sp.clone().add(new THREE.Vector3(Math.cos(pa) * pd, (rnd() - 0.5) * 600, Math.sin(pa) * pd));
        const pname = nextName();
        const PM = planetMaterial({ col: W.col, name: pname, kind: W.kind }), m = new THREE.Mesh(new THREE.SphereGeometry(pr, 56, 36), PM.mat); m.position.copy(pp); sc.add(m); alienExtras(m, pr, PM.M, W.col); spinners.push(() => { m.rotation.y += 0.0008; });
        const canLand = landables < 3 && (j === 0 || rnd() < 0.5);
        let land = null;
        if (canLand){ land = 'gal_' + name.replace(/\W/g, '') + '_' + k + '_' + j; SURFACES[land] = Object.assign({ name: pname.charAt(0) + pname.slice(1).toLowerCase() }, W.s); landables++; }
        const pl = spaceLabel(pname, land ? '#7dffb0' : '#ffffff'); pl.position.copy(pp).add(new THREE.Vector3(0, pr * 1.5, 0)); sc.add(pl);
        bodies.push({ name: pname, r: pr, pos: pp, mesh: m, label: pl, land, galKey: name, fact: land ? `${W.s.fact} Fly into it to land and drive the rover.` : 'An imaginary planet. Its surface is too stormy to land on.', bounceMsg: 'Too stormy to land on this one. Try a planet with a green name!' });
      }
    }
    const GI = { name, scene: sc, bodies, bhs, spinners, entry: new THREE.Vector3(0, 14000, 120000) };
    galInteriors[name] = GI; return GI;
  }
  function enterGalaxy(name){
    const GI = buildGalaxyInterior(name); game.spaceRegion = 'gal:' + name; GI.scene.add(game.ship);
    game.ship.position.copy(GI.entry); game.ship.lookAt(0, 0, 0); game.ship.rotateY(Math.PI); shipVel.set(0, 0, 0); game.lastFact = '';
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55);
    banner('ENTERING ' + name, GAL_INTERIOR[name].enter, '#d8c8ff'); game.bannerT = 7;
  }
  function exitGalaxyToDeep(){
    const GI = curGal(); if (!game.deepScene) buildDeep(); game.spaceRegion = 'deep'; game.deepScene.add(game.ship);
    const B = deepBodies.find(b => b.name === GI.name); arriveAt(B); game.lastFact = B.name;
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55);
    banner('LEAVING ' + GI.name, 'You are back in deep space. G to lock another galaxy, H to hyperjump', '#d8c8ff');
  }
  function goHomeSolar(){ game.spaceRegion = 'solar'; game.spaceScene.add(game.ship); placeShipByEarth(); banner('HOME SWEET HOME', 'Back in the Solar System, next to Earth', 'var(--cyan)'); }
  function respawnInRegion(msg, sub){
    if (game.spaceRegion === 'solar') return respawnNearEarth(msg, sub);
    if (game.spaceRegion === 'deep'){ game.ship.position.set(30000, 70000, 190000); game.ship.lookAt(0, 0, 0); game.ship.rotateY(Math.PI); }
    else { game.ship.position.copy(curGal().entry); game.ship.lookAt(0, 0, 0); game.ship.rotateY(Math.PI); }
    shipVel.set(0, 0, 0); _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55);
    game.shake = 1; banner(msg, sub, 'var(--pink)'); blip(90, .5, 'sawtooth');
  }

  // ---- target lock + hyperjump: G locks anything (planets, galaxies, nebulas, alien worlds, even ones in another part of space),
  // H fires the hyperdrive straight to the locked target; with nothing locked, H leaves where you are ----
  const HOME_TARGET = { name: 'SOLAR SYSTEM', home2: true, r: 0, pos: new THREE.Vector3() };
  let jumpTo = null;
  function hyperdrive(){
    if (game.hyperT > 0 || game.inSurface) return;
    game.hyperT = 2.2; blip(220, 1.4, 'sawtooth'); jumpTo = game.spaceTarget;
    if (jumpTo) banner('HYPERJUMP', `Jumping to ${jumpTo.name}…`, 'var(--cyan)');
    else banner('HYPERDRIVE', game.spaceRegion === 'solar' ? 'Leaving the Milky Way…' : game.spaceRegion === 'deep' ? 'Heading home to the Solar System…' : 'Leaving this galaxy…', 'var(--cyan)');
  }
  function arriveAt(B){
    const dist = B.galaxy ? B.r * 1.3 : B.nebula ? B.r * 1.9 : B.blackHole ? B.r * 7 : B.sun ? B.r * 3.2 : B.r * 3 + 300;
    const dir = new THREE.Vector3(0.35, 0.42, 1).normalize();
    game.ship.position.copy(B.pos).addScaledVector(dir, dist); game.ship.lookAt(B.pos); game.ship.rotateY(Math.PI); shipVel.set(0, 0, 0);
  }
  function finishHyperdrive(){
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 160); game.lastFact = '';
    const T = jumpTo; jumpTo = null;
    if (T){
      game.spaceTarget = null;
      if (T.home2) return goHomeSolar();
      if (T.galaxy && GAL_INTERIOR[T.name]) return enterGalaxy(T.name);     // jumping to a galaxy takes you inside it
      const reg = regionOf(T);
      if (reg.startsWith('gal:')){ const GI = buildGalaxyInterior(T.galKey); GI.scene.add(game.ship); }
      else if (reg === 'deep'){ if (!game.deepScene) buildDeep(); game.deepScene.add(game.ship); } else game.spaceScene.add(game.ship);
      game.spaceRegion = reg; arriveAt(T); game.lastFact = T.name;
      banner('ARRIVED: ' + T.name, T.fact || '', T.blackHole ? 'var(--pink)' : T.galaxy || T.nebula ? '#d8c8ff' : 'var(--gold)'); game.bannerT = 7;
    } else if (game.spaceRegion === 'solar'){
      if (!game.deepScene) buildDeep();
      game.spaceRegion = 'deep'; game.deepScene.add(game.ship);
      game.ship.position.set(30000, 70000, 190000); game.ship.lookAt(0, 0, 0); game.ship.rotateY(Math.PI); shipVel.set(0, 0, 0);
      banner('YOU LEFT THE MILKY WAY!', 'That spiral is our home galaxy. Press G to lock a galaxy, then H to jump inside it', 'var(--gold)'); game.bannerT = 7;
    } else if (game.spaceRegion === 'deep') goHomeSolar();
    else exitGalaxyToDeep();
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55);
  }
  function cycleTarget(back){
    if (!game.deepScene) buildDeep();
    // places in the part of space you are in come first, then the far-away ones you can only hyperjump to
    const here = regionBodies(), there = game.spaceRegion === 'solar' ? deepBodies : game.spaceRegion === 'deep' ? [HOME_TARGET] : deepBodies.concat([HOME_TARGET]);
    const list = here.concat(there.filter(b => !here.includes(b)));
    // the Orbit Hub is the first pick (missions, ships and shops are there), unless you are already next to it
    const hub = list.findIndex(b => b.name === 'ORBIT HUB'); if (hub > 0) list.unshift(list.splice(hub, 1)[0]);
    const atHub = hub >= 0 && list[0].pos.distanceTo(game.ship.position) < 520;   // 520 = where the dock prompt shows
    const i = game.spaceTarget ? list.indexOf(game.spaceTarget) : atHub ? 0 : back ? 0 : -1; game.spaceTarget = list[(i + (back ? -1 : 1) + list.length) % list.length];
    const far = regionOf(game.spaceTarget) !== game.spaceRegion;
    banner('TARGET LOCKED: ' + game.spaceTarget.name, far ? (game.spaceTarget.galaxy ? 'Press H to hyperjump INSIDE this galaxy · G next · Shift+G back' : 'Too far to fly · press H to hyperjump there · G next · Shift+G back') : 'Press H to hyperjump, or hold W to fly there (autopilot aims) · G next', 'var(--cyan)'); game.bannerT = 4;
    blip(990, .08, 'triangle'); setTimeout(() => blip(1480, .1, 'triangle'), 80);
  }
  // lock-on brackets drawn over the target on screen (pink and pinned to the edge when it is behind you)
  const _lp = new THREE.Vector3();
  function updateLockReticle(){
    const el = $('lock');
    if (!game.spaceTarget || game.hyperT > 0 || game.inSurface || game.state !== 'play' || regionOf(game.spaceTarget) !== game.spaceRegion){ el.hidden = true; return; }
    _lp.copy(game.spaceTarget.pos).project(spaceCam);
    let x = _lp.x, y = _lp.y; const behind = _lp.z > 1;
    if (behind){ x = -x; y = -y; }
    const edge = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.88;
    if (edge){ const k = 0.9 / Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.88, 1e-3); x *= k; y *= k; }
    el.hidden = false; el.classList.toggle('edge', edge);
    el.style.left = ((x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - y) / 2 * innerHeight) + 'px';
    const d = Math.max(0, game.ship.position.distanceTo(game.spaceTarget.pos) - game.spaceTarget.r);
    el.querySelector('b').textContent = `${game.spaceTarget.name} · ${Math.round(d).toLocaleString('en-IN')} km`;
  }
  // hyperspace tunnel: a streaking tube of light wrapped around the camera during a jump
  let tunnel = null;
  function updateTunnel(dt){
    if (!tunnel){
      const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 512);
      for (let k = 0; k < 140; k++){ const x = Math.random() * 64, y = Math.random() * 512, l = 20 + Math.random() * 120, gr = g.createLinearGradient(0, y, 0, y + l); const col = ['#5ef2ff', '#b89aff', '#ffffff', '#ff7ad8'][k % 4]; gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + Math.random() * 2, l); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 3);
      tunnel = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 2400, 32, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false }));
      tunnel.frustumCulled = false; tunnel.userData.tex = tex;
    }
    const sc = currentSpaceScene();
    if (game.hyperT > 0){
      if (tunnel.parent !== sc) sc.add(tunnel);
      const k = Math.min(1, (2.2 - game.hyperT) / 0.5, game.hyperT / 0.35);
      tunnel.visible = true; tunnel.material.opacity = Math.max(0, k) * 0.9;
      tunnel.position.copy(spaceCam.position); tunnel.quaternion.copy(spaceCam.quaternion); tunnel.rotateX(Math.PI / 2);
      tunnel.userData.tex.offset.y -= dt * 3.5; tunnel.rotation.y += dt * 0.6;
    } else if (tunnel.visible){ tunnel.visible = false; }
  }
  const _aim = new THREE.Object3D();
  function updateSpace(dt){
    updateEater(dt);
    const yaw = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), pitch = (raw.ArrowUp ? 1 : 0) - (raw.ArrowDown ? 1 : 0) + (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    const SK = game.shipK; game.ship.rotateY(yaw * 1.1 * SK.turn * dt); game.ship.rotateX(pitch * 0.9 * SK.turn * dt);
    // autopilot: turn smoothly toward the chosen target unless you are steering yourself
    if (game.spaceTarget && !yaw && !pitch && game.hyperT <= 0 && regionOf(game.spaceTarget) === game.spaceRegion){ _aim.position.copy(game.ship.position); _aim.lookAt(game.spaceTarget.pos); _aim.rotateY(Math.PI); game.ship.quaternion.slerp(_aim.quaternion, Math.min(1, dt * 2)); }
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion);
    const deep = game.spaceRegion !== 'solar';
    game.warpOn = !!keys.nos || game.hyperT > 0; const thrust = raw.KeyW || (keys.gas && !raw.ArrowUp) || game.hyperT > 0, brake = raw.KeyS || (keys.brake && !raw.ArrowDown);
    let maxV = game.hyperT > 0 ? 90000 : deep ? (game.warpOn ? 70000 : 4000) : (game.warpOn ? 6000 : 700), acc = game.hyperT > 0 ? 80000 : deep ? (game.warpOn ? 45000 : 1500) : (game.warpOn ? 4000 : 260);
    if (game.hyperT <= 0){ const race = SK.race && !deep; maxV = race ? (game.warpOn ? 1000 : 700) * SK.v : maxV * (game.warpOn ? SK.warp : SK.v); acc = race ? 700 * SK.acc : acc * SK.acc; }
    if (thrust) shipVel.addScaledVector(_f, acc * dt);
    // your own ships have flight assist: the computer uses little side jets so the ship goes where its nose points
    if (SK.assist && thrust && game.hyperT <= 0){ const v = shipVel.length(); _t.copy(_f).multiplyScalar(v); shipVel.lerp(_t, Math.min(1, SK.assist * dt)); }
    if (brake) shipVel.multiplyScalar(Math.exp(-2.5 * dt));
    if (shipVel.length() > maxV) shipVel.multiplyScalar(Math.exp(-(game.warpOn ? 1 : 3) * dt) * (maxV / shipVel.length()) + (1 - Math.exp(-(game.warpOn ? 1 : 3) * dt)));
    // space has no air, so nothing slows you down unless you brake (S). The planet or moon you're closest to pulls on you
    // (gravity gets weaker with distance squared), so you can coast round it in an orbit
    if (game.spaceRegion === 'solar' && game.hyperT <= 0){ const G = gravityBody(); spaceGrav = G;
      if (G){ _t.subVectors(G.B.pos, game.ship.position); const d = _t.length(); shipVel.addScaledVector(_t.normalize(), G.GM / (d * d) * dt); } }
    else spaceGrav = null;
    if (game.hyperT > 0){ game.hyperT -= dt; game.shake = Math.max(game.shake, 0.3); if (game.hyperT <= 0){ game.hyperT = 0; finishHyperdrive(); return 0; } }
    // gravity of TON 618 pulls you in from far away
    if (!deep){ _t.subVectors(game.ton.pos, game.ship.position); const dTon = _t.length(); if (dTon < 40000) shipVel.addScaledVector(_t.normalize(), 9e9 / (dTon * dTon) * dt);
      for (const B of spaceBodies) if (B.made){ _t.subVectors(B.pos, game.ship.position); const d = _t.length(); if (d < B.r * 14) shipVel.addScaledVector(_t.normalize(), 1300 * B.r * B.r / Math.max(d * d, B.r * B.r) * dt); } }
    // every other black hole pulls too, harder the closer you get
    else if (game.hyperT <= 0) for (const B of regionBodies()) if (B.blackHole){ _t.subVectors(B.pos, game.ship.position); const d = _t.length(); if (d < B.r * 14) shipVel.addScaledVector(_t.normalize(), 1300 * B.r * B.r / Math.max(d * d, B.r * B.r) * dt); }
    // fly far enough out of a galaxy and you leave it
    if (curGal() && game.ship.position.length() > 230000 && game.hyperT <= 0){ exitGalaxyToDeep(); return 0; }
    game.ship.position.addScaledVector(shipVel, dt);
    game.ship.userData.flame.visible = !!thrust; game.ship.userData.flame.scale.set(1, (game.warpOn ? 2.2 : 1) * (0.8 + Math.random() * 0.4), 1);
    // closest body: facts, landing, collisions
    let near = null, nd = 1e12;
    for (const B of regionBodies()){ if (B.eaten) continue; const d = game.ship.position.distanceTo(B.pos) - B.r; if (d < nd){ nd = d; near = B; } }
    if (near){
      const factR = near.galaxy || near.nebula ? near.r * 0.6 : near.r * 2.5 + 800;
      if (nd < factR && game.lastFact !== near.name){ game.lastFact = near.name; banner(near.name, near.fact, near.blackHole ? 'var(--pink)' : near.galaxy || near.nebula ? '#d8c8ff' : 'var(--gold)'); game.bannerT = 6; }
      if (game.spaceTarget === near && game.hyperT <= 0 && nd < (near.galaxy || near.nebula ? 0 : near.r * 2)){ banner('ARRIVED', near.name, 'var(--cyan)'); game.spaceTarget = null; }
      // fly into a galaxy's middle to go inside it
      if (near.galaxy && GAL_INTERIOR[near.name] && game.ship.position.distanceTo(near.pos) < near.r * 0.35 && game.hyperT <= 0){ enterGalaxy(near.name); return 0; }
      if (near.solarLink && nd < 200){ goHomeSolar(); return 0; }
      if (nd < 30 && !near.galaxy && !near.nebula && !near.noCrash && game.hyperT <= 0){   // no crashing while in the hyperspace tunnel
        if (near.earth){ leaveSpace(); return 0; }
        if (near.land){ landOn(near); return 0; }
        if (near.blackHole) respawnInRegion('SPAGHETTIFIED!', `${near.name} stretched your rocket like a noodle!`);
        else if (near.sun) respawnInRegion('TOO HOT!', near.galKey ? 'Stars are thousands of degrees hot. Respawned at the galaxy edge.' : 'The Sun is 5,500 °C on the surface. Back to Earth orbit.');
        else if (near.bounceMsg){ _t.subVectors(game.ship.position, near.pos).normalize(); game.ship.position.copy(near.pos).addScaledVector(_t, near.r + 40); shipVel.copy(_t).multiplyScalar(120); game.shake = 0.6; banner('NO LANDING!', near.bounceMsg, 'var(--peach)'); }
        else { _t.subVectors(game.ship.position, near.pos).normalize(); game.ship.position.copy(near.pos).addScaledVector(_t, near.r + 40); shipVel.copy(_t).multiplyScalar(120); game.shake = 0.6; banner('NO GROUND!', `${near.name.charAt(0) + near.name.slice(1).toLowerCase()} is a giant ball of gas. There's nowhere to land!`, 'var(--peach)'); }
      }
    }
    const v = shipVel.length(), show = game.spaceTarget || near, farT = game.spaceTarget && regionOf(game.spaceTarget) !== game.spaceRegion, dist = game.spaceTarget && !farT ? game.ship.position.distanceTo(game.spaceTarget.pos) - game.spaceTarget.r : nd;
    const nice = n => n.blackHole || n.name.includes(' ') ? n.name : n.name.charAt(0) + n.name.slice(1).toLowerCase();
    $('modeLabel').textContent = (curGal() ? nice({ name: curGal().name }) + ' · ' : deep ? 'Deep Space · ' : 'Space · near ') + (near ? nice(near) : '');
    setPrompt(game.hyperT > 0 ? 'HYPERJUMP…' : farT ? `🎯 ${game.spaceTarget.name} · far away · H to hyperjump` : show ? `${game.spaceTarget ? '🎯 ' : ''}${show.name} · ${Math.max(0, Math.round(dist)).toLocaleString('en-IN')} km · ${game.spaceTarget ? 'H hyperjump' : 'G lock target · H hyperdrive'}` : 'G lock target · H hyperdrive');
    return v;
  }
  const shipCamPos = new THREE.Vector3(), lastCamPos = new THREE.Vector3();
  function capsuleScreens(rig, dt, speed, alt, fuel, g, status){
    const R = rig.userData; R.scr[0].t -= dt; if (R.scr[0].t > 0) return; R.scr[0].t = 0.1;
    drawGauge(R.scr[0], 'FLIGHT', [['SPEED', Math.round(speed) + ' m/s', speed / 900], ['HEIGHT', Math.round(alt) + ' m', alt / 900], ['G FORCE', g.toFixed(1) + ' g', g / 5]], HUDG);
    drawGauge(R.scr[1], status, [['FUEL', Math.round(fuel * 100) + '%', fuel], ['ENGINE', fuel > 0 ? 'OK' : 'EMPTY', fuel > 0 ? 1 : 0], ['O2', '98%', 0.98]], '#5ef2ff');
  }
  function spaceCamUpdate(dt){
    if (shipCamPos.lengthSq() === 0 || spaceCam.position.distanceToSquared(lastCamPos) > 1) shipCamPos.copy(spaceCam.position);   // the game moved the camera itself (respawn, hyperdrive)
    _u.set(0, 1, 0).applyQuaternion(game.ship.quaternion); _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion);
    const back = (game.warpOn ? 75 : 55) * game.shipK.cam;
    _t.copy(game.ship.position).addScaledVector(_f, -back).addScaledVector(_u, 16 * game.shipK.cam);
    shipCamPos.lerp(_t, 1 - Math.exp(-5 * dt)); spaceCam.position.copy(shipCamPos);
    if (game.shake > 0){ spaceCam.position.x += wobble(game.time * 23) * game.shake * 3; spaceCam.position.y += wobble(game.time * 19 + 7) * game.shake * 3; game.shake = Math.max(0, game.shake - dt * 1.5); }
    spaceCam.up.copy(_u); spaceCam.lookAt(_t.copy(game.ship.position).addScaledVector(_f, 60));
    // cockpit view in space: sit in the capsule at the nose and look out of the window
    if (game.camMode === 3 && !spaceCine.on && spaceCine.k < 0.05){
      game.ship.visible = false; game.ship.updateMatrixWorld(); spaceCam.position.set(0, 0, -12).applyMatrix4(game.ship.matrixWorld); game.ship.getWorldQuaternion(spaceCam.quaternion);
      if (game.shake > 0){ spaceCam.rotateX(wobble(game.time * 31) * game.shake * 0.015); spaceCam.rotateY(wobble(game.time * 27 + 3) * game.shake * 0.015); }
      const rig = game.sx && game.sx.cockpit() || cockpitFor('capsule', currentSpaceScene()); for (const k in cockpits) if (cockpits[k] !== rig) cockpits[k].visible = false; placeCockpit(rig, spaceCam);
      const G = spaceGrav, d = G ? G.d - G.B.r : 0, bound = G && shipVel.lengthSq() < 2 * G.GM / G.d;
      if (game.sx && game.sx.cockpit()) game.sx.cockpitTick(dt, G, d); else capsuleScreens(rig, dt, shipVel.length(), d, 1, game.warpOn ? 3 : 1, G ? (bound ? 'ORBIT: ' + G.B.name : 'NEAR ' + G.B.name) : 'DEEP SPACE');
      lastCamPos.copy(spaceCam.position); spaceCam.near = 0.05; spaceCam.far = game.spaceRegion !== 'solar' ? 5e6 : 4e5; spaceCam.fov = 72; spaceCam.aspect = camera.aspect; spaceCam.updateProjectionMatrix(); updateLockReticle(); updateTunnel(dt); return;
    }
    game.ship.visible = true; if (game.sx) game.sx.cockpit(true); for (const k in cockpits) if (k.endsWith('s')) cockpits[k].visible = false;
    // watching a black hole eat or fight: swing the camera round the action, then back to the rocket
    const SC = spaceCine; SC.k += ((SC.on ? 1 : 0) - SC.k) * Math.min(1, dt * 1.2);
    if (SC.k > 0.002){ SC.ang += dt * 0.1; const look = _t.clone(); _t.set(Math.cos(SC.ang) * SC.dist, SC.dist * SC.up, Math.sin(SC.ang) * SC.dist).add(SC.center); spaceCam.position.lerp(_t, SC.k * SC.k * (3 - 2 * SC.k));
      look.lerp(SC.center, SC.k); spaceCam.up.lerp(new THREE.Vector3(0, 1, 0), SC.k).normalize(); spaceCam.lookAt(look); }
    lastCamPos.copy(spaceCam.position);
    spaceCam.near = 1; spaceCam.far = game.spaceRegion !== 'solar' ? 5e6 : 4e5;
    spaceCam.fov += ((game.hyperT > 0 ? 110 : game.warpOn ? 82 : 62) - spaceCam.fov) * Math.min(1, dt * 3); spaceCam.aspect = camera.aspect; spaceCam.updateProjectionMatrix();
    updateLockReticle(); updateTunnel(dt);
    if (game.spaceRegion === 'deep'){ for (const G of GALAXIES) if (G.group) G.group.rotateY(dt * 0.01); for (const o of game.deepScene.children) if (o.userData.face) o.lookAt(spaceCam.position); for (const B of deepBodies) if (B.mesh) B.mesh.rotation.y += dt * 0.05; deepBHs.forEach(animBH); return; }
    if (curGal()){ const GI = curGal(); GI.bhs.forEach(animBH); for (const f of GI.spinners) f(); return; }
    // spin planets, swirl the black hole disk, keep the lensed halo facing you
    for (const B of SPACE_BODIES) if (B.mesh) B.mesh.rotation.y += dt * (B.sun ? 0.02 : 0.05);
    { const S = SPACE_BODIES[0]; if (S.mesh && S.mesh.material.uniforms) S.mesh.material.uniforms.uTime.value = game.time; if (S.proms) S.proms.forEach((p, i) => p.scale.setScalar(0.85 + 0.25 * Math.sin(game.time * 0.7 + i * 1.7))); }
    if (earthBody().clouds) earthBody().clouds.rotation.y += dt * 0.02;
    if (game.asteroidBelt) game.asteroidBelt.rotation.y += dt * 0.004;
    game.ton.diskMat.uniforms.uTime.value = game.time; game.ton.haloMat.uniforms.uTime.value = game.time; game.ton.halo.lookAt(spaceCam.position); game.ton.photon.lookAt(spaceCam.position); if (game.ton.group.visible) game.ton.vis.update(spaceCam, game.time, dt);
  }

  // ---- press P in space: one hungry black hole eats whatever is nearest to your rocket (a planet, the Moon, Earth,
  // the Sun, a star, or from deep space a whole galaxy). It flies to its next meal, stretches it into a glowing stream
  // (spaghettification), swallows it and grows bigger, pulling harder on your rocket. Everything comes back when you leave space ----
  game.eater = null; let myMass = 10; const eatenList = [], holes = {};   // your black hole's mass follows you from place to place
  // real masses, in Suns
  const MASS = { SUN: 1, MERCURY: 1.7e-7, VENUS: 2.4e-6, EARTH: 3e-6, MOON: 3.7e-8, MARS: 3.2e-7, JUPITER: 9.5e-4, SATURN: 2.9e-4, URANUS: 4.4e-5, NEPTUNE: 5.1e-5,
    'MILKY WAY': 1.5e12, ANDROMEDA: 1.5e12, TRIANGULUM: 5e10, WHIRLPOOL: 1.6e11, M87: 2.4e12, SOMBRERO: 8e11,
    'TON 618': 4.07e10, 'PHOENIX A*': 1e11, 'SAGITTARIUS A*': 4.3e6, 'M31*': 1.4e8, 'WHIRLPOOL CORE': 1.6e6, 'SOMBRERO CORE': 1e9, 'M87*': 6.5e9, 'CYGNUS X-1': 21, 'ROGUE BLACK HOLE': 7 };
  function massOf(B){ if (B.mass) return B.mass; if (MASS[B.name] !== undefined) return MASS[B.name]; if (B.sun) return Math.max(0.1, Math.pow(B.r / 700, 2)); if (B.galaxy) return 1e11; if (B.blackHole) return Math.pow(B.r / 1000, 3) * 1e6; return 3e-6 * Math.pow(B.r / 160, 3); }
  function fmtMass(m){ if (m >= 1e12) return (m / 1e12).toFixed(1) + ' trillion Suns'; if (m >= 1e9) return (m / 1e9).toFixed(1) + ' billion Suns'; if (m >= 1e6) return (m / 1e6).toFixed(1) + ' million Suns'; if (m >= 1e3) return Math.round(m / 1e3) + ' thousand Suns'; if (m >= 1) return Math.round(m) + ' Suns'; return Math.max(1, Math.round(m / 3e-6)).toLocaleString() + ' Earths'; }
  const smoothK = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  function makeHole(sc, pos){
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(0.001); sc.add(g);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const mk = (rIn, rOut, alpha) => { const u = THREE.UniformsUtils.clone(game.ton.diskMat.uniforms); u.uIn.value = rIn; u.uOut.value = rOut; u.uAlpha.value = alpha;
      return { u, mat: new THREE.ShaderMaterial({ uniforms: u, vertexShader: game.ton.diskMat.vertexShader, fragmentShader: game.ton.diskMat.fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }) }; };
    const D = mk(1.3, 4.8, 0.9), Hl = mk(1.05, 2.1, 0.5);
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.3, 4.8, 128, 6), D.mat); disk.rotation.x = -Math.PI / 2 + 0.35; g.add(disk);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.05, 2.1, 96, 4), Hl.mat); g.add(halo);
    const photon = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(HDR * 0.9) })); g.add(photon);
    const light = new THREE.PointLight(0xff9a50, 0, 0, 0);
    for (const c of g.children) c.visible = false;
    const vis = makeBHVisual(0.45, { tilt: 0.35, jetCol: 0xa070ff, disk: 0 }); g.add(vis.group, light);
    const H = { vis, g, sc, shown: 0, target: 0, meals: 0, mass: myMass, diskU: D.u, haloU: Hl.u, halo, photon, light, body: { name: 'HUNGRY BLACK HOLE', r: 1, pos: g.position, blackHole: true, made: true, fact: 'A black hole you made. It grows every time it eats. Don’t fly too close!' } };
    regionBodies().push(H.body); return H;
  }
  // there is only ever one black hole of yours: if it's waiting somewhere else, it follows you through hyperspace
  // (keeping all its mass), and shows up near you in a size that fits the new place
  function myHole(sc, at){
    let H = holes[game.spaceRegion]; if (H) return H;
    const k = Object.keys(holes)[0]; if (!k) return null;
    H = holes[k]; delete holes[k];
    if (H.g.parent) H.g.parent.remove(H.g);
    for (const L of [spaceBodies, deepBodies].concat(Object.values(galInteriors).map(G => G.bodies))){ const i = L.indexOf(H.body); if (i >= 0) L.splice(i, 1); }
    sc.add(H.g); H.sc = sc; H.g.position.copy(at); regionBodies().push(H.body); holes[game.spaceRegion] = H;
    H.target = Math.min(H.target, game.spaceRegion === 'solar' ? 3000 : game.spaceRegion === 'deep' ? 1e9 : 9000); H.shown = H.target * 0.05; H.followed = true;
    return H;
  }
  function summonBlackHole(){
    if (game.eater && game.eater.sc !== currentSpaceScene()) finishEater(game.eater);
    if (game.eater){ banner('', 'The black hole is still eating!', 'var(--pink)'); return; }
    let best = null, bd = Infinity;
    const own = holes[game.spaceRegion] && holes[game.spaceRegion].body;
    for (const B of regionBodies()){ if (B.eaten || B === own || B.nebula || B.solarLink || !(B.mesh || B.group || B.grp)) continue; const d = game.ship.position.distanceTo(B.pos) - B.r * (B.galaxy ? 0.3 : 1); if (d < bd){ bd = d; best = B; } }
    if (!best){ banner('NOTHING LEFT', 'The black hole has eaten everything here!', 'var(--pink)'); return; }
    if (best.blackHole) return startFight(best);
    const B = best, sc = currentSpaceScene(), P = B.pos.clone(), UPV = new THREE.Vector3(0, 1, 0);
    const toShip = new THREE.Vector3().subVectors(game.ship.position, P).normalize(), side = new THREE.Vector3().crossVectors(toShip, UPV); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
    const spot = B.galaxy ? P.clone() : P.clone().addScaledVector(side, B.r * 4.2).addScaledVector(toShip, B.r * 0.6);
    let H = myHole(sc, game.ship.position.clone().addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(game.ship.quaternion), B.r * 6 + 2000)), from, fromCore = false;
    const followed = H && H.followed; if (H) H.followed = false;
    if (!H){ const GI = curGal(), core = GI && GI.bhs.length ? GI.bhs[0].group.position : null; fromCore = !!core && !B.galaxy; from = (fromCore ? core : spot).clone(); H = holes[game.spaceRegion] = makeHole(sc, from); }
    else from = H.g.position.clone();
    const R1 = Math.max(H.target * 1.2, B.galaxy ? B.r * 0.08 : B.r * 0.42), glide = from.distanceTo(spot) > 1 ? 2.5 : 0;
    const dir = new THREE.Vector3().subVectors(spot, P), dist = dir.length(); if (dist > 1e-3) dir.normalize(); else dir.set(0, 1, 0);
    // the stream of torn-off planet (or stars) spiralling in
    const SN = B.galaxy ? 1600 : 900, sPos = new Float32Array(SN * 3), sS = new Float32Array(SN), sA = new Float32Array(SN);
    for (let i = 0; i < SN; i++){ sS[i] = Math.random(); sA[i] = Math.random() * Math.PI * 2; }
    const sg = new THREE.BufferGeometry(), sCols = new Float32Array(SN * 3); sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
    const sCol = B.galaxy ? new THREE.Color(0.75, 0.8, 1) : B.sun ? new THREE.Color(1, 0.8, 0.4) : new THREE.Color(1, 0.6, 0.3);
    const stream = new THREE.Points(sg, new THREE.PointsMaterial({ size: B.r * (B.galaxy ? 0.006 : 0.07), map: glowTex, vertexColors: true, color: new THREE.Color(1, 1, 1).multiplyScalar(HDR * 0.8), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    stream.frustumCulled = false; sc.add(stream);
    // rocky chunks that break off and tumble down the stream, glowing hot (not for suns or galaxies)
    let chunks = null; const CN = 240;
    if (!B.galaxy && !B.sun){ chunks = new THREE.InstancedMesh(rockChunkGeo, new THREE.MeshStandardMaterial({ color: 0x3a302a, roughness: 0.9, emissive: 0xff5a10, emissiveIntensity: HDR * 0.5 }), CN); chunks.frustumCulled = false; chunks.count = 0; sc.add(chunks); }
    const u = new THREE.Vector3().crossVectors(dir, side).normalize(), v = new THREE.Vector3().crossVectors(dir, u).normalize();
    const E = { B, H, sc, P, spot, from, glide, dir, dist, R1, t: 0, stream, sPos, sCols, sS, sA, u, v, galaxy: !!B.galaxy, sun: !!B.sun, sCol, chunks,
      cS: new Float32Array(CN).fill(-1), cA: Float32Array.from({ length: CN }, () => Math.random() * 6.28), cK: Float32Array.from({ length: CN }, () => 0.3 + Math.random()), head: new THREE.Vector3(), entry: new THREE.Vector3(), th0: 0 };
    // the planet heats up and cracks as it's torn apart
    if (B.mesh && !B.sun && !B.galaxy && B.mesh.material && B.mesh.material.isMeshStandardMaterial){ E.mat0 = B.mesh.material; B.mesh.material = crackMaterial(E.mat0); }
    if (!B.galaxy){ E.parent = B.mesh.parent; E.wrap = new THREE.Group(); E.wrap.position.copy(P); E.wrap.quaternion.setFromUnitVectors(UPV, dir); sc.add(E.wrap); E.wrap.updateMatrixWorld(); E.wrap.attach(B.mesh); }
    if (B.sun && game.spaceRegion === 'solar'){ E.sunL = game.spaceScene.userData.sunLight; E.amb = game.spaceScene.userData.amb; }
    if (B.light) E.light0 = B.light.intensity; if (B.glow) E.glow0 = B.glow.material.opacity;
    game.eater = E; B.eaten = true; if (B.label) B.label.visible = false;
    const what = B.name === 'EARTH' ? 'EARTH' : B.galaxy ? `the whole ${B.name} galaxy` : B.sun ? (game.spaceRegion === 'solar' ? 'THE SUN' : B.name) : B.name;
    banner('BLACK HOLE!', followed ? `Your black hole (${fmtMass(H.mass)}) followed you here, and it's coming for ${what}!` : H.meals ? `It's hungry again and it's coming for ${what}!` : fromCore ? `The galaxy's middle black hole is coming for ${what}!` : `A black hole is eating ${what}!`, 'var(--pink)'); game.bannerT = 5;
    thunder(400); game.shake = Math.max(game.shake, 0.4);
  }
  function updateEater(dt){
    for (const k in holes){ const H = holes[k]; if (H.sc !== currentSpaceScene()) continue; H.shown += (H.target - H.shown) * Math.min(1, dt * 1.8); H.g.scale.setScalar(Math.max(0.001, H.shown)); H.body.r = Math.max(1, H.shown);
      H.diskU.uTime.value = game.time; H.haloU.uTime.value = game.time; H.halo.lookAt(spaceCam.position); H.photon.lookAt(spaceCam.position); H.vis.update(spaceCam, game.time, dt); }
    const E = game.eater; if (!E) return;
    if (E.sc !== currentSpaceScene()){ finishEater(E); return; }
    if (E.fight) return updateFight(E, dt);
    E.t += dt; const H = E.H, B = E.B;
    if (H.target < E.R1 * 0.85) H.target = Math.max(H.target, E.R1 * 0.85 * smoothK(0, Math.max(0.5, E.glide), E.t));
    if (E.t < E.glide){ H.g.position.lerpVectors(E.from, E.spot, smoothK(0, E.glide, E.t)); return; }
    H.g.position.copy(E.spot);
    const te = E.t - E.glide, dur = E.galaxy ? 12 : 7.7, k = smoothK(1.5, 1.5 + dur, te);
    if (E.galaxy){ B.group.rotateY(dt * (0.2 + k * 3.5)); B.group.scale.setScalar(Math.max(0.001, 1 - k)); B.group.visible = k < 0.995; }
    else { const move = E.dist * Math.pow(k, 2.4); E.wrap.position.copy(E.P).addScaledVector(E.dir, move); E.wrap.scale.set(1 - 0.9 * k, 1 + 3.2 * Math.pow(k, 1.4), 1 - 0.9 * k); B.mesh.visible = k < 0.97; if (B.pos.isVector3) B.pos.copy(E.wrap.position); }
    // eating a sun: its light fades, and the planets are left in the dark, lit only by starlight and the glowing disk
    if (E.sun){ if (E.sunL){ E.sunL.intensity = 1.35 * (1 - k); E.amb.intensity = lerp(0.8, 0.12, k); H.light.intensity = 0.45 * k; }
      if (B.light) B.light.intensity = E.light0 * (1 - k); if (B.glow) B.glow.material.opacity = E.glow0 * (1 - k); }
    E.stream.material.opacity = smoothK(1.8, 3, te) * (1 - smoothK(dur + 1.8, dur + 3.3, te));
    if (te > 0.3 && !E.cine){ E.cine = true; const mid = E.P.clone().lerp(E.spot, 0.5); cineOn(mid, E.galaxy ? B.r * 1.3 : Math.max(E.dist * 1.6, B.r * 7), E.galaxy ? 0.6 : 0.3); }
    if (E.mat0) B.mesh.material.userData.crackU.uCrack.value = smoothK(0.5, 1.5 + dur * 0.55, te);
    // the disk lights up as the stream reaches it, and flares while it's being fed
    const feed = smoothK(3.0, 1.5 + dur, te); H.vis.setDisk(Math.max(H.vis.U.uDisk.value, feed)); if (feed > 0.05) H.vis.brightV = Math.max(H.vis.brightV, 1 + feed * 1.2);
    const hx = H.g.position.x, hy = H.g.position.y, hz = H.g.position.z;
    if (!E.galaxy){
      diskBasis(H); const headD = B.r * (1 + 3.2 * Math.pow(k, 1.4)) * 0.9; E.head.copy(E.wrap.position).addScaledVector(E.dir, headD);
      const rel = _sp.subVectors(E.head, H.g.position); E.th0 = Math.atan2(rel.dot(_e2), rel.dot(_e1)) + 0.6; const Rd = Math.max(1, H.shown) * 0.45 * 8; E.entry.copy(H.g.position).addScaledVector(_e1, Math.cos(E.th0) * Rd).addScaledVector(_e2, Math.sin(E.th0) * Rd);
      const c0 = E.sCol, hot = new THREE.Color(0.85, 0.9, 1);
      for (let i = 0; i < E.sS.length; i++){
        let s = E.sS[i]; s += dt * (0.14 + (i % 7) * 0.025) * (0.6 + s * 0.8); if (s > 1) s -= 1; E.sS[i] = s;
        streamPoint(E, s, E.sA[i], B.r * 0.35, _sp); E.sPos.set([_sp.x, _sp.y, _sp.z], i * 3);
        const hk = smoothK(0.4, 0.95, s); E.sCols[i * 3] = c0.r + (hot.r - c0.r) * hk; E.sCols[i * 3 + 1] = c0.g + (hot.g - c0.g) * hk; E.sCols[i * 3 + 2] = c0.b + (hot.b - c0.b) * hk;
      }
      E.stream.geometry.attributes.color.needsUpdate = true;
      if (E.chunks){
        const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), CN = E.cS.length; let n = 0;
        for (let i = 0; i < CN; i++){
          if (E.cS[i] < 0 && k > 0.3 + (i / CN) * 0.55) E.cS[i] = 0;
          if (E.cS[i] < 0 || E.cS[i] >= 1) continue;
          E.cS[i] = Math.min(1, E.cS[i] + dt * 0.12 * (0.7 + E.cK[i] * 0.6) * (0.6 + E.cS[i]));
          const sz = B.r * 0.05 * E.cK[i] * (1 - E.cS[i] * 0.7); streamPoint(E, E.cS[i], E.cA[i], B.r * 0.45, _sp);
          Q.setFromEuler(new THREE.Euler(game.time * E.cK[i] * 2 + i, game.time * 1.3 + i * 0.7, 0)); M4.compose(_sp, Q, S.set(sz, sz, sz * (1 + E.cS[i] * 2))); E.chunks.setMatrixAt(n++, M4);
        }
        E.chunks.count = n; E.chunks.instanceMatrix.needsUpdate = true;
      }
    }
    for (let i = 0; i < E.sS.length; i++){
      if (!E.galaxy) break;
      let s = E.sS[i] + dt * (0.18 + (i % 7) * 0.03); if (s > 1) s -= 1; E.sS[i] = s;
      let sx, sy, sz, rad; const a = E.sA[i] + s * 11 + game.time * 1.5;
      if (E.galaxy){ sx = hx; sy = hy; sz = hz; rad = B.r * (1 - s) * (1 - k * 0.85); }
      else { const head = B.r * (1 + 3.2 * Math.pow(k, 1.4)) * 0.9; sx = E.wrap.position.x + E.dir.x * head; sy = E.wrap.position.y + E.dir.y * head; sz = E.wrap.position.z + E.dir.z * head; rad = (H.shown * 3.2 * s * (1 - s) * 2 + B.r * 0.25 * (1 - s)) * (1 - k * 0.3); }
      const px = sx + (hx - sx) * s * s, py = sy + (hy - sy) * s * s, pz = sz + (hz - sz) * s * s, c = Math.cos(a) * rad, d = Math.sin(a) * rad * (E.galaxy ? 0.08 : 0.35);
      E.sPos[i * 3] = px + E.u.x * c + E.v.x * d; E.sPos[i * 3 + 1] = py + E.u.y * c + E.v.y * d; E.sPos[i * 3 + 2] = pz + E.u.z * c + E.v.z * d;
    }
    E.stream.geometry.attributes.position.needsUpdate = true;
    if (E.flashS){ const f = (te - E.gulpT) / 1.6; E.flashS.material.opacity = Math.max(0, 1 - f); E.flashS.scale.setScalar(E.R1 * (10 + f * 30)); }
    if (te > 1.5 + dur + 0.1 && !E.gulped){
      E.gulped = true; H.meals++; H.mass += massOf(B); myMass = H.mass; H.target = E.R1; game.shake = Math.max(game.shake, 0.8); thunder(150);
      // the last of it falls in: a flash, the disk flares and the jets blast out
      H.vis.setDisk(1); H.vis.blast(E.galaxy ? 6 : 4, 3); E.gulpT = te;
      E.flashS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, 0.92, 0.8).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); E.flashS.position.copy(H.g.position); E.sc.add(E.flashS);
      H.body.fact = `Your black hole weighs ${fmtMass(H.mass)} after eating ${H.meals} thing${H.meals > 1 ? 's' : ''}. Don’t fly too close!`;
      const msg = B.name === 'EARTH' ? 'EARTH IS GONE! Press F to warp home and get it back.' : E.galaxy ? `${B.name} is gone: billions of stars swallowed! The black hole is gigantic now.` : E.sun && E.sunL ? 'THE SUN IS GONE! The whole Solar System is dark and freezing.' : `${B.name} is gone! Nothing escapes a black hole, not even light.`;
      banner('GULP!', msg + ` It now weighs ${fmtMass(H.mass)}.`, 'var(--pink)'); game.bannerT = 6;
    }
    if (te > dur + 3.5){ endEatFx(E); eatenList.push(E); game.eater = null; }
  }
  function endEatFx(E){
    if (E.stream.parent) E.sc.remove(E.stream); if (E.chunks && E.chunks.parent) E.sc.remove(E.chunks); if (E.flashS && E.flashS.parent) E.sc.remove(E.flashS);
    if (E.mat0){ E.B.mesh.material = E.mat0; E.mat0 = null; } spaceCine.on = false;
  }
  // you flew off mid-meal: the black hole finishes eating at once
  function finishEater(E){
    if (E.fight){ resolveFight(E); endFightFx(E); game.eater = null; return; }
    const B = E.B, H = E.H; H.g.position.copy(E.spot);
    if (E.galaxy){ B.group.scale.setScalar(0.001); B.group.visible = false; } else { E.wrap.position.copy(E.spot); B.mesh.visible = false; if (B.pos.isVector3) B.pos.copy(E.spot); }
    if (E.sunL){ E.sunL.intensity = 0; E.amb.intensity = 0.12; H.light.intensity = 0.45; } if (B.light) B.light.intensity = 0; if (B.glow) B.glow.material.opacity = 0;
    if (!E.gulped){ E.gulped = true; H.meals++; H.mass += massOf(B); myMass = H.mass; } H.target = E.R1; H.shown = E.R1; H.g.scale.setScalar(E.R1); H.vis.setDisk(1);
    endEatFx(E); eatenList.push(E); game.eater = null;
  }
  function restoreEaten(){
    if (game.eater){ if (game.eater.fight) endFightFx(game.eater); else endEatFx(game.eater); if (!eatenList.includes(game.eater)) eatenList.push(game.eater); game.eater = null; }
    spaceCine.on = false; spaceCine.k = 0;
    for (const E of eatenList){ const B = E.B;
      if (E.fight){ const T = E.T; if (E.Tvis){ E.Tvis.setDisk(1); E.Tvis.setOther(null); E.Tvis.group.scale.set(1, 1, 1); } T.grp.position.copy(E.orig); T.pos.copy(E.orig); T.grp.scale.setScalar(E.origScale); T.grp.visible = true; T.eaten = false; delete T.mass; if (T.label) T.label.visible = true; if (E.gw.parent) E.gw.parent.remove(E.gw); if (E.flash.parent) E.flash.parent.remove(E.flash); continue; }
      if (E.galaxy){ B.group.scale.setScalar(1); B.group.visible = true; }
      else { E.wrap.position.copy(E.P); E.wrap.scale.set(1, 1, 1); E.wrap.updateMatrixWorld(); (E.parent || E.sc).attach(B.mesh); B.mesh.visible = true; E.sc.remove(E.wrap); if (B.pos.isVector3) B.pos.copy(E.P); }
      if (E.sunL){ E.sunL.intensity = 1.35; E.amb.intensity = 0.8; } if (B.light) B.light.intensity = E.light0; if (B.glow) B.glow.material.opacity = E.glow0;
      B.eaten = false; if (B.label) B.label.visible = true; }
    for (const k in holes){ const H = holes[k]; if (H.g.parent) H.g.parent.remove(H.g); for (const L of [spaceBodies, deepBodies].concat(Object.values(galInteriors).map(G => G.bodies))){ const i = L.indexOf(H.body); if (i >= 0) L.splice(i, 1); } delete holes[k]; }
    eatenList.length = 0; myMass = 10;
  }
  const earthEaten = () => spaceBodies.some(b => b.earth && b.eaten);
  // ---- shared pieces for eating and fighting ----
  // the camera swings round to watch, then goes back behind your rocket
  const spaceCine = { on: false, k: 0, center: new THREE.Vector3(), dist: 1000, ang: 0, up: 0.35 };
  function cineOn(center, dist, up){ spaceCine.on = true; spaceCine.center.copy(center); spaceCine.dist = dist; spaceCine.up = up || 0.35; if (spaceCine.k < 0.05) spaceCine.ang = Math.atan2(spaceCam.position.z - center.z, spaceCam.position.x - center.x); }
  // a planet heating up and cracking: glowing lava lines spread over it as it's torn apart
  function crackMaterial(mat){
    const m = mat.clone(), u = { uCrack: { value: 0 } }; m.userData.crackU = u;
    m.onBeforeCompile = sh => { sh.uniforms.uCrack = u.uCrack;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = normalize(position);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP; uniform float uCrack;
      float ch(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float cn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ch(i), ch(i + vec3(1, 0, 0)), f.x), mix(ch(i + vec3(0, 1, 0)), ch(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ch(i + vec3(0, 0, 1)), ch(i + vec3(1, 0, 1)), f.x), mix(ch(i + vec3(0, 1, 1)), ch(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float n = cn(vOP * 6.0) * 0.6 + cn(vOP * 17.0) * 0.4, line = 1.0 - smoothstep(0.0, 0.025 + uCrack * 0.05, abs(n - 0.5)), spread = smoothstep(1.0 - uCrack * 1.3, 1.0, cn(vOP * 2.5) + 0.25);
        totalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * (line * spread * 3.5 + uCrack * uCrack * 0.35) * uCrack; }`); };
    m.customProgramCacheKey = () => 'crack'; return m;
  }
  const rockChunkGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++){ const k = 0.7 + Math.random() * 0.6; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  // where a bit of the feeding stream is: it leaves the planet, falls towards the black hole, then joins the disk and
  // circles round faster and faster before it falls in. s goes from 0 (just torn off) to 1 (gone)
  const _sq = new THREE.Quaternion(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _sp = new THREE.Vector3();
  function diskBasis(H){ H.vis.tilt.getWorldQuaternion(_sq); _e1.set(1, 0, 0).applyQuaternion(_sq); _e2.set(0, 0, 1).applyQuaternion(_sq); }
  function streamPoint(E, s, a, spread, out){
    const Hc = E.H.g.position, Rd = Math.max(1, E.H.shown) * 0.45 * 8;
    if (s < 0.55){ const q = s / 0.55, k = q * q * (1.5 - 0.5 * q); out.lerpVectors(E.head, E.entry, k); const r = spread * (1 - q * 0.8); out.addScaledVector(E.u, Math.cos(a + q * 6) * r).addScaledVector(E.v, Math.sin(a + q * 6) * r * 0.45); }
    else { const q = (s - 0.55) / 0.45, th = E.th0 + q * q * Math.PI * 2.6, r = Rd * (1 - q * 0.78); out.copy(Hc).addScaledVector(_e1, Math.cos(th) * r).addScaledVector(_e2, Math.sin(th) * r); const w = Math.sin(a) * Rd * 0.05 * (1 - q); out.addScaledVector(_e1, w); }
    return out;
  }
  // ---- black hole fights: yours and another one circle each other faster and faster (they give off gravitational waves
  // and lose energy), then merge in a flash. The one with more mass swallows the other ----
  function startFight(T){
    const sc = currentSpaceScene();
    const toShip = new THREE.Vector3().subVectors(game.ship.position, T.pos).normalize();
    let H = myHole(sc, T.pos.clone().addScaledVector(toShip, T.r * 9)); const followed = H && H.followed; if (H) H.followed = false;
    if (!H){ H = holes[game.spaceRegion] = makeHole(sc, T.pos.clone().addScaledVector(toShip, T.r * 9)); H.target = T.r * 0.35; }
    const tm = massOf(T), youWin = H.mass > tm, from = H.g.position.clone();
    const e1 = new THREE.Vector3().subVectors(from, T.pos); if (e1.lengthSq() < 1) e1.copy(toShip); e1.normalize();
    const e2 = new THREE.Vector3().crossVectors(e1, new THREE.Vector3(0, 1, 0)); if (e2.lengthSq() < 0.01) e2.set(1, 0, 0); e2.normalize();
    const d0 = (Math.max(H.target, 1) + T.r) * 4;
    const gw = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.85, 1).multiplyScalar(HDR), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(HDR), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    gw.visible = flash.visible = false; sc.add(gw, flash);
    if (!T.orig) T.orig = T.pos.clone();
    // each black hole bends the other's light
    const Tvis = T.grp === game.ton.group ? game.ton.vis : T.bh && T.bh.vis; if (Tvis){ H.vis.setOther(Tvis); Tvis.setOther(H.vis); }
    // ripples of space (gravitational waves) spreading out in the plane they circle in
    const n = new THREE.Vector3().crossVectors(e1, e2).normalize(), rq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), rings = [];
    for (let i = 0; i < 14; i++){ const r = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.65, 0.8, 1).multiplyScalar(HDR * 0.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      r.quaternion.copy(rq); r.visible = false; r.userData.t = -1; sc.add(r); rings.push(r); }
    // a stream of gas torn off the lighter one's disk, spiralling over to the heavier one
    const TSN = 900, tPos = new Float32Array(TSN * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    const tear = new THREE.Points(tg, new THREE.PointsMaterial({ size: (Math.max(H.target, 1) + T.r) * 0.06, map: glowTex, color: new THREE.Color(1, 0.62, 0.3).multiplyScalar(HDR * 0.8), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    tear.frustumCulled = false; sc.add(tear);
    game.eater = { fight: true, T, H, sc, t: 0, from, center: T.pos.clone(), e1, e2, d0, tm, ym: H.mass, youWin, theta: 0, gw, flash, orig: T.orig.clone(), origScale: T.grp.scale.x,
      Tvis, rings, lastHalf: 0, tear, tPos, tS: Float32Array.from({ length: TSN }, () => Math.random()), tA: Float32Array.from({ length: TSN }, () => Math.random() * 6.28), disk0: H.vis.U.uDisk.value };
    banner('BLACK HOLE FIGHT!', `${followed ? 'Your black hole followed you here! ' : ''}Yours: ${fmtMass(H.mass)}  vs  ${T.name}: ${fmtMass(tm)}. The heavier one wins!`, 'var(--pink)'); game.bannerT = 6; thunder(500); game.shake = Math.max(game.shake, 0.4);
  }
  function updateFight(E, dt){
    E.t += dt; const H = E.H, T = E.T, glide = 2.5, dur = 7;
    // the light one does most of the circling, the heavy one barely moves (like two kids on a seesaw)
    const lightShare = E.youWin ? 0.2 : 0.8, start = E.center.clone().addScaledVector(E.e1, E.d0 * lightShare), tStart = E.center.clone().addScaledVector(E.e1, -E.d0 * (1 - lightShare));
    if (E.t < glide){ const k = smoothK(0, glide, E.t); H.g.position.lerpVectors(E.from, start, k); T.grp.position.lerpVectors(E.center, tStart, k); T.pos.copy(T.grp.position); return; }
    const te = E.t - glide;
    if (!E.cine){ E.cine = true; cineOn(E.center, E.d0 * 2.4, 0.45); }
    // ripples: one every half turn, so they come faster and faster as the two spiral in
    const half = Math.floor(E.theta / (Math.PI / 2));
    if (te < dur && half > E.lastHalf){ E.lastHalf = half; const r = E.rings.find(q => q.userData.t < 0); if (r){ r.userData.t = 0; r.userData.big = 1; } }
    for (const r of E.rings){ if (r.userData.t < 0) continue; if (r.userData.delay > 0){ r.userData.delay -= dt; r.visible = false; continue; } r.userData.t += dt; const a = r.userData.t / (r.userData.big > 1 ? 3.5 : 2.6);
      r.visible = a < 1; r.position.copy(E.center); r.scale.setScalar(E.d0 * (0.15 + a * (r.userData.big > 1 ? 9 : 3.2))); r.material.opacity = (r.userData.big > 1 ? 0.9 : 0.75) * (1 - a) * (1 - a); if (a >= 1) r.userData.t = -1; }
    if (te < dur){
      const k = te / dur, sep = E.d0 * Math.pow(1 - k, 0.7), w = 1.4 + 9 * k * k * k; E.theta += w * dt;
      const c = Math.cos(E.theta), sn = Math.sin(E.theta), ux = E.e1.x * c + E.e2.x * sn, uy = E.e1.y * c + E.e2.y * sn, uz = E.e1.z * c + E.e2.z * sn;
      H.g.position.set(E.center.x + ux * sep * lightShare, E.center.y + uy * sep * lightShare, E.center.z + uz * sep * lightShare);
      T.grp.position.set(E.center.x - ux * sep * (1 - lightShare), E.center.y - uy * sep * (1 - lightShare), E.center.z - uz * sep * (1 - lightShare)); T.pos.copy(T.grp.position);
      // the lighter one's disk is torn away into a stream that spirals over to the heavier one
      const light = E.youWin ? T.grp.position : H.g.position, heavy = E.youWin ? H.g.position : T.grp.position, lightVis = E.youWin ? E.Tvis : H.vis;
      if (lightVis && lightVis.U.uDisk.value > 0) lightVis.setDisk(Math.max(0.15, (E.youWin ? 1 : E.disk0) * (1 - k * 0.85)));
      E.tear.material.opacity = smoothK(0, 1.5, te) * 0.9;
      for (let i = 0; i < E.tS.length; i++){ let s2 = E.tS[i]; s2 += dt * (0.25 + (i % 5) * 0.05); if (s2 > 1) s2 -= 1; E.tS[i] = s2;
        const q = Math.pow(s2, 1.3), rr = sep * 0.22 * Math.sin(Math.PI * s2), a = E.tA[i] + s2 * 7 + E.theta;
        _sp.lerpVectors(light, heavy, q).addScaledVector(E.e1, Math.cos(a) * rr * 0.6).addScaledVector(E.e2, Math.sin(a) * rr * 0.6).addScaledVector(new THREE.Vector3().crossVectors(E.e1, E.e2), Math.sin(a * 1.7) * rr * 0.15);
        E.tPos.set([_sp.x, _sp.y, _sp.z], i * 3); }
      E.tear.geometry.attributes.position.needsUpdate = true;
      game.shake = Math.max(game.shake, k * 0.5); return;
    }
    if (!E.merged){ resolveFight(E); E.mergeT = 0;
      // merger: three big ripples one after another
      for (let j = 0; j < 3; j++){ const r = E.rings.find(q => q.userData.t < 0); if (r){ r.userData.t = 0; r.userData.big = 2; r.userData.delay = j * 0.35; } }
    }
    E.tear.material.opacity = Math.max(0, E.tear.material.opacity - dt * 2);
    // the blinding flash, the first giant ripple, and the new black hole wobbling ("ringing") before it settles
    E.mergeT += dt; const m = E.mergeT / 3;
    E.gw.visible = E.flash.visible = m < 1; E.gw.position.copy(E.center); E.gw.lookAt(spaceCam.position); E.gw.scale.setScalar(E.d0 * (0.2 + m * 8)); E.gw.material.opacity = 0.9 * (1 - m);
    E.flash.position.copy(E.center); E.flash.scale.setScalar(E.d0 * (2 + m * 5)); E.flash.material.opacity = Math.max(0, 1 - m * 1.6);
    const win = E.youWin ? H.vis : E.Tvis; if (win){ const wb = 0.25 * Math.sin(E.mergeT * 20) * Math.exp(-E.mergeT * 2); win.group.scale.set(1 + wb, 1 - wb, 1 + wb); }
    if (m >= 1.2){ endFightFx(E); game.eater = null; }
  }
  function endFightFx(E){
    for (const o of [E.gw, E.flash, E.tear, ...E.rings]) if (o && o.parent) E.sc.remove(o);
    E.H.vis.setOther(null); if (E.Tvis){ E.Tvis.setOther(null); E.Tvis.group.scale.set(1, 1, 1); } E.H.vis.group.scale.set(1, 1, 1); spaceCine.on = false;
  }
  function resolveFight(E){
    if (E.merged) return; E.merged = true; const H = E.H, T = E.T;
    H.g.position.copy(E.center); T.grp.position.copy(E.center); T.pos.copy(E.center); game.shake = Math.max(game.shake, 1); thunder(80); setTimeout(() => thunder(300), 250);
    if (E.youWin){
      H.mass += E.tm; myMass = H.mass; H.meals++; H.target = Math.max(H.target * 1.3, T.r * 1.1); T.eaten = true; T.grp.visible = false; if (T.label) T.label.visible = false;
      H.vis.setDisk(1); H.vis.blast(6, 3.5);
      H.body.fact = `Your black hole beat ${T.name}! It weighs ${fmtMass(H.mass)} now.`;
      banner('YOU WIN!', `Your black hole swallowed ${T.name}! It weighs ${fmtMass(H.mass)} now.`, 'var(--gold)');
    } else {
      T.mass = E.tm + H.mass; T.grp.scale.setScalar(E.origScale * 1.08); myMass = 10; if (E.Tvis) E.Tvis.blast(6, 3.5);
      if (H.g.parent) H.g.parent.remove(H.g); const L = regionBodies(), i = L.indexOf(H.body); if (i >= 0) L.splice(i, 1); delete holes[game.spaceRegion];
      banner(`${T.name} WINS!`, `It weighs ${fmtMass(E.tm)}, yours was only ${fmtMass(E.ym)}. Eat more (galaxies are heavy!) and press P for a new one.`, 'var(--pink)');
    }
    game.bannerT = 7; if (!eatenList.includes(E)) eatenList.push(E);
  }

  // ---- planet surfaces: land, drive a six-wheeled rover in low gravity, collect space crystals ----
  const SURFACES = {
    moon: { name: 'The Moon', g: 0.165, sky: ['#000000', '#05040a'], ground: ['#3a3a3e', '#b0b0b4'], hill: 55, craters: 70, fog: ['#000000', 1200, 3200], stars: true, skyBody: 'earth', feature: 'flag', crystal: '#9ad8ff', fact: 'Gravity here is only 1/6 of Earth’s. Press Space to jump really high!' },
    mars: { name: 'Mars', g: 0.38, sky: ['#b8805a', '#f0c8a0'], ground: ['#6a2a12', '#d0703a'], hill: 85, craters: 22, fog: ['#d8a078', 500, 2600], skyBody: 'phobos', feature: 'base', crystal: '#7dffb0', fact: 'Gravity on Mars is 38% of Earth’s. The dust is red because it is full of rust!' },
    mercury: { name: 'Mercury', g: 0.38, sky: ['#000000', '#08060a'], ground: ['#3a3430', '#9a9088'], hill: 45, craters: 80, fog: ['#000000', 1200, 3200], stars: true, skyBody: 'bigsun', feature: 'none', crystal: '#ffd166', fact: 'Days on Mercury reach 430 °C, and nights drop to −180 °C!' },
    venus: { name: 'Venus', g: 0.9, sky: ['#7a4a18', '#e8a040'], ground: ['#4a2a14', '#b07a40'], hill: 70, craters: 6, fog: ['#c08038', 100, 900], skyBody: 'none', feature: 'lava', crystal: '#ff9a5a', fact: 'The air on Venus is so thick and hot (465 °C) that a real rover would be crushed and cooked in hours!' },
    zyra: { name: 'Zyra', g: 0.25, sky: ['#12062a', '#7a3ac8'], ground: ['#24143e', '#6a4aa8'], hill: 110, craters: 10, fog: ['#4a2490', 500, 2600], stars: true, skyBody: 'moons', feature: 'crystals', crystal: '#5ef2ff', fact: 'Zyra is an imaginary alien world. Low gravity and glowing crystal towers everywhere!' },
    europa: { name: 'Europa', g: 0.134, sky: ['#000000', '#060a16'], ground: ['#7a8ca4', '#eef4fa'], hill: 35, craters: 6, fog: ['#000000', 1200, 3200], stars: true, skyBody: 'moons', feature: 'none', crystal: '#9ad8ff', fact: 'Europa: under this ice shell is an ocean with more water than all of Earth’s oceans. Scientists think something might even live in it!' },
    titan: { name: 'Titan', g: 0.14, sky: ['#7a4410', '#e0a050'], ground: ['#3e2c16', '#a07a40'], hill: 55, craters: 4, fog: ['#c88838', 260, 1700], skyBody: 'none', feature: 'none', crystal: '#ffd166', fact: 'Titan: the air is thicker than Earth’s and so cold that it rains liquid gas. With such low gravity you could fly by flapping wings!' },
    pyron: { name: 'Pyron', g: 0.6, sky: ['#200806', '#a8381a'], ground: ['#241614', '#5a3a30'], hill: 80, craters: 18, fog: ['#5a1a10', 400, 2200], skyBody: 'redsun', feature: 'lavaSea', lava: -14, crystal: '#ffd166', fact: 'Pyron is an imaginary lava world. Stay on the dark rock and out of the glowing lava!' },
  };
  game.inSurface = false; game.surf = null; let landedFrom = null;
  const surfCache = {}, TERR = 4000, TS = 280;
  // close-up ground detail for each world: dust with tiny craters and pebbles on the Moon, wind ripples on Mars,
  // cracked plates on Venus and ice worlds, glowing cracks on lava worlds. Grey, so the ground colour shows through
  function groundDetail(key, P){
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data, em = new Uint8ClampedArray(S * S * 4);
    const v1 = valueNoise(S, [[16, 1], [64, 0.6], [256, 0.35]]), v2 = valueNoise(S, [[8, 1], [32, 0.5]]);
    const style = key === 'mars' ? 'mars' : key === 'venus' || key === 'europa' ? 'plates' : key === 'titan' ? 'dunes' : P.lava !== undefined || P.feature === 'lavaSea' ? 'lava' : (P.ground[1] || '').toLowerCase() > '#d' && P.g < 0.4 && P.sky[1] && P.sky[1].includes('8ac8ff') ? 'plates' : P.feature === 'crystals' ? 'crystal' : P.hill >= 140 ? 'dunes' : 'regolith';
    // cells for cracks: each pixel finds its nearest two random points; where they're nearly equal there's a crack
    const CN = 14, pts = []; for (let i = 0; i < CN * CN; i++) pts.push([(i % CN + Math.random()) / CN * S, (Math.floor(i / CN) + Math.random()) / CN * S]);
    const crackAt = (x, y) => { const cx = Math.floor(x / S * CN), cy = Math.floor(y / S * CN); let d1 = 1e9, d2 = 1e9;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++){ const gx = (cx + ox + CN) % CN, gy = (cy + oy + CN) % CN, q = pts[gy * CN + gx]; let dx = Math.abs(x - q[0]), dy = Math.abs(y - q[1]); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const dd = Math.hypot(dx, dy); if (dd < d1){ d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      return d2 - d1; };
    const small = []; for (let i = 0; i < (style === 'regolith' ? 90 : style === 'mars' ? 30 : 12); i++) small.push([Math.random() * S, Math.random() * S, 3 + Math.pow(Math.random(), 2) * 22]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const k = y * S + x; let v = 0.62 + v1[k] * 0.42 + (Math.random() - 0.5) * 0.08, e = 0;
      if (style === 'mars'){ v += Math.sin((x * 0.8 + y * 0.35) * 0.35 + v2[k] * 9) * 0.05 * (v2[k] > 0.45 ? 1 : 0.3); }
      if (style === 'dunes') v += Math.sin((x * 0.6 + y * 0.8) * 0.28 + v2[k] * 11) * 0.08;
      if (style === 'plates' || style === 'lava'){ const cr = crackAt(x, y); if (cr < 2.2){ v *= 0.55 + cr * 0.15; if (style === 'lava') e = 1 - cr / 2.2; } }
      if (style === 'crystal' && Math.random() < 0.004) e = 0.8;
      for (const [cx, cy, r] of small){ let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const q = Math.hypot(dx, dy) / r; if (q < 1.25){ if (q < 1) v *= 0.82 + 0.18 * q * q + (dx * 0.0 + (x - cx) / r) * 0.05; else v *= 1.12; } }
      if (Math.random() < 0.012) v *= 0.6; else if (Math.random() < 0.01) v *= 1.25;   // pebbles and glints
      const gv = Math.max(0, Math.min(255, v * 200)); d.set([gv, gv, gv, 255], k * 4);
      if (e > 0){ const col = style === 'lava' ? [255, 110, 30] : [140, 240, 255]; em.set([col[0] * e, col[1] * e, col[2] * e, 255], k * 4); } else em[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    let et = null; if (style === 'lava' || style === 'crystal'){ const c2 = document.createElement('canvas'); c2.width = c2.height = S; c2.getContext('2d').putImageData(new ImageData(em, S, S), 0, 0); et = new THREE.CanvasTexture(c2); et.wrapS = et.wrapT = THREE.RepeatWrapping; }
    return { map: t, emissive: et };
  }
  function makeRover(target){
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const white = new THREE.MeshStandardMaterial({ color: 0xf0eee8, metalness: 0.3, roughness: 0.45, envMap: game.envMap }), goldFoil = new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 1, roughness: 0.3, envMap: game.envMap }), dark = new THREE.MeshStandardMaterial({ color: 0x1a1a22, metalness: 0.6, roughness: 0.4, envMap: game.envMap });
    const panelTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#10204a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#5a7ad8'; x.lineWidth = 1.5; for (let i = 0; i <= 128; i += 16){ x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } return new THREE.CanvasTexture(c); })();
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; (parent || body).add(m); return m; };
    add(new THREE.BoxGeometry(2.2, 0.7, 3.2), white, 0, 1.25, 0);
    add(new THREE.BoxGeometry(2.0, 0.5, 1.2), goldFoil, 0, 1.2, -1.3);
    add(new THREE.BoxGeometry(2.9, 0.08, 2.2), new THREE.MeshStandardMaterial({ map: panelTex, metalness: 0.7, roughness: 0.25, envMap: game.envMap }), 0, 1.66, -0.2);
    add(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 8), dark, 0.6, 2.4, 1.1);
    const head = add(new THREE.BoxGeometry(0.6, 0.35, 0.4), white, 0.6, 3.25, 1.1); add(new THREE.BoxGeometry(0.16, 0.16, 0.06), glassMat, 0.45, 3.25, 1.32); add(new THREE.BoxGeometry(0.16, 0.16, 0.06), glassMat, 0.75, 3.25, 1.32);
    const dish = add(new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white, -0.6, 2.2, -0.6); dish.rotation.x = -0.7;
    add(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6), dark, -0.9, 2.4, 0.9);
    for (const sx of [-0.6, 0.6]) add(new THREE.SphereGeometry(0.13, 10, 8), lampMat, sx, 1.3, 1.62);
    const wheels = [];
    for (const sx of [-1, 1]) for (const sz of [-1.25, 0, 1.25]){
      add(new THREE.BoxGeometry(0.12, 0.12, 1.4), dark, sx * 1.15, 0.85, sz * 0.6);
      const piv = new THREE.Group(); piv.position.set(sx * 1.45, 0.55, sz); g.add(piv);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 20).rotateZ(Math.PI / 2), tireMat); w.castShadow = true; piv.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.47, 12).rotateZ(Math.PI / 2), goldFoil); piv.add(hub);
      wheels.push({ piv, w, front: sz > 0.5, back: sz < -0.5 });
    }
    g.userData = { body, wheels }; (target || scene).add(g); return g;
  }
  function buildSurface(key){
    if (surfCache[key]) return surfCache[key];
    const P = SURFACES[key], sc = new THREE.Scene();
    // sky gradient + fog
    const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256; const sx = skyC.getContext('2d'); const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]); sx.fillStyle = gr; sx.fillRect(0, 0, 4, 256);
    sc.background = new THREE.CanvasTexture(skyC); sc.fog = new THREE.Fog(P.fog[0], P.fog[1], P.fog[2]);
    if (P.stars){ const N = 3000, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++){ const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 0.9 + 0.1, Math.random() * 2 - 1).normalize().multiplyScalar(9000); pos.set([v.x, v.y, v.z], i * 3); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, color: 0xffffff, fog: false }))); }
    const sunL = new THREE.DirectionalLight(key === 'mars' ? 0xffe8d0 : 0xffffff, key === 'venus' ? 0.8 : 1.4); sunL.position.set(300, 500, 200); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 1500 }); sc.add(sunL, sunL.target);
    sc.add(new THREE.HemisphereLight(new THREE.Color(P.sky[1]), new THREE.Color(P.ground[0]), key === 'moon' || key === 'mercury' ? 0.35 : 0.7));
    // terrain heights: value noise hills + craters, flattened around the landing site
    const n1 = valueNoise(256, [[5, 1], [14, 0.5], [40, 0.22], [110, 0.08]]), craters = [];
    for (let k = 0; k < P.craters; k++){ const r = 12 + Math.pow(Math.random(), 2.5) * 160; craters.push([(Math.random() - 0.5) * TERR * 0.9, (Math.random() - 0.5) * TERR * 0.9, r, r * 0.28]); }
    const rawH = (x, z) => {
      const u = ((x / TERR + 0.5) * 256 + 256) % 256, v = ((z / TERR + 0.5) * 256 + 256) % 256, x0 = Math.floor(u), z0 = Math.floor(v), tx = u - x0, tz = v - z0, x1 = (x0 + 1) % 256, z1 = (z0 + 1) % 256;
      let h = ((n1[z0 * 256 + x0] * (1 - tx) + n1[z0 * 256 + x1] * tx) * (1 - tz) + (n1[z1 * 256 + x0] * (1 - tx) + n1[z1 * 256 + x1] * tx) * tz - 0.5) * P.hill * 2;
      for (const [cx, cz, r, d] of craters){ const dx = x - cx, dz = z - cz; if (Math.abs(dx) > r * 1.4 || Math.abs(dz) > r * 1.4) continue; const q = Math.hypot(dx, dz) / r; if (q < 1) h -= d * (1 - q * q); h += d * 0.4 * Math.exp(-Math.pow((q - 1) / 0.16, 2)); }
      const flat = Math.min(1, Math.max(0, (Math.hypot(x, z) - 40) / 160)); return h * flat * flat * (3 - 2 * flat);
    };
    const N = TS + 1, H = new Float32Array(N * N), step = TERR / TS;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawH(-TERR / 2 + i * step, -TERR / 2 + j * step);
    const heightAt = (x, z) => { const u = Math.min(TS - 0.001, Math.max(0, (x + TERR / 2) / step)), v = Math.min(TS - 0.001, Math.max(0, (z + TERR / 2) / step)), i = Math.floor(u), j = Math.floor(v), tx = u - i, tz = v - j; return (H[j * N + i] * (1 - tx) + H[j * N + i + 1] * tx) * (1 - tz) + (H[(j + 1) * N + i] * (1 - tx) + H[(j + 1) * N + i + 1] * tx) * tz; };
    const geo = new THREE.PlaneGeometry(TERR, TERR, TS, TS); geo.rotateX(-Math.PI / 2);
    const gp = geo.attributes.position, cols = new Float32Array(gp.count * 3), lo = new THREE.Color(P.ground[0]), hi = new THREE.Color(P.ground[1]), c = new THREE.Color();
    for (let k = 0; k < gp.count; k++){ const x = gp.getX(k), z = gp.getZ(k), h = heightAt(x, z); gp.setY(k, h); const sl = Math.min(1, Math.hypot(heightAt(x + 3, z) - h, heightAt(x, z + 3) - h) / 3); c.copy(lo).lerp(hi, Math.min(1, Math.max(0, 0.45 + h / (P.hill * 2.2) + (Math.random() - 0.5) * 0.12 - sl * 0.4))); cols.set([c.r, c.g, c.b], k * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const greyTex = (() => { const v = valueNoise(256, [[32, 1], [128, 0.6]]), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), img = x.createImageData(256, 256); for (let i = 0; i < v.length; i++){ const g = 150 + v[i] * 105; img.data.set([g, g, g, 255], i * 4); } x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const GD = groundDetail(key, P);
    const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.3, 1.3), map: GD.map, emissive: GD.emissive ? 0xffffff : 0x000000, emissiveMap: GD.emissive, emissiveIntensity: GD.emissive ? HDR * 0.7 : 0 }));
    GD.map.repeat.set(220, 220); if (GD.emissive) GD.emissive.repeat.set(220, 220); terrain.receiveShadow = true; sc.add(terrain); void greyTex;
    // pebbles and small stones scattered round the landing site, where the rover drives
    { const pg = new THREE.IcosahedronGeometry(1, 1), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++){ const k = 0.75 + Math.random() * 0.5; pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * 0.7, pp.getZ(i) * k); } pg.computeVertexNormals();
      const NP = 1800, pm = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ color: new THREE.Color(P.ground[0]).lerp(new THREE.Color(P.ground[1]), 0.3) }), NP), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
      for (let i = 0; i < NP; i++){ const a = Math.random() * Math.PI * 2, r = 12 + Math.sqrt(Math.random()) * 700, x = Math.cos(a) * r, z = Math.sin(a) * r, k = 0.08 + Math.pow(Math.random(), 3) * 0.6; Q.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); M.compose(V.set(x, heightAt(x, z) + k * 0.2, z), Q, Sc.set(k, k, k)); pm.setMatrixAt(i, M); }
      pm.receiveShadow = true; sc.add(pm); }
    // rocks (big ones block the rover)
    const rocks = [], rockList = [], M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    for (let k = 0; k < 420; k++){ const x = (Math.random() - 0.5) * TERR * 0.85, z = (Math.random() - 0.5) * TERR * 0.85; if (Math.hypot(x, z) < 50) continue; const r = 0.4 + Math.pow(Math.random(), 3) * 7; rockList.push([x, heightAt(x, z) + r * 0.2, z, r]); if (r > 1.6) rocks.push({ x, z, r: r * 0.9 }); }
    const rim = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: new THREE.Color(P.ground[0]).lerp(new THREE.Color(P.ground[1]), 0.4) }), rockList.length);
    rockList.forEach(([x, y, z, r], i) => { q.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); M4.compose(v3.set(x, y, z), q, s3.set(r, r * 0.7, r * 0.9)); rim.setMatrixAt(i, M4); }); rim.castShadow = rim.receiveShadow = true; sc.add(rim);
    // sky objects
    const skyAdd = (m, x, y, z) => { m.position.set(x, y, z); if (m.material) m.material.fog = false; sc.add(m); };
    if (P.skyBody === 'earth'){ const e = new THREE.Mesh(new THREE.SphereGeometry(320, 40, 24), new THREE.MeshBasicMaterial({ map: planetTexture({ ...SPACE_BODIES[3] }) })); skyAdd(e, -1800, 1500, -5200); }
    if (P.skyBody === 'phobos'){ const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xfff2d8).multiplyScalar(HDR), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(500); skyAdd(sunS, 3000, 2200, -4000); const ph = new THREE.Mesh(new THREE.SphereGeometry(90, 20, 12), new THREE.MeshLambertMaterial({ color: 0x6a5a50 })); ph.scale.set(1.3, 1, 1); skyAdd(ph, -2000, 1800, -4500); }
    if (P.skyBody === 'bigsun'){ const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xfff0c0).multiplyScalar(HDR * 1.2), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(3200); skyAdd(sunS, 2600, 1800, -5000); }
    if (P.skyBody === 'moons'){ for (const [x, y, z, r, col] of [[-2600, 2100, -5000, 420, 0x9a7aff], [1800, 1300, -5200, 220, 0x5ef2ff]]){ const mm = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshBasicMaterial({ color: col })); skyAdd(mm, x, y, z); } const ring = new THREE.Mesh(new THREE.RingGeometry(560, 900, 96), new THREE.MeshBasicMaterial({ color: 0xc8b8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, fog: false })); ring.position.set(-2600, 2100, -5000); ring.rotation.set(1.2, 0.3, 0); sc.add(ring); }
    if (P.skyBody === 'redsun'){ const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xff6a3a).multiplyScalar(HDR), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sunS.scale.setScalar(2200); skyAdd(sunS, 0, 900, -5000); }
    // landmarks
    const feats = new THREE.Group(); sc.add(feats); const solids = [];
    const place = (m, x, z, dy) => { m.position.set(x, heightAt(x, z) + (dy || 0), z); m.castShadow = true; feats.add(m); return m; };
    if (P.feature === 'flag'){
      const pole = place(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), chromeMat), 60, 40, 2);
      const fc = document.createElement('canvas'); fc.width = 128; fc.height = 80; const fx = fc.getContext('2d'); fx.fillStyle = '#1a0f2e'; fx.fillRect(0, 0, 128, 80); fx.fillStyle = '#ff4fa3'; fx.font = '700 30px Teko, sans-serif'; fx.textAlign = 'center'; fx.fillText('ROAD RIOT', 64, 50, 120);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(fc), side: THREE.DoubleSide })); flag.position.set(60.9, pole.position.y + 1.4, 40); feats.add(flag);
      const lander = place(new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 1, roughness: 0.35, envMap: game.envMap })), 75, 52, 2.2);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), chromeMat); leg.position.set(75 + a * 1.9, lander.position.y - 1.2, 52 + b * 1.9); leg.rotation.set(b * 0.4, 0, -a * 0.4); feats.add(leg); }
      solids.push({ x: 75, z: 52, r: 3 });
    } else if (P.feature === 'base'){
      for (const [x, z, r] of [[130, -90, 14], [158, -70, 8], [112, -58, 7]]){ const d = place(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, metalness: 0.4, roughness: 0.15, transparent: true, opacity: 0.75, envMap: game.envMap })), x, z, -0.5); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 8, 48), neonEdge2); ring.rotation.x = Math.PI / 2; ring.position.set(x, d.position.y + 0.3, z); feats.add(ring); solids.push({ x, z, r }); }
      const lab = makeLabel('ROAD RIOT MARS BASE', '#5ef2ff', 30); lab.position.set(130, heightAt(130, -90) + 22, -90); feats.add(lab);
      surfDevils = []; for (let k = 0; k < 5; k++){ const dv = new THREE.Mesh(new THREE.ConeGeometry(6, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8a070, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); dv.rotation.x = Math.PI; dv.userData = { a: Math.random() * 6, r: 200 + k * 140 }; feats.add(dv); surfDevils.push(dv); }
    } else if (P.feature === 'lava'){
      const lavaM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a1a).multiplyScalar(HDR) });
      for (let k = 0; k < 40; k++){ const x = (Math.random() - 0.5) * 1800, z = (Math.random() - 0.5) * 1800; if (Math.hypot(x, z) < 60) continue; const crack = place(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 10 + Math.random() * 30), lavaM), x, z, 0.1); crack.rotation.y = Math.random() * 6; }
      const vol = place(new THREE.Mesh(new THREE.ConeGeometry(260, 220, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0x3a2414 })), -500, -900, 100); const glowV = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0xff6a2a).multiplyScalar(HDR), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glowV.scale.setScalar(260); glowV.position.set(-500, vol.position.y + 120, -900); feats.add(glowV);
    } else if (P.feature === 'crystals'){
      const cg = new THREE.ConeGeometry(1, 1, 6), colsC = P.crystalCols || [0x5ef2ff, 0xb89aff, 0xff7ad8];
      for (let k = 0; k < 160; k++){ const x = (Math.random() - 0.5) * 3400, z = (Math.random() - 0.5) * 3400; if (Math.hypot(x, z) < 70) continue; const hgt = 6 + Math.pow(Math.random(), 2) * 60, r = hgt * 0.12; const m = place(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: colsC[k % 3], emissive: colsC[k % 3], emissiveIntensity: 0.6 * HDR, roughness: 0.2, metalness: 0.3 })), x, z, hgt / 2); m.scale.set(r, hgt, r); m.rotation.z = (Math.random() - 0.5) * 0.4; if (r > 1.2) solids.push({ x, z, r: r * 1.2 }); }
    } else if (P.feature === 'lavaSea'){
      const lavaTex = noiseTexture(256, [[8, 1], [32, 0.5]]); lavaTex.repeat.set(30, 30);
      const lava = new THREE.Mesh(new THREE.PlaneGeometry(TERR, TERR), new THREE.MeshBasicMaterial({ map: lavaTex, color: new THREE.Color(P.lavaCol || 0xff5a1a).multiplyScalar(HDR * 0.9) })); lava.rotation.x = -Math.PI / 2; lava.position.y = P.lava; sc.add(lava); surfLavaTex = lavaTex;
    }
    // collectible space crystals
    const crystals = [];
    for (let k = 0; k < 12; k++){ let x, z, t = 0; do { const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 1100; x = Math.cos(a) * d; z = Math.sin(a) * d; t++; } while (P.lava !== undefined && heightAt(x, z) < P.lava + 3 && t < 30);
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: P.crystal, emissive: P.crystal, emissiveIntensity: HDR * 0.8, roughness: 0.1 })); m.position.set(x, heightAt(x, z) + 2.2, z); sc.add(m);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 40, 6, 1, true), new THREE.MeshBasicMaterial({ color: P.crystal, transparent: true, opacity: 0.3, depthWrite: false })); beam.position.y = 20; m.add(beam);
      crystals.push({ m, x, z, got: false }); }
    // the rocket you came in, and your rover beside it
    const rk = makeRocket(sc); rk.position.set(0, heightAt(0, 0) + 0.3, 0);
    const rv = makeRover(sc);
    const dust = []; for (let i = 0; i < 60; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexEarly(), color: new THREE.Color(P.ground[1]), transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; sc.add(sp); dust.push({ s: sp, life: 0 }); }
    const S = { key, P, scene: sc, heightAt, rocks: rocks.concat(solids, [{ x: 0, z: 0, r: 4 }]), crystals, got: 0, rocket: rk, roverMesh: rv, sun: sunL, dust, dustI: 0, devils: P.feature === 'base' ? surfDevils : null, lavaTex: P.feature === 'lavaSea' ? surfLavaTex : null, takeoff: 0 };
    surfCache[key] = S; return S;
  }
  let surfDevils = null, surfLavaTex = null;
  const rover = { x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, steerVis: 0, air: false, pgh: 0, pitch: 0, roll: 0, spin: 0 };
  function landOn(body){
    game.surf = buildSurface(body.land); landedFrom = { body, region: game.spaceRegion };
    game.inSurface = true; if (game.sx) game.sx.landed(game.surf); game.surf.takeoff = 0; game.surf.rocket.position.y = game.surf.heightAt(0, 0) + 0.3; game.surf.rocket.userData.flame.visible = false;
    Object.assign(rover, { x: 16, z: 6, vx: 0, vz: 0, vy: 0, h: 0, steerVis: 0, air: false, pitch: 0, roll: 0 }); rover.y = rover.pgh = game.surf.heightAt(rover.x, rover.z);
    spaceCam.position.set(rover.x, rover.y + 6, rover.z - 12); game.spaceTarget = null;
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 160);
    banner('LANDED ON ' + game.surf.P.name.toUpperCase(), game.surf.P.fact, 'var(--gold)'); game.bannerT = 6; blip(660, .25, 'triangle');
    $('modeLabel').textContent = game.surf.P.name + ' · Rover';
  }
  function surfaceAction(){
    if (game.surf.action && game.surf.action()) return;
    if (game.surf.takeoff > 0) return;
    if (Math.hypot(rover.x, rover.z) < 18){ game.surf.takeoff = 0.01; banner('LIFT OFF', 'Back to space!', 'var(--peach)'); blip(120, .6, 'sawtooth'); }
    else banner('', 'Drive back to your ship to take off');
  }
  function exitSurface(){
    game.inSurface = false; const B = landedFrom.body, out = new THREE.Vector3().subVectors(game.ship.position, B.pos).normalize();
    if (!isFinite(out.x) || out.lengthSq() < 0.5) out.set(0, 1, 0);
    game.ship.position.copy(B.pos).addScaledVector(out, B.r + 260); game.ship.lookAt(game.ship.position.clone().add(out)); game.ship.rotateY(Math.PI); shipVel.copy(out).multiplyScalar(80);
    _f.set(0, 0, -1).applyQuaternion(game.ship.quaternion); spaceCam.position.copy(game.ship.position).addScaledVector(_f, -55); game.lastFact = B.name;
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 160);
    banner('BACK IN SPACE', 'G to choose where to go next · H hyperdrive', 'var(--cyan)');
  }
  function updateSurface(dt){
    if (game.surf.step) return game.surf.step(dt);   // places you walk in (the station, caves)
    const S = game.surf, P = S.P, R = rover, rv = S.roverMesh, ud = rv.userData;
    if (S.takeoff > 0){ S.takeoff += dt; S.rocket.position.y += S.takeoff * 30 * dt; S.rocket.userData.flame.visible = true; game.shake = Math.max(game.shake, 0.3); if (S.takeoff > 2.6){ exitSurface(); } return 0; }
    const boost = !!keys.nos, steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), gas = keys.gas, brake = keys.brake;
    const maxV = boost ? 34 : 20, accel = boost ? 16 : 9, grip = 4.5, turn = 1.7;
    R.steerVis += (steer - R.steerVis) * Math.min(1, dt * 6);
    let sh = Math.sin(R.h), ch = Math.cos(R.h), vF = R.vx * sh + R.vz * ch, vR = R.vx * ch - R.vz * sh;
    if (!R.air){
      if (gas) vF += (vF < 0 ? accel * 2 : accel * Math.max(0.05, 1 - vF / maxV)) * dt;
      if (vF > maxV) vF -= (vF - maxV) * 1.5 * dt;
      if (brake){ if (vF > 0.5) vF -= accel * 2 * dt; else { vF -= accel * 0.6 * dt; if (vF < -8) vF = -8; } }
      if (!gas && !brake) vF -= vF * 0.5 * dt;
      vR *= Math.exp(-grip * dt);
      const a = Math.abs(vF); R.h += steer * turn * Math.min(1, a / 5) * Math.sign(vF || 1) * dt; sh = Math.sin(R.h); ch = Math.cos(R.h);
    } else R.h += steer * 0.6 * dt;
    R.vx = sh * vF + ch * vR; R.vz = ch * vF - sh * vR;
    R.x = clamp(R.x + R.vx * dt, -TERR / 2 + 60, TERR / 2 - 60); R.z = clamp(R.z + R.vz * dt, -TERR / 2 + 60, TERR / 2 - 60);
    for (const o of S.rocks){ const dx = R.x - o.x, dz = R.z - o.z, d = Math.hypot(dx, dz), m = o.r + 1.8; if (d < m && d > 0.01){ const nx = dx / d, nz = dz / d; R.x = o.x + nx * m; R.z = o.z + nz * m; const vn = R.vx * nx + R.vz * nz; if (vn < 0){ R.vx -= 1.5 * vn * nx; R.vz -= 1.5 * vn * nz; if (vn < -6){ game.shake = 0.4; blip(100, .15, 'sawtooth'); } } } }
    // low gravity: follow the ground, launch off crests, float down slowly
    const g = 26 * P.g; R.vy -= g * dt; R.y += R.vy * dt;
    const gh = S.heightAt(R.x, R.z);
    if (R.y <= gh){ if (R.air && R.vy < -5){ game.shake = Math.min(0.6, -R.vy / 30); for (let k = 0; k < 8; k++) puffDust(S, 1.5); } R.vy = Math.max(R.vy, (gh - R.pgh) / Math.max(dt, 1e-3)); R.y = gh; R.air = false; }
    else R.air = R.y > gh + 0.35;
    if (!R.air && keys.hand){ R.vy = 9 + (boost ? 4 : 0); R.y += 0.05; R.air = true; blip(300, .15, 'triangle'); }
    R.pgh = gh;
    if (P.lava !== undefined && R.y < P.lava + 0.4){ Object.assign(R, { x: 16, z: 6, vx: 0, vz: 0, vy: 0 }); R.y = R.pgh = S.heightAt(16, 6); banner(P.lavaTitle || 'TOO HOT!', P.lavaMsg || 'The rover fell in the lava. Respawned at the rocket.', 'var(--pink)'); game.shake = 0.8; }
    // tilt the rover to match the slope under it
    const L = [Math.cos(R.h), -Math.sin(R.h)], F = [Math.sin(R.h), Math.cos(R.h)], e = 1.6, gx = (S.heightAt(R.x + e, R.z) - S.heightAt(R.x - e, R.z)) / (2 * e), gz = (S.heightAt(R.x, R.z + e) - S.heightAt(R.x, R.z - e)) / (2 * e);
    if (!R.air){ R.pitch += (-Math.atan(gx * F[0] + gz * F[1]) - R.pitch) * Math.min(1, dt * 8); R.roll += (Math.atan(gx * L[0] + gz * L[1]) - R.roll) * Math.min(1, dt * 8); }
    rv.position.set(R.x, R.y, R.z); rv.rotation.order = 'YXZ'; rv.rotation.set(R.pitch, R.h, R.roll);
    R.spin += vF * dt / 0.55; for (const w of ud.wheels){ w.w.rotation.x = R.spin; w.piv.rotation.y = w.front ? R.steerVis * 0.45 : w.back ? -R.steerVis * 0.45 : 0; }
    ud.body.position.y += ((R.air ? 0.15 : 0) - ud.body.position.y) * Math.min(1, dt * 6);
    if (!R.air && Math.abs(vF) > 6 && Math.random() < dt * 30) puffDust(S, 1);
    for (const p of S.dust){ if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0){ p.s.visible = false; continue; } const a = 1 - p.life / 2.5; p.s.position.y += dt * (0.6 + 2 * P.g); p.s.scale.setScalar(1.5 + a * 7); p.s.material.opacity = (1 - a) * 0.45; }
    // crystals
    for (const c of S.crystals){ if (c.got) continue; c.m.rotation.y += dt * 2; c.m.position.y = S.heightAt(c.x, c.z) + 2.2 + Math.sin(game.time * 2 + c.x) * 0.3; if (Math.hypot(R.x - c.x, R.z - c.z) < 4 && Math.abs(R.y - c.m.position.y) < 5){ c.got = true; c.m.visible = false; S.got++; addCash(5000); banner('SPACE CRYSTAL', `${S.got} / ${S.crystals.length} on ${P.name} · +₹5,000`, P.crystal); blip(1320, .12, 'triangle'); setTimeout(() => blip(1760, .2, 'triangle'), 90); if (S.got === S.crystals.length){ addCash(100000); banner('ALL CRYSTALS FOUND!', `${P.name} complete · +₹1,00,000`, 'var(--gold)'); } } }
    if (S.devils) for (const dv of S.devils){ dv.userData.a += dt * 0.1; const x = Math.cos(dv.userData.a) * dv.userData.r, z = Math.sin(dv.userData.a) * dv.userData.r; dv.position.set(x, S.heightAt(x, z) + 20, z); dv.rotation.y += dt * 3; }
    if (S.lavaTex) S.lavaTex.offset.set(game.time * 0.01, game.time * 0.006);
    S.sun.position.set(R.x + 300, R.y + 500, R.z + 200); S.sun.target.position.set(R.x, R.y, R.z);
    const nearC = S.crystals.filter(c => !c.got).sort((a, b) => Math.hypot(a.x - R.x, a.z - R.z) - Math.hypot(b.x - R.x, b.z - R.z))[0];
    setPrompt(Math.hypot(R.x, R.z) < 18 ? 'F · Take off' : nearC ? `Crystals ${S.got}/${S.crystals.length} · nearest ${Math.round(Math.hypot(nearC.x - R.x, nearC.z - R.z))} m · Space jump · Shift boost` : `All crystals found! · Drive back to your ship`);
    if (S.extra) S.extra(dt, R);
    return Math.abs(vF);
  }
  function puffDust(S, k){ const p = S.dust[S.dustI++ % S.dust.length]; p.s.position.set(rover.x - Math.sin(rover.h) * 2 + (Math.random() - 0.5) * 2, rover.y + 0.4, rover.z - Math.cos(rover.h) * 2 + (Math.random() - 0.5) * 2); p.life = 2.5; p.s.visible = true; p.s.scale.setScalar(1.5 * k); }
  function surfaceCamUpdate(dt){
    if (game.surf.cam) return game.surf.cam(dt);
    const R = rover, sh = Math.sin(R.h), ch = Math.cos(R.h);
    _t.set(R.x - sh * 11, R.y + 5, R.z - ch * 11); const gh = game.surf.heightAt(_t.x, _t.z); if (_t.y < gh + 2) _t.y = gh + 2;
    if (game.surf.takeoff > 0) _t.set(game.surf.rocket.position.x - 40, game.surf.rocket.position.y * 0.7 + 10, 40);
    spaceCam.position.lerp(_t, 1 - Math.exp(-4 * dt));
    if (game.shake > 0){ spaceCam.position.x += wobble(game.time * 23) * game.shake; spaceCam.position.y += wobble(game.time * 19 + 7) * game.shake; game.shake = Math.max(0, game.shake - dt * 2); }
    spaceCam.up.set(0, 1, 0);
    if (game.surf.takeoff > 0) spaceCam.lookAt(game.surf.rocket.position.x, game.surf.rocket.position.y + 15, game.surf.rocket.position.z); else spaceCam.lookAt(R.x + sh * 4, R.y + 1.6, R.z + ch * 4);
    spaceCam.near = 0.3; spaceCam.far = 12000; spaceCam.fov += (64 + (keys.nos ? 10 : 0) - spaceCam.fov) * Math.min(1, dt * 3); spaceCam.aspect = camera.aspect; spaceCam.updateProjectionMatrix();
  }
}
