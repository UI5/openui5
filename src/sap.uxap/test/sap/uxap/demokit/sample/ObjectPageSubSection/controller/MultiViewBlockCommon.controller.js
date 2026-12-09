sap.ui.define(["sap/ui/core/mvc/Controller", "sap/uxap/library"], function (Controller, uxapLibrary) {
	"use strict";

	var ObjectPageSubSectionMode = uxapLibrary.ObjectPageSubSectionMode;

	/*
	 * View controller shared by the MultiViewBlock's Collapsed and Expanded views. BlockBase assigns the owning
	 * block to this.oParentBlock, so handlePress flips the block's mode between Collapsed and Expanded - which in
	 * turn swaps which of the block's two views is rendered. This mirrors how a subsection toggles its own mode.
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageSubSection.controller.MultiViewBlockCommon", {
		handlePress: function () {
			var sNewMode = this.oParentBlock.getMode() === ObjectPageSubSectionMode.Collapsed ? ObjectPageSubSectionMode.Expanded : ObjectPageSubSectionMode.Collapsed;
			this.oParentBlock.setMode(sNewMode);
		}
	});
});
