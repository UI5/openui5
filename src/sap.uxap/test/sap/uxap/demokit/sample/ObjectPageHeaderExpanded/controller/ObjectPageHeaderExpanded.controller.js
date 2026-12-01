sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
	"use strict";

	/*
	 * Controller for the "header always expanded" sample. No logic is required: preserveHeaderStateOnScroll
	 * is a declarative property on the view and the header content is static. (Earlier revisions loaded JSON
	 * models that nothing in the view bound to; they were removed to keep the sample focused.)
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageHeaderExpanded.controller.ObjectPageHeaderExpanded", {});
});
