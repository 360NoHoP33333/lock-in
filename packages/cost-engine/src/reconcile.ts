import { absMicros, addMicros, percentOf, subMicros, zeroMicros, type Micros } from "./money";
import type { AggregateBundle } from "./types";

export interface ServiceReconciliation {
  service: string;
  expectedMicros: Micros;
  actualMicros: Micros;
  deltaMicros: Micros;
}

export interface Reconciliation {
  /** True only when the recomputation is bit-identical, not within tolerance. */
  ok: boolean;
  deltaMicros: Micros;
  /** 100.0000% when exact. The results header shows this number, so it must not lie. */
  percentText: string;
  perService: readonly ServiceReconciliation[];
}

/**
 * Recompute every service total from the daily rollups and compare against
 * what the client claimed. A mismatch means the aggregates were mangled or
 * tampered with, and the report must be marked untrusted rather than shown.
 */
export function reconcileBundle(bundle: AggregateBundle): Reconciliation {
  const actual = new Map<string, Micros>();

  for (const row of bundle.dailyRollups) {
    actual.set(row.service, addMicros(actual.get(row.service) ?? zeroMicros(), row.costMicros));
  }

  const services = new Set([...Object.keys(bundle.meta.serviceTotals), ...actual.keys()]);
  const perService: ServiceReconciliation[] = [];

  let delta = zeroMicros();
  for (const service of [...services].sort()) {
    const expected = bundle.meta.serviceTotals[service] ?? zeroMicros();
    const observed = actual.get(service) ?? zeroMicros();
    const serviceDelta = subMicros(observed, expected);
    if (serviceDelta !== 0n) delta = addMicros(delta, absMicros(serviceDelta));
    perService.push({
      service,
      expectedMicros: expected,
      actualMicros: observed,
      deltaMicros: serviceDelta,
    });
  }

  const total = bundle.meta.totalCostMicros;
  const percentText =
    total === 0n
      ? "100.0000%"
      : percentOf(subMicros(total, absMicros(delta)), total, 4);

  return { ok: delta === 0n, deltaMicros: delta, percentText, perService };
}

/**
 * Cross-source reconciliation (CUR vs Cost Explorer) uses a tolerance instead
 * of equality, because the two sources genuinely differ. Used from M2 onward.
 */
export function reconcileWithinTolerance(
  a: Micros,
  b: Micros,
  toleranceBasisPoints = 100,
): { ok: boolean; deltaMicros: Micros; percentText: string } {
  const delta = subMicros(a, b);
  const magnitude = absMicros(delta);
  const scale = (a < 0n ? -a : a) as Micros;
  const ok = scale === 0n ? b === 0n : magnitude * 10_000n <= scale * BigInt(toleranceBasisPoints);
  return {
    ok,
    deltaMicros: delta,
    percentText: scale === 0n ? "0.0000%" : percentOf(magnitude, scale, 4),
  };
}
