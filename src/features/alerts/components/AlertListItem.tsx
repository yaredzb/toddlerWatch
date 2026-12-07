import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Skeleton, Text, makeStyles, toneColors, useTheme } from '../../../design';
import { severityLabel } from '../../../domain/events';
import type { CareEvent } from '../../../domain/types';
import { formatAgo, formatClock } from '../../../utils/time';
import { severityOverlay, severityTone } from '../presentation';
import { SnapshotView } from './SnapshotView';

type AlertListItemProps = {
  event: CareEvent;
  now: number;
  onPress: () => void;
  isLast?: boolean;
  /** Show relative time ("2 min ago") instead of a clock time. */
  relative?: boolean;
};

export function AlertListItem({ event, now, onPress, isLast = false, relative = false }: AlertListItemProps) {
  const theme = useTheme();
  const styles = useStyles();
  const tone = toneColors(theme, severityTone(event.severity));
  const unread = !event.acknowledgedAt && event.severity !== 'info';
  const when = relative ? formatAgo(event.occurredAt, now) : formatClock(event.occurredAt);
  const meta = [when, event.location].filter(Boolean).join(' · ');
  const showSeverity = event.severity !== 'info';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? 'Needs review. ' : ''}${severityLabel[event.severity]}. ${event.title}. ${meta}`}
      accessibilityHint="Opens alert details"
      onPress={onPress}
      style={({ pressed }) => [styles.row, !isLast && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <View style={styles.titleRow}>
          {unread && <View style={[styles.unread, { backgroundColor: tone.fg === theme.color.neutral ? theme.color.accent : tone.fg }]} />}
          <Text variant={unread ? 'bodyStrong' : 'body'} numberOfLines={2} style={styles.flex}>
            {event.title}
          </Text>
        </View>
        <Text variant="callout" color="muted" numberOfLines={1}>
          {showSeverity && <Text variant="calloutStrong" style={{ color: tone.fg }}>{severityLabel[event.severity]} · </Text>}
          {meta}
        </Text>
      </View>
      {event.snapshot ? (
        <View style={styles.thumb}>
          <SnapshotView snapshot={event.snapshot} compact hazardTone={severityOverlay(event.severity)} />
        </View>
      ) : (
        <Icon name="chevron-right" size={20} color={theme.color.inkSubtle} />
      )}
    </Pressable>
  );
}

export function AlertListItemSkeleton({ isLast = false }: { isLast?: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <View style={[styles.text, { gap: 8 }]}>
        <Skeleton width="75%" height={16} />
        <Skeleton width="45%" height={12} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md, paddingVertical: t.space.md, paddingHorizontal: t.space.lg, minHeight: 72 },
  divider: { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth },
  pressed: { backgroundColor: t.color.sunken },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unread: { width: 8, height: 8, borderRadius: 4 },
  flex: { flex: 1 },
  thumb: { width: 64 },
}));
