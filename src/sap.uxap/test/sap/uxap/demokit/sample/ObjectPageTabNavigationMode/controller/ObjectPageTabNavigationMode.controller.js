sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Loads the shared HR JSON into the "ObjectPageModel" named model. No section logic is needed: tab behavior
	 * comes purely from the view's useIconTabBar="true" property.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageTabNavigationMode.controller.ObjectPageTabNavigationMode", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		}
	});
});
