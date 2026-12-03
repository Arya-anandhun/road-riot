#!/usr/bin/env node
// Records the city-layout fingerprint (tests/layout-hash.js) of a running game page that has the test hooks.
// Usage: node tools/record-layout-hash.mjs <url-of-a-page-with-__ev> [out.json]
//   e.g. the old one-file game: python3 .claude/devtools/mkdbg.py, serve the folder, then pass .../dbg.html
// Writes tests/fixtures/layout-hash.json by default (only do that when the layout is MEANT to change).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { launchOptions, VIEWPORT, openGame } from '../tests/browser.js';
import { layoutHash } from '../tests/layout-hash.js';

const [url, out = fileURLToPath(new URL('../tests/fixtures/layout-hash.json', import.meta.url))] = process.argv.slice(2);
if (!url){ console.error('usage: node tools/record-layout-hash.mjs <url> [out.json]'); process.exit(2); }
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: VIEWPORT });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await openGame(page, url, { settle: 1000 });
const res = await page.evaluate(layoutHash);
await browser.close();
if (errors.length){ console.error('page errors:', errors); process.exit(1); }
fs.writeFileSync(out, JSON.stringify({ source: url, recorded: new Date().toISOString().slice(0, 10), ...res }, null, 2) + '\n');
console.log(res.hash, res.counts);
