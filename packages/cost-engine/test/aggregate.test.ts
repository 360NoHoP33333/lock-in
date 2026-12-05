import { describe, expect, it } from "vitest";

import { buildBundle, seriesKeyFor, verifyBundleIntegrity } from "../src/aggregate.js";
import { sumMicros, toMicros, type Micros } from "../src/money.js";
import { bundleToJson } from "../src/serialize.js";
import { MAX_SERIES, OTHER_SERIES, type CanonicalRow } from "../src/types.js";
import { canonicalRow } from "./helpers.js";

function canonical(overrides: Partial<CanonicalRow> = {}): CanonicalRow {
  return canonicalRow(overrides);
}

describe("buildBundle output", () => {
  const bundle = buildBundle([
    canonical({ date: "2026-01-01", resourceId: "vol-a", costMicros: toMicros("1") as Micros }),
    canonical({ date: "2026-01-02", resourceId: "vol-a", costMicros: toMicros("2") as Micros }),
    canonical({ date: "2026-01-01", resourceId: "vol-b", costMicros: toMicros("3") as Micros }),
  ], { fileSha256: "output-test", format: "cur-2", parserVersion: "test" });

  it("reconciles against its own meta", () => {
    expect(verifyBundleIntegrity(bundle)).toEqual([]);
  });

  it("has rollups that sum to the reported total", () => {
    expect(sumMicros(bundle.dailyRollups.map((row) => row.costMicros))).toBe(bundle.meta.totalCostMicros);
  });

  it("records days covered from the stated period", () => {
    expect(bundle.meta.daysCovered).toBeGreaterThan(0);
    expect(bundle.meta.daysCovered).toBeLessThanOrEqual(400);
  });
});

describe("buildBundle", () => {
  it("is deterministic: two runs produce byte-identical JSON", () => {
    const rows = [
      canonical({ date: "2026-01-02", resourceId: "vol-b", costMicros: toMicros("2") as Micros }),
      canonical({ date: "2026-01-01", resourceId: "vol-a", costMicros: toMicros("1") as Micros }),
      canonical({ date: "2026-01-01", resourceId: "vol-c", costMicros: toMicros("3") as Micros }),
    ].sort((a, b) => (a.date < b.date ? -1 : 1));

    const options = { fileSha256: "deadbeef", format: "cur-2" as const, parserVersion: "0.1.0" };
    expect(bundleToJson(buildBundle(rows, options))).toBe(bundleToJson(buildBundle(rows, options)));
  });

  it("preserves the service total when folding low-value series", () => {
    const rows = [
      canonical({ resourceId: "vol-big", costMicros: toMicros("1000") as Micros }),
      canonical({ resourceId: "vol-tiny", costMicros: toMicros("0.01") as Micros }),
    ];
    const bundle = buildBundle(rows, {
      fileSha256: "x",
      format: "cur-2",
      parserVersion: "0.1.0",
    });

    expect(bundle.meta.truncated.seriesFolded).toBe(1);
    expect(bundle.meta.truncated.reasons).toContain("below-share-threshold");
    expect(bundle.series.some((series) => series.usageType === OTHER_SERIES)).toBe(true);
    expect(sumMicros(bundle.dailyRollups.map((row) => row.costMicros))).toBe(
      toMicros("1000.01"),
    );
  });

  it("caps series and counts what it dropped", () => {
    const rows = Array.from({ length: MAX_SERIES + 25 }, (_, index) =>
      canonical({
        resourceId: `vol-${index.toString().padStart(4, "0")}`,
        costMicros: toMicros("10") as Micros,
      }),
    ).sort((a, b) => (a.resourceId! < b.resourceId! ? -1 : 1));

    const bundle = buildBundle(rows, {
      fileSha256: "y",
      format: "cur-2",
      parserVersion: "0.1.0",
    });

    expect(bundle.series.filter((series) => series.usageType !== OTHER_SERIES)).toHaveLength(
      MAX_SERIES,
    );
    expect(bundle.meta.truncated.seriesCapped).toBe(25);
    expect(bundle.meta.truncated.reasons).toContain("max-series-cap");
  });

  it("caps evidence per series without touching totals", () => {
    const rows = Array.from({ length: 60 }, (_, index) =>
      canonical({
        date: `2026-01-${String((index % 28) + 1).padStart(2, "0")}`,
        resourceId: "vol-hot",
        costMicros: toMicros("1") as Micros,
      }),
    ).sort((a, b) => (a.date < b.date ? -1 : 1));

    const bundle = buildBundle(rows, {
      fileSha256: "z",
      format: "cur-2",
      parserVersion: "0.1.0",
    });

    expect(bundle.evidence["vol-hot"]).toHaveLength(50);
    expect(bundle.meta.truncated.evidenceDropped).toBe(10);
    expect(bundle.meta.truncated.reasons).toContain("evidence-row-cap");
    expect(bundle.meta.totalCostMicros).toBe(toMicros("60"));
  });

  it("refuses an empty upload instead of producing a zero report", () => {
    expect(() =>
      buildBundle([], { fileSha256: "e", format: "cur-2", parserVersion: "0.1.0" }),
    ).toThrow(/empty upload/);
  });

  it("derives a stable series key when ResourceId is missing", () => {
    expect(
      seriesKeyFor(canonical({ resourceId: null, service: "AWS Lambda", usageType: "Lambda-GB-Second", region: null })),
    ).toBe("AWS Lambda|Lambda-GB-Second|global");
  });
});
