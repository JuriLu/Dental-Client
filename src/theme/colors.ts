/**
 * ManaDent palette — purple gradient brand, light UI.
 * The app is light-only (app.json `userInterfaceStyle: "light"`), so these are static values.
 * Never hardcode a hex outside src/theme.
 */
export const colors = {
  // Brand
  primary: '#4318D1',
  primaryDark: '#2A0E8F',
  primaryDeep: '#1C0866',
  accent: '#A3449A', // magenta end of the gradient
  gold: '#A97C10', // end of the hover glow / gradient; dark enough for white text
  primarySoft: '#EEEAFD', // lavender tint: selected rows, icon tiles, soft buttons
  primarySoftBorder: '#D8CFF8',

  // Surfaces
  background: '#F6F5FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F0F7',
  border: '#E4E2EE',
  borderStrong: '#CBC6DD',
  overlay: 'rgba(16, 10, 40, 0.45)',

  // Text
  text: '#1B1530',
  textSecondary: '#5E5873',
  textMuted: '#8A849C',
  onPrimary: '#FFFFFF',
  onPrimaryMuted: 'rgba(255, 255, 255, 0.72)',
  onPrimarySubtle: 'rgba(255, 255, 255, 0.14)', // translucent fills on the gradient

  // Feedback
  success: '#15803D',
  successSoft: '#E6F6EC',
  warning: '#B7791F',
  warningSoft: '#FDF4DC',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  info: '#1D5FD6',
  infoSoft: '#E8F0FE',
  neutral: '#5E5873',
  neutralSoft: '#EFEEF4',

  // Light wash over a coloured background, for a row under the pointer
  highlight: 'rgba(255, 255, 255, 0.55)',

  // Duplicated pro-formas
  duplicate: '#2E9BE6', // light blue of the DUPLICATED chip
} as const;

/** Brand gradient (deep indigo → violet → magenta), used for headers, sidebar and primary buttons. */
export const gradients = {
  brand: {
    colors: [colors.primaryDeep, colors.primary, colors.accent] as const,
    locations: [0, 0.62, 1] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  button: {
    colors: [colors.primary, '#6A2BD9', colors.accent] as const,
    locations: [0, 0.7, 1] as const,
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
  },
  /** Hover fill of the activate / deactivate button. */
  accent: {
    colors: [colors.primary, colors.gold] as const,
    locations: [0, 1] as const,
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
  },
  /** Behind the duplicates folded under a pro-forma: soft purple to pink. */
  duplicates: {
    colors: ['#ECE5FD', '#FBE4F3'] as const,
    locations: [0, 1] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  sidebar: {
    colors: [colors.primaryDeep, colors.primaryDark, colors.primary] as const,
    locations: [0, 0.55, 1] as const,
    start: { x: 0, y: 0 },
    end: { x: 0.4, y: 1 },
  },
} as const;

/** Tones shared by badges, banners and status chips. */
export const tones = {
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
  primary: { fg: colors.primary, bg: colors.primarySoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
} as const;

export type Tone = keyof typeof tones;

/** Appointment status → tone (legend colours match the calendar dots). */
export const appointmentStatusTone = {
  scheduled: 'warning',
  confirmed: 'info',
  completed: 'success',
  cancelled: 'danger',
  no_show: 'neutral',
} as const satisfies Record<string, Tone>;
