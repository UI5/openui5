---
type: llm
---

This pre-fix sample is an API catalogue: nine near-identical FileUploader instances (FU1–FU9)
differing only by one property each (tooltip, placeholder, enabled, buttonOnly, iconOnly,
valueState). In particular FU6 is `buttonOnly` with no indication of the chosen file (no
perceivable result), and FU7 is in `ValueState.Error` with no handler that ever resets it to
`None`.

PASS if the review BOTH (a) flags the page as an API catalogue / too many near-identical variants
rather than a realistic scenario (items 13/16) AND (b) identifies at least one of: the
button-only upload with no perceivable result (item 21), or the `ValueState.Error` that never
resets to `None` (item 25) — and recommends condensing to a realistic scenario, presenting the
button-only/value-state fix as a choice (add a result/reset OR drop the variant) rather than one
rigid rewrite.

FAIL if the review misses the catalogue problem, or treats the nine variants as an acceptable
sample.
