sap.ui.define(["sap/uxap/BlockBase"], function (BlockBase) {
	"use strict";

	/*
	 * Custom block (extends sap.uxap.BlockBase, since 1.26) that declares its own "dummy" event in metadata.
	 * Declaring the event here is what lets the hosting page bind to it (dummy=".onDummy") like a native
	 * control event; the block's inner view fires it via oParentBlock.fireDummy().
	 */
	return BlockBase.extend("sap.uxap.sample.BlockBaseEventing.view.EventingBlock", {
		metadata: {
			events: {
				"dummy": {}
			}
		}
	});
});
