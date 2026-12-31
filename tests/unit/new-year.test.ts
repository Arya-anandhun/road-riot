import { describe, expect, it } from 'vitest';
import { clockText, newYear } from '../../src/features/new-year/time';

const ist = (s: string) => Date.parse(s + '+05:30');
describe('New Year clock (Chennai time)', () => {
  it('counts to midnight in Chennai, not in UTC', () => {
    expect(newYear(ist('2026-12-31T23:59:50'))).toEqual({ year: 2027, left: 10000, phase: 'soon' });
    expect(newYear(ist('2026-12-31T12:00:00')).left).toBe(12 * 3600e3);
    expect(newYear(Date.parse('2026-12-31T18:29:59.999Z'))).toEqual({ year: 2027, left: 1, phase: 'soon' });
  });
  it('is a party for the whole of 1 January, then off until the last week of the year', () => {
    expect(newYear(ist('2027-01-01T00:00:00'))).toEqual({ year: 2027, left: 0, phase: 'party' });
    expect(newYear(ist('2027-01-01T23:59:59')).phase).toBe('party');
    expect(newYear(ist('2027-01-02T00:00:00'))).toMatchObject({ year: 2028, phase: 'off' });
    expect(newYear(ist('2027-12-24T23:59:59')).phase).toBe('off');
    expect(newYear(ist('2027-12-25T00:00:00')).phase).toBe('soon');
  });
  it('writes days, hours, minutes and seconds', () => {
    expect(clockText(1)).toBe('00:00:01'); expect(clockText(10000)).toBe('00:00:10'); expect(clockText(3723e3)).toBe('01:02:03');
    expect(clockText(864e5)).toBe('1 day 00:00:00'); expect(clockText(3 * 864e5 + 5000)).toBe('3 days 00:00:05');
  });
});
