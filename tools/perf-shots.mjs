#!/usr/bin/env node
// Screenshots (menu, city by day, garage) and city frame cost / draw calls of a page with the test hooks.
// Usage: node tools/perf-shots.mjs <url> <out-prefix>      e.g. node tools/perf-shots.mjs http://127.0.0.1:8891/ /tmp/new
// Use it to compare two builds (e.g. the old one-file dbg.html and the test build) side by side.
import { chromium } from '@playwright/test';
import { launchOptions, VIEWPORT, openGame } from '../tests/browser.js';

const [url, out] = process.argv.slice(2);
if (!url || !out){ console.error('usage: node tools/perf-shots.mjs <url> <out-prefix>'); process.exit(2); }
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: VIEWPORT });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await openGame(page, url, { settle: 3000 });
const shot = async name => { await page.evaluate(() => window.__resume()); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}-${name}.jpg`, quality: 80 }); };

await page.evaluate(() => { localStorage.setItem('roadRiot.introSeen', '1'); document.getElementById('intro').hidden = true;
  __ev('WX.live = false; WX.clock = false'); __rr().setDay(0.5); __rr().openMenu(); __pump(60); });
await shot('menu');

await page.evaluate(() => { document.getElementById('mFree').click(); __pump(5); });
await page.evaluate(() => { const R = __rr(); __ev('WX.manual = true; rainI = 0; rainTarget = 0'); R.setDay(0.5); R.placePlayer(4.5, 40, 0); __pump(120); });
await shot('city-day');
const perf = await page.evaluate(() => {
  const R = __rr(), gl = R.renderer.getContext(), px = new Uint8Array(4);
  R.placePlayer(4.5, 40, 0); __pump(60);
  const ms = [];
  for (let i = 0; i < 90; i++){ const t = performance.now(); __pump(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
  ms.sort((a, b) => a - b);
  const info = R.renderer.info; info.autoReset = false; info.reset(); __pump(1); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
  return { medianMs: +ms[45].toFixed(2), p90Ms: +ms[81].toFixed(2), drawCalls: calls, triangles: tris, gfx: document.getElementById('gfxBtn') && document.getElementById('gfxBtn').textContent };
});

await page.evaluate(() => { __rr().openMenu(); document.getElementById('mGarage').click(); __pump(30); });
await shot('garage');
await browser.close();
console.log(JSON.stringify({ url, perf, errors }));
