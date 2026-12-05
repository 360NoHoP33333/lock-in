import { ArrowUpRight, CircleDot, FlaskConical, ShieldQuestion } from "lucide-react";

import { SpendChart } from "@/components/charts/spend-chart";
import { Badge, ConfidenceBadge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import { KpiTile } from "@/components/primitives/kpi-tile";
import { Money } from "@/components/primitives/money";
import { PageHeader } from "@/components/shell/page-header";
import { Sparkline } from "@/components/charts/sparkline";
import seed from "@/lib/demo/seed.json";
import { percentOf, sumMicros } from "@lockin/cost-engine";

import { amount } from "@/lib/money";

const currency = seed.currency as "USD" | "INR";

const periodSpend = amount(seed.kpis.periodSpend);
const identifiedMonthly = amount(seed.kpis.identifiedMonthly);

const monthlyTotals = seed.months.map((month) => Number(month.total));

const last30Days = sumMicros(seed.daily.slice(-30).map((day) => amount(day.total)));
const dailyValues = seed.daily.map((day) => Number(day.total));

const chartPoints = seed.daily
  .filter((_, index) => index % 7 === 0)
  .map((day) => ({
    label: day.date.slice(5).replace("-", "/"),
    value: Number(day.total),
  }));

/**
 * Illustrative findings. They are here because /demo is the one place synthetic
 * data is allowed, and because the results layout needs to be designed against
 * real-looking content. Every one is labelled and none of them is a claim.
 */
const DEMO_FINDINGS = [
  {
    id: "ebs-gp2",
    title: "42 gp2 volumes can move to gp3",
    detail: "EBS:VolumeUsage.gp2 · 3.1 TB provisioned · us-east-1",
    monthly: "186.40",
    confidence: "high" as const,
    status: "Found",
    evidence: "42 line items, 30 days",
  },
  {
    id: "nat-data",
    title: "NAT Gateway data processing is 6× the account median",
    detail: "nat-0aaaa1111bbbb2222 · 4.2 TB processed during the spike week",
    monthly: "288.60",
    confidence: "medium" as const,
    status: "Accepted",
    evidence: "7 line items, 1 spike week",
  },
  {
    id: "s3-cold",
    title: "Cold bucket with no request activity",
    detail: "analytics-cold-archive · 1.8 TB stored · zero Tier-1 or Tier-2 requests",
    monthly: "72.00",
    confidence: "low" as const,
    status: "Needs confirmation",
    evidence: "30 storage line items, 0 request line items",
  },
];

const STATUS_TONE: Record<string, "neutral" | "accent" | "warning"> = {
  Found: "neutral",
  Accepted: "accent",
  "Needs confirmation": "warning",
};

export default function DemoPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Spend and findings"
        description="A twelve-month synthetic account: weekly seasonality, a NAT Gateway spike in week two of month seven, and a GPU cluster that has been idle since day one."
        actions={
          <>
            <Badge tone="warning" dot>
              Demo data
            </Badge>
            <Button variant="secondary" size="sm">
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
              Export
            </Button>
          </>
        }
      />

      <section aria-label="Key metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label="Period spend"
          value={<Money value={periodSpend} currency={currency} decimals={0} />}
          formula="Sum of every line item in the selected period, including credits and tax. Ledger-only view: no estimates."
          delta={{
            direction: "up",
            value: "4.1%",
            label: "vs previous 12 months",
            sentiment: "bad",
          }}
          footer="365 days · 1 account"
        />
        <KpiTile
          label="Identified monthly"
          value={<Money value={identifiedMonthly} currency={currency} decimals={0} />}
          formula="Sum of monthly estimates across open findings, before the confidence weight is applied."
          delta={{
            direction: "up",
            value: "3 new",
            label: "this month",
            sentiment: "good",
          }}
          footer="12 findings · 4 high confidence"
        />
        <KpiTile
          label="Share of spend"
          value={percentOf(identifiedMonthly, periodSpend, 1)}
          formula="Identified monthly estimate divided by average monthly spend. Shown to one decimal: a savings claim is not a precise number."
          footer="Of average monthly spend"
        />
        <KpiTile
          label="Verified to date"
          value={<Money value={amount("0")} currency={currency} decimals={0} />}
          formula="Only savings confirmed by a later bill count here. A finding in Accepted or Implemented state contributes zero."
          delta={{
            direction: "flat",
            value: "No bill yet",
            label: "upload next month",
            sentiment: "neutral",
          }}
          footer="Verification lands in M2"
        />
      </section>

      <section aria-labelledby="spend-chart-title" className="surface rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="spend-chart-title" className="text-sm font-medium text-fg">
              Daily spend
            </h2>
            <p className="mt-1 text-xs text-muted">
              Weekly seasonality is visible; the spike is a NAT Gateway, not growth.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Sparkline values={monthlyTotals} tone="brand" className="h-7 w-24" />
            <div className="text-right">
              <p className="text-2xs text-subtle">Last 30 days</p>
              <p className="text-sm text-fg">
                <Money value={last30Days} currency={currency} decimals={0} />
              </p>
            </div>
          </div>
        </div>
        <SpendChart
          className="mt-4"
          points={chartPoints}
          ariaLabel="Daily AWS spend over twelve months, showing weekly seasonality and a spike in month seven"
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="findings" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="findings" className="text-sm font-medium text-fg">
              Findings
            </h2>
            <Badge tone="neutral" emphasis="outline">
              Illustrative
            </Badge>
          </div>

          <ul className="space-y-2">
            {DEMO_FINDINGS.map((finding) => (
              <li key={finding.id}>
                <div className="surface rounded-lg p-4 transition-colors duration-[var(--dur-hover)] hover:border-[var(--border)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium text-fg">{finding.title}</p>
                      <p className="truncate font-mono text-2xs text-subtle">{finding.detail}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-brand-text">
                        <Money
                          value={amount(finding.monthly)}
                          currency={currency}
                          signed
                        />
                        <span className="text-2xs text-subtle"> /mo</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <ConfidenceBadge confidence={finding.confidence} />
                    <Badge tone={STATUS_TONE[finding.status] ?? "neutral"} dot>
                      {finding.status}
                    </Badge>
                    <span className="ml-auto flex items-center gap-1.5 text-2xs text-subtle">
                      <CircleDot className="size-3" aria-hidden="true" />
                      {finding.evidence}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-2xs leading-4 text-subtle">
            <ShieldQuestion className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            These three cards exist to design the results layout. The rule engine that produces
            real findings ships in M1, with fixtures for each rule.
          </p>
        </section>

        <section aria-labelledby="services" className="surface rounded-lg p-4">
          <h2 id="services" className="text-sm font-medium text-fg">
            Top services
          </h2>
          <p className="mt-1 text-xs text-muted">Twelve months, largest first.</p>

          <table className="mt-4 w-full border-collapse text-sm">
            <caption className="sr-only">
              Spend by AWS service over twelve months, with share of total spend
            </caption>
            <thead>
              <tr className="text-left text-2xs uppercase tracking-[0.06em] text-subtle">
                <th scope="col" className="pb-2 font-medium">
                  Service
                </th>
                <th scope="col" className="pb-2 text-right font-medium">
                  Spend
                </th>
                <th scope="col" className="pb-2 text-right font-medium">
                  Share
                </th>
              </tr>
            </thead>
            <tbody>
              {seed.topServices.slice(0, 6).map((service) => (
                <tr key={service.service} className="border-t border-line">
                  <td className="max-w-0 truncate py-2 pr-3 text-xs text-fg">{service.service}</td>
                  <td className="py-2 text-right text-xs tabular text-muted">
                    <Money value={amount(service.total)} currency={currency} decimals={0} />
                  </td>
                  <td className="py-2 pl-3 text-right text-xs tabular text-subtle">
                    {service.share}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-2xs text-subtle">
            <FlaskConical className="size-3" aria-hidden="true" />
            Generated by scripts/gen-fixtures.ts with a fixed seed.
          </div>
        </section>
      </div>

      <p className="text-2xs text-subtle">
        Daily series: {dailyValues.length} points, {seed.months.length} months, generated
        deterministically on {seed.generatedAt.slice(0, 10)}.
      </p>
    </div>
  );
}
