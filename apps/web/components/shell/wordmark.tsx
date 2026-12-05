import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className="flex size-6 items-center justify-center rounded-[7px] bg-accent shadow-[var(--shadow-primary)]"
      >
        <span className="block size-2.5 rounded-[2px] border border-accent-ink/80 border-r-0 border-b-0" />
      </span>
      <span className="text-sm font-medium tracking-[-0.01em] text-fg">LockIn</span>
    </span>
  );
}
