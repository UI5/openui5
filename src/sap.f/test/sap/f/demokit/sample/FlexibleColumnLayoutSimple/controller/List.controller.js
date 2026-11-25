sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageToast"
], function (Controller, MessageToast) {
	"use strict";

	// Begin-column controller: handleListPress publishes the "setDetailPage" EventBus message (the FCL controller opens the mid column).
	return Controller.extend("sap.f.sample.FlexibleColumnLayoutSimple.controller.List", {
		onInit: function () {
			this.bus = this.getOwnerComponent().getEventBus();
		},
		handleListPress: function () {
			MessageToast.show("Loading mid column...");
			this.bus.publish("flexible", "setDetailPage");
		}
	});
});
