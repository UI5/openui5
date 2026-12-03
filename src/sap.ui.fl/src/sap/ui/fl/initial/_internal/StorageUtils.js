/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/isEmptyObject",
	"sap/base/util/ObjectPath",
	"sap/base/Log",
	"sap/ui/fl/initial/_internal/FlexConfiguration",
	"sap/ui/fl/Layer",
	"sap/ui/fl/LayerUtils"
], function(
	isEmptyObject,
	ObjectPath,
	Log,
	FlexConfiguration,
	Layer,
	LayerUtils
) {
	"use strict";

	/**
	 * Util class for Storage implementations (apply); In addition the ObjectPathConnector and ObjectStorageConnector makes
	 * use of this class since they are very low level connector implementations without preparing structures of responses.
	 *
	 * @namespace sap.ui.fl.initial._internal.StorageUtils
	 * @since 1.74
	 * @version ${version}
	 * @private
	 * @ui5-restricted sap.ui.fl.initial._internal.Storage, sap.ui.fl.write._internal.Storage,
	 * 	sap.ui.fl.initial._internal.connectors.ObjectStorageConnector, sap.ui.fl.initial._internal.connectors.ObjectPathConnector
	 */
	const StorageUtils = {};

	var mConnectorNamespaces = {
		load: {
			// Server Connectors
			LrepConnector: "sap/ui/fl/initial/_internal/connectors/LrepConnector",
			NeoLrepConnector: "sap/ui/fl/initial/_internal/connectors/NeoLrepConnector",
			PersonalizationConnector: "sap/ui/fl/initial/_internal/connectors/PersonalizationConnector",
			KeyUserConnector: "sap/ui/fl/initial/_internal/connectors/KeyUserConnector",
			BtpServiceConnector: "sap/ui/fl/initial/_internal/connectors/BtpServiceConnector",
			StaticFileConnector: "sap/ui/fl/initial/_internal/connectors/StaticFileConnector",
			// Test & Demo Connectors
			JsObjectConnector: "sap/ui/fl/write/_internal/connectors/JsObjectConnector",
			ObjectPathConnector: "sap/ui/fl/write/_internal/connectors/ObjectPathConnector",
			LocalStorageConnector: "sap/ui/fl/write/_internal/connectors/LocalStorageConnector",
			SessionStorageConnector: "sap/ui/fl/write/_internal/connectors/SessionStorageConnector"
		},
		write: {
			// Server Connectors
			LrepConnector: "sap/ui/fl/write/_internal/connectors/LrepConnector",
			NeoLrepConnector: "sap/ui/fl/write/_internal/connectors/NeoLrepConnector",
			PersonalizationConnector: "sap/ui/fl/write/_internal/connectors/PersonalizationConnector",
			KeyUserConnector: "sap/ui/fl/write/_internal/connectors/KeyUserConnector",
			BtpServiceConnector: "sap/ui/fl/write/_internal/connectors/BtpServiceConnector",
			StaticFileConnector: "sap/ui/fl/write/_internal/connectors/StaticFileConnector",
			// Test & Demo Connectors
			JsObjectConnector: "sap/ui/fl/write/_internal/connectors/JsObjectConnector",
			ObjectPathConnector: "sap/ui/fl/write/_internal/connectors/ObjectPathConnector",
			LocalStorageConnector: "sap/ui/fl/write/_internal/connectors/LocalStorageConnector",
			SessionStorageConnector: "sap/ui/fl/write/_internal/connectors/SessionStorageConnector"
		}
	};

	const WRITE_CONNECTOR_NAME_SPACE = "sap/ui/fl/write/_internal/connectors/";
	const INITIAL_CONNECTOR_NAME_SPACE = "sap/ui/fl/initial/_internal/connectors/";
	const STATIC_FILE_CONNECTOR_CONFIGURATION = {
		connector: "StaticFileConnector"
	};

	function findConnectorConfigForLayer(sLayer, aConnectors) {
		const aFilteredConnectors = aConnectors.filter(function(oConnector) {
			return oConnector.layers.indexOf("ALL") !== -1 || oConnector.layers.indexOf(sLayer) !== -1;
		});

		if (aFilteredConnectors.length === 0) {
			throw new Error(`No Connector configuration could be found to write into layer: ${sLayer}`);
		}

		if (aFilteredConnectors.length > 1) {
			throw new Error("sap.ui.core.Configuration 'flexibilityServices' has a misconfiguration: Multiple "
				+ `Connector configurations were found to write into layer: ${sLayer}`);
		}

		return aFilteredConnectors[0];
	}

	function _filterValidLayers(aLayers, aConnectorLayers) {
		var aValidLayers = [];
		if (!aLayers) {
			aValidLayers = aConnectorLayers;
		} else {
			aValidLayers = aLayers.filter(function(sLayer) {
				return aConnectorLayers.indexOf(sLayer) !== -1 || aConnectorLayers[0] === "ALL";
			});
		}
		return aValidLayers;
	}

	function _getConnectorConfigurations(sNameSpace, bLoadConnectors, mConnectors) {
		return mConnectors.map(function(mConnectorConfiguration) {
			var sConnector = mConnectorConfiguration.connector;
			var sConnectorModuleName;

			// the applyConnector / loadConnector is used for a custom connector
			if (
				!mConnectorConfiguration.loadConnector
				&& !mConnectorConfiguration.applyConnector
				&& !mConnectorConfiguration.loadConnector
			) {
				sConnectorModuleName = bLoadConnectors ? mConnectorNamespaces.load[sConnector] : mConnectorNamespaces.write[sConnector];
			} else if (bLoadConnectors) {
				// fallback for configured custom connectors which specify a apply connector
				sConnectorModuleName = mConnectorConfiguration.loadConnector || mConnectorConfiguration.applyConnector;
			} else {
				// fall back for scenarios where only a loadConnector is provided
				sConnectorModuleName = mConnectorConfiguration.writeConnector || "sap/ui/fl/write/connectors/BaseConnector";
			}

			return sConnectorModuleName;
		});
	}

	function getChangeCategoryPath(oChangeDefinition) {
		switch (oChangeDefinition.fileType) {
			case "change":
				if (oChangeDefinition.variantReference) {
					return "variantDependentControlChanges";
				}
				if (oChangeDefinition.appDescriptorChange) {
					return "appDescriptorChanges";
				}
				return "changes";
			case "ctrl_variant":
				return "variants";
			case "ctrl_variant_change":
				return "variantChanges";
			case "ctrl_variant_management_change":
				return "variantManagementChanges";
			case "variant":
				return ["compVariants"];
			case "annotation_change":
				return "annotationChanges";
			default:
				return "";
		}
	}

	/**
	 * Loads the connectors from the given namespaces.
	 * This function is replaced in the Vanilla Flex bundle with a custom implementation.
	 *
	 * @param {string[]} aConnectors Array of connector namespaces
	 * @returns {Promise} Resolves with the loaded connectors
	 */
	StorageUtils.requireConnectors = function(aConnectors) {
		return new Promise(function(resolve) {
			sap.ui.require(aConnectors, function(...aArgs) {
				resolve(aArgs);
			});
		});
	};

	async function _requireConnectorsByConfiguration(sNameSpace, bLoadConnectors, mConnectorNamespaces) {
		var aConnectors = _getConnectorConfigurations(sNameSpace, bLoadConnectors, mConnectorNamespaces);
		// The following line is used by the Flex Support Tool to set breakpoints - please adjust the tool if you change it!
		const aConnectorModules = await StorageUtils.requireConnectors(aConnectors, bLoadConnectors, mConnectorNamespaces);
		aConnectorModules.forEach(function(oConnector, iIndex) {
			if (!mConnectorNamespaces[iIndex].layers) {
				mConnectorNamespaces[iIndex].layers = oConnector.layers;
			} else {
				mConnectorNamespaces[iIndex].layers = _filterValidLayers(mConnectorNamespaces[iIndex].layers, oConnector.layers);
			}
			if (bLoadConnectors) {
				mConnectorNamespaces[iIndex].loadConnectorModule = oConnector;
			} else {
				mConnectorNamespaces[iIndex].writeConnectorModule = oConnector;
			}
		});
		return mConnectorNamespaces;
	}

	/**
	 * Provides all mandatory connectors required to apply or write data depending on the given namespace.
	 *
	 * @param {string} sNameSpace - Namespace to determine the path to the configured connectors
	 * @param {boolean} bLoadConnectors - Flag to determine if the loading scenario is used and the StaticFileConnector should be included
	 * @param {boolean} bSkipAddStaticFileConnector - Flag to determine if the StaticFileConnector should be added
	 * @returns {Promise<map[]>} Resolving with a list of maps for all configured connectors and their requested modules
	 */
	StorageUtils.getConnectors = function(sNameSpace, bLoadConnectors, bSkipAddStaticFileConnector) {
		var aConfiguredConnectors = FlexConfiguration.getFlexibilityServices();
		var mConnectors = [];
		if (bLoadConnectors && !bSkipAddStaticFileConnector) {
			mConnectors = [STATIC_FILE_CONNECTOR_CONFIGURATION];
		}

		mConnectors = mConnectors.concat(aConfiguredConnectors);

		return _requireConnectorsByConfiguration(sNameSpace, bLoadConnectors, mConnectors);
	};

	/**
	 * Provides all mandatory connectors to write data; these are the connector mentioned in the core-Configuration.
	 *
	 * @returns {Promise<map[]>} Resolving with a list of maps for all configured write connectors and their requested modules
	 */
	StorageUtils.getWriteConnectors = function() {
		return StorageUtils.getConnectors(WRITE_CONNECTOR_NAME_SPACE, false);
	};

	/**
	 * Determines the write connector in charge for a given layer.
	 *
	 * @param {string} sLayer - Layer on which the file should be stored
	 * @returns {Promise<sap.ui.fl.write.connectors.BaseConnector>} Returns the connector in charge for the layer or rejects in case no connector can be determined
	 */
	StorageUtils.getWriteConnectorConfigByLayer = async function(sLayer) {
		if (!sLayer) {
			throw new Error("No layer was provided");
		}
		const oWriteConnectors = await StorageUtils.getWriteConnectors();
		return findConnectorConfigForLayer(sLayer, oWriteConnectors);
	};

	/**
	 * Provides all mandatory connectors required to read data for the initial case; these are the static
	 * file connector as well as all connectors mentioned in the core-Configuration.
	 *
	 * @param {boolean} bSkipAddStaticFileConnector - Flag to determine if the StaticFileConnector should be added
	 * @returns {Promise<map[]>} Resolving with a list of maps for all configured initial connectors and their requested modules
	 */
	StorageUtils.getLoadConnectors = function(bSkipAddStaticFileConnector) {
		return StorageUtils.getConnectors(INITIAL_CONNECTOR_NAME_SPACE, true, bSkipAddStaticFileConnector);
	};

	/**
	 * Provides only the static file connector.
	 *
	 * @returns {Promise<map[]>} Resolving with a list of maps static file connector and its requested modules
	 */
	StorageUtils.getStaticFileConnector = function() {
		return _requireConnectorsByConfiguration(INITIAL_CONNECTOR_NAME_SPACE, true, [STATIC_FILE_CONNECTOR_CONFIGURATION]);
	};

	/**
	 * Creates an Error messages in case of a failed Connector call while getting responses from multiple endpoints
	 *
	 * @param {object} oResponse Response from the sent request
	 * @param {object} oConnectorConfig Configured Connector
	 * @param {string} sFunctionName Name of the called function
	 * @param {string} [sErrorMessage] Error messages retrieved from the endpoint
	 * @returns {object} oResponse Response from the endpoint
	 */
	StorageUtils.logAndResolveDefault = function(oResponse, oConnectorConfig, sFunctionName, sErrorMessage) {
		Log.error(
			`Connector (${oConnectorConfig.connector}) failed call '${sFunctionName}': ${sErrorMessage}
			Application startup continues without data from this storage.`
		);
		return oResponse;
	};

	/**
	 * Takes grouped flexibility objects as input and returns an array of non-empty responses sorted by layer.
	 *
	 * @param {object} mGroupedFlexObjects Grouped flexibility objects
	 * @returns {array} Array of non-empty responses sorted by layer
	 */
	StorageUtils.filterAndSortResponses = function(mGroupedFlexObjects) {
		var aResponses = [];
		Object.keys(mGroupedFlexObjects).forEach(function(sLayer) {
			aResponses.push(mGroupedFlexObjects[sLayer]);
		});

		aResponses = aResponses.filter(function(oResponse) {
			return oResponse.changes.length > 0
				|| oResponse.appDescriptorChanges.length > 0
				|| oResponse.compVariants.length > 0
				|| oResponse.variants.length > 0
				|| oResponse.variantChanges.length > 0
				|| oResponse.variantManagementChanges.length > 0
				|| oResponse.variantDependentControlChanges.length > 0
				|| oResponse.annotationChanges.length > 0;
		});

		aResponses.sort(function(a, b) {
			return a.index - b.index;
		});

		return aResponses;
	};

	StorageUtils.sortFlexObjects = function(aFlexObjects) {
		const aFlexObjectsWithCreation = aFlexObjects.filter((oFlexObject) => oFlexObject.creation);
		// The Object Storage Connector also delivers "version" entries which don't contain creation
		// and don't require any particular sorting. Therefore they are placed at the beginning of the array.
		const aFlexObjectWithoutCreation = aFlexObjects.filter((oFlexObject) => !oFlexObject.creation);
		aFlexObjectsWithCreation.sort(function(oChangeA, oChangeB) {
			return Date.parse(oChangeA.creation) - Date.parse(oChangeB.creation);
		});
		return aFlexObjectWithoutCreation.concat(aFlexObjectsWithCreation);
	};

	/**
	 * Groups flexibility objects according to their layer and semantics.
	 *
	 * @param {array} aFlexObjects Flexibility objects
	 * @returns {object} Map of grouped flexibility objects per layer
	 */
	StorageUtils.getGroupedFlexObjects = function(aFlexObjects) {
		const aSortedFlexObjects = this.sortFlexObjects(aFlexObjects);
		var mGroupedFlexObjects = {};

		// build empty groups
		Object.keys(Layer).forEach(function(sLayer) {
			mGroupedFlexObjects[sLayer] = this.getEmptyFlexDataResponse();
			mGroupedFlexObjects[sLayer].index = LayerUtils.getLayerIndex(sLayer);
		}.bind(this));

		// fill groups
		aSortedFlexObjects.forEach(function(oFlexObject) {
			var sLayer = oFlexObject.layer;

			if (oFlexObject.fileType === "annotation_change") {
				mGroupedFlexObjects[sLayer].annotationChanges.push(oFlexObject);
			} else if (oFlexObject.fileType === "ctrl_variant" && oFlexObject.variantManagementReference) {
				mGroupedFlexObjects[sLayer].variants.push(oFlexObject);
			} else if (oFlexObject.fileType === "ctrl_variant_change") {
				mGroupedFlexObjects[sLayer].variantChanges.push(oFlexObject);
			} else if (oFlexObject.fileType === "ctrl_variant_management_change") {
				mGroupedFlexObjects[sLayer].variantManagementChanges.push(oFlexObject);
			} else if (oFlexObject.fileType === "variant") {
				mGroupedFlexObjects[sLayer].compVariants.push(oFlexObject);
			} else if (oFlexObject.fileType === "change") {
				if (oFlexObject.variantReference) {
					mGroupedFlexObjects[sLayer].variantDependentControlChanges.push(oFlexObject);
				} else if (oFlexObject.appDescriptorChange) {
					mGroupedFlexObjects[sLayer].appDescriptorChanges.push(oFlexObject);
				} else {
					mGroupedFlexObjects[sLayer].changes.push(oFlexObject);
				}
			}
		});

		return mGroupedFlexObjects;
	};

	/**
	 * Internal function to allow the connectors to generate a response object with all needed properties;
	 * Also usable for tests to generate these responses.
	 *
	 * @returns {object} Object containing an empty flex data response
	 * @ui5-restricted sap.ui.fl.apply_internal.flexState.FlexState, sap.ui.fl.initial._internal.connectors.ObjectPathConnector,
	 * 	sap.ui.fl.apply_internal
	 */
	StorageUtils.getEmptyFlexDataResponse = function() {
		return {
			appDescriptorChanges: [],
			annotationChanges: [],
			changes: [],
			compVariants: [],
			variants: [],
			variantChanges: [],
			variantDependentControlChanges: [],
			variantManagementChanges: [],
			ui2personalization: {}
		};
	};

	/**
	 * Returns all flex object namespaces
	 * @returns {string[]} List of all flex object namespaces
	 */
	StorageUtils.getAllFlexObjectNamespaces = function() {
		return [
			"appDescriptorChanges", "annotationChanges", "changes",
			"compVariants", "variants", "variantChanges", "variantDependentControlChanges", "variantManagementChanges"
		];
	};

	/**
	 * Internal function to identify if storage response has flex objects
	 *
	 * @param {object} oResponse Storage response
	 * @returns {boolean} Indicated if storage response contains flex objects
	 * @ui5-restricted sap.ui.fl
	 */
	StorageUtils.isStorageResponseFilled = function(oResponse = {}) {
		const oUI2Available = !isEmptyObject(oResponse.ui2personalization);
		return oUI2Available || StorageUtils.getAllFlexObjectNamespaces().some(function(sKey) {
			return ObjectPath.get(sKey, oResponse)?.length > 0;
		});
	};

	/**
	 * Returns flex objects in the requested order, keeping unrelated objects in their existing positions.
	 * Unknown and duplicate IDs are ignored. Existing object instances are retained.
	 *
	 * @param {object[]} aFlexObjects - Flex objects or their file contents
	 * @param {string[]} aOrderedIds - IDs in the requested replay order
	 * @param {function} [fnGetId] - Returns the ID of an object; defaults to its fileName
	 * @returns {object[]} Reordered array, or the original array if the order is unchanged
	 * @since 1.156
	 * @private
	 * @ui5-restricted sap.ui.fl
	 */
	StorageUtils.reorderFlexObjects = function(aFlexObjects, aOrderedIds, fnGetId = (oObject) => oObject.fileName) {
		if (aFlexObjects.length < 2 || aOrderedIds.length < 2) {
			return aFlexObjects;
		}
		const mObjectsById = new Map(aFlexObjects.map((oObject) => [fnGetId(oObject), oObject]));
		const oOrderedObjects = new Set(aOrderedIds.map((sId) => mObjectsById.get(sId)).filter(Boolean));
		const aOrderedObjects = [...oOrderedObjects];
		let iOrderedIndex = 0;
		const aReorderedObjects = aFlexObjects.map((oObject) => (
			oOrderedObjects.has(oObject) ? aOrderedObjects[iOrderedIndex++] : oObject
		));
		// Preserve array identity so callers can detect whether the order changed.
		return aReorderedObjects.some((oObject, iIndex) => oObject !== aFlexObjects[iIndex]) ? aReorderedObjects : aFlexObjects;
	};

	/**
	 * Updates the storage response with the provided updates by directly mutating the given response.
	 *
	 * @param {object} oResponse - Storage response to apply the updates to.
	 * @param {sap.ui.fl.apply._internal.flexState.dataSelector.UpdateInfo[]} aUpdates - The updates to apply to the storage response.
	 * @returns {boolean} Whether a reorder update changed the stored order
	 */
	StorageUtils.updateStorageResponse = function(oResponse, aUpdates) {
		let bOrderChanged = false;
		aUpdates.forEach((oUpdate) => {
			if (oUpdate.type === "ui2") {
				oResponse.changes.ui2personalization = oUpdate.newData;
			} else if (oUpdate.type === "reorder") {
				StorageUtils.getAllFlexObjectNamespaces().forEach((sKey) => {
					const aObjects = oResponse.changes[sKey];
					if (Array.isArray(aObjects)) {
						const aReorderedObjects = StorageUtils.reorderFlexObjects(aObjects, oUpdate.flexObjectIds);
						bOrderChanged ||= aReorderedObjects !== aObjects;
						oResponse.changes[sKey] = aReorderedObjects;
					}
				});
			} else {
				const vPath = getChangeCategoryPath(oUpdate.flexObject);
				const sFileName = oUpdate.flexObject.fileName;
				const aCache = ObjectPath.get(vPath, oResponse.changes);
				switch (oUpdate.type) {
					case "add":
						aCache.push(oUpdate.flexObject);
						break;
					case "delete":
						aCache.splice(aCache.findIndex((oFlexObject) => oFlexObject.fileName === sFileName), 1);
						break;
					case "update":
						aCache.splice(aCache.findIndex((oFlexObject) => oFlexObject.fileName === sFileName), 1, oUpdate.flexObject);
						break;
					default:
				}
			}
		});
		return bOrderChanged;
	};

	return StorageUtils;
});
