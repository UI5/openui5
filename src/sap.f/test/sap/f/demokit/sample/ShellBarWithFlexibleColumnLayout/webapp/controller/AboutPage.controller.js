sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	// Standalone full-screen page controller: onBack steps back in browser history (window.history.go(-1)).
	return Controller.extend("sap.f.ShellBarWithFlexibleColumnLayout.controller.AboutPage", {
		onInit: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oModel = this.getOwnerComponent().getModel();
		},
		onBack: function () {
			window.history.go(-1);
		}
	});
});
