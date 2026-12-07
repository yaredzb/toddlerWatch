import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { toneColors, type Tone } from '../tone';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** Optional visible caption under the button. */
  label?: string;
  tone?: Tone | 'plain';
  size?: number;
  disabled?: boolean;
  /** Used on top of video, where theme surfaces would disappear. */
  overlay?: boolean;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  label,
  tone = 'plain',
  size = 52,
  disabled = false,
  overlay = false,
}: IconButtonProps) {
  const theme = useTheme();
  const c = theme.color;
  const colors =
    overlay ? { fg: '#FFFFFF', bg: c.scrim, border: 'transparent' }
    : tone === 'plain' ? { fg: c.ink, bg: c.surface, border: c.border }
    : { fg: toneColors(theme, tone).fg, bg: toneColors(theme, tone).wash, border: 'transparent' };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={size < 44 ? (44 - size) / 2 : undefined}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.bg,
            borderColor: colors.border,
            opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
          },
        ]}
      >
        <Icon name={icon} size={Math.round(size * 0.44)} color={colors.fg} />
      </Pressable>
      {label && (
        <Text variant="caption" color={disabled ? 'subtle' : 'muted'} align="center" importantForAccessibility="no">
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  button: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
