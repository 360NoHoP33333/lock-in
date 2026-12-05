import Link from "next/link";
import {
  ArrowRight,
  FileSpreadsheet,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Glass } from "@/components/glass/glass";
import { Badge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import { Wordmark } from "@/components/shell/wordmark";

const TRUST = [
  { icon: ShieldCheck, label: "No AWS access needed" },
  { icon: Lock, label: "Parsed in your browser" },
  { icon: Sparkles, label: "No account required" },
];

const STEPS = [
  {
    title: "Upload a bill",
    body: "CUR 2.0, legacy CUR, or a Cost Explorer CSV export. Nothing is installed and no role is created.",
  },
  {
    title: "Read the findings",
    body: "Every number opens onto the line items behind it, with a confidence level and a three-step fix.",
  },
  {
    title: "Prove the saving",
    body: "Upload next month's bill. A finding is only Verified when that resource's own cost actually fell.",
  },
];

export default function LandingPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-[1120px] flex-col px-6">
      <header className="flex h-16 items-center justify-between">
        <Wordmark />
        <div className="flex items-center gap-2">
          <Badge tone="neutral" emphasis="outline">
            Private preview
          </Badge>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/design">Design system</Link>
          </Button>
        </div>
      </header>

      <section className="grid flex-1 items-start gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
        <div className="space-y-7">
          <div className="space-y-4">
            <p className="text-2xs font-medium uppercase tracking-[0.1em] text-subtle">
              AWS cost audit
            </p>
            <h1 className="max-w-[18ch] text-4xl font-medium text-balance text-fg">
              Find what your AWS bill wastes. Then{" "}
              <span className="text-brand">prove</span> you removed it.
            </h1>
            <p className="max-w-[54ch] text-base leading-7 text-pretty text-muted">
              Upload a CSV and get ranked findings, each with the exact line items behind it. No
              credentials, no agents — the file is read in your browser and never uploaded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TRUST.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 rounded-pill border border-line px-3 py-1 text-xs text-muted"
              >
                <item.icon className="size-3.5 text-subtle" strokeWidth={1.75} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="primary">
              <Link href="/demo">
                Open the demo
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/design">See the system</Link>
            </Button>
          </div>

          <p className="text-xs text-subtle">
            Preview build: the analyzer and ledger land in the next milestone. The demo runs on
            synthetic data.
          </p>
        </div>

        <Glass tier={2} specular className="w-full rounded-xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-medium text-fg">Bill Analyzer</h2>
              <p className="mt-1 text-xs text-muted">
                Drop a billing export. Parsing happens on this device.
              </p>
            </div>
            <Badge tone="accent">M1</Badge>
          </div>

          <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-md bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]">
              <FileSpreadsheet className="size-5 text-subtle" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm text-fg">CSV up to 100 MB</p>
              <p className="text-xs text-subtle">
                CUR 2.0 · legacy CUR · Cost Explorer export
              </p>
            </div>
            <Button variant="secondary" size="sm" disabled aria-describedby="analyzer-note">
              <ScanLine className="size-3.5" aria-hidden="true" />
              Choose a file
            </Button>
            <p id="analyzer-note" className="max-w-[36ch] text-2xs leading-4 text-subtle">
              Disabled in this preview build — the parser ships in M1. Nothing is uploaded, ever.
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
            {[
              { term: "File cap", detail: "100 MB / 500k rows" },
              { term: "Columns", detail: "25 aliases resolved" },
              { term: "Network", detail: "Aggregates only" },
            ].map((item) => (
              <div key={item.term}>
                <dt className="text-2xs text-subtle">{item.term}</dt>
                <dd className="mt-0.5 text-xs text-muted">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </Glass>
      </section>

      <section aria-labelledby="how" className="pb-16">
        <h2 id="how" className="text-2xs font-medium uppercase tracking-[0.1em] text-subtle">
          How it works
        </h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="surface rounded-lg p-4">
              <span className="font-mono text-2xs text-subtle">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="mt-2 text-sm font-medium text-fg">{step.title}</p>
              <p className="mt-1 text-xs leading-5 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-2xs text-subtle">
        <p>LockIn — private preview. Synthetic data only until M1.</p>
        <p>Methodology page lands with M3.</p>
      </footer>
    </main>
  );
}
