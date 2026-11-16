/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/base/util/restricted/_isEqual",
	"sap/base/util/each",
	"sap/base/util/ObjectPath",
	"sap/ui/fl/changeHandler/condenser/Classification",
	"sap/ui/fl/write/_internal/condenser/classifications/Create",
	"sap/ui/fl/write/_internal/condenser/classifications/Destroy",
	"sap/ui/fl/write/_internal/condenser/classifications/Move",
	"sap/ui/fl/write/_internal/condenser/Utils"
], function(
	_isEqual,
	each,
	ObjectPath,
	CondenserClassification,
	Create,
	Destroy,
	Move,
	Utils
) {
	"use strict";

	/**
	 * Handles the UI Reconstruction for the Condenser
	 *
	 * @namespace
	 * @alias sap.ui.fl.write._internal.condenser.UIReconstruction
	 * @author SAP SE
	 * @version ${version}
	 */
	const UIReconstruction = {};

	const INDEX_RELATED = {
		create: Create,
		destroy: Destroy,
		move: Move
	};

	function forEveryMapInMap(mMap, fnCallback) {
		each(mMap, (sOuterKey, mOuterMap) => {
			each(mOuterMap, (sInnerKey, mInnerMap) => {
				fnCallback(mOuterMap, sOuterKey, mInnerMap, sInnerKey);
			});
		});
	}

	/**
	 * Shifts an element from an old index to a new one within the array of elements.
	 *
	 * @param {string[]} aElements - Array of elements
	 * @param {int} iOldIndex - Old index of the element
	 * @param {int} iNewIndex - New index of the element
	 */
	function shiftElement(aElements, iOldIndex, iNewIndex) {
		aElements.splice(iNewIndex, 0, aElements.splice(iOldIndex, 1)[0]);
	}

	/**
	 * Defines the data structures that contain a container with an array of condenser info objects.
	 *
	 * @param {Map} mUIReconstructions - Map of UI reconstructions that holds key-value pairs. A key is a selector ID of the container. A value is a nested map which contains initial and target UI reconstructions
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 * @returns {Map} Simulation of the UI reconstruction
	 */
	function defineContainersMap(mUIReconstructions, aCondenserInfos) {
		const mContainers = {};
		forEveryMapInMap(mUIReconstructions, (mUIState, sContainerKey, mUIAggregationState, sAggregationName) => {
			const aTargetElementIds = mUIAggregationState[Utils.TARGET_UI];
			const aSourceElementIds = mUIAggregationState[Utils.INITIAL_UI];

			aCondenserInfos.forEach((oCondenserInfo) => {
				const bElementPartOfInitialOrTargetUi = aTargetElementIds.indexOf(oCondenserInfo.affectedControl) > -1
					|| aSourceElementIds.indexOf(oCondenserInfo.affectedControl) > -1;

				// A 'create' change only acts on its own target container during the simulation.
				// The affected control might also appear in the target UI of a different container (e.g. because a
				// subsequent move relocates it there). In that case the create must not be grouped into the foreign
				// container, otherwise it distorts the ordering during swapChanges and dependent changes might be
				// sorted before the change that creates their container.
				const bCreateInForeignContainer = (
					oCondenserInfo.classification === CondenserClassification.Create
					&& oCondenserInfo.targetContainer !== sContainerKey
				);

				if (
					sAggregationName === oCondenserInfo.targetAggregation
					&& bElementPartOfInitialOrTargetUi
					&& !bCreateInForeignContainer
				) {
					mContainers[sContainerKey] ||= {};
					const mAggregations = mContainers[sContainerKey];
					mAggregations[sAggregationName] ||= [];
					const aContainerElements = mAggregations[sAggregationName];
					aContainerElements.push(oCondenserInfo);
				}
			});
		});
		return mContainers;
	}

	/**
	 * Verifies whether the array of changes contains only changes of type 'create'.
	 *
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 * @returns {boolean} <code>true</code> if the array of condenser info objects contains only changes of type 'create'
	 */
	function containsOnlyCreateChanges(aCondenserInfos) {
		return !aCondenserInfos.some((vElement) => {
			return vElement.classification !== CondenserClassification.Create;
		});
	}

	/**
	 * Verifies whether the array of elements contains no unknown elements.
	 *
	 * @param {string[]} aElements - Array of elements
	 * @returns {boolean} <code>true</code> if the array of elements contains no unknown elements
	 */
	function containsNoPlaceholder(aElements) {
		return !aElements.some((vElement) => {
			return Utils.isUnknown(vElement);
		});
	}

	/**
	 * Retrieves the target index of the index-related change.
	 *
	 * @param {object} oCondenserInfo - Change instance
	 * @returns {int} Target index of the index-related change
	 */
	function getTargetIndex(oCondenserInfo) {
		// Destroy does not have a target index. But it can be sorted to the front of the array to first
		// reduce the number of changes in the container to the same as the target UI
		return oCondenserInfo.classification === "destroy" ? -1 : oCondenserInfo.getTargetIndex(oCondenserInfo.change);
	}

	function updateCondenserChange(iIndex, oCondenserInfo) {
		if (getTargetIndex(oCondenserInfo) !== iIndex) {
			// Updating the content must preserve the lifecycle state used by the condenser.
			const sOldState = oCondenserInfo.change.getState();
			oCondenserInfo.setTargetIndex(oCondenserInfo.change, iIndex);
			oCondenserInfo.change.setState(sOldState);
			if (oCondenserInfo.change.isPersisted()) {
				oCondenserInfo.change.condenserState = "update";
			}
		}
	}

	/**
	 * Sort the array of changes in the ascending order.
	 *
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 */
	function sortAscendingByTargetIndex(aCondenserInfos) {
		aCondenserInfos.sort((a, b) => {
			const iCurrentTargetIndex = getTargetIndex(a);
			const iNextTargetIndex = getTargetIndex(b);
			return iCurrentTargetIndex - iNextTargetIndex;
		});
	}

	/**
	 * Verifies whether the array of elements contains any unknown elements.
	 *
	 * @param {string[]} aElements - Array of elements
	 * @returns {boolean} <code>true</code> if the array of elements contains an unknown element
	 */
	function containsOnlyPlaceholder(aElements) {
		return !aElements.some((vElement) => {
			return !Utils.isUnknown(vElement);
		});
	}

	/**
	 * Verifies if there is a change depending on any of the passed condenser info objects.
	 * Such a dependency would be for example a move or create in a newly created container.
	 *
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 * @param {object} mContainers - Map of containers
	 * @returns {boolean} <code>true</code> if the array of condenser info objects has no dependent changes
	 */
	function hasNoDependentChanges(aCondenserInfos, mContainers) {
		return !aCondenserInfos.some((oCondenserInfo) => {
			return !!mContainers[oCondenserInfo.affectedControl];
		});
	}

	/**
	 * Verifies whether the passed arrays are equal.
	 *
	 * @param {string[]} a - The first passed arrays of values
	 * @param {string[]} b - The second passed arrays of values
	 * @returns {boolean} <code>true</code> if the passed arrays are equal
	 */
	function isEqual(a, b) {
		let c;
		if (a.length < b.length) {
			c = b.slice(a.length);
			if (!containsOnlyPlaceholder(c)) {
				return false;
			}
			b = b.slice(0, a.length);
		} else if (a.length > b.length) {
			c = a.slice(b.length, a.length);
			if (!containsOnlyPlaceholder(c)) {
				return false;
			}
			a = a.slice(0, b.length);
		}
		return _isEqual(a, b);
	}

	/**
	 * Simulates the changes and verifies the target state on the given container.
	 * Only after successful verification are adjusted indices and simulation results applied to the original changes.
	 *
	 * @param {string} sContainerKey - Selector ID of the container
	 * @param {string} sAggregationName - Name of the aggregation
	 * @param {string[]} aInitialUIElementIds - Array of the initial UI element IDs
	 * @param {string[]} aTargetUIElementIds - Array of the target UI element IDs
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 * @param {boolean} [bAdjustTargetIndices] - Whether to calculate target indices for sequential replay
	 * @returns {boolean} <code>true</code> if the simulated and the target UI reconstructions are equal
	 */
	function simulateAndVerifyReconstructedUI(
		sContainerKey, sAggregationName, aInitialUIElementIds, aTargetUIElementIds, aCondenserInfos, bAdjustTargetIndices
	) {
		const aSimulatedElements = Utils.initializeArrayWithPlaceholders(0, aInitialUIElementIds.length - 1);
		// Isolate trial indices and simulation metadata until the reconstructed UI is verified.
		const aSimulationInfos = aCondenserInfos.map((oCondenserInfo) => ({ ...oCondenserInfo }));

		for (const oCondenserInfo of aSimulationInfos) {
			if (bAdjustTargetIndices && oCondenserInfo.classification !== CondenserClassification.Destroy) {
				const iFinalIndex = aTargetUIElementIds.indexOf(oCondenserInfo.affectedControl);
				if (iFinalIndex === -1) {
					return false;
				}
				const sPreviousElement = aTargetUIElementIds[iFinalIndex - 1];
				const iPreviousIndex = aSimulatedElements.indexOf(sPreviousElement);
				if (iFinalIndex > 0 && iPreviousIndex === -1) {
					return false;
				}
				let iTargetIndex = iFinalIndex === 0 ? 0 : iPreviousIndex + 1;
				if (oCondenserInfo.classification === CondenserClassification.Move) {
					const iInitialIndex = aInitialUIElementIds.indexOf(oCondenserInfo.affectedControl);
					const iSourceIndex = aSimulatedElements.indexOf(Utils.PLACEHOLDER + iInitialIndex);
					// A later move can remove an element before an already positioned predecessor.
					// Its insertion index therefore refers to the aggregation after that removal.
					if (iSourceIndex > -1 && iSourceIndex < iTargetIndex) {
						iTargetIndex--;
					}
				}
				oCondenserInfo.adjustedTargetIndex = iTargetIndex;
				oCondenserInfo.getTargetIndex = () => iTargetIndex;
			}

			INDEX_RELATED[oCondenserInfo.classification].simulate(
				aSimulatedElements, oCondenserInfo, aInitialUIElementIds, sContainerKey
			);
		}

		if (isEqual(aTargetUIElementIds, aSimulatedElements)) {
			aSimulationInfos.forEach((oSimulationInfo, iIndex) => {
				const oCondenserInfo = aCondenserInfos[iIndex];
				if (oSimulationInfo.adjustedTargetIndex !== undefined) {
					updateCondenserChange(oSimulationInfo.adjustedTargetIndex, oCondenserInfo);
				}
				oCondenserInfo.sameIndex = oSimulationInfo.sameIndex;
				oCondenserInfo.revertIndex = oSimulationInfo.revertIndex;
				if (oCondenserInfo.sameIndex) {
					oCondenserInfo.change.condenserState = "delete";
				}
			});
			return true;
		}
		return false;
	}

	/**
	 * Updates the target index of the index-related changes.
	 * This must only be done if there is no other change depending on the change for which the target index should be updated,
	 * otherwise the order of changes might change and the changes depending on it might be tried to be applied first.
	 *
	 * @param {Map} mReducedChanges - Map of reduced changes
	 * @param {Map} mUIReconstructions - Map of UI reconstructions
	 */
	function updateTargetIndex(mReducedChanges, mUIReconstructions) {
		function adjustReconstructionMap(mUIStates, sContainerId, mUIAggregationState) {
			mUIAggregationState[Utils.TARGET_UI].forEach((sTargetElementId, iIndex) => {
				if (!Utils.isUnknown(sTargetElementId)) {
					const mTypes = mReducedChanges[sTargetElementId];
					const mAggregations = mTypes[Utils.INDEX_RELEVANT];
					forEveryMapInMap(mAggregations, (mSubtypes, sAggregationName, aCondenserInfos, sSubtypeKey) => {
						if (sSubtypeKey !== CondenserClassification.Destroy) {
							aCondenserInfos.forEach((oCondenserInfo) => {
								if (hasNoDependentChanges([oCondenserInfo], mUIReconstructions)) {
									updateCondenserChange(iIndex, oCondenserInfo);
								}
							});
						}
					});
				}
			});
		}

		forEveryMapInMap(mUIReconstructions, adjustReconstructionMap);
	}

	/**
	 * Compares the initial and target UI reconstructions of the corresponding container.
	 * If the UI reconstructions are equal, the corresponding index-related changes will be removed
	 * from the data structure with the reduced changes.
	 *
	 * @param {Map} mReducedChanges - Map of reduced changes
	 * @param {Map} mUIReconstructions - Map of UI reconstructions
	 */
	function compareUIReconstructions(mReducedChanges, mUIReconstructions) {
		forEveryMapInMap(mUIReconstructions, (mUIStates, sContainerId, mUIAggregationState, sKey) => {
			const aInitialElementIds = mUIAggregationState[Utils.INITIAL_UI];
			const aTargetElementIds = mUIAggregationState[Utils.TARGET_UI];
			if (isEqual(aInitialElementIds, aTargetElementIds)) {
				aTargetElementIds.forEach((sTargetElementId) => {
					const mTypes = mReducedChanges[sTargetElementId];
					if (mTypes !== undefined) {
						forEveryMapInMap(mTypes[Utils.INDEX_RELEVANT], (mSubtypes, sAggregationName, aCondenserInfos) => {
							aCondenserInfos.forEach((oCondenserInfo) => {
								oCondenserInfo.change.condenserState = "delete";
							});
						});
						delete mTypes[Utils.INDEX_RELEVANT];
					}
				});
				delete mUIStates[sKey];
			}
		});
	}

	/**
	 * Iterates through the array of the initial UI element IDs and verifies whether element ID was not affected.
	 * If this is the case, the corresponding element ID will be replaced through the placeholder with its initial index.
	 *
	 * @param {Map} mReducedChanges - Map of reduced changes
	 * @param {Map} mUIReconstructions - Map of UI reconstructions
	 */
	function updateTargetUIReconstructions(mReducedChanges, mUIReconstructions) {
		forEveryMapInMap(mUIReconstructions, (mUIStates, sContainerId, mUIAggregationState, sAggregationName) => {
			const aInitialElementIds = mUIAggregationState[Utils.INITIAL_UI];
			const aTargetElementIds = mUIAggregationState[Utils.TARGET_UI];
			aInitialElementIds.forEach((initialElementId, index) => {
				const mTypes = mReducedChanges[initialElementId];
				if (!mTypes || !ObjectPath.get([Utils.INDEX_RELEVANT, sAggregationName], mTypes)) {
					const sPlaceholder = Utils.PLACEHOLDER + index;
					const iTargetIndex = aTargetElementIds.indexOf(initialElementId);
					if (iTargetIndex >= 0) {
						aTargetElementIds[iTargetIndex] = sPlaceholder;
					}
				}
			});
		});
	}

	/**
	 * Sorts the index relevant changes in the list of all reduced changes.
	 * The index relevant changes are already in order, this order has to be taken over to the other list.
	 *
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} aSortedIndexRelatedChanges - Array of sorted reduced index related changes
	 * @param {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} aAllReducedChanges - Array of all reduced changes
	 */
	UIReconstruction.swapChanges = function(aSortedIndexRelatedChanges, aAllReducedChanges) {
		const aIndexes = aSortedIndexRelatedChanges.map((oChange) => {
			return aAllReducedChanges.indexOf(oChange);
		}).sort((a, b) => a - b);
		aSortedIndexRelatedChanges.forEach((oChange) => {
			aAllReducedChanges[aIndexes.shift()] = oChange;
		});
	};
	/**
	 * Sorts the index-related changes per container until the look and feel of the UI fits the target UI reconstruction.
	 *
	 * @param {Map} mUIReconstructions - Map of UI reconstructions
	 * @param {object[]} aCondenserInfos - Array of condenser info objects
	 * @returns {sap.ui.fl.apply._internal.flexObjects.FlexObject[]} Sorted array of index-related changes
	 */
	UIReconstruction.sortIndexRelatedChanges = function(mUIReconstructions, aCondenserInfos) {
		const aSortedIndexRelatedChangesPerContainer = [];
		const mContainers = defineContainersMap(mUIReconstructions, aCondenserInfos);

		forEveryMapInMap(mContainers, (mAggregations, sContainerKey, aCondenserInfos, sAggregationName) => {
			const aTargetElementIds = mUIReconstructions[sContainerKey][sAggregationName][Utils.TARGET_UI];
			const aInitialElementIds = mUIReconstructions[sContainerKey][sAggregationName][Utils.INITIAL_UI];
			let bCorrectSortingFound = true;
			const bMovesStayWithinAggregation = aCondenserInfos.every((oInfo) => {
				const bIsMove = oInfo.classification === CondenserClassification.Move;
				const bSameContainer = oInfo.sourceContainer === oInfo.targetContainer;
				const bSameAggregation = oInfo.sourceAggregation === oInfo.targetAggregation;
				return !bIsMove || (bSameContainer && bSameAggregation);
			});
			const bIndependentChangesWithinAggregation =
				hasNoDependentChanges(aCondenserInfos, mContainers) && bMovesStayWithinAggregation;

			if (
				(containsNoPlaceholder(aTargetElementIds) || containsOnlyCreateChanges(aCondenserInfos))
				&& hasNoDependentChanges(aCondenserInfos, mContainers)
			) {
				sortAscendingByTargetIndex(aCondenserInfos);
				// this should always be the correct sorting, but the function still needs to be called to
				// remove obsolete changes during the simulation of Move
				// exception: If there are changes depending on any of the newly created elements, the sorting needs to be kept as is,
				// as we don't have a direct dependency between those changes. But by keeping the original sorting we make sure that
				// the changes still work after condensing.
				bCorrectSortingFound = simulateAndVerifyReconstructedUI(
					sContainerKey, sAggregationName, aInitialElementIds, aTargetElementIds, aCondenserInfos
				);
			} else if (!simulateAndVerifyReconstructedUI(
				sContainerKey, sAggregationName, aInitialElementIds, aTargetElementIds, aCondenserInfos
			)) {
				bCorrectSortingFound = false;
				let iTimes = aCondenserInfos.length;
				while (iTimes !== 0 && !bCorrectSortingFound) {
					let iOldIndex = 0;
					let iNewIndex = 1;
					// TODO implement intelligent / efficient sorting  -> smart sort
					while (iNewIndex < aCondenserInfos.length && !bCorrectSortingFound) {
						shiftElement(aCondenserInfos, iOldIndex, iNewIndex);
						bCorrectSortingFound = simulateAndVerifyReconstructedUI(
							sContainerKey, sAggregationName, aInitialElementIds, aTargetElementIds, aCondenserInfos
						);
						iOldIndex++;
						iNewIndex++;
					}
					iTimes--;
				}
			}

			if (!bCorrectSortingFound && bIndependentChangesWithinAggregation) {
				// Replay adds elements before later moves run, so final positions may differ from insertion indices.
				// Example: [A, B, C] -> [B, X, A, C] requires creating X at 2, then moving A to 2,
				// even though X's final index is 1.
				// Keep the existing sorting where possible, and otherwise position each change
				// after its predecessor in the target UI, accounting for a move's removal.
				sortAscendingByTargetIndex(aCondenserInfos);
				bCorrectSortingFound = simulateAndVerifyReconstructedUI(
					sContainerKey, sAggregationName, aInitialElementIds, aTargetElementIds, aCondenserInfos, true
				);
			}

			if (!bCorrectSortingFound) {
				throw Error(`no correct sorting found for the container: ${sContainerKey}`);
			}

			aCondenserInfos = aCondenserInfos.filter((oCondenserInfo) => {
				return oCondenserInfo.change.condenserState !== "delete";
			});

			aSortedIndexRelatedChangesPerContainer.push(aCondenserInfos.map((oCondenserInfo) => {
				if (oCondenserInfo.revertIndex > -1) {
					oCondenserInfo.setIndexInRevertData(oCondenserInfo.change, oCondenserInfo.revertIndex);
					oCondenserInfo.sourceIndex = oCondenserInfo.revertIndex;
				}
				return oCondenserInfo.change;
			}));
		});

		return aSortedIndexRelatedChangesPerContainer;
	};

	UIReconstruction.addChange = async function(mUIReconstructions, oCondenserInfo) {
		await INDEX_RELATED[oCondenserInfo.classification].addToReconstructionMap(mUIReconstructions, oCondenserInfo);
	};

	UIReconstruction.compareAndUpdate = function(mReducedChanges, mUIReconstructions) {
		compareUIReconstructions(mReducedChanges, mUIReconstructions);
		updateTargetUIReconstructions(mReducedChanges, mUIReconstructions);
		updateTargetIndex(mReducedChanges, mUIReconstructions);
	};

	return UIReconstruction;
});
