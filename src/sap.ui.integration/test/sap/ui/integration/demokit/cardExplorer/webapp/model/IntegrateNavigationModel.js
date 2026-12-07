sap.ui.define([
	"sap/ui/model/json/JSONModel"
], function (JSONModel) {
	"use strict";

	return new JSONModel({
		selectedKey: 'overview',
		navigation: [
			{
				title: 'Overview',
				icon: 'sap-icon://home',
				target: 'integrate',
				key: 'overview'
			},
			{
				title: 'Use Cards in Apps',
				icon: 'sap-icon://initiative',
				target: 'integrate',
				key: 'usage'
			},
			{
				title: 'Card API',
				icon: 'sap-icon://header',
				target: 'integrate',
				key: 'api'
			},
			{
				title: 'Destinations',
				icon: 'sap-icon://connected',
				target: 'integrate',
				key: 'destinations'
			},
			{
				title: 'Layouts',
				icon: 'sap-icon://SAP-icons-TNT/auto-layout',
				target: 'integrate',
				key: 'layouts'
			},
			{
				title: 'Host Actions',
				icon: 'sap-icon://overflow',
				target: 'integrate',
				key: 'hostActions'
			},
			{
				title: 'Handle Actions',
				icon: 'sap-icon://SAP-icons-TNT/aggregator',
				target: 'integrate',
				key: 'handleActions'
			},
			{
				title: 'Generative UI',
				icon: 'sap-icon://puzzle',
				target: 'integrate',
				key: 'generativeUI',
				items: [
					{
						title: 'json-render',
						target: 'integrate',
						key: 'jsonRender'
					},
					{
						title: 'A2UI',
						target: 'integrate',
						key: 'a2ui'
					},
					{
						title: 'OpenUI',
						target: 'integrate',
						key: 'openui'
					}
				]
			},
			{
				title: 'Card Interactions',
				icon: 'sap-icon://action',
				target: 'integrate',
				key: 'interactions'
			},
			{
				title: 'Text Badge',
				icon: 'sap-icon://badge',
				target: 'integrate',
				key: 'badge'
			},
			{
				title: 'Caching',
				icon: 'sap-icon://past',
				target: 'integrate',
				key: 'caching',
				experimental: true
			},
			{
				title: 'Preview',
				icon: 'sap-icon://image-viewer',
				target: 'integrate',
				key: 'preview',
				experimental: true
			},
			{
				title: 'OAuth 3LO',
				icon: 'sap-icon://validate',
				target: 'integrate',
				key: 'oauth3lo',
				experimental: true
			},
			{
				title: 'Troubleshooting',
				icon: 'sap-icon://wrench',
				target: 'integrate',
				key: 'troubleshooting'
			}
		]
	});
});