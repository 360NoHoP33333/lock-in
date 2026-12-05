"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export const TooltipProvider = TooltipPrimitive.Provider;

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  delay?: number;
  className?: string;
}

/**
 * Tooltips sit on a solid surface, not glass: a translucent tooltip over a
 * translucent card is the exact readability failure the design rules forbid.
 */
export function Tooltip({ content, children, side = "top", delay = 200, className }: TooltipProps) {
  return (
    <TooltipPrimitive.Root delayDuration={delay}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          collisionPadding={12}
          className={cn(
            "z-50 max-w-[280px] rounded-md border border-line-strong px-2.5 py-1.5",
            "bg-[var(--surface-raised)] text-xs leading-5 text-fg shadow-[var(--shadow-overlay)]",
            "animate-[fade_var(--dur-enter)_var(--ease-optical)]",
            className,
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
