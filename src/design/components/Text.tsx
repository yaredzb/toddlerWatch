import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme';
import type { TypeVariant } from '../tokens';
import { toneColors, type Tone } from '../tone';

type TextColor = 'ink' | 'muted' | 'subtle' | 'onAccent' | Tone;

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  color?: TextColor;
  align?: 'left' | 'center' | 'right';
  uppercase?: boolean;
};

export function Text({ variant = 'body', color = 'ink', align, uppercase, style, ...rest }: TextProps) {
  const theme = useTheme();
  const resolved =
    color === 'ink' ? theme.color.ink
    : color === 'muted' ? theme.color.inkMuted
    : color === 'subtle' ? theme.color.inkSubtle
    : color === 'onAccent' ? theme.color.onAccent
    : toneColors(theme, color).fg;

  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        theme.type[variant],
        { color: resolved },
        align && { textAlign: align },
        uppercase && { textTransform: 'uppercase' },
        style,
      ]}
    />
  );
}
