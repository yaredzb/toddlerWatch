import { StyleSheet, View } from 'react-native';
import { Card, Meter, Skeleton, Text, toneColors, useTheme, type Tone } from '../../../design';
import { confidenceBand } from '../../../domain/events';
import type { MonitoringSnapshot } from '../../../domain/types';
import { capitalize } from '../../../utils/text';
import { formatDuration } from '../../../utils/time';

type TrackingCardProps = {
  snapshot: MonitoringSnapshot | null;
  stale: boolean;
  now: number;
};

/** Where the child is and how sure the system is. Never shows a position it cannot vouch for. */
export function TrackingCard({ snapshot, stale, now }: TrackingCardProps) {
  const theme = useTheme();
  if (!snapshot) return <Skeleton height={104} radius={theme.radius.lg} />;

  const { tracking, child } = snapshot;
  const unreliable = stale || !snapshot.robot.online || snapshot.camera.state === 'unavailable';

  let tone: Tone;
  let title: string;
  let detail: string | undefined;

  if (unreliable) {
    tone = 'caution';
    title = 'Position unknown';
    detail = 'The camera is not providing current images.';
  } else if (tracking.status === 'tracking') {
    tone = 'ok';
    title = `${child.name} in view`;
    detail = tracking.location;
  } else {
    tone = 'caution';
    title = tracking.status === 'searching' ? `Looking for ${child.name}` : `${child.name} is out of view`;
    detail = [`Not seen for ${formatDuration(now - tracking.since)}`, tracking.location].filter(Boolean).join(' · ');
  }

  const colors = toneColors(theme, tone);
  const showConfidence = !unreliable && tracking.status === 'tracking' && tracking.confidence !== undefined;

  return (
    <Card>
      <View style={styles.head} accessible accessibilityLabel={[title, detail].filter(Boolean).join('. ')}>
        <View style={styles.text}>
          <View style={styles.titleRow}>
            <View style={[styles.dot, { backgroundColor: colors.fg }]} />
            <Text variant="headline">{title}</Text>
          </View>
          {detail && (
            <Text variant="callout" color="muted">
              {detail}
            </Text>
          )}
        </View>
      </View>
      {showConfidence && tracking.confidence !== undefined && (
        <View style={styles.confidence}>
          <View style={styles.row}>
            <Text variant="callout" color="muted">
              Detection confidence
            </Text>
            <Text variant="calloutStrong">
              {capitalize(confidenceBand(tracking.confidence))} · {Math.round(tracking.confidence * 100)}%
            </Text>
          </View>
          <Meter value={tracking.confidence} accessibilityLabel="Detection confidence" />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, gap: 2 },
  confidence: { marginTop: 16, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
