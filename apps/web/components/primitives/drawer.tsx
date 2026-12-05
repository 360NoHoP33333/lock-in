"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;

export interface DrawerContentProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/**
 * The one layered glass surface on a data screen. Everything inside it is
 * solid or G1 — never nested glass.
 */
export function DrawerContent({
  title,
  description,
  children,
  footer,
  className,
}: DrawerContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[var(--scrim)] backdrop-blur-[2px] animate-[fade_var(--dur-enter)_var(--ease-optical)]" />
      <DialogPrimitive.Content
        data-glass="3"
        className={cn(
          "glass glass-3 fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] flex-col",
          "rounded-none border-y-0 border-r-0 sm:rounded-l-xl",
          "data-[state=open]:animate-[slide-in-right_var(--dur-drawer)_var(--ease-optical)]",
          "outline-none",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="space-y-1">
            <DialogPrimitive.Title className="text-base font-medium text-fg">
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="text-xs text-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <DialogPrimitive.Close
            aria-label="Close panel"
            className="rounded-sm p-1 text-subtle transition-colors hover:bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] hover:text-fg"
          >
            <X className="size-4" aria-hidden="true" />
          </DialogPrimitive.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="border-t border-line px-5 py-4">{footer}</div> : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
