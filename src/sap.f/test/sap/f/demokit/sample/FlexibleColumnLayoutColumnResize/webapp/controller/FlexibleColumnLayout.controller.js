sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	/*
	 * Root FCL controller (router-driven), minimal: onRouteMatched records the current product and refreshes the
	 * SemanticHelper-derived UI state (close/fullscreen button visibility). The columnResize handling that defines
	 * this sample is wired in the List controller, not here.
	 */
	return Controller.extend("sap.f.FlexibleColumnLayoutColumnResize.controller.FlexibleColumnLayout", {
		onInit: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.attachRouteMatched(this.onRouteMatched, this);
		},

		onRouteMatched: function (oEvent) {
			var oArguments = oEvent.getParameter("arguments");

			this._updateUIElements();

			this.currentProduct = oArguments.product;
		},

		// Update the close/fullscreen buttons visibility
		_updateUIElements: function () {
			var oModel = this.getOwnerComponent().getModel();
			var oUIState = this.getOwnerComponent().getHelper().getCurrentUIState();
			oModel.setData(oUIState);
		},

		onExit: function () {
			this.oRouter.detachRouteMatched(this.onRouteMatched, this);
		}
	});
}, true);
