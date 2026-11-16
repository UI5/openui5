/* global QUnit */

sap.ui.define([
	"sap/base/util/merge",
	"sap/ui/thirdparty/sinon-4",
	"sap/ui/fl/initial/_internal/FlexConfiguration",
	"sap/ui/fl/Layer",
	"sap/ui/fl/initial/_internal/StorageUtils",
	"test-resources/sap/ui/fl/qunit/FlQUnitUtils"
], function(
	merge,
	sinon,
	FlexConfiguration,
	Layer,
	Utils,
	FlQUnitUtils
) {
	"use strict";

	var sandbox = sinon.createSandbox();
	var TEST_CONNECTORS = ["apply/someConnector", "write/someConnector"];

	function sortConnectors(mConnectors) {
		return mConnectors.sort(function(oConnectorA, oConnectorB) {
			return oConnectorA.connector > oConnectorB.connector ? -1 : 1;
		});
	}

	function getEmptyFlexDataWithIndex(iIndex) {
		return { ...Utils.getEmptyFlexDataResponse(), index: iIndex };
	}

	function checkModuleName(vDependencies) {
		return [].concat(vDependencies).some(function(sDependency) {
			return (
				/sap\/ui\/fl.*connectors/i.test(sDependency)
				|| TEST_CONNECTORS.indexOf(sDependency) > -1
			);
		});
	}

	QUnit.module("getGroupedFlexObjects (including getEmptyFlexDataResponse)", {
		beforeEach() {
			this.oEmptyResponse = {
				USER: getEmptyFlexDataWithIndex(6),
				PUBLIC: getEmptyFlexDataWithIndex(5),
				CUSTOMER: getEmptyFlexDataWithIndex(4),
				CUSTOMER_BASE: getEmptyFlexDataWithIndex(3),
				PARTNER: getEmptyFlexDataWithIndex(2),
				VENDOR: getEmptyFlexDataWithIndex(1),
				BASE: getEmptyFlexDataWithIndex(0)
			};

			this.oVariantManagementRef = "varManRef";
			this.oCtrlVariantUser = {
				fileType: "ctrl_variant",
				layer: Layer.USER
			};
			this.oCtrlVariantCustomer = {
				fileType: "ctrl_variant",
				layer: Layer.CUSTOMER
			};
			this.oCtrlVariantUserWithVMR = {
				fileType: "ctrl_variant",
				layer: Layer.USER,
				variantManagementReference: this.oVariantManagementRef
			};
			this.oCtrlVariantCustomerWithVMR = {
				fileType: "ctrl_variant",
				layer: Layer.CUSTOMER,
				variantManagementReference: this.oVariantManagementRef
			};
			this.oCtrlVariantManagUser = {
				fileType: "ctrl_variant_management_change",
				layer: Layer.USER
			};
			this.oCtrlVariantManagCustomer = {
				fileType: "ctrl_variant_management_change",
				layer: Layer.CUSTOMER
			};
			this.oAppDescriptorCustomer = {
				fileType: "change",
				appDescriptorChange: true,
				layer: Layer.CUSTOMER
			};
			this.oChangeUser = {
				fileType: "change",
				layer: Layer.USER
			};
			this.oChangeCustomer = {
				fileType: "change",
				layer: Layer.CUSTOMER
			};
			this.oChangeUserWithVMR = {
				fileType: "change",
				layer: Layer.USER,
				variantReference: this.oVariantManagementRef
			};
			this.oChangeCustomerWithVMR = {
				fileType: "change",
				layer: Layer.CUSTOMER,
				variantReference: this.oVariantManagementRef
			};
			this.oVariantUser = {
				fileType: "variant",
				layer: Layer.USER,
				creation: "2021-01-01T12:00:00.000Z"
			};
			this.oVariantChangeUser1 = {
				fileType: "change",
				changeType: "updateVariant",
				layer: Layer.USER,
				creation: "2021-01-01T12:00:00.000Z"
			};
			this.oVariantChangeUser2 = {
				fileType: "change",
				changeType: "updateVariant",
				layer: Layer.USER,
				creation: "2021-01-02T12:00:00.000Z"
			};
			this.oVariantCustomer = {
				fileType: "variant",
				layer: Layer.CUSTOMER
			};
			this.oCtrlVariantChangeUser = {
				fileType: "ctrl_variant_change",
				layer: Layer.USER
			};
			this.oCtrlVariantChangeCustomer = {
				fileType: "ctrl_variant_change",
				layer: Layer.CUSTOMER
			};
			this.oAnnotationChangeCustomer = {
				fileType: "annotation_change",
				layer: Layer.CUSTOMER
			};
			this.oOtherType = {
				fileType: "other"
			};
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("with all kinds of changes", function(assert) {
			var aTestData = [
				this.oCtrlVariantUser, this.oCtrlVariantCustomer, this.oCtrlVariantUserWithVMR, this.oCtrlVariantCustomerWithVMR,
				// oVariantChangeUser2 & oVariantChangeUser1 are set in this order to check the sort functionality
				this.oCtrlVariantManagUser, this.oCtrlVariantManagCustomer, this.oVariantChangeUser2, this.oVariantChangeUser1,
				this.oChangeUser, this.oChangeCustomer,	this.oChangeUserWithVMR, this.oChangeCustomerWithVMR, this.oVariantUser,
				this.oVariantCustomer, this.oCtrlVariantChangeUser, this.oCtrlVariantChangeCustomer, this.oOtherType,
				this.oAppDescriptorCustomer, this.oAnnotationChangeCustomer
			];

			this.oEmptyResponse.USER.changes = [this.oChangeUser, this.oVariantChangeUser1, this.oVariantChangeUser2];
			this.oEmptyResponse.USER.compVariants = [this.oVariantUser];
			this.oEmptyResponse.USER.variants = [this.oCtrlVariantUserWithVMR];
			this.oEmptyResponse.USER.variantChanges = [this.oCtrlVariantChangeUser];
			this.oEmptyResponse.USER.variantDependentControlChanges = [this.oChangeUserWithVMR];
			this.oEmptyResponse.USER.variantManagementChanges = [this.oCtrlVariantManagUser];

			this.oEmptyResponse.CUSTOMER.changes = [this.oChangeCustomer];
			this.oEmptyResponse.CUSTOMER.appDescriptorChanges = [this.oAppDescriptorCustomer];
			this.oEmptyResponse.CUSTOMER.compVariants = [this.oVariantCustomer];
			this.oEmptyResponse.CUSTOMER.variants = [this.oCtrlVariantCustomerWithVMR];
			this.oEmptyResponse.CUSTOMER.variantChanges = [this.oCtrlVariantChangeCustomer];
			this.oEmptyResponse.CUSTOMER.variantDependentControlChanges = [this.oChangeCustomerWithVMR];
			this.oEmptyResponse.CUSTOMER.variantManagementChanges = [this.oCtrlVariantManagCustomer];
			this.oEmptyResponse.CUSTOMER.annotationChanges = [this.oAnnotationChangeCustomer];

			assert.deepEqual(Utils.getGroupedFlexObjects(aTestData), this.oEmptyResponse, "the return is correct");
		});

		QUnit.test("with an empty array", function(assert) {
			assert.deepEqual(Utils.getGroupedFlexObjects([]), this.oEmptyResponse, "the return is correct");
		});

		QUnit.test("filterAndSortResponses", function(assert) {
			var oEmptyResponse1 = merge({}, this.oEmptyResponse);
			oEmptyResponse1.USER.changes = [this.oChangeUser];
			oEmptyResponse1.PUBLIC.appDescriptorChanges = [this.oAppDescriptorCustomer];
			oEmptyResponse1.CUSTOMER.variants = [this.oAppDescriptorCustomer];
			oEmptyResponse1.CUSTOMER_BASE.variantChanges = [this.oAppDescriptorCustomer];
			oEmptyResponse1.VENDOR.variantManagementChanges = [this.oAppDescriptorCustomer];
			oEmptyResponse1.BASE.variantDependentControlChanges = [this.oAppDescriptorCustomer];
			assert.strictEqual(Utils.filterAndSortResponses(oEmptyResponse1).length, 6, "no response was filtered out");

			var oEmptyResponse2 = merge({}, this.oEmptyResponse);
			oEmptyResponse2.USER.compVariants = [this.oChangeUser];
			oEmptyResponse2.PUBLIC.changes = [this.oAppDescriptorCustomer];

			assert.strictEqual(Utils.filterAndSortResponses(oEmptyResponse2).length, 2, "two responses were filtered out");
		});
	});

	QUnit.module("Given the default configuration", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationSpy = sandbox.spy(FlexConfiguration, "getFlexibilityServices");
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getStaticFileConnector is called", function(assert) {
			return Utils.getStaticFileConnector().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 0, "the getConnector is NOT called");
				assert.equal(this.oConfigurationSpy.callCount, 0, "configuration is not called");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				assert.equal(mConnectors[0].connector, "StaticFileConnector", "connector is of type StaticFileConnector");
			}.bind(this));
		});

		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				var mConnectorsSorted = sortConnectors(mConnectors);
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationSpy.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 2, "result contains two connector");
				assert.equal(mConnectorsSorted[0].connector, "StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(mConnectorsSorted[1].connector, "LrepConnector", "second connector is of type LrepConnector");
			}.bind(this));
		});

		QUnit.test("when getLoadConnectors is called with bSkipAddStaticFileConnector", async function(assert) {
			const mConnectors = await Utils.getLoadConnectors(true);
			assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
			assert.equal(this.oConfigurationSpy.callCount, 1, "configuration is called once");
			assert.equal(mConnectors.length, 1, "result contains only one connector");
			assert.equal(mConnectors[0].connector, "LrepConnector", "the connector is of type LrepConnector");
		});

		QUnit.test("getEmptyFlexDataResponse / isStorageResponseFilled", function(assert) {
			const oFlexData = Utils.getEmptyFlexDataResponse();
			assert.notOk(Utils.isStorageResponseFilled(oFlexData), "the response is considered not filled");
		});

		QUnit.test("when isStorageResponseFilled is called without flex data", function(assert) {
			assert.notOk(Utils.isStorageResponseFilled(), "then the response is considered not filled");
		});

		function testIsStorageResponseFilledForNamespace(sNamespace) {
			QUnit.test(`when isStorageResponseFilled is called with data in '${sNamespace}'`, function(assert) {
				const oFlexData = Utils.getEmptyFlexDataResponse();
				const aPathParts = sNamespace.split(".");
				if (aPathParts.length === 1) {
					oFlexData[aPathParts[0]].push({/* some flex object */});
				} else {
					oFlexData[aPathParts[0]][aPathParts[1]].push({/* some flex object */});
				}
				assert.ok(Utils.isStorageResponseFilled(oFlexData), "then the response is considered filled");
			});
		}

		["appDescriptorChanges", "annotationChanges", "changes", "compVariants",
			"variants", "variantChanges", "variantDependentControlChanges", "variantManagementChanges"
		].forEach(testIsStorageResponseFilledForNamespace);
	});

	QUnit.module("Given a KeyUserConnector and PersonalizationConnector is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ connector: "KeyUserConnector" },
				{ connector: "PersonalizationConnector", layers: [Layer.USER] }
			]);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getStaticFileConnector is called", function(assert) {
			return Utils.getStaticFileConnector().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 0, "the getConnector is NOT called");
				assert.equal(this.oConfigurationStub.callCount, 0, "configuration is not called");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				assert.equal(mConnectors[0].connector, "StaticFileConnector", "connector is of type StaticFileConnector");
			}.bind(this));
		});

		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				var oKeyUserLayers = [
					Layer.CUSTOMER,
					Layer.PUBLIC
				];
				var mConnectorsSorted = sortConnectors(mConnectors);
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 3, "result contains three connector");
				assert.equal(mConnectorsSorted[0].connector, "StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(mConnectorsSorted[1].connector, "PersonalizationConnector", "second connector is of type PersonalizationConnector");
				assert.equal(mConnectorsSorted[2].connector, "KeyUserConnector", "third connector is of type KeyUserConnector");
				assert.deepEqual(mConnectorsSorted[2].layers, oKeyUserLayers, "the KeyUserConnector contains the right layer");
			}.bind(this));
		});
	});

	QUnit.module("Given a NeoLrepConnector is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ connector: "NeoLrepConnector", layers: [Layer.ALL] }
			]);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				var mConnectorsSorted = sortConnectors(mConnectors);
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 2, "result contains two connector");
				assert.equal(mConnectorsSorted[0].connector, "StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(mConnectorsSorted[1].connector, "NeoLrepConnector", "second connector is of type Neo Connector");
			}.bind(this));
		});
	});

	QUnit.module("Given a BtpServiceConnector is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ connector: "BtpServiceConnector" }
			]);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				var mConnectorsSorted = sortConnectors(mConnectors);
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 2, "result contains two connector");
				assert.equal(mConnectorsSorted[0].connector, "StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(mConnectorsSorted[1].connector, "BtpServiceConnector", "second connector is of type Btp Service Connector");
			}.bind(this));
		});

		QUnit.test("when getWriteConnectors is called", function(assert) {
			return Utils.getConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				assert.equal(mConnectors[0].connector, "BtpServiceConnector", "second connector is of type Btp Service Connector");
			}.bind(this));
		});
	});

	QUnit.module("Given a custom connector (legacy with applyConnector) is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ applyConnector: "apply/someConnector", writeConnector: "write/someConnector", layers: [Layer.ALL] }
			]);
			this.oRequireStub = FlQUnitUtils.stubSapUiRequireDynamically(sandbox, checkModuleName);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 2, "result contains two connector");
				var aRequiredModules = this.oRequireStub.getCall(0).args[0];
				assert.equal(aRequiredModules.length, 2, "two connectors were required");
				assert.equal(aRequiredModules[0], "sap/ui/fl/initial/_internal/connectors/StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(aRequiredModules[1], "apply/someConnector", "second connector is the applyConnector");
			}.bind(this));
		});

		QUnit.test("when getWriteConnectors is called", function(assert) {
			return Utils.getConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				var aRequiredModules = this.oRequireStub.getCall(0).args[0];
				assert.equal(aRequiredModules.length, 1, "one connector was required");
				assert.equal(aRequiredModules[0], "write/someConnector", "second connector is the applyConnector");
			}.bind(this));
		});
	});

	QUnit.module("Given a custom connector (with loadConnector) is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ loadConnector: "apply/someConnector", writeConnector: "write/someConnector", layers: [Layer.ALL] }
			]);
			this.oRequireStub = FlQUnitUtils.stubSapUiRequireDynamically(sandbox, checkModuleName);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getLoadConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 2, "result contains two connector");
				var aRequiredModules = this.oRequireStub.getCall(0).args[0];
				assert.equal(aRequiredModules.length, 2, "two connectors were required");
				assert.equal(aRequiredModules[0], "sap/ui/fl/initial/_internal/connectors/StaticFileConnector", "first connector is of type StaticFileConnector");
				assert.equal(aRequiredModules[1], "apply/someConnector", "second connector is the applyConnector");
			}.bind(this));
		});

		QUnit.test("when getWriteConnectors is called", function(assert) {
			return Utils.getConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				var aRequiredModules = this.oRequireStub.getCall(0).args[0];
				assert.equal(aRequiredModules.length, 1, "one connector was required");
				assert.equal(aRequiredModules[0], "write/someConnector", "second connector is the applyConnector");
			}.bind(this));
		});
	});

	QUnit.module("Given a custom connector (without a writeConnector) is configured", {
		beforeEach() {
			this.oGetConnectorsSpy = sandbox.spy(Utils, "getConnectors");
			this.oConfigurationStub = sandbox.stub(FlexConfiguration, "getFlexibilityServices").returns([
				{ loadConnector: "apply/someConnector", layers: [Layer.ALL] }
			]);
			this.oRequireStub = FlQUnitUtils.stubSapUiRequireDynamically(sandbox, checkModuleName);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("when getLoadConnectors is called", function(assert) {
			return Utils.getConnectors().then(function(mConnectors) {
				assert.equal(this.oGetConnectorsSpy.callCount, 1, "the getConnector is called once");
				assert.equal(this.oConfigurationStub.callCount, 1, "configuration is called once");
				assert.equal(mConnectors.length, 1, "result contains only one connector");
				var aRequiredModules = this.oRequireStub.getCall(0).args[0];
				assert.equal(aRequiredModules.length, 1, "one connector was required");
				assert.equal(aRequiredModules[0], "sap/ui/fl/write/connectors/BaseConnector", "which is the write BaseConnector");
			}.bind(this));
		});
	});

	QUnit.module("getWriteConnectors", {
		beforeEach() {
			this.oGetConnectorsStub = sandbox.stub(Utils, "getConnectors").resolves([]);
		},
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("delegates to getConnectors with the write namespace and no static file connector", async function(assert) {
			await Utils.getWriteConnectors();
			assert.strictEqual(this.oGetConnectorsStub.callCount, 1, "getConnectors is called once");
			const [sNamespace, bLoadConnectors] = this.oGetConnectorsStub.getCall(0).args;
			assert.ok(sNamespace.includes("write/_internal/connectors/"), "the write connector namespace is used");
			assert.strictEqual(bLoadConnectors, false, "static file connector is not added");
		});
	});

	QUnit.module("getWriteConnectorConfigByLayer", {
		afterEach() {
			sandbox.restore();
		}
	}, function() {
		QUnit.test("throws when no layer is provided", async function(assert) {
			try {
				await Utils.getWriteConnectorConfigByLayer();
				assert.ok(false, "should have thrown");
			} catch (oError) {
				assert.strictEqual(oError.message, "No layer was provided", "correct error message");
			}
		});

		QUnit.test("throws when no connector is configured for the given layer", async function(assert) {
			sandbox.stub(Utils, "getWriteConnectors").resolves([
				{ connector: "KeyUserConnector", layers: [Layer.CUSTOMER] }
			]);
			try {
				await Utils.getWriteConnectorConfigByLayer(Layer.USER);
				assert.ok(false, "should have thrown");
			} catch (oError) {
				assert.ok(
					oError.message.includes(`No Connector configuration could be found to write into layer: ${Layer.USER}`),
					"error message names the missing layer"
				);
			}
		});

		QUnit.test("throws when multiple connectors are configured for the given layer", async function(assert) {
			sandbox.stub(Utils, "getWriteConnectors").resolves([
				{ connector: "ConnectorA", layers: [Layer.CUSTOMER] },
				{ connector: "ConnectorB", layers: [Layer.CUSTOMER] }
			]);
			try {
				await Utils.getWriteConnectorConfigByLayer(Layer.CUSTOMER);
				assert.ok(false, "should have thrown");
			} catch (oError) {
				assert.ok(
					oError.message.includes(`Multiple Connector configurations were found to write into layer: ${Layer.CUSTOMER}`),
					"error message names the ambiguous layer"
				);
			}
		});

		QUnit.test("returns the connector config when exactly one connector matches the layer", async function(assert) {
			const oExpectedConfig = { connector: "KeyUserConnector", layers: [Layer.CUSTOMER] };
			sandbox.stub(Utils, "getWriteConnectors").resolves([
				oExpectedConfig,
				{ connector: "PersonalizationConnector", layers: [Layer.USER] }
			]);
			const oConnectorConfig = await Utils.getWriteConnectorConfigByLayer(Layer.CUSTOMER);
			assert.deepEqual(oConnectorConfig, oExpectedConfig, "the matching connector config is returned");
		});

		QUnit.test("returns the connector config when the connector supports all layers", async function(assert) {
			const oExpectedConfig = { connector: "LrepConnector", layers: ["ALL"] };
			sandbox.stub(Utils, "getWriteConnectors").resolves([oExpectedConfig]);
			const oConnectorConfig = await Utils.getWriteConnectorConfigByLayer(Layer.CUSTOMER);
			assert.deepEqual(oConnectorConfig, oExpectedConfig, "the connector with ALL layers matches");
		});
	});

	QUnit.module("reorder storage updates", {}, function() {
		QUnit.test("reorders each change category without moving unrelated definitions", function(assert) {
			const oFirst = { fileName: "first" };
			const oUnrelated = { fileName: "unrelated" };
			const oLast = { fileName: "last" };
			const oVariant = { fileName: "variant" };
			const oResponse = {
				changes: { ...Utils.getEmptyFlexDataResponse(), changes: [oFirst, oUnrelated, oLast], variants: [oVariant] }
			};

			const bChanged = Utils.updateStorageResponse(oResponse, [{
				type: "reorder", flexObjectIds: ["last", "missing", "variant", "first", "last"]
			}]);

			assert.ok(bChanged, "the stored order changed");
			assert.deepEqual(oResponse.changes.changes, [oLast, oUnrelated, oFirst], "unrelated definitions keep their position");
			assert.strictEqual(oResponse.changes.changes[0], oLast, "the original definition is retained");
			assert.deepEqual(oResponse.changes.variants, [oVariant], "other categories are retained");
		});

		QUnit.test("does not replace arrays when fewer than two requested IDs match", function(assert) {
			const aChanges = [{ fileName: "first" }, { fileName: "second" }];
			const oResponse = { changes: { ...Utils.getEmptyFlexDataResponse(), changes: aChanges } };
			[["missing", "other"], ["second", "missing"]].forEach((aOrderedIds) => {
				assert.notOk(Utils.updateStorageResponse(oResponse, [{ type: "reorder", flexObjectIds: aOrderedIds }]),
					"zero or one matching ID is a no-op");
				assert.strictEqual(oResponse.changes.changes, aChanges, "the array was not replaced");
			});
		});

		QUnit.test("does not replace arrays for unchanged or empty orders", function(assert) {
			const aChanges = [{ fileName: "first" }, { fileName: "second" }];
			const oResponse = { changes: { ...Utils.getEmptyFlexDataResponse(), changes: aChanges } };
			assert.notOk(Utils.updateStorageResponse(oResponse, [{ type: "reorder", flexObjectIds: ["first", "second"] }]),
				"an unchanged order is a no-op");
			assert.notOk(Utils.updateStorageResponse(oResponse, [{ type: "reorder", flexObjectIds: [] }]), "an empty order is a no-op");
			assert.strictEqual(oResponse.changes.changes, aChanges, "the array was not replaced");
		});
	});

	// ---------------------------------------------------------------------------------------------
	// Contract guard for the UI5 Flexibility Support Chrome extension
	// (repo: ui5-flexibility/ui5-flexibility-support-chrome-extension).
	//
	// The extension sets a conditional debugger breakpoint on the anchor line below (located by
	// text search) to force the use of the SupportLocalStorageConnector by reassigning the
	// "aConnectors" and "mConnectorNamespaces" variables that are in scope at that line.
	// ---------------------------------------------------------------------------------------------
	QUnit.module("UI5 Flexibility Support extension breakpoint contract", {}, function() {
		QUnit.test("the breakpoint anchor line still exists in the StorageUtils source", async function(assert) {
			const sSource = await FlQUnitUtils.getModuleSourceCode("sap/ui/fl/initial/_internal/StorageUtils");
			assert.ok(
				sSource.includes(
					"const aConnectorModules = await StorageUtils.requireConnectors(aConnectors, bLoadConnectors, mConnectorNamespaces);"
				),
				"the anchor line used by the UI5 Flexibility Support extension is present - "
				+ "if you must change it, update UploadFileUtils.js in the extension"
			);
		});
	});

	QUnit.done(function() {
		document.getElementById("qunit-fixture").style.display = "none";
	});
});
