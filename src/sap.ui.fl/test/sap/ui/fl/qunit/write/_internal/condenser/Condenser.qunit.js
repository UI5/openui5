/* global QUnit */

sap.ui.define([
	"delegates/TableDelegate",
	"rta/qunit/RtaQunitUtils",
	"sap/base/Log",
	"sap/ui/core/Control",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/core/util/reflection/JsControlTreeModifier",
	"sap/ui/core/Element",
	"sap/ui/fl/apply/_internal/changeHandlers/ChangeHandlerStorage",
	"sap/ui/fl/apply/_internal/changes/Applier",
	"sap/ui/fl/apply/_internal/changes/Reverter",
	"sap/ui/fl/apply/_internal/changes/Utils",
	"sap/ui/fl/apply/_internal/flexObjects/FlexObjectFactory",
	"sap/ui/fl/apply/_internal/flexObjects/States",
	"sap/ui/fl/changeHandler/MoveControls",
	"sap/ui/fl/write/_internal/condenser/Condenser",
	"sap/ui/fl/write/_internal/condenser/UIReconstruction",
	"sap/ui/fl/write/_internal/condenser/Utils",
	"sap/ui/fl/write/api/LocalResetAPI",
	"sap/ui/fl/Layer",
	"sap/ui/thirdparty/sinon-4"
], function(
	TableDelegate,
	RtaQunitUtils,
	Log,
	Control,
	XMLView,
	JsControlTreeModifier,
	Element,
	ChangeHandlerStorage,
	Applier,
	Reverter,
	ChangesUtils,
	FlexObjectFactory,
	States,
	MoveControls,
	Condenser,
	UIReconstruction,
	CondenserUtils,
	LocalResetAPI,
	Layer,
	sinon
) {
	"use strict";

	const sandbox = sinon.createSandbox();

	let oAppComponent;
	let oComponentContainer;
	const sReference = "sap.ui.rta.test";
	const sAffectedControlMgs = "Affected control under index";
	const sContainerElementsMsg = "Expected number of container elements: ";
	const sChangeTypeMsg = "Expected change type: ";
	const sPropertyMsg = "Expected property: ";
	const sValueMsg = "Expected value: ";

	const RENAME_FIELD_CHANGE_TYPE = "renameField";
	const HIDE_CHANGE_TYPE = "hideControl";
	const COMBINE_CHANGE_TYPE = "combineFields";
	const SPLIT_CHANGE_TYPE = "splitField";
	const PROPERTY_CHANGE_TYPE = "propertyChange";

	const sLocalSmartFormId = "idMain1--MainForm";
	const sCompanyCodeFieldId = "GeneralLedgerDocument.CompanyCode";
	const sVictimFieldId = "Victim";
	const sNameFieldId = "GeneralLedgerDocument.Name";
	const sComplexProperty01FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty01";
	const sComplexProperty02FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty02";
	const sComplexProperty03FieldId = "GeneralLedgerDocument_Header_AccountingDocumentKeyComplex_ComplexProperty03";

	function getControlSelectorId(sId) {
		return `Comp1---idMain1--${sId}`;
	}

	async function loadChangesFromPath(sPath, assert, iNumber) {
		const oResponse = await fetch(`test-resources/sap/ui/fl/qunit/testResources/condenser/${sPath}`);
		const aChangeDefinitions = await oResponse.json();
		const aChanges = [];
		aChangeDefinitions.forEach(function(oChangeDefinition) {
			oChangeDefinition.layer = Layer.VENDOR;
			aChanges.push(FlexObjectFactory.createFromFileContent(oChangeDefinition));
		});
		assert.equal(aChanges.length, iNumber, `Expected number of changes: ${iNumber}`);
		return aChanges;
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
		const mPropertyBag = {
			modifier: JsControlTreeModifier,
			appComponent: oAppComponent
		};

		return aChanges.reduce(function(oPreviousPromise, oChange) {
			return oPreviousPromise.then(function() {
				const oControl = JsControlTreeModifier.bySelector(oChange.getSelector(), mPropertyBag.appComponent);
				if (oControl) {
					return Applier.applyChangeOnControl(oChange, oControl, mPropertyBag);
				}
			});
		}, Promise.resolve());
	}

	function revertMultipleChanges(aChanges) {
		const mPropertyBag = {
			modifier: JsControlTreeModifier,
			appComponent: oAppComponent,
			reference: sReference
		};
		return Reverter.revertMultipleChanges([].concat(aChanges).reverse(), mPropertyBag);
	}

	function setPersistedState(aChanges, aIndicesForChangeState) {
		aIndicesForChangeState.forEach(function(iIndex) {
			aChanges[iIndex].setState(States.LifecycleState.PERSISTED);
		});
	}

	async function loadApplyCondenseChanges(sPath, iNumberInitialChanges, iExpectedNumberAfterCondense, assert, aIndicesForChangeState) {
		const aChanges = await loadChangesFromPath(sPath, assert, iNumberInitialChanges);
		this.aChanges = this.aChanges.concat(aChanges);
		setPersistedState(aChanges, aIndicesForChangeState || []);

		await applyChangeSequentially(aChanges);
		const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);

		assert.strictEqual(aRemainingChanges.length, iExpectedNumberAfterCondense, `Expected number of remaining changes: ${iExpectedNumberAfterCondense}`);

		const aDeletedChanges = aChanges.filter(function(oChange) {
			return !aRemainingChanges.some(function(oRemainingChange) {
				return oChange.getId() === oRemainingChange.getId();
			});
		});
		let iChangesFlaggedDelete = 0;
		aDeletedChanges.forEach(function(oDeletedChange) {
			if (oDeletedChange.condenserState === "delete") {
				iChangesFlaggedDelete++;
			}
		});
		assert.strictEqual(aDeletedChanges.length, iChangesFlaggedDelete, "filtered out changes have state 'delete'");

		let iChangesFlaggedSelectOrUpdate = 0;
		aRemainingChanges.forEach(function(oRemainingChange) {
			if (oRemainingChange.condenserState === "select" || oRemainingChange.condenserState === "update") {
				iChangesFlaggedSelectOrUpdate++;
			}
		});
		assert.strictEqual(aRemainingChanges.length, iChangesFlaggedSelectOrUpdate, "remaining changes have state 'select' or 'update'");

		this.aChanges = aRemainingChanges;
		return aRemainingChanges;
	}

	async function revertAndApplyNew() {
		await revertMultipleChanges(this.aChanges);
		await applyChangeSequentially(this.aChanges);
	}

	function waitForInitialize(oGroupElement) {
		return new Promise(function(resolve) {
			if (!oGroupElement.getLabelText()) {
				oGroupElement.getFields()[0].attachEventOnce("initialise", resolve);
			} else {
				resolve();
			}
		});
	}

	async function fetchLabels() {
		const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
		const aGroups = oSmartForm.getGroups();
		const aFirstGroupElements = aGroups[0].getGroupElements();
		await Promise.all([
			waitForInitialize(aFirstGroupElements[0]),
			waitForInitialize(aFirstGroupElements[1]),
			waitForInitialize(aFirstGroupElements[2])
		]);
		return {
			[sNameFieldId]: aFirstGroupElements[0].getLabelText(),
			[sVictimFieldId]: aFirstGroupElements[1].getLabelText(),
			[sCompanyCodeFieldId]: aFirstGroupElements[2].getLabelText()
		};
	}

	function checkInitialStateAfterRevert(assert, oLabels) {
		assert.ok(true, "after the test, the Initial UI is shown again");
		const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
		const aGroups = oSmartForm.getGroups();
		const aFirstGroupElements = aGroups[0].getGroupElements();
		assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
		assert.strictEqual(
			aFirstGroupElements[0].getId(),
			getControlSelectorId(sNameFieldId),
			getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId
		);
		assert.strictEqual(
			aFirstGroupElements[1].getId(),
			getControlSelectorId(sVictimFieldId),
			getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
		);
		assert.strictEqual(
			aFirstGroupElements[2].getId(),
			getControlSelectorId(sCompanyCodeFieldId),
			getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
		);
		if (oLabels) {
			assert.strictEqual(
				aFirstGroupElements[0].getLabelText(),
				oLabels[sNameFieldId],
				"the label is correct after revert"
			);
			assert.strictEqual(
				aFirstGroupElements[1].getLabelText(),
				oLabels[sVictimFieldId],
				"the label is correct after revert"
			);
			assert.strictEqual(
				aFirstGroupElements[2].getLabelText(),
				oLabels[sCompanyCodeFieldId],
				"the label is correct after revert"
			);
		}
		const aSecondGroupElements = aGroups[1].getGroupElements();
		assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
		assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`);
		assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 1)}BoundButton35`);
	}

	QUnit.module("Given an app with a SmartForm", {
		async before() {
			oComponentContainer = await RtaQunitUtils.renderTestAppAtAsync("qunit-fixture");
			oAppComponent = oComponentContainer.getComponentInstance();
		},
		async beforeEach() {
			this.aChanges = [];
			this.bSkipRevertOnEnd = false;
			try {
				this.oLabels = await fetchLabels();
			} catch (error) {
				this.bSkipLabelCheck = true;
			}
		},
		async afterEach(assert) {
			if (!this.bSkipRevertOnEnd) {
				await revertMultipleChanges(this.aChanges);
				checkInitialStateAfterRevert(assert, this.bSkipLabelCheck ? null : this.oLabels);
			}
			sandbox.restore();
		},
		after() {
			oComponentContainer.destroy();
		}
	}, function() {
		QUnit.test("multiple rename changes on multiple controls", async function(assert) {
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "renameChanges.json", 9, 3, assert);
			assert.strictEqual(aRemainingChanges[0].getText("fieldLabel"), "Doc Number", "Expected renamed field label: Doc Number");
			assert.strictEqual(aRemainingChanges[1].getText("fieldLabel"), "Company-Code", "Expected renamed field label: Company-Code");
			assert.strictEqual(aRemainingChanges[2].getText("fieldLabel"), "Button", "Expected renamed field label: Button");
		});

		QUnit.test("when (rename) changes have failed during the apply process", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("renameChanges.json", assert, 9);
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);
			// Get one of the changes that would normally be condensed
			const oFailedChange = this.aChanges.find(function(oChange) {
				return oChange.getId() === "id_1576490280160_42_renameField";
			});
			oFailedChange.markFailed();
			const aRemainingChanges = await Condenser.condense(oAppComponent, this.aChanges);
			assert.ok(aRemainingChanges.includes(oFailedChange), "then the failed change is not condensed");
			assert.strictEqual(aRemainingChanges.length, 4, "then there is one more remaining change");
			// for a proper revert the change has to be set to successfully applied again
			oFailedChange.markSuccessful();
		});

		QUnit.test("rename changes, then trigger condensing while another variant is active (= changes are reverted)", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("renameChanges.json", assert, 9);
			this.aChanges = this.aChanges.concat(aLoadedChanges);
			const aChanges = aLoadedChanges.splice(0);
			await applyChangeSequentially(aChanges);

			// Simulate changing the active variant - revert the applied changes
			this.bSkipRevertOnEnd = true;
			await revertMultipleChanges(this.aChanges);
			const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);
			assert.strictEqual(aRemainingChanges.length, 9, "Reverted changes are not condensed");
		});

		QUnit.test("multiple hide changes on the same control", async function(assert) {
			await loadApplyCondenseChanges.call(this, "hideChanges.json", 4, 1, assert);
		});

		QUnit.test("hide unhide on the same control and move on another control", async function(assert) {
			await loadApplyCondenseChanges.call(this, "hideUnhideMoveDifferentControls.json", 3, 1, assert);
		});

		QUnit.test("multiple reveal changes on the same control", async function(assert) {
			await loadApplyCondenseChanges.call(this, "unhideChanges.json", 4, 1, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 1", async function(assert) {
			await loadApplyCondenseChanges.call(this, "hideUnhideChanges_1.json", 4, 0, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 2", async function(assert) {
			await loadApplyCondenseChanges.call(this, "hideUnhideChanges_2.json", 4, 0, assert);
		});

		QUnit.test("multiple reveal and hide on the same control - 3", async function(assert) {
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "hideUnhideChanges_3.json", 11, 1, assert);
			assert.strictEqual(aRemainingChanges[0].getChangeType(), HIDE_CHANGE_TYPE, sChangeTypeMsg + HIDE_CHANGE_TYPE);
		});

		QUnit.test("multiple property changes on different controls and properties", async function(assert) {
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "propertyChanges.json", 10, 4, assert);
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

		QUnit.test("rename / combine / split", async function(assert) {
			this.bSkipLabelCheck = true;
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "renameSourceSelectorCombineRenameSplitChanges.json", 4, 3, assert);
			assert.strictEqual(aRemainingChanges[0].getChangeType(), COMBINE_CHANGE_TYPE, sChangeTypeMsg + COMBINE_CHANGE_TYPE);
			assert.strictEqual(aRemainingChanges[1].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
			assert.strictEqual(aRemainingChanges[2].getChangeType(), SPLIT_CHANGE_TYPE, sChangeTypeMsg + SPLIT_CHANGE_TYPE);
		});

		QUnit.test("add and move between two groups - field ends up in the first group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "addMoveTwoGroups.json", 5, 1, assert);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ Name, ComplexProperty01, Victim, Code ]
			assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 3);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sComplexProperty01FieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sComplexProperty01FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[3].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 3) + sCompanyCodeFieldId
			);

			// Initial UI [ Flexibility, Button35 ]
			// Target UI [ Flexibility, Button35 ]
			const aSecondGroupElements = aGroups[1].getGroupElements();
			assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
			assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`);
			assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 1)}BoundButton35`);
		});

		QUnit.test("add and move between two groups - field ends up in the second group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "addMoveTwoGroups2.json", 5, 2, assert);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ Name, Victim, Code ]
			assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
			);

			// Initial UI [ Flexibility, Button35 ]
			// Target UI [ Flexibility, ComplexProperty01, Button35 ]
			const aSecondGroupElements = aGroups[1].getGroupElements();
			assert.strictEqual(aSecondGroupElements.length, 3, sContainerElementsMsg + 3);
			assert.strictEqual(
				aSecondGroupElements[0].getId(),
				getControlSelectorId("Dates.SpecificFlexibility"),
				`${getMessage(sAffectedControlMgs, undefined, 0)}SpecificFlexibility`
			);
			assert.strictEqual(
				aSecondGroupElements[1].getId(),
				getControlSelectorId(sComplexProperty01FieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sComplexProperty01FieldId
			);
			assert.strictEqual(
				aSecondGroupElements[2].getId(),
				getControlSelectorId("Dates.BoundButton35"),
				`${getMessage(sAffectedControlMgs, undefined, 2)}BoundButton35`
			);
		});

		QUnit.test("rename / combine / rename / split", async function(assert) {
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "renameCombineRenameSplitChanges.json", 4, 4, assert);
			assert.strictEqual(aRemainingChanges[0].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
			assert.strictEqual(aRemainingChanges[1].getChangeType(), COMBINE_CHANGE_TYPE, sChangeTypeMsg + COMBINE_CHANGE_TYPE);
			assert.strictEqual(aRemainingChanges[2].getChangeType(), RENAME_FIELD_CHANGE_TYPE, sChangeTypeMsg + RENAME_FIELD_CHANGE_TYPE);
			assert.strictEqual(aRemainingChanges[3].getChangeType(), SPLIT_CHANGE_TYPE, sChangeTypeMsg + SPLIT_CHANGE_TYPE);
		});

		QUnit.test("move and add within one group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ Victim, Code, Amount, Name ]
			assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 4);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sComplexProperty01FieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sComplexProperty01FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[3].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 3) + sNameFieldId
			);
		});

		QUnit.test("move and add within one group and the add change is already persisted", async function(assert) {
			await loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert, [0]);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ Victim, Code, Amount, Name ]
			assert.strictEqual(aFirstGroupElements.length, 4, sContainerElementsMsg + 4);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sComplexProperty01FieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sComplexProperty01FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[3].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 3) + sNameFieldId
			);
		});

		QUnit.test("move and add within one group, then do a local reset (= delete all changes)", async function(assert) {
			await loadApplyCondenseChanges.call(this, "addMoveSameGroup.json", 3, 2, assert, [0, 1, 2]);

			this.bSkipRevertOnEnd = true;
			await LocalResetAPI.resetChanges(this.aChanges, oAppComponent);
			const aRemainingChanges = await Condenser.condense(oAppComponent, this.aChanges);

			assert.notOk(aRemainingChanges.length, "then the condenser does not return any changes after local reset");
			this.aChanges.forEach(function(oChange) {
				assert.strictEqual(oChange.condenserState, "delete", "then each change is marked for deletion by the condenser");
			});
			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI = Final UI [ Name, Victim, Code ]
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
			);
			assert.notOk(aFirstGroupElements[3], "new field is not on UI");
		});

		QUnit.test("move within one group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveFirstAndLastControlsWithinOneGroup.json", 8, 1, assert);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ Victim, Code, Name ]
			assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId
			);
		});

		QUnit.test("move to another group", async function(assert) {
			// Only one move - no condensing expected, only to ensure no errors
			// Field "Name" is moved from first to second group
			// [Name, Victim, Code] and [Flexibility, Button35] -> [Name, Code] and [Victim, Flexibility, Button35]
			const oErrorSpy = sandbox.spy(Log, "error");
			await loadApplyCondenseChanges.call(this, "singleMoveToAnotherGroup.json", 1, 1, assert);
			assert.ok(oErrorSpy.notCalled, "no error was logged during condensing");
		});

		QUnit.test("move to another group, then back in a different position", async function(assert) {
			// Field "Name" is moved from first to second group, then back to first group
			// [Name, Victim, Code] and [Flexibility, Button35]
			// -> [Name, Code] and [Victim, Flexibility, Button35]
			// -> [Name, Code, Victim] and [Flexibility, Button35]
			await loadApplyCondenseChanges.call(this, "moveToAnotherGroupThenBack.json", 2, 1, assert);
			const oChangeContent = this.aChanges[0].getContent();
			assert.strictEqual(oChangeContent.target.selector.id, "idMain1--GeneralLedgerDocument", "the target selector is correct");
			assert.strictEqual(oChangeContent.movedElements[0].targetIndex, 2, "the target index is correct");
		});

		QUnit.test("move from one group to another, then move within one group", async function(assert) {
			// All moves are expected to be condensed into one move to another group
			// [Name, Victim, Code] and [Flexibility, Button35]
			// -> [Name, Code] and [Flexibility, Button35, Victim]
			// -> [Name, Code] and [Flexibility, Victim, Button35]
			await loadApplyCondenseChanges.call(this, "moveToAnotherGroupThenWithinGroup.json", 2, 1, assert);
			const oChangeContent = this.aChanges[0].getContent();
			assert.strictEqual(oChangeContent.target.selector.id, "idMain1--Dates", "the target selector is correct");
		});

		QUnit.test("move twice within one group, then to another group", async function(assert) {
			// All moves are expected to be condensed into one move to another group
			// [Name, Victim, Code] and [Flexibility, Button35]
			// -> [Victim, Name, Code] and [Flexibility, Button35]
			// -> [Name, Code, Victim] and [Flexibility, Button35]
			// -> [Name, Code] and [Victim, Flexibility, Button35]
			await loadApplyCondenseChanges.call(this, "moveWithinGroupThenToAnotherGroup.json", 3, 1, assert);
			const oChangeContent = this.aChanges[0].getContent();
			assert.strictEqual(oChangeContent.source.selector.id, "idMain1--GeneralLedgerDocument", "the source selector is correct");
			assert.strictEqual(oChangeContent.target.selector.id, "idMain1--Dates", "the target selector is correct");
		});

		QUnit.test("move independently within one group (new move doesn't change the index of the persisted move)", async function(assert) {
			// Change (1): Move "Victim" from 1 to 0 -> persisted change
			// Change (2): Move "Code" from 2 to 1 -> new change
			// -> Result should not contain an "update" for Change (1), since its index doesn't change
			await loadApplyCondenseChanges.call(this, "moveIndependentlyWithinOneGroup.json", 2, 2, assert, [0]);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// UI after applying persisted change [ Victim, Name, Code ]
			// Target UI [ Victim, Code, Name ]
			assert.strictEqual(this.aChanges[0].getState(), States.LifecycleState.PERSISTED, "the persisted change is still persisted");
			assert.strictEqual(this.aChanges[0].condenserState, "select", "the persisted change is marked as 'selected' in the condenser");
			assert.strictEqual(this.aChanges[1].getState(), States.LifecycleState.NEW, "then the new move is a change in state NEW");
			assert.strictEqual(this.aChanges[1].condenserState, "select", "then the new change is marked as 'select' in the condenser");
			assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sCompanyCodeFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId
			);
		});

		QUnit.test("move within one group - one change throwing an error in getCondenserInfo", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("moveFirstAndLastControlsWithinOneGroup.json", assert, 8);
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);

			sandbox.stub(MoveControls, "getCondenserInfo")
			.onSecondCall()
			.throws()
			.callThrough();

			const aRemainingChanges = await Condenser.condense(oAppComponent, this.aChanges);
			assert.strictEqual(aRemainingChanges.length, 8, "the broken changes cause all the move changes to be returned");
		});

		[[], [0, 1, 2]].forEach(function(aBackendChanges) {
			let sName = "move within two groups";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, async function(assert) {
				await loadApplyCondenseChanges.call(this, "moveWithinTwoGroupsWithoutUnknowns.json", 30, 3, assert, aBackendChanges);
				await revertAndApplyNew.call(this);

				let aExpectedChangeOrder;
				if (aBackendChanges.length) {
					const aChangeStates = [];
					const aCondenserStates = [];
					// eslint-disable-next-line max-nested-callbacks
					this.aChanges.forEach(function(oChange) {
						aChangeStates.push(oChange.getState());
						aCondenserStates.push(oChange.condenserState);
					});
					assert.propEqual(
						aChangeStates,
						[States.LifecycleState.UPDATED, States.LifecycleState.UPDATED, States.LifecycleState.NEW],
						"all remaining changes have the correct change state"
					);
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

				// eslint-disable-next-line max-nested-callbacks
				const aActualChangeOrder = this.aChanges.map((oChange) => oChange.getId());
				// the changes on the groups are independent - the changes done first should also come first
				assert.deepEqual(aActualChangeOrder, aExpectedChangeOrder, "the order is correct");

				const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				const aGroups = oSmartForm.getGroups();
				const aFirstGroupElements = aGroups[0].getGroupElements();
				const aSecondGroupElements = aGroups[1].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Code, Victim, Name ]
				assert.strictEqual(aFirstGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(
					aFirstGroupElements[0].getId(),
					getControlSelectorId(sCompanyCodeFieldId),
					getMessage(sAffectedControlMgs, undefined, 0) + sCompanyCodeFieldId
				);
				assert.strictEqual(
					aFirstGroupElements[1].getId(),
					getControlSelectorId(sVictimFieldId),
					getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
				);
				assert.strictEqual(
					aFirstGroupElements[2].getId(),
					getControlSelectorId(sNameFieldId),
					getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId
				);
				// Initial UI [ Flexibility, Button35 ]
				// Target UI [ Button35, Flexibility ]
				assert.strictEqual(aSecondGroupElements.length, 2, sContainerElementsMsg + 2);
				assert.strictEqual(aSecondGroupElements[0].getId(), getControlSelectorId("Dates.BoundButton35"), `${getMessage(sAffectedControlMgs, undefined, 0)}BoundButton35`);
				assert.strictEqual(aSecondGroupElements[1].getId(), getControlSelectorId("Dates.SpecificFlexibility"), `${getMessage(sAffectedControlMgs, undefined, 1)}SpecificFlexibility`);
			});
		});

		QUnit.test("move within two groups with a backend change and different dependent selectors", async function(assert) {
			// Initial UI [ Name, Victim, Code ]
			// After backend change -> [Victim, Name, Code]
			// Change (43) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (46) -> Name from 1 to 2 -> [Victim, Code, Name]
			// Change (49) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (62) -> Name from 1 to 0 -> [Name, Victim, Code]
			// Change (66) -> Name from 0 to 1 -> [Victim, Name, Code] => No update compared to UI after backend change
			await loadApplyCondenseChanges.call(this, "moveBetweenTwoGroupsWithDependentSelectors.json", 6, 1, assert, [0]);
			await revertAndApplyNew.call(this);

			const aChangeStates = [];
			const aCondenserStates = [];
			this.aChanges.forEach(function(oChange) {
				aChangeStates.push(oChange.getState());
				aCondenserStates.push(oChange.condenserState);
			});
			assert.propEqual(aChangeStates, [States.LifecycleState.NEW], "the remaining change has the correct change state");
			assert.propEqual(aCondenserStates, ["select"], "the remaining change has the correct condenser state");
		});

		QUnit.test("move within two groups without a backend change and different dependent selectors", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveBetweenTwoGroupsWithDependentSelectors.json", 6, 1, assert);
			await revertAndApplyNew.call(this);

			const aChangeStates = [];
			const aCondenserStates = [];
			this.aChanges.forEach(function(oChange) {
				aChangeStates.push(oChange.getState());
				aCondenserStates.push(oChange.condenserState);
			});
			assert.propEqual(aChangeStates, [States.LifecycleState.NEW], "the remaining change has the correct change state");
			assert.propEqual(aCondenserStates, ["select"], "the remaining change has the correct condenser state");
		});

		QUnit.test("move with no difference at the end within one group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveToInitialUiReconstruction.json", 7, 0, assert);
		});

		QUnit.test("move with no difference at the end within two groups", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveBetweenTwoGroups.json", 19, 0, assert);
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
				const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				const aGroups = oSmartForm.getGroups();
				const aFirstGroupElements = aGroups[0].getGroupElements();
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
			let sName = "add / move within one group";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, async function(assert) {
				await loadApplyCondenseChanges.call(this, "addMoveChanges.json", 29, 3, assert, aBackendChanges);
				await revertAndApplyNew.call(this);

				if (aBackendChanges.length) {
					const aChangeStates = [];
					const aCondenserStates = [];
					// eslint-disable-next-line max-nested-callbacks
					this.aChanges.forEach(function(oChange) {
						aChangeStates.push(oChange.getState());
						aCondenserStates.push(oChange.condenserState);
					});
					assert.propEqual(
						aChangeStates,
						[States.LifecycleState.PERSISTED, States.LifecycleState.PERSISTED, States.LifecycleState.PERSISTED],
						"all remaining changes have change state 'PERSISTED'"
					);
					assert.propEqual(
						aCondenserStates,
						["update", "update", "update"],
						"all remaining changes have condenser state 'update' - no position changed on the UI"
					);
				}

				const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				const aGroups = oSmartForm.getGroups();
				const aFirstGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Name, Victim, Code, ComplexProperty03, ComplexProperty02, ComplexProperty01 ]
				assert.strictEqual(aFirstGroupElements.length, 6, sContainerElementsMsg + 6);
				assert.strictEqual(
					aFirstGroupElements[0].getId(),
					getControlSelectorId(sNameFieldId),
					getMessage(sAffectedControlMgs, undefined, 0) + sNameFieldId
				);
				assert.strictEqual(
					aFirstGroupElements[1].getId(),
					getControlSelectorId(sVictimFieldId),
					getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
				);
				assert.strictEqual(
					aFirstGroupElements[2].getId(),
					getControlSelectorId(sCompanyCodeFieldId),
					getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
				);
				assert.strictEqual(
					aFirstGroupElements[3].getId(),
					getControlSelectorId(sComplexProperty03FieldId),
					getMessage(sAffectedControlMgs, undefined, 3) + sComplexProperty03FieldId
				);
				assert.strictEqual(
					aFirstGroupElements[4].getId(),
					getControlSelectorId(sComplexProperty02FieldId),
					getMessage(sAffectedControlMgs, undefined, 4) + sComplexProperty02FieldId
				);
				assert.strictEqual(
					aFirstGroupElements[5].getId(),
					getControlSelectorId(sComplexProperty01FieldId),
					getMessage(sAffectedControlMgs, undefined, 5) + sComplexProperty01FieldId
				);
			});
		});

		[[], [0, 1, 2, 3, 5]].forEach(function(aBackendChanges) {
			let sName = "rename and move together";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, async function(assert) {
				await loadApplyCondenseChanges.call(this, "renameMoveChanges.json", 8, 3, assert, aBackendChanges);
				await revertAndApplyNew.call(this);

				const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
				const aGroups = oSmartForm.getGroups();
				const aGroupElements = aGroups[0].getGroupElements();
				// Initial UI [ Name, Victim, Code ]
				// Target UI [ Victim, Name, Code ]
				assert.strictEqual(aGroupElements.length, 3, sContainerElementsMsg + 3);
				assert.strictEqual(
					aGroupElements[0].getId(),
					getControlSelectorId(sVictimFieldId),
					getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
				);
				assert.strictEqual(
					aGroupElements[1].getId(),
					getControlSelectorId(sNameFieldId),
					getMessage(sAffectedControlMgs, undefined, 1) + sNameFieldId
				);
				assert.strictEqual(
					aGroupElements[2].getId(),
					getControlSelectorId(sCompanyCodeFieldId),
					getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
				);

				assert.strictEqual(aGroupElements[1].getLabel(), "Number", "Expected renamed field label: Number");
				assert.strictEqual(aGroupElements[2].getLabel(), "Code", "Expected renamed field label: Code");
			});
		});

		QUnit.test("various index and non-index related changes together", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mixOfIndexRelatedAndNonIndexRelatedChanges.json", 41, 10, assert, [0, 1]);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const aFirstGroupElements = aGroups[0].getGroupElements();
			// Initial UI [ Name, Victim, Code ]
			// Target UI [ ComplexProperty03, Victim, Name, ComplexProperty02, ComplexProperty01, Code]
			assert.strictEqual(aFirstGroupElements.length, 6, sContainerElementsMsg + 6);
			assert.strictEqual(
				aFirstGroupElements[0].getId(),
				getControlSelectorId(sComplexProperty03FieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sComplexProperty03FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[1].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sVictimFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[2].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sNameFieldId
			);
			assert.strictEqual(
				aFirstGroupElements[3].getId(),
				getControlSelectorId(sComplexProperty02FieldId),
				getMessage(sAffectedControlMgs, undefined, 3) + sComplexProperty02FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[4].getId(),
				getControlSelectorId(sComplexProperty01FieldId),
				getMessage(sAffectedControlMgs, undefined, 4) + sComplexProperty01FieldId
			);
			assert.strictEqual(
				aFirstGroupElements[5].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 5) + sCompanyCodeFieldId
			);

			assert.strictEqual(this.aChanges[0].getId(), "id_1579612178492_42_moveControls", "the first move change is still first");
		});

		// only non-index relevant changes get condensed
		QUnit.test("various index and non-index related changes together with non-classified", async function(assert) {
			await ChangeHandlerStorage.registerChangeHandlersForControl("sap.ui.comp.smartform.GroupElement", {
				unclassified: {
					completeChangeContent: sandbox.stub(),
					applyChange: sandbox.stub(),
					revertChange: sandbox.stub()
				}
			});
			await loadApplyCondenseChanges.call(this, "mixIndexNonIndexUnclassified.json", 41, 27, assert, []);
		});

		QUnit.test("move between different aggregations", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveDifferentAggregations.json", 9, 2, assert);
			await revertAndApplyNew.call(this);

			const oBar = oAppComponent.byId("idMain1--bar");
			const aContentLeft = oBar.getContentLeft();
			const aContentMiddle = oBar.getContentMiddle();
			const aContentRight = oBar.getContentRight();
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

		// only non-index relevant changes get condensed
		QUnit.test("mix of changes with changes without (currently) existing control", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("mixIndexNonIndexNonExisting.json", assert, 8);
			aLoadedChanges[2].markFinished();
			aLoadedChanges[6].markFinished();
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);

			const aRemainingChanges = await Condenser.condense(oAppComponent, this.aChanges);
			assert.strictEqual(aRemainingChanges.length, 7, `Expected number of remaining changes: ${7}`);
		});

		QUnit.test("mix of changes with unsupported Flex Objects in between", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("mixOfIndexRelatedAndNonIndexRelatedChanges.json", assert, 41);
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);

			// mix in some objects that are not of type sap.ui.fl.apply._internal.flexObjects.UIChange
			const aChanges = [].concat(this.aChanges);
			const oDeletedVariant1 = FlexObjectFactory.createFromFileContent(({
				fileName: "someOtherFlexObject1",
				layer: Layer.CUSTOMER,
				fileType: "variant",
				reference: sReference
			}));
			oDeletedVariant1.markForDeletion();
			aChanges.splice(0, 0, oDeletedVariant1);
			aChanges.splice(20, 0, FlexObjectFactory.createFromFileContent(({
				fileName: "someOtherFlexObject2",
				layer: Layer.CUSTOMER,
				fileType: "variant",
				reference: sReference
			})));
			aChanges.splice(30, 0, FlexObjectFactory.createFromFileContent(({
				fileName: "someOtherFlexObject3",
				layer: Layer.CUSTOMER,
				fileType: "variant",
				reference: sReference
			})));

			const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);
			assert.strictEqual(
				aRemainingChanges.length,
				12,
				"The deleted variant is removed by the condenser, expected number of remaining changes: 12"
			);
			assert.strictEqual(aRemainingChanges[3].getId(), "someOtherFlexObject2", "the non UI Change was sorted correctly");
			assert.strictEqual(aRemainingChanges[4].getId(), "someOtherFlexObject3", "the non UI Change was sorted correctly");
		});

		QUnit.test("Annotation Changes", async function(assert) {
			const oAnnotationChange1 = FlexObjectFactory.createFromFileContent(({
				changeType: "annotationChange1",
				fileName: "annotationChange1",
				layer: Layer.CUSTOMER,
				content: { annotationPath: "myFancyAnnotationPath", value: "myFancyValue" },
				fileType: "annotation_change",
				reference: sReference,
				selector: { serviceUrl: "myFancyServiceUrl" }
			}));
			const oAnnotationChange2 = FlexObjectFactory.createFromFileContent(({
				changeType: "annotationChange1",
				fileName: "annotationChange2",
				layer: Layer.CUSTOMER,
				content: { annotationPath: "myFancyAnnotationPath", value: "myFancyValue" },
				fileType: "annotation_change",
				reference: sReference,
				selector: { serviceUrl: "myFancyServiceUrl" }
			}));
			const oAnnotationChange3 = FlexObjectFactory.createFromFileContent(({
				changeType: "annotationChange2",
				fileName: "annotationChange3",
				layer: Layer.CUSTOMER,
				content: { annotationPath: "myFancyAnnotationPath", value: "myFancyValue" },
				fileType: "annotation_change",
				reference: sReference,
				selector: { serviceUrl: "myFancyServiceUrl" }
			}));

			const aRemainingChanges = await Condenser.condense(
				oAppComponent,
				[oAnnotationChange1, oAnnotationChange2, oAnnotationChange3]
			);
			assert.strictEqual(aRemainingChanges.length, 2, "only two changes remain");
			assert.strictEqual(aRemainingChanges[0].getId(), "annotationChange2", "the newer duplicate change remains");
			assert.strictEqual(aRemainingChanges[1].getId(), "annotationChange3", "the unique change remains");
		});

		QUnit.test("app descriptor changes", async function(assert) {
			const oAppDescriptorChange1 = FlexObjectFactory.createFromFileContent(({
				appDescriptorChange: true,
				changeType: "appdescr_app_setTitle",
				fileName: "appDescriptorChange1",
				layer: Layer.CUSTOMER,
				fileType: "change",
				reference: sReference
			}));
			const oAppDescriptorChange2 = FlexObjectFactory.createFromFileContent(({
				appDescriptorChange: true,
				changeType: "appdescr_app_setTitle",
				fileName: "appDescriptorChange2",
				layer: Layer.CUSTOMER,
				fileType: "change",
				reference: sReference
			}));
			const oAppDescriptorChange3 = FlexObjectFactory.createFromFileContent(({
				appDescriptorChange: true,
				changeType: "appdescr_app_notSupportedForCondensing",
				fileName: "appDescriptorChange3",
				layer: Layer.CUSTOMER,
				fileType: "change",
				reference: sReference
			}));

			const aRemainingChanges = await Condenser.condense(
				oAppComponent,
				[oAppDescriptorChange1, oAppDescriptorChange2, oAppDescriptorChange3]
			);
			assert.strictEqual(aRemainingChanges.length, 2, "only two changes remain");
			assert.strictEqual(
				aRemainingChanges[0].getId(),
				"appDescriptorChange2",
				"the newer supported app descriptor change remains"
			);
			assert.strictEqual(
				aRemainingChanges[1].getId(),
				"appDescriptorChange3",
				"the unsupported app descriptor change is not removed by the condenser"
			);
		});

		QUnit.test("mix of UI changes and app descriptor changes", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("mixOfIndexRelatedAndNonIndexRelatedChanges.json", assert, 41);
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);

			const aChanges = [].concat(this.aChanges);
			aChanges.splice(20, 0, FlexObjectFactory.createFromFileContent(({
				appDescriptorChange: true,
				changeType: "appdescr_app_setTitle",
				fileName: "appDescriptorChange1",
				layer: Layer.CUSTOMER,
				fileType: "change",
				reference: sReference
			})));
			aChanges.splice(30, 0, FlexObjectFactory.createFromFileContent(({
				appDescriptorChange: true,
				changeType: "appdescr_app_setTitle",
				fileName: "appDescriptorChange2",
				layer: Layer.CUSTOMER,
				fileType: "change",
				reference: sReference
			})));

			const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);
			assert.strictEqual(
				aRemainingChanges.length,
				11,
				"One app descriptor change is removed by the condenser, expected number of remaining changes: 11"
			);
		});

		QUnit.test("mix of not applied changes in between", async function(assert) {
			const aLoadedChanges = await loadChangesFromPath("mixOfIndexRelatedAndNonIndexRelatedChanges.json", assert, 41);
			this.aChanges = aLoadedChanges;
			await applyChangeSequentially(aLoadedChanges);

			// mix in some objects that are not applied
			const aChanges = [].concat(this.aChanges);
			aChanges.splice(0, 0, FlexObjectFactory.createFromFileContent(({
				fileName: "idRename0",
				layer: Layer.CUSTOMER,
				changeType: "renameField",
				reference: sReference,
				selector: {
					id: "idMain1--Victim",
					idIsLocal: true
				}
			})));
			aChanges.splice(20, 0, FlexObjectFactory.createFromFileContent(({
				fileName: "idRename1",
				layer: Layer.CUSTOMER,
				changeType: "renameField",
				reference: sReference,
				selector: {
					id: "idMain1--Victim",
					idIsLocal: true
				}
			})));

			const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);
			assert.strictEqual(aRemainingChanges.length, 12, `Expected number of remaining changes: ${12}`);
			assert.strictEqual(aRemainingChanges[0].getId(), "idRename0", "the not applied UI Change was sorted correctly");
			assert.deepEqual(aRemainingChanges[4].getId(), "idRename1", "the not applied UI Change was sorted correctly");
		});

		QUnit.test("calling Condenser twice in one session", async function(assert) {
			await loadApplyCondenseChanges.call(this, "moveToInitialUiReconstruction.json", 7, 0, assert);
			await loadApplyCondenseChanges.call(this, "moveWithinTwoGroupsWithoutUnknowns.json", 30, 3, assert);
		});

		QUnit.test("create groups and move fields inside, then changing field order inside the new group", async function(assert) {
			await loadApplyCondenseChanges.call(this, "createGroupsAndMoveFields.json", 6, 5, assert);
			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();

			const aGroupElements0 = aGroups[0].getGroupElements();
			assert.strictEqual(aGroupElements0.length, 2, sContainerElementsMsg + 2);
			assert.strictEqual(
				aGroupElements0[0].getId(),
				getControlSelectorId(sCompanyCodeFieldId),
				getMessage(sAffectedControlMgs, undefined, 2) + sCompanyCodeFieldId
			);
			assert.strictEqual(
				aGroupElements0[1].getId(),
				getControlSelectorId(sNameFieldId),
				getMessage(sAffectedControlMgs, undefined, 1) + sNameFieldId
			);

			const aGroupElements1 = aGroups[1].getGroupElements();
			assert.strictEqual(aGroupElements1.length, 1, sContainerElementsMsg + 1);
			assert.strictEqual(
				aGroupElements1[0].getId(),
				getControlSelectorId("Dates.BoundButton35"),
				`${getMessage(sAffectedControlMgs, undefined, 1)}Dates.BoundButton35`
			);

			const aGroupElements2 = aGroups[2].getGroupElements();
			assert.strictEqual(aGroupElements2.length, 1, sContainerElementsMsg + 1);
			assert.strictEqual(
				aGroupElements2[0].getId(),
				getControlSelectorId(sVictimFieldId),
				getMessage(sAffectedControlMgs, undefined, 0) + sVictimFieldId
			);

			const aGroupElements3 = aGroups[3].getGroupElements();
			assert.strictEqual(aGroupElements3.length, 1, sContainerElementsMsg + 1);
			assert.strictEqual(
				aGroupElements3[0].getId(),
				getControlSelectorId("Dates.SpecificFlexibility"),
				getMessage(sAffectedControlMgs, undefined, 0) + getControlSelectorId("Dates.SpecificFlexibility")
			);
		});

		QUnit.test("add a field, create a group, add a field to it and move the first field into the created group", async function(assert) {
			const aRemainingChanges = await loadApplyCondenseChanges.call(this, "addFieldMoveIntoCreatedGroup.json", 4, 4, assert);

			// the addGroup change must come before any change adding/moving a field into that new group,
			// otherwise the control dependency of those changes cannot be resolved on the next reload
			const iAddGroupIndex = aRemainingChanges.findIndex((oChange) => {
				return oChange.getChangeType() === "addGroup";
			});
			aRemainingChanges.forEach((oChange, iIndex) => {
				const oContent = oChange.getContent();
				const sTargetContainerId = oChange.getChangeType() === "moveControls"
					? oContent.target.selector.id
					: oChange.getSelector().id;
				if (sTargetContainerId === "idMain1--id-1775638406855-153") {
					assert.ok(
						iIndex > iAddGroupIndex,
						`change '${oChange.getChangeType()}' targeting the created group is sorted after the addGroup change`
					);
				}
			});

			await revertAndApplyNew.call(this);

			const oSmartForm = oAppComponent.byId(sLocalSmartFormId);
			const aGroups = oSmartForm.getGroups();
			const oCreatedGroup = aGroups[aGroups.length - 1];
			const aCreatedGroupElements = oCreatedGroup.getGroupElements();
			assert.strictEqual(aCreatedGroupElements.length, 2, sContainerElementsMsg + 2);
		});
	});

	QUnit.module("Given an app with controls with templates", {
		async before() {
			oComponentContainer = await RtaQunitUtils.renderRuntimeAuthoringAppAt("qunit-fixture");
		},
		beforeEach() {
			this.aChanges = [];
		},
		async afterEach() {
			await revertMultipleChanges(this.aChanges);
			sandbox.restore();
		},
		after() {
			oComponentContainer.destroy();
		}
	}, function() {
		QUnit.test("rename, hide/unhide and move in a template", function(assert) {
			return loadApplyCondenseChanges.call(this, "templateChanges.json", 12, 4, assert).then(function(aRemainingChanges) {
				const sRenameChangeType = "rename";
				const sMoveChangeType = "moveControls";
				assert.strictEqual(aRemainingChanges[0].getChangeType(), sRenameChangeType, sChangeTypeMsg + sRenameChangeType);
				assert.strictEqual(aRemainingChanges[1].getChangeType(), sRenameChangeType, sChangeTypeMsg + sRenameChangeType);
				assert.strictEqual(aRemainingChanges[2].getChangeType(), HIDE_CHANGE_TYPE, sChangeTypeMsg + HIDE_CHANGE_TYPE);
				assert.strictEqual(aRemainingChanges[3].getChangeType(), sMoveChangeType, sChangeTypeMsg + sMoveChangeType);
			});
		});
	});

	QUnit.module("Given an ObjectPageLayout", {
		async before() {
			const oView = await XMLView.create({
				viewName: "sap.ui.fl.testResources.condenser.ObjectPageLayout",
				id: "myView"
			});
			oAppComponent = RtaQunitUtils.createAndStubAppComponent(sinon, "ObjectPageComponentId", undefined, oView);
		},
		beforeEach() {
			this.aChanges = [];
		},
		async afterEach() {
			await revertMultipleChanges(this.aChanges);
			sandbox.restore();
		},
		after() {
			oAppComponent._restoreGetAppComponentStub();
			oAppComponent.destroy();
		}
	}, function() {
		[true, false].forEach(function(bPersistedChanges) {
			const sName = `addIFrame and updateIFrame together${bPersistedChanges ? " with some persisted changes" : ""}`;
			QUnit.test(sName, async function(assert) {
				const aPersistedChanges = bPersistedChanges ? [0, 1, 2, 3] : [];
				const aRemainingChanges = await loadApplyCondenseChanges.call(this, "addIFrameUpdateIFrame.json", 7, 3, assert, aPersistedChanges);
				assert.strictEqual(
					aRemainingChanges[0].condenserState,
					bPersistedChanges ? "update" : "select",
					"the condenser state is set correctly"
				);
				assert.strictEqual(
					aRemainingChanges[0].getState(),
					bPersistedChanges ? States.LifecycleState.UPDATED : States.LifecycleState.NEW,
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
					bPersistedChanges ? States.LifecycleState.UPDATED : States.LifecycleState.NEW,
					"the lifecycle state is set correctly"
				);
				assert.strictEqual(aRemainingChanges[1].getContent().url, "https://www.example.com", "the url got updated");
				assert.strictEqual(aRemainingChanges[1].getContent().height, "200px", "the height got updated");
				assert.strictEqual(aRemainingChanges[1].getContent().width, "16rem", "the width got updated");
			});
		});

		QUnit.test("only updateIFrame without addIFrame", async function(assert) {
			// Simulate having the addIFrame not part of the Condenser, e.g. because it's in an already active version
			const aLoadedChanges = await loadChangesFromPath("updateIFrame.json", assert, 4);
			this.aChanges = this.aChanges.concat(aLoadedChanges);
			await applyChangeSequentially(this.aChanges);
			const aChanges = this.aChanges.slice(1);

			const aRemainingChanges = await Condenser.condense(oAppComponent, aChanges);
			assert.strictEqual(aRemainingChanges.length, 1, "the updates are condensed to 1 change");
			const oContent = aRemainingChanges[0].getContent();
			assert.strictEqual(oContent.height, "100px", "the height is correct");
			assert.strictEqual(oContent.url, "https://www.example.com", "the url is correct");
			assert.strictEqual(oContent.width, "10rem", "the width is correct");
		});

		[true, false].forEach(function(bPersistedChanges) {
			const sName = `addIFrame and updateIFrame together + unclassified changes${bPersistedChanges ? " with some persisted changes" : ""}`;
			QUnit.test(sName, async function(assert) {
				const aPersistedChanges = bPersistedChanges ? [0, 1, 2, 3] : [];
				await ChangeHandlerStorage.registerChangeHandlersForControl("sap.uxap.ObjectPageSection", {
					unclassified: {
						completeChangeContent: sandbox.stub(),
						applyChange: sandbox.stub(),
						revertChange: sandbox.stub()
					}
				});
				const aRemainingChanges = await loadApplyCondenseChanges.call(this, "addIFrameUpdateIFrameUnclassified.json", 9, 5, assert, aPersistedChanges);

				assert.strictEqual(
					aRemainingChanges[0].condenserState,
					bPersistedChanges ? "update" : "select",
					"the condenser state is set correctly"
				);
				assert.strictEqual(aRemainingChanges[0].getContent().url, "https://www.example.com", "the url got updated");
				assert.strictEqual(aRemainingChanges[0].getContent().height, "100px", "the height got updated");
				assert.strictEqual(aRemainingChanges[0].getContent().width, "10rem", "the width got updated");

				assert.strictEqual(
					aRemainingChanges[1].condenserState,
					bPersistedChanges ? "update" : "select",
					"the condenser state is set correctly"
				);
				assert.strictEqual(aRemainingChanges[1].getContent().url, "https://www.example.com", "the url got updated");
				assert.strictEqual(aRemainingChanges[1].getContent().height, "200px", "the height got updated");
				assert.strictEqual(aRemainingChanges[1].getContent().width, "16rem", "the width got updated");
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
			this.oAppComponent = RtaQunitUtils.createAndStubAppComponent(sandbox, sReference);
			this.aChanges = [
				{ name: "column0", classification: "move", index: 1, table: this.oTable },
				{ name: "newColumn", classification: "create", index: 1, table: this.oTable },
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
				sContainer === this.oTable.getId() ? ["column1", "newColumn", "column0", "column2"] : ["secondColumn"]
			));
			this.oSortStub = sandbox.stub(UIReconstruction, "sortIndexRelatedChanges");
			this.oSortStub.callsFake((mReconstructions, aInfos) => {
				// Exercise a successful adjusted container before an invalid later reconstruction.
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
			sandbox.restore();
		}
	}, function() {
		for (const sState of [States.LifecycleState.NEW, States.LifecycleState.PERSISTED, States.LifecycleState.UPDATED]) {
			QUnit.test(`restores original content and revert data after a later container fails (${sState})`, async function(assert) {
				this.aChanges.forEach((oChange) => oChange.setState(sState));
				const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
				assert.ok(this.oSetIndexSpy.calledWith(this.aChanges[1], 2), "the first container committed an adjusted insertion index");
				assert.ok(this.oSetRevertIndexSpy.called, "the first container committed revert indices");
				assert.ok(this.oLogSpy.calledWithMatch(/no correct sorting found/), "the later container failed reconstruction");
				assert.deepEqual(aReducedChanges, this.aChanges, "fallback retains every original instance in its original order");
				assert.deepEqual(aReducedChanges.map((oChange) => oChange.getContent().index), [1, 1, 0],
					"all original indices are restored");
				const aColumns = ["column0", "column1", "column2"];
				for (const oChange of aReducedChanges.slice(0, 2)) {
					const oContent = oChange.getContent();
					if (oChange.getChangeType() === "move") {
						aColumns.splice(aColumns.indexOf(oContent.name), 1);
					}
					aColumns.splice(oContent.index, 0, oContent.name);
				}
				assert.deepEqual(aColumns, ["column1", "newColumn", "column0", "column2"], "fallback replay preserves the target UI");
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

		QUnit.test("retains adjusted content and revert data when all containers succeed", async function(assert) {
			this.oSortStub.callsFake((mReconstructions, aInfos) => this.oSortStub.wrappedMethod(mReconstructions, aInfos));
			const aReducedChanges = await Condenser.condense(this.oAppComponent, this.aChanges);
			assert.notOk(this.oLogSpy.called, "no reconstruction failed");
			assert.deepEqual(aReducedChanges.map((oChange) => oChange.getId()), ["rollback_1", "rollback_0", "rollback_2"],
				"the validated replay order is retained");
			assert.deepEqual(aReducedChanges.map((oChange) => oChange.getContent().index), [2, 2, 0],
				"adjusted insertion indices are retained");
			assert.strictEqual(this.aChanges[0].getRevertData().index.value, 0, "the simulated revert index is retained");
		});
	});

	QUnit.module("Given a mdc Table", {
		async before() {
			// to avoid a timing issue this has to be stubbed before the Table is loaded
			sandbox.stub(TableDelegate, "fetchProperties").resolves(Array.from({ length: 14 }, function(_, iIndex) {
				return { key: `column${iIndex}`, label: `Column ${iIndex}`, dataType: "String" };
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
		async afterEach(assert) {
			await revertMultipleChanges(this.aChanges);

			assert.ok(true, "after the test, the Initial UI is shown again");
			const oTable = Element.getElementById("view--mdcTable");
			const aColumns = oTable.getColumns();
			assert.strictEqual(aColumns.length, 3, `Expected number of MDC columns: ${3}`);
			assert.strictEqual(aColumns[0].getId(), "view--mdcTable--column0", `${sValueMsg}column0`);
			assert.strictEqual(aColumns[1].getId(), "view--mdcTable--column1", `${sValueMsg}column1`);
			assert.strictEqual(aColumns[2].getId(), "view--mdcTable--column2", `${sValueMsg}column2`);
		},
		after() {
			oAppComponent._restoreGetAppComponentStub();
			oAppComponent.destroy();
			sandbox.restore();
		}
	}, function() {
		// MDC Table move
		QUnit.test("move columns with no difference at the end", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mdcMoveChanges_1.json", 8, 0, assert);
		});

		QUnit.test("move columns within one container", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mdcMoveChanges_2.json", 5, 1, assert);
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
						content: { key: mChange.key, index: mChange.index },
						selector: { id: oTable.getId(), idIsLocal: false },
						layer: Layer.VENDOR
					});
				});
				if (mScenario.persisted) {
					setPersistedState(this.aChanges, this.aChanges.map((oChange, iIndex) => iIndex));
				}
				await applyChangeSequentially(this.aChanges);
				assert.deepEqual(oTable.getColumns().map((oColumn) => oColumn.getPropertyKey()), aExpectedKeys, "the original changes produce the expected order");

				this.aChanges = await Condenser.condense(oAppComponent, this.aChanges);
				assert.strictEqual(this.aChanges.length, mScenario.columnCount - 2, "the necessary add and move changes remain");
				await revertMultipleChanges(this.aChanges);
				assert.deepEqual(oTable.getColumns().map((oColumn) => oColumn.getPropertyKey()), ["column0", "column1", "column2"], "condensed revert data restores the initial order");

				// Reload the serialized changes, as when opening a saved variant in another tab.
				this.aChanges = this.aChanges.map((oChange) => FlexObjectFactory.createFromFileContent(oChange.convertToFileContent()));
				await applyChangeSequentially(this.aChanges);
				assert.deepEqual(oTable.getColumns().map((oColumn) => oColumn.getPropertyKey()), aExpectedKeys, "replaying the saved changes preserves the column order");
			});
		});

		// MDC Table only remove => 2 remove changes stay
		QUnit.test("remove columns on multiple controls", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mdcRemoveChanges.json", 2, 2, assert);
		});

		// MDC Table: combination of move and remove => only remove change stays
		QUnit.test("move / remove columns", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mdcMoveRemoveChanges.json", 6, 1, assert);
			await revertAndApplyNew.call(this);

			const oTable = Element.getElementById("view--mdcTable");
			const aColumns = oTable.getColumns();
			assert.strictEqual(aColumns.length, 2, `Expected number of MDC columns: ${2}`);
			assert.strictEqual(aColumns[0].getId(), "view--mdcTable--column0", `${sValueMsg}column0`);
			assert.strictEqual(aColumns[1].getId(), "view--mdcTable--column2", `${sValueMsg}column2`);
		});

		// MDC Table: combination of add, move and remove => no change stays at the end
		QUnit.test("add / move / remove columns with no difference at the end", async function(assert) {
			await loadApplyCondenseChanges.call(this, "mdcAddMoveRemoveChanges.json", 7, 0, assert);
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
			let sName = "addSort/moveSort/removeSort/addGroup (custom aggregations)";
			if (aBackendChanges.length) {
				sName += " with some backend changes";
			}
			QUnit.test(sName, async function(assert) {
				const aChanges = await loadApplyCondenseChanges.call(this, "mdcSortingGrouping.json", 10, 3, assert);

				assert.strictEqual(aChanges[0].getChangeType(), "addGroup", "the remaining changes are of type addSort and addGroup");
				assert.strictEqual(aChanges[1].getChangeType(), "addSort", "the remaining changes are of type addSort and addGroup");
				assert.strictEqual(aChanges[2].getChangeType(), "addSort", "the remaining changes are of type addSort and addGroup");
				const aSorters = Element.getElementById("view--mdcTable").getSortConditions().sorters;
				assert.deepEqual(aSorters[0], {
					key: "sorter2",
					/**
					 * @deprecated As of version 1.124.0
					 */
					name: "sorter2",
					descending: false
				}, "the content of the first sorter is correct");
				assert.deepEqual(aSorters[1], {
					key: "sorter1",
					/**
				 	* @deprecated As of version 1.124.0
				 	*/
					name: "sorter1",
					descending: true
				}, "the content of the second sorter is correct");
			});
		});
	});

	QUnit.module("Given some variant related flex objects", {
		beforeEach() {
			oAppComponent = RtaQunitUtils.createAndStubAppComponent(sandbox, "appComponentId");
		},
		afterEach() {
			sandbox.restore();
			oAppComponent.destroy();
		}
	}, function() {
		QUnit.test("When there are multiple variant management and variant changes", async function(assert) {
			const aFlexObjects = await loadChangesFromPath("variantChanges.json", assert, 17);
			const aRemainingChanges = await Condenser.condense(oAppComponent, aFlexObjects);
			assert.strictEqual(aRemainingChanges.length, 9, "only 9 changes remain");

			const aFileNames = aRemainingChanges.map((oChange) => oChange.getId());
			assert.ok(aFileNames.indexOf("id_1570000000000_2_setDefault") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_4_setDefault") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_5_setDefault") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_2_setVisible") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_3_setVisible") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_3_setFavorite") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_2_setTitle") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_3_setTitle") > -1, "the change is still there");
			assert.ok(aFileNames.indexOf("id_1570000000000_3_setContexts") > -1, "the change is still there");
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
