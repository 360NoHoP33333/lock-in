import { ArrowUpRight, FlaskConical } from "lucide-react";

import { SpendChart } from "@/components/charts/spend-chart";
import { Badge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import { Money } from "@/components/primitives/money";
import { PageHeader } from "@/components/shell/page-header";
import { Sparkline } from "@/components/charts/sparkline";
import seed from "@/lib/demo/seed.json";
import { sumMicros, type Micros } from "@lockin/cost-engine";

import { amount } from "@/lib/money";

const currency = seed.currency as "USD" | "INR";

const periodSpend = amount(seed.kpis.periodSpend);

const monthlyTotals = seed.months.map((month) => Number(month.total));

const last30Days = sumMicros(seed.daily.slice(-30).map((day) => amount(day.total)));
const averageMonthlySpend = (sumMicros(seed.months.map((month) => amount(month.total))) / BigInt(seed.months.length)) as Micros;
const dailyValues = seed.daily.map((day) => Number(day.total));

const chartPoints = seed.daily
  .filter((_, index) => index % 7 === 0)
  .map((day) => ({
    label: day.date.slice(5).replace("-", "/"),
    value: Number(day.total),
  }));

export default function DemoPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Spend"
        description="A twelve-month synthetic billing dataset generated from a fixed seed. Spend only: the M0 demo makes no savings claims."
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
        {[
          { label: "Period spend", value: <Money value={periodSpend} currency={currency} decimals={0} />, detail: "365 days · synthetic" },
          { label: "Average monthly spend", value: <Money value={averageMonthlySpend} currency={currency} decimals={0} />, detail: "Period total ÷ 12 months" },
          { label: "Days covered", value: seed.daily.length.toLocaleString(), detail: "Daily rollup points" },
          { label: "Services", value: seed.topServices.length.toLocaleString(), detail: "In generated dataset" },
        ].map((metric) => (
          <article key={metric.label} className="surface rounded-lg p-4">
            <p className="text-xs text-muted">{metric.label}</p>
            <p className="mt-2 text-xl font-semibold tracking-tight text-fg">{metric.value}</p>
            <p className="mt-1 text-2xs text-subtle">{metric.detail}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="spend-chart-title" className="surface rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="spend-chart-title" className="text-sm font-medium text-fg">
              Daily spend
            </h2>
            <p className="mt-1 text-xs text-muted">
              Spend over the generated billing period; no findings or savings estimates are shown in M0.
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
          ariaLabel="Daily AWS spend over twelve months from the deterministic synthetic dataset"
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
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
