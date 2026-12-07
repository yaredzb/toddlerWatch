import { View } from 'react-native';
import { Banner, Button, useToast } from '../../../design';
import { useRobot } from '../../../state/robot';
import { haptics } from '../../../utils/haptics';

/**
 * Always enabled: stop is attempted even when the connection looks stale,
 * because a stale display does not mean the robot cannot hear us.
 */
export function EmergencyStop() {
  const stopState = useRobot((s) => s.stopState);
  const emergencyStop = useRobot((s) => s.emergencyStop);
  const showToast = useToast((s) => s.show);

  async function onPress() {
    haptics.warning();
    const result = await emergencyStop();
    if (result.status === 'confirmed') showToast('Robot stopped', { tone: 'ok', icon: 'check-circle-outline' });
  }

  return (
    <View style={{ gap: 8 }}>
      <Button
        variant="danger"
        icon="stop-circle-outline"
        label={stopState === 'pending' ? 'Stopping…' : 'Stop robot'}
        loading={stopState === 'pending'}
        onPress={onPress}
        accessibilityHint="Immediately stops all robot movement"
      />
      {stopState === 'unconfirmed' && (
        <Banner
          live
          tone="caution"
          icon="help-circle-outline"
          title="Stop not confirmed"
          message="The robot did not respond. It may still be moving. Try again or switch it off at the robot."
        />
      )}
      {stopState === 'failed' && (
        <Banner live tone="danger" icon="close-circle-outline" title="Stop failed" message="The request was rejected. Try again or switch it off at the robot." />
      )}
    </View>
  );
}
