import { buildBaseSnapshot } from '../../mocks/fixtures';
import { ATTENTION_WINDOW_MS, STALE_AFTER_MS, activeAlert, canSendCommands, deriveSupervision } from '../supervision';
import type { MonitoringSnapshot } from '../types';

const NOW = new Date('2026-12-07T10:30:00').getTime();

function calm(overrides: Partial<MonitoringSnapshot> = {}): MonitoringSnapshot {
  const base = buildBaseSnapshot(NOW);
  return {
    ...base,
    events: base.events.map((e) => ({ ...e, acknowledgedAt: e.acknowledgedAt ?? NOW })),
    ...overrides,
  };
}

describe('deriveSupervision', () => {
  it('reports connecting before any data arrives', () => {
    expect(deriveSupervision(null, NOW).kind).toBe('connecting');
  });

  it('reports watching when tracking with fresh data and no open alerts', () => {
    expect(deriveSupervision(calm(), NOW).kind).toBe('watching');
  });

  it('never reports watching once the heartbeat is stale', () => {
    const status = deriveSupervision(calm({ heartbeatAt: NOW - STALE_AFTER_MS - 1 }), NOW);
    expect(status).toMatchObject({ kind: 'unavailable', reason: 'stale' });
  });

  it('treats stale data as unavailable even when it contains an alert', () => {
    const snapshot = { ...buildBaseSnapshot(NOW), heartbeatAt: NOW - 5 * 60_000 };
    expect(deriveSupervision(snapshot, NOW).kind).toBe('unavailable');
  });

  it('reports unavailable when the robot is offline', () => {
    const s = calm();
    expect(deriveSupervision({ ...s, robot: { ...s.robot, online: false } }, NOW)).toMatchObject({
      kind: 'unavailable',
      reason: 'robot_offline',
    });
  });

  it('raises attention for an unacknowledged high-risk alert', () => {
    const status = deriveSupervision(buildBaseSnapshot(NOW), NOW);
    expect(status.kind).toBe('attention');
    if (status.kind === 'attention') expect(status.event.severity).toBe('high');
  });

  it('keeps an open alert visible while monitoring is paused', () => {
    const snapshot = { ...buildBaseSnapshot(NOW), monitoring: 'paused' as const };
    expect(deriveSupervision(snapshot, NOW).kind).toBe('attention');
  });

  it('reports paused when nothing is open', () => {
    expect(deriveSupervision(calm({ monitoring: 'paused' }), NOW).kind).toBe('paused');
  });

  it('reports uncertain when tracking is lost', () => {
    const status = deriveSupervision(calm({ tracking: { status: 'lost', since: NOW - 40_000 } }), NOW);
    expect(status).toMatchObject({ kind: 'uncertain', reason: 'tracking_lost' });
  });

  it('reports uncertain when the camera is down', () => {
    expect(deriveSupervision(calm({ camera: { state: 'unavailable' } }), NOW)).toMatchObject({
      kind: 'uncertain',
      reason: 'camera_unavailable',
    });
  });
});

describe('activeAlert', () => {
  const events = buildBaseSnapshot(NOW).events;

  it('ignores alerts outside the attention window', () => {
    const old = events.map((e) => ({ ...e, occurredAt: NOW - ATTENTION_WINDOW_MS - 1 }));
    expect(activeAlert(old, NOW)).toBeUndefined();
  });

  it('ignores low and info severity', () => {
    const minor = events.map((e) => ({ ...e, severity: 'low' as const, acknowledgedAt: undefined }));
    expect(activeAlert(minor, NOW)).toBeUndefined();
  });

  it('prefers higher severity over recency', () => {
    const medium = { ...events[0], id: 'm', severity: 'medium' as const, occurredAt: NOW - 1000 };
    const high = { ...events[0], id: 'h', severity: 'high' as const, occurredAt: NOW - 60_000 };
    expect(activeAlert([medium, high], NOW)?.id).toBe('h');
  });
});

describe('canSendCommands', () => {
  it('requires an online robot and fresh data', () => {
    expect(canSendCommands(calm(), NOW)).toBe(true);
    expect(canSendCommands(null, NOW)).toBe(false);
    expect(canSendCommands(calm({ heartbeatAt: NOW - STALE_AFTER_MS - 1 }), NOW)).toBe(false);
  });
});
