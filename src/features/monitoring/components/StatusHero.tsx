import { View } from 'react-native';
import { Button, Skeleton, Text, makeStyles, toneColors, useTheme } from '../../../design';
import type { SupervisionStatus } from '../../../domain/supervision';
import type { MonitoringSnapshot } from '../../../domain/types';
import { formatAgo } from '../../../utils/time';
import { presentStatus } from '../statusCopy';

type StatusHeroProps = {
  status: SupervisionStatus;
  snapshot: MonitoringSnapshot | null;
  now: number;
  onOpenAlert?: (eventId: string) => void;
};

/**
 * The headline answer to "do I need to look right now?".
 * A coloured status line, the headline, and how old the data is,
 * so the caregiver can judge how far to trust what they are told.
 */
export function StatusHero({ status, snapshot, now, onOpenAlert }: StatusHeroProps) {
  const theme = useTheme();
  const styles = useStyles();
  const view = presentStatus(status, snapshot, now);
  const colors = toneColors(theme, view.tone);
  const updated = snapshot ? `Updated ${formatAgo(snapshot.heartbeatAt, now)}` : undefined;

  return (
    <View
      accessible={status.kind !== 'attention'}
      accessibilityRole={status.kind === 'attention' ? undefined : 'summary'}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${view.title}. ${view.detail}${updated ? `. ${updated}` : ''}`}
      style={styles.root}
    >
      <View style={styles.statusLine}>
        <View style={styles.label}>
          <View style={[styles.dot, { backgroundColor: colors.fg }]} />
          <Text variant="label" uppercase style={{ color: colors.fg }}>
            {view.label}
          </Text>
        </View>
        {updated && (
          <Text variant="caption" color="subtle">
            {updated}
          </Text>
        )}
      </View>

      <View style={styles.text}>
        <Text variant="display">{view.title}</Text>
        <Text variant="body" color="muted">
          {view.detail}
        </Text>
      </View>

      {status.kind === 'attention' && onOpenAlert && (
        <Button
          label="Review alert"
          icon="arrow-right"
          iconPosition="right"
          variant={status.event.severity === 'high' ? 'danger' : 'secondary'}
          onPress={() => onOpenAlert(status.event.id)}
          size="md"
        />
      )}
    </View>
  );
}

export function StatusHeroSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <Skeleton width={96} height={12} />
      <View style={styles.text}>
        <Skeleton width="70%" height={30} />
        <Skeleton width="85%" height={16} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    gap: t.space.md,
    padding: t.space.lg,
    backgroundColor: t.color.surface,
    borderWidth: 1,
    borderColor: t.color.border,
    borderRadius: t.radius.lg,
  },
  statusLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.space.md },
  label: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { gap: t.space.xs },
}));
