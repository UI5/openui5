sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
	"use strict";

	/*
	 * Controller for the section-importance sample. It only holds view state: a JSON model ("view") with a
	 * boolean showOnlyHigh, two-way bound to both the header ToggleButton (pressed) and the ObjectPageLayout
	 * showOnlyHighImportance property. Flipping the toggle therefore hides/shows the Medium and Low importance
	 * sections at runtime. Importance itself is declarative on each ObjectPageSection in the view.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageSectionImportance.controller.ObjectPageSectionImportance", {
		onInit: function () {
			this.getView().setModel(new JSONModel({ showOnlyHigh: false }), "view");
		}
	});
});
