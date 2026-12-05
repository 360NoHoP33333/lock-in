import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { toMicros } from "../src/money.js";
import { reconcileBundle, reconcileWithinTolerance } from "../src/reconcile.js";
import { bundleFromJson } from "../src/serialize.js";

const bundle = bundleFromJson(
  readFileSync(join(process.cwd(), "fixtures/bundle-messy.json"), "utf8"),
);

describe("reconcileBundle", () => {
  it("is exact on an untouched bundle", () => {
    const result = reconcileBundle(bundle);
    expect(result.ok).toBe(true);
    expect(result.percentText).toBe("100.0000%");
  });

  it("detects a single tampered rollup row", () => {
    const first = bundle.dailyRollups[0]!;
    const tampered = {
      ...bundle,
      dailyRollups: [
        { ...first, costMicros: (first.costMicros + 1_000_000n) as typeof first.costMicros },
        ...bundle.dailyRollups.slice(1),
      ],
    };

    const result = reconcileBundle(tampered);
    expect(result.ok).toBe(false);
    expect(result.deltaMicros).toBe(1_000_000n);
    expect(result.percentText).not.toBe("100.0000%");
  });
});

describe("reconcileWithinTolerance", () => {
  it("accepts Cost Explorer vs CUR drift under 1 percent", () => {
    expect(reconcileWithinTolerance(toMicros("1000"), toMicros("995.5")).ok).toBe(true);
  });

  it("rejects drift over the tolerance", () => {
    expect(reconcileWithinTolerance(toMicros("1000"), toMicros("980")).ok).toBe(false);
  });
});
