sap.ui.define([
	"sap/ui/thirdparty/jquery",
	"sap/ui/Device",
	"sap/ui/core/mvc/Controller"
], function ($, Device, Controller) {
	"use strict";
	/*
	 * No page logic is needed for the automatic block distribution - it is handled by the ObjectPage when blocks
	 * omit columnLayout. onAfterRendering only tints the demo forms green so the block boundaries are visible.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageSubSectionMultiView.controller.ObjectPageSubSectionMultiView", {
		onAfterRendering: function () {
			//demokit specific
			$(".sapUiSimpleForm").css("backgroundColor", "green");
		}
	});
});

