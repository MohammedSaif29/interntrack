import { describe, expect, it } from 'vitest';
import { daysUntil, describeDueDate, plural, timeAgo } from './format.js';

// 9 Dec 2026, 10:00 in the machine's local time zone.
const now = new Date(2026, 11, 9, 10, 0);

describe('daysUntil', () => {
  it('counts calendar days from today', () => {
    expect(daysUntil('2026-12-09T00:00:00.000Z', now)).toBe(0);
    expect(daysUntil('2026-12-10T00:00:00.000Z', now)).toBe(1);
    expect(daysUntil('2026-12-23T00:00:00.000Z', now)).toBe(14);
    expect(daysUntil('2026-12-07T00:00:00.000Z', now)).toBe(-2);
  });

  it('crosses month and year boundaries', () => {
    expect(daysUntil('2027-01-01T00:00:00.000Z', now)).toBe(23);
  });
});

describe('describeDueDate', () => {
  it.each([
    ['2026-12-09', 'Today'],
    ['2026-12-10', 'Tomorrow'],
    ['2026-12-08', 'Yesterday'],
    ['2026-12-12', 'In 3 days'],
    ['2026-12-05', '4 days ago'],
  ])('%s → %s', (date, expected) => {
    expect(describeDueDate(`${date}T00:00:00.000Z`, now)).toBe(expected);
  });

  it('shows a date when it is a week or more away', () => {
    expect(describeDueDate('2026-12-20T00:00:00.000Z', now)).toBe('20 Dec');
  });
});

describe('timeAgo', () => {
  it('uses the largest sensible unit', () => {
    expect(timeAgo(new Date(now.getTime() - 20_000).toISOString(), now)).toBe('just now');
    expect(timeAgo(new Date(now.getTime() - 5 * 60_000).toISOString(), now)).toBe('5 minutes ago');
    expect(timeAgo(new Date(now.getTime() - 26 * 3_600_000).toISOString(), now)).toBe('yesterday');
  });
});

describe('plural', () => {
  it('adds an s except for one', () => {
    expect(plural(1, 'application')).toBe('1 application');
    expect(plural(0, 'application')).toBe('0 applications');
    expect(plural(4, 'offer')).toBe('4 offers');
  });
});
