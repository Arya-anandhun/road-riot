import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Guard for converted modules (refactor Step 4): every name a module reads from the legacy facade L must still exist when
// it is read. to-module.mjs only hands back (provide) the names that LEGACY files use, so when a chunk is converted after
// a module that reads its names, those reads would silently become undefined. A name counts as available when the
// generated facade (src/legacy/001-legacy-api.js) has it, or a module provide()s / define()s it; names a module copies
// out of L at init (`const { a, b } = L;`) must come from the facade or from a module with an earlier slot.
const ROOT = path.resolve(__dirname, '../..');

function moduleFiles(): string[] {
  const out: string[] = [];
  const scan = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })){
      const p = path.join(d, e.name);
      if (e.isDirectory()){ if (!['core', 'legacy', 'modules'].includes(path.relative(path.join(ROOT, 'src'), p))) scan(p); }
      else if (/\.ts$/.test(e.name)) out.push(p);
    }
  };
  scan(path.join(ROOT, 'src'));
  return out;
}

describe('module names', () => {
  it('every name a module reads from L is provided by the legacy facade or a module (in time)', () => {
    const facade = new Set<string>();
    for (const m of fs.readFileSync(path.join(ROOT, 'src/legacy/001-legacy-api.js'), 'utf8').matchAll(/^\s+(?:get\s+)?([A-Za-z_$][\w$]*)(?:\(\)|,)/gm)) facade.add(m[1]);
    const mods = moduleFiles().map(f => {
      const t = fs.readFileSync(f, 'utf8');
      const code = t.split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');   // drop line comments
      const slot = (t.match(/export const slot = '([^']+)'/) || [])[1] || '';
      const LN = /import \{[^}]*\bL as LG\b/.test(t) ? 'LG' : 'L';
      const capM = code.match(new RegExp('const \\{([^}]*)\\} = ' + LN + ';'));
      const cap = capM ? capM[1].split(',').map(s => s.trim().split(':')[0].trim()).filter(Boolean) : [];
      const lazy = [...new Set([...code.matchAll(new RegExp('(?<![\\w$.])' + LN + '\\.([A-Za-z_$][\\w$]*)', 'g'))].map(m => m[1]))];
      const prov = new Set<string>();
      for (const m of code.matchAll(/\b(?:provide|define)\(\{([\s\S]*?)\}\);/g))
        for (const k of m[1].matchAll(/(?:get\s+)?([A-Za-z_$][\w$]*)\s*(?:\(\)\s*\{|,|:|\s*$)/g)) prov.add(k[1]);
      return { f: path.relative(ROOT, f), slot, cap, lazy, prov };
    });
    const bad: string[] = [];
    for (const m of mods){
      for (const n of m.cap){
        if (facade.has(n)) continue;
        const by = mods.filter(o => o !== m && o.prov.has(n));
        if (!by.length) bad.push(`${m.f}: copies ${n} out of L, nobody provides it`);
        else if (by.every(o => o.slot >= m.slot)) bad.push(`${m.f}: copies ${n} out of L at init, provided only later (${by.map(o => o.slot)}); read it as L.${n}`);
      }
      for (const n of m.lazy) if (!facade.has(n) && !mods.some(o => o.prov.has(n))) bad.push(`${m.f}: reads L.${n}, nobody provides it`);
    }
    expect(bad).toEqual([]);
  });
});
