import { ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native';
import type { PropsWithChildren, ReactElement, ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

type ScreenProps = PropsWithChildren<{
  /** Content pinned under the scroll area, e.g. primary actions. */
  footer?: ReactNode;
  /** Adds the top safe-area inset. Use on screens without a navigation header. */
  edgeTop?: boolean;
  scroll?: boolean;
  gap?: number;
  refreshControl?: ReactElement<RefreshControlProps>;
}>;

export function Screen({ children, footer, edgeTop = false, scroll = true, gap, refreshControl }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const column = [styles.column, { maxWidth: theme.layout.maxContentWidth, gap: gap ?? theme.space.xl }];
  const padding = {
    paddingHorizontal: theme.layout.screenPadding,
    paddingTop: (edgeTop ? insets.top : 0) + theme.space.md,
    paddingBottom: theme.space.xxl,
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.color.background }]}>
      {scroll ? (
        <ScrollView
          style={styles.root}
          contentContainerStyle={[padding, styles.grow]}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
        >
          <View style={column}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.root, padding]}>
          <View style={[column, styles.root]}>{children}</View>
        </View>
      )}
      {footer && (
        <View
          style={{
            paddingHorizontal: theme.layout.screenPadding,
            paddingTop: theme.space.md,
            paddingBottom: theme.space.md,
            borderTopColor: theme.color.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            backgroundColor: theme.color.background,
          }}
        >
          <View style={column}>{footer}</View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flexGrow: 1 },
  column: { width: '100%', alignSelf: 'center' },
});
