/*global QUnit */

sap.ui.define([
	"sap/ui/core/Lib",
    "sap/ui/qunit/utils/nextUIUpdate",
	"sap/base/i18n/Localization",
	"sap/ui/unified/calendar/TimesRow",
	"sap/ui/unified/DateTypeRange",
	"sap/ui/unified/library",
	"sap/ui/core/tooltip/TooltipEnablement",
	"sap/ui/core/date/UI5Date"
], function (Library, nextUIUpdate, Localization, TimesRow, DateTypeRange, unifiedLibrary, TooltipEnablement, UI5Date) {
	"use strict";

	const CalendarDayType = unifiedLibrary.CalendarDayType;

	// set language to en-US, since we have specific language strings tested
	Localization.setLanguage("en_US");

	QUnit.module("Long format type", {});

	QUnit.test("getFormatLong provides a datetime type format", function (assert) {
		var oTimesRow = new TimesRow();
		var getParentLocaleStub = this.stub(oTimesRow, "getParent").returns({getLocale: function (){ return "BG-bg"; }});
		var oFormatLong = oTimesRow._getFormatLong();

		// Assert
		assert.strictEqual(oFormatLong.type, "datetime", "formatLong should be of type dateTime");
		assert.strictEqual(oFormatLong.oFormatOptions.style, "long/short", "formatLong style shuld be of type long/short");

		// clean
		getParentLocaleStub.restore();
		oTimesRow.destroy();
	});

	QUnit.test("_fnInvisibleHintFactory", function(assert) {
		// prepare
		var oTimesRow = new TimesRow();
		var sText = Library.getResourceBundleFor("sap.m").getText("SLIDETILE_ACTIVATE");

		// act
		// assert
		assert.strictEqual(oTimesRow._fnInvisibleHintFactory().getText(), sText, "The invisible text is accurate");
	});

	QUnit.test("Time intervals have keyboard hint available", async function(assert) {
		// prepare
		var oTimesRow = new TimesRow();
		oTimesRow.placeAt("qunit-fixture");
		await nextUIUpdate();

		// act
		// assert
		assert.strictEqual(
			oTimesRow._fnInvisibleHintFactory().getId(),
			oTimesRow.getDomRef().querySelector(".sapUiCalItem").getAttribute("aria-describedby"),
			"Keyboard hint is added"
		);

		// clean
		oTimesRow.destroy();
	});

	QUnit.module("TimesRow — TooltipEnablement — special time cell tooltip", {
		beforeEach: async function() {
			this.oTimesRow = new TimesRow("tr-te", {
				startDate: UI5Date.getInstance(2024, 0, 15, 0, 0, 0),
				date: UI5Date.getInstance(2024, 0, 15, 0, 0, 0),
				items: 12,
				intervalMinutes: 60,
				specialDates: [
					new DateTypeRange({
						startDate: UI5Date.getInstance(2024, 0, 15, 2, 0, 0),
						type: CalendarDayType.Type01,
						tooltip: "Special Time"
					})
				]
			});
			this.oTimesRow.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function() {
			this.oTimesRow.destroy();
		}
	});

	QUnit.test("enhanced mode: cell tooltip moves into an invisible aria-describedby span", async function(assert) {
		// prepare
		this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
		this.oTimesRow.invalidate();
		await nextUIUpdate();

		// act
		const oCell = this.oTimesRow.getDomRef().querySelector(".sapUiCalItemType01");
		const sExpectedId = `${oCell.id}-invisibleTooltip`;
		const oSpan = document.getElementById(sExpectedId);

		// assert
		assert.notOk(oCell.getAttribute("title"), "no native title is rendered on the cell in enhanced mode");
		assert.ok(oSpan, "the invisible tooltip span is rendered");
		assert.strictEqual(oSpan.textContent, "Special Time", "the invisible tooltip span carries the special date tooltip text");
		assert.ok((oCell.getAttribute("aria-describedby") || "").indexOf(sExpectedId) > -1,
			"the cell aria-describedby references the invisible tooltip span");
	});

	QUnit.test("native mode: cell tooltip stays in the title attribute", async function(assert) {
		// prepare
		this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(false);
		this.oTimesRow.invalidate();
		await nextUIUpdate();

		// act
		const oCell = this.oTimesRow.getDomRef().querySelector(".sapUiCalItemType01");

		// assert
		assert.strictEqual(oCell.getAttribute("title"), "Special Time", "the native title carries the special date tooltip text");
		assert.notOk(document.getElementById(`${oCell.id}-invisibleTooltip`), "no invisible tooltip span is rendered in native mode");
	});
});