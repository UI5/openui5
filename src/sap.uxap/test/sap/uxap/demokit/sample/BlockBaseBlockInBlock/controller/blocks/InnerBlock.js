sap.ui.define(["sap/uxap/BlockBase"], function (BlockBase) {
	"use strict";

	/*
	 * Inner (nested) block definition (extends sap.uxap.BlockBase, since 1.26). It is placed inside the outer
	 * block's view and receives its data through the outer block's ModelMapping (internal model "NameDisplay").
	 */
	return BlockBase.extend("sap/uxap/sample/BlockBaseBlockInBlock/view/blocks/InnerBlock", {
		metadata: {
			/* no additional views provided */
		}
	});
});
