import type { CommandResult, MonitoringSnapshot, MonitoringState, RobotActivity, RobotCommand } from '../../domain/types';
import { defaultScenarioId, findScenario, type Scenario, type ScenarioId } from '../../mocks/scenarios';
import type { MonitoringSource, RobotGateway, Unsubscribe } from '../types';

const HEARTBEAT_MS = 2_000;
const RESPONSE_MS = 650;
const TIMEOUT_MS = 4_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * In-memory stand-in for Supabase and the robot gateway.
 * Implements both interfaces so robot commands are reflected in monitoring state.
 */
export class MockBackend implements MonitoringSource, RobotGateway {
  private scenario: Scenario = findScenario(defaultScenarioId);
  private snapshot: MonitoringSnapshot | null = null;
  private listeners = new Set<(s: MonitoringSnapshot) => void>();
  private timers: ReturnType<typeof setTimeout>[] = [];
  private heartbeat?: ReturnType<typeof setInterval>;

  get scenarioId(): ScenarioId {
    return this.scenario.id;
  }

  setScenario(id: ScenarioId): void {
    this.scenario = findScenario(id);
    if (this.listeners.size > 0) this.restart();
    else this.snapshot = null;
  }

  subscribe(listener: (s: MonitoringSnapshot) => void): Unsubscribe {
    this.listeners.add(listener);
    if (this.snapshot) listener(this.snapshot);
    else if (this.listeners.size === 1) this.restart();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopTimers();
        this.snapshot = null;
      }
    };
  }

  async acknowledge(eventId: string): Promise<CommandResult> {
    const result = await this.respond();
    if (result.status === 'confirmed') {
      this.update((s) => ({
        ...s,
        events: s.events.map((e) => (e.id === eventId ? { ...e, acknowledgedAt: Date.now() } : e)),
      }));
    }
    return result;
  }

  async setMonitoring(state: MonitoringState): Promise<CommandResult> {
    const result = await this.respond();
    if (result.status === 'confirmed') {
      this.update((s) => ({
        ...s,
        monitoring: state,
        robot: { ...s.robot, activity: state === 'paused' ? 'idle' : 'patrolling' },
      }));
    }
    return result;
  }

  async send(command: RobotCommand): Promise<CommandResult> {
    const result = await this.respond(command.type === 'move' ? 200 : RESPONSE_MS);
    if (result.status === 'confirmed') {
      const activity = activityAfter(command);
      if (activity) this.update((s) => ({ ...s, robot: { ...s.robot, activity } }));
    }
    return result;
  }

  async captureSnapshot(): Promise<CommandResult> {
    const result = await this.respond();
    if (result.status === 'confirmed') {
      this.update((s) => {
        if (!s.camera.poster) return s;
        const at = Date.now();
        return {
          ...s,
          events: [
            {
              id: `snap-${at}`,
              category: 'snapshot',
              severity: 'info',
              title: 'Snapshot saved',
              occurredAt: at,
              location: s.tracking.status === 'tracking' ? s.tracking.location : undefined,
              acknowledgedAt: at,
              snapshot: {
                source: s.camera.poster,
                capturedAt: at,
                boxes: [
                  ...(s.tracking.status === 'tracking' && s.camera.trackingBox ? [s.camera.trackingBox] : []),
                  ...(s.camera.hazardBoxes ?? []),
                ],
              },
            },
            ...s.events,
          ],
        };
      });
    }
    return result;
  }

  // Internals

  private async respond(delay = RESPONSE_MS): Promise<CommandResult> {
    if (this.scenario.commands === 'timeout') {
      await wait(TIMEOUT_MS);
      return { status: 'unconfirmed' };
    }
    await wait(delay);
    return this.scenario.commands === 'fail'
      ? { status: 'failed', reason: 'The robot rejected the request.' }
      : { status: 'confirmed' };
  }

  private restart(): void {
    this.stopTimers();
    this.snapshot = null;
    const scenario = this.scenario;
    this.timers.push(
      setTimeout(() => {
        this.snapshot = scenario.build(Date.now());
        this.emit();
        if (scenario.heartbeat) {
          this.heartbeat = setInterval(() => this.update((s) => ({ ...s, heartbeatAt: Date.now() })), HEARTBEAT_MS);
        }
      }, scenario.initialDelayMs),
    );
  }

  private stopTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = undefined;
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

function activityAfter(command: RobotCommand): RobotActivity | undefined {
  switch (command.type) {
    case 'move':
      return 'manual';
    case 'follow_child':
      return 'following';
    case 'return_to_patrol':
      return 'patrolling';
    case 'emergency_stop':
      return 'stopped';
    case 'posture':
      return 'idle';
  }
}
