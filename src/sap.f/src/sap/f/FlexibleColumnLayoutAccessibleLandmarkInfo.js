/*!
 * ${copyright}
 */

// Provides control sap.f.FlexibleColumnLayoutAccessibleLandmarkInfo.
sap.ui.define(['sap/ui/core/Element', './library'],
	function(Element, library) {
	"use strict";


	/**
	 * Constructor for a new <code>sap.f.FlexibleColumnLayoutAccessibleLandmarkInfo</code> element.
	 *
	 * @param {string} [sId] ID for the new element, generated automatically if no ID is given
	 * @param {object} [mSettings] Initial settings for the new element
	 *
	 * @class
	 * Settings for accessible landmarks which can be applied to the container elements of a <code>sap.f.FlexibleColumnLayout</code> control.
	 * For example, these landmarks are used by assistive technologies (such as screen readers) to provide a meaningful columns overview.
	 *
	 * By default, the column containers are rendered as landmark regions with predefined labels ("First column", "Middle column", "Last column").
	 * Use this class to customize or override these default labels.
	 * @extends sap.ui.core.Element
	 *
	 * @author SAP SE
	 * @version ${version}
	 * @since 1.95
	 *
	 * @constructor
	 * @public
	 * @alias sap.f.FlexibleColumnLayoutAccessibleLandmarkInfo
	 */
	var FlexibleColumnLayoutAccessibleLandmarkInfo = Element.extend("sap.f.FlexibleColumnLayoutAccessibleLandmarkInfo", /** @lends sap.f.FlexibleColumnLayoutAccessibleLandmarkInfo.prototype */ { metadata : {

		library : "sap.f",
		properties : {
			/**
			 * Text that describes the landmark of the first column of the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * If not set, a predefined text is used.
			 */
			firstColumnLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of the middle column of the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * If not set, a predefined text is used.
			 */
			middleColumnLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of the last column of the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * If not set, a predefined text is used.
			 */
			lastColumnLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of the back arrow of the first column in the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * <b>Note:</b> This property has no effect, because the column arrows no longer exist.
			 */
			firstColumnBackArrowLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of forward arrow of the middle column in the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * <b>Note:</b> This property has no effect, because the column arrows no longer exist.
			 */
			middleColumnForwardArrowLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of back arrow of the middle column in the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * <b>Note:</b> This property has no effect, because the column arrows no longer exist.
			 */
			middleColumnBackArrowLabel : {type : "string", defaultValue : null},

			/**
			 * Text that describes the landmark of forward arrow of the last column in the corresponding <code>sap.f.FlexibleColumnLayout</code> control.
			 *
			 * <b>Note:</b> This property has no effect, because the column arrows no longer exist.
			 */
			lastColumnForwardArrowLabel : {type : "string", defaultValue : null}
		}
	}});

	FlexibleColumnLayoutAccessibleLandmarkInfo.prototype.setFirstColumnLabel = function (sLabel) {
		return this._setColumnsLabel("firstColumnLabel", sLabel, "begin");
	};

	FlexibleColumnLayoutAccessibleLandmarkInfo.prototype.setMiddleColumnLabel = function (sLabel) {
		return this._setColumnsLabel("middleColumnLabel", sLabel, "mid");
	};

	FlexibleColumnLayoutAccessibleLandmarkInfo.prototype.setLastColumnLabel = function (sLabel) {
		return this._setColumnsLabel("lastColumnLabel", sLabel, "end");
	};

	FlexibleColumnLayoutAccessibleLandmarkInfo.prototype._setColumnsLabel = function (sProperty, sLabel, sColumn) {
		this.setProperty(sProperty, sLabel, true);
		this.fireEvent("_changeColumnsLabel", {
			column: sColumn,
			label: sLabel
		});

		return this;
	};

	return FlexibleColumnLayoutAccessibleLandmarkInfo;
});
