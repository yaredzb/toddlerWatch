import type { DataSourceMode } from '../config/app';
import type { CommandResult, MonitoringSnapshot, MonitoringState, RobotCommand } from '../domain/types';
import type { MockBackend } from './mock/MockBackend';
import type { ConnectionState } from './sim/RosbridgeClient';
import type { SimBackend } from './sim/SimBackend';
import type { LiveVideo, MonitoringSource, RobotGateway, Unsubscribe } from './types';

export type ActiveSource = 'demo' | 'simulation';

export type SourceState = {
  mode: DataSourceMode;
  active: ActiveSource;
  connection: ConnectionState;
  url: string;
};

/**
 * Routes the app to the demo backend or the simulation gateway, and switches
 * between them while the app runs.
 *
 * In auto mode it moves to the simulation when the gateway first sends data.
 * It never falls back to demo data on its own: if the simulation stops, the app
 * shows a lost connection rather than invented scenes.
 */
export class SwitchingBackend implements MonitoringSource, RobotGateway, LiveVideo {
  private listeners = new Set<(s: MonitoringSnapshot) => void>();
  private detach?: Unsubscribe;
  private switchListeners = new Set<() => void>();
  private stateListeners = new Set<(s: SourceState) => void>();
  private state: SourceState;

  constructor(
    private demo: MockBackend,
    private sim: SimBackend,
    mode: DataSourceMode,
  ) {
    this.state = { mode, active: 'demo', connection: sim.client.state, url: sim.client.address };
    sim.client.onState((connection) => this.patch({ connection }));
    sim.onData(() => {
      if (this.state.mode === 'auto' && this.state.active === 'demo') this.activate('simulation');
    });
    this.setMode(mode);
  }

  get current(): SourceState {
    return this.state;
  }

  setMode(mode: DataSourceMode): void {
    if (mode === 'demo') this.sim.stop();
    else this.sim.start();
    this.patch({ mode });
    this.activate(mode === 'simulation' || (mode === 'auto' && this.sim.hasData) ? 'simulation' : 'demo');
  }

  setUrl(url: string): void {
    this.sim.client.setUrl(url);
    this.patch({ url });
  }

  /** Runs before the app moves to another source, so stores can clear old data. */
  onBeforeSwitch(listener: () => void): () => void {
    this.switchListeners.add(listener);
    return () => this.switchListeners.delete(listener);
  }

  onState(listener: (s: SourceState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  // MonitoringSource

  subscribe(listener: (s: MonitoringSnapshot) => void): Unsubscribe {
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.attach();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.detach?.();
        this.detach = undefined;
      }
    };
  }

  acknowledge(eventId: string): Promise<CommandResult> {
    return this.backend.acknowledge(eventId);
  }

  setMonitoring(state: MonitoringState): Promise<CommandResult> {
    return this.backend.setMonitoring(state);
  }

  // RobotGateway

  send(command: RobotCommand): Promise<CommandResult> {
    return this.backend.send(command);
  }

  captureSnapshot(): Promise<CommandResult> {
    return this.backend.captureSnapshot();
  }

  // LiveVideo (the demo uses still frames instead)

  subscribeFrames(topic: string, listener: (uri: string) => void): Unsubscribe {
    return this.state.active === 'simulation' ? this.sim.subscribeFrames(topic, listener) : () => {};
  }

  // Internals

  private get backend(): MockBackend | SimBackend {
    return this.state.active === 'simulation' ? this.sim : this.demo;
  }

  private activate(active: ActiveSource): void {
    if (active === this.state.active) return;
    this.switchListeners.forEach((l) => l());
    const subscribed = this.listeners.size > 0;
    this.detach?.();
    this.detach = undefined;
    this.patch({ active });
    if (subscribed) this.attach();
  }

  private attach(): void {
    this.detach = this.backend.subscribe((s) => this.listeners.forEach((l) => l(s)));
  }

  private patch(change: Partial<SourceState>): void {
    this.state = { ...this.state, ...change };
    this.stateListeners.forEach((l) => l(this.state));
  }
}
