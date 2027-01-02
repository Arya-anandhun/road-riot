// The smoke test steps (ported from .claude/devtools/smoke.js, same order and same code).
// Each step runs in the page (tests/smoke.spec.ts calls page.evaluate on it) and returns a JSON value that is printed and
// saved to test-results/smoke-results.json. Helpers in the page (test builds only): __rr(), __ev(code), __pump(n), __resume().
// To add a step: add an async function before the last one (the last one reports the errors the page saw).
/* eslint-disable */
export default [
  async () => {
    localStorage.setItem('roadRiot.introSeen', '1'); document.getElementById('intro').hidden = true; window.__errs = []; addEventListener('error', e => __errs.push(String(e.message))); return 'ready';
  },
  async () => {
    const out = {}; const run = (id, n) => { __rr().openMenu(); document.getElementById(id).click(); };
    run('mFree'); return 'free';
  },
  async () => {
    const R = __rr(); for (let i = 0; i < 240; i++){ R.keys.gas = i % 100 < 70; __pump(1); } R.keys.gas = false; return ['free', R.state, document.getElementById('speed').textContent];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mRace').click(); document.getElementById('rpGo').click(); __pump(200); __rr().keys.gas = true; __pump(2); __rr().keys.gas = false; __pump(300); return ['race', __rr().race.state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mPark').click(); return 'park';
  },
  async () => {
    __pump(120); return ['park', __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFly').click(); return 'fly';
  },
  async () => {
    __pump(200); return ['fly', __rr().state, !!__rr().planes.length];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mSpace').click(); return 'space';
  },
  async () => {
    __pump(300); return ['space', __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mGarage').click(); __pump(30); const ok = __rr().state; document.getElementById('gClose').click(); return ['garage', ok];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mChar').click(); __pump(30); const ok = __rr().state; dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); return ['character', ok];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mDrag').click(); __pump(5); document.getElementById('dpGo').click(); __pump(400); return ['drag', __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('srMenuPark').click(); __pump(200); return ['stuntpark', __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('srMenuMeet').click(); __pump(200); return ['carmeet', __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('frBtn').click(); __pump(5); await new Promise(r => setTimeout(r, 50)); const open = !document.getElementById('frPanel').hidden, t = document.getElementById('frBody').textContent; document.getElementById('frClose').click(); return ['friends', open, t.slice(0, 50), !document.getElementById('menu').hidden, typeof window.openFriends];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mGarage').click(); __pump(10); document.querySelector('[data-etab="kit"]').click(); __pump(2); const n = document.querySelectorAll('[data-wk]').length; document.querySelector('[data-wk="spoiler"][data-wv="gt"]').click(); __pump(5); const tryOn = !!document.querySelector('[data-wkbuy]'); document.querySelector('[data-wkback]').click(); document.querySelector('[data-etab="wheels"]').click(); __pump(2); document.querySelector('[data-wk="rim"][data-wv="mesh"]').click(); __pump(5); document.querySelector('[data-wk="rc"][data-wv="cyan"]').click(); __pump(5); document.getElementById('gClose').click(); __pump(5); return ['garagekit', n, tryOn, __rr().state];
  },
  async () => {
    __rr().openMenu(); __pump(90); const S = __rr().rrui.S; const news = document.querySelectorAll('#uNewsRow .uNew').length; window.uiMenuPage('opts'); const ok1 = getComputedStyle(document.querySelector('.mOpts')).display !== 'none'; window.uiMenuPage('main'); return ['menu look', S.on, !!S.car, news, ok1, getComputedStyle(document.documentElement).getPropertyValue('--uA').trim()];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mRally').click(); __pump(5); document.getElementById('rlGo').click(); __pump(400); return ['rally', __rr().state, !document.getElementById('rlHud').hidden, document.getElementById('rlTime').textContent];
  },
  async () => {
    __rr().openMenu(); document.getElementById('cyMenuBtn').click(); __pump(3); const n = document.querySelectorAll('#cyList .cyCrew').length; document.querySelector('#cyList [data-cy="kolam:0"]').click(); __pump(30); for (let k = 0; k < 5 && !document.getElementById('cine').hidden; k++) document.getElementById('cine').dispatchEvent(new PointerEvent('pointerdown')); __pump(300); const m = __rr().mission; return ['crews', n, __rr().state, m && m.title];
  },
  async () => {
    const ev = window.__ev, bad = []; let n = 0; for (const c of ev('CARS')){ if (c.bike || c.auto) continue; try { const P = ev('zbPlan')(c, false, 'l'); n++; if (!P.headAt || !P.tailAt || !P.glassGeo) bad.push(c.id); } catch (e) { bad.push(c.id + ' ' + String(e).slice(0, 60)); } } return ['bodies', n, bad.slice(0, 5)];
  },
  async () => {
    __pump(30); const ud = __rr().player.mesh.userData; return ['zz looks', !!ud.zzInt, ud.zzW && ud.zzW.length, !!(ud.bodyMat && ud.bodyMat.zzU), __ev('traffic.filter(t => t.mesh.userData.zzDims).length + "/" + traffic.length')];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); return 'af free';
  },
  async () => {
    const R = __rr(); R.initAudio(); R.placePlayer(-1225, 2202, 0.5); for (let k = 0; k < 90; k++) __pump(1); const shore = [__ev('!!AFW.mask'), __ev('AFW.near'), +__ev('AFW.planeY').toFixed(2)]; R.placePlayer(950, 200, 0); R.keys.gas = true; __pump(150); R.keys.gas = false; const fl = __rr().player.onWater, lp = __ev('!!(AFS.lp && AFS.sG && AFS.fx)'); __ev('afEdOpen()'); __pump(2); const ed = __rr().state; __ev('afEdClose()'); __ev("AFC.steer = 'wheel'"); __pump(3); __ev("AFC.steer = 'buttons'"); return ['AF water+phone', shore, fl, lp, ed, __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); return 'free again (AA)';
  },
  async () => {
    __pump(60); const R = __rr(); for (let i = 0; i < 200; i++){ R.keys.gas = i < 150; __pump(1); } R.keys.gas = false; for (let i = 0; i < 400 && !__ev('rpCan()'); i++) __pump(1); __ev("damageCar(player, 0.3, Math.sin(player.h), Math.cos(player.h)); gameEvent('crash', { amt: 0.3, dmg: 0.3 })"); __pump(20); const dent = !!__ev('player.mesh.userData.aaD'), crack = !!__ev('player.mesh.userData.aaG'), tip = !document.getElementById('aaRpTip').hidden; __ev('rpGo()'); __pump(60); const on = __ev('RP.on'), n = __ev('RP.clip ? RP.clip.ot.length : -1'); __ev('rpStop()'); __pump(5); __ev('repairCar(player)'); __pump(5); return ['replay+dents', dent, crack, tip, on, n, __ev('state'), !__ev('player.mesh.userData.aaG')];
  },
  async () => {
    __rr().openMenu(); document.getElementById('aeJobsBtn').click(); await new Promise(r => setTimeout(r, 200)); __pump(5); const st = __rr().state, n = document.querySelectorAll('#aeList .aeOff').length; document.querySelector('#aeList .aeOff').click(); __pump(120); const m = __rr().mission; const hitched = !!__ev('player.aeTr'); __ev("endMission(false, '')"); __rr().openMenu(); document.getElementById('aePortBtn').click(); __pump(60); return ['port + lorry jobs', st, n, m && m.type, hitched, __ev('AEX.nCont'), __ev('AEX.trailers.length'), __rr().state];
  },
  async () => {
    // the lorry's own cab: shown only from the driver's seat, true gauges get painted, and the outside comes back whole
    const need = (ok, why) => { if (!ok) throw new Error('lorry cab: ' + why); }, G = __ev('game'), cam = G.camMode, R = __rr(); R.openMenu(); document.getElementById('aeJobsBtn').click(); await new Promise(r => setTimeout(r, 200)); __pump(5); document.querySelector('#aeList .aeOff').click(); __pump(30);
    const u = G.player.mesh.userData, out = () => !G.povOn && u.povHide.every(o => o.visible) && u.body.material === u.bodyMat && [...__ev('CABIN').made.values()].every(g => !g.visible) && !document.body.classList.contains('lorryPov');
    G.camMode = 0; __pump(3); need(out(), 'outside is whole before'); G.camMode = 3; __pump(12); const c = G.povRigOn, d = c && c.userData; need(c && c.visible && d.kind === 'lorry', 'the cab shows'); need(u.povHide.every(o => !o.visible), 'driver and outside parts stay hidden');
    for (let i = 0; i < 20; i++){ d.seen = -1; __ev('CABIN').tick(c, __ev('camera'), G.player, 0.04, 5); } need(d.clu.tex.version > 1 && d.nav.tex.version > 1 && d.mirr.tex.version > 1, 'dials, map and mirrors are painted, also at 25 pictures a second');
    G.camMode = 0; __pump(3); need(out(), 'outside is whole again'); let n = 0, t = 0; c.traverse(m => { if (m.isMesh){ n++; const q = m.geometry; t += (q.index ? q.index.count : q.attributes.position.count) / 3; } }); __ev("endMission(false, '')"); G.camMode = cam; __pump(3); need(n <= 30 && t < 110000, 'the cab stays light ' + n + ' / ' + t); return ['lorry cab', n < 31, __rr().state];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); __rr().openMenu(); document.getElementById('acMenuAirport').click(); __pump(20); __ev("acTicketOpen(AC.desks[0])"); const tk = !document.getElementById('acTicket').hidden; document.getElementById('acTkGo').click(); __pump(200); const pax = __ev("AC.pax && AC.pax.ph");
    // window seat: cabin, wing parts and signs are there while flying, the cabin hides in the outside view, all of it hides after landing
    const WV = "[AC.win.rig.visible, AC.win.detail.visible, AC.win.signs.visible, AC.win.puffIM.visible, !document.getElementById('acPaxShade').hidden]";
    const win = __ev("AC.win ? JSON.stringify([AC.win.flaps.length, AC.win.spoils.length, AC.win.slats.length, !!AC.win.fan, " + WV + "]) : 'none'"); const KC = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); KC(); __pump(2); const chase = __ev("JSON.stringify(" + WV + ")"); KC(); __pump(2);
    __ev("acPaxSkip()"); __pump(80); const arr = __ev("!AC.pax && onFoot"); const after = __ev("JSON.stringify(" + WV + ")");
    if (win !== '[2,2,2,true,[true,true,true,true,true]]' || chase !== '[false,false,true,false,false]' || after !== '[false,false,false,false,false]') throw new Error('window seat parts: ' + win + ' chase ' + chase + ' after ' + after); __rr().openMenu(); document.getElementById('acMenuHeli').click(); __pump(5); const R = __rr(); R.keys.hand = true; __pump(200); R.keys.hand = false; const heli = __ev("JSON.stringify([inPlane && inPlane.acKind, Math.round(AC.heli.y)])"); __rr().openMenu(); document.getElementById('acMenuRace').click(); __pump(3); document.querySelector('[data-acrace="700,0,1"]').click(); __pump(200); const race = __ev("!!(RX.drag && RX.drag.acJet && AC.rr.swapped)"); __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); return ['airport (AC)', tk, pax, win, arr, after, heli, race, __ev("AC.ai.map(P => P.ph).join('/')")];
  },
  async () => {
    __rr().openMenu(); document.getElementById('adToy').click(); __pump(30); const KD = c => dispatchEvent(new KeyboardEvent('keydown', { code: c })); KD('KeyF'); __pump(3); const st = __ev("state"); if (!document.getElementById('adStnWait').hidden) document.getElementById('adStnWait').click(); __pump(2); document.getElementById('adStnBoard').click(); __pump(120); const riding = __ev("!!MKX.riding"); KD('Space'); __pump(5); KD('Space'); __pump(60); KD('KeyF'); __pump(10); return ['mukil hills + toy train', st, riding, __ev("MKX.train.at"), __ev("!!MKX.riding"), __ev("MKX.roads.length + ' roads, ' + MKX.tst.length + ' stations, ' + MKX.vp.length + ' viewpoints'")];
  },
  async () => {
    const ev = window.__ev; ev("ABX.setFestival('diwali')"); __rr().openMenu(); __pump(30); const news = !!document.getElementById('abNews'); document.getElementById('mFree').click(); __pump(5); __rr().placePlayer(508, -66, Math.PI); __rr().setDay(0.93); __pump(90); __rr().player.vx = __rr().player.vz = 0; __pump(5); const lab = __rr().nearMark && __rr().nearMark.label; ev("ABX.FW.launch(520, 0, 90)"); __pump(150); const out = ['festival + traffic', ev('ABX.active'), lab, news, ev('ABX.buses.filter(b => b.on).length'), ev('ABX.STOPS.length') + ' stops', ev('ABX.CROSS.length') + ' crossings', ev('ABX.FW.mesh.visible')]; ev("ABX.setFestival('auto')"); return out;
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(20); document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', button: 0, bubbles: true })); __pump(5); const noZap = __ev('zapCD') <= 0; __ev("banner('TAKEDOWN!', 'a', 'var(--gold)', 1); banner('TAKEDOWN!', 'b', 'var(--gold)', 1); banner('NICE CHAIN!', 'c', null, 1)"); __pump(2); const one = document.getElementById('bannerMain').textContent, q = __ev('BQ.q.length'); const money = [__ev('fmtR(5350)'), __ev('fmtR(123456)'), __ev('fmtR(34e6)'), __ev('fmtR(125e8)'), __ev('fmtR(9e26)')]; const admin = /admin/.test(document.getElementById('bl').textContent); __rr().openMenu(); __pump(3); return ['tidy hud', noZap, one, q, money, admin, document.getElementById('banner').classList.contains('show')];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); const R = __rr(); R.placePlayer(4.5, 40, 0); __ev('MFX.fuelOn = true; mfxSetFuel(player, 0.1)'); for (let i = 0; i < 150; i++){ R.keys.gas = true; R.keys.left = i > 100; __pump(1); } R.keys.gas = R.keys.left = false; return ['driving feel', __ev('[AIG.ok, AIG.label, +AIG.r.toFixed(2), +(player.sus.pitch * 57.3).toFixed(2), +(player.sus.roll * 57.3).toFixed(2), typeof AI_SURF_BUMP, mfxFuelActive()]'), !document.getElementById('aiFuelChip').hidden, document.getElementById('aiFuelChip').textContent];
  },
  async () => {
    __ev("raceCfg.diff = 'normal'"); __rr().openMenu(); document.getElementById('mRace').click(); __pump(3); const pick = document.querySelectorAll('#rpTracks .mode.on').length; document.getElementById('rpGo').click(); __pump(200); const R = __rr(), P = R.player; let mn = 1e9; for (const r of R.rivals) mn = Math.min(mn, Math.hypot(r.x - P.x, r.z - P.z)); const wait = [R.race.state, __ev('race.hold'), R.traffic.length, __ev('CROWD.cars.length')]; R.keys.gas = true; __pump(2); R.keys.gas = false; __pump(260); const run = R.race.state; __ev("startMode('free')"); __pump(5); R.placePlayer(4.5, 40, 0); R.setHeat(2); __pump(30); __ev('ahBusted()'); __pump(2); const bust = [__ev('state'), !document.getElementById('ahBust').hidden]; document.getElementById('ahBustPay').click(); __pump(2); return ['AH race start + police', pick, +mn.toFixed(1), wait, run, bust, __ev('heat'), __ev('state'), __rr().traffic.length > 0];
  },
  async () => {
    // AJ: street life in traffic: rush hour vs night, bikes at a red light, a hailed auto, a rude bus, honks and a bike bump
    const R = __rr(); __ev("WX.live = false; WX.clock = false; WX.manual = true; rainI = 0; rainTarget = 0; dayT = 0.375; skyTimer = 0"); R.placePlayer(-30, -50, 0); __pump(30);
    __ev("(()=>{ const S = SIG.at(0,0); S.ph = 0; S.t = 40; })()"); for (let i = 0; i < 12; i++){ __pump(100); __ev("dayT = 0.375"); }
    const rush = __ev("AJ.stats()"), atLine = __ev("AJ.AG.filter(a=>a.on&&a.kind==='bike'&&a.axis==='z'&&a.c===0&&a.dir===1&&a.s>-16&&a.s<-10&&a.speed<0.5).length");
    let hailed = __ev("(()=>{ for (const t of traffic){ if(!(t.spec&&t.spec.auto&&t.axis&&!t.turn&&!t.abSA&&Math.abs(t.s)<380&&t.speed>3)) continue; for (const d of [26,32,38,44]) if (AJ.hail(t, d)) return true; } return false; })()");
    const bus = __ev("(()=>{ const B = ABX.buses[0]; const S = ABX.STOPS[0]; Object.assign(B,{axis:S.ax,c:S.c,dir:S.dir,lane:laneOf(S.ax,S.c,S.dir),s:S.bs,off:S.side*2.9,offGoal:S.side*2.9,st:'stop',stopT:3,stop:S,on:true,speed:0,turn:null}); syncTraffic(B); AJ.rudeOut(B); return B.st; })()");
    __ev("(()=>{ const S = SIG.at(0,0); S.ph = 3; S.t = 20; player.x = 4.5; player.z = -30; player.h = 0; player.vx = player.vz = 0; })()"); __pump(300); __ev("AJ.playerHonked()"); __pump(60);
    __ev("(()=>{ const a = AJ.AG.find(a=>a.on&&a.kind==='bike'&&a.st==='ride'); player.x = a.x - Math.sin(a.h)*3; player.z = a.z - Math.cos(a.h)*3; player.h = a.h; player.vx = Math.sin(a.h)*12; player.vz = Math.cos(a.h)*12; })()"); __pump(20);
    const fallen = __ev("AJ.stats().fallen"); __pump(300);
    __ev("dayT = 0.083; skyTimer = 0"); for (let i = 0; i < 8; i++){ __pump(100); __ev("dayT = 0.083"); }
    const night = __ev("AJ.stats()"), log = __ev("AJ.HK.log.map(h=>h.kind+':'+h.why).slice(-10).join(' ')");
    __ev("dayT = 0.5"); __pump(30);
    return ['AJ', 'rush', rush.crowd + rush.full, 'bikes', rush.bikes, 'atLine', atLine, 'hailed', hailed, 'bus', bus, 'fallen', fallen, 'night', night.crowd + night.full, 'bikes', night.bikes, 'trucks', night.trucks, 'honks', night.honks, log];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(60); const A = __ev('AKX'); const R = __rr(); R.placePlayer(403, -850, 0); __pump(5); const deck = +A.kGround(400, -690).toFixed(1), loop = +A.kGround(431, -637).toFixed(1); const free = A.hazVisible; __rr().openMenu(); document.getElementById('mRace').click(); document.getElementById('rpGo').click(); __pump(60); const inRace = A.hazVisible; return ['roadHazards+landmarks', A.HOLES.length, A.BRK.length, A.COWS.length, deck, loop, free, inRace, __ev('AREAS.some(a => a.name === "T. Nagar") && !!TP.kathipara')];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); const R = __rr(); R.placePlayer(-160, 150, Math.PI / 2); R.setDay(0.6); __pump(60); const hz = __ev('[THREE.ShaderChunk.fog_fragment.includes("apHz"), +AP_HZP.x.toFixed(2), scene.children.filter(o => o.name === "apKit").length]'); R.setDay(0.95); R.setRain(1); __pump(60); const wet = __ev('+AP_HZP.x.toFixed(2)'); R.setRain(0); R.setDay(0.5); __pump(10); return ['AP surfaces+haze', hz, 'wetHaze', wet];
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(30); const skip = () => { for (let k = 0; k < 6 && !document.getElementById('cine').hidden; k++) document.getElementById('cine').dispatchEvent(new PointerEvent('pointerdown')); }; const sky0 = __ev('[WX.clock, WX.manual, WX.wind].join()'), out = []; for (const id of ['train', 'bridge', 'flood', 'cyclone']){ const ok = window.anStart(id); __pump(10); skip(); __pump(120); const E = __ev('AN.cur'); out.push(id + ':' + ok + ':' + (E && E.phase)); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', key: 'x' })); __pump(5); } const tile = !!document.querySelector('#menu .mPlaces #anMenuBtn'); return ['AN big moments', out.join(' '), 'tile', tile, 'cleared', !__ev('AN.cur'), 'sky back', __ev('[WX.clock, WX.manual, WX.wind].join()') === sky0, 'train back', __ev('LX.TRAIN.wait') < 1e8];
  },
  async () => {
    // AR: city ambience: layers by place/time/weather, offline renders of a few synths are not silent
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(20); const R = __rr(); R.setMuted(false); R.initAudio(); __ev("WX.live = false; WX.clock = false; WX.manual = true; rainI = 0; rainTarget = 0; roadWet = 0");
    const at = (x, z, d, ex) => { R.placePlayer(x, z, 0); for (let i = 0; i < 8; i++){ __ev('dayT = ' + d + '; skyTimer = 0'); if (ex) __ev(ex); __pump(20); } const s = __ev('ARS.stat()'); return Object.keys(s.layers).filter(k => s.layers[k] > 0.0004).join('+'); };
    const tn = at(80, 240, 0.5), beach = at(545, 60, 0.27), night = at(0, 40, 0.95, 'rainI = 0.9; rainTarget = 0.9; camMode = 3');
    __ev('rainI = 0; rainTarget = 0; camMode = 0; dayT = 0.5'); __pump(5);
    const off = []; for (const n of ['cooker', 'tbell', 'horn', 'insects']) off.push((await __ev('ARS.offline("' + n + '", 2)')).slice(0, 2).join(':'));
    const ok = /hum/.test(tn) && /crowd/.test(tn) && /waves/.test(beach) && /roof/.test(night) && /insects|roar/.test(night) && !!document.getElementById('arAmb');
    R.setMuted(true);
    return ['AR', ok, 'tnagar', tn, 'beach', beach, 'nightRainCockpit', night, 'offline dB', off.join(' ')];
  },
  async () => {
    __ev("WX.clock = false"); __rr().setDay(8 / 24); __rr().placePlayer(-155.5, -235, 0); __pump(300); const L = AQ_LIFE(); __rr().setDay(13 / 24); __pump(60); const L2 = AQ_LIFE(); return ['aq people+life', L.people.near + L.people.far > 5, L.schools.length, L.walkers > 0, L2.dogs.length > 0, L2.birds.length > 0, L2.tea.length + L2.carts.length > 0];
  },
  async () => {
    const old = localStorage.getItem('roadRiot.gfx'); localStorage.setItem('roadRiot.gfx', 'ultra'); const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;border:0;z-index:99999'; f.src = location.href; document.body.appendChild(f);
    await new Promise(r => f.onload = r); const w = f.contentWindow; w.addEventListener('error', e => __errs.push('ultra: ' + e.message)); for (let k = 0; k < 100 && !w.__rr; k++) await new Promise(r => setTimeout(r, 100)); if (old === null) localStorage.removeItem('roadRiot.gfx'); else localStorage.setItem('roadRiot.gfx', old);
    w.document.getElementById('intro').hidden = true; w.__ev('WX.live = false'); w.__rr().openMenu(); w.document.getElementById('mFree').click(); w.__pump(30); const R = w.__rr(); R.placePlayer(160, 60, -Math.PI / 2); const out = ['ultra', w.document.getElementById('gfxBtn').textContent, w.__ev('GFX_ULTRA && AOX.on')];
    for (const [t, rain] of [[0.5, 0], [0.735, 0], [0.95, 0], [0.45, 1]]){ R.setDay(t); R.setRain(rain); w.__pump(40); out.push([t, +w.AO_WET.toFixed(2), +w.__ev('AOX.k.rays').toFixed(2), w.__ev('post.u.uAOK.value') > 0]); }
    w.__ev('dyn.ultraLow = true'); w.__pump(10); out.push(w.__ev('post.u.uAOK.value') === 0); f.remove(); return out;
  },
  async () => {
    // AM: career + mission board: open the board from the menu, start an offer, then a forced job with rush + rival + risky route (police), finish it, and a forced rank-up
    __ev("save.am = { v: 1, placed: 1, rank: 1, newbie: 2 }"); __rr().openMenu(); document.getElementById('mFree').click(); __pump(30); __rr().openMenu(); document.getElementById('amBoardBtn').click(); __pump(3);
    const cards = document.querySelectorAll('#amPanel .amC').length; document.querySelector('#amPanel [data-amgo]').click(); __pump(60);
    const first = __ev("!!(mission && mission.am) + ':' + (mission && mission.job.tk) + ':' + document.getElementById('amMods').hidden"); __ev("mission && endMission(false, '')"); __pump(5);
    const jid = __ev("jobsAll().find(J => J.tk === 'deliver' && J.area.city && J.lv === 1).id");
    __ev("AMX.api.amS().board.push({ id: 'csmoke', job: " + jid + ", tk: 'deliver', mods: ['rush', 'rival'], route: true, pay: 6000, rank: 1 })"); __ev("AMX.api.amGoNow(AMX.api.amS().board.find(c => c.id === 'csmoke'), true)"); __pump(420);
    const run = __ev("[!!mission, mission && mission.cars.length, heat, mission && mission.am.chased].join(':')"); __ev("placePlayer(mission.goal.x, mission.goal.z, 0)"); __pump(20);
    const done = __ev("[!mission, AMX.api.amS().done, AMX.api.amS().cs.csmoke || 0].join(':')"); __ev("setHeat(0)");
    __ev("ST.xp = 2e5; save.am.ct.ride = 9; save.am.done = 9; save.am.earned = 1e6; ST.wins = 5"); __pump(60); const cine1 = __ev("cine.active"); for (let i = 0; i < 6; i++){ __ev("cine.active && nextCine()"); __pump(3); }
    const out = ['career + board (AM)', cards, first, run, done, cine1, __ev("save.am.rank"), __ev("AMX.g && AMX.g.G.name"), document.getElementById('amGoal').textContent.slice(0, 40)]; __ev("save.am.rank = 0; save.am.done = 0"); return out;
  },
  async () => {
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(30); const R = __rr(); const go = k => { __ev('ALX.cancel()'); __pump(2); R.placePlayer(4.5, -300, 0); __pump(2); for (let i = 0; i < 20; i++){ R.keys.gas = true; __pump(1); } R.keys.gas = false; return __ev(`ALX.force('${k}')`); }; const made = []; for (const k of ['robbery', 'crash', 'racer', 'lorry', 'kid', 'wedding', 'taxi', 'flood', 'cows', 'vip', 'dare', 'food']){ if (go(k)){ __pump(40); __ev('ALX.accept()'); __pump(30); made.push(k + (__ev('mission && mission.type') === 'alEv' ? '+' : '-')); } else made.push(k + '?'); } __ev('ALX.cancel()'); __pump(3); __ev('ALX.rivalText()'); const txt = __ev("phData().msgs.slice(-1)[0].from"); go('robbery'); __ev('ALX.cancel()'); __ev("ALX.tryRival('jump')"); __pump(40); __ev('ALX.accept()'); __pump(30); const rv = [__ev('mission && mission.title'), __ev('ramps.length')]; __ev('ALX.cancel()'); __pump(3); __ev("ALX.force('dare')"); __rr().openMenu(); document.getElementById('mRace').click(); document.getElementById('rpGo').click(); __pump(30); const hid = !__ev('ALX.ev'); __ev("startMode('free')"); __pump(3); __ev('ALX.logOpen()'); const log = !document.getElementById('alLog').hidden; document.getElementById('alLogClose').click(); return ['AL street surprises + Velu', made.join(' '), txt, rv, hid, log];
  },
  async () => {
    // the jet's air brake (Space) and reverse thrust (keep holding S on the ground), and the airliners' reversers
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(30); const K = __rr().keys, st = () => JSON.parse(__ev("JSON.stringify((p => [p.v, p.brk, p.rev, p.revP, p.y])(game.inPlane))")), need = (ok, what) => { if (!ok) throw new Error('jet brakes: ' + what + ' ' + JSON.stringify(st())); };
    const cruise = "Object.assign(game.inPlane, { x: 1500, y: 300, z: 0, h: 0, p: 0, r: 0, v: 200, thr: 0, crash: 0, out: false })";
    __ev(cruise); __pump(60); const free = st()[0]; __ev(cruise); K.hand = true; __pump(60); const [held, brk] = st(); need(brk === 1 && held < free - 4, 'the air brake must slow the jet, free ' + free);
    need(__ev("game.inPlane.mesh.userData.brakes.air.visible"), 'the panel must show'); K.brake = true; __pump(40); need(st()[2] === 0, 'no reverse thrust in the air'); K.hand = K.brake = false; __pump(60); need(st()[1] === 0 && !__ev("game.inPlane.mesh.userData.brakes.air.visible"), 'the panel must close');
    __ev("Object.assign(game.inPlane, { x: game.inPlane.home.rx, y: 0, z: game.inPlane.home.rz0 + 200, h: 0, p: 0, r: 0, v: 60, thr: 0, air: 0, crash: 0 })"); K.brake = true; __pump(90); const [v1, , rev, pow] = st(); need(rev === 1 && pow > 0.5 && v1 < 50 && v1 >= 0, 'reverse thrust on the runway');
    __pump(600); const back = st()[0]; need(back < -3 && back >= -5, 'it must roll backwards slowly'); K.brake = false; K.gas = true; __pump(150); const fwd = st(); need(fwd[0] > 0 && fwd[2] === 0, 'throttle up must close the doors'); K.gas = false;
    // a very soft landing counts, shows the reverse-thrust hint, and the hint goes away for the next take-off
    __ev("Object.assign(game.inPlane, { y: 0.12, v: 56, p: 0, thr: 0, air: 1, landed: false })"); __pump(12); need(__ev("game.inPlane.y === 0 && game.inPlane.landed && document.getElementById('prompt').textContent.includes('Reverse thrust')"), 'soft landing hint'); K.gas = true; __pump(4); K.gas = false; need(!__ev("game.inPlane.landed"), 'hint off for take-off');
    const lin = __ev("AC.ai.length && AC.ai[0].m.userData.sleeve ? 1 : 0"); return ['jet brakes', +free.toFixed(1), +held.toFixed(1), +v1.toFixed(1), +back.toFixed(1), +fwd[0].toFixed(1), 'liner', lin];
  },
  async () => {
    // the Storm Hawk's looks: two engines with flames, missiles and gun where the weapons need them, wheels on the ground, paint jobs
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(30); const K = __rr().keys, need = (ok, what) => { if (!ok) throw new Error('jet looks: ' + what); }, ud = q => __ev('game.inPlane.mesh.userData.' + q);
    need(ud('missiles.length') === 4 && ud('missiles.every(m => m.isGroup && m.visible)'), '4 missiles'); need(ud('gun.z') > 0, 'gun'); need(ud('noz.vecs.length') === 2 && ud('ab.fls.length') === 2, 'two engines');
    const low = __ev("(() => { const M = game.inPlane.mesh; M.updateMatrixWorld(true); return Math.min(...M.userData.wheels.map(w => new THREE.Box3().setFromObject(w).min.y)); })()"); need(Math.abs(low) < 0.06, 'wheels on the runway, ' + low);
    const size = __ev("(() => { const M = game.inPlane.mesh, b = new THREE.Box3(); M.children.forEach(o => o.isMesh && o.visible && b.expandByObject(o)); return b.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(1)); })()"); need(size[0] > 10.5 && size[0] < 12.5 && size[2] > 15 && size[2] < 17.5, 'size ' + size);
    __ev("Object.assign(game.inPlane, { x: 1500, y: 300, z: 0, h: 0, p: 0, r: 0, v: 170, thr: 0.5, crash: 0, out: false }); game.nos = 3"); K.nos = true; __pump(30); need(ud('ab.fls.every(f => f.visible)') && ud('ab.heat') > 0.2, 'both flames'); K.nos = false; __pump(90); need(!ud('ab.fls[0].visible') || ud('ab.k') < 0.1, 'flames out');
    // paint: dear ones can't be had without money, buying takes the price once, and the jet you fly changes at once
    const was = __ev("[JSON.stringify(game.save.jetPaint || null), game.cash, game.infMoney]"), P = s => __ev('RR_CORE.L.jetPaint.' + s); __ev("delete game.save.jetPaint; game.infMoney = false; game.cash = 0"); need(P('get()') === 'silver' && P('list.length') === 6 && P("owned('silver')") && !P("owned('gold')"), 'default paint'); need(P("set('gold')") === false && P('get()') === 'silver', 'no money, no gold');
    __ev('game.cash = 100000'); need(P("set('gold')") === true && P("owned('gold')") && __ev('game.cash') === 100000 - P("list.find(p => p.id === 'gold').price"), 'buying'); const left = __ev('game.cash'); __pump(3); need(ud('paint') === 'gold', 'the jet wears it'); P("set('silver')"); P("set('gold')"); need(__ev('game.cash') === left, 'paid once'); P("set('silver')"); __pump(3); need(ud('paint') === 'silver', 'back to silver');
    __ev(`game.save.jetPaint = ${was[0]}; if (!game.save.jetPaint) delete game.save.jetPaint; game.cash = ${was[1]}; game.infMoney = ${was[2]}`); return ['jet looks', size.join('x'), +low.toFixed(3), left];
  },
  async () => {
    // high g: a hard pull takes the colours, then you pass out for two seconds, nobody steers, the jet levels itself and you wake up
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(30); const K = __rr().keys, P = __ev('game.inPlane'), B = __ev('RR_CORE.L.gForce'), pic = document.getElementById('game'), el = q => document.getElementById(q), need = (ok, what) => { if (!ok) throw new Error('high g: ' + what + ' ' + JSON.stringify([B, P.r, P.p, P.gLoad, P.crash])); };
    const put = () => { for (const k in K) K[k] = false; Object.assign(P, { x: 1500, y: 300, z: 0, h: 0.3, p: 0, r: 0, rv: 0, v: 220, thr: 0.8, crash: 0, out: false, stick: 0 }); __pump(2); }, hold = (n, stop) => { let i = 0; while (i < n && !stop()){ __pump(2); i += 2; } return i; };
    put(); K.left = true; __pump(180); need(B.dark === 0 && el('gWarn').hidden && !pic.style.filter, 'an easy turn is fine');
    put(); K.left = K.up = true; hold(400, () => B.dark > 0.4); need(B.dark < 0.6 && !el('gWarn').hidden && pic.style.filter.includes('grayscale'), 'warning and grey'); const n = hold(400, () => B.out > 0); need(B.out > 1.9 && !el('gEyes').hidden, 'passed out');
    __pump(100); need(B.out > 0 && Math.abs(P.r) < 0.7 && Math.abs(P.p) < 0.4 && P.gLoad < 2, 'levels itself with the keys still held'); K.left = K.up = false; __pump(200); need(B.dark === 0 && B.out === 0 && el('gWarn').hidden && el('gEyes').hidden && !pic.style.filter, 'awake again'); return ['high g', n];
  },
  async () => {
    // how the jet flies: a full loop by holding climb, letting go at the top, a barrel roll by double tap, landings, the camera
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(30); const K = __rr().keys, P = __ev('game.inPlane'), cam = __rr().camera, need = (ok, what) => { if (!ok) throw new Error('jet flying: ' + what + ' ' + JSON.stringify([P.v, P.y, P.h, P.p, P.r, P.trick, P.crash])); };
    const put = o => { for (const k in K) K[k] = false; Object.assign(P, { x: 1500, y: 200, z: 0, h: 0.3, p: 0, r: 0, rv: 0, v: 170, thr: 0.8, crash: 0, out: false, stick: 0, loops: 0, rolls: 0 }, o); __pump(2); };
    // four frames at a time: nothing may turn into NaN, and the camera must never jump, sink or touch the jet
    let last = null, spin = 0; const watch = (n, stop) => { let i = 0; last = null; while (i < n && !(stop && stop())){ __pump(4); i += 4; const q = cam.quaternion.clone(); need([P.x, P.y, P.z, P.h, P.p, P.r, P.v, q.x, q.w, cam.position.y].every(Number.isFinite), 'not a number'); if (last) spin = Math.max(spin, 2 * Math.acos(Math.min(1, Math.abs(q.dot(last))))); last = q; const d = Math.hypot(cam.position.x - P.x, cam.position.y - P.y - 1.3, cam.position.z - P.z); need(P.crash > 0 || d > 12 && d < 34 && cam.position.y > 1.4, 'camera distance ' + d); } return i; };
    put({}); K.up = true; const n = watch(900, () => P.loops > 0); need(P.loops === 1 && !(P.crash > 0) && P.y > 60 && P.v > 80 && Math.abs(P.h - 0.3) < 0.01, 'a full loop, same heading'); K.up = false; watch(60); need(Math.abs(P.r) < 0.05 && Math.abs(P.p) < 0.5 && !P.trick, 'level after the loop');
    put({}); K.up = true; watch(900, () => P.trick === 'loop' && Math.cos(P.r) < 0 && P.p < 0.4); K.up = false; watch(170); need(Math.abs(P.r) < 0.05 && Math.abs(P.p) < 0.5 && Math.cos(P.h - 0.3) < -0.9 && P.loops === 0, 'let go at the top: upright, going back the way it came');
    put({ v: 80, y: 40, thr: 0.5 }); K.up = true; let mode = ''; watch(260, () => { mode = mode || P.trick; return false; }); need(!mode && P.p < 1.3, 'no loop when slow and low');
    put({ y: 100 }); K.left = true; __pump(5); K.left = false; __pump(6); K.left = true; __pump(5); K.left = false; let over = 1; const m = watch(120, () => { over = Math.min(over, Math.cos(P.r)); return P.rolls > 0; }); watch(40); need(P.rolls === 1 && over < -0.95 && Math.abs(P.r) < 0.1 && Math.abs(P.y - 100) < 6, 'a barrel roll');
    put({ y: 100 }); K.right = true; __pump(60); need(P.r < -0.8 && P.rolls === 0, 'holding D only turns'); K.right = false; __pump(120); need(Math.abs(P.r) < 0.03, 'wings level again'); need(spin < 0.3, 'the camera spun ' + spin);
    const A = P.home; put({ x: A.rx, z: A.rz0 + 150, h: 0, y: 6, v: 72, p: -0.06, thr: 0.2, air: 9 }); watch(200, () => P.y <= 0.05); __pump(4); need(P.y === 0 && !(P.crash > 0), 'a normal landing'); put({ x: A.rx, z: A.rz0 + 150, h: 0, y: 0.2, v: 72, p: -0.06, r: Math.PI, air: 9 }); __pump(5); need(P.crash > 0, 'upside down is no landing'); __pump(330); need(P.y === 0 && P.r === 0, 'a new jet at the airport');
    return ['jet flying', 'loop s', +(n / 60).toFixed(1), 'roll s', +(m / 60).toFixed(1), 'camera', +(spin * 15).toFixed(1) + ' rad/s'];
  },
  async () => {
    // the jet's weapons: the gun (J), heat, missiles (K) that lock on and come back, the 90 second range run and its pay, and everything put away on pause, mode change and in the city
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(10); const J = n => JSON.parse(__ev('JSON.stringify(' + n + ')')), need = (ok, what) => { if (!ok) throw new Error('jet weapons: ' + what + ' ' + JSON.stringify(J('[jetWeapons.S.tgt && jetWeapons.S.tgt.kind, jetWeapons.S.lock, jetWeapons.S.heat, jetWeapons.RUN, game.inPlane && game.inPlane.y]'))); };
    const key = (c, up) => document.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code: c, bubbles: true })), put = o => __ev('Object.assign(game.inPlane, ' + JSON.stringify(Object.assign({ p: 0, r: 0, rv: 0, stick: 0, v: 150, thr: 0.3, crash: 0, out: false }, o)) + ')');
    const aim = (kind, d) => __ev(`(() => { const t = jetWeapons.kit.tg.list.find(t => t.kind === '${kind}' && t.on && t.range), p = game.inPlane; Object.assign(p, { x: t.x, y: t.y - 1.3, z: t.z - ${d}, h: 0, p: 0, r: 0, rv: 0, stick: 0, v: 150, thr: 0.3, crash: 0, out: false }); return true; })()`), alive = k => __ev(`jetWeapons.kit.tg.list.filter(t => t.kind === '${k}' && t.on).length`);
    // the gun pops a balloon; held too long it gets hot and locks up until it cools
    aim('balloon', 420); __pump(3); const b0 = alive('balloon'); key('KeyJ'); __pump(70); need(alive('balloon') < b0, 'the gun must pop a balloon'); __pump(190); need(__ev('jetWeapons.S.hot') && !__ev('jetWeapons.S.firing'), 'the gun must overheat'); key('KeyJ', true); put({ x: 1300, y: 200, z: 1900, h: 0 }); __pump(200); need(!__ev('jetWeapons.S.hot'), 'it must cool down');
    // a missile locks on by itself, leaves the wing, hits a drone, and a new one comes
    put({ x: 1750, y: 90, z: -900, h: 0 }); __pump(2); aim('drone', 900); let n = 0; while (!__ev('jetWeapons.S.locked') && n++ < 40){ __pump(5); if (n % 8 === 0) aim('drone', 900); } need(__ev('jetWeapons.S.locked') && !document.getElementById('jwBox').hidden, 'lock on'); const tk = __ev('jetWeapons.S.tgt.K.name'); __ev('window.__jt = jetWeapons.S.tgt'); key('KeyK'); key('KeyK', true); __pump(2); need(J('jetWeapons.mis').filter(m => !m.ready).length === 1, 'one missile gone from the wing');
    n = 0; while (__ev('window.__jt.on') && n++ < 80) __pump(5); need(!__ev('window.__jt.on'), 'the missile must hit what it locked'); put({ x: 1300, y: 200, z: 1900, h: 0 }); __pump(330); need(J('jetWeapons.mis').every(m => m.ready), 'reloaded');
    // the range run: start it, fly in, score with a combo, let the clock run out, get paid once
    const cash0 = __rr().cash, best0 = __ev('jetRange.best'); need(__ev('jetRange.start()') && __ev('jetRange.active'), 'start'); put({ x: 1750, y: 150, z: 40, h: 0 }); __pump(3); need(__ev('jetRange.stage') === 'on', 'the clock starts at the range');
    for (const k of ['balloon', 'balloon', 'raft']){ if (k === 'raft') __ev(`(() => { const t = jetWeapons.kit.tg.list.find(t => t.kind === 'raft' && t.on), p = game.inPlane; Object.assign(p, { x: t.x, y: 120, z: t.z - 380, h: 0, p: -0.3, r: 0, v: 150 }); })()`); else aim(k, 380); key('KeyJ'); __pump(45); key('KeyJ', true); put({ y: 200, p: 0 }); __pump(20); }
    const sc = __ev('jetRange.score'), combo = __ev('jetWeapons.RUN.combo'); need(sc >= 300 && combo >= 2, 'score and combo ' + sc); put({ x: 1300, y: 300, z: 1900, h: 0 }); __ev('jetWeapons.RUN.t = 0.05'); __pump(8); const paid = __rr().cash - cash0; need(!__ev('jetRange.active') && paid > 0 && paid <= 6000 && __ev('jetRange.best') === Math.max(best0, sc), 'pay and best score ' + paid);
    // over the city nothing is hurt: no stars, no broken cars, just puffs. Pausing or changing the mode puts everything away
    put({ x: 0, y: 130, z: -300, h: 0, p: -0.25 }); const heat = __rr().heat; key('KeyJ'); __pump(25); key('KeyK'); __pump(20); need(__rr().heat === heat && !__ev('game.inPlane.crash > 0'), 'the city is safe'); __rr().openMenu(); __pump(3); need(!__ev('jetWeapons.S.firing') && !document.body.classList.contains('jwOn'), 'quiet in the menu'); key('KeyJ', true); key('KeyK', true);
    document.getElementById('mFree').click(); __pump(5); need(!__ev('jetWeapons.S.on') && !__ev('jetWeapons.kit.fly.some(m => m.on)') && !__ev('jetWeapons.kit.fx.root.children.some(o => o.visible)'), 'all put away in another mode');
    return ['jet weapons', tk, 'score', sc, 'combo', combo, 'paid', paid];
  },
  async () => {
    // the jet's challenges: the hangar panel (G), a ring race flown with the real keys, quitting, a crash, the menu, and a scored landing
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(40); const $ = id => document.getElementById(id), need = (ok, what) => { if (!ok) throw new Error('jet challenges: ' + what + ' ' + __ev("JSON.stringify([game.state, !!jetChallenges.now, game.inPlane && [game.inPlane.x, game.inPlane.y, game.inPlane.v, game.inPlane.crash]])")); }, key = c => { document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); __pump(3); };
    const old = __ev("JSON.stringify(game.save.jetCh || null)"), cash0 = __ev('game.cash'); __ev("delete game.save.jetCh; setHeat(0)"); need(!$('jcHint').hidden && $('prompt').textContent.includes('Get out'), 'both hints on the ground');
    key('KeyG'); need(__ev("jetPanel.isOpen() && game.state === 'result'") && document.querySelectorAll('#jcBody .jcC').length === 6, 'G opens the hangar'); await new Promise(r => setTimeout(r, 200)); key('Escape'); need(__ev("!jetPanel.isOpen() && game.state === 'play'"), 'Esc closes it');
    key('KeyG'); document.querySelector('[data-go=race1]').click(); __pump(230); need(__ev("jetChallenges.now && jetChallenges.now.count <= 0 && game.inPlane.y > 60"), 'the race starts in the air');
    // an autopilot: point at the next ring, using only the keys a player has (each steering key at most twice a second: two quick taps could mean a trick)
    __ev(`{ const W = a => Math.atan2(Math.sin(a), Math.cos(a)), pl = game.inPlane, at = { left: -99, right: -99 }, turn = (k, on, n) => { if (on && !keys[k]){ if (n - at[k] < 32) return; at[k] = n; } keys[k] = on; }; for (let n = 0; n < 7200 && jetChallenges.now; n++){ const C = jetChallenges.now, R = C.rings[Math.min(C.i, C.rings.length - 1)], dx = R[0] - pl.x, dz = R[2] - pl.z, roll = Math.max(-1.1, Math.min(1.1, W(Math.atan2(dx, dz) - pl.h) * 2.6)), dp = Math.atan2(R[1] - pl.y, Math.max(120, Math.hypot(dx, dz)));
      turn('left', roll > pl.r + 0.07, n); turn('right', roll < pl.r - 0.07, n); raw.ArrowUp = pl.p < dp - 0.02; raw.ArrowDown = pl.p > dp + 0.02; raw.KeyW = pl.v < 122; raw.KeyS = pl.v > 128; updatePlane(1 / 60); } for (const k of ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS']) raw[k] = false; keys.left = keys.right = false; }`);
    const r1 = JSON.parse(__ev("JSON.stringify(game.save.jetCh.race1)")), paid = __ev('game.cash') - cash0; need(__ev('jetChallenges.cardOpen()') && r1.m >= 1 && r1.b > 40 && r1.b < 90 && paid >= 3000, 'the race must be finished, saved and paid ' + JSON.stringify([r1, paid]));
    $('jrAgain').click(); __pump(230); need(__ev("!!jetChallenges.now"), 'try again'); key('KeyX'); need(__ev("!jetChallenges.now && !!game.inPlane && game.state === 'play'") && $('jcBox').hidden, 'X quits and leaves you flying');
    // the low run: touching the sea puts you back at the checkpoint, it does not end the run
    __ev("jetChallenges.start('low1')"); __pump(230); __ev("Object.assign(game.inPlane, { y: 1, p: -0.6 })"); __pump(150); need(__ev("jetChallenges.now && game.inPlane.y > 15 && !(game.inPlane.crash > 0)"), 'back to the checkpoint after a splash');
    __rr().openMenu(); __pump(4); need(__ev("!jetChallenges.now"), 'the menu ends it'); __rr().resume(); __pump(4); need(__ev("jetChallenges.cardOpen()"), 'and it is offered again'); $('jrGo').click(); __pump(2);
    __ev("jetChallenges.start('land1')"); __pump(230); need(!__ev('game.inPlane.gearDown'), 'a landing starts with the wheels up'); key('KeyN'); __ev("game.inPlane.y = 200"); __pump(200); __ev("Object.assign(game.inPlane, { y: 0.4, z: -300, p: -0.02, v: 70, thr: 0 })"); __rr().keys.brake = true; __pump(420); __rr().keys.brake = false; const l1 = __ev("game.save.jetCh.land1 && game.save.jetCh.land1.b"); need(__ev("jetChallenges.cardOpen()") && l1 > 70 && l1 <= 100, 'a landing gets marks ' + l1); $('jrHangar').click(); __pump(3); need(__ev("jetPanel.isOpen()"), 'back to the hangar'); __ev("jetPanel.close()"); __pump(2);
    __ev(`{ const o = ${old}; if (o) game.save.jetCh = o; else delete game.save.jetCh; addCash(${cash0} - game.cash); }`); return ['jet challenges', r1.b, r1.m, paid, 'landing', l1];
  },
  async () => {
    // the jet's parts together: small corrections in a turn don't roll it, no lock-on in a race, R starts the race again, a waiting range run can be put off, far jets are left out, the key list fits the jet
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(30); const K = __rr().keys, P = __ev('game.inPlane'), LG = __ev('RR_CORE.L'), need = (ok, what) => { if (!ok) throw new Error('jet parts: ' + what); };
    need(document.getElementById('blKeys').textContent.includes('missile'), 'jet key list');
    LG.jetRange.start(); need(LG.jetRange.stage === 'go' && LG.jetPanel.open() && !LG.jetRange.active, 'hangar opens while a range run waits'); LG.jetPanel.close(); __pump(4);
    need(LG.jetChallenges.start('race1'), 'race starts'); __pump(260); need(LG.jetChallenges.now && LG.jetChallenges.now.t > 0.3 && !LG.jetRange.active, 'race is on'); LG.resetCar(); need(LG.jetChallenges.now && LG.jetChallenges.now.t === 0 && P.y > 50, 'R starts it again'); LG.jetChallenges.stop();
    for (const k in K) K[k] = false; Object.assign(P, { x: 1500, y: 200, z: 0, h: 0.3, p: 0, r: 0, rv: 0, v: 170, thr: 0.6, crash: 0, out: false }); const rolls = P.rolls || 0; K.left = true; __pump(90); K.left = false; __pump(6);
    for (let i = 0; i < 2; i++){ K.left = true; __pump(6); K.left = false; __pump(6); } __pump(80); need((P.rolls || 0) === rolls && P.trick !== 'roll', 'taps in a turn are not a roll');
    const far = LG.planes.filter(q => q.farOff && !q.mesh.parent).length; need(far > 0 && P.mesh.parent, 'far jets left out'); const q = LG.planes.find(o => o.farOff); Object.assign(P, { x: q.x + 200, z: q.z, y: 200, v: 120 }); __pump(8); need(q.mesh.parent, 'and back when near'); return ['jet parts', far];
  },
  async () => {
    // the airliners' wheels: they fold after take-off, come down in good time, the main wheels touch first, the tyres stay on the runway, and passengers are told
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); const AC = __ev('AC'), P = AC.ai[0], G = P.m.userData.gear, K = AC.gearKit, need = (ok, what) => { if (!ok) throw new Error('airliner wheels: ' + what + ' ' + JSON.stringify([P.ph, P.y, P.p, G.t, G.b])); };
    // the lowest point of the tyres above the ground: [nose, main]
    const low = () => { const g = G.mesh.geometry, p = g.attributes.position.array, I = g.attributes.skinIndex.array, A = G.sk.boneMatrices, out = [9, 9], ax = K.B.main.flatMap(b => [b + K.MP.axF, b + K.MP.axR]); P.m.updateMatrixWorld(); const W = P.m.matrixWorld.elements; for (let i = 0; i < p.length / 3; i++){ const k = I[i * 4], q = k === K.B.nWheel ? 0 : ax.includes(k) ? 1 : -1; if (q < 0) continue; const o = k * 16, x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], at = r => A[o + r] * x + A[o + 4 + r] * y + A[o + 8 + r] * z + A[o + 12 + r]; out[q] = Math.min(out[q], W[1] * at(0) + W[5] * at(1) + W[9] * at(2) + W[13]); } return out; };
    __ev('placePlayer(640, 2, 0)'); AC.ai[1].ph = 'away'; AC.ai[1].t = 1e6; AC.ai[1].m.visible = false; AC.rwy = P; P.m.visible = true; Object.assign(P, { ph: 'to', x: 690, y: 0, z: -360, h: 0, v: 55, p: 0, r: 0, t: 0 }); __pump(3); need(G.t === 0 && G.mesh.visible, 'down on the ground');
    let n = 0; while (P.y < 14 && n++ < 200) __pump(3); __pump(30); need(G.t > 0.02 && G.t < 0.5, 'folding after lift-off'); n = 0; while (G.t < 1 && n++ < 80) __pump(10); need(G.t === 1 && !G.mesh.visible && P.y < 160, 'up and shut');
    Object.assign(P, { ph: 'app', x: 690, y: 82, z: -300 - 82 / 0.0524, h: 0, v: 70, p: 0.045, r: 0 }); __pump(2); need(G.t === 1, 'still up'); n = 0; while (G.t > 0 && n++ < 100) __pump(10); const yDown = P.y; need(G.t === 0 && yDown > 25, 'down and locked well before the runway');
    n = 0; while (P.y > 0 && n++ < 900) __pump(P.y > 3 ? 10 : 1); const t1 = low(); need(Math.abs(t1[1] - 0.042) < 0.03 && t1[0] > 0.3, 'main wheels first ' + t1); let sq = 0; for (let i = 0; i < 12; i++){ __pump(2); sq = Math.min(sq, G.b); const l = low()[1]; need(Math.abs(l - 0.042) < 0.03, 'main tyres on the runway ' + l); } need(sq < -0.05, 'the springs squash');
    __pump(170); const t2 = low(); need(P.p === 0 && Math.abs(t2[0] - 0.042) < 0.03 && Math.abs(t2[1] - 0.042) < 0.03 && Math.abs(G.b) < 0.02 && G.w > 1, 'all wheels rolling, springs at rest ' + t2);
    Object.assign(P, { ph: 'gate', t: 40, x: 655, y: 0, z: P.gate, h: -Math.PI / 2, p: 0, r: 0, v: 0 }); AC.rwy = null; AC.ai[1].t = 8;
    // a passenger flight: jump along the route and read the notes
    __ev('acPaxStart(AIRPORTS[0], AIRPORTS[1])'); __pump(5); const F = AC.pax, g = F.mesh.userData.gear, said = []; F.ph = 'air'; F.u = 60; F.v = 80; F.t = 0; n = 0; while (g.t < 0.2 && n++ < 100){ __pump(5); if (F.noteT > 0 && !said.includes(F.note)) said.push(F.note); } n = 0; while (g.t < 1 && n++ < 100) __pump(10);
    F.u = F.R.L - 2300; n = 0; while (F.ph === 'air' && n++ < 200){ __pump(8); if (F.noteT > 0 && !said.includes(F.note)) said.push(F.note); } if (!said.includes('Wheels up') || !said.includes('Wheels down') || g.t !== 0) throw new Error('airliner wheels: passenger notes ' + said + ' ' + g.t); __ev('acPaxSkip()'); __pump(80);
    return ['airliner wheels', Math.round(yDown), +sq.toFixed(2), said.filter(t => t.startsWith('Wheels')).join('/')];
  },
  async () => {
    // the jet's wheels: only the key (N) moves them, they turn round half way, a landing without them slides on the belly and
    // the ground crew puts the jet back on its wheels
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(40); const K = __rr().keys, need = (ok, what) => { if (!ok) throw new Error('jet wheels: ' + what); }, key = c => { document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); };
    const P = __ev('game.inPlane'), A = P.home, ud = P.mesh.userData, G = ud.gearKit, put = o => Object.assign(P, { r: 0, p: 0, crash: 0, stall: false, cam: null, trick: null }, o), warn = () => !document.getElementById('jgWarn').hidden;
    key('KeyN'); __pump(3); need(P.gearDown && ud.gearT === 0, 'they must not fold on the ground');
    put({ x: A.rx, z: 0, y: 300, h: 0, v: 120, thr: 0.5, air: 0 }); __pump(200); need(ud.gearT === 0, 'they stay down until you press the key');
    key('KeyN'); __pump(60); const half = ud.gearT; key('KeyN'); __pump(20); need(half > 0.2 && half < 0.6 && ud.gearT < half && ud.gearT > 0, 'half way they must turn round ' + half + ' ' + ud.gearT); key('KeyN'); __pump(260); need(ud.gearT === 1 && !G.gear.visible && G.shut.visible, 'up, and nothing of them left to see');
    { const ev = (t, c) => document.dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true })); ev('keydown', 'ShiftLeft'); key('KeyN'); key('KeyN'); need(K.nos && !P.gearDown, 'the wheel key must not switch off the afterburner'); ev('keyup', 'ShiftLeft'); need(!K.nos, 'letting go of Shift does'); }
    put({ y: 40, v: 160, p: -0.03, thr: 0.7 }); __pump(40); need(!warn(), 'no warning when flying low and fast');
    put({ z: A.rz0 + 300, y: 60, v: 82, p: -0.06, thr: 0.2 }); __pump(40); need(warn(), 'a warning when you come in without wheels');
    put({ z: A.rz0 + 150, y: 4, v: 75, p: -0.05, thr: 0, landed: false }); K.brake = true; let n = 0; while (!P.belly && n++ < 200) __pump(1); __pump(30); const low = P.mesh.position.y; need(P.belly === 1 && !P.landed && !P.crash && low < 1.05, 'a belly landing: ' + [P.belly, P.crash, low]); K.brake = false; K.gas = K.nitro = true;
    n = 0; while (P.belly === 1 && n++ < 60) __pump(10); need(P.belly === 2 && P.v === 0 && P.y === 0, 'it slides to a stop, even at full power'); K.gas = K.nitro = false; n = 0; while (P.belly && n++ < 60) __pump(10); __pump(90);
    need(!P.belly && P.gearDown && ud.gearT === 0 && Math.abs(P.mesh.position.y - 1.4) < 0.06, 'the crew puts it back on its wheels ' + P.mesh.position.y);
    P.mesh.updateMatrixWorld(true); for (const w of ud.wheels){ const y = new (__ev('THREE.Box3'))().setFromObject(w, true).min.y; need(Math.abs(y) < 0.04, 'the tyres stand on the ground ' + y); }
    put({ z: A.rz0 + 150, y: 3, v: 75, p: -0.05, thr: 0, air: 6 }); n = 0; while (P.y > 0 && n++ < 200) __pump(1); let dip = 9; for (let i = 0; i < 20; i++){ __pump(1); dip = Math.min(dip, P.mesh.position.y); } need(!P.belly && P.landed && dip < 1.38, 'on its wheels it lands as before, and the springs give ' + dip);
    __rr().openMenu(); __rr().resume(); __pump(2); return ['jet wheels', 'half', +half.toFixed(2), 'belly', +low.toFixed(2), 'dip', +dip.toFixed(2)];
  },
  async () => {
    // AIRLINER: take an airliner and fly it (src/features/airliner)
    const L = __ev('liner'), AC = __ev('AC'), K = __rr().keys, need = (ok, what) => { if (!ok) throw new Error('airliner: ' + what); }, key = c => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true })); }, raw = (k, v) => __ev(`raw.${k} = ${v}`);
    const off = () => { for (const k of ['gas', 'brake', 'hand', 'left', 'right', 'nos']) K[k] = false; raw('ArrowUp', false); raw('ArrowDown', false); };
    if (!window.__linerEv){ window.__linerEv = []; window.__linerDo = null; __ev("onHook('event', t => { if (/^plane/.test(t)) window.__linerEv.push(t); }); onHook('frame', () => { if (window.__linerDo && window.__linerDo()) window.__linerDo = null; })"); } const seen = window.__linerEv; seen.length = 0;
    // f runs every frame until it says true (n: at most n x 50 frames); only the last frame of each 50 is drawn
    const until = (f, n) => { window.__linerDo = f; while (window.__linerDo && n-- > 0) __pump(50); const ok = !window.__linerDo; window.__linerDo = null; return ok; };
    const stand = (x, z) => { __ev(`game.inPlane = null; game.onFoot = true; Object.assign(game.ped, { x: ${x}, z: ${z}, y: 0, h: 0, vx: 0, vz: 0 }); game.ped.mesh.visible = true`); __pump(3); }, said = () => document.getElementById('prompt').textContent;
    __ev("startMode('free')"); __pump(3); const boxes = __ev('islandBoxes.length'), gate = AC.parked.find(p => p.kind === 'gate'); need(!L.pl && !L.active && !L.evac, 'nobody is flying one yet');
    // from the gate: everyone slides off, then you stand at the start of the runway
    stand(gate.x + Math.sin(gate.h) * 9.8, gate.z - 5); need(/Take the plane/.test(said()), 'you can take the plane at the gate: ' + said()); __ev('useAction()'); __pump(20); need(L.evac && !L.active, 'first everyone gets off'); need(until(() => !L.evac, 8), 'the scene ends');
    const P = L.pl; need(L.active && P.x === 690 && P.z > 400 && P.v === 0 && seen[0] === 'planeTaken' && gate.taken && !gate.mesh.visible && __ev('islandBoxes.length') === boxes - 1 && AC.rwy === P, 'you sit in it at the start of the runway');
    let t = 0; K.gas = true; until(() => { t++; raw('ArrowUp', P.v > 60 && P.p < 0.15); return P.y > 30 || P.crash > 0 || t > 1600; }, 34); const upT = t / 60, upZ = P.z; off(); need(P.y > 30 && !P.crash && upT < 25 && seen.includes('planeAir'), 'over 30 m high in 25 s: ' + [upT, P.y, P.v]);
    // the captain's view: the cockpit builds, the yokes and levers follow you, and the speed dial steps aside only here
    { const cam0 = __ev('game.camMode'), dial = () => getComputedStyle(document.getElementById('gauge')).visibility; __ev('game.camMode = 0'); __pump(2); need(dial() === 'visible' && !document.body.classList.contains('linerPov'), 'the dial shows outside'); __ev('game.camMode = 3'); Object.assign(P, { thr: 0.1 }); __pump(30);
      const R = __ev('cockpits').liner, u = R && R.userData, yaw = u && u.yokes.map(y => y.userData.w.rotation.z), lev = u && u.thr[0].rotation.x; need(R && R.visible && !P.mesh.visible && dial() === 'hidden', 'you sit in the cockpit without the dial'); const px = u.scr[0].ctx.getImageData(u.scr[0].cv.width / 2 | 0, u.scr[0].cv.height * 0.3 | 0, 1, 1).data; need(px[2] > 80, 'the flight display is drawn ' + px);
      // phones: enough room for the buttons under the screens, both ways up; a computer keeps its own view and has no phone layout
      for (const [h, band, up] of [[390, 111, false], [375, 111, false], [844, 187, true], [667, 187, true], [820, 111, false]]){ const f = L.fit(h, band, up); need(f.bottom <= h - band + 1 && f.top > h * 0.35 && f.top < f.bottom - 60, 'the screens stay above the phone buttons ' + [h, band, f.down, f.top, f.bottom]); } if (!document.body.classList.contains('touch')) need(__ev('afDeck') === null && Math.abs(u.head.pitch + 0.14) < 0.03, 'a computer keeps its own view ' + u.head.pitch);
      K.left = true; raw('ArrowUp', true); P.thr = 1; __pump(25); need(u.yokes.every((y, i) => y.userData.w.rotation.z > yaw[i] + 0.2 && y.rotation.x > 0.03) && u.thr[0].rotation.x < lev - 0.3, 'both yokes and the power levers move ' + [u.yokes[0].userData.w.rotation.z, u.yokes[0].rotation.x, lev, u.thr[0].rotation.x]); off();
      __ev('game.camMode = 0'); __pump(2); need(!R.visible && P.mesh.visible && dial() === 'visible', 'the dial is back outside'); __ev('game.camMode = 3'); __pump(2); __ev(`game.camMode = ${cam0}`); __pump(2); Object.assign(P, { r: 0, p: 0.05, w: 0, q: 0, thr: 1 }); }
    // full opposite steering always wins, and it levels by itself
    K.left = true; __pump(100); const bank = P.r; K.left = false; K.right = true; __pump(130); need(bank > 0.3 && P.r < -0.2, 'it turns both ways ' + [bank, P.r]); K.right = false; __pump(200); need(Math.abs(P.r) < 0.08, 'it levels by itself ' + P.r);
    // the wheels: N, from any height, and they stay as you left them
    Object.assign(P, { y: 200, v: 110, vy: 0, p: 0, r: 0, own: false, gearDown: true, thr: 0.7 }); P.mesh.userData.gear.x = 1e9; __pump(5); key('KeyN'); need(!P.gearDown, 'N folds the wheels'); __pump(60); key('KeyN'); need(P.gearDown && !K.nos, 'N again brings them back');
    // engines off and hands off, high up: it glides down softly and never just drops
    Object.assign(P, { x: 2600, z: 2600, y: 160, h: 0.5, v: 90, vy: 0, p: 0, r: 0, thr: 0, own: false }); let sink = 0; need(until(() => { sink = Math.min(sink, P.vy); return P.y < 20 || P.crash > 0; }, 80) && !P.crash && sink > -11, 'hands off it glides ' + [sink, P.y, P.crash]);
    // a normal landing: engines off, nose level, brakes, get out
    Object.assign(P, { x: 690, z: 900, y: 45, h: Math.PI, p: -0.06, r: 0, v: 72, vy: -4, thr: 0 }); P.mesh.userData.gear.x = 1e9; until(() => { raw('ArrowUp', P.p < (P.y < 9 ? 0.02 : -0.08)); raw('ArrowDown', P.airT > 0 && P.p > (P.y < 9 ? 0.04 : -0.07)); K.hand = !P.airT; return P.crash > 0 || !P.airT && P.v === 0; }, 40); off(); const z1 = P.z; __ev('game.camMode = 3'); __pump(3); need(document.body.classList.contains('linerPov'), 'in the cockpit again');
    need(!P.crash && !P.airT && P.v === 0 && !P.belly && z1 > -440 && seen.includes('planeLanded'), 'it lands and stops on the runway ' + [P.crash, P.airT, P.v, P.belly, z1]); __ev('exitPlane(); game.camMode = 0'); __pump(5); need(!document.body.classList.contains('linerPov') && !L.active && L.pl === P && __ev('game.onFoot') && seen.includes('planeLeft') && P.mesh.visible, 'you get out, the plane stays'); need(/Get back in/.test(said()), 'and you can get in again');
    // R, and F straight after it: the screen must not stay black
    __ev('useAction()'); __pump(5); key('KeyR'); __pump(3); key('KeyF'); __pump(60); need(L.active && P.x === 690 && document.getElementById('acFade').style.opacity === '0', 'R puts it at the start of the runway and the picture comes back'); key('KeyR'); __pump(3); __ev("startMode('free')"); __pump(12); need(document.getElementById('acFade').style.opacity === '0', 'a new start in the black moment too');
    // a rolling one
    __ev("startMode('free')"); __pump(3); need(!L.pl && !gate.taken && gate.mesh.visible && __ev('islandBoxes.length') === boxes && (!AC.rwy || AC.rwy.acKind !== 'liner'), 'a new start puts everything back'); seen.length = 0;
    const Q = AC.ai[0]; Object.assign(Q, { ph: 'gate', t: 60, x: 655, z: 160, y: 0, h: -Math.PI / 2, p: 0, r: 0, v: 0, land: 0 }); Q.m.visible = true; stand(645.2, 155); need(/Take the plane/.test(said()), 'you can take an airliner that is on its way: ' + said()); __ev('useAction()'); __pump(40); K.gas = true; __pump(2); K.gas = false; need(until(() => !L.evac, 3), 'gas skips the scene'); need(L.active && seen[0] === 'planeTaken' && Q.ph === 'away' && !Q.held && !Q.m.visible, 'you fly it, it is gone from the taxiway');
    // a parked fighter jet (Low has none, so a stand-in): a short fade, then you sit in the Storm Hawk at Chennai
    __ev("startMode('free'); game.onFoot = true; liner.take('jet', { mesh: new THREE.Object3D(), box: null })"); need(until(() => !L.evac, 3), 'the jet fade ends'); __pump(5); need(__ev('game.inPlane === planes[0] && planes[0].taken') && !isNaN(__ev('camera.position.x + camera.rotation.x')), 'you sit in the jet and see it'); __ev('planes[0].taken = false');
    // from your seat on a passenger flight
    __ev("startMode('free'); acPaxStart(AIRPORTS[0], AIRPORTS[3])"); need(until(() => AC.pax.ph === 'air' && AC.pax.y > 100, 90), 'the passenger flight climbs'); seen.length = 0; __pump(1); const y0 = AC.pax.y; key('KeyF'); need(!AC.pax && L.evac && L.pl.src === 'pax', 'you go to the cockpit'); __pump(170); need(L.active && seen[0] === 'planeTaken' && !document.body.classList.contains('acPax'), 'you have the plane ' + seen); need(!isNaN(__ev('camera.position.x + camera.rotation.x')), 'the camera works'); __pump(300); const F = L.pl; need(!F.crash && F.y > y0 - 20 && F.v > 90 && F.v < 175, 'and it flies on by itself ' + [F.crash, F.y, F.v]);
    // and one where you stay in your seat
    __ev("startMode('free'); acPaxStart(AIRPORTS[0], AIRPORTS[3])"); __pump(5); need(!L.pl, 'the passenger flight has the planes to itself'); __ev('acPaxSkip()'); await new Promise(r => setTimeout(r, 900)); need(until(() => !AC.pax, 60), 'a normal passenger flight still arrives');
    __ev("startMode('free')"); __pump(3); need(!L.pl && !L.evac && !document.body.classList.contains('linerOn') && __ev('islandBoxes.length') === boxes && AC.parked.every(p => !p.taken && p.mesh.visible), 'everything is back');
    return ['airliner', 'over 30 m after', +upT.toFixed(1), 's at', Math.round(upZ), 'stopped at', Math.round(z1), 'passenger', Math.round(F.v)];
  },
  async () => {
    // PLANE CRASH: plane damage and big crashes (src/features/plane-crash)
    const C = __ev('planeCrash'), G = __ev('game'), K = __rr().keys, need = (ok, what) => { if (!ok) throw new Error('plane crash: ' + what + ' ' + JSON.stringify([P && [P.x, P.y, P.z, P.r, P.v, P.crash], P && P.dmg, G.timeScale, G.planeSlow])); }; let P = null;
    need(!C.busy && C.f(null).thrust === 1 && !G.planeSlow, 'nothing has crashed yet'); const god = __ev('admin.god'), slow = __ev('SET.crashSlow'); __ev('admin.god = false; SET.crashSlow = true');
    __rr().openMenu(); document.getElementById('mFly').click(); __pump(40); P = G.inPlane; const put = o => { for (const k in K) K[k] = false; Object.assign(P, { p: 0, r: 0, rv: 0, stick: 0, crash: 0, out: false, thr: 0.5, trick: '', airT: 9 }, o); }, until = (n, f) => { for (let i = 0; i < n && !f(); i++) __pump(1); return f(); }, home = () => { const A = __ev('nearestAirport')(P.x, P.z); return Math.abs(P.x - A.rx) < 60 && P.y === 0; };
    // the tallest building is the wall, and an open street runs past it
    let B = null; for (const row of __ev('grid')) for (const c of row) for (const q of c) if (!B || q.h > B.h) B = q; const mx = (B.x0 + B.x1) / 2, back = C.f(null);
    // a wing tip against a wall at 20 m/s: bent, still flying (tested right at the check, so no other house can get in the way)
    put({ x: B.x0 - 4.9, y: 40, z: (B.z0 + B.z1) / 2, h: 0, v: 20 }); need(C.check(P, 1 / 60) === 'hit' && P.dmg.wl === 1 && !P.dmg.wr && P.dmg.hp === 80 && !(P.crash > 0) && !C.busy, 'a tip against a wall is only bent'); const f1 = C.f(P); need(f1 === back && f1.rollPull > 0 && f1.drag > 1, 'a bent tip pulls to its side');
    // a tip that is gone: full opposite steering brings the wings level again
    C.reset(P); need(P.dmg === null && P.mesh.visible, 'reset clears the damage'); const D = o => (C.touch(P, -11, 0, 0), Object.assign(P.dmg, { leg: 0, hp: 65 }, o)); put({ x: 1500, y: 300, z: 0, h: 0, v: 150 }); D({ wl: 2 }); __pump(60); const lean = P.r; need(lean > 0.02, 'a lost tip rolls the plane'); K.right = true; until(180, () => P.r < 0.1 && P.r < lean); need(P.r < 0.1, 'steering holds it'); K.right = false; C.reset(P);
    // a hard landing bends a wheel, a very hard one is a crash
    put({ x: 1500, y: 0, z: 0, h: 0, v: 70 }); need(C.touch(P, -9, 0, 0) === 'ok' && !P.dmg, 'a normal landing does nothing'); need(C.touch(P, -12, 0, 0) === 'hard' && P.dmg.leg === 1 && C.f(P).brake < 1, 'a hard landing bends a wheel'); C.reset(P); need(C.touch(P, -5, 0.5, 0) === 'hard' && P.dmg.wl === 1, 'a leaning landing bends the low tip'); C.reset(P);
    // into the building at 100 m/s: in pieces, slow motion, then a new plane at the airport
    const crash = () => { put({ x: mx, y: B.h - 12, z: B.z0 - 16, h: 0, v: 100 }); return until(30, () => P.crash > 0); };
    need(crash() && C.busy && C.cine && G.planeSlow && !P.mesh.visible && C.parts.length >= 8, 'a big hit breaks it up'); need(!__ev('BQ').q.length, 'an old WING TIP message still waits'); __pump(40); need(G.timeScale < 0.5, 'slow motion'); __pump(330); need(!(P.crash > 0) && !C.busy && P.dmg === null && !G.planeSlow && Math.abs(G.timeScale - 1) < 0.05 && home() && P.mesh.visible, 'a new plane at the airport');
    // slow motion switched off; the sea; and nothing is left behind after five crashes
    let n = 0; __ev('SET.crashSlow = false'); need(crash() && !G.planeSlow, 'no slow motion when it is off'); __pump(170); need(!(P.crash > 0) && home(), 'and it is quicker'); __pump(420); n = __ev('scene').getObjectByName('planeCrash').children.length;
    for (let i = 0; i < 3; i++){ need(crash(), 'crash ' + i); __pump(170); } put({ x: 1500, y: 6, z: 300, h: 0.5, p: -0.3, v: 100 }); need(until(60, () => P.crash > 0) && document.getElementById('bannerMain').textContent === 'SPLASH!', 'the sea is a splash'); __pump(600); need(__ev('scene').getObjectByName('planeCrash').children.length <= n && !C.show.alive, 'no pieces are left');
    // god mode never breaks
    __ev('admin.god = true'); put({ x: mx, y: B.h - 12, z: B.z0 - 16, h: 0, v: 100 }); __pump(30); need(!(P.crash > 0) && !P.dmg, 'god mode only bumps'); __ev('admin.god = false'); C.reset(P);
    // an airliner (a stand-in made with the real model): its owner counts the crash down
    const M = __ev('acMakeLiner')(1, { gear: true, lights: true }), F = { acKind: 'liner', li: 1, mesh: M, x: B.x0 - 11.2, y: 40, z: (B.z0 + B.z1) / 2, h: 0, p: 0, r: 0, v: 30, vy: 0, crash: 0, dmg: null }; __ev('scene').add(M); need(C.check(F, 1 / 60) === 'hit' && F.dmg.wl === 1 && !(F.crash > 0), 'an airliner tip bends'); Object.assign(F, { x: 1500, y: 0, z: 0 }); F.dmg = null; C.touch(F, -8, 0, 0); need(F.dmg.leg === 1, 'an airliner lands hard'); F.dmg.er = 2; F.y = 50; const q = C.f(F); need(q.thrust < 0.6 && q.yawPull < 0, 'one engine out'); C.big(F, 'hit'); need(F.crash > 2 && C.parts.length >= 9 && !M.visible, 'an airliner breaks up'); F.crash = 0; C.reset(F); need(M.visible && !F.dmg, 'and is whole again'); __ev('scene').remove(M);
    put({ y: 0, v: 0 }); __pump(400); __ev(`admin.god = ${god}; SET.crashSlow = ${slow}`); need(!C.busy && !G.planeSlow, 'all quiet at the end'); return ['plane crash', C.parts.length, +lean.toFixed(2), n];
  },
  async () => {
    // PLANE CHASE: police and fighter jets after a taken plane (src/features/plane-chase)
    // (with a stand-in airliner: it goes where the test puts it)
    const C = __ev('planeChase'), ev = __ev, bad = t => { throw new Error('plane chase: ' + t); }, heat = () => ev('game.heat'), cops = () => ev('game.police.length'), told = window.__pcSt = [], out = [];
    if (C.active || C.pl || C.fighters.length || C.nearPlane(0, 0, 9)) bad('nobody is chased yet');
    if (!window.__pcPl) ev(`onHook('event', (n, d) => { if (n === 'chaseState') window.__pcSt.push(d.st); });
      wrap('updatePlane', next => function(dt){ const p = game.inPlane; if (p !== window.__pcPl) return next.apply(this, arguments); p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; return p.v; });
      wrap('planeCam', next => function(){ const p = game.inPlane; if (p !== window.__pcPl) return next.apply(this, arguments); camera.position.set(p.x - Math.sin(p.h) * 34, p.y + 11, p.z - Math.cos(p.h) * 34); camera.lookAt(p.x, p.y + 4, p.z); })`);
    const free = () => { __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); if (C.active || heat()) bad('a new game starts without a chase'); };
    const take = (o, src) => { free(); told.length = 0; window.__pcPl = Object.assign({ acKind: 'liner', mesh: ev('new THREE.Group()'), li: 0, x: 690, y: 0, z: 200, h: Math.PI, p: 0, r: 0, v: 0, vy: 0, thr: 0, crash: 0, airT: 0, taken: true, src, dmg: null }, o); ev(`game.inPlane = __pcPl; game.onFoot = false; game.ped.mesh.visible = false; gameEvent('planeTaken', { pl: __pcPl, src: '${src}' })`); return window.__pcPl; };
    // 1. taking it: two stars. In the air: three
    let P = take({}, 'gate'); if (!C.active || C.pl !== P || heat() !== 2) bad('two stars for taking a plane, not ' + heat()); if (!C.nearPlane(690, 215, 3) || C.nearPlane(720, 200, 9)) bad('how near is the plane?');
    __pump(120); if (!cops()) bad('no police car came'); Object.assign(P, { x: 1500, y: 200, z: -600, h: 0.6, v: 90 }); ev("gameEvent('planeAir', { pl: __pcPl })"); __pump(2); if (heat() !== 3 || !C.airborne) bad('three stars in the air, not ' + heat());
    // 2. in the air: no police cars, nobody is caught, one fighter jet that never comes too near
    __pump(60); const cars = cops(); let near = 1e9, most = 0; for (let i = 0; i < 240; i++){ __pump(10); if (cops() > cars) bad('a new police car while you fly'); if (ev('game.bustT')) bad('caught in the air'); most = Math.max(most, C.fighters.length); for (const F of C.fighters){ const d = Math.hypot(F.x - P.x, F.y - P.y, F.z - P.z); if (!(d >= 0) || !isFinite(F.h + F.p + F.r + F.v)) bad('the fighter has no place'); near = Math.min(near, d); } if (i === 119 && C.fighters.length !== (ev('game.raceCfg.diff') === 'hard' ? 2 : 1)) bad(C.fighters.length + ' fighters after 20 s'); }
    if (!most || near < 20 || near > 120) bad('fighters ' + most + ', nearest ' + near); if (!told.includes('fighters')) bad('nobody said the fighters are coming'); out.push(Math.round(near));
    // 3. land somewhere else, get out, run: free within a minute, and no money for it
    const cash = ev('game.cash'), A = ev('AIRPORTS')[3]; Object.assign(P, { x: A.rx, y: 0, z: A.rz0 + 80, h: 0, v: 0 }); ev("gameEvent('planeLanded', { pl: __pcPl, ap: 3 })"); __pump(5); if (C.airborne) bad('still in the air after landing');
    ev("game.inPlane = null; game.onFoot = true; game.ped.mesh.visible = true; Object.assign(game.ped, { x: __pcPl.x + 280, z: __pcPl.z + 285, y: 0 }); gameEvent('planeLeft', { pl: __pcPl, x: __pcPl.x, z: __pcPl.z })"); __pump(5); if (!ev('SLS.on') || ev('SLS.r') < 100) bad('no red circle round the plane');
    let t = 0; while (heat() > 0 && t < 60){ __pump(30); t += 0.5; } if (heat() || C.active || !told.includes('escaped')) bad('not free after a minute, stars ' + heat()); if (ev('game.cash') !== cash) bad('it paid money'); out.push(t);
    // 4. standing still beside a police car: caught
    P = take({}, 'gate'); __pump(400); if (!cops()) bad('no police car to be caught by'); t = 0; while (ev('state') === 'play' && t < 5){ if (!C.active) bad('the chase stopped too early'); ev("Object.assign(game.police[0], { x: __pcPl.x + 6, z: __pcPl.z, vx: 0, vz: 0 })"); __pump(6); t += 0.1; }
    if (ev('state') !== 'ahbust' || C.active || ev('game.inPlane')) bad('not caught: ' + ev('state')); if (!told.includes('busted')) bad('no word of being caught'); document.getElementById('ahBustPay').click(); __pump(30); if (heat()) bad('stars after the fine');
    // 5. a crash ends it
    P = take({ x: 1500, y: 200, z: -600, h: 0.6, v: 90 }, 'pax'); if (heat() !== 3) bad('three stars for taking it in the air'); __pump(1300); if (!C.fighters.length) bad('no fighter for the crash'); P.crash = 3; ev("gameEvent('planeCrash', { pl: __pcPl, why: 'sea' })"); __pump(420); if (heat() || C.active || C.fighters.length) bad('the chase goes on after a crash'); P.crash = 0;
    // 6. an ordinary chase in the city is as before: lost in about 21 seconds, and it pays
    free(); const c0 = ev('game.cash'); ev('setHeat(2)'); __pump(120); ev('Object.assign(game.player, { x: 1480, z: -1000, vx: 0, vz: 0 })'); t = 0; while (heat() > 0 && t < 60){ __pump(15); t += 0.25; } if (heat() || C.active || ev('game.cash') <= c0) bad('the ordinary chase: stars ' + heat() + ', paid ' + (ev('game.cash') - c0)); out.push(t, ev('game.cash') - c0);
    // 7. a display jet with two ordinary stars: they give up after 25 s, without fighters
    __pump(480); /* (let the slow getaway shot end first) */ __rr().openMenu(); document.getElementById('mFly').click(); __pump(10); ev('setHeat(2), game.inPlane.taken = true'); t = 0; while (heat() > 0 && t < 40){ ev('Object.assign(game.inPlane, { x: 1500, y: 300, z: 0, p: 0, r: 0, v: 170, h: 0 })'); __pump(15); t += 0.25; if (C.active || C.fighters.length) bad('fighters after a jet with ordinary stars'); } if (heat() || t < 20 || t > 30) bad('the jet: ' + t + ' s'); out.push(t);
    window.__pcPl = 1; free(); return ['plane chase', ...out];
  },
  async () => {
    // JET FIGHT: after a taken jet several police jets come and shoot; flares fool a missile, a hit costs health, and faster than sound they give up one by one
    const C = __ev('planeChase'), F = C.fight, ev = __ev, K = __rr().keys, bad = t => { throw new Error('jet fight: ' + t + ' · ' + JSON.stringify({ jets: C.fighters.map(f => f.st + Math.round(f.dist)), v: J && J.v, lost: F.S.lost, dmg: J && J.dmg })); };
    let J = null; __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); for (const k in K) K[k] = false; J = ev('planes')[0]; ev('enterPlane(planes[0])'); J.taken = true; ev("gameEvent('planeTaken', { pl: planes[0], src: 'jet' })");
    const fly = (until, s, v) => { for (let i = 0; i < s * 20; i++){ Object.assign(J, { y: 320, p: 0, r: 0, thr: 1, v }); if (Math.abs(J.x - 3000) > 5000 || Math.abs(J.z) > 5000) Object.assign(J, { h: Math.atan2(3000 - J.x, -J.z) }); if (until()) return true; __pump(3); } return false; };
    Object.assign(J, { x: 1800, z: -600, h: 0.6 }); if (!C.armed) bad('the jet was taken, but it is no fight'); const most = ev('game.raceCfg.diff') === 'easy' ? 2 : 3;
    if (!fly(() => C.fighters.length >= most && F.S.shots > 5, 75, 220)) bad('no fight'); if (ev('game.heat') < 3) bad('stars ' + ev('game.heat')); const n = C.fighters.length;
    ev('planeCrash').reset(J); F.S.misT = 0; if (!fly(() => F.missiles.some(m => m.on && !m.bait), 40, 220)) bad('no missile'); __pump(6); if (document.getElementById('pcMis').hidden) bad('no warning'); F.S.flares = 4; if (!F.flare() || F.S.flares !== 3 || F.missiles.some(m => m.on && !m.bait && !m.miss)) bad('the flares did not fool it');
    if (!fly(() => !F.missiles.some(m => m.on), 12, 220)) bad('the fooled missile never ends');
    { const fl = () => { const b = document.querySelector('#touch [data-af=jflr]'); document.body.classList.add('touch'); const v = getComputedStyle(b).display !== 'none'; document.body.classList.remove('touch'); return v; }; __pump(2); if (!fl()) bad('no FLARES button in the air'); F.S.aim = C.fighters[0]; for (let i = 0; i < 5; i++){ J.y = 15; J.p = 0; __pump(1); } if (!document.getElementById('pcMis').hidden && !F.missiles.some(m => m.on)) bad('the lock warning stays when you fly low'); }
    ev('planeCrash').reset(J); F.S.safe = 0; F.S.misT = 0; if (!fly(() => J.dmg && J.dmg.hp < 75, 60, 220)) bad('nothing ever hits'); ev('planeCrash').reset(J); F.S.misT = 99;
    F.S.heat = 0; if (!fly(() => { F.S.heat = 0; F.S.misT = 99; if (J.dmg && J.dmg.hp < 60) ev('planeCrash').reset(J); return !C.active; }, 40, 390)) bad('never lost them'); __pump(2); if (ev('game.heat')) bad('stars after getting away'); if (ev('game.inPlane') !== J || J.taken) bad('the jet is not yours to fly on');
    F.S.heat = 0.99; if (!fly(() => J.dmg && J.dmg.hp < 95, 8, 390)) bad('too hot, but nothing breaks'); ev('planeCrash').reset(J); __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); if (!document.getElementById('pcFight').hidden || document.body.classList.contains('pcArmed')) bad('the fight is still on the screen');
    return ['jet fight', n, 'shots', F.S.shots, 'hits', F.S.hits];
  },
  async () => {
    // CONTROL TOWER: cleared to take off, in the air, a warning and then a star when you stay low over the city, quiet when the police chase you, and off in Settings. And no road under the ground
    const ev = __ev, A = ev('atc'), el = document.getElementById('atc'), heat = () => ev('game.heat'), seen = [], bad = t => { throw new Error('control tower: ' + t + ' · ' + A.phase + ' · ' + seen.slice(-4).join(' / ')); }; let J = null;
    const fly = (until, s, o) => { for (let i = 0; i < s * 20; i++){ if (o) Object.assign(J, o); __pump(3); const t = el.hidden ? '' : el.textContent; if (t && seen[seen.length - 1] !== t) seen.push(t); if (until()) return true; } return false; }, said = r => seen.some(t => r.test(t));
    const go = () => { __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); for (const k in __rr().keys) __rr().keys[k] = false; ev('AC').rwy = null; J = ev('planes')[0]; ev('enterPlane(planes[0])'); J.taken = false; };
    go(); if (!fly(() => said(/Cleared for take-off runway/), 70)) bad('no clearance'); if (ev('AC').rwy === null) bad('the runway is not kept free');
    const air = { x: 900, z: -3000, y: 300, v: 110, h: 0.9, p: 0, r: 0, thr: 0.5, vy: 0 }; if (!fly(() => said(/radar contact/), 20, air)) bad('no radar'); if (!fly(() => ev('AC').rwy !== A.MINE, 5, air)) bad('the runway is never given back'); fly(() => false, 14, air);
    const low = { x: 200, z: 200, y: 90, v: 90, p: 0, r: 0 }; if (!fly(() => said(/minimum altitude/), 9, low)) bad('no warning'); if (heat()) bad('a star without a warning'); if (!fly(() => heat() === 1, 14, low)) bad('no star, ' + heat());
    go(); J.taken = true; ev("gameEvent('planeTaken', { pl: planes[0], src: 'jet' })"); if (!fly(() => said(/no clearance/), 8) || A.phase !== 'quiet') bad('no orders for a taken jet');
    go(); fly(() => !el.hidden, 5); document.getElementById('setAtc').click(); __pump(3); if (A.on || !el.hidden) bad('not off'); document.getElementById('setAtc').click(); if (!A.on) bad('not on'); document.getElementById('mFree').click(); __pump(5); if (!el.hidden) bad('still on the screen on the ground');
    const X = ev('LX'); let under = 0; for (const R of X.roads) for (let i = 1; i < R.n - 1; i++) for (const q of [-0.9, 0, 0.9]) if (X.terrH(R.x[i] + R.tz[i] * R.half * q, R.z[i] - R.tx[i] * R.half * q) > R.y[i] + 0.06) under++; if (under) bad(under + ' spots of road are under the ground');
    return ['control tower', seen.length];
  },
  async () => {
    // FAR ISLANDS: reset puts the car back on the island's own road, you can walk under the big wheel, a car floats off Star Isle, the tree has no invisible hill round it
    const ev = __ev, bad = t => { throw new Error('far islands: ' + t); }; __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); const p = ev('game.player'), out = [], I = ev('ISLANDS').slice(-5); if (I.length !== 5 || I.some(q => Math.hypot(q.x, q.z) < 9000)) bad('not five far islands');
    for (const q of I){ ev(`placePlayer(${q.x + 40}, ${q.z + 260}, 1)`); __pump(3); ev('resetCar()'); __pump(20); const d = Math.hypot(p.x - q.x, p.z - q.z); out.push(Math.round(d)); if (d < 295 || d > 318 || !ev('onLand')(p.x, p.z)) bad('reset on ' + q.name + ' goes ' + Math.round(d) + ' m from its middle'); }
    const F = I.find(q => /funfair/i.test(q.name)), S = I.find(q => /star/i.test(q.name)); ev(`placePlayer(${F.x + 166}, ${F.z - 45}, 0)`); for (let i = 0; i < 120; i++){ p.vz = 14; p.vx = 0; __pump(3); if (p.z > F.z + 5) break; } if (p.z < F.z) bad('an invisible wall beside the big wheel');
    ev(`placePlayer(${S.x + S.r - 12}, ${S.z}, Math.PI / 2)`); let wet = false; for (let i = 0; i < 80 && !wet; i++){ p.vx = 16; p.vz = 0; __pump(3); wet = !!p.onWater; } if (!wet) bad('the car does not float off Star Isle'); document.getElementById('mFree').click(); __pump(5); return ['far islands', ...out];
  },
  async () => {
    // PLANES TOGETHER: the real airliner, the crash and the chase in one go
    const L = __ev('liner'), C = __ev('planeChase'), ev = __ev, bad = t => { throw new Error('planes together: ' + t); }, heat = () => ev('game.heat');
    const take = () => { __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); ev('cine.active && endCine()'); L.take('gate', ev('AC.parked[0]')); __pump(45); ev('useAction()'); __pump(40); if (!L.active) bad('not in the plane'); };
    // a new plane is not a taken one: the police go home
    take(); if (!C.active || C.pl !== L.pl || heat() !== 2) bad('no chase, stars ' + heat()); L.respawn(); __pump(2); if (C.active || heat() || !L.active || L.pl.taken) bad('chased in a new plane');
    // a wing tip gone, then a big crash in the middle of the chase: slow motion, no stars, a new and whole plane
    take(); Object.assign(L.pl, { x: 1500, y: 200, z: -600, h: 0.6, v: 95, thr: 0.6, airT: 9 }); __pump(30); if (heat() !== 3 || !C.airborne) bad('three stars in the air, not ' + heat()); const old = L.pl, cash = ev('game.cash');
    ev('planeCrash').big(old, 'hit'); __pump(20); if (!ev('game.planeSlow') || !ev('planeCrash.busy')) bad('no slow motion'); __pump(340); if (L.pl === old || !L.active || L.pl.dmg || L.pl.crash) bad('no new plane'); if (heat() || C.active || ev('game.planeSlow') || ev('game.timeScale') < 0.95) bad('something is left of the crash'); if (ev('game.cash') > cash) bad('a crash paid money');
    // two hard landings: the wheels give way, it slides on its belly, the crew lifts it up again
    const P = L.pl, A = ev('AIRPORTS')[0], drop = () => Object.assign(P, { x: A.rx, z: A.rz1 - 60, y: 0.6, h: Math.PI, v: 60, vy: -9, p: -0.05, r: 0, airT: 9, thr: 0, flew: true }); drop(); __pump(6); if (!P.dmg || P.dmg.leg !== 1 || P.belly) bad('the first hard landing: ' + JSON.stringify(P.dmg)); drop(); __pump(40); if (P.dmg.leg !== 2 || P.belly !== 1 || !(P.mesh.position.y < P.y - 0.5)) bad('it does not lie on its belly');
    let t = 0; while (P.dmg && t < 40){ __pump(30); t += 0.5; } if (P.dmg || P.belly || P.v) bad('not repaired after ' + t + ' s');
    __rr().openMenu(); document.getElementById('mFree').click(); __pump(5); if (L.pl || ev('AC.parked').some(q => q.taken)) bad('the planes are not back'); return ['planes together', t];
  },
  async () => {
    // the pilot's deck of your own ship: there with C, the lamps tell the truth, a race gate is a place you can fly to, and it is gone in the chase view, the menu, the rocket and on Earth
    const R = __rr(), G = __ev('game'), save = JSON.stringify(G.save), cam = G.camMode, deck = () => { const r = __ev('SX.deck').rig; return !!r && r.visible; }, at = __ev('SX'), out = {};
    R.openMenu(); document.getElementById('mSpace').click(); __pump(5); if (!G.inSpace) __ev('enterSpace()'); at.use('fighter'); G.camMode = 3; __pump(20); const lamps = () => at.deck.rig.userData.LA.st.join('');
    out.shown = deck(); out.calm = lamps(); __ev('cycleTarget()'); G.save.space.ore.iron = at.ship.S.hold; __pump(20); out.lockFull = lamps(); G.save.space.ore.iron = 0; G.spaceTarget = null; __pump(3); out.off = lamps();
    G.camMode = 0; __pump(3); out.chase = deck(); G.camMode = 3; __pump(3); out.back = deck(); R.openMenu(); __pump(3); out.menuHud = !document.getElementById('sxHud').hidden || document.body.classList.contains('shipPov'); __ev('resume()'); __pump(3); at.use(null); __pump(3); out.rocket = deck(); __ev('leaveSpace()'); __pump(5); out.earth = deck();
    G.camMode = cam; G.save.space = JSON.parse(save).space; if (!G.save.space) delete G.save.space; const want = { shown: true, calm: '000000', lockFull: '001100', off: '000000', chase: false, back: true, menuHud: false, rocket: false, earth: false };
    if (JSON.stringify(out) !== JSON.stringify(want)) throw new Error('ship deck: ' + JSON.stringify(out)); return ['ship deck', out];
  },
  async () => {
    return ['errors', window.__errs.slice(0, 10)];
  },
];
