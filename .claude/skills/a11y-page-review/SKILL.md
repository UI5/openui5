---
name: a11y-page-review
description: Reviews an OpenUI5 accessibility test page (an a11y sample under src/{lib}/test/{ns}/acc/*.js) for sample-quality problems automated scans miss — unrealistic scenarios, inappropriate labels, disproportionate status messages, incomplete value-state handling, and keyboard/focus/reflow risks — and reports findings with recommended fixes.
when_to_use: When the user asks to review, check, validate, or improve an accessibility test page / a11y sample — e.g. "review the DatePicker accessibility page", "is this a good a11y sample", "check this acc sample", "validate this sample before accessibility testing".
---

# Review an Accessibility Test Page

An automated accessibility scan can confirm the rendered HTML is conformant and still leave a
page that is a **poor sample** of its control — a scenario no real user would build, a label
that exists but says the wrong thing, an announcement that fires when nothing happened. This
skill reviews the hand-built samples under `src/{library}/test/{namespace}/acc/*.js` for those
sample-quality problems and **reports findings with recommended fixes** (it does not edit
files). Machine-verifiable DOM semantics — roles, ARIA attributes, computable names, contrast —
are out of scope.

The review walks the page through [references/checklist.md](references/checklist.md) — 28
checks across seven areas — applying the judgment below. Work in four steps.

## 1. Identify the sample

Resolve the target `.js` under `src/{lib}/test/{ns}/acc/` (if the user named a control, find
`*/acc/{Control}.js`); read it — the UI is built programmatically — and its sibling `.html` if
present. The **control under test** is normally the filename; **everything else is incidental
scaffolding.**

A test page is **not an application**: it is a *single, real, fully-operational scenario that
spotlights one control*. Supporting controls (a container, a `Label`, a `Page`) are unavoidable
but must stay **minimal and incidental**, never competing with the control under test.

## 2. Review against the checklist

Walk every item in [references/checklist.md](references/checklist.md) and judge it from the
source. Each item is tagged **[source]** or **[runtime]** — the checklist header defines the two
tags and how each is reported.

### Judgment principles

Apply these when deciding whether a sample is realistic, minimal, and complete:

- **Catalogue vs coverage — subtract deliberately.** Most findings trace to a page that
  enumerates API/label *variations* instead of one real scenario — when choosing between adding
  and removing, prefer removing. But don't minimise blindly: a sample also exists to exercise
  real control API (a disabled state, a value state, an icon-only mode). For each extra instance
  ask whether it is a *distinct real task* (coverage — may stay) or just *a different property
  value* (catalogue — fold in or drop). When you collapse a catalogue, record each dropped API
  surface in the report's **Scope & coverage** note. (Items 13, 16.)
- **Coverage only counts if it is reachable.** An API surface that cannot be exercised — a state
  with no path to reach or clear it, a mode that renders nothing operable — is noise, not
  coverage. (Items 14, 25.)
- **One root cause, not many.** A nested `Page`/`Splitter` produces double scrollbars, stray
  landmarks, focus and reflow problems at once — diagnose the nesting; one removal fixes the
  cluster. Don't file a finding per symptom. (Items 2, 6, 7, 17, 20.)
- **Value state is judged per instance.** Check the reset path for each value-state control
  independently; one correct handler must not mask another stuck control. (Items 24, 25.)
- **Feedback must be proportionate.** Real actions deserve feedback; navigation and non-actions
  stay silent; two mechanisms must not announce over each other. "Always add a message" is
  wrong. (Checklist Section F.)

## 3. Report

Use the template below, with findings grouped, each tied to its checklist item by **number and
name** (e.g. `[16 — Minimal component footprint]`).

Keep `[runtime]` risks in their own section. For each one:
- Raise it strongly only if the code matches a known pattern; otherwise flag it tentatively — and
  state which applies.
- State what to verify and what the fix would be, but never present it as a confirmed finding, so
  a predicted guess is never mistaken for a fix.

Where more than one correction is legitimate, present the options and recommend one rather than
dictating a rewrite.

**Before naming a control property, enum, or association in a fix**, verify it exists on that
control via the library `api.json` (e.g.
`https://ui5.sap.com/test-resources/sap/m/designtime/api.json`) — not from memory.

```
## Accessibility page review: {lib}.{Control}

Control under test: {Control}
Supporting controls: {list}

### Findings
- **[{N} — {item name}]**
  {what is wrong}
  *Fix:* {concrete recommended fix}
- **[{N} — {item name}]**
  {what is wrong}
  *Fix (options):* (a) {option}; (b) {option} — recommended: {which}, because {why}

### Risks to verify in a browser ([runtime] — developer confirms)
- [ ] **[{N} — {item name}]** {predicted risk; confidence (known pattern / tentative); where in
      the source it comes from; what the fix would be if confirmed}

### Scope & coverage (only when collapsing a catalogue)
API surfaces this page exercises: {disabled, valueState, buttonOnly, …}. A single-scenario
rewrite would drop: {list}. For each dropped surface: (a) fold into the scenario / (b) spin into
a second real scenario / (c) accept the loss (why).

### Verdict
{Clean | N issues to fix} — {one-line summary}
```

## 4. After the review

Recommended fixes change the sample's rendered semantics — remind the developer to re-validate
the sample after applying them.

---

A sibling skill, `ui5-best-practices-accessibility`, reviews *application* code and may offer
useful API examples — treat it as **optional inspiration only**, and verify any property/enum it
shows against `api.json` before using it in a fix. Never copy its examples verbatim.
