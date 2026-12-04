// Lifetime stats (escapes, wins, jumps, distance, …), kept in the save (game.save.stats) so they follow the account and
// the save slot. Legacy name `ST`: reading a stat that was never set gives 0; writing creates it.
//   ST.escapes++; ST.bestChase = Math.max(ST.bestChase, t);
import { game } from './state';

const statsObj = (): Record<string, any> => (game.save.stats || (game.save.stats = {}));

export const ST: Record<string, number> = new Proxy({} as Record<string, number>, {
  get: (_, k) => +(statsObj()[k as string]) || 0,
  set: (_, k, v) => { statsObj()[k as string] = v; return true; },
});
