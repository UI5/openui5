/*global QUnit */

sap.ui.define([
	"sap/base/i18n/Formatting",
	"sap/base/i18n/Localization",
	"sap/ui/core/Element",
	"sap/ui/qunit/QUnitUtils",
	"sap/ui/unified/CalendarTimeInterval",
	"sap/ui/unified/CalendarLegend",
	"sap/ui/unified/CalendarLegendItem",
	"sap/ui/unified/DateRange",
	"sap/ui/unified/DateTypeRange",
	"sap/ui/unified/library",
	"sap/ui/core/format/DateFormat",
	"sap/ui/events/KeyCodes",
	"sap/ui/thirdparty/jquery",
	"sap/ui/core/date/UI5Date",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/core/Lib"
], function(Formatting, Localization, Element, qutils, CalendarTimeInterval, CalendarLegend, CalendarLegendItem, DateRange, DateTypeRange, unifiedLibrary, DateFormat, KeyCodes, jQuery, UI5Date, nextUIUpdate, Library) {
	"use strict";

	// set language to en-US, since we have specific language strings tested
	Localization.setLanguage("en_US");

	var CalendarDayType = unifiedLibrary.CalendarDayType;
	var bSelectFired = false;
	var oSelectedStartDate;
	var oSelectedEndDate;

	var handleSelect = function(oEvent){
		bSelectFired = true;
		var oCalendar = oEvent.oSource;
		var aSelectedDates = oCalendar.getSelectedDates();
		if (aSelectedDates.length > 0 ) {
			oSelectedStartDate = aSelectedDates[0].getStartDate();
			oSelectedEndDate = aSelectedDates[0].getEndDate();
		}
	};

	var bStartDateChanged = false;
	var handleStartDateChange = function(oEvent){
		bStartDateChanged = true;
	};

	var _assertFocus = function(oTarget, sMsg, assert) {
		var $activeElement = document.activeElement;
		assert.ok($activeElement, "There should be an active element. " +  sMsg);
		if ($activeElement) {
			assert.strictEqual($activeElement.id, oTarget.id, "Element with id: [" + oTarget.id + "] should be focused. " + sMsg);
		}
	};

	var oLegend = new CalendarLegend("Legend1", {
		items: [
			new CalendarLegendItem("T1", {type: CalendarDayType.Type01, text: "Type 1"}),
			new CalendarLegendItem("T2", {type: CalendarDayType.Type02, text: "Type 2"}),
			new CalendarLegendItem("T3", {type: CalendarDayType.Type03, text: "Type 3"}),
			new CalendarLegendItem("T4", {type: CalendarDayType.Type04, text: "Type 4"}),
			new CalendarLegendItem("T5", {type: CalendarDayType.Type05, text: "Type 5"}),
			new CalendarLegendItem("T6", {type: CalendarDayType.Type06, text: "Type 6"}),
			new CalendarLegendItem("T7", {type: CalendarDayType.Type07, text: "Type 7"}),
			new CalendarLegendItem("T8", {type: CalendarDayType.Type08, text: "Type 8"}),
			new CalendarLegendItem("T9", {type: CalendarDayType.Type09, text: "Type 9"}),
			new CalendarLegendItem("T10", {type: CalendarDayType.Type10, text: "Type 10"})
		]
	});

	var oFormatYyyyMMddHHmm = DateFormat.getInstance({pattern: "yyyyMMddHHmm"});
	//var oFormatTime = DateFormat.getTimeInstance({style: "short"});
	var oNow = UI5Date.getInstance();
	oNow.setMinutes(0); // to compare with interval starts

	QUnit.module("Rendering", {
		beforeEach: async function () {
			this.oCal1 = new CalendarTimeInterval("Cal1").placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			this.oCal3 = new CalendarTimeInterval("Cal3",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10"),
				items: 6,
				intervalMinutes: 30,
				singleSelection: false,
				pickerPopup: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "08", "45")}),
					new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "09", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "09", "45"), type: CalendarDayType.Type02, tooltip: "Text"})]
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal1.destroy();
			this.oCal2.destroy();
			this.oCal3.destroy();
		}
	});

	QUnit.test("rendered times", function(assert) {
		var $TimesRow = Element.getElementById("Cal1").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(aItems.length, 12, "Calendar1: 12 items rendered");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), oFormatYyyyMMddHHmm.format(oNow), "Calendar1: curent item is now");
		assert.ok(!jQuery("#Cal1--TimesRow-Head").get(0), "Calendar1: no hader line rendered");

		$TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(aItems.length, 24, "Calendar2: 24 items rendered");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201508130800", "Calendar2: first item");
		assert.equal(jQuery(aItems[0]).text(), "8AM", "Calendar2: first item text");
		assert.equal(jQuery(aItems[1]).text(), "10", "Calendar2: second item text");
		assert.ok(jQuery("#Cal2--TimesRow-Head").get(0), "Calendar2: hader line rendered");
		var aHeaders = jQuery("#Cal2--TimesRow-Head").children();
		assert.equal(aHeaders.length, 3, "Calendar2: 3 days in header");
		assert.equal(jQuery(aHeaders[0]).text(), "Aug 13, 2015", "Calendar2: text of first day");

		$TimesRow = Element.getElementById("Cal3").getAggregation("timesRow").$();
		aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(aItems.length, 6, "Calendar3: 6 items rendered");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201508130800", "Calendar3: first item");
		assert.equal(jQuery(aItems[0]).text(), "8:00AM", "Calendar3: first item text");
		assert.equal(jQuery(aItems[1]).text(), "8:30", "Calendar3: second item text");
	});

	QUnit.test("Header", function(assert) {
		const oLocalDate = this.oCal1._getLocaleData();
		const oCal1StartDate = this.oCal1._getFocusedDate();
		const oCal1StartDateMonth = oLocalDate.getMonthsStandAlone("wide")[oCal1StartDate.getUTCMonth()];
		const oCal1StartDateYear = this.oCal1._oYearFormat.format(oCal1StartDate, true);
		const oCal1Date = oCal1StartDate.getUTCDate().toString();
		const oResourceBundle = Library.getResourceBundleFor("sap.m");
		const oCall1Button0 = jQuery("#Cal1--Head-B0");
		const oCall1Button1 = jQuery("#Cal1--Head-B1");
		const oCall1Button2 = jQuery("#Cal1--Head-B2");
		const oCall2Button0 = jQuery("#Cal2--Head-B0");
		const oCall2Button1 = jQuery("#Cal2--Head-B1");
		const oCall2Button2 = jQuery("#Cal2--Head-B2");

		assert.ok(oCall1Button0.get(0), "Calendar1: day button shown");
		assert.equal(oCall1Button0.attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} ${oCal1Date}`, "Calendar1: day button aria-label");
		assert.ok(oCall1Button1.get(0), "Calendar1: month button shown");
		assert.equal(oCall1Button1.attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} ${oCal1StartDateMonth}`, "Calendar1: month button aria-label");
		assert.ok(oCall1Button2.get(0), "Calendar1: year button shown");
		assert.equal(oCall1Button2.attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} ${oCal1StartDateYear}`, "Calendar1: year button aria-label");
		assert.equal(oCall2Button0.text(), "13", "Calendar2: 13 as day shown");
		assert.equal(oCall2Button0.attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 13`, "Calendar2: day button aria-label");
		assert.equal(oCall2Button1.text(), "August", "Calendar2: August as month shown");
		assert.equal(oCall2Button1.attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} August`, "Calendar2: month button aria-label");
		assert.equal(oCall2Button2.text(), "2015", "Calendar2: year 2015 shown");
		assert.equal(oCall2Button2.attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2015`, "Calendar2: year button aria-label");
	});

	QUnit.test("Header aria-labels update when startDate changes", async function(assert) {
		const oResourceBundle = Library.getResourceBundleFor("sap.m");

		// Arrange: Cal2 starts on Aug 13, 2015
		assert.equal(jQuery("#Cal2--Head-B0").attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 13`, "Before change: day button aria-label is 13");
		assert.equal(jQuery("#Cal2--Head-B1").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} August`, "Before change: month button aria-label is August");
		assert.equal(jQuery("#Cal2--Head-B2").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2015`, "Before change: year button aria-label is 2015");

		// Act: change startDate to March 5, 2020
		this.oCal2.setStartDate(UI5Date.getInstance("2020", "2", "5", "0", "0", "0"));
		await nextUIUpdate();

		// Assert: aria-labels reflect the new date
		assert.equal(jQuery("#Cal2--Head-B0").attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 5`, "After change: day button aria-label is 5");
		assert.equal(jQuery("#Cal2--Head-B1").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} March`, "After change: month button aria-label is March");
		assert.equal(jQuery("#Cal2--Head-B2").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2020`, "After change: year button aria-label is 2020");
	});

	QUnit.test("Header in Japaneese", async function(assert) {
		var sCurrentLanguage = Localization.getLanguage(),
			oCalJ;

		try {
			Localization.setLanguage("ja_JP");

			oCalJ = new CalendarTimeInterval("CalJp",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10")
			}).placeAt("qunit-fixture");
			await nextUIUpdate();

			var oHeader = Element.getElementById("CalJp--Head").$()[0],
				oLeftContent = oHeader.querySelector("#CalJp--Head-contentLeft");

			assert.strictEqual(oLeftContent.children[0].id, "CalJp--Head-B2", "Calendar: year button is shown first");
			assert.strictEqual(oLeftContent.children[1].id, "CalJp--Head-B1", "Calendar: month button is shown second");
			assert.strictEqual(oLeftContent.children[2].id, "CalJp--Head-B0", "Calendar: day button is shown third");

			assert.equal(jQuery("#CalJp--Head-B0").text(), "13日", "Calendar: 13日 as day shown");
			assert.equal(jQuery("#CalJp--Head-B1").text(), "8月", "Calendar: 8月 (August) as month shown");
			assert.equal(jQuery("#CalJp--Head-B2").text(), "2015年", "Calendar: year 2015年  shown");

			const oResourceBundle = Library.getResourceBundleFor("sap.m");
			assert.equal(jQuery("#CalJp--Head-B0").attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 13日`, "Calendar: day button aria-label includes formatted day");
			assert.equal(jQuery("#CalJp--Head-B1").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} 8月`, "Calendar: month button aria-label includes month name");
			assert.equal(jQuery("#CalJp--Head-B2").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2015年`, "Calendar: year button aria-label includes formatted year");
		} finally {
			if (oCalJ) {
				oCalJ.destroy();
			}
			Localization.setLanguage(sCurrentLanguage);
		}
	});

	QUnit.test("Header in Chinese", async function(assert) {
		var sCurrentLanguage = Localization.getLanguage(),
			oCalJ;

		try {
			Localization.setLanguage("zh_CN");

			oCalJ = new CalendarTimeInterval("CalZh",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10")
			}).placeAt("qunit-fixture");
			await nextUIUpdate();

			var oHeader = Element.getElementById("CalZh--Head").$()[0],
				oLeftContent = oHeader.querySelector("#CalZh--Head-contentLeft");

			assert.strictEqual(oLeftContent.children[0].id, "CalZh--Head-B2", "Calendar: year button is shown first");
			assert.strictEqual(oLeftContent.children[1].id, "CalZh--Head-B1", "Calendar: month button is shown second");
			assert.strictEqual(oLeftContent.children[2].id, "CalZh--Head-B0", "Calendar: day button is shown third");

			assert.equal(jQuery("#CalZh--Head-B0").text(), "13日", "Calendar: 13日 as day shown");
			assert.equal(jQuery("#CalZh--Head-B1").text(), "八月", "Calendar: 八月 (August) as month shown");
			assert.equal(jQuery("#CalZh--Head-B2").text(), "2015年", "Calendar: year 2015年  shown");

			const oResourceBundle = Library.getResourceBundleFor("sap.m");
			assert.equal(jQuery("#CalZh--Head-B0").attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 13日`, "Calendar: day button aria-label includes formatted day");
			assert.equal(jQuery("#CalZh--Head-B1").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} 八月`, "Calendar: month button aria-label includes month name");
			assert.equal(jQuery("#CalZh--Head-B2").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2015年`, "Calendar: year button aria-label includes formatted year");
		} finally {
			if (oCalJ) {
				oCalJ.destroy();
			}
			Localization.setLanguage(sCurrentLanguage);
		}
	});

	QUnit.test("Japaneese language none case sensitive test", async function(assert) {
		var sCurrentLanguage = Localization.getLanguage(),
			oCalJ;

		try {
			Localization.setLanguage("JA");

			oCalJ = new CalendarTimeInterval("CalJa",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10")
			}).placeAt("qunit-fixture");
			await nextUIUpdate();

			var oHeader = Element.getElementById("CalJa--Head").$()[0],
				oLeftContent = oHeader.querySelector("#CalJa--Head-contentLeft");

			assert.strictEqual(oLeftContent.children[0].id, "CalJa--Head-B2", "Calendar: year button is shown first");
			assert.strictEqual(oLeftContent.children[1].id, "CalJa--Head-B1", "Calendar: month button is shown second");
			assert.strictEqual(oLeftContent.children[2].id, "CalJa--Head-B0", "Calendar: day button is shown third");

			assert.equal(jQuery("#CalJa--Head-B0").text(), "13日", "Calendar: 13日 as day shown");
			assert.equal(jQuery("#CalJa--Head-B1").text(), "8月", "Calendar: 8月 (August) as month shown");
			assert.equal(jQuery("#CalJa--Head-B2").text(), "2015年", "Calendar: year 2015年  shown");

			const oResourceBundle = Library.getResourceBundleFor("sap.m");
			assert.equal(jQuery("#CalJa--Head-B0").attr("aria-label"), `${oResourceBundle.getText("DATETIMEPICKER_DATE")} 13日`, "Calendar: day button aria-label includes formatted day");
			assert.equal(jQuery("#CalJa--Head-B1").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_MONTH")} 8月`, "Calendar: month button aria-label includes month name");
			assert.equal(jQuery("#CalJa--Head-B2").attr("aria-label"), `${oResourceBundle.getText("MOBISCROLL_YEAR")} 2015年`, "Calendar: year button aria-label includes formatted year");
		} finally {
			if (oCalJ) {
				oCalJ.destroy();
			}
			Localization.setLanguage(sCurrentLanguage);
		}
	});

	QUnit.test("width", function(assert) {
		assert.ok(!jQuery("#Cal1").attr("style"), "Calendar1: no width set");
		assert.equal(jQuery("#Cal2").css("width"), "1500px", "Calendar2: width set");
	});

	QUnit.test("selected days", function(assert) {
		assert.ok(!jQuery("#Cal2--TimesRow-201508130800").hasClass("sapUiCalItemSel"), "20150813-0800 is not selected");
		assert.ok(jQuery("#Cal2--TimesRow-201508131000").hasClass("sapUiCalItemSel"), "20150813-1000 is selected");
		assert.ok(jQuery("#Cal2--TimesRow-201508131000").hasClass("sapUiCalItemSelStart"), "20150813-1000 is selection start");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131000").hasClass("sapUiCalItemSelBetween"), "20150813-1000 is not selected between");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131000").hasClass("sapUiCalItemSelEnd"), "20150813-1000 is not selection end");
		assert.ok(jQuery("#Cal2--TimesRow-201508131200").hasClass("sapUiCalItemSel"), "20150813-1200 is selected");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131200").hasClass("sapUiCalItemSelStart"), "20150813-1200 is not selection start");
		assert.ok(jQuery("#Cal2--TimesRow-201508131200").hasClass("sapUiCalItemSelBetween"), "20150813-1200 is selected between");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131200").hasClass("sapUiCalItemSelEnd"), "20150813-1200 is not selection end");
		assert.ok(jQuery("#Cal2--TimesRow-201508131400").hasClass("sapUiCalItemSel"), "20150813-1400 is selected");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131400").hasClass("sapUiCalItemSelStart"), "20150813-1400 is not selection start");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131400").hasClass("sapUiCalItemSelBetween"), "20150813-1400 is not selected between");
		assert.ok(jQuery("#Cal2--TimesRow-201508131400").hasClass("sapUiCalItemSelEnd"), "20150813-1400 is selection end");
		assert.ok(!jQuery("#Cal2--TimesRow-201508131600").hasClass("sapUiCalItemSel"), "20150813-1600 is not selected");

		assert.ok(!jQuery("#Cal3--TimesRow-201508130800").hasClass("sapUiCalItemSel"), "20150813-0800 is not selected");
		assert.ok(jQuery("#Cal3--TimesRow-201508130830").hasClass("sapUiCalItemSel"), "20150813-0830 is selected");
		assert.ok(!jQuery("#Cal3--TimesRow-201508130900").hasClass("sapUiCalItemSel"), "20150813-0900 is not selected");
		assert.ok(jQuery("#Cal3--TimesRow-201508131000").hasClass("sapUiCalItemSel"), "20150813-1000 is selected");
	});

	QUnit.test("special days", function(assert) {
		assert.ok(!jQuery("#Cal2--TimesRow-201508131200").hasClass("sapUiCalItemType02"), "20150813-1200 is not special month of Type02");
		assert.ok(jQuery("#Cal2--TimesRow-201508131400").hasClass("sapUiCalItemType02"), "20150813-1400 is special month of Type02");
		assert.equal(jQuery("#Cal2--TimesRow-201508131400").attr("title"), "Text", "20150813-1400 has special days tooltip");
		// \u202f is a Narrow No-Break Space which has been introduced with CLDR version 43
		assert.equal(jQuery("#Cal2--TimesRow-201508131400").attr("aria-label"), "August 13, 2015, 2:00\u202fPM; Type 2", "20150813-1400 aria-label");
		assert.ok(jQuery("#Cal2--TimesRow-201508131600").hasClass("sapUiCalItemType02"), "20150813-1600 is special month of Type02");
		assert.ok(jQuery("#Cal2--TimesRow-201508131800").hasClass("sapUiCalItemType02"), "20150813-1800 is special month of Type02");
		assert.ok(!jQuery("#Cal2--TimesRow-201508132000").hasClass("sapUiCalItemType02"), "20150813-2000 is not special month of Type02");
		assert.equal(jQuery("#Cal2--TimesRow-201508132000").attr("aria-label"), "August 13, 2015, 8:00\u202fPM", "20150813-2000 aria-label");

		assert.ok(jQuery("#Cal2--TimesRow-201508140000").hasClass("sapUiCalItemType01"), "20150814-0000 is special month of Type01");
		assert.ok(jQuery("#Cal2--TimesRow-201508140200").hasClass("sapUiCalItemType01"), "20150814-0200 is special month of Type01");
		assert.ok(jQuery("#Cal2--TimesRow-201508140400").hasClass("sapUiCalItemType01"), "20150814-0400 is special month of Type01");
		assert.ok(jQuery("#Cal2--TimesRow-201508140600").hasClass("sapUiCalItemType01"), "20150814-0600 is special month of Type01");

		assert.ok(!jQuery("#Cal3--TimesRow-201508130830").hasClass("sapUiCalItemType02"), "20150813-0830 is not special month of Type02");
		assert.ok(jQuery("#Cal3--TimesRow-201508130900").hasClass("sapUiCalItemType02"), "20150813-0900 is special month of Type02");
		assert.equal(jQuery("#Cal3--TimesRow-201508130930").attr("title"), "Text", "20150813-0930 has special days tooltip");
		assert.ok(!jQuery("#Cal3--TimesRow-201508131000").hasClass("sapUiCalItemType02"), "20150813-1000 is not special month of Type02");
	});

	QUnit.test("Wrapper of hour cells has role row", function (assert) {
		// Arrange
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();

		// Assert
		assert.equal($TimesRow.find(".sapUiCalItems").attr("role"), "row", "The hour cell's wrapper has role row");
	});

	QUnit.test("Time interval root element accessibility semantics", async function(assert) {
		// prepare
		var oCal = new CalendarTimeInterval(),
			oCalDomRef;

		oCal.placeAt("qunit-fixture");
		await nextUIUpdate();

		oCalDomRef = oCal.getDomRef();

		// act
		// assert
		assert.strictEqual(oCalDomRef.getAttribute("aria-roledescription"), "Calendar", "aria-roledescription attribute corretly set");
		assert.strictEqual(oCalDomRef.getAttribute("role"), "group", "role attribute corretly set");

		// clean
		oCal.destroy();
	});

	QUnit.module("change date via API", {
		beforeEach: async function () {
			this.oCal1 = new CalendarTimeInterval("Cal1",{
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal1.destroy();
			this.oCal2.destroy();
		}
	});
	QUnit.test("setStartDate", async function(assert) {
		this.oCal1.setStartDate(UI5Date.getInstance("2015", "2", "10", "10", "10"));
		await nextUIUpdate();
		var $TimesRow = Element.getElementById("Cal1").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		await nextUIUpdate();
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201503101000", "Calendar1: new start time");
		assert.equal(jQuery("#Cal1--Head-B0").text(), "10", "Calendar1: 10 as day shown");
		assert.equal(jQuery("#Cal1--Head-B1").text(), "March", "Calendar1: March as month shown");
		assert.equal(jQuery("#Cal1--Head-B2").text(), "2015", "Calendar1: year 2015 shown");
	});

	QUnit.test("focusDate", async function(assert) {
		this.oCal2.focusDate(UI5Date.getInstance("2015", "7", "13", "10", "10"));
		var oStartDate = this.oCal2.getStartDate();
		await nextUIUpdate();
		assert.equal(oFormatYyyyMMddHHmm.format(oStartDate), "201508130857", "Calendar2: start date not changed");
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201508130800", "Calendar2: rendered start item not changed");
		assert.equal(jQuery(aItems[1]).attr("tabindex"), "0", "Calendar2: second item has focus");

		this.oCal2.focusDate(UI5Date.getInstance("2015", "3", "11", "11", "11"));
		await nextUIUpdate();
		oStartDate = this.oCal2.getStartDate();
		assert.equal(oFormatYyyyMMddHHmm.format(oStartDate), "201504110800", "Calendar2: new start date");
		aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201504110800", "Calendar2: new start item rendered");
		assert.equal(jQuery(aItems[1]).attr("tabindex"), "0", "Calendar2: second item still has focus");

		assert.equal(jQuery("#Cal2--Head-B0").text(), "11", "Calendar2: 11 as day shown");
		assert.equal(jQuery("#Cal2--Head-B1").text(), "April", "Calendar2: April as month shown");
		assert.equal(jQuery("#Cal2--Head-B2").text(), "2015", "Calendar2: year 2015 shown");
	});

	QUnit.module("change time via navigation", {
		beforeEach: async function () {
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "3", "11", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal2.destroy();
		}
	});
	QUnit.test("next/prev items", async function(assert) {
		bStartDateChanged = false;
		var aItems = this.oCal2.$().find("#Cal2--TimesRow-201504111000");
		aItems[0].focus();
		qutils.triggerEvent("click", "Cal2--Head-next");
		await nextUIUpdate();
		assert.ok(bStartDateChanged, "Calendar2: startDateChangeEvent fired");
		var oStartDate = this.oCal2.getStartDate();
		assert.equal(oFormatYyyyMMddHHmm.format(oStartDate), "201504130800", "Calendar2: new start date");
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201504130800", "Calendar2: new start item rendered");
		assert.equal(jQuery(aItems[1]).attr("tabindex"), "0", "Calendar2: second item still has focus");

		bStartDateChanged = false;
		qutils.triggerEvent("click", "Cal2--Head-prev");
		await nextUIUpdate();
		assert.ok(bStartDateChanged, "Calendar2: startDateChangeEvent fired");
		oStartDate = this.oCal2.getStartDate();
		assert.equal(oFormatYyyyMMddHHmm.format(oStartDate), "201504110800", "Calendar2: new start date");
		aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201504110800", "Calendar2: new start item rendered");
		assert.equal(jQuery(aItems[1]).attr("tabindex"), "0", "Calendar2: second item still has focus");
	});


	QUnit.test("After Rerendering, last focused hour is still focused", async function(assert) {
		//Prepare
		var oCalendarTimeInt = new CalendarTimeInterval();
		oCalendarTimeInt.placeAt("qunit-fixture");
		await nextUIUpdate();

		var $timesRow = oCalendarTimeInt.getAggregation("timesRow").$();
		var aTimes = $timesRow.find(".sapUiCalItem");
		aTimes[1].focus();

		//Act
		oCalendarTimeInt.invalidate();
		await nextUIUpdate();

		//Assert
		_assertFocus(aTimes[1], "Calendar: after rerendering  second hour still has focus", assert);
		oCalendarTimeInt.destroy();
	});

	QUnit.test("After Rerendering, the focus is not stolen from an external control (i.e. a button)", async function(assert) {

		//Prepare
		var oCalendarTimeInt = new CalendarTimeInterval(),
			oExternalControl = new CalendarTimeInterval("extControl"),
			oElementToFocus;

		oCalendarTimeInt.placeAt("qunit-fixture");
		oExternalControl.placeAt("qunit-fixture");
		await nextUIUpdate();

		// Get the focusable B1 button from the external CalendarTimeInterval, since CTI itself isn't focusable.
		oElementToFocus = oExternalControl.getAggregation("header").getDomRef("B1");
		oElementToFocus.focus();

		_assertFocus(oElementToFocus, "Prerequisites check: 'extControl' (another MonthInterval) should be focused", assert);

		//Act
		oCalendarTimeInt.invalidate();
		await nextUIUpdate();

		//Assert
		_assertFocus(oElementToFocus, "After rerendering, the focus should stay on the 'extControl' (TimeInterval)", assert);
		oCalendarTimeInt.destroy();
		oExternalControl.destroy();
	});

	QUnit.module("Day Picker", {
		beforeEach: async function () {
			this.oCal1 = new CalendarTimeInterval("Cal1",{
				startDate: UI5Date.getInstance("2015", "2", "10", "10", "10", "00"),
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "2", "10", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal1.destroy();
			this.oCal2.destroy();
		}
	});
	QUnit.test("displayed days", async function(assert) {
		assert.ok(!jQuery("#Cal1--DatesRow").get(0), "Calendar1: Day picker not initial rendered");
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal1--DatesRow").get(0), "Calendar1: Day picker rendered");
		assert.equal(jQuery("#Cal1--DatesRow").parent().attr("id"), "Cal1-content", "Calendar1: Day picker rendered in Calendar");
		assert.ok(jQuery(jQuery("#Cal1--DatesRow").get(0)).is(":visible"), "Calendar1: Day picker visible");
		var $DatesRow = Element.getElementById("Cal1").getAggregation("datesRow").$();
		var aDays = $DatesRow.find(".sapUiCalItem");
		assert.equal(aDays.length, 18, "Calendar1: 18 days rendered");
		assert.equal(jQuery(aDays[0]).text(), "1", "Calendar1: first displayed day");
		assert.equal(jQuery(aDays[9]).attr("tabindex"), "0", "Calendar1: 10. displayed day is focused");
		assert.ok(jQuery(aDays[9]).hasClass("sapUiCalItemSel"), "Calendar1: 10. displayed day is selected");

		assert.ok(!jQuery("#Cal2--DatesRow").get(0), "Calendar2: Day picker not initial rendered");
		qutils.triggerEvent("click", "Cal2--Head-B0");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal2--DatesRow").get(0), "Calendar2: Day picker rendered");
		assert.ok(jQuery(jQuery("#Cal2--DatesRow").get(0)).is(":visible"), "Calendar2: Day picker visible");
		$DatesRow = Element.getElementById("Cal2").getAggregation("datesRow").$();
		aDays = $DatesRow.find(".sapUiCalItem");
		assert.equal(aDays.length, 31, "Calendar2: 31 days (full month) rendered");
		assert.equal(jQuery(aDays[0]).text(), "1", "Calendar2: first displayed day");
		assert.equal(jQuery(aDays[9]).attr("tabindex"), "0", "Calendar2: 11. displayed day is focused");
		assert.ok(jQuery(aDays[9]).hasClass("sapUiCalItemSel"), "Calendar2: 11. displayed day is selected");
	});

	QUnit.test("change block", async function(assert) {
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal1--Head-prev").hasClass("sapUiCalDsbl"), "Calendar1: previous button disabled");
		assert.ok(!jQuery("#Cal1--Head-next").hasClass("sapUiCalDsbl"), "Calendar1: next button enabled");
		qutils.triggerEvent("click", "Cal1--Head-next");
		await nextUIUpdate();
		assert.ok(!jQuery("#Cal1--Head-prev").hasClass("sapUiCalDsbl"), "Calendar1: previous button enabled");
		assert.ok(jQuery("#Cal1--Head-next").hasClass("sapUiCalDsbl"), "Calendar1: next button disabled");
		var $DatesRow = Element.getElementById("Cal1").getAggregation("datesRow").$();
		var aDays = $DatesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aDays[0]).text(), "14", "Calendar1: first displayed day");
		assert.equal(jQuery(aDays[14]).attr("tabindex"), "0", "Calendar1: 14. displayed day is focused");
	});

	QUnit.test("select day", async function(assert) {
		qutils.triggerEvent("click", "Cal2--Head-B0");
		await nextUIUpdate();
		bStartDateChanged = false;
		var $NewDay = jQuery("#Cal2--DatesRow-20150304"); // use keybord to select day to prevent event processing from ItemNavigation
		$NewDay.trigger("focus");
		qutils.triggerKeydown($NewDay.get(0), KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.equal(jQuery("#Cal2--Head-B0").text(), "4", "Calendar2: day 4 shown");
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201503040800", "Calendar2: new start item");
		assert.ok(bStartDateChanged, "Calendar2: startDateChangeEvent fired");
	});

	QUnit.test("Selecting a date from previous month", async function(assert) {
		//Prepare
		var oCalendarTimeInt = new CalendarTimeInterval("CTI", {
				startDate: UI5Date.getInstance("2018", "10", "01"),
				pickerPopup: true
			}).placeAt("qunit-fixture"),
			oCalendar = oCalendarTimeInt._getCalendar(),
			oLastDateOfOct = UI5Date.getInstance("2018", "09", "31");

		await nextUIUpdate();

		// Act
		oCalendar.addSelectedDate(new DateRange({startDate: oLastDateOfOct}));
		oCalendar.fireSelect();

		// Assert
		assert.strictEqual(oCalendarTimeInt.getStartDate().getTime(), oLastDateOfOct.getTime(), "startDate correct");

		// Clean
		oCalendarTimeInt.destroy();
	});

	QUnit.test("Selecting a date from next month", async function(assert) {
		//Prepare
		var oCalendarTimeInt = new CalendarTimeInterval("CTI", {
				startDate: UI5Date.getInstance("2018", "00", "31"),
				pickerPopup: true
			}).placeAt("qunit-fixture"),
			oCalendar = oCalendarTimeInt._getCalendar(),
			oFirstDateOfFeb = UI5Date.getInstance("2018", "01", "01");

		await nextUIUpdate();

		// Act
		oCalendar.addSelectedDate(new DateRange({startDate: oFirstDateOfFeb}));
		oCalendar.fireSelect();

		// Assert
		assert.strictEqual(oCalendarTimeInt.getStartDate().getTime(), oFirstDateOfFeb.getTime(), "startDate correct");

		// Clean
		oCalendarTimeInt.destroy();
	});

	QUnit.module("WeeksRow", {
		beforeEach: async function () {
			this.oCal1 = new CalendarTimeInterval("Cal1",{
				startDate: UI5Date.getInstance("2015", "2", "10", "10", "10", "00"),
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "2", "10", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal1.destroy();
			this.oCal2.destroy();
		}
	});

	QUnit.test("WeeksRow is initialized", function(assert) {
		// Assert
		assert.ok(this.oCal1.getAggregation("weeksRow"), "Calendar1: WeeksRow aggregation exists");
		assert.ok(this.oCal2.getAggregation("weeksRow"), "Calendar2: WeeksRow aggregation exists");
		assert.strictEqual(this.oCal1.getAggregation("weeksRow").getMetadata().getName(), "sap.ui.unified.calendar.WeeksRow",
			"Calendar1: WeeksRow is of correct type");
		assert.strictEqual(this.oCal2.getAggregation("weeksRow").getMetadata().getName(), "sap.ui.unified.calendar.WeeksRow",
			"Calendar2: WeeksRow is of correct type");
	});

	QUnit.test("WeeksRow is not visible initially", function(assert) {
		// Assert
		assert.notOk(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is not visible initially");
		assert.notOk(this.oCal2.getAggregation("weeksRow").getVisible(), "Calendar2: WeeksRow is not visible initially");

		var oCal1WeeksRow = document.querySelector("#Cal1-WeeksRow");
		var oCal2WeeksRow = document.querySelector("#Cal2-WeeksRow");
		assert.notOk(oCal1WeeksRow && window.getComputedStyle(oCal1WeeksRow).display !== "none", "Calendar1: WeeksRow is not rendered as visible");
		assert.notOk(oCal2WeeksRow && window.getComputedStyle(oCal2WeeksRow).display !== "none", "Calendar2: WeeksRow is not rendered as visible");
	});

	QUnit.test("WeeksRow is visible when day picker is shown", async function(assert) {
		// Act - open day picker
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();

		// Assert
		assert.ok(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is visible when day picker is shown");

		var oCal1WeeksRow = document.querySelector("#Cal1-WeekNumbersRow");
		assert.ok(oCal1WeeksRow && window.getComputedStyle(oCal1WeeksRow).display !== "none", "Calendar1: WeeksRow is rendered as visible");

		// Act - open day picker for Cal2
		qutils.triggerEvent("click", "Cal2--Head-B0");
		await nextUIUpdate();

		// Assert
		assert.ok(this.oCal2.getAggregation("weeksRow").getVisible(), "Calendar2: WeeksRow is visible when day picker is shown");

		var oCal2WeeksRow = document.querySelector("#Cal2-WeekNumbersRow");
		assert.ok(oCal2WeeksRow && window.getComputedStyle(oCal2WeeksRow).display !== "none", "Calendar2: WeeksRow is rendered as visible");
	});

	QUnit.test("WeeksRow is hidden when switching to month picker", async function(assert) {
		// Arrange - open day picker first
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();
		assert.ok(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is visible with day picker");

		// Act - switch to month picker
		qutils.triggerEvent("click", "Cal1--Head-B1");
		await nextUIUpdate();

		// Assert
		assert.notOk(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is hidden when month picker is shown");

		var oCal1WeeksRow = document.querySelector("#Cal1-WeekNumbersRow");
		assert.notOk(oCal1WeeksRow && window.getComputedStyle(oCal1WeeksRow).display !== "none", "Calendar1: WeeksRow is not rendered as visible");
	});

	QUnit.test("WeeksRow is hidden when switching to year picker", async function(assert) {
		// Arrange - open day picker first
		qutils.triggerEvent("click", "Cal2--Head-B0");
		await nextUIUpdate();
		assert.ok(this.oCal2.getAggregation("weeksRow").getVisible(), "Calendar2: WeeksRow is visible with day picker");

		// Act - switch to year picker
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();

		// Assert
		assert.notOk(this.oCal2.getAggregation("weeksRow").getVisible(), "Calendar2: WeeksRow is hidden when year picker is shown");

		var oCal2WeeksRow = document.querySelector("#Cal2-WeekNumbersRow");
		assert.notOk(oCal2WeeksRow && window.getComputedStyle(oCal2WeeksRow).display !== "none", "Calendar2: WeeksRow is not rendered as visible");
	});

	QUnit.test("WeeksRow is hidden when returning to time picker", async function(assert) {
		// Arrange - open day picker first
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();
		assert.ok(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is visible with day picker");

		// Act - click on day button again to return to time picker
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();

		// Assert
		assert.notOk(this.oCal1.getAggregation("weeksRow").getVisible(), "Calendar1: WeeksRow is hidden when returning to time picker");

		var oCal1WeeksRow = document.querySelector("#Cal1-WeekNumbersRow");
		assert.notOk(oCal1WeeksRow && window.getComputedStyle(oCal1WeeksRow).display !== "none", "Calendar1: WeeksRow is not rendered as visible");
	});

	QUnit.test("WeeksRow is rendered in DOM", async function(assert) {
		// Act - open day picker
		qutils.triggerEvent("click", "Cal1--Head-B0");
		await nextUIUpdate();

		// Assert
		var oWeeksRowElement = document.querySelector("#Cal1-WeekNumbersRow");
		assert.ok(oWeeksRowElement, "Calendar1: WeekNumbersRow element exists in DOM");
		assert.ok(oWeeksRowElement.classList.contains("sapUiCalWeeksRow"), "Calendar1: WeekNumbersRow has correct CSS class");

		// Check that week numbers container is present
		var oWeeksContainer = oWeeksRowElement.querySelector(".sapUiCalRowWeekNumbers");
		assert.ok(oWeeksContainer, "Calendar1: Week numbers container exists");
	});

	QUnit.test("Time cells have correct aria-describedby with week numbers", async function(assert) {
		// Prepare - CalendarTimeInterval with week numbers enabled
		const oCal = new CalendarTimeInterval("CalTimeWithWeeks", {
			startDate: UI5Date.getInstance(2015, 0, 1, 8, 0, 0), // Thursday, Jan 1, 2015, 8:00 AM
			items: 12,
			intervalMinutes: 60,
			showWeekNumbers: true
		});
		oCal.placeAt("qunit-fixture");
		await nextUIUpdate();

		// First, we need to open the day picker to activate week numbers
		qutils.triggerEvent("click", "CalTimeWithWeeks--Head-B0");
		await nextUIUpdate();

		// Act - get all day cells and collect all week-related aria-describedby IDs
		const $Calendar = Element.getElementById("CalTimeWithWeeks").getDomRef();
		const aDays = $Calendar.querySelectorAll(".sapUiCalItem");
		const aAllWeekNumberIds = new Set();

		// Assert
		assert.ok(aDays.length > 0, "Days are rendered in calendar picker");

		// Iterate through all day cells to collect week number references
		for (let i = 0; i < aDays.length; i++) {
			const sAriaDescribedBy = aDays[i].getAttribute("aria-describedby");

			if (sAriaDescribedBy) {
				const aDescribedByIds = sAriaDescribedBy.split(" ");

				for (let j = 0; j < aDescribedByIds.length; j++) {
					const sId = aDescribedByIds[j];
					// Check if this ID references a week number element
					if (sId.includes("CalTimeWithWeeks-WeekNumbersRow-week-") && sId.includes("-text")) {
						aAllWeekNumberIds.add(sId);
					}
				}
			}
		}
		// Verify we found week number references
		assert.ok(aAllWeekNumberIds.size > 0, "Week number IDs were found in aria-describedby attributes (found " + aAllWeekNumberIds.size + " unique week(s))");

		// Verify each referenced week number element exists in the DOM
		const aWeekNumberIdsArray = Array.from(aAllWeekNumberIds);
		for (let k = 0; k < aWeekNumberIdsArray.length; k++) {
			const sWeekId = aWeekNumberIdsArray[k];
			const oElement = document.getElementById(sWeekId);
			assert.ok(oElement, "Week number element with ID '" + sWeekId + "' exists in the DOM");

			// Additionally verify it has the expected content
			if (oElement) {
				assert.ok(oElement.textContent.length > 0, "Week number element '" + sWeekId + "' has text content: '" + oElement.textContent + "'");
			}
		}

		// Clean up
		oCal.destroy();
	});

	QUnit.module("Month Picker", {
		beforeEach: async function () {
			this.oCal = new CalendarTimeInterval("Cal1",{
				startDate: UI5Date.getInstance("2015", "2", "10", "10", "57", "10"),
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "2", "10", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal.destroy();
			this.oCal2.destroy();
		}
	});
	QUnit.test("displayed months", async function(assert) {
		this.oCal.setStartDate(UI5Date.getInstance("2015", "2", "10", "10", "10"));
		await nextUIUpdate();
		assert.ok(!jQuery("#Cal1--MP").get(0), "Calendar1: Month picker not initial rendered");
		qutils.triggerEvent("click", "Cal1--Head-B1");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal1--MP").get(0), "Calendar1: month picker rendered");
		assert.equal(jQuery("#Cal1--MP").parent().attr("id"), "Cal1-content", "Calendar1: month picker rendered in Calendar");
		assert.ok(jQuery(jQuery("#Cal1--MP").get(0)).is(":visible"), "Calendar1: month picker visible");
		var $MP = Element.getElementById("Cal1").getAggregation("monthPicker").$();
		var aMonths = $MP.find(".sapUiCalItem");
		assert.equal(aMonths.length, 6, "Calendar1: 4 months rendered");
		assert.equal(jQuery(aMonths[0]).text(), "Jan", "Calendar1: first displayed month");
		assert.equal(jQuery(aMonths[2]).attr("tabindex"), "0", "Calendar1: 3. displayed month is focused");
		assert.notOk(jQuery(aMonths[2]).hasClass("sapUiCalItemSel"), "Calendar1: 3. displayed month is not selected");

		assert.ok(!jQuery("#Cal2--MP").get(0), "Calendar2: Month picker not initial rendered");
		qutils.triggerEvent("click", "Cal2--Head-B1");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal2--MP").get(0), "Calendar2: month picker rendered");
		assert.ok(jQuery(jQuery("#Cal2--MP").get(0)).is(":visible"), "Calendar2: month picker visible");
		$MP = Element.getElementById("Cal2").getAggregation("monthPicker").$();
		aMonths = $MP.find(".sapUiCalItem");
		assert.equal(aMonths.length, 12, "Calendar2: 12 months rendered");
		assert.equal(jQuery(aMonths[0]).text(), "January", "Calendar2: first displayed month");
		assert.equal(jQuery(aMonths[2]).attr("tabindex"), "0", "Calendar2: 4. displayed month is focused");
		assert.notOk(jQuery(aMonths[2]).hasClass("sapUiCalItemSel"), "Calendar2: 4. displayed month is not selected");
	});

	QUnit.test("change block", async function(assert) {
		qutils.triggerEvent("click", "Cal1--Head-B1");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal1--Head-prev").hasClass("sapUiCalDsbl"), "Calendar1: previous button disabled");
		assert.ok(!jQuery("#Cal1--Head-next").hasClass("sapUiCalDsbl"), "Calendar1: next button enabled");
		qutils.triggerEvent("click", "Cal1--Head-next");
		await nextUIUpdate();
		assert.ok(!jQuery("#Cal1--Head-prev").hasClass("sapUiCalDsbl"), "Calendar1: previous button enabled");
		assert.ok(jQuery("#Cal1--Head-next").hasClass("sapUiCalDsbl"), "Calendar1: next button disabled");
		var $MP = Element.getElementById("Cal1").getAggregation("monthPicker").$();
		var aMonths = $MP.find(".sapUiCalItem");
		assert.equal(jQuery(aMonths[0]).text(), "Jul", "Calendar1: first displayed month");
		assert.equal(jQuery(aMonths[2]).attr("tabindex"), "0", "Calendar1: 3. displayed month is focused");

		qutils.triggerEvent("click", "Cal1--Head-prev");
		await nextUIUpdate();
		$MP = Element.getElementById("Cal1").getAggregation("monthPicker").$();
		aMonths = $MP.find(".sapUiCalItem");
		assert.equal(jQuery(aMonths[0]).text(), "Jan", "Calendar1: first displayed month");
		assert.equal(jQuery(aMonths[2]).attr("tabindex"), "0", "Calendar1: 3. displayed month is focused");
	});

	QUnit.test("select month", async function(assert) {
		qutils.triggerEvent("click", "Cal2--Head-B1");
		await nextUIUpdate();
		bStartDateChanged = false;
		var $NewMonth = jQuery("#Cal2--MP-m1"); // use keybord to select day to prevent event processing from ItemNavigation
		$NewMonth.trigger("focus");
		qutils.triggerKeydown($NewMonth.get(0), KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.equal(jQuery("#Cal2--Head-B1").text(), "February", "Calendar2: Feb. shown");
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201502100800", "Calendar2: new start item");
		assert.ok(bStartDateChanged, "Calendar2: startDateChangeEvent fired");
	});

	QUnit.test("getSelectedDates returns the right values", function (assert) {
		// Prepare
		var oCalTimeInterval = new CalendarTimeInterval(),
			oMonthPicker = oCalTimeInterval.getAggregation("monthPicker"),
			aSelectedDays;

		// Act
		oCalTimeInterval.addSelectedDate(new DateRange(UI5Date.getInstance("1/1/2019"), UI5Date.getInstance("1/1/2021")));
		aSelectedDays  = oMonthPicker.getSelectedDates();

		// Assert
		assert.deepEqual(aSelectedDays, oCalTimeInterval.getSelectedDates(),
			"MonthPicker has selected dates control origin set");

		// Clean
		oCalTimeInterval.destroy();
	});

	QUnit.module("YearPicker", {
		beforeEach: async function () {
			this.oCal = new CalendarTimeInterval("Cal1",{
				startDate: UI5Date.getInstance("2015", "2", "10", "8", "57", "10"),
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "3", "4", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal.destroy();
			this.oCal2.destroy();
		}
	});
	QUnit.test("displayed years", async function(assert) {
		assert.ok(!jQuery("#Cal1--YP").get(0), "Calendar1: Year picker not initial rendered");
		qutils.triggerEvent("click", "Cal1--Head-B2");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal1--YP").get(0), "Calendar1: Year picker rendered");
		assert.equal(jQuery("#Cal1--YP").parent().attr("id"), "Cal1-content", "Calendar1: year picker rendered in Calendar");
		assert.ok(jQuery(jQuery("#Cal1--YP").get(0)).is(":visible"), "Calendar1: Year picker visible");
		var $YearPicker = Element.getElementById("Cal1").getAggregation("yearPicker").$();
		var aYears = $YearPicker.find(".sapUiCalItem");
		assert.equal(aYears.length, 6, "Calendar1: 6 Years rendered");
		assert.equal(jQuery(aYears[0]).text(), "2012", "Calendar1: first displayed year");
		assert.equal(jQuery(aYears[3]).attr("tabindex"), "0", "Calendar1: 4. displayed year is focused");
		assert.notOk(jQuery(aYears[3]).hasClass("sapUiCalItemSel"), "Calendar1: 4. displayed year is not selected");

		assert.ok(!jQuery("#Cal2--YP").get(0), "Calendar2: Year picker not initial rendered");
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal2--YP").get(0), "Calendar2: Year picker rendered");
		assert.ok(jQuery(jQuery("#Cal2--YP").get(0)).is(":visible"), "Calendar2: Year picker visible");
		$YearPicker = Element.getElementById("Cal2").getAggregation("yearPicker").$();
		aYears = $YearPicker.find(".sapUiCalItem");
		assert.equal(aYears.length, 12, "Calendar2: 12 years rendered");
		assert.equal(jQuery(aYears[0]).text(), "2009", "Calendar2: first displayed year");
		assert.equal(jQuery(aYears[6]).attr("tabindex"), "0", "Calendar2: 7. displayed year is focused");
		assert.ok(jQuery(aYears[6]).hasClass("sapUiCalItemSel"), "Calendar2: 7. displayed year is selected");
	});

	QUnit.test("change block", async function(assert) {
		qutils.triggerEvent("click", "Cal1--Head-B2");
		await nextUIUpdate();
		qutils.triggerEvent("click", "Cal1--Head-prev");
		await nextUIUpdate();
		var $YearPicker = Element.getElementById("Cal1").getAggregation("yearPicker").$();
		var aYears = $YearPicker.find(".sapUiCalItem");
		assert.equal(jQuery(aYears[0]).text(), "2006", "Calendar1: first displayed year");
		assert.equal(jQuery(aYears[3]).attr("tabindex"), "0", "Calendar1: 4. displayed year is focused");

		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();
		qutils.triggerEvent("click", "Cal2--Head-next");
		await nextUIUpdate();
		$YearPicker = Element.getElementById("Cal2").getAggregation("yearPicker").$();
		aYears = $YearPicker.find(".sapUiCalItem");
		assert.equal(jQuery(aYears[0]).text(), "2021", "Calendar2: first displayed year");
		assert.equal(jQuery(aYears[6]).attr("tabindex"), "0", "Calendar2: 7. displayed year is focused");
	});

	QUnit.test("select year", async function(assert) {
		bStartDateChanged = false;
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();
		var $NewYear = jQuery("#Cal2--YP-y20180101"); // use keybord to select month to prevent event processing from ItemNavigation
		$NewYear.trigger("focus");
		qutils.triggerKeydown($NewYear.get(0), KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(!jQuery(jQuery("#Cal2--YP").get(0)).is(":visible"), "Calendar2: Year picker not visible after selecting year");
		assert.equal(jQuery("#Cal2--Head-B2").text(), "2018", "Calendar2: year 2022 shown");
		var $TimesRow = Element.getElementById("Cal2").getAggregation("timesRow").$();
		var aItems = $TimesRow.find(".sapUiCalItem");
		assert.equal(jQuery(aItems[0]).attr("data-sap-time"), "201804040800", "Calendar2: new start item");
		assert.ok(bStartDateChanged, "Calendar2: startDateChangeEvent fired");
	});


	QUnit.module("other", {
		beforeEach: async function () {
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal2.destroy();
		}
	});
	QUnit.test("Min/Max", async function(assert) {
		this.oCal2.setStartDate(UI5Date.getInstance(9999, 11, 29));
		assert.ok(!jQuery("#Cal2--Head-prev").hasClass("sapUiCalDsbl"), "Previous Button enabled");
		assert.ok(!jQuery("#Cal2--Head-next").hasClass("sapUiCalDsbl"), "Next Button enabled");
		qutils.triggerEvent("click", "Cal2--Head-next");
		await nextUIUpdate();
		assert.ok(!jQuery("#Cal2--Head-prev").hasClass("sapUiCalDsbl"), "Previous Button enabled on max month");
		assert.ok(jQuery("#Cal2--Head-next").hasClass("sapUiCalDsbl"), "Next Button disabled on max month");
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();
		var aYears = jQuery("#Cal2--YP").find(".sapUiCalItem");
		assert.equal(jQuery(aYears[aYears.length - 1]).text(), "9999", "Max Year is last rendered year");
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();

		var oDate = UI5Date.getInstance(1, 0, 2);
		oDate.setFullYear(1);
		this.oCal2.setStartDate(oDate);
		await nextUIUpdate();
		assert.ok(!jQuery("#Cal2--Head-prev").hasClass("sapUiCalDsbl"), "Previous Button enabled");
		assert.ok(!jQuery("#Cal2--Head-next").hasClass("sapUiCalDsbl"), "Next Button enabled");
		qutils.triggerEvent("click", "Cal2--Head-prev");
		await nextUIUpdate();
		assert.ok(jQuery("#Cal2--Head-prev").hasClass("sapUiCalDsbl"), "Previous Button disabled on min month");
		assert.ok(!jQuery("#Cal2--Head-next").hasClass("sapUiCalDsbl"), "Next Button enabled on min month");
		qutils.triggerEvent("click", "Cal2--Head-B2");
		await nextUIUpdate();
		aYears = jQuery("#Cal2--YP").find(".sapUiCalItem");
		assert.equal(jQuery(aYears[0]).text(), "0001", "Min Year is first rendered year");
	});

	QUnit.module("select time", {
		beforeEach: async function () {
			this.oCal = new CalendarTimeInterval("Cal1",{
				startDate: UI5Date.getInstance("2015", "2", "10", "8", "57", "10"),
				select: handleSelect,
				startDateChange: handleStartDateChange
			}).placeAt("qunit-fixture");
			this.oCal2 = new CalendarTimeInterval("Cal2",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "1500px",
				startDate: UI5Date.getInstance("2022", "1", "4", "8", "57", "10"),
				items: 24,
				intervalMinutes: 120,
				intervalSelection: true,
				selectedDates: [new DateRange({startDate: UI5Date.getInstance("2015", "7", "13", "10", "25"), endDate: UI5Date.getInstance("2015", "7", "13", "15", "45")})],
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "15", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "19", "15"), type: CalendarDayType.Type02, tooltip: "Text"})],
				legend: oLegend
			}).placeAt("qunit-fixture");
			this.oCal3 = new CalendarTimeInterval("Cal3",{
				select: handleSelect,
				startDateChange: handleStartDateChange,
				width: "800px",
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "57", "10"),
				items: 6,
				intervalMinutes: 30,
				singleSelection: false,
				pickerPopup: true,
				specialDates: [new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "14"), type: CalendarDayType.Type01, tooltip: "Text"}),
					new DateTypeRange({startDate: UI5Date.getInstance("2015", "7", "13", "09", "11"), endDate: UI5Date.getInstance("2015", "7", "13", "09", "45"), type: CalendarDayType.Type02, tooltip: "Text"})]
			}).placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oCal.destroy();
			this.oCal2.destroy();
			this.oCal3.destroy();
		}
	});
	QUnit.test("single selection", async function(assert) {
		var $selectItem1 = jQuery("#Cal1--TimesRow-201503101300");
		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem1.trigger("focus");
		qutils.triggerKeydown($selectItem1[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201503101300", "Item was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem1.hasClass("sapUiCalItemSel"), "Item marked as selected");

		var $selectItem2 = jQuery("#Cal1--TimesRow-201503101500");
		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem2.trigger("focus");
		qutils.triggerKeydown($selectItem2[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201503101500", "Item was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem2.hasClass("sapUiCalItemSel"), "Item marked as selected");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSel"), "Old item not longer marked as selected");
	});

	QUnit.test("interval selection", async function(assert) {
		var $selectItem1 = jQuery("#Cal2--TimesRow-202202041200");
		var $selectItem2 = jQuery("#Cal2--TimesRow-202202041400");
		var $selectItem3 = jQuery("#Cal2--TimesRow-202202041600");
		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem1.trigger("focus");
		qutils.triggerKeydown($selectItem1[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "202202041200", "Item1 was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem1.hasClass("sapUiCalItemSel"), "Item1 marked as selected");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelStart"), "Item1 not marked as selection start");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelBetween"), "Item1 not marked as selection between");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelEnd"), "Item1 not marked as selectionEnd");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSel"), "Item2 not marked as selected");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelStart"), "Item2 not marked as selection start");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelBetween"), "Item2 not marked as selection between");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelEnd"), "Item2 not marked as selectionEnd");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSel"), "Item3 not marked as selected");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelStart"), "Item3 not marked as selection start");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelBetween"), "Item3 not marked as selection between");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelEnd"), "Item3 not marked as selectionEnd");

		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem3.trigger("focus");
		qutils.triggerKeydown($selectItem3[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "202202041200", "Item was selected");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedEndDate), "202202041600", "Item was selected");
		assert.ok($selectItem1.hasClass("sapUiCalItemSel"), "Item1 marked as selected");
		assert.ok($selectItem1.hasClass("sapUiCalItemSelStart"), "Item1 marked as selection start");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelBetween"), "Item1 not marked as selection between");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelEnd"), "Item1 not marked as selectionEnd");
		assert.ok($selectItem2.hasClass("sapUiCalItemSel"), "Item2 marked as selected");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelStart"), "Item2 not marked as selection start");
		assert.ok($selectItem2.hasClass("sapUiCalItemSelBetween"), "Item2 marked as selection between");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelEnd"), "Item2 not marked as selectionEnd");
		assert.ok($selectItem3.hasClass("sapUiCalItemSel"), "Item3 marked as selected");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelStart"), "Item3 not marked as selection start");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelBetween"), "Item3 not marked as selection between");
		assert.ok($selectItem3.hasClass("sapUiCalItemSelEnd"), "Item3 marked as selectionEnd");

		var $selectItem4 = jQuery("#Cal2--TimesRow-202202041800");
		var $selectItem5 = jQuery("#Cal2--TimesRow-202202042200");
		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem4.trigger("focus");
		qutils.triggerKeydown($selectItem4[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		$selectItem5.trigger("focus");
		qutils.triggerKeydown($selectItem5[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "202202041800", "Item was selected");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedEndDate), "202202042200", "Item was selected");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSel"), "Item1not  marked as selected");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelStart"), "Item1 not marked as selection start");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelBetween"), "Item1 not marked as selection between");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSelEnd"), "Item1 not marked as selectionEnd");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSel"), "Item2 not marked as selected");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelStart"), "Item2 not marked as selection start");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelBetween"), "Item2 not marked as selection between");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSelEnd"), "Item2 not marked as selectionEnd");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSel"), "Item3 not marked as selected");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelStart"), "Item3 not marked as selection start");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelBetween"), "Item3 not marked as selection between");
		assert.ok(!$selectItem3.hasClass("sapUiCalItemSelEnd"), "Item3 not marked as selectionEnd");
		// not needed to check classes of new selected items as it is the same like before
	});

	QUnit.test("multiple selection", async function(assert) {
		var $selectItem1 = jQuery("#Cal3--TimesRow-201508130800");
		var $selectItem2 = jQuery("#Cal3--TimesRow-201508130900");
		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem1.trigger("focus");
		qutils.triggerKeydown($selectItem1[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();
		assert.ok(bSelectFired, "Select event fired");
		var aSelectedDates = this.oCal3.getSelectedDates();
		assert.equal(aSelectedDates.length, 1, "1 item selected");
		oSelectedStartDate = aSelectedDates[0].getStartDate();
		oSelectedEndDate = aSelectedDates[0].getEndDate();
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201508130800", "Item1 was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem1.hasClass("sapUiCalItemSel"), "Item1 marked as selected");
		assert.ok(!$selectItem2.hasClass("sapUiCalItemSel"), "Item2 not marked as selected");

		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem2.trigger("focus");
		qutils.triggerKeydown($selectItem2[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		assert.ok(bSelectFired, "Select event fired");

		aSelectedDates = this.oCal3.getSelectedDates();

		assert.equal(aSelectedDates.length, 2, "2 items selected");
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201508130800", "Item1 was selected");

		oSelectedStartDate = aSelectedDates[1].getStartDate();
		// eslint-disable-next-line require-atomic-updates
		oSelectedEndDate = aSelectedDates[1].getEndDate();
		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201508130900", "Item2 was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem2.hasClass("sapUiCalItemSel"), "Item2 marked as selected");
		assert.ok($selectItem1.hasClass("sapUiCalItemSel"), "Item1 marked as selected");

		bSelectFired = false;
		oSelectedStartDate = undefined;
		oSelectedEndDate = undefined;
		$selectItem1.trigger("focus");
		qutils.triggerKeydown($selectItem2[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		assert.ok(bSelectFired, "Select event fired");

		aSelectedDates = this.oCal3.getSelectedDates();

		assert.equal(aSelectedDates.length, 1, "1 items selected");
		// eslint-disable-next-line require-atomic-updates
		oSelectedStartDate = aSelectedDates[0].getStartDate();
		// eslint-disable-next-line require-atomic-updates
		oSelectedEndDate = aSelectedDates[0].getEndDate();

		assert.equal(oFormatYyyyMMddHHmm.format(oSelectedStartDate), "201508130900", "Item2 was selected");
		assert.ok(!oSelectedEndDate, "No end date");
		assert.ok($selectItem2.hasClass("sapUiCalItemSel"), "Item2 marked as selected");
		assert.ok(!$selectItem1.hasClass("sapUiCalItemSel"), "Item1 not marked as selected");
	});


	QUnit.module("Calendar Picker");
	QUnit.test("Chosen date from the date picker is set as start date of the underying view", async function(assert) {
		// arrange
		var $Date,
			oCalP = new CalendarTimeInterval("CalP",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "0", "0"),
				pickerPopup: true
			}).placeAt("qunit-fixture");

		await nextUIUpdate();

		assert.ok(!jQuery("#CalP--Cal").get(0), "Calendar3: Calendar picker not initial rendered");
		qutils.triggerEvent("click", "CalP--Head-B1");
		await nextUIUpdate();
		assert.ok(jQuery("#CalP--Cal").get(0), "Calendar picker rendered");
		assert.ok(oCalP._oPopup.getContent()[0].isA("sap.ui.unified.Calendar"), "Calendar picker rendered in static area");
		assert.ok(jQuery(jQuery("#CalP--Cal").get(0)).is(":visible"), "Calendar picker visible");

		// select 14.08.2015
		$Date = jQuery("#CalP--Cal--Month0-20150814");
		$Date.trigger("focus");
		qutils.triggerKeydown($Date[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		assert.equal(Element.getElementById("CalP").getStartDate().getDate(), 14, "start date is set correctly");

		assert.ok(jQuery("#CalP--Cal").get(0), "Calendar picker still rendered after closing");
		assert.ok(!jQuery(jQuery("#CalP--Cal").get(0)).is(":visible"), "Calendar picker not visible after closing");

		// clean
		oCalP.destroy();
	});

	QUnit.test("fireStartDateChange", async function(assert) {
		// arrange
		var $Date, oCalStartDate,
			oSpyFireDateChange = this.spy(CalendarTimeInterval.prototype, "fireStartDateChange"),
			oCalP = new CalendarTimeInterval("CalP",{
				startDate: UI5Date.getInstance("2015", "7", "13", "8", "0", "0"),
				pickerPopup: true
			}).placeAt("qunit-fixture");

		await nextUIUpdate();

		assert.ok(!jQuery("#CalP--Cal").get(0), "Calendar picker not initial rendered");
		qutils.triggerEvent("click", "CalP--Head-B1");
		await nextUIUpdate();

		// click on Month button inside calendar picker
		qutils.triggerEvent("click", "CalP--Cal--Head-B1");
		await nextUIUpdate();
		// click on September
		$Date = jQuery("#CalP--Cal--MP-m8");
		$Date.trigger("focus");
		qutils.triggerKeydown($Date[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		// click on Year button inside calendar picker
		qutils.triggerEvent("click", "CalP--Cal--Head-B2");
		await nextUIUpdate();
		// click on 2016
		$Date = jQuery("#CalP--Cal--YP-y20160101");
		$Date.trigger("focus");
		qutils.triggerKeydown($Date[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		// click on 14 of September
		$Date = jQuery("#CalP--Cal--Month0-20160914");
		$Date.trigger("focus");
		qutils.triggerKeydown($Date[0], KeyCodes.ENTER, false, false, false);
		await nextUIUpdate();

		oCalStartDate = Element.getElementById("CalP").getStartDate();

		assert.equal(oCalStartDate.getDate(), 14, "start date, date is set correctly");
		assert.equal(oCalStartDate.getMonth(), 8, "start date, month is set correctly");
		assert.equal(oCalStartDate.getFullYear(), 2016, "start date, year is set correctly");
		assert.strictEqual(oSpyFireDateChange.callCount, 1, "CalendarTimeInterval 'fireStartDateChange' was called once after selecting month, year and date");

		// clean
		oCalP.destroy();
	});

	QUnit.test("User opens the picker but escapes it - click outside for desktop or click cancel button", async function(assert) {
		// arrange
		var oSpyCancel = this.spy(CalendarTimeInterval.prototype, "fireCancel");
		var oCalP = new CalendarTimeInterval("CalP",{
			pickerPopup: true
		}).placeAt("qunit-fixture");

		await nextUIUpdate();

		qutils.triggerEvent("click", "CalP--Head-B1");
		assert.ok(jQuery(jQuery("#CalP--Cal").get(0)).is(":visible"), "Calendar picker visible");

		qutils.triggerKeydown(Element.getElementById("CalP").getFocusDomRef(), KeyCodes.ESCAPE);
		assert.ok(!jQuery(jQuery("#CalP--Cal").get(0)).is(":visible"), "Calendar picker not visible after closing");
		assert.strictEqual(oSpyCancel.callCount, 1, "CalendarTimeInterval 'fireCancel' was called once");

		// clean
		oCalP.destroy();
	});

	QUnit.test("Changing of the pickerPopup mode doesn't break min and max date inside yearPicker aggregation", function(assert) {
		// arrange
		var oCalP = new CalendarTimeInterval("CalP",{
				pickerPopup: false
			}),
			oYearPicker = oCalP.getAggregation("yearPicker");

		// initialy the yearPicker has default values for min and max year
		assert.strictEqual(oYearPicker._oMinDate.getYear(), 1, "min year is set to 1");
		assert.strictEqual(oYearPicker._oMaxDate.getYear(), 9999, "max year is set to 9999");

		// change the pickerPopup to true, this will destroy the yearPicker aggregation
		oCalP.setPickerPopup(true);
		// set new min and max dates
		oCalP.setMinDate(UI5Date.getInstance("2015", "7", "13", "8", "0", "0"));
		oCalP.setMaxDate(UI5Date.getInstance("2017", "7", "13", "8", "0", "0"));

		// return pickrPopup property to true, this will create the yearPicker aggregation
		oCalP.setPickerPopup(false);
		oYearPicker = oCalP.getAggregation("yearPicker");

		// check if the yearPicker has the newly setted min and max date of the Interval control
		assert.strictEqual(oYearPicker._oMinDate.getYear(), 2015, "min year is set to 2015");
		assert.strictEqual(oYearPicker._oMaxDate.getYear(), 2017, "max year is set to 2017");

		// clean
		oCalP.destroy();
	});

	QUnit.test("Changing of the pickerPopup mode doesn't break min and max date inside calendarPicker", async function(assert) {
		// arrange
		var oCalPicker,
			oCalP = new CalendarTimeInterval("CalP",{
				pickerPopup: true
			}).placeAt("qunit-fixture");

		await nextUIUpdate();

		// open calendarPicker
		qutils.triggerEvent("click", "CalP--Head-B1");

		oCalPicker = oCalP._getCalendar();

		// initialy the yearPicker has default values for min and max year
		assert.strictEqual(oCalPicker._oMinDate.getYear(), 1, "min year is set to 1");
		assert.strictEqual(oCalPicker._oMaxDate.getYear(), 9999, "max year is set to 9999");

		// close calendarPicker
		qutils.triggerKeydown(Element.getElementById("CalP").getFocusDomRef(), KeyCodes.ESCAPE);
		await nextUIUpdate();

		// change the pickerPopup to false
		oCalP.setPickerPopup(false);
		// set new min and max dates
		oCalP.setMinDate(UI5Date.getInstance("2015", "7", "13", "8", "0", "0"));
		oCalP.setMaxDate(UI5Date.getInstance("2017", "7", "13", "8", "0", "0"));

		// return pickerPopup property to true, this will create the calendarPicker
		oCalP.setPickerPopup(true);

		// open calendarPicker
		qutils.triggerEvent("click", "CalP--Head-B1");

		oCalPicker = oCalP._getCalendar();

		// check if the yearPicker has the newly setted min and max date of the Interval control
		assert.strictEqual(oCalPicker._oMinDate.getYear(), 2015, "min year is set to 2015");
		assert.strictEqual(oCalPicker._oMaxDate.getYear(), 2017, "max year is set to 2017");

		qutils.triggerKeydown(Element.getElementById("CalP").getFocusDomRef(), KeyCodes.ESCAPE);
		// clean
		oCalP.destroy();
	});

	QUnit.test("Triggering button receives the focus on picker ESC", async function(assert) {
		// arrange
		var oCalP = new CalendarTimeInterval("CalP",{
			pickerPopup: true
		}).placeAt("qunit-fixture");

		await nextUIUpdate();

		// open calendarPicker
		qutils.triggerEvent("click", "CalP--Head-B1");

		// close calendarPicker
		qutils.triggerKeydown(document.activeElement, KeyCodes.ESCAPE);

		// check if the triggering button receives the focus after picker close
		assert.strictEqual(document.activeElement.id, oCalP.getAggregation("header").getDomRef("B1").id, "After picker close the triggering button receives the focus");

		// clean
		oCalP.destroy();
	});

	QUnit.test("Content overlay is shown when picker is open", async function(assert) {
		// arrange
		var oCalP = new CalendarTimeInterval("CalP",{
			pickerPopup: true
		}).placeAt("qunit-fixture");

		await nextUIUpdate();
		// open calendarPicker
		qutils.triggerEvent("click", "CalP--Head-B1");
		// Make rendering sync, so we can assert safely
		await nextUIUpdate();

		assert.strictEqual(oCalP.$("contentOver").get(0).style.display, "", "After opening the picker overlay is shown");

		// close calendarPicker
		qutils.triggerKeydown(document.activeElement, KeyCodes.ESCAPE);

		// clean
		oCalP.destroy();
	});

	QUnit.test("Custom data scenario", function(assert) {
		// arrange
		var oCTI = new CalendarTimeInterval("customDataCTI",{
				intervalMinutes: 60
			}),
			oTimesRow = Element.getElementById("customDataCTI").getAggregation("timesRow");

		Formatting.setTimePattern("short", "HHmm");
		oTimesRow._oFormatTime = undefined;

		// assert
		assert.strictEqual(oTimesRow._getFormatTime().oFormatOptions["pattern"], "H", "The custom data's format is respected - H");

		// act
		Formatting.setTimePattern("short", "stringWithAcceptableLetterAtTheEndk");
		oTimesRow._oFormatTime = undefined;

		// assert
		assert.strictEqual(oTimesRow._getFormatTime().oFormatOptions["pattern"], "k", "The custom data's format is respected - k");

		// destroy
		oCTI.destroy();
	});

	QUnit.module("Header prev/next button labels", {
		beforeEach: function() {
			this.oRB = Library.getResourceBundleFor("sap.ui.unified");
		},
		afterEach: function() {
			Localization.setLanguage("en_US");
		}
	});

	function getTIHeaderButton(oCal, sWhich) {
		return document.getElementById(oCal.getAggregation("header").getId() + "-" + sWhich);
	}

	QUnit.test("Times view label is the paging step expressed as hours and minutes", async function(assert) {
		const oRB = this.oRB;
		const oCal = new CalendarTimeInterval("ti-hours", { items: 12, intervalMinutes: 60, startDate: UI5Date.getInstance(2015, 1, 2) }).placeAt("qunit-fixture");
		await nextUIUpdate();

		const sExpectedNext = oRB.getText("CALENDAR_BTN_NEXT_DURATION", [oRB.getText("CALENDAR_DURATION_HOURS_PLURAL", [12])]);
		const sExpectedPrev = oRB.getText("CALENDAR_BTN_PREV_DURATION", [oRB.getText("CALENDAR_DURATION_HOURS_PLURAL", [12])]);
		assert.strictEqual(getTIHeaderButton(oCal, "next").getAttribute("aria-label"), sExpectedNext, "times view: 12 items x 60 min = 12 hours");
		assert.strictEqual(getTIHeaderButton(oCal, "prev").getAttribute("aria-label"), sExpectedPrev, "times view: previous label mirrors the step");

		oCal.destroy();
	});

	QUnit.test("Times view label combines hours and minutes", async function(assert) {
		const oRB = this.oRB;
		const oCal = new CalendarTimeInterval("ti-frac", { items: 13, intervalMinutes: 30, startDate: UI5Date.getInstance(2015, 1, 2) }).placeAt("qunit-fixture");
		await nextUIUpdate();

		const sDuration = oRB.getText("CALENDAR_DURATION_HOURS_AND_MINUTES", [oRB.getText("CALENDAR_DURATION_HOURS_PLURAL", [6]), oRB.getText("CALENDAR_DURATION_MINUTES_PLURAL", [30])]);
		assert.strictEqual(getTIHeaderButton(oCal, "next").getAttribute("aria-label"), oRB.getText("CALENDAR_BTN_NEXT_DURATION", [sDuration]), "times view: 13 x 30 min = 6 hours and 30 minutes");

		oCal.destroy();
	});

	QUnit.test("Times view label uses the singular for a one-hour step", async function(assert) {
		const oRB = this.oRB;
		const oCal = new CalendarTimeInterval("ti-single", { items: 2, intervalMinutes: 30, startDate: UI5Date.getInstance(2015, 1, 2) }).placeAt("qunit-fixture");
		await nextUIUpdate();

		const sExpected = oRB.getText("CALENDAR_BTN_NEXT_DURATION", [oRB.getText("CALENDAR_DURATION_HOUR_SINGULAR", [1])]);
		assert.strictEqual(getTIHeaderButton(oCal, "next").getAttribute("aria-label"), sExpected, "a one-hour step reads 'Next 1 hour'");

		oCal.destroy();
	});

	QUnit.test("Times view label reads in minutes when the step is under an hour", async function(assert) {
		const oRB = this.oRB;
		const oCal = new CalendarTimeInterval("ti-min", { items: 6, intervalMinutes: 6, startDate: UI5Date.getInstance(2015, 1, 2) }).placeAt("qunit-fixture");
		await nextUIUpdate();

		const sExpected = oRB.getText("CALENDAR_BTN_NEXT_DURATION", [oRB.getText("CALENDAR_DURATION_MINUTES_PLURAL", [36])]);
		assert.strictEqual(getTIHeaderButton(oCal, "next").getAttribute("aria-label"), sExpected, "times view: 6 x 6 min = 36 minutes");

		oCal.destroy();
	});
});