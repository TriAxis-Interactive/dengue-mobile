import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandMark } from "../components/BrandMark";
import { useTheme } from "../theme";

export interface SplashScreenProps {
  /** Called after the branded splash completes its display and fade-out. */
  onFinish: () => void;
  /** Total time before transitioning to the welcome screen. */
  durationMs?: number;
}

const PROGRESS_TRACK_WIDTH = 160;

/**
 * Branded Dengue Watch splash screen with animated entrance and progress bar.
 */
export function SplashScreen({
  onFinish,
  durationMs = 1800,
}: SplashScreenProps): React.ReactElement {
  const { colors, radii, spacing, typography } = useTheme();

  const [{ containerOpacity, heroOpacity, heroScale, progressAnim }] = useState(
    () => ({
      containerOpacity: new Animated.Value(1),
      heroOpacity: new Animated.Value(0),
      heroScale: new Animated.Value(0.92),
      progressAnim: new Animated.Value(0),
    }),
  );

  useEffect(() => {
    let isMounted = true;
    const holdDuration = Math.max(durationMs - 260, 400);

    Animated.parallel([
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(heroScale, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: holdDuration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const exitTimer = setTimeout(() => {
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && isMounted) {
          onFinish();
        }
      });
    }, holdDuration);

    return () => {
      isMounted = false;
      clearTimeout(exitTimer);
    };
  }, [
    containerOpacity,
    durationMs,
    heroOpacity,
    heroScale,
    onFinish,
    progressAnim,
  ]);

  const progressTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-PROGRESS_TRACK_WIDTH, 0],
  });

  return (
    <Animated.View
      style={[
        styles.root,
        {
          backgroundColor: colors.primary,
          opacity: containerOpacity,
        },
      ]}
    >
      <StatusBar style="light" />

      {/* Subtle geometric backdrop accents */}
      <View
        pointerEvents="none"
        style={[
          styles.orbTopRight,
          { backgroundColor: "rgba(255, 255, 255, 0.06)" },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbBottomLeft,
          { backgroundColor: "rgba(255, 255, 255, 0.05)" },
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContent}>
          <Animated.View
            style={[
              styles.heroBlock,
              {
                opacity: heroOpacity,
                transform: [{ scale: heroScale }],
              },
            ]}
          >
            <BrandMark variant="light" size={96} />

            <Text
              style={[
                typography.display,
                styles.title,
                {
                  color: colors.textOnPrimary,
                  marginTop: spacing.lg,
                },
              ]}
            >
              Dengue Watch
            </Text>

            <Text
              style={[
                typography.subtitle,
                styles.subtitle,
                {
                  color: colors.textOnPrimaryMuted,
                  marginTop: spacing.xs,
                },
              ]}
            >
              Community Dengue Prevention · Sri Lanka
            </Text>
          </Animated.View>
        </View>

        <View
          style={[
            styles.footer,
            { paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
          ]}
        >
          <View
            style={[
              styles.progressTrack,
              {
                width: PROGRESS_TRACK_WIDTH,
                borderRadius: radii.pill,
                backgroundColor: "rgba(255, 255, 255, 0.22)",
              },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: PROGRESS_TRACK_WIDTH,
                  borderRadius: radii.pill,
                  backgroundColor: colors.textOnPrimary,
                  transform: [{ translateX: progressTranslateX }],
                },
              ]}
            />
          </View>

          <Text
            style={[
              typography.caption,
              {
                color: colors.textOnPrimaryMuted,
                marginTop: spacing.sm,
              },
            ]}
          >
            Public Health Early-Warning
          </Text>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },
  safeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  heroBlock: {
    alignItems: "center",
  },
  title: {
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
  },
  progressTrack: {
    height: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
  },
  orbTopRight: {
    position: "absolute",
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbBottomLeft: {
    position: "absolute",
    bottom: -110,
    left: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
});
