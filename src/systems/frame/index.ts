// @ts-nocheck — converted from src/legacy/720-speedometer.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, SET, ST, clamp, fmt, game, keys, lerp, runHooks, store, wrapA } from '@core';

/** boots exactly where src/legacy/720-speedometer.js used to run (src/modules/index.ts) */
export const slot = '720-speedometer';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    frame: any;
  }
}

export function init(): void {
  const { hasGround, GFX_HIGH, renderer, floatRT, scene, fog, camera, sun, sunDir, CULL, post, dyn, adaptResolution,
    refl, inHillBox, hillH, groundAt, fadeParts, updateFade, UP, updateLOD, makeCar, COP, SWAT, showScene, showCam,
    animPerson, collideWorld, syncMesh, statsFor, nosCap, parked, focus, updateTraffic, policePool, swatPool,
    cineCam, coins, placeCoin, coinIM, _cm, _cq, _cv, _cs, garageSpot, updateSprint, updateMission, cpRing, arrow,
    arrowMat, pointArrow, showCheckpoint, progOf, updateRivals, racePosition, ord, headlight, glowLight, updateEnv,
    isTouch, ES, updateEngineSound, blip, bqTick, banner, addCash, toastTick, setPrompt, drawMinimap, wobble, camPos,
    camLook, setPov, povCam, camClear, finishRace, updatePlayerCar, updatePed, updateBlaster, updateNet, updateHeat,
    ISLANDS, applyHeatHaze, planes, boom, updatePlane, hideCockpits, idlePlanes, planeCam, setWaypoint, drawWorldMap, rocket,
    updateRocketSmoke, updateRocket, rocketCam, spaceCam, prewarmPlanets, updateSpaceFun, currentSpaceScene,
    updateSpace, spaceCamUpdate, updateSurface, surfaceCamUpdate, skidMesh, updateFun, STEP, findMark, updateGhost,
    keyName, pollPad, updateMore, RX, SR_CORK, RRUI, afFovAdd, ahGate, AIG, aiFovAdd } = L;
  provide({ frame });
  /* ================= the speedometer: a rev dial with the gear in the middle and a big 3-digit speed ================= */
  const GAUGE = { cv: null, g: null, rpm: 0, w: 0 };
  function drawSpeedo(speed, unit){
    if (SET.mph && unit === 'KM/H'){ speed *= 0.621371; unit = 'MPH'; }
    if (!GAUGE.cv){ GAUGE.cv = $('gauge'); if (!GAUGE.cv) return; GAUGE.g = GAUGE.cv.getContext('2d'); }
    const cv = GAUGE.cv, dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 230, H = cv.clientHeight || 200;
    if (cv.width !== Math.round(W * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const out = GAUGE.g; let g = out; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // revs and gear from the car's speed (or the plane's throttle)
    let rpm = 0, gear = 'N';
    if (game.inPlane){ rpm = 1 + Math.max(game.inPlane.thr, (game.inPlane.revP || 0) * 0.75) * 8.6; gear = game.inPlane.gear || (game.inPlane.rev > 0.05 ? 'R' : '✈'); }
    else if (game.onFoot || game.inSpace || game.inRocket){ rpm = Math.min(10, speed / 12); gear = game.onFoot ? '🚶' : '🚀'; }
    else if (game.player){
      const top = statsFor(game.player).max, f = clamp(Math.abs(speed) / top, 0, 1.2), vF = game.player.vx * Math.sin(game.player.h) + game.player.vz * Math.cos(game.player.h);
      const n = Math.min(6, Math.floor(f * 5.2) + 1);
      if (vF < -0.6){ gear = 'R'; rpm = 1.2 + Math.min(1, -vF / 12) * 4; }
      else if (Math.abs(speed) < 0.6 && !keys.gas){ gear = 'N'; rpm = 0.9; }
      else { gear = 'D'; GAUGE.n = n; rpm = 1.4 + 6.9 * ((f * 5.2) % 1) + (keys.gas ? 0.4 : 0); if (game.nosOn) rpm += 0.6; }
      if (AIG && AIG.ok){ gear = AIG.label; GAUGE.n = 0; rpm = AIG.r * 8.6; }   // group AI: the real gearbox (gear number, revs that drop on each upshift)
    }
    GAUGE.rpm += (Math.min(10.2, rpm) - GAUGE.rpm) * 0.25;
    const cx = W * 0.47, cy = H * 0.5, R = Math.min(W * 0.42, H * 0.46), a0 = Math.PI * 0.72, a1 = Math.PI * 2.04, ang = v => a0 + (a1 - a0) * clamp(v / 10, 0, 1);
    // the arc in dashes, red from 8 up. The arc, marks and numbers never change: painted once, then copied (again until the letters have loaded)
    const key = W + ',' + H + ',' + dpr; if (GAUGE.key !== key){
    const sc = document.createElement('canvas'); sc.width = cv.width; sc.height = cv.height; g = sc.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); GAUGE.still = sc; GAUGE.key = document.fonts.status === 'loaded' ? key : '';
    g.lineCap = 'butt';
    for (let i = 0; i < 10; i++){ for (let k = 0; k < 2; k++){ const s = ang(i + k * 0.5) + 0.02, e = ang(i + k * 0.5 + 0.5) - 0.02; g.beginPath(); g.arc(cx, cy, R, s, e); g.strokeStyle = i >= 8 ? '#e5484d' : 'rgba(205,205,215,.75)'; g.lineWidth = i >= 8 ? 4 : 3; g.stroke(); } }
    g.font = 'italic 600 ' + Math.round(R * 0.15) + 'px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i <= 10; i++){ const a = ang(i), c = Math.cos(a), s = Math.sin(a);
      g.beginPath(); g.moveTo(cx + c * (R - 1), cy + s * (R - 1)); g.lineTo(cx + c * (R - 9), cy + s * (R - 9)); g.strokeStyle = i >= 8 ? '#e5484d' : 'rgba(225,225,235,.85)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = i >= 8 ? '#e5484d' : 'rgba(200,200,210,.85)'; g.fillText(String(i), cx + c * (R - 21), cy + s * (R - 21)); }
    g = out; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(GAUGE.still, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    // the needle
    const na = ang(GAUGE.rpm), r0 = R * 0.3;
    g.beginPath(); g.moveTo(cx + Math.cos(na) * r0, cy + Math.sin(na) * r0); g.lineTo(cx + Math.cos(na) * (R - 6), cy + Math.sin(na) * (R - 6)); g.strokeStyle = '#f4f4f8'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
    // the gear in a green ring
    g.beginPath(); g.arc(cx, cy, R * 0.27, Math.PI * 0.75, Math.PI * 2.25); g.strokeStyle = 'rgba(160,160,170,.55)'; g.lineWidth = 2; g.stroke();
    const gc = gear === 'R' ? '#ff6b6b' : gear === 'N' ? '#ffd166' : '#7ef29a';
    g.beginPath(); g.arc(cx, cy, R * 0.2, 0, Math.PI * 2); g.strokeStyle = gc; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = gc; g.font = 'italic 700 ' + Math.round(R * 0.26) + 'px "Chakra Petch", sans-serif'; g.fillText(gear, cx, cy + 1);
    if (gear === 'D' && GAUGE.n){ g.font = '700 ' + Math.round(R * 0.11) + 'px "Chakra Petch", sans-serif'; g.fillText(String(GAUGE.n), cx + R * 0.2, cy + R * 0.2); }
    // unit and the big speed with grey leading zeros
    g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(200,200,210,.9)'; g.font = 'italic 600 ' + Math.round(R * 0.16) + 'px "Chakra Petch", sans-serif';
    g.fillText(unit, W - 4, cy + R * 0.42);
    const v = Math.max(0, Math.min(999, Math.round(Math.abs(speed)))), str = String(v).padStart(3, '0'), lead = str.match(/^0*/)[0].slice(0, v ? undefined : 2);
    g.font = 'italic 700 ' + Math.round(R * 0.62) + 'px Teko, "Chakra Petch", sans-serif';
    const full = g.measureText(str).width, x0 = W - 4 - full, y0 = H - 4;
    g.textAlign = 'left'; g.fillStyle = 'rgba(150,150,160,.7)'; g.fillText(lead, x0, y0); g.fillStyle = '#ffffff'; g.fillText(str.slice(lead.length), x0 + g.measureText(lead).width, y0);
  }


  game.curSpeed = 0;
  /* ---------- frame rate limit (Settings "FPS limit": Auto / 60 / 30) ----------
     Auto runs as fast as the screen, up to 120: on a 120 Hz screen the game steps and draws 120 times a second
     (STEP / 2 steps), on a 60 Hz screen 60. Phones start on 60 (cooler, longer battery); computers on Auto.
     The screen's speed is the raw requestAnimationFrame interval (measured even on frames that are skipped). If a
     120 Hz screen can't be kept up (frames slow down while aiming for 120), the game drops to 60 for 30 s, then tries again. */
  const FR = { cap: store.get('roadRiot.fpsCap') || (matchMedia('(pointer: coarse)').matches ? '60' : 'auto'), raw: STEP, fast: false, hz: 60, slowT: 0, downT: 0 };
  game.fpsCap = FR.cap; game.fpsHz = 60;
  function frameHz(d){
    if (d > 0.003 && d < 0.05) FR.raw = FR.raw * 0.94 + d * 0.06;   // skip odd frames (a time jump, a hidden tab)
    if (FR.downT > 0) FR.downT -= d;
    if (FR.cap === '30') return 30;
    if (FR.cap === '60') return 60;
    // a 120 Hz screen shows itself while the game runs at 60 (every other frame is skipped, so it's cheap)
    // (for a whole second, so one burst of quick frames can't switch it)
    FR.fastT = FR.hz === 60 && FR.raw < 1 / 100 ? (FR.fastT || 0) + d : 0;
    if (FR.fastT > 1) FR.fast = true;
    if (FR.hz === 60 && FR.raw > 1 / 75) FR.fast = false;
    // aiming for 120 but the frames come slower: the computer can't keep up, so 60 for a while
    if (FR.hz === 120){ FR.slowT = FR.raw > 1 / 90 ? FR.slowT + d : 0; if (FR.slowT > 1.5){ FR.slowT = 0; FR.downT = 30; } }
    return FR.fast && FR.downT <= 0 && !document.hidden ? 120 : 60;
  }
  {
    const sec = $('setSec');
    if (sec){
      const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'justify-content:flex-start;gap:8px';
      const b = document.createElement('button'); b.className = 'btn'; b.id = 'setFpsCap'; b.title = 'Auto: as smooth as your screen allows (up to 120 FPS on 120 Hz screens). 30 saves battery.';
      const lab = () => { b.textContent = 'FPS limit: ' + (FR.cap === 'auto' ? 'Auto (up to 120)' : FR.cap); };
      b.onclick = () => { FR.cap = { auto: '60', '60': '30', '30': 'auto' }[FR.cap] || 'auto'; store.set('roadRiot.fpsCap', FR.cap); game.fpsCap = FR.cap; FR.downT = 0; lab(); };
      row.append(b); sec.append(row); lab();
    }
  }
  function frame(now){
    requestAnimationFrame(frame);
    const d = Math.min(0.1, Math.max(0, (now - game.last) / 1000)); game.last = now;
    dyn.fd = dyn.fd ? dyn.fd * 0.92 + d * 0.08 : d;   // group T: smoothed real frame time
    pollPad(d);
    game.simAcc += d;
    const hz = frameHz(d), step = hz === 120 ? STEP / 2 : STEP;
    if (hz !== FR.hz){ FR.hz = game.fpsHz = hz; game.simAcc = Math.min(game.simAcc, step); }
    if (game.simAcc < (1 / hz) * 0.75) return;
    const n = clamp(Math.round(game.simAcc / step), 1, hz === 120 ? 8 : 4); game.simAcc = clamp(game.simAcc - n * step, -step * 0.5, step);
    adaptResolution(n * step);
    const tc = performance.now();
    for (let i = 0; i < n; i++) simFrame(step, i === n - 1);
    const c = performance.now() - tc; dyn.cpu = dyn.cpu ? dyn.cpu * 0.9 + c * 0.1 : c;   // the frame's own work in ms (adaptResolution: is the computer or the graphics chip the slow part?)
  }
  // group T: a parked car that has come to rest (no speed, on the ground, springs settled) is not worked out again every frame
  function parkedAsleep(p){
    const S = p.sus, still = Math.abs(p.vx) + Math.abs(p.vz) < 0.01 && !(p.vy > 0) && p.y <= (p.gy || 0) + 1e-4 && (!S || Math.abs(S.rv) + Math.abs(S.pv) + Math.abs(S.hv) + Math.abs(S.roll) + Math.abs(S.pitch) + Math.abs(S.heave) < 2e-4);
    if (!still || p.x !== p._zx || p.z !== p._zz || p.h !== p._zh){ p._zx = p.x; p._zz = p.z; p._zh = p.h; p._zn = 0; return false; }
    return ++p._zn > 20;
  }
  let tEngDt = 0, tEngR = 0, miniTick = 0; const _shF = new THREE.Vector3();
  function simFrame(realDt, draw){
    if (game.state !== 'play' || game.inPlane) game.tdCam = game.getaway = null;   // (a plane has its own camera, so such a shot would never end and the slow motion would stay)
    // planets are painted bit by bit before you reach space; on slow devices only when there is time to spare (group T)
    if (game.warmQ !== false && game.state === 'play' && !game.inSpace && draw && (game.inRocket || dyn.fd < 1 / 52)) prewarmPlanets(game.inRocket ? 8 : GFX_HIGH && !isTouch ? 2 : 1);
    const cine2 = !!(game.tdCam || game.getaway || game.inPlane && L.planeCrash.cine && game.state === 'play');
    document.body.classList.toggle('cinematic', cine2);
    if (game.state === 'play' && game.mode === 'free'){ game.playT += realDt; if (game.playT > 25) document.body.classList.add('quiet'); }
    game.timeScale += ((game.tdCam ? 0.22 : game.getaway ? 0.45 : game.planeSlow && game.state === 'play' ? 0.3 : game.slowmo && game.state === 'play' ? 0.3 : game.state === 'photo' ? 0.001 : game.state === 'replay' ? 0 : 1) - game.timeScale) * Math.min(1, realDt * (cine2 ? 14 : 8));
    const dt = realDt * game.timeScale; game.time += dt; game.gdt = dt;
    const playing = game.state === 'play';
    document.body.classList.toggle('playing', playing); document.body.classList.toggle('space', game.inSpace && !game.inSurface);
    if (isTouch) $('tbar').hidden = !(playing || game.state === 'map');
    updateEnv(dt);
    updateTraffic(dt);
    updateFun(dt, realDt);
    coinIM.visible = game.mode === 'free';
    if (coinIM.visible){ for (const c of coins){ _cm.compose(_cv.set(c.x, 1.6 + Math.sin(game.time * 3 + c.x) * 0.25, c.z), _cq.setFromAxisAngle(UP, game.time * 2.5 + c.i * 0.7), _cs); coinIM.setMatrixAt(c.i, _cm); } coinIM.instanceMatrix.needsUpdate = true; }
    for (const p of parked){ if (parkedAsleep(p)) continue; p.vx *= Math.exp(-2 * dt); p.vz *= Math.exp(-2 * dt); p.x += p.vx * dt; p.z += p.vz * dt; collideWorld(p); const g = p.gy || 0; if (p.y > g || p.vy > 0){ p.vy -= game.GRAV * dt; p.y = Math.max(g, p.y + p.vy * dt); } if (p.y < g) p.y = g; syncMesh(p, p.slopeP || 0); }
    garageSpot.beacon.userData.ring.rotation.z += dt;
    updateRocketSmoke(dt);
    updateBlaster(dt); updateNet(dt); updateMore(realDt, game.curSpeed);
    runHooks('frame', realDt, dt); if (game.state === 'play') runHooks('play', dt, game.curSpeed);

    if (playing && game.player){
      let speed = 0; game.nearMark = null; game.curSpeed = 0;
      if (game.inSurface) speed = updateSurface(dt);
      else if (game.inSpace){ speed = updateSpace(dt); if (game.inSpace && !game.inSurface) updateSpaceFun(dt); }
      else if (game.inRocket) speed = updateRocket(dt);
      else if (game.inPlane) speed = updatePlane(dt);
      else if (game.onFoot) updatePed(dt);
      else {
        speed = updatePlayerCar(dt);
        game.nearMark = game.mode === 'free' ? findMark(speed) : null; ST.dist += speed * dt; game.curSpeed = speed;
        setPrompt(RX.drag ? '' : game.nearMark ? keyName('use') + ' · ' + game.nearMark.label : game.mode === 'free' && speed < 8 && !game.loopRun ? keyName('use') + ' · Get out' : '');   // no prompt on the drag strip (group T)
      }
      const f = focus();
      // coins
      if (game.mode === 'free') for (const c of coins){ if (Math.abs(c.x - f.x) < 3 && Math.abs(c.z - f.z) < 3 && (f.y || 0) < 3){ addCash(200); ST.coins++; blip(1200, .12); setTimeout(() => blip(1600, .1), 60); placeCoin(c); } }
      if (game.mode === 'free'){
        updateMission(dt, speed); updateSprint(dt);
        if (!game.mission){ if (game.waypoint){ arrow.visible = true; arrowMat.color.setHex(0x5ef2ff); pointArrow(game.waypoint.x, game.waypoint.z); if (Math.hypot(f.x - game.waypoint.x, f.z - game.waypoint.z) < 70 && (f.y || 0) < 5){ banner('ARRIVED', game.waypoint.name, 'var(--cyan)'); setWaypoint(null); } } else arrow.visible = false; }
        updateHeat(dt, speed);

      }
      if (game.mode === 'race'){
        const frozen = game.race.state === 'countdown';
        if (frozen && game.race.hold){ if (ahGate(game.race, dt)) game.race.hold = false; }   // the lights wait until you're ready (group AH)
        else if (frozen){
          const prev = Math.ceil(game.race.count - 0.5); game.race.count -= dt; const n = Math.ceil(game.race.count - 0.5);
          if (n !== prev){ if (n > 0){ /* the start lights count down (group D) */ } else { banner('GO!', 'Follow the arrow · Shift for nitro', 'var(--cyan)'); blip(880, .3, 'triangle'); game.race.state = 'running'; } }
        } else if (game.race.state === 'running'){
          game.race.t += dt; $('raceTime').textContent = fmt(game.race.t); updateGhost(dt);
          if (game.raceNet) game.raceNet.prog = Math.round(progOf(game.race.cp, game.player.x, game.player.z));
          const [cx, cz] = game.ROUTE[game.race.cp];
          if (Math.hypot(game.player.x - cx, game.player.z - cz) < 13){ if (game.race.cp === game.ROUTE.length - 1) finishRace(); else { game.race.cp++; showCheckpoint(); blip(1000, .1, 'triangle'); } }
        }
        updateRivals(dt, frozen);
        if (game.race.state !== 'done'){ pointArrow(game.ROUTE[game.race.cp][0], game.ROUTE[game.race.cp][1]); cpRing.rotation.z = game.time * 0.6; const p = racePosition(); $('racePos').textContent = `${ord(p)} / ${game.rivals.length + 1}`; }
      }
      // headlight
      const hf = Math.sin(f.h), hc = Math.cos(f.h);
      const gud = !game.onFoot && !game.inPlane && game.player.mesh.userData; if (gud && gud.glow){ glowLight.color.setHex(gud.glow); glowLight.intensity = 1 + game.darkness * 2; glowLight.position.set(game.player.x, game.player.y + 0.3, game.player.z); } else glowLight.intensity = 0;
      headlight.intensity = game.onFoot || game.inPlane || game.inRocket ? 0 : game.darkness * 2.4 * (game.player.lampK == null ? 1 : game.player.lampK); headlight.position.set(f.x + hf * 2, 1.4 + (f.y || 0), f.z + hc * 2); headlight.target.position.set(f.x + hf * 30, 0, f.z + hc * 30);
      // camera
      let povNow = false;
      if (game.inSurface) surfaceCamUpdate(dt); else if (game.inSpace) spaceCamUpdate(dt); else if (game.inRocket) rocketCam(dt); else if (game.inPlane) planeCam(dt); else if ((game.tdCam || game.getaway || game.camShot) && cineCam(realDt)){ /* cinematic shot */ } else if (game.camMode === 3 && !game.onFoot && povCam(dt, speed)){ povNow = true; } else {
      // springy chase cam: swings toward the slide direction in drifts, pulls back at speed, rumbles smoothly and leans into turns
      const cfg = game.onFoot ? [6, 2.6, 3] : [[11, 4.6, 4], [6.5, 2.8, 6], [20, 9, 2], [6.5, 2.8, 6]][game.camMode];
      let aim = f.h;
      if (!game.onFoot && !game.loopRun && speed > 4){ const slip = wrapA(Math.atan2(game.player.vx, game.player.vz) - f.h); if (Math.abs(slip) < 1.4) aim = f.h + slip * 0.55; }
      game.camH += wrapA(aim - game.camH) * (1 - Math.exp(-(game.loopRun ? 20 : 5) * dt));
      const ch = Math.sin(game.camH + game.lookYaw), cc = Math.cos(game.camH + game.lookYaw), dist = cfg[0] * (game.onFoot ? 1 : 1 + Math.min(1, speed / 70) * 0.14);
      // the camera rides with the car (no lagging behind and catching up, which made it jerky at speed);
      // only the swing around the car, the distance and the height are smoothed
      game.camDist += (dist - game.camDist) * (1 - Math.exp(-3 * dt));
      // don't let the camera end up inside a building: pull in closer when a wall is behind the car
      game.camDist = Math.min(game.camDist, camClear(f.x, f.z, -ch, -cc, game.camDist, game.camY));
      const fy = (f.y || 0) * (game.loopRun ? 0.6 : 1), ky = 1 - Math.exp(-(game.loopRun ? 12 : 5) * dt);
      game.camY += (fy + cfg[1] - game.camY) * ky; game.camLookY += ((f.y || 0) + 1.4 - game.camLookY) * Math.min(1, ky * 1.6);
      if (Math.hypot(camPos.x - (f.x - ch * game.camDist), camPos.z - (f.z - cc * game.camDist)) > 40){ game.camY = fy + cfg[1]; game.camLookY = (f.y || 0) + 1.4; }
      camPos.set(f.x - ch * game.camDist, game.camY, f.z - cc * game.camDist);
      // corkscrew: the camera rides along the middle of the tube, so it never ends up outside it looking through the track (group T)
      if (game.loopRun && game.loopRun.sr && game.loopRun.sr.P.id === 'cork'){ camPos.x = SR_CORK.bx; camPos.y = game.camY = SR_CORK.R + 0.8; }
      if (hasGround(camPos.x, camPos.z)){ const gh = (inHillBox(camPos.x, camPos.z) ? hillH(camPos.x, camPos.z) : groundAt(camPos.x, camPos.z, camPos.y)) + 1.3; if (camPos.y < gh){ camPos.y = gh; game.camY = Math.max(game.camY, gh); } }
      camLook.set(f.x + Math.sin(f.h + game.lookYaw) * cfg[2], game.camLookY, f.z + Math.cos(f.h + game.lookYaw) * cfg[2]);
      camera.position.copy(camPos);
      const rumble = game.onFoot ? 0 : Math.min(1, speed / 75) * 0.035 + (game.nosOn ? 0.05 : 0), sh = (game.shake + rumble) * game.camShakeK;
      if (sh > 0){ camera.position.x += wobble(game.time * 23) * sh; camera.position.y += wobble(game.time * 19 + 7) * sh; game.shake = Math.max(0, game.shake - dt * 2.5); }
      camera.lookAt(camLook);
      game.camRoll += ((game.onFoot || game.loopRun ? 0 : -game.player.steerVis * Math.min(1, speed / 40) * 0.03) - game.camRoll) * Math.min(1, dt * 4);
      camera.rotateZ(game.camRoll);
      }
      if (!povNow) setPov(null); else glowLight.intensity = 0; // the underglow would light up the cabin
      const pmax = statsFor(game.player).max;
      const vPov = game.camMode === 3 && (game.inPlane || game.inRocket) && !game.inSpace; if (!vPov && !game.inSpace) hideCockpits(); idlePlanes(dt);
      if (!game.inRocket && rocket.mesh && !rocket.mesh.visible) rocket.mesh.visible = rocket.sign.visible = true;
      if (!game.inPlane) for (const p of planes){ p.mesh.visible = true; const c = p.mesh.userData.canopy; if (c && !c.visible) c.visible = true; }
      camera.near = vPov ? (game.inPlane && game.inPlane.acKind && game.inPlane.acKind !== 'liner' ? 0.05 : 0.5) :   /* the cockpit has its own near range, so far away things don't flicker */ povNow ? (game.player.mesh.userData.pov && game.player.mesh.userData.pov.cabin ? 0.5 : 0.2) : 0.5;
      camera.fov = vPov ? 72 : povNow ? clamp(2 * Math.atan(Math.tan((96 + Math.min(1, speed / pmax) * 10 + (game.nosOn ? 6 : 0)) * Math.PI / 360) / camera.aspect) * 180 / Math.PI, 50, 88) : game.inRocket ? 58 : game.inPlane ? game.inPlane.fovFix || 64 + Math.min(1, speed / 140) * 14 + (game.nosOn ? 6 : 0) + (game.inPlane.wide || 0) : game.onFoot ? 60 : 62 + (AIG ? aiFovAdd(speed, pmax, realDt) : Math.min(1, speed / pmax) * 16 + (game.nosOn ? 8 : 0)); camera.updateProjectionMatrix();   // group AI: eased, smoothed speed FOV
      if (!vPov) camera.fov = clamp(camera.fov + SET.fov + (game.inPlane && game.inPlane.fovFix ? 0 : afFovAdd()), 30, 120);   // the player's field-of-view setting (+ a wider view on an upright phone, group AF; a plane's fovFix (the window seat) is already widened)
      post.u.uSpeed.value = game.inSpace ? (game.warpOn ? (game.camMode === 3 ? 0.15 : 0.5) : clamp(speed / 900, 0, 0.35) * (game.camMode === 3 ? 0.3 : 1)) : game.inRocket ? clamp(rocket.vy / 260, 0, 0.5) * (vPov ? 0.25 : 1) : game.inPlane ? clamp((speed - 60) / 120, 0, 0.7) * (vPov ? 0.2 : 1) : game.onFoot ? 0 : (clamp((speed - 22) / 55, 0, 1) * 0.55 + (game.nosOn ? 0.45 : 0)) * (povNow ? 0.45 : 1);
      $('speed').textContent = game.inSurface ? Math.round(speed * 3.6) : game.inSpace || game.inRocket ? Math.round(speed) : game.onFoot ? Math.round(Math.hypot(game.ped.vx, game.ped.vz) * 3.6) : Math.round(speed * 3.6);
      $('speedFill').style.width = (game.inPlane ? Math.max(game.inPlane.thr, game.inPlane.revP || 0) * 100 : Math.min(100, speed / pmax * 100)) + '%';
      const su = game.inSurface ? `KM/H · GRAVITY ${Math.round(game.surf.P.g * 100)}% OF EARTH` : game.inSpace ? 'KM/S' + (game.warpOn ? ' · WARP' : '') : game.inRocket ? `M/S · ALT ${Math.round(rocket.y)} M` : game.inPlane && game.inPlane.unit ? game.inPlane.unit : game.inPlane ? `KM/H · ALT ${Math.round(game.inPlane.y)} M · ${game.inPlane.rev > 0.05 ? 'REVERSE' : `THROTTLE ${Math.round(game.inPlane.thr * 100)}%`}${game.inPlane.brk > 0.05 ? ' · AIR BRAKE' : ''}` : 'KM/H'; { const parts = su.split(' · '), rest = parts.slice(1).join(' · '); if ($('speedUnit').textContent !== rest) $('speedUnit').textContent = rest; if (draw) drawSpeedo(+$('speed').textContent || 0, parts[0]); }
      $('nosFill').style.width = (game.nos / nosCap() * 100) + '%';
      // group T: engine sound settings change smoothly anyway, so they are updated 30 times a second; the minimap too on Low
      tEngDt += dt; tEngR += realDt; if (tEngR >= 0.03){ updateEngineSound(tEngDt, speed); tEngDt = tEngR = 0; }
      if (draw && (GFX_HIGH && !isTouch || (++miniTick & 1))) drawMinimap();
    } else {
      post.u.uSpeed.value = 0;
      if (game.actx){ game.engGain.gain.setTargetAtTime(0, game.actx.currentTime, .1); if (ES.scG) ES.scG.gain.setTargetAtTime(0, game.actx.currentTime, .1); game.sirenGain.gain.setTargetAtTime(0, game.actx.currentTime, .1); }
      if (!game.mode && !L.aaRpFocus){
        const a = game.time * 0.05; camera.position.set(-120 + Math.sin(a) * 260, 70, Math.cos(a) * 260); camera.lookAt(-500, 60, -100);
        camera.fov = 60; camera.updateProjectionMatrix(); headlight.intensity = 0;
      }
    }
    if (game.boomT > 0){ game.boomT -= dt; const t = 1 - game.boomT / 1.2; boom.scale.setScalar(2 + t * 22); boom.material.opacity = Math.max(0, 1 - t) * 0.9; }
    for (const I of ISLANDS){ if (I.beam) I.beam.rotation.y = game.time * 0.9; if (I.fallTex) I.fallTex.offset.y = game.time * 1.2; }
    for (const I of ISLANDS) if (I.smoke) I.smoke.forEach((sm, k) => { const y = (sm.userData.base + game.time * 6) % 176; sm.position.y = 245 + y; sm.material.opacity = 0.5 * (1 - y / 176); });
    if (game.state === 'map' && draw) drawWorldMap();
    bqTick(realDt); toastTick(realDt);   // the one-at-a-time message queue (group AG; real time, so slow motion doesn't keep a message up)
    if (!draw) return;
    const sf = L.aaRpFocus || focus() || { x: -300, z: -100 };   // group AA: a replay's shadows follow the replayed car
    // group T: the shadow area sits a little ahead of the camera: nothing behind it is seen, so fewer things need a shadow
    camera.getWorldDirection(_shF); const shK = game.state === 'play' && !game.inPlane ? (GFX_HIGH ? 20 : 12) : 0, shx = sf.x + _shF.x * shK, shz = sf.z + _shF.z * shK;
    sun.position.set(shx + sunDir.x * 150, Math.max(0.35, sunDir.y) * 150, shz + sunDir.z * 150); sun.target.position.set(shx, 0, shz);
    if (RRUI.draw()){ /* group U: the menu has its own little scene (your car speeding away in a dust cloud) */ }
    else if (game.state === 'garage' || game.state === 'character'){
      const a = game.time * 0.3, W = innerWidth, Hh = innerHeight, ch = game.state === 'character';
      if (ch && game.showPerson){ animPerson(game.showPerson, game.time * 2, 0.15, (game.time % 6) < 1.4); game.showPerson.rotation.y = Math.sin(game.time * 0.5) * 0.6; }
      const sk = (!ch && game.showCar && game.showCar.userData.showK) || 1;   // tall or long cars: step back so they fit
      if (ch) showCam.position.set(0, 1.3, W < Hh ? 10 : 8); else showCam.position.set(Math.sin(a) * 10 * sk, 2.2 * sk, Math.cos(a) * 10 * sk); showCam.aspect = W / Hh; showCam.setViewOffset(W, Hh, 0, Hh * (ch && W < Hh ? 0.17 : 0.28), W, Hh); showCam.lookAt(0, ch ? 1.07 : 0.6 * sk, 0); showCam.updateProjectionMatrix();
      if (game.showCar){ const ws = game.showCar.userData.wheels; ws.forEach(wh => { if (wh.front) wh.pivot.rotation.y = Math.sin(game.time * 0.7) * 0.35; }); }
      post.u.uSpeed.value = 0; post.u.uBloom.value = floatRT ? 0.45 : 0.3;
      post.u.uHeatK.value = 0; post.render(showScene, showCam, 2.4);
    } else {
      post.u.uBloom.value = (floatRT ? 1 : 0.55) * lerp(0.6, 1.15, game.darkness);
      post.u.uHeatK.value = 0;
      if (!game.inSpace || game.inSurface || game.state !== 'play') $('lock').hidden = true;
      if (game.inSurface){ post.u.uLift.value.set(0.01, 0, 0.02); post.u.uBloom.value = floatRT ? 0.9 : 0.5; post.render(game.surf.scene, spaceCam, 1.3); }
      else if (game.inSpace){ post.u.uLift.value.set(0, 0, 0.01); post.u.uBloom.value = floatRT ? 1.1 : 0.6; post.render(currentSpaceScene(), spaceCam, 1.0); }
      else {
        updateLOD(); updateFade();
        // group T: work out every matrix once for both the road reflection and the main picture, and skip what the fog hides
        CULL.skipHidden = true; scene.updateMatrixWorld(); CULL.skipHidden = false; scene.matrixWorldAutoUpdate = false;
        try {
          refl.update(camera, game.wetness); applyHeatHaze(camera);
          CULL.from(camera, fog.far, (GFX_HIGH ? 2.5 : 4) / Math.max(0.5, dyn.detail), renderer.domElement.height);
          post.render(scene, camera, lerp(1.7, 1.0, game.darkness));
        } finally { CULL.off(); scene.matrixWorldAutoUpdate = true; }
      }
    }
  }
  // Big instanced sets (palms, trees, building details) are one object each, so three.js could only draw all of them or none:
  // every palm in the world went through the shadow pass every frame. Split each set into 160 m map squares that share the
  // same geometry buffers, so squares out of view (or outside the shadow area) are skipped.
  {
    const C = 160, M = new THREE.Matrix4(), T = new THREE.Matrix4(), P = new THREE.Vector3();
    const share = (g, sphere) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); if (g.index) n.setIndex(g.index); n.boundingSphere = sphere; return n; };
    for (const im of scene.children.filter(o => o.isInstancedMesh && o !== skidMesh && !o.userData.dynamic && o.count > 24)){
      // sparse sets get bigger squares: a square with only one or two things in it is a whole draw call for almost nothing
      let cells;
      for (let c = im.userData.cell || C; c <= C * 8; c *= 2){
        cells = new Map();
        for (let i = 0; i < im.count; i++){ im.getMatrixAt(i, M); P.setFromMatrixPosition(M); const key = Math.floor(P.x / c) + ',' + Math.floor(P.z / c); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(i); }
        if (im.count / cells.size >= 16) break;
      }
      if (cells.size < 2) continue;
      if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
      const gr = im.geometry.boundingSphere.radius + im.geometry.boundingSphere.center.length();
      for (const idx of cells.values()){
        const c = new THREE.Vector3(); for (const i of idx){ im.getMatrixAt(i, M); c.add(P.setFromMatrixPosition(M)); } c.divideScalar(idx.length);
        let r = 0; for (const i of idx){ im.getMatrixAt(i, M); r = Math.max(r, P.setFromMatrixPosition(M).distanceTo(c) + gr * M.getMaxScaleOnAxis()); }
        const part = new THREE.InstancedMesh(share(im.geometry, new THREE.Sphere(new THREE.Vector3(), r)), im.material, idx.length);
        part.position.copy(c); T.makeTranslation(-c.x, -c.y, -c.z);
        idx.forEach((i, k) => { im.getMatrixAt(i, M); part.setMatrixAt(k, M.premultiply(T)); });
        if (im.instanceColor){ const a = im.instanceColor.array, col = new THREE.Color(); idx.forEach((i, k) => part.setColorAt(k, col.setRGB(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]))); }
        part.castShadow = im.castShadow; part.receiveShadow = im.receiveShadow; part.renderOrder = im.renderOrder; part.frustumCulled = true;
        // group T: on Low graphics and phones, big sets without their own distance (trees, palms...) stop at 400-520 m
        const lowD = !GFX_HIGH || isTouch ? (im.geometry.attributes.position.count > 600 ? 400 : 520) : 0;
        scene.add(part); if (im.userData.maxD) fadeParts.push({ o: part, maxD: im.userData.maxD + r }); else if (lowD) fadeParts.push({ o: part, maxD: lowD + r, air: true });
      }
      scene.remove(im);
    }
  }
  // build three police cars and a SWAT truck now (parked in the pools) and compile every shader before the first frame,
  // so the first chase or roadblock doesn't freeze the game for a moment
  {
    const pre = [makeCar(COP, 0, 'police'), makeCar(COP, 0, 'police'), makeCar(COP, 0, 'police'), makeCar(SWAT, 0x1d2240, 'police')];
    pre.forEach((m, i) => m.position.set(i * 8, 0, -40));
    try { camera.position.set(0, 30, 0); camera.lookAt(0, 0, -40); renderer.compile(scene, camera); } catch(e){}
    pre.forEach((m, i) => { m.visible = false; (i === 3 ? swatPool : policePool).push(m); });
  }
}
