import type { Theme } from './theme';

/**
 * Semantic tones. Components take a tone, never a raw colour,
 * so warning colours stay reserved for status.
 */
export type Tone = 'ok' | 'caution' | 'danger' | 'neutral' | 'accent';

export function toneColors(theme: Theme, tone: Tone): { fg: string; wash: string } {
  const c = theme.color;
  switch (tone) {
    case 'ok':
      return { fg: c.ok, wash: c.okWash };
    case 'caution':
      return { fg: c.caution, wash: c.cautionWash };
    case 'danger':
      return { fg: c.danger, wash: c.dangerWash };
    case 'accent':
      return { fg: c.accent, wash: c.accentWash };
    case 'neutral':
    default:
      return { fg: c.neutral, wash: c.neutralWash };
  }
}
