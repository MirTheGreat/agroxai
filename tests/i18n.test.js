/* Tests for the bilingual dictionary: key parity, missing keys and English purity. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function loadI18n() {
  const store = {};
  global.window = {};
  global.location = { search: '', href: 'http://localhost/index.html' };
  global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  global.document = {
    documentElement: {},
    body: { dir: '' },
    querySelectorAll: () => [],
    getElementById: () => null,
  };
  delete require.cache[require.resolve(path.join(root, 'js', 'i18n.js'))];
  require(path.join(root, 'js', 'i18n.js'));
  return global.window.AgroI18n;
}

const I18n = loadI18n();
const DICT = I18n.DICT;

function flatten(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    const p = prefix ? prefix + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out);
    else out.add(p);
  }
  return out;
}

const faKeys = flatten(DICT.fa, '', new Set());
const enKeys = flatten(DICT.en, '', new Set());

test('fa and en dictionaries have exactly the same keys', () => {
  const missingInEn = [...faKeys].filter((k) => !enKeys.has(k));
  const missingInFa = [...enKeys].filter((k) => !faKeys.has(k));
  assert.deepEqual(missingInEn, []);
  assert.deepEqual(missingInFa, []);
  assert.ok(faKeys.size > 250);
});

function hasPath(lang, keyPath) {
  let node = DICT[lang];
  for (const part of keyPath.split('.')) {
    if (node === null || node === undefined) return false;
    node = node[part];
  }
  return node !== undefined && typeof node === 'string';
}

test('every data-i18n key used in HTML exists in both languages', () => {
  const pages = ['index.html', 'engine.html', 'cities.html', 'research.html', 'code.html', 'crops.html', 'data.html'];
  const keys = new Set();
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const m of html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) keys.add(m[1]);
    for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
      for (const part of m[1].split(';')) {
        const idx = part.indexOf(':');
        if (idx >= 0) keys.add(part.slice(idx + 1).trim());
      }
    }
  }
  const missing = [];
  for (const key of keys) {
    if (!hasPath('fa', key)) missing.push('fa:' + key);
    if (!hasPath('en', key)) missing.push('en:' + key);
  }
  assert.deepEqual(missing, []);
});

test('every literal t("...") key used in the scripts exists', () => {
  const files = ['js/app.js', 'js/shell.js', 'js/notebook-view.js'];
  const keys = new Set();
  for (const file of files) {
    const src = fs.readFileSync(path.join(root, file), 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
      if (!m[1].endsWith('.')) keys.add(m[1]);
    }
  }
  // dynamic keys built at runtime
  ['ensemble', 'rf', 'xgb', 'lgbm', 'dt', 'svm', 'gnb', 'knn', 'mlp'].forEach((k) => keys.add('engine.hints.' + k));
  ['N', 'P', 'K', 'ph', 'temperature', 'humidity', 'rainfall'].forEach((k) => keys.add('engine.advice.' + k));
  const isContainer = (set, key) => [...set].some((k) => k.startsWith(key + '.'));
  const exists = (lang, set, key) => hasPath(lang, key) || set.has(key) || isContainer(set, key);
  const missing = [];
  for (const key of keys) {
    if (!exists('fa', faKeys, key)) missing.push('fa:' + key);
    if (!exists('en', enKeys, key)) missing.push('en:' + key);
  }
  assert.deepEqual(missing, []);
});

test('English strings contain no Persian or Arabic characters', () => {
  const offenders = [];
  function walk(obj, prefix) {
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      const p = prefix ? prefix + '.' + k : k;
      if (typeof v === 'string') {
        if (/[\u0600-\u06FF]/.test(v)) offenders.push(p + ' = ' + v.slice(0, 60));
      } else if (v && typeof v === 'object') walk(v, p);
    }
  }
  walk(DICT.en, '');
  assert.deepEqual(offenders, []);
});

test('English strings do not contain the Persian percent sign', () => {
  const offenders = [];
  function walk(obj, prefix) {
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      const p = prefix ? prefix + '.' + k : k;
      if (typeof v === 'string') {
        if (v.includes('٪')) offenders.push(p);
      } else if (v && typeof v === 'object') walk(v, p);
    }
  }
  walk(DICT.en, '');
  assert.deepEqual(offenders, []);
});
