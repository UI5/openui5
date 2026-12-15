/*!
 * ${copyright}
 */

// Provides class sap.ui.rta.plugin.Plugin.
sap.ui.define([
	"sap/base/util/restricted/_debounce",
	"sap/ui/core/util/reflection/JsControlTreeModifier",
	"sap/ui/dt/ElementUtil",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/OverlayUtil",
	"sap/ui/dt/Plugin",
	"sap/ui/fl/write/api/ChangesWriteAPI",
	"sap/ui/fl/Utils",
	"sap/ui/rta/util/hasStableId",
	"sap/ui/rta/util/isReuseComponent",
	"sap/ui/rta/Utils"
], function(
	debounce,
	JsControlTreeModifier,
	ElementUtil,
	OverlayRegistry,
	OverlayUtil,
	Plugin,
	ChangesWriteAPI,
	Utils,
	hasStableId,
	isReuseComponent,
	RtaUtils
) {
	"use strict";

	// The ranks define the order of the plugin actions in the context menu
	const CONTEXT_MENU_RANKS = {
		CTX_ADDXML: 3,
		CTX_EXTEND_CONTROLLER: 5,
		CTX_RENAME: 10,
		CTX_ANNOTATION_CHANGE_SINGLE_LABEL: 12,
		CTX_ADD_ELEMENTS_AS_SIBLING: 20,
		CTX_ADD_ELEMENTS_AS_CHILD: 25,
		CTX_ADD_ELEMENTS_CHILD_AND_SIBLING: 30,
		CTX_CREATE_SIBLING_CONTAINER: 40,
		CTX_CREATE_CHILD_CONTAINER: 50,
		CTX_REMOVE: 60,
		CTX_LOCAL_RESET: 65,
		CTX_CUT: 70,
		CTX_PASTE: 80,
		CTX_GROUP_FIELDS: 90,
		CTX_COMBINE_WITH: 95,
		CTX_UNGROUP_FIELDS: 100,
		CTX_ADDXML_AT_EXTENSIONPOINT: 105,
		// Settings ranks go up 1 by 1 for each setting
		CTX_SETTINGS: 110,
		// IFrame ranks go up 1 by 1 for each possible child target
		CTX_CREATE_SIBLING_IFRAME: 130,
		// Variant types are mutually exclusive
		CTX_VARIANT_SET_TITLE: 200,
		CTX_COMP_VARIANT_RENAME: 200,
		CTX_VARIANT_SAVE: 210,
		CTX_COMP_VARIANT_SAVE: 210,
		CTX_VARIANT_SAVEAS: 220,
		CTX_COMP_VARIANT_SAVE_AS: 220,
		CTX_VARIANT_MANAGE: 230,
		CTX_COMP_VARIANT_MANAGE: 230,
		CTX_VARIANT_SWITCH_SUBMENU: 240,
		CTX_COMP_VARIANT_SWITCH: 240,
		CTX_COMP_VARIANT_CONTENT: 250,
		// Annotation ranks go up 1 by 1 for each action
		CTX_ANNOTATION: 300
	};

	function _handleEditableByPlugin(mPropertyBag, aPromises, oSourceElementOverlay) {
		// when a control gets destroyed it gets deregistered before it gets removed from the parent aggregation.
		// this means that getElementInstance is undefined when we get here via removeAggregation mutation
		// when an overlay is not registered yet, we should not evaluate editable. In this case getDesignTimeMetadata returns null.
		// in case a control is marked as not adaptable by designTimeMetadata, it should not be possible to evaluate editable
		// for this control due to parent aggregation action definitions

		const bResponsibleElementActionAvailable =
			typeof this.getActionName() === "string" && this.isResponsibleElementActionAvailable(oSourceElementOverlay);
		const oResponsibleElementOverlay = bResponsibleElementActionAvailable
			? this.getResponsibleElementOverlay(oSourceElementOverlay)
			: oSourceElementOverlay;
		const vEditable = oResponsibleElementOverlay.getElement() &&
			oResponsibleElementOverlay.getDesignTimeMetadata() &&
			!oResponsibleElementOverlay.getDesignTimeMetadata().markedAsNotAdaptable() &&
			this._isEditable(
				oResponsibleElementOverlay,
				{ sourceElementOverlay: oSourceElementOverlay, ...mPropertyBag }
			);

		// handle promise return value by _isEditable function
		if (vEditable && typeof vEditable.then === "function") {
			// intentional interruption of the promise chain
			vEditable.then(function(vEditablePromiseValue) {
				this._handleModifyPluginList(oSourceElementOverlay, vEditablePromiseValue);
			}.bind(this));
			aPromises.push(vEditable);
		} else {
			this._handleModifyPluginList(oSourceElementOverlay, vEditable);
		}
		return aPromises;
	}

	/**
	 * Constructor for a new Plugin.
	 *
	 * @param {string} [sId] id for the new object, generated automatically if no id is given
	 * @param {object} [mSettings] initial settings for the new object
	 *
	 * @class
	 * The Plugin allows to handle the overlays and aggregation overlays from the DesignTime
	 * The Plugin should be overridden by the real plugin implementations, which define some actions through events attached to an overlays
	 * @extends sap.ui.dt.Plugin
	 *
	 * @author SAP SE
	 * @version ${version}
	 *
	 * @constructor
	 * @private
	 * @since 1.46
	 * @alias sap.ui.rta.plugin.Plugin
	 */

	const BasePlugin = Plugin.extend("sap.ui.rta.plugin.Plugin", /** @lends sap.ui.rta.plugin.Plugin.prototype */ {
		metadata: {
			"abstract": true,
			library: "sap.ui.rta",
			properties: {
				commandFactory: {
					type: "object",
					multiple: false
				},
				commandStack: {
					type: "object",
					multiple: false
				}
			},
			events: {
				elementModified: {
					command: {
						type: "sap.ui.rta.command.BaseCommand"
					}
				}
			}
		}
	});

	/**
	 * This function needs to be overwritten in every plugin.
	 */
	BasePlugin.prototype._isEditable = function() {};

	BasePlugin.prototype.executeWhenVisible = function(oElementOverlay, fnCallback) {
		const fnGeometryChangedCallback = function(oEvent) {
			if (oEvent.getSource().getGeometry() && oEvent.getSource().getGeometry().visible) {
				oElementOverlay.detachEvent("geometryChanged", fnGeometryChangedCallback, this);
				fnCallback();
			}
		};

		// If the element is meant to be visible but its overlay has no visible geometry yet,
		// wait for the overlay to be rendered before running the callback — editable checks may
		// depend on DOM geometry. Otherwise (already rendered, or element not visible at all)
		// run immediately; an invisible overlay may never fire geometryChanged, so deferring
		// would drop the callback.
		const mOverlayGeometry = oElementOverlay.getGeometry();
		if (
			oElementOverlay.getElementVisibility()
			&& (
				!mOverlayGeometry
				|| !mOverlayGeometry.visible
			)
		) {
			oElementOverlay.attachEvent("geometryChanged", fnGeometryChangedCallback, this);
		} else {
			fnCallback();
		}
	};

	function debounceFunction(mDebounceFunctions, oOverlay, sName, fnOriginalFunction) {
		// Create debounced function for the given parameters if it was not created before
		const sOverlayId = oOverlay.getId();
		mDebounceFunctions[sOverlayId] ||= {};
		// Debounce with approximately one frame to cover multiple synchronous calls
		// without causing a huge delay
		mDebounceFunctions[sOverlayId][sName] ||= debounce(fnOriginalFunction, 16);
		// Execute the function
		mDebounceFunctions[sOverlayId][sName]();
	}

	const onElementModified = async function(oEvent) {
		// Wait for all commands to be executed before evaluating the results of the element modified event
		if (this.getCommandStack()) {
			await this.getCommandStack().getLastCommandExecuted();
		}
		// Initialize here because plugins may not extend the rta.Plugin and
		// instead inherit the method via rta.Utils.extendWith
		// Therefore the constructor/init might not be properly called
		// eslint-disable-next-line logical-assignment-operators
		if (!this._mDebounceFunctions) {
			// The onElementModified callback might be triggered many times in a row, e.g.
			// by SimpleForms which add all aggregation items one by one
			// Since the resulting editable checks in the plugins can be expensive async functions
			// the calls are debounced
			this._mDebounceFunctions = {
				// Make sure that all closure variables of the debounced function
				// are part of the map key:
				// [overlayId][oEvent.getParameters().name]: function
				insertOrRemove: {},
				addOrSet: {}
			};
		}

		const oParams = oEvent.getParameters();
		let aRelevantOverlays;
		const oOverlay = oEvent.getSource();
		if (oParams.type === "propertyChanged" && oParams.name === "visible") {
			aRelevantOverlays = this._getRelevantOverlays(oOverlay);
			if (oParams.value === true) {
				this.executeWhenVisible(oOverlay, () => {
					this.evaluateEditable(aRelevantOverlays, { onRegistration: false });
				});
			} else {
				this.evaluateEditable(aRelevantOverlays, { onRegistration: false });
			}
		} else if (oParams.type === "afterRendering") {
			if (this.getDesignTime().getStatus() === "synced") {
				this.evaluateEditable([oOverlay], { onRegistration: false });
			} else {
				this.getDesignTime().attachEventOnce("synced", () => {
					this.evaluateEditable([oOverlay], { onRegistration: false });
				});
			}
		} else if (
			oParams.type === "insertAggregation"
			|| oParams.type === "removeAggregation"
		) {
			debounceFunction(this._mDebounceFunctions.insertOrRemove, oOverlay, oParams.name, () => {
				aRelevantOverlays = this._getRelevantOverlays(oOverlay, oParams.name);
				this.evaluateEditable(aRelevantOverlays, { onRegistration: false });
			});
		} else if (oParams.type === "addOrSetAggregation") {
			debounceFunction(this._mDebounceFunctions.addOrSet, oOverlay, oParams.name, () => {
				// Designtime might have been destroyed while waiting for the debounce callback
				// In this case, the updates are no longer relevant
				const oDesignTime = this.getDesignTime();
				if (!oDesignTime) {
					return;
				}

				if (oDesignTime.getStatus() === "synced") {
					aRelevantOverlays = this._getRelevantOverlays(oOverlay, oParams.name);
					this.evaluateEditable(aRelevantOverlays, { onRegistration: false });
				} else {
					oDesignTime.attachEventOnce("synced", () => {
						aRelevantOverlays = this._getRelevantOverlays(oOverlay, oParams.name);
						this.evaluateEditable(aRelevantOverlays, { onRegistration: false });
					});
				}
			});
		}
	};

	BasePlugin.prototype._getRelevantOverlays = function(oOverlay, sAggregationName) {
		const aAlreadyDefinedRelevantOverlays = oOverlay.getRelevantOverlays();
		if (aAlreadyDefinedRelevantOverlays.length === 0) {
			let aRelevantOverlays = [];
			// Overlays in aggregation binding templates are not relevant
			if (!oOverlay.getIsPartOfTemplate()) {
				aRelevantOverlays = OverlayUtil.findAllOverlaysInContainer(oOverlay);

				// if an aggregation name is given, those overlays are added without checking the relevant container
				if (sAggregationName) {
					const oAggregationOverlay = oOverlay.getAggregationOverlay(sAggregationName);
					let aAggregationChildren = oAggregationOverlay ? oAggregationOverlay.getChildren() : [];
					aAggregationChildren = aAggregationChildren.filter(function(oChildOverlay) {
						return aRelevantOverlays.indexOf(oChildOverlay) === -1;
					});
					aRelevantOverlays = aRelevantOverlays.concat(aAggregationChildren);
				}
			}

			oOverlay.setRelevantOverlays(aRelevantOverlays);
			return aRelevantOverlays;
		}
		return aAlreadyDefinedRelevantOverlays;
	};

	/**
	 * Checks if the overlay has an associated element and calls the _isEditable function.
	 * If there is an associated element it also modifies the plugin list.
	 * @param {sap.ui.dt.ElementOverlay[]} aOverlays - Array of overlays to be checked
	 * @param {object} mPropertyBag - Map of additional information to be passed to isEditable
	 */
	BasePlugin.prototype.evaluateEditable = async function(aOverlays, mPropertyBag) {
		// If there are busy plugins, do not evaluate
		// When the action is finished, if the affected controls are modified, the evaluation will be done anyway
		if (
			!mPropertyBag.onRegistration &&
			this.getDesignTime()?.getBusyPlugins().length
		) {
			return;
		}
		this.setProcessingStatus(true);

		const aPromises = aOverlays.reduce(_handleEditableByPlugin.bind(this, mPropertyBag), []);

		if (aPromises.length) {
			try {
				await Promise.all(aPromises);
				this.setProcessingStatus(false);
			} catch (oError) {
				this.setProcessingStatus(false);
			}
		} else {
			this.setProcessingStatus(false);
		}
	};

	BasePlugin.prototype._handleModifyPluginList = function(oOverlay, vEditable) {
		// for the createContainer and additionalElements plugin the isEditable function returns an object with 2 properties, asChild and asSibling.
		// for every other plugin isEditable should be a boolean.
		if (vEditable !== undefined && vEditable !== null) {
			if (typeof vEditable === "boolean") {
				this._modifyPluginList(oOverlay, vEditable);
			} else {
				this._modifyPluginList(oOverlay, vEditable.asChild, false);
				this._modifyPluginList(oOverlay, vEditable.asSibling, true);
			}
		}
	};

	BasePlugin.prototype._modifyPluginList = function(oOverlay, bIsEditable, bOverlayIsSibling) {
		if (bIsEditable) {
			this.addToPluginsList(oOverlay, bOverlayIsSibling);
		} else {
			this.removeFromPluginsList(oOverlay, bOverlayIsSibling);
		}
	};

	BasePlugin.prototype._retrievePluginName = function(bSibling) {
		let sName = this.getMetadata().getName();
		if (bSibling !== undefined) {
			sName += bSibling ? ".asSibling" : ".asChild";
		}
		return sName;
	};

	/**
	 * Checks that the index is a position in the aggregation of the parent, where the element would end up,
	 * i.e. between 0 and the number of elements in the aggregation (appending). Used when commands are
	 * created programmatically: the UI only offers existing positions.
	 * @param {sap.ui.core.Element} oParent - Parent element
	 * @param {string} sAggregationName - Name of the aggregation of the parent
	 * @param {int} iIndex - Requested index
	 * @param {sap.ui.core.Element[]} [aMovedElements] - Elements that are moved within the aggregation; they are not
	 * counted because the index describes the position after the move
	 * @throws {Error} If the aggregation does not exist or the index is not a position in the aggregation
	 * @private
	 */
	BasePlugin.prototype._validateAggregationIndex = function(oParent, sAggregationName, iIndex, aMovedElements = []) {
		// An unknown aggregation would be reported as empty, so any index of 0 would be accepted
		if (!oParent.getMetadata().getAggregation(sAggregationName)) {
			throw new Error(`The aggregation '${sAggregationName}' does not exist on ${oParent.getId()}`);
		}
		const iCount = ElementUtil.getAggregation(oParent, sAggregationName).filter((oChild) => !aMovedElements.includes(oChild)).length;
		if (!Number.isInteger(iIndex) || iIndex < 0 || iIndex > iCount) {
			throw new Error(`The index ${iIndex} is not a position in the aggregation '${sAggregationName}'`);
		}
	};

	BasePlugin.prototype._isEditableByPlugin = function(oOverlay, bSibling) {
		const sPluginName = this._retrievePluginName(bSibling);
		return oOverlay.getEditableByPlugins()[sPluginName];
	};

	BasePlugin.prototype.registerElementOverlay = function(oOverlay) {
		this.executeWhenVisible(oOverlay, () => {
			this.evaluateEditable([oOverlay], { onRegistration: true });
			oOverlay.attachElementModified(onElementModified, this);
		});
	};

	BasePlugin.prototype.deregisterElementOverlay = function(oOverlay) {
		this.removeFromPluginsList(oOverlay);
		this.removeFromPluginsList(oOverlay, true);
		this.removeFromPluginsList(oOverlay, false);
		oOverlay.detachElementModified(onElementModified, this);
	};

	/**
	 * Checks if the element of an overlay has a stable ID.
	 * Keeps this information on the Overlay, as stable IDs cannot be modified in runtime.
	 * @param  {sap.ui.dt.ElementOverlay} oOverlay - Overlay for the element to be checked
	 * @returns {boolean} <code>true</code> if the element has a stable ID
	 */
	BasePlugin.prototype.hasStableId = function(oOverlay) {
		return hasStableId(oOverlay);
	};

	BasePlugin.prototype.getVariantManagementReference = function(oOverlay) {
		return oOverlay.getVariantManagement?.();
	};

	/**
	 * Checks the Aggregations on the Overlay for a specific Action
	 * @param {sap.ui.dt.ElementOverlay} oOverlay - Overlay to be checked for action
	 * @param {string} sAction - Action to be checked
	 * @param {string} [sParentAggregationName] - The aggregation in the parent where the element is
	 * @param {string} [sSubAction] - Sub action
	 * @returns {boolean} Whether the Aggregation has a valid action
	 * @protected
	 */
	BasePlugin.prototype.checkAggregationsOnSelf = function(oOverlay, sAction, sParentAggregationName, sSubAction) {
		const oDesignTimeMetadata = oOverlay.getDesignTimeMetadata();
		let oElement = oOverlay.getElement();

		const aActionData = oDesignTimeMetadata.getActionDataFromAggregations(sAction, oElement, undefined, sSubAction);
		const oAction = aActionData.filter(function(oActionData) {
			if (oActionData && sParentAggregationName) {
				return oActionData.aggregation === sParentAggregationName;
			}
			return true;
		})[0];
		const bChangeOnRelevantContainer = oAction?.changeOnRelevantContainer;
		if (bChangeOnRelevantContainer) {
			oElement = oOverlay.getRelevantContainer();
			const oRelevantOverlay = OverlayRegistry.getOverlay(oElement);
			if (!this.hasStableId(oRelevantOverlay)) {
				return Promise.resolve(false);
			}
		}

		const sChangeType = oAction?.changeType;
		if (sChangeType) {
			return this.hasChangeHandler(sChangeType, oElement);
		}
		return Promise.resolve(false);
	};

	BasePlugin.prototype.removeFromPluginsList = function(oOverlay, bSibling) {
		const sName = this._retrievePluginName(bSibling);
		const mEditableByPlugins = oOverlay.getEditableByPlugins();
		oOverlay.setEditableByPlugins({
			...mEditableByPlugins,
			[sName]: false
		});

		// If there are no more plugins registered on the overlay, set editable to false
		if (!Object.values(oOverlay.getEditableByPlugins()).some(Boolean)) {
			oOverlay.setEditable(false);
		}
	};

	BasePlugin.prototype.addToPluginsList = function(oOverlay, bSibling) {
		const sName = this._retrievePluginName(bSibling);
		const mEditableByPlugins = oOverlay.getEditableByPlugins();
		if (!mEditableByPlugins[sName]) {
			oOverlay.setEditableByPlugins({
				...mEditableByPlugins,
				[sName]: true
			});
			oOverlay.setEditable(true);
		}
	};

	BasePlugin.prototype.hasChangeHandler = async function(sChangeType, oElement, sControlType) {
		try {
			await ChangesWriteAPI.getChangeHandler({
				changeType: sChangeType,
				element: oElement,
				modifier: JsControlTreeModifier,
				layer: this.getCommandFactory().getFlexSettings().layer,
				controlType: sControlType
			});
			return true;
		} catch (oError) {
			return false;
		}
	};

	BasePlugin.prototype.isAvailable = function(aElementOverlays, oAction, bOverlayIsSibling) {
		return aElementOverlays.every((oElementOverlay) => this._isEditableByPlugin(oElementOverlay, bOverlayIsSibling));
	};

	BasePlugin.prototype._checkRelevantContainerStableID = function(oAction, oElementOverlay) {
		if (oAction.changeOnRelevantContainer) {
			const oRelevantContainer = oElementOverlay.getRelevantContainer();
			const oRelevantOverlay = OverlayRegistry.getOverlay(oRelevantContainer);
			if (!this.hasStableId(oRelevantOverlay)) {
				return false;
			}
		}
		return true;
	};

	BasePlugin.prototype._checkChangeHandlerAndStableId = async function(oElementOverlay) {
		const oAction = this.getAction(oElementOverlay);
		if (oAction?.changeType) {
			const oElement = oAction.changeOnRelevantContainer
				? oElementOverlay.getRelevantContainer()
				: oElementOverlay.getElement();

			const bHasChangeHandler = await this.hasChangeHandler(oAction.changeType, oElement);
			return bHasChangeHandler
				&& this._checkRelevantContainerStableID(oAction, oElementOverlay)
				&& this.hasStableId(oElementOverlay);
		}
		return false;
	};

	/**
	 * Returns the parameters that a programmatic consumer must provide to create the commands for this plugin.
	 * Plugins that expose parameters override this method; the default is an empty list.
	 * @returns {object[]} List of parameter descriptors (name, type, required, description)
	 * @since 1.153
	 */
	BasePlugin.prototype.getParameters = function() {
		return [];
	};

	/**
	 * Returns the rank (order) of the plugin action in the context menu.
	 * @param {string} sPluginId - Plugin ID
	 * @returns {number} Rank of the plugin action
	 */
	BasePlugin.prototype.getRank = function(sPluginId) {
		return CONTEXT_MENU_RANKS[sPluginId];
	};

	/**
	 * Generic function to return the menu items for a context menu.
	 * Retrieves the rank and then calls the method from the DT Plugin.
	 * @param {sap.ui.dt.ElementOverlay[]} aElementOverlays - Target overlays
	 * @param {object} mPropertyBag - Additional properties for the menu item
	 * @param {string} mPropertyBag.pluginId - The ID of the plugin
	 * @param {string} mPropertyBag.icon - An icon for the Button inside the context menu
	 * @param {number} [mPropertyBag.rank] - The rank (order) of the plugin action in the context menu
	 * @returns {object[]} Returns an array with the object containing the required data for a context menu item
	 */
	BasePlugin.prototype._getMenuItems = function(aElementOverlays, mPropertyBag) {
		mPropertyBag.rank ||= this.getRank(mPropertyBag.pluginId);
		return Plugin.prototype._getMenuItems.apply(this, [aElementOverlays, mPropertyBag]);
	};

	/**
	 * Checks if the control is a reuse component on S4HanaCloud. This is used to disable
	 * certain plugins under these circumstances, e.g. AddXMLPlugin.
	 * @param {sap.ui.dt.ElementOverlay} oOverlay - Overlay for the control to be checked
	 * @returns {boolean} Whether the control is in a reuse component on S4HanaCloud
	 */
	BasePlugin.prototype.isInReuseComponentOnS4HanaCloud = function(oOverlay) {
		const oComponent = Utils.getComponentForControl(oOverlay.getElement());
		const bIsS4HanaCloud = RtaUtils.isS4HanaCloud();
		return isReuseComponent(oComponent) && bIsS4HanaCloud;
	};

	return BasePlugin;
});