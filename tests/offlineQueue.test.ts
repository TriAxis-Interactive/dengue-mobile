import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiClientError } from "../src/services/api.ts";
import {
  createOfflineQueue,
  findMatchingReport,
  type QueueStorage,
} from "../src/services/offlineQueueCore.ts";
import type { CreateReportInput, Report } from "../src/types/contract.ts";

function createMemoryStorage(): QueueStorage {
  const map = new Map<string, string>();
  return {
    async getItem(key: string): Promise<string | null> {
      return map.get(key) ?? null;
    },
    async setItem(key: string, value: string): Promise<void> {
      map.set(key, value);
    },
  };
}

function makePayload(
  overrides: Partial<CreateReportInput> = {},
): CreateReportInput {
  return {
    latitude: 6.9271,
    longitude: 79.8612,
    districtCode: "COL",
    notes: "Container behind gate",
    capturedAt: "2026-12-10T10:15:00.000Z",
    photo: {
      uri: "file:///tmp/site.jpg",
      name: "report-1.jpg",
      type: "image/jpeg",
    },
    ...overrides,
  };
}

function makeReport(overrides: Partial<Report> = {}): Report {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "queued",
    districtCode: "COL",
    location: { latitude: 6.9271, longitude: 79.8612 },
    notes: "Container behind gate",
    photoUrl: "http://localhost:8000/v1/media/reports/aaa/photo",
    capturedAt: "2026-12-10T10:15:00.000Z",
    createdAt: "2026-12-10T10:15:03.000Z",
    updatedAt: "2026-12-10T10:15:03.000Z",
    cnn: null,
    ...overrides,
  };
}

describe("offlineQueueCore", () => {
  it("matches queued payloads against backend reports idempotently", () => {
    const payload = makePayload();
    const matching = makeReport({
      location: { latitude: 6.92715, longitude: 79.86115 },
      capturedAt: "2026-12-10T10:15:01.000Z",
    });
    const differentDistrict = makeReport({ districtCode: "GAM" });
    const differentTime = makeReport({
      capturedAt: "2026-12-10T10:20:00.000Z",
    });

    assert.equal(
      findMatchingReport(payload, [differentDistrict, differentTime, matching])
        ?.id,
      matching.id,
    );
    assert.equal(
      findMatchingReport(payload, [differentDistrict, differentTime]),
      null,
    );
  });

  it("skips duplicate POST when GET /reports already confirms the upload", async () => {
    const storage = createMemoryStorage();
    const payload = makePayload();
    const existing = makeReport();
    let postCalls = 0;

    const queue = createOfflineQueue({
      storage,
      submitReport: async () => {
        postCalls += 1;
        return existing;
      },
      fetchReports: async () => ({
        items: [existing],
        pagination: { page: 1, pageSize: 50, total: 1 },
      }),
    });

    await queue.enqueueReport(payload, "Network timeout");
    const result = await queue.flushOfflineQueue();

    assert.equal(postCalls, 0);
    assert.equal(result.synced.length, 1);
    assert.equal(result.failed.length, 0);
    assert.equal((await queue.getQueuedReports()).length, 0);
  });

  it("confirms via GET /reports after uncertain network error on POST", async () => {
    const storage = createMemoryStorage();
    const payload = makePayload();
    const serverReport = makeReport();
    let getCalls = 0;

    const queue = createOfflineQueue({
      storage,
      submitReport: async () => {
        throw new ApiClientError("Connection dropped", {
          code: "network_error",
          isNetworkError: true,
        });
      },
      fetchReports: async () => {
        getCalls += 1;
        return {
          items: getCalls === 1 ? [] : [serverReport],
          pagination: { page: 1, pageSize: 50, total: getCalls === 1 ? 0 : 1 },
        };
      },
    });

    await queue.enqueueReport(payload);
    const result = await queue.flushOfflineQueue();

    assert.equal(getCalls, 2);
    assert.equal(result.synced.length, 1);
    assert.equal(result.failed.length, 0);
    assert.equal((await queue.getQueuedReports()).length, 0);
  });

  it("retains failed items with incremented attempts and supports removal", async () => {
    const storage = createMemoryStorage();
    const queue = createOfflineQueue({
      storage,
      submitReport: async () => {
        throw new ApiClientError("Offline", {
          code: "network_error",
          isNetworkError: true,
        });
      },
      fetchReports: async () => ({
        items: [],
        pagination: { page: 1, pageSize: 50, total: 0 },
      }),
    });

    const entry = await queue.enqueueReport(makePayload(), "Initial fail");
    const result = await queue.flushOfflineQueue();

    assert.equal(result.synced.length, 0);
    assert.equal(result.failed.length, 1);
    assert.equal(result.failed[0].attempts, 2);
    assert.equal(result.failed[0].lastError, "Offline");

    await queue.removeQueuedReport(entry.localId);
    assert.equal((await queue.getQueuedReports()).length, 0);
  });

  it("copies queued photos to a durable URI that flush can still submit", async () => {
    const storage = createMemoryStorage();
    const files = new Map<string, string>([["file:///tmp/site.jpg", "photo-bytes"]]);
    const submittedUris: string[] = [];

    const queue = createOfflineQueue({
      storage,
      copyPhoto: async (uri: string, localId: string) => {
        const durable = `file:///docs/queued/${localId}.jpg`;
        const bytes = files.get(uri);
        if (!bytes) {
          throw new Error("source photo missing");
        }
        files.set(durable, bytes);
        return durable;
      },
      submitReport: async (payload) => {
        submittedUris.push(payload.photo.uri);
        if (!files.has(payload.photo.uri)) {
          throw new Error("queued photo missing");
        }
        return makeReport();
      },
      fetchReports: async () => ({
        items: [],
        pagination: { page: 1, pageSize: 50, total: 0 },
      }),
    });

    await queue.enqueueReport(makePayload());
    const queued = await queue.getQueuedReports();
    assert.equal(queued[0].payload.photo.uri.startsWith("file:///docs/queued/"), true);

    files.delete("file:///tmp/site.jpg");
    const result = await queue.flushOfflineQueue();
    assert.equal(result.synced.length, 1);
    assert.equal(submittedUris[0], queued[0].payload.photo.uri);
  });

  it("coalesces concurrent flushOfflineQueue calls so uploads do not duplicate", async () => {
    const storage = createMemoryStorage();
    let postCalls = 0;

    const queue = createOfflineQueue({
      storage,
      submitReport: async () => {
        postCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return makeReport();
      },
      fetchReports: async () => ({
        items: [],
        pagination: { page: 1, pageSize: 50, total: 0 },
      }),
    });

    await queue.enqueueReport(makePayload());
    const [res1, res2] = await Promise.all([
      queue.flushOfflineQueue(),
      queue.flushOfflineQueue(),
    ]);

    assert.equal(postCalls, 1);
    assert.equal(res1.synced.length, 1);
    assert.equal(res2.synced.length, 1);
  });
});
