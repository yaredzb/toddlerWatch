import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Card, Icon, Meter, Skeleton, StatusPill, Text, useTheme } from '../../../design';
import type { MonitoringSnapshot } from '../../../domain/types';
import { mockImages } from '../../../mocks/fixtures';
import { formatAgo } from '../../../utils/time';
import { activityLabel, batteryTone, formatPercent, signalLabel } from '../presentation';

type Props = { snapshot: MonitoringSnapshot | null; stale: boolean; now: number };

export function RobotSummaryCard({ snapshot, stale, now }: Props) {
  const theme = useTheme();
  if (!snapshot) return <Skeleton height={188} radius={theme.radius.lg} />;

  const { robot } = snapshot;
  const online = robot.online && !stale;
  const battery = robot.battery.level;
  const bTone = batteryTone(battery);

  const facts: { label: string; value: string; warn?: boolean }[] = [
    { label: 'Connection', value: online ? signalLabel[robot.signal] : 'None', warn: !online || robot.signal === 'weak' },
    { label: 'Camera', value: online && robot.camera === 'ok' ? 'Working' : 'Unavailable', warn: !online || robot.camera !== 'ok' },
    { label: 'Last update', value: formatAgo(snapshot.heartbeatAt, now), warn: stale },
  ];

  return (
    <Card>
      <View style={styles.head}>
        <View style={[styles.tile, { backgroundColor: '#E4E2DE', borderRadius: theme.radius.md }]}>
          <Image source={mockImages.robot} style={[StyleSheet.absoluteFill, !online && styles.dim]} contentFit="cover" accessible={false} />
          {!online && (
            <View style={styles.offlineBadge}>
              <Icon name="robot-off-outline" size={16} color="#FFFFFF" />
            </View>
          )}
        </View>
        <View style={styles.title}>
          <Text variant="title">{robot.name}</Text>
          <StatusPill
            dot
            tone={online ? 'ok' : 'caution'}
            label={online ? activityLabel[robot.activity] : stale ? 'Not responding' : 'Offline'}
          />
        </View>
      </View>

      <View style={[styles.battery, { marginTop: theme.space.lg }]}>
        <View style={styles.row}>
          <Text variant="callout" color="muted">
            Battery{robot.battery.charging ? ' · charging' : ''}
          </Text>
          <Text variant="calloutStrong" color={bTone === 'ok' ? 'ink' : bTone}>
            {formatPercent(battery)}
          </Text>
        </View>
        <Meter value={battery} tone={bTone === 'ok' ? 'accent' : bTone} accessibilityLabel="Battery level" />
        {bTone !== 'ok' && (
          <Text variant="caption" color={bTone}>
            Charge soon to keep monitoring running.
          </Text>
        )}
      </View>

      <View style={[styles.facts, { borderTopColor: theme.color.border, marginTop: theme.space.lg, paddingTop: theme.space.md }]}>
        {facts.map((fact) => (
          <View key={fact.label} style={styles.fact} accessible accessibilityLabel={`${fact.label}: ${fact.value}`}>
            <Text variant="caption" color="muted">
              {fact.label}
            </Text>
            <Text variant="calloutStrong" color={fact.warn ? 'caution' : 'ink'} numberOfLines={1}>
              {fact.value}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  tile: { width: 84, height: 84, overflow: 'hidden' },
  dim: { opacity: 0.45 },
  offlineBadge: { position: 'absolute', right: 6, bottom: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(16,20,18,0.7)', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, gap: 6 },
  battery: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  facts: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  fact: { flex: 1, gap: 2 },
});
