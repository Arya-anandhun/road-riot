# Road Riot

An open-world driving game set in Chennai, for one young player and their friends: free roam, races, drag races,
rally, stunts, police chases, jobs, a career, planes, trains, islands, hills, a port, an airport and even space.
It runs in the browser with three.js r187 (WebGL2), plays on its claude.ai artifact page and on GitHub Pages.
The GitHub Pages copy is also a phone / tablet app: open it and use **Install app** in the menu's Options (or the browser's
"Add to Home Screen"). It then has its own icon, opens full screen and plays offline (`public/manifest.webmanifest`,
`public/sw.js`, `public/icons/`; the head tags come from `<!--@rr:pwa-->` in `tools/rr-assemble.mjs`, Pages build only).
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
npm run gen:api        # regenerate src/legacy/001-legacy-api.js (the old legacy facade; empty now)
npm test               # Vitest unit tests (tests/unit): core, scope rules, module names, fmtR/rand vs the original helpers
npm run test:smoke     # builds dist-test/, serves it with vite preview on :8891, runs tests/*.spec.ts in Chrome
npm run test:all       # all of the above + both builds
```

Looks and speed (compare two builds, e.g. before and after a three.js upgrade; both need the test hooks):

```sh
node tools/perf-shots.mjs http://127.0.0.1:8891/ /tmp/new high     # menu, city day/night/rain/sunset, lake, hill, garage,
                                                                  # person: screenshots, mean colours, frame ms, draw calls
node tools/shader-anchors.mjs http://127.0.0.1:8891/ ultra        # shader patches whose anchor is gone, console warnings
node tools/pax-shots.mjs http://127.0.0.1:8891/ /tmp/plane high   # a passenger flight from the window seat (boarding to
                                                                  # landing, rain, night): screenshots, frame ms, draw calls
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
  https://arya-anandhun.github.io/road-riot/ (Settings → Pages → Source: GitHub Actions).
- CI (`.github/workflows/ci.yml`) runs typecheck, unit tests, both builds and the Playwright tests on every push and PR.

## Folder layout

```
index.html               the shell: head, then directives that pull in the pieces below (see tools/rr-assemble.mjs)
src/core/*.ts            the typed core: game state, events, wrap()/define(), registries, store, rng, format, settings,
                         input, stats, the facade L (provide, afterBoot), types
                         (bundled by tools/core-bundle.mjs as RR_CORE at the top of the game IIFE)
src/modules/index.ts     every module in boot order (bundled as RR_MODULES right after the core; each boots at its slot)
src/render/              renderer + post, car reflections, weather fx, Ultra shaders, surfaces
src/world/               city layout, world helpers, buildings, nature/hill, street detail, environment (day/night,
                         rain), islands/planes/world map, space, solar system, districts, expressway, water
src/vehicles/            cars, car catalogue, car bodies (makeCar), showroom/person, physics (stepCar), garage cars,
                         driving/crashes, bodies/wheels
src/systems/             save/accounts, traffic/peds, police, missions, race, input/audio, game state, per-frame player,
                         fun combos, main-loop plug-in points, crowd traffic, traffic lights, chases, the frame loop, start
src/ui/                  HUD/minimap, garage/character, menu helpers, menu (RRUI), settings panel, settings/admin,
                         shared/ (CSS used by many)
src/features/<name>/     one folder per feature group (A…AR)
                         every module: <folder>/<name>/index.ts + its NNN-*.css / NNN-*.html partials next to it
src/legacy/000-core.js   the core's names (game, fmtR, onHook, L, …) in the game IIFE, for the debug hooks and __ev
src/legacy/001-legacy-api.js  GENERATED (npm run gen:api): the old legacy facade, empty now that all code is modules
src/legacy/zz-debug.js   test hooks (__rr, __ev, __f); only in dev and test builds
src/debug/frame-pump.js  the manual frame pump (__pump, __resume); only in dev and test builds
src/styles/hf, src/ui/templates/hf   the loading screen
src/assets/hf-manifest.json  the art/sound keys, files and MIME types (order matters)
public/assets/hf/        the pictures, songs and sound effects as real files
tests/                   Playwright (smoke, layout hash, saves) and Vitest (tests/unit) tests, fixtures
tools/                   build helpers: rr-assemble.mjs, vite-legacy-concat.mjs, core-bundle.mjs (core + modules), recorders,
                         gen-legacy-api.mjs, module-provides.mjs, legacy-ast.mjs + codemods/ (state, wraps, to-module)
docs/ARCHITECTURE.md     how the game is put together (slot → module table) and where the refactor is going
```

## Adding a feature

A feature is one real module: `src/features/<name>/index.ts` exporting `slot` (where it boots, e.g.
`'705-AS-my-feature'`) and `init()`, importing `{ game, onHook, wrap, provide, L, … }` from `'@core'`, listed in
`src/modules/index.ts` in slot order, with its CSS / HTML as `NNN-*.css` / `NNN-*.html` next to it.

1. Pick a slot that sorts after everything it uses, e.g. `'705-AS-my-feature'` (before `710-G-settings-admin-abuse` and
   `740-start`). In `init()`, read other modules' names through `L`: copy them once (`const { scene, banner } = L;`)
   only for modules with EARLIER slots; anything else as `L.name` where it is used (or bind it once with
   `afterBoot(() => { x = L.x; })` if it is read in a per-frame loop). Then use the core APIs:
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
   - **names other code needs from you**: `provide({ myFn, get MY_STATE(){ return MY_STATE; } })`; other modules read
     them as `L.myFn`.
   - **a local called `L`** would hide the facade: name it something else, or import the facade as
     `import { L as LG } from '@core'`.
   - **the world**: push into the registries (`LAND_TESTS`, `GROUND_FNS`, `SURF_FNS`, `COLLIDE_FNS`, `MAP_DRAWERS`,
     `AREAS`, `EXTRA_SPOTS`, `RESET_FNS`, `MARK_FINDERS` for "press F" actions, `TP.mySpot = [x, z, h]`;
     `src/core/registry.ts` documents each one).
   - **random numbers**: never call the shared `rand()` while the city is built unless you mean to move the city; use
     `RR_CORE.makeRand(seed)` for your own stream.
   - **loading order**: a module's functions exist from its `init()` on; don't call a later module's function while the
     game loads (the smoke test catches it).
2. CSS goes in `src/features/my-feature/NNN-AS-my-feature.css`, HTML in `src/features/my-feature/NNN-AS-my-feature.html`
   (merged into the page by base name: number them after the group they follow; menu tiles go inside the menu:
   between `120-menu-…` and `130-garage-…`).
3. Add a step to `tests/smoke-steps.js` (before the last one; names it reads with `__ev('…')` must be provided), then
   `npm run test:all`.
4. Game rules: no real brands; three.js core only (r187, the global `THREE`; no example modules), WebGL2; localStorage only through `store` (never rename
   a key: old saves use them); money with `fmtR` / `addCash`; respect `SET` (Settings).
5. If the city layout is meant to change, re-record `tests/fixtures/layout-hash.json` (`tools/record-layout-hash.mjs`);
   if the save format changes on purpose, keep the old fixtures loading (add a migration) rather than re-recording them.

## What's next

- Remove `// @ts-nocheck` folder by folder (type the module, then `strict` for the folder).
- Type the facade `L` (`ModuleApi` declarations are `any` today) and replace `L.name` reads with imports between modules.
- Step 5 is done (three.js r128 → r187, see docs/ARCHITECTURE.md "three.js"). Later, if wanted: `import * as THREE from 'three'`
  inside modules instead of the global (today's global is bundled by `tools/core-bundle.mjs`).

`node tools/split-legacy.mjs [one-file.html]` is historical: it re-created `src/legacy` from the one-file game (Step 2).
Don't run it now (it overwrites src/ and knows nothing about the core).
