/*
 * ${copyright}
 */

sap.ui.define(['sap/ui/Device', "sap/ui/core/Lib"],
	function(Device, Library) {
		"use strict";

		/**
		 * ColorPalette renderer.
		 * @namespace
		 */
		const ColorPaletteRenderer = {
			apiVersion: 2
		};


		// reference to the message bundle
		const oLibraryResourceBundle = Library.getResourceBundleFor("sap.m");

		/**
		 * Renders the HTML for the given control, using the provided {@link sap.ui.core.RenderManager}.
		 *
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 * @param {sap.m.ColorPalette} oColorPalette A palette instance
		 */
		ColorPaletteRenderer.render = function (oRm, oColorPalette) {
			oRm.openStart("div", oColorPalette);
			oRm.class("sapMColorPalette");
			oRm.openEnd();

			//render default button
			if (oColorPalette._getShowDefaultColorButton()) {
				this.renderDefaultColorButton(oRm, oColorPalette);
				this.renderSeparator(oRm);
			}

			//render squares
			this.renderSwatches(oRm, oColorPalette);


			//render more colors button
			if (oColorPalette._getShowMoreColorsButton()) {
				this.renderSeparator(oRm);
				this.renderMoreColorsButton(oRm, oColorPalette);
				if (Device.system.phone) { // for phones there should be one additional separator after More Colors
					this.renderSeparator(oRm);
				}
			}

			//render Recent Colors section
			if (oColorPalette._getShowRecentColorsSection()) {
				if (!oColorPalette._getShowMoreColorsButton() || !Device.system.phone) {
					this.renderSeparator(oRm);
				}

				this.renderRecentColorsSection(oRm, oColorPalette);
				if (Device.system.phone) {
					this.renderSeparator(oRm);
				}
			}
			oRm.close("div"); //close palette container
		};

		/**
		 * Renders the palette color boxes.
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 * @param {sap.m.ColorPalette} oColorPalette A palette instance
		 */
		ColorPaletteRenderer.renderSwatches = function (oRm, oColorPalette) {
			const sColors = oColorPalette.getColors();
			const sSelectedColor = oColorPalette.getSelectedColor();
			const bInMainRegion = oColorPalette._isSelectedInMainRegion();
			const iSelectedColorIndex = sColors.indexOf(sSelectedColor);

			oRm.openStart("div", `${oColorPalette.getId()}-swatchCont-paletteColor`);
			oRm.class("sapMColorPaletteContent");
			oRm.attr("data-sap-ui-region", "main-colors-palette");
			oRm.accessibilityState(oColorPalette, {
				"role": "region",
				"label": oLibraryResourceBundle.getText("COLOR_PALETTE_SWATCH_CONTAINER_TITLE", [sColors.length])
			});
			oRm.openEnd();

			sColors.forEach((sColor, iIndex) => {
				const bIsSelected = bInMainRegion && iSelectedColorIndex === iIndex && sColor === sSelectedColor;
				this.renderSquare(oRm, oColorPalette, sColor, iIndex, false, bIsSelected);
			});

			oRm.close("div"); //close palette squares container
		};

		/**
		 * Renders one palette color box.
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 * @param {sap.m.ColorPalette} oColorPalette A palette instance
		 * @param {sap.ui.core.CSSColor} sColor A color used as background
		 * @param {number} iIndex the index of the color amongst its siblings
		 * @param {boolean} bIsRecentColor is in Recent Colors section
		 * @param {boolean} bIsSelected is currently selected
		 */
		ColorPaletteRenderer.renderSquare = function (oRm, oColorPalette, sColor, iIndex, bIsRecentColor, bIsSelected) {
			const sColorNameAria = oColorPalette._getSwatchLabel(sColor, iIndex, bIsRecentColor);

			const aTooltips = bIsRecentColor ? oColorPalette._aRecentSwatchTooltips : oColorPalette._aPaletteSwatchTooltips;
			const oTooltipEnablement = aTooltips && aTooltips[iIndex];
			const sSwatchId = bIsRecentColor
				? `${oColorPalette.getId()}-swatchCont-recentColors-${iIndex}`
				: `${oColorPalette.getId()}-swatchCont-paletteColor-${iIndex}`;

			oRm.openStart("div", sSwatchId);
			oRm.class("sapMColorPaletteSquare");
			if (bIsRecentColor && sColor === "") {
				oRm.class("sapMRecentColorSquareDisabled");
			}

			if (bIsSelected) {
				oRm.class("sapMColorPaletteSquareSelected");
			}
			oRm.attr("data-sap-ui-color", sColor);
			oRm.attr("tabindex", "-1");
			if (!oTooltipEnablement) {
				oRm.attr("title", sColorNameAria);
			}
			const mAccProps = {
				"role": "button",
				"label": sColorNameAria,
				"pressed": bIsSelected
			};

			oRm.accessibilityState(oColorPalette, mAccProps);
			oRm.openEnd();
			oRm.openStart("div");
			oRm.style("background-color", sColor);
			oRm.openEnd();
			oRm.close("div");
			oRm.close("div");
		};

		ColorPaletteRenderer.renderSeparator = function (oRm) {
			oRm.openStart("div");
			oRm.class("sapMColorPaletteSeparator");
			oRm.openEnd();
			oRm.voidStart("hr");
			oRm.voidEnd();
			oRm.close("div");
		};

		/**
		 * Renders the default color button.
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 * @param {sap.m.ColorPalette} oColorPalette A palette instance
		 */
		ColorPaletteRenderer.renderDefaultColorButton = function (oRm, oColorPalette) {
			oRm.renderControl(oColorPalette._getDefaultColorButton());
		};

		/**
		 * Renders the more colors button.
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 * @param {sap.m.ColorPalette} oColorPalette A palette instance
		 */
		ColorPaletteRenderer.renderMoreColorsButton = function (oRm, oColorPalette) {
			oRm.renderControl(oColorPalette._getMoreColorsButton());
		};

		/**
		 * Renders the Recent Colors section.
		 * @param {sap.ui.core.RenderManager} oRm the RenderManager that can be used for writing to the render output buffer
		 */
		ColorPaletteRenderer.renderRecentColorsSection = function (oRm, oColorPalette) {
			const aRecentColors = oColorPalette._getRecentColors();
			const iCountOfBoxes = 5;
			const sContainer = oLibraryResourceBundle.getText("COLOR_PALETTE_SWATCH_RECENT_COLOR_CONTAINER_TITLE", [aRecentColors.length]);
			const bInRecentColorsRegion = oColorPalette._isSelectedInRecentColors();
			const sSelectedColor = oColorPalette.getSelectedColor();

			oRm.openStart("div", `${oColorPalette.getId()}-swatchCont-recentColors`);
			oRm.class("sapMColorPaletteContent");
			oRm.attr("data-sap-ui-region", "recent-colors-palette");
			oRm.attr("role","region");
			oRm.attr("aria-label",sContainer); // Change with translation variable
			oRm.openEnd();
			// Use render square function
			for (let i = 0; i < iCountOfBoxes; i++) {
				const sColor = aRecentColors[i] || "";
				const bIsSelected = bInRecentColorsRegion && i == 0 && sSelectedColor && (sColor === sSelectedColor);
				this.renderSquare(oRm, oColorPalette, sColor, i, true, bIsSelected);
			}
			oRm.close("div");
		};

		return ColorPaletteRenderer;

	}, /* bExport= */ true);
