#!/usr/bin/env node
// Records the save fixtures for tests/saves.spec.ts from a running game page that has the test hooks (__ev):
//   tests/fixtures/saves/fresh.json       localStorage after a first visit (new player)
//   tests/fixtures/saves/progressed.json  a player with several cars, upgrades, lots of cash, career and stats
// Usage: node tools/record-save-fixtures.mjs <url-of-a-page-with-__ev> [out-dir]
// Recorded once from the game as it was before refactor Step 3 (the old one-file game's dbg.html), so the test
// proves saves made by the old code still load. Only re-record if the save format changes ON PURPOSE.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { launchOptions, VIEWPORT, openGame } from '../tests/browser.js';

const [url, out = fileURLToPath(new URL('../tests/fixtures/saves/', import.meta.url))] = process.argv.slice(2);
if (!url){ console.error('usage: node tools/record-save-fixtures.mjs <url> [out-dir]'); process.exit(2); }
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: VIEWPORT });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await openGame(page, url, { settle: 3000 });
const dump = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const fresh = await dump();
// play a little, then give the player a progressed career through the game's own functions
await page.evaluate(() => {
  const ev = window.__ev;
  ev("document.getElementById('mFree').click()"); window.__pump(30);
  ev("for (const id of ['auto', 'sunset', 'rally']) if (!save.owned.includes(id)) save.owned.push(id)");
  ev("save.current = 'sunset'; save.color = 3; save.up = { engine: 2, turbo: 1, tyres: 3, nitro: 1 }; equipCurrent()");
  ev("addCash(1234567)"); ev("addXP(25000, 'fixture')");
  ev("ST.races = 7; ST.wins = 3; ST.escapes = 4; ST.maxStars = 3");
  ev("save.am = { v: 1, placed: 1, rank: 2, newbie: 0, done: 5, earned: 250000, ct: { ride: 3, deliver: 2 } }");
  ev("persist()");
});
const progressed = await dump();
await browser.close();
if (errors.length){ console.error('page errors:', errors); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const meta = { source: url, recorded: new Date().toISOString().slice(0, 10) };
fs.writeFileSync(path.join(out, 'fresh.json'), JSON.stringify({ ...meta, localStorage: fresh }, null, 1) + '\n');
fs.writeFileSync(path.join(out, 'progressed.json'), JSON.stringify({ ...meta, localStorage: progressed }, null, 1) + '\n');
console.log('fresh keys', Object.keys(fresh).length, '· progressed keys', Object.keys(progressed).length);
