import type { CareEvent, MonitoringSnapshot } from './types';

/**
 * The single headline the app shows about the playroom.
 *
 * Deliberately has no "safe" state. The best the system can claim is that it is
 * watching with fresh data. Anything less certain is surfaced as such.
 */
export type SupervisionKind = 'connecting' | 'unavailable' | 'paused' | 'attention' | 'uncertain' | 'watching';

export type SupervisionStatus =
  | { kind: 'connecting' }
  | { kind: 'unavailable'; reason: 'stale' | 'robot_offline'; lastHeartbeatAt: number }
  | { kind: 'paused' }
  | { kind: 'attention'; event: CareEvent }
  | { kind: 'uncertain'; reason: 'tracking_lost' | 'searching' | 'camera_unavailable'; since: number }
  | { kind: 'watching'; since: number };

/** Gateway heartbeats arrive every few seconds; beyond this the data is not trusted. */
export const STALE_AFTER_MS = 15_000;

/** Unacknowledged alerts older than this no longer drive the headline. */
export const ATTENTION_WINDOW_MS = 30 * 60_000;

export function isStale(snapshot: MonitoringSnapshot, now: number): boolean {
  return now - snapshot.heartbeatAt > STALE_AFTER_MS;
}

export function needsAttention(event: CareEvent, now: number): boolean {
  return (
    !event.acknowledgedAt &&
    (event.severity === 'high' || event.severity === 'medium') &&
    now - event.occurredAt <= ATTENTION_WINDOW_MS
  );
}

/** Most severe, then most recent, unacknowledged alert inside the attention window. */
export function activeAlert(events: CareEvent[], now: number): CareEvent | undefined {
  const rank = { high: 0, medium: 1, low: 2, info: 3 } as const;
  return events
    .filter((e) => needsAttention(e, now))
    .sort((a, b) => rank[a.severity] - rank[b.severity] || b.occurredAt - a.occurredAt)[0];
}

export function deriveSupervision(snapshot: MonitoringSnapshot | null, now: number): SupervisionStatus {
  if (!snapshot) return { kind: 'connecting' };

  // Order matters: unreliable data overrides everything it reports.
  if (isStale(snapshot, now)) {
    return { kind: 'unavailable', reason: 'stale', lastHeartbeatAt: snapshot.heartbeatAt };
  }
  if (!snapshot.robot.online) {
    return { kind: 'unavailable', reason: 'robot_offline', lastHeartbeatAt: snapshot.heartbeatAt };
  }

  // An unread hazard still matters while monitoring is paused.
  const alert = activeAlert(snapshot.events, now);
  if (alert) return { kind: 'attention', event: alert };

  if (snapshot.monitoring === 'paused') return { kind: 'paused' };

  if (snapshot.camera.state === 'unavailable') {
    return { kind: 'uncertain', reason: 'camera_unavailable', since: snapshot.heartbeatAt };
  }
  if (snapshot.tracking.status === 'lost') {
    return { kind: 'uncertain', reason: 'tracking_lost', since: snapshot.tracking.since };
  }
  if (snapshot.tracking.status === 'searching') {
    return { kind: 'uncertain', reason: 'searching', since: snapshot.tracking.since };
  }

  return { kind: 'watching', since: snapshot.tracking.since };
}

/** Commands need a fresh, online connection. Stop is still attempted regardless. */
export function canSendCommands(snapshot: MonitoringSnapshot | null, now: number): boolean {
  return Boolean(snapshot && snapshot.robot.online && !isStale(snapshot, now));
}
