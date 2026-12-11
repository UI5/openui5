/*!
 * ${copyright}
 */

// Provides class sap.ui.core.tooltip.TooltipEnablement.
sap.ui.define([
	"sap/base/config",
	"sap/ui/base/EventProvider",
	"sap/ui/core/Control",
	"sap/ui/core/tooltip/Tooltip",
	"sap/ui/core/tooltip/TooltipEventTrigger",
	"sap/ui/core/tooltip/TooltipManager"
],
	function(
		BaseConfig,
		EventProvider,
		Control,
		Tooltip,
		TooltipEventTrigger,
		TooltipManager
	) {
		"use strict";

		/**
		 * Constructor for a new <code>sap.ui.core.tooltip.TooltipEnablement</code>.
		 *
		 * @param {sap.ui.core.Control} oHost The host control.
		 * @param {object} [oConfig] Configuration for the helper.
		 * @param {function():string} [oConfig.textProvider] Callback that builds the visible tooltip text. Defaults to <code>oHost.getTooltip_AsString()</code>. It is called after a user interaction (hover/focus on desktop, touch on touch devices) to decide whether a tooltip should appear, unless the invisible tooltip is being rendered.
		 * @param {function():string} [oConfig.invisibleTextProvider] Callback that builds the text written into the invisible ARIA anchor. Falls back to <code>textProvider</code> when omitted.
		 * @param {function():HTMLElement} [oConfig.domRefProvider] Callback that returns the DOM element for hover events (mouseenter/mouseleave) and tooltip positioning. Defaults to <code>oHost.getFocusDomRef()</code>.
		 * @param {function():HTMLElement} [oConfig.focusDomRefProvider] Deprecated. Should match the domRefProvider. Use only if the case is really a confirmed exception. Callback that returns the DOM element for focus events (focusin/focusout). Defaults to <code>domRefProvider</code>.
		 * @param {sap.ui.core.popover.PopoverHorizontalAlign} [oConfig.horizontalAlign] Horizontal alignment of the tooltip relative to its target, forwarded to the inner {@link sap.ui.core.tooltip.Tooltip#setHorizontalAlign}. Only takes effect for the <code>Top</code> and <code>Bottom</code> placements. Defaults to the <code>Tooltip</code>'s own default (<code>Center</code>).
		 * @param {sap.ui.core.popover.PopoverPlacement} [oConfig.placement] Placement of the tooltip relative to its target, forwarded to the inner {@link sap.ui.core.tooltip.Tooltip#setPlacement}. Overrides the default <code>Bottom</code> placement — set <code>Top</code> for controls that must show the tooltip above their target. Defaults to the <code>Tooltip</code>'s own default (<code>Bottom</code>).
		 * @param {string} [oConfig.invisibleTooltipIdSuffix="-invisibleTooltip"] Suffix for the invisible ARIA anchor's id. Set a distinct value when one host owns several <code>TooltipEnablement</code>s so each anchor id stays unique.
		 * @param {boolean} [oConfig.enableForTouchDevices=true] Whether long-press should open the tooltip on touch devices. Use this to disable it for links.
		 *
		 * @class
		 * Helper that adds a <code>sap.ui.core.tooltip.Tooltip</code> to a control.
		 *
		 * Create an instance for your host control, keep it on the host, and call its
		 * hooks from your renderer and lifecycle methods. The helper handles
		 * showing and hiding the tooltip on hover, focus, and touch, rendering
		 * an invisible ARIA anchor for screen readers, and cleaning up when the
		 * host is destroyed.
		 *
		 * The inner <code>sap.ui.core.tooltip.Tooltip</code> is created on first
		 * use and reused across subsequent open/close cycles.
		 *
		 * <h3>Usage</h3>
		 * Use the tooltip for brief, supplementary information about a control.
		 *
		 * <h4>When to use:</h4>
		 * <ul>
		 * <li>For interactive controls without a visible label, such as icon buttons or avatars.</li>
		 * <li>To display supplementary, non-critical descriptions for elements such as icon buttons with badges. Users should still be able to complete their task without this information.</li>
		 * <li>To show a keyboard shortcut for an action.</li>
		 * <li>To display the full version of truncated text on a specific control, when no other wrapping or truncation pattern can be applied.</li>
		 * </ul>
		 *
		 * <h4>When not to use:</h4>
		 * <ul>
		 * <li>If you want to label a control, use a label instead.</li>
		 * <li>If you want to provide a large amount of information about the control, use a popover.</li>
		 * <li>If you need to include an interactive element or formatted text within the additional information, use a popover.</li>
		 * <li>If the information is essential for completing the task. Don't hide critical information in a tooltip.</li>
		 * <li>If you need to display long truncated text, use another wrapping or truncation pattern.</li>
		 * <li>If you need to provide in-app help such as context help or guided tour, use SAP Companion.</li>
		 * </ul>
		 *
		 * <h3>Accessibility</h3>
		 * The host control should also refer to the tooltip via aria-describedby.
		 * For this purpose an invisible tooltip is rendered inside the control, this way it is always available for the aria reference.
		 * Use the methods TooltipEnablement#renderInvisibleTooltip and TooltipEnablement#getInvisibleTooltipId to achieve this behaviour.
		 *
		 * <h3>Integrating into a control</h3>
		 *
		 * The enhanced tooltip is currently opt-in. Only create the helper when
		 * {@link sap.ui.core.tooltip.TooltipEnablement.isEnhancedTooltipEnabled} returns
		 * <code>true</code>, which happens when the app is started with
		 * <code>sap-ui-xx-tooltip='enhanced'</code>.
		 *
		 * The following three steps are mandatory for every host control.
		 *
		 * <b>1. Create the helper in the host's <code>init</code></b>. Without
		 * any configuration the visible text defaults to
		 * <code>oHost.getTooltip_AsString()</code>.
		 *
		 * <pre>
		 * MyControl.prototype.init = function() {
		 *     if (TooltipEnablement.isEnhancedTooltipEnabled()) {
		 *         this._oTooltipEnablement = new TooltipEnablement(this);
		 *     }
		 * };
		 * </pre>
		 *
		 * Optional: Pass a <code>textProvider</code> callback to derive the text from
		 * runtime state (for example a base tooltip combined with a keyboard
		 * shortcut).
		 *
		 * <pre>
		 * MyControl.prototype.init = function() {
		 *     if (TooltipEnablement.isEnhancedTooltipEnabled()) {
		 *         this._oTooltipEnablement = new TooltipEnablement(this, {
		 *             textProvider: () =&gt; this._buildTooltipText()
		 *         });
		 *     }
		 * };
		 * </pre>
		 *
		 * Optional: Pass <code>invisibleTextProvider</code>, together with <code>textProvider</code>, when the
		 * screen-reader text should differ from the visible one (for example to
		 * leave out a shortcut that is already exposed via <code>aria-keyshortcuts</code>).
		 *
		 * <pre>
		 * MyControl.prototype.init = function() {
		 *     if (TooltipEnablement.isEnhancedTooltipEnabled()) {
		 *         this._oTooltipEnablement = new TooltipEnablement(this, {
		 *             textProvider: () =&gt; this._buildTooltipText(),
		 *             invisibleTextProvider: () =&gt; this._buildInvisibleTooltipText()
		 *         });
		 *     }
		 * };
		 * </pre>
		 *
		 * <b>2. Render the invisible ARIA anchor</b> from the host's renderer
		 * and reference it via <code>aria-describedby</code> on the host's
		 * focusable element. The anchor's id is
		 * <code>oControl._oTooltipEnablement.getInvisibleTooltipId()</code>.
		 *
		 * <pre>
		 * MyControlRenderer.render = function(oRm, oControl) {
		 *     oRm.openStart("button", oControl);
		 *     if (oControl._oTooltipEnablement) {
		 *         oRm.accessibilityState(oControl, {
		 *             describedby: {
		 *                 value: oControl._oTooltipEnablement.getInvisibleTooltipId() + " ...combine with other describedby ids, if any...",
		 *                 append: true
		 *             }
		 *         });
		 *     }
		 *     oRm.openEnd();
		 *     // ...host content...
		 *     if (oControl._oTooltipEnablement) {
		 *         oControl._oTooltipEnablement.renderInvisibleTooltip(oRm);
		 *     }
		 *     oRm.close("button");
		 * };
		 * </pre>
		 *
		 * <b>3. Destroy the helper in the host's <code>exit</code></b> so its
		 * inner <code>sap.ui.core.tooltip.Tooltip</code> and DOM listeners are released. The
		 * helper extends <code>sap.ui.base.EventProvider</code>, so it is not
		 * disposed automatically by the host.
		 *
		 * <pre>
		 * MyControl.prototype.exit = function() {
		 *     if (this._oTooltipEnablement) {
		 *         this._oTooltipEnablement.destroy();
		 *         this._oTooltipEnablement = null;
		 *     }
		 * };
		 * </pre>
		 *
		 * <h3>Optional integration steps</h3>
		 *
		 * <b>Open or close imperatively</b> with
		 * <code>open()</code> / <code>close()</code> when your control has a
		 * gesture beyond the built-in hover/focus/touch handling.
		 *
		 * <b>Opt out on touch devices</b> via
		 * <code>setEnableForTouchDevices(false)</code> when the long-press
		 * gesture would conflict with native browser behavior — for example on
		 * links, where long-press must remain available for the browser's
		 * context menu.
		 *
		 * <b>Customize the attachment element</b> via the
		 * <code>domRefProvider</code> config when neither the host's focus DOM
		 * ref nor its outer DOM ref is the right element to listen on — for
		 * example when gestures must fire on a wrapper.
		 *
		 * <h3>Resolving the text</h3>
		 * The <code>textProvider</code> is called after a user interaction
		 * (hover or focus on desktop, touch on touch devices) to decide whether
		 * a tooltip should appear. A control may therefore resolve its tooltip
		 * text at such late state and still opt out of the tooltip by returning an empty
		 * string.
		 * The one exception is if {@link #renderInvisibleTooltip} is called and invisibleTextProvider is not provided.
		 *
		 * <h3>Links</h3>
		 * The design guidelines for <code>sap.m.Link</code> and link-like
		 * controls are to disable the tooltip on mobile, because the long-press
		 * gesture must remain available to open the context menu.
		 *
		 * @author SAP SE
		 * @version ${version}
		 *
		 * @extends sap.ui.base.EventProvider
		 *
		 * @since 1.151
		 * @constructor
		 * @private
		 * @ui5-restricted sap.m
		 * @alias sap.ui.core.tooltip.TooltipEnablement
		 */
		const TooltipEnablement = EventProvider.extend("sap.ui.core.tooltip.TooltipEnablement", /** @lends sap.ui.core.tooltip.TooltipEnablement.prototype */ {
			constructor: function(oHost, oConfig) {
				if (!(oHost instanceof Control)) {
					throw new Error("TooltipEnablement: oHost must be a sap.ui.core.Control");
				}

				EventProvider.apply(this);

				oConfig = oConfig || {};

				this._oHost = oHost;
				this._fnTextProvider = oConfig.textProvider;
				this._fnInvisibleTextProvider = oConfig.invisibleTextProvider;
				this._fnDomRefProvider = oConfig.domRefProvider || (() => oHost.getFocusDomRef());
				this._fnFocusDomRefProvider = oConfig.focusDomRefProvider || this._fnDomRefProvider;
				this._sHorizontalAlign = oConfig.horizontalAlign;
				this._sPlacement = oConfig.placement;
				this._sInvisibleTooltipIdSuffix = oConfig.invisibleTooltipIdSuffix || "-invisibleTooltip";

				this._oTooltip = null;

				this._oEventTrigger = new TooltipEventTrigger({
					host: oHost,
					domRefProvider: this._fnDomRefProvider,
					focusDomRefProvider: this._fnFocusDomRefProvider,
					onOpen: (bWithDelay) => this._open(bWithDelay),
					onClose: (bWithDelay) => this._close(bWithDelay),
					isPendingOrOpen: this._isPendingOrOpen.bind(this),
					hasText: () => !!this._resolveText(),
					enableForTouchDevices: oConfig.enableForTouchDevices
				});
			}
		});

		/**
		 * Toggles the long-press tooltip on touch devices.
		 * Use this to disable it for links.
		 * @public
		 * @param {boolean} bEnable
		 * @returns {this}
		 */
		TooltipEnablement.prototype.setEnableForTouchDevices = function(bEnable) {
			this._oEventTrigger.setEnableForTouchDevices(bEnable);
			return this;
		};

		/**
		 * Is this tooltip enabled for long press on touch devices.
		 * @public
		 * @returns {boolean}
		 */
		TooltipEnablement.prototype.getEnableForTouchDevices = function() {
			return this._oEventTrigger.getEnableForTouchDevices();
		};

		/**
		 * Id of the invisible aria-anchor span, or <code>null</code> when there is no text.
		 * @public
		 * @returns {string|null}
		 */
		TooltipEnablement.prototype.getInvisibleTooltipId = function() {
			return this._resolveInvisibleText() !== ""
				? this._oHost.getId() + this._sInvisibleTooltipIdSuffix
				: null;
		};

		/**
		 * Opens the tooltip. The open is asynchronous — the returned reference is
		 * chainable but does not await the actual on-screen appearance. To act
		 * when the tooltip has opened, listen for the <code>afterOpen</code>
		 * event via {@link #attachAfterOpen}.
		 * @public
		 * @returns {this}
		 */
		TooltipEnablement.prototype.open = function() {
			this._open();
			return this;
		};

		/**
		 * Whether the tooltip is currently open.
		 * @public
		 * @returns {boolean}
		 */
		TooltipEnablement.prototype.isOpen = function() {
			return !!this._oTooltip?.isOpen();
		};

		/**
		 * Attaches a handler to the <code>afterOpen</code> event, fired once
		 * the inner tooltip has opened on screen.
		 * @public
		 * @param {function} fnFunction
		 * @param {object} [oListener]
		 * @returns {this}
		 */
		TooltipEnablement.prototype.attachAfterOpen = function(fnFunction, oListener) {
			this.attachEvent("afterOpen", fnFunction, oListener);
			return this;
		};

		/**
		 * Detaches a handler previously attached with {@link #attachAfterOpen}.
		 * @public
		 * @param {function} fnFunction
		 * @param {object} [oListener]
		 * @returns {this}
		 */
		TooltipEnablement.prototype.detachAfterOpen = function(fnFunction, oListener) {
			this.detachEvent("afterOpen", fnFunction, oListener);
			return this;
		};

		/**
		 * Attaches a handler to the <code>afterClose</code> event, fired once
		 * the inner tooltip has closed.
		 * @public
		 * @param {function} fnFunction
		 * @param {object} [oListener]
		 * @returns {this}
		 */
		TooltipEnablement.prototype.attachAfterClose = function(fnFunction, oListener) {
			this.attachEvent("afterClose", fnFunction, oListener);
			return this;
		};

		/**
		 * Detaches a handler previously attached with {@link #attachAfterClose}.
		 * @public
		 * @param {function} fnFunction
		 * @param {object} [oListener]
		 * @returns {this}
		 */
		TooltipEnablement.prototype.detachAfterClose = function(fnFunction, oListener) {
			this.detachEvent("afterClose", fnFunction, oListener);
			return this;
		};

		/**
		 * Closes the tooltip immediately.
		 * @public
		 * @returns {this}
		 */
		TooltipEnablement.prototype.close = function() {
			this._close();
			return this;
		};

		/**
		 * Disposes the helper and its inner Tooltip.
		 * @public
		 */
		TooltipEnablement.prototype.destroy = function() {
			if (this._oEventTrigger) {
				this._oEventTrigger.destroy();
				this._oEventTrigger = null;
			}

			if (this._oTooltip) {
				this._oTooltip.destroy();
				this._oTooltip = null;
			}

			this._oHost = null;

			EventProvider.prototype.destroy.apply(this, arguments);
		};

		/**
		 * Renders the invisible aria-anchor span. Called from the host's renderer.
		 * @public
		 * @param {sap.ui.core.RenderManager} oRm The RenderManager
		 */
		TooltipEnablement.prototype.renderInvisibleTooltip = function(oRm) {
			const sId = this.getInvisibleTooltipId();
			if (!sId) {
				return;
			}
			oRm.openStart("span", sId);
			oRm.attr("role", "tooltip");
			oRm.class("sapUiInvisibleText");
			oRm.openEnd();
			oRm.text(this._resolveInvisibleText());
			oRm.close("span");
		};

		/**
		 * Whether the tooltip is open or pending an open (delay running).
		 * @returns {boolean}
		 * @private
		 */
		TooltipEnablement.prototype._isPendingOrOpen = function() {
			return !!(this._oTooltip && this._oTooltip.isPendingOrOpen());
		};

		/**
		 * Resolves the visible tooltip text from <code>textProvider</code>.
		 * @returns {string}
		 * @private
		 */
		TooltipEnablement.prototype._resolveText = function() {
			if (this._fnTextProvider) {
				return this._fnTextProvider() || "";
			}
			return this._oHost.getTooltip_AsString() || "";
		};

		/**
		 * Resolves the invisible-anchor text, falling back to the visible text.
		 * @returns {string}
		 * @private
		 */
		TooltipEnablement.prototype._resolveInvisibleText = function() {
			if (this._fnInvisibleTextProvider) {
				return this._fnInvisibleTextProvider() || "";
			}
			return this._resolveText();
		};

		/**
		 * Mirrors the current text onto the inner Tooltip.
		 * @private
		 */
		TooltipEnablement.prototype._syncInnerTooltip = function() {
			if (!this._oTooltip) {
				return;
			}
			this._oTooltip.setText(this._resolveText());
		};

		/**
		 * Lazily creates the inner <code>sap.ui.core.tooltip.Tooltip</code> on first use.
		 *
		 * @returns {sap.ui.core.tooltip.Tooltip}
		 * @private
		 */
		TooltipEnablement.prototype._ensureTooltip = function() {
			if (this._oTooltip) {
				return this._oTooltip;
			}

			this._oTooltip = new Tooltip({
				text: this._resolveText(),
				horizontalAlign: this._sHorizontalAlign,
				placement: this._sPlacement,
				afterOpen: () => this.fireEvent("afterOpen"),
				afterClose: () => this.fireEvent("afterClose")
			});

			return this._oTooltip;
		};

		/**
		 * Opens the tooltip via {@link sap.ui.core.tooltip.TooltipManager#openSingle},
		 * which decides the actual delay.
		 * @param {boolean} [bWithDelay=false]
		 * @private
		 */
		TooltipEnablement.prototype._open = function(bWithDelay = false) {
			if (!this._resolveText()) {
				return;
			}

			const oTooltip = this._ensureTooltip();

			this._syncInnerTooltip();

			const oOpenBy = this._fnDomRefProvider() || this._oHost;

			TooltipManager.openSingle(oTooltip, oOpenBy, bWithDelay);
		};

		/**
		 * Closes the tooltip via {@link sap.ui.core.tooltip.TooltipManager#close},
		 * which decides the actual delay.
		 * @param {boolean} [bWithDelay=false]
		 * @private
		 */
		TooltipEnablement.prototype._close = function(bWithDelay = false) {
			if (!this._oTooltip) {
				return;
			}

			TooltipManager.close(this._oTooltip, bWithDelay);
		};

		/**
		 * Whether the enhanced tooltip is enabled.
		 *
		 * The enhanced tooltip is opt-in and activated by starting the app with
		 * the configuration <code>sap-ui-xx-tooltip='enhanced'</code>; any other
		 * value keeps the native browser tooltip. Host controls should gate the
		 * creation of their {@link sap.ui.core.tooltip.TooltipEnablement} on this
		 * check.
		 *
		 * @public
		 * @returns {boolean}
		 */
		TooltipEnablement.isEnhancedTooltipEnabled = function() {
			return BaseConfig.get({
				name: "sapUiXxTooltip",
				type: BaseConfig.Type.String,
				external: true,
				defaultValue: "native"
			}) === "enhanced";
		};

		return TooltipEnablement;
	});
