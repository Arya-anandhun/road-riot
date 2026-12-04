// @ts-nocheck — converted from src/legacy/190-garage-character-admin-intro-slots.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, TP, api, clamp, define, fmt, fmtR, game, gameEvent, keys, store } from '@core';

/** boots exactly where src/legacy/190-garage-character-admin-intro-slots.js used to run (src/modules/index.ts) */
export const slot = '190-garage-character-admin-intro-slots';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    rebuildShowCar: any;
    renderGarage: any;
    closeChar: any;
    readonly admin: any;
    adminLog: any;
    toggleAdmin: any;
    readonly HELP: any;
    runAdmin: any;
    readonly SLOTS: any;
    renderSlots: any;
    slotsCloud: any;
    finishRace: any;
  }
}

export function init(): void {
  const { carTag, nearestRoad, GFX_HIGH, renderer, GFX_ULTRA, scene, stationPark, HILL_TOP, RIMS, GLOWS, makeCar,
    freeObj, CARS, showScene, showGlow, LOOK, cleanLook, makePerson, COLORS, persist, UPGRADES, UP_COST, nosCap,
    acct, cloudBody, applyLook, equipCurrent, cpGroup, nextGroup, arrow, ord, setMuted, toBus, initAudio, blip,
    addCash, fmtCash, setHeat, placePlayer, openMenu } = LG;
  define({ rebuildShowCar: rebuildShowCarBase, renderGarage: renderGarageBase, runAdmin: runAdminBase });   // wrappable: wrap('rebuildShowCar', next => …)
  provide({ rebuildShowCar, renderGarage, closeChar, get admin(){ return admin; }, adminLog, toggleAdmin,
    get HELP(){ return HELP; }, runAdmin, get SLOTS(){ return SLOTS; }, renderSlots, slotsCloud, finishRace });
  /* ================= garage UI ================= */
  COLORS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw'; b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Paint ' + (i + 1)); b.onclick = () => { game.save.color = i; persist(); if (game.player && game.player.owned) game.player.mesh.userData.bodyMat.color.setHex(c); if (game.showCar) game.showCar.userData.bodyMat.color.setHex(c); renderGarage(); }; $('swatches').appendChild(b); });
  for (const [id, obj, key] of [['rims', RIMS, 'rim'], ['glows', GLOWS, 'glow']]) for (const k in obj){ const b = document.createElement('button'); b.className = 'pill'; b.textContent = k; b.dataset[key] = k; $(id).appendChild(b); }
  function rebuildShowCar(...a){ return api.rebuildShowCar.apply(this, a); }   // wrappable: wrap('rebuildShowCar', next => …)
  function rebuildShowCarBase(){
    if (game.showCar) freeObj(game.showCar);
    const spec = CARS.find(c => c.id === (game.showId || game.save.current)) || CARS[0], owned = game.save.owned.includes(spec.id);
    game.showCar = makeCar(spec, COLORS[!owned && spec.paint !== undefined ? spec.paint : game.save.color], 'show', showScene, { rim: RIMS[game.save.rim], glow: GLOWS[game.save.glow] });
    const ud = game.showCar.userData; if (ud.under) ud.under.material.opacity = ud.glow ? 0.22 : 0;
    showGlow.color.setHex(ud.glow || 0xffffff); showGlow.intensity = ud.glow ? 0.5 : 0;
    $('gShowName').textContent = spec.name + (owned ? '' : ' · ' + fmtR(spec.price));
  }
  function renderGarage(...a){ return api.renderGarage.apply(this, a); }   // wrappable: wrap('renderGarage', next => …)
  function renderGarageBase(){
    document.querySelectorAll('.pill').forEach(b => b.setAttribute('aria-pressed', b.dataset.rim ? b.dataset.rim === game.save.rim : b.dataset.glow === game.save.glow));
    $('gCash').textContent = fmtCash();
    document.querySelectorAll('.sw').forEach((b, k) => b.setAttribute('aria-pressed', k === game.save.color));
    const html = LG.garageCars().map(c => {
      const owned = game.save.owned.includes(c.id), cur = game.save.current === c.id, hand = Math.min(1, (c.grip / 12 + c.turn / 2.9) / 2);
      const btn = cur ? '<button class="btn" disabled>Driving</button>' : owned ? `<button class="btn primary" data-sel="${c.id}">Drive this</button>` : `<button class="btn${game.cash >= c.price ? ' primary' : ''}" data-buy="${c.id}" ${game.cash >= c.price ? '' : 'disabled'}>Buy ${fmtR(c.price)}</button>`;
      return `<div class="carCard${cur ? ' cur' : ''}" data-id="${c.id}"><b>${c.name}</b><small class="hgTag">${carTag(c, owned)}</small><p>${c.desc}</p>
      <div class="stat">Top speed<span class="track"><i style="width:${Math.min(100, c.max / 120 * 100)}%"></i></span><em>${Math.round(c.max * 3.6)}</em></div>
      <div class="stat">Acceleration<span class="track"><i style="width:${Math.min(100, c.accel / 44 * 100)}%"></i></span><em>${Math.min(10, Math.round(c.accel / 44 * 10))}/10</em></div>
      <div class="stat">Handling<span class="track"><i style="width:${hand * 100}%"></i></span><em>${Math.round(hand * 10)}/10</em></div>${btn}</div>`;
    }).join('');
    $('gCars').innerHTML = html;
    $('gUps').innerHTML = UPGRADES.map(u => { const lv = game.save.up[u.key], cost = UP_COST[lv];
      return `<div class="up"><b>${u.name}</b><p>${u.desc}</p><div class="pips">${[0, 1, 2].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>${lv >= 3 ? '<button class="btn" disabled>Maxed</button>' : `<button class="btn${game.cash >= cost ? ' primary' : ''}" data-up="${u.key}" ${game.cash >= cost ? '' : 'disabled'}>Level ${lv + 1} · ${fmtR(cost)}</button>`}</div>`; }).join('');
  }
  $('garage').addEventListener('click', e => {
    const card = e.target.closest('.carCard');
    if (card && !e.target.closest('button')){ game.showId = card.dataset.id; rebuildShowCar(); return; }
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.rim || b.dataset.glow){ if (b.dataset.rim) game.save.rim = b.dataset.rim; else game.save.glow = b.dataset.glow; persist(); rebuildShowCar(); if (game.mode && game.player && game.player.owned && !game.onFoot) equipCurrent(); renderGarage(); return; }
    if (b.dataset.buy){ const c = CARS.find(x => x.id === b.dataset.buy); if (game.cash >= c.price){ addCash(-c.price); game.save.owned.push(c.id); game.save.current = c.id; if (c.paint !== undefined) game.save.color = c.paint; persist(); if (game.state === 'garage' && game.mode) equipCurrent(); blip(990, .2, 'triangle'); } }
    if (b.dataset.buy || b.dataset.sel){ game.showId = b.dataset.buy || b.dataset.sel; setTimeout(rebuildShowCar, 0); }
    if (b.dataset.sel){ game.save.current = b.dataset.sel; persist(); if (game.mode) equipCurrent(); blip(700, .1, 'triangle'); }
    if (b.dataset.up){ const lv = game.save.up[b.dataset.up], cost = UP_COST[lv]; if (game.cash >= cost){ addCash(-cost); game.save.up[b.dataset.up]++; persist(); game.nos = nosCap(); blip(1200, .15, 'triangle'); } }
    renderGarage();
  });

  /* ================= character screen ================= */
  game.showPerson = null;
  function rebuildShowPerson(){ if (game.showPerson) freeObj(game.showPerson); game.showPerson = makePerson(0, cleanLook(game.save.look)); scene.remove(game.showPerson); showScene.add(game.showPerson); game.showPerson.userData.blob.visible = false; }
  const hex6 = c => '#' + c.toString(16).padStart(6, '0');
  const C_GROUPS = [
    ['Skin', 'skin', LOOK.skin.map((c, i) => [i, hex6(c)])],
    ['Hair', 'style', LOOK.style.map(v => [v])],
    ['Hair colour', 'hair', LOOK.hair.map(c => [c, hex6(c)])],
    ['Hat', 'hat', LOOK.hat.map(v => [v])],
    ['Hat colour', 'hatCol', LOOK.cloth.map(c => [c, hex6(c)])],
    ['Glasses', 'glasses', LOOK.glasses.map(v => [v])],
    ['Top', 'shirt', LOOK.cloth.map(c => [c, hex6(c)])],
    ['Trousers', 'pants', LOOK.cloth.map(c => [c, hex6(c)])],
    ['Shoes', 'shoes', LOOK.cloth.map(c => [c, hex6(c)])],
  ];
  function renderChar(){
    const L = cleanLook(game.save.look);
    $('cName').textContent = game.netName;
    $('cOpts').replaceChildren(...C_GROUPS.map(([label, key, opts]) => {
      const row = document.createElement('div'); row.className = 'swatches';
      row.appendChild(Object.assign(document.createElement('span'), { textContent: label }));
      for (const [v, col] of opts){
        const b = document.createElement('button'); b.type = 'button';
        if (col){ b.className = 'csw'; b.style.background = col; b.setAttribute('aria-label', label + ' ' + col); } else { b.className = 'cpill'; b.textContent = v; }
        b.setAttribute('aria-pressed', L[key] === v);
        b.onclick = () => { game.save.look = Object.assign(cleanLook(game.save.look), { [key]: v }); persist(); rebuildShowPerson(); renderChar(); blip(880, .05, 'triangle'); };
        row.appendChild(b);
      }
      return row;
    }));
  }
  function openChar(){ document.body.classList.add('inGarage'); game.state = 'character'; if (game.showCar) game.showCar.visible = false; rebuildShowPerson(); $('menu').hidden = true; $('charEd').hidden = false; $('touch').hidden = true; renderChar(); }
  function closeChar(){ document.body.classList.remove('inGarage'); $('charEd').hidden = true; if (game.showPerson){ showScene.remove(game.showPerson); game.showPerson = null; } if (game.showCar) game.showCar.visible = true; applyLook(); openMenu(); }
  $('mChar').onclick = () => openChar();
  $('cClose').onclick = () => closeChar();
  $('cRandom').onclick = () => {
    const pk = a => a[Math.floor(Math.random() * a.length)];
    game.save.look = { skin: Math.floor(Math.random() * LOOK.skin.length), hair: pk(LOOK.hair), style: pk(LOOK.style), hat: pk(LOOK.hat), hatCol: pk(LOOK.cloth), glasses: pk(LOOK.glasses), shirt: pk(LOOK.cloth), pants: pk(LOOK.cloth), shoes: pk(LOOK.cloth) };
    persist(); rebuildShowPerson(); renderChar(); blip(990, .08, 'triangle');
  };

  /* ================= admin console ================= */
  const admin = { god: false, infNitro: false, speed: 1 };
  function setInfMoney(on){ game.infMoney = on; store.set('roadRiot.infMoney', on ? '1' : '0'); $('moneyBtn').textContent = 'Infinite money: ' + (on ? 'On' : 'Off'); addCash(0); if (game.state === 'garage') renderGarage(); }
  function adminLog(msg, cls){ const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; const L = $('adminLog'); L.appendChild(d); while (L.children.length > 30) L.firstChild.remove(); L.scrollTop = L.scrollHeight; }
  // the console only opens up after the secret password (kept as a hash so it can't be read in the code);
  // once unlocked it stays unlocked in this browser
  const ADMIN_KEY = 'pg6i1', adminHash = t => { let h = 0x811c9dc5; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  game.adminOk = store.get('roadRiot.adminOk') === ADMIN_KEY;
  function toggleAdmin(force){
    const el = $('admin'), open = force !== undefined ? force : el.hidden; el.hidden = !open;
    for (const k in keys) keys[k] = false;
    // the game pauses while the console is open, so nothing happens to you while you type
    if (open && game.state === 'play') game.state = 'admin'; else if (!open && game.state === 'admin') game.state = 'play';
    if (open) LG.renderAbuse();
    if (open){ if (!$('adminLog').children.length) adminLog(game.adminOk ? 'Admin console. Type help to see every command.' : 'Admin console is locked. Type the secret password.', 'dim'); $('adminIn').focus(); setTimeout(() => $('adminIn').focus(), 0); } else $('adminIn').blur();
  }
  const MULT = { k: 1e3, thousand: 1e3, l: 1e5, lakh: 1e5, cr: 1e7, crore: 1e7, m: 1e6, million: 1e6, b: 1e9, billion: 1e9, t: 1e12, trillion: 1e12 };
  function parseAmount(s){ const m = s.replace(/[,₹$\s]/g, '').toLowerCase().match(/^(\d*\.?\d+)([a-z]*)$/); if (!m) return NaN; const mul = m[2] ? MULT[m[2]] : 1; return mul ? parseFloat(m[1]) * mul : NaN; }
  Object.assign(TP, { hill: [400, 470, 0], viewpoint: [HILL_TOP.x, HILL_TOP.z + 6, Math.PI], marina: [530, 140, 0], lighthouse: [530, 140, 0], airport: [660, -380, Math.PI], city: [4.5, 40, 0], park: [-150, -505, Math.PI], garage: [84.5, 75, Math.PI], beach: [530, 0, 0], flamingo: [515, -300, Math.PI], bridge: [600, -515, 2.16], sakura: [-315.5, 0, 0], downtown: [164.5, 100, Math.PI] });
  if (stationPark) TP.central = [stationPark.x0 + stationPark.S / 2 + 4.5, nearestRoad(stationPark.z0 + stationPark.S) + 30, Math.PI];
  const HELP = ['money <amount>  · e.g. money 500 trillion, money 2 crore', 'infinite  · infinite money on/off', 'unlock  · own every car', 'maxup  · max every upgrade', 'god  · police can\'t bust you, tyres can\'t burst', 'nitro  · infinite nitro on/off', 'speed <1-3>  · speed multiplier', 'wanted <0-5>  · set police stars', 'time <0-24>  · set the clock, e.g. time 18', 'rain on  |  rain off', 'tp city | park | garage | beach | flamingo | bridge | rocket | sakura | downtown | airport | sakuraisle | dune | frost | ember | docks | jungle | canyon | atoll', 'heal  · fix tyres and reset a stuck jump', 'abuse <event>  · meteor, money, lowgrav, giant, disco, carrain, flood, copcars, tornado', 'stop  · stop all events', 'fly / fast / invis  · admin powers on/off', 'tank  · drive a tank (J fires)', 'spawn <car> / drive <car>  · any car next to you, e.g. drive kaze', 'clear  · clear this log'];
  function runAdmin(...a){ return api.runAdmin.apply(this, a); }   // wrappable: wrap('runAdmin', next => …)
  function runAdminBase(line){
    const [cmd, ...rest] = line.trim().split(/\s+/), arg = rest.join(' '); if (!cmd) return;
    if (!game.adminOk){
      adminLog('› ' + '•'.repeat(Math.min(12, line.length)), 'dim');
      if (adminHash(line.trim()) === ADMIN_KEY){ game.adminOk = true; setTimeout(LG.renderAbuse, 0); setTimeout(LG.hintKeys, 0); store.set('roadRiot.adminOk', ADMIN_KEY); adminLog('Unlocked! Type help to see every command.', 'ok'); }
      else adminLog('Wrong password.', 'bad');
      return;
    }
    adminLog('› ' + line, 'dim');
    const ok = m => adminLog(m, 'ok'), bad = m => adminLog(m, 'bad');
    switch (cmd.toLowerCase()){
      case 'help': HELP.forEach(h => adminLog(h)); break;
      case 'money': case 'cash': { const n = parseAmount(arg); if (!isFinite(n) || n < 0) return bad('Try: money 20000 trillion'); game.cash = n; addCash(0); ok(`Cash set to ${fmtR(game.cash)}`); break; }
      case 'infinite': case 'inf': setInfMoney(!game.infMoney); ok('Infinite money ' + (game.infMoney ? 'ON' : 'OFF')); break;
      case 'unlock': game.save.owned = CARS.map(c => c.id); persist(); ok('Every car unlocked. Pick one in the garage.'); break;
      case 'maxup': for (const u of UPGRADES) game.save.up[u.key] = 3; persist(); game.nos = nosCap(); ok('Every upgrade maxed.'); break;
      case 'abuse': { const k = Object.keys(LG.ABUSE_EV).find(e => e === arg.toLowerCase() || LG.ABUSE_EV[e].name.toLowerCase() === arg.toLowerCase()); if (!k) return bad('Events: ' + Object.keys(LG.ABUSE_EV).join(', ')); LG.abuseSend(k); ok(LG.ABUSE_EV[k].name + ' started' + (LG.ABUSE.all && game.netRoom ? ' for everyone' : '')); break; }
      case 'stop': for (const k in LG.ABUSE.t) if (LG.ABUSE.t[k] > 0) LG.abuseEnd(k); ok('All events stopped'); break;
      case 'fly': case 'fast': case 'invis': case 'tank': LG.abusePower(cmd.toLowerCase()); ok(LG.ABUSE_POW[cmd.toLowerCase()] + (cmd.toLowerCase() === 'tank' ? '' : LG.ABUSE[cmd.toLowerCase()] ? ' ON' : ' OFF')); break;
      case 'spawn': case 'drive': if (LG.abuseSpawn(arg.toLowerCase(), cmd.toLowerCase() === 'drive')) ok((cmd.toLowerCase() === 'drive' ? 'Driving ' : 'Spawned ') + arg); break;
      case 'god': admin.god = !admin.god; ok('God mode ' + (admin.god ? 'ON' : 'OFF')); break;
      case 'nitro': admin.infNitro = !admin.infNitro; ok('Infinite nitro ' + (admin.infNitro ? 'ON' : 'OFF')); break;
      case 'speed': { const n = parseFloat(arg); if (!(n >= 1 && n <= 3)) return bad('Use a number from 1 to 3, e.g. speed 2'); admin.speed = n; ok(`Speed x${n}`); break; }
      case 'wanted': { const n = parseInt(arg, 10); if (!(n >= 0 && n <= 5)) return bad('Use 0 to 5'); if (game.mode !== 'free') return bad('Only works in Free Roam'); if (game.mission && n > 0) return bad('Finish or quit the mission first (X)'); setHeat(n); ok(`Wanted level ${n}`); break; }
      case 'time': { const n = parseFloat(arg); if (!(n >= 0 && n <= 24)) return bad('Use 0 to 24, e.g. time 18'); game.dayT = (n / 24) % 1; game.skyTimer = 0; ok(`Clock set to ${n}:00`); break; }
      case 'rain': game.WX.manual = true; if (arg === 'on'){ game.rainTarget = 1; game.rainI = 1; game.weatherT = 600; ok('Rain on'); } else if (arg === 'off'){ game.rainTarget = 0; game.rainI = 0; game.weatherT = 600; ok('Rain off'); } else bad('Type rain on or rain off'); break;
      case 'tp': { const isl = { sakuraisle: 0, dune: 1, frost: 2, ember: 3, docks: 4, jungle: 5, canyon: 6, atoll: 7 }[arg.toLowerCase()]; const p = isl !== undefined ? [LG.ISLANDS[isl].carSpot[0] + 10, LG.ISLANDS[isl].carSpot[1], 0] : TP[arg.toLowerCase()]; if (!p) return bad('Places: ' + Object.keys(TP).join(', ') + ', sakuraisle, dune, frost, ember, docks, jungle, canyon, atoll'); if (!game.mode || !game.player) return bad('Start Free Roam first'); if (game.mode === 'race') return bad('Not during a race'); if (game.inPlane) return bad('Get out of the plane first'); if (game.onFoot) Object.assign(game.ped, { x: p[0], z: p[1], h: p[2], vx: 0, vz: 0 }); else { game.loopRun = null; placePlayer(p[0], p[1], p[2]); } ok('Teleported to ' + arg.toLowerCase()); break; }
      case 'heal': if (game.player){ LG.repairCar(game.player); game.player.burst = 0; game.player.y = 0; game.player.vy = 0; game.loopRun = null; } ok('Car fixed'); break;
      case 'clear': $('adminLog').innerHTML = ''; break;
      default: bad(`Unknown command "${cmd}". Type help.`);
    }
  }
  $('adminForm').addEventListener('submit', e => { e.preventDefault(); const v = $('adminIn').value; $('adminIn').value = ''; runAdmin(v); });
  $('adminIn').addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === '`'){ e.preventDefault(); toggleAdmin(false); } });
  $('adminBtn').onclick = () => toggleAdmin(true);
  $('moneyBtn').onclick = () => setInfMoney(!game.infMoney);
  setInfMoney(game.infMoney);
  $('soundBtn').onclick = () => { initAudio(); setMuted(!game.muted); };
  /* ================= tribute intro =================
     A red car drives away down the beach road into the sunset, with a thank-you to everyone who loves to drive.
     It plays the first time the game opens (any key or tap skips it) and again from the "Watch intro" button */
  // the intro's music: a slow, gentle piece written for this game (soft piano over warm chords, with lots of echo)
  function introMusic(){
    if (!game.actx) return null;
    const A = game.actx, t0 = A.currentTime + 0.15, beat = 60 / 72, bar = beat * 4, f = m => 440 * Math.pow(2, (m - 69) / 12);
    const out = A.createGain(); out.gain.setValueAtTime(0.0001, A.currentTime); out.gain.exponentialRampToValueAtTime(0.9, t0 + 1.5); toBus(out, 0.6);
    const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(out);
    const nodes = [];
    const note = (type, m, t, dur, vol, att, dest, detune) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f(m); if (detune) o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest || lp); o.start(t); o.stop(t + dur + 0.05); nodes.push(o); };
    // a soft piano: a clean tone with a quiet overtone, struck and slowly fading
    const piano = (m, t, dur, vol) => { note('sine', m, t, dur, vol, 0.008); note('triangle', m + 12, t, dur * 0.45, vol * 0.18, 0.006); note('sine', m + 19, t, dur * 0.25, vol * 0.06, 0.004); };
    const padF = A.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 650; padF.connect(out);
    const chords = [[50, [62, 66, 69, 73]], [47, [62, 66, 69, 71]], [43, [59, 62, 66, 67]], [45, [61, 64, 67, 69]], [43, [59, 62, 66, 71]], [45, [61, 64, 69, 73]], [50, [62, 66, 69, 74]]];
    const tune = [[], [[81, 2], [78, 2]], [[79, 1], [78, 1], [76, 2]], [[76, 2], [73, 2]], [[71, 2], [74, 2]], [[76, 3], [73, 1]], [[74, 4]]];
    chords.forEach(([bass, ch], i) => {
      const tb = t0 + i * bar, last = i === chords.length - 1, len = last ? bar * 1.6 : bar;
      note('sine', bass - 12, tb, len + 0.4, 0.09, 0.08);
      for (const m of ch.slice(0, 3)) for (const d of [-7, 7]) note('sawtooth', m - 12, tb, len + 0.8, 0.012, 1.0, padF, d);
      if (!last) [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, j) => piano(ch[k], tb + j * beat / 2, 1.6, 0.045 + (j === 0 ? 0.02 : 0)));
      let tt = tb; for (const [m, b] of tune[i]){ piano(m, tt, b * beat + 1.2, 0.07); tt += b * beat; }
    });
    return { stop(){ const t = A.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      setTimeout(() => { for (const o of nodes) try { o.stop(); } catch (e){} out.disconnect(); }, 1000); } };
  }
  const intro = (() => {
    const el = $('intro'), cv = $('introCv'), ctx = cv.getContext('2d'), L1 = $('introL1'), L2 = $('introL2'), BG = $('introBig'), MEM = $('introMem'), TT = $('introTitle');
    let on = false, t0 = 0, raf = 0, W = 0, H = 0, endT = 0, music = null;
    const DUR = 22;
    let DPR = 1, failed = 0;
    // keep the picture a sensible size (big screens and some browsers run out of canvas memory and go blank or white)
    function size(){ W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); DPR = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(3.5e6 / (W * H))); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // a palm tree silhouette: a curved trunk and drooping fronds
    function palm(x, yb, h, lean){
      ctx.strokeStyle = '#1a0a1e'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, h * 0.05);
      const tx = x + lean * h * 0.35, ty = yb - h; ctx.beginPath(); ctx.moveTo(x, yb); ctx.quadraticCurveTo(x + lean * h * 0.05, yb - h * 0.6, tx, ty); ctx.stroke();
      ctx.lineWidth = Math.max(1, h * 0.035);
      for (let k = 0; k < 7; k++){ const a = -Math.PI / 2 + (k - 3) * 0.55 + lean * 0.2, r = h * (0.42 + (k % 2) * 0.08);
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * r * 0.7, ty + Math.sin(a) * r * 0.55 - h * 0.05, tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.3 + h * 0.18); ctx.stroke(); }
    }
    // the car seen from behind: an original red sports coupe with wide hips, a rear wing and a slim light bar.
    // The sun is in front of it, so the back is a little shaded, with the sunset reflecting off the paint
    function car(cx, yb, s, t){
      const w = s, h = s * 0.42, rr = (x, y, ww, hh, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, ww, hh, r) : ctx.rect(x, y, ww, hh); };
      ctx.save(); ctx.translate(cx, yb);
      // red glow from the tail lights on the road, and the shadow under the car
      const rg = ctx.createRadialGradient(0, -h * 0.02, 0, 0, -h * 0.02, Math.max(1, w * 0.75)); rg.addColorStop(0, 'rgba(255,40,70,.25)'); rg.addColorStop(1, 'rgba(255,40,70,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, h * 0.02, Math.max(0.5, w * 0.75), Math.max(0.5, h * 0.22), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(8,0,10,.6)'; ctx.beginPath(); ctx.ellipse(0, -h * 0.01, w * 0.58, h * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      // the body
      const body = () => { ctx.beginPath(); ctx.moveTo(-w * 0.5, -h * 0.14); ctx.lineTo(-w * 0.5, -h * 0.46); ctx.quadraticCurveTo(-w * 0.49, -h * 0.6, -w * 0.38, -h * 0.62); ctx.lineTo(-w * 0.31, -h * 0.63);
        ctx.quadraticCurveTo(-w * 0.26, -h * 0.98, -w * 0.12, -h); ctx.lineTo(w * 0.12, -h); ctx.quadraticCurveTo(w * 0.26, -h * 0.98, w * 0.31, -h * 0.63); ctx.lineTo(w * 0.38, -h * 0.62);
        ctx.quadraticCurveTo(w * 0.49, -h * 0.6, w * 0.5, -h * 0.46); ctx.lineTo(w * 0.5, -h * 0.14); ctx.quadraticCurveTo(w * 0.5, -h * 0.05, w * 0.44, -h * 0.05); ctx.lineTo(-w * 0.44, -h * 0.05); ctx.quadraticCurveTo(-w * 0.5, -h * 0.05, -w * 0.5, -h * 0.14); ctx.closePath(); };
      // side mirrors poking out
      ctx.fillStyle = '#b81a2a'; for (const sx of [-1, 1]){ rr(sx > 0 ? w * 0.36 : -w * 0.46, -h * 0.79, w * 0.1, h * 0.07, w * 0.02); ctx.fill(); }
      const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#ff8f84'); g.addColorStop(0.4, '#e3283a'); g.addColorStop(0.75, '#a3121f'); g.addColorStop(1, '#4a0810');
      body(); ctx.fillStyle = g; ctx.fill();
      ctx.save(); body(); ctx.clip();
      // the sunset reflecting in the paint: a warm band across the hips and a glint that slides across
      const band = ctx.createLinearGradient(0, -h * 0.66, 0, -h * 0.42); band.addColorStop(0, 'rgba(255,170,120,0)'); band.addColorStop(0.45, 'rgba(255,150,130,.38)'); band.addColorStop(1, 'rgba(160,60,120,0)');
      ctx.fillStyle = band; ctx.fillRect(-w, -h * 0.66, w * 2, h * 0.24);
      const gx = (((t * 0.22) % 1.6) - 0.8) * w; ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(gx - w * 0.03, -h); ctx.lineTo(gx + w * 0.05, -h); ctx.lineTo(gx + w * 0.11, 0); ctx.lineTo(gx + w * 0.03, 0); ctx.fill();
      // panel lines: the boot lid and the shoulder crease
      ctx.strokeStyle = 'rgba(60,0,12,.6)'; ctx.lineWidth = Math.max(1, s * 0.004);
      ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.6); ctx.lineTo(w * 0.34, -h * 0.6); ctx.moveTo(-w * 0.3, -h * 0.6); ctx.lineTo(-w * 0.28, -h * 0.4); ctx.lineTo(w * 0.28, -h * 0.4); ctx.lineTo(w * 0.3, -h * 0.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,235,240,.55)'; ctx.beginPath(); ctx.moveTo(-w * 0.49, -h * 0.47); ctx.quadraticCurveTo(-w * 0.45, -h * 0.58, -w * 0.36, -h * 0.6); ctx.moveTo(w * 0.49, -h * 0.47); ctx.quadraticCurveTo(w * 0.45, -h * 0.58, w * 0.36, -h * 0.6); ctx.stroke();
      ctx.restore();
      // wide tyres with tread lines rolling round
      for (const sx of [-1, 1]){
        const x0 = sx > 0 ? w * 0.32 : -w * 0.48; rr(x0, -h * 0.24, w * 0.16, h * 0.24, w * 0.025); ctx.fillStyle = '#141016'; ctx.fill();
        ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(70,55,75,.8)'; ctx.lineWidth = Math.max(1, h * 0.012);
        const per = h * 0.045, off = (t * 40) % per; for (let y = -h * 0.24 - off; y < 0; y += per){ ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w * 0.16, y + per * 0.4); ctx.stroke(); }
        ctx.restore();
      }
      // rear window with the sunset glowing through, two seat headrests inside, and a little brake light on top
      const gw = ctx.createLinearGradient(0, -h * 0.95, 0, -h * 0.67); gw.addColorStop(0, '#ffc080'); gw.addColorStop(0.55, '#c0607a'); gw.addColorStop(1, '#3a1a3a');
      const win = () => { ctx.beginPath(); ctx.moveTo(-w * 0.26, -h * 0.67); ctx.quadraticCurveTo(-w * 0.21, -h * 0.94, -w * 0.09, -h * 0.94); ctx.lineTo(w * 0.09, -h * 0.94); ctx.quadraticCurveTo(w * 0.21, -h * 0.94, w * 0.26, -h * 0.67); ctx.closePath(); };
      win(); ctx.fillStyle = gw; ctx.fill();
      ctx.save(); win(); ctx.clip(); ctx.fillStyle = 'rgba(30,10,30,.85)'; for (const sx of [-1, 1]){ rr(sx * w * 0.1 - w * 0.06, -h * 0.86, w * 0.12, h * 0.2, w * 0.03); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,240,230,.25)'; ctx.lineWidth = Math.max(1, s * 0.003); for (let k = 1; k < 5; k++){ ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * (0.69 + k * 0.045)); ctx.lineTo(w * 0.22, -h * (0.69 + k * 0.045)); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(40,20,40,.9)'; ctx.lineWidth = Math.max(1, s * 0.008); win(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,205,160,.95)'; ctx.lineWidth = Math.max(1, s * 0.01); ctx.beginPath(); ctx.moveTo(-w * 0.29, -h * 0.7); ctx.quadraticCurveTo(-w * 0.23, -h * 1.0, -w * 0.11, -h * 1.0); ctx.lineTo(w * 0.11, -h * 1.0); ctx.quadraticCurveTo(w * 0.23, -h * 1.0, w * 0.29, -h * 0.7); ctx.stroke();
      // rear wing on two struts
      ctx.fillStyle = '#2a1e2e'; for (const sx of [-1, 1]) ctx.fillRect(sx * w * 0.24 - w * 0.012, -h * 0.71, w * 0.024, h * 0.1);
      const wg = ctx.createLinearGradient(0, -h * 0.75, 0, -h * 0.69); wg.addColorStop(0, '#ff8578'); wg.addColorStop(1, '#7a0c16'); ctx.fillStyle = wg;
      rr(-w * 0.42, -h * 0.75, w * 0.84, h * 0.055, w * 0.01); ctx.fill(); ctx.fillStyle = '#2a1e2e'; for (const sx of [-1, 1]) ctx.fillRect(sx * w * 0.42 - (sx > 0 ? w * 0.012 : 0), -h * 0.79, w * 0.012, h * 0.1);
      // tail lights: a slim bar across the back and bright hooked ends, glowing
      ctx.fillStyle = '#1c0a10'; rr(-w * 0.485, -h * 0.59, w * 0.97, h * 0.17, h * 0.04); ctx.fill();
      ctx.save(); ctx.shadowColor = '#ff2a40'; ctx.shadowBlur = s * 0.09;
      ctx.fillStyle = '#c0182c'; rr(-w * 0.45, -h * 0.545, w * 0.9, h * 0.05, h * 0.02); ctx.fill();
      ctx.fillStyle = '#ff4a5e'; for (const sx of [-1, 1]){ ctx.beginPath(); const x1 = sx * w * 0.47, x2 = sx * w * 0.3; ctx.moveTo(x1, -h * 0.57); ctx.lineTo(x2, -h * 0.57); ctx.lineTo(x2, -h * 0.5); ctx.lineTo(x1 - sx * w * 0.04, -h * 0.5); ctx.lineTo(x1 - sx * w * 0.04, -h * 0.44); ctx.lineTo(x1, -h * 0.44); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = '#ffd0d6'; for (const sx of [-1, 1]) ctx.fillRect(sx > 0 ? w * 0.31 : -w * 0.46, -h * 0.548, w * 0.15, Math.max(1, h * 0.012));
      ctx.fillStyle = 'rgba(255,90,100,.9)'; ctx.fillRect(-w * 0.07, -h * 0.955, w * 0.14, Math.max(1, h * 0.014));
      // a blank number plate and the dark lower bumper with diffuser fins
      ctx.fillStyle = '#efe8f0'; rr(-w * 0.11, -h * 0.37, w * 0.22, h * 0.11, w * 0.008); ctx.fill();
      ctx.fillStyle = '#20141f'; ctx.beginPath(); ctx.moveTo(-w * 0.3, -h * 0.21); ctx.lineTo(w * 0.3, -h * 0.21); ctx.lineTo(w * 0.28, -h * 0.05); ctx.lineTo(-w * 0.28, -h * 0.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,100,125,.6)'; ctx.lineWidth = Math.max(1, s * 0.004); for (let k = -2; k <= 2; k++){ ctx.beginPath(); ctx.moveTo(k * w * 0.05, -h * 0.2); ctx.lineTo(k * w * 0.052, -h * 0.06); ctx.stroke(); }
      // twin exhaust pipes each side, glowing a little inside
      const pipes = [-0.235, -0.165, 0.165, 0.235];
      for (const px of pipes){ const x = px * w, y = -h * 0.12, r = w * 0.027;
        ctx.fillStyle = '#d8d0dc'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
        const pg = ctx.createRadialGradient(x, y, 0, x, y, r * 0.75); pg.addColorStop(0, 'rgba(255,120,60,.8)'); pg.addColorStop(1, '#120a12'); ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r * 0.56, 0, 0, Math.PI * 2); ctx.fill(); }
      // exhaust heat: soft puffs drifting up and fading, and a shimmer of hot air
      for (let i = 0; i < 14; i++){ const L = 1.3, age = (t + i * L / 14) % L, k = age / L, px = pipes[i % 4] * w;
        ctx.fillStyle = `rgba(225,205,225,${(0.16 * (1 - k) * Math.min(1, k * 6)).toFixed(3)})`; ctx.beginPath();
        ctx.arc(px + Math.sin(i * 7.3 + t) * w * 0.04 * k, -h * 0.12 - k * h * 0.3, w * (0.02 + k * 0.09), 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,220,200,.12)'; ctx.lineWidth = Math.max(1, s * 0.006);
      for (const px of [-0.2, 0.2]) for (let k = 0; k < 3; k++){ ctx.beginPath(); for (let j = 0; j <= 10; j++){ const yy = -h * (0.16 + j * 0.03 + k * 0.02), xx = px * w + Math.sin(j * 1.3 + t * 9 + k * 2) * w * 0.012; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
      ctx.restore();
    }
    function introFrame(now){
      if (!on) return;
      const t = (now - t0) / 1000; raf = requestAnimationFrame(introFrame);
      // start every frame clean: normal blending, no shadow, no leftover moves, on a solid dark background
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.fillStyle = '#140a26'; ctx.fillRect(0, 0, W, H);
      try { drawScene(t); } catch (e){ failed++; cv.width = cv.width; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#140a26'; ctx.fillRect(0, 0, W, H); }   // a drawing error wipes the canvas's settings so the next frame starts fresh
      L1.classList.toggle('on', t > 2 && t < 6); BG.classList.toggle('on', t > 7 && t < 12.4); L2.classList.toggle('on', t > 8.6 && t < 12.4); MEM.classList.toggle('on', t > 13.2 && t < 17); TT.classList.toggle('on', t > 17.8 && t < DUR - 1.2);
      if (t > DUR) close();
    }
    function drawScene(t){
      const hy = H * 0.56, sunR = Math.min(W, H) * 0.14, sunY = hy - sunR * (0.55 - t * 0.012);
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, '#140a26'); sky.addColorStop(0.45, '#4a1a52'); sky.addColorStop(0.78, '#c8466a'); sky.addColorStop(1, '#ffa070');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 1);
      // a few early stars high up, twinkling
      ctx.fillStyle = '#fff0fa'; for (let i = 0; i < 40; i++){ ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + i * 2.1); ctx.fillRect(((i * 0.618) % 1) * W, ((i * 0.381) % 1) * hy * 0.4, 1.5, 1.5); } ctx.globalAlpha = 1;
      // sun with a big soft glow
      const glow = ctx.createRadialGradient(W / 2, sunY, sunR * 0.5, W / 2, sunY, sunR * 4.5); glow.addColorStop(0, 'rgba(255,190,120,.55)'); glow.addColorStop(1, 'rgba(255,120,100,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, hy);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hy); ctx.clip();
      const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR); sg.addColorStop(0, '#fff4c8'); sg.addColorStop(0.6, '#ffc070'); sg.addColorStop(1, '#ff7a5a');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W / 2, sunY, sunR, 0, Math.PI * 2); ctx.fill();
      // thin purple clouds drifting across the sun
      ctx.fillStyle = 'rgba(70,20,70,.55)'; for (let i = 0; i < 4; i++){ const cy = hy - sunR * (0.25 + i * 0.32), cw = W * (0.18 + i * 0.07), cx = ((t * (6 + i * 3) + i * 230) % (W + cw)) - cw; ctx.beginPath(); ctx.ellipse(cx + cw / 2, cy, cw / 2, sunR * 0.035 + i, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // far hills on the land side
      ctx.fillStyle = '#2a1036'; ctx.beginPath(); ctx.moveTo(W * 0.52, hy); for (let x = W * 0.52; x <= W; x += 8) ctx.lineTo(x, hy - (Math.sin(x * 0.011) * 0.5 + 0.6) * H * 0.025 * sm(W * 0.52, W * 0.7, x)); ctx.lineTo(W, hy); ctx.fill();
      // ground: the sea on the left (with the sun's shimmering path on it), the beach on the right
      const sea = ctx.createLinearGradient(0, hy, 0, H); sea.addColorStop(0, '#6a2a5a'); sea.addColorStop(1, '#1a0c2a'); ctx.fillStyle = sea; ctx.fillRect(0, hy, W, H - hy);
      const sand = ctx.createLinearGradient(0, hy, 0, H); sand.addColorStop(0, '#8a3c4c'); sand.addColorStop(1, '#2a1424'); ctx.fillStyle = sand;
      ctx.beginPath(); ctx.moveTo(W / 2 + 2, hy); ctx.lineTo(W, hy); ctx.lineTo(W, H); ctx.lineTo(W * 0.62, H); ctx.fill();
      for (let i = 0; i < 46; i++){ const y = hy + Math.pow(i / 46, 1.8) * (H - hy), k = (y - hy) / (H - hy), wv = sunR * (0.5 + k * 3) * (0.6 + 0.4 * Math.sin(t * 2 + i * 1.7));
        ctx.fillStyle = `rgba(255,${(170 + 50 * (1 - k)) | 0},120,${(0.5 * (1 - k * 0.6)).toFixed(3)})`; ctx.fillRect(W * 0.46 - wv / 2 + Math.sin(t * 1.3 + i) * 6 - k * W * 0.28, y, wv, 1 + k * 2.5); }
      // the road, in perspective, running straight to the sun
      const proj = z => hy + (H - hy) / z, halfW = z => W * 0.42 / z;
      ctx.fillStyle = '#24122c'; ctx.beginPath(); ctx.moveTo(W / 2 - 1, hy); ctx.lineTo(W / 2 + 1, hy); ctx.lineTo(W / 2 + W * 0.42, H); ctx.lineTo(W / 2 - W * 0.42, H); ctx.fill();
      const camZ = t * 9;
      ctx.fillStyle = 'rgba(255,235,220,.85)';
      for (let k = Math.floor(camZ / 6); k < camZ / 6 + 60; k++){ const z1 = k * 6 - camZ, z2 = z1 + 2.6; if (z1 < 0.35) continue; const y1 = proj(z1), y2 = proj(z2), w1 = Math.max(0.6, W * 0.008 / z1), w2 = Math.max(0.5, W * 0.008 / z2);
        ctx.beginPath(); ctx.moveTo(W / 2 - w1, y1); ctx.lineTo(W / 2 + w1, y1); ctx.lineTo(W / 2 + w2, y2); ctx.lineTo(W / 2 - w2, y2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,200,180,.6)'; ctx.lineWidth = 1.5; for (const sx of [-1, 1]){ ctx.beginPath(); ctx.moveTo(W / 2 + sx, hy); ctx.lineTo(W / 2 + sx * W * 0.4, H); ctx.stroke(); }
      // street lamps and palms going past
      const items = [];
      for (let k = Math.floor(camZ / 7); k < camZ / 7 + 30; k++){ const z = k * 7 - camZ; if (z > 0.5) items.push({ z, kind: k % 3 === 0 ? 'palmL' : 'lamp' }); }
      for (let k = Math.floor(camZ / 11); k < camZ / 11 + 20; k++){ const z = k * 11 + 4 - camZ; if (z > 0.5) items.push({ z, kind: 'palm' }); }
      items.sort((a, b) => b.z - a.z);
      for (const it of items){ const y = proj(it.z), sc = (H - hy) / it.z;
        if (it.kind === 'lamp'){ const x = W / 2 + halfW(it.z) * 1.08; ctx.strokeStyle = '#1a0a1e'; ctx.lineWidth = Math.max(1, sc * 0.02); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - sc * 0.9); ctx.lineTo(x - sc * 0.18, y - sc * 0.92); ctx.stroke();
          ctx.fillStyle = 'rgba(255,214,150,.95)'; ctx.shadowColor = '#ffc070'; ctx.shadowBlur = sc * 0.15; ctx.beginPath(); ctx.arc(x - sc * 0.18, y - sc * 0.9, Math.max(1, sc * 0.025), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
        else if (it.kind === 'palm') palm(W / 2 + halfW(it.z) * 1.7, y, sc * 1.3, 0.35);
        else palm(W / 2 - halfW(it.z) * 1.25, y, sc * 1.15, -0.4); }
      // the car pulls slowly away from us toward the sun
      const zc = 1.35 + Math.pow(t / 19, 2.1) * 32;
      car(W / 2 + halfW(zc) * 0.45, proj(zc), Math.min(W, 900) * 0.42 / zc, t);
      // fade in from black, and to black at the end
      const fade = Math.max(1 - sm(0, 1.6, t), sm(DUR - 1.4, DUR, t));
      if (fade > 0.001){ ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    }
    const keyStop = e => { if (!on) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') close(); };
    function play(byClick){
      if (on) return; on = true;
      // music: always when you press "Watch intro"; on the automatic first play only if sound is on and the browser allows it
      if (byClick) initAudio(); if (game.actx && (byClick || !game.muted)){ if (game.actx.resume) game.actx.resume(); music = introMusic(); } clearTimeout(endT); el.hidden = false; el.classList.remove('out'); size(); t0 = performance.now(); [L1, L2, BG, MEM, TT].forEach(x => x.classList.remove('on'));
      addEventListener('resize', size); addEventListener('keydown', keyStop, true); addEventListener('keyup', keyStop, true); raf = requestAnimationFrame(introFrame);
    }
    function close(){
      if (!on) return; on = false; store.set('roadRiot.introSeen', '1'); if (music){ music.stop(); music = null; } el.classList.add('out'); cancelAnimationFrame(raf);
      removeEventListener('resize', size); removeEventListener('keydown', keyStop, true); removeEventListener('keyup', keyStop, true);
      endT = setTimeout(() => { if (!on) el.hidden = true; }, 850);
    }
    el.addEventListener('pointerdown', e => { e.preventDefault(); close(); });
    return { play, close, get on(){ return on; } };
  })();
  $('introBtn').onclick = () => intro.play(true);
  /* ================= save slots ================= */
  // three save slots: save your game now and load it back later. They live in this browser and,
  // when you're signed in, in your claude.ai account too (so they follow you to other devices).
  const SLOTS = { list: [null, null, null], doc: null, sure: -1, msg: ['', '', ''] };
  try { const l = JSON.parse(store.get('roadRiot.slots') || 'null'); if (Array.isArray(l)) SLOTS.list = [0, 1, 2].map(i => l[i] || null); } catch(e){}
  function slotsKeep(){
    store.set('roadRiot.slots', JSON.stringify(SLOTS.list));
    if (SLOTS.doc) SLOTS.doc.set({ v: 1, list: SLOTS.list }).catch(() => {});
  }
  function slotText(d){
    if (!d) return 'Empty';
    const when = new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const car = CARS.find(c => c.id === d.save.current);
    return when + ' · ' + fmtR(d.cash) + ' · ' + d.save.owned.length + (d.save.owned.length === 1 ? ' car' : ' cars') + (car ? ' · ' + car.name : '');
  }
  function renderSlots(){
    const el = $('slotList'); el.textContent = '';
    SLOTS.list.forEach((d, i) => {
      const row = document.createElement('div'); row.className = 'slot';
      const name = document.createElement('b'); name.textContent = 'Slot ' + (i + 1);
      const info = document.createElement('span'); info.textContent = SLOTS.msg[i] || slotText(d);
      const sv = document.createElement('button'); sv.className = 'btn'; sv.textContent = 'Save';
      const ld = document.createElement('button'); ld.className = 'btn' + (SLOTS.sure === i ? ' primary' : ''); ld.textContent = SLOTS.sure === i ? 'Sure? Tap again' : 'Load'; ld.disabled = !d;
      sv.onclick = () => saveSlot(i); ld.onclick = () => loadSlot(i);
      row.append(name, info, sv, ld); el.append(row);
    });
  }
  function flashSlot(i, m){ SLOTS.msg[i] = m; renderSlots(); setTimeout(() => { SLOTS.msg[i] = ''; renderSlots(); }, 1800); }
  function saveSlot(i){
    SLOTS.sure = -1;
    SLOTS.list[i] = { at: Date.now(), cash: Math.min(game.cash, 1e300), save: JSON.parse(JSON.stringify(game.save)) };
    slotsKeep(); flashSlot(i, '✓ Saved!');
  }
  function loadSlot(i){
    const d = SLOTS.list[i]; if (!d) return;
    // ask once before loading, because it swaps your game for the saved one
    if (SLOTS.sure !== i){ SLOTS.sure = i; renderSlots(); return; }
    SLOTS.sure = -1;
    const oldCur = game.save.current;
    game.save = JSON.parse(JSON.stringify(d.save)); game.cash = +d.cash || 0;
    if (!game.save.up) game.save.up = { engine: 0, turbo: 0, tyres: 0, nitro: 0 };
    persist();
    // write the account save straight away, so the next visit doesn't mix the old game back in
    if (acct.mode === 'cloud' && acct.doc){ clearTimeout(acct.timer); acct.timer = 0; const body = cloudBody(); acct.doc.set(body).then(() => { acct.last = JSON.stringify(body); }, () => {}); }
    addCash(0); applyLook(); LG.updateBlossomHud();
    if (game.player && game.player.owned && !game.onFoot && game.save.current !== oldCur) equipCurrent();
    flashSlot(i, '✓ Loaded!');
  }
  async function slotsCloud(){
    // runs once the account check has finished; the newest copy of each slot wins
    try {
      if (acct.mode !== 'cloud') return;
      const db = await window.claude.use('db'), user = await window.claude.use('user'), id = user && await user.id();
      if (!db || !id) return;
      SLOTS.doc = db.doc('data/users/' + id + '/slots');
      const snap = await SLOTS.doc.get(), c = snap.exists ? snap.data() : null;
      if (c && Array.isArray(c.list)) SLOTS.list = SLOTS.list.map((d, i) => { const e = c.list[i]; return e && e.save && (!d || e.at > d.at) ? e : d; });
      slotsKeep(); if (!$('slots').hidden) renderSlots();
    } catch(e){}
  }
  $('slotsBtn').onclick = () => { const el = $('slots'); el.hidden = !el.hidden; SLOTS.sure = -1; if (!el.hidden) renderSlots(); };
  if (!store.get('roadRiot.introSeen')) intro.play();
  setMuted(game.muted);
  $('gfxBtn').textContent = 'Graphics: ' + (GFX_ULTRA ? 'Ultra' : GFX_HIGH ? 'High' : 'Low');
  const driveLabel = () => { $('driveBtn').textContent = 'Driving: ' + (game.driveArcade ? 'Arcade' : 'Real'); };
  $('driveBtn').onclick = () => { game.driveArcade = !game.driveArcade; store.set('rush.drive', game.driveArcade ? 'arcade' : 'real'); driveLabel(); };
  driveLabel();
  const skyLabel = () => { $('skyBtn').textContent = 'Sky: ' + (game.WX.live ? 'Live Chennai' : 'Game'); };
  $('skyBtn').onclick = () => { game.WX.live = !game.WX.live; store.set('roadRiot.liveSky', game.WX.live ? '1' : '0'); game.WX.clock = true; game.WX.manual = false; game.WX.nextT = 0; game.skyTimer = 0; if (!game.WX.live){ game.WX.cloud = 0.3; game.WX.haze = 0.35; game.WX.storm = 0; } skyLabel(); };
  skyLabel();
  $('gfxBtn').onclick = () => { store.set('roadRiot.gfx', GFX_ULTRA ? 'low' : GFX_HIGH ? (renderer.capabilities.isWebGL2 ? 'ultra' : 'low') : 'high'); location.reload(); };   // Low, High, Ultra (group AO)
  $('adminClose').onclick = () => toggleAdmin(false);

  function finishRace(){
    if (LG.qualFinish()) return;   // that was the qualifying lap (group D)
    game.race.state = 'done'; cpGroup.visible = nextGroup.visible = arrow.visible = false;
    game.race.order.push({ name: 'You', t: game.race.t });
    const place = game.race.order.length + (game.race.online ? [...LG.netRemotes.values()].filter(R => R.race && R.race.id === game.race.online && R.race.fin && R.race.fin < game.race.t).length : 0);
    const prize = Math.round(([5000, 3000, 1500][place - 1] || 500) * (game.race.online ? 1 : LG.DIFFS[game.raceCfg.diff].pay) * (game.race.laps > 1 ? 1.5 : 1) * (1 + LG.aidBonus()));
    addCash(prize); LG.statRace(place); gameEvent('race', { place, t: game.race.t, track: game.raceCfg.track, online: !!game.race.online });
    if (game.raceNet) game.raceNet.fin = Math.round(game.race.t * 100) / 100;
    const bestKey = game.raceCfg.track === 'coast' ? 'marinaHeat.best' : 'roadRiot.best.' + game.raceCfg.track;
    const prev = +(store.get(bestKey) || 0), best = prev ? Math.min(prev, game.race.t) : game.race.t; store.set(bestKey, best);
    LG.endGhost(game.race.t, !prev || game.race.t < prev);
    $('resPlace').textContent = ord(place) + ' place'; $('resPlace').style.color = ['#ffd166', '#e6e6f0', '#e0a070'][place - 1] || '#d9b8d6';
    $('resTime').textContent = fmt(game.race.t); $('resCash').textContent = `+${fmtR(prize)} prize · Best time ${fmt(best)}`;
    LG.raceResultExtras();   // helper bonus, rewinds, pit stops, grid spot (group D)
    const order = game.race.order;
    const show = () => {
      // a new race, or you left the race: forget these results. Paused: wait until you're back in the game
      if (game.race.order !== order || game.race.state !== 'done' || game.mode !== 'race') return;
      if (game.state !== 'play'){ setTimeout(show, 300); return; }
      const all = game.race.order.slice(); if (game.race.online) for (const R of LG.netRemotes.values()) if (R.race && R.race.id === game.race.online && R.race.fin) all.push({ name: R.name, t: R.race.fin });
      all.sort((a, b) => a.t - b.t);
      const list = all.map((o, i) => `${ord(i + 1)} · ${o.name} · ${fmt(o.t)}`);
      game.rivals.filter(r => !r.done).forEach(r => list.push(`— · ${r.name} · still racing`));
      if (game.race.online) for (const R of LG.netRemotes.values()) if (R.race && R.race.id === game.race.online && !R.race.fin) list.push(`— · ${R.name} · still racing`);
      $('resList').innerHTML = list.join('<br>');
      $('result').hidden = false; $('touch').hidden = true; game.state = 'result';
    };
    setTimeout(show, 1500);
    blip(880, .3, 'triangle'); setTimeout(() => blip(1320, .4, 'triangle'), 150);
  }
}
