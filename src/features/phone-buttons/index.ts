// The phone's buttons: a picture with a small word on each, a glow when you press, room around them for thumbs, arrows you can
// slide between without lifting (also GAS and BRAKE, and climb and dive), and a tidy top row: menu, CAM, MAP and •••, which
// opens a drawer with the rest. Where the big buttons sit and which ones show is in src/features/water-phone-controls; the
// pictures are in ./icons.ts and the steering sums in ./steer.ts.
import { L, $, game, keys, onHook, provide } from '@core';
import { ARROWS, iconOf, mask } from './icons';
import { along, amount, ease, side } from './steer';

/** after every module that adds a button (they use #touch and #tbar), before the game starts (740) */
export const slot = '739-i-phone-buttons';

declare module '../../core/legacy-api' { interface ModuleApi { /** the phone's arrows { held, steer, ease(dt) } and the ••• drawer { open(on), opened } */ phoneButtons: any } }

const CSS = `body.afLay #touch button{--c:#fff;align-content:center;justify-items:center;gap:calc(var(--bz,60px)*.035);border:2px solid var(--c);background:radial-gradient(circle at 50% 24%,color-mix(in srgb,var(--c) 34%,transparent),rgba(10,6,22,.66) 74%);color:#fff;letter-spacing:.04em;text-shadow:0 1px 3px #000;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.4),inset 0 0 0 1px rgba(0,0,0,.35);touch-action:none}
#touch button[data-ic]::before{content:"";width:calc(var(--bz,60px)*.42);height:calc(var(--bz,60px)*.42);background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat;pointer-events:none}
body.afLay #touch button::after{content:"";position:absolute;inset:-9px;border-radius:50%}
body.afLay #touch button.pbArrow{font-size:0!important;gap:0}body.afLay #touch button.pbArrow::before{width:calc(var(--bz,60px)*.56);height:calc(var(--bz,60px)*.56)}
body.afLay #touch [data-k=gas]{--c:#5ef2ff}body.afLay #touch [data-k=brake]{--c:#ff7878}body.afLay #touch [data-k=nos]{--c:#8ca0ff}body.afLay #touch [data-k=hand]{--c:#ffb347;word-spacing:normal}body.afLay #touch [data-a=use]{--c:#ffd166}body.afLay #touch [data-a=zap]{--c:#ff4fa3}
body.afLay #touch [data-af=horn]{--c:#c8c8ff}body.afLay #touch [data-af=jgun]{--c:#ffd166}body.afLay #touch [data-af=jmis]{--c:#ff5a6e}body.afLay #touch [data-af=jgear]{--c:#78ffa0}body.afLay #touch [data-af=jflr]{--c:#ffb02e}body.afLay #touch [data-a=lock]{--c:#ffd166}body.afLay #touch [data-a=hyper]{--c:#8ca0ff}
body.afLay #touch button.pbLong{font-size:9px!important;letter-spacing:0}
body.afLay #touch button.on{transform:scale(.94);opacity:1;color:#fff;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--c) 85%,#fff),color-mix(in srgb,var(--c) 55%,#0a0616) 78%);box-shadow:0 0 22px var(--c),inset 0 0 12px rgba(255,255,255,.5)}
body.touch #tbar{flex-wrap:nowrap}html body.touch #tbar button{display:grid;box-sizing:border-box;align-content:center;justify-items:center;gap:2px;width:50px;min-width:0;height:44px;padding:0;border-radius:14px;font-size:9px;letter-spacing:.05em;background:rgba(14,7,26,.68);border:1px solid rgba(255,255,255,.32);color:#fff}
html body.touch #tbar button[hidden],html body.touch.space #tbar .ground-only,html body.linerOn #swapBtn{display:none}
#tbar button[data-ic]::before{content:"";width:20px;height:20px;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}
html body.touch #tbar button:active,#tbar .pbOpen{background:rgba(94,242,255,.3)!important;border-color:#5ef2ff!important}
#pbMore{position:absolute;z-index:1;top:calc(100% + 6px);right:0;display:grid;grid-template-columns:repeat(4,auto);gap:6px;padding:8px;border-radius:18px;background:rgba(14,7,26,.88);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 24px rgba(0,0,0,.45)}#pbMore[hidden]{display:none}
html body.touch #tbar #pbMore button{width:58px;height:50px;background:rgba(255,255,255,.08)}
@media (orientation:portrait),(max-height:480px){html body.touch :is(#abFestTag,#monsoonTag){display:none}}@media (orientation:landscape) and (max-height:400px){html body.touch #tl #radio{display:none}}
@media (orientation:portrait){#pbMore{top:0;right:auto;left:calc(100% + 8px);grid-template-columns:repeat(2,auto)}body.touch.linerPov #pbMore{top:auto;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);grid-template-columns:repeat(4,auto)}}`;

type Pad = { el: HTMLElement[]; ks: string[]; at: Map<number, number>; last: number };

export function init(): void {
  const A = { held: false, steer: 0, ease(dt: number) { A.steer = ease(A.steer, want, dt); }, open, get opened() { return !more.hidden; } }; let want = 0;
  const more = Object.assign(document.createElement('div'), { id: 'pbMore', hidden: true });
  provide({ phoneButtons: A });
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const bar = $('tbar'), touch = $('touch'), q = (s: string) => touch.querySelector(s) as HTMLElement;

  // ---------- pictures: the word on the button picks one ----------
  function dress(b: HTMLElement): void {
    const w = (b.textContent || '').trim(), ic = iconOf(w) || ''; if (b.dataset.w === w) return; b.dataset.w = w;
    if (ic) { b.dataset.ic = ic; b.style.setProperty('--ic', mask(ic)); } else delete b.dataset.ic;
    b.classList.toggle('pbArrow', ARROWS.has(w)); b.classList.toggle('pbLong', w.length > 6);
  }
  const dressAll = () => { for (const b of document.querySelectorAll<HTMLElement>('#touch button, #tbar button')) dress(b); };

  // ---------- the top row: what you need while driving stays, the rest waits in the drawer ----------
  const dots = Object.assign(document.createElement('button'), { id: 'pbDots', textContent: 'MORE' }); dots.setAttribute('aria-label', 'More buttons'); dots.setAttribute('aria-expanded', 'false');
  const zap = Object.assign(document.createElement('button'), { id: 'pbZap', textContent: 'ZAP', className: 'ground-only' }), radio = Object.assign(document.createElement('button'), { id: 'pbRadio', textContent: 'RADIO' });
  (bar.querySelector('[data-a=menu]') as HTMLElement).textContent = 'MENU'; $('rwdBtn').textContent = 'REWIND';
  more.append(...[...bar.children].filter(b => !/^(menu|cam|map)$/.test((b as HTMLElement).dataset.a || '')), radio, zap); bar.append(dots, more);
  let openT = 0;
  function open(on: boolean): void { more.hidden = !on; openT = 7; dots.classList.toggle('pbOpen', on); dots.setAttribute('aria-expanded', String(on)); }
  dots.addEventListener('pointerdown', e => { e.preventDefault(); if (game.state === 'play') open(more.hidden); });
  zap.addEventListener('pointerdown', e => { e.preventDefault(); if (game.state === 'play') L.fireBlaster(); });
  radio.addEventListener('pointerdown', e => { e.preventDefault(); if (game.state === 'play') $('radio').click(); });
  // one tap is enough: the drawer shuts again, except after REWIND, RADIO and ZAP, which you use more than once
  more.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest('button'); openT = 7; if (b && b !== zap && b !== radio && b.id !== 'rwdBtn') open(false); });
  addEventListener('pointerdown', e => { if (!more.hidden && !(e.target as HTMLElement).closest?.('#tbar')) open(false); }, true);

  // ---------- slide from one button to the other without lifting your thumb ----------
  const mid = (e: HTMLElement): [number, number] => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const pads: Pad[] = [['left', 'right'], ['down', 'up'], ['brake', 'gas']].map(ks => ({ ks, el: ks.map(k => q(`[data-k=${k}]`)), at: new Map(), last: 0 }));
  function press(P: Pad): void {
    const s = [...P.at.values()], both = P.ks[0] === 'brake', on = [0, 1].map(i => both ? s.some(t => t < 0 === !i) : s.length > 0 && (P.last < 0) === !i);   // GAS and BRAKE work together (burnouts); of two arrows the newest counts
    P.ks.forEach((k, i) => { (keys as any)[k] = on[i]; P.el[i].classList.toggle('on', on[i]); });
    if (P.ks[0] === 'left') { A.held = s.length > 0; want = A.held ? P.last * amount(s[s.length - 1]) : 0; if (!A.held) A.steer = 0; }
  }
  // (the older handlers in src/systems/input-audio let the button's own key go on every one of these events, so a finger that is still down is pressed again)
  for (const P of pads) {
    const where = (e: PointerEvent) => along(e.clientX, e.clientY, mid(P.el[0]), mid(P.el[1]));
    const move = (e: PointerEvent, first: number) => {
      const t = where(e), was = first || Math.sign(P.at.get(e.pointerId) || 0), s = first || side(t, was); P.at.set(e.pointerId, s * Math.max(0.01, t * s)); if (first || P.last && [...P.at.keys()].pop() === e.pointerId) P.last = s; press(P); };
    P.el.forEach((b, i) => {
      b.addEventListener('pointerdown', e => { if (game.state !== 'play') return; P.at.delete(e.pointerId); move(e, i ? 1 : -1); });
      b.addEventListener('pointermove', e => { if (P.at.has(e.pointerId)) move(e, 0); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(n, e => { const had = P.at.delete(e.pointerId); if (!had && !P.at.size) return; if (had) P.last = Math.sign([...P.at.values()].pop() || 0); press(P); });
    });
  }
  const letGo = () => { for (const P of pads) if (P.at.size) { P.at.clear(); P.last = 0; press(P); } };

  let t = 0, was = '';
  onHook('frame', (dt: number) => {
    if (!L.isTouch) return;
    if (game.state !== was) { if (was === 'play') { letGo(); open(false); } was = game.state; }
    if (!more.hidden && (openT -= dt) <= 0) open(false);
    if ((t -= dt) > 0) return; t = 0.15; dressAll(); dots.classList.toggle('agHot', more.hidden && !!bar.querySelector('#aaRpBtn.agHot'));   // a replay is ready: MORE glows until you open it
    const z = q('[data-a=zap]'), no = !!game.inPlane || !!game.inSpace || game.mode === 'race' || !z || !z.classList.contains('afHide'); if (zap.hidden !== no) zap.hidden = no;
  });
  dressAll();
}
