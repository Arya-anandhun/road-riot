import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore (plain ESM tool)
import { parseLegacy, walk } from '../../tools/legacy-ast.mjs';
import { STATE_KEYS } from '../../src/core/state';

// Guards for the refactor-Step-3 rules, checked on the whole legacy scope (src/legacy/*.js as one IIFE).
const P = parseLegacy();
/** the converted modules (refactor Step 4): file, slot and source */
function moduleSources(): { file: string; slot: string; text: string }[] {
  const out: { file: string; slot: string; text: string }[] = [];
  const scan = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })){
    const p = path.join(d, e.name);
    if (e.isDirectory()) scan(p);
    else if (p.endsWith('.ts')){
      const text = fs.readFileSync(p, 'utf8'), slot = /export const slot = '([^']+)'/.exec(text)?.[1];
      if (slot) out.push({ file: p, slot, text });
    }
  } };
  for (const a of ['render', 'world', 'vehicles', 'systems', 'ui', 'features']) if (fs.existsSync(path.join('src', a))) scan(path.join('src', a));
  return out;
}

/** wrappable functions that modules define (name -> the module's slot) */
function moduleDefines(): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of moduleSources()) for (const d of m.text.matchAll(/\bdefine\(\{([^}]*)\}\)/g))
    for (const k of d[1].matchAll(/([A-Za-z_$][\w$]*)\s*:/g)) out.set(k[1], m.slot);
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
    const defined = new Set<string>(), used: string[] = [], wrapFiles = new Map<string, Set<string>>();   // wrap calls by the legacy file they are in
    walk(P.ast, (n: any) => {
      if (n.type !== 'CallExpression') return;
      const c = n.callee;
      if (c.type === 'MemberExpression' && c.object.name === 'RR_CORE' && c.property.name === 'define')
        for (const p of n.arguments[0].properties) defined.add(p.key.name);
      if (c.type === 'Identifier' && (c.name === 'wrap' || c.name === 'override') && n.arguments[0]?.type === 'Literal'){
        used.push(n.arguments[0].value);
        const f = P.locate(n.start)?.file.name;
        if (!wrapFiles.has(n.arguments[0].value)) wrapFiles.set(n.arguments[0].value, new Set());
        wrapFiles.get(n.arguments[0].value).add(f);
      }
    });
    // a module may define a wrappable function (define({ F: FBase }) in its init()) that legacy files or other modules
    // wrap: allowed when the module boots before every file / module that wraps it (its slot sorts first; the defining
    // module itself may wrap it after its define())
    const inModule = moduleDefines();
    expect(defined.size + inModule.size).toBeGreaterThan(80);   // the wrappable functions (legacy RR_CORE.define + modules)
    expect(used.filter(u => !defined.has(u) && !inModule.has(u))).toEqual([]);
    const early: string[] = [];
    for (const [name, slot] of inModule){
      const re = new RegExp(`\\b(?:wrap|override)\\('${name}'`);
      for (const f of wrapFiles.get(name) || []) if (!(f > slot)) early.push(`${name}: wrapped in ${f} before ${slot}`);
      for (const m of moduleSources()) if (re.test(m.text) && m.slot < slot) early.push(`${name}: wrapped in ${m.file} (${m.slot}) before ${slot}`);
    }
    // and every wrap in a module names a function that is defined somewhere
    const inModulesUsed = moduleSources().flatMap(m => [...m.text.matchAll(/\b(?:wrap|override)\('([A-Za-z_$][\w$]*)'/g)].map(x => x[1]));
    expect(inModulesUsed.filter(u => !defined.has(u) && !inModule.has(u))).toEqual([]);
    expect(early).toEqual([]);
    for (const name of defined){
      const v = P.top.set.get(name), b = P.top.set.get(name + 'Base');
      expect(v?.defs[0]?.type, name).toBe('FunctionName');
      expect(b?.defs[0]?.type, name + 'Base').toBe('FunctionName');
    }
  });
});
