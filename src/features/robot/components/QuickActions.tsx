import { ActivityIndicator, Pressable, View } from 'react-native';
import { Icon, Text, makeStyles, useTheme, useToast, type IconName } from '../../../design';
import type { RobotActivity, RobotCommand } from '../../../domain/types';
import { useRobot } from '../../../state/robot';
import { haptics } from '../../../utils/haptics';

type Action = {
  command: Exclude<RobotCommand, { type: 'emergency_stop' | 'move' }>;
  icon: IconName;
  label: string;
  done: string;
  /** Highlights the action matching the robot's current activity. */
  activeWhen?: RobotActivity;
};

type QuickActionsProps = { disabled: boolean; childName: string; activity?: RobotActivity };

export function QuickActions({ disabled, childName, activity }: QuickActionsProps) {
  const styles = useStyles();
  const theme = useTheme();
  const pending = useRobot((s) => s.pending);
  const send = useRobot((s) => s.send);
  const showToast = useToast((s) => s.show);

  const actions: Action[] = [
    { command: { type: 'follow_child' }, icon: 'account-arrow-right-outline', label: `Follow ${childName}`, done: `Following ${childName}`, activeWhen: 'following' },
    { command: { type: 'return_to_patrol' }, icon: 'map-marker-path', label: 'Patrol', done: 'Patrolling the playroom', activeWhen: 'patrolling' },
    { command: { type: 'posture', posture: 'stand' }, icon: 'arrow-up-bold-box-outline', label: 'Stand', done: 'Robot standing' },
    { command: { type: 'posture', posture: 'sit' }, icon: 'arrow-down-bold-box-outline', label: 'Sit', done: 'Robot sitting' },
  ];

  async function run(action: Action) {
    haptics.tap();
    const result = await send(action.command);
    if (result.status === 'confirmed') showToast(action.done, { tone: 'ok', icon: 'check-circle-outline' });
    else showToast(result.status === 'failed' ? `${action.label} failed. ${result.reason}` : 'No response from the robot', { tone: 'danger', icon: 'alert-circle-outline' });
  }

  return (
    <View style={styles.grid}>
      {actions.map((action) => {
        const isPending = pending === action.command.type;
        const active = action.activeWhen !== undefined && action.activeWhen === activity;
        const inactive = disabled || (pending !== null && !isPending);
        return (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: inactive, busy: isPending, selected: active }}
            disabled={inactive || isPending}
            onPress={() => run(action)}
            style={({ pressed }) => [
              styles.tile,
              active && { borderColor: theme.color.accent, backgroundColor: theme.color.accentWash },
              pressed && { backgroundColor: theme.color.sunken },
              inactive && { opacity: 0.45 },
            ]}
          >
            {isPending ? (
              <ActivityIndicator size="small" color={theme.color.accent} />
            ) : (
              <Icon name={action.icon} size={22} color={active ? theme.color.accent : theme.color.ink} />
            )}
            <Text variant="calloutStrong" color={active ? 'accent' : 'ink'} numberOfLines={1}>
              {action.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.color.border,
    backgroundColor: t.color.surface,
  },
}));
