/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/each",
	"sap/base/Log",
	"sap/ui/core/EventBus",
	"sap/ui/core/IconPool",
	"sap/ui/core/Lib",
	"sap/ui/dt/ElementUtil",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/OverlayUtil",
	"sap/ui/dt/Util",
	"sap/ui/fl/util/CancelError",
	"sap/ui/fl/write/api/FieldExtensibility",
	"sap/ui/rta/plugin/additionalElements/ActionExtractor",
	"sap/ui/rta/plugin/additionalElements/AddElementsDialog",
	"sap/ui/rta/plugin/additionalElements/AdditionalElementsAnalyzer",
	"sap/ui/rta/plugin/additionalElements/AdditionalElementsUtils",
	"sap/ui/rta/plugin/additionalElements/CommandBuilder",
	"sap/ui/rta/plugin/Plugin",
	"sap/ui/rta/Utils"
], function(
	each,
	Log,
	EventBus,
	IconPool,
	Lib,
	ElementUtil,
	OverlayRegistry,
	OverlayUtil,
	DtUtil,
	CancelError,
	FieldExtensibility,
	ActionExtractor,
	AddElementsDialog,
	AdditionalElementsAnalyzer,
	AdditionalElementsUtils,
	CommandBuilder,
	Plugin,
	Utils
) {
	"use strict";

	const SINGULAR = true;
	const PLURAL = false;
	const sOnlyCustomFieldAggregation = "$$OnlyChildCustomField$$";

	/**
	 * Maps the requested elements to the offered elements they refer to, as the dialog only selects offered elements.
	 * Invisible elements are identified by their <code>elementId</code>, elements added via delegate by their
	 * <code>bindingPath</code>. The command is created from the offered element, not from the request.
	 * @param {object[]} aRequestedElements - Elements requested by the caller
	 * @param {object[]} aOfferedElements - Elements that can be added to the aggregation
	 * @returns {object[]} The offered elements that were requested
	 */
	function resolveSelectedElements(aRequestedElements, aOfferedElements) {
		const aResolvedElements = aRequestedElements.map((mRequestedElement) => {
			const sKey = mRequestedElement?.type === "delegate" ? "bindingPath" : "elementId";
			const mOfferedElement = aOfferedElements.find((mElement) => {
				return mElement.type === mRequestedElement?.type && mElement[sKey] === mRequestedElement[sKey];
			});
			if (!mOfferedElement) {
				throw new Error(`The element '${mRequestedElement?.[sKey]}' is not available to be added`);
			}
			return mOfferedElement;
		});
		if (new Set(aResolvedElements).size !== aResolvedElements.length) {
			throw new Error("An element must not be selected more than once");
		}
		return aResolvedElements;
	}

	/**
	 * Creates the commands for elements that have already been validated: either by the dialog, which only
	 * offers the collected elements, or by <code>createCommands</code>. The public <code>createCommands</code>
	 * does not take over pre-resolved actions from the caller, only the context-menu handler passes them.
	 * @param {sap.ui.dt.ElementOverlay} oOverlay - Target overlay
	 * @param {object} mParameters - Parameters as described by <code>getParameters</code>
	 * @param {object} [mParameters.actions] - Pre-resolved actions for the aggregation, used instead of
	 *   re-extracting them. The context-menu handler passes the actions of the clicked menu item.
	 * @returns {Promise} Resolves once the commands have been created
	 */
	async function createCommandsForElements(oOverlay, mParameters) {
		const bOverlayIsSibling = !!mParameters.isSibling;
		const sAggregationName = mParameters.aggregation;
		const aSelectedElements = mParameters.selectedElements || [];
		if (!aSelectedElements.length) {
			throw new Error(`No elements selected to add to aggregation '${sAggregationName}' on ${oOverlay.getElement().getId()}`);
		}

		const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oOverlay, this);
		const vSiblingElement = bOverlayIsSibling ? oOverlay.getElement() : undefined;

		let mActions = mParameters.actions;
		if (!mActions) {
			const mAllActions = await ActionExtractor.getActions(
				bOverlayIsSibling,
				oOverlay,
				this,
				undefined,
				this.getDesignTime()
			);
			mActions = mAllActions[sAggregationName];
		}
		if (!mActions) {
			throw new Error(`No add action available for aggregation '${sAggregationName}' on ${oOverlay.getElement().getId()}`);
		}
		mActions.aggregation = sAggregationName;

		await CommandBuilder.createCommands(
			mParents,
			vSiblingElement,
			mActions,
			mParameters.index,
			aSelectedElements,
			sAggregationName,
			this
		);
	}

	function isThereAnAggregationActionForSameAggregation(mActions, mParents) {
		const sResponsibleElementsParentAggregation = mParents.responsibleElementOverlay.getParentAggregationOverlay().getAggregationName();
		return Object.keys(mActions).some(function(sAggregationName) {
			return sAggregationName === sResponsibleElementsParentAggregation;
		});
	}

	/**
	 * Utility function to check if the OData service is updated in the meantime
	 *
	 * @param {sap.ui.core.Control} oControl - Control to be checked
	 * @returns {Promise} Resolves if service is up to date, rejects otherwise
	 */
	async function isServiceUpToDate(oControl) {
		const oModel = oControl.getModel();
		if (oModel && oModel.sServiceUrl) {
			const bServiceOutdated = await FieldExtensibility.isServiceOutdated(oModel.sServiceUrl);
			if (bServiceOutdated) {
				FieldExtensibility.setServiceValid(oModel.sServiceUrl);
				// needs FLP to trigger UI restart popup
				EventBus.getInstance().publish("sap.ui.core.UnrecoverableClientStateCorruption", "RequestReload", {});
			}
		}
	}

	async function loadExtensibilityInfo(oControl) {
		await FieldExtensibility.onControlSelected(oControl);
		const bExtensibilityEnabled = await FieldExtensibility.isExtensibilityEnabled(oControl);

		if (bExtensibilityEnabled) {
			await isServiceUpToDate(oControl);
			const oExtensibilityInfo = await FieldExtensibility.getExtensionData(oControl);
			if (oExtensibilityInfo) {
				oExtensibilityInfo.UITexts = await FieldExtensibility.getTexts() || {};
			}
			return oExtensibilityInfo;
		}
		return undefined;
	}

	// Configure the dialog elements related to extensibility
	function configureExtensibility(bOverlayIsSibling) {
		const oExtensibilityInfo = this.getExtensibilityInfo(bOverlayIsSibling);
		if (!oExtensibilityInfo) {
			this.getDialog().setCustomFieldButtonVisible(false);
			return;
		}
		const aExtensibilityOptions = oExtensibilityInfo.UITexts?.options;
		if (!aExtensibilityOptions) {
			// Legacy implementation (CustomFieldButton) does not have "options" in the UI Texts
			const oTextResources = Lib.getResourceBundleFor("sap.ui.rta");
			oExtensibilityInfo.UITexts.options = [
				{
					actionKey: undefined,
					text: oTextResources.getText("BTN_ADDITIONAL_ELEMENTS_CREATE_CUSTOM_FIELDS"),
					tooltip: oExtensibilityInfo.UITexts.tooltip
				}
			];
		}

		this.getDialog().setExtensibilityOptions(oExtensibilityInfo);
		this.getDialog().detachEvent("triggerExtensibilityAction", this._onTriggerExtensibilityAction, this);
		this.getDialog().attachEvent("triggerExtensibilityAction", bOverlayIsSibling, this._onTriggerExtensibilityAction, this);
		this.getDialog().addExtensibilityInfo(oExtensibilityInfo);
	}

	/**
	 * Constructor for a new Additional Elements Plugin.
	 *
	 * The AdditionalElementsPlugin should handle the orchestration
	 * of the AdditionalElementsAnalyzer, the dialog and the command creation
	 *
	 * @param {string} [sId] - Id for the new object, generated automatically if no id is given
	 * @param {object} [mSettings] - Initial settings for the new object
	 * @class The plugin allows to add additional elements that exist either hidden in the UI or in the OData service
	 * @extends sap.ui.rta.plugin.Plugin
	 * @author SAP SE
	 * @version ${version}
	 * @constructor
	 * @private
	 * @since 1.44
	 * @alias sap.ui.rta.plugin.additionalElements.AdditionalElementsPlugin
	 */
	const AdditionalElementsPlugin = Plugin.extend("sap.ui.rta.plugin.additionalElements.AdditionalElementsPlugin", {
		constructor: function(...aArgs) {
			this._getMenuItemsPromise = Promise.resolve();
			const [oPropertyBag] = aArgs;
			oPropertyBag.dialog = new AddElementsDialog();
			Plugin.apply(this, aArgs);
		},
		metadata: {
			// ---- object ----

			// ---- control specific ----
			library: "sap.ui.rta",
			properties: {
				commandFactory: "object"
			},
			aggregations: {
				dialog: { type: "sap.ui.rta.plugin.additionalElements.AddElementsDialog", multiple: false }
			},
			associations: {},
			events: {}
		},

		// For add elements plugin, include other aggregations which are potentially valid targets for hidden elements
		_getRelevantOverlays(oOverlay) {
			const aRelevantOverlays = OverlayUtil.findAllOverlaysInContainer(oOverlay, /* bIncludeOtherAggregations= */true);

			oOverlay.setRelevantOverlays(aRelevantOverlays);
			return aRelevantOverlays;
		},

		getActionText(oOverlay, oAction, sPluginId) {
			// When adding custom fields to a parent we don't know which control type will be added,
			// nor to which aggregation, so we just show a generic entry "Add: Content"
			if (oAction.aggregation === sOnlyCustomFieldAggregation) {
				const oTextResources = Lib.getResourceBundleFor("sap.ui.rta");
				return oTextResources.getText("CTX_ADD_ELEMENTS", [oTextResources.getText("MULTIPLE_CONTROL_NAME")]);
			}

			const bOverlayIsSibling = sPluginId === "CTX_ADD_ELEMENTS_AS_SIBLING";
			const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oOverlay, this);
			return AdditionalElementsUtils.getText("CTX_ADD_ELEMENTS", oAction, mParents.parent, SINGULAR);
		},

		isEnabled(aElementOverlays, oMenuItem) {
			if (aElementOverlays.length > 1) {
				return false;
			}

			const bOverlayIsSibling = oMenuItem.bAsSibling;
			if (this.getExtensibilityInfo(bOverlayIsSibling)) {
				return true;
			}
			const oOverlay = oMenuItem.responsible?.[0] || aElementOverlays[0];
			let oParentOverlay;
			let bIsEnabled = false;
			if (bOverlayIsSibling) {
				oParentOverlay = oOverlay.getParentElementOverlay();
				if (oParentOverlay) {
					bIsEnabled = true;
				}
			} else if (oMenuItem.action.reveal?.elements.length > 0 || oMenuItem.action.addViaDelegate) {
				bIsEnabled = true;
			}

			const oCachedElements = this.getCachedElements(bOverlayIsSibling);
			const bElementsAvailable = !!(oCachedElements && oCachedElements.length > 0);
			bIsEnabled &&= bElementsAvailable;
			return bIsEnabled;
		},

		/**
		 * Register an overlay
		 * If the MetaModel was not loaded yet when evaluating addViaDelegate, the
		 * plugin returns editable = false. Therefore we must make an extra check after
		 * the MetaModel is loaded.
		 * @param {sap.ui.dt.Overlay} oOverlay - Overlay object
		 * @override
		 */
		async registerElementOverlay(...aArgs) {
			const [oOverlay] = aArgs;
			const oModel = oOverlay.getElement().getModel();
			if (oModel) {
				const oMetaModel = oModel.getMetaModel();
				if (oMetaModel && oMetaModel.loaded) {
					await oMetaModel.loaded();
					this.evaluateEditable([oOverlay], { onRegistration: true });
				}
			}
			Plugin.prototype.registerElementOverlay.apply(this, aArgs);
		},

		/**
		 * @override
		 */
		async handler(aResponsibleElementOverlays, mPropertyBag) {
			const bOverlayIsSibling = mPropertyBag.menuItem.bAsSibling;
			const sAggregationName = mPropertyBag.menuItem.action.aggregation;
			const oResponsibleElementOverlay = aResponsibleElementOverlays[0];
			const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oResponsibleElementOverlay, this);
			const vSiblingElement = bOverlayIsSibling && oResponsibleElementOverlay.getElement();

			let aCollectedElements = [];
			const mActions = mPropertyBag.menuItem.action;
			if (sAggregationName !== sOnlyCustomFieldAggregation) {
				try {
					aCollectedElements = await this.getAllElements(bOverlayIsSibling, [mParents.responsibleElementOverlay]);
				} catch (oError) {
					if (oError instanceof Error) {
						throw oError;
					} else {
						Log.info("Service not up to date, skipping add dialog", "sap.ui.rta");
						return;
					}
				}
			}

			configureExtensibility.call(this, bOverlayIsSibling);
			const oAggregationWithElements = aCollectedElements.filter(function(mElementsPerAggregation) {
				return mElementsPerAggregation.aggregation === sAggregationName;
			})[0];
			const aElementsPerAggregation = oAggregationWithElements ? oAggregationWithElements.elements : [];

			this.getDialog().setElements(aElementsPerAggregation);
			if (mPropertyBag.menuItem.displayText) {
				// Aggregation is part of title
				const oTextResources = Lib.getResourceBundleFor("sap.ui.rta");
				const sDialogTitle = oTextResources.getText("HEADER_ADDITIONAL_ELEMENTS_WITH_AGGREGATION", [mPropertyBag.menuItem.displayText]);
				this.getDialog().setTitle(sDialogTitle);
			} else if (sAggregationName) {
				// Only one aggregation, no aggregation in title
				this._setDialogTitle(mActions || {}, mParents.parent);
			}

			try {
				await this.getDialog().open();

				const aSelectedElements = this.getDialog().getSelectedElements();
				// The selection comes from the dialog, which only offers the collected elements
				await createCommandsForElements.call(this, oResponsibleElementOverlay, {
					isSibling: bOverlayIsSibling,
					aggregation: sAggregationName,
					selectedElements: aSelectedElements,
					actions: mActions,
					index: undefined
				});

				const oOverlayToFocus = OverlayRegistry.getOverlay(vSiblingElement) || oResponsibleElementOverlay;
				oOverlayToFocus.focus();
			} catch (oError) {
				if (!(oError instanceof CancelError)) {
					throw oError;
				}
			}
		},

		_setDialogTitle(mActions, oParentElement) {
			const sDialogTitle = AdditionalElementsUtils.getText(
				"HEADER_ADDITIONAL_ELEMENTS",
				mActions,
				oParentElement,
				PLURAL
			);
			this.getDialog().setTitle(sDialogTitle);
		},

		// Function called when custom field button was pressed
		_onTriggerExtensibilityAction(oEvent, bOverlayIsSibling) {
			const sRtaStyleClassName = Utils.getRtaStyleClassName();
			const sActionKey = oEvent.getParameters().actionKey;
			return FieldExtensibility.onTriggerCreateExtensionData(
				this.getExtensibilityInfo(bOverlayIsSibling),
				sRtaStyleClassName,
				sActionKey
			);
		},

		/**
		 * @override
		 */
		async _isEditable(oOverlay, mPropertyBag) {
			try {
				const [bAsSibling, bAsChild] = await Promise.all([
					this._isEditableCheck(mPropertyBag.sourceElementOverlay, true),
					this._isEditableCheck(mPropertyBag.sourceElementOverlay, false)
				]);
				return {
					asSibling: bAsSibling,
					asChild: bAsChild
				};
			} catch (oError) {
				Log.error(oError);
			}
		},

		async _isEditableCheck(oOverlay, bOverlayIsSibling) {
			const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oOverlay, this);

			if (!mParents.relevantContainerOverlay) {
				return false;
			}

			const mActions = await ActionExtractor.getActions(bOverlayIsSibling, oOverlay, this, true, this.getDesignTime());
			// Prevents clear cached elements during the getMenuItems promise is pending
			await this._getMenuItemsPromise;
			this.clearCachedElements();
			return Utils.doIfAllControlsAreAvailable([oOverlay, mParents.parentOverlay], function() {
				let bEditable = false;
				// For the sibling case, check if anything is available for the same aggregation
				if (bOverlayIsSibling) {
					bEditable = isThereAnAggregationActionForSameAggregation(mActions, mParents);
				} else {
					bEditable = Object.keys(mActions).some(function(sAggregationName) {
						if (mActions[sAggregationName].addViaDelegate) {
							bEditable = this.checkAggregationsOnSelf(mParents.parentOverlay, "add", undefined, "delegate");
						}
						if (!bEditable && mActions[sAggregationName].reveal) {
							return true;
						}
						return bEditable;
					}.bind(this));
				}

				bEditable &&= this.hasStableId(oOverlay) && this.hasStableId(mParents.parentOverlay);
				return bEditable;
			}.bind(this));
		},

		/**
		 * Returns all the elements that can be added to a control
	 	 * @param {boolean} bOverlayIsSibling - Indicates if the elements would be added as sibling (instead of child)
		 * @param {Array<sap.ui.dt.ElementOverlay>} aElementOverlays - Array containing the overlay of the control
		 * @returns {Array} An array with all elements
		 * @protected
		 */
		async getAllElements(bOverlayIsSibling, aElementOverlays) {
			const oElementOverlay = aElementOverlays[0];
			const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oElementOverlay, this);
			let mActions;
			const aPromises = [];
			let bCheckExtensibility = false;
			const aCachedElements = this.getCachedElements(bOverlayIsSibling);

			if (aCachedElements) {
				return aCachedElements;
			}

			this.clearExtensibilityInfo(bOverlayIsSibling);

			const mAllActions = await ActionExtractor.getActions(bOverlayIsSibling, oElementOverlay, this, undefined, this.getDesignTime());
			each(mAllActions, function(sAggregationName) {
				mActions = mAllActions[sAggregationName];
				mActions.aggregation = sAggregationName;
				if (mActions.addViaDelegate) {
					bCheckExtensibility = true;
				}
				aPromises.push({
					aggregation: sAggregationName,
					elementPromises: [
						mActions.reveal
							? AdditionalElementsAnalyzer.enhanceInvisibleElements(mParents.parent, mActions)
							: Promise.resolve([]),
						mActions.addViaDelegate
							? AdditionalElementsAnalyzer.getUnrepresentedDelegateProperties(mParents.parent, mActions.addViaDelegate)
							: Promise.resolve([])
					]
				});
			});
			const oExtensibilityInfo = bCheckExtensibility && await loadExtensibilityInfo(mParents.parent);

			this.setExtensibilityInfo(bOverlayIsSibling, oExtensibilityInfo);
			const aAllElements = await this._combineAnalyzerResults(aPromises);

			this.setCachedElements(aAllElements, bOverlayIsSibling);
			return aAllElements;
		},

		/**
		 * @override
		 */
		getMenuItems(aElementOverlays) {
			const aMenuItems = [];
			let oMenuItem;
			this.clearCachedElements();
			// Prevents clearing of cached elements before menu items are build. This happens when evaluate editable is running in parallel
			this._getMenuItemsPromise =
			// getAllElements() is called to set cached elements for the overlay -> which will result in menu item being enabled
			Promise.all([
				this.getAllElements(false, aElementOverlays),
				this.getAllElements(true, aElementOverlays)
			])
			.then(async (aElementsWithAggregations) => {
				const bHasChildren = aElementsWithAggregations[0].length > 0;
				const bHasMultipleAggregations = aElementsWithAggregations[0].length > 1;
				const bHasSiblings = aElementsWithAggregations[1].length > 0;
				const bIsAvailableForChildren = this.isAvailable(aElementOverlays, {}, false);
				const bIsAvailableForSibling = this.isAvailable(aElementOverlays, {}, true);
				if (
					bIsAvailableForSibling
					&& (!bIsAvailableForChildren || !bHasChildren)
				) {
					// Case 1: Only siblings -> No submenu required
					oMenuItem = await this._buildMenuItem(
						"CTX_ADD_ELEMENTS_AS_SIBLING",
						true,
						aElementOverlays,
						aElementsWithAggregations,
						false
					);
				} else if (
					bIsAvailableForChildren
					&& (!bIsAvailableForSibling || !bHasSiblings)
					&& !bHasMultipleAggregations
				) {
					// Case 2: Only children, one aggregation -> No submenu required
					oMenuItem = await this._buildMenuItem(
						"CTX_ADD_ELEMENTS_AS_CHILD",
						false,
						aElementOverlays,
						aElementsWithAggregations,
						false
					);
				} else if (
					bIsAvailableForChildren
					&& (!bIsAvailableForSibling || !bHasSiblings)
					&& bHasMultipleAggregations
				) {
					// Case 3: Only children, multiple aggregations -> Submenu required
					oMenuItem = await this._buildMenuItem(
						"CTX_ADD_ELEMENTS_AS_CHILD",
						false,
						aElementOverlays,
						aElementsWithAggregations,
						true
					);
				} else if (
					bIsAvailableForChildren
					&& bIsAvailableForSibling
					&& bHasChildren
					&& bHasSiblings
				) {
					// Case 4: Children and siblings -> Submenu required
					oMenuItem = await this._buildMenuItem(
						"CTX_ADD_ELEMENTS_CHILD_AND_SIBLING",
						false,
						aElementOverlays,
						aElementsWithAggregations,
						true
					);
				}
				if (oMenuItem) {
					aMenuItems.push(this.enhanceItemWithResponsibleElement(
						oMenuItem,
						aElementOverlays,
						["addViaDelegate", "reveal", "custom"]
					));
				}
				return aMenuItems;
			});
			return this._getMenuItemsPromise;
		},

		/**
		 * Returns the parameters that a programmatic consumer must provide to create the commands for this plugin.
		 * @returns {object[]} List of parameter descriptors (name, type, required, description)
		 * @since 1.153
		 */
		getParameters() {
			const mElementSignature = {
				label: { type: "string" },
				tooltip: { type: "string" },
				originalLabel: { type: "string" },
				duplicateName: { type: "boolean" },
				sourceAggregation: { type: "string" },
				elementId: { type: "string" },
				bindingPath: { type: "string" },
				entityType: { type: "string" },
				name: { type: "string" },
				oDataServiceVersion: { type: "string" },
				selected: { type: "boolean" },
				parentPropertyName: { type: "string" },
				entityTypeDisplayName: { type: "string" }
			};
			return [
				{
					name: "isSibling",
					type: "boolean",
					required: true,
					description: "Whether the elements should be added as siblings of the given overlay or as children of the given overlay"
				},
				{
					name: "aggregation",
					type: "string",
					required: true,
					description: "Name of the aggregation on the parent (when isSibling=true) or on the element itself (when isSibling=false) into which the elements are added"
				},
				{
					name: "selectedElements",
					type: "array",
					minItems: 1,
					items: {
						oneOf: [
							{
								type: "object",
								signature: {
									...mElementSignature,
									type: { type: "string", required: true, "enum": ["invisible"] },
									elementId: { type: "string", required: true }
								}
							},
							{
								type: "object",
								signature: {
									...mElementSignature,
									type: { type: "string", required: true, "enum": ["delegate"] },
									bindingPath: { type: "string", required: true }
								}
							}
						]
					},
					required: true,
					description: "Elements to add, selected from `getContext().availableElements`"
				},
				{
					name: "index",
					type: "int",
					minimum: 0,
					required: false,
					description: "Position index inside the target aggregation, from 0 to the number of elements currently in it "
						+ "(the last position appends). Defaults to the natural position derived from the sibling element."
				}
			];
		},

		/**
		 * Collects additional context that a programmatic consumer needs to build the parameters for this plugin.
		 * @param {sap.ui.dt.ElementOverlay} oOverlay - Overlay for which the context is collected
		 * @returns {Promise<object>} Resolves with the context object
		 * @since 1.153
		 */
		async getContext(oOverlay) {
			const [aChildElements, aSiblingElements] = await Promise.all([
				this.getAllElements(false, [oOverlay]),
				this.getAllElements(true, [oOverlay])
			]);
			const fnSimplify = (aElementsWithAggregations) => aElementsWithAggregations.map((mPerAggregation) => ({
				aggregation: mPerAggregation.aggregation,
				elements: (mPerAggregation.elements || []).map((oElement) => ({
					label: oElement.label,
					tooltip: oElement.tooltip,
					originalLabel: oElement.originalLabel,
					type: oElement.type,
					elementId: oElement.elementId,
					bindingPath: oElement.bindingPath,
					entityType: oElement.entityType,
					name: oElement.name,
					oDataServiceVersion: oElement.oDataServiceVersion,
					duplicateName: oElement.duplicateName,
					sourceAggregation: oElement.sourceAggregation
				}))
			}));
			return {
				availableElements: {
					description: "Elements that can be added, grouped by aggregation. `asChild` lists what can go into the element, `asSibling` what can go next to it.",
					value: {
						asChild: fnSimplify(aChildElements),
						asSibling: fnSimplify(aSiblingElements)
					}
				}
			};
		},

		/**
		 * Creates the command (a composite command with one command per selected element) and fires the "elementModified" event.
		 * The request is validated against the elements the plugin offers via {@link #getContext}: only listed elements
		 * can be added, each one once, and the data of the command is taken from the offered element, not from the request.
		 * @param {sap.ui.dt.ElementOverlay} oOverlay - Target overlay
		 * @param {object} mParameters - Parameters as described by {@link #getParameters}
		 * @returns {Promise} Resolves once the command has been created and the "elementModified" event has been fired
		 * @since 1.153
		 */
		async createCommands(oOverlay, mParameters) {
			const bOverlayIsSibling = !!mParameters.isSibling;
			const sAggregationName = mParameters.aggregation;
			const sOverlayId = oOverlay.getElement().getId();
			if (!Array.isArray(mParameters.selectedElements) || !mParameters.selectedElements.length) {
				throw new Error(`No elements selected to add to aggregation '${sAggregationName}' on ${sOverlayId}`);
			}

			let aCollectedElements;
			try {
				aCollectedElements = await this.getAllElements(bOverlayIsSibling, [oOverlay]);
			} catch (vError) {
				// Not every rejection is an Error, but the caller needs a message
				throw DtUtil.wrapError(vError);
			}
			const oAggregationWithElements = aCollectedElements.find((mPerAggregation) => mPerAggregation.aggregation === sAggregationName);
			if (!oAggregationWithElements) {
				throw new Error(`No add action available for aggregation '${sAggregationName}' on ${sOverlayId}`);
			}
			const aSelectedElements = resolveSelectedElements(mParameters.selectedElements, oAggregationWithElements.elements || []);

			const iIndex = mParameters.index ?? undefined;
			if (iIndex !== undefined) {
				const oParent = AdditionalElementsUtils.getParents(bOverlayIsSibling, oOverlay, this).parent;
				// The elements are added one after the other, each one at the requested index, so every element must fit on its own.
				// An invisible element that is revealed within its own aggregation is moved, so only this element is not counted.
				aSelectedElements.forEach((mElement) => {
					const oMovedElement = mElement.type === "invisible" && mElement.sourceAggregation === sAggregationName
						? ElementUtil.getElementInstance(mElement.elementId)
						: undefined;
					this._validateAggregationIndex(
						oParent,
						sAggregationName,
						iIndex,
						oMovedElement?.getParent() === oParent ? [oMovedElement] : []
					);
				});
			}

			// The actions are determined again, not taken over from the caller
			await createCommandsForElements.call(this, oOverlay, {
				isSibling: bOverlayIsSibling,
				aggregation: sAggregationName,
				selectedElements: aSelectedElements,
				index: iIndex
			});
		},

		async _buildMenuItem(sPluginId, bOverlayIsSibling, aElementOverlays, aElementsWithAggregations, bHasSubMenu) {
			let aSubMenuItems;
			let sAggregationName;
			const oSelectedOverlay = aElementOverlays[0];
			// If there are no elements to add but the action is still available, the dialog will open just to allow
			// adding custom fields. When clicking on the parent, the aggregation name is irrelevant for the dialog
			// since the field will be added to the underlying data model.
			const bOnlyCustomField = aElementsWithAggregations[0].length === 0 && aElementsWithAggregations[1].length === 0;

			if (bOverlayIsSibling) {
				const mParents = AdditionalElementsUtils.getParents(bOverlayIsSibling, oSelectedOverlay, this);
				sAggregationName = mParents.responsibleElementOverlay.getParentAggregationOverlay().getAggregationName();
			} else {
				sAggregationName = bOnlyCustomField
					? sOnlyCustomFieldAggregation
					// If only one child aggregation has invisible elements, get its aggregation name
					: aElementsWithAggregations[0] && aElementsWithAggregations[0][0] && aElementsWithAggregations[0][0].aggregation;
			}
			if (bHasSubMenu) {
				// The children are displayed before the sibling
				aSubMenuItems = await this._buildSubmenuItems(false, aElementOverlays, aElementsWithAggregations[0]);
				if (sPluginId === "CTX_ADD_ELEMENTS_CHILD_AND_SIBLING") {
					aSubMenuItems = aSubMenuItems.concat((await this._buildSubmenuItems(true, aElementOverlays, aElementsWithAggregations[1])));
				}
				aSubMenuItems = aSubMenuItems.flat();
			}
			const oAction = bOnlyCustomField && !bOverlayIsSibling
				? {
					aggregation: sOnlyCustomFieldAggregation
				}
				: ActionExtractor.getActionsOrUndef(bOverlayIsSibling, oSelectedOverlay)[sAggregationName];
			const oTextResources = Lib.getResourceBundleFor("sap.ui.rta");
			const oMenuItem = await this._getMenuItems(aElementOverlays, {
				pluginId: sPluginId,
				submenu: aSubMenuItems,
				icon: "sap-icon://add",
				bAsSibling: bOverlayIsSibling,
				action: oAction,
				text: bHasSubMenu ? oTextResources.getText("CTX_ADD_ELEMENTS_WITH_SUBMENU") : null,
				description: `add additional elements (e.g. previously hidden fields or new fields via delegate) into the ${sAggregationName} aggregation`,
				aggregationRelevant: true
			});
			return oMenuItem[0];
		},

		async _buildSubmenuItems(bOverlayIsSibling, aElementOverlays, aElementsWithAggregation) {
			const aSubMenuItems = [];
			const sPluginId = bOverlayIsSibling ? "CTX_ADD_ELEMENTS_AS_SIBLING" : "CTX_ADD_ELEMENTS_AS_CHILD";
			let iPosition = 0;

			// register BusinessSuite icon font
			IconPool.registerFont({
				collectionName: "BusinessSuiteInAppSymbols",
				fontFamily: "BusinessSuiteInAppSymbols",
				fontURI: sap.ui.require.toUrl("sap/ushell/themes/base/fonts/"),
				lazy: true
			});

			function getMenuItemText(bOverlayIsSibling, sAggregationName, oElementOverlay) {
				oElementOverlay = bOverlayIsSibling ? oElementOverlay.getParentElementOverlay() : oElementOverlay;
				const oElementOverlayMetadata = oElementOverlay.getDesignTimeMetadata();
				const mNames = oElementOverlayMetadata.getAggregationDisplayName(sAggregationName, oElementOverlay.getElement());
				return mNames ? mNames.plural : sAggregationName;
			}

			const oResponsibleElementOverlay = this.getResponsibleElementOverlay(aElementOverlays[0]);
			const oActions = ActionExtractor.getActionsOrUndef(bOverlayIsSibling, oResponsibleElementOverlay);
			for (const mElementsWithAggregation of aElementsWithAggregation) {
				const sAggregationName = mElementsWithAggregation.aggregation;
				const sDisplayText = getMenuItemText(bOverlayIsSibling, sAggregationName, oResponsibleElementOverlay);
				const oItem = (await this._getMenuItems(aElementOverlays, {
					pluginId: `${sPluginId}_${iPosition}`,
					text: sDisplayText,
					icon: bOverlayIsSibling ? "sap-icon://BusinessSuiteInAppSymbols/icon-add-outside" : "sap-icon://add",
					bAsSibling: bOverlayIsSibling,
					action: oActions[sAggregationName],
					description: `add additional elements (e.g. previously hidden fields or new fields via delegate) into the '${sAggregationName}' aggregation`,
					aggregationRelevant: true
				}))[0];
				oItem.displayText = sDisplayText;
				aSubMenuItems.push(this.enhanceItemWithResponsibleElement(oItem, aElementOverlays, ["addViaDelegate", "reveal", "custom"]));
				iPosition++;
			}
			return aSubMenuItems;
		},

		// aAllPromises:
		// [
		// 	{
		// 		aggregation: "aggregation1",
		// 		elementPromises: [
		// 			revealPromise,
		// 			addViaDelegatePromise
		// 		]
		// 	},
		// 	{
		// 		aggregation: "aggregation2",
		// 		elementPromises: [
		// 			revealPromise,
		// 			addViaDelegatePromise
		// 		]
		// 	}
		// 	...
		// ]
		//
		// Return:
		// [
		// 	{
		// 		aggregation: "aggregation1",
		// 		elements: [...]
		// 	},
		// 	{
		// 		aggregation: "aggregation2",
		// 		elements: [...]
		// 	}
		// ]
		async _combineAnalyzerResults(aAllPromises) {
			const aCollectedPromises = [];

			aAllPromises.forEach(function(aPromisesByAggregation) {
				aCollectedPromises.push(
					Promise.all(aPromisesByAggregation.elementPromises).then(function(aAnalyzerValues) {
						const aRevealElements = aAnalyzerValues[0];
						const aAddViaDelegateElements = aAnalyzerValues[1];
						const aAllElements = aRevealElements.concat(aAddViaDelegateElements);
						return {
							aggregation: aPromisesByAggregation.aggregation,
							elements: aAllElements
						};
					})
				);
			});

			const aElementsPerAggregation = await Promise.all(aCollectedPromises);
			// Filter out results without elements
			return aElementsPerAggregation.filter(function(oElementsPerAggregation) {
				const aElements = oElementsPerAggregation && oElementsPerAggregation.elements;
				return aElements.length > 0;
			});
		},

		clearCachedElements() {
			this._oCachedElements = undefined;
		},

		setCachedElements(aElements, bOverlayIsSibling) {
			this._oCachedElements ||= {};
			this._oCachedElements[bOverlayIsSibling ? "asSibling" : "asChild"] = aElements;
		},

		getCachedElements(bOverlayIsSibling) {
			if (this._oCachedElements) {
				return this._oCachedElements[bOverlayIsSibling ? "asSibling" : "asChild"];
			}
			return undefined;
		},

		clearExtensibilityInfo(bOverlayIsSibling) {
			if (this._oExtensibilityInfo) {
				this._oExtensibilityInfo[bOverlayIsSibling ? "asSibling" : "asChild"] = undefined;
			}
		},

		setExtensibilityInfo(bOverlayIsSibling, oExtensibilityInfo) {
			this._oExtensibilityInfo ||= {};
			this._oExtensibilityInfo[bOverlayIsSibling ? "asSibling" : "asChild"] = oExtensibilityInfo;
		},

		getExtensibilityInfo(bOverlayIsSibling) {
			if (this._oExtensibilityInfo) {
				return this._oExtensibilityInfo[bOverlayIsSibling ? "asSibling" : "asChild"];
			}
			return undefined;
		},

		exit(...aArgs) {
			this.getDialog().destroy();
			if (Plugin.prototype.exit) {
				Plugin.prototype.exit.apply(this, aArgs);
			}
		}

	});

	return AdditionalElementsPlugin;
});
