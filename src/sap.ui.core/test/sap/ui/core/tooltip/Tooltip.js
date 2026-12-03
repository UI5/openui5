sap.ui.require([
	"local/FakeControls",
	"sap/m/Page",
	"sap/m/Panel",
	"sap/m/Text",
	"sap/m/Label",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Popover",
	"sap/m/CheckBox",
	"sap/m/VBox",
	"sap/m/HBox",
	"sap/ui/core/tooltip/Tooltip",
	"sap/m/library",
	"sap/ui/core/library",
	"sap/ui/core/Core"
], async function (FakeControls, Page, Panel, Text, Label, Button, Dialog, Popover, CheckBox, VBox, HBox, Tooltip, mLibrary, coreLibrary, Core) {
	"use strict";

	const { FakeButton, FakeText, FakeLink, PlainButton } = FakeControls;
	const PlacementType = mLibrary.PlacementType;
	const PopoverPlacement = coreLibrary.popover.PopoverPlacement;
	const PopoverHorizontalAlign = coreLibrary.popover.PopoverHorizontalAlign;
	const PopoverVerticalAlign = coreLibrary.popover.PopoverVerticalAlign;
	const LONG_TOOLTIP = "This is a noticeably longer tooltip text used to verify wrapping behavior.";
	const VERY_LONG_TOOLTIP =
		"Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis pharetra hendrerit convallis. " +
		"Mauris quis est metus. Curabitur convallis vel arcu id cursus. Maecenas augue neque, lacinia sed " +
		"pulvinar eu, malesuada sagittis mauris. Praesent malesuada erat vel tortor dictum, non tempor mauris finibus.";

	await Core.ready();

	function label(sText) {
		return new Label({ text: sText, width: "12rem" });
	}

	function panel(sTitle, aContent) {
		return new Panel({ headerText: sTitle, content: aContent }).addStyleClass("sapUiSmallMarginBottom");
	}

	function row(aContent) {
		return new HBox({ items: aContent, alignItems: "Center", wrap: "Wrap" }).addStyleClass("sapUiTinyMarginBottom").setWidth("100%");
	}

	// Groups a label with its control so they stay together, with generous
	// spacing between pairs when several sit in one wrapping row.
	function pair(sLabel, oControl) {
		return new HBox({
			items: [new Label({ text: sLabel }).addStyleClass("sapUiTinyMarginEnd"), oControl],
			alignItems: "Center"
		}).addStyleClass("sapUiMediumMarginEnd sapUiTinyMarginBottom");
	}

	// Drives a sap.ui.core.tooltip.Tooltip directly onto a PlainButton for
	// scenarios that vary placement or delay. Listens on mouseenter/mouseleave
	// and focusin/focusout (desktop) — enough to exercise placement and
	// open-delay behavior of the Tooltip itself.
	function withPlacement(oControl, mSettings) {
		const oTooltip = new Tooltip({
			text: mSettings.text,
			placement: mSettings.placement,
			delay: mSettings.delay !== undefined ? mSettings.delay : 500
		});
		if (mSettings.horizontalAlign) {
			oTooltip.setHorizontalAlign(mSettings.horizontalAlign);
		}
		if (mSettings.verticalAlign) {
			oTooltip.setVerticalAlign(mSettings.verticalAlign);
		}
		oControl.addEventDelegate({
			onAfterRendering: function () {
				const oDomRef = oControl.getDomRef();
				oDomRef.addEventListener("mouseenter", () => oTooltip.openBy(oControl));
				oDomRef.addEventListener("mouseleave", () => oTooltip.close());
				oDomRef.addEventListener("focusin", () => {
					if (oDomRef.matches(":focus-visible")) {
						oTooltip.openBy(oControl);
					}
				});
				oDomRef.addEventListener("focusout", () => oTooltip.close());
			}
		});
		return oControl;
	}

	// --- Default placement (via TooltipEnablement on fake buttons) ---
	const oFirstButton = new FakeButton("defaultBtn", { text: "Default", tooltipText: "Default tooltip" });
	const oDefaultPanel = panel("Text and default placement", [
		row([
			label("Default (Bottom):"),
			oFirstButton,
			new FakeButton({ text: "Short text", tooltipText: "Short" }),
			new FakeButton({ text: "Long text", tooltipText: LONG_TOOLTIP }),
			new FakeButton({ text: "Very long text", tooltipText: VERY_LONG_TOOLTIP })
		])
	]);

	// --- Placement (every PopoverPlacement value) — via Tooltip directly ---
	const oPlacementPanel = panel("Placement", [
		row([
			pair("Top:", withPlacement(new PlainButton({ text: "Top" }), { text: "Top", placement: PopoverPlacement.Top })),
			pair("Bottom:", withPlacement(new PlainButton({ text: "Bottom" }), { text: "Bottom", placement: PopoverPlacement.Bottom })),
			pair("Begin:", withPlacement(new PlainButton("placeLeft", { text: "Begin" }), { text: "Begin", placement: PopoverPlacement.Begin })),
			pair("End:", withPlacement(new PlainButton("placeRight", { text: "End" }), { text: "End", placement: PopoverPlacement.End }))
		]),
		new Label({ text: "Placement combined with cross-axis alignment (hover to open):" }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			pair("Bottom + Begin:", withPlacement(new PlainButton({ text: "Bottom/Begin" }), { text: "Bottom placement, Begin aligned", placement: PopoverPlacement.Bottom, horizontalAlign: PopoverHorizontalAlign.Begin })),
			pair("Bottom + End:", withPlacement(new PlainButton({ text: "Bottom/End" }), { text: "Bottom placement, End aligned", placement: PopoverPlacement.Bottom, horizontalAlign: PopoverHorizontalAlign.End })),
			pair("End + Top:", withPlacement(new PlainButton({ text: "End/Top" }), { text: "End placement, Top aligned", placement: PopoverPlacement.End, verticalAlign: PopoverVerticalAlign.Top })),
			pair("End + Bottom:", withPlacement(new PlainButton({ text: "End/Bottom" }), { text: "End placement, Bottom aligned", placement: PopoverPlacement.End, verticalAlign: PopoverVerticalAlign.Bottom }))
		])
	]);

	// --- Delay ---
	const oDelayPanel = panel("Delay (open delay in ms)", [
		row([
			pair("delay = 0:", withPlacement(new PlainButton("delayImmediate", { text: "Immediate" }), { text: "Opens immediately (delay 0)", delay: 0 })),
			pair("delay = 500 (default):", withPlacement(new PlainButton({ text: "Default" }), { text: "Default 500ms delay", delay: 500 })),
			pair("delay = 1500:", withPlacement(new PlainButton({ text: "Slow" }), { text: "Slow 1500ms delay", delay: 1500 }))
		])
	]);

	// --- Programmatic API: openBy / close ---
	const oAnchor = new PlainButton("apiAnchor", { text: "Anchor" });
	const oApiTooltip = new Tooltip({ text: "Opened programmatically via Tooltip#openBy" });
	const oApiPanel = panel("Programmatic API: openBy / close", [
		row([
			pair("Anchor:", oAnchor),
			new Button("apiOpen", { text: "openBy(anchor)", press: () => oApiTooltip.openBy(oAnchor, 0) }).addStyleClass("sapUiTinyMarginEnd"),
			new Button("apiClose", { text: "close(0)", press: () => oApiTooltip.close(0) })
		])
	]);

	// --- Deterministic open states (for visual testing) ---
	// One tooltip via openBy(anchor, 0) onto a centered anchor; stable IDs (vt*) let the uiveri5 spec target each state.
	const SHORT_TOOLTIP = "Short tooltip";
	const oVtAnchor = new PlainButton("vtAnchor", { text: "Anchor" });
	const oVtTooltip = new Tooltip("vtTooltip", { text: SHORT_TOOLTIP, placement: PopoverPlacement.Top });

	function vtButton(sId, sLabel, sText, sPlacement) {
		return new Button(sId, {
			text: sLabel,
			press: function () {
				oVtTooltip.setText(sText);
				oVtTooltip.setPlacement(sPlacement);
				oVtTooltip.openBy(oVtAnchor, 0);
			}
		}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom");
	}

	const oVtPanel = panel("Deterministic open states (for visual testing)", [
		new Text({ text: "Each button opens the tooltip immediately (delay 0) on the anchor and leaves it open in a single isolated state — suited for screenshot comparison. Placement buttons vary the arrow side; text buttons vary wrapping within the tooltip's max width. The anchor is centered with generous margins so every placement renders without clipping." }).addStyleClass("sapUiTinyMarginBottom"),
		new HBox({
			justifyContent: "Center",
			items: [oVtAnchor]
		}).addStyleClass("sapUiMediumMarginTop sapUiMediumMarginBottom").setWidth("100%"),
		row([
			vtButton("vtTop", "Top", SHORT_TOOLTIP, PopoverPlacement.Top),
			vtButton("vtBottom", "Bottom", SHORT_TOOLTIP, PopoverPlacement.Bottom),
			vtButton("vtLeft", "Left", SHORT_TOOLTIP, PopoverPlacement.Begin),
			vtButton("vtRight", "Right", SHORT_TOOLTIP, PopoverPlacement.End)
		]),
		row([
			vtButton("vtShort", "Short text", SHORT_TOOLTIP, PopoverPlacement.Bottom),
			vtButton("vtLong", "Long text", LONG_TOOLTIP, PopoverPlacement.Bottom),
			vtButton("vtVeryLong", "Very long text", VERY_LONG_TOOLTIP, PopoverPlacement.Bottom),
			new Button("vtClose", { text: "Close", press: () => oVtTooltip.close(0) }).addStyleClass("sapUiTinyMarginBottom")
		])
	]);

	// --- Cross-axis alignment: horizontalAlign / verticalAlign (deterministic, for visual testing) ---
	// A deliberately oversized anchor makes the cross-axis alignment visible: the
	// tooltip is much narrower/shorter than the anchor, so Begin/End/Top/Bottom
	// land on clearly different edges, and Stretch sizes the tooltip to the anchor.
	const oAlignAnchor = new VBox("vtAlignAnchor", {
		width: "22rem",
		height: "8rem",
		justifyContent: "Center",
		alignItems: "Center",
		items: [new Text({ text: "Alignment anchor (22rem x 8rem)" })]
	});
	oAlignAnchor.addEventDelegate({
		onAfterRendering: function () {
			const oStyle = oAlignAnchor.getDomRef().style;
			oStyle.border = "1px dashed currentColor";
			oStyle.borderRadius = "0.25rem";
		}
	});

	const oAlignTooltip = new Tooltip("vtAlignTooltip", { text: SHORT_TOOLTIP });

	function alignButton(sId, sLabel, sPlacement, sHorizontalAlign, sVerticalAlign) {
		return new Button(sId, {
			text: sLabel,
			press: function () {
				oAlignTooltip.setPlacement(sPlacement);
				oAlignTooltip.setHorizontalAlign(sHorizontalAlign);
				oAlignTooltip.setVerticalAlign(sVerticalAlign);
				oAlignTooltip.openBy(oAlignAnchor, 0);
			}
		}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom");
	}

	// --- Focus-outline auto-gap (deterministic, for visual testing) ---
	// Anchors carry a CSS outline (painted outside the border box, ignored by getBoundingClientRect);
	// the tooltip reserves it in the gap so the arrow clears the outline, whether the
	// outline is permanent or painted only on focus.
	const oOutlineTooltip = new Tooltip("vtOutlineTooltip", { text: SHORT_TOOLTIP, placement: PopoverPlacement.Bottom });
	// Permanent 4px outward outline.
	const oOutlineAnchorPermanent = new PlainButton("vtOutlinePermanent", { text: "Permanent outline" });
	// 6px outward outline painted only on focus.
	const oOutlineAnchorFocus = new PlainButton("vtOutlineFocus", { text: "Focus outline" });
	// Outline on a WRAPPER, tooltip anchors to the inner button (mirrors a focusable
	// sap.m.Title: outline on the root, tooltip on the inner text span).
	const oOutlineAnchorInner = new PlainButton("vtOutlineAncestorInner", { text: "Inner (outline on wrapper)" });
	const oOutlineAncestorWrap = new HBox("vtOutlineAncestorWrap", {
		justifyContent: "Center",
		items: [oOutlineAnchorInner]
	});

	// Opens the outline tooltip on an anchor with an explicit placement. When
	// bFocusAnchor is set, the anchor is focused first so a focus-only outline is
	// painted before the tooltip measures and positions against it.
	function outlineButton(sId, sLabel, oAnchor, sPlacement, bFocusAnchor) {
		return new Button(sId, {
			text: sLabel,
			press: function () {
				oOutlineTooltip.close(0);
				if (bFocusAnchor && oAnchor.getDomRef()) {
					oAnchor.getDomRef().focus();
				}
				oOutlineTooltip.setPlacement(sPlacement);
				oOutlineTooltip.openBy(oAnchor, 0);
			}
		}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom");
	}

	const oAlignPanel = panel("Cross-axis alignment: horizontalAlign / verticalAlign (deterministic, for visual testing)", [
		new Text({
			text: "Alignment only applies to the CROSS axis of the resolved placement. " +
				"horizontalAlign drives the Top/Bottom placements, verticalAlign the Begin/End ones — " +
				"the property for the other axis is ignored. Begin/End are locale-relative (mirrored in RTL). " +
				"Stretch pins the near edge and sizes the tooltip to the anchor on that axis."
		}).addStyleClass("sapUiTinyMarginBottom"),
		new HBox({ justifyContent: "Center", items: [oAlignAnchor] }).addStyleClass("sapUiMediumMarginTop sapUiMediumMarginBottom").setWidth("100%"),
		new Label({ text: "horizontalAlign (placement Bottom):" }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			alignButton("vtAlignHCenter", "Center", PopoverPlacement.Bottom, PopoverHorizontalAlign.Center, PopoverVerticalAlign.Center),
			alignButton("vtAlignHBegin", "Begin", PopoverPlacement.Bottom, PopoverHorizontalAlign.Begin, PopoverVerticalAlign.Center),
			alignButton("vtAlignHEnd", "End", PopoverPlacement.Bottom, PopoverHorizontalAlign.End, PopoverVerticalAlign.Center),
			alignButton("vtAlignHStretch", "Stretch", PopoverPlacement.Bottom, PopoverHorizontalAlign.Stretch, PopoverVerticalAlign.Center)
		]),
		new Label({ text: "verticalAlign (placement End):" }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			alignButton("vtAlignVCenter", "Center", PopoverPlacement.End, PopoverHorizontalAlign.Center, PopoverVerticalAlign.Center),
			alignButton("vtAlignVTop", "Top", PopoverPlacement.End, PopoverHorizontalAlign.Center, PopoverVerticalAlign.Top),
			alignButton("vtAlignVBottom", "Bottom", PopoverPlacement.End, PopoverHorizontalAlign.Center, PopoverVerticalAlign.Bottom),
			alignButton("vtAlignVStretch", "Stretch", PopoverPlacement.End, PopoverHorizontalAlign.Center, PopoverVerticalAlign.Stretch)
		]),
		new Label({ text: "Long text (alignment with a wrapping tooltip):" }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			new Button("vtAlignLongText", {
				text: "Use long text",
				press: () => oAlignTooltip.setText(LONG_TOOLTIP)
			}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom"),
			new Button("vtAlignShortText", {
				text: "Use short text",
				press: () => oAlignTooltip.setText(SHORT_TOOLTIP)
			}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom"),
			new Button("vtAlignClose", { text: "Close", press: () => oAlignTooltip.close(0) }).addStyleClass("sapUiTinyMarginBottom")
		])
	]);

	// --- Edge-aligned wrapping: very long text with no room on the aligned side ---
	// The anchors sit at the very start / end of the page, so an edge-pinned
	// alignment has almost no room towards the direction it grows into. The
	// tooltip must wrap within that remaining space instead of overflowing the
	// viewport or being pulled back (which would silently break the alignment).
	const oWrapEndAnchor = new PlainButton("vtWrapEndAnchor", { text: "Anchor at page end" });
	const oWrapStartAnchor = new PlainButton("vtWrapStartAnchor", { text: "Anchor at page start" });
	const oWrapTooltip = new Tooltip("vtWrapTooltip", { text: VERY_LONG_TOOLTIP, placement: PopoverPlacement.Bottom });

	function wrapButton(sId, sLabel, oAnchor, sHorizontalAlign) {
		return new Button(sId, {
			text: sLabel,
			press: function () {
				oWrapTooltip.setPlacement(PopoverPlacement.Bottom);
				oWrapTooltip.setHorizontalAlign(sHorizontalAlign);
				oWrapTooltip.openBy(oAnchor, 0);
			}
		}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom");
	}

	const oWrapPanel = panel("Edge-aligned wrapping: very long text with no room on the aligned side", [
		new Text({
			text: "The anchors below are pushed to the page start / end. Begin alignment pins the tooltip's start edge to the anchor's start edge and grows towards the end — on the end-anchored button there is barely any room left there, so the long text has to wrap into it. End alignment is the mirror case on the start-anchored button. In both cases the tooltip must stay docked to the aligned edge and must not overflow the viewport."
		}).addStyleClass("sapUiTinyMarginBottom"),
		new HBox({ justifyContent: "End", items: [oWrapEndAnchor] }).addStyleClass("sapUiSmallMarginBottom").setWidth("100%"),
		new HBox({ justifyContent: "Start", items: [oWrapStartAnchor] }).addStyleClass("sapUiSmallMarginBottom").setWidth("100%"),
		row([
			wrapButton("vtWrapBegin", "End anchor + Begin (flips)", oWrapEndAnchor, PopoverHorizontalAlign.Begin),
			wrapButton("vtWrapEnd", "Start anchor + End (flips)", oWrapStartAnchor, PopoverHorizontalAlign.End),
			wrapButton("vtWrapCenter", "End anchor + Center (reference)", oWrapEndAnchor, PopoverHorizontalAlign.Center),
			new Button("vtWrapClose", { text: "Close", press: () => oWrapTooltip.close(0) }).addStyleClass("sapUiTinyMarginBottom")
		])
	]);

	// One row of Top/Bottom/Begin/End open buttons for one outlined anchor.
	function outlineDirectionRow(sIdPrefix, sAnchorLabel, oAnchor, bFocusAnchor) {
		return row([
			outlineButton(sIdPrefix + "Top", sAnchorLabel + " Top", oAnchor, PopoverPlacement.Top, bFocusAnchor),
			outlineButton(sIdPrefix + "Bottom", sAnchorLabel + " Bottom", oAnchor, PopoverPlacement.Bottom, bFocusAnchor),
			outlineButton(sIdPrefix + "Begin", sAnchorLabel + " Begin", oAnchor, PopoverPlacement.Begin, bFocusAnchor),
			outlineButton(sIdPrefix + "End", sAnchorLabel + " End", oAnchor, PopoverPlacement.End, bFocusAnchor)
		]);
	}

	const oOutlinePanel = panel("Focus-outline auto-gap (deterministic, for visual testing)", [
		new Text({ text: "The anchors carry a visible CSS outline sticking outward from the border box. A CSS outline is painted outside the border box and is ignored by getBoundingClientRect, so the tooltip must measure it and widen its opener gap accordingly — the arrow clears the outline instead of overlapping it. The permanent anchor always shows a 4px outline; the focus anchor shows a 6px outline (with a 2px offset) only while focused. Open a tooltip on each anchor in every direction (Top, Bottom, Begin, End) and check the arrow clears the outline on every side." }).addStyleClass("sapUiTinyMarginBottom"),
		new HBox({
			justifyContent: "Center",
			items: [oOutlineAnchorPermanent.addStyleClass("sapUiMediumMarginEnd"), oOutlineAnchorFocus]
		}).addStyleClass("sapUiMediumMarginTop sapUiMediumMarginBottom").setWidth("100%"),
		new Text({ text: "Permanent outline (4px, always visible):" }).addStyleClass("sapUiTinyMarginBottom"),
		outlineDirectionRow("vtOutlineShowPermanent", "Permanent", oOutlineAnchorPermanent, false),
		new Text({ text: "Focus outline (6px, painted on focus only):" }).addStyleClass("sapUiTinyMarginTop sapUiTinyMarginBottom"),
		outlineDirectionRow("vtOutlineShowFocus", "Focus", oOutlineAnchorFocus, true),
		new Text({ text: "Outline on wrapper (tooltip anchors to inner element):" }).addStyleClass("sapUiTinyMarginTop sapUiTinyMarginBottom"),
		oOutlineAncestorWrap.addStyleClass("sapUiTinyMarginBottom"),
		outlineDirectionRow("vtOutlineShowAncestor", "Ancestor", oOutlineAnchorInner, false),
		row([
			new Button("vtOutlineClose", { text: "Close", press: () => oOutlineTooltip.close(0) }).addStyleClass("sapUiTinyMarginBottom")
		])
	]);

	// --- Auto-flip near viewport edges (deterministic, for visual testing) ---
	// Edge-pinned anchors force a placement toward the edge so the tooltip flips;
	// hidden by default (vtFlipShow) to avoid leaking into other screenshots.
	const oFlipTooltip = new Tooltip("vtFlipTooltip", { text: SHORT_TOOLTIP });

	function flipAnchor(sId, sText, mPos) {
		const oBtn = new PlainButton(sId, { text: sText });
		oBtn.addEventDelegate({
			onAfterRendering: function () {
				const oStyle = oBtn.getDomRef().style;
				oStyle.position = "fixed";
				oStyle.zIndex = "100";
				Object.assign(oStyle, mPos);
			}
		});
		return oBtn;
	}

	const oFlipTopAnchor = flipAnchor("vtFlipTopAnchor", "Top edge", { top: "0.5rem", left: "45%" });
	const oFlipBottomAnchor = flipAnchor("vtFlipBottomAnchor", "Bottom edge", { bottom: "0.5rem", left: "45%" });
	const oFlipLeftAnchor = flipAnchor("vtFlipLeftAnchor", "Left edge", { top: "45%", left: "0.5rem" });
	const oFlipRightAnchor = flipAnchor("vtFlipRightAnchor", "Right edge", { top: "45%", right: "0.5rem" });

	const oFlipContainer = new HBox("vtFlipContainer", {
		items: [oFlipTopAnchor, oFlipBottomAnchor, oFlipLeftAnchor, oFlipRightAnchor],
		visible: false
	});
	const oFlipToggle = new CheckBox("vtFlipShow", {
		text: "Show viewport-edge anchors",
		select: (oEvent) => oFlipContainer.setVisible(oEvent.getParameter("selected"))
	});

	function flipButton(sId, sLabel, oAnchor, sPlacement) {
		return new Button(sId, {
			text: sLabel,
			press: function () {
				oFlipTooltip.setPlacement(sPlacement);
				oFlipTooltip.openBy(oAnchor, 0);
			}
		}).addStyleClass("sapUiTinyMarginEnd sapUiTinyMarginBottom");
	}

	const oFlipPanel = panel("Auto-flip near viewport edges (deterministic, for visual testing)", [
		new Text({ text: "Tick the checkbox to reveal the fixed-position anchors in the viewport edges, then use a flip button. Each button opens the tooltip immediately with a strict placement toward the nearby edge; with no room on that side, the tooltip flips to the opposite side instead of being clipped." }).addStyleClass("sapUiTinyMarginBottom"),
		oFlipToggle,
		row([
			flipButton("vtFlipTop", "Top → flips down", oFlipTopAnchor, PopoverPlacement.Top),
			flipButton("vtFlipBottom", "Bottom → flips up", oFlipBottomAnchor, PopoverPlacement.Bottom),
			flipButton("vtFlipLeft", "Left → flips right", oFlipLeftAnchor, PopoverPlacement.Begin),
			flipButton("vtFlipRight", "Right → flips left", oFlipRightAnchor, PopoverPlacement.End),
			new Button("vtFlipClose", { text: "Close", press: () => oFlipTooltip.close(0) }).addStyleClass("sapUiTinyMarginBottom")
		]),
		oFlipContainer
	]);

	// --- Tooltip above a modal Dialog (deterministic, for visual testing) ---
	// Opens a modal Dialog, then a tooltip on an anchor inside it; the tooltip's Popover must layer ABOVE the dialog's block layer.
	let oVtDialog;
	const oDialogTooltip = new Tooltip("vtDialogTooltip", { text: SHORT_TOOLTIP, placement: PopoverPlacement.Bottom });
	const oVtDialogAnchor = new PlainButton("vtDialogAnchor", { text: "Anchor in dialog" });
	const oVtDialogShowBtn = new Button("vtDialogShow", {
		text: "Show tooltip",
		press: () => oDialogTooltip.openBy(oVtDialogAnchor, 0)
	});
	const oDialogPanel = panel("Tooltip above a modal Dialog (deterministic, for visual testing)", [
		new Text({ text: "Open the modal dialog, then use its \"Show tooltip\" button. The tooltip must render above the dialog and its modal block layer." }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			new Button("vtDialogOpen", {
				text: "Open Dialog",
				press: function () {
					if (!oVtDialog) {
						oVtDialog = new Dialog("vtDialog", {
							title: "Tooltip above this Dialog",
							contentWidth: "22rem",
							content: new VBox({
								items: [
									new Text({ text: "Click \"Show tooltip\" to open a tooltip on the anchor below — it should appear above this dialog." }).addStyleClass("sapUiSmallMarginBottom"),
									new HBox({ justifyContent: "Center", items: [oVtDialogAnchor] }).addStyleClass("sapUiSmallMarginTop sapUiSmallMarginBottom").setWidth("100%"),
									oVtDialogShowBtn
								]
							}).addStyleClass("sapUiSmallMargin"),
							endButton: new Button("vtDialogClose", { text: "Close", press: () => oVtDialog.close() })
						});
					}
					oVtDialog.open();
				}
			})
		])
	]);

	// --- Text with tooltip (non-focusable) ---
	const oTextPanel = panel("Text with tooltip (no focus, no extended tab chain)", [
		new Text({ text: "The phrase below is a non-focusable fake text with a tooltip. On desktop, hover it; on mobile, long-press it." }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			label("Non-focusable text:"),
			new FakeText("textPlain", { text: "highlighted phrase for testing", tooltipText: "Tooltip on plain (non-focusable) text" })
		])
	]);

	// --- Focusable text with tooltip ---
	const oFocusTextPanel = panel("Focusable text with tooltip (isolated)", [
		new Text({ text: "The phrase below is focusable (tabindex=0). Tab to focus, hover, or long-press to open the tooltip." }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			label("Focusable text:"),
			new FakeText("textFocusable", { text: "focusable phrase for testing", tooltipText: "Tooltip on focusable text (Tab to focus, hover, or long-press)", focusable: true })
		])
	]);

	// --- Right-click on selected text ---
	const oRClickPanel = panel("Right-click on selected text (should NOT clear selection)", [
		new Text({ text: "Select text on the page, then right-click on the text below. The native context menu should appear and the selection should remain intact." }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			label("Right-click on text:"),
			new FakeText({ text: "Selectable text with a tooltip", tooltipText: "Tooltip on selectable text — should not open while text is selected", focusable: true })
		])
	]);

	// --- Links ---
	const oLinksPanel = panel("Links - mobile long-press behavior", [
		new Text({ text: "On desktop, hover/keyboard-focus the links to see the tooltip. On touch-only devices the tooltip is disabled for links so the native context menu remains available." }).addStyleClass("sapUiTinyMarginBottom"),
		row([
			label("Link with tooltip:"),
			new FakeLink("linkSap", { text: "SAP", href: "https://sap.com", tooltipText: "Tooltip on a link (desktop only, disabled for touch-only devices)" }),
			label("Long text on link:"),
			new FakeLink({ text: "SAP (long tooltip)", href: "https://sap.com", tooltipText: LONG_TOOLTIP })
		])
	]);

	// --- Tooltip host inside Dialog / Popover / nested ---
	function containerContent(sContext) {
		return [
			new FakeButton({ text: "Button in " + sContext, tooltipText: "Tooltip on a button in the " + sContext }).addStyleClass("sapUiSmallMarginBottom"),
			new FakeText({ text: "Focusable text in " + sContext, tooltipText: "Tooltip on focusable text in the " + sContext, focusable: true }).addStyleClass("sapUiSmallMarginBottom"),
			new FakeLink({ text: "Link in " + sContext, href: "https://sap.com", tooltipText: "Tooltip on a link in the " + sContext })
		];
	}

	let oDialog;
	let oPopover;
	let oNestedDialog;
	let oNestedPopover;

	// A tooltip opened on an anchor inside a Popover / nested Popover, to verify it layers ABOVE the container.
	const oContainerTooltip = new Tooltip("ctTooltip", { text: SHORT_TOOLTIP, placement: PopoverPlacement.Bottom });

	const oOpenDialogBtn = new Button("ctOpenDialog", {
		text: "Open Dialog",
		press: function () {
			if (!oDialog) {
				oDialog = new Dialog("ctDialog", {
					title: "Tooltip hosts inside a Dialog",
					contentWidth: "24rem",
					content: new VBox({ items: containerContent("Dialog") }).addStyleClass("sapUiSmallMargin"),
					endButton: new Button("ctDialogClose", { text: "Close", press: () => oDialog.close() })
				});
			}
			oDialog.open();
		}
	});

	const oOpenPopoverBtn = new Button("ctOpenPopover", {
		text: "Open Popover",
		press: function () {
			if (!oPopover) {
				const oPopoverAnchor = new PlainButton("ctPopoverAnchor", { text: "Anchor in popover" });
				oPopover = new Popover("ctPopover", {
					title: "Tooltip hosts inside a Popover",
					placement: PlacementType.PreferredTopOrFlip,
					content: new VBox({
						items: [
							...containerContent("Popover"),
							new HBox({ justifyContent: "Center", items: [oPopoverAnchor] }).addStyleClass("sapUiSmallMarginTop sapUiSmallMarginBottom").setWidth("100%"),
							new Button("ctPopoverShow", { text: "Show tooltip", press: () => oContainerTooltip.openBy(oPopoverAnchor, 0) })
						]
					}).addStyleClass("sapUiSmallMargin")
				});
			}
			oPopover.openBy(oOpenPopoverBtn);
		}
	});

	const oOpenNestedBtn = new Button("ctOpenNested", {
		text: "Open Popover-in-Dialog",
		press: function () {
			if (!oNestedDialog) {
				const oOpenInnerPopoverBtn = new Button("ctNestedInnerOpen", {
					text: "Open Popover inside this Dialog",
					press: function () {
						if (!oNestedPopover) {
							const oNestedAnchor = new PlainButton("ctNestedAnchor", { text: "Anchor in nested popover" });
							oNestedPopover = new Popover("ctNestedPopover", {
								title: "Popover nested in a Dialog",
								placement: PlacementType.PreferredTopOrFlip,
								content: new VBox({
									items: [
										...containerContent("nested Popover"),
										new HBox({ justifyContent: "Center", items: [oNestedAnchor] }).addStyleClass("sapUiSmallMarginTop sapUiSmallMarginBottom").setWidth("100%"),
										new Button("ctNestedShow", { text: "Show tooltip", press: () => oContainerTooltip.openBy(oNestedAnchor, 0) })
									]
								}).addStyleClass("sapUiSmallMargin")
							});
						}
						oNestedPopover.openBy(oOpenInnerPopoverBtn);
					}
				});
				oNestedDialog = new Dialog("ctNestedDialog", {
					title: "Dialog hosting a nested Popover",
					contentWidth: "26rem",
					content: new VBox({
						items: [
							new Text({ text: "This dialog contains tooltip hosts, plus a button that opens a Popover nested inside the dialog — also with tooltip hosts." }).addStyleClass("sapUiTinyMarginBottom"),
							...containerContent("Dialog"),
							oOpenInnerPopoverBtn
						]
					}).addStyleClass("sapUiSmallMargin"),
					endButton: new Button("ctNestedClose", { text: "Close", press: () => oNestedDialog.close() })
				});
			}
			oNestedDialog.open();
		}
	});

	const oContainersPanel = panel("Tooltip host inside Dialog / Popover / nested Popover-in-Dialog", [
		row([oOpenDialogBtn.addStyleClass("sapUiTinyMarginEnd"), oOpenPopoverBtn.addStyleClass("sapUiTinyMarginEnd"), oOpenNestedBtn])
	]);

	// --- Viewport corners (auto-flip placement) ---
	const oCornerTL = withPlacement(new PlainButton("cornerTL", { text: "Top-Left (Top)" }), { text: "Tooltip flips to bottom because there is no space above", placement: PopoverPlacement.Top });
	const oCornerTR = withPlacement(new PlainButton("cornerTR", { text: "Top-Right (End)" }), { text: "Tooltip flips to begin because there is no space on the end", placement: PopoverPlacement.End });
	const oCornerBL = withPlacement(new PlainButton("cornerBL", { text: "Bottom-Left (Begin)" }), { text: "Tooltip flips to end because there is no space on the begin", placement: PopoverPlacement.Begin });
	const oCornerBR = withPlacement(new PlainButton("cornerBR", { text: "Bottom-Right (Bottom)" }), { text: "Tooltip flips to top because there is no space below", placement: PopoverPlacement.Bottom });

	function placeCorner(oControl, sPos) {
		oControl.addEventDelegate({
			onAfterRendering: function () {
				const oStyle = oControl.getDomRef().style;
				oStyle.position = "fixed";
				oStyle.zIndex = "100";
				Object.assign(oStyle, sPos);
			}
		});
		return oControl;
	}
	placeCorner(oCornerTL, { top: "3rem", left: "0.5rem" });
	placeCorner(oCornerTR, { top: "3rem", right: "0.5rem" });
	placeCorner(oCornerBL, { bottom: "0.5rem", left: "0.5rem" });
	placeCorner(oCornerBR, { bottom: "0.5rem", right: "0.5rem" });

	const oCornerContainer = new HBox("cornerContainer", { items: [oCornerTL, oCornerTR, oCornerBL, oCornerBR], visible: false });
	const oCornerToggle = new CheckBox("cornerShow", {
		text: "Show viewport-corner buttons",
		select: function (oEvent) {
			oCornerContainer.setVisible(oEvent.getParameter("selected"));
		}
	});
	const oCornerPanel = panel("Viewport edges (auto-flip placement)", [
		new Text({ text: "The fixed-position buttons in each viewport corner use a placement that prefers off-screen. The tooltip should flip to the opposite side instead of being clipped." }).addStyleClass("sapUiTinyMarginBottom"),
		oCornerToggle,
		oCornerContainer
	]);

	new Page({
		title: "sap.ui.core.tooltip.Tooltip - showcase",
		content: [
			new VBox({
				items: [
					new Text("pageIntro", { text: "Hover or keyboard-focus the fake controls to see the tooltip. Press Esc to dismiss." }).addStyleClass("sapUiSmallMarginBottom"),
					oDefaultPanel,
					oPlacementPanel,
					oDelayPanel,
					oApiPanel,
					oVtPanel,
					oAlignPanel,
					oWrapPanel,
					oOutlinePanel,
					oFlipPanel,
					oDialogPanel,
					oTextPanel,
					oFocusTextPanel,
					oRClickPanel,
					oLinksPanel,
					oContainersPanel,
					oCornerPanel
				]
			}).addStyleClass("sapUiContentPadding")
		]
	}).placeAt("content");

	// Focus the first button on load (regular browser behaviour) to verify the
	// tooltip does NOT open on the initial page-load focus.
	oFirstButton.addEventDelegate({
		onAfterRendering: function () {
			this.focus();
		}
	}, oFirstButton);
});
