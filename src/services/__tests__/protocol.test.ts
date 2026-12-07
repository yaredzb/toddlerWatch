import { decodeBox, decodeEvent, decodeResult, decodeStatus, encodeCommand, parseJson } from '../sim/protocol';

const NOW = 1_800_000_000_000;

describe('gateway protocol', () => {
  it('builds a snapshot from a full status', () => {
    const snapshot = decodeStatus(
      {
        monitoring: 'active',
        child: { name: 'Mia', age_label: '2 yrs' },
        room: 'Playroom',
        tracking: { status: 'tracking', confidence: 0.9, location: 'Rug' },
        robot: { name: 'JetHexa', online: true, activity: 'following', battery: { level: 0.5, charging: true }, signal: 'fair', camera: 'ok' },
        camera: { state: 'live', frame_topic: '/cam/compressed', latency_ms: 41.6, tracking_box: { label: 'Mia', x: 0.1, y: 0.2, width: 0.3, height: 0.4 } },
      },
      NOW,
      null,
      [],
    );
    expect(snapshot).toMatchObject({
      heartbeatAt: NOW,
      child: { name: 'Mia', ageLabel: '2 yrs' },
      tracking: { status: 'tracking', since: NOW, confidence: 0.9, location: 'Rug' },
      robot: { activity: 'following', battery: { level: 0.5, charging: true }, signal: 'fair' },
      camera: { state: 'live', frameTopic: '/cam/compressed', latencyMs: 42, trackingBox: { kind: 'child' } },
    });
  });

  it('falls back to cautious values when fields are missing or invalid', () => {
    const snapshot = decodeStatus({ tracking: { status: 'nonsense' as never }, camera: {} }, NOW, null, []);
    expect(snapshot.tracking.status).toBe('lost');
    expect(snapshot.camera.state).toBe('unavailable');
    expect(snapshot.monitoring).toBe('active');
  });

  it('keeps the tracking start time while the status holds, and restarts it after a gap', () => {
    const first = decodeStatus({ tracking: { status: 'tracking' } }, NOW, null, []);
    const next = decodeStatus({ tracking: { status: 'tracking' } }, NOW + 1_000, first, []);
    expect(next.tracking.since).toBe(NOW);
    const afterGap = decodeStatus({ tracking: { status: 'tracking' } }, NOW + 60_000, next, []);
    expect(afterGap.tracking.since).toBe(NOW + 60_000);
  });

  it('rejects boxes outside the image or without size', () => {
    expect(decodeBox({ label: 'x', x: 0.1, y: 0.1, width: 0, height: 0.2 })).toBeUndefined();
    expect(decodeBox(null)).toBeUndefined();
    expect(decodeBox({ label: 'x', x: -1, y: 2, width: 0.5, height: 0.5 })).toMatchObject({ x: 0, y: 1 });
  });

  it('decodes events with an image and uses the app clock without a timestamp', () => {
    const event = decodeEvent({ id: 'e1', title: 'Cleaning spray within reach', severity: 'high', image_base64: 'abc' }, NOW);
    expect(event).toMatchObject({ id: 'e1', severity: 'high', category: 'hazard', occurredAt: NOW });
    expect(event?.snapshot?.source).toEqual({ uri: 'data:image/jpeg;base64,abc' });
    expect(event?.acknowledgedAt).toBeUndefined();
  });

  it('marks snapshots the caregiver asked for as already acknowledged', () => {
    expect(decodeEvent({ id: 's', title: 'Snapshot saved', category: 'snapshot' }, NOW)?.acknowledgedAt).toBe(NOW);
  });

  it('ignores malformed messages', () => {
    expect(parseJson({ data: 'not json' })).toBeUndefined();
    expect(parseJson({})).toBeUndefined();
    expect(decodeEvent({ title: 'no id' } as never, NOW)).toBeUndefined();
    expect(decodeResult({ status: 'confirmed' })).toBeUndefined();
  });

  it('treats any reply other than confirmed as a failure with a reason', () => {
    expect(decodeResult({ id: 'c', status: 'confirmed' })).toEqual({ id: 'c', status: 'confirmed' });
    expect(decodeResult({ id: 'c', status: 'failed' })).toMatchObject({ status: 'failed', reason: expect.any(String) });
  });

  it('encodes commands in snake_case', () => {
    expect(encodeCommand('1', { type: 'acknowledge', eventId: 'e' })).toEqual({ id: '1', type: 'acknowledge', event_id: 'e' });
    expect(encodeCommand('2', { type: 'move', direction: 'turn_left' })).toEqual({ id: '2', type: 'move', direction: 'turn_left' });
    expect(encodeCommand('3', { type: 'emergency_stop' })).toEqual({ id: '3', type: 'emergency_stop' });
  });
});
