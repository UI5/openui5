sap.ui.require([
	"sap/m/App",
	"sap/m/Page",
	"sap/m/Panel",
	"sap/m/VBox",
	"sap/m/ColorPalette",
	"sap/m/ColorPalettePopover",
	"sap/m/CheckBox",
	"sap/m/Text",
	"sap/m/FormattedText",
	"sap/m/MessageToast",
	"sap/m/Button",
	"sap/ui/core/Core"
], async function (App, Page, Panel, VBox, ColorPalette, ColorPalettePopover,
		CheckBox, Text, FormattedText, MessageToast, Button, Core) {
	"use strict";

	await Core.ready();

	function handleColorSelect(oEvent) {
		MessageToast.show(
			"value: " + oEvent.getParameter("value") +
			",  defaultAction: " + oEvent.getParameter("defaultAction")
		);
	}

	// ColorPalette with all sections enabled, toggleable via CheckBoxes
	function buildPaletteScenario() {
		const oColorPalette = new ColorPalette({
			id: "cpFull",
			colorSelect: handleColorSelect
		});
		oColorPalette._setDefaultColor("gold");
		oColorPalette._setShowDefaultColorButton(true);
		oColorPalette._setShowMoreColorsButton(true);
		oColorPalette._setShowRecentColorsSection(true);

		const oDefaultColorCheckBox = new CheckBox({
			text: "Default Color button",
			selected: true,
			select: function (oEvent) {
				const bSelected = oEvent.getParameter("selected");
				oColorPalette._setDefaultColor(bSelected ? "gold" : null);
				oColorPalette._setShowDefaultColorButton(bSelected);
				oColorPalette.invalidate();
			}
		});

		const oMoreColorsCheckBox = new CheckBox({
			text: "More Colors button",
			selected: true,
			select: function (oEvent) {
				oColorPalette._setShowMoreColorsButton(oEvent.getParameter("selected"));
				oColorPalette.invalidate();
			}
		});

		const oRecentColorsCheckBox = new CheckBox({
			text: "Recent Colors section",
			selected: true,
			select: function (oEvent) {
				oColorPalette._setShowRecentColorsSection(oEvent.getParameter("selected"));
				oColorPalette.invalidate();
			}
		});

		return new Panel({
			headerText: "1. sap.m.ColorPalette",
			expandable: false,
			width: "30rem",
			content: [
				new Text({
					text: "Hover or focus a color swatch to see the enhanced tooltip. Toggle sections to verify each combination."
				}).addStyleClass("sapUiSmallMarginBegin sapUiSmallMarginBottom"),
				new VBox({
					items: [
						oColorPalette,
						new VBox({
							alignItems: "Start",
							items: [oDefaultColorCheckBox, oMoreColorsCheckBox, oRecentColorsCheckBox]
						}).addStyleClass("sapUiSmallMarginTop")
					]
				}).addStyleClass("sapUiSmallMarginBegin")
			]
		}).addStyleClass("sapUiResponsiveMargin");
	}

	// ColorPalettePopover — verify tooltip works inside a popover
	function buildPopoverScenario() {
		const oColorPalettePopover = new ColorPalettePopover("cpPopTooltip", {
			defaultColor: "red",
			showDefaultColorButton: true,
			showMoreColorsButton: true,
			showRecentColorsSection: true,
			colorSelect: handleColorSelect
		});

		const oOpenButton = new Button({
			text: "Open ColorPalettePopover",
			press: function () {
				oColorPalettePopover.openBy(this);
			}
		});

		return new Panel({
			headerText: "2. sap.m.ColorPalettePopover",
			expandable: false,
			width: "30rem",
			content: [
				new Text({
					text: "Open the popover and hover or focus a color swatch to verify the enhanced tooltip works inside a popover."
				}).addStyleClass("sapUiSmallMarginBegin sapUiSmallMarginBottom"),
				new VBox({
					items: [oOpenButton]
				}).addStyleClass("sapUiSmallMarginBegin")
			]
		}).addStyleClass("sapUiResponsiveMargin");
	}

	const oIntro = new FormattedText({
		htmlText:
			"Bootstrap runs with <code>data-sap-ui-xx-tooltip=&quot;enhanced&quot;</code>. " +
			"Hover or keyboard-focus the highlighted elements to see the enhanced tooltip; " +
			"press <kbd>Esc</kbd> to dismiss."
	}).addStyleClass("sapUiResponsiveMargin");

	const oPage = new Page({
		title: "TooltipEnablement — ColorPalette",
		content: [
			oIntro,
			buildPaletteScenario(),
			buildPopoverScenario()
		]
	});

	new App({ pages: [oPage] }).placeAt("content");
});
