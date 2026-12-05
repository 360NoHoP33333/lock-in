"use client";

import { useEffect } from "react";

/**
 * Background material: one fixed canvas with soft radial gradients and a grain
 * overlay. Gradients replace blur(120px) orbs — same look, no per-frame GPU
 * filter work on mobile.
 *
 * The drift pauses when the tab is hidden, so a background tab is not rendering
 * a 48s animation nobody can see.
 */
export function Canvas() {
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      root.dataset.hidden = document.hidden ? "true" : "false";
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return (
    <>
      <div className="mesh" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
