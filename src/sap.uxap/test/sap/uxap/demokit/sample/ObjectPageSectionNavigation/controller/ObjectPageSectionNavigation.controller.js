sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
	"use strict";

	/*
	 * Controller for the section-navigation sample. It reacts to the two ObjectPageLayout navigation events
	 * and drives the two navigation methods. Points the view cannot show:
	 * - onNavigate handles the "navigate" event, which fires when the selected section changes via navigation
	 *   (anchor-bar click or a programmatic setSelectedSection / scrollToSection call).
	 * - onSectionChange handles the "sectionChange" event, which fires while the user SCROLLS and a new section
	 *   becomes current - this is distinct from a navigate click, so both are logged separately.
	 * - scrollToSection(sId, iDuration) expects the section's control ID; here we resolve it from the local
	 *   view ID via byId(...).getId(). setSelectedSection(sId) selects a section; passing null resets to the
	 *   first visible section (used by onResetSection).
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageSectionNavigation.controller.ObjectPageSectionNavigation", {
		onInit: function () {
			this.getView().setModel(new JSONModel({
				lastEvent: "No navigation yet - scroll, click the anchor bar, or use the header buttons."
			}));
		},

		onNavigate: function (oEvent) {
			var oSection = oEvent.getParameter("section");
			this._log("navigate (anchor bar / programmatic): " + (oSection ? oSection.getTitle() : "unknown"));
		},

		onSectionChange: function (oEvent) {
			var oSection = oEvent.getParameter("section");
			this._log("sectionChange (scrolling): " + (oSection ? oSection.getTitle() : "unknown"));
		},

		onGoToReviews: function () {
			// animated scroll (500 ms) to the "Reviews" section
			this.byId("ObjectPageLayout").scrollToSection(this.byId("reviews").getId(), 500);
		},

		onSelectSpecifications: function () {
			this.byId("ObjectPageLayout").setSelectedSection(this.byId("specs").getId());
		},

		onResetSection: function () {
			// null resets the selection to the first visible section
			this.byId("ObjectPageLayout").setSelectedSection(null);
		},

		_log: function (sText) {
			this.getView().getModel().setProperty("/lastEvent", sText);
		}
	});
});
