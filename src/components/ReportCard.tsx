import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { resolveMediaUrl } from "../services/api";
import { useTheme } from "../theme";
import {
  getCnnLabelText,
  getDistrictLabel,
  getReportStatusMeta,
  type CnnLabel,
  type Report,
  type ReportStatus,
} from "../types/contract";

export interface ReportCardProps {
  report: Report;
  onPress: (report: Report) => void;
}

function getStatusColors(
  status: ReportStatus,
  colors: ReturnType<typeof useTheme>["colors"],
): { bg: string; text: string } {
  switch (status) {
    case "analyzed":
    case "closed":
      return { bg: colors.successSoft, text: colors.success };
    case "rejected":
      return { bg: colors.dangerSoft, text: colors.danger };
    case "analyzing":
      return { bg: colors.warningSoft, text: colors.warning };
    case "queued":
    case "submitted":
      return { bg: colors.infoSoft, text: colors.info };
  }
}

function getCnnColors(
  label: CnnLabel,
  colors: ReturnType<typeof useTheme>["colors"],
): { bg: string; text: string } {
  switch (label) {
    case "breeding_likely":
      return { bg: colors.warningSoft, text: colors.warning };
    case "breeding_unlikely":
      return { bg: colors.successSoft, text: colors.success };
    case "invalid_image":
      return { bg: colors.dangerSoft, text: colors.danger };
    case "uncertain":
      return { bg: colors.surfaceMuted, text: colors.textSecondary };
  }
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PhotoFallbackIcon({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Rect
        x={3}
        y={5}
        width={18}
        height={14}
        rx={2.5}
        fill="none"
        stroke={color}
        strokeWidth={1.7}
      />
      <Path
        d="M7 15.5L10.5 11.8L13.2 14.5L15.6 12.2L18.5 15.5"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Summary card for a citizen breeding-site report in history and dashboard lists.
 */
export function ReportCard({
  report,
  onPress,
}: ReportCardProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);

  const photoUri = resolveMediaUrl(report.photoUrl);
  const statusMeta = getReportStatusMeta(report.status);
  const statusColors = getStatusColors(report.status, colors);
  const cnnColors = report.cnn ? getCnnColors(report.cnn.label, colors) : null;

  const locationTitle = report.districtCode
    ? getDistrictLabel(report.districtCode)
    : `${report.location.latitude.toFixed(4)}, ${report.location.longitude.toFixed(4)}`;

  return (
    <Pressable
      onPress={() => onPress(report)}
      accessibilityRole="button"
      accessibilityLabel={`Open report in ${locationTitle}, status ${statusMeta.label}`}
      style={({ pressed }) => [
        styles.card,
        shadows.card,
        {
          minHeight: layout.minTouchTarget,
          backgroundColor: colors.surface,
          borderColor: pressed ? colors.primaryBorder : colors.border,
          borderRadius: radii.lg,
          padding: spacing.md,
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.thumbnail,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radii.md,
            borderColor: colors.border,
            marginRight: spacing.md,
          },
        ]}
      >
        {photoUri && !imageFailed ? (
          <Image
            source={{ uri: photoUri }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <PhotoFallbackIcon color={colors.textMuted} />
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            numberOfLines={1}
            style={[
              typography.bodyMedium,
              styles.titleText,
              { color: colors.textPrimary, marginRight: spacing.xs },
            ]}
          >
            {locationTitle}
          </Text>

          <View
            style={[
              styles.pill,
              {
                backgroundColor: statusColors.bg,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.xs + 2,
                paddingVertical: 3,
              },
            ]}
          >
            <Text style={[typography.caption, { color: statusColors.text }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <Text
          numberOfLines={1}
          style={[
            typography.caption,
            { color: colors.textMuted, marginTop: 2 },
          ]}
        >
          {formatShortDate(report.createdAt)} ·{" "}
          {report.location.latitude.toFixed(4)},{" "}
          {report.location.longitude.toFixed(4)}
        </Text>

        {report.notes ? (
          <Text
            numberOfLines={2}
            style={[
              typography.body,
              { color: colors.textSecondary, marginTop: spacing.xs },
            ]}
          >
            {report.notes}
          </Text>
        ) : null}

        <View style={[styles.footerRow, { marginTop: spacing.xs }]}>
          {report.cnn && cnnColors ? (
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: cnnColors.bg,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.xs + 2,
                  paddingVertical: 3,
                },
              ]}
            >
              <Text style={[typography.caption, { color: cnnColors.text }]}>
                CNN: {getCnnLabelText(report.cnn.label)} (
                {Math.round(report.cnn.confidence * 100)}%)
              </Text>
            </View>
          ) : (
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {report.status === "rejected" || report.status === "closed"
                ? statusMeta.description
                : "CNN analysis pending"}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderWidth: 1,
    alignItems: "flex-start",
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleText: {
    flex: 1,
  },
  pill: {},
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});
