/* global QUnit */

sap.ui.define([
	"sap/m/App",
	"sap/m/VariantItem",
	"sap/m/VariantManagement",
	"sap/base/Log",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/ComponentContainer",
	"sap/ui/fl/apply/api/SmartVariantManagementApplyAPI",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/apply/_internal/flexState/compVariants/CompVariantManagementState",
	"sap/ui/fl/apply/_internal/flexState/FlexState",
	"sap/ui/fl/initial/_internal/Loader",
	"sap/ui/fl/initial/_internal/Storage",
	"sap/ui/fl/initial/_internal/StorageUtils",
	"sap/ui/fl/write/_internal/flexState/compVariants/CompVariantManager",
	"sap/ui/fl/write/_internal/flexState/FlexObjectManager",
	"sap/ui/fl/write/_internal/Storage",
	"sap/ui/fl/Layer",
	"sap/ui/thirdparty/sinon-4",
	"test-resources/sap/ui/rta/qunit/RtaQunitUtils"
], (
	App,
	VariantItem,
	VariantManagement,
	Log,
	XMLView,
	ComponentContainer,
	SmartVariantManagementApplyAPI,
	FlexObjectFactory,
	States,
	CompVariantManagementState,
	FlexState,
	Loader,
	Storage,
	StorageUtils,
	CompVariantManager,
	FlexObjectManager,
	WriteStorage,
	Layer,
	sinon,
	RtaQunitUtils
) => {
	"use strict";

	const sandbox = sinon.createSandbox();
	const sReference = "CompVariantLazyLoadingTest";
	const TestVariantManagement = VariantManagement.extend("test.sap.ui.rta.CompContentVariantManagement", {
		renderer: VariantManagement.getMetadata().getRenderer(),
		metadata: {
			properties: {
				persistencyKey: { type: "string" }
			}
		}
	});

	function createCompVariantLazyLoadResponse(aVariantDefinitions, aChangeDefinitions) {
		const oResponse = {
			...StorageUtils.getEmptyFlexDataResponse(),
			compVariants: aVariantDefinitions,
			changes: aChangeDefinitions || []
		};
		return oResponse;
	}

	QUnit.module("Given an app with comp variant lazy loading...", (oHooks) => {
		const oFixture = {};
		oHooks.beforeEach(async () => {
			const oApp = new App("compLazyLoadTestApp");
			const oView = await XMLView.create({
				id: "compLazyLoadView",
				viewName: "test-resources.sap.ui.fl.qunit.testResources.CompVariantManagementTestApp"
			});
			oApp.addPage(oView);
			await oView.loaded();
			oFixture.oComponent = RtaQunitUtils.createAndStubAppComponent(sandbox, sReference, undefined, oApp);
			oFixture.sPersistencyKey = "myCompVariantPersistencyKey";
			oFixture.oSmartVariantManagement = oView.byId("SmartVariantManagement1");
			oFixture.oComponentContainer = new ComponentContainer("compLazyLoadTestContainer", {
				component: oFixture.oComponent
			}).placeAt("qunit-fixture");

			await FlexState.initialize({
				reference: sReference,
				componentId: sReference,
				componentData: {},
				manifest: {}
			});
			sandbox.stub(FlexObjectManager, "saveFlexObjects").resolves();
		});
		oHooks.afterEach(() => {
			sandbox.restore();
			FlexState.clearRuntimeSteadyObjects(sReference, oFixture.oComponent.getId());
			oFixture.oComponentContainer.destroy();
			FlexState.clearState();
		});
		const fnCreateContentVariantManagement = async (mVariantProperties = {}) => {
			const oVariant = FlexObjectFactory.createCompVariant({
				fileName: "contentRemovedCompVariant",
				persistencyKey: oFixture.sPersistencyKey,
				layer: Layer.USER,
				favorite: true,
				content: {},
				texts: { variantName: { value: "Content Removed Variant" } },
				reference: sReference,
				...mVariantProperties
			});
			oVariant.setContentRemoved(true);
			FlexState.addRuntimeSteadyObject(sReference, oFixture.oComponent.getId(), oVariant);
			const oVariantManagement = new TestVariantManagement({
				persistencyKey: oFixture.sPersistencyKey,
				selectedKey: "*standard*",
				items: [
					new VariantItem({ key: "*standard*", title: "Standard" }),
					new VariantItem({ key: oVariant.getVariantId(), title: oVariant.getName() })
				]
			});
			oFixture.oSmartVariantManagement.getParent().addContent(oVariantManagement);
			await SmartVariantManagementApplyAPI.loadVariants({ control: oVariantManagement, standardVariant: {} });
			return { oVariant, oVariantManagement };
		};

		QUnit.test("Comp variant lazy loading: manage views loads non-favorite comp variants", async (oAssert) => {
			sandbox.stub(Loader, "getCachedFlexData").returns({
				parameters: { nonFavoriteVariantsRemoved: [oFixture.sPersistencyKey] }
			});

			FlexState.addDirtyFlexObjects(sReference, [
				FlexObjectFactory.createCompVariant({
					fileName: "favoriteCompVariant1",
					persistencyKey: oFixture.sPersistencyKey,
					layer: Layer.USER,
					favorite: true,
					content: { filterBarVariant: { filter0: "value0" } },
					texts: { variantName: { value: "Favorite Comp Variant" } },
					reference: sReference,
					support: { user: "CompUser" }
				})
			], sReference);

			const oSetCallbackSpy = sandbox.spy(oFixture.oSmartVariantManagement, "setDynamicVariantsLoadedCallback");

			await SmartVariantManagementApplyAPI.loadVariants({
				control: oFixture.oSmartVariantManagement,
				standardVariant: {}
			});

			const fnRegisteredCallback = oSetCallbackSpy.firstCall.args[0];

			const aInitialCompVariants = CompVariantManagementState.assembleVariantList({
				reference: sReference,
				persistencyKey: oFixture.sPersistencyKey,
				standardVariant: {},
				componentId: oFixture.oComponent.getId()
			});
			oAssert.strictEqual(aInitialCompVariants.length, 2,
				"Two comp variants exist in FlexState before lazy loading (Standard + 1 favorite)");

			const oCompVariantResponse = createCompVariantLazyLoadResponse([
				{
					fileName: "compVariant1",
					fileType: "variant",
					selector: { persistencyKey: oFixture.sPersistencyKey },
					layer: Layer.USER,
					content: { filterBarVariant: { filter1: "value1" } },
					favorite: false,
					texts: { variantName: { value: "Comp Variant Alpha" } },
					namespace: `apps/${sReference}/variants/`,
					reference: sReference,
					support: { user: "CompUser" }
				},
				{
					fileName: "compVariant2",
					fileType: "variant",
					selector: { persistencyKey: oFixture.sPersistencyKey },
					layer: Layer.USER,
					content: { filterBarVariant: { filter2: "value2" } },
					favorite: false,
					texts: { variantName: { value: "Comp Variant Beta" } },
					namespace: `apps/${sReference}/variants/`,
					reference: sReference,
					support: { user: "CompUser" }
				}
			], [
				{
					fileName: "compVariantChange1",
					fileType: "change",
					changeType: "updateVariant",
					selector: { persistencyKey: oFixture.sPersistencyKey, variantId: "compVariant1" },
					layer: Layer.USER,
					content: { favorite: true },
					namespace: `apps/${sReference}/changes/`,
					reference: sReference,
					support: { user: "CompUser" }
				}
			]);
			let fnResolveLoadAllCompVariants;
			const oLoadAllCompVariantsPromise = new Promise((resolve) => {
				fnResolveLoadAllCompVariants = resolve;
			});
			const oLoadAllCompVariantsStub = sandbox.stub(Storage, "loadAllCompVariants").returns(oLoadAllCompVariantsPromise);

			// --- Step 1: Invoke callback to trigger lazy loading ---
			const oCallbackResult = fnRegisteredCallback();

			oAssert.strictEqual(oLoadAllCompVariantsStub.callCount, 1, "Storage.loadAllCompVariants was called once");
			oAssert.deepEqual(
				oLoadAllCompVariantsStub.firstCall.args[0],
				{ reference: sReference, persistencyKey: oFixture.sPersistencyKey },
				"loadAllCompVariants called with correct reference and persistencyKey"
			);

			fnResolveLoadAllCompVariants(oCompVariantResponse);
			await oCallbackResult;

			// --- Step 2: Verify idempotency guard ---
			oAssert.ok(
				FlexState.getLazyVariantsLoaded(sReference).includes(oFixture.sPersistencyKey),
				"Persistency key is marked as lazy-loaded in FlexState"
			);

			await fnRegisteredCallback();
			oAssert.strictEqual(oLoadAllCompVariantsStub.callCount, 1,
				"Second callback invocation skips loading (idempotency guard)");

			// --- Step 3: Verify comp variants were added to FlexState ---
			const aLazyLoadedCompVariants = CompVariantManagementState.assembleVariantList({
				reference: sReference,
				persistencyKey: oFixture.sPersistencyKey,
				standardVariant: {},
				componentId: oFixture.oComponent.getId()
			});
			oAssert.strictEqual(aLazyLoadedCompVariants.length, 4,
				"Four comp variants in FlexState (Standard + 1 favorite + 2 lazy-loaded)");

			const aCompVariantNames = aLazyLoadedCompVariants.map((oObj) => oObj.getName());
			oAssert.ok(aCompVariantNames.includes("Favorite Comp Variant"), "Favorite Comp Variant is in FlexState");
			oAssert.ok(aCompVariantNames.includes("Comp Variant Alpha"), "Comp Variant Alpha is in FlexState");
			oAssert.ok(aCompVariantNames.includes("Comp Variant Beta"), "Comp Variant Beta is in FlexState");

			const oCompVariantAlpha = aLazyLoadedCompVariants.find((oObj) => oObj.getName() === "Comp Variant Alpha");
			oAssert.strictEqual(oCompVariantAlpha.getFavorite(), true,
				"updateVariant change was applied - Comp Variant Alpha is marked as favorite");
		});

		QUnit.test("Comp variant selection waits for content and applies updateVariant changes before select", async (oAssert) => {
			const { oVariant, oVariantManagement } = await fnCreateContentVariantManagement();
			const oBaseContent = { filterBarVariant: { filter1: "base" } };
			const oUpdatedContent = { filterBarVariant: { filter1: "updated" } };
			const oEffectiveContent = { filterBarVariant: { filter1: "latest" } };
			const oReturnedContent = { filterBarVariant: { filter1: "returned" } };
			let fnResolveContent;
			const pContent = new Promise((fnResolve) => {
				fnResolveContent = fnResolve;
			});
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").returns(pContent);
			const oSelectSpy = sandbox.spy();
			oVariantManagement.attachSelect((oEvent) => {
				oSelectSpy(oEvent.getParameter("key"));
				oAssert.deepEqual(oVariant.getContent(), oReturnedContent, "Select observes returned updates on the live variant");
				oAssert.strictEqual(oVariant.getContentRemoved(), false, "Content is marked loaded before select");
			});
			[oUpdatedContent, oEffectiveContent].forEach((oContent, iIndex) => {
				const oChange = {
					fileName: `contentUpdate${iIndex}`,
					fileType: "change",
					changeType: "updateVariant",
					selector: { persistencyKey: oFixture.sPersistencyKey, variantId: oVariant.getVariantId() },
					layer: Layer.USER,
					content: { variantContent: oContent },
					reference: sReference
				};
				FlexState.addNewObjects({
					reference: sReference,
					componentId: oFixture.oComponent.getId(),
					newData: { changes: [oChange] }
				});
			});

			const pSelection = oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());
			oAssert.strictEqual(oSelectSpy.callCount, 0, "Select is not fired while the content request is pending");
			oAssert.deepEqual(oVariant.getContent(), oEffectiveContent, "Cached updates are preserved while base content is loading");
			fnResolveContent({
				compVariant: { ...oVariant.convertToFileContent(), content: oBaseContent },
				changes: [{
					fileName: "returnedContentUpdate",
					fileType: "change",
					changeType: "updateVariant",
					selector: { persistencyKey: oFixture.sPersistencyKey, variantId: oVariant.getVariantId() },
					layer: Layer.USER,
					content: { variantContent: oReturnedContent },
					reference: sReference
				}]
			});
			await pSelection;

			oAssert.strictEqual(oSelectSpy.callCount, 1, "The first selection completes once");
			oAssert.strictEqual(oSelectSpy.firstCall.args[0], oVariant.getVariantId(), "The requested variant is selected");
			const aChanges = CompVariantManagementState.getVariantChanges(oVariant);
			oAssert.strictEqual(aChanges.length, 3, "Cached and returned update changes are registered");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The loaded variant remains persisted");
			oAssert.strictEqual(
				aChanges.every((oChange) => oChange.getState() === States.LifecycleState.PERSISTED),
				true,
				"The loaded changes remain persisted"
			);
			await oVariantManagement.setCurrentVariantKey("*standard*");
			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());
			oAssert.strictEqual(oLoadStub.callCount, 1, "Switching back to the loaded variant does not request its content again");
		});

		QUnit.test("Content-only responses hydrate the selected variant before select without loading it twice", async (oAssert) => {
			const { oVariant, oVariantManagement } = await fnCreateContentVariantManagement();
			const sName = oVariant.getName();
			const oContent = { filterBarVariant: { CompanyName: "A" } };
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({ content: oContent });
			const oSelectSpy = sandbox.spy();
			oVariantManagement.attachSelect((oEvent) => {
				oSelectSpy(oEvent.getParameter("key"));
				oAssert.deepEqual(oVariant.getContent(), oContent, "Select observes the loaded content");
				oAssert.strictEqual(oVariant.getContentRemoved(), false, "Content is marked loaded before select");
			});

			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());

			oAssert.strictEqual(oVariant.getName(), sName, "The existing variant name is retained");
			oAssert.strictEqual(oVariant.getFavorite(), true, "The favorite flag is retained");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The hydrated variant stays persisted");
			oAssert.strictEqual(oSelectSpy.callCount, 1, "Initial selection completes once");
			await oVariantManagement.setCurrentVariantKey("*standard*");
			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());
			oAssert.strictEqual(oLoadStub.callCount, 1, "Switching back does not request the content again");
		});

		QUnit.test("Rename and favorite save preserves unloaded PUBLIC content until selection", async (oAssert) => {
			const { oVariant, oVariantManagement } = await fnCreateContentVariantManagement({ layer: Layer.PUBLIC, favorite: false });
			const mProperties = {
				reference: sReference,
				componentId: oFixture.oComponent.getId(),
				persistencyKey: oFixture.sPersistencyKey,
				id: oVariant.getVariantId()
			};
			const oContent = { filterBarVariant: { CompanyName: "A" } };
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent").resolves({ content: oContent });
			FlexObjectManager.saveFlexObjects.restore();
			const oUpdateStub = sandbox.stub(WriteStorage, "update").resolves({ response: [] });
			const oWriteStub = sandbox.stub(WriteStorage, "write").resolves({ response: [] });
			CompVariantManager.updateVariant({ ...mProperties, layer: Layer.PUBLIC, name: "Renamed Before Selection" });
			CompVariantManager.updateVariant({ ...mProperties, layer: Layer.USER, favorite: true });

			await CompVariantManager.persist({
				reference: sReference, persistencyKey: oFixture.sPersistencyKey, control: oVariantManagement
			});

			oAssert.ok(oUpdateStub.notCalled, "Saving metadata does not PUT the unloaded variant");
			oAssert.ok(oLoadStub.notCalled, "Metadata edits do not eagerly load content");
			const aSavedFiles = oWriteStub.getCalls().flatMap(({ args: [mWriteProperties] }) => mWriteProperties.flexObjects);
			oAssert.strictEqual(aSavedFiles.length, 2, "Rename and favorite changes are both saved");
			oAssert.ok(aSavedFiles.every((oFile) => oFile.fileType === "change"), "Only change files are sent to Storage");
			oAssert.ok(aSavedFiles.every((oFile) => !("variantContent" in oFile.content)), "No change sends placeholder variant content");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "Content remains unloaded after the metadata save");
			const oSelectSpy = sandbox.spy();
			oVariantManagement.attachSelect((oEvent) => {
				oSelectSpy(oEvent.getParameter("key"));
				oAssert.deepEqual(oVariant.getContent(), oContent, "Select observes the original backend content");
				oAssert.strictEqual(oVariant.getName(), "Renamed Before Selection", "Hydration reapplies the saved rename");
				oAssert.strictEqual(oVariant.getFavorite(), true, "Hydration preserves the saved favorite");
			});

			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());

			oAssert.strictEqual(oLoadStub.callCount, 1, "Selection loads the preserved content once");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "The content is marked loaded");
			oAssert.strictEqual(oVariant.getState(), States.LifecycleState.PERSISTED, "The loaded variant remains persisted");
			oAssert.strictEqual(oSelectSpy.callCount, 1, "Selection completes once");
			await oVariantManagement.setCurrentVariantKey("*standard*");
			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());
			oAssert.strictEqual(oLoadStub.callCount, 1, "Switching back does not request the content again");
		});

		QUnit.test("Comp variant initial selection logs a content failure and allows a later retry", async (oAssert) => {
			const { oVariant, oVariantManagement } = await fnCreateContentVariantManagement();
			const oExpectedError = new Error("Content request failed");
			const oContent = { filterBarVariant: { filter1: "retried" } };
			const oLoadStub = sandbox.stub(Storage, "loadCompVariantContent");
			oLoadStub.onFirstCall().rejects(oExpectedError);
			oLoadStub.onSecondCall().resolves({
				compVariant: { ...oVariant.convertToFileContent(), content: oContent },
				changes: []
			});
			const oLogSpy = sandbox.spy(Log, "error");
			const oSelectSpy = sandbox.spy();
			oVariantManagement.attachSelect(oSelectSpy);

			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());

			oAssert.strictEqual(oSelectSpy.callCount, 1, "Initial selection still finalizes after the callback rejects");
			oAssert.strictEqual(oLogSpy.callCount, 1, "The failed content callback is logged");
			oAssert.strictEqual(oLogSpy.firstCall.args[1], oExpectedError, "The log includes the original error");
			oAssert.strictEqual(oVariant.getContentRemoved(), true, "The failed load leaves the variant retryable");
			oAssert.deepEqual(oVariant.getContent(), {}, "The failed load does not overwrite content");
			await oVariantManagement.setCurrentVariantKey("*standard*");
			await oVariantManagement.setCurrentVariantKey(oVariant.getVariantId());
			oAssert.strictEqual(oLoadStub.callCount, 2, "Selecting the variant again retries the content request");
			oAssert.deepEqual(oVariant.getContent(), oContent, "The retry applies content without requiring update changes");
			oAssert.strictEqual(oVariant.getContentRemoved(), false, "The successful retry clears contentRemoved");
		});
	});

	QUnit.done(() => {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
