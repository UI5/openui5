/*!
 * ${copyright}
 */
// The SandboxModel is used in the manifest instead of OData V4 model for the following purposes:
// Certain constructor parameters are taken from URL parameters. For the "non-realOData" case, a
// mock server for the back-end requests is set up.
sap.ui.define([
	"sap/ui/core/sample/common/SandboxModelHelper",
	"sap/ui/model/odata/v4/ODataModel"
], function (SandboxModelHelper, ODataModel) {
	"use strict";

	const aData = [{
		BuyerID : "0100000000",
		CurrencyCode : "EUR",
		GrossAmount : "25867.03",
		LifecycleStatusDesc : "New",
		Note : "Deliver as fast as possible",
		SalesOrderID : "0500000000",
		SO_2_BP : {
			BusinessPartnerID : "0100000000",
			CompanyName : "SAP"
		},
		SO_2_SOITEM : [{
			SalesOrderID : "0500000000",
			ItemPosition : "0000000010",
			ProductID : "HT-1000",
			Note : "EPM DG: SO ID 0500000000 Item 0000000010",
			GrossAmount : "1137.64",
			CurrencyCode : "EUR"
		}, {
			SalesOrderID : "0500000000",
			ItemPosition : "0000000020",
			ProductID : "HT-1001",
			Note : "EPM DG: SO ID 0500000000 Item 0000000020",
			GrossAmount : "2972.62",
			CurrencyCode : "EUR"
		}, {
			SalesOrderID : "0500000000",
			ItemPosition : "0000000030",
			ProductID : "HT-1002",
			Note : "EPM DG: SO ID 0500000000 Item 0000000030",
			GrossAmount : "3736.60",
			CurrencyCode : "USD"
		}]
	}, {
		BuyerID : "0100000004",
		CurrencyCode : "USD",
		GrossAmount : "250.73",
		LifecycleStatusDesc : "New",
		Note : "Deliver as fast as possible",
		SalesOrderID : "0500000001",
		SO_2_BP : {
			BusinessPartnerID : "0100000004",
			CompanyName : "Panorama Studios"
		},
		SO_2_SOITEM : [{
			SalesOrderID : "0500000001",
			ItemPosition : "0000000010",
			ProductID : "HT-1040",
			Note : "EPM DG: SO ID 0500000001 Item 0000000010",
			GrossAmount : "2963.10",
			CurrencyCode : "EUR"
		}, {
			SalesOrderID : "0500000001",
			ItemPosition : "0000000020",
			ProductID : "HT-1042",
			Note : "EPM DG: SO ID 0500000001 Item 0000000020",
			GrossAmount : "830.62",
			CurrencyCode : "EUR"
		}]
	}, {
		BuyerID : "0100000001",
		CurrencyCode : "EUR",
		GrossAmount : "12345.67",
		LifecycleStatusDesc : "In Process",
		Note : "Please handle with care",
		SalesOrderID : "0500000002",
		SO_2_BP : {
			BusinessPartnerID : "0100000001",
			CompanyName : "Becker Berlin"
		},
		SO_2_SOITEM : [{
			SalesOrderID : "0500000002",
			ItemPosition : "0000000010",
			ProductID : "HT-1003",
			Note : "EPM DG: SO ID 0500000002 Item 0000000010",
			GrossAmount : "3927.00",
			CurrencyCode : "EUR"
		}]
	}, {
		BuyerID : "0100000002",
		CurrencyCode : "USD",
		GrossAmount : "9876.54",
		LifecycleStatusDesc : "Completed",
		Note : "Standard shipping is fine",
		SalesOrderID : "0500000003",
		SO_2_BP : {
			BusinessPartnerID : "0100000002",
			CompanyName : "DelBont Industries"
		},
		SO_2_SOITEM : []
	}, {
		BuyerID : "0100000003",
		CurrencyCode : "GBP",
		GrossAmount : "4200.00",
		LifecycleStatusDesc : "New",
		Note : "Urgent - express delivery",
		SalesOrderID : "0500000004",
		SO_2_BP : {
			BusinessPartnerID : "0100000003",
			CompanyName : "Talpa"
		},
		SO_2_SOITEM : [{
			SalesOrderID : "0500000004",
			ItemPosition : "0000000010",
			ProductID : "HT-1007",
			Note : "EPM DG: SO ID 0500000004 Item 0000000010",
			GrossAmount : "1067.43",
			CurrencyCode : "USD"
		}, {
			SalesOrderID : "0500000004",
			ItemPosition : "0000000020",
			ProductID : "HT-1010",
			Note : "EPM DG: SO ID 0500000004 Item 0000000020",
			GrossAmount : "4757.62",
			CurrencyCode : "EUR"
		}, {
			SalesOrderID : "0500000004",
			ItemPosition : "0000000030",
			ProductID : "HT-1030",
			Note : "EPM DG: SO ID 0500000004 Item 0000000030",
			GrossAmount : "547.40",
			CurrencyCode : "EUR"
		}, {
			SalesOrderID : "0500000004",
			ItemPosition : "0000000040",
			ProductID : "HT-1031",
			Note : "EPM DG: SO ID 0500000004 Item 0000000040",
			GrossAmount : "1017.45",
			CurrencyCode : "GBP"
		}]
	}, {
		BuyerID : "0100000001",
		CurrencyCode : "EUR",
		GrossAmount : "760.10",
		LifecycleStatusDesc : "In Process",
		Note : "Deliver as fast as possible",
		SalesOrderID : "0500000005",
		SO_2_BP : {
			BusinessPartnerID : "0100000001",
			CompanyName : "Becker Berlin"
		},
		SO_2_SOITEM : [{
			SalesOrderID : "0500000005",
			ItemPosition : "0000000010",
			ProductID : "HT-1050",
			Note : "EPM DG: SO ID 0500000005 Item 0000000010",
			GrossAmount : "330.82",
			CurrencyCode : "RUB"
		}, {
			SalesOrderID : "0500000005",
			ItemPosition : "0000000020",
			ProductID : "HT-1052",
			Note : "EPM DG: SO ID 0500000005 Item 0000000020",
			GrossAmount : "404.60",
			CurrencyCode : "EUR"
		}]
	}];

	/**
	 * Creates a sandbox model that mocks the back-end requests for the "DisplayingCounts" sample.
	 *
	 * @param {object} mParameters - The model parameters, partially taken from URL parameters
	 * @returns {sap.ui.model.odata.v4.ODataModel} The created model
	 */
	function SandboxModel(mParameters) {
		return SandboxModelHelper.adaptModelParametersAndCreateModel(mParameters, {
			sFilterBase : "/sap/opu/odata4/sap/zui5_testv4/default/sap/zui5_epm_sample/0002/",
			mFixture : {},
			aRegExps : [{
				regExp : /^GET [\w\/]+\/SalesOrderList\('([^']*)'\)\/SO_2_SOITEM(?:\?|$)/,
				response : {buildResponse : buildLineItemsResponse}
			}, {
				regExp : /^GET [\w\/]+\/SalesOrderList(?:\?|$)/,
				response : {buildResponse : buildListResponse}
			}],
			sSourceBase : "sap/ui/core/sample/odata/v4/DisplayingCounts/data"
		});
	}

	/**
	 * Builds a response for a GET request on the "SalesOrderList" collection, honoring the $filter
	 * ("BuyerID eq '<id>'") query option and reporting the matching entity count via "@odata.count".
	 *
	 * @param {string[]} aMatches - The matches against the RegExp
	 * @param {object} oResponse - Response object to fill
	 */
	function buildListResponse(aMatches, oResponse) {
		const sUrl = decodeURIComponent(aMatches.input || aMatches[0] || "");
		let aResult = aData.slice();

		const aFilterMatch = /\$filter=([^&]+)/.exec(sUrl);
		if (aFilterMatch) {
			const aEqMatch = /BuyerID eq '([^']+)'/.exec(decodeURIComponent(aFilterMatch[1]));
			if (aEqMatch) {
				aResult = aResult.filter((oRow) => oRow.BuyerID === aEqMatch[1]);
			}
		}

		aResult = aResult.map((oRow) => {
			const oMappedRow = Object.assign({}, oRow);
			oMappedRow["SO_2_SOITEM@odata.count"] = String(oRow.SO_2_SOITEM.length);
			oMappedRow.SO_2_SOITEM = [];
			return oMappedRow;
		});

		oResponse.message
			= JSON.stringify({"@odata.count" : String(aResult.length), value : aResult});
	}

	/**
	 * Builds a response for a GET request navigating from a single sales order to its "SO_2_SOITEM"
	 * line items (e.g. "SalesOrderList('0500000000')/SO_2_SOITEM").
	 *
	 * @param {string[]} aMatches - The matches against the RegExp
	 * @param {object} oResponse - Response object to fill
	 */
	function buildLineItemsResponse(aMatches, oResponse) {
		const sSalesOrderID = aMatches[1];
		const oSalesOrder = aData.find((oRow) => oRow.SalesOrderID === sSalesOrderID);
		const aItems = oSalesOrder ? oSalesOrder.SO_2_SOITEM : [];

		oResponse.message = JSON.stringify({value : aItems});
	}

	SandboxModel.getMetadata = ODataModel.getMetadata;

	return SandboxModel;
});
