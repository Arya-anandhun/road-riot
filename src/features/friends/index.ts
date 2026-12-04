// @ts-nocheck — converted from src/legacy/490-X-friends-online.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, game, keys, onHook, raw, store, wrap } from '@core';

/** boots exactly where src/legacy/490-X-friends-online.js used to run (src/modules/index.ts) */
export const slot = '490-X-friends-online';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    crewShowName: any;
    crewCleanCV: any;
    crewSendExtra: any;
    crewLobby: any;
  }
}

export function init(): void {
  const { scene, makeLabel, RIMS, GLOWS, freeObj, focus, isTouch, blip, banner, startMode, netRemotes, netStatus,
    netSend, netUpdatePeer, netDrop, setWaypoint, TRACKS, SL, slHorn, FINISH, paintOf } = L;
  provide({ crewShowName, crewCleanCV, crewSendExtra, crewLobby });
  // ---
  /*@@JS_X@@*/
  /* ===== group X: play with friends — crews (named rooms) to drive together, who's online (lobby presence), invites,
     a private friends list (db data/users/<id>/friends, or store), crew chat with set phrases only, follow-the-leader, crew races.
     Everything other pages send is untrusted: it is checked, clamped and shown with textContent only. ===== */
  const FR = { lobby: null, room: null, code: '', offs: [], user: null, db: null, myId: null, doc: null, list: [], dirty: false, saveT: 0,
    people: new Map(), prof: {}, inv: [], invN: 0, seenInv: {}, invShow: null, invT: 0, chatN: 0, chatM: -1, chatT: -9, hornN: 0,
    follow: null, feed: [], lobbyKey: '', lobbyT: 0, busy: false, from: null, renderT: 0, seen: {}, fullT: 0, tray: false };
  const FR_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';   // no I, L or O, so codes are easy to read out
  const FR_SAY = ['Follow me!', 'Race me!', 'Wait for me!', 'Nice driving!', 'Over here!', "Let's go!", 'Good race!', 'Ha ha!', 'Watch this!', 'Bye!'];
  const FR_MAX = 8;   // friends you can drive with at once
  const frCode = c => typeof c === 'string' && /^[A-HJKMNP-Z]{4}$/.test(c) ? c : '';
  const frId = v => typeof v === 'string' && v.length > 0 && v.length <= 160 && /^[\w.:-]+$/.test(v) ? v : null;
  const frNick = v => typeof v === 'string' ? v.replace(/[^\w .!-]/g, '').slice(0, 14).trim() : '';
  const frInt = v => Number.isInteger(v) && v >= 0 && v < 1e9 ? v : -1;
  function crewShowName(by, nick){ const p = by && FR.prof[by]; return (p && p.name) || frNick(nick) || 'Someone'; }
  function crewCleanCV(v){
    const o = {}; if (!v || typeof v !== 'object') return o;
    if (typeof v.f === 'string' && FINISH[v.f]) o.f = v.f; if (typeof v.r === 'string' && RIMS[v.r] !== undefined) o.r = v.r; if (typeof v.g === 'string' && GLOWS[v.g] !== undefined) o.g = v.g;
    return o;
  }
  // extra fields in what your crew sees of you: speed (for smooth motion), brake light, real paint, horn and chat counters
  function crewSendExtra(f){
    const c = game.player && !game.onFoot ? game.player : null, M = c && c.mesh && c.mesh.userData.bodyMat, P = c && c.spec ? paintOf(c.spec.id) : null;
    const o = { vx: c ? Math.round(c.vx * 10) / 10 : 0, vz: c ? Math.round(c.vz * 10) / 10 : 0, br: !!(c && keys.brake), hn: FR.hornN, ch: FR.chatM >= 0 ? { n: FR.chatN, m: FR.chatM } : null,
      cv: { r: String(game.save.rim || 'gold'), g: String(game.save.glow || 'off') }, follow: FR.follow ? { of: FR.follow } : { at: 0 }, uid: FR.myId };
    if (P && P.fin && FINISH[P.fin]) o.cv.f = P.fin;
    if (M) o.col = M.color.getHex();
    return o;
  }
  function frWorld(){ return game.state === 'menu' && !game.mode || !game.player ? 'menu' : game.inSpace || game.inSurface || game.inRocket ? 'space' : game.mode === 'race' ? 'race' : 'city'; }

  /* ---------- the lobby: who's online and invites ---------- */
  async function crewLobby(room){
    FR.lobby = room;
    try { FR.user = await window.claude.use('user'); } catch(e){}
    try { FR.myId = FR.user ? frId(await FR.user.id()) : null; } catch(e){}
    try { FR.db = await window.claude.use('db'); } catch(e){}
    frLoad();
    FR.offs.push(room.onPeers(ch => frLobbyPeers(ch), () => { netStatus('Offline · sign in to claude.ai to play together'); FR.people.clear(); }));
    frLobbySend(true);
  }
  function frLobbySend(force){
    if (!FR.lobby) return;
    const now = Date.now(); FR.inv = FR.inv.filter(i => now - i.at < 60000);
    const P = { lb: 1, nick: game.netName, uid: FR.myId, crew: FR.code || null, world: frWorld(), inv: FR.inv.map(i => ({ to: i.to, n: i.n })) };
    const key = JSON.stringify(P); if (!force && key === FR.lobbyKey) return; FR.lobbyKey = key;
    FR.lobby.presence(P).catch(() => {});
  }
  function frLobbyPeers(ch){
    const me = ch.peers.find(p => p.isMe && p.sameTab); if (me) game.netMe = me.peer;
    for (const p of ch.left) FR.people.delete(p.peer);
    for (const p of ch.peers){
      if (p.isMe || p.kind !== 'viewer') continue;
      const P = p.presence; if (!P || P.lb !== 1){ FR.people.delete(p.peer); continue; }
      const W = ['menu', 'city', 'race', 'space'].includes(P.world) ? P.world : 'menu';
      const o = { peer: p.peer, id: p.by || frId(P.uid), nick: frNick(P.nick), crew: frCode(P.crew), world: W, guest: !!p.guest };
      FR.people.set(p.peer, o);
      // an invite for me? (only one popup per invite, and never for the crew I'm already in)
      if (Array.isArray(P.inv) && o.crew && o.crew !== FR.code) for (const e of P.inv.slice(0, 16)){
        if (!e || e.to !== game.netMe || frInt(e.n) < 0) continue;
        const k = p.peer + ':' + e.n; if (FR.seenInv[k]) continue; FR.seenInv[k] = 1;
        if (game.time - (FR.seenInv[p.peer] || -99) < 20) continue; FR.seenInv[p.peer] = game.time;   // one invite popup per person every 20 s
        FR.invShow = { from: o, code: o.crew }; FR.invT = 30; frShowInvite();
      }
    }
    netStatus(`Online · ${FR.people.size + 1} in the game`);
    frSoon();
  }
  function frShowInvite(){
    const I = FR.invShow; if (!I) return;
    $('frInvText').textContent = `${crewShowName(I.from.id, I.from.nick)} invites you to cruise. Join?`;
    $('frInvite').hidden = false; blip(880, .08, 'triangle'); setTimeout(() => blip(1320, .1, 'triangle'), 90);
    frResolve([I.from.id]).then(() => { if (FR.invShow === I) $('frInvText').textContent = `${crewShowName(I.from.id, I.from.nick)} invites you to cruise. Join?`; });
  }
  $('frInvYes').onclick = () => { const I = FR.invShow; $('frInvite').hidden = true; FR.invShow = null; if (I) crewJoin(I.code); };
  $('frInvNo').onclick = () => { $('frInvite').hidden = true; FR.invShow = null; };
  function frInvite(peer){
    if (!FR.lobby) return;
    const go = () => { FR.inv = FR.inv.filter(i => i.to !== peer); FR.inv.push({ to: peer, n: ++FR.invN, at: Date.now() }); if (FR.inv.length > 8) FR.inv.shift(); frLobbySend(true);
      const o = FR.people.get(peer); banner('', `Invite sent to ${o ? crewShowName(o.id, o.nick) : 'your friend'}`, 'var(--cyan)'); frRender(); };
    if (FR.code) go(); else crewMake().then(ok => { if (ok) go(); });
  }
  // names: only ids are kept; names are looked up when drawn (a typed player name is the fallback)
  async function frResolve(ids){
    ids = [...new Set(ids.filter(Boolean))]; if (!FR.user || !ids.length) return;
    try { const ps = await FR.user.profiles(ids); if (ps && typeof ps === 'object') for (const id of ids) if (ps[id]) FR.prof[id] = { name: typeof ps[id].name === 'string' ? ps[id].name.slice(0, 40) : '' }; } catch(e){}
  }

  /* ---------- crews: a named room only joiners hear ---------- */
  async function crewMake(){
    let c = ''; for (let i = 0; i < 4; i++) c += FR_ABC[Math.floor(Math.random() * FR_ABC.length)];
    return crewJoin(c, true);
  }
  async function crewJoin(code, made){
    code = frCode(String(code || '').toUpperCase());
    if (!FR.lobby){ banner('', 'Play together on the claude.ai game page', 'var(--pink)'); return false; }
    if (!code){ banner('', 'A crew code is 4 letters', 'var(--pink)'); return false; }
    if (FR.code === code || FR.busy) return !!FR.room;
    FR.busy = true; if (FR.room) await crewLeave(true);
    let r = null, why = '';
    try { r = await FR.lobby.join('crew-' + code.toLowerCase()); } catch(e){ why = e && e.code; }
    FR.busy = false;
    if (!r){ banner('', why === 'limit_reached' ? 'Too busy right now, try again' : 'Could not join that crew', 'var(--pink)'); frRender(); return false; }
    FR.room = game.netRoom = r; FR.code = code; FR.seen = {}; FR.feed = []; FR.follow = null; game.netLastKey = '';
    FR.offs.push(r.onPeers(ch => crewPeers(ch), () => { if (FR.room === r){ crewLeave(true); banner('', 'Lost the crew connection', 'var(--pink)'); } }));
    netSend(true); frLobbySend(true);
    banner('CREW ' + code, made ? 'Share the code or invite friends' : 'You are driving together', 'var(--cyan)'); blip(990, .1, 'triangle');
    FR.fullT = 2.5; frRender(); return true;
  }
  async function crewLeave(quiet){
    const r = FR.room; if (!r) return;
    FR.room = game.netRoom = null; FR.code = ''; FR.follow = null; FR.feed = []; FR.inv = [];
    const offs = FR.offs.splice(1); for (const o of offs){ try { o(); } catch(e){} }
    for (const [peer, R] of [...netRemotes]){ if (R.bub) freeObj(R.bub); netDrop(peer); }
    try { await r.leave(); } catch(e){}
    frLobbySend(true); $('crewHud').hidden = true;
    if (!quiet) banner('SOLO', 'You left the crew', 'var(--mute)');
    frRender();
  }
  function crewPeers(ch){
    const me = ch.peers.find(p => p.isMe && p.sameTab); if (me) game.netMe = me.peer;
    for (const p of ch.left){ const R = netRemotes.get(p.peer); if (R && R.bub){ freeObj(R.bub); R.bub = null; } netDrop(p.peer); if (FR.follow === p.peer){ FR.follow = null; setWaypoint(null); } }
    const ids = [];
    for (const p of ch.peers){
      if ((p.isMe && p.sameTab) || p.kind !== 'viewer') continue;
      const P = p.presence; if (!P || P.v !== 1) continue;
      const others = netRemotes.size; if (!netRemotes.has(p.peer) && others >= FR_MAX) continue;   // only the first 8 drive with you
      netUpdatePeer(p);
      const R = netRemotes.get(p.peer); if (!R) continue;
      R.nick = frNick(P.name); R.id = p.by || frId(P.uid); if (R.id) ids.push(R.id);
      // horn, chat and following: counters, so each one plays once (and not when you first see them)
      const S = FR.seen[p.peer] || (FR.seen[p.peer] = { hn: frInt(P.hn), ch: P.ch ? frInt(P.ch.n) : -1, fol: false });
      const hn = frInt(P.hn); if (hn !== S.hn){ S.hn = hn; if (hn >= 0 && R.shown && game.actx && !game.muted) slHorn(R.x, R.z, !!(R.car && R.car.spec && (R.car.spec.auto || R.car.spec.bike)), false); }
      const c = P.ch && typeof P.ch === 'object' ? P.ch : null, cn = c ? frInt(c.n) : -1;
      if (cn !== S.ch){ S.ch = cn; const m = c ? frInt(c.m) : -1; if (cn >= 0 && m >= 0 && m < FR_SAY.length) frSaid(R, FR_SAY[m]); }
      const fol = !!(P.follow && P.follow.of === game.netMe); if (fol && !S.fol) frFeed(crewShowName(R.id, R.nick), 'is following you'); S.fol = fol;
      if (R.id && !FR.list.some(f => f.id === R.id && Date.now() - f.t < 60000)) frRecent(R.id);
    }
    frResolve(ids).then(() => { for (const R of netRemotes.values()) if (R.label && R.name !== crewShowName(R.by, R.nick)){ R.name = crewShowName(R.by, R.nick); freeObj(R.label); R.label = makeLabel(R.name, '#5ef2ff', 1); R.label.scale.set(5.2, 1.3, 1); scene.add(R.label); } });
    frSoon();
  }
  // crew chat: set phrases only (no typing), shown in the crew box and above the car
  function frSay(i){
    if (!FR.room || !(i >= 0 && i < FR_SAY.length) || game.time - FR.chatT < 1.2) return;
    FR.chatT = game.time; FR.chatN++; FR.chatM = i; netSend(true); frFeed('You', FR_SAY[i]);
  }
  function frSaid(R, text){
    const who = crewShowName(R.id || R.by, R.nick); frFeed(who, text); blip(740, .06, 'sine');
    if (R.bub) freeObj(R.bub);
    R.bub = makeLabel(text, '#ffd166', 1); R.bub.scale.set(5.2, 1.3, 1); R.bub.userData.t = 4; scene.add(R.bub);
  }
  function frFeed(who, text){ FR.feed.push({ who, text, t: 9 }); if (FR.feed.length > 4) FR.feed.shift(); frHud(); }

  /* ---------- friends list: ids only, private to you ---------- */
  function frLoad(){
    const clean = l => Array.isArray(l) ? l.slice(0, 80).map(e => e && frId(e.id) ? { id: e.id, t: Math.max(0, +e.t || 0), s: e.s ? 1 : 0 } : null).filter(Boolean) : [];
    let local = []; try { local = clean(JSON.parse(store.get('roadRiot.friends') || '{}').list); } catch(e){}
    FR.list = local;
    if (FR.db && FR.myId){
      FR.doc = FR.db.doc('data/users/' + FR.myId + '/friends');
      FR.doc.get().then(snap => { const d = snap && snap.exists ? snap.data() : null, far = clean(d && d.list);
        for (const e of far){ const m = FR.list.find(x => x.id === e.id); if (m){ m.t = Math.max(m.t, e.t); m.s = m.s || e.s; } else FR.list.push(e); }
        frRender(); }, () => { FR.doc = null; });
    }
  }
  function frSave(){
    FR.list.sort((a, b) => b.s - a.s || b.t - a.t);
    let n = 0; FR.list = FR.list.filter(e => e.s || ++n <= 30);   // starred friends stay; the 30 newest recent players
    const body = { v: 1, list: FR.list.map(e => ({ id: e.id, t: e.t, s: e.s })) };
    store.set('roadRiot.friends', JSON.stringify(body));
    if (FR.doc) FR.doc.set(body).catch(() => {});
  }
  function frRecent(id){ if (!id || id === FR.myId) return; const e = FR.list.find(x => x.id === id); if (e) e.t = Date.now(); else FR.list.push({ id, t: Date.now(), s: 0 }); FR.dirty = true; }
  function frStar(id){ const e = FR.list.find(x => x.id === id) || (FR.list.push({ id, t: Date.now(), s: 0 }), FR.list[FR.list.length - 1]); e.s = e.s ? 0 : 1; frSave(); blip(e.s ? 1180 : 520, .08, 'triangle'); frRender(); }
  const frOnline = id => [...FR.people.values()].find(o => o.id === id) || null;

  /* ---------- the Friends panel ---------- */
  function frOpen(){
    if (!$('frPanel').hidden) return;
    FR.from = game.state === 'play' ? 'play' : 'menu';
    if (game.state === 'play'){ game.state = 'friends'; if (game.player){ game.player.vx *= 0.2; game.player.vz *= 0.2; } for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true; }
    $('menu').hidden = true; $('frPanel').hidden = false; FR.openT = performance.now(); frRender();
  }
  function frClose(stay){
    if ($('frPanel').hidden) return; $('frPanel').hidden = true;
    if (FR.from === 'play'){ if (game.state === 'friends'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
    else if (!stay && game.state === 'menu') $('menu').hidden = false;
  }
  window.openFriends = () => frOpen();
  $('frBtn').onclick = () => frOpen();
  $('frClose').onclick = () => frClose();
  addEventListener('keydown', e => { if ($('frPanel').hidden || e.repeat || performance.now() - (FR.openT || 0) < 250) return; if (e.code === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); frClose(); } }, true);
  function frSoon(){ if (!$('frPanel').hidden && performance.now() - FR.renderT > 700) frRender(); }
  const frEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const frB = (text, act, arg, main) => { const b = frEl('button', 'btn' + (main ? ' primary' : ''), text); b.dataset.fr = act; if (arg != null) b.dataset.arg = arg; return b; };
  const FR_WHERE = { menu: 'In the menu', city: 'Driving', race: 'Racing', space: 'In space' };
  function frAgo(t){ const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 2880 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }
  async function frRender(){
    if ($('frPanel').hidden) return; FR.renderT = performance.now();
    await frResolve([...FR.people.values()].map(o => o.id).concat(FR.list.map(e => e.id), [...netRemotes.values()].map(R => R.id)));
    const B = $('frBody'), out = [], sec = t => out.push(frEl('div', 'frSec', t)), note = t => out.push(frEl('p', 'frNote', t));
    const row = (name, sub, ...btns) => { const r = frEl('div', 'frRow'), d = frEl('div'); d.append(frEl('b', null, name), frEl('span', null, sub)); r.append(d, ...btns.filter(Boolean)); out.push(r); };
    const star = id => id ? frB((FR.list.find(e => e.id === id && e.s) ? '★' : '☆'), 'star', id) : null;
    if (!FR.lobby){
      note(window.claude && window.claude.use ? 'Connecting… Sign in on the claude.ai game page to drive with friends.' : 'Open the game on its claude.ai page to drive with friends. Here you play solo.');
    } else if (!FR.room){
      sec('Your crew'); note('Make a crew and invite friends, or type a friend’s crew code.');
      const r = frEl('div', 'frRow frJoin'), inp = frEl('input'); inp.id = 'frCodeIn'; inp.maxLength = 4; inp.placeholder = 'CODE'; inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') crewJoin(inp.value); });
      inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
      r.append(frB('Make a crew', 'make', null, true), inp, frB('Join', 'join')); out.push(r);
    } else {
      const head = frEl('div', 'frRow frCrew'), d = frEl('div'); d.append(frEl('span', null, 'Crew code'), frEl('b', 'frCode', FR.code)); head.append(d, frB('Leave crew', 'leave')); out.push(head);
      const mates = [...netRemotes.values()];
      sec(`In your crew · ${mates.length} / ${FR_MAX}`);
      if (!mates.length) note('Nobody else yet. Invite someone below or tell a friend the code.');
      const f = game.player ? focus() : null;
      for (const R of mates){ const nm = crewShowName(R.id, R.nick), dist = f && R.world === 'city' ? Math.round(Math.hypot(R.x - f.x, R.z - f.z)) + ' m away' : FR_WHERE[R.world] || '';
        row(nm, dist, frB(FR.follow === R.peer ? 'Stop' : 'Follow', 'follow', R.peer, FR.follow !== R.peer && R.world === 'city'), star(R.id)); }
      sec('Race the crew'); { const r = frEl('div', 'frBtns'); for (const T of TRACKS) r.append(frB(T.name, 'race', T.id)); out.push(r); }
      sec('Say'); { const r = frEl('div', 'frBtns'); FR_SAY.forEach((t, i) => r.append(frB(t, 'say', i))); out.push(r); }
    }
    if (FR.lobby){
      const ppl = [...FR.people.values()];
      sec(`Who's online · ${ppl.length}`);
      if (!ppl.length) note('Nobody else is playing right now.');
      for (const o of ppl.slice(0, 30)){ const nm = crewShowName(o.id, o.nick), mine = o.crew && o.crew === FR.code;
        row(nm, mine ? 'In your crew' : (o.crew ? 'In a crew · ' : '') + FR_WHERE[o.world], !mine && o.crew ? frB('Join', 'join', o.crew) : null, !mine ? frB('Invite', 'invite', o.peer, true) : null, star(o.id)); }
    }
    const stars = FR.list.filter(e => e.s), recent = FR.list.filter(e => !e.s).sort((a, b) => b.t - a.t).slice(0, 12);
    sec(`Friends · ${stars.length}`);
    if (!stars.length) note('Tap ☆ next to someone you drove with to make them a friend.');
    for (const e of stars){ const o = frOnline(e.id), nm = crewShowName(e.id, o && o.nick);
      row(nm, o ? (o.crew ? (o.crew === FR.code ? 'In your crew' : 'Online · in a crew') : 'Online · ' + FR_WHERE[o.world]) : 'Offline', o && o.crew && o.crew !== FR.code ? frB('Join', 'join', o.crew, true) : null, o && o.crew !== FR.code ? frB('Invite', 'invite', o.peer) : null, star(e.id)); }
    if (recent.length){ sec('Recent players'); for (const e of recent){ const o = frOnline(e.id); row(crewShowName(e.id, o && o.nick), o ? 'Online now' : 'Played ' + frAgo(e.t), star(e.id)); } }
    B.replaceChildren(...out);
  }
  $('frBody').addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-fr]'); if (!b) return;
    const a = b.dataset.fr, arg = b.dataset.arg;
    if (a === 'make') crewMake();
    else if (a === 'join') crewJoin(arg || ($('frCodeIn') && $('frCodeIn').value));
    else if (a === 'leave') crewLeave();
    else if (a === 'invite') frInvite(arg);
    else if (a === 'star') frStar(arg);
    else if (a === 'say') frSay(+arg);
    else if (a === 'follow'){ FR.follow = FR.follow === arg ? null : arg; if (!FR.follow) setWaypoint(null); else { const R = netRemotes.get(arg); if (R) banner('FOLLOW', crewShowName(R.id, R.nick), 'var(--cyan)'); } netSend(true); frRender(); }
    else if (a === 'race' && FR.room && TRACKS.some(t => t.id === arg)){
      frClose(true); $('menu').hidden = true; $('racePick').hidden = true;
      game.raceCfg.track = arg; game.raceCfg.online = { id: (game.netMe || 'me') + ':' + Date.now(), at: Date.now() + 15000, host: true }; startMode('race');
      banner('CREW RACE', 'Your crew has 15 seconds to join', 'var(--cyan)');
    }
  });

  /* ---------- crew box in the corner: code, chat lines, quick phrases ---------- */
  { const hud = frEl('div'); hud.id = 'crewHud'; hud.hidden = true;
    const top = frEl('div', 'frHudTop'), b = frEl('button', 'frHudBtn'); b.id = 'crewHudBtn'; const t = frEl('button', 'frHudBtn', 'Say'); t.id = 'crewSayBtn';
    top.append(b, t); const feed = frEl('div'); feed.id = 'crewFeed'; const tray = frEl('div'); tray.id = 'crewTray'; tray.hidden = true;
    FR_SAY.forEach((s, i) => { const x = frEl('button', 'frHudBtn', s); x.onclick = () => { frSay(i); tray.hidden = true; }; tray.append(x); });
    hud.append(top, feed, tray); $('tl').append(hud);
    b.onclick = () => frOpen(); t.onclick = () => { tray.hidden = !tray.hidden; };
    for (const ev of ['pointerdown', 'mousedown', 'touchstart']) hud.addEventListener(ev, e => e.stopPropagation()); }
  function frHud(){
    const on = !!FR.room && !!game.mode && game.state !== 'menu'; $('crewHud').hidden = !on; if (!on) return;
    const n = netRemotes.size; $('crewHudBtn').textContent = `Crew ${FR.code} · ${n} friend${n === 1 ? '' : 's'}`;
    const lines = FR.feed.filter(l => l.t > 0).map(l => { const d = frEl('div'); d.append(frEl('b', null, l.who + ': '), document.createTextNode(l.text)); d.style.opacity = Math.min(1, l.t / 2); return d; });
    $('crewFeed').replaceChildren(...lines);
  }

  /* ---------- every frame: lobby status, follow the leader, chat bubbles, bumping into friends ---------- */
  let frT = 0;
  onHook('frame', (realDt) => {
    if (!FR.lobby) return;
    // a crew holds 9 drivers: if it was already full when you came in, step back out
    if (FR.fullT > 0 && (FR.fullT -= realDt) <= 0 && FR.room && FR.room.peers().filter(p => p.kind === 'viewer' && !p.isMe).length > FR_MAX){ crewLeave(true); banner('CREW FULL', `A crew holds ${FR_MAX + 1} drivers`, 'var(--pink)'); }
    if (FR.invShow && (FR.invT -= realDt) <= 0){ FR.invShow = null; $('frInvite').hidden = true; }
    for (const l of FR.feed) l.t -= realDt;
    for (const R of netRemotes.values()) if (R.bub){ R.bub.userData.t -= realDt; R.bub.visible = R.mesh && R.mesh.visible && R.bub.userData.t > 0; R.bub.position.set(R.x, R.y + (R.foot ? 3.9 : 4.6), R.z); if (R.bub.userData.t <= 0){ freeObj(R.bub); R.bub = null; } }
    if ((frT -= realDt) > 0) return; frT = 0.25;
    frLobbySend(false); frHud();
    if (FR.dirty && Date.now() - FR.saveT > 20000){ FR.dirty = false; FR.saveT = Date.now(); frSave(); }
    // follow the leader: the waypoint rides on your friend
    if (FR.follow){
      const R = netRemotes.get(FR.follow), f = game.player ? focus() : null;
      if (!R || R.world !== 'city'){ FR.follow = null; setWaypoint(null); netSend(true); }
      else if (f && game.mode === 'free' && !game.mission){ const d = Math.hypot(R.x - f.x, R.z - f.z); if (d > 75) setWaypoint({ x: R.x, z: R.z, name: 'Following ' + crewShowName(R.id, R.nick) }); else if (game.waypoint) setWaypoint(null); }
    }
    if (!$('frPanel').hidden && FR.room) frSoon();
  });
  // friends' cars are solid, but only bump you: no damage, no wrecks
  onHook('play', () => {
    if (!FR.room || !game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket) return;
    for (const R of netRemotes.values()){
      if (!R.car || !R.shown || !R.mesh || !R.mesh.visible || Math.abs((R.y || 0) - (game.player.y || 0)) > 2) continue;
      const dx = game.player.x - R.x, dz = game.player.z - R.z, d = Math.hypot(dx, dz), D = 3.3; if (d >= D || d < 0.01) continue;
      const nx = dx / d, nz = dz / d; game.player.x += nx * (D - d) * 0.7; game.player.z += nz * (D - d) * 0.7;
      const vn = (game.player.vx - (R.vx || 0)) * nx + (game.player.vz - (R.vz || 0)) * nz;
      if (vn < 0){ game.player.vx -= vn * nx * 1.3; game.player.vz -= vn * nz * 1.3; if (-vn > 4 && game.time - (R.bumpT || -9) > 0.4){ R.bumpT = game.time; blip(110, .12, 'square'); game.shake = Math.max(game.shake, Math.min(0.6, -vn / 40)); } }
    }
  });
  // your horn (H) is heard by your crew
  wrap('slPlayerHorn', _h => function(...a){ const cd = SL.hornCD; const r = _h.apply(this, a); if (SL.hornCD !== cd && FR.room){ FR.hornN++; netSend(true); } return r; });
  // recent players also come from online races
  onHook('event', (type, d) => { if (type === 'race' && d && d.online) for (const R of netRemotes.values()) if (R.id) frRecent(R.id); });
  if (!FR.lobby) frLoad();
}
