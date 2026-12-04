#!/usr/bin/env node
// Codemod (refactor Step 4): turns one legacy chunk (src/legacy/NNN-x.js) into a real module, keeping what it does.
//
//   node tools/codemods/to-module.mjs <legacy-file.js> <module-dir> [--slot=NNN-x] [--dry]
//   e.g. node tools/codemods/to-module.mjs 590-AG-tidy-hud.js src/features/tidy-hud
//
// Writes <module-dir>/index.ts:
//   import { L, provide, game, wrap, … } from '@core';   core names the chunk used
//   export const slot = '590-AG-tidy-hud';                    where it boots: exactly where the legacy file ran
//   export function init(){
//     const { scene, banner, … } = L;                        legacy names it reads (functions, and constants declared
//                                                            in earlier files: their value can't change any more)
//     provide({ agLayout, get AGL_MOVE(){ … } });            its own names that other legacy files use
//     …the chunk's code, unchanged…                          (constants from LATER files are read as L.name when used)
//   }
// and rewrites the other legacy files' references to the chunk's names into `L.name`, then deletes the legacy file.
// Register the module in src/modules/index.ts afterwards, then: npm run gen:api && npm run test:all.
//
// It refuses (exit 1) when the chunk writes a variable it doesn't own, assigns an undeclared global, uses `this` at its
// top level (modules are strict mode), or when another file writes one of its names. It prints the global names the
// chunk reads (document, THREE, …) and the names it provides, so they can be checked.
import fs from 'node:fs';
import path from 'node:path';
import MagicString from 'magic-string';
import { parseLegacy, walk } from '../legacy-ast.mjs';
import { ROOT } from '../rr-assemble.mjs';

const args = process.argv.slice(2), dry = args.includes('--dry');
const [file, outDir] = args.filter(a => !a.startsWith('--'));
if (!file || !outDir) throw new Error('usage: node tools/codemods/to-module.mjs <legacy-file.js> <module-dir> [--slot=NNN-x] [--dry]');
const slot = (args.find(a => a.startsWith('--slot=')) || '').slice(7) || file.replace(/\.js$/, '');
const CORE_FILE = '000-core.js', API_FILE = '001-legacy-api.js';

const P = parseLegacy();
const F = P.files.find(f => f.name === file);
if (!F) throw new Error(file + ': not a legacy file');
const inF = p => p >= F.start && p < F.end;
const fileOf = p => P.locate(p).file;
const order = new Map(P.files.map((f, i) => [f.name, i]));
const parent = new Map();
walk(P.ast, (n, p) => parent.set(n, p));
const ms = new Map(P.files.map(f => [f, new MagicString(f.text)]));
const errors = [];

// the facade's local name: L, unless the chunk has its own `L` somewhere
const hasOwnL = P.sm.scopes.some(s => s.variables.some(v => v.name === 'L' && v.defs.some(d => inF(d.name ? d.name.start : d.node.start))));
const LN = hasOwnL ? 'LG' : 'L';

/** rewrite identifier `id` (a reference to `name`) to `obj.name`, minding `{ name }` shorthands */
function toMember(id, name, obj){
  const f = fileOf(id.start), m = ms.get(f), p = parent.get(id), s = id.start - f.start, e = id.end - f.start;
  if (p.type === 'Property' && p.shorthand && p.value === id) m.overwrite(s, e, name + ': ' + obj + '.' + name);
  else m.overwrite(s, e, obj + '.' + name);
}

const imports = new Set(), capture = [], lazy = new Set(), provides = [];
for (const v of P.top.variables){
  const d = v.defs[0];
  if (!d) continue;
  const declAt = (d.name || d.node).start;
  const declFile = fileOf(declAt);
  if (declFile === F){
    const ext = v.references.filter(r => !inF(r.identifier.start) && fileOf(r.identifier.start).name !== API_FILE);
    if (!ext.length) continue;
    for (const r of ext){
      if (r.isWrite()) errors.push(`${v.name}: written in ${fileOf(r.identifier.start).name}; move it into game first`);
      else toMember(r.identifier, v.name, 'L');
    }
    provides.push({ name: v.name, fn: d.type === 'FunctionName', users: [...new Set(ext.map(r => fileOf(r.identifier.start).name))] });
    continue;
  }
  const refs = v.references.filter(r => inF(r.identifier.start));
  if (!refs.length) continue;
  if (refs.some(r => r.isWrite())){ errors.push(`${v.name}: the chunk writes it but ${declFile.name} owns it; move it into game first`); continue; }
  if (declFile.name === CORE_FILE){ imports.add(v.name); continue; }
  const mutable = v.references.some(r => r.isWrite() && !r.init);
  const ready = d.type === 'FunctionName' || order.get(declFile.name) < order.get(F.name);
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

const imp = [...(capture.length || lazy.size ? ['L'] : []), ...(provides.length ? ['provide'] : []), ...[...imports].sort()];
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
console.log('  provides:', provides.map(p => p.name + '<' + p.users.join(',')).join(' ') || '-');
console.log('  globals:', [...globals].sort().join(' '));
if (!dry){
  fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, outDir, 'index.ts'), out);
  for (const [f, m] of ms) if (f !== F && m.hasChanged()) fs.writeFileSync(f.path, m.toString());
  fs.unlinkSync(F.path);
}
