import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CreateReportInput, Report } from "../types/contract";
import { ApiClientError, createReport, type RequestOptions } from "./api";

const QUEUE_STORAGE_KEY = "@dengue_watch/offline_report_queue_v1";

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

async function saveQueue(items: QueuedReport[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
}

export async function getQueuedReports(): Promise<QueuedReport[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as QueuedReport[]) : [];
  } catch {
    return [];
  }
}

export async function enqueueReport(
  payload: CreateReportInput,
  lastError?: string,
): Promise<QueuedReport> {
  const existing = await getQueuedReports();
  const entry: QueuedReport = {
    localId: `queued-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    payload,
    queuedAt: new Date().toISOString(),
    attempts: 1,
    lastError,
  };
  await saveQueue([entry, ...existing]);
  return entry;
}

export async function removeQueuedReport(localId: string): Promise<void> {
  const existing = await getQueuedReports();
  const next = existing.filter((item) => item.localId !== localId);
  await saveQueue(next);
}

export async function flushOfflineQueue(
  options?: RequestOptions,
): Promise<FlushQueueResult> {
  const items = await getQueuedReports();
  if (items.length === 0) {
    return { synced: [], failed: [] };
  }

  const synced: Report[] = [];
  const failed: QueuedReport[] = [];

  for (const item of items) {
    try {
      const report = await createReport(item.payload, options);
      synced.push(report);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Sync failed";
      failed.push({
        ...item,
        attempts: item.attempts + 1,
        lastError: message,
      });
    }
  }

  await saveQueue(failed);
  return { synced, failed };
}
