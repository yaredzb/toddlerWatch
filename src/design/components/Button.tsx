import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  size?: 'md' | 'lg';
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  size = 'lg',
  accessibilityHint,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const c = theme.color;
  const inactive = disabled || loading;

  const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: c.accent, fg: c.onAccent, border: c.accent },
    secondary: { bg: c.surface, fg: c.ink, border: c.borderStrong },
    ghost: { bg: 'transparent', fg: c.accent, border: 'transparent' },
    danger: { bg: c.dangerWash, fg: c.danger, border: c.danger },
  };
  const tone = inactive
    ? { bg: variant === 'ghost' ? 'transparent' : c.sunken, fg: c.inkSubtle, border: variant === 'ghost' ? 'transparent' : c.border }
    : palette[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: size === 'lg' ? 52 : 44,
          borderRadius: theme.radius.md,
          backgroundColor: tone.bg,
          borderColor: tone.border,
          paddingHorizontal: variant === 'ghost' ? theme.space.sm : theme.space.lg,
        },
        pressed && !inactive && { opacity: 0.78 },
        style,
      ]}
    >
      <View style={[styles.content, iconPosition === 'right' && styles.reverse]}>
        {loading ? (
          <ActivityIndicator size="small" color={tone.fg} />
        ) : (
          icon && <Icon name={icon} size={20} color={tone.fg} />
        )}
        <Text variant="bodyStrong" style={{ color: tone.fg }} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reverse: { flexDirection: 'row-reverse' },
});
