import { addMicros, sumMicros, zeroMicros, type Micros } from "./money";
import {
  ENGINE_VERSION,
  MAX_EVIDENCE_PER_SERIES,
  MAX_SERIES,
  SERIES_SHARE_THRESHOLD,
  OTHER_SERIES,
  type AggregateBundle,
  type BillingFormat,
  type BundleMeta,
  type BundleTruncation,
  type CanonicalRow,
  type DailyRollup,
  type EvidenceRow,
  type IsoDate,
  type Series,
  type SeriesPoint,
} from "./types";

export interface BuildBundleOptions {
  fileSha256: string;
  format: BillingFormat;
  parserVersion: string;
  /** Billing period as stated by the export. Defaults to the row span. */
  period?: { start: IsoDate; end: IsoDate };
}

const byString = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function daysBetweenInclusive(start: IsoDate, end: IsoDate): number {
  const s = Date.UTC(
    Number(start.slice(0, 4)),
    Number(start.slice(5, 7)) - 1,
    Number(start.slice(8, 10)),
  );
  const e = Date.UTC(
    Number(end.slice(0, 4)),
    Number(end.slice(5, 7)) - 1,
    Number(end.slice(8, 10)),
  );
  return Math.floor((e - s) / 86_400_000) + 1;
}

export function seriesKeyFor(row: CanonicalRow): string {
  if (row.resourceId) return row.resourceId;
  return `${row.service}|${row.usageType}|${row.region ?? "global"}`;
}

interface MutableSeries {
  key: string;
  resourceId: string | null;
  service: string;
  usageType: string;
  region: string | null;
  accountId: string;
  total: Micros;
  points: Map<IsoDate, Micros>;
}

interface MutableRollup extends DailyRollup {}

/**
 * Build the uploadable bundle from normalised rows.
 *
 * Determinism: every collection is sorted by a stable key before it is
 * returned, so two runs over the same file produce byte-identical JSON. The
 * M1 acceptance test depends on this.
 */
export function buildBundle(
  rows: readonly CanonicalRow[],
  options: BuildBundleOptions,
): AggregateBundle {
  if (rows.length === 0) {
    throw new Error("buildBundle: no rows — an empty upload is not a valid bundle");
  }

  const periodStart = options.period?.start ?? rows[0]!.date;
  const periodEnd = options.period?.end ?? rows[rows.length - 1]!.date;

  let totalCost = zeroMicros();
  const serviceTotals = new Map<string, Micros>();

  rows.forEach((row) => {
    totalCost = addMicros(totalCost, row.costMicros);
    serviceTotals.set(
      row.service,
      addMicros(serviceTotals.get(row.service) ?? zeroMicros(), row.costMicros),
    );
  });

  /* ------------------------------------------------------------- rollups */
  const rollups = new Map<string, MutableRollup>();
  for (const row of rows) {
    const key = [
      row.date,
      row.service,
      row.usageType,
      row.region ?? "",
      row.accountId,
    ].join("\u0001");
    const existing = rollups.get(key);
    if (existing) {
      existing.costMicros = addMicros(existing.costMicros, row.costMicros);
      existing.commitmentCoveredMicros = addMicros(
        existing.commitmentCoveredMicros,
        row.commitmentCoveredMicros,
      );
      existing.usageAmount = (
        Number(existing.usageAmount) + Number(row.usageAmount)
      ).toString();
    } else {
      rollups.set(key, {
        date: row.date,
        service: row.service,
        usageType: row.usageType,
        region: row.region,
        accountId: row.accountId,
        costMicros: row.costMicros,
        commitmentCoveredMicros: row.commitmentCoveredMicros,
        usageAmount: row.usageAmount,
        usageUnit: row.usageUnit,
      });
    }
  }

  /* -------------------------------------------------------------- series */
  const seriesMap = new Map<string, MutableSeries>();
  for (const row of rows) {
    const key = seriesKeyFor(row);
    const existing = seriesMap.get(key);
    if (existing) {
      existing.total = addMicros(existing.total, row.costMicros);
      existing.points.set(
        row.date,
        addMicros(existing.points.get(row.date) ?? zeroMicros(), row.costMicros),
      );
    } else {
      seriesMap.set(key, {
        key,
        resourceId: row.resourceId,
        service: row.service,
        usageType: row.usageType,
        region: row.region,
        accountId: row.accountId,
        total: row.costMicros,
        points: new Map([[row.date, row.costMicros]]),
      });
    }
  }

  const thresholdNumerator = Math.round(SERIES_SHARE_THRESHOLD * 1000); // 5 of 1000
  const keepsSeries = (value: Micros): boolean =>
    value * 1000n >= totalCost * BigInt(thresholdNumerator);

  const kept: MutableSeries[] = [];
  const truncated: BundleTruncation = {
    seriesFolded: 0,
    seriesCapped: 0,
    evidenceDropped: 0,
    reasons: [],
  };
  const recordTruncation = (reason: BundleTruncation["reasons"][number]) => {
    if (!truncated.reasons.includes(reason)) truncated.reasons.push(reason);
  };

  for (const series of seriesMap.values()) {
    if (series.total > 0n && keepsSeries(series.total)) kept.push(series);
    else {
      truncated.seriesFolded += 1;
      recordTruncation("below-share-threshold");
    }
  }

  kept.sort((a, b) => (a.total === b.total ? byString(a.key, b.key) : a.total > b.total ? -1 : 1));

  let keptSeries = kept;
  if (keptSeries.length > MAX_SERIES) {
    truncated.seriesCapped = keptSeries.length - MAX_SERIES;
    recordTruncation("max-series-cap");
    keptSeries = keptSeries.slice(0, MAX_SERIES);
  }

  const series: Series[] = keptSeries.map((entry) => ({
    key: entry.key,
    resourceId: entry.resourceId,
    service: entry.service,
    usageType: entry.usageType,
    region: entry.region,
    accountId: entry.accountId,
    totalCostMicros: entry.total,
    points: [...entry.points.entries()]
      .sort(([a], [b]) => byString(a, b))
      .map<SeriesPoint>(([date, costMicros]) => ({ date, costMicros })),
  }));

  // One folded bucket per service, so service totals still reconcile and the
  // UI can honestly say "N resources grouped as other".
  const foldedByService = new Map<string, MutableSeries>();
  for (const series of seriesMap.values()) {
    if (series.total > 0n && keepsSeries(series.total)) continue;
    const key = `${series.service}\u0001${OTHER_SERIES}`;
    const existing = foldedByService.get(key);
    if (existing) {
      existing.total = addMicros(existing.total, series.total);
      for (const [date, value] of series.points) {
        existing.points.set(date, addMicros(existing.points.get(date) ?? zeroMicros(), value));
      }
    } else {
      foldedByService.set(key, {
        key: `${series.service}|${OTHER_SERIES}`,
        resourceId: null,
        service: series.service,
        usageType: OTHER_SERIES,
        region: null,
        accountId: series.accountId,
        total: series.total,
        points: new Map(series.points),
      });
    }
  }

  const folded: Series[] = [...foldedByService.values()]
    .sort((a, b) => byString(a.key, b.key))
    .map((entry) => ({
      key: entry.key,
      resourceId: null,
      service: entry.service,
      usageType: OTHER_SERIES,
      region: null,
      accountId: entry.accountId,
      totalCostMicros: entry.total,
      points: [...entry.points.entries()]
        .sort(([a], [b]) => byString(a, b))
        .map<SeriesPoint>(([date, costMicros]) => ({ date, costMicros })),
    }));

  /* ------------------------------------------------------------ evidence */
  const evidence: Record<string, EvidenceRow[]> = {};
  const keptKeys = new Set(series.map((entry) => entry.key));
  const rowsBySeries = new Map<string, CanonicalRow[]>();

  for (const row of rows) {
    const key = seriesKeyFor(row);
    if (!keptKeys.has(key)) continue;
    const bucket = rowsBySeries.get(key);
    if (bucket) bucket.push(row);
    else rowsBySeries.set(key, [row]);
  }

  for (const key of [...rowsBySeries.keys()].sort(byString)) {
    const bucket = rowsBySeries.get(key)!;
    bucket.sort((a, b) =>
      a.costMicros === b.costMicros ? byString(a.date, b.date) : a.costMicros > b.costMicros ? -1 : 1,
    );
    if (bucket.length > MAX_EVIDENCE_PER_SERIES) {
      truncated.evidenceDropped += bucket.length - MAX_EVIDENCE_PER_SERIES;
      recordTruncation("evidence-row-cap");
    }
    evidence[key] = bucket.slice(0, MAX_EVIDENCE_PER_SERIES).map<EvidenceRow>((row) => ({
      date: row.date,
      service: row.service,
      usageType: row.usageType,
      operation: row.operation,
      region: row.region,
      accountId: row.accountId,
      resourceId: row.resourceId,
      costMicros: row.costMicros,
      usageAmount: row.usageAmount,
      usageUnit: row.usageUnit,
      chargeCategory: row.chargeCategory,
    }));
  }

  const meta: BundleMeta = {
    fileSha256: options.fileSha256,
    rowCount: rows.length,
    periodStart,
    periodEnd,
    daysCovered: daysBetweenInclusive(periodStart, periodEnd),
    currency: rows[0]!.currency,
    format: options.format,
    parserVersion: options.parserVersion,
    engineVersion: ENGINE_VERSION,
    totalCostMicros: totalCost,
    serviceTotals: Object.fromEntries(
      [...serviceTotals.entries()]
        .sort(([a], [b]) => byString(a, b))
        .map(([service, cost]) => [service, cost]),
    ),
    truncated,
  };

  return {
    meta,
    dailyRollups: [...rollups.values()].sort(
      (a, b) =>
        byString(a.date, b.date) ||
        byString(a.service, b.service) ||
        byString(a.usageType, b.usageType) ||
        byString(a.region ?? "", b.region ?? "") ||
        byString(a.accountId, b.accountId),
    ),
    series: [...series, ...folded],
    evidence,
  };
}

/** Assert the bundle's own arithmetic before it is allowed to be scored. */
export function verifyBundleIntegrity(bundle: AggregateBundle): string[] {
  const problems: string[] = [];
  const rollupTotal = sumMicros(bundle.dailyRollups.map((row) => row.costMicros));

  if (rollupTotal !== bundle.meta.totalCostMicros) {
    problems.push(
      `total mismatch: rollups ${rollupTotal} vs meta ${bundle.meta.totalCostMicros}`,
    );
  }

  const byService = new Map<string, Micros>();
  for (const row of bundle.dailyRollups) {
    byService.set(row.service, addMicros(byService.get(row.service) ?? zeroMicros(), row.costMicros));
  }

  for (const [service, expected] of Object.entries(bundle.meta.serviceTotals)) {
    const actual = byService.get(service) ?? zeroMicros();
    if (actual !== expected) {
      problems.push(`service mismatch (${service}): ${actual} vs ${expected}`);
    }
  }

  return problems;
}
