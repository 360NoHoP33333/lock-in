import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-start gap-3 rounded-lg border border-dashed border-line px-5 py-8", className)}>
      <span className="flex size-9 items-center justify-center rounded-md bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] text-subtle">
        <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="max-w-[46ch] text-xs leading-5 text-muted">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
