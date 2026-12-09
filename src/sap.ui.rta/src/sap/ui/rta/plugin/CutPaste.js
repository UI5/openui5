/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/ui/core/Lib",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/plugin/CutPaste",
	"sap/ui/dt/Util",
	"sap/ui/rta/plugin/Plugin",
	"sap/ui/rta/plugin/RTAElementMover",
	"sap/ui/rta/Utils"
], function(
	Lib,
	OverlayRegistry,
	DtCutPaste,
	DtUtil,
	Plugin,
	RTAElementMover,
	Utils
) {
	"use strict";

	/**
	 * Checks that the requested final position is a position in the aggregation the element is moved into.
	 * The moved element is not counted, because the index describes the position after the move.
	 * @param {sap.ui.dt.ElementOverlay} oCutOverlay - Overlay of the element being moved
	 * @param {sap.ui.dt.ElementOverlay} oTargetOverlay - Overlay of the target container
	 * @param {string} [sTargetAggregation] - Requested target aggregation
	 * @param {int} [iTargetIndex] - Requested final position, only possible when the target is a container
	 */
	function validateTargetIndex(oCutOverlay, oTargetOverlay, sTargetAggregation, iTargetIndex) {
		if (iTargetIndex === undefined) {
			return;
		}
		const oTargetZoneAggregation = this._getTargetZoneAggregation(oTargetOverlay, sTargetAggregation);
		if (!oTargetZoneAggregation) {
			throw new Error(
				`The index ${iTargetIndex} cannot be applied, because ${oTargetOverlay.getElement().getId()} `
				+ "has no aggregation the moved element can be inserted into"
			);
		}
		this._validateAggregationIndex(
			oTargetZoneAggregation.getElement(),
			oTargetZoneAggregation.getAggregationName(),
			iTargetIndex,
			[oCutOverlay.getElement()]
		);
	}

	/**
	 * Constructor for a new CutPaste plugin.
	 *
	 * @param {string} [sId] id for the new object, generated automatically if no id is given
	 * @param {object} [mSettings] initial settings for the new object
	 *
	 * @class
	 * The CutPaste plugin adds functionality/styling required for RTA.
	 * @extends sap.ui.dt.plugin.CutPaste
	 *
	 * @author SAP SE
	 * @version ${version}
	 *
	 * @constructor
	 * @private
	 * @since 1.30
	 * @alias sap.ui.rta.plugin.CutPaste
	 */
	const CutPaste = DtCutPaste.extend("sap.ui.rta.plugin.CutPaste", /** @lends sap.ui.rta.plugin.CutPaste.prototype */ {
		metadata: {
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
				dragStarted: {},

				elementModified: {
					command: {
						type: "sap.ui.rta.command.BaseCommand"
					}
				}
			}
		}
	});

	// Extends the CutPaste Plugin with all the functions from our rta base plugin
	Utils.extendWith(CutPaste.prototype, Plugin.prototype, function(vDestinationValue, vSourceValue, sProperty) {
		return sProperty !== "getMetadata";
	});

	/**
	 * @override
	 */
	CutPaste.prototype.init = function(...aArgs) {
		DtCutPaste.prototype.init.apply(this, aArgs);
		this.setElementMover(new RTAElementMover({ commandFactory: this.getCommandFactory() }));
	};

	/**
	 * @override
	 */
	CutPaste.prototype._isEditable = async function(oOverlay, mPropertyBag) {
		// asSibling = Cut, asChild = Paste
		// if cut is editable, paste should also always be editable
		const bCutEditable = await this._isCutEditable(oOverlay, mPropertyBag);
		return {
			asSibling: bCutEditable,
			asChild: bCutEditable || await this._isPasteEditable(oOverlay)
		};
	};

	CutPaste.prototype._isCutEditable = function(oOverlay, mPropertyBag) {
		return this.getElementMover().isEditable(oOverlay, mPropertyBag.onRegistration);
	};

	CutPaste.prototype._isPasteEditable = async function(oOverlay) {
		const oElementMover = this.getElementMover();
		if (!this.hasStableId(oOverlay)) {
			return false;
		}
		const bMoveAvailable = await oElementMover.isMoveAvailableOnRelevantContainer(oOverlay);
		if (!bMoveAvailable) {
			return false;
		}
		return Utils.doIfAllControlsAreAvailable([oOverlay], function() {
			return oElementMover.isMoveAvailableForChildren(oOverlay);
		});
	};

	/**
	 * @override
	 */
	CutPaste.prototype.isAvailable = function(...args) {
		// This is required as the rta.cutPaste plugin is extended by both the
		// dt.CutPaste and rta.Plugin module. See Utils.extendWith in this file.
		return DtCutPaste.prototype.isAvailable.apply(this, args);
	};

	/**
	 * @override
	 */
	CutPaste.prototype.isEnabled = function(...args) {
		// This is required as the rta.cutPaste plugin is extended by both the
		// dt.CutPaste and rta.Plugin module. See Utils.extendWith in this file.
		return DtCutPaste.prototype.isEnabled.apply(this, args);
	};

	/**
	 * @override
	 */
	CutPaste.prototype.registerElementOverlay = function(...aArgs) {
		DtCutPaste.prototype.registerElementOverlay.apply(this, aArgs);
		Plugin.prototype.registerElementOverlay.apply(this, aArgs);
	};

	/**
	 * Additionally to super->deregisterOverlay this method detaches the browser events
	 * @param {sap.ui.dt.Overlay} oOverlay overlay object
	 * @override
	 */
	CutPaste.prototype.deregisterElementOverlay = function(...aArgs) {
		DtCutPaste.prototype.deregisterElementOverlay.apply(this, aArgs);
		Plugin.prototype.removeFromPluginsList.apply(this, aArgs);
	};

	/**
	 * @override
	 */
	CutPaste.prototype.handler = function(aOverlays, mPropertyBag) {
		if (mPropertyBag.menuItem.id === "CTX_PASTE") {
			return this.paste(aOverlays[0]);
		}
		return this.cut(aOverlays[0]);
	};

	/**
	 * @override
	 */
	CutPaste.prototype.paste = async function(oTargetOverlay) {
		try {
			this._executePaste(oTargetOverlay);
			await DtUtil.waitForSynced(this.getDesignTime())();
			const oMoveCommand = await this.getElementMover().buildMoveCommand();
			this.fireElementModified({
				command: oMoveCommand
			});
			this.stopCutAndPaste();
		} catch (oError) {
			throw DtUtil.propagateError(
				oError,
				"CutPaste#paste",
				"Error occurred during handler execution",
				"sap.ui.rta.plugin"
			);
		}
	};

	/**
	 * @override
	 */
	CutPaste.prototype.cut = async function(...aArgs) {
		const [oOverlay] = aArgs;
		await DtCutPaste.prototype.cut.apply(this, aArgs);
		oOverlay.setSelected(false);
	};

	/**
	 * Retrieve the context menu item for the actions.
	 * Two items are returned here: one for "cut" and one for "paste".
	 * @param {sap.ui.dt.ElementOverlay[]} aElementOverlays - Target overlays
	 * @return {object[]} - array of the items with required data
	 */
	CutPaste.prototype.getMenuItems = async function(aElementOverlays) {
		// the action is already checked during the isEditable check, so we don't need to fetch it here again
		// but we still need to differentiate the two different scenarios, and the _getMenuItems should not fetch the action,
		// so a dummy action is used.
		// The two different actions have different editable values, which are differentiated by the bAsSibling value
		// Cut has the value of bAsSibling=true, since mostly the movable objects are the siblings
		// Paste has the value bAsSibling=false, since it additionally is available on parents
		const oPasteMenuItem = (await this._getMenuItems(aElementOverlays, {
			pluginId: "CTX_PASTE",
			text: Lib.getResourceBundleFor("sap.ui.rta").getText("CTX_PASTE"),
			icon: "sap-icon://paste",
			rank: this.getRank("CTX_PASTE"),
			action: { dummyAction: true, id: "CTX_PASTE" },
			bAsSibling: false,
			description: "move a previously cut element into the given target",
			aggregationRelevant: true
		}))[0];
		const oCutMenuItem = (await this._getMenuItems(aElementOverlays, {
			pluginId: "CTX_CUT",
			text: Lib.getResourceBundleFor("sap.ui.rta").getText("CTX_CUT"),
			icon: "sap-icon://scissors",
			rank: this.getRank("CTX_CUT"),
			action: { dummyAction: true, id: "CTX_CUT" },
			bAsSibling: true,
			description: "move the element to a different position by specifying a target id, aggregation and index",
			aggregationRelevant: true
		}))[0];
		return [oCutMenuItem, oPasteMenuItem].filter(Boolean);
	};

	CutPaste.prototype.getActionName = function() {
		return "move";
	};

	/**
	 * Returns the parameters that a programmatic consumer must provide to create the commands for this plugin.
	 * @returns {object[]} List of parameter descriptors (name, type, required, description)
	 * @since 1.153
	 */
	CutPaste.prototype.getParameters = function() {
		return [
			{
				name: "targetId",
				type: "string",
				required: true,
				description: "The id of the parent container to move the element into. Combine with targetAggregation and targetIndex to position it precisely."
			},
			{
				name: "targetAggregation",
				type: "string",
				required: false,
				description: "The aggregation of the target container to paste into. Defaults to the current aggregation of the source."
			},
			{
				name: "targetIndex",
				type: "int",
				minimum: 0,
				required: false,
				description: "The FINAL zero-based position of the moved element in the target aggregation after the move completes. To compute: write down the siblings in the desired result order (including the moved element) and pass the index of the moved element in that list. Examples: '[A, B, MOVED, C, D]' → 2; 'move to first' → 0; 'move to last' → omit (defaults to end). Do NOT add 1 for 'after X'; just count the final position."
			}
		];
	};

	/**
	 * Creates the command for this plugin from the given parameters and fires the "elementModified" event.
	 * Reuses the design-time cut/paste flow: {@link sap.ui.dt.plugin.CutPaste#cut} activates the valid
	 * target zones, {@link sap.ui.dt.plugin.CutPaste#_executePaste} performs the positional move (honoring
	 * the optional target index), and {@link sap.ui.dt.plugin.CutPaste#stopCutAndPaste} cleans up.
	 * @param {sap.ui.dt.ElementOverlay} oOverlay - Target overlay
	 * @param {object} mParameters - Parameters as described by {@link #getParameters}
	 * @returns {Promise} Resolves once the command has been created and the event has been fired
	 * @since 1.153
	 */
	CutPaste.prototype.createCommands = async function(oOverlay, mParameters) {
		const { targetId: sTargetId } = mParameters;
		const sTargetAggregation = mParameters.targetAggregation ?? undefined;
		const iTargetIndex = mParameters.targetIndex ?? undefined;
		const oTargetOverlay = OverlayRegistry.getOverlay(sTargetId);
		if (!oTargetOverlay) {
			throw new Error(`No overlay found for target id ${sTargetId}`);
		}
		if (sTargetAggregation && !oTargetOverlay.getAggregationOverlay(sTargetAggregation)) {
			throw new Error(`The target ${sTargetId} has no aggregation '${sTargetAggregation}'`);
		}
		const oDesignTime = this.getDesignTime();
		await this.cut(oOverlay);
		try {
			validateTargetIndex.call(this, oOverlay, oTargetOverlay, sTargetAggregation, iTargetIndex);
			if (!this._executePaste(oTargetOverlay, iTargetIndex, sTargetAggregation)) {
				throw new Error(`Target ${sTargetId} is not a valid drop zone for the moved element`);
			}

			await DtUtil.waitForSynced(oDesignTime)();
			const oMoveCommand = await this.getElementMover().buildMoveCommand();
			this.fireElementModified({
				command: oMoveCommand
			});
		} finally {
			this.stopCutAndPaste();
		}
	};

	return CutPaste;
});
