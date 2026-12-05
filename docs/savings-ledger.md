# Savings ledger

The ledger is the product. A dashboard that shows potential savings is a pitch; a
ledger that shows a number falling on a bill is evidence.

## States

    found ──► accepted ──► implemented ──► awaiting-proof ──► verified
      │            │              │
      └────────────┴──────────────┴──────► rejected (reason required)

- `found` — a rule matched, with evidence rows and a monthly estimate.
- `accepted` — a human (or an explicit bulk action) took ownership. Still no claim.
- `implemented` — the change was made, according to the customer.
- `awaiting-proof` — we are waiting for a bill that covers the post-change period.
- `verified` — a later upload shows the resource's own daily cost fell.

Only `verified` contributes to "verified savings". `accepted` and `implemented`
contribute zero to that number and are shown separately.

## Share links (blocked until M2)

M0 installs no public share projection. M2 may add read-only sharing only after the
implementation and privacy text satisfy every condition below:

1. A share contains aggregate findings only; it never exposes raw evidence rows.
2. Resource identifiers are replaced by a salted, truncated hash in the form
   `i-…a3f9`. Raw IDs, ARNs and tags are never shared.
3. Evidence rows remain visible only to the authenticated owner.
4. Every share is revocable and expires after 90 days by default.
5. The approved privacy text states these limits exactly before the feature is enabled.

The initial `get_shared_analysis()` SQL projection was removed from the M0 migration
because it included evidence and identifiers. A database test asserts that the public
function does not exist until the redesigned M2 projection is reviewed.

## Immutability

- `findings.monthly_estimate_micros`, `rule_id` and `analysis_id` cannot be updated,
  enforced by trigger `app.findings_estimate_immutable()`.
- Every transition appends to `finding_events` with actor, from, to, reason, time.
- Recomputing a rule creates a new finding. History is never rewritten.

## Verification math

    baseline_daily = that resource's own average daily cost before the change
    actual_daily   = that resource's own average daily cost after the change
    realised       = max(0, baseline_daily - actual_daily) * days_in_post_period

Rules that make this honest:

1. **Own baseline, never the account total.** A bill that drops because a different
   team turned something off must not verify this finding.
2. **≥14 post-change days**, otherwise the finding stays `awaiting-proof`.
3. **Commitment-covered cost is excluded** from both sides.
4. **Never negative.** A resource that got more expensive contributes 0, and the
   event log records the regression.
5. **Reproducible.** The same baseline, the same bill and the same window must yield
   the same realised number from an independent script — that is the M2 acceptance
   test, not a unit test of the formula.

## What is deliberately not in the ledger

- Savings from a resource that disappeared entirely (no identity to compare). It is
  reported separately as "resource removed" with no verified figure.
- Commitment purchases. A cheaper unit price is not a saving until usage is proven.
- Anything the customer cannot point at in their own bill.
