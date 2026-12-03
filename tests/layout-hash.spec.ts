import fs from 'node:fs';
import { test, expect } from '@playwright/test';
// @ts-ignore (plain JS so it runs in the page as written)
import { layoutHash } from './layout-hash.js';
// @ts-ignore
import { openGame } from './browser.js';

// The city must not move: the fingerprint of buildings, roads, walls, road spots, areas and ground heights must equal the
// one recorded from the original one-file index.html (tests/fixtures/layout-hash.json, tools/record-layout-hash.mjs).
const want = JSON.parse(fs.readFileSync(new URL('./fixtures/layout-hash.json', import.meta.url), 'utf8'));

test('city layout is unchanged', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  await openGame(page, '/', { settle: 1000 });
  const got = await page.evaluate(layoutHash);
  expect(got.counts).toEqual(want.counts);
  expect(got.each).toEqual(want.each);
  expect(got.hash).toBe(want.hash);
  expect(errors).toEqual([]);
});
