import { useEffect } from 'react';
import { useMonitoring } from '../state/monitoring';
import { selectOnboarded, useSession } from '../state/session';

/** Subscribes to live monitoring data while a caregiver is signed in. Renders nothing. */
export function MonitoringConnection() {
  const onboarded = useSession(selectOnboarded);
  const connect = useMonitoring((s) => s.connect);
  const reset = useMonitoring((s) => s.reset);

  useEffect(() => {
    if (!onboarded) return;
    const unsubscribe = connect();
    return () => {
      unsubscribe();
      reset();
    };
  }, [onboarded, connect, reset]);

  return null;
}
