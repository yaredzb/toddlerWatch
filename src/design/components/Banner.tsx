import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { toneColors, type Tone } from '../tone';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type BannerProps = {
  tone: Tone;
  icon: IconName;
  title: string;
  message?: string;
  /** Announce changes to screen readers (for connection or command state). */
  live?: boolean;
};

/** Inline notice for system state such as disconnection or stale data. */
export function Banner({ tone, icon, title, message, live = false }: BannerProps) {
  const theme = useTheme();
  const colors = toneColors(theme, tone);
  return (
    <View
      accessible
      accessibilityRole={live ? 'alert' : undefined}
      accessibilityLiveRegion={live ? 'polite' : undefined}
      style={[styles.banner, { backgroundColor: colors.wash, borderRadius: theme.radius.md, padding: theme.space.md }]}
    >
      <Icon name={icon} size={20} color={colors.fg} />
      <View style={styles.text}>
        <Text variant="calloutStrong" style={{ color: colors.fg }}>
          {title}
        </Text>
        {message && (
          <Text variant="callout" color="ink">
            {message}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  text: { flex: 1, gap: 2 },
});
