// @ts-nocheck — converted from src/legacy/270-A-phone-radio.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, api, clamp, define, game, onHook, store } from '@core';

/** boots exactly where src/legacy/270-A-phone-radio.js used to run (src/modules/index.ts) */
export const slot = '270-A-phone-radio';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly PH: any;
    readonly phData: any;
    readonly phEsc: any;
    readonly phCool: any;
    readonly PH_PEOPLE: any;
    readonly PH_CAP: any;
    readonly PH_ICON: any;
    phText: any;
    phPost: any;
    readonly phDist: any;
    readonly phHead: any;
    phRender: any;
    phOpen: any;
  }
}

export function init(): void {
  const { renderer, post, HILL_TOP, persist, focus, GIVERS, garageSpot, cine, storyLeft, VEX, ROOK, isTouch, blip,
    agFew, banner, toast, ISLANDS, AIRPORTS, setWaypoint, rocket, STATIONS, PAINT_SHOPS, HIDE_SPOTS } = L;
  define({ phReply: phReplyBase, phPlaces: phPlacesBase, phRender: phRenderBase });   // wrappable: wrap('phReply', next => …)
  provide({ get PH(){ return PH; }, get phData(){ return phData; }, get phEsc(){ return phEsc; },
    get phCool(){ return phCool; }, get PH_PEOPLE(){ return PH_PEOPLE; }, get PH_CAP(){ return PH_CAP; },
    get PH_ICON(){ return PH_ICON; }, phText, phPost, get phDist(){ return phDist; }, get phHead(){ return phHead; },
    phRender, phOpen });
  /*@@JS_A@@*/
  /* ================= the phone (Tab): Messages, the Macha! feed and a Map. The game keeps running behind it ================= */
  const PH = { open: false, app: 'home', thread: null, offerT: 50, welcomeT: -1, tick: 0, saveT: 0, dirty: false, cd: {}, peak: 0, snapQ: [], noteT: 0, noteGo: null, pics: {} };
  try { PH.pics = JSON.parse(store.get('roadRiot.phonePics') || '{}') || {}; } catch(e){ PH.pics = {}; }
  // everything the phone keeps (texts, posts, followers) lives in save.phone, so it follows your save slot and account
  const phData = () => { const p = game.save.phone || (game.save.phone = {}); if (!Array.isArray(p.msgs)) p.msgs = []; if (!Array.isArray(p.posts)) p.posts = []; if (!(p.followers >= 0)) p.followers = 12; return p; };
  const phPick = a => a[Math.floor(Math.random() * a.length)];
  const phId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const phEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const phNum = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n));
  const phAgo = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd'; };
  const phCool = (k, s) => { const n = performance.now(); if ((PH.cd[k] || -1e12) > n) return false; PH.cd[k] = n + s * 1000; return true; };
  const PH_PAL = ['#ff4fa3', '#5ef2ff', '#ffd166', '#9dff3a', '#ffb08a', '#c04cff', '#ffc6dc'];
  const phCol = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return PH_PAL[Math.abs(h) % PH_PAL.length]; };

  // ---------- contacts ----------
  const PH_PEOPLE = {
    vex: { name: 'Vex', sub: 'crew boss', color: VEX, ini: 'V', yes: 'Good. Don\'t be late.', no: 'Hmph. Your loss.', ok: 'Don\'t let it go to your head.' },
    rook: { name: 'Rook', sub: 'racer', color: ROOK, ini: 'R', yes: 'Race you there! 🏁', no: 'Scared? 😏 Just kidding.', ok: 'Haha 😂 see you on the road' },
    meena: { name: 'Meena Akka', sub: 'Parcel Rush', color: '#ffb08a', ini: 'M', yes: 'Romba thanks kanna! Drive safe 🙏', no: 'Okay, eat something first!', ok: '😊🙏' },
    kumar: { name: 'Kumar Anna', sub: 'Auto Taxi', color: '#ffd166', ini: 'K', yes: 'Super da! I\'ll keep the meter off 😄', no: 'Paravaillai, next time.', ok: '👍 Super da' },
    siva: { name: 'Smasher Siva', sub: 'Demolition', color: '#ff4fa3', ini: 'S', yes: 'Haha! Bring the noise! 💥', no: 'Boring! 😴', ok: '🤘🤘' },
  };
  const PH_GIVER_WHO = { delivery: 'meena', taxi: 'kumar', smash: 'siva', stunt: 'rook', story: 'vex' };
  const PH_OFFERS = {
    delivery: ['Got a parcel job for you, kanna! Come to Parcel Rush 📦', 'Hot idlis need delivering. Fast fast! Can you come?', 'One box, one city, one clock. You in?', 'Big parcel, small time. Only you can do it!'],
    taxi: ['Passenger waiting da! My auto broke, can you drive them home?', 'Customer wants a fast ride. Come to the Auto Taxi stand!', 'Meter is running macha. Need a driver now! 🛺', 'A paati wants to reach the temple quickly. Help?'],
    smash: ['Smash time! 8 cars, 60 seconds. Bring your bumper 💥', 'Bored. Want to crunch some cars? Demolition yard, now.', 'My smash record is 8. Beat it? 😤', 'Fresh traffic jam in town. Perfect for smashing!'],
    stunt: ['Air Time is open. Bet you can\'t fly 6 seconds 😏', 'The jumps are calling. Come fly!', 'Big air challenge. Loser buys filter coffee ☕', 'I did 5 seconds of air today. Your turn.'],
    story: ['Got work for you. Come to my crew spot.', 'You ready for the next job? Don\'t keep me waiting.', 'My crew keeps talking about you. Come prove them right.'],
  };

  // ---------- the Macha! feed: invented city people post about what you do ----------
  const PH_FOLKS = ['karthik_revs', 'priya.zooms', 'chennai_chitti', 'marina_mani', 'kutty_raja', 'lakshmi_paati', 'dj_dosa', 'biryani_bala', 'sundari_snaps', 'auto_anbu', 'kaapi_kid', 'nila_vlogs', 'mylapore_mouse', 'thambi_turbo', 'jasmine_jaya'];
  const PH_CAP = {
    trick: ['Semma {x} macha! 🔥', 'Ayyo, this driver is flying da! {x}!', 'Vera level {x}! How bro? 😮', 'Car-ah, rocket-ah? Full mass {x}!', 'Paathiya? {x} right near my house! Mass!', 'My thatha saw this {x} and dropped his coffee ☕😂'],
    escape: ['Police uncle full confused! Escaped with {n} stars 😂', 'Gone like Marina wind! {n}-star getaway 💨', 'Ennada nadakudhu? {n} stars and STILL escaped!', 'Chase over. Police: 0, this driver: 1 😎', 'Saw the chase from my balcony. Semma escape macha!'],
    race: ['First place! Thalaiva level driving 🏆', 'Race-la number one macha! 🥇', 'Nobody can catch this car da! Winner winner, biryani dinner 🍗', 'Street race champion of Chennai! Vera level 🏁'],
    raceLose: ['P{n} in the race. Next time sure win da 💪', 'Almost! P{n}. Practice-u practice-u 🏁', 'Race over, P{n}. Still semma driving macha'],
    takedown: ['Police car stopped! Ayyo paavam 😅', 'Boom! Police car down. Movie scene-ah? 🎬', 'Takedown! My paati clapped from the window 👏'],
    swat: ['A SWAT truck?! Flipped like a dosa 😱', 'SWAT truck down! This driver is full mass 💥'],
    busted: ['Caught da! Better luck next time 🚓', 'Police uncle wins this round 😂', 'Busted near my street! Don\'t worry, comeback loading...'],
    crash: ['Ayyo! Who put that there? 😂', 'Dent dent dent... garage bill loading 🔧', 'Full dhamaal crash! Driver is okay, car is crying 😭', 'Boom! Even the pigeons flew away 🐦'],
    mission: ['{x} done! Semma work macha 👍', 'Job finished: {x}. Chennai\'s best driver! ⭐', '{x}? Easy-peasy for this driver 😎'],
    story: ['Vex\'s crew is talking about this driver... 👀', 'Big moves in the city tonight! 🔥'],
    photo: ['Wow, nice click macha! 📸', 'Postcard from Chennai 🌅', 'Frame it and put it on the wall da!', 'Photographer + driver = full talent 😍'],
    level: ['Level {n} driver! Fan club growing 📈', 'Level {n}! Autograph please? ✍️'],
  };
  const PH_CM = ['Super da!', '🔥🔥🔥', 'Teach me macha', 'My paati drives faster 😜', 'Vera level!', 'Haha 😂', 'Mass!', 'Where is this? Marina?', 'Next time take me also!', 'Semma!', 'Thalaiva! 🙌', 'Ayyo 😱', 'Legend!', 'Follow back pls 🙏', 'Chennai pride 💛', 'Super-o super!'];
  const PH_ICON = { trick: '🔥', escape: '💨', race: '🏆', raceLose: '🏁', takedown: '🚓', swat: '💥', busted: '🚨', crash: '💥', mission: '⭐', story: '👀', photo: '📸', level: '📈' };

  // ---------- sounds and the little pop-up at the top of the screen ----------
  function phPing(){ blip(1568, .07, 'sine'); setTimeout(() => blip(2093, .1, 'sine'), 90); }
  function phNote(app, title, text, color, ini, go){
    if (agFew() && game.state === 'play' && /^Macha!/.test(app)) return;   // Fewer popups: feed posts wait quietly in the phone app (group AG)
    const el = $('phNote'), av = el.querySelector('.phAv');
    toast('phone', 1, 3.6, () => { av.textContent = ini; av.style.background = color;
      el.querySelector('small').textContent = app; el.querySelector('b').textContent = title; el.querySelector('.tx span').textContent = text;
      el.classList.add('show'); PH.noteT = 4; PH.noteGo = go; }, () => { el.classList.remove('show'); PH.noteT = 0; });
  }
  $('phNote').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); $('phNote').classList.remove('show'); PH.noteT = 0; if (PH.noteGo && game.state === 'play') PH.noteGo(); });

  // ---------- messages ----------
  function phText(from, text, extra){
    const P = phData(), who = PH_PEOPLE[from]; if (!who) return;
    const viewing = PH.open && PH.app === 'thread' && PH.thread === from;
    const m = Object.assign({ id: phId(), from, text, t: Date.now(), u: viewing ? 0 : 1, rep: ['😎', 'Thanks!'], ans: [who.ok, who.ok] }, extra || {});
    P.msgs.push(m); if (P.msgs.length > 80) P.msgs.splice(0, P.msgs.length - 80);
    persist(); phPing();
    if (!viewing) phNote('Messages', who.name, text, who.color, who.ini, () => phGo('thread', from));
    phRender(true);
  }
  function phOffer(){
    const opts = GIVERS.map((g, i) => [g, i]).filter(([g]) => PH_OFFERS[g.type] && (g.type !== 'story' || storyLeft()));
    if (!opts.length) return; const [g, i] = phPick(opts), who = PH_PEOPLE[PH_GIVER_WHO[g.type]];
    phText(PH_GIVER_WHO[g.type], phPick(PH_OFFERS[g.type]), { giver: i, rep: ['On my way! 🚗', 'Busy now, later!'], ans: [who.yes, who.no] });
  }
  function phRoute(i){ const g = GIVERS[i]; if (!g) return; setWaypoint({ x: g.x, z: g.z, name: g.name }); banner('ROUTE SET', g.name, 'var(--cyan)'); blip(880, .1, 'triangle'); }
  function phReply(...a){ return api.phReply.apply(this, a); }   // wrappable: wrap('phReply', next => …)
  function phReplyBase(id, k){
    const P = phData(), m = P.msgs.find(x => x.id === id); if (!m || m.done !== undefined || !m.rep || !m.rep[k]) return;
    m.done = k; P.msgs.push({ id: phId(), from: m.from, me: 1, text: m.rep[k], t: Date.now() });
    if (k === 0 && m.giver !== undefined) phRoute(m.giver);
    persist(); phRender(true);
    const ans = m.ans && m.ans[k]; if (ans) setTimeout(() => phText(m.from, ans, { rep: null, ans: null }), 1500 + Math.random() * 1500);
  }

  // ---------- posts ----------
  function phPost(kind, vars, pic){
    const P = phData(), caps = PH_CAP[kind]; if (!caps) return; vars = vars || {};
    const big = vars.big || 1, cm = [], n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) cm.push({ by: phPick(PH_FOLKS), c: phPick(PH_CM) });
    const p = { id: 'p' + phId(), t: Date.now(), kind, by: phPick(PH_FOLKS), cap: phPick(caps).replace(/\{(\w+)\}/g, (_, k) => vars[k] !== undefined ? vars[k] : ''), likes: 0,
      goal: Math.round((30 + Math.random() * 90) * big + P.followers * (0.15 + Math.random() * 0.25)), cm, cs: 0 };
    P.posts.unshift(p); if (P.posts.length > 20) P.posts.length = 20;
    P.followers += Math.round((2 + Math.random() * 6) * big);
    if (pic) phSetPic(p.id, pic); else PH.snapQ.push(p.id);
    persist(); phPing();
    phNote('Macha! · new post about you', '@' + p.by, p.cap, phCol(p.by), p.by[0].toUpperCase(), () => phGo('feed'));
    phRender(true);
  }
  // pictures are kept in this browser only (not in the account save, they're too big)
  function phSetPic(id, url){
    PH.pics[id] = url; const ks = Object.keys(PH.pics); for (let i = 0; i < ks.length - 30; i++) delete PH.pics[ks[i]];
    store.set('roadRiot.phonePics', JSON.stringify(PH.pics));
  }
  // a snapshot of the game screen, taken right after the next picture is drawn (the canvas is only readable then)
  { const pr = post.render; post.render = function(){ const r = pr.apply(this, arguments); if (PH.snapQ.length) phSnap(); return r; }; }
  function phSnap(){
    const ids = PH.snapQ.splice(0), src = renderer.domElement, W = src.width, H = src.height; if (!W || !H) return;
    const c = PH.snapC || (PH.snapC = document.createElement('canvas')); c.width = 224; c.height = 140;
    const k = Math.min(W / 224, H / 140), sx = (W - 224 * k) / 2, sy = (H - 140 * k) / 2;
    const done = im => { try { c.getContext('2d').drawImage(im, 0, 0, 224, 140); const url = c.toDataURL('image/jpeg', 0.62); for (const id of ids) phSetPic(id, url); } catch(e){ return; }
      if (PH.open && PH.app === 'feed') phRender(); };
    // copied and shrunk in the background (createImageBitmap): a drawImage of the whole game picture made the game wait
    // for the graphics chip (a 50-250 ms hitch on a crash, the moment a post about you comes in)
    if (typeof createImageBitmap === 'function'){
      try { createImageBitmap(src, sx, sy, 224 * k, 140 * k, { resizeWidth: 224, resizeHeight: 140, resizeQuality: 'medium' }).then(b => { done(b); b.close(); }, () => {}); return; } catch(e){ /* below */ }
    }
    try { c.getContext('2d').drawImage(src, sx, sy, 224 * k, 140 * k, 0, 0, 224, 140); } catch(e){ return; }
    done(c);
  }
  function phPhoto(url){
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = 224; c.height = 140; const k = Math.min(im.width / 224, im.height / 140);
      c.getContext('2d').drawImage(im, (im.width - 224 * k) / 2, (im.height - 140 * k) / 2, 224 * k, 140 * k, 0, 0, 224, 140); phPost('photo', { big: 1.5 }, c.toDataURL('image/jpeg', 0.7)); };
    im.src = url;
  }
  function phLike(id){ const p = phData().posts.find(q => q.id === id); if (!p) return; p.liked = !p.liked; p.likes += p.liked ? 1 : -1; if (p.liked) blip(1320, .06, 'sine'); PH.dirty = true; phRender(); }

  // ---------- map places ----------
  function phPlaces(...a){ return api.phPlaces.apply(this, a); }   // wrappable: wrap('phPlaces', next => …)
  function phPlacesBase(){
    const L_ = [{ sec: 'Around town', ic: '🔧', col: '#8a6cff', name: 'Garage', sub: 'Buy and upgrade cars', x: garageSpot.x, z: garageSpot.z }];
    PAINT_SHOPS.forEach((p, i) => L_.push({ ic: '🎨', col: '#9dff3a', name: 'Paint Shop ' + (i + 1), sub: 'New colours', x: p.x, z: p.z }));
    HIDE_SPOTS.forEach((p, i) => L_.push({ ic: '🧽', col: '#5ef2ff', name: 'Car Wash ' + (i + 1), sub: 'Hide from the police', x: p.x, z: p.z }));
    L_.push({ ic: '⛰️', col: '#ffb08a', name: 'Sea View Hill top', sub: 'Best view in Chennai', x: HILL_TOP.x, z: HILL_TOP.z });
    GIVERS.forEach((g, i) => L_.push({ sec: i ? null : 'Missions', ic: '❗', col: '#' + new THREE.Color(g.color).getHexString(), name: g.name, sub: g.desc, x: g.x, z: g.z }));
    L_.push({ sec: 'Far away', ic: '🚀', col: '#ffd166', name: 'Space Center', sub: 'Fly a rocket to space', x: rocket.padX - 30, z: rocket.padZ });
    AIRPORTS.forEach(A => { const I = ISLANDS.find(I => I.name === A.name); L_.push({ ic: I ? '🏝️' : '✈️', col: I ? I.hex : '#5ef2ff', name: A.name, sub: I ? 'Island · airport' : 'Airport · planes', x: A.rx, z: A.rz0 + 60, A }); });
    for (const I of ISLANDS) if (!AIRPORTS.some(A => A.name === I.name)) L_.push({ ic: '🏝️', col: I.hex, name: I.name, sub: 'Island', x: I.x, z: I.z });
    return L_;
  }
  function phPlace(i){ const p = phPlaces()[i]; if (!p) return; setWaypoint(p.A || { x: p.x, z: p.z, name: p.name }); banner('ROUTE SET', p.name, 'var(--cyan)'); blip(880, .1, 'triangle'); phRender(); }

  // ---------- drawing the phone screen ----------
  const phDist = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
  const phHead = (title, sub, back) => `<div class="phHead"><button data-go="${back || 'home'}" aria-label="Back">‹</button><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const phCms = p => p.cm.slice(0, p.cs).map(c => `<div><b>@${phEsc(c.by)}</b>${phEsc(c.c)}</div>`).join('');
  function phPostHtml(p){
    const pic = PH.pics[p.id];
    return `<div class="phPost"><header><div class="phAv" style="background:${phCol(p.by)}">${p.by[0].toUpperCase()}</div><b>@${phEsc(p.by)}</b><span>${phAgo(p.t)}</span></header>`
      + (pic ? `<img class="phPic" src="${pic}" alt="">` : `<div class="phPic">${PH_ICON[p.kind] || '🚗'}</div>`)
      + `<p>${phEsc(p.cap)}</p><button class="phLike${p.liked ? ' on' : ''}" data-like="${p.id}">${p.liked ? '♥' : '♡'} <span data-lk="${p.id}">${phNum(p.likes)}</span> likes</button>`
      + `<div class="phCm" data-cm="${p.id}">${phCms(p)}</div></div>`;
  }
  function phRender(...a){ return api.phRender.apply(this, a); }   // wrappable: wrap('phRender', next => …)
  function phRenderBase(soft){
    if (!PH.open) return;
    const P = phData(), el = $('phApp'), app = PH.app; let h = '';
    $('phTime').textContent = ($('clock').textContent.split('·')[0] || '').trim();
    if (app === 'home'){
      const un = P.msgs.filter(m => m.u).length, np = P.posts.filter(p => p.t > (P.seen || 0)).length;
      h = `<div class="phClock">${phEsc($('phTime').textContent)}</div><div class="phDate">Chennai · ${phEsc(($('clock').textContent.split('·')[1] || '').trim())}</div>`
        + `<div class="phWid"><small>MACHA! FOLLOWERS</small><b>${phNum(P.followers)}</b><span>${P.posts.length} posts about you</span></div><div class="phGrid">`
        + `<button class="phIco" data-go="msgs"><span style="background:linear-gradient(140deg,#9dff3a,#1fa85a)">💬</span>Messages${un ? `<em>${un}</em>` : ''}</button>`
        + `<button class="phIco" data-go="feed"><span style="background:linear-gradient(140deg,#ff4fa3,#ffd166)">📸</span>Macha!${np ? `<em>${np}</em>` : ''}</button>`
        + `<button class="phIco" data-go="map"><span style="background:linear-gradient(140deg,#5ef2ff,#3a6cff)">🗺️</span>Map</button></div>`
        + `<div class="phHint">${isTouch ? 'Tap MORE, then PHONE,' : 'Tab or Esc'} to put the phone away</div>`;
    } else if (app === 'msgs'){
      const last = {}; for (const m of P.msgs) last[m.from] = m;
      const order = Object.keys(last).filter(k => PH_PEOPLE[k]).sort((a, b) => last[b].t - last[a].t);
      h = phHead('Messages') + (order.length ? order.map(k => { const w = PH_PEOPLE[k], m = last[k], un = P.msgs.some(x => x.from === k && x.u);
        return `<button class="phRow" data-th="${k}"><div class="phAv" style="background:${w.color}">${w.ini}</div><div class="tx"><b>${w.name}</b><span>${m.me ? 'You: ' : ''}${phEsc(m.text)}</span></div>${un ? '<i class="phDot"></i>' : `<span class="d">${phAgo(m.t)}</span>`}</button>`; }).join('')
        : '<div class="phEmpty">No messages yet. Drive around Chennai, people will text you!</div>');
    } else if (app === 'thread'){
      const k = PH.thread, w = PH_PEOPLE[k] || PH_PEOPLE.rook;
      for (const m of P.msgs) if (m.from === k && m.u){ m.u = 0; PH.dirty = true; }
      h = phHead(w.name, w.sub, 'msgs') + P.msgs.filter(m => m.from === k).map(m => {
        let b = `<div class="bub ${m.me ? 'me' : 'in'}">${phEsc(m.text)}<small>${phAgo(m.t)}</small></div>`;
        const route = !m.me && m.giver !== undefined && GIVERS[m.giver], rep = !m.me && m.rep && m.done === undefined;
        if (route || rep){
          b += '<div class="phActs">' + (route ? `<button class="btn primary" data-route="${m.giver}">📍 Set route</button>` : '');
          if (rep) m.rep.forEach((r, i) => { b += `<button class="btn" data-rep="${m.id}" data-k="${i}">${phEsc(r)}</button>`; });
          b += '</div>';
        }
        return b;
      }).join('');
    } else if (app === 'feed'){
      P.seen = Date.now(); const me = (typeof game.netName === 'string' && game.netName) || 'You', handle = me.toLowerCase().replace(/\s+/g, '_');
      h = phHead('Macha!', 'city feed') + `<div class="phMe"><div class="phAv" style="background:var(--gold)">${phEsc(me[0].toUpperCase())}</div><div><b>@${phEsc(handle)}</b>Chennai's newest star</div><strong>${phNum(P.followers)}<small>FOLLOWERS</small></strong></div>`
        + (P.posts.length ? P.posts.map(phPostHtml).join('') : '<div class="phEmpty">Nobody is posting about you yet. Do a big drift, win a race or escape the police!</div>');
    } else if (app === 'map'){
      const f = focus() || { x: 0, z: 0 };
      h = phHead('Map', 'tap a place for a route') + (game.waypoint ? `<div class="phActs"><button class="btn" data-clear="1">✕ Clear route: ${phEsc(game.waypoint.name)}</button></div>` : '');
      phPlaces().forEach((p, i) => {
        const d = Math.hypot(p.x - f.x, p.z - f.z), on = game.waypoint && Math.abs(game.waypoint.x - p.x) < 1 && Math.abs(game.waypoint.z - p.z) < 1;
        if (p.sec) h += `<div class="phSec">${p.sec}</div>`;
        h += `<button class="phRow${on ? ' on' : ''}" data-pl="${i}"><div class="phAv" style="background:${p.col}">${p.ic}</div><div class="tx"><b>${phEsc(p.name)}</b><span>${phEsc(p.sub)}</span></div><span class="d">${phDist(d)}</span></button>`;
      });
    }
    const keep = el.scrollTop, near = el.scrollHeight - el.clientHeight - keep < 40;
    el.innerHTML = h;
    if (soft) el.scrollTop = app === 'thread' && near ? el.scrollHeight : keep;
  }
  function phOpen(on){
    if (on === undefined) on = !PH.open;
    if (on && game.state !== 'play') return;
    PH.open = on; $('phone').classList.toggle('open', on);
    if (on){ $('phNote').classList.remove('show'); PH.noteT = 0; phRender(); $('phApp').scrollTop = PH.app === 'thread' ? 1e6 : 0; blip(990, .05, 'sine'); }
    else if (document.activeElement && $('phone').contains(document.activeElement)) document.activeElement.blur();
  }
  function phGo(app, thread){
    PH.app = app; PH.thread = thread || null;
    if (!PH.open) phOpen(true); else { phRender(); $('phApp').scrollTop = app === 'thread' ? 1e6 : 0; }
  }
  $('phone').addEventListener('mousedown', e => e.preventDefault());   // tapping the phone never takes keyboard focus (Space must stay the drift key)
  $('phone').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
    if (b.id === 'phX'){ phOpen(false); return; }
    if (b.id === 'phHome') phGo('home');
    else if (d.go) phGo(d.go);
    else if (d.th) phGo('thread', d.th);
    else if (d.route !== undefined) phRoute(+d.route);
    else if (d.rep) phReply(d.rep, +d.k);
    else if (d.like) phLike(d.like);
    else if (d.pl !== undefined) phPlace(+d.pl);
    else if (d.clear){ setWaypoint(null); phRender(); }
    blip(1200, .03, 'sine'); b.blur();
  });
  // Tab opens and closes the phone; Esc closes it (before the main key handler, so Esc doesn't also open the menu)
  addEventListener('keydown', e => {
    if (game.rebinding) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'Tab'){ if (game.state === 'play' || PH.open){ e.preventDefault(); if (!e.repeat) phOpen(); } return; }
    if (e.code === 'Escape' && PH.open){ e.preventDefault(); e.stopImmediatePropagation(); phOpen(false); }
  }, true);
  document.querySelector('#tbar [data-a="phone"]').addEventListener('pointerdown', e => { e.preventDefault(); if (game.state === 'play' || PH.open) phOpen(); });

  // ---------- the city reacts to what you do ----------
  function phGiverWho(name){ const g = GIVERS.find(g => g.name === name); return g && PH_GIVER_WHO[g.type]; }
  onHook('event', (type, d) => {
    d = d || {};
    if (type === 'trick'){ if (d.pts >= 1500 && phCool('post-trick', 35)) phPost('trick', { x: String(d.label || 'stunt').toLowerCase(), big: clamp(d.pts / 2000, 1, 4) }); }
    else if (type === 'escape'){
      const n = d.stars || 1;
      if (n >= 3 || phCool('post-escape', 60)) phPost('escape', { n, big: n });
      if (n >= 5){ phText('vex', 'Five stars and you STILL got away?! Okay... I\'m impressed. 😮'); setTimeout(() => phText('rook', 'FIVE STARS?! You\'re a legend!! 🤯'), 5000); }
      else if (n >= 3 && phCool('tx-esc', 120)) phText('rook', phPick([`Saw your chase on the news! ${n} stars, nice escape 😎`, 'The police are SO angry right now 😂 Good escape!']));
      if (d.hidden && phCool('tx-hide', 300)) setTimeout(() => phText('kumar', 'Hiding in the car wash? Smart da! 🧽'), 2500);
    }
    else if (type === 'busted'){
      if (phCool('post-busted', 60)) phPost('busted', { n: d.stars || 1 });
      if (phCool('tx-busted', 150)) setTimeout(() => phPick([() => phText('kumar', 'Ayyo, police caught you? Happens to everyone da. Chin up!'), () => phText('meena', 'Kanna, drive a little slowly next time, okay? 🙏')])(), 3000);
    }
    else if (type === 'race'){
      if (d.place === 1){ phPost('race', { big: 2.5 }); if (phCool('tx-race', 60)) setTimeout(() => phText('rook', 'You won the race?! Okay okay. Rematch soon. Me vs you 🏁'), 3000); }
      else { phPost('raceLose', { n: d.place, big: 1 }); if (phCool('tx-race', 120)) setTimeout(() => phText('rook', `P${d.place}? Not bad! Practise more, then come beat me 😎`), 3000); }
    }
    else if (type === 'takedown'){
      if (phCool('post-takedown', 40)) phPost(d.swat ? 'swat' : 'takedown', { big: d.swat ? 2 : 1 });
      if (d.swat && phCool('tx-swat', 180)) setTimeout(() => phText('siva', 'You flipped a SWAT truck?! TEACH ME!! 💥'), 2500);
      else if (!d.swat && phCool('tx-takedown', 300)) setTimeout(() => phText('siva', 'Heard a big CRUNCH from your side of town. Was that you? 😂'), 2500);
    }
    else if (type === 'mission'){
      const who = d.story >= 0 ? 'vex' : phGiverWho(d.name);
      if (d.ok){
        phPost(d.story >= 0 ? 'story' : 'mission', { x: d.name || 'Mission', big: 1.5 });
        const thanks = { meena: 'Parcel reached safely! You\'re my favourite driver kanna 📦', kumar: 'Passenger says you drive like a rocket! Super da 🛺', siva: 'That was beautiful destruction 😍', rook: 'Okay, that was some serious air! 🪂', vex: 'Not bad, new kid. I\'ll text you when I need you again.' };
        if (who && thanks[who] && phCool('tx-mission', 20)) setTimeout(() => phText(who, thanks[who]), 3500);
      } else if (who && phCool('tx-mfail', 120)) setTimeout(() => phText(who, who === 'vex' ? 'Hmph. Try again when you\'re ready.' : 'Paravaillai! Next time sure win 💪'), 3500);
    }
    else if (type === 'levelup'){ phPost('level', { n: d.level, big: 1.5 }); if (phCool('tx-level', 60)) setTimeout(() => phText('rook', `Level ${d.level}! The whole city is talking about you 📈`), 4000); }
    else if (type === 'crash'){ if (phCool('post-crash', 60)) phPost('crash'); }
    else if (type === 'photo'){ if (d.dataURL) phPhoto(d.dataURL); }
  });
  onHook('start', m => { PH.peak = 0; if (m === 'free' && !phData().welcomed) PH.welcomeT = 8; });
  onHook('play', (dt, speed) => {
    // a big crash: speed falls a lot faster than any brakes can manage
    const sp = game.player && !game.onFoot && !game.inPlane ? Math.hypot(game.player.vx, game.player.vz) : 0;
    if (game.mode === 'free' && PH.peak > 24 && sp < PH.peak - 16 && phCool('post-crash', 60)) phPost('crash');
    PH.peak = Math.max(sp, PH.peak - dt * 25);
    // mission offers arrive as texts every few minutes in Free Roam
    if (game.mode === 'free' && !game.mission){ if ((PH.offerT -= dt) <= 0){ PH.offerT = 150 + Math.random() * 100; phOffer(); } }
    if (PH.welcomeT > 0 && (PH.welcomeT -= dt) <= 0){ phData().welcomed = 1; phText('rook', `New phone? ${isTouch ? 'Tap MORE, then PHONE,' : 'Press Tab'} to read texts, see who's posting about you and set routes on the Map 📱`); }
  });
  onHook('frame', realDt => {
    if (game.state !== 'play'){ PH.peak = 0; if (PH.open) phOpen(false); }
    if (PH.noteT > 0 && (PH.noteT -= realDt) <= 0) $('phNote').classList.remove('show');
    if ((PH.tick += realDt) < 1) return; PH.tick = 0;
    // likes, comments and followers keep growing
    const P = phData(); let likes = false, more = false, fol = P.followers;
    for (const p of P.posts){
      if (p.likes < p.goal){ p.likes = Math.min(p.goal, p.likes + Math.max(1, Math.round((p.goal - p.likes) * (0.03 + Math.random() * 0.05)))); likes = true; if (Math.random() < 0.1) P.followers++; }
      if (p.cs < p.cm.length && Math.random() < 0.1){ p.cs++; more = true; }
    }
    if (likes || more) PH.dirty = true;
    if (PH.open){
      if (PH.app === 'feed' && (likes || more)) for (const p of P.posts){ const e = document.querySelector(`#phApp [data-lk="${p.id}"]`), c = document.querySelector(`#phApp [data-cm="${p.id}"]`); if (e) e.textContent = phNum(p.likes); if (c && c.childElementCount !== p.cs) c.innerHTML = phCms(p); }
      else if (PH.app === 'home' && P.followers !== fol) phRender(true);
      else if (PH.app === 'map'){ const f = focus() || { x: 0, z: 0 }, L_ = phPlaces(); for (const r of document.querySelectorAll('#phApp [data-pl]')){ const p = L_[+r.dataset.pl]; if (p) r.querySelector('.d').textContent = phDist(Math.hypot(p.x - f.x, p.z - f.z)); } }
    }
    if (PH.dirty && ++PH.saveT >= 20){ PH.saveT = 0; PH.dirty = false; persist(); }
  });

  /* ================= radio presenters and funny ads between the songs ================= */
  const RADIO_TALK = {
    'Sunset FM': { host: 'RJ Sundari', rate: 1.02, pitch: 1.12,
      talk: ['Vanakkam Chennai! RJ Sundari here on Sunset FM. Windows down, volume up!', 'That was a sunset classic. The next one is even more semma, stay tuned!', 'Traffic update: Mount Road is moving slowly, like my paati\'s scooter. Take the beach road!', 'Weather check: hot hot hot, like fresh bajji. Drink water, makkale!', 'Shout out to the driver doing drifts near Marina. Careful da, the seagulls are watching!', 'You\'re listening to Sunset FM, the only station louder than your neighbour\'s horn.', 'Fun fact: filter coffee tastes twenty percent better at sunset. Science, macha!', 'A caller says the police are chasing someone again. Not you, right? Right?', 'Sunset FM loves our auto drivers. Meter podunga, smile podunga!', 'Coming up: more hits, less homework. You\'re welcome, kids!', 'If you can hear this, you have excellent taste in radio. Romba thanks!', 'Golden hour in Chennai. Even the potholes look pretty now.', 'Remember: seat belt first, style second. RJ Sundari says so!', 'Request time! Someone in T. Nagar wants a song for their cat, Biscuit. This one is for you, Biscuit.'],
      ads: ['Hungry? Dosa Rocket! Crispy dosas delivered faster than a nitro boost. Dosa Rocket, zoom zoom!', 'Is your car sad? Bring it to Shiny Sheela\'s Car Spa. We wash, we wax, we even sing to it!', 'Kutty Kola! The fizzy drink with extra fizz. Warning: may cause happy burps.', 'Mega Murukku Mart! Buy one murukku, get one crunch free!', 'Lost your keys again? Try Beep Beep Key Finder. It beeps. You find. Simple!', 'Thatha\'s Tyre Shop. Tyres so round, they\'re basically circles. Guaranteed!', 'Dance like a superstar at Sekar\'s Super Steps dance class. First class free, second class also cheap!', 'Cool Breeze Fans. Feel the Marina Beach wind, inside your own bedroom!', 'Sweet Spot Halwa. So sweet, even your dentist will smile. Not really. Brush your teeth!', 'Rainbow Paint Shop! Make your car pink, gold or cyan. Or all three. We don\'t judge!', 'Super Sambar Masala. One spoon, and amma\'s sambar goes from good to legendary!'] },
    'Marina Lo-Fi': { host: 'RJ Chitra', rate: 0.92, pitch: 1.0,
      talk: ['Hey hey, it\'s RJ Chitra on Marina Lo-Fi. Slow beats for fast cars.', 'Breathe in... breathe out... now hit the nitro. Just kidding. Or am I?', 'That track was as smooth as fresh coconut water on the beach.', 'Late night drivers, this one is for you. Watch out for sleepy cows on the road.', 'Marina Lo-Fi. Study beats, chill beats, chase beats. All the beats.', 'Fun fact: the waves at Marina never take a holiday. Respect, waves.', 'Rain is coming soon. Perfect weather for bajji and lo-fi. Drive slow, okay?', 'Stuck in traffic? Relax. Count the auto rickshaws. I got to forty-two.', 'Sending good vibes to everyone in Mylapore. And to the auto drivers. Especially the auto drivers.', 'Next up, a song that sounds the way jasmine flowers smell. Trust me.', 'Your homework will still be there tomorrow. These beats won\'t. Enjoy!', 'Marina Lo-Fi. Sponsored by nobody, loved by everybody.', 'The moon is out over the Bay of Bengal. Beautiful, no?'],
      ads: ['Sleepy Sloth Pillows. So soft, you\'ll miss your own alarm. Sorry, amma!', 'Kaapi Cloud Cafe. Our coffee is so strong, it drives itself home.', 'Calm Kitty Cat Food. Your cat will finally stop judging you.', 'Nila Night Lamps. Like having your own little moon. No astronauts needed.', 'Paati\'s Secret Pickle. Spicy enough to wake up a dinosaur.', 'Feather Feet Slippers. Walk so quietly, your brother won\'t hear you take his chips.', 'Ocean Breeze Ice Cream. Seven flavours, zero brain freeze. Mostly.', 'Bookworm Library Cards. Read a book, become a genius. Or at least a smarter genius.', 'Tiny Tiffin Boxes. Lunch so tasty, your friends will try to swap. Don\'t swap!', 'Gentle Giant Umbrellas. Big enough for you, your friend and your friend\'s goat.', 'Snooze Button Deluxe. Five more minutes, forever.'] },
    'Turbo Drive': { host: 'DJ Thambi', rate: 1.14, pitch: 0.95,
      talk: ['TURBO DRIVE! DJ Thambi in the house! Foot down, macha!', 'That beat was faster than a police chase! The next one is faster still!', 'Is your engine screaming? Good! That means it\'s happy!', 'Big shout out to everyone drifting right now. Smoke it up, safely!', 'Turbo Drive: one hundred twenty-eight beats per minute, zero brakes. Okay, some brakes.', 'Speed tip: nitro on the straights, drift in the corners. You\'re welcome!', 'Somebody just jumped over a bus. Was it you? It was you, no?', 'Breaking news: Rook says she\'s the fastest in Chennai. Prove her wrong!', 'Turbo Drive keeps you awake better than five coffees!', 'Chennai, make some noise! Horns don\'t count. Okay, horns count.', 'The stunt park jumps are open. Go fly, superstars!', 'If the police are behind you, this song is for them. Bye bye, uncle!', 'Volume to the max! Unless amma is sleeping. Then volume to medium.'],
      ads: ['Rocket Rasam! So spicy, your car goes faster. Results may vary!', 'Zoom Zoom Energy Laddu. Eat one, run a marathon. Eat two, run two marathons!', 'Thunder Tyres. They grip the road like paati grips the TV remote!', 'Turbo Toothpaste. Brush in ten seconds flat. Sparkle at top speed!', 'Flash Fix Garage. We fix dents so fast, the dent forgets it happened.', 'Whoosh Sneakers. Run so fast, you arrive before you leave!', 'Blast Off Bubble Gum. The biggest bubbles in Chennai. Pop responsibly!', 'Nitro Noodles. Ready in two minutes. Eaten in two seconds!', 'Crash Pad Helmets. Look cool, stay safe, be the boss!', 'Max Volume Speakers. So loud, the fish in the Bay of Bengal start dancing!', 'Mega Mango Juice. One sip and you\'re in mango heaven, macha!'] },
  };
  const RT = { t: 25, show: 0, speaking: false, safety: 0, st: -1, bags: {}, el: document.createElement('div') };
  game.radioDuck = 1;   // the music gets quieter while the presenter talks
  RT.el.id = 'radioTick'; RT.el.innerHTML = '<span></span>'; $('radio').after(RT.el);
  if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch(e){}
  function radioHush(){ if (RT.speaking && window.speechSynthesis) try { speechSynthesis.cancel(); } catch(e){} RT.speaking = false; game.radioDuck = 1; }
  function radioSay(){
    const S = STATIONS[game.save.radio], R = S && RADIO_TALK[S.name]; if (!R) return;
    const ad = Math.random() < 0.45, list = ad ? R.ads : R.talk, key = S.name + (ad ? ':ad' : ':talk');
    let bag = RT.bags[key]; if (!bag || !bag.length) bag = RT.bags[key] = list.map((_, i) => i).sort(() => Math.random() - 0.5);   // no repeats until all are used
    const line = list[bag.pop()], el = RT.el, sp = el.firstChild, dur = Math.max(7, line.length * 0.075);
    el.classList.toggle('ad', ad); sp.textContent = (ad ? 'AD · ' : 'ON AIR · ' + R.host + ': ') + line; sp.style.animation = 'none';
    el.classList.add('on'); RT.show = dur + 1.5;
    const over = sp.offsetWidth - (el.clientWidth - 14); if (over > 0){ sp.style.setProperty('--rt', -over + 'px'); void sp.offsetWidth; sp.style.animation = `rtScroll ${dur}s linear forwards`; }
    radioSpeak(line, R, ad);
  }
  function radioSpeak(text, R, ad){
    const ss = window.speechSynthesis; if (!ss || game.muted || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')), vs = ss.getVoices();
      const v = vs.find(v => /^en[-_]IN/i.test(v.lang)) || vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
      if (v){ u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
      u.rate = R.rate * (ad ? 1.08 : 1); u.pitch = R.pitch * (ad ? 1.1 : 1); u.volume = 0.9;
      u.onstart = () => { RT.speaking = true; game.radioDuck = 0.3; };
      u.onend = u.onerror = () => { RT.speaking = false; game.radioDuck = 1; };
      RT.speaking = true; RT.safety = 25; ss.speak(u);
    } catch(e){ RT.speaking = false; game.radioDuck = 1; }
  }
  onHook('play', dt => {
    if (game.save.radio !== RT.st){ if (RT.st >= 0){ radioHush(); RT.el.classList.remove('on'); RT.show = 0; RT.t = 15 + Math.random() * 15; } RT.st = game.save.radio; }
    if (!game.save.radio || game.onFoot || game.inSpace) return;
    if ((RT.t -= dt) <= 0){ RT.t = 40 + Math.random() * 50; if (document.body.classList.contains('chase') || (typeof cine !== 'undefined' && cine.active)) RT.t = 12; else radioSay(); }
  });
  onHook('frame', realDt => {
    if (RT.speaking && (game.muted || game.state !== 'play' || !game.save.radio)) radioHush();
    if (RT.speaking && (RT.safety -= realDt) <= 0) radioHush();
    if (RT.show > 0 && (RT.show -= realDt) <= 0 && !RT.speaking) RT.el.classList.remove('on');
    if (RT.show <= 0 && !RT.speaking && RT.el.classList.contains('on')) RT.el.classList.remove('on');
  });
}
