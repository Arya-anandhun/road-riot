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
  game.povOn = null; game.povYaw = 0;
  const povQ = new THREE.Quaternion(), povFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  function povRig(...a){ return api.povRig.apply(this, a); }   // wrappable: wrap('povRig', next => …)
  function povRigBase(mesh){
    const ud = mesh.userData;
    if (ud.pov) return ud.pov;
    if (!ud.bodyG) return null;
    const P = ud.pov = { show: [], hide: [], wheel: null, screen: null };
    if (ud.aeLorry){   // a lorry has a cab of its own (src/vehicles/lorry-cabin.ts): put away everything you would see through its windows; the painted body stays, unseen, for its shadow
      P.eye = new THREE.Vector3(-0.55, 2.55, 1.1); P.cabin = true; P.ghost = ud.body; for (const o of ud.povHide) if (o && o.parent) P.hide.push(o); return P;
    }
    if (!ud.dims){
      // auto and bike: hide the rider and the dark windscreen and look over the handlebars
      P.eye = new THREE.Vector3(...(ud.eye || [0, 1.5, 0])); for (const o of [ud.driver, ud.screen, ud.lamp]) if (o && o.parent) P.hide.push(o);
      return P;
    }
    // the inside itself is in src/vehicles/cabin.ts and is drawn over the car; here: where your eyes are, and what to hide
    // (the painted roof and the outside of the glass)
    const { t, ch, cw, zf, bev } = ud.dims, Bs = t + bev * 0.8 + 0.025, B = t + 0.05;
    P.eye = new THREE.Vector3(-cw * 0.23, Math.max(B + 0.2, Math.min(Bs + 0.21, t + ch * 0.9 - 0.13)), zf - 0.85); P.cabin = true;
    for (const o of [ud.roof, ud.cabin]) if (o && o.parent) P.hide.push(o);
    return P;
  }
  // from the driver's seat the shiny paint on the bonnet catches the whole bright sky and turns into a glaring strip,
  // so while you sit inside it reflects much less (outside it looks as shiny as ever)
  function povPaint(c, on){
    const ud = c.mesh.userData; if (!ud.dims) return;
    for (const M of [ud.bodyMat, ud.mx && ud.mx.pm]) if (M){   // mx.pm: the paint of loose, crashed parts
    if (on && !M.userData.povSave){ M.userData.povSave = [M.envMapIntensity, M.clearcoat]; M.envMapIntensity = 0.22; if (M.clearcoat) M.clearcoat = 0.25; }
    else if (!on && M.userData.povSave){ M.envMapIntensity = M.userData.povSave[0]; if (M.clearcoat !== undefined) M.clearcoat = M.userData.povSave[1]; M.userData.povSave = null; }
    }
  }
  let ghostMat = null;   // draws nothing, but still throws a shadow
  function povGhost(P, on){ const o = P.ghost; if (!o) return; document.body.classList.toggle('lorryPov', on);   // moves the "F · get out" line off the gauges
     if (on){ P.skin = o.material; o.material = ghostMat || (ghostMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); } else if (P.skin){ o.material = P.skin; P.skin = null; } }
  function setPov(c){
    if (game.povOn === c) return;
    const old = game.povOn && game.povOn.mesh.userData.pov;
    if (old){ for (const o of old.show) o.visible = false; for (const o of old.hide) o.visible = true; povGhost(old, false); povPaint(game.povOn, false); }
    L.CABIN.hide(); game.povOn = c; game.povYaw = 0;
    const P = c && povRig(c.mesh);
    if (P){ for (const o of P.show) o.visible = true; for (const o of P.hide) o.visible = false; povGhost(P, true); povPaint(c, true); }
  }
  function povCam(...a){ return api.povCam.apply(this, a); }   // wrappable: wrap('povCam', next => …)
  function povCamBase(dt, speed){
    const P = povRig(game.player.mesh); if (!P) return false;
    setPov(game.player);
    const ud = game.player.mesh.userData;
    game.player.mesh.updateMatrixWorld(true);
    camera.position.copy(P.eye).applyMatrix4(ud.bodyG.matrixWorld);
    if (P.cabin){
      const rig = L.CABIN.get(game.player.spec, L.scene); ud.bodyG.getWorldQuaternion(povQ); camera.quaternion.copy(povQ).multiply(povFlip);
      if (game.povRigOn !== rig){ L.CABIN.hide(); game.povRigOn = rig; }
      L.CABIN.tick(rig, camera, game.player, dt, speed); game.povEye = P.eye;
      game.camH = game.player.h; camPos.copy(camera.position); camLook.set(game.player.x + Math.sin(game.player.h) * 6, camera.position.y, game.player.z + Math.cos(game.player.h) * 6);
      return true;
    }
    // glance a little into turns and slides, and dip the view slightly to see the road
    let look = game.player.steerVis * 0.1;
    if (speed > 4){ const slip = wrapA(Math.atan2(game.player.vx, game.player.vz) - game.player.h); if (Math.abs(slip) < 1.2) look += slip * 0.35; }
    game.povYaw += (look - game.povYaw) * (1 - Math.exp(-4 * dt));
    ud.bodyG.getWorldQuaternion(povQ); camera.quaternion.copy(povQ).multiply(povFlip);
    camera.rotateY(game.povYaw + game.lookYaw); camera.rotateX(-0.02);
    const sh = (game.shake * 0.5 + Math.min(1, speed / 75) * 0.006 + (game.nosOn ? 0.01 : 0)) * game.camShakeK;   // camShakeK: Settings > Camera shake (group P)
    if (sh > 0){ camera.position.x += wobble(game.time * 23) * sh; camera.position.y += wobble(game.time * 19 + 7) * sh; game.shake = Math.max(0, game.shake - dt * 2.5); }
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
  function openGarageBase(from){ setPov(null); document.body.classList.add('inGarage'); garageFrom = from; game.showId = game.save.current; L.rebuildShowCar(); game.state = 'garage'; $('menu').hidden = true; $('garage').hidden = false; $('touch').hidden = true; L.renderGarage(); }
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
