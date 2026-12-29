/* Tests for the dynamic notebook code generator (user input injection). */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const Notebook = require(path.join(root, 'js', 'notebook.js'));
const modelsJson = require(path.join(root, 'data', 'models.json'));

const INPUTS = [90, 45, 40, 21, 85, 5.8, 230];

test('notebook has 6 cells including a cell for the user\'s field', () => {
  const cells = Notebook.buildCells('ensemble', modelsJson.models.ensemble, INPUTS);
  assert.equal(cells.length, 6);
  assert.match(cells[5].title, /زمین شما/);
  assert.match(cells[5].code, /user_input is not None/);
});

test('user input values are injected into the Python code', () => {
  const cells = Notebook.buildCells('rf', modelsJson.models.rf, INPUTS);
  assert.match(cells[1].code, /user_input = pd\.DataFrame\(\[\[90, 45, 40, 21, 85, 5\.8, 230\]\], columns=FEATURES\)/);
});

test('without input the notebook stays runnable with a None placeholder', () => {
  const cells = Notebook.buildCells('knn', modelsJson.models.knn, null);
  assert.match(cells[1].code, /user_input = None/);
  assert.doesNotMatch(cells[1].code, /pd\.DataFrame\(\[\[/);
});

test('English cells contain no Persian characters', () => {
  const cells = Notebook.buildCells('ensemble', modelsJson.models.ensemble, INPUTS, 'en');
  const all = cells.map((c) => c.title + '\n' + c.code + '\n' + c.output).join('\n');
  assert.equal(/[\u0600-\u06FF]/.test(all), false, 'found Persian characters in the English notebook');
});

test('Persian cells are localised and keep the same Python logic', () => {
  const fa = Notebook.buildCells('rf', modelsJson.models.rf, INPUTS, 'fa');
  const en = Notebook.buildCells('rf', modelsJson.models.rf, INPUTS, 'en');
  assert.match(fa[0].title, /بارگذاری/);
  assert.equal(fa.length, en.length);
  assert.match(fa[2].code, /RandomForestClassifier\(/);
  assert.match(fa[5].code, /user_input is not None/);
});

test('KNN SHAP cell explains the KNN pipeline (not the ensemble)', () => {
  const knn = Notebook.buildCells('knn', modelsJson.models.knn, INPUTS, 'en');
  assert.match(knn[4].code, /explain_fn = model\.predict_proba/);
  assert.doesNotMatch(knn[4].code, /predict_proba if isinstance/);
  const ens = Notebook.buildCells('ensemble', modelsJson.models.ensemble, INPUTS, 'en');
  assert.match(ens[4].code, /explain_fn = predict_proba/);
});

test('MLP training cell uses the paper parameters', () => {
  const mlp = Notebook.buildCells('mlp', modelsJson.models.mlp, INPUTS, 'en');
  assert.match(mlp[2].code, /hidden_layer_sizes=\(10, 30, 50, 25\)/);
  assert.match(mlp[2].code, /alpha=0\.5/);
});
