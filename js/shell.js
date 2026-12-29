/* AgroXAI shared shell: header, footer, language switch, data loading, helpers. */
(function () {
  'use strict';

  var I = window.AgroI18n;
  var t = I.t;

  var PAGES = [
    { id: 'home', href: 'index.html', key: 'common.navHome' },
    { id: 'engine', href: 'engine.html', key: 'common.navEngine' },
    { id: 'cities', href: 'cities.html', key: 'common.navCities' },
    { id: 'research', href: 'research.html', key: 'common.navResearch' },
    { id: 'code', href: 'code.html', key: 'common.navCode' },
    { id: 'crops', href: 'crops.html', key: 'common.navCrops' },
    { id: 'data', href: 'data.html', key: 'common.navData' }
  ];

  function pageId() {
    return (document.body && document.body.dataset.page) || 'home';
  }

  function buildHeader() {
    var host = document.getElementById('siteHeader');
    if (!host) return;
    var current = pageId();
    var links = PAGES.map(function (p) {
      return '<a href="' + p.href + '"' + (p.id === current ? ' class="active" aria-current="page"' : '') + '>' + t(p.key) + '</a>';
    }).join('');
    var lang = window.AgroI18n.getLang();
    host.className = 'topbar';
    host.innerHTML = '<div class="container topbar-inner">' +
      '<a class="brand" href="index.html">' +
        '<span class="brand-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V10"/><path d="M12 12c0-4 2.5-7 8-8 0 5-2.5 8-8 8Z"/><path d="M12 15c0-3-2-5.5-6.5-6.5C5.5 12 7.5 15 12 15Z"/></svg></span>' +
        '<span class="brand-text">Agro<span>XAI</span></span>' +
      '</a>' +
      '<nav class="nav" id="mainNav" aria-label="' + esc(t('common.navLabel')) + '">' + links + '</nav>' +
      '<div class="topbar-actions">' +
        '<div class="lang-switch" role="group" aria-label="' + esc(t('common.language')) + '">' +
          '<button type="button" data-lang="fa" class="' + (lang === 'fa' ? 'active' : '') + '" aria-pressed="' + (lang === 'fa') + '">FA</button>' +
          '<button type="button" data-lang="en" class="' + (lang === 'en' ? 'active' : '') + '" aria-pressed="' + (lang === 'en') + '">EN</button>' +
        '</div>' +
        '<a class="btn btn-ghost btn-sm topbar-arxiv" href="https://arxiv.org/abs/2412.16196" target="_blank" rel="noopener">arXiv:2412.16196</a>' +
        '<button class="nav-toggle" id="navToggle" type="button" aria-label="' + t('common.menu') + '" aria-expanded="false" aria-controls="mainNav">' +
          '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>';

    host.querySelectorAll('.lang-switch button').forEach(function (btn) {
      btn.addEventListener('click', function () { window.AgroI18n.setLang(btn.dataset.lang); });
    });
    var navToggle = host.querySelector('#navToggle');
    var nav = host.querySelector('#mainNav');
    if (navToggle && nav) {
      navToggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) {
        if (!nav.contains(e.target) && !navToggle.contains(e.target)) {
          nav.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('open')) {
          nav.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.focus();
        }
      });
    }
  }

  function buildFooter() {
    var host = document.getElementById('siteFooter');
    if (!host) return;
    host.className = 'footer';
    host.innerHTML = '<div class="container footer-inner">' +
      '<div>' + t('common.footer1') + '</div>' +
      '<div class="muted small">' + t('common.footer2') + '</div>' +
    '</div>';
  }

  // ---------------------------------------------------------------- helpers
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmt(v, digits) {
    var d = digits === undefined ? 2 : digits;
    var n = Number(v);
    if (!isFinite(n)) return '—';
    return n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  }
  function pct(v, digits) {
    return (v * 100).toFixed(digits === undefined ? 1 : digits) + (I.isFa() ? '٪' : '%');
  }
  function sep() {
    return I.isFa() ? '، ' : ', ';
  }
  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, ms || 2600);
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function copyText(text, doneCb) {
    var done = doneCb || function () { toast(t('engine.toasts.summaryCopied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); if (cb) cb(); else toast(t('engine.toasts.summaryCopied')); } catch (e) { /* ignore */ }
    ta.remove();
  }

  // ------------------------------------------------------------- data load
  var dataPromise = null;
  function fetchJsonWithRetry(url, attempts, delay) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' (' + r.status + ')');
      return r.json();
    }).catch(function (err) {
      if (attempts <= 1) throw err;
      return new Promise(function (resolve) { setTimeout(resolve, delay); }).then(function () {
        return fetchJsonWithRetry(url, attempts - 1, Math.round(delay * 1.4));
      });
    });
  }

  var FULL_DATA_PAGES = ['engine', 'cities', 'research', 'code', 'crops'];

  function loadData() {
    if (dataPromise) return dataPromise;
    var page = pageId();
    var wantsModels = FULL_DATA_PAGES.indexOf(page) !== -1;
    var wantsMeta = page === 'home';
    var wantsPaper = page !== 'data';
    // Retry a few times so a server that is still starting up never blocks the page.
    // Pages only fetch what they need: home loads the small meta.json, the data page loads no data.
    dataPromise = Promise.all([
      wantsPaper ? fetchJsonWithRetry('data/paper.json', 6, 600) : Promise.resolve(null),
      wantsModels ? fetchJsonWithRetry('data/models.json', 6, 600) : Promise.resolve(null),
      wantsMeta ? fetchJsonWithRetry('data/meta.json', 6, 600) : Promise.resolve(null)
    ]).then(function (res) {
      var models = res[1];
      var metaFile = res[2];
      var data = {
        paper: res[0],
        modelsJson: models,
        meta: models ? models.meta : (metaFile ? metaFile.meta : null)
      };
      if (models && window.AgroEngine) window.AgroEngine.init(models);
      if (window.Chart) {
        Chart.defaults.color = '#8fa3bf';
        Chart.defaults.font.family = 'Vazirmatn, Segoe UI, Tahoma, sans-serif';
        Chart.defaults.font.size = 12;
        Chart.defaults.borderColor = 'rgba(148,163,184,0.12)';
      }
      return data;
    });
    return dataPromise;
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    navigator.serviceWorker.register('sw.js').catch(function () { /* optional */ });
  }

  function hideLoading() {
    var loading = document.getElementById('appLoading');
    if (loading) loading.classList.add('hidden');
  }
  function showLoadError(msg) {
    hideLoading();
    if (document.getElementById('loadErrorBanner')) return;
    dataPromise = null;
    var box = document.createElement('div');
    box.id = 'loadErrorBanner';
    box.style.cssText = 'padding:14px 18px;background:#7f1d1d;color:#fff;font-weight:700;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap';
    var span = document.createElement('span');
    span.textContent = t('common.loadError', { msg: msg });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = I.isFa() ? 'تلاش دوباره' : 'Retry';
    btn.style.cssText = 'font-family:inherit;font-weight:700;padding:6px 14px;border-radius:8px;border:0;cursor:pointer;background:#fff;color:#7f1d1d';
    btn.addEventListener('click', function () {
      var b = document.getElementById('loadErrorBanner');
      if (b) b.remove();
      loadData().then(function () { location.reload(); }).catch(function (err) { showLoadError(err.message); });
    });
    box.appendChild(span);
    box.appendChild(btn);
    document.body.insertBefore(box, document.body.firstChild);
  }

  // ------------------------------------------------------------- init shell
  var data = null;
  function injectSkipLink() {
    var main = document.querySelector('main');
    if (main && !main.id) main.id = 'main';
    if (!main || document.querySelector('.skip-link')) return;
    var a = document.createElement('a');
    a.className = 'skip-link';
    a.href = '#main';
    a.textContent = t('common.skipToContent');
    document.body.insertBefore(a, document.body.firstChild);
  }

  function init() {
    window.AgroI18n.apply(document);
    if (document.body && document.body.dataset.title) document.title = t(document.body.dataset.title);
    injectSkipLink();
    buildHeader();
    buildFooter();
    registerServiceWorker();
    return loadData().then(function (d) {
      data = d;
      return d;
    }).catch(function (err) {
      dataPromise = null;
      throw err;
    });
  }

  window.AgroShell = {
    init: init,
    hideLoading: hideLoading,
    showLoadError: showLoadError,
    getData: function () { return data || loadData(); },
    loadData: loadData,
    t: t,
    esc: esc, fmt: fmt, pct: pct, sep: sep,
    toast: toast, downloadBlob: downloadBlob, copyText: copyText,
    PAGES: PAGES
  };
})();
