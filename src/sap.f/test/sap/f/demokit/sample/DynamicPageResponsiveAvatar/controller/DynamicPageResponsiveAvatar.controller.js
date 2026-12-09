sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageToast",
	"sap/m/library",
	"sap/f/library"
], function (Controller, MessageToast, mobileLibrary, fLibrary) {
	"use strict";

	/*
	 * Controller for the responsive-Avatar DynamicPage. Points the view cannot show:
	 * - onInit attaches the breakpointChange event (since 1.147); the handler reads currentRange/currentWidth and
	 *   maps the range to an Avatar displaySize (Phone -> M, Tablet -> L, Desktop and DesktopExtraLarge -> XL).
	 * - The range names are compared against sap.f.DynamicPageMediaRange constants (not string literals) so the
	 *   mapping stays correct if the enum changes.
	 */
	var AvatarSize = mobileLibrary.AvatarSize;
	var DynamicPageMediaRange = fLibrary.DynamicPageMediaRange;

	return Controller.extend("sap.f.sample.DynamicPageResponsiveAvatar.controller.DynamicPageResponsiveAvatar", {

		onInit: function () {
			var oDynamicPage = this.byId("dynamicPageId");
			oDynamicPage.attachBreakpointChange(this.onBreakpointChange, this);
		},

		onBreakpointChange: function (oEvent) {
			var sCurrentRange = oEvent.getParameter("currentRange");
			var iCurrentWidth = oEvent.getParameter("currentWidth");

			// Update Avatar sizes
			this._updateAvatarSizes(sCurrentRange);

			// Show notification
			MessageToast.show("Media Range: " + sCurrentRange + " (" + iCurrentWidth + "px)");
		},

		_updateAvatarSizes: function (sCurrentRange) {
			var oHeaderAvatar = this.byId("headerAvatar");
			var oSnappedAvatar = this.byId("snappedAvatar");
			var sSize;

			// Map media range to Avatar size
			if (sCurrentRange === DynamicPageMediaRange.Phone) {
				sSize = AvatarSize.M;
			} else if (sCurrentRange === DynamicPageMediaRange.Tablet) {
				sSize = AvatarSize.L;
			} else {
				// Desktop and DesktopExtraLarge both use XL
				sSize = AvatarSize.XL;
			}

			// Update both avatars
			if (oHeaderAvatar) {
				oHeaderAvatar.setDisplaySize(sSize);
			}
			if (oSnappedAvatar) {
				oSnappedAvatar.setDisplaySize(sSize);
			}
		},

		handleLink1Press: function () {
			MessageToast.show("Home pressed");
		},

		handleLink2Press: function () {
			MessageToast.show("Examples pressed");
		},

		handleAvatarPress: function () {
			MessageToast.show("Avatar pressed");
		},

		toggleFooter: function () {
			var oDynamicPage = this.byId("dynamicPageId");
			oDynamicPage.setShowFooter(!oDynamicPage.getShowFooter());
		}
	});
});
