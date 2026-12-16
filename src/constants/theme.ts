import '@/global.css';

import { Platform } from 'react-native';

/** One light palette: the app stays white even when the phone is in dark mode. */
export const Colors = {
  text: '#10201A',
  background: '#ffffff',
  backgroundElement: '#F1F5F3',
  backgroundSelected: '#DDE7E2',
  textSecondary: '#56615B',
  accent: '#047857',
  onAccent: '#ffffff',
  danger: '#C4281C',
  gold: '#8A5A0B',
  muscle: '#E02D22',
  muscleLight: '#F4A8A2',
  body: '#CBD5D0',
} as const;

export type ThemeColor = keyof typeof Colors;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
