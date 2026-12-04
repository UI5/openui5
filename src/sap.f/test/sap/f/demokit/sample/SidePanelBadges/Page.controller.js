sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/BadgeCustomData"
], function(Controller, BadgeCustomData) {

	"use strict";

	const PageController = Controller.extend("sap.f.sample.SidePanelBadges.Page", {

		onInit: function() {
			this.byId("itemInbox").addCustomData(new BadgeCustomData({ value: "28" }));
			this.byId("itemAlerts").addCustomData(new BadgeCustomData({ value: "" }));
			this.byId("itemReports").addCustomData(new BadgeCustomData({ value: "2", visible: false }));
			this.byId("itemActivity").addCustomData(new BadgeCustomData({ value: "" }));
			this.byId("itemCalendar").addCustomData(new BadgeCustomData({ value: "100" }));
			this.byId("itemPeople").addCustomData(new BadgeCustomData({ value: "" }));
			this.byId("itemAttachments").addCustomData(new BadgeCustomData({ value: "4" }));
			this.byId("itemSettings").addCustomData(new BadgeCustomData({ value: "" }));
			this.byId("itemFavorites").addCustomData(new BadgeCustomData({ value: "7" }));
			this.byId("itemHistory").addCustomData(new BadgeCustomData({ value: "" }));
		}
	});

	return PageController;
});
