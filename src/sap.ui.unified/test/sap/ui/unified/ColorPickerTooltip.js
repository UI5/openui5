sap.ui.require([
	"sap/m/App",
	"sap/m/Page",
	"sap/m/Panel",
	"sap/m/VBox",
	"sap/m/Text",
	"sap/m/FormattedText",
	"sap/m/MessageToast",
	"sap/ui/unified/ColorPicker",
	"sap/ui/unified/ColorPickerDisplayMode",
	"sap/ui/core/Core"
], async function (App, Page, Panel, VBox, Text, FormattedText, MessageToast,
		ColorPicker, ColorPickerDisplayMode, Core) {
	"use strict";

	await Core.ready();

	// Standalone ColorPicker — verify Hue and Alpha slider handle tooltips
	function buildColorPickerScenario() {
		const oColorPicker = new ColorPicker("cpTooltip", {
			colorString: "blue",
			change: function (oEvent) {
				MessageToast.show("hex: " + oEvent.getParameter("hex"));
			}
		});

		return new Panel({
			headerText: "1. sap.ui.unified.ColorPicker",
			expandable: false,
			width: "40rem",
			content: [
				new Text({
					text: "Hover or focus the Hue or Alpha slider handle to see the enhanced tooltip. The old/new color swatches have no enhanced tooltip."
				}).addStyleClass("sapUiSmallMarginBegin sapUiSmallMarginBottom"),
				new VBox({
					items: [oColorPicker]
				}).addStyleClass("sapUiSmallMarginBegin")
			]
		}).addStyleClass("sapUiResponsiveMargin");
	}

	// ColorPicker in Simplified mode — only Hue slider tooltip should appear, no Alpha tooltip
	function buildColorPickerSimplifiedScenario() {
		const oColorPicker = new ColorPicker("cpTooltipSimplified", {
			colorString: "green",
			displayMode: ColorPickerDisplayMode.Simplified,
			change: function (oEvent) {
				MessageToast.show("hex: " + oEvent.getParameter("hex"));
			}
		});

		return new Panel({
			headerText: "2. sap.ui.unified.ColorPicker — Simplified mode",
			expandable: false,
			width: "40rem",
			content: [
				new Text({
					text: "Simplified mode has no Alpha slider — only the Hue slider tooltip should appear. The alpha invisible tooltip anchor must NOT be in the DOM."
				}).addStyleClass("sapUiSmallMarginBegin sapUiSmallMarginBottom"),
				new VBox({
					items: [oColorPicker]
				}).addStyleClass("sapUiSmallMarginBegin")
			]
		}).addStyleClass("sapUiResponsiveMargin");
	}

	const oIntro = new FormattedText({
		htmlText:
			"Bootstrap runs with <code>data-sap-ui-xx-tooltip=&quot;enhanced&quot;</code>. " +
			"Hover or keyboard-focus the slider handles to see the enhanced tooltip; " +
			"press <kbd>Esc</kbd> to dismiss."
	}).addStyleClass("sapUiResponsiveMargin");

	const oPage = new Page({
		title: "TooltipEnablement — ColorPicker",
		content: [
			oIntro,
			buildColorPickerScenario(),
			buildColorPickerSimplifiedScenario()
		]
	});

	new App({ pages: [oPage] }).placeAt("content");
});
