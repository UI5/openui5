sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
	"use strict";

	/*
	 * Page controller for the block-in-block sample. It provides the "jsonModel" named model that the outer
	 * block's ModelMapping reads. The mapping chain is: the page sets jsonModel; the outer Block maps
	 * jsonModel>/Vendor to its internal model "FirstBlock"; the inner block maps FirstBlock>Details (a path
	 * RELATIVE to the outer block's /Vendor context) to its own internal model "NameDisplay". That scoping is
	 * the point of the sample - the inner block binds its content without knowing the absolute path.
	 */
	return Controller.extend("sap.uxap.sample.BlockBaseBlockInBlock.controller.BlockBaseBlockInBlock", {
		onInit: function () {
			var oModel = new JSONModel({
				Vendor: {
					Details: {
						VendorName: "Robotech Supplies Ltd.",
						City: "Walldorf"
					}
				}
			});
			this.getView().setModel(oModel, "jsonModel");
		}
	});
});
