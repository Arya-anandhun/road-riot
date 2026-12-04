// One-shot codemod (refactor Step 3): turn the legacy "reassign a function to wrap it" patches into wrap() calls.
//
//   function damageCar(c, amt, …){ … }                       function damageCar(...a){ return api.damageCar.apply(this, a); }
//                                                       →    function damageCarBase(c, amt, …){ … }
//   { const _dc = damageCar; damageCar = function(c){ … _dc(c) … }; }
//                                                       →    { wrap('damageCar', _dc => function(c){ … _dc(c) … }); }
//   emitSparks = function(…){ … }   (no capture)        →    override('emitSparks', function(…){ … });
//
// and registers every base in src/legacy/000-core.js: define({ damageCar: damageCarBase, … }) — function declarations
// are hoisted, so the registry is complete before any legacy code runs, whatever the file order.
// Only identifiers that resolve to the game's top-level function are touched (eslint-scope). Anything it can't convert
// safely is listed and left alone. Usage: node tools/codemods/wraps.mjs [--dry] [names…]
import fs from 'node:fs';
import MagicString from 'magic-string';
import { parseLegacy, walk } from '../legacy-ast.mjs';

const args = process.argv.slice(2), dry = args.includes('--dry'), only = args.filter(a => !a.startsWith('--'));
const P = parseLegacy();
const { top, sm, files, locate, ast, code } = P;
const parent = new Map();
walk(ast, (n, p) => parent.set(n, p));
const ms = new Map(files.map(f => [f, new MagicString(f.text)]));
const edit = (fn, start, end, text) => { const a = locate(start), b = locate(end - 1); if (a.file !== b.file) throw new Error('edit spans files'); fn === 'overwrite' ? ms.get(a.file).overwrite(a.at, b.at + 1, text) : ms.get(a.file).remove(a.at, b.at + 1); };
const insert = (at, text, left = false) => { const a = locate(at) || locate(at - 1); const off = at - a.file.start; left ? ms.get(a.file).appendLeft(off, text) : ms.get(a.file).prependRight(off, text); };
const where = p => { const L = locate(p); return L.file.name + ':' + (L.file.text.slice(0, L.at).split('\n').length); };
const allNames = new Set(); for (const s of sm.scopes) for (const v of s.variables) allNames.add(v.name);

const problems = [], defined = [];
let nWrap = 0, nOverride = 0;
const targets = top.variables.filter(v => v.defs[0]?.type === 'FunctionName' && v.references.some(r => r.isWrite() && !r.init) && (!only.length || only.includes(v.name)));
for (const F of targets){
  const decl = F.defs[0].node, name = F.name, baseName = name + 'Base';
  if (allNames.has(baseName)){ problems.push(name + ': ' + baseName + ' already exists'); continue; }
  if (decl.async || decl.generator){ problems.push(name + ': async/generator'); continue; }
  // captures: `const X = F` anywhere (X's only other uses must be inside the one RHS that replaces F)
  const captures = [];
  for (const s of sm.scopes) for (const v of s.variables){
    const d = v.defs[0];
    if (d?.type === 'Variable' && d.node.init?.type === 'Identifier' && d.node.init.name === name && F.references.some(r => r.identifier === d.node.init)) captures.push(v);
  }
  const writes = F.references.filter(r => r.isWrite() && !r.init);
  const plan = [];
  let bad = false;
  for (const w of writes){
    const as = parent.get(w.identifier), st = parent.get(as);
    if (as?.type !== 'AssignmentExpression' || as.operator !== '=' || as.left !== w.identifier || st?.type !== 'ExpressionStatement'){ problems.push(name + ': unusual write at ' + where(w.identifier.start)); bad = true; break; }
    const R = as.right;
    const inR = r => r.identifier.start >= R.start && r.identifier.end <= R.end;
    const cap = captures.filter(v => v.references.some(r => !r.init && inR(r)));
    if (cap.length > 1){ problems.push(name + ': two captures used at ' + where(as.start)); bad = true; break; }
    if (cap.length){
      const v = cap[0], outside = v.references.filter(r => !r.init && !inR(r));
      if (outside.length){ problems.push(name + ': capture ' + v.name + ' also used at ' + outside.map(r => where(r.identifier.start)).join(', ')); bad = true; break; }
      const dn = v.defs[0].node, cs = dn.start;
      if (writes.some(o => o !== w && o.identifier.start > cs && o.identifier.start < as.start)){ problems.push(name + ': another wrap between capture and assignment at ' + where(as.start)); bad = true; break; }
      if (cs > as.start){ problems.push(name + ': capture after assignment at ' + where(as.start)); bad = true; break; }
      // the capture and the reassignment must run together (same function), or wrap() would capture a later chain
      if (v.scope.variableScope !== w.from.variableScope){ problems.push(name + ': capture and reassignment in different functions at ' + where(as.start)); bad = true; break; }
    }
    plan.push({ as, R, cap: cap[0], st });
    if (process.env.VERBOSE) console.log((cap[0] ? 'wrap     ' : 'override ') + name.padEnd(18) + where(as.start) + (w.from.variableScope.block !== P.iife ? '   (inside a function: runs later)' : ''));
  }
  if (bad) continue;
  // every capture must be consumed by exactly one write
  const used = new Set(plan.filter(p => p.cap).map(p => p.cap));
  const unused = captures.filter(v => !used.has(v));
  if (unused.length){ problems.push(name + ': capture(s) not used by a reassignment: ' + unused.map(v => v.name + ' @' + where(v.defs[0].node.start)).join(', ')); continue; }

  // 1. the declaration: dispatcher + renamed base
  insert(decl.start, 'function ' + name + '(...a){ return api.' + name + '.apply(this, a); }   // wrappable: wrap(\'' + name + '\', next => …)\n');
  edit('overwrite', decl.id.start, decl.id.end, baseName);
  defined.push([name, baseName]);
  // 2. each reassignment
  for (const { as, R, cap, st } of plan){
    if (cap){
      edit('overwrite', as.start, R.start, 'wrap(\'' + name + '\', ' + cap.name + ' => ');
      nWrap++;
      // remove the capture declarator
      const dn = cap.defs[0].node, dd = cap.defs[0].parent, blk = parent.get(dd);
      // `{ const _x = F; F = …; }` on one line → `wrap('F', _x => …);` (the block only scoped the capture)
      if (blk?.type === 'BlockStatement' && blk.body.length === 2 && blk.body[0] === dd && blk.body[1] === st
          && !/\n/.test(code.slice(blk.start, dd.end)) && !/\n/.test(code.slice(st.end, blk.end)) && /^\s*$/.test(code.slice(st.end, blk.end - 1))){
        edit('remove', blk.start, dd.end + (code[dd.end] === ' ' ? 1 : 0));
        edit('remove', st.end, blk.end);
      } else if (dd.declarations.length === 1){
        let s = dd.start, e = dd.end;
        const lineStart = code.lastIndexOf('\n', s - 1) + 1, lineEnd = code.indexOf('\n', e);
        if (/^\s*$/.test(code.slice(lineStart, s)) && /^\s*$/.test(code.slice(e, lineEnd))) { s = lineStart; e = lineEnd + 1; }
        else if (code[e] === ' ') e++;
        edit('remove', s, e);
      } else {
        const i = dd.declarations.indexOf(dn);
        if (i < dd.declarations.length - 1) edit('remove', dn.start, dd.declarations[i + 1].start);
        else edit('remove', dd.declarations[i - 1].end, dn.end);
      }
    } else {
      edit('overwrite', as.start, R.start, 'override(\'' + name + '\', ');
      nOverride++;
    }
    insert(R.end, ')', true);
  }
}

console.log('functions converted:', defined.length, '· wraps:', nWrap, '· overrides:', nOverride);
if (problems.length) console.log('left alone:\n  ' + problems.join('\n  '));
if (!dry){
  for (const [f, m] of ms) if (m.hasChanged()) fs.writeFileSync(f.path, m.toString());
  // register the bases in 000-core.js
  const corePath = files.find(f => f.name === '000-core.js').path;
  let core = fs.readFileSync(corePath, 'utf8');
  const START = '// @wrappable-start', END = '// @wrappable-end';
  const prev = core.includes(START) ? core.slice(core.indexOf(START), core.indexOf(END) + END.length + 1) : '';
  const old = prev ? [...prev.matchAll(/^ {2}(\w+): (\w+),$/gm)].map(m => [m[1], m[2]]) : [];
  const all = [...old, ...defined];
  const block = START + ' (tools/codemods/wraps.mjs; keep one per line)\n' +
    '// the original implementations of the wrappable functions (hoisted function declarations, so this runs first)\n' +
    'RR_CORE.define({\n' + all.map(([n, b]) => '  ' + n + ': ' + b + ',\n').join('') + '});\n' + END + '\n';
  core = prev ? core.replace(prev, block) : core + block;
  fs.writeFileSync(corePath, core);
}
