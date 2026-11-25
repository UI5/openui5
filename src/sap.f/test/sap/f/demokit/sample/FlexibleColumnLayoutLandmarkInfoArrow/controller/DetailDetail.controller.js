sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	// End-column controller: handleNavigateToMidColumnPress publishes "setDetailPage" to return to the middle column.
	return Controller.extend("sap.f.sample.FlexibleColumnLayoutLandmarkInfoArrow.controller.DetailDetail", {
		onInit: function () {
			this.bus = this.getOwnerComponent().getEventBus();
		},
		handleNavigateToMidColumnPress: function () {
			this.bus.publish("flexible", "setDetailPage");
		}
	});
});
