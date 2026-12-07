import { MockBackend } from '../mock/MockBackend';
import type { MonitoringSnapshot } from '../../domain/types';

jest.useFakeTimers();

function latest(backend: MockBackend) {
  let snapshot: MonitoringSnapshot | null = null;
  const unsubscribe = backend.subscribe((s) => {
    snapshot = s;
  });
  return { get: () => snapshot, unsubscribe };
}

describe('MockBackend', () => {
  it('emits a first snapshot after the scenario delay, then heartbeats', () => {
    const backend = new MockBackend();
    const sub = latest(backend);
    expect(sub.get()).toBeNull();
    jest.advanceTimersByTime(700);
    const first = sub.get()!.heartbeatAt;
    jest.advanceTimersByTime(2_000);
    expect(sub.get()!.heartbeatAt).toBeGreaterThanOrEqual(first);
    sub.unsubscribe();
  });

  it('acknowledges an event when commands succeed', async () => {
    const backend = new MockBackend();
    const sub = latest(backend);
    jest.advanceTimersByTime(700);
    const pending = backend.acknowledge('evt-cleaner');
    jest.advanceTimersByTime(700);
    await expect(pending).resolves.toEqual({ status: 'confirmed' });
    expect(sub.get()!.events.find((e) => e.id === 'evt-cleaner')?.acknowledgedAt).toBeDefined();
    sub.unsubscribe();
  });

  it('reports stop as unconfirmed when the robot is unreachable', async () => {
    const backend = new MockBackend();
    backend.setScenario('disconnected');
    const result = backend.send({ type: 'emergency_stop' });
    jest.advanceTimersByTime(4_000);
    await expect(result).resolves.toEqual({ status: 'unconfirmed' });
  });

  it('leaves state unchanged when commands fail', async () => {
    const backend = new MockBackend();
    backend.setScenario('commands_fail');
    const sub = latest(backend);
    jest.advanceTimersByTime(700);
    const result = backend.send({ type: 'follow_child' });
    jest.advanceTimersByTime(700);
    await expect(result).resolves.toMatchObject({ status: 'failed' });
    expect(sub.get()!.robot.activity).toBe('patrolling');
    sub.unsubscribe();
  });

  it('adds a saved snapshot to the event list', async () => {
    const backend = new MockBackend();
    const sub = latest(backend);
    jest.advanceTimersByTime(700);
    const before = sub.get()!.events.length;
    const result = backend.captureSnapshot();
    jest.advanceTimersByTime(700);
    await expect(result).resolves.toEqual({ status: 'confirmed' });
    const events = sub.get()!.events;
    expect(events).toHaveLength(before + 1);
    expect(events[0]).toMatchObject({ category: 'snapshot', severity: 'info' });
    expect(events[0].acknowledgedAt).toBeDefined();
    sub.unsubscribe();
  });
});
