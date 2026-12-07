import { StyleSheet, View } from 'react-native';
import { Banner, Icon, ListGroup, ListRow, Meter, StatusPill, Text, makeStyles, useTheme } from '../../../design';
import { categoryLabel, confidenceBand, severityLabel } from '../../../domain/events';
import type { CareEvent } from '../../../domain/types';
import { capitalize } from '../../../utils/text';
import { formatAgo, formatClock } from '../../../utils/time';
import { severityOverlay, severityTone } from '../presentation';
import { SnapshotView } from './SnapshotView';

type Props = { event: CareEvent; now: number; childName: string };

/** Explains an alert: what was detected, how sure the system is, why it matters, what to do. */
export function AlertDetailContent({ event, now, childName }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const tone = severityTone(event.severity);
  const band = event.confidence !== undefined ? confidenceBand(event.confidence) : undefined;

  return (
    <>
      <View style={styles.head}>
        <View style={styles.pills}>
          <StatusPill tone={tone === 'neutral' ? 'neutral' : tone} icon={tone === 'danger' ? 'alert' : undefined} label={severityLabel[event.severity]} />
          <StatusPill tone="neutral" label={categoryLabel[event.category]} />
        </View>
        <Text variant="display" accessibilityRole="header">
          {event.title}
        </Text>
        <Text variant="callout" color="muted">
          {formatClock(event.occurredAt)} · {formatAgo(event.occurredAt, now)}
        </Text>
      </View>

      {event.snapshot ? (
        <SnapshotView snapshot={event.snapshot} hazardTone={severityOverlay(event.severity)} />
      ) : (
        <View style={styles.noSnapshot}>
          <Icon name="image-off-outline" size={20} color={theme.color.inkSubtle} />
          <Text variant="callout" color="muted">
            No snapshot for this event
          </Text>
        </View>
      )}

      {band === 'low' && (
        <Banner
          tone="caution"
          icon="help-circle-outline"
          title="The system is unsure"
          message="Confidence is low for this detection. Check the snapshot before acting on it."
        />
      )}

      {event.recommendation && (
        <View style={styles.action} accessible accessibilityLabel={`What to do: ${event.recommendation}`}>
          <Text variant="label" color="accent" uppercase>
            What to do
          </Text>
          <Text variant="headline">{event.recommendation}</Text>
        </View>
      )}

      <ListGroup>
        {event.childAction && <ListRow icon="human-child" title={`What ${childName} was doing`} subtitle={event.childAction} />}
        {event.location && <ListRow icon="map-marker-outline" title="Where" subtitle={event.location} />}
        {event.robotResponse && <ListRow icon="robot-outline" title="What the robot did" subtitle={event.robotResponse} />}
        {event.confidence !== undefined && band && (
          <View style={styles.confidence} accessible accessibilityLabel={`Detection confidence ${band}, ${Math.round(event.confidence * 100)} percent`}>
            <View style={styles.confidenceRow}>
              <Text variant="bodyStrong">Detection confidence</Text>
              <Text variant="calloutStrong" color={band === 'low' ? 'caution' : 'muted'}>
                {capitalize(band)} · {Math.round(event.confidence * 100)}%
              </Text>
            </View>
            <Meter value={event.confidence} tone={band === 'low' ? 'caution' : 'accent'} accessibilityLabel="Detection confidence" />
          </View>
        )}
      </ListGroup>

      {event.context && (
        <View style={styles.context}>
          <Text variant="headline" accessibilityRole="header">
            Why this matters
          </Text>
          <Text variant="body" color="muted">
            {event.context}
          </Text>
        </View>
      )}
    </>
  );
}

const useStyles = makeStyles((t) => ({
  head: { gap: t.space.sm },
  pills: { flexDirection: 'row', gap: t.space.sm, flexWrap: 'wrap' },
  noSnapshot: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: t.space.xl,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: t.color.borderStrong,
  },
  action: {
    backgroundColor: t.color.surface,
    borderColor: t.color.border,
    borderWidth: 1,
    borderRadius: t.radius.lg,
    padding: t.space.lg,
    gap: t.space.xs,
  },
  confidence: { paddingHorizontal: t.space.lg, paddingVertical: t.space.md, gap: 10, borderTopColor: t.color.border, borderTopWidth: StyleSheet.hairlineWidth },
  confidenceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  context: { gap: t.space.xs },
}));
