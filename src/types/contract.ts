/**
 * Pinned contract types and constants matching dengue-shared v0.1.0.
 * Source: openapi/openapi.yaml, constants/*.json, packages/ts/src/index.ts.
 */

export const DISTRICT_CODES = [
  "COL",
  "GAM",
  "KAL",
  "KAN",
  "MAT",
  "NUE",
  "GAL",
  "MTR",
  "HAM",
  "JAF",
  "KIL",
  "MAN",
  "VAV",
  "MUL",
  "BAT",
  "AMP",
  "TRI",
  "KUR",
  "PUT",
  "ANU",
  "POL",
  "BAD",
  "MON",
  "RAT",
  "KEG",
] as const;

export type DistrictCode = (typeof DISTRICT_CODES)[number];

export interface DistrictInfo {
  code: DistrictCode;
  name: string;
  province: string;
}

export const DISTRICTS: readonly DistrictInfo[] = [
  { code: "COL", name: "Colombo", province: "Western" },
  { code: "GAM", name: "Gampaha", province: "Western" },
  { code: "KAL", name: "Kalutara", province: "Western" },
  { code: "KAN", name: "Kandy", province: "Central" },
  { code: "MAT", name: "Matale", province: "Central" },
  { code: "NUE", name: "Nuwara Eliya", province: "Central" },
  { code: "GAL", name: "Galle", province: "Southern" },
  { code: "MTR", name: "Matara", province: "Southern" },
  { code: "HAM", name: "Hambantota", province: "Southern" },
  { code: "JAF", name: "Jaffna", province: "Northern" },
  { code: "KIL", name: "Kilinochchi", province: "Northern" },
  { code: "MAN", name: "Mannar", province: "Northern" },
  { code: "VAV", name: "Vavuniya", province: "Northern" },
  { code: "MUL", name: "Mullaitivu", province: "Northern" },
  { code: "BAT", name: "Batticaloa", province: "Eastern" },
  { code: "AMP", name: "Ampara", province: "Eastern" },
  { code: "TRI", name: "Trincomalee", province: "Eastern" },
  { code: "KUR", name: "Kurunegala", province: "North Western" },
  { code: "PUT", name: "Puttalam", province: "North Western" },
  { code: "ANU", name: "Anuradhapura", province: "North Central" },
  { code: "POL", name: "Polonnaruwa", province: "North Central" },
  { code: "BAD", name: "Badulla", province: "Uva" },
  { code: "MON", name: "Monaragala", province: "Uva" },
  { code: "RAT", name: "Ratnapura", province: "Sabaragamuwa" },
  { code: "KEG", name: "Kegalle", province: "Sabaragamuwa" },
] as const;

export const REPORT_STATUSES = [
  "submitted",
  "queued",
  "analyzing",
  "analyzed",
  "rejected",
  "closed",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface ReportStatusMeta {
  code: ReportStatus;
  label: string;
  description: string;
}

export const REPORT_STATUS_META: Record<ReportStatus, ReportStatusMeta> = {
  submitted: {
    code: "submitted",
    label: "Submitted",
    description: "Citizen report received by backend",
  },
  queued: {
    code: "queued",
    label: "Queued",
    description: "Waiting for CNN analysis",
  },
  analyzing: {
    code: "analyzing",
    label: "Analyzing",
    description: "CNN job in progress",
  },
  analyzed: {
    code: "analyzed",
    label: "Analyzed",
    description: "CNN result available",
  },
  rejected: {
    code: "rejected",
    label: "Rejected",
    description: "Invalid or spam report",
  },
  closed: {
    code: "closed",
    label: "Closed",
    description: "Handled by authorities",
  },
};

export const CNN_LABELS = [
  "breeding_likely",
  "breeding_unlikely",
  "uncertain",
  "invalid_image",
] as const;

export type CnnLabel = (typeof CNN_LABELS)[number];

export const CNN_LABEL_TEXT: Record<CnnLabel, string> = {
  breeding_likely: "Breeding likely",
  breeding_unlikely: "Breeding unlikely",
  uncertain: "Uncertain",
  invalid_image: "Invalid image",
};

export const RISK_LEVELS = ["low", "moderate", "high", "very_high"] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_LEVEL_TEXT: Record<RiskLevel, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  very_high: "Very high",
};

export const ALERT_LEVELS = ["info", "watch", "warning", "critical"] as const;

export type AlertLevel = (typeof ALERT_LEVELS)[number];

export const ALERT_LEVEL_TEXT: Record<AlertLevel, string> = {
  info: "Info",
  watch: "Watch",
  warning: "Warning",
  critical: "Critical",
};

export type HealthStatus = "ok" | "degraded" | "unavailable";

export interface HealthResponse {
  status: HealthStatus;
  version?: string | null;
  time?: string | null;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
}

export interface CnnAnalysis {
  reportId: string;
  label: CnnLabel;
  confidence: number;
  modelVersion: string;
  analyzedAt: string;
  extras?: Record<string, unknown>;
}

export interface Report {
  id: string;
  status: ReportStatus;
  districtCode?: DistrictCode | null;
  location: GeoPoint;
  notes?: string | null;
  photoUrl?: string | null;
  capturedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  cnn?: CnnAnalysis | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export interface ReportListResponse {
  items: Report[];
  pagination: Pagination;
}

export interface Forecast {
  districtCode: DistrictCode;
  horizonDays: number;
  riskLevel: RiskLevel;
  predictedIncidence: number;
  predictedDeaths?: number | null;
  confidenceLow?: number | null;
  confidenceHigh?: number | null;
  modelVersion: string;
  generatedAt: string;
}

export interface ForecastListResponse {
  items: Forecast[];
  pagination: Pagination;
}

export interface Alert {
  id: string;
  level: AlertLevel;
  districtCode?: DistrictCode | null;
  title: string;
  message: string;
  relatedReportId?: string | null;
  createdAt: string;
  expiresAt?: string | null;
}

export interface AlertListResponse {
  items: Alert[];
  pagination: Pagination;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ReportPhotoUpload {
  uri: string;
  name: string;
  type: string;
}

export interface CreateReportInput {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  districtCode?: DistrictCode | null;
  notes?: string | null;
  capturedAt?: string | null;
  photo: ReportPhotoUpload;
}

const DISTRICT_BY_CODE: Record<DistrictCode, DistrictInfo> = DISTRICTS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<DistrictCode, DistrictInfo>,
);

export function getDistrictByCode(
  code?: DistrictCode | null,
): DistrictInfo | null {
  if (!code) {
    return null;
  }
  return DISTRICT_BY_CODE[code] ?? null;
}

export function getDistrictLabel(code?: DistrictCode | null): string {
  const district = getDistrictByCode(code);
  if (!district) {
    return "Unspecified district";
  }
  return `${district.name} (${district.code})`;
}

export function getReportStatusMeta(status: ReportStatus): ReportStatusMeta {
  return REPORT_STATUS_META[status];
}

export function getCnnLabelText(label: CnnLabel): string {
  return CNN_LABEL_TEXT[label];
}

export function getRiskLevelText(level: RiskLevel): string {
  return RISK_LEVEL_TEXT[level];
}

export function getAlertLevelText(level: AlertLevel): string {
  return ALERT_LEVEL_TEXT[level];
}
