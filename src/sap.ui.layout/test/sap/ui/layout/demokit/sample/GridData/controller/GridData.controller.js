sap.ui.define([
	'sap/ui/core/Element',
	'sap/ui/core/mvc/Controller'
],
	function(Element, Controller) {
		'use strict';

		/*
		 * Demo-only plumbing: each Slider resizes the VerticalLayout wrapping the next Grid so its
		 * containerQuery="true" breakpoints re-evaluate against that width, making the GridData behaviour
		 * (span/indent overrides, linebreak, visibility) observable without resizing the browser window.
		 */
		return Controller.extend('sap.ui.layout.sample.GridData.controller.GridData', {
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
