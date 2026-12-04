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

export const MODULES: RRModule[] = [
  menuHelpers,    // 450  group T: menu helpers
];

const booted = new Set<RRModule>();

/** runs the modules of one slot (called from the game IIFE; each module once) */
export function boot(slot: string): void {
  for (const m of MODULES) if (m.slot === slot && !booted.has(m)){ booted.add(m); m.init(); }
}

/** the distinct slots in boot order (read by the build) */
export function slots(): string[] { return [...new Set(MODULES.map(m => m.slot))]; }
