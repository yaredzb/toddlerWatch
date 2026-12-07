import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useTheme } from '../theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

/** One icon family across the app keeps stroke weight and style consistent. */
export function Icon({ name, size = 22, color }: IconProps) {
  const theme = useTheme();
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={color ?? theme.color.ink}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
