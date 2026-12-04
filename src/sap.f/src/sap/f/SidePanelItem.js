/*!
 * ${copyright}
 */

// Provides control sap.f.SidePanelItem.
sap.ui.define([
	"sap/ui/core/Item",
	"sap/ui/core/Lib",
	"sap/m/library",
	"sap/m/BadgeEnabler"
], function(
	Item,
	Library,
	mobileLibrary,
	BadgeEnabler
) {
	"use strict";

	// shortcut for sap.m.BadgeState
	const BadgeState = mobileLibrary.BadgeState;
	// shortcut for sap.m.BadgeStyle
	const BadgeStyle = mobileLibrary.BadgeStyle;

	// Resource Bundle
	const oResourceBundle = Library.getResourceBundleFor("sap.f");

	/**
	 * The time between item selection and the badge auto-hide event.
	 *
	 * @constant {int}
	 * @private
	 */
	const BADGE_AUTOHIDE_DELAY = 3000;

	/**
	 * The maximum badge value rendered as is. Greater values are rendered as "9+".
	 *
	 * @constant {int}
	 * @private
	 */
	const BADGE_MAX_VALUE = 99;

	/**
	 * Constructor for a new <code>SidePanelItem</code>.
	 *
	 * @param {string} [sId] ID for the new control, generated automatically if no ID is given
	 * @param {object} [mSettings] Initial settings for the new control
	 *
	 * @class
	 *
	 * <h3>Overview</h3>
	 *
	 * Represents an action item in the <code>items</code> aggregation of a {@link sap.f.SidePanel}.
	 * Use the <code>icon</code> and inherited <code>text</code> properties to identify the action.
	 *
	 * The optional inherited <code>tooltip</code> property sets a custom tooltip shown over the item,
	 * overriding the default tooltip (which mirrors the item text).
	 *
	 * The side panel displays the item in its action bar or overflow menu, depending on the available space.
	 * The inherited <code>enabled</code> property determines whether the item can be selected.
	 *
	 * Selecting an item opens its <code>content</code> aggregation in the side content area.
	 * Selecting another item switches the displayed content; selecting the currently selected item again
	 * collapses the side content. The optional <code>title</code> aggregation defines the side content header
	 * title for this item. If no item title is set, the parent side panel's title is used.
	 *
	 * <h3>Badges</h3>
	 *
	 * Add a {@link sap.m.BadgeCustomData} element to the item's <code>customData</code> aggregation
	 * to display a badge. The following properties control its appearance and behavior:
	 * <ul>
	 * <li><code>value</code>: An empty value displays an attention dot only. A non-empty value displays
	 * the attention dot together with the value text. In the action bar, numeric values greater than 99
	 * are displayed as "9+"; the stored badge value remains unchanged.</li>
	 * <li><code>visible</code>: Determines whether the attention dot is shown. The default is <code>true</code>.
	 * Setting it to <code>false</code> hides only the attention dot; a non-empty value text remains visible.
	 * To remove the badge entirely, set <code>visible</code> to <code>false</code> and <code>value</code>
	 * to an empty string, or remove the badge custom data.</li>
	 * <li><code>animation</code>: Sets the {@link sap.m.BadgeAnimationType}. In the action bar,
	 * <code>Full</code> (the default) independently animates attention dot visibility and value
	 * appearance, updates, and disappearance;
	 * <code>Update</code> animates value updates only; and <code>None</code> disables badge animation.
	 * The overflow menu's attention dot also animates hiding in <code>Full</code> mode.
	 * Animations are subject to the global animation setting.</li>
	 * </ul>
	 *
	 * Selecting an item hides its attention dot after three seconds, in both the action bar and the
	 * overflow menu. The value text remains visible, and the badge's <code>value</code> and
	 * <code>visible</code> properties are not changed. Selection does not replay the appearance animation.
	 *
	 * Items in the overflow menu display non-empty badge values in parentheses alongside the attention dot.
	 * The overflow action itself displays an aggregated attention dot while at least one overflow item
	 * has a visible attention dot.
	 *
	 * @extends sap.ui.core.Item
	 * @implements sap.m.IBadge
	 *
	 * @author SAP SE
	 * @version ${version}
	 *
	 * @constructor
	 * @public
	 * @since 1.107
	 * @alias sap.f.SidePanelItem
	 * @ui5-metamodel This control/element also will be described in the UI5 (legacy) designtime metamodel
	 */
	 var SidePanelItem = Item.extend("sap.f.SidePanelItem", {
		metadata: {
			library: "sap.f",
			interfaces: [
				"sap.m.IBadge"
			],
			properties: {
				/**
				* Specifies the icon for the item.
				*/
				icon: { type: "sap.ui.core.URI", group: "Misc", defaultValue: '' }
			},
			defaultAggregation: "content",
			aggregations: {
				/**
				 * The title of the action item. If not set, the title of the parent side panel will be used.
				 *
				 * @since 1.146
				 */
				title: {type: "sap.m.Title", multiple: false},
				/**
				 * The list of controls for side content of the action item.
				 */
				content: { type: "sap.ui.core.Control", multiple: true }
			}
		}
	});

	BadgeEnabler.call(SidePanelItem.prototype);

	const fnUpdateBadgeAnimation = SidePanelItem.prototype.updateBadgeAnimation;
	const fnUpdateBadgeValue = SidePanelItem.prototype.updateBadgeValue;
	const fnUpdateBadgeVisibility = SidePanelItem.prototype.updateBadgeVisibility;
	const fnRenderBadge = SidePanelItem.prototype._renderBadge;

	SidePanelItem.prototype.init = function() {
		this.initBadgeEnablement({
			style: BadgeStyle.Attention,
			position: "topRight",
			selector: {
				selector: ".sapFSPItemBadgeHolder"
			}
		});
	};

	SidePanelItem.prototype.exit = function() {
		if (this._iHideBadgeTimeout) {
			clearTimeout(this._iHideBadgeTimeout);
			this._iHideBadgeTimeout = null;
		}
	};

	/**
	 * Re-attaches the badge without replaying animations on unrelated re-renders.
	 *
	 * @private
	 */
	SidePanelItem.prototype._renderBadge = function() {
		this._bSuppressBadgeAnimation = !!this._bBadgeRendered;
		fnRenderBadge.call(this);
		this._syncBadge();
		this._bSuppressBadgeAnimation = false;
		this._bBadgeRendered = true;
	};

	/**
	 * Shows or hides the attention dot. A badge with a value stays displayed without the dot.
	 *
	 * @returns {this} Reference to <code>this</code> for method chaining
	 * @private
	 */
	SidePanelItem.prototype.updateBadgeVisibility = function() {
		this._syncBadge();
		return this;
	};

	/**
	 * Updates the badge value, including the value of a badge displayed without the attention dot.
	 *
	 * @param {string} sValue The badge value
	 * @private
	 */
	SidePanelItem.prototype.updateBadgeValue = function(sValue) {
		const oBadgeDomRef = this._getBadgeDomRef();

		if (this.getBadgeCustomData().getVisible()) {
			fnUpdateBadgeValue.call(this, sValue);
		} else if (sValue && this._isBadgeShown()) {
			const sFormattedValue = this.badgeValueFormatter(sValue);

			oBadgeDomRef.setAttribute("data-badge", sFormattedValue);
			this.onBadgeUpdate(sFormattedValue, BadgeState.Updated, oBadgeDomRef.id);
		} else {
			this._syncBadge();
		}
	};

	/**
	 * Displays the badge while its attention dot is visible or it has a value, and removes it otherwise.
	 *
	 * @private
	 */
	SidePanelItem.prototype._syncBadge = function() {
		const oBadge = this.getBadgeCustomData(),
			bDisplayed = !!oBadge && (oBadge.getVisible() || !!oBadge.getValue());

		if (bDisplayed === this._isBadgeShown()) {
			this._updateBadgeDot();
		} else {
			fnUpdateBadgeVisibility.call(this, bDisplayed);
		}
	};

	/**
	 * Returns the badge DOM element, including one that is being removed.
	 *
	 * @returns {HTMLElement|null} The badge DOM element
	 * @private
	 */
	SidePanelItem.prototype._getBadgeDomRef = function() {
		return document.getElementById(`${this.getId()}-sapMBadge`);
	};

	/**
	 * Returns whether the badge is currently displayed.
	 *
	 * @returns {boolean} Whether the badge is displayed
	 * @private
	 */
	SidePanelItem.prototype._isBadgeShown = function() {
		return !!this._isBadgeAttached && !!this._getBadgeDomRef();
	};

	/**
	 * Applies the attention dot state to the displayed badge and animates the change.
	 *
	 * @private
	 */
	SidePanelItem.prototype._updateBadgeDot = function() {
		const oBadgeDomRef = this._getBadgeDomRef(),
			bHidden = this._isBadgeDotHidden();

		if (this._isBadgeShown() && oBadgeDomRef.classList.contains("sapFSPBadgeDotHidden") !== bHidden) {
			oBadgeDomRef.classList.toggle("sapFSPBadgeDotHidden", bHidden);
			this._animateBadgeDot(!bHidden);
			this._fireBadgeUpdate();
		}
	};

	/**
	 * Animates the attention dot's visibility change.
	 *
	 * @param {boolean} bShow Whether the dot is being shown
	 * @private
	 */
	SidePanelItem.prototype._animateBadgeDot = function(bShow) {
		const oBadgeDomRef = this._getBadgeDomRef();
		if (!oBadgeDomRef || this._bSuppressBadgeAnimation) {
			return;
		}

		oBadgeDomRef.classList.remove("sapFSPBadgeDotAdd", "sapFSPBadgeDotRemove");
		oBadgeDomRef.getBoundingClientRect();
		oBadgeDomRef.classList.add(bShow ? "sapFSPBadgeDotAdd" : "sapFSPBadgeDotRemove");
	};

	/**
	 * Animates value appearance, updates or disappearance.
	 *
	 * @param {boolean} bShow Whether the value is being shown
	 * @private
	 */
	SidePanelItem.prototype._animateBadgeValue = function(bShow) {
		const oBadgeDomRef = this._getBadgeDomRef();
		if (!oBadgeDomRef || this._bSuppressBadgeAnimation) {
			return;
		}

		let sAnimationClass = "sapFSPBadgeValueRemove";
		if (bShow) {
			sAnimationClass = this._sRenderedBadgeValue ? "sapFSPBadgeValueUpdate" : "sapFSPBadgeValueAdd";
		} else {
			oBadgeDomRef.setAttribute("data-badge-removing", this._sRenderedBadgeValue || "");
		}

		oBadgeDomRef.classList.remove("sapFSPBadgeValueAdd", "sapFSPBadgeValueUpdate", "sapFSPBadgeValueRemove");
		oBadgeDomRef.getBoundingClientRect(); // Restart even consecutive updates of the same part.
		oBadgeDomRef.classList.add(sAnimationClass);
	};

	/**
	 * Updates the badge animation type and notifies the parent side panel to synchronize
	 * the corresponding overflow menu item's badge animation.
	 *
	 * @param {sap.m.BadgeAnimationType} sAnimationType The badge animation type
	 * @private
	 */
	SidePanelItem.prototype.updateBadgeAnimation = function(sAnimationType) {
		fnUpdateBadgeAnimation.call(this, sAnimationType);
		this._fireBadgeUpdate();
	};

	/**
	 * Handles the badge visualization update by maintaining the accessibility relation between the
	 * item and its badge and by keeping the overflow item's aggregated badge in sync.
	 *
	 * @param {string} sValue The badge value
	 * @param {sap.m.BadgeState} sState The badge state
	 * @param {string} sBadgeId The badge DOM element ID
	 * @private
	 */
	SidePanelItem.prototype.onBadgeUpdate = function(sValue, sState, sBadgeId) {
		const oDomRef = this.getDomRef();
		let sAriaLabelledBy;

		if (oDomRef) {
			sAriaLabelledBy = oDomRef.getAttribute("aria-labelledby") || "";

			switch (sState) {
				case BadgeState.Appear:
					sAriaLabelledBy = `${sBadgeId} ${sAriaLabelledBy}`.trim();
					break;
				case BadgeState.Disappear:
					sAriaLabelledBy = sAriaLabelledBy.replace(sBadgeId, "").trim();
					break;
			}

			oDomRef.setAttribute("aria-labelledby", sAriaLabelledBy);
		}

		if (sState === BadgeState.Appear) {
			const bDotHidden = this._isBadgeDotHidden();

			this._sRenderedBadgeValue = "";
			this._getBadgeDomRef()?.classList.toggle("sapFSPBadgeDotHidden", bDotHidden);
			if (!bDotHidden) {
				this._animateBadgeDot(true);
			}
			if (sValue) {
				this._animateBadgeValue(true);
			}
		} else if (sState === BadgeState.Updated) {
			this._animateBadgeValue(!!sValue);
		} else if (sState === BadgeState.Disappear) {
			if (!this._getBadgeDomRef()?.classList.contains("sapFSPBadgeDotHidden")) {
				this._animateBadgeDot(false);
			}
			if (this._sRenderedBadgeValue) {
				this._animateBadgeValue(false);
			}
			this._bBadgeDotHidden = false;
		}
		this._sRenderedBadgeValue = sValue;

		this._fireBadgeUpdate();
	};

	/**
	 * Formats the badge value for rendering. Only two characters fit in the badge,
	 * so numeric values greater than 99 are rendered as "9+". The badge value itself is not modified.
	 *
	 * @param {string} sValue The badge value
	 * @returns {string} The value to be rendered
	 * @private
	 */
	SidePanelItem.prototype.badgeValueFormatter = function(sValue) {
		if (/^\s*\d+\s*$/.test(sValue) && parseInt(sValue) > BADGE_MAX_VALUE) {
			return "9+";
		}

		return sValue;
	};

	/**
	 * Returns the badge accessibility text, read out by screen readers.
	 *
	 * @returns {string} The badge accessibility text
	 * @private
	 */
	SidePanelItem.prototype.getAriaLabelBadgeText = function() {
		return oResourceBundle.getText("SIDEPANELITEM_BADGE");
	};

	/**
	 * Starts the timeout after which the item's badge dot is hidden.
	 *
	 * @private
	 */
	SidePanelItem.prototype._startBadgeHiding = function() {
		if (this._iHideBadgeTimeout) {
			return;
		}

		this._iHideBadgeTimeout = setTimeout(this._hideBadge.bind(this), BADGE_AUTOHIDE_DELAY);
	};

	/**
	 * Hides the item's badge dot.
	 *
	 * @private
	 */
	SidePanelItem.prototype._hideBadge = function() {
		this._iHideBadgeTimeout = null;

		if (!this.getBadgeCustomData()) {
			return;
		}

		this._setBadgeDotHidden(true);
	};

	/**
	 * Shows the badge dot if it has been auto-hidden.
	 *
	 * @private
	 */
	SidePanelItem.prototype._showBadgeDot = function() {
		this._setBadgeDotHidden(false);
	};

	/**
	 * Sets whether the badge dot is auto-hidden while preserving the badge value text.
	 *
	 * @param {boolean} bHidden Whether the dot should be hidden
	 * @private
	 */
	SidePanelItem.prototype._setBadgeDotHidden = function(bHidden) {
		this._bBadgeDotHidden = bHidden;
		this._updateBadgeDot();
	};

	/**
	 * Returns whether the badge dot is hidden, either by the badge's <code>visible</code> property
	 * or by the auto-hide after selection.
	 *
	 * @returns {boolean} Whether the badge dot is hidden
	 * @private
	 */
	SidePanelItem.prototype._isBadgeDotHidden = function() {
		return !!this._bBadgeDotHidden || !this.getBadgeCustomData()?.getVisible();
	};

	/**
	 * Fires the private <code>_badgeUpdate</code> event to notify listeners (for example, the parent
	 * <code>sap.f.SidePanel</code>) that the badge state changed.
	 *
	 * @private
	 */
	SidePanelItem.prototype._fireBadgeUpdate = function() {
		this.fireEvent("_badgeUpdate");
	};

	return SidePanelItem;
});