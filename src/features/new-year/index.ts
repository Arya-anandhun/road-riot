// New Year countdown: a live clock on the main menu (the last week of December), the same clock under
// the minimap (or by itself where there is no minimap) in every mode, giant numbers for the last ten seconds in EVERY mode, and at midnight HAPPY NEW YEAR with
// fireworks over the screen, the big show over Marina Beach (in the city) and a small gift, once per save. Whoever opens the
// game later on 1 January still gets the party once. Clicking the menu clock plays the ten seconds as a preview (no gift).
// Options > Festival: Off switches all of it off. The stall's "Midnight Countdown" event uses the same giant numbers.
import { L, $, game, onHook, provide } from '@core';
import { clockText, newYear } from './time';

/** the last extra before the game starts (740) */
export const slot = '739-g-new-year';

declare module '../../core/legacy-api' { interface ModuleApi { /** New Year: big(text, sub), party(year), preview(), now */ newYearFx: any } }

const GIFT = 2027, PARTY_S = 14, WORDS_S = 5;   // while you drive, the words go after 5 s and only the fireworks stay
const CSS = `#nyClock{position:fixed;z-index:2;top:calc(82px + env(safe-area-inset-top,0px));right:max(20px,env(safe-area-inset-right,0px));display:grid;justify-items:center;gap:1px;padding:12px 26px 11px;border:0;cursor:pointer;color:#fff;font:600 12px/1.2 var(--ui);letter-spacing:.14em;text-transform:uppercase;background:linear-gradient(160deg,rgba(24,12,52,.93),rgba(74,16,74,.93));border-radius:14px;box-shadow:0 0 0 2px #ffc94a,0 8px 26px rgba(0,0,0,.4)}
#nyClock[hidden],#nyBig[hidden]{display:none}#menu:not([data-upage=main]) #nyClock small{display:none}
#nyClock b{font:italic 700 58px/.95 var(--display);letter-spacing:.02em;color:#ffd45e;font-variant-numeric:tabular-nums;text-shadow:0 0 18px rgba(255,190,60,.5);white-space:nowrap}
#nyClock.long b{font-size:44px}#nyClock small{font-size:10.5px;opacity:.85;letter-spacing:.08em;text-transform:none}
#nyClock:hover,#nyClock:focus-visible{box-shadow:0 0 0 3px #fff,0 8px 26px rgba(0,0,0,.4)}
#nyHud{display:grid;justify-items:center;box-sizing:border-box;width:170px;margin-top:8px;padding:6px 8px 5px;border-radius:12px;border:1.5px solid #ffc94a;background:linear-gradient(160deg,rgba(24,12,52,.86),rgba(74,16,74,.86));color:#fff;font:700 10px/1.2 var(--ui);letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;pointer-events:none}
#nyHud[hidden]{display:none}#nyHud b{font:italic 700 36px/.95 var(--display);color:#ffd45e;letter-spacing:.02em;font-variant-numeric:tabular-nums;text-shadow:0 0 12px rgba(255,190,60,.45)}#nyHud.long b{font-size:25px;line-height:1.1}
#nyHud:is(.mini,.line,.corner){width:auto;margin:0;display:flex;align-items:baseline;gap:7px;padding:3px 11px 2px}#nyHud:is(.mini,.line,.corner)[hidden]{display:none}#nyHud:is(.mini,.line,.corner) b{font-size:25px;line-height:1}
#nyHud.mini{flex:none;align-self:center}#nyHud.free{position:fixed;z-index:13;margin:0;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%)}
#nyHud.corner{position:fixed;z-index:4;top:calc(16px + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px))}
#nyHud.line{border-radius:5px;padding:1px 8px 0;font-size:9px}#nyHud.line b{font-size:20px}body.touch:has(#nyHud.line:not([hidden])) #abFestTag{display:none}
@media (max-height:800px){#tr #nyHud{display:flex;justify-content:center;align-items:baseline;gap:7px;padding:3px 6px 2px;margin-top:6px}#tr #nyHud[hidden]{display:none}#tr #nyHud b{font-size:25px}#tr #nyHud.long span{display:none}}
#nyBig{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden;text-align:center}
#nyBig canvas{position:absolute;inset:0;width:100%;height:100%}
#nyBig div{position:absolute;left:0;right:0;top:15vh}
#nyBig b{display:block;font:italic 700 clamp(110px,34vh,330px)/.85 var(--display);color:#ffd45e;-webkit-text-stroke:.018em #2a0f3a;paint-order:stroke fill;text-shadow:0 .03em 0 #2a0f3a,0 0 .25em rgba(255,150,40,.75)}
#nyBig.words b{font-size:clamp(46px,min(11vw,21vh),170px)}
#nyBig i{display:block;margin-top:.35em;font:700 clamp(17px,3.4vh,32px)/1.1 var(--ui);letter-spacing:.08em;color:#fff;text-shadow:0 2px 0 #000,0 0 12px #000}
#nyBig b.pop{animation:nyPop .38s cubic-bezier(.2,1.5,.4,1)}@keyframes nyPop{from{transform:scale(1.6);opacity:.35}to{transform:none;opacity:1}}
#nyBig div{transition:opacity .7s}#nyBig.quiet div{opacity:0}
#nyBig.words::before{content:"";position:absolute;inset:0;background:rgba(10,4,30,.62);animation:nyDim .5s}@keyframes nyDim{from{opacity:0}}
body.playing #nyBig.words::before{display:none}body.playing #nyBig.words b{font-size:clamp(38px,min(7vw,13vh),110px)}
@media (max-height:520px){#nyClock{top:calc(64px + env(safe-area-inset-top,0px));padding:7px 18px 7px}#nyClock b{font-size:38px}#nyClock.long b{font-size:32px}}
@media (max-width:640px) and (orientation:portrait){#nyClock{top:calc(72px + env(safe-area-inset-top,0px));right:12px;padding:7px 14px 7px;font-size:10px}#nyClock b,#nyClock.long b{font-size:32px}#nyClock small{display:none}#nyBig div{top:20vh}}
@media (prefers-reduced-motion:reduce){#nyBig b.pop{animation:none}}`;

export function init(): void {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clock = Object.assign(document.createElement('button'), { id: 'nyClock', hidden: true, innerHTML: '<span></span><b></b><small></small>' });
  const [cHead, cTime, cNote] = Array.from(clock.children) as HTMLElement[];
  $('menu').append(clock); clock.onclick = () => preview();
  // the same clock while you play: under the minimap; where the minimap is away (space, the garage, the map…) it stands by itself
  const hud = Object.assign(document.createElement('div'), { id: 'nyHud', hidden: true, innerHTML: '<span></span><b></b>' }), [hHead, hTime] = Array.from(hud.children) as HTMLElement[];
  // [the box's look, where it goes]; null: no room for it on this screen
  function spot(): [string, Element, Element | null] | null {
    const up = (id: string) => { const e = $(id); return e && !e.hidden ? e : null; }, head = up('garage') || up('charEd'), touch = document.body.classList.contains('touch');
    if (head){ const row = head.querySelector('.row'); return row && ['mini', row, row.lastElementChild]; }
    if (up('worldmap')) return ['mini', document.querySelector('.wmHead')!, $('wmHelp')];
    if (touch) return up('tl') && ['line', $('tl'), $('clock').nextElementSibling];
    if (up('tr')) return ['', $('tr'), $('minimap').nextElementSibling];
    if (game.inSpace && game.state === 'play') return ['corner', document.body, null];
    return innerHeight > 640 ? ['free', document.body, null] : null;
  }
  function place(){
    const at = spot(); if (!at){ hud.hidden = true; return; } const [look, to, before] = at;
    if (hud.dataset.at !== look || hud.parentElement !== to){ hud.dataset.at = look; hud.className = look; if (before !== hud) to.insertBefore(hud, before); }
  }
  const big = Object.assign(document.createElement('div'), { id: 'nyBig', hidden: true, innerHTML: '<canvas></canvas><div><b></b><i></i></div>' });
  big.setAttribute('aria-live', 'polite'); document.body.append(big);
  const cv = big.querySelector('canvas')!, g = cv.getContext('2d')!, word = big.querySelector('b')!, under = big.querySelector('i')!;
  const set = (el: HTMLElement, t: string) => { if (el.textContent !== t) el.textContent = t; };

  const playing = () => document.body.classList.contains('playing');

  /* ---------- giant numbers and words ---------- */
  let bigEnd = 0, bigFrom = 0;   // performance.now() when they go away / came up
  function show(text: string, sub: string, secs = 1.3){
    big.hidden = false; bigFrom = performance.now(); bigEnd = bigFrom + secs * 1000; big.classList.remove('quiet'); big.classList.toggle('words', text.length > 2);
    word.textContent = text; under.textContent = sub; word.classList.remove('pop'); void word.offsetWidth; word.classList.add('pop');
  }
  function count(n: number, year: number){ show(String(n), 'Countdown to ' + year); L.blip(n <= 3 ? 1320 : 880, .14, 'triangle'); }
  function party(year: number, sub?: string){
    show('Happy New Year!', sub || 'Welcome to ' + year, PARTY_S); fwEnd = performance.now() + (PARTY_S - 2) * 1000; nextFw = 0;
    L.HFX.sfx('cheer', 0.7); [660, 880, 990, 1320].forEach((f, k) => setTimeout(() => L.blip(f, .3, 'triangle'), k * 130));
  }

  /* ---------- fireworks drawn over the picture, so every mode and the menu get them (a small canvas: cheap) ---------- */
  interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string }
  const COLS = ['#ff4fa3', '#ffd23a', '#5ef2ff', '#7dff8a', '#ff8a3a', '#c79bff', '#ffffff']; let sparks: Spark[] = [], fwEnd = 0, nextFw = 0, last = 0;
  function burst(W: number, H: number){
    const x = W * (0.08 + Math.random() * 0.84), y = H * (0.08 + Math.random() * (playing() ? 0.24 : 0.5)), c = COLS[Math.floor(Math.random() * COLS.length)], c2 = Math.random() < .4 ? '#fff6d0' : c, n = 46, v = H * (0.22 + Math.random() * 0.2) * (playing() ? 0.75 : 1);
    for (let k = 0; k < n; k++){ const a = k / n * Math.PI * 2, s = v * (k % 3 ? 1 : 0.55) * (0.9 + Math.random() * 0.2); sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 1.1 + Math.random() * 0.7, c: k % 3 ? c : c2 }); }
  }
  function draw(now: number){
    const dt = Math.min(0.05, (now - last) / 1000); if (dt < 0.008) return; last = now;   // the frame hook can run several times in one picture
    const W = Math.min(960, innerWidth), H = Math.round(W * innerHeight / innerWidth);
    if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
    if (!calm && now < fwEnd && now > nextFw && sparks.length < 500){ burst(W, H); nextFw = now + 170 + Math.random() * 380; }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineWidth = Math.max(1.5, H / 220);
    sparks = sparks.filter(s => (s.t += dt) < s.life);
    for (const s of sparks){
      const drag = Math.exp(-2 * dt); s.vx *= drag; s.vy = s.vy * drag + H * 0.16 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      g.globalAlpha = 1 - s.t / s.life; g.strokeStyle = s.c; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06); g.stroke();
    }
    g.globalAlpha = 1;
  }

  /* ---------- the preview: ten seconds and the party, whenever you like ---------- */
  let pre: { end: number; n: number; year: number } | null = null;
  function preview(){ if (pre || performance.now() < bigEnd) return; pre = { end: performance.now() + 10000, n: 0, year: newYear(Date.now()).year }; }

  /* ---------- the real clock ---------- */
  let lastN = 0, next = 0, before = Infinity;
  const introUp = () => { const e = $('intro'); return !!e && !e.hidden; };
  function midnight(year: number, live: boolean){
    const S = L.ABX.saved(); S.ny = year; pre = null;
    party(year, `Welcome to ${year} · New Year gift ₹${GIFT.toLocaleString('en-IN')}`); L.addCash(GIFT);   // (addCash also saves)
    if (live && game.mode === 'free' && !game.inSpace) L.ABX.show(70);
  }
  function tick(){
    const now = performance.now();
    if (pre){ const n = Math.ceil((pre.end - now) / 1000); if (n <= 0){ const y = pre.year; pre = null; party(y, 'Practice run! The real one is at midnight, Chennai time'); } else if (n !== pre.n){ pre.n = n; count(n, pre.year); } }
    if (!big.hidden){ draw(now); if (playing() && now > bigFrom + WORDS_S * 1000) big.classList.add('quiet'); if (now > bigEnd){ big.hidden = true; sparks = []; g.clearRect(0, 0, cv.width, cv.height); } }
    if (now < next) return; next = now + 100;
    const on = L.ABX.setting !== 'off', t = newYear(Date.now()), show = on && t.phase !== 'off', tap = document.body.classList.contains('touch') ? 'Tap' : 'Click';
    clock.hidden = !show;
    hud.hidden = !show || !$('menu').hidden && game.state === 'menu' || introUp() || game.state === 'photo' || game.state === 'replay';
    if (!show){ before = t.left; return; }
    const party1 = t.phase === 'party', txt = party1 ? String(t.year) : clockText(t.left), head = party1 ? 'Happy New Year!' : 'New Year ' + t.year + ' in';
    set(cHead, head); set(cTime, txt); clock.classList.toggle('long', txt.length > 8); set(cNote, party1 ? tap + ' for fireworks' : 'Chennai time · ' + tap.toLowerCase() + ' for a preview');
    if (!hud.hidden){ place(); set(hHead, party1 ? 'Happy New Year' : t.year + ' in'); set(hTime, txt); hud.classList.toggle('long', txt.length > 8); }
    if (party1 && L.ABX.active === 'newyear') set($('abFestTag'), '✦ HAPPY NEW YEAR ' + t.year);
    const n = Math.ceil(t.left / 1000);
    if (!party1 && n <= 10){ if (n !== lastN){ lastN = n; pre = null; count(n, t.year); } } else lastN = 0;
    if (party1 && L.ABX.saved().ny !== t.year){
      const live = before > 0 && before < 60e3;   // you were here when the clock struck; otherwise wait for a quiet moment
      if (live || !introUp() && !document.hidden && (game.state === 'play' || game.state === 'menu')) midnight(t.year, live);
    }
    before = t.left;
  }
  onHook('frame', tick);
  provide({ newYearFx: { count, party, preview, get now(){ return newYear(Date.now()); } } });
}
