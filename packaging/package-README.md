# AgroXAI — Jupyter Notebook Package

This package contains everything needed to run the AgroXAI algorithms locally in Jupyter:

```
AgroXAI_Jupyter_Package/
├── AgroXAI_Notebook.ipynb        # full pipeline: load → split → train 8 models → benchmark → SHAP → predict your field
├── README.md                     # this file
├── requirements.txt              # Python dependencies
├── data/
│   └── Crop_recommendation.csv   # 2,200 samples × 7 features × 22 crops (Kaggle)
└── python/
    └── train_and_export.py       # training/export script used by the web platform
```

## Run

```bash
python -m venv .venv
# Windows:  .venv\Scripts\activate
# macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
jupyter notebook AgroXAI_Notebook.ipynb
```

The notebook loads `data/Crop_recommendation.csv` relative to the folder where it is started,
so launch Jupyter from the extracted package root.

## What the notebook does

1. **Imports & dataset loading** — `pandas`, `numpy`; dataset shape `(2200, 8)`; 22 crops.
2. **Preprocessing** — `LabelEncoder` on the crop target + stratified 80/20 train/test split
   (`random_state=42`, 1,760 train / 440 test).
3. **Training** — Random Forest, XGBoost, LightGBM, Decision Tree, RBF-SVM, Gaussian Naive Bayes,
   KNN, the paper’s MLP and a soft-voting ensemble (mean of predicted probabilities).
4. **Benchmarking** — Accuracy, weighted Precision/Recall/F1 and a 22×22 confusion matrix.
5. **Explainable AI (XAI)** — `shap.TreeExplainer` for tree ensembles and `shap.KernelExplainer`
   for the other models, highlighting the features driving the recommendation.
6. **Single prediction** — e.g. Rasht (humid, acidic) → rice with the ensemble probability.
7. **Your own field** — set `user_input` in Step 2 and run the last cell to predict your field.

## Reference

Turgut, Ö., Kök, İ., Özdemir, S. *AgroXAI: Explainable AI-Driven Crop Recommendation System for
Agriculture 4.0*. IEEE BigData 2024 · arXiv:2412.16196 (CC BY 4.0).
Dataset: Kaggle *Crop Recommendation Dataset* (2,200 rows, 7 features, 22 crops).
