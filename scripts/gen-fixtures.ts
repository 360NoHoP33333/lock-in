/**
 * Deterministic fixture generator.
 *
 * Two runs must produce byte-identical files: the M1 acceptance test ("re-parse
 * and reproduce identically") depends on it, and so does review. No Date.now(),
 * no Math.random(), no locale formatting.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { buildBundle } from "../packages/cost-engine/src/aggregate";
import { toMicros, type CurrencyCode, type Micros } from "../packages/cost-engine/src/money";
import { bundleToJson } from "../packages/cost-engine/src/serialize";
import type { CanonicalRow, ChargeCategory } from "../packages/cost-engine/src/types";

// tsx runs this file as CJS, so import.meta.dirname is unavailable; scripts are
// always invoked from the repo root (`pnpm fixtures:gen`).
const ROOT = process.cwd();
const FIXTURES = join(ROOT, "packages/cost-engine/fixtures");
const DEMO = join(ROOT, "apps/web/lib/demo");

/* ------------------------------------------------------------------ random */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260705);

/* ------------------------------------------------------------------- dates */

const START = "2025-07-01";

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dayOfWeek(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

function* days(start: string, count: number): Generator<string> {
  for (let i = 0; i < count; i += 1) yield addDays(start, i);
}

/* -------------------------------------------------------------------- rows */

interface RowInput {
  date: string;
  service: string;
  usageType: string;
  operation?: string | null;
  region?: string | null;
  accountId?: string;
  resourceId?: string | null;
  amount: string;
  usageAmount?: string;
  usageUnit?: string;
  chargeCategory?: ChargeCategory;
  covered?: string;
  currency?: CurrencyCode;
}

function row(input: RowInput): CanonicalRow {
  return {
    date: input.date,
    service: input.service,
    usageType: input.usageType,
    operation: input.operation ?? null,
    region: input.region ?? "us-east-1",
    accountId: input.accountId ?? "123456789012",
    resourceId: input.resourceId ?? null,
    costMicros: toMicros(input.amount) as Micros,
    commitmentCoveredMicros: toMicros(input.covered ?? "0") as Micros,
    usageAmount: input.usageAmount ?? "1",
    usageUnit: input.usageUnit ?? "Hrs",
    currency: input.currency ?? "USD",
    chargeCategory: input.chargeCategory ?? "usage",
  };
}

function money(value: number): string {
  // Round to cents through integer math so the fixture never carries a float artefact.
  return (Math.round(value * 100) / 100).toFixed(2);
}

/* --------------------------------------------------------------- datasets */

function smallAccount(): CanonicalRow[] {
  const rows: CanonicalRow[] = [];
  for (const date of days(START, 7)) {
    const weekend = dayOfWeek(date) === 0 || dayOfWeek(date) === 6;
    rows.push(
      row({
        date,
        service: "Amazon Elastic Compute Cloud - Compute",
        usageType: "BoxUsage:m4.xlarge",
        operation: "RunInstances",
        resourceId: "i-0a1b2c3d4e5f60001",
        amount: money(weekend ? 18.4 : 26.2),
      }),
      row({
        date,
        service: "Amazon Elastic Compute Cloud - Compute",
        usageType: "EBS:VolumeUsage.gp2",
        operation: "CreateVolume",
        resourceId: "vol-0aa11bb22cc33dd44",
        amount: money(6.4),
        usageAmount: "80",
        usageUnit: "GB-Mo",
      }),
      row({
        date,
        service: "Amazon Elastic Compute Cloud - Compute",
        usageType: "ElasticIP:IdleAddress",
        operation: "CreateAddress",
        resourceId: "eipalloc-0f0e0d0c0b0a09080",
        amount: money(0.12),
        usageUnit: "Hrs",
      }),
      row({
        date,
        service: "Amazon Simple Storage Service",
        usageType: "TimedStorage-ByteHrs",
        operation: "PutObject",
        resourceId: "analytics-cold-archive",
        amount: money(4.1),
        usageUnit: "GB-Mo",
      }),
      row({
        date,
        service: "Amazon Simple Storage Service",
        usageType: "Requests-Tier1",
        operation: "PutObject",
        resourceId: "product-media",
        amount: money(0.9),
      }),
      row({
        date,
        service: "Amazon Relational Database Service",
        usageType: "RDS:db.t3.medium",
        operation: "CreateDBInstance",
        resourceId: "db-PRODUSEAST1A",
        amount: money(weekend ? 9.2 : 11.1),
      }),
    );
  }
  return rows;
}

function messyAccount(): CanonicalRow[] {
  const rows: CanonicalRow[] = [];

  for (const date of days(START, 30)) {
    const weekend = dayOfWeek(date) === 0 || dayOfWeek(date) === 6;
    const day = Number(date.slice(8, 10));
    rows.push(
      row({
        date,
        service: "Amazon Elastic Compute Cloud - Compute",
        usageType: "BoxUsage:c4.2xlarge",
        resourceId: `i-0c${String(day).padStart(2, "0")}aa`,
        amount: money(weekend ? 30.1 : 44.7),
      }),
      row({
        date,
        service: "Amazon Elastic Compute Cloud - Compute",
        usageType: "BoxUsage:g4dn.12xlarge",
        resourceId: "i-0gpu00000000001",
        // Idle GPU cluster: flat, expensive, no weekday signal at all.
        amount: money(41.2),
        covered: money(8.0),
      }),
      row({
        date,
        service: "Amazon Virtual Private Cloud",
        usageType: "NatGateway-Bytes",
        resourceId: "nat-0aaaa1111bbbb2222",
        amount: money(day >= 8 && day <= 14 ? 96.4 : 12.3),
        usageAmount: "4200",
        usageUnit: "GB",
      }),
      row({
        date,
        service: "Amazon CloudWatch",
        usageType: "TimedStorage-ByteHrs",
        resourceId: null,
        amount: money(3.3),
        usageUnit: "GB-Mo",
      }),
      row({
        date,
        service: "AWS Lambda",
        usageType: "Lambda-GB-Second",
        resourceId: null,
        amount: money(1.7),
      }),
    );
  }

  // Non-usage lines that must never be counted as savings: credits, tax, support.
  rows.push(
    row({
      date: START,
      service: "AWS Credits",
      usageType: "Credit",
      amount: "-250.00",
      chargeCategory: "credit",
      operation: null,
    }),
    row({
      date: START,
      service: "Tax",
      usageType: "Tax",
      amount: "112.40",
      chargeCategory: "tax",
    }),
    row({
      date: START,
      service: "AWS Support (Business)",
      usageType: "Support",
      amount: "150.00",
      chargeCategory: "support",
    }),
  );

  return rows;
}

function manyResources(): CanonicalRow[] {
  const rows: CanonicalRow[] = [];
  for (const date of days(START, 14)) {
    for (let i = 0; i < 600; i += 1) {
      const size = i < 5 ? 180 : 4 + rand() * 0.8;
      rows.push(
        row({
          date,
          service: "Amazon Elastic Compute Cloud - Compute",
          usageType: i % 3 === 0 ? "BoxUsage:m4.large" : "EBS:VolumeUsage.gp2",
          resourceId: `i-${i.toString(16).padStart(15, "0")}`,
          amount: money(size),
          usageUnit: i % 3 === 0 ? "Hrs" : "GB-Mo",
        }),
      );
    }
  }
  return rows;
}

/* -------------------------------------------------------------- demo seed */

interface DemoSeed {
  generatedAt: string;
  currency: CurrencyCode;
  months: Array<{ month: string; total: string; services: Record<string, string> }>;
  daily: Array<{ date: string; total: string }>;
  kpis: {
    periodSpend: string;
    identifiedMonthly: string;
    identifiedShare: string;
    findingCount: number;
    highConfidenceCount: number;
  };
  topServices: Array<{ service: string; total: string; share: string }>;
}

function demoSeed(): DemoSeed {
  const months: DemoSeed["months"] = [];
  const daily: DemoSeed["daily"] = [];
  const serviceTotals = new Map<string, number>();

  let cursor = "2025-01-01";
  for (let month = 0; month < 12; month += 1) {
    const monthKey = cursor.slice(0, 7);
    const serviceMonth = new Map<string, number>();
    const daysInMonth = new Date(Date.UTC(Number(cursor.slice(0, 4)), Number(cursor.slice(5, 7)), 0)).getUTCDate();

    for (let d = 0; d < daysInMonth; d += 1) {
      const date = addDays(cursor, d);
      const weekend = dayOfWeek(date) === 0 || dayOfWeek(date) === 6;
      const growth = 1 + month * 0.035;
      const weekday = weekend ? 0.62 : 1;
      const spike = month === 6 && d >= 8 && d <= 14 ? 3.1 : 1;

      const ec2 = 148 * growth * weekday;
      const nat = 9.4 * growth * spike;
      const gpu = 22.5; // idle, flat, month after month
      const s3 = 14 * growth;
      const rds = 26 * growth;
      const other = 11 * growth;

      const entries: Array<[string, number]> = [
        ["Amazon Elastic Compute Cloud - Compute", ec2 + gpu],
        ["Amazon Simple Storage Service", s3],
        ["Amazon Relational Database Service", rds],
        ["Amazon Virtual Private Cloud", nat],
        ["Amazon Elastic Kubernetes Service", other],
      ];

      let dayTotal = 0;
      for (const [service, value] of entries) {
        serviceMonth.set(service, (serviceMonth.get(service) ?? 0) + value);
        serviceTotals.set(service, (serviceTotals.get(service) ?? 0) + value);
        dayTotal += value;
      }
      daily.push({ date, total: money(dayTotal) });
    }

    let total = 0;
    const services: Record<string, string> = {};
    for (const [service, value] of [...serviceMonth.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      services[service] = money(value);
      total += value;
    }
    months.push({ month: monthKey, total: money(total), services });
    cursor = addDays(cursor, daysInMonth);
  }

  const periodSpend = [...serviceTotals.values()].reduce((acc, value) => acc + value, 0);
  const identifiedMonthly = 1180.4;
  const topServices = [...serviceTotals.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([service, value]) => ({
      service,
      total: money(value),
      share: `${((value / periodSpend) * 100).toFixed(1)}%`,
    }));

  return {
    generatedAt: "2026-07-05T00:00:00.000Z",
    currency: "USD",
    months,
    daily,
    kpis: {
      periodSpend: money(periodSpend),
      identifiedMonthly: money(identifiedMonthly),
      identifiedShare: `${((identifiedMonthly / 30) / (periodSpend / daily.length) * 100).toFixed(1)}%`,
      findingCount: 12,
      highConfidenceCount: 4,
    },
    topServices,
  };
}

/* ------------------------------------------------------------------- write */

mkdirSync(FIXTURES, { recursive: true });
mkdirSync(DEMO, { recursive: true });

const bundles: Array<[string, CanonicalRow[], string]> = [
  ["bundle-small.json", smallAccount(), "0000small"],
  ["bundle-messy.json", messyAccount(), "0000messy"],
  ["bundle-capped.json", manyResources(), "0000capped"],
];

for (const [file, rows, hashSuffix] of bundles) {
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const bundle = buildBundle(sorted, {
    fileSha256: `${hashSuffix}${"0".repeat(56)}`,
    format: "cur-2",
    parserVersion: "0.1.0",
  });
  writeFileSync(join(FIXTURES, file), `${bundleToJson(bundle)}\n`, "utf8");
  // eslint-disable-next-line no-console
  console.log(`${file}: ${sorted.length} rows, ${bundle.dailyRollups.length} rollups, ${bundle.series.length} series`);
}

const seed = demoSeed();
writeFileSync(join(DEMO, "seed.json"), `${JSON.stringify(seed, null, 2)}\n`, "utf8");
// eslint-disable-next-line no-console
console.log(`demo seed: ${seed.months.length} months, ${seed.daily.length} days, $${seed.kpis.periodSpend}`);
