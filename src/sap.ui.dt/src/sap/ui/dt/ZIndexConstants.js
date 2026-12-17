/*!
 * ${copyright}
 */

sap.ui.define([], function() {
	"use strict";

	/**
	 * Z-Index constants for proper layering in Design Time and Runtime Authoring
	 *
	 * Layering system:
	 * - App content (UIArea): z-index 0 - base layer for application content
	 * - Overlays: z-index 1 - design-time overlays above app content
	 * - Interactive elements: z-index 2 - toolbars, resize handles, and other interactive elements
	 * - Above scroll container: z-index 3 - overlays of controls which are positioned above the scrollable content
	 *   (e.g. sticky/floating footers) and must not be covered by the scroll container overlay (interactive layer)
	 */
	return {
		APP_CONTENT_Z_INDEX: "0",
		OVERLAY_Z_INDEX: "1",
		INTERACTIVE_Z_INDEX: "2",
		ABOVE_SCROLL_CONTAINER_Z_INDEX: "3"
	};
});
