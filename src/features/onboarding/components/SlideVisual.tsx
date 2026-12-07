import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { CoverFrame, Icon, Text, toneColors, useTheme } from '../../../design';
import { DetectionOverlay } from '../../alerts/components/DetectionOverlay';
import type { OnboardingSlide } from '../slides';

type Props = { slide: OnboardingSlide; height: number; rounded: boolean };

/** Height of the part of the preview card that hangs below the photo. */
export const PREVIEW_OVERHANG = 40;

/** Photo plus a floating card showing the real UI it leads to. */
export function SlideVisual({ slide, height, rounded }: Props) {
  const theme = useTheme();
  const tone = toneColors(theme, slide.preview.tone);

  return (
    <View style={{ height, marginBottom: PREVIEW_OVERHANG }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: rounded ? theme.radius.lg : 0, overflow: 'hidden', backgroundColor: theme.color.video }]}>
        <CoverFrame sourceAspect={slide.imageAspect} focus={slide.focus} style={StyleSheet.absoluteFill}>
          <Image source={slide.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          {slide.boxes?.map((box) => <DetectionOverlay key={box.label} box={box} />)}
        </CoverFrame>
      </View>

      <View
        accessible
        accessibilityLabel={`Example: ${slide.preview.title}. ${slide.preview.detail}`}
        style={[
          styles.card,
          {
            bottom: -PREVIEW_OVERHANG,
            backgroundColor: theme.color.surface,
            borderColor: theme.color.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <Icon name={slide.preview.icon} size={22} color={tone.fg} />
        <View style={styles.text}>
          <Text variant="caption" style={{ color: tone.fg }} numberOfLines={1}>
            {slide.preview.eyebrow}
          </Text>
          <Text variant="bodyStrong" numberOfLines={1}>
            {slide.preview.title}
          </Text>
          <Text variant="callout" color="muted" numberOfLines={1}>
            {slide.preview.detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderWidth: 1 },
  text: { flex: 1, gap: 1 },
});
