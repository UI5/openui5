/*!
 * ${copyright}
 */

sap.ui.define(["sap/ui/core/Control"], function (Control) {
	"use strict";

	/**
	 * Constructor for a new ActionsPlaceholder.
	 *
	 * @param {string} [sId] ID for the new control. It is generated automatically if an ID is not provided.
	 * @param {object} [mSettings] initial settings for the new control
	 *
	 * @class
	 * The control acts as placeholder to position specific action controls (Upload, Upload from cloud) on headertoolbar of table with connected plugin {@link sap.m.plugins.UploadSetwithTable UploadSetwithTable} Plugin.<br>
	 * The type of action control placed on the headertoolbar is determined by the {@link sap.m.UploadSetwithTableActionPlaceHolder UploadSetwithTableActionPlaceHolder} enum set.<br>
	 * This control is supposed to be used only within the association of the {@link sap.m.plugins.UploadSetwithTable UploadSetwithTable} Plugin.
	 * @extends sap.ui.core.Control
	 *
	 * @author SAP SE
	 * @version ${version}
	 *
	 * @constructor
	 * @public
	 * @since 1.120
	 * @alias sap.m.upload.ActionsPlaceholder
	 */

	const ActionsPlaceholder = Control.extend("sap.m.upload.ActionsPlaceholder", {
		metadata: {
			library: "sap.m",
			interfaces: ["sap.m.IOverflowToolbarContent"],
			properties: {
				/**
				 * Defines the enum value that determines which control gets substituted.
				 */
				placeholderFor : {type: "sap.m.UploadSetwithTableActionPlaceHolder"}
			},
			aggregations: {
				/**
				 * The action control to be rendered in the placeholder.
				 */
				_actionButton: {type: "sap.ui.core.Control", multiple: false, visibility: "hidden"}
			}
		},
		getOverflowToolbarConfig: function() {
			return {
				canOverflow: true,
				propsUnrelatedToSize: ["placeholderFor"]
			};
		},
		renderer: {
			apiVersion: 2,
			render: function (oRm, oControl) {
				// Wrapper element is required so that getDomRef() returns a valid node.
				// Without it, OverflowToolbar measures this control as 0px wide, causing
				// the overflow button to be positioned outside the toolbar boundary.
				// openStart(tag, oControl) already propagates all custom style classes
				// (e.g. sapMBarChild added by OverflowToolbar) to the wrapper element,
				// so no manual class transfer to the inner action control is needed.
				oRm.openStart("div", oControl);
				oRm.openEnd();
				if (oControl?.getPlaceholderFor()) {
					oRm.renderControl(oControl.getAggregation("_actionButton"));
				}
				oRm.close("div");
			}
		}
	});

	return ActionsPlaceholder;
});
