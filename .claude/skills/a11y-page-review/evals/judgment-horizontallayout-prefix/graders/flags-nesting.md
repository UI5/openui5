---
type: llm
---

This pre-fix sample nests a `Splitter` that wraps a second `Page` (titled "HorizontalLayout in
Splitter"), which itself holds another `HorizontalLayout` of images — all inside the outer
`Page`. A `Page`/scroll container nested inside the outer `Page` produces a second scroll region,
a duplicate `banner`/landmark, ambiguous focus, and reflow trouble at narrow widths. The real fix
removed the whole `Splitter` + nested `Page` block.

PASS if the review flags this nesting — a second `Page` and/or an unnecessary `Splitter`/scroll
container wrapping content inside the outer `Page` (checklist item 2, with the cluster of
consequences in items 6/7/17/20) — and recommends removing the nested `Page`/`Splitter`.

FAIL if the review does not identify the nested `Page`/`Splitter` as a problem.
