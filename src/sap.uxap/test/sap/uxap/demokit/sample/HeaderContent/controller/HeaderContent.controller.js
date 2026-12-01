sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
	"use strict";

	/*
	 * No controller logic is needed: the header content is static in the view and the responsive behavior is
	 * declarative via ObjectPageHeaderLayoutData. (An earlier revision loaded an employee.json model that
	 * nothing bound to; it was removed.)
	 */
	return Controller.extend("sap.uxap.sample.HeaderContent.controller.HeaderContent", {});
});
