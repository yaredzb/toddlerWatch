import type { CameraFeed, CareEvent, DetectionBox, MonitoringSnapshot } from '../domain/types';

/**
 * Mock-only imagery (AI-generated). Production frames come from the gateway
 * and Supabase Storage.
 */
export const mockImages = {
  livePlaying: require('./images/live-playing.jpg'),
  emptyRoom: require('./images/playroom.jpg'),
  hazardCleaner: require('./images/hazard-cleaner.jpg'),
  climbingBench: require('./images/climbing-bench.jpg'),
  onboardingHero: require('./images/onboarding-hero.jpg'),
  robot: require('./images/robot.jpg'),
};

/** Detection boxes for the cleaning-spray frame, shared by the alert and the live feed. */
export const cleanerScene = {
  child: { label: 'Mia', x: 0.15, y: 0.28, width: 0.495, height: 0.52, kind: 'child' },
  hazard: { label: 'Cleaning spray', x: 0.7, y: 0.47, width: 0.105, height: 0.345, kind: 'hazard' },
} satisfies Record<string, DetectionBox>;

const playingCamera: CameraFeed = {
  state: 'live',
  poster: mockImages.livePlaying,
  latencyMs: 180,
  resolution: '1280 × 720',
  trackingBox: { label: 'Mia', x: 0.16, y: 0.19, width: 0.32, height: 0.48, kind: 'child' },
};

const cleanerCamera: CameraFeed = {
  ...playingCamera,
  poster: mockImages.hazardCleaner,
  trackingBox: cleanerScene.child,
  hazardBoxes: [cleanerScene.hazard],
};

/**
 * Switches the live feed to Mia playing on the rug, for scenarios with no open hazard.
 * The base snapshot shows the cleaning-spray scene so the feed matches its open alert.
 */
export function withPlayingScene(s: MonitoringSnapshot): MonitoringSnapshot {
  return { ...s, camera: { ...s.camera, ...playingCamera, hazardBoxes: undefined }, tracking: { ...s.tracking, location: 'Rug, centre' } };
}

const MIN = 60_000;
const HOUR = 60 * MIN;

/** Builds a fresh event list relative to `now` so relative times always read naturally. */
export function buildEvents(now: number): CareEvent[] {
  const yesterday = now - 24 * HOUR;
  return [
    {
      id: 'evt-cleaner',
      category: 'hazard',
      severity: 'high',
      title: 'Cleaning spray within reach',
      occurredAt: now - 2 * MIN,
      childAction: 'Reaching for the bottle',
      location: 'Rug, by the shelves',
      context: 'Household cleaners can cause poisoning or burns if swallowed or sprayed. Mia was close enough to touch it and reaching out.',
      recommendation: 'Go to the playroom and put the bottle out of reach.',
      robotResponse: 'Moved between Mia and the bottle and played a verbal prompt.',
      confidence: 0.86,
      snapshot: {
        source: mockImages.hazardCleaner,
        capturedAt: now - 2 * MIN,
        boxes: [
          cleanerScene.child,
          cleanerScene.hazard,
        ],
      },
    },
    {
      id: 'evt-climb',
      category: 'risky_action',
      severity: 'medium',
      title: 'Climbing on the storage bench',
      occurredAt: now - 48 * MIN,
      childAction: 'Pulling up onto the bench',
      location: 'Storage bench, east wall',
      context: 'The bench is about 45 cm high. A fall from this height onto a hard floor can cause injury.',
      recommendation: 'Check that Mia has climbed down safely.',
      robotResponse: 'Approached and played a verbal prompt.',
      confidence: 0.71,
      acknowledgedAt: now - 46 * MIN,
      snapshot: {
        source: mockImages.climbingBench,
        capturedAt: now - 48 * MIN,
        boxes: [
          { label: 'Mia', x: 0.515, y: 0.11, width: 0.245, height: 0.565, kind: 'child' },
          { label: 'Bench', x: 0.44, y: 0.395, width: 0.56, height: 0.37, kind: 'hazard' },
        ],
      },
    },
    {
      id: 'evt-tracking',
      category: 'tracking',
      severity: 'low',
      title: 'Lost sight of Mia for 12 s',
      occurredAt: now - 2 * HOUR,
      location: 'Near the window',
      context: 'Mia moved behind the curtain. The robot repositioned and found her again.',
      robotResponse: 'Repositioned and resumed tracking.',
      acknowledgedAt: now - 2 * HOUR + 3 * MIN,
    },
    {
      id: 'evt-battery',
      category: 'robot',
      severity: 'info',
      title: 'Robot battery below 30%',
      occurredAt: yesterday - 3 * HOUR,
      context: 'Monitoring continued. The robot needs about 90 minutes to recharge.',
      recommendation: 'Charge the robot after this session.',
    },
    {
      id: 'evt-basket',
      category: 'risky_action',
      severity: 'low',
      title: 'Reaching for a stacked tower',
      occurredAt: yesterday - 5 * HOUR,
      childAction: 'Stacking blocks above head height',
      location: 'Rug, near the window',
      confidence: 0.58,
      acknowledgedAt: yesterday - 5 * HOUR + 2 * MIN,
      snapshot: {
        source: mockImages.livePlaying,
        capturedAt: yesterday - 5 * HOUR,
        boxes: [{ label: 'Mia', x: 0.16, y: 0.19, width: 0.32, height: 0.48, kind: 'child' }],
      },
    },
  ];
}

export function buildBaseSnapshot(now: number): MonitoringSnapshot {
  return {
    heartbeatAt: now,
    monitoring: 'active',
    child: { name: 'Mia', ageLabel: '2 years' },
    room: 'Playroom',
    tracking: {
      status: 'tracking',
      since: now - 26 * MIN,
      confidence: 0.92,
      location: 'Rug, by the shelves',
    },
    robot: {
      name: 'JetHexa',
      online: true,
      activity: 'patrolling',
      battery: { level: 0.72, charging: false },
      signal: 'strong',
      camera: 'ok',
    },
    camera: cleanerCamera,
    events: buildEvents(now),
  };
}
