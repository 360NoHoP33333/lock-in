"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const button = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium",
    "transition-[background-color,color,border-color,transform] duration-[var(--dur-hover)] ease-[var(--ease-optical)]",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:translate-y-px",
    "select-none",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-ink shadow-[var(--shadow-primary)] hover:brightness-110",
        secondary:
          "border border-line-strong bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] text-fg hover:bg-[color-mix(in_oklab,var(--fg)_10%,transparent)]",
        ghost:
          "text-muted hover:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] hover:text-fg",
        destructive: "bg-danger text-white hover:brightness-110",
        link: "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-9 px-4 text-sm",
        lg: "h-11 px-5 text-base",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof button> {
  asChild?: boolean;
  loading?: boolean;
  /** Icon-only buttons must pass an accessible name; this makes forgetting it a type error. */
  "aria-label"?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, loading = false, children, disabled, ...props },
  ref,
) {
  const isDisabled = disabled || loading;
  const shared = {
    ref,
    className: cn(button({ variant, size }), className),
    "aria-busy": loading || undefined,
    ...props,
  };

  // Slot requires exactly one child, and a loading spinner is a second child.
  // asChild links therefore render their own content and never a spinner.
  if (asChild) {
    return <Slot {...shared}>{children}</Slot>;
  }

  return (
    <button {...shared} disabled={isDisabled}>
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span className="sr-only">Working</span>
        </>
      ) : null}
      {children}
    </button>
  );
});
