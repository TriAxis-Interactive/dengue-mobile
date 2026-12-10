import AsyncStorage from "@react-native-async-storage/async-storage";

import { createReport, listReports } from "./api";
import {
  createOfflineQueue,
  findMatchingReport,
  type FlushQueueResult,
  type QueuedReport,
} from "./offlineQueueCore";

const defaultQueue = createOfflineQueue({
  storage: AsyncStorage,
  submitReport: createReport,
  fetchReports: listReports,
});

export const getQueuedReports = defaultQueue.getQueuedReports;
export const enqueueReport = defaultQueue.enqueueReport;
export const removeQueuedReport = defaultQueue.removeQueuedReport;
export const flushOfflineQueue = defaultQueue.flushOfflineQueue;

export { findMatchingReport, type FlushQueueResult, type QueuedReport };
