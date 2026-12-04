#!/usr/bin/env node
// Codemod (refactor Step 4): turns one legacy chunk (src/legacy/NNN-x.js) into a real module, keeping what it does.
//
//   node tools/codemods/to-module.mjs <legacy-file.js> <module-dir> [--slot=NNN-x] [--dry] [--rename-local-L] [--capture-later]
//   e.g. node tools/codemods/to-module.mjs 590-AG-tidy-hud.js src/features/tidy-hud
//
// Writes <module-dir>/index.ts:
//   import { L, provide, game, wrap, … } from '@core';   core names the chunk used
//   export const slot = '590-AG-tidy-hud';                    where it boots: exactly where the legacy file ran
//   export function init(){
//     const { scene, banner, … } = L;                        legacy names it reads (functions, and constants declared
//                                                            in earlier files: their value can't change any more)
//     provide({ agLayout, get AGL_MOVE(){ … } });            its own names that other legacy files use
//     …the chunk's code, unchanged…                          (names from LATER files, functions too, are read as L.name
//                                                            when used: a later module provides them after this init)
//   }
// and rewrites the other legacy files' references to the chunk's names into `L.name`, then deletes the legacy file.
// Register the module in src/modules/index.ts afterwards, then: npm run gen:api && npm run test:all.
//
// Wrappable functions whose original (FBase) is in the chunk: their `F: FBase` line leaves RR_CORE.define in 000-core.js
// and the module calls define({ F: FBase }) first thing in init(); every wrap('F') must be in a later file.
// It refuses (exit 1) when the chunk writes a variable it doesn't own, assigns an undeclared global, uses `this` at its
// top level (modules are strict mode), or when another file writes one of its names. It prints the global names the
// chunk reads (document, THREE, …) and the names it provides, so they can be checked.
import fs from 'node:fs';
import path from 'node:path';
import MagicString from 'magic-string';
import { parseLegacy, walk } from '../legacy-ast.mjs';
import { ROOT } from '../rr-assemble.mjs';
import { moduleProvides } from '../module-provides.mjs';

const args = process.argv.slice(2), dry = args.includes('--dry'), lazyLater = !args.includes('--capture-later');   // --lazy-later is the default now
const [file, outDir] = args.filter(a => !a.startsWith('--'));
if (!file || !outDir) throw new Error('usage: node tools/codemods/to-module.mjs <legacy-file.js> <module-dir> [--slot=NNN-x] [--dry]');
const slot = (args.find(a => a.startsWith('--slot=')) || '').slice(7) || file.replace(/\.js$/, '');
const CORE_FILE = '000-core.js', API_FILE = '001-legacy-api.js';

const P = parseLegacy();
const F = P.files.find(f => f.name === file);
if (!F) throw new Error(file + ': not a legacy file');
const inF = p => p >= F.start && p < F.end;
const fileOf = p => P.locate(p)?.file;
const order = new Map(P.files.map((f, i) => [f.name, i]));
const parent = new Map();
walk(P.ast, (n, p) => parent.set(n, p));
const ms = new Map(P.files.map(f => [f, new MagicString(f.text)]));
const errors = [];

// the facade's local name: L, unless the chunk has its own `L` somewhere.
// --rename-local-L: locals named L (in the chunk, and wherever another file's L.name would be hidden by one) become L_
const renameLocalL = args.includes('--rename-local-L'), renameL = new Set();
const ownL = P.sm.scopes.flatMap(s => s.variables.filter(v => v.name === 'L' && s !== P.top && v.defs.some(d => inF(d.name ? d.name.start : d.node.start))));
if (renameLocalL) for (const v of ownL) renameL.add(v);
const hasOwnL = !renameLocalL && ownL.length > 0;
const LN = hasOwnL ? 'LG' : 'L';
// `L.x` already in the chunk (from earlier conversions) means the facade: with an own L (no --rename-local-L) those
// references become `LG.x` below (see the CORE_FILE case)

/** rewrite identifier `id` (a reference to `name`) to `obj.name`, minding `{ name }` shorthands */
function toMember(id, name, obj){
  const f = fileOf(id.start), m = ms.get(f), p = parent.get(id), s = id.start - f.start, e = id.end - f.start;
  if (p.type === 'Property' && p.shorthand && p.value === id) m.overwrite(s, e, name + ': ' + obj + '.' + name);
  else m.overwrite(s, e, obj + '.' + name);
}

/** true when a scope between `scope` and the game's top level declares its own `L` (the facade's name is shadowed there) */
function shadowsL(scope){
  for (let s = scope; s && s !== P.top; s = s.upper) if (s.set.has('L')) return true;
  return false;
}

// wrappable functions: `RR_CORE.define({ F: FBase, … })` in 000-core.js. When FBase lives in this chunk, its entry
// moves into the module (`define({ F: FBase })` at the start of init); every wrap('F') must then run after the slot.
const defineProps = new Map();   // identifier node (the FBase value) -> Property node
walk(P.ast, (n) => {
  if (n.type !== 'CallExpression' || fileOf(n.start)?.name !== CORE_FILE) return;
  const c = n.callee;
  if (c.type === 'MemberExpression' && c.object.name === 'RR_CORE' && c.property.name === 'define')
    for (const p of n.arguments[0].properties) if (p.value.type === 'Identifier') defineProps.set(p.value, p);
});
const defines = [];   // [F, FBase]
const wrapsBefore = (name) => {
  const bad = [];
  walk(P.ast, (n) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || !['wrap', 'override'].includes(n.callee.name)) return;
    if (n.arguments[0]?.type !== 'Literal' || n.arguments[0].value !== name) return;
    const f = fileOf(n.start);
    if (f && (f === F || order.get(f.name) < order.get(F.name)) && !inF(n.start)) bad.push(f.name);
  });
  return bad;
};

// names already read as `L.name` (by modules converted earlier, or legacy files rewritten by earlier conversions):
// the chunk must provide them too, although no legacy identifier refers to them any more
const facadeUsers = new Map();
const addUser = (n, who) => { if (!facadeUsers.has(n)) facadeUsers.set(n, new Set()); facadeUsers.get(n).add(who); };
const topL = P.top.set.get('L');
for (const r of topL ? topL.references : []){
  const p = parent.get(r.identifier), f = fileOf(r.identifier.start);
  if (f && f !== F && f.name !== API_FILE && p?.type === 'MemberExpression' && p.object === r.identifier && !p.computed) addUser(p.property.name, f.name);
}
const tsUnder = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? tsUnder(path.join(d, e.name)) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []) : [];
for (const d of ['render', 'world', 'vehicles', 'systems', 'ui', 'features'])
  for (const f of tsUnder(path.join(ROOT, 'src', d))){
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/(?<![\w$.])(?:L|LG)\.([A-Za-z_$][\w$]*)/g)) addUser(m[1], path.relative(ROOT, f));
    // names a module copies out of the facade at init: const { a, b: c } = L;
    for (const m of t.matchAll(/const \{([^}]*)\} = (?:L|LG);/g))
      for (const k of m[1].split(',')) { const n = k.trim().split(':')[0].trim(); if (n) addUser(n, path.relative(ROOT, f)); }
  }

// names the tests evaluate in the page through the debug __ev('…') (tests/smoke-steps.js, tools/perf-shots.mjs): the
// module must provide them too, so __ev (which also looks names up in what modules provide) still finds them
const evNames = new Set();
for (const f of ['tests/smoke-steps.js', 'tools/perf-shots.mjs']){
  const t = fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '';
  for (const m of t.matchAll(/(?<![\w$.])(?:__ev|ev)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g))
    for (const id of m[2].matchAll(/(?<![\w$.'"])[A-Za-z_$][\w$]*/g)) evNames.add(id[0]);
}

const imports = new Set(), capture = [], lazy = new Set(), provides = [];
// `L.x` in the chunk (written by earlier conversions) where a module with an EARLIER slot provides x and x never changes
// (a function, or a const / class: tools/module-provides.mjs): copied out of L once at init like any earlier name
const MP = moduleProvides(), capturedL = new Set();
for (const r of topL ? topL.references : []){
  if (!inF(r.identifier.start)) continue;
  const p = parent.get(r.identifier);
  if (p?.type !== 'MemberExpression' || p.object !== r.identifier || p.computed) continue;
  const name = p.property.name, info = MP.get(name);
  if (!info || !info.stable || !(info.slot < slot) || P.top.set.has(name)) continue;
  let hidden = false;
  for (let sc = r.from; sc && sc !== P.top; sc = sc.upper) if (sc.set.has(name)) hidden = true;
  if (hidden || parent.get(p)?.type === 'AssignmentExpression' && parent.get(p).left === p || parent.get(p)?.type === 'UpdateExpression') continue;
  ms.get(F).overwrite(p.start - F.start, p.end - F.start, name);
  capturedL.add(r.identifier);
  if (!capture.includes(name)) capture.push(name);
}
for (const v of P.top.variables){
  const d = v.defs[0];
  if (!d) continue;
  const declAt = (d.name || d.node).start;
  const declFile = fileOf(declAt);
  if (declFile === F){
    let ext = v.references.filter(r => !inF(r.identifier.start) && fileOf(r.identifier.start).name !== API_FILE);
    for (const r of ext.filter(r => defineProps.has(r.identifier))){
      const prop = defineProps.get(r.identifier), f = fileOf(prop.start), m = ms.get(f);
      const ls = f.text.lastIndexOf('\n', prop.start - f.start) + 1, le = f.text.indexOf('\n', prop.end - f.start) + 1;
      m.remove(ls, le);   // the whole `  F: FBase,` line
      defines.push([prop.key.name, v.name]);
      const early = wrapsBefore(prop.key.name);
      if (early.length) errors.push(`${prop.key.name}: wrapped in ${early.join(', ')}, before this chunk's slot; the module must boot earlier`);
    }
    ext = ext.filter(r => !defineProps.has(r.identifier));
    const viaL = [...(facadeUsers.get(v.name) || [])];
    if (evNames.has(v.name)) viaL.push('__ev');
    if (!ext.length && !viaL.length) continue;
    for (const r of ext){
      if (r.isWrite()) errors.push(`${v.name}: written in ${fileOf(r.identifier.start).name}; move it into game first`);
      else {
        // `L.name` would read a local `L` there (e.g. `const L = list.filter(…)`): with --rename-local-L that local
        // becomes L_; otherwise the reference reaches the facade through the core namespace, `RR_CORE.L.name`
        if (shadowsL(r.from) && renameLocalL){
          for (let s = r.from; s && s !== P.top; s = s.upper) if (s.set.has('L')){ renameL.add(s.set.get('L')); break; }
          toMember(r.identifier, v.name, 'L');
        } else toMember(r.identifier, v.name, shadowsL(r.from) ? 'RR_CORE.L' : 'L');
      }
    }
    provides.push({ name: v.name, fn: d.type === 'FunctionName', users: [...new Set([...ext.map(r => fileOf(r.identifier.start).name), ...viaL])] });
    continue;
  }
  const refs = v.references.filter(r => inF(r.identifier.start));
  if (!refs.length) continue;
  if (refs.some(r => r.isWrite())){ errors.push(`${v.name}: the chunk writes it but ${declFile.name} owns it; move it into game first`); continue; }
  if (declFile.name === CORE_FILE){
    imports.add(v.name);
    // the chunk has its own `L` somewhere, so the facade is imported as LG: its other uses of the facade follow
    if (v.name === 'L' && LN !== 'L') for (const r of refs){ if (capturedL.has(r.identifier)) continue; const f = fileOf(r.identifier.start); ms.get(f).overwrite(r.identifier.start - f.start, r.identifier.end - f.start, LN); }
    continue;
  }
  const mutable = v.references.some(r => r.isWrite() && !r.init);
  const earlier = order.get(declFile.name) < order.get(F.name);
  // functions from LATER files are read as L.name when used (that file may become a module that boots after this one);
  // --capture-later copies them at init instead (only safe while that file stays legacy)
  const ready = earlier || (d.type === 'FunctionName' && !lazyLater);
  if (!mutable && ready) capture.push(v.name);
  else { lazy.add(v.name); for (const r of refs) toMember(r.identifier, v.name, LN); }
}

// globals the chunk uses (document, THREE, …); RR_CORE becomes a namespace import
const globals = new Set();
let usesCoreNs = false;
for (const r of P.sm.globalScope.through){
  if (!inF(r.identifier.start)) continue;
  const n = r.identifier.name;
  if (r.isWrite()) errors.push(`${n}: assigns an undeclared global (an error in a module: strict mode)`);
  if (n === 'RR_CORE') usesCoreNs = true; else globals.add(n);
}
// `this` at the chunk's top level (outside any function) is window in the old script, undefined in a module
walk(P.ast, (n) => {
  if (n.type !== 'ThisExpression' || !inF(n.start)) return;
  for (let p = parent.get(n); p; p = parent.get(p)){
    if (p === P.iife) { errors.push(`top-level this at ${F.name}:${n.start - F.start}`); return; }
    if (p.type === 'FunctionDeclaration' || p.type === 'FunctionExpression' || p.type === 'ClassBody') return;
  }
});
if (errors.length){ console.error(errors.join('\n')); process.exit(1); }

// --rename-local-L: every local L that hides the facade (declaration and uses) becomes L_
const renamedIn = new Set();
const within = (s, a) => { for (; s; s = s.upper) if (s === a) return true; return false; };
for (const v of renameL){
  // L_ must be free there: not declared in or around v's scope, not referenced inside it
  const clash = P.sm.scopes.some(s => s.set.has('L_') && (within(v.scope, s) || within(s, v.scope)))
    || P.sm.scopes.some(s => within(s, v.scope) && s.references.some(r => r.identifier.name === 'L_'));
  if (clash){ console.error(`--rename-local-L: L_ is already used near the local L in ${fileOf(v.defs[0].name.start).name}`); process.exit(1); }
  const ids = new Map();
  for (const d of v.defs) if (d.name) ids.set(d.name.start, d.name);
  for (const r of v.references) ids.set(r.identifier.start, r.identifier);
  for (const id of ids.values()){
    const f = fileOf(id.start), m = ms.get(f), p = parent.get(id), s = id.start - f.start, e = id.end - f.start;
    m.overwrite(s, e, p.type === 'Property' && p.shorthand && p.value === id ? 'L: L_' : 'L_');
    renamedIn.add(f.name);
  }
}

// indent the chunk by two spaces, except lines that start inside a multi-line template or string
const keep = new Set();   // offsets (in the original text) of line starts not to indent
walk(P.ast, (n) => {
  if (!(n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string')) || !inF(n.start)) return;
  const s = n.start - F.start, e = n.end - F.start;
  for (let i = F.text.indexOf('\n', s); i !== -1 && i < e - 1; i = F.text.indexOf('\n', i + 1)) keep.add(i + 1);
});
const im = ms.get(F);
for (let i = 0; i < F.text.length; i = F.text.indexOf('\n', i) + 1 || F.text.length){
  if (!keep.has(i) && F.text[i] !== '\n') im.appendLeft(i, '  ');
  if (F.text.indexOf('\n', i) === -1) break;
}
const indented = im.toString().replace(/\s*$/, '\n');

if (defines.length) imports.add('define');
const imp = [...new Set([...(capture.length || lazy.size || imports.has('L') ? ['L'] : []), ...(provides.length ? ['provide'] : []), ...[...imports].filter(n => n !== 'L').sort()])];
const rel = path.relative(path.join(ROOT, outDir), path.join(ROOT, 'src/core/legacy-api')).split(path.sep).join('/');
const out = [
  `// @ts-nocheck — converted from src/legacy/${F.name} by tools/codemods/to-module.mjs; remove this line once it is typed`,
  `import { ${imp.map(n => n === 'L' && LN !== 'L' ? 'L as ' + LN : n).join(', ')} } from '@core';`,
  ...(usesCoreNs ? [`import * as RR_CORE from '@core';`] : []),
  '',
  `/** boots exactly where src/legacy/${F.name} used to run (src/modules/index.ts) */`,
  `export const slot = '${slot}';`,
  '',
  ...(provides.length ? [
    `// names the legacy code reads as L.name`,
    `declare module '${rel}' {`,
    `  interface ModuleApi {`,
    ...provides.map(p => `    ${p.fn ? '' : 'readonly '}${p.name}: any;`),
    `  }`,
    `}`,
    '',
  ] : []),
  'export function init(): void {',
  ...(capture.length ? [wrapList(capture, `  const { `, ` } = ${LN};`)] : []),
  ...(defines.length ? [wrapList(defines.map(([k, b]) => k + ': ' + b), '  define({ ', ' });   // wrappable: wrap(\'' + defines[0][0] + '\', next => …)')] : []),
  ...(provides.length ? [wrapList(provides.map(p => p.fn ? p.name : `get ${p.name}(){ return ${p.name}; }`), '  provide({ ', ' });')] : []),
  indented.replace(/\n$/, ''),
  '}',
  '',
].join('\n');

function wrapList(items, pre, post){
  const lines = []; let cur = pre;
  for (const [i, it] of items.entries()){
    const piece = it + (i < items.length - 1 ? ', ' : '');
    if (cur.length + piece.length > 118 && cur !== pre){ lines.push(cur.replace(/\s+$/, '')); cur = '    '; }
    cur += piece;
  }
  lines.push(cur + post);
  return lines.join('\n');
}

console.log(`${F.name} → ${outDir}/index.ts (slot ${slot})`);
console.log('  imports from core:', [...imports].sort().join(' ') || '-');
console.log('  legacy names captured at init:', capture.length, '; read lazily (declared later or mutable):', [...lazy].join(' ') || '-');
console.log('  wrappable (define moved into the module):', defines.map(d => d[0]).join(' ') || '-');
console.log('  provides:', provides.map(p => p.name + '<' + p.users.join(',')).join(' ') || '-');
console.log('  globals:', [...globals].sort().join(' '));
if (renameL.size) console.log('  local L renamed to L_:', renameL.size, 'in', [...renamedIn].join(' '));
if (!dry){
  fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, outDir, 'index.ts'), out);
  for (const [f, m] of ms) if (f !== F && m.hasChanged()) fs.writeFileSync(f.path, m.toString());
  fs.unlinkSync(F.path);
}
