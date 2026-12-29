/* IDE-style Jupyter notebook renderer (shared by the Python Code page). */
(function () {
  'use strict';

  var FEATURES = window.AgroContent.FEATURES;
  var C = window.AgroContent;

  function buildNotebook(container, key, modelInfo, inputs) {
    if (!container) return;
    var t = window.AgroI18n.t;
    var shell = window.AgroShell;
    var esc = shell.esc;
    var fmt = shell.fmt;
    var pct = shell.pct;
    var FEATURE_KEYS = FEATURES.map(function (f) { return f.key; });

    var lang = window.AgroI18n.getLang();
    var cells = window.AgroNotebook.buildCells(key, modelInfo, inputs, lang);
    if (inputs) {
      var ures = window.AgroEngine.predict(key, inputs);
      cells[cells.length - 1].output = t('code.ideReady') + ' → ' + C.cropName(ures.label) + ' (' + ures.label + ') — ' + pct(ures.confidence, 1);
    }

    var tabsHtml = cells.map(function (cell, idx) {
      return '<button type="button" class="ide-tab' + (idx === 0 ? ' active' : '') + '" data-ide-tab="' + idx + '" role="tab">' +
        '<span class="tab-dot"></span>' + esc(t('code.cellTab', { n: cell.n, title: cell.title.split(' — ')[0] })) + '</button>';
    }).join('');

    var cellsHtml = cells.map(function (cell, idx) {
      var lineCount = cell.code.split('\n').length;
      var gutter = '';
      for (var ln = 1; ln <= lineCount; ln++) gutter += '<span>' + ln + '</span>';
      return '<div class="ide-cell" id="nb-cell-' + idx + '">' +
        '<div class="ide-cell-head"><span class="nb-in">In [' + cell.n + ']:</span>' +
        '<span class="ide-cell-title">' + esc(cell.title) + '</span>' +
        '<button type="button" class="nb-copy" data-idx="' + idx + '" aria-label="' + esc(t('code.copyAria')) + '">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
        esc(t('code.copy')) + '</button></div>' +
        '<div class="ide-code-grid"><div class="ide-gutter" aria-hidden="true">' + gutter + '</div>' +
        '<pre class="nb-code"><code class="language-python">' + esc(cell.code) + '</code></pre></div>' +
        (cell.output ? '<div class="nb-out"><span class="out-tag">Out [' + cell.n + ']:</span><div>' + esc(cell.output) + '</div></div>' : '') +
        '</div>';
    }).join('');

    var inputsPanel = inputs
      ? '<div class="ide-input-summary">' + FEATURE_KEYS.map(function (k, i) {
          return '<div><span>' + esc(C.featureByKey(k).symbol) + '</span><b>' + esc(fmt(inputs[i], 2)) + '</b></div>';
        }).join('') + '</div>'
      : '<div class="ide-input-empty">' + esc(t('code.ideInputEmpty')) + '</div>';

    container.innerHTML =
      '<div class="ide-window">' +
        '<div class="ide-titlebar">' +
          '<span class="ide-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="ide-title">AgroXAI_Notebook.ipynb — ' + esc(modelInfo.name) + '</span>' +
          '<span class="ide-badge">Python 3</span>' +
        '</div>' +
        '<div class="ide-tabs" role="tablist" aria-label="Notebook cells">' + tabsHtml + '</div>' +
        '<div class="ide-body">' +
          '<aside class="ide-sidebar">' +
            '<div class="ide-side-title">' + esc(t('code.ideExplorer')) + '</div>' +
            '<div class="ide-file active"><span>🐍</span> AgroXAI_Notebook.ipynb</div>' +
            '<div class="ide-file"><span>📄</span> data/Crop_recommendation.csv</div>' +
            '<div class="ide-file"><span>🧠</span> data/models.json</div>' +
            '<div class="ide-side-title">' + esc(t('code.ideInputs')) + '</div>' + inputsPanel +
          '</aside>' +
          '<div class="ide-main">' + cellsHtml + '</div>' +
        '</div>' +
        '<div class="ide-statusbar">' +
          '<span>⎇ main</span>' +
          '<span>' + esc(t('code.ideStatusModel', { model: modelInfo.name })) + '</span>' +
          '<span>' + esc(inputs ? t('code.ideReady') : t('code.idePending')) + '</span>' +
          '<span>UTF-8 · Python 3</span>' +
        '</div>' +
      '</div>';

    if (window.hljs) {
      Array.prototype.forEach.call(container.querySelectorAll('code.language-python'), function (el) {
        try { window.hljs.highlightElement(el); } catch (e) { /* keep plain */ }
      });
    }
    Array.prototype.forEach.call(container.querySelectorAll('.nb-copy'), function (btn) {
      btn.addEventListener('click', function () {
        var code = cells[parseInt(btn.dataset.idx, 10)].code;
        var done = function () {
          btn.classList.add('copied');
          var oldHtml = btn.innerHTML;
          btn.textContent = t('code.copied');
          setTimeout(function () { btn.classList.remove('copied'); btn.innerHTML = oldHtml; }, 1600);
        };
        window.AgroShell.copyText(code, done);
      });
    });
    Array.prototype.forEach.call(container.querySelectorAll('.ide-tab'), function (tab) {
      tab.addEventListener('click', function () {
        Array.prototype.forEach.call(container.querySelectorAll('.ide-tab'), function (tEl) { tEl.classList.toggle('active', tEl === tab); });
        var target = document.getElementById('nb-cell-' + tab.dataset.ideTab);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  window.AgroNotebookView = { build: buildNotebook };
})();
