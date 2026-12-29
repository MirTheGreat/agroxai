/*
 * AgroXAI upload parsers: extract the 7 environmental parameters from
 * CSV, JSON, Markdown / plain text (Persian or English, Persian digits too).
 * Shared by the browser app and the Node test-suite.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AgroParsers = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FEATURES = [
    { key: 'N', aliases: ['n', 'nitrogen', 'نیتروژن', 'ازت'] },
    { key: 'P', aliases: ['p', 'phosphorus', 'فسفر'] },
    { key: 'K', aliases: ['k', 'potassium', 'پتاسیم'] },
    { key: 'temperature', aliases: ['temperature', 'temp', 'دما'] },
    { key: 'humidity', aliases: ['humidity', 'رطوبت'] },
    { key: 'ph', aliases: ['ph', 'ph_value', 'اسیدیته', 'پی‌اچ'] },
    { key: 'rainfall', aliases: ['rainfall', 'rain', 'بارش', 'بارندگی'] }
  ];
  var FEATURE_KEYS = FEATURES.map(function (f) { return f.key; });

  var ALIASES = [];
  FEATURES.forEach(function (f) {
    f.aliases.forEach(function (a) {
      ALIASES.push({ key: f.key, alias: a.toLowerCase().trim(), short: a.length <= 2 });
    });
  });

  function normalizeDigits(s) {
    return String(s)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/٫/g, '.').replace(/٬/g, '');
  }

  function matchLabel(label) {
    var l = normalizeDigits(label).toLowerCase().trim()
      .replace(/[*_`#‌]/g, '').replace(/[(\)\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    var paren = l.match(/\(([^)]+)\)/);
    var parenContent = paren ? paren[1].trim() : null;
    var base = l.replace(/\(([^)]+)\)/g, '').trim();
    for (var i = 0; i < ALIASES.length; i++) {
      var a = ALIASES[i];
      if (l === a.alias) return a.key;
      if (parenContent && parenContent === a.alias) return a.key;
      if (!a.short && (base === a.alias || base.indexOf(a.alias) !== -1)) return a.key;
    }
    return null;
  }

  function extractKeyValue(text) {
    var out = {};
    var lines = normalizeDigits(text).split(/\r?\n/);
    var rx = /[-+]?\d+(?:\.\d+)?/;
    lines.forEach(function (rawLine) {
      var line = rawLine.trim();
      if (!line) return;
      var m = line.match(/^([^:=：]{1,60})[:=：](.+)$/);
      if (m) {
        var key = matchLabel(m[1]);
        if (key) {
          var num = m[2].match(rx);
          if (num) out[key] = parseFloat(num[0]);
        }
        return;
      }
      var lower = line.toLowerCase();
      for (var i = 0; i < ALIASES.length; i++) {
        var a = ALIASES[i];
        var escaped = a.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var rx2 = new RegExp('(?:^|[^a-z0-9\\u0600-\\u06FF])' + escaped + '\\s*(?:[:=]\\s*)?(-?\\d+(?:\\.\\d+)?)', 'i');
        var mm = lower.match(rx2);
        if (mm) { out[a.key] = parseFloat(mm[1]); break; }
      }
    });
    return out;
  }

  function splitCsvLine(line, delim) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === delim && !q) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function extractFromCsv(text) {
    var out = {};
    var lines = normalizeDigits(text).split(/\r?\n/).filter(function (l) { return l.trim() && !/^\s*#/.test(l); });
    if (!lines.length) return out;
    var first = lines[0];
    var delim = ',';
    if ((first.match(/;/g) || []).length > (first.match(/,/g) || []).length) delim = ';';
    else if ((first.match(/\t/g) || []).length > (first.match(/,/g) || []).length) delim = '\t';

    var header = splitCsvLine(lines[0], delim);
    var mapping = header.map(matchLabel);
    if (mapping.filter(Boolean).length >= 3) {
      for (var li = 1; li < Math.min(lines.length, 12); li++) {
        var cells = splitCsvLine(lines[li], delim);
        var row = {};
        mapping.forEach(function (key, idx) {
          if (!key) return;
          var num = (cells[idx] || '').match(/[-+]?\d+(?:\.\d+)?/);
          if (num) row[key] = parseFloat(num[0]);
        });
        if (Object.keys(row).length >= 3) return row;
      }
    }
    // Headerless CSV: standard dataset column order N,P,K,temperature,humidity,ph,rainfall
    for (var j = 0; j < Math.min(lines.length, 20); j++) {
      var parts = splitCsvLine(lines[j], delim);
      var nums = parts.map(function (c) { return /^[-+]?\d+(\.\d+)?$/.test(c) ? parseFloat(c) : NaN; });
      var numeric = nums.filter(function (v) { return !isNaN(v); });
      if (numeric.length >= 7) {
        FEATURE_KEYS.forEach(function (k, i) { out[k] = numeric[i]; });
        return out;
      }
    }
    return out;
  }

  function extractFromJson(root) {
    var best = {};
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(visit); return; }
      var row = {};
      Object.keys(node).forEach(function (k) {
        var key = matchLabel(k);
        if (!key) return;
        var v = node[k];
        if (typeof v === 'string') v = parseFloat(v);
        if (typeof v === 'number' && !isNaN(v)) row[key] = v;
      });
      if (Object.keys(row).length > Object.keys(best).length) best = row;
      Object.keys(node).forEach(function (k) { visit(node[k]); });
    }
    visit(root);
    return best;
  }

  function extractFromText(text) {
    var t = normalizeDigits(text);
    var trimmed = t.trim();
    if (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[') {
      try {
        var fromJson = extractFromJson(JSON.parse(trimmed));
        if (Object.keys(fromJson).length) return fromJson;
      } catch (e) { /* not JSON — fall through */ }
    }
    var fromCsv = extractFromCsv(t);
    if (Object.keys(fromCsv).length >= 5) return fromCsv;
    var fromKv = extractKeyValue(t);
    var out = {};
    Object.keys(fromCsv).forEach(function (k) { out[k] = fromCsv[k]; });
    Object.keys(fromKv).forEach(function (k) { out[k] = fromKv[k]; });
    return out;
  }

  return {
    FEATURE_KEYS: FEATURE_KEYS,
    normalizeDigits: normalizeDigits,
    matchLabel: matchLabel,
    extractKeyValue: extractKeyValue,
    extractFromCsv: extractFromCsv,
    extractFromJson: extractFromJson,
    extractFromText: extractFromText,
    splitCsvLine: splitCsvLine
  };
});
