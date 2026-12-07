import { router } from 'expo-router';
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Banner, Button, ListGroup, Screen, ScreenHeader, SectionHeader, useToast } from '../../design';
import { latestSystemEvent } from '../../domain/events';
import { activeAlert } from '../../domain/supervision';
import { AlertListItem } from '../../features/alerts/components/AlertListItem';
import { CameraView } from '../../features/monitoring/components/CameraView';
import { TrackingCard } from '../../features/monitoring/components/TrackingCard';
import { EmergencyStop } from '../../features/robot/components/EmergencyStop';
import { useSupervision } from '../../hooks/useSupervision';
import { services } from '../../services';
import { haptics } from '../../utils/haptics';
import { formatAgo } from '../../utils/time';

/** Watching only: feed, where the child is, the latest alert, and saving a frame. */
export default function LiveScreen() {
  const showToast = useToast((s) => s.show);
  const { width, height } = useWindowDimensions();
  // Tall phones get a square feed so the camera, not empty space, fills the screen.
  const feedAspect = width < 600 && height >= 760 ? 1 : 4 / 3;
  const { snapshot, stale, now } = useSupervision();
  const [saving, setSaving] = useState(false);
  const cameraUp = Boolean(snapshot && snapshot.camera.state === 'live' && snapshot.robot.online && !stale);
  const latest = snapshot ? (activeAlert(snapshot.events, now) ?? latestSystemEvent(snapshot.events)) : undefined;

  async function saveSnapshot() {
    haptics.tap();
    setSaving(true);
    const result = await services.robot.captureSnapshot();
    setSaving(false);
    const ok = result.status === 'confirmed';
    showToast(ok ? 'Snapshot saved to Activity' : 'Snapshot not saved. Try again.', {
      tone: ok ? 'ok' : 'danger',
      icon: ok ? 'camera-outline' : 'alert-circle-outline',
    });
  }

  return (
    <Screen edgeTop footer={<EmergencyStop />}>
      <ScreenHeader title="Live" eyebrow={snapshot ? `${snapshot.room} camera` : 'Camera'} />

      <View style={{ gap: 12 }}>
        <CameraView snapshot={snapshot} stale={stale} now={now} aspectRatio={feedAspect} showDetails />
        <Button
          label="Save snapshot"
          icon="camera-outline"
          variant="secondary"
          size="md"
          loading={saving}
          disabled={!cameraUp}
          onPress={saveSnapshot}
          accessibilityHint="Saves the current frame to Activity"
        />
      </View>

      {stale && snapshot && (
        <Banner
          live
          tone="caution"
          icon="clock-alert-outline"
          title="This picture is out of date"
          message={`Last update ${formatAgo(snapshot.heartbeatAt, now)}. What you see may no longer be true.`}
        />
      )}

      <TrackingCard snapshot={snapshot} stale={stale} now={now} />

      {latest && (
        <View>
          <SectionHeader title="Latest alert" />
          <ListGroup>
            <AlertListItem
              event={latest}
              now={now}
              relative
              isLast
              onPress={() => router.push({ pathname: '/alert/[id]', params: { id: latest.id } })}
            />
          </ListGroup>
        </View>
      )}
    </Screen>
  );
}
