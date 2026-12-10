import type { TextStyle } from "react-native";

export const fontSizes = {
  caption: 12,
  label: 13,
  body: 15,
  subtitle: 16,
  button: 16,
  h3: 18,
  h2: 22,
  h1: 26,
  display: 32,
} as const;

export const lineHeights = {
  caption: 16,
  label: 18,
  body: 22,
  subtitle: 24,
  button: 20,
  h3: 24,
  h2: 28,
  h1: 32,
  display: 38,
} as const;

export const fontWeights = {
  regular: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
};

export type TypographyVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "subtitle"
  | "body"
  | "bodyMedium"
  | "label"
  | "caption"
  | "button";

export const typography: Record<TypographyVariant, TextStyle> = {
  display: {
    fontSize: fontSizes.display,
    lineHeight: lineHeights.display,
    fontWeight: fontWeights.bold,
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: fontSizes.h1,
    lineHeight: lineHeights.h1,
    fontWeight: fontWeights.bold,
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: fontSizes.h2,
    lineHeight: lineHeights.h2,
    fontWeight: fontWeights.semibold,
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: fontSizes.h3,
    lineHeight: lineHeights.h3,
    fontWeight: fontWeights.semibold,
  },
  subtitle: {
    fontSize: fontSizes.subtitle,
    lineHeight: lineHeights.subtitle,
    fontWeight: fontWeights.regular,
  },
  body: {
    fontSize: fontSizes.body,
    lineHeight: lineHeights.body,
    fontWeight: fontWeights.regular,
  },
  bodyMedium: {
    fontSize: fontSizes.body,
    lineHeight: lineHeights.body,
    fontWeight: fontWeights.medium,
  },
  label: {
    fontSize: fontSizes.label,
    lineHeight: lineHeights.label,
    fontWeight: fontWeights.semibold,
  },
  caption: {
    fontSize: fontSizes.caption,
    lineHeight: lineHeights.caption,
    fontWeight: fontWeights.regular,
  },
  button: {
    fontSize: fontSizes.button,
    lineHeight: lineHeights.button,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.1,
  },
};
