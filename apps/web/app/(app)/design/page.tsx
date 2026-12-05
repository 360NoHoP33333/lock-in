"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  CircleSlash,
  FileSpreadsheet,
  Inbox,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

import { Glass } from "@/components/glass/glass";
import { Badge, ConfidenceBadge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/primitives/dialog";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/primitives/drawer";
import { EmptyState } from "@/components/primitives/empty-state";
import { Input } from "@/components/primitives/input";
import { KpiTile } from "@/components/primitives/kpi-tile";
import { Money } from "@/components/primitives/money";
import { Skeleton, SkeletonText } from "@/components/primitives/skeleton";
import { useToast } from "@/components/primitives/toast";
import { Tooltip } from "@/components/primitives/tooltip";
import { PageHeader } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import contrast from "@/lib/design/contrast.json";
import { amount } from "@/lib/money";

const SWATCHES = [
  { token: "--canvas", label: "Canvas", note: "page background" },
  { token: "--surface-solid", label: "Solid surface", note: "sidebar, tables" },
  { token: "--surface-raised", label: "Raised", note: "popovers, tooltips" },
  { token: "--fg", label: "Foreground", note: "body text" },
  { token: "--fg-muted", label: "Muted", note: "secondary text" },
  { token: "--fg-subtle", label: "Subtle", note: "meta text, 4.9:1 measured" },
  { token: "--brand", label: "Brand", note: "savings fill" },
  { token: "--brand-text", label: "Brand text", note: "savings label" },
  { token: "--accent", label: "Accent", note: "primary action" },
  { token: "--accent-text", label: "Accent text", note: "links, focus" },
  { token: "--warn", label: "Warning", note: "medium confidence" },
  { token: "--danger", label: "Danger", note: "cost increase" },
  { token: "--info", label: "Info", note: "neutral change" },
];

const TYPE_SCALE = [
  { name: "4xl", px: "48 / 50.4", use: "hero only, one per page" },
  { name: "3xl", px: "36 / 40", use: "page titles on marketing" },
  { name: "2xl", px: "28 / 34.4", use: "app page titles" },
  { name: "xl", px: "22 / 29.6", use: "section headers" },
  { name: "lg", px: "18 / 26.4", use: "lead paragraphs" },
  { name: "base", px: "15 / 24", use: "body" },
  { name: "sm", px: "14 / 22", use: "dense UI" },
  { name: "xs", px: "13 / 20", use: "meta, labels" },
  { name: "2xs", px: "12 / 17.6", use: "eyebrows, captions" },
];

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="space-y-4 scroll-mt-24">
      <div className="space-y-1">
        <h2 id={`${id}-title`} className="text-lg font-medium text-fg">
          {title}
        </h2>
        {description ? <p className="max-w-[72ch] text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export default function DesignPage() {
  const { push } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <div className="space-y-12 pb-16">
      <PageHeader
        eyebrow="Design system"
        title="Optical"
        description="A material system, not a skin. Glass is for things that float; anything dense or long-form sits on a solid surface. Every number below is measured by scripts/check-contrast.ts and this page renders the output of that script, not a copy of it."
        actions={<Badge tone="accent">M0</Badge>}
      />

      <Section
        id="laws"
        title="The five laws of the glass"
        description="Breaking any one of these is how glassmorphism turns into a muddy, slow dashboard."
      >
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Light behind it", "Glass over flat grey reads as dirty plastic. It floats over the mesh."],
            ["One layer per stack", "No nested blur. A glass drawer holds solid or G1 children."],
            ["Density by altitude", "Chips are barely transparent; modals are the most."],
            ["The edge sells it", "A 1px specular hairline, not a heavy shadow."],
            ["Cap the count", "≤5 blurred surfaces per viewport, ≤3 on mobile. Tables never."],
          ].map(([title, body], index) => (
            <li key={title} className="surface rounded-lg p-3">
              <span className="font-mono text-2xs text-subtle">{String(index + 1).padStart(2, "0")}</span>
              <p className="mt-1.5 text-xs font-medium text-fg">{title}</p>
              <p className="mt-1 text-2xs leading-4 text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="glass"
        title="Glass tiers"
        description="Three tiers, each a token set. G1 for inline chrome, G2 for content cards, G3 for anything that covers the page."
      >
        <div className="grid gap-3 lg:grid-cols-3">
          {[
            {
              tier: 1 as const,
              title: "G1 · inline",
              spec: "fill 4% · blur 8px · sat 120%",
              body: "Chips, segmented controls, sticky table headers. The lightest touch.",
            },
            {
              tier: 2 as const,
              title: "G2 · card",
              spec: "fill 5.5% · blur 16px · sat 140%",
              body: "KPI tiles, finding cards, the analyzer panel. Pointer specular on hover.",
            },
            {
              tier: 3 as const,
              title: "G3 · overlay",
              spec: "fill 9% · blur 24px · sat 160%",
              body: "Modals, drawer, palette, top bar. The most translucent, and the only nested layer.",
            },
          ].map((card) => (
            <Glass key={card.tier} tier={card.tier} specular={card.tier === 2} className="rounded-lg p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-fg">{card.title}</p>
                <Badge tone="neutral" emphasis="outline">
                  tier {card.tier}
                </Badge>
              </div>
              <p className="mt-1 font-mono text-2xs text-subtle">{card.spec}</p>
              <p className="mt-2 text-xs leading-5 text-muted">{card.body}</p>
              <div className="mt-3 flex items-center gap-2">
                <span className="rounded-pill border border-line px-2 py-0.5 text-2xs text-muted">
                  inline chip
                </span>
                <Button size="sm" variant="secondary">
                  Action
                </Button>
              </div>
            </Glass>
          ))}
        </div>

        <p className="rounded-md border border-line px-3 py-2 text-2xs leading-4 text-subtle">
          Vertically stacked glass is not allowed: a G3 modal contains solid children, and a G2 card
          contains no glass at all. Nesting doubles the blur cost and halves the legibility.
        </p>
      </Section>

      <Section
        id="colour"
        title="Colour"
        description="Two families per hue: a fill and a text colour. The fill is never used for text."
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {SWATCHES.map((swatch) => (
            <div key={swatch.token} className="surface overflow-hidden rounded-lg">
              <div className="h-12 w-full" style={{ background: `var(${swatch.token})` }} />
              <div className="space-y-0.5 p-2.5">
                <p className="text-xs text-fg">{swatch.label}</p>
                <p className="font-mono text-2xs text-subtle">{swatch.token}</p>
                <p className="text-2xs text-muted">{swatch.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="contrast"
        title="Measured contrast"
        description="Generated by scripts/check-contrast.ts: each glass tier composited over the busiest mesh the canvas can produce, in both themes, worst case kept."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {["dark", "light"].map((theme) => (
            <div key={theme} className="surface overflow-hidden rounded-lg">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <p className="text-xs font-medium capitalize text-fg">{theme}</p>
                <Badge tone="success" dot>
                  {contrast.rows.filter((row) => row.theme === theme && row.pass).length} pass
                </Badge>
              </div>
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">{theme} theme contrast measurements</caption>
                <thead>
                  <tr className="text-left text-2xs uppercase tracking-[0.06em] text-subtle">
                    <th scope="col" className="px-3 py-2 font-medium">
                      Pair
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Ratio
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Min
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contrast.rows
                    .filter((row) => row.theme === theme)
                    .map((row) => (
                      <tr key={row.pair} className="border-t border-line">
                        <td className="px-3 py-1.5 text-muted">
                          {row.pair}
                          <span className="ml-2 font-mono text-2xs text-subtle">
                            {row.foreground} / {row.background}
                          </span>
                        </td>
                        <td className="px-3 py-1.5 text-right tabular text-fg">
                          {row.ratio.toFixed(2)}:1
                        </td>
                        <td className="px-3 py-1.5 text-right tabular text-subtle">
                          {row.threshold}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="type"
        title="Type"
        description="Geist Sans for UI, Geist Mono for identifiers. Tabular numerals on every money value."
      >
        <div className="surface divide-y divide-[var(--border-hairline)] rounded-lg">
          {TYPE_SCALE.map((step) => (
            <div key={step.name} className="grid grid-cols-[80px_120px_1fr] items-baseline gap-3 px-4 py-2">
              <span className="font-mono text-2xs text-subtle">{step.name}</span>
              <span className="text-2xs text-subtle">{step.px}</span>
              <div className="flex items-baseline gap-3">
                <span
                  className={cn(
                    "text-fg",
                    step.name === "4xl" && "text-4xl",
                    step.name === "3xl" && "text-3xl",
                    step.name === "2xl" && "text-2xl",
                    step.name === "xl" && "text-xl",
                    step.name === "lg" && "text-lg",
                    step.name === "base" && "text-base",
                    step.name === "sm" && "text-sm",
                    step.name === "xs" && "text-xs",
                    step.name === "2xs" && "text-2xs",
                  )}
                >
                  Spend under control
                </span>
                <span className="hidden text-2xs text-subtle sm:inline">{step.use}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="surface rounded-lg p-4">
            <p className="text-2xs text-subtle">Money, tabular</p>
            <p className="mt-1 text-xl text-fg">
              <Money value={amount("1245600")} currency="INR" />
              <span className="ml-3 text-subtle">
                <Money value={amount("1245600")} currency="USD" />
              </span>
            </p>
          </div>
          <div className="surface rounded-lg p-4">
            <p className="text-2xs text-subtle">Identifier, mono, middle-truncated</p>
            <p className="mt-1 truncate font-mono text-xs text-muted">
              arn:aws:ec2:us-east-1:1234…:volume/vol-0aa11bb22cc33dd44
            </p>
          </div>
        </div>
      </Section>

      <Section id="buttons" title="Buttons" description="One primary per view. Everything else is secondary, ghost, or destructive.">
        <div className="surface space-y-5 rounded-lg p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">
              <Trash2 className="size-3.5" aria-hidden="true" />
              Destructive
            </Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary">
              Small
            </Button>
            <Button size="md" variant="secondary">
              Medium
            </Button>
            <Button size="lg" variant="secondary">
              Large
            </Button>
            <Button size="icon" variant="secondary" aria-label="Add finding">
              <Plus className="size-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
            <Button
              variant="primary"
              loading={loading}
              onClick={() => {
                setLoading(true);
                setTimeout(() => setLoading(false), 1200);
              }}
            >
              {loading ? "Working" : "Test loading"}
            </Button>
          </div>
        </div>
      </Section>

      <Section id="inputs" title="Inputs" description="Labels are always present. Errors replace hints and are announced.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Workspace name" placeholder="Acme infra" hint="Shown to your team only." />
          <Input
            label="Billing account"
            placeholder="123456789012"
            leading={<Search />}
            error="That does not look like a 12-digit account id."
          />
          <Input label="Locked field" defaultValue="read-only" disabled leading={<Lock />} />
        </div>
      </Section>

      <Section id="badges" title="Badges and confidence" description="Colour never carries meaning alone: every badge pairs it with a word or a dot.">
        <div className="surface flex flex-wrap items-center gap-2 rounded-lg p-4">
          <Badge tone="neutral">Neutral</Badge>
          <Badge tone="success" dot>
            Verified
          </Badge>
          <Badge tone="warning" dot>
            Needs review
          </Badge>
          <Badge tone="danger" dot>
            Cost up
          </Badge>
          <Badge tone="info" dot>
            Informational
          </Badge>
          <Badge tone="accent" dot>
            Accepted
          </Badge>
          <span className="mx-2 h-5 w-px bg-[var(--border-hairline)]" />
          <ConfidenceBadge confidence="high" />
          <ConfidenceBadge confidence="medium" />
          <ConfidenceBadge confidence="low" />
        </div>
      </Section>

      <Section id="kpi" title="KPI tiles" description="Every tile carries its formula. A number without a method is a marketing claim.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <KpiTile
            label="Identified monthly"
            value={<Money value={amount("1180.40")} currency="USD" decimals={0} />}
            formula="Sum of monthly estimates across open findings, before the confidence weight."
            delta={{ direction: "up", value: "3 new", label: "this month", sentiment: "good" }}
          />
          <KpiTile
            label="Share of spend"
            value="1.4%"
            formula="Identified monthly divided by average monthly spend."
            delta={{ direction: "flat", value: "No change", label: "vs last month", sentiment: "neutral" }}
          />
          <KpiTile
            label="Verified"
            value={<Money value={amount("0")} currency="USD" decimals={0} />}
            formula="Only savings confirmed by a later bill count. Implemented contributes zero."
            delta={{ direction: "down", value: "0", label: "proofs pending", sentiment: "bad" }}
          />
        </div>
      </Section>

      <Section id="money" title="Money formats" description="Integer micros in, exact strings out. INR groups in lakhs and crores.">
        <div className="surface overflow-hidden rounded-lg">
          <table className="w-full border-collapse text-xs">
            <caption className="sr-only">Money formatting examples</caption>
            <thead>
              <tr className="text-left text-2xs uppercase tracking-[0.06em] text-subtle">
                <th scope="col" className="px-4 py-2 font-medium">Style</th>
                <th scope="col" className="px-4 py-2 font-medium">USD</th>
                <th scope="col" className="px-4 py-2 font-medium">INR</th>
              </tr>
            </thead>
            <tbody>
              {[
                { style: "full" as const, label: "Full", value: "1245600" },
                { style: "compact" as const, label: "Compact", value: "1245600" },
                { style: "exact" as const, label: "Exact", value: "1245600.123456" },
                { style: "full" as const, label: "Negative", value: "-42.5" },
              ].map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <td className="px-4 py-2 text-muted">{row.label}</td>
                  <td className="px-4 py-2 text-fg">
                    <Money value={amount(row.value)} currency="USD" style={row.style} />
                  </td>
                  <td className="px-4 py-2 text-fg">
                    <Money value={amount(row.value)} currency="INR" style={row.style} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="states" title="Empty and loading" description="An empty state has one clear action. Skeletons are static under reduced motion.">
        <div className="grid gap-3 lg:grid-cols-2">
          <EmptyState
            icon={FileSpreadsheet}
            title="No billing export yet"
            description="Upload a CUR or Cost Explorer CSV to see findings. Nothing is uploaded to a server — the file is read in this browser."
            action={
              <Button size="sm" variant="primary">
                Choose a file
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            }
          />
          <div className="surface space-y-4 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
            <SkeletonText lines={3} />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          </div>
          <EmptyState
            icon={Inbox}
            title="No findings match these filters"
            description="Widen the confidence filter or clear the service filter."
            action={
              <Button size="sm" variant="secondary">
                Clear filters
              </Button>
            }
          />
          <EmptyState
            icon={CircleSlash}
            title="Nothing to verify yet"
            description="Verification needs a later bill. Upload next month's export and we compare this resource's own baseline."
          />
        </div>
      </Section>

      <Section id="overlays" title="Overlays" description="Modal, drawer, palette, toast. Only G3 floats, and only one at a time.">
        <div className="surface flex flex-wrap items-center gap-2 rounded-lg p-4">
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary">Open dialog</Button>
            </DialogTrigger>
            <DialogContent
              title="Dismiss this finding?"
              description="Dismissing requires a reason so the ledger stays auditable."
              className="max-w-md"
            >
              <div className="space-y-3">
                <Input label="Reason" placeholder="Resource was decommissioned" />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => {
                      setDialogOpen(false);
                      push({ title: "Finding dismissed", description: "Reason saved to the audit log.", tone: "success" });
                    }}
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    Dismiss finding
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="secondary">Open drawer</Button>
            </DrawerTrigger>
            <DrawerContent
              title="42 gp2 volumes can move to gp3"
              description="EBS:VolumeUsage.gp2 · 30 days · high confidence"
              footer={
                <div className="flex justify-end gap-2">
                  <Button variant="ghost">Snooze</Button>
                  <Button variant="primary">Accept finding</Button>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-2xs uppercase tracking-[0.08em] text-subtle">Monthly estimate</p>
                  <p className="text-xl text-fg">
                    <Money value={amount("186.40")} currency="USD" signed />
                  </p>
                  <p className="text-xs text-muted">
                    gp3 is 20% cheaper per GB-month than gp2 at the same provisioned size. Measured
                    from 42 line items, not a list price guess.
                  </p>
                </div>
                <div className="rounded-md border border-line p-3">
                  <p className="text-2xs uppercase tracking-[0.08em] text-subtle">Evidence</p>
                  <table className="mt-2 w-full text-2xs">
                    <tbody>
                      {[
                        ["vol-0aa11bb22cc33dd44", "80 GB", "$6.40"],
                        ["vol-0bb22cc33dd44ee55", "200 GB", "$16.00"],
                        ["vol-0cc33dd44ee55ff66", "1 TB", "$81.92"],
                      ].map(([id, size, cost]) => (
                        <tr key={id} className="border-t border-line">
                          <td className="py-1.5 font-mono text-muted">{id}</td>
                          <td className="py-1.5 text-right text-muted">{size}</td>
                          <td className="py-1.5 text-right tabular text-fg">{cost}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center gap-2">
                  <ConfidenceBadge confidence="high" />
                  <Tooltip content="Savings are computed from this resource's own line items, so they survive a bill you can check.">
                    <span className="cursor-help border-b border-dashed border-line-strong text-2xs text-subtle">
                      How this is calculated
                    </span>
                  </Tooltip>
                </div>
              </div>
            </DrawerContent>
          </Drawer>

          <Button
            variant="secondary"
            onClick={() =>
              push({
                title: "Totals reconciled",
                description: "Aggregates match your file to the cent.",
                tone: "success",
              })
            }
          >
            Show toast
          </Button>

          <Tooltip content="A tooltip on a solid surface, never on glass.">
            <span className="cursor-help border-b border-dashed border-line-strong text-xs text-muted">
              Hover a tooltip
            </span>
          </Tooltip>

          <Tooltip content="Only use this on short labels." side="bottom">
            <span className="flex size-8 items-center justify-center rounded-md border border-line text-subtle">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
          </Tooltip>
        </div>
      </Section>

      <Section id="rules" title="Non-negotiables" description="Things that get a change rejected in review.">
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            "No hex, radius, shadow or duration outside tokens.css",
            "No nested glass, no blur animation, no glass on table rows",
            "No text over media without a scrim",
            "No colour-only meaning: pair with a word, arrow or dot",
            "No focus ring removed without a replacement",
            "No number in the UI without a calculation path",
            "No float anywhere near money",
            "No empty state without exactly one clear action",
          ].map((rule) => (
            <li key={rule} className="flex items-start gap-2 rounded-md border border-line px-3 py-2 text-xs text-muted">
              <Check className="mt-0.5 size-3.5 shrink-0 text-brand-text" aria-hidden="true" />
              {rule}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
