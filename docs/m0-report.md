# M0 closeout — review requested, acceptance pending

Date: 2026-12-05  
Branch: `arena/34d87426-lock-in`  
Base: `c789d0fcd59d30bec4e3cd043a7c17f508757464`

M0 is **not accepted yet**. The Prompt 04 closeout changes are pushed and the latest
CI run is green, including Chromium, Lighthouse and PostgreSQL 16. The Vercel branch
preview remains open, and the light glass/opaque screenshot pair still needs visual
review; those limits are not described as passing.

## Acceptance 1–10

| # | Criterion | Status | Evidence / gap |
| --- | --- | --- | --- |
| 1 | typecheck, lint, tests, build | **done** | `pnpm verify` and the latest CI verify job pass: 67 tests (engine 39, DB/PGlite 14, web 14), typecheck, lint, token/money/contrast gates and production build. |
| 2 | `/design`: primitives × themes × accessibility modes, screenshot evidence | **done** | Chromium screenshot matrix passed at 1440×900 and 390×844, dark/light, full/opaque, reduced motion. PNGs are attached as the `browser-evidence` artifact. |
| 3 | axe clean on `/`, `/design`, `/demo` | **done** | Browser axe suite passed across all three routes in dark and light themes in the latest CI run. |
| 4 | Surface audit on every route | **done** | DOM and first-paint viewport counts passed at both breakpoints; `/design` was reported under its 12-specimen cap. `surfaces.log` is in `browser-evidence`. |
| 5 | 50 concurrent RLS queries, zero leakage; scope failure | **done** | Postgres 16 service job passed: 50 concurrent tenant-scoped reads, unscoped probe, `assertScoped` rejection and no-op `set_config` rejection. The local 14-test suite remains labelled PGlite. |
| 6 | Environment validation at server start | **done** | Zod validator + Next `instrumentation.register()`, 4 Vitest cases: missing, malformed URL, production placeholder, valid fixture. No values are included in errors. |
| 7 | Deterministic demo seed | **done** | `pnpm fixtures:gen` writes a deterministic, spend-only seed. Engine bundle JSONs are generated test data and ignored, not committed. |
| 8 | ADR, cost basis, savings ledger, threat model, short agent guide | **done** | `docs/adr/0001-parse-in-browser.md`, `docs/cost-basis.md`, `docs/savings-ledger.md`, `docs/threat-model.md`, `AGENTS.md` (55 lines). |
| 9 | Vercel preview URL for this branch | **not done** | No Vercel project is linked and no branch preview URL exists. Sandbox `:3000` is not Vercel evidence. Awaiting human pointer 1; this remains open. |
| 10 | Handoff | **done** | See “M1 boundary” below. M1 has not started. |

## C1–C11 closeout ledger

| Item | Status | Evidence |
| --- | --- | --- |
| **C1 — runtime Zod env validation** | **done locally** | [`e809d98`](https://github.com/360NoHoHoP33333/lock-in/commit/e809d98) adds the value-free Zod validator, runtime instrumentation and four fixture-env tests. Build phase skips validation; server start does not. |
| **C2 — Lighthouse mobile ≥90 on `/`** | **done** | [`e637a17`](https://github.com/360NoHoHoP33333/lock-in/commit/e637a17) adds a three-run mobile gate. Latest CI run [`47509133652`](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652) passed the 0.90 performance assertion; report artifact is `lighthouse-mobile`. |
| **C3 — real-browser screenshot matrix** | **done** | [`d882ae0`](https://github.com/360NoHoHoP33333/lock-in/commit/d882ae0) captures all three routes at 1440 and 390 width, dark/light, full/opaque, with reduced motion. The `browser-evidence` artifact is attached to [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652). |
| **C4 — real Postgres 16 pooler test** | **done** | [`f832ee7`](https://github.com/360NoHoHoP33333/lock-in/commit/f832ee7) adds the Postgres 16 service job. The real-server run passed 50 scoped reads, an unscoped probe, `assertScoped` rejection and no-op `set_config` rejection in [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652). PGlite remains labelled separately. |
| **C5 — two surface counts** | **done** | [`07ab5ca`](https://github.com/360NoHoHoP33333/lock-in/commit/07ab5ca) counts all `[data-glass]` DOM nodes and those intersecting the viewport at first paint. The latest Chromium audit passed all product routes at 5 desktop / 3 mobile, and reported `/design` under 12. Exact measurements are in `surfaces.log` in the `browser-evidence` artifact for [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652). |
| **C6 — light glass-on / opaque pair** | **partial** | `/demo` light/full-glass and light/opaque screenshots are attached in the `browser-evidence` artifact for [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652). I cannot retrieve the artifact bytes in this sandbox to inspect whether the light glass reads flat grey; visual review and any fill adjustment remain open. |
| **C7 — “dark verified” wording** | **done** | Chromium rendered and captured dark-theme screenshots across the routes, and the axe suite passed. No claim of manual visual review. |
| **C8 — Vercel branch preview** | **not done** | No project or URL. Awaiting the human pointer; no substitute URL is presented. |
| **C9 — 150 kB First Load JS budget** | **done** | [`5483ad9`](https://github.com/360NoHoHoP33333/lock-in/commit/5483ad9) enforces the 150 kB threshold. Latest CI build passed; route output: `/` 116 kB, `/_not-found` 103 kB, `/demo` 114 kB, `/design` 149 kB. See [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652). |
| **C10 — diff accounting and generated files** | **done** | See “Diff accounting” below. The three committed bundle JSONs and generated contrast JSON were removed; generated bundle data is ignored and regenerated from source. |
| **C11 — truncation count + reason** | **done** | [`f6c10f0`](https://github.com/360NoHoHoP33333/lock-in/commit/f6c10f0) adds counts plus machine-readable reasons for share-threshold folding, series cap and evidence cap. Tests assert count and reason. Actual finding-confidence degradation is **not** claimed; test it in M1 when rules consume the metadata. |

### CI run links

All-green implementation run: [CI run 47509133652](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652).

- [Verify: typecheck, lint, tests, gates and build](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652/job/145640114086)
- [Playwright, axe, glass budget and screenshots](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652/job/145640113962) — `browser-evidence` artifact includes PNGs and `surfaces.log`.
- [Postgres 16 RLS pooler](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652/job/145640113740)
- [Lighthouse mobile](https://github.com/360NoHoHoP33333/lock-in/actions/runs/47509133652/job/145640113978) — `lighthouse-mobile` artifact.

The run proves the automated gates passed. C6 still needs a human visual read of the two
light-theme screenshots; C8 still awaits the Vercel preview pointer.

## Diff accounting (C10)

Against the named base commit, the current tracked diff is **18,457 inserted lines** and
one deletion. That is not source LOC: it includes the pnpm lockfile, 1,000+ lines of
synthetic demo seed, tests, SQL migrations, docs, generated configuration and source code.

Tracked TypeScript/TSX/JavaScript/CSS/SQL totals **6,978 lines**. The earlier **6,877** figure
was an incomplete source-only count taken before the closeout changes; it did not describe
the full diff and was not labelled clearly enough.

Top ten tracked files by bytes:

| File | Bytes | Kind |
| --- | ---: | --- |
| `pnpm-lock.yaml` | 297,229 | generated dependency lock |
| `apps/web/lib/demo/seed.json` | 28,859 | deterministic synthetic spend seed |
| `apps/web/app/(app)/design/page.tsx` | 26,906 | source |
| `scripts/gen-fixtures.ts` | 11,660 | source generator |
| `packages/cost-engine/src/aggregate.ts` | 10,448 | source |
| `docs/m0-report.md` | 10,188 | closeout report |
| `packages/cost-engine/src/money.ts` | 9,018 | source |
| `packages/db/test/rls.test.ts` | 8,947 | test source |
| `apps/web/app/globals.css` | 8,676 | source |
| `scripts/check-contrast.ts` | 8,660 | source gate |

The lockfile and `seed.json` are the only **large generated data files** retained. The three
engine bundle JSON outputs are no longer tracked; `pnpm fixtures:gen` regenerates them and
their path is ignored. The 34-row generated contrast report is also no longer tracked;
the contrast gate regenerates it before typecheck/build. No other generated bundle or data
artifact is committed.

## Current implementation evidence

- Local `pnpm verify`: **pass**. Tests: cost engine 39, DB/PGlite 14, web 14. Contrast 34/34;
  token and money checks pass; all production routes build.
- Local First Load JS gate: `/` 116 kB, `/_not-found` 103 kB, `/demo` 114 kB, `/design` 149 kB
  against the 150 kB threshold.
- Engine truncation metadata now carries `{ seriesFolded, seriesCapped, evidenceDropped,
  reasons }`. Reasons are `below-share-threshold`, `max-series-cap` and `evidence-row-cap`.
- `/demo` is spend-only. The seed no longer contains fabricated estimate/count fields; no
  hand-written finding or savings values are rendered.
- Public share SQL was removed. `docs/savings-ledger.md` records the M2 rules: aggregate
  findings only; salted, truncated IDs (`i-…a3f9`); evidence owner-only; revocable; 90-day
  default expiry; exact privacy wording before enablement.

## M1 boundary (not started)

M1 remains on hold until this closeout report is delivered. When authorized, scope is only:
CE CSV parser in a Web Worker; four ADR aggregate artefacts; gzip upload capped at 3 MB
compressed / 40 MB inflated; server recomputation; the five named rules and degradation
paths; results/reconciliation/Data Health; and `/demo` engine output on its deterministic
synthetic seed. No ledger screens, sharing, billing, AI or AWS integration. A real CE export
is still required before M1 can be accepted; parser status must say “validated against
synthetic fixtures only” until the redacted human sample exists.
