sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Loads the shared HR JSON into the "ObjectPageModel" named model. The pre-selected section is declared in
	 * the view via selectedSection="personal"; no controller logic is required for it.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageSelectedSection.controller.ObjectPageSelectedSection", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		}
	});
});
