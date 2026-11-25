sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/Fragment"
], function (Controller, JSONModel, Fragment) {
	"use strict";

	/*
	 * Controller for the sticky-subheader DynamicPage. Points the view cannot show:
	 * - onToggleFooter flips DynamicPage.showFooter; onGenericTagPress opens the Card popover by the title GenericTag.
	 * - The content Table binds the shared sap/ui/demo/mock/products.json JSONModel (read-only shared fixture).
	 * The stickySubheaderProvider wiring itself is declarative in the view (IconTabBar id -> association).
	 */
	return Controller.extend("sap.f.sample.DynamicPageWithStickySubheader.controller.DynamicPageWithStickySubheader", {
		onInit: function () {
			var oModel = new JSONModel(sap.ui.require.toUrl("sap/ui/demo/mock/products.json"));
			this.getView().setModel(oModel);
		},
		getPage : function() {
			return this.byId("dynamicPageId");
		},
		onToggleFooter: function () {
			this.getPage().setShowFooter(!this.getPage().getShowFooter());
		},
		onGenericTagPress: function (oEvent) {
			var oView = this.getView(),
				oSourceControl = oEvent.getSource();
			if (!this._pPopover) {
				this._pPopover = Fragment.load({
					id: oView.getId(),
					name: "sap.f.sample.DynamicPageWithStickySubheader.view.Card"
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					return oPopover;
				});
			}

			this._pPopover.then(function (oPopover) {
				oPopover.openBy(oSourceControl);
			});
		}
	});
});