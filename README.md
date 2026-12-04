# Road Riot

An open-world driving game set in Chennai, for one young player and their friends: free roam, races, drag races,
rally, stunts, police chases, jobs, a career, planes, trains, islands, hills, a port, an airport and even space.
It runs in the browser with three.js r128 (WebGL), plays on its claude.ai artifact page and on GitHub Pages.
All pictures, music and sounds are original (no real brands, cars, games or logos).

## Quick start

```sh
npm install
npm run dev            # http://localhost:5173 , reloads when you save a file under src/ or index.html
```

The dev page has the test hooks: in the console `__rr()` (player, keys, setDay, placePlayer, ...),
`__ev('code')` (runs code inside the game's scope), `__pump(n)` / `__resume()` (run frames by hand).

## Build

| Command | Output | What for |
| --- | --- | --- |
| `npm run build:pages` | `dist/` | GitHub Pages, base `/road-riot/`; pictures and sounds are files in `dist/assets/hf/` |
| `npm run build:artifact` | `dist-artifact/index.html` | claude.ai: ONE self-contained file (three.js, art and sound inlined) |
| `npm run build:test` | `dist-test/` | like Pages (base `/`) plus the test hooks; used by the Playwright tests |

## Test

```sh
npm run typecheck      # tsc --noEmit
npm run gen:api        # regenerate the legacy facade L (src/legacy/001-legacy-api.js) after changing top-level names
npm test               # Vitest unit tests (tests/unit): core, scope rules, module names, fmtR/rand vs the original helpers
npm run test:smoke     # builds dist-test/, serves it with vite preview on :8891, runs tests/*.spec.ts in Chrome
npm run test:all       # all of the above + both builds
```

- `tests/smoke.spec.ts` starts every mode and feature group (steps in `tests/smoke-steps.js`) and fails on any page error
  or any error thrown inside a hook (`runHooks` catches those and logs `[hook <name>] …`).
  Each step's value is saved to `test-results/smoke-results.json`; compare two runs with `node tools/compare-smoke.mjs a.json b.json`.
- `tests/saves.spec.ts` loads saves recorded from the old game (`tests/fixtures/saves/`) and checks cash, cars,
  upgrades, stats and career survive loading, driving and saving again.
- `tests/layout-hash.spec.ts` checks the city has not moved (buildings, roads, walls, road spots, areas, ground heights)
  against `tests/fixtures/layout-hash.json` (recorded from the original one-file game with `tools/record-layout-hash.mjs`).
- Locally the tests use your installed Google Chrome with the GPU; in CI (or with `PW_CHROMIUM=1`) Playwright's Chromium
  with SwiftShader (`npx playwright install chromium` first). `PORT=...` changes the preview port.

## Publish

- **claude.ai**: `npm run build:artifact`, then publish `dist-artifact/index.html` exactly like the old `index.html`
  (same shape: the first line is the `<!doctype …><body>` wrapper and the last line `</body></html>`; the publish routine
  strips them with `sed '1d;$d' dist-artifact/index.html`).
- **GitHub Pages**: push to `main`; `.github/workflows/pages.yml` builds `dist/` and deploys it to
  https://crosswinndd.github.io/road-riot/ (Settings → Pages → Source: GitHub Actions).
- CI (`.github/workflows/ci.yml`) runs typecheck, unit tests, both builds and the Playwright tests on every push and PR.

## Folder layout

```
index.html               the shell: head, then directives that pull in the pieces below (see tools/rr-assemble.mjs)
src/core/*.ts            the typed core: game state, events, wrap(), registries, store, rng, format, types
                         (bundled by tools/core-bundle.mjs as RR_CORE at the top of the game IIFE)
src/modules/index.ts     the real modules in boot order (bundled as RR_MODULES right after the core; each boots at its slot)
src/{render,world,vehicles,systems,ui,features}/<name>/index.ts   real modules (refactor Step 4): import from '@core';
                         every feature group (A…AR, G), the frame loop and HFX are modules now
src/legacy/NNN-*.js      the original core (000-helpers … 260-main-loop), cut into ordered files; concatenated in
                         file-name order into ONE IIFE
                         (with `RR_MODULES.boot('<slot>');` lines where converted files used to be)
src/legacy/000-core.js   takes the core's names (game, onHook, wrap, LAND_TESTS, SET, keys, L, …) into the legacy scope
src/legacy/001-legacy-api.js  GENERATED (npm run gen:api): fills the facade L with the legacy game's top-level names
src/legacy/zz-debug.js   test hooks (__rr, __ev, __f); only in dev and test builds
src/debug/frame-pump.js  the manual frame pump (__pump, __resume); only in dev and test builds
src/styles/NNN-*.css     the core CSS and partials shared by several groups (a module's own CSS / HTML sits next to it)
src/ui/templates/*.html  the core HTML: HUD, menu, overlays (hf/loading.html: the loading screen)
src/assets/hf-manifest.json  the art/sound keys, files and MIME types (order matters)
public/assets/hf/        the pictures, songs and sound effects as real files
tests/                   Playwright (smoke, layout hash) and Vitest (tests/unit) tests, fixtures
tools/                   build helpers: rr-assemble.mjs, vite-legacy-concat.mjs, core-bundle.mjs (core + modules), recorders,
                         gen-legacy-api.mjs, legacy-ast.mjs + codemods/ (state.mjs, wraps.mjs, to-module.mjs)
docs/ARCHITECTURE.md     how the game is put together and where the refactor is going
```

## Adding a feature

New code should be a real module (see "Converting a legacy chunk into a module" in `docs/ARCHITECTURE.md`):
`src/features/<name>/index.ts` exporting `slot` (e.g. `'705-AS-my-feature'`: where it boots among the legacy files) and
`init()`, importing `{ game, onHook, wrap, L, … }` from `'@core'` (legacy names through `L`: `const { scene, banner } = L;`
inside `init()`), listed in `src/modules/index.ts`; its CSS / HTML as `NNN-*.css` / `NNN-*.html` next to it.
The rules below are the same for modules and legacy files.

1. Add `src/features/my-feature/index.ts` with a slot that sorts after everything it uses, e.g. `'705-AS-my-feature'`
   (before `710-G-settings-admin-abuse` and `740-start`), and list it in `src/modules/index.ts` in slot order. In
   `init()`, read legacy names through `L` (`const { scene, banner } = L;` only for names from files / modules that boot
   EARLIER; anything else as `L.name` where it is used), and use the core APIs:
   - **state**: `game.player`, `game.state`, `game.mode`, `game.onFoot`, `game.dayT`, `game.save`, `game.cash`,
     `game.heat`, `game.mission`, `game.time`, `game.race`, … (`src/core/state.ts`); `SET`, `keys`, `ST` in the core. Change money with `addCash(n)`, save with `persist()`.
   - **every frame / events**: `onHook('frame', (realDt, dt) => …)`, `onHook('play', (dt, speed) => …)`,
     `onHook('start', mode => …)`, `onHook('event', (type, data) => …)`, and `gameEvent('my-thing', { … })` to tell
     others. Pass `{ order: -1 }` / `{ order: 1 }` to run before / after the others.
   - **change what an existing function does**: never reassign it; wrap it:
     `wrap('damageCar', next => function(c, amt, wx, wz){ const r = next.apply(this, arguments); …; return r; });`
     (`override(name, fn)` replaces it outright). To make your own function wrappable: write its body as `myFnBase`,
     add the dispatcher `function myFn(...a){ return api.myFn.apply(this, a); }`, call `define({ myFn: myFnBase })`
     first thing in `init()` (see `src/ui/settings-panel`); everything that wraps it must boot later.
   - **names other code needs from you**: `provide({ myFn, get MY_STATE(){ return MY_STATE; } })`; legacy code and
     other modules read them as `L.myFn`.
   - **a local called `L`** would hide the facade: name it something else, or import the facade as
     `import { L as LG } from '@core'`.
   - **the world**: push into the registries (`LAND_TESTS`, `GROUND_FNS`, `SURF_FNS`, `COLLIDE_FNS`, `MAP_DRAWERS`,
     `AREAS`, `EXTRA_SPOTS`, `RESET_FNS`, `MARK_FINDERS` for "press F" actions, `TP.mySpot = [x, z, h]`;
     `src/core/registry.ts` documents each one).
   - **random numbers**: never call the shared `rand()` while the city is built unless you mean to move the city; use
     `RR_CORE.makeRand(seed)` for your own stream.
2. CSS goes in `src/features/my-feature/NNN-AS-my-feature.css`, HTML in `src/features/my-feature/NNN-AS-my-feature.html`
   (merged into the page by base name: number them after the group they follow; menu tiles go inside the menu:
   between `120-menu-…` and `130-garage-…`).
3. Add a step to `tests/smoke-steps.js` (before the last one; names it reads with `__ev('…')` must be provided), then
   `npm run gen:api && npm run test:all`.
4. Game rules: no real brands; three.js r128 core only (global `THREE`); localStorage only through `store` (never rename
   a key: old saves use them); money with `fmtR` / `addCash`; respect `SET` (Settings).
5. If the city layout is meant to change, re-record `tests/fixtures/layout-hash.json` (`tools/record-layout-hash.mjs`);
   if the save format changes on purpose, keep the old fixtures loading (add a migration) rather than re-recording them.

`node tools/split-legacy.mjs [one-file.html]` is historical: it re-created `src/legacy` from the one-file game (Step 2).
Don't run it now (it overwrites src/ and knows nothing about the core).
