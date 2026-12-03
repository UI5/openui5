# Accessibility test-page checklist

The review checklist for OpenUI5 accessibility test pages. Load this from
[../SKILL.md](../SKILL.md) when reviewing a page.

Each item has:

- a **tag** — the canonical definition of the two tags:
  - **[source]** — a confident finding decidable from the static `.js` source: report it with a
    recommended fix. A few `[source]` items add a short *Verify* note where a runtime
    confirmation adds assurance.
  - **[runtime]** — a risk predicted from the source that only a running browser can confirm:
    list it for the developer to verify and describe what the fix *would* be, rather than
    reporting it as a confirmed finding.
- **Detect** — the specific thing in the source (or, for a `[runtime]` item, in the running page)
  that signals the issue is present.
- **Fix** — the recommended correction; where more than one correction is legitimate, the options
  are listed and one recommended, rather than forcing a single rewrite. A `[runtime]` item's fix
  is written as *Fix (after the developer confirms)*.
- **Reference** — the WCAG success criterion, or *sample-quality* where the item is about
  demonstration quality rather than conformance.

Throughout, keep SKILL.md's **component-under-test principle** and **judgment principles** in
mind: the page exists to spotlight one control, and the scope / catalogue-vs-coverage /
reachability / value-state calls follow the judgment principles defined there.

---

## A. Structure & shell

**1. Page shell with a real H1 title — [source]**
- *Detect:* The `Page` has no `title`, or `titleLevel` is unset / not `TitleLevel.H1`, so the
  page exposes no real H1; or a long title/label has no `wrapping:true` and will clip.
- *Fix:* Add `titleLevel: TitleLevel.H1` to the `Page`; give it a meaningful title; set
  `wrapping:true` on titles/labels long enough to wrap.
- *Reference:* WCAG 1.3.1 Info and Relationships; 2.4.6 Headings and Labels.

**2. No nested `Page` inside `Page` — [source]**
- *Detect:* A second `Page` (or an unnecessary `Splitter`/scroll container) wraps the real
  content, producing two scroll containers and ambiguous focus.
- *Fix:* Remove the inner `Page`/wrapper; let the control under test sit directly in the one
  `Page`. (This single removal usually also clears items 6, 7, 17 and 20 — a nested `Page` also
  emits a second `banner` landmark, so the one removal fixes the whole cluster; see the *one root
  cause, not many* judgment principle in SKILL.md.)
- *Reference:* WCAG 1.3.1; 2.4.3 Focus Order.

**3. Content in a layout container — [source]**
- *Detect:* Controls are added straight to the `Page` with no layout container, rendering
  flush against the viewport.
- *Fix:* Wrap content in an appropriate layout container (e.g. `VerticalLayout`,
  `HorizontalLayout`, a form layout) sized for the scenario.
- *Reference:* sample-quality.

**4. Margins on content — focus-outline / overlap risk — [source]**
- *Detect:* Margin style classes (`sapUiTinyMarginBegin`, `sapUiSmallMargin`, …) on content, in
  either of two shapes: (a) a margin on **focusable/interactive** content, which can push *that
  element's* focus outline under a neighbour; (b) margin classes on content **inside a layout —
  especially inconsistent margins across sibling items or nested layouts** — which can make
  content overlap and obscure a *neighbour's* focus outline, independent of whether the margined
  element is itself focusable. A margin on a single standalone decorative element for simple
  spacing (an `Image` with no press handler, static `Text`, with no overlap signal) is legitimate
  — not a defect; don't auto-convert it.
- *Fix:* Whether the outline is actually clipped or obscured is a runtime question — raise it as
  the **item 20 [runtime] risk to verify** (state the confidence; for a standalone margin it is
  tentative) rather than prescribing a change. If confirmed, `sapUiContentPadding` on the
  container **or** normalising the margins and resolving overlap with `z-index` are both valid
  (the latter is often what real fixes do) — do not rigidly prescribe padding-over-margins.
- *Reference:* WCAG 2.4.7 Focus Visible.

**5. Heading hierarchy is correct and realistic — [source]**
- *Detect:* Headings follow a sensible order (no skipped levels), and the structure reflects
  real usage rather than an artificial nesting invented to show a heading level. Watch for
  sub-headers forced to a deep level, or panels nested only to demonstrate a heading.
- *Fix:* Make the heading levels match the real document outline; if a nesting exists only to
  show a level, flatten it. Where the right structure is a genuine design question, raise it
  rather than inventing semantics.
- *Reference:* WCAG 1.3.1; 2.4.6; 2.4.10 Section Headings.

## B. Responsive & reflow

**6. No multiple/nested horizontal scroll regions at 320 px — [runtime]**
- *Detect:* At 320 px width the page shows more than one horizontal scrollbar, or a nested
  scroll region, or essential content (a button, a label) is truncated/clipped. *Predict from
  source:* nested scroll containers / nested `Page`s / **fixed widths or heights, `max-width`,
  non-wrapping or truncating text (`wrapping:false`, a `sap.m.Bar` header whose content cannot
  reflow), and over-long button/label captions** are the usual causes — flag these as the likely
  origin.
- *Fix (after the developer confirms):* usually a symptom of nested containers (item 2) —
  remove the nesting so content reflows into a single column; where truncation is the cause, let
  text wrap (`wrapping:true`), drop fixed widths/heights, or shorten over-long captions (item 15).
- *Reference:* WCAG 1.4.10 Reflow.

**7. No multiple horizontal scroll regions at 200% zoom — [runtime]**
- *Detect:* At 200% zoom the page gains extra horizontal scrollbars. *Predict from source:*
  same nesting/fixed-width signals as item 6.
- *Fix (after the developer confirms):* same root cause and fix as item 6 (remove nesting;
  let content reflow).
- *Reference:* WCAG 1.4.4 Resize Text; 1.4.10 Reflow.

## C. Labelling & accessible names

Not every control needs an explicit label, and the *kind* of accessible name differs by control.
Group the controls before deciding which item applies:

- **Own visible text is enough** (no separate label required, but the text must be meaningful):
  `Button`/`Link`/`MenuButton` with text; `CheckBox`/`RadioButton` whose own `text` is set.
- **Needs an associated or visible label** (the control shows no descriptive text of its own):
  `Input`, `TextArea`, `DatePicker`, `DateRangeSelection`, `Select`, `ComboBox`, `MultiComboBox`,
  `StepInput`, `Slider`, `RangeSlider` → item 8.
- **Toggle controls need a *visible* contextual label, never a tooltip** (`Switch`, and
  `CheckBox`/`RadioButton` with no `text`) → item 11.
- **Icon-only controls (no visible text at all)** are the opposite case — a `tooltip`/accessible
  name *is* the right fix → item 9.

For authoritative, control-by-control rules consult the SAP Fiori accessibility design guidelines
(and the related `ui5-best-practices-accessibility` skill noted in SKILL.md) rather than guessing
— these groups are the decision frame, not a complete catalogue.

**8. Every interactive control has an associated label — [source]**
- *Detect:* An input/interactive control with no associated label — no `Label` + `labelFor`
  (with `wrapping:true`) and no `ariaLabelledBy`; or an association that does not resolve to the
  intended control id (a defined label not wired to the control still fails).
- *Fix:* Add or correct the `labelFor`/`ariaLabelledBy` so it points at the real control.
- *Reference:* WCAG 1.3.1; 3.3.2 Labels or Instructions; 4.1.2 Name, Role, Value.

**9. Icon-only controls (incl. tabs) have an accessible name — [source]**
- *Detect:* Icon-only buttons, tabs, or similar controls with no visible text and no accessible
  name — e.g. a `TabContainerItem` missing its `name`, or an icon-only/overflow tab with no label.
- *Fix:* Provide an accessible name appropriate to the control — a `tooltip` on an icon-only
  `Button`, `name` on a `TabContainerItem`, `text` on an `IconTabFilter`. (A tooltip *is* the
  right fix here — the opposite of toggle controls, item 11.)
- *Reference:* WCAG 4.1.2; 2.5.3 Label in Name.

**10. Static text used as a label is wired, not bare — [source]**
- *Detect:* A plain `Text` placed next to a control to act as its label, with no association.
- *Fix:* Prefer a real `Label` with `labelFor`; if a `Text` must serve, reference it via
  `ariaLabelledBy`. A bare adjacent `Text` is not a programmatic label.
- *Reference:* WCAG 1.3.1; 4.1.2.

**11. Toggle controls carry a visible contextual label — [source]**
- *Detect:* A `Switch`, `CheckBox` or `RadioButton` whose on/off state is clear from its role
  but whose *purpose* is not conveyed by any visible text.
- *Fix:* Add a **visible** contextual label for what the toggle governs — the role already
  conveys on/off, but what it governs must be on screen. Do **not** use a tooltip here (the
  opposite of icon-only controls, item 9).
- *Reference:* WCAG 3.3.2; 1.3.1.

**12. Label accurate and non-redundant — [source]**
- *Detect:* Three failure modes. **(a)** The label, tooltip, or accessible description states a
  value or variant that disagrees with the control's real configuration — e.g. "minimum 5" on a
  control whose min is 6, or an avatar tooltip reading "…with image and initials" when it renders
  initials only. **(b)** The label repeats state the control already exposes through ARIA — e.g. a
  `StepInput` with `min:5, max:10` labelled "Step input with min 5 and max 10", doubling the
  announcement. **(c)** The accessible name is wired from **test-harness or placeholder text** — an
  `ariaLabelledBy`/label pointing at strings that name the test page or are filler (e.g. "This is
  accessibility test page for sap.m.Dialog", "Lorem ipsum"), so the control announces the harness
  as its name. *Scope of (c):* test-harness/placeholder text only — a name describing the control's
  **configuration/variant** is a catalogue issue (items 13/15); a name describing its **purpose**
  is correct, not a finding.
- *Fix:* (a) correct the label or the configuration so they agree. (b) drop the restatement and use
  a purpose label ("Quantity"), letting the control announce its own bounds. (c) point
  `ariaLabelledBy` at real, purposeful content (and fix the text per item 15). See also item 13.
- *Reference:* WCAG 1.3.1; 3.3.2.

## D. Realism & scope

**13. Realistic scenario, not a catalogue — [source]**
- *Detect:* The page enumerates every property/format/variation of the control instead of
  showing a believable use. Repeated near-identical instances to show options are a tell. The
  test is **not the number of instances** but what each one is — apply the catalogue-vs-coverage
  check in SKILL.md: an instance that is a **distinct real-world task or context** is
  coverage and may stay; an instance that is only a **different property value on the same
  interaction** is catalogue. (This item is about variations of the control under test; extra
  *surrounding* controls are item 16.)
- *Fix:* Replace the catalogue with one coherent, realistic scenario — or, where justified, a
  small number of genuinely distinct real scenarios, never property-toggle variants. Move pure
  API/property demonstrations to explorer/sample pages. When collapsing would drop instances
  that exercised real control API, record the dropped surface in the report's **Scope &
  coverage** note rather than losing it silently (see item 16).
- *Reference:* sample-quality.

**14. Realistic, reachable interaction model — [source]**
- *Detect:* Interactions wired in an artificial way — e.g. a context menu opened from a
  stand-alone button rather than from the list/table/content it acts on; or a state gated on a
  condition a tester cannot plausibly reach (e.g. an error raised only when the chosen file is
  literally named `Test1.html`). An interaction or state that cannot be triggered by a real user
  exercises nothing — it is sample noise, not coverage (see the *coverage only counts if it is
  reachable* judgment principle in SKILL.md).
- *Fix:* Attach the interaction to the content it belongs to, triggered the way a user really
  would; replace unreachable guard conditions with realistic validation (file type/size,
  required-ness) so the resulting state can actually be reached and tested.
- *Reference:* sample-quality.

**15. Real data, not test jargon — [source]**
- *Detect:* Visible text like "label0", "item 1", placeholder/debug strings, or the same
  word repeated as filler. This includes over-long **button/action captions that are really API
  descriptions** — e.g. a button captioned "Open TableSelectDialog with destroy call in close
  event & late binding". Such captions are test jargon (fix here), and they also trigger
  truncation at 320 px / text spacing (items 6, 7, 27) and are often a catalogue tell (item 13).
- *Fix:* Use realistic business data and distinct, meaningful text; keep action captions short
  and task-named ("Choose product").
- *Reference:* sample-quality.

**16. Minimal component footprint — [source]**
- *Detect:* Controls on the page beyond what the scenario needs — extra containers,
  decorative widgets, a second feature competing with the control under test. (This is about
  surrounding footprint; too many variations of the control under test are item 13.)
- *Fix:* Remove everything not needed to make the one scenario complete. Prefer subtraction —
  but subtraction is a **scope decision, not a reflex**: when an instance you would remove is
  the only thing exercising a real control API surface (a disabled state, a value state, a
  button-only or icon-only mode), do not drop it silently. For each such surface decide, and
  record in the **Scope & coverage** note, whether to (a) fold it into the realistic scenario,
  (b) spin it into a second *real* scenario, or (c) accept the coverage loss (e.g. an icon-only
  FileUploader that per UX guidelines only belongs in a toolbar) and note that the surface is
  now untested by this sample.
- *Reference:* sample-quality.

**17. Config panels off the sample; forms get a landmark; landmarks unique — [source]** (landmark parts are structural; see Section A)
- *Detect:* A panel of knobs/settings to toggle control properties living on the sample page;
  or a genuine form of inputs with no form landmark region; or the page exposes **duplicate or
  missing structural landmarks** — e.g. two `banner` regions (commonly from a nested `Page` or
  from several header aggregations each rendering a `<header>`), or a footer that is present
  visually but not marked as a landmark region.
- *Fix:* Move configuration panels to explorer/sample pages. For real forms, place inputs in
  a form landmark region. For duplicate banners, remove the nesting (item 2) or set appropriate
  roles via the `Page` landmark-info aggregation so only one `banner` is exposed; for a missing
  footer landmark, mark the footer region. Landmark roles are usually application logic — adjust
  them only as far as the sample needs to demonstrate one clean, non-duplicated landmark set.
- *Reference:* WCAG 1.3.1 (landmark/region); otherwise sample-quality.

**18. Keyboard shortcuts real and non-conflicting — [source]** (keyboard; see Section E)
- *Detect:* The page advertises a shortcut (visually or in text) that has no handler, or that
  collides with a browser/OS shortcut (e.g. a fake "Alt+F4"). The missing handler and the
  obvious conflicts are visible in the source.
- *Fix:* Implement the advertised shortcut (handler that prevents default and performs the
  action) and ensure it does not conflict; or remove the claim.
- *Verify:* that the shortcut actually fires and does nothing unexpected is confirmed in a
  browser.
- *Reference:* WCAG 2.1.1 Keyboard; 2.1.4 Character Key Shortcuts.

## E. Keyboard & focus

**19. All content is keyboard-reachable — [runtime]**
- *Detect:* Content a keyboard user cannot reach. *Predict from source:* (1) interactive or
  informative content nested in a non-interactive, non-focusable container; or (2) a **titled
  panel/section of substantive non-interactive content** (e.g. status markers, read-only details)
  with **no focusable entry point** — not `expandable` and holding no focusable control — so a
  keyboard user can't land on it. **Do not flag purely decorative/incidental content** (a banner
  image, separator, caption, short status-badge list) — those need no focus stop; this is only for
  a meaningful section a keyboard user would need to reach.
- *Fix (after the developer confirms):* put every interactive element in the tab order; for a
  non-interactive section that must be reachable, give it a focusable entry point (e.g. make the
  `Panel` `expandable`). The exact remedy depends on the control.
- *Reference:* WCAG 2.1.1 Keyboard.

**20. Focus outline not obscured — [runtime]**
- *Detect:* On focus, the outline is clipped or hidden by overlapping/decorative content or
  by negative offsets. *Predict from source:* the margin-on-content signals in item 4 (margins on
  focusable content, or inconsistent / nested-layout margins that can overlap a neighbour),
  negative offsets, or overlapping absolutely-positioned content are the signals to flag.
- *Fix (after the developer confirms):* remove the overlap; reposition the focusable content so
  the outline stays fully visible — `sapUiContentPadding` on the container, or a smaller margin
  with `z-index` to resolve the overlap (item 4). Do not prescribe a change until the clipping
  is confirmed in a browser.
- *Reference:* WCAG 2.4.7 Focus Visible; 2.4.11 Focus Not Obscured.

## F. Status messages & feedback

Feedback must be **proportionate** — a three-sided rule: real user actions deserve perceivable
feedback (item 21); mere navigation or non-actions must stay silent (item 22); and two mechanisms
must not announce over each other (item 23). "Always add a message" is wrong advice.

**21. Real user actions get perceivable feedback — [source]**
- *Detect:* An action with a real result (e.g. a file selected) with no feedback mechanism
  wired for it in the source.
- *Fix:* Add a perceivable indication of the result **or**, if the scenario cannot show a
  result meaningfully, replace it with one that can (don't leave an action-only stub).
  Present both options and recommend one.
- *Verify:* that the feedback is actually perceivable/announced is confirmed in a browser.
- *Reference:* WCAG 4.1.3 Status Messages.

**22. No feedback on non-actions — [source]**
- *Detect:* An announcement/toast wired to mere navigation, selection highlighting, or other
  non-actions — e.g. a colour-palette control that fires a toast on every swatch pick, where the
  selection is already conveyed, so the toast is just noise.
- *Fix:* Remove the announcement — nothing meaningful happened. (Often a subtraction fix.)
- *Reference:* WCAG 4.1.3.

**23. No colliding announcements — [source]**
- *Detect:* Two announcement mechanisms wired to the same user event — e.g. a settings dialog
  that shows a confirmation message strip at the same moment focus returns to the opener and is
  announced, so the two compete.
- *Fix:* Keep a single clear announcement path; remove or defer the competing one.
- *Verify:* that the two actually talk over each other is confirmed with a screen reader.
- *Reference:* WCAG 4.1.3.

## G. Value state & validation

**24. Error/Warning state has an actionable message — [source]**
- *Detect:* A control in `Error`/`Warning` `ValueState` with a generic or empty
  `valueStateText` ("Invalid Entry").
- *Fix:* Provide a specific, actionable `valueStateText` that tells the user what to do.
- *Reference:* WCAG 3.3.1 Error Identification; 3.3.3 Error Suggestion.

**25. Validation state resets (per instance) — [source]**
- *Detect:* A control is left in a non-`None` `ValueState` with no path back to `None`.
  Enumerate **every** control that is ever placed in an `Error`/`Warning` state — whether set in
  the constructor **or** in a handler — and check the reset path **for each one independently**.
  A reset handler on one control does **not** satisfy this for another. In particular a
  `ValueState` set in the constructor with **no** `change`/`liveChange` handler on that same
  control can never return to `None`: the state is unreachable-to-clear and is always a finding,
  even when a *different* control on the page resets correctly. Do not let one correct handler
  mask a stuck instance.
- *Fix:* Give each value-state control a path back to `None` once its input becomes valid (reset
  in its own change/validation handler); or, if the control only demonstrates a static state
  with no real validation scenario, drop the value state rather than leaving it stuck.
- *Reference:* WCAG 3.3.1; 4.1.3.

**26. Required fields carry a required indicator — [source]**
- *Detect:* A field that validation treats as required but shows no required indicator.
- *Fix:* Mark the field required (so the indicator/asterisk renders) when the scenario's
  validation demands it.
- *Reference:* WCAG 3.3.2; 1.3.1.

## Checks 27–28 — belong to earlier areas

Item 27 belongs to **B. Responsive & reflow** and item 28 to **E. Keyboard & focus**; apply them
as part of those areas. They are listed last, out of area order, only to keep the other items'
numbers stable — reviews and the eval suite cite checklist items by number. The position implies
no ordering; step 2 walks every item regardless.

**27. Text spacing does not truncate or hide content — [runtime]**
- *Detect:* With user text-spacing applied (line-height ≥1.5×, paragraph ≥2×, letter ≥0.12×,
  word ≥0.16× — WCAG 1.4.12), a label or control truncates, clips, or overlaps, and no mechanism
  recovers the hidden text. *Predict from source **only when a concrete constraining signal is
  present**:* an explicit fixed `width`/`height` or `max-width` on the text-bearing control or its
  container, or `wrapping:false` / a control that truncates by default with no room to grow, or an
  over-long caption (item 15) inside such a constrained box. **Do not raise** on text that is free
  to reflow — a label, title, or text with `wrapping:true`, plainly short default text, or a
  control that only sets an initial size the content can grow beyond (e.g. a `TextArea` with
  `growing:true`). Absent a
  concrete clipping signal there is nothing to predict — stay silent; a general "text could be
  long" is not enough.
- *Fix (after the developer confirms):* let text reflow — set `wrapping:true`, remove the fixed
  height/`max-width` that clips, or shorten the caption. Confirm with the text-spacing bookmarklet
  in a browser; no fix applied before confirmation.
- *Reference:* WCAG 1.4.12 Text Spacing.

**28. Actions move focus to their target — [runtime]**
- *Detect:* An action whose **purpose is to take the user to content** — navigate to another
  page/column, scroll to a field, open or reveal a region — completes the visual or scroll change
  but leaves focus where it was, so a keyboard or screen-reader user is not delivered to the
  result. *Predict from source:* a press/navigation/scroll handler that routes, calls a
  `scrollTo*` / `scrollToElement`, or toggles page/column visibility **but contains no
  focus-setting call** (`.focus()`, `focusInput`, focus moved to the target) is the signal.
  This is **distinct from** item 19 (is the content reachable at all?) and item 20 (is the outline
  visible?) — here the content is reachable, but the action does not bring the user to it. Raise
  only on an **actual handler present in the source** that completes the move without a focus call.
  Do **not** flag an action that acts in place (toggle, submit, apply), and do **not** speculate on
  a handler-less / un-wired action stub — if there is no navigate/scroll/reveal handler yet, there
  is nothing to predict. The test is whether a real relocating action omits the focus move.
- *Fix (after the developer confirms):* after the navigate/scroll/reveal, move focus to the
  resulting target — the first interactive element of the revealed view, or the scrolled-to
  field. When a region is *closed* and focus returns to a neighbour, announce the destination, not
  the content just left. The exact target depends on the control; this is not one prescribed
  change.
- *Reference:* WCAG 2.4.3 Focus Order.
