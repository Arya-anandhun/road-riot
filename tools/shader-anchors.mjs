#!/usr/bin/env node
// Finds shader patches whose anchor is gone: runs the smoke steps (tests/smoke-steps.js) in a page with the test hooks
// while String.prototype.replace / replaceAll are watched. Every replace on shader text (it has "void main" or a
// "#include <") whose search string or regex is NOT found is listed, with how often. After a three.js upgrade a
// renamed chunk (e.g. <encodings_fragment> -> <colorspace_fragment>) makes onBeforeCompile patches silently do nothing;
// this shows them. Also prints console warnings / errors (deprecations, shader compile errors).
// Usage: node tools/shader-anchors.mjs <url> [high|ultra|low]      e.g. node tools/shader-anchors.mjs http://127.0.0.1:8891/ ultra
import { chromium } from '@playwright/test';
import { launchOptions, VIEWPORT, openGame } from '../tests/browser.js';
import steps from '../tests/smoke-steps.js';

const [url, gfx = 'high'] = process.argv.slice(2);
if (!url){ console.error('usage: node tools/shader-anchors.mjs <url> [high|ultra|low]'); process.exit(2); }
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: VIEWPORT });
const msgs = new Map(), errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 200)); });
// shader compile errors: only the ERROR lines (the whole shader source is thousands of lines)
const short = s => /Shader Error/.test(s) ? 'Shader Error: ' + (s.match(/ERROR: .*/g) || []).slice(0, 4).join(' | ') : s.slice(0, 400);
page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error'){ const t = m.type() + ': ' + short(m.text()); msgs.set(t, (msgs.get(t) || 0) + 1); } });
await page.addInitScript(g => {
  try { localStorage.setItem('roadRiot.gfx', g); localStorage.setItem('roadRiot.introSeen', '1'); } catch (e) {}
  const miss = window.__anchorMiss = {}, R = String.prototype.replace, RA = String.prototype.replaceAll;
  const shaderish = s => s.length > 200 && (s.includes('void main') || s.includes('#include <'));
  const check = (s, p) => {
    if (!shaderish(s)) return;
    if (p instanceof RegExp && /NUM_|UNION_CLIPPING|unroll_loop|#include \+</.test(p.source)) return;   // three's own preprocessing
    const hit = typeof p === 'string' ? s.includes(p) : p instanceof RegExp ? (p.lastIndex = 0, p.test(s)) : true;
    if (p instanceof RegExp) p.lastIndex = 0;
    if (!hit){ const k = String(p).slice(0, 160); miss[k] = (miss[k] || 0) + 1; }
  };
  String.prototype.replace = function(p, r){ check(String(this), p); return R.call(this, p, r); };
  String.prototype.replaceAll = function(p, r){ check(String(this), p); return RA.call(this, p, r); };
}, gfx);
await openGame(page, url);
for (let i = 0; i < steps.length - 1; i++){
  try { await page.evaluate(steps[i]); } catch (e) { errors.push('step ' + (i + 1) + ': ' + String(e).slice(0, 200)); }
}
// a few extra looks so their materials compile: night, rain, the lake, the hill station
await page.evaluate(() => { const R = __rr(); R.openMenu(); document.getElementById('mFree').click(); __pump(5); R.setDay(0.96); R.setRain(1); __pump(60); R.placePlayer(-1225, 2202, 0.5); __pump(60); const p = __ev('TP.mukil'); R.placePlayer(p[0], p[1], p[2]); __pump(60); });
const miss = await page.evaluate(() => window.__anchorMiss);
await browser.close();
console.log(JSON.stringify({ url, gfx, anchorsNotFound: miss, console: Object.fromEntries(msgs), errors }, null, 1));
