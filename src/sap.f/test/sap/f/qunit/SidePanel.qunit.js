/*global QUnit, sinon */
sap.ui.define([
	"sap/ui/core/Element",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/Lib",
	"sap/m/library",
	"sap/ui/Device",
	"sap/ui/qunit/QUnitUtils",
	"sap/ui/qunit/utils/createAndAppendDiv",
	"sap/m/MenuItem",
	"sap/m/Title",
	"sap/m/BadgeCustomData",
	"sap/f/SidePanel",
	"sap/f/SidePanelItem",
	"sap/ui/events/KeyCodes",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/thirdparty/jquery"
], function(
	Element,
	XMLView,
	Library,
	mLibrary,
	Device,
	qutils,
	createAndAppendDiv,
	MenuItem,
	Title,
	BadgeCustomData,
	SidePanel,
	SidePanelItem,
	KeyCodes,
	nextUIUpdate,
	jQuery
) {
	"use strict";

	var PlacementType = mLibrary.PlacementType;

	var aItems = [
		{
			icon: "sap-icon://physical-activity",
			text: "Run"
		},
		{
			icon: "sap-icon://addresses",
			text: "Go home"
		},
		{
			icon: "sap-icon://building",
			text: "Go to the office",
			enabled: false
		},
		{
			icon: "sap-icon://bed",
			text: "Go to sleep"
		},
		{
			icon: "sap-icon://flight",
			text: "Fly abroad"
		},
		{
			icon: "sap-icon://cargo-train",
			text: "Travel"
		},
		{
			icon: "sap-icon://cart",
			text: "Go to the mall"
		},
		{
			icon: "sap-icon://car-rental",
			text: "Drive your car"
		},
		{
			icon: "sap-icon://create-leave-request",
			text: "Go on vacation"
		},
		{
			icon: "sap-icon://family-protection",
			text: "Meet your family"
		},
		{
			icon: "sap-icon://lab",
			text: "Do a research",
			enabled: false
		},
		{
			icon: "sap-icon://theater",
			text: "Go to the theater"
		},
		{
			icon: "sap-icon://taxi",
			text: "Take a taxi"
		},
		{
			icon: "sap-icon://vehicle-repair",
			text: "Repair your car"
		},
		{
			icon: "sap-icon://wounds-doc",
			text: "Visit a doctor"
		},
		{
			icon: "sap-icon://umbrella",
			text: "Take an umbrella"
		},
		{
			icon: "sap-icon://puzzle",
			text: "Solve a puzzle"
		},
		{
			icon: "sap-icon://picture",
			text: "Draw a picture"
		}
	];

	var parentDiv = createAndAppendDiv("test-parent");
	parentDiv.style.height = "400px";

	// Helper Functions

	// Adds specified amount of action items to the side panel
	function addItems(oSidePanel, iCount) {
		var iAdded = 0;

		if (!iCount) {
			iCount = aItems.length;
		}
		do {
			oSidePanel.addItem(new SidePanelItem({
				text: aItems[iAdded].text,
				icon: aItems[iAdded].icon,
				enabled: aItems[iAdded].enabled
			}));
			iAdded++;
		} while (iAdded < iCount && iAdded < aItems.length);
	}

	// Tests

	QUnit.module("Public API", {
		beforeEach : async function() {
			this.oSP = new SidePanel();
			addItems(this.oSP, 3);
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
			this.oSPDomRef = this.oSP.getDomRef();
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("actionBarExpanded", async function (assert) {
		var iSideBarWidth = this.oSPDomRef.querySelector(".sapFSPSide").clientWidth,
			iSidePanelWidth;

		// setup
		this.oSP.setSidePanelWidth("320px");
		await nextUIUpdate();

		iSidePanelWidth = parseInt(this.oSP.getSidePanelWidth());

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, iSideBarWidth, "Action bar is not expanded initially");
		assert.notOk(this.oSPDomRef.classList.contains("sapFSPActionBarExpanded"), "CSS class for action bar expansion is not added");

		// act
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, iSidePanelWidth, "Action bar is expanded");
		assert.ok(this.oSPDomRef.classList.contains("sapFSPActionBarExpanded"), "CSS class for action bar expansion is added");

		// act
		this.oSP.setActionBarExpanded(false);
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, iSideBarWidth, "Action bar is not expanded");
		assert.notOk(this.oSP.getDomRef().classList.contains("sapFSPActionBarExpanded"), "CSS class for action bar expansion is not added");
	});

	QUnit.test("sidePanelWidth", async function (assert) {
		// act
		this.oSP.setSidePanelWidth("400px");
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, 320, "The width of expanded action bar is not affected when side content is not expanded");

		// act
		this.oSP.setActionBarExpanded(false);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSideInner").clientWidth, 400, "The width of expanded side content is proper");

		// act
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, 400, "The width of expanded action bar equal to side panel width when this width is less than 560px");

		// act
		this.oSP.setSidePanelWidth("600px");
		await nextUIUpdate();

		// assert
		// TODO: It can be retrieved once the mentioned resizing behavior gets fixed
		// assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBar").clientWidth, 320, "The width of expanded action bar is not affected when side content is expanded, and its width is more than 560px");

	});

	QUnit.test("setSelectedItem", async function (assert) {
		var	oSelectedItem = this.oSP.getItems()[1], // action item with index '1' will be selected later
			oDisabledItem = this.oSP.getItems()[2],
			sSideContentHeaderId = this.oSP.getId() + "-header";

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "There is no selected action item");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is not expanded");
		assert.notOk(document.getElementById(sSideContentHeaderId), "Side content title doesn't exists");

		// act - select action item
		this.oSP.setSelectedItem(oSelectedItem.getId());
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Proper action item is selected");
		assert.ok(this.oSP._getSideContentExpanded(), "The side content is expanded");
		assert.ok(document.getElementById(sSideContentHeaderId), "Side content title exists");
		assert.strictEqual(document.getElementById(sSideContentHeaderId).querySelector(".sapMTitle > span").innerText, oSelectedItem.getText(), "Proper title is placed in the header side content");

		// act - deselect action item
		this.oSP.setSelectedItem();
		await nextUIUpdate();

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "There is no selected action item");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is not expanded");
		assert.notOk(document.getElementById(sSideContentHeaderId), "Side content title doesn't exists");

		// act - try to select disabled action item
		this.oSP.setSelectedItem(oDisabledItem.getId());
		await nextUIUpdate();

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "The disabled action item is not selected, there is no selected item");
	});

	QUnit.test("setSelectedItem with Title control", async function (assert) {
		var	oSelectedItem = this.oSP.getItems()[1], // action item with index '1' will be selected later
			oTitle = new Title("myCustomTitle", { text: "Custom Title", level: "H4" }),
			sSideContentHeaderId = oTitle.getId();

		// Prepare - set custom title to the action item
		oSelectedItem.setTitle(oTitle);

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "There is no selected action item");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is not expanded");
		assert.notOk(document.getElementById(sSideContentHeaderId), "Side content title doesn't exists");

		// act - select action item
		this.oSP.setSelectedItem(oSelectedItem.getId());
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Proper action item is selected");
		assert.ok(this.oSP._getSideContentExpanded(), "The side content is expanded");
		assert.ok(document.getElementById(sSideContentHeaderId), "Side content custom title exists");
		assert.ok(oSelectedItem.getTitle().getLevel(), "H4", "Custom title has proper level");
		assert.strictEqual(document.getElementById(sSideContentHeaderId).querySelector(".sapMTitle > span").innerText, oTitle.getText(), "Proper custom title is placed in the header side content");

		// act - deselect action item
		this.oSP.setSelectedItem();
		await nextUIUpdate();

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "There is no selected action item");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is not expanded");
		assert.notOk(document.getElementById(sSideContentHeaderId), "Side content title doesn't exists");

		// act
		oSelectedItem.removeAggregation("title");
		this.oSP.setSelectedItem(oSelectedItem.getId());
		sSideContentHeaderId = this.oSP.getId() + "-header";
		await nextUIUpdate();

		// assert - after removing the custom title, default title should be rendered in the side content header
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Proper action item is selected");
		assert.ok(this.oSP._getSideContentExpanded(), "The side content is expanded");
		assert.ok(document.getElementById(sSideContentHeaderId), "Side content default title exists");
		assert.strictEqual(document.getElementById(sSideContentHeaderId).querySelector(".sapMTitle > span").innerText, oTitle.getText(), "Proper default title is placed in the header side content");
	});

	QUnit.test("_toggleItemSelection", function (assert) {
		var	oEnabledItem = this.oSP.getItems()[1],
			oDisabledItem = this.oSP.getItems()[2],
			$itemWrapper = jQuery(oEnabledItem.getDomRef()),
			oFakeEvent = new jQuery.Event("tap"),
			oFakeEvent2 = new jQuery.Event("tap"),
			oSelectedItem;

		// act - toggle to enabled item
		$itemWrapper.trigger(oFakeEvent);

		// assert
		oSelectedItem = this.oSP.getSelectedItem();
		assert.strictEqual(oSelectedItem, oEnabledItem.getId(), "Proper action item is selected");

		// act - try to select disabled  actionitem
		$itemWrapper = jQuery(oDisabledItem.getDomRef());
		$itemWrapper.trigger(oFakeEvent2);

		// assert
		oSelectedItem = this.oSP.getSelectedItem();
		assert.strictEqual(oSelectedItem, oEnabledItem.getId(), "The disabled action item is not selected; The previously selected item remains selected");
	});

	QUnit.test("ariaLabel", async function (assert) {
		// Act
		this.oSP.setAriaLabel("My Side Panel");
		await nextUIUpdate();

		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSide").getAttribute("aria-label"), "My Side Panel", "Side panel aria-label is properly set");
	});

	QUnit.module("Event", {
		beforeEach : async function() {
			this.oSP = new SidePanel();
			this.mEventParameters = [];
			this.bPreventExpand = false;
			this.bPreventCollapse = false;
			addItems(this.oSP, 3);
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
			this.oSPDomRef = this.oSP.getDomRef();
			this.oSP.attachToggle(function(oEvent) {
				var mParameters = oEvent.getParameters(),
					bExpanded = mParameters["expanded"];

				if (!bExpanded) {
					if (this.bPreventCollapse) {
						this.bPreventCollapse = false;
						oEvent.preventDefault();
					}
				} else {
					if (this.bPreventExpand) {
						this.bPreventExpand = false;
						oEvent.preventDefault();
					}
				}

				this.mEventParameters.push(mParameters);
			}.bind(this));
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("toggle event firing without preventing", async function (assert) {
		var	oSelectedItem = this.oSP.getItems()[1]; // action item with index '1' will be selected later

		// act - select action item
		this.oSP.setSelectedItem(oSelectedItem.getId());
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Proper action item is selected");
		assert.ok(this.oSP._getSideContentExpanded(), "The side content is expanded");

		// act - deselect action item
		this.oSP.setSelectedItem();
		await nextUIUpdate();

		// assert
		assert.notOk(this.oSP.getSelectedItem(), "There is no action item selected");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is collapsed");
	});

	QUnit.test("toggle event firing with preventing", async function (assert) {
		var	oSelectedItem = this.oSP.getItems()[1]; // action item with index '1' will be selected later

		// act - select action item and prevent the event
		this.bPreventExpand = true;
		this.oSP.setSelectedItem(oSelectedItem.getId());
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Proper action item is selected");
		assert.notOk(this.oSP._getSideContentExpanded(), "The side content is not expanded because of prevention");

		// act - select the same action item now without preventing the event
		this.oSP.setSelectedItem();
		this.oSP.setSelectedItem(oSelectedItem.getId());
		await nextUIUpdate();

		// act - deselect action item and prevent the event
		this.bPreventCollapse = true;
		this.oSP.setSelectedItem();
		await nextUIUpdate();

		// assert
		assert.strictEqual(this.oSP.getSelectedItem(), oSelectedItem.getId(), "Selected action item is not deselected because of prevention");
		assert.ok(this.oSP._getSideContentExpanded(), "The side content is not collapsed because of prevention");
	});

	QUnit.module("Rendering", {
		beforeEach : async function() {
			this.oSP = new SidePanel();
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("Side panel when there is no action icon added", function (assert) {
		var oSPDomRef = this.oSP.getDomRef();

		// Assert
		assert.notOk(oSPDomRef.querySelector(".sapFSPSide"), "There is no side panel rendered");
	});

	QUnit.test("Side panel when there is one action icon added", async function (assert) {
		var oSPDomRef = this.oSP.getDomRef(),
			oExpandCollapseButton = this.oSP.getAggregation("_arrowButton"),
			sSideContentHeaderId = this.oSP.getId() + "-header",
			oCloseButton,
			oSelectedItem;

		addItems(this.oSP, 1);
		await nextUIUpdate();

		oSelectedItem = this.oSP.getItems()[0]; // first/only action item

		// Assert
		assert.notOk(oSPDomRef.querySelector(".sapFSPItem"), "There is no action item rendered");

		// Act
		oExpandCollapseButton.firePress();
		await nextUIUpdate();
		oCloseButton = this.oSP.getAggregation("_closeButton");

		// Assert
		assert.ok(this.oSP._getSideContentExpanded(), "Pressing the Expand/Collapse button expands side content");
		assert.ok(document.getElementById(sSideContentHeaderId), "Side content title exists");
		assert.strictEqual(document.getElementById(sSideContentHeaderId).querySelector(".sapMTitle > span").innerText, oSelectedItem.getText(), "Proper title is placed in the header side content");
		assert.strictEqual(window.getComputedStyle(oExpandCollapseButton.getDomRef())["display"], "none", "Expand/Collapse button is not visible");
		assert.strictEqual(oCloseButton.getIcon(), "sap-icon://navigation-right-arrow", "Close button have the same icon as Expand/Collapse button should have");
	});

	QUnit.test("Side panel when there are many action icons added", async function (assert) {
		var iVisibleItems = 0,
			oOverflowItemDomRef,
			oOverflowMenu,
			oSPDomRef,
			iOverflowMenuItems;

		addItems(this.oSP);
		await nextUIUpdate();
		oSPDomRef = this.oSP.getDomRef();
		oOverflowMenu = this.oSP.getAggregation("_overflowMenu");
		oOverflowItemDomRef = this.oSP.getAggregation("_overflowItem").getDomRef();

		// Act - open overflow menu
		oOverflowMenu.openBy(oOverflowItemDomRef);
		oOverflowMenu.close();
		await nextUIUpdate();

		// Get overflow menu items
		iOverflowMenuItems = oOverflowMenu.getItems().length;

		// Get visible action items
		oSPDomRef.querySelectorAll(".sapFSPItem:not(.sapFSPOverflowItem)").forEach(function(item) {
			if (item.style.display !== 'none') {
				iVisibleItems++;
			}
		});

		// Assert
		assert.ok(oOverflowItemDomRef, "Overflow item exists");
		assert.strictEqual(this.oSP.getItems().length - iVisibleItems, iOverflowMenuItems, "All invisible action items are added as overflow menu items");
		assert.strictEqual(window.getComputedStyle(oOverflowItemDomRef)["visibility"], "visible", "Overflow item is visible");
	});

	QUnit.test("Overflow menu opens left of opener and bottom-aligned", async function (assert) {
		var oOverflowMenu,
			oOverflowItemDomRef,
			oOverflowItem,
			oResponsivePopover,
			oInnerPopover,
			oPopoverDomRef,
			sInitialOverflowText;

		addItems(this.oSP);
		await nextUIUpdate();

		oOverflowMenu = this.oSP.getAggregation("_overflowMenu");
		oOverflowItem = this.oSP.getAggregation("_overflowItem");
		oOverflowItemDomRef = this.oSP.getAggregation("_overflowItem").getDomRef();
		sInitialOverflowText = oOverflowItem.getText();
		oResponsivePopover = oOverflowMenu._getPopover();
		oInnerPopover = oResponsivePopover._oControl;

		assert.strictEqual(oResponsivePopover.getPlacement(), PlacementType.HorizontalPreferredLeft, "Overflow menu popover is configured to prefer left placement");

		this.oSP._toggleOverflowMenu(oOverflowItemDomRef);
		await new Promise(function(resolve) {
			setTimeout(resolve, 0);
		});
		await nextUIUpdate();

		oPopoverDomRef = oResponsivePopover.getDomRef();
		assert.ok(oPopoverDomRef, "Overflow menu popover is opened");
		assert.strictEqual(oInnerPopover._myPositions[3], "end bottom", "Left placement anchor on menu side is bottom-right");
		assert.strictEqual(oInnerPopover._atPositions[3], "begin bottom", "Left placement anchor on opener side is bottom-left");
		assert.ok(oOverflowMenu.isOpen(), "Overflow menu is open after toggle");
		assert.ok(this.oSP._bOverflowMenuOpened, "SidePanel marks overflow menu as opened");
		assert.notStrictEqual(oOverflowItem.getText(), sInitialOverflowText, "Overflow item text changes when menu opens");

		oOverflowMenu.close();
		await nextUIUpdate();
	});

	QUnit.test("Resize bar when side panel is resizable", async function (assert) {

		// Act
		addItems(this.oSP);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);

		// Assert
		assert.notOk(this.oSP.getDomRef().querySelector(".sapFSPSplitterBar"), "There is no resize bar when the side panel is not resizable");

		// Act
		this.oSP.setSidePanelResizable(true);
		await nextUIUpdate();

		// Assert
		assert.ok(this.oSP.getDomRef().querySelector(".sapFSPSplitterBar"), "There is resize bar when the side panel is resizable");
	});

	QUnit.test("Side content and action bar", async function (assert) {
		var	oSPDomRef = this.oSP.getDomRef();

		addItems(this.oSP);

		// Act
		this.oSP.setSidePanelWidth("560px");
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSPDomRef.querySelector(".sapFSPActionBar")).width), 320, "Action bar has width 320px when the side content is not expanded");

		// Act
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// Assert
		assert.notOk(oSPDomRef.querySelector(".sapFSPSide").classList.contains("sapFSPSplitView"), "There is no class added for side content and action bar split view");
		assert.strictEqual(parseInt(window.getComputedStyle(oSPDomRef.querySelector(".sapFSPActionBar")).width), 560, "Action bar takes the whole width when the side panel width is < 561px");

		// Act
		this.oSP.setSidePanelWidth("563px");
		await nextUIUpdate();

		// Assert
		assert.ok(this.oSP.getDomRef().querySelector(".sapFSPSide").classList.contains("sapFSPSplitView"), "There is proper class added for side content and action bar split view");
	});

	QUnit.test("Context menu", async function (assert) {
		var oResizeBar;

		addItems(this.oSP);
		this.oSP.setSidePanelResizable(true);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		oResizeBar = this.oSP.getDomRef().querySelector(".sapFSPSplitterBar");
		oResizeBar.focus();

		// Act (Shift + F10)
		qutils.triggerKeydown(oResizeBar, KeyCodes.F10, true);
		await nextUIUpdate();

		assert.ok(document.querySelector(".sapMMenu"), "Context menu is opened after pressing Shift + F10");
	});

	QUnit.test("Context menu from an unfocused resize bar preserves the layout", async function (assert) {
		addItems(this.oSP);
		this.oSP.addMainContent(new Title({text: "Main content"}));
		this.oSP.setSidePanelResizable(true);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		const oDomRef = this.oSP.getDomRef(),
			oMain = oDomRef.querySelector(".sapFSPMain"),
			oSide = oDomRef.querySelector(".sapFSPSide"),
			oSideRect = oSide.getBoundingClientRect(),
			oResizeBar = oDomRef.querySelector(".sapFSPSplitterBar"),
			oResizeBarRect = oResizeBar.getBoundingClientRect();

		this.oSP.getAggregation("_arrowButton").focus();
		oResizeBar.dispatchEvent(new MouseEvent("contextmenu", {
			bubbles: true,
			cancelable: true,
			button: 2,
			clientX: oResizeBarRect.x + oResizeBarRect.width / 2,
			clientY: oResizeBarRect.y + oResizeBarRect.height / 2
		}));
		await nextUIUpdate();

		const oMenu = this.oSP.getAggregation("_contextMenu");
		assert.ok(oMenu.isOpen(), "Resize context menu is open");
		assert.strictEqual(oMenu.getItems().length, 3, "All three resize options are available");
		assert.strictEqual(oDomRef.querySelector(".sapFSPMain"), oMain, "Main content container is preserved");
		assert.strictEqual(oSide.getBoundingClientRect().x, oSideRect.x, "Side panel position is unchanged");
		assert.strictEqual(oSide.getBoundingClientRect().width, oSideRect.width, "Side panel width is unchanged");

		oMenu.close();
		await nextUIUpdate();

		assert.strictEqual(oDomRef.querySelector(".sapFSPMain"), oMain, "Closing the menu preserves the main content container");
	});


	QUnit.test("Icon with empty src is not rendered when side panel is expanded", async function (assert) {
		addItems(this.oSP);

		// Act - select item 0 with empty icon src
		this.oSP.getItems()[0].setIcon('');
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		// Assert
		assert.notOk(this.oSP.getDomRef().querySelector(".sapFSPSideContentHeader > .sapUiIcon"), "There is no icon rendered when the icon src is empty");

		// Act - select item 1 with non-empty icon src
		this.oSP.setSelectedItem(this.oSP.getItems()[1]);
		await nextUIUpdate();

		// Assert
		assert.ok(this.oSP.getDomRef().querySelector(".sapFSPSideContentHeader > .sapUiIcon"), "There is icon rendered when the icon src is not empty");
	});

	QUnit.module("Resizing", {
		beforeEach : async function() {
			this.oSP = new SidePanel();
			addItems(this.oSP, 3);
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
			this.oSPDomRef = this.oSP.getDomRef();
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("Keyboard interactions (right position)", async function (assert) {
		var oResizeBar,
			oSidePanel = this.oSPDomRef.querySelector(".sapFSPSide"),
			iMinWidth = 200,
			iMaxWidth = 600,
			iWidth = 400,
			iStep = this.oSP.getSidePanelResizeStep(),
			iLargerStep = this.oSP.getSidePanelResizeLargerStep();

		this.oSP.setSidePanelMinWidth(iMinWidth + "px");
		this.oSP.setSidePanelMaxWidth(iMaxWidth + "px");
		this.oSP.setSidePanelWidth(iWidth + "px");
		this.oSP.setSidePanelPosition("Right");
		this.oSP.setSidePanelResizable(true);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		oResizeBar = this.oSPDomRef.querySelector(".sapFSPSplitterBar");
		oResizeBar.focus();

		// Act (Arrow Left)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_LEFT);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iStep, "Side panel width is increased with regular step when Arrow Left is pressed");

		// Act (Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_RIGHT);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with regular step when Arrow Right is pressed");

		// Act (Arrow Up)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_UP);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iStep, "Side panel width is increased with regular step when Arrow Up is pressed");

		// Act (Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_DOWN);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with regular step when Arrow Down is pressed");

		// Act (Shift + Arrow Left)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_LEFT, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iLargerStep, "Side panel width is increased with larger step when Shift + Arrow Left is pressed");

		// Act (Shift + Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_RIGHT, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with larger step when Shift + Arrow Right is pressed");

		// Act (Shift + Arrow Up)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_UP, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iLargerStep, "Side panel width is increased with larger step when Shift + Arrow Up is pressed");

		// Act (Shift + Arrow Down)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_DOWN, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with larger step when Shift + Arrow Down is pressed");

		// Act (Home)
		qutils.triggerKeydown(oResizeBar, KeyCodes.HOME);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iMinWidth, "Side panel width is set to minimum width when Home is pressed");

		// Act (End)
		qutils.triggerKeydown(oResizeBar, KeyCodes.END);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iMaxWidth, "Side panel width is set to maximum width when End is pressed");

		// Act (Home)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ENTER);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is set to default width when Enter is pressed");

	});

	QUnit.test("Keyboard interactions (left position)", async function (assert) {
		var oResizeBar,
			oSidePanel = this.oSPDomRef.querySelector(".sapFSPSide"),
			iMinWidth = 200,
			iMaxWidth = 600,
			iWidth = 400,
			iStep = this.oSP.getSidePanelResizeStep(),
			iLargerStep = this.oSP.getSidePanelResizeLargerStep();

		this.oSP.setSidePanelMinWidth(iMinWidth + "px");
		this.oSP.setSidePanelMaxWidth(iMaxWidth + "px");
		this.oSP.setSidePanelWidth(iWidth + "px");
		this.oSP.setSidePanelPosition("Left");
		this.oSP.setSidePanelResizable(true);
		this.oSP.setSelectedItem(this.oSP.getItems()[0]);
		await nextUIUpdate();

		oResizeBar = this.oSPDomRef.querySelector(".sapFSPSplitterBar");
		oResizeBar.focus();

		// Act (Arrow Left)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_RIGHT);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iStep, "Side panel width is increased with regular step when Arrow Left is pressed");

		// Act (Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_LEFT);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with regular step when Arrow Right is pressed");

		// Act (Arrow Up)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_UP);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iStep, "Side panel width is increased with regular step when Arrow Up is pressed");

		// Act (Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_DOWN);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with regular step when Arrow Down is pressed");

		// Act (Shift + Arrow Left)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_RIGHT, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iLargerStep, "Side panel width is increased with larger step when Shift + Arrow Left is pressed");

		// Act (Shift + Arrow Right)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_LEFT, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with larger step when Shift + Arrow Right is pressed");

		// Act (Shift + Arrow Up)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_UP, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth + iLargerStep, "Side panel width is increased with larger step when Shift + Arrow Up is pressed");

		// Act (Shift + Arrow Down)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ARROW_DOWN, true);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is decreased with larger step when Shift + Arrow Down is pressed");

		// Act (Home)
		qutils.triggerKeydown(oResizeBar, KeyCodes.HOME);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iMinWidth, "Side panel width is set to minimum width when Home is pressed");

		// Act (End)
		qutils.triggerKeydown(oResizeBar, KeyCodes.END);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iMaxWidth, "Side panel width is set to maximum width when End is pressed");

		// Act (Home)
		qutils.triggerKeydown(oResizeBar, KeyCodes.ENTER);

		// Assert
		assert.strictEqual(parseInt(window.getComputedStyle(oSidePanel).width), iWidth, "Side panel width is set to default width when Enter is pressed");

	});

	QUnit.test("Resize handler rendering", async function(assert) {
		// Prepare
		var oResizableSpy = this.spy(this.oSP, "_isResizable");
		this.oSP.setSidePanelResizable(true);
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// Assert
		assert.ok(oResizableSpy.calledOnce, "Resize handler is rendered");
	});

	QUnit.module("Accessibility", {
		beforeEach : async function() {
			this.oSP = new SidePanel();
			addItems(this.oSP);
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
			this.oSPDomRef = this.oSP.getDomRef();
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("F6 Fast navigation groups", async function (assert) {
		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPMain").getAttribute("data-sap-ui-fastnavgroup"), "true", "Main content is included in fast navigation");
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSide").getAttribute("data-sap-ui-fastnavgroup"), "true", "Side panel is included in fast navigation");

		// Act - open side content
		this.oSP.setSelectedItem(this.oSP.getItems()[1].getId());
		await nextUIUpdate();

		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSideContent").getAttribute("data-sap-ui-fastnavgroup"), "true", "Side content is included in fast navigation");
	});

	QUnit.test("Role attributes", async function (assert) {
		var oOverflowItemDomRef = this.oSP.getAggregation("_overflowItem").getDomRef();

		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSide").getAttribute("role"), "region", "Side panel has proper role");
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBarListWrapper").getAttribute("role"), "toolbar", "Action bar wrapper has proper role");
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPActionBarList").getAttribute("role"), "menubar", "Action bar has proper role");
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPItem").getAttribute("role"), "menuitem", "Action item has proper role");
		assert.strictEqual(oOverflowItemDomRef.getAttribute("role"), "button", "Overflow button has proper role");

		// Act - open side content
		this.oSP.setSelectedItem(this.oSP.getItems()[1].getId());
		await nextUIUpdate();

		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSideContent").getAttribute("role"), "region", "Side content has proper role");
	});

	QUnit.test("ARIA attributes", async function (assert) {
		var oResourceBundle = Library.getResourceBundleFor("sap.f"),
			oOverflowItemDomRef = this.oSP.getAggregation("_overflowItem").getDomRef(),
			aItems = this.oSP.getItems(),
			sSPId = this.oSP.getId(),
			oExpandCollapse = this.oSPDomRef.querySelector("#" + sSPId + "-expandCollapseButton"),
			sTooltip = oResourceBundle.getText("SIDEPANEL_EXPAND_BUTTON_TEXT") + "/" + oResourceBundle.getText("SIDEPANEL_COLLAPSE_BUTTON_TEXT"),
			oResizeBar;

		// Assert
		assert.strictEqual(oExpandCollapse.getAttribute("aria-label"), sTooltip, "Expand/Collapse button has proper aria-label when the action bar is collapsed");
		assert.strictEqual(oExpandCollapse.getAttribute("aria-expanded"), "false", "Expand/Collapse button has proper aria-expanded attribute when the action bar is collapsed");

		// Act - expand action bar
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// Assert
		assert.strictEqual(oExpandCollapse.getAttribute("aria-label"), sTooltip, "Expand/Collapse button has proper aria-label when the action bar is expanded");
		assert.strictEqual(oExpandCollapse.getAttribute("aria-expanded"), "true", "Expand/Collapse button has proper aria-expanded attribute when the action bar is expanded");

		// Act - open side content
		this.oSP.setSelectedItem(aItems[1].getId());
		await nextUIUpdate();

		// Assert
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSide").getAttribute("aria-label"), oResourceBundle.getText("SIDEPANEL_DEFAULT_ARIA_LABEL"), "Side panel has default aria-label");
		assert.strictEqual(this.oSPDomRef.querySelector(".sapFSPSideContent").getAttribute("aria-label"), aItems[1].getText(), "Side content has default aria-label");
		assert.strictEqual(oOverflowItemDomRef.getAttribute("aria-haspopup"), "menu", "Overflow button has proper aria-haspopup attribute");
		assert.strictEqual(oOverflowItemDomRef.getAttribute("aria-expanded"), "false", "Overflow button has proper aria-expanded attribute when overflow menu is closed");

		// Act - make side panel resizable
		this.oSP.setSidePanelResizable(true);
		await nextUIUpdate();
		oResizeBar = this.oSPDomRef.querySelector(".sapFSPSplitterBar");

		// Assert
		assert.strictEqual(oResizeBar.getAttribute("aria-orientation"), "vertical", "Side panel resize bar has proper aria-orientation");
		assert.strictEqual(oResizeBar.getAttribute("aria-roledescription"), "splitter", "Side panel resize bar has proper aria-roledescription");
		assert.ok(oResizeBar.getAttribute("aria-valuenow"), "Side panel resize bar has aria-valuenow attribute");
		assert.ok(oResizeBar.getAttribute("aria-valuemin"), "Side panel resize bar has aria-valuemin attribute");
		assert.ok(oResizeBar.getAttribute("aria-valuemax"), "Side panel resize bar has aria-valuemax attribute");

	});

	QUnit.test("Action items title attributes", async function (assert) {
		// Assert
		assert.strictEqual(this.oSPDomRef.querySelectorAll(".sapFSPItem")[0].getAttribute("title"), this.oSP.getItems()[0].getText(), "When action bar is not expanded, action items should have title");

		// Act - expand action bar
		this.oSP.setActionBarExpanded(true);
		await nextUIUpdate();

		// Assert
		assert.notOk(this.oSPDomRef.querySelectorAll(".sapFSPItem")[0].getAttribute("title"), "When action bar is expanded, action items shouldn't have title");
	});

	QUnit.test("Action items icon tooltip", async function (assert) {
		var oFirstItemDomRef = this.oSPDomRef.querySelectorAll(".sapFSPItem")[0];
		// Assert
		assert.notOk(oFirstItemDomRef.querySelector(".sapUiIcon").getAttribute("aria-label"), "First action item icon doesn't have aria-label attribute");
		assert.notOk(oFirstItemDomRef.querySelector(".sapUiIconTitle"), "First action item icon doesn't have tooltip");

		// Act - set icon that have own tooltip to the first action item, and set different text to the item
		this.oSP.getItems()[0].setIcon("sap-icon://add-filter").setText("filter");
		await nextUIUpdate();
		oFirstItemDomRef = this.oSPDomRef.querySelectorAll(".sapFSPItem")[0];

		// Assert
		assert.notOk(oFirstItemDomRef.querySelector(".sapUiIcon").getAttribute("aria-label"), "Action item icon doesn't have aria-label attribute");
		assert.notOk(oFirstItemDomRef.querySelector(".sapUiIconTitle"), "Action item icon doesn't have tooltip");
	});

	QUnit.module("Misc", {
		beforeEach : function() {
			this.oSP = new SidePanel();
		},
		afterEach : function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("Calculating and storing default side panel width", async function (assert) {
		// act
		addItems(this.oSP, 3);
		this.oSP.setSidePanelWidth("50%");

		// assert
		assert.notOk(this.oSP._sSidePanelWidth, "if the control is not rendered yet, the width cannot be calculated and stored properly");

		// act
		this.oSP.placeAt("test-parent");
		await nextUIUpdate();

		// assert
		assert.ok(this.oSP._sSidePanelWidth, "After the rendering of the control, the width can be calculated and stored properly");

	});

	QUnit.test("actionBarExpanded in Side panel when there is one action icon added", async function (assert) {
		// act
		addItems(this.oSP, 1);
		this.oSP.setActionBarExpanded(true);
		this.oSP.placeAt("test-parent");
		await nextUIUpdate();

		// assert
		assert.ok(this.oSP._getSideContentExpanded(), "Expanded: side content is expanded");
		assert.ok(this.oSP.getSelectedItem(), "Expanded: there is selected item");

		// act
		this.oSP.setActionBarExpanded(false);
		await nextUIUpdate();

		// assert
		assert.notOk(this.oSP._getSideContentExpanded(), "Collapsed: side content is expanded");
		assert.notOk(this.oSP.getSelectedItem(), "Collapsed: there is selected item");
	});

	QUnit.module("Misc2");
		var sMyxml =
		"<mvc:View xmlns:mvc=\"sap.ui.core.mvc\" xmlns:f=\"sap.f\" xmlns:core=\"sap.ui.core\" xmlns=\"sap.m\" displayBlock=\"true\">" +
		"		<App>" +
		"			<Page title=\"Hello\">" +
		"				<f:SidePanel id=\"sidePanel\" sidePanelPosition=\"Left\" sidePanelWidth=\"25rem\" actionBarExpanded=\"true\" sidePanelResizable=\"true\" selectedItem=\"sidePanelItemCalendar\">" +
		"				<f:items>" +
		"					<f:SidePanelItem id=\"sidePanelItemCalendar\" icon=\"sap-icon://appointment\" text=\"1\">" +
		"						<Text text=\"Hello World!\"/>" +
		"					</f:SidePanelItem>" +
		"					<f:SidePanelItem id=\"sidePanelItemFavorites\" icon=\"sap-icon://copy\" text=\"2\">" +
		"						<Text text=\"Hello World!\"/>" +
		"					</f:SidePanelItem>" +
		"				</f:items>" +
		"				<f:mainContent></f:mainContent>" +
		"				</f:SidePanel>" +
		"			</Page>" +
		"		</App>" +
		"</mvc:View>";
	QUnit.test("Side Panel doesn't throw error on closing", function (assert) {
		var oCloseButton;
		return XMLView.create({
			id: "dtt.one.two.three.four---",
			definition: sMyxml
		}).then(async function(view) {
			view.placeAt("test-parent");
			await nextUIUpdate();
			oCloseButton = view.byId("sidePanel").getAggregation("_closeButton");
			try {
				Element.getElementById(oCloseButton.getId()).firePress();
				await nextUIUpdate();
				assert.equal(view.byId("sidePanel")._getSideContentExpanded(), false, "side content is not expanded");
				assert.equal(1, 1, "The control doesn't throw error when trying to close the panel");
			} catch (e) {
				assert.equal(1, 0, "Throws an error " + e.stack);
			}
		});
	});

	QUnit.module("Badges", {
		beforeEach: async function() {
			this.oSP = new SidePanel();
			addItems(this.oSP, 3);
			this.oSP.placeAt("test-parent");
			await nextUIUpdate();
		},
		afterEach: function() {
			this.oSP.destroy();
		}
	});

	QUnit.test("SidePanelItem implements the IBadge interface", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0];

		// Assert
		assert.ok(oItem.isA("sap.m.IBadge"), "SidePanelItem implements the sap.m.IBadge interface");
		assert.strictEqual(typeof oItem.getBadgeCustomData, "function", "The badge enablement API is mixed into the item");
	});

	QUnit.test("Setting a badge renders it inside the badge holder", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0];

		// Act
		oItem.addCustomData(new BadgeCustomData({ value: "3" }));

		// Assert
		const oHolder = oItem.getDomRef().querySelector(".sapFSPItemBadgeHolder");
		assert.ok(oHolder, "Badge holder is rendered");
		assert.ok(oHolder.classList.contains("sapMBadge"), "Badge holder has the 'sapMBadge' class");

		const oBadge = oHolder.querySelector(".sapMBadgeIndicator");
		assert.ok(oBadge, "Badge indicator is rendered inside the holder");
		assert.strictEqual(oBadge.getAttribute("data-badge"), "3", "Badge value is set to '3'");
		assert.ok(oItem._isBadgeAttached, "Badge is marked as attached");
	});

	QUnit.test("Attention dot and value animate independently and respect animation settings", function(assert) {
		const oItem = this.oSP.getItems()[0],
			oBadgeData = new BadgeCustomData({ value: "1" }),
			oRoot = document.documentElement,
			sOriginalAnimation = oRoot.getAttribute("data-sap-ui-animation");

		try {
			oRoot.setAttribute("data-sap-ui-animation", "on");
			oItem.addCustomData(oBadgeData);

			let oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");

			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeAppearMotion",
				"Full animation animates the attention dot when added");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapFSPBadgeCounterAppear",
				"Full animation separately animates the value when added");
			assert.strictEqual(getComputedStyle(oBadge).animationName, "none",
				"The shared container never animates");

			oBadgeData.setValue("2");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeUpdate",
				"Full animation animates only the value update");
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeAppearMotion",
				"Updating the value does not change the dot's animation");

			oItem._setBadgeDotHidden(true);
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeDisappear",
				"Hiding the dot animates its disappearance");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeUpdate",
				"Hiding the dot does not change the value's animation");

			oBadgeData.setValue("3");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeUpdate",
				"Value updates animate while the dot is hidden");

			oItem._showBadgeDot();
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeAppearMotion",
				"Showing the dot animates its appearance");

			oBadgeData.setVisible(false);
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeDisappear",
				"Setting visible to false animates only the dot's disappearance");
			assert.strictEqual(oItem.getDomRef().querySelector(".sapMBadgeIndicator").getAttribute("data-badge"), "3",
				"The value remains displayed without the dot");
			oBadgeData.setValue("");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeDisappear",
				"Clearing the value of a badge without a dot animates count disappearance");
			oBadgeData.setValue("4");
			oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapFSPBadgeCounterAppear",
				"Restoring a badge animates count appearance, not a value update");
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "none",
				"A badge restored without a dot does not animate the dot");
			oBadgeData.setVisible(true);
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "sapMBadgeAppearMotion",
				"Setting visible to true animates the dot's appearance");
			oBadgeData.setValue("5");

			oBadgeData.setAnimation(mLibrary.BadgeAnimationType.Update);
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeUpdate",
				"Update animation animates value updates");
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "none",
				"Update mode does not animate dot visibility changes");

			oBadgeData.setAnimation(mLibrary.BadgeAnimationType.None);
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "none", "None disables dot animation");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "none", "None disables value animation");

			oBadgeData.setAnimation(mLibrary.BadgeAnimationType.Full);
			oRoot.setAttribute("data-sap-ui-animation", "off");
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "none", "Global setting disables dot animation");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "none", "Global setting disables value animation");
		} finally {
			if (sOriginalAnimation === null) {
				oRoot.removeAttribute("data-sap-ui-animation");
			} else {
				oRoot.setAttribute("data-sap-ui-animation", sOriginalAnimation);
			}
		}
	});

	QUnit.test("Badges with a value and visible set to false render without the dot", async function(assert) {
		const oItem = new SidePanelItem({ icon: "sap-icon://home", text: "Count only" }),
			oRoot = document.documentElement,
			sOriginalAnimation = oRoot.getAttribute("data-sap-ui-animation");

		try {
			oRoot.setAttribute("data-sap-ui-animation", "on");
			oItem.addCustomData(new BadgeCustomData({ value: "5", visible: false }));
			this.oSP.addItem(oItem);
			await nextUIUpdate();

			const oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.strictEqual(getComputedStyle(oBadge, "::before").animationName, "none",
				"A count-only badge does not animate a hidden dot");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapFSPBadgeCounterAppear",
				"The count animates when first rendered");
			assert.strictEqual(getComputedStyle(oBadge, "::before").transform, "matrix(0, 0, 0, 0, 0, 0)",
				"The dot stays hidden");

			oItem.getBadgeCustomData().setValue("6");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeUpdate",
				"A count-only badge animates value changes");

			this.oSP.invalidate();
			await nextUIUpdate();
			const oRenderedBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.strictEqual(oRenderedBadge?.getAttribute("data-badge"), "6", "A count-only badge is kept on re-rendering");
			assert.ok(oRenderedBadge.classList.contains("sapFSPBadgeDotHidden"), "The dot stays hidden on re-rendering");
			assert.strictEqual(getComputedStyle(oRenderedBadge, "::after").animationName, "none",
				"Re-rendering doesn't replay the count animation");
		} finally {
			if (sOriginalAnimation === null) {
				oRoot.removeAttribute("data-sap-ui-animation");
			} else {
				oRoot.setAttribute("data-sap-ui-animation", sOriginalAnimation);
			}
		}
	});

	QUnit.test("Value appearance, repeated updates and removal leave the dot unchanged", async function(assert) {
		const oItem = this.oSP.getItems()[0],
			oBadgeData = new BadgeCustomData({ value: "" }),
			oRoot = document.documentElement,
			sOriginalAnimation = oRoot.getAttribute("data-sap-ui-animation");

		try {
			oRoot.setAttribute("data-sap-ui-animation", "on");
			oItem.addCustomData(oBadgeData);
			await nextUIUpdate();
			const oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");

			oBadgeData.setValue("1");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapFSPBadgeCounterAppear",
				"Adding a count to a dot-only badge animates the count");
			oBadgeData.setValue("2");
			const oFirstUpdate = oBadge.getAnimations({ subtree: true }).find((oAnimation) => oAnimation.animationName === "sapMBadgeUpdate");
			oBadgeData.setValue("3");
			const oSecondUpdate = oBadge.getAnimations({ subtree: true }).find((oAnimation) => oAnimation.animationName === "sapMBadgeUpdate");
			assert.ok(oFirstUpdate && oSecondUpdate && oFirstUpdate !== oSecondUpdate,
				"Consecutive count updates restart the animation");

			oBadgeData.setValue("");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapMBadgeDisappear",
				"Clearing the count animates its disappearance");
			assert.strictEqual(getComputedStyle(oBadge, "::after").content, '"3"',
				"The previous count remains available during disappearance");
			assert.notOk(oBadge.classList.contains("sapFSPBadgeDotRemove"), "Clearing the count does not hide the dot");

			oBadgeData.setValue("4");
			assert.strictEqual(getComputedStyle(oBadge, "::after").animationName, "sapFSPBadgeCounterAppear",
				"A count can reappear while its disappearance was in progress");
			assert.strictEqual(getComputedStyle(oBadge, "::after").content, '"4"', "The new count is rendered");

			await nextUIUpdate();
			assert.strictEqual(getComputedStyle(oItem.getDomRef().querySelector(".sapMBadgeIndicator"), "::after").animationName,
				"sapFSPBadgeCounterAppear", "The value change animation survives its own rendering update");

			this.oSP.invalidate();
			await nextUIUpdate();
			const oRenderedBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.strictEqual(getComputedStyle(oRenderedBadge, "::before").animationName, "none",
				"Unrelated re-rendering does not replay dot animation");
			assert.strictEqual(getComputedStyle(oRenderedBadge, "::after").animationName, "none",
				"Unrelated re-rendering does not replay count animation");
		} finally {
			if (sOriginalAnimation === null) {
				oRoot.removeAttribute("data-sap-ui-animation");
			} else {
				oRoot.setAttribute("data-sap-ui-animation", sOriginalAnimation);
			}
		}
	});

	QUnit.test("Badge value is rendered as '9+' when greater than 99", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0],
			oBadgeCustomData = new BadgeCustomData({ value: "99" });

		// Act
		oItem.addCustomData(oBadgeCustomData);
		const oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");

		// Assert
		assert.strictEqual(oBadge.getAttribute("data-badge"), "99", "Value '99' is rendered as is");

		// Act
		oBadgeCustomData.setValue("100");

		// Assert
		assert.strictEqual(oBadge.getAttribute("data-badge"), "9+", "Value '100' is rendered as '9+'");
		assert.strictEqual(oBadgeCustomData.getValue(), "100", "Badge value is not modified");

		// Act
		oBadgeCustomData.setValue("1234");

		// Assert
		assert.strictEqual(oBadge.getAttribute("data-badge"), "9+", "Value '1234' is rendered as '9+'");
		assert.strictEqual(oBadgeCustomData.getValue(), "1234", "Badge value is not modified");

		// Act
		oBadgeCustomData.setValue("7");

		// Assert
		assert.strictEqual(oBadge.getAttribute("data-badge"), "7", "Value '7' is rendered as is");
	});

	QUnit.test("Badge with empty value is rendered as dot-only", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0];

		// Act
		oItem.addCustomData(new BadgeCustomData({ value: "" }));

		// Assert
		const oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
		assert.ok(oBadge, "Badge indicator is rendered");
		assert.strictEqual(oBadge.getAttribute("data-badge"), "", "Badge value is empty for dot-only visualization");
	});

	QUnit.test("A badge set before rendering is rendered after rendering", async function(assert) {
		// Arrange
		this.oSP.destroy();
		this.oSP = new SidePanel();
		addItems(this.oSP, 3);

		const oItem = this.oSP.getItems()[0];
		oItem.addCustomData(new BadgeCustomData({ value: "5" }));

		// Act
		this.oSP.placeAt("test-parent");
		await nextUIUpdate();

		// Assert
		const oBadge = oItem.getDomRef().querySelector(".sapFSPItemBadgeHolder .sapMBadgeIndicator");
		assert.ok(oBadge, "Badge is rendered after rendering when set beforehand");
		assert.strictEqual(oBadge.getAttribute("data-badge"), "5", "Badge value is '5'");
	});

	QUnit.test("Hiding a badge detaches it", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0];
		oItem.addCustomData(new BadgeCustomData({ value: "3" }));
		assert.ok(oItem._isBadgeAttached, "Badge is attached initially");

		// Act
		oItem.getBadgeCustomData().setVisible(false);

		// Assert
		assert.ok(oItem._isBadgeAttached, "Badge with a value stays attached when only its dot is hidden");

		// Act
		oItem.getBadgeCustomData().setValue("");

		// Assert
		assert.notOk(oItem._isBadgeAttached, "Badge is detached when it has neither a dot nor a value");
	});

	QUnit.test("Overflow item shows an aggregated badge for hidden badged items", async function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[0],
			oOverflowItem = oSP.getAggregation("_overflowItem");

		oItem.addCustomData(new BadgeCustomData({ value: "2" }));
		// simulate that the badged item resides in the overflow menu
		oSP._mOverflowItemsMap = { "menuItemId": oItem };

		// Act
		oSP._updateOverflowItemBadge();
		await nextUIUpdate();

		// Assert
		const oOverflowBadge = oOverflowItem.getBadgeCustomData();
		assert.ok(oOverflowBadge && oOverflowBadge.getVisible(), "Overflow item shows an aggregated badge when a hidden item has a badge");

		// Act - hide the hidden item's badge
		oItem.getBadgeCustomData().setVisible(false);
		oSP._updateOverflowItemBadge();

		// Assert
		assert.notOk(oOverflowItem.getBadgeCustomData().getVisible(), "Overflow item badge is cleared when no hidden item has a badge");
	});

	QUnit.test("Overflow item badge is cleared when all overflow badge dots are hidden", async function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[0],
			oOverflowItem = oSP.getAggregation("_overflowItem");

		oItem.addCustomData(new BadgeCustomData({ value: "5" }));
		oSP._mOverflowItemsMap = { "menuItemId": oItem };

		// Act - initial sync with visible dot
		oSP._updateOverflowItemBadge();
		await nextUIUpdate();

		// Assert
		assert.ok(oOverflowItem.getBadgeCustomData().getVisible(),
			"Overflow item badge is visible when an overflow item has a visible dot");

		// Act - hide only the source dot (badge value remains)
		oItem._setBadgeDotHidden(true);
		oSP._updateOverflowItemBadge();
		await nextUIUpdate();

		// Assert
		assert.notOk(oOverflowItem.getBadgeCustomData().getVisible(),
			"Overflow item badge is hidden when no overflow item has a visible dot");
	});

	QUnit.test("Adding a value-only badge to an overflow item does not show the overflow attention dot", async function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[2],
			oOverflowItem = oSP.getAggregation("_overflowItem"),
			oOverflowBadgeUpdateSpy = this.spy(oOverflowItem, "onBadgeUpdate");

		oSP._iVisibleItems = 2;
		oSP._initItemNavigation();

		// Act
		oItem.addCustomData(new BadgeCustomData({ value: "3", visible: false }));
		await nextUIUpdate();

		// Assert
		assert.ok(oOverflowBadgeUpdateSpy.notCalled, "The overflow attention dot doesn't appear and disappear");
		assert.notOk(oOverflowItem.getBadgeCustomData()?.getVisible(), "The overflow item shows no attention dot");
	});

	QUnit.test("Overflow item badge follows badge dot changes of overflow items", async function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[2],
			oOverflowItem = oSP.getAggregation("_overflowItem");

		oItem.addCustomData(new BadgeCustomData({ value: "5" }));
		// place the last two items in the overflow menu
		oSP._iVisibleItems = 2;
		oSP._initItemNavigation();
		oSP._updateOverflowItemBadge();
		await nextUIUpdate();

		// Act - hide the only overflow source dot
		oItem._setBadgeDotHidden(true);
		await nextUIUpdate();

		// Assert
		assert.notOk(oOverflowItem.getBadgeCustomData().getVisible(),
			"Overflow item badge is hidden when the source dot is hidden");

		// Act - show source dot again
		oItem._showBadgeDot();
		await nextUIUpdate();

		// Assert
		assert.ok(oOverflowItem.getBadgeCustomData().getVisible(),
			"Overflow item badge is restored when the source dot is shown again");

		// Act - the item no longer resides in the overflow menu
		oSP._resetOverflowItemsMap();
		oSP._updateOverflowItemBadge();
		oItem._setBadgeDotHidden(true);
		oItem._showBadgeDot();

		// Assert
		assert.notOk(oOverflowItem.getBadgeCustomData().getVisible(),
			"Badge changes of items outside the overflow menu do not update the overflow item badge");
	});

	QUnit.test("Overflow menu item end content mirrors side panel badge value and dot state", function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[0],
			oOverflowMenu = oSP.getAggregation("_overflowMenu"),
			oMenuItem = new MenuItem({ text: "Overflow 1" });
		let oEndContent;

		oOverflowMenu.addItem(oMenuItem);
		oSP._mOverflowItemsMap = {};
		oSP._mOverflowItemsMap[oMenuItem.getId()] = oItem;

		oItem.addCustomData(new BadgeCustomData({ value: "3" }));
		oSP._updateOverflowItemBadge();

		// Assert - value + dot
		oEndContent = oMenuItem.getEndContent()[0];
		assert.ok(oEndContent && oEndContent.isA("sap.m.Text"), "Menu item end content text badge is created");
		assert.strictEqual(oEndContent.getText(), "(3)", "Menu item text badge value is synced");
		assert.notOk(oEndContent.hasStyleClass("sapFSPSidePanelMenuItemBadgeTextControlNoDot"),
			"Menu item text badge dot is shown");

		// Act - dot auto-hidden on source item
		oItem._setBadgeDotHidden(true);
		oSP._updateOverflowItemBadge();

		// Assert - value kept, dot hidden
		oEndContent = oMenuItem.getEndContent()[0];
		assert.strictEqual(oEndContent.getText(), "(3)", "Menu item text badge value remains after dot hide");
		assert.ok(oEndContent.hasStyleClass("sapFSPSidePanelMenuItemBadgeTextControlNoDot"),
			"Menu item text badge dot is hidden when source dot is hidden");

		// Act - switch to dot-only source badge
		oItem._setBadgeDotHidden(false);
		oItem.getBadgeCustomData().setValue("");
		oSP._updateOverflowItemBadge();

		// Assert - dot only
		oEndContent = oMenuItem.getEndContent()[0];
		assert.strictEqual(oEndContent.getText(), "", "Menu item text badge has empty value for dot-only source badge");
		assert.notOk(oEndContent.hasStyleClass("sapFSPSidePanelMenuItemBadgeTextControlNoDot"),
			"Menu item text badge dot is shown for dot-only source badge");
	});

	QUnit.test("All overflow menu items use sap.m.Text badges", function(assert) {
		// Arrange
		const oSP = this.oSP,
			oOverflowMenu = oSP.getAggregation("_overflowMenu"),
			oItems = oSP.getItems().slice(),
			oExtraItem = new SidePanelItem({ text: "Extra", icon: "sap-icon://add" }),
			aMenuItems = [];
		let i;

		oSP.addItem(oExtraItem);
		oItems.push(oExtraItem);
		oSP._mOverflowItemsMap = {};

		for (i = 0; i < 4; i++) {
			aMenuItems.push(new MenuItem({ text: "Overflow " + i }));
			oOverflowMenu.addItem(aMenuItems[i]);
			oSP._mOverflowItemsMap[aMenuItems[i].getId()] = oItems[i];
			oItems[i].addCustomData(new BadgeCustomData({ value: String(i + 1) }));
		}

		// Act
		oSP._updateOverflowItemBadge();

		// Assert
		aMenuItems.forEach(function(oMenuItem, iIndex) {
			var oEndContent = oMenuItem.getEndContent()[0];

			assert.ok(oEndContent.isA("sap.m.Text"), "Overflow item " + iIndex + " uses a sap.m.Text badge");
			assert.strictEqual(oEndContent.getText(), "(" + (iIndex + 1) + ")", "Overflow item " + iIndex + " shows the badge value");
		});
	});

	QUnit.test("Overflow menu item end content is removed when source badge is hidden", function(assert) {
		// Arrange
		const oSP = this.oSP,
			oItem = oSP.getItems()[0],
			oOverflowMenu = oSP.getAggregation("_overflowMenu"),
			oMenuItem = new MenuItem({ text: "Overflow 2" });

		oOverflowMenu.addItem(oMenuItem);
		oSP._mOverflowItemsMap = {};
		oSP._mOverflowItemsMap[oMenuItem.getId()] = oItem;

		oItem.addCustomData(new BadgeCustomData({ value: "4" }));
		oSP._updateOverflowItemBadge();
		assert.strictEqual(oMenuItem.getEndContent().length, 1, "Menu item badge end content is created");

		// Act
		oItem.getBadgeCustomData().setVisible(false);
		oSP._updateOverflowItemBadge();

		// Assert
		assert.strictEqual(oMenuItem.getEndContent()[0].getText(), "(4)", "Menu item keeps the value when only the dot is hidden");
		assert.ok(oMenuItem.getEndContent()[0].hasStyleClass("sapFSPSidePanelMenuItemBadgeTextControlNoDot"),
			"Menu item hides the dot when the source badge isn't visible");

		// Act
		oItem.getBadgeCustomData().setValue("");
		oSP._updateOverflowItemBadge();

		// Assert
		assert.strictEqual(oMenuItem.getEndContent().length, 0, "Menu item badge end content is removed when source badge is hidden");
	});

	QUnit.test("Auto-hide hides only the badge dot and keeps the badge value", async function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0];
		let oBadge,
			oClock;

		oItem.addCustomData(new BadgeCustomData({ value: "1" }));
		await nextUIUpdate();
		oClock = sinon.useFakeTimers();

		try {
			assert.ok(oItem.getBadgeCustomData().getVisible(), "Badge is visible before selection");

			// Act - select the badged item (triggers _startBadgeHiding internally)
			this.oSP.setSelectedItem(oItem);
			oClock.tick(3001);
			oClock.restore();
			oClock = null;
			await nextUIUpdate();

			// Assert
			oBadge = oItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.notOk(oItem._iHideBadgeTimeout, "Auto-hide timeout is cleared once it finishes");
			assert.ok(oItem.getBadgeCustomData().getVisible(), "Badge custom data remains visible after auto-hide");
			assert.ok(oBadge.classList.contains("sapFSPBadgeDotHidden"), "Only the badge dot is hidden");
			assert.strictEqual(oBadge.getAttribute("data-badge"), "1", "Badge value remains available");
		} finally {
			if (oClock) {
				oClock.restore();
			}
		}
	});

	QUnit.test("Auto-hidden badge dot remains hidden after selecting another item", async function(assert) {
		// Arrange
		const oFirstItem = this.oSP.getItems()[0],
			oSecondItem = this.oSP.getItems()[1];
		let oClock = sinon.useFakeTimers(),
			oBadge;

		oFirstItem.addCustomData(new BadgeCustomData({ value: "2" }));
		oSecondItem.addCustomData(new BadgeCustomData({ value: "3" }));
		await nextUIUpdate();

		try {
			// Act - hide first dot via auto-hide
			this.oSP.setSelectedItem(oFirstItem);
			oClock.tick(3001);
			oClock.restore();
			oClock = null;
			await nextUIUpdate();

			// Act - switch selection to another item
			this.oSP.setSelectedItem(oSecondItem);
			await nextUIUpdate();

			// Assert
			oBadge = oFirstItem.getDomRef().querySelector(".sapMBadgeIndicator");
			assert.ok(oBadge.classList.contains("sapFSPBadgeDotHidden"),
				"First item's badge dot stays hidden after switching selection");
		} finally {
			if (oClock) {
				oClock.restore();
			}
		}
	});

	QUnit.test("Badge accessibility", function(assert) {
		// Arrange
		const oItem = this.oSP.getItems()[0],
			oRB = Library.getResourceBundleFor("sap.f"),
			sBadgeId = oItem.getId() + "-sapMBadge";

		// Assert
		assert.strictEqual(oItem.getAriaLabelBadgeText(), oRB.getText("SIDEPANELITEM_BADGE"), "Badge accessibility text is provided");

		// Act
		oItem.addCustomData(new BadgeCustomData({ value: "4" }));

		// Assert
		assert.ok((oItem.getDomRef().getAttribute("aria-labelledby") || "").indexOf(sBadgeId) > -1,
			"Badge ID is referenced via aria-labelledby when the badge appears");

		// Act
		oItem.getBadgeCustomData().setValue("");
		oItem.getBadgeCustomData().setVisible(false);

		// Assert
		assert.strictEqual((oItem.getDomRef().getAttribute("aria-labelledby") || "").indexOf(sBadgeId), -1,
			"Badge ID is removed from aria-labelledby when the badge disappears");
	});

	QUnit.test("Badge is rendered in the holder on phone (horizontal layout)", async function(assert) {
		// Arrange
		this.oSP.destroy();
		this.stub(Device, "system").value({
			desktop: false,
			phone: true,
			tablet: false
		});

		this.oSP = new SidePanel();
		addItems(this.oSP, 3);
		this.oSP.placeAt("test-parent");
		await nextUIUpdate();

		const oItem = this.oSP.getItems()[0];

		// Act
		oItem.addCustomData(new BadgeCustomData({ value: "7" }));

		// Assert
		const oHolder = oItem.getDomRef() && oItem.getDomRef().querySelector(".sapFSPItemBadgeHolder");
		assert.ok(oHolder, "Badge holder is rendered on phone");
		assert.ok(oHolder.querySelector(".sapMBadgeIndicator"), "Badge indicator is rendered inside the holder on phone");
	});

});