// @ts-nocheck — converted from src/legacy/740-start.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L } from '@core';

/** boots exactly where src/legacy/740-start.js used to run (src/modules/index.ts) */
export const slot = '740-start';

export function init(): void {
  requestAnimationFrame(L.frame);
}
