/*global QUnit */
sap.ui.define(
	["sap/ui/core/Core", "sap/m/CustomTile", "sap/m/TileContainer"],
	function(oCore, CustomTile, TileContainer) {
		"use strict";

		QUnit.module("Dimensions");

		QUnit.test('ShouldHaveAccessibilityAttributes', function (assert) {
			// SUT
			const sut = new CustomTile();
			const tiles = [sut, new CustomTile()];
			const cnt = new TileContainer({tiles: tiles});

			cnt.placeAt("qunit-fixture");
			// Act
			oCore.applyChanges();
			// Assert
			assert.equal(sut.$().attr('role'), 'option', 'option, option; equal success');
			assert.equal(sut.$().attr('aria-posinset'), 1, '1, 1; equal success');
			assert.equal(sut.$().attr('aria-setsize'), 2, '2, 2; equal success');
			cnt.destroy();
		});
	}
);