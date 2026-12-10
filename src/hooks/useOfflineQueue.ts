import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";

import {
  flushOfflineQueue,
  getQueuedReports,
  removeQueuedReport,
  type QueuedReport,
} from "../services/offlineQueue";

export interface UseOfflineQueueOptions {
  enabled?: boolean;
  onSynced?: (syncedCount: number) => void;
}

export interface UseOfflineQueueResult {
  queuedReports: QueuedReport[];
  queuedCount: number;
  syncingQueue: boolean;
  lastSyncedCount: number;
  reloadQueue: () => Promise<void>;
  syncQueue: () => Promise<void>;
  removeQueued: (localId: string) => Promise<void>;
}

/**
 * Manages persisted offline report queue state and automatic sync on foreground resume.
 */
export function useOfflineQueue(
  options: UseOfflineQueueOptions = {},
): UseOfflineQueueResult {
  const { enabled = true, onSynced } = options;
  const [queuedReports, setQueuedReports] = useState<QueuedReport[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [lastSyncedCount, setLastSyncedCount] = useState(0);

  const queuedCountRef = useRef(0);
  const syncingRef = useRef(false);
  const onSyncedRef = useRef(onSynced);

  useEffect(() => {
    queuedCountRef.current = queuedReports.length;
  }, [queuedReports.length]);

  useEffect(() => {
    onSyncedRef.current = onSynced;
  }, [onSynced]);

  const reloadQueue = useCallback(async () => {
    const items = await getQueuedReports();
    setQueuedReports(items);
  }, []);

  const syncQueue = useCallback(async () => {
    if (syncingRef.current) {
      return;
    }
    syncingRef.current = true;
    setSyncingQueue(true);
    try {
      const result = await flushOfflineQueue();
      setQueuedReports(result.failed);
      if (result.synced.length > 0) {
        setLastSyncedCount(result.synced.length);
        onSyncedRef.current?.(result.synced.length);
      }
    } finally {
      syncingRef.current = false;
      setSyncingQueue(false);
    }
  }, []);

  const removeQueued = useCallback(
    async (localId: string) => {
      await removeQueuedReport(localId);
      await reloadQueue();
    },
    [reloadQueue],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    void getQueuedReports().then((items) => {
      if (!cancelled) {
        setQueuedReports(items);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let previousState: string | null | undefined = AppState.currentState;
    const subscription = AppState.addEventListener(
      "change",
      (nextState: AppStateStatus) => {
        const returnedToForeground =
          previousState !== "active" && nextState === "active";
        previousState = nextState;
        if (returnedToForeground && queuedCountRef.current > 0) {
          void syncQueue();
        }
      },
    );

    return () => {
      subscription.remove();
    };
  }, [enabled, syncQueue]);

  return {
    queuedReports,
    queuedCount: queuedReports.length,
    syncingQueue,
    lastSyncedCount,
    reloadQueue,
    syncQueue,
    removeQueued,
  };
}
