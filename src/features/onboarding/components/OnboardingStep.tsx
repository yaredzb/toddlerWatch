import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, useTheme } from '../../../design';

type OnboardingStepProps = PropsWithChildren<{
  step: number;
  totalSteps: number;
  title: string;
  description?: string;
  /** Fills the free vertical space, so tall screens never show an empty gap. */
  visual: ReactNode;
  /** Smallest height the visual may shrink to on short screens or with the keyboard open. */
  visualMinHeight?: number;
  footer: ReactNode;
}>;

/**
 * Shared layout for setup steps: progress, a flexible visual, copy, then actions.
 * Scrolls when content is taller than the screen.
 */
export function OnboardingStep({
  step,
  totalSteps,
  title,
  description,
  visual,
  visualMinHeight = 160,
  footer,
  children,
}: OnboardingStepProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const column = { width: '100%' as const, maxWidth: theme.layout.maxContentWidth, alignSelf: 'center' as const };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.color.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.grow, { paddingHorizontal: theme.layout.screenPadding, paddingTop: theme.space.sm }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.flex, column, { gap: theme.space.xl }]}>
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Step ${step} of ${totalSteps}`}
          >
            {Array.from({ length: totalSteps }, (_, i) => (
              <View
                key={i}
                style={[styles.segment, { backgroundColor: i < step ? theme.color.accent : theme.color.border }]}
              />
            ))}
          </View>

          <View style={[styles.visual, { minHeight: visualMinHeight }]}>{visual}</View>

          <View style={{ gap: theme.space.sm }}>
            <Text variant="caption" color="accent" uppercase>
              Step {step} of {totalSteps}
            </Text>
            <Text variant="display" accessibilityRole="header">
              {title}
            </Text>
            {description && (
              <Text variant="body" color="muted">
                {description}
              </Text>
            )}
          </View>

          {children}
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: theme.layout.screenPadding,
          paddingTop: theme.space.md,
          paddingBottom: insets.bottom + theme.space.md,
        }}
      >
        <View style={[column, { gap: theme.space.sm }]}>{footer}</View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1, paddingBottom: 8 },
  progress: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  visual: { flexGrow: 1, flexShrink: 1 },
});
