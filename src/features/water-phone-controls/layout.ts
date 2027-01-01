// Where each phone button sits by default: [side, from that side to its middle, from the bottom to its middle, size] in px,
// for a phone that is 390 px on its short side (fit() makes it a little bigger or smaller for other phones).
// tests/unit/phone-layout.test.ts checks that no two buttons that show together touch each other.
export type Spot = [side: string, x: number, y: number, size: number];
export const AF_DEF: Record<'land' | 'port', Record<string, Spot>> = {
  land: { left: ['l', 62, 74, 100], right: ['l', 170, 74, 100], wheel: ['l', 118, 100, 176], horn: ['l', 50, 166, 56], zap: ['l', 120, 172, 56], down: ['l', 264, 52, 62], up: ['l', 264, 124, 62],
    gas: ['r', 66, 76, 108], brake: ['r', 172, 52, 82], hand: ['r', 164, 140, 70], nos: ['r', 74, 178, 74], use: ['r', 244, 108, 64], jgun: ['r', 156, 220, 72], jmis: ['r', 240, 186, 64], jflr: ['r', 244, 108, 64], jgear: ['l', 120, 172, 56], lock: ['l', 50, 166, 56], hyper: ['l', 120, 172, 56] },
  port: { left: ['l', 56, 84, 92], right: ['l', 154, 84, 92], wheel: ['l', 104, 112, 176], horn: ['l', 50, 178, 56], zap: ['l', 122, 180, 56], down: ['l', 50, 180, 60], up: ['l', 122, 180, 60],
    gas: ['r', 58, 86, 100], brake: ['r', 149, 64, 72], hand: ['r', 146, 150, 68], nos: ['r', 58, 184, 70], use: ['l', 190, 197, 60], jgun: ['r', 140, 233, 66], jmis: ['l', 190, 271, 60], jflr: ['l', 190, 197, 60], jgear: ['l', 122, 250, 54], lock: ['l', 50, 250, 54], hyper: ['l', 122, 250, 54] } };
/** how much bigger or smaller than the 390 px phone: small phones get what fits, tablets a little more */
export const fit = (w: number, h: number): number => Math.min(1.25, Math.max(0.84, Math.min(w, h) / 390));
