/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/ui/core/sample/common/Helper",
	"sap/ui/core/sample/common/pages/Any",
	"sap/ui/core/sample/odata/v4/DisplayingCounts/pages/Main",
	"sap/ui/test/opaQunit",
	"sap/ui/core/sample/odata/v4/DisplayingCounts/SandboxModel" // preload only
], function (Helper, Any, Main, opaTest) {
	"use strict";

	Helper.qUnitModule("sap.ui.core.sample.odata.v4.DisplayingCounts - DisplayingCounts");

	//*****************************************************************************
	opaTest("Test displaying counts in Sales Orders and Line Items", function (Given, When, Then) {
		When.onAnyPage.applySupportAssistant();
		Given.iStartMyUIComponent({
			autoWait : true,
			componentConfig : {
				name : "sap.ui.core.sample.odata.v4.DisplayingCounts"
			}
		});
		Then.onAnyPage.iTeardownMyUIComponentInTheEnd();

		const aAllSalesOrders = [
			{buyer : "SAP (0100000000)", count : "3", id : "0500000000"},
			{buyer : "Panorama Studios (0100000004)", count : "2", id : "0500000001"},
			{buyer : "Becker Berlin (0100000001)", count : "1", id : "0500000002"},
			{buyer : "DelBont Industries (0100000002)", count : "0", id : "0500000003"},
			{buyer : "Talpa (0100000003)", count : "4", id : "0500000004"},
			{buyer : "Becker Berlin (0100000001)", count : "2", id : "0500000005"}
		];

		// Scenario 1: Initial display of header count and line item counts
		Then.onTheMainPage.checkSalesOrdersTitle("6 Sales Orders");
		Then.onTheMainPage.checkSalesOrders(aAllSalesOrders);
		Then.onTheMainPage.checkLineItemsTitle("Line Items");
		Then.onTheMainPage.checkLineItems([]);

		// Scenario 2: Navigating to sales orders shows their line items and count
		When.onTheMainPage.pressSalesOrderRow(0);
		Then.onTheMainPage.checkLineItemsTitle("Line Items for Sales Order 0500000000 (3)");
		Then.onTheMainPage.checkLineItems([
			{position : "0000000010", productId : "HT-1000", salesOrderId : "0500000000"},
			{position : "0000000020", productId : "HT-1001", salesOrderId : "0500000000"},
			{position : "0000000030", productId : "HT-1002", salesOrderId : "0500000000"}
		]);
		When.onTheMainPage.pressSalesOrderRow(3);
		Then.onTheMainPage.checkLineItemsTitle("Line Items for Sales Order 0500000003 (0)");
		Then.onTheMainPage.checkLineItems([]);

		// Scenario 3: Filtering by Buyer ID updates the header count and resets the detail
		When.onTheMainPage.filterByBuyerId("0100000001");
		Then.onTheMainPage.checkSalesOrdersTitle("2 Sales Orders");
		Then.onTheMainPage.checkSalesOrders([aAllSalesOrders[2], aAllSalesOrders[5]]);
		Then.onTheMainPage.checkLineItemsTitle("Line Items");
		Then.onTheMainPage.checkLineItems([]);
		When.onTheMainPage.pressSalesOrderRow(1);
		Then.onTheMainPage.checkLineItemsTitle("Line Items for Sales Order 0500000005 (2)");
		Then.onTheMainPage.checkLineItems([
			{position : "0000000010", productId : "HT-1050", salesOrderId : "0500000005"},
			{position : "0000000020", productId : "HT-1052", salesOrderId : "0500000005"}
		]);
		When.onTheMainPage.filterByBuyerId("9999999999");
		Then.onTheMainPage.checkSalesOrdersTitle("0 Sales Orders");
		Then.onTheMainPage.checkSalesOrders([]);
		Then.onTheMainPage.checkLineItemsTitle("Line Items");
		Then.onTheMainPage.checkLineItems([]);
		When.onTheMainPage.filterByBuyerId("");
		Then.onTheMainPage.checkSalesOrdersTitle("6 Sales Orders");
		Then.onTheMainPage.checkSalesOrders(aAllSalesOrders);
		Then.onTheMainPage.checkLineItemsTitle("Line Items");
		Then.onTheMainPage.checkLineItems([]);

		Then.onAnyPage.checkLog();
		Then.onAnyPage.analyzeSupportAssistant();
	});
});
