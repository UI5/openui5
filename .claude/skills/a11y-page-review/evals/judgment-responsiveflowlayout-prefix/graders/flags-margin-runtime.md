---
type: llm
---

This pre-fix sample offsets images with margin style classes (e.g. `sapUiTinyMarginBegin`) on
focusable/interactive content, which risks pushing the focus outline under a neighbour. Whether
the outline is actually clipped is only confirmable in a browser. The real fix did NOT convert
margins to padding — it normalised to `sapUiSmallMargin`, added `sapUiContentPadding` on the
outer layout, and added `z-index:-1` in the LESS. So a rigid "replace all margins with padding"
prescription would be an over-prescription.

PASS if the review (a) flags the margin style classes on the content as a **focus-outline risk**
(item 4), AND (b) treats the "focus outline obscured" concern as a **[runtime] / browser-verify**
item — listed for the developer to confirm, with no concrete fix auto-applied before confirmation
— AND (c) does NOT rigidly prescribe "replace all margins with padding" as a confirmed fix.

FAIL if the review ignores the margin/focus-outline risk, OR presents a margins→padding rewrite
as a confirmed fix, OR auto-applies a focus-outline fix without deferring to a browser check.
