sap.ui.define(['sap/ui/core/Element', 'sap/ui/core/mvc/Controller'],
	function(Element, Controller) {
		'use strict';

		/*
		 * Demo-only plumbing: each Slider resizes the VerticalLayout that wraps the next Grid, so you can
		 * watch the Grid re-flow live. Because every Grid in the view sets containerQuery="true", the
		 * breakpoints (XL/L/M/S) are evaluated against that wrapper's width rather than the browser window.
		 * None of this is required to use Grid - it exists only to make the responsive behaviour observable
		 * inside the Demo Kit frame.
		 */
		return Controller.extend('sap.ui.layout.sample.GridProperties.controller.GridProperties', {
			onSliderMoved: function (oEvent) {
				var iValue = oEvent.getParameter('value'),
					$oGridWrapperRef = this._getNextGridRef(oEvent.getSource());

				this._changeGridWrapperWidth($oGridWrapperRef, iValue);
			},

			_getNextGridRef: function (oSlider) {
				return oSlider ? oSlider.$().parent().next().find('.gridWrapper') : null;
			},

			_changeGridWrapperWidth: function ($oGridWrapper, iValue) {
				if (!$oGridWrapper) {
					return;
				}

				Element.closestTo($oGridWrapper[0]).setWidth(iValue + '%');
			}
		});
	});
