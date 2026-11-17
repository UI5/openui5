/*!
 * ${copyright}
 */

// Provides element sap.f.FlexibleColumnLayoutDataForTablet
sap.ui.define(['sap/ui/core/LayoutData'],
	function(LayoutData) {
		"use strict";

		/**
		 * Constructor for a new <code>sap.f.FlexibleColumnLayoutDataForTablet</code>.
		 *
		 * @param {string} [sId] ID for the new element, generated automatically if no ID is given
		 * @param {object} [mSettings] Initial settings for the new element.
		 *
		 * @class
		 * Holds layout data for columns of <code>sap.f.FlexibleColumnLayout</code> on tablet, used when two columns fit.
		 * Set it in the <code>tabletLayoutData</code> aggregation of {@link sap.f.FlexibleColumnLayoutData}, which belongs in the <code>layoutData</code> of the <code>sap.f.FlexibleColumnLayout</code> itself.
		 *
		 * <b>Note:</b> A value that is not valid is ignored and the default distribution is used instead. A value is not valid if the percentages do not add up to 100,
		 * a visible column would be narrower than 312px, or the distribution contradicts the layout (for example, "50/50/0" is not valid for layouts that expand the <code>Mid</code> column).
		 *
		 *
		 * @author SAP SE
		 * @version ${version}
		 *
		 * @extends sap.ui.core.LayoutData
		 *
		 * @since 1.128
		 * @public
		 * @constructor
		 * @alias sap.f.FlexibleColumnLayoutDataForTablet
		 */
		var FlexibleColumnLayoutDataForTablet = LayoutData.extend("sap.f.FlexibleColumnLayoutDataForTablet", /** @lends sap.f.FlexibleColumnLayoutDataForTablet.prototype */ {
			metadata: {

				library: "sap.f",
				properties: {
					/**
					 * Columns distribution of TwoColumnsBeginExpanded layout in the format "begin/mid/end", where values are set in percentages.
					 */
					twoColumnsBeginExpanded: {type: "string", group: "Appearance", defaultValue: "67/33/0"},

					/**
					 * Columns distribution of TwoColumnsMidExpanded layout in the format "begin/mid/end", where values are set in percentages.
					 */
					twoColumnsMidExpanded: {type: "string", group: "Appearance", defaultValue: "33/67/0"},

					/**
					 * Columns distribution of ThreeColumnsBeginExpandedEndHidden layout in the format "begin/mid/end", where values are set in percentages.
					 */
					threeColumnsBeginExpandedEndHidden: {type: "string", group: "Appearance", defaultValue: "67/33/0"},

					/**
					 * Columns distribution of ThreeColumnsEndExpanded layout in the format "begin/mid/end", where values are set in percentages.
					 */
					threeColumnsEndExpanded: {type: "string", group: "Appearance", defaultValue: "0/33/67"},

					/**
					 * Columns distribution of ThreeColumnsMidExpanded layout in the format "begin/mid/end", where values are set in percentages.
					 */
					threeColumnsMidExpanded: {type: "string", group: "Appearance", defaultValue: "0/67/33"},

					/**
					 * Columns distribution of ThreeColumnsMidExpandedEndHidden layout in the format "begin/mid/end", where values are set in percentages.
					 */
					threeColumnsMidExpandedEndHidden: {type: "string", group: "Appearance", defaultValue: "33/67/0"}
				}
			}
		});

		FlexibleColumnLayoutDataForTablet.prototype.invalidate = function() {
			// Override basic LayoutData implementation, as we listen to changes in the parent control (FlexibleColumnLayoutData), where we have more information what has been changed.
		};

		return FlexibleColumnLayoutDataForTablet;
	});
