/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"
], function (Controller, Filter, FilterOperator) {
	"use strict";

	return Controller.extend("sap.ui.core.sample.odata.v4.DisplayingCounts.Main", {
		onInit : function () {
			this.getView().attachEventOnce("modelContextChange", () => {
				const oBinding = this.byId("salesOrderList").getBinding("items");
				this.byId("salesOrdersTitle").setBindingContext(oBinding.getHeaderContext());
			});
		},

		onFilter : function (oEvent) {
			const sQuery = oEvent.getParameter("query");

			this.byId("lineItemList").setBindingContext(null);
			this.byId("salesOrderList").getBinding("items").filter(
				sQuery ? [new Filter("BuyerID", FilterOperator.EQ, sQuery)] : []);
		},

		onShowSalesOrder : function (oEvent) {
			this.byId("lineItemList").setBindingContext(oEvent.getSource().getBindingContext());
		}
	});
});
