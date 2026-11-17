/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/ObjectPath",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/initial/_internal/StorageUtils",
	"sap/ui/VersionInfo"
], function(
	ObjectPath,
	States,
	StorageUtils,
	VersionInfo
) {
	"use strict";

	/**
	 * Abstraction providing an API to handle communication with persistencies like back ends, local & session storage or work spaces.
	 *
	 * @namespace sap.ui.fl.write._internal.Storage
	 * @since 1.67
	 * @version ${version}
	 * @private
	 * @ui5-restricted sap.ui.fl
	 */

	function _validateDraftScenario(mPropertyBag) {
		if (mPropertyBag.draft) {
			return new Promise(function(resolve, reject) {
				// no loop of classes included since loadFeatures is not using executeActionsByName
				sap.ui.require(["sap/ui/fl/write/api/FeaturesAPI"], function(FeaturesAPI) {
					FeaturesAPI.isVersioningEnabled(mPropertyBag.layer)
					.then(function(bDraftEnabled) {
						if (bDraftEnabled) {
							resolve();
						} else {
							reject(new Error(`Draft is not supported for the given layer: ${mPropertyBag.layer}`));
						}
					});
				});
			});
		}

		return Promise.resolve();
	}

	// The index is taken from the condensedChanges to ensure that the changes in the "create" section
	// are in the same order (avoiding an unnecessary "reorder" section)
	function findChangeCreateIndex(oCurrentChange, aCondensedChanges) {
		var aNewChanges = aCondensedChanges.filter(function(oInnerChange) {
			return oInnerChange.getState() === States.LifecycleState.NEW
				&& oInnerChange.getFileType() === oCurrentChange.getFileType();
		});
		var iChangeCreateIndex = aNewChanges.findIndex(function(oNewChange) {
			return oNewChange.getId() === oCurrentChange.getId();
		});
		return iChangeCreateIndex;
	}

	async function prepareCondensingForConnector(mPropertyBag) {
		var mCondense;

		if (
			mPropertyBag.allChanges
			&& mPropertyBag.allChanges.length
			&& mPropertyBag.condensedChanges
		) {
			await addVersionToFlexObjects(mPropertyBag.condensedChanges);
			mCondense = {
				namespace: mPropertyBag.allChanges[0].convertToFileContent().namespace,
				layer: mPropertyBag.layer
			};

			var iOffset = 0;
			var bAlreadyReordered = false;
			mPropertyBag.reference ||= mPropertyBag.allChanges[0].convertToFileContent().reference;
			mPropertyBag.allChanges.forEach(function(oChange, index) {
				var sFileType = oChange.getFileType();
				var iChangeCreateIndex = findChangeCreateIndex(oChange, mPropertyBag.condensedChanges);
				if (oChange.condenserState) {
					var bDifferentOrder = false;
					if (oChange.condenserState === "delete") {
						if (
							oChange.getState() === States.LifecycleState.PERSISTED
							|| oChange.getState() === States.LifecycleState.DELETED
						) {
							mCondense.delete ||= {};
							mCondense.delete[sFileType] ||= [];
							mCondense.delete[sFileType].push(oChange.getId());
						}
						iOffset++;
					} else if (mPropertyBag.condensedChanges.length) {
						bDifferentOrder = mPropertyBag.allChanges[index].getId() !== mPropertyBag.condensedChanges[index - iOffset].getId();
					}
					if ((
						(oChange.condenserState === "select" && oChange.getState() !== States.LifecycleState.NEW)
						|| oChange.condenserState === "update"
					) && bDifferentOrder && !bAlreadyReordered) {
						var aReorderedChanges = mPropertyBag.condensedChanges.slice(index - iOffset).map(function(oChange) {
							return oChange.getId();
						});
						mCondense.reorder ||= {};
						mCondense.reorder[sFileType] ||= [];
						mCondense.reorder[sFileType] = aReorderedChanges;
						bAlreadyReordered = true;
					}
					if (oChange.condenserState === "select" && oChange.getState() === States.LifecycleState.NEW) {
						mCondense.create ||= {};
						mCondense.create[sFileType] ||= [];
						mCondense.create[sFileType][iChangeCreateIndex] = {};
						mCondense.create[sFileType][iChangeCreateIndex][oChange.getId()] = oChange.convertToFileContent();
					} else if (oChange.condenserState === "update") {
						mCondense.update ||= {};
						mCondense.update[sFileType] ||= [];
						var iChangeUpdateIndex = mCondense.update[sFileType].length;
						mCondense.update[sFileType][iChangeUpdateIndex] = {};
						mCondense.update[sFileType][iChangeUpdateIndex][oChange.getId()] = oChange.getCondensingUpdateDiff();
					}

					delete oChange.condenserState;
				} else if (oChange.getState() === States.LifecycleState.NEW) {
					mCondense.create ||= {};
					mCondense.create[sFileType] ||= [];
					mCondense.create[sFileType][iChangeCreateIndex] = {};
					mCondense.create[sFileType][iChangeCreateIndex][oChange.getId()] = oChange.convertToFileContent();
				} else if (oChange.getState() === States.LifecycleState.UPDATED) {
					mCondense.update ||= {};
					mCondense.update[sFileType] ||= [];
					const iChangeUpdateIndex = mCondense.update[sFileType].length;
					mCondense.update[sFileType][iChangeUpdateIndex] = {};
					mCondense.update[sFileType][iChangeUpdateIndex][oChange.getId()] = oChange.getCondensingUpdateDiff();
				}
			});
		}

		return mCondense;
	}

	async function addVersionToFlexObjects(aFlexObjects) {
		const oVersionInfo = await VersionInfo.load();
		const sVersion = oVersionInfo.version;
		aFlexObjects.forEach((oFlexObject) => {
			if (oFlexObject.isA && oFlexObject.isA("sap.ui.fl.apply._internal.flexObjects.FlexObject")) {
				const oSupportInformation = oFlexObject.getSupportInformation();
				oSupportInformation.sapui5Version ||= sVersion;
				oFlexObject.setSupportInformation(oSupportInformation);
			} else {
				oFlexObject.support ||= {};
				oFlexObject.support.sapui5Version ||= sVersion;
			}
		});
	}

	async function _executeActionByName(sActionName, mPropertyBag) {
		await _validateDraftScenario(mPropertyBag);
		const oConnectorConfig = await StorageUtils.getWriteConnectorConfigByLayer(mPropertyBag.layer);
		mPropertyBag.url = oConnectorConfig.url;
		const oConnector = oConnectorConfig.writeConnectorModule
			? ObjectPath.get(sActionName, oConnectorConfig.writeConnectorModule)
			: undefined;
		return oConnector.call(oConnectorConfig.writeConnectorModule, mPropertyBag);
	}

	var Storage = {};

	/**
	 * Stores the flex data by calling the according write of the connector in charge of the passed layer;
	 * The promise is rejected in case the writing failed or no connector is configured to handle the layer.
	 *
	 * @param {object} mPropertyBag - Contains additional information for all the Connectors
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer on which the file should be stored
	 * @param {object[]} mPropertyBag.flexObjects - Data to be stored
	 * @param {string} [mPropertyBag._transport] - The transport ID which will be handled internally, so there is no need to be passed
	 * @param {boolean} [mPropertyBag.isLegacyVariant] - Whether the update data has file type .variant or not
	 * @param {number} [nParentVersion] - Indicates if changes should be written as a draft and on which version the changes should be based on
	 * @returns {Promise} Promise resolving as soon as the writing was completed or rejects in case of an error
	 */
	Storage.write = async function(mPropertyBag) {
		if (mPropertyBag.flexObjects.length === 0) {
			return { response: [], status: 200 };
		}
		await addVersionToFlexObjects(mPropertyBag.flexObjects);
		return _executeActionByName("write", mPropertyBag);
	};

	/**
	 * Stores the flex data by calling the according condense of the connector in charge of the passed layer;
	 * The promise is rejected in case the writing failed or no connector is configured to handle the layer.
	 *
	 * @param {object} mPropertyBag - Contains additional information for all the Connectors
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer on which the file should be stored
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} mPropertyBag.allChanges - All changes for the given layer and app
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} mPropertyBag.condensedChanges - The changes returned by the condenser
	 * @param {string} [mPropertyBag._transport] - The transport ID which will be handled internally, so there is no need to be passed
	 * @param {boolean} [mPropertyBag.isLegacyVariant] - Whether the update data has file type .variant or not
	 * @param {number} [nParentVersion] - Indicates if changes should be written as a draft and on which version the changes should be based on
	 * @returns {Promise} Promise resolving as soon as the writing was completed or was not needed; or rejects in case of an error
	 */
	Storage.condense = async function(mPropertyBag) {
		const mProperties = { ...mPropertyBag };
		const mCondense = await prepareCondensingForConnector(mProperties);
		if (!mCondense) {
			return Promise.reject(new Error("No changes were provided"));
		}
		if (mCondense.create || mCondense.reorder || mCondense.update || mCondense.delete) {
			let aCreatedChanges = [];
			if (mCondense.create) {
				aCreatedChanges = (mCondense.create.change ? mCondense.create.change : [])
				.concat(mCondense.create.ctrl_variant ? mCondense.create.ctrl_variant : []);
			}
			mProperties.flexObjects = mCondense;

			const oResult = await _executeActionByName("condense", mProperties);

			if (oResult?.status === 205 && aCreatedChanges.length) {
				const aResponse = aCreatedChanges.map(function(oChange) {
					return Object.values(oChange).pop();
				});
				oResult.response = aResponse;
			} else if (oResult?.status === 200) {
				oResult.response = oResult.response.flexObjects;
			}
			return oResult;
		}
		return undefined;
	};

	/**
	 * Delete an existing flex data by calling the according remove of the connector in charge of the passed layer;
	 * The promise is rejected in case the removing failed or no connector is configured to handle the layer.
	 *
	 * @param {object} mPropertyBag - Contains additional information for all the Connectors
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject} mPropertyBag.flexObject - Flex Object to be deleted
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer on which the data should be deleted
	 * @param {string} [mPropertyBag._transport] - The transport ID which will be handled internally, so there is no need to be passed
	 * @returns {Promise} Promise resolving as soon as the writing was completed or rejects in case of an error
	 */
	Storage.remove = function(mPropertyBag) {
		return _executeActionByName("remove", mPropertyBag);
	};

	/**
	 * Update an existing flex data by calling the according update of the connector in charge of the passed layer;
	 * The promise is rejected in case the writing failed or no connector is configured to handle the layer.
	 *
	 * @param {object} mPropertyBag - Contains additional information for all the Connectors
	 * @param {object} mPropertyBag.flexObject - Flex object to be updated
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer on which the data should be updated
	 * @param {string} [mPropertyBag._transport] - The transport ID which will be handled internally, so there is no need to be passed
	 * @returns {Promise<object[]>} Promise resolving as soon as the writing was completed or rejects in case of an error
	 */
	Storage.update = async function(mPropertyBag) {
		const oReturn = await _executeActionByName("update", mPropertyBag);
		if (oReturn?.response && !Array.isArray(oReturn.response)) {
			oReturn.response = [oReturn.response];
		}
		return oReturn;
	};

	/**
	 * @typedef {object} ResetResponseEntry
	 * @property {string} fileName
	 */

	/**
	 * Resets the flex data by calling the according reset of the connector in charge of the passed layer;
	 * The promise is rejected in case the writing failed or no connector is configured to handle the layer.
	 *
	 * @param {object} mPropertyBag - Contains additional information for all the Connectors
	 * @param {string} mPropertyBag.reference - Flexibility reference
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer on which the reset should take place
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} mPropertyBag.changes - Changes of the selected layer and flex reference
	 * @param {string} [mPropertyBag.generator] - Generator with which the changes were created
	 * @param {string[]} [mPropertyBag.selectorIds] - Selector IDs of controls for which the reset should filter
	 * @param {string} [mPropertyBag.changeTypes] - Change types of the changes which should be reset
	 * @param {function(boolean):void} [mPropertyBag.setBusy] - Optional callback invoked to request showing (<code>true</code>) or hiding (<code>false</code>) a busy indicator while the reset is running.
	 *
	 * @returns {Promise<ResetResponseEntry[]>} Resolves as an array after the reset is completed and returns the reset changes; rejects in case of an error
	 */
	Storage.reset = function(mPropertyBag) {
		return _executeActionByName("reset", mPropertyBag);
	};

	/**
	 * Gets the flexibility info for a given application and layer.
	 * The flexibility info is a JSON string that has boolean properties 'isPublishEnabled' and 'isResetEnabled'
	 * that indicate if for the given application and layer a publish and reset shall be enabled, respectively
	 *
	 * @param {object} mPropertyBag - Property bag
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
	 * @param {string} mPropertyBag.reference - Flex reference
	 * @param {string} [mPropertyBag.url] - Configured url for the connector
	 * @returns {Promise<object>} Promise resolves as soon as the writing was completed
	 */
	Storage.getFlexInfo = function(mPropertyBag) {
		return _executeActionByName("getFlexInfo", mPropertyBag);
	};

	Storage.getSeenFeatureIds = function(mPropertyBag) {
		return _executeActionByName("getSeenFeatureIds", mPropertyBag);
	};

	Storage.setSeenFeatureIds = function(mPropertyBag) {
		return _executeActionByName("setSeenFeatureIds", mPropertyBag);
	};

	/**
	 * Deletes all user variants for the given variant management references.
	 *
	 * @param {object} mPropertyBag - Property bag
	 * @param {string} mPropertyBag.flexReference - Flex reference of the app the VM controls belong to
	 * @param {string[]} mPropertyBag.variantManagementReferences - Array of variant management references
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
	 * @returns {Promise<undefined>} Promise that resolves as soon as the deletion was completed
	 */
	Storage.deleteUserVariantsForVM = function(mPropertyBag) {
		return _executeActionByName("deleteUserVariantsForVM", mPropertyBag);
	};

	/**
	 * Gets the variant management context information.
	 * The context information is a JSON object that has boolean property 'lastHitReached'
	 * indicating that the result is paginated and whether there are more contexts that can be fetched from the backend.
	 * The context also contains a JSON object 'types' which has a string property 'type' denoting the type of context (e.g. 'ROLE')
	 * and an array property 'values' containing the id and description of each context.
	 * The context can be filtered by setting the $filter parameter and the next page of results can be retrieved by setting
	 * the $skip parameter.
	 *
	 * @param {object} mPropertyBag - Property bag
	 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
	 * @param {string} mPropertyBag.type - Type of context
	 * @param {string} [mPropertyBag.$skip] - Offset for paginated request
	 * @param {string} [mPropertyBag.$filter] - Filters full raw data
	 * @returns {Promise<object>} Promise resolves as soon as context has been retrieved
	 */
	Storage.getContexts = function(mPropertyBag) {
		return _executeActionByName("getContexts", mPropertyBag);
	};

	/**
	 * Loads the variant management context description in the correct language based on the browser configuration.
	 *
	 * @param {object} mPropertyBag Property bag
	 * @param {string} mPropertyBag.flexObjects Payload for the post request
	 * @returns {Promise<object>} Promise resolves as soon as context descriptions have been retrieved
	 */
	Storage.loadContextDescriptions = function(mPropertyBag) {
		return _executeActionByName("loadContextDescriptions", mPropertyBag);
	};

	/**
	 * Transports all the UI changes and app variant descriptor (if exists) to the target system.
	 *
	 * @param {object} mPropertyBag - Property bag
	 * @param {string} mPropertyBag.url - Configured url for the connector
	 * @param {object} mPropertyBag.transportDialogSettings - Settings for Transport dialog
	 * @param {object} mPropertyBag.transportDialogSettings.rootControl - The root control of the running application
	 * @param {string} mPropertyBag.transportDialogSettings.styleClass - Style class name to be added in the TransportDialog
	 * @param {string} mPropertyBag.layer - Working layer
	 * @param {string} mPropertyBag.reference - Flex reference of the application
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} mPropertyBag.localChanges - Local changes to be published
	 * @param {object[]} [mPropertyBag.appVariantDescriptors] - An array of app variant descriptors which needs to be transported
	 * @returns {Promise} Resolves once all artifacts are successfully transported.
	 * Rejects with a {@link sap.ui.fl.util.CancelError} if the user cancelled the transport selection.
	 * Rejects with the originating error otherwise.
	 */
	Storage.publish = function(mPropertyBag) {
		return _executeActionByName("publish", mPropertyBag);
	};

	Storage.contextBasedAdaptation = {
		create(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "contextBasedAdaptation.create", mPropertyBag));
		},
		reorder(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "contextBasedAdaptation.reorder", mPropertyBag));
		},
		update(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "contextBasedAdaptation.update", mPropertyBag));
		},
		load(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "contextBasedAdaptation.load", mPropertyBag));
		},
		remove(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "contextBasedAdaptation.remove", mPropertyBag));
		}
	};

	Storage.versions = {
		/**
		 * Loads the versions for a given application and layer.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.reference - Flex reference
		 * @param {string} mPropertyBag.limit - Maximum number of required versions
		 * @returns {Promise<sap.ui.fl.Version[]|{versions: sap.ui.fl.Version[], hasUnpublishedContent: boolean}>}
		 * Promise resolving with the loaded versions. Connectors talking to a backend that delivers additional
		 * version information resolve with an object carrying the <code>versions</code> list and the
		 * <code>hasUnpublishedContent</code> flag indicating unpublished content, such as version metadata changes
		 * or Key User App Variants; other connectors resolve with a bare list of versions;
		 * rejects if an error occurs or the layer does not support draft handling
		 */
		load(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "versions.load", mPropertyBag));
		},

		/**
		 * Activates the draft for a given application and layer.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.reference - Flex reference
		 * @param {string} mPropertyBag.title - Title of the to be activated version
		 * @returns {Promise<sap.ui.fl.Version>} Promise resolving with the activated version;
		 * rejects if an error occurs or the layer does not support draft handling
		 */
		activate(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "versions.activate", mPropertyBag));
		},

		/**
		 * Discards the draft for a given application and layer.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.reference - Flex reference
		 * @returns {Promise} Promise resolving after the draft is discarded;
		 * rejects if an error occurs or the layer does not support draft handling
		 */
		discardDraft(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "versions.discardDraft", mPropertyBag));
		},

		publish(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "versions.publish", mPropertyBag));
		},

		/**
		 * Updates the metadata (<code>title</code>, <code>comment</code>, <code>isHidden</code>) of already activated versions.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.reference - Flex reference
		 * @param {object} mPropertyBag.updatedVersions - Map of version IDs to the metadata properties
		 * (<code>title</code>, <code>comment</code>, <code>isHidden</code>) that should be changed; only the changed properties are sent
		 * @returns {Promise} Resolves after the version metadata was updated;
		 * rejects if an error occurs or the layer does not support versioning
		 */
		update(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "versions.update", mPropertyBag));
		}
	};

	Storage.translation = {
		/**
		 * Gets the source languages for the given application.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.reference - Flexibility reference
		 * @returns {Promise} Resolving after the languages are retrieved;
		 * rejects if an error occurs
		 */
		getSourceLanguages(mPropertyBag) {
			// TODO: cache the request & invalidate it in case of a writing operation
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "translation.getSourceLanguages", mPropertyBag));
		},

		/**
		 * Gets the translatable texts for the given source & target language for the given application
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {string} mPropertyBag.sourceLanguage - Source language for which the request should be made
		 * @param {string} mPropertyBag.targetLanguage - Target language for which the request should be made
		 * @param {string} mPropertyBag.reference - Flexibility reference
		 * @returns {Promise} Resolving after the languages are retrieved;
		 * rejects if an error occurs
		 */
		getTexts(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "translation.getTexts", mPropertyBag));
		},

		/**
		 * Uploads an XLIFF file.
		 *
		 * @param {object} mPropertyBag - Property bag
		 * @param {sap.ui.fl.Layer} mPropertyBag.layer - Layer
		 * @param {object} mPropertyBag.payload - The file to be uploaded
		 * @returns {Promise} Resolves after the file was uploaded;
		 * rejects if an error occurs or the parameter is missing
		 */
		postTranslationTexts(mPropertyBag) {
			return StorageUtils.getWriteConnectors()
			.then(_executeActionByName.bind(undefined, "translation.postTranslationTexts", mPropertyBag));
		}
	};

	return Storage;
});
