"use client";

import Link from "next/link";

import { AppearanceMenu } from "@/components/shell/appearance-menu";
import { CommandPalette } from "@/components/shell/command-palette";
import { Wordmark } from "@/components/shell/wordmark";

export function TopBar() {
  return (
    <header
      data-glass="3"
      className="glass glass-3 sticky top-0 z-30 flex h-[60px] items-center gap-3 border-x-0 border-t-0 px-4 lg:px-6"
      /* Surface budget: this is 1 of the 5 glass surfaces a data screen may show. */
    >
      <Link href="/" className="rounded-sm lg:hidden" aria-label="LockIn home">
        <Wordmark />
      </Link>

      <div className="ml-auto flex items-center gap-2">
        <CommandPalette />
        <AppearanceMenu />
      </div>
    </header>
  );
}
