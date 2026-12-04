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
import * as settingsPanel from '../ui/settings-panel';
import * as tidyHud from '../features/tidy-hud';
import * as ultraShaders from '../render/ultra-shaders';
import * as drivingFeel from '../features/driving-feel';
import * as streetTraffic from '../features/street-traffic';
import * as roadHazards from '../features/road-hazards';
import * as surprises from '../features/surprises';
import * as career from '../features/career';
import * as bigMoments from '../features/big-moments';
import * as surfaces from '../render/surfaces';
import * as people from '../features/people';
import * as citySounds from '../features/city-sounds';
import * as settingsAdmin from '../ui/settings-admin';
import * as frame from '../systems/frame';
import * as hfxArtSound from '../features/hfx-art-sound';
import * as start from '../systems/start';

export const MODULES: RRModule[] = [
  settingsPanel,  // 415  group G: the Settings panel's labels (renderSettings; split out of 710 so 420-Q and 580-AF can wrap it)
  menuHelpers,    // 450  group T: menu helpers
  tidyHud,        // 590  group AG: a tidy HUD
  drivingFeel,    // 610  group AI: driving that feels real
  streetTraffic,  // 620  group AJ: Chennai street life in traffic
  roadHazards,    // 630  group AK: road hazards and landmarks
  surprises,      // 640  group AL: street surprises and Vroom Velu
  career,         // 650  group AM: career story mode and the mission board
  bigMoments,     // 660  group AN: big moments (set pieces)
  ultraShaders,   // 670  group AO: the Ultra shaders pack
  surfaces,       // 680  group AP: real-looking surfaces and distance haze
  people,         // 690  group AQ: people and city life
  citySounds,     // 700  group AR: a city you can hear
  settingsAdmin,  // 710  group G: settings, phone pausing, admin abuse
  frame,          // 720  the speedometer and the frame loop (frame, simFrame)
  hfxArtSound,    // 730  HFX: the generated art and sound
  start,          // 740  requestAnimationFrame(frame): the game starts
];

const booted = new Set<RRModule>();

/** runs the modules of one slot (called from the game IIFE; each module once) */
export function boot(slot: string): void {
  for (const m of MODULES) if (m.slot === slot && !booted.has(m)){ booted.add(m); m.init(); }
}

/** the distinct slots in boot order (read by the build) */
export function slots(): string[] { return [...new Set(MODULES.map(m => m.slot))]; }
