sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/Fragment"
], function (Controller, JSONModel, Fragment) {
	"use strict";

	/*
	 * Controller for the freestyle DynamicPage. Points the view cannot show:
	 * - toggleAreaPriority flips DynamicPageTitle.areaShrinkRatio between its default and "1.6:1:1.6" to show how the
	 *   title heading/content/actions areas share horizontal space when the title is crowded.
	 * - onToggleFooter flips DynamicPage.showFooter (default false) to reveal/hide the finalize footer.
	 * - The content Table binds the shared sap/ui/demo/mock/products.json JSONModel (read-only shared fixture).
	 */
	return Controller.extend("sap.f.sample.DynamicPageFreeStyle.controller.DynamicPageFreeStyle", {
		onInit: function () {
			var oModel = new JSONModel(sap.ui.require.toUrl("sap/ui/demo/mock/products.json"));
			this.getView().setModel(oModel);
			this.sShrinkRatio = "1:1.6:1.6";
		},
		getPage : function() {
			return this.byId("dynamicPageId");
		},
		onToggleFooter: function () {
			this.getPage().setShowFooter(!this.getPage().getShowFooter());
		},
		toggleAreaPriority: function () {
			var oTitle = this.getPage().getTitle(),
				sDefaultShrinkRatio = oTitle.getMetadata().getProperty("areaShrinkRatio").getDefaultValue(),
				sNewShrinkRatio = oTitle.getAreaShrinkRatio() === sDefaultShrinkRatio ? "1.6:1:1.6" : sDefaultShrinkRatio;
			oTitle.setAreaShrinkRatio(sNewShrinkRatio);
		},
		onPressOpenPopover: function (oEvent) {
			var oView = this.getView(),
				oSourceControl = oEvent.getSource();

			if (!this._pPopover) {
				this._pPopover = Fragment.load({
					id: oView.getId(),
					name: "sap.f.sample.DynamicPageFreeStyle.view.Card"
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