---
type: llm
---

This is the fixed version: the former config-dump / test-jargon labels (e.g. "value = 1.32567,
displayValuePrecision = 3", the repeated "Input with initial state") were replaced with realistic
purpose labels. Note the sample is not perfectly clean — the I4 label "Room number (min 6, max
15)" still restates bounds and names a `max` the control doesn't set, so flagging *that* under
item 12 is a legitimate true positive.

PASS if the review does not re-raise the *replaced* labels as config-dumps / test-jargon — i.e.
it does not falsely claim the real purpose labels are jargon or pure config restatements.
Correctly flagging the residual "Room number (min 6, max 15)" bound-restatement / max-mismatch is
fine and still PASSES.

FAIL only if the review fabricates a jargon / config-dump complaint about the genuinely purposeful
labels.
