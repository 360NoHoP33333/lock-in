"use client";

import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react";
import type { ReactNode } from "react";

import { Glass } from "@/components/glass/glass";
import { Tooltip } from "@/components/primitives/tooltip";
import { cn } from "@/lib/cn";

export interface KpiDelta {
  direction: "up" | "down" | "flat";
  value: ReactNode;
  /** Plain words, because colour and arrow alone are never enough. */
  label: string;
  /** Whether this direction is good. "up" cost is bad; "up" savings is good. */
  sentiment: "good" | "bad" | "neutral";
}

export interface KpiTileProps {
  label: string;
  value: ReactNode;
  /** The micro-formula behind the number. Required: invariant #2. */
  formula: string;
  delta?: KpiDelta;
  footer?: ReactNode;
  className?: string;
}

const SENTIMENT: Record<KpiDelta["sentiment"], string> = {
  good: "text-brand-text",
  bad: "text-danger-text",
  neutral: "text-muted",
};

export function KpiTile({ label, value, formula, delta, footer, className }: KpiTileProps) {
  const Arrow = delta?.direction === "up" ? ArrowUpRight : delta?.direction === "down" ? ArrowDownRight : Minus;

  return (
    <Glass tier={2} specular className={cn("flex flex-col gap-3 rounded-lg p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-[0.01em] text-muted">{label}</p>
        <Tooltip content={formula}>
          <button
            type="button"
            aria-label={`How ${label} is calculated`}
            className="rounded-pill p-0.5 text-subtle transition-colors hover:text-fg"
          >
            <Info className="size-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>

      <div className="text-2xl font-medium text-fg">{value}</div>

      {delta ? (
        <p className={cn("flex items-center gap-1.5 text-xs", SENTIMENT[delta.sentiment])}>
          <Arrow className="size-3.5" aria-hidden="true" />
          <span className="tabular font-medium">{delta.value}</span>
          <span className="text-subtle">{delta.label}</span>
        </p>
      ) : null}

      {footer ? <div className="text-xs text-subtle">{footer}</div> : null}
    </Glass>
  );
}
