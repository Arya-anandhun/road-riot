// @ts-nocheck — converted from src/legacy/170-hud-minimap.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, MAP_DRAWERS, SET, api, clamp, define, fmtR, game } from '@core';

/** boots exactly where src/legacy/170-hud-minimap.js used to run (src/modules/index.ts) */
export const slot = '170-hud-minimap';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly BQ: any;
    readonly agFew: any;
    bannerClear: any;
    bqTick: any;
    readonly touchText: any;
    banner: any;
    addCash: any;
    readonly fmtCash: any;
    setHeat: any;
    toast: any;
    toastTick: any;
    dispatchMsg: any;
    setPrompt: any;
    readonly mapC: any;
    readonly mm: any;
    drawMinimap: any;
  }
}

export function init(): void {
  const { ROADS, parks, buildings, pagodaSpots, HILL_C, hillPath, ramps, persist, parked, focus, heli, spikes,
    roadblocks, clearHeatStuff, chase, coins, GIVERS, garageSpot, objMarker } = LG;
  define({ addCash: addCashBase, drawMinimap: drawMinimapBase });   // wrappable: wrap('addCash', next => …)
  provide({ get BQ(){ return BQ; }, get agFew(){ return agFew; }, bannerClear, bqTick,
    get touchText(){ return touchText; }, banner, addCash, get fmtCash(){ return fmtCash; }, setHeat, toast,
    toastTick, dispatchMsg, setPrompt, get mapC(){ return mapC; }, get mm(){ return mm; }, drawMinimap });
  /* ================= HUD helpers ================= */
  game.bannerT = 0;   // > 0 while a message shows or waits (older code checks bannerT <= 0 to stay quiet, and may set it to ask for a longer message)
  /* group AG: ONE message at a time. Messages wait in a short queue by importance (3 big: busted, mission, race · 2 normal · 1 hints · 0 trick names),
     a repeat of the same message merges into "×2", low ones are dropped when the queue is long or old, and they sit small near the top, under the HUD. */
  const BQ = { q: [], cur: null, t: 0, shown: 0, set: 0, last: null, seen: {}, topT: 0 };
  const BQ_BIG = /BUSTED|GOT AWAY|ESCAPED|WASTED|MISSION|COMPLETE|FAILED|PASSED|FINISH|WINNER|YOU WIN|NEW RECORD|LEVEL|^GO!|READY TO ROLL|WANTED|ARRIVED|LANDED|ENTERING|UNLOCKED|LOST THEM|CHENNAI|STUNT PARK|RACE/;
  const agFew = () => { try { return !!SET.few; } catch (e){ return false; } };   // Settings › Fewer popups (SET: src/core/settings.ts)
  function bqDur(m){ const L = (m.sub || '').length + (m.main || '').length; return m.pri >= 3 ? clamp(2.2 + L * 0.02, 2.2, 3.6) : m.pri === 2 ? clamp(1.8 + L * 0.015, 1.8, 3) : m.pri === 1 ? clamp(1.5 + L * 0.012, 1.5, 2.6) : 1.2; }
  function bqText(m){ const x = m.n > 1 ? ' ×' + m.n : ''; $('bannerMain').textContent = m.main ? m.main + x : ''; $('bannerSub').textContent = m.main ? m.sub : m.sub + x; $('bannerMain').style.color = m.color || 'var(--ink)'; }
  function bqShow(m){ BQ.cur = m; BQ.t = m.dur; BQ.shown = 0; BQ.seen[m.key] = bqNow(); bqText(m); const b = $('banner'); b.dataset.pri = m.pri; b.classList.remove('show', 'agPop'); void b.offsetWidth; b.classList.add('show', 'agPop'); document.body.classList.add('agBnr'); bqPlace(); }
  // sit just under whatever is at the top middle (mission box, chase bar, festival box), never over the road
  function bqPlace(){ const tc = $('tc'), b = $('banner'), W = innerWidth, D = LG.afDeck, end = D ? D.lim : 1e9; let y = 0;   // D: the airliner's cockpit on a phone. Messages stay above its screens
    if (tc && !tc.hidden && document.body.classList.contains('playing')){ for (const c of tc.children) if (!c.hidden && c.offsetParent){ const r = c.getBoundingClientRect(); if (r.height && r.top < end) y = Math.max(y, r.bottom); }
      for (const id of ['tbar', 'tut']){ const e = $(id); if (e && !e.hidden && e.getClientRects().length){ const r = e.getBoundingClientRect(); if (r.width > r.height && r.top < Math.min(innerHeight * 0.45, end) && r.left < W / 2 + 140 && r.right > W / 2 - 140) y = Math.max(y, r.bottom); } } }   // phones: under the top buttons; under a tip at the top
    if (D && innerHeight > W) y = Math.max(y, tc.getBoundingClientRect().top - 8);   // upright: under the top-left text and the map
    const cap = D ? D.lim - b.offsetHeight - 6 : innerHeight * 0.4;
    b.style.top = y ? Math.round(Math.min(y + 8, cap)) + 'px' : ''; document.body.classList.toggle('agCrowd', y + 8 > cap); }
  function bqNow(){ return performance.now() / 1000; }
  const bqLeft = () => BQ.t + BQ.q.reduce((a, m) => a + m.dur, 0);
  function bqSync(m){ BQ.last = m; game.bannerT = BQ.set = BQ.cur || BQ.q.length ? Math.max(0.01, bqLeft()) : 0; }
  function bannerClear(){ BQ.q.length = 0; BQ.cur = null; BQ.t = 0; $('banner').classList.remove('show'); document.body.classList.remove('agCrowd', 'agBnr'); bqSync(null); }
  function bqTick(realDt){
    if (game.bannerT !== BQ.set){   // a caller set bannerT: a longer (or shorter) wish for the message it just sent, or a pause with nothing showing
      const m = BQ.last; if (m && (m === BQ.cur || BQ.q.includes(m))){ const want = clamp(game.bannerT, 0.6, 7); if (m === BQ.cur) BQ.t = want; else m.dur = want; } else BQ.set = game.bannerT; }
    if (BQ.cur && !$('banner').classList.contains('show')){ BQ.q.length = 0; BQ.cur = null; BQ.t = 0; document.body.classList.remove('agCrowd', 'agBnr'); }   // somebody hid it (a mission starting, a panel opening)
    if (BQ.cur){ BQ.t -= realDt; BQ.shown += realDt;
      if (BQ.q.length && BQ.shown > (BQ.cur.pri >= 3 ? 1.5 : 0.9)) BQ.t = Math.min(BQ.t, 0.25);   // others are waiting: move along
      if (BQ.t <= 0){ BQ.cur = null; $('banner').classList.remove('show'); document.body.classList.remove('agCrowd', 'agBnr'); }
      else if ((BQ.topT -= realDt) <= 0){ BQ.topT = 0.3; bqPlace(); } }
    if (!BQ.cur && BQ.q.length){ const now = bqNow(); BQ.q = BQ.q.filter(m => m.pri >= 2 || now - m.at < 4); const m = BQ.q.shift(); if (m) bqShow(m); }
    if (BQ.cur || BQ.q.length){ const l = BQ.last; game.bannerT = BQ.set = Math.max(0.01, bqLeft()); BQ.last = l; }
    else { game.bannerT = BQ.set = Math.max(0, game.bannerT - realDt); BQ.last = null; }
  }
  // on phones, hints name the on-screen buttons instead of keyboard keys
  const TOUCH_WORDS = [[/\bpress H to hyperjump\b/gi, 'tap HYPER to jump'], [/\bH to hyperjump\b/g, 'HYPER to jump'], [/\bH hyperjump\b/g, 'HYPER to jump'], [/\bH hyperdrive\b/g, 'HYPER'], [/\bG lock target\b/g, 'LOCK a target'], [/\bG to lock\b/g, 'LOCK'], [/\bPress G\b/g, 'Tap LOCK'], [/\bG next\b/g, 'LOCK for next'], [/ · Shift\+G back/g, ''], [/\bthen H\b/g, 'then HYPER'], [/\bhold W\b/g, 'hold GAS'], [/\bPress F\b/g, 'Tap F'], [/\bpress F\b/g, 'tap F'], [/\bPress Space\b/g, 'Tap DRIFT']];
  const touchText = t => !t || !document.body.classList.contains('touch') ? t : TOUCH_WORDS.reduce((x, [re, w]) => x.replace(re, w), t);
  function banner(main, sub, color, pri){
    main = main || ''; sub = touchText(sub) || '';
    if (!main && !sub) return;
    if (pri == null) pri = !main ? 1 : BQ_BIG.test(main) ? 3 : 2;
    const key = (main || sub).replace(/[\d,₹+.]+/g, '#'), now = bqNow();
    if (pri === 0 && agFew() && now - (BQ.seen[key] || -99) < 30){ BQ.last = null; return; }   // fewer popups: a trick name you just saw is not shown again
    const same = BQ.cur && BQ.cur.key === key ? BQ.cur : BQ.q.find(m => m.key === key);
    if (same){ same.n++; same.main = main; same.sub = sub; same.color = color; same.at = now; if (same === BQ.cur){ BQ.t = Math.max(BQ.t, 1.2); bqText(same); BQ.seen[key] = now; } return bqSync(same); }
    const m = { main, sub, color, pri, key, n: 1, at: now }; m.dur = bqDur(m);
    if (!BQ.cur) bqShow(m);
    else if (pri > BQ.cur.pri || pri >= 4){ const c = BQ.cur; if (c.pri >= 2 && BQ.t > 0.8){ c.dur = BQ.t; BQ.q.unshift(c); } bqShow(m); }
    else if (pri === 0 && BQ.q.length){ BQ.last = null; return; }   // trick names never wait behind others
    else { let k = BQ.q.findIndex(o => o.pri < pri); if (k < 0) k = BQ.q.length; BQ.q.splice(k, 0, m); }
    while (BQ.q.length > 3){ let lo = BQ.q.length - 1; BQ.q.forEach((o, j) => { if (o.pri < BQ.q[lo].pri) lo = j; }); BQ.q.splice(lo, 1); }
    bqSync(BQ.q.includes(m) || BQ.cur === m ? m : null);
  }
  function addCash(...a){ return api.addCash.apply(this, a); }   // wrappable: wrap('addCash', next => …)
  function addCashBase(n){ if (game.infMoney){ game.cash = Math.max(game.cash, 1e18); n = Math.max(0, n); } game.cash = Math.max(0, game.cash + n); persist(); const t = fmtCash(); $('cash').textContent = t; $('cash').classList.toggle('agLong', t.length > 11); $('menuCash').textContent = t; $('menuCash').classList.toggle('agLong', t.length > 11); }
  const fmtCash = () => game.infMoney ? '₹∞' : fmtR(game.cash);
  addCash(0);
  game.heat = 0; game.heatCD = 0; game.evadeT = 0; game.bustT = 0; game.spikeT = 6; game.blockT = 10;
  function setHeat(h){
    if (game.mission && (game.mission.type === 'smash' || game.mission.type === 'taxi' || game.mission.type === 'delivery' || game.mission.noHeat) && h > 0) h = 0;
    const was = game.heat; game.heat = clamp(h, 0, 5);
    document.querySelectorAll('#stars span').forEach((s, i) => s.classList.toggle('on', i < game.heat));
    game.evadeT = 0; if (!game.heat){ clearHeatStuff(); $('evade').hidden = true; }
    if (game.heat && !was){ chase.t = 0; chase.takedowns = 0; chase.bounty = 0; game.copN = 0; }
    document.body.classList.toggle('chase', game.heat > 0);
    if (game.heat >= 3 && game.heat > was && game.mode === 'free') banner(...HEAT_TIER[game.heat], SET.cb ? 'var(--gold)' : 'var(--pink)');   // each new star brings something bigger (group R)
    if (game.heat > was && game.mode === 'free') dispatchMsg(game.heat === 1 && game.player && !game.onFoot && !game.inPlane ? `${RADIO[1]} in a ${game.player.spec.name || 'car'}` : RADIO[game.heat]);
  }
  let radioTO = 0;
  /* group AG: side toasts (police radio, witness warnings, phone pop-ups) take turns: one at a time, a short gap between them,
     a more important one pushes a less important one away, and stale ones are dropped */
  const TQ = { cur: null, t: 0, shown: 0, gap: 0, pend: [] };
  function toast(kind, pri, dur, show, hide){
    const c = TQ.cur, p = { kind, pri, dur, show, hide, at: bqNow() };
    if (c && c.kind === kind && TQ.shown > 1.2 || !c && TQ.gap <= 0 || c && pri > c.pri){ if (c && c.kind !== kind) c.hide(); TQ.pend = TQ.pend.filter(o => o.kind !== kind); TQ.cur = p; TQ.t = dur; TQ.shown = 0; show(); try { LG.agLayoutSoon(); } catch (e){} return; }
    TQ.pend = TQ.pend.filter(o => o.kind !== kind); TQ.pend.push(p); TQ.pend.sort((a, b) => b.pri - a.pri); if (TQ.pend.length > 2) TQ.pend.length = 2;
  }
  function toastTick(realDt){
    if (TQ.cur){ TQ.shown += realDt; if ((TQ.t -= realDt) <= 0){ TQ.cur.hide(); TQ.cur = null; TQ.gap = 0.6; } }
    else if ((TQ.gap -= realDt) <= 0 && TQ.pend.length){ const now = bqNow(); TQ.pend = TQ.pend.filter(o => now - o.at < 6); const p = TQ.pend.shift(); if (p){ TQ.cur = p; TQ.t = p.dur; TQ.shown = 0; p.show(); try { LG.agLayoutSoon(); } catch (e){} } }
  }
  // police radio: imp = a line that matters (busted, got away); with Fewer popups only those are shown
  function dispatchMsg(msg, imp){
    if (!imp && agFew()) return;
    const el = $('dispatch');
    toast('radio', imp ? 3 : 2, 3.2, () => { el.replaceChildren(Object.assign(document.createElement('b'), { textContent: 'DISPATCH' }), document.createTextNode(msg)); el.hidden = false; clearTimeout(radioTO); radioTO = setTimeout(() => { el.hidden = true; }, 4000); },
      () => { el.hidden = true; clearTimeout(radioTO); });
  }
  const RADIO = ['', 'All units: suspect spotted', 'Suspect is not stopping. More patrol cars, join in!', 'Eagle-1, take off! Find that car from the sky', 'Block the road ahead! Spike strips out!', 'Send in the SWAT vans!'];
  const HEAT_TIER = [[], [], [], ['CHOPPER INBOUND', 'Hide under a bridge or outrun it'], ['ROADBLOCKS AHEAD', 'Watch out for spike strips!'], ['SWAT INCOMING', 'Big vans will try to ram you']];
  let promptTxt = '';
  function setPrompt(t){ t = touchText(t); if (t !== promptTxt){ promptTxt = t; $('prompt').textContent = t; $('prompt').hidden = !t; } }

  /* ================= minimap ================= */
  const mapC = document.createElement('canvas'); mapC.width = 1100; mapC.height = 1260;
  {
    const g = mapC.getContext('2d'); const X = v => v + 500, Z = v => v + 760;
    g.fillStyle = '#5c6e4c'; g.fillRect(0, 0, 1100, 1260);
    g.fillStyle = '#e2cc9e'; g.fillRect(X(500), Z(-500), 75, 1000); g.fillStyle = '#2f78a6'; g.fillRect(X(575), 0, 600, 1260);
    g.fillStyle = '#6c7466'; g.fillRect(X(-260), Z(-760), 520, 260);
    for (const r of ramps) if (r.kind === 'slope'){ g.fillStyle = '#ff4fa3'; g.fillRect(X(r.x - r.w / 2), Z(r.z - r.len / 2), r.w, r.len); }
    g.strokeStyle = '#5ef2ff'; g.lineWidth = 4; g.beginPath(); g.arc(X(124), Z(-560), 8, 0, Math.PI * 2); g.stroke();
    for (const p of parks){ g.fillStyle = p.sak ? '#6f8a4a' : '#4f7f44'; g.fillRect(X(p.x0), Z(p.z0), p.S, p.S); }
    for (const b of buildings){ g.fillStyle = b.sak ? '#9a7e6a' : '#7a7680'; g.fillRect(X(b.x0), Z(b.z0), b.x1 - b.x0, b.z1 - b.z0); }
    g.fillStyle = '#c03a44'; for (const [x, z] of pagodaSpots) g.fillRect(X(x - 6), Z(z - 6), 12, 12);
    g.fillStyle = '#e8e6e0'; for (const c of ROADS){ g.fillRect(X(c - 7), Z(-500), 14, 1000); g.fillRect(0, Z(c - 7), 1000, 14); }
  }
  const mm = $('minimap').getContext('2d');
  function drawMinimap(...a){ return api.drawMinimap.apply(this, a); }   // wrappable: wrap('drawMinimap', next => …)
  function drawMinimapBase(){
    const f = focus(), range = game.inPlane ? clamp(700 + game.inPlane.y * 5 + game.inPlane.v * 6, 700, 3200) : 380, R = 170, s = (2 * R) / range;
    mm.setTransform(1, 0, 0, 1, 0, 0); mm.clearRect(0, 0, 340, 340);
    mm.save(); mm.beginPath(); mm.arc(R, R, R, 0, Math.PI * 2); mm.clip();
    mm.translate(R, R); mm.rotate((f.mapH === undefined ? f.h : f.mapH) - Math.PI); mm.scale(s, s); mm.translate(-f.x, -f.z);
    mm.fillStyle = '#2f78a6'; mm.fillRect(f.x - range * 1.5, f.z - range * 1.5, range * 3, range * 3);
    mm.fillStyle = '#5c6e4c'; mm.fillRect(-6000, -3000, 6575, 6000);
    for (const d of MAP_DRAWERS) if (d.mini) d.mini(mm, s, f);
    for (const I of LG.ISLANDS){ mm.fillStyle = '#e8c49a'; mm.beginPath(); mm.arc(I.x, I.z, I.r + 40, 0, Math.PI * 2); mm.fill(); mm.fillStyle = I.hex; mm.beginPath(); mm.arc(I.x, I.z, I.r, 0, Math.PI * 2); mm.fill(); }
    for (const I of LG.ISLANDS) if (I.lagoon){ mm.fillStyle = '#2fc8c0'; mm.beginPath(); mm.arc(I.x + I.lagoon.dx, I.z + I.lagoon.dz, I.lagoon.r, 0, Math.PI * 2); mm.fill(); }
    mm.strokeStyle = '#e6d6f0'; mm.lineWidth = 18; for (const B of LG.BRIDGES){ mm.beginPath(); mm.moveTo(B.x0, B.z0); mm.lineTo(B.x1, B.z1); mm.stroke(); }
    mm.drawImage(mapC, -500, -760);
    if (Math.abs(f.z - 760) < range + 300){ mm.fillStyle = '#5f8a44'; mm.beginPath(); mm.arc(HILL_C.x, HILL_C.z, HILL_C.r, 0, Math.PI * 2); mm.fill(); mm.fillStyle = '#7a7a70'; mm.beginPath(); mm.arc(612, 960, 70, 0, Math.PI * 2); mm.fill(); mm.strokeStyle = '#e8e6e0'; mm.lineWidth = 12; mm.stroke(hillPath); }
    mm.fillStyle = '#7a7080'; mm.fillRect(620, -480, 145, 960); mm.fillRect(560, -11, 70, 22);
    mm.fillStyle = '#2b2730'; for (const A of LG.AIRPORTS) mm.fillRect(A.rx - 20, A.rz0, 40, A.rz1 - A.rz0);
    const dot = (x, z, r, col) => { mm.fillStyle = col; mm.beginPath(); mm.arc(x, z, r / s, 0, Math.PI * 2); mm.fill(); };
    for (const pl of LG.planes) if (pl !== game.inPlane && pl.mesh.visible) dot(pl.x, pl.z, 6, '#5ef2ff');
    if (game.waypoint) dot(game.waypoint.x, game.waypoint.z, 10, '#5ef2ff');
    if (game.mode === 'free'){
      for (const c of coins) dot(c.x, c.z, 3.5, '#ffd166');
      if (!game.mission) for (const g of GIVERS) dot(g.x, g.z, 9, '#' + new THREE.Color(g.color).getHexString());
      dot(garageSpot.x, garageSpot.z, 9, '#8a6cff');
      for (const P of LG.PAINT_SHOPS) dot(P.x, P.z, 8, '#9dff3a'); for (const H of LG.HIDE_SPOTS) dot(H.x, H.z, 8, '#3fa8ff');
      if (game.mission && objMarker.visible) dot(game.mission.target.x, game.mission.target.z, 10, '#ffd166');
      LG.cMapDots(dot);
      LG.festMini(mm, s, dot);   // festival, speed cameras, danger signs, flood water
    }
    for (const t of game.traffic) dot(t.x, t.z, t.patrol ? 4.2 : 3.2, t.patrol ? '#3f7bff' : '#9a8ab0');   // patrol cars are blue (group R)
    LG.CROWD.mini(mm, s, f, range);   // the many cheap far cars, only those close to you
    for (const R of LG.netRemotes.values()) if (R.shown) dot(R.x, R.z, 7, '#5ef2ff');
    for (const p of parked) dot(p.x, p.z, 4.5, '#ffffff');
    if (game.mission && game.mission.cars) for (const c of game.mission.cars) if (!c.dead) dot(c.x, c.z, 8, c.ring ? '#ff2a6a' : '#5ef2ff');
    for (const s of spikes) dot(s.x, s.z, 5, '#ff8a3a');
    for (const rb of roadblocks) dot(rb.x, rb.z, 8, SET.cb ? '#ffa000' : '#ff2040');
    if (game.mode === 'race' && game.race.state !== 'off'){
      for (const r of game.rivals) dot(r.x, r.z, 5, '#ffd166');
      if (game.race.cp < game.ROUTE.length - 1) dot(game.ROUTE[game.race.cp + 1][0], game.ROUTE[game.race.cp + 1][1], 6, 'rgba(255,255,255,.5)');
      dot(game.ROUTE[game.race.cp][0], game.ROUTE[game.race.cp][1], 9, game.race.cp === game.ROUTE.length - 1 ? '#ffd166' : '#5ef2ff');
    }
    const flash = (performance.now() / 150 | 0) % 2;
    for (const p of game.police) dot(p.x, p.z, 7, flash ? (SET.cb ? '#ffa000' : '#ff2040') : '#2f6bff');
    if (heli.active) LG.heliMini(mm, s);   // the police helicopter and its searchlight (group R)
    LG.slMinimap(dot, s);   // search circle, CCTV, street events
    mm.restore();
    mm.fillStyle = '#fff3f8'; mm.beginPath(); mm.moveTo(R, R - 14); mm.lineTo(R + 9, R + 10); mm.lineTo(R, R + 5); mm.lineTo(R - 9, R + 10); mm.closePath(); mm.fill();
    let tgt = null;
    if (game.mode === 'race' && game.race.state !== 'off' && game.race.state !== 'done') tgt = [game.ROUTE[game.race.cp][0], game.ROUTE[game.race.cp][1], '#5ef2ff'];
    else if (game.mission && objMarker.visible) tgt = [game.mission.target.x, game.mission.target.z, '#ffd166'];
    if (!tgt) tgt = LG.slTgt();
    if (tgt){ const dx = tgt[0] - f.x, dz = tgt[1] - f.z; if (Math.hypot(dx, dz) * s > R - 10){ const a = Math.atan2(dz, dx) + f.h - Math.PI; mm.fillStyle = tgt[2]; mm.beginPath(); mm.arc(R + Math.cos(a) * (R - 12), R + Math.sin(a) * (R - 12), 9, 0, Math.PI * 2); mm.fill(); } }
  }
}
