sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	// Standalone full-screen page controller: handleClose/onBack step back in browser history (window.history.go(-1)).
	return Controller.extend("sap.f.FlexibleColumnLayoutWithOneColumnStart.controller.AboutPage", {
		onInit: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oModel = this.getOwnerComponent().getModel();
		},
		handleClose: function () {
			window.history.go(-1);
		},
		onBack: function () {
			window.history.go(-1);
		}
	});
});
