sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the TitleOnLeft layout sample. No page logic is needed - it only loads the shared
	 * HRData.json under the model name "ObjectPageModel" (the name the EmploymentBlockJob ModelMappings
	 * in the view bind to). The subSectionLayout behavior is purely declarative on the view.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageTitleOnLeft.controller.ObjectPageTitleOnLeft", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		}
	});
});
