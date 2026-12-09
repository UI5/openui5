sap.ui.define([
	"sap/m/MessageToast",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (MessageToast, JSONModel, Controller) {
	"use strict";

	/*
	 * Controller for the full HR "overview" page. It loads the shared HRData.json under the model name
	 * "ObjectPageModel" (the name the EmploymentBlockJob ModelMappings bind to) and wires the header
	 * affordances. Notable: toggleFooter flips the footer with setShowFooter(!getShowFooter()) - showFooter
	 * (since 1.40) is false by default, so the footer toolbar is shown/hidden on demand. handleEditBtnPress
	 * is the editHeaderButtonPress handler (since 1.34); link handlers just raise a MessageToast.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageOnJSON.controller.ObjectPageOnJSON", {
		onInit: function () {
			var oJsonModel = new JSONModel(sap.ui.require.toUrl("sap/uxap/sample/SharedJSONData/HRData.json"));
			this.getView().setModel(oJsonModel, "ObjectPageModel");
		},
		handleLink1Press: function () {
			var msg = 'Page 1 a very long link clicked';
			MessageToast.show(msg);
		},
		handleLink2Press: function () {
			var msg = 'Page 2 long link clicked';
			MessageToast.show(msg);
		},
		handleEditBtnPress: function () {
			var msg = 'An edit box should appear when you click on the "Edit header" button';
			MessageToast.show(msg);
		},
		toggleFooter: function () {
			var oObjectPageLayout = this.byId("ObjectPageLayout");
			oObjectPageLayout.setShowFooter(!oObjectPageLayout.getShowFooter());
		}
	});
});

