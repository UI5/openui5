/* global QUnit */

sap.ui.define([
	"sap/base/Log",
	"sap/m/Button",
	"sap/ui/dt/DesignTime",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/write/api/PersistenceWriteAPI",
	"sap/ui/layout/VerticalLayout",
	"sap/ui/rta/command/CommandFactory",
	"sap/ui/rta/plugin/annotations/AnnotationPlugin",
	"sap/ui/rta/plugin/annotations/AnnotationTypes",
	"sap/ui/thirdparty/sinon-4",
	"test-resources/sap/ui/rta/qunit/RtaQunitUtils"
], function(
	Log,
	Button,
	DesignTime,
	OverlayRegistry,
	FlexObjectFactory,
	PersistenceWriteAPI,
	VerticalLayout,
	CommandFactory,
	AnnotationPlugin,
	AnnotationTypes,
	sinon,
	RtaQunitUtils
) {
	"use strict";

	const sandbox = sinon.createSandbox();
	const oMockedAppComponent = RtaQunitUtils.createAndStubAppComponent(sinon);

	function configureDefaultActionAndUpdateOverlay(oTargetOverlay) {
		oTargetOverlay ||= this.oButtonOverlay;
		oTargetOverlay.setDesignTimeMetadata({
			actions: {
				annotation: {
					annotationChange1: {
						changeType: "myChangeType",
						title: "My Action Title"
					}
				}
			}
		});

		this.oAnnotationPlugin.deregisterElementOverlay(oTargetOverlay);
		this.oAnnotationPlugin.registerElementOverlay(oTargetOverlay);
	}

	QUnit.module("Given a design time and annotation plugin are instantiated", {
		beforeEach(assert) {
			const fnDone = assert.async();
			this.oAnnotationPlugin = new AnnotationPlugin({
				commandFactory: new CommandFactory()
			});

			this.oButton = new Button("button", { text: "Button" });
			this.oButtonNoStableID = new Button({ text: "Button without stable id" });
			this.oVerticalLayout = new VerticalLayout({
				content: [this.oButton, this.oButtonNoStableID]
			}).placeAt("qunit-fixture");

			this.oDesignTime = new DesignTime({
				rootElements: [this.oVerticalLayout],
				plugins: [this.oAnnotationPlugin]
			});

			this.oDesignTime.attachEventOnce("synced", () => {
				this.oLayoutOverlay = OverlayRegistry.getOverlay(this.oVerticalLayout);
				this.oButtonOverlay = OverlayRegistry.getOverlay(this.oButton);
				this.oButtonNoStableIDOverlay = OverlayRegistry.getOverlay(this.oButtonNoStableID);
				fnDone();
			});
		},
		afterEach() {
			sandbox.restore();
			this.oDesignTime.destroy();
			this.oVerticalLayout.destroy();
		}
	}, function() {
		QUnit.test("When an overlay has no annotation action in the designtime metadata", function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			assert.strictEqual(this.oAnnotationPlugin.isAvailable([this.oButtonOverlay]), false, "then isAvailable returns false");
			assert.strictEqual(this.oAnnotationPlugin._isEditable(this.oButtonOverlay), false, "then _isEditable returns false");
		});

		QUnit.test("when an overlay has singleRename without controlBasedRenameChangeType in the action", async function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: "My Action Title",
							singleRename: true
						},
						annotationChange2: {
							changeType: "myChangeType",
							title: "My Action Title",
							controlBasedRenameChangeType: "myRename"
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			sandbox.stub(Log, "error");
			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(aMenuItems.length, 1, "only 1 menu item is returned");
			assert.ok(
				Log.error.calledWith("When using singleRename, controlBasedRenameChangeType must also be defined"),
				"the proper error is logged"
			);
		});

		QUnit.test("When an overlay has an annotation action in the designtime metadata", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);

			// Simulate that editableByPlugin was not evaluated yet
			const oEditableByPluginStub = sandbox.stub(this.oAnnotationPlugin, "_isEditableByPlugin").returns(undefined);
			sandbox.stub(this.oAnnotationPlugin, "evaluateEditable").callsFake(() => {
				assert.ok(true, "then the evaluateEditable function is called");
				oEditableByPluginStub.restore();
				return Promise.resolve();
			});

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(this.oAnnotationPlugin.isAvailable([this.oButtonOverlay]), true, "then isAvailable returns true");
			assert.strictEqual(this.oAnnotationPlugin.isEnabled([this.oButtonOverlay], aMenuItems[0]), true, "then isEnabled returns true");
			assert.strictEqual(this.oAnnotationPlugin._isEditable(this.oButtonOverlay), true, "then _isEditable returns true");
			assert.strictEqual(aMenuItems[0].id, "CTX_ANNOTATION_annotationChange1", "then the menu item id is correct");
			assert.strictEqual(aMenuItems[0].text, "My Action Title", "then the menu item text is correct");
			assert.strictEqual(aMenuItems[0].icon, "sap-icon://request", "then the menu item icon is correct");
			assert.strictEqual(aMenuItems[0].enabled([this.oButtonOverlay], aMenuItems[0]), true, "then the menu item is enabled");
			assert.strictEqual(aMenuItems[0].rank, 300, "then the menu item rank is correct");
			assert.deepEqual(
				aMenuItems[0].parameters.find((oParameter) => oParameter.name === "featureKey").enum,
				["annotationChange1"], "then the schema restricts the payload to the advertised feature key"
			);
		});

		QUnit.test("When multiple editable overlays are selected", function(assert) {
			sandbox.stub(this.oAnnotationPlugin, "_isEditableByPlugin").returns(true);
			assert.strictEqual(
				this.oAnnotationPlugin.isAvailable([this.oButtonOverlay, this.oLayoutOverlay]),
				true, "then isAvailable returns true"
			);
			assert.strictEqual(
				this.oAnnotationPlugin.isEnabled([this.oButtonOverlay, this.oLayoutOverlay]),
				false, "then isEnabled returns false"
			);
		});

		QUnit.test("When an overlay has multiple annotation actions in the designtime metadata", async function(assert) {
			const sActionTitle1 = "My Action Title 1";
			const sActionTitle2 = "My Action Title 2";
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => sActionTitle1,
							isEnabled: false,
							icon: "pathToAnnotationChange1Icon"
						},
						annotationChange2: {
							changeType: "myChangeType2",
							title: "TITLE_I18N_KEY",
							isEnabled: () => true,
							icon: "pathToAnnotationChange2Icon"
						},
						annotationChange3: {
							changeType: "myChangeType3",
							title: "TITLE_I18N_KEY",
							isEnabled: () => true,
							type: AnnotationTypes.StringType
						},
						annotationChange4: {
							changeType: "myChangeType4",
							title: "TITLE_I18N_KEY",
							isEnabled: () => true,
							type: AnnotationTypes.StringType,
							singleRename: true,
							controlBasedRenameChangeType: "rename"
						}
					}
				}
			});

			sandbox.stub(this.oButtonOverlay.getDesignTimeMetadata(), "getLibraryText")
			.withArgs(this.oButton, "TITLE_I18N_KEY")
			.returns(sActionTitle2);

			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			assert.strictEqual(this.oAnnotationPlugin.isAvailable([this.oButtonOverlay]), true, "then isAvailable returns true");
			assert.strictEqual(this.oAnnotationPlugin._isEditable(this.oButtonOverlay), true, "then _isEditable returns true");

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(aMenuItems.length, 4, "then two menu items are returned");
			assert.strictEqual(aMenuItems[0].id, "CTX_ANNOTATION_annotationChange1", "then the first menu item id is correct");
			assert.strictEqual(aMenuItems[0].text, sActionTitle1, "then the first menu item text is correct");
			assert.strictEqual(aMenuItems[0].icon, "pathToAnnotationChange1Icon", "then the first menu item icon is correct");
			assert.strictEqual(aMenuItems[0].enabled([this.oButtonOverlay], aMenuItems[0]), false, "then the first menu item is disabled");
			assert.strictEqual(aMenuItems[0].rank, 300, "then the first menu item rank is correct");

			assert.strictEqual(aMenuItems[1].id, "CTX_ANNOTATION_annotationChange2", "then the second menu item id is correct");
			assert.strictEqual(aMenuItems[1].text, sActionTitle2, "then the second menu item text is correct");
			assert.strictEqual(aMenuItems[1].icon, "pathToAnnotationChange2Icon", "then the second menu item icon is correct");
			assert.strictEqual(aMenuItems[1].enabled([this.oButtonOverlay], aMenuItems[1]), true, "then the second menu item is enabled");
			assert.strictEqual(aMenuItems[1].rank, 301, "then the second menu item rank is correct");

			assert.strictEqual(aMenuItems[2].id, "CTX_ANNOTATION_annotationChange3", "then the third menu item id is correct");
			assert.strictEqual(aMenuItems[2].text, sActionTitle2, "then the third menu item text is correct");
			assert.strictEqual(aMenuItems[2].icon, "sap-icon://edit", "then the third menu item icon is correct");
			assert.strictEqual(aMenuItems[2].enabled([this.oButtonOverlay], aMenuItems[2]), true, "then the third menu item is enabled");
			assert.strictEqual(aMenuItems[2].rank, 302, "then the third menu item rank is correct");

			assert.strictEqual(
				aMenuItems[3].id,
				"CTX_ANNOTATION_CHANGE_SINGLE_LABEL_annotationChange4",
				"then the fourth menu item id is correct"
			);
			assert.strictEqual(aMenuItems[3].text, sActionTitle2, "then the third menu item text is correct");
			assert.strictEqual(aMenuItems[3].icon, "sap-icon://edit", "then the third menu item icon is correct");
			assert.strictEqual(aMenuItems[3].enabled([this.oButtonOverlay], aMenuItems[3]), true, "then the third menu item is enabled");
			assert.strictEqual(aMenuItems[3].rank, 15, "then the third menu item rank is correct");
		});

		QUnit.test("When an overlay has an annotation action in the designtime metadata and the control has no stable ID", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this, this.oButtonNoStableIDOverlay);
			assert.ok(this.oAnnotationPlugin.getAction(this.oButtonNoStableIDOverlay), "the action is defined");

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonNoStableIDOverlay]);
			assert.strictEqual(
				this.oAnnotationPlugin.isAvailable([this.oButtonNoStableIDOverlay]),
				true,
				"then isAvailable returns true"
			);
			assert.strictEqual(this.oAnnotationPlugin.isEnabled([this.oButtonNoStableIDOverlay], aMenuItems[0]), true, "then isEnabled returns true");
			assert.strictEqual(this.oAnnotationPlugin._isEditable(this.oButtonNoStableIDOverlay), true, "then _isEditable returns true");
		});

		QUnit.test("When the designtime metadata has an invalid value for icon", async function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: "My Action Title",
							icon: 123
						}
					}
				}
			});
			sandbox.stub(Log, "error");
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);
			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(aMenuItems[0].icon, "sap-icon://request", "then the menu item icon is set to the default value");
			assert.ok(
				Log.error.lastCall.args[0].includes("Icon setting for annotation action should be a string"),
				"then the proper error is logged"
			);
		});

		QUnit.test("When the annotation action has no title", async function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType"
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);
			const oLogStub = sandbox.stub(Log, "error");
			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(aMenuItems.length, 0, "then no menu items are returned");
			assert.strictEqual(oLogStub.callCount, 1, "and an error is logged");
		});

		QUnit.test("When the annotation action has an invalid entry for icon", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);

			assert.strictEqual(this.oAnnotationPlugin.isAvailable([this.oButtonOverlay]), true, "then isAvailable returns true");
			assert.strictEqual(this.oAnnotationPlugin._isEditable(this.oButtonOverlay), true, "then _isEditable returns true");

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(this.oAnnotationPlugin.isEnabled([this.oButtonOverlay], aMenuItems[0]), true, "then isEnabled returns true");
			assert.strictEqual(aMenuItems[0].id, "CTX_ANNOTATION_annotationChange1", "then the menu item id is correct");
			assert.strictEqual(aMenuItems[0].text, "My Action Title", "then the menu item text is correct");
			assert.strictEqual(aMenuItems[0].icon, "sap-icon://request", "then the menu item icon is set to the default value");
			assert.strictEqual(aMenuItems[0].enabled([this.oButtonOverlay], aMenuItems[0]), true, "then the menu item is enabled");
			assert.strictEqual(aMenuItems[0].rank, 300, "then the menu item rank is correct");
		});

		QUnit.test("When the dialog returns changes", async function(assert) {
			const fnDone = assert.async();
			configureDefaultActionAndUpdateOverlay.call(this);

			const aAnnotationChanges = [
				{
					serviceUrl: "testServiceUrl",
					content: {
						annotationPath: "Path1",
						value: "Value1"
					}
				},
				{
					serviceUrl: "testServiceUrl2",
					content: {
						annotationPath: "Path2",
						value: "Value2"
					}
				},
				{
					serviceUrl: "testServiceUrl3",
					content: {
						annotationPath: "Path3",
						text: "Text3"
					}
				},
				{
					serviceUrl: "testServiceUrl4",
					content: {
						annotationPath: "Path4",
						text: "Text4",
						textType: "XBUT"
					}
				}
			];

			const oOpenStub = sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").resolves(aAnnotationChanges);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const oCallArguments = oOpenStub.lastCall.args[0];
				assert.strictEqual(oCallArguments.featureKey, "annotationChange1", "the correct feature key was passed");
				assert.strictEqual(oCallArguments.title, "My Action Title", "the correct title was passed");
				const oCompositeCommand = oEvent.getParameter("command");
				const aCommands = oCompositeCommand.getCommands();
				assert.strictEqual(aCommands.length, 4, "then the composite command contains four annotation commands");
				const oAnnotationChange = aCommands[0].getPreparedChange();
				assert.strictEqual(oAnnotationChange.getChangeType(), "myChangeType", "then the first change has the correct change type");
				assert.strictEqual(
					oAnnotationChange.getServiceUrl(),
					"testServiceUrl",
					"then the first change has the correct service URL"
				);
				assert.strictEqual(oAnnotationChange.getContent().annotationPath, "Path1", "then the first change has the correct content");
				const oAnnotationChange2 = aCommands[1].getPreparedChange();
				assert.strictEqual(
					oAnnotationChange2.getChangeType(),
					"myChangeType",
					"then the second change has the correct change type"
				);
				assert.strictEqual(
					oAnnotationChange2.getContent().annotationPath,
					"Path2",
					"then the second change has the correct content"
				);
				assert.strictEqual(
					oAnnotationChange2.getServiceUrl(),
					"testServiceUrl2",
					"then the first change has the correct service URL"
				);
				const oAnnotationChange3 = aCommands[2].getPreparedChange();
				assert.deepEqual(oAnnotationChange3.getContent(), {
					annotationPath: "Path3"
				}, "then the second change has the correct content");
				assert.deepEqual(oAnnotationChange3.convertToFileContent().texts.annotationText, {
					type: "XFLD",
					value: "Text3"
				}, "then the first change has the correct text");
				const oAnnotationChange4 = aCommands[3].getPreparedChange();
				assert.deepEqual(oAnnotationChange4.getContent(), {
					annotationPath: "Path4"
				}, "then the second change has the correct content");
				assert.deepEqual(oAnnotationChange4.convertToFileContent().texts.annotationText, {
					type: "XBUT",
					value: "Text4"
				}, "then the first change has the correct text");
				fnDone();
			});

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
		});

		QUnit.test("When the dialog returns a change and singleRename set to true", async function(assert) {
			const fnDone = assert.async();
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: "My Action Title",
							singleRename: true,
							controlBasedRenameChangeType: "myRename"
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").resolves([
				{
					serviceUrl: "testServiceUrl",
					content: {
						annotationPath: "Path1",
						value: "Value1"
					}
				}
			]);
			sandbox.stub(PersistenceWriteAPI, "_getUIChanges").resolves([
				FlexObjectFactory.createFromFileContent({
					fileName: "change1",
					selector: { id: "button" },
					changeType: "myRename"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change2",
					selector: { id: "anotherControl" },
					changeType: "myRename"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change3",
					selector: { id: "button" },
					changeType: "anotherChangeType"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change4",
					selector: { id: "button" },
					changeType: "myRename"
				})
			]);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const oCompositeCommand = oEvent.getParameter("command");
				const aCommands = oCompositeCommand.getCommands();
				assert.strictEqual(aCommands.length, 1, "then the composite command contains one annotation commands");
				const oAnnotationCommand = aCommands[0];
				assert.strictEqual(oAnnotationCommand.getChangesToDelete().length, 2, "then the command contains two changes to delete");
				fnDone();
			});

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
		});

		QUnit.test("When the dialog returns no changes", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);

			sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").resolves([]);

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			const oCommand = await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
			assert.strictEqual(oCommand, undefined, "then no command is created");
		});

		QUnit.test("When the dialog is opened and the command creation fails", async function(assert) {
			const fnDone = assert.async();
			configureDefaultActionAndUpdateOverlay.call(this);

			sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").resolves([
				{
					serviceUrl: "testServiceUrl",
					content: {
						annotationPath: "Path1",
						value: "Value1"
					}
				}
			]);

			sandbox.stub(this.oAnnotationPlugin.getCommandFactory(), "getCommandFor").rejects(new Error("Error"));

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			try {
				await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
			} catch (oError) {
				assert.ok(oError, "then an error is thrown");
				fnDone();
			}
		});

		QUnit.test("When an error happens when opening the dialog (handler)", async function(assert) {
			const fnDone = assert.async();
			configureDefaultActionAndUpdateOverlay.call(this);

			sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").rejects("Error when opening the dialog");

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			try {
				await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
			} catch (oError) {
				assert.ok(oError, "then an error is thrown");
				fnDone();
			}
		});

		QUnit.test("When the plugin is destroyed", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);
			const oDialog = this.oAnnotationPlugin._oDialog;
			sandbox.stub(oDialog, "openDialogAndHandleChanges").resolves([]);

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
			this.oAnnotationPlugin.destroy();
			assert.ok(
				oDialog.bIsDestroyed,
				"then the dialog is destroyed"
			);
			assert.strictEqual(
				this.oAnnotationPlugin._oDialog,
				undefined,
				"then the dialog reference is removed"
			);
		});

		QUnit.test("when the designtime action has objectTemplateInfo", async function(assert) {
			const fnDone = assert.async();
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange: {
							changeType: "myChangeType",
							title: "TITLE_I18N_KEY",
							isEnabled: () => true,
							type: AnnotationTypes.StringType,
							objectTemplateInfo: {
								templateAsString: "templateAsStringplaceholderfoo",
								placeholder: "placeholder"
							}
						}
					}
				}
			});

			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);
			const aChanges = [
				{
					serviceUrl: "testServiceUrl",
					content: {
						annotationPath: "Path1",
						value: "Value1"
					}
				}
			];

			sandbox.stub(this.oAnnotationPlugin._oDialog, "openDialogAndHandleChanges").resolves(aChanges);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const oCompositeCommand = oEvent.getParameter("command");
				const aCommands = oCompositeCommand.getCommands();
				assert.strictEqual(aCommands.length, 1, "then the composite command contains one annotation commands");
				const oAnnotationChange = aCommands[0].getPreparedChange();
				assert.strictEqual(oAnnotationChange.getChangeType(), "myChangeType", "then the change has the correct change type");
				assert.strictEqual(oAnnotationChange.getServiceUrl(), "testServiceUrl", "then the change has the correct service URL");
				assert.strictEqual(oAnnotationChange.getContent().annotationPath, "Path1", "then the change has the correct content");
				assert.deepEqual(oAnnotationChange.getContent().objectTemplateInfo, {
					templateAsString: "templateAsStringplaceholderfoo",
					placeholder: "placeholder"
				}, "then the change has the correct objectTemplateInfo");
				fnDone();
			});
			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			const oMenuItem = aMenuItems[0];
			await oMenuItem.handler([this.oButtonOverlay], { menuItem: oMenuItem });
		});

		QUnit.test("When getMenuItems is called, then each item exposes an AI description and the programmatic hooks", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);

			const aMenuItems = await this.oAnnotationPlugin.getMenuItems([this.oButtonOverlay]);
			assert.strictEqual(aMenuItems.length, 1, "then one menu item is returned");
			assert.ok(
				aMenuItems[0].description.includes("My Action Title"),
				"then the description references the localized action text"
			);
			assert.ok(
				aMenuItems[0].description.includes("myChangeType"),
				"then the description references the annotation change type"
			);
			assert.ok(
				aMenuItems[0].description.includes("annotationChange1"),
				"then the description references the feature key to pass to createCommands"
			);
			assert.strictEqual(typeof aMenuItems[0].createCommands, "function", "then the createCommands hook is exposed");
			assert.strictEqual(typeof aMenuItems[0].getContext, "function", "then the getContext hook is exposed");
			assert.strictEqual(aMenuItems[0].parameters.length, 2, "then the plugin parameters are attached to the menu item");
			assert.strictEqual(aMenuItems[0].parametersInContext, true, "then annotation actions defer parameter details to context");
		});

		RtaQunitUtils.testGetParameters(function() {
			return this.oAnnotationPlugin;
		}, ["featureKey", "changes"]);

		[
			{ name: "no action", type: undefined, expected: ["string", "boolean", "object", "number"] },
			{ name: "String action", type: AnnotationTypes.StringType, expected: "string" },
			{ name: "Boolean action", type: AnnotationTypes.BooleanType, expected: "boolean" },
			{ name: "ValueList action", type: AnnotationTypes.ValueListType, expected: ["string", "boolean", "object", "number"] }
		].forEach((oCase) => {
			QUnit.test(`When getParameters is called with ${oCase.name}`, function(assert) {
				const oAction = oCase.type ? { type: oCase.type } : undefined;
				const aParameters = this.oAnnotationPlugin.getParameters(oAction);
				const oChangesParameter = aParameters.find((oParameter) => oParameter.name === "changes");
				assert.deepEqual(oChangesParameter.items.signature.value, {
					type: oCase.expected,
					required: true,
					additionalProperties: true
				}, "then the schema declares the supported value types and permits object key properties");
			});
		});

		QUnit.test("When getContext is called for an overlay with an annotation action", async function(assert) {
			const oGetChangeInfoStub = sandbox.stub().resolves({
				serviceUrl: "testServiceUrl",
				properties: [
					{ annotationPath: "Path1", propertyName: "Prop1", label: "Label 1", currentValue: "Value1" },
					{ annotationPath: "Path2", propertyName: "Prop2", currentValue: false }
				],
				possibleValues: [{ key: "A", text: "Option A" }]
			});
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							type: AnnotationTypes.StringType,
							annotation: "myAnnotation",
							delegate: { getAnnotationsChangeInfo: oGetChangeInfoStub }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			const oContext = await this.oAnnotationPlugin.getContext(this.oButtonOverlay);

			assert.ok(oContext.annotationActions.description, "then the context exposes a description for the annotation actions");
			assert.ok(
				oGetChangeInfoStub.calledWith(this.oButton, "myAnnotation"),
				"then the delegate is queried with the element and the annotation"
			);
			const oActionContext = oContext.annotationActions.value.annotationChange1;
			assert.ok(oActionContext, "then the action context is keyed by its feature key");
			assert.strictEqual(oActionContext.title, "My Action Title", "then the action title is provided");
			assert.strictEqual(oActionContext.valueType, AnnotationTypes.StringType, "then the value type is provided");
			assert.strictEqual(oActionContext.changeType, "myChangeType", "then the change type is provided");
			assert.strictEqual(oActionContext.serviceUrl, "testServiceUrl", "then the delegate service url is provided");
			assert.strictEqual(oActionContext.properties.length, 2, "then all editable properties are provided");
			assert.deepEqual(
				oActionContext.properties[0],
				{ annotationPath: "Path1", propertyName: "Prop1", label: "Label 1", currentValue: "Value1" },
				"then the first property is mapped with all fields"
			);
			assert.strictEqual(
				oActionContext.properties[1].label,
				"Prop2",
				"then the label falls back to the property name when the delegate omits it"
			);
			assert.strictEqual(oActionContext.properties[1].currentValue, false, "then a falsy current value is preserved");
			assert.deepEqual(
				oActionContext.possibleValues,
				[{ key: "A", text: "Option A" }],
				"then the possible values from the delegate are provided"
			);
		});

		QUnit.test("When getContext is called and the delegate omits properties and possible values", async function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							annotation: "myAnnotation",
							delegate: { getAnnotationsChangeInfo: sandbox.stub().resolves({ serviceUrl: "testServiceUrl" }) }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			const oContext = await this.oAnnotationPlugin.getContext(this.oButtonOverlay);
			const oActionContext = oContext.annotationActions.value.annotationChange1;
			assert.deepEqual(oActionContext.properties, [], "then the properties default to an empty array");
			assert.deepEqual(oActionContext.possibleValues, [], "then the possible values default to an empty array");
		});

		QUnit.test("When createCommands is called for a non-string action", async function(assert) {
			const fnDone = assert.async();
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							type: AnnotationTypes.BooleanType,
							annotation: "myAnnotation",
							delegate: { getAnnotationsChangeInfo: sandbox.stub().resolves({
								serviceUrl: "testServiceUrl", properties: [{ annotationPath: "Path1", currentValue: false }]
							}) }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const aCommands = oEvent.getParameter("command").getCommands();
				assert.strictEqual(aCommands.length, 1, "then one annotation command is created");
				const oChange = aCommands[0].getPreparedChange();
				assert.strictEqual(oChange.getChangeType(), "myChangeType", "then the change has the correct change type");
				assert.strictEqual(oChange.getServiceUrl(), "testServiceUrl", "then the change carries the delegate service url");
				assert.strictEqual(oChange.getContent().annotationPath, "Path1", "then the change targets the given annotation path");
				assert.strictEqual(oChange.getContent().value, true, "then a non-string value is stored as 'value'");
				fnDone();
			});

			await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, {
				featureKey: "annotationChange1",
				changes: [{ annotationPath: "Path1", value: true }]
			});
		});

		QUnit.test("When createCommands is called for a string action", async function(assert) {
			const fnDone = assert.async();
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							type: AnnotationTypes.StringType,
							annotation: "myAnnotation",
							delegate: { getAnnotationsChangeInfo: sandbox.stub().resolves({
								serviceUrl: "testServiceUrl", properties: [{ annotationPath: "Path1", currentValue: "Old Label" }]
							}) }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const aCommands = oEvent.getParameter("command").getCommands();
				assert.strictEqual(aCommands.length, 1, "then one annotation command is created");
				const oChange = aCommands[0].getPreparedChange();
				assert.strictEqual(oChange.getContent().annotationPath, "Path1", "then the change targets the given annotation path");
				assert.deepEqual(
					oChange.convertToFileContent().texts.annotationText,
					{ type: "XFLD", value: "New Label" },
					"then a string value is stored as translatable text"
				);
				fnDone();
			});

			await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, {
				featureKey: "annotationChange1",
				changes: [{ annotationPath: "Path1", value: "New Label" }]
			});
		});

		QUnit.test("When createCommands is called with an unknown feature key", async function(assert) {
			configureDefaultActionAndUpdateOverlay.call(this);

			try {
				await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, {
					featureKey: "doesNotExist",
					changes: [{ annotationPath: "Path1", value: "x" }]
				});
				assert.ok(false, "then the promise should have rejected");
			} catch (oError) {
				assert.ok(
					oError.message.includes("doesNotExist"),
					"then an error naming the missing feature key is thrown"
				);
			}
		});

		QUnit.test("When createCommands is called for a misconfigured action (singleRename without controlBasedRenameChangeType)", async function(assert) {
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							type: AnnotationTypes.StringType,
							annotation: "myAnnotation",
							singleRename: true,
							delegate: { getAnnotationsChangeInfo: sandbox.stub().resolves({ serviceUrl: "testServiceUrl" }) }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);

			sandbox.stub(Log, "error");
			try {
				await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, {
					featureKey: "annotationChange1",
					changes: [{ annotationPath: "Path1", value: "New Label" }]
				});
				assert.ok(false, "then the promise should have rejected");
			} catch (oError) {
				assert.ok(
					oError.message.includes("annotationChange1"),
					"then an error naming the misconfigured feature key is thrown"
				);
			}
		});

		QUnit.test("When createCommands is called without any changes", async function(assert) {
			let bFired = false;
			const oGetChangeInfoStub = sandbox.stub().resolves({ serviceUrl: "testServiceUrl" });
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							annotation: "myAnnotation",
							delegate: { getAnnotationsChangeInfo: oGetChangeInfoStub }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.attachEventOnce("elementModified", function() {
				bFired = true;
			});

			await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, { featureKey: "annotationChange1", changes: [] });

			assert.strictEqual(bFired, false, "then no command is created");
			assert.strictEqual(oGetChangeInfoStub.callCount, 0, "then the delegate is not queried when there is nothing to change");
		});

		QUnit.test("When createCommands is called for a singleRename action, then legacy rename changes are removed", async function(assert) {
			const fnDone = assert.async();
			this.oButtonOverlay.setDesignTimeMetadata({
				actions: {
					annotation: {
						annotationChange1: {
							changeType: "myChangeType",
							title: () => "My Action Title",
							type: AnnotationTypes.StringType,
							annotation: "myAnnotation",
							singleRename: true,
							controlBasedRenameChangeType: "myRename",
							delegate: { getAnnotationsChangeInfo: sandbox.stub().resolves({
								serviceUrl: "testServiceUrl", preSelectedProperty: "Path1",
								properties: [{ annotationPath: "Path1", currentValue: "Old Label" }]
							}) }
						}
					}
				}
			});
			this.oAnnotationPlugin.deregisterElementOverlay(this.oButtonOverlay);
			this.oAnnotationPlugin.registerElementOverlay(this.oButtonOverlay);
			sandbox.stub(PersistenceWriteAPI, "_getUIChanges").resolves([
				FlexObjectFactory.createFromFileContent({
					fileName: "change1", selector: { id: "button" }, changeType: "myRename"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change2", selector: { id: "anotherControl" }, changeType: "myRename"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change3", selector: { id: "button" }, changeType: "anotherChangeType"
				}),
				FlexObjectFactory.createFromFileContent({
					fileName: "change4", selector: { id: "button" }, changeType: "myRename"
				})
			]);

			this.oAnnotationPlugin.attachEventOnce("elementModified", function(oEvent) {
				const aCommands = oEvent.getParameter("command").getCommands();
				assert.strictEqual(aCommands.length, 1, "then one annotation command is created");
				assert.strictEqual(
					aCommands[0].getChangesToDelete().length,
					2,
					"then only the matching legacy rename changes on the element are marked for deletion"
				);
				fnDone();
			});

			await this.oAnnotationPlugin.createCommands(this.oButtonOverlay, {
				featureKey: "annotationChange1",
				changes: [{ annotationPath: "Path1", value: "New Label" }]
			});
		});
	});

	function annotationPayload(vValue, sPath = "Path1") {
		return { featureKey: "testAction", changes: [{ annotationPath: sPath, value: vValue }] };
	}

	QUnit.module("Programmatic annotation input validation", {
		beforeEach() {
			this.oCommandFactory = new CommandFactory();
			this.oPlugin = new AnnotationPlugin({ commandFactory: this.oCommandFactory });
			this.oElement = new Button({ text: "Old Label" });
			this.oOverlay = { getElement: () => this.oElement };
			this.oInfo = {
				serviceUrl: "testServiceUrl",
				properties: [
					{ annotationPath: "Path1", currentValue: "Old Label" },
					{ annotationPath: "Path2", currentValue: "Other Label" }
				],
				possibleValues: [{ key: "A", text: "Option A" }, { key: "B", text: "Option B" }]
			};
			this.oDelegateStub = sandbox.stub().resolves(this.oInfo);
			this.oAction = {
				type: AnnotationTypes.StringType,
				changeType: "myChangeType",
				delegate: { getAnnotationsChangeInfo: this.oDelegateStub }
			};
			sandbox.stub(this.oPlugin, "getResponsibleElementOverlay").returns(this.oOverlay);
			sandbox.stub(this.oPlugin, "getAction").returns({ testAction: this.oAction });
			this.oCreateStub = sandbox.stub(this.oCommandFactory, "getCommandFor");
			this.oDialogStub = sandbox.stub(this.oPlugin._oDialog, "openDialogAndHandleChanges");
			this.oLegacyChangesStub = sandbox.stub(PersistenceWriteAPI, "_getUIChanges").resolves([]);
			this.oModifiedSpy = sandbox.spy();
			this.oPlugin.attachElementModified(this.oModifiedSpy);
		},
		afterEach() {
			this.oPlugin.destroy();
			this.oElement.destroy();
			this.oCommandFactory.destroy();
			sandbox.restore();
		}
	}, function() {
		[
			{ name: "missing parameters", payload: undefined },
			{ name: "non-object parameters", payload: [] },
			{ name: "non-string feature key", payload: { featureKey: 0, changes: [] } },
			{ name: "missing changes", payload: { featureKey: "testAction" } },
			{ name: "non-array changes", payload: { featureKey: "testAction", changes: {} } },
			{ name: "inherited feature key", payload: { featureKey: "constructor", changes: [{ annotationPath: "Path1", value: "New" }] } },
			{ name: "non-object edit", payload: { featureKey: "testAction", changes: [null] } },
			{ name: "missing value", payload: { featureKey: "testAction", changes: [{ annotationPath: "Path1" }] } },
			{ name: "non-string target", payload: annotationPayload("New Label", 0) },
			{ name: "unoffered target", payload: annotationPayload("New Label", "OtherPath") },
			{ name: "other single-rename target", payload: annotationPayload("New Label", "Path2"), configure() {
				this.oAction.singleRename = true;
				this.oAction.controlBasedRenameChangeType = "myRename";
				this.oInfo.preSelectedProperty = "Path1";
			} },
			{ name: "extra edit fields", payload: {
				featureKey: "testAction", changes: [{ annotationPath: "Path1", value: "New", serviceUrl: "other" }]
			} },
			{ name: "invalid later edit", payload: { featureKey: "testAction", changes: [
				{ annotationPath: "Path1", value: "New" }, { annotationPath: "OtherPath", value: "Other" }
			] } },
			{ name: "invalid later value", payload: { featureKey: "testAction", changes: [
				{ annotationPath: "Path1", value: "New" }, { annotationPath: "Path2", value: "{Property}" }
			] } },
			{ name: "duplicate target", payload: { featureKey: "testAction", changes: [
				{ annotationPath: "Path1", value: "New" }, { annotationPath: "Path1", value: "Other" }
			] } },
			{ name: "non-string label", payload: annotationPayload(false) },
			{ name: "binding as label", payload: annotationPayload("{Property}") },
			{ name: "expression as label", payload: annotationPayload("{= ${Property} }") },
			{ name: "configured empty label", payload: annotationPayload(" "), configure() { this.oAction.validators = ["noEmptyText"]; } },
			{ name: "custom label length", payload: annotationPayload("Too long"), configure() {
				this.oAction.validators = [{ validatorFunction: (sText) => sText.length <= 5, errorMessage: "Text is too long" }];
			} },
			{ name: "string instead of boolean", payload: annotationPayload("false"), configure() {
				this.oAction.type = AnnotationTypes.BooleanType;
			} },
			{ name: "number instead of boolean", payload: annotationPayload(0), configure() {
				this.oAction.type = AnnotationTypes.BooleanType;
			} },
			{ name: "unoffered value", payload: annotationPayload("C"), configure() {
				this.oAction.type = AnnotationTypes.ValueListType;
			} },
			{ name: "wrong value-list type", payload: annotationPayload(0), configure() {
				this.oAction.type = AnnotationTypes.ValueListType;
			} },
			{ name: "unsupported annotation type", payload: annotationPayload(0), configure() { this.oAction.type = "Integer"; } }
		].forEach((oCase) => {
			QUnit.test(`rejects ${oCase.name} without interaction`, async function(assert) {
				oCase.configure?.call(this);
				let oError;
				try {
					await this.oPlugin.createCommands(this.oOverlay, oCase.payload);
				} catch (oCaughtError) {
					oError = oCaughtError;
				}
				assert.ok(oError, "then invalid input is rejected");
				assert.strictEqual(this.oCreateStub.callCount, 0, "then no composite or annotation command is created");
				assert.strictEqual(this.oModifiedSpy.callCount, 0, "then no command is dispatched");
				assert.strictEqual(this.oLegacyChangesStub.callCount, 0, "then legacy changes are not selected for deletion");
				assert.strictEqual(this.oDialogStub.callCount, 0, "then no dialog is used");
			});
		});

		[
			{ name: "normalized label", type: AnnotationTypes.StringType, value: "  New Label  ", expected: "New Label" },
			{ name: "false boolean", type: AnnotationTypes.BooleanType, value: false, expected: false },
			{ name: "allowed string key", type: AnnotationTypes.ValueListType, value: "A", expected: "A" },
			{ name: "allowed zero key", type: AnnotationTypes.ValueListType, value: 0, expected: 0, possibleValues: [{ key: 0 }] },
			{ name: "allowed object key", type: AnnotationTypes.ValueListType,
				value: { EnumMember: "UI.TextArrangement/TextOnly" }, expected: { EnumMember: "UI.TextArrangement/TextOnly" },
				possibleValues: [{ key: { EnumMember: "UI.TextArrangement/TextOnly" } }] }
		].forEach((oCase) => {
			QUnit.test(`accepts ${oCase.name} without interaction`, async function(assert) {
				this.oAction.type = oCase.type;
				const oChangesParameter = this.oPlugin.getParameters(this.oAction).find((oParameter) => oParameter.name === "changes");
				const vValueType = oChangesParameter.items.signature.value.type;
				assert.ok([].concat(vValueType).includes(typeof oCase.value), "then the parameter schema accepts the value's type");
				const fnValidator = sandbox.stub().returns(true);
				this.oAction.validators = [{ validatorFunction: fnValidator }];
				if (oCase.possibleValues) {
					this.oInfo.possibleValues = oCase.possibleValues;
				}
				const aCommands = [];
				const oComposite = { addCommand: (oCommand) => aCommands.push(oCommand), getCommands: () => aCommands };
				this.oCreateStub.callsFake((oElement, sCommand) => Promise.resolve(sCommand === "composite" ? oComposite : {}));
				await this.oPlugin.createCommands(this.oOverlay, annotationPayload(oCase.value));
				if (oCase.type === AnnotationTypes.StringType) {
					assert.strictEqual(fnValidator.callCount, 1, "then the programmatic string value is validated once");
					assert.strictEqual(fnValidator.firstCall.args[0], oCase.expected, "then validation uses the normalized value");
				}
				const oContent = this.oCreateStub.secondCall.args[2].content;
				assert.deepEqual(oContent[oCase.type === AnnotationTypes.StringType ? "text" : "value"], oCase.expected,
					"then the validated value reaches command creation without unintended coercion");
				assert.strictEqual(this.oModifiedSpy.callCount, 1, "then the valid composite is dispatched");
				assert.strictEqual(this.oDialogStub.callCount, 0, "then no dialog is used");
			});
		});
	});

	QUnit.done(function() {
		oMockedAppComponent.destroy();
		jQuery("#qunit-fixture").hide();
	});
});
