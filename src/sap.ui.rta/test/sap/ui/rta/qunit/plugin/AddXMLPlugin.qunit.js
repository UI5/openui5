/* global QUnit */
sap.ui.define([
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/Component",
	"sap/ui/core/Lib",
	"sap/ui/dt/DesignTime",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/Util",
	"sap/ui/fl/Layer",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/rta/command/AddXML",
	"sap/ui/rta/command/CommandFactory",
	"sap/ui/rta/plugin/AddXMLPlugin",
	"sap/ui/rta/plugin/Plugin",
	"sap/ui/rta/Utils",
	"sap/ui/thirdparty/sinon-4",
	"test-resources/sap/ui/rta/qunit/RtaQunitUtils"
], function(
	XMLView,
	Component,
	Lib,
	DesignTime,
	OverlayRegistry,
	Util,
	Layer,
	nextUIUpdate,
	AddXMLCommand,
	CommandFactory,
	AddXMLPlugin,
	Plugin,
	RtaUtils,
	sinon,
	RtaQunitUtils
) {
	"use strict";

	const sandbox = sinon.createSandbox();
	const oResourceBundle = Lib.getResourceBundleFor("sap.ui.rta");

	const sXmlString =
	'<mvc:View xmlns:mvc="sap.ui.core.mvc"  xmlns:core="sap.ui.core" xmlns="sap.m">' +
		'<Panel id="panel">' +
			"<content>" +
				'<core:ExtensionPoint name="ExtensionPoint1" />' +
				'<Label id="label2" text="Panel with stable id" />' +
			"</content>" +
		"</Panel>" +
	"</mvc:View>";

	function createComponent() {
		return Component.create({
			name: "testComponent",
			id: "testComponent",
			metadata: {
				manifest: "json"
			}
		});
	}

	function createAsyncView(sViewName, oComponent) {
		return oComponent.runAsOwner(function() {
			return XMLView.create({
				id: sViewName,
				definition: sXmlString,
				async: true
			});
		});
	}

	async function beforeEachSetup(sViewId) {
		this.oComponent = await createComponent();
		this.oXmlView = await createAsyncView(sViewId, this.oComponent);
		[this.oPanel] = this.oXmlView.getContent();
		this.oXmlView.placeAt("qunit-fixture");
		await nextUIUpdate();

		this.oFragmentHandlerStub = sandbox.stub().resolves({});

		this.oCommandFactory = new CommandFactory({
			flexSettings: {
				layer: Layer.CUSTOMER_BASE
			}
		});

		this.oAddXmlPlugin = new AddXMLPlugin({
			commandFactory: this.oCommandFactory,
			fragmentHandler: this.oFragmentHandlerStub
		});

		this.oHasChangeHandlerStub = sandbox.stub(this.oAddXmlPlugin, "hasChangeHandler").resolves(true);

		this.oDesignTime = new DesignTime({
			rootElements: this.oXmlView,
			plugins: [this.oAddXmlPlugin]
		});
		await Util.waitForSynced(this.oDesignTime)();

		this.oPanelOverlay = OverlayRegistry.getOverlay(this.oPanel);
	}

	QUnit.module("AddXMLPlugin", {
		beforeEach() {
			return beforeEachSetup.call(this, "myView");
		},
		afterEach() {
			this.oDesignTime.destroy();
			this.oComponent.destroy();
			this.oXmlView.destroy();
			this.oAddXmlPlugin.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Editable check - positive case", function(assert) {
			return this.oAddXmlPlugin._isEditable(this.oPanelOverlay).then(function(bEditable) {
				assert.ok(bEditable, "then the Overlay is editable");
			});
		});

		QUnit.test("Menu Item, positive case", async function(assert) {
			const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
			assert.strictEqual(aMenuItems[0].icon, "sap-icon://attachment-html", "then the icon is set correctly");
			assert.strictEqual(aMenuItems[0].aggregationRelevant, true, "then the action is flagged as aggregation-relevant");
			assert.strictEqual(
				aMenuItems[0].text, oResourceBundle.getText("CTX_ADDXML"), "then the text is set correctly");
			assert.strictEqual(aMenuItems[0].additionalInfo,
				oResourceBundle.getText("ADDXML_RTA_CONTEXT_MENU_INFO"),
				"then the additional info is set correctly"
			);
		});

		QUnit.test("When the Action is set to null", function(assert) {
			sandbox.stub(Plugin.prototype, "getAction").returns(null);
			return this.oAddXmlPlugin._isEditable(this.oPanelOverlay).then(function(bEditable) {
				assert.notOk(bEditable, "then the Overlay is not editable");
			});
		});

		QUnit.test("When the Action is not defined in the designtimeMetadata", function(assert) {
			sandbox.stub(Plugin.prototype, "getAction").returns(undefined);
			return this.oAddXmlPlugin._isEditable(this.oPanelOverlay).then(function(bEditable) {
				assert.ok(bEditable, "then the Overlay is editable");
			});
		});

		QUnit.test("When the system is an S4HanaCloud system and the control is in a reuse component", async function(assert) {
			sandbox.stub(this.oAddXmlPlugin, "isInReuseComponentOnS4HanaCloud").returns(true);

			assert.notOk(this.oAddXmlPlugin.isEnabled(this.oPanelOverlay), "then the action is not enabled");
			const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
			assert.strictEqual(
				aMenuItems[0].text,
				`${oResourceBundle.getText("CTX_ADDXML")} (${oResourceBundle.getText("CTX_DISABLED_REUSE")})`,
				"then the menu item has the correct text"
			);
		});

		QUnit.test("When the Element has no Stable Id", async function(assert) {
			sandbox.stub(this.oAddXmlPlugin, "hasStableId").returns(false);
			assert.notOk(this.oAddXmlPlugin.isEnabled(this.oPanelOverlay), "then the action is not enabled");
			const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
			assert.strictEqual(
				aMenuItems[0].text,
				`${oResourceBundle.getText("CTX_ADDXML")} (${oResourceBundle.getText("CTX_DISABLED_NO_STABLE_ID")})`,
				"then the menu item has the correct text"
			);
		});

		QUnit.test("When the Plugin has no changeHandler", function(assert) {
			this.oHasChangeHandlerStub.reset();
			this.oHasChangeHandlerStub.resolves(false);
			return this.oAddXmlPlugin._isEditable(this.oPanelOverlay).then(function(bEditable) {
				assert.notOk(bEditable, "then the Overlay is not editable");
			});
		});

		QUnit.test("isEnabled function when not in reusable component on S4HanaCloud and with stable ID", function(assert) {
			const oAddXmlPlugin = new AddXMLPlugin();

			sandbox.stub(RtaUtils, "isS4HanaCloud").returns(false);
			sandbox.stub(oAddXmlPlugin, "hasStableId").returns(true);

			// Test with one overlay
			const aElementOverlays = [{ getElement: () => {} }];
			assert.strictEqual(oAddXmlPlugin.isEnabled(aElementOverlays), true, "then isEnabled returns true when there is one overlay");

			// Test with no overlays
			const aNoOverlays = [];
			assert.strictEqual(oAddXmlPlugin.isEnabled(aNoOverlays), false, "then isEnabled returns false when there are no overlays");

			// Test with multiple overlays
			const aMultipleOverlays = [{}, {}];
			assert.strictEqual(
				oAddXmlPlugin.isEnabled(aMultipleOverlays),
				false,
				"then isEnabled returns false when there are multiple overlays"
			);
		});

		QUnit.test("When the handler function is called and the fragment is returned successfully", async function(assert) {
			const fnDone = assert.async();
			const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
			const mPropertyBag = {
				fragmentHandler: () => {
					return {
						fragment: "fragment",
						fragmentPath: "fragmentPath",
						targetAggregation: "content",
						index: 0
					};
				},
				menuItem: aMenuItems[0]
			};

			this.oAddXmlPlugin.attachEventOnce("elementModified", function(oEvent) {
				const oCommand = oEvent.getParameter("command");
				assert.ok(oCommand instanceof AddXMLCommand, "then the command is created");
				assert.strictEqual(oCommand.getSelector().id, "myView--panel", "then the selector is set correctly");
				assert.equal(oCommand.getFragment(), "fragment", "then the fragment is set correctly");
				assert.equal(oCommand.getFragmentPath(), "fragmentPath", "then the fragmentPath is set correctly");
				assert.equal(oCommand.getTargetAggregation(), "content", "then the targetAggregation is set correctly");
				assert.equal(oCommand.getIndex(), 0, "then the index is set correctly");
				fnDone();
			});

			this.oAddXmlPlugin.handler([this.oPanelOverlay], mPropertyBag);
		});

		QUnit.test("When the handler function is called and the fragment handler and the action is available", async function(assert) {
			sandbox.stub(this.oAddXmlPlugin, "getAction").returns({
				excludedAggregations: ["excludedAggregation"]
			});

			const fnDone = assert.async();

			const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
			const mPropertyBag = {
				fragmentHandler: (...aArgs) => {
					assert.deepEqual(
						aArgs[0],
						this.oPanelOverlay,
						"then the overlay is passed to the fragment handler"
					);
					assert.deepEqual(
						aArgs[1],
						["excludedAggregation"],
						"then the excluded aggregations are passed to the fragment handler"
					);
					return {
						fragment: "fragment",
						fragmentPath: "fragmentPath",
						targetAggregation: "content",
						index: 0
					};
				},
				menuItem: aMenuItems[0]
			};

			this.oAddXmlPlugin.attachEventOnce("elementModified", function(oEvent) {
				const oCommand = oEvent.getParameter("command");
				assert.ok(oCommand instanceof AddXMLCommand, "then the command is created");
				fnDone();
			});

			this.oAddXmlPlugin.handler([this.oPanelOverlay], mPropertyBag);
		});

		[
			["the fragment path is empty", { fragmentPath: " " }, "The fragment path must not be empty"],
			["the index is not a position in the aggregation", { index: 99 }, "is not a position"],
			["the aggregation does not exist", { targetAggregation: "doesNotExist" }, "does not exist"]
		].forEach(function([sTitle, mOverride, sMessage]) {
			QUnit.test(`When the handler function is called and ${sTitle}`, async function(assert) {
				const aMenuItems = await this.oAddXmlPlugin.getMenuItems([this.oPanelOverlay]);
				const oPropagateErrorSpy = sandbox.spy(Util, "propagateError");
				const oFireSpy = sandbox.spy(this.oAddXmlPlugin, "fireElementModified");
				const mPropertyBag = {
					fragmentHandler: () => ({
						fragment: "fragment",
						fragmentPath: "fragmentPath",
						targetAggregation: "content",
						index: 0,
						...mOverride
					}),
					menuItem: aMenuItems[0]
				};

				const oError = await this.oAddXmlPlugin.handler([this.oPanelOverlay], mPropertyBag).catch((oCaught) => oCaught);

				assert.ok(oError instanceof Error, "then the handler rejects");
				assert.ok(oError.message.includes(sMessage), `then the error is clear: ${oError.message}`);
				assert.strictEqual(oPropagateErrorSpy.callCount, 1, "then the error is propagated");
				assert.strictEqual(oPropagateErrorSpy.getCall(0).args[1], "AddXML#handler", "then it is reported for the handler");
				assert.strictEqual(oFireSpy.callCount, 0, "then no command is created");
			});
		});

		RtaQunitUtils.testGetParameters(function() {
			return this.oAddXmlPlugin;
		}, ["fragmentPath", "targetAggregation", "index"]);

		QUnit.test("when createCommands is called directly", async function(assert) {
			const oFireStub = sandbox.stub();
			this.oAddXmlPlugin.attachElementModified(oFireStub);

			const oCommand = await this.oAddXmlPlugin.createCommands(this.oPanelOverlay, {
				fragment: "fragment",
				fragmentPath: "fragmentPath",
				targetAggregation: "content",
				index: 0
			});

			assert.ok(oCommand instanceof AddXMLCommand, "then createCommands returns the AddXML command");
			assert.strictEqual(oCommand.getFragmentPath(), "fragmentPath", "then the command has the given fragmentPath");
			assert.strictEqual(oFireStub.callCount, 1, "then the elementModified event is fired once");
			assert.strictEqual(oFireStub.getCall(0).args[0].getParameter("command"), oCommand, "then the fired command matches the returned command");
		});

		QUnit.test("when createCommands is called without a fragment (defaults to an empty FragmentDefinition)", async function(assert) {
			const oCommand = await this.oAddXmlPlugin.createCommands(this.oPanelOverlay, {
				fragmentPath: "fragmentPath",
				targetAggregation: "content",
				index: 0
			});
			assert.ok(oCommand.getFragment().indexOf("FragmentDefinition") >= 0, "then a default FragmentDefinition is used");
		});

		const mValidParameters = { fragmentPath: "fragments/a.fragment.xml", targetAggregation: "content", index: 0 };
		[
			["fragmentPath is empty", { fragmentPath: " " }, "must not be empty"],
			["targetAggregation does not exist", { targetAggregation: "nope" }, "does not exist"],
			["index is negative", { index: -1 }, "is not a position"],
			["index is not an integer", { index: 0.5 }, "is not a position"],
			["index is behind the last element", { index: 99 }, "is not a position"]
		].forEach(function([sTitle, mOverride, sMessage]) {
			QUnit.test(`when createCommands is called and ${sTitle}`, async function(assert) {
				const oFireStub = sandbox.stub();
				this.oAddXmlPlugin.attachElementModified(oFireStub);
				const oGetCommandForSpy = sandbox.spy(this.oCommandFactory, "getCommandFor");
				try {
					await this.oAddXmlPlugin.createCommands(this.oPanelOverlay, { ...mValidParameters, ...mOverride });
					assert.ok(false, "then createCommands should have thrown");
				} catch (oError) {
					assert.ok(oError.message.includes(sMessage), `then the error is clear: ${oError.message}`);
				}
				assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
				assert.strictEqual(oFireStub.callCount, 0, "then no event is fired");
			});
		});

		QUnit.test("when createCommands is called for an aggregation excluded by the action", async function(assert) {
			sandbox.stub(this.oAddXmlPlugin, "getAction").returns({ changeType: "addXML", excludedAggregations: ["content"] });
			const oGetCommandForSpy = sandbox.spy(this.oCommandFactory, "getCommandFor");
			try {
				await this.oAddXmlPlugin.createCommands(this.oPanelOverlay, mValidParameters);
				assert.ok(false, "then createCommands should have thrown");
			} catch (oError) {
				assert.ok(oError.message.includes("is excluded"), `then the excluded aggregation is rejected: ${oError.message}`);
			}
			assert.strictEqual(oGetCommandForSpy.callCount, 0, "then no command is created");
		});

		QUnit.test("when createCommands is called with additional fields", async function(assert) {
			const oGetCommandForSpy = sandbox.spy(this.oCommandFactory, "getCommandFor");
			await this.oAddXmlPlugin.createCommands(this.oPanelOverlay, {
				...mValidParameters,
				changeType: "somethingElse",
				selector: { id: "other" }
			});
			assert.deepEqual(
				Object.keys(oGetCommandForSpy.getCall(0).args[2]).sort(),
				["fragment", "fragmentPath", "index", "targetAggregation"],
				"then only the validated fields are passed on to the command"
			);
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});