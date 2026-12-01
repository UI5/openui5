sap.ui.define(["sap/uxap/BlockBase"], function (BlockBase) {
	"use strict";

	/*
	 * Outer block definition (extends sap.uxap.BlockBase, since 1.26). Its view (Block.view.xml) embeds the
	 * InnerBlock, demonstrating that a block's content can itself contain another block.
	 */
	return BlockBase.extend("sap/uxap/sample/BlockBaseBlockInBlock/view/blocks/Block", {
		metadata: {
			/* no additional views provided */
		}
	});
});
