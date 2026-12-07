/**
 * Domain model shared by the app, the services and the mocks.
 * Field names describe what the vision PC / robot gateway is expected to report.
 * Timestamps are epoch milliseconds.
 */

import type { ImageSourcePropType } from 'react-native';

export type Severity = 'high' | 'medium' | 'low' | 'info';

export type EventCategory = 'hazard' | 'risky_action' | 'tracking' | 'robot' | 'snapshot';

/** Normalised bounding box, 0 to 1 relative to the image. */
export type DetectionBox = {
  label: string;
  /** What was detected; drives colour. Defaults to 'hazard'. */
  kind?: 'child' | 'hazard';
  x: number;
  y: number;
  width: number;
  height: number;
};

export type EventSnapshot = {
  /** Remote URL in production (Supabase Storage), bundled image in mocks. */
  source: ImageSourcePropType;
  capturedAt: number;
  boxes: DetectionBox[];
};

export type CareEvent = {
  id: string;
  category: EventCategory;
  severity: Severity;
  /** Short caregiver-facing headline. */
  title: string;
  occurredAt: number;
  /** What the child was doing, as recognised by the model. */
  childAction?: string;
  /** Where in the playroom. */
  location?: string;
  /** Why this matters in context. */
  context?: string;
  /** What the caregiver should do. */
  recommendation?: string;
  /** What the robot did on its own. */
  robotResponse?: string;
  /** Model confidence, 0 to 1. Absent for non-model events (e.g. low battery). */
  confidence?: number;
  snapshot?: EventSnapshot;
  acknowledgedAt?: number;
};

export type TrackingStatus = 'tracking' | 'searching' | 'lost';

export type TrackingState = {
  status: TrackingStatus;
  /** When the current status began. */
  since: number;
  confidence?: number;
  location?: string;
};

export type RobotActivity = 'patrolling' | 'following' | 'idle' | 'manual' | 'returning' | 'stopped';

export type RobotState = {
  name: string;
  online: boolean;
  activity: RobotActivity;
  battery: { level: number; charging: boolean };
  signal: 'strong' | 'fair' | 'weak';
  camera: 'ok' | 'unavailable';
};

export type CameraFeed = {
  state: 'live' | 'unavailable';
  /** Address of the LAN video stream; resolved by the gateway. */
  streamUrl?: string;
  /** Live frames arrive on this topic (simulation or robot over rosbridge). */
  frameTopic?: string;
  /** Placeholder frame used by mocks and while connecting. */
  poster?: ImageSourcePropType;
  latencyMs?: number;
  resolution?: string;
  /** Where the vision model currently sees the child in the frame. */
  trackingBox?: DetectionBox;
  /** Hazards the vision model currently sees in the frame. */
  hazardBoxes?: DetectionBox[];
};

export type MonitoringState = 'active' | 'paused';

/** Everything the app knows about the playroom at one moment. */
export type MonitoringSnapshot = {
  /** Last heartbeat from the gateway. Used to detect stale data. */
  heartbeatAt: number;
  monitoring: MonitoringState;
  child: { name: string; ageLabel?: string };
  room: string;
  tracking: TrackingState;
  robot: RobotState;
  camera: CameraFeed;
  events: CareEvent[];
};

export type Direction = 'forward' | 'backward' | 'left' | 'right' | 'turn_left' | 'turn_right';

export type RobotCommand =
  | { type: 'move'; direction: Direction }
  | { type: 'posture'; posture: 'stand' | 'sit' }
  | { type: 'follow_child' }
  | { type: 'return_to_patrol' }
  | { type: 'emergency_stop' };

export type CommandResult = { status: 'confirmed' } | { status: 'failed'; reason: string } | { status: 'unconfirmed' };

export type CaregiverSession = {
  userId: string;
  name: string;
  email: string;
};
