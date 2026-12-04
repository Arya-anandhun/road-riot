# Road Riot architecture

## Today (refactor Step 4b: typed core, every feature group a real module, the core chunks still legacy)

### Step 2: the "concatenation split"

Until December 2026 the whole game was one `index.html` (~36,500 lines, 7.7 MB): CSS, HTML, base64 art and sound
(`window.HF_DATA`), three.js r128 inline, and ONE big IIFE of game code that 45 feature groups (A…AR, G) were bolted onto
through `/*@@JS_X@@*/`, `/*@@CSS_X@@*/`, `<!--@@HTML_X@@-->` and `<!--@@MENU_X@@-->` anchors.

It is now split into files **without changing a byte of the game**:

```
index.html (shell)
  <head>, title, fonts
  <!--@rr:styles-->            <style> + src/styles/*.css (file-name order) + </style>
  <!--@include src/ui/templates/-->   HUD, menu (with MENU anchors), overlays (HTML anchors)
  <!--@rr:hf-css-->            the loading screen's CSS (src/styles/hf/loading.css)
  <!--@rr:hf-loading-->        the loading screen (src/ui/templates/hf/loading.html + public/assets/hf/loading.jpg)
  <!--@rr:hf-data-->           window.HF_DATA (art + sound) — see below
  <!--@rr:three-->             three.js r128 from npm (three@0.128.0/build/three.min.js) as the global THREE
  <!--@rr:debug-pump-->        dev/test only: __pump / __resume
  <!--@rr:game-->              <script>(() => { src/legacy/*.js in file-name order })();</script>
```

`tools/rr-assemble.mjs` expands the directives; `tools/vite-legacy-concat.mjs` runs it as a Vite `transformIndexHtml`
hook with `order: 'post'`, so Vite never touches the game's CSS, HTML or JS. Because the legacy files are concatenated
back into the same single IIFE, everything still shares one scope: hoisting, the ~90 shared top-level `let`s, the
`{ const _f = fn; fn = function(){…} }` wrapping between groups, and the load order all work exactly as before.

Proof it was the same game at Step 2 (Step 3 changed the code on purpose; see below for how it is proven now):
- the artifact build was byte-identical to the last one-file `index.html` (`tests/unit/build.test.ts`, sha256 in
  `tests/fixtures/original.json`); the legacy concat equals the old IIFE body; npm three r128 equals the inline copy
  (only the licence banner's line breaks differed);
- the city-layout hash (`tests/layout-hash.spec.ts`) equals the one recorded from the old file;
- the Playwright smoke test gives the same step values as the old CDP smoke (apart from random traffic/timing values).

### Builds

| mode | art/sound | debug hooks | base | out |
| --- | --- | --- | --- | --- |
| `artifact` | inline data URIs (`window.HF_DATA = {...}` as before) | no | `./` | `dist-artifact/index.html` (vite-plugin-singlefile) |
| `pages` | files in `assets/hf/`, fetched by a small loader | no | `/road-riot/` | `dist/` |
| `test` | files, loader | yes | `/` | `dist-test/` |
| dev (`vite`) | files, loader | yes | `/` | — |

The loader (in `rr-assemble.mjs`, `hfLoader`) fetches every file in `src/assets/hf-manifest.json`, turns each into the
same data URI the one-file game had (same keys, same order), sets `window.HF_DATA`, and only then starts the game script
(which waits in `<script type="text/x-road-riot" id="rr-game">`). HFX reads `window.HF_DATA` at startup and nulls it,
as before. A file that fails to load is skipped (HFX already copes with a missing key).

### The legacy files

`src/legacy/` holds ~75 files cut at the old section comments and anchors: `000-helpers-rng-store.js` …
`260-main-loop-plug-in-points.js` are the original core (renderer, city, cars, physics, traffic, police, missions,
input, audio, HUD, game state, per-frame updates, world, space, main loop, plug-in points); `270-A-…` to `700-AR-…` are the
feature groups in their original order; then `710-G-settings-admin-abuse.js`, `720-speedometer.js`, `730-hfx-art-sound.js`
and `740-start.js` (`requestAnimationFrame(frame)`). `zz-debug.js` (dev/test only) adds `window.__rr`, `__ev`, `__f`.
Empty anchors were merged into the next file (its name lists the letters, e.g. `120-N-to-Q-…`).

### Step 3: the typed core (`src/core/`)

`tools/core-bundle.mjs` bundles `src/core/index.ts` with rolldown (the bundler inside Vite) into
`var RR_CORE = (function(exports){ … })({});` and `tools/rr-assemble.mjs` puts it as the first statement INSIDE the game
IIFE in every build (artifact, Pages, test, dev). So the core is a local of the game scope (not a window global), the
artifact is still one file, and the core is ready before any legacy file runs. `src/legacy/000-core.js` takes the names
out of it:

| module | what | legacy names |
| --- | --- | --- |
| `state.ts` | `game` (also exported as `G`): the shared state | `game.player`, `game.state`, `game.mode`, `game.onFoot`, `game.dayT`, `game.save`, `game.cash`, `game.heat` |
| `events.ts` | per-frame plug-in points and game events, optional `{ order }` (default: registration order) | `onHook`, `runHooks`, `gameEvent`, `HOOKS` |
| `hooks.ts` | wrappable functions: `api`, `define`, `wrap(name, next => fn)`, `override(name, fn)` | 82 functions (`damageCar`, `makeCar`, `phRender`, …) |
| `registry.ts` | world extension points, typed | `LAND_TESTS`, `GROUND_FNS`, `SURF_FNS`, `BUILD_TESTS`, `COLLIDE_FNS`, `RAISED_TESTS`, `GROUND_BOXES`, `MAP_DRAWERS`, `EXTRA_SPOTS`, `AREAS`, `RESET_FNS`, `MARK_FINDERS`, `TP` |
| `store.ts` | localStorage that never throws (same keys) | `store` |
| `rng.ts` | `makeRand(seed)` and the shared city `rand` (same sequence) | `rand` |
| `format.ts` | `fmtR`, `fmt`, `clamp`, `lerp`, `wrapA` | same |
| `types.ts` | `CarSpec`, `Car`, `SaveData`, `Settings`, `Mission`, `GamePhase`, `GameMode` | — |

How the legacy code was moved (codemods in `tools/codemods/`, both AST-based: acorn + eslint-scope via
`tools/legacy-ast.mjs`, so only identifiers that resolve to the game's top-level binding were touched):
- `wraps.mjs`: the 117 `{ const _x = F; F = function(){ … _x() … } }` patches became 105 `wrap('F', _x => function(){ … })`
  and 12 `override('F', …)` calls, in the same places, so they still run in the same order. Each wrappable function
  keeps its name as a dispatcher, `function F(...a){ return api.F.apply(this, a); }`, and its original body became
  `FBase`, registered at the top of the game by `RR_CORE.define({ F: FBase, … })` in `000-core.js` (function
  declarations are hoisted, so the registry is complete before anything runs). Calling `F(…)` anywhere runs the whole
  chain with the same `this`, arguments and return value as before.
- `state.ts` (codemod `state.mjs`): every reference to the old top-level `let player` (etc.) became `game.player`
  (3,276 references); the declarations became `game.player = null;` at the same place. Locals, parameters and
  properties with the same names were not touched. The legacy alias is `game` because `G` is already used by ~60
  locals in the legacy code. The debug `__ev(code)` evaluates inside `with (game)`, so `__ev('player.x')` still works.

Still shared through the one scope after Step 3: the other top-level `let`s, `SET`, `ST`, … (moved in Step 4a, below),
the 56 `typeof X !== 'undefined'` guards, and load order (the city takes numbers from the shared `rand` in load order;
`define` must list a function before it can be wrapped).

### Step 4a: the module pattern (`src/modules/`, `L`)

**More shared state moved** (codemod `tools/codemods/state.mjs`, same rules as Step 3):
- every top-level `let` that more than one legacy file uses and someone reassigns: 104 of them (`game.mission`,
  `game.time`, `game.inPlane`, `game.inSpace`, `game.inRocket`, `game.shake`, `game.rainI`, `game.nos`,
  `game.camMode`, `game.loopRun`, …) plus the shared singletons `race`, `raceCfg`, `traffic`, `police`, `ped`, `WX`,
  `drift`, `QT` → `game.*` (`src/core/state.ts`, loosely typed). A `let` that only one file uses stays in that file:
  it becomes module state when the file is converted;
- `SET` / `saveSet` → `src/core/settings.ts`, `keys` / `raw` → `src/core/input.ts`, `ST` → `src/core/stats.ts`,
  `$` → `src/core/dom.ts` (000-core.js hands them to the legacy code under the same names).

**The legacy facade `L`** (`src/core/legacy-api.ts`): real modules never see the IIFE's scope; they read the legacy
game through `L`. `src/legacy/001-legacy-api.js` (generated by `tools/gen-legacy-api.mjs`, `npm run gen:api`) fills it
with every top-level function (by value: hoisted, never reassigned) and every constant / class / let (by getter, so it is
read when used) — 2,300+ names; `src/core/legacy-api.gen.ts` types them (`LegacyApi`, `any` for now). A unit test fails
when the generated files are stale. When a converted module owns a name that legacy files still use, the module hands it
back with `provide({ fn, get CONST(){ return CONST; } })` and the legacy references become `L.name` (`ModuleApi`).

**How modules join the build** (`tools/core-bundle.mjs` › `buildModules`, `tools/rr-assemble.mjs` › `gameParts`):
```
(() => {
var RR_CORE = (function(exports){ … })({});                    src/core (one instance)
var RR_MODULES = (function(exports, _core){ … })({}, RR_CORE); src/modules/index.ts and every module; '@core' = RR_CORE
… 000-core.js … 001-legacy-api.js … 440-….js
RR_MODULES.boot("450-T-menu-helpers");                         a module's slot, sorted among the file names
… 460-….js …
})();
```
- `src/modules/index.ts` lists the modules in boot order; each exports `slot` (the legacy file name it replaced,
  without `.js`) and `init()`. The assembler puts `RR_MODULES.boot('<slot>');` exactly where `<slot>.js` would sort, so
  load order (and the shared `rand`'s sequence) is unchanged. A slot may not equal a legacy file that still exists.
- Module top levels only declare things: the build runs the bundle in a `vm` sandbox to read the slots and fails if a
  module touches the page at import time. Everything else happens in `init()`.
- Modules import the core as `'@core'` (tsconfig `paths`, Vitest alias); a relative import into `src/core` is a build
  error (it would bundle a second core). The bundle has no `"use strict"` (rolldown `strict: false`), so converted code
  keeps the legacy semantics; turn it on folder by folder later.
- A module's CSS / HTML: files named `NNN-*.css` / `NNN-*.html` anywhere under `src/{render,world,vehicles,systems,ui,features}`
  are merged into the page's `<style>` / templates by base name, so they keep their place (e.g.
  `src/features/tidy-hud/270-AG-tidy-hud.css` sorts between `260-AF-…` and `280-AH-…`).
- Guards (`tests/unit/modules.test.ts`): generated facade up to date; every module has a slot and `init`; each slot
  boots once, in file-name order; the modules bundle has no free name that resolves into the game IIFE (it may only
  use `L` and `@core`). The debug `__ev(code)` also resolves names modules provided (`with` a proxy of `L`), so
  `__ev('AOX.on')` still works.
- More guards (Step 4b):
  - `tests/unit/module-names.test.ts`: every `L.x` a module reads is in the generated facade or `provide()`d /
    `define()`d by some module, and every name a module copies out of `L` at `init()` (`const { a, b } = L;`) is in the
    facade or provided by a module with an EARLIER slot (a module that boots later provides it too late: the copy is
    `undefined`). Fix: read it as `L.x` where it is used.
  - `tests/unit/legacy-scope.test.ts`: every `wrap('F')` / `override('F')` (in legacy files and modules) names a defined
    function, and when a module defines F (`define({ F: FBase })`), everything that wraps F boots after it.
  - `tests/smoke.spec.ts` fails on errors thrown inside hooks: `runHooks` catches them and logs `[hook <name>] …`, which
    used to hide TypeErrors (e.g. a name read from `L` before its module booted).

**The shadowed-`L` rule.** Legacy code has its own locals called `L` (`const L = list.filter(…)`, a loop's `L`, a
length). Where such a local is in scope, `L.name` would read the local, not the facade. So:
- in a legacy file, a facade reference inside a scope with a local `L` is written `RR_CORE.L.name` (the core is a local
  of the game IIFE, so this always reaches the facade), or the local is renamed (`L_`, `use`) first;
- in a module whose chunk has a local `L`, the facade is imported as `LG` (`import { L as LG } from '@core'`) and every
  facade read is `LG.name`; `RR_CORE.L.name` also works in a module (`import * as RR_CORE from '@core'`).

### Converting a legacy chunk into a module

1. `node tools/codemods/to-module.mjs NNN-x.js src/<area>/<name>` (add `--dry` to see the report first). It writes
   `src/<area>/<name>/index.ts`:
   ```ts
   // @ts-nocheck — converted from src/legacy/NNN-x.js …; remove this line once it is typed
   import { L, provide, game, onHook, wrap } from '@core';
   export const slot = 'NNN-x';
   export function init(): void {
     const { scene, banner, makeCar } = L;     // functions and constants declared BEFORE the slot (they can't change)
     provide({ myFn, get MY_CONST(){ return MY_CONST; } });   // names other legacy files still use (they read L.myFn)
     …the chunk's code, unchanged (names from LATER files, functions too, are read as L.name where used)…
   }
   ```
   It rewrites the other legacy files' references to the chunk's names into `L.name`, moves the chunk's wrappable
   originals (`F: FBase` in `RR_CORE.define` in 000-core.js) into the module (`define({ F: FBase })` at the start of
   `init()`; every `wrap('F')` must then be in a later file), deletes the legacy file, and
   refuses chunks that write variables they don't own (move them into `game` first with `tools/codemods/state.mjs`),
   assign undeclared globals or use `this` at their top level.
   Names from LATER files (functions too) are read as `L.name` when used, never copied at `init()`: once that later
   file becomes a module, it provides the name after this module booted, so a copy would be `undefined`
   (`--capture-later` restores the old copying, only safe while the later file stays legacy). Shadowed `L` (see the
   rule above): references in other files where a local `L` is in scope are written `RR_CORE.L.name`; with
   `--rename-local-L` such locals (and the chunk's own) are renamed to `L_` instead and plain `L.name` is used. A chunk
   with its own `L` and no `--rename-local-L` imports the facade as `LG`, and any `L.x` earlier conversions wrote into
   it becomes `LG.x`. Names that modules or legacy files already read as `L.name` are provided even when no legacy
   identifier refers to them any more.
2. Add it to `MODULES` in `src/modules/index.ts`; move its own CSS / HTML file next to it (keep the `NNN-` name).
3. Check `tests/smoke-steps.js` / `zz-debug.js` for `__ev('…')` strings that use the chunk's names: provide them
   (`provide({ get X(){ return X; } })`) so `__ev` still finds them.
4. `npm run gen:api && npm run test:all`. A chunk whose functions are called before its slot (at load time, by an
   earlier file) can't simply move: give the module an earlier slot or split it.
   Then tidy and type the module at leisure (drop `@ts-nocheck`, move pure data and helpers to the module's top level,
   import from other modules instead of `L` once those are modules).

**Merging parallel conversions** (how Step 4b merged four batches):
- `src/legacy/001-legacy-api.js`, `src/core/legacy-api.gen.ts`: take either side, then `npm run gen:api`.
- `src/modules/index.ts`: keep every entry, in slot order. `000-core.js`'s `RR_CORE.define` list: keep both removals.
- modify/delete: one batch rewrote `x` → `L.x` in a legacy file another batch converted. Keep the deletion; the
  module reads the name through `L` anyway. Hand fixes (shadowed `L`, renamed locals) must exist in the owner module:
  check by hand.
- legacy files both batches rewrote (`L.a` here, `L.b` there, on the same lines): a token-level 3-way merge keeps both
  (each token on its own line, `git merge-file`, join again).
- then `npm test`: `module-names` lists modules that copy a name at `init()` that is now provided by a later module
  (make those reads lazy: `L.x` / `LG.x`), and `npm run test:all` (the smoke test also catches init-time calls into
  modules that boot later, and hook errors).

Converted so far (Steps 4a + 4b): every feature group and the frame loop. Slot → module (each with its own CSS / HTML
partials next to it; partials shared by several groups stay in `src/styles` / `src/ui/templates`: `020-menu-A-to-X-…`,
`120-menu-AO-to-G-…`, `330-AO-to-G-settings.css`, `380-AO-to-G-…`, `150-T-menu-helpers.css`):

| slots | modules |
| --- | --- |
| `065-H-car-catalogue` | `src/vehicles/car-catalogue` (car classes + `genCars`, split out of 330-H: 070-Z-car-bodies.js calls `genCars()` while it loads) |
| `270-A` … `320-F` | `src/features/{phone-radio, street-life, leads-property-heist, circuits-rewind, tuning-photo, levels-fest-floods}` |
| `330-H`, `340-I`, `350-J` | `src/vehicles/garage-400-cars`, `src/systems/crowd-traffic`, `src/world/districts` |
| `360-K`, `370-L`, `380-M`, `390-N` | `src/features/jobs`, `src/world/expressway-islands`, `src/features/damage-fuel`, `src/systems/traffic-lights` |
| `400-O`, `410-P` | `src/render/car-reflections`, `src/render/weather-fx` |
| `415-G-settings-render` | `src/ui/settings-panel` (typed; `renderSettings`, split out of 710-G because 420-Q and 580-AF wrap it) |
| `420-Q`, `430-R`, `440-S` | `src/vehicles/driving-crashes`, `src/systems/chases-drag`, `src/features/stunt-park-meet` |
| `450-T`, `460-U` | `src/ui/menu-helpers` (typed), `src/ui/menu` (`RRUI`) |
| `470-V` … `500-Y` | `src/features/{rally, body-kits, friends, crews}` |
| `510-Z-ZZ`, `520-water`, `530-AA` | `src/vehicles/bodies-wheels`, `src/world/water`, `src/features/replays` |
| `540-AB` … `580-AF` | `src/features/{festivals-traffic, airport, hill-station, port-lorries, water-phone-controls}` |
| `590-AG`, `600-AH` | `src/features/tidy-hud`, `src/systems/race-start-police` |
| `610-AI` … `660-AN` | `src/features/{driving-feel, street-traffic, road-hazards, surprises, career, big-moments}` |
| `670-AO`, `680-AP`, `690-AQ`, `700-AR` | `src/render/ultra-shaders`, `src/render/surfaces`, `src/features/people`, `src/features/city-sounds` |
| `710-G`, `720`, `730`, `740` | `src/ui/settings-admin`, `src/systems/frame`, `src/features/hfx-art-sound`, `src/systems/start` |

Still legacy: the original core, `000-helpers-rng-store.js` … `260-main-loop-plug-in-points.js` (renderer, city, cars,
physics, traffic, police, missions, input, audio, HUD, game state, per-frame updates, world, space), plus `000-core.js`,
`001-legacy-api.js` (generated) and `zz-debug.js`. They are next (Step 4c): many names, read by almost every module.
All converted modules except `menu-helpers` and `settings-panel` still start with `// @ts-nocheck`.

How "same game" is proven now (the byte-identity test is gone because the code changed on purpose):
- `tests/layout-hash.spec.ts`: the city layout hash equals the one recorded from the one-file game;
- `tests/smoke.spec.ts`: every mode and feature group, no page errors; `tools/compare-smoke.mjs` compares runs (only the
  steps that sample random traffic/timing differ);
- `tests/saves.spec.ts`: saves recorded from the old game (`tests/fixtures/saves/`, `tools/record-save-fixtures.mjs`)
  load and keep cash, cars, upgrades, stats and career, also after driving and saving again;
- unit tests: core behaviour (`core.test.ts`), `fmtR`/`rand` against a frozen copy of the original helpers
  (`tests/fixtures/legacy-helpers.js`), and the scope rules (`legacy-scope.test.ts`: no function reassignment, the moved
  state is not re-declared, every `wrap` names a defined function).

## Where it is going (from the refactor plan)

- **Step 3 — core APIs (TypeScript)**: done for state, events, wrap, registries, store, rng, format, types, settings,
  input, stats (see above). Still to come in `src/core/`: `save/` (schema, versions, migrations), `quality.ts`,
  `audio/`, `loop.ts`.
- **Step 4 — features become modules** (4a: the pattern and the first leaves; 4b: every feature group, above), leaves first: `src/features/<name>/` (`index.ts` + `style.css` + `ui.html`)
  importing from core; target folders `src/render`, `src/world`, `src/vehicles`, `src/systems`, `src/ui`,
  `src/features`. `strict` TypeScript folder by folder.
- **Step 5 — three.js upgrade** (r128 → current) once systems are isolated.

After the refactor a feature is one folder that only uses core APIs, so helpers can work in parallel without anchors,
and PRs must pass CI (typecheck, build, smoke, layout hash) before `main` deploys to Pages.
