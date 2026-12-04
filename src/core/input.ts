// What the player is pressing. The key handlers live in src/legacy/160-input-audio.js (keyboard, pad, touch); every
// system reads these two objects.
//   keys: actions by name, e.g. keys.gas, keys.brake, keys.left, keys.right, keys.hand, keys.nos (true while held)
//   raw:  physical keys by KeyboardEvent.code, e.g. raw.KeyW, raw.Space (true while held)

/** held actions (gas, brake, left, right, hand, nos, …) */
export const keys: Record<string, any> = {};
/** held physical keys by KeyboardEvent.code */
export const raw: Record<string, any> = {};
