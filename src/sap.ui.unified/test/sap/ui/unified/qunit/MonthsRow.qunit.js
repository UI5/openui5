/*global QUnit */

sap.ui.define([
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/base/i18n/Localization",
	"sap/ui/unified/calendar/MonthsRow",
	"sap/ui/unified/DateTypeRange",
	"sap/ui/unified/library",
	"sap/ui/core/tooltip/TooltipEnablement",
	"sap/ui/core/date/UI5Date"
], function (nextUIUpdate, Localization, MonthsRow, DateTypeRange, unifiedLibrary, TooltipEnablement, UI5Date) {
	"use strict";

	// set language to en-US, since we have specific language strings tested
	Localization.setLanguage("en_US");

	const CalendarDayType = unifiedLibrary.CalendarDayType;

	QUnit.module("MonthsRow — TooltipEnablement — special month cell tooltip", {
		beforeEach: async function() {
			this.oMonthsRow = new MonthsRow("mr-te", {
				startDate: UI5Date.getInstance(2024, 0, 1),
				date: UI5Date.getInstance(2024, 0, 1),
				months: 12,
				specialDates: [
					new DateTypeRange({
						startDate: UI5Date.getInstance(2024, 2, 15),
						type: CalendarDayType.Type01,
						tooltip: "Special Month"
					})
				]
			});
			this.oMonthsRow.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function() {
			this.oMonthsRow.destroy();
		}
	});

	QUnit.test("enhanced mode: cell tooltip moves into an invisible aria-describedby span", async function(assert) {
		// prepare
		this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
		this.oMonthsRow.invalidate();
		await nextUIUpdate();

		// act
		const oCell = this.oMonthsRow.getDomRef().querySelector(".sapUiCalItemType01");
		const sExpectedId = `${oCell.id}-invisibleTooltip`;
		const oSpan = document.getElementById(sExpectedId);

		// assert
		assert.notOk(oCell.getAttribute("title"), "no native title is rendered on the cell in enhanced mode");
		assert.ok(oSpan, "the invisible tooltip span is rendered");
		assert.strictEqual(oSpan.textContent, "Special Month", "the invisible tooltip span carries the special date tooltip text");
		assert.ok((oCell.getAttribute("aria-describedby") || "").indexOf(sExpectedId) > -1,
			"the cell aria-describedby references the invisible tooltip span");
	});

	QUnit.test("native mode: cell tooltip stays in the title attribute", async function(assert) {
		// prepare
		this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(false);
		this.oMonthsRow.invalidate();
		await nextUIUpdate();

		// act
		const oCell = this.oMonthsRow.getDomRef().querySelector(".sapUiCalItemType01");

		// assert
		assert.strictEqual(oCell.getAttribute("title"), "Special Month", "the native title carries the special date tooltip text");
		assert.notOk(document.getElementById(`${oCell.id}-invisibleTooltip`), "no invisible tooltip span is rendered in native mode");
	});
});
