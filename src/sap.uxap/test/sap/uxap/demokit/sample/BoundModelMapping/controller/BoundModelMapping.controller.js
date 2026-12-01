sap.ui.define(["sap/ui/model/json/JSONModel", "sap/ui/core/mvc/Controller"], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the bound model-mapping sample. The "jsonModel" holds BOTH the externalPath string
	 * ("/Employee") that the view's ModelMapping binds its externalPath to, AND the Employee data that path
	 * points at. Changing /externalPath at runtime would re-target the block's "Contact" mapping.
	 */
	return Controller.extend("sap.uxap.sample.BoundModelMapping.controller.BoundModelMapping", {
		onInit: function () {
			var oModel = new JSONModel({
				externalPath: "/Employee",
				Employee: {
					firstName: "John",
					lastName: "Miller"
				}
			});
			this.getView().setModel(oModel, "jsonModel");
		}
	});
});
