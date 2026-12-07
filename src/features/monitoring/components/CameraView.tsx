import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Skeleton, StatusPill, Text, useTheme } from '../../../design';
import type { MonitoringSnapshot } from '../../../domain/types';
import { formatAgo } from '../../../utils/time';
import { useLiveFrame } from '../useLiveFrame';
import { LiveFrame } from './LiveFrame';

type CameraViewProps = {
  snapshot: MonitoringSnapshot | null;
  stale: boolean;
  now: number;
  aspectRatio?: number;
  /** When set, the whole frame is a button (used for the Home preview). */
  onPress?: () => void;
  showDetails?: boolean;
};

function clock(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

/** Camera frame with live, stale, paused and unavailable states. */
export function CameraView({ snapshot, stale, now, aspectRatio = 16 / 10, onPress, showDetails = false }: CameraViewProps) {
  const theme = useTheme();
  const remoteFrame = useLiveFrame(snapshot?.camera.frameTopic);

  if (!snapshot) {
    return (
      <View style={{ aspectRatio, width: '100%' }}>
        <Skeleton height="100%" radius={theme.radius.lg} />
      </View>
    );
  }

  const { camera, monitoring, tracking } = snapshot;
  // Real frames from the gateway when it sends them, otherwise the demo still.
  const source = remoteFrame ? { uri: remoteFrame } : camera.poster;
  const unavailable = camera.state === 'unavailable' || !snapshot.robot.online || !source;
  const paused = monitoring === 'paused';
  const live = !unavailable && !stale && !paused;

  const pill =
    unavailable ? { label: 'No signal', tone: 'caution' as const }
    : stale ? { label: `Last frame ${formatAgo(snapshot.heartbeatAt, now)}`, tone: 'caution' as const }
    : paused ? { label: 'Paused', tone: 'neutral' as const }
    : { label: 'Live', tone: 'ok' as const };

  const a11y = unavailable ? 'Camera unavailable' : `Playroom camera, ${pill.label}${onPress ? '. Opens live view' : ''}`;
  const showBox = live && tracking.status === 'tracking';

  const frame = (
    <View style={[styles.frame, { aspectRatio, borderRadius: theme.radius.lg, backgroundColor: theme.color.video }]}>
      {!unavailable && source && (
        <LiveFrame
          poster={source}
          realFrames={Boolean(remoteFrame)}
          trackingBox={showBox ? camera.trackingBox : undefined}
          hazardBoxes={live ? camera.hazardBoxes : undefined}
          confidence={showDetails ? tracking.confidence : undefined}
          frozen={!live}
        />
      )}

      {(stale || paused) && !unavailable && <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.color.scrim }]} />}

      {unavailable && (
        <View style={styles.center}>
          <Icon name="video-off-outline" size={30} color="#C9CFCC" />
          <Text variant="calloutStrong" style={styles.onVideo}>
            Camera unavailable
          </Text>
          <Text variant="caption" style={styles.onVideoMuted} align="center">
            {snapshot.robot.online ? 'The stream stopped responding.' : 'The robot is not connected.'}
          </Text>
        </View>
      )}

      <View style={styles.topRow} pointerEvents="none">
        <StatusPill overlay dot label={pill.label} tone={pill.tone} />
        {showDetails && live && camera.latencyMs !== undefined && (
          <StatusPill overlay label={`${camera.resolution ?? ''} · ${camera.latencyMs} ms`} />
        )}
        {onPress && !showDetails && (
          <View style={[styles.expand, { backgroundColor: theme.color.scrim }]}>
            <Icon name="arrow-expand" size={16} color="#FFFFFF" />
          </View>
        )}
      </View>

      {live && (
        <View style={styles.bottomRow} pointerEvents="none">
          <StatusPill overlay icon="robot-outline" label={`${snapshot.robot.name} cam`} />
          <View style={[styles.time, { backgroundColor: theme.color.scrim }]}>
            <Text variant="caption" style={styles.timeText}>
              {clock(now)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={a11y} accessibilityRole="image">
        {frame}
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.88 }}>
      {frame}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
  onVideo: { color: '#F2F4F3' },
  onVideoMuted: { color: '#B5BCB8' },
  topRow: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bottomRow: { position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expand: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  time: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  timeText: { color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
