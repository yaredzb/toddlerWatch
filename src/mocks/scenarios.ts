import type { MonitoringSnapshot } from '../domain/types';
import { buildBaseSnapshot, mockImages, withPlayingScene } from './fixtures';

/**
 * Demo scenarios for presentations and UI testing.
 * Each one shapes the mock snapshot and how mock commands respond.
 */
export type ScenarioId =
  | 'alert'
  | 'watching'
  | 'tracking_lost'
  | 'disconnected'
  | 'camera_unavailable'
  | 'paused'
  | 'low_battery'
  | 'commands_fail'
  | 'empty'
  | 'slow_start';

export type Scenario = {
  id: ScenarioId;
  name: string;
  description: string;
  /** Time before the first snapshot arrives, to show loading states. */
  initialDelayMs: number;
  /** When false the heartbeat freezes, so the data turns stale. */
  heartbeat: boolean;
  commands: 'succeed' | 'fail' | 'timeout';
  build: (now: number) => MonitoringSnapshot;
};

const MIN = 60_000;

/** No open alerts, so the feed shows ordinary play rather than the hazard scene. */
function acknowledgeAll(s: MonitoringSnapshot, now: number): MonitoringSnapshot {
  return withPlayingScene({ ...s, events: s.events.map((e) => ({ ...e, acknowledgedAt: e.acknowledgedAt ?? now - MIN })) });
}

export const scenarios: Scenario[] = [
  {
    id: 'alert',
    name: 'Active hazard',
    description: 'A high-risk alert is waiting to be acknowledged.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: buildBaseSnapshot,
  },
  {
    id: 'watching',
    name: 'Watching',
    description: 'Child in view, fresh data, no open alerts.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => acknowledgeAll(buildBaseSnapshot(now), now),
  },
  {
    id: 'tracking_lost',
    name: 'Tracking lost',
    description: 'The robot cannot see the child.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => {
      const s = acknowledgeAll(buildBaseSnapshot(now), now);
      return {
        ...s,
        tracking: {
          status: 'lost',
          since: now - 40_000,
          location: 'Last seen near the window',
        },
        robot: { ...s.robot, activity: 'patrolling' },
        camera: { ...s.camera, poster: mockImages.emptyRoom, trackingBox: undefined, hazardBoxes: undefined },
      };
    },
  },
  {
    id: 'disconnected',
    name: 'Connection lost',
    description: 'No heartbeat from the gateway for several minutes.',
    initialDelayMs: 700,
    heartbeat: false,
    commands: 'timeout',
    build: (now) => ({ ...buildBaseSnapshot(now - 3 * MIN), heartbeatAt: now - 3 * MIN }),
  },
  {
    id: 'camera_unavailable',
    name: 'Camera unavailable',
    description: 'Robot online, but the camera stream is down.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => {
      const s = acknowledgeAll(buildBaseSnapshot(now), now);
      return { ...s, camera: { state: 'unavailable' }, robot: { ...s.robot, camera: 'unavailable' } };
    },
  },
  {
    id: 'paused',
    name: 'Monitoring paused',
    description: 'The caregiver paused monitoring.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => {
      const s = acknowledgeAll(buildBaseSnapshot(now), now);
      return { ...s, monitoring: 'paused', robot: { ...s.robot, activity: 'idle' } };
    },
  },
  {
    id: 'low_battery',
    name: 'Low battery',
    description: 'Robot battery is nearly empty.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => {
      const s = acknowledgeAll(buildBaseSnapshot(now), now);
      return { ...s, robot: { ...s.robot, battery: { level: 0.12, charging: false }, signal: 'fair' } };
    },
  },
  {
    id: 'commands_fail',
    name: 'Commands rejected',
    description: 'Robot commands and acknowledgments fail.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'fail',
    build: buildBaseSnapshot,
  },
  {
    id: 'empty',
    name: 'No events yet',
    description: 'A fresh session with an empty history.',
    initialDelayMs: 700,
    heartbeat: true,
    commands: 'succeed',
    build: (now) => withPlayingScene({ ...buildBaseSnapshot(now), events: [] }),
  },
  {
    id: 'slow_start',
    name: 'Slow connection',
    description: 'Takes several seconds to receive the first update.',
    initialDelayMs: 5000,
    heartbeat: true,
    commands: 'succeed',
    build: buildBaseSnapshot,
  },
];

export const defaultScenarioId: ScenarioId = 'alert';

export function findScenario(id: ScenarioId): Scenario {
  return scenarios.find((s) => s.id === id) ?? scenarios[0];
}
