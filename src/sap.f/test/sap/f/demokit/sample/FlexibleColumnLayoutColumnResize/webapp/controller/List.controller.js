sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/f/library"
], function (Controller, fioriLibrary) {
	"use strict";

	// shortcut for sap.f.LayoutType
	var LT = fioriLibrary.LayoutType;

	/*
	 * Begin-column controller holding this sample's distinctive logic. It attaches to the FCL columnResize event
	 * (since 1.76) and, when the begin column is resized while the layout is OneColumn (i.e. the detail column was
	 * closed), scrolls its ObjectPageLayout back to the previously selected section via setSelectedSection. The
	 * selected section index is kept in the URL (section route param), updated on ObjectPage navigate, so the scroll
	 * position is restored on reload/back too.
	 */
	return Controller.extend("sap.f.FlexibleColumnLayoutColumnResize.controller.List", {
		onInit: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oObjectPage = this.getView().byId("ObjectPageLayout");
			this.oFCL = this.getOwnerComponent().getFCL();
			this.bFirstRendering = true;

			this.oRouter.getRoute("list").attachPatternMatched(this._onListMatched, this);

			this.oObjectPage.attachNavigate(this._updateUrlOnNavigate, this);

			this.oFCL.attachColumnResize(function (oEvent) {
				if (oEvent.getParameter("beginColumn") && (this.oFCL.getLayout() === LT.OneColumn)) {
					this._scrollToIndexedSection();
				}
			}, this);
		},
		toDetail: function() {
			var oNextUIState = this.getOwnerComponent().getHelper().getNextUIState(1);
			this.oRouter.navTo("detail", {layout: oNextUIState.layout});
		},
		_onListMatched: function(oEvent) {
			this.iSectionIndex = parseInt(oEvent.getParameter("arguments").section);

			if (this.bFirstRendering) {
				this._scrollToIndexedSection();
				this.bFirstRendering = false;
			}
		},
		_updateUrlOnNavigate: function(oEvent) {
			var oSection = oEvent.getParameter("section"),
				iSectionIndex = this.oObjectPage.indexOfSection(oSection);
			this.oRouter.navTo("list", { section: iSectionIndex});
		},
		_scrollToIndexedSection: function() {
			var oSection;
			if (this.iSectionIndex >= 0) {
				oSection = this.oObjectPage.getSections()[this.iSectionIndex];
				this.getView().byId("ObjectPageLayout").setSelectedSection(oSection);
			}
		}
	});
}, true);
