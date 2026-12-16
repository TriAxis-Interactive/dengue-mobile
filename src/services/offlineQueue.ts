import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";

import { createReport, listReports } from "./api";
import { notifyQueued, notifySyncFailed, notifySynced } from "./notifications";
import {
  createOfflineQueue,
  findMatchingReport,
  type FlushQueueResult,
  type QueuedReport,
} from "./offlineQueueCore";

async function copyPhotoToDocuments(uri: string, localId: string): Promise<string> {
  const folder = new Directory(Paths.document, "queued-photos");
  if (!folder.exists) {
    folder.create({ intermediates: true, idempotent: true });
  }
  const source = new File(uri);
  const extension = source.extension || ".jpg";
  const destination = new File(folder, `${localId}${extension}`);
  await source.copy(destination, { overwrite: true });
  return destination.uri;
}

const defaultQueue = createOfflineQueue({
  storage: AsyncStorage,
  submitReport: createReport,
  fetchReports: listReports,
  copyPhoto: copyPhotoToDocuments,
});

export async function enqueueReport(
  ...args: Parameters<typeof defaultQueue.enqueueReport>
): Promise<QueuedReport> {
  const entry = await defaultQueue.enqueueReport(...args);
  await notifyQueued();
  return entry;
}

export async function flushOfflineQueue(
  ...args: Parameters<typeof defaultQueue.flushOfflineQueue>
): Promise<FlushQueueResult> {
  const result = await defaultQueue.flushOfflineQueue(...args);
  if (result.synced.length > 0) {
    await notifySynced(result.synced.length);
  }
  if (result.failed.length > 0) {
    await notifySyncFailed(result.failed.length);
  }
  return result;
}

export const getQueuedReports = defaultQueue.getQueuedReports;
export const removeQueuedReport = defaultQueue.removeQueuedReport;

export { findMatchingReport, type FlushQueueResult, type QueuedReport };
