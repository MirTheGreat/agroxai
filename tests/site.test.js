/* Static integrity checks: local links, duplicate ids, offline purity, PWA assets and notebook. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pages = ['index.html', 'engine.html', 'cities.html', 'research.html', 'code.html', 'crops.html', 'data.html'];

test('every local href/src in the HTML pages points to an existing file', () => {
  const missing = [];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      let url = m[1];
      if (/^(https?:|data:|mailto:|#)/.test(url)) continue;
      url = url.split('#')[0].split('?')[0];
      if (!url) continue;
      if (!fs.existsSync(path.join(root, url))) missing.push(page + ' -> ' + url);
    }
  }
  assert.deepEqual(missing, []);
});

test('no page has duplicate element ids', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    const seen = new Set();
    const dup = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
    assert.deepEqual([...new Set(dup)], [], page);
  }
});

test('the site is fully offline: no external font/CDN references in app files', () => {
  const files = [...pages, 'css/styles.css', 'js/app.js', 'js/shell.js', 'js/i18n.js', 'js/notebook-view.js', 'js/engine.js', 'sw.js', 'manifest.webmanifest'];
  const offenders = [];
  for (const file of files) {
    const src = fs.readFileSync(path.join(root, file), 'utf8');
    const matches = src.match(/https?:\/\/[^\s"')]+/g) || [];
    for (const url of matches) {
      if (/arxiv\.org|www\.w3\.org|purl\.org|creativecommons\.org|schema\.org/.test(url)) continue;
      offenders.push(file + ': ' + url);
    }
  }
  assert.deepEqual(offenders, []);
});

test('every asset listed in the service worker exists and the cache name is versioned', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const list = sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1];
  const assets = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((u) => u !== './');
  assert.ok(assets.length > 20);
  for (const asset of assets) {
    assert.ok(fs.existsSync(path.join(root, asset)), 'missing SW asset: ' + asset);
  }
  assert.match(sw, /const CACHE_NAME = 'agroxai-v\d+\.\d+\.\d+';/);
});

test('manifest icons exist (PNG 192/512 + SVG)', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192'));
  assert.ok(sizes.includes('512x512'));
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), 'missing icon: ' + icon.src);
  }
});

test('downloaded notebook matches the 6-cell web notebook and is English-only', () => {
  const nb = JSON.parse(fs.readFileSync(path.join(root, 'data', 'AgroXAI_Notebook.ipynb'), 'utf8'));
  const text = nb.cells.map((c) => c.source.join('')).join('\n');
  assert.match(text, /Cell 6 — Prediction for your field/);
  assert.match(text, /members\["knn"\]\.predict_proba/);
  assert.match(text, /MLPClassifier/);
  const code = nb.cells.filter((c) => c.cell_type === 'code').map((c) => c.source.join('')).join('\n');
  assert.equal(/[\u0600-\u06FF]/.test(code), false);
});

test('data/meta.json exists and matches models.json meta', () => {
  const meta = JSON.parse(fs.readFileSync(path.join(root, 'data', 'meta.json'), 'utf8')).meta;
  const models = JSON.parse(fs.readFileSync(path.join(root, 'data', 'models.json'), 'utf8')).meta;
  assert.deepEqual(meta.metrics, models.metrics);
  assert.equal(meta.n_samples, 2200);
  assert.ok(meta.metrics.mlp.accuracy > 0.9);
  assert.ok(meta.metrics.ensemble.accuracy > 0.98);
});
