import { scenarios, type ScenarioId } from '../mocks/scenarios';
import type { MonitoringSnapshot } from '../domain/types';

/** A demo scenario's snapshot at a fixed time, so tests are deterministic. */
export const TEST_NOW = new Date('2026-12-07T15:00:00').getTime();

export function scenarioSnapshot(id: ScenarioId, now = TEST_NOW): MonitoringSnapshot {
  const scenario = scenarios.find((s) => s.id === id);
  if (!scenario) throw new Error(`Unknown scenario ${id}`);
  return scenario.build(now);
}
