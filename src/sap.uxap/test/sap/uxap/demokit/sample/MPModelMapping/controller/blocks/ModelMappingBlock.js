sap.ui.define(["sap/uxap/BlockBase"], function (BlockBase) {
	"use strict";

	/* BlockBase subclass whose view consumes the "Contact" model produced by the ModelMapping in the page view. */
	return BlockBase.extend("sap.uxap.sample.MPModelMapping.view.blocks.ModelMappingBlock", {
		metadata: {
			/* no additional views provided */
		}
	});
});
