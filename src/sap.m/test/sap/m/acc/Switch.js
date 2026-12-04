sap.ui.define([
	"sap/m/library",
	"sap/ui/core/library",
	"sap/m/Title",
	"sap/ui/layout/VerticalLayout",
	"sap/m/Switch",
	"sap/m/Label",
	"sap/m/App",
	"sap/m/Page"
], function(mobileLibrary, coreLibrary, Title, VerticalLayout, Switch, Label, App, Page) {
	"use strict";

	// shortcut for sap.ui.core.TitleLevel
	var TitleLevel = coreLibrary.TitleLevel;

	// shortcut for sap.m.SwitchType
	var SwitchType = mobileLibrary.SwitchType;

	function getTitle(sText) {
		return new Title({
			text: sText,
			level: TitleLevel.H2,
			titleStyle: TitleLevel.H5,
			wrapping: true
		}).addStyleClass("sapUiMediumMarginTop");
	}

	var oDefaultType = new VerticalLayout({
		content: [
			getTitle("Default type"),

			new Label({text: "Performance Cookies", wrapping: true, labelFor: "cookiesSwitch1"}),
			new Switch("cookiesSwitch1", { customTextOn: " ", customTextOff: " "}),

			new Label({text: "Strictly Necessary cookies", wrapping: true, labelFor: "cookiesSwitch2"}),
			new Switch("cookiesSwitch2", { customTextOn: " ", customTextOff: " ", enabled: false, state: true })
		]
	}).addStyleClass("sapUiContentPadding");

	var oReadOnlyLayout = new VerticalLayout({
		content: [
			getTitle("Read-only state"),

			new Label({ text: "Auto-save (managed by admin)", wrapping: true, labelFor: "autoSaveSwitch" }),
			new Switch("autoSaveSwitch", { type: SwitchType.AcceptReject, editable: false, state: true }),

			new Label({ text: "Personalized ads (not available in your region)", wrapping: true, labelFor: "adsSwitch" }),
			new Switch("adsSwitch", { type: SwitchType.AcceptReject, editable: false, state: false })
		]
	}).addStyleClass("sapUiContentPadding");

	var oAcceptRejectLayout = new VerticalLayout({
		content: [
			getTitle("AcceptReject type"),

			new Label({ text: "Accept terms and conditions", labelFor: "termsAcceptSwitch", wrapping: true }),
			new Switch("termsAcceptSwitch", { type: SwitchType.AcceptReject }),

			new Label({ text: "Accept privacy policy (locked)", labelFor: "privacyAcceptSwitch", wrapping: true }),
			new Switch("privacyAcceptSwitch", { type: SwitchType.AcceptReject, enabled: false })
		]
	}).addStyleClass("sapUiContentPadding");

	var oApp = new App(),
		oPage = new Page({
			title: "Switch Accessibility Test Page",
			titleLevel: TitleLevel.H1,
			content: [
				oDefaultType,
				oReadOnlyLayout,
				oAcceptRejectLayout
			]
		});

	oApp.addPage(oPage);
	oApp.placeAt("body");
});
