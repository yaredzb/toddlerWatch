import type { CareEvent, CommandResult, MonitoringSnapshot, MonitoringState, RobotCommand } from '../../domain/types';
import type { LiveVideo, MonitoringSource, RobotGateway, Unsubscribe } from '../types';
import {
  COMPRESSED_IMAGE_TYPE,
  STRING_TYPE,
  decodeEvent,
  decodeResult,
  decodeStatus,
  encodeCommand,
  parseJson,
  topics,
  type AppCommand,
  type WireCommandResult,
  type WireEvent,
  type WireStatus,
} from './protocol';
import type { RosbridgeClient } from './RosbridgeClient';

/** Same limit as the real gateway: no reply in time means the result is unknown. */
export const COMMAND_TIMEOUT_MS = 4_000;
const MAX_EVENTS = 100;
const FRAME_INTERVAL_MS = 400;

type Pending = { resolve: (result: CommandResult) => void; timer: ReturnType<typeof setTimeout> };

/**
 * Talks to the ToddlerWatch gateway node (Gazebo simulation or the real robot)
 * through rosbridge. The app never sees ROS message types beyond std_msgs/String
 * and the camera's CompressedImage.
 */
export class SimBackend implements MonitoringSource, RobotGateway, LiveVideo {
  private snapshot: MonitoringSnapshot | null = null;
  private events: CareEvent[] = [];
  private listeners = new Set<(s: MonitoringSnapshot) => void>();
  private dataListeners = new Set<() => void>();
  private pending = new Map<string, Pending>();
  private nextId = 0;

  constructor(
    readonly client: RosbridgeClient,
    private now: () => number = Date.now,
  ) {
    client.subscribe(topics.status, STRING_TYPE, (msg) => this.onStatus(msg));
    client.subscribe(topics.events, STRING_TYPE, (msg) => this.onEvent(msg));
    client.subscribe(topics.commandResult, STRING_TYPE, (msg) => this.onResult(msg));
    client.advertise(topics.command, STRING_TYPE);
  }

  /** True once the gateway has sent at least one status since start. */
  get hasData(): boolean {
    return this.snapshot !== null;
  }

  start(): void {
    this.client.start();
  }

  stop(): void {
    this.client.stop();
    this.snapshot = null;
    this.events = [];
    this.pending.forEach((p) => {
      clearTimeout(p.timer);
      p.resolve({ status: 'unconfirmed' });
    });
    this.pending.clear();
  }

  /** Called on every status from the gateway, whether or not anyone subscribes. */
  onData(listener: () => void): () => void {
    this.dataListeners.add(listener);
    return () => this.dataListeners.delete(listener);
  }

  // MonitoringSource

  subscribe(listener: (s: MonitoringSnapshot) => void): Unsubscribe {
    this.listeners.add(listener);
    if (this.snapshot) listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  async acknowledge(eventId: string): Promise<CommandResult> {
    const result = await this.command({ type: 'acknowledge', eventId });
    if (result.status === 'confirmed') {
      this.events = this.events.map((e) => (e.id === eventId ? { ...e, acknowledgedAt: this.now() } : e));
      this.update((s) => ({ ...s, events: this.events }));
    }
    return result;
  }

  async setMonitoring(state: MonitoringState): Promise<CommandResult> {
    const result = await this.command({ type: 'set_monitoring', state });
    if (result.status === 'confirmed') this.update((s) => ({ ...s, monitoring: state }));
    return result;
  }

  // RobotGateway

  send(command: RobotCommand): Promise<CommandResult> {
    return this.command(command);
  }

  /** The gateway replies, then publishes the saved frame as a snapshot event. */
  captureSnapshot(): Promise<CommandResult> {
    return this.command({ type: 'capture_snapshot' });
  }

  // LiveVideo

  subscribeFrames(topic: string, listener: (uri: string) => void): Unsubscribe {
    return this.client.subscribe(
      topic,
      COMPRESSED_IMAGE_TYPE,
      (msg) => {
        const { data, format } = (msg ?? {}) as { data?: unknown; format?: unknown };
        if (typeof data !== 'string' || !data) return;
        const mime = typeof format === 'string' && format.includes('png') ? 'png' : 'jpeg';
        listener(`data:image/${mime};base64,${data}`);
      },
      FRAME_INTERVAL_MS,
    );
  }

  // Internals

  private command(command: AppCommand): Promise<CommandResult> {
    const id = `cmd-${this.now()}-${++this.nextId}`;
    const sent = this.client.publish(topics.command, { data: JSON.stringify(encodeCommand(id, command)) });
    if (!sent) return Promise.resolve({ status: 'failed', reason: 'Not connected to the robot.' });
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ status: 'unconfirmed' });
      }, COMMAND_TIMEOUT_MS);
      this.pending.set(id, { resolve, timer });
    });
  }

  private onStatus(msg: unknown): void {
    const status = parseJson<WireStatus>(msg);
    if (!status) return;
    this.snapshot = decodeStatus(status, this.now(), this.snapshot, this.events);
    this.emit();
    this.dataListeners.forEach((l) => l());
  }

  private onEvent(msg: unknown): void {
    const wire = parseJson<WireEvent>(msg);
    const event = wire && decodeEvent(wire, this.now());
    if (!event) return;
    this.events = [event, ...this.events.filter((e) => e.id !== event.id)]
      .sort((a, b) => b.occurredAt - a.occurredAt)
      .slice(0, MAX_EVENTS);
    this.update((s) => ({ ...s, events: this.events }));
  }

  private onResult(msg: unknown): void {
    const result = decodeResult(parseJson<WireCommandResult>(msg));
    const pending = result && this.pending.get(result.id);
    if (!result || !pending) return;
    clearTimeout(pending.timer);
    this.pending.delete(result.id);
    const { id: _id, ...commandResult } = result;
    pending.resolve(commandResult);
  }

  private update(fn: (s: MonitoringSnapshot) => MonitoringSnapshot): void {
    if (!this.snapshot) return;
    this.snapshot = fn(this.snapshot);
    this.emit();
  }

  private emit(): void {
    if (!this.snapshot) return;
    for (const listener of this.listeners) listener(this.snapshot);
  }
}
