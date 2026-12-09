sap.ui.define([
	"sap/ui/core/Messaging",
	'sap/ui/core/mvc/Controller',
	'sap/ui/core/message/ControlMessageProcessor',
	'sap/ui/core/message/Message',
	'sap/ui/core/message/MessageType',
	'sap/ui/model/json/JSONModel',
	'sap/ui/Device',
	'sap/m/MessagePopover',
	'sap/m/MessageItem',
	'sap/m/MessageToast'
], function(Messaging, Controller, ControlMessageProcessor, Message, MessageType, JSONModel, Device, MessagePopover, MessageItem, MessageToast) {
	"use strict";

	/*
	 * Controller for the freestyle SemanticPage showcase. Points the view cannot show:
	 * - /notMobile (set from Device.system.phone) binds the visibility of the FullScreenAction/ExitFullScreenAction,
	 *   since full-screen toggling is not offered on phones.
	 * - onMessagesButtonPress lazily builds a MessagePopover over the core Messaging messages and toggles it by the
	 *   MessagesIndicator; a sample error Message is registered in onInit.
	 * - showFooter toggles SemanticPage.showFooter (wired to the "ToggleFooter" custom title text action).
	 * The semantic actions themselves carry no press handlers here - the sample only demonstrates their automatic placement.
	 */
	return Controller.extend("sap.f.sample.SemanticPageFreeStyle.controller.SemanticPageFreeStyle", {
		onInit: function () {
			this.oModel = new JSONModel();
			this.oModel.loadData(sap.ui.require.toUrl("sap/f/sample/SemanticPageFreeStyle/model/model.json"));
			this.oModel.setProperty("/notMobile", !Device.system.phone);
			this.oSemanticPage = this.byId("mySemanticPage");
			this.oSemanticPage.setModel(this.oModel);

			var oMessageProcessor = new ControlMessageProcessor();

			Messaging.registerMessageProcessor(oMessageProcessor);

			Messaging.addMessages(
				new Message({
					message: "Something wrong happened",
					type: MessageType.Error,
					processor: oMessageProcessor
				})
			);
		},

		onMessagesButtonPress: function(oEvent) {
			var oMessagesButton = oEvent.getSource();

			if (!this._messagePopover) {
				this._messagePopover = new MessagePopover({
					items: {
						path: "message>/",
						template: new MessageItem({
							description: "{message>description}",
							type: "{message>type}",
							title: "{message>message}"
						})
					}
				});
				oMessagesButton.addDependent(this._messagePopover);
			}
			this._messagePopover.toggle(oMessagesButton);
		},

		onSaveButtonPress: function(oEvent) {
			MessageToast.show("Pressed custom button " + oEvent.getSource().getId());
		},

		showFooter: function() {
			this.oSemanticPage.setShowFooter(!this.oSemanticPage.getShowFooter());
		}
	});
});