import { Pressable, StyleSheet, View } from 'react-native';
import type { PropsWithChildren, ReactNode } from 'react';
import { useTheme } from '../theme';
import { toneColors, type Tone } from '../tone';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** Groups rows inside one bordered surface with hairline dividers. */
export function ListGroup({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.color.surface,
        borderColor: theme.color.border,
        borderWidth: 1,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconTone?: Tone;
  value?: string;
  valueTone?: Tone;
  trailing?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  isLast?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function ListRow({
  title,
  subtitle,
  icon,
  iconTone = 'neutral',
  value,
  valueTone,
  trailing,
  onPress,
  showChevron = Boolean(onPress),
  isLast = false,
  disabled = false,
  accessibilityHint,
}: ListRowProps) {
  const theme = useTheme();
  const tone = toneColors(theme, iconTone);

  const content = (
    <>
      {icon && (
        <Icon name={icon} size={22} color={iconTone === 'neutral' ? theme.color.inkMuted : tone.fg} />
      )}
      <View style={styles.text}>
        <Text variant="bodyStrong" color={disabled ? 'subtle' : 'ink'} numberOfLines={2}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="callout" color="muted" numberOfLines={3}>
            {subtitle}
          </Text>
        )}
      </View>
      {value && (
        <Text variant="calloutStrong" color={valueTone ?? 'muted'} style={styles.value}>
          {value}
        </Text>
      )}
      {trailing}
      {showChevron && <Icon name="chevron-right" size={20} color={theme.color.inkSubtle} />}
    </>
  );

  const rowStyle = [
    styles.row,
    { paddingHorizontal: theme.space.lg, gap: theme.space.md },
    !isLast && { borderBottomColor: theme.color.border, borderBottomWidth: StyleSheet.hairlineWidth },
  ];

  if (!onPress) {
    return (
      <View style={rowStyle} accessible accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [...rowStyle, pressed && { backgroundColor: theme.color.sunken }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  text: { flex: 1, gap: 2 },
  value: { maxWidth: '45%', textAlign: 'right' },
});
