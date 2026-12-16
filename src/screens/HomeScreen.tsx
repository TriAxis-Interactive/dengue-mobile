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
import {
  ApiClientError,
  getApiBaseUrl,
  getHealth,
  listAlerts,
  listReports,
} from "../services/api";
import { useTheme } from "../theme";
import {
  getAlertLevelText,
  getDistrictLabel,
  type Alert,
  type AlertLevel,
  type HealthResponse,
  type Report,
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

function getAlertColors(
  level: AlertLevel,
  colors: ReturnType<typeof useTheme>["colors"],
): { bg: string; text: string } {
  switch (level) {
    case "critical":
      return { bg: colors.dangerSoft, text: colors.danger };
    case "warning":
      return { bg: colors.warningSoft, text: colors.warning };
    case "watch":
      return { bg: colors.primarySoft, text: colors.primaryDark };
    case "info":
      return { bg: colors.infoSoft, text: colors.info };
  }
}

interface DashboardSnapshot {
  health: HealthResponse | null;
  healthError: boolean;
  alerts: Alert[];
  alertsNotSupported: boolean;
  alertsError: string | null;
  recentReports: Report[];
  reportsError: string | null;
}

async function fetchDashboardSnapshot(): Promise<DashboardSnapshot> {
  const [healthRes, alertsRes, reportsRes] = await Promise.allSettled([
    getHealth(),
    listAlerts({ page: 1, pageSize: 5 }),
    listReports({ page: 1, pageSize: 3 }),
  ]);

  let alerts: Alert[] = [];
  let alertsNotSupported = false;
  let alertsError: string | null = null;

  if (alertsRes.status === "fulfilled") {
    alerts = alertsRes.value.items;
  } else if (
    alertsRes.reason instanceof ApiClientError &&
    alertsRes.reason.status === 404
  ) {
    alertsNotSupported = true;
  } else {
    alertsError =
      alertsRes.reason instanceof Error
        ? alertsRes.reason.message
        : "Unable to load alerts.";
  }

  return {
    health: healthRes.status === "fulfilled" ? healthRes.value : null,
    healthError: healthRes.status !== "fulfilled",
    alerts,
    alertsNotSupported,
    alertsError,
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
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [alertsNotSupported, setAlertsNotSupported] = useState(false);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const applySnapshot = useCallback((snapshot: DashboardSnapshot) => {
    setHealth(snapshot.health);
    setHealthError(snapshot.healthError);
    setAlerts(snapshot.alerts);
    setAlertsNotSupported(snapshot.alertsNotSupported);
    setAlertsError(snapshot.alertsError);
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

          {/* Public Health Alerts (GET /alerts — v0.1.0 contract-ready) */}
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
                Public health alerts
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Official feed
              </Text>
            </View>

            {loading && alerts.length === 0 && !alertsNotSupported ? (
              <View style={[styles.centerPad, { paddingVertical: spacing.md }]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : alertsNotSupported ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.xs },
                ]}
              >
                Public health alerts are not yet enabled on this backend.
              </Text>
            ) : alertsError ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.xs },
                ]}
              >
                Alerts are unavailable right now ({alertsError}).
              </Text>
            ) : alerts.length === 0 ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, marginTop: spacing.xs },
                ]}
              >
                No active alerts right now.
              </Text>
            ) : (
              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                {alerts.map((alert) => {
                  const alertColors = getAlertColors(alert.level, colors);
                  return (
                    <View
                      key={alert.id}
                      style={[
                        styles.alertItem,
                        {
                          backgroundColor: colors.background,
                          borderRadius: radii.md,
                          padding: spacing.md,
                        },
                      ]}
                    >
                      <View style={styles.sectionHeader}>
                        <View
                          style={[
                            styles.riskBadge,
                            {
                              backgroundColor: alertColors.bg,
                              borderRadius: radii.pill,
                              paddingHorizontal: spacing.sm,
                              paddingVertical: 3,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typography.caption,
                              { color: alertColors.text },
                            ]}
                          >
                            {getAlertLevelText(alert.level)}
                          </Text>
                        </View>
                        {alert.districtCode ? (
                          <Text
                            style={[
                              typography.caption,
                              { color: colors.textMuted },
                            ]}
                          >
                            {getDistrictLabel(alert.districtCode)}
                          </Text>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          typography.bodyMedium,
                          { color: colors.textPrimary, marginTop: spacing.xs },
                        ]}
                      >
                        {alert.title}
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
                        {alert.message}
                      </Text>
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
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textMuted, marginTop: spacing.xs },
                  ]}
                >
                  Target API: {getApiBaseUrl()}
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
  filterPill: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  horizonRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  horizonPill: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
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
  alertItem: {},
});
