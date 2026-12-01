sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the subsection-visibility sample. onInit loads HRData.json ("ObjectPageModel", used by the
	 * EmploymentBlockJob ModelMappings) and products.json ("TableModel", used by the grid table), then attaches
	 * the ObjectPageLayout subSectionVisibilityChange event (since 1.77).
	 * onSectionVisibilityChanged reads the visibleSubSections parameter - an object keyed by visible SubSection
	 * ID - and when exactly one subsection is visible it adds the "sapUxAPObjectPageSubSectionFitContainer" style
	 * class so that subsection's single block (the grid table) stretches to fill the height; otherwise it removes
	 * the class from all currently visible subsections.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageState.controller.ObjectPageState", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json")),
				oTableModel = new JSONModel(sap.ui.require.toUrl("sap/ui/demo/mock/products.json"));

			this.getView().setModel(oJsonModel, "ObjectPageModel");
			this.getView().setModel(oTableModel, "TableModel");

			this._oObjectPage = this.getView().byId("ObjectPageLayout");
			this._oObjectPage.attachEvent("subSectionVisibilityChange", this.onSectionVisibilityChanged, this);
		},

		onSectionVisibilityChanged: function(oEvent) {
			var oVisibleSubSections = oEvent.getParameter("visibleSubSections"),
				aSubSectionsIds = Object.keys(oVisibleSubSections);

			if (aSubSectionsIds.length === 1) {
				oVisibleSubSections[aSubSectionsIds[0]].addStyleClass("sapUxAPObjectPageSubSectionFitContainer");
			} else {
				aSubSectionsIds.forEach(function(sKey) {
					oVisibleSubSections[sKey].removeStyleClass("sapUxAPObjectPageSubSectionFitContainer");
				});
			}
		}
	});
});
