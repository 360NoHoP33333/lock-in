import { render } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";

import { Badge, ConfidenceBadge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/primitives/dialog";
import { EmptyState } from "@/components/primitives/empty-state";
import { Input } from "@/components/primitives/input";
import { KpiTile } from "@/components/primitives/kpi-tile";
import { Skeleton, SkeletonText } from "@/components/primitives/skeleton";
import { Tooltip, TooltipProvider } from "@/components/primitives/tooltip";
import { amount } from "@/lib/money";
import { Inbox } from "lucide-react";

/**
 * Structural accessibility only. axe in jsdom cannot resolve composited
 * backgrounds, so color-contrast is disabled here — it is verified by
 * scripts/check-contrast.ts, which composites the real tokens over the real
 * mesh and prints the ratios. Two gates, each doing the job it can do honestly.
 */
async function violations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    },
  });
  return results.violations.map((violation) => ({
    id: violation.id,
    nodes: violation.nodes.map((node) => node.html),
  }));
}

describe("primitives pass axe", () => {
  it("buttons and badges", async () => {
    const { container } = render(
      <div>
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost" size="icon" aria-label="Add finding">
          +
        </Button>
        <Button variant="secondary" disabled>
          Disabled
        </Button>
        <Badge tone="success" dot>
          Verified
        </Badge>
        <ConfidenceBadge confidence="medium" />
      </div>,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("inputs with hints and errors", async () => {
    const { container } = render(
      <div>
        <Input label="Workspace name" placeholder="Acme" hint="Shown to your team only." />
        <Input label="Account" error="Not a 12-digit account id." />
        <Input label="Locked" disabled defaultValue="read-only" />
      </div>,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("KPI tiles, empty state and skeletons", async () => {
    const { container } = render(
      <TooltipProvider>
        <KpiTile
          label="Identified monthly"
          value={amount("1180.40").toString()}
          formula="Sum of monthly estimates across open findings."
          delta={{ direction: "up", value: "3 new", label: "this month", sentiment: "good" }}
        />
        <EmptyState
          icon={Inbox}
          title="No findings yet"
          description="Upload a billing export to see findings."
          action={<Button>Choose a file</Button>}
        />
        <Skeleton className="h-4 w-24" />
        <SkeletonText lines={2} />
      </TooltipProvider>,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("a dialog with a labelled title", async () => {
    const { container } = render(
      <Dialog open>
        <DialogTrigger asChild>
          <Button>Open</Button>
        </DialogTrigger>
        <DialogContent title="Dismiss this finding?" description="A reason is required.">
          <Input label="Reason" placeholder="Decommissioned" />
        </DialogContent>
      </Dialog>,
    );

    // The dialog renders in a portal outside `container`.
    const portal = document.body;
    expect(await violations(portal)).toEqual([]);
    expect(container).toBeTruthy();
  });

  it("tooltips are reachable and described", async () => {
    const { container } = render(
      <TooltipProvider>
        <Tooltip content="Computed from line items, not list prices.">
          <Button variant="ghost" aria-label="How this is calculated">
            i
          </Button>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(await violations(container)).toEqual([]);
  });
});
