import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/Button";
import { useTheme } from "../theme";

export interface HomeScreenProps {
  onBackToWelcome?: () => void;
}

/**
 * Minimal landing placeholder after WelcomeScreen until reporting dashboard flows are built.
 */
export function HomeScreen({
  onBackToWelcome,
}: HomeScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <StatusBar style="dark" />

      <View
        style={[
          styles.wrapper,
          { paddingHorizontal: layout.screenPaddingHorizontal },
        ]}
      >
        <View
          style={[
            styles.card,
            shadows.card,
            {
              maxWidth: layout.maxContentWidth,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.lg,
              padding: spacing.xl,
            },
          ]}
        >
          <BrandMark variant="primary" size={56} />

          <Text
            style={[
              typography.h2,
              { color: colors.textPrimary, marginTop: spacing.md },
            ]}
          >
            Dengue Watch
          </Text>

          <Text
            style={[
              typography.body,
              {
                color: colors.textSecondary,
                marginTop: spacing.xs,
                marginBottom: spacing.xl,
              },
            ]}
          >
            Welcome! The reporting dashboard and camera flows are not built yet.
          </Text>

          {onBackToWelcome ? (
            <Button
              title="Back to Welcome"
              variant="secondary"
              onPress={onBackToWelcome}
              fullWidth
            />
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  wrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    borderWidth: 1,
    alignItems: "flex-start",
  },
});
