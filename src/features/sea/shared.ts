// @ts-nocheck — what the sea features share: boats, docks, spots, the save data
import { game } from '@core';

/** docks, solid things in the water ({x, z, r}), stunt ramps, extra "press F" spots on foot, things that run while you drive a boat */
export const SEA = { docks: [], solids: [], ramps: [], footSpots: [], onBoat: [], boat: null, cur: null, race: null, promptText: '' };
/** the sea part of the save game (boats you own, fish, treasure) */
export const sv = () => game.save.sea || (game.save.sea = {});
