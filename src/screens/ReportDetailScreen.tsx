import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../components/Button";
import { useReportPolling } from "../hooks/useReportPolling";
import { resolveMediaUrl } from "../services/api";
import { useTheme } from "../theme";
import {
  getCnnLabelText,
  getDistrictLabel,
  getReportStatusMeta,
  type Report,
} from "../types/contract";

export interface ReportDetailScreenProps {
  report: Report;
  onBack: () => void;
  onReportUpdated?: (report: Report) => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

function formatScorerName(extras?: Record<string, unknown>): string | null {
  const scorer = extras?.scorer;
  if (typeof scorer !== "string" || !scorer) {
    return null;
  }
  switch (scorer) {
    case "torch_v1":
      return "MobileNetV3 (torch_v1)";
    case "sklearn_v1":
      return "RGB Histogram (sklearn_v1)";
    case "heuristic_v0":
      return "Heuristic (heuristic_v0)";
    default:
      return scorer;
  }
}

/**
 * Displays canonical report details, backend-mediated photo, and eventual CNN analysis.
 */
export function ReportDetailScreen({
  report: initialReport,
  onBack,
  onReportUpdated,
}: ReportDetailScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  const { report, refreshing, isPolling, errorMessage, refreshNow } =
    useReportPolling(initialReport, { onReportUpdated });
  const [imageError, setImageError] = useState(false);

  const handleRefresh = async () => {
    setImageError(false);
    await refreshNow();
  };

  const statusMeta = getReportStatusMeta(report.status);
  const photoUri = resolveMediaUrl(report.photoUrl);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <StatusBar style="dark" />

      <View
        style={[
          styles.topBar,
          {
            maxWidth: layout.maxContentWidth,
            paddingHorizontal: layout.screenPaddingHorizontal,
            paddingVertical: spacing.xs,
          },
        ]}
      >
        <Button
          title="Back"
          variant="ghost"
          onPress={onBack}
          accessibilityLabel="Back to reports"
        />
        <Text style={[typography.h3, { color: colors.textPrimary }]}>
          Report details
        </Text>
        <Button
          title={refreshing ? "..." : "Refresh"}
          variant="secondary"
          disabled={refreshing}
          onPress={() => void handleRefresh()}
          accessibilityLabel="Refresh report status"
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: layout.screenPaddingHorizontal,
            paddingTop: spacing.xs,
            paddingBottom: spacing.xxl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: layout.maxContentWidth }]}>
          {/* Photo card */}
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                overflow: "hidden",
              },
            ]}
          >
            {photoUri && !imageError ? (
              <Image
                source={{ uri: photoUri }}
                style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <View
                style={[
                  styles.photoFallback,
                  {
                    backgroundColor: colors.surfaceMuted,
                    padding: spacing.xl,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: colors.textMuted, textAlign: "center" },
                  ]}
                >
                  Photo preview unavailable
                </Text>
              </View>
            )}

            <View style={{ padding: spacing.lg }}>
              <View style={styles.rowBetween}>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: colors.primarySoft,
                      borderRadius: radii.pill,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: 4,
                    },
                  ]}
                >
                  <Text
                    style={[typography.label, { color: colors.primaryDark }]}
                  >
                    {statusMeta.label}
                  </Text>
                </View>

                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  ID: {report.id.slice(0, 8)}
                </Text>
              </View>

              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.xs },
                ]}
              >
                {statusMeta.description}
              </Text>
            </View>
          </View>

          {errorMessage ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                  borderRadius: radii.md,
                  padding: spacing.md,
                  marginTop: spacing.md,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.danger }]}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {/* Eventual CNN Analysis Card */}
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.md,
              },
            ]}
          >
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Automated photo analysis
            </Text>

            {report.cnn ? (
              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                <View style={styles.rowBetween}>
                  <Text
                    style={[typography.body, { color: colors.textSecondary }]}
                  >
                    Classification
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.primaryDark },
                    ]}
                  >
                    {getCnnLabelText(report.cnn.label)}
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text
                    style={[typography.body, { color: colors.textSecondary }]}
                  >
                    Confidence
                  </Text>
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {Math.round(report.cnn.confidence * 100)}%
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text
                    style={[typography.body, { color: colors.textSecondary }]}
                  >
                    Model version
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {report.cnn.modelVersion}
                  </Text>
                </View>

                {formatScorerName(report.cnn.extras) ? (
                  <View style={styles.rowBetween}>
                    <Text
                      style={[typography.body, { color: colors.textSecondary }]}
                    >
                      Scorer
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {formatScorerName(report.cnn.extras)}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.rowBetween}>
                  <Text
                    style={[typography.body, { color: colors.textSecondary }]}
                  >
                    Analyzed at
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {formatDateTime(report.cnn.analyzedAt)}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ marginTop: spacing.xs }}>
                <Text
                  style={[typography.body, { color: colors.textSecondary }]}
                >
                  CNN scoring runs asynchronously on the backend after upload.
                  Check back later or tap below to fetch the latest status.
                </Text>

                {isPolling ? (
                  <View
                    style={[
                      styles.statusPill,
                      {
                        alignSelf: "flex-start",
                        backgroundColor: colors.infoSoft,
                        borderRadius: radii.pill,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 4,
                        marginTop: spacing.sm,
                      },
                    ]}
                  >
                    <Text style={[typography.caption, { color: colors.info }]}>
                      Auto-checking for analysis updates...
                    </Text>
                  </View>
                ) : null}

                {refreshing ? (
                  <ActivityIndicator
                    color={colors.primary}
                    style={{ marginTop: spacing.md }}
                  />
                ) : (
                  <Button
                    title="Check for Analysis"
                    variant="secondary"
                    onPress={() => void handleRefresh()}
                    fullWidth
                    style={{ marginTop: spacing.md }}
                  />
                )}
              </View>
            )}
          </View>

          {/* Metadata Card */}
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.md,
                gap: spacing.sm,
              },
            ]}
          >
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Location & metadata
            </Text>

            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                District
              </Text>
              <Text
                style={[typography.bodyMedium, { color: colors.textPrimary }]}
              >
                {getDistrictLabel(report.districtCode)}
              </Text>
            </View>

            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                Coordinates
              </Text>
              <Text
                style={[typography.bodyMedium, { color: colors.textPrimary }]}
              >
                {report.location.latitude.toFixed(5)},{" "}
                {report.location.longitude.toFixed(5)}
              </Text>
            </View>

            {report.location.accuracyMeters !== undefined &&
            report.location.accuracyMeters !== null ? (
              <View style={styles.rowBetween}>
                <Text
                  style={[typography.body, { color: colors.textSecondary }]}
                >
                  GPS accuracy
                </Text>
                <Text
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  ±{Math.round(report.location.accuracyMeters)} m
                </Text>
              </View>
            ) : null}

            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                Submitted
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {formatDateTime(report.createdAt)}
              </Text>
            </View>

            {report.capturedAt ? (
              <View style={styles.rowBetween}>
                <Text
                  style={[typography.body, { color: colors.textSecondary }]}
                >
                  Captured
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {formatDateTime(report.capturedAt)}
                </Text>
              </View>
            ) : null}

            {report.notes ? (
              <View
                style={{
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                  paddingTop: spacing.sm,
                  marginTop: spacing.xxs,
                }}
              >
                <Text
                  style={[typography.label, { color: colors.textSecondary }]}
                >
                  Notes
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textPrimary, marginTop: spacing.xxs },
                  ]}
                >
                  {report.notes}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: "center",
  },
  topBar: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    width: "100%",
  },
  container: {
    width: "100%",
  },
  card: {
    borderWidth: 1,
  },
  photo: {
    width: "100%",
    height: 240,
  },
  photoFallback: {
    width: "100%",
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: {},
});
