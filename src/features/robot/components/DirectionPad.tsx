import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, makeStyles, useTheme, type IconName } from '../../../design';
import type { Direction } from '../../../domain/types';
import { haptics } from '../../../utils/haptics';

type DirectionPadProps = {
  disabled: boolean;
  onMove: (direction: Direction) => void;
};

/** Repeats while held, so the robot moves only as long as the caregiver keeps pressing. */
const REPEAT_MS = 450;

export function DirectionPad({ disabled, onMove }: DirectionPadProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <View style={styles.pad}>
        <View style={styles.row}>
          <Spacer />
          <PadButton icon="chevron-up" label="Forward" direction="forward" disabled={disabled} onMove={onMove} />
          <Spacer />
        </View>
        <View style={styles.row}>
          <PadButton icon="chevron-left" label="Left" direction="left" disabled={disabled} onMove={onMove} />
          <View style={[styles.center, { borderColor: theme.color.border }]}>
            <Icon name="robot-outline" size={22} color={theme.color.inkSubtle} />
          </View>
          <PadButton icon="chevron-right" label="Right" direction="right" disabled={disabled} onMove={onMove} />
        </View>
        <View style={styles.row}>
          <Spacer />
          <PadButton icon="chevron-down" label="Back" direction="backward" disabled={disabled} onMove={onMove} />
          <Spacer />
        </View>
      </View>
      <View style={styles.turns}>
        <PadButton icon="rotate-left" label="Turn left" direction="turn_left" disabled={disabled} onMove={onMove} wide />
        <PadButton icon="rotate-right" label="Turn right" direction="turn_right" disabled={disabled} onMove={onMove} wide />
      </View>
      <Text variant="caption" color="muted" align="center">
        Hold to move. Release to stop.
      </Text>
    </View>
  );
}

function Spacer() {
  return <View style={{ width: 64, height: 64 }} />;
}

function PadButton({
  icon,
  label,
  direction,
  disabled,
  onMove,
  wide = false,
}: {
  icon: IconName;
  label: string;
  direction: Direction;
  disabled: boolean;
  onMove: (d: Direction) => void;
  wide?: boolean;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const start = () => {
    if (disabled) return;
    haptics.tap();
    onMove(direction);
    stop();
    timer.current = setInterval(() => onMove(direction), REPEAT_MS);
  };

  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => onMove(direction)}
      disabled={disabled}
      onPressIn={start}
      onPressOut={stop}
      style={({ pressed }) => [
        wide ? styles.wide : styles.button,
        {
          backgroundColor: pressed ? theme.color.accentWash : theme.color.surface,
          borderColor: pressed ? theme.color.accent : theme.color.border,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      <Icon name={icon} size={wide ? 22 : 30} color={theme.color.ink} />
      {wide && <Text variant="calloutStrong">{label}</Text>}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.space.lg, alignItems: 'center' },
  pad: { gap: t.space.sm },
  row: { flexDirection: 'row', gap: t.space.sm },
  button: { width: 64, height: 64, borderRadius: t.radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  center: { width: 64, height: 64, borderRadius: 32, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  turns: { flexDirection: 'row', gap: t.space.sm, alignSelf: 'stretch' },
  wide: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 8, borderRadius: t.radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
}));
