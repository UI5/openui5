/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/ui/fl/initial/_internal/FlexInfoSession",
	"sap/ui/fl/initial/_internal/Settings",
	"sap/ui/fl/initial/api/Version",
	"sap/ui/fl/write/_internal/Storage",
	"sap/ui/fl/write/api/FeaturesAPI",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/BindingMode"
], function(
	FlexInfoSession,
	Settings,
	Version,
	Storage,
	FeaturesAPI,
	JSONModel,
	BindingMode
) {
	"use strict";

	var _mInstances = {};
	// TODO: Currently the limit parameter is mandatory, as soon as this is changed we can remove the parameter from the backend request
	// The model size limit still needs to be adjusted, as it's 100 by default
	var MODEL_SIZE_LIMIT = 9999;
	// Limiting the data requested from the back end but one additional version is requested to
	// ensure sufficient data is present even if a draft was returned and later discarded
	var BACKEND_REQUEST_LIMIT = MODEL_SIZE_LIMIT + 1;

	function createModel(mPropertyBag) {
		var oModel = _prepareVersionsModel(mPropertyBag);
		oModel.setDefaultBindingMode(BindingMode.OneWay);
		oModel.setSizeLimit(MODEL_SIZE_LIMIT);
		// TODO: currently called by sap.ui.rta.RuntimeAuthoring but should be by a ChangesState
		oModel.setDirtyChanges = function(bDirtyChanges) {
			oModel.setProperty("/dirtyChanges", bDirtyChanges);
			oModel.updateDraftVersion();
			oModel.updateBindings(true);
		};

		oModel.updateDraftVersion = function() {
			var aVersions = oModel.getProperty("/versions");
			var bVersioningEnabled = oModel.getProperty("/versioningEnabled");
			var bDirtyChanges = oModel.getProperty("/dirtyChanges");
			var bBackendDraft = oModel.getProperty("/backendDraft");
			var bDraftAvailable = bVersioningEnabled && (bDirtyChanges || bBackendDraft);
			oModel.setProperty("/draftAvailable", bDraftAvailable);

			if (bDirtyChanges) {
				oModel.setProperty("/displayedVersion", Version.Number.Draft);
			}

			// add draft
			if (!_doesDraftExistInVersions(aVersions) && bDraftAvailable) {
				aVersions.splice(0, 0, { version: Version.Number.Draft, type: Version.Type.Draft, filenames: [], isPublished: false });
			}

			// remove draft
			if (_doesDraftExistInVersions(aVersions) && !bDraftAvailable) {
				aVersions.shift();
				oModel.setProperty("/displayedVersion", oModel.getProperty("/persistedVersion"));
			}

			var bActivateEnabled = oModel.getProperty("/displayedVersion") !== oModel.getProperty("/activeVersion");
			oModel.setProperty("/activateEnabled", bActivateEnabled);
			oModel.updatePublishVersionEnabled();
		};

		// Keeps /publishVersionEnabled in sync with the current model state so the toolbar can bind against
		// it directly. Publishing is only enabled while the latest activated version is displayed and there
		// is something left to publish, so this must run whenever the displayed/active version, the versions'
		// published state or the unpublished content flag change.
		oModel.updatePublishVersionEnabled = () => {
			oModel.setProperty("/publishVersionEnabled", isPublishVersionEnabled(
				oModel.getProperty("/versions"),
				oModel.getProperty("/displayedVersion"),
				oModel.getProperty("/activeVersion"),
				oModel.getProperty("/hasUnpublishedContent")
			));
		};
		return oModel;
	}

	function isPublishVersionEnabled(aVersions, sDisplayedVersion, sActiveVersion, bHasUnpublishedContent) {
		// Publishing runs from the latest activated version and publishes all non-published versions onwards,
		// so it is only enabled while that version is displayed and something is left to publish: an activated
		// (non-draft) version that is not yet published, or other unpublished content, such as version metadata
		// changes (title/comment/hiding) or Key User App Variants.
		if (sDisplayedVersion !== sActiveVersion || sActiveVersion === Version.Number.Original) {
			return false;
		}
		const bHasUnpublishedVersion = aVersions.some((oVersion) => {
			return oVersion.version !== Version.Number.Draft && oVersion.isPublished === false;
		});
		return bHasUnpublishedVersion || !!bHasUnpublishedContent;
	}

	function _isVersionFromOtherSystem(oVersion) {
		const { sourceSystem: sSourceSystem, sourceClient: sSourceClient } = oVersion;
		// Without source information the version was created in the current system
		if (!sSourceSystem || !sSourceClient) {
			return false;
		}
		const oSettings = Settings.getInstanceOrUndef();
		// Without settings the origin cannot be determined, so further changes are not allowed
		if (!oSettings) {
			return true;
		}
		const sSystem = oSettings.getSystem();
		const sClient = oSettings.getClient();
		if (!sSystem || !sClient) {
			return false;
		}
		return sSourceSystem !== sSystem || sSourceClient !== sClient;
	}

	function _prepareVersionsModel(mPropertyBag) {
		var sPersistedBasisForDisplayedVersion;
		var sActiveVersion = Version.Number.Original;
		var aVersions = mPropertyBag.versions;
		var oVersionsModel = mPropertyBag.versionsModel;
		var bBackendDraft = _doesDraftExistInVersions(aVersions);
		var bHasUnpublishedContent = !!mPropertyBag.hasUnpublishedContent;
		var aDraftFilenames = [];

		if (aVersions.length > 0) {
			sPersistedBasisForDisplayedVersion = aVersions[0].version;
		} else {
			sPersistedBasisForDisplayedVersion = Version.Number.Original;
		}

		aVersions.forEach(function(oVersion) {
			oVersion.isFromOtherSystem = _isVersionFromOtherSystem(oVersion);
			if (oVersion.version === Version.Number.Draft) {
				oVersion.type = Version.Type.Draft;
				oVersion.isPublished = false;
				aDraftFilenames = oVersion.filenames;
			} else if (sActiveVersion === Version.Number.Original) {
				// no active version found yet; the first non-draft version is always the active version
				oVersion.type = Version.Type.Active;
				sActiveVersion = oVersion.version;
			} else {
				oVersion.type = Version.Type.Inactive;
			}
		});

		if (oVersionsModel) {
			oVersionsModel.setProperty("/publishVersionEnabled", isPublishVersionEnabled(
				aVersions, sPersistedBasisForDisplayedVersion, sActiveVersion, bHasUnpublishedContent
			));
			oVersionsModel.setProperty("/hasUnpublishedContent", bHasUnpublishedContent);
			oVersionsModel.setProperty("/versioningEnabled", mPropertyBag.versioningEnabled);
			oVersionsModel.setProperty("/versions", aVersions);
			oVersionsModel.setProperty("/backendDraft", bBackendDraft);
			oVersionsModel.setProperty("/dirtyChanges", false);
			oVersionsModel.setProperty("/draftAvailable", bBackendDraft);
			oVersionsModel.setProperty("/activateEnabled", bBackendDraft);
			oVersionsModel.setProperty("/activeVersion", sActiveVersion);
			oVersionsModel.setProperty("/persistedVersion", sPersistedBasisForDisplayedVersion);
			oVersionsModel.setProperty("/displayedVersion", sPersistedBasisForDisplayedVersion);
			oVersionsModel.setProperty("/draftFilenames", aDraftFilenames);
			oVersionsModel.updateBindings(true);
		} else {
			// when a standalone app switch the version it always trigger a hard reload there the session version is needed
			var oFlexInfoSession = FlexInfoSession.getByReference(mPropertyBag.reference);
			var sInitialDisplayedVersion = oFlexInfoSession.version || sPersistedBasisForDisplayedVersion;
			return new JSONModel({
				publishVersionEnabled: isPublishVersionEnabled(
					aVersions, sInitialDisplayedVersion, sActiveVersion, bHasUnpublishedContent
				),
				hasUnpublishedContent: bHasUnpublishedContent,
				versioningEnabled: mPropertyBag.versioningEnabled,
				versions: aVersions,
				backendDraft: bBackendDraft,
				dirtyChanges: false,
				draftAvailable: bBackendDraft,
				activateEnabled: bBackendDraft,
				activeVersion: sActiveVersion,
				persistedVersion: sInitialDisplayedVersion,
				displayedVersion: sInitialDisplayedVersion,
				draftFilenames: aDraftFilenames
			});
		}

		return oVersionsModel;
	}

	function _doesDraftExistInVersions(aVersions) {
		return aVersions.some(function(oVersion) {
			return oVersion.version === Version.Number.Draft;
		});
	}

	// The versions connector response is either a bare array (local connectors, legacy format and test
	// stubs) or an object carrying the versions list plus additional information delivered with the same
	// request, such as hasUnpublishedContent. Normalize both shapes to a consistent object.
	function normalizeVersionsResponse(vResponse) {
		if (Array.isArray(vResponse)) {
			return { versions: vResponse, hasUnpublishedContent: false };
		}
		return {
			versions: vResponse.versions || [],
			hasUnpublishedContent: !!vResponse.hasUnpublishedContent
		};
	}

	function _updateVersionModelWhenDiscardOrActivate(oModel, iNewVersion) {
		oModel.setProperty("/backendDraft", false);
		oModel.setProperty("/dirtyChanges", false);
		oModel.setProperty("/draftAvailable", false);
		oModel.setProperty("/activateEnabled", false);
		oModel.setProperty("/displayedVersion", iNewVersion);
		oModel.setProperty("/persistedVersion", iNewVersion);
		oModel.updatePublishVersionEnabled();
		oModel.updateBindings(true);
	}

	/**
	 *
	 *
	 * @namespace sap.ui.fl.write._internal.Versions
	 * @since 1.74
	 * @version ${version}
	 * @private
	 * @ui5-restricted sap.ui.fl
	 */
	var Versions = {};

	/**
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @returns {sap.ui.model.json.JSONModel} Model containing version data like <code>versions</code>,
	 *  <code>dirtyChanges</code> and <code>backendDraft</code>
	 * rejects if an error occurs or the layer does not support draft handling
	 */
	Versions.initialize = async function(mPropertyBag) {
		var sReference = mPropertyBag.reference;
		var sLayer = mPropertyBag.layer;
		mPropertyBag.limit = BACKEND_REQUEST_LIMIT;

		const bVersionsEnabled = await FeaturesAPI.isVersioningEnabled(sLayer);
		// TODO: similar to ContextBasedAdaptationsAPI this could also be moved outside
		if (_mInstances && _mInstances[sReference] && _mInstances[sReference][sLayer]) {
			return _mInstances[sReference][sLayer];
		}
		var aVersionsPromise = bVersionsEnabled ? Storage.versions.load(mPropertyBag) : Promise.resolve([]);
		return aVersionsPromise
		.then(function(vVersionsResponse) {
			const oNormalizedResponse = normalizeVersionsResponse(vVersionsResponse);
			mPropertyBag.versioningEnabled = bVersionsEnabled;
			mPropertyBag.versions = oNormalizedResponse.versions;
			mPropertyBag.hasUnpublishedContent = oNormalizedResponse.hasUnpublishedContent;
			return createModel(mPropertyBag);
		})
		.then(function(oModel) {
			_mInstances[sReference] ||= {};
			_mInstances[sReference][sLayer] ||= {};
			_mInstances[sReference][sLayer] = oModel;
			return _mInstances[sReference][sLayer];
		});
	};

	/**
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @returns {sap.ui.model.json.JSONModel} Model containing version data like <code>versions</code>,
	 *  <code>dirtyChanges</code> and <code>backendDraft</code>
	 * throws an error if versions were not initialized for the given reference and layer
	 */
	Versions.getVersionsModel = function(mPropertyBag) {
		var sReference = mPropertyBag.reference;
		var sLayer = mPropertyBag.layer;

		if (!Versions.hasVersionsModel(mPropertyBag)) {
			throw Error(`Versions Model for reference '${sReference}' and layer '${sLayer}' were not initialized.`);
		}
		return _mInstances[sReference][sLayer];
	};

	Versions.hasVersionsModel = function(mPropertyBag) {
		var sReference = mPropertyBag.reference;
		var sLayer = mPropertyBag.layer;
		return !!(_mInstances[sReference] && _mInstances[sReference][sLayer]);
	};

	Versions.clearInstances = function() {
		_mInstances = {};
	};

	Versions.updateAfterSave = async function(mPropertyBag) {
		const oVersionsProperties = {
			reference: mPropertyBag.reference,
			layer: mPropertyBag.layer
		};
		if (mPropertyBag.backendResponse?.response?.length > 0) {
			const aDraftFilenames = mPropertyBag.backendResponse.response.map((oChange) => oChange.fileName);
			oVersionsProperties.draftFilenames = aDraftFilenames;
			Versions.onAllChangesSaved(oVersionsProperties);
			// When activating a new version or saving a new draft the request has to be made with the new version as parameter
			const oFlexInfo = FlexInfoSession.getByReference(oVersionsProperties.reference);
			oFlexInfo.version = mPropertyBag.version;
			FlexInfoSession.setByReference(oFlexInfo, oVersionsProperties.reference);
		} else {
			// need to update version model when condensing send post request with a delete change and
			// afterwards call flex/data request with right version parameter
			await Versions.updateModelFromBackend(oVersionsProperties);
			const oModel = Versions.getVersionsModel(mPropertyBag);
			const sDisplayedVersion = oModel.getProperty("/displayedVersion");
			const sActiveVersion = oModel.getProperty("/activeVersion");
			const oFlexInfo = FlexInfoSession.getByReference(oVersionsProperties.reference);
			oFlexInfo.version = sDisplayedVersion === sActiveVersion ? undefined : sDisplayedVersion;
			FlexInfoSession.setByReference(oFlexInfo, oVersionsProperties.reference);
		}
	};

	/**
	 * Update version model with backend information.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @returns {Promise<sap.ui.fl.Version>} Promise resolving with the updated version model for the application from the backend
	 */
	Versions.updateModelFromBackend = function(mPropertyBag) {
		if (Versions.hasVersionsModel(mPropertyBag) && Versions.getVersionsModel(mPropertyBag).getProperty("/versioningEnabled")) {
			mPropertyBag.limit = BACKEND_REQUEST_LIMIT;
			return Storage.versions.load(mPropertyBag)
			.then(function(vVersionsResponse) {
				var oNormalizedResponse = normalizeVersionsResponse(vVersionsResponse);
				var oVersionsModel = Versions.getVersionsModel(mPropertyBag);
				mPropertyBag.versioningEnabled = oVersionsModel.getProperty("/versioningEnabled");
				mPropertyBag.versions = oNormalizedResponse.versions;
				mPropertyBag.hasUnpublishedContent = oNormalizedResponse.hasUnpublishedContent;
				mPropertyBag.versionsModel = oVersionsModel;
				return _prepareVersionsModel(mPropertyBag);
			});
		}
		return undefined;
	};

	/**
	 * Updates dirty changes and the backendDraft property of the model after a save was performed.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested (this reference must not contain the ".Component" suffix)
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @param {boolean} [mPropertyBag.contextBasedAdaptation] - Parameter that indicates whether or not a new backend draft was triggered via contextBasedAdaptationsAPI
	 * @param {array} [mPropertyBag.draftFilenames] - Array with filesnames which was saved as draft
	 */
	Versions.onAllChangesSaved = function(mPropertyBag) {
		const oModel = Versions.getVersionsModel(mPropertyBag);
		const bVersioningEnabled = oModel.getProperty("/versioningEnabled");
		const bDirtyChanges = oModel.getProperty("/dirtyChanges");
		const aDraftFilenames = oModel.getProperty("/draftFilenames");
		oModel.setProperty("/draftFilenames", aDraftFilenames.concat(mPropertyBag.draftFilenames));
		oModel.setProperty("/dirtyChanges", true);
		oModel.setProperty("/backendDraft", bVersioningEnabled && bDirtyChanges || !!mPropertyBag.contextBasedAdaptation);
		oModel.updateDraftVersion();
		// Save can happen without a reload and the model must be kept up-to-date
		oModel.setProperty("/persistedVersion", Version.Number.Draft);
		oModel.updateBindings(true);
		// Set the Flex InfoSession version to draft "0"
		const oFlexInfo = FlexInfoSession.getByReference(mPropertyBag.reference);
		oFlexInfo.version = Version.Number.Draft;
		FlexInfoSession.setByReference(oFlexInfo, mPropertyBag.reference);
	};

	/**
	 * (Re-)activates a version.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested (this reference must not contain the ".Component" suffix)
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @param {string} mPropertyBag.title - Title of the to be activated version
	 * @param {string} mPropertyBag.appComponent - Application Component
	 * @param {string} mPropertyBag.displayedVersion - Id of the displayed version
	 * @param {string} [mPropertyBag.comment] - Comment for the to be activated version
	 * @returns {Promise<sap.ui.fl.Version>} Promise resolving with the updated list of versions for the application
	 * when the version was activated;
	 * rejects if an error occurs, the layer does not support draft handling, there is unsaved content, there is no draft to activate or
	 * when the displayed version is already active
	 */
	Versions.activate = function(mPropertyBag) {
		var oModel = Versions.getVersionsModel(mPropertyBag);
		var aVersions = oModel.getProperty("/versions");
		var bDraftExists = _doesDraftExistInVersions(aVersions);
		var sActiveVersion = oModel.getProperty("/activeVersion");
		if (mPropertyBag.displayedVersion === sActiveVersion) {
			return Promise.reject(new Error("Version is already active"));
		}
		mPropertyBag.version = mPropertyBag.displayedVersion;
		mPropertyBag.isHidden = false;

		return Storage.versions.activate(mPropertyBag)
		.then(function(oVersion) {
			aVersions.forEach(function(oVersionEntry) {
				oVersionEntry.type = Version.Type.Inactive;
			});
			oVersion.type = Version.Type.Active;
			oVersion.isPublished = false;
			oVersion.isFromOtherSystem = _isVersionFromOtherSystem(oVersion);
			if (bDraftExists) {
				aVersions.shift();
			}
			aVersions.splice(0, 0, oVersion);
			oModel.setProperty("/activeVersion", oVersion.version);
			oModel.setProperty("/draftFilenames", []);
			// _updateVersionModelWhenDiscardOrActivate recomputes /publishVersionEnabled for the now active version
			_updateVersionModelWhenDiscardOrActivate(oModel, oVersion.version);
		});
	};

	/**
	 * Discards the draft for a given application and layer; dirty changes are only.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested (this reference must not contain the ".Component" suffix)
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @param {boolean} [mPropertyBag.discardDraftAndKeepActiveVersion] - discard draft and keep active version
	 * @returns {Promise<object>} Promise resolving to an object to indicate if a discarding took place on backend side and/or dirty changes were discarded;
	 * rejects if an error occurs or the layer does not support draft handling
	 */
	Versions.discardDraft = function(mPropertyBag) {
		var oModel = Versions.getVersionsModel(mPropertyBag);
		var bBackendDraftExists = oModel.getProperty("/backendDraft");
		var oDiscardPromise = bBackendDraftExists ? Storage.versions.discardDraft(mPropertyBag) : Promise.resolve();

		return oDiscardPromise.then(function() {
			var aVersions = oModel.getProperty("/versions");
			aVersions.shift();
			let sDisplayedVersion = oModel.getProperty("/activeVersion");
			if (mPropertyBag.discardDraftAndKeepActiveVersion) {
				sDisplayedVersion = oModel.getProperty("/displayedVersion");
			}
			_updateVersionModelWhenDiscardOrActivate(oModel, sDisplayedVersion);
			return {
				backendChangesDiscarded: bBackendDraftExists
			};
		});
	};

	/**
	 * Publishes a version.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested (this reference must not contain the ".Component" suffix)
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @param {string} mPropertyBag.version - The number of the version to be published
	 * @param {function(boolean):void} [mPropertyBag.setBusy] - Optional callback invoked by the connector to request showing (<code>true</code>) or hiding (<code>false</code>) a busy indicator.
	 * The connector decides when to call it (e.g. an ABAP connector calls it after the transport selection dialog closes).
	 * @returns {Promise} Resolves when the version was published.
	 * Rejects with a {@link sap.ui.fl.util.CancelError} if the user cancelled the publish flow.
	 * Rejects with the originating error otherwise.
	 */
	Versions.publish = function(mPropertyBag) {
		var oModel = Versions.getVersionsModel({
			reference: mPropertyBag.reference,
			layer: mPropertyBag.layer
		});
		return Storage.versions.publish(mPropertyBag)
		.then(function() {
			oModel.setProperty("/hasUnpublishedContent", false);
			// Publishing always runs from the latest activated version and publishes all non-published
			// versions onwards, so every activated version is now published. A draft stays unpublished.
			oModel.getProperty("/versions").forEach(function(oVersion) {
				if (oVersion.version !== Version.Number.Draft) {
					oVersion.isPublished = true;
				}
			});
			oModel.updatePublishVersionEnabled();
			oModel.updateBindings(true);
		});
	};

	/**
	 * Updates the metadata (title, comment, hiding) of already activated versions and reflects the change in the model.
	 *
	 * @param {object} mPropertyBag - Property Bag
	 * @param {string} mPropertyBag.reference - ID of the application for which the versions are requested (this reference must not contain the ".Component" suffix)
	 * @param {string} mPropertyBag.layer - Layer for which the versions should be retrieved
	 * @param {object} mPropertyBag.updatedVersions - Map of version IDs to the metadata properties
	 * (<code>title</code>, <code>comment</code>, <code>isHidden</code>) that should be changed; only the changed properties are sent
	 * @returns {Promise} Resolves once the version metadata was updated in the backend and the model;
	 * rejects if an error occurs or the layer does not support draft handling
	 */
	Versions.updateVersion = async function(mPropertyBag) {
		const oModel = Versions.getVersionsModel(mPropertyBag);
		await Storage.versions.update(mPropertyBag);
		const aVersions = oModel.getProperty("/versions");
		const aMetadataProperties = ["title", "comment", "isHidden"];
		Object.entries(mPropertyBag.updatedVersions).forEach(function([sVersionId, oMetadata]) {
			const oVersion = aVersions.find(function(oCurrentVersion) {
				return oCurrentVersion.version === sVersionId;
			});
			// the connector only updates already activated versions, so drafts must not be touched in the model either
			if (oVersion && oVersion.version !== Version.Number.Draft) {
				aMetadataProperties.forEach(function(sProperty) {
					if (oMetadata[sProperty] !== undefined) {
						oVersion[sProperty] = oMetadata[sProperty];
					}
				});
			}
		});
		oModel.setProperty("/hasUnpublishedContent", true);
		oModel.updatePublishVersionEnabled();
		oModel.updateBindings(true);
	};

	return Versions;
});
