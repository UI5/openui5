/* global QUnit */

sap.ui.define([
	"sap/base/security/URLListValidator",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/IconPool",
	"sap/ui/core/Lib",
	"sap/ui/fl/Utils",
	"sap/ui/fl/util/FocusPolicy",
	"sap/ui/fl/util/IFrame",
	"sap/ui/model/json/JSONModel",
	"sap/ui/layout/VerticalLayout",
	"sap/ui/dt/DesignTime",
	"sap/ui/dt/Util",
	"sap/ui/rta/command/CommandFactory",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/fl/write/api/ChangesWriteAPI",
	"sap/uxap/ObjectPageLayout",
	"sap/uxap/ObjectPageSection",
	"sap/uxap/ObjectPageSubSection",
	"sap/ui/rta/plugin/iframe/AddIFrame",
	"sap/ui/rta/plugin/iframe/AddIFrameDialog",
	"sap/ui/thirdparty/sinon-4",
	"sap/base/util/uid",
	"sap/m/Button",
	"test-resources/sap/ui/rta/qunit/RtaQunitUtils",
	"sap/ui/qunit/utils/nextUIUpdate"
], function(
	URLListValidator,
	XMLView,
	IconPool,
	Lib,
	Utils,
	FocusPolicy,
	IFrame,
	JSONModel,
	VerticalLayout,
	DesignTime,
	DtUtil,
	CommandFactory,
	OverlayRegistry,
	ChangesWriteAPI,
	ObjectPageLayout,
	ObjectPageSection,
	ObjectPageSubSection,
	AddIFramePlugin,
	AddIFrameDialog,
	sinon,
	uid,
	Button,
	RtaQunitUtils,
	nextUIUpdate
) {
	"use strict";

	const TEST_URL = "http://www.sap.com";
	const viewContent = '<mvc:View xmlns:mvc="sap.ui.core.mvc">' + "</mvc:View>";

	let oMockedViewWithStableId;
	XMLView.create({
		id: "mockview",
		definition: viewContent
	}).then(function(oView) {
		oMockedViewWithStableId = oView;
		QUnit.start();
	});

	const sandbox = sinon.createSandbox();

	QUnit.module("Given a designTime and addIFrame plugin are instantiated for an ObjectPageLayout", {
		async beforeEach(assert) {
			const done = assert.async();
			this.oMockedAppComponent = RtaQunitUtils.createAndStubAppComponent(sandbox);
			sandbox.stub(Utils, "getViewForControl").returns(oMockedViewWithStableId);
			this.oOpenStub = sandbox.stub(AddIFrameDialog.prototype, "open").callsFake(function() {
				return Promise.resolve({
					frameUrl: TEST_URL
				});
			});

			sandbox.stub(ChangesWriteAPI, "getChangeHandler").resolves();
			this.oAddIFrame = new AddIFramePlugin({
				commandFactory: new CommandFactory()
			});
			this.oObjectPageSection = new ObjectPageSection(oMockedViewWithStableId.createId("section"), {
				title: "section title",
				subSections: [
					new ObjectPageSubSection("subSection", {
						title: "sub section title",
						blocks: [new VerticalLayout()]
					})
				]
			});
			this.oObjectPageLayout = new ObjectPageLayout(oMockedViewWithStableId.createId("opl"), {
				sections: [this.oObjectPageSection]
			});
			this.oButton = new Button(oMockedViewWithStableId.createId("button"), {
				text: "buttonTitle"
			});
			this.oVerticalLayout = new VerticalLayout(oMockedViewWithStableId.createId("verticalLayout"), {
				content: [this.oObjectPageLayout, this.oButton]
			}).placeAt("qunit-fixture");

			this.sNewControlID = oMockedViewWithStableId.createId(uid());
			this.oNewObjectPageSection = new ObjectPageSection(this.sNewControlID);
			this.oObjectPageLayout.addSection(this.oNewObjectPageSection);

			this.oDesignTime = new DesignTime({
				rootElements: [this.oVerticalLayout],
				plugins: [this.oAddIFrame]
			});

			await nextUIUpdate();

			this.oDesignTime.attachEventOnce("synced", function() {
				this.oLayoutOverlay = OverlayRegistry.getOverlay(this.oVerticalLayout);
				this.oObjectPageLayoutOverlay = OverlayRegistry.getOverlay(this.oObjectPageLayout);
				this.oObjectPageSectionOverlay = OverlayRegistry.getOverlay(this.oObjectPageSection);
				this.oNewObjectPageSectionOverlay = OverlayRegistry.getOverlay(this.oNewObjectPageSection);
				this.oButtonOverlay = OverlayRegistry.getOverlay(this.oButton);

				done();
			}.bind(this));
		},
		afterEach() {
			sandbox.restore();
			this.oMockedAppComponent.destroy();
			this.oVerticalLayout.destroy();
			this.oDesignTime.destroy();
		}

	}, function() {
		QUnit.test("when the getMenuItems() is called to check texts, with addIFrame defined on more than one aggregations", async function(assert) {
			const sExpectedSectionText = "Section text";
			const sExpectedHeaderText = "Header text";
			const oRegisterFontSpy = sandbox.spy(IconPool, "registerFont");
			const oFontLoadedSpy = sandbox.spy(IconPool, "fontLoaded");

			const oRtaTextResources = Lib.getResourceBundleFor("sap.ui.rta");
			sandbox.stub(oRtaTextResources, "getText")
			.withArgs("CTX_ADDIFRAME", ["as foo"]).returns(sExpectedSectionText)
			.withArgs("CTX_ADDIFRAME", ["as bar"]).returns(sExpectedHeaderText);

			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "as foo",
								additionalInfoKey: "ADDITIONALINFO_I18N_KEY"
							}
						}
					},
					header: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "as bar"
							}
						}
					}
				}
			});

			sandbox.stub(this.oObjectPageLayoutOverlay.getDesignTimeMetadata(), "getLibraryText")
			.callThrough()
			.withArgs(this.oObjectPageLayoutOverlay.getElement(), "ADDITIONALINFO_I18N_KEY")
			.returns("Additional Info");

			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageLayoutOverlay]);

			assert.strictEqual(oRegisterFontSpy.callCount, 1, "the font was registered");
			assert.ok(oFontLoadedSpy.calledWith("tnt"), "the font was waited for");
			assert.strictEqual(
				aMenuItems[0].text, sExpectedSectionText,
				"the Section text via the designtime is correct"
			);
			assert.strictEqual(
				aMenuItems[0].additionalInfo,
				"Additional Info",
				"the additionalInfo is correct"
			);
			assert.strictEqual(
				aMenuItems[1].text, sExpectedHeaderText,
				"the header text via the aggregation names is correct"
			);
			assert.strictEqual(
				aMenuItems[1].additionalInfo,
				undefined,
				"the additionalInfo is not given as expected"
			);
			assert.strictEqual(aMenuItems[0].aggregationRelevant, true, "the first action is flagged as aggregation-relevant");
			assert.strictEqual(aMenuItems[1].aggregationRelevant, true, "the second action is flagged as aggregation-relevant");
			assert.ok(aMenuItems.every((oItem) => oItem.parametersInContext), "all iframe actions defer parameter details to context");
			assert.deepEqual(aMenuItems[0].parameters, this.oAddIFrame.getParameters(), "the plugin retains full parameter details");
		});

		QUnit.test("when an overlay has no addIFrame action designTimeMetadata", async function(assert) {
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			await DtUtil.waitForSynced(this.oDesignTime)();
			assert.strictEqual(this.oAddIFrame.isAvailable([this.oObjectPageLayoutOverlay], false), false, "then isAvailable is called and it returns false");
			assert.strictEqual(this.oAddIFrame.isEnabled("dummyAggregation", [this.oObjectPageLayoutOverlay]), false, "then isEnabled is called and it returns false");
			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageLayoutOverlay, false);
			assert.notOk(bIsEditable, "then the overlay is not editable");
		});

		QUnit.test("when an overlay has addIFrame action in designTimeMetadata, but has no isEnabled property defined", async function(assert) {
			const oAction = {
				changeType: "addIFrame",
				text: "foo"
			};
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: oAction
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			await DtUtil.waitForSynced(this.oDesignTime)();
			assert.strictEqual(
				this.oAddIFrame.isAvailable([this.oObjectPageLayoutOverlay], {}, false),
				true,
				"then isAvailable is called and it returns true"
			);
			assert.strictEqual(
				this.oAddIFrame.isEnabled([this.oObjectPageLayoutOverlay], { action: oAction }),
				true,
				"then isEnabled is called and it returns true"
			);
			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageLayoutOverlay, false);
			assert.ok(bIsEditable, "then the overlay is editable");
		});

		QUnit.test("when an overlay has addIFrame action designTime metadata, has no changeType and isEnabled property is true", async function(assert) {
			const oAction = {
				isEnabled: true,
				text: "foo"
			};
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: oAction
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			await DtUtil.waitForSynced(this.oDesignTime)();
			assert.strictEqual(
				this.oAddIFrame.isAvailable([this.oObjectPageLayoutOverlay], {}, false),
				false,
				"then isAvailable is called and then it returns false"
			);
			assert.strictEqual(
				this.oAddIFrame.isEnabled([this.oObjectPageLayoutOverlay], { action: oAction }),
				true,
				"then isEnabled is called and then it returns correct value"
			);
			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageLayoutOverlay, false);
			assert.notOk(bIsEditable, "then the overlay is not editable");
		});

		QUnit.test("when an overlay has addIFrame action on a responsible element", async function(assert) {
			assert.expect(9);
			const sText = "as Section";
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: sText
							}
						}
					}
				}
			});

			const sExpectedText = "Section text";
			const oRtaTextResources = Lib.getResourceBundleFor("sap.ui.rta");
			sandbox.stub(oRtaTextResources, "getText").withArgs("CTX_ADDIFRAME", [sText]).returns(sExpectedText);

			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					getResponsibleElement: function(oElement) {
						if (oElement === this.oButton) {
							return this.oObjectPageSection;
						}
					}.bind(this),
					actionsFromResponsibleElement: ["addIFrame"]
				}
			});

			this.oAddIFrame.deregisterElementOverlay(this.oButtonOverlay);
			this.oAddIFrame.registerElementOverlay(this.oButtonOverlay);

			async function checkMenuItemWhenActionAvailable(oPlugin, oSourceOverlay, oResponsibleElementOverlay) {
				const aMenuItems = await oPlugin.getMenuItems([oSourceOverlay]);
				assert.equal(aMenuItems.length, 1, "then one menu item was returned when the action is available on the responsible element overlay");

				assert.strictEqual(aMenuItems[0].enabled([oSourceOverlay], { action: aMenuItems[0] }), true, "then the menu item is enabled");
				assert.strictEqual(typeof aMenuItems[0].handler, "function", "then menu item handler is a function");
				assert.strictEqual(aMenuItems[0].text, sExpectedText, "then menu item has the expected text");

				assert.equal(aMenuItems[0].id, "CTX_CREATE_SIBLING_IFRAME", "there the menu item is for a sibling");
				assert.deepEqual(aMenuItems[0].responsible[0], oResponsibleElementOverlay, "then the menu item contains the responsible element overlay");
			}

			await DtUtil.waitForSynced(this.oDesignTime)();
			assert.strictEqual(this.oAddIFrame.isAvailable([this.oButtonOverlay], {}, true), true, "then isAvailable returns true as a sibling");
			assert.strictEqual(
				this.oAddIFrame.isAvailable([this.oButtonOverlay], {}, false), true,
				"then isAvailable returns true for child since responsible element has addIFrame on subSections"
			);

			let bAvailable = true;
			sandbox.stub(this.oAddIFrame, "isAvailable").callsFake((aElementOverlays, oAction, bSibling) => {
				if (bSibling === true && (aElementOverlays[0] === this.oButtonOverlay) || aElementOverlays[0] === this.oObjectPageSectionOverlay) {
					return bAvailable;
				}
			});

			await checkMenuItemWhenActionAvailable(this.oAddIFrame, this.oButtonOverlay, this.oObjectPageSectionOverlay);

			bAvailable = false;
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oButtonOverlay]);
			assert.equal(aMenuItems.length, 0, "then no menu item was returned when the action is not available on the responsible element overlay");
		});

		QUnit.test("when an overlay has an addIFrame action in designTimeMetadata, and isEnabled property is a function", async function(assert) {
			assert.expect(11);
			const oAction = {
				changeType: "addIFrame",
				isEnabled(oElement) {
					return oElement.getMetadata().getName() === "sap.uxap.ObjectPageLayout";
				},
				text: "foo"
			};
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: oAction
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			await DtUtil.waitForSynced(this.oDesignTime)();
			assert.strictEqual(
				this.oAddIFrame.isAvailable([this.oObjectPageLayoutOverlay], {}, false), true,
				"then isAvailable is called and it returns true"
			);
			assert.strictEqual(
				this.oAddIFrame.isEnabled([this.oObjectPageLayoutOverlay], { action: oAction }), true,
				"then isEnabled is called and it returns correct value from function call"
			);
			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageLayoutOverlay, false);
			assert.ok(bIsEditable, "then the overlay is editable");

			let oCheckOverlay;

			sandbox.stub(this.oAddIFrame, "isEnabled").callsFake(function(aElementOverlays) {
				assert.strictEqual(aElementOverlays[0].getId(), oCheckOverlay.getId(), "then isEnabled() was called with the correct overlay");
			});

			async function getMenuItems(oOverlay) {
				oCheckOverlay = oOverlay;
				const aResultMenuItems = await this.oAddIFrame.getMenuItems([oOverlay]);
				return aResultMenuItems;
			}

			let aMenuItems = await getMenuItems.call(this, this.oObjectPageLayoutOverlay);

			assert.strictEqual(aMenuItems.length, 1, "Only one menu item is returned");
			assert.equal(aMenuItems[0].id, "CTX_CREATE_CHILD_IFRAME_SECTIONS", "there is an entry for create child section");
			aMenuItems[0].handler([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });
			aMenuItems[0].enabled([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });

			aMenuItems = await getMenuItems.call(this, this.oNewObjectPageSectionOverlay);
			assert.strictEqual(aMenuItems.length, 2, "Two menu items are returned (sibling and child)");
			assert.equal(aMenuItems[0].id, "CTX_CREATE_SIBLING_IFRAME", "there is an entry for create sibling section");
			assert.equal(aMenuItems[1].id, "CTX_CREATE_CHILD_IFRAME_SUBSECTIONS", "there is an entry for create child subsection");
			aMenuItems[0].handler([this.oNewObjectPageSectionOverlay], { menuItem: aMenuItems[0] });
			aMenuItems[0].enabled([this.oNewObjectPageSectionOverlay], { menuItem: aMenuItems[0] });
			aMenuItems[1].handler([this.oNewObjectPageSectionOverlay], { menuItem: aMenuItems[1] });
			aMenuItems[1].enabled([this.oNewObjectPageSectionOverlay], { menuItem: aMenuItems[1] });
		});

		QUnit.test("when the action is triggered, but the dialog is cancelled", async function(assert) {
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								isEnabled(oElement) {
									return oElement.getMetadata().getName() === "sap.uxap.ObjectPageLayout";
								},
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);
			await DtUtil.waitForSynced(this.oDesignTime)();

			this.oOpenStub.resolves(undefined);
			const oGetCommandStub = sandbox.stub(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageLayoutOverlay]);
			try {
				await aMenuItems[0].handler([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });
			} catch (oError) {
				assert.ok(false, "should not go here");
			}
			assert.strictEqual(oGetCommandStub.callCount, 0, "then no command is created");
		});

		QUnit.test("when an overlay has an addIFrame action with changeOnRelevantContainer true, but its relevant container has no stable ID", async function(assert) {
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								changeOnRelevantContainer: true
							},
							text: "foo"
						}
					}
				}
			});
			sandbox.stub(this.oAddIFrame, "hasStableId").callsFake(function(oOverlay) {
				if (oOverlay === this.oLayoutOverlay) {
					return false;
				}
				return true;
			}.bind(this));
			sandbox.stub(this.oObjectPageSectionOverlay, "getRelevantContainer").returns(this.oObjectPageSection);

			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);
			await DtUtil.waitForSynced(this.oDesignTime)();
			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageSectionOverlay, true);
			assert.notOk(bIsEditable, "then the overlay is not editable");
		});

		QUnit.test("when a sibling overlay has an addIFrame action designTimeMetadata, but for another aggregation", async function(assert) {
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					toolBar: {
						actions: {
							addIFrame: {
								changeType: "addToolbarContainer",
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			const bIsEditable = await this.oAddIFrame._isEditableCheck(this.oObjectPageLayoutOverlay, true);
			assert.notOk(bIsEditable, "then the overlay is not editable");
		});

		QUnit.test("when the designTimeMetadata has a getContainerIndex property and a function _determineIndex() is called", function(assert) {
			const vAction = {
				aggregationName: "sections",
				getIndex(oForm, oFormContainer) {
					const sAggregationName = vAction.aggregationName;
					const oMetadata = oForm.getMetadata();
					const oAggregation = oMetadata.getAggregation(sAggregationName);
					const sGetter = oAggregation._sGetter;
					const aContainers = oForm[sGetter]();
					let iIndex;
					if (oFormContainer) {
						iIndex = aContainers.indexOf(oFormContainer) + 1;
					} else {
						iIndex = aContainers.length;
					}
					return iIndex;
				}
			};

			assert.deepEqual(this.oAddIFrame._determineIndex(this.oObjectPageLayout, undefined, vAction.aggregationName, vAction.getIndex), 2, "then the correct index of the new added section is returned from the function call");
		});

		QUnit.test("when the designTimeMetadata has no getContainerIndex property given and a function _determineIndex() is called", function(assert) {
			const vAction = {
				aggregationName: "sections",
				changeType: "addIFrame"
			};

			assert.deepEqual(this.oAddIFrame._determineIndex(this.oObjectPageLayout, undefined, vAction.aggregationName, undefined), 0, "then the default index calculation would start and returns the right index");
		});

		QUnit.test("when the designTimeMetadata has a getCreatedContainerId property and a function getCreatedContainerId() is called", function(assert) {
			const vAction = {
				getCreatedContainerId(sNewControlID) {
					return sNewControlID;
				}
			};

			assert.deepEqual(this.oAddIFrame.getCreatedContainerId(vAction, this.sNewControlID),
				this.oNewObjectPageSectionOverlay.getElement().getId(),
				"then the correct id is returned");
		});

		QUnit.test("when the designTimeMetadata has no getCreatedContainerId property and a function getCreatedContainerId() is called", function(assert) {
			const vAction = {
				changeType: "addIFrame"
			};

			assert.deepEqual(this.oAddIFrame.getCreatedContainerId(vAction, this.sNewControlID),
				this.oNewObjectPageSectionOverlay.getElement().getId(),
				"then the correct id is returned");
		});

		QUnit.test("when the menu item handler is called with the parent overlay", async function(assert) {
			const fnDone = assert.async();

			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			this.oAddIFrame.attachEventOnce("elementModified", function(oEvent) {
				const oCommand = oEvent.getParameter("command");
				assert.ok(oCommand, "then command is available");
				assert.strictEqual(oCommand.getMetadata().getName(), "sap.ui.rta.command.AddIFrame", "and command is of the correct type");
				assert.notOk(oEvent.getParameter("action"), "then the action is not in the event");
				fnDone();
			});

			await DtUtil.waitForSynced(this.oDesignTime)();
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageLayoutOverlay]);
			aMenuItems[0].handler([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });
		});

		QUnit.test("when the menu item handler is called with the sibling overlay", async function(assert) {
			const fnDone = assert.async();
			const sTitle = "Potato";

			this.oOpenStub.callsFake(function() {
				return Promise.resolve({
					frameUrl: TEST_URL,
					title: sTitle
				});
			});

			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								getCreatedContainerId() {},
								text: "foo"
							}
						}
					}
				}
			});

			this.oAddIFrame.attachEventOnce("elementModified", function(oEvent) {
				const oCommand = oEvent.getParameter("command");
				assert.ok(oCommand, "then command is available");
				assert.strictEqual(oCommand.getMetadata().getName(), "sap.ui.rta.command.AddIFrame", "and command is of the correct type");
				assert.ok(oEvent.getParameter("action"), "then the action is in the event");
				assert.deepEqual(oCommand.getIndex(), 1, "then the correct index is in the command");
				assert.strictEqual(oEvent.getParameter("title"), sTitle, "then the title is in the event");
				fnDone();
			});

			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageSectionOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageSectionOverlay);

			await DtUtil.waitForSynced(this.oDesignTime)();
			const oMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageSectionOverlay]);
			oMenuItems[0].handler([this.oObjectPageSectionOverlay], { menuItem: oMenuItems[0] });
		});
		QUnit.test("when the menu item handler is called for a subsection aggregation (with getCreatedContainerId)", async function(assert) {
			const fnDone = assert.async();
			const sTitle = "Subsection iFrame";

			this.oOpenStub.callsFake(function() {
				return Promise.resolve({
					frameUrl: TEST_URL,
					title: sTitle
				});
			});

			this.oObjectPageSectionOverlay.setDesignTimeMetadata({
				aggregations: {
					subSections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "foo",
								getCreatedContainerId(sNewControlID) {
									return sNewControlID;
								}
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageSectionOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageSectionOverlay);

			this.oAddIFrame.attachEventOnce("elementModified", function(oEvent) {
				assert.strictEqual(
					this.oOpenStub.lastCall.args[0].asContainer,
					true,
					"then the dialog is opened with asContainer=true so the title field is shown for the subsection"
				);
				assert.strictEqual(oEvent.getParameter("title"), sTitle, "then the entered subsection title is in the event");
				fnDone();
			}, this);

			await DtUtil.waitForSynced(this.oDesignTime)();
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageSectionOverlay]);
			const oChildMenuItem = aMenuItems.find((oItem) => !oItem.bAsSibling);
			oChildMenuItem.handler([this.oObjectPageSectionOverlay], { menuItem: oChildMenuItem });
		});

		QUnit.test("when the dialog returns without allowFocusWithoutUserActivation (unsupported policy)", async function(assert) {
			const fnDone = assert.async();
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(false);
			this.oOpenStub.callsFake(() => Promise.resolve({
				frameUrl: TEST_URL,
				title: "myTitle"
			}));

			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			const oGetCommandSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");

			this.oAddIFrame.attachEventOnce("elementModified", () => {
				const mPassedSettings = oGetCommandSpy.lastCall.args[2];
				assert.notOk(
					"allowFocusWithoutUserActivation" in mPassedSettings,
					"then the property is not forwarded to the command factory"
				);
				fnDone();
			});

			await DtUtil.waitForSynced(this.oDesignTime)();
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageLayoutOverlay]);
			aMenuItems[0].handler([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });
		});

		QUnit.test("when the dialog returns with allowFocusWithoutUserActivation=false (supported policy)", async function(assert) {
			const fnDone = assert.async();
			// the browser of the test run may not support the policy
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(true);
			this.oOpenStub.callsFake(() => Promise.resolve({
				frameUrl: TEST_URL,
				title: "myTitle",
				allowFocusWithoutUserActivation: false
			}));

			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageLayoutOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageLayoutOverlay);

			const oGetCommandSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");

			this.oAddIFrame.attachEventOnce("elementModified", () => {
				const mPassedSettings = oGetCommandSpy.lastCall.args[2];
				assert.strictEqual(
					mPassedSettings.allowFocusWithoutUserActivation,
					false,
					"then the property value is forwarded to the command factory"
				);
				fnDone();
			});

			await DtUtil.waitForSynced(this.oDesignTime)();
			const aMenuItems = await this.oAddIFrame.getMenuItems([this.oObjectPageLayoutOverlay]);
			aMenuItems[0].handler([this.oObjectPageLayoutOverlay], { menuItem: aMenuItems[0] });
		});

		RtaQunitUtils.testGetParameters(function() {
			return this.oAddIFrame;
		}, ["isSibling", "aggregation", "index", "frameUrl"]);

		QUnit.test("when getContext is called", async function(assert) {
			const aUrlParameters = [
				{ label: "ProductID", key: "{ProductID}", value: "SYNTHETIC-PRODUCT-607", type: "Edm.String" },
				{ label: "email", key: "{$user>/email}", value: "private-iframe-user-607@example.invalid" }
			];
			const oBuildStub = sandbox.stub(AddIFrameDialog, "buildUrlBuilderParametersFor").resolves(aUrlParameters);

			const mContext = await this.oAddIFrame.getContext(this.oObjectPageSectionOverlay);

			assert.strictEqual(oBuildStub.callCount, 1, "then the url builder parameters are collected once");
			assert.deepEqual(mContext.parameters.value, [
				{ label: "ProductID", key: "{ProductID}", type: "Edm.String" },
				{ label: "email", key: "{$user>/email}" }
			], "then only names, binding keys and type metadata are returned");
			assert.strictEqual(aUrlParameters[0].value, "SYNTHETIC-PRODUCT-607", "then local sample values are not modified");
			assert.notOk(JSON.stringify(mContext).includes("SYNTHETIC-PRODUCT-607"), "then sample Product IDs are absent");
			assert.notOk(JSON.stringify(mContext).includes("private-iframe-user-607"), "then profile values are absent");
			assert.ok(mContext.parameters.description, "then the context parameters carry a description");
		});

		QUnit.test("when getContext cannot collect URL parameters", async function(assert) {
			sandbox.stub(AddIFrameDialog, "buildUrlBuilderParametersFor")
			.rejects(new Error("Failed reading /Products('SYNTHETIC-PRODUCT-607') for private-iframe-user-607@example.invalid"));
			let oError;
			try {
				await this.oAddIFrame.getContext(this.oObjectPageSectionOverlay);
			} catch (oCaughtError) {
				oError = oCaughtError;
			}
			assert.strictEqual(
				oError?.message, "Could not collect iframe binding parameters",
				"then the error returned to a programmatic consumer contains no source data"
			);
		});

		QUnit.test("when getContext metadata is used to create a binding-based iframe", async function(assert) {
			sandbox.stub(AddIFrameDialog, "buildUrlBuilderParametersFor").resolves([
				{ label: "ProductID", key: "{ProductID}", value: "SYNTHETIC-PRODUCT-607" },
				{ label: "email", key: "{$user>/email}", value: "private-iframe-user-607@example.invalid" }
			]);
			const mContext = await this.oAddIFrame.getContext(this.oObjectPageSectionOverlay);
			const [oProductParameter, oUserParameter] = mContext.parameters.value;
			const sFrameUrl = `https://example.invalid/${oProductParameter.key}?user=${oUserParameter.key}`;
			const oModel = new JSONModel({ ProductID: "SYNTHETIC-PRODUCT-607" });
			this.oObjectPageLayout.setModel(oModel);
			this.oObjectPageLayout.setBindingContext(oModel.createBindingContext("/"));
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections",
				index: 0,
				frameUrl: sFrameUrl
			});
			assert.strictEqual(oCommand.getUrl(), "https://example.invalid/{ProductID}?user={$user>/email}",
				"then the command stores bindings instead of resolved sample values");
			oCommand.destroy();
			oModel.destroy();
		});

		[
			"https://{Host}/products/{ProductID}",
			"https://{model>/host}/products/{model>/productId}",
			"{model>/protocol}://{model>/host}/products/{model>/productId}",
			"{= 'https://' + ${model>/host} + '/products/' + ${model>/productId} }",
			"{:= 'https://' + ${model>/host} + '/products/' + ${model>/productId} }"
		].forEach((sFrameUrl) => {
			QUnit.test(`when createCommands is called with the binding URL ${sFrameUrl}`, async function(assert) {
				const oModel = new JSONModel({
					Host: "example.invalid", ProductID: "607", host: "example.invalid", productId: "607", protocol: "https"
				});
				this.oObjectPageLayout.setModel(oModel);
				this.oObjectPageLayout.setModel(oModel, "model");
				this.oObjectPageLayout.setBindingContext(oModel.createBindingContext("/"));
				const oValidationSpy = sandbox.spy(IFrame, "isValidUrl");
				const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
					aggregation: "sections",
					index: 0,
					frameUrl: sFrameUrl
				});
				assert.strictEqual(oCommand.getUrl(), sFrameUrl, "then the unresolved binding URL is stored unchanged");
				assert.ok(oValidationSpy.calledWith("https://example.invalid/products/607"), "then the current resolved URL is validated");
				assert.strictEqual(oModel.getBindings().length, 0, "then temporary resolver bindings are destroyed");
				const oIFrame = new IFrame();
				await oIFrame.waitForInit();
				oIFrame.setModel(oModel);
				oIFrame.setModel(oModel, "model");
				oIFrame.setBindingContext(oModel.createBindingContext("/"));
				oIFrame.applySettings({ url: oCommand.getUrl() });
				assert.strictEqual(oIFrame.getUrl(), "https://example.invalid/products/607", "then the iframe resolves the binding URL");
				oIFrame.destroy();
				oModel.destroy();
				oCommand.destroy();
			});
		});

		[
			{ url: "http://{Host}/products/{ProductID}", error: "MIXED_CONTENT" },
			{ url: "{Protocol}://{Host}/products/{ProductID}", error: "MIXED_CONTENT" },
			{ url: "{= 'http://' + ${Host} + '/products/' + ${ProductID} }", error: "MIXED_CONTENT" },
			// eslint-disable-next-line no-script-url
			{ url: "javascript:{ProductID}", error: "UNSAFE_PROTOCOL" },
			{ url: "{= ${UnsafeProtocol} + ':' + ${ProductID} }", error: "UNSAFE_PROTOCOL" },
			{ url: "https://{ForbiddenHost}/products/{ProductID}", error: "FORBIDDEN_URL" },
			{ url: "https://{InvalidHost}/products/{ProductID}", error: "INVALID_URL" },
			{ url: "{EmptyUrl}", error: "INVALID_URL" },
			{ url: "https://{missing>/Host}/products/{ProductID}", error: "INVALID_URL" }
		].forEach(({ url: sFrameUrl, error: sError }) => {
			QUnit.test(`when the current binding URL fails validation with ${sError}: ${sFrameUrl}`, async function(assert) {
				const oModel = new JSONModel({
					Host: "example.invalid",
					ProductID: "SYNTHETIC-PRODUCT-607",
					Protocol: "http",
					UnsafeProtocol: "javascript",
					ForbiddenHost: "forbidden.example.invalid",
					InvalidHost: "[SYNTHETIC-PRODUCT-607]",
					EmptyUrl: ""
				});
				this.oObjectPageLayout.setModel(oModel);
				this.oObjectPageLayout.setBindingContext(oModel.createBindingContext("/"));
				sandbox.stub(IFrame, "_getDocumentLocation").returns({ protocol: "https:", href: "https://example.invalid/" });
				const oFireStub = sandbox.stub();
				this.oAddIFrame.attachElementModified(oFireStub);
				const oGetCommandSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				URLListValidator.add("https", "example.invalid");
				try {
					let oError;
					try {
						await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
							aggregation: "sections",
							index: 0,
							frameUrl: sFrameUrl
						});
					} catch (oCaughtError) {
						oError = oCaughtError;
					}
					assert.strictEqual(oError?.message, `The provided URL is not valid: ${IFrame.VALIDATION_ERROR[sError]}`,
						"then the resolved URL is rejected without exposing its values");
					assert.strictEqual(oGetCommandSpy.callCount, 0, "then no command is created");
					assert.strictEqual(oFireStub.callCount, 0, "then no elementModified event is fired");
					assert.strictEqual(oModel.getBindings().length, 0, "then temporary bindings are destroyed after rejection");
				} finally {
					URLListValidator.clear();
					oModel.destroy();
				}
			});
		});

		QUnit.test("when URL bindings resolve asynchronously", async function(assert) {
			const oModel = new JSONModel({ Host: "", ProductID: "607" });
			this.oObjectPageLayout.setModel(oModel);
			this.oObjectPageLayout.setBindingContext(oModel.createBindingContext("/"));
			const fnBindProperty = oModel.bindProperty.bind(oModel);
			sandbox.stub(oModel, "bindProperty").callsFake((...aArgs) => {
				const oBinding = fnBindProperty(...aArgs);
				oBinding.requestValue = () => Promise.resolve().then(() => {
					oModel.setProperty("/Host", "example.invalid");
					return oBinding.getValue();
				});
				return oBinding;
			});
			const oValidationSpy = sandbox.spy(IFrame, "isValidUrl");
			const sFrameUrl = "{= 'https://' + ${Host} + '/products/' + ${ProductID} }";
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections",
				index: 0,
				frameUrl: sFrameUrl
			});
			assert.ok(oValidationSpy.calledWith("https://example.invalid/products/607"), "then validation waits for all binding parts");
			assert.strictEqual(oCommand.getUrl(), sFrameUrl, "then only the original binding is stored");
			assert.strictEqual(oModel.getBindings().length, 0, "then temporary bindings are destroyed");
			oCommand.destroy();
			oModel.destroy();
		});

		QUnit.test("when a URL binding request fails with sensitive data in the error", async function(assert) {
			const oModel = new JSONModel({ Url: "https://example.invalid" });
			this.oObjectPageLayout.setModel(oModel);
			this.oObjectPageLayout.setBindingContext(oModel.createBindingContext("/"));
			const fnBindProperty = oModel.bindProperty.bind(oModel);
			sandbox.stub(oModel, "bindProperty").callsFake((...aArgs) => {
				const oBinding = fnBindProperty(...aArgs);
				oBinding.requestValue = () => Promise.reject(new Error("SYNTHETIC-PRODUCT-607 private-iframe-user-607@example.invalid"));
				return oBinding;
			});
			let oError;
			try {
				await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
					aggregation: "sections", index: 0, frameUrl: "{Url}"
				});
			} catch (oCaughtError) {
				oError = oCaughtError;
			}
			assert.strictEqual(oError?.message, "The provided URL is not valid: invalidUrl", "then only the error code is returned");
			assert.notOk(oError?.stack.includes("SYNTHETIC-PRODUCT-607"), "then the stack contains no business values");
			assert.notOk(oError?.stack.includes("private-iframe-user-607"), "then the stack contains no user-profile values");
			assert.strictEqual(oModel.getBindings().length, 0, "then temporary bindings are destroyed after a failed request");
			oModel.destroy();
		});

		QUnit.test("when the URL contains a user-info binding", async function(assert) {
			sandbox.stub(Utils, "getUshellContainer").returns(true);
			sandbox.stub(Utils, "getUShellService").withArgs("UserInfo").resolves({
				getUser: () => ({
					getEmail: () => "private-iframe-user-607@example.invalid",
					getFullName: () => "Test User",
					getFirstName: () => "Test",
					getLastName: () => "User"
				})
			});
			const oValidationSpy = sandbox.spy(IFrame, "isValidUrl");
			const sFrameUrl = "https://{$user>/domain}/products/607";
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections", index: 0, frameUrl: sFrameUrl
			});
			assert.ok(oValidationSpy.calledWith("https://example.invalid/products/607"), "then user-info values are resolved locally");
			assert.strictEqual(oCommand.getUrl(), sFrameUrl, "then the command contains no resolved user-profile values");
			oCommand.destroy();
		});

		QUnit.test("when createCommands is called directly for a container (with getCreatedContainerId)", async function(assert) {
			const sTitle = "Agent iFrame";
			this.oObjectPageLayoutOverlay.setDesignTimeMetadata({
				aggregations: {
					sections: {
						actions: {
							addIFrame: {
								changeType: "addIFrame",
								getCreatedContainerId() {},
								text: "foo"
							}
						}
					}
				}
			});
			this.oAddIFrame.deregisterElementOverlay(this.oObjectPageSectionOverlay);
			this.oAddIFrame.registerElementOverlay(this.oObjectPageSectionOverlay);
			await DtUtil.waitForSynced(this.oDesignTime)();

			const oAction = this.oAddIFrame.getCreateActions(this.oObjectPageSectionOverlay, true)[0];
			const oFireStub = sandbox.stub();
			this.oAddIFrame.attachElementModified(oFireStub);

			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageSectionOverlay, {
				isSibling: true,
				aggregation: "sections",
				index: 1,
				frameUrl: TEST_URL,
				title: sTitle,
				action: oAction
			});

			assert.strictEqual(
				oCommand.getMetadata().getName(),
				"sap.ui.rta.command.AddIFrame",
				"then createCommands returns an AddIFrame command"
			);
			assert.strictEqual(oFireStub.callCount, 1, "then the elementModified event is fired once");
			const oEventArgs = oFireStub.getCall(0).args[0];
			assert.strictEqual(oEventArgs.getParameter("command"), oCommand, "then the fired command matches the returned command");
			assert.strictEqual(oEventArgs.getParameter("newControlId"), oCommand.getBaseId(), "then the newControlId matches the command base id");
			assert.strictEqual(oEventArgs.getParameter("action"), oAction, "then the container action is passed to the event for the rename flow");
			assert.strictEqual(oEventArgs.getParameter("title"), sTitle, "then the title is passed to the event");
		});

		QUnit.test("when createCommands is called directly with explicit width/height units", async function(assert) {
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections",
				index: 0,
				frameUrl: TEST_URL,
				frameWidth: 50,
				frameWidthUnit: "%",
				frameHeight: 320,
				frameHeightUnit: "px"
			});

			assert.strictEqual(oCommand.getWidth(), "50%", "then the width is assembled from value and unit");
			assert.strictEqual(oCommand.getHeight(), "320px", "then the height is assembled from value and unit");
		});

		QUnit.test("when createCommands is called directly with a dimension but no unit", async function(assert) {
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections",
				index: 0,
				frameUrl: TEST_URL,
				frameWidth: 123,
				frameHeight: 456
			});

			assert.strictEqual(oCommand.getWidth(), "123px", "then the width falls back to the px unit");
			assert.strictEqual(oCommand.getHeight(), "456px", "then the height falls back to the px unit");
		});

		QUnit.test("when createCommands is called directly without any dimensions", async function(assert) {
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				aggregation: "sections",
				index: 0,
				frameUrl: TEST_URL
			});

			assert.strictEqual(oCommand.getWidth(), "100%", "then the width defaults to 100%");
			assert.strictEqual(oCommand.getHeight(), "100%", "then the height defaults to 100%");
		});

		QUnit.test("when createCommands is called directly with an unsafe URL", async function(assert) {
			const oFireStub = sandbox.stub();
			this.oAddIFrame.attachElementModified(oFireStub);

			let oError;
			try {
				await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
					aggregation: "sections",
					index: 0,
					// eslint-disable-next-line no-script-url
					frameUrl: "javascript:alert(1)"
				});
			} catch (oCaughtError) {
				oError = oCaughtError;
			}

			assert.ok(oError, "then createCommands rejects instead of creating a command for an unsafe URL");
			assert.strictEqual(oFireStub.callCount, 0, "then no elementModified event is fired");
		});

		QUnit.test("when createCommands is called directly without a URL", async function(assert) {
			const oFireStub = sandbox.stub();
			this.oAddIFrame.attachElementModified(oFireStub);

			let oError;
			try {
				await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
					aggregation: "sections",
					index: 0
				});
			} catch (oCaughtError) {
				oError = oCaughtError;
			}

			assert.ok(oError, "then createCommands rejects when no URL is provided");
			assert.strictEqual(oFireStub.callCount, 0, "then no elementModified event is fired");
		});

		QUnit.test("when URL validation fails, createCommands does not expose resolved values in the error or stack", async function(assert) {
			const sUrl = "https://example.invalid/SYNTHETIC-PRODUCT-607?user=private-iframe-user-607@example.invalid";
			sandbox.stub(IFrame, "_toUrl").throws(new Error(`Failed to validate ${sUrl}`));
			let oError;
			try {
				await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
					aggregation: "sections",
					index: 0,
					frameUrl: sUrl
				});
			} catch (oCaughtError) {
				oError = oCaughtError;
			}
			assert.strictEqual(oError?.message, "The provided URL is not valid: invalidUrl", "then only the error code is exposed");
			assert.strictEqual(typeof oError?.stack, "string", "then the returned error has a stack");
			assert.notOk(oError?.stack.includes("SYNTHETIC-PRODUCT-607"), "then the stack contains no resolved business value");
			assert.notOk(oError?.stack.includes("private-iframe-user-607"), "then the stack contains no resolved user-profile value");
		});

		const mValidParameters = { isSibling: false, aggregation: "sections", index: 0, frameUrl: TEST_URL };
		[
			["the aggregation does not exist", { aggregation: "bogus" }, "does not support adding an iframe"],
			["the aggregation has no addIFrame action", { aggregation: "footer" }, "does not support adding an iframe"]
		].forEach(function([sTitle, mOverride, sMessage]) {
			QUnit.test(`when createCommands is called and ${sTitle}`, async function(assert) {
				const oFireStub = sandbox.stub();
				this.oAddIFrame.attachElementModified(oFireStub);
				const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				const oError = await this.oAddIFrame.createCommands(
					this.oObjectPageLayoutOverlay,
					{ ...mValidParameters, ...mOverride }
				).catch((oCaught) => oCaught);
				assert.ok(oError instanceof Error, "then the request is rejected");
				assert.ok(oError.message.includes(sMessage), `then the error is clear: ${oError.message}`);
				assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
				assert.strictEqual(oFireStub.callCount, 0, "then no event is fired");
				assert.strictEqual(
					this.oObjectPageLayout.mAggregations.bogus,
					undefined,
					"then the unknown aggregation is not created on the parent"
				);
			});
		});

		[
			["index is missing", { index: undefined }],
			["index is not an integer", { index: 1.5 }],
			["index is negative", { index: -1 }],
			["index is behind the last element", { index: 99 }]
		].forEach(function([sTitle, mOverride]) {
			QUnit.test(`when createCommands is called and ${sTitle}`, async function(assert) {
				const oFireStub = sandbox.stub();
				this.oAddIFrame.attachElementModified(oFireStub);
				const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				const oError = await this.oAddIFrame.createCommands(
					this.oObjectPageLayoutOverlay,
					{ ...mValidParameters, ...mOverride }
				).catch((oCaught) => oCaught);
				assert.ok(oError instanceof Error, "then the request is rejected");
				assert.ok(oError.message.includes("is not a position"), `then the error is clear: ${oError.message}`);
				assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
				assert.strictEqual(oFireStub.callCount, 0, "then no event is fired");
			});
		});

		[
			["frameWidth is smaller than 1", { frameWidth: 0 }, "The parameter 'frameWidth' is not valid:"],
			["frameWidth is not a number", { frameWidth: "50" }, "The parameter 'frameWidth' is not valid: the size must be a"],
			["frameHeight is negative", { frameHeight: -5 }, "The parameter 'frameHeight' is not valid:"],
			["frameWidthUnit is not offered", { frameWidthUnit: "vh" }, "The parameter 'frameWidthUnit' must be one of %, px, rem"],
			["frameHeightUnit is not offered", { frameHeightUnit: "vh" }, "The parameter 'frameHeightUnit' must be one of %, px, rem"]
		].forEach(function([sTitle, mOverride, sMessage]) {
			QUnit.test(`when createCommands is called and ${sTitle}`, async function(assert) {
				const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				const oError = await this.oAddIFrame.createCommands(
					this.oObjectPageLayoutOverlay,
					{ ...mValidParameters, ...mOverride }
				).catch((oCaught) => oCaught);
				assert.ok(oError instanceof Error, "then the request is rejected");
				assert.ok(oError.message.startsWith(sMessage), `then the error is clear: ${oError.message}`);
				assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
			});
		});

		QUnit.test("when createCommands is called with the units offered by the dialog", async function(assert) {
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				frameWidth: 1.5,
				frameWidthUnit: "rem",
				frameHeight: 40,
				frameHeightUnit: "%"
			});
			assert.strictEqual(oCommand.getWidth(), "1.5rem", "then the width is accepted");
			assert.strictEqual(oCommand.getHeight(), "40vh", "then the height unit shown as % in the dialog is stored as vh");
		});

		QUnit.test("when createCommands is called with rem for the width and the height", async function(assert) {
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				frameWidth: 20,
				frameWidthUnit: "rem",
				frameHeight: 30,
				frameHeightUnit: "rem"
			});
			assert.strictEqual(oCommand.getWidth(), "20rem", "then the width is accepted");
			assert.strictEqual(oCommand.getHeight(), "30rem", "then the height is accepted");
		});

		[
			["frameWidth is NaN", { frameWidth: NaN }, "The parameter 'frameWidth' is not valid:"],
			["frameHeight is infinite", { frameHeight: Infinity }, "The parameter 'frameHeight' is not valid:"],
			["title is not a string", { title: 5 }, "The parameter 'title' must be a string"],
			["advancedSettings is not an object", { advancedSettings: "allowForms" }, "The parameter 'advancedSettings' must be an object"],
			[
				"an advanced flag is not a boolean",
				{ advancedSettings: { allowScripts: "false" } },
				"The advanced setting 'allowScripts' must be a boolean"
			],
			[
				"the additional sandbox parameters are not a list",
				{ advancedSettings: { additionalSandboxParameters: "allow-scripts" } },
				"The advanced setting 'additionalSandboxParameters' must be an array of strings"
			],
			[
				"an additional sandbox parameter is not a string",
				{ advancedSettings: { additionalSandboxParameters: ["allow-scripts", 5] } },
				"The advanced setting 'additionalSandboxParameters' must be an array of strings"
			]
		].forEach(function([sTitle, mOverride, sMessage]) {
			QUnit.test(`when createCommands is called and ${sTitle}`, async function(assert) {
				const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				const oError = await this.oAddIFrame.createCommands(
					this.oObjectPageLayoutOverlay,
					{ ...mValidParameters, ...mOverride }
				).catch((oCaught) => oCaught);
				assert.ok(oError instanceof Error, "then the request is rejected");
				assert.ok(oError.message.startsWith(sMessage), `then the error is clear: ${oError.message}`);
				assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
			});
		});

		QUnit.test("when createCommands is called with advanced settings", async function(assert) {
			const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				advancedSettings: { allowScripts: false, additionalSandboxParameters: ["allow-presentation"], unknownSetting: true }
			});
			assert.deepEqual(
				oGetCommandForSpy.getCall(0).args[2].advancedSettings,
				{ allowScripts: false, additionalSandboxParameters: ["allow-presentation"] },
				"then the validated settings are passed on and unknown settings are not"
			);
		});

		QUnit.test("when createCommands is called with null for the optional parameters", async function(assert) {
			const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			const oCommand = await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				title: null,
				frameWidth: null,
				frameWidthUnit: null,
				frameHeight: null,
				frameHeightUnit: null,
				advancedSettings: null,
				allowFocusWithoutUserActivation: null
			});
			assert.ok(oCommand, "then the command is created like with omitted parameters");
			const mCommandContent = oGetCommandForSpy.getCall(0).args[2];
			assert.strictEqual(mCommandContent.width, "100%", "then the default width is used");
			assert.strictEqual(mCommandContent.height, "100%", "then the default height is used");
			assert.strictEqual(mCommandContent.advancedSettings, undefined, "then no advanced settings are passed on");
			assert.notOk("allowFocusWithoutUserActivation" in mCommandContent, "then the focus setting is not passed on");
		});

		QUnit.test("when createCommands is called with parameters the plugin does not know", async function(assert) {
			const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				unknownParameter: "value"
			});
			assert.notOk("unknownParameter" in oGetCommandForSpy.getCall(0).args[2], "then unknown parameters are not passed on");
		});

		QUnit.test("when createCommands is called to add a sibling to an element without a parent", async function(assert) {
			const oError = await this.oAddIFrame.createCommands(
				this.oLayoutOverlay,
				{ ...mValidParameters, isSibling: true }
			).catch((oCaught) => oCaught);
			assert.ok(oError instanceof Error, "then the request is rejected");
			assert.ok(oError.message.includes("has no parent"), `then the error is clear: ${oError.message}`);
		});

		QUnit.test("when the browser does not support the focus policy and allowFocusWithoutUserActivation is given", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(false);
			const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				allowFocusWithoutUserActivation: true
			});
			assert.notOk(
				"allowFocusWithoutUserActivation" in oGetCommandForSpy.getCall(0).args[2],
				"then the setting is not forwarded, as in the dialog"
			);
		});

		QUnit.test("when the browser supports the focus policy and allowFocusWithoutUserActivation is given", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(true);
			const oGetCommandForSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
			await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
				...mValidParameters,
				allowFocusWithoutUserActivation: true
			});
			assert.strictEqual(
				oGetCommandForSpy.getCall(0).args[2].allowFocusWithoutUserActivation,
				true,
				"then the setting is forwarded"
			);
		});

		[
			{ url: "https://", error: "INVALID_URL" },
			{ url: "{= 'https://' + }", error: "MALFORMED_BINDING" },
			{ url: "https://{Host", error: "MALFORMED_BINDING" },
			{ url: "{path: '/Host',}", error: "MALFORMED_BINDING" },
			{ url: "{= 'SYNTHETIC-PRODUCT-607 private-iframe-user-607@example.invalid' + }", error: "MALFORMED_BINDING" },
			{ url: "{= 42 }", error: "INVALID_URL" },
			{ url: "{= false }", error: "INVALID_URL" },
			// eslint-disable-next-line no-script-url
			{ url: "{= 'javascript:alert(1)' }", error: "UNSAFE_PROTOCOL" }
		].forEach(({ url: sFrameUrl, error: sError }) => {
			QUnit.test(`when createCommands is called with an invalid URL or binding ${sFrameUrl}`, async function(assert) {
				const oFireStub = sandbox.stub();
				this.oAddIFrame.attachElementModified(oFireStub);
				const oGetCommandSpy = sandbox.spy(this.oAddIFrame.getCommandFactory(), "getCommandFor");
				const oValidationSpy = sandbox.spy(IFrame, "isValidUrl");
				let oError;
				try {
					await this.oAddIFrame.createCommands(this.oObjectPageLayoutOverlay, {
						aggregation: "sections",
						index: 0,
						frameUrl: sFrameUrl
					});
				} catch (oCaughtError) {
					oError = oCaughtError;
				}
				assert.strictEqual(oError?.message, `The provided URL is not valid: ${IFrame.VALIDATION_ERROR[sError]}`,
					"then the failure is classified without exposing the input or original parser error");
				assert.notOk(oError?.stack.includes("SYNTHETIC-PRODUCT-607"), "then the stack contains no business value");
				assert.notOk(oError?.stack.includes("private-iframe-user-607"), "then the stack contains no user-profile value");
				assert.strictEqual(oGetCommandSpy.callCount, 0, "then no command is created");
				assert.strictEqual(oFireStub.callCount, 0, "then no elementModified event is fired");
				if (sError === "MALFORMED_BINDING") {
					assert.strictEqual(oValidationSpy.callCount, 0, "then malformed syntax is rejected before URL validation");
				}
			});
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
