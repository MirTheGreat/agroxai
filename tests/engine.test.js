/* Node test-suite for the client-side inference engine. Run: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const modelsJson = JSON.parse(fs.readFileSync(path.join(root, 'data', 'models.json'), 'utf8'));
const Engine = require(path.join(root, 'js', 'engine.js')).init(modelsJson);
const MODEL_KEYS = Engine.modelKeys();

const SHIRAZ = [23, 132, 200, 24, 82, 6.0, 70];
const RASHT = [90, 45, 40, 21, 85, 5.8, 230];

test('all models reproduce Python predictions on the 120-sample validation set', () => {
  const report = Engine.validate();
  for (const key of MODEL_KEYS) {
    assert.equal(report[key].total, 120, key);
    assert.equal(report[key].agree, 120, `${key} agreed only ${report[key].agree}/120`);
  }
});

test('ensemble probabilities equal the mean of its 8 members', () => {
  const probs = Engine.proba('ensemble', RASHT);
  const members = ['rf', 'xgb', 'lgbm', 'dt', 'svm', 'gnb', 'knn', 'mlp'];
  for (const member of members) {
    const p = Engine.singleProba(member, RASHT);
    for (let c = 0; c < probs.length; c++) {
      assert.ok(Math.abs(probs[c] - p[c]) < 1, 'probability range');
    }
  }
  const mean = new Array(probs.length).fill(0);
  for (const member of members) {
    const p = Engine.singleProba(member, RASHT);
    for (let c = 0; c < probs.length; c++) mean[c] += p[c] / members.length;
  }
  for (let c = 0; c < probs.length; c++) {
    assert.ok(Math.abs(probs[c] - mean[c]) < 1e-12, `ensemble mismatch at class ${c}`);
  }
  assert.ok(Math.abs(probs.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('MLP (paper model) is exported with scaled layers and predicts in [0, 1]', () => {
  const mlp = modelsJson.models.mlp.engine;
  assert.equal(mlp.type, 'mlp');
  assert.equal(mlp.layers.length, 5);
  assert.deepEqual(mlp.layers.map((l) => l.b.length), [10, 30, 50, 25, 22]);
  const p = Engine.singleProba('mlp', SHIRAZ);
  assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  p.forEach((v) => assert.ok(v >= 0 && v <= 1));
});

test('SVM uses libsvm probability calibration (231 pairs, probabilities sum to 1)', () => {
  const svm = modelsJson.models.svm.engine;
  assert.equal(svm.probA.length, 231);
  assert.equal(svm.probB.length, 231);
  const p = Engine.singleProba('svm', SHIRAZ);
  assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  // values must be genuine probabilities in [0, 1]
  p.forEach((v) => assert.ok(v >= 0 && v <= 1));
});

test('SHAP is efficient: sum of feature contributions equals output - base for every model', () => {
  for (const key of MODEL_KEYS) {
    const res = Engine.predict(key, SHIRAZ);
    const shap = Engine.shapValues(key, SHIRAZ, res.index);
    const sum = shap.values.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - (shap.outputValue - shap.baseValue)) < 1e-9, `${key} SHAP efficiency`);
    assert.ok(Math.abs(shap.outputValue - res.confidence) < 1e-9, `${key} outputValue == confidence`);
  }
});

test('SHAP supports a custom class and a custom baseline', () => {
  const cropMean = modelsJson.meta.features.map((f) => modelsJson.meta.crop_stats.grapes.means[f]);
  const shap = Engine.shapValues('rf', SHIRAZ, 0, cropMean);
  assert.ok(Math.abs(shap.outputValue - Engine.proba('rf', SHIRAZ)[0]) < 1e-9);
});

test('counterfactual search finds feasible minimal alternatives for the Shiraz preset (Ensemble)', () => {
  const cf = Engine.counterfactuals('ensemble', SHIRAZ);
  assert.ok(cf.length >= 2, `expected >=2 counterfactuals, got ${cf.length}`);
  for (const item of cf) {
    assert.ok(item.changes.length >= 1 && item.changes.length <= 3);
    assert.ok(item.probability >= 0.55);
    const p = Engine.proba('ensemble', item.vector);
    const top = p.indexOf(Math.max(...p));
    assert.equal(top, item.index, 'counterfactual vector must make its crop the argmax');
    assert.ok(p[item.index] >= 0.55);
    for (let f = 0; f < item.vector.length; f++) {
      const stat = modelsJson.meta.feature_stats[modelsJson.meta.features[f]];
      assert.ok(item.vector[f] >= stat.min - 1e-6 && item.vector[f] <= stat.max + 1e-6, 'within dataset bounds');
    }
  }
});

test('counterfactuals work for every individual model type', () => {
  for (const key of MODEL_KEYS) {
    const cf = Engine.counterfactuals(key, SHIRAZ);
    for (const item of cf) {
      assert.equal(Engine.predict(key, item.vector).label, item.label, `${key}: ${item.label}`);
    }
  }
});
