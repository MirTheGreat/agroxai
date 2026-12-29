/* AgroXAI — page router and page logic (bilingual, multi-page). */
(function () {
  'use strict';

  var I = window.AgroI18n;
  var t = I.t;
  var S = window.AgroShell;
  var C = window.AgroContent;
  var FEATURES = C.FEATURES;
  var FEATURE_KEYS = FEATURES.map(function (f) { return f.key; });
  var esc = S.esc, fmt = S.fmt, pct = S.pct, toast = S.toast;
  var ORDER = ['ensemble', 'rf', 'xgb', 'lgbm', 'dt', 'svm', 'gnb', 'knn', 'mlp'];
  var ENGINE_MODELS = ['rf', 'xgb', 'lgbm', 'dt', 'svm', 'gnb', 'knn', 'mlp'];

  var state = {
    modelsJson: null,
    paper: null,
    meta: null,
    bounds: {},
    selectedModel: 'ensemble',
    inputs: {},
    xai: { classIdx: null, baseline: 'dataset', view: 'bar' },
    cfToken: 0,
    cfCache: {},
    lastResult: null,
    charts: {}
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function modelName(key) { return state.modelsJson.models[key].name; }

  // Chart helpers --------------------------------------------------------
  function chartDefaults(options) {
    options = options || {};
    return options;
  }
  function renderChart(name, canvasId, config) {
    if (!window.Chart) return null;
    if (state.charts[name]) {
      state.charts[name].destroy();
      delete state.charts[name];
    }
    var canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    state.charts[name] = new Chart(canvas, config);
    return state.charts[name];
  }
  function upsertChart(name, canvasId, config) {
    if (!window.Chart) return;
    var ch = state.charts[name];
    if (ch) {
      ch.data.labels = config.data.labels;
      ch.data.datasets = config.data.datasets;
      ch.update('none');
      return;
    }
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    state.charts[name] = new Chart(canvas, config);
  }

  var chartFont = function () { return 'Vazirmatn, Segoe UI, Tahoma, sans-serif'; };

  // ════════════════════════════════════════════════════════════════════
  // BOOT
  // ════════════════════════════════════════════════════════════════════
  S.init().then(function (data) {
    state.modelsJson = data.modelsJson;
    state.paper = data.paper;
    state.meta = data.meta;
    if (state.meta) computeBounds();
    var page = document.body.dataset.page || 'home';
    var pages = { home: initHome, engine: initEngine, cities: initCities, research: initResearch, code: initCode, crops: initCrops, data: initData };
    (pages[page] || initHome)();
    S.hideLoading();
    if (location.hash) {
      setTimeout(function () {
        var target = document.querySelector(location.hash);
        if (target) target.scrollIntoView({ block: 'start' });
      }, 80);
    }
  }).catch(function (err) {
    console.error(err);
    S.showLoadError(err.message);
  });

  function computeBounds() {
    FEATURES.forEach(function (f) {
      var s = state.meta.feature_stats[f.key];
      var min, max;
      if (f.key === 'N') { min = 0; max = 140; }
      else if (f.key === 'P') { min = 5; max = 145; }
      else if (f.key === 'K') { min = 5; max = 205; }
      else if (f.key === 'temperature') { min = 8; max = 44; }
      else if (f.key === 'humidity') { min = 14; max = 100; }
      else if (f.key === 'ph') { min = 3.5; max = 10; }
      else { min = 20; max = 300; }
      state.bounds[f.key] = { min: min, max: max, step: f.step, statMin: s.min, statMax: s.max, mean: s.mean };
    });
  }

  // ════════════════════════════════════════════════════════════════════
  // HOME PAGE
  // ════════════════════════════════════════════════════════════════════
  function initHome() {
    // hero stats
    var statsHost = $('#heroStats');
    if (statsHost) {
      var metrics = (state.meta && state.meta.metrics) || {};
      var best = 0;
      Object.keys(metrics).forEach(function (k) { if (metrics[k].accuracy > best) best = metrics[k].accuracy; });
      statsHost.innerHTML = t('home.stats').map(function (st) {
        var val = st.dynamic === 'bestAcc' && best ? (best * 100).toFixed(1) + (I.isFa() ? '٪' : '%') : st.value;
        return '<div class="glass stat-card"><span class="stat-value">' + esc(val) + '</span><span class="stat-label">' + esc(st.label) + '</span></div>';
      }).join('');
    }
    // page cards
    var cardsHost = $('#pageCards');
    if (cardsHost) {
      cardsHost.innerHTML = t('home.pages').map(function (p) {
        return '<a class="glass page-card" href="' + p.href + '">' +
          '<span class="pc-icon">' + p.icon + '</span>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p>' + esc(p.desc) + '</p>' +
          '<span class="pc-cta">' + esc(p.cta) + ' <span aria-hidden="true">←</span></span>' +
          '</a>';
      }).join('');
    }
    // guide mount
    var host = $('#guideMount');
    if (host) host.innerHTML = buildGuideHtml();

  }

  function buildGuideHtml() {
    var g = t('home.guide');
    var outputs = g.outputs.map(function (o) {
      return '<li><span class="go-icon">' + o.icon + '</span><div><strong>' + esc(o.title) + '</strong><small>' + esc(o.desc) + '</small></div></li>';
    }).join('');
    var inputs = FEATURES.map(function (f) {
      var b = state.bounds[f.key];
      var use = g.inputUse[f.key] || '';
      var where = g.inputWhere[f.key] || '';
      var unit = C.featureUnit(f.key);
      var range = fmt(b.statMin, 1) + ' – ' + fmt(b.statMax, 1) + (unit === 'ratio' || unit === 'pH' ? '' : ' ' + unit);
      return '<div class="gi-item"><span class="gi-sym">' + esc(f.symbol) + '</span><div class="gi-text">' +
        '<strong>' + esc(C.featureLabel(f.key)) + ' <span class="gi-en">' + esc(I.isFa() ? f.en : f.fa) + '</span></strong>' +
        '<small>' + esc(use) + ' · ' + esc(where) + '</small><em>' + esc(g.usualRange) + ': ' + esc(range) + '</em></div></div>';
    }).join('');
    var steps = g.steps.map(function (s, i) {
      return '<li><span class="step-num">' + (i + 1) + '</span><div><strong>' + esc(s.title) + '</strong><p>' + esc(s.desc) + '</p></div></li>';
    }).join('');
    var notes = g.notes.map(function (n) {
      return '<div class="glass note-card"><span class="note-icon">' + n.icon + '</span><div><strong>' + esc(n.title) + '</strong><p>' + esc(n.text) + '</p></div></div>';
    }).join('');
    var glossary = g.glossary.map(function (x) {
      return '<div><dt>' + esc(x.term) + '</dt><dd>' + esc(x.desc) + '</dd></div>';
    }).join('');

    return '<div class="guide-grid">' +
      '<article class="glass card guide-purpose"><div class="card-head"><span class="icon-badge">🎯</span><h3>' + esc(g.purposeTitle) + '</h3></div>' +
      '<p>' + g.purposeP1 + '</p><p>' + g.purposeP2 + '</p><ul class="guide-output-list">' + outputs + '</ul></article>' +
      '<article class="glass card guide-inputs"><div class="card-head"><span class="icon-badge">📋</span><h3>' + esc(g.inputsTitle) + '</h3></div>' +
      '<p class="muted small">' + g.inputsNote + '</p><div class="guide-input-grid">' + inputs + '</div></article>' +
      '</div>' +
      '<div class="glass card guide-steps-card"><div class="card-head"><span class="icon-badge">🪜</span><h3>' + esc(g.stepsTitle) + '</h3></div>' +
      '<ol class="guide-steps">' + steps + '</ol>' +
      '<div class="guide-cta-row"><a class="btn btn-primary" href="engine.html">' + esc(g.ctaEngine) + '</a>' +
      '<a class="btn btn-glass" href="research.html">' + esc(g.ctaResearch) + '</a></div></div>' +
      '<div class="guide-notes">' + notes + '</div>' +
      '<details class="glass glossary"><summary>' + esc(g.glossaryTitle) + '</summary><dl>' + glossary + '</dl></details>';
  }

  // ════════════════════════════════════════════════════════════════════
  // ENGINE PAGE — inputs, XAI, summary, exports
  // ════════════════════════════════════════════════════════════════════
  function initEngine() {
    buildSliders();
    buildModelPills();
    initXaiControls();
    bindUpload();
    bindEngineEvents();
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
    }
    var restored = restoreInitialState();
    selectModel(restored.model, { run: false });
    updateCompletion();
    if (restored.restored) runAnalysis(); else showIdleState();
  }

  // ---------------- completeness helpers
  function hasCompleteInputs() {
    return FEATURE_KEYS.every(function (k) {
      return state.inputs[k] !== undefined && state.inputs[k] !== null && !isNaN(state.inputs[k]);
    });
  }
  function missingFields() {
    return FEATURE_KEYS.filter(function (k) {
      return state.inputs[k] === undefined || state.inputs[k] === null || isNaN(state.inputs[k]);
    });
  }
  function updateCompletion() {
    var missing = missingFields();
    var filled = FEATURE_KEYS.length - missing.length;
    var el = $('#filledCount');
    if (el) el.textContent = t('engine.progressCount', { filled: filled });
    var bar = $('#filledBar');
    if (bar) bar.style.width = (filled / FEATURE_KEYS.length * 100) + '%';
    var prog = $('#inputProgress');
    if (prog) prog.classList.toggle('complete', filled === FEATURE_KEYS.length);
  }

  function showIdleState() {
    state.lastResult = null;
    var ready = $('#resultsReady'); if (ready) ready.hidden = true;
    var empty = $('#resultsEmpty'); if (empty) empty.hidden = false;
    var sc = $('#summaryContent'); if (sc) sc.hidden = true;
    var se = $('#summaryEmpty'); if (se) se.hidden = false;
    ['shap', 'sensitivity'].forEach(function (name) {
      if (state.charts[name]) { state.charts[name].destroy(); delete state.charts[name]; }
    });
    state.cfToken++;
    var cfList = $('#counterfactualList');
    if (cfList) cfList.innerHTML = '<div class="cf-loading">' + esc(t('engine.cfLoading')) + '</div>';
  }

  function clearInputs() {
    FEATURE_KEYS.forEach(function (k) {
      delete state.inputs[k];
      var range = document.getElementById('range-' + k);
      var num = document.getElementById('num-' + k);
      var b = state.bounds[k];
      if (range) { range.value = b.min; range.style.setProperty('--fill', '0%'); range.removeAttribute('aria-valuetext'); }
      if (num) num.value = '';
    });
    var status = $('#uploadStatus'); if (status) status.hidden = true;
    updateCompletion();
    showIdleState();
    syncState();
    toast(t('engine.toasts.cleared'));
  }

  // ---------------- sliders & model selector
  function buildSliders() {
    var html = '';
    FEATURES.forEach(function (f) {
      var b = state.bounds[f.key];
      var unit = C.featureUnit(f.key);
      html += '<div class="slider-row" data-key="' + f.key + '">' +
        '<div class="slider-head">' +
        '<label class="slider-label" for="range-' + f.key + '"><span class="sym">' + esc(f.symbol) + '</span>' + esc(C.featureLabel(f.key)) +
        '<span class="unit">' + esc(unit) + '</span></label>' +
        '<div class="slider-input-wrap"><input type="number" id="num-' + f.key + '" min="' + b.min + '" max="' + b.max +
        '" step="' + b.step + '" placeholder="—" aria-label="' + esc(C.featureLabel(f.key) + ' (' + unit + ')') + '"><span class="unit">' + esc(unit) + '</span></div></div>' +
        '<input type="range" id="range-' + f.key + '" min="' + b.min + '" max="' + b.max + '" step="' + b.step + '" value="' + b.min + '" style="--fill:0%" aria-label="' + esc(C.featureLabel(f.key)) + '">' +
        '<span class="slider-hint">' + esc(C.featureHint(f.key)) + ' · ' + esc(t('engine.usualRange')) + ': ' + fmt(b.statMin, 1) + ' ' + esc(t('engine.from')) + ' ' + fmt(b.statMax, 1) + '</span>' +
        '</div>';
    });
    $('#sliders').innerHTML = html;

    FEATURES.forEach(function (f) {
      var range = document.getElementById('range-' + f.key);
      var num = document.getElementById('num-' + f.key);
      range.addEventListener('input', function () { setFeature(f.key, parseFloat(range.value), 'range'); });
      num.addEventListener('input', function () {
        var raw = num.value.trim();
        if (raw === '') { delete state.inputs[f.key]; updateCompletion(); scheduleAnalysis(); return; }
        var v = parseFloat(raw);
        if (isNaN(v)) return;
        setFeature(f.key, v, 'num');
      });
      num.addEventListener('blur', function () {
        var raw = num.value.trim();
        if (raw === '') return;
        var b = state.bounds[f.key];
        var v = parseFloat(raw);
        if (isNaN(v)) v = state.inputs[f.key];
        if (isNaN(v)) return;
        v = Math.min(b.max, Math.max(b.min, v));
        setFeature(f.key, v, 'num');
      });
    });
  }

  function setFeature(key, value, source) {
    var b = state.bounds[key];
    var v = Math.min(b.max, Math.max(b.min, value));
    var decimals = b.step < 0.1 ? 2 : (b.step < 1 ? 1 : 0);
    v = Math.round(v * Math.pow(10, decimals)) / Math.pow(10, decimals);
    state.inputs[key] = v;
    var range = document.getElementById('range-' + key);
    var num = document.getElementById('num-' + key);
    if (range) {
      range.value = v;
      range.style.setProperty('--fill', (((v - b.min) / (b.max - b.min)) * 100) + '%');
      range.setAttribute('aria-valuetext', v + ' ' + C.featureUnit(key));
    }
    if (num && source !== 'num') num.value = v;
    updateCompletion();
    scheduleAnalysis();
  }

  var analysisTimer = null;
  function scheduleAnalysis() {
    clearTimeout(analysisTimer);
    analysisTimer = setTimeout(function () {
      if (hasCompleteInputs()) runAnalysis();
      else { showIdleState(); syncState(); }
    }, 150);
  }

  function applyValues(values, opts) {
    opts = opts || {};
    FEATURE_KEYS.forEach(function (key) {
      if (values[key] === undefined || values[key] === null || isNaN(parseFloat(values[key]))) return;
      var b = state.bounds[key];
      var v = Math.min(b.max, Math.max(b.min, parseFloat(values[key])));
      var decimals = b.step < 0.1 ? 2 : (b.step < 1 ? 1 : 0);
      v = Math.round(v * Math.pow(10, decimals)) / Math.pow(10, decimals);
      state.inputs[key] = v;
      var range = document.getElementById('range-' + key);
      var num = document.getElementById('num-' + key);
      if (range) {
        range.value = v;
        range.style.setProperty('--fill', (((v - b.min) / (b.max - b.min)) * 100) + '%');
        range.setAttribute('aria-valuetext', v + ' ' + C.featureUnit(key));
      }
      if (num) num.value = v;
    });
    updateCompletion();
    if (opts.run !== false) runAnalysis();
  }

  function buildModelPills() {
    var host = $('#modelPills');
    if (!host) return;
    host.innerHTML = ORDER.map(function (key) {
      return '<button type="button" class="model-pill' + (key === 'ensemble' ? ' ensemble' : '') + '" data-model="' + key + '">' +
        esc(modelName(key)) + (key === 'ensemble' ? ' ★' : '') + '</button>';
    }).join('');
    $$('#modelPills .model-pill').forEach(function (btn) {
      btn.addEventListener('click', function () { selectModel(btn.dataset.model, { run: true }); });
    });
  }

  function selectModel(key, opts) {
    opts = opts || {};
    state.selectedModel = key;
    try { localStorage.setItem('agroxai_last_model', key); } catch (e) { /* ignore */ }
    $$('#modelPills .model-pill').forEach(function (b) { b.classList.toggle('active', b.dataset.model === key); });
    var hint = $('#modelHint');
    if (hint) hint.textContent = t('engine.hints.' + key);
    if (opts.run !== false) runAnalysis();
  }

  // ---------------- XAI controls
  function initXaiControls() {
    var sel = $('#shapClassSelect');
    if (sel) {
      var opts = '<option value="">' + esc(t('engine.shapAuto')) + '</option>';
      state.meta.labels.forEach(function (c, i) {
        opts += '<option value="' + i + '">' + esc(C.cropName(c) + ' — ' + c) + '</option>';
      });
      sel.innerHTML = opts;
      sel.addEventListener('change', function () {
        state.xai.classIdx = sel.value === '' ? null : parseInt(sel.value, 10);
        runAnalysis();
      });
    }
    var base = $('#shapBaselineSelect');
    if (base) {
      base.addEventListener('change', function () {
        state.xai.baseline = base.value;
        runAnalysis();
      });
    }
    $$('.toggle-btn[data-shap-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.xai.view = btn.dataset.shapView;
        $$('.toggle-btn[data-shap-view]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        runAnalysis();
      });
    });
  }

  // ---------------- state / URL sync
  function readUrlState() {
    var params = new URLSearchParams(location.search);
    var values = {};
    FEATURE_KEYS.forEach(function (k) {
      if (params.has(k)) {
        var v = parseFloat(params.get(k));
        if (!isNaN(v)) values[k] = v;
      }
    });
    var model = params.get('model');
    if (model && !state.modelsJson.models[model]) model = null;
    return { values: values, model: model, hasAny: Object.keys(values).length > 0 || !!model };
  }

  function restoreInitialState() {
    var url = readUrlState();
    if (Object.keys(url.values).length >= FEATURE_KEYS.length) {
      applyValues(url.values, { silent: true, run: false });
      return { model: url.model || 'ensemble', restored: true };
    }
    if (url.hasAny) {
      // Partial link: keep the provided values so the farmer can complete the rest.
      if (Object.keys(url.values).length) applyValues(url.values, { silent: true, run: false });
      return { model: url.model || 'ensemble', restored: false };
    }
    try {
      var saved = JSON.parse(localStorage.getItem('agroxai_state_v2') || 'null');
      if (saved && saved.values && FEATURE_KEYS.every(function (k) { return saved.values[k] !== undefined && saved.values[k] !== null; })) {
        applyValues(saved.values, { silent: true, run: false });
        return { model: (saved.model && state.modelsJson.models[saved.model]) ? saved.model : 'ensemble', restored: true };
      }
    } catch (e) { /* ignore */ }
    return { model: 'ensemble', restored: false };
  }

  function syncState() {
    var params = new URLSearchParams();
    if (hasCompleteInputs()) {
      FEATURE_KEYS.forEach(function (k) { params.set(k, state.inputs[k]); });
      params.set('model', state.selectedModel);
    }
    var qs = params.toString();
    var url = location.pathname + (qs ? '?' + qs : '') + location.hash;
    try { history.replaceState(null, '', url); } catch (e) { /* ignore */ }
    try {
      if (hasCompleteInputs()) localStorage.setItem('agroxai_state_v2', JSON.stringify({ values: state.inputs, model: state.selectedModel }));
      else localStorage.removeItem('agroxai_state_v2');
    } catch (e) { /* ignore */ }
  }

  // ---------------- upload
  function bindUpload() {
    var zone = $('#dropZone');
    var input = $('#fileInput');
    if (!zone || !input) return;
    zone.addEventListener('click', function () { input.click(); });
    zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { if (input.files && input.files[0]) handleFile(input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); zone.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); zone.classList.remove('dragover'); });
    });
    zone.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
  }

  function setUploadStatus(msg, isError) {
    var el = $('#uploadStatus');
    if (!el) return;
    el.hidden = false;
    el.textContent = msg;
    el.classList.toggle('error', !!isError);
  }

  function handleFile(file) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    var name = file.name;
    if (['csv', 'json', 'md', 'txt'].indexOf(ext) === -1 && ext !== 'pdf') {
      setUploadStatus(t('engine.toasts.uploadFormat', { ext: ext }), true);
      return;
    }
    setUploadStatus(t('engine.toasts.reading', { name: name }));
    if (ext === 'pdf') {
      extractPdfText(file).then(function (text) { finishExtraction(text, name); }).catch(function (err) {
        console.error(err);
        setUploadStatus(t('engine.toasts.pdfError', { msg: err.message || 'unknown' }), true);
      });
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try { finishExtraction(String(reader.result || ''), name); }
      catch (err) { setUploadStatus(t('engine.toasts.readError', { msg: err.message }), true); }
    };
    reader.onerror = function () { setUploadStatus(t('engine.toasts.readError', { msg: 'read error' }), true); };
    reader.readAsText(file, 'utf-8');
  }

  function finishExtraction(text, name) {
    var P = window.AgroParsers;
    var parsed = P.extractFromText(text);
    var found = FEATURE_KEYS.filter(function (k) { return parsed[k] !== undefined && !isNaN(parsed[k]); });
    if (found.length < 3) {
      setUploadStatus(t('engine.toasts.uploadBad', { name: name }), true);
      return;
    }
    found.forEach(function (k) { setFeature(k, parsed[k], 'upload'); });
    setUploadStatus(t('engine.toasts.uploadExtract', {
      name: name,
      list: found.map(function (k) { return k + '=' + fmt(parsed[k], 2); }).join(' · ')
    }) + (found.length < 7 ? t('engine.toasts.uploadOtherFixed', { n: 7 - found.length }) : ''), false);
    toast(t('engine.toasts.uploadOk', { name: name }));
  }

  var pdfLibPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfLibPromise) return pdfLibPromise;
    pdfLibPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'vendor/pdfjs/pdf.min.js';
      s.onload = function () {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = function () { pdfLibPromise = null; reject(new Error('pdf.js')); };
      document.head.appendChild(s);
    });
    return pdfLibPromise;
  }

  function extractPdfText(file) {
    return loadPdfJs().then(function (pdfjsLib) {
      var reader = new FileReader();
      return new Promise(function (resolve, reject) {
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(new Error('read error')); };
        reader.readAsArrayBuffer(file);
      }).then(function (buf) { return pdfjsLib.getDocument({ data: buf }).promise; })
        .then(function (pdf) {
          var pages = Math.min(pdf.numPages, 3);
          var chain = Promise.resolve('');
          for (var i = 1; i <= pages; i++) {
            chain = chain.then(function (acc) {
              return pdf.getPage(i).then(function (page) { return page.getTextContent(); }).then(function (tc) {
                return acc + '\n' + tc.items.map(function (it) { return it.str; }).join(' ');
              });
            });
          }
          return chain;
        });
    });
  }

  // ---------------- analysis & rendering
  function runAnalysis() {
    if (!state.modelsJson) return false;
    updateCompletion();
    if (!hasCompleteInputs()) { showIdleState(); return false; }
    var ready = $('#resultsReady'); if (ready) ready.hidden = false;
    var empty = $('#resultsEmpty'); if (empty) empty.hidden = true;
    var key = state.selectedModel;
    var x = FEATURE_KEYS.map(function (k) { return state.inputs[k]; });
    var res = window.AgroEngine.predict(key, x);

    var classIdx = state.xai.classIdx === null ? res.index : state.xai.classIdx;
    var baselineName = state.xai.baseline;
    var baseline;
    if (baselineName === 'crop') {
      var cst = state.meta.crop_stats[res.label];
      baseline = FEATURE_KEYS.map(function (k) { return cst.means[k]; });
    } else {
      baseline = state.meta.cell_means;
    }
    var shap = window.AgroEngine.shapValues(key, x, classIdx, baseline);
    state.lastResult = { key: key, x: x, res: res, shap: shap, classIdx: classIdx, baselineName: baselineName, time: new Date(), counterfactuals: null };
    renderResult(res, key);
    renderVoteStrip(x, key, res);
    renderShapChart(shap, key, classIdx, baselineName);
    renderImportanceChart(key);
    renderReasoning(res, shap, key, x, classIdx, baselineName);
    renderSensitivity(x, key, res, shap);
    renderSummary(res, shap, key, x);
    scheduleCounterfactuals(x, key, res);
    syncState();
    return true;
  }

  function renderResult(res, key) {
    var model = state.modelsJson.models[key];
    $('#resultModelName').textContent = t('engine.resultLive', { name: model.name });
    $('#cropEmoji').textContent = C.cropIcon(res.label);
    $('#cropNameFa').textContent = C.cropName(res.label);
    $('#cropNameEn').textContent = res.label + ' — ' + (C.cropNote(res.label).split(/[؛;]/)[0] || '');
    $('#cropNote').textContent = C.cropNote(res.label);
    var conf = res.confidence;
    $('#confValue').textContent = pct(conf, 1);
    var circumference = 2 * Math.PI * 50;
    var ring = $('#ringFg');
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = String(circumference * (1 - Math.max(0, Math.min(1, conf))));
    ring.style.stroke = conf < 0.5 ? '#f59e0b' : (conf < 0.75 ? '#34d399' : '#10b981');
    $('#xaiBadge').textContent = t('engine.reasoningBadge') + ' · ' + model.name;

    var top = res.probabilities.map(function (p, i) { return { label: state.meta.labels[i], p: p }; })
      .sort(function (a, b) { return b.p - a.p; }).slice(0, 5);
    var maxP = top[0].p || 1;
    $('#topList').innerHTML = top.map(function (tp, i) {
      return '<div class="top-row' + (i > 0 ? ' alt' : '') + '">' +
        '<span class="name">' + C.cropIcon(tp.label) + ' ' + esc(C.cropName(tp.label)) + (i === 0 ? ' <span class="pill pill-mint pill-sm">' + esc(t('engine.recommended')) + '</span>' : '') + '</span>' +
        '<span class="top-bar"><i style="width:' + Math.max(2, (tp.p / maxP) * 100).toFixed(1) + '%"></i></span>' +
        '<span class="pct">' + pct(tp.p, 1) + '</span></div>';
    }).join('');
  }

  function renderVoteStrip(x, key, res) {
    var panel = $('#votePanel');
    if (!panel) return;
    if (key !== 'ensemble') { panel.hidden = true; return; }
    panel.hidden = false;
    var html = ENGINE_MODELS.map(function (k) {
      var p = window.AgroEngine.predict(k, x);
      var agree = p.label === res.label;
      return '<button type="button" class="vote-card ' + (agree ? 'agree' : 'disagree') + '" data-model="' + k + '" title="' +
        esc(modelName(k) + ' → ' + C.cropName(p.label) + ' (' + pct(p.confidence, 1) + ')') + '">' +
        '<span class="v-model">' + esc(modelName(k)) + '<span class="v-flag">' + esc(t(agree ? 'engine.voteAgree' : 'engine.voteDisagree')) + '</span></span>' +
        '<span class="v-crop">' + C.cropIcon(p.label) + ' ' + esc(C.cropName(p.label)) + '</span>' +
        '<span class="v-conf">' + pct(p.confidence, 1) + '</span></button>';
    }).join('');
    $('#voteGrid').innerHTML = html;
    $$('#voteGrid .vote-card').forEach(function (btn) {
      btn.addEventListener('click', function () { selectModel(btn.dataset.model, { run: true }); });
    });
  }

  function renderShapChart(shap, key, classIdx, baselineName) {
    var cropLabel = state.meta.labels[classIdx];
    var vals = shap.values;
    var labels = FEATURES.map(function (f) { return C.featureLabel(f.key) + ' (' + f.symbol + ')'; });
    var cfg;
    if (state.xai.view === 'waterfall') {
      var order = vals.map(function (v, i) { return { v: v, i: i }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var labelsW = [t('engine.baseWord')].concat(order.map(function (o) { return labels[o.i]; })).concat([t('engine.outputWord')]);
      var bars = [[0, shap.baseValue]];
      var tips = [t('engine.baseWord') + ': ' + pct(shap.baseValue, 1)];
      var cum = shap.baseValue;
      order.forEach(function (o) {
        var end = cum + o.v;
        bars.push([Math.min(cum, end), Math.max(cum, end)]);
        tips.push(labels[o.i] + ': ' + (o.v >= 0 ? '+' : '') + (o.v * 100).toFixed(2) + ' ' + t('engine.shapUnit'));
        cum = end;
      });
      bars.push([0, shap.outputValue]);
      tips.push(t('engine.outputWord') + ': ' + pct(shap.outputValue, 1));
      var bcols = ['rgba(148,163,184,0.55)']
        .concat(order.map(function (o) { return o.v >= 0 ? 'rgba(16,185,129,0.88)' : 'rgba(248,113,113,0.85)'; }))
        .concat(['rgba(52,211,153,0.95)']);
      cfg = {
        type: 'bar',
        data: { labels: labelsW, datasets: [{ label: 'SHAP', data: bars, backgroundColor: bcols, borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderRadius: 4 }] },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + tips[ctx.dataIndex]; } } } },
          scales: { x: { min: 0, max: 1, ticks: { callback: function (v) { return (v * 100).toFixed(0) + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, y: { grid: { display: false }, ticks: { color: '#dbe7f5', font: { size: 11 } } } }
        }
      };
    } else {
      var colors = vals.map(function (v) { return v >= 0 ? 'rgba(16,185,129,0.88)' : 'rgba(248,113,113,0.85)'; });
      var borders = vals.map(function (v) { return v >= 0 ? '#6ee7b7' : '#fca5a5'; });
      var labelsFmt = vals.map(function (v) { return (v >= 0 ? '+' : '') + (v * 100).toFixed(2) + ' ' + t('engine.shapUnit'); });
      cfg = {
        type: 'bar',
        data: { labels: labels, datasets: [{ label: 'SHAP', data: vals, backgroundColor: colors, borderColor: borders, borderWidth: 1, borderRadius: 6 }] },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + labelsFmt[ctx.dataIndex]; } } } },
          scales: { x: { suggestedMin: -0.1, suggestedMax: 0.1, ticks: { callback: function (v) { return (v * 100).toFixed(1) + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, y: { grid: { display: false }, ticks: { color: '#dbe7f5' } } }
        }
      };
    }
    renderChart('shap', 'shapChart', cfg);
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    $('#shapNote').textContent = t('engine.shapNote', {
      crop: C.cropName(cropLabel), cropEn: cropLabel,
      baseline: baselineName === 'crop' ? t('engine.baselineCropLabel') : t('engine.baselineLabel'),
      base: pct(shap.baseValue, 1), out: pct(shap.outputValue, 1), sum: (sum * 100).toFixed(2)
    });
  }

  function renderImportanceChart(key) {
    var imp = state.modelsJson.models[key].importance;
    var labels = FEATURES.map(function (f) { return C.featureLabel(f.key) + ' (' + f.symbol + ')'; });
    var maxImp = Math.max.apply(null, imp) || 1;
    var colors = imp.map(function (v) { return 'rgba(16,185,129,' + (0.35 + 0.55 * (v / maxImp)).toFixed(2) + ')'; });
    upsertChart('importance', 'importanceChart', {
      type: 'bar',
      data: { labels: labels, datasets: [{ label: 'Importance', data: imp, backgroundColor: colors, borderColor: 'rgba(110,231,183,0.7)', borderWidth: 1, borderRadius: 7, maxBarThickness: 46 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + t('engine.importanceTip', { v: (ctx.parsed.y * 100).toFixed(2) }); } } } },
        scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return (v * 100).toFixed(1) + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { grid: { display: false } } }
      }
    });
  }

  function renderReasoning(res, shap, key, x, classIdx, baselineName) {
    var model = state.modelsJson.models[key];
    var crop = res.label;
    var explainedLabel = state.meta.labels[classIdx];
    var R = function (sub, vars) { return t('engine.reasoning.' + sub, vars); };
    var vals = FEATURE_KEYS.map(function (k, i) { return { key: k, v: shap.values[i], x: x[i] }; });
    var sorted = vals.slice().sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
    var pos = vals.filter(function (d) { return d.v > 0.0005; }).sort(function (a, b) { return b.v - a.v; });
    var neg = vals.filter(function (d) { return d.v < -0.0005; }).sort(function (a, b) { return a.v - b.v; });
    var pp = function (v) { return (v >= 0 ? '+' : '') + (v * 100).toFixed(1); };
    var explainedNote = explainedLabel === crop ? '' : '<p class="muted small">' + esc(R('explainedOther', { crop: C.cropName(explainedLabel) })) + '</p>';

    var html = '';
    html += '<p>' + R('intro', { model: esc(model.name), icon: C.cropIcon(crop), crop: esc(C.cropName(crop)), cropEn: esc(crop), conf: pct(res.confidence, 1), note: esc(C.cropNote(crop)) }) + '</p>' + explainedNote;
    if (pos.length) {
      html += '<p>' + R('posLine', { list: pos.slice(0, 3).map(function (d) { return '<span class="hl-pos">' + esc(C.featureLabel(d.key)) + ' (' + pp(d.v) + ' ' + t('engine.shapUnit') + ')</span>'; }).join(S.sep()) }) + '</p>';
    }
    if (neg.length) {
      html += '<p>' + R('negLine', { list: neg.slice(0, 3).map(function (d) { return '<span class="hl-neg">' + esc(C.featureLabel(d.key)) + ' (' + pp(d.v) + ' ' + t('engine.shapUnit') + ')</span>'; }).join(S.sep()) }) + '</p>';
    } else {
      html += '<p>' + esc(R('noNeg')) + '</p>';
    }
    html += '<p><strong>' + esc(R('analysisTitle')) + '</strong></p><ol>';
    sorted.slice(0, 4).forEach(function (d) {
      var cst = state.meta.crop_stats[explainedLabel] || state.meta.crop_stats[crop];
      var mean = cst.means[d.key];
      var min = cst.min[d.key], max = cst.max[d.key];
      var status;
      var unit = C.featureUnit(d.key);
      if (d.x >= min && d.x <= max) status = R('statusIn');
      else if (d.x > max) status = R('statusHigh', { max: fmt(max, 1) });
      else status = R('statusLow', { min: fmt(min, 1) });
      html += '<li>' + R('fieldItem', {
        feature: esc(C.featureLabel(d.key)), sym: C.featureByKey(d.key).symbol, value: fmt(d.x, 2), unit: unit === 'ratio' ? '' : esc(unit),
        crop: esc(C.cropName(explainedLabel)), mean: fmt(mean, 1), status: status,
        cls: d.v >= 0 ? 'hl-pos' : 'hl-neg', pp: pp(d.v), role: esc(featureRole(d.key))
      }) + '</li>';
    });
    html += '</ol>';
    var alts = res.top.slice(1, 4);
    if (alts.length) {
      html += '<p>' + R('alternatives', { list: alts.map(function (a) { return esc(C.cropName(a.label)) + ' (' + pct(a.probability, 1) + ')'; }).join(S.sep()) }) + '</p>';
    }
    html += '<p class="muted small">' + R('method', {
      baseline: baselineName === 'crop' ? t('engine.baselineCropLabel') : t('engine.baselineLabel'),
      base: pct(shap.baseValue, 1), out: pct(shap.outputValue, 1), crop: esc(C.cropName(explainedLabel))
    }) + '</p>';
    $('#reasoning').innerHTML = html;
  }

  function featureRole(k) {
    var rolesFa = {
      N: 'نیتروژن، محرک رشد رویشی و برگ‌سازی', P: 'فسفر، محرک ریشه‌زایی و تشکیل میوه', K: 'پتاسیم، عامل کیفیت میوه و مقاومت به تنش',
      temperature: 'دما، تعیین‌کننده سرعت رشد و گل‌دهی', humidity: 'رطوبت نسبی، مؤثر بر تعرق و نیاز آبی',
      ph: 'اسیدیته خاک، تعیین‌کننده قابلیت جذب عناصر', rainfall: 'بارش، تأمین‌کننده آب دوره کشت'
    };
    var rolesEn = {
      N: 'nitrogen drives vegetative growth and leafing', P: 'phosphorus drives rooting and fruit set', K: 'potassium drives fruit quality and stress tolerance',
      temperature: 'temperature sets growth speed and flowering', humidity: 'relative humidity affects transpiration and water need',
      ph: 'soil pH controls nutrient availability', rainfall: 'rainfall supplies water for the growing season'
    };
    return I.isFa() ? rolesFa[k] : rolesEn[k];
  }

  function renderSensitivity(x, key, res, shap) {
    var picks = FEATURE_KEYS.map(function (k, i) { return { k: k, i: i, v: shap.values[i] }; })
      .sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).slice(0, 3);
    var palette = ['#10b981', '#60a5fa', '#f59e0b'];
    var datasets = [], rules = [];
    var cropFa = C.cropName(res.label);
    picks.forEach(function (pick, idx) {
      var b = state.bounds[pick.k];
      var unit = C.featureUnit(pick.k);
      var steps = 15, pts = [], prev = null, jump = null;
      for (var s = 0; s < steps; s++) {
        var val = b.min + (b.max - b.min) * s / (steps - 1);
        var z = x.slice();
        z[pick.i] = Math.round(val * 100) / 100;
        var p = window.AgroEngine.proba(key, z)[res.index];
        pts.push({ x: Math.round(val * 100) / 100, y: p });
        if (prev) {
          var d = p - prev.p;
          if (!jump || Math.abs(d) > Math.abs(jump.d)) jump = { d: d, from: prev.v, to: z[pick.i], p1: prev.p, p2: p };
        }
        prev = { v: z[pick.i], p: p };
      }
      datasets.push({ label: C.featureLabel(pick.k) + ' (' + C.featureByKey(pick.k).symbol + ')', data: pts, borderColor: palette[idx], backgroundColor: palette[idx] + '22', tension: 0.3, borderWidth: 2, pointRadius: 2, pointHoverRadius: 5 });
      if (jump && Math.abs(jump.d) >= 0.02) {
        rules.push(t('engine.sensRule', {
          feature: C.featureLabel(pick.k), from: fmt(jump.from, 1), to: fmt(jump.to, 1),
          unit: unit === 'ratio' || unit === 'pH' ? '' : unit,
          crop: cropFa, p1: pct(jump.p1, 1), p2: pct(jump.p2, 1),
          dir: t(jump.d > 0 ? 'engine.sensDirUp' : 'engine.sensDirDown'), delta: (Math.abs(jump.d) * 100).toFixed(1)
        }));
      }
    });
    upsertChart('sensitivity', 'sensitivityChart', {
      type: 'line',
      data: { datasets: datasets },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'nearest', intersect: false },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, padding: 14, font: { size: 11, family: chartFont() } } },
          tooltip: { callbacks: { label: function (ctx) { return ' ' + t('engine.sensTooltip', { feature: ctx.dataset.label, x: ctx.parsed.x, p: pct(ctx.parsed.y, 1) }); } } }
        },
        scales: {
          x: { type: 'linear', title: { display: true, text: t('engine.sensX'), color: '#8fa3bf', font: { size: 11 } }, grid: { color: 'rgba(148,163,184,0.08)' } },
          y: { min: 0, max: 1, ticks: { callback: function (v) { return (v * 100).toFixed(0) + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }
        }
      }
    });
    var list = $('#sensitivityRules');
    if (list) {
      list.innerHTML = rules.length
        ? rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('')
        : '<li class="empty">' + esc(t('engine.sensEmpty', { crop: cropFa })) + '</li>';
    }
    if (state.lastResult) state.lastResult.sensitivityRules = rules;
  }

  // ---------------- counterfactual (Web Worker when available, sync fallback)
  var cfWorker = null;
  var cfPending = {};
  var cfSeq = 0;

  function getCfWorker() {
    if (cfWorker) return cfWorker;
    if (typeof Worker === 'undefined') return null;
    try {
      cfWorker = new Worker('js/cf-worker.js');
      cfWorker.onmessage = function (e) {
        var msg = e.data || {};
        var pending = cfPending[msg.id];
        if (!pending) return;
        delete cfPending[msg.id];
        if (msg.error) pending.reject(new Error(msg.error)); else pending.resolve(msg.cf || []);
      };
      cfWorker.onerror = function () {
        Object.keys(cfPending).forEach(function (id) { cfPending[id].reject(new Error('worker error')); delete cfPending[id]; });
        cfWorker = null;
      };
    } catch (e) {
      cfWorker = null;
    }
    return cfWorker;
  }

  function computeCounterfactualsAsync(key, x) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var finish = function (cf) { if (!settled) { settled = true; resolve(cf); } };
      var syncFallback = function () {
        try { finish(window.AgroEngine.counterfactuals(key, x)); } catch (e) { finish([]); }
      };
      var worker = getCfWorker();
      if (!worker) { syncFallback(); return; }
      var id = ++cfSeq;
      // If the worker has not answered in time (slow device / stalled worker), fall back to the main thread.
      var timer = setTimeout(function () {
        if (settled) return;
        delete cfPending[id];
        syncFallback();
      }, 1500);
      cfPending[id] = {
        resolve: function (cf) { clearTimeout(timer); finish(cf); },
        reject: function () { clearTimeout(timer); syncFallback(); }
      };
      worker.postMessage({ id: id, key: key, x: x });
    });
  }

  function scheduleCounterfactuals(x, key, res) {
    var list = $('#counterfactualList');
    if (!list) return;
    var token = ++state.cfToken;
    var cacheKey = key + '|' + x.map(function (v) { return Math.round(v * 100) / 100; }).join(',');
    list.innerHTML = '<div class="cf-loading">' + esc(t('engine.cfLoading')) + '</div>';
    var finish = function (cf) {
      if (token !== state.cfToken) return;
      if (state.lastResult) state.lastResult.counterfactuals = cf;
      renderCounterfactuals(cf, res, key);
    };
    if (state.cfCache[cacheKey]) { setTimeout(function () { finish(state.cfCache[cacheKey]); }, 0); return; }
    computeCounterfactualsAsync(key, x).then(function (cf) {
      state.cfCache[cacheKey] = cf;
      finish(cf);
    }).catch(function (err) {
      console.error(err);
      finish([]);
    });
  }

  function renderCounterfactuals(cf, res, key) {
    var list = $('#counterfactualList');
    if (!list) return;
    if (!cf || !cf.length) {
      list.innerHTML = '<div class="cf-empty">' + esc(t('engine.cfNone', { crop: C.cropName(res.label) })) + '</div>';
      updateSummaryAlternatives([], res);
      return;
    }
    var html = '';
    cf.forEach(function (c) {
      var changes = c.changes.map(function (h) {
        var up = h.delta > 0;
        var dec = h.feature === 'ph' ? 2 : 1;
        return '<span class="cf-change ' + (up ? 'up' : 'down') + '">' + esc(C.featureLabel(h.feature)) + ' (' + C.featureByKey(h.feature).symbol + '): <b>' +
          fmt(h.from, dec) + ' ← ' + fmt(h.to, dec) + '</b> ' + (up ? '▲' : '▼') + ' ' + fmt(Math.abs(h.delta), dec) + '</span>';
      }).join('');
      var sentence = c.changes.map(function (h) {
        var f = C.featureByKey(h.feature);
        var unit = C.featureUnit(h.feature);
        return t('engine.cfSentencePart', {
          feature: C.featureLabel(h.feature), from: fmt(h.from, h.feature === 'ph' ? 2 : 1), to: fmt(h.to, h.feature === 'ph' ? 2 : 1),
          unit: unit === 'ratio' || unit === 'pH' ? '' : ' ' + unit,
          dir: t(h.delta > 0 ? 'engine.cfIncrease' : 'engine.cfDecrease')
        });
      }).join(I.isFa() ? ' و ' : ' and ');
      var changedSet = {};
      c.changes.forEach(function (h) { changedSet[h.feature] = 1; });
      var unchanged = FEATURE_KEYS.filter(function (k) { return !changedSet[k]; }).map(function (k) { return C.featureByKey(k).symbol; }).join(I.isFa() ? '، ' : ', ');
      html += '<div class="cf-card">' +
        '<div class="cf-top"><span class="cf-crop">' + C.cropIcon(c.label) + ' ' + esc(C.cropName(c.label)) + ' <span class="cf-en">(' + esc(c.label) + ')</span></span>' +
        '<span class="cf-conf">' + esc(t('engine.cfConfidenceAfter', { p: pct(c.probability, 1) })) + '</span></div>' +
        '<div class="cf-changes">' + changes + '</div>' +
        '<p class="cf-sentence">' + t('engine.cfSentence', { crop: esc(C.cropName(c.label)), current: esc(C.cropName(res.label)), sentence: esc(sentence), unchanged: esc(unchanged) }) + '</p></div>';
    });
    list.innerHTML = html;
    updateSummaryAlternatives(cf, res);
  }

  // ---------------- farmer summary
  function confWord(c) {
    var words = t('engine.summaryConfWord');
    if (c >= 0.85) return words[3];
    if (c >= 0.7) return words[2];
    if (c >= 0.5) return words[1];
    return words[0];
  }

  function renderSummary(res, shap, key, x) {
    var content = $('#summaryContent');
    if (!content) return;
    var emptyEl = $('#summaryEmpty'); if (emptyEl) emptyEl.hidden = true;
    content.hidden = false;
    var model = state.modelsJson.models[key];
    var crop = res.label;
    var cropFa = C.cropName(crop);
    var cst = state.meta.crop_stats[crop];
    var vals = FEATURE_KEYS.map(function (k, i) { return { key: k, v: shap.values[i], x: x[i] }; });
    var pos = vals.filter(function (d) { return d.v > 0.0005; }).sort(function (a, b) { return b.v - a.v; });
    var neg = vals.filter(function (d) { return d.v < -0.0005; }).sort(function (a, b) { return a.v - b.v; });
    var out = [];
    FEATURE_KEYS.forEach(function (k, i) {
      var v = x[i];
      if (v < cst.min[k]) out.push({ key: k, dir: 'low', val: v, min: cst.min[k], max: cst.max[k] });
      else if (v > cst.max[k]) out.push({ key: k, dir: 'high', val: v, min: cst.min[k], max: cst.max[k] });
    });

    var html = '<div class="summary-hero">' +
      '<div class="summary-crop-icon">' + C.cropIcon(crop) + '</div>' +
      '<div class="summary-headline"><span class="summary-kicker">' + esc(t('engine.summaryFinalKicker')) + '</span>' +
      '<h3>' + esc(t('engine.summaryFinalCrop', { crop: cropFa })) + ' <span class="summary-en">(' + esc(crop) + ')</span></h3>' +
      '<p>' + t('engine.summaryComputedWith', { model: esc(model.name), conf: pct(res.confidence, 1), word: confWord(res.confidence) }) + '</p></div>' +
      '<div class="summary-meter"><div class="meter-track"><i style="width:' + (res.confidence * 100).toFixed(1) + '%"></i></div>' +
      '<div class="meter-labels"><span>0%</span><span>' + esc(t('engine.summaryMeter')) + '</span><span>100%</span></div></div>' +
      '<button class="btn btn-glass btn-sm summary-print" type="button" onclick="window.print()">' + esc(t('engine.summaryPrint')) + '</button>' +
      '</div>';

    html += '<div class="summary-grid">';
    html += '<div class="summary-block"><h4>' + esc(t('engine.summaryWhy')) + '</h4>';
    if (pos.length) html += '<p>' + t('engine.summaryWhyPos', { crop: esc(cropFa), list: pos.slice(0, 3).map(function (d) { return '<strong>' + esc(C.featureLabel(d.key)) + '</strong>'; }).join(', ') }) + '</p>';
    if (neg.length) html += '<p>' + t('engine.summaryWhyNeg', { list: neg.slice(0, 3).map(function (d) { return '<strong>' + esc(C.featureLabel(d.key)) + '</strong>'; }).join(', ') }) + '</p>';
    if (!pos.length && !neg.length) html += '<p>' + esc(t('engine.summaryWhyNeutral')) + '</p>';
    html += '</div>';

    html += '<div class="summary-block"><h4>' + esc(t('engine.summaryLand', { crop: cropFa })) + '</h4>';
    if (!out.length) html += '<p>' + esc(t('engine.summaryLandGood')) + '</p>';
    else {
      html += '<ul class="summary-field-list">';
      out.forEach(function (o) {
        var f = C.featureByKey(o.key);
        var unit = C.featureUnit(o.key);
        html += '<li>' + t('engine.summaryLandBad', {
          feature: esc(C.featureLabel(o.key)), sym: f.symbol, value: fmt(o.val, 2), unit: unit === 'ratio' || unit === 'pH' ? '' : ' ' + unit,
          dir: t(o.dir === 'low' ? 'engine.summaryLow' : 'engine.summaryHigh'), crop: esc(cropFa),
          min: fmt(o.min, 1), max: fmt(o.max, 1), advice: esc(t('engine.advice.' + o.key))
        }) + '</li>';
      });
      html += '</ul>';
    }
    html += '</div>';

    html += '<div class="summary-block"><h4>' + esc(t('engine.summaryAlternatives')) + '</h4><div id="summaryAlternatives"><p class="muted small">' + esc(t('engine.summaryAltComputing')) + '</p></div></div>';

    html += '<div class="summary-block"><h4>' + esc(t('engine.summaryNext')) + '</h4><ol class="summary-todo">' +
      t('engine.summaryNextItems').map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ol></div>';
    html += '</div>';
    html += '<p class="muted small summary-foot">' + esc(t('engine.summaryFoot', { model: model.name })) + '</p>';
    content.innerHTML = html;
  }

  function updateSummaryAlternatives(cf, res) {
    var host = $('#summaryAlternatives');
    if (!host) return;
    if (!cf || !cf.length) {
      host.innerHTML = '<p class="muted small">' + esc(t('engine.summaryAltNone', { crop: C.cropName(res.label) })) + '</p>';
      return;
    }
    var items = cf.map(function (c) {
      var changes = c.changes.map(function (h) {
        var unit = C.featureUnit(h.feature);
        return C.featureLabel(h.feature) + ' → ' + fmt(h.to, h.feature === 'ph' ? 2 : 1) + (unit === 'ratio' || unit === 'pH' ? '' : ' ' + unit);
      }).join(I.isFa() ? '، ' : ', ');
      return '<li><span class="sa-crop">' + C.cropIcon(c.label) + ' <strong>' + esc(C.cropName(c.label)) + '</strong> <small>(' + pct(c.probability, 0) + ')</small></span>' +
        '<small>' + esc(t('engine.summaryAltList', { changes: changes })) + '</small></li>';
    }).join('');
    host.innerHTML = '<ul class="summary-alt-list">' + items + '</ul><p class="muted small">' + esc(t('engine.summaryAltFoot')) + '</p>';
  }

  // ---------------- export & share
  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvRows(rows) { return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'); }

  function exportCsv() {
    var lr = state.lastResult;
    if (!lr) return;
    var res = lr.res, shap = lr.shap, key = lr.key;
    var model = state.modelsJson.models[key];
    var rows = [];
    rows.push(['AgroXAI — Explainable Crop Recommendation Analysis Export']);
    rows.push(['generated_at', lr.time.toISOString()]);
    rows.push(['paper', 'arXiv:2412.16196 (AgroXAI, IEEE BigData 2024)']);
    rows.push(['selected_model', model.name]);
    rows.push(['recommended_crop', res.label]);
    rows.push(['recommended_crop_local', C.cropName(res.label)]);
    rows.push(['confidence', (res.confidence * 100).toFixed(2) + '%']);
    rows.push([]);
    rows.push(['INPUT FEATURES']);
    rows.push(['feature', 'value', 'unit']);
    FEATURE_KEYS.forEach(function (k, i) { rows.push([k, lr.x[i], C.featureUnit(k)]); });
    rows.push([]);
    rows.push(['MODEL OUTPUTS (all trained models)']);
    rows.push(['model', 'recommended_crop', 'confidence_pct']);
    ORDER.forEach(function (k) {
      var r = window.AgroEngine.predict(k, lr.x);
      rows.push([state.modelsJson.models[k].name, r.label, (r.confidence * 100).toFixed(2)]);
    });
    rows.push([]);
    rows.push(['TOP PROBABILITIES ("' + model.name + '")']);
    rows.push(['rank', 'crop', 'probability_pct']);
    res.probabilities.map(function (p, i) { return { label: state.meta.labels[i], p: p }; })
      .sort(function (a, b) { return b.p - a.p; })
      .forEach(function (tp, i) { rows.push([i + 1, tp.label, (tp.p * 100).toFixed(3)]); });
    rows.push([]);
    var explainedLabel = state.meta.labels[lr.classIdx];
    rows.push(['SHAP FEATURE ATTRIBUTION ("' + model.name + '", class=' + explainedLabel + ', baseline=' + (lr.baselineName === 'crop' ? 'crop mean' : 'dataset mean') + ')']);
    rows.push(['rank', 'feature', 'input_value', 'shap_prob', 'shap_pp', 'direction']);
    FEATURE_KEYS.map(function (k, i) { return { k: k, v: shap.values[i] }; })
      .sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); })
      .forEach(function (d, i) {
        rows.push([i + 1, d.k, state.inputs[d.k], d.v.toFixed(6), (d.v * 100).toFixed(3), d.v >= 0 ? 'increases' : 'decreases']);
      });
    rows.push(['base_value', shap.baseValue.toFixed(6)]);
    rows.push(['output_value', shap.outputValue.toFixed(6)]);
    rows.push([]);
    rows.push(['LOCAL SENSITIVITY RULES']);
    (lr.sensitivityRules || []).forEach(function (r) { rows.push([r]); });
    rows.push([]);
    rows.push(['COUNTERFACTUAL ALTERNATIVES (max 3 changes)']);
    rows.push(['alternative_crop', 'confidence_pct', 'changes']);
    var cfList = lr.counterfactuals;
    if (!cfList) rows.push(['(still computing)']);
    else if (!cfList.length) rows.push(['(none reachable)']);
    else cfList.forEach(function (c) {
      rows.push([c.label, (c.probability * 100).toFixed(2), c.changes.map(function (h) { return h.feature + ': ' + Number(h.from).toFixed(2) + ' -> ' + Number(h.to).toFixed(2); }).join(' | ')]);
    });
    rows.push([]);
    rows.push(['GLOBAL FEATURE IMPORTANCE']);
    rows.push(['feature', 'importance']);
    FEATURE_KEYS.forEach(function (k, i) { rows.push([k, model.importance[i]]); });
    rows.push([]);
    rows.push(['BENCHMARK METRICS (test set 440 samples)']);
    rows.push(['model', 'accuracy_pct', 'precision_pct', 'recall_pct', 'f1_pct']);
    ORDER.forEach(function (k) {
      var m = state.modelsJson.models[k].metrics;
      rows.push([modelName(k), (m.accuracy * 100).toFixed(2), (m.precision * 100).toFixed(2), (m.recall * 100).toFixed(2), (m.f1 * 100).toFixed(2)]);
    });
    var csv = '\uFEFF' + csvRows(rows);
    var ts = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
    S.downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'AgroXAI_analysis_' + key + '_' + res.label + '_' + ts + '.csv');
    toast(t('engine.toasts.csvDone'));
  }

  function exportJson() {
    var lr = state.lastResult;
    if (!lr) return;
    var payload = {
      generated_at: new Date().toISOString(),
      paper: 'arXiv:2412.16196 (AgroXAI, IEEE BigData 2024)',
      selected_model: modelName(lr.key),
      inputs: lr.x.reduce(function (o, v, i) { o[FEATURE_KEYS[i]] = v; return o; }, {}),
      prediction: { crop: lr.res.label, crop_name: C.cropName(lr.res.label), confidence: lr.res.confidence, top5: lr.res.top },
      shap: {
        class: state.meta.labels[lr.classIdx], baseline: lr.baselineName,
        base_value: lr.shap.baseValue, output_value: lr.shap.outputValue,
        values: FEATURE_KEYS.reduce(function (o, k, i) { o[k] = lr.shap.values[i]; return o; }, {})
      },
      counterfactuals: (lr.counterfactuals || []).map(function (c) {
        return { crop: c.label, probability: c.probability, changes: c.changes.map(function (h) { return { feature: h.feature, from: h.from, to: h.to }; }) };
      }),
      model_predictions: ORDER.reduce(function (o, k) {
        var p = window.AgroEngine.predict(k, lr.x);
        o[k] = { crop: p.label, confidence: p.confidence };
        return o;
      }, {}),
      benchmarks: ORDER.reduce(function (o, k) { o[k] = state.modelsJson.models[k].metrics; return o; }, {})
    };
    var ts = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
    S.downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'AgroXAI_analysis_' + lr.key + '_' + lr.res.label + '_' + ts + '.json');
    toast(t('engine.toasts.jsonDone'));
  }

  function copySummary() {
    var lr = state.lastResult;
    if (!lr) return;
    var res = lr.res, shap = lr.shap, key = lr.key;
    var factors = FEATURE_KEYS.map(function (k, i) { return { k: k, v: shap.values[i] }; })
      .sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).slice(0, 3);
    var text = 'AgroXAI — ' + modelName(key) + '\n' +
      FEATURE_KEYS.map(function (k) { return k + '=' + lr.x[FEATURE_KEYS.indexOf(k)]; }).join(', ') + '\n' +
      C.cropName(res.label) + ' (' + res.label + ') — ' + pct(res.confidence, 1) + '\n' +
      factors.map(function (d) { return C.featureLabel(d.k) + ' (' + (d.v >= 0 ? '+' : '') + (d.v * 100).toFixed(1) + ' pp)'; }).join(', ');
    S.copyText(text, function () { toast(t('engine.toasts.summaryCopied')); });
  }

  function copyShareLink() {
    syncState();
    S.copyText(location.href, function () { toast(t('engine.toasts.linkCopied')); });
  }

  function bindEngineEvents() {
    var runBtn = $('#runBtn');
    if (runBtn) runBtn.addEventListener('click', function () {
      var missing = missingFields();
      if (missing.length) {
        toast(t('engine.toasts.missing', { n: missing.length, list: missing.map(function (k) { return C.featureLabel(k); }).join(S.sep()) }));
        var first = document.getElementById('num-' + missing[0]);
        if (first) first.focus();
        return;
      }
      runAnalysis();
      toast(t('engine.toasts.analyzed', { model: modelName(state.selectedModel) }));
    });
    var resetBtn = $('#resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', clearInputs);
    var btn;
    if ((btn = $('#exportCsvBtn'))) btn.addEventListener('click', exportCsv);
    if ((btn = $('#exportJsonBtn'))) btn.addEventListener('click', exportJson);
    if ((btn = $('#copySummaryBtn'))) btn.addEventListener('click', copySummary);
    if ((btn = $('#copyLinkBtn'))) btn.addEventListener('click', copyShareLink);
  }

  // ════════════════════════════════════════════════════════════════════
  // CITIES PAGE
  // ════════════════════════════════════════════════════════════════════
  function initCities() {
    var host = $('#cityCards');
    var activeCity = null;
    var activeCfToken = 0;

    if (host) {
      host.innerHTML = C.CITIES.map(function (city) {
        return '<button type="button" class="glass city-card" data-city="' + city.id + '" style="--accent:' + city.accent + '">' +
          '<div class="city-card-top"><span class="city-icon">' + city.icon + '</span>' +
          '<div class="city-name"><h4>' + esc(C.cityField(city, 'name')) + '</h4>' +
          '<span>' + esc(I.isFa() ? city.provinceFa : city.provinceEn) + '</span></div>' +
          '<span class="preset-climate">' + esc(C.cityField(city, 'climate')) + '</span></div>' +
          '<p class="city-desc">' + esc(I.isFa() ? city.descFa : city.descEn) + '</p>' +
          '<div class="city-values">' + FEATURE_KEYS.map(function (k) { return '<span>' + C.featureByKey(k).symbol + ' <b>' + fmt(city.values[k], 1) + '</b></span>'; }).join('') + '</div>' +
          '<span class="city-hint">' + esc(t('cities.clickHint')) + ' ←</span></button>';
      }).join('');
      $$('.city-card', host).forEach(function (card) {
        card.addEventListener('click', function () { selectCity(card.dataset.city); });
      });
    }

    function cityName(city) { return C.cityField(city, 'name'); }

    function selectCity(id) {
      activeCity = C.CITIES.find(function (c) { return c.id === id; });
      if (!activeCity) return;
      $$('.city-card', host).forEach(function (c) { c.classList.toggle('active', c.dataset.city === id); });
      renderCityAnalysis(activeCity);
    }

    function renderCityAnalysis(city) {
      var panel = $('#cityAnalysis');
      if (!panel) return;
      var vec = FEATURE_KEYS.map(function (k) { return city.values[k]; });
      var res = window.AgroEngine.predict('ensemble', vec);
      var shap = window.AgroEngine.shapValues('ensemble', vec, res.index);
      var cropName = C.cropName(res.label);
      var hrefParams = new URLSearchParams();
      FEATURE_KEYS.forEach(function (k) { hrefParams.set(k, city.values[k]); });
      hrefParams.set('model', 'ensemble');

      var topHtml = res.top.slice(0, 3).map(function (tp, i) {
        return '<div class="top-row' + (i > 0 ? ' alt' : '') + '"><span class="name">' + C.cropIcon(tp.label) + ' ' + esc(C.cropName(tp.label)) + '</span>' +
          '<span class="top-bar"><i style="width:' + Math.max(3, (tp.probability / res.top[0].probability) * 100).toFixed(1) + '%"></i></span>' +
          '<span class="pct">' + pct(tp.probability, 1) + '</span></div>';
      }).join('');

      var factorVals = FEATURE_KEYS.map(function (k, i) { return { k: k, v: shap.values[i] }; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).slice(0, 3);
      var factorsHtml = factorVals.map(function (d) {
        return '<li><strong>' + esc(C.featureLabel(d.k)) + '</strong> <span class="' + (d.v >= 0 ? 'hl-pos' : 'hl-neg') + '">' + (d.v >= 0 ? '+' : '') + (d.v * 100).toFixed(1) + ' ' + t('engine.shapUnit') + '</span></li>';
      }).join('');

      var valsHtml = FEATURE_KEYS.map(function (k) {
        var unit = C.featureUnit(k);
        return '<div><span>' + esc(C.featureLabel(k)) + ' (' + C.featureByKey(k).symbol + ')</span><b>' + fmt(city.values[k], 2) + (unit === 'ratio' || unit === 'pH' ? '' : ' ' + esc(unit)) + '</b></div>';
      }).join('');

      panel.innerHTML =
        '<div class="city-result-head">' +
          '<div class="summary-crop-icon">' + C.cropIcon(res.label) + '</div>' +
          '<div class="summary-headline"><span class="summary-kicker">' + esc(t('cities.analysisTitle', { city: cityName(city) })) + '</span>' +
            '<h3>' + esc(cropName) + ' <span class="summary-en">(' + esc(res.label) + ')</span></h3>' +
            '<p>' + esc(t('cities.ensemblePrediction')) + ' · ' + esc(t('cities.analysisSub')) + '</p></div>' +
          '<div class="city-conf"><span>' + pct(res.confidence, 1) + '</span><small>' + esc(t('engine.confidence')) + '</small></div>' +
        '</div>' +
        '<div class="city-analysis-grid">' +
          '<div class="city-block"><h4>' + esc(t('cities.topCrops')) + '</h4><div class="top-list">' + topHtml + '</div>' +
            '<a class="btn btn-primary btn-sm city-engine-link" href="engine.html?' + hrefParams.toString() + '">' + esc(t('cities.loadInEngine')) + '</a></div>' +
          '<div class="city-block"><h4>' + esc(t('cities.whyTitle')) + '</h4><div class="chart-wrap"><canvas id="cityShapChart" role="img" aria-label="SHAP"></canvas></div><ul class="sens-rules">' + factorsHtml + '</ul></div>' +
          '<div class="city-block"><h4>' + esc(t('cities.altTitle')) + '</h4><div id="cityAlts" class="cf-list"><div class="cf-loading">' + esc(t('engine.cfLoading')) + '</div></div></div>' +
          '<div class="city-block"><h4>' + esc(t('cities.analysisTitle', { city: cityName(city) })) + '</h4><div class="city-values-list">' + valsHtml + '</div></div>' +
        '</div>';

      // SHAP chart
      var labels = FEATURE_KEYS.map(function (k) { return C.featureLabel(k) + ' (' + C.featureByKey(k).symbol + ')'; });
      renderChart('cityShap', 'cityShapChart', {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{ label: 'SHAP', data: shap.values, backgroundColor: shap.values.map(function (v) { return v >= 0 ? 'rgba(16,185,129,0.88)' : 'rgba(248,113,113,0.85)'; }), borderRadius: 6 }]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ((ctx.parsed.x >= 0 ? '+' : '') + (ctx.parsed.x * 100).toFixed(2) + ' ' + t('engine.shapUnit')); } } } },
          scales: { x: { suggestedMin: -0.1, suggestedMax: 0.1, ticks: { callback: function (v) { return (v * 100).toFixed(0) + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, y: { grid: { display: false }, ticks: { color: '#dbe7f5' } } }
        }
      });

      // counterfactuals (async, Web Worker when available)
      var token = ++activeCfToken;
      computeCounterfactualsAsync('ensemble', vec).then(function (cf) {
        if (token !== activeCfToken) return;
        var hostEl = $('#cityAlts');
        if (!hostEl) return;
        if (!cf || !cf.length) { hostEl.innerHTML = '<p class="muted small">' + esc(t('cities.altNone')) + '</p>'; return; }
        hostEl.innerHTML = cf.map(function (c) {
          var changes = c.changes.map(function (h) {
            var unit = C.featureUnit(h.feature);
            return C.featureLabel(h.feature) + ' → ' + fmt(h.to, h.feature === 'ph' ? 2 : 1) + (unit === 'ratio' || unit === 'pH' ? '' : ' ' + unit);
          }).join(I.isFa() ? '، ' : ', ');
          return '<div class="cf-card"><div class="cf-top"><span class="cf-crop">' + C.cropIcon(c.label) + ' ' + esc(C.cropName(c.label)) + '</span>' +
            '<span class="cf-conf">' + pct(c.probability, 0) + '</span></div>' +
            '<p class="cf-sentence">' + esc(t('cities.altItem', { changes: changes, crop: C.cropName(c.label), p: pct(c.probability, 0) })) + '</p></div>';
        }).join('');
      }).catch(function (err) {
        console.error(err);
        var hostEl = $('#cityAlts');
        if (hostEl && token === activeCfToken) hostEl.innerHTML = '<p class="muted small">' + esc(t('cities.altNone')) + '</p>';
      });
    }

    var cityParam = new URLSearchParams(location.search).get('city');
    if (cityParam) selectCity(cityParam);

    renderPaperResults();
  }

  function renderPaperResults() {
    var host = $('#paperResultsBody');
    if (!host) return;
    var paperModels = state.paper.paper_models;
    var liveMap = { KNN: 'knn', RF: 'rf', DT: 'dt', SVM: 'svm', LGBM: 'lgbm', MLP: 'mlp' };
    var rows = paperModels.map(function (pm) {
      var liveKey = liveMap[pm.name];
      var liveAcc = liveKey ? state.modelsJson.models[liveKey].metrics.accuracy * 100 : null;
      return '<tr><td>' + esc(pm.name) + '</td><td class="num">' + pm.accuracy.toFixed(2) + '%</td><td class="num">' + (liveAcc !== null ? liveAcc.toFixed(2) + '%' : '—') + '</td><td class="num">' + pm.f1.toFixed(2) + '%</td></tr>';
    }).join('');
    host.innerHTML = '<table class="stats-table paper-table"><thead><tr><th>' + esc(t('cities.tableModel')) + '</th><th>' + esc(t('cities.tablePaper')) + '</th><th>' + esc(t('cities.tableLive')) + '</th><th>' + esc(t('cities.tableF1')) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';

    var liveHost = $('#liveAccList');
    if (liveHost) {
      liveHost.innerHTML = ORDER.map(function (k) {
        var m = state.modelsJson.models[k];
        var val = (m.metrics.accuracy * 100).toFixed(2) + '%';
        return '<div class="live-acc-row"><span class="la-name">' + esc(m.name) + (k === 'ensemble' ? ' ★' : '') + '</span>' +
          '<span class="la-bar"><i style="width:' + ((m.metrics.accuracy - 0.9) / 0.1 * 100).toFixed(1) + '%"></i></span>' +
          '<b class="la-val">' + val + '</b></div>';
      }).join('');
    }

    renderChart('cityPaper', 'cityPaperChart', {
      type: 'bar',
      data: {
        labels: paperModels.map(function (m) { return m.name; }),
        datasets: [{
          label: t('cities.tablePaper'), data: paperModels.map(function (m) { return m.accuracy; }),
          backgroundColor: paperModels.map(function (m) { return m.name === 'RF' ? '#10b981' : 'rgba(16,185,129,0.38)'; }),
          borderColor: paperModels.map(function (m) { return m.name === 'RF' ? '#a7f3d0' : 'rgba(52,211,153,0.6)'; }),
          borderWidth: 1.5, borderRadius: 8, maxBarThickness: 46
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.parsed.y.toFixed(2) + '%'; } } } },
        scales: { y: { min: 90, max: 100, ticks: { callback: function (v) { return v + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { grid: { display: false } } }
      }
    });
  }

  // ════════════════════════════════════════════════════════════════════
  // RESEARCH PAGE
  // ════════════════════════════════════════════════════════════════════
  function initResearch() {
    // dataset features
    var dsHost = $('#datasetFeatures');
    if (dsHost) {
      dsHost.innerHTML = FEATURES.map(function (f) {
        var s = state.meta.feature_stats[f.key];
        var unit = C.featureUnit(f.key);
        return '<div class="ds-feature" title="' + esc(C.featureHint(f.key)) + '">' +
          '<span class="ds-symbol">' + esc(f.symbol) + ' · ' + esc(f.en) + '</span>' +
          '<span class="ds-fa">' + esc(C.featureLabel(f.key)) + '</span>' +
          '<span class="ds-range">' + fmt(s.min, 1) + ' – ' + fmt(s.max, 1) + (unit === 'ratio' || unit === 'pH' ? '' : ' ' + esc(unit)) + '</span></div>';
      }).join('');
    }
    // crop chips
    var chipHost = $('#cropChips');
    if (chipHost) {
      chipHost.innerHTML = state.meta.labels.map(function (key) {
        return '<span class="crop-chip" title="' + esc(C.cropName(key) + ' — ' + C.cropNote(key)) + '">' + C.cropIcon(key) + ' ' + esc(key) + '</span>';
      }).join('');
    }
    // XAI methods from paper.json
    var xaiHost = $('#xaiMethods');
    if (xaiHost) {
      var xaiFa = {
        ELI5: 'نشان می‌دهد کدام ویژگی‌ها تصمیم مدل را هدایت می‌کنند؛ مثلاً پتاسیم، فسفر و رطوبت برای پیشنهاد پاپایا.',
        SHAP: 'سهم هر ویژگی را به‌صورت بازی‌گونه (Shapley) در پیش‌بینی محاسبه می‌کند و اثر مثبت/منفی هر ورودی را نشان می‌دهد.',
        LIME: 'یک مدل جانشین ساده پیرامون یک نمونه می‌سازد و قواعدی مثل Rainfall > 121.91 را استخراج می‌کند.',
        Counterfactual: 'کمترین تغییرات در ورودی‌ها را می‌یابد که محصول دیگری را ممکن می‌کند؛ گامی مستقیم به‌سوی تنوع کشت.'
      };
      var xaiEn = {
        ELI5: 'Shows which features drive the model decision (e.g. potassium, phosphorus and humidity for a papaya suggestion).',
        SHAP: 'Computes each feature’s Shapley share of the prediction, showing positive and negative contributions.',
        LIME: 'Fits a simple surrogate around one sample and extracts rules such as Rainfall > 121.91.',
        Counterfactual: 'Finds the smallest input changes that make another crop viable — a direct step toward crop diversity.'
      };
      xaiHost.innerHTML = state.paper.xai_methods.map(function (m) {
        return '<div class="xai-chip"><strong>' + esc(m.name) + ' <small>· ' + esc(m.scope) + '</small></strong><span>' + esc((I.isFa() ? xaiFa : xaiEn)[m.name] || m.desc) + '</span></div>';
      }).join('');
    }
    // paper results chart
    var pm = state.paper.paper_models;
    renderChart('paper', 'paperChart', {
      type: 'bar',
      data: {
        labels: pm.map(function (m) { return m.name; }),
        datasets: [{ label: 'Accuracy (%)', data: pm.map(function (m) { return m.accuracy; }), backgroundColor: pm.map(function (m) { return m.name === 'RF' ? '#10b981' : 'rgba(16,185,129,0.38)'; }), borderColor: pm.map(function (m) { return m.name === 'RF' ? '#a7f3d0' : 'rgba(52,211,153,0.6)'; }), borderWidth: 1.5, borderRadius: 8, maxBarThickness: 46 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.parsed.y.toFixed(2) + '%'; } } } },
        scales: { y: { min: 90, max: 100, ticks: { callback: function (v) { return v + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { grid: { display: false } } }
      }
    });

    buildBenchmarks();
    buildTransparencyTable();
    buildCropStatsTable();
  }

  function buildBenchmarks() {
    var models = state.modelsJson.models;
    var metricKeys = ['accuracy', 'precision', 'recall', 'f1'];
    var maxBy = {};
    metricKeys.forEach(function (mk) { maxBy[mk] = Math.max.apply(null, ORDER.map(function (k) { return models[k].metrics[mk]; })); });
    var body = ORDER.map(function (key) {
      var m = models[key];
      var cells = metricKeys.map(function (mk) {
        var v = m.metrics[mk];
        var best = Math.abs(v - maxBy[mk]) < 1e-9;
        return '<td class="' + (best ? 'best' : '') + '">' + (v * 100).toFixed(2) + (best ? ' ★' : '') + '</td>';
      }).join('');
      return '<tr data-model="' + key + '" class="' + (key === 'ensemble' ? 'selected' : '') + '"><td>' + esc(m.name) + '</td>' + cells + '</tr>';
    }).join('');
    $('#benchBody').innerHTML = body;

    var names = ORDER.map(function (k) { return models[k].name; });
    var dsDefs = [
      { mk: 'accuracy', label: 'Accuracy', color: 'rgba(16,185,129,0.9)' },
      { mk: 'precision', label: 'Precision', color: 'rgba(52,211,153,0.75)' },
      { mk: 'recall', label: 'Recall', color: 'rgba(45,212,191,0.7)' },
      { mk: 'f1', label: 'F1-score', color: 'rgba(163,230,53,0.72)' }
    ];
    renderChart('bench', 'benchChart', {
      type: 'bar',
      data: { labels: names, datasets: dsDefs.map(function (d) { return { label: d.label, data: ORDER.map(function (k) { return models[k].metrics[d.mk] * 100; }), backgroundColor: d.color, borderRadius: 5, maxBarThickness: 17 }; }) },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, padding: 14, font: { size: 11 } } }, tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + ctx.parsed.y.toFixed(2) + '%'; } } } },
        scales: { y: { min: 94, max: 100.5, ticks: { callback: function (v) { return v + '%'; } }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { grid: { display: false }, ticks: { font: { size: 10.5 } } } }
      }
    });

    $$('#benchBody tr').forEach(function (tr) {
      tr.addEventListener('click', function () {
        $$('#benchBody tr').forEach(function (r) { r.classList.toggle('selected', r === tr); });
        var key = tr.dataset.model;
        $('#cmModelName').textContent = models[key].name;
        buildConfusion(key);
      });
    });
    $('#cmModelName').textContent = models.ensemble.name;
    buildConfusion('ensemble');
  }

  function buildConfusion(key) {
    var m = state.modelsJson.models[key];
    var cm = m.confusion;
    var labels = state.meta.labels;
    var n = labels.length;
    var max = 0;
    cm.forEach(function (row) { row.forEach(function (v) { if (v > max) max = v; }); });
    var grid = $('#confusionMatrix');
    grid.style.gridTemplateColumns = '64px repeat(' + n + ', 25px)';
    var html = '<div class="cm-label"></div>';
    labels.forEach(function (c) { html += '<div class="cm-label cm-label-col" title="' + esc(c) + '">' + esc(c.slice(0, 6)) + '</div>'; });
    for (var i = 0; i < n; i++) {
      html += '<div class="cm-label cm-row-label" title="' + esc(labels[i]) + '">' + esc(labels[i].slice(0, 8)) + '</div>';
      for (var j = 0; j < n; j++) {
        var v = cm[i][j];
        var tval = max ? Math.pow(v / max, 0.55) : 0;
        var bg;
        if (v === 0) bg = 'rgba(15,42,37,0.85)';
        else {
          bg = 'rgb(' + Math.round(15 + (167 - 15) * tval) + ',' + Math.round(42 + (243 - 42) * tval) + ',' + Math.round(37 + (208 - 37) * tval) + ')';
        }
        var dark = tval > 0.55;
        html += '<div class="cm-cell' + (i === j ? ' diag' : '') + '" style="background:' + bg + ';color:' + (dark ? '#022c22' : '#9fb6cf') + '" title="' + esc(labels[i] + ' → ' + labels[j] + ': ' + v) + '">' + (v > 0 ? v : '') + '</div>';
      }
    }
    grid.innerHTML = html;
  }

  function buildTransparencyTable() {
    var paperByKey = {};
    var paperMap = { 'RF': 'rf', 'DT': 'dt', 'SVM': 'svm', 'LGBM': 'lgbm', 'KNN': 'knn', 'MLP': 'mlp' };
    (state.paper.paper_models || []).forEach(function (m) { if (paperMap[m.name]) paperByKey[paperMap[m.name]] = m; });
    var rows = ORDER.map(function (key) {
      var live = state.modelsJson.models[key];
      var pm = paperByKey[key];
      return '<tr><td>' + esc(live.name) + '</td>' +
        '<td class="code-cell">' + (pm ? esc(pm.params) : (I.isFa() ? 'در مقاله استفاده نشده' : 'Not used in the paper')) + '</td>' +
        '<td class="num">' + (pm ? pm.accuracy.toFixed(2) + '%' : '—') + '</td>' +
        '<td class="code-cell">' + esc(live.config || '—') + '</td>' +
        '<td class="num">' + (live.metrics.accuracy * 100).toFixed(2) + '%</td></tr>';
    }).join('');
    $('#transparencyBody').innerHTML = rows;
    var noteFa = 'مقاله (Table I/III) شش مدل KNN، RF، DT، SVM خطی (C=0.01)، LGBM و MLP را گزارش کرده است. بازسازی زنده همان دیتاست و همان تقسیم ۸۰/۲۰ را استفاده می‌کند و هر شش مدل مقاله — از جمله MLP با پارامترهای Table I — را دارد؛ علاوه بر آن SVM با کرنل RBF (دقت بالاتر)، عمق درخت تصمیم ۲۰ و مدل‌های XGBoost، Gaussian Naive Bayes و Soft-Voting Ensemble را افزوده است. همه‌ی دقت‌های «زنده» از بازآموزی واقعی روی ۴۴۰ نمونه‌ی آزمون به‌دست آمده‌اند، نه از مقاله کپی شده‌اند.';
    var noteEn = 'The paper (Tables I/III) reports six models: KNN, RF, DT, linear SVM (C=0.01), LGBM and MLP. The live rebuild uses the same dataset and the same 80/20 split and includes all six paper models — including the MLP with the Table I parameters — and additionally switches SVM to an RBF kernel (higher accuracy), sets the decision-tree depth to 20 and adds XGBoost, Gaussian Naive Bayes and a soft-voting Ensemble. Every “live” accuracy comes from a real re-training on the 440-sample test split, not copied from the paper.';
    $('#transparencyNote').textContent = I.isFa() ? noteFa : noteEn;
  }

  function buildCropStatsTable() {
    var html = state.meta.labels.map(function (crop) {
      var s = state.meta.crop_stats[crop];
      return '<tr><td>' + C.cropIcon(crop) + ' ' + esc(C.cropName(crop)) + ' <span class="muted">(' + esc(crop) + ')</span></td>' +
        FEATURE_KEYS.map(function (f) { return '<td>' + fmt(s.means[f], 2) + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('#cropStatsBody').innerHTML = html;
  }

  // ════════════════════════════════════════════════════════════════════
  // CODE PAGE
  // ════════════════════════════════════════════════════════════════════
  function initCode() {
    var params = new URLSearchParams(location.search);
    var inputs = null;
    var vals = {};
    var complete = FEATURE_KEYS.every(function (k) { return params.has(k) && !isNaN(parseFloat(params.get(k))); });
    if (complete) {
      inputs = FEATURE_KEYS.map(function (k) { vals[k] = parseFloat(params.get(k)); return vals[k]; });
    } else {
      try {
        var saved = JSON.parse(localStorage.getItem('agroxai_state_v2') || 'null');
        if (saved && saved.values && FEATURE_KEYS.every(function (k) { return saved.values[k] !== undefined && saved.values[k] !== null; })) {
          inputs = FEATURE_KEYS.map(function (k) { return saved.values[k]; });
        }
      } catch (e) { /* ignore */ }
    }
    var model = params.get('model');
    if (!model) { try { model = localStorage.getItem('agroxai_last_model'); } catch (e) { model = null; } }
    if (!model || !state.modelsJson.models[model]) model = 'ensemble';

    // model selector
    var host = $('#codeModelPills');
    if (host) {
      host.innerHTML = ORDER.map(function (k) {
        return '<button type="button" class="model-pill' + (k === model ? ' active' : '') + (k === 'ensemble' ? ' ensemble' : '') + '" data-model="' + k + '">' + esc(modelName(k)) + '</button>';
      }).join('');
      $$('.model-pill', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          model = btn.dataset.model;
          $$('.model-pill', host).forEach(function (b) { b.classList.toggle('active', b === btn); });
          try { localStorage.setItem('agroxai_last_model', model); } catch (e) { /* ignore */ }
          try {
            var u = new URL(location.href);
            u.searchParams.set('model', model);
            history.replaceState(null, '', u.toString());
          } catch (e) { /* ignore */ }
          window.AgroNotebookView.build($('#notebookCells'), model, state.modelsJson.models[model], inputs);
        });
      });
    }
    var statusEl = $('#codeInputStatus');
    if (statusEl) statusEl.textContent = inputs ? t('code.withInputs') : t('code.withoutInputs');
    window.AgroNotebookView.build($('#notebookCells'), model, state.modelsJson.models[model], inputs);
    wireZipButtons();
  }

  // ════════════════════════════════════════════════════════════════════
  // CROPS ENCYCLOPEDIA PAGE
  // ════════════════════════════════════════════════════════════════════
  function initCrops() {
    var host = $('#cropEncyclopedia');
    if (host) {
      host.innerHTML = state.meta.labels.map(function (crop) {
        var st = state.meta.crop_stats[crop];
        var ranges = FEATURE_KEYS.map(function (f) {
          var unit = C.featureUnit(f);
          return '<span title="' + esc(C.featureLabel(f) + ': ' + fmt(st.min[f], 1) + ' – ' + fmt(st.max[f], 1)) + '">' + C.featureByKey(f).symbol + ' <b>' + fmt(st.min[f], 0) + '–' + fmt(st.max[f], 0) + '</b></span>';
        }).join('');
        return '<article class="glass crop-card">' +
          '<div class="crop-card-head"><span class="cc-icon">' + C.cropIcon(crop) + '</span>' +
          '<div><h4>' + esc(C.cropName(crop)) + '</h4><span class="cc-en">' + esc(crop) + '</span></div></div>' +
          '<p class="cc-note">' + esc(C.cropNote(crop)) + '</p>' +
          '<div class="cc-ranges">' + ranges + '</div>' +
          '<button type="button" class="cc-apply" data-crop="' + crop + '">' + esc(t('crops.apply')) + '</button></article>';
      }).join('');
      $$('.cc-apply', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var crop = btn.dataset.crop;
          var means = state.meta.crop_stats[crop].means;
          var params = new URLSearchParams();
          FEATURE_KEYS.forEach(function (k) { params.set(k, Math.round(means[k] * 100) / 100); });
          params.set('model', 'ensemble');
          location.href = 'engine.html?' + params.toString();
        });
      });
    }
  }

  // ════════════════════════════════════════════════════════════════════
  // DATA & DOWNLOADS PAGE
  // ════════════════════════════════════════════════════════════════════
  function initData() {
    var files = t('data.files');
    var grid = $('#fileGrid');
    if (grid) {
      grid.innerHTML = files.map(function (f) {
        if (f.action === 'download-zip') {
          return '<button type="button" class="glass file-card" data-action="' + f.action + '">' +
            '<span class="file-icon">' + f.tag + '</span>' +
            '<span class="file-meta"><strong>' + esc(f.name) + '</strong><span>' + esc(f.desc) + '</span>' +
            '<code>AgroXAI_Jupyter_Package.zip</code></span></button>';
        }
        return '<a class="glass file-card" href="' + f.path + '" download>' +
          '<span class="file-icon">' + f.tag + '</span>' +
          '<span class="file-meta"><strong>' + esc(f.name) + '</strong><span>' + esc(f.desc) + '</span>' +
          '<code>' + f.path + '</code></span></a>';
      }).join('');
    }
    var usage = $('#usageSteps');
    if (usage) {
      usage.innerHTML = t('data.usageSteps').map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    }
    wireZipButtons();
  }

  function wireZipButtons() {
    $$('[data-action="download-zip"]').forEach(function (btn) {
      btn.addEventListener('click', downloadPackage);
    });
  }

  var bundlePromise = null;
  function loadBundleData() {
    if (window.AgroBundleData) return Promise.resolve();
    if (bundlePromise) return bundlePromise;
    bundlePromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'js/bundle-data.js';
      s.onload = function () { resolve(); };
      s.onerror = function () { bundlePromise = null; reject(new Error('bundle-data')); };
      document.head.appendChild(s);
    });
    return bundlePromise;
  }

  function downloadPackage() {
    loadBundleData().then(function () {
      if (!window.AgroZip || !window.AgroBundleData) {
        toast(t('engine.toasts.zipMissing'));
        return;
      }
      var files = window.AgroBundleData.files.map(function (f) {
        return { name: 'AgroXAI_Jupyter_Package/' + f.name, data: f.text };
      });
      var bytes = window.AgroZip.buildZip(files);
      S.downloadBlob(new Blob([bytes], { type: 'application/zip' }), 'AgroXAI_Jupyter_Package.zip');
      toast(t('engine.toasts.zipDone'));
    }).catch(function () { toast(t('engine.toasts.zipMissing')); });
  }

  // Public surface for tests / debugging (runAnalysis only where the engine DOM exists)
  window.AgroApp = {
    state: state,
    runAnalysis: document.body.dataset.page === 'engine' ? runAnalysis : null
  };
})();
