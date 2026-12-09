sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageToast"
], function (JSONModel, Controller, MessageToast) {
	"use strict";

	/*
	 * Controller for the form-layout sample. onInit loads the shared HR data into a named model ("ObjectPageModel")
	 * available to the form blocks; the two handlers just surface breadcrumb-link clicks via MessageToast. The form
	 * column behavior is driven declaratively by each block's columnLayout in the view, so no layout logic is needed here.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageFormLayout.controller.ObjectPageFormLayout", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		},
		handleLink1Press: function () {
			MessageToast.show("Page 1 a very long link clicked");
		},

		handleLink2Press: function () {
			MessageToast.show("Page 2 long link clicked");
		}
	});
});
