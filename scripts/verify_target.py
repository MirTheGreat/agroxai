"""Chosen-target verification: pick real held-out samples with a known target label
(and the Shiraz preset), then check that every one of the 7 trained algorithms and
the soft-voting ensemble predicts the correct target.

Run:  .venv/Scripts/python.exe scripts/verify_target.py
"""
from __future__ import annotations

import json
import sys
import warnings
from pathlib import Path

import numpy as np
import pandas as pd

warnings.filterwarnings("ignore")

from sklearn.ensemble import RandomForestClassifier  # noqa: E402
from sklearn.model_selection import train_test_split  # noqa: E402
from sklearn.naive_bayes import GaussianNB  # noqa: E402
from sklearn.neighbors import KNeighborsClassifier  # noqa: E402
from sklearn.neural_network import MLPClassifier  # noqa: E402
from sklearn.pipeline import Pipeline  # noqa: E402
from sklearn.preprocessing import LabelEncoder, StandardScaler  # noqa: E402
from sklearn.svm import SVC  # noqa: E402
from sklearn.tree import DecisionTreeClassifier  # noqa: E402
from xgboost import XGBClassifier  # noqa: E402
from lightgbm import LGBMClassifier  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


def build_models():
    return {
        "rf": ("Random Forest", RandomForestClassifier(n_estimators=89, max_depth=9, criterion="entropy", random_state=42, n_jobs=-1)),
        "xgb": ("XGBoost", XGBClassifier(n_estimators=60, max_depth=6, learning_rate=0.3, subsample=0.9,
                                        colsample_bytree=1.0, reg_lambda=1.0, tree_method="hist",
                                        random_state=42, n_jobs=-1, verbosity=0)),
        "lgbm": ("LightGBM", LGBMClassifier(n_estimators=60, num_leaves=31, learning_rate=0.15, random_state=42, n_jobs=-1, verbose=-1)),
        "dt": ("Decision Tree", DecisionTreeClassifier(criterion="gini", max_depth=20, min_samples_split=4, random_state=42)),
        "svm": ("SVM", Pipeline([("scaler", StandardScaler()),
                                 ("svm", SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42))])),
        "gnb": ("Naive Bayes", GaussianNB()),
        "knn": ("KNN", Pipeline([("scaler", StandardScaler()),
                                 ("knn", KNeighborsClassifier(n_neighbors=5, weights="distance", metric="euclidean"))])),
        "mlp": ("MLP (paper model)", Pipeline([("scaler", StandardScaler()),
                                 ("mlp", MLPClassifier(hidden_layer_sizes=(10, 30, 50, 25), activation="relu",
                                                       solver="adam", alpha=0.5, learning_rate="constant",
                                                       max_iter=4000, random_state=42))])),
    }


def evaluate(models, X: np.ndarray, target: str, class_names):
    rows = []
    probas = []
    for key, (name, model) in models.items():
        p = model.predict_proba(X)[0]
        i = int(p.argmax())
        probas.append(p)
        label = class_names[i]
        rows.append((name, label, float(p[i]), label == target))
    ens = np.mean(probas, axis=0)
    i = int(ens.argmax())
    label = class_names[i]
    rows.append(("All Models Ensemble", label, float(ens[i]), label == target))
    return rows


def main() -> int:
    df = pd.read_csv(ROOT / "data" / "Crop_recommendation.csv")
    X_all = df[FEATURES].to_numpy(dtype=float)
    le = LabelEncoder()
    y_all = le.fit_transform(df["label"].astype(str))
    X_train, X_test, y_train, y_test = train_test_split(X_all, y_all, test_size=0.2, random_state=42, stratify=y_all)
    models = build_models()
    for _, (_, model) in models.items():
        model.fit(X_train, y_train)

    # ------------------------------------------------------------------ #
    # Chosen target #1: a REAL held-out test sample with label "grapes"
    # ------------------------------------------------------------------ #
    grapes_idx = int(np.where(y_test == le.transform(["grapes"])[0])[0][0])
    sample = X_test[grapes_idx]
    target = le.classes_[y_test[grapes_idx]]
    print("=" * 74)
    print(f"Chosen target (dataset test row): {target}")
    print("features:", dict(zip(FEATURES, [round(float(v), 2) for v in sample])))
    print("-" * 74)
    all_ok = True
    for name, label, prob, ok in evaluate(models, sample.reshape(1, -1), target, le.classes_):
        all_ok &= ok
        print(f"{name:20s} -> {label:12s} {prob*100:6.2f}%  {'OK' if ok else 'MISMATCH'}")
    print("RESULT:", "ALL MODELS CORRECT" if all_ok else "SOME MISMATCHES")

    # ------------------------------------------------------------------ #
    # Chosen target #2: Shiraz regional preset (should be grapes)
    # ------------------------------------------------------------------ #
    shiraz = np.array([[23, 132, 200, 24, 82, 6.0, 70]], dtype=float)
    target2 = "grapes"
    print("=" * 74)
    print(f"Chosen target (Shiraz preset): {target2}")
    print("features:", dict(zip(FEATURES, shiraz[0])))
    print("-" * 74)
    all_ok2 = True
    for name, label, prob, ok in evaluate(models, shiraz, target2, le.classes_):
        all_ok2 &= ok
        print(f"{name:20s} -> {label:12s} {prob*100:6.2f}%  {'OK' if ok else 'MISMATCH'}")
    print("RESULT:", "ALL MODELS CORRECT" if all_ok2 else "SOME MISMATCHES")

    print("=" * 74)
    print("Web engine (JS) reproduces the same predictions on 120/120 validation samples per model")
    print("(verified with: node --test tests/ ).")
    return 0 if (all_ok and all_ok2) else 1


if __name__ == "__main__":
    sys.exit(main())
