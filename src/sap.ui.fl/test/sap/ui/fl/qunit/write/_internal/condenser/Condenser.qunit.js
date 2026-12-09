/* global QUnit */
/* eslint-disable max-nested-callbacks */

sap.ui.define([
	"rta/qunit/RtaQunitUtils",
	"sap/base/Log",
	"sap/ui/core/Control",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/util/reflection/JsControlTreeModifier",
	"sap/ui/core/Element",
	"delegates/TableDelegate",
	"sap/ui/fl/apply/_internal/changes/Applier",
	"sap/ui/fl/apply/_internal/changes/Reverter",
	"sap/ui/fl/apply/_internal/changes/Utils",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/changeHandler/MoveControls",
	"sap/ui/fl/initial/_internal/changeHandlers/ChangeHandlerStorage",
	"sap/ui/fl/write/_internal/condenser/Condenser",
	"sap/ui/fl/write/_internal/condenser/UIReconstruction",
	"sap/ui/fl/write/_internal/condenser/Utils",
	"sap/ui/fl/Layer",
	"sap/ui/fl/write/api/LocalResetAPI",
	"sap/ui/thirdparty/sinon-4"
], function(
	RtaQunitUtils,
	Log,
	Control,
	XMLView,
	JsControlTreeModifier,
	Element,
	TableDelegate,
	Applier,
	Reverter,
	ChangesUtils,
	FlexObjectFactory,
	States,
	MoveControls,
	ChangeHandlerStorage,
	Condenser,
	UIReconstruction,
	CondenserUtils,
	Layer,
	LocalResetAPI,
	sinon
) {
	"use strict";

	var sandbox = sinon.createSandbox();

	var oAppComponent;
	var sAffectedControlMgs = "Affected control under index";
	var sContainerElementsMsg = "Expected number of container elements: ";
	var sChangeTypeMsg = "Expected change type: ";
	var sPropertyMsg = "Expected property: ";
	var sValueMsg = "Expected value: ";

	var RENAME_FIELD_CHANGE_TYPE = "renameField";
	var HIDE_CHANGE_TYPE = "hideControl";
	var COMBINE_CHANGE_TYPE = "combineFields";
	var SPLIT_CHANGE_TYPE = "splitField";
	var PROPERTY_CHANGE_TYPE = "propertyChange";

	var sLocalSmartFormId = "idMain1--MainForm";
	var sCompanyCodeFieldId = "GeneralLedgerDocument.CompanyCode";
	var sVictimFieldId = "Victim";
	var sNameFieldId = "GeneralLedgerDocument.Name";
	var sComplexProperty01FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty01";
	var sComplexProperty02FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty02";
	var sComplexProperty03FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty03";

	function getControlSelectorId(sId) {
		return `Comp1---idMain1--${sId}`;
	}

	function loadChangesFromPath(sPath, assert, iNumber) {
		return fetch(`test-resources/sap/ui/fl/qunit/testResources/condenser/${sPath}`)

		.then(function(oResponse) {
			return oResponse.json();
		})
		.then(function(aChangeDefinitions) {
			var aChanges = [];
			aChangeDefinitions.forEach(function(oChangeDefinition) {
				oChangeDefinition.layer = Layer.VENDOR;
				aChanges.push(FlexObjectFactory.createFromFileContent(oChangeDefinition));
			});
			assert.equal(aChanges.length, iNumber, `Expected number of changes: ${iNumber}`);
			return aChanges;
		});
	}

	function getMessage(sMessage, sControl, iIndex) {
		if (
			iIndex !== undefined
			&& sControl === undefined
		) {
			return `${sMessage}[${iIndex}] should be `;
		} else if (
			iIndex !== undefined
			&& sControl !== undefined
		) {
			return `${sMessage + sControl} should be ${iIndex}`;
		}
		return sMessage;
	}

	function applyChangeSequentially(aChanges) {
		var mPropertyBag = {
			modifier: JsControlTreeModifier,
			appComponent: oAppComponent
		};

		return aChanges.reduce(function(oPreviousPromise, oChange) {
			return oPreviousPromise.then(function() {
				var oControl = JsControlTreeModifier.bySelector(oChange.getSelector(), mPropertyBag.appComponent);
				if (oControl) {
					return Applier.applyChangeOnControl(oChange, oControl, mPropertyBag);
				}
			});
		}, Promise.resolve());
	}

	function revertMultipleChanges(aChanges) {
		var mPropertyBag = {
			flexController: {
				_oChangePersistence: {
					_deleteChangeInMap() {
					}
				}
			},
			modifier: JsControlTreeModifier,
			appComponent: oAppComponent
		};
		return Reverter.revertMultipleChanges([].concat(aChanges).reverse(), mPropertyBag);
	}

	function setPersistedState(aChanges, aIndicesForChangeState) {
		aIndicesForChangeState.forEach(function(iIndex) {
			aChanges[iIndex].setState(States.LifecycleState.PERSISTED);
		});
	}

	function loadApplyCondenseChanges(sPath, iNumberInitialChanges, iExpectedNumberAfterCondense, assert, aIndicesForChangeState) {
		var aChanges;
		return loadChangesFromPath(sPath, assert, iNumberInitialChanges).then(function(aLoadedChanges) {
			this.aChanges = this.aChanges.concat(aLoadedChanges);
			aChanges = aLoadedChanges;
			setPersistedState(aChanges, aIndicesForChangeState || []);
			return applyChangeSequentially(aChanges);
		}.bind(this)).then(function() {
			return Condenser.condense(oAppComponent, aChanges);
		}).then(function(aRemainingChanges) {
			assert.strictEqual(aRemainingChanges.length, iExpectedNumberAfterCondense, `Expected number of remaining changes: ${iExpectedNumberAfterCondense}`);

			var aDeletedChanges = aChanges.filter(function(oChange) {
				return !aRemainingChanges.some(function(oRemainingChange) {
					return oChange.getId() === oRemainingChange.getId();
				});
			});
			var iChangesFlaggedDelete = 0;
			aDeletedChanges.forEach(function(oDeletedChange) {
				if (oDeletedChange.condenserState === "delete") {
					iChangesFlaggedDelete++;
				}
			});
			assert.strictEqual(aDeletedChanges.length, iChangesFlaggedDelete, "filtered out changes have state 'delete'");

			var iChangesFlaggedSelectOrUpdate = 0;
			aRemainingChanges.forEach(function(oRemainingChange) {
				if (oRemainingChange.condenserState === "select" || oRemainingChange.condenserState === "update") {
					iChangesFlaggedSelectOrUpdate++;
				}
			});
			assert.strictEqual(aRemainingChanges.length, iChangesFlaggedSelectOrUpdate, "remaining changes have state 'select' or 'update'");

			this.aChanges = aRemainingChanges;
			return aRemainingChanges;
		}.bind(this));
	}

	function revertAndApplyNew() {
		return revertMultipleChanges(this.aChanges)
		.then(function() {
			return applyChangeSequentially(this.aChanges);
		}.bind(this));
	}

	function checkInitialStateAfterRevert(assert) {
		assert.ok(true, "after the test, the Initial UI is shown again");
		var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
		var aGroups = oSmartForm.getGroups();
		var aFirstGroupElements = aGroups[0].getGroupElements();
		assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
		assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
		assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
		assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId);
		var aSecondGroupElements = aGroups[1].getGroupElements();
		assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
		assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`);
		assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 1)}BoundButton35`);
	}

	QUnit.module("Given an app with a SmartForm", {
		before() {
			return RtaQunitUtils.renderTestAppAtAsync("qunit-fixture").then(function(oComp) {
				oAppComponent = oComp.getComponentInstance();
			});
		},
		beforeEach() {
			this.aChanges = [];
			this.bSkipRevertOnEnd = false;
		},
		afterEach(assert) {
			if (!this.bSkipRevertOnEnd) {
				return revertMultipleChanges(this.aChanges).then(function() {
					checkInitialStateAfterRevert(assert);
					sandbox.restore();
				});
			}
			return sandbox.restore();
		},
		after() {
			oAppComponent.destroy();
		}
	}, function() {
		QUnit.test("multiple rename changes on multiple controls", function(assert) {
			return loadApplyCondenseChanges.call(this, "renameChanges.json", 9, 3, assert).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges[0].getText("fieldLabel"), "Doc Number", "Expected renamed field label: Doc Number");
				assert.strictEqual(aRemainingChanges[1].getText("fieldLabel"), "Company-Code", "Expected renamed field label: Company-Code");
				assert.strictEqual(aRemainingChanges[2].getText("fieldLabel"), "Button", "Expected renamed field label: Button");
			});
		});

		QUnit.test("when (rename) changes have failed during the apply process", function(assert) {
			var oFailedChange;
			return loadChangesFromPath("renameChanges.json", assert, 9)
			.then(function(aLoadedChanges) {
				this.aChanges = aLoadedChanges;
				return applyChangeSequentially(aLoadedChanges);
			}.bind(this))
			.then(function() {
				// Get one of the changes that would normally be condensed
				oFailedChange = this.aChanges.find(function(oChange) {
					return oChange.getId() === "id_1576490280160_42_renameField";
				});
				oFailedChange.markFailed();
				return Condenser.condense(oAppComponent, this.aChanges);
			}.bind(this))
			.then(function(aRemainingChanges) {
				assert.ok(aRemainingChanges.includes(oFailedChange), "then the failed change is not condensed");
				assert.strictEqual(aRemainingChanges.length, 4, "then there is one more remaining change");
			});
		});

		QUnit.test("rename changes, then trigger condensing while another variant is active (= changes are reverted)", function(assert) {
			var aChanges;
			return loadChangesFromPath("renameChanges.json", assert, 9).then(function(aLoadedChanges) {
				this.aChanges = this.aChanges.concat(aLoadedChanges);
				aChanges = aLoadedChanges.splice(0);
				return applyChangeSequentially(aChanges);
			}.bind(this)).then(function() {
				// Simulate changing the active variant - revert the applied changes
				this.bSkipRevertOnEnd = true;
				return revertMultipleChanges(this.aChanges)
				.then(Condenser.condense.bind(this, oAppComponent, aChanges));
			}.bind(this)).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 9, "Reverted changes are not condensed");
			});
		});

		QUnit.test("multiple hide changes on the same control", function(assert) {
			return loadApplyCondenseChanges.call(this, "hideChanges.json", 4, 1, assert);
		});

		QUnit.test("hide unhide on the same control and move on another control", function(assert) {
			return loadApplyCondenseChanges.call(this, "hideUnhideMoveDifferentControls.json", 3, 1, assert);
		});

		QUnit.test("multiple reveal changes on the same control", function(assert) {
			return loadApplyCondenseChanges.call(this, "unhideChanges.json", 4, 1, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 1", function(assert) {
			return loadApplyCondenseChanges.call(this, "hideUnhideChanges_1.json", 4, 0, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 2", function(assert) {
			return loadApplyCondenseChanges.call(this, "hideUnhideChanges_2.json", 4, 0, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 3", function(assert) {
			return loadApplyCondenseChanges.call(this, "hideUnhideChanges_3.json", 11, 1, assert).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges[0].getChangeType(), HIDE_CHANGE_TYPE, sChangeTypeMsg + HIDE_CHANGE_TYPE);
			});
		});

		QUnit.test("multiple property changes on different controls and properties", function(assert) {
			return loadApplyCondenseChanges.call(this, "propertyChanges.json", 10, 4, assert).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges[0].getChangeType(), PROPERTY_CHANGE_TYPE, sChangeTypeMsg + PROPERTY_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[0].getContent().property, "useHorizontalLayout", `${sPropertyMsg}useHorizontalLayout`);
				assert.strictEqual(aRemainingChanges[0].getContent().newValue, false, sValueMsg + false);

				assert.strictEqual(aRemainingChanges[1].getChangeType(), PROPERTY_CHANGE_TYPE, sChangeTypeMsg + PROPERTY_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[1].getContent().property, "elementForLabel", `${sPropertyMsg}elementForLabel`);
				assert.strictEqual(aRemainingChanges[1].getContent().newValue, 2, sValueMsg + 2);

				assert.strictEqual(aRemainingChanges[2].getChangeType(), PROPERTY_CHANGE_TYPE, sChangeTypeMsg + PROPERTY_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[2].getContent().property, "elementForLabel", `${sPropertyMsg}elementForLabel`);
				assert.strictEqual(aRemainingChanges[2].getContent().newValue, 1, sValueMsg + 1);

				assert.strictEqual(aRemainingChanges[3].getChangeType(), PROPERTY_CHANGE_TYPE, sChangeTypeMsg + PROPERTY_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[3].getContent().property, "label", `${sPropertyMsg}label`);
				assert.strictEqual(aRemainingChanges[3].getContent().newValue, "80", `${sValueMsg}80`);
			});
		});

		QUnit.test("rename / combine / split", function(assert) {
			return loadApplyCondenseChanges.call(this, "renameSourceSelectorCombineRenameSplitChanges.json", 4, 3, assert).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges[0].getChangeType(), COMBINE_CHANGE_TYPE, sChangeTypeMsg + COMBINE_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[1].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[2].getChangeType(), SPLIT_CHANGE_TYPE, sChangeTypeMsg + SPLIT_CHANGE_TYPE);
			});
		});

		QUnit.test("add and move between two groups - field ends up in the first group", function(assert) {
			return loadApplyCondenseChanges.call(this, "addMoveTwoGroups.json", 5, 1, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Name, ComplexProperty01, Victim, Code ]
				assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 3);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 1) + sComplexProperty01FieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 3) + sCompanyCodeFieldId);

				// Initial UI [ Flexibility, Button35 ]
				// Target UI [ Flexibility, Button35 ]
				var aSecondGroupElements = aGroups[1].getGroupElements();
				assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
				assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`);
				assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 1)}BoundButton35`);
			});
		});

		QUnit.test("add and move between two groups - field ends up in the second group", function(assert) {
			return loadApplyCondenseChanges.call(this, "addMoveTwoGroups2.json", 6, 2, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Name, Victim, Code ]
				assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId);

				// Initial UI [ Flexibility, Button35 ]
				// Target UI [ Flexibility, ComplexProperty01, Button35 ]
				var aSecondGroupElements = aGroups[1].getGroupElements();
				assert.strictEqual(aSecondGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`);
				assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 1) + sComplexProperty01FieldId);
				assert.strictEqual(aSecondGroupElements[2].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 2)}BoundButton35`);
			});
		});

		QUnit.test("rename / combine / rename / split", function(assert) {
			return loadApplyCondenseChanges.call(this, "renameCombineRenameSplitChanges.json", 4, 4, assert).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges[0].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[1].getChangeType(), COMBINE_CHANGE_TYPE, sChangeTypeMsg + COMBINE_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[2].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[3].getChangeType(), SPLIT_CHANGE_TYPE, sChangeTypeMsg + SPLIT_CHANGE_TYPE);
			});
		});

		QUnit.test("move and add within one group", function(assert) {
			return loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Victim, Code, Amount, Name ]
				assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 4);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 2) + sComplexProperty01FieldId);
				assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 3) + sNameFieldId);
			});
		});

		QUnit.test("move and add within one group and the add change is already persisted", function(assert) {
			return loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert, [0])
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Victim, Code, Amount, Name ]
				assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 4);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 2) + sComplexProperty01FieldId);
				assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 3) + sNameFieldId);
			});
		});

		QUnit.test("move and add within one group, then do a local reset (= delete all changes)", function(assert) {
			return loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert, [0, 1, 2])
			.then(function() {
				this.bSkipRevertOnEnd = true;
				return LocalResetAPI.resetChanges(this.aChanges, oAppComponent);
			}.bind(this))
			.then(function() {
				return Condenser.condense(oAppComponent, this.aChanges);
			}.bind(this))
			.then(function(aRemainingChanges) {
				assert.notOk(aRemainingChanges.length, "then the condenser does not return any changes after local reset");
				this.aChanges.forEach(function(oChange) {
					assert.strictEqual(oChange.condenserState, "delete", "then each change is marked for deletion by the condenser after local reset");
				});
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI = Final UI [ Name, Victim, Code ]
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId);
				assert.notOk(aFirstGroupElements[3], "new field is not on UI");
			}.bind(this));
		});

		QUnit.test("move within one group", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveFirstAndLastControlsWithinOneGroup.json", 8, 1, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Victim, Code, Name ]
				assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId);
			});
		});

		QUnit.test("move independently within one group (new move doesn't change the index of the persisted move)", function(assert) {
			// Change (1): Move "Victim" from 1 to 0 -> persisted change
			// Change (2): Move "Code" from 2 to 1 -> new change
			// -> Result should not contain an "update" for Change (1), since its index doesn't change
			return loadApplyCondenseChanges.call(this, "moveIndependentlyWithinOneGroup.json", 2, 2, assert, [0])
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// UI after applying persisted change [ Victim, Name, Code ]
				// Target UI [ Victim, Code, Name ]
				assert.strictEqual(this.aChanges[0].getState(), States.LifecycleState.PERSISTED, "then the persisted change is still persisted (not updated)");
				assert.strictEqual(this.aChanges[0].condenserState, "select", "then the persisted change is marked as 'selected' in the condenser");
				assert.strictEqual(this.aChanges[1].getState(), States.LifecycleState.NEW, "then the new move is a change in state NEW");
				assert.strictEqual(this.aChanges[1].condenserState, "select", "then the new change is marked as 'select' in the condenser");
				assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId);
			}.bind(this));
		});

		QUnit.test("move within one group - one change throwing an error in getCondenserInfo", function(assert) {
			return loadChangesFromPath("moveFirstAndLastControlsWithinOneGroup.json", assert, 8).then(function(aLoadedChanges) {
				this.aChanges = aLoadedChanges;
				return applyChangeSequentially(aLoadedChanges);
			}.bind(this)).then(function() {
				sandbox.stub(MoveControls, "getCondenserInfo")
				.onSecondCall()
				.throws()
				.callThrough();

				return Condenser.condense(oAppComponent, this.aChanges);
			}.bind(this))
			.then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 8, "the broken changes cause all the move changes to be returned");
			});
		});

		[[], [0, 1, 2]].forEach(function(aBackendChanges) {
			var sName = "move within two groups";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, function(assert) {
				return loadApplyCondenseChanges.call(this, "moveWithinTwoGroupsWithoutUnknowns.json", 30, 3, assert, aBackendChanges)
				.then(revertAndApplyNew.bind(this))
				.then(function() {
					var aExpectedChangeOrder;
					if (aBackendChanges.length) {
						var aChangeStates = [];
						var aCondenserStates = [];
						this.aChanges.forEach(function(oChange) {
							aChangeStates.push(oChange.getState());
							aCondenserStates.push(oChange.condenserState);
						});
						assert.propEqual(aChangeStates, [States.LifecycleState.DIRTY, States.LifecycleState.DIRTY, States.LifecycleState.NEW], "all remaining changes have the correct change state");
						assert.propEqual(aCondenserStates, ["update", "update", "select"], "all remaining changes have the correct condenser state");
						aExpectedChangeOrder = [
							"id_1579608138773_42_moveControls",
							"id_1579608136945_41_moveControls",
							"id_1579608174158_69_moveControls"
						];
					} else {
						aExpectedChangeOrder = [
							"id_1579608171665_67_moveControls",
							"id_1579608169292_65_moveControls",
							"id_1579608174158_69_moveControls"
						];
					}

					var aActualChangeOrder = this.aChanges.map(function(oChange) {
						return oChange.getId();
					});
					// the changes on the groups are independent - the changes done first should also come first
					assert.deepEqual(aActualChangeOrder, aExpectedChangeOrder, "the order is correct");

					var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
					var aGroups = oSmartForm.getGroups();
					var aFirstGroupElements = aGroups[0].getGroupElements();
					var aSecondGroupElements = aGroups[1].getGroupElements();
					// Initial UI [ Name, Victim, Code ]
					// Target UI [ Code, Victim, Name ]
					assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
					assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sCompanyCodeFieldId);
					assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
					assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId);
					// Initial UI [ Flexibility, Button35 ]
					// Target UI [ Button35, Flexibility ]
					assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
					assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 0)}BoundButton35`);
					assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 1)}SpecificFlexibility`);
				}.bind(this));
			});
		});

		QUnit.test("move within two groups with a backend change and different dependent selectors", function(assert) {
			// Initial UI [ Name, Victim, Code ]
			// After backend change -> [Victim, Name, Code]
			// Change (43) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (46) -> Name from 1 to 2 -> [Victim, Code, Name]
			// Change (49) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (62) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (66) -> Name from 0 to 1 -> [Victim, Name, Code] => No update compared to UI after backend change

			return loadApplyCondenseChanges.call(this, "moveBetweenTwoGroupsWithDependentSelectors.json", 6, 1, assert, [0])
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var aChangeStates = [];
				var aCondenserStates = [];
				this.aChanges.forEach(function(oChange) {
					aChangeStates.push(oChange.getState());
					aCondenserStates.push(oChange.condenserState);
				});
				assert.propEqual(aChangeStates, [States.LifecycleState.NEW], "the remaining change has the correct change state");
				assert.propEqual(aCondenserStates, ["select"], "the remaining change has the correct condenser state");
			}.bind(this));
		});

		QUnit.test("move within two groups without a backend change and different dependent selectors", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveBetweenTwoGroupsWithDependentSelectors.json", 6, 1, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var aChangeStates = [];
				var aCondenserStates = [];
				this.aChanges.forEach(function(oChange) {
					aChangeStates.push(oChange.getState());
					aCondenserStates.push(oChange.condenserState);
				});
				assert.propEqual(aChangeStates, [States.LifecycleState.NEW], "the remaining change has the correct change state");
				assert.propEqual(aCondenserStates, ["select"], "the remaining change has the correct condenser state");
			}.bind(this));
		});

		QUnit.test("move with no difference at the end within one group", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveToInitialUiReconstruction.json", 7, 0, assert);
		});

		QUnit.test("move with no difference at the end within two groups", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveBetweenTwoGroups.json", 19, 0, assert);
		});

		/* Failed changes should no longer be condensed because the missing revert data can break the condenser depending
		on the implementation of getCondenserInfo
		Once already applied changes are generally deleted by the condenser, this test can be reenabled

		QUnit.test("add changes", function(assert) {
			return loadApplyCondenseChanges.call(this, "addChanges.json", 6, 3, assert).then(function() {
				// a second addFields is 'not applicable' and can't be reverted
				this.aChanges.splice(5, 1);
				this.aChanges.splice(3, 1);
				this.aChanges.splice(1, 1);
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Name, ComplexProperty01, Victim, ComplexProperty02, Code, ComplexProperty03 ]
				assert.strictEqual(aFirstGroupElements.length, 6, sContainerElementsMsg + 6);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 1) + sComplexProperty01FieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sComplexProperty02FieldId), getMessage(sAffectedControlMgs, undefined, 3) + sComplexProperty02FieldId);
				assert.strictEqual(aFirstGroupElements[4].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 4) + sCompanyCodeFieldId);
				assert.strictEqual(aFirstGroupElements[5].getId(), getControlSelectorId(sComplexProperty03FieldId), getMessage(sAffectedControlMgs, undefined, 5) + sComplexProperty03FieldId);
			}.bind(this));
		}); */

		[[], [0, 1, 2]].forEach(function(aBackendChanges) {
			var sName = "add / move within one group";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, function(assert) {
				return loadApplyCondenseChanges.call(this, "addMoveChanges.json", 29, 3, assert, aBackendChanges)
				.then(revertAndApplyNew.bind(this))
				.then(function() {
					if (aBackendChanges.length) {
						var aChangeStates = [];
						var aCondenserStates = [];
						this.aChanges.forEach(function(oChange) {
							aChangeStates.push(oChange.getState());
							aCondenserStates.push(oChange.condenserState);
						});
						assert.propEqual(aChangeStates, [States.LifecycleState.PERSISTED, States.LifecycleState.PERSISTED, States.LifecycleState.PERSISTED], "all remaining changes have change state 'PERSISTED'");
						assert.propEqual(aCondenserStates, ["update", "update", "update"], "all remaining changes have condenser state 'update' - no position changed on the UI");
					}

					var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
					var aGroups = oSmartForm.getGroups();
					var aFirstGroupElements = aGroups[0].getGroupElements();
					// Initial UI [ Name, Victim, Code ]
					// Target UI [ Name, Victim, Code, ComplexProperty03, ComplexProperty02, ComplexProperty01 ]
					assert.strictEqual(aFirstGroupElements.length, 6, sContainerElementsMsg + 6);
					assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId);
					assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
					assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId);
					assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sComplexProperty03FieldId), getMessage(sAffectedControlMgs, undefined, 3) + sComplexProperty03FieldId);
					assert.strictEqual(aFirstGroupElements[4].getId(), getControlSelectorId(sComplexProperty02FieldId), getMessage(sAffectedControlMgs, undefined, 4) + sComplexProperty02FieldId);
					assert.strictEqual(aFirstGroupElements[5].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 5) + sComplexProperty01FieldId);
				}.bind(this));
			});
		});

		[[], [0, 1, 2, 3, 5]].forEach(function(aBackendChanges) {
			var sName = "rename and move together";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, function(assert) {
				return loadApplyCondenseChanges.call(this, "renameMoveChanges.json", 8, 3, assert, aBackendChanges)
				.then(revertAndApplyNew.bind(this))
				.then(function() {
					var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
					var aGroups = oSmartForm.getGroups();
					var aGroupElements = aGroups[0].getGroupElements();
					// Initial UI [ Name, Victim, Code ]
					// Target UI [ Victim, Name, Code ]
					assert.strictEqual(aGroupElements.length, 3, sContainerElementsMsg + 3);
					assert.strictEqual(aGroupElements[0].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId);
					assert.strictEqual(aGroupElements[1].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sNameFieldId);
					assert.strictEqual(aGroupElements[2].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId);

					assert.strictEqual(aGroupElements[1].getLabel(), "Number", "Expected renamed field label: Number");
					assert.strictEqual(aGroupElements[2].getLabel(), "Code", "Expected renamed field label: Code");
				});
			});
		});

		QUnit.test("various index and non-index related changes together", function(assert) {
			return loadApplyCondenseChanges.call(this, "mixOfIndexRelatedAndNonIndexRelatedChanges.json", 41, 10, assert, [0, 1])
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				var aGroups = oSmartForm.getGroups();
				var aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ ComplexProperty03, Victim, Name, ComplexProperty02, ComplexProperty01, Code]
				assert.strictEqual(aFirstGroupElements.length, 6, sContainerElementsMsg + 6);
				assert.strictEqual(aFirstGroupElements[0].getId(), getControlSelectorId(sComplexProperty03FieldId), getMessage(sAffectedControlMgs, undefined, 0) + sComplexProperty03FieldId);
				assert.strictEqual(aFirstGroupElements[1].getId(), getControlSelectorId(sVictimFieldId), getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId);
				assert.strictEqual(aFirstGroupElements[2].getId(), getControlSelectorId(sNameFieldId), getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId);
				assert.strictEqual(aFirstGroupElements[3].getId(), getControlSelectorId(sComplexProperty02FieldId), getMessage(sAffectedControlMgs, undefined, 3) + sComplexProperty02FieldId);
				assert.strictEqual(aFirstGroupElements[4].getId(), getControlSelectorId(sComplexProperty01FieldId), getMessage(sAffectedControlMgs, undefined, 4) + sComplexProperty01FieldId);
				assert.strictEqual(aFirstGroupElements[5].getId(), getControlSelectorId(sCompanyCodeFieldId), getMessage(sAffectedControlMgs, undefined, 5) + sCompanyCodeFieldId);

				assert.strictEqual(this.aChanges[0].getId(), "id_1579612178492_42_moveControls", "the first move change is still first in the new order");
			}.bind(this));
		});

		// only non-index relevant changes get condensed
		QUnit.test("various index and non-index related changes together with non-classified", function(assert) {
			return ChangeHandlerStorage.registerChangeHandlersForControl("sap.ui.comp.smartform.GroupElement", {
				unclassified: {
					completeChangeContent: sandbox.stub(),
					applyChange: sandbox.stub(),
					revertChange: sandbox.stub()
				}
			})
			.then(loadApplyCondenseChanges.bind(this, "mixIndexNonIndexUnclassified.json", 41, 27, assert, []));
		});

		QUnit.test("move between different aggregations", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveDifferentAggregations.json", 9, 2, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oBar = oAppComponent.byId("idMain1--bar");
				var aContentLeft = oBar.getContentLeft();
				var aContentMiddle = oBar.getContentMiddle();
				var aContentRight = oBar.getContentRight();
				// Initial UI: contentLeft: [lb1, lb2], contentMiddle: [mb1, mb2], contentRight: [rb1, rb2]
				// Target UI: contentLeft: [lb1, lb2], contentMiddle: [mb2, mb1, rb2], contentRight: [rb1]
				assert.strictEqual(aContentLeft.length, 2, sContainerElementsMsg + 2);
				assert.strictEqual(aContentLeft[0].getId(), oAppComponent.createId("idMain1--lb1"), `${getMessage(sAffectedControlMgs, undefined, 0)}lb1`);
				assert.strictEqual(aContentLeft[1].getId(), oAppComponent.createId("idMain1--lb2"), `${getMessage(sAffectedControlMgs, undefined, 1)}lb2`);
				assert.strictEqual(aContentMiddle.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(aContentMiddle[0].getId(), oAppComponent.createId("idMain1--mb2"), `${getMessage(sAffectedControlMgs, undefined, 0)}mb2`);
				assert.strictEqual(aContentMiddle[1].getId(), oAppComponent.createId("idMain1--mb1"), `${getMessage(sAffectedControlMgs, undefined, 1)}mb1`);
				assert.strictEqual(aContentMiddle[2].getId(), oAppComponent.createId("idMain1--rb2"), `${getMessage(sAffectedControlMgs, undefined, 2)}rb2`);
				assert.strictEqual(aContentRight.length, 1, sContainerElementsMsg + 1);
				assert.strictEqual(aContentRight[0].getId(), oAppComponent.createId("idMain1--rb1"), `${getMessage(sAffectedControlMgs, undefined, 0)}rb1`);
			});
		});

		// only non-index relevant changes get condensed
		QUnit.test("mix of changes with changes without (currently) existing control", function(assert) {
			return loadChangesFromPath("mixIndexNonIndexNonExisting.json", assert, 8).then(function(aLoadedChanges) {
				aLoadedChanges[2].markFinished();
				aLoadedChanges[6].markFinished();
				this.aChanges = aLoadedChanges;
				return applyChangeSequentially(aLoadedChanges);
			}.bind(this)).then(function() {
				return Condenser.condense(oAppComponent, this.aChanges);
			}.bind(this)).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 7, `Expected number of remaining changes: ${7}`);
			});
		});

		QUnit.test("mix of changes with non-UI changes in between", function(assert) {
			return loadChangesFromPath("mixOfIndexRelatedAndNonIndexRelatedChanges.json", assert, 41).then(function(aLoadedChanges) {
				this.aChanges = aLoadedChanges;
				return applyChangeSequentially(aLoadedChanges);
			}.bind(this)).then(function() {
				// mix in some objects that are not of type sap.ui.fl.apply._internal.flexObjects.UIChange
				var aChanges = [].concat(this.aChanges);
				aChanges.splice(0, 0, "not a change");
				aChanges.splice(20, 0, {type: "variant"});
				aChanges.splice(30, 0, false);
				return Condenser.condense(oAppComponent, aChanges);
			}.bind(this)).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 13, `Expected number of remaining changes: ${13}`);
				assert.strictEqual(aRemainingChanges[0], "not a change", "the non UI Change was sorted correctly");
				assert.deepEqual(aRemainingChanges[4], {type: "variant"}, "the non UI Change was sorted correctly");
				assert.strictEqual(aRemainingChanges[5], false, "the non UI Change was sorted correctly");
			});
		});

		QUnit.test("mix of not applied changes in between", function(assert) {
			return loadChangesFromPath("mixOfIndexRelatedAndNonIndexRelatedChanges.json", assert, 41).then(function(aLoadedChanges) {
				this.aChanges = aLoadedChanges;
				return applyChangeSequentially(aLoadedChanges);
			}.bind(this)).then(function() {
				// mix in some objects that are not of type sap.ui.fl.apply._internal.flexObjects.UIChange
				var aChanges = [].concat(this.aChanges);
				aChanges.splice(0, 0, FlexObjectFactory.createFromFileContent(({
					fileName: "idRename0",
					layer: Layer.CUSTOMER,
					changeType: "renameField",
					reference: "sap.ui.rta.test",
					selector: {
						id: "idMain1--Victim",
						idIsLocal: true
					}
				})));
				aChanges.splice(20, 0, FlexObjectFactory.createFromFileContent(({
					fileName: "idRename1",
					layer: Layer.CUSTOMER,
					changeType: "renameField",
					reference: "sap.ui.rta.test",
					selector: {
						id: "idMain1--Victim",
						idIsLocal: true
					}
				})));
				return Condenser.condense(oAppComponent, aChanges);
			}.bind(this)).then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 12, `Expected number of remaining changes: ${12}`);
				assert.strictEqual(aRemainingChanges[0].getId(), "idRename0", "the not applied UI Change was sorted correctly");
				assert.deepEqual(aRemainingChanges[4].getId(), "idRename1", "the not applied UI Change was sorted correctly");
			});
		});

		QUnit.test("calling Condenser twice in one session", function(assert) {
			return loadApplyCondenseChanges.call(this, "moveToInitialUiReconstruction.json", 7, 0, assert)
			.then(loadApplyCondenseChanges.bind(this, "moveWithinTwoGroupsWithoutUnknowns.json", 30, 3, assert));
		});
	});

	QUnit.module("Given an app with controls with templates", {
		before() {
			return RtaQunitUtils.renderRuntimeAuthoringAppAt("qunit-fixture").then(function(oComp) {
				oAppComponent = oComp.getComponentInstance();
			});
		},
		beforeEach() {
			this.aChanges = [];
		},
		afterEach() {
			return revertMultipleChanges(this.aChanges).then(function() {
				sandbox.restore();
			});
		},
		after() {
			oAppComponent.destroy();
		}
	}, function() {
		QUnit.test("rename, hide/unhide and move in a template", function(assert) {
			return loadApplyCondenseChanges.call(this, "templateChanges.json", 12, 4, assert).then(function(aRemainingChanges) {
				var sRenameChangeType = "rename";
				var sMoveChangeType = "moveControls";
				assert.strictEqual(aRemainingChanges[0].getChangeType(), sRenameChangeType, sChangeTypeMsg + sRenameChangeType);
				assert.strictEqual(aRemainingChanges[1].getChangeType(), sRenameChangeType, sChangeTypeMsg + sRenameChangeType);
				assert.strictEqual(aRemainingChanges[2].getChangeType(), HIDE_CHANGE_TYPE, sChangeTypeMsg + HIDE_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[3].getChangeType(), sMoveChangeType, sChangeTypeMsg + sMoveChangeType);
			});
		});
	});

	QUnit.module("Given an ObjectPageLayout", {
		before() {
			return XMLView.create({
				viewName: "sap.ui.fl.testResources.condenser.ObjectPageLayout",
				id: "myView"
			}).then(function(oView) {
				oAppComponent = RtaQunitUtils.createAndStubAppComponent(sinon, "componentId", undefined, oView);
			});
		},
		beforeEach() {
			this.aChanges = [];
		},
		afterEach() {
			return revertMultipleChanges(this.aChanges).then(function() {
				sandbox.restore();
			});
		},
		after() {
			oAppComponent._restoreGetAppComponentStub();
			oAppComponent.destroy();
		}
	}, function() {
		[true, false].forEach(function(bPersistedChanges) {
			var sName = `addIFrame and updateIFrame together${bPersistedChanges ? " with some persisted changes" : ""}`;
			QUnit.test(sName, function(assert) {
				var aPersistedChanges = bPersistedChanges ? [0, 1, 2, 3] : [];
				// eslint-disable-next-line max-nested-callbacks
				return loadApplyCondenseChanges.call(this, "addIFrameUpdateIFrame.json", 7, 3, assert, aPersistedChanges)
				.then(function(aRemainingChanges) {
					assert.strictEqual(
						aRemainingChanges[0].condenserState,
						bPersistedChanges ? "update" : "select",
						"the condenser state is set correctly"
					);
					assert.strictEqual(
						aRemainingChanges[0].getState(),
						bPersistedChanges ? States.LifecycleState.DIRTY : States.LifecycleState.NEW,
						"the lifecycle state is set correctly"
					);
					assert.strictEqual(aRemainingChanges[0].getContent().url, "https://www.example.com", "the url got updated");
					assert.strictEqual(aRemainingChanges[0].getContent().height, "100px", "the height got updated");
					assert.strictEqual(aRemainingChanges[0].getContent().width, "10rem", "the width got updated");

					assert.strictEqual(
						aRemainingChanges[1].condenserState,
						bPersistedChanges ? "update" : "select",
						"the condenser state is set correctly"
					);
					assert.strictEqual(
						aRemainingChanges[1].getState(),
						bPersistedChanges ? States.LifecycleState.DIRTY : States.LifecycleState.NEW,
						"the lifecycle state is set correctly"
					);
					assert.strictEqual(aRemainingChanges[1].getContent().url, "https://www.example.com", "the url got updated");
					assert.strictEqual(aRemainingChanges[1].getContent().height, "200px", "the height got updated");
					assert.strictEqual(aRemainingChanges[1].getContent().width, "16rem", "the width got updated");
				});
			});
		});

		QUnit.test("only updateIFrame without addIFrame", function(assert) {
			// Simulate having the addIFrame not part of the Condenser, e.g. because it's in an already active version
			return loadChangesFromPath("updateIFrame.json", assert, 4)
			.then(function(aLoadedChanges) {
				this.aChanges = this.aChanges.concat(aLoadedChanges);
				return applyChangeSequentially(this.aChanges);
			}.bind(this))
			.then(function() {
				var aChanges = this.aChanges.slice(1);
				return Condenser.condense(oAppComponent, aChanges);
			}.bind(this))
			.then(function(aRemainingChanges) {
				assert.strictEqual(aRemainingChanges.length, 1, "the updates are condensed to 1 change");
				var oContent = aRemainingChanges[0].getContent();
				assert.strictEqual(oContent.height, "100px", "the height is correct");
				assert.strictEqual(oContent.url, "https://www.example.com", "the url is correct");
				assert.strictEqual(oContent.width, "10rem", "the width is correct");
			});
		});

		[true, false].forEach(function(bPersistedChanges) {
			var sName = `addIFrame and updateIFrame together + unclassified changes${bPersistedChanges ? " with some persisted changes" : ""}`;
			QUnit.test(sName, function(assert) {
				var aPersistedChanges = bPersistedChanges ? [0, 1, 2, 3] : [];
				// eslint-disable-next-line max-nested-callbacks
				return ChangeHandlerStorage.registerChangeHandlersForControl("sap.uxap.ObjectPageSection", {
					unclassified: {
						completeChangeContent: sandbox.stub(),
						applyChange: sandbox.stub(),
						revertChange: sandbox.stub()
					}
				})
				.then(loadApplyCondenseChanges.bind(this, "addIFrameUpdateIFrameUnclassified.json", 9, 5, assert, aPersistedChanges))
				.then(function(aRemainingChanges) {
					assert.strictEqual(aRemainingChanges[0].condenserState, bPersistedChanges ? "update" : "select", "the condenser state is set correctly");
					assert.strictEqual(aRemainingChanges[0].getContent().url, "https://www.example.com", "the url got updated");
					assert.strictEqual(aRemainingChanges[0].getContent().height, "100px", "the height got updated");
					assert.strictEqual(aRemainingChanges[0].getContent().width, "10rem", "the width got updated");

					assert.strictEqual(aRemainingChanges[1].condenserState, bPersistedChanges ? "update" : "select", "the condenser state is set correctly");
					assert.strictEqual(aRemainingChanges[1].getContent().url, "https://www.example.com", "the url got updated");
					assert.strictEqual(aRemainingChanges[1].getContent().height, "200px", "the height got updated");
					assert.strictEqual(aRemainingChanges[1].getContent().width, "16rem", "the width got updated");
				});
			});
		});
	});

	QUnit.module("UI reconstruction verification", {
		beforeEach() {
			this.aCondenserInfos = [
				{ classification: "create", affectedControl: "newColumn", index: 1 },
				{ classification: "move", affectedControl: "column0", index: 2 }
			].map((mChange, iIndex) => ({
				classification: mChange.classification,
				affectedControl: mChange.affectedControl,
				sourceContainer: "table",
				targetContainer: "table",
				sourceAggregation: "columns",
				targetAggregation: "columns",
				change: FlexObjectFactory.createFromFileContent({
					fileName: `verification_${iIndex}`,
					changeType: `${mChange.classification}Column`,
					content: { index: mChange.index },
					layer: Layer.VENDOR
				}),
				getTargetIndex: (oChange) => oChange.getContent().index,
				setTargetIndex: sandbox.spy((oChange, iTargetIndex) => oChange.setContent({ index: iTargetIndex })),
				setIndexInRevertData: sandbox.spy()
			}));
			this.aCondenserInfos.forEach((oInfo) => {
				oInfo.change.setState(States.LifecycleState.PERSISTED);
				oInfo.change.condenserState = "select";
			});
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		[
			{ name: "adjusted simulation does not match", target: ["X1", "newColumn", "column0", "X2", "extraColumn"] },
			{ name: "affected control is missing from target", target: ["X1", "newColumn", "X2"] },
			{ name: "predecessor is missing from simulation", target: ["missingColumn", "newColumn", "column0", "X2"] }
		].forEach((mScenario) => {
			QUnit.test(`does not mutate changes when ${mScenario.name}`, function(assert) {
				const mReconstructions = {
					table: { columns: { initialUI: ["column0", "column1", "column2"], targetUI: mScenario.target } }
				};
				assert.throws(UIReconstruction.sortIndexRelatedChanges.bind(null, mReconstructions, this.aCondenserInfos),
					/no correct sorting found/, "the invalid reconstruction is rejected");
				for (const [iIndex, oInfo] of this.aCondenserInfos.entries()) {
					assert.notOk(oInfo.setTargetIndex.called, "the target index setter was not called");
					assert.strictEqual(oInfo.change.getContent().index, iIndex + 1, "the original target index is retained");
					assert.strictEqual(oInfo.change.getState(), States.LifecycleState.PERSISTED, "the lifecycle state is retained");
					assert.strictEqual(oInfo.change.condenserState, "select", "the condenser state is retained");
					assert.strictEqual(oInfo.revertIndex, undefined, "failed simulation does not update revert data");
				}
			});
		});
	});

	QUnit.module("index reconstruction rollback", {
		beforeEach() {
			this.oTable = new Control("rollbackTable");
			this.oOtherTable = new Control("rollbackOtherTable");
			this.oAppComponent = RtaQunitUtils.createAndStubAppComponent(sandbox, "sap.ui.rta.test");
			this.aChanges = [
				{ name: "column0", classification: "move", index: 1, table: this.oTable },
				{ name: "column1", classification: "move", index: 2, table: this.oTable },
				{ name: "secondColumn", classification: "create", index: 0, table: this.oOtherTable }
			].map((oDefinition, iIndex) => {
				const oChange = FlexObjectFactory.createFromFileContent({
					fileName: `rollback_${iIndex}`, fileType: "change", layer: Layer.USER,
					changeType: oDefinition.classification,
					content: { name: oDefinition.name, index: oDefinition.index },
					selector: { id: oDefinition.table.getId(), idIsLocal: false }
				});
				oChange.setState(States.LifecycleState.PERSISTED);
				oChange.setApplyState(States.ApplyState.APPLY_SUCCESSFUL);
				oChange.setRevertData({ index: { value: 77 }, control: this.oTable });
				return oChange;
			});
			this.oSetIndexSpy = sandbox.spy((oChange, iIndex) => oChange.setContent({ ...oChange.getContent(), index: iIndex }));
			this.oSetRevertIndexSpy = sandbox.spy((oChange, iIndex) => { oChange.getRevertData().index.value = iIndex; });
			sandbox.stub(ChangesUtils, "getChangeHandler").resolves({
				getCondenserInfo: (oChange) => ({
					classification: oChange.getChangeType(), affectedControl: oChange.getContent().name,
					sourceContainer: oChange.getSelector().id, targetContainer: oChange.getSelector().id,
					sourceAggregation: "columns", targetAggregation: "columns", sourceIndex: 0,
					getTargetIndex: (oObject) => oObject.getContent().index,
					setTargetIndex: this.oSetIndexSpy,
					setIndexInRevertData: this.oSetRevertIndexSpy
				})
			});
			sandbox.stub(CondenserUtils, "getContainerElementIds").callsFake((sContainer) => Promise.resolve(
				sContainer === this.oTable.getId() ? ["column0", "column2", "column1"] : ["secondColumn"]
			));
			this.oSortStub = sandbox.stub(UIReconstruction, "sortIndexRelatedChanges");
			this.oSortStub.callsFake((mReconstructions, aInfos) => {
				// Run the release's real sorting code: first container succeeds, the second reconstruction is invalid.
				const mOrderedReconstructions = {
					[this.oTable.getId()]: mReconstructions[this.oTable.getId()],
					[this.oOtherTable.getId()]: { columns: { initialUI: [], targetUI: ["X9", "secondColumn"] } }
				};
				return this.oSortStub.wrappedMethod(mOrderedReconstructions, aInfos);
			});
			this.oLogSpy = sandbox.stub(Log, "error");
		},
		afterEach() {
			this.oTable.destroy();
			this.oOtherTable.destroy();
			this.oAppComponent.destroy();
			this.aChanges.forEach((oChange) => oChange.destroy());
			sandbox.restore();
		}
	}, function() {
		for (const sState of [States.LifecycleState.NEW, States.LifecycleState.PERSISTED, States.LifecycleState.DIRTY]) {
			QUnit.test(`restores original content and revert data after a later container fails (${sState})`, async function(assert) {
				this.aChanges.forEach((oChange) => oChange.setState(sState));
				const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
				assert.ok(this.oSetIndexSpy.calledWith(this.aChanges[0], 0), "preprocessing adjusted the first move's target index");
				assert.ok(this.oSetRevertIndexSpy.calledWith(this.aChanges[1], 1), "the first container committed its revert index");
				assert.ok(this.oLogSpy.calledWithMatch(/no correct sorting found/), "the later container failed reconstruction");
				assert.deepEqual(aReducedChanges, this.aChanges, "fallback retains every original instance in its original order");
				assert.deepEqual(aReducedChanges.map((oChange) => oChange.getContent().index), [1, 2, 0],
					"all original indices are restored");
				const aColumns = ["column0", "column1", "column2"];
				for (const oChange of aReducedChanges.slice(0, 2)) {
					const oContent = oChange.getContent();
					aColumns.splice(aColumns.indexOf(oContent.name), 1);
					aColumns.splice(oContent.index, 0, oContent.name);
				}
				assert.deepEqual(aColumns, ["column0", "column2", "column1"], "fallback replay preserves the target UI");
				aReducedChanges.forEach((oChange) => {
					assert.strictEqual(oChange.getState(), sState, "the original lifecycle state is retained");
					assert.strictEqual(oChange.condenserState, "select", "the change is selected without a condensed update");
					assert.strictEqual(oChange.getRevertData().index.value, 77, "nested revert data is restored");
					assert.strictEqual(oChange.getRevertData().control, this.oTable, "runtime control references survive rollback");
				});
			});
		}

		QUnit.test("restores individual revert data when multiple moves were reduced before failure", async function(assert) {
			const oOlderMove = FlexObjectFactory.createFromFileContent({
				...this.aChanges[0].convertToFileContent(), fileName: "olderMove"
			});
			oOlderMove.setContent({ name: "column0", index: 2 });
			oOlderMove.setState(States.LifecycleState.PERSISTED);
			oOlderMove.setApplyState(States.ApplyState.APPLY_SUCCESSFUL);
			oOlderMove.setRevertData({ index: { value: 55 }, control: this.oOtherTable });
			this.aChanges.unshift(oOlderMove);
			const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
			assert.deepEqual(aReducedChanges, this.aChanges, "both original moves remain in their original order");
			assert.strictEqual(aReducedChanges[0].getRevertData().index.value, 55, "the oldest move keeps its original revert data");
			assert.strictEqual(aReducedChanges[1].getRevertData().index.value, 77,
				"the newer move does not retain the oldest move's revert data");
			assert.strictEqual(aReducedChanges[1].getRevertData().control, this.oTable, "the newer move keeps its own runtime reference");
		});

		QUnit.test("restores preprocessing changes when the first container fails", async function(assert) {
			this.oSortStub.callsFake((mReconstructions, aInfos) => this.oSortStub.wrappedMethod({
				[this.oTable.getId()]: {
					columns: { initialUI: ["column0", "column1", "column2"], targetUI: ["X9", "column0", "column1"] }
				},
				[this.oOtherTable.getId()]: mReconstructions[this.oOtherTable.getId()]
			}, aInfos));
			const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
			assert.ok(this.oLogSpy.calledWithMatch(/no correct sorting found/), "the first container failed reconstruction");
			assert.notOk(this.oSetRevertIndexSpy.called, "no container committed simulation results");
			assert.deepEqual(aReducedChanges, this.aChanges, "all original changes remain in their original order");
			assert.deepEqual(aReducedChanges.map((oChange) => oChange.getContent().index), [1, 2, 0],
				"target-index preprocessing is rolled back even without a successful container");
		});

		QUnit.test("retains adjusted content and revert data when all containers succeed", async function(assert) {
			this.oSortStub.callsFake((mReconstructions, aInfos) => this.oSortStub.wrappedMethod(mReconstructions, aInfos));
			const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
			assert.notOk(this.oLogSpy.called, "no reconstruction failed");
			assert.deepEqual(aReducedChanges.map((oChange) => oChange.getId()), ["rollback_1", "rollback_2"],
				"the redundant first move is removed");
			assert.deepEqual(aReducedChanges.map((oChange) => oChange.getContent().index), [2, 0],
				"the validated target indices are retained");
			assert.strictEqual(this.aChanges[0].getContent().index, 0, "successful normalization is not rolled back");
			assert.strictEqual(this.aChanges[1].getRevertData().index.value, 1, "the simulated revert index is retained");
		});
	});

	QUnit.module("Given a mdc Table", {
		async before() {
			// to avoid a timing issue this has to be stubbed before the Table is loaded
			sandbox.stub(TableDelegate, "fetchProperties").resolves(Array.from({ length: 14 }, (_, iIndex) => {
				return { name: `column${iIndex}`, label: `Column ${iIndex}`, dataType: "String" };
			}));
			sandbox.stub(TableDelegate, "updateBindingInfo");
			const oView = await XMLView.create({
				viewName: "sap.ui.fl.testResources.condenser.MdcTable",
				id: "view"
			});
			oAppComponent = RtaQunitUtils.createAndStubAppComponent(sinon, "mdcComponentId", undefined, oView);
		},
		beforeEach() {
			this.aChanges = [];
		},
		afterEach(assert) {
			return revertMultipleChanges(this.aChanges).then(() => {
				assert.ok(true, "after the test, the Initial UI is shown again");
				const oTable = Element.getElementById("view--mdcTable");
				const aColumns = oTable.getColumns();
				assert.strictEqual(aColumns.length, 3, `Expected number of MDC columns: ${3}`);
				assert.strictEqual(aColumns[0].getId(), "view--mdcTable--column0", `${sValueMsg}column0`);
				assert.strictEqual(aColumns[1].getId(), "view--mdcTable--column1", `${sValueMsg}column1`);
				assert.strictEqual(aColumns[2].getId(), "view--mdcTable--column2", `${sValueMsg}column2`);
			});
		},
		after() {
			oAppComponent._restoreGetAppComponentStub();
			oAppComponent.destroy();
			sandbox.restore();
		}
	}, function() {
		// MDC Table move
		QUnit.test("move columns with no difference at the end", function(assert) {
			return loadApplyCondenseChanges.call(this, "mdcMoveChanges_1.json", 8, 0, assert);
		});

		QUnit.test("move columns within one container", function(assert) {
			return loadApplyCondenseChanges.call(this, "mdcMoveChanges_2.json", 5, 1, assert);
		});

		[
			{ persisted: false, columnCount: 4 },
			{ persisted: true, columnCount: 4 },
			{ persisted: true, columnCount: 14 }
		].forEach(function(mScenario) {
			QUnit.test(`add and move ${mScenario.columnCount} columns with an unaffected predecessor (persisted: ${mScenario.persisted})`, async function(assert) {
				const oTable = Element.getElementById("view--mdcTable");
				const aChangeContents = [
					{ changeType: "addColumn", key: "column3", index: 2 },
					{ changeType: "moveColumn", key: "column0", index: 2 }
				];
				const aExpectedKeys = ["column1", "column3", "column0", "column2"];
				for (let iIndex = 4; iIndex < mScenario.columnCount; iIndex++) {
					aChangeContents.push({ changeType: "addColumn", key: `column${iIndex}`, index: iIndex });
					aExpectedKeys.push(`column${iIndex}`);
				}
				if (mScenario.columnCount > 4) {
					const sLastColumn = aExpectedKeys.pop();
					aExpectedKeys.unshift(sLastColumn);
					aChangeContents.push({ changeType: "moveColumn", key: sLastColumn, index: 0 });
					aExpectedKeys.splice(aExpectedKeys.indexOf("column0"), 1);
					aExpectedKeys.splice(6, 0, "column0");
					aChangeContents.push({ changeType: "moveColumn", key: "column0", index: 6 });
				}
				this.aChanges = aChangeContents.map(function(mChange, iIndex) {
					return FlexObjectFactory.createFromFileContent({
						fileName: `id_replay_${iIndex}_${mChange.changeType}`,
						changeType: mChange.changeType,
						reference: "test",
						content: { name: mChange.key, index: mChange.index },
						selector: { id: oTable.getId(), idIsLocal: false },
						layer: Layer.VENDOR
					});
				});
				if (mScenario.persisted) {
					setPersistedState(this.aChanges, this.aChanges.map((oChange, iIndex) => iIndex));
				}
				const getColumnKeys = () => oTable.getColumns().map((oColumn) => oColumn.getPropertyKey());
				await applyChangeSequentially(this.aChanges);
				assert.deepEqual(getColumnKeys(), aExpectedKeys, "the original changes produce the expected order");

				this.aChanges = await Condenser.condense(oAppComponent, this.aChanges);
				assert.strictEqual(this.aChanges.length, mScenario.columnCount - 2, "the necessary add and move changes remain");
				await revertMultipleChanges(this.aChanges);
				assert.deepEqual(getColumnKeys(), ["column0", "column1", "column2"], "condensed revert data restores the initial order");

				// Reload the serialized changes, as when opening a saved variant in another tab.
				this.aChanges = this.aChanges.map((oChange) => FlexObjectFactory.createFromFileContent(oChange.convertToFileContent()));
				await applyChangeSequentially(this.aChanges);
				assert.deepEqual(getColumnKeys(), aExpectedKeys, "replaying the saved changes preserves the column order");
			});
		});

		// MDC Table only remove => 2 remove changes stay
		QUnit.test("remove columns on multiple controls", function(assert) {
			return loadApplyCondenseChanges.call(this, "mdcRemoveChanges.json", 2, 2, assert);
		});

		// MDC Table: combination of move and remove => only remove change stays
		QUnit.test("move / remove columns", function(assert) {
			return loadApplyCondenseChanges.call(this, "mdcMoveRemoveChanges.json", 6, 1, assert)
			.then(revertAndApplyNew.bind(this))
			.then(function() {
				var oTable = Element.getElementById("view--mdcTable");
				var aColumns = oTable.getColumns();
				assert.strictEqual(aColumns.length, 2, `Expected number of MDC columns: ${2}`);
				assert.strictEqual(aColumns[0].getId(), "view--mdcTable--column0", `${sValueMsg}column0`);
				assert.strictEqual(aColumns[1].getId(), "view--mdcTable--column2", `${sValueMsg}column2`);
			});
		});

		// MDC Table: combination of add, move and remove => no change stays at the end
		QUnit.test("add / move / remove columns with no difference at the end", function(assert) {
			return loadApplyCondenseChanges.call(this, "mdcAddMoveRemoveChanges.json", 7, 0, assert);
		});

		// MDC Table: combination of remove and add
		QUnit.test("remove / add columns", async function(assert) {
			const aChanges = await loadApplyCondenseChanges.call(this, "mdcRemoveAddChanges.json", 5, 5, assert);
			await revertAndApplyNew.call(this);

			assert.strictEqual(aChanges[0].getChangeType(), "removeColumn", "the deletes are sorted to the front");
			assert.strictEqual(aChanges[1].getChangeType(), "removeColumn", "the deletes are sorted to the front");
			assert.strictEqual(aChanges[2].getChangeType(), "removeColumn", "the deletes are sorted to the front");
			assert.strictEqual(aChanges[3].getChangeType(), "addColumn", "the creates are sorted afterwards");
			assert.strictEqual(aChanges[4].getChangeType(), "addColumn", "the creates are sorted afterwards");
			const oTable = Element.getElementById("view--mdcTable");
			const aColumns = oTable.getColumns();
			assert.strictEqual(aColumns.length, 2, `Expected number of MDC columns: ${2}`);
			assert.strictEqual(aColumns[0].getId(), "view--mdcTable--column3", `${sValueMsg}column3`);
			assert.strictEqual(aColumns[1].getId(), "view--mdcTable--column4", `${sValueMsg}column4`);
		});

		[[], [0, 2, 3, 4]].forEach(function(aBackendChanges) {
			var sName = "addSort/moveSort/removeSort/addGroup (custom aggregations)";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, function(assert) {
				return loadApplyCondenseChanges.call(this, "mdcSortingGrouping.json", 10, 3, assert).then(function(aRemainingChanges) {
					assert.strictEqual(aRemainingChanges[0].getChangeType(), "addGroup", "the remaining changes are of type addSort and addGroup");
					assert.strictEqual(aRemainingChanges[1].getChangeType(), "addSort", "the remaining changes are of type addSort and addGroup");
					assert.strictEqual(aRemainingChanges[2].getChangeType(), "addSort", "the remaining changes are of type addSort and addGroup");
					var aSorters = Element.getElementById("view--mdcTable").getSortConditions().sorters;
					assert.deepEqual(aSorters[0], {
						name: "sorter2",
						descending: false
					}, "the content of the first sorter is correct");
					assert.deepEqual(aSorters[1], {
						name: "sorter1",
						descending: true
					}, "the content of the second sorter is correct");
				});
			});
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
