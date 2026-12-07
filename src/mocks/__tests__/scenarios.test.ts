import { activeAlert } from '../../domain/supervision';
import { scenarios } from '../scenarios';

const now = 1_000_000_000;

describe('demo scenarios', () => {
  it.each(scenarios.map((s) => [s.id, s] as const))('%s: the live feed matches any open alert', (_id, scenario) => {
    const snapshot = scenario.build(now);
    const alert = activeAlert(snapshot.events, now);
    if (snapshot.camera.state !== 'live' || !snapshot.camera.poster) return;
    if (alert?.snapshot) {
      // An unresolved hazard is still in the room, so the camera shows the same scene.
      expect(snapshot.camera.poster).toBe(alert.snapshot.source);
    } else {
      expect(snapshot.camera.hazardBoxes ?? []).toHaveLength(0);
    }
  });
});
