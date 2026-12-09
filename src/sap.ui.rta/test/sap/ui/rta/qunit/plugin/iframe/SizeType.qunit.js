/* global QUnit */

sap.ui.define([
	"sap/ui/model/ValidateException",
	"sap/ui/rta/plugin/iframe/SizeType"
], function(
	ValidateException,
	SizeType
) {
	"use strict";

	QUnit.module("Given the type of the iframe size", {
		beforeEach() {
			this.oType = new SizeType();
		}
	}, function() {
		for (const nSize of [1, 1.5, 35, 1000]) {
			QUnit.test(`when ${nSize} is validated`, function(assert) {
				this.oType.validateValue(nSize);
				assert.ok(true, "then a size of at least 1 is accepted");
			});
		}

		for (const nSize of [0, 0.5, -1]) {
			QUnit.test(`when ${nSize} is validated`, function(assert) {
				assert.throws(
					() => this.oType.validateValue(nSize),
					ValidateException,
					"then a size below 1 is rejected"
				);
			});
		}

		QUnit.test("when an input of the user is parsed", function(assert) {
			assert.strictEqual(this.oType.parseValue("20.5", "string"), 20.5, "then it is parsed to a number");
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
