// The New Year clock's sums, with no page or game in them (unit-tested). Everything is Chennai time (UTC + 5:30), like the
// rest of the game's clock, so everybody counts down to the same moment.
const IST = 5.5 * 3600e3, SEC = 1000, DAY = 864e5;

export interface NewYear {
  /** the year the clock is about: the coming one before midnight, the new one on 1 January */
  year: number;
  /** milliseconds to midnight; 0 on 1 January */
  left: number;
  /** soon: the last week · party: 1 January · off: the rest of the year */
  phase: 'off' | 'soon' | 'party';
}

export function newYear(now: number): NewYear {
  const d = new Date(now + IST), y = d.getUTCFullYear();
  if (d.getUTCMonth() === 0 && d.getUTCDate() === 1) return { year: y, left: 0, phase: 'party' };
  const left = Date.UTC(y + 1, 0, 1) - IST - now;
  return { year: y + 1, left, phase: left <= 7 * DAY ? 'soon' : 'off' };
}

/** "3 days 04:05:06", "1 day 04:05:06" or "04:05:06"; it shows 00:00:01 until the very last moment */
export function clockText(left: number): string {
  const s = Math.max(0, Math.ceil(left / SEC)), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, '0');
  return (d ? d + (d === 1 ? ' day ' : ' days ') : '') + p(Math.floor(s % 86400 / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
}
