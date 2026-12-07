/*!
 * ${copyright}
 */

// Provides control sap.m.List.
sap.ui.define(["./library", "./ListBase", "./ListRenderer", "sap/ui/core/Lib", "sap/ui/core/InvisibleText",
	"sap/ui/core/ControlBehavior", "sap/ui/core/InvisibleMessage"],
	function(library, ListBase, ListRenderer, Library, InvisibleText, ControlBehavior, InvisibleMessage) {
	"use strict";


	// shortcut for sap.m.BackgroundDesign
	var BackgroundDesign = library.BackgroundDesign;


	/**
	 * Constructor for a new List.
	 *
	 * @param {string} [sId] Id for the new control, generated automatically if no id is given
	 * @param {object} [mSettings] Initial settings for the new control
	 *
	 * @class
	 * The List control provides a container for all types of list items.
	 * For mobile devices, the recommended limit of list items is 100 to assure proper performance. To improve initial rendering of large lists, use the "growing" feature. Please refer to the SAPUI5 Developer Guide for more information..
	 *
	 * See section "{@link topic:1da158152f644ba1ad408a3e982fd3df Lists}"
	 * in the documentation for an introduction to <code>sap.m.List</code> control.
	 *
	 * @extends sap.m.ListBase
	 *
	 * @author SAP SE
	 * @version ${version}
	 *
	 * @constructor
	 * @public
	 * @alias sap.m.List
	 * @see {@link fiori:/list-overview/ List}
	 */
	var List = ListBase.extend("sap.m.List", /** @lends sap.m.List.prototype */ {
		metadata : {

			library : "sap.m",
			properties : {

				/**
				 * Sets the background style of the list. Depending on the theme, you can change the state of the background from <code>Solid</code> to <code>Translucent</code> or to <code>Transparent</code>.
				 * @since 1.14
				 */
				backgroundDesign : {type : "sap.m.BackgroundDesign", group : "Appearance", defaultValue : BackgroundDesign.Solid}
			}
		},

		renderer: ListRenderer
	});

	List.prototype.exit = function() {
		ListBase.prototype.exit.call(this);
		if (this._oInvisibleGroupText) {
			this._oInvisibleGroupText.destroy();
			this._oInvisibleGroupText = null;
		}
	};

	List.prototype._getInvisibleGroupText = function() {
		if (!this._oInvisibleGroupText) {
			this._oInvisibleGroupText = new InvisibleText().toStatic();
		}
		return this._oInvisibleGroupText;
	};

	List.prototype.getAriaRole = function() {
		return this._sAriaRole || "list";
	};

	/**
	 * Applies the aria <code>role</code> attribute to the control.
	 *
	 * Supported values are:
	 * <ul>
	 * <li><code>list</code>: This is the default since version 1.105. The rendered items will have the <code>role="listitem"</code>.</li>
	 * <li><code>listbox</code>: Legacy support. The rendererd items will have the <code>role="option"</code>.</li>
	 * </ul>
	 * <b>Note:</b> This method must be called before the control renders.
	 * @param {string} sRole role attribute for the control
	 * @protected
	 * @ui5-restricted
	 * @since 1.105
	 */
	List.prototype.applyAriaRole = function(sRole) {
		this._sAriaRole = sRole;
	};

	List.prototype._sAriaRoleDescriptionKey = "LIST_ROLE_DESCRIPTION";

	/**
	 * Applies the aria role description with the given text key to the control.
	 *
	 * <b>Note:</b>
	 * <ul>
	 * <li>This method must be called before the control renders.</li>
	 * <li>The description is only applied when the role is 'list'.</li>
	 * </ul>
	 *
	 * @param {string} [sTextKey] aria role description text key
	 * @private
	 * @ui5-restricted sap.m.upload.UploadSet, sap.ui.mdc.chart.SelectionButton
	 * @since 1.120
	 */
	List.prototype.applyAriaRoleDescription = function(sTextKey) {
		this._sAriaRoleDescriptionKey = sTextKey;
	};

	/**
	 * Sets whether the group header focus should be skipped when the role <code>listbox</code> is used.
	 *
	 * @param {boolean} bSkip Whether the group header focus is skipped
	 * @private
	 * @ui5-restricted sap.m
	 * @since 1.152
	 */
	List.prototype.setSkipGroupHeaderFocus = function(bSkip) {
		this._bSkipGroupHeaderFocus = bSkip;
	};

	/**
	 * Returns whether the group header focus is skipped. Only active for role <code>listbox</code>.
	 *
	 * @returns {boolean} Whether the group header focus is skipped
	 * @private
	 */
	List.prototype.getSkipGroupHeaderFocus = function() {
		return !!this._bSkipGroupHeaderFocus && this.getAriaRole() === "listbox";
	};

	List.prototype._hasNestedGrouping = function() {
		return this.getAriaRole() === "list";
	};

	List.prototype.onItemFocusIn = function(oItem, oFocusedControl, oEvent) {
		ListBase.prototype.onItemFocusIn.call(this, oItem, oFocusedControl, oEvent);
		this._announceNavigationHint(oItem, oFocusedControl);
	};

	// Default resource bundle keys for the keyboard navigation hints
	List.prototype._sMoveToContentHintKey = "LIST_ITEM_F2_MOVE_TO_CONTENT";
	List.prototype._sMoveToItemHintKey = "LIST_ITEM_F2_MOVE_TO_ITEM";

	/**
	 * Overrides the resource bundle keys for the keyboard navigation hints
	 *
	 * <b>Note:</b> Can be used by controls that utilize the List, but implement a different key for in-item navigation.
	 *
	 * @param {string} sMoveToContentHintKey Resource bundle key for the hint announced when the focus is on the item
	 * @param {string} sMoveToItemHintKey Resource bundle key for the hint announced when the focus is on an interactive element inside the item
	 * @private
	 * @ui5-restricted sap.m.upload.UploadSet
	 * @since 1.156
	 */
	List.prototype.applyNavigationHintKeys = function(sMoveToContentHintKey, sMoveToItemHintKey) {
		this._sMoveToContentHintKey = sMoveToContentHintKey;
		this._sMoveToItemHintKey = sMoveToItemHintKey;
	};

	// Announces each in-item navigation hint once per List instance.
	List.prototype._announceNavigationHint = function(oItem, oFocusedControl) {
		if (!ControlBehavior.isAccessibilityEnabled()) {
			return;
		}

		const oBundle = Library.getResourceBundleFor("sap.m");

		if (oFocusedControl === oItem) {
			if (!this._bMoveToContentHintAnnounced && oItem.getTabbables().length > 0) {
				InvisibleMessage.getInstance().announce(oBundle.getText(this._sMoveToContentHintKey), "Polite");
				this._bMoveToContentHintAnnounced = true;
			}
		} else if (!this._bMoveToItemHintAnnounced) {
			InvisibleMessage.getInstance().announce(oBundle.getText(this._sMoveToItemHintKey), "Polite");
			this._bMoveToItemHintAnnounced = true;
		}
	};

	List.prototype._updateInvisibleGroupText = function() {
		const bUpdateGroupDescription = this._hasNestedGrouping() || this.getSkipGroupHeaderFocus();

		if (this.isGrouped() && bUpdateGroupDescription) {
			const oInvisibleText = this._getInvisibleGroupText();
			const sBundleKey = this._hasNestedGrouping() ? "LIST_ROLE_LIST_GROUP_DESCRIPTION" : "LIST_ROLE_LISTBOX_GROUP_DESCRIPTION",
				iGroupCount = this.getItems().filter((oItem) => oItem.isGroupHeader()).length,
				aValues = this._hasNestedGrouping() ? [iGroupCount, this.getSize()] : [iGroupCount];

			oInvisibleText.setText(Library.getResourceBundleFor("sap.m").getText(sBundleKey, aValues));
			this.getNavigationRoot()?.setAttribute("aria-describedby", oInvisibleText.getId());
		}
	};

	return List;

});
