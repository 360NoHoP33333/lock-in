import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { decodeBundle, encodeBundle, type WireBundle } from "../src/serialize.js";

const wire = JSON.parse(
  readFileSync(join(process.cwd(), "fixtures/bundle-small.json"), "utf8"),
) as WireBundle;

describe("wire format", () => {
  it("round-trips without changing a single micro", () => {
    const bundle = decodeBundle(wire);
    const again = decodeBundle(encodeBundle(bundle));
    expect(again.meta.totalCostMicros).toBe(bundle.meta.totalCostMicros);
    expect(again.dailyRollups.map((row) => row.costMicros)).toEqual(
      bundle.dailyRollups.map((row) => row.costMicros),
    );
  });

  it("keeps money as decimal strings on the wire", () => {
    const encoded = encodeBundle(decodeBundle(wire));
    expect(typeof encoded.meta.totalCostMicros).toBe("string");
    expect(typeof encoded.dailyRollups[0]!.costMicros).toBe("string");
  });

  it("refuses a number where a micro string belongs", () => {
    const corrupted = structuredClone(wire) as unknown as {
      meta: { totalCostMicros: unknown };
    };
    corrupted.meta.totalCostMicros = 322.34;
    expect(() => decodeBundle(corrupted as WireBundle)).toThrow(/decimal string/);
  });
});
