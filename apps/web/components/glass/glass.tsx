"use client";

import { forwardRef, useCallback, useRef, type ElementType, type HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export type GlassTier = 1 | 2 | 3;

export interface GlassProps extends HTMLAttributes<HTMLElement> {
  tier?: GlassTier;
  /** Adds the pointer-following highlight. G2 only — see the design rules. */
  specular?: boolean;
  as?: ElementType;
}

/**
 * The only place `backdrop-filter` is applied in the app.
 *
 * Rules enforced by review and by scripts/audit-surfaces.ts:
 *  - never nest a Glass inside another Glass (blur compounds and goes muddy)
 *  - at most 5 data-glass surfaces per viewport on desktop, 3 on mobile
 *  - tables, list rows and long-form text are never glass
 */
export const Glass = forwardRef<HTMLElement, GlassProps>(function Glass(
  { tier = 2, specular = false, as, className, children, ...rest },
  ref,
) {
  const Component = (as ?? "div") as ElementType;
  const localRef = useRef<HTMLElement | null>(null);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const node = localRef.current;
      if (!node) return;
      const bounds = node.getBoundingClientRect();
      node.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
      node.style.setProperty("--my", `${event.clientY - bounds.top}px`);
    },
    [],
  );

  return (
    <Component
      ref={(node: HTMLElement | null) => {
        localRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      data-glass={tier}
      data-specular={specular ? "true" : undefined}
      onPointerMove={specular ? handlePointerMove : undefined}
      className={cn("glass", `glass-${tier}`, specular && "glass-specular", className)}
      {...rest}
    >
      {children}
    </Component>
  );
});
