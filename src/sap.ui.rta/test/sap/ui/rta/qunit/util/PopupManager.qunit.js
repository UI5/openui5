/* global QUnit */

sap.ui.define([
	"sap/base/util/merge",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/InstanceManager",
	"sap/m/MessageToast",
	"sap/m/Popover",
	"sap/m/ResponsivePopover",
	"sap/ui/base/Event",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/Component",
	"sap/ui/core/ComponentContainer",
	"sap/ui/core/Element",
	"sap/ui/core/Popup",
	"sap/ui/core/StaticArea",
	"sap/ui/core/UIComponent",
	"sap/ui/dt/Overlay",
	"sap/ui/dt/OverlayRegistry",
	"sap/ui/dt/Util",
	"sap/ui/fl/Utils",
	"sap/ui/layout/form/Form",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/rta/RuntimeAuthoring",
	"sap/ui/thirdparty/sinon-4"
], async function(
	merge,
	Button,
	Dialog,
	InstanceManager,
	MessageToast,
	Popover,
	ResponsivePopover,
	Event,
	XMLView,
	Component,
	ComponentContainer,
	Element,
	Popup,
	StaticArea,
	UIComponent,
	Overlay,
	OverlayRegistry,
	DtUtil,
	FlUtils,
	Form,
	nextUIUpdate,
	RuntimeAuthoring,
	sinon
) {
	"use strict";

	var sandbox = sinon.createSandbox();
	let oViewPromise;
	var MockComponent = UIComponent.extend("MockController", {
		metadata: {
			manifest: {
				"sap.app": {
					applicationVersion: {
						version: "1.2.3"
					},
					id: "MockComponent"
				}
			},
			interfaces: ["sap.ui.core.IAsyncContentCreation"]
		},
		createContent() {
			oViewPromise = XMLView.create({
				id: this.createId("mockview"),
				definition: '<mvc:View xmlns:mvc="sap.ui.core.mvc">' + "</mvc:View>"
			});
			return oViewPromise;
		}
	});
	var oComp = new MockComponent("testComponent");
	var oView = await oViewPromise;
	var oComponentContainer = new ComponentContainer({
		component: oComp
	});
	oComponentContainer.placeAt("qunit-fixture");
	await nextUIUpdate();

	function findOverlay(oElement, oDesignTime) {
		var aOverlays = oDesignTime.getElementOverlays();
		var bResult = aOverlays.some(function(oOverlay) {
			return oOverlay.getElement() === oElement;
		});
		return bResult;
	}

	function spyBefore() {
		this.fnAddDialogInstanceSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideAddPopupInstance");
		this.oCreatePopupOverlaysSpy = sandbox.spy(this.oRta.getPopupManager(), "_createPopupOverlays");
		this.fnRemoveDialogInstanceSpy = sandbox.spy(this.oRta._oDesignTime, "removeRootElement");
	}

	function createDialogOpenButton() {
		return new Button("testbutton", {
			text: "Main Button",
			press: function() {
				this.oDialog.open();
			}.bind(this)
		});
	}

	// RTA Toolbar needs RTA Mode settings
	document.body.classList.add("sapUiRtaMode");

	QUnit.module("Given PopupManager exists", {
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when RTA is initialized", function(assert) {
			this.oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			assert.ok(this.oRta.getPopupManager()._aPopupFilters.length === 2, "then 2 popup filters are maintained internally");
		});

		QUnit.test("when _isSupportedPopup is called", function(assert) {
			this.oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			const oPopupManager = this.oRta.getPopupManager();
			const oDialog = new Dialog();
			const oPopover = new Popover();
			// sap.m.Menu renders via ResponsivePopover whose inner _oControl (a Popover)
			// is wired via the _popup aggregation, making ResponsivePopover the direct parent.
			// That inner Popover registers with InstanceManager — it must be excluded.
			const oResponsivePopover = new ResponsivePopover();
			const oMenuInternalPopover = new Popover();
			oResponsivePopover.setAggregation("_popup", oMenuInternalPopover);

			assert.ok(oPopupManager._isSupportedPopup(oDialog), "then Dialog is supported");
			assert.ok(oPopupManager._isSupportedPopup(oPopover), "then standalone Popover is supported");
			assert.notOk(
				oPopupManager._isSupportedPopup(oMenuInternalPopover),
				"then Popover owned by sap.m.ResponsivePopover is not supported"
			);

			oDialog.destroy();
			oPopover.destroy();
			// destroy oResponsivePopover which also destroys its _popup aggregation
			oResponsivePopover.destroy();
		});
	});

	QUnit.module("Given RTA instance is created without starting", {
		beforeEach() {
			this.oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			this.fnOverrideFunctionsSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideInstanceFunctions");
			this.fnAddPopupInstanceSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideAddPopupInstance");
			this.fnRemovePopupInstanceSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideRemovePopupInstance");
			this.oCreatePopupOverlaysSpy = sandbox.spy(this.oRta.getPopupManager(), "_createPopupOverlays");
		},
		afterEach() {
			this.oRta.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when PopupManager is initialized without setting RTA instance", function(assert) {
			assert.ok(this.oRta.getPopupManager(), "PopupManager instance exists");
			assert.strictEqual(
				this.oRta.getPopupManager().getRta(),
				undefined,
				"then RTA instance is not set for PopupManager before RTA is started"
			);
			assert.strictEqual(
				this.oRta.getPopupManager().oRtaRootAppComponent,
				undefined,
				"then RTA root element is not set for PopupManager before RTA is started"
			);
			assert.strictEqual(
				this.fnOverrideFunctionsSpy.callCount,
				0,
				"then '_overrideInstanceFunctions' not called since rta is not set"
			);
		});

		// _getFocusEventName
		QUnit.test("when _getValidatedPopups is called with 2 relevant and one non-relevant popups", function(assert) {
			assert.strictEqual(
				this.oRta.getPopupManager()._getFocusEventName("add"),
				"_activateFocusHandle",
				"then 'add' as parameter returns _addFocusEventListeners"
			);
			assert.strictEqual(
				this.oRta.getPopupManager()._getFocusEventName("remove"),
				"_deactivateFocusHandle",
				"then 'remove' as parameter returns _removeFocusEventListeners"
			);
		});

		QUnit.test("when dialog is already open and then _overrideInstanceFunctions is called", function(assert) {
			var done = assert.async();
			oComp.runAsOwner(function() {
				this.oDialog = new Dialog({
					id: oComp.createId("SmartFormDialog"),
					showHeader: false,
					contentHeight: "800px",
					contentWidth: "1000px"
				});
				oView.addDependent(this.oDialog);
			}.bind(this));
			this.oDialog.attachAfterOpen(function() {
				return this.oRta.start().then(function() {
					assert.strictEqual(
						this.oRta.getPopupManager().oRtaRootAppComponent,
						FlUtils.getAppComponentForControl(oComp.getAggregation("rootControl")),
						"then component of RTA root element is set for PopupManager"
					);
					assert.strictEqual(
						this.fnAddPopupInstanceSpy.callCount,
						1,
						"then '_overrideAddPopupInstance' is called once since RTA is set"
					);
					assert.strictEqual(
						this.fnOverrideFunctionsSpy.callCount,
						1,
						"then '_overrideInstanceFunctions' is called once since RTA is set"
					);
					assert.strictEqual(
						this.fnRemovePopupInstanceSpy.callCount,
						1,
						"then '_overrideRemovePopupInstance' is called once since RTA is set"
					);
					assert.strictEqual(
						this.oCreatePopupOverlaysSpy.callCount,
						1,
						"then _createPopupOverlays called for the already opened dialog"
					);
					assert.ok(
						this.oCreatePopupOverlaysSpy.calledWith(this.oDialog),
						"then _createPopupOverlays called for the in-app dialog"
					);

					this.oDialog.destroy();
					done();
				}.bind(this));
			}.bind(this));
			this.oDialog.open();
		});
	});

	QUnit.module("Given RTA instance is initialized", {
		async beforeEach() {
			// mock RTA instance
			this.oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			await nextUIUpdate();
			this.oOriginalInstanceManager = merge({}, InstanceManager);

			// mock same app component dialog
			oComp.runAsOwner(function() {
				this.oDialog = new Dialog({
					id: oComp.createId("SmartFormDialog"),
					showHeader: false,
					contentHeight: "800px",
					contentWidth: "1000px"
				});
				this.oPopover = new Popover({
					id: oComp.createId("SmartFormPopover"),
					showHeader: false,
					modal: false,
					horizontalScrolling: false,
					verticalScrolling: false,
					contentMinWidth: "250px",
					contentWidth: "20%"
				});
				// a MessageToast creates a core/Popup instance and adds it to the InstanceManager
				this.oPopup = new Popup(new Text({ text: "Test" }));
				InstanceManager.addPopoverInstance(this.oPopup);
				this.oPopover.oPopup.setAutoClose(false); /* when focus is taken away popover might close - resulting in failing tests */
				this.oDialog.addStyleClass("sapUiNoContentPadding");
				oView.addContent(this.oDialog);
				oView.addContent(this.oPopover);
			}.bind(this));
			this.oNonRtaDialog = new Dialog("nonRtaDialog");

			this.fnOverrideFunctionsSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideInstanceFunctions");
			this.fnApplyPopupAttributes = sandbox.spy(this.oRta.getPopupManager(), "_applyPopupAttributes");
			this.fnAddPopupInstanceSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideAddPopupInstance");
			this.fnOverrideAddFunctionsSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideAddFunctions");
			this.fnRemovePopupInstanceSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideRemovePopupInstance");
			this.fnOverrideRemoveFunctionsSpy = sandbox.spy(this.oRta.getPopupManager(), "_overrideRemoveFunctions");
			this.oCreatePopupOverlaysSpy = sandbox.spy(this.oRta.getPopupManager(), "_createPopupOverlays");
			this.fnAddPopupListeners = sandbox.spy(Popup.prototype, "_activateFocusHandle");
			this.fnRemovePopupListeners = sandbox.spy(Popup.prototype, "_deactivateFocusHandle");
			this.fnIsPopupAdaptableSpy = sandbox.spy(this.oRta.getPopupManager(), "_isPopupAdaptable");

			return this.oRta.start().then(function() {
				this.fnRemoveRootElementSpy = sandbox.spy(this.oRta._oDesignTime, "removeRootElement");
				this.fnAddRootElementSpy = sandbox.spy(this.oRta._oDesignTime, "addRootElement");
			}.bind(this));
		},
		afterEach() {
			this.oRta?.destroy();
			this.oDialog?.destroy();
			this.oNonRtaDialog?.destroy();
			this.oPopover?.destroy();
			this.oPopup?.destroy();
			delete this.oOriginalInstanceManager;
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when _overrideInstanceFunctions is called with no open dialog", function(assert) {
			this.oDialog.open();
			assert.strictEqual(this.oRta.getPopupManager().getRta(), this.oRta, "then RTA instance is set");
			assert.strictEqual(
				this.oRta.getPopupManager().oRtaRootAppComponent,
				FlUtils.getAppComponentForControl(oComp.getAggregation("rootControl")),
				"then component of RTA root element is set for PopupManager"
			);
			assert.strictEqual(this.fnAddPopupInstanceSpy.callCount, 1, "then '_overrideAddPopupInstance' is called once since RTA is set");
			assert.strictEqual(
				this.fnOverrideFunctionsSpy.callCount,
				1,
				"then '_overrideInstanceFunctions' is called once since RTA is set"
			);
			assert.strictEqual(
				this.fnRemovePopupInstanceSpy.callCount,
				1,
				"then '_overrideRemovePopupInstance' is called once since RTA is set"
			);
			assert.strictEqual(this.oCreatePopupOverlaysSpy.callCount, 0, "then _createPopupOverlays not called");
		});

		QUnit.test("when _overrideAddPopupInstance for dialog is called", function(assert) {
			assert.strictEqual(
				this.fnOverrideAddFunctionsSpy.callCount,
				2,
				"then _overrideAddFunctions called twice for dialog and popover"
			);
			assert.ok(
				this.fnOverrideAddFunctionsSpy.calledWith(this.oOriginalInstanceManager.addDialogInstance),
				"then _overrideAddFunctions called with InstanceManager addPopoverInstance()"
			);
			assert.ok(
				this.fnOverrideAddFunctionsSpy.calledWith(this.oOriginalInstanceManager.addPopoverInstance),
				"then _overrideAddFunctions called with InstanceManager addDialogInstance()"
			);
		});

		QUnit.test("when _overrideAddFunctions for dialog is called", function(assert) {
			var done = assert.async();
			this.oDialog.attachAfterOpen(function() {
				assert.ok(this.fnIsPopupAdaptableSpy.calledWith(this.oDialog), "the isPopupAdaptable is called with the in-app Dialog");
				this.oNonRtaDialog.attachAfterOpen(function() {
					assert.notEqual(
						InstanceManager.addDialogInstance,
						this.oOriginalInstanceManager.addDialogInstance,
						"InstanceManager.addDialogInstance overridden"
					);
					assert.notEqual(
						InstanceManager.addPopoverInstance,
						this.oOriginalInstanceManager.addPopoverInstance,
						"InstanceManager.addPopoverInstance overridden"
					);
					assert.strictEqual(
						typeof this.fnOverrideAddFunctionsSpy.returnValues[0],
						"function",
						"then function is returned on the first call"
					);
					assert.strictEqual(
						typeof this.fnOverrideAddFunctionsSpy.returnValues[1],
						"function",
						"then function is returned on the second call"
					);
					assert.ok(
						this.fnIsPopupAdaptableSpy.calledWith(this.oNonRtaDialog),
						"the isPopupAdaptable is called with the non in-app Dialog"
					);
					assert.strictEqual(
						this.oCreatePopupOverlaysSpy.callCount,
						1,
						"then _createPopupOverlays called once for the relevant dialog"
					);
					assert.ok(
						this.oCreatePopupOverlaysSpy.calledOn(this.oRta.getPopupManager()),
						"then _createPopupOverlays called with the context of PopupManager"
					);
					done();
				}.bind(this));
				this.oNonRtaDialog.open();
			}.bind(this));
			this.oDialog.open();
		});

		QUnit.test("when _isPopupAdaptable is called with a dialog with a valid component", function(assert) {
			var done = assert.async();
			var oComp = Component.getOwnerComponentFor(this.oDialog);
			var oPopupManager = this.oRta.getPopupManager();
			var oDialogNotAllowed;
			this.oCreatePopupOverlaysSpy.restore();
			sandbox.stub(oPopupManager, "_createPopupOverlays");

			oComp.runAsOwner(function() {
				oDialogNotAllowed = new Dialog({
					id: "adaptNotAllowedDialog",
					showHeader: false,
					contentHeight: "800px",
					contentWidth: "1000px"
				});
				oView.addDependent(oDialogNotAllowed);
			});
			oDialogNotAllowed.attachAfterOpen(function() {
				assert.ok(
					oPopupManager._isPopupAdaptable(oDialogNotAllowed),
					"then true returned when isPopupAdaptationAllowed function doesn't exist for dialog"
				);
				oDialogNotAllowed.isPopupAdaptationAllowed = function() {
					return false;
				};
				assert.notOk(
					oPopupManager._isPopupAdaptable(oDialogNotAllowed),
					"then false returned when isPopupAdaptationAllowed function exists for dialog"
				);
				oDialogNotAllowed.destroy();
				done();
			});
			oDialogNotAllowed.open();
		});

		QUnit.test("when _isPopupAdaptable is called with a dialog with a valid component and parent dialog", function(assert) {
			var done = assert.async();
			var oComp = Component.getOwnerComponentFor(this.oDialog);
			var oPopupManager = this.oRta.getPopupManager();
			this.oCreatePopupOverlaysSpy.restore();
			sandbox.stub(oPopupManager, "_createPopupOverlays");
			var oInnerDialog;

			var oDialogNotAllowed = new Dialog({
				id: "adaptNotAllowedDialog",
				showHeader: false,
				contentHeight: "800px",
				contentWidth: "1000px"
			});
			oComp.runAsOwner(function() {
				oInnerDialog = new Dialog({
					id: "dialogWithValidComponent",
					showHeader: false,
					contentHeight: "400px",
					contentWidth: "600px"
				});
				oDialogNotAllowed.addContent(oInnerDialog);
			});
			oInnerDialog.attachAfterOpen(function() {
				assert.ok(
					oPopupManager._isPopupAdaptable(oInnerDialog),
					"then true returned when isPopupAdaptationAllowed function doesn't exist for dialog"
				);
				oDialogNotAllowed.isPopupAdaptationAllowed = function() {
					return false;
				};
				assert.notOk(
					oPopupManager._isPopupAdaptable(oInnerDialog),
					"then false returned when isPopupAdaptationAllowed function exists for dialog"
				);
				oDialogNotAllowed.destroy();
				oInnerDialog.destroy();
				done();
			});
			oInnerDialog.open();
		});

		QUnit.test("when _isPopupAdaptable is called with a popover rooted in the static UIArea", function(assert) {
			const oPopupManager = this.oRta.getPopupManager();
			const oPopover = new Popover("popoverFromStaticArea");
			StaticArea.getUIArea().addContent(oPopover);
			assert.notOk(
				oPopupManager._isPopupAdaptable(oPopover),
				"then false is returned because the popover is rooted in the static UIArea (i.e. not part of the app's element tree)"
			);
			oPopover.destroy();
		});

		QUnit.test("when _isPopupAdaptable is called with a popover that has no openBy control", function(assert) {
			const oPopupManager = this.oRta.getPopupManager();
			const oPopover = new Popover("popoverWithoutOpenBy");
			assert.notOk(
				oPopupManager._isPopupAdaptable(oPopover),
				"then false is returned because the popover is not part of the RTA app's element tree"
			);
			oPopover.destroy();
		});

		QUnit.test("when _isPopupAdaptable is called with a dialog parented to the static UIArea", function(assert) {
			const oPopupManager = this.oRta.getPopupManager();
			const oDialogInStaticArea = new Dialog("dialogInStaticArea");
			StaticArea.getUIArea().addContent(oDialogInStaticArea);
			assert.notOk(
				oPopupManager._isPopupAdaptable(oDialogInStaticArea),
				"then false is returned because the dialog is rooted directly in the static UIArea (e.g. RTA's RenameDialog)"
			);
			oDialogInStaticArea.destroy();
		});

		QUnit.test("when _overrideRemovePopupInstance for dialog is called", function(assert) {
			assert.strictEqual(
				this.fnOverrideRemoveFunctionsSpy.callCount,
				2,
				"then _overrideRemoveFunctions called twice for dialog and popover"
			);
			assert.ok(
				this.fnOverrideRemoveFunctionsSpy.calledWith(this.oOriginalInstanceManager.removeDialogInstance),
				"then _overrideRemoveFunctions called with InstanceManager addPopoverInstance()"
			);
			assert.ok(
				this.fnOverrideRemoveFunctionsSpy.calledWith(this.oOriginalInstanceManager.removePopoverInstance),
				"then _overrideRemoveFunctions called with InstanceManager addDialogInstance()"
			);
		});

		QUnit.test("when _overrideRemovePopupInstance for dialog is called and dialog is closed", function(assert) {
			var done = assert.async();
			this.oDialog.attachAfterOpen(function() {
				assert.ok(
					this.fnIsPopupAdaptableSpy.calledWith(this.oDialog),
					"the isPopupAdaptable is called with the in-app Dialog for open"
				);
				this.oDialog.attachAfterClose(function() {
					assert.ok(
						this.fnIsPopupAdaptableSpy.calledWith(this.oDialog),
						"the isPopupAdaptable is called with the in-app Dialog for close"
					);
					assert.strictEqual(
						this.fnRemoveRootElementSpy.callCount,
						1,
						"then 'removeRootElement' is called once since RTA is set"
					);
					assert.ok(
						this.fnRemoveRootElementSpy.calledWith(this.oDialog),
						"then 'removeRootElement' called with the same app component dialog"
					);
					assert.strictEqual(
						this.oRta._oDesignTime.getRootElements().indexOf(this.oDialog.getId()),
						-1,
						"then the opened dialog was removed from root elements"
					);
					done();
				}.bind(this));
				this.oDialog.close();
			}.bind(this));
			this.oDialog.open();
			assert.notEqual(
				InstanceManager.removeDialogInstance,
				this.oOriginalInstanceManager.removeDialogInstance,
				"InstanceManager.removeDialogInstance overridden"
			);
			assert.notEqual(
				InstanceManager.removePopoverInstance,
				this.oOriginalInstanceManager.removePopoverInstance,
				"InstanceManager.removePopoverInstance overridden"
			);
			assert.strictEqual(
				typeof this.fnOverrideAddFunctionsSpy.returnValues[0],
				"function",
				"then function is returned on the first call"
			);
			assert.strictEqual(
				typeof this.fnOverrideAddFunctionsSpy.returnValues[1],
				"function",
				"then function is returned on the second call"
			);
		});

		QUnit.test("when a non-modal dialog opens during RTA and then closes, its modal state is preserved", function(assert) {
			const done = assert.async();
			this.oDialog.oPopup.setModal(false);
			assert.notOk(this.oDialog.oPopup.getModal(), "initially non-modal");

			this.oDialog.attachAfterOpen(function() {
				assert.notOk(this.oDialog.oPopup.getModal(), "modal state not changed by RTA while open");

				this.oDialog.attachAfterClose(function() {
					assert.notOk(
						this.oDialog.oPopup.getModal(),
						"modal state still false after dialog closes"
					);
					done();
				}.bind(this));

				this.oDialog.close();
			}.bind(this));

			this.oDialog.open();
		});

		QUnit.test("when _createPopupOverlays for dialog is called", function(assert) {
			var done = assert.async();
			this.oDialog.open();
			this.oDialog.attachAfterOpen(function() {
				this.oNonRtaDialog.attachAfterOpen(function() {
					assert.strictEqual(this.fnAddRootElementSpy.callCount, 1, "then 'addRootElement' is called once since RTA is set");
					assert.ok(
						this.fnAddRootElementSpy.calledWith(this.oDialog),
						"then 'addRootElement' called with the same app component dialog"
					);
					assert.strictEqual(
						this.oRta._oDesignTime.getRootElements()[1].getId(),
						this.oDialog.getId(),
						"then the opened dialog was added as the second root element"
					);
					assert.strictEqual(
						this.oRta._oDesignTime.getRootElements().length,
						2,
						"then main app element and same app component dialog present, but external dialogs not included"
					);
					done();
				}.bind(this));
				this.oNonRtaDialog.open();
			}.bind(this));
		});

		QUnit.test("when _restoreInstanceFunctions is called", function(assert) {
			this.oRta.getPopupManager()._restoreInstanceFunctions();
			assert.strictEqual(
				this.oOriginalInstanceManager.addDialogInstance,
				InstanceManager.addDialogInstance,
				"then addDialogInstance function is restored in original state"
			);
			assert.strictEqual(
				this.oOriginalInstanceManager.removeDialogInstance,
				InstanceManager.removeDialogInstance,
				"then removeDialogInstance function is restored in original state"
			);
			assert.strictEqual(this.fnApplyPopupAttributes.callCount, 2, "then _applyPopupAttributes called second time");
			assert.ok(this.fnApplyPopupAttributes.calledWith({
				method: this.oRta.getPopupManager()._removePopupPatch,
				focus: true
			}), "then _applyPopupAttributes called with _removePopupPatch function as parameter with the correct context");
		});

		QUnit.test("when _removePopupPatch is called", function(assert) {
			// Prepare for Popover
			var done = assert.async();
			this.oPopover.oPopup.setAutoClose(true); /* Required to re-activate to check the number of calls to Popup.prototype._addFocusEventListeners() */
			this.oPopover.attachAfterOpen(function() {
				var { oPopup } = this.oPopover;
				var vPopupElement = oPopup.getContent().getDomRef();

				this.oRta.getPopupManager().fnOriginalPopupOnAfterRendering = oPopup.onAfterRendering;
				this.oPopover.oPopup.onAfterRendering = null;

				this.oRta.getPopupManager()._removePopupPatch(this.oPopover);
				assert.strictEqual(
					this.fnAddPopupListeners.callCount,
					2,
					"then popup event listeners attached back, called twice, once while open() and once while re-attaching"
				);

				var fnCheckOnAfterRendering = function() {
					vPopupElement.removeEventListener("blur", fnCheckOnAfterRendering);
					assert.strictEqual(typeof oPopup.onAfterRendering, "function", "then onAfterRendering is set back");
					done();
				};

				// TODO find a better way to test without checking for document focus. Else case is triggered when the test window is in an inactive state*/
				if (document.hasFocus()) {
					vPopupElement.addEventListener("blur", fnCheckOnAfterRendering);
				} else {
					fnCheckOnAfterRendering();
				}
				oPopup.oContent.getDomRef().focus();
				setTimeout(function() {
					vPopupElement.blur();
				}, 0);
			}.bind(this));
			this.oPopover.openBy(oComponentContainer);
		});

		QUnit.test("when getCategorizedOpenPopups is called", function(assert) {
			var done = assert.async();
			// Dialog
			this.oDialog.attachAfterOpen(function() {
				// Non-RTA Dialog
				this.oNonRtaDialog.attachAfterOpen(function() {
					// Popover
					this.oPopover.attachAfterOpen(function() {
						assert.strictEqual(
							this.oRta.getPopupManager().getCategorizedOpenPopups().aDialogs.length,
							1,
							"then one relevant dialog returned"
						);
						assert.deepEqual(
							this.oRta.getPopupManager().getCategorizedOpenPopups().aDialogs[0],
							this.oDialog,
							"then only dialog with same app component returned"
						);
						assert.strictEqual(
							this.oRta.getPopupManager().getCategorizedOpenPopups().aPopovers.length,
							1,
							"then one relevant popover returned"
						);
						assert.deepEqual(
							this.oRta.getPopupManager().getCategorizedOpenPopups().aPopovers[0],
							this.oPopover,
							"then only popover with same app component returned"
						);
						// Dialog Close
						this.oDialog.attachAfterClose(function() {
							assert.deepEqual(
								this.oRta.getPopupManager().getCategorizedOpenPopups().aDialogs,
								[],
								"then no relevant dialogs available"
							);
							done();
						}.bind(this));
						this.oDialog.close();
					}.bind(this));
					this.oPopover.openBy(oComponentContainer);
				}.bind(this));
				this.oNonRtaDialog.open();
			}.bind(this));
			this.oDialog.open();
		});

		QUnit.test("when getCategorizedOpenPopups is called with MessageToast opened", function(assert) {
			// not a valid popover but using InstanceManager.AddPopoverInstance
			MessageToast.show("Test Message");
			var oMessageToast = InstanceManager.getOpenPopovers()[0];
			oMessageToast.destroy();
			assert.ok(oMessageToast instanceof Popup, "then message toast returned");
			assert.deepEqual(this.oRta.getPopupManager().getCategorizedOpenPopups().aPopovers, [], "then no valid popover returned");
		});

		QUnit.test("when _applyPopupPatch is called", function(assert) {
			var done = assert.async();
			sandbox.stub(this.oRta, "getMode").returns("adaptation");
			var fnDefaultOnAfterRendering = this.oPopover.oPopup.onAfterRendering;
			var { oPopup } = this.oPopover;
			this.oPopover.attachAfterOpen(function() {
				var oOverlayContainerDomRef = Overlay.getOverlayContainer();
				this.oRta.getPopupManager().addAutoCloseArea(new Button("autoCloseButton"));
				this.oRta.getPopupManager()._applyPopupPatch(this.oPopover);
				assert.strictEqual(this.fnRemovePopupListeners.callCount, 1, "then popup event listeners removed");
				assert.ok(
					oPopup._aExtraContent.some(function(mArea) { return mArea.id && mArea.id === this.oRta.getToolbar().getId(); }, this),
					"Toolbar added as an autoClose area"
				);
				assert.ok(
					oPopup._aExtraContent.some(function(mArea) { return mArea.id && mArea.id === this.oPopover.getId(); }, this),
					"Popover added as an autoClose area"
				);
				assert.ok(
					oPopup._aExtraContent.some(function(mArea) { return mArea.id && mArea.id === oOverlayContainerDomRef.id; }),
					"OverlayContainer added as an autoClose area"
				);
				assert.ok(
					oPopup._aExtraContent.some(function(mArea) { return mArea.id && mArea.id === "autoCloseButton"; }),
					"then custom autoClose area added as an autoClose area"
				);
				assert.notEqual(oPopup.onAfterRendering, fnDefaultOnAfterRendering, "then onAfterRendering was overwritten");
				done();
			}.bind(this));
			this.oPopover.openBy(oComponentContainer);
		});

		QUnit.test("when _getValidatedPopups is called with 2 relevant and one non-relevant popups", function(assert) {
			sandbox.stub(this.oRta.getPopupManager(), "getRta").returns(this.oRta);
			var aPopups = [this.oDialog, this.oNonRtaDialog, this.oPopover];
			this.oRta.getPopupManager().oRtaRootAppComponent = oComp;
			var aRelevantPopups = this.oRta.getPopupManager()._getValidatedPopups(aPopups).relevant;
			assert.strictEqual(aRelevantPopups.length, 2, "then relevant dialog and popover with same component are returned");
			assert.deepEqual(aRelevantPopups[0], this.oDialog, "then dialog returned");
			assert.deepEqual(aRelevantPopups[1], this.oPopover, "then popover returned");
		});

		QUnit.test("when _onModeChange is called with after RTA mode is set to 'navigation'", function(assert) {
			var done = assert.async();
			var oEvent = new Event("testevent", this.oRta, { mode: "navigation" });
			this.oRta.getPopupManager()._onModeChange(oEvent);
			this.oDialog.attachAfterOpen(function() {
				assert.strictEqual(this.fnApplyPopupAttributes.callCount, 2, "then applyPopupAttributes method was called twice");
				assert.strictEqual(this.fnAddPopupListeners.callCount, 1, "then fnAddPopupListeners method was called once");
				done();
			}.bind(this));
			this.oDialog.open();
		});

		QUnit.test("when _onModeChange is called on a popover", function(assert) {
			const done = assert.async();
			assert.equal(this.oPopover.getModal(), false, "the Popover is not modal before mode change");

			this.oRta.getPopupManager().attachEventOnce("open", function() {
				this.oRta.getPopupManager()._applyPopupAttributes.restore();

				// change mode to 'adaptation'
				let oModeChangeEvent = new Event("testevent", this.oRta, { mode: "adaptation" });
				this.oRta.getPopupManager()._onModeChange(oModeChangeEvent);
				let oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.ok(oBlockingLayer, "then the blocking layer is available in the DOM");
				assert.notOk(
					this.oRta._oDesignTime.getElementOverlays()[0].getVisible(),
					"then the visibility from the main root control overlay is false"
				);

				// change mode to 'navigation'
				oModeChangeEvent = new Event("testevent", this.oRta, { mode: "navigation" });
				this.oRta.getPopupManager()._onModeChange(oModeChangeEvent);
				assert.notOk(
					document.getElementById("sapUiRtaAppBackdropOverlay"),
					"then the blocking layer is removed in navigation mode"
				);

				// change mode to 'visualization'
				oModeChangeEvent = new Event("testevent", this.oRta, { mode: "visualization" });
				this.oRta.getPopupManager()._onModeChange(oModeChangeEvent);
				oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.ok(oBlockingLayer, "then the blocking layer is available in the DOM");
				assert.notOk(
					this.oRta._oDesignTime.getElementOverlays()[0].getVisible(),
					"then the visibility from the main root control overlay is false"
				);

				this.fnApplyPopupAttributes = sandbox.spy(this.oRta.getPopupManager(), "_applyPopupAttributes");
				done();
			}.bind(this));
			this.oPopover.openBy(oComponentContainer);
		});
	});

	QUnit.module("Popup state across RTA mode changes", {
		async beforeEach() {
			this.vOriginalWithinArea = Popup.getWithinArea();
			this.oView = await oComp.runAsOwner(() => XMLView.create({
				id: "popupManagerView",
				definition: '<mvc:View xmlns:mvc="sap.ui.core.mvc" xmlns="sap.m"><Button id="background" text="Background" /></mvc:View>'
			}));
			this.oView.placeAt("qunit-fixture");
			this.oBackgroundButton = this.oView.byId("background");
			oComp.runAsOwner(() => {
				this.oPopover = new Popover("popupManagerAppPopover", {
					content: new Button("popupManagerPopoverButton", { text: "Popup content" })
				});
				this.oView.addDependent(this.oPopover);
			});
			this.oPopover.oPopup.setAutoClose(false);
			this.oNonRtaDialog = new Dialog("popupManagerConfirmation");
			this.oRta = new RuntimeAuthoring({ rootControl: this.oView });
			await nextUIUpdate();
			await this.oRta.start();
			await nextUIUpdate();
		},
		afterEach() {
			this.oRta?.destroy();
			this.oNonRtaDialog.destroy();
			this.oPopover.destroy();
			this.oView.destroy();
			Popup.setWithinArea(this.vOriginalWithinArea);
		}
	}, function() {
		async function openPopup(oPopup, oRta, oOpener) {
			const pOpened = new Promise((fnResolve) => {
				oPopup.attachEventOnce("afterOpen", fnResolve);
			});
			if (oOpener) {
				oPopup.openBy(oOpener);
			} else {
				oPopup.open();
			}
			await pOpened;
			await DtUtil.waitForSynced(oRta._oDesignTime)();
		}

		async function closePopup(oPopup, oRta) {
			const pClosed = new Promise((fnResolve) => {
				oPopup.attachEventOnce("afterClose", fnResolve);
			});
			oPopup.close();
			await pClosed;
			await DtUtil.waitForSynced(oRta._oDesignTime)();
		}

		QUnit.test("opening an adaptable popup while already in adaptation mode shows the app backdrop", async function(assert) {
			// RTA starts in adaptation mode by default. A popup can still be opened
			// programmatically during adaptation (e.g. by app code, async callbacks or routing),
			// so its afterOpen handler must show the backdrop. Regression for the case where the
			// afterOpen Event was forwarded as the mode argument, flipping the decision to "remove".
			assert.notOk(
				document.getElementById("sapUiRtaAppBackdropOverlay"),
				"no app backdrop before the popup opens"
			);

			await openPopup(this.oPopover, this.oRta, this.oBackgroundButton);

			assert.strictEqual(this.oRta.getMode(), "adaptation", "RTA is in adaptation mode");
			assert.ok(
				document.getElementById("sapUiRtaAppBackdropOverlay")?.isConnected,
				"the app backdrop is present after the adaptable popup opens in adaptation mode"
			);

			await closePopup(this.oPopover, this.oRta);
			assert.notOk(
				document.getElementById("sapUiRtaAppBackdropOverlay"),
				"the app backdrop is removed after the popup closes"
			);
		});

		QUnit.test("closing a confirmation retains the backdrop until the last app popup closes", async function(assert) {
			this.oRta.setMode("navigation");
			await openPopup(this.oPopover, this.oRta, this.oBackgroundButton);
			this.oRta.setMode("adaptation");
			await DtUtil.waitForSynced(this.oRta._oDesignTime)();
			assert.ok(document.getElementById("sapUiRtaAppBackdropOverlay")?.isConnected, "The app backdrop is present");

			await openPopup(this.oNonRtaDialog, this.oRta);
			await closePopup(this.oNonRtaDialog, this.oRta);
			assert.ok(this.oPopover.isOpen(), "The app popover remains open");
			assert.ok(document.getElementById("sapUiRtaAppBackdropOverlay")?.isConnected, "Its backdrop remains in the DOM");
			assert.notOk(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background root remains hidden");

			await closePopup(this.oPopover, this.oRta);
			assert.notOk(document.getElementById("sapUiRtaAppBackdropOverlay"), "The last popup's backdrop is removed");
			assert.ok(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background root is restored");
		});

		QUnit.test("returning to adaptation keeps background overlays out of the focus order", async function(assert) {
			const oBackgroundOverlay = OverlayRegistry.getOverlay(this.oBackgroundButton);
			oBackgroundOverlay.getDomRef().focus();
			assert.strictEqual(
				document.activeElement,
				oBackgroundOverlay.getDomRef(),
				"The background overlay can initially receive focus"
			);

			this.oRta.setMode("navigation");
			await openPopup(this.oPopover, this.oRta, this.oBackgroundButton);
			for (let iCycle = 0; iCycle < 2; iCycle++) {
				this.oRta.setMode("adaptation");
				await DtUtil.waitForSynced(this.oRta._oDesignTime)();
				const oPopupOverlay = OverlayRegistry.getOverlay(this.oPopover);
				assert.notOk(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background root is hidden");
				assert.ok(oPopupOverlay.getVisible(), "The popup overlay remains visible");
				oPopupOverlay.getDomRef().focus();
				oBackgroundOverlay.getDomRef().focus();
				assert.notStrictEqual(document.activeElement, oBackgroundOverlay.getDomRef(), "The hidden background cannot receive focus");
				if (iCycle === 0) {
					this.oRta.setMode("navigation");
				}
			}

			await closePopup(this.oPopover, this.oRta);
			oBackgroundOverlay.getDomRef().focus();
			assert.strictEqual(
				document.activeElement,
				oBackgroundOverlay.getDomRef(),
				"The background can receive focus after closing the popup"
			);
		});

		QUnit.test("closing the newest app popup restores the preceding popup instead of the background", async function(assert) {
			this.oView.addDependent(this.oNonRtaDialog);
			this.oRta.setMode("navigation");
			await openPopup(this.oPopover, this.oRta, this.oBackgroundButton);
			await openPopup(this.oNonRtaDialog, this.oRta);
			this.oRta.setMode("adaptation");
			await DtUtil.waitForSynced(this.oRta._oDesignTime)();
			assert.notOk(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background is hidden");
			assert.notOk(OverlayRegistry.getOverlay(this.oPopover).getVisible(), "The preceding popup is hidden");
			assert.ok(OverlayRegistry.getOverlay(this.oNonRtaDialog).getVisible(), "The newest popup is visible");

			await closePopup(this.oNonRtaDialog, this.oRta);
			assert.ok(OverlayRegistry.getOverlay(this.oPopover).getVisible(), "The preceding popup becomes visible again");
			assert.notOk(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background stays hidden");
			await closePopup(this.oPopover, this.oRta);
			assert.ok(OverlayRegistry.getOverlay(this.oView).getVisible(), "The background is restored after closing all app popups");
		});

		QUnit.test("navigation restores the host popup boundary on mode changes and stop", async function(assert) {
			Popup.setWithinArea(oComponentContainer);
			this.oRta.setMode("navigation");
			assert.strictEqual(Popup.getWithinArea(), this.oView, "Navigation uses the app root as the popup boundary");
			this.oRta.setMode("adaptation");
			assert.strictEqual(Popup.getWithinArea(), oComponentContainer, "Adaptation restores the host boundary");

			Popup.setWithinArea(this.oBackgroundButton);
			this.oRta.setMode("navigation");
			this.oRta.setMode("adaptation");
			assert.strictEqual(Popup.getWithinArea(), this.oBackgroundButton, "A later host boundary is preserved as well");
			this.oRta.setMode("navigation");
			await this.oRta.stop(true, true);
			assert.strictEqual(Popup.getWithinArea(), this.oBackgroundButton, "Stopping restores the host boundary before destruction");
		});

		QUnit.test("destroying RTA in navigation restores an unset host popup boundary", function(assert) {
			Popup.setWithinArea(undefined);
			this.oRta.setMode("navigation");
			assert.strictEqual(Popup.getWithinArea(), this.oView, "Navigation overrides the unset boundary");
			this.oRta.destroy();
			this.oRta = null;
			assert.strictEqual(Popup.getWithinArea(), undefined, "Destruction restores the original undefined value");
		});

		QUnit.test("destroying RTA without entering navigation preserves the host popup boundary", function(assert) {
			Popup.setWithinArea(oComponentContainer);
			this.oRta.destroy();
			this.oRta = null;
			assert.strictEqual(Popup.getWithinArea(), oComponentContainer, "A boundary not overridden by RTA is left intact");
		});
	});

	// integration tests
	// when RTA is started and then dialogs are opened
	QUnit.module("Given RTA is started with an app containing dialog(s)", {
		beforeEach() {
			this.oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			this.oNonRtaDialog = new Dialog("nonRtaDialog");
			this.oDialog = new Dialog("testDialog");
			this.oDialog.addContent(new Form("formindialog"));
			oView.addDependent(this.oDialog);
			this.oButton = createDialogOpenButton.call(this);
			return this.oRta.start().then(spyBefore.bind(this));
		},
		afterEach() {
			sandbox.restore();
			this.oRta.destroy();
			if (this.oDialog) {
				this.oDialog.destroy();
			}
			if (this.oButton) {
				this.oButton.destroy();
			}
			this.oNonRtaDialog.destroy();
		}
	}, function() {
		QUnit.test("when Dialog with the same app component is opened and then closed / destroyed", function(assert) {
			// to open the dialog
			this.oButton.firePress();
			var fnCloseDone = assert.async();
			this.oDialog.attachAfterOpen(function() {
				assert.strictEqual(this.oCreatePopupOverlaysSpy.callCount, 1, "then '_createPopupOverlays' called once");
				assert.notEqual(this.oRta._oDesignTime.getRootElements().map(function(oRootElement) {
					return oRootElement.getId();
				}).indexOf(this.oDialog.getId()), -1, "then the opened dialog was added as a root element");
				assert.ok(
					this.oCreatePopupOverlaysSpy.calledOn(this.oRta.getPopupManager()),
					"then '_createPopupOverlays' with the opened dialog"
				);
				this.oRta._oDesignTime.attachEventOnce("synced", function() {
					assert.ok(findOverlay(this.oDialog, this.oRta._oDesignTime), "then overlay exists for root dialog element");
					assert.ok(
						findOverlay(Element.getElementById("formindialog"), this.oRta._oDesignTime),
						"then overlay exists for root dialog element"
					);

					this.oDialog.attachAfterClose(function() {
						assert.notEqual(
							this.fnRemoveDialogInstanceSpy.callCount,
							0,
							"then removeRootElement from DesignTime called at least once"
						);
						assert.ok(
							this.fnRemoveDialogInstanceSpy.calledWith(this.oDialog),
							"then 'removeRootElement from DesignTime is called with the opened dialog"
						);
						assert.strictEqual(
							this.oRta._oDesignTime.getRootElements().indexOf(this.oDialog.getId()),
							-1,
							"then the opened dialog is not present in the list of root elements"
						);
						fnCloseDone();
					}.bind(this));
					this.oDialog.close();
				}.bind(this));
			}.bind(this));
		});
		QUnit.test("when dialog with different app component is opened", function(assert) {
			var done = assert.async();
			this.oRta._oDesignTime.attachEventOnce("synced", function() {
				assert.notOk(
					findOverlay(this.oNonRtaDialog, this.oRta._oDesignTime),
					"then overlay does not exist for root dialog element"
				);
				done();
			}.bind(this));
			this.oNonRtaDialog.open();
			this.oNonRtaDialog.attachAfterOpen(function() {
				assert.strictEqual(this.oCreatePopupOverlaysSpy.callCount, 0, "then '_createPopupOverlays' is never called");
				assert.ok(this.oCreatePopupOverlaysSpy.neverCalledWith(this.oNonRtaDialog), "then '_createPopupOverlays' is not called");
				this.oRta._oDesignTime.fireSynced();
			}.bind(this));
		});
	});

	// Dialog open -> RTA started
	QUnit.module("Given that a dialog is open and then RTA is started", {
		beforeEach(assert) {
			this.oDialog = new Dialog("testDialog");
			oView.addDependent(this.oDialog);
			this.oButton = createDialogOpenButton.call(this);
			// to open the dialog
			this.oButton.firePress();
			var fnOpenDone = assert.async();
			this.oDialog.attachAfterOpen(function() {
				fnOpenDone();
			});
		},
		afterEach() {
			sandbox.restore();
			if (this.oDialog) {
				this.oDialog.destroy();
			}
			if (this.oButton) {
				this.oButton.destroy();
			}
		}
	}, function() {
		QUnit.test("when dialog with same app component is already open", function(assert) {
			const oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			const fnAfterRTA = function() {
				assert.notEqual(oRta._oDesignTime.getRootElements().map(function(oRootElement) {
					return oRootElement.getId();
				}).indexOf(this.oDialog.getId()), -1, "then the opened dialog was added as a root element");
				assert.ok(findOverlay(this.oDialog, oRta._oDesignTime), "then overlay exists for root dialog element");
				assert.notOk(
					oRta._oDesignTime.getElementOverlays()[0].isVisible(),
					"then the visibility from the main root control overlay is false"
				);
				oRta.getDependent("toolbar").destroy();
				oRta.destroy();
			}.bind(this);

			return oRta.start().then(fnAfterRTA.bind(this));
		});
		QUnit.test("when a non-adaptable dialog is already open and RTA is started and stopped", function(assert) {
			const fnDone = assert.async();
			this.oDialog.isPopupAdaptationAllowed = function() {
				return false;
			};
			this.oDialog.oPopup.setModal(false);
			const oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			assert.notOk(this.oDialog.oPopup.getModal(), "initially modal property for dialog is set to false");
			const fnAfterRTA = function() {
				let oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.notOk(
					oRta._oDesignTime.getElementOverlays()[0].isVisible(),
					"then the visibility from the main root control overlay is false"
				);
				assert.ok(oBlockingLayer, "then the blocking layer is available in the DOM");
				oRta.stop().then(function() {
					oRta.destroy();
					oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
					assert.notOk(oBlockingLayer, "then the blocking layer is available in the DOM");
					fnDone();
				});
			};
			return oRta.start().then(fnAfterRTA.bind(this));
		});
		QUnit.test("when a non-adaptable dialog is already open, RTA is started and RTA's mode is switched to navigation", function(assert) {
			const fnDone = assert.async();
			this.oDialog.isPopupAdaptationAllowed = function() {
				return false;
			};
			const oRta = new RuntimeAuthoring({
				rootControl: oComp.getAggregation("rootControl")
			});
			const fnAfterRTA = function() {
				let oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.notOk(
					oRta._oDesignTime.getElementOverlays()[0].isVisible(),
					"then the visibility from the main root control overlay is false"
				);
				assert.ok(oBlockingLayer, "then the blocking layer is available in the DOM");

				let oEvent = new Event("testevent", oRta, { mode: "navigation" });
				oRta.getPopupManager()._onModeChange(oEvent);
				oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.notOk(oBlockingLayer, "then the blocking layer is not available in the navigation mode");

				oEvent = new Event("testevent", oRta, { mode: "visualization" });
				oRta.getPopupManager()._onModeChange(oEvent);
				oBlockingLayer = document.getElementById("sapUiRtaAppBackdropOverlay");
				assert.ok(
					oBlockingLayer.classList.contains("sapUiRtaAppBackdropOverlay"),
					"then the blocking layer is visible in visualization mode"
				);
				oRta.destroy();
				fnDone();
			};
			return oRta.start().then(fnAfterRTA.bind(this));
		});
	});

	QUnit.done(function() {
		document.body.classList.remove("sapUiRtaMode");
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
