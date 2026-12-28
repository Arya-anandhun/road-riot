// Police cars and fighter jets come after a plane you took. The fighters never shoot.
// For now only a stand-in with the agreed names: it does nothing.
import { provide } from '@core';

/** after the plane crashes (739-e) and before the game starts (740) */
export const slot = '739-f-plane-chase';

export interface Fighter { m: any; x: number; y: number; z: number; h: number; p: number; r: number; v: number; st: string }
export interface PlaneChase {
  /** from taking a plane until the stars are gone */ readonly active: boolean;
  /** the plane they are after, or null */ readonly pl: any;
  readonly fighters: Fighter[];
  /** begin, or go up to at least this many stars */ start(pl: any, stars: number): void;
  clear(why: 'escaped' | 'busted' | 'crash' | 'start' | 'admin'): void;
  /** is this point within d metres of the plane's body? */ nearPlane(x: number, z: number, d: number): boolean;
}
declare module '../../core/legacy-api' { interface ModuleApi { /** the chase after a plane you took */ planeChase: PlaneChase } }

export function init(): void {
  const planeChase: PlaneChase = { active: false, pl: null, fighters: [], start(){}, clear(){}, nearPlane: () => false };
  provide({ planeChase });
}
