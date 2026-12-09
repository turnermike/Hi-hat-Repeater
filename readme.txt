=== Hi-hat Repeater ===
Contributors: turnermike
Tags: advanced-custom-fields, repeater, textarea, image, wysiwyg
Requires at least: 5.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.3.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Custom repeater fields for ACF: textareas, images, rich-text editors, and grouped content.

== Description ==

Hi-hat Repeater adds custom repeater-style fields to Advanced Custom Fields (ACF):

* Textarea repeater for an ordered list of text entries.
* Image repeater for an ordered list of media items.
* WYSIWYG repeater for rich-text content.
* Group repeater for rows with configurable sub-fields.

Choose Table, Block, or Row in a repeater field's Layout setting. Table uses
shared headings, Block places labels above inputs, and Row places labels beside
inputs. These options change the editor layout, not the format of saved values.

On a post or page, drag an item's "Drag to reorder" handle or a group row's
number to change the order. Save the post or page to keep the new order.

WPGraphQL ACF integration is available for supported field types.

== Installation ==

1. Install and activate Advanced Custom Fields.
2. Upload the `hi-hat-repeater` directory to `/wp-content/plugins/`, or install the plugin ZIP through the WordPress Plugins screen.
3. Activate Hi-hat Repeater through the Plugins screen.
4. Create or edit an ACF field group and add a Hi-hat Repeater field type.

If Advanced Custom Fields is not active, Hi-hat Repeater deactivates itself on the next admin request and displays a standard admin notice. This also applies if ACF is deactivated later.

== Frequently Asked Questions ==

= Where is the plugin settings page? =

Hi-hat Repeater does not add a separate WordPress admin settings page. After activation, its field types appear in the field type options when you add or edit a field in an ACF field group.

= Which field types are included? =

Textarea, image, WYSIWYG, and group repeater fields.

= How do I change the layout or order? =

Select Table, Block, or Row in the field's ACF Layout setting and save the field group. In the post editor, drag an item's handle or a group row number to reorder it, then save the post.

= Is WPGraphQL required? =

No. WPGraphQL ACF integration is optional.

== Changelog ==

= Unreleased =
* Added Table, Block, and Row layouts for all repeater field types.
* Added drag-and-drop ordering for items and group rows.

= 1.3.0 =
* Added the WYSIWYG repeater field.
* Improved repeater editor initialization and cleanup.
* Register fields regardless of plugin load order and show a notice when ACF is missing.
* Limit group-row controls to Hi-hat Repeater fields to avoid interfering with native ACF repeaters.
* Remove duplicate GraphQL field type registrations.
* Show the missing ACF requirement notice in both site admin and Network Admin.
