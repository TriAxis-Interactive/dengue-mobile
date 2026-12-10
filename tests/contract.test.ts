import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ALERT_LEVELS,
  CNN_LABELS,
  DISTRICT_CODES,
  DISTRICTS,
  REPORT_STATUSES,
  RISK_LEVELS,
  getAlertLevelText,
  getCnnLabelText,
  getDistrictByCode,
  getDistrictLabel,
  getReportStatusMeta,
  getRiskLevelText,
} from "../src/types/contract.ts";

describe("dengue-shared v0.1.0 contract", () => {
  it("defines all 25 administrative districts and excludes RDHS-only KLM", () => {
    assert.equal(DISTRICT_CODES.length, 25);
    assert.equal(DISTRICTS.length, 25);
    assert.ok(!DISTRICT_CODES.includes("KLM" as never));
    assert.deepEqual(
      DISTRICTS.map((d) => d.code),
      [...DISTRICT_CODES],
    );
    assert.equal(getDistrictByCode("COL")?.name, "Colombo");
    assert.equal(getDistrictLabel("COL"), "Colombo (COL)");
    assert.equal(getDistrictLabel(null), "Unspecified district");
  });

  it("matches exact v0.1.0 enums for statuses, CNN labels, risks, and alerts", () => {
    assert.deepEqual(REPORT_STATUSES, [
      "submitted",
      "queued",
      "analyzing",
      "analyzed",
      "rejected",
      "closed",
    ]);
    assert.deepEqual(CNN_LABELS, [
      "breeding_likely",
      "breeding_unlikely",
      "uncertain",
      "invalid_image",
    ]);
    assert.deepEqual(RISK_LEVELS, ["low", "moderate", "high", "very_high"]);
    assert.ok(!RISK_LEVELS.includes("critical" as never));
    assert.deepEqual(ALERT_LEVELS, ["info", "watch", "warning", "critical"]);
  });

  it("provides display labels for every contract enum value", () => {
    assert.equal(getReportStatusMeta("queued").label, "Queued");
    assert.equal(getCnnLabelText("breeding_likely"), "Breeding likely");
    assert.equal(getRiskLevelText("very_high"), "Very high");
    assert.equal(getAlertLevelText("warning"), "Warning");
  });
});
