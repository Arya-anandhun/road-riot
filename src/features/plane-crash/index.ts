// Plane damage and big crashes, for the jets and the airliners.
// For now only a simple stand-in with the agreed names: a hit is a big crash, no parts break. Nothing calls it yet.
import { L as LG, provide } from '@core';

/** after the airliner (739-d) and before the game starts (740) */
export const slot = '739-e-plane-crash';

/** how damage changes the handling: multiply by the first six, add the pulls (radians a second) */
export interface PlaneFactors { thrust: number; drag: number; stall: number; roll: number; turn: number; brake: number; rollPull: number; pitchPull: number; yawPull: number }
export interface PlaneCrash {
  /** after moving, before placing the model: finds and handles hits */ check(pl: any, dt: number): '' | 'bump' | 'hit' | 'big';
  /** at touchdown; vy is negative */ touch(pl: any, vy: number, r: number, p: number): 'ok' | 'hard' | 'big';
  /** the handling; always the same object, so read it straight away */ f(pl: any): PlaneFactors;
  /** the big crash. It does not bring the plane back: its owner counts pl.crash down and does that */ big(pl: any, why: 'hit' | 'land' | 'water' | 'scrape'): void;
  /** clear all damage, show the clean model */ reset(pl: any): void;
  /** true during the crash */ readonly busy: boolean;
}
declare module '../../core/legacy-api' { interface ModuleApi { /** plane damage and big crashes */ planeCrash: PlaneCrash } }

export function init(): void {
  const F: PlaneFactors = { thrust: 1, drag: 1, stall: 1, roll: 1, turn: 1, brake: 1, rollPull: 0, pitchPull: 0, yawPull: 0 }; let last: any = null;
  const solid = (x: number, z: number, y: number) => { if (LG.inBuilding(x, z, y)) return true; for (const B of LG.islandBoxes) if (y < B.h && x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) return true; return false; };
  const planeCrash: PlaneCrash = {
    check(pl){ if (pl.crash > 0) return ''; const n = pl.acKind === 'liner' ? 14 : 7, c = Math.cos(pl.p) * n;   // its middle and its nose
      if (!solid(pl.x, pl.z, pl.y) && !solid(pl.x + Math.sin(pl.h) * c, pl.z + Math.cos(pl.h) * c, pl.y + Math.sin(pl.p) * n)) return ''; planeCrash.big(pl, 'hit'); return 'big'; },
    touch: (pl, vy, r) => vy < -12 || Math.abs(r) > 0.4 ? 'big' : 'ok',
    f: () => F,
    big(pl){ if (pl.crash > 0) return; last = pl; pl.crash = 2.2; pl.v = 0; pl.mesh.visible = false; LG.banner('CRASH!', '', 'var(--pink)'); },
    reset(pl){ pl.dmg = null; pl.mesh.visible = true; if (last === pl) last = null; },
    get busy(){ return !!last && last.crash > 0; },
  };
  provide({ planeCrash });
}
