/**
 * Money is an integer number of micro-units (1e-6 of the major unit) and is
 * never represented as a float, anywhere, at any point in the pipeline.
 *
 * Parsing is exact: a decimal string is converted to an integer with bigint
 * arithmetic. `Number.parseFloat` is banned by lint for this reason, and
 * `microsToNumber` exists only for chart geometry, never for a total.
 */

declare const microsBrand: unique symbol;

export type Micros = bigint & { readonly [microsBrand]: "Micros" };

export type CurrencyCode = "USD" | "INR";

export const MICROS_PER_UNIT = 1_000_000n;

const DECIMAL = /^-?\d+(?:\.\d+)?$/;

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyError";
  }
}

/** Exact construction from a string. Rejects floats, exponentials, NaN. */
export function toMicros(input: string | bigint): Micros {
  if (typeof input === "bigint") return (input * MICROS_PER_UNIT) as Micros;

  const cleaned = input.trim().replace(/[,\s\u00a0\u20b9$]/g, "");
  const parenthesised = /^\((.*)\)$/.exec(cleaned);
  const normalised = parenthesised ? `-${parenthesised[1]}` : cleaned;

  if (!DECIMAL.test(normalised)) {
    throw new MoneyError(`Not an exact decimal amount: ${JSON.stringify(input)}`);
  }

  const negative = normalised.startsWith("-");
  const unsigned = negative ? normalised.slice(1) : normalised;
  const [whole = "0", fraction = ""] = unsigned.split(".");

  if (fraction.length > 6) {
    throw new MoneyError(
      `Amount has more precision than micros can represent: ${JSON.stringify(input)}`,
    );
  }

  const micros = BigInt(whole) * MICROS_PER_UNIT + BigInt(fraction.padEnd(6, "0"));
  return (negative ? -micros : micros) as Micros;
}

/**
 * Read a wire value that is already expressed in micros. Distinct from
 * toMicros(), which reads a major-unit decimal ("12.34" -> 12340000).
 * Conflating the two is a silent 10^6 error, so they are separate functions.
 */
export function fromMicrosString(value: string): Micros {
  const cleaned = value.trim();
  if (!/^-?\d+$/.test(cleaned)) {
    throw new MoneyError(`Not an integer micro amount: ${JSON.stringify(value)}`);
  }
  return BigInt(cleaned) as Micros;
}

export function fromMinorUnits(minor: bigint, exponent = 2): Micros {
  return (minor * 10n ** BigInt(6 - exponent)) as Micros;
}

export function zeroMicros(): Micros {
  return 0n as Micros;
}

export function addMicros(a: Micros, b: Micros): Micros {
  return (a + b) as Micros;
}

export function subMicros(a: Micros, b: Micros): Micros {
  return (a - b) as Micros;
}

export function negateMicros(a: Micros): Micros {
  return -a as Micros;
}

export function absMicros(a: Micros): Micros {
  return (a < 0n ? -a : a) as Micros;
}

export function sumMicros(values: readonly Micros[]): Micros {
  let total = 0n;
  for (const value of values) total += value;
  return total as Micros;
}

/** Half-up, away from zero — the accounting convention, applied once. */
function divideRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new MoneyError("Division by zero");
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const quotient = n / d;
  const remainder = n % d;
  const rounded = remainder * 2n >= d ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

/** Multiply by an exact rational: 0.2 is `scaleMicros(m, 1n, 5n)`, never 0.2. */
export function scaleMicros(value: Micros, numerator: bigint, denominator: bigint): Micros {
  return divideRound(value * numerator, denominator) as Micros;
}

/** Proportional allocation that never loses a micro to rounding. */
export function allocateMicros(total: Micros, weights: readonly bigint[]): Micros[] {
  const weightSum = weights.reduce((acc, w) => acc + w, 0n);
  if (weightSum === 0n) return weights.map(() => zeroMicros());

  const shares = weights.map((w) => divideRound(total * w, weightSum));
  const allocated = shares.reduce((acc, s) => acc + s, 0n);
  const drift = total - allocated;
  if (drift !== 0n && shares.length > 0) {
    shares[0] = shares[0]! + drift;
  }
  return shares as Micros[];
}

export function compareMicros(a: Micros, b: Micros): -1 | 0 | 1 {
  return a === b ? 0 : a < b ? -1 : 1;
}

/** Lossy by design. Chart geometry only — never a total, never a claim. */
export function microsToNumber(value: Micros): number {
  return Number(value) / 1e6;
}

export function microsToDecimalString(value: Micros, decimalPlaces = 2): string {
  if (decimalPlaces < 0 || decimalPlaces > 6 || !Number.isInteger(decimalPlaces)) {
    throw new MoneyError("decimalPlaces must be an integer in 0..6");
  }

  const negative = value < 0n;
  const absolute = negative ? -value : value;

  // Round once, in integer space: drop 10^(6-dp) micros per remaining step.
  const factor = 10n ** BigInt(6 - decimalPlaces);
  const scaled = divideRound(absolute, factor);
  const scale = 10n ** BigInt(decimalPlaces);
  const whole = scaled / scale;
  const fraction = scaled % scale;

  const body =
    decimalPlaces === 0
      ? `${whole}`
      : `${whole}.${fraction.toString().padStart(decimalPlaces, "0")}`;

  return negative && scaled !== 0n ? `-${body}` : body;
}

function groupDigits(digits: string, grouping: readonly number[]): string {
  let out = "";
  let index = digits.length;
  let groupIndex = 0;
  while (index > 0) {
    const size = grouping[Math.min(groupIndex, grouping.length - 1)]!;
    const start = Math.max(0, index - size);
    const chunk = digits.slice(start, index);
    out = out.length === 0 ? chunk : `${chunk},${out}`;
    index = start;
    groupIndex += 1;
  }
  return out;
}

const SYMBOLS: Record<CurrencyCode, string> = { USD: "$", INR: "\u20b9" };

export type MoneyStyle = "full" | "compact" | "exact";

export interface FormatMoneyOptions {
  currency: CurrencyCode;
  style?: MoneyStyle;
  /** Show a leading + on positive values. Used for deltas only. */
  signed?: boolean;
  /** 0 drops the decimals in "full" style. */
  decimals?: number;
}

/**
 * full:    INR ₹12,45,600.00 (lakh/crore grouping) | USD $1,245,600.00
 * compact: INR ₹12.46L / ₹2.35Cr               | USD $1.25M
 * exact:   the decimal string with no grouping
 */
export function formatMoney(value: Micros, options: FormatMoneyOptions): string {
  const { currency, style = "full", signed = false, decimals = 2 } = options;
  const negative = value < 0n;
  const absolute = (negative ? -value : value) as Micros;
  const sign = negative ? "\u2212" : signed && value > 0n ? "+" : "";

  if (style === "exact") {
    return `${sign}${SYMBOLS[currency]}${microsToDecimalString(absolute, 6).replace(/0+$/, "").replace(/\.$/, "")}`;
  }

  if (style === "compact") {
    // Thresholds and divisors are in micros. K=1e3 units, L=1e5, Cr=1e7.
    const units: Array<{ threshold: bigint; divisor: bigint; suffix: string }> =
      currency === "INR"
        ? [
            { threshold: 10n ** 13n, divisor: 10n ** 13n, suffix: "Cr" },
            { threshold: 10n ** 11n, divisor: 10n ** 11n, suffix: "L" },
            { threshold: 10n ** 9n, divisor: 10n ** 9n, suffix: "K" },
          ]
        : [
            { threshold: 10n ** 15n, divisor: 10n ** 15n, suffix: "B" },
            { threshold: 10n ** 12n, divisor: 10n ** 12n, suffix: "M" },
            { threshold: 10n ** 9n, divisor: 10n ** 9n, suffix: "K" },
          ];

    for (const unit of units) {
      if (absolute >= unit.threshold) {
        const hundredths = divideRound(absolute * 100n, unit.divisor);
        const wholePart = hundredths / 100n;
        const fractionPart = hundredths % 100n;
        const fractionText = fractionPart === 0n ? "" : `.${fractionPart.toString().padStart(2, "0")}`;
        return `${sign}${SYMBOLS[currency]}${wholePart}${fractionText}${unit.suffix}`;
      }
    }
    return `${sign}${SYMBOLS[currency]}${divideRound(absolute, MICROS_PER_UNIT)}`;
  }

  const dp = Math.min(Math.max(decimals, 0), 6);
  const plain = microsToDecimalString(absolute, dp);
  const [whole = "0", fraction] = plain.split(".");
  const grouping = currency === "INR" ? [3, 2] : [3];
  const grouped = groupDigits(whole, grouping);
  return `${sign}${SYMBOLS[currency]}${grouped}${fraction ? `.${fraction}` : ""}`;
}

/** Exact ratio rendered as a percentage, e.g. 1.0 → "45.0%". */
export function percentOf(part: Micros, whole: Micros, decimals = 1): string {
  if (whole === 0n) return "0%";
  const scale = 10n ** BigInt(decimals);
  const scaled = divideRound(part * 100n * scale, whole);
  const negative = scaled < 0n;
  const absolute = (negative ? -scaled : scaled) as Micros;
  const sign = negative ? "\u2212" : "";
  const wholePart = absolute / scale;
  const fraction = absolute % scale;
  const fractionText = decimals > 0 ? `.${fraction.toString().padStart(decimals, "0")}` : "";
  return `${sign}${wholePart}${fractionText}%`;
}
