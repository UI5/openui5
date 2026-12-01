sap.ui.define([
	"sap/ui/core/Element",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/ui/dom/getFirstEditableInput"
], function (Element, JSONModel, Controller, getFirstEditableInput) {
	"use strict";

	/*
	 * Controller for the focusable-input sample. handleFocusBtnPress focuses the first editable input of the
	 * currently selected section:
	 * - getSelectedSection() returns the ID of the selected section (an association), so it is resolved via
	 *   Element.getElementById before use.
	 * - getFirstEditableInput(oSection.getDomRef()) walks the section DOM for the first focusable editable input;
	 *   it may return null (e.g. a section with no inputs), hence the guard before calling focus().
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageFormFocusableInput.controller.ObjectPageFormFocusableInput", {
		handleFocusBtnPress: function () {
			var oObjectPageLayout = this.byId("ObjectPageLayout"),
				oSection = Element.getElementById(oObjectPageLayout.getSelectedSection()),
				oFirstEditableInput = getFirstEditableInput(oSection.getDomRef());

			if (oFirstEditableInput) {
				oFirstEditableInput.focus();
			}
		}
	});
});
