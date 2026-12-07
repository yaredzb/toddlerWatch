import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useTheme } from '../theme';

type CardProps = PropsWithChildren<{
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}>;

/** A bordered surface. Borders, not shadows, separate layers. */
export function Card({ children, padded = true, onPress, accessibilityLabel, accessibilityHint, style }: CardProps) {
  const theme = useTheme();
  const base: ViewStyle = {
    backgroundColor: theme.color.surface,
    borderColor: theme.color.border,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: padded ? theme.space.lg : 0,
    overflow: 'hidden',
  };

  if (!onPress) return <View style={[base, style]}>{children}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { backgroundColor: theme.color.sunken }, style]}
    >
      {children}
    </Pressable>
  );
}
