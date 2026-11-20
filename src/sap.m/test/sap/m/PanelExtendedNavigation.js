sap.ui.define([
	"sap/ui/core/ControlBehavior",
	"sap/ui/core/HTML",
	"sap/m/App",
	"sap/m/Button",
	"sap/m/Link",
	"sap/m/MessageToast",
	"sap/m/Page",
	"sap/m/Panel",
	"sap/m/Text",
	"sap/m/Title",
	"sap/m/Toolbar",
	"sap/m/ToolbarSpacer",
	"sap/m/ToggleButton"
], function (
	ControlBehavior,
	HTML,
	App,
	Button,
	Link,
	MessageToast,
	Page,
	Panel,
	Text,
	Title,
	Toolbar,
	ToolbarSpacer,
	ToggleButton
) {
	"use strict";

	// A long header text that truncates inside the constrained panel width, so the
	// Extended Keyboard Navigation title tab stop + truncation tooltip are exercised.
	var LONG_TITLE = "Panel Header With Very Long Long Long Long Long Long Text";

	// The panels are placed in a fixed-width column so their header titles actually
	// truncate (truncation is what makes the title focusable under EKN).
	var PANEL_WIDTH = "28rem";

	// A non-focusable visual separator (spacing + a horizontal line) placed
	// between the panels so each one is clearly set apart.
	function createSeparator(sId) {
		return new HTML(sId, {
			content: "<div style=\"margin:1.5rem 0;border-top:0.0625rem solid var(--sapGroup_TitleBorderColor,#d9d9d9);\"></div>"
		});
	}

	// The content for every panel: a line of text and a link.
	function createContent(sPrefix, sText) {
		return [
			new Text(sPrefix + "-text", { text: sText }).addStyleClass("sapUiTinyMarginBottom"),
			new Link(sPrefix + "-link", {
				text: "Learn more about sap.m.Panel",
				href: "https://sdk.openui5.org/api/sap.m.Panel",
				target: "_blank"
			})
		];
	}

	// Builds a header toolbar for the toolbar-based panels. When bActive is true
	// the whole toolbar becomes one pressable tab stop that fires a press event.
	function createHeaderToolbar(sPrefix, sTitle, bActive) {
		var oToolbar = new Toolbar({
			design: "Transparent",
			active: bActive,
			content: [
				new Title({ text: sTitle }),
				new ToolbarSpacer(),
				new Button(sPrefix + "-btn", {
					icon: "sap-icon://action-settings",
					tooltip: "Settings",
					press: function () {
						MessageToast.show("Settings pressed");
					}
				})
			]
		});

		if (bActive) {
			oToolbar.attachPress(function () {
				MessageToast.show(sTitle + " toolbar pressed");
			});
		}

		return oToolbar;
	}

	// -------------------------------------------------------------------------
	// Scenario 1 - NON-COLLAPSIBLE panel (Figma: "Non-Collapsible Panel")
	// The truncated title is the first and only focusable element in the header.
	// -------------------------------------------------------------------------
	var oScenario1 = new Panel("panelScenario1", {
		width: PANEL_WIDTH,
		headerText: LONG_TITLE,
		content: createContent("scenario1", "Scenario 1 - non-collapsible panel with a truncated title.")
	});

	// -------------------------------------------------------------------------
	// Scenario 2 - COLLAPSIBLE panel, one interactive header area
	// (Figma: "Collapsible Panel (One Interactive Header Area)")
	// The expand/collapse header is the first tab stop, the truncated title is next.
	// -------------------------------------------------------------------------
	var oScenario2 = new Panel("panelScenario2", {
		width: PANEL_WIDTH,
		expandable: true,
		expanded: true,
		headerText: LONG_TITLE,
		content: createContent("scenario2", "Scenario 2 - collapsible panel with one interactive header area and a truncated title.")
	});

	// -------------------------------------------------------------------------
	// Scenario 3 - COLLAPSIBLE panel, custom header toolbar, Active: FALSE
	// (Figma: "Collapsible Panel (Custom Header Toolbar - Active: False)")
	// Expand/Collapse button first, then the truncated title (2nd in the tab chain),
	// then the interactive toolbar items.
	// -------------------------------------------------------------------------
	var oScenario3 = new Panel("panelScenario3", {
		width: PANEL_WIDTH,
		expandable: true,
		expanded: true,
		headerToolbar: createHeaderToolbar("scenario3", LONG_TITLE, false),
		content: createContent("scenario3", "Scenario 3 - collapsible panel with a custom non-active header toolbar and a truncated title.")
	});

	// -------------------------------------------------------------------------
	// Scenario 4 - COLLAPSIBLE panel, custom header toolbar, Active: TRUE
	// (Figma: "Collapsible Panel (Custom Header Toolbar - Active: True)")
	// Expand/Collapse button first, then the pressable toolbar, then the truncated
	// title (3rd in the tab chain).
	// -------------------------------------------------------------------------
	var oScenario4 = new Panel("panelScenario4", {
		width: PANEL_WIDTH,
		expandable: true,
		expanded: true,
		headerToolbar: createHeaderToolbar("scenario4", LONG_TITLE, true),
		content: createContent("scenario4", "Scenario 4 - collapsible panel with a custom active header toolbar and a truncated title.")
	});

	// -------------------------------------------------------------------------
	// Baseline - short, non-truncated title. The title stays OUT of the tab chain
	// even with EKN on, because there is nothing extra to reveal.
	// -------------------------------------------------------------------------
	var oBaseline = new Panel("panelBaseline", {
		width: PANEL_WIDTH,
		expandable: true,
		expanded: true,
		headerText: "Short title",
		content: createContent("baseline", "Baseline - a short, non-truncated title is never focusable, EKN on or off.")
	});

	// -------------------------------------------------------------------------
	// Resize probe - FULL-WIDTH panel whose long title fits (not truncated) at a
	// wide viewport. Narrow the browser window until the title truncates, WITHOUT
	// re-rendering the panel, to check whether the title becomes focusable on a
	// pure resize (the ResizeHandler case).
	// -------------------------------------------------------------------------
	var oResizeProbe = new Panel("panelResizeProbe", {
		expandable: true,
		expanded: true,
		headerText: LONG_TITLE,
		content: createContent("resize", "Resize probe - full-width panel. Narrow the window until this title truncates, then TAB to check if it is focusable.")
	});

	var oExtNavToggle = new ToggleButton("extNavToggle", {
		text: "Extended Keyboard Navigation: " + (ControlBehavior.isExtendedKeyboardNavigationEnabled() ? "On" : "Off"),
		pressed: ControlBehavior.isExtendedKeyboardNavigationEnabled(),
		press: function (oEvent) {
			var bPressed = oEvent.getParameter("pressed");
			ControlBehavior.setExtendedKeyboardNavigationEnabled(bPressed);
			this.setText("Extended Keyboard Navigation: " + (bPressed ? "On" : "Off"));
			MessageToast.show("Extended Keyboard Navigation " + (bPressed ? "enabled" : "disabled") +
				" - a truncated header title is now " + (bPressed ? "part of" : "removed from") + " the tab chain.");
		}
	});

	var oPage = new Page("page", {
		title: "Panel Title - Extended Keyboard Navigation",
		headerContent: [
			oExtNavToggle
		],
		content: [
			new Text({
				text: "Toggle Extended Keyboard Navigation in the header, then TAB / SHIFT+TAB through the page. " +
					"A header title becomes a tab stop (with a tooltip showing the full text) only when it is truncated. " +
					"You can also toggle the mode globally with Shift+Alt+F6."
			}).addStyleClass("sapUiSmallMargin"),

			oScenario1,
			createSeparator("separator-1"),
			oScenario2,
			createSeparator("separator-2"),
			oScenario3,
			createSeparator("separator-3"),
			oScenario4,
			createSeparator("separator-4"),
			oBaseline,
			createSeparator("separator-5"),
			oResizeProbe
		]
	}).addStyleClass("sapUiContentPadding");

	var oApp = new App("myApp", {
		initialPage: "page"
	});

	oApp.addPage(oPage);
	oApp.placeAt("body");
});
