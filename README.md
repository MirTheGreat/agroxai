# AgroXAI v5 — Interactive Explainable Crop Recommendation Platform

**Live site:** https://mirthegreat.github.io/agroxai/ · **Repository:** https://github.com/MirTheGreat/agroxai

Interactive, **offline-capable**, **bilingual (FA / EN)** web platform that rebuilds the research paper
**"AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0"**
(Ö. Turgut, İ. Kök, S. Özdemir — IEEE BigData 2024 · [arXiv:2412.16196](https://arxiv.org/abs/2412.16196)).

All machine-learning models run **client-side in the browser** — no Python server at runtime. Every asset
(Chart.js, highlight.js, pdf.js, Vazirmatn fonts, icons) is local, so there are **zero third-party requests**.

---

## Quick start

```bash
python -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

On Windows, double-click **`start.bat`** (validates Python, starts the server, opens the browser).
Run `start.bat lan` to also allow phones/tablets on the same Wi-Fi to open the site.

> Opening `index.html` directly via `file://` does not work because browsers block `fetch()` of local
> JSON files — always use the local server (or the GitHub Pages URL).

**Publish online:** see [`DEPLOY.md`](DEPLOY.md) (GitHub Pages) — includes a one-command
`publish-to-github.ps1` helper and manual upload instructions. `.nojekyll` and `.gitignore` are included.

---

## Pages (multi-page, shared shell + FA/EN switch)

The header of every page carries the navigation and the **FA | EN** language switch; the chosen language
is stored in `localStorage` and applies to every page you open afterwards (`?lang=en` / `?lang=fa` also works).

| Page | File | Content |
|---|---|---|
| **Home** | `index.html` | Platform goal, farmer guide (7 inputs, 4 steps, notes, glossary) and cards linking to every section. Loads only the small `data/meta.json`. |
| **Prediction Engine** | `engine.html` | Starts empty (no pre-filled paper data). 7 inputs or file upload, 8 algorithms + Ensemble, live 8-model vote strip, SHAP (bar/waterfall, class & baseline selectors), local sensitivity curves, counterfactuals (Web Worker), agronomic reasoning, CSV/JSON export, share link and a plain-language **Overall Summary**. |
| **Iran Cities** | `cities.html` | 8 Iranian climate samples (Rasht, Shiraz, Isfahan, Yazd, Ahvaz, Gorgan, Tabriz, Kerman) — click a city for its analysis (ensemble prediction, top crops, SHAP, counterfactuals) and the paper’s Table III results side by side. Values are explicitly labelled as approximate illustrative samples. |
| **Research & Paper Results** | `research.html` | Paper summary, dataset spec, paper accuracy chart, benchmarks for all 8 models + Ensemble, 22×22 confusion matrix, paper-vs-live transparency table (Table I & III), per-crop statistics. |
| **Python Code** | `code.html` | IDE-style notebook (title bar, tabs, explorer, line numbers, highlighting, copy) with 6 cells for the selected algorithm. The farmer’s latest inputs are injected into `user_input = pd.DataFrame([[...]])`; cell 6 predicts their field. Fully localised (Persian or English comments). |
| **Crop Encyclopedia** | `crops.html` | 22 crop cards with typical feature ranges + “apply average & open engine”. |
| **Data & Downloads** | `data.html` | Dataset, article summary + full text, original PDF, trained models, notebook, training script and the one-click `.zip` package (lazy-built in the browser). |
| **404** | `404.html` | Friendly not-found page for GitHub Pages. |

---

## Project structure

```
AgroXAI/
├── index.html, engine.html, cities.html, research.html, code.html, crops.html, data.html, 404.html
├── css/styles.css              # glassmorphism agritech theme, RTL/LTR, print, a11y
├── js/
│   ├── i18n.js                 # complete FA/EN dictionary (≈300 keys) + language switch
│   ├── content.js              # crop dictionary, feature metadata, 8 Iranian city samples
│   ├── parsers.js              # CSV / JSON / Markdown / key-value upload parsers (shared with tests)
│   ├── engine.js               # client-side inference for 8 models + ensemble, exact Shapley, counterfactuals
│   ├── cf-worker.js            # Web Worker for the counterfactual search (main-thread fallback included)
│   ├── notebook.js             # language-aware Jupyter cells (shared with the .ipynb)
│   ├── notebook-view.js        # IDE-style renderer
│   ├── zip.js                  # dependency-free ZIP writer
│   ├── bundle-data.js          # embedded notebook + dataset + scripts (lazy-loaded on download)
│   ├── shell.js                # header/footer, language switch, page-aware data loading, helpers
│   └── app.js                  # page logic
├── assets/
│   ├── fonts/                  # Vazirmatn woff2 (local)
│   ├── icons/icon-192.png, icon-512.png, assets/icon.svg
├── vendor/                     # Chart.js, highlight.js, pdf.js (all local)
├── data/
│   ├── Crop_recommendation.csv # real Kaggle dataset — 2,200 rows × 7 features × 22 crops
│   ├── AgroXAI_Article.md      # structured article summary (abstract, methods, tables, citation)
│   ├── AgroXAI_FullText.md     # full paper text converted from the arXiv HTML (40 KB)
│   ├── paper.json              # structured paper metadata used by the UI
│   ├── meta.json               # lightweight metadata + metrics (loaded by the home page)
│   ├── models.json             # trained parameters (all models) + metrics + 120-sample validation set
│   └── AgroXAI_Notebook.ipynb  # runnable Jupyter notebook (English, 6 code cells)
├── source/                     # arxiv_2412.16196.pdf / .html / .txt
├── python/train_and_export.py  # trains all 8 models + ensemble, exports models.json & meta.json
├── scripts/
│   ├── build_notebook.js       # regenerates the .ipynb from js/notebook.js
│   ├── build_fulltext.js       # regenerates AgroXAI_FullText.md from the arXiv text dump
│   ├── build_bundle_data.js    # regenerates js/bundle-data.js (ZIP payload)
│   ├── verify.py               # Python ↔ models.json parity check (retrains from scratch)
│   └── verify_target.py        # chosen-target verification for all models + ensemble
├── tests/                      # node:test suite (engine, parsers, notebook, i18n, site integrity, ZIP)
├── packaging/package-README.md # README shipped inside the downloaded ZIP
├── manifest.webmanifest, sw.js # PWA manifest + service worker (network-first for pages/JSON)
├── DEPLOY.md, publish-to-github.ps1, start.bat, .nojekyll, .gitignore
└── requirements.txt, package.json
```

---

## Models (8 algorithms + soft-voting Ensemble)

`python/train_and_export.py` trains every classifier (stratified 80/20 split, `random_state=42`
→ 1,760 train / 440 test) and exports the exact learned parameters to `data/models.json`:

- **Random Forest / Decision Tree** — full tree structures
- **XGBoost / LightGBM** — all boosted trees per class + base margins (raw score → softmax)
- **SVM** — RBF support vectors, sparse one-vs-one pairs (231), γ, scaler and Platt calibration
  (`probA_`, `probB_`). `js/engine.js` implements libsvm’s pairwise sigmoid + Wu–Lin–Weng coupling:
  JS probabilities match `SVC.predict_proba()` (**argmax 120/120, MAE ≈ 1.1 × 10⁻⁶**).
- **Gaussian Naive Bayes** — priors, per-class means and variances
- **KNN** — scaled training vectors, k=5, distance weights `1/d`
- **MLP (the paper’s 6th model)** — `hidden_layer_sizes=(10, 30, 50, 25)`, ReLU, Adam, `alpha=0.5`;
  exported as scaled weight matrices, matching the paper’s Table I parameters.
- **Ensemble (default)** — soft voting: mean of the 8 probability vectors
- **SHAP** — exact Shapley values over all 2⁷ = 128 feature coalitions (dataset-mean or crop-mean baseline, any class)
- **Counterfactuals** — minimal feasible perturbation (≤ 3 features) making an alternative crop the
  top choice at ≥ 55% confidence; runs in a Web Worker with a main-thread fallback.

### Live re-trained metrics (test set, 440 samples)

| Model | Accuracy | Precision | Recall | F1 |
|---|---|---|---|---|
| All Models Ensemble (default) | 99.32% | 99.37% | 99.32% | 99.32% |
| Random Forest | **99.55%** | 99.57% | **99.55%** | **99.55%** |
| Gaussian Naive Bayes | **99.55%** | **99.59%** | **99.55%** | 99.54% |
| MLP (paper model) | 99.09% | 99.19% | 99.09% | 99.09% |
| XGBoost | 98.86% | 98.94% | 98.86% | 98.85% |
| LightGBM | 98.86% | 98.94% | 98.86% | 98.86% |
| SVM (RBF, calibrated) | 98.86% | 98.96% | 98.86% | 98.87% |
| KNN | 98.18% | 98.29% | 98.18% | 98.16% |
| Decision Tree | 97.95% | 98.06% | 97.95% | 97.94% |

The paper’s reported metrics (RF 99.24% best, MLP 95.61%) are shown separately in the Research page and
the transparency table — they are never mixed with the live numbers.

---

## What changed in v5 (review fixes)

**Correctness / bugs**
- Percent sign and list separators are now language-aware (`%` and `,` in English, `٪` and `،` in Persian);
  the English site contains no Persian characters (verified by tests + headless render).
- The downloaded notebook (`data/AgroXAI_Notebook.ipynb` and the ZIP) now has the same **6 code cells** as
  the web IDE, including “Cell 6 — Prediction for your field”.
- The KNN SHAP cell now explains the **KNN pipeline** (`model.predict_proba`), not the ensemble.
- Notebook code and comments are fully localised (Persian in FA mode, English in EN mode).
- Partial URL parameters (`?N=90&P=45`) are applied so a farmer can complete the rest.
- `cityField` fixed; dead code removed (`agroxai_pending_crop`, duplicate i18n line, unused `prevNext`,
  dead `#homeBestAcc`, dead `scoring` line in the training script, unused variable in `verify_target.py`).
- Home “best accuracy” is computed from live metrics instead of being hard-coded.
- Benchmark table and dataset-statistics headers are translated (no English-only headers on the FA page).
- `start.bat` rejects the Microsoft Store Python stub (`python -c "import sys"` check) and supports `lan` mode.

**Additions / improvements**
- **MLP** (paper’s 6th model) added to training, export, JS engine, benchmarks, transparency table, notebook and UI.
- **Full paper text** (`data/AgroXAI_FullText.md`) generated from the arXiv HTML text and listed on the Data page.
- **Performance:** pages load only what they need (`home` → `meta.json`; `data` → no data; others → `models.json`);
  `bundle-data.js` is lazy-loaded on download; counterfactuals run in a Web Worker.
- **PWA:** PNG icons 192/512 added to the manifest; service worker now uses network-first for pages and JSON
  (so retrained models/updated pages reach users) and cache-first for static assets.
- **Accessibility:** skip-to-content link, Escape closes the mobile menu, translated nav/language labels,
  focus-visible styles.
- **Tests:** 36 automated tests (was 19) — adds MLP engine test, notebook language/KNN/MLP tests,
  i18n key-parity & English-purity tests, HTML link/duplicate-id/offline/SW/manifest tests.
- **Docs & deployment:** README rewritten, `DEPLOY.md`, `404.html`, `.nojekyll`, `.gitignore`,
  `publish-to-github.ps1`, `package.json` scripts (`build:all`, `build:fulltext`, …).

---

## Verification

```bash
npm test                                          # 36 node:test checks
.venv/Scripts/python.exe scripts/verify.py        # Python retraining == models.json validation
.venv/Scripts/python.exe scripts/verify_target.py # chosen-target check (grapes row + Shiraz preset)
```

| Check | Result |
|---|---|
| JS engine == Python on 120 validation samples, all 9 model keys (8 models + ensemble) | 120/120 each |
| MLP exported layers | 7→10→30→50→25→22, validation 120/120 |
| SVM calibration (231 pairs, libsvm coupling) | argmax 120/120, MAE ≈ 1.1e-6 |
| SHAP efficiency `Σφ = f(x) − base` | exact (< 1e-9) for every model |
| Counterfactual feasibility | argmax == target, within dataset bounds, all model types |
| i18n | FA/EN key sets identical, every HTML/JS key exists, EN strings free of Persian characters |
| Site integrity | all local links exist, no duplicate ids, no external requests, SW assets & manifest icons exist |
| ZIP package | valid archive, contains notebook + dataset + requirements + training script |
| Pages (FA & EN) | 7 pages render with 0 console errors; EN engine analysis has 0 Persian tokens |

---

## Regenerate assets after changes

```bash
.venv/Scripts/python.exe python/train_and_export.py   # models.json + meta.json (re-trains all 8 models)
node scripts/build_notebook.js                        # AgroXAI_Notebook.ipynb
node scripts/build_fulltext.js                        # AgroXAI_FullText.md
node scripts/build_bundle_data.js                     # js/bundle-data.js (ZIP payload)
npm test
```

> `requirements.txt` pins `scikit-learn<1.11` because `SVC(probability=True)` (used for Platt calibration)
> is removed in 1.11; `train_and_export.py` also emits a deprecation warning on 1.10.

---

## Data, citation & integrity

- Dataset: Kaggle *Crop Recommendation Dataset* (2,200 rows, 7 features, 22 crops) — `data/Crop_recommendation.csv`.
  N, P, K are soil ratios as in the paper’s Table II (not kg/ha).
- Article: Turgut, Ö., Kök, İ., Özdemir, S. (2024). *AgroXAI: Explainable AI-Driven Crop Recommendation
  System for Agriculture 4.0.* arXiv:2412.16196 (CC BY 4.0). Summary in `data/AgroXAI_Article.md`,
  full text in `data/AgroXAI_FullText.md`, original PDF in `source/arxiv_2412.16196.pdf`.
- The 8 Iranian city samples are **approximate illustrative values** (not official meteorological normals);
  this is stated on the Cities page. For a real field, use the Prediction Engine.
- All predictions run locally in the browser; no data leaves the machine.
- This tool is a decision aid, not a replacement for a soil test and expert advice.
