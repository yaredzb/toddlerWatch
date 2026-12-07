import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { toneColors, type Tone } from '../tone';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type StatusPillProps = {
  label: string;
  tone?: Tone;
  icon?: IconName;
  /** Small filled dot before the label, for live or connection states. */
  dot?: boolean;
  /** Solid style for use on top of imagery. */
  overlay?: boolean;
};

export function StatusPill({ label, tone = 'neutral', icon, dot = false, overlay = false }: StatusPillProps) {
  const theme = useTheme();
  const colors = toneColors(theme, tone);
  const fg = overlay ? '#FFFFFF' : colors.fg;
  const dotColor = overlay ? (tone === 'neutral' ? '#BFC6C2' : overlayStatus[tone]) : colors.fg;

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: overlay ? theme.color.scrim : colors.wash, borderRadius: theme.radius.pill },
      ]}
    >
      {dot && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
      {icon && <Icon name={icon} size={14} color={fg} />}
      <Text variant="caption" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Brighter status hues that stay legible on dark video scrims in both themes. */
const overlayStatus: Record<Exclude<Tone, 'neutral'>, string> = {
  ok: '#7CC39C',
  caution: '#E2B260',
  danger: '#F08F80',
  accent: '#86BDB6',
};

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
