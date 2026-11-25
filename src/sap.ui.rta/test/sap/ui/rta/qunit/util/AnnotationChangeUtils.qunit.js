/* global QUnit */
sap.ui.define([
	"sap/base/Log",
	"sap/ui/core/Lib",
	"sap/ui/rta/plugin/annotations/AnnotationTypes",
	"sap/ui/rta/util/AnnotationChangeUtils",
	"sap/ui/thirdparty/sinon-4"
], function(
	Log,
	Lib,
	AnnotationTypes,
	AnnotationChangeUtils,
	sinon
) {
	"use strict";

	const sandbox = sinon.createSandbox();

	QUnit.module("AnnotationChangeUtils.getEditableProperties", {
		beforeEach() {
			this.aProperties = [
				{ annotationPath: "First", label: "Shared label" },
				{ annotationPath: "Second", propertyName: "Shared label" },
				{ annotationPath: "Third", label: "Other label" }
			];
			this.oWarningStub = sandbox.stub(Log, "warning");
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Returns all targets when single-rename selection does not apply", function(assert) {
			[{}, { preSelectedProperty: "First" }, { singleRename: true }].forEach((mInfo) => {
				assert.strictEqual(
					AnnotationChangeUtils.getEditableProperties(this.aProperties, mInfo, "Shared label"),
					this.aProperties,
					"then the complete property array is returned unchanged"
				);
			});
			assert.notOk(this.oWarningStub.called, "then no fallback warning is logged");
		});

		QUnit.test("Selects the preselected target even when its label does not match", function(assert) {
			assert.deepEqual(
				AnnotationChangeUtils.getEditableProperties(this.aProperties, {
					singleRename: true, preSelectedProperty: "Third"
				}, "Shared label"),
				[this.aProperties[2]],
				"then the annotation path takes precedence over the label heuristic"
			);
			assert.notOk(this.oWarningStub.called, "then no fallback warning is logged");
		});

		QUnit.test("Falls back to label and property name matches without changing the delegate properties", function(assert) {
			const aOriginalProperties = this.aProperties.slice();
			assert.deepEqual(
				AnnotationChangeUtils.getEditableProperties(this.aProperties, {
					singleRename: true, preSelectedProperty: "Missing"
				}, "Shared label"),
				[this.aProperties[0], this.aProperties[1]],
				"then all matching editable targets are returned"
			);
			assert.deepEqual(this.aProperties, aOriginalProperties, "then the input array is not filtered in place");
			assert.ok(
				this.oWarningStub.calledOnce
					&& this.oWarningStub.calledWithMatch(sinon.match(/singleRename without a matching preSelectedProperty/)),
				"then the fallback is logged once"
			);
		});

		QUnit.test("Returns no targets when the fallback label does not match", function(assert) {
			assert.deepEqual(
				AnnotationChangeUtils.getEditableProperties(this.aProperties, {
					singleRename: true, preSelectedProperty: "Missing"
				}, "Unrelated label"),
				[],
				"then unrelated targets are not editable"
			);
			assert.ok(this.oWarningStub.calledOnce, "then the fallback is logged");
		});
	});

	QUnit.module("AnnotationChangeUtils.validateValue", {
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Normalizes string values and forwards normalized old and new text to validators", function(assert) {
			const fnValidator = sandbox.stub().returns(true);
			const sValue = AnnotationChangeUtils.validateValue("  New label  ", "  Old label  ", {
				type: AnnotationTypes.StringType,
				validators: [{ validatorFunction: fnValidator }]
			});
			assert.strictEqual(sValue, "New label", "then the returned text is trimmed");
			assert.ok(fnValidator.calledOnceWithExactly("New label", "Old label"), "then the validator receives normalized text");
		});

		QUnit.test("Normalizes empty strings and non-string old values to the empty-text sentinel", function(assert) {
			const fnValidator = sandbox.stub().returns(true);
			assert.strictEqual(AnnotationChangeUtils.validateValue("   ", false, {
				type: AnnotationTypes.StringType,
				validators: [{ validatorFunction: fnValidator }]
			}), "\xa0", "then an empty label is represented by the sentinel");
			assert.ok(fnValidator.calledOnceWithExactly("\xa0", "\xa0"), "then a non-string baseline is normalized safely");
		});

		QUnit.test("Allows unchanged strings by default but supports the dialog's same-text check", function(assert) {
			assert.strictEqual(AnnotationChangeUtils.validateValue(" Label ", "Label", {
				type: AnnotationTypes.StringType
			}), "Label", "then unchanged programmatic text remains valid");
			assert.throws(() => AnnotationChangeUtils.validateValue(" Label ", "Label", {
				type: AnnotationTypes.StringType, skipSameTextValidator: false
			}), /sameTextError/, "then the dialog can reject unchanged text");
		});

		QUnit.test("Rejects non-string values without coercion", function(assert) {
			for (const vValue of [undefined, null, false, 0, {}, []]) {
				assert.throws(() => AnnotationChangeUtils.validateValue(vValue, "", {
					type: AnnotationTypes.StringType
				}), /String annotation values must be strings/, "then a non-string value is rejected");
			}
		});

		QUnit.test("Applies binding, configured empty-text and custom validators", function(assert) {
			const oBundle = Lib.getResourceBundleFor("sap.ui.rta");
			assert.throws(() => AnnotationChangeUtils.validateValue("{Property}", "Old", {
				type: AnnotationTypes.StringType
			}), new Error(oBundle.getText("RENAME_BINDING_ERROR_TEXT")), "then binding text is rejected");
			assert.throws(() => AnnotationChangeUtils.validateValue(" ", "Old", {
				type: AnnotationTypes.StringType, validators: ["noEmptyText"]
			}), new Error(oBundle.getText("RENAME_EMPTY_ERROR_TEXT")), "then configured empty-text validation is applied");
			assert.throws(() => AnnotationChangeUtils.validateValue("Too long", "Old", {
				type: AnnotationTypes.StringType,
				validators: [{ validatorFunction: () => false, errorMessage: "Custom validation failed" }]
			}), /Custom validation failed/, "then the custom validation error is propagated");
		});

		QUnit.test("Accepts boolean values and rejects other types", function(assert) {
			[true, false].forEach((bValue) => {
				assert.strictEqual(AnnotationChangeUtils.validateValue(bValue, undefined, {
					type: AnnotationTypes.BooleanType
				}), bValue, "then the boolean value is preserved");
			});
			["false", 0, null, undefined].forEach((vValue) => {
				assert.throws(() => AnnotationChangeUtils.validateValue(vValue, undefined, {
					type: AnnotationTypes.BooleanType
				}), /Boolean annotation values must be booleans/, "then a non-boolean value is rejected");
			});
		});

		QUnit.test("Matches value-list keys deeply without coercion and preserves falsy values", function(assert) {
			const oObjectKey = { EnumMember: "UI.TextArrangement/TextOnly" };
			const mInfo = {
				type: AnnotationTypes.ValueListType,
				possibleValues: [{ key: "A" }, { key: 0 }, { key: false }, { key: "" }, { key: { ...oObjectKey } }]
			};
			["A", 0, false, "", oObjectKey].forEach((vValue) => {
				assert.strictEqual(AnnotationChangeUtils.validateValue(vValue, undefined, mInfo), vValue,
					"then an offered value is returned unchanged");
			});
			["0", "false", "B", { EnumMember: "Other" }].forEach((vValue) => {
				assert.throws(() => AnnotationChangeUtils.validateValue(vValue, undefined, mInfo),
					/The annotation value is not one of the allowed values/, "then an unoffered value is rejected");
			});
		});

		QUnit.test("Rejects missing, inherited and undefined value-list keys", function(assert) {
			const aCases = [
				{ value: "A" },
				{ value: "A", possibleValues: [{}] },
				{ value: "A", possibleValues: [Object.create({ key: "A" })] },
				{ value: undefined, possibleValues: [{ key: undefined }] }
			];
			for (const oCase of aCases) {
				assert.throws(() => AnnotationChangeUtils.validateValue(oCase.value, undefined, {
					type: AnnotationTypes.ValueListType, possibleValues: oCase.possibleValues
				}), /The annotation value is not one of the allowed values/, "then no valid offered key exists");
			}
		});

		QUnit.test("Rejects unsupported annotation types", function(assert) {
			assert.throws(() => AnnotationChangeUtils.validateValue(1, undefined, { type: "Integer" }),
				/Unsupported annotation value type/, "then unsupported types are rejected");
		});
	});

	QUnit.module("AnnotationChangeUtils.validateChanges", function() {
		QUnit.test("Requires an array and accepts an empty request without validation information", function(assert) {
			for (const vChanges of [undefined, null, {}, "changes"]) {
				assert.throws(() => AnnotationChangeUtils.validateChanges(vChanges), /Annotation changes must be an array/,
					"then a non-array request is rejected");
			}
			assert.deepEqual(AnnotationChangeUtils.validateChanges([]), [], "then no validation information is needed for no edits");
		});

		QUnit.test("Rejects malformed edits, including inherited required fields", function(assert) {
			const aMalformedChanges = [
				null,
				[],
				{ annotationPath: "First" },
				{ value: "New" },
				{ annotationPath: 0, value: "New" },
				{ annotationPath: "First", value: "New", extra: true },
				Object.assign(Object.create({ annotationPath: "First" }), { value: "New" }),
				Object.assign(Object.create({ value: "New" }), { annotationPath: "First" })
			];
			for (const oChange of aMalformedChanges) {
				assert.throws(() => AnnotationChangeUtils.validateChanges([oChange], {}),
					/Each annotation change must contain only an annotationPath and value/, "then the malformed edit is rejected");
			}
		});

		QUnit.test("Rejects unknown and empty targets, including when properties are omitted", function(assert) {
			const aCases = [
				{ path: "Missing", properties: [{ annotationPath: "First" }] },
				{ path: "", properties: [{ annotationPath: "" }] },
				{ path: "First" }
			];
			for (const oCase of aCases) {
				assert.throws(() => AnnotationChangeUtils.validateChanges([{ annotationPath: oCase.path, value: "New" }], {
					properties: oCase.properties
				}), /The annotation target is not editable for this action/, "then an uneditable target is rejected");
			}
		});

		QUnit.test("Rejects duplicate targets", function(assert) {
			assert.throws(() => AnnotationChangeUtils.validateChanges([
				{ annotationPath: "First", value: "New" },
				{ annotationPath: "First", value: "Other" }
			], {
				type: AnnotationTypes.StringType, properties: [{ annotationPath: "First", currentValue: "Old" }]
			}), /An annotation target must not be changed more than once in a request/, "then duplicate edits are rejected");
		});

		QUnit.test("Normalizes edits in order without mutating requests or delegate properties", function(assert) {
			const aChanges = Object.freeze([
				Object.freeze({ annotationPath: "Second", value: "  New second  " }),
				Object.freeze({ annotationPath: "First", value: "  New first  " })
			]);
			const aProperties = Object.freeze([
				Object.freeze({ annotationPath: "First", currentValue: "Old first" }),
				Object.freeze({ annotationPath: "Second", currentValue: "Old second" })
			]);
			const aResult = AnnotationChangeUtils.validateChanges(aChanges, {
				type: AnnotationTypes.StringType, properties: aProperties
			});
			assert.deepEqual(aResult, [
				{ annotationPath: "Second", value: "New second" },
				{ annotationPath: "First", value: "New first" }
			], "then normalized edits preserve the request order");
			assert.notStrictEqual(aResult, aChanges, "then a new array is returned");
			assert.notStrictEqual(aResult[0], aChanges[0], "then a new edit object is returned");
			assert.strictEqual(aChanges[0].value, "  New second  ", "then the requested value is unchanged");
			assert.strictEqual(aProperties[0].currentValue, "Old first", "then the delegate value is unchanged");
		});

		QUnit.test("Uses originalValue when present, otherwise currentValue, for validation", function(assert) {
			const aOldValues = [];
			AnnotationChangeUtils.validateChanges([
				{ annotationPath: "First", value: "New first" },
				{ annotationPath: "Second", value: "New second" },
				{ annotationPath: "Third", value: "New third" }
			], {
				type: AnnotationTypes.StringType,
				properties: [
					{ annotationPath: "First", originalValue: "Original", currentValue: "Current" },
					{ annotationPath: "Second", currentValue: "Current" },
					{ annotationPath: "Third", originalValue: "", currentValue: "Current" }
				],
				validators: [{ validatorFunction(sNewValue, sOldValue) {
					aOldValues.push(sOldValue);
					return true;
				} }]
			});
			assert.deepEqual(aOldValues, ["Original", "Current", "\xa0"], "then original values, including empty text, take precedence");
		});

		QUnit.test("Propagates validation errors from later edits without mutating earlier edits", function(assert) {
			const aChanges = [
				{ annotationPath: "First", value: "  New  " },
				{ annotationPath: "Second", value: false }
			];
			assert.throws(() => AnnotationChangeUtils.validateChanges(aChanges, {
				type: AnnotationTypes.StringType,
				properties: [{ annotationPath: "First" }, { annotationPath: "Second" }]
			}), /String annotation values must be strings/, "then a later value validation error rejects the request");
			assert.strictEqual(aChanges[0].value, "  New  ", "then the earlier edit has not been normalized in place");
		});
	});
});
