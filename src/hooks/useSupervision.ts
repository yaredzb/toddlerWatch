import { useMemo } from 'react';
import { canSendCommands, deriveSupervision, isStale } from '../domain/supervision';
import { useMonitoring } from '../state/monitoring';
import { useNow } from './useNow';

/** Snapshot plus derived, time-aware status. The main hook screens read from. */
export function useSupervision() {
  const snapshot = useMonitoring((s) => s.snapshot);
  const now = useNow(1000);
  return useMemo(
    () => ({
      snapshot,
      now,
      status: deriveSupervision(snapshot, now),
      stale: snapshot ? isStale(snapshot, now) : false,
      canCommand: canSendCommands(snapshot, now),
    }),
    [snapshot, now],
  );
}
