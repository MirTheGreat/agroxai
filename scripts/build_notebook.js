/* Builds data/AgroXAI_Notebook.ipynb from js/notebook.js so the notebook and the
 * web inspector always show the exact same code (English edition, 6 code cells). */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const nb = require(path.join(root, 'js', 'notebook.js'));
const modelsJson = JSON.parse(fs.readFileSync(path.join(root, 'data', 'models.json'), 'utf8'));

const cells = [];
function md(text) {
  cells.push({ cell_type: 'markdown', metadata: {}, source: text.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)) });
}
function code(text) {
  cells.push({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: text.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)) });
}

md([
  '# AgroXAI — Explainable AI-Driven Crop Recommendation System for Agriculture 4.0',
  '',
  '**Paper:** Turgut, Kök, Özdemir — IEEE BigData 2024 · [arXiv:2412.16196](https://arxiv.org/abs/2412.16196)',
  '',
  'This notebook reproduces the exact pipeline used by the interactive AgroXAI web platform:',
  '',
  '1. Loading the 2,200-row Crop Recommendation dataset (7 soil/weather features, 22 crops)',
  '2. Label encoding and an 80/20 stratified train-test split (plus an optional `user_input` row for your own field)',
  '3. Training Random Forest, XGBoost, LightGBM, Decision Tree, RBF-SVM, Gaussian Naive Bayes, KNN, the paper’s MLP and a soft-voting ensemble',
  '4. Benchmarking with Accuracy / Precision / Recall / F1 and a confusion matrix',
  '5. Explainable AI with SHAP (TreeExplainer for trees, KernelExplainer for the other models)',
  '6. Predicting the crop for your own field values (`user_input`)',
  '',
  '> Run from the project root so that `data/Crop_recommendation.csv` resolves.',
  '',
  '**Setup**',
  '```bash',
  'pip install -r requirements.txt',
  '```',
  'Required packages: `numpy pandas scikit-learn xgboost lightgbm matplotlib seaborn shap jupyter`.',
  '',
  '_Persian comments are shown in the web platform’s “Python Code” page; this notebook uses English comments._'
].join('\n'));

const enCells = nb.buildCells('ensemble', modelsJson.models.ensemble, null, 'en');
md('## Step 1 — Imports & Dataset Loading');
code(enCells[0].code);
md('## Step 2 — Label Encoding & 80/20 Stratified Split');
code(enCells[1].code);
md('## Step 3 — Train all 8 models and the soft-voting ensemble');
code(enCells[2].code);
md('## Step 4 — Benchmark every model (Accuracy, Precision, Recall, F1)');
code([
  'from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix',
  'import matplotlib.pyplot as plt',
  'import seaborn as sns',
  '',
  'rows = []',
  'for key, m in members.items():',
  '    proba = m.predict_proba(X_test)',
  '    pred = proba.argmax(axis=1)          # encoded class ids, same space as y_test',
  '    prec, rec, f1, _ = precision_recall_fscore_support(y_test, pred, average="weighted", zero_division=0)',
  '    rows.append({"model": key, "accuracy": accuracy_score(y_test, pred), "precision": prec, "recall": rec, "f1": f1})',
  '',
  'ens_proba = predict_proba(X_test)',
  'ens_pred = ens_proba.argmax(axis=1)',
  'prec, rec, f1, _ = precision_recall_fscore_support(y_test, ens_pred, average="weighted", zero_division=0)',
  'rows.append({"model": "ensemble", "accuracy": accuracy_score(y_test, ens_pred), "precision": prec, "recall": rec, "f1": f1})',
  '',
  'bench = pd.DataFrame(rows).sort_values("accuracy", ascending=False).reset_index(drop=True)',
  'print(bench.to_string(index=False))',
  '',
  '# Confusion matrix of the soft-voting ensemble',
  'cm = confusion_matrix(y_test, ens_pred, labels=list(range(len(class_labels))))',
  'plt.figure(figsize=(11, 10))',
  'sns.heatmap(cm, annot=True, fmt="d", cmap="Greens", xticklabels=class_labels, yticklabels=class_labels)',
  'plt.title("Confusion Matrix — All Models Ensemble")',
  'plt.xticks(rotation=90); plt.tight_layout(); plt.show()'
].join('\n'));
md('## Step 4b — 5-fold stratified cross-validation (robustness check)');
code([
  'from sklearn.model_selection import StratifiedKFold, cross_val_score',
  '',
  'cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)',
  'scores = cross_val_score(members["rf"], X, y, cv=cv, scoring="accuracy", n_jobs=-1)',
  'print("Random Forest 5-fold accuracy:", np.round(scores, 4), "| mean:", round(float(scores.mean()), 4))'
].join('\n'));
md('## Step 5 — SHAP explanations');
md('### Tree model (Random Forest) — `shap.TreeExplainer`');
code(nb.buildCells('rf', modelsJson.models.rf, null, 'en')[4].code.replace('TreeExplainer(model)', 'TreeExplainer(members["rf"])'));
md('### Non-tree model (KNN) — `shap.KernelExplainer` (explains the KNN pipeline itself)');
code(nb.buildCells('knn', modelsJson.models.knn, null, 'en')[4].code.replace('explain_fn = model.predict_proba                 # the selected model’s probability function', 'explain_fn = members["knn"].predict_proba       # KNN pipeline probability function'));
md('## Step 6 — Predict a single region and explain it');
code([
  '# Example: Rasht (humid, acidic) — Gilan province, Iran',
  'sample = pd.DataFrame([[90, 45, 40, 21.0, 85.0, 5.8, 230.0]], columns=FEATURES)',
  'proba = predict_proba(sample.to_numpy())[0]',
  'order = proba.argsort()[::-1][:5]',
  'print("Ensemble recommendation:", class_labels[order[0]], f"({proba[order[0]]*100:.1f}%)")',
  'for i in order:',
  '    print(f"  {class_labels[i]:14s} {proba[i]*100:6.2f}%")'
].join('\n'));
md('## Step 7 — Predict your own field (`user_input`)');
md('Set `user_input` in Step 2 (or enter your values on the website and the cell is filled automatically), then run:');
code(enCells[5].code);

const notebook = {
  cells,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.11' },
    title: 'AgroXAI — Crop Recommendation & XAI',
  },
  nbformat: 4,
  nbformat_minor: 5,
};

const out = path.join(root, 'data', 'AgroXAI_Notebook.ipynb');
fs.writeFileSync(out, JSON.stringify(notebook, null, 1) + '\n', 'utf8');
console.log('Wrote', out, 'cells:', cells.length);
