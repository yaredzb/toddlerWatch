import { formatAgo, formatDayLabel, formatDuration, startOfDay } from '../time';

const NOW = new Date('2026-12-07T10:30:00').getTime();

describe('formatAgo', () => {
  it.each([
    [2_000, 'just now'],
    [45_000, '45 s ago'],
    [12 * 60_000, '12 min ago'],
    [3 * 3_600_000, '3 h ago'],
  ])('formats %p ms ago as %p', (diff, label) => {
    expect(formatAgo(NOW - diff, NOW)).toBe(label);
  });

  it('never shows negative times for timestamps in the future', () => {
    expect(formatAgo(NOW + 10_000, NOW)).toBe('just now');
  });
});

describe('formatDuration', () => {
  it('rounds to the largest whole unit', () => {
    expect(formatDuration(40_000)).toBe('40 s');
    expect(formatDuration(6 * 60_000 + 10_000)).toBe('6 min');
    expect(formatDuration(2 * 3_600_000)).toBe('2 h');
  });
});

describe('formatDayLabel', () => {
  it('names today and yesterday', () => {
    expect(formatDayLabel(startOfDay(NOW), NOW)).toBe('Today');
    expect(formatDayLabel(startOfDay(NOW - 86_400_000), NOW)).toBe('Yesterday');
  });
});
