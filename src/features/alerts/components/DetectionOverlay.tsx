import { StyleSheet, View } from 'react-native';
import { Text } from '../../../design';
import type { DetectionBox } from '../../../domain/types';

/** Fixed overlay colours: drawn on photos, so they must not change with the app theme. */
export const overlayColor = {
  child: '#1F7A70',
  danger: '#C8412F',
  caution: '#B07010',
  neutral: '#3E4A45',
} as const;

export type OverlayTone = keyof typeof overlayColor;

export function isValidBox(box: DetectionBox): boolean {
  const values = [box.x, box.y, box.width, box.height];
  return (
    values.every(Number.isFinite) &&
    box.x >= 0 &&
    box.y >= 0 &&
    box.width > 0 &&
    box.height > 0 &&
    box.x + box.width <= 1.0001 &&
    box.y + box.height <= 1.0001
  );
}

type Props = {
  box: DetectionBox;
  /** Colour for hazard boxes. Child boxes always use the child colour. */
  hazardTone?: OverlayTone;
  showLabel?: boolean;
  thin?: boolean;
  caption?: string;
  /** Force the label inside the box, e.g. when the frame crops the top edge. */
  labelInside?: boolean;
};

/** One bounding box in normalised coordinates. Place inside a CoverFrame. */
export function DetectionOverlay({ box, hazardTone = 'danger', showLabel = true, thin = false, caption, labelInside: forceInside = false }: Props) {
  if (!isValidBox(box)) return null;
  const color = box.kind === 'child' ? overlayColor.child : overlayColor[hazardTone];
  const labelInside = forceInside || box.y < 0.08;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.box,
        {
          left: `${box.x * 100}%`,
          top: `${box.y * 100}%`,
          width: `${box.width * 100}%`,
          height: `${box.height * 100}%`,
          borderColor: color,
          borderWidth: thin ? 1.5 : 2.5,
        },
      ]}
    >
      {showLabel && (
        <View style={[styles.label, labelInside ? styles.inside : styles.above, { backgroundColor: color }]}>
          <Text variant="caption" style={styles.labelText} numberOfLines={1}>
            {caption ? `${box.label} · ${caption}` : box.label}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', borderRadius: 6 },
  label: { position: 'absolute', left: -2, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  above: { bottom: '100%', marginBottom: 4 },
  inside: { top: 4, left: 4 },
  labelText: { color: '#FFFFFF' },
});
