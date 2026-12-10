import { useCallback, useEffect, useRef, useState } from "react";

import { getReport } from "../services/api";
import type { Report } from "../types/contract";

const DEFAULT_POLL_INTERVAL_MS = 15000;

export interface UseReportPollingOptions {
  intervalMs?: number;
  onReportUpdated?: (report: Report) => void;
}

export interface UseReportPollingResult {
  report: Report;
  refreshing: boolean;
  isPolling: boolean;
  errorMessage: string | null;
  refreshNow: () => Promise<void>;
}

function shouldPollReport(report: Report): boolean {
  if (report.cnn !== null && report.cnn !== undefined) {
    return false;
  }
  return (
    report.status === "submitted" ||
    report.status === "queued" ||
    report.status === "analyzing"
  );
}

/**
 * Polls GET /reports/{id} periodically while CNN analysis is still pending.
 */
export function useReportPolling(
  initialReport: Report,
  options: UseReportPollingOptions = {},
): UseReportPollingResult {
  const { intervalMs = DEFAULT_POLL_INTERVAL_MS, onReportUpdated } = options;

  const [report, setReport] = useState<Report>(initialReport);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onReportUpdatedRef = useRef(onReportUpdated);
  useEffect(() => {
    onReportUpdatedRef.current = onReportUpdated;
  }, [onReportUpdated]);

  const isPolling = shouldPollReport(report);

  const refreshNow = useCallback(async () => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      const latest = await getReport(report.id);
      setReport(latest);
      onReportUpdatedRef.current?.(latest);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not refresh report status.",
      );
    } finally {
      setRefreshing(false);
    }
  }, [report.id]);

  useEffect(() => {
    if (!isPolling) {
      return;
    }

    let cancelled = false;
    const timer = setInterval(() => {
      void getReport(report.id)
        .then((latest) => {
          if (cancelled) {
            return;
          }
          setReport(latest);
          setErrorMessage(null);
          onReportUpdatedRef.current?.(latest);
        })
        .catch(() => {
          // Silent retry on background polling; manual refresh surfaces errors.
        });
    }, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [intervalMs, isPolling, report.id]);

  return {
    report,
    refreshing,
    isPolling,
    errorMessage,
    refreshNow,
  };
}
