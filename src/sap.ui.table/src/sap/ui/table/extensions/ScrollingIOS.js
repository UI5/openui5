/*!
 * ${copyright}
 */

// Provides helper sap.ui.table.extensions.ScrollingIOS.
sap.ui.define([
	"./ExtensionBase",
	"../utils/TableUtils",
	"sap/ui/thirdparty/jquery",
	"sap/ui/dom/jquery/scrollLeftRTL"
], function(ExtensionBase, TableUtils, jQuery) {
	"use strict";

	const ExtensionDelegate = {
		onAfterRendering: function() {
			this.attachScrollbar();
		}
	};

	/**
	 * Extension for sap.ui.table.Table which displays vertical and horizontal scrollbars on iOS and provides event handlers for user interaction.
	 * <b>This is an internal class that is only intended to be used inside the sap.ui.table library! Any usage outside the sap.ui.table library
	 * is strictly prohibited!</b>
	 *
	 * <b>Displays vertical and horizontal scrollbars on iOS and provides event handlers for user interaction.</b>
	 *
	 * @class Extension for sap.ui.table.Table which handles vertical and horizontal scrollbars on iOS.
	 * @extends sap.ui.table.extensions.ExtensionBase
	 * @author SAP SE
	 * @version ${version}
	 * @constructor
	 * @private
	 * @alias sap.ui.table.extensions.ScrollingIOS
	 */
	const ScrollIOSExtension = ExtensionBase.extend("sap.ui.table.extensions.ScrollingIOS", /** @lends sap.ui.table.extensions.ScrollingIOS.prototype */ {
		/**
		 * @override
		 * @inheritDoc
		 * @returns {string} The name of this extension.
		 */
		_init: function(oTable) {
			TableUtils.addDelegate(oTable, ExtensionDelegate, this);
			this.attachScrollbar();
			return "ScrollIOSExtension";
		},

		/**
		 * @override
		 * @inheritDoc
		 */
		destroy: function() {
			const oTable = this.getTable();

			oTable.removeEventDelegate(ExtensionDelegate);
			ExtensionBase.prototype.destroy.apply(this, arguments);
		},

		/**
		 * @override
		 * @inheritDoc
		 */
		_attachEvents: function() {
			const oTable = this.getTable();

			TableUtils.Hook.register(oTable, TableUtils.Hook.Keys.Table.TotalRowCountChanged, this.onTotalRowCountChanged, this);
			TableUtils.Hook.register(oTable, TableUtils.Hook.Keys.Table.UpdateSizes, this.onUpdateTableSizes, this);
		},

		/**
		 * @override
		 * @inheritDoc
		 */
		_detachEvents: function() {
			const oTable = this.getTable();

			const oVSb = oTable._getScrollExtension().getVerticalScrollbar();
			if (oVSb) {
				oVSb.removeEventListener("scroll", this._onVerticalScrollEventHandler);
			}
			delete this._onVerticalScrollEventHandler;

			const oHSb = oTable._getScrollExtension().getHorizontalScrollbar();
			if (oHSb) {
				oHSb.removeEventListener("scroll", this._onHorizontalScrollEventHandler);
			}
			delete this._onHorizontalScrollEventHandler;

			const oVSbIOS = this.getVerticalScrollbar();
			if (oVSbIOS) {
				oVSbIOS.removeEventListener("pointerdown", this._onPointerDownEventHandler);
			}
			delete this._onPointerDownEventHandler;

			const oHSbIOS = this.getHorizontalScrollbar();
			if (oHSbIOS) {
				oHSbIOS.removeEventListener("pointerdown", this._onHorizontalPointerDownEventHandler);
			}
			delete this._onHorizontalPointerDownEventHandler;

			const oVSbThumb = this.getVerticalScrollbarThumb();
			if (oVSbThumb) {
				oVSbThumb.removeEventListener("touchmove", this._onTouchMoveEventHandler);
			}
			delete this._onTouchMoveEventHandler;

			const oHSbThumb = this.getHorizontalScrollbarThumb();
			if (oHSbThumb) {
				oHSbThumb.removeEventListener("touchmove", this._onHorizontalTouchMoveEventHandler);
			}
			delete this._onHorizontalTouchMoveEventHandler;

			oTable.removeStyleClass("sapUiTableIOSScrollBar");

			TableUtils.Hook.deregister(oTable, TableUtils.Hook.Keys.Table.TotalRowCountChanged, this.onTotalRowCountChanged, this);
			TableUtils.Hook.deregister(oTable, TableUtils.Hook.Keys.Table.UpdateSizes, this.onUpdateTableSizes, this);
		}
	});

	ScrollIOSExtension.prototype.onUpdateTableSizes = function() {
		this.updateHorizontalScrollbar();
		this.updateVerticalScrollbarPosition();
		this.updateVerticalScrollbarThumbHeight();
		this.updateVerticalScrollbarThumbPosition();
	};

	ScrollIOSExtension.prototype.onTotalRowCountChanged = function() {
		this.updateVerticalScrollbarThumbHeight();
	};

	/**
	 * Inserts the custom scrollbars into the DOM if they do not yet exist.
	 */
	ScrollIOSExtension.prototype.attachScrollbar = function() {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const oVSb = oScrollExtension.getVerticalScrollbar();
		const oHSb = oScrollExtension.getHorizontalScrollbar();
		let oVSbIOS = this.getVerticalScrollbar();
		let oVSbThumb = this.getVerticalScrollbarThumb();
		let oHSbIOS = this.getHorizontalScrollbar();
		let oHSbThumb = this.getHorizontalScrollbarThumb();

		if (!oVSb || !oVSb.isConnected) {
			return;
		}

		oTable.addStyleClass("sapUiTableIOSScrollBar");

		// Render scrollbar
		if (!oVSbIOS) {
			oVSbIOS = document.createElement("div");
			oVSbIOS.setAttribute("id", oTable.getId() + "-vsb-ios");
			oVSbIOS.classList.add("sapUiTableVSbIOS");

			oVSbThumb = document.createElement("div");
			oVSbThumb.classList.add("sapUiTableVSbIOSThumb");
			oVSbIOS.append(oVSbThumb);

			oVSb.after(oVSbIOS);
		}

		if (oHSb && oHSb.isConnected && !oHSbIOS) {
			oHSbIOS = document.createElement("div");
			oHSbIOS.setAttribute("id", oTable.getId() + "-hsb-ios");
			oHSbIOS.classList.add("sapUiTableHSbIOS");

			oHSbThumb = document.createElement("div");
			oHSbThumb.classList.add("sapUiTableHSbIOSThumb");
			oHSbIOS.append(oHSbThumb);

			oHSb.after(oHSbIOS);
		}

		// Attach events
		if (!this._onPointerDownEventHandler) {
			this._onPointerDownEventHandler = this.onPointerDown.bind(this);
			oVSbIOS.addEventListener("pointerdown", this._onPointerDownEventHandler);
			this._onTouchMoveEventHandler = this.onTouchMove.bind(this);
			oVSbThumb.addEventListener("touchmove", this._onTouchMoveEventHandler);
			this._onVerticalScrollEventHandler = this.updateVerticalScrollbarThumbPosition.bind(this);
			oVSb.addEventListener("scroll", this._onVerticalScrollEventHandler);
		}

		if (oHSb && oHSbIOS && oHSbThumb) {
			if (!this._onHorizontalPointerDownEventHandler) {
				this._onHorizontalPointerDownEventHandler = this.onHorizontalPointerDown.bind(this);
				this._onHorizontalTouchMoveEventHandler = this.onHorizontalTouchMove.bind(this);
				this._onHorizontalScrollEventHandler = this.updateHorizontalScrollbarThumbPosition.bind(this);
			}
			oHSbIOS.addEventListener("pointerdown", this._onHorizontalPointerDownEventHandler);
			oHSbThumb.addEventListener("touchmove", this._onHorizontalTouchMoveEventHandler);
			oHSb.addEventListener("scroll", this._onHorizontalScrollEventHandler);
		}

		this.updateVerticalScrollbar();
		this.updateHorizontalScrollbar();
	};

	/**
	 * Gets DOM reference of the custom vertical scrollbar.
	 *
	 * @returns {HTMLElement|null} Returns <code>null</code>, if the vertical scrollbar does not exist.
	 */
	ScrollIOSExtension.prototype.getVerticalScrollbar = function() {
		const oTable = this.getTable();
		return oTable ? oTable.getDomRef("vsb-ios") : null;
	};

	/**
	 * Gets DOM reference of the thumb of the custom vertical scrollbar.
	 *
	 * @returns {HTMLElement|null} Returns <code>null</code>, if the vertical scrollbar thumb does not exist.
	 */
	ScrollIOSExtension.prototype.getVerticalScrollbarThumb = function() {
		const oVSb = this.getVerticalScrollbar();
		return oVSb ? oVSb.firstElementChild : null;
	};

	/**
	 * Gets the DOM reference of the custom horizontal scrollbar.
	 *
	 * @returns {HTMLElement|null} Returns <code>null</code>, if the horizontal scrollbar does not exist.
	 */
	ScrollIOSExtension.prototype.getHorizontalScrollbar = function() {
		const oTable = this.getTable();
		return oTable ? oTable.getDomRef("hsb-ios") : null;
	};

	/**
	 * Gets the DOM reference of the thumb of the custom horizontal scrollbar.
	 *
	 * @returns {HTMLElement|null} Returns <code>null</code>, if the horizontal scrollbar thumb does not exist.
	 */
	ScrollIOSExtension.prototype.getHorizontalScrollbarThumb = function() {
		const oHSb = this.getHorizontalScrollbar();
		return oHSb ? oHSb.firstElementChild : null;
	};

	/**
	 * Performs a full update of the vertical scrollbar.
	 */
	ScrollIOSExtension.prototype.updateVerticalScrollbar = function() {
		const oTable = this.getTable();
		const oVSbIOS = this.getVerticalScrollbar();

		oVSbIOS.style.height = oTable._getScrollExtension().getVerticalScrollbarHeight() + "px";

		this.updateVerticalScrollbarPosition();
		this.updateVerticalScrollbarThumbPosition();
		this.updateVerticalScrollbarThumbHeight();
	};

	ScrollIOSExtension.prototype.updateVerticalScrollbarPosition = function() {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const oVSbIOS = this.getVerticalScrollbar();

		if (oVSbIOS) {
			oVSbIOS.style.bottom = oScrollExtension.getVerticalScrollbarBottomOffset(oTable) + "px";
		}
	};

	/**
	 * Updates the position of the vertical scroll thumb
	 */
	ScrollIOSExtension.prototype.updateVerticalScrollbarThumbPosition = function() {
		const oVSbThumb = this.getVerticalScrollbarThumb();

		if (oVSbThumb) {
			oVSbThumb.style.top = this.getCalculateThumbOffset() + "px";
		}
	};

	/**
	 * Updates the height of the vertical scroll thumb
	 */
	ScrollIOSExtension.prototype.updateVerticalScrollbarThumbHeight = function() {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const oVSbThumb = this.getVerticalScrollbarThumb();

		if (oVSbThumb) {
			if (oScrollExtension.isVerticalScrollbarRequired()) {
				oVSbThumb.style.height = this.getCalculateThumbHeight() + "px";
			} else {
				oVSbThumb.style.height = "0";
			}
		}
	};

	/**
	 * Updates the position and width of the horizontal scrollbar.
	 */
	ScrollIOSExtension.prototype.updateHorizontalScrollbar = function() {
		const oScrollExtension = this.getTable()._getScrollExtension();
		const oHSb = oScrollExtension.getHorizontalScrollbar();
		const oHSbIOS = this.getHorizontalScrollbar();

		if (!oHSb || !oHSbIOS) {
			return;
		}

		oHSbIOS.style.left = oHSb.offsetLeft + "px";
		oHSbIOS.style.width = oHSb.clientWidth + "px";
		oHSbIOS.classList.toggle("sapUiTableHidden", !oScrollExtension.isHorizontalScrollbarVisible());

		this.updateHorizontalScrollbarThumbWidth();
		this.updateHorizontalScrollbarThumbPosition();
	};

	/**
	 * Updates the position of the horizontal scroll thumb.
	 */
	ScrollIOSExtension.prototype.updateHorizontalScrollbarThumbPosition = function() {
		const oHSbThumb = this.getHorizontalScrollbarThumb();

		if (oHSbThumb) {
			oHSbThumb.style.left = this.getCalculateHorizontalThumbOffset() + "px";
		}
	};

	/**
	 * Updates the width of the horizontal scroll thumb.
	 */
	ScrollIOSExtension.prototype.updateHorizontalScrollbarThumbWidth = function() {
		const oScrollExtension = this.getTable()._getScrollExtension();
		const oHSb = oScrollExtension.getHorizontalScrollbar();
		const oHSbThumb = this.getHorizontalScrollbarThumb();

		if (oHSbThumb) {
			if (oHSb && oScrollExtension.isHorizontalScrollbarVisible() && oHSb.scrollWidth > oHSb.clientWidth) {
				oHSbThumb.style.width = this.getCalculateHorizontalThumbWidth() + "px";
			} else {
				oHSbThumb.style.width = "0";
			}
		}
	};

	/**
	 * Calculates the height of the vertical scroll thumb
	 *
	 * @returns {int} The calculated height of the vertical scroll thumb
	 */
	ScrollIOSExtension.prototype.getCalculateThumbHeight = function() {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const iVerticalScrollbarHeight = oScrollExtension.getVerticalScrollbarHeight();
		const iVerticalScrollHeight = oScrollExtension.getVerticalScrollHeight();

		const iThumbSize = TableUtils.calculateScrollThumbSize(iVerticalScrollbarHeight, iVerticalScrollbarHeight, iVerticalScrollHeight);
		return Math.round(iThumbSize);
	};

	/**
	 * Calculates the position of the vertical scroll thumb
	 *
	 * @returns {number} The calculated offset of the vertical scroll thumb
	 */
	ScrollIOSExtension.prototype.getCalculateThumbOffset = function() {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const iVerticalScrollbarHeight = oScrollExtension.getVerticalScrollbarHeight();
		const iVerticalScrollHeight = oScrollExtension.getVerticalScrollHeight();
		const oVSb = oScrollExtension.getVerticalScrollbar();
		const iVerticalScrollTop = oVSb ? oVSb.scrollTop : 0;

		const iThumbHeight = this.getCalculateThumbHeight();
		const iScrollRange = iVerticalScrollHeight - iVerticalScrollbarHeight;
		return Math.round(TableUtils.calculateScrollThumbOffset(iVerticalScrollTop, iScrollRange, iVerticalScrollbarHeight, iThumbHeight));
	};

	/**
	 * Calculates the width of the horizontal scroll thumb.
	 *
	 * @returns {number} The calculated width of the horizontal scroll thumb.
	 */
	ScrollIOSExtension.prototype.getCalculateHorizontalThumbWidth = function() {
		const oHSb = this.getTable()._getScrollExtension().getHorizontalScrollbar();
		const iHorizontalScrollbarWidth = oHSb ? oHSb.clientWidth : 0;
		const iHorizontalScrollWidth = oHSb ? oHSb.scrollWidth : 0;

		if (!iHorizontalScrollbarWidth || !iHorizontalScrollWidth) {
			return 0;
		}

		const iThumbSize = TableUtils.calculateScrollThumbSize(iHorizontalScrollbarWidth, iHorizontalScrollbarWidth, iHorizontalScrollWidth);
		return Math.min(iHorizontalScrollbarWidth, Math.round(iThumbSize));
	};

	/**
	 * Calculates the position of the horizontal scroll thumb.
	 *
	 * @returns {number} The calculated offset of the horizontal scroll thumb.
	 */
	ScrollIOSExtension.prototype.getCalculateHorizontalThumbOffset = function() {
		const oTable = this.getTable();
		const oHSb = oTable._getScrollExtension().getHorizontalScrollbar();

		if (!oHSb) {
			return 0;
		}

		const iHorizontalScrollbarWidth = oHSb.clientWidth;
		const iHorizontalScrollWidth = oHSb.scrollWidth;
		const iHorizontalScrollLeft = oTable._bRtlMode ? jQuery(oHSb).scrollLeftRTL() : oHSb.scrollLeft;
		const iThumbWidth = this.getCalculateHorizontalThumbWidth();
		const iScrollRange = iHorizontalScrollWidth - iHorizontalScrollbarWidth;

		return Math.round(TableUtils.calculateScrollThumbOffset(iHorizontalScrollLeft, iScrollRange, iHorizontalScrollbarWidth, iThumbWidth));
	};

	/**
	 * Updates the position of the vertical scroll thumb and the table position accordingly
	 *
	 * @param {TouchEvent} oEvent The event triggered
	 */
	ScrollIOSExtension.prototype.onTouchMove = function(oEvent) {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const oVSbThumb = this.getVerticalScrollbarThumb();
		const iThumbTop = oVSbThumb.getBoundingClientRect().y;
		const iThumbHeight = this.getCalculateThumbHeight();
		const iTop = oVSbThumb.offsetTop + oEvent.touches[0].pageY - iThumbTop - iThumbHeight / 2;
		const iOffset = Math.min(oScrollExtension.getVerticalScrollbarHeight() - iThumbHeight, Math.max(0, iTop));

		oEvent.preventDefault();
		oEvent.stopPropagation();
		oVSbThumb.style.top = iOffset + "px";

		this.updateDefaultScrollbarPosition(iOffset, iThumbHeight);
	};

	/**
	 * Updates the position of the horizontal scroll thumb and the table position accordingly.
	 *
	 * @param {TouchEvent} oEvent The event triggered.
	 */
	ScrollIOSExtension.prototype.onHorizontalTouchMove = function(oEvent) {
		const oHSbThumb = this.getHorizontalScrollbarThumb();
		const iThumbWidth = this.getCalculateHorizontalThumbWidth();
		const iThumbLeft = oHSbThumb.getBoundingClientRect().x;
		const iLeft = oHSbThumb.offsetLeft + oEvent.touches[0].clientX - iThumbLeft - iThumbWidth / 2;
		const iOffset = Math.min(oHSbThumb.parentElement.clientWidth - iThumbWidth, Math.max(0, iLeft));

		oEvent.preventDefault();
		oEvent.stopPropagation();
		oHSbThumb.style.left = iOffset + "px";

		this.updateDefaultHorizontalScrollbarPosition(iOffset, iThumbWidth);
	};

	/**
	 * Sets the position of the vertical scroll thumb and updates the table position accordingly
	 *
	 * @param {PointerEvent} oEvent The event triggered
	 */
	ScrollIOSExtension.prototype.onPointerDown = function(oEvent) {
		const oTable = this.getTable();
		const oScrollExtension = oTable._getScrollExtension();
		const oVSbThumb = this.getVerticalScrollbarThumb();
		const iThumbTop = oVSbThumb.getBoundingClientRect().y;
		const iThumbHeight = this.getCalculateThumbHeight();
		const iTop = oVSbThumb.offsetTop + oEvent.clientY - iThumbTop - iThumbHeight / 2;
		const iOffset = Math.min(oScrollExtension.getVerticalScrollbarHeight() - iThumbHeight, Math.max(0, iTop));

		oScrollExtension.seedLargeDataScrollBaseline();
		oEvent.preventDefault();
		oEvent.stopPropagation();

		oVSbThumb.style.top = iOffset + "px";
		this.updateDefaultScrollbarPosition(iOffset, iThumbHeight);
	};

	/**
	 * Sets the position of the horizontal scroll thumb and updates the table position accordingly.
	 *
	 * @param {PointerEvent} oEvent The event triggered.
	 */
	ScrollIOSExtension.prototype.onHorizontalPointerDown = function(oEvent) {
		const oHSbThumb = this.getHorizontalScrollbarThumb();
		const iThumbWidth = this.getCalculateHorizontalThumbWidth();
		const iThumbLeft = oHSbThumb.getBoundingClientRect().x;
		const iLeft = oHSbThumb.offsetLeft + oEvent.clientX - iThumbLeft - iThumbWidth / 2;
		const iOffset = Math.min(oHSbThumb.parentElement.clientWidth - iThumbWidth, Math.max(0, iLeft));

		oEvent.preventDefault();
		oEvent.stopPropagation();

		oHSbThumb.style.left = iOffset + "px";
		this.updateDefaultHorizontalScrollbarPosition(iOffset, iThumbWidth);
	};

	/**
	 * Updates the scroll position of the default scrollbar
	 *
	 * @param {number} iOffset The position of the scroll thumb
	 * @param {number} iThumbHeight The height of the scroll thumb
	 */
	ScrollIOSExtension.prototype.updateDefaultScrollbarPosition = function(iOffset, iThumbHeight) {
		const oTable = this.getTable();
		if (!oTable) {
			return;
		}

		const oScrollExtension = oTable._getScrollExtension();
		const iScrollbarHeight = oScrollExtension.getVerticalScrollbarHeight();

		oScrollExtension._bIOSThumbDrag = true;
		if (iOffset + iThumbHeight >= iScrollbarHeight) {
			oScrollExtension.scrollVerticallyMax(true);
		} else {
			const iScrollTop = iOffset * oScrollExtension.getVerticalScrollHeight() / iScrollbarHeight;

			const oVSb = oScrollExtension.getVerticalScrollbar();
			oVSb.scrollTop = iScrollTop;
		}
	};

	/**
	 * Updates the scroll position of the default horizontal scrollbar.
	 *
	 * @param {number} iOffset The position of the scroll thumb.
	 * @param {number} iThumbWidth The width of the scroll thumb.
	 */
	ScrollIOSExtension.prototype.updateDefaultHorizontalScrollbarPosition = function(iOffset, iThumbWidth) {
		const oTable = this.getTable();
		const oHSb = oTable._getScrollExtension().getHorizontalScrollbar();
		const iHorizontalScrollbarWidth = oHSb.clientWidth;
		const iHorizontalScrollRange = oHSb.scrollWidth - iHorizontalScrollbarWidth;
		const iThumbRange = iHorizontalScrollbarWidth - iThumbWidth;
		const iScrollLeft = iThumbRange > 0 ? iOffset * iHorizontalScrollRange / iThumbRange : 0;

		if (oTable._bRtlMode) {
			jQuery(oHSb).scrollLeftRTL(iScrollLeft);
		} else {
			oHSb.scrollLeft = iScrollLeft;
		}
	};

	return ScrollIOSExtension;
});

/**
 * Gets the scroll extension.
 *
 * @name sap.ui.table.Table#_getScrollIOSExtension
 * @function
 * @returns {sap.ui.table.extensions.ScrollingIOS} The scroll extension.
 * @private
 */