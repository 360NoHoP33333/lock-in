import { fromMicrosString, type Micros } from "./money";
import type {
  AggregateBundle,
  BundleMeta,
  DailyRollup,
  EvidenceRow,
  Series,
  SeriesPoint,
} from "./types";

/**
 * Wire format. Micros are decimal strings on the wire and bigint in memory:
 * JSON has no bigint, and a float here would silently corrupt every total.
 *
 * The wire bundle is what the client uploads (gzipped), what is stored in
 * Postgres as jsonb, and what fixture files contain.
 */
export interface WireMeta extends Omit<BundleMeta, "totalCostMicros" | "serviceTotals"> {
  totalCostMicros: string;
  serviceTotals: Record<string, string>;
}

export interface WireDailyRollup extends Omit<DailyRollup, "costMicros" | "commitmentCoveredMicros"> {
  costMicros: string;
  commitmentCoveredMicros: string;
}

export interface WireSeriesPoint {
  date: string;
  costMicros: string;
}

export interface WireSeries extends Omit<Series, "totalCostMicros" | "points"> {
  totalCostMicros: string;
  points: WireSeriesPoint[];
}

export interface WireEvidenceRow extends Omit<EvidenceRow, "costMicros"> {
  costMicros: string;
}

export interface WireBundle {
  meta: WireMeta;
  dailyRollups: WireDailyRollup[];
  series: WireSeries[];
  evidence: Record<string, WireEvidenceRow[]>;
}

export function encodeBundle(bundle: AggregateBundle): WireBundle {
  return {
    meta: {
      ...bundle.meta,
      totalCostMicros: bundle.meta.totalCostMicros.toString(),
      serviceTotals: Object.fromEntries(
        Object.entries(bundle.meta.serviceTotals)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([service, value]) => [service, value.toString()]),
      ),
    },
    dailyRollups: bundle.dailyRollups.map((row) => ({
      ...row,
      costMicros: row.costMicros.toString(),
      commitmentCoveredMicros: row.commitmentCoveredMicros.toString(),
    })),
    series: bundle.series.map((series) => ({
      ...series,
      totalCostMicros: series.totalCostMicros.toString(),
      points: series.points.map((point) => ({
        date: point.date,
        costMicros: point.costMicros.toString(),
      })),
    })),
    evidence: Object.fromEntries(
      Object.entries(bundle.evidence)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, rows]) => [
          key,
          rows.map((row) => ({ ...row, costMicros: row.costMicros.toString() })),
        ]),
    ),
  };
}

function micros(value: string | number, where: string): Micros {
  if (typeof value === "number") {
    throw new TypeError(
      `Wire bundle carries a number at ${where}; money must be a decimal string. ` +
        `A number here means a float has already been through a total.`,
    );
  }
  return fromMicrosString(value);
}

export function decodeBundle(wire: WireBundle): AggregateBundle {
  const meta: BundleMeta = {
    ...wire.meta,
    totalCostMicros: micros(wire.meta.totalCostMicros, "meta.totalCostMicros"),
    serviceTotals: Object.fromEntries(
      Object.entries(wire.meta.serviceTotals).map(([service, value]) => [
        service,
        micros(value, `meta.serviceTotals.${service}`),
      ]),
    ),
  };

  return {
    meta,
    dailyRollups: wire.dailyRollups.map((row, index) => ({
      ...row,
      costMicros: micros(row.costMicros, `dailyRollups[${index}].costMicros`),
      commitmentCoveredMicros: micros(
        row.commitmentCoveredMicros,
        `dailyRollups[${index}].commitmentCoveredMicros`,
      ),
    })),
    series: wire.series.map((series, index) => ({
      ...series,
      totalCostMicros: micros(series.totalCostMicros, `series[${index}].totalCostMicros`),
      points: series.points.map<SeriesPoint>((point) => ({
        date: point.date,
        costMicros: micros(point.costMicros, `series[${index}].points.costMicros`),
      })),
    })),
    evidence: Object.fromEntries(
      Object.entries(wire.evidence).map(([key, rows]) => [
        key,
        rows.map<EvidenceRow>((row, index) => ({
          ...row,
          costMicros: micros(row.costMicros, `evidence.${key}[${index}].costMicros`),
        })),
      ]),
    ),
  };
}

export function bundleToJson(bundle: AggregateBundle): string {
  return JSON.stringify(encodeBundle(bundle));
}

export function bundleFromJson(json: string): AggregateBundle {
  return decodeBundle(JSON.parse(json) as WireBundle);
}
