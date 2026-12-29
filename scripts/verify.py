"""Re-trains every model from scratch and verifies that data/models.json
(used by the browser engine) matches the Python implementation exactly.

Run:  .venv/Scripts/python.exe scripts/verify.py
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
        "rf": RandomForestClassifier(n_estimators=89, max_depth=9, criterion="entropy", random_state=42, n_jobs=-1),
        "xgb": XGBClassifier(n_estimators=60, max_depth=6, learning_rate=0.3, subsample=0.9,
                             colsample_bytree=1.0, reg_lambda=1.0, tree_method="hist",
                             random_state=42, n_jobs=-1, verbosity=0),
        "lgbm": LGBMClassifier(n_estimators=60, num_leaves=31, learning_rate=0.15, random_state=42, n_jobs=-1, verbose=-1),
        "dt": DecisionTreeClassifier(criterion="gini", max_depth=20, min_samples_split=4, random_state=42),
        "svm": Pipeline([("scaler", StandardScaler()),
                         ("svm", SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42))]),
        "gnb": GaussianNB(),
        "knn": Pipeline([("scaler", StandardScaler()),
                         ("knn", KNeighborsClassifier(n_neighbors=5, weights="distance", metric="euclidean"))]),
        "mlp": Pipeline([("scaler", StandardScaler()),
                         ("mlp", MLPClassifier(hidden_layer_sizes=(10, 30, 50, 25), activation="relu",
                                               solver="adam", alpha=0.5, learning_rate="constant",
                                               max_iter=4000, random_state=42))]),
    }


def main() -> int:
    models_json = json.loads((ROOT / "data" / "models.json").read_text(encoding="utf-8"))
    df = pd.read_csv(ROOT / "data" / "Crop_recommendation.csv")
    X = df[FEATURES].to_numpy(dtype=float)
    le = LabelEncoder()
    y = le.fit_transform(df["label"].astype(str))
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    models = build_models()
    for m in models.values():
        m.fit(X_train, y_train)

    validation = models_json["validation"]
    Xv = np.array(validation["X"], dtype=float)
    ok = True
    keys = ["rf", "xgb", "lgbm", "dt", "svm", "gnb", "knn", "mlp"]
    probas = {}
    for key in keys:
        pred = models[key].predict(Xv)
        probas[key] = models[key].predict_proba(Xv)
        expected = np.array(validation["expected"][key])
        agree = int((pred == expected).sum())
        status = "OK" if agree == len(expected) else "FAIL"
        if status == "FAIL":
            ok = False
        print(f"{key:5s} python==models.json validation: {agree}/{len(expected)}  [{status}]")

    ens_proba = np.mean(np.stack([probas[k] for k in keys]), axis=0)
    ens_pred = ens_proba.argmax(axis=1)
    exp_ens = np.array(validation["expected"]["ensemble"])
    agree = int((ens_pred == exp_ens).sum())
    if agree != len(exp_ens):
        ok = False
    print(f"{'ensemble':5s} python==models.json validation: {agree}/{len(exp_ens)}  [{'OK' if agree == len(exp_ens) else 'FAIL'}]")

    print("NOTE: JS engine parity is covered by tests/engine.test.js (node --test tests/).")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
