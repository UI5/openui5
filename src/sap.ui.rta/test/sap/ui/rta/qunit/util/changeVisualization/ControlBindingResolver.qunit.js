/* global QUnit */

sap.ui.define([
	"sap/ui/thirdparty/sinon-4",
	"sap/ui/base/ManagedObject",
	"sap/ui/core/mvc/View",
	"sap/ui/model/json/JSONModel",
	"sap/ui/rta/util/changeVisualization/ControlBindingResolver",
	"sap/ui/qunit/utils/nextUIUpdate"
], function(
	sinon,
	ManagedObject,
	View,
	JSONModel,
	ControlBindingResolver,
	nextUIUpdate
) {
	"use strict";
	var sandbox = sinon.createSandbox();

	QUnit.module("Base functionality", {
		async before() {
			this.oView = new View().placeAt("qunit-fixture");
			this.oDefaultModel = new JSONModel({
				foo: "foo value",
				bar: {
					foobar: "foobar value"
				}
			});
			this.oCustomModel = new JSONModel({
				custom: "custom value"
			});
			this.oView.setModel(this.oDefaultModel);
			this.oView.setBindingContext(this.oDefaultModel.getContext("/"));
			this.oView.setModel(this.oDefaultModel, "context");
			this.oView.setBindingContext(this.oDefaultModel.getContext("/bar"), "context");
			this.oView.setModel(this.oCustomModel, "custom");
			this.oView.setBindingContext(this.oCustomModel.getContext("/"), "custom");
			await nextUIUpdate();
		},
		after() {
			this.oView.destroy();
			this.oDefaultModel.destroy();
			this.oCustomModel.destroy();
		},
		afterEach() {
			sandbox.restore();
			this.oDefaultModel.setProperty("/foo", "foo value");
			this.oCustomModel.setProperty("/custom", "custom value");
		}
	}, function() {
		QUnit.test("when a passed value string contains no binding", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("test", this.oView),
				undefined,
				"then undefined is returned"
			);
		});

		QUnit.test("when a passed value object contains no binding", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve({
					someProperty: "someValue"
				}, this.oView),
				undefined,
				"then undefined is returned"
			);
		});

		QUnit.test("when the value contains an invalid binding", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("{foo2}", this.oView),
				undefined,
				"then undefined is returned"
			);
		});

		QUnit.test("when a string contains a binding against the default model", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("{foo}", this.oView),
				"foo value",
				"then the resolved value is returned"
			);
		});

		QUnit.test("when an object contains a binding against the default model", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve({
					path: "bar/foobar"
				}, this.oView),
				"foobar value",
				"then the resolved value is returned"
			);
		});

		QUnit.test("when a string contains a binding against a custom model", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("{custom>custom}", this.oView),
				"custom value",
				"then the resolved value is returned"
			);
		});

		QUnit.test("when a string contains a binding with a custom binding context", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("{context>foobar}", this.oView),
				"foobar value",
				"then the resolved value is returned"
			);
		});

		QUnit.test("when an object contains multiple binding parts", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve({
					parts: [
						{
							path: "foo"
						},
						{
							path: "custom",
							model: "custom"
						}
					]
				}, this.oView),
				"foo value custom value",
				"then all parts are resolved"
			);
		});

		QUnit.test("when a string contains an expression binding with multiple models", function(assert) {
			assert.strictEqual(
				ControlBindingResolver.resolve("{= ${context>foobar} + ' and ' + ${foo}}", this.oView),
				"foobar value and foo value",
				"then all models are properly resolved"
			);
		});

		QUnit.test("when a string contains an expression binding with a formatter", function(assert) {
			sandbox.stub(this.oView, "getController").returns({
				formatter(value) {
					return value && value.toUpperCase();
				}
			});

			assert.strictEqual(
				ControlBindingResolver.resolve("{path: 'foo', formatter: '.formatter'}", this.oView),
				"FOO VALUE",
				"then the formatter is executed"
			);
		});

		QUnit.test("when resolving asynchronously without asynchronous model requests", async function(assert) {
			assert.strictEqual(
				await ControlBindingResolver.resolveAsync("{foo}", this.oView),
				"foo value",
				"then the default model is resolved"
			);
			assert.strictEqual(
				await ControlBindingResolver.resolveAsync("test", this.oView),
				undefined,
				"then non-bindings retain the existing behavior"
			);
			assert.strictEqual(this.oDefaultModel.getBindings().length, 0, "then temporary bindings are destroyed");
		});

		QUnit.test("when external models override named models while reference binding contexts remain available", async function(assert) {
			const oExternalModel = new JSONModel({ bar: { foobar: "external value" } });
			const oDestroySpy = sandbox.spy(oExternalModel, "destroy");
			try {
				assert.strictEqual(
					await ControlBindingResolver.resolveAsync(
						"{= ${custom>/bar/foobar} + ' and ' + ${context>foobar}}", this.oView, { custom: oExternalModel }
					),
					"external value and foobar value",
					"then the supplied model overrides the reference model while other models are copied"
				);
				assert.strictEqual(this.oView.getModel("custom"), this.oCustomModel, "then the reference control's model is unchanged");
				assert.strictEqual(oExternalModel.getBindings().length, 0, "then external model bindings are destroyed");
				assert.strictEqual(this.oDefaultModel.getBindings().length, 0, "then reference model bindings are destroyed");
				assert.notOk(oDestroySpy.called, "then the external model remains owned by the caller");
			} finally {
				oExternalModel.destroy();
			}
		});

		QUnit.test("when supplying a model that is not attached to the reference control", async function(assert) {
			const oExternalModel = new JSONModel({ value: "external value" });
			try {
				assert.strictEqual(
					await ControlBindingResolver.resolveAsync(
						{ path: "/value", model: "external" },
						this.oView,
						{ external: oExternalModel }
					),
					"external value",
					"then the externally supplied model is resolved"
				);
				assert.strictEqual(oExternalModel.getBindings().length, 0, "then temporary bindings are destroyed");
			} finally {
				oExternalModel.destroy();
			}
		});

		for (const sBinding of ["{foo}", "{= ${foo} + ' and ' + ${custom>custom}}"]) {
			QUnit.test(`when asynchronous requests resolve for ${sBinding}`, async function(assert) {
				const aCompleteRequests = [];
				const oDestroySpy = sandbox.spy(ManagedObject.prototype, "destroy");
				for (const oModel of [this.oDefaultModel, this.oCustomModel]) {
					const fnBindProperty = oModel.bindProperty.bind(oModel);
					sandbox.stub(oModel, "bindProperty").callsFake((...aArgs) => {
						const oBinding = fnBindProperty(...aArgs);
						oBinding.requestValue = () => new Promise((resolve) => {
							aCompleteRequests.push(() => {
								oModel.setProperty(oBinding.getPath(), "loaded value", oBinding.getContext());
								resolve(oBinding.getValue());
							});
						});
						return oBinding;
					});
				}
				const pResolved = ControlBindingResolver.resolveAsync(sBinding, this.oView);
				assert.strictEqual(aCompleteRequests.length, sBinding === "{foo}" ? 1 : 2, "then every binding part requests its value");
				assert.notOk(oDestroySpy.called, "then the helper remains alive while requests are pending");
				aCompleteRequests.forEach((fnComplete) => fnComplete());
				assert.strictEqual(
					await pResolved,
					sBinding === "{foo}" ? "loaded value" : "loaded value and loaded value",
					"then the updated binding value is returned"
				);
				assert.ok(oDestroySpy.calledOnce, "then the helper is destroyed after resolution");
				assert.strictEqual(this.oDefaultModel.getBindings().length, 0, "then default model bindings are destroyed");
				assert.strictEqual(this.oCustomModel.getBindings().length, 0, "then named model bindings are destroyed");
			});
		}

		QUnit.test("when an asynchronous binding request fails", async function(assert) {
			const oError = new Error("Request failed");
			const oDestroySpy = sandbox.spy(ManagedObject.prototype, "destroy");
			const fnBindProperty = this.oDefaultModel.bindProperty.bind(this.oDefaultModel);
			sandbox.stub(this.oDefaultModel, "bindProperty").callsFake((...aArgs) => {
				const oBinding = fnBindProperty(...aArgs);
				oBinding.requestValue = () => Promise.reject(oError);
				return oBinding;
			});
			await ControlBindingResolver.resolveAsync("{foo}", this.oView).then(
				() => assert.ok(false, "resolution must reject"),
				(oCaughtError) => assert.strictEqual(oCaughtError, oError, "then the original error is passed to the caller")
			);
			assert.ok(oDestroySpy.calledOnce, "then the helper is destroyed after failure");
			assert.strictEqual(this.oDefaultModel.getBindings().length, 0, "then temporary bindings are destroyed");
		});

		QUnit.test("when binding setup fails", async function(assert) {
			const oError = new Error("Binding setup failed");
			const oDestroySpy = sandbox.spy(ManagedObject.prototype, "destroy");
			sandbox.stub(this.oDefaultModel, "bindProperty").throws(oError);
			assert.throws(() => ControlBindingResolver.resolve("{foo}", this.oView), /Binding setup failed/,
				"then synchronous resolution propagates the original error");
			await ControlBindingResolver.resolveAsync("{foo}", this.oView).then(
				() => assert.ok(false, "resolution must reject"),
				(oCaughtError) => assert.strictEqual(oCaughtError, oError, "then asynchronous resolution propagates the original error")
			);
			assert.strictEqual(oDestroySpy.callCount, 2, "then both helpers are destroyed despite setup failure");
			assert.strictEqual(this.oDefaultModel.getBindings().length, 0, "then no bindings remain");
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
