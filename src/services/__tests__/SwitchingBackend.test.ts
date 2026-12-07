import type { MonitoringSnapshot } from '../../domain/types';
import { MockBackend } from '../mock/MockBackend';
import { RosbridgeClient } from '../sim/RosbridgeClient';
import { SimBackend } from '../sim/SimBackend';
import { SwitchingBackend } from '../SwitchingBackend';
import { fakeFactory } from './fakeSocket';

jest.useFakeTimers();

const STATUS = { room: 'Simulated room', tracking: { status: 'tracking' }, robot: { online: true }, camera: { state: 'live' } };

function setup(mode: 'demo' | 'simulation' | 'auto') {
  const { factory, latest, sockets } = fakeFactory();
  const sim = new SimBackend(new RosbridgeClient('ws://sim:9090', factory));
  const source = new SwitchingBackend(new MockBackend(), sim, mode);
  let snapshot: MonitoringSnapshot | null = null;
  const switches = jest.fn();
  source.onBeforeSwitch(switches);
  source.subscribe((s) => (snapshot = s));
  return { source, sockets, socket: latest, switches, snapshot: () => snapshot };
}

afterEach(() => jest.clearAllTimers());

describe('SwitchingBackend', () => {
  it('demo mode never opens a connection', () => {
    const { sockets, source } = setup('demo');
    expect(sockets).toHaveLength(0);
    expect(source.current).toMatchObject({ mode: 'demo', active: 'demo', connection: 'idle' });
  });

  it('auto mode shows demo data until the gateway sends a status, then switches', () => {
    const { source, socket, switches, snapshot } = setup('auto');
    jest.advanceTimersByTime(700);
    expect(source.current.active).toBe('demo');
    expect(snapshot()?.room).not.toBe('Simulated room');

    socket().open();
    expect(source.current.active).toBe('demo');
    socket().deliverJson('/toddlerwatch/status', STATUS);
    expect(source.current.active).toBe('simulation');
    expect(switches).toHaveBeenCalledTimes(1);
    expect(snapshot()?.room).toBe('Simulated room');
  });

  it('does not fall back to demo data when the simulation drops', () => {
    const { source, socket } = setup('auto');
    socket().open();
    socket().deliverJson('/toddlerwatch/status', STATUS);
    socket().drop();
    jest.advanceTimersByTime(20_000);
    expect(source.current).toMatchObject({ active: 'simulation', connection: 'unreachable' });
  });

  it('switching to demo stops the connection and changes the source', () => {
    const { source, socket } = setup('simulation');
    socket().open();
    expect(source.current.active).toBe('simulation');
    source.setMode('demo');
    expect(source.current).toMatchObject({ active: 'demo', connection: 'idle' });
    expect(socket().readyState).toBe(3);
  });

  it('sends commands to the active source', async () => {
    const { source, socket } = setup('simulation');
    socket().open();
    void source.send({ type: 'emergency_stop' });
    expect(socket().commands()).toEqual([expect.objectContaining({ type: 'emergency_stop' })]);
  });

  it('gives no camera frames from demo data', () => {
    const { source } = setup('demo');
    const listener = jest.fn();
    source.subscribeFrames('/cam', listener)();
    expect(listener).not.toHaveBeenCalled();
  });
});
