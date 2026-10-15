sap.ui.define([
	"sap/m/App",
	"sap/m/MessagePage",
	"sap/m/Page",
	"sap/m/PageAccessibleLandmarkInfo",
	"sap/ui/core/library"
], function(App, MessagePage, Page, PageAccessibleLandmarkInfo, coreLibrary) {
	"use strict";

	const TitleLevel = coreLibrary.TitleLevel;

	var oApp = new App("myApp"),
		oMessagePage = new MessagePage({
			showHeader: false
		});

	var oPage = new Page({
		title: "MessagePage Accessibility Test Page",
		titleLevel: TitleLevel.H1,
		landmarkInfo: new PageAccessibleLandmarkInfo({
			rootRole: "None",
			contentRole: "Main",
			headerRole: "Region",
			headerLabel: "MessagePage Accessibility Test Page Header"
		}),
		content: [oMessagePage]
	});

	oApp.addPage(oPage);
	oApp.placeAt('content');
});
