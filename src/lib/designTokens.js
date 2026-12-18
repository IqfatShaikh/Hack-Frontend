export const STITCH_COLORS = Object.freeze({
  primaryNavy: '#0B2545',
  secondaryBlue: '#134074',
  accentAqua: '#5B9BD5',
  lightBackground: '#DCEAF7',
  surface: '#F4F8FC',
  surfaceLow: '#EAF1FF',
  surfaceLowest: '#FFFFFF',
  onSurface: '#0B1C30',
  onSurfaceVariant: '#38485D',
  outline: '#68788F',
  outlineVariant: '#B7C8E1',
  success: '#16A34A',
  warning: '#F59E0B',
  critical: '#DC2626',
});

export const AQUANEX_COLORS = STITCH_COLORS;

export const AQUANEX_DESIGN_TOKENS = Object.freeze({
  colors: STITCH_COLORS,
  typography: {
    sans: 'var(--font-inter), system-ui, -apple-system, sans-serif',
    display: 'var(--font-poppins), var(--font-inter), system-ui, sans-serif',
    mono: 'var(--font-mono), ui-monospace, monospace',
  },
  spacing: {
    sectionY: 'py-12 sm:py-16',
    containerMax: 'max-w-7xl',
    cardPadding: 'p-6',
  },
  radii: {
    button: 'rounded-lg',
    card: 'rounded-xl',
    modal: 'rounded-2xl',
    pill: 'rounded-full',
  },
});
