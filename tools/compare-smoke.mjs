#!/usr/bin/env node
// Compares two smoke runs (test-results/smoke-results.json files written by tests/smoke.spec.ts) step by step.
// Usage: node tools/compare-smoke.mjs a.json b.json
import fs from 'node:fs';
const [a, b] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
let same = 0;
const n = Math.max(a.results.length, b.results.length);
for (let i = 0; i < n; i++){
  const x = JSON.stringify(a.results[i]), y = JSON.stringify(b.results[i]);
  if (x === y){ same++; continue; }
  console.log(`step ${i + 1}:\n  a: ${x}\n  b: ${y}`);
}
console.log(`${same}/${n} steps identical; page errors a=${a.pageErrors.length} b=${b.pageErrors.length}`);
