sap.ui.define(["sap/m/MessageToast", "sap/ui/core/mvc/Controller"], function (MessageToast, Controller) {
	"use strict";

	/*
	 * Page controller. onDummy handles the custom "dummy" event declared by the EventingBlock block and wired
	 * in the view (dummy=".onDummy"). oEvent.getSource() is the block that fired it, so the toast reports the
	 * block's ID - confirming the page sees the event as originating from the block, not from the inner button.
	 */
	return Controller.extend("sap.uxap.sample.BlockBaseEventing.controller.BlockBaseEventing", {
		onDummy: function (oEvent) {
			MessageToast.show('dummy event fired by control ' + oEvent.getSource().getId());
		}
	});
});
