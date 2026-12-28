// @ts-nocheck — converted from src/legacy/600-AH-fair-race-starts.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, ST, fmtR, game, gameEvent, keys, lerp, onHook, raw, store, wrap } from '@core';

/** boots exactly where src/legacy/600-AH-fair-race-starts.js used to run (src/modules/index.ts) */
export const slot = '600-AH-fair-race-starts';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    AHP: any;
    readonly AHC: any;
    ahCoolStep: any;
    ahCoolLabel: any;
    ahRedFine: any;
    ahBusted: any;
    ahGate: any;
    ahGridDims: any;
    ahGridCam: any;
    ahRaceOn: any;
  }
}

export function init(): void {
  const { scene, camera, CARS, seenByCam, placeTraffic, focus, peds, removePolice, chase, chasePay, endMission, cine,
    RIVALS, isTouch, blip, banner, addCash, setHeat, dispatchMsg, setPrompt, inBuilding, placePlayer, netRemotes,
    DIFFS, TRACKS, openRacePick, keyName, addXP, PH, slNote, CROWD, RX, RLY } = LG;
  provide({ AHP, get AHC(){ return AHC; }, ahCoolStep, ahCoolLabel, ahRedFine, ahBusted, ahGate, ahGridDims,
    ahGridCam, ahRaceOn });
  // ---
  /*@@JS_AH@@*/
  /* ===== group AH: fair race starts (a grid sized for the biggest car, an intro on the grid, the lights wait for you),
     empty roads while you race, a see-through chase camera, police by difficulty (they search where they last saw you,
     stars cool down one at a time, roadblocks on your road, busted = pay the fine or talk your way out), a tidier race picker ===== */
  // ---- police by difficulty: Easy is how it always was; Normal and Hard look harder, search longer and call more cars ----
  const AH_POL = {
    easy:   { seeR: 95,  closeR: 28, keep: 0,   need: 1,   r0: 70,  grow: 4,   drift: 0, fan: false, units: 0, vmax: 0, acc: 1,    pred: 0.5, spikeAt: 4, blockAt: 4, blockT: 20, heliS: 38, heliR: 11, cool: 0, redStar: false },
    normal: { seeR: 130, closeR: 40, keep: 2.5, need: 1.5, r0: 85,  grow: 3.2, drift: 3, fan: true,  units: 1, vmax: 3, acc: 1.08, pred: 0.8, spikeAt: 4, blockAt: 3, blockT: 24, heliS: 55, heliR: 14, cool: 5, redStar: true },
    hard:   { seeR: 165, closeR: 50, keep: 4,   need: 2.1, r0: 100, grow: 2.6, drift: 6, fan: true,  units: 2, vmax: 8, acc: 1.18, pred: 1.2, spikeAt: 3, blockAt: 3, blockT: 15, heliS: 72, heliR: 18, cool: 8, redStar: true },
  };
  function AHP(){ return AH_POL[game.raceCfg.diff] || AH_POL.normal; }
  // stars cool down one at a time while the police can't find you (the top star blinks); the last one ends the chase
  const AHC = { t: 0, peak: 0, blinkI: -1 };
  function ahBlink(i){
    if (AHC.blinkI === i) return; AHC.blinkI = i;
    document.querySelectorAll('#stars span').forEach((s, k) => s.classList.toggle('ahBlink', k === i));
  }
  const coolOf = AP => LG.planeChase.active ? 3 : AP.cool;   // after a plane you left the stars go faster
  function ahCoolStep(escaped, dt, AP, need){
    AHC.peak = Math.max(AHC.peak, game.heat);
    if (!escaped){ AHC.t = 0; ahBlink(-1); return false; }
    const cool = coolOf(AP); if (!cool) return true;
    AHC.t += dt; ahBlink(game.heat - 1);
    if (AHC.t < cool) return false;
    AHC.t = 0; if (game.heat <= 1){ ahBlink(-1); return true; }
    chase.bounty += 1000 + Math.round(chase.t) * 20;   // dropping a star doesn't cost you the bounty you've earned
    setHeat(game.heat - 1); game.evadeT = need; ahBlink(-1);
    // fewer cars chase a lower star: the ones furthest away (and off screen) go back to the station
    const f = focus(), want = Math.min(1 + Math.floor(game.heat * 1.1) + AP.units, 6 + AP.units);
    game.police.slice().sort((a, b) => Math.hypot(b.x - f.x, b.z - f.z) - Math.hypot(a.x - f.x, a.z - f.z)).forEach(p => { if (game.police.length > want && !seenByCam(p.x, p.z)) removePolice(p); });
    dispatchMsg(game.heat >= 2 ? 'No sign of them. Some units, go back on patrol' : 'Nearly lost them. Last units, keep looking!'); blip(520, .12, 'triangle');
    return false;
  }
  function ahCoolLabel(AP){ const s = Math.max(1, Math.ceil(coolOf(AP) - AHC.t)); return game.heat > 1 ? `STAY HIDDEN · ★ DROPS IN ${s}` : `STAY HIDDEN · FREE IN ${s}`; }
  // a fine for a red light (Easy: just the fine; Normal / Hard: a fine and a star)
  const AH_RED_FINE = 500;
  function ahRedFine(){
    const f = game.infMoney ? 0 : Math.min(game.cash, AH_RED_FINE); if (f) addCash(-f); ST.redFines = (ST.redFines || 0) + 1;
    if (!AHP().redStar){ banner('RED LIGHT!', `A traffic cop saw you · fine ${fmtR(AH_RED_FINE)}`, 'var(--gold)'); slNote(`🚦 RED LIGHT · FINE ${fmtR(AH_RED_FINE)}`, 'var(--gold)'); }
    else setTimeout(() => { if ($('bannerMain').textContent === 'JUMPED A RED LIGHT!') $('bannerSub').textContent = `The police saw you · fine ${fmtR(AH_RED_FINE)}`; }, 0);
  }
  onHook('frame', () => { if (game.heat <= 0 && (AHC.peak || AHC.blinkI >= 0)){ AHC.peak = 0; AHC.t = 0; ahBlink(-1); } });

  // ---- busted: pay the fine, or talk your way out with a road-safety question (no bribes) ----
  const AH_Q = [
    ['The traffic light turns RED. What do you do?', 'Stop at the line', 'Go faster', 'Honk and go'],
    ['The light is AMBER (yellow). It means…', 'Get ready to stop', 'Speed up', 'Park here'],
    ['Where should people cross the road?', 'At the zebra crossing', 'Anywhere they like', 'On a bend'],
    ['An ambulance comes with its siren on. You…', 'Move aside and let it pass', 'Race it', 'Stop in its way'],
    ['What keeps your head safe on a scooter?', 'A helmet', 'A cap', 'Sunglasses'],
    ['Before you drive off, you put on…', 'Your seat belt', 'The radio', 'Your sunglasses'],
    ['Near a school you drive…', 'Slowly and carefully', 'As fast as you can', 'On the pavement'],
    ['Can you play on your phone while driving?', 'No, eyes on the road', 'Yes, for selfies', 'Only on bends'],
    ['A ball rolls into the road. What might come next?', 'A child running after it', 'Nothing', 'A bus'],
    ['How many people fit in one seat belt?', 'One', 'Two', 'Three'],
  ];
  const AHB = { on: false, stars: 0, fine: 0, plane: false };
  function ahBusted(){
    if (AHB.on) return;
    const st = game.heat, fine = game.infMoney ? 0 : Math.min(game.cash, 500 * st);
    Object.assign(AHB, { on: true, stars: st, fine, plane: LG.planeChase.active }); game.bustT = 0;
    for (const k in keys) keys[k] = false; if (typeof raw !== 'undefined') for (const k in raw) raw[k] = false;
    if (game.player){ game.player.vx = game.player.vz = 0; }
    game.state = 'ahbust'; $('touch').hidden = true; setPrompt('');
    $('ahBustTx').textContent = `“${AHB.plane ? 'Pilot licence, please! We will take the plane back now.' : `Licence, please! That was a ${st}-star chase.`}” Pay the fine, or try to talk your way out.`;
    $('ahBustPay').textContent = fine ? `Pay the fine · ${fmtR(fine)}` : 'Say sorry and go';
    $('ahBustQ').hidden = true; $('ahBustBtns').hidden = false; $('ahBustDone').hidden = true; $('ahBust').hidden = false;
    blip(200, .5, 'sawtooth');
  }
  function ahBustEnd(fine, msg){
    const had = chasePay(), st = AHB.stars; AHB.on = false;
    if (fine) addCash(-fine);
    setHeat(0); game.bustT = 0; if (game.mission) endMission(false, 'Busted');
    dispatchMsg('Suspect in custody. Good work, team', true);
    gameEvent('busted', { stars: st, fine });
    banner('BUSTED', msg + (AHB.plane ? ' · the plane is back with its crew' : ` · ${fmtR(had)} bounty lost`), 'var(--pink)');
  }
  function ahBustClose(){ $('ahBust').hidden = true; if (game.state === 'ahbust'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  $('ahBustPay').onclick = () => { const f = AHB.fine; ahBustEnd(f, f ? `Fine paid: ${fmtR(f)}` : 'Let off with a warning'); ahBustClose(); };
  $('ahBustTalk').onclick = () => {
    const Q = AH_Q[Math.floor(Math.random() * AH_Q.length)], right = Q[1], opts = Q.slice(1).sort(() => Math.random() - 0.5);
    $('ahBustQq').textContent = Q[0];
    $('ahBustTx').textContent = '“Answer this one right and you can go.”';
    const box = $('ahBustA'); box.textContent = '';
    for (const o of opts){ const b = document.createElement('button'); b.className = 'btn'; b.textContent = o; box.append(b);
      b.onclick = () => {
        if (!AHB.on) return;
        const ok = o === right, big = game.infMoney ? 0 : Math.min(game.cash, 750 * AHB.stars);
        box.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === right) x.classList.add('primary'); });
        if (ok){ $('ahBustTx').textContent = '“Good answer! You know the rules. Off you go, and drive safely!”'; ahBustEnd(0, 'Talked your way out · no fine'); addXP(40, 'Road-safety answer'); blip(880, .2, 'triangle'); }
        else { $('ahBustTx').textContent = `“Not quite. The answer is: ${right}.” Bigger fine: ${fmtR(big)}.`; ahBustEnd(big, `Wrong answer · fine ${fmtR(big)}`); blip(220, .3, 'square'); }
        $('ahBustDone').hidden = false; $('ahBustOk').focus();
      }; }
    $('ahBustBtns').hidden = true; $('ahBustQ').hidden = false;
  };
  $('ahBustOk').onclick = ahBustClose;
  onHook('start', () => { AHB.on = false; $('ahBust').hidden = true; });   // (or nobody could ever stop you again)

  // ---- the lights (and every other race start) wait for you: game in front, no menu or panel open, then GAS ----
  const AHG = { ovT: -1, ov: false, el: $('ahReady'), txt: '', seen: 0 };
  function ahOverlay(){
    const now = performance.now(); if (now - AHG.ovT < 100) return AHG.ov; AHG.ovT = now;
    let o = PH.open || !$('menu').hidden; if (!o) for (const el of document.querySelectorAll('.overlay')) if (!el.hidden && el.offsetWidth){ o = true; break; }
    return (AHG.ov = o);
  }
  const ahFocus = () => !document.hasFocus || document.hasFocus() || !!window.__rr;   // (test pages pump frames by hand)
  function ahReady(){ return game.state === 'play' && !cine.active && !ahOverlay() && ahFocus(); }
  function ahWait(t, quiet){ AHG.seen = performance.now(); if (t !== AHG.txt || !!quiet !== !!AHG.quiet){ AHG.txt = t; AHG.quiet = !!quiet; AHG.el.textContent = t; AHG.el.hidden = !t || !!quiet; } }
  function ahGate(o, dt){
    const G = o.ahG || (o.ahG = { t: 0, intro: o === game.race ? 2.6 : 0.9, wait: 0 });
    if (G.go) return true;   // already started
    if (!ahReady()){ G.t = Math.min(G.t, G.intro * 0.5); ahWait(game.state === 'play' && !ahFocus() ? 'Click the game, then press ' + keyName('gas') : ''); return false; }
    G.t += dt; if (G.t < G.intro) return false;
    G.wait += dt;
    ahWait(`Press ${keyName('gas')} when you're ready`, o === game.race);   // (in a street race the start lights say it)
    // GAS starts it; if you just sit there with the game in front of you, it starts on its own after a few seconds
    if (keys.gas || (G.wait > 6 && $('tut').hidden)){ G.go = true; if (o === game.race) o.ahG = null; ahWait(''); blip(660, .1, 'triangle'); return true; }
    return false;
  }
  onHook('frame', () => { if (AHG.txt && performance.now() - AHG.seen > 250) ahWait(''); });
  // the start lights say it too
  onHook('play', () => { if (game.mode === 'race' && game.race.state === 'countdown' && game.race.hold){ const t = AHG.txt || 'Get ready…'; if ($('slTxt').textContent !== t) $('slTxt').textContent = t; } });

  // ---- the grid: gaps sized for the biggest car racing ----
  function ahGridDims(){
    let w = 2, l = 4.6;
    const add = s => { if (!s || !s.size) return; const k = s.monster ? 1.15 : 1; w = Math.max(w, s.size[0] * k + 0.2); l = Math.max(l, s.size[2] * k); };
    add(game.player && game.player.spec); add(CARS.find(c => c.id === game.save.current));
    for (const [, id] of RIVALS) add(CARS.find(c => c.id === id));
    try { const g = JSON.parse(store.get('roadRiot.ghost.' + game.raceCfg.track) || 'null'); if (g) add(CARS.find(c => c.id === g.car)); } catch(e){}
    return { w, l };
  }
  // the intro: the camera starts in front of the grid and swings round behind your car
  function ahGridCam(){
    let t = 0; const D = 2.6, side = Math.random() < 0.5 ? -1 : 1;
    const fn = realDt => {
      t += Math.min(realDt, 0.05);
      if (game.mode !== 'race' || game.race.state !== 'countdown' || !game.player || game.onFoot){ if (game.camShot === fn) game.camShot = null; return false; }
      const k = Math.min(1, t / D), e = k * k * (3 - 2 * k), h = game.race.h, fx = Math.sin(h), fz = Math.cos(h), y0 = game.player.y || 0;
      let gx = 0, gz = 0; for (const g of game.race.grid){ gx += g[0]; gz += g[1]; } gx /= game.race.grid.length; gz /= game.race.grid.length;
      const a = h + side * lerp(0.45, Math.PI, e);
      let r = lerp(24, 11, e); while (r > 6 && inBuilding(game.player.x + Math.sin(a) * r, game.player.z + Math.cos(a) * r, y0 + 4)) r -= 1;
      camera.position.set(game.player.x + Math.sin(a) * r, y0 + lerp(7.5, 4.6, e), game.player.z + Math.cos(a) * r);
      camera.lookAt(lerp(gx, game.player.x + fx * 4, e), y0 + lerp(1, 1.4, e), lerp(gz, game.player.z + fz * 4, e));
      if (k >= 1){ if (game.camShot === fn) game.camShot = null; game.camH = h; return false; }
      return true;
    };
    return fn;
  }
  // online races: everyone takes their own grid slot (the host the front one), never all on the same spot
  function ahNetSlot(){
    if (!game.race.online || !game.raceNet) return;
    const taken = new Set(); let clash = false;
    for (const R of netRemotes.values()){ const q = R.race; if (!q || q.id !== game.race.online || q.slot === undefined) continue; taken.add(q.slot); if (q.slot === game.raceNet.slot && String(R.name || '') < game.netName) clash = true; }
    if (game.raceNet.slot === undefined){ let s = game.raceNet.host ? 0 : 1 + [...game.netName].reduce((a, c) => a + c.charCodeAt(0), 0) % 5; while (taken.has(s) && taken.size < 6) s = (s + 1) % 6; game.raceNet.slot = s; }
    else if (clash){ let s = game.raceNet.slot; while (taken.has(s) && taken.size < 6) s = (s + 1) % 6; game.raceNet.slot = s; }
    else return;
    const g = game.race.grid[game.raceNet.slot]; if (g) placePlayer(g[0], g[1], game.race.h);
  }
  onHook('start', () => {
    if (game.mode !== 'race') return;
    game.camShot = ahGridCam();
    if (game.race.online) ahNetSlot();
  });
  onHook('frame', () => { if (game.mode === 'race' && game.race.online && game.race.state === 'countdown' && game.state === 'play') ahNetSlot(); });

  // ---- no traffic while you race: ordinary cars, the crowd cars, buses, share-autos and people on crossings step aside ----
  function ahRaceOn(){ return (game.mode === 'race' && game.race.state !== 'off') || !!RLY.run || !!RX.drag || !!(game.mission && game.mission.rv && (game.mission.cy || game.mission.type === 'srMeet')); }
  const AHT = { on: false, tr: [], cr: [] };
  function ahClearStep(){
    if (ahRaceOn()){
      AHT.on = true;
      if (game.traffic.length) AHT.tr.push(...game.traffic.splice(0));
      if (CROWD.cars.length) AHT.cr.push(...CROWD.cars.splice(0));
      for (const t of AHT.tr) if (t.mesh.visible) t.mesh.visible = false;
      for (const p of peds) if (p.on && p.abX){ p.on = false; p.abX = null; p.m.visible = false; }
    } else if (AHT.on){
      AHT.on = false; const f = focus();
      for (const t of AHT.tr){ t.hit = 0; t.mesh.visible = true; game.traffic.push(t); if (f) placeTraffic(t, f); }
      AHT.tr.length = 0;
      const cap = Math.max(0, CROWD.LEVELS[CROWD.level] - game.traffic.length);
      for (const k of AHT.cr) if (CROWD.cars.length < cap) CROWD.cars.push(k);
      if (CROWD.cars.length > cap) CROWD.cars.length = cap;
      AHT.cr.length = 0;
    }
  }
  onHook('frame', ahClearStep);

  // ---- see-through camera: whatever stands between the chase camera and your car (trees, awnings, poles, signs, festival
  // props, hoardings, shop fronts...) is dithered away inside a thin tube from the camera to the car. A few sums per pixel
  // in the built-in materials; the road and the ground under your car are never cut, and shadows stay. ----
  const AHO = { a: new Float32Array(4), b: new Float32Array(4), c: new Float32Array(4), k: 0, last: 0, on: true };
  {
    const V = '{ vec4 ahP = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nahP = instanceMatrix * ahP;\n#endif\nvAhW = ( modelMatrix * ahP ).xyz; }\n';
    const F = 'if ( ahOccA.w > 0.001 ) { vec3 ahD = ahOccB.xyz - ahOccA.xyz; float ahT = dot( vAhW - ahOccA.xyz, ahD ) / max( dot( ahD, ahD ), 1e-4 );\n'
      + ' if ( ahT > 0.0 && ahT < ahOccC.x && vAhW.y > ahOccB.w ) { float ahR = mix( ahOccC.y, ahOccC.z, ahT / ahOccC.x ); float ahE = length( vAhW - ahOccA.xyz - ahD * ahT ) / ahR;\n'
      + '  float ahKeep = mix( 1.0, smoothstep( 0.5, 1.0, ahE ), ahOccA.w ); float ahN = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );\n'
      + '  if ( ahN > ahKeep ) discard; } }\n';
    for (const id of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap']){
      const S = THREE.ShaderLib[id]; if (!S || S.vertexShader.indexOf('#include <fog_vertex>') < 0 || S.fragmentShader.indexOf('#include <clipping_planes_fragment>') < 0) continue;
      S.uniforms.ahOccA = { value: AHO.a }; S.uniforms.ahOccB = { value: AHO.b }; S.uniforms.ahOccC = { value: AHO.c };
      S.vertexShader = 'varying vec3 vAhW;\n' + S.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n' + V);
      S.fragmentShader = 'varying vec3 vAhW;\nuniform vec4 ahOccA;\nuniform vec4 ahOccB;\nuniform vec4 ahOccC;\n' + S.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + F);
    }
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function(r, sc, cam, rt){
      if (prev) prev.call(this, r, sc, cam, rt);
      if (cam !== camera){ AHO.a[3] = 0; return; }
      const now = performance.now(), dt = Math.min(0.1, (now - AHO.last) / 1000); AHO.last = now;
      const f = game.player && focus(), want = AHO.on && f && game.state === 'play' && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && !game.camShot && !game.tdCam && !game.getaway && game.camMode !== 3;
      AHO.k += ((want ? 1 : 0) - AHO.k) * Math.min(1, dt * 6); if (AHO.k < 0.01 || !f){ AHO.a[3] = 0; return; }
      const cp = camera.position, fy = (f.y || 0), ty = fy + (game.onFoot ? 1.0 : 1.1), L = Math.hypot(f.x - cp.x, ty - cp.y, f.z - cp.z);
      if (L < 4){ AHO.a[3] = 0; return; }
      AHO.a[0] = cp.x; AHO.a[1] = cp.y; AHO.a[2] = cp.z; AHO.a[3] = AHO.k;
      AHO.b[0] = f.x; AHO.b[1] = ty; AHO.b[2] = f.z; AHO.b[3] = fy + 0.3;   // nothing below your wheels is cut (road, kerbs, ground)
      AHO.c[0] = Math.max(0, (L - (game.onFoot ? 1.2 : 3.1)) / L); AHO.c[1] = game.onFoot ? 1.2 : 1.9; AHO.c[2] = game.onFoot ? 0.8 : 1.35;
    };
  }

  // ---- the race picker: one track is always picked (the last one you raced), Race! works straight away ----
  {
    wrap('openRacePick', _orp => function(){
      if (!TRACKS.some(t => t.id === game.raceCfg.track)) game.raceCfg.track = (TRACKS.find(t => t.id === store.get('roadRiot.track')) || TRACKS[0]).id;
      _orp();
      const box = $('rpTracks'), btns = [...box.querySelectorAll('.mode')];
      if (btns.length && !btns.some(b => b.classList.contains('on'))) btns[0].classList.add('on');
      btns.forEach(b => { if (!b.querySelector('.ahSel')){ const s = document.createElement('i'); s.className = 'ahSel'; s.textContent = '✓ Picked'; b.append(s); } });
      $('rpGo').disabled = false; $('rpGo').textContent = 'Race! · ' + ((TRACKS.find(t => t.id === game.raceCfg.track) || {}).name || '');
      const lab = $('rpDiff') && $('rpDiff').querySelector('.rpLab'); if (lab) lab.textContent = 'Difficulty';
      ahDiffLabel();
      setTimeout(() => { if (!$('racePick').hidden) $('rpGo').focus({ preventScroll: true }); }, 0);
    });
    $('mRace').onclick = () => openRacePick();
    const _go = $('rpGo').onclick; $('rpGo').onclick = () => { store.set('roadRiot.track', game.raceCfg.track); _go(); };
  }
  // ---- Options: one difficulty for rival racers and the police ----
  function ahDiffLabel(){ const b = $('ahDiffBtn'); if (b) b.textContent = 'Difficulty: ' + (DIFFS[game.raceCfg.diff] || DIFFS.normal).name; }
  { const b = $('ahDiffBtn'); if (b){ b.onclick = () => { const O = ['easy', 'normal', 'hard']; game.raceCfg.diff = O[(O.indexOf(game.raceCfg.diff) + 1) % 3]; store.set('roadRiot.diff', game.raceCfg.diff); ahDiffLabel(); blip(660, .05, 'triangle'); }; ahDiffLabel(); } }
}
