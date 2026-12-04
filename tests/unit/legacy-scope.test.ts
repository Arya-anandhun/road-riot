import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore (plain ESM tool)
import { parseLegacy, walk } from '../../tools/legacy-ast.mjs';
import { STATE_KEYS } from '../../src/core/state';

// Guards for the refactor-Step-3 rules, checked on the whole legacy scope (src/legacy/*.js as one IIFE).
const P = parseLegacy();
/** the real modules' .ts files (refactor Step 4) */
function moduleSources(): string[] {
  const out: string[] = [];
  const walkDir = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })){
    const p = path.join(d, e.name); if (e.isDirectory()) walkDir(p); else if (p.endsWith('.ts')) out.push(p); } };
  for (const d of ['render', 'world', 'vehicles', 'systems', 'ui', 'features']) if (fs.existsSync('src/' + d)) walkDir('src/' + d);
  return out;
}

describe('legacy scope rules', () => {
  it('no top-level function is reassigned (use wrap / override from src/core/hooks.ts)', () => {
    const bad: string[] = [];
    for (const v of P.top.variables){
      if (v.defs[0]?.type !== 'FunctionName') continue;
      if (v.references.some((r: any) => r.isWrite() && !r.init)) bad.push(v.name);
    }
    expect(bad).toEqual([]);
  });
  it('the state that moved into game is not declared again at the top level', () => {
    const top = new Set(P.top.variables.map((v: any) => v.name));
    expect(STATE_KEYS.filter(k => top.has(k))).toEqual([]);
  });
  it('every wrap / override names a function registered with RR_CORE.define', () => {
    const defined = new Set<string>(), used: string[] = [];
    walk(P.ast, (n: any) => {
      if (n.type !== 'CallExpression') return;
      const c = n.callee;
      if (c.type === 'MemberExpression' && c.object.name === 'RR_CORE' && c.property.name === 'define')
        for (const p of n.arguments[0].properties) defined.add(p.key.name);
      if (c.type === 'Identifier' && (c.name === 'wrap' || c.name === 'override') && n.arguments[0]?.type === 'Literal') used.push(n.arguments[0].value);
    });
    expect(defined.size).toBeGreaterThan(50);
    // wrappable functions whose original moved into a module: `define({ F: FBase })` there (boots before later wraps)
    const inModules = new Set<string>();
    for (const f of moduleSources()) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bdefine\(\{([^}]*)\}\)/g))
      for (const k of m[1].matchAll(/(\w+)\s*:/g)) inModules.add(k[1]);
    expect(used.filter(u => !defined.has(u) && !inModules.has(u))).toEqual([]);
    for (const name of defined){
      const v = P.top.set.get(name), b = P.top.set.get(name + 'Base');
      expect(v?.defs[0]?.type, name).toBe('FunctionName');
      expect(b?.defs[0]?.type, name + 'Base').toBe('FunctionName');
    }
  });
});
