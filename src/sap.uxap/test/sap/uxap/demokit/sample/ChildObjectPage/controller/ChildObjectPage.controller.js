sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageToast"
], function (JSONModel, Controller, MessageToast) {
	"use strict";

	/*
	 * Controller for the child-page sample. It provides the local "buttons" model that two header action
	 * buttons bind their icon/text to, and onFormat is the formatter for one of them (uppercases the bound
	 * text to show a formatter binding on an ObjectPageHeaderActionButton). isChildPage and breadcrumbs are
	 * declarative on the view; handleLink2Press raises a MessageToast for the breadcrumb link.
	 */
	return Controller.extend("sap.uxap.sample.ChildObjectPage.controller.ChildObjectPage", {
		onInit: function () {
			this.getView().setModel(new JSONModel({
				text: "working binding",
				icon: "sap-icon://chain-link"
			}), "buttons");
		},
		onFormat: function (sText) {
			return sText ? sText.toUpperCase() : sText;
		},
		handleLink2Press: function () {
			MessageToast.show("Page 2 long link clicked");
		}
	});
});
