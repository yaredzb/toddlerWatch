import { useState, type PropsWithChildren } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

type CoverFrameProps = PropsWithChildren<{
  /** Width / height of the source media (camera frames are 4:3). */
  sourceAspect: number;
  /** Point of interest (0..1) kept in view when cropping. Defaults to the centre. */
  focus?: { x: number; y: number };
  style?: StyleProp<ViewStyle>;
}>;

/**
 * Lays out children in a box with the media's own aspect ratio, scaled to cover
 * the frame (like `resizeMode: cover`). Overlays positioned in 0..1 coordinates
 * inside it stay aligned with the image however the frame is cropped.
 */
export function CoverFrame({ sourceAspect, focus = { x: 0.5, y: 0.5 }, style, children }: CoverFrameProps) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.w !== width || size.h !== height) setSize({ w: width, h: height });
  };

  let inner: ViewStyle = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
  if (size && size.h > 0) {
    const frameAspect = size.w / size.h;
    if (frameAspect > sourceAspect) {
      const h = size.w / sourceAspect;
      inner = { position: 'absolute', left: 0, width: size.w, top: clampOffset(size.h, h, focus.y), height: h };
    } else {
      const w = size.h * sourceAspect;
      inner = { position: 'absolute', top: 0, height: size.h, left: clampOffset(size.w, w, focus.x), width: w };
    }
  }

  return (
    <View style={[{ overflow: 'hidden' }, style]} onLayout={onLayout}>
      <View style={inner}>{children}</View>
    </View>
  );
}

/** Offset that centres `focus` in the frame without exposing empty edges. */
function clampOffset(frame: number, content: number, focus: number): number {
  const ideal = frame / 2 - content * focus;
  return Math.min(0, Math.max(frame - content, ideal));
}
