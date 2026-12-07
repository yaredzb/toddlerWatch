import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

export type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** 'danger' for actions that stop protection or lose data. */
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
};

type ConfirmState = {
  request: ConfirmRequest | null;
  ask: (request: ConfirmRequest) => void;
  dismiss: () => void;
};

export const useConfirm = create<ConfirmState>((set) => ({
  request: null,
  ask: (request) => set({ request }),
  dismiss: () => set({ request: null }),
}));

/**
 * In-app confirmation, mounted once at the root. A sheet from the bottom on phones,
 * a centred dialog on wider screens. Cancel is always the easy, safe way out.
 */
export function ConfirmHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const request = useConfirm((s) => s.request);
  const dismiss = useConfirm((s) => s.dismiss);
  const enter = useRef(new Animated.Value(0)).current;
  const wide = width >= 600;

  useEffect(() => {
    if (!request) return;
    let cancelled = false;
    enter.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      // The dialog may already be closed by the time this resolves.
      if (cancelled) return;
      Animated.timing(enter, {
        toValue: 1,
        duration: reduce ? 0 : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
    return () => {
      cancelled = true;
      enter.stopAnimation();
    };
  }, [request, enter]);

  if (!request) return null;

  const confirm = () => {
    dismiss();
    request.onConfirm();
  };

  const panel = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [wide ? 12 : 48, 0] }) }],
  };

  return (
    <Modal transparent visible animationType="none" onRequestClose={dismiss} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.color.scrim, opacity: enter }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityLabel="Cancel" accessibilityRole="button" />
      </Animated.View>

      <View style={[styles.layer, wide ? styles.center : styles.bottom]} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[
            styles.panel,
            panel,
            {
              backgroundColor: theme.color.surface,
              borderColor: theme.color.border,
              padding: theme.space.xl,
              gap: theme.space.xl,
              borderRadius: theme.radius.lg,
            },
            wide
              ? { width: 400 }
              : { margin: theme.space.sm, marginBottom: Math.max(insets.bottom, theme.space.sm) },
          ]}
        >
          <View style={{ gap: theme.space.sm }}>
            <Text variant="title">{request.title}</Text>
            <Text variant="body" color="muted">
              {request.message}
            </Text>
          </View>
          <View style={{ gap: theme.space.sm }}>
            <Button label={request.confirmLabel} variant={request.tone === 'danger' ? 'danger' : 'primary'} onPress={confirm} />
            <Button label={request.cancelLabel ?? 'Cancel'} variant="secondary" onPress={dismiss} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject },
  bottom: { justifyContent: 'flex-end' },
  center: { justifyContent: 'center', alignItems: 'center' },
  panel: { borderWidth: 1, maxWidth: 560 },
});
