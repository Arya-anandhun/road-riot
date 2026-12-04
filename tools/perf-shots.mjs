#!/usr/bin/env node
// Screenshots of the main looks (menu, city day / night / rain / sunset, garage, Lotus Lake, the hill station, a person),
// their average colour, the city frame cost and draw calls, and every console warning / error of a page with the test hooks.
// Usage: node tools/perf-shots.mjs <url> <out-prefix> [high|ultra|low]
//   e.g. node tools/perf-shots.mjs http://127.0.0.1:8891/ /tmp/new ultra
// Use it to compare two builds (e.g. before and after a three.js upgrade) side by side: the JSON on stdout has per-scene
// mean RGB (0..255, read back from the canvas) so brightness / colour changes show up as numbers, not only in the pictures.
import { chromium } from '@playwright/test';
import { launchOptions, VIEWPORT, openGame } from '../tests/browser.js';

const [url, out, gfx = 'high'] = process.argv.slice(2);
if (!url || !out){ console.error('usage: node tools/perf-shots.mjs <url> <out-prefix> [high|ultra|low]'); process.exit(2); }
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: VIEWPORT });
const errors = [], consoleMsgs = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') consoleMsgs.push(m.type() + ': ' + m.text().slice(0, 300)); });
await page.addInitScript(g => { try { localStorage.setItem('roadRiot.gfx', g); localStorage.setItem('roadRiot.introSeen', '1'); } catch (e) {} }, gfx);
await openGame(page, url, { settle: 3000 });
const stats = {};
// draw one more frame, read the whole canvas back (every 4th pixel) for its mean colour, then let the browser show it
const shot = async name => {
  stats[name] = await page.evaluate(() => {
    __pump(1); const gl = __rr().renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < px.length; i += 16){ r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
    return [+(r / n).toFixed(1), +(g / n).toFixed(1), +(b / n).toFixed(1)];
  });
  await page.evaluate(() => window.__resume()); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}-${name}.jpg`, quality: 80 });
};
const ev = (f, a) => page.evaluate(f, a);

await ev(() => { document.getElementById('intro').hidden = true; __ev('WX.live = false; WX.clock = false'); __rr().setDay(0.5); __rr().openMenu(); __pump(60); });
await shot('menu');

// SHOTS=garage: only the menu, garage and person (quick look at car paint / people)
const all = process.env.SHOTS !== 'garage';
let perf = null;
if (all){
await ev(() => { document.getElementById('mFree').click(); __pump(5); });
await ev(() => { const R = __rr(); __ev('WX.manual = true; rainI = 0; rainTarget = 0'); R.setDay(0.5); R.placePlayer(4.5, 40, 0); __pump(120); });
await shot('city-day');
perf = await ev(() => {
  const R = __rr(), gl = R.renderer.getContext(), px = new Uint8Array(4);
  R.placePlayer(4.5, 40, 0); __pump(60);
  const ms = [];
  for (let i = 0; i < 90; i++){ const t = performance.now(); __pump(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
  ms.sort((a, b) => a - b);
  const info = R.renderer.info; info.autoReset = false; info.reset(); __pump(1); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
  return { medianMs: +ms[45].toFixed(2), p90Ms: +ms[81].toFixed(2), drawCalls: calls, triangles: tris, programs: R.renderer.info.programs.length, gfx: document.getElementById('gfxBtn') && document.getElementById('gfxBtn').textContent };
});
await ev(() => { const R = __rr(); R.setDay(0.96); R.placePlayer(4.5, 40, 0); __pump(120); });
await shot('city-night');
await ev(() => { const R = __rr(); R.setDay(0.5); R.setRain(1); R.placePlayer(4.5, 40, 0); __pump(180); });
await shot('rain');
await ev(() => { const R = __rr(); R.setRain(0); __ev('rainI = 0'); R.setDay(0.745); R.placePlayer(4.5, 40, Math.PI / 2); __pump(150); });
await shot('sunset');
await ev(() => { const R = __rr(); R.setDay(0.45); R.placePlayer(-1225, 2202, 0.5); __pump(150); });
await shot('lake');
await ev(() => { const R = __rr(), p = __ev('TP.mukil'); R.setDay(0.45); R.placePlayer(p[0], p[1], p[2]); __pump(150); });
await shot('hill');
}

// the garage and character cameras turn with game.time: hold it still so two builds show the same angle
await ev(() => { const g = __ev('RR_CORE').game; window.__holdT = setInterval(() => { g.time = 5; }, 1); });
await ev(() => { __rr().setDay(0.5); __rr().openMenu(); document.getElementById('mGarage').click(); __pump(30); });
await shot('garage');
await ev(() => { document.getElementById('gClose').click(); __rr().openMenu(); document.getElementById('mChar').click(); __pump(30); });
await shot('person');
await browser.close();
console.log(JSON.stringify({ url, gfx, perf, stats, errors, console: consoleMsgs }, null, 1));
