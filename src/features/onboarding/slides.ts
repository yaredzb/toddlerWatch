import type { ImageSourcePropType } from 'react-native';
import type { IconName, Tone } from '../../design';
import type { DetectionBox } from '../../domain/types';
import { mockImages } from '../../mocks/fixtures';

export type OnboardingSlide = {
  key: string;
  image: ImageSourcePropType;
  /** Source aspect ratio, so detection boxes line up. */
  imageAspect: number;
  focus?: { x: number; y: number };
  boxes?: DetectionBox[];
  title: string;
  body: string;
  preview: { tone: Tone; icon: IconName; eyebrow: string; title: string; detail: string };
};

export const onboardingSlides: OnboardingSlide[] = [
  {
    key: 'watch',
    image: mockImages.onboardingHero,
    imageAspect: 3 / 4,
    title: 'A watchful companion at playtime',
    body: 'The robot patrols the playroom and keeps your toddler in view while you are nearby.',
    preview: { tone: 'ok', icon: 'eye-outline', eyebrow: 'Live', title: 'Watching Mia', detail: 'In view for 26 min · Rug, centre' },
  },
  {
    key: 'explain',
    image: mockImages.hazardCleaner,
    imageAspect: 4 / 3,
    focus: { x: 0.62, y: 0.55 },
    boxes: [
      { label: 'Mia', x: 0.15, y: 0.28, width: 0.495, height: 0.52, kind: 'child' },
      { label: 'Cleaning spray', x: 0.7, y: 0.47, width: 0.105, height: 0.345, kind: 'hazard' },
    ],
    title: 'Alerts that explain themselves',
    body: 'See what was detected, how sure the system is, and the one thing to do next.',
    preview: { tone: 'danger', icon: 'alert-outline', eyebrow: 'High risk · 86% confident', title: 'Cleaning spray within reach', detail: 'Put the bottle out of reach.' },
  },
  {
    key: 'honest',
    image: mockImages.emptyRoom,
    imageAspect: 4 / 3,
    focus: { x: 0.35, y: 0.5 },
    title: 'Honest when it can’t see',
    body: 'If it loses sight of your child or the connection drops, you will know. It never assumes all is well.',
    preview: { tone: 'caution', icon: 'eye-off-outline', eyebrow: 'Tracking', title: 'Mia is out of view', detail: 'Not seen for 40 s. The robot is searching.' },
  },
];
