/**
 * Wire format between the app and the ToddlerWatch gateway node (ROS side).
 *
 * Every message is JSON inside a std_msgs/String, so the gateway needs no custom
 * message package and the same contract works on ROS 1 and ROS 2. Field names are
 * snake_case to suit Python. See docs/SIMULATION.md for the full contract.
 */
import { STALE_AFTER_MS } from '../../domain/supervision';
import type {
  CareEvent,
  CommandResult,
  DetectionBox,
  EventCategory,
  MonitoringSnapshot,
  MonitoringState,
  RobotActivity,
  RobotCommand,
  Severity,
  TrackingStatus,
} from '../../domain/types';

export const PROTOCOL_VERSION = 1;

export const topics = {
  /** Gateway → app, about once a second. Doubles as the heartbeat. */
  status: '/toddlerwatch/status',
  /** Gateway → app, one message per event. */
  events: '/toddlerwatch/events',
  /** App → gateway. */
  command: '/toddlerwatch/command',
  /** Gateway → app, one reply per command id. */
  commandResult: '/toddlerwatch/command_result',
} as const;

export const STRING_TYPE = 'std_msgs/String';
export const COMPRESSED_IMAGE_TYPE = 'sensor_msgs/CompressedImage';

// Messages from the gateway

export type WireBox = { label: string; kind?: 'child' | 'hazard'; x: number; y: number; width: number; height: number };

export type WireStatus = {
  version?: number;
  monitoring?: MonitoringState;
  child?: { name?: string; age_label?: string };
  room?: string;
  tracking?: { status?: TrackingStatus; confidence?: number; location?: string };
  robot?: {
    name?: string;
    online?: boolean;
    activity?: RobotActivity;
    battery?: { level?: number; charging?: boolean };
    signal?: 'strong' | 'fair' | 'weak';
    camera?: 'ok' | 'unavailable';
  };
  camera?: {
    state?: 'live' | 'unavailable';
    /** sensor_msgs/CompressedImage topic the app shows as the live view. */
    frame_topic?: string;
    resolution?: string;
    latency_ms?: number;
    tracking_box?: WireBox | null;
    hazard_boxes?: WireBox[];
  };
};

export type WireEvent = {
  id: string;
  category?: EventCategory;
  severity?: Severity;
  title: string;
  /** Epoch seconds. The app uses its own clock when absent (simulation time is not wall time). */
  occurred_at?: number;
  child_action?: string;
  location?: string;
  context?: string;
  recommendation?: string;
  robot_response?: string;
  confidence?: number;
  /** JPEG as base64, without the data: prefix. */
  image_base64?: string;
  boxes?: WireBox[];
};

export type WireCommandResult = { id: string; status: 'confirmed' | 'failed'; reason?: string };

// Messages to the gateway

export type WireCommand =
  | { id: string; type: 'move'; direction: string }
  | { id: string; type: 'posture'; posture: 'stand' | 'sit' }
  | { id: string; type: 'follow_child' | 'return_to_patrol' | 'emergency_stop' | 'capture_snapshot' }
  | { id: string; type: 'set_monitoring'; state: MonitoringState }
  | { id: string; type: 'acknowledge'; event_id: string };

export type AppCommand =
  | RobotCommand
  | { type: 'capture_snapshot' }
  | { type: 'set_monitoring'; state: MonitoringState }
  | { type: 'acknowledge'; eventId: string };

export function encodeCommand(id: string, command: AppCommand): WireCommand {
  switch (command.type) {
    case 'move':
      return { id, type: 'move', direction: command.direction };
    case 'posture':
      return { id, type: 'posture', posture: command.posture };
    case 'set_monitoring':
      return { id, type: 'set_monitoring', state: command.state };
    case 'acknowledge':
      return { id, type: 'acknowledge', event_id: command.eventId };
    default:
      return { id, type: command.type };
  }
}

// Decoding. The gateway is outside our control, so every field is checked.

const clamp01 = (n: unknown): number | undefined => (typeof n === 'number' && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : undefined);

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function decodeBox(box: unknown): DetectionBox | undefined {
  if (!box || typeof box !== 'object') return undefined;
  const b = box as Partial<WireBox>;
  const x = clamp01(b.x);
  const y = clamp01(b.y);
  const width = clamp01(b.width);
  const height = clamp01(b.height);
  if (x === undefined || y === undefined || !width || !height) return undefined;
  return { label: typeof b.label === 'string' ? b.label : 'Object', kind: b.kind === 'child' ? 'child' : 'hazard', x, y, width, height };
}

function childBox(box: unknown): DetectionBox | undefined {
  const decoded = decodeBox(box);
  return decoded && { ...decoded, kind: 'child' };
}

/** Parses the JSON inside a std_msgs/String. Returns undefined for anything malformed. */
export function parseJson<T>(msg: unknown): T | undefined {
  const data = (msg as { data?: unknown } | null)?.data;
  if (typeof data !== 'string') return undefined;
  try {
    const value = JSON.parse(data);
    return value && typeof value === 'object' ? (value as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Builds the app's snapshot from a gateway status.
 * heartbeatAt is when the app received it, so clock differences between the
 * simulation PC and the phone cannot make data look fresh or stale.
 */
export function decodeStatus(
  status: WireStatus,
  receivedAt: number,
  previous: MonitoringSnapshot | null,
  events: CareEvent[],
): MonitoringSnapshot {
  const trackingStatus = oneOf(status.tracking?.status, ['tracking', 'searching', 'lost'] as const, 'lost');
  // After a gap the app did not know what happened, so the duration restarts.
  const continuous = previous && receivedAt - previous.heartbeatAt <= STALE_AFTER_MS && previous.tracking.status === trackingStatus;
  const since = continuous ? previous.tracking.since : receivedAt;
  const robot = status.robot ?? {};
  const camera = status.camera ?? {};

  return {
    heartbeatAt: receivedAt,
    monitoring: oneOf(status.monitoring, ['active', 'paused'] as const, 'active'),
    child: { name: status.child?.name || 'Child', ageLabel: status.child?.age_label },
    room: status.room || 'Simulation',
    tracking: {
      status: trackingStatus,
      since,
      confidence: clamp01(status.tracking?.confidence),
      location: status.tracking?.location,
    },
    robot: {
      name: robot.name || 'Robot',
      online: robot.online !== false,
      activity: oneOf(robot.activity, ['patrolling', 'following', 'idle', 'manual', 'returning', 'stopped'] as const, 'idle'),
      battery: { level: clamp01(robot.battery?.level) ?? 1, charging: Boolean(robot.battery?.charging) },
      signal: oneOf(robot.signal, ['strong', 'fair', 'weak'] as const, 'strong'),
      camera: oneOf(robot.camera, ['ok', 'unavailable'] as const, 'ok'),
    },
    camera: {
      state: oneOf(camera.state, ['live', 'unavailable'] as const, camera.frame_topic ? 'live' : 'unavailable'),
      frameTopic: camera.frame_topic || undefined,
      resolution: camera.resolution,
      latencyMs: typeof camera.latency_ms === 'number' ? Math.round(camera.latency_ms) : undefined,
      trackingBox: childBox(camera.tracking_box),
      hazardBoxes: (camera.hazard_boxes ?? []).map(decodeBox).filter((b): b is DetectionBox => Boolean(b)),
    },
    events,
  };
}

export function decodeEvent(event: WireEvent, receivedAt: number): CareEvent | undefined {
  if (!event || typeof event.id !== 'string' || typeof event.title !== 'string') return undefined;
  const occurredAt = typeof event.occurred_at === 'number' && event.occurred_at > 1e9 ? event.occurred_at * 1000 : receivedAt;
  return {
    id: event.id,
    category: oneOf(event.category, ['hazard', 'risky_action', 'tracking', 'robot', 'snapshot'] as const, 'hazard'),
    severity: oneOf(event.severity, ['high', 'medium', 'low', 'info'] as const, 'medium'),
    title: event.title,
    occurredAt,
    childAction: event.child_action,
    location: event.location,
    context: event.context,
    recommendation: event.recommendation,
    robotResponse: event.robot_response,
    confidence: clamp01(event.confidence),
    snapshot: event.image_base64
      ? {
          source: { uri: `data:image/jpeg;base64,${event.image_base64}` },
          capturedAt: occurredAt,
          boxes: (event.boxes ?? []).map(decodeBox).filter((b): b is DetectionBox => Boolean(b)),
        }
      : undefined,
    // A snapshot the caregiver asked for needs no acknowledgment.
    acknowledgedAt: event.category === 'snapshot' ? receivedAt : undefined,
  };
}

export function decodeResult(result: Partial<WireCommandResult> | undefined): (CommandResult & { id: string }) | undefined {
  if (!result || typeof result.id !== 'string') return undefined;
  if (result.status === 'confirmed') return { id: result.id, status: 'confirmed' };
  return { id: result.id, status: 'failed', reason: result.reason || 'The robot rejected the request.' };
}
