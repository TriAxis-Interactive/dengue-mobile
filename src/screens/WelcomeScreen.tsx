import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/Button";
import { useTheme } from "../theme";

export interface WelcomeScreenProps {
  /** Triggered when the user taps the primary Get Started CTA. */
  onGetStarted: () => void;
}

type StepIconKind = "camera" | "pin" | "status";

interface WelcomeStep {
  id: string;
  icon: StepIconKind;
  title: string;
  description: string;
}

const WELCOME_STEPS: readonly WelcomeStep[] = [
  {
    id: "capture",
    icon: "camera",
    title: "Capture a site",
    description:
      "Photograph standing water or potential mosquito breeding areas.",
  },
  {
    id: "location",
    icon: "pin",
    title: "Add location context",
    description: "Share district and coordinates to help guide inspections.",
  },
  {
    id: "status",
    icon: "status",
    title: "Follow status updates",
    description: "Check your submitted reports as analysis becomes available.",
  },
];

function StepIcon({ kind }: { kind: StepIconKind }): React.ReactElement {
  const { colors } = useTheme();

  if (kind === "camera") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M4 7.5C4 6.4 4.9 5.5 6 5.5H8.2L9.6 3.8C9.9 3.4 10.4 3.2 10.9 3.2H13.1C13.6 3.2 14.1 3.4 14.4 3.8L15.8 5.5H18C19.1 5.5 20 6.4 20 7.5V17.5C20 18.6 19.1 19.5 18 19.5H6C4.9 19.5 4 18.6 4 17.5V7.5Z"
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <Circle
          cx={12}
          cy={12.5}
          r={3.2}
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.9}
        />
      </Svg>
    );
  }

  if (kind === "pin") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M12 20.5C12 20.5 18 14.9 18 9.8C18 6.4 15.3 3.7 12 3.7C8.7 3.7 6 6.4 6 9.8C6 14.9 12 20.5 12 20.5Z"
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <Circle
          cx={12}
          cy={9.8}
          r={2.4}
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.9}
        />
      </Svg>
    );
  }

  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect
        x={5}
        y={4.5}
        width={14}
        height={16}
        rx={2.5}
        fill="none"
        stroke={colors.primary}
        strokeWidth={1.9}
      />
      <Path
        d="M9 4.5H15V3.5C15 2.9 14.6 2.5 14 2.5H10C9.4 2.5 9 2.9 9 3.5V4.5Z"
        fill={colors.primary}
      />
      <Path
        d="M8.5 13L10.8 15.2L15.6 10.3"
        fill="none"
        stroke={colors.primary}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Simple public-health welcome screen introducing Dengue Watch before entering the app.
 */
export function WelcomeScreen({
  onGetStarted,
}: WelcomeScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: layout.screenPaddingHorizontal,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: layout.maxContentWidth }]}>
          {/* Header brand row */}
          <View style={styles.brandRow}>
            <View style={styles.brandIdentity}>
              <BrandMark variant="primary" size={44} />
              <Text
                style={[
                  typography.h3,
                  {
                    color: colors.textPrimary,
                    marginLeft: spacing.sm,
                  },
                ]}
              >
                Dengue Watch
              </Text>
            </View>

            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xxs + 2,
                },
              ]}
            >
              <Text style={[typography.label, { color: colors.primaryDark }]}>
                Sri Lanka
              </Text>
            </View>
          </View>

          {/* Hero copy */}
          <View style={{ marginTop: spacing.xxl }}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              Help protect your community from dengue
            </Text>
            <Text
              style={[
                typography.subtitle,
                {
                  color: colors.textSecondary,
                  marginTop: spacing.sm,
                },
              ]}
            >
              Report potential mosquito breeding sites in seconds so public
              health teams can inspect and respond faster.
            </Text>
          </View>

          {/* How it works card */}
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.xl,
              },
            ]}
          >
            <Text
              style={[
                typography.label,
                {
                  color: colors.primaryDark,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                  marginBottom: spacing.md,
                },
              ]}
            >
              How it works
            </Text>

            {WELCOME_STEPS.map((step, index) => {
              const isLast = index === WELCOME_STEPS.length - 1;
              return (
                <View
                  key={step.id}
                  style={[
                    styles.stepRow,
                    !isLast && {
                      marginBottom: spacing.md,
                      paddingBottom: spacing.md,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconTile,
                      {
                        backgroundColor: colors.primarySoft,
                        borderRadius: radii.md,
                        marginRight: spacing.md,
                      },
                    ]}
                  >
                    <StepIcon kind={step.icon} />
                  </View>

                  <View style={styles.stepText}>
                    <Text
                      style={[
                        typography.bodyMedium,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {step.title}
                    </Text>
                    <Text
                      style={[
                        typography.body,
                        {
                          color: colors.textSecondary,
                          marginTop: spacing.xxs,
                        },
                      ]}
                    >
                      {step.description}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Bottom CTA */}
          <View style={[styles.ctaBlock, { marginTop: spacing.xl }]}>
            <Button
              title="Get Started"
              onPress={onGetStarted}
              fullWidth
              testID="welcome-get-started"
            />
            <Text
              style={[
                typography.caption,
                styles.caption,
                {
                  color: colors.textMuted,
                  marginTop: spacing.sm,
                },
              ]}
            >
              Built for Sri Lanka&apos;s Dengue Early-Warning community program.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    alignItems: "center",
  },
  container: {
    width: "100%",
    flex: 1,
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandIdentity: {
    flexDirection: "row",
    alignItems: "center",
  },
  badge: {
    borderWidth: 1,
  },
  card: {
    borderWidth: 1,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconTile: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    flex: 1,
  },
  ctaBlock: {
    paddingTop: 8,
  },
  caption: {
    textAlign: "center",
  },
});
