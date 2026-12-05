"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leading, trailing, hideLabel = false, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className={cn("text-xs font-medium text-muted", hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div
        className={cn(
          "flex items-center gap-2 rounded-md border bg-[color-mix(in_oklab,var(--surface-raised)_70%,transparent)] px-3",
          "h-9 transition-colors duration-[var(--dur-hover)] ease-[var(--ease-optical)]",
          "focus-within:border-[color-mix(in_oklab,var(--accent)_55%,transparent)]",
          error ? "border-danger" : "border-line",
        )}
      >
        {leading ? <span className="text-subtle [&_svg]:size-4">{leading}</span> : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(hintId, errorId) || undefined}
          className={cn(
            "h-full w-full min-w-0 bg-transparent text-sm text-fg outline-none",
            "placeholder:text-subtle",
            className,
          )}
          {...props}
        />
        {trailing ? <span className="text-subtle [&_svg]:size-4">{trailing}</span> : null}
      </div>
      {error ? (
        <p id={errorId} className="text-xs text-danger-text">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
