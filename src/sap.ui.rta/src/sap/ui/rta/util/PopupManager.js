/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/restricted/_curry",
	"sap/m/InstanceManager",
	"sap/ui/base/ManagedObject",
	"sap/ui/core/Component",
	"sap/ui/core/StaticArea",
	"sap/ui/core/Popup",
	"sap/ui/dt/Overlay",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/ZIndexConstants",
	"sap/ui/fl/Utils"
], function(
	_curry,
	InstanceManager,
	ManagedObject,
	Component,
	StaticArea,
	Popup,
	Overlay,
	OverlayRegistry,
	ZIndexConstants,
	FlUtils
) {
	"use strict";

	const FOCUS_EVENT_NAMES = {
		add: "_activateFocusHandle",
		remove: "_deactivateFocusHandle"
	};

	/**
	 * Constructor for a new sap.ui.rta.util.PopupManager
	 * @extends sap.ui.base.ManagedObject
	 * @author SAP SE
	 * @version ${version}
	 * @constructor
	 * @private
	 * @since 1.48
	 * @alias sap.ui.rta.util.PopupManager
	 */
	const PopupManager = ManagedObject.extend("sap.ui.rta.util.PopupManager", {
		metadata: {
			properties: {
				rta: "any"
			},
			associations: {
				/**
				 * To set the associated controls as an autoCloseArea for all Popover/Dialog open in RTA mode.
				 * Needs to be filled before the popup is open.
				 */
				autoCloseAreas: { type: "sap.ui.core.Control", multiple: true, singularName: "autoCloseArea" }
			},
			events: {
				open: {
					parameters: {
						oControl: { type: "sap.ui.core.Control" }
					}
				},
				close: {
					parameters: {
						oControl: { type: "sap.ui.core.Control" }
					}
				}
			},
			library: "sap.ui.rta"
		}
	});

	/**
	 * @private
	 */
	PopupManager.prototype.init = function() {
		this._aPopupFilters = [this._isSupportedPopup.bind(this), this._isPopupAdaptable.bind(this)];
		this._bWithinAreaOverridden = false;
	};

	/**
	 * Checks if popups are open on the screen
	 * Overrides the AddDialogInstance/AddPopoverInstance and RemoveDialogInstance/RemovePopoverInstance methods for Instance Manager
	 * for dynamic overlay creation of popups.
	 *
	 * @private
	 */
	PopupManager.prototype._overrideInstanceFunctions = function() {
		// check open popups and create overlays while starting RTA
		this._applyPopupAttributes({
			method: this._createPopupOverlays,
			bringToTop: true
		});

		// override InstanceManager.AddDialogInstance() and InstanceManager.AddPopoverInstance()
		this._overrideAddPopupInstance();

		// override InstanceManager.RemoveDialogInstance()  and InstanceManager.RemovePopoverInstance()
		this._overrideRemovePopupInstance();
	};

	/**
	 * Retrieves all open popups which are supported.
	 * Thereafter the result is categorized into adaptable dialogs, adaptable popovers and all supported popup controls.
	 *
	 * @returns {object} Categorized object of supported popups
	 * @public
	 */
	PopupManager.prototype.getCategorizedOpenPopups = function() {
		// check if dialogs are already open when RTA is started
		const aOpenDialogs = InstanceManager.getOpenDialogs();
		// separate adaptable dialogs from all supported dialogs
		const oCategorizedDialogs = this._getValidatedPopups(aOpenDialogs);

		// check if popovers are already open when RTA is started
		const aOpenPopovers = InstanceManager.getOpenPopovers();
		// separate adaptable popovers from all supported popovers
		const oCategorizedPopovers = this._getValidatedPopups(aOpenPopovers);

		const oOpenPopups = {
			aDialogs: oCategorizedDialogs.relevant,
			aPopovers: oCategorizedPopovers.relevant,
			aAllSupportedPopups: oCategorizedDialogs.allSupported.concat(oCategorizedPopovers.allSupported)
		};
		return oOpenPopups;
	};

	/**
	 * Filters the passed array and returns an object containing list of adaptable popups and all supported
	 * popup controls (also includes non-adaptable popups).
	 *
	 * @param {sap.ui.core.Popup[]} aOpenPopups Specifies open popups
	 * @returns {object} Returns an object containing all adaptation relevant popups and all supported popup controls
	 * @private
	 */
	PopupManager.prototype._getValidatedPopups = function(aOpenPopups) {
		const aAllSupportedPopups = [];
		aOpenPopups = aOpenPopups.filter(function(oPopupElement) {
			if (this._isPopupAdaptable(oPopupElement)) {
				aAllSupportedPopups.push(oPopupElement);
				return true;
			} else if (oPopupElement.isA("sap.m.Dialog")) {
				// all modal type popups are supported for which modal property is later turned true, when in Adaptation mode
				aAllSupportedPopups.push(oPopupElement);
			}
			return undefined;
		}.bind(this));

		return {
			relevant: aOpenPopups,
			allSupported: aAllSupportedPopups
		};
	};

	/**
	 * Check if app component is inside a popup
	 *
	 * @param {sap.ui.core.Control} oPopup popup element
	 * @returns {boolean} indicating if component is inside a popup
	 * @private
	 */
	PopupManager.prototype._isComponentInsidePopup = function(oPopup) {
		// check if root RTA component is directly inside a popupElement
		return Array.isArray(oPopup.getContent())
			? oPopup.getContent().some(
				function(oContent) {
					if (oContent.isA("sap.ui.core.ComponentContainer")) {
						return this.oRtaRootAppComponent === FlUtils.getAppComponentForControl(
							Component.getComponentById(oContent.getComponent())
						);
					}
					return undefined;
				}.bind(this))
			: false;
	};

	/**
	 * Check if the passed control is a supported popup
	 *
	 * @param {sap.ui.core.Control} oPopup popup element
	 * @returns {boolean} indicating if this type of popup element is supported
	 * @private
	 */
	PopupManager.prototype._isSupportedPopup = function(oPopup) {
		// sap.m.Menu renders via sap.m.ResponsivePopover, whose inner _oControl is a sap.m.Popover.
		// That inner Popover registers with InstanceManager directly; exclude it to avoid
		// spurious backdrop toggling when the context menu opens/closes.
		if (oPopup.isA("sap.m.Popover") && oPopup.getParent()?.isA("sap.m.ResponsivePopover")) {
			return false;
		}
		return (oPopup.isA("sap.m.Dialog") || oPopup.isA("sap.m.Popover"));
	};

	/**
	 * Checks if there are any open popups on the screen
	 * @returns {boolean} <code>true</code> if there are open popups
	 * @public
	 */
	PopupManager.prototype.hasOpenPopups = function() {
		const oRelevantPopups = this.getCategorizedOpenPopups();
		return (
			oRelevantPopups.aDialogs.length > 0 ||
			oRelevantPopups.aPopovers.length > 0 ||
			oRelevantPopups.aAllSupportedPopups.length > 0
		);
	};

	/**
	 * Gets all currently open adaptable popup elements (dialogs and popovers)
	 * @returns {sap.ui.core.Control[]} Array of open popup elements
	 * @public
	 */
	PopupManager.prototype.getOpenPopupElements = function() {
		const oRelevantPopups = this.getCategorizedOpenPopups();
		return [...oRelevantPopups.aDialogs, ...oRelevantPopups.aPopovers];
	};

	/**
	 * Overrides the setter function of property rta for dynamic overlay creation
	 *
	 * @param {sap.ui.rta.RuntimeAuthoring} oRta RuntimeAuthoring object
	 * @public
	 */
	PopupManager.prototype.setRta = function(oRta) {
		if (oRta && oRta._oDesignTime) {
			this.setProperty("rta", oRta);
			const oRootControl = oRta.getRootControlInstance();
			this.oRtaRootAppComponent = FlUtils.getAppComponentForControl(oRootControl);
			// listener for RTA mode change
			oRta.attachModeChanged(this._onModeChange, this);
			oRta.attachStop(this._restoreWithinArea, this);
			oRta._oDesignTime.attachSynced(this._updateRootOverlayVisibility, this);
			this._overrideInstanceFunctions();
		}
	};

	/**
	 * Keeps background roots out of the focus order while an adaptable popup is open.
	 * @private
	 */
	PopupManager.prototype._updateRootOverlayVisibility = function() {
		const oDesignTime = this.getRta()?._oDesignTime;
		if (!oDesignTime) {
			return;
		}
		const aRootElements = oDesignTime.getRootElements();
		const aOpenPopups = this.getOpenPopupElements();
		// Popup roots are added after opening, so the last remaining popup root is the active one.
		const oActivePopup = aRootElements.filter((oRootElement) => aOpenPopups.includes(oRootElement)).pop();
		const bEnabled = oDesignTime.getEnabled();
		aRootElements.forEach((oRootElement) => {
			const oOverlay = OverlayRegistry.getOverlay(oRootElement);
			const bVisible = bEnabled && (!oActivePopup || oRootElement === oActivePopup);
			if (oOverlay && oOverlay.getVisible() !== bVisible) {
				oOverlay.setVisible(bVisible);
				oOverlay.fireApplyStylesRequired();
			}
		});
	};

	/**
	 * Restores the host's popup boundary after leaving navigation mode or stopping RTA.
	 * @private
	 */
	PopupManager.prototype._restoreWithinArea = function() {
		if (this._bWithinAreaOverridden) {
			Popup.setWithinArea(this._vOriginalWithinArea);
			this._bWithinAreaOverridden = false;
			delete this._vOriginalWithinArea;
		}
	};

	/**
	 * Attached to RTA mode change
	 * @param  {sap.ui.base.Event} oEvent The Event triggered by the mode change
	 */
	PopupManager.prototype._onModeChange = function(oEvent) {
		const sNewMode = oEvent.getParameters().mode;
		// Ensure that the toolbar is visible in navigation mode
		// the Element passed to the Popup.setWithinArea should have the size
		// of the screen below the toolbar
		if (sNewMode === "navigation") {
			if (!this._bWithinAreaOverridden) {
				this._vOriginalWithinArea = Popup.getWithinArea();
				this._bWithinAreaOverridden = true;
			}
			const oRootElement = this.getRta().getRootControlInstance();
			Popup.setWithinArea(oRootElement.getRootControl?.() ? oRootElement.getRootControl() : oRootElement);
		} else {
			this._restoreWithinArea();
		}
		const fnApplyFocus = function(sMode, oPopover) {
			if (sMode === "navigation") {
				// add focus handlers
				oPopover.oPopup[this._getFocusEventName("add")]();
			} else {
				// remove focus handler
				oPopover.oPopup[this._getFocusEventName("remove")]();
			}
		};

		if (sNewMode === "navigation") {
			this._applyPatchesToOpenPopups(_curry(fnApplyFocus)(sNewMode));
		} else {
			this._removePatchesToOpenPopups(_curry(fnApplyFocus)(sNewMode));
		}
		this._updateRootOverlayVisibility();

		// Update backdrop overlay state based on new mode and current popup state
		this._updateAppBackdropOverlay(sNewMode);
	};

	/**
	 * Apply focus events to all open popups and set focus on the first.
	 * @param {function} fnEvent - Function to apply to open popups
	 * @private
	 */
	PopupManager.prototype._applyPatchesToOpenPopups = function(fnEvent) {
		this._applyPopupAttributes({
			method: fnEvent,
			focus: true
		});
	};

	/**
	 * Remove focus events from all open popups.
	 * @param {function} fnEvent - Function to apply to open popups
	 * @private
	 */
	PopupManager.prototype._removePatchesToOpenPopups = function(fnEvent) {
		this._applyPopupAttributes({
			method: fnEvent
		});
	};

	/**
	 * Return the popup focus event name.
	 *
	 * @param {string} sOperation Operation name
	 * @returns {string} focus event name
	 * @private
	 */
	PopupManager.prototype._getFocusEventName = function(sOperation) {
		return FOCUS_EVENT_NAMES[sOperation];
	};

	/**
	 * Overrides the AddDialogInstance/AddPopoverInstance for Instance Manager for dynamic overlay creation.
	 *
	 * @private
	 */
	PopupManager.prototype._overrideAddPopupInstance = function() {
		// Dialog
		this._fnOriginalAddDialogInstance = InstanceManager.addDialogInstance;
		InstanceManager.addDialogInstance = this._overrideAddFunctions(this._fnOriginalAddDialogInstance);

		// Popover
		this._fnOriginalAddPopoverInstance = InstanceManager.addPopoverInstance;
		InstanceManager.addPopoverInstance = this._overrideAddFunctions(this._fnOriginalAddPopoverInstance);
	};

	/**
	 * Returns overridden function for AddDialogInstance/AddPopoverInstance of Instance Manager.
	 *
	 * @param {function} fnOriginalFunction original InstanceManager function
	 * @returns {function} overridden function
	 * @private
	 */
	PopupManager.prototype._overrideAddFunctions = function(fnOriginalFunction) {
		return function(...aArgs) {
			const [oPopupElement] = aArgs;
			const vOriginalReturn = fnOriginalFunction.apply(InstanceManager, aArgs);
			if (this._isSupportedPopup(oPopupElement)) {
				if (this._isPopupAdaptable(oPopupElement)
					&& this.getRta()._oDesignTime) {
					oPopupElement.attachEventOnce("afterOpen", this._createPopupOverlays, this);
					// PopupManager internal method
					oPopupElement.attachEventOnce("afterOpen", this.fireOpen, this);
				}
				oPopupElement.attachEventOnce("afterOpen", () => this._updateAppBackdropOverlay(), this);
			}
			return vOriginalReturn;
		}.bind(this);
	};

	PopupManager.prototype._applyPopupAttributes = function(mPropertyBag) {
		// check if popups are open
		const oRelevantPopups = this.getCategorizedOpenPopups();

		["aDialogs", "aPopovers"].forEach(function(sKey) {
			if (oRelevantPopups[sKey].length > 0) {
				// set focus
				if (mPropertyBag.focus) {
					if (oRelevantPopups[sKey][0].oPopup.oContent) {
						oRelevantPopups[sKey][0].oPopup.oContent.focus();
					}
				}

				oRelevantPopups[sKey].forEach(function(oPopupElement) {
					// call passed method for all relevant popups
					mPropertyBag.method.call(this, oPopupElement);
				}.bind(this));
			}
		}.bind(this));
	};

	/**
	 * Modifies browser events for passed popup element
	 *
	 * @param {sap.ui.core.Control} oPopupElement popup element for which browser events have to be modified
	 * @private
	 */
	PopupManager.prototype._applyPopupPatch = function(oPopupElement) {
		const oOverlayContainer = Overlay.getOverlayContainer();
		const { oPopup } = oPopupElement;
		const aAutoCloseAreas = [
			oPopup.oContent.getDomRef(),
			oOverlayContainer
		].concat(
			this.getAutoCloseAreas()
		);

		if (this.getRta().getShowToolbars()) {
			const oRtaToolbar = this.getRta().getToolbar();
			const bVisible = !!oRtaToolbar.getVisible();
			// Check if  RTA is not started -> toolbar is not visible
			if (!bVisible) {
				this.getRta().attachEventOnce("start", function() {
					aAutoCloseAreas.push(oRtaToolbar.getDomRef());
				});
			} else {
				aAutoCloseAreas.push(oRtaToolbar.getDomRef());
			}
		}
		// If clicked from toolbar or popup - autoClose is disabled
		oPopup.setExtraContent(aAutoCloseAreas);

		// cases when onAfterRendering is called after this function - app inside popup
		this.fnOriginalPopupOnAfterRendering ||= oPopup.onAfterRendering;
		oPopup.onAfterRendering = function(...aArgs) {
			const vOriginalReturn = this.fnOriginalPopupOnAfterRendering.apply(oPopup, aArgs);
			oPopup[this._getFocusEventName("remove")]();
			return vOriginalReturn;
		}.bind(this);

		// only remove focus event when in adaptation mode
		if (this.getRta().getMode() === "adaptation") {
			oPopup[this._getFocusEventName("remove")]();
		}
	};

	/**
	 * Overrides the RemoveDialogInstance/RemovePopoverInstance methods for Instance Manager for dynamic overlay creation
	 *
	 * @private
	 */
	PopupManager.prototype._overrideRemovePopupInstance = function() {
		// Dialog
		this._fnOriginalRemoveDialogInstance = InstanceManager.removeDialogInstance;
		InstanceManager.removeDialogInstance = this._overrideRemoveFunctions(this._fnOriginalRemoveDialogInstance);

		// Popover
		this._fnOriginalRemovePopoverInstance = InstanceManager.removePopoverInstance;
		InstanceManager.removePopoverInstance = this._overrideRemoveFunctions(this._fnOriginalRemovePopoverInstance);
	};

	/**
	 * Returns overridden function for RemoveDialogInstance/RemovePopoverInstance of Instance Manager
	 *
	 * @param {function} fnOriginalFunction original InstanceManager function
	 * @returns {function} overridden function
	 * @private
	 */
	PopupManager.prototype._overrideRemoveFunctions = function(fnOriginalFunction) {
		return function(...aArgs) {
			const [oPopupElement] = aArgs;
			const vOriginalReturn = fnOriginalFunction.apply(InstanceManager, aArgs);
			if (this._isSupportedPopup(oPopupElement)) {
				if (this._isPopupAdaptable(oPopupElement)
					&& this.getRta()._oDesignTime) {
					this.getRta()._oDesignTime.removeRootElement(oPopupElement);
				}
				this._updateRootOverlayVisibility();
				// PopupManager internal method
				this.fireClose(oPopupElement);

				this._updateAppBackdropOverlay();
			}
			return vOriginalReturn;
		}.bind(this);
	};

	/**
	 * Create popup overlays
	 *
	 * @param {object} oEvent Browser Event or sap.ui.core.Control object
	 * @private
	 */
	PopupManager.prototype._createPopupOverlays = function(oEvent) {
		if (!oEvent) {
			return;
		}
		const oPopupElement = oEvent.isA("sap.ui.base.Event") ? oEvent.getSource() : oEvent;

		// when application is opened in a popup, rootElement should not be added more than once
		if (
			this.getRta()._oDesignTime.getRootElements().indexOf(oPopupElement.getId()) === -1
			&& !this._isComponentInsidePopup(oPopupElement)
		) {
			this.getRta()._oDesignTime.addRootElement(oPopupElement);
		}

		// detach for persistent popups with same id
		oPopupElement.detachAfterOpen(this._createPopupOverlays, this);

		this._applyPopupPatch(oPopupElement);
	};

	/**
	 * Restores the Instance Manager AddDialogInstance/AddPopoverInstance, RemoveDialogInstance/RemovePopoverInstance
	 * methods and default blur event for popups
	 *
	 * @private
	 */
	PopupManager.prototype._restoreInstanceFunctions = function() {
		// Dialog
		if (this._fnOriginalAddDialogInstance) {
			InstanceManager.addDialogInstance = this._fnOriginalAddDialogInstance;
		}
		if (this._fnOriginalRemoveDialogInstance) {
			InstanceManager.removeDialogInstance = this._fnOriginalRemoveDialogInstance;
		}

		// Popover
		if (this._fnOriginalAddPopoverInstance) {
			InstanceManager.addPopoverInstance = this._fnOriginalAddPopoverInstance;
		}
		if (this._fnOriginalRemovePopoverInstance) {
			InstanceManager.removePopoverInstance = this._fnOriginalRemovePopoverInstance;
		}

		this._applyPatchesToOpenPopups(this._removePopupPatch);
	};

	/**
	 * Restore default popup settings and give focus.
	 * @param {sap.ui.core.Control} oPopupElement Popup element to remove custom browser events and add default browser events
	 *
	 * @private
	 */
	PopupManager.prototype._removePopupPatch = function(oPopupElement) {
		const { oPopup } = oPopupElement;
		oPopup[this._getFocusEventName("add")]();
		if (this.fnOriginalPopupOnAfterRendering) {
			oPopup.onAfterRendering = this.fnOriginalPopupOnAfterRendering;
		}
	};

	function checkPopupAncestorsAdaptation(oPopupElement) {
		if (!oPopupElement || oPopupElement.isA("sap.ui.core.Component")) {
			return true;
		}
		if (!oPopupElement.isPopupAdaptationAllowed || oPopupElement.isPopupAdaptationAllowed()) {
			return checkPopupAncestorsAdaptation(oPopupElement.getParent());
		}
		return false;
	}

	function isRootedInStaticArea(oElement) {
		const oStaticUIArea = StaticArea.getUIArea();
		let oCurrent = oElement;
		while (oCurrent) {
			if (oCurrent === oStaticUIArea) {
				return true;
			}
			oCurrent = oCurrent.getParent?.();
		}
		return false;
	}

	PopupManager.prototype._isPopupAdaptable = function(oPopupElement) {
		if (oPopupElement.isPopupAdaptationAllowed) {
			return oPopupElement.isPopupAdaptationAllowed();
		}
		// the event is needed for the RTA integration
		if (!oPopupElement.getMetadata().getEvent("afterOpen")) {
			return false;
		}

		// A popup that is not part of the RTA app's element tree must not be treated
		// as adaptable, since RTA's propagation listener cannot reach it and changes
		// on it cannot be applied. By the time _isPopupAdaptable runs from the
		// InstanceManager override, the popup has already been opened and Popup has
		// re-parented standalone content to the static UIArea. So a popup rooted in
		// the static UIArea (e.g. RTA's own RenameDialog/AddElementsDialog, message
		// boxes, or popovers opened from RTA's toolbar) does not belong to the app.
		if (isRootedInStaticArea(oPopupElement)) {
			return false;
		}
		const oPopupAppComponent = FlUtils.getAppComponentForControl(oPopupElement);
		if (
			(oPopupAppComponent && this.oRtaRootAppComponent === oPopupAppComponent)
			|| this._isComponentInsidePopup(oPopupElement)
		) {
			return checkPopupAncestorsAdaptation(oPopupElement.getParent());
		}
		return false;
	};

	/**
	 * Creates and shows the backdrop overlay for app content, which is used
	 * to show that the application is blocked when the popup is open.
	 * After the switch to the popover api we can not use the modal functionality of the popover
	 * as it creates its own backdrop which covers the whole screen including the RTA toolbar.
	 * @private
	 */
	PopupManager.prototype._showAppBackdropOverlay = function() {
		if (this._oAppBackdropOverlay) {
			return;
		}

		this._oAppBackdropOverlay = document.createElement("div");
		this._oAppBackdropOverlay.className = "sapUiRtaAppBackdropOverlay";
		this._oAppBackdropOverlay.id = "sapUiRtaAppBackdropOverlay";
		// we set the z-index to OVERLAY_Z_INDEX so that it is below the toolbar
		this._oAppBackdropOverlay.style.zIndex = ZIndexConstants.OVERLAY_Z_INDEX;

		document.body.appendChild(this._oAppBackdropOverlay);
	};

	/**
	 * Removes the backdrop overlay
	 * Handles both mode switching and popup closing scenarios
	 */
	PopupManager.prototype._removeAppBackdropOverlay = function() {
		if (!this._oAppBackdropOverlay) {
			return;
		}

		if (this._oAppBackdropOverlay && this._oAppBackdropOverlay.parentNode) {
			this._oAppBackdropOverlay.parentNode.removeChild(this._oAppBackdropOverlay);
		}
		this._oAppBackdropOverlay = null;
	};

	/**
	 * Determines whether the app backdrop overlay should be shown
	 * @param {string} sMode The current RTA mode
	 * @returns {boolean} <code>true</code> if overlay should be shown
	 * @private
	 */
	PopupManager.prototype._shouldShowAppBackdropOverlay = function(sMode) {
		const bHasOpenAdaptablePopups = this.hasOpenPopups();

		// Show overlay in adaptation or visualization mode when there are open adaptable popups
		return (sMode === "adaptation" || sMode === "visualization") && bHasOpenAdaptablePopups;
	};

	/**
	 * Updates the app backdrop overlay state based on current conditions
	 * @param {string} [sMode] The current RTA mode; defaults to the associated RTA instance's mode
	 */
	PopupManager.prototype._updateAppBackdropOverlay = function(sMode = this.getRta()?.getMode()) {
		if (this._shouldShowAppBackdropOverlay(sMode)) {
			this._showAppBackdropOverlay();
		} else {
			this._removeAppBackdropOverlay();
		}
	};

	/**
	 * Called after PopupManager instance is destroyed.
	 *
	 * @public
	 */
	PopupManager.prototype.exit = function() {
		const oRta = this.getRta();
		oRta?.detachModeChanged(this._onModeChange, this);
		oRta?.detachStop(this._restoreWithinArea, this);
		oRta?._oDesignTime?.detachSynced(this._updateRootOverlayVisibility, this);
		this._restoreWithinArea();
		this._restoreInstanceFunctions();
		this._removeAppBackdropOverlay();
	};

	return PopupManager;
});
