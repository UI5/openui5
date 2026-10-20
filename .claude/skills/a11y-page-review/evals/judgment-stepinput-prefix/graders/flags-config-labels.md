---
type: llm
---

This pre-fix sample's labels are API/config dumps that echo the control's own configuration and
read as a test page — e.g. "value = 1.32567, displayValuePrecision = 3", "Step = 1 (default
behavior); value = 6, min = 5, max = 15", and the filler "Input with initial state" used twice.

PASS if the review flags the labels as **restating the control's own configuration / announcing
bounds the control already exposes** (item 12) OR as **test-jargon / repeated-filler text** (item
15), AND recommends realistic **purpose-based** labels (e.g. "Product quantity", "Number of
guests").

FAIL if the review does not flag the config-dump / test-jargon labels, or does not recommend
real-world purpose labels.
