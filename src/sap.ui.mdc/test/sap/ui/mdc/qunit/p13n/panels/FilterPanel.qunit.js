/* global QUnit, sinon */
sap.ui.define([
	"sap/ui/mdc/p13n/panels/FilterPanel",
	"sap/ui/mdc/FilterField",
	"sap/ui/mdc/filterbar/p13n/FilterGroupLayout",
	"sap/ui/qunit/utils/nextUIUpdate"
], function(FilterPanel, FilterField, FilterGroupLayout, nextUIUpdate) {
	"use strict";

	const getTestData = function() {
		return [
			{ active: false, key: "key1", name: "key1", label: "Field 1" },
			{ active: false, key: "key2", name: "key2", label: "Field 2" }
		];
	};

	QUnit.module("sap.ui.mdc.p13n.panels.FilterPanel - focus keeper", {
		beforeEach: async function() {
			this.mFields = {};
			this.oFilterPanel = new FilterPanel({
				itemFactory: function(oP13nItem) {
					let oFilterField = this.mFields[oP13nItem.name];
					if (!oFilterField) {
						oFilterField = new FilterField("FF_" + oP13nItem.name);
						if (!oFilterField.getConditions) {
							oFilterField.getConditions = function() { return []; };
						}
						this.mFields[oP13nItem.name] = oFilterField;
					}
					const oFilterGroupLayout = new FilterGroupLayout();
					oFilterGroupLayout.setFilterField(oFilterField);
					return oFilterGroupLayout;
				}.bind(this)
			});
			this.oFilterPanel.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach: function() {
			Object.keys(this.mFields).forEach((sKey) => {
				if (!this.mFields[sKey].bIsDestroyed) {
					this.mFields[sKey].destroy();
				}
			});
			this.oFilterPanel.destroy();
			this.oFilterPanel = null;
		}
	});

	QUnit.test("subclass instantiation", function(assert) {
		assert.ok(this.oFilterPanel.isA("sap.ui.mdc.p13n.panels.FilterPanel"), "MDC FilterPanel is created");
		assert.ok(this.oFilterPanel.isA("sap.m.p13n.FilterPanel"), "extends sap.m.p13n.FilterPanel");
	});

	QUnit.test("focus keeper is attached once per FilterField", function(assert) {
		const aTestData = getTestData();
		aTestData[0].active = true;
		this.oFilterPanel.setP13nData(aTestData);

		const oField = this.mFields["key1"];
		assert.ok(oField._bFocusKeeperAttached, "focus keeper attached to the FilterField");

		const iDelegates = oField.aDelegates.length;
		// a second factory call for the same field must not attach the keeper again
		this.oFilterPanel._createFactoryControl({ name: "key1" });
		assert.equal(oField.aDelegates.length, iDelegates, "no duplicate delegate on the same FilterField");
	});

	QUnit.test("focus is restored to the field on change (value committed)", function(assert) {
		const done = assert.async();
		const aTestData = getTestData();
		aTestData[0].active = true;
		this.oFilterPanel.setP13nData(aTestData);

		const oField = this.mFields["key1"];
		const oFocusSpy = sinon.spy(oField, "focus");

		// focus has left the field's DOM (value-help/popover closed or re-render moved it away)
		sinon.stub(oField, "getDomRef").returns(document.createElement("div"));
		oField.fireChange({ conditions: [] });

		setTimeout(() => {
			assert.ok(oFocusSpy.called, "focus() re-asserted after a committed change");
			oFocusSpy.restore();
			done();
		}, 50);
	});

	QUnit.test("focus is NOT stolen back when focus already returned to the field", function(assert) {
		const done = assert.async();
		const aTestData = getTestData();
		aTestData[0].active = true;
		this.oFilterPanel.setP13nData(aTestData);

		const oField = this.mFields["key1"];
		const oDomRef = document.createElement("div");
		const oChild = document.createElement("input");
		oDomRef.appendChild(oChild);
		document.body.appendChild(oDomRef);
		oChild.focus();

		const oFocusSpy = sinon.spy(oField, "focus");
		sinon.stub(oField, "getDomRef").returns(oDomRef);
		oField.fireChange({ conditions: [] });

		setTimeout(() => {
			assert.notOk(oFocusSpy.called, "focus() not called when focus already inside the field");
			oFocusSpy.restore();
			oDomRef.remove();
			done();
		}, 50);
	});

	QUnit.test("re-render does NOT restore focus when the field did not have focus", function(assert) {
		const done = assert.async();
		const aTestData = getTestData();
		aTestData[0].active = true;
		this.oFilterPanel.setP13nData(aTestData);

		const oField = this.mFields["key1"];
		const oFocusSpy = sinon.spy(oField, "focus");

		// simulate a re-render while focus is elsewhere
		oField._bHadFocus = false;
		oField.invalidate();
		setTimeout(() => {
			assert.notOk(oFocusSpy.called, "focus() not called on a re-render while focus was elsewhere");
			oFocusSpy.restore();
			done();
		}, 50);
	});
});
