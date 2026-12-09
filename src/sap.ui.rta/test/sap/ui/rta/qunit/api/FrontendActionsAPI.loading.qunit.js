/* global QUnit */
sap.ui.define([
	"sap/ui/core/Lib",
	"sap/ui/thirdparty/sinon-4"
], function(Lib, sinon) {
	"use strict";

	const sAPI = "sap/ui/rta/api/FrontendActionsAPI";
	const sImplementation = "sap/ui/rta/util/ai/FrontendActions";
	const aActions = [
		"startRTA", "getOverlaysInformation", "callAction", "getContext", "saveChanges",
		"saveAndReloadApp", "saveAndActivateChanges", "getApplicationInfo", "stopRTA", "cleanup"
	];
	const aMethods = [...aActions, "waitForPendingActions", "waitForCommandExecutionResult"];

	QUnit.module("Lazy frontend-action facade", {
		async beforeEach() {
			this.sandbox = sinon.createSandbox();
			// Reload only the facade to give each test independent module-scoped state.
			sap.ui.loader._.unloadResources(`${sAPI}.js`, false, true, true);
			this.api = await new Promise((resolve, reject) => {
				sap.ui.require([sAPI], resolve, reject);
			});
			this.implementation = { setStatusReporter: this.sandbox.stub() };
			aMethods.forEach((sMethod) => {
				this.implementation[sMethod] = this.sandbox.stub().resolves({ isSuccess: true, payload: sMethod });
			});
			this.load = this.sandbox.stub(Lib, "load").resolves();
			const fnRequire = sap.ui.require;
			this.require = this.sandbox.stub(sap.ui, "require").callsFake((vModules, resolve, reject) => {
				if (Array.isArray(vModules) && vModules[0] === sImplementation) {
					resolve(this.implementation);
					return undefined;
				}
				return fnRequire(vModules, resolve, reject);
			});
		},
		afterEach() {
			this.sandbox.restore();
			this.loaderResources?.forEach((sModule) => {
				sap.ui.loader._.unloadResources(`${sModule}.js`, false, true, true);
			});
			sap.ui.loader._.unloadResources(`${sAPI}.js`, false, true, true);
		}
	}, function() {
		QUnit.test("module loading and discovery do not load RTA", async function(assert) {
			const pActions = this.api.getAvailableFrontendActions();
			assert.ok(pActions instanceof Promise, "discovery preserves its asynchronous contract");
			const aDescriptors = await pActions;
			assert.deepEqual(aDescriptors.map((oAction) => oAction.frontend_action_name),
				aActions.map((sName) => `com.sap.ui.flex.${sName}.v1`), "all ten stable contracts are advertised");
			assert.strictEqual(await this.api.getAvailableFrontendActions(), aDescriptors, "descriptors are cached");
			aDescriptors.forEach((oAction, iIndex) => {
				assert.strictEqual(oAction.function, this.api[aActions[iIndex]], "descriptor reuses the named lazy wrapper");
			});
			assert.strictEqual(this.load.callCount, 0, "discovery did not load any library");
			assert.strictEqual(this.require.callCount, 0, "discovery did not require the implementation");
		});

		aMethods.forEach((sMethod) => {
			QUnit.test(`${sMethod} loads RTA before forwarding arguments and results`, async function(assert) {
				let resolveLoad;
				this.load.returns(new Promise((resolve) => { resolveLoad = resolve; }));
				const aArgs = [{ value: 42 }, "context"];
				const pResult = this.api[sMethod](...aArgs);
				assert.deepEqual(this.load.firstCall.args, [{ name: "sap.ui.rta" }], "RTA is loaded explicitly");
				assert.strictEqual(this.implementation[sMethod].callCount, 0, "action waits for loading");
				resolveLoad();
				const oResult = await pResult;
				assert.deepEqual(this.implementation[sMethod].firstCall.args, aArgs, "all arguments are forwarded");
				assert.strictEqual(
					this.implementation[sMethod].firstCall.thisValue,
					this.implementation,
					"implementation context is preserved"
				);
				assert.deepEqual(oResult, { isSuccess: true, payload: sMethod }, "result is forwarded unchanged");
				assert.strictEqual(this.require.firstCall.args[0][0], sImplementation, "only the implementation is required");
			});
		});

		QUnit.test("concurrent and subsequent actions share one initialization", async function(assert) {
			await Promise.all([this.api.startRTA(), this.api.getApplicationInfo()]);
			await this.api.cleanup();
			assert.strictEqual(this.load.callCount, 1, "library loading is shared");
			assert.strictEqual(this.require.callCount, 1, "implementation loading is shared");
		});

		QUnit.test("library loading failures require a reload and remain cached", async function(assert) {
			const oError = new Error("load failed");
			this.load.onFirstCall().rejects(oError);
			let oFailure;
			await this.api.startRTA().then(
				() => assert.ok(false, "initialization must reject"),
				(oActualError) => {
					oFailure = oActualError;
					assert.strictEqual(oActualError.cause, oError, "the original failure is retained");
					assert.ok(oActualError.message.includes("Reload the application"), "the error explains how to recover");
				}
			);
			await this.api.getApplicationInfo().then(
				() => assert.ok(false, "subsequent actions must reject"),
				(oActualError) => assert.strictEqual(oActualError, oFailure, "all actions share the cached failure")
			);
			assert.strictEqual(this.load.callCount, 1, "no ineffective loading retry is attempted");
			assert.strictEqual(this.require.callCount, 0, "failed library loading never requires the implementation");
			assert.strictEqual(this.implementation.startRTA.callCount, 0, "failed initialization never invokes the action");
		});

		QUnit.test("implementation loading failures require a reload and remain cached", async function(assert) {
			const oError = new Error("require failed");
			this.require.onFirstCall().callsFake((aModules, resolve, reject) => reject(oError));
			let oFailure;
			await this.api.cleanup().then(
				() => assert.ok(false, "initialization must reject"),
				(oActualError) => {
					oFailure = oActualError;
					assert.strictEqual(oActualError.cause, oError, "the original module failure is retained");
					assert.ok(oActualError.message.includes("Reload the application"), "the error explains how to recover");
				}
			);
			await this.api.cleanup().then(
				() => assert.ok(false, "subsequent actions must reject"),
				(oActualError) => assert.strictEqual(oActualError, oFailure, "the failure remains cached")
			);
			assert.strictEqual(this.load.callCount, 1, "library initialization is not retried");
			assert.strictEqual(this.require.callCount, 1, "the failed implementation is not required again");
			assert.strictEqual(this.implementation.cleanup.callCount, 0, "cleanup never runs without an implementation");
		});

		QUnit.test("a real UI5 dependency failure requires a reload", async function(assert) {
			const sDependency = "test-resources/sap/ui/rta/qunit/api/FailedFrontendActionsDependency";
			const oError = new Error("dependency factory failed");
			const fnDependencyFactory = this.sandbox.stub().throws(oError);
			const fnImplementationFactory = this.sandbox.stub().returns(this.implementation);
			this.loaderResources = [sImplementation, sDependency];
			// Exercise the real loader's FAILED state, including its propagation to dependents.
			this.require.restore();
			sap.ui.predefine(sDependency, [], fnDependencyFactory);
			sap.ui.predefine(sImplementation, [sDependency], fnImplementationFactory);

			let oFailure;
			await this.api.startRTA().then(
				() => assert.ok(false, "dependency failure must reject initialization"),
				(oActualError) => {
					oFailure = oActualError;
					assert.ok(oActualError.message.includes("Reload the application"), "the action requires a reload");
					let oRootCause = oActualError;
					while (oRootCause.cause) {
						oRootCause = oRootCause.cause;
					}
					assert.strictEqual(oRootCause, oError, "the dependency failure is preserved in the cause chain");
				}
			);
			await new Promise((resolve, reject) => {
				sap.ui.require([sImplementation], resolve, reject);
			}).then(
				() => assert.ok(false, "the real loader cannot retry the failed implementation"),
				(oActualError) => assert.strictEqual(oActualError, oFailure.cause, "UI5 returns the cached loader failure")
			);
			await this.api.getApplicationInfo().then(
				() => assert.ok(false, "subsequent actions must reject"),
				(oActualError) => assert.strictEqual(oActualError, oFailure, "the facade retains the reload requirement")
			);
			assert.strictEqual(fnDependencyFactory.callCount, 1, "the failed dependency is not executed again");
			assert.strictEqual(fnImplementationFactory.callCount, 0, "the implementation never executes");
			assert.strictEqual(this.load.callCount, 1, "the facade does not retry library initialization");
		});

		QUnit.test("an action rejection does not invalidate a loaded implementation", async function(assert) {
			const oError = new Error("action failed");
			this.implementation.startRTA.rejects(oError);
			await this.api.startRTA().then(
				() => assert.ok(false, "the action must reject"),
				(oActualError) => assert.strictEqual(oActualError, oError, "action failure is propagated")
			);
			await this.api.cleanup();
			assert.strictEqual(this.load.callCount, 1, "the loaded implementation remains cached");
		});

		QUnit.test("reporter configuration remains lazy and applies the latest reporter", async function(assert) {
			this.api.setStatusReporter({ setStatus() {} });
			this.api.setStatusReporter(this.api.NoopStatusReporter);
			assert.strictEqual(this.load.callCount, 0, "configuration did not load RTA");
			assert.ok(Object.isFrozen(this.api.NoopStatusReporter), "no-op reporter is immutable");
			await this.api.cleanup();
			assert.strictEqual(this.implementation.setStatusReporter.firstCall.args[0], this.api.NoopStatusReporter,
				"latest reporter is applied before the first action");
			assert.ok(this.implementation.setStatusReporter.calledBefore(this.implementation.cleanup), "configuration precedes action execution");
			this.api.setStatusReporter();
			assert.strictEqual(this.implementation.setStatusReporter.lastCall.args[0], undefined, "reset is forwarded synchronously after loading");
		});
	});
});
