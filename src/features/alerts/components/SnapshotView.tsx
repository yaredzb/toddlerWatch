import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { CoverFrame, useTheme } from '../../../design';
import type { EventSnapshot } from '../../../domain/types';
import { DetectionOverlay, isValidBox, type OverlayTone } from './DetectionOverlay';

/** Camera frames from the robot are 4:3. */
const SOURCE_ASPECT = 4 / 3;

type SnapshotViewProps = {
  snapshot: EventSnapshot;
  aspectRatio?: number;
  /** Compact thumbnails hide box labels. */
  compact?: boolean;
  hazardTone?: OverlayTone;
};

/** Event snapshot with the detection boxes the model reported. Invalid boxes are dropped. */
export function SnapshotView({ snapshot, aspectRatio = SOURCE_ASPECT, compact = false, hazardTone = 'danger' }: SnapshotViewProps) {
  const theme = useTheme();
  const boxes = snapshot.boxes.filter(isValidBox);

  return (
    <CoverFrame
      sourceAspect={SOURCE_ASPECT}
      style={{
        width: '100%',
        aspectRatio,
        borderRadius: compact ? theme.radius.sm : theme.radius.lg,
        backgroundColor: theme.color.video,
      }}
    >
      <Image
        source={snapshot.source}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessible
        accessibilityLabel={boxes.length ? `Snapshot. Highlighted: ${boxes.map((b) => b.label).join(', ')}` : 'Snapshot'}
      />
      {boxes.map((box) => (
        <DetectionOverlay
          key={`${box.label}-${box.x}-${box.y}`}
          box={box}
          hazardTone={hazardTone}
          showLabel={!compact}
          thin={compact}
        />
      ))}
    </CoverFrame>
  );
}
