sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	// Begin-column controller: handleNavigateToMidColumnPress publishes the "setDetailPage" EventBus message.
	return Controller.extend("sap.f.sample.FlexibleColumnLayoutLandmarkInfoArrow.controller.List", {
		onInit: function () {
			this.bus = this.getOwnerComponent().getEventBus();
		},
		handleNavigateToMidColumnPress: function () {
			this.bus.publish("flexible", "setDetailPage");
		}
	});
});
