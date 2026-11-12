/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/restricted/_merge",
	"sap/ui/fl/interfaces/BaseLoadConnector",
	"sap/ui/fl/initial/_internal/FlexInfoSession",
	"sap/ui/fl/initial/_internal/storageResultDisassemble",
	"sap/ui/fl/initial/_internal/StorageFeaturesMerger",
	"sap/ui/fl/initial/_internal/StorageResultMerger",
	"sap/ui/fl/initial/_internal/StorageUtils",
	"sap/ui/fl/Layer"
], function(
	_merge,
	BaseLoadConnector,
	FlexInfoSession,
	storageResultDisassemble,
	StorageFeaturesMerger,
	StorageResultMerger,
	StorageUtils,
	Layer
) {
	"use strict";

	/**
	 * Abstraction providing an API to handle communication with persistence like back ends, local & session storage or work spaces.
	 *
	 * @namespace sap.ui.fl.initial._internal.Storage
	 * @since 1.67
	 * @version ${version}
	 * @private
	 * @ui5-restricted sap.ui.fl
	 */

	/**
	 * Creates a connector-specific property bag by enriching the given property bag with the
	 * connector configuration and applying the layer- and RTA-related adjustments that are
	 * common to all load requests
	 *
	 * @param {object} mPropertyBag - Properties needed by the connectors
	 * @param {object} oConnectorConfig - Configuration of the connector
	 * @returns {object} The connector-specific property bag
	 */
	function createConnectorSpecificPropertyBag(mPropertyBag, oConnectorConfig) {
		const oConnectorSpecificPropertyBag = {
			...mPropertyBag,
			url: oConnectorConfig.url
		};

		if (
			!oConnectorConfig.layers
			|| (
				oConnectorConfig.layers[0] !== "ALL"
				&& oConnectorConfig.layers.indexOf(Layer.CUSTOMER) === -1
			)
		) {
			delete oConnectorSpecificPropertyBag.version;
		}
		// a sign that we are either loading RTA mode or are already in the RTA mode
		// and allContexts query parameter should be set for the request
		if (isAdaptationMode(mPropertyBag.reference)) {
			oConnectorSpecificPropertyBag.allContexts = true;
		}

		return oConnectorSpecificPropertyBag;
	}

	/**
	 * Checks whether data is being loaded for (or already in) RTA / adaptation mode.
	 *
	 * @param {string} sReference - Reference of the application
	 * @returns {boolean} <code>true</code> if in adaptation mode
	 */
	function isAdaptationMode(sReference) {
		const oFlexInfoSession = FlexInfoSession.getByReference(sReference);
		return !!(oFlexInfoSession.adaptationMode || window.sessionStorage.getItem(`sap.ui.rta.restart.${Layer.CUSTOMER}`));
	}

	function loadFlexDataFromConnectors(mPropertyBag, aConnectors) {
		const aConnectorPromises = aConnectors.map(function(oConnectorConfig) {
			const oConnectorSpecificPropertyBag = createConnectorSpecificPropertyBag(mPropertyBag, oConnectorConfig);
			oConnectorSpecificPropertyBag.path = oConnectorConfig.path;
			// in RTA / adaptation mode the cacheKey should be removed to disable browser caching
			// and lazy loading of views should be disabled to ensure all variants and their contents are loaded for RTA
			if (isAdaptationMode(mPropertyBag.reference)) {
				delete oConnectorSpecificPropertyBag.cacheKey;
				delete oConnectorSpecificPropertyBag.lazyLoadingViewsEnabled;
			}
			return oConnectorConfig.loadConnectorModule.loadFlexData(oConnectorSpecificPropertyBag)
			.then(function(oResponse) {
				// ensure an object with the corresponding properties
				return oResponse || StorageUtils.getEmptyFlexDataResponse();
			})
			.catch(StorageUtils.logAndResolveDefault.bind(
				undefined,
				StorageUtils.getEmptyFlexDataResponse(),
				oConnectorConfig,
				"loadFlexData"
			));
		});

		return Promise.all(aConnectorPromises);
	}

	function flattenResponses(aResponses) {
		var aFlattenedResponses = [];

		aResponses.forEach(function(oResponse) {
			if (Array.isArray(oResponse)) {
				aFlattenedResponses = aFlattenedResponses.concat(oResponse);
			} else {
				aFlattenedResponses.push(oResponse);
			}
		});

		return aFlattenedResponses;
	}

	function disassembleVariantSectionsIfNecessary(aResponses) {
		return aResponses.map(function(oResponse) {
			return storageResultDisassemble(oResponse);
		});
	}

	function flattenAndMergeResultPromise(aResponses) {
		return Promise.resolve(aResponses)
		.then(flattenResponses)
		.then(disassembleVariantSectionsIfNecessary)
		.then(flattenResponses)
		.then(StorageResultMerger.merge);
	}

	function loadFlexDataFromStaticFileConnector(mPropertyBag) {
		return StorageUtils.getStaticFileConnector().then(loadFlexDataFromConnectors.bind(this, mPropertyBag));
	}

	function sendLoadFeaturesToConnector(aConnectors) {
		var aConnectorPromises = aConnectors.map(function(oConnectorConfig) {
			// Tolerance for connectors that do not have loadFeature implemented
			if (!oConnectorConfig?.loadConnectorModule?.loadFeatures) {
				return Promise.resolve(StorageUtils.logAndResolveDefault({
					features: {},
					layers: oConnectorConfig.layers
				}, oConnectorConfig, "loadFeatures"));
			}
			return oConnectorConfig.loadConnectorModule.loadFeatures({ url: oConnectorConfig.url })
			.then(function(oFeatures) {
				return {
					features: oFeatures,
					layers: oConnectorConfig.layers
				};
			})
			.catch(StorageUtils.logAndResolveDefault.bind(null, {
				features: {},
				layers: oConnectorConfig.layers
			}, oConnectorConfig, "loadFeatures"));
		});

		return Promise.all(aConnectorPromises);
	}

	async function loadVariantsAuthorsFromConnectors(mPropertyBag, aConnectors) {
		const aResponses = await Promise.all(aConnectors.map(function(oConnectorConfig) {
			// Tolerance for connectors that do not have loadFeature implemented
			if (!oConnectorConfig?.loadConnectorModule?.loadVariantsAuthors) {
				return Promise.resolve(StorageUtils.logAndResolveDefault({}, oConnectorConfig, "loadVariantsAuthors"));
			}
			const oConnectorSpecificPropertyBag = createConnectorSpecificPropertyBag(mPropertyBag, oConnectorConfig);
			return oConnectorConfig.loadConnectorModule.loadVariantsAuthors(oConnectorSpecificPropertyBag)
			.then((oResponse) => oResponse || {})
			.catch(StorageUtils.logAndResolveDefault.bind(
				undefined,
				{},
				oConnectorConfig,
				"loadVariantsAuthors"
			));
		}));
		return _merge({}, ...aResponses);
	}

	var Storage = {};

	/**
	 * Provides the information which features are provided based on the responses of the involved connectors.
	 *
	 * @param {object} oLayerConfig - Layer Configuration for write operations
	 * @returns {Promise<Object>} Map feature flags and additional provided information from the connectors
	 */
	Storage.loadFeatures = async function(oLayerConfig) {
		const oLoadConnectors = await StorageUtils.getLoadConnectors();
		const aResponses = await sendLoadFeaturesToConnector(oLoadConnectors);
		return StorageFeaturesMerger.mergeResults(aResponses, oLayerConfig);
	};

	/**
	 * Provides the flex bundle data for a given application based on the application reference and its version.
	 *
	 * @param {object} mPropertyBag properties needed by the connectors
	 * @param {string} mPropertyBag.reference reference of the application for which the flex data is requested
	 * @param {object} mPropertyBag.partialFlexData contains partial FlexState
	 * @param {string} [mPropertyBag.componentName] componentName of the application which may differ from the reference in case of an app variant
	 * @returns {Promise<object>} Resolves with the responses from all configured connectors merged into one object
	 */
	Storage.completeFlexData = function(mPropertyBag) {
		if (!mPropertyBag || !mPropertyBag.reference) {
			return Promise.reject(new Error("No reference was provided"));
		}

		return Promise.all([loadFlexDataFromStaticFileConnector(mPropertyBag), mPropertyBag.partialFlexData])
		.then(flattenAndMergeResultPromise);
	};

	/**
	 * Provides the flex data for a given application based on the configured connectors, the application reference and its version.
	 *
	 * @param {object} mPropertyBag properties needed by the connectors
	 * @param {string} mPropertyBag.reference reference of the application for which the flex data is requested
	 * @param {string} [mPropertyBag.componentName] componentName of the application which may differ from the reference in case of an app variant
	 * @param {string} [mPropertyBag.cacheKey] cacheKey which can be used to etag / cachebuster the request
	 * @param {number} [mPropertyBag.version] - Number of the version for which the data should be loaded
	 * @param {boolean} [mPropertyBag.allContexts] Includes also restricted context
	 * @param {string} [mPropertyBag.adaptationId] - Context-based adaptation to be loaded
	 * @param {string} [mPropertyBag.skipLoadBundle=false] - If true only the partial flex data is loaded, without the bundle
	 * @returns {Promise<object>} Resolves with the responses from all configured connectors merged into one object
	 */
	Storage.loadFlexData = function(mPropertyBag) {
		if (!mPropertyBag || !mPropertyBag.reference) {
			return Promise.reject(new Error("No reference was provided"));
		}

		return StorageUtils.getLoadConnectors(mPropertyBag.skipLoadBundle)
		.then(loadFlexDataFromConnectors.bind(this, mPropertyBag))
		.then(flattenAndMergeResultPromise);
	};

	/**
	 * Load the names of variants' authors for a given application.
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} mPropertyBag.reference - Flex reference of the application
	 * @param {number} [mPropertyBag.version] - Number of the version for which the variants are belong to
	 * @param {string} [mPropertyBag.adaptationId] - Context-based adaptation for which the variants are belong to
	 * @returns {Promise<object>} Resolving with a list of maps between logon and display name of variant author
	 */
	Storage.loadVariantsAuthors = function(mPropertyBag) {
		if (!mPropertyBag?.reference) {
			return Promise.reject(new Error("No reference was provided"));
		}
		return StorageUtils.getLoadConnectors()
		.then(loadVariantsAuthorsFromConnectors.bind(this, mPropertyBag));
	};

	/**
	 * Loads variant-related data from connectors.
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} sMethodName - Name of the connector method to call (loadFlVariant, loadAllFlVariants, loadAllCompVariants)
	 * @returns {Promise<object>} Resolves with merged variant data
	 */
	async function loadVariantDataFromConnectors(mPropertyBag, sMethodName) {
		const aConnectors = await StorageUtils.getLoadConnectors();
		const aResponses = [];

		for (const oConnectorConfig of aConnectors) {
			if (oConnectorConfig?.loadConnectorModule?.[sMethodName]) {
				const oConnectorSpecificPropertyBag = {
					...mPropertyBag,
					url: oConnectorConfig.url,
					layers: oConnectorConfig.layers
				};
				try {
					const oResponse = await oConnectorConfig.loadConnectorModule[sMethodName](oConnectorSpecificPropertyBag);
					aResponses.push(oResponse || {});
				} catch (oError) {
					aResponses.push({});
				}
			}
		}

		return StorageResultMerger.merge(aResponses);
	}

	/**
	 * Loads a single FL variant with its related changes.
	 * Used both for explicit variant loading and lazy loading of stripped variant content.
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} mPropertyBag.reference - Flexibility reference
	 * @param {string} mPropertyBag.variantReference - Variant reference to load
	 * @returns {Promise<object>} Resolves with variants, variantChanges, and variantDependentControlChanges
	 */
	Storage.loadFlVariant = function(mPropertyBag) {
		return loadVariantDataFromConnectors(mPropertyBag, "loadFlVariant");
	};

	/**
	 * Loads all FL variants and their metadata changes for a given variant management control.
	 * Used for lazy loading when opening the Manage Views or Save As dialog.
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} mPropertyBag.reference - Flexibility reference
	 * @param {string} mPropertyBag.vmReference - Variant management control reference
	 * @returns {Promise<object>} Resolves with variants, variantChanges, and variantDependentControlChanges
	 */
	Storage.loadAllFlVariants = function(mPropertyBag) {
		return loadVariantDataFromConnectors(mPropertyBag, "loadAllFlVariants");
	};

	/**
	 * Loads all comp variants and their changes for a given persistency key.
	 * Used for lazy loading when opening the Manage Views dialog or saving
	 * a new variant (to avoid duplicate titles).
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} mPropertyBag.reference - Flexibility reference
	 * @param {string} mPropertyBag.persistencyKey - Persistency key of the SVM control
	 * @returns {Promise<object>} Resolves with merged comp variant data in storage response format
	 */
	Storage.loadAllCompVariants = function(mPropertyBag) {
		return loadVariantDataFromConnectors(mPropertyBag, "loadAllCompVariants");
	};

	/**
	 * Loads the content of a single comp variant whose content was removed during lazy loading.
	 * Used when switching to a variant with <code>contentRemoved: true</code>.
	 * The response is returned unmerged to preserve the base variant <code>content</code>.
	 * Connectors inheriting the unsupported base implementation are skipped; operational failures propagate to the caller.
	 *
	 * @param {object} mPropertyBag - Object with the necessary properties
	 * @param {string} mPropertyBag.reference - Flexibility reference
	 * @param {string} mPropertyBag.variantId - ID of the variant for which the content should be loaded
	 * @returns {Promise<object|undefined>} Resolves with the implementing connector's raw content response,
	 * or <code>undefined</code> if no load connector returns content
	 * @throws {Error} If an implementing connector fails to load the content
	 *
	 * @since 1.156
	 * @private
	 * @ui5-restricted sap.ui.fl
	 */
	Storage.loadCompVariantContent = async (mPropertyBag) => {
		const aConnectors = await StorageUtils.getLoadConnectors();
		for (const oConnectorConfig of aConnectors) {
			const { loadConnectorModule: oLoadConnector } = oConnectorConfig;
			if (typeof oLoadConnector?.loadCompVariantContent !== "function"
				|| oLoadConnector.loadCompVariantContent === BaseLoadConnector.loadCompVariantContent) {
				continue;
			}
			const oResponse = await oLoadConnector.loadCompVariantContent({
				...mPropertyBag,
				url: oConnectorConfig.url,
				layers: oConnectorConfig.layers
			});
			if (oResponse) {
				return oResponse;
			}
		}
		return undefined;
	};

	return Storage;
});
