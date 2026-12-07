import type { CareEvent, EventCategory, Severity } from './types';
import { startOfDay } from '../utils/time';

export type EventGroup = { dayStart: number; events: CareEvent[] };

export function sortNewestFirst(events: CareEvent[]): CareEvent[] {
  return [...events].sort((a, b) => b.occurredAt - a.occurredAt);
}

/** Groups events by local calendar day, newest day first. */
export function groupByDay(events: CareEvent[]): EventGroup[] {
  const groups = new Map<number, CareEvent[]>();
  for (const event of sortNewestFirst(events)) {
    const key = startOfDay(event.occurredAt);
    const list = groups.get(key);
    if (list) list.push(event);
    else groups.set(key, [event]);
  }
  return Array.from(groups, ([dayStart, list]) => ({ dayStart, events: list }));
}

export function unacknowledgedCount(events: CareEvent[]): number {
  return events.filter((e) => !e.acknowledgedAt && e.severity !== 'info').length;
}

export const severityLabel: Record<Severity, string> = {
  high: 'High risk',
  medium: 'Medium risk',
  low: 'Low risk',
  info: 'Information',
};

export const categoryLabel: Record<EventCategory, string> = {
  hazard: 'Hazard',
  risky_action: 'Risky action',
  tracking: 'Tracking',
  robot: 'Robot',
  snapshot: 'Snapshot',
};

export type ConfidenceBand = 'high' | 'moderate' | 'low';

/** Plain-language confidence so caregivers are not left to interpret raw scores. */
export function confidenceBand(confidence: number): ConfidenceBand {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.55) return 'moderate';
  return 'low';
}

/** Newest event the system raised, ignoring snapshots the caregiver saved. */
export function latestSystemEvent(events: CareEvent[]): CareEvent | undefined {
  return sortNewestFirst(events).find((e) => e.category !== 'snapshot');
}
