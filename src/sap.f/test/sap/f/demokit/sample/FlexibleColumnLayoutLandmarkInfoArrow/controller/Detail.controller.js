sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	// Mid-column controller: navigate to the first column (publish "setListPage") or the last column (publish "setDetailDetailPage").
	return Controller.extend("sap.f.sample.FlexibleColumnLayoutLandmarkInfoArrow.controller.Detail", {
		onInit: function () {
			this.bus = this.getOwnerComponent().getEventBus();
		},
		handleNavigateToFirstColumn: function () {
			this.bus.publish("flexible", "setListPage");
		},
		handleNavigateToLastColumn: function () {
			this.bus.publish("flexible", "setDetailDetailPage");
		}
	});
});
