import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  ApiClientError,
  clearAuthToken,
  createReport,
  getAuthToken,
  getForecastByDistrict,
  getHealth,
  getReady,
  getReport,
  getReportCnn,
  listAlerts,
  listForecasts,
  listReports,
  resolveMediaUrl,
  setAuthToken,
} from "../src/services/api.ts";

const originalFetch = globalThis.fetch;
const originalApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

interface RecordedCall {
  url: string;
  init: RequestInit;
}

function stubFetch(
  handler: (url: string, init: RequestInit) => Response | Promise<Response>,
): RecordedCall[] {
  const calls: RecordedCall[] = [];
  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = typeof input === "string" ? input : input.toString();
    const requestInit = init ?? {};
    calls.push({ url, init: requestInit });
    return handler(url, requestInit);
  }) as typeof fetch;
  return calls;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearAuthToken();
  if (originalApiBaseUrl === undefined) {
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
  } else {
    process.env.EXPO_PUBLIC_API_BASE_URL = originalApiBaseUrl;
  }
});

describe("dengue-backend API client", () => {
  it("calls /health and /ready on public base URL", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1/";
    const calls = stubFetch(
      () =>
        new Response(JSON.stringify({ status: "ok", version: "0.1.0" }), {
          status: 200,
        }),
    );

    const health = await getHealth();
    const ready = await getReady();

    assert.equal(health.status, "ok");
    assert.equal(ready.status, "ok");
    assert.equal(calls[0].url, "http://localhost:8000/v1/health");
    assert.equal(calls[1].url, "http://localhost:8000/v1/ready");
  });

  it("attaches Bearer JWT header when configured and clears cleanly", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    const calls = stubFetch(
      () =>
        new Response(
          JSON.stringify({
            items: [],
            pagination: { page: 1, pageSize: 20, total: 0 },
          }),
          { status: 200 },
        ),
    );

    setAuthToken("  user-jwt-token  ");
    assert.equal(getAuthToken(), "user-jwt-token");

    await listReports({ page: 1, pageSize: 250 });
    const headers1 = calls[0].init.headers as Record<string, string>;
    assert.equal(headers1.Authorization, "Bearer user-jwt-token");
    assert.equal(
      calls[0].url,
      "http://localhost:8000/v1/reports?page=1&pageSize=100",
    );

    clearAuthToken();
    assert.equal(getAuthToken(), null);
    await listReports({ page: 2, pageSize: 20, status: "analyzed" });
    const headers2 = calls[1].init.headers as Record<string, string>;
    assert.equal(headers2.Authorization, undefined);
    assert.equal(
      calls[1].url,
      "http://localhost:8000/v1/reports?page=2&pageSize=20&status=analyzed",
    );
  });

  it("submits multipart fields to POST /reports without inventing extra fields", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    const mockReport = {
      id: "11111111-1111-4111-8111-111111111111",
      status: "queued",
      districtCode: "COL",
      location: { latitude: 6.9271, longitude: 79.8612, accuracyMeters: 12 },
      notes: "Standing water in tire",
      photoUrl:
        "http://127.0.0.1:8000/v1/media/reports/11111111-1111-4111-8111-111111111111/photo",
      capturedAt: "2026-12-10T10:00:00.000Z",
      createdAt: "2026-12-10T10:00:02.000Z",
      updatedAt: "2026-12-10T10:00:02.000Z",
      cnn: null,
    };

    const calls = stubFetch(
      () => new Response(JSON.stringify(mockReport), { status: 201 }),
    );

    const created = await createReport({
      latitude: 6.9271,
      longitude: 79.8612,
      accuracyMeters: 12,
      districtCode: "COL",
      notes: "  Standing water in tire  ",
      capturedAt: "2026-12-10T10:00:00.000Z",
      photo: {
        uri: "file:///tmp/photo.jpg",
        name: "report-1.jpg",
        type: "image/jpeg",
      },
    });

    assert.equal(created.id, mockReport.id);
    assert.equal(calls[0].url, "http://localhost:8000/v1/reports");
    assert.equal(calls[0].init.method, "POST");
    const body = calls[0].init.body as FormData;
    assert.equal(body.get("latitude"), "6.9271");
    assert.equal(body.get("longitude"), "79.8612");
    assert.equal(body.get("accuracyMeters"), "12");
    assert.equal(body.get("districtCode"), "COL");
    assert.equal(body.get("notes"), "Standing water in tire");
    assert.equal(body.get("capturedAt"), "2026-12-10T10:00:00.000Z");
    assert.ok(body.has("photo"));
  });

  it("fetches report detail, CNN analysis, forecasts, and alerts", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    const calls = stubFetch((url) => {
      if (url.endsWith("/cnn")) {
        return new Response(
          JSON.stringify({
            reportId: "r-1",
            label: "breeding_likely",
            confidence: 0.91,
            modelVersion: "cnn-v1",
            analyzedAt: "2026-12-10T11:00:00.000Z",
          }),
          { status: 200 },
        );
      }
      if (url.includes("/forecasts")) {
        return new Response(
          JSON.stringify({
            items: [],
            pagination: { page: 1, pageSize: 100, total: 0 },
          }),
          { status: 200 },
        );
      }
      if (url.includes("/alerts")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "a-1",
                level: "warning",
                districtCode: "COL",
                title: "Elevated risk",
                message: "Inspect water containers.",
                createdAt: "2026-12-10T09:00:00.000Z",
              },
            ],
            pagination: { page: 1, pageSize: 5, total: 1 },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          id: "r-1",
          status: "analyzed",
          location: { latitude: 6.9, longitude: 79.8 },
          createdAt: "2026-12-10T10:00:00.000Z",
          updatedAt: "2026-12-10T11:00:00.000Z",
        }),
        { status: 200 },
      );
    });

    const report = await getReport("r-1");
    const cnn = await getReportCnn("r-1");
    await listForecasts({
      districtCode: "COL",
      horizonDays: 14,
      pageSize: 200,
    });
    const alerts = await listAlerts({ districtCode: "COL", pageSize: 5 });

    assert.equal(report.status, "analyzed");
    assert.equal(cnn.label, "breeding_likely");
    assert.equal(alerts.items.length, 1);
    assert.equal(
      calls[2].url,
      "http://localhost:8000/v1/forecasts?districtCode=COL&horizonDays=14&pageSize=100",
    );
  });

  it("fetches single-district forecast via GET /forecasts/{districtCode} and handles 404", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    const calls = stubFetch((url) => {
      if (url.includes("/forecasts/COL")) {
        return new Response(
          JSON.stringify({
            districtCode: "COL",
            horizonDays: 7,
            riskLevel: "high",
            predictedIncidence: 42.5,
            confidenceLow: 28,
            confidenceHigh: 59,
            modelVersion: "forecast-hybrid-h1-covidexcl-2026.12.10",
            generatedAt: "2026-12-10T12:00:00.000Z",
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          code: "not_found",
          message: "No forecast for districtCode=KIL horizonDays=7",
        }),
        { status: 404 },
      );
    });

    const colForecast = await getForecastByDistrict("COL", 7);
    assert.equal(colForecast.districtCode, "COL");
    assert.equal(colForecast.horizonDays, 7);
    assert.equal(colForecast.confidenceLow, 28);
    assert.equal(colForecast.confidenceHigh, 59);
    assert.equal(
      calls[0].url,
      "http://localhost:8000/v1/forecasts/COL?horizonDays=7",
    );

    await assert.rejects(
      () => getForecastByDistrict("KIL", 7),
      (err: unknown) => err instanceof ApiClientError && err.status === 404,
    );
  });

  it("maps backend Error payloads and network failures into ApiClientError", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    stubFetch(
      () =>
        new Response(
          JSON.stringify({ code: "unauthorized", message: "Token required" }),
          { status: 401 },
        ),
    );

    await assert.rejects(
      () => listAlerts(),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.status === 401 &&
        err.code === "unauthorized" &&
        !err.isNetworkError,
    );

    globalThis.fetch = (async () => {
      throw new TypeError("Network request failed");
    }) as typeof fetch;

    await assert.rejects(
      () => getHealth(),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.isNetworkError &&
        err.code === "network_error",
    );
  });

  it("rewrites localhost media URLs to match EXPO_PUBLIC_API_BASE_URL host", () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://10.0.2.2:8000/v1";
    assert.equal(
      resolveMediaUrl("http://127.0.0.1:8000/v1/media/reports/123/photo"),
      "http://10.0.2.2:8000/v1/media/reports/123/photo",
    );
    assert.equal(
      resolveMediaUrl("/v1/media/reports/123/photo"),
      "http://10.0.2.2:8000/v1/media/reports/123/photo",
    );
    assert.equal(resolveMediaUrl(null), null);
  });
});
