sap.ui.define(['sap/uxap/BlockBase'], function (BlockBase) {
	"use strict";

	/*
	 * BlockBase subclass with a "views" metadata map: a Collapsed and an Expanded view keyed by the block mode.
	 * When the subsection (or this block) switches mode, BlockBase renders the matching view automatically.
	 */
	return BlockBase.extend("sap.uxap.sample.ObjectPageSubSection.view.blocks.MultiViewBlockCollapsed", {
		metadata: {
			views: {
				Collapsed: {
					viewName: "sap.uxap.sample.ObjectPageSubSection.view.blocks.MultiViewBlockCollapsed",
					type: "XML"
				},
				Expanded: {
					viewName: "sap.uxap.sample.ObjectPageSubSection.view.blocks.MultiViewBlockExpanded",
					type: "XML"
				}
			}
		}
	});
});
