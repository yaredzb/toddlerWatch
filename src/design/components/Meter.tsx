import { View } from 'react-native';
import { useTheme } from '../theme';
import { toneColors, type Tone } from '../tone';

type MeterProps = {
  /** 0 to 1. */
  value: number;
  tone?: Tone;
  height?: number;
  accessibilityLabel: string;
};

/** Horizontal level indicator for battery, confidence and similar values. */
export function Meter({ value, tone = 'accent', height = 6, accessibilityLabel }: MeterProps) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: theme.color.sunken, overflow: 'hidden' }}
    >
      <View style={{ width: `${clamped * 100}%`, height: '100%', backgroundColor: toneColors(theme, tone).fg }} />
    </View>
  );
}
