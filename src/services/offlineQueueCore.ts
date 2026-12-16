import type {
  CreateReportInput,
  Report,
  ReportListResponse,
} from "../types/contract";
import type { ListReportsParams, RequestOptions } from "./api";

const DEFAULT_QUEUE_STORAGE_KEY = "@dengue_watch/offline_report_queue_v1";
const CAPTURED_AT_TOLERANCE_MS = 2000;
const COORDINATE_TOLERANCE_DEG = 0.0002;

export interface QueuedReport {
  localId: string;
  payload: CreateReportInput;
  queuedAt: string;
  attempts: number;
  lastError?: string;
}

export interface FlushQueueResult {
  synced: Report[];
  failed: QueuedReport[];
}

export interface QueueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}

export interface OfflineQueueDeps {
  storage: QueueStorage;
  submitReport: (
    payload: CreateReportInput,
    options?: RequestOptions,
  ) => Promise<Report>;
  fetchReports: (
    params?: ListReportsParams,
    options?: RequestOptions,
  ) => Promise<ReportListResponse>;
  copyPhoto?: (uri: string, localId: string) => Promise<string>;
  storageKey?: string;
}

function normalizeNotes(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function isNetworkLikeError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "isNetworkError" in err &&
    (err as { isNetworkError?: unknown }).isNetworkError === true
  );
}

/**
 * Matches a queued payload against canonical backend reports to keep retries
 * idempotent after uncertain network errors.
 */
export function findMatchingReport(
  payload: CreateReportInput,
  reports: readonly Report[],
): Report | null {
  if (!payload.capturedAt) {
    return null;
  }

  const payloadTime = Date.parse(payload.capturedAt);
  if (!Number.isFinite(payloadTime)) {
    return null;
  }

  const payloadDistrict = payload.districtCode ?? null;
  const payloadNotes = normalizeNotes(payload.notes);

  for (const report of reports) {
    if (!report.capturedAt) {
      continue;
    }
    const reportTime = Date.parse(report.capturedAt);
    if (!Number.isFinite(reportTime)) {
      continue;
    }
    if (Math.abs(reportTime - payloadTime) > CAPTURED_AT_TOLERANCE_MS) {
      continue;
    }
    if (
      Math.abs(report.location.latitude - payload.latitude) >
        COORDINATE_TOLERANCE_DEG ||
      Math.abs(report.location.longitude - payload.longitude) >
        COORDINATE_TOLERANCE_DEG
    ) {
      continue;
    }
    if ((report.districtCode ?? null) !== payloadDistrict) {
      continue;
    }
    if (normalizeNotes(report.notes) !== payloadNotes) {
      continue;
    }
    return report;
  }

  return null;
}

export function createOfflineQueue(deps: OfflineQueueDeps) {
  const storageKey = deps.storageKey ?? DEFAULT_QUEUE_STORAGE_KEY;
  let inFlightFlush: Promise<FlushQueueResult> | null = null;

  async function saveQueue(items: QueuedReport[]): Promise<void> {
    await deps.storage.setItem(storageKey, JSON.stringify(items));
  }

  async function getQueuedReports(): Promise<QueuedReport[]> {
    try {
      const raw = await deps.storage.getItem(storageKey);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as QueuedReport[]) : [];
    } catch {
      return [];
    }
  }

  async function enqueueReport(
    payload: CreateReportInput,
    lastError?: string,
  ): Promise<QueuedReport> {
    const existing = await getQueuedReports();
    const localId = `queued-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const durableUri = deps.copyPhoto
      ? await deps.copyPhoto(payload.photo.uri, localId)
      : payload.photo.uri;
    const entry: QueuedReport = {
      localId,
      payload: {
        ...payload,
        photo: { ...payload.photo, uri: durableUri },
      },
      queuedAt: new Date().toISOString(),
      attempts: 1,
      lastError,
    };
    await saveQueue([entry, ...existing]);
    return entry;
  }

  async function removeQueuedReport(localId: string): Promise<void> {
    const existing = await getQueuedReports();
    const next = existing.filter((item) => item.localId !== localId);
    await saveQueue(next);
  }

  async function runFlush(options?: RequestOptions): Promise<FlushQueueResult> {
    const items = await getQueuedReports();
    if (items.length === 0) {
      return { synced: [], failed: [] };
    }

    let knownReports: Report[] = [];
    try {
      const existing = await deps.fetchReports(
        { page: 1, pageSize: 50 },
        options,
      );
      knownReports = [...existing.items];
    } catch {
      knownReports = [];
    }

    const synced: Report[] = [];
    const failed: QueuedReport[] = [];

    for (const item of items) {
      const alreadyUploaded = findMatchingReport(item.payload, knownReports);
      if (alreadyUploaded) {
        synced.push(alreadyUploaded);
        continue;
      }

      try {
        const created = await deps.submitReport(item.payload, options);
        synced.push(created);
        knownReports.push(created);
      } catch (err) {
        let confirmed: Report | null = null;
        if (isNetworkLikeError(err)) {
          try {
            const refreshed = await deps.fetchReports(
              { page: 1, pageSize: 50 },
              options,
            );
            knownReports = [...refreshed.items];
            confirmed = findMatchingReport(item.payload, knownReports);
          } catch {
            confirmed = null;
          }
        }

        if (confirmed) {
          synced.push(confirmed);
        } else {
          const message = err instanceof Error ? err.message : "Sync failed";
          failed.push({
            ...item,
            attempts: item.attempts + 1,
            lastError: message,
          });
        }
      }
    }

    await saveQueue(failed);
    return { synced, failed };
  }

  function flushOfflineQueue(
    options?: RequestOptions,
  ): Promise<FlushQueueResult> {
    if (inFlightFlush) {
      return inFlightFlush;
    }
    inFlightFlush = runFlush(options).finally(() => {
      inFlightFlush = null;
    });
    return inFlightFlush;
  }

  return {
    getQueuedReports,
    enqueueReport,
    removeQueuedReport,
    flushOfflineQueue,
  };
}
