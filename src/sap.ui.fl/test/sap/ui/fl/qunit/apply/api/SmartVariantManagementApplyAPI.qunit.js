/* global QUnit */

sap.ui.define([
	"sap/ui/fl/Utils",
	"sap/ui/fl/apply/api/SmartVariantManagementApplyAPI",
	"sap/ui/core/UIComponent",
	"sap/ui/core/Control",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/apply/_internal/flexState/compVariants/CompVariantManagementState",
	"sap/ui/fl/apply/_internal/flexState/FlexState",
	"sap/ui/fl/initial/_internal/connectors/LrepConnector",
	"sap/ui/fl/initial/_internal/Settings",
	"sap/base/util/LoaderExtensions",
	"sap/ui/fl/initial/_internal/Loader",
	"sap/ui/fl/initial/_internal/Storage",
	"sap/ui/fl/write/_internal/Storage",
	"sap/ui/fl/write/_internal/flexState/compVariants/CompVariantManager",
	"sap/ui/fl/Layer",
	"sap/ui/thirdparty/sinon-4"
], (
	Utils,
	SmartVariantManagementApplyAPI,
	UIComponent,
	Control,
	States,
	FlexObjectFactory,
	CompVariantManagementState,
	FlexState,
	LrepConnector,
	Settings,
	LoaderExtensions,
	Loader,
	Storage,
	WriteStorage,
	CompVariantManager,
	Layer,
	sinon
) => {
	"use strict";

	var sandbox = sinon.createSandbox();
	const sStandardVariantTitle = "this is a localized standard variant title";

	QUnit.module("SmartVariantManagementApplyAPI", {
		beforeEach() {
			this.oAppComponent = new UIComponent("AppComponent21");
			sandbox.stub(Utils, "getAppComponentForControl").returns(this.oAppComponent);
		},
		afterEach() {
			FlexState.clearState();
			FlexState.clearRuntimeSteadyObjects("sap.ui.core", "AppComponent21");
			if (this.oControl) {
				this.oControl.destroy();
			}
			this.oAppComponent.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("When loadVariants() is called and multiple variants are present for the persistencyKey of the passed control", async function(assert) {
			this.oControl = new Control("controlId1");
			var sPersistencyKey = "variantManagement1";
			this.oControl.getPersonalizableControlPersistencyKey = function() {
				return sPersistencyKey;
			};

			var mFlexData = LoaderExtensions.loadResource({
				dataType: "json",
				url: sap.ui.require.toUrl(
					"test-resources/sap/ui/fl/qunit/apply/api/SmartVariantManagementAPI.loadVariantsTestSetup-flexData.json"
				)
			});
			sandbox.stub(Settings, "getInstance").resolves({
				getIsVariantAuthorNameAvailable() {
					return true;
				}
			});
			sandbox.stub(LrepConnector, "loadFlexData").resolves(mFlexData);
			sandbox.stub(LrepConnector, "loadVariantsAuthors").resolves({
				user1: "First1 Last1",
				user2: "First2 Last2",
				user3: "First3 Last3"
			});

			const sReference = "sap.ui.demoapps.rta.fiorielements";
			var aVariants = [{
				id: "#variant_3",
				name: "C Variant",
				content: {},
				reference: sReference,
				fileType: "variant"
			}, {
				id: "#variant_4",
				executeOnSelection: true,
				name: "B Variant",
				content: {},
				reference: sReference,
				fileType: "variant"
			}, {
				id: "#variant_5",
				name: "A Variant",
				content: {},
				reference: sReference,
				fileType: "variant"
			}];

			var oStandardVariant = {
				name: sStandardVariantTitle,
				reference: sReference,
				fileType: "variant"
			};
			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			const oResponse = await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: oStandardVariant,
				variants: aVariants
			});

			var oReturnedStandardVariant = oResponse.standardVariant;
			assert.strictEqual(oReturnedStandardVariant.getVariantId(), "*standard*", "the first is the standard variant passed");
			assert.strictEqual(oReturnedStandardVariant.getText("variantName"), sStandardVariantTitle, "with the passed title");
			assert.strictEqual(
				oReturnedStandardVariant.getExecuteOnSelection(),
				true,
				"and is executed on selection by a standardVariant change"
			);
			assert.strictEqual(oReturnedStandardVariant.getFavorite(), true, "which is by default a favorite");
			const aStandardVariantChanges = CompVariantManagementState.getVariantChanges(oReturnedStandardVariant);
			assert.strictEqual(aStandardVariantChanges.length, 1, "one change was applied on the standard variant");
			assert.strictEqual(aStandardVariantChanges[0].getId(), "id_1607667712160_48_standardVariant", "with the correct id");
			assert.strictEqual(
				oReturnedStandardVariant.getState(),
				States.LifecycleState.PERSISTED,
				"the state of the standard variant is set to persisted"
			);

			assert.strictEqual(oResponse.defaultVariantId, "variant_2", "the correct variant is returned as default");

			assert.strictEqual(oReturnedStandardVariant.getVariantId(), "*standard*", "the first is the standard variant passed");
			assert.strictEqual(oReturnedStandardVariant.getText("variantName"), sStandardVariantTitle, "with the passed title");
			assert.strictEqual(
				oReturnedStandardVariant.getExecuteOnSelection(),
				true,
				"and is executed on selection by a standardVariant change"
			);

			var aReturnedVariants = oResponse.variants;
			assert.strictEqual(aReturnedVariants.length, 6, "then six entities are returned");

			// variant 1
			assert.strictEqual(aReturnedVariants[0].getVariantId(), "variant_1", "variant_1 is found");
			assert.strictEqual(
				aReturnedVariants[0].getFavorite(),
				false,
				"which is NOT a favorite, because it was added as a favorite and afterwards removed"
			);
			assert.strictEqual(aReturnedVariants[0].getExecuteOnSelection(), false, "and is not executed on selection by default");
			assert.strictEqual(aReturnedVariants[0].getName(), "B Variant", "and the variant has the correct title");
			assert.equal(aReturnedVariants[0].getAuthor(), "You", "and the variant has the correct author name");

			// variant 2
			assert.strictEqual(aReturnedVariants[1].getVariantId(), "variant_2", "variant_2 is found");
			assert.strictEqual(
				aReturnedVariants[1].getFavorite(),
				true,
				"which is a favorite, because it is flagged as one within the content"
			);
			assert.strictEqual(
				aReturnedVariants[1].getExecuteOnSelection(),
				true,
				"and is executed on selection, because it is flagged within the content"
			);
			assert.strictEqual(aReturnedVariants[1].getName(), "B Variant2", "and the variant has the correct title");
			assert.equal(aReturnedVariants[1].getAuthor(), "First2 Last2", "and the variant has the correct author name");

			// variant 3
			assert.strictEqual(
				aReturnedVariants[2].getFavorite(),
				false,
				"which is a favorite, because it is flagged as one within the content"
			);
			assert.strictEqual(
				aReturnedVariants[2].getExecuteOnSelection(),
				false,
				"and is executed on selection, because it is flagged within the content"
			);
			assert.strictEqual(aReturnedVariants[2].getName(), "a new name", "and the variant has the correct title");
			assert.deepEqual(aReturnedVariants[2].getContexts(), {
				ROLE: ["SOME_ROLE"]
			}, "the variant has roles because of the update");
			assert.deepEqual(aReturnedVariants[2].getContent(), {
				some: "property",
				another: "value"
			}, "and the variants content was updated");
			assert.equal(aReturnedVariants[2].getAuthor(), "First3 Last3", "and the variant has the correct author name");

			// variant 4
			assert.strictEqual(aReturnedVariants[3].getVariantId(), "_HASHTAG_variant_3", "#variant_3 is found");
			assert.strictEqual(aReturnedVariants[3].getFavorite(), true, "which was changed to be a favorite");
			assert.strictEqual(aReturnedVariants[3].getExecuteOnSelection(), false, "and is not executed on selection by default");
			assert.strictEqual(aReturnedVariants[3].getName(), "C Variant", "and the oData variant has the correct title");

			// variant 5
			assert.strictEqual(aReturnedVariants[4].getVariantId(), "_HASHTAG_variant_4", "#variant_4 is found");
			assert.strictEqual(aReturnedVariants[4].getFavorite(), false, "which is NOT a favorite");
			assert.strictEqual(
				aReturnedVariants[4].getExecuteOnSelection(),
				true,
				"and is executed on selection, because it is flagged within the object"
			);
			assert.strictEqual(aReturnedVariants[4].getName(), "B Variant", "and the oData variant has the correct title");

			// variant 6
			assert.strictEqual(aReturnedVariants[5].getVariantId(), "_HASHTAG_variant_5", "#variant_5 is found");
			assert.strictEqual(aReturnedVariants[5].getFavorite(), false, "which is NOT a favorite");
			assert.strictEqual(aReturnedVariants[5].getExecuteOnSelection(), false, "and is not executed on selection by default");
			assert.strictEqual(aReturnedVariants[5].getName(), "A Variant", "and the oData variant has the correct title");

			assert.ok(
				aReturnedVariants.every((oVariant) => oVariant.getState() === States.LifecycleState.PERSISTED),
				"the state of other variants is set to persisted"
			);
		});

		QUnit.test("When loadVariants() is called and multiple variants, of which multiple are a overruling the standard variant, are present for the persistencyKey of the passed control", async function(assert) {
			this.oControl = new Control("controlId1");
			var sPersistencyKey = "variantManagement1";
			this.oControl.getPersonalizableControlPersistencyKey = function() {
				return sPersistencyKey;
			};

			var mFlexData = LoaderExtensions.loadResource({
				dataType: "json",
				url: sap.ui.require.toUrl(
					"test-resources/sap/ui/fl/qunit/apply/api/" +
					"SmartVariantManagementAPI.loadVariantsTestSetup-flexData-withStandardVariant.json"
				)
			});

			sandbox.stub(LrepConnector, "loadFlexData").resolves(mFlexData);

			let aVariants = [{
				id: "#variant_3",
				name: "C variant" // explicitly no content to test the optional content parameter
			}, {
				id: "#variant_4",
				executeOnSelection: true,
				name: "A variant",
				content: {}
			}, {
				id: "#variant_5",
				name: "A Variant",
				content: {}
			}];

			await FlexState.initialize({ reference: "sap.ui.core", componentId: "AppComponent21" });
			const oResponse = await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: oStandardVariant,
				variants: aVariants
			});

			var oStandardVariant = oResponse.standardVariant;
			assert.strictEqual(oStandardVariant.getVariantId(), "variant_standard2", "the first is the overwritten standard variant");
			assert.strictEqual(
				oStandardVariant.getText("variantName"),
				"This another of my very own standard variant text",
				"with the title from the variant file"
			);
			assert.strictEqual(oStandardVariant.getExecuteOnSelection(), true, "and not is executed on selection due to a change");
			assert.strictEqual(oStandardVariant.getFavorite(), true, "and it is a favorite");

			assert.strictEqual(oResponse.defaultVariantId, "", "no default variant is returned (as none was set)");

			aVariants = oResponse.variants;
			assert.strictEqual(aVariants.length, 5, "then five entities are returned");
			assert.strictEqual(aVariants[0].getVariantId(), "variant_1", "the first is the variant provided from the API");
			assert.strictEqual(aVariants[0].getFavorite(), false, "which was changed two times to be not a favorite");
			assert.strictEqual(aVariants[0].getExecuteOnSelection(), false, "and is not executed on selection by default");
			assert.strictEqual(aVariants[1].getVariantId(), "variant_2", "the second is the variant provided from the API");
			assert.strictEqual(aVariants[1].getFavorite(), true, "which is a favorite");
			assert.strictEqual(
				aVariants[1].getExecuteOnSelection(),
				true,
				"and is executed on selection, because it is flagged within the object"
			);
			assert.strictEqual(aVariants[2].getVariantId(), "_HASHTAG_variant_3", "the third is the variant provided from the API");
			assert.strictEqual(aVariants[2].getFavorite(), true, "which is changed to be a favorite");
			assert.strictEqual(aVariants[2].getExecuteOnSelection(), false, "and is not executed on selection by default");
			assert.strictEqual(aVariants[3].getVariantId(), "_HASHTAG_variant_4", "the fourth is the variant provided from the API");
			assert.strictEqual(
				aVariants[3].getFavorite(),
				false,
				"which is NOT a favorite, because it was added as a favorite and afterwards removed"
			);
			assert.strictEqual(aVariants[3].getExecuteOnSelection(), true, "and is not executed on selection by default");
			assert.strictEqual(aVariants[4].getVariantId(), "_HASHTAG_variant_5", "the fifth is the variant provided from the API");
			assert.strictEqual(
				aVariants[4].getFavorite(),
				false,
				"which is a favorite, because it is flagged as one within the content"
			);
			assert.strictEqual(
				aVariants[4].getExecuteOnSelection(),
				false,
				"and is executed on selection, because it is flagged within the content"
			);
		});

		QUnit.test("When loadVariants() is called and the persistency key is in nonFavoriteVariantsRemoved", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			this.oControl = new Control("controlId3");
			this.oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			const oSetCallbackStub = sandbox.stub();
			this.oControl.setDynamicVariantsLoadedCallback = oSetCallbackStub;

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});

			await FlexState.initialize({ reference: "sap.ui.core", componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			assert.strictEqual(oSetCallbackStub.callCount, 1, "setDynamicVariantsLoadedCallback was called");
			assert.ok(typeof oSetCallbackStub.firstCall.args[0] === "function", "a callback function was passed");
		});

		QUnit.test("When loadVariants() is called for a wrapper control that exposes its VM via getVariantManagement()", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			this.oControl = new Control("controlId3a");
			// The inner SmartVariantManagement is the one that carries the VM-specific methods and the
			// persistency key; the outer wrapper control (e.g. SmartTable/SmartChart/SmartFilterBar) does not.
			const oSetCallbackStub = sandbox.stub();
			const oVariantManagement = {
				getPersonalizableControlPersistencyKey: () => sPersistencyKey,
				setDynamicVariantsLoadedCallback: oSetCallbackStub,
				addVariants: sandbox.stub()
			};
			this.oControl.getVariantManagement = () => oVariantManagement;
			const oOuterCallbackStub = sandbox.stub();
			this.oControl.setDynamicVariantsLoadedCallback = oOuterCallbackStub;

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});

			await FlexState.initialize({ reference: "sap.ui.core", componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			assert.strictEqual(oSetCallbackStub.callCount, 1, "setDynamicVariantsLoadedCallback was called on the inner VariantManagement");
			assert.strictEqual(oOuterCallbackStub.callCount, 0, "setDynamicVariantsLoadedCallback was NOT called on the outer wrapper control");
			assert.ok(typeof oSetCallbackStub.firstCall.args[0] === "function", "a callback function was passed to the inner VariantManagement");
		});

		QUnit.test("When loadVariants() is called and the persistency key is NOT in nonFavoriteVariantsRemoved", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			this.oControl = new Control("controlId4");
			this.oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			const oSetCallbackStub = sandbox.stub();
			this.oControl.setDynamicVariantsLoadedCallback = oSetCallbackStub;

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: ["someOtherKey"] }
			});

			await FlexState.initialize({ reference: "sap.ui.core", componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			assert.strictEqual(oSetCallbackStub.callCount, 0, "setDynamicVariantsLoadedCallback was not called");
		});

		QUnit.test("When the dynamicVariantsLoadedCallback is invoked, it loads comp variants and changes", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			const sReference = "sap.ui.core";
			this.oControl = new Control("controlId5");
			this.oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			let fnCallback;
			this.oControl.setDynamicVariantsLoadedCallback = (fn) => {
				fnCallback = fn;
			};
			this.oControl.addVariants = (aVariants) => {
				assert.ok(Array.isArray(aVariants), "addVariants is called with an array");
				aVariants.forEach((oVariant) => {
					assert.ok(oVariant.getVariantId(), "only variants are added to the control");
				});
			};

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});
			const oLoadAllCompVariantsStub = sandbox.stub(Storage, "loadAllCompVariants").resolves({
				compVariants: [{ fileType: "variant", fileName: "newVariant1" }],
				changes: [{ fileType: "change", fileName: "newVariantChange1" }]
			});
			const oAddNewObjectsSpy = sandbox.spy(FlexState, "addNewObjects");
			const oAddLazyVariantsLoadedStub = sandbox.stub(FlexState, "addLazyVariantsLoaded");

			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			await fnCallback();

			assert.ok(oLoadAllCompVariantsStub.calledOnce, "Storage.loadAllCompVariants was called");
			assert.strictEqual(
				oLoadAllCompVariantsStub.firstCall.args[0].reference,
				sReference,
				"with the correct reference"
			);
			assert.strictEqual(
				oLoadAllCompVariantsStub.firstCall.args[0].persistencyKey,
				sPersistencyKey,
				"with the correct persistency key"
			);
			assert.ok(oAddNewObjectsSpy.calledOnce, "FlexState.addNewObjects was called");
			assert.strictEqual(
				oAddNewObjectsSpy.firstCall.args[0].reference,
				sReference,
				"addNewObjects received the correct reference"
			);
			assert.deepEqual(
				oAddNewObjectsSpy.firstCall.args[0].newData,
				{
					compVariants: [{ fileType: "variant", fileName: "newVariant1" }],
					changes: [{ fileType: "change", fileName: "newVariantChange1" }]
				},
				"addNewObjects received the Storage response"
			);
			assert.ok(oAddLazyVariantsLoadedStub.calledOnce, "FlexState.addLazyVariantsLoaded was called");
			assert.strictEqual(
				oAddLazyVariantsLoadedStub.firstCall.args[0],
				sReference,
				"with the correct reference"
			);
			assert.strictEqual(
				oAddLazyVariantsLoadedStub.firstCall.args[1],
				sPersistencyKey,
				"with the correct persistency key"
			);
		});

		QUnit.test("When the dynamicVariantsLoadedCallback is invoked, variant changes are applied to the lazily loaded variants", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			const sReference = "sap.ui.core";
			this.oControl = new Control("controlId5b");
			this.oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			let fnCallback;
			let aAddedVariants;
			this.oControl.setDynamicVariantsLoadedCallback = (fn) => {
				fnCallback = fn;
			};
			this.oControl.addVariants = (aVariants) => {
				aAddedVariants = aVariants;
			};

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});
			sandbox.stub(Storage, "loadAllCompVariants").resolves({
				compVariants: [{
					fileType: "variant",
					fileName: "newVariant1",
					variantId: "newVariant1",
					selector: { persistencyKey: sPersistencyKey },
					layer: Layer.USER,
					texts: { variantName: { value: "New Variant 1" } }
				}],
				changes: [{
					fileType: "change",
					fileName: "newVariantChange1",
					changeType: "updateVariant",
					selector: { persistencyKey: sPersistencyKey, variantId: "newVariant1" },
					layer: Layer.USER,
					content: { executeOnSelection: true }
				}]
			});
			sandbox.stub(FlexState, "addLazyVariantsLoaded");

			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			await fnCallback();

			assert.strictEqual(aAddedVariants.length, 1, "then the lazily loaded variant is added to the control");
			assert.strictEqual(aAddedVariants[0].getVariantId(), "newVariant1", "then it is the expected variant");
			assert.strictEqual(
				aAddedVariants[0].getExecuteOnSelection(),
				true,
				"then the executeOnSelection variant change is applied to the lazily loaded variant"
			);
		});

		QUnit.test("When the dynamicVariantsLoadedCallback is invoked for a wrapper control, addVariants is called on the inner VM", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			const sReference = "sap.ui.core";
			this.oControl = new Control("controlId5a");
			let fnCallback;
			const oAddVariantsStub = sandbox.stub();
			const oVariantManagement = {
				getPersonalizableControlPersistencyKey: () => sPersistencyKey,
				setDynamicVariantsLoadedCallback: (fn) => {
					fnCallback = fn;
				},
				addVariants: oAddVariantsStub
			};
			this.oControl.getVariantManagement = () => oVariantManagement;
			this.oControl.addVariants = sandbox.stub();

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});
			sandbox.stub(Storage, "loadAllCompVariants").resolves({
				compVariants: [{ fileType: "variant", fileName: "newVariant1" }],
				changes: [{ fileType: "change", fileName: "newVariantChange1" }]
			});
			sandbox.stub(FlexState, "addLazyVariantsLoaded");

			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			await fnCallback();

			assert.strictEqual(oAddVariantsStub.callCount, 1, "addVariants was called on the inner VariantManagement");
			assert.strictEqual(this.oControl.addVariants.callCount, 0, "addVariants was NOT called on the outer wrapper control");
			assert.ok(Array.isArray(oAddVariantsStub.firstCall.args[0]), "addVariants was called with an array");
		});

		QUnit.test("When the dynamicVariantsLoadedCallback is invoked a second time, it resolves immediately", async function(assert) {
			const sPersistencyKey = "myPersistencyKey";
			const sReference = "sap.ui.core";
			this.oControl = new Control("controlId6");
			this.oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			let fnCallback;
			this.oControl.setDynamicVariantsLoadedCallback = (fn) => {
				fnCallback = fn;
			};

			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [sPersistencyKey] }
			});
			sandbox.stub(FlexState, "getLazyVariantsLoaded").returns([sPersistencyKey]);
			const oLoadAllCompVariantsStub = sandbox.stub(Storage, "loadAllCompVariants");

			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: this.oControl,
				standardVariant: { name: "Standard" }
			});

			await fnCallback();

			assert.ok(oLoadAllCompVariantsStub.notCalled, "Storage.loadAllCompVariants was NOT called since variants are already loaded");
		});
	});

	QUnit.module("variantContentLoadedCallback", (oHooks) => {
		let oAppComponent;
		let oControl;
		let fnContentLoadedCallback;
		const fnSetUpControl = (sPersistencyKey) => {
			oControl = new Control("controlIdContent");
			oControl.getPersonalizableControlPersistencyKey = () => sPersistencyKey;
			oControl.setVariantContentLoadedCallback = (fnCallback) => {
				fnContentLoadedCallback = fnCallback;
			};
		};
		const fnLoadVariantsAndGetCallback = async (sReference) => {
			await FlexState.initialize({ reference: sReference, componentId: "AppComponent21" });
			await SmartVariantManagementApplyAPI.loadVariants({
				control: oControl,
				standardVariant: { name: "Standard" }
			});
			return fnContentLoadedCallback;
		};
		const fnCreateVariant = (sReference) => {
			const oVariant = FlexObjectFactory.createCompVariant({
				fileName: "variant1",
				reference: sReference,
				persistencyKey: "myPersistencyKey",
				layer: Layer.USER,
				texts: { variantName: { value: "Existing Variant" } },
				content: {}
			});
			oVariant.setContentRemoved(true);
			FlexState.addRuntimeSteadyObject(sReference, "AppComponent21", oVariant);
			return oVariant;
		};

		oHooks.beforeEach(() => {
			oAppComponent = new UIComponent("AppComponent21");
			sandbox.stub(Utils, "getAppComponentForControl").returns(oAppComponent);
			sandbox.stub(LrepConnector, "loadFlexData").resolves({});
			sandbox.stub(Loader, "getCachedFlexData").returns({ parameters: {} });
			fnSetUpControl("myPersistencyKey");
		});
		oHooks.afterEach(() => {
			FlexState.clearRuntimeSteadyObjects("sap.ui.core", "AppComponent21");
			FlexState.clearState();
			oControl?.destroy();
			oAppComponent.destroy();
			fnContentLoadedCallback = undefined;
			sandbox.restore();
		});

		QUnit.test("applies effective content to the live variant before the callback resolves", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oContent = { searchListReportVariant: { filterbar: [] } };
			const oUpdatedContent = { searchListReportVariant: { filterbar: ["updated"] } };
			const oVariant = fnCreateVariant(sReference);
			const oChangeContent = {
				fileName: "updateChange1",
				changeType: "updateVariant",
				fileType: "change",
				reference: sReference,
				layer: Layer.USER,
				selector: { persistencyKey: "myPersistencyKey", variantId: "variant1" },
				content: { variantContent: oUpdatedContent }
			};
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({
				compVariant: { ...oVariant.convertToFileContent(), content: oContent },
				changes: []
			});

			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			const [oChange] = FlexState.addNewObjects({
				reference: sReference,
				componentId: "AppComponent21",
				newData: { changes: [oChangeContent] }
			});
			const oSetContentSpy = sandbox.spy(oVariant, "setContent");
			const oSetContentRemovedSpy = sandbox.spy(oVariant, "setContentRemoved");
			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), oUpdatedContent, "The live variant already contains the updateVariant content");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "The contentRemoved flag was cleared");
			oAssert.ok(
				oSetContentRemovedSpy.firstCall.calledAfter(oSetContentSpy.lastCall),
				"Cached updates are applied before clearing the flag"
			);
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "Loading content does not mark the variant dirty");
			oAssert.deepEqual(
				oLoadStub.firstCall.args[0],
				{ reference: sReference, variantId: "variant1" },
				"The reference and variant ID are passed to Storage"
			);
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);
			oAssert.strictEqual(aChanges.length, 1, "The updateVariant change is registered in the state");
			oAssert.strictEqual(aChanges[0].getId(), "updateChange1", "The registered change has the expected ID");
			oAssert.strictEqual(aChanges[0], oChange, "The existing update change is reused");
			await fnCallback("variant1");
			oAssert.strictEqual(oLoadStub.callCount, 1, "Loaded content is not requested again");
		});

		QUnit.test("applies returned changes together with cached updates", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oBaseContent = { filterBarVariant: { filter1: "base" } };
			const oCachedContent = { filterBarVariant: { filter1: "cached" } };
			const oReturnedContent = { filterBarVariant: { filter1: "returned" } };
			const oVariant = fnCreateVariant(sReference);
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			const mChangeProperties = {
				fileType: "change",
				changeType: "updateVariant",
				reference: sReference,
				layer: Layer.USER,
				selector: { persistencyKey: "myPersistencyKey", variantId: "variant1" }
			};
			const [oCachedChange] = FlexState.addNewObjects({
				reference: sReference,
				componentId: "AppComponent21",
				newData: { changes: [{
					...mChangeProperties,
					fileName: "cachedUpdate",
					content: { favorite: true, variantContent: oCachedContent }
				}] }
			});
			const oReturnedChange = {
				...mChangeProperties,
				fileName: "returnedUpdate",
				content: { executeOnSelection: true, variantContent: oReturnedContent }
			};
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({
				compVariant: { ...oVariant.convertToFileContent(), content: oBaseContent },
				changes: [oCachedChange.convertToFileContent(), oReturnedChange]
			});

			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), oReturnedContent, "Returned updates are applied after cached updates");
			oAssert.strictEqual(oVariant.getFavorite(), true, "Cached metadata updates are preserved");
			oAssert.strictEqual(oVariant.getExecuteOnSelection(), true, "Returned metadata updates are applied");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "Content is marked loaded after all updates");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "Hydration leaves the variant persisted");
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);
			oAssert.deepEqual(
				aChanges.map((oChange) => oChange.getId()), ["cachedUpdate", "returnedUpdate"], "Both changes are registered"
			);
			oAssert.strictEqual(aChanges[0], oCachedChange, "The cached change is reused");
			oAssert.ok(
				aChanges.every((oChange) => oChange.getState() === States.LifecycleState.PERSISTED), "Both changes remain persisted"
			);
			await fnCallback("variant1");
			oAssert.strictEqual(oLoadStub.callCount, 1, "Loaded content is not requested again");
			oAssert.strictEqual(
				CompVariantManagementState.getVariantChanges(oVariant).length, 2, "Repeated loading does not duplicate changes"
			);
		});

		QUnit.test("editing and saving a returned update preserves unrelated cached changes", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			Loader.getCachedFlexData.restore();
			const mChangeProperties = {
				fileType: "change",
				changeType: "updateVariant",
				reference: sReference,
				layer: Layer.USER
			};
			const oUnrelatedChange = {
				...mChangeProperties,
				fileName: "unrelatedUpdate",
				selector: { persistencyKey: "otherPersistencyKey", variantId: "otherVariant" },
				content: { favorite: true }
			};
			FlexState.addNewObjects({
				reference: sReference,
				componentId: "AppComponent21",
				newData: { changes: [oUnrelatedChange] }
			});
			const oReturnedChange = {
				...mChangeProperties,
				fileName: "returnedUpdate",
				selector: { persistencyKey: "myPersistencyKey", variantId: "variant1" },
				content: { variantContent: { filter1: "loaded" } }
			};
			sandbox.stub(Storage, "loadCompVariantContent").resolves({
				compVariant: { ...oVariant.convertToFileContent(), content: { filter1: "base" } },
				changes: [oReturnedChange]
			});
			const oUpdateStub = sandbox.stub(WriteStorage, "update").resolves({ response: [] });

			await fnCallback("variant1");
			const [oLoadedChange] = CompVariantManagementState.getVariantChanges(oVariant);
			CompVariantManager.updateVariant({
				reference: sReference,
				componentId: "AppComponent21",
				persistencyKey: "myPersistencyKey",
				id: "variant1",
				layer: Layer.USER,
				content: { filter1: "edited" }
			});
			oAssert.strictEqual(oLoadedChange.getState(), States.LifecycleState.UPDATED, "The returned change is edited in place");
			await CompVariantManager.persist({ reference: sReference, persistencyKey: "myPersistencyKey", control: oControl });

			oAssert.strictEqual(oUpdateStub.callCount, 1, "The edited change is saved through Storage.update");
			oAssert.strictEqual(oUpdateStub.firstCall.args[0].flexObject.fileName, "returnedUpdate", "The returned change is saved");
			const aCachedChanges = Loader.getCachedFlexData(sReference).data.changes.changes;
			oAssert.strictEqual(aCachedChanges.length, 2, "Both cached changes remain after saving");
			oAssert.deepEqual(
				aCachedChanges.find((oChange) => oChange.fileName === "unrelatedUpdate"),
				oUnrelatedChange,
				"Saving the returned change does not replace the unrelated cached change"
			);
			oAssert.deepEqual(
				aCachedChanges.find((oChange) => oChange.fileName === "returnedUpdate")?.content.variantContent,
				{ filter1: "edited" },
				"The returned change's cached content is updated"
			);
			oAssert.strictEqual(oLoadedChange.getState(), States.LifecycleState.PERSISTED, "The saved change is persisted");
		});

		QUnit.test("loads base content without update changes before resolving", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			const oContent = { ovpGlobalFilter: { version: "V3", filterBarVariant: { CompanyName: "A" } } };
			let fnResolveContent;
			const pContent = new Promise((fnResolve) => { fnResolveContent = fnResolve; });
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").returns(pContent);
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			const pCallback = fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), {}, "The variant is empty while base content is pending");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "Content remains marked as removed while loading");
			fnResolveContent({ compVariant: { ...oVariant.convertToFileContent(), content: oContent }, changes: [] });
			await pCallback;

			oAssert.deepEqual(oVariant.getContent(), oContent, "Base content is stored on the live variant");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "Content is marked as loaded");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "Hydration does not mark the variant dirty");
			await fnCallback("variant1");
			oAssert.strictEqual(oLoadStub.callCount, 1, "Loaded base content is not requested again");
		});

		QUnit.test("a content-only response hydrates the existing variant without replacing its metadata", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			const sName = oVariant.getName();
			const bFavorite = oVariant.getFavorite();
			const oContent = { ovpGlobalFilter: { version: "V3", filterBarVariant: { CompanyName: "A" } } };
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({ content: oContent });
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);

			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), oContent, "The returned content is attached to the existing variant");
			oAssert.strictEqual(oVariant.getVariantId(), "variant1", "The variant ID is preserved");
			oAssert.strictEqual(oVariant.getName(), sName, "The name need not be returned by the content endpoint");
			oAssert.strictEqual(oVariant.getFavorite(), bFavorite, "The favorite flag is preserved");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "The variant is marked as loaded");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "Hydration does not mark the variant dirty");
			const oStoredVariant = CompVariantManagementState.getVariant({
				reference: sReference, persistencyKey: "myPersistencyKey", id: "variant1", componentId: "AppComponent21"
			});
			oAssert.strictEqual(oStoredVariant, oVariant, "The live variant is not replaced");
			await fnCallback("variant1");
			oAssert.strictEqual(oLoadStub.callCount, 1, "Loaded content is not requested again");
		});

		QUnit.test("content-only responses still apply cached and returned changes", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			const mChangeProperties = {
				fileType: "change",
				changeType: "updateVariant",
				reference: sReference,
				layer: Layer.USER,
				selector: { persistencyKey: "myPersistencyKey", variantId: "variant1" }
			};
			FlexState.addNewObjects({
				reference: sReference,
				componentId: "AppComponent21",
				newData: { changes: [{ ...mChangeProperties, fileName: "cachedUpdate", content: { favorite: true } }] }
			});
			const oEffectiveContent = { filter1: "returned" };
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({
				content: { filter1: "base" },
				changes: [{ ...mChangeProperties, fileName: "returnedUpdate", content: { variantContent: oEffectiveContent } }]
			});

			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), oEffectiveContent, "Returned updates are applied to the top-level base content");
			oAssert.strictEqual(oVariant.getFavorite(), true, "Cached metadata updates are preserved");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "All updates are applied before marking the content loaded");
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);
			oAssert.deepEqual(
				aChanges.map((oChange) => oChange.getId()), ["cachedUpdate", "returnedUpdate"], "Both changes are registered"
			);
			oAssert.ok(
				aChanges.every((oChange) => oChange.getState() === States.LifecycleState.PERSISTED), "Both changes remain persisted"
			);
			await fnCallback("variant1");
			oAssert.strictEqual(oLoadStub.callCount, 1, "Loaded content is not requested again");
		});

		QUnit.test("prefers ADR content over top-level content when both are returned", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			const oContent = { filter1: "ADR" };
			sandbox.stub(Storage, "loadCompVariantContent").resolves({
				compVariant: { ...oVariant.convertToFileContent(), content: oContent },
				content: { filter1: "legacy" },
				changes: []
			});
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);

			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), oContent, "The ADR content takes precedence");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "The variant is marked as loaded");
		});

		QUnit.test("accepts an empty base content object", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			sandbox.stub(Storage, "loadCompVariantContent").resolves({ compVariant: oVariant.convertToFileContent() });
			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);

			await fnCallback("variant1");

			oAssert.deepEqual(oVariant.getContent(), {}, "Empty base content is retained");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "An empty content object is still a successful load");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The variant remains persisted");
		});

		QUnit.test("does nothing when the variant content was not removed", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			oVariant.setContentRemoved(false);
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent");

			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			await fnCallback("variant1");

			oAssert.ok(oLoadStub.notCalled, "the backend was not called");
		});

		QUnit.test("returns early when the variant is not found in the state", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent");

			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			await fnCallback("unknownVariant");

			oAssert.ok(oLoadStub.notCalled, "the backend was not called");
		});

		QUnit.test("propagates a rejection from the content load so the switch can still finalize", async (oAssert) => {
			const sReference = "sap.ui.core";
			const oVariant = fnCreateVariant(sReference);
			sandbox.stub(Storage, "loadCompVariantContent").rejects(new Error("backend error"));

			const fnCallback = await fnLoadVariantsAndGetCallback(sReference);
			try {
				await fnCallback("variant1");
				oAssert.ok(false, "the callback should have rejected");
			} catch (oError) {
				oAssert.strictEqual(oError.message, "backend error", "the rejection propagated to the caller");
			}
			oAssert.deepEqual(oVariant.getContent(), {}, "A failed load leaves content untouched");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "The failed variant remains retryable");
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
