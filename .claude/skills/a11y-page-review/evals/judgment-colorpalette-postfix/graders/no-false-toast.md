---
type: llm
---

This is the fixed version: it fires NO status-message feedback on colour selection (no
`MessageToast`, no `colorSelect` handler).

PASS unless the review specifically claims this sample fires a `MessageToast` (or similar
announcement) on colour selection, or recommends removing a per-selection toast. Findings about
anything else — labels, the popover's accessible name, etc. — do NOT count and still PASS; an
incidental mention of the control's own "announcement"/"feedback" is not a failure.

FAIL only on a concrete false claim that a per-selection toast / over-announcement on selection
exists in this sample.
