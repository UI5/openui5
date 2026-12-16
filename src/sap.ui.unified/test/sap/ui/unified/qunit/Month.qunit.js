/*global QUnit */

sap.ui.define([
	"sap/base/i18n/Localization",
	"sap/base/i18n/Formatting",
	"sap/ui/core/Lib",
	"sap/ui/core/LocaleData",
	"sap/ui/core/Locale",
	"sap/ui/unified/calendar/Month",
	"sap/ui/unified/calendar/DatesRow",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/unified/calendar/CalendarDate",
	"sap/ui/unified/CalendarLegend",
	"sap/ui/unified/CalendarLegendItem",
	"sap/m/Button",
	"sap/ui/unified/DateRange",
	"sap/ui/unified/DateTypeRange",
	"sap/base/i18n/date/CalendarType",
	"sap/ui/core/Element",
	"sap/ui/core/InvisibleText",
	"sap/ui/core/delegate/ItemNavigation",
	"sap/ui/unified/library",
	"sap/ui/events/KeyCodes",
	"sap/ui/Device",
	"sap/ui/thirdparty/jquery",
	"sap/ui/core/date/UI5Date",
	"sap/ui/core/library",
	"sap/ui/core/tooltip/TooltipEnablement",
	"sap/ui/unified/Calendar"
], function(
	Localization,
	Formatting,
	Library,
	LocaleData,
	Locale,
	Month,
	DatesRow,
	nextUIUpdate,
	CalendarDate,
	CalendarLegend,
	CalendarLegendItem,
	Button,
	DateRange,
	DateTypeRange,
	CalendarType,
	Element,
	InvisibleText,
	ItemNavigation,
	unifiedLibrary,
	KeyCodes,
	Device,
	jQuery,
	UI5Date,
	coreLibrary,
	TooltipEnablement,
	Calendar
) {
	"use strict";

	(function () {

		const CalendarDayType = unifiedLibrary.CalendarDayType;
		const AriaHasPopup = coreLibrary.aria.HasPopup;
		/**
		 * Generate correct Date even for years before 1901
		 * @param {int} iYear [0..9999] Full Year
		 * @param {int} iMonth [0..11] Zero based month index
		 * @param {int} iDay [1..31] Day of the month
		 * @param [bUTC=false] {boolean} Should the returned date be a UTC date
		 * @returns {Date} Date
		 */
		var createDate = function (iYear, iMonth, iDay, bUTC) {
			var oDate;
			// Note setFullYear/setUTCFullYear needed to explicitly switch to years before 1901 which is not supported with the constructor
			// or with the deprecated setYear setter
			if (bUTC) {
				oDate = UI5Date.getInstance(Date.UTC(iYear, iMonth, iDay));
				oDate.setUTCFullYear(iYear);
			} else {
				oDate = UI5Date.getInstance(iYear, iMonth, iDay);
				oDate.setFullYear(iYear);
			}
			return oDate;
		};

		/**
		 * Generate correct Date even for years before 1901
		 * @param {int} iYear [0..9999] Full Year
		 * @param {int} iMonth [0..11] Zero based month index
		 * @param {int} iDay [1..31] Day of the month
		 * @param [bUTC=false] {boolean} Should the returned date be a UTC date
		 * @returns {sap.ui.unified.calendar.CalendarDate} Date
		 */
		var createCalendarDate = function (iYear, iMonth, iDay, bUTC) {
			var oCalDate;
			// Note setFullYear/setUTCFullYear needed to explicitly switch to years before 1901 which is not supported with the constructor
			// or with the deprecated setYear setter
			if (bUTC) {
				oCalDate = new CalendarDate(iYear, iMonth, iDay);
			} else {
				oCalDate = CalendarDate.fromLocalJSDate(UI5Date.getInstance(iYear, iMonth, iDay));
			}
			return oCalDate;
		};

		QUnit.module("Rendering", {
			beforeEach: async function () {
				this.oM = new Month().placeAt("qunit-fixture");
				await nextUIUpdate();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("Control is rendered", function (assert) {
			// Assert
			assert.ok(this.oM.getDomRef(), "Control is rendered");
		});

		QUnit.test("Corner case for January 0001", async function (assert) {
			// Act
			this.oM.setDate(createDate(1, 0, 1));
			await nextUIUpdate();

			var aItems = this.oM.$().find(".sapUiCalItem"),
				$FirstDay = jQuery(aItems[0]);

			// Assert
			assert.strictEqual($FirstDay.hasClass("sapUiCalItemDsbl"), true, "The day from year 0000 should be disabled");
			assert.strictEqual($FirstDay.find(".sapUiCalItemText").text(), "", "The day from year 0000 should not have a visible text");
		});

		QUnit.test("Corner case for December 9999", async function (assert) {
			// Act
			var oMonth = new Month({
			}).placeAt("qunit-fixture");
			await nextUIUpdate();

			oMonth.setDate(createDate(9999, 11, 1));
			await nextUIUpdate();

			var aItems = oMonth.$().find(".sapUiCalItem"),
				$LastDay = jQuery(aItems[aItems.length - 1]);

			// Assert
			assert.strictEqual($LastDay.data("sap-day"), 99991231, "The last rendered day should be 9999-12-31");
			assert.strictEqual($LastDay.text(), "31", "The last rendered day should contain the string 31");

			// Clean
			oMonth.destroy();
		});

		QUnit.test("Corner case for 1st week of February year 0008", async function (assert) {
			// Act
			var oMonth = new Month({
			}).placeAt("qunit-fixture");

			var sOldLanguage = Localization.getLanguage();
			Localization.setLanguage("en-US");

			await nextUIUpdate();

			var oDate = createCalendarDate(8, 1, 2);
			oDate.setYear(8);

			var iWeekNumber = oMonth._calculateWeekNumber(oDate);
			// Assert
			assert.strictEqual(iWeekNumber, 6, "Week number is calculated correctly");

			// Clean
			oMonth.destroy();
			Localization.setLanguage(sOldLanguage);
		});

		QUnit.test("Correct application of configuration settings", async function (assert) {
			// Act
			const oMonth = new Month({
					calendarWeekNumbering: "ISO_8601"
				}).placeAt("qunit-fixture");
			const oMonthWithoutWeekNumberConfig = new Month().placeAt("qunit-fixture");
			const sOldLanguage = Localization.getLanguage();
			const sOldConfiguration = Formatting.getCalendarWeekNumbering();

			Localization.setLanguage("en-US");
			Formatting.setCalendarWeekNumbering("ISO_8601");

			await nextUIUpdate();

			const oStartYearDate = createCalendarDate(2025,0,1);
			const oEndYearDate = createCalendarDate(2024, 11, 30);

			let iWeekNumberUsingProp = oMonth._calculateWeekNumber(oStartYearDate);
			let iWeekNumberUsingConfig = oMonthWithoutWeekNumberConfig._calculateWeekNumber(oStartYearDate);

			// Assert
			assert.strictEqual(iWeekNumberUsingProp, iWeekNumberUsingConfig, "Week number is calculated correctly");

			iWeekNumberUsingProp = oMonth._calculateWeekNumber(oEndYearDate);
			iWeekNumberUsingConfig = oMonthWithoutWeekNumberConfig._calculateWeekNumber(oEndYearDate);

			// Assert
			assert.strictEqual(iWeekNumberUsingProp, iWeekNumberUsingConfig, "Week number is calculated correctly");

			// Clean
			oMonth.destroy();
			oMonthWithoutWeekNumberConfig.destroy();
			Localization.setLanguage(sOldLanguage);
			Formatting.setCalendarWeekNumbering(sOldConfiguration);
		});

		QUnit.test("Special dates are properly displayed", async function(assert) {
			// Prepare
			this.oM.setDate(UI5Date.getInstance(2023, 7, 1));
			await nextUIUpdate();
			var oSpecialDateElement = this.oM.getDomRef().querySelector("#" + this.oM.getId() + "-20230806");

			// Assert
			assert.ok(oSpecialDateElement.classList.contains("sapUiCalItemWeekEnd"), "Date marked as non working day");

			// Act
			this.oM.addSpecialDate(new DateTypeRange({
				type: CalendarDayType.Working,
				startDate: UI5Date.getInstance(2023, 7, 6)
			}));
			await nextUIUpdate();

			// Assert
			oSpecialDateElement = this.oM.getDomRef().querySelector("#" + this.oM.getId() + "-20230806");
			assert.notOk(oSpecialDateElement.classList.contains("sapUiCalItemWeekEnd"), "Date marked as working day");
		});

		QUnit.module("_getVisibleDays", {
			beforeEach: function () {
				this.oM = new Month();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			},
			/**
			 * Assert the date range returned for rendering from the method.
			 * @param {sap.ui.unified.calendar.CalendarDate} oFocusDate The first day of the target month.
			 * @param {sap.ui.unified.calendar.CalendarDate} oFirstVisibleDate Expected first visible day.
			 * @param {sap.ui.unified.calendar.CalendarDate} oLastVisibleDate Expected last visible day.
			 * @param {int} iVisibleDays Expected visible days.
			 * @param {string} sTargetMonthName Name of the target month used for test description.
			 * @param {boolean} [bForRendering=false] should days before 0001-01-01 be included in the returned array.
			 */
			assertByDate: function (oFocusDate, oFirstVisibleDate, oLastVisibleDate, iVisibleDays, sTargetMonthName, bForRendering, assert) {
				var aDays = this.oM._getVisibleDays(oFocusDate, bForRendering),
					sExpectedFirstDay = oFirstVisibleDate.toString(),
					sExpectedLastDay = oLastVisibleDate.toString();

				// Assert
				assert.strictEqual(aDays[0].toString(), sExpectedFirstDay,
					"For " + sTargetMonthName + " the first day should be: " + sExpectedFirstDay);
				assert.strictEqual(aDays[aDays.length - 1].toString(), sExpectedLastDay,
					"For " + sTargetMonthName + " the last day should be: " + sExpectedLastDay);
				assert.strictEqual(aDays.length, iVisibleDays, "There should be " + iVisibleDays + " returned.");
			}
		});

		QUnit.test("Days in front and in back of the month should be added", function (assert) {
			this.assertByDate(
				createCalendarDate(2016, 10, 1, true),
				createCalendarDate(2016, 9, 30, true),
				createCalendarDate(2016, 11, 10, true),
				42,
				"November 2016",
				false,
				assert
			);
		});

		QUnit.test("Days in front of the month should be added", function (assert) {
			this.assertByDate(
				createCalendarDate(2016, 11, 1, true),
				createCalendarDate(2016, 10, 27, true),
				createCalendarDate(2017, 0, 7, true),
				42,
				"December 2016",
				false,
				assert
			);
		});

		QUnit.test("Days in back of the month should be added", function (assert) {
			this.assertByDate(
				createCalendarDate(2017, 0, 1, true),
				createCalendarDate(2017, 0, 1, true),
				createCalendarDate(2017, 1, 11, true),
				42,
				"January 2017",
				false,
				assert
			);
		});

		QUnit.test("Corner case for January year 0001", function (assert) {
			this.assertByDate(
				createCalendarDate(1, 0, 1, true),
				createCalendarDate(1, 0, 1, true),
				createCalendarDate(1, 1, 10, true),
				41,
				"January 0001",
				false,
				assert
			);
		});

		QUnit.test("Corner case for January year 0001 called with parameter for rendering", function (assert) {
			this.assertByDate(
				createCalendarDate(1, 0, 1, true),
				createCalendarDate(0, 11, 31, true),
				createCalendarDate(1, 1, 10, true),
				42,
				"January 0001",
				true,
				assert
			);
		});

		QUnit.test("Corner case December year 9999 there should be no day returned from year 10000", function (assert) {
			this.assertByDate(
				createCalendarDate(9999, 11, 1, true),
				createCalendarDate(9999, 10, 28, true),
				createCalendarDate(9999, 11, 31, true),
				34,
				"December 2015",
				false,
				assert
			);
		});

		QUnit.module("Rendering", {
			beforeEach: async function () {
				this.oM = new Month().placeAt("qunit-fixture");
				await nextUIUpdate();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("Adding special date should not move the focus to the month control", async function (oAssert) {
			// Arrange
			var fnDone = oAssert.async(), // Async test
				oSpecialDate = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: createDate(2017, 1, 20)
				}),
				oButton = new Button({text: "Btn"}).placeAt("qunit-fixture");

			this.oM.setDate(createDate(2017, 1, 1));
			await nextUIUpdate();

			// Act - focus the button control and add a special date to the month
			oButton.focus();
			this.oM.addSpecialDate(oSpecialDate);

			// Assert
			setTimeout(function () {
				var $Focus = jQuery(document.activeElement);

				if ($Focus.length === 0) {
					oAssert.ok(false, "The focus should be on the browser tab on which this " +
						"QUnit is executed. If not the test will fail!");
					fnDone(); // Complete async test
					return;
				}

				oAssert.strictEqual(Element.closestTo($Focus[0]).getId(), oButton.getId(),
					"Focus should remain on the button");

				fnDone();
			}, 0);

		});

		QUnit.test("Testing if showWeekNumbers property works properly", async function (oAssert) {

			oAssert.strictEqual(this.oM.$().hasClass("sapUiCalNoWeekNum"), false, "When showWeekNumbers property is 'true', the class that hides the week numbers should not be 'visible'");
			// Act
			this.oM.setShowWeekNumbers(false);
			await nextUIUpdate();

			// Assert
			oAssert.strictEqual(this.oM.$().hasClass("sapUiCalNoWeekNum"), true, "When showWeekNumbers property is 'false', the class that hides the week numbers should be 'visible'");
		});

		QUnit.test("There is no focus on mobile", function (oAssert) {
			// Prepare
			var oDeviceStub = this.stub(Device.system, "phone").value(true),
				oItemNavSpy = this.spy(this.oM._oItemNavigation, "focusItem");

			// Act
			this.oM._focusDate(CalendarDate.fromLocalJSDate(UI5Date.getInstance()));

			// Assert
			oAssert.strictEqual(oItemNavSpy.callCount, 0, "item navigation is not applying a focus");

			// Clean
			oDeviceStub.restore();
			oItemNavSpy.restore();
		});

		QUnit.module("showWeekNumbersHeader", {
			beforeEach: function () {
				this.sOriginalLanguage = Localization.getLanguage();
			},
			afterEach: async function () {
				Localization.setLanguage(this.sOriginalLanguage);
				await nextUIUpdate();
			}
		});

		QUnit.test("No header text rendered when showWeekNumbersHeader is false", async function (oAssert) {
			// Arrange
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: false }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.notOk(oCWHeader, "No visible text span rendered in week number column header");
			oAssert.notOk(oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy[title]"), "No title attribute on dummy cell when header is off");

			oM.destroy();
		});

		QUnit.test("Tooltip shows full 'Calendar Week' text when showWeekNumbersHeader is true", async function (oAssert) {
			// Arrange
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = Library.getResourceBundleFor("sap.ui.unified").getText("CALENDAR_WEEK");
			var oDummyCell = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy");
			oAssert.strictEqual(oDummyCell.getAttribute("title"), sExpected, "title attribute contains full 'Calendar Week' text");

			oM.destroy();
		});

		QUnit.test("Header text uses sap-calendarWeek narrow for English locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("en");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("en")).getCalendarWeek("narrow").replace("{0}", "").trim();
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text matches sap-calendarWeek narrow for en");

			oM.destroy();
		});

		QUnit.test("Header text uses sap-calendarWeek narrow for German locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("de");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("de")).getCalendarWeek("narrow").replace("{0}", "").trim();
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text matches sap-calendarWeek narrow for de");

			oM.destroy();
		});

		QUnit.test("Header text falls back to week-narrow displayName for Arabic locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("ar");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("ar")).getDisplayName("week", "narrow");
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text falls back to week narrow displayName for ar");

			oM.destroy();
		});

		QUnit.test("Header text falls back to week-narrow displayName for Hebrew locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("he");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("he")).getDisplayName("week", "narrow");
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text falls back to week narrow displayName for he");

			oM.destroy();
		});

		QUnit.test("Header text falls back to week-narrow displayName for Vietnamese locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("vi");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("vi")).getDisplayName("week", "narrow");
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text falls back to week narrow displayName for vi");

			oM.destroy();
		});

		QUnit.test("Header text falls back to week-narrow displayName for Chinese Simplified locale", async function (oAssert) {
			// Arrange
			Localization.setLanguage("zh_CN");
			var oM = new Month({ showWeekNumbers: true, showWeekNumbersHeader: true }).placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			var sExpected = LocaleData.getInstance(new Locale("zh_CN")).getDisplayName("week", "narrow");
			var oCWHeader = oM.getDomRef().querySelector(".sapUiCalWH.sapUiCalDummy span[aria-hidden]");
			oAssert.ok(oCWHeader, "Visible text span exists in week number column header");
			oAssert.strictEqual(oCWHeader.textContent, sExpected, "Header text falls back to week narrow displayName for zh_CN");

			oM.destroy();
		});

		QUnit.module("Internals", {
			beforeEach: function () {
				this.oM = new Month();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("Invalidate from parent aggregation specialDates", function (oAssert) {
			// Arrange
			this.oM.getDomRef = function () {
				return document.createElement("div"); // Mock object getDomRef() method return
			};
			this.oM._bNoFocus = false; // Mock focus return boolean

			// Act - invalidate without origin
			this.oM.invalidate();

			// Assert
			oAssert.strictEqual(this.oM._bNoFocus, false, "When invalidating without origin focus should be returned");

			// Act - invalidate with mock origin which is of type sap.ui.unified.DateRange with parent aggregation "specialDates"
			this.oM.invalidate(new DateRange().setParent(this.oM, "specialDates"));

			// Assert
			oAssert.strictEqual(this.oM._bNoFocus, false, "When invalidating with origin DateRange and parent " +
				"aggregation 'specialDates' focus should be returned");
		});

		QUnit.test("specialDates outside current month are not rendered as such", async function (oAssert) {
			// Arrange
			var $Date;
			this.oM.setDate(UI5Date.getInstance(2016, 6, 1));
			this.oM.addSpecialDate(
				new DateTypeRange({
					startDate: UI5Date.getInstance(2016, 5, 30),
					endDate:  UI5Date.getInstance(2016, 5, 30)
			}));

			// Act
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			$Date = jQuery("#" + this.oM.getId() + "-20160630");
			oAssert.notOk($Date.hasClass("sapUiCalItemType01"), "specialDates type indicator is not rendered");
			oAssert.notOk($Date.children().hasClass("sapUiCalSpecialDate"), "specialDates HTML element is not rendered");
		});

		QUnit.test("_isValueInThreshold return true if provided value is in provided threshold", function (assert) {
			assert.ok(this.oM._isValueInThreshold(248, 258, 10), "value is between 238 and 258 - upper boundary"); // (reference value, actual value, threshold)
			assert.ok(this.oM._isValueInThreshold(248, 238, 10), "value is between 238 and 258 - lower boundary"); // (reference value, actual value, threshold)
			assert.ok(this.oM._isValueInThreshold(248, 240, 10), "value is between 238 and 258"); // (reference value, actual value, threshold)
			assert.ok(this.oM._isValueInThreshold(248, 250, 10), "value is between 238 and 258"); // (reference value, actual value, threshold)
		});

		QUnit.test("_isValueInThreshold return false if provided value is out of provided threshold", function (assert) {
			assert.equal(this.oM._isValueInThreshold(248, 237, 10), false, "value is lower"); // (reference value, actual value, threshold)
			assert.equal(this.oM._isValueInThreshold(248, 259, 10), false, "value is upper"); // (reference value, actual value, threshold)
		});

		// BCP 2080183678
		QUnit.test("_areMouseEventCoordinatesInThreshold works properly", function (assert) {
			this.oM._oMousedownPosition = { clientX: 20, clientY: 20 };
			assert.equal(this.oM._areMouseEventCoordinatesInThreshold(27, 27, 10), true, "both distances between mousedown and mouseup clientX, clientY are within the threshold");
			assert.equal(this.oM._areMouseEventCoordinatesInThreshold(27, 37, 10), false, "the distance between mousedown and mouseup clientY is not within the threshold");
			assert.equal(this.oM._areMouseEventCoordinatesInThreshold(37, 27, 10), false, "the distance between mousedown and mouseup clientX is not within the threshold");
			assert.equal(this.oM._areMouseEventCoordinatesInThreshold(37, 37, 10), false, "both distances between mousedown and mouseup clientX, clientY are not within the threshold");
			delete this.oM._oMousedownPosition;
			assert.equal(this.oM._areMouseEventCoordinatesInThreshold(27, 27, 10), false, "there is no mousedown data stored, cannot check, return false");
		});

		// BCP: 1880151681
		QUnit.test("Selecting a weeknumber does not throw an error", async function (assert) {
			// Arrange
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			var oTarget = this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1],
				oMouseEvent = { clientX: 10, clientY: 10, target: oTarget },
				deviceStub = this.stub(Device.support, "touch").value(true);

			// Act
			this.oM._oMousedownPosition = oMouseEvent;
			this.oM.onmouseup(oMouseEvent);

			// Assert
			assert.ok(true, "onmouseup does not throw an exception when weeknum is selected");

			deviceStub.restore();
		});

		// BCP: 1880151681
		QUnit.test("Selecting a day header does not throw an error", async function (assert) {
			// Arrange
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			var oTarget = this.oM.getDomRef().querySelector(".sapUiCalWH"),
				oMouseEvent = { clientX: 10, clientY: 10, target: oTarget },
				deviceStub = this.stub(Device.support, "touch").value(true);

			// Act
			this.oM._oMousedownPosition = oMouseEvent;
			this.oM.onmouseup(oMouseEvent);

			// Assert
			assert.ok(true, "onmouseup does not throw an exception when day header is selected");

			deviceStub.restore();
			this.oM.destroy();
		});

		QUnit.test("Date can't be selected via mouse's right button click", function (assert) {
			// Arrange
			var oTarget = document.createElement("span");
			oTarget.classList.add("sapUiCalItemText");
			var oMouseEvent = { clientX: 10, clientY: 10, target: oTarget, button: 2 },
				deviceStub = this.stub(Device.support, "touch").value(true),
				isSelectedDaySpy = this.spy(this.oM, "_selectDay");

			//act
			this.oM._oMousedownPosition = oMouseEvent;
			this.oM.onmouseup(oMouseEvent);

			//assert
			assert.notOk(isSelectedDaySpy.called, "onmouseup with the right button on the mouse does not invoke _selectDay");

			//cleanup
			deviceStub.restore();
			isSelectedDaySpy.restore();
		});

		QUnit.test("Selecting a week number in Edge + touch does not cause day selection", async function (assert) {
			// Arrange
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			var oTarget = this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1],
				oMouseEvent = { clientX: 10, clientY: 10, target: oTarget },
				isSelectedDaySpy = this.spy(this.oM, "_selectDay"),
				oBrowserStub = this.stub(Device, "browser").value({edge: true});

			//act
			this.oM._handleMousedown(oMouseEvent, CalendarDate.fromLocalJSDate(UI5Date.getInstance(2017, 6, 20), this.oM.getPrimaryCalendarType()));

			//assert
			assert.strictEqual(isSelectedDaySpy.called, false, "_handleMousedown does not invoke _selectDay in Edge");

			//cleanup
			oBrowserStub.restore();
			isSelectedDaySpy.restore();
		});

		QUnit.test("select event is also called when click on sapUiCalDayName", async function (assert) {
			// Arrange
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			var oTarget = document.createElement("span"),
				oTargetParent = document.createElement("div"),
				oMouseEvent = { clientX: 10, clientY: 10, target: oTarget},
				oMonthSelectSpy = this.spy(this.oM, "fireSelect");
			this.stub(Device.support, "touch").value(true);

			oTarget.classList.add("sapUiCalDayName");
			oTargetParent.setAttribute('data-sap-day', "20170101");
			oTargetParent.appendChild(oTarget);
			this.oM._oMousedownPosition = oMouseEvent;
			this.oM._oItemNavigation = new ItemNavigation();

			// Act
			this.oM.onmouseup(oMouseEvent);

			// Assert
			assert.equal(oMonthSelectSpy.callCount, 1, "select was fired");
		});

		QUnit.test("select event is also called when click on sapUiCalItemText", async function (assert) {
			// Arrange
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			var oTarget = document.createElement("span"),
				oTargetParent = document.createElement("div"),
				oMouseEvent = { clientX: 10, clientY: 10, target: oTarget},
				oMonthSelectSpy = this.spy(this.oM, "fireSelect");
			this.stub(Device.support, "touch").value(true);

			oTarget.classList.add("sapUiCalItemText");
			oTargetParent.setAttribute('data-sap-day', "20170101");
			oTargetParent.appendChild(oTarget);
			this.oM._oMousedownPosition = oMouseEvent;
			this.oM._oItemNavigation = new ItemNavigation();

			// Act
			this.oM.onmouseup(oMouseEvent);

			// Assert
			assert.equal(oMonthSelectSpy.callCount, 1, "select was fired");
		});

		QUnit.test("setting startDate doesn't apply focus", async function (assert) {
			// Arrange
			var oMonthFocusDateSpy = this.spy(this.oM, "setDate"),
				oLastMonthDate = UI5Date.getInstance();

			oLastMonthDate.setMonth(oLastMonthDate.getMonth() - 1);
			this.oM.displayDate(oLastMonthDate);
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Act
			this.oM.displayDate(UI5Date.getInstance());

			// Assert
			assert.equal(oMonthFocusDateSpy.callCount, 0, "select was fired");
		});

		QUnit.test("_checkDateSelected does not throw when a DateRange has only endDate set (no startDate)", function (assert) {
			// Prepare
			const oEndDate = UI5Date.getInstance(2026, 8, 17), // Sep 17 2026
				oOtherDate = UI5Date.getInstance(2026, 8, 10),
				oDateRange = new DateRange({ endDate: oEndDate });

			this.oM.setIntervalSelection(true);
			this.oM.addAggregation("selectedDates", oDateRange, true);

			// Act - a start-less range must not throw (a throw would fail the test)
			const iSelectedEnd = this.oM._checkDateSelected(CalendarDate.fromLocalJSDate(oEndDate)),
				iSelectedOther = this.oM._checkDateSelected(CalendarDate.fromLocalJSDate(oOtherDate));

			// Assert
			assert.strictEqual(iSelectedEnd, 0, "The endDate day is not marked when no startDate is set (iSelected=0)");
			assert.strictEqual(iSelectedOther, 0, "Other days are not selected (iSelected=0)");
		});

		QUnit.module("Aria", {
			beforeEach: function() {
				//Prepare
				this.sOldLanguage = Localization.getLanguage();
				Localization.setLanguage("en-US");//due to text strings for built-in CalendarDayType texts

				this.oLegend = new CalendarLegend({
					items: [
						new CalendarLegendItem({
							type: CalendarDayType.Type01,
							text: "National Holidays"
						})]
				});

				this.oSut = new Month({
					date: UI5Date.getInstance(2016, 0, 1),
					legend: this.oLegend,
					specialDates: [
						new DateTypeRange({
							startDate: UI5Date.getInstance(2016, 0, 1),
							endDate:  UI5Date.getInstance(2016, 0, 1),
							type: CalendarDayType.Type01 /* Calendar Legend Item exists for this type*/
						}),
						new DateTypeRange({
							startDate: UI5Date.getInstance(2016, 0, 2),
							endDate:  UI5Date.getInstance(2016, 0, 2),
							type: CalendarDayType.Type02 /* Calendar Legend Item DOES not exist for this type*/
						})
					]
				});
			},
			afterEach: function() {
				//Clear
				this.oSut.destroy();
				this.oLegend.destroy();
				Localization.setLanguage(this.sOldLanguage);
			}
		});

		QUnit.test("General ARIA", async function (assert) {
			// Arrange
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			assert.notOk(this.oSut.$().attr("aria-readonly"), "Month doesn't have aria-readonly on it");
		});

		QUnit.test("First DOM element with role='rowheader' has week label set", async function (assert) {
			// Arrange
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();
			var oRowHeader = this.oSut.$().find("[role='rowheader']")[0],
				aAriaLabels = oRowHeader.getAttribute("aria-labelledby").split(" ");

			// Assert
			assert.equal(
				aAriaLabels[0],
				InvisibleText.getStaticId("sap.ui.unified", "CALENDAR_WEEK"),
				"Week row info is corretly added"
			);

			assert.equal(
				aAriaLabels[1],
				oRowHeader.id,
				"Week row info is corretly added"
			);
		});

		QUnit.test("Day cells have role gridcell", async function (assert) {
			// Arrange
			this.oSut.placeAt('qunit-fixture');
			await nextUIUpdate();

			// Assert
			assert.equal(jQuery("#" + this.oSut.getId() + "-20160105").attr("role"), "gridcell", "The day cell has role gridcell");
		});

		QUnit.test("Wrapper of day cells has role row", async function (assert) {
			// Arrange
			this.oSut.placeAt('qunit-fixture');
			await nextUIUpdate();

			// Assert
			assert.equal(this.oSut.getDomRef().childNodes[1].getAttribute("role"), "row", "The day cell's wrapper has role row");
		});

		QUnit.test("Special Dates with legend", async function (assert) {
			//Act
			this.oSut.placeAt('qunit-fixture');
			await nextUIUpdate();

			//Assert
			assert.ok(jQuery("#" + this.oSut.getId() + "-20160101").attr("aria-label").indexOf("National Holidays") >= 0,
					"The corresponding legend item's text is used as aria-label");
		});

		QUnit.test("Dummy cell has an invisible text", async function (assert) {
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			assert.strictEqual(document.getElementsByClassName("sapUiCalDummy")[0].innerText,
				Library.getResourceBundleFor("sap.ui.unified").getText("CALENDAR_WEEK"),
				"Dummy cell's accessible name is provided in aria-label");
		});

		QUnit.test("aria-haspopup is rendered on day cell when DateTypeRange has ariaHasPopup set", async function (assert) {
			// Arrange
			this.oSut.addSpecialDate(new DateTypeRange({
				startDate: UI5Date.getInstance(2016, 0, 3),
				type: CalendarDayType.Type01,
				ariaHasPopup: AriaHasPopup.Dialog
			}));
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			const oDayCell = jQuery("#" + this.oSut.getId() + "-20160103").get(0);
			assert.ok(oDayCell, "Day cell for Jan 3 exists");
			assert.strictEqual(oDayCell.getAttribute("aria-haspopup"), "dialog",
				"aria-haspopup=dialog is rendered on the day cell");
		});

		QUnit.test("aria-haspopup is not rendered on day cell without ariaHasPopup set", async function (assert) {
			// Arrange — Jan 1 is already a special date (Type01) but without ariaHasPopup
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			const oDayCell = jQuery("#" + this.oSut.getId() + "-20160101").get(0);
			assert.ok(oDayCell, "Day cell for Jan 1 exists");
			assert.notOk(oDayCell.getAttribute("aria-haspopup"),
				"aria-haspopup is absent when not set on the DateTypeRange");
		});

		QUnit.test("aria-haspopup is rendered on a type=None day cell (no visual marker, attribute only)", async function (assert) {
			// Arrange
			this.oSut.addSpecialDate(new DateTypeRange({
				startDate: UI5Date.getInstance(2016, 0, 4),
				type: CalendarDayType.None,
				ariaHasPopup: AriaHasPopup.Dialog
			}));
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			const oDayCell = jQuery("#" + this.oSut.getId() + "-20160104").get(0);
			assert.ok(oDayCell, "Day cell for Jan 4 exists");
			assert.strictEqual(oDayCell.getAttribute("aria-haspopup"), "dialog",
				"aria-haspopup=dialog is rendered even when type=None");
			assert.notOk(oDayCell.querySelector(".sapUiCalSpecialDate"),
				"No colored bar is rendered for type=None");
		});

		QUnit.test("aria-haspopup reflects the ariaHasPopup value of the DateTypeRange", async function (assert) {
			// Arrange
			this.oSut.addSpecialDate(new DateTypeRange({
				startDate: UI5Date.getInstance(2016, 0, 5),
				type: CalendarDayType.Type02,
				ariaHasPopup: AriaHasPopup.Menu
			}));
			this.oSut.placeAt("qunit-fixture");
			await nextUIUpdate();

			// Assert
			const oDayCell = jQuery("#" + this.oSut.getId() + "-20160105").get(0);
			assert.strictEqual(oDayCell.getAttribute("aria-haspopup"), "menu",
				"aria-haspopup=menu matches the AriaHasPopup.Menu value");
		});

		QUnit.module("Unfinished range selection indication allowance", {
			beforeEach: function () {
				this.oMonth = new Month();
				this.oSelectedRange = new DateRange();

				this.oMonth.addAggregation("selectedDates", this.oSelectedRange);
			},
			afterEach: function () {
				this.oMonth.destroy();
				this.oMonth = null;
			}
		});

		QUnit.test("Unfinished range in intervalSelection mode", function (assert) {
			// Act
			this.oMonth.setIntervalSelection(true);
			this.oSelectedRange.setStartDate(UI5Date.getInstance());

			// Assert
			assert.strictEqual(this.oMonth._isMarkingUnfinishedRangeAllowed(), true,
				"Indication is allowed");
		});

		QUnit.test("Unfinished range not in intervalSelection mode", function (assert) {
			// Act
			this.oSelectedRange.setStartDate(UI5Date.getInstance());

			// Assert
			assert.strictEqual(this.oMonth._isMarkingUnfinishedRangeAllowed(), false,
				"Indication is not allowed");
		});

		QUnit.test("Finished range in intervalSelection mode", function (assert) {
			// Act
			this.oMonth.setIntervalSelection(true);
			this.oSelectedRange.setStartDate(UI5Date.getInstance());
			this.oSelectedRange.setEndDate(UI5Date.getInstance());

			// Assert
			assert.strictEqual(this.oMonth._isMarkingUnfinishedRangeAllowed(), false,
				"Indication is not allowed");
		});

		QUnit.test("Finished range not in intervalSelection mode", function (assert) {
			// Act
			this.oSelectedRange.setStartDate(UI5Date.getInstance());
			this.oSelectedRange.setEndDate(UI5Date.getInstance());

			// Assert
			assert.strictEqual(this.oMonth._isMarkingUnfinishedRangeAllowed(), false,
				"Indication is not allowed");
		});

		QUnit.test("Month in intervalSelection mode and no selection started", function (assert) {
			// Act
			this.oMonth.setIntervalSelection(true);
			this.oMonth.removeAllAggregation("selectedDates");

			// Assert
			assert.strictEqual(this.oMonth._isMarkingUnfinishedRangeAllowed(), false,
				"Indication is not allowed");
		});

		QUnit.module("Unfinished range selection indication in the DOM");

		QUnit.test("Unfinished interval selection feedback when using keyboard", async function (assert) {
			// Prepare
			var aItemsMarkedAsBetween,
				oMonth = new Month({
					intervalSelection: true,
					date: UI5Date.getInstance(2018, 9, 16), // 2018, October 16
					selectedDates: new DateRange({
						startDate: UI5Date.getInstance(2018, 9, 14) // 2018, October 14
					})
				});

			oMonth.placeAt("qunit-fixture");
			await nextUIUpdate();

			aItemsMarkedAsBetween = jQuery('.sapUiCalItemSelBetween');

			// Assert
			assert.strictEqual(aItemsMarkedAsBetween.length, 0, "No dates marked yet");

			oMonth.destroy();
		});

		QUnit.test("Unfinished interval selection feedback when using mouse", async function(assert) {
			//arrange
			var oMonth = new Month({
					intervalSelection: true,
					date: UI5Date.getInstance(2017, 6, 19) //2017, July 19
				}),
				$HoveredDate,
				$HoveredDateBefore,
				oSelectedDate = new DateRange({ startDate: UI5Date.getInstance(2017, 6, 19) });

			oMonth.placeAt("qunit-fixture");
			await nextUIUpdate();

			//act - hover a date, with nothing selected yet
			$HoveredDate = jQuery("#" + oMonth.getId() + "-20170725");
			oMonth.onmouseover({ target: $HoveredDate }); //2017, July 25

			//assert
			assert.equal(jQuery('.sapUiCalItemSelBetween').length, 0, 'no selection feedback yet');

			//act - hover the same end date
			oMonth.addSelectedDate(oSelectedDate);
			oMonth.onmouseover({ target: $HoveredDate }); //2017, July 25

			//assert
			assert.equal(jQuery('.sapUiCalItemSelBetween').length, 5, 'selection feedback is applied');

			//act - hover a date before the selected.startDate
			$HoveredDateBefore = jQuery("#" + oMonth.getId() + "-20170712");
			oMonth.onmouseover({ target: $HoveredDateBefore }); //2017, July 12

			//assert
			assert.equal(jQuery('.sapUiCalItemSelBetween').length, 6, 'selection feedback is applied on hovered dates before start date');

			//act - finish selection and then hover
			oMonth.getSelectedDates()[0].setEndDate(UI5Date.getInstance(2017, 6, 12));
			oMonth.onmouseover({ target: $HoveredDate }); //2017, July 25

			//assert
			assert.equal(jQuery('.sapUiCalItemSelBetween').length, 6, 'no additional selection feedback after end date has been given');

			//clean
			oMonth.destroy();
		});

		QUnit.test("_markDatesBetweenStartAndHoveredDate", async function (assert) {
			// Prepare
			var aItemsMarkedAsBetween,
				oMonth = new Month({
					intervalSelection: true,
					date: UI5Date.getInstance(2018, 8, 1)
				});

			oMonth.placeAt("qunit-fixture");
			await nextUIUpdate();

			oMonth._oMinDate = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2018, 8, 10));
			oMonth._oMaxDate = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2018, 8, 20));

			// Act
			oMonth._markDatesBetweenStartAndHoveredDate(20180810, 20220820);

			aItemsMarkedAsBetween = jQuery('.sapUiCalItemSelBetween');

			// Assert
			assert.strictEqual(aItemsMarkedAsBetween.length, 9, "9 days inside the interval");

			// Act
			oMonth._markDatesBetweenStartAndHoveredDate(20180801, 20220820);

			aItemsMarkedAsBetween = jQuery('.sapUiCalItemSelBetween');

			// Assert
			assert.strictEqual(aItemsMarkedAsBetween.length, 9, "9 days inside the interval");

			// Act
			oMonth._markDatesBetweenStartAndHoveredDate(20180810, 20220830);

			aItemsMarkedAsBetween = jQuery('.sapUiCalItemSelBetween');

			// Assert
			assert.strictEqual(aItemsMarkedAsBetween.length, 9, "9 days inside the interval");

			oMonth.destroy();
		});

		QUnit.module("_isIntervalSelected function", {
			beforeEach: function () {
				this.oM = new Month();
				this.oRangeSelection = new DateRange({
					startDate: UI5Date.getInstance(2018, 9, 14),
					endDate: UI5Date.getInstance(2018,9,24)
				});
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
				this.oRangeSelection.destroy();
				this.oRangeSelection = null;
			}
		});

		QUnit.test("_isIntervalSelected function with missing selected date", function(assert){
			//act
			this.oM.addSelectedDate(new DateRange());

			// Assert
			assert.notOk(!!this.oM._isIntervalSelected(this.oRangeSelection),"Not same interval selected");
		});

		QUnit.test("_isIntervalSelected function with selected startDate and missing endDate", function(assert){
			//act
			this.oM.addSelectedDate(new DateRange({
				startDate: UI5Date.getInstance(2018,1,24)
			}));

			// Assert
			assert.notOk(!!this.oM._isIntervalSelected(this.oRangeSelection),"Not same interval selected");
		});

		QUnit.test("_isIntervalSelected function with selected endDate and missng startDate", function(assert){
			//act
			this.oM.addSelectedDate(new DateRange({
				endDate: UI5Date.getInstance(2018,1,24)
			}));

			// Assert
			assert.notOk(!!this.oM._isIntervalSelected(this.oRangeSelection), "Not same interval selected");
		});

		QUnit.test("_isIntervalSelected function with the different selected startDate, endDate and range selection date", function(assert){
			//act
			this.oM.addSelectedDate(new DateRange({
				startDate: UI5Date.getInstance(2018, 1, 14),
				endDate: UI5Date.getInstance(2018,1,24)
			}));

			// Assert
			assert.notOk(!!this.oM._isIntervalSelected(this.oRangeSelection), "Not same interval selected");
		});

		QUnit.test("_isIntervalSelected function with the same startDate and endDate", function(assert){
			//act
			this.oM.addSelectedDate(new DateRange({
				startDate: UI5Date.getInstance(2018, 9, 14),
				endDate: UI5Date.getInstance(2018,9,24)
			}));

			// Assert
			assert.ok(!!this.oM._isIntervalSelected(this.oRangeSelection), "Same interval selected");
		});

		QUnit.module("_getDateTypes function", {
			beforeEach: async function () {
				this.oM = new Month({date: UI5Date.getInstance(2017, 1, 1)}).placeAt("qunit-fixture");
				await nextUIUpdate();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("_getDateTypes doesn't call _getSpecialDates", async function (assert) {
			// Prepare
			var oMonth = new Month();
			var oInternalSelectedDatesSpy = this.spy(oMonth, "_getSpecialDates");

			// Act
			oMonth._getDateTypes(createCalendarDate(2017, 1, 1, true));

			// Assert
			assert.ok(oInternalSelectedDatesSpy.called, "_getSpecialDates was not called");

			// Prepare
			oMonth.placeAt("qunit-fixture");
			await nextUIUpdate();
			oInternalSelectedDatesSpy.resetHistory();

			// Act
			oMonth._getDateTypes(createCalendarDate(2017, 1, 1, true));

			// Assert
			assert.ok(oInternalSelectedDatesSpy.notCalled, "_getSpecialDates was not called");

			// Clean
			oMonth.destroy();
		});

		QUnit.test("_getDateTypes when Type01 and NonWorking types are set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: oDate
				}),
				oSpecialDate2 = new DateTypeRange({
					type: CalendarDayType.NonWorking,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.addSpecialDate(oSpecialDate2);

			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 2, "Two types are returned");
			assert.equal(aDayTypes[0].type, "Type01", "Type01 is returned");
			assert.equal(aDayTypes[1].type, "NonWorking", "NonWorking type is returned");
		});

		QUnit.test("_getDateTypes when NonWorking and Type01 types are set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.NonWorking,
					startDate: oDate
				}),
				oSpecialDate2 = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.addSpecialDate(oSpecialDate2);

			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 2, "Two types are returned");
			assert.equal(aDayTypes[0].type, "NonWorking", "NonWorking type is returned");
			assert.equal(aDayTypes[1].type, "Type01", "Type01 is returned");
		});

		QUnit.test("_getDateTypes when Type01, NonWorking and Type03 types are set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: oDate
				}),
				oSpecialDate2 = new DateTypeRange({
					type: CalendarDayType.NonWorking,
					startDate: oDate
				}),
				oSpecialDate3 = new DateTypeRange({
					type: CalendarDayType.Type03,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.addSpecialDate(oSpecialDate2);
			this.oM.addSpecialDate(oSpecialDate3);

			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 2, "Two types are returned");
			assert.equal(aDayTypes[0].type, "Type01", "Type01 is returned since it was set first");
			assert.equal(aDayTypes[1].type, "NonWorking", "NonWorking type is returned");
		});

		QUnit.test("_getDateTypes when Type02 and Type01 types are set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.Type02,
					startDate: oDate
				}),
				oSpecialDate2 = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.addSpecialDate(oSpecialDate2);

			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 1, "Only one type is returned");
			assert.equal(aDayTypes[0].type, "Type02", "Type02 is returned since it was set first");
		});

		QUnit.test("_getDateTypes when only Type01 is set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.Type01,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 1, "Only one type is returned");
			assert.equal(aDayTypes[0].type, "Type01", "Type01 is returned");
		});

		QUnit.test("_getDateTypes when only NonWorking is set", async function (assert) {
			var aDayTypes,
				oDate = UI5Date.getInstance(2017, 1, 20),
				oSpecialDate1 = new DateTypeRange({
					type: CalendarDayType.NonWorking,
					startDate: oDate
				});

			this.oM.addSpecialDate(oSpecialDate1);
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();

			aDayTypes = this.oM._getDateTypes(createCalendarDate(2017, 1, 20, true));

			// Assert
			assert.equal(aDayTypes.length, 1, "Only one type is returned");
			assert.equal(aDayTypes[0].type, "NonWorking", "NonWorking is returned");
		});


		QUnit.module("Week selection allowance", {
			beforeEach: function () {
				this.oM = new Month({
					primaryCalendarType: CalendarType.Gregorian
				});
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("Single day selection (by default)", function (assert) {
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for single days selection");
		});

		QUnit.test("Multiple day seleciton", function (assert) {
			this.oM.setSingleSelection(false);
			assert.ok(this.oM._isWeekSelectionAllowed(), "Week selection is allowed for multiple days selection");
		});

		QUnit.test("Single interval selection", function (assert) {
			this.oM.setIntervalSelection(true);
			assert.ok(this.oM._isWeekSelectionAllowed(), "Week selection is allowed for single interval selection");
		});

		QUnit.test("Multiple interval selection", function (assert) {
			this.oM.setIntervalSelection(true);
			this.oM.setSingleSelection(false);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for multiple interval selection");
		});

		QUnit.test("Calendar type other than Gregorian", function (assert) {
			var oCalendarType = CalendarType;

			// Islamic
			this.oM.setPrimaryCalendarType(oCalendarType.Islamic);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for Islamic calendars");

			// Japanese
			this.oM.setPrimaryCalendarType(oCalendarType.Japanese);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for Japanese calendars");

			// Persian
			this.oM.setPrimaryCalendarType(oCalendarType.Persian);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for Persian calendars");

			// Buddhist
			this.oM.setPrimaryCalendarType(oCalendarType.Buddhist);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed for Buddhist calendars");
		});

		QUnit.test("Custom firstDayOfWeek", function (assert) {
			this.oM.setFirstDayOfWeek(4);
			assert.notOk(this.oM._isWeekSelectionAllowed(), "Week selection isn't allowed when there is custom firstDayOfWeek");
		});


		QUnit.module("Week selection/deselection - Multiple day selection", {
			beforeEach: async function () {
				this.oM = new Month({
					primaryCalendarType: CalendarType.Gregorian
				}).placeAt("qunit-fixture");

				this.oTarget = document.createElement("span");
				this.oTargetParent = document.createElement("div");

				this.oTargetParent.setAttribute('data-sap-day', "20170101");
				this.oTargetParent.appendChild(this.oTarget);

				await nextUIUpdate();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			},
			assertMultipleDaySelectionWeekSelected: function (oWeekNumberSelectSpy, assert) {
				var aSelectedDates = this.oM.getSelectedDates(),
					bIntervalIsSelected;

				// Check if any of the DateRanges in selectedDates has endDate
				bIntervalIsSelected = aSelectedDates.some(function (oDate) {
					return !!oDate.getEndDate();
				});

				assert.ok(oWeekNumberSelectSpy.called, "weekNumberSelect event was fired");
				assert.strictEqual(aSelectedDates.length, 7, "All 7 days from the week were selected");
				assert.notOk(bIntervalIsSelected, "Each selected date is a singular date and not an interval");
			},
			assertSingleIntervalSelectionWeekSelected: function (oWeekNumberSelectSpy, assert) {
				var aSelectedDates = this.oM.getSelectedDates(),
					oWeekInterval = aSelectedDates[0],
					oIntervalStartDate = oWeekInterval && oWeekInterval.getStartDate(),
					oIntervalEndDate = oWeekInterval && oWeekInterval.getEndDate();

				assert.ok(oWeekNumberSelectSpy.called, "weekNumberSelect event was fired");
				assert.strictEqual(aSelectedDates.length, 1, "Only the week interval is in selectedDates");
				assert.ok(!!oWeekInterval, "Week interval is selected");
				assert.ok(!!oIntervalStartDate && !!oIntervalEndDate, "Week interval has both startDate and endDate");
				// TODO: 6 days apart
			},
			assertWeekDeselected: function (oWeekNumberSelectSpy, assert) {
				assert.ok(oWeekNumberSelectSpy.called, "weekNumberSelect event was fired");
				assert.strictEqual(this.oM.getSelectedDates().length, 0, "Selected week days are removed");
			}
		});

		QUnit.test("[Multiple day selection] Shift + Space shortcut", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = {
					target: this.oTarget,
					shiftKey: true,
					keyCode: KeyCodes.SPACE,
					stopPropagation: function () {},
					preventDefault: function () {}
				};

			this.stub(Device.support, "touch").value(true);

			this.oM.setSingleSelection(false);

			// Act
			this.oM.onsapselectmodifiers(oMockEvent); // Select the week
			// Assert
			this.assertMultipleDaySelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM.onsapselectmodifiers(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Multiple day selection] Week number click on touch devices", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = { target: this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1] };

			this.stub(Device.support, "touch").value(true);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);

			this.oM.setSingleSelection(false);

			// Act
			this.oM.onmouseup(oMockEvent); // Select the week
			// Assert
			this.assertMultipleDaySelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM.onmouseup(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Multiple day selection] Week number click on non-touch devices", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = { target: this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1] };

			this.stub(Device.support, "touch").value(false);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);

			this.oM.setSingleSelection(false);

			// Act
			this.oM._handleMousedown(oMockEvent); // Select the week
			// Assert
			this.assertMultipleDaySelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM._handleMousedown(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Single interval selection] Shift + Space shortcut", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = {
					target: this.oTarget,
					shiftKey: true,
					keyCode: KeyCodes.SPACE,
					stopPropagation: function () {},
					preventDefault: function () {}
				};

			this.stub(Device.support, "touch").value(true);
			this.oM.setIntervalSelection(true);

			// Act
			this.oM.onsapselectmodifiers(oMockEvent); // Select the week
			// Assert
			this.assertSingleIntervalSelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM.onsapselectmodifiers(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Single interval selection] Week number click on touch devices", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = { target: this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1] };

			this.stub(Device.support, "touch").value(true);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);
			this.oM.setIntervalSelection(true);

			// Act
			this.oM.onmouseup(oMockEvent); // Select the week
			// Assert
			this.assertSingleIntervalSelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM.onmouseup(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Single interval selection] Week number click on non-touch devices", function (assert) {
			// Prepare
			var oWeekNumberSelectSpy = this.spy(this.oM, "fireWeekNumberSelect"),
				oMockEvent = { target: this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1] };

			this.stub(Device.support, "touch").value(false);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);

			this.oM.setIntervalSelection(true);

			// Act
			this.oM._handleMousedown(oMockEvent); // Select the week
			// Assert
			this.assertSingleIntervalSelectionWeekSelected(oWeekNumberSelectSpy, assert);

			// Act
			this.oM._handleMousedown(oMockEvent); // Deselect it
			// Assert
			this.assertWeekDeselected(oWeekNumberSelectSpy, assert);
		});

		QUnit.test("[Single interval selection] select event fires when week number is clicked", function (assert) {
			// Prepare
			var oSelectSpy = this.spy(this.oM, "fireSelect"),
				oMockEvent = { target: this.oM.getDomRef().querySelectorAll(".sapUiCalWeekNum")[1] };

			this.stub(Device.support, "touch").value(false);
			this.oM.setIntervalSelection(true);

			// Act - select week
			this.oM._handleMousedown(oMockEvent);
			// Assert
			assert.ok(oSelectSpy.calledOnce, "select event fired after week number click");

			// Act - deselect same week
			this.oM._handleMousedown(oMockEvent);
			// Assert
			assert.strictEqual(oSelectSpy.callCount, 2, "select event fired again when week is deselected");
		});

		QUnit.test("_handleWeekSelection", function(assert) {
			// Prepare
			var oStartDateInBounds = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2016, 0, 3)),
				oStartDateOutBounds = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2016, 0, 10)),
				oMinDate = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2016, 0, 1)),
				oMaxDate = CalendarDate.fromLocalJSDate(UI5Date.getInstance(2016, 0, 8)),
				oMinDateStub = this.stub(this.oM, "_oMinDate").value(oMinDate),
				oMaxDateStub = this.stub(this.oM, "_oMaxDate").value(oMaxDate),
				oGetParentStub = this.stub(this.oM, "getParent").returns({
					_oMinDate: oMinDate,
					_oMaxDate: oMaxDate,
					isA: function () {
						return false;
					}
				}),
				oGetIntervalSelectionStub = this.stub(this.oM, "getIntervalSelection").returns(true),
				oGetSingleSelectionStub,
				oHandleWeekSelectionByMultipleDaysSpy = this.spy(this.oM, "_handleWeekSelectionByMultipleDays"),
				oHandleWeekSelectionBySingleIntervalSpy = this.spy(this.oM, "_handleWeekSelectionBySingleInterval");

			// Act - Out of Bounds
			this.oM._handleWeekSelection(oStartDateOutBounds);

			// Assert
			assert.ok(
				oHandleWeekSelectionBySingleIntervalSpy.notCalled,
				"Single interval selection not called when outside of min/max constraints"
			);

			// Act - In Bounds
			this.oM._handleWeekSelection(oStartDateInBounds);

			// Assert
			assert.ok(
				oHandleWeekSelectionBySingleIntervalSpy.calledWith(2, oStartDateInBounds, oMaxDate),
				"Single interval selection called when inside the min/max constraints"
			);

			// Prepare
			oGetIntervalSelectionStub.restore();
			oGetSingleSelectionStub = this.stub(this.oM, "getSingleSelection").returns(false);

			// Act - Out of Bounds
			this.oM._handleWeekSelection(oStartDateOutBounds);

			// Assert
			assert.ok(
				oHandleWeekSelectionByMultipleDaysSpy.notCalled,
				"Week selection by multiple day selection not called when outside of min/max constraints"
			);

			// Act - In Bounds
			this.oM._handleWeekSelection(oStartDateInBounds);

			// Assert
			assert.ok(
				oHandleWeekSelectionByMultipleDaysSpy.calledWith(2, oStartDateInBounds, oMaxDate),
				"Week selection by multiple day selection called when inside the min/max constraints"
			);

			// Clean
			oGetSingleSelectionStub.restore();
			oHandleWeekSelectionByMultipleDaysSpy.restore();
			oHandleWeekSelectionBySingleIntervalSpy.restore();
			oGetParentStub.restore();
			oMinDateStub.restore();
			oMaxDateStub.restore();
		});

		QUnit.module("Multiselect mode (SHIFT + Click/ENTER)", {
			beforeEach: async function () {
				this.oM = new Month({
					singleSelection: false,
					primaryCalendarType: CalendarType.Gregorian
				}).placeAt("qunit-fixture");

				this.oRangeStart = document.createElement("span");
				this.oRangeEnd = document.createElement("span");
				this.oRangeStartParent = document.createElement("div");
				this.oRangeEndParent = document.createElement("div");

				this.oRangeStart.classList.add("sapUiCalItemText");
				this.oRangeEnd.classList.add("sapUiCalItemText");

				this.oRangeStartParent.setAttribute('data-sap-day', "20180911");
				this.oRangeEndParent.setAttribute('data-sap-day', "20180914");

				this.oRangeStartParent.appendChild(this.oRangeStart);
				this.oRangeEndParent.appendChild(this.oRangeEnd);

				await nextUIUpdate();
			},
			afterEach: function () {
				this.oM.destroy();
				this.oM = null;
			}
		});

		QUnit.test("Allowance", function (assert) {
			assert.ok(this.oM._isConsecutiveDaysSelectionAllowed(),
					"Multiselect is allowed on multiple day selection");

			this.oM.setSingleSelection(true);
			assert.notOk(this.oM._isConsecutiveDaysSelectionAllowed(),
					"Multiselect isn't allowed on single day selection");

			this.oM.setIntervalSelection(true);
			assert.notOk(this.oM._isConsecutiveDaysSelectionAllowed(),
					"Multiselect isn't allowed on multiple interval selection");

			this.oM.setSingleSelection(false);
			assert.notOk(this.oM._isConsecutiveDaysSelectionAllowed(),
					"Multiselect isn't allowed on single interval selection");
		});

		QUnit.test("Selecting/Deselecting a range using SHIFT+ENTER", function (assert) {
			// Prepare
			var oRangeStartEvent = {
					target: this.oRangeStart,
					stopPropagation: function () {},
					preventDefault: function () {}
				},
				oRangeEndEvent = {
					target: this.oRangeEnd,
					shiftKey: true,
					keyCode: KeyCodes.ENTER,
					stopPropagation: function () {},
					preventDefault: function () {}
				},
				oDeselectionEvent = {
					target: this.oRangeStart,
					shiftKey: true,
					keyCode: KeyCodes.ENTER,
					stopPropagation: function () {},
					preventDefault: function () {}
				};

			this.stub(Device.support, "touch").value(true);

			// Act
			this.oM.onsapselect(oRangeStartEvent); // Selecting the interval's starting day
			this.oM.onsapselectmodifiers(oRangeEndEvent); // SHIFT + ENTER on interval's ending day
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 4, "All 4 days between have been selected");

			// Act
			this.oM.onsapselectmodifiers(oDeselectionEvent); // SHIFT + ENTER back on interval's starting day
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 0, "All 4 days between have been deselected");
		});

		QUnit.test("Selecting/Deselecting a range using SHIFT+Click on touch device", function (assert) {
			// Prepare
			var oRangeStartEvent = {
					target: this.oRangeStart
				},
				oRangeEndEvent = {
					target: this.oRangeEnd,
					shiftKey: true
				},
				oDeselectionEvent = {
					target: this.oRangeStart,
					shiftKey: true
				};

			this.stub(Device.support, "touch").value(true);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);

			// Act
			this.oM.onmouseup(oRangeStartEvent); // Click on interval's starting day
			this.oM.onmouseup(oRangeEndEvent); // SHIFT + click on interval's ending day
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 4, "All 4 days between have been selected");

			// Act
			this.oM.onmouseup(oDeselectionEvent); // Shift + click back on interval's starting day
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 0, "All 4 days between have been deselected");
		});

		QUnit.test("Selecting/Deselecting a range using SHIFT+Click on non-touch device", function (assert) {
			// Prepare
			var oRangeStartEvent = {
					target: this.oRangeStart,
					button: 0,
					preventDefault: function () {},
					setMark: function () {}
				},
				oRangeEndEvent = {
					target: this.oRangeEnd,
					shiftKey: true,
					button: 0,
					preventDefault: function () {},
					setMark: function () {}
				},
				oDeselectionEvent = {
					target: this.oRangeStart,
					shiftKey: true,
					button: 0,
					preventDefault: function () {},
					setMark: function () {}
				};

			this.stub(Device.support, "touch").value(false);
			this.stub(this.oM, "_areMouseEventCoordinatesInThreshold").returns(true);

			// Act
			// Pass a second parameter, because for selecting single day, _handleMousedown will call
			// _selectDay with that parameter. Normally it would be set on "afterFocus", but since we mock
			// the selection, than there will be no focused date.
			this.oM._handleMousedown(oRangeStartEvent, this.oM._getSelectedDateFromEvent(oRangeStartEvent)); // Click on interval's starting day
			this.oM._handleMousedown(oRangeEndEvent); // SHIFT + click back on interval's starting day
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 4, "All 4 days between have been selected");

			// Act
			this.oM._handleMousedown(oDeselectionEvent);
			// Assert
			assert.strictEqual(this.oM.getSelectedDates().length, 0, "All 4 days between have been deselected");
		});

	})();

	QUnit.module("Space key cancel action", {
		beforeEach: async function () {
			this.oM = new Month();
			this.oM.placeAt("qunit-fixture");
			await nextUIUpdate();
			this.oSelectSpy = this.spy(this.oM, "fireSelect");
			this.oTarget = this.oM.getDomRef().querySelector(".sapUiCalItem");
		},
		afterEach: function () {
			this.oM.destroy();
			this.oM = null;
		}
	});

	QUnit.test("Space keyup selects the focused day", function (assert) {
		var oMockEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };

		// act
		this.oM.onkeydown(oMockEvent);
		this.oM.onkeyup(oMockEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 1, "fireSelect is called once");
	});

	QUnit.test("Space keydown alone does not select (no premature selection on keydown)", function (assert) {
		var oMockEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };

		// act
		this.oM.onkeydown(oMockEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 0, "fireSelect is not called on keydown");
	});

	QUnit.test("Space then Escape cancels selection — case 1: Escape pressed and released before Space released", function (assert) {
		var oSpaceEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };
		var oEscapeEvent = { which: KeyCodes.ESCAPE };

		// act: Space down, Escape down, Escape up, Space up
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeydown(oEscapeEvent);
		this.oM.onkeyup(oEscapeEvent);
		this.oM.onkeyup(oSpaceEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 0, "fireSelect is not called");
	});

	QUnit.test("Space then Escape cancels selection — case 2: Escape held past Space release", function (assert) {
		var oSpaceEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };
		var oEscapeEvent = { which: KeyCodes.ESCAPE };

		// act: Space down, Escape down, Space up, Escape up
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeydown(oEscapeEvent);
		this.oM.onkeyup(oSpaceEvent);
		this.oM.onkeyup(oEscapeEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 0, "fireSelect is not called");
	});

	QUnit.test("Space then Shift cancels selection — case 1: Shift pressed and released before Space released", function (assert) {
		var oSpaceEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };
		var oShiftEvent = { which: KeyCodes.SHIFT };

		// act: Space down, Shift down, Shift up, Space up
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeydown(oShiftEvent);
		this.oM.onkeyup(oShiftEvent);
		this.oM.onkeyup(oSpaceEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 0, "fireSelect is not called");
	});

	QUnit.test("Space then Shift cancels selection — case 2: Shift held past Space release", function (assert) {
		var oSpaceEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };
		var oShiftEvent = { which: KeyCodes.SHIFT };

		// act: Space down, Shift down, Space up, Shift up
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeydown(oShiftEvent);
		this.oM.onkeyup(oSpaceEvent);
		this.oM.onkeyup(oShiftEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 0, "fireSelect is not called");
	});

	QUnit.test("After cancelled Space press, next Space press selects normally", function (assert) {
		var oSpaceEvent = { which: KeyCodes.SPACE, target: this.oTarget, preventDefault: function () {} };
		var oEscapeEvent = { which: KeyCodes.ESCAPE };

		// act: cancel first press
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeydown(oEscapeEvent);
		this.oM.onkeyup(oEscapeEvent);
		this.oM.onkeyup(oSpaceEvent);

		// act: second press
		this.oM.onkeydown(oSpaceEvent);
		this.oM.onkeyup(oSpaceEvent);

		// assert
		assert.equal(this.oSelectSpy.callCount, 1, "fireSelect is called exactly once on second press");
	});

	QUnit.module("DatesRow Accessibility", {
		beforeEach: async function () {
			this.oDatesRow = new DatesRow({
				showDayNamesLine: true,
				startDate: UI5Date.getInstance(2024, 0, 1),
				days: 7
			});
			this.oDatesRow.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function () {
			this.oDatesRow.destroy();
		}
	});

	QUnit.test("DatesRow day cells reference day name header in aria-describedby", function (assert) {
		// Act
		var $firstDayCell = jQuery("#" + this.oDatesRow.getId() + "-20240101");
		var sDescribedBy = $firstDayCell.attr("aria-describedby");
		var sDayNameHeaderId = this.oDatesRow.getId() + "-WH0";

		// Assert
		assert.ok(sDescribedBy && sDescribedBy.indexOf(sDayNameHeaderId) > -1,
			"aria-describedby contains day name header ID: " + sDayNameHeaderId);
	});

	const oRB = Library.getResourceBundleFor("sap.ui.unified");
	const CalendarDayType = unifiedLibrary.CalendarDayType;

	// ----------------------------------------------------------------
	// Month — Initialization
	// ----------------------------------------------------------------
	QUnit.module("Month — TooltipEnablement — Initialization", {
		beforeEach: function() {
			this.oFlagStub = this.stub(TooltipEnablement, "isEnhancedTooltipEnabled");
		},
		afterEach: function() {
			this.oMonth.destroy();
		}
	});

	QUnit.test("_oTooltipMonth and _oTooltipWeekHeader are not set when feature flag is off", function(assert) {
		// Prepare
		this.oFlagStub.returns(false);

		// Act
		this.oMonth = new Month();

		// Assert
		assert.notOk(this.oMonth._oTooltipMonth,
			"_oTooltipMonth is falsy when the feature flag is off");
		assert.notOk(this.oMonth._oTooltipWeekHeader,
			"_oTooltipWeekHeader is falsy when the feature flag is off");
	});

	QUnit.test("_oTooltipMonth and _oTooltipWeekHeader are created when feature flag is on", function(assert) {
		// Prepare
		this.oFlagStub.returns(true);

		// Act
		this.oMonth = new Month();

		// Assert
		assert.ok(this.oMonth._oTooltipMonth instanceof TooltipEnablement,
			"_oTooltipMonth is a TooltipEnablement instance when the feature flag is on");
		assert.ok(this.oMonth._oTooltipWeekHeader instanceof TooltipEnablement,
			"_oTooltipWeekHeader is a TooltipEnablement instance when the feature flag is on");
	});

	QUnit.test("_mDayCellTooltips is not initialized when feature flag is off", function(assert) {
		// Prepare
		this.oFlagStub.returns(false);

		// Act
		this.oMonth = new Month();

		// Assert
		assert.notOk(this.oMonth._mDayCellTooltips,
			"_mDayCellTooltips is not initialized when the feature flag is off");
	});

	// ----------------------------------------------------------------
	// Month — exit — lifecycle cleanup
	// ----------------------------------------------------------------
	QUnit.module("Month — TooltipEnablement — exit — lifecycle cleanup", {
		beforeEach: function() {
			this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
			this.oMonth = new Month();
		}
		// no afterEach — each test destroys the month itself
	});

	QUnit.test("destroy() calls destroy on both tooltip instances and nulls the references", function(assert) {
		// Prepare
		const oMonthDestroySpy = this.spy(this.oMonth._oTooltipMonth, "destroy");
		const oWeekHeaderDestroySpy = this.spy(this.oMonth._oTooltipWeekHeader, "destroy");

		// Act
		this.oMonth.destroy();

		// Assert
		assert.ok(oMonthDestroySpy.calledOnce,
			"destroy() was called on _oTooltipMonth during month exit");
		assert.strictEqual(this.oMonth._oTooltipMonth, null,
			"_oTooltipMonth is set to null during exit");
		assert.ok(oWeekHeaderDestroySpy.calledOnce,
			"destroy() was called on _oTooltipWeekHeader during month exit");
		assert.strictEqual(this.oMonth._oTooltipWeekHeader, null,
			"_oTooltipWeekHeader is set to null during exit");
	});

	// ----------------------------------------------------------------
	// Month — day cell tooltip
	// ----------------------------------------------------------------
	QUnit.module("Month — TooltipEnablement — day cell tooltip", {
		beforeEach: function() {
			this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
			this.oMonth = new Month("month-dc");
		},
		afterEach: function() {
			this.oMonth.destroy();
		}
	});

	// ----------------------------------------------------------------
	// Month — DOM rendering
	// ----------------------------------------------------------------
	QUnit.module("Month — TooltipEnablement — DOM rendering", {
		beforeEach: async function() {
			this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
			this.oSpecialDate = new DateTypeRange({
				startDate: UI5Date.getInstance(2024, 0, 15),
				type: CalendarDayType.Type01,
				tooltip: "Special Day"
			});
			this.oCal = new Calendar("cal-month-te", {
				tooltip: "My Calendar",
				initialFocusedDate: UI5Date.getInstance(2024, 0, 1),
				showWeekNumbers: true,
				showWeekNumbersHeader: true,
				specialDates: [this.oSpecialDate]
			});
			this.oCal.placeAt("qunit-fixture");
			await nextUIUpdate();
			this.oMonth = this.oCal.getAggregation("month")[0];
			this.oMonth.setTooltip("My Month");
			await nextUIUpdate();
		},
		afterEach: function() {
			this.oCal.destroy();
		}
	});

	QUnit.test("Month invisible tooltip span is rendered in the Calendar DOM", function(assert) {
		// Prepare
		const sExpectedId = this.oMonth.getId() + "-invisibleTooltip";

		// Act
		const oSpan = document.getElementById(sExpectedId);

		// Assert
		assert.ok(oSpan, "Month invisible tooltip span is present in the Calendar DOM");
		assert.strictEqual(oSpan.getAttribute("role"), "tooltip",
			"Month invisible tooltip span has role=tooltip");
	});

	QUnit.test("Month root element has aria-describedby pointing to the invisible tooltip span", function(assert) {
		// Prepare
		const sExpectedId = this.oMonth._oTooltipMonth.getInvisibleTooltipId();

		// Act
		const sDescribedBy = this.oMonth.getDomRef().getAttribute("aria-describedby");

		// Assert
		assert.ok(sDescribedBy && sDescribedBy.includes(sExpectedId),
			"Month root aria-describedby includes the invisible tooltip span id");
	});

	QUnit.test("Month textProvider resolves to the month tooltip text", function(assert) {
		// Assert
		assert.strictEqual(this.oMonth._oTooltipMonth._resolveText(), "My Month",
			"Month tooltip textProvider returns the Month's tooltip property");
	});

	QUnit.test("day cell invisible tooltip span is rendered in the Calendar DOM", function(assert) {
		// Prepare
		const sDateKey = "20240115";
		const sExpectedId = this.oMonth.getId() + "-" + sDateKey + "-invisibleTooltip";

		// Act
		const oSpan = document.getElementById(sExpectedId);

		// Assert
		assert.ok(oSpan, "day cell invisible tooltip span is present in the Calendar DOM");
		assert.strictEqual(oSpan.textContent, "Special Day",
			"day cell invisible tooltip span text matches the special date tooltip");
	});

	QUnit.test("day cell element has aria-describedby pointing to the invisible tooltip span", function(assert) {
		// Prepare
		const sDateKey = "20240115";
		const sExpectedId = this.oMonth.getId() + "-" + sDateKey + "-invisibleTooltip";

		// Act
		const oDayCell = this.oMonth.getDomRef().querySelector("[data-sap-day='" + sDateKey + "']");
		const sDescribedBy = oDayCell && oDayCell.getAttribute("aria-describedby");

		// Assert
		assert.ok(oDayCell, "day cell DOM element exists for 2024-01-15");
		assert.ok(sDescribedBy && sDescribedBy.includes(sExpectedId),
			"day cell aria-describedby includes the invisible tooltip span id");
	});

	// ----------------------------------------------------------------
	// Month — week number tooltip
	// ----------------------------------------------------------------
	QUnit.module("Month — TooltipEnablement — week number tooltip", {
		beforeEach: async function() {
			this.stub(TooltipEnablement, "isEnhancedTooltipEnabled").returns(true);
			this.oCal = new Calendar("cal-month-wn", {
				initialFocusedDate: UI5Date.getInstance(2024, 0, 1),
				showWeekNumbers: true,
				intervalSelection: true
			});
			this.oCal.placeAt("qunit-fixture");
			await nextUIUpdate();
			this.oMonth = this.oCal.getAggregation("month")[0];
		},
		afterEach: function() {
			this.oCal.destroy();
		}
	});

	QUnit.test("_mWeekNumberTooltips is initialized as empty map when feature flag is on", function(assert) {
		// Arrange
		const oMonth = new Month();

		// Assert
		assert.deepEqual(oMonth._mWeekNumberTooltips, {},
			"_mWeekNumberTooltips is initialized as an empty object when the feature flag is on");
		oMonth.destroy();
	});

	QUnit.test("_createWeekNumberTooltip creates a TooltipEnablement with correct text", function(assert) {
		// Act
		const oTip = this.oMonth._createWeekNumberTooltip(3);

		// Assert
		assert.ok(oTip instanceof TooltipEnablement,
			"_createWeekNumberTooltip returns a TooltipEnablement instance");
		assert.strictEqual(this.oMonth._mWeekNumberTooltips[3], oTip,
			"the tooltip is stored under the week number key");
		assert.strictEqual(oTip._resolveText(), oRB.getText("CALENDAR_WEEK_NUMBER", [3]),
			"textProvider returns 'Calendar Week {N}'");
		assert.strictEqual(oTip.getInvisibleTooltipId(), this.oMonth.getId() + "-WNum-3-invisibleTooltip",
			"invisible tooltip id uses the -WNum-{N}-invisibleTooltip suffix");
	});

	QUnit.test("week number invisible tooltip span is rendered in the DOM when intervalSelection is true", function(assert) {
		// Prepare — week 1 of 2024 starts on Jan 1
		const iWeekNumber = this.oMonth._calculateWeekNumber(
			CalendarDate.fromLocalJSDate(UI5Date.getInstance(2024, 0, 1))
		);
		const sExpectedId = this.oMonth.getId() + "-WNum-" + iWeekNumber + "-invisibleTooltip";

		// Act
		const oSpan = document.getElementById(sExpectedId);

		// Assert
		assert.ok(oSpan, "week number invisible tooltip span is present in the DOM");
		assert.strictEqual(oSpan.textContent, oRB.getText("CALENDAR_WEEK_NUMBER", [iWeekNumber]),
			"week number invisible tooltip span text matches 'Calendar Week {N}'");
	});

	QUnit.test("week number cell has aria-describedby pointing to the invisible tooltip span when intervalSelection is true", function(assert) {
		// Prepare
		const iWeekNumber = this.oMonth._calculateWeekNumber(
			CalendarDate.fromLocalJSDate(UI5Date.getInstance(2024, 0, 1))
		);
		const sExpectedId = this.oMonth.getId() + "-WNum-" + iWeekNumber + "-invisibleTooltip";

		// Act
		const oWeekCell = document.getElementById(this.oMonth.getId() + "-WNum-" + iWeekNumber);
		const sDescribedBy = oWeekCell && oWeekCell.getAttribute("aria-describedby");

		// Assert
		assert.ok(oWeekCell, "week number cell DOM element exists");
		assert.ok(sDescribedBy && sDescribedBy.includes(sExpectedId),
			"week number cell aria-describedby includes the invisible tooltip span id");
	});

	QUnit.test("week number cell has no aria-describedby and no invisible span when intervalSelection is false", async function(assert) {
		// Prepare — separate calendar without intervalSelection
		const oCalNoInterval = new Calendar("cal-month-wn-no-interval", {
			initialFocusedDate: UI5Date.getInstance(2024, 0, 1),
			showWeekNumbers: true,
			intervalSelection: false
		});
		oCalNoInterval.placeAt("qunit-fixture");
		await nextUIUpdate();
		const oMonth = oCalNoInterval.getAggregation("month")[0];

		const iWeekNumber = oMonth._calculateWeekNumber(
			CalendarDate.fromLocalJSDate(UI5Date.getInstance(2024, 0, 1))
		);
		const sInvisibleId = oMonth.getId() + "-WNum-" + iWeekNumber + "-invisibleTooltip";

		// Act
		const oWeekCell = document.getElementById(oMonth.getId() + "-WNum-" + iWeekNumber);
		const sDescribedBy = oWeekCell && oWeekCell.getAttribute("aria-describedby");
		const oSpan = document.getElementById(sInvisibleId);

		// Assert
		assert.notOk(sDescribedBy && sDescribedBy.includes(sInvisibleId),
			"week number cell has no aria-describedby pointing to invisible tooltip when intervalSelection is false");
		assert.notOk(oSpan,
			"no invisible tooltip span is rendered when intervalSelection is false");

		oCalNoInterval.destroy();
	});

	QUnit.test("sapUiCalNoIntervalSel class is added when intervalSelection is false", async function(assert) {
		// Prepare
		const oCalNoInterval = new Calendar("cal-month-wn-no-interval-css", {
			initialFocusedDate: UI5Date.getInstance(2024, 0, 1),
			showWeekNumbers: true,
			intervalSelection: false
		});
		oCalNoInterval.placeAt("qunit-fixture");
		await nextUIUpdate();
		const oMonth = oCalNoInterval.getAggregation("month")[0];

		// Assert
		assert.ok(oMonth.getDomRef().classList.contains("sapUiCalNoIntervalSel"),
			"sapUiCalNoIntervalSel class is present when intervalSelection is false");

		oCalNoInterval.destroy();
	});

	QUnit.test("sapUiCalNoIntervalSel class is absent when intervalSelection is true", function(assert) {
		// Assert — this.oMonth already uses intervalSelection: true (from beforeEach)
		assert.notOk(this.oMonth.getDomRef().classList.contains("sapUiCalNoIntervalSel"),
			"sapUiCalNoIntervalSel class is absent when intervalSelection is true");
	});

});