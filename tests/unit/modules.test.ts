import { describe, it, expect } from 'vitest';
import * as acorn from 'acorn';
// @ts-ignore (plain ESM tools)
import * as eslintScope from 'eslint-scope';
// @ts-ignore
import { parseLegacy } from '../../tools/legacy-ast.mjs';
// @ts-ignore
import { buildCore, buildModules } from '../../tools/core-bundle.mjs';
// @ts-ignore
import { gameParts, legacyFiles } from '../../tools/rr-assemble.mjs';
// @ts-ignore
import { generateLegacyApi } from '../../tools/gen-legacy-api.mjs';
import fs from 'node:fs';
import { MODULES, slots } from '../../src/modules/index';

// Guards for the refactor-Step-4 module pattern (docs/ARCHITECTURE.md › "Converting a legacy chunk into a module").
const P = parseLegacy();

describe('real modules (src/modules/index.ts)', () => {
  it('the legacy facade files are up to date (npm run gen:api)', () => {
    const g = generateLegacyApi();
    expect(fs.readFileSync('src/legacy/001-legacy-api.js', 'utf8') === g.js, 'src/legacy/001-legacy-api.js').toBe(true);
    expect(fs.readFileSync('src/core/legacy-api.gen.ts', 'utf8') === g.ts, 'src/core/legacy-api.gen.ts').toBe(true);
  });

  it('every module has a slot and an init(), and its slot is not a legacy file that still exists', () => {
    const files = new Set(legacyFiles(undefined, { debug: true }));
    for (const m of MODULES){
      expect(typeof m.init).toBe('function');
      expect(m.slot).toMatch(/^[\w.-]+$/);
      expect(files.has(m.slot + '.js'), m.slot).toBe(false);
    }
  });

  it('the build boots each slot once, where the slot sorts among the legacy files', async () => {
    const core = await buildCore();
    const { code, slots: built } = await buildModules(undefined, core);
    expect(built).toEqual(slots());
    const parts = gameParts(undefined, { slots: built });
    const boots = parts.filter((p: any) => p.slot).map((p: any) => p.slot);
    expect([...boots].sort()).toEqual([...built].sort());
    const names = parts.map((p: any) => p.name);
    expect(names).toEqual([...names].sort());
    expect(code.startsWith('var RR_MODULES = ')).toBe(true);
  });

  it('modules reach the legacy game only through L (no free names that resolve into the game IIFE)', async () => {
    const { code } = await buildModules();
    const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', ranges: true });
    const sm = eslintScope.analyze(ast as any, { ecmaVersion: 2022, sourceType: 'script' });
    const legacyTop = new Set<string>(P.top.variables.map((v: any) => v.name));
    const free = new Set<string>(sm.globalScope.through.map((r: any) => r.identifier.name));
    free.delete('RR_CORE');      // the bundle's own argument: `(function(exports, core){ … })({}, RR_CORE)`
    free.delete('RR_MODULES');   // its own `var`
    expect([...free].filter(n => legacyTop.has(n))).toEqual([]);
  });
});
