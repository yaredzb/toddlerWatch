import { View } from 'react-native';
import { Banner, Card, Screen, ScreenHeader, SectionHeader, useTheme, useToast } from '../../design';
import type { Direction } from '../../domain/types';
import { CameraView } from '../../features/monitoring/components/CameraView';
import { DirectionPad } from '../../features/robot/components/DirectionPad';
import { EmergencyStop } from '../../features/robot/components/EmergencyStop';
import { QuickActions } from '../../features/robot/components/QuickActions';
import { RobotSummaryCard } from '../../features/robot/components/RobotSummaryCard';
import { useSupervision } from '../../hooks/useSupervision';
import { useRobot } from '../../state/robot';

export default function RobotScreen() {
  const theme = useTheme();
  const { snapshot, stale, now, canCommand } = useSupervision();
  const send = useRobot((s) => s.send);
  const showToast = useToast((s) => s.show);

  async function move(direction: Direction) {
    const result = await send({ type: 'move', direction });
    if (result.status !== 'confirmed') showToast('Movement not confirmed', { tone: 'danger', icon: 'alert-circle-outline' });
  }

  return (
    <Screen edgeTop footer={<EmergencyStop />} gap={theme.space.xxl}>
      <ScreenHeader title="Robot" eyebrow="Status and controls" />

      <RobotSummaryCard snapshot={snapshot} stale={stale} now={now} />

      {snapshot && !canCommand && (
        <Banner
          tone="caution"
          icon="lan-disconnect"
          title="Controls unavailable"
          message="The robot isn't responding. Stop is still sent in case it can hear us."
        />
      )}

      <View>
        <SectionHeader title="Behaviour" />
        <QuickActions disabled={!canCommand} childName={snapshot?.child.name ?? 'child'} activity={snapshot?.robot.activity} />
      </View>

      <View>
        <SectionHeader title="Manual control" />
        <Card>
          <View style={{ gap: theme.space.lg }}>
            {/* Steer while watching: the robot's camera shows where it is heading. */}
            <CameraView snapshot={snapshot} stale={stale} now={now} aspectRatio={16 / 9} />
            <DirectionPad disabled={!canCommand} onMove={move} />
          </View>
        </Card>
      </View>
    </Screen>
  );
}
