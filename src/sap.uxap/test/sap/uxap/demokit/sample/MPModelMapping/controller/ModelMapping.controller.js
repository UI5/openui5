sap.ui.define(["sap/ui/model/json/JSONModel", "sap/ui/core/mvc/Controller"], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the static model-mapping sample. It just provides the page-level "jsonModel" (an Employee
	 * object); the ModelMapping in the view maps jsonModel>/Employee to the block-local "Contact" model, so no
	 * mapping logic lives here.
	 */
	return Controller.extend("sap.uxap.sample.MPModelMapping.controller.ModelMapping", {

		onInit: function () {

			var oModel = new JSONModel({
				Employee: {
					firstName: "John",
					lastName: "Miller"
				}
			});

			this.getView().setModel(oModel, "jsonModel");
		}
	});

});
