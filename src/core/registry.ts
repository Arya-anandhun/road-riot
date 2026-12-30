// World extension points: new areas plug their land, ground height, surfaces, buildings, collisions, map drawing,
// teleport spots and "press F" actions in here instead of editing the code that asks. Every list is checked in the
// order entries were added (load order), and the first answer that is not undefined/false usually wins.
// The legacy names (LAND_TESTS, GROUND_FNS, …) are these very arrays/objects.
import type { Car } from './types';

/** a ground surface (src/legacy/090-physics.js: SURF.road, SURF.grass, …) */
export interface Surface { mu: number; roll: number; name: string; [k: string]: unknown }
/** which filter button on the world map switches a thing on and off */
export type MapKind = 'fun' | 'shop' | 'air' | 'crew' | 'job' | 'secret';
/** one place on the world map: a round sign, a name and a card. The map lays out all names together, so they never overlap */
export interface MapPlace {
  id: string; x: number; z: number; name: string;
  /** which filter it belongs to; none = always there (areas) */
  kind?: MapKind;
  /** sign (GLYPH in src/world/islands-planes/map-icons.ts) and its colour; no sign = an area name */
  ic?: string; col?: string;
  /** what it is, for the card */
  what?: string;
  /** importance: who gets the space when there is not enough (0 to 100) */
  imp?: number;
  /** the name on the map, when it is shorter than `name`; '' = none */
  lab?: string;
  /** smallest zoom (pixels per metre) for the sign and for the name */
  k0?: number; lk?: number;
  /** areas: hidden from this zoom on, text size, and the radius (metres) the name stays out of */
  k1?: number; size?: number; r?: number;
  /** with r: try the middle of the area first */
  mid?: boolean;
  /** what setWaypoint gets, when it is not simply { x, z, name } */
  way?: unknown;
}
/** what the world map's painter hands to land(): see src/world/islands-planes/map-ground.ts */
export interface MapTools { [k: string]: any }
/** a world-map / minimap drawer; X and Z turn metres into pixels, k is pixels per metre */
export interface MapDrawer {
  /** the ground itself: painted into a picture once (and again only after you zoomed), never every frame */
  land?(g: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number, k: number, T: MapTools): void;
  /** signs and names; asked again a few times a second while the map is open */
  places?(add: (p: MapPlace) => void): void;
  /** things that move or pulse: every frame while the map is open. label(text, x, y, size, colour) joins the shared name layout; on(kind) = is that filter on? */
  world?(g: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number, k?: number, label?: (...a: any[]) => void, on?: (kind: MapKind) => boolean): void;
  /** a tap on bare ground: return what setWaypoint should get, or nothing for "the exact spot" */
  tap?(x: number, z: number, k: number): any;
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
