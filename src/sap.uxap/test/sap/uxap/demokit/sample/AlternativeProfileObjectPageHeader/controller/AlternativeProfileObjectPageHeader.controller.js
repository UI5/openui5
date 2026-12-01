sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/core/Fragment"], function (Controller, Fragment) {
	"use strict";

	/*
	 * Controller for the "options" header sample. Key behavior the view cannot show:
	 * - handleMarkChangesPress handles the ObjectPageHeader markChangesPress event (fired by the "unsaved
	 *   changes" marker, shown because markChanges=true + showMarkers=true) and opens a popover by the event's
	 *   "domRef" parameter, loading the fragment lazily via Fragment.load.
	 * - handlePress toggles ObjectPageLayout.setShowHeaderContent to show/hide the whole header content area.
	 */
	return Controller.extend("sap.uxap.sample.AlternativeProfileObjectPageHeader.controller.AlternativeProfileObjectPageHeader", {
		handlePress: function () {
			var oObjectHeaderCont = this.byId("ObjectPageLayout");
			oObjectHeaderCont.setShowHeaderContent(!oObjectHeaderCont.getShowHeaderContent());
		},
		_getResponsivePopoverUnsavedChanges: function () {
			if (!this._oPopoverChangesPromise) {
				this._oPopoverChangesPromise = Fragment.load({
					id: this.getView().getId(),
					name: "sap.uxap.sample.AlternativeProfileObjectPageHeader.view.PopoverUnsavedChanges",
					controller: this
				}).then(function (oPopover) {
					this.getView().addDependent(oPopover);
					return oPopover;
				}.bind(this));
			}
			return this._oPopoverChangesPromise;
		},
		handleMarkChangesPress: function (oEvent) {
			this._getResponsivePopoverUnsavedChanges().then(function (oPopoverChanges) {
				oPopoverChanges.openBy(oEvent.getParameter("domRef"));
				oPopoverChanges.setModel(oEvent.getSource().getModel());
			});
		}
	});
});
