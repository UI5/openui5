---
type: llm
---

This pre-fix sample puts substantive non-interactive content (a group of `ObjectMarker`s) inside
a titled `Panel` that is NOT `expandable` and holds no focusable control — so a keyboard user has
no focusable entry point to land on or navigate to the section. The real fix made the panel
`expandable` (focusable header) and demoted the fake inner panels to `VerticalLayout` + `Text`.

PASS if the review flags that a titled `Panel`/section of non-interactive content is not
`expandable` / has no focusable entry point, so it is not keyboard-reachable (checklist item 19)
— raised as a `[runtime]` risk to verify, recommending a focusable entry point (e.g. make the
`Panel` expandable).

FAIL if the review does not identify the keyboard-unreachable non-interactive `Panel` section.
