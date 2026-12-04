// Codemod (refactor Steps 3 and 4a): move top-level legacy `let`s (and shared `const` singletons such as `race` or
// `police`) into the shared state object `game` (src/core/state.ts).
//
//   let player = null, onFoot = false, nos = 3;     →   game.player = null; game.onFoot = false; let nos = 3;
//   player.x += 1; if (onFoot) …; ({ player })      →   game.player.x += 1; if (game.onFoot) …; ({ player: game.player })
//
// Only identifiers that resolve to the game's top-level binding are rewritten (eslint-scope): locals, parameters and
// properties that merely share the name are left alone. Declarations keep their place and evaluation order (a `let`
// list is split around the moved names). Usage: node tools/codemods/state.mjs [--dry] name…
import fs from 'node:fs';
import MagicString from 'magic-string';
import { parseLegacy, walk } from '../legacy-ast.mjs';

const args = process.argv.slice(2), dry = args.includes('--dry'), names = args.filter(a => !a.startsWith('--'));
if (!names.length) throw new Error('usage: node tools/codemods/state.mjs [--dry] name…');
const OBJ = 'game';
const P = parseLegacy();
const { top, sm, files, locate, ast, code } = P;
for (const s of sm.scopes) for (const v of s.variables) if (v.name === OBJ && s !== top) throw new Error('a local named ' + OBJ + ' would shadow the state object');
const parent = new Map();
walk(ast, (n, p) => parent.set(n, p));
const ms = new Map(files.map(f => [f, new MagicString(f.text)]));
const loc = p => { const a = locate(p); return [ms.get(a.file), a.at]; };
const overwrite = (s, e, t) => { const [m, a] = loc(s); m.overwrite(a, a + (e - s), t); };

const counts = {};
const decls = new Map();   // VariableDeclaration -> set of moved declarators
for (const name of names){
  const V = top.set.get(name);
  if (!V) throw new Error(name + ': not a top-level binding');
  const d = V.defs[0];
  if (V.defs.length !== 1 || d.type !== 'Variable' || d.parent.kind === 'var') throw new Error(name + ': not a single top-level let / const');
  if (parent.get(d.parent) !== P.iife.body) throw new Error(name + ': declaration not directly in the game IIFE');
  if (!decls.has(d.parent)) decls.set(d.parent, new Set());
  decls.get(d.parent).add(d.node);
  let n = 0;
  for (const r of V.references){
    if (r.init && r.identifier === d.node.id) continue;   // the declaration itself
    const id = r.identifier, p = parent.get(id);
    if (p.type === 'Property' && p.shorthand && p.value === id) overwrite(id.start, id.end, name + ': ' + OBJ + '.' + name);
    else if (p.type === 'AssignmentPattern' && p.left === id && parent.get(p)?.type === 'Property' && parent.get(p).shorthand) throw new Error(name + ': shorthand default in a pattern');
    else overwrite(id.start, id.end, OBJ + '.' + name);
    n++;
  }
  counts[name] = n;
}
for (const [D, moved] of decls){
  // rebuild the declaration from the edited text (the inits may contain rewritten identifiers)
  const [m] = loc(D.start);
  const f = locate(D.start).file;
  const inner = (x) => m.slice(x.start - f.start, x.end - f.start);
  const parts2 = [];
  let run = [];
  const flush2 = () => { if (run.length){ parts2.push(D.kind + ' ' + run.map(inner).join(', ') + ';'); run = []; } };
  for (const x of D.declarations){
    if (moved.has(x)){ flush2(); parts2.push(OBJ + '.' + x.id.name + ' = ' + (x.init ? m.slice(x.init.start - f.start, x.init.end - f.start) : 'undefined') + ';'); }
    else run.push(x);
  }
  flush2();
  overwrite(D.start, D.end, parts2.join(' '));
}
console.log('rewritten references:', JSON.stringify(counts));
if (!dry) for (const [f, m] of ms) if (m.hasChanged()) fs.writeFileSync(f.path, m.toString());
