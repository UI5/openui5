sap.ui.define(["sap/ui/model/json/JSONModel", "sap/ui/core/mvc/Controller"], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the "anchor bar with numbers" sample. It only loads the shared HR data into a named model
	 * ("ObjectPageModel") used by the ModelMapping entries in the view; the parenthesised counts in the section
	 * titles are static text in the view, so no logic is needed to render the anchor-bar numbers.
	 */
	return Controller.extend("sap.uxap.sample.AnchorBarWithNumbers.controller.AnchorBarWithNumbers", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));

			this.getView().setModel(oJsonModel, "ObjectPageModel");
		}
	});
});
