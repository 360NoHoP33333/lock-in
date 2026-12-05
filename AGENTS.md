# AGENTS.md

Rules for any agent or human touching this repo. Keep it short; the detail lives in
`docs/`.

## Non-negotiables

1. Money is integer micros (`bigint`). No float, no `parseFloat`, no `toFixed` on a
   total. Parse with `toMicros`, format with `formatMoney`.
2. Every number in the UI has a calculation path. No number without a formula.
3. Never claim savings you cannot prove. Commitment-covered cost scores zero.
4. Tenant scope comes from the session. `withTenant()` is the only DB entry point.
5. No secret, tag value, ARN, resource id or file content in logs.
6. No colour, radius, shadow or duration outside `styles/tokens.css`.
7. No nested glass. ≤5 glass surfaces per viewport, ≤3 on mobile. Tables are solid.
8. Nothing outside the current milestone. New ideas go in the handoff, not the diff.
9. Accessibility is a gate: contrast is measured, focus is visible, motion respects
   `prefers-reduced-motion`, transparency respects the user's choice.
10. Small conventional commits. No force-push. One branch.

## Commands

    pnpm dev                 # Next dev server
    pnpm build               # production build
    pnpm typecheck           # all packages
    pnpm lint                # eslint + tsc
    pnpm test                # vitest (web, engine, db/RLS)
    pnpm check:contrast      # WCAG ratios from real tokens, writes contrast.json
    pnpm check:tokens        # no literal colours outside tokens.css
    pnpm check:money         # no float money
    pnpm fixtures:gen        # deterministic fixtures + demo seed
    pnpm check:surfaces      # Playwright glass budget (needs Chromium)
    pnpm test:e2e            # Playwright smoke + axe

## Map

    apps/web/app          routes: / (landing), /demo, /design
    apps/web/components   glass primitives, 12 UI primitives, shell
    apps/web/styles       tokens.css — the only place colours live
    packages/cost-engine  money, aggregation, reconciliation, rule registry (pure)
    packages/db           withTenant(), migrations loader
    supabase/migrations   schema, RLS, triggers — plain SQL, reviewed as written
    scripts               gates: contrast, tokens, money, fixtures, surfaces
    e2e                   Playwright smoke, page-level axe, glass budget

## Where the truth is

- Money rules: `docs/cost-basis.md`
- Ledger states and verification: `docs/savings-ledger.md`
- Parsing decision and its trade-offs: `docs/adr/0001-parse-in-browser.md`
- Security posture: `docs/threat-model.md`

## When something contradicts the brief

Say so with numbers, in the handoff. Do not silently ship around it.
