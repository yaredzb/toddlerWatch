/**
 * Design tokens: the single source of truth for colour, type, spacing and shape.
 * Components read these through `useTheme()` so light and dark stay in step.
 */

export type ColorScheme = 'light' | 'dark';

export type Palette = {
  /** App background behind everything. Warm stone, never pure white. */
  background: string;
  /** Raised surfaces: cards, list groups, sheets. */
  surface: string;
  /** Recessed areas: inputs, tracks, image placeholders. */
  sunken: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  /** Text and icons placed on `accent` or on video. */
  onAccent: string;
  accent: string;
  accentWash: string;
  /** Status colours. Reserved for status, never for decoration. */
  ok: string;
  okWash: string;
  caution: string;
  cautionWash: string;
  danger: string;
  dangerWash: string;
  neutral: string;
  neutralWash: string;
  /** Overlays drawn on top of camera imagery. */
  scrim: string;
  video: string;
};

const light: Palette = {
  background: '#F3F1EC',
  surface: '#FBFAF7',
  sunken: '#E9E6DF',
  border: '#E0DCD3',
  borderStrong: '#CBC6BB',
  ink: '#1B2320',
  inkMuted: '#56605B',
  inkSubtle: '#7F8883',
  onAccent: '#FBFAF7',
  accent: '#24595D',
  accentWash: '#DDE9E7',
  ok: '#2D6A4C',
  okWash: '#DFEDE4',
  caution: '#8F5A0B',
  cautionWash: '#F4E8D2',
  danger: '#A4352A',
  dangerWash: '#F6E1DC',
  neutral: '#56605B',
  neutralWash: '#E6E3DC',
  scrim: 'rgba(16, 20, 18, 0.62)',
  video: '#151A18',
};

const dark: Palette = {
  background: '#111513',
  surface: '#191E1C',
  sunken: '#0C0F0E',
  border: '#272E2B',
  borderStrong: '#36403C',
  ink: '#E9EDEA',
  inkMuted: '#A2ABA6',
  inkSubtle: '#76807B',
  onAccent: '#0F1412',
  accent: '#86BDB6',
  accentWash: '#1C2F2D',
  ok: '#7CC39C',
  okWash: '#17291F',
  caution: '#E2B260',
  cautionWash: '#2E2412',
  danger: '#F08F80',
  dangerWash: '#341A16',
  neutral: '#A2ABA6',
  neutralWash: '#222826',
  scrim: 'rgba(8, 10, 9, 0.7)',
  video: '#0A0C0B',
};

export const palettes: Record<ColorScheme, Palette> = { light, dark };

export const fontFamily = {
  regular: 'AtkinsonHyperlegibleNext_400Regular',
  medium: 'AtkinsonHyperlegibleNext_500Medium',
  semibold: 'AtkinsonHyperlegibleNext_600SemiBold',
  bold: 'AtkinsonHyperlegibleNext_700Bold',
} as const;

/** Type scale. Sizes follow platform defaults so Dynamic Type stays comfortable. */
export const typeScale = {
  display: { fontFamily: fontFamily.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  title: { fontFamily: fontFamily.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  headline: { fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 23 },
  callout: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  calloutStrong: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  label: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  metric: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 24, letterSpacing: -0.2 },
} as const;

export type TypeVariant = keyof typeof typeScale;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

/** Corner radii. Kept modest: shape signals grouping, not softness. */
export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const layout = {
  screenPadding: 20,
  maxContentWidth: 560,
  minTouchTarget: 44,
  hairline: 1,
} as const;

export const motion = {
  fast: 120,
  base: 200,
  slow: 320,
} as const;
