sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	// Mid-column controller: handleClose navTo("list") with the layout from /actionButtonsInfo/midColumn (collapse to one column). The columnResize scroll-restore logic lives in List.controller.
	return Controller.extend("sap.f.FlexibleColumnLayoutColumnResize.controller.Detail", {
		onInit: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oModel = this.getOwnerComponent().getModel();
		},
		handleClose: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/closeColumn");
			this.oRouter.navTo("list", {layout: sNextLayout});
		}
	});
}, true);
