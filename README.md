# LockIn

Find what an AWS bill wastes, then prove the saving on next month's bill.

A CSV-first AWS cost auditor. Upload a CUR or Cost Explorer export, get ranked
findings with the line items behind them, and track each one until a later bill
shows the cost actually fell.

## Status: M0 — foundation and design system

What exists:

- **Design system "Optical"** — token layer, three glass tiers, mesh canvas, 12
  primitives, `/design` gallery that renders its own measured contrast table.
- **App shell** — solid sidebar, glass top bar, ⌘K palette, appearance menu
  (theme + transparency), toasts, dialog, drawer.
- **Schema and RLS** — 5 SQL migrations, tenant isolation policies, immutable finding
  estimates, append-only audit log, share-link projection. 14 tests run against real
  Postgres (PGlite) in CI and locally.
- **Cost engine skeleton** — exact money type, aggregate bundle + wire format,
  reconciliation, rule registry with a capability matrix for the five v1 rules.
  No rule logic yet; that is M1.
- **Gates** — contrast measured from real tokens, token discipline, money discipline,
  axe on primitives, Playwright smoke + page axe + glass budget.

What does **not** exist yet: CSV parsing, the upload flow, findings, the ledger UI,
auth, and any AWS integration (none will exist in v1).

## Run it

    pnpm install
    pnpm dev            # http://localhost:3000
    pnpm verify         # typecheck, lint, tests, gates, build

Requires Node 22+. No database needed for the web app; the RLS tests use PGlite.

## Structure

    apps/web               Next.js 15 App Router, Tailwind, Radix primitives
    packages/cost-engine   pure money + aggregation + reconciliation
    packages/db            withTenant(), migration loader
    supabase/migrations    schema, RLS, triggers
    scripts                contrast, token, money and surface gates
    docs                   ADR, cost basis, ledger, threat model

## The three decisions worth knowing

1. **The bill is parsed in the browser.** Only gzipped aggregates reach the server,
   capped at 3 MB. There is no raw-file storage, no job runner, no cron.
   See `docs/adr/0001-parse-in-browser.md`.
2. **Money is integer micros, everywhere.** Wire format uses decimal strings; the
   decoder throws if it sees a number.
3. **Glass is a material, not a theme.** Three tiers, a surface budget enforced in a
   browser, and contrast measured against the busiest backdrop each tier can cross.

## Known gaps at M0

- Analyzer, findings, ledger UI and auth land in M1/M2.
- Playwright gates are configured and pass in CI; this sandbox has no Chromium, so
  they were not executed here (run `pnpm exec playwright install chromium`).
- The RLS concurrency test needs a real Postgres and runs in CI.
- No Vercel project is linked yet; the site is a private preview (`noindex`).
