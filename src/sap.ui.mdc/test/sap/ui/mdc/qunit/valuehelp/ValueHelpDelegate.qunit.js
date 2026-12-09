/* global QUnit */
/*eslint max-nested-callbacks: [2, 5]*/

sap.ui.define([
	"sap/ui/mdc/ValueHelpDelegate",
	"sap/ui/mdc/enums/FieldDisplay",
	"sap/ui/mdc/condition/Condition",
	"sap/ui/mdc/enums/ConditionValidated",
	"sap/ui/mdc/enums/OperatorName"
], function (
		ValueHelpDelegate,
		FieldDisplay,
		Condition,
		ConditionValidated,
		OperatorName
	) {
	"use strict";

	let sDisplay;

	const oFakeValueHelp = {
		getDisplay: () => sDisplay
	};

	QUnit.module("API", {beforeEach: function () {
		sDisplay = FieldDisplay.Value;
	}});

	QUnit.test("compareConditions", function(assert) {

		let oConditionA, oConditionB;

		oConditionA = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.Validated);
		oConditionB = Condition.createCondition(OperatorName.Contains, [1], undefined, undefined, ConditionValidated.Validated);
		assert.notOk(ValueHelpDelegate.compareConditions(oFakeValueHelp, oConditionA, oConditionB), "Failure with mismatching operators on validated conditions");

		oConditionA = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.NotValidated);
		oConditionB = Condition.createCondition(OperatorName.Contains, [1], undefined, undefined, ConditionValidated.NotValidated);
		assert.notOk(ValueHelpDelegate.compareConditions(oFakeValueHelp, oConditionA, oConditionB), "Failure with mismatching operators on non-validated conditions");

		oConditionA = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.Validated);
		oConditionB = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.Validated, {payload: true});
		assert.ok(ValueHelpDelegate.compareConditions(oFakeValueHelp, oConditionA, oConditionB), "Success with matching operators, but mismatching payloads on validated conditions");

		oConditionA = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.NotValidated);
		oConditionB = Condition.createCondition(OperatorName.EQ, [1], undefined, undefined, ConditionValidated.NotValidated, {payload: true});
		assert.notOk(ValueHelpDelegate.compareConditions(oFakeValueHelp, oConditionA, oConditionB), "Failure with matching operators, but mismatching payloads on non-validated conditions");
	});

});
