/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/ui/core/Lib"
], function(
	Lib
) {
	"use strict";

	let pLibraryLoaded;
	let oFrontendActions;
	let aBoundActions;
	let oStatusReporter;
	let bStatusReporterConfigured = false;

	function ensureLibraryLoaded() {
		pLibraryLoaded ||= Lib.load({ name: "sap.ui.rta" })
		.then(() => new Promise((resolve, reject) => {
			sap.ui.require(["sap/ui/rta/util/ai/FrontendActions"], resolve, reject);
		}))
		.then((FrontendActions) => {
			oFrontendActions = FrontendActions;
			if (bStatusReporterConfigured) {
				FrontendActions.setStatusReporter(oStatusReporter);
			}
			return FrontendActions;
		})
		.catch((oError) => {
			// UI5 caches failed modules and library preloads. Keep the rejection instead of
			// pretending a subsequent action can retry without resetting the shared loader.
			throw new Error("Frontend actions could not be loaded. Reload the application before trying again.", {
				cause: oError
			});
		});
		return pLibraryLoaded;
	}

	const fnFrontendAction = (sName) => async (...aArgs) => {
		const FrontendActions = await ensureLibraryLoaded();
		return FrontendActions[sName](...aArgs);
	};

	/**
	 * Lightweight, consumer-agnostic facade for the RTA frontend actions.
	 * Loading this module and discovering its actions does not load the sap.ui.rta library
	 * or its implementation modules. Each action ensures the library is loaded before
	 * delegating to {@link sap.ui.rta.util.ai.FrontendActions}.
	 * If library or implementation loading fails, action calls reject with an error
	 * requiring an application reload. The original loading error is retained as its cause.
	 *
	 * Action descriptors use the stable contract names <code>com.sap.ui.flex.&lt;name&gt;.v1</code>
	 * and can all be registered before RTA is needed. Registration with a transport
	 * (e.g. Joule or the FLP shell) remains the consumer's responsibility.
	 *
	 * @namespace
	 * @alias sap.ui.rta.api.FrontendActionsAPI
	 * @since 1.153
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	const FrontendActionsAPI = {
		/**
		 * Configures the action status reporter without triggering library loading.
		 * The reporter is applied when the implementation loads, or immediately if already loaded.
		 * Pass a falsy value to restore the default on-screen reporter.
		 *
		 * @param {object} [oReporter] Reporter with the hooks <code>setAgentName</code>,
		 * <code>getAgentName</code>, <code>setStatus</code>, <code>highlightOverlay</code>
		 * and <code>removeBlockingOverlay</code>. Missing hooks fall back to no-ops.
		 * @private
		 * @ui5-restricted sap.ui.rta
		 */
		setStatusReporter(oReporter) {
			oStatusReporter = oReporter;
			bStatusReporterConfigured = true;
			oFrontendActions?.setStatusReporter(oReporter);
		},

		/**
		 * Predefined silent reporter, usable before RTA is loaded.
		 *
		 * @type {object}
		 * @private
		 * @ui5-restricted sap.ui.rta
		 */
		NoopStatusReporter: Object.freeze({
			setAgentName() {},
			getAgentName() { return ""; },
			setStatus() {},
			highlightOverlay() {},
			removeBlockingOverlay() {}
		}),

		/**
		 * Returns all available frontend actions without loading the RTA library.
		 * The descriptors are cached to retain stable function references.
		 *
		 * @returns {Promise<object[]>} Frontend-action descriptors
		 * @private
		 * @ui5-restricted sap.ui.rta
		 */
		getAvailableFrontendActions() {
			aBoundActions ||= [
				"startRTA",
				"getOverlaysInformation",
				"callAction",
				"getContext",
				"saveChanges",
				"saveAndReloadApp",
				"saveAndActivateChanges",
				"getApplicationInfo",
				"stopRTA",
				"cleanup"
			].map((sName) => ({
				// eslint-disable-next-line camelcase -- Stable frontend-action contract field.
				frontend_action_name: `com.sap.ui.flex.${sName}.v1`,
				"function": FrontendActionsAPI[sName]
			}));
			return Promise.resolve(aBoundActions);
		},

		// Keep named wrappers for direct consumers such as TestAutomationAPI, which also
		// uses the wait helpers that are not advertised as frontend-action descriptors.
		startRTA: fnFrontendAction("startRTA"),
		getOverlaysInformation: fnFrontendAction("getOverlaysInformation"),
		callAction: fnFrontendAction("callAction"),
		getContext: fnFrontendAction("getContext"),
		saveChanges: fnFrontendAction("saveChanges"),
		saveAndReloadApp: fnFrontendAction("saveAndReloadApp"),
		saveAndActivateChanges: fnFrontendAction("saveAndActivateChanges"),
		getApplicationInfo: fnFrontendAction("getApplicationInfo"),
		stopRTA: fnFrontendAction("stopRTA"),
		waitForPendingActions: fnFrontendAction("waitForPendingActions"),
		waitForCommandExecutionResult: fnFrontendAction("waitForCommandExecutionResult"),
		cleanup: fnFrontendAction("cleanup")
	};

	return FrontendActionsAPI;
});
