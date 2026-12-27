// @ts-nocheck — same style as the game code around it
import { L as LG, $, fmt, fmtR, game, keys, raw } from '@core';
import { COURSES } from './courses';

/* ================= the HANGAR panel and the result card =================
   Both pause the game, look like the game's other panels, and work with a mouse, touch, the keyboard (arrows, Enter, Esc)
   and a controller (stick or D-pad, A, B). */
export const HTML = `<div class="overlay" id="jcPanel" hidden role="dialog" aria-label="Hangar"><div class="card">
<div class="jcHead"><h2>Hangar</h2><span id="jcMedals"></span><button class="btn" id="jcClose">Close</button></div>
<div class="jcTabs" id="jcTabs"></div><div id="jcBody"></div><p class="jcTip" id="jcTip"></p></div></div>
<div class="overlay" id="jcCard" hidden role="dialog" aria-label="Result"><div class="card"><div class="kicker" id="jrName"></div><div class="jrTop"><i class="jcMed" id="jrMed"></i><div><h3 id="jrTitle"></h3><b id="jrVal"></b></div></div>
<div id="jrRows"></div><p id="jrNote"></p><div class="jrBtns"><button class="btn primary" id="jrAgain">Try again</button><button class="btn" id="jrHangar">Hangar</button><button class="btn" id="jrGo"></button></div></div></div>
<div id="jcMark" hidden><i id="jcArr"></i><b id="jcDist"></b></div><div id="jcCount" hidden></div><div id="jcFade"></div>
<button id="jcHint" hidden></button>`;
export const BOX = `<div id="jcBox" hidden><div id="jcName"></div><div id="jcBig"></div><div id="jcSub"></div><div id="jcTell"></div><button id="jcQuit">X · Quit</button></div>`;
export const CSS = `#jcPanel[hidden],#jcCard[hidden],#jcMark[hidden],#jcCount[hidden],#jcHint[hidden],#jcBox[hidden]{display:none}
#jcPanel .card{width:min(900px,100%);gap:12px}
.jcHead{display:flex;align-items:center;gap:14px}.jcHead h2{font-size:44px}.jcHead span{font-size:13px;color:var(--mute);flex:1}.jcHead .btn{flex:none}
.jcTabs{display:flex;gap:8px;flex-wrap:wrap}.jcTabs .btn{padding:9px 16px 8px;font-size:12px}.jcTabs .btn.on{--sk:var(--uA);color:var(--uOnA)}.jcTabs .btn.on:hover:not([disabled]){color:var(--uOnA)}
#jcBody{max-height:min(62vh,600px);overflow-y:auto;display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(262px,1fr));padding:3px 6px 3px 3px;overscroll-behavior:contain}
.jcC{display:grid;gap:6px;align-content:space-between;padding:12px 14px;background:rgba(255,255,255,.055);border-left:4px solid var(--k,#5ef2ff)}
.jcC header{display:flex;gap:10px;align-items:center}.jcC header div{flex:1;min-width:0}.jcC header b{display:block;font-family:var(--display);font-size:25px;line-height:.95;font-weight:600}.jcC header small{font-size:11px;color:var(--mute);letter-spacing:.04em}
.jcC p{margin:0;font-size:12.5px;line-height:1.35;opacity:.88}.jcC .btn{padding:9px 14px 8px;font-size:12px}
.jcMed{flex:none;width:34px;height:34px;border-radius:50%;box-sizing:border-box;border:2px dashed rgba(255,255,255,.3);display:grid;place-items:center;font-style:normal;font-weight:800;color:rgba(255,255,255,.35)}
.jcMed.m1{border:0;background:radial-gradient(circle at 35% 30%,#f0b98a,#a8622e);color:#4a240a}.jcMed.m2{border:0;background:radial-gradient(circle at 35% 30%,#fff,#98a2b0);color:#39424e}.jcMed.m3{border:0;background:radial-gradient(circle at 35% 30%,#fff0b0,#e6a313);color:#5a3a00;box-shadow:0 0 14px rgba(255,200,60,.5)}
.jcNeed{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:12px}.jcNeed span{display:inline-flex;align-items:center;gap:5px;opacity:.62}.jcNeed span.ok{opacity:1}.jcNeed i{width:10px;height:10px;border-radius:50%}
.jcRow{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px}.jcRow b{color:var(--gold)}
.jcP{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:62px 1fr;align-items:center;gap:4px 12px;padding:10px 14px;background:rgba(255,255,255,.055);border-left:4px solid var(--k)}.jcP svg{width:62px;height:62px;grid-row:1/3}
.jcP b{font-family:var(--display);font-size:22px;line-height:.95;font-weight:600;align-self:end}.jcP small{font-size:12px;color:var(--mute);align-self:start}.jcP.on{background:rgba(255,209,102,.16)}.jcP.on small{color:var(--gold)}.jcP:hover{background:rgba(255,255,255,.12)}
.jcP:focus-visible,#jcPanel .btn:focus-visible,#jcCard .btn:focus-visible{outline:3px solid var(--cyan);outline-offset:-3px}
.jcTip{margin:0;font-size:12px;color:var(--mute);min-height:1.2em}.jcTip.bad{color:#ff8fa0}
#jcCard .card{width:min(500px,100%);gap:12px}.jrTop{display:flex;align-items:center;gap:16px}.jrTop .jcMed{width:64px;height:64px;font-size:30px}.jrTop h3{margin:0;font-family:var(--display);font-style:italic;font-size:44px;line-height:.85;font-weight:700}.jrTop b{font-size:18px;color:var(--gold)}
#jrRows{display:grid;gap:5px;font-size:14px}#jrRows div{display:grid;grid-template-columns:1fr auto 56px;gap:10px;align-items:baseline;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:4px}#jrRows small{color:var(--mute);font-size:12px}#jrRows b{text-align:right}
#jrNote{margin:0;font-size:13.5px;line-height:1.4}.jrBtns{display:flex;gap:10px;flex-wrap:wrap}.jrBtns .btn{flex:1 1 auto}
#jcBox{display:grid;justify-items:center;gap:1px;min-width:210px;padding:9px 18px 9px;background:linear-gradient(90deg,var(--uA),var(--uA2)) 0 0/100% 4px no-repeat,var(--uCard);-webkit-mask-box-image:var(--uTornM) 24/10px stretch}
#jcName{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--uHi);font-weight:700}#jcBig{font-family:var(--display);font-size:44px;line-height:.86;font-weight:600;font-variant-numeric:tabular-nums}#jcSub{font-size:13px}#jcTell{font-size:14px;font-weight:700;color:var(--cyan);min-height:1.25em}#jcTell.bad{color:#ff9aa8}
#jcQuit{all:unset;pointer-events:auto;cursor:pointer;font-size:11px;letter-spacing:.1em;color:var(--mute);padding:3px 12px}body.touch #jcQuit{padding:9px 12px;color:#fff}.jcTip:empty{display:none}
/* phones: one low strip, so the box never hides the ring ahead */
body.touch #jcBox{grid-template-columns:auto auto auto;justify-items:start;align-items:center;gap:0 10px;min-width:0;width:max-content;max-width:calc(100vw - 24px);padding:6px 12px 4px}body.touch #jcName{display:none}body.touch #jcBig{font-size:30px;grid-row:1/3}body.touch #jcSub{font-size:12px;grid-column:2;white-space:nowrap}body.touch #jcTell{font-size:12px;grid-column:2;white-space:nowrap}body.touch #jcQuit{grid-column:3;grid-row:1/3}
#jcMark{position:fixed;left:0;top:0;z-index:4;pointer-events:none;width:0;height:0;color:#ffd166;text-shadow:0 1px 3px #000}
#jcDist{position:absolute;top:19px;left:0;transform:translateX(-50%);white-space:nowrap;font-size:13px}#jcArr{position:absolute;left:-15px;top:-15px;width:30px;height:30px;box-sizing:border-box;background:linear-gradient(currentColor,currentColor) 0 0/9px 2px,linear-gradient(currentColor,currentColor) 0 0/2px 9px,linear-gradient(currentColor,currentColor) 100% 0/9px 2px,linear-gradient(currentColor,currentColor) 100% 0/2px 9px,linear-gradient(currentColor,currentColor) 0 100%/9px 2px,linear-gradient(currentColor,currentColor) 0 100%/2px 9px,linear-gradient(currentColor,currentColor) 100% 100%/9px 2px,linear-gradient(currentColor,currentColor) 100% 100%/2px 9px;background-repeat:no-repeat}
#jcMark.out #jcArr{left:-24px;top:-24px;width:48px;height:48px;background:currentColor;clip-path:polygon(50% 0,96% 82%,50% 62%,4% 82%)}#jcMark.out #jcDist{top:28px}
#jcCount{position:fixed;z-index:6;left:0;right:0;top:27%;text-align:center;font-family:var(--display);font-style:italic;font-weight:700;font-size:clamp(90px,17vh,150px);line-height:.8;color:#fff;text-shadow:0 5px 0 rgba(0,0,0,.45),0 0 30px rgba(255,196,20,.6);pointer-events:none}
#jcFade{position:fixed;inset:0;z-index:5;background:#0b0912;opacity:0;pointer-events:none}#jcFade.go{animation:jcFade .5s ease-out}@keyframes jcFade{0%,25%{opacity:1}100%{opacity:0}}
#jcHint{all:unset;position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(166px + env(safe-area-inset-bottom,0px));cursor:pointer;background:var(--uA);color:var(--uOnA);padding:8px 24px 7px;font-size:13px;font-weight:700;letter-spacing:.08em;white-space:nowrap;-webkit-mask-box-image:var(--uBtnM) 0 64/0 14px stretch}
body:not(.playing) :is(#jcHint,#jcMark,#jcCount){display:none}body.touch #jcHint{padding:12px 30px 11px;font-size:14px}body.jcOn #amGoal{display:none!important}
#tut:not([hidden])~#jcHint{bottom:calc(250px + env(safe-area-inset-bottom,0px))}
@media (orientation:landscape) and (max-height:520px){body.touch.afLay #jcHint{bottom:calc(192px + env(safe-area-inset-bottom,0px))}
#jcPanel .card,#jcCard .card{gap:8px;padding:14px 18px!important}.jcHead h2{font-size:32px}#jcBody{max-height:calc(100vh - 160px)}#jcCard .jcMed{width:46px;height:46px;font-size:22px}.jrTop h3{font-size:32px}#jrRows{font-size:12.5px;gap:3px}#jrRows div{padding-bottom:2px}}
@media (orientation:portrait) and (max-width:640px){body.touch.afLay #jcHint{bottom:calc(552px + env(safe-area-inset-bottom,0px))}#jcPanel .card{padding:18px 14px!important}.jcHead h2{font-size:36px}.jcHead span{font-size:11px}#jcBody{max-height:62vh}.jcTabs .btn{padding:9px 11px 8px;font-size:11px;letter-spacing:.06em}.jrTop h3{font-size:36px}}
@media (prefers-reduced-motion:reduce){#jcFade.go{animation-duration:.01s}}`;

const MED = ['–', '3', '2', '1'], MCOL = ['#c87d45', '#c4ccd8', '#ffc52e'], KCOL = { race: '#5ef2ff', land: '#9dff6a', low: '#ff9a4a' };
export const medal = m => `<i class="jcMed m${m}">${MED[m]}</i>`;
export const shown = (C, v) => C.kind === 'race' ? fmt(v) : C.kind === 'land' ? Math.round(v) + ' / 100' : Math.round(v).toLocaleString('en-IN') + ' pts';
const hex = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : String(c || '#888');
// a little jet seen from above, in the paint job's two colours
const jetPic = (a, b) => `<svg viewBox="-32 -32 64 64" aria-hidden="true"><g stroke="#fff9" stroke-width=".9" stroke-linejoin="round"><path d="M0-29 3-19 4-8 26 9v4L6 12v3l11 7v4L5 24 3 26h-6L-5 24-17 26v-4L-6 15v-3L-26 13V9L-4-8-3-19Z" fill="${a}"/><path d="M26 9v4L18 12.500 19 4ZM-26 9v4L-18 12.500-19 4ZM5 12 10 23 6 22ZM-5 12-10 23-6 22Z" fill="${b}"/><path d="M0-20 1.700-14 1.500-9h-3L-1.700-14Z" fill="#223"/></g></svg>`;

export function initPanel(H){
  const X = LG as any, P = { tab: 'fly', openT: 0, last: {}, up: null, back: null }, now = () => performance.now();
  const top = () => !$('jcCard').hidden ? $('jcCard') : !$('jcPanel').hidden ? $('jcPanel') : null;
  const items = () => [...top().querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled);
  function pause(){ for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; game.state = 'result'; $('touch').hidden = true; $('banner').classList.remove('show'); P.openT = now(); P.last = padNow() || {}; }
  function tip(t, bad){ $('jcTip').textContent = t || (document.body.classList.contains('touch') ? '' : LG.PAD.on ? 'Stick: move · A: choose · B: close' : 'Arrow keys: move · Enter: choose · Esc: close'); $('jcTip').classList.toggle('bad', !!bad); }

  function render(){
    const tabs = [['fly', 'Challenges']]; if (X.jetRange) tabs.push(['range', 'Target practice']); if (X.jetPaint) tabs.push(['paint', 'Paint jobs']); if (!tabs.some(t => t[0] === P.tab)) P.tab = 'fly';
    $('jcTabs').innerHTML = tabs.map(([id, n]) => `<button class="btn${P.tab === id ? ' on' : ''}" data-tab="${id}" aria-pressed="${P.tab === id}">${n}</button>`).join(''); $('jcTabs').hidden = tabs.length < 2;
    const n = COURSES.filter(C => H.saved(C.id).m > 0).length, g = COURSES.filter(C => H.saved(C.id).m === 3).length; $('jcMedals').textContent = `${n} / ${COURSES.length} medals${g ? ` · ${g} gold` : ''}`;
    const B = $('jcBody');
    if (P.tab === 'fly') B.innerHTML = COURSES.map(C => { const s = H.saved(C.id), u = v => C.kind === 'race' ? fmt(v) : v.toLocaleString('en-IN'), pay = H.nextPay(C, s);
      return `<div class="jcC" style="--k:${KCOL[C.kind]}"><header>${medal(s.m)}<div><b>${C.name}</b><small>${C.level} · ${C.where}</small></div></header><p>${C.text}</p>
      <div class="jcNeed">${C.medal.map((v, i) => `<span class="${s.m > i ? 'ok' : ''}"><i style="background:${MCOL[i]}"></i>${u(v)}</span>`).join('')}</div>
      <div class="jcRow"><span>${s.b == null ? 'Not flown yet' : `Best: <b>${shown(C, s.b)}</b>`}</span><span>${pay}</span></div><button class="btn primary" data-go="${C.id}">Start</button></div>`; }).join('');
    else if (P.tab === 'range'){ const b = X.jetRange.best || 0, T = document.body.classList.contains('touch'); B.innerHTML = `<div class="jcC" style="--k:#ff4fa3"><header><i class="jcMed">+</i><div><b>Practice range</b><small>Targets over the sea</small></div></header><p>Shoot targets with the gun (${T ? 'hold GUN' : LG.PAD.on ? 'hold RB' : 'hold ' + LG.keyName('zap')}) and missiles (${T ? 'tap MISSILE' : LG.PAD.on ? 'D-pad up' : 'K'}). A missile locks on by itself when a target is in front of you.</p>
      <div class="jcRow"><span>${b ? `Best: <b>${Math.round(b).toLocaleString('en-IN')}</b>` : 'Not tried yet'}</span></div><button class="btn primary" data-range="1">Start</button></div>`; }
    else { const cur = X.jetPaint.get(); B.innerHTML = X.jetPaint.list.map(q => { const own = X.jetPaint.owned(q.id) || !q.price, on = cur === q.id; return `<button class="jcP${on ? ' on' : ''}" data-paint="${q.id}" style="--k:${hex(q.accent)}" aria-pressed="${on}">${jetPic(hex(q.main), hex(q.accent))}<b>${q.name}</b><small>${on ? 'On your jet now' : own ? 'Yours · choose it' : fmtR(q.price)}</small></button>`; }).join(''); }
    tip(P.tab === 'paint' ? `You have ${game.infMoney ? '₹∞' : fmtR(game.cash)}` : '');
  }
  function open(){ if (top() || !H.canOpen()) return false; if (X.jetRange && X.jetRange.stage === 'go') X.jetRange.stop(); pause(); H.hint(false); render(); $('jcPanel').hidden = false; $('jcBody').scrollTop = 0; focusOn('#jcBody button'); return true; }
  function shut(){ $('jcPanel').hidden = $('jcCard').hidden = true; }
  function close(){ if ($('jcPanel').hidden) return; shut(); back(); }
  function back(){ if (game.state === 'result') LG.resume(); }
  function focusOn(q){ const b = top() && (top().querySelector(q) || items()[0]); if (b) b.focus({ preventScroll: true }); }

  // buying: some paint shops take the money themselves; if this one didn't, take it here. Never twice
  function paint(id){
    const J = X.jetPaint, q = J.list.find(o => o.id === id), own = J.owned(id) || !q.price, c0 = game.cash;
    if (!own && !game.infMoney && game.cash < q.price){ render(); tip(`You need ${fmtR(q.price - game.cash)} more for ${q.name}`, true); focusOn(`[data-paint="${id}"]`); LG.blip(180, .15, 'sawtooth'); return; }
    const ok = J.set(id) !== false; if (ok && !own && game.cash === c0 && !game.infMoney) LG.addCash(-q.price);
    const y = $('jcBody').scrollTop; render(); $('jcBody').scrollTop = y; tip(ok ? `${q.name} is on your jet` : 'That paint job is not ready yet', !ok); focusOn(`[data-paint="${id}"]`); LG.blip(ok ? 900 : 180, .1, 'triangle');
  }
  $('jcPanel').addEventListener('click', e => {
    if (e.target.id === 'jcPanel' && now() - P.openT > 300){ close(); return; }   // a click beside the panel closes it
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'jcClose') return close();
    if (d.tab){ P.tab = d.tab; render(); $('jcBody').scrollTop = 0; focusOn(`[data-tab="${d.tab}"]`); return; }
    if (d.paint) return paint(d.paint);
    if (d.go){ shut(); back(); H.start(d.go); }
    if (d.range){ shut(); back(); X.jetRange.start(); }
  });

  /** the result card. rows: [text, small text, marks]; go: the words on the last button */
  function card(o){
    pause(); $('jrName').textContent = o.name; $('jrMed').className = 'jcMed m' + (o.m || 0); $('jrMed').textContent = MED[o.m || 0]; $('jrTitle').textContent = o.title; $('jrVal').textContent = o.val || '';
    $('jrRows').innerHTML = (o.rows || []).map(([a, s, v]) => `<div><span>${a}</span><small>${s}</small><b>${v}</b></div>`).join(''); $('jrNote').textContent = o.note || ''; $('jrGo').textContent = o.go; P.back = o; $('jcCard').hidden = false; focusOn('#jrAgain');
  }
  const cardDone = f => { if ($('jcCard').hidden) return; const o = P.back; shut(); back(); f(o); };
  $('jrAgain').onclick = () => cardDone(o => H.start(o.id)); $('jrGo').onclick = () => cardDone(o => o.onGo && o.onGo()); $('jrHangar').onclick = () => cardDone(() => H.home());

  // arrows and Enter, Esc or G to close; nothing else reaches the game while a panel is up
  function move(dx, dy){
    const L = items(), cur = document.activeElement; if (!L.includes(cur)) return focusOn('#jcBody button');
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
    for (const b of L){ if (b === cur) continue; const r = b.getBoundingClientRect(), ex = r.left + r.width / 2 - ax, ey = r.top + r.height / 2 - ay, along = ex * dx + ey * dy; if (along <= 4) continue; const d = along + Math.abs(ex * dy - ey * dx) * 2.2; if (d < bd){ bd = d; best = b; } }
    if (best){ best.focus({ preventScroll: true }); (best.closest('.jcC') || best).scrollIntoView({ block: 'nearest' }); }
  }
  const leave = () => $('jcCard').hidden ? close() : $('jrGo').click();
  addEventListener('keydown', e => {
    if (!top() || game.state !== 'result') return; const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; e.stopImmediatePropagation();
    if (dir){ e.preventDefault(); move(...dir); } else if (!e.repeat && now() - P.openT > 150 && (e.code === 'Escape' || LG.keyCode(e.code) === 'KeyG' && $('jcCard').hidden)){ e.preventDefault(); leave(); }
    else if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault();   // a key still held from flying must not press a button
  }, true);
  const pad = () => { if (!LG.PAD.on || !navigator.getGamepads) return null; for (const p of navigator.getGamepads()) if (p && p.connected) return p; return null; };
  function padNow(){ const p = pad(); if (!p) return null; const b = i => !!(p.buttons[i] && p.buttons[i].pressed), x = p.axes[0] || 0, y = p.axes[1] || 0; return { u: b(12) || y < -0.6, d: b(13) || y > 0.6, l: b(14) || x < -0.6, r: b(15) || x > 0.6, a: b(0), x: b(1), dup: b(12), dd: b(13) }; }
  /** once a frame. up, down: what the D-pad does while you play (in the air, up is the missile) */
  function poll(up, down){
    if (!LG.PAD.on) return; const n = padNow(); if (!n) return; const q = P.last, e = k => n[k] && !q[k]; P.last = n;
    if (!top()){ if (game.state === 'play'){ if (e('dup')) up(); else if (e('dd')) down(); } return; } if (game.state !== 'result') return;
    if (e('u')) move(0, -1); if (e('d')) move(0, 1); if (e('l')) move(-1, 0); if (e('r')) move(1, 0);
    if (e('a') && top().contains(document.activeElement)) document.activeElement.click(); else if (e('x')) leave();
  }
  return { open, close, shut, card, poll, isOpen: () => !$('jcPanel').hidden, cardOpen: () => !$('jcCard').hidden };
}
