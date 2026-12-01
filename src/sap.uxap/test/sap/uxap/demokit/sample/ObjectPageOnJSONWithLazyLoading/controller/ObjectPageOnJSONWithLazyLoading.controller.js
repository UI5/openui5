sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Loads the shared HR JSON into the "ObjectPageModel" named model. Lazy loading is enabled declaratively in
	 * the view (enableLazyLoading="true"); the control defers block instantiation itself, so no controller logic is needed.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageOnJSONWithLazyLoading.controller.ObjectPageOnJSONWithLazyLoading", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		}
	});
});
