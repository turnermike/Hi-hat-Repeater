(function ($) {
  var editorInstanceCount = 0;

  function updateGroupRowOrder($repeater) {
    $repeater.children('table').children('tbody').children('tr.acf-row').not('.acf-clone').each(function (index) {
      $(this).children('.acf-row-handle.order').children('span').text(index + 1);
    });
  }

  function updateGroupRowCount($repeater) {
    var $countInput = $repeater.find('> .acf-input > input[type="hidden"]').first();
    if (!$countInput.length) {
      return;
    }

    var rowCount = $repeater.children('table').children('tbody').children('tr.acf-row').not('.acf-clone').length;
    $countInput.val(rowCount);
  }

  function getRowTemplate($repeater) {
    var cached = $repeater.data('hiHatRowTemplate');
    if (cached) {
      return cached;
    }

    var template = '';
    var $script = $repeater.children('script.acf-clone').first();
    if ($script.length) {
      template = $script.html();
    }

    if (!template) {
      var $cloneRow = $repeater.children('table').children('tbody').children('tr.acf-row.acf-clone').first();
      if ($cloneRow.length) {
        template = $cloneRow.prop('outerHTML');
      }
    }

    if (template) {
      $repeater.data('hiHatRowTemplate', template);
    }

    return template;
  }

  function addGroupRow($repeater) {
    var $tbody = $repeater.children('table').children('tbody');
    var template = getRowTemplate($repeater);

    if (!template) {
      return;
    }

    // Keep existing row keys stable; PHP saves rows in submitted DOM order.
    var index = 0;
    $tbody.children('tr.acf-row').not('.acf-clone').each(function () {
      index = Math.max(index, Number($(this).attr('data-id')) + 1);
    });
    var html = template.replace(/acfcloneindex/g, index);
    var $row = $(html);

    // Remove the acf-clone class so this row is treated as a real row
    $row.removeClass('acf-clone');
    $row.attr('data-id', index);

    $tbody.append($row);
    $repeater.removeClass('-empty');
    updateGroupRowOrder($repeater);
    updateGroupRowCount($repeater);

    if (window.acf && typeof acf.doAction === 'function') {
      acf.doAction('append', $row);
    }

    if (window.acf && typeof acf.getFields === 'function') {
      $row.find('.acf-field').each(function () {
        acf.getField($(this));
      });
    }
  }

  function resetRepeaterItem($item) {
    $item.find('textarea').val('');
    $item.find('input[type="hidden"]').val('');
    $item.find('[id]').removeAttr('id');
    $item.find('.hi-hat-repeater-image-preview').hide().find('img').remove();
    $item.find('.hi-hat-repeater-image-remove-button').hide();
    $item.find('.hi-hat-repeater-image-select-button').text('Select Image');
  }

  function getWysiwygEditorSettings($repeater, editorId) {
    var settings = $repeater.data('hiHatEditorSettings');
    if (settings) {
      return settings;
    }

    var preInit = window.tinyMCEPreInit;
    var tinyMceSettings = preInit && preInit.mceInit && preInit.mceInit[editorId];
    var quicktagsSettings = preInit && preInit.qtInit && preInit.qtInit[editorId];

    settings = {
      tinymce: tinyMceSettings ? $.extend({}, tinyMceSettings) : true,
      quicktags: quicktagsSettings ? $.extend({}, quicktagsSettings) : true,
      mediaButtons: true,
    };
    $repeater.data('hiHatEditorSettings', settings);
    return settings;
  }

  function reindexWysiwygItems($repeater) {
    var fieldName = $repeater.attr('data-name');
    $repeater.children('.hi-hat-repeater-items-wrap').children('.hi-hat-repeater-item').each(function (index) {
      $(this).find('.wp-editor-area').attr('name', fieldName + '[' + index + ']');
    });
  }

  function initializeWysiwygItem($repeater, $item, index) {
    var $textarea = $item.find('.wp-editor-area').first();
    var editorId = $textarea.attr('id');
    var settings = getWysiwygEditorSettings($repeater, editorId);
    var newEditorId = editorId + '_repeat_' + editorInstanceCount++;
    var newName = $repeater.attr('data-name') + '[' + index + ']';
    var $newTextarea = $textarea.clone(false, false)
      .attr({
        id: newEditorId,
        name: newName,
      })
      .removeAttr('aria-hidden style')
      .val('');

    $textarea.closest('.wp-editor-wrap').replaceWith($newTextarea);

    if (!window.wp || !wp.editor || typeof wp.editor.initialize !== 'function') {
      console.error('The WordPress editor API is not available to initialize the repeater editor.');
      return;
    }

    wp.editor.initialize(newEditorId, {
      tinymce: settings.tinymce === true ? true : $.extend({}, settings.tinymce),
      quicktags: settings.quicktags === true ? true : $.extend({}, settings.quicktags),
      mediaButtons: settings.mediaButtons,
    });
  }

  function clearWysiwygItem($item) {
    var editorId = $item.find('.wp-editor-area').first().attr('id');
    var editor = editorId && window.tinymce ? window.tinymce.get(editorId) : null;

    if (editor) {
      editor.setContent('');
      editor.save();
      return;
    }

    $item.find('.wp-editor-area').val('');
  }

  function removeWysiwygEditor($item) {
    var editorId = $item.find('.wp-editor-area').first().attr('id');

    if (editorId && window.wp && wp.editor && typeof wp.editor.remove === 'function') {
      wp.editor.remove(editorId);
    }
  }

  function suspendWysiwygEditors($item) {
    var editors = [];
    $item.find('.acf-hi-hat-repeater[data-field-type="wysiwyg"] .wp-editor-area').add(
      $item.closest('.acf-hi-hat-repeater[data-field-type="wysiwyg"]').length
        ? $item.find('.wp-editor-area')
        : $()
    ).each(function () {
      var editor = window.tinymce && window.tinymce.get(this.id);
      if (!editor) {
        return;
      }

      var hidden = editor.isHidden();
      if (!hidden) {
        editor.save();
      }
      var content = this.value;
      editors.push({ id: this.id, settings: editor.settings, hidden: hidden });
      editor.remove();
      this.value = content;
    });
    return editors;
  }

  function restoreWysiwygEditors(editors) {
    editors.forEach(function (editor) {
      // WordPress uses this configuration when switching from Code to Visual.
      window.tinyMCEPreInit.mceInit[editor.id] = editor.settings;
      if (!editor.hidden) {
        window.tinymce.init(editor.settings);
      }
    });
  }

  function initializeSortables($context) {
    $context.find('.acf-hi-hat-repeater').addBack('.acf-hi-hat-repeater').each(function () {
      var $repeater = $(this);
      var $wrap = $repeater.children('.hi-hat-repeater-items-wrap');
      if (!$wrap.length || $wrap.hasClass('ui-sortable') || $repeater.closest('.acf-clone').length) {
        return;
      }
      $wrap.sortable({
        items: '> .hi-hat-repeater-item',
        handle: '.hi-hat-repeater-drag-handle',
        placeholder: 'hi-hat-repeater-sort-placeholder',
        forcePlaceholderSize: true,
        start: function (event, ui) {
          ui.item.data('hiHatSuspendedEditors', suspendWysiwygEditors(ui.item));
        },
        stop: function (event, ui) {
          if ($repeater.attr('data-field-type') === 'wysiwyg') {
            reindexWysiwygItems($repeater);
          }
          restoreWysiwygEditors(ui.item.data('hiHatSuspendedEditors'));
          ui.item.removeData('hiHatSuspendedEditors');
        },
      });
    });

    $context.find('.hi-hat-repeater-group').addBack('.hi-hat-repeater-group').each(function () {
      var $repeater = $(this);
      var $tbody = $repeater.children('table').children('tbody');
      if (!$tbody.length || $tbody.hasClass('ui-sortable') || $repeater.closest('.acf-clone').length) {
        return;
      }
      $tbody.sortable({
        items: '> tr.acf-row:not(.acf-clone)',
        handle: '> .acf-row-handle.order',
        placeholder: 'hi-hat-repeater-sort-placeholder',
        forcePlaceholderSize: true,
        start: function (event, ui) {
          ui.item.data('hiHatSuspendedEditors', suspendWysiwygEditors(ui.item));
        },
        stop: function (event, ui) {
          updateGroupRowOrder($repeater);
          restoreWysiwygEditors(ui.item.data('hiHatSuspendedEditors'));
          ui.item.removeData('hiHatSuspendedEditors');
        },
      });
    });
  }

  $(function () {
    initializeSortables($(document));
  });

  if (window.acf && typeof acf.addAction === 'function') {
    acf.addAction('append', initializeSortables);
  }

  function getMediaFrame() {
    return wp.media({
      title: 'Select Image',
      button: { text: 'Use image' },
      multiple: false,
    });
  }

  $(document).on('click', '.hi-hat-repeater-group [data-event="add-row"]', function (e) {
    if (!$(this).closest('.acf-repeater').hasClass('hi-hat-repeater-group')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    var $repeater = $(this).closest('.acf-repeater');
    addGroupRow($repeater);
  });

  $(document).on('click', '.hi-hat-repeater-group [data-event="remove-row"]', function (e) {
    if (!$(this).closest('.acf-repeater').hasClass('hi-hat-repeater-group')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    var $repeater = $(this).closest('.acf-repeater');
    var $row = $(this).closest('tr');
    var $tbody = $repeater.children('table').children('tbody');

    $row.remove();

    if ($tbody.children('tr.acf-row').not('.acf-clone').length === 0) {
      $repeater.addClass('-empty');
      // Add a fresh empty row when all rows are deleted
      addGroupRow($repeater);
    }

    updateGroupRowOrder($repeater);
    updateGroupRowCount($repeater);
  });

  $(document).on('click', '.acf-hi-hat-repeater .hi-hat-repeater-add-button', function (e) {
    e.preventDefault();
    var $repeater = $(this).closest('.acf-hi-hat-repeater');
    var $itemsWrap = $repeater.find('.hi-hat-repeater-items-wrap');
    var isWysiwyg = $repeater.data('field-type') === 'wysiwyg';

    if (isWysiwyg) {
      reindexWysiwygItems($repeater);
    }

    var $lastItem = $itemsWrap.find('.hi-hat-repeater-item').last();
    var $newItem = $lastItem.clone(false, false);
    var index = $itemsWrap.find('.hi-hat-repeater-item').length;

    if (!isWysiwyg) {
      resetRepeaterItem($newItem);
    }

    $itemsWrap.append($newItem);

    if (isWysiwyg) {
      initializeWysiwygItem($repeater, $newItem, index);
    }
  });

  $(document).on('click', '.acf-hi-hat-repeater .hi-hat-repeater-remove-button', function (e) {
    e.preventDefault();
    var $repeater = $(this).closest('.acf-hi-hat-repeater');
    var $items = $repeater.find('.hi-hat-repeater-item');
    var $item = $(this).closest('.hi-hat-repeater-item');
    var isWysiwyg = $repeater.data('field-type') === 'wysiwyg';

    if ($items.length <= 1) {
      if (isWysiwyg) {
        clearWysiwygItem($item);
      } else {
        resetRepeaterItem($item);
      }
      return;
    }

    if (isWysiwyg) {
      removeWysiwygEditor($item);
    }
    $item.remove();

    if (isWysiwyg) {
      reindexWysiwygItems($repeater);
    }
  });

  $(document).on('click', '.acf-hi-hat-repeater .hi-hat-repeater-image-select-button', function (e) {
    e.preventDefault();

    if (!window.wp || !wp.media) {
      return;
    }

    var $item = $(this).closest('.hi-hat-repeater-item');
    var $input = $item.find('.hi-hat-repeater-image-input');
    var $preview = $item.find('.hi-hat-repeater-image-preview');
    var $removeButton = $item.find('.hi-hat-repeater-image-remove-button');
    var $selectButton = $(this);

    var frame = getMediaFrame();
    frame.on('select', function () {
      var attachment = frame.state().get('selection').first().toJSON();
      if (!attachment || !attachment.id) {
        return;
      }

      $input.val(attachment.id);
      var previewUrl = attachment.sizes && attachment.sizes.thumbnail ? attachment.sizes.thumbnail.url : attachment.url;
      $preview.html('<img src="' + previewUrl + '" alt="" style="max-width: 150px; height: auto; display: block; margin-bottom: 10px;" />');
      $preview.show();
      $removeButton.show();
      $selectButton.text('Change Image');
    });

    frame.open();
  });

  $(document).on('click', '.acf-hi-hat-repeater .hi-hat-repeater-image-remove-button', function (e) {
    e.preventDefault();
    var $item = $(this).closest('.hi-hat-repeater-item');
    var $input = $item.find('.hi-hat-repeater-image-input');
    var $preview = $item.find('.hi-hat-repeater-image-preview');
    var $selectButton = $item.find('.hi-hat-repeater-image-select-button');

    $input.val('');
    $preview.hide().find('img').remove();
    $(this).hide();
    $selectButton.text('Select Image');
  });
})(jQuery);
