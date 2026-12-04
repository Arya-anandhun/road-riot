// The real modules (refactor Step 4), in boot order. tools/core-bundle.mjs bundles this file as RR_MODULES (right after
// the core, inside the game IIFE) and tools/rr-assemble.mjs puts `RR_MODULES.boot('<slot>');` between the legacy files
// where each slot sorts by name, so every converted chunk runs exactly where its legacy file ran (same load order, same
// numbers from the shared city `rand`). See docs/ARCHITECTURE.md › "Converting a legacy chunk into a module".
//
// A module is a file (usually src/<area>/<name>/index.ts) exporting:
//   slot   where it boots: the name of the legacy file it replaced (without .js), or any NNN-name that sorts into place
//   init() does the work: reads legacy names from L, registers hooks / wraps, builds its meshes and DOM
// Its top level only declares (functions, constants, types): the build runs it in a sandbox to read the slots.
// Modules with the same slot boot in the order they are listed here.
export interface RRModule { slot: string; init(): void }

import * as menuHelpers from '../ui/menu-helpers';
import * as festivalsTraffic from '../features/festivals-traffic';
import * as airport from '../features/airport';
import * as hillStation from '../features/hill-station';
import * as portLorries from '../features/port-lorries';
import * as waterPhoneControls from '../features/water-phone-controls';
import * as tidyHud from '../features/tidy-hud';
import * as raceStartPolice from '../systems/race-start-police';
import * as ultraShaders from '../render/ultra-shaders';
import * as citySounds from '../features/city-sounds';
import * as frame from '../systems/frame';
import * as start from '../systems/start';

export const MODULES: RRModule[] = [
  menuHelpers,    // 450  group T: menu helpers
  festivalsTraffic, // 540  group AB: festival nights + traffic
  airport,        // 550  group AC: airport + helicopters
  hillStation,    // 560  group AD: Mukil hills + toy train
  portLorries,    // 570  group AE: container port + lorry jobs
  waterPhoneControls, // 580  group AF: lakes + phone controls
  tidyHud,        // 590  group AG: a tidy HUD
  raceStartPolice, // 600  group AH: fair race starts + police difficulty
  ultraShaders,   // 670  group AO: the Ultra shaders pack
  citySounds,     // 700  group AR: a city you can hear
  frame,          // 720  the speedometer and the frame loop (frame, simFrame)
  start,          // 740  requestAnimationFrame(frame): the game starts
];

const booted = new Set<RRModule>();

/** runs the modules of one slot (called from the game IIFE; each module once) */
export function boot(slot: string): void {
  for (const m of MODULES) if (m.slot === slot && !booted.has(m)){ booted.add(m); m.init(); }
}

/** the distinct slots in boot order (read by the build) */
export function slots(): string[] { return [...new Set(MODULES.map(m => m.slot))]; }
