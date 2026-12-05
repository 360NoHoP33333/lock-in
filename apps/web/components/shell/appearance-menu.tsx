"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, Monitor, Moon, Sun, Sparkles, Square } from "lucide-react";
import { useEffect, useState } from "react";

import {
  applyTheme,
  applyTransparency,
  readStoredChoice,
  THEME_STORAGE_KEY,
  TRANSPARENCY_STORAGE_KEY,
  type ThemeChoice,
  type TransparencyChoice,
} from "@/lib/appearance";
import { cn } from "@/lib/cn";

const THEMES: Array<{ value: ThemeChoice; label: string; icon: typeof Sun }> = [
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
];

const GLASS: Array<{ value: TransparencyChoice; label: string; icon: typeof Sparkles }> = [
  { value: "full", label: "Full glass", icon: Sparkles },
  { value: "opaque", label: "Opaque", icon: Square },
];

/**
 * prefers-reduced-transparency is Safari-only, so the same token switch is
 * exposed here. CI tests this path, which means the accessible fallback is
 * actually verified rather than assumed.
 */
export function AppearanceMenu() {
  const [theme, setTheme] = useState<ThemeChoice>("system");
  const [transparency, setTransparency] = useState<TransparencyChoice>("full");

  useEffect(() => {
    const storedTheme = readStoredChoice(THEME_STORAGE_KEY, ["system", "dark", "light"], "system");
    const storedTransparency = readStoredChoice(
      TRANSPARENCY_STORAGE_KEY,
      ["full", "opaque"],
      "full",
    );
    setTheme(storedTheme);
    setTransparency(storedTransparency);

    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      if (storedTheme === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const chooseTheme = (value: ThemeChoice) => {
    setTheme(value);
    window.localStorage.setItem(THEME_STORAGE_KEY, value);
    applyTheme(value);
  };

  const chooseTransparency = (value: TransparencyChoice) => {
    setTransparency(value);
    window.localStorage.setItem(TRANSPARENCY_STORAGE_KEY, value);
    applyTransparency(value);
  };

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Appearance settings"
        className="flex size-8 items-center justify-center rounded-md border border-line text-subtle transition-colors hover:border-line-strong hover:text-fg"
      >
        <Sun className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[248px] rounded-lg border border-line-strong bg-[var(--surface-raised)] p-3 shadow-[var(--shadow-overlay)] animate-[scale-in_var(--dur-enter)_var(--ease-optical)]"
        >
          <p className="px-1 pb-2 text-2xs font-medium uppercase tracking-[0.08em] text-subtle">
            Theme
          </p>
          <div className="space-y-0.5">
            {THEMES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => chooseTheme(option.value)}
                aria-pressed={theme === option.value}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm text-muted transition-colors hover:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] hover:text-fg"
              >
                <option.icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                {option.label}
                {theme === option.value ? (
                  <Check className="ml-auto size-3.5 text-accent" aria-hidden="true" />
                ) : null}
              </button>
            ))}
          </div>

          <div className="my-2 h-px bg-[var(--border-hairline)]" />

          <p className="px-1 pb-2 text-2xs font-medium uppercase tracking-[0.08em] text-subtle">
            Transparency
          </p>
          <div className="space-y-0.5">
            {GLASS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => chooseTransparency(option.value)}
                aria-pressed={transparency === option.value}
                className={cn(
                  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  "text-muted hover:bg-[color-mix(in_oklab,var(--fg)_7%,transparent)] hover:text-fg",
                )}
              >
                <option.icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                {option.label}
                {transparency === option.value ? (
                  <Check className="ml-auto size-3.5 text-accent" aria-hidden="true" />
                ) : null}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
