import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
// @ts-ignore (plain ESM build helper)
import { assemble, legacyBody, legacyFiles, threeText } from '../../tools/rr-assemble.mjs';
import original from '../fixtures/original.json';

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

// Refactor guard (Steps 2–4): the pieces in src/ must rebuild the last one-file game exactly.
// When the game is changed ON PURPOSE, update tests/fixtures/original.json (see README "Adding a feature").
describe('the build is the one-file game, byte for byte', () => {
  it('three.js from npm (r128) equals the copy that was inline', () => {
    expect(sha(threeText())).toBe(original.threeInline);
  });
  it('src/legacy/*.js concatenate to the original game IIFE body', () => {
    expect(sha(legacyBody(undefined, { debug: false }))).toBe(original.legacyBody);
  });
  it('the artifact page equals the original index.html', () => {
    expect(sha(assemble({ mode: 'artifact' }))).toBe(original.indexHtml);
  });
  it('debug hooks are only in dev/test builds', () => {
    expect(legacyFiles(undefined, { debug: false }).some((f: string) => /debug/.test(f))).toBe(false);
    expect(legacyFiles(undefined, { debug: true })).toContain('zz-debug.js');
    expect(assemble({ mode: 'pages', base: '/road-riot/' })).not.toContain('window.__rr = ');
    expect(assemble({ mode: 'test' })).toContain('window.__rr = ');
  });
});
