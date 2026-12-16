/*!
 * ${copyright}
 */
sap.ui.define([
	"sap/m/p13n/FilterPanel"
], (FilterPanel) => {
	"use strict";

	const MDCFilterPanel = FilterPanel.extend("sap.ui.mdc.p13n.panels.FilterPanel", {
		metadata: {
			library: "sap.ui.mdc"
		},
		renderer: {
			apiVersion: 2
		}
	});

	// restore focus to the filter field after a value is committed; the inner control re-renders
	// (Select/ComboBox) or closes its value-help/suggestion popover (Input), and the core focus-fail
	// redirect would otherwise move focus out of the toolbar-less list row up to the IconTabBar tab,
	// as the row has no persistent tabbable sibling. Deferred so it runs after that async redirect;
	// the guard avoids stealing focus when it is already back inside the field.
	function restoreFieldFocus(oField) {
		setTimeout(() => {
			const oDomRef = oField.getDomRef();
			if (oDomRef && !oDomRef.contains(document.activeElement)) {
				oField.focus();
			}
		}, 0);
	}

	MDCFilterPanel.prototype._createFactoryControl = function(oItem) {
		const oFilterItem = FilterPanel.prototype._createFactoryControl.apply(this, arguments);
		const oField = oFilterItem.getItems?.()?.[0] || oFilterItem;

		if (!oField._bFocusKeeperAttached) {
			oField._bFocusKeeperAttached = true;
			// re-render case: only restore when the field actually held focus before re-rendering
			oField.addEventDelegate({
				onBeforeRendering: () => {
					oField._bHadFocus = !!oField.getDomRef()?.contains(document.activeElement);
				},
				onAfterRendering: () => {
					if (oField._bHadFocus) {
						oField._bHadFocus = false;
						restoreFieldFocus(oField);
					}
				}
			}, this);
			// commit case: a user change in this field means focus belongs here, even if it already left
			if (oField.attachChange) {
				oField.attachChange(() => {
					restoreFieldFocus(oField);
				});
			}
		}

		return oFilterItem;
	};

	return MDCFilterPanel;
});
