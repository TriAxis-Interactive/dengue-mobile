import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../components/Button";
import { ReportCard } from "../components/ReportCard";
import { listReports } from "../services/api";
import type { QueuedReport } from "../services/offlineQueue";
import { useTheme } from "../theme";
import {
  getDistrictLabel,
  getReportStatusMeta,
  REPORT_STATUSES,
  type Report,
  type ReportStatus,
} from "../types/contract";

export interface ReportHistoryScreenProps {
  onSelectReport: (report: Report) => void;
  onOpenCamera: () => void;
  queuedReports: QueuedReport[];
  onSyncQueue: () => Promise<void>;
  onRemoveQueued: (localId: string) => Promise<void>;
  syncingQueue: boolean;
  refreshVersion: number;
}

interface ReportsSnapshot {
  items: Report[];
  total: number;
  errorMessage: string | null;
}

async function fetchReportsSnapshot(
  status: ReportStatus | null,
): Promise<ReportsSnapshot> {
  try {
    const res = await listReports({
      page: 1,
      pageSize: 50,
      status: status ?? undefined,
    });
    return {
      items: res.items,
      total: res.pagination.total,
      errorMessage: null,
    };
  } catch (err) {
    return {
      items: [],
      total: 0,
      errorMessage:
        err instanceof Error
          ? err.message
          : "Unable to load reports from backend.",
    };
  }
}

/**
 * Displays submitted citizen reports from dengue-backend and any offline queued payloads.
 */
export function ReportHistoryScreen({
  onSelectReport,
  onOpenCamera,
  queuedReports,
  onSyncQueue,
  onRemoveQueued,
  syncingQueue,
  refreshVersion,
}: ReportHistoryScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  const [statusFilter, setStatusFilter] = useState<ReportStatus | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const applySnapshot = useCallback((snapshot: ReportsSnapshot) => {
    setReports(snapshot.items);
    setTotal(snapshot.total);
    setErrorMessage(snapshot.errorMessage);
    setLoading(false);
    setRefreshing(false);
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const snapshot = await fetchReportsSnapshot(statusFilter);
    applySnapshot(snapshot);
  }, [applySnapshot, statusFilter]);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    const snapshot = await fetchReportsSnapshot(statusFilter);
    applySnapshot(snapshot);
  }, [applySnapshot, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    void fetchReportsSnapshot(statusFilter).then((snapshot) => {
      if (!cancelled) {
        applySnapshot(snapshot);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [applySnapshot, refreshVersion, statusFilter]);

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
          <View style={styles.headerRow}>
            <View>
              <Text style={[typography.h1, { color: colors.textPrimary }]}>
                Report history
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {total} {total === 1 ? "report" : "reports"} on backend
              </Text>
            </View>
            <Button title="New" onPress={onOpenCamera} />
          </View>

          {/* Status filter pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.filterRow,
              { marginTop: spacing.md, gap: spacing.xs },
            ]}
          >
            <Pressable
              onPress={() => setStatusFilter(null)}
              accessibilityRole="button"
              style={[
                styles.filterPill,
                {
                  minHeight: 40,
                  backgroundColor:
                    statusFilter === null ? colors.primary : colors.surface,
                  borderColor:
                    statusFilter === null ? colors.primary : colors.border,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  typography.label,
                  {
                    color:
                      statusFilter === null
                        ? colors.textOnPrimary
                        : colors.textSecondary,
                  },
                ]}
              >
                All
              </Text>
            </Pressable>

            {REPORT_STATUSES.map((statusCode) => {
              const active = statusFilter === statusCode;
              const meta = getReportStatusMeta(statusCode);
              return (
                <Pressable
                  key={statusCode}
                  onPress={() => setStatusFilter(statusCode)}
                  accessibilityRole="button"
                  style={[
                    styles.filterPill,
                    {
                      minHeight: 40,
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                      borderRadius: radii.pill,
                      paddingHorizontal: spacing.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      {
                        color: active
                          ? colors.textOnPrimary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Offline Queue Section */}
          {queuedReports.length > 0 ? (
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
              <View style={styles.headerRow}>
                <View style={{ flex: 1, marginRight: spacing.sm }}>
                  <Text style={[typography.h3, { color: colors.warning }]}>
                    Pending offline sync ({queuedReports.length})
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    Stored locally until uploaded to the backend.
                  </Text>
                </View>

                <Button
                  title={syncingQueue ? "Syncing..." : "Sync All"}
                  variant="secondary"
                  disabled={syncingQueue}
                  onPress={() => void onSyncQueue()}
                />
              </View>

              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                {queuedReports.map((item) => (
                  <View
                    key={item.localId}
                    style={[
                      styles.queuedItem,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radii.md,
                        padding: spacing.sm,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: item.payload.photo.uri }}
                      style={[
                        styles.queuedThumb,
                        {
                          borderRadius: radii.sm,
                          marginRight: spacing.sm,
                          backgroundColor: colors.surfaceMuted,
                        },
                      ]}
                    />
                    <View style={styles.flex}>
                      <Text
                        style={[
                          typography.bodyMedium,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {item.payload.districtCode
                          ? getDistrictLabel(item.payload.districtCode)
                          : `${item.payload.latitude.toFixed(4)}, ${item.payload.longitude.toFixed(4)}`}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textMuted },
                        ]}
                      >
                        Attempts: {item.attempts}
                        {item.lastError ? ` · ${item.lastError}` : ""}
                      </Text>
                    </View>
                    <Button
                      title="Remove"
                      variant="ghost"
                      disabled={syncingQueue}
                      onPress={() => void onRemoveQueued(item.localId)}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Backend Report List */}
          <View style={{ marginTop: spacing.lg }}>
            {loading && reports.length === 0 ? (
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
                  },
                ]}
              >
                <ActivityIndicator color={colors.primary} />
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.sm },
                  ]}
                >
                  Loading reports...
                </Text>
              </View>
            ) : errorMessage ? (
              <View
                style={[
                  styles.card,
                  shadows.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  Unable to load reports
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xxs },
                  ]}
                >
                  {errorMessage}
                </Text>
                <Button
                  title="Retry"
                  variant="secondary"
                  onPress={() => void handleRetry()}
                  fullWidth
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : reports.length === 0 ? (
              <View
                style={[
                  styles.card,
                  shadows.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  {statusFilter
                    ? `No ${getReportStatusMeta(statusFilter).label.toLowerCase()} reports`
                    : "No reports found"}
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xxs },
                  ]}
                >
                  {statusFilter
                    ? "Try clearing the filter or capture a new breeding-site photo."
                    : "Capture your first breeding-site photo to submit a report to the backend."}
                </Text>
                <Button
                  title="Take Photo & Report"
                  onPress={onOpenCamera}
                  fullWidth
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {reports.map((report) => (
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
  flex: {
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
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  filterPill: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderWidth: 1,
  },
  centerPad: {
    alignItems: "center",
    justifyContent: "center",
  },
  queuedItem: {
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  queuedThumb: {
    width: 48,
    height: 48,
  },
});
