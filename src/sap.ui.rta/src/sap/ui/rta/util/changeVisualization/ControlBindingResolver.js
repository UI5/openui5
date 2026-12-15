/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/ui/base/BindingInfo",
	"sap/ui/base/ManagedObject",
	"sap/ui/fl/Utils"
], function(
	BindingInfo,
	ManagedObject,
	FlUtils
) {
	"use strict";

	// Helper class to resolve bindings
	var HelperControl = ManagedObject.extend("sap.ui.rta.util.changeVisualization.HelperControl", {
		metadata: {
			library: "sap.ui.rta",
			properties: {
				resolved: {
					type: "any"
				}
			}
		}
	});

	function getBindingInfo(vValue, oReferenceControl) {
		const oView = FlUtils.getViewForControl(oReferenceControl);
		const oController = oView && oView.getController();
		if (!FlUtils.isBinding(vValue, oController)) {
			return undefined;
		}
		return typeof vValue === "string"
			? BindingInfo.parse(vValue, oController)
			: { ...vValue };
	}

	function createHelper(oBindingInfo, oReferenceControl, mModels = {}) {
		const oHelperControl = new HelperControl();
		try {
			const aParts = oBindingInfo.parts || [oBindingInfo];
			for (const oBindingPart of aParts) {
				const sModelName = oBindingPart.model;
				const oModel = Object.hasOwn(mModels, sModelName) ? mModels[sModelName] : oReferenceControl.getModel(sModelName);
				oHelperControl.setModel(oModel, sModelName);
				oHelperControl.setBindingContext(oReferenceControl.getBindingContext(sModelName), sModelName);
			}
			oHelperControl.bindProperty("resolved", oBindingInfo);
			return oHelperControl;
		} catch (oError) {
			oHelperControl.destroy();
			throw oError;
		}
	}

	/**
	 * Resolves bindings synchronously by copying model and binding context information
	 * from a given reference control.
	 *
	 * @param {object|string} vValue - Binding string or binding object
	 * @param {sap.ui.core.Control} oReferenceControl - Control to copy binding information from
	 * @returns {any} - Resolved value
	 *
	 * @since 1.140
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	function resolve(vValue, oReferenceControl) {
		const oBindingInfo = getBindingInfo(vValue, oReferenceControl);
		if (!oBindingInfo) {
			return undefined;
		}

		const oHelperControl = createHelper(oBindingInfo, oReferenceControl);
		try {
			return oHelperControl.getResolved();
		} finally {
			oHelperControl.destroy();
		}
	}

	/**
	 * Resolves a binding asynchronously, optionally using externally supplied models.
	 * Supplied models override the reference control's models and remain owned by the caller.
	 * Binding contexts are copied from the reference control and apply to its models;
	 * bindings against a different supplied model should use absolute paths.
	 * The temporary helper is never rendered
	 * and is destroyed on both success and failure.
	 *
	 * @param {object|string} vValue - Binding string or binding object
	 * @param {sap.ui.core.Control} oReferenceControl - Control to copy binding information from
	 * @param {Object<string, sap.ui.model.Model>} [mModels] - Models keyed by model name
	 * @returns {Promise<any>} - Resolved value
	 * @since 1.156
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	async function resolveAsync(vValue, oReferenceControl, mModels) {
		const oBindingInfo = getBindingInfo(vValue, oReferenceControl);
		if (!oBindingInfo) {
			return undefined;
		}

		const oHelperControl = createHelper(oBindingInfo, oReferenceControl, mModels);
		try {
			const oBinding = oHelperControl.getBinding("resolved");
			// OData V4 property values, including composite/expression binding parts, may be asynchronous.
			const aBindings = oBinding?.getBindings?.() || (oBinding ? [oBinding] : []);
			await Promise.all(aBindings.map((oPartBinding) => oPartBinding.requestValue?.()));
			return oHelperControl.getResolved();
		} finally {
			oHelperControl.destroy();
		}
	}

	/**
	 * Utilities to resolve bindings against the models and binding contexts of a reference control.
	 *
	 * @namespace sap.ui.rta.util.changeVisualization.ControlBindingResolver
	 * @author SAP SE
	 * @version ${version}
	 * @since 1.140
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	return {
		resolve,
		resolveAsync
	};
});
