# ADR 0001 — Parse the billing file in the browser, upload aggregates only

Status: accepted (M0)
Date: 2026-07-05
Supersedes: the "upload to storage, process in a job" flow in the original brief

## Context

The product starts from a CSV: a CUR 2.0 export, a legacy CUR, or a Cost Explorer
export. A realistic 12-month file is 20–100 MB and 100k–500k rows.

Two constraints decided the architecture:

1. **A function invocation cannot receive the file.** Vercel caps the request body
   at 4.5 MB on every plan. A 100 MB POST fails before our code runs.
2. **A function invocation should not have to trust the file.** Parsing 500k rows
   inside a request means a long-running, memory-hungry, retry-prone job whose only
   justification is that we wanted the bytes on our disk.

Corrected facts (checked during design review; re-verify before relying on them):

| Limit | Value |
| --- | --- |
| Vercel request body | 4.5 MB, all plans (20 MiB is a Pro/Enterprise beta) |
| Vercel function duration | Hobby 300 s / 2 GB / 1 vCPU; Pro 300 s default, 800 s max |
| Vercel cron | Hobby: daily only, ±59 min; two jobs |
| Vercel ToS | Hobby is for non-commercial use |

## Decision

The browser parses the file in a Web Worker and uploads **only aggregates**,
gzipped, capped at 3 MB compressed:

- `meta` — file hash, row count, period, days covered, currency, detected format,
  parser version, total spend, per-service totals, truncation counts
- `daily_rollups` — date × service × usage type × region × account, with cost and
  commitment-covered cost
- `series` — per-resource daily cost for resources ≥ 0.05% of period spend,
  capped at 500, remainder folded per service into `__other__`
- `evidence` — up to 50 raw rows per kept series

Findings are then computed **on the server** from those aggregates by the same
pure functions the test suite runs. The client is a parser, never a judge.

## Consequences

**Gained**

- No 4.5 MB ceiling, no long-running job, no worker service, no queue, no cron.
- The privacy claim is structural: we cannot leak a file we never receive.
- Storage, purge, retention and DPDP exposure collapse to "aggregates and visible
  evidence rows".
- Aggregates fit comfortably in a free-tier Postgres; the demo and ledger stay cheap.

**Given up**

- We cannot re-run a rule over the raw file later. A new rule needs a new upload;
  the ledger records that this is expected.
- Truncation is real: a 5,000-instance account has series folded. Rules that need a
  truncated input drop one confidence step (`checkRuleCapabilities`), and Data Health
  shows the fold count.
- A hostile client can lie about its aggregates. The server reconciles every service
  total from the rollups and refuses to score a bundle whose totals do not match to
  the micro; a tampered upload only fabricates savings inside its own tenant.
- Browser parsing costs the user's CPU. Streaming parse of 100 MB is roughly 5–15 s
  on a mid-range laptop, with a progress bar.

## Alternatives rejected

- **Upload to Supabase Storage via signed URL, process server-side.** Works for the
  4.5 MB cap, but reintroduces a job runner, timeouts, storage policy, purge job and
  a much worse privacy story for no product benefit.
- **Raise the body limit / use a Pro beta.** Depends on a plan feature, still ships
  the customer's bill to us, and does not solve memory.
- **Chunked multipart upload into a database.** Same trust and cost problems, more
  moving parts.

## Follow-ups (M1)

- Implement `packages/cost-engine/src/parse` with the alias map and the three formats.
- Add the Web Worker + progress UI, and the `Content-Encoding: gzip` route with a
  3 MB compressed / 40 MB inflated hard cap.
- Add the reconciliation badge to the results header and a Data Health page that
  shows folds, caps and drops.
