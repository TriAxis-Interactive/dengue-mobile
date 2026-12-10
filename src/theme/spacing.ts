export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  section: 48,
} as const;

export const layout = {
  screenPaddingHorizontal: 20,
  maxContentWidth: 480,
  minTouchTarget: 48,
  buttonHeight: 52,
} as const;

export type Spacing = typeof spacing;
export type Layout = typeof layout;
