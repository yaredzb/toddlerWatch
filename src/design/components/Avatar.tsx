import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

type AvatarProps = {
  name: string;
  size?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Avatar({ name, size = 40, onPress, accessibilityLabel }: AvatarProps) {
  const theme = useTheme();
  const circle = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.color.accentWash,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant={size >= 52 ? 'title' : 'calloutStrong'} color="accent">
        {initials(name)}
      </Text>
    </View>
  );
  if (!onPress) return circle;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {circle}
    </Pressable>
  );
}
