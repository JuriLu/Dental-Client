import type { TextStyle } from 'react-native';

import { colors } from './colors';

/** 4-point grid. 12 and 20 are named steps because the references use them constantly. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  ms: 12,
  md: 16,
  ml: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

/** `boxShadow` strings (works on Android new architecture and web). */
export const shadows = {
  card: '0 1px 3px rgba(27, 21, 48, 0.06)',
  raised: '0 6px 18px rgba(67, 24, 209, 0.14)',
  overlay: '0 12px 32px rgba(16, 10, 40, 0.22)',
  focus: '0 0 0 3px rgba(67, 24, 209, 0.18)',
  // Button hover: purple on the left fading into gold on the right.
  glow: '-6px 4px 16px rgba(67, 24, 209, 0.34), 6px 4px 16px rgba(214, 160, 35, 0.46)',
  // A button that glows at rest.
  glowStrong: '-4px 2px 20px rgba(67, 24, 209, 0.55), 6px 2px 20px rgba(163, 68, 154, 0.5)',
  glowDanger: '0 4px 16px rgba(198, 40, 40, 0.42)',
} as const;

export const motion = {
  fast: 150,
  base: 250,
  slow: 400,
} as const;

/** Named text styles. Screens use <AppText variant="…">, never raw font sizes. */
export const type = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.2 },
  headline: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  fine: { fontSize: 10, lineHeight: 14, fontWeight: '300', letterSpacing: 0.3 },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  stat: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Text colour roles for <AppText tone="…">. */
export const textTones = {
  default: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  primary: colors.primary,
  onPrimary: colors.onPrimary,
  onPrimaryMuted: colors.onPrimaryMuted,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
} as const;

export type TextTone = keyof typeof textTones;

export const layout = {
  /** ≥ this width: sidebar navigation instead of bottom tabs (web). */
  wideBreakpoint: 1024,
  /** ≥ this width: two-column forms and tables become comfortable. */
  mediumBreakpoint: 768,
  sidebarWidth: 248,
  maxContentWidth: 1180,
  maxFormWidth: 720,
  /** Minimum touch target. */
  hitTarget: 44,
  inputHeight: 48,
} as const;
