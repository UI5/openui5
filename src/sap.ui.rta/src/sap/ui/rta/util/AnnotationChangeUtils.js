/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/base/Log",
	"sap/base/util/deepEqual",
	"sap/base/util/isPlainObject",
	"sap/ui/rta/plugin/annotations/AnnotationTypes",
	"sap/ui/rta/util/validateText"
], function(
	Log,
	deepEqual,
	isPlainObject,
	AnnotationTypes,
	validateText
) {
	"use strict";

	/**
	 * Validates an annotation value independently of the change request's structure and targets.
	 * Used by dialog live change and programmatic validation.
	 *
	 * @param {*} vValue - Value to validate
	 * @param {*} vOldValue - Original value used by text validators
	 * @param {object} mInfo - Information containing type, possibleValues and validators
	 * @param {boolean} [mInfo.skipSameTextValidator=true] - Whether to skip the dialog's same-text check
	 * @returns {*} - Validated value, with string values normalized as in the dialog
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	function validateValue(vValue, vOldValue, mInfo) {
		if (mInfo.type === AnnotationTypes.StringType) {
			if (typeof vValue !== "string") {
				throw new Error("String annotation values must be strings");
			}
			const sNormalizedValue = validateText.getTrimmedText(vValue);
			validateText(sNormalizedValue, validateText.getTrimmedText(typeof vOldValue === "string" ? vOldValue : ""), {
				validators: mInfo.validators,
				// Programmatic validity does not depend on whether a value changed.
				skipSameTextValidator: mInfo.skipSameTextValidator ?? true
			});
			return sNormalizedValue;
		} else if (mInfo.type === AnnotationTypes.BooleanType) {
			if (typeof vValue !== "boolean") {
				throw new Error("Boolean annotation values must be booleans");
			}
		} else if (mInfo.type === AnnotationTypes.ValueListType) {
			if (
				vValue === undefined
				|| !(mInfo.possibleValues || []).some((oOption) => Object.hasOwn(oOption, "key") && deepEqual(vValue, oOption.key))
			) {
				throw new Error("The annotation value is not one of the allowed values");
			}
		} else {
			throw new Error("Unsupported annotation value type");
		}
		return vValue;
	}

	/**
	 * Validates annotation edits against the delegate's editable targets and value contract.
	 * Used by programmatic command creation, before any commands are created.
	 *
	 * @param {object[]} aChanges - Requested edits with an annotationPath and value
	 * @param {object} mInfo - Validation information containing type, properties, possibleValues and validators
	 * @returns {object[]} - Validated edits, with string values normalized as in the dialog
	 * @private
	 * @ui5-restricted sap.ui.rta
	 */
	function validateChanges(aChanges, mInfo) {
		if (!Array.isArray(aChanges)) {
			throw new Error("Annotation changes must be an array");
		}
		if (!aChanges.length) {
			return [];
		}
		const aProperties = mInfo.properties || [];
		const oChangedPaths = new Set();
		return aChanges.map((oChange) => {
			if (
				!isPlainObject(oChange)
				|| !Object.hasOwn(oChange, "annotationPath")
				|| typeof oChange.annotationPath !== "string"
				|| !Object.hasOwn(oChange, "value")
				|| Object.keys(oChange).some((sKey) => sKey !== "annotationPath" && sKey !== "value")
			) {
				throw new Error("Each annotation change must contain only an annotationPath and value");
			}
			const oProperty = aProperties.find((oEntry) => oEntry.annotationPath === oChange.annotationPath);
			if (!oProperty || !oChange.annotationPath) {
				throw new Error("The annotation target is not editable for this action");
			}
			if (oChangedPaths.has(oChange.annotationPath)) {
				throw new Error("An annotation target must not be changed more than once in a request");
			}
			oChangedPaths.add(oChange.annotationPath);

			const vValue = validateValue(oChange.value, oProperty.originalValue ?? oProperty.currentValue, mInfo);
			return { annotationPath: oChange.annotationPath, value: vValue };
		});
	}

	/**
	 * Selects the editable targets, including the existing single-rename target/fallback rules.
	 * @param {object[]} aProperties - Delegate properties
	 * @param {object} mInfo - Information containing singleRename and preSelectedProperty
	 * @param {string} sControlLabel - Current label used by the legacy single-rename fallback
	 * @returns {object[]} - Editable properties
	 * @private
	 */
	function getEditableProperties(aProperties, mInfo, sControlLabel) {
		if (!mInfo.singleRename || !mInfo.preSelectedProperty) {
			return aProperties;
		}
		const oSelectedProperty = aProperties.find((oProperty) => oProperty.annotationPath === mInfo.preSelectedProperty);
		if (oSelectedProperty) {
			return [oSelectedProperty];
		}
		Log.warning("AnnotationChangeUtils: singleRename without a matching preSelectedProperty; falling back to label heuristic");
		return aProperties.filter((oProperty) => (oProperty.label || oProperty.propertyName) === sControlLabel);
	}

	return {
		getEditableProperties,
		validateChanges,
		validateValue
	};
});
