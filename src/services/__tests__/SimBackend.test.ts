import type { MonitoringSnapshot } from '../../domain/types';
import { RosbridgeClient } from '../sim/RosbridgeClient';
import { COMMAND_TIMEOUT_MS, SimBackend } from '../sim/SimBackend';
import { fakeFactory } from './fakeSocket';

jest.useFakeTimers();

const STATUS = { tracking: { status: 'tracking' }, robot: { online: true }, camera: { state: 'live', frame_topic: '/cam' } };

function setup() {
  const { factory, latest, sockets } = fakeFactory();
  const client = new RosbridgeClient('ws://sim:9090', factory);
  const backend = new SimBackend(client);
  let snapshot: MonitoringSnapshot | null = null;
  backend.subscribe((s) => (snapshot = s));
  backend.start();
  latest().open();
  return { backend, client, socket: latest, sockets, snapshot: () => snapshot };
}

afterEach(() => jest.clearAllTimers());

describe('SimBackend', () => {
  it('subscribes to the gateway topics and advertises the command topic on connect', () => {
    const { socket } = setup();
    const ops = socket().sent.map((m) => `${m.op} ${m.topic}`);
    expect(ops).toEqual(
      expect.arrayContaining([
        'advertise /toddlerwatch/command',
        'subscribe /toddlerwatch/status',
        'subscribe /toddlerwatch/events',
        'subscribe /toddlerwatch/command_result',
      ]),
    );
  });

  it('turns status and events into snapshots', () => {
    const { socket, snapshot, backend } = setup();
    expect(backend.hasData).toBe(false);
    socket().deliverJson('/toddlerwatch/status', STATUS);
    expect(backend.hasData).toBe(true);
    expect(snapshot()?.tracking.status).toBe('tracking');
    socket().deliverJson('/toddlerwatch/events', { id: 'e1', title: 'Cleaning spray within reach', severity: 'high' });
    socket().deliverJson('/toddlerwatch/events', { id: 'e1', title: 'Cleaning spray within reach', severity: 'high' });
    expect(snapshot()?.events).toHaveLength(1);
  });

  it('resolves a command when the gateway confirms it', async () => {
    const { socket, backend } = setup();
    const pending = backend.send({ type: 'follow_child' });
    const [command] = socket().commands();
    expect(command).toMatchObject({ type: 'follow_child' });
    socket().deliverJson('/toddlerwatch/command_result', { id: command.id, status: 'confirmed' });
    await expect(pending).resolves.toEqual({ status: 'confirmed' });
  });

  it('passes on the reason when the gateway rejects a command', async () => {
    const { socket, backend } = setup();
    const pending = backend.captureSnapshot();
    const [command] = socket().commands();
    socket().deliverJson('/toddlerwatch/command_result', { id: command.id, status: 'failed', reason: 'No camera frame yet.' });
    await expect(pending).resolves.toEqual({ status: 'failed', reason: 'No camera frame yet.' });
  });

  it('reports unconfirmed when no reply arrives in time', async () => {
    const { backend } = setup();
    const pending = backend.send({ type: 'emergency_stop' });
    jest.advanceTimersByTime(COMMAND_TIMEOUT_MS);
    await expect(pending).resolves.toEqual({ status: 'unconfirmed' });
  });

  it('fails at once when not connected, and never queues the command for later', async () => {
    const { socket, backend } = setup();
    socket().drop();
    await expect(backend.send({ type: 'emergency_stop' })).resolves.toMatchObject({ status: 'failed' });
    jest.advanceTimersByTime(3_000);
    expect(socket().commands()).toHaveLength(0);
  });

  it('marks an event acknowledged once the gateway confirms', async () => {
    const { socket, backend, snapshot } = setup();
    socket().deliverJson('/toddlerwatch/status', STATUS);
    socket().deliverJson('/toddlerwatch/events', { id: 'e1', title: 'Hazard', severity: 'high' });
    const pending = backend.acknowledge('e1');
    const [command] = socket().commands();
    expect(command).toMatchObject({ type: 'acknowledge', event_id: 'e1' });
    socket().deliverJson('/toddlerwatch/command_result', { id: command.id, status: 'confirmed' });
    await pending;
    expect(snapshot()?.events[0].acknowledgedAt).toBeDefined();
  });

  it('reconnects after the connection drops and subscribes again', () => {
    const { socket, sockets, client } = setup();
    socket().drop();
    expect(client.state).toBe('unreachable');
    jest.advanceTimersByTime(3_000);
    expect(sockets).toHaveLength(2);
    socket().open();
    expect(client.state).toBe('connected');
    expect(socket().sent.some((m) => m.op === 'subscribe' && m.topic === '/toddlerwatch/status')).toBe(true);
  });

  it('delivers camera frames as image URIs, throttled by rosbridge', () => {
    const { socket, backend } = setup();
    const frames: string[] = [];
    backend.subscribeFrames('/cam', (uri) => frames.push(uri));
    expect(socket().sent.find((m) => m.topic === '/cam')).toMatchObject({ op: 'subscribe', throttle_rate: 400, queue_length: 1 });
    socket().deliver('/cam', { format: 'jpeg', data: 'AAAA' });
    expect(frames).toEqual(['data:image/jpeg;base64,AAAA']);
  });
});
