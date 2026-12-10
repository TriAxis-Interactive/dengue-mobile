import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useTheme } from "../theme";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Accessible rounded button meeting the 48dp+ touch target guideline.
 */
export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  testID,
  style,
}: ButtonProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => {
        const backgroundColor =
          variant === "primary"
            ? pressed
              ? colors.primaryDark
              : colors.primary
            : variant === "secondary"
              ? pressed
                ? colors.primarySoft
                : colors.surface
              : pressed
                ? colors.surfaceMuted
                : "transparent";

        const borderColor =
          variant === "secondary" ? colors.primaryBorder : "transparent";

        return [
          styles.base,
          {
            minHeight: layout.buttonHeight,
            minWidth: layout.minTouchTarget,
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.sm,
            borderRadius: radii.md,
            backgroundColor,
            borderColor,
            borderWidth: variant === "secondary" ? 1.5 : 0,
            width: fullWidth ? "100%" : undefined,
            opacity: disabled ? 0.55 : pressed ? 0.94 : 1,
          },
          variant === "primary" && !disabled ? shadows.button : shadows.none,
          style,
        ];
      }}
    >
      <Text
        style={[
          typography.button,
          {
            color:
              variant === "primary" ? colors.textOnPrimary : colors.primary,
          },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
});
