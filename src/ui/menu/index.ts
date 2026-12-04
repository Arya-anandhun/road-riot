// @ts-nocheck — converted from src/legacy/460-U-brush-stroke-ui.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, clamp, fmtR, game, lerp, onHook } from '@core';
import * as RR_CORE from '@core';

/** boots exactly where src/legacy/460-U-brush-stroke-ui.js used to run (src/modules/index.ts) */
export const slot = '460-U-brush-stroke-ui';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly RRUI: any;
  }
}

export function init(): void {
  const { GFX_HIGH, renderer, floatRT, fog, hemi, sun, sunDir, post, skyDome, sunSprite, clouds, RIMS, GLOWS,
    makeCar, freeObj, CARS, paintGeo, mergeColored, syncMesh, COLORS, isTouch, openGarage, rebuildShowCar,
    netRemotes, daily, openRacePick, dressCar, carColor } = LG;
  provide({ get RRUI(){ return RRUI; } });
  // ---
  /*@@JS_U@@*/
  /* ===== group U: the new look. A rally-style menu: a diagonal colour panel with tyre tracks, brush-stroke buttons with
     metal badges and a big title on a torn stroke. Colours follow the clock (amber by day, pink neon at night, blended at
     dawn and dusk) through CSS variables, so every screen follows. Behind the menu your own car speeds away down a dirt
     road in a cloud of dust. The main menu also gets pages (Play, Places, My stuff, Options, Friends), a news feed and
     arrow-key / gamepad navigation. ===== */
  const RRUI = (() => {
    const menu = $('menu'), card = menu.querySelector('.mmCard'), rootS = document.documentElement.style;
    let navKbd = false;   // true while the menu is used with keys or a pad (then a button always has focus)
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    let seed = 90731; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const wave = n => { const P = []; for (let i = 0; i < n; i++) P.push([rnd() * 6.28, (i + 1) * (1.2 + rnd() * 2), 1 / (i + 1)]); return x => { let s = 0; for (const [p, f, a] of P) s += Math.sin(x * f + p) * a; return s; }; };

    // ---------- painted textures: brush strokes, torn paper, the split panel and tyre tracks (made once, kept as images) ----------
    function brush(W, H, endK, roughK, dry){
      const [c, g] = mk(W, H), top = wave(5), bot = wave(5), eL = wave(3), eR = wave(3), e = W * endK; g.fillStyle = '#fff';
      for (let y = 0; y < H; y += 2){
        const v = y / H, mid = 1 - Math.abs(v - 0.5) * 2;   // the middle bristles reach further than the edges
        const x0 = e * clamp(0.6 - eL(v * 4) * 0.22 - mid * 0.4 + rnd() * 0.4, 0, 1), x1 = W - e * clamp(0.55 - eR(v * 4) * 0.22 - mid * 0.35 + rnd() * 0.5, 0, 1);
        g.globalAlpha = 0.86 + rnd() * 0.14; g.fillRect(x0, y, x1 - x0, 2.3);
        if (rnd() < dry){ g.globalCompositeOperation = 'destination-out'; g.fillRect(x1 - rnd() * W * 0.3, y, 6 + rnd() * W * 0.05, 2.3); g.globalCompositeOperation = 'source-over'; }
      }
      g.globalAlpha = 1; const m = H * roughK;
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.moveTo(0, -1); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, m * (0.5 + top(x / W * 3) * 0.3) + rnd() * m * 0.4); g.lineTo(W, -1); g.fill();
      g.beginPath(); g.moveTo(0, H + 1); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, H - m * (0.5 + bot(x / W * 3) * 0.3) - rnd() * m * 0.4); g.lineTo(W, H + 1); g.fill();
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 46; i++){ const L = rnd() < 0.45, x = L ? rnd() * e * 1.1 : W - rnd() * e * 1.3, y = H * (0.12 + rnd() * 0.76); g.beginPath(); g.arc(x, y, 0.8 + rnd() * H * 0.025, 0, 6.29); g.fill(); }
      return c.toDataURL();
    }
    function torn(S, k){
      const [c, g] = mk(S, S), e = S * k, pts = [], st = 4, j = () => e * (0.25 + rnd() * 0.75); g.fillStyle = '#fff';
      for (let x = 0; x <= S; x += st) pts.push([x, j()]);
      for (let y = 0; y <= S; y += st) pts.push([S - j(), y]);
      for (let x = S; x >= 0; x -= st) pts.push([x, S - j()]);
      for (let y = S; y >= 0; y -= st) pts.push([j(), y]);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
      return c.toDataURL();
    }
    // the coloured panel: filled on one side of a rough diagonal edge, with dry-brush streaks and splatter past it
    function split(W, H, vert){
      const [c, g] = mk(W, H), wv = wave(6); g.fillStyle = '#fff';
      const edge = t => vert ? W * lerp(0.72, 0.96, t) + wv(t * 4) * W * 0.012 : H * lerp(0.2, 0.05, t) + wv(t * 4) * H * 0.02;
      g.beginPath();
      if (vert){ g.moveTo(0, 0); for (let y = 0; y <= H; y += 3) g.lineTo(edge(y / H) - rnd() * W * 0.012, y); g.lineTo(0, H); }
      else { g.moveTo(0, H); for (let x = 0; x <= W; x += 3) g.lineTo(x, edge(x / W) + rnd() * H * 0.015); g.lineTo(W, H); }
      g.closePath(); g.fill();
      for (let i = 0; i < 120; i++){
        const t = rnd(), len = (vert ? W : H) * (0.01 + rnd() * rnd() * 0.16), th = 1 + rnd() * 3.5; g.globalAlpha = 0.45 + rnd() * 0.55;
        if (vert) g.fillRect(edge(t) - 6, t * H, len, th); else g.fillRect(t * W, edge(t) + 6 - len, th, len);
      }
      for (let i = 0; i < 90; i++){
        const t = rnd(), d = rnd() * rnd() * (vert ? W : H) * 0.12, r = 0.6 + rnd() * 2.6; g.globalAlpha = 0.6 + rnd() * 0.4; g.beginPath();
        if (vert) g.arc(edge(t) + d, t * H, r, 0, 6.29); else g.arc(t * W, edge(t) - d, r, 0, 6.29); g.fill();
      }
      return c.toDataURL();
    }
    const bez = (P, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]); };
    function tread(S){
      const [c, g] = mk(S, S);
      for (let i = 0; i < 55; i++){ const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 100, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${0.03 + rnd() * 0.07})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.fillStyle = '#000';
      for (let k = 0; k < 4; k++){
        const P = k % 2 ? [[-30, rnd() * S], [S * 0.35, rnd() * S], [S * 0.65, rnd() * S], [S + 30, rnd() * S]] : [[rnd() * S, -30], [rnd() * S, S * 0.35], [rnd() * S, S * 0.65], [rnd() * S, S + 30]];
        const w = 30 + rnd() * 22, a = 0.12 + rnd() * 0.12; let prev = null, acc = 99;
        for (let i = 0; i <= 600; i++){
          const t = i / 600, p = bez(P, t), q = bez(P, Math.min(1, t + 0.002));
          if (prev) acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; if (acc < 9) continue; acc = 0;
          g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.globalAlpha = a * (0.5 + rnd() * 0.5);
          for (const s of [-1, 1]){ g.beginPath(); g.moveTo(-2, s * w * 0.5); g.lineTo(3, s * w * 0.5); g.lineTo(7, s * w * 0.06); g.lineTo(2, s * w * 0.06); g.closePath(); g.fill(); }
          g.restore();
        }
      }
      for (let i = 0; i < 1500; i++){ g.globalAlpha = 0.05 + rnd() * 0.2; const r = 0.6 + rnd() * 1.8; g.fillRect(rnd() * S, rnd() * S, r, r); }
      g.globalAlpha = 0.14; g.lineWidth = 1; g.strokeStyle = '#000';
      for (let i = 0; i < 26; i++){ const x = rnd() * S, y = rnd() * S, a = rnd() * 6.28, l = 20 + rnd() * 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      return c.toDataURL();
    }
    const url = s => `url(${s})`;
    rootS.setProperty('--uBrushM', url(brush(1024, 112, 0.07, 0.16, 0.22)));
    rootS.setProperty('--uBtnM', url(brush(512, 72, 0.08, 0.14, 0.12)));
    rootS.setProperty('--uTitleM', url(brush(1024, 300, 0.09, 0.12, 0.3)));
    rootS.setProperty('--uTornM', url(torn(256, 0.06)));
    rootS.setProperty('--uSplitV', url(split(512, 1024, true)));
    rootS.setProperty('--uSplitH', url(split(1024, 512, false)));
    rootS.setProperty('--uTread', url(tread(768)));

    // ---------- colours from the clock: amber by day, pink neon at night, a smooth blend at dawn and dusk ----------
    const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
    const PAL = {   // [day, night]
      uA: [0xffc414, 0xff3d9a], uA2: [0xff8a00, 0x6a22d8], uK: [0x111013, 0x170a28], uK2: [0x2e2b33, 0x3a1660], uHi: [0xffc414, 0x5ef2ff],
      uOnA: [0x1a1206, 0xfff3f8], uOnK: [0xffffff, 0xfff3f8], mute: [0xd3c8b6, 0xd9b8d6], uCardC: [0x131215, 0x1a0c2e],
    };
    const mix = (a, b, n) => { const A = hex(a), B = hex(b); return A.map((v, i) => Math.round(v + (B[i] - v) * n)); };
    let lastN = -1, themeT = 0;
    const nightK = t => 1 - sm(0.228, 0.285, t) * (1 - sm(0.735, 0.79, t));
    function theme(force){
      const n = Math.round(nightK(game.dayT) * 200) / 200; if (!force && n === lastN) return; lastN = n;
      // text colours switch over a shorter stretch of the blend, so words never sit in a muddy middle colour
      const nt = sm(0.3, 0.7, n);
      for (const k in PAL){ const c = mix(PAL[k][0], PAL[k][1], k === 'uOnA' || k === 'uHi' || k === 'uOnK' ? nt : n); rootS.setProperty(k === 'mute' ? '--mute' : '--' + k, `rgb(${c})`); }
      const cc = mix(PAL.uCardC[0], PAL.uCardC[1], n);
      rootS.setProperty('--uCard', `rgba(${cc},.94)`);
      rootS.setProperty('--panel', n > 0.999 ? '' : `rgba(${mix(0x141216, 0x1a0f2e, n)},${lerp(0.84, 0.78, n)})`);
      rootS.setProperty('--line', n > 0.999 ? '' : `rgba(${mix(0xffce5a, 0xffbedc, n)},${lerp(0.26, 0.2, n)})`);
      rootS.setProperty('--uGlow', `rgba(255,79,163,${(n * 0.75).toFixed(3)})`);
      rootS.setProperty('--uGlowC', `rgba(94,242,255,${(n * 0.7).toFixed(3)})`);
      rootS.setProperty('--uVeil', `rgba(${mix(0x0e0c10, 0x0e061a, n)},${lerp(0.58, 0.7, n)})`);
      rootS.setProperty('--uN', n);
      document.body.classList.toggle('uNight', n > 0.5);
    }

    // ---------- the main menu: pages, tabs, the Resume strip, a hint line, news feed and corner tags ----------
    const icons = {
      back: "M14.5 5 7.5 12l7 7", friends: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5M16 4.5a3.3 3.3 0 0 1 0 6.4M18 14.8c1.6.7 2.7 2.4 3 5.2", news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 12.5h6M7.5 16h4",
    };
    { const st = document.createElement('style'); st.textContent = Object.entries(icons).map(([k, d]) => `[data-ic=${k}]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")}`).join(''); document.head.append(st); }
    const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const modes = menu.querySelector('.mmModes'), mgrid = menu.querySelector('.mgrid'), foot = menu.querySelector('.mmFoot'), play = menu.querySelector('.mPlay');
    const title = menu.querySelector('.title'); if (title && title.textContent.trim() === 'Road Riot') title.innerHTML = 'Road <em>Riot</em>';
    modes.prepend($('resumeBtn'));   // Resume becomes the first strip (the same button, so its id and click still work)
    const hint = el('div', 'uHint'); hint.id = 'uHint'; play.append(hint);
    const tabs = el('nav'); tabs.id = 'uTabs'; tabs.setAttribute('aria-label', 'More');
    const PAGES = [['places', 'pin', 'Places'], ['stuff', 'bag', 'My stuff'], ['opts', 'gear', 'Options']];
    for (const [p, ic, label] of PAGES){ const b = el('button', 'uTab', label); b.dataset.ic = ic; b.dataset.go = p; b.onclick = () => page(p); tabs.append(b); }
    play.after(tabs);
    const back = el('button', 'uBack', 'Back'); back.id = 'uBack'; back.dataset.ic = 'back'; back.onclick = () => page('main'); mgrid.before(back);
    const online = el('section', 'mgrp uOnline', `<h2 class="mHead" data-ic="friends">Friends</h2><p class="uNote" id="uOnNote"></p><div class="row" style="justify-content:flex-start;gap:8px"><button class="btn primary" id="uOnRace">Race online friends</button></div>`);
    online.id = 'uOnline'; foot.before(online);
    $('uOnRace').onclick = () => openRacePick();
    // news feed (main page) and the brush tags in the bottom-right corner
    const news = el('section', 'uNews', '<div class="uNewsHead" data-ic="news">News</div><div class="uNewsRow" id="uNewsRow"></div>'); news.id = 'uNews'; card.append(news);
    const tags = el('div', 'uTags'); tags.id = 'uTags';
    const tagB = (id, ic, label, fn) => { const b = el('button', 'uTagB', label); b.id = id; b.dataset.ic = ic; b.onclick = fn; tags.append(b); return b; };
    tagB('uFriends', 'friends', 'Friends', () => { if (typeof window.openFriends === 'function') window.openFriends(); else page('online'); });
    tagB('uGarageTag', 'garage', 'Garage', () => $('mGarage').click());
    menu.append(tags);
    // pages: main (play strips + tabs + news), places, stuff, opts, online
    const PANEL_PAGE = { dailySec: 'stuff', statsSec: 'stuff', slots: 'stuff', propSec: 'stuff', setSec: 'opts', ctrlSec: 'opts' };
    function page(p){
      menu.dataset.upage = p; card.scrollTop = 0;
      for (const id in PANEL_PAGE){ const s = $(id); if (s) s.classList.toggle('uOff', PANEL_PAGE[id] !== p); }
      if (p === 'online') renderOnline();
      if (navKbd) setTimeout(() => focusFirst(), 0);
    }
    window.uiMenuPage = page;   // other parts of the game can open a page (e.g. page('online'))
    // a button in a page that is not open (e.g. a news card opening the Daily panel) switches to its page
    for (const [p, sel] of [['places', '.mPlaces'], ['stuff', '.mStuff'], ['opts', '.mOpts']]){ const s = menu.querySelector(sel); if (s) s.addEventListener('click', () => { if (menu.dataset.upage !== p) page(p); }, true); }
    function renderOnline(){
      const n = [...netRemotes.values()].filter(R => R.world).length;
      $('uOnNote').textContent = !game.netRoom ? 'Play together on the claude.ai game page when you are signed in. Pick your player name below.' : n ? `${n} friend${n === 1 ? '' : 's'} online now. Start a race and they can join!` : 'No friends online right now. When they open the game, you can race them.';
      $('uOnRace').disabled = !game.netRoom || !n;
    }
    page('main');
    // the hint line under the strips shows what the strip you point at does
    const showHint = b => { const p = b && b.querySelector('p'); hint.textContent = p ? p.textContent : b && b.id === 'resumeBtn' ? 'Back to the game, right where you left it.' : ''; };
    modes.addEventListener('mouseover', e => showHint(e.target.closest('.mode,#resumeBtn')));
    modes.addEventListener('focusin', e => showHint(e.target.closest('.mode,#resumeBtn')));
    modes.addEventListener('mouseleave', () => showHint(menu.querySelector('.mmModes :focus')));

    // ---------- news cards: real things in your game, each with a little picture ----------
    const NEWS = {}; let snapQ = [];
    function newsItems(){
      const out = [], ownedS = new Set(game.save.owned);
      const list = CARS.filter(c => !c.secret && !ownedS.has(c.id) && c.price > 0);
      const can = list.filter(c => c.price <= game.cash).sort((a, b) => b.price - a.price)[0], next = can || list.filter(c => c.price > game.cash).sort((a, b) => a.price - b.price)[0];
      if (next) out.push({ id: 'car', kick: can ? 'Buy it now!' : 'Next car', title: next.name, sub: can ? fmtR(next.price) : 'Save ' + fmtR(next.price - game.cash) + ' more', car: next,
        go: () => { openGarage('menu'); game.showId = next.id; rebuildShowCar(); } });
      const D = daily(); out.push({ id: 'daily', kick: 'Today', title: 'Daily challenges', sub: D.done.length + ' of ' + D.list.length + ' done', done: D.done.length,
        go: () => { page('stuff'); if ($('dailySec').hidden) $('dailyBtn').click(); } });
      if ($('mRally')) out.push({ id: 'rally', kick: 'Rally', title: 'Rally Country', sub: 'Dirt, jumps and dust', go: () => $('mRally').click() });
      if ($('cyMenuBtn')) out.push({ id: 'crews', kick: 'Street crews', title: 'Beat the bosses', sub: 'Win their turf and cars', go: () => $('cyMenuBtn').click() });
      out.push({ id: 'park', kick: 'New place', title: 'Pattaasu Park', sub: 'Loops and a mega jump', go: () => $('srMenuPark').click() });
      out.push({ id: 'meet', kick: 'New place', title: 'Alai Night Meet', sub: 'Show off your car', go: () => $('srMenuMeet').click() });
      const B = typeof LG.dragBest === 'function' ? LG.dragBest() : {}, best = B.b400 || B.b800;
      out.push({ id: 'drag', kick: 'Drag race', title: best ? (B.b400 ? '400 m · ' + B.b400.toFixed(2) + ' s' : '800 m · ' + B.b800.toFixed(2) + ' s') : 'Set a time', sub: best ? 'Your best. Beat it!' : 'Launch on green', go: () => $('mDrag').click() });
      return out;
    }
    addEventListener('hfimg', () => { for (const k in NEWS) NEWS[k].key = ''; if ($('uNewsRow')) renderNews(); });
    function renderNews(){
      const row = $('uNewsRow');
      for (const it of newsItems()){
        let N = NEWS[it.id];
        if (!N){ const b = el('button', 'uNew'), [c] = mk(240, 150); b.append(c, el('small'), el('b'), el('span')); b.dataset.n = it.id; row.append(b); N = NEWS[it.id] = { b, c, key: '' }; }
        N.go = it.go; N.b.onclick = () => N.go();
        const [k, t, s] = N.b.querySelectorAll('small,b,span'); k.textContent = it.kick; t.textContent = it.title; s.textContent = it.sub;
        N.b.setAttribute('aria-label', it.kick + ': ' + it.title + '. ' + it.sub);
        const key = it.id === 'car' ? it.car.id : it.id === 'daily' ? 'd' + it.done : it.id;
        if (key !== N.key){ N.key = key; draw2d(it, N.c); if (it.id === 'car') snapQ.push({ spec: it.car, col: it.car.col != null ? it.car.col : COLORS[(CARS.indexOf(it.car) * 7) % COLORS.length], c: N.c }); }
      }
    }
    // small paintings for the cards (the car card is replaced by a real 3D snapshot once the menu scene is up)
    function draw2d(it, c){
      const g = c.getContext('2d'), W = c.width, H = c.height, lg = (y0, y1, ...st) => { const gr = g.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => gr.addColorStop(i / (st.length - 1), s)); return gr; };
      const pic = window.HFI && HFI[it.id === 'park' ? 'stunt' : it.id];   // Higgsfield pictures for the place cards
      if (pic && pic.complete && pic.naturalWidth){ const k = Math.max(W / pic.naturalWidth, H / pic.naturalHeight), w = pic.naturalWidth * k, h = pic.naturalHeight * k; g.clearRect(0, 0, W, H); g.drawImage(pic, (W - w) / 2, (H - h) / 2, w, h); return; }
      g.save(); g.clearRect(0, 0, W, H);
      if (it.id === 'car'){ g.fillStyle = lg(0, H, '#ffcf6a', '#e2894a', '#6b4a3a'); g.fillRect(0, 0, W, H); g.fillStyle = '#2a1f2a'; g.beginPath(); g.ellipse(W / 2, H * 0.72, 70, 12, 0, 0, 7); g.fill(); g.fillStyle = '#' + ((it.car.col != null ? it.car.col : 0xff4fa3) >>> 0).toString(16).padStart(6, '0'); g.beginPath(); g.roundRect ? g.roundRect(W / 2 - 64, H * 0.48, 128, 30, 10) : g.rect(W / 2 - 64, H * 0.48, 128, 30); g.fill(); g.fillRect(W / 2 - 36, H * 0.36, 72, 22); }
      else if (it.id === 'daily'){
        g.fillStyle = lg(0, H, '#2b1d4a', '#130c22'); g.fillRect(0, 0, W, H);
        for (let i = 0; i < 3; i++){ const y = 28 + i * 38, ok = i < it.done; g.fillStyle = ok ? '#ffc414' : 'rgba(255,255,255,.14)'; g.fillRect(24, y, 26, 26); if (ok){ g.strokeStyle = '#1a1206'; g.lineWidth = 4; g.beginPath(); g.moveTo(29, y + 13); g.lineTo(35, y + 20); g.lineTo(46, y + 6); g.stroke(); }
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(62, y + 8, 150, 10); g.fillStyle = ok ? '#ffc414' : '#ff4fa3'; g.fillRect(62, y + 8, ok ? 150 : 40 + i * 25, 10); }
      } else if (it.id === 'park'){
        g.fillStyle = lg(0, H, '#ff9a5a', '#ffd27a', '#ffe9b0'); g.fillRect(0, 0, W, H); g.fillStyle = '#8a6a4a'; g.fillRect(0, H * 0.78, W, H);
        g.strokeStyle = '#3a2a4a'; g.lineWidth = 9; g.beginPath(); g.arc(W * 0.66, H * 0.5, 40, 0, 6.29); g.stroke(); g.strokeStyle = '#ff4fa3'; g.lineWidth = 3; g.beginPath(); g.arc(W * 0.66, H * 0.5, 40, 0, 6.29); g.stroke();
        g.fillStyle = '#3a2a4a'; g.beginPath(); g.moveTo(14, H * 0.78); g.lineTo(90, H * 0.78); g.lineTo(90, H * 0.52); g.closePath(); g.fill();
        g.save(); g.translate(108, H * 0.34); g.rotate(-0.35); g.fillStyle = '#1b6fd8'; g.fillRect(-16, -6, 32, 11); g.fillRect(-8, -12, 16, 7); g.restore();
        for (let i = 0; i < 26; i++){ g.fillStyle = ['#ff4fa3', '#5ef2ff', '#ffd166', '#fff'][i % 4]; g.fillRect(rnd() * W, rnd() * H * 0.6, 3, 3); }
      } else if (it.id === 'meet'){
        g.fillStyle = lg(0, H, '#0d0a2a', '#3a1a5a', '#ff4fa3'); g.fillRect(0, 0, W, H * 0.62); g.fillStyle = lg(H * 0.62, H, '#1a2a5a', '#0a0a1a'); g.fillRect(0, H * 0.62, W, H);
        g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(W * 0.8, 30, 12, 0, 6.29); g.fill();
        for (let i = 0; i < 4; i++){ const x = 20 + i * 56; g.fillStyle = '#0a0612'; g.fillRect(x, H * 0.66, 46, 16); g.fillRect(x + 9, H * 0.6, 26, 9); g.fillStyle = i % 2 ? '#5ef2ff' : '#ff4fa3'; g.globalAlpha = 0.6; g.fillRect(x - 4, H * 0.66 + 17, 54, 4); g.globalAlpha = 1; }
        g.strokeStyle = '#ff4fa3'; g.lineWidth = 3; g.shadowColor = '#ff4fa3'; g.shadowBlur = 10; g.strokeRect(W * 0.08, 14, W * 0.42, 22); g.shadowBlur = 0;
      } else if (it.id === 'drag'){
        g.fillStyle = lg(0, H, '#1a1430', '#2a2030'); g.fillRect(0, 0, W, H); g.fillStyle = '#3a3440'; g.beginPath(); g.moveTo(W * 0.42, H * 0.32); g.lineTo(W * 0.58, H * 0.32); g.lineTo(W, H); g.lineTo(0, H); g.fill();
        g.strokeStyle = '#fff'; g.setLineDash([10, 10]); g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, H * 0.34); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#222'; g.fillRect(24, 16, 30, 96); [['#ffb020', 1], ['#ffb020', 1], ['#ffb020', 1], ['#3bff6a', 1]].forEach(([col], i) => { g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 8; g.beginPath(); g.arc(39, 30 + i * 22, 8, 0, 6.29); g.fill(); }); g.shadowBlur = 0;
      }
      g.restore();
    }

    // ---------- keyboard and gamepad: arrows move between buttons, Enter presses, Esc goes back a page ----------
    const shown = b => b.offsetParent !== null && !b.disabled && getComputedStyle(b).visibility !== 'hidden';
    const navItems = () => [...menu.querySelectorAll('button, input, select')].filter(shown);
    function focusFirst(){ const L = navItems(); const f = L.find(b => b.matches('.mmModes > *, .uBack, .mt')) || L[0]; if (f) f.focus({ preventScroll: false }); }
    function move(dx, dy){
      const L = navItems(), cur = document.activeElement; if (!L.length) return;
      if (!menu.contains(cur) || !L.includes(cur)){ focusFirst(); return; }
      const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
      for (const b of L){ if (b === cur) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ex = x - ax, ey = y - ay;
        const along = ex * dx + ey * dy; if (along <= 4) continue; const side = Math.abs(ex * dy - ey * dx), d = along + side * 2.2; if (d < bd){ bd = d; best = b; } }
      if (best){ best.focus(); best.scrollIntoView({ block: 'nearest' }); }
    }
    const menuUp = () => game.state === 'menu' && !menu.hidden;
    addEventListener('keydown', e => {
      if (!menuUp() || game.rebinding) return;
      const t = e.target, typing = t && (t.tagName === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
      if (dir && !typing && !(t && t.type === 'range' && dir[0])){ e.preventDefault(); e.stopImmediatePropagation(); navKbd = true; move(dir[0], dir[1]); return; }
      if (e.code === 'Escape' && menu.dataset.upage !== 'main' && !typing){ e.preventDefault(); e.stopImmediatePropagation(); page('main'); return; }
    }, true);
    addEventListener('pointerdown', () => { navKbd = false; }, true);
    const padPrev = {};
    function pollPadNav(){
      const pads = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (const q of pads) if (q && q.connected){ p = q; break; } if (!p) return;
      const ax = p.axes[1] || 0, ay = p.axes[0] || 0, b = i => !!(p.buttons[i] && p.buttons[i].pressed);
      const now = { u: b(12) || ax < -0.6, d: b(13) || ax > 0.6, l: b(14) || ay < -0.6, r: b(15) || ay > 0.6, a: b(0), x: b(1) };
      const edge = k => now[k] && !padPrev[k];
      if (edge('u')) { navKbd = true; move(0, -1); } if (edge('d')) { navKbd = true; move(0, 1); } if (edge('l')) { navKbd = true; move(-1, 0); } if (edge('r')) { navKbd = true; move(1, 0); }
      if (edge('a') && menu.contains(document.activeElement)) document.activeElement.click();
      if (edge('x') && menu.dataset.upage !== 'main') page('main');
      Object.assign(padPrev, now);
    }

    // ---------- the menu scene: your car speeding away down a dirt road, kicking up dust ----------
    const HQ = GFX_HIGH && !isTouch;
    const S = { on: false, t: 0, launch: 0, car: null, key: '', obj: null, V: 34, acc: 0, side: 1, fx: 0.68, fy: 0.56, H: 0, ease: 0, len: 4, wid: 1.8, glow: 0 };
    const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xffffff, 80, 1100);
    const cam = new THREE.PerspectiveCamera(46, 1, 0.3, 4200), snapCam = new THREE.PerspectiveCamera(34, 1, 0.3, 4200);
    const O = new THREE.Vector3(-9000, 0, 9000);   // far from the city, so the city's own smoke never drifts into this picture
    const G = new THREE.Group(); G.position.copy(O); sc.add(G);
    // the same sky, sun, clouds and particles as the city (shared materials: nothing new to build)
    const sky = new THREE.Mesh(skyDome.geometry, skyDome.material); sky.frustumCulled = false; sky.renderOrder = -2; sc.add(sky);
    const sunS = new THREE.Sprite(sunSprite.material); sunS.renderOrder = -1; sc.add(sunS);
    const cl = new THREE.Mesh(clouds.geometry, clouds.material); cl.rotation.x = -Math.PI / 2; cl.frustumCulled = false; sc.add(cl);
    const px = new THREE.Mesh(LG.PX.mesh.geometry, LG.PX.mesh.material); px.frustumCulled = false; px.renderOrder = 2; sc.add(px);
    const starG = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 360; i++){ const a = rnd() * 6.28, e = 0.08 + rnd() * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 3000, Math.sin(e) * 3000, Math.sin(a) * Math.cos(e) * 3000); }
    starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -1; sc.add(stars);
    // lights: the same kinds as the garage showroom (sky light, one spot light with a shadow, three small lights), so the car's shaders are shared with it
    const hemiL = new THREE.HemisphereLight(0xffffff, 0x404040, 1); sc.add(hemiL);
    const sunL = new THREE.SpotLight(0xffffff, 1, 0, 0.8, 0.35, 0); sunL.castShadow = true; sunL.shadow.mapSize.set(HQ ? 1024 : 512, HQ ? 1024 : 512); sunL.shadow.camera.near = 20; sunL.shadow.camera.far = 120; sunL.shadow.bias = -0.0006; G.add(sunL, sunL.target);
    const headL = new THREE.PointLight(0xfff0d8, 0, 30, 2), rimL = new THREE.PointLight(0xff4fa3, 0, 24, 2), glowL = new THREE.PointLight(0x9dff3a, 0, 6, 2); G.add(headL, rimL, glowL);
    // ground: sand all around and a packed dirt road with two wheel ruts; both scroll under the car
    const tex = (w, h, rx, ry, draw) => { const [c, g] = mk(w, h); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
    const speck = (g, w, h, n, r0, r1, a0, a1) => { for (let i = 0; i < n; i++){ const v = 0.7 + rnd() * 0.5, r = r0 + rnd() * (r1 - r0); g.fillStyle = `rgba(${150 * v | 0},${118 * v | 0},${80 * v | 0},${a0 + rnd() * (a1 - a0)})`; g.fillRect(rnd() * w, rnd() * h, r, r); } };
    const GT = 14, RT = 24;   // metres per texture repeat
    const groundT = tex(256, 256, 4000 / GT, 4000 / GT, (g, w, h) => { g.fillStyle = '#b8996a'; g.fillRect(0, 0, w, h); speck(g, w, h, 2400, 0.6, 2.4, 0.25, 0.6);
      for (let i = 0; i < 60; i++){ const x = rnd() * w, y = rnd() * h; g.strokeStyle = `rgba(${105 + rnd() * 40 | 0},${100 + rnd() * 30 | 0},52,.75)`; g.lineWidth = 1; for (let k = 0; k < 7; k++){ g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 9, y - 3 - rnd() * 7); g.stroke(); } } });
    const roadT = tex(256, 512, 1, 2400 / RT, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); [['#b8996a', 0], ['#a3845a', 0.18], ['#8c6d47', 0.28], ['#86683f', 0.5], ['#8c6d47', 0.72], ['#a3845a', 0.82], ['#b8996a', 1]].forEach(([c, s]) => gr.addColorStop(s, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (const cx of [0.37, 0.63]){ const rg = g.createLinearGradient((cx - 0.07) * w, 0, (cx + 0.07) * w, 0); rg.addColorStop(0, 'rgba(70,48,28,0)'); rg.addColorStop(0.5, 'rgba(58,40,22,.5)'); rg.addColorStop(1, 'rgba(70,48,28,0)'); g.fillStyle = rg; g.fillRect((cx - 0.07) * w, 0, 0.14 * w, h); }
      speck(g, w, h, 3200, 0.6, 2.6, 0.2, 0.55); g.fillStyle = 'rgba(60,40,25,.25)'; for (let i = 0; i < 140; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 1 + rnd() * 2);
    });
    // lit per pixel (Phong with no shine): one big flat quad would get no sun at all with per-corner lighting
    const groundM = new THREE.MeshPhongMaterial({ map: groundT, specular: 0, shininess: 0 }), roadM = new THREE.MeshPhongMaterial({ map: roadT, specular: 0, shininess: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), groundM); ground.receiveShadow = true; G.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 2400).rotateX(-Math.PI / 2), roadM); road.position.set(0, 0.01, 600); road.receiveShadow = true; G.add(road);
    // things by the road that rush past: marker posts, rocks, dry bushes and flat-topped trees, plus far hills
    const items = [];
    const IM = (geo, mat, n, place, span) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = false; im.receiveShadow = false; G.add(im); for (let i = 0; i < n; i++){ const it = Object.assign({ im, i, span, ry: rnd() * 6.28, y: 0 }, place(i)); items.push(it); } return im; };
    const postGeo = mergeColored([paintGeo(new THREE.BoxGeometry(0.16, 1.1, 0.16).translate(0, 0.55, 0), 0xf4f0e6), paintGeo(new THREE.BoxGeometry(0.17, 0.22, 0.17).translate(0, 0.98, 0), 0xd8262e)]);
    const treeGeo = mergeColored([paintGeo(new THREE.CylinderGeometry(0.22, 0.34, 4.2, 6).translate(0, 2.1, 0), 0x5a4030), paintGeo(new THREE.IcosahedronGeometry(2.6, 1).scale(1.5, 0.5, 1.5).translate(0, 4.6, 0), 0x6c7a3a), paintGeo(new THREE.IcosahedronGeometry(1.8, 0).scale(1.4, 0.55, 1.4).translate(1.2, 5.2, 0.6), 0x7d8a44)]);
    const vcol = new THREE.MeshLambertMaterial({ vertexColors: true }), rockM = new THREE.MeshLambertMaterial({ color: 0x8c7a66, flatShading: true }), bushM = new THREE.MeshLambertMaterial({ color: 0x7c7a44, flatShading: true });
    IM(postGeo, vcol, 2 * 16, i => ({ x: (i % 2 ? 1 : -1) * 6.4, z: -40 + (i >> 1) * 20, s: 1 }), 320);
    IM(new THREE.DodecahedronGeometry(1, 0), rockM, HQ ? 30 : 16, () => ({ x: (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 40), z: -40 + rnd() * 320, s: 0.3 + rnd() * 1.1, y: -0.2 }), 320);
    IM(new THREE.IcosahedronGeometry(1, 0), bushM, HQ ? 34 : 18, () => ({ x: (rnd() < 0.5 ? -1 : 1) * (7.5 + rnd() * 50), z: -40 + rnd() * 320, s: 0.5 + rnd() * 0.9, y: -0.15 }), 320);
    IM(treeGeo, vcol, HQ ? 22 : 12, () => ({ x: (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 70), z: -40 + rnd() * 520, s: 0.8 + rnd() * 0.6 }), 520);
    { const hm = new THREE.MeshLambertMaterial({ color: 0x8a7a72, flatShading: true }); for (let i = 0; i < 7; i++){ const h = new THREE.Mesh(new THREE.ConeGeometry(140 + rnd() * 160, 60 + rnd() * 90, 7), hm); const a = (rnd() - 0.5) * 2.2; h.position.set(Math.sin(a) * (700 + rnd() * 400), 10, Math.cos(a) * (700 + rnd() * 400)); h.rotation.y = rnd() * 6; G.add(h); } }
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), YA = new THREE.Vector3(0, 1, 0);
    function placeItems(dz){
      for (const it of items){ it.z -= dz; if (it.z < -40) it.z += it.span; _q.setFromAxisAngle(YA, it.ry); _m.compose(_p.set(it.x, it.y, it.z), _q, _s.setScalar(it.s)); it.im.setMatrixAt(it.i, _m); }
      for (const im of IMS) im.instanceMatrix.needsUpdate = true;
    }
    const IMS = [...new Set(items.map(i => i.im))];
    function buildCar(){
      const id = game.save.current, spec = CARS.find(c => c.id === id) || CARS[0], col = carColor(id);
      const key = [id, col, game.save.rim, game.save.glow, JSON.stringify((game.save.paint || {})[id] || null)].join('|');
      if (key === S.key && S.car) return; S.key = key;
      if (S.car) freeObj(S.car);
      S.car = makeCar(spec, col, 'show', G, { rim: RIMS[game.save.rim], glow: GLOWS[game.save.glow] });
      try { if (game.save.owned.includes(id)) dressCar(S.car, id); } catch(e){}
      const ud = S.car.userData; if (ud.under) ud.under.material.opacity = ud.glow ? 0.22 : 0;
      glowL.color.setHex(ud.glow || 0xffffff); S.glow = ud.glow ? 1 : 0;
      S.obj = { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, mesh: S.car, spec, gy: 0 };
      S.len = spec.size ? spec.size[2] : 4; S.wid = spec.size ? spec.size[0] : 1.8;
    }
    function layout(){
      const W = innerWidth, H = innerHeight;
      if (W < H * 0.95){ S.fx = 0.56; S.fy = 0.15; }   // phones held upright: the car drives along the top, above the menu
      else { const r = card.getBoundingClientRect().right / W; S.fx = clamp((r + 1) / 2 + 0.03, 0.6, 0.8); S.fy = 0.56; }
    }
    addEventListener('resize', () => { if (S.on) layout(); });
    function start(){
      buildCar(); S.on = true; S.t = 0; S.launch = 0; S.acc = 0;
      // drive towards the low sun: the dust glows against it
      S.H = Math.atan2(sunDir.x, sunDir.z) + 0.42; G.rotation.y = S.H; G.updateMatrixWorld(true);
      layout(); placeItems(0);
    }
    const toWorld = (x, y, z) => _w.set(x, y, z).applyAxisAngle(YA, S.H).add(O);
    function update(dt){
      if (!S.car) return;
      S.t += dt; S.launch = Math.min(1, S.launch + dt / 2.4); const t = S.t, e = S.ease = 1 - Math.pow(1 - S.launch, 3), V = S.V * (0.45 + 0.55 * e);
      // the car weaves a little and the tail twitches like on loose gravel
      const x = Math.sin(t * 0.55) * 1.1 + Math.sin(t * 1.7) * 0.25, dx = Math.cos(t * 0.55) * 0.6 + Math.cos(t * 1.7) * 0.42;
      const yaw = Math.atan2(dx, V) * 1.5 + Math.sin(t * 2.3) * 0.04 * e, o = S.obj;
      o.x = x; o.z = 0; o.h = yaw; o.vx = Math.sin(yaw) * V; o.vz = Math.cos(yaw) * V; syncMesh(o, -0.012 * e);
      const ud = S.car.userData; if (ud.flames) for (const f of ud.flames){ f.visible = S.launch < 0.55 || (t % 7) < 0.6; if (f.visible) f.scale.set(1, 1, 0.8 + Math.random() * 0.5); }
      // the ground and the things by the road rush past
      roadT.offset.y += V * dt / RT; groundT.offset.y += V * dt / GT; placeItems(V * dt);
      // dust from the back wheels (and big rolling clouds behind)
      const sh = Math.sin(yaw), ch = Math.cos(yaw), L = S.len / 2 - 0.7, w = S.wid / 2 - 0.15, cH = Math.cos(S.H), sH = Math.sin(S.H);
      S.acc += dt * (HQ ? 44 : 20) * (0.55 + 0.45 * e) * (S.launch < 1 ? 1.5 : 1);
      while (S.acc > 1){ S.acc--; S.side = -S.side;
        const lx = x - sh * L + ch * S.side * w, lz = -ch * L - sh * S.side * w, big = Math.random() < (HQ ? 0.2 : 0.3), r = Math.random(), j = () => Math.random() - 0.5;
        // thrown out sideways and up, slowing quickly, so the cloud hangs round the back of the car and never swamps the camera
        const vx = S.side * (1.5 + r * 5) + j() * 2, vz = big ? -(0.5 + r * 2.5) : -(2 + r * 6), vy = big ? 0.4 + r * 0.6 : 0.6 + r * 1.6;
        const p = toWorld(lx, big ? 0.7 : 0.3, lz), wvx = vx * cH + vz * sH, wvz = -vx * sH + vz * cH, tint = 0.9 + Math.random() * 0.15;
        RR_CORE.L.PX.emit(p.x, p.y, p.z, wvx, vy, wvz, big ? 2.6 : 1.4 + r * 0.8, big ? 1.4 : 0.5 + r * 0.4, big ? 5.5 + r * 3 : 2.4 + r * 2.6, 0.8 * tint, 0.68 * tint, 0.52 * tint, big ? 0.2 : 0.34, big ? 0.2 : 0.35, big ? 0.9 : 1.6);
      }
      // camera: low and behind, a little to the left; the gap grows as the car pulls away, then it catches up a bit
      const k = clamp(S.len / 4.4, 1, 1.9), gap = (lerp(3.2, 6.6, e) + Math.sin(t * 0.42) * 1.2 * e) * k;
      const cx = x * 0.4 - 1.1 * k, cy = (0.85 + Math.sin(t * 0.9) * 0.08) * k, shk = 0.022 * e;
      cam.position.copy(toWorld(cx + Math.sin(t * 31) * shk, cy + Math.sin(t * 27 + 1) * shk, -gap)); cam.up.set(0, 1, 0);
      cam.lookAt(toWorld(x * 0.85, 0.75 * k, 5)); cam.rotateZ(Math.sin(t * 0.5) * 0.02);
      // light and sky from the city's clock and weather
      hemiL.color.copy(hemi.color); hemiL.groundColor.copy(hemi.groundColor); hemiL.intensity = hemi.intensity;
      sunL.color.copy(sun.color); sunL.intensity = sun.intensity * 1.15;
      _v.copy(sunDir).applyAxisAngle(YA, -S.H); sunL.position.set(x + _v.x * 60, Math.max(10, _v.y * 60), _v.z * 60); sunL.target.position.set(x, 0, 1);
      headL.intensity = game.darkness * 2.6; headL.position.set(x + sh * (S.len / 2 + 3), 0.9, ch * (S.len / 2 + 3));
      rimL.intensity = game.darkness * 1.6; rimL.position.set(x - 3.5, 2.6, -gap * 0.55);
      glowL.intensity = S.glow * (0.5 + game.darkness); glowL.position.set(x, 0.25, 0);
      sc.fog.color.copy(fog.color); sc.fog.far = Math.min(fog.far * 0.45, 1300); sc.fog.near = Math.min(fog.near * 0.5, sc.fog.far * 0.3);
      sky.position.copy(cam.position); stars.position.copy(cam.position); stars.material.opacity = clamp((game.darkness - 0.45) * 2, 0, 1) * (1 - game.rainI);
      const el = Math.sin((game.dayT - 0.25) * Math.PI * 2), sunEl = el > -0.05 ? el : 0.35;
      sunS.position.set(cam.position.x - 1800, cam.position.y + Math.max(30, sunEl * 1100) - 60, cam.position.z - 200); sunS.scale.copy(sunSprite.scale);
      cl.position.set(cam.position.x, 650, cam.position.z); cl.visible = HQ;
    }
    // a photo of a car for its news card: built here for a moment, lit by the same sun, then removed
    function snap(job){
      const m = makeCar(job.spec, job.col, 'show', G, {}); m.position.set(S.obj ? S.obj.x : 0, 0, 30); m.rotation.y = 0.65; m.updateMatrixWorld(true);
      const vis = S.car.visible; S.car.visible = false; px.visible = false;
      const W = innerWidth, H = innerHeight, k = clamp((job.spec.size ? job.spec.size[2] : 4) / 4.4, 0.9, 2);
      // the picture is cut from the middle of the screen at 16:10; aim for a 40 degree wide view inside that cut
      const A = W / H, cw = A >= 1.6 ? H * 1.6 : W; snapCam.aspect = A; snapCam.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * (W / cw) / A) * 180 / Math.PI;
      snapCam.position.copy(toWorld(m.position.x + 3.4 * k, 1.35 * k, 30 + 5.6 * k)); snapCam.lookAt(toWorld(m.position.x, 0.55 * k, 30)); snapCam.updateProjectionMatrix();
      post.u.uSpeed.value = 0; post.render(sc, snapCam, lerp(1.7, 1.0, game.darkness));
      const src = renderer.domElement, dw = cw / W * src.width, dh = dw / 1.6, g = job.c.getContext('2d');
      try { g.drawImage(src, (src.width - dw) / 2, (src.height - dh) / 2, dw, dh, 0, 0, job.c.width, job.c.height); } catch(e){}
      freeObj(m); S.car.visible = vis;
    }
    function draw(){
      if (!S.on) return false;
      if (snapQ.length && S.t > 0.6) snap(snapQ.shift());
      const W = innerWidth, H = innerHeight;
      // keep the same sideways view on narrow screens (an upright phone would otherwise zoom right in on the car)
      cam.aspect = W / H; cam.fov = W / H < 1.2 ? 2 * Math.atan(Math.tan(23 * Math.PI / 180) * 1.2 / (W / H)) * 180 / Math.PI : 46;
      cam.setViewOffset(W, H, -(S.fx - 0.5) * W, -(S.fy - 0.5) * H, W, H); cam.updateProjectionMatrix();
      post.u.uSpeed.value = 0.3 * S.ease; post.u.uHeatK.value = 0; post.u.uBloom.value = (floatRT ? 1 : 0.55) * lerp(0.6, 1.15, game.darkness);
      px.visible = LG.PX.mesh.visible;
      post.render(sc, cam, lerp(1.7, 1.0, game.darkness));
      return true;
    }

    // ---------- every frame ----------
    let wasUp = false;
    onHook('frame', (realDt, dt) => {
      if ((themeT -= realDt) <= 0){ themeT = 0.3; theme(); }
      const inMenu = game.state === 'menu';
      if (inMenu !== S.on){ if (inMenu) start(); else S.on = false; }
      if (S.on) update(Math.min(dt, 0.05));
      if (document.body.classList.contains('uMenu') !== inMenu) document.body.classList.toggle('uMenu', inMenu);
      const up = menuUp();
      if (up && !wasUp){ page('main'); renderNews(); layout(); showHint(null); if (navKbd) setTimeout(focusFirst, 0); }
      wasUp = up;
      if (up) pollPadNav();
    });
    // Esc or the pad's Start opened the menu: arrow keys work straight away
    addEventListener('keydown', e => { if (e.code === 'Escape') navKbd = true; }, true);
    theme(true);
    return { draw, theme, page, S, renderNews };
  })();
}
