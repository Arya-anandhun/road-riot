// Parses the legacy game (src/legacy/*.js, concatenated into the one IIFE exactly like the build does) with acorn and
// eslint-scope, so codemods and checks can find what an identifier really refers to (the IIFE's top-level binding,
// a shadowing local, or a property name). Used by tools/codemod-*.mjs and tests/unit/legacy-scope.test.ts.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as eslintScope from 'eslint-scope';
import { ROOT, legacyFiles } from './rr-assemble.mjs';

const PRE = '(() => {\n', POST = '})();\n';

/** parse the whole legacy scope (debug file included by default, it lives in the same scope in dev/test builds) */
export function parseLegacy(root = ROOT, { debug = true } = {}){
  const files = legacyFiles(root, { debug }).map(name => ({ name, path: path.join(root, 'src/legacy', name), text: fs.readFileSync(path.join(root, 'src/legacy', name), 'utf8') }));
  let pos = PRE.length;
  for (const f of files){ f.start = pos; pos += f.text.length; f.end = pos; }
  const code = PRE + files.map(f => f.text).join('') + POST;
  // direct eval (only in the debug file's __ev) would make every scope dynamic and stop eslint-scope resolving names;
  // for analysis it is renamed (same length, so positions stay the same)
  const ast = acorn.parse(code.replace(/\beval\(/g, 'ev_l('), { ecmaVersion: 'latest', sourceType: 'script', ranges: true, locations: false });
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script' });
  // the IIFE's arrow-function scope holds the game's top-level bindings
  const iife = ast.body[0].expression.callee;
  const top = sm.acquire(iife);
  /** file + local offset of a position in the concatenation */
  const locate = p => { const f = files.find(f => p >= f.start && p < f.end); return f ? { file: f, at: p - f.start } : null; };
  return { code, ast, sm, top, files, locate, iife };
}

/** simple recursive walker over every node (with parent) */
export function walk(node, fn, parent = null){
  if (!node || typeof node.type !== 'string') return;
  fn(node, parent);
  for (const k in node){
    if (k === 'range' || k === 'start' || k === 'end') continue;
    const v = node[k];
    if (Array.isArray(v)) for (const c of v) { if (c && typeof c.type === 'string') walk(c, fn, node); }
    else if (v && typeof v.type === 'string') walk(v, fn, node);
  }
}
