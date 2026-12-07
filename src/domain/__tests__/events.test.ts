import { buildEvents } from '../../mocks/fixtures';
import { confidenceBand, groupByDay, unacknowledgedCount } from '../events';

const NOW = new Date('2026-12-07T10:30:00').getTime();

describe('groupByDay', () => {
  it('groups by calendar day with the newest day and event first', () => {
    const groups = groupByDay(buildEvents(NOW));
    expect(groups).toHaveLength(2);
    expect(groups[0].dayStart).toBeGreaterThan(groups[1].dayStart);
    const times = groups[0].events.map((e) => e.occurredAt);
    expect([...times].sort((a, b) => b - a)).toEqual(times);
  });

  it('returns no groups for an empty list', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('unacknowledgedCount', () => {
  it('counts open alerts but not information events', () => {
    // Fixtures: one open high-risk alert, one open info event.
    expect(unacknowledgedCount(buildEvents(NOW))).toBe(1);
  });
});

describe('confidenceBand', () => {
  it.each([
    [0.95, 'high'],
    [0.8, 'high'],
    [0.6, 'moderate'],
    [0.3, 'low'],
  ])('maps %p to %p', (value, band) => {
    expect(confidenceBand(value)).toBe(band);
  });
});
