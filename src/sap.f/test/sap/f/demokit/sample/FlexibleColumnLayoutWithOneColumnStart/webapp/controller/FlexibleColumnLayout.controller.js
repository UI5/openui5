sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Root FCL controller (router-driven). The layout lives in the URL: onRouteMatched records the current
	 * route/args and refreshes the SemanticHelper-derived UI state; onStateChanged re-navigates (replace) with the
	 * new layout when a separator arrow was used (isNavigationArrow) so the URL stays in sync; onColumnsDistributionChange
	 * persists user-resized column widths per media/layout; _updateUIElements copies getCurrentUIState() into the
	 * default model, which drives the close/fullscreen button visibility in the column pages.
	 */
	return Controller.extend("sap.f.FlexibleColumnLayoutWithOneColumnStart.controller.FlexibleColumnLayout", {
		onInit: function () {

			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.attachRouteMatched(this.onRouteMatched, this);

			// Already saved values, if any
			this.oFCLColumnSizes = {
				desktop: {
					TwoColumnsMidExpanded: "25/75/0"
				},
				tablet: {
					TwoColumnsMidExpanded: "40/60/0",
					ThreeColumnsMidExpanded: "20/60/20"
				}
			};

			this.oFCL = this.getView().byId("fcl");
			var oModel = new JSONModel(this.oFCLColumnSizes);
			this.getView().setModel(oModel, "columnsDistribution");
		},

		onRouteMatched: function (oEvent) {
			var sRouteName = oEvent.getParameter("name"),
				oArguments = oEvent.getParameter("arguments");

			this._updateUIElements();

			// Save the current route name
			this.currentRouteName = sRouteName;
			this.currentProduct = oArguments.product;
			this.currentSupplier = oArguments.supplier;
		},

		onColumnsDistributionChange: function (oEvent) {
			var sMedia = oEvent.getParameter("media"),
				sLayout = oEvent.getParameter("layout"),
				sColumnsSizes = oEvent.getParameter("columnsSizes"),
				oModel =  this.getView().getModel("columnsDistribution"),
				sPath = `/${sMedia}/${sLayout}`;

				oModel.setProperty(sPath, sColumnsSizes);
		},

		onStateChanged: function (oEvent) {
			var bIsNavigationArrow = oEvent.getParameter("isNavigationArrow"),
				sLayout = oEvent.getParameter("layout");

			this._updateUIElements();

			// Replace the URL with the new layout if a navigation arrow was used
			if (bIsNavigationArrow) {
				this.oRouter.navTo(this.currentRouteName, {layout: sLayout, product: this.currentProduct, supplier: this.currentSupplier}, true);
			}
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
});
