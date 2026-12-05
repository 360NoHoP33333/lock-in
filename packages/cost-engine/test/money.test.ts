import { describe, expect, it } from "vitest";

import {
  allocateMicros,
  formatMoney,
  microsToDecimalString,
  MoneyError,
  percentOf,
  scaleMicros,
  sumMicros,
  toMicros,
  zeroMicros,
  type Micros,
} from "../src/money.js";

describe("toMicros", () => {
  it("parses exact decimals without touching a float", () => {
    expect(toMicros("0.1")).toBe(100_000n);
    expect(toMicros("12.345678")).toBe(12_345_678n);
    expect(toMicros("1,234.56")).toBe(1_234_560_000n);
    expect(toMicros("₹ 12,45,600.00")).toBe(1_245_600_000_000n);
  });

  it("treats accounting parentheses as negative, like an export does", () => {
    expect(toMicros("(1.50)")).toBe(-1_500_000n);
    expect(toMicros("-1.50")).toBe(-1_500_000n);
  });

  it("refuses anything that is not an exact decimal", () => {
    expect(() => toMicros("1e5")).toThrow(MoneyError);
    expect(() => toMicros("1.2345678")).toThrow(MoneyError);
    expect(() => toMicros("abc")).toThrow(MoneyError);
    expect(() => toMicros("")).toThrow(MoneyError);
  });

  it("0.1 + 0.2 is exactly 0.3", () => {
    expect(sumMicros([toMicros("0.1"), toMicros("0.2")])).toBe(toMicros("0.3"));
  });
});

describe("scaleMicros", () => {
  it("applies a 20% reduction exactly", () => {
    expect(scaleMicros(toMicros("100.00"), 1n, 5n)).toBe(toMicros("20.00"));
  });

  it("rounds half away from zero", () => {
    expect(scaleMicros(toMicros("0.000001"), 1n, 2n)).toBe(1n as Micros);
    expect(scaleMicros(toMicros("-0.000001"), 1n, 2n)).toBe(-1n as Micros);
  });

  it("throws on division by zero rather than returning Infinity", () => {
    expect(() => scaleMicros(toMicros("1"), 1n, 0n)).toThrow(MoneyError);
  });
});

describe("allocateMicros", () => {
  it("never loses or invents a micro", () => {
    for (const total of ["0.01", "10.00", "999999.99", "0.000003"]) {
      const parts = allocateMicros(toMicros(total), [1n, 1n, 1n]);
      expect(sumMicros(parts)).toBe(toMicros(total));
    }
  });

  it("handles zero weights without dividing by zero", () => {
    const parts = allocateMicros(toMicros("10"), [0n, 0n]);
    expect(parts).toEqual([zeroMicros(), zeroMicros()]);
  });
});

describe("formatMoney", () => {
  it("groups INR in lakh/crore style", () => {
    expect(formatMoney(toMicros("1245600"), { currency: "INR" })).toBe("₹12,45,600.00");
    expect(formatMoney(toMicros("123456789"), { currency: "INR" })).toBe("₹12,34,56,789.00");
    expect(formatMoney(toMicros("1234567"), { currency: "USD" })).toBe("$1,234,567.00");
  });

  it("compacts to lakh and crore for INR, M and B for USD", () => {
    expect(formatMoney(toMicros("1245600"), { currency: "INR", style: "compact" })).toBe("₹12.46L");
    expect(formatMoney(toMicros("23500000"), { currency: "INR", style: "compact" })).toBe("₹2.35Cr");
    expect(formatMoney(toMicros("1250000"), { currency: "USD", style: "compact" })).toBe("$1.25M");
    expect(formatMoney(toMicros("2350000000"), { currency: "USD", style: "compact" })).toBe("$2.35B");
  });

  it("uses a true minus sign, not a hyphen, for negatives", () => {
    expect(formatMoney(toMicros("-42.5"), { currency: "USD" })).toBe("−$42.50");
  });

  it("only shows + when asked, because deltas and totals are different claims", () => {
    expect(formatMoney(toMicros("42.5"), { currency: "USD" })).toBe("$42.50");
    expect(formatMoney(toMicros("42.5"), { currency: "USD", signed: true })).toBe("+$42.50");
  });

  it("drops decimals when asked", () => {
    expect(formatMoney(toMicros("1234.56"), { currency: "USD", decimals: 0 })).toBe("$1,235");
  });
});

describe("percentOf", () => {
  it("is exact to the requested decimal place", () => {
    expect(percentOf(toMicros("1"), toMicros("3"), 1)).toBe("33.3%");
    expect(percentOf(toMicros("1"), toMicros("3"), 4)).toBe("33.3333%");
    expect(percentOf(toMicros("3"), toMicros("3"), 4)).toBe("100.0000%");
    expect(percentOf(toMicros("1"), zeroMicros(), 1)).toBe("0%");
  });

  it("rounds half up on the last requested digit", () => {
    expect(percentOf(toMicros("1"), toMicros("8"), 1)).toBe("12.5%");
    expect(percentOf(toMicros("1"), toMicros("16"), 1)).toBe("6.3%");
  });
});

describe("microsToDecimalString", () => {
  it("rounds half up and keeps the sign", () => {
    expect(microsToDecimalString(toMicros("1.005"), 2)).toBe("1.01");
    expect(microsToDecimalString(toMicros("-1.005"), 2)).toBe("-1.01");
    expect(microsToDecimalString(toMicros("0.004"), 2)).toBe("0.00");
  });
});
