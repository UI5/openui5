/* global QUnit */

sap.ui.define([
	"sap/base/security/URLListValidator",
	"sap/base/Log",
	"sap/ui/core/mvc/XMLView",
	"sap/ui/fl/util/IFrame",
	"sap/ui/fl/util/FocusPolicy",
	"sap/ui/fl/Utils",
	"sap/ui/model/json/JSONModel",
	"sap/ui/qunit/utils/nextUIUpdate",
	"sap/ui/thirdparty/sinon-4"
], function(
	URLListValidator,
	Log,
	XMLView,
	IFrame,
	FocusPolicy,
	Utils,
	JSONModel,
	nextUIUpdate,
	sinon
) {
	"use strict";

	const sandbox = sinon.createSandbox();

	const sTitle = "IFrame Title";
	const sProtocol = "https";
	const sOpenUI5Url = `${sProtocol}://openui5.org/`;
	const sDefaultSize = "500px";
	const sUserFirstName = "John";
	const sUserLastName = "Doe";
	const sUserFullName = `${sUserFirstName} ${sUserLastName}`;
	const sUserEmail = `${(`${sUserFirstName}.${sUserLastName}`).toLowerCase()}@sap.com`;

	function checkUrl(assert, oIFrame, sExpectedUrl, sDescription) {
		assert.strictEqual(
			oIFrame.getUrl(),
			sExpectedUrl,
			sDescription || "then the url is properly updated"
		);
		assert.strictEqual(
			oIFrame.getIFrameDomRef().src,
			sExpectedUrl,
			"then the iframe src is properly updated"
		);
	}

	QUnit.module("Basic properties", {
		beforeEach() {
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: sOpenUI5Url,
				title: sTitle
			});
			this.oIFrame.placeAt("qunit-fixture");
		},
		afterEach() {
			this.oIFrame.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when trying to set the url to an invalid value", async function(assert) {
			const oErrorStub = sandbox.stub(Log, "error");
			// eslint-disable-next-line no-script-url
			this.oIFrame.setUrl("javascript:someJs");
			await nextUIUpdate();
			assert.ok(oErrorStub.calledOnce, "then an error is logged");
			checkUrl(assert, this.oIFrame, sOpenUI5Url, "then the value is rejected");
		});

		QUnit.test("when changing a navigation parameter only", async function(assert) {
			await nextUIUpdate();
			const sNewUrl = `${sOpenUI5Url}#someNavParameter`;
			const oOldIframeDomRef = this.oIFrame.getIFrameDomRef();
			this.oIFrame.setUrl(sNewUrl);
			await nextUIUpdate();
			checkUrl(assert, this.oIFrame, sNewUrl);
			const oNewIframeDomRef = this.oIFrame.getIFrameDomRef();
			assert.notStrictEqual(
				oOldIframeDomRef,
				oNewIframeDomRef,
				"then a fresh iframe was created"
			);
			assert.notStrictEqual(
				oOldIframeDomRef.getAttribute("id"),
				oNewIframeDomRef.getAttribute("id"),
				"then the iframe has a new id"
			);

			// Change the navigation parameter again
			this.oIFrame.setUrl(`${sOpenUI5Url}#someNavParameter,someOtherNavParameter`);
			await nextUIUpdate();

			await checkUrl(assert, this.oIFrame, `${sOpenUI5Url}#someNavParameter,someOtherNavParameter`);
			const oNewestIframeDomRef = this.oIFrame.getIFrameDomRef();
			assert.notStrictEqual(
				oNewIframeDomRef,
				oNewestIframeDomRef,
				"then a fresh iframe was created again"
			);
			assert.notStrictEqual(
				oNewIframeDomRef.getAttribute("id"),
				oNewestIframeDomRef.getAttribute("id"),
				"then the iframe has a new id again"
			);
		});

		QUnit.test("when iframe is created with default advanced settings", async function(assert) {
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().sandbox.value,
				"allow-forms allow-popups allow-scripts allow-modals allow-same-origin",
				"then the default sandbox attributes are set correctly"
			);
		});

		QUnit.test("when iframe is created with default allowFocusWithoutUserActivation and policy is supported, no allow attribute is set", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(true);
			this.oIFrame.invalidate();
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().getAttribute("allow"),
				null,
				"then no permission policy attribute is rendered (legacy default allows focus stealing)"
			);
		});

		QUnit.test("when allowFocusWithoutUserActivation is false and policy is supported, the focus-without-user-activation permission policy is set", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(true);
			this.oIFrame.setAllowFocusWithoutUserActivation(false);
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().getAttribute("allow"),
				"focus-without-user-activation 'none'",
				"then the permission policy preventing focus stealing is set"
			);
		});

		QUnit.test("when iframe is created and browser does not support the policy, no allow attribute is set", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(false);
			this.oIFrame.setAllowFocusWithoutUserActivation(false);
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().getAttribute("allow"),
				null,
				"then no permission policy attribute is rendered"
			);
		});

		QUnit.test("when allowFocusWithoutUserActivation is enabled, no permission policy is set", async function(assert) {
			sandbox.stub(FocusPolicy, "isFocusPolicySupported").returns(true);
			this.oIFrame.setAllowFocusWithoutUserActivation(true);
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().getAttribute("allow"),
				null,
				"then no permission policy restricting focus is set"
			);
		});

		QUnit.test("when iframe is updated with advanced settings", async function(assert) {
			this.oIFrame.setAdvancedSettings({
				additionalSandboxParameters: ["allow-presentation"],
				"allow-forms": true,
				"allow-popups": false,
				"allow-scripts": false,
				"allow-modals": false,
				"allow-same-origin": false
			});
			await nextUIUpdate();
			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().sandbox.value,
				"allow-forms allow-presentation",
				"then the custom sandbox attributes are set correctly"
			);
		});

		QUnit.test("when the iframe parent changes resulting in the re-creation of the contentWindow", async function(assert) {
			await nextUIUpdate();

			// Move the iframe to a new parent
			const oNewDiv = document.createElement("div");
			document.getElementById("qunit-fixture").appendChild(oNewDiv);
			oNewDiv.appendChild(this.oIFrame.getDomRef());
			await nextUIUpdate();

			assert.strictEqual(
				this.oIFrame.getIFrameDomRef().src,
				sOpenUI5Url,
				"then the iframe src is still correct"
			);
		});
	});

	QUnit.module("Rendering tests", {
		afterEach() {
			this.oIFrame?.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("When setting the size to absolute values", async function(assert) {
			this.oIFrame = new IFrame({
				width: "500px",
				height: "50rem",
				url: sOpenUI5Url
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			const mIframeDimensions = this.oIFrame.getIFrameDomRef().getBoundingClientRect();
			const rootFontSize = parseFloat(
				getComputedStyle(document.documentElement).fontSize
			);
			assert.strictEqual(
				mIframeDimensions.width,
				500,
				"then the iframe width is scaled correctly"
			);
			assert.strictEqual(
				Math.round(mIframeDimensions.height / rootFontSize),
				50,
				"then the iframe height is scaled correctly"
			);
		});

		QUnit.test("When setting the size to relative values", async function(assert) {
			this.oIFrame = new IFrame({
				width: "50%",
				height: "50%",
				url: sOpenUI5Url
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			const mParentDimensions = this.oIFrame.getDomRef().parentNode.getBoundingClientRect();
			const mIframeDimensions = this.oIFrame.getIFrameDomRef().getBoundingClientRect();
			assert.strictEqual(
				mIframeDimensions.width,
				Math.round(mParentDimensions.width / 2),
				"then the iframe width is scaled correctly"
			);
			assert.strictEqual(
				mIframeDimensions.height,
				Math.round(mParentDimensions.height / 2),
				"then the iframe height is scaled correctly"
			);
		});

		QUnit.test("IFrame should not be rendered", async function(assert) {
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: sOpenUI5Url,
				visible: false
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			const oFixtureDom = document.getElementById("qunit-fixture");
			assert.strictEqual(!!oFixtureDom.querySelector("iframe"), false, "No iframe is being rendered");
		});
	});

	QUnit.module("Title Parameter of IFrame is set", {
		async beforeEach() {
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: sOpenUI5Url,
				title: sTitle
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach() {
			this.oIFrame.destroy();
		}
	}, function() {
		QUnit.test("Title is rendered", function(assert) {
			var oFixtureDom = document.getElementById("qunit-fixture");
			var oIframe = oFixtureDom.querySelector("iframe");
			var sFrameTitle = oIframe.getAttribute("title");
			assert.strictEqual(sFrameTitle, sTitle, "Title is being rendered correct");
		});
	});

	QUnit.module("Bindings", {
		async beforeEach() {
			this.oIFrame = new IFrame({
				width: "{model>/width}",
				height: "{model>/height}",
				url: "{model>/protocol}://{model>/flavor}/"
			});
			this.oModel = new JSONModel({
				width: sDefaultSize,
				height: sDefaultSize,
				protocol: sProtocol,
				flavor: "openui5"
			});
			this.oIFrame.setModel(this.oModel, "model");
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
		},
		afterEach() {
			this.oIFrame.destroy();
			this.oModel.destroy();
		}
	}, function() {
		QUnit.test("getFocusDomRef", function(assert) {
			var oFocusDomRef = this.oIFrame.getFocusDomRef();
			var oFixtureDom = document.getElementById("qunit-fixture");
			var oIframe = oFixtureDom.querySelector("iframe");
			assert.strictEqual(oIframe, oFocusDomRef, "Returns the iframe DOM element");
		});

		QUnit.test("URL should refresh if bound to a changing model", async function(assert) {
			const sSapUI5Url = `${sProtocol}://sapui5/`;
			this.oModel.setProperty("/flavor", "sapui5");

			await nextUIUpdate();
			checkUrl(assert, this.oIFrame, sSapUI5Url);
		});

		QUnit.test("URL should be unbound on update", function(assert) {
			const sOriginalModelValue = this.oModel.getData().flavor;
			this.oIFrame.applySettings({ url: "{model>/flavor}" });
			this.oIFrame.applySettings({ url: "some plain text" });
			assert.strictEqual(
				this.oModel.getData().flavor,
				sOriginalModelValue,
				"no data leaks back through old bindings"
			);
		});
	});

	QUnit.module("Bound URL validation", {
		beforeEach() {
			this.oModel = new JSONModel({ protocol: "https", flavor: "openui5" });
			this.oIFrame = new IFrame({ url: "{model>/protocol}://{model>/flavor}/" });
			this.oIFrame.setModel(this.oModel, "model");
		},
		afterEach() {
			this.oIFrame.destroy();
			this.oModel.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("URL bindings resolving to an unsafe protocol are rejected", function(assert) {
			const oErrorStub = sandbox.stub(Log, "error");
			this.oModel.setProperty("/protocol", "javascript");
			assert.strictEqual(this.oIFrame.getUrl(), "https://openui5/", "then the previously valid URL is retained");
			assert.ok(oErrorStub.calledOnce, "then the resolved URL fails validation");
		});

		QUnit.test("URL bindings resolving to mixed content are rejected", function(assert) {
			sandbox.stub(IFrame, "_getDocumentLocation").returns({ protocol: "https:", href: "https://example.com" });
			const oErrorStub = sandbox.stub(Log, "error");
			this.oModel.setProperty("/protocol", "http");
			assert.strictEqual(this.oIFrame.getUrl(), "https://openui5/", "then the previously valid URL is retained");
			assert.ok(oErrorStub.calledOnce, "then the resolved URL fails validation");
		});

		QUnit.test("URL bindings resolving to a forbidden host are rejected", function(assert) {
			URLListValidator.add("https", "openui5");
			try {
				const oErrorStub = sandbox.stub(Log, "error");
				this.oModel.setProperty("/flavor", "forbidden.example.invalid");
				assert.strictEqual(this.oIFrame.getUrl(), "https://openui5/", "then the previously valid URL is retained");
				assert.ok(oErrorStub.calledOnce, "then customer URL restrictions are enforced on the resolved URL");
			} finally {
				URLListValidator.clear();
			}
		});
	});

	QUnit.module("UserInfo binding (UserInfo service available)", {
		async beforeEach() {
			sandbox.stub(Utils, "getUshellContainer").returns(true);
			stubGetUShellService(sUserEmail, sUserFullName, sUserFirstName, sUserLastName);
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: `${sOpenUI5Url}?domain={$user>/domain}`
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			await this.oIFrame.waitForInit();
		},
		afterEach() {
			this.oIFrame.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("URL should contain user information", function(assert) {
			assert.strictEqual(this.oIFrame.getUrl(), `${sOpenUI5Url}?domain=sap.com`, "URL is the expected one");
		});
	});

	QUnit.module("UserInfo binding (UserInfo service available but no email)", {
		async beforeEach() {
			sandbox.stub(Utils, "getUshellContainer").returns(true);
			stubGetUShellService(undefined, sUserFullName, sUserFirstName, sUserLastName);
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: `${sOpenUI5Url}?domain={$user>/domain}`
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			await this.oIFrame.waitForInit();
		},
		afterEach() {
			this.oIFrame.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("URL should contain user information", function(assert) {
			assert.strictEqual(this.oIFrame.getUrl(), `${sOpenUI5Url}?domain=`, "URL is the expected one");
		});
	});

	QUnit.module("UserInfo binding (UserInfo service not available)", {
		async beforeEach() {
			sandbox.stub(Utils, "getUshellContainer").returns(false);
			this.oIFrame = new IFrame({
				width: sDefaultSize,
				height: sDefaultSize,
				url: `${sOpenUI5Url}?domain={$user>/domain}`
			});
			this.oIFrame.placeAt("qunit-fixture");
			await nextUIUpdate();
			await this.oIFrame.waitForInit();
		},
		afterEach() {
			this.oIFrame.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("URL should not contain user information", function(assert) {
			assert.strictEqual(this.oIFrame.getUrl(), `${sOpenUI5Url}?domain=`, "URL is the expected one");
		});
	});

	QUnit.module("URL binding in XML view", {
		async beforeEach() {
			sandbox.stub(Utils, "getUshellContainer").returns(true);
			stubGetUShellService(sUserEmail, sUserFullName, sUserFirstName, sUserLastName);
			this.myView = await XMLView.create({
				definition: "<mvc:View xmlns:mvc=\"sap.ui.core.mvc\" xmlns=\"sap.ui.fl.util\">" +
					`<IFrame id="iframe1" url="${sOpenUI5Url}" />` +
					`<IFrame id="iframe2" url="${sOpenUI5Url}?fullName={$user>/fullName}" />` +
					`<IFrame id="iframe3" url="${sOpenUI5Url}?domain={$user>/domain}&amp;{anyModel>/anyProperty}" />` +
					`<IFrame id="iframe4" url="{= '${sOpenUI5Url}?domain=' + \${$user>/domain} }" />` +
					`<IFrame id="iframe5" url="{= '${sOpenUI5Url}?domain=' + (\${$user>/domain}.indexOf('sap.com') !== -1 ? 'SAP' : 'EXTERNAL') }" />` +
					"<IFrame id='iframe6' url='' />" +
				"</mvc:View>"
			});
			var iFrame = this.myView.byId("iframe1");
			this.myView.placeAt("qunit-fixture");
			await nextUIUpdate();
			await iFrame.waitForInit();
		},
		afterEach() {
			this.myView.destroy();
			sandbox.restore();
		}
	}, function() {
		QUnit.test("Non bound URL should be kept as is", function(assert) {
			var iFrame = this.myView.byId("iframe1");
			assert.strictEqual(iFrame.getUrl(), sOpenUI5Url, "Displayed URL is correct");
			assert.strictEqual(iFrame.get_settings().url, sOpenUI5Url, "Settings' URL is correct");
		});
		QUnit.test("Simple binding URL should be reverted back to binding in settings", function(assert) {
			var iFrame = this.myView.byId("iframe2");
			var sExpectedUrl = encodeURI(`${sOpenUI5Url}?fullName=${sUserFullName}`);
			assert.strictEqual(
				iFrame.getUrl(),
				sExpectedUrl,
				"Displayed URL is correct and parameters are properly encoded"
			);
			assert.strictEqual(iFrame.get_settings().url, `${sOpenUI5Url}?fullName={$user>/fullName}`, "Settings' URL is correct");
		});
		QUnit.test("when a passed  url is already encoded", async function(assert) {
			var iFrame = this.myView.byId("iframe2");
			var sEncodedUrl = encodeURI(`${sOpenUI5Url}?someParameter=${sUserFullName}`);
			iFrame.setUrl(sEncodedUrl);
			await nextUIUpdate();
			checkUrl(assert, iFrame, sEncodedUrl, "then it is not encoded again");
		});
		QUnit.test("Simple binding URL (with unexpected reference) should be reverted back to binding in settings", function(assert) {
			var iFrame = this.myView.byId("iframe3");
			assert.strictEqual(iFrame.getUrl(), "about:blank", "Displayed URL is default since the binding can't be resolved");
			assert.strictEqual(iFrame.get_settings().url, `${sOpenUI5Url}?domain={$user>/domain}&{anyModel>/anyProperty}`, "Settings' URL is correct");
		});
		QUnit.test("Complex binding URL is 'converted' to simple binding ('simple' use case)", function(assert) {
			var iFrame = this.myView.byId("iframe4");
			assert.strictEqual(iFrame.getUrl(), `${sOpenUI5Url}?domain=sap.com`, "Displayed URL is correct");
			assert.strictEqual(iFrame.get_settings().url, `${sOpenUI5Url}?domain={$user>/domain}`, "Settings' URL is correct");
		});
		QUnit.test("Complex binding URL is 'converted' to simple binding ('advanced' use case)", function(assert) {
			var iFrame = this.myView.byId("iframe5");
			assert.strictEqual(iFrame.getUrl(), `${sOpenUI5Url}?domain=SAP`, "Displayed URL is correct");
			assert.strictEqual(iFrame.get_settings().url, `${sOpenUI5Url}?domain=EXTERNAL`, "Settings' URL looks corrupted");
		});
		QUnit.test("Binding resolving to empty string (when the entire URL is a parameter resolving to falsy value)", function(assert) {
			const iFrame = this.myView.byId("iframe6");
			assert.strictEqual(iFrame.getUrl(), "about:blank", "URL remains default (about:blank)");
		});
		QUnit.test("Binding resolving to empty string with previously valid value", function(assert) {
			var iFrame = this.myView.byId("iframe1");
			assert.strictEqual(iFrame.getUrl(), sOpenUI5Url, "then initially a valid url is set");
			iFrame.setUrl("");
			assert.strictEqual(iFrame.getUrl(), "about:blank", "then setting an empty string results in about:blank");
		});
	});

	QUnit.module("URL validation", {
		afterEach() {
			sandbox.restore();
		}
	}, () => {
		[
			{ url: "https://[SYNTHETIC-PRODUCT-607]?user=private-iframe-user-607@example.invalid", error: "INVALID_URL" },
			// eslint-disable-next-line no-script-url
			{ url: "javascript:SYNTHETIC-PRODUCT-607?user=private-iframe-user-607@example.invalid", error: "UNSAFE_PROTOCOL" },
			{ url: "http://example.invalid/SYNTHETIC-PRODUCT-607?user=private-iframe-user-607@example.invalid", error: "MIXED_CONTENT" },
			{ url: "file:///SYNTHETIC-PRODUCT-607?user=private-iframe-user-607@example.invalid", error: "FORBIDDEN_URL" }
		].forEach(({ url: sUrl, error: sError }) => {
			QUnit.test(`when validation returns ${sError}, resolved values are not exposed`, function(assert) {
				sandbox.stub(IFrame, "_getDocumentLocation").returns({ protocol: "https:", href: "https://example.invalid" });
				const oResult = IFrame.isValidUrl(sUrl);
				assert.deepEqual(oResult, { result: false, error: IFrame.VALIDATION_ERROR[sError] },
					"then only the validation result and error code are returned, without source data or a stack");
			});
		});

		["URL parsing", "customer URL validation"].forEach((sFailureSource) => {
			QUnit.test(`when ${sFailureSource} throws an error containing resolved values`, function(assert) {
				const sUrl = "https://example.invalid/SYNTHETIC-PRODUCT-607?user=private-iframe-user-607@example.invalid";
				const oSourceError = new Error(`Failed to validate ${sUrl}`);
				if (sFailureSource === "URL parsing") {
					sandbox.stub(IFrame, "_toUrl").throws(oSourceError);
				} else {
					sandbox.stub(URLListValidator, "validate").throws(oSourceError);
				}
				const oResult = IFrame.isValidUrl(sUrl);
				assert.deepEqual(oResult, { result: false, error: IFrame.VALIDATION_ERROR.INVALID_URL },
					"then neither the original error message nor its stack is propagated");
			});
		});

		QUnit.test("when providing an empty string", function(assert) {
			const { result, error } = IFrame.isValidUrl("");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.INVALID_URL);
		});

		QUnit.test("when providing a whitespace-only string", function(assert) {
			const { result, error } = IFrame.isValidUrl("   ");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.INVALID_URL);
		});

		QUnit.test("when providing a non-string value", function(assert) {
			const { result, error } = IFrame.isValidUrl(undefined);
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.INVALID_URL);
		});

		QUnit.test("when providing a valid url", function(assert) {
			const { result, error } = IFrame.isValidUrl("https://example.com");
			assert.strictEqual(result, true, "then the url is allowed");
			assert.strictEqual(error, undefined, "then no error message is returned");
			assert.strictEqual(IFrame.isValidUrl("someRelativeUrl.html").result, true);
		});

		QUnit.test("when providing an invalid url", function(assert) {
			const { result, error } = IFrame.isValidUrl("https://");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.INVALID_URL);
		});

		QUnit.test("when embedding the javascript pseudo protocol", function(assert) {
			// eslint-disable-next-line no-script-url
			const { result, error } = IFrame.isValidUrl("javascript:someJs");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.UNSAFE_PROTOCOL);
		});

		QUnit.test("when embedding a protocol that is blocked by the URLListValidator", function(assert) {
			const { result, error } = IFrame.isValidUrl("file://someFile");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.FORBIDDEN_URL);
		});

		QUnit.test("when embedding about:blank", function(assert) {
			const { result } = IFrame.isValidUrl("about:blank");
			assert.strictEqual(result, true);
		});

		QUnit.test("when allowing the javascript pseudo protocol in the URLListValidator", function(assert) {
			URLListValidator.add("javascript");
			// eslint-disable-next-line no-script-url
			const { result, error } = IFrame.isValidUrl("javascript:someJs");
			assert.strictEqual(result, false, "then it is still forbidden for the iframe");
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.UNSAFE_PROTOCOL);
			URLListValidator.clear();
		});

		QUnit.test("when allowing a non-critical protocol", function(assert) {
			URLListValidator.add("about");
			assert.strictEqual(IFrame.isValidUrl("about:blank").result, true);
			URLListValidator.clear();
		});

		QUnit.test("when embedding http content from a https document", (assert) => {
			sandbox.stub(IFrame, "_getDocumentLocation").returns({
				protocol: "https:",
				href: "https://example.com"
			});
			const { result, error } = IFrame.isValidUrl("http://example.com");
			assert.strictEqual(result, false);
			assert.strictEqual(error, IFrame.VALIDATION_ERROR.MIXED_CONTENT);
		});

		QUnit.test("when embedding https content from a https document", (assert) => {
			sandbox.stub(IFrame, "_getDocumentLocation").returns({
				protocol: "https:",
				href: "https://example.com"
			});
			assert.strictEqual(IFrame.isValidUrl("https://example.com").result, true);
		});

		QUnit.test("when embedding http content from a http document", (assert) => {
			sandbox.stub(IFrame, "_getDocumentLocation").returns({
				protocol: "http:",
				href: "http://example.com"
			});
			assert.strictEqual(IFrame.isValidUrl("http://example.com").result, true);
		});

		QUnit.test("when embedding https content from a http document", (assert) => {
			sandbox.stub(IFrame, "_getDocumentLocation").returns({
				protocol: "http:",
				href: "http://example.com"
			});
			assert.strictEqual(IFrame.isValidUrl("https://example.com").result, true);
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});

	function stubGetUShellService(sEmail, sFullName, sFirstName, sLastName) {
		sandbox.stub(Utils, "getUShellService").resolves({
			getUser() {
				return {
					getEmail() { return sEmail; },
					getFullName() { return sFullName; },
					getFirstName() { return sFirstName; },
					getLastName() { return sLastName; }
				};
			}
		});
	}
});
