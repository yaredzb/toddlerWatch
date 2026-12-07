import { Banner, Button, useToast } from '../../../design';
import type { MonitoringSnapshot } from '../../../domain/types';
import { useMonitoring } from '../../../state/monitoring';
import { confirmAction } from '../../../utils/confirm';
import { haptics } from '../../../utils/haptics';

type MonitoringToggleProps = {
  snapshot: MonitoringSnapshot | null;
  canCommand: boolean;
};

/** Pause and resume monitoring. Pausing asks for confirmation because alerts stop. */
export function MonitoringToggle({ snapshot, canCommand }: MonitoringToggleProps) {
  const request = useMonitoring((s) => s.monitoringRequest);
  const setMonitoring = useMonitoring((s) => s.setMonitoring);
  const showToast = useToast((s) => s.show);
  if (!snapshot) return null;

  const paused = snapshot.monitoring === 'paused';

  async function apply(next: 'active' | 'paused') {
    const ok = await setMonitoring(next);
    if (ok) {
      haptics.success();
      showToast(next === 'paused' ? 'Monitoring paused' : 'Monitoring resumed', { icon: next === 'paused' ? 'pause' : 'play' });
    } else {
      haptics.warning();
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        icon={paused ? 'play' : 'pause'}
        label={paused ? 'Resume monitoring' : 'Pause monitoring'}
        loading={request === 'pending'}
        disabled={!canCommand}
        onPress={() =>
          paused
            ? apply('active')
            : confirmAction(
                'Pause monitoring?',
                `You won't receive new alerts about ${snapshot.child.name} until you resume.`,
                'Pause',
                () => apply('paused'),
                'primary',
              )
        }
      />
      {(request === 'failed' || request === 'unconfirmed') && (
        <Banner
          live
          tone="caution"
          icon="alert-circle-outline"
          title={request === 'failed' ? 'Could not change monitoring' : 'No response from the robot'}
          message="Monitoring is unchanged. Try again."
        />
      )}
    </>
  );
}
