import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { useTheme } from "../theme";

export type MainTab = "home" | "camera" | "history";

export interface BottomTabBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  queuedCount?: number;
}

function TabIcon({
  tab,
  color,
}: {
  tab: MainTab;
  color: string;
}): React.ReactElement {
  if (tab === "home") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M4 10.5L12 4L20 10.5V19.5C20 20.1 19.6 20.5 19 20.5H14.5V14.5H9.5V20.5H5C4.4 20.5 4 20.1 4 19.5V10.5Z"
          fill="none"
          stroke={color}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (tab === "camera") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M4 7.5C4 6.4 4.9 5.5 6 5.5H8.2L9.6 3.8C9.9 3.4 10.4 3.2 10.9 3.2H13.1C13.6 3.2 14.1 3.4 14.4 3.8L15.8 5.5H18C19.1 5.5 20 6.4 20 7.5V17.5C20 18.6 19.1 19.5 18 19.5H6C4.9 19.5 4 18.6 4 17.5V7.5Z"
          fill="none"
          stroke={color}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <Circle
          cx={12}
          cy={12.5}
          r={3.2}
          fill="none"
          stroke={color}
          strokeWidth={1.9}
        />
      </Svg>
    );
  }

  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect
        x={5}
        y={4}
        width={14}
        height={16}
        rx={2.5}
        fill="none"
        stroke={color}
        strokeWidth={1.9}
      />
      <Path
        d="M9 9H15M9 13H15M9 17H13"
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const TAB_ITEMS: readonly { key: MainTab; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "camera", label: "Report" },
  { key: "history", label: "History" },
];

/**
 * Accessible bottom navigation bar for Home, Report (Camera), and History.
 */
export function BottomTabBar({
  activeTab,
  onSelectTab,
  queuedCount = 0,
}: BottomTabBarProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        shadows.elevated,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.xs),
          paddingTop: spacing.xs,
          paddingHorizontal: spacing.sm,
        },
      ]}
    >
      <View style={[styles.row, { maxWidth: layout.maxContentWidth }]}>
        {TAB_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          const tint = isActive ? colors.primary : colors.textMuted;

          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
              style={({ pressed }) => [
                styles.tabButton,
                {
                  minHeight: layout.minTouchTarget,
                  borderRadius: radii.md,
                  backgroundColor: isActive
                    ? colors.primarySoft
                    : "transparent",
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={styles.iconBox}>
                <TabIcon tab={item.key} color={tint} />
                {item.key === "history" && queuedCount > 0 ? (
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: colors.warning,
                        borderRadius: radii.pill,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        styles.badgeText,
                        { color: colors.textOnPrimary },
                      ]}
                    >
                      {queuedCount > 9 ? "9+" : queuedCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  typography.caption,
                  {
                    color: tint,
                    fontWeight: isActive ? "600" : "500",
                    marginTop: 2,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    alignItems: "center",
  },
  row: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  iconBox: {
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -12,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
  },
});
