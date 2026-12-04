#!/usr/bin/env node
// Screenshots of a passenger flight from the window seat (boarding, taxi, take-off roll, a cloud, cruise, landing, rain,
// night) plus the frame cost and draw calls while flying. Run it against the test build (`npm run build:test`, then
// `npx vite preview --mode test --port 8973`).
// Usage: node tools/pax-shots.mjs <url> <out-dir> [high|ultra|low] [WxH]
//   e.g. node tools/pax-shots.mjs http://127.0.0.1:8973/ /tmp/plane high 1280x800
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { launchOptions, openGame } from '../tests/browser.js';

const [url, out, gfx = 'high', size = '1280x800'] = process.argv.slice(2);
if (!url || !out){ console.error('usage: node tools/pax-shots.mjs <url> <out-dir> [high|ultra|low] [WxH]'); process.exit(2); }
const only = process.env.SHOTS ? process.env.SHOTS.split(',') : null;
fs.mkdirSync(out, { recursive: true });
const [W, H] = size.split('x').map(Number);
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
await page.addInitScript(g => { try { localStorage.setItem('roadRiot.gfx', g); localStorage.setItem('roadRiot.introSeen', '1'); } catch (e) {} }, gfx);
await openGame(page, url, { settle: 3000 });
const ev = (f, a) => page.evaluate(f, a);
const tag = process.env.TAG || '';
const shot = async name => {
  if (only && !only.includes(name)) return;
  await ev(() => { __pump(1); window.__resume(); }); await page.waitForTimeout(900);
  await ev(() => { __pump(1); });
  await page.screenshot({ path: `${out}/${tag}${name}.jpg`, quality: 82 });
};
// a fresh flight from Chennai to the first island, in the window seat
const fly = async (day, rain) => ev(([day, rain]) => {
  const R = __rr(); document.getElementById('intro') && (document.getElementById('intro').hidden = true);
  __ev('WX.live = false; WX.clock = false; WX.manual = true'); R.setDay(day); R.setRain(rain); if (!rain) __ev('rainI = 0; rainTarget = 0');
  if (__ev('state') !== 'play' || __ev('mode') !== 'free'){ R.openMenu(); document.getElementById('mFree').click(); __pump(5); }
  R.openMenu(); document.getElementById('acMenuAirport').click(); __pump(10);
  __ev('acTicketOpen(AC.desks[0])'); document.getElementById('acTkGo').click(); __pump(2);
  R.setDay(day); return __ev('AC.pax && AC.pax.ph');
}, [day, rain]);
const until = async (cond, max = 4000) => ev(([c, m]) => { for (let i = 0; i < m; i++){ if (__ev(c)) return i; __pump(1); } return -1; }, [cond, max]);
// jump along the flight path to a fraction of the way (0..1) or to the first point at an altitude band
const jump = async k => ev(k => __ev(`(() => { const P = AC.pax; P.ph = 'air'; P.t = 0; P.u = ${k} * P.R.L; P.v = 120; return P.u; })()`), k);
const jumpAlt = async (y0, y1, from = 0) => ev(([a, b, f]) => __ev(`(() => { const P = AC.pax; for (let k = ${f}; k < 1; k += 0.002){ const p = P.R.curve.getPointAt(k); if (p.y > ${a} && p.y < ${b}){ P.ph = 'air'; P.t = 0; P.u = k * P.R.L; P.v = 110; return k; } } return -1; })()`), [y0, y1, from]);
const perf = async () => ev(() => {
  const R = __rr(), gl = R.renderer.getContext(), px = new Uint8Array(4), ms = [];
  for (let i = 0; i < 60; i++){ const t = performance.now(); __pump(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
  ms.sort((a, b) => a - b);
  const info = R.renderer.info; info.autoReset = false; info.reset(); __pump(1); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
  return { medianMs: +ms[30].toFixed(2), p90Ms: +ms[54].toFixed(2), drawCalls: calls, triangles: tris };
});

const res = { url, gfx, size, perf: {} };
res.start = await fly(0.45, 0);
await ev(() => __pump(40)); await shot('01-boarding');
res.perf.board = await perf();
await until("AC.pax.ph === 'taxi' && AC.pax.s > 25"); await shot('02-taxi');
await until("AC.pax.ph === 'roll' && AC.pax.v > 30"); await shot('03-takeoff-roll');
res.perf.roll = await perf();
res.cloudK = await jumpAlt(170, 230); await ev(() => __pump(30)); await shot('04-cloud');
await jumpAlt(260, 400, 0.15); await ev(() => __pump(60)); await shot('05-cruise-city');
res.perf.cruise = await perf();
await jump(0.996); await until("AC.pax.ph === 'land' && AC.pax.t > 1.2", 900); await shot('06-landing-spoilers');
// rain on the glass: taxi and climb
await ev(() => { __ev('acPaxSkip()'); __pump(150); });
await fly(0.45, 1); await ev(() => __pump(400)); await until("AC.pax.ph === 'roll' && AC.pax.v > 45"); await ev(() => __pump(30)); await shot('07-rain-roll');
await jumpAlt(60, 140); await ev(() => __pump(40)); await shot('08-rain-climb');
await ev(() => { __ev('acPaxSkip()'); __pump(150); });
// night
await fly(0.95, 0); await ev(() => __pump(200)); await shot('09-night-boarding');
await until("AC.pax.ph === 'roll' && AC.pax.v > 40"); await shot('10-night-roll');
await jumpAlt(250, 400, 0.15); await ev(() => { __rr().setDay(0.95); __pump(60); }); await shot('11-night-cruise');
res.perf.night = await perf();
// outside view, then landing and back on foot
await ev(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); __pump(30); }); await shot('12-outside-view');
await ev(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); __pump(5); });
res.parts = await ev(() => __ev('typeof AC.win === "object" && AC.win ? Object.keys(AC.win).length : 0'));
await ev(() => { __ev('acPaxSkip()'); __pump(150); });
await shot('13-arrived');
res.after = await ev(() => __ev('JSON.stringify([!!AC.pax, document.getElementById("acWin").hidden, AC.win ? [AC.win.rig.visible, AC.win.detail.visible, AC.win.signs.visible, AC.win.puffIM.visible] : null])'));
res.errors = errors;
await browser.close();
console.log(JSON.stringify(res, null, 1));
