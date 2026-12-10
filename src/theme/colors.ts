export const palette = {
  teal900: "#063F34",
  teal800: "#095E4D",
  teal700: "#0D7C66",
  teal600: "#1B9C85",
  teal200: "#B7DFD6",
  teal50: "#E6F4F1",

  neutral950: "#102A26",
  neutral700: "#4B635E",
  neutral500: "#6E847F",
  neutral300: "#C1D5CF",
  neutral200: "#DCE7E4",
  neutral100: "#EDF3F1",
  neutral50: "#F5F8F7",
  white: "#FFFFFF",

  green700: "#15803D",
  green50: "#E8F7EE",
  amber700: "#B45309",
  amber50: "#FEF3C7",
  red700: "#B91C1C",
  red50: "#FEE2E2",
} as const;

export const colors = {
  primary: palette.teal700,
  primaryDark: palette.teal800,
  primaryLight: palette.teal600,
  primarySoft: palette.teal50,
  primaryBorder: palette.teal200,

  background: palette.neutral50,
  surface: palette.white,
  surfaceMuted: palette.neutral100,

  textPrimary: palette.neutral950,
  textSecondary: palette.neutral700,
  textMuted: palette.neutral500,
  textOnPrimary: palette.white,
  textOnPrimaryMuted: "rgba(255, 255, 255, 0.86)",

  border: palette.neutral200,
  borderStrong: palette.neutral300,

  success: palette.green700,
  successSoft: palette.green50,
  warning: palette.amber700,
  warningSoft: palette.amber50,
  danger: palette.red700,
  dangerSoft: palette.red50,
  info: "#0F766E",
  infoSoft: palette.teal50,

  shadow: "#092B24",
} as const;

export type ThemeColors = typeof colors;
