// @ts-nocheck — converted from src/legacy/590-AG-tidy-hud.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, game, onHook } from '@core';

/** boots exactly where src/legacy/590-AG-tidy-hud.js used to run (src/modules/index.ts) */
export const slot = '590-AG-tidy-hud';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AGL_MOVE: any;
    agLayout: any;
    agLayoutSoon: any;
  }
}

export function init(): void {
  const { isTouch } = L;
  provide({ get AGL_MOVE(){ return AGL_MOVE; }, agLayout, agLayoutSoon });
  // ---
  /*@@JS_AG@@*/
  /* ================= group AG: a tidy HUD =================
     A little layout helper: a few times a second the moving HUD bits (police radio / witness / phone toasts, the combo box,
     the drift meter, the replay tip and the first-drive tips) go to the first free spot on their own list, so nothing sits on
     top of anything else and nothing covers the road in the middle of the screen. Things that stay put keep their spot. */
  document.body.appendChild($('dispatch'));   // the radio line leaves the top-middle stack and becomes a side toast
  const AGL = { t: 0, prev: new Map(), up: false };
  const AGL_FIXED = '#tl > *, #tc > *, #minimap, #br, #bl, #prompt, #touch button, #tbar button, #slEv, #raceInvite, #frInvite, #lock, #rlHud, #fpsMon';
  const AGL_MOVE = [['#tut', 'tip'], ['#combo', 'side'], ['#qDrift', 'side'], ['#aaRpTip', 'side'], ['#dispatch', 'toast'], ['#slNote', 'toast'], ['#phNote', 'toast']];   // things that stay up pick first; short toasts fit around them
  function aglVis(e){
    if (!e) return false;
    for (let p = e; p && p !== document.body; p = p.parentElement) if (p.hidden) return false;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && (+cs.opacity > 0.05 || e.getAnimations().length > 0);   // fading in counts as shown
  }
  function agLayout(){
    if (game.state !== 'play') return;
    const W = innerWidth, H = innerHeight, boxes = [], mm = $('minimap').getBoundingClientRect();
    for (const e of document.querySelectorAll(AGL_FIXED)){ if (!aglVis(e)) continue; const r = e.getBoundingClientRect(); boxes.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); }
    // keep the banner's spot free (under the top-middle stack), and the road in the middle of the screen
    const deck = L.afDeck; let tcB = 12; for (const c of $('tc').children) if (aglVis(c) && !(deck && c.getBoundingClientRect().top > deck.lim)) tcB = Math.max(tcB, c.getBoundingClientRect().bottom + 8);
    const tb = $('tbar'); if (aglVis(tb)){ const r = tb.getBoundingClientRect(); if (r.width > r.height && r.left < W / 2 + 140 && r.right > W / 2 - 140 && !(deck && r.top > deck.lim)) tcB = Math.max(tcB, r.bottom + 8); }
    if (deck) for (let i = 0; i < 4; i++) boxes.push([0, deck.top - 4, W, deck.bottom + 4]);   // phones: the airliner's screens stay clear (in the list 4 times: they count more than the rest)
    if (!game.onFoot && !deck) boxes.push([W * 0.3, H * (H < 520 ? 0.42 : 0.34), W * 0.7, H * 0.84]);
    const bw = Math.min(560, Math.max(240, W - 470)), bnr = () => { const bt = parseFloat($('banner').style.top) || tcB; return [W / 2 - bw / 2, bt, W / 2 + bw / 2, bt + 58]; };
    let bnrIn = false;
    let tlB = 0; for (const c of $('tl').children) if (aglVis(c)) tlB = Math.max(tlB, c.getBoundingClientRect().bottom);
    // on an upright phone the top buttons are a column down the left side: stay right of it
    // upright phones: the radio/witness toasts and the tip join the top-middle stack (which starts under the top-left text), one under the other
    const up = isTouch && H > W, tc = $('tc');
    if (up !== AGL.up){ AGL.up = up; if (up){ tc.prepend($('slNote')); tc.prepend($('dispatch')); tc.append($('tut'), $('prompt')); } else { document.body.append($('dispatch'), $('slNote'), $('tut'), $('prompt')); tc.style.top = ''; } AGL.prev.clear(); }
    if (up){ const y = Math.round(Math.max(tlB, mm.bottom) + 8) + 'px'; if (tc.style.top !== y) tc.style.top = y; }
    // in the captain's view on a phone, what no longer fits above the screens waits
    if (deck || AGL.late){ AGL.late = !!deck; for (const c of tc.children){ const r = c.getBoundingClientRect(); c.classList.toggle('agLate', !!deck && r.bottom > deck.lim - 2 && r.top < deck.bottom); } }
    let lx = 16; if (aglVis(tb)){ const r = tb.getBoundingClientRect(); if (r.left < 40 && r.height > r.width) lx = r.right + 8; }
    for (const [sel, kind] of AGL_MOVE){
      const el = document.querySelector(sel); if (!aglVis(el) || up && el.parentElement === tc) continue;
      if (kind !== 'tip' && !bnrIn && !(deck && !document.body.classList.contains('agBnr'))){ boxes.push(bnr()); bnrIn = true; }   // the banner's spot under the top-middle stack stays free (the tip may take it: the banner then goes under the tip)
      const r0 = el.getBoundingClientRect(), w = r0.width, h = r0.height, C = [];
      const scan = (x, y0, y1, step) => { for (let y = y0; step > 0 ? y <= y1 : y >= y1; y += step) C.push([x, y]); };
      const pv = AGL.prev.get(sel); if (pv) C.push(pv);
      const right = W - 16 - w, mid = (W - w) / 2;
      if (kind === 'toast'){ scan(right, mm.bottom + 8, H * 0.62, 6); scan(lx, Math.max(tlB, 40) + 8, H * 0.62, 6); scan(mid, 12, H * 0.45, 6); }
      else if (kind === 'radio'){ scan(lx, Math.max(tlB, 40) + 8, H * 0.58, 6); for (let y = 10; y < H * 0.34; y += 8) for (let x = lx; x < W * 0.7; x += 12) C.push([x, y]); scan(right, mm.bottom + 8, H * 0.62, 6); }
      else if (kind === 'side'){ scan(lx, Math.max(H * 0.22, tlB + 8), H * 0.86 - h, 6); scan(right, mm.bottom + 8, H * 0.86 - h, 6); }
      else { scan(mid, H - h - 12, H * 0.6, -6); for (let dx = 0; dx < W * 0.25; dx += 12) C.push([mid + dx, tcB], [mid - dx, tcB]); scan(lx, Math.max(H * 0.22, tlB + 8), H - h - 12, 6); scan(right, mm.bottom + 8, H - h - 12, 6); }
      let best = null, bestA = 1e9;
      for (const [x, y] of C){
        if (x < 0 || y < 0 || x + w > W || y + h > H) continue;
        let a = 0; for (const b of boxes){ const ix = Math.min(x + w, b[2]) - Math.max(x, b[0]), iy = Math.min(y + h, b[3]) - Math.max(y, b[1]); if (ix > 0 && iy > 0) a += ix * iy; }
        if (a < bestA){ bestA = a; best = [x, y]; if (!a) break; }
      }
      if (!best) continue;
      const [x, y] = best; AGL.prev.set(sel, best);
      Object.assign(el.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', right: 'auto', bottom: 'auto' });
      if (sel === '#tut' || sel === '#combo' || sel === '#qDrift') el.style.transform = 'none';
      boxes.push([x - 4, y - 4, x + w + 4, y + h + 4]);
    }
    AGL.boxes = boxes;
  }
  function agLayoutSoon(){ AGL.t = 0; }
  onHook('frame', realDt => { if ((AGL.t -= realDt) <= 0){ AGL.t = 0.2; agLayout(); } });
  addEventListener('resize', () => { AGL.prev.clear(); agLayoutSoon(); });
}
