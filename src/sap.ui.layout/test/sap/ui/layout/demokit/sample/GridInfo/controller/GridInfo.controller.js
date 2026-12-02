sap.ui.define([
		'sap/ui/core/mvc/Controller',
		'sap/ui/model/json/JSONModel'
	], function(Controller, JSONModel) {
	"use strict";

	/*
	 * Loads a small PersonCollection into the default model so the Grid in the view can bind to it.
	 * The data is sample-local (persons.json in this folder) - no external resources are fetched.
	 */
	return Controller.extend("sap.ui.layout.sample.GridInfo.controller.GridInfo", {

		onInit: function () {
			// set mock model
			var sPath = sap.ui.require.toUrl("sap/ui/layout/sample/GridInfo/persons.json");
			var oModel = new JSONModel(sPath);
			this.getView().setModel(oModel);
		}
	});
});