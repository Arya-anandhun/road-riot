// ---
/*@@JS_T@@*/
/* ===== group T: menu helpers. The button of the open panel lights up and the panel slides into view ===== */
{
  const SEC = { dailyBtn: 'dailySec', statsBtn: 'statsSec', setBtn: 'setSec', ctrlBtn: 'ctrlSec', slotsBtn: 'slots', propBtn: 'propSec' };
  const mark = () => { for (const b in SEC){ const el = $(b), sec = $(SEC[b]); if (el && sec) el.setAttribute('aria-pressed', sec.hidden ? 'false' : 'true'); } };
  for (const b in SEC) if ($(b)) $(b).addEventListener('click', () => setTimeout(() => { mark(); const sec = $(SEC[b]); if (sec && !sec.hidden) sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 0));
  mark();
}
