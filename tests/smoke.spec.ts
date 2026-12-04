import fs from 'node:fs';
import { test, expect } from '@playwright/test';
// @ts-ignore (plain JS so the steps run in the page as written)
import stepList from './smoke-steps.js';
const steps = stepList as Array<() => Promise<unknown>>;
// CI renders on the CPU (no GPU), so each step gets much longer there
const STEP_MS = process.env.CI ? 600000 : 120000;
// @ts-ignore
import { openGame } from './browser.js';

// Every mode and feature group, in the same order as the old .claude/devtools/smoke.js. Each step's returned value is
// printed and saved to test-results/smoke-results.json (compare runs with tools/compare-smoke.mjs).
// The test fails on any uncaught page error, an error caught in a hook (runHooks logs it as "[hook <name>] …"), a step
// that throws or times out, or a non-empty ['errors', [...]] at the end.
test('smoke: every mode and feature group starts without errors', async ({ page }) => {
  const pageErrors: string[] = [], consoleErrors: string[] = [], hookErrors: string[] = [];
  page.on('pageerror', e => pageErrors.push(String(e && (e.stack || e.message) || e).slice(0, 400)));
  page.on('console', m => {
    if (m.text().startsWith('[hook')) hookErrors.push(m.text().slice(0, 400));   // src/core/events.ts runHooks catches and logs
    if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
  });
  page.on('response', r => { if (r.status() >= 400) consoleErrors.push(r.status() + ' ' + r.url()); });
  // SMOKE_URL runs the same steps against another page with the hooks, e.g. the old one-file game's dbg.html
  await openGame(page, process.env.SMOKE_URL || '/');

  const results: unknown[] = [];
  for (let i = 0; i < steps.length; i++){
    const value = await Promise.race([
      page.evaluate(steps[i]),
      new Promise((_, no) => setTimeout(() => no(new Error(`step ${i + 1} timed out (${STEP_MS / 1000} s)`)), STEP_MS)),
    ]);
    results.push(value);
    console.log(JSON.stringify(value ?? null).slice(0, 2000));
    await page.waitForTimeout(400);
  }
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(process.env.SMOKE_OUT || 'test-results/smoke-results.json', JSON.stringify({ results, pageErrors, hookErrors, consoleErrors }, null, 1) + '\n');
  if (consoleErrors.length) console.log('console errors:\n' + consoleErrors.slice(0, 15).join('\n'));

  expect(pageErrors, 'uncaught page errors').toEqual([]);
  expect(hookErrors, 'errors thrown inside hooks (caught and logged by runHooks)').toEqual([]);
  expect(results[results.length - 1], 'errors seen by the page').toEqual(['errors', []]);
});
