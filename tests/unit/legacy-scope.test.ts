import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore (plain ESM tool)
import { parseLegacy, walk } from '../../tools/legacy-ast.mjs';
import { STATE_KEYS } from '../../src/core/state';

// Guards for the refactor-Step-3 rules, checked on the whole legacy scope (src/legacy/*.js as one IIFE).
const P = parseLegacy();

/** wrappable functions that modules define (name -> the module's slot) */
function moduleDefines(): Map<string, string> {
  const out = new Map<string, string>();
  const scan = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })){
    const p = path.join(d, e.name);
    if (e.isDirectory()) scan(p);
    else if (p.endsWith('.ts')){
      const t = fs.readFileSync(p, 'utf8'), slot = /export const slot = '([^']+)'/.exec(t)?.[1];
      if (slot) for (const m of t.matchAll(/\bdefine\(\{([^}]*)\}\)/g)) for (const k of m[1].matchAll(/([A-Za-z_$][\w$]*)\s*:/g)) out.set(k[1], slot);
    }
  } };
  for (const a of ['render', 'world', 'vehicles', 'systems', 'ui', 'features']) if (fs.existsSync(path.join('src', a))) scan(path.join('src', a));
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
    // a module may define a wrappable function (define({ F: FBase }) in its init()) that legacy files wrap: allowed when
    // the module boots before every legacy file that wraps it (its slot sorts first)
    const inModule = moduleDefines();
    expect(used.filter(u => !defined.has(u) && !inModule.has(u))).toEqual([]);
    for (const [name, slot] of inModule) for (const f of P.files)
      if (new RegExp(`\\bwrap\\('${name}'`).test(f.text)) expect(f.name > slot, `${name}: wrapped in ${f.name} before ${slot}`).toBe(true);
    for (const name of defined){
      const v = P.top.set.get(name), b = P.top.set.get(name + 'Base');
      expect(v?.defs[0]?.type, name).toBe('FunctionName');
      expect(b?.defs[0]?.type, name + 'Base').toBe('FunctionName');
    }
  });
});
