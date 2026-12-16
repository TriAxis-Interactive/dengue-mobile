import type {
  AlertLevel,
  AlertListResponse,
  ApiError,
  CnnAnalysis,
  CreateReportInput,
  DistrictCode,
  Forecast,
  ForecastListResponse,
  HealthResponse,
  Report,
  ReportListResponse,
  ReportStatus,
} from "../types/contract";

const DEFAULT_API_BASE_URL = "http://localhost:8000/v1";

let currentAuthToken: string | null = null;

/**
 * Sets an in-memory Bearer JWT for subsequent public API requests.
 * Never store long-lived secrets or SERVICE_TOKEN here.
 */
export function setAuthToken(token: string | null): void {
  const trimmed = token?.trim();
  currentAuthToken = trimmed ? trimmed : null;
}

export function getAuthToken(): string | null {
  return currentAuthToken;
}

export function clearAuthToken(): void {
  currentAuthToken = null;
}

export interface RequestOptions {
  authToken?: string;
  signal?: AbortSignal;
}

export interface ListReportsParams {
  page?: number;
  pageSize?: number;
  status?: ReportStatus;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: "Bearer";
  role: "citizen" | "officer";
  expiresIn: number;
}

export interface ListForecastsParams {
  districtCode?: DistrictCode;
  horizonDays?: number;
  page?: number;
  pageSize?: number;
}

export interface ListAlertsParams {
  districtCode?: DistrictCode;
  level?: AlertLevel;
  page?: number;
  pageSize?: number;
}

export class ApiClientError extends Error {
  status?: number;
  code: string;
  details?: Record<string, unknown>;
  isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      details?: Record<string, unknown>;
      isNetworkError?: boolean;
    } = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code ?? "error";
    this.details = options.details;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

export function getApiBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, "");
}

function extractOrigin(url: string): string | null {
  const match = /^(https?:\/\/[^/]+)/i.exec(url);
  return match ? match[1] : null;
}

/**
 * Resolves backend-mediated photo URLs so localhost/127.0.0.1 URLs returned by
 * local development servers still load when EXPO_PUBLIC_API_BASE_URL uses a LAN
 * IP or Android emulator host (e.g. 10.0.2.2).
 */
export function resolveMediaUrl(photoUrl?: string | null): string | null {
  if (!photoUrl) {
    return null;
  }

  const baseOrigin = extractOrigin(getApiBaseUrl());
  const photoOrigin = extractOrigin(photoUrl);

  if (!baseOrigin) {
    return photoUrl;
  }

  if (!photoOrigin) {
    const suffix = photoUrl.startsWith("/") ? photoUrl : `/${photoUrl}`;
    return `${baseOrigin}${suffix}`;
  }

  const isLocalOrigin = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(
    photoOrigin,
  );
  if (isLocalOrigin && photoOrigin !== baseOrigin) {
    return `${baseOrigin}${photoUrl.slice(photoOrigin.length)}`;
  }

  return photoUrl;
}

function buildHeaders(
  options?: RequestOptions,
  extra?: Record<string, string>,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extra,
  };
  const token = options?.authToken ?? currentAuthToken;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function buildQuery(
  entries: Record<string, string | number | undefined>,
): string {
  const params = Object.entries(entries)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    );
  return params.length > 0 ? `?${params.join("&")}` : "";
}

function isApiErrorBody(value: unknown): value is ApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof (value as ApiError).code === "string" &&
    "message" in value &&
    typeof (value as ApiError).message === "string"
  );
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  options?: RequestOptions,
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      signal: options?.signal,
      headers: {
        ...buildHeaders(options),
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch (err) {
    throw new ApiClientError(
      err instanceof Error
        ? err.message
        : "Unable to reach the Dengue Watch backend.",
      {
        code: "network_error",
        isNetworkError: true,
      },
    );
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (isApiErrorBody(parsed)) {
      throw new ApiClientError(parsed.message, {
        status: response.status,
        code: parsed.code,
        details: parsed.details,
        isNetworkError: false,
      });
    }
    throw new ApiClientError(
      rawText || `Request failed with HTTP ${response.status}`,
      {
        status: response.status,
        code: "http_error",
        isNetworkError: false,
      },
    );
  }

  return parsed as T;
}

export function login(
  username: string,
  password: string,
  options?: RequestOptions,
): Promise<LoginResponse> {
  return requestJson<LoginResponse>(
    "/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    },
    { ...options, authToken: "" },
  );
}

export function getHealth(options?: RequestOptions): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health", { method: "GET" }, options);
}

export function getReady(options?: RequestOptions): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/ready", { method: "GET" }, options);
}

export async function createReport(
  input: CreateReportInput,
  options?: RequestOptions,
): Promise<Report> {
  const formData = new FormData();
  formData.append("latitude", String(input.latitude));
  formData.append("longitude", String(input.longitude));

  if (
    input.accuracyMeters !== undefined &&
    input.accuracyMeters !== null &&
    Number.isFinite(input.accuracyMeters)
  ) {
    formData.append("accuracyMeters", String(input.accuracyMeters));
  }

  if (input.districtCode) {
    formData.append("districtCode", input.districtCode);
  }

  const trimmedNotes = input.notes?.trim();
  if (trimmedNotes) {
    formData.append("notes", trimmedNotes);
  }

  if (input.capturedAt) {
    formData.append("capturedAt", input.capturedAt);
  }

  if (typeof document !== "undefined") {
    const blobResponse = await fetch(input.photo.uri);
    const blob = await blobResponse.blob();
    formData.append("photo", blob, input.photo.name);
  } else {
    formData.append("photo", {
      uri: input.photo.uri,
      name: input.photo.name,
      type: input.photo.type,
    } as unknown as Blob);
  }

  return requestJson<Report>(
    "/reports",
    {
      method: "POST",
      body: formData,
    },
    options,
  );
}

export function listReports(
  params: ListReportsParams = {},
  options?: RequestOptions,
): Promise<ReportListResponse> {
  const clampedPageSize =
    params.pageSize !== undefined
      ? Math.min(100, Math.max(1, params.pageSize))
      : undefined;

  const query = buildQuery({
    page: params.page,
    pageSize: clampedPageSize,
    status: params.status,
  });

  return requestJson<ReportListResponse>(
    `/reports${query}`,
    { method: "GET" },
    options,
  );
}

export function getReport(
  reportId: string,
  options?: RequestOptions,
): Promise<Report> {
  return requestJson<Report>(
    `/reports/${encodeURIComponent(reportId)}`,
    { method: "GET" },
    options,
  );
}

export function getReportCnn(
  reportId: string,
  options?: RequestOptions,
): Promise<CnnAnalysis> {
  return requestJson<CnnAnalysis>(
    `/reports/${encodeURIComponent(reportId)}/cnn`,
    { method: "GET" },
    options,
  );
}

export function listForecasts(
  params: ListForecastsParams = {},
  options?: RequestOptions,
): Promise<ForecastListResponse> {
  const clampedPageSize =
    params.pageSize !== undefined
      ? Math.min(100, Math.max(1, params.pageSize))
      : undefined;

  const query = buildQuery({
    districtCode: params.districtCode,
    horizonDays: params.horizonDays,
    page: params.page,
    pageSize: clampedPageSize,
  });

  return requestJson<ForecastListResponse>(
    `/forecasts${query}`,
    { method: "GET" },
    options,
  );
}

export function getForecastByDistrict(
  districtCode: DistrictCode,
  horizonDays = 7,
  options?: RequestOptions,
): Promise<Forecast> {
  const query = buildQuery({ horizonDays });
  return requestJson<Forecast>(
    `/forecasts/${encodeURIComponent(districtCode)}${query}`,
    { method: "GET" },
    options,
  );
}

export function listAlerts(
  params: ListAlertsParams = {},
  options?: RequestOptions,
): Promise<AlertListResponse> {
  const clampedPageSize =
    params.pageSize !== undefined
      ? Math.min(100, Math.max(1, params.pageSize))
      : undefined;

  const query = buildQuery({
    districtCode: params.districtCode,
    level: params.level,
    page: params.page,
    pageSize: clampedPageSize,
  });

  return requestJson<AlertListResponse>(
    `/alerts${query}`,
    { method: "GET" },
    options,
  );
}
