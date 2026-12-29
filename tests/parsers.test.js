/* Tests for the upload parsers (CSV, JSON, Markdown, key-value, Persian digits) and ZIP writer. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const Parsers = require(path.join(root, 'js', 'parsers.js'));
const Zip = require(path.join(root, 'js', 'zip.js'));

const EXPECTED = { N: 90, P: 42, K: 43, temperature: 20.8, humidity: 82, ph: 6.5, rainfall: 202.9 };

test('CSV with header row', () => {
  const out = Parsers.extractFromText('N,P,K,temperature,humidity,ph,rainfall\n90,42,43,20.8,82,6.5,202.9');
  assert.deepEqual(out, EXPECTED);
});

test('CSV with header and extra label column (dataset row)', () => {
  const out = Parsers.extractFromText(
    'N,P,K,temperature,humidity,ph,rainfall,label\n90,42,43,20.8797,82.0027,6.5029,202.9355,rice'
  );
  assert.equal(Object.keys(out).length, 7);
  assert.equal(out.N, 90);
  assert.equal(out.rainfall, 202.9355);
});

test('headerless CSV (standard column order)', () => {
  const out = Parsers.extractFromText('90;42;43;20.8;82;6.5;202.9');
  assert.deepEqual(out, EXPECTED);
});

test('JSON with standard keys', () => {
  const out = Parsers.extractFromText(JSON.stringify({
    N: 20, P: 25, K: 35, temperature: 30, humidity: 28, ph: 8.1, rainfall: 45,
  }));
  assert.equal(out.N, 20);
  assert.equal(out.ph, 8.1);
  assert.equal(out.rainfall, 45);
});

test('JSON nested inside an object / array', () => {
  const out = Parsers.extractFromText(JSON.stringify({ region: 'Yazd', sample: [{ N: 20, P: 25, K: 35, temp: 30, humidity: 28, ph: 8.1, rain: 45 }] }));
  assert.equal(out.temperature, 30);
  assert.equal(out.rainfall, 45);
});

test('Persian Markdown with Persian digits', () => {
  const md = [
    '- نیتروژن (N): ۲۳',
    '- فسفر (P): ۱۳۲',
    '- پتاسیم (K): ۲۰۰',
    '- دما: 24 °C',
    '- رطوبت: 82%',
    '- اسیدیته خاک (pH): 6.0',
    '- بارش: 70 mm',
  ].join('\n');
  const out = Parsers.extractFromText(md);
  assert.equal(out.N, 23);
  assert.equal(out.P, 132);
  assert.equal(out.K, 200);
  assert.equal(out.temperature, 24);
  assert.equal(out.humidity, 82);
  assert.equal(out.ph, 6);
  assert.equal(out.rainfall, 70);
});

test('key=value text (English)', () => {
  const out = Parsers.extractFromText('temp: 28.5\nhumidity = 80\nph 7.2\nrainfall=25\nN:100\nP:18\nK:50');
  assert.equal(out.temperature, 28.5);
  assert.equal(out.humidity, 80);
  assert.equal(out.ph, 7.2);
  assert.equal(out.rainfall, 25);
  assert.equal(out.N, 100);
});

test('Persian digits are normalised', () => {
  assert.equal(Parsers.normalizeDigits('۱۲۳٫۴۵'), '123.45');
});

test('ZIP writer creates a valid archive for the Jupyter package', () => {
  const files = [
    { name: 'AgroXAI_Jupyter_Package/AgroXAI_Notebook.ipynb', data: '{"cells": []}' },
    { name: 'AgroXAI_Jupyter_Package/data/Crop_recommendation.csv', data: 'N,P,K\n1,2,3\n' },
  ];
  const bytes = Zip.buildZip(files);
  // local file header signature
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  // end of central directory signature near the end
  const tail = Buffer.from(bytes.slice(-22));
  assert.equal(tail.readUInt32LE(0), 0x06054b50);
  assert.equal(tail.readUInt16LE(10), files.length);
  assert.equal(Zip.crc32(Zip.utf8('hello')), 0x3610a686);
});
