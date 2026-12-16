/*!
 * ${copyright}
 */

sap.ui.define([
	"sap/m/OverflowToolbarRenderer",
	"sap/ui/dt/ZIndexConstants"
],
function(
	OverflowToolbarRenderer,
	ZIndexConstants
) {
	"use strict";

	const BaseRenderer = OverflowToolbarRenderer.extend("sap.ui.rta.toolbar.BaseRenderer", {
		apiVersion: 2,
		decorateRootElement(...aArgs) {
			OverflowToolbarRenderer.decorateRootElement.apply(this, aArgs);
			const [oRM, oControl] = aArgs;

			oRM.class("sapUiRtaToolbar");
			oRM.class(`color_${oControl.getColor()}`);

			// setting type if it exists
			if (oControl.type) {
				oRM.class(`type_${oControl.type}`);
			}

			// setting z-index to constant value
			oRM.style("z-index", ZIndexConstants.INTERACTIVE_Z_INDEX);
		}
	});

	return BaseRenderer;
});
