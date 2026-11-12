/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/ui/fl/apply/_internal/flexState/compVariants/CompVariantManagementState",
	"sap/ui/fl/apply/_internal/flexState/compVariants/Utils",
	"sap/ui/fl/apply/_internal/flexState/FlexState",
	"sap/ui/fl/initial/_internal/Loader",
	"sap/ui/fl/initial/_internal/ManifestUtils",
	"sap/ui/fl/initial/_internal/Storage",
	"sap/ui/fl/Utils",
	"sap/ui/fl/apply/_internal/init"
], (
	CompVariantManagementState,
	CompVariantUtils,
	FlexState,
	Loader,
	ManifestUtils,
	Storage,
	Utils
) => {
	"use strict";

	/**
	 * Object containing data for a SmartVariantManagement control.
	 *
	 * @typedef {object} sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.Response
	 * @property {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} variants - Variants for the control
	 * @property {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} changes - Changes on variants for the control
	 * @property {sap.ui.fl.apply._internal.flexObjects.FlexObject | undefined} defaultVariant - DefaultVariant change to be applied
	 * @property {sap.ui.fl.apply._internal.flexObjects.FlexObject | undefined} standardVariant - StandardVariant change to be applied
	 * @since 1.83
	 * @private
	 * @ui5-restricted sap.ui.comp
	 */

	/**
	 * Provides an API to handle specific functionalities for the <code>sap.ui.comp</code> library.
	 *
	 * @namespace sap.ui.fl.apply.api.SmartVariantManagementApplyAPI
	 * @since 1.69.0
	 * @private
	 * @ui5-restricted sap.ui.comp
	 */
	var SmartVariantManagementApplyAPI = /** @lends sap.ui.fl.apply.api.SmartVariantManagementApplyAPI */{
		/**
		 * @typedef {object} sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.LoadVariantsInput
		 * @param {string} id - ID of the variant
		 * @param {string} name - Title of the variant
		 * @param {boolean} [favorite=false] - Flag if the favorite property should be set
		 * @param {boolean} [executeOnSelection=false] - Flag if the favorite property should be set
		 * @param {object} [content={}] - Filter values of the variant
		 *
		 * @private
		 * @ui5-restricted
		 */

		/**
		 * @typedef {object} sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.LoadVariantsResponse
		 * @property {sap.ui.fl._internal.flexObjects.Variant} standardVariant - The instance of the passed or exchanged standard variant
		 * @property {sap.ui.fl._internal.flexObjects.Variant[]} variants - instances of the passed, loaded and changed variants
		 * @property {string} defaultVariantId - ID of the default variant
		 *
		 * @private
		 * @ui5-restricted sap.ui.comp
		 */

		/**
		 * Calls the back end asynchronously and fetches all {@link sap.ui.fl.apply._internal.flexObjects.FlexObject}s
		 * and variants pointing to this control.
		 *
		 * @param {object} mPropertyBag - Object with parameters as properties
		 * @param {sap.ui.comp.smartvariants.SmartVariantManagement|
		 * 	sap.ui.comp.smartfilterbar.SmartFilterBar|
		 * 	sap.ui.comp.smarttable.SmartTable|
		 * 	sap.ui.comp.smartchart.SmartChart} mPropertyBag.control - Variant management control to load variants for
		 * @param {sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.LoadVariantsInput} mPropertyBag.standardVariant - The standard variant of the control;
		 * a standard variant is created into the response but may be replaced later if data is loaded afterward
		 * instructing the SVM to do so
		 * @param {sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.LoadVariantsInput[]} mPropertyBag.variants - Variant data from other data providers like an OData service
		 * @returns {Promise<sap.ui.fl.apply.api.SmartVariantManagementApplyAPI.LoadVariantsResponse>} Object with the standard variant and the variants
		 *
		 * @private
		 * @ui5-restricted sap.ui.comp
		 */
		async loadVariants(mPropertyBag) {
			const oControl = mPropertyBag.control;
			const oVMControl = oControl.getVariantManagement?.() || oControl;
			const sReference = ManifestUtils.getFlexReferenceForControl(oControl);
			const sPersistencyKey = CompVariantUtils.getPersistencyKey(oControl);

			const mProperties = Object.assign({
				reference: sReference,
				persistencyKey: sPersistencyKey,
				componentId: Utils.getAppComponentForControl(oControl).getId()
			}, mPropertyBag);

			await FlexState.initialize({
				componentId: mProperties.componentId
			});
			FlexState.addSVMControl(sReference, oControl);

			// Set up lazy loading callback for Manage Views / Save As
			const oLoaderData = Loader.getCachedFlexData(sReference);
			const aControlsWithRemovedVariants = oLoaderData?.parameters?.nonFavoriteVariantsRemoved;
			if (aControlsWithRemovedVariants?.includes(sPersistencyKey)) {
				oVMControl.setDynamicVariantsLoadedCallback(async () => {
					if (FlexState.getLazyVariantsLoaded(sReference).includes(sPersistencyKey)) {
						return;
					}
					const oResponse = await Storage.loadAllCompVariants({
						reference: sReference,
						persistencyKey: sPersistencyKey
					});
					const aNewVariants = FlexState.addNewObjects({
						reference: sReference,
						componentId: mProperties.componentId,
						newData: oResponse
					})
					.filter((oNewFlexObject) => oNewFlexObject.getFileType() === "variant")
					// The variant changes are only applied on the execution of the
					// data selector, so we retrieve the variant from the state
					.map((oNewVariant) => CompVariantManagementState.getVariant({
						reference: sReference,
						persistencyKey: sPersistencyKey,
						id: oNewVariant.getVariantId(),
						componentId: mProperties.componentId
					}) || oNewVariant);
					// New variants need to be explicitly added to the control
					oVMControl.addVariants(aNewVariants);
					FlexState.addLazyVariantsLoaded(sReference, sPersistencyKey);
				});
			}

			if (typeof oVMControl.setVariantContentLoadedCallback === "function") {
				oVMControl.setVariantContentLoadedCallback(async (sNewVariantId) => {
					const oVariant = CompVariantManagementState.getVariant({
						reference: sReference,
						persistencyKey: sPersistencyKey,
						id: sNewVariantId,
						componentId: mProperties.componentId
					});
					if (!oVariant?.getContentRemoved()) {
						return;
					}
					const oResponse = await Storage.loadCompVariantContent({
						reference: sReference,
						variantId: sNewVariantId
					});
					const { compVariant: oCompVariant, content: oResponseContent, changes: aChanges } = oResponse || {};
					const oContent = oCompVariant?.content ?? oResponseContent;
					oVariant.setContent(oContent, /* bSkipStateChange = */ true);
					FlexState.addNewObjects({
						reference: sReference,
						componentId: mProperties.componentId,
						newData: { changes: aChanges || [] }
					});
					CompVariantManagementState.applyChangesOnVariants(sReference, sPersistencyKey, [oVariant]);
					oVariant.setContentRemoved(false);
				});
			}

			CompVariantManagementState.addExternalVariants(mProperties);

			const aVariants = CompVariantManagementState.assembleVariantList(mProperties);

			const sDefaultVariantId = CompVariantManagementState.getDefaultVariantId({
				persistencyKey: sPersistencyKey,
				reference: sReference,
				variants: aVariants
			});

			const aVariantsWithoutStandard = [];
			let oStandardVariant;

			aVariants.forEach((oVariant) => {
				if (oVariant.getStandardVariant()) {
					oStandardVariant = oVariant;
				} else {
					aVariantsWithoutStandard.push(oVariant);
				}

				// the default is always visible and thus a favorite
				if (oVariant.getVariantId() === sDefaultVariantId) {
					oVariant.setFavorite(true);
				}
			});

			return {
				defaultVariantId: sDefaultVariantId,
				variants: aVariantsWithoutStandard,
				standardVariant: oStandardVariant
			};
		}
	};

	return SmartVariantManagementApplyAPI;
});
