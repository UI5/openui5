/*global QUnit, sinon*/

sap.ui.define([
	"sap/ui/support/supportRules/WCBConfig"
], function (WCBConfig) {
	"use strict";

	const URI_PARAMS = {
		origin: "test-wcbconfig-origin",
		frameId: "test-wcbconfig-frame-identifier"
	};

	/**
	 * Runs a callback while the page URL contains the given extra query string, then restores the original URL.
	 * @param {string} sExtraQuery Query string to append (without leading "&")
	 * @param {function} fnCallback Callback to run
	 */
	function withExtraQuery(sExtraQuery, fnCallback) {
		const sOriginalUrl = window.location.href;
		const sSeparator = window.location.search ? "&" : "?";

		window.history.replaceState(null, "", sOriginalUrl + sSeparator + sExtraQuery);
		try {
			fnCallback();
		} finally {
			window.history.replaceState(null, "", sOriginalUrl);
		}
	}

	QUnit.module("getOrigin");

	QUnit.test("Returns the origin URI parameter when it is present", function (assert) {
		// arrange
		const oParamStub = sinon.stub(WCBConfig.prototype, "getOriginURIParameter").returns("http://opener.example");

		// act
		const oConfig = new WCBConfig({
			modulePath: "sap/ui/support",
			receivingWindow: "supportTool",
			uriParams: URI_PARAMS
		});

		// assert
		assert.strictEqual(oConfig.getOrigin(), "http://opener.example", "The origin from the URI parameter should be returned");

		// clean
		oParamStub.restore();
	});

	QUnit.test("Falls back to the current origin when the URI parameter is missing", function (assert) {
		// arrange: the test page URL does not contain the origin parameter
		const oConfig = new WCBConfig({
			modulePath: "sap/ui/support",
			receivingWindow: "supportTool",
			uriParams: URI_PARAMS
		});

		// act
		const sOrigin = oConfig.getOrigin();

		// assert
		assert.ok(sOrigin, "The origin should never be empty");
		assert.strictEqual(sOrigin, window.location.origin, "The origin should be built from the current location");
	});

	QUnit.test("Falls back to the current origin when no URI parameters are configured", function (assert) {
		// arrange
		const oConfig = new WCBConfig({
			modulePath: "sap/ui/support",
			receivingWindow: "supportTool"
		});

		// act
		const sOrigin = oConfig.getOrigin();

		// assert
		assert.ok(sOrigin, "The origin should never be empty");
		assert.strictEqual(sOrigin, window.location.origin, "The origin should be built from the current location");
	});

	QUnit.test("Uses the origin of the module path when it resolves to another host (CDN)", function (assert) {
		// arrange: simulate UI5 loaded from a CDN
		const oToUrlStub = sinon.stub(sap.ui.require, "toUrl").returns("https://ui5.sap.com/resources/sap/ui/support");
		const oConfig = new WCBConfig({
			modulePath: "sap/ui/support",
			receivingWindow: "supportTool",
			uriParams: URI_PARAMS
		});

		// act
		const sOrigin = oConfig.getOrigin();

		// clean (before asserting, so a failure cannot leave the loader stubbed)
		oToUrlStub.restore();

		// assert
		assert.ok(sOrigin, "The origin should never be empty");
		assert.strictEqual(sOrigin, "https://ui5.sap.com", "The origin of the module path should be returned");
	});

	QUnit.test("Reads the origin from the real URI parameter", function (assert) {
		withExtraQuery(URI_PARAMS.origin + "=" + encodeURIComponent("http://opener.example"), () => {
			// act
			const oConfig = new WCBConfig({
				modulePath: "sap/ui/support",
				receivingWindow: "supportTool",
				uriParams: URI_PARAMS
			});

			// assert
			assert.strictEqual(oConfig.getOrigin(), "http://opener.example", "The origin should be read from the page URL");
		});
	});

	QUnit.test("Falls back to the current origin when the URI parameter value is empty", function (assert) {
		withExtraQuery(URI_PARAMS.origin + "=", () => {
			// act
			const oConfig = new WCBConfig({
				modulePath: "sap/ui/support",
				receivingWindow: "supportTool",
				uriParams: URI_PARAMS
			});
			const sOrigin = oConfig.getOrigin();

			// assert
			assert.ok(sOrigin, "The origin should never be empty");
			assert.strictEqual(sOrigin, window.location.origin, "An empty parameter value should be ignored");
		});
	});

	QUnit.test("Falls back to the current origin when the configured parameter name is empty", function (assert) {
		// arrange: the page URL has no parameter with an empty name
		const oConfig = new WCBConfig({
			modulePath: "sap/ui/support",
			receivingWindow: "supportTool",
			uriParams: { origin: "", frameId: URI_PARAMS.frameId }
		});

		// act
		const sOrigin = oConfig.getOrigin();

		// assert
		assert.ok(sOrigin, "The origin should never be empty");
		assert.strictEqual(sOrigin, window.location.origin, "The origin should be built from the current location");
	});

	QUnit.test("Uses an empty-named URI parameter when the configured parameter name is empty", function (assert) {
		withExtraQuery("=" + encodeURIComponent("http://opener.example"), () => {
			// act
			const oConfig = new WCBConfig({
				modulePath: "sap/ui/support",
				receivingWindow: "supportTool",
				uriParams: { origin: "", frameId: URI_PARAMS.frameId }
			});

			// assert
			assert.strictEqual(oConfig.getOrigin(), "http://opener.example", "The value of the empty-named parameter should be returned");
		});
	});

	QUnit.test("Falls back to the current origin when the empty-named URI parameter has an empty value", function (assert) {
		withExtraQuery("=", () => {
			// act
			const oConfig = new WCBConfig({
				modulePath: "sap/ui/support",
				receivingWindow: "supportTool",
				uriParams: { origin: "", frameId: URI_PARAMS.frameId }
			});
			const sOrigin = oConfig.getOrigin();

			// assert
			assert.ok(sOrigin, "The origin should never be empty");
			assert.strictEqual(sOrigin, window.location.origin, "An empty parameter value should be ignored");
		});
	});
});
