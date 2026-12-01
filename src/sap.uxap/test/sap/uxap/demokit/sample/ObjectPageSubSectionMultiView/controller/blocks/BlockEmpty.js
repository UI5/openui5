sap.ui.define(['sap/uxap/BlockBase'], function (BlockBase) {
	"use strict";

	/* Placeholder BlockBase (same view for Collapsed and Expanded) used only to show automatic block distribution. */
	return BlockBase.extend("sap.uxap.sample.ObjectPageSubSectionMultiView.view.blocks.BlockEmpty", {
		metadata: {
			views: {
				Collapsed: {
					viewName: "sap.uxap.sample.ObjectPageSubSectionMultiView.view.blocks.BlockEmpty",
					type: "XML"
				},
				Expanded: {
					viewName: "sap.uxap.sample.ObjectPageSubSectionMultiView.view.blocks.BlockEmpty",
					type: "XML"
				}
			}
		}
	});
});
