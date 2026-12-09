sap.ui.define([
	'sap/ui/core/mvc/Controller',
	'sap/ui/model/json/JSONModel'
], function (Controller, JSONModel) {
	"use strict";

	/*
	 * Loads the shared mock supplier JSON and binds the whole view to a single supplier record
	 * ("/SupplierCollection/0") so every stashed SimpleForm shows that record once un-stashed.
	 * Lazy loading / stashing is configured declaratively in the view; no scroll logic is needed here.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageLazyLoadingWithoutBlocks.controller.ObjectPageLazyLoadingWithoutBlocks", {
		onInit: function (oEvent) {
			var oModel = new JSONModel(sap.ui.require.toUrl("sap/ui/demo/mock/supplier.json"));
			this.getView().setModel(oModel);
			this.getView().bindElement("/SupplierCollection/0");
		}
	});
});
