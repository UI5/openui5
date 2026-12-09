sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
	"use strict";

	/*
	 * View controller of the EventingBlock block. BlockBase assigns the owning block instance to this
	 * controller as this.oParentBlock (see sap/uxap/BlockBase.js), so onInnerDummy can forward the inner
	 * button press to the block with oParentBlock.fireDummy(...) - that is what makes the page's dummy handler
	 * receive the block as the event source. onInit just injects the sample's stylesheet for the demo layout.
	 */
	return Controller.extend("sap.uxap.sample.BlockBaseEventing.controller.EventingBlock", {
		onInit: function() {
			var oStylesTag = document.createElement("link");
			oStylesTag.setAttribute("rel", "stylesheet");
			oStylesTag.setAttribute("href", "test-resources/sap/uxap/demokit/sample/BlockBaseEventing/styles.css");
			document.head.appendChild(oStylesTag);
		},
		onInnerDummy: function (oEvent) {
			/*
			 Delegate the eventing to the parent block.
			 The outside world will see this event as being triggered by the block itself.
			 */
			this.oParentBlock.fireDummy(oEvent.getParameters());
		}
	});
});
