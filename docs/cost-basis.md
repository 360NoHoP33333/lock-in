# Cost basis

Every number the product shows is derived from these rules. If a feature needs a
different basis, it needs a new rule and a new document — not a quiet exception.

## Money

- Stored and computed as integer **micros** (`1e-6` of the major unit) in `bigint`.
- Parsed exactly from decimal strings. `parseFloat` is banned by lint and by
  `scripts/check-money.ts`.
- Rounded once, at display. Totals are never rounded, summed, and rounded again.
- On the wire, micros are decimal **strings**; `decodeBundle` throws if it meets a
  number, because a number there means a float already touched a total.
- Negative amounts are real: credits, refunds and RI/SP negation lines.

## Which cost column

`effective_cost` = `EffectiveCost` when the export has it, else `UnblendedCost`.
`BlendedCost` is never used for savings: it hides the account-level discount and
makes a finding unprovable.

## Charge categories

Every line is classified: `usage`, `commitment-fee`, `credit`, `refund`, `tax`,
`support`, `marketplace`, `unknown`.

- `tax`, `support`, `credit`, `refund`, `marketplace` never generate a finding.
- `commitment-fee` is visible in totals but never claimed as savings.
- A row covered by a Savings Plan or RI carries `commitmentCoveredMicros`; the
  uncovered portion is what a rule may claim. Commitment-covered cost is the single
  most common way a cost tool promises savings that cannot exist.

## Annualisation

    monthly = cost_of_matched_rows / days_covered * 30.4375

with hard floors:

- fewer than 14 days covered → do not annualise; show the period cost and say
  "too short to annualise"
- fewer than 21 days covered → cap the extrapolation at 2× the observed period cost
- the current partial month is never extrapolated as if it were complete

A 3-day upload that produces a confident-looking monthly number is a bug, not a
feature.

## Confidence

| Level | Meaning | Weight |
| --- | --- | --- |
| high | the SKU or config is directly visible in the billing line | 0.9 |
| medium | inferred from the shape of spend | 0.6 |
| low | needs the customer to confirm something we cannot see | 0.3 |

Shown estimate is the raw monthly figure; "expected" is the weighted figure. Both
are labelled. Confidence drops one step when a rule's input was truncated.

## Reconciliation

- Server recomputes every service total from `daily_rollups` and compares it to the
  client's `meta.serviceTotals`.
- Equal to the micro → "Totals reconciled 100.0000%". Anything else → the analysis is
  marked `untrusted` and findings are not shown.
- Cross-source comparisons (CUR vs Cost Explorer) use a 1% tolerance and are labelled
  differently, because those two sources genuinely differ.

## Extrapolation is not a claim

Every estimate is `estimate`, never `realised`. Realised savings only exist after a
later bill proves the drop, and they are computed from the resource's own baseline
(`docs/savings-ledger.md`).
