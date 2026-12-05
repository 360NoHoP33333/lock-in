# M0 closeout — acceptance pending

Branch: `arena/34d87426-lock-in` · base: `c789d0fcd59d30bec4e3cd043a7c17f508757464`  
Implementation head verified: [`2462d05`](https://github.com/360NoHoP33333/lock-in/commit/2462d0528e5c712c31a6f236e4b77556f6915fd0), green CI [47509284512](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512). Closeout evidence run [47509133652](https://github.com/360NoHoP33333/lock-in/actions/runs/47509133652) passed on [`d91f9d2`](https://github.com/360NoHoP33333/lock-in/commit/d91f9d20bdd28f95b68c713580a600e097e5bce7). M0 is **not accepted**; M1 has not started.

## Acceptance 1–10

| # | Criterion | Status | Evidence and what closes it |
|---|---|---|---|
| 1 | Typecheck, lint, tests, gates, build | done | [Green verify job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657770). No further closeout action. |
| 2 | `/design` matrix, both themes, screenshot evidence | partial | [Browser evidence](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512). Automated matrix passed; close with human visual review of the light glass/opaque pair. |
| 3 | axe on `/`, `/design`, `/demo` | done | [Browser gate](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657911) passed; no further action. |
| 4 | Surface audit on every route | done | [Browser gate](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657911) passed; no further action. |
| 5 | Concurrent RLS isolation and scope failure | done | [Postgres 16 RLS job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640658014) passed; no further action. |
| 6 | Server-start environment validation | done | [`env.test.ts`](../apps/web/tests/unit/env.test.ts): “reports each missing key by name and never includes values”; “names malformed URLs without echoing the malformed value”; “rejects placeholders in production”; “accepts a valid fixture and defaults the analyzer off”. All 4 run under `pnpm test` in the green [verify job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509868189/job/145642450758). |
| 7 | Deterministic spend-only demo seed | done | [Vitest `buildBundle` test](../packages/cost-engine/test/aggregate.test.ts#L35): `it("is deterministic: two runs produce byte-identical JSON")`; covered by green [CI run 47509868189](https://github.com/360NoHoP33333/lock-in/actions/runs/47509868189/job/145642450758). [Fixture generator](../scripts/gen-fixtures.ts); no further action. |
| 8 | ADR, cost basis, savings ledger, threat model, agent guide | done | [ADR](adr/0001-parse-in-browser.md), [cost basis](cost-basis.md), [savings ledger](savings-ledger.md), [threat model](threat-model.md), [`AGENTS.md`](../AGENTS.md); no further action. |
| 9 | Vercel preview for this branch | not done | No preview URL is available. Close with the branch preview URL and verify it. |
| 10 | Handoff and M1 boundary | done | [M1 scope and hold](#open-items); M1 has not started. |

## C1–C11 status

| Item | Status | Evidence / remaining work |
|---|---|---|
| C1 — Zod env validation | done | [`env.ts`](../apps/web/lib/env.ts) and [4 env tests in green CI](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657770). |
| C2 — Lighthouse mobile ≥90 | partial | [Lighthouse job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640658008) passed its gate. Numeric performance score is not exposed in the GitHub check metadata; log retrieval returned EOF. Do not infer a score; score verification remains open. |
| C3 — browser screenshot matrix | done | [Browser evidence artifact page](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512). |
| C4 — Postgres 16 RLS pooler | done | [RLS job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640658014). |
| C5 — DOM and first-paint surface counts | done | [Browser audit job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657911). |
| C6 — light glass-on / opaque pair | partial | Pair is in the [browser evidence artifact page](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512); human visual review remains open. |
| C7 — “dark verified” wording | done | Automated dark-theme capture and axe checks passed in the [browser job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657911); no manual-review claim. |
| C8 — Vercel branch preview | not done | Waiting for a Vercel preview URL. |
| C9 — 150 kB First Load JS budget | done | [Latest build-budget job](https://github.com/360NoHoP33333/lock-in/actions/runs/47509284512/job/145640657770) passed. Last recorded route values: `/` 116 kB, `/_not-found` 103 kB, `/demo` 114 kB, `/design` 149 kB. These values are from the recorded production build; latest CI log values could not be retrieved without downloading logs. |
| C10 — diff accounting and generated files | done | Against base: 18,457 insertions, 1 deletion; tracked TS/TSX/JS/CSS/SQL: 6,975 LOC. Generated bundle outputs remain ignored and regenerated. |
| C11 — truncation count and reason | done | [`f6c10f0`](https://github.com/360NoHoP33333/lock-in/commit/f6c10f0); tests cover counts and reasons. |

## Open items

- **Acceptance 2 / C6:** human review of the light glass/opaque screenshots; state whether the glass reads as glass or flat grey.
- **Acceptance 9 / C8:** provide the Vercel branch preview URL.
- **C2:** obtain the Lighthouse performance score from the existing run log or report; no score is claimed here.
- A redacted real Cost Explorer export remains required before M1.
- M1 remains on hold. If authorized later: CE CSV parser in a Web Worker; four ADR aggregate artefacts; gzip upload capped at 3 MB compressed / 40 MB inflated; server recomputation; five named rules with degradation paths; results, reconciliation, Data Health; `/demo` using real engine output on its deterministic synthetic seed. No ledger screens, sharing, billing, AI or AWS integration.

## Links

All repository links use `360NoHoP33333/lock-in`. The previously mistyped owner links are corrected. Evidence links were checked against the GitHub API; no broken repository, commit, run, or job links were found.
