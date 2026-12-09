sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the BlockBase columnLayout sample. It only backs the header "toggle title" action: a
	 * ConfigModel JSON model holds the current subSectionLayout, and toggleTitle flips it between "TitleOnTop"
	 * and "TitleOnLeft". The ObjectPageLayout's subSectionLayout is bound to ConfigModel>/subSectionLayout, so
	 * the whole page re-lays out its subsection titles when the value changes. The columnLayout values are
	 * declarative on the view and need no controller logic.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageBlockBase.controller.ObjectPageBlockBase", {
		onInit: function () {
			this.oJsonConfigModel = new JSONModel({subSectionLayout: "TitleOnTop"});
			this.getView().setModel(this.oJsonConfigModel, "ConfigModel");
			this.isTitleOnTop = true;
		},

		toggleTitle: function () {
			this.isTitleOnTop = !(this.isTitleOnTop);
			this.oJsonConfigModel.setProperty("/subSectionLayout", this.isTitleOnTop ? "TitleOnTop" : "TitleOnLeft");
		}
	});
});
