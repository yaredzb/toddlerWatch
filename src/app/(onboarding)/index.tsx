import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text, useTheme } from '../../design';
import { PageDots } from '../../features/onboarding/components/PageDots';
import { SlideVisual } from '../../features/onboarding/components/SlideVisual';
import { onboardingSlides } from '../../features/onboarding/slides';

/** Wide layouts (tablets, web) get a centred column with a framed image. */
const WIDE_BREAKPOINT = 640;

export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scroller = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const wide = width >= WIDE_BREAKPOINT;
  const pageWidth = Math.min(width, theme.layout.maxContentWidth);
  // The photo absorbs whatever height the copy and buttons leave, so no gap opens up on tall phones.
  const reserved = 370 + insets.bottom + (wide ? insets.top + theme.space.lg : 0);
  const visualHeight = Math.round(Math.max(240, Math.min(height - reserved, wide ? 560 : 640)));
  const last = index === onboardingSlides.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (next !== index && next >= 0 && next < onboardingSlides.length) setIndex(next);
  };

  const goTo = (i: number) => {
    scroller.current?.scrollTo({ x: i * pageWidth, animated: true });
    setIndex(i);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.color.background, paddingTop: wide ? insets.top + theme.space.lg : 0 }]}>
      <View style={[styles.column, { width: pageWidth }]}>
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          style={styles.pager}
          accessibilityRole="adjustable"
          accessibilityLabel="Introduction"
        >
          {onboardingSlides.map((slide) => (
            <View key={slide.key} style={{ width: pageWidth }}>
              <SlideVisual slide={slide} height={visualHeight + (wide ? 0 : insets.top)} rounded={wide} />
              <View style={[styles.copy, { paddingHorizontal: theme.layout.screenPadding, gap: theme.space.sm }]}>
                <Text variant="display" accessibilityRole="header">
                  {slide.title}
                </Text>
                <Text variant="body" color="muted">
                  {slide.body}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Brand and skip sit over the photo. */}
        <View style={[styles.topBar, { top: (wide ? 0 : insets.top) + 12, left: 16, right: 16 }]} pointerEvents="box-none">
          <View style={[styles.brand, { backgroundColor: theme.color.surface, borderRadius: theme.radius.pill }]}>
            <Icon name="eye-outline" size={18} color={theme.color.accent} />
            <Text variant="calloutStrong">ToddlerWatch</Text>
          </View>
          {!last && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip introduction"
              onPress={() => goTo(onboardingSlides.length - 1)}
              hitSlop={10}
              style={[styles.skip, { backgroundColor: theme.color.scrim, borderRadius: theme.radius.pill }]}
            >
              <Text variant="calloutStrong" style={styles.skipText}>
                Skip
              </Text>
            </Pressable>
          )}
        </View>

        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: theme.layout.screenPadding,
              paddingBottom: insets.bottom + theme.space.lg,
              gap: theme.space.lg,
            },
          ]}
        >
          <View style={styles.dots}>
            <PageDots count={onboardingSlides.length} index={index} />
          </View>
          <Button
            label={last ? 'Get started' : 'Next'}
            icon="arrow-right"
            iconPosition="right"
            onPress={() => (last ? router.push('/sign-in') : goTo(index + 1))}
          />
          <Button label="I already have an account" variant="ghost" onPress={() => router.push('/sign-in')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  column: { flex: 1 },
  pager: { flex: 1 },
  copy: { paddingTop: 24 },
  topBar: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7 },
  skip: { paddingHorizontal: 14, paddingVertical: 7 },
  skipText: { color: '#FFFFFF' },
  footer: { alignItems: 'stretch' },
  dots: { alignItems: 'center' },
});
