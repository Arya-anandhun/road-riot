# Road Riot architecture

## Today (refactor Step 4c: a typed core and 76 real modules; no legacy game code left)

### The layout now

```
index.html                         the shell (directives, see "Step 2" below)
src/core/                          the typed core (RR_CORE): state, events, wrap/define, registries, store, rng, format,
                                   settings, input, stats, dom, the facade L + provide() + afterBoot()
src/modules/index.ts               every module in boot order (RR_MODULES); boot('<slot>') runs the modules of one slot
src/render/                        renderer + post (010), car reflections, weather fx, Ultra shaders, surfaces
src/world/                         city layout (020), helpers (025), buildings (030), nature/hill (040), street detail
                                   (050), environment/day-night/rain (150), islands/planes/world map (210), space (230),
                                   solar system (240), districts, expressway/islands, water
src/vehicles/                      cars (060), car catalogue (065), car bodies/makeCar (070), showroom/person (080),
                                   physics/stepCar (090), garage 400 cars, driving/crashes, bodies/wheels
src/systems/                       save/accounts (100), traffic/peds (110), police (120), missions (130), race (140),
                                   input/audio (160), game state (180), per-frame player/on-foot/blaster/online/police
                                   (200), fun combos/drift/smash (250), main-loop vars/plug-in points (260), crowd
                                   traffic, traffic lights, chases, race-start police, the frame loop (720), start (740)
src/ui/                            HUD/minimap (170), garage/character/admin/intro/slots (190), menu helpers, menu
                                   (RRUI), settings panel, settings/admin; shared/ (partials used by many: overlays)
src/features/<name>/               one folder per feature group (A…AR)
src/legacy/                        000-core.js (the core's names in the game IIFE), 001-legacy-api.js (GENERATED, now
                                   empty), zz-debug.js (dev/test hooks)
src/styles/hf, src/ui/templates/hf the loading screen (special directives); every other CSS / HTML partial sits next to its
                                   module (NNN-*.css / NNN-*.html, merged into the page by base name)
```

The build still makes ONE game IIFE: `RR_CORE`, `RR_MODULES`, `000-core.js`, `001-legacy-api.js`, then one
`RR_MODULES.boot('<slot>');` line per slot in slot order (then `zz-debug.js` in dev/test). The slots are the old file
names, so everything runs in exactly the order the one-file game ran it: the city takes the same numbers from the shared
`rand` (layout hash unchanged), hooks register in the same order, every `wrap` comes after its `define`.

**Why `src/legacy/` still has three files.** `000-core.js` puts the core's names (`game`, `fmtR`, `onHook`, `L`, …)
into the game IIFE's scope: the debug hooks use them and `__ev('…')` (tests, console) evaluates code there, e.g.
`__ev('fmtR(cash)')`. `001-legacy-api.js` is generated (`npm run gen:api`) and lists no names any more; it stays so the
generator and its unit test keep guarding the facade. `zz-debug.js` is the dev/test-only `__rr` / `__ev` / `__f`. None of
them is game code; they can go once the debug hooks become a module (`__ev` would then need its own scope object).

**How the modules see each other: `L`.** Every module hands the names others need to `provide({ … })` and reads other
modules' names from the facade `L` (`src/core/legacy-api.ts`): names from EARLIER slots are copied once at the start of
`init()` (`const { scene, banner } = L;`), names from LATER slots are read as `L.name` where used (a getter call). For a
later name in a per-car / per-frame loop, `afterBoot()` binds it once every module has booted:
```ts
let onLand = (x, z) => L.onLand(x, z);      // during loading: through L (the owner may not have booted yet)
afterBoot(() => { onLand = L.onLand; });    // after the last slot: the plain function
```
(`src/vehicles/physics`, `src/systems/traffic-peds`, `src/world/helpers` do this). `tools/module-provides.mjs` lists what
each module provides and which names are stable (functions, consts, classes nothing reassigns): only those may be bound
once. Measured in Step 4c (city scene, headless Chrome with the GPU, 10 alternating fresh-page samples of 120 frames
each, medians): the facade's getters cost ~0.01 ms per frame; frame CPU 8.0 ms (base 53e5922: 8.0 ms), frame with GPU
sync 17.3 ms (base 18.2 ms); draw calls 762-840 (base 758-891: they follow the random traffic).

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
  <!--@rr:three-->             three.js from npm as the global THREE (r128's build/three.min.js then; since Step 5
                               three's ES modules bundled by tools/core-bundle.mjs buildThree())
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

### The legacy files (Steps 2 to 4b; all converted now)

`src/legacy/` held ~75 files cut at the old section comments and anchors: `000-helpers-rng-store.js` …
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
| `registry.ts` | world extension points, typed | `LAND_TESTS`, `GROUND_FNS`, `SURF_FNS`, `BUILD_TESTS`, `COLLIDE_FNS`, `RAISED_TESTS`, `GROUND_BOXES`, `MAP_DRAWERS`, `EXTRA_SPOTS`, `AREAS`, `RESET_FNS`, `MARK_FINDERS`, `TP`. A `MAP_DRAWERS` entry can give the big map `land` (ground, painted once), `places` (signs and names: one shared layout, never overlapping), `world` (every frame), `tap`, and the minimap `mini` |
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

Converted (Steps 4a, 4b, 4c): everything. Slot → module (each with its CSS / HTML partials next to it; `src/ui/shared`
holds `010-overlays.css`, used by many):

| slots | modules |
| --- | --- |
| `010-renderer-post` | `src/render/renderer` (renderer, scene, camera, lights, post, adaptive resolution) |
| `020-city-layout-ground-backdrop`, `025-world-helpers` | `src/world/city-layout`, `src/world/helpers` (hasGround, nearestRoad, weld, mergeStatic, paintGeo, mergeColored, mergeGeos, makeLabel, inBuilding: moved out of 000/050/060/080/180/210 because the city build calls them while it loads) |
| `030`, `040`, `050` | `src/world/buildings`, `src/world/nature-hill`, `src/world/street-detail` |
| `060-cars`, `065-H-car-catalogue`, `070-Z-car-bodies` | `src/vehicles/cars` (buildFar), `src/vehicles/car-catalogue`, `src/vehicles/car-bodies` (makeCar, freeObj) |
| `080-showroom-person`, `090-physics` | `src/vehicles/showroom-person`, `src/vehicles/physics` (stepCar, puddleAt, syncMesh) |
| `100-save-accounts-player` | `src/systems/save-accounts` (mergeSaves, equipCurrent; the save keys are unchanged) |
| `110`, `120`, `130`, `140` | `src/systems/{traffic-peds, police, missions, race}` |
| `150-environment-day-night-rain` | `src/world/environment` (wxDesc, strike, thunder) |
| `160-input-audio`, `170-hud-minimap` | `src/systems/input-audio` (+ `350-touch.css`), `src/ui/hud-minimap` (+ `000-base-layout-hud.css`, `000-canvas-hud.html`) |
| `180-game-state`, `190-garage-character-admin-intro-slots` | `src/systems/game-state`, `src/ui/garage-character` (+ `020-garage.css`, `340-intro.css`, `130-garage-…html`) |
| `200-frame-player-blaster-online-police` | `src/systems/player-frame` (updatePlayerCar, updatePed, fireBlaster) |
| `210-world-airports-islands-planes` | `src/world/islands-planes` (220-island-activities-world-map was appended: 210 calls its `clearAt` while it loads) |
| `230-space`, `240-solar-system-activities` | `src/world/space`, `src/world/solar-system` |
| `706-space-life` (`cockpit.ts`: the pilot's deck of your own ship) | `src/features/space-life` |
| `250-fun-combos-drift-radio`, `260-main-loop-plug-in-points` | `src/systems/fun-combos` (emitSmoke … damageCar … musicTick), `src/systems/more-to-do` (renderStats, findMark, openRacePick, addXP) |
| `270-A` … `320-F` | `src/features/{phone-radio, street-life, leads-property-heist, circuits-rewind, tuning-photo, levels-fest-floods}` |
| `330-H`, `340-I`, `350-J` | `src/vehicles/garage-400-cars`, `src/systems/crowd-traffic`, `src/world/districts` |
| `360-K`, `370-L`, `380-M`, `390-N` | `src/features/jobs`, `src/world/expressway-islands`, `src/features/damage-fuel`, `src/systems/traffic-lights` |
| `371-far-islands` (new) | `src/world/far-islands` (five islands far out at sea: where they are in `isles.ts`; the edge of the world is in `src/world/world-size.ts`; the water has 16 places for islands, and the last two go to the far islands nearest to you) |
| `400-O`, `410-P` | `src/render/car-reflections`, `src/render/weather-fx` |
| `415-G-settings-render` | `src/ui/settings-panel` (typed; `renderSettings`; + the shared settings partials `120-menu-AO-to-G-…html`, `330-AO-to-G-settings.css`, `380-AO-to-G-…html`) |
| `420-Q`, `430-R`, `440-S` | `src/vehicles/driving-crashes`, `src/systems/chases-drag`, `src/features/stunt-park-meet` |
| `450-T`, `460-U` | `src/ui/menu-helpers` (typed; + `150-T-menu-helpers.css`), `src/ui/menu` (`RRUI`; + `010-menu.html`, `020-menu-A-to-X-…html`) |
| `470-V` … `500-Y` | `src/features/{rally, body-kits, friends, crews}` |
| `510-Z-ZZ`, `520-water`, `530-AA` | `src/vehicles/bodies-wheels`, `src/world/water`, `src/features/replays` |
| `540-AB` … `580-AF` | `src/features/{festivals-traffic, airport, hill-station, port-lorries, water-phone-controls}` |
| `590-AG`, `600-AH` | `src/features/tidy-hud`, `src/systems/race-start-police` |
| `610-AI` … `660-AN` | `src/features/{driving-feel, street-traffic, road-hazards, surprises, career, big-moments}` |
| `670-AO`, `680-AP`, `690-AQ`, `700-AR` | `src/render/ultra-shaders`, `src/render/surfaces`, `src/features/people`, `src/features/city-sounds` |
| `710-G`, `720`, `730`, `740` | `src/ui/settings-admin`, `src/systems/frame`, `src/features/hfx-art-sound`, `src/systems/start` |
| `739-g-atc` (`brain.ts`: what the tower says and when, pure and unit-tested; `words.ts`: runways, wind, distances) | `src/features/atc` |

How Step 4c converted the core chunks (useful for any later move of code between slots):
- **Load-time forward calls first.** A function declared in a later file but called while an earlier file loads worked
  in one scope (hoisting) but not across modules (a module's functions exist from its `init()` on). They were found by
  instrumenting every top-level function to record calls made before its own file ran, then moved into an early slot
  (`025-world-helpers`) or merged with their caller (220 into 210).
- **Back to front** (260 → 010): a module copies names of EARLIER slots at `init()`, so converting the late chunks first
  lets every module copy its earlier names once. `to-module.mjs` also copies `L.x` reads (left by earlier conversions)
  when x is a stable name of an earlier-slot module (`tools/module-provides.mjs`), and counts names that modules copy
  out of `L` (`const { … } = L;`) as users, so the converted chunk provides them.
- Names the tests read through `__ev('…')` (tests/smoke-steps.js, tools/perf-shots.mjs) are provided automatically.

All modules except `menu-helpers` and `settings-panel` still start with `// @ts-nocheck`.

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
  input, stats, the facade and late binding. Still to come in `src/core/`: `save/` (schema, versions, migrations),
  `quality.ts`, `audio/`, `loop.ts`.
- **Step 4 — everything is a module** (4a: the pattern; 4b: every feature group; 4c: the original core). Next, at
  leisure and folder by folder:
  - **remove `// @ts-nocheck`**: type a module, then turn on `strict` for its folder; move pure data and helpers to the
    module's top level (exports other modules can `import` directly: plain bindings instead of `L`);
  - **type the facade**: give `ModuleApi` real types where modules `provide()` them (today `any`), then replace
    `L.name` reads with imports between modules where the boot order allows it (a module may import another's
    top-level exports; values created in `init()` still go through `L`, a getter or `afterBoot`);
  - shrink `src/legacy/` to nothing by making the debug hooks a module.
- **Step 5 — three.js upgrade**: done (r128 → r187, see "three.js" below).

After the refactor a feature is one folder that only uses core APIs, so helpers can work in parallel without anchors,
and PRs must pass CI (typecheck, build, smoke, layout hash) before `main` deploys to Pages.

## three.js

The game runs on **three.js r187** (npm `three@0.187.0`, pinned). It is still the global `THREE`: npm three is ES modules
only since r160, so `buildThree()` in `tools/core-bundle.mjs` bundles `node_modules/three/build/three.module.js` with
rolldown into one minified IIFE (`var THREE = …`, licence kept) that `tools/rr-assemble.mjs` puts in
`<script id="three-js">` before the game (about 615 kB; multi-line, because three's shader strings keep their newlines).
WebGL2 only (three dropped WebGL1 in r162).

**Keeping the r128 look.** The game was designed on r128; everything that newer three does differently by default is put
back on purpose, mostly in `src/render/renderer` (search `[three-compat]`; a patch whose anchor disappears after an
upgrade logs `[three-compat] … anchor not found` in the console):

| three change | what the game does |
| --- | --- |
| r152 colour management (`ColorManagement.enabled`, `outputColorSpace`) | `ColorManagement.enabled = false`, `outputColorSpace = LinearSRGBColorSpace`: hex colours and canvas textures used as they are; the post pass writes the final picture |
| r155 physical lights (no × PI, inverse-square falloff), `useLegacyLights` removed (r165) | chunk patches on `lights_pars_begin`: × PI on ambient / hemisphere / sun / point / spot colours and the old `(1 - d / distance) ^ decay` falloff. Lights are created with their r128 decay (r147 changed the default to 2) |
| r181 removed `PCFSoftShadowMap` | `PCFShadowMap` + a patch: 3×3 hardware-compare taps one texel apart = exactly r128's PCFSoft weights; Ultra: 16 taps on a spiral, 2.4 texels |
| r138 `WebGLMultisampleRenderTarget` removed | `WebGLRenderTarget({ samples: 4 })` (MSAA on High / Ultra); its depth (Ultra AO / rays) is resolved |
| r18x PMREM = cube render target with mips | the env maps keep their texture objects; new maps are copied face by face, mip by mip (`copyCube` in `src/render/car-reflections`) |
| r163 `scene.environment` also lights Lambert / Phong, ignores `envMapIntensity` | Ultra gives the sky map to standard materials directly instead (`src/render/ultra-shaders`) |

Other renames the shader patches follow: `texelColor` → `sampledDiffuseColor` (r136; r154 dropped the name again, the
ground samples its map itself), `fogDepth` → `vFogDepth`, `<output_fragment>` → `<opaque_fragment>` (r154),
`<encodings_fragment>` → `<colorspace_fragment>` (r154), per-map uv varyings (`vMapUv`, r151), `vColor` is a `vec4`
(r18x: patches use `vColor.rgb`), `lightProbe` exists only in scenes with a probe (r157); `Scene.autoUpdate` →
`matrixWorldAutoUpdate` (r144), `updateRange` → `addUpdateRange()` (r159), `LuminanceFormat` → `RedFormat`.

Known small differences (accepted): `MeshLambertMaterial` is lit per pixel since r146 (smoother on big faces; its
`flatShading` now works, so a few rocks and bushes are faceted as their code asked); clear-coated paint (the player's
car) is a few percent darker since r132's clear-coat model; r187's physical model splits dielectric / metallic scattering.

**Upgrading three again.** Bump the pin, `npm install`, then for each jump: `npm run build:test`, serve `dist-test/`,
`node tools/shader-anchors.mjs <url> ultra` and `… low` (must list no missing anchors, no shader errors, no
deprecation warnings), `node tools/perf-shots.mjs <url> <prefix> high|ultra|low` against the previous build (look at the
pictures, the mean colours and frame ms / draw calls), then `PORT=… npm run test:all`. Read three's migration guide for
every release in between; most breaks are chunk renames that make an `onBeforeCompile` replace silently do nothing.

## Smooth frames (no shader freezes)

Building a new shader program costs 50-400 ms on a Mac (Ultra's are the slowest), and three builds one the first time a
material is drawn with a new set of options. So:

- **Never change the number of lights at runtime** (adding / removing a light, hiding a light or the group it hangs in,
  toggling `castShadow`): every lit material is built again (a 2-6 s freeze). Lights are made once, stay visible, and are
  switched with `intensity` (shadows fade with `shadow.intensity`). Example: the police helicopter's searchlight hangs in
  the scene itself, not under the hidden helicopter (that was the "rain freeze": its light appeared when the police sent
  the helicopter, which happened a lot in slippery rain).
- **Weather and day / night are uniforms**: the wet road, puddles, rain and Ultra's wet shine are always compiled and
  driven by 0..1 values.
- **Shader warm-up** (`src/systems/start`): after boot `renderer.compileAsync(scene, camera)` builds every material in the
  city (hidden things too) on the driver's threads behind the loading screen and menu, then one 4x4 picture of the whole
  city (`CULL.all`: nothing is skipped for being off screen) builds the shadow-map shaders and uploads the textures.
  Things made later (the damage overlay and cracked glass of the first crash, ...) add a sample with `warmShader(mesh)`
  (`src/render/renderer`); the samples stay hidden in the scene, so their shaders are kept. The people's meshes are
  made first (`HUM.fill`), and full-screen passes drawn only now and then (Ultra's sun rays, `AOX.passes`) are built in a
  scene without lights, like the one they are drawn in (light counts are part of every shader's key).
- Ultra gives standard materials the sky reflection map in `material.onBeforeRender`, i.e. before their shader is first
  built (it used to be added a few seconds later, which built each one twice).
- To check: a real-time run (Playwright, headed Chrome, the artifact build) that wraps `WebGL2RenderingContext.prototype`
  `compileShader` / `linkProgram`, and compares `renderer.info.programs` (name + `cacheKey`) before and after an event.

Frame time: the High road reflection (a second drawing of the city, on whenever the road is wet and every night) is
drawn every other frame; the frames in between reuse it with the camera it was drawn with (`uTexMat`). The automatic
quality (`adaptResolution`) compares the frame's own work (`dyn.cpu`, measured in `src/systems/frame`) with the frame
time: when the computer, not the graphics chip, is the slow part, it first draws fewer things (details, reflection)
instead of lowering the resolution, which would only make the picture blurry.
