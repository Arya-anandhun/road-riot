// @ts-nocheck — what the space features share
import { game } from '@core';

/** everything the space files give each other: SX.ship (what you fly), SX.fx (sparks, bolts), SX.job, SX.pirates, SX.panel… (also at game.sx for the older space code) */
export const SX = { ship: null, job: null, race: null, pirates: [], rocks: [], secrets: [], ticks: [], docked: [], hudT: 0 };
/** the space part of the save (older saves only have crystals, comets, jobs and raceBest) */
export function sv(){
  const s = game.save.space || (game.save.space = { crystals: 0, comets: 0, jobs: 0, raceBest: 0 });
  s.own = s.own || {}; s.up = s.up || {}; s.col = s.col || {}; s.ore = s.ore || {}; s.found = s.found || {}; s.best = s.best || {}; return s;
}
