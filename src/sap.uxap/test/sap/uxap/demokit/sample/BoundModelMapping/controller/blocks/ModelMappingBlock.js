sap.ui.define(["sap/uxap/BlockBase"], function (BlockBase) {
	"use strict";

	/* BlockBase subclass whose view consumes the "Contact" model produced by the bound-path ModelMapping. */
	return BlockBase.extend("sap.uxap.sample.BoundModelMapping.view.blocks.ModelMappingBlock", {
		metadata: {
			/* no additional views provided */
		}
	});
});
