// World extension points: new areas plug their land, ground height, surfaces, buildings, collisions, map drawing,
// teleport spots and "press F" actions in here instead of editing the code that asks. Every list is checked in the
// order entries were added (load order), and the first answer that is not undefined/false usually wins.
// The legacy names (LAND_TESTS, GROUND_FNS, …) are these very arrays/objects.
import type { Car } from './types';

/** a ground surface (src/legacy/090-physics.js: SURF.road, SURF.grass, …) */
export interface Surface { mu: number; roll: number; name: string; [k: string]: unknown }
/** a world-map / minimap drawer; the arguments are the legacy canvas helpers */
export interface MapDrawer {
  world?(g: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number, k?: number, label?: (...a: any[]) => void): void;
  mini?(mm: CanvasRenderingContext2D, s: number, f: (x: number, z: number) => [number, number] | any): void;
}
export interface Spot { x: number; z: number; h?: number; area?: string; [k: string]: unknown }
export interface Area { name: string; x: number; z: number; r: number; [k: string]: unknown }
/** what "press F" does here: shown as a prompt, `go` runs on the key */
export interface Mark { label: string; go: () => void; [k: string]: unknown }
/** teleport target: [x, z, heading] */
export type TPSpot = [x: number, z: number, h: number];

/** (x, z) => true if this is land */
export const LAND_TESTS: Array<(x: number, z: number) => boolean | undefined> = [];
/** (x, z, y) => ground height there, or undefined */
export const GROUND_FNS: Array<(x: number, z: number, y?: number) => number | undefined> = [];
/** (x, z) => a SURF entry, or undefined */
export const SURF_FNS: Array<(x: number, z: number) => Surface | undefined> = [];
/** (x, z, y) => true if inside a building */
export const BUILD_TESTS: Array<(x: number, z: number, y?: number) => boolean | undefined> = [];
/** (car, r) => wall-hit strength (call collideBox(c, B, r) on your own nearby boxes) */
export const COLLIDE_FNS: Array<(car: Car, r: number) => number | undefined | void> = [];
/** (x, z) => true if the ground there is not flat (flyovers, piers): cars there ask groundAt for the height */
export const RAISED_TESTS: Array<(x: number, z: number) => boolean | undefined> = [];
/** [x0, z0, x1, z1]: where GROUND_FNS give real heights, so cars, slopes and the camera follow the ground there */
export const GROUND_BOXES: Array<[number, number, number, number]> = [];
/** world map / minimap drawers */
export const MAP_DRAWERS: MapDrawer[] = [];
/** places on roads in new areas, for missions and events */
export const EXTRA_SPOTS: Spot[] = [];
/** named areas (the HUD's place name, the map) */
export const AREAS: Area[] = [];
/** () => true if it put the player back on a road itself (R key) */
export const RESET_FNS: Array<() => boolean | undefined | void> = [];
/** (speed, focus) => a Mark if there is something to do here (press F), else null */
export const MARK_FINDERS: Array<(speed: number, f: { x: number; z: number }) => Mark | null | undefined | false> = [];
/** teleport spots by name (admin `tp`, the map): filled by the city, islands, airport, hills… */
export const TP: Record<string, TPSpot> = {};

/** all of them by name (for tools and tests) */
export const registries = { LAND_TESTS, GROUND_FNS, SURF_FNS, BUILD_TESTS, COLLIDE_FNS, RAISED_TESTS, GROUND_BOXES, MAP_DRAWERS, EXTRA_SPOTS, AREAS, RESET_FNS, MARK_FINDERS, TP };
