// What the real modules (src/{render,world,vehicles,systems,ui,features}/**/*.ts) hand to the rest of the game with
// provide({ … }) / define({ … }), and whether each name is STABLE: a function, or a getter for a const / class / function
// of the module that nothing reassigns (its value never changes after the module's init(), so a module with a later
// slot may copy it out of L once instead of reading the getter every time).
// Used by tools/codemods/to-module.mjs (copy stable names at init) and tools/codemods/late-bind.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import * as eslintScope from 'eslint-scope';
import { transformSync } from 'rolldown/utils';
import { ROOT } from './rr-assemble.mjs';
import { walk } from './legacy-ast.mjs';

export const MODULE_DIRS = ['render', 'world', 'vehicles', 'systems', 'ui', 'features'];

/** every module source file (.ts) under the module folders */
export function moduleSources(root = ROOT){
  const out = [];
  const scan = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })){ const p = path.join(d, e.name); if (e.isDirectory()) scan(p); else if (e.name.endsWith('.ts')) out.push(p); } };
  for (const d of MODULE_DIRS) if (fs.existsSync(path.join(root, 'src', d))) scan(path.join(root, 'src', d));
  return out;
}

/** parse a module (TypeScript stripped) with acorn + eslint-scope */
export function parseModule(file){
  const ts = fs.readFileSync(file, 'utf8');
  const { code, errors } = transformSync(file, ts, { lang: 'ts' });
  if (errors && errors.length) throw new Error(file + ': ' + errors.map(e => e.message).join('; '));
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', ranges: true });
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module' });
  return { ts, code, ast, sm };
}

/**
 * @returns {Map<string, { slot: string, file: string, stable: boolean, fn: boolean }>} name -> who provides it (the
 * earliest slot when several modules provide the same name)
 */
export function moduleProvides(root = ROOT){
  const out = new Map();
  for (const file of moduleSources(root)){
    const { ts, ast, sm } = parseModule(file);
    const slot = (ts.match(/export const slot = '([^']+)'/) || [])[1];
    if (!slot) continue;
    walk(ast, (n) => {
      if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || !['provide', 'define'].includes(n.callee.name)) return;
      const arg = n.arguments[0];
      if (!arg || arg.type !== 'ObjectExpression') return;
      // the scope the call is in: names are resolved from there
      let scope = null;
      for (const s of sm.scopes) if (s.block.start <= n.start && n.end <= s.block.end && (!scope || s.block.start >= scope.block.start)) scope = s;
      const lookup = name => { for (let s = scope; s; s = s.upper){ const v = s.set.get(name); if (v) return v; } return null; };
      const stableVar = v => {
        if (!v || !v.defs.length) return false;
        const d = v.defs[0];
        const declOk = d.type === 'FunctionName' || d.type === 'ClassName' || (d.type === 'Variable' && d.parent.kind === 'const');
        return declOk && !v.references.some(r => r.isWrite() && !r.init);
      };
      for (const p of arg.properties){
        if (p.type !== 'Property' || p.computed) continue;
        const name = p.key.name ?? p.key.value;
        let stable = false, fn = false;
        if (p.kind === 'get'){
          const body = p.value.body.body;
          const ret = body.length === 1 && body[0].type === 'ReturnStatement' && body[0].argument?.type === 'Identifier' ? body[0].argument.name : null;
          stable = !!ret && stableVar(lookup(ret));
        } else if (p.kind === 'init'){
          const v = p.value.type === 'Identifier' ? lookup(p.value.name) : null;
          fn = p.value.type === 'Identifier' ? !!v && v.defs[0]?.type === 'FunctionName' : /Function/.test(p.value.type);
          stable = p.value.type === 'Identifier' ? stableVar(v) : /Function/.test(p.value.type);
        }
        const prev = out.get(name);
        if (!prev || slot < prev.slot) out.set(name, { slot, file: path.relative(root, file), stable, fn });
        else if (prev && slot === prev.slot) prev.stable = prev.stable && stable;
      }
    });
  }
  // a name provided by more than one module can change when the later one boots: not stable
  const count = new Map();
  for (const file of moduleSources(root)){
    const t = fs.readFileSync(file, 'utf8');
    for (const m of t.matchAll(/\bprovide\(\{([\s\S]*?)\}\);/g)) for (const k of m[1].matchAll(/(?:get\s+)?([A-Za-z_$][\w$]*)\s*(?:\(\)\s*\{|,|:|\s*$)/g)) count.set(k[1], (count.get(k[1]) || 0) + 1);
  }
  for (const [n, c] of count) if (c > 1 && out.has(n)) out.get(n).stable = false;
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const m = moduleProvides();
  const st = [...m.values()].filter(v => v.stable).length;
  console.log(m.size + ' provided names, ' + st + ' stable');
  if (process.argv.includes('--list')) for (const [k, v] of m) console.log(v.stable ? 'S' : '-', k, v.slot);
}
