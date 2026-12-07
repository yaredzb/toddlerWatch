import { Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import { useTheme } from '../theme';
import { Text } from './Text';

type ScreenHeaderProps = {
  title: string;
  eyebrow?: string;
  trailing?: ReactNode;
};

/** Large in-content title used on tab roots, in the style of native large titles. */
export function ScreenHeader({ title, eyebrow, trailing }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {eyebrow && (
          <Text variant="calloutStrong" color="muted">
            {eyebrow}
          </Text>
        )}
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {trailing}
    </View>
  );
}

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { marginBottom: theme.space.sm }]}>
      <Text variant="headline" accessibilityRole="header" style={styles.flex}>
        {title}
      </Text>
      {actionLabel && onAction && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12}>
          <Text variant="calloutStrong" color="accent">
            {actionLabel}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  headerText: { flex: 1, gap: 2 },
  section: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
