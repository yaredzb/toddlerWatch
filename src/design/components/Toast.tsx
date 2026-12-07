import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useTheme } from '../theme';
import type { Tone } from '../tone';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type ToastMessage = { id: number; text: string; tone: Tone; icon: IconName };

type ToastState = {
  current: ToastMessage | null;
  show: (text: string, options?: { tone?: Tone; icon?: IconName }) => void;
  clear: (id: number) => void;
};

let nextId = 1;

export const useToast = create<ToastState>((set) => ({
  current: null,
  show: (text, options) =>
    set({ current: { id: nextId++, text, tone: options?.tone ?? 'neutral', icon: options?.icon ?? 'information-outline' } }),
  clear: (id) => set((state) => (state.current?.id === id ? { current: null } : state)),
}));

/** Short confirmation messages for command results. Mounted once at the root. */
export function ToastHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const current = useToast((s) => s.current);
  const clear = useToast((s) => s.clear);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) return;
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => clear(current.id));
    }, 2600);
    return () => clearTimeout(timer);
  }, [current, clear, opacity]);

  if (!current) return null;
  const fg = current.tone === 'danger' ? theme.color.danger : current.tone === 'ok' ? theme.color.ok : theme.color.ink;

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
      <Animated.View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.toast,
          {
            opacity,
            backgroundColor: theme.color.surface,
            borderColor: theme.color.borderStrong,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <Icon name={current.icon} size={18} color={fg} />
        <Text variant="calloutStrong" style={styles.text}>
          {current.text}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, maxWidth: 480 },
  text: { flexShrink: 1 },
});
