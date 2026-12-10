import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { useTheme } from "../theme";

export interface BrandMarkProps {
  /** Width and height of the square emblem in dp. */
  size?: number;
  /** "primary" for light backgrounds, "light" for teal splash/dark backgrounds. */
  variant?: "light" | "primary";
}

/**
 * Dengue Watch public-health emblem: protective shield with water-droplet and leaf-check motif.
 */
export function BrandMark({
  size = 72,
  variant = "primary",
}: BrandMarkProps): React.ReactElement {
  const { colors } = useTheme();
  const isLight = variant === "light";

  const containerFill = isLight ? "rgba(255, 255, 255, 0.16)" : colors.primary;
  const containerStroke = isLight
    ? "rgba(255, 255, 255, 0.32)"
    : colors.primaryDark;
  const shieldFill = isLight ? colors.surface : colors.primarySoft;
  const dropletStroke = isLight ? colors.primary : colors.primary;
  const checkStroke = isLight ? colors.primaryLight : colors.primaryDark;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      accessibilityLabel="Dengue Watch emblem"
    >
      <Rect
        x={2}
        y={2}
        width={68}
        height={68}
        rx={20}
        fill={containerFill}
        stroke={containerStroke}
        strokeWidth={1.5}
      />
      <Path
        d="M36 14L52 20.5V34.5C52 45.2 45.1 53.6 36 57.5C26.9 53.6 20 45.2 20 34.5V20.5L36 14Z"
        fill={shieldFill}
      />
      <Path
        d="M36 22.5C36 22.5 29.5 30.2 29.5 35.2C29.5 38.8 32.4 41.7 36 41.7C39.6 41.7 42.5 38.8 42.5 35.2C42.5 30.2 36 22.5 36 22.5Z"
        fill="none"
        stroke={dropletStroke}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Path
        d="M31.8 47.2L35 50.2L41.5 43.8"
        fill="none"
        stroke={checkStroke}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={49.5} cy={22.5} r={2} fill={colors.primaryLight} />
    </Svg>
  );
}
