import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Banner, Button, EmptyState, Screen, Skeleton, useTheme, useToast } from '../../design';
import { AlertDetailContent } from '../../features/alerts/components/AlertDetailContent';
import { useSupervision } from '../../hooks/useSupervision';
import { useMonitoring } from '../../state/monitoring';
import { haptics } from '../../utils/haptics';
import { formatClock } from '../../utils/time';

export default function AlertDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snapshot, now, canCommand } = useSupervision();
  const request = useMonitoring((s) => s.acknowledgements[id]);
  const acknowledge = useMonitoring((s) => s.acknowledge);
  const showToast = useToast((s) => s.show);

  if (!snapshot) {
    return (
      <Screen>
        <Skeleton height={28} width="80%" />
        <Skeleton height={240} radius={theme.radius.lg} />
        <Skeleton height={120} radius={theme.radius.lg} />
      </Screen>
    );
  }

  const event = snapshot.events.find((e) => e.id === id);
  if (!event) {
    return (
      <Screen>
        <EmptyState icon="file-question-outline" title="Alert not found" message="It may have been removed from your history." />
        <Button label="Back to activity" variant="secondary" onPress={() => router.navigate('/activity')} />
      </Screen>
    );
  }

  const acknowledged = Boolean(event.acknowledgedAt);
  const needsAck = !acknowledged && event.severity !== 'info';

  async function onAcknowledge() {
    const ok = await acknowledge(id);
    if (ok) {
      haptics.success();
      showToast('Alert acknowledged', { tone: 'ok', icon: 'check-circle-outline' });
    } else {
      haptics.warning();
    }
  }

  const footer = (
    <View style={{ gap: theme.space.sm }}>
      {request === 'failed' && (
        <Banner live tone="danger" icon="alert-circle-outline" title="Couldn't acknowledge" message="Your response was not saved. Try again." />
      )}
      {request === 'unconfirmed' && (
        <Banner live tone="caution" icon="help-circle-outline" title="No response" message="We couldn't confirm your response was saved. Try again." />
      )}
      {needsAck && !canCommand && (
        <Banner tone="caution" icon="access-point-network-off" title="Offline" message="You can acknowledge once the connection returns." />
      )}
      {needsAck ? (
        <Button
          label="I'm on it"
          icon="check"
          loading={request === 'pending'}
          disabled={!canCommand}
          onPress={onAcknowledge}
          accessibilityHint="Marks this alert as acknowledged"
        />
      ) : (
        acknowledged && (
          <Button label={`Acknowledged at ${formatClock(event.acknowledgedAt!)}`} icon="check" disabled onPress={() => {}} />
        )
      )}
      <Button label="View live" variant="secondary" icon="video-outline" onPress={() => router.navigate('/live')} />
    </View>
  );

  return (
    <Screen footer={footer}>
      <AlertDetailContent event={event} now={now} childName={snapshot.child.name} />
    </Screen>
  );
}
