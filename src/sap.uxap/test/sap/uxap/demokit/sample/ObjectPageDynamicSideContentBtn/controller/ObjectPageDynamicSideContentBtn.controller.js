sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
	"use strict";
	var sCurrentBreakpoint, oDynamicSideView, oOPSideContentBtn;

	/*
	 * Controller for the sideContentButton sample. The ObjectPage lives inside a DynamicSideContent; the header's
	 * sideContentButton (resolved via getSideContentButton()) opens the side panel. Points the view cannot show:
	 * - On breakpoint "S" the side content is a toggle() overlay; on larger breakpoints it is shown/hidden via
	 *   setShowSideContent(). The open/close handlers branch on the current breakpoint accordingly.
	 * - updateToggleButtonState runs on DynamicSideContent's breakpointChanged event and shows the header button
	 *   again whenever the panel is not visible (so the user always has a way to reopen it).
	 */
	return Controller.extend("sap.uxap.sample.ObjectPageDynamicSideContentBtn.controller.ObjectPageDynamicSideContentBtn", {

		onInit: function () {
			oDynamicSideView = this.byId("DynamicSideContent");
			oOPSideContentBtn = this.byId("headerForTest").getSideContentButton();
		},
		onAfterRendering: function() {
			sCurrentBreakpoint = oDynamicSideView.getCurrentBreakpoint();
		},
		handleSideContentHide: function () {
			if (sCurrentBreakpoint === "S") {
				oDynamicSideView.toggle();
			} else {
				oDynamicSideView.setShowSideContent(false);
			}
			oOPSideContentBtn.setVisible(true);

			setTimeout(function () {
				this.byId("openSideContentBtn").focus();
			}.bind(this));
		},
		handleSCBtnPress: function (oEvent) {
			if (sCurrentBreakpoint === "S") {
				oDynamicSideView.toggle();
			} else {
				oDynamicSideView.setShowSideContent(true);
			}

			oOPSideContentBtn.setVisible(false);

			this.byId("closeSideContentBtn").focus();
		},
		updateToggleButtonState: function (oEvent) {
			sCurrentBreakpoint = oEvent.getParameter("currentBreakpoint");

			if (sCurrentBreakpoint === "S" || !oDynamicSideView.isSideContentVisible()) {
				oOPSideContentBtn.setVisible(true);
			} else {
				oOPSideContentBtn.setVisible(false);
			}
		}
	});
});
