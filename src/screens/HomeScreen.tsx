import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/Button";
import { ReportCard } from "../components/ReportCard";
import { getHealth, listForecasts, listReports } from "../services/api";
import { useTheme } from "../theme";
import {
  getDistrictLabel,
  getRiskLevelText,
  type Forecast,
  type HealthResponse,
  type Report,
  type RiskLevel,
} from "../types/contract";

export interface HomeScreenProps {
  onOpenCamera: () => void;
  onOpenHistory: () => void;
  onSelectReport: (report: Report) => void;
  queuedCount: number;
  onSyncQueue: () => Promise<void>;
  syncingQueue: boolean;
  refreshVersion: number;
}

const RISK_PRIORITY: Record<RiskLevel, number> = {
  very_high: 4,
  high: 3,
  moderate: 2,
  low: 1,
};

function getRiskColors(
  level: RiskLevel,
  colors: ReturnType<typeof useTheme>["colors"],
): { bg: string; text: string } {
  switch (level) {
    case "very_high":
      return { bg: colors.dangerSoft, text: colors.danger };
    case "high":
      return { bg: colors.warningSoft, text: colors.warning };
    case "moderate":
      return { bg: colors.primarySoft, text: colors.primaryDark };
    case "low":
      return { bg: colors.successSoft, text: colors.success };
  }
}

interface DashboardSnapshot {
  health: HealthResponse | null;
  healthError: boolean;
  forecasts: Forecast[];
  forecastsError: string | null;
  recentReports: Report[];
  reportsError: string | null;
}

async function fetchDashboardSnapshot(): Promise<DashboardSnapshot> {
  const [healthRes, forecastRes, reportsRes] = await Promise.allSettled([
    getHealth(),
    listForecasts({ horizonDays: 14, page: 1, pageSize: 25 }),
    listReports({ page: 1, pageSize: 3 }),
  ]);

  return {
    health: healthRes.status === "fulfilled" ? healthRes.value : null,
    healthError: healthRes.status !== "fulfilled",
    forecasts:
      forecastRes.status === "fulfilled" ? forecastRes.value.items : [],
    forecastsError:
      forecastRes.status === "fulfilled"
        ? null
        : forecastRes.reason instanceof Error
          ? forecastRes.reason.message
          : "Unable to load district forecasts.",
    recentReports:
      reportsRes.status === "fulfilled" ? reportsRes.value.items : [],
    reportsError:
      reportsRes.status === "fulfilled"
        ? null
        : reportsRes.reason instanceof Error
          ? reportsRes.reason.message
          : "Unable to load recent reports.",
  };
}

/**
 * Citizen public-health dashboard for Dengue Watch.
 */
export function HomeScreen({
  onOpenCamera,
  onOpenHistory,
  onSelectReport,
  queuedCount,
  onSyncQueue,
  syncingQueue,
  refreshVersion,
}: HomeScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [forecastsError, setForecastsError] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const applySnapshot = useCallback((snapshot: DashboardSnapshot) => {
    setHealth(snapshot.health);
    setHealthError(snapshot.healthError);
    setForecasts(snapshot.forecasts);
    setForecastsError(snapshot.forecastsError);
    setRecentReports(snapshot.recentReports);
    setReportsError(snapshot.reportsError);
    setLoading(false);
    setRefreshing(false);
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const snapshot = await fetchDashboardSnapshot();
    applySnapshot(snapshot);
  }, [applySnapshot]);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    const snapshot = await fetchDashboardSnapshot();
    applySnapshot(snapshot);
  }, [applySnapshot]);

  useEffect(() => {
    let cancelled = false;
    void fetchDashboardSnapshot().then((snapshot) => {
      if (!cancelled) {
        applySnapshot(snapshot);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [applySnapshot, refreshVersion]);

  const highlightedForecasts = useMemo(() => {
    return [...forecasts]
      .sort(
        (a, b) =>
          RISK_PRIORITY[b.riskLevel] - RISK_PRIORITY[a.riskLevel] ||
          b.predictedIncidence - a.predictedIncidence,
      )
      .slice(0, 4);
  }, [forecasts]);

  const statusPill = useMemo(() => {
    if (loading && !health && !healthError) {
      return {
        label: "Checking",
        bg: colors.surfaceMuted,
        text: colors.textSecondary,
      };
    }
    if (healthError || !health) {
      return {
        label: "Offline",
        bg: colors.dangerSoft,
        text: colors.danger,
      };
    }
    if (health.status === "ok") {
      return {
        label: "Service Online",
        bg: colors.successSoft,
        text: colors.success,
      };
    }
    return {
      label: health.status === "degraded" ? "Degraded" : "Unavailable",
      bg: colors.warningSoft,
      text: colors.warning,
    };
  }, [colors, health, healthError, loading]);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: layout.screenPaddingHorizontal,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxl,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: layout.maxContentWidth }]}>
          {/* Top Brand & Connectivity Header */}
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              <BrandMark variant="primary" size={40} />
              <View style={{ marginLeft: spacing.sm }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Dengue Watch
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Sri Lanka Citizen Reporting
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: statusPill.bg,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xxs + 2,
                },
              ]}
            >
              <Text style={[typography.caption, { color: statusPill.text }]}>
                {statusPill.label}
              </Text>
            </View>
          </View>

          {/* Primary Citizen Action Card */}
          <View
            style={[
              styles.heroCard,
              shadows.card,
              {
                backgroundColor: colors.primary,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Text style={[typography.h2, { color: colors.textOnPrimary }]}>
              Spot a mosquito breeding site?
            </Text>
            <Text
              style={[
                typography.body,
                {
                  color: colors.textOnPrimaryMuted,
                  marginTop: spacing.xs,
                  marginBottom: spacing.lg,
                },
              ]}
            >
              Capture a clear photo and share your location so public health
              teams can verify and respond quickly.
            </Text>

            <Button
              title="Take Photo & Report"
              variant="secondary"
              onPress={onOpenCamera}
              fullWidth
              testID="dashboard-report-cta"
            />
          </View>

          {/* Offline Queue Banner (only shown when reports await sync) */}
          {queuedCount > 0 ? (
            <View
              style={[
                styles.card,
                shadows.card,
                {
                  backgroundColor: colors.warningSoft,
                  borderColor: colors.warning,
                  borderRadius: radii.lg,
                  padding: spacing.md,
                  marginTop: spacing.md,
                },
              ]}
            >
              <Text style={[typography.bodyMedium, { color: colors.warning }]}>
                {queuedCount}{" "}
                {queuedCount === 1
                  ? "report queued offline"
                  : "reports queued offline"}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, marginTop: spacing.xxs },
                ]}
              >
                Your saved report payload is stored on this device and ready to
                upload when the backend is reachable.
              </Text>
              <Button
                title={syncingQueue ? "Syncing..." : "Sync Now"}
                variant="secondary"
                disabled={syncingQueue}
                onPress={() => void onSyncQueue()}
                fullWidth
                style={{ marginTop: spacing.sm }}
              />
            </View>
          ) : null}

          {/* District Forecast Overview (from GET /forecasts) */}
          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.lg,
              },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                District risk outlook
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                14-day horizon
              </Text>
            </View>

            {loading && forecasts.length === 0 ? (
              <View style={[styles.centerPad, { paddingVertical: spacing.lg }]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : forecastsError ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.sm },
                ]}
              >
                District forecasts are unavailable right now ({forecastsError}).
              </Text>
            ) : highlightedForecasts.length === 0 ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.sm },
                ]}
              >
                No forecast batch has been published to the backend yet.
              </Text>
            ) : (
              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                {highlightedForecasts.map((item) => {
                  const riskColors = getRiskColors(item.riskLevel, colors);
                  return (
                    <View
                      key={`${item.districtCode}-${item.horizonDays}`}
                      style={[
                        styles.forecastRow,
                        {
                          backgroundColor: colors.background,
                          borderRadius: radii.md,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm,
                        },
                      ]}
                    >
                      <View style={styles.forecastInfo}>
                        <Text
                          style={[
                            typography.bodyMedium,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {getDistrictLabel(item.districtCode)}
                        </Text>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textMuted },
                          ]}
                        >
                          Predicted cases: {Math.round(item.predictedIncidence)}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.riskBadge,
                          {
                            backgroundColor: riskColors.bg,
                            borderRadius: radii.pill,
                            paddingHorizontal: spacing.sm,
                            paddingVertical: 4,
                          },
                        ]}
                      >
                        <Text
                          style={[typography.label, { color: riskColors.text }]}
                        >
                          {getRiskLevelText(item.riskLevel)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Recent Reports (from GET /reports) */}
          <View style={{ marginTop: spacing.lg }}>
            <View style={styles.sectionHeader}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                Recent reports
              </Text>
              <Button
                title="View All"
                variant="ghost"
                onPress={onOpenHistory}
                accessibilityLabel="View all reports in history"
              />
            </View>

            {loading && recentReports.length === 0 ? (
              <View
                style={[
                  styles.card,
                  shadows.card,
                  styles.centerPad,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.xl,
                    marginTop: spacing.xs,
                  },
                ]}
              >
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : reportsError ? (
              <View
                style={[
                  styles.card,
                  shadows.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                    marginTop: spacing.xs,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  Could not reach backend
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xxs },
                  ]}
                >
                  {reportsError}
                </Text>
                <Button
                  title="Retry"
                  variant="secondary"
                  onPress={() => void handleRetry()}
                  fullWidth
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : recentReports.length === 0 ? (
              <View
                style={[
                  styles.card,
                  shadows.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                    marginTop: spacing.xs,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  No reports submitted yet
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xxs },
                  ]}
                >
                  Submitted breeding-site photos will appear here with live
                  analysis status once uploaded.
                </Text>
              </View>
            ) : (
              <View style={{ marginTop: spacing.xs, gap: spacing.sm }}>
                {recentReports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    onPress={onSelectReport}
                  />
                ))}
              </View>
            )}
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
    alignItems: "center",
  },
  container: {
    width: "100%",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusBadge: {},
  heroCard: {},
  card: {
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  centerPad: {
    alignItems: "center",
    justifyContent: "center",
  },
  forecastRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  forecastInfo: {
    flex: 1,
    marginRight: 12,
  },
  riskBadge: {},
});
