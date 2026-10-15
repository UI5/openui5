/*!
 * ${copyright}
 */
sap.ui.define([], function() {
	"use strict";

	const ContactDetailsRenderer = {
		apiVersion: 2
	};

	ContactDetailsRenderer.render = function(oRenderManager, oContactDetails) {
		const oContent = oContactDetails.getAggregation("_content");
		const oAriaLabelText = oContactDetails.getAggregation("_ariaLabelText");

		oRenderManager.openStart("div", oContactDetails);
		oRenderManager.openEnd();

		if (oAriaLabelText) {
			oRenderManager.renderControl(oAriaLabelText);
		}

		oRenderManager.renderControl(oContent);

		oRenderManager.close("div");
	};

	return ContactDetailsRenderer;

});