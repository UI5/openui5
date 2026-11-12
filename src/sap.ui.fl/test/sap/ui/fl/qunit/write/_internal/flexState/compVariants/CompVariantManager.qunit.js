/* global QUnit */

sap.ui.define([
	"sap/ui/core/Control",
	"sap/ui/core/Lib",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/apply/_internal/flexState/compVariants/CompVariantManagementState",
	"sap/ui/fl/apply/_internal/flexState/compVariants/Utils",
	"sap/ui/fl/apply/_internal/flexState/FlexObjectState",
	"sap/ui/fl/apply/_internal/flexState/FlexState",
	"sap/ui/fl/initial/_internal/Loader",
	"sap/ui/fl/initial/_internal/ManifestUtils",
	"sap/ui/fl/initial/_internal/Settings",
	"sap/ui/fl/write/_internal/flexState/compVariants/CompVariantManager",
	"sap/ui/fl/write/_internal/flexState/FlexObjectManager",
	"sap/ui/fl/write/_internal/Storage",
	"sap/ui/fl/write/_internal/Versions",
	"sap/ui/fl/Layer",
	"sap/ui/fl/Utils",
	"sap/ui/model/json/JSONModel",
	"sap/ui/thirdparty/sinon-4",
	"test-resources/sap/ui/rta/qunit/RtaQunitUtils"
], (
	Control,
	Lib,
	FlexObjectFactory,
	States,
	CompVariantManagementState,
	CompVariantUtils,
	FlexObjectState,
	FlexState,
	Loader,
	ManifestUtils,
	Settings,
	CompVariantManager,
	FlexObjectManager,
	Storage,
	Versions,
	Layer,
	Utils,
	JSONModel,
	sinon,
	RtaQunitUtils
) => {
	"use strict";
	const sandbox = sinon.createSandbox();

	const sComponentId = "the.app.component";
	const oComponent = RtaQunitUtils.createAndStubAppComponent(sinon, sComponentId);

	QUnit.module("add", {
		async beforeEach() {
			await Settings.getInstance();
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			FlexState.clearRuntimeSteadyObjects(sComponentId, sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given no propertyBag is provided", function(assert) {
			assert.strictEqual(CompVariantManager.addVariant(), undefined, "then undefined is returned");
		});

		[{
			testName: "Given a non-user dependent variant is added and a public layer is available",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					content: {}
				},
				reference: sComponentId
			},
			targetCategory: "variants",
			publicLayerAvailable: true,
			expectedLayer: Layer.PUBLIC
		}, {
			testName: "Given a non-user dependent variant is added and a public layer is unavailable",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					content: {}
				},
				reference: sComponentId,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			},
			targetCategory: "variants",
			publicLayerAvailable: false,
			expectedLayer: Layer.CUSTOMER
		}, {
			testName: "Given a user dependent variant is added",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: true,
					content: {}
				},
				reference: sComponentId
			},
			targetCategory: "variants",
			publicLayerAvailable: true,
			expectedLayer: Layer.USER
		}, {
			testName: "Given a PUBLIC variant is added and a public layer is available",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					content: {}
				},
				reference: sComponentId
			},
			targetCategory: "variants",
			publicLayerAvailable: true,
			expectedLayer: Layer.PUBLIC
		}, {
			testName: "Given a non-user dependent variant is added and a public layer is available",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					content: {}
				},
				reference: sComponentId
			},
			targetCategory: "variants",
			publicLayerAvailable: true,
			expectedLayer: Layer.PUBLIC
		}, {
			testName: "Given a non-user dependent variant is added and a public layer is unavailable",
			propertyBag: {
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					content: {}
				},
				reference: sComponentId,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			},
			targetCategory: "variants",
			publicLayerAvailable: false,
			expectedLayer: Layer.CUSTOMER
		}, {
			testName: "Given a user dependent variant with specified ID is added",
			propertyBag: {
				changeSpecificData: {
					fileName: "myFancyVariantId",
					type: "pageVariant",
					isUserDependent: true,
					content: {}
				},
				reference: sComponentId
			},
			targetCategory: "variants",
			publicLayerAvailable: true,
			expectedLayer: Layer.USER
		}].forEach(function(oTestData) {
			QUnit.test(oTestData.testName, function(assert) {
				const sPersistencyKey = "persistency.key";
				const mPropertyBag = {
					persistencyKey: sPersistencyKey,
					componentId: sComponentId,
					...oTestData.propertyBag
				};

				sandbox.stub(Settings.getInstanceOrUndef(), "getIsPublicLayerAvailable").returns(oTestData.publicLayerAvailable);

				const oAddedObject = CompVariantManager.addVariant(mPropertyBag);
				const aCompVariants = CompVariantManagementState.getCompEntities(mPropertyBag);

				assert.strictEqual(
					aCompVariants.length,
					1,
					"then one entity was stored"
				);
				assert.strictEqual(
					aCompVariants[0],
					oAddedObject,
					"which is the returned entity"
				);
				assert.strictEqual(
					aCompVariants[0].getLayer(),
					oTestData.expectedLayer,
					"which is in the correct layer"
				);

				if (oTestData.propertyBag.changeSpecificData.fileName) {
					assert.strictEqual(
						aCompVariants[0].getVariantId(),
						oTestData.propertyBag.changeSpecificData.fileName,
						"the object has the passed ID"
					);
				}
			});
		});

		QUnit.test("does not store the default executeOnSelection and favorite and contexts", function(assert) {
			var sPersistencyKey = "persistency.key";
			sandbox.stub(Utils, "createDefaultFileName").returns("someFileName");
			sandbox.stub(Settings.getInstanceOrUndef(), "getUser").returns("currentUser");
			var mPropertyBag = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: {},
					isVariant: true,
					type: "filterVariant"
				},
				ODataService: null,
				texts: {
					variantName: {
						value: "newVariant",
						type: "XFLD"
					}
				},
				layer: Layer.CUSTOMER,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};

			const oAddedObject = CompVariantManager.addVariant(mPropertyBag);
			const aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);

			assert.strictEqual(aCompVariants.length, 2, "then one entity was stored next to the standard variant");
			assert.strictEqual(oAddedObject.getName(), "newVariant", "the variant name is set correctly");
			assert.equal(oAddedObject.getAuthor(), Lib.getResourceBundleFor("sap.ui.fl").getText("VARIANT_SELF_OWNER_NAME"), "the variant author is set correctly");
			assert.strictEqual(aCompVariants[0], oAddedObject, "which is the returned entity");
		});

		QUnit.test("also stores passed executeOnSelection, favorite, contexts and author", function(assert) {
			sandbox.stub(Settings, "getInstanceOrUndef").returns(new Settings({
				user: "test user",
				isPublicLayerAvailable: false
			}));
			var sPersistencyKey = "persistency.key";
			sandbox.stub(Utils, "createDefaultFileName").returns("someFileName");
			var mPropertyBag = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: {},
					isVariant: true,
					executeOnSelection: true,
					favorite: true,
					contexts: {
						role: ["someValue"]
					},
					type: "filterVariant"
				},
				ODataService: null,
				texts: {},
				layer: Layer.CUSTOMER,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};

			var oAddedObject = CompVariantManager.addVariant(mPropertyBag);
			const aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);

			assert.strictEqual(aCompVariants.length, 2, "then one entity was stored including the standard variant");

			assert.equal(oAddedObject.getSupportInformation().user, "test user", "the user name is set correctly");
			assert.strictEqual(oAddedObject.getExecuteOnSelection(), true, "executeOnSelection is set");
			assert.strictEqual(oAddedObject.getFavorite(), true, "favorite is set");
			assert.deepEqual(oAddedObject.getContexts(), {
				role: ["someValue"]
			}, "contexts are set");
			assert.strictEqual(aCompVariants[0], oAddedObject, "which is the returned entity");
		});

		QUnit.test("two variants as CUSTOMER and first variant don't save content of second but keep his own", function(assert) {
			const sPersistencyKey = "persistency.key";
			sandbox.stub(Settings.getInstanceOrUndef(), "getUser").returns("currentUser");
			const mPropertyBag = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: {},
					isVariant: true,
					type: "filterVariant"
				},
				layer: Layer.CUSTOMER,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};

			const oAddedObject = CompVariantManager.addVariant(mPropertyBag);
			let aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);
			assert.strictEqual(aCompVariants.length, 2, "then one entity was stored including the standard variant");
			assert.strictEqual(aCompVariants[0], oAddedObject, "which is the returned entity");

			CompVariantManager.updateVariant({
				action: CompVariantManager.updateActionType.UPDATE,
				id: oAddedObject.getVariantId(),
				layer: Layer.CUSTOMER,
				content: {
					filter: "first update"
				},
				reference: sComponentId,
				persistencyKey: sPersistencyKey
			});
			CompVariantManager.updateVariant({
				action: CompVariantManager.updateActionType.SAVE,
				id: oAddedObject.getVariantId(),
				layer: Layer.CUSTOMER,
				content: {
					filter: "first save"
				},
				reference: sComponentId,
				persistencyKey: sPersistencyKey
			});
			CompVariantManager.updateVariant({
				action: CompVariantManager.updateActionType.UPDATE,
				id: oAddedObject.getVariantId(),
				layer: Layer.CUSTOMER,
				content: {
					filter: "second update"
				},
				reference: sComponentId,
				persistencyKey: sPersistencyKey
			});
			const mPropertyBagSecond = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: { filter: "second update" },
					isVariant: true,
					type: "filterVariant"
				},
				layer: Layer.CUSTOMER,
				control: {
					getCurrentVariantId() {
						return oAddedObject.getVariantId();
					}
				}
			};
			const oFlexObjectDataSelector = FlexState.getFlexObjectsDataSelector();
			assert.strictEqual(oFlexObjectDataSelector.get({ reference: sComponentId }).length, 2, "initially there are 2 flex objects");

			const oAddedObjectSecond = CompVariantManager.addVariant(mPropertyBagSecond);

			assert.strictEqual(oFlexObjectDataSelector.get({ reference: sComponentId }).length, 3, "afterwards there are 3 flex objects");
			aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);
			assert.strictEqual(aCompVariants.length, 3, "then another entity was stored");
			assert.strictEqual(aCompVariants[1], oAddedObjectSecond, "which is the returned entity");
			assert.deepEqual(aCompVariants[1].getContent(), { filter: "second update" }, "content of second variant is correct");
			assert.strictEqual(aCompVariants[0].getRevertData().length, 3, "first variant contain correct number of revert data");
			assert.deepEqual(aCompVariants[0].getContent(), { filter: "first update" }, "content of first variant is correct");
		});

		QUnit.test("one VENDOR variant and an update in the CUSTOMER layer", function(assert) {
			const sPersistencyKey = "persistency.key";
			sandbox.stub(Settings.getInstanceOrUndef(), "getUser").returns("currentUser");
			const oVendorView = CompVariantManager.addVariant({
				reference: sComponentId,
				componentId: sComponentId,
				content: { filter: "initial content" },
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: {},
					isVariant: true,
					type: "filterVariant"
				},
				layer: Layer.VENDOR,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			});
			CompVariantManager.updateVariant({
				action: CompVariantManager.updateActionType.UPDATE,
				id: oVendorView.getVariantId(),
				layer: Layer.CUSTOMER,
				content: {
					filter: "first update"
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});
			const oFlexObjectDataSelector = FlexState.getFlexObjectsDataSelector();
			// one view and one update change
			assert.strictEqual(oFlexObjectDataSelector.get({ reference: sComponentId }).length, 2, "initially there are 2 flex objects");

			const oCustomerView = CompVariantManager.addVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				changeSpecificData: {
					content: { filter: "second update" },
					isVariant: true,
					type: "filterVariant"
				},
				layer: Layer.CUSTOMER,
				control: {
					getCurrentVariantId() {
						return oVendorView.getVariantId();
					}
				}
			});
			// only two views left, the update change was deleted
			assert.strictEqual(oFlexObjectDataSelector.get({ reference: sComponentId }).length, 2, "there are still 2 flex objects");
			const aCompVariants = CompVariantManagementState.assembleVariantList({
				reference: sComponentId,
				persistencyKey: sPersistencyKey,
				componentId: sComponentId
			});
			assert.strictEqual(aCompVariants.length, 3, "then another entity was stored");
			assert.strictEqual(aCompVariants[1], oCustomerView, "which is the returned entity");
			assert.deepEqual(aCompVariants[1].getContent(), { filter: "second update" }, "content of second variant is correct");
			assert.strictEqual(aCompVariants[0].getRevertData().length, 1, "first variant contain correct number of revert data");
			assert.deepEqual(aCompVariants[0].getContent(), { filter: "initial content" }, "content of first variant is correct");
		});
	});

	QUnit.module("persist", {
		async beforeEach() {
			sandbox.stub(Storage, "write").resolves();
			sandbox.stub(Storage, "update").resolves();
			sandbox.stub(Storage, "remove").resolves();
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given persist is called with all kind of objects (variants, changes, defaultVariant) present", async function(assert) {
			const sPersistencyKey = "persistency.key";

			await CompVariantManagementState.assembleVariantList({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});

			assert.strictEqual(FlexObjectManager.hasDirtyFlexObjects({ selector: oComponent }), false, "no dirty changes at beginning");
			const oVariant = CompVariantManager.addVariant({
				changeSpecificData: {
					type: "pageVariant",
					content: {}
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			});

			const mPropertyBag = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: oComponent
			};

			assert.strictEqual(
				FlexObjectManager.hasDirtyFlexObjects({ selector: oComponent }), true,
				"hasDirtyChanges is true after add a new variant"
			);
			CompVariantManager.updateVariant({
				id: oVariant.getVariantId(),
				isUserDependent: true,
				favorite: true,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});
			assert.strictEqual(
				FlexObjectManager.hasDirtyFlexObjects({ selector: oComponent }), true,
				"hasDirtyChanges is true after update variant"
			);
			CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				defaultVariantId: "id_123_pageVariant",
				content: {}
			});
			assert.strictEqual(
				FlexObjectManager.hasDirtyFlexObjects({ selector: oComponent }), true,
				"hasDirtyChanges is true after setDefault variant"
			);
			let aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);

			const oSaveSpy = sandbox.spy(FlexObjectManager, "saveFlexObjects");
			// Preparation ends

			await CompVariantManager.persist(mPropertyBag);

			const oVariantChange = CompVariantManagementState.getVariantChanges(oVariant)[0];
			const [oSetDefaultChange] = CompVariantManagementState.getDefaultChanges(mPropertyBag);
			assert.deepEqual(oSaveSpy.getCall(0).args[0], {
				reference: sComponentId,
				selector: oComponent,
				flexObjects: [oVariant, oVariantChange, oSetDefaultChange]
			}, "the saveFlexObjects function was called with the correct parameters");
			assert.strictEqual(
				FlexObjectManager.hasDirtyFlexObjects({ selector: oComponent }), false,
				"hasDirtyChanges is false after persisting all changes"
			);
			assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant is persisted");
			assert.strictEqual(oVariantChange.getState(), States.LifecycleState.PERSISTED, "the addFavorite change is persisted");
			assert.strictEqual(oSetDefaultChange.getState(), States.LifecycleState.PERSISTED, "the set default variant is persisted");

			oVariant.setState(States.LifecycleState.DELETED);
			oVariantChange.setState(States.LifecycleState.UPDATED);
			oSetDefaultChange.setState(States.LifecycleState.DELETED);

			await CompVariantManager.persist(mPropertyBag);

			assert.deepEqual(oSaveSpy.getCall(0).args[0], {
				reference: sComponentId,
				selector: oComponent,
				flexObjects: [oVariant, oVariantChange, oSetDefaultChange]
			}, "the saveFlexObjects function was called with the correct parameters");

			aCompVariants = CompVariantManagementState.assembleVariantList(mPropertyBag);
			assert.strictEqual(aCompVariants.length, 1, "the variant is cleared and only the standard variant is left");
			assert.strictEqual(
				oVariantChange.getState(),
				States.LifecycleState.PERSISTED,
				"the addFavorite change is persisted"
			);
			const aDefaultVariants = CompVariantManagementState.getDefaultChanges(mPropertyBag);
			assert.strictEqual(aDefaultVariants.length, 0, "the default variant was cleared");
			assert.strictEqual(aCompVariants.standardVariantChange, undefined, "the standard variant was cleared");
		});

		QUnit.test("Given a new PUBLIC variant with favorite set to true is persisted", async function(assert) {
			const sPersistencyKey = "persistency.key";
			sandbox.stub(Settings.getInstanceOrUndef(), "getIsPublicLayerAvailable").returns(true);

			const oVariant = CompVariantManager.addVariant({
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					favorite: true,
					content: {}
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});

			assert.strictEqual(oVariant.getLayer(), Layer.PUBLIC, "the variant is in the PUBLIC layer");

			const oSaveSpy = sandbox.spy(FlexObjectManager, "saveFlexObjects");

			await CompVariantManager.persist({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: oComponent
			});

			assert.notOk(oVariant.getFavorite(), "the favorite flag is reset to false after persisting");
			assert.notOk(
				oSaveSpy.getCall(0).args[0].flexObjects[0].convertToFileContent().favorite,
				"the favorite:false value is included in the persisted payload"
			);
		});

		QUnit.test("Given a PUBLIC variant is renamed while it carries a USER-layer favorite change", async function(assert) {
			// Reproduces the reported issue: a PUBLIC variant is renamed by the current user (our change) while a
			// separate USER-layer favorite change (from another user, or the user's own personal favorite) is
			// applied on the same runtime instance. The rename puts the variant into state UPDATED and the
			// USER-layer change re-applies favorite:true at runtime. Before the fix the persist-time reset only
			// ran for state NEW, so getCondensingUpdateDiff persisted the runtime favorite:true into the shared
			// PUBLIC variant file, wrongly making it a favorite for every other user.
			const sPersistencyKey = "persistency.key";
			sandbox.stub(Settings.getInstanceOrUndef(), "getIsPublicLayerAvailable").returns(true);

			const oVariant = CompVariantManager.addVariant({
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					favorite: true,
					content: {}
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});

			assert.strictEqual(oVariant.getLayer(), Layer.PUBLIC, "the variant is in the PUBLIC layer");

			// A personal favorite of the PUBLIC variant is stored as a separate USER-layer favorite change.
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId(),
				isUserDependent: true,
				favorite: true
			});

			// Assembling the variant list re-applies the changes (incl. the USER-layer favorite) on the runtime
			// instance, mirroring how the variant is presented to the user.
			CompVariantManagementState.assembleVariantList({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});

			await CompVariantManager.persist({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: oComponent
			});

			const [oFavoriteChange] = CompVariantManagementState.getVariantChanges(oVariant);
			assert.strictEqual(oFavoriteChange.getLayer(), Layer.USER, "the personal favorite is stored as a USER-layer change");

			// The user renames the PUBLIC variant. This dirties it to state UPDATED; re-assembling the variant
			// list re-applies the USER-layer favorite change, so the runtime favorite is true again.
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId(),
				layer: Layer.PUBLIC,
				name: "renamedName"
			});
			CompVariantManagementState.assembleVariantList({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey
			});

			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the renamed variant is in state UPDATED, not NEW");
			assert.strictEqual(oVariant.getFavorite(), true, "the runtime favorite is true again after the rename via the USER-layer change");

			const oSaveSpy = sandbox.spy(FlexObjectManager, "saveFlexObjects");

			await CompVariantManager.persist({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: oComponent
			});

			const aPersistedFlexObjects = oSaveSpy.getCall(0).args[0].flexObjects;

			assert.ok(aPersistedFlexObjects.includes(oVariant), "the renamed variant is part of the persisted batch");
			assert.notOk(
				oVariant.convertToFileContent().favorite,
				"the shared PUBLIC variant file is persisted with favorite:false despite the runtime favorite"
			);
			const aFavoriteChangesAfterPersist = CompVariantManagementState.getVariantChanges(oVariant)
			.filter((oChange) => oChange.getContent().favorite !== undefined);
			assert.deepEqual(aFavoriteChangesAfterPersist, [oFavoriteChange],
				"persisting the rename creates no additional conflicting favorite change");
		});

		QUnit.test("Given a new CUSTOMER variant with favorite set to true is persisted", async function(assert) {
			const sPersistencyKey = "persistency.key";
			sandbox.stub(Settings.getInstanceOrUndef(), "getIsPublicLayerAvailable").returns(false);

			const oVariant = CompVariantManager.addVariant({
				changeSpecificData: {
					type: "pageVariant",
					isUserDependent: false,
					favorite: true,
					content: {}
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			});

			assert.strictEqual(oVariant.getLayer(), Layer.CUSTOMER, "the variant is in the CUSTOMER layer");

			await CompVariantManager.persist({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				control: oComponent
			});

			assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag is kept for a non-PUBLIC variant");
		});
	});

	QUnit.module("setDefault", {
		async beforeEach() {
			this.sPersistencyKey = "persistency.key";
			this.sVariantId1 = "variantId1";
			this.sVariantId2 = "variantId2";
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given setDefault is called twice with adaptationId", function(assert) {
			const aInitialDefaultChanges = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.deepEqual(aInitialDefaultChanges, [], "no defaultVariant change is set under the persistencyKey");

			var oChange = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				changeSpecificData: {
					adaptationId: "test-AdaptationId2"
				}
			});
			assert.strictEqual(oChange.getContent().defaultVariantName, this.sVariantId1);

			const aDefaultChangesAfterFirstSetDefault = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(
				aDefaultChangesAfterFirstSetDefault.length,
				1,
				"the change was stored into the map"
			);
			assert.strictEqual(
				aDefaultChangesAfterFirstSetDefault[0],
				oChange, "the change is set under the persistencyKey"
			);
			assert.strictEqual(oChange.getContent().defaultVariantName, this.sVariantId1, "the change content is correct");
			assert.strictEqual(oChange.getLayer(), Layer.CUSTOMER, "The default layer is set to CUSTOMER");
			assert.strictEqual(oChange.getAdaptationId(), "test-AdaptationId2", "the change contains correct adaptation id");

			var oChange2 = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId2,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				changeSpecificData: {
					adaptationId: "test-AdaptationId2"
				}
			});

			const aDefaultChangesAfterSecondSetDefault = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(oChange.getContent().defaultVariantName, this.sVariantId2, "the change content was updated");
			assert.strictEqual(
				aDefaultChangesAfterSecondSetDefault.length,
				1,
				"there is still only one change set under the persistencyKey"
			);
			assert.strictEqual(
				aDefaultChangesAfterSecondSetDefault[0],
				oChange2,
				"the change is set under the persistencyKey"
			);
			assert.strictEqual(oChange, oChange2, "it is still the same change object");
			assert.strictEqual(oChange.getLayer(), Layer.CUSTOMER, "The default layer is still set to CUSTOMER");
			assert.strictEqual(oChange.getAdaptationId(), "test-AdaptationId2", "the change still contains correct adaptation id");
		});

		QUnit.test("Given setDefault is called once for USER layer and once for CUSTOMER layer", function(assert) {
			var oChange = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER
			});
			assert.strictEqual(oChange.getLayer(), Layer.CUSTOMER, "The layer of the setDefaultChange is CUSTOMER");

			var oChange2 = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId2,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.USER
			});

			const aDefaultChanges = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultChanges[1], oChange2, "the new CUSTOMER change is now the the defaultVariant");
			assert.strictEqual(oChange2.getLayer(), Layer.USER, "The default layer is still set to USER");
		});

		/**
		 * @deprecated Since version 1.86
		 */
		QUnit.test("Given setDefault is called once for USER layer and twice for CUSTOMER layer and then reverted three times", function(assert) {
			sandbox.stub(ManifestUtils, "getFlexReferenceForControl").returns(sComponentId);
			sandbox.stub(CompVariantUtils, "getPersistencyKey").returns(this.sPersistencyKey);

			const aVariants = [{
				getVariantId: () => this.sVariantId1
			}, {
				getVariantId: () => this.sVariantId2
			}];

			CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER
			});

			CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId2,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.USER
			});

			CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.USER
			});

			CompVariantManager.revertSetDefaultVariantId({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			const aDefaultVariants = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultVariants.length, 2, "still 2 changes are present");

			assert.strictEqual(
				CompVariantManagementState.getDefaultVariantId({
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey,
					variants: aVariants
				}),
				this.sVariantId2,
				"the default variant ID can be determined correct"
			);

			CompVariantManager.revertSetDefaultVariantId({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultVariants.length, 1, "1 change is remaining");
			assert.strictEqual(
				CompVariantManagementState.getDefaultVariantId({
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey,
					variants: aVariants
				}),
				this.sVariantId1,
				"the default variant ID can be determined correct"
			);

			CompVariantManager.revertSetDefaultVariantId({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultVariants.length, 0, "the last change was removed");
			assert.strictEqual(
				CompVariantManagementState.getDefaultVariantId({
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey,
					variants: aVariants
				}),
				"",
				"the default variant ID can be determined correct"
			);
		});

		QUnit.test("Given setDefault is called with a already transported Change", function(assert) {
			var oChange = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER
			});
			var oFlexObjectMetadata = oChange.getFlexObjectMetadata();
			oFlexObjectMetadata.packageName = "TRANSPORTED";
			oChange.setFlexObjectMetadata(oFlexObjectMetadata);
			assert.strictEqual(oChange.getLayer(), Layer.CUSTOMER, "The default layer is set to CUSTOMER");

			var oChange2 = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId2,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER
			});

			const aDefaultChanges = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultChanges[1], oChange2,
				"the new CUSTOMER change is now the the defaultVariant");
			assert.strictEqual(oChange2.getLayer(), Layer.CUSTOMER, "The default layer of the new Change is set to CUSTOMER");
		});

		QUnit.test("Given I have a USER Layer setDefault and create a CUSTOMER setDefault", function(assert) {
			var oChange = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId1,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.USER
			});
			assert.strictEqual(oChange.getLayer(), Layer.USER, "The default layer is set to USER");

			var oChange2 = CompVariantManager.setDefault({
				reference: sComponentId,
				componentId: sComponentId,
				defaultVariantId: this.sVariantId2,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER
			});

			const aDefaultChanges = CompVariantManagementState.getDefaultChanges({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(aDefaultChanges[1], oChange2, "the new CUSTOMER change is now the the defaultVariant");
			assert.strictEqual(oChange2.getLayer(), Layer.CUSTOMER, "The default layer of the new Change is set to CUSTOMER");
		});
	});

	QUnit.module("updateVariant", {
		async beforeEach() {
			sandbox.stub(Storage, "write").resolves();
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
			this.sPersistencyKey = "persistency.key";
			this.oVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.VENDOR,
					texts: {
						variantName: "initialName"
					},
					content: {},
					favorite: true
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};

			this.oVariant = CompVariantManager.addVariant(this.oVariantData);
			await CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			});
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given updateVariant is called on an updatable variant", function(assert) {
			// call the function to initialize the dirty flex objects cache
			FlexObjectState.getDirtyFlexObjects(sComponentId);
			// Set favorite to false
			CompVariantManager.updateVariant({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: false,
				layer: Layer.VENDOR,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName",
				visible: false
			});
			const aDirtyFlexObjects = FlexObjectState.getDirtyFlexObjects(sComponentId);
			assert.strictEqual(aDirtyFlexObjects.length, 1, "then one dirty flex object is returned");
			assert.strictEqual(aDirtyFlexObjects[0].getId(), this.oVariant.getId(), "then the updated variant is returned as dirty");
			assert.strictEqual(this.oVariant.getLayer(), Layer.VENDOR, "the layer of the variant is VENDOR");
			assert.strictEqual(this.oVariant.getSupportInformation().user, "SAP", "the author is SAP");
			assert.strictEqual(this.oVariant.getFavorite(), false, "the favorite was set to false for the variant");
			assert.strictEqual(CompVariantManagementState.getVariantChanges(this.oVariant).length, 0, "no change was written");
			assert.notOk(this.oVariant.getVisible(), "then visible was set to false");
		});

		QUnit.test("Given updateVariant is called on an updatable variant with forceCreate", function(assert) {
			// Set favorite to false
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: false,
				layer: Layer.VENDOR,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName",
				visible: false,
				adaptationId: "test-AdaptationId1",
				forceCreate: true
			});
			assert.strictEqual(this.oVariant.getLayer(), Layer.VENDOR, "the layer of the variant is VENDOR");
			assert.strictEqual(this.oVariant.getSupportInformation().user, "SAP", "the author is SAP");
			assert.strictEqual(this.oVariant.getFavorite(), false, "the favorite was set to false for the variant");
			assert.strictEqual(CompVariantManagementState.getVariantChanges(this.oVariant).length, 1, "no change was written");
			assert.strictEqual(
				CompVariantManagementState.getVariantChanges(this.oVariant)[0].getAdaptationId(),
				"test-AdaptationId1",
				"then the correct adaptationId was set"
			);
			assert.notOk(CompVariantManagementState.getVariantChanges(this.oVariant)[0].getContent().visible, "then visible was set to false");
		});

		QUnit.test("Given updateVariant is called on a non-updatable variant (different layer)", function(assert) {
			// Set favorite to false
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: false,
				layer: Layer.USER,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName"
			});
			assert.strictEqual(CompVariantManagementState.getVariantChanges(this.oVariant).length, 1, "then one variant change was created");
			assert.equal(this.oVariant.getRevertData().length, 1, "then the change is applied on the variant");
			assert.strictEqual(this.oVariant.getFavorite(), false, "the favorite was changed in the variant by the applied change");
			assert.strictEqual(this.oVariant.getName(), "newName", "the variant name is correct");
			assert.deepEqual(this.oVariant.getContexts(), { foo: "bar" }, "the contexts are correct");
			assert.strictEqual(this.oVariant.getExecuteOnSelection(), true, "the executeOnSelection is correct");
		});

		QUnit.test("Given updateVariant is called on a non-updatable variant (different layer) and an updatable change", function(assert) {
			var oUpdatedContent = { test: "wee" };
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: false,
				layer: Layer.USER,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName"
			});
			assert.strictEqual(this.oVariant.getFavorite(), false, "the favorite is first set to false by the applied change");
			assert.strictEqual(this.oVariant.getName(), "newName", "the variant name is correct");
			assert.deepEqual(this.oVariant.getContexts(), { foo: "bar" }, "the contexts are correct");
			assert.strictEqual(this.oVariant.getExecuteOnSelection(), true, "the executeOnSelection is correct");
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: true,
				content: oUpdatedContent,
				layer: Layer.USER
			});
			assert.strictEqual(this.oVariant.getFavorite(), true, "then the favorite is set to true by the updated change");
			assert.strictEqual(CompVariantManagementState.getVariantChanges(this.oVariant).length, 1, "only one change was written - it gets updated");
			assert.strictEqual(
				CompVariantManagementState.getVariantChanges(this.oVariant)[0].getContent().variantContent,
				oUpdatedContent,
				"the variant content is set correctly"
			);
		});

		QUnit.test("Given updateVariant is called on a non-updatable variant and a non-updatable change", function(assert) {
			// the non-updatable change
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: false,
				layer: Layer.CUSTOMER,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName"
			});
			assert.strictEqual(this.oVariant.getFavorite(), false, "the favorite is first set to false by the non-updatable change");
			assert.strictEqual(this.oVariant.getName(), "newName", "the variant name is correct");
			assert.deepEqual(this.oVariant.getContexts(), { foo: "bar" }, "the contexts are correct");
			assert.strictEqual(this.oVariant.getExecuteOnSelection(), true, "the executeOnSelection is correct");
			// because the update is within another layer, the previous change cannot be updated
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getVariantId(),
				favorite: true,
				layer: Layer.USER
			});
			assert.strictEqual(this.oVariant.getFavorite(), true, "the favorite is set to true by a second change");
			assert.strictEqual(CompVariantManagementState.getVariantChanges(this.oVariant).length, 2, "two changes were written");
		});

		QUnit.test("Given updateVariant is called on a PUBLIC variant", function(assert) {
			var oPublicVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.PUBLIC,
					texts: {
						variantName: "initialName"
					},
					content: {},
					favorite: false
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey
			};
			var oPublicVariant = CompVariantManager.addVariant(oPublicVariantData);
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oPublicVariant.getVariantId(),
				favorite: true,
				layer: Layer.PUBLIC,
				executeOnSelection: true,
				contexts: { foo: "bar" },
				name: "newName"
			});
			assert.strictEqual(oPublicVariant.getFavorite(), false, "and favorite is always set to false");
			assert.strictEqual(oPublicVariant.getName(), "newName", "and the variant name is correct");
			assert.deepEqual(oPublicVariant.getContexts(), { foo: "bar" }, "and the contexts are correct");
			assert.strictEqual(oPublicVariant.getExecuteOnSelection(), true, "and executeOnSelection is correct");
		});
	});

	const oUnloadedVariantFixture = { sPersistencyKey: "lazy.persistency.key" };
	QUnit.module("updateVariant with unloaded content", {
		async beforeEach() {
			const { sPersistencyKey } = oUnloadedVariantFixture;
			await FlexState.initialize({ reference: sComponentId, componentId: sComponentId });
			const oVariant = FlexObjectFactory.createCompVariant({
				fileName: "unloadedPublicVariant",
				reference: sComponentId,
				persistencyKey: sPersistencyKey,
				layer: Layer.PUBLIC,
				content: {},
				texts: { variantName: { value: "Original Name" } }
			});
			oVariant.setContentRemoved(true);
			FlexState.addRuntimeSteadyObject(sComponentId, sComponentId, oVariant);
			oUnloadedVariantFixture.oVariant = oVariant;
		},
		afterEach() {
			FlexState.clearRuntimeSteadyObjects(sComponentId, sComponentId);
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, () => {
		const { sPersistencyKey } = oUnloadedVariantFixture;

		QUnit.test("renaming and favoriting an unloaded variant saves only metadata changes", async (oAssert) => {
			const { oVariant } = oUnloadedVariantFixture;
			const mProperties = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId()
			};
			CompVariantManager.updateVariant({ ...mProperties, layer: Layer.PUBLIC, name: "Renamed View" });
			CompVariantManager.updateVariant({ ...mProperties, layer: Layer.USER, favorite: true });
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);
			const oRenameChange = aChanges.find((oChange) => oChange.getLayer() === Layer.PUBLIC);
			const oFavoriteChange = aChanges.find((oChange) => oChange.getLayer() === Layer.USER);

			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The unloaded variant is not made dirty");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "Metadata editing does not load or replace content");
			oAssert.deepEqual(oVariant.getContent(), {}, "The removed-content placeholder stays unchanged");
			oAssert.strictEqual(oVariant.getName(), "Renamed View", "The runtime name is updated");
			oAssert.strictEqual(oVariant.getFavorite(), true, "The runtime favorite is updated");
			oAssert.strictEqual(aChanges.length, 2, "Rename and favorite are stored as separate layer changes");
			oAssert.strictEqual(oRenameChange?.getText("variantName"), "Renamed View", "The PUBLIC change contains the new name");
			oAssert.deepEqual(oRenameChange?.getContent(), {}, "The rename change does not contain variantContent");
			oAssert.deepEqual(oFavoriteChange?.getContent(), { favorite: true }, "The USER change contains only the favorite flag");
			const oSaveSpy = sandbox.spy(FlexObjectManager, "saveFlexObjects");
			const oUpdateStub = sandbox.stub(Storage, "update").resolves({ response: [] });
			const oWriteStub = sandbox.stub(Storage, "write").resolves({ response: [] });

			await CompVariantManager.persist({ reference: sComponentId, persistencyKey: sPersistencyKey, control: oComponent });

			oAssert.ok(oUpdateStub.notCalled, "No full variant PUT can overwrite the backend content");
			oAssert.ok(oWriteStub.called, "The metadata changes are written");
			const { flexObjects: aSavedObjects } = oSaveSpy.firstCall.args[0];
			oAssert.notOk(aSavedObjects.includes(oVariant), "The unloaded variant is excluded from the save batch");
			oAssert.ok(aSavedObjects.every((oObject) => oObject.getFileType() === "change"), "Only changes are saved");
			oAssert.ok(
				aSavedObjects.every((oObject) => !("variantContent" in oObject.getContent())),
				"No metadata change sends empty variant content"
			);
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "Selection can still load the unchanged backend content");
		});

		QUnit.test("repeated metadata edits reuse the change without writing placeholder content", (oAssert) => {
			const { oVariant } = oUnloadedVariantFixture;
			const mProperties = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId(),
				layer: Layer.PUBLIC
			};
			CompVariantManager.updateVariant({ ...mProperties, name: "First Name" });
			const [oFirstChange] = CompVariantManagementState.getVariantChanges(oVariant);
			CompVariantManager.updateVariant({ ...mProperties, name: "Second Name", executeOnSelection: true });
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);

			oAssert.strictEqual(aChanges.length, 1, "Only one metadata change exists");
			oAssert.strictEqual(aChanges[0], oFirstChange, "The existing change is reused");
			oAssert.strictEqual(aChanges[0]?.getText("variantName"), "Second Name", "The change contains the latest name");
			oAssert.deepEqual(aChanges[0]?.getContent(), { executeOnSelection: true }, "No variantContent is added");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The base variant stays persisted");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "Content remains unloaded");
		});

		QUnit.test("rename and favorite edits on an unloaded USER variant reuse a metadata-only change", (oAssert) => {
			const oUserVariant = FlexObjectFactory.createCompVariant({
				fileName: "unloadedUserVariant",
				reference: sComponentId,
				persistencyKey: sPersistencyKey,
				layer: Layer.USER,
				content: {}
			});
			oUserVariant.setContentRemoved(true);
			FlexState.addRuntimeSteadyObject(sComponentId, sComponentId, oUserVariant);
			const mProperties = {
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oUserVariant.getVariantId(),
				layer: Layer.USER
			};
			CompVariantManager.updateVariant({ ...mProperties, name: "Renamed User View" });
			CompVariantManager.updateVariant({ ...mProperties, favorite: true });
			const aChanges = CompVariantManagementState.getVariantChanges(oUserVariant);

			oAssert.strictEqual(oUserVariant.getState(), States.LifecycleState.PERSISTED, "The base USER variant stays persisted");
			oAssert.strictEqual(oUserVariant.getContentRemoved(), true, "Its content remains unloaded");
			oAssert.strictEqual(aChanges.length, 1, "The USER metadata change is reused");
			oAssert.strictEqual(aChanges[0]?.getText("variantName"), "Renamed User View", "The rename is stored in the change");
			oAssert.deepEqual(aChanges[0]?.getContent(), { favorite: true }, "The change does not contain variantContent");
		});

		QUnit.test("a loaded variant can still be renamed in place without losing its content", (oAssert) => {
			const { oVariant } = oUnloadedVariantFixture;
			const oContent = { filterBarVariant: { CompanyName: "A" } };
			oVariant.setContent(oContent, true);
			oVariant.setContentRemoved(false);
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId(),
				layer: Layer.PUBLIC,
				name: "Renamed View"
			});

			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "The loaded variant is updated in place");
			oAssert.deepEqual(oVariant.getContent(), oContent, "Loaded content is preserved");
			oAssert.strictEqual(oVariant.getName(), "Renamed View", "The variant name is updated");
			oAssert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 0, "No extra change is needed");
		});
	});

	const oDeletionFixture = { sPersistencyKey: "delete.lazy.variant" };
	QUnit.module("removeVariant with targeting changes", {
		async beforeEach() {
			const { sPersistencyKey } = oDeletionFixture;
			await FlexState.initialize({ reference: sComponentId, componentId: sComponentId });
			const oSettings = new Settings({ user: "CURRENT", userId: "CURRENT-ID", system: "SYS", client: "120" });
			sandbox.stub(Settings, "getInstanceOrUndef").returns(oSettings);
			const [oVariant] = FlexState.addNewObjects({
				reference: sComponentId,
				componentId: sComponentId,
				newData: { compVariants: [{
					fileName: "unloadedUserVariant",
					fileType: "variant",
					reference: sComponentId,
					layer: Layer.USER,
					selector: { persistencyKey: sPersistencyKey },
					content: {},
					contentRemoved: true,
					texts: { variantName: { value: "Original Name" } },
					support: { user: "CURRENT" }
				}] }
			});
			oDeletionFixture.oVariant = oVariant;
			oDeletionFixture.oSettings = oSettings;
			oDeletionFixture.mProperties = {
				reference: sComponentId, componentId: sComponentId, persistencyKey: sPersistencyKey,
				id: oVariant.getVariantId(), layer: Layer.USER
			};
			sandbox.stub(Storage, "write").resolves({ response: [] });
			sandbox.stub(Storage, "update").resolves({ response: [] });
			sandbox.stub(Storage, "remove").resolves({ response: [] });
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			FlexState.clearRuntimeSteadyObjects(sComponentId, sComponentId);
			sandbox.restore();
			oDeletionFixture.oSettings.destroy();
		}
	}, () => {
		const { sPersistencyKey } = oDeletionFixture;
		const fnAddChange = (sFileName, mAdditionalProperties = {}) => {
			const { oVariant } = oDeletionFixture;
			const [oChange] = FlexState.addNewObjects({
				reference: sComponentId,
				componentId: sComponentId,
				newData: { changes: [{
					fileName: sFileName,
					fileType: "change",
					changeType: "updateVariant",
					reference: sComponentId,
					layer: Layer.USER,
					selector: { persistencyKey: sPersistencyKey, variantId: oVariant.getVariantId() },
					content: { favorite: true },
					support: { user: "CURRENT" },
					sourceSystem: "SYS",
					sourceClient: "120",
					...mAdditionalProperties
				}] }
			});
			return oChange;
		};

		const fnPreparePublicVariant = async () => {
			const [oPublicVariant] = FlexState.addNewObjects({
				reference: sComponentId,
				componentId: sComponentId,
				newData: { compVariants: [{
					fileName: "unloadedPublicVariantForDeletion",
					fileType: "variant",
					reference: sComponentId,
					layer: Layer.PUBLIC,
					selector: { persistencyKey: sPersistencyKey },
					content: {},
					contentRemoved: true,
					texts: { variantName: { value: "Public Name" } },
					support: { user: "CURRENT" }
				}] }
			});
			const mPublicProperties = { ...oDeletionFixture.mProperties, id: oPublicVariant.getVariantId(), layer: Layer.PUBLIC };
			CompVariantManager.updateVariant({ ...mPublicProperties, name: "Renamed Public View" });
			const [oRenameChange] = CompVariantManagementState.getVariantChanges(oPublicVariant);
			const mSelector = { persistencyKey: sPersistencyKey, variantId: oPublicVariant.getVariantId() };
			const oPersonalChange = fnAddChange("ownPublicPersonalChange", {
				selector: mSelector, content: { favorite: true, executeOnSelection: true }
			});
			const oOtherUserChange = fnAddChange("otherPublicPersonalChange", {
				selector: mSelector, support: { user: "OTHER" }, content: {}
			});
			await CompVariantManager.persist({ ...mPublicProperties, control: oComponent });
			return { oPublicVariant, oRenameChange, oPersonalChange, oOtherUserChange, mPublicProperties };
		};

		QUnit.test("deleting a PUBLIC variant removes its own personal changes but preserves other users", async (oAssert) => {
			const { oPublicVariant, oRenameChange, oPersonalChange, oOtherUserChange, mPublicProperties } = await fnPreparePublicVariant();

			CompVariantManager.removeVariant(mPublicProperties);

			oAssert.strictEqual(oPublicVariant.getState(), States.LifecycleState.DELETED, "The PUBLIC variant is deleted");
			oAssert.strictEqual(oRenameChange.getState(), States.LifecycleState.DELETED, "Its PUBLIC rename change is deleted");
			oAssert.strictEqual(oPersonalChange.getState(), States.LifecycleState.DELETED, "The user's personal settings are deleted");
			oAssert.strictEqual(oOtherUserChange.getState(), States.LifecycleState.PERSISTED, "Other users' settings are preserved");
			await CompVariantManager.persist({ ...mPublicProperties, control: oComponent });
			const aRemovedIds = Storage.remove.getCalls().map(({ args: [mRemoveProperties] }) => mRemoveProperties.flexObject.fileName);
			oAssert.deepEqual(
				aRemovedIds.sort(), [oPublicVariant.getId(), oRenameChange.getId(), oPersonalChange.getId()].sort(),
				"The PUBLIC variant, rename and own USER change are removed from the backend"
			);
			const { data: { changes: oCachedResponse } } = Loader.getCachedFlexData(sComponentId);
			oAssert.notOk(oCachedResponse.changes.some((oFile) => oFile.fileName === oPersonalChange.getId()), "No own orphan is cached");
			oAssert.ok(
				oCachedResponse.changes.some((oFile) => oFile.fileName === oOtherUserChange.getId()), "Other users' cache is preserved"
			);
		});

		QUnit.test("undoing PUBLIC deletion restores the rename and own personal settings", async (oAssert) => {
			const { oPublicVariant, oRenameChange, oPersonalChange, oOtherUserChange, mPublicProperties } = await fnPreparePublicVariant();
			CompVariantManager.removeVariant(mPublicProperties);
			oAssert.strictEqual(oPersonalChange.getState(), States.LifecycleState.DELETED, "The personal change is deleted before undo");

			CompVariantManager.revert(mPublicProperties);

			oAssert.strictEqual(oPublicVariant.getState(), States.LifecycleState.PERSISTED, "The PUBLIC variant is restored");
			oAssert.strictEqual(oRenameChange.getState(), States.LifecycleState.PERSISTED, "The PUBLIC rename change is restored");
			oAssert.strictEqual(oPersonalChange.getState(), States.LifecycleState.PERSISTED, "The own USER change is restored");
			oAssert.strictEqual(oOtherUserChange.getState(), States.LifecycleState.PERSISTED, "Other users' changes remain untouched");
			oAssert.ok(
				CompVariantManagementState.getVariantChanges(oPublicVariant).includes(oPersonalChange), "The same change is restored"
			);
			oAssert.strictEqual(oPublicVariant.getName(), "Renamed Public View", "The rename remains effective");
			oAssert.strictEqual(oPublicVariant.getFavorite(), true, "The favorite setting remains effective");
			oAssert.strictEqual(oPublicVariant.getExecuteOnSelection(), true, "Apply Automatically remains effective");
			await CompVariantManager.persist({ ...mPublicProperties, control: oComponent });
			oAssert.ok(Storage.remove.notCalled, "Undo prevents the delete requests");
		});

		QUnit.test("PUBLIC deletion does not claim personal changes when the current user is unknown", async (oAssert) => {
			const { oPersonalChange, mPublicProperties } = await fnPreparePublicVariant();
			oDeletionFixture.oSettings.setUser("");
			oDeletionFixture.oSettings.setUserId("");

			CompVariantManager.removeVariant(mPublicProperties);

			oAssert.strictEqual(
				oPersonalChange.getState(), States.LifecycleState.PERSISTED, "Unknown ownership is not broadened across layers"
			);
		});

		QUnit.test("metadata edit/save followed by delete/save removes the variant and its targeting change", async (oAssert) => {
			const { oVariant, mProperties } = oDeletionFixture;
			const oUnrelatedChange = fnAddChange("unrelatedChange", {
				selector: { persistencyKey: sPersistencyKey, variantId: "otherVariant" }
			});
			CompVariantManager.updateVariant({ ...mProperties, name: "Renamed View", favorite: true });
			const [oMetadataChange] = CompVariantManagementState.getVariantChanges(oVariant);
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			oAssert.strictEqual(oMetadataChange.getState(), States.LifecycleState.PERSISTED, "The metadata change is saved");

			CompVariantManager.removeVariant(mProperties);

			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.DELETED, "The variant is marked deleted");
			oAssert.strictEqual(oMetadataChange.getState(), States.LifecycleState.DELETED, "The targeting change is marked deleted");
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			const aRemovedIds = Storage.remove.getCalls().map(({ args: [mRemoveProperties] }) => mRemoveProperties.flexObject.fileName);
			oAssert.deepEqual(aRemovedIds.sort(), [oVariant.getId(), oMetadataChange.getId()].sort(), "Both files are deleted");
			const { data: { changes: oCachedResponse } } = Loader.getCachedFlexData(sComponentId);
			oAssert.notOk(oCachedResponse.compVariants.some((oFile) => oFile.fileName === oVariant.getId()), "No variant remains cached");
			oAssert.notOk(
				oCachedResponse.changes.some((oFile) => oFile.selector.variantId === oVariant.getVariantId()),
				"No targeting change remains in the startup cache"
			);
			oAssert.ok(oCachedResponse.changes.some((oFile) => oFile.fileName === oUnrelatedChange.getId()), "Unrelated changes remain");
		});

		QUnit.test("undoing deletion restores persisted targeting changes", async (oAssert) => {
			const { oVariant, mProperties } = oDeletionFixture;
			CompVariantManager.updateVariant({ ...mProperties, name: "Renamed View", favorite: true });
			const [oMetadataChange] = CompVariantManagementState.getVariantChanges(oVariant);
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			CompVariantManager.removeVariant(mProperties);

			CompVariantManager.revert({ reference: sComponentId, persistencyKey: sPersistencyKey, id: oVariant.getVariantId() });

			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The variant is restored");
			oAssert.strictEqual(oMetadataChange.getState(), States.LifecycleState.PERSISTED, "Its change is restored");
			oAssert.deepEqual(CompVariantManagementState.getVariantChanges(oVariant), [oMetadataChange], "The same change is restored");
			oAssert.strictEqual(oVariant.getName(), "Renamed View", "The saved rename remains effective");
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			oAssert.ok(Storage.remove.notCalled, "No delete request is made after undo");
		});

		QUnit.test("undoing deletion re-adds an unsaved targeting change to the correct component", async (oAssert) => {
			const { oVariant, mProperties } = oDeletionFixture;
			CompVariantManager.updateVariant({ ...mProperties, name: "Unsaved Rename", favorite: true });
			const [oMetadataChange] = CompVariantManagementState.getVariantChanges(oVariant);
			CompVariantManager.removeVariant(mProperties);
			oAssert.notOk(FlexObjectState.getDirtyFlexObjects(sComponentId).includes(oMetadataChange), "The unsaved change is removed");

			CompVariantManager.revert({ reference: sComponentId, persistencyKey: sPersistencyKey, id: oVariant.getVariantId() });

			oAssert.strictEqual(oMetadataChange.getState(), States.LifecycleState.NEW, "The unsaved state is restored");
			oAssert.ok(FlexObjectState.getDirtyFlexObjects(sComponentId).includes(oMetadataChange), "The change is dirty again");
			oAssert.deepEqual(CompVariantManagementState.getVariantChanges(oVariant), [oMetadataChange], "The change is registered again");
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			oAssert.ok(Storage.write.called, "The restored change can be saved");
			oAssert.ok(Storage.remove.notCalled, "Undo prevents backend deletion");
		});

		QUnit.test("undoing deletion preserves pending updates to a saved targeting change", async (oAssert) => {
			const { oVariant, mProperties } = oDeletionFixture;
			CompVariantManager.updateVariant({ ...mProperties, name: "Saved Name" });
			const [oMetadataChange] = CompVariantManagementState.getVariantChanges(oVariant);
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			CompVariantManager.updateVariant({ ...mProperties, name: "Pending Name" });
			CompVariantManager.removeVariant(mProperties);

			CompVariantManager.revert(mProperties);

			oAssert.strictEqual(oMetadataChange.getState(), States.LifecycleState.UPDATED, "The pending update state is restored");
			oAssert.strictEqual(oMetadataChange.getText("variantName"), "Pending Name", "The pending rename is preserved");
			await CompVariantManager.persist({ ...mProperties, control: oComponent });
			oAssert.ok(Storage.update.calledOnce, "The restored pending update is saved");
			oAssert.ok(Storage.remove.notCalled, "The undone deletion is not sent to the backend");
		});

		QUnit.test("cleanup preserves other layers, users, systems and previously deleted changes", (oAssert) => {
			const { mProperties } = oDeletionFixture;
			const oOwnChange = fnAddChange("ownChange");
			const oOwnIdChange = fnAddChange("ownIdChange", { support: { userId: "current-id", user: "ALIAS" } });
			const oOtherUserChange = fnAddChange("otherUserChange", { support: { user: "OTHER" } });
			const oOtherLayerChange = fnAddChange("otherLayerChange", { layer: Layer.VENDOR });
			const oOtherSystemChange = fnAddChange("otherSystemChange", {
				sourceSystem: "OTHER"
			});
			const oAlreadyDeletedChange = fnAddChange("alreadyDeletedChange");
			FlexObjectManager.deleteFlexObjects({
				reference: sComponentId, componentId: sComponentId, flexObjects: [oAlreadyDeletedChange]
			});

			CompVariantManager.removeVariant(mProperties);

			oAssert.strictEqual(oOwnChange.getState(), States.LifecycleState.DELETED, "The permitted targeting change is deleted");
			oAssert.strictEqual(oOwnIdChange.getState(), States.LifecycleState.DELETED, "The user's matching ID is also recognized");
			oAssert.strictEqual(oOtherUserChange.getState(), States.LifecycleState.PERSISTED, "Other users' changes are untouched");
			oAssert.strictEqual(oOtherLayerChange.getState(), States.LifecycleState.PERSISTED, "Other layers are untouched");
			oAssert.strictEqual(oOtherSystemChange.getState(), States.LifecycleState.PERSISTED, "Read-only changes are untouched");
			CompVariantManager.revert(mProperties);
			oAssert.strictEqual(oOwnChange.getState(), States.LifecycleState.PERSISTED, "Undo restores the permitted change");
			oAssert.strictEqual(oOwnIdChange.getState(), States.LifecycleState.PERSISTED, "Undo restores the ID-matched change");
			oAssert.strictEqual(oAlreadyDeletedChange.getState(), States.LifecycleState.DELETED, "Undo does not revive earlier deletions");
		});
	});

	QUnit.module("discardVariantContent", {
		async beforeEach() {
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
			sandbox.stub(Settings, "getInstanceOrUndef").returns(new Settings({
				user: "test user"
			}));
			this.sPersistencyKey = "persistency.key";
			this.oVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.CUSTOMER,
					texts: {
						variantName: {
							value: "initialName",
							type: "XFLD"
						}
					},
					content: {},
					favorite: true
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};
			this.newVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.CUSTOMER,
					texts: {
						variantName: "Variant1"
					},
					content: {},
					favorite: true
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given discardVariantContent is called and changes are made on the initial variant", async function(assert) {
			sandbox.stub(Storage, "write").resolves();
			const oSaveSpy = sandbox.spy(FlexObjectManager, "saveFlexObjects");
			const oVariant = CompVariantManager.addVariant(this.oVariantData);
			const sVariantId = oVariant.getVariantId();

			// ensure a persisted state and empty revertData aggregation
			await CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
			assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
			assert.deepEqual(oSaveSpy.getCall(0).args[0], {
				reference: sComponentId,
				selector: oComponent,
				flexObjects: [oVariant]
			}, "the saveFlexObjects function was called with the correct parameters");

			assert.ok(true, "STEP: <<UPDATE>>, update, discard");
			CompVariantManager.updateVariant({
				id: sVariantId,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				favorite: false,
				executeOnSelection: true,
				contexts: {
					role: ["someRole"]
				},
				name: "myNewName",
				action: CompVariantManager.updateActionType.UPDATE_METADATA
			});
			assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getName(), "myNewName", "and the name is updated");
			assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
			assert.strictEqual(oVariant.getContexts().role[0], "someRole", "the variant has the correct contexts");

			assert.ok(true, "STEP: update, <<update>>, discard");
			CompVariantManager.updateVariant({
				id: sVariantId,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				content: {
					someKey: "someValue"
				},
				action: CompVariantManager.updateActionType.UPDATE
			});

			assert.strictEqual(oVariant.getRevertData().length, 2, "two revert data entries are present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.deepEqual(oVariant.getContent(), {
				someKey: "someValue"
			}, "the content is correct");

			assert.ok(true, "STEP: update, update, <<DISCARD>>");
			CompVariantManager.discardVariantContent({
				id: sVariantId,
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(oVariant.getRevertData().length, 3, "one revert data entry is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getName(), "myNewName", "and the name is updated");
			assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
			assert.deepEqual(oVariant.getContent(), {}, "the content is correct");
		});

		QUnit.test("Given discardVariantContent is called and changes are made on as saved variant", function(assert) {
			sandbox.stub(Storage, "write").resolves();
			var oVariant = CompVariantManager.addVariant(this.newVariantData);
			var sNewVariantId = oVariant.getVariantId();
			// ensure a persisted state and empty revertData aggregation
			return CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			}).then(function() {
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");

				assert.ok(true, "STEP: <<UPDATE>>, save, update, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					content: {
						someKey: "someValue"
					},
					action: CompVariantManager.updateActionType.UPDATE
				});
				assert.strictEqual(oVariant.getRevertData().length, 1, "1 revert data is present");
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");

				assert.ok(true, "STEP: update, <<SAVE>>, update, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					action: CompVariantManager.updateActionType.SAVE
				});
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getRevertData().length, 2, "2 revert data entry is present");

				assert.ok(true, "STEP: update, save, <<UPDATE>>, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					content: {
						someKey: "someNewValue"
					},
					action: CompVariantManager.updateActionType.UPDATE
				});
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someNewValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getRevertData().length, 3, "3 revert data entries are present");

				assert.ok(true, "STEP: update, save, update, <<DISCARD>>");
				CompVariantManager.discardVariantContent({
					id: sNewVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getRevertData().length, 4, "4 revert data entry is present");
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");
			}.bind(this));
		});

		QUnit.test("Given discardVariantContent is called when no changes were made", function(assert) {
			sandbox.stub(Storage, "write").resolves();
			var oVariant = CompVariantManager.addVariant(this.newVariantData);
			var sNewVariantId = oVariant.getVariantId();
			// ensure a persisted state and empty revertData aggregation
			return CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			}).then(function() {
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");

				assert.ok(true, "STEP: <<DISCARD>>");
				CompVariantManager.discardVariantContent({
					id: sNewVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data entry is present");
				assert.deepEqual(oVariant.getContent(), {}, "still empty");
				assert.deepEqual(oVariant.getName(), "Variant1", "name is still the same");
			}.bind(this));
		});

		QUnit.test("Given discardVariantContent is called and changes are made on a variant with multiple saves before", function(assert) {
			sandbox.stub(Storage, "write").resolves();
			var oVariant = CompVariantManager.addVariant(this.newVariantData);
			var sNewVariantId = oVariant.getVariantId();
			// ensure a persisted state and empty revertData aggregation
			return CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			}).then(function() {
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");

				assert.ok(true, "STEP: <<UPDATE>>, save, update, save, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					favorite: false,
					content: {
						someKey: "someValue"
					},
					executeOnSelection: true,
					name: "myNewName"
				});

				assert.ok(true, "STEP: update, <<save>>, update, save, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					action: CompVariantManager.updateActionType.SAVE
				});
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getRevertData().length, 2, "one revert data entry is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
				assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
				assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");

				assert.ok(true, "STEP: update, save, <<update>>, save, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					content: {
						someKey: "newValue"
					},
					favorite: false,
					contexts: {
						role: ["someRole"]
					}
				});

				assert.strictEqual(oVariant.getRevertData().length, 3, "two revert data entries are present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
				assert.strictEqual(oVariant.getName(), "myNewName", "and the name is updated");
				assert.strictEqual(oVariant.getContexts().role[0], "someRole", "the variant has the correct contexts");

				assert.ok(true, "STEP: update, save, update, <<save>>, discard");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					action: CompVariantManager.updateActionType.SAVE
				});

				assert.ok(true, "STEP: update, save, update, save, <<discard>>");
				CompVariantManager.discardVariantContent({
					id: sNewVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getRevertData().length, 5, "5 revert data entries are present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
				assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
				assert.deepEqual(oVariant.getContent(), {
					someKey: "newValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getContexts().role[0], "someRole", "the variant has the correct contexts");
			}.bind(this));
		});

		QUnit.test("Given discardVariantContent is called when variant changes were made", function(assert) {
			sandbox.stub(Storage, "write").resolves();
			var oVariant = CompVariantManager.addVariant(this.newVariantData);
			var sNewVariantId = oVariant.getVariantId();
			sandbox.stub(Versions, "hasVersionsModel").returns(true);
			sandbox.stub(Versions, "getVersionsModel").returns(new JSONModel({
				draftFilenames: []
			}));
			return CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			}).then(function() {
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
				assert.ok(true, "STEP: <<update>>, DISCARD");
				CompVariantManager.updateVariant({
					id: sNewVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.CUSTOMER,
					name: "myNewName",
					action: CompVariantManager.updateActionType.UPDATE
				});

				assert.strictEqual(oVariant.getRevertData().length, 1, "1 revert data entry is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.deepEqual(oVariant.getName(), "myNewName", "and the name is updated");
				var oCompVariantStateUpdateVariantStub = sandbox.stub(CompVariantManager, "updateVariant");
				assert.ok(true, "STEP: update, <<DISCARD>>");
				CompVariantManager.discardVariantContent({
					id: sNewVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.equal(oCompVariantStateUpdateVariantStub.callCount, 1, "updateVariant is called");
				assert.equal(oCompVariantStateUpdateVariantStub.getCalls()[0].args[0].layer, Layer.CUSTOMER, "layer is set in updateVariant call");
				assert.strictEqual(oVariant.getRevertData().length, 1, "1 revert data entry is present");
			}.bind(this));
		});
	});

	QUnit.module("revert", {
		async beforeEach() {
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
			this.sPersistencyKey = "persistency.key";
			this.oVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.CUSTOMER,
					texts: {
						variantName: {
							value: "initialName",
							type: "XFLD"
						}
					},
					content: {},
					favorite: true
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given updateVariant is called on a non-updatable variant and a updatable change which is then reverted", function(assert) {
			const sVariantId = "added_variant";
			const oVariant = CompVariantManager.addVariant(
				Object.assign({
					id: sVariantId,
					control: {
						getCurrentVariantId() {
							return sVariantId;
						}
					}
				}, this.oVariantData)
			);
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oVariant.getVariantId(),
				executeOnSelection: true,
				layer: Layer.USER
			});
			const oChange = CompVariantManagementState.getVariantChanges(oVariant)[0];
			assert.strictEqual(
				oChange.getContent().executeOnSelection,
				true,
				"the original change sets executeOnSelection to true"
			);
			assert.strictEqual(oChange.getContent().favorite, undefined, "the original change does not change favorite");
			assert.strictEqual(oVariant.getFavorite(), true, "favorite is originally true");

			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oVariant.getVariantId(),
				favorite: false,
				layer: Layer.USER
			});
			assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 1, "before the revert one updated change is present");
			assert.strictEqual(
				oChange.getContent().executeOnSelection,
				true,
				"the updated change sets executeOnSelection to true"
			);
			assert.strictEqual(oChange.getContent().favorite, false, "the updated change sets favorite to false");
			assert.strictEqual(oVariant.getFavorite(), false, "favorite is set to false");

			CompVariantManager.revert({
				id: oVariant.getVariantId(),
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(
				oChange.getContent().executeOnSelection,
				true,
				"the remaining change sets executeOnSelection to true"
			);
			assert.strictEqual(oChange.getContent().favorite, undefined, "the remaining change does not change favorite");
			assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 1, "one change was written - the change update was reverted");
			assert.strictEqual(oVariant.getFavorite(), true, "favorite goes back to true on the variant after the revert");
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "executeOnSelection remains true on the variant after the revert");
		});

		QUnit.test("Given a variant was updated and reverted multiple times (update, update, revert, update, revert, revert)", async function(assert) {
			sandbox.stub(Storage, "write").resolves();
			var oVariant = CompVariantManager.addVariant(this.oVariantData);
			var sVariantId = oVariant.getVariantId();

			// ensure a persisted state and empty revertData aggregation
			await CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");

			assert.ok(true, "STEP: <<UPDATE>>, update, revert, update, revert, revert");
			CompVariantManager.updateVariant({
				id: sVariantId,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				favorite: false,
				executeOnSelection: true
			});
			assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
			assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");

			assert.ok(true, "STEP: update, <<UPDATE>>, revert, update, revert, revert");
			CompVariantManager.updateVariant({
				id: sVariantId,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				favorite: true,
				content: {
					someKey: "someValue"
				},
				contexts: {
					role: ["someRole"]
				},
				name: "myNewName"
			});
			assert.strictEqual(oVariant.getRevertData().length, 2, "two revert data entries are present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
			assert.deepEqual(oVariant.getContent(), {
				someKey: "someValue"
			}, "the content is correct");
			assert.strictEqual(oVariant.getName(), "myNewName", "and the name is updated");
			assert.strictEqual(oVariant.getContexts().role[0], "someRole", "the variant has the correct contexts");

			assert.ok(true, "STEP: update, update, <<REVERT>>, update, revert, revert");
			CompVariantManager.revert({
				id: sVariantId,
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelect flag was set correctly");
			assert.deepEqual(oVariant.getContent(), {}, "the content is correct");
			assert.deepEqual(oVariant.getName(), { type: "XFLD", value: "initialName" }, "and the name is also reverted");
			assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");

			assert.ok(true, "STEP: update, update, revert, <<UPDATE>>, revert, revert");
			CompVariantManager.updateVariant({
				id: sVariantId,
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				favorite: false,
				layer: Layer.CUSTOMER,
				content: {
					someKey: "someValue"
				},
				contexts: {
					role: ["someOtherRole"]
				}
			});
			assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
			assert.deepEqual(oVariant.getContent(), {
				someKey: "someValue"
			}, "the content is correct");
			assert.strictEqual(oVariant.getRevertData().length, 2, "two revert data entries are present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(oVariant.getContexts().role[0], "someOtherRole", "the variant has the correct contexts");

			assert.ok(true, "STEP: update, update, revert, update, <<REVERT>>, revert");
			CompVariantManager.revert({
				id: sVariantId,
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.UPDATED, "the variant has the correct state");
			assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");
			assert.strictEqual(
				oVariant.getFavorite(),
				false,
				"the favorite flag was set correctly (stays the same as before the change)"
			);
			assert.strictEqual(oVariant.getExecuteOnSelection(), true, "the executeOnSelection flag was set correctly");
			assert.deepEqual(oVariant.getContent(), {}, "the content is correct");

			assert.ok(true, "STEP: update, update, revert, update, revert, <<REVERT>>");
			CompVariantManager.revert({
				id: sVariantId,
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey
			});
			assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly (original value)");
			assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data entries are present");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
			assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");
			assert.deepEqual(oVariant.getContent(), {}, "the content was set correctly");
		});

		QUnit.test("Given a variant in another layer was updated and reverted multiple times (update, update, revert, update, revert, revert)", function(assert) {
			var oWriteStub = sandbox.stub(Storage, "write").resolves();

			this.oVariantData.changeSpecificData.layer = Layer.CUSTOMER_BASE;
			this.oVariantData.changeSpecificData.favorite = false; // override default of the CUSTOMER_BASE
			var oVariant = CompVariantManager.addVariant(this.oVariantData);
			var sVariantId = oVariant.getVariantId();

			// ensure a persisted state and empty revertData aggregation
			return CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			}).then(function() {
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");

				assert.ok(true, "STEP: <<UPDATE>>, update, revert, update, revert, revert");
				CompVariantManager.updateVariant({
					isUserDependent: true,
					id: sVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					layer: Layer.CUSTOMER,
					persistencyKey: this.sPersistencyKey,
					favorite: true,
					executeOnSelection: true
				});
				assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 1, "the changes list contains one entry");
				assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");

				assert.ok(true, "STEP: update, <<UPDATE>>, revert, update, revert, revert");
				CompVariantManager.updateVariant({
					isUserDependent: true,
					id: sVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					layer: Layer.USER,
					favorite: false,
					content: {
						someKey: "someValue"
					},
					contexts: {
						role: ["someRole"]
					},
					name: "myNewName"
				});
				assert.strictEqual(oVariant.getRevertData().length, 2, "two revert data entries are present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 2, "the changes list contains two entries");
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getName(), "myNewName", "and the name is updated");
				assert.strictEqual(oVariant.getContexts().role[0], "someRole", "the variant has the correct contexts");

				assert.ok(true, "STEP: update, update, <<REVERT>>, update, revert, revert");
				CompVariantManager.revert({
					id: sVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 1, "the changes list contains one entry");
				assert.deepEqual(oVariant.getContent(), {}, "the content is correct");
				assert.deepEqual(oVariant.getName(), { type: "XFLD", value: "initialName" }, "and the name is also reverted");
				assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");

				assert.ok(true, "STEP: update, update, revert, <<UPDATE>>, revert, revert");
				CompVariantManager.updateVariant({
					isUserDependent: true,
					id: sVariantId,
					reference: sComponentId,
					componentId: sComponentId,
					persistencyKey: this.sPersistencyKey,
					favorite: false,
					content: {
						someKey: "someValue"
					},
					contexts: {
						role: ["someOtherRole"]
					}
				});
				assert.strictEqual(oVariant.getFavorite(), false, "the favorite flag was set correctly");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 2, "the changes list contains two entries");
				assert.deepEqual(oVariant.getContent(), {
					someKey: "someValue"
				}, "the content is correct");
				assert.strictEqual(oVariant.getRevertData().length, 2, "two revert data entries are present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(oVariant.getContexts().role[0], "someOtherRole", "the variant has the correct contexts");

				assert.ok(true, "STEP: update, update, revert, update, <<REVERT>>, revert");
				CompVariantManager.revert({
					id: sVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getRevertData().length, 1, "one revert data entry is present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correct");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 1, "the changes list contains one entry");
				assert.deepEqual(oVariant.getContent(), {}, "the content is correct");

				assert.ok(true, "STEP: update, update, revert, update, revert, <<REVERT>>");
				CompVariantManager.revert({
					id: sVariantId,
					reference: sComponentId,
					persistencyKey: this.sPersistencyKey
				});
				assert.strictEqual(oVariant.getFavorite(), true, "the favorite flag was set correctly");
				assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data entries are present");
				assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "the variant has the correct state");
				assert.strictEqual(CompVariantManagementState.getVariantChanges(oVariant).length, 0, "the changes list contains no entries");
				assert.strictEqual(Object.keys(oVariant.getContexts()).length, 0, "the variant has the correct contexts");
				assert.deepEqual(oVariant.getContent(), {}, "the content was set correct");
			}.bind(this)).then(function() {
				return CompVariantManager.persist({
					reference: sComponentId,
					control: oComponent,
					persistencyKey: this.sPersistencyKey
				});
			}.bind(this)).then(function() {
				assert.strictEqual(oWriteStub.callCount, 1, "only the initial variant was written");
			});
		});

		QUnit.test("Given a variant was was added and a persist was called", async function(assert) {
			var oVariant = CompVariantManager.addVariant(this.oVariantData);
			sandbox.stub(Storage, "write").resolves();

			await Settings.getInstance();

			// adding a change to test, that the remove-function not existent in changes is not called = the test does not die
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				executeOnSelection: true,
				persistencyKey: this.sPersistencyKey,
				id: oVariant.getVariantId(),
				favorite: true
			});

			await CompVariantManager.persist({
				reference: sComponentId,
				control: oComponent,
				persistencyKey: this.sPersistencyKey
			});

			assert.strictEqual(oVariant.getRevertData().length, 0, "no revert data is present");
		});

		QUnit.test("Given a variant was removed", function(assert) {
			var oVariant = CompVariantManager.addVariant(this.oVariantData);

			// simulate an already persisted state
			oVariant.setState(States.LifecycleState.PERSISTED);

			CompVariantManager.removeVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oVariant.getVariantId(),
				layer: Layer.CUSTOMER
			});

			assert.strictEqual(oVariant.getState(), States.LifecycleState.DELETED, "the variant is flagged for deletion");
			var aRevertData = oVariant.getRevertData();
			assert.strictEqual(aRevertData.length, 1, "revertData was stored");
			var oLastRevertData = aRevertData[0];
			assert.strictEqual(
				oLastRevertData.getType(),
				CompVariantManager.operationType.StateUpdate,
				"it is stored that the state was updated ..."
			);
			assert.deepEqual(oLastRevertData.getContent(), { previousState: States.LifecycleState.PERSISTED }, "... from PERSISTED");

			CompVariantManager.revert({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oVariant.getVariantId(),
				layer: Layer.CUSTOMER
			});

			aRevertData = oVariant.getRevertData();
			assert.strictEqual(aRevertData.length, 0, "after a revert... the revert data is no longer available");
			assert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "and the variant is flagged as PERSISTED");
		});
	});

	QUnit.module("overrideStandardVariant", {
		async beforeEach() {
			this.sPersistencyKey = "persistency.key";
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		function fnInitAndPrepareStandardVariant(oStandardVariantInputEnhancement) {
			const oStandardVariantInput = Object.assign({
				id: "*standard*",
				name: "Standard"
			}, oStandardVariantInputEnhancement);

			// initialize the standard variant
			CompVariantManagementState.assembleVariantList({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				standardVariant: oStandardVariantInput || {}
			});

			CompVariantManager.overrideStandardVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				executeOnSelection: false
			});

			const mCompEntities = CompVariantManagementState.getCompEntitiesByPersistencyKey({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey
			});

			return mCompEntities.find((oEntity) => oEntity.getStandardVariant?.());
		}

		function fnMockStandardVariant(bExecuteOnSelect) {
			var oMockedStandardVariant = FlexObjectFactory.createFromFileContent({
				fileName: "fileId_123",
				fileType: "variant",
				reference: sComponentId,
				selector: {
					persistencyKey: this.sPersistencyKey
				},
				layer: Layer.CUSTOMER,
				content: {
					standardvariant: true,
					executeOnSelect: bExecuteOnSelect
				}
			});
			FlexState.addDirtyFlexObjects(sComponentId, [oMockedStandardVariant], sComponentId);
			return oMockedStandardVariant;
		}

		QUnit.test("Given a standard variant, when the standard variant is overridden", function(assert) {
			const oStandardVariant = fnInitAndPrepareStandardVariant.call(this);
			assert.strictEqual(oStandardVariant.getExecuteOnSelection(), false, "then the default executeOnSelection is set to false");
		});

		QUnit.test("Given a standard variant with an applied change, when the standard variant is overridden", function(assert) {
			const oStandardVariant = fnInitAndPrepareStandardVariant.call(this);

			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oStandardVariant.getVariantId(),
				executeOnSelection: true
			});

			CompVariantManager.overrideStandardVariant({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				executeOnSelection: false
			});

			assert.strictEqual(oStandardVariant.getExecuteOnSelection(), true, "then the change is reapplied");
		});

		QUnit.test("Given a standard variant set by the loadVariants call, when the standard variant is overridden", function(assert) {
			const oStandardVariant = fnInitAndPrepareStandardVariant.call(this, {
				executeOnSelection: true
			});

			CompVariantManager.overrideStandardVariant({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				executeOnSelection: false
			});

			assert.strictEqual(oStandardVariant.getExecuteOnSelection(), false, "then the executeOnSelection is set to false");
		});

		QUnit.test("Given a standard variant set by the loadVariants call and an applied change, when the standard variant is overridden", function(assert) {
			const oStandardVariant = fnInitAndPrepareStandardVariant.call(this, {
				executeOnSelection: true
			});

			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: oStandardVariant.getVariantId(),
				executeOnSelection: true
			});

			CompVariantManager.overrideStandardVariant({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				executeOnSelection: false
			});

			assert.strictEqual(oStandardVariant.getExecuteOnSelection(), true, "then the executeOnSelection is set to true");
		});

		QUnit.test("Given a standard variant set by a back end variant flagged as standard, when the standard variant is overridden", function(assert) {
			var oMockedStandardVariant = fnMockStandardVariant.call(true);
			fnInitAndPrepareStandardVariant.call(this);

			CompVariantManager.overrideStandardVariant({
				reference: sComponentId,
				persistencyKey: this.sPersistencyKey,
				layer: Layer.CUSTOMER,
				executeOnSelection: false
			});

			assert.strictEqual(oMockedStandardVariant.getExecuteOnSelection(), false, "then the executeOnSelection is set to false");
		});
	});

	QUnit.module("Versioning is enabled", {
		async beforeEach() {
			await FlexState.initialize({
				reference: sComponentId,
				componentId: sComponentId
			});
			sandbox.stub(Versions, "hasVersionsModel").returns(true);
			this.sPersistencyKey = "persistency.key";
			var oVariantData = {
				changeSpecificData: {
					type: "pageVariant",
					layer: Layer.CUSTOMER,
					texts: {
						variantName: "initialName"
					},
					content: {},
					executeOnSelection: false
				},
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				control: {
					getCurrentVariantId() {
						return "";
					}
				}
			};

			this.oVariant = CompVariantManager.addVariant(oVariantData);
		},
		afterEach() {
			FlexState.clearState(sComponentId);
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Given updateVariant is called without being a draft version", function(assert) {
			sandbox.stub(Versions, "getVersionsModel").returns(new JSONModel({
				draftFilenames: []
			}));
			sandbox.stub(this.oVariant, "getState").returns(States.LifecycleState.UPDATED);
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getId(),
				executeOnSelection: true,
				layer: Layer.CUSTOMER
			});
			assert.equal(CompVariantManagementState.getVariantChanges(this.oVariant).length, 1, "one change was written");
			assert.equal(
				CompVariantManagementState.getVariantChanges(this.oVariant)[0].getContent().executeOnSelection,
				true,
				"the change executeOnSelection is set correct"
			);
		});

		QUnit.test("Given updateVariant is called in a draft version", function(assert) {
			sandbox.stub(Versions, "getVersionsModel").returns(new JSONModel({
				draftFilenames: [this.oVariant.getId()]
			}));

			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getId(),
				executeOnSelection: true,
				layer: Layer.CUSTOMER
			});

			assert.equal(
				this.oVariant.convertToFileContent().executeOnSelection,
				true,
				"the executeOnSelection was set within the variant"
			);
		});

		QUnit.test("Given updateVariant is called twice without being a draft version", function(assert) {
			var oUpdatedContent = {};
			sandbox.stub(Versions, "getVersionsModel").returns(new JSONModel({
				draftFilenames: []
			}));
			sandbox.stub(this.oVariant, "getState").returns(States.LifecycleState.UPDATED);
			var oSetContentSpy = sandbox.spy(this.oVariant, "setContent");
			var oSetExecuteOnSelectionSpy = sandbox.spy(this.oVariant, "setExecuteOnSelection");
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getId(),
				executeOnSelection: true,
				layer: Layer.CUSTOMER
			});
			CompVariantManager.updateVariant({
				reference: sComponentId,
				componentId: sComponentId,
				persistencyKey: this.sPersistencyKey,
				id: this.oVariant.getId(),
				content: oUpdatedContent,
				layer: Layer.CUSTOMER
			});
			assert.equal(oSetContentSpy.called, true, "and the content was stored");
			assert.equal(oSetExecuteOnSelectionSpy.called, true, "and the execute on select");
			assert.equal(
				CompVariantManagementState.getVariantChanges(this.oVariant)[0].getContent().variantContent,
				oUpdatedContent,
				"and the variant content is set correct"
			);
			assert.equal(
				CompVariantManagementState.getVariantChanges(this.oVariant)[0].getContent().executeOnSelection,
				true,
				"and the change executeOnSelection is set correct"
			);
		});
	});

	QUnit.module("checkSVMControlsForDirty", {
		before() {
			this.oControl1 = new Control("controlId1");
			this.oControl1.getModified = function() {return true;};
			this.oControl2 = new Control("controlId2");
			this.oControl2.getModified = function() {return false;};
		},
		beforeEach() {
			this.oGetSVMControlsStub = sandbox.stub(FlexState, "getSVMControls");
		},
		afterEach() {
			sandbox.restore();
		},
		after() {
			this.oControl1.destroy();
			this.oControl2.destroy();
		}
	}, function() {
		QUnit.test("with a modified control", function(assert) {
			this.oGetSVMControlsStub.returns([
				{
					getModified() { return this.oModel.getModified(); },
					oModel: { getModified: () => false }
				},
				undefined, // destroyed control
				{
					getModified() { return this.oModel.getModified(); },
					oModel: { getModified: () => true }
				}
			]);
			assert.equal(CompVariantManager.checkSVMControlsForDirty(), true, "the modified control is found");
		});

		QUnit.test("with a modified control and control without model", function(assert) {
			this.oGetSVMControlsStub.returns([
				{
					getModified() { return this.oModel.getModified(); },
					oModel: { getModified: () => false }
				},
				undefined, // destroyed control
				{
					getModified() { return this.oModel.getModified(); },
					oModel: { getModified: () => true }
				},
				{
					getModified() { return this.oModel.getModified(); },
					oModel: undefined // no model
				}
			]);
			assert.equal(CompVariantManager.checkSVMControlsForDirty(), true, "the modified control is found");
		});

		QUnit.test("without modified control", function(assert) {
			this.oGetSVMControlsStub.returns([
				{
					getModified() { return this.oModel.getModified(); },
					oModel: { getModified: () => false }
				},
				undefined // destroyed control
			]);
			assert.equal(CompVariantManager.checkSVMControlsForDirty(), false, "no modified control is found");
		});

		QUnit.test("without any control", function(assert) {
			this.oGetSVMControlsStub.returns([]);
			assert.equal(CompVariantManager.checkSVMControlsForDirty(), false, "no modified control is found");
		});
	});

	QUnit.module("filterHiddenFlexObjects", {
		beforeEach() {
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("with hidden variants", function(assert) {
			const oLiveVariant = FlexObjectFactory.createCompVariant({
				fileName: "variant1",
				variantId: "variant1",
				persisted: true,
				selector: {
					persistencyKey: "persistencyKey1"
				}
			});
			sandbox.stub(CompVariantManagementState, "getCompEntities").returns([oLiveVariant]);

			const aFlexObjects = [
				oLiveVariant,
				FlexObjectFactory.createFromFileContent({
					id: "uichange1",
					layer: Layer.USER,
					changeType: "notUpdateVariant"
				}),
				FlexObjectFactory.createFromFileContent({
					id: "uichange2",
					layer: Layer.USER,
					changeType: "updateVariant",
					selector: {
						variantId: "variant1"
					}
				}),
				FlexObjectFactory.createFromFileContent({
					id: "uichange3",
					layer: Layer.USER,
					changeType: "updateVariant",
					selector: {
						variantId: "unknownVariant"
					}
				}),
				FlexObjectFactory.createFromFileContent({
					id: "uichange4",
					layer: Layer.USER,
					changeType: "defaultVariant",
					content: {
						defaultVariantName: "unknownVariant"
					}
				}),
				FlexObjectFactory.createFromFileContent({
					id: "uichange5",
					layer: Layer.USER,
					changeType: "defaultVariant",
					content: {
						defaultVariantName: ""
					}
				})
			];
			const aFilteredFlexObjects = CompVariantManager.filterHiddenFlexObjects(aFlexObjects, "something");
			assert.strictEqual(aFilteredFlexObjects.length, 4, "updateVariant and defaultVariant changes of unknown variants are filtered out");
		});

		QUnit.test("with a change on the standard variant", function(assert) {
			// *standard* variant is valid even if not registered in comp state (e.g. SVM not yet initialized)
			sandbox.stub(CompVariantManagementState, "getCompEntities").returns([]);

			const aFlexObjects = [
				FlexObjectFactory.createFromFileContent({
					id: "uichange1",
					layer: Layer.USER,
					changeType: "updateVariant",
					selector: {
						variantId: "*standard*"
					}
				}),
				FlexObjectFactory.createFromFileContent({
					id: "uichange2",
					layer: Layer.USER,
					changeType: "defaultVariant",
					content: {
						defaultVariantName: "*standard*"
					}
				})
			];
			const aFilteredFlexObjects = CompVariantManager.filterHiddenFlexObjects(aFlexObjects, "something");
			assert.strictEqual(aFilteredFlexObjects.length, 2, "changes referencing the standard variant are always kept");
		});
	});

	QUnit.done(function() {
		oComponent.destroy();
		oComponent._restoreGetAppComponentStub();
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
