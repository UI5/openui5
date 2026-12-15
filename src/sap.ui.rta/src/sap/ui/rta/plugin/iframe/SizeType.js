/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/ui/model/type/Float"
], function(
	FloatType
) {
	"use strict";

	/**
	 * Type of the width and height of an iframe: a number of at least 1.
	 * Used by the dialog for its inputs and by {@link sap.ui.rta.plugin.AddIFrame#createCommands} for the
	 * programmatic input, so both accept the same sizes.
	 *
	 * @class
	 * @extends sap.ui.model.type.Float
	 * @author SAP SE
	 * @version ${version}
	 * @private
	 * @alias sap.ui.rta.plugin.iframe.SizeType
	 */
	const SizeType = FloatType.extend("sap.ui.rta.plugin.iframe.SizeType", {
		constructor: function(mFormatOptions) {
			FloatType.call(this, mFormatOptions, { minimum: 1 });
		}
	});

	return SizeType;
});
