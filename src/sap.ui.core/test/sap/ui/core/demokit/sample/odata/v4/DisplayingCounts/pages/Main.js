/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/ui/core/sample/common/Helper",
	"sap/ui/test/Opa5",
	"sap/ui/test/actions/EnterText",
	"sap/ui/test/actions/Press"
], function (Helper, Opa5, EnterText, Press) {
	"use strict";

	const sViewName = "sap.ui.core.sample.odata.v4.DisplayingCounts.Main";

	Opa5.createPageObjects({
		onTheMainPage : {
			actions : {
				filterByBuyerId : function (sBuyerId) {
					this.waitFor({
						actions : new EnterText({
							clearTextFirst : true,
							pressEnterKey : true,
							text : sBuyerId
						}),
						controlType : "sap.m.SearchField",
						errorMessage : "Could not find the search field",
						id : "searchField",
						success : function () {
							Opa5.assert.ok(true, sBuyerId
								? "Filtered by Buyer ID: " + sBuyerId
								: "Cleared Buyer ID filter");
						},
						viewName : sViewName
					});
				},
				pressSalesOrderRow : function (iRow) {
					this.waitFor({
						actions : new Press(),
						controlType : "sap.m.Table",
						errorMessage : "Cannot find the sales orders table",
						id : "salesOrderList",
						matchers : (oSalesOrderTable) => oSalesOrderTable.getItems()[iRow],
						success : function () {
							Opa5.assert.ok(true, "Pressed sales order row: " + iRow);
						},
						viewName : sViewName
					});
				}
			},
			assertions : {
				checkLineItems : function (aExpectedLineItems) {
					this.waitFor({
						controlType : "sap.m.Table",
						errorMessage : "Cannot find the line items table",
						id : "lineItemList",
						success : function (oLineItemTable) {
							Opa5.assert.strictEqual(oLineItemTable.getItems().length,
								aExpectedLineItems.length,
								"Number of line items in the table: " + aExpectedLineItems.length);
							aExpectedLineItems.forEach((oExpected, iRow) => {
								Helper.checkTextValue(this, sViewName, /lineItemSalesOrderIdText/,
									oExpected.salesOrderId, iRow);
								Helper.checkTextValue(this, sViewName, /itemPositionText/,
									oExpected.position, iRow);
								Helper.checkTextValue(this, sViewName, /productIdText/,
									oExpected.productId, iRow);
							});
						},
						viewName : sViewName
					});
				},
				checkLineItemsTitle : function (sExpectedTitle) {
					this.waitFor({
						controlType : "sap.m.Title",
						errorMessage : "Cannot find line items title",
						id : "lineItemsTitle",
						success : function (oTitle) {
							Opa5.assert.strictEqual(oTitle.getText(), sExpectedTitle,
								"Line Items title: " + sExpectedTitle);
						},
						viewName : sViewName
					});
				},
				checkSalesOrders : function (aExpectedSalesOrders) {
					this.waitFor({
						controlType : "sap.m.Table",
						errorMessage : "Cannot find the sales orders table",
						id : "salesOrderList",
						success : function (oSalesOrderTable) {
							Opa5.assert.strictEqual(oSalesOrderTable.getItems().length,
								aExpectedSalesOrders.length,
								"Number of sales orders in the table: "
									+ aExpectedSalesOrders.length);
							aExpectedSalesOrders.forEach((oExpected, iRow) => {
								Helper.checkTextValue(this, sViewName, /salesOrderIdText/,
									oExpected.id, iRow);
								Helper.checkTextValue(this, sViewName, /lineItemCountText/,
									oExpected.count, iRow);
								Helper.checkTextValue(this, sViewName, /buyerText/,
									oExpected.buyer, iRow);
							});
						},
						viewName : sViewName
					});
				},
				checkSalesOrdersTitle : function (sExpectedTitle) {
					this.waitFor({
						controlType : "sap.m.Title",
						errorMessage : "Cannot find sales orders title",
						id : "salesOrdersTitle",
						success : function (oTitle) {
							Opa5.assert.strictEqual(oTitle.getText(), sExpectedTitle,
								"Sales Orders title: " + sExpectedTitle);
						},
						viewName : sViewName
					});
				}
			}
		}
	});
});
