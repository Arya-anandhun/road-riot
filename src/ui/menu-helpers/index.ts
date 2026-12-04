// Group T: menu helpers. The button of the open panel lights up (aria-pressed) and the panel slides into view.
import { $ } from '@core';

/** boots exactly where src/legacy/450-T-menu-helpers.js used to run (src/modules/index.ts) */
export const slot = '450-T-menu-helpers';

/** menu button id → the panel it opens */
const SEC: Record<string, string> = { dailyBtn: 'dailySec', statsBtn: 'statsSec', setBtn: 'setSec', ctrlBtn: 'ctrlSec', slotsBtn: 'slots', propBtn: 'propSec' };

export function init(): void {
  const mark = () => {
    for (const b in SEC){ const el = $(b), sec = $(SEC[b]); if (el && sec) el.setAttribute('aria-pressed', sec.hidden ? 'false' : 'true'); }
  };
  for (const b in SEC) if ($(b)) $(b).addEventListener('click', () => setTimeout(() => {
    mark();
    const sec = $(SEC[b]);
    if (sec && !sec.hidden) sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, 0));
  mark();
}
