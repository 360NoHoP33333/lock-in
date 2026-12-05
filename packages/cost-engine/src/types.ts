import type { CurrencyCode, Micros } from "./money";

/** ISO calendar date, `YYYY-MM-DD`. Billing days are calendar days, never instants. */
export type IsoDate = string;

export type Confidence = "high" | "medium" | "low";

/**
 * Confidence is a property of the evidence, not of the marketing.
 * high   — the SKU/config is directly visible in the billing line
 * medium — inferred from the shape of spend
 * low    — requires the customer to confirm something we cannot see
 */
export const CONFIDENCE_WEIGHT: Record<Confidence, number> = {
  high: 0.9,
  medium: 0.6,
  low: 0.3,
};

export type ChargeCategory =
  | "usage"
  | "commitment-fee"
  | "credit"
  | "refund"
  | "tax"
  | "support"
  | "marketplace"
  | "unknown";

export const BILLING_FORMATS = ["cur-legacy", "cur-2", "ce-export"] as const;
export type BillingFormat = (typeof BILLING_FORMATS)[number];

/** One normalised line item. The only shape the engine ever sees. */
export interface CanonicalRow {
  date: IsoDate;
  service: string;
  usageType: string;
  operation: string | null;
  region: string | null;
  accountId: string;
  /** null when the export does not carry ResourceId (common for Cost Explorer). */
  resourceId: string | null;
  costMicros: Micros;
  /** Portion of costMicros covered by a Savings Plan or RI — never claimed as savings. */
  commitmentCoveredMicros: Micros;
  usageAmount: string;
  usageUnit: string;
  currency: CurrencyCode;
  chargeCategory: ChargeCategory;
}

/* ------------------------------------------------------------------ bundle */

/**
 * The aggregate bundle is the *only* thing that leaves the browser.
 * The raw CSV never reaches the server.
 *
 * Invariants (enforced by tests):
 *  - sum(dailyRollups.costMicros) === meta.totalCostMicros
 *  - sum(dailyRollups | grouped by service) === meta.serviceTotals
 *  - folding low-value series into `__other__` never changes a service total
 */
export interface BundleMeta {
  fileSha256: string;
  rowCount: number;
  periodStart: IsoDate;
  periodEnd: IsoDate;
  daysCovered: number;
  currency: CurrencyCode;
  format: BillingFormat;
  parserVersion: string;
  engineVersion: string;
  totalCostMicros: Micros;
  serviceTotals: Record<string, Micros>;
  truncated: BundleTruncation;
}

export type TruncationReason = "below-share-threshold" | "max-series-cap" | "evidence-row-cap";

export interface BundleTruncation {
  /** Series below the share threshold that were folded into a per-service `__other__` bucket. */
  seriesFolded: number;
  /** Series dropped from itemised output because the cap was hit (folded into `__other__`). */
  seriesCapped: number;
  /** Evidence rows not uploaded because a series exceeded the per-series cap. */
  evidenceDropped: number;
  /** Unique machine-readable reasons corresponding to every non-zero truncation count. */
  reasons: TruncationReason[];
}

export interface DailyRollup {
  date: IsoDate;
  service: string;
  usageType: string;
  region: string | null;
  accountId: string;
  costMicros: Micros;
  commitmentCoveredMicros: Micros;
  usageAmount: string;
  usageUnit: string;
}

export interface SeriesPoint {
  date: IsoDate;
  costMicros: Micros;
}

export interface Series {
  /** `${resourceId}` when present, otherwise `${service}|${usageType}|${region}`. */
  key: string;
  resourceId: string | null;
  service: string;
  usageType: string;
  region: string | null;
  accountId: string;
  totalCostMicros: Micros;
  points: readonly SeriesPoint[];
}

export interface EvidenceRow {
  date: IsoDate;
  service: string;
  usageType: string;
  operation: string | null;
  region: string | null;
  accountId: string;
  resourceId: string | null;
  costMicros: Micros;
  usageAmount: string;
  usageUnit: string;
  chargeCategory: ChargeCategory;
}

export interface AggregateBundle {
  meta: BundleMeta;
  dailyRollups: readonly DailyRollup[];
  series: readonly Series[];
  evidence: Readonly<Record<string, readonly EvidenceRow[]>>;
}

/* -------------------------------------------------------------- thresholds */

/**
 * 0.05% of period spend, not 0.5%. At 0.5% at most 200 series could ever clear
 * the bar (200 x 0.5% = 100%), which would make MAX_SERIES unreachable and hide
 * most of a real account's resources. 0.05% keeps a 300-instance account fully
 * itemised and lets the 500 cap do the work it was written for.
 */
export const SERIES_SHARE_THRESHOLD = 0.0005;
export const MAX_SERIES = 500;
export const MAX_EVIDENCE_PER_SERIES = 50;
export const OTHER_SERIES = "__other__";

/** Ledger rules from the brief, applied to every savings number we show. */
export const MIN_DAYS_TO_ANNUALISE = 14;
export const DAYS_PER_MONTH = 30.4375;
export const MAX_EXTRAPOLATION_FACTOR = 2;

export const ENGINE_VERSION = "0.1.0";
export const PARSER_VERSION = "0.1.0";
