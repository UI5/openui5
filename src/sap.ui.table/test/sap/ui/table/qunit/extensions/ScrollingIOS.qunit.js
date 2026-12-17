/*global QUnit, sinon */

sap.ui.define([
	"sap/ui/table/qunit/TableQUnitUtils",
	"sap/ui/table/rowmodes/Type",
	"sap/ui/table/rowmodes/Fixed",
	'sap/ui/Device',
	"sap/ui/model/Filter",
	"sap/ui/table/library",
	"sap/base/i18n/Localization",
	"sap/ui/thirdparty/jquery",
	"sap/ui/dom/jquery/scrollLeftRTL"
], function(
	TableQUnitUtils,
	RowModeType,
	FixedRowMode,
	Device,
	Filter,
	library,
	Localization,
	jQuery
) {
	"use strict";

	QUnit.module("Lifecycle", {
		before: function() {
			Device.os.ios = true;
		},
		beforeEach: async function() {
			this.oTable = TableQUnitUtils.createTable();

			await new Promise((resolve) => {
				sap.ui.require(["sap/ui/table/extensions/ScrollingIOS"], resolve);
			});
		},
		afterEach: function() {
			this.oTable.destroy();
		}
	});

	QUnit.test("Initialization", function(assert) {
		const oExtension = this.oTable._getScrollIOSExtension();
		assert.ok(oExtension, "Extension available in table");
	});

	QUnit.test("Destruction", function(assert) {
		const oExtension = this.oTable._getScrollIOSExtension();

		this.oTable.destroy();
		assert.ok(!oExtension.getTable(), "Reference to table removed");
	});

	QUnit.module("Scrollbar", {
		before: function() {
			Device.os.ios = true;
		},
		beforeEach: async function() {
			this.oTable = TableQUnitUtils.createTable({
				columns: [TableQUnitUtils.createTextColumn()],
				rows: {path: "/"},
				models: TableQUnitUtils.createJSONModelWithEmptyRows(6),
				rowMode: new FixedRowMode({
					rowCount: 6
				})
			});

			await Promise.all([
				this.oTable.qunit.rendered(),
				new Promise((resolve) => {
					sap.ui.require(["sap/ui/table/extensions/ScrollingIOS"], resolve);
				})
			]);
		},
		afterEach: function() {
			this.oTable.destroy();
		},
		assertThumbHeight: function(assert) {
			const oTable = this.oTable;
			const oScrollExtension = oTable._getScrollExtension();
			const iVerticalScrollbarHeight = oScrollExtension.getVerticalScrollbarHeight();
			const iVerticalScrollHeight = oScrollExtension.getVerticalScrollHeight();
			const oVSb = oScrollExtension.getVerticalScrollbar();
			const oVSbIOS = oVSb.nextSibling;
			const oVSbThumb = oVSbIOS.firstChild;

			assert.strictEqual(oVSbThumb.style.height, Math.round(Math.pow(iVerticalScrollbarHeight, 2) / iVerticalScrollHeight) + "px",
				"The thumb height is correct");
		}
	});

	QUnit.test("Visibility, thumb height and position update", async function(assert) {
		const oScrollExtension = this.oTable._getScrollExtension();
		const oVSb = oScrollExtension.getVerticalScrollbar();
		let oVSbIOS = oVSb.nextSibling;
		let oVSbThumb = oVSbIOS.firstChild;
		const oScrollIOSExtension = this.oTable._getScrollIOSExtension();
		const oTotalRowCountChangeSpy = sinon.spy(oScrollIOSExtension, "onTotalRowCountChanged");
		const oUpdateVerticalScrollbarPositionSpy = sinon.spy(oScrollIOSExtension, "updateVerticalScrollbarPosition");
		const oUpdateThumbPositionSpy = sinon.spy(oScrollIOSExtension, "updateVerticalScrollbarThumbPosition");

		assert.ok(oVSbIOS.parentElement.classList.contains("sapUiTableHidden") && oVSbThumb.style.height === "0px",
			"Table content fits height -> Vertical scrollbar is not visible");

		this.oTable.getRowMode().setRowCount(3);
		await this.oTable.qunit.rendered();
		oVSbIOS = oVSb.nextSibling;
		oVSbThumb = oVSbIOS.firstChild;
		assert.ok(oUpdateVerticalScrollbarPositionSpy.called, "updateVerticalScrollbarPosition has been called");
		assert.ok(oUpdateThumbPositionSpy.called, "updateVerticalScrollbarThumbPosition has been called");
		assert.equal(oVSbIOS.style.bottom, oScrollExtension.getVerticalScrollbarBottomOffset(this.oTable) + "px",
			"Vertical scrollbar bottom offset is correct");
		assert.ok(!oVSbIOS.classList.contains("sapUiTableHidden") && oVSbThumb.style.height !== "0px",
			"Table content does not fit height -> Vertical scrollbar is visible");
		this.assertThumbHeight(assert);

		this.oTable.getBinding().filter(new Filter("A", "EQ", "A1"));
		await this.oTable.qunit.rendered();
		assert.ok(oTotalRowCountChangeSpy.calledOnce, "onTotalRowCountChanged hook has been called once");
		assert.ok(oVSbIOS.parentElement.classList.contains("sapUiTableHidden") && oVSbThumb.style.height === "0px",
			"Table content fits height -> Vertical scrollbar is not visible");
	});

	QUnit.test("Rerendering", async function(assert) {
		const oScrollIOSExtension = this.oTable._getScrollIOSExtension();

		this.oTable.getRowMode().setRowCount(3);
		await this.oTable.qunit.rendered();

		const oUpdateSizesSpy = sinon.spy(oScrollIOSExtension, "onUpdateTableSizes");
		this.oTable.invalidate();
		await this.oTable.qunit.rendered();

		assert.ok(oUpdateSizesSpy.called, "onUpdateTableSizes has been called");
		assert.ok(oScrollIOSExtension.getVerticalScrollbar(), "The custom vertical scrollbar exists after rerendering");
		assert.notStrictEqual(oScrollIOSExtension.getVerticalScrollbarThumb().style.height, "0px", "The vertical scrollbar thumb is visible");
		oUpdateSizesSpy.restore();
	});

	QUnit.test("Scroll container width and touch overlay", async function(assert) {
		this.oTable.getRowMode().setRowCount(3);
		await this.oTable.qunit.rendered();

		const oTableDom = this.oTable.getDomRef();
		const oVerticalScrollbar = this.oTable._getScrollIOSExtension().getVerticalScrollbar();
		const oVerticalScrollbarContainer = this.oTable._getScrollExtension().getVerticalScrollbar().parentElement;

		assert.ok(oTableDom.classList.contains("sapUiTableIOSScrollBar"), "iOS scrollbar class is set on the table");
		assert.strictEqual(oVerticalScrollbarContainer.offsetWidth,
			16 + parseFloat(getComputedStyle(oVerticalScrollbarContainer).borderLeftWidth),
			"The scroll container retains its original width");
		assert.strictEqual(getComputedStyle(oVerticalScrollbarContainer).width,
			getComputedStyle(oVerticalScrollbar, "::before").width, "The visible track matches the scroll container");
		assert.ok(oVerticalScrollbar.offsetWidth >= 24, "The touch overlay extends beyond the visible track");
		assert.strictEqual(getComputedStyle(oVerticalScrollbar, "::before").borderLeftWidth,
			getComputedStyle(oVerticalScrollbarContainer).borderLeftWidth, "The custom scrollbar keeps the container's left border width");
		assert.strictEqual(getComputedStyle(oVerticalScrollbar, "::before").borderLeftColor,
			getComputedStyle(oVerticalScrollbarContainer).borderLeftColor, "The custom scrollbar keeps the container's left border color");
	});

	QUnit.test("Horizontal scrollbar visibility and position", async function(assert) {
		const oTable = this.oTable;
		const oScrollExtension = oTable._getScrollExtension();
		const oScrollIOSExtension = oTable._getScrollIOSExtension();

		oTable.setWidth("500px");
		oTable.getColumns()[0].setWidth("800px");
		await oTable.qunit.rendered();

		const oHSb = oScrollExtension.getHorizontalScrollbar();
		const oHSbIOS = oScrollIOSExtension.getHorizontalScrollbar();
		const oHSbThumb = oScrollIOSExtension.getHorizontalScrollbarThumb();

		assert.ok(oHSbIOS && !oHSbIOS.classList.contains("sapUiTableHidden"), "The custom horizontal scrollbar is visible when needed");
		assert.strictEqual(oHSbIOS.style.width, oHSb.clientWidth + "px", "The custom scrollbar matches the available horizontal scrollbar width");
		assert.ok(Math.abs(oHSbIOS.getBoundingClientRect().bottom - oHSb.getBoundingClientRect().bottom) <= 1,
			"The custom scrollbar is aligned with the bottom of the horizontal scrollbar");
		assert.strictEqual(getComputedStyle(oHSbIOS, "::before").height, getComputedStyle(oHSb).height,
			"The visible track matches the horizontal scrollbar height");
		assert.ok(oHSbIOS.offsetHeight >= 24, "The touch overlay extends beyond the visible track");
		assert.notStrictEqual(getComputedStyle(oHSbIOS, "::before").backgroundColor, "rgba(0, 0, 0, 0)", "The custom track color is applied");
		assert.notStrictEqual(getComputedStyle(oHSbThumb, "::before").backgroundColor, "rgba(0, 0, 0, 0)", "The custom thumb color is applied");
		assert.strictEqual(oHSbThumb.style.width, oScrollIOSExtension.getCalculateHorizontalThumbWidth() + "px",
			"The thumb width matches the horizontal scroll range");

		const pScrolled = oTable.qunit.hScrolled();
		oHSb.scrollLeft = oHSb.scrollWidth - oHSb.clientWidth;
		await pScrolled;
		assert.strictEqual(oHSbThumb.style.left, oScrollIOSExtension.getCalculateHorizontalThumbOffset() + "px",
			"The thumb follows horizontal scrolling");

		const pScrolledToStart = oTable.qunit.hScrolled();
		oHSb.scrollLeft = 0;
		await pScrolledToStart;
		const pThumbDragged = oTable.qunit.hScrolled();
		oHSbIOS.dispatchEvent(new PointerEvent("pointerdown", {
			clientX: oHSbIOS.getBoundingClientRect().right - 1
		}));
		await pThumbDragged;
		assert.ok(oHSb.scrollLeft > 0, "Dragging the custom thumb updates the native horizontal scrollbar");
	});

	QUnit.test("Vertical scrollbar bottom follows horizontal scrollbar height", async function(assert) {
		const oTable = this.oTable;
		const oScrollExtension = oTable._getScrollExtension();
		const oScrollIOSExtension = oTable._getScrollIOSExtension();

		oTable.setWidth("500px");
		oTable.getColumns()[0].setWidth("800px");
		await oTable.qunit.rendered();

		const oHSb = oScrollExtension.getHorizontalScrollbar();
		oHSb.style.height = "32px";
		oTable._updateTableSizes();

		assert.strictEqual(oScrollIOSExtension.getVerticalScrollbar().style.bottom, "32px",
			"The custom vertical track is positioned above the horizontal track");
		assert.strictEqual(oScrollExtension.getVerticalScrollbar().style.bottom, "32px", "The native vertical track uses the same bottom offset");

		oTable.getColumns()[0].setWidth("100px");
		await oTable.qunit.rendered();

		assert.notOk(oScrollExtension.isHorizontalScrollbarVisible(), "The horizontal scrollbar is no longer required");
		assert.strictEqual(oScrollIOSExtension.getVerticalScrollbar().style.bottom, "0px",
			"The custom vertical track no longer reserves horizontal scrollbar space");
		assert.strictEqual(oScrollExtension.getVerticalScrollbar().style.bottom, "0px",
			"The native vertical track no longer reserves horizontal scrollbar space");
	});

	QUnit.test("Thumb targets are at least 24 by 24 pixels", async function(assert) {
		const oTable = this.oTable;
		const oScrollIOSExtension = oTable._getScrollIOSExtension();
		const sHtmlClass = document.documentElement.className;
		const oFixture = document.getElementById("qunit-fixture");
		const sFixtureHeight = oFixture.style.height;

		oTable.setWidth("500px");
		oTable.getColumns()[0].setWidth("800px");
		oTable.getRowMode().setRowCount(3);
		await oTable.qunit.rendered();

		try {
			oFixture.style.height = "auto";

			for (const sDeviceClass of ["sap-desktop", "sap-tablet"]) {
				document.documentElement.classList.remove("sap-desktop", "sap-tablet", "sap-phone");
				document.documentElement.classList.add(sDeviceClass);
				oTable._updateTableSizes();

				const oNativeVertical = oTable._getScrollExtension().getVerticalScrollbar().parentElement;
				const oNativeHorizontal = oTable._getScrollExtension().getHorizontalScrollbar();
				const oVerticalThumb = oScrollIOSExtension.getVerticalScrollbarThumb();
				const oHorizontalThumb = oScrollIOSExtension.getHorizontalScrollbarThumb();
				const oVerticalRect = oVerticalThumb.getBoundingClientRect();
				const oHorizontalRect = oHorizontalThumb.getBoundingClientRect();
				const iExpectedSize = sDeviceClass === "sap-desktop" ? 16 : 8;

				assert.strictEqual(oNativeVertical.offsetWidth,
					iExpectedSize + parseFloat(getComputedStyle(oNativeVertical).borderLeftWidth),
					sDeviceClass + ": The vertical scrollbar retains its original layout width");
				assert.strictEqual(oNativeHorizontal.offsetHeight, iExpectedSize,
					sDeviceClass + ": The horizontal scrollbar retains its original layout height");
				assert.ok(oVerticalRect.width >= 24 && oVerticalRect.height >= 24,
					sDeviceClass + ": Vertical thumb target is at least 24 by 24 pixels");
				assert.ok(oHorizontalRect.width >= 24 && oHorizontalRect.height >= 24,
					sDeviceClass + ": Horizontal thumb target is at least 24 by 24 pixels");
				assert.strictEqual(parseFloat(getComputedStyle(oVerticalThumb, "::before").width), 12, "The visible vertical thumb stays narrow");
				assert.strictEqual(parseFloat(getComputedStyle(oHorizontalThumb, "::before").height), 12,
					"The visible horizontal thumb stays narrow");
				assert.strictEqual(document.elementFromPoint(oVerticalRect.left + 1, oVerticalRect.top + oVerticalRect.height / 2),
					oVerticalThumb, "The transparent vertical padding is part of the target");
				assert.strictEqual(document.elementFromPoint(oHorizontalRect.left + oHorizontalRect.width / 2, oHorizontalRect.top + 1),
					oHorizontalThumb, "The transparent horizontal padding is part of the target");
			}
		} finally {
			document.documentElement.className = sHtmlClass;
			oFixture.style.height = sFixtureHeight;
		}
	});

	QUnit.module("Scrolling", {
		before: function() {
			Device.os.ios = true;
			Device.support.pointer = false;
			Device.support.touch = true;
		},
		beforeEach: async function() {
			this.oTable = TableQUnitUtils.createTable({
				columns: [TableQUnitUtils.createTextColumn()],
				rows: {path: "/"},
				models: TableQUnitUtils.createJSONModelWithEmptyRows(100)
			});

			await Promise.all([
				this.oTable.qunit.rendered(),
				new Promise((resolve) => {
					sap.ui.require(["sap/ui/table/extensions/ScrollingIOS"], resolve);
				})
			]);
		},
		afterEach: function() {
			this.oTable.destroy();
		},
		scrollWithTouch: function(iScrollDelta) {
			return async () => {
				TableQUnitUtils.doTouchScrolling(0, iScrollDelta);
				await this.oTable.qunit.vScrolled();
				await this.oTable.qunit.rendered();
			};
		},
		assertThumbPosition: function(assert) {
			const oScrollExtension = this.oTable._getScrollExtension();
			const oVSb = oScrollExtension.getVerticalScrollbar();
			const oVSbIOS = oVSb.nextSibling;
			const oVSbThumb = oVSbIOS.firstChild;
			const iVerticalScrollbarHeight = oScrollExtension.getVerticalScrollbarHeight();
			const iVerticalScrollHeight = oScrollExtension.getVerticalScrollHeight();
			const iVerticalScrollTop = oScrollExtension.getVerticalScrollbar().scrollTop;

			const iThumbHeight = this.oTable._getScrollIOSExtension().getCalculateThumbHeight();
			const iScrollPosition = Math.round(iVerticalScrollTop * (iVerticalScrollbarHeight - iThumbHeight) /
				(iVerticalScrollHeight - iVerticalScrollbarHeight));
			assert.strictEqual(oVSbThumb.style.top, iScrollPosition + "px", "Thumb position is correct");
		}
	});

	QUnit.test("Scroll by setting FirstVisibleRow", async function(assert) {
		const that = this;
		const oTable = this.oTable;

		await oTable.qunit.rendered();
		that.assertThumbPosition(assert);
		oTable.setFirstVisibleRow(10);
		that.assertThumbPosition(assert);
		oTable.setFirstVisibleRow(50);
		await oTable.qunit.rendered();
		that.assertThumbPosition(assert);
		oTable.setFirstVisibleRow(90);
		await oTable.qunit.rendered();
		that.assertThumbPosition(assert);
	});

	QUnit.test("Touch scroll on table content", async function(assert) {
		const that = this;
		const oTable = this.oTable;

		await oTable.qunit.rendered();
		oTable.qunit.preventFocusOnTouch();
		TableQUnitUtils.startTouchScrolling(oTable.qunit.getDataCell(0, 0));
		await that.scrollWithTouch(200)();
		that.assertThumbPosition(assert);
		await that.scrollWithTouch(300)();
		that.assertThumbPosition(assert);
		await that.scrollWithTouch(-300)();
		that.assertThumbPosition(assert);
		await that.scrollWithTouch(-1000, true, "Scrolled to the top")();
		that.assertThumbPosition(assert);
		TableQUnitUtils.endTouchScrolling();
	});

	QUnit.test("touchMove on scroll thumb", async function(assert) {
		const that = this;
		const oTable = this.oTable;

		try {
			await oTable.qunit.rendered();
			oTable.qunit.preventFocusOnTouch();
			TableQUnitUtils.startTouchScrolling(oTable._getScrollIOSExtension().getVerticalScrollbarThumb());
			await that.scrollWithTouch(-400)();
			that.assertThumbPosition(assert);
			await that.scrollWithTouch(-400)();
			that.assertThumbPosition(assert);
			await that.scrollWithTouch(1000)();
			that.assertThumbPosition(assert);
		} finally {
			TableQUnitUtils.endTouchScrolling();
		}
	});

	QUnit.test("pointerDown on scrollbar", async function(assert) {
		const that = this;
		const oTable = this.oTable;
		const oTarget = oTable._getScrollIOSExtension().getVerticalScrollbar();

		await oTable.qunit.rendered();
		oTarget.dispatchEvent(new PointerEvent("pointerdown", {
			clientX: oTarget.getBoundingClientRect().x + 5,
			clientY: oTarget.getBoundingClientRect().y + 200
		}));
		await that.oTable.qunit.vScrolled();
		await that.oTable.qunit.rendered();
		that.assertThumbPosition(assert);
		oTarget.dispatchEvent(new PointerEvent("pointerdown", {
			clientX: oTarget.getBoundingClientRect().x + 5,
			clientY: oTarget.getBoundingClientRect().y + 400
		}));
		await that.oTable.qunit.vScrolled();
		await that.oTable.qunit.rendered();
		that.assertThumbPosition(assert);
	});

	QUnit.test("pointerDown on scrollbar after rendering only rows", async function(assert) {
		const that = this;
		const oTable = this.oTable;

		oTable.setRowMode(RowModeType.Auto);

		await oTable.qunit.rendered();
		const oTarget = oTable._getScrollIOSExtension().getVerticalScrollbar();
		oTarget.dispatchEvent(new PointerEvent("pointerdown", {
			clientX: oTarget.getBoundingClientRect().x + 5,
			clientY: oTarget.getBoundingClientRect().y + 200
		}));
		await that.oTable.qunit.vScrolled();
		await that.oTable.qunit.rendered();
		that.assertThumbPosition(assert);
	});

	QUnit.module("Scroll handle", {
		before: function() {
			this.bIos = Device.os.ios;
			Device.os.ios = true;
		},
		beforeEach: async function() {
			this.oTable = TableQUnitUtils.createTable({
				visibleRowCount: 10,
				rows: {path: "/"},
				models: TableQUnitUtils.createJSONModelWithEmptyRows(100),
				columns: [TableQUnitUtils.createTextColumn()]
			});

			await this.oTable.qunit.rendered();
		},
		afterEach: function() {
			this.oTable.destroy();
		},
		after: function() {
			Device.os.ios = this.bIos;
		},
		getHandle: function() {
			return this.oTable._getScrollExtension().getVerticalScrollbar()?.parentElement.querySelector(".sapUiTableVScrHandle");
		}
	});

	QUnit.test("showScrollHandle is Default with thumb dragging on iOS", function(assert) {
		this.oTable.setShowScrollHandle(library.ShowScrollHandle.Default);
		const oScrollExtension = this.oTable._getScrollExtension();
		const oScrollIOSExtension = this.oTable._getScrollIOSExtension();
		const oVSbIOS = oScrollIOSExtension.getVerticalScrollbar();

		oVSbIOS.dispatchEvent(new PointerEvent("pointerdown", {
			clientY: oVSbIOS.getBoundingClientRect().y
		}));
		assert.ok(oScrollExtension._bIOSThumbDrag, "Extension sets _bIOSThumbDrag");
	});
});