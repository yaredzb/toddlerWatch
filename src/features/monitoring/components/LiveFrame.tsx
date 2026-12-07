import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, type ImageSourcePropType } from 'react-native';
import { CoverFrame } from '../../../design';
import type { DetectionBox } from '../../../domain/types';
import { DetectionOverlay } from '../../alerts/components/DetectionOverlay';

type LiveFrameProps = {
  poster: ImageSourcePropType;
  trackingBox?: DetectionBox;
  /** Hazards in view; they stay put while the child box follows the child. */
  hazardBoxes?: DetectionBox[];
  confidence?: number;
  /** Freeze motion for stale or paused feeds. */
  frozen: boolean;
  /** Frames come from a real camera, so no simulated drift. */
  realFrames?: boolean;
};

/**
 * The camera picture with detection boxes on top.
 * Demo: a still frame with slow camera drift so it reads as a live feed.
 * Gateway: frames from the camera topic, refreshed a few times a second, with no drift.
 */
export function LiveFrame({ poster, trackingBox, hazardBoxes, confidence, frozen: frozenFeed, realFrames = false }: LiveFrameProps) {
  const frozen = frozenFeed || realFrames;
  const drift = useRef(new Animated.Value(0)).current;
  const jitter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (frozen) {
      drift.stopAnimation();
      jitter.stopAnimation();
      return;
    }
    let cancelled = false;
    const loops: Animated.CompositeAnimation[] = [];
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      const ease = Easing.inOut(Easing.sin);
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(drift, { toValue: 1, duration: 9000, easing: ease, useNativeDriver: true }),
            Animated.timing(drift, { toValue: 0, duration: 9000, easing: ease, useNativeDriver: true }),
          ]),
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(jitter, { toValue: 1, duration: 1400, easing: ease, useNativeDriver: true }),
            Animated.timing(jitter, { toValue: -1, duration: 1800, easing: ease, useNativeDriver: true }),
            Animated.timing(jitter, { toValue: 0, duration: 1200, easing: ease, useNativeDriver: true }),
          ]),
        ),
      );
      loops.forEach((l) => l.start());
    });
    return () => {
      cancelled = true;
      loops.forEach((l) => l.stop());
    };
  }, [frozen, drift, jitter]);

  const camera = {
    transform: [
      { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1.1] }) },
      { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-6, 8] }) },
      { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [2, -4] }) },
    ],
  };
  const follow = {
    transform: [
      { translateX: jitter.interpolate({ inputRange: [-1, 1], outputRange: [-3, 3] }) },
      { translateY: jitter.interpolate({ inputRange: [-1, 1], outputRange: [2, -2] }) },
    ],
  };

  return (
    <CoverFrame sourceAspect={4 / 3} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, camera]}>
        <Image
          source={poster}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessible={false}
          transition={0}
          cachePolicy={realFrames ? 'none' : undefined}
        />
        {hazardBoxes?.map((box) => (
          <DetectionOverlay key={box.label} box={box} labelInside={box.y < 0.15} />
        ))}
        {trackingBox && (
          <Animated.View style={[StyleSheet.absoluteFill, follow]} pointerEvents="none">
            <DetectionOverlay
              box={trackingBox}
              labelInside
              caption={confidence !== undefined ? `${Math.round(confidence * 100)}%` : undefined}
            />
          </Animated.View>
        )}
      </Animated.View>
    </CoverFrame>
  );
}
