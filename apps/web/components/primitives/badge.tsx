import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const badge = cva(
  "inline-flex items-center gap-1.5 rounded-pill border px-2 py-0.5 text-xs font-medium leading-5",
  {
    variants: {
      tone: {
        neutral: "border-line bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] text-muted",
        success: "border-transparent bg-brand-soft text-brand-text",
        warning: "border-transparent bg-warn-soft text-warn-text",
        danger: "border-transparent bg-danger-soft text-danger-text",
        info: "border-transparent bg-info-soft text-info-text",
        accent: "border-transparent bg-accent-soft text-accent-text",
      },
      emphasis: {
        soft: "",
        outline: "bg-transparent border-line",
      },
    },
    defaultVariants: { tone: "neutral", emphasis: "soft" },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badge>["tone"]>;

export interface BadgeProps extends VariantProps<typeof badge> {
  children: ReactNode;
  /** A dot carries the meaning when colour is unavailable — never colour alone. */
  dot?: boolean;
  className?: string;
}

export function Badge({ children, tone, emphasis, dot = false, className }: BadgeProps) {
  return (
    <span className={cn(badge({ tone, emphasis }), className)}>
      {dot ? <span aria-hidden="true" className="size-1.5 rounded-pill bg-current" /> : null}
      {children}
    </span>
  );
}

const CONFIDENCE: Record<"high" | "medium" | "low", { tone: BadgeTone; label: string }> = {
  high: { tone: "success", label: "High confidence" },
  medium: { tone: "warning", label: "Medium confidence" },
  low: { tone: "neutral", label: "Needs confirmation" },
};

export function ConfidenceBadge({ confidence }: { confidence: "high" | "medium" | "low" }) {
  const config = CONFIDENCE[confidence];
  return (
    <Badge tone={config.tone} dot>
      {config.label}
    </Badge>
  );
}
