sap.ui.define([
	"sap/m/MessageToast",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (MessageToast, JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the "block view types" sample. The ObjectPage itself needs no logic here - the point of
	 * the sample is that the four goals blocks (JS-typed / JSON / HTML / XML views) are interchangeable in the
	 * subSection "blocks" aggregation. The only handlers wire the two header breadcrumb links to a MessageToast.
	 * A JSON model (HRData.json) is loaded under name "ObjectPageModel" for any block that binds to it.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageBlockViewTypes.controller.ObjectPageOnJSON", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		},
		handleLink1Press: function () {
			var msg = 'Page 1 a very long link clicked';
			MessageToast.show(msg);
		},
		handleLink2Press: function () {
			var msg = 'Page 2 long link clicked';
			MessageToast.show(msg);
		}
	});
});
