"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FlaskConical, LayoutDashboard, Lock } from "lucide-react";

import { Wordmark } from "@/components/shell/wordmark";
import { cn } from "@/lib/cn";

const PRIMARY = [
  { href: "/demo", label: "Overview", icon: LayoutDashboard },
  { href: "/design", label: "Design system", icon: FlaskConical },
] as const;

const PLANNED = ["Cost Explorer", "Anomalies", "Recommendations", "Savings Ledger", "Data Health"];

/**
 * Solid, never glass. The surface budget is spent on the top bar, the palette,
 * the drawer and toasts; a glass sidebar would push every data screen over.
 */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-[color-mix(in_oklab,var(--surface-solid)_92%,transparent)] lg:flex"
      aria-label="Primary"
    >
      <div className="flex h-[60px] items-center px-5">
        <Link href="/" className="rounded-sm" aria-label="LockIn home">
          <Wordmark />
        </Link>
        <span className="ml-auto rounded-pill border border-line px-1.5 py-0.5 text-2xs text-subtle">
          preview
        </span>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">
          {PRIMARY.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-[var(--dur-hover)]",
                  active
                    ? "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] text-fg"
                    : "text-muted hover:bg-[color-mix(in_oklab,var(--fg)_5%,transparent)] hover:text-fg",
                )}
              >
                <item.icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <p className="px-2.5 text-2xs font-medium uppercase tracking-[0.08em] text-subtle">
            Not built yet
          </p>
          <ul className="space-y-0.5">
            {PLANNED.map((label) => (
              <li key={label}>
                <span className="flex h-8 cursor-default items-center gap-2.5 rounded-md px-2.5 text-sm text-subtle/80">
                  <Lock className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  {label}
                  <span className="sr-only"> (not built yet)</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="border-t border-line px-5 py-4">
        <p className="flex items-center gap-1.5 text-2xs text-subtle">
          <BarChart3 className="size-3" aria-hidden="true" />
          Demo data is synthetic
        </p>
      </div>
    </aside>
  );
}
