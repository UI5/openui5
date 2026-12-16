/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/base/Log",
	"sap/base/util/deepEqual"
], (
	Log,
	deepEqual
) => {
	"use strict";

	// Maps property names in control to property names in property info
	const MANDATORY_PROPERTIES = {
		"dataType": "dataType",
		"dataTypeConstraints": "constraints",
		"dataTypeFormatOptions": "formatOptions",
		"label": "label",
		"maxConditions": "maxConditions"
	};

	// All properties that can be set in a sap.ui.mdc.filterbar.PropertyInfo object
	const ALL_PROPERTIES = {
		...MANDATORY_PROPERTIES,
		"required": "required",
		"hiddenFilter": "hiddenFilter",
		"path": "path",
		"caseSensitive": "caseSensitive",
		"key": "key",
		"tooltip": "tooltip",
		"visible": "visible",
		"group": "group",
		"groupLabel": "groupLabel"
	};

	/**
	 * Provides validation functionality for property info and related controls.
	 * @namespace
	 * @author SAP SE
	 * @private
	 * @ui5-restricted sap.ui.mdc
	 * @since 1.131
	 * @alias sap.ui.mdc.filterbar.PropertyInfoValidator
	 */
	const PropertyInfoValidator = {};

	PropertyInfoValidator._getPropertyInfoPropertyName = function(sPropertyName) {
		return MANDATORY_PROPERTIES[sPropertyName] ?? sPropertyName;
	};

	PropertyInfoValidator._getPropertyNameFromPropertyInfo = function(sPropertyNameInPropertyInfo) {
		const aEntries = Object.entries(MANDATORY_PROPERTIES).filter(([key, value]) => {
			return value === sPropertyNameInPropertyInfo;
		});
		if (aEntries.length === 0) {
			return sPropertyNameInPropertyInfo;
		}

		const [ aEntry ] = aEntries;
		const [ key ] = aEntry;

		return key;
	};

	/**
	 * Checks if property with given name <code>sPropertyName</code> exists on given <code>Control</code> and if the value of that property is not initial.
	 * If the property is not set on the given <code>Control</code> an error is logged.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @param {string} sPropertyName Name of the property that is checked.
	 * @returns {boolean} Whether the property is set.
	 */
	PropertyInfoValidator.checkMandatoryProperty = (oControl, sPropertyName) => {
		if (!oControl || !sPropertyName) {
			Log.warning(`sap.ui.mdc.util.PropertyInfoValidator:checkMandatoryProperty either Control or property name are not defined.`);
			return false;
		}

		// $search is a pseudo-property and by design has no label
		if (sPropertyName === "label" && oControl.getPropertyKey?.() === "$search") {
			return true;
		}

		// as bound propertys are never initial even if there is no existing binding right now check the binding too
		if (oControl.isBound(sPropertyName) && !oControl.getBinding(sPropertyName) && !Object.hasOwn(oControl.mProperties, sPropertyName)) {
			return false;
		} else if (oControl.isPropertyInitial(sPropertyName)) {
			return false;
		}

		const vPropertyValue = oControl.getProperty(sPropertyName);
		if ((vPropertyValue === undefined || vPropertyValue === null || vPropertyValue === "")) {
			Log.error(`sap.ui.mdc.util.PropertyInfoValidator: Control '${oControl.getId()}' is missing mandatory property '${sPropertyName}'`);
			return false;
		}

		return true;
	};

	/**
	 * Checks if given <code>aProperties</code> exist on given <code>Control</code> and if the value of a property is not initial.
	 * If the property is not set on the given <code>Control</code> an error is logged.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @returns {boolean} Whether all properties are set.
	 */
	PropertyInfoValidator.checkMandatoryProperties = (oControl) => {
		const aProperties = Object.keys(MANDATORY_PROPERTIES);
		let bHasAllMandatoryProperties = true;

		for (const sPropertyName of aProperties) {
			if (!PropertyInfoValidator.checkMandatoryProperty(oControl, sPropertyName)) {
				bHasAllMandatoryProperties = false;
			}
		}

		return bHasAllMandatoryProperties;
	};

	/**
	 * Checks if all defined properties in <code>oPropertyInfo</code> are NOT initial on the given <code>Control</code>.
	 *
	 * If no <code>oPropertyInfo</code> is given, it is checked if all mandatory (necessary for rendering) properties are not initial on the <code>Control</code>.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @param {object} oPropertyInfo Property Info object to be checked.
	 * @returns {void}
	 */
	PropertyInfoValidator.comparePropertyInfoWithControl = (oControl, oPropertyInfo) => {
		if (!oControl) {
			return;
		}

		if (!oPropertyInfo) {
			if (!PropertyInfoValidator.checkMandatoryProperties(oControl)) {
				Log.error(`sap.ui.mdc.util.PropertyInfoValidator: No PropertyInfo given for Control '${oControl.getId()}'!`);
			}

			return;
		}

		const aPropertiesOnControl = Object.keys(oControl.getMetadata().getAllProperties())
			.map((sPropertyName) => PropertyInfoValidator._getPropertyInfoPropertyName(sPropertyName));
		const aPropertyInfoProperties = Object.keys(oPropertyInfo).filter((sKey) => {
			return aPropertiesOnControl.includes(sKey);
		});

		if (!aPropertyInfoProperties.length) {
			return;
		}

		const aDefinedPropertiesOnControl = aPropertyInfoProperties.filter((sPropertyName) => {
			const sTranslatedPropertyName = PropertyInfoValidator._getPropertyNameFromPropertyInfo(sPropertyName) ?? sPropertyName;
			return !oControl.isPropertyInitial(sTranslatedPropertyName);
		});

		// if the control defines any properties, they must be defined in the propertyInfo as well
		if (aPropertyInfoProperties.length > aDefinedPropertiesOnControl.length && aDefinedPropertiesOnControl.length > 0) {
			Log.error(`sap.ui.mdc.util.PropertyInfoValidator: the propertyInfo for Control '${oControl.getId()}' contains more information than the control itself!`);
		}
	};

	/**
	 * Checks if mandatory properties are set on the given <code>Control</code>.
	 * If a certain property is not set on the <code>Control</code> and it's set on the given <code>oPropertyInfo</code>, it is overriden by the value in the <code>oPropertyInfo</code>.
	 * If a certain property is set on the <code>Control</code> and it's also set on the given <code>oPropertyInfo</code>, both are compared. If they are not equal an error is logged.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @param {object} oPropertyInfo Property Info object to be compared to.
	 * @returns {void}
	 */
	PropertyInfoValidator.compareControlWithPropertyInfo = (oControl, oPropertyInfo) => {
		if (!oControl || !oPropertyInfo) {
			return;
		}
		const aProperties = [ ...Object.keys(MANDATORY_PROPERTIES), "required" ];

		for (const sPropertyName of aProperties) {
			const bHasMandatoryProperty = PropertyInfoValidator.checkMandatoryProperty(oControl, sPropertyName);
			const sMappedPropertyName = PropertyInfoValidator._getPropertyInfoPropertyName(sPropertyName) ?? sPropertyName;
			if (!bHasMandatoryProperty) { // when property is not set in Control we set it to value of property info
				// check if property is set in property info, if it's a boolean we take it as is, if not we just take the value
				if (oPropertyInfo.hasOwnProperty(sMappedPropertyName) && (typeof oPropertyInfo[sMappedPropertyName] === "boolean" || oPropertyInfo[sMappedPropertyName])) {
					oControl.setProperty(sPropertyName, oPropertyInfo[sMappedPropertyName]);
				}
				continue;
			}
			if (bHasMandatoryProperty && oPropertyInfo.hasOwnProperty(sMappedPropertyName)) {
				const vPropertyValueInPropertyInfo = oPropertyInfo[sMappedPropertyName],
					vPropertyValueInFilterField = oControl.getProperty(sPropertyName);

					const bEqualValues = vPropertyValueInPropertyInfo === vPropertyValueInFilterField || deepEqual(vPropertyValueInPropertyInfo, vPropertyValueInFilterField);
					if (!bEqualValues) {
						Log.error(`sap.ui.mdc.util.PropertyInfoValidator: Control '${oControl.getId()}' with mandatory property '${sPropertyName}' has a different value for property '${sMappedPropertyName}' in given 'propertyInfo'!`);
					}
			}
		}
	};

	/**
	 * Checks if any properties that can be defined in property info are set (not initial) on the given <code>Control</code>.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @returns {boolean} Whether any properties are set.
	 */
	PropertyInfoValidator.hasPropertiesOnControl = (oControl) => {
		if (!oControl) {
			return false;
		}

		const aPropertyInfoProperties = Object.values(ALL_PROPERTIES);
		// get all legal properties on control that are definable in property info, that is, metadata
		const aPropertiesOnControl = Object.keys(oControl.getMetadata().getAllProperties())
			.filter((sPropertyName) => aPropertyInfoProperties.includes(PropertyInfoValidator._getPropertyInfoPropertyName(sPropertyName)));

		return aPropertiesOnControl.some((sPropertyName) => !oControl.isPropertyInitial(sPropertyName));
	};

	/**
	 * After <code>oPropertyInfo</code> has changed, corresponding properties on <code>Control</code> needs to be updated.
	 * @param {sap.ui.mdc.Control} oControl Control instance to be checked.
	 * @param {object} oPropertyInfo Property Info object to be compared to.
	 * @returns {void}
	 */
	PropertyInfoValidator.updateControlFromPropertyInfo = (oControl, oPropertyInfo) => {
		if (!oControl || !oPropertyInfo) {
			return;
		}
		const aProperties = [ ...Object.keys(MANDATORY_PROPERTIES), "required" ]; // TODO: only currently supported properties?

		for (const sPropertyName of aProperties) {
			const sMappedPropertyName = PropertyInfoValidator._getPropertyInfoPropertyName(sPropertyName) ?? sPropertyName;
			if (oPropertyInfo.hasOwnProperty(sMappedPropertyName)) {
				const vValue = oPropertyInfo[sMappedPropertyName];
				if (oControl.getProperty(sPropertyName) !== vValue) {
					oControl.setProperty(sPropertyName, vValue);
				}
			}
		}

		PropertyInfoValidator.checkMandatoryProperties(oControl);

	};

	return PropertyInfoValidator;

});