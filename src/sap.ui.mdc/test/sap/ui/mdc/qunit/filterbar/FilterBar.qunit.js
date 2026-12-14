/* global QUnit, sinon*/
/*eslint max-nested-callbacks: [2, 5]*/

sap.ui.define([
	"./UnitTestMetadataDelegate",
	"sap/base/i18n/Localization",
	'sap/ui/qunit/QUnitUtils',
	"sap/ui/qunit/utils/createAndAppendDiv",
	"sap/ui/mdc/FilterBar",
	"sap/ui/mdc/filterbar/FilterBarBase",
	"sap/ui/mdc/condition/Condition",
	"sap/ui/mdc/FilterField",
	'sap/ui/model/json/JSONModel',
	"sap/m/p13n/FlexUtil",
	"sap/ui/mdc/odata/TypeMap",
	"sap/ui/mdc/util/FilterUtil",
	'sap/base/util/merge',
	"sap/ui/core/library",
	"sap/ui/qunit/utils/nextUIUpdate",
	"test-resources/sap/m/qunit/p13n/TestModificationHandler",
	"sap/ui/mdc/enums/ConditionValidated",
	"sap/ui/mdc/enums/OperatorName",
	"sap/ui/core/Lib",
	"sap/ui/core/Messaging",
	"sap/ui/core/message/MessageType",
	"sap/ui/mdc/filterbar/PropertyInfoValidator",
	"sap/base/Log",
	"sap/ui/model/odata/type/String" // to be sure that type is loaded for TypeMap
], function(
	FBTestDelegate,
	Localization,
	QUnitUtils,
	createAndAppendDiv,
	FilterBar,
	FilterBarBase,
	Condition,
	FilterField,
	JSONModel,
	FlexUtil,
	ODataTypeMap,
	FilterUtil,
	merge,
	CoreLibrary,
	nextUIUpdate,
	TestModificationHandler,
	ConditionValidated,
	OperatorName,
	Library,
	Messaging,
	MessageType,
	PropertyInfoValidator,
	Log,
	StringType
) {
	"use strict";

	// prepare DOM
	createAndAppendDiv("qunit-fixture-visible");

	let oFilterBar;
	const HasPopup = CoreLibrary.aria.HasPopup;

	const oRB = Library.getResourceBundleFor("sap.ui.mdc");

	QUnit.module("FilterBar", {
		beforeEach: function() {
			oFilterBar = new FilterBar("FB1", {
				delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } }
			});

			if (FlexUtil.handleChanges.restore) {
				FlexUtil.handleChanges.restore();
			}
		},
		afterEach: function() {
			oFilterBar.destroy();
			oFilterBar = undefined;
		}
	});

	QUnit.test("instanciable", function(assert) {
		assert.ok(oFilterBar);
	});

	QUnit.test("getEngineControllers", function(assert) {
		const mControllers = oFilterBar.getEngineControllers();
		assert.ok(mControllers["Filter"], "Filter controller is returned");
		assert.ok(mControllers["Filter"].isA("sap.m.p13n.FilterController"), "Filter controller is a FilterController");
		assert.ok(mControllers["PropertyInfo"], "PropertyInfo controller is returned");
		assert.ok(mControllers["PropertyInfo"].isA("sap.ui.mdc.p13n.subcontroller.DynamicPropertiesController"),
			"PropertyInfo controller is a DynamicPropertiesController");
		assert.deepEqual(mControllers["PropertyInfo"].aAllowedPropertyAttributes, ["isActive", "label", "tooltip"],
			"allowedPropertyAttributes are correct");
	});

	QUnit.test("inner layout exists on initialization", function(assert) {
		const done = assert.async();
		assert.ok(oFilterBar);

		oFilterBar.initialized().then(function() {
			assert.ok(!!oFilterBar.getAggregation("layout"));
			done();
		});
	});

	QUnit.test("getConditionModelName ", function(assert) {
		assert.equal(oFilterBar.getConditionModelName(), FilterBarBase.CONDITION_MODEL_NAME);
	});

	QUnit.test("get GO button", function(assert) {
		const oButton = oFilterBar._btnSearch;
		assert.ok(oButton);
		assert.ok(oButton.getVisible());

		oFilterBar.setShowGoButton(false);
		assert.ok(!oButton.getVisible());

		oFilterBar.setShowGoButton(true);
		assert.ok(oButton.getVisible());

		oFilterBar.setLiveMode(true);

		if (oFilterBar._isPhone()) {
			assert.ok(oButton.getVisible());
		} else {
			assert.ok(!oButton.getVisible());
		}
	});

	QUnit.test("get ADAPT button", function(assert) {
		const oButton = oFilterBar._btnAdapt;
		assert.ok(oButton);
		assert.ok(!oButton.getVisible());
		assert.equal(oButton.getAriaHasPopup(), HasPopup.None, "button has correct ariaHasPopup value");

		oFilterBar.setP13nMode(["Value"]);
		assert.ok(!oButton.getVisible());

		oFilterBar.setP13nMode(["Item"]);
		assert.ok(oButton.getVisible());

		oFilterBar.setP13nMode(["Item", "Value"]);
		assert.ok(oButton.getVisible());

		oFilterBar.setShowAdaptFiltersButton(false);
		assert.ok(!oButton.getVisible());
	});

	QUnit.test("modifiable Adapt Filters button", function(assert) {
		const sText = "All Filters";

		const oCustomFilterBar = new FilterBar("FB2", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			adaptFiltersText: sText,
			adaptFiltersTextNonZero: `${sText} (\\{0\\})`,
			p13nMode: ["Item", "Value"]
		});

		return oCustomFilterBar.initializedWithMetadata().then(function() {
			sinon.stub(oCustomFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);

			const oButton = oCustomFilterBar._btnAdapt;
			assert.ok(oButton, "Adapt Filters Button exists");
			assert.ok(oButton.getVisible(), "Button is visible");
			assert.equal(oButton.getText(), sText, "Text is correct");

			// Simulate "filter" event by stubbing handleAssignedFilterNames call
			const fnStub = sinon.stub(oCustomFilterBar, "getAssignedFilterNames");
			fnStub.returns(["Test1"]);
			oCustomFilterBar._handleAssignedFilterNames(false);

			assert.equal(oButton.getText(), `${sText} (1)`, "Text is correct");

			oCustomFilterBar.destroy();
			fnStub.restore();
		});
	});

	QUnit.test("Adapt Filters button text is set to default when neither adaptFiltersText or adaptFiltersTextNonZero are set", function(assert) {
		const sText = oRB.getText("filterbar.ADAPT");
		const sTextNonZero = oRB.getText("filterbar.ADAPT_NONZERO", [1]);

		const oCustomFilterBar = new FilterBar("FB2", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			p13nMode: ["Item", "Value"]
		});

		return oCustomFilterBar.initializedWithMetadata().then(function() {
			sinon.stub(oCustomFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);

			const oButton = oCustomFilterBar._btnAdapt;
			assert.ok(oButton, "Adapt Filters Button exists");
			assert.ok(oButton.getVisible(), "Button is visible");
			assert.equal(oButton.getText(), sText, "Text is correct");

			// Simulate "filter" event by stubbing handleAssignedFilterNames call
			const fnStub = sinon.stub(oCustomFilterBar, "getAssignedFilterNames");
			fnStub.returns(["Test1"]);
			oCustomFilterBar._handleAssignedFilterNames(false);

			assert.equal(oButton.getText(), sTextNonZero, "Text is correct");

			oCustomFilterBar.destroy();
			fnStub.restore();
		});
	});

	QUnit.test("Adapt Filters button text is set to default when only adaptFiltersText property is set", function(assert) {
		const sText = oRB.getText("filterbar.ADAPT");
		const sTextNonZero = oRB.getText("filterbar.ADAPT_NONZERO", [1]);

		const oCustomFilterBar = new FilterBar("FB2", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			adaptFiltersText: "All Filters",
			p13nMode: ["Item", "Value"]
		});

		return oCustomFilterBar.initializedWithMetadata().then(function() {
			sinon.stub(oCustomFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);

			const oButton = oCustomFilterBar._btnAdapt;
			assert.ok(oButton, "Adapt Filters Button exists");
			assert.ok(oButton.getVisible(), "Button is visible");
			assert.equal(oButton.getText(), sText, "Text is correct");

			// Simulate "filter" event by stubbing handleAssignedFilterNames call
			const fnStub = sinon.stub(oCustomFilterBar, "getAssignedFilterNames");
			fnStub.returns(["Test1"]);
			oCustomFilterBar._handleAssignedFilterNames(false);

			assert.equal(oButton.getText(), sTextNonZero, "Text is correct");

			oCustomFilterBar.destroy();
			fnStub.restore();
		});
	});

	QUnit.test("Adapt Filters button text is set to default when only adaptFiltersTextNonZero property is set", function(assert) {
		const sText = oRB.getText("filterbar.ADAPT");
		const sTextNonZero = oRB.getText("filterbar.ADAPT_NONZERO", [1]);

		const oCustomFilterBar = new FilterBar("FB2", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			adaptFiltersTextNonZero: "All Filters",
			p13nMode: ["Item", "Value"]
		});

		return oCustomFilterBar.initializedWithMetadata().then(function() {
			sinon.stub(oCustomFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);

			const oButton = oCustomFilterBar._btnAdapt;
			assert.ok(oButton, "Adapt Filters Button exists");
			assert.ok(oButton.getVisible(), "Button is visible");
			assert.equal(oButton.getText(), sText, "Text is correct");

			// Simulate "filter" event by stubbing handleAssignedFilterNames call
			const fnStub = sinon.stub(oCustomFilterBar, "getAssignedFilterNames");
			fnStub.returns(["Test1"]);
			oCustomFilterBar._handleAssignedFilterNames(false);

			assert.equal(oButton.getText(), sTextNonZero, "Text is correct");

			oCustomFilterBar.destroy();
			fnStub.restore();
		});
	});

	QUnit.test("check liveMode property", function(assert) {
		const oButton = oFilterBar._btnSearch;
		assert.ok(oButton);

		assert.ok(!oFilterBar.getLiveMode());
		assert.ok(oButton.getVisible());

		oFilterBar.setLiveMode(true);
		assert.ok(oFilterBar.getLiveMode());
		if (oFilterBar._isPhone()) {
			assert.ok(oButton.getVisible());
		} else {
			assert.ok(!oButton.getVisible());
		}
	});


	QUnit.test("check Clear button visibility", function(assert) {
		const oButton = oFilterBar._btnClear;
		assert.ok(oButton);
		assert.ok(!oButton.getVisible(), "Clear by default not visible");

		oFilterBar.setShowClearButton(true);
		assert.ok(oButton.getVisible(), "Clear is now visible");
	});

	QUnit.test("check Clear delegate call", async function(assert) {
		const oButton = oFilterBar._btnClear;
		sinon.spy(oFilterBar, "onClear");

		await oFilterBar.initControlDelegate().then(function(oDelegate) {
			sinon.stub(oDelegate, "clearFilters").callsFake(function() {
				assert.ok(oFilterBar.onClear.called, "onClear called");
				assert.ok(true, "'clearFilters' on delegate called");
				assert.ok(oButton.getBusy(), "Clear Button is Busy");
				return Promise.resolve();
			});
		});

		oFilterBar.placeAt("qunit-fixture-visible");

		oFilterBar.setShowClearButton(true);
		await nextUIUpdate();

		assert.ok(oButton, "clear button available");
		const oTarget = oButton.getFocusDomRef();
		assert.ok(oTarget, "clear button dom-ref available");
		QUnitUtils.triggerTouchEvent("tap", oTarget, {
			srcControl: null
		});
		QUnitUtils.triggerTouchEvent("tap", oTarget, { // check not executed twice
			srcControl: null
		});

		await new Promise((resolve) => {setTimeout(resolve,0);}); // as busty is reset after promise was fullfilled
		const oDelegate = oFilterBar.getControlDelegate();
		assert.ok(oFilterBar.onClear.calledTwice, "onClear called twice");
		assert.ok(oDelegate.clearFilters.calledOnce, "clearFilters only called once.");
		assert.notOk(oButton.getBusy(), "Clear Button is not Busy");

		oDelegate.clearFilters.restore();
	});

	QUnit.test("check p13nMode property", function(assert) {

		assert.ok(!oFilterBar.getP13nMode());
		assert.ok(!oFilterBar._getP13nModeItem());

		oFilterBar.setP13nMode(["Item", "Value"]);
		assert.ok(oFilterBar.getP13nMode());
		assert.ok(oFilterBar._getP13nModeItem());

		oFilterBar.setP13nMode(["Item"]);
		assert.ok(oFilterBar._getP13nModeItem());
	});

	QUnit.test("add Filter", function(assert) {
		const oFilterField = new FilterField("FF", { conditions: "{cm>/conditions/filter}" });

		assert.equal(oFilterBar.getFilterItems().length, 0);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 0);

		oFilterBar.addFilterItem(oFilterField);
		assert.equal(oFilterBar.getFilterItems().length, 1);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 1);

		oFilterField.destroy();
	});

	QUnit.test("remove Filter", function(assert) {
		const oFilterField = new FilterField("FF");
		oFilterBar.addFilterItem(oFilterField);

		assert.equal(oFilterBar.getFilterItems().length, 1);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 1);

		oFilterBar.removeFilterItem(oFilterField);

		assert.equal(oFilterBar.getFilterItems().length, 0);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 0);

		oFilterField.destroy();
	});

	QUnit.test("check condition model", function(assert) {
		sinon.stub(oFilterBar, "awaitPropertyHelper").returns(Promise.resolve());
		sinon.spy(oFilterBar, "_applyInitialFilterConditions");

		const oModel = oFilterBar.getModel("$filters");
		assert.ok(oModel);
		assert.ok(oModel.isA("sap.ui.mdc.condition.ConditionModel"));

		return oFilterBar.initialized().then(function() {
			assert.ok(oFilterBar._applyInitialFilterConditions.called);
		});
	});

	QUnit.test("check condition model with prefilled conditions", function(assert) {

		const oFB = new FilterBar("FB2", {
			delegate: {
				name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate"
			},
			filterConditions: {
				"key1": [{
					operator: OperatorName.EQ,
					values: ["test"]
				}]
			}
		});

		sinon.stub(oFB, "_getPropertyByName").returns({ key: "fieldPath1", typeConfig: ODataTypeMap.getTypeConfig("sap.ui.model.type.String") });
		sinon.spy(oFB, "_applyInitialFilterConditions");
		sinon.stub(oFB, "awaitPropertyHelper").returns(Promise.resolve());

		return oFB.initialized().then(function() {

			const oModel = oFilterBar.getModel("$filters");
			assert.ok(oModel);
			assert.ok(oModel.isA("sap.ui.mdc.condition.ConditionModel"));

			assert.ok(oFB._applyInitialFilterConditions.called);
			oFB._getPropertyByName.restore();
			oFB.destroy();
		});
	});

	QUnit.test("check api setFocusOnFirstErroneousField", async function(assert) {
		const oFilterField0 = new FilterField("ff0", { propertyKey: "filter0", conditions: "{$filters>/conditions/filter0}" });
		const oFilterField1 = new FilterField("ff1", { propertyKey: "filter1", conditions: "{$filters>/conditions/filter1}" });
		const oFilterField2 = new FilterField("ff2", { propertyKey: "filter2", conditions: "{$filters>/conditions/filter2}" });

		oFilterBar.addFilterItem(oFilterField0);
		oFilterBar.addFilterItem(oFilterField1);
		oFilterBar.addFilterItem(oFilterField2);

		let oFilterField = oFilterBar.setFocusOnFirstErroneousField();
		assert.ok(!oFilterField);

		oFilterBar.addMessage(oFilterField1.getPropertyKey(), "", MessageType.Error);
		await new Promise((resolve) => {setTimeout(resolve, 0);});
		oFilterField = oFilterBar.setFocusOnFirstErroneousField();
		assert.ok(oFilterField === oFilterField1);

		oFilterBar.addMessage(oFilterField0.getPropertyKey(), "", MessageType.Error);
		await new Promise((resolve) => {setTimeout(resolve, 0);});
		oFilterField = oFilterBar.setFocusOnFirstErroneousField();
		assert.ok(oFilterField === oFilterField0);

		oFilterBar.removeMessages(oFilterField0.getPropertyKey());
		oFilterBar.removeMessages(oFilterField1.getPropertyKey());
		await new Promise((resolve) => {setTimeout(resolve, 0);});
		oFilterField = oFilterBar.setFocusOnFirstErroneousField();
		assert.ok(!oFilterField);

		oFilterBar.destroyFilterItems();
	});

	QUnit.test("rendering", async (assert) => {
		const oFilterField = new FilterField("FF", { conditions: "{cm>/conditions/filter}" });

		oFilterBar.addFilterItem(oFilterField);
		oFilterBar.placeAt("qunit-fixture-visible");
		await nextUIUpdate();
		const oLayout = oFilterBar.getAggregation("layout");
		assert.ok(oLayout.isA("sap.ui.mdc.filterbar.FilterContainer"), "FilterContainer used");
		const oRenderedLayout = oLayout.getAggregation("_layout");
		assert.ok(oRenderedLayout.isA("sap.ui.mdc.filterbar.FilterBarBaseLayout"), "FilterBarBaseLayout used");
		let oItem = oLayout.getFilterFields()[0];
		assert.ok(oItem.isA("sap.ui.mdc.filterbar.aligned.FilterItemLayout"), "FilterItemLayout used");
		let oItemDomRef = oItem.getDomRef();
		assert.ok(oItemDomRef?.classList.contains("sapUiMdcFilterBarLayoutItem"), "Dom node has class sapUiMdcFilterBarLayoutItem");

		oFilterBar.removeFilterItem(oFilterField); // remove item and create new -> like in Flex-change
		oFilterBar.addFilterItem(oFilterField);
		oItem = oLayout.getFilterFields()[0];
		oItem.invalidate();
		await nextUIUpdate();
		oItemDomRef = oItem.getDomRef();
		assert.ok(oItemDomRef?.classList.contains("sapUiMdcFilterBarLayoutItem"), "Dom node has class sapUiMdcFilterBarLayoutItem");
	});

	QUnit.module("FilterBar adaptation", {
		beforeEach: function() {
			return this.createTestObjects();
		},
		afterEach: function() {
			this.destroyTestObjects();
		},
		createTestObjects: function(aPropertyInfo) {
			if (!aPropertyInfo) {
				aPropertyInfo = [];
			}

			oFilterBar = new FilterBar("FB1", {
				delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } }
			});

			if (FlexUtil.handleChanges.restore) {
				FlexUtil.handleChanges.restore();
			}
		},
		destroyTestObjects: function() {
			oFilterBar.destroy();
		}
	});


	QUnit.test("check _handleConditionModelPropertyChange", function(assert) {
		const oCM = oFilterBar.getModel("$filters");

		let fResolve;
		const oPromise = new Promise(function(resolve) {
			fResolve = resolve;
		});

		oCM.detachPropertyChange(oFilterBar._handleConditionModelPropertyChange, oFilterBar);
		sinon.spy(oFilterBar, "_handleConditionModelPropertyChange");
		oCM.attachPropertyChange(oFilterBar._handleConditionModelPropertyChange, oFilterBar);

		sinon.stub(oFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);
		sinon.stub(oFilterBar, "_addConditionChange").callsFake(function() {
			fResolve();
		});


		oCM.addCondition("fieldPath1", Condition.createCondition(OperatorName.EQ, ["foo"]));

		return oPromise.then(function() {
			assert.ok(oFilterBar._handleConditionModelPropertyChange.called);
		});
	});

	QUnit.test("check getAssignedFiltersText", function(assert) {

		const sLanguage = Localization.getLanguage();
		Localization.setLanguage("EN");

		const oProperty = {
			key: "fieldPath1",
			label: "Field Path",
			dataType: "sap.ui.model.type.String",
			visible: true
		};
		const oProperty2 = {
			key: "fieldPath2",
			label: "Field Path2",
			dataType: "sap.ui.model.type.String",
			visible: true
		};
		const oProperty3 = {
			key: "$search",
			label: "",
			dataType: "sap.ui.model.type.String",
			visible: true
		};
		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty, oProperty2, oProperty3]);
		sinon.stub(oFilterBar, "_getPropertyByName").callsFake(function(sName) {
			return FilterUtil.getPropertyByKey(oFilterBar.getPropertyInfoSet(), sName);
		});
		sinon.stub(oFilterBar, "_addConditionChange");

		const done = assert.async();

		let mText = oFilterBar.getAssignedFiltersText();
		assert.equal(mText.filtersText, "No filters active");
		assert.equal(mText.filtersTextExpanded, "No filters active");


		oFilterBar.initializedWithMetadata().then(function() {

			sinon.stub(oFilterBar, "_stringifyConditions").returns([Condition.createCondition(OperatorName.EQ, ["foo"])]);


			const oCM = oFilterBar._getConditionModel();
			oCM.addCondition("fieldPath1", Condition.createCondition(OperatorName.EQ, ["foo"]));

			oFilterBar.setBasicSearchField(new FilterField("FF", {
				conditions: "{$filters>/conditions/$search}",
				propertyKey: "$search",
				maxConditions: 1,
				delegate: '{name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}'
			}));


			//with one filter not displayed on filterbar
			mText = oFilterBar.getAssignedFiltersText();
			assert.equal(mText.filtersText, "1 filter active: Field Path");
			assert.equal(mText.filtersTextExpanded, "1 filter active (1 hidden)");

			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([oProperty, oProperty2, oProperty3]));

			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty2.key);

			oPromise.then(function(oFilterField) {

				oFilterBar.addFilterItem(oFilterField);

				// with two filters; one is displayed on filter bar, one not
				oCM.addCondition("fieldPath2", Condition.createCondition(OperatorName.EQ, ["foo"]));
				mText = oFilterBar.getAssignedFiltersText();
				assert.equal(mText.filtersText, "2 filters active: Field Path, Field Path2");
				assert.equal(mText.filtersTextExpanded, "2 filters active (1 hidden)");

				//with basic search and two filter displayed on the filter bar
				oCM.addCondition("$search", Condition.createCondition(OperatorName.EQ, ["foo"]));
				mText = oFilterBar.getAssignedFiltersText();
				assert.equal(mText.filtersText, "3 filters active: Search Terms, Field Path, Field Path2");
				assert.equal(mText.filtersTextExpanded, "3 filters active (1 hidden)");


				//with basic search and one filter displayed on the filter bar
				oCM.removeAllConditions("fieldPath1");
				mText = oFilterBar.getAssignedFiltersText();
				assert.equal(mText.filtersText, "2 filters active: Search Terms, Field Path2");
				assert.equal(mText.filtersTextExpanded, "2 filters active");


				//only with basic search
				oCM.removeAllConditions("fieldPath2");
				mText = oFilterBar.getAssignedFiltersText();
				assert.equal(mText.filtersText, "1 filter active: Search Terms");
				assert.equal(mText.filtersTextExpanded, "1 filter active");

				//only with basic search
				oCM.removeAllConditions("$search");
				mText = oFilterBar.getAssignedFiltersText();
				assert.equal(mText.filtersText, "No filters active");
				assert.equal(mText.filtersTextExpanded, "No filters active");


				oFilterBar.getControlDelegate().fetchProperties.restore();

				Localization.setLanguage(sLanguage);
				done();
			});
		});
	});
	QUnit.test("check fetchProperties", function(assert) {
		const done = assert.async();

		oFilterBar._waitForMetadata().then(function() {
			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([{}, {}]));


			oFilterBar.getControlDelegate().fetchProperties(oFilterBar).then(function(aProperties) {
				assert.ok(aProperties);
				assert.equal(aProperties.length, 2);

				oFilterBar.getControlDelegate().fetchProperties.restore();
				done();
			});
		});
	});

	QUnit.test("check delegate", function(assert) {
		const done = assert.async();

		oFilterBar._waitForMetadata().then(function() {
			assert.ok(oFilterBar.getDelegate());
			assert.equal(oFilterBar.getDelegate().name, "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate");
			done();
		});
	});

	QUnit.test("check _getNonHiddenPropertyByName ", function(assert) {
		const oProperty1 = {
			key: "key1",
			label: "Key1",
			dataType: "Edm.String",
			visible: true
		};

		const oProperty2 = {
			key: "key2",
			label: "Key2",
			hiddenFilter: true,
			visible: true
		};

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2]);

		assert.ok(oFilterBar._getNonHiddenPropertyByName("key1"));
		assert.ok(!oFilterBar._getNonHiddenPropertyByName("key2"));

	});

	QUnit.test("check setBasicSearchField", function(assert) {

		const oBasicSearchField = new FilterField("FF", { conditions: "{cm>/conditions/$search}", propertyKey: "$search" });
		oFilterBar.setBasicSearchField(oBasicSearchField);
		assert.equal(oFilterBar.getFilterItems().length, 0);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 1);

		oFilterBar.setBasicSearchField(null);
		assert.equal(oFilterBar.getFilterItems().length, 0);
		assert.equal(oFilterBar.getAggregation("layout").getFilterFields().length, 0);

		oBasicSearchField.destroy();
	});

	QUnit.test("basic search FilterItemLayout label has no labelFor (search keeps its own aria-label)", function(assert) {
		const oBasicSearchField = new FilterField("FF", { conditions: "{cm>/conditions/$search}", propertyKey: "$search" });
		oFilterBar.setBasicSearchField(oBasicSearchField);

		const oLayoutItem = oFilterBar.getAggregation("layout").getFilterFields()[0];
		const oLabel = oLayoutItem.getContent()[0];
		assert.notOk(oLabel.getLabelFor(), "search label is not connected via labelFor");

		const oFilterField = new FilterField("FF2", { label: "Name" });
		oFilterBar.addFilterItem(oFilterField);
		const oRegularLabel = oFilterBar._getFilterItemLayout(oFilterField).getContent()[0];
		assert.equal(oRegularLabel.getLabelFor(), oFilterField.getId(), "regular filter label stays connected via labelFor");

		oFilterField.destroy();
		oBasicSearchField.destroy();
	});

	QUnit.test("check _getFilterItemLayout", function(assert) {
		const oFilterField = new FilterField("FF");
		oFilterBar.addFilterItem(oFilterField);

		const oFilterItemLayout = oFilterBar._getFilterItemLayout(oFilterField);
		assert.ok(oFilterItemLayout);

		oFilterField.destroy();
	});


	QUnit.test("create single valued change", function(assert) {
		const done = assert.async();
		this.destroyTestObjects();

		const aPropertyInfo = [{
			key: "key",
			typeConfig: ODataTypeMap.getTypeConfig("sap.ui.model.type.String"),
			visible: true
		}];

		this.createTestObjects(aPropertyInfo);

		let aResultingChanges = [];

		const fnStoreChanges = function(aChanges) {
			aResultingChanges = aResultingChanges.concat(aChanges);
		};

		sinon.stub(FlexUtil, "handleChanges").callsFake(fnStoreChanges);

		oFilterBar.setP13nMode(["Value"]);

		oFilterBar._waitForMetadata().then(function() {
			sinon.stub(oFilterBar.getPropertyHelper(), "getProperties").returns(aPropertyInfo);
			assert.ok(oFilterBar.getControlDelegate());
			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, "key");

			oPromise.then(function(oFilterField) {

				let iCount = 0;

				const oTestHandler = TestModificationHandler.getInstance();

				oTestHandler.processChanges = function(aChanges) {
					iCount++;
					FlexUtil.handleChanges(aChanges);

					if (iCount == 1) {
						oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["foo"]));
					}

					if (iCount == 2) {
						assert.equal(aResultingChanges.length, 3, "correct amount of changes created");
						assert.ok(FlexUtil.handleChanges.calledTwice);
						done();
					}

					return Promise.resolve(aChanges);
				};

				oFilterBar.getEngine()._setModificationHandler(oFilterBar, oTestHandler);

				oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["a"]));
			});

		});
	});

	QUnit.test("create single valued change with inParameters", function(assert) {
		const done = assert.async();

		const aPropertyInfo = [{
			key: "key",
			maxConditions: 1,
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}, {
			key: "in",
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}];

		this.destroyTestObjects();
		this.createTestObjects(aPropertyInfo);

		sinon.stub(oFilterBar, "_getPropertyByName").callsFake(function(sName) {
			return FilterUtil.getPropertyByKey(aPropertyInfo, sName);
		});

		oFilterBar.setP13nMode(["Value"]);

		oFilterBar._retrieveMetadata().then(function() {
			sinon.stub(oFilterBar.getPropertyHelper(), "getProperties").returns(aPropertyInfo);
			assert.ok(oFilterBar.getControlDelegate());
			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, "key");

			oPromise.then(function(oFilterField) {

				const oTestHandler = TestModificationHandler.getInstance();

				oTestHandler.processChanges = function(aChanges) {
					assert.ok(aChanges);
					assert.equal(aChanges.length, 1); // condition model does not know about filterExpression="Single"...

					assert.equal(aChanges[0].changeSpecificData.changeType, "addCondition");
					assert.ok(aChanges[0].changeSpecificData.content.condition.inParameters);
					assert.ok(aChanges[0].changeSpecificData.content.condition.inParameters["conditions/in"]);
					assert.equal(aChanges[0].changeSpecificData.content.condition.inParameters["conditions/in"], "INTEST");
					done();
					return Promise.resolve(aChanges);
				};

				oFilterBar.getEngine()._setModificationHandler(oFilterBar, oTestHandler);

				oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["a"], { "conditions/in": "INTEST" }));

			});
		});
	});

	QUnit.test("create multi valued change", function(assert) {

		const aPropertyInfo = [{
			key: "key",
			maxConditions: -1,
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}];

		this.destroyTestObjects();
		this.createTestObjects(aPropertyInfo);

		let aResultingChanges = [];
		const fnStoreChanges = function(aChanges) {
			aResultingChanges = aChanges;
		};

		sinon.stub(FlexUtil, "handleChanges").callsFake(fnStoreChanges);
		sinon.stub(oFilterBar, "_getPropertyByName").callsFake(function(sName) {
			return FilterUtil.getPropertyByKey(aPropertyInfo, sName);
		});

		const done = assert.async();

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns(aPropertyInfo);

		oFilterBar.setP13nMode(["Value"]);

		oFilterBar._retrieveMetadata().then(function() {
			sinon.stub(oFilterBar.getPropertyHelper(), "getProperties").returns(aPropertyInfo);

			assert.ok(oFilterBar.getControlDelegate());

			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, "key");

			oPromise.then(function(oFilterField) {

				let iCount = 0;

				const oTestHandler = TestModificationHandler.getInstance();

				oTestHandler.processChanges = function(aChanges) {
					iCount++;
					FlexUtil.handleChanges(aChanges);
					if (iCount === 2) {
						assert.equal(aResultingChanges.length, 2, "correct amount of changes created");

						assert.equal(aChanges[0].changeSpecificData.changeType, "addCondition");
						assert.equal(aChanges[1].changeSpecificData.changeType, "addCondition");


						assert.ok(FlexUtil.handleChanges.calledTwice);
						done();
					}
					return Promise.resolve(aChanges);
				};

				oFilterBar.getEngine()._setModificationHandler(oFilterBar, oTestHandler);

				oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["a"]));
				oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["foo"]));
			});
		});
	});

	QUnit.test("create multi valued change with 'filterConditions'", function(assert) {
		const done = assert.async();

		const aPropertyInfo = [{
			key: "key",
			maxConditions: -11,
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}];

		this.destroyTestObjects();
		this.createTestObjects(aPropertyInfo);

		oFilterBar.setFilterConditions({ key: [{ operator: OperatorName.EQ, values: ["a"] }] });
		oFilterBar.setP13nMode(["Value"]);

		let aResultingChanges = [];
		const fnStoreChanges = function(aChanges) {
			aResultingChanges = aChanges;
		};

		const oCondition1 = Condition.createCondition(OperatorName.EQ, ["a"]);
		const oCondition2 = Condition.createCondition(OperatorName.EQ, ["foo"]);

		sinon.stub(oFilterBar, "_getPropertyByName").callsFake(function(sName) {
			return FilterUtil.getPropertyByKey(aPropertyInfo, sName);
		});
		sinon.stub(FlexUtil, 'handleChanges').callsFake(fnStoreChanges);

		oFilterBar._waitForMetadata().then(function() {
			sinon.stub(oFilterBar.getPropertyHelper(), "getProperties").returns(aPropertyInfo);
			oFilterBar._oInitialFiltersAppliedPromise.then(function() {

				const oTestHandler = TestModificationHandler.getInstance();

				oTestHandler.processChanges = function(aChanges) {

					FlexUtil.handleChanges(aChanges);

					assert.equal(aResultingChanges.length, 1);

					assert.equal(aResultingChanges[0].selectorElement, oFilterBar);
					assert.equal(aResultingChanges[0].changeSpecificData.changeType, "addCondition");
					assert.equal(aResultingChanges[0].changeSpecificData.content.key, "key");
					assert.deepEqual(aResultingChanges[0].changeSpecificData.content.condition, { operator: OperatorName.EQ, values: ["foo"], validated: undefined });
					done();
					return Promise.resolve(aChanges);
				};

				oFilterBar.getEngine()._setModificationHandler(oFilterBar, oTestHandler);

				oFilterBar._getConditionModel().addCondition("key", oCondition1);
				oFilterBar._getConditionModel().addCondition("key", oCondition2);
			});
		});
	});

	QUnit.test("create multi valued change with inParameters", function(assert) {

		const aPropertyInfo = [{
			key: "key",
			maxConditions: -1,
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}, {
			key: "in1",
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}, {
			key: "in2",
			visible: true,
			typeConfig: ODataTypeMap.getTypeConfig("Edm.String")
		}];

		this.destroyTestObjects();
		this.createTestObjects(aPropertyInfo);

		let aResultingChanges = [];
		const fnStoreChanges = function(aChanges) {
			aResultingChanges = aResultingChanges.concat(aChanges);
		};

		const done = assert.async();

		sinon.stub(FlexUtil, 'handleChanges').callsFake(fnStoreChanges);
		sinon.stub(oFilterBar, "_getPropertyByName").callsFake(function(sName) {
			return FilterUtil.getPropertyByKey(aPropertyInfo, sName);
		});

		oFilterBar.setP13nMode(["Value"]);

		oFilterBar._waitForMetadata().then(function() {
			sinon.stub(oFilterBar.getPropertyHelper(), "getProperties").returns(aPropertyInfo);
			assert.ok(oFilterBar.getControlDelegate());
			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, "key");

			oPromise.then(function(oFilterField) {
				oFilterBar.getEngine().createChanges({
					control: oFilterBar,
					suppressAppliance: true,
					key: "Filter",
					state: { "key": [Condition.createCondition(OperatorName.EQ, ["foo"], { "in1": "IN1_TEST", "in2": "IN2_TEST" })] }
				}).then(function(aChanges) {

					assert.equal(aChanges.length, 1);

					assert.ok(aChanges[0].changeSpecificData.content.condition.inParameters);
					assert.equal(Object.keys(aChanges[0].changeSpecificData.content.condition.inParameters).length, 2);
					assert.ok(aChanges[0].changeSpecificData.content.condition.inParameters["in1"]);
					assert.equal(aChanges[0].changeSpecificData.content.condition.inParameters["in1"], "IN1_TEST");
					assert.ok(aChanges[0].changeSpecificData.content.condition.inParameters["in2"]);
					assert.equal(aChanges[0].changeSpecificData.content.condition.inParameters["in2"], "IN2_TEST");

					const oTestHandler = TestModificationHandler.getInstance();

					oTestHandler.processChanges = function(aCallbackChanges) {

						assert.equal(aChanges.length, 1);
						assert.equal(aCallbackChanges.length, 1);

						assert.equal(aCallbackChanges[0].changeSpecificData.changeType, "addCondition");
						assert.ok(!aCallbackChanges[0].changeSpecificData.content.condition.inParameters);
						done();
						return Promise.resolve(aChanges);
					};

					oFilterBar.getEngine()._setModificationHandler(oFilterBar, oTestHandler);

					oFilterBar._getConditionModel().addCondition("key", Condition.createCondition(OperatorName.EQ, ["a"]));
				});
			});
		});
	});


	QUnit.test("check filterItems observer", function(assert) {

		const oProperty1 = {
			key: "key1",
			label: "label 1",
			dataType: "Edm.String",
			constraints: { maxLength: 40 },
			visible: true
		};
		const oProperty2 = {
			key: "key2",
			label: "label 2",
			dataType: "Edm.String",
			constraints: { maxLength: 40 },
			visible: true
		};

		const aPromise = [];

		const done = assert.async();

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2]);
		sinon.spy(oFilterBar, "_applyFilterItemInserted");
		sinon.spy(oFilterBar, "_applyFilterItemRemoved");
		sinon.spy(oFilterBar, "_setFocusOnFilterField");


		oFilterBar._waitForMetadata().then(function() {
			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2]));

			aPromise.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty1.key));
			aPromise.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty2.key));

			Promise.all(aPromise).then(function(aFilterFields) {

				oFilterBar.addFilterItem(aFilterFields[0]);
				oFilterBar.addFilterItem(aFilterFields[1]);

				assert.ok(!oFilterBar._aAddedFilterFields);

				oFilterBar._determineFilterFieldOnFocus();
				assert.ok(!oFilterBar._setFocusOnFilterField.called);

				oFilterBar.removeAggregation("filterItems", aFilterFields[0]);

				assert.ok(oFilterBar._applyFilterItemInserted.calledTwice);
				assert.ok(oFilterBar._applyFilterItemRemoved.calledOnce);

				oFilterBar.getControlDelegate().fetchProperties.restore();
				aFilterFields[0].destroy();

				done();
			});
		});
	});

	QUnit.test("check filterItems observer with simulated adapation filterbar", function(assert) {

		const oProperty1 = {
			key: "key1",
			label: "label 1",
			dataType: "Edm.String",
			constraints: { maxLength: 40 },
			visible: true
		};
		const oProperty2 = {
			key: "key2",
			label: "label 2",
			dataType: "Edm.String",
			constraints: { maxLength: 40 },
			visible: true
		};

		const aPromise = [];

		const done = assert.async();

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2]);
		sinon.spy(oFilterBar, "_applyFilterItemInserted");
		sinon.spy(oFilterBar, "_applyFilterItemRemoved");
		sinon.spy(oFilterBar, "_setFocusOnFilterField");


		oFilterBar._waitForMetadata().then(function() {
			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2]));

			oFilterBar._aAddedFilterFields = [];
			oFilterBar._aRemovedFilterFields = [];

			aPromise.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty1.key));
			aPromise.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty2.key));

			Promise.all(aPromise).then(function(aFilterFields) {

				oFilterBar.addFilterItem(aFilterFields[0]);
				oFilterBar.addFilterItem(aFilterFields[1]);

				assert.ok(oFilterBar._aAddedFilterFields);
				assert.equal(oFilterBar._aAddedFilterFields.length, 2);

				oFilterBar._determineFilterFieldOnFocus();
				assert.ok(oFilterBar._setFocusOnFilterField.calledOnce);
				assert.ok(!oFilterBar._aAddedFilterFields);

				oFilterBar.removeAggregation("filterItems", aFilterFields[0]);

				assert.ok(oFilterBar._applyFilterItemInserted.calledTwice);
				assert.ok(oFilterBar._applyFilterItemRemoved.calledOnce);

				oFilterBar.getControlDelegate().fetchProperties.restore();
				aFilterFields[0].destroy();

				done();
			});
		});
	});

	QUnit.test("check _onModifications (e.g. change appliance)", function(assert) {

		let fResolve;
		const oPromise = new Promise(function(resolve) {
			fResolve = resolve;
		});

		sinon.stub(oFilterBar.getEngine(), "_processChanges").returns(oPromise);
		sinon.stub(oFilterBar, "awaitPropertyHelper").returns(Promise.resolve());

		//--> add a personalization change
		oFilterBar._addConditionChange({
			key1: [
				{ operator: OperatorName.EQ, values: ["Test"] }
			]
		});

		const done = assert.async();
		sinon.spy(oFilterBar, "_reportModelChange");

		oFilterBar.initialized().then(function() {
			fResolve();
			oPromise.then(function() {
				setTimeout(function() { // required for condition model....
					assert.ok(oFilterBar._reportModelChange.calledOnce);
					oFilterBar.getEngine()._processChanges.restore();
					done();
				}, 20);
			});
		});
	});

	QUnit.test("check properties based on filterItems", function(assert) {
		const oProperty1 = {
			key: "key1",
			label: "Key1",
			dataType: "Edm.String",
			constraints: { maxLength: 40 }
		};
		const oProperty2 = {
			key: "key3",
			label: "label",
			dataType: "Edm.String"
		};

		sinon.stub(FBTestDelegate, "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2]));

		const oMyModel = new JSONModel();

		const oFB = new FilterBar("FB2", {
			delegate: {
				name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate",
				payload: {
					modelName: "Model",
					collectionName: "Collection"
				}
			}
		});

		const done = assert.async();

		oFB.setModel(oMyModel, "Model");

		oFB.initializedWithMetadata().then(function() {
			const aProperties = oFB.getPropertyInfoSet();
			assert.ok(aProperties);
			assert.equal(aProperties.length, 2);
			assert.deepEqual(aProperties[0]?.constraints, { maxLength: 40 }, "given Property used"); // to check given properties are used, nor defaluts of test-delegate
			assert.deepEqual(aProperties[1]?.key, "key3", "given Property used");

			oFB.destroy();
			FBTestDelegate.fetchProperties.restore();
			done();
		});
	});

	QUnit.test("check getConditions", function(assert) {

		sinon.stub(oFilterBar, "_applyFilterConditionsChanges");
		sinon.stub(oFilterBar, "_getPropertyByName").returns(true);
		const mCondition = { "fieldPath1": [Condition.createCondition(OperatorName.EQ, ["foo"])] };
		oFilterBar.setP13nMode(["Item", "Value"]);
		oFilterBar.setFilterConditions(mCondition);

		const oConditions = oFilterBar.getConditions();
		assert.ok(oConditions);
		assert.ok(oConditions["fieldPath1"]);
		assert.equal(oConditions["fieldPath1"][0].operator, OperatorName.EQ);
		assert.equal(oConditions["fieldPath1"][0].values[0], "foo");
	});

	QUnit.test("check getCurrentState corresponding to p13nMode", function(assert) {

		oFilterBar.setP13nMode(undefined);
		let oCurrentState = oFilterBar.getCurrentState();
		assert.ok(!oCurrentState.items, "current state should not contain unnecessary attrbiutes");
		assert.ok(oCurrentState, oCurrentState.filter, "current state should react on p13nMode undefined. Value is implicit.");

		oFilterBar.setP13nMode(["Item"]);
		oCurrentState = oFilterBar.getCurrentState();
		assert.ok(oCurrentState.items, "current state should react on p13nMode Item");
		assert.ok(oCurrentState.filter, "current state should contail filter. Value is implicit.");

		oFilterBar.setP13nMode(["Value"]);
		oCurrentState = oFilterBar.getCurrentState();
		assert.ok(oCurrentState.filter, "current state should react on p13nMode Value.Value is implicit.");
		assert.ok(!oCurrentState.items, "current state should not contain unnecessary attrbiutes");

		oFilterBar.setP13nMode(["Item", "Value"]);
		oCurrentState = oFilterBar.getCurrentState();
		assert.ok(oCurrentState.filter, "current state should react on every p13nMode. Value is implicit.");
		assert.ok(oCurrentState.items, "current state should react on every p13nMode");
	});

	QUnit.test("check getCurrentState should return a copy", function(assert) {

		const oContent = { "name": [{ operator: OperatorName.Contains, values: ["value"], validated: ConditionValidated.NotValidated }] };

		oFilterBar.setFilterConditions(merge({}, oContent));
		let oCurrentState = oFilterBar.getCurrentState();
		assert.deepEqual(oCurrentState.filter, oContent, "current state should be set");

		delete oCurrentState.filter["name"];

		oCurrentState = oFilterBar.getCurrentState();
		assert.deepEqual(oCurrentState.filter, oContent, "current state should not change");
	});

	QUnit.test("check getSearch", function(assert) {
		assert.strictEqual(oFilterBar.getSearch(), "", "No search text initially");

		oFilterBar.setInternalConditions({ "$search": [{ values: ["foo"] }] }); // simulate typed in text on basic search

		assert.strictEqual(oFilterBar.getSearch(), "foo", "Search text returned from CM");

		oFilterBar.setInternalConditions({ "$search": [] }); // simulate clear on basic search

		assert.strictEqual(oFilterBar.getSearch(), "", "No search text present in CM");
	});

	QUnit.test("prepare the AdaptFiltersDialog", function(assert) {

		const done = assert.async();

		const oProperty1 = {
			key: "field1",
			label: "A",
			dataType: "Edm.String",
			constraints: { maxLength: 40 }
		};
		const oProperty2 = {
			key: "field2",
			label: "B",
			dataType: "Edm.String"
		};
		const oProperty3 = {
			key: "field3",
			label: "C",
			dataType: "Edm.String"
		};

		oFilterBar.setP13nMode(["Item"]);

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2, oProperty3]);

		oFilterBar.initControlDelegate();

		oFilterBar.awaitControlDelegate().then(function(oDelegate) {
			sinon.stub(oDelegate, "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2, oProperty3]));

			oFilterBar.initialized().then(function() {

				oFilterBar.onAdaptFilters().then(function(oP13nContainer) {
					assert.ok(oP13nContainer, "panel has been created");
					const oAdaptFiltersPanel = oP13nContainer.getPanels()[0];
					const aPanelItems = oAdaptFiltersPanel.getP13nData().items;
					assert.equal(aPanelItems.length, 3, "correct amount of p13n items has been created by FilterBar");
					assert.equal(aPanelItems[0].name, "field1", "correct field created in panel");
					assert.equal(aPanelItems[0].label, "A", "correct label for field created in panel");
					assert.equal(aPanelItems[1].name, "field2", "correct field created in panel");
					assert.equal(aPanelItems[1].label, "B", "correct label for field created in panel");
					assert.equal(aPanelItems[2].name, "field3", "correct field created in panel");
					assert.equal(aPanelItems[2].label, "C", "correct label for field created in panel");

					oFilterBar.getControlDelegate().fetchProperties.restore();

					done();
				});
			});
		});

	});

	QUnit.test("handle AdaptFiltersDialog close", async function(assert) {

		const oProperty1 = {
			key: "field1",
			label: "A",
			dataType: "Edm.String",
			constraints: { maxLength: 40 }
		};
		const oProperty2 = {
			key: "field2",
			label: "B",
			dataType: "Edm.String"
		};

		oFilterBar.setP13nMode(["Item"]);

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2]);

		oFilterBar.initControlDelegate();

		const oDelegate = await oFilterBar.awaitControlDelegate();
		sinon.stub(oDelegate, "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2]));

		await oFilterBar.initialized();

		let iFiltersChanged = 0;
		let bConditionBased;
		oFilterBar.attachFiltersChanged((oEvent) => {
			iFiltersChanged++;
			bConditionBased = oEvent.getParameter("conditionBased");
		});

		let oP13nContainer = await oFilterBar.onAdaptFilters();
		assert.ok(oP13nContainer, "panel has been created");
		sinon.spy(oFilterBar, "cleanUpAllFilterFieldsInErrorState");
		sinon.spy(oFilterBar, "triggerSearch");
		oP13nContainer.fireClose({reason: "Cancel"});
		assert.ok(oFilterBar.cleanUpAllFilterFieldsInErrorState.notCalled, "cleanUpAllFilterFieldsInErrorState not called on Cancel");
		assert.equal(iFiltersChanged, 0, "FiltersChanged event not fired on Cancel");
		assert.ok(oFilterBar.triggerSearch.notCalled, "triggerSearch not called on Cancel");

		oP13nContainer = await oFilterBar.onAdaptFilters();
		oP13nContainer.fireClose({reason: "Ok"});
		assert.ok(oFilterBar.cleanUpAllFilterFieldsInErrorState.calledOnce, "cleanUpAllFilterFieldsInErrorState called on Ok");
		assert.equal(iFiltersChanged, 1, "FiltersChanged event fired on OK");
		assert.notOk(bConditionBased, "ConditionsBased not set in FiltersChanged event on OK");
		assert.ok(oFilterBar.triggerSearch.notCalled, "triggerSearch not called on Ok");
		oFilterBar.cleanUpAllFilterFieldsInErrorState.reset();
		iFiltersChanged = 0;
		bConditionBased = false;

		oP13nContainer = await oFilterBar.onAdaptFilters();
		oP13nContainer.fireClose({reason: "Filter"});
		assert.ok(oFilterBar.cleanUpAllFilterFieldsInErrorState.calledOnce, "cleanUpAllFilterFieldsInErrorState called on Filter");
		assert.equal(iFiltersChanged, 0, "FiltersChanged event not fired on Filter");
		assert.ok(oFilterBar.triggerSearch.calledOnce, "triggerSearch called on Filter");

		oFilterBar.getControlDelegate().fetchProperties.restore();

	});

	QUnit.test("check filter operators", function(assert) {

		const oProperty1 = {
			key: "key1",
			label: "Key1",
			dataType: "sap.ui.model.odata.type.String",
			filterOperators: [OperatorName.EQ, OperatorName.StartsWith],
			visible: true
		};
		const oProperty2 = {
			key: "key2",
			label: "Key2",
			dataType: "sap.ui.model.odata.type.String",
			visible: true
		};

		const done = assert.async();

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2]);

		oFilterBar._waitForMetadata().then(function() {
			const aPromises = [];

			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([oProperty1, oProperty2]));

			aPromises.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty1.key));
			aPromises.push(oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty2.key));

			Promise.all(aPromises).then(function(aFilterFields) {

				assert.ok(aFilterFields[0]);
				const aOp1 = aFilterFields[0].getOperators();
				assert.ok(aOp1);
				assert.deepEqual(oProperty1.filterOperators, aOp1);
				assert.deepEqual(oProperty1.filterOperators, aFilterFields[0].getSupportedOperators());

				assert.ok(aFilterFields[1]);
				//				var aOp2 = aFilterFields[1].getOperators();
				//				assert.ok(aOp2);
				//				assert.deepEqual(aOp2, FilterOperatorUtil.getOperatorsForType("String"));

				oFilterBar.getControlDelegate().fetchProperties.restore();
				aFilterFields[0].destroy();
				aFilterFields[1].destroy();
				done();
			});
		});
	});

	QUnit.test("check getAssignedFilterNames", function(assert) {

		const oProperty1 = {
			key: "key1",
			visible: true
		};
		const oProperty2 = {
			key: "key2",
			visible: true
		};
		const oProperty3 = {
			key: "key3",
			visible: true
		};
		const oProperty4 = {
			key: "key4",
			visible: true
		};
		const oProperty5 = {
			key: "key5",
			visible: true
		};
		const oProperty6 = {
			key: "key6",
			visible: true
		};
		const oProperty7 = {
			key: "key7",
			visible: true,
			hiddenFilter: true
		};

		const sLanguage = Localization.getLanguage();
		Localization.setLanguage("EN");

		sinon.stub(oFilterBar, "_handleAssignedFilterNames");

		const oCM = oFilterBar._getConditionModel();
		oCM.addCondition("key7", Condition.createCondition(OperatorName.EQ, ["foo"]));
		oCM.addCondition("key6", Condition.createCondition(OperatorName.EQ, ["foo"]));
		oCM.addCondition("key2", Condition.createCondition(OperatorName.EQ, ["foo"]));
		oCM.addCondition("key1", Condition.createCondition(OperatorName.EQ, ["foo"]));

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty1, oProperty2, oProperty3, oProperty4, oProperty5, oProperty6, oProperty7]);
		let aNames = oFilterBar.getAssignedFilterNames();
		assert.ok(aNames);
		assert.equal(aNames.length, 3);
		assert.equal(aNames[0], oProperty1.key);
		assert.equal(aNames[1], oProperty2.key);
		assert.equal(aNames[2], oProperty6.key);

		oFilterBar.getPropertyInfoSet.restore();
		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty7, oProperty6, oProperty5, oProperty4, oProperty3, oProperty2, oProperty1]);
		oCM.addCondition("$search", Condition.createCondition(OperatorName.EQ, ["foo"]));
		aNames = oFilterBar.getAssignedFilterNames();
		assert.ok(aNames);
		assert.equal(aNames.length, 4);
		assert.equal(aNames[0], "Search Terms");
		assert.equal(aNames[1], oProperty6.key);
		assert.equal(aNames[2], oProperty2.key);
		assert.equal(aNames[3], oProperty1.key);

		Localization.setLanguage(sLanguage);
	});

	QUnit.test("check _handleConditionModelPropertyChange with navigation paths", function(assert) {

		const oEvent1 = {
			getParameter: function(s) {
				if (s === "path") {
					return "/conditions/nav0";
				} else if (s === "value") {
					return {};
				}
			}
		};

		const oEvent2 = {
			getParameter: function(s) {
				if (s === "path") {
					return "/conditions/to_nav/nav1";
				} else if (s === "value") {
					return {};
				}
			}
		};

		let oCondition;

		sinon.stub(oFilterBar, "_getPropertyByName").returns({});
		oFilterBar.setP13nMode(["Value"]);
		sinon.stub(oFilterBar.getEngine(), "createChanges").callsFake(function(mConfig) {
			oCondition = mConfig.state;
			return Promise.resolve();
		});

		oFilterBar._handleConditionModelPropertyChange(oEvent1);
		assert.ok(oCondition.hasOwnProperty("nav0"));
		oFilterBar._handleConditionModelPropertyChange(oEvent2);
		assert.ok(oCondition.hasOwnProperty("to_nav/nav1"));

		oFilterBar.getEngine().createChanges.restore();
	});

	QUnit.test("PropertyInfo with display property", function(assert) {

		const oProperty = {
			key: "key",
			dataType: "Edm.String",
			display: "Description"
		};

		let aResultingChanges = [];
		const fnStoreChanges = function(aChanges) {
			aResultingChanges = aResultingChanges.concat(aChanges);
		};

		sinon.stub(oFilterBar, "getPropertyInfoSet").returns([oProperty]);
		sinon.stub(FlexUtil, "handleChanges").callsFake(fnStoreChanges);

		const done = assert.async();

		oFilterBar.setP13nMode(["Value"]);

		oFilterBar._waitForMetadata().then(function() {

			assert.ok(oFilterBar.getControlDelegate());
			sinon.stub(oFilterBar.getControlDelegate(), "fetchProperties").returns(Promise.resolve([oProperty]));

			const oPromise = oFilterBar.getControlDelegate().addItem(oFilterBar, oProperty.key);

			oPromise.then(function(oFilterField) {
				assert.ok(oFilterField.getDisplay(), oProperty.display);

				oFilterBar.getControlDelegate().fetchProperties.restore();

				done();
			});
		});
	});


	QUnit.test("check validate with not yet complete change appliance", function(assert) {

		let fnFunction = null;
		const oPromise = new Promise(function(resolve) {
			fnFunction = resolve;
		});

		sinon.stub(oFilterBar, "waitForInitialization").returns(Promise.resolve());

		sinon.spy(oFilterBar, "_validate");
		sinon.spy(oFilterBar, "_handleOngoingChangeAppliance");

		oFilterBar._aOngoingChangeAppliance = [oPromise];
		setTimeout(function() { fnFunction(); }, 200);

		return oFilterBar.triggerSearch().then(function() {
			assert.ok(oFilterBar._handleOngoingChangeAppliance.calledOnce);
			oFilterBar._handleOngoingChangeAppliance.reset();

			assert.ok(oFilterBar._validate.calledOnce);
			oFilterBar._validate.reset();


			return oFilterBar.triggerSearch().then(function() {
				assert.ok(!oFilterBar._handleOngoingChangeAppliance.called);
				assert.ok(oFilterBar._validate.calledOnce);
			});
		});

	});

	QUnit.test("check suspendSelection", function(assert) {

		let fResolvePromise, oWaitPromise = new Promise(function(resolve) {
			fResolvePromise = resolve;
		});
		const fnSearch = function(oEvent) {
			fResolvePromise();

			oWaitPromise = new Promise(function(resolve) {
				fResolvePromise = resolve;
			});
		};

		const done = assert.async();

		oFilterBar.attachSearch(fnSearch);

		sinon.spy(oFilterBar, "_validate");

		sinon.stub(oFilterBar, "waitForInitialization").returns(Promise.resolve());

		assert.ok(!oFilterBar.getSuspendSelection());
		assert.ok(!oFilterBar._bSearchTriggered);

		oFilterBar.triggerSearch();
		oWaitPromise.then(function() {

			assert.ok(!oFilterBar._bSearchTriggered);
			assert.ok(oFilterBar._validate.calledOnce);

			assert.ok(oFilterBar.setSuspendSelection(true));
			assert.ok(oFilterBar.getSuspendSelection());

			oFilterBar.triggerSearch();
			assert.ok(oFilterBar._bSearchTriggered);
			assert.ok(oFilterBar._validate.calledOnce);

			oFilterBar.triggerSearch();
			assert.ok(oFilterBar._bSearchTriggered);
			assert.ok(oFilterBar._validate.called);


			oFilterBar.setSuspendSelection(false);
			oWaitPromise.then(function() {
				assert.ok(!oFilterBar.getSuspendSelection());
				assert.ok(!oFilterBar._bSearchTriggered);
				assert.ok(oFilterBar._validate.calledTwice);

				done();
			});
		});

	});

	QUnit.test("check suspendSelection with ignoreQueuing", function(assert) {

		const done = assert.async();

		sinon.spy(oFilterBar, "_validate");

		let oTriggerSearchPromise = null;

		sinon.stub(oFilterBar, "waitForInitialization").returns(Promise.resolve());

		const fOriginalTriggerSearch = oFilterBar.triggerSearch;
		oFilterBar.triggerSearch = function() {
			oTriggerSearchPromise = fOriginalTriggerSearch.apply(oFilterBar);
			return oTriggerSearchPromise;
		};

		assert.ok(!oFilterBar.getIgnoreQueuing());

		oFilterBar.setIgnoreQueuing(false);
		assert.ok(!oFilterBar.getIgnoreQueuing());

		oFilterBar.setIgnoreQueuing(true);
		assert.ok(oFilterBar.getIgnoreQueuing());

		oFilterBar.setSuspendSelection(true);
		oFilterBar.setSuspendSelection(false);
		assert.ok(!oFilterBar.getIgnoreQueuing());

		oFilterBar.setSuspendSelection(true);
		oFilterBar.triggerSearch().then(function() {
			assert.ok(!oFilterBar._validate.called);
			oFilterBar.setSuspendSelection(false);
			assert.ok(oTriggerSearchPromise);

			oTriggerSearchPromise.then(function() {
				assert.ok(oFilterBar._validate.called);

				oFilterBar._validate.reset();
				oFilterBar.setSuspendSelection(true);
				oFilterBar.setIgnoreQueuing(true);
				oFilterBar.triggerSearch().then(function() {
					oFilterBar.setSuspendSelection(false);
					assert.ok(!oFilterBar._validate.called);
					assert.ok(!oFilterBar.getIgnoreQueuing());

					done();
				});

			});
		});
	});

	QUnit.test("check _stringifyConditions", function(assert) {
		const oProperty = {
			key: "test",
			typeConfig: ODataTypeMap.getTypeConfig("sap.ui.model.type.String")
		};
		sinon.stub(oFilterBar, "getTypeMap").returns(ODataTypeMap);
		sinon.stub(oFilterBar, "_getPropertyByName").returns(oProperty);

		let aConditions = [{ operator: OperatorName.EQ, values: ["string"], isEmpty: false, validated: ConditionValidated.NotValidated }];

		let aStringifiedConditions = oFilterBar._stringifyConditions("test", aConditions);
		assert.ok(aStringifiedConditions.length, 1);
		assert.deepEqual(aStringifiedConditions, [{ operator: OperatorName.EQ, values: ["string"], validated: ConditionValidated.NotValidated }]);

		aConditions = [{ operator: OperatorName.TODAY, values: [], isEmpty: false, validated: ConditionValidated.NotValidated }];
		aStringifiedConditions = oFilterBar._stringifyConditions("test", aConditions);
		assert.ok(aStringifiedConditions.length, 1);
		assert.deepEqual(aStringifiedConditions, [{ operator: OperatorName.TODAY, values: [], validated: ConditionValidated.NotValidated }]);

	});

	QUnit.test("check filtersChange with variants", function(assert) {
		const done = assert.async();
		sinon.stub(oFilterBar, "getAssignedFilterNames").returns([]);

		oFilterBar.initialized().then(function() {

			let nCount = 0;
			oFilterBar.attachFiltersChanged(function(oEvent) {
				nCount++; // once triggered from initial handling
				const bConditionBased = oEvent.getParameter("conditionsBased");
				if (!bConditionBased) {

					assert.ok(nCount > 1 && nCount <= 3);

					if (nCount === 3) {
						done();
					}
				} else {
					assert.equal(nCount, 1);
				}
			});

			// conditionBase = true; usual variantSwitch
			oFilterBar._handleVariantSwitch({});
			oFilterBar._reportModelChange({ triggerFilterUpdate: true }); //usually this would happen through an according flex change in _onModifications

			// conditionBase = false; variantSwitch after SaveAs; changes not from FB
			oFilterBar._handleVariantSwitch({ createScenario: "saveAs" });
			oFilterBar._reportModelChange({ triggerFilterUpdate: true }); //usually this would happen through an according flex change in _onModifications

			// conditionBased = false; variantSwitch after SaveAs; changes from FB
			oFilterBar._handleVariantSwitch({ createScenario: "saveAs" });
			oFilterBar._reportModelChange({ triggerFilterUpdate: true }); //usually this would happen through an according flex change in _onModifications
		});

	});

	QUnit.test("check required property on FilterField", async function(assert) {
		const done = assert.async();

		const oFilterField1 = new FilterField("FF1", {
			required: true,
			propertyKey: "field1"
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2"
		});
		oFilterBar.addFilterItem(oFilterField1);
		oFilterBar.addFilterItem(oFilterField2);

		await oFilterBar.initialized();

		assert.ok(oFilterBar._getFilterItemLayout(oFilterField1).getContent()[1].getRequired(), "should have property 'required' set to true on FilterField");
		assert.notOk(oFilterBar._getFilterItemLayout(oFilterField2).getContent()[1].getRequired(), "should have property 'required' set to false on FilterField by default");

		done();
	});

	QUnit.module("FilterBar PropertyInfo Validation", {
		beforeEach: function() {
			this.oErrorSpy = sinon.spy(Log, "error");
			this.oWarningSpy = sinon.spy(Log, "warning");
			this.oApplySettingsSpy = sinon.spy(FilterBar.prototype, "applySettings");

			this.oFB = null;

			if (FlexUtil.handleChanges.restore) {
				FlexUtil.handleChanges.restore();
			}
		},
		afterEach: function() {
			this.oErrorSpy.restore();
			this.oWarningSpy.restore();
			this.oApplySettingsSpy.restore();

			if (this.oFB) {
				this.oFB.destroy();
				this.oFB = null;
			}
		}
	});

	const makeMockPropertyInfo = (name) => ({
		key: name,
		label: "label",
		dataType: "Edm.String",
		maxConditions: 1,
		required: false}
	);
	const makeReducedMockPropertyInfo = (name) => ({key: name, label: "label"});

	QUnit.test("Should not log anything, if PropertyInfo is set and FilterFields only set propertyKey", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1"),
			makeMockPropertyInfo("field2")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.test("Should not log anything, if PropertyInfo is set for a small selection of properties only and FilterFields only set propertyKey", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeReducedMockPropertyInfo("field1"),
			makeReducedMockPropertyInfo("field2")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.test("Should set FilterField label from PropertyInfo, if only propertyKey is set on FilterField", async function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1"),
			makeMockPropertyInfo("field2")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		await this.oFB.initialized();

		assert.strictEqual(oFilterField1.getLabel(), "label", "Label set from PropertyInfo");
		assert.strictEqual(oFilterField2.getLabel(), "label", "Label set from PropertyInfo");
	});

	QUnit.test("Should log warning, if FilterField sets metadata property that is not contained in matching PropertyInfo", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			maxConditions: 1,
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1"),
			makeReducedMockPropertyInfo("field2")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.called, "Warning logged");
	});

	QUnit.test("Should log error, if FilterField sets metadata property, and value in PropertyInfo does not match", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			label: "Field 1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.called, "Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.test("Should log error, if FilterField has no metadata, and PropertyInfo does not contain metadata either", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.called, "Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.test("Should not log, if FilterField sets metadata properties, and values in PropertyInfo match", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			label: "label",
			dataType: "Edm.String",
			maxConditions: 1,
			required: false,
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.test("Should log warning, if FilterField sets metadata properties, values in PropertyInfo match, but another FilterField does not set metadata explicitly", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			label: "label",
			dataType: "Edm.String",
			maxConditions: 1,
			required: false,
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});
		const oFilterField2 = new FilterField("FF2", {
			propertyKey: "field2",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
			makeMockPropertyInfo("field1"),
			makeMockPropertyInfo("field2")
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1, oFilterField2]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.called, "Warning logged");
	});

	QUnit.test("Should log warning, if PropertyInfo not set, but FilterField sets all metadata required for initial rendering", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			label: "label",
			dataType: "Edm.String",
			dataTypeConstraints: {},
			dataTypeFormatOptions: {},
			maxConditions: 1,
			required: false,
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		const oPropertyInfo = [
		];

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			propertyInfo: oPropertyInfo,
			filterItems: [oFilterField1]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.called, "Warning logged");
	});

	QUnit.test("Should not log, if PropertyInfo not set, and no FilterField has metadata", function(assert) {
		const oFilterField1 = new FilterField("FF1", {
			propertyKey: "field1",
			delegate: {name: "delegates/odata/v4/FieldBaseDelegate", payload: {}}
		});

		this.oFB = new FilterBar("FB1", {
			delegate: { name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate", payload: { modelName: undefined, collectionName: "test" } },
			filterItems: [oFilterField1]
		});

		assert.ok(this.oApplySettingsSpy.calledOnce, "FilterBar.applySettings called once");
		assert.ok(this.oErrorSpy.notCalled, "No Error logged");
		assert.ok(this.oWarningSpy.notCalled, "No Warning logged");
	});

	QUnit.module("Property keys mode", {
		afterEach: function() {
			oFilterBar?.destroy();
		},
		createFilterBar: function(mSettings) {
			oFilterBar = new FilterBar("FB1", {
				delegate: {
					name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate",
					payload: { modelName: undefined, collectionName: "test" }
				},
				propertyKeys: ["key1"],
				propertyInfo: [
					{key: "key1", label: "key1", dataType: "Edm.String"}
				],
				...mSettings
			});
			return oFilterBar;
		}
	});

	QUnit.test("DynamicPropertiesController registered", async function(assert) {
		this.createFilterBar();
		await oFilterBar.initialized();

		const oController = oFilterBar.getEngine().getController(oFilterBar, "PropertyInfo");
		assert.ok(oController, "PropertyInfo controller is registered");
		assert.ok(oController.isA("sap.ui.mdc.p13n.subcontroller.DynamicPropertiesController"),
			"PropertyInfo controller is a DynamicPropertiesController");
		assert.deepEqual(oController.aAllowedPropertyAttributes, ["isActive", "label", "tooltip"],
			"allowedPropertyAttributes are correct");
	});

	QUnit.test("Items created from propertyKeys", async function(assert) {
		const oInitStub = sinon.stub(FilterBar.prototype, "initializeItemsFromPropertyKeys").callsFake(function() {
			return this.syncItemsFromPropertyKeys();
		});

		this.createFilterBar();
		await oFilterBar.initialized();
		assert.ok(oInitStub.calledOnce, "initializeItemsFromPropertyKeys called once");
		assert.equal(oFilterBar.getFilterItems().length, 1, "Filter item created from propertyKeys");
		oInitStub.restore();
	});

	QUnit.test("initializeItemsFromPropertyKeys not called in aggregation mode", async function(assert) {
		oFilterBar?.destroy();
		const oInitSpy = sinon.spy(FilterBar.prototype, "initializeItemsFromPropertyKeys");

		oFilterBar = new FilterBar("FB1", {
			delegate: {
				name: "test-resources/sap/ui/mdc/qunit/filterbar/UnitTestMetadataDelegate",
				payload: { modelName: undefined, collectionName: "test" }
			},
			filterItems: [
				new FilterField({propertyKey: "key1", label: "key1", dataType: "sap.ui.model.type.String"})
			]
		});
		await oFilterBar.initialized();
		assert.ok(oInitSpy.notCalled, "initializeItemsFromPropertyKeys not called");
		oInitSpy.restore();
	});

	QUnit.test("_onModifications updates FilterField", async function(assert) {
		this.createFilterBar();
		await oFilterBar.initialized();

		// oFilterBar.setPropertyInfo([{key: "key1", label: "Test", isActive: true, dataType: "Edm.String"}]);
		sinon.stub(oFilterBar, "_getPropertyByName").withArgs("key1").returns({key: "key1", label: "Test", isActive: true, dataType: "Edm.String"}); // fake set by modification
		await oFilterBar._onModifications(["PropertyInfo"]);
		const aFilterFields = oFilterBar.getFilterItems();
		assert.equal(aFilterFields[0].getPropertyKey(), "key1", "FilterField has correct propertyKey");
		assert.equal(aFilterFields[0].getLabel(), "Test", "FilterField label updated from PropertyInfo");

	});

});