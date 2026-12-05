"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { FlaskConical, LayoutDashboard, Home, CornerDownLeft } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/cn";

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  group: string;
  href: string;
  icon: typeof Home;
  keywords: string;
}

const ITEMS: PaletteItem[] = [
  { id: "home", label: "Landing page", hint: "/", group: "Navigate", href: "/", icon: Home, keywords: "home marketing start" },
  { id: "demo", label: "Overview (demo)", hint: "/demo", group: "Navigate", href: "/demo", icon: LayoutDashboard, keywords: "dashboard overview kpi spend" },
  { id: "design", label: "Design system", hint: "/design", group: "Navigate", href: "/design", icon: FlaskConical, keywords: "tokens glass primitives components" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return ITEMS;
    return ITEMS.filter((item) =>
      `${item.label} ${item.keywords} ${item.hint}`.toLowerCase().includes(term),
    );
  }, [query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const go = useCallback(
    (item: PaletteItem) => {
      setOpen(false);
      setQuery("");
      router.push(item.href);
    },
    [router],
  );

  const onContentKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (results.length === 0 ? 0 : (current + 1) % results.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) =>
        results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
      );
    } else if (event.key === "Enter") {
      const item = results[active];
      if (item) {
        event.preventDefault();
        go(item);
      }
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger
        className={cn(
          "flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-xs text-subtle",
          "transition-colors duration-[var(--dur-hover)] hover:border-line-strong hover:text-muted",
        )}
      >
        <span>Search</span>
        <kbd className="ml-6 rounded-[5px] border border-line px-1 py-0.5 font-mono text-2xs text-subtle">
          ⌘K
        </kbd>
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[var(--scrim)] backdrop-blur-[2px] animate-[fade_var(--dur-enter)_var(--ease-optical)]" />
        <DialogPrimitive.Content
          data-glass="3"
          onKeyDown={onContentKeyDown}
          className={cn(
            "glass glass-3 fixed left-1/2 top-[18vh] z-50 w-[calc(100vw-2rem)] max-w-[560px] -translate-x-1/2",
            "overflow-hidden rounded-xl p-0 outline-none",
            "animate-[scale-in_var(--dur-enter)_var(--ease-optical)]",
          )}
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div className="border-b border-line px-4 py-3">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search screens and actions"
              aria-label="Search"
              className="h-6 w-full bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
            />
          </div>

          <div ref={listRef} className="max-h-[320px] overflow-y-auto p-2" role="listbox" aria-label="Results">
            {results.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-subtle">No matches</p>
            ) : (
              results.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm",
                    index === active ? "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] text-fg" : "text-muted",
                  )}
                >
                  <item.icon className="size-4 text-subtle" strokeWidth={1.75} aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  <span className="font-mono text-2xs text-subtle">{item.hint}</span>
                </button>
              ))
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-2xs text-subtle">
            <span className="flex items-center gap-1">
              <CornerDownLeft className="size-3" aria-hidden="true" /> to open
            </span>
            <span>↑ ↓ to move</span>
            <span className="ml-auto">esc to close</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
