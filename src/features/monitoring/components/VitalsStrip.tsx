import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Icon, Skeleton, Text, makeStyles, toneColors, useTheme, type IconName, type Tone } from '../../../design';
import type { MonitoringSnapshot } from '../../../domain/types';
import { activityLabel, batteryIcon, batteryTone, formatPercent, signalIcon, signalLabel } from '../../robot/presentation';

type VitalsStripProps = {
  snapshot: MonitoringSnapshot | null;
  stale: boolean;
  onPress: () => void;
};

/** Robot, battery and link at a glance, in one surface rather than three cards. */
export function VitalsStrip({ snapshot, stale, onPress }: VitalsStripProps) {
  const styles = useStyles();

  if (!snapshot) {
    return (
      <View style={styles.root}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.cell, i > 0 && styles.divider]}>
            <Skeleton width={22} height={22} radius={6} />
            <Skeleton width="70%" height={18} />
            <Skeleton width="50%" height={12} />
          </View>
        ))}
      </View>
    );
  }

  const { robot } = snapshot;
  const offline = !robot.online || stale;
  const cells: { icon: IconName; value: string; label: string; tone: Tone }[] = [
    {
      icon: offline ? 'robot-off-outline' : 'robot-outline',
      value: offline ? 'Offline' : activityLabel[robot.activity],
      label: robot.name,
      tone: offline ? 'caution' : 'neutral',
    },
    {
      icon: batteryIcon(robot.battery),
      value: formatPercent(robot.battery.level),
      label: offline ? 'Last known' : robot.battery.charging ? 'Charging' : 'Battery',
      tone: offline ? 'neutral' : batteryTone(robot.battery.level) === 'ok' ? 'neutral' : batteryTone(robot.battery.level),
    },
    {
      icon: offline ? 'wifi-strength-off-outline' : signalIcon(robot.signal),
      value: offline ? 'No link' : signalLabel[robot.signal],
      label: 'Connection',
      tone: offline ? 'caution' : robot.signal === 'weak' ? 'caution' : 'neutral',
    },
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={cells.map((c) => `${c.label} ${c.value}`).join(', ')}
      accessibilityHint="Opens robot details"
      onPress={onPress}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      {cells.map((cell, i) => (
        <Cell key={cell.label} {...cell} first={i === 0} />
      ))}
    </Pressable>
  );
}

function Cell({ icon, value, label, tone, first }: { icon: IconName; value: string; label: string; tone: Tone; first: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const fg = tone === 'neutral' ? theme.color.inkMuted : toneColors(theme, tone).fg;
  return (
    <View style={[styles.cell, !first && styles.divider]}>
      <Icon name={icon} size={22} color={fg} />
      <Text
        variant={width < 360 ? 'calloutStrong' : 'bodyStrong'}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={tone !== 'neutral' ? { color: fg } : undefined}
      >
        {value}
      </Text>
      <Text variant="caption" color="muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    flexDirection: 'row',
    backgroundColor: t.color.surface,
    borderColor: t.color.border,
    borderWidth: 1,
    borderRadius: t.radius.lg,
    overflow: 'hidden',
  },
  pressed: { backgroundColor: t.color.sunken },
  cell: { flex: 1, paddingVertical: t.space.md, paddingHorizontal: t.space.md, gap: 3 },
  divider: { borderLeftColor: t.color.border, borderLeftWidth: StyleSheet.hairlineWidth },
}));
