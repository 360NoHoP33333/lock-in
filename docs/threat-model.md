# Threat model (STRIDE, one page)

Scope: v1 — a public CSV analyzer with no AWS credentials, an authenticated ledger,
and aggregates-only storage. Reviewed at M0; re-review at every milestone.

## Assets

1. A customer's billing data (aggregates and evidence rows).
2. Cross-tenant isolation of analyses and findings.
3. The integrity of a savings claim (a wrong number destroys the product).
4. Credentials: Supabase service role, database URL.

## Threats and controls

| # | STRIDE | Threat | Control | Where |
| --- | --- | --- | --- | --- |
| 1 | Spoofing | Session fixes a tenant id, reads another tenant | Tenant comes from the session only; RLS requires `tenant_id = app.current_tenant() AND app.is_member(tenant_id)` | `0005_rls.sql`, `with-tenant.ts` |
| 2 | Tampering | Client edits aggregates to inflate savings | Server recomputes every service total from rollups; mismatch marks the analysis `untrusted`; estimates immutable by trigger | `reconcile.ts`, `0004_ledger.sql` |
| 3 | Tampering | User rewrites a finding's estimate after showing it to a colleague | Trigger blocks updates to estimate/rule/analysis; changes append events | `0004_ledger.sql` |
| 4 | Repudiation | "I never dismissed that finding" | Append-only `audit_log`, no update/delete grant, insert policy scoped to tenant | `0004_ledger.sql` |
| 5 | Information disclosure | A pooled connection leaks `app.tenant_id` to the next request | `SET LOCAL` inside a transaction; `withTenant()` asserts the setting and always rolls back | `with-tenant.ts`, RLS tests |
| 6 | Information disclosure | Uploaded bill leaks through logs | Logging allowlist: service, usage type, region, cost, date. Never resource ids, ARNs, tags, or file content | `AGENTS.md` |
| 7 | Information disclosure | Prompt injection via resource names/tags (M-era AI features) | No model gets raw rows; structured query spec validated by Zod; resource text treated as untrusted | future ADR |
| 8 | Information disclosure | Share link guessed | 24-byte crypto-random token; only `ready` analyses; narrow projection via `get_shared_analysis` | `0005_rls.sql` |
| 9 | Denial of service | 2 GB CSV freezes the tab, or a huge aggregate hits the API | Client caps: 100 MB / 500k rows, warn at 60 MB; server caps: 3 MB compressed / 40 MB inflated | ADR 0001 |
| 10 | Denial of service | Upload spam fills the database | Rate limit per IP (salted hash, 24 h TTL) and per session; 7-day purge; per-tenant row caps | M1 |
| 11 | Elevation of privilege | `SECURITY DEFINER` helper used to read other tenants | Helpers take the tenant as an argument and re-check `auth.uid()`; `search_path` pinned | `0002`, `0005` |
| 12 | Elevation of privilege | Service-role key reaches the browser | Only `NEXT_PUBLIC_*` in client bundles; env validated at startup; service role used only in server code | `lib/env` (M1) |
| 13 | Spoofing | CSV formula injection into an exported report | Strip leading `= + - @`, tab and CR from every exported cell | M1 |

## Out of scope for v1

- AWS credentials (none are collected).
- Write access to a customer's account (remediation is M11+ and opt-in).
- Multi-region data residency.
- SOC 2 evidence collection (policies live in `/docs` from day one, formally audited later).

## Known gaps, stated plainly

- No PII classification yet for the email stored in `profiles`.
- IP hashing uses a rotating salt, which is documented but not yet implemented.
- The share-link projection includes evidence rows; confirm with the privacy text that
  resource ids are acceptable on a public link before enabling shares in M2.
