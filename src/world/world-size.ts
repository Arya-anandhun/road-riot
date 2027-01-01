// How big the world is, in metres: everything that flies or sails turns back at this edge. North is -z, east is +x.
export const WORLD = { cx: 2500, hx: 16000, hz: 14000 } as const;   // the middle (x), and how far it goes from there to the sides and to the north and south
/** is this point past the edge? inside: turn back this many metres earlier */
export const pastEdge = (x: number, z: number, inside = 0): boolean => Math.abs(x - WORLD.cx) > WORLD.hx - inside || Math.abs(z) > WORLD.hz - inside;
export const keepX = (x: number): number => Math.max(WORLD.cx - WORLD.hx, Math.min(WORLD.cx + WORLD.hx, x));
export const keepZ = (z: number): number => Math.max(-WORLD.hz, Math.min(WORLD.hz, z));
