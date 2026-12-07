import { Switch as RNSwitch } from 'react-native';
import { useTheme } from '../theme';

type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
};

export function Switch({ value, onValueChange, accessibilityLabel, disabled }: SwitchProps) {
  const theme = useTheme();
  return (
    <RNSwitch
      accessibilityLabel={accessibilityLabel}
      value={value}
      disabled={disabled}
      onValueChange={onValueChange}
      trackColor={{ false: theme.color.borderStrong, true: theme.color.accent }}
      thumbColor={theme.color.surface}
      ios_backgroundColor={theme.color.borderStrong}
    />
  );
}
