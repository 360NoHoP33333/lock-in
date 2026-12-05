import { buildBundle } from "../src/aggregate.js";
import { toMicros, type Micros } from "../src/money.js";
import type { CanonicalRow } from "../src/types.js";

export function canonicalRow(overrides: Partial<CanonicalRow> = {}): CanonicalRow {
  return {
    date: "2026-01-01",
    service: "Amazon Elastic Compute Cloud - Compute",
    usageType: "EBS:VolumeUsage.gp2",
    operation: "CreateVolume",
    region: "us-east-1",
    accountId: "test-account",
    resourceId: "vol-test-1",
    costMicros: toMicros("1.00") as Micros,
    commitmentCoveredMicros: toMicros("0") as Micros,
    usageAmount: "1",
    usageUnit: "GB-Mo",
    currency: "USD",
    chargeCategory: "usage",
    ...overrides,
  };
}

export function fixtureBundle(rows: CanonicalRow[] = [canonicalRow()]) {
  return buildBundle(rows, {
    fileSha256: "fixture-hash",
    format: "cur-2",
    parserVersion: "fixture-parser",
  });
}
