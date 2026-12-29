"""Train every AgroXAI model on the Crop Recommendation dataset and export
fully client-side-runnable parameters to ../data/models.json.

The exported JSON powers the browser inference engine (js/models.js), so every
prediction, probability, benchmark metric and feature ranking shown in the web
app is produced by the same models trained here.
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "Crop_recommendation.csv"
OUT_PATH = ROOT / "data" / "models.json"

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
RANDOM_STATE = 42
TEST_SIZE = 0.2

CONFIGS = {
    "rf": "RandomForestClassifier(n_estimators=89, max_depth=9, criterion='entropy')",
    "xgb": "XGBClassifier(n_estimators=60, max_depth=6, learning_rate=0.3, subsample=0.9, reg_lambda=1.0, tree_method='hist')",
    "lgbm": "LGBMClassifier(n_estimators=60, num_leaves=31, learning_rate=0.15)",
    "dt": "DecisionTreeClassifier(criterion='gini', max_depth=20, min_samples_split=4)",
    "svm": "Pipeline(StandardScaler, SVC(kernel='rbf', C=10.0, gamma='scale', probability=True))",
    "gnb": "GaussianNB()",
    "knn": "Pipeline(StandardScaler, KNeighborsClassifier(n_neighbors=5, weights='distance'))",
    "mlp": "Pipeline(StandardScaler, MLPClassifier(hidden_layer_sizes=(10,30,50,25), activation='relu', solver='adam', alpha=0.5))",
}

try:
    from xgboost import XGBClassifier  # type: ignore

    HAS_XGB = True
except Exception:  # pragma: no cover
    HAS_XGB = False

try:
    from lightgbm import LGBMClassifier  # type: ignore

    HAS_LGBM = True
except Exception:  # pragma: no cover
    HAS_LGBM = False


# --------------------------------------------------------------------------- #
# Tree exporters
# --------------------------------------------------------------------------- #
def export_classification_tree(tree, n_classes: int):
    """Export a sklearn classification tree as compact node arrays.

    Internal node: [feature, threshold, left_idx, right_idx]
    Leaf node:     [-1, probability_vector, 0, 0]
    """
    nodes = []

    def walk(i: int) -> int:
        if tree.children_left[i] == -1:
            value = np.asarray(tree.value[i][0], dtype=float)
            total = value.sum()
            probs = value / total if total > 0 else np.full(n_classes, 1.0 / n_classes)
            idx = len(nodes)
            nodes.append([-1, [round(float(p), 5) for p in probs], 0, 0])
            return idx
        idx = len(nodes)
        nodes.append([int(tree.feature[i]), round(float(tree.threshold[i]), 4), 0, 0])
        left = walk(tree.children_left[i])
        right = walk(tree.children_right[i])
        nodes[idx][2] = left
        nodes[idx][3] = right
        return idx

    walk(0)
    return nodes


def export_regression_tree(tree, scale: float = 1.0):
    """Export a scalar-leaf regression tree (raw boosting score).

    Internal node: [feature, threshold, left_idx, right_idx]
    Leaf node:     [-1, value, 0, 0]
    """
    nodes = []

    def walk(i: int) -> int:
        if tree.children_left[i] == -1:
            raw = float(tree.value[i][0][0]) * scale
            idx = len(nodes)
            nodes.append([-1, round(raw, 5), 0, 0])
            return idx
        idx = len(nodes)
        nodes.append([int(tree.feature[i]), round(float(tree.threshold[i]), 4), 0, 0])
        left = walk(tree.children_left[i])
        right = walk(tree.children_right[i])
        nodes[idx][2] = left
        nodes[idx][3] = right
        return idx

    walk(0)
    return nodes


def export_sklearn_gbdt(model: GradientBoostingClassifier):
    """GradientBoostingClassifier -> generic gbdt dict (per-class scalar trees)."""
    n_classes = model.n_classes_
    init_probs = np.asarray(model._raw_predict_init(np.zeros((1, model.n_features_in_))))[0]
    lr = float(model.learning_rate)
    per_class = [[] for _ in range(n_classes)]
    for stage in model.estimators_:
        for c in range(n_classes):
            per_class[c].append(export_regression_tree(stage[c].tree_, scale=lr))
    return {
        "type": "gbdt",
        "init": [round(float(v), 5) for v in init_probs],
        "trees": per_class,
    }


def export_xgboost(model, X_example: np.ndarray):
    """XGBClassifier (multi:softprob) -> generic gbdt dict."""
    booster = model.get_booster()
    n_classes = model.n_classes_
    dump = booster.get_dump(dump_format="json")
    per_class = [[] for _ in range(n_classes)]

    def parse(node):
        if "leaf" in node:
            return [-1, round(float(node["leaf"]), 5), 0, 0]
        left = parse(node["children"][0])
        right = parse(node["children"][1])
        return [int(node["split"][1:]), round(float(node["split_condition"]), 4), left, right]

    def finalize(node, nodes):
        idx = len(nodes)
        if node[0] == -1:
            nodes.append(node)
            return idx
        nodes.append([node[0], node[1], 0, 0])
        l = finalize(node[2], nodes)
        r = finalize(node[3], nodes)
        nodes[idx][2] = l
        nodes[idx][3] = r
        return idx

    for t_idx, raw in enumerate(dump):
        tree = json.loads(raw)
        nodes: list = []
        finalize(parse(tree), nodes)
        per_class[t_idx % n_classes].append(nodes)

    # Recover the base margin as margin(x) - sum(tree outputs) on one example.
    example = X_example.reshape(1, -1)
    margin = model.predict(example, output_margin=True)[0]
    contrib = np.zeros(n_classes)
    for c in range(n_classes):
        for nodes in per_class[c]:
            contrib[c] += eval_scalar_tree(nodes, X_example)
    base = [round(float(margin[c] - contrib[c]), 5) for c in range(n_classes)]
    return {"type": "gbdt", "init": base, "trees": per_class}


def export_lightgbm(model, X_example: np.ndarray):
    """LGBMClassifier (multiclass) -> generic gbdt dict."""
    booster = model.booster_
    n_classes = model.n_classes_
    dump = booster.dump_model()
    per_class = [[] for _ in range(n_classes)]

    def build(node):
        if "leaf_value" in node and "split_feature" not in node:
            return [-1, round(float(node["leaf_value"]), 5), 0, 0]
        return [
            int(node["split_feature"]),
            round(float(node["threshold"]), 4),
            build(node["left_child"]),
            build(node["right_child"]),
        ]

    def finalize(node, nodes):
        idx = len(nodes)
        if node[0] == -1:
            nodes.append(node)
            return idx
        nodes.append([node[0], node[1], 0, 0])
        l = finalize(node[2], nodes)
        r = finalize(node[3], nodes)
        nodes[idx][2] = l
        nodes[idx][3] = r
        return idx

    for t_idx, info in enumerate(dump["tree_info"]):
        nodes: list = []
        finalize(build(info["tree_structure"]), nodes)
        per_class[t_idx % n_classes].append(nodes)

    example = X_example.reshape(1, -1)
    margin = booster.predict(example, raw_score=True)[0]
    contrib = np.zeros(n_classes)
    for c in range(n_classes):
        for nodes in per_class[c]:
            contrib[c] += eval_scalar_tree(nodes, X_example)
    base = [round(float(margin[c] - contrib[c]), 5) for c in range(n_classes)]
    return {"type": "gbdt", "init": base, "trees": per_class}


def eval_scalar_tree(nodes, x):
    i = 0
    while nodes[i][0] != -1:
        n = nodes[i]
        i = n[2] if x[n[0]] <= n[1] else n[3]
    return nodes[i][1]


# --------------------------------------------------------------------------- #
# JSON-serialisable model wrappers
# --------------------------------------------------------------------------- #
class EnsembleModel:
    """Average of predict_proba across all trained models (soft voting)."""

    def __init__(self, models):
        self.models = models
        self.classes_ = models[0].classes_

    def predict_proba(self, X):
        probs = np.zeros((len(X), len(self.classes_)))
        for m in self.models:
            probs += m.predict_proba(X)
        return probs / len(self.models)

    def predict(self, X):
        return self.classes_[np.argmax(self.predict_proba(X), axis=1)]


def export_svm(pipe: Pipeline):
    """Export an RBF-kernel SVC in libsvm one-vs-one layout (sparse pairs)."""
    scaler: StandardScaler = pipe.named_steps["scaler"]
    svc: SVC = pipe.named_steps["svm"]
    n_class = len(svc.classes_)
    starts = np.concatenate([[0], np.cumsum(svc.n_support_)])
    n_sv = svc.support_vectors_.shape[0]
    dual = svc.dual_coef_
    pairs = []
    p_idx = 0
    for i in range(n_class):
        for j in range(i + 1, n_class):
            coef = np.zeros(n_sv)
            coef[starts[i]:starts[i + 1]] = dual[j - 1, starts[i]:starts[i + 1]]
            coef[starts[j]:starts[j + 1]] = dual[i, starts[j]:starts[j + 1]]
            nz = np.nonzero(np.abs(coef) > 1e-12)[0]
            pairs.append({
                "i": i,
                "j": j,
                "b": round(float(svc.intercept_[p_idx]), 5),
                "idx": [int(k) for k in nz],
                "c": [round(float(coef[k]), 5) for k in nz],
            })
            p_idx += 1
    prob_a = getattr(svc, "probA_", None)
    prob_b = getattr(svc, "probB_", None)
    return {
        "type": "svm",
        "n_classes": n_class,
        "scaler_mean": [round(float(v), 5) for v in scaler.mean_],
        "scaler_scale": [round(float(v), 5) for v in scaler.scale_],
        "sv": [[round(float(v), 4) for v in row] for row in svc.support_vectors_],
        "pairs": pairs,
        "gamma": round(float(svc._gamma), 7),
        # Platt calibration per pair (same order as `pairs`) for libsvm probability coupling
        "probA": [round(float(v), 5) for v in (prob_a if prob_a is not None else [])],
        "probB": [round(float(v), 5) for v in (prob_b if prob_b is not None else [])],
    }


def export_knn(pipe: Pipeline, X_train: np.ndarray, y_train: np.ndarray):
    scaler: StandardScaler = pipe.named_steps["scaler"]
    knn: KNeighborsClassifier = pipe.named_steps["knn"]
    return {
        "type": "knn",
        "scaler_mean": [round(float(v), 5) for v in scaler.mean_],
        "scaler_scale": [round(float(v), 5) for v in scaler.scale_],
        "k": int(knn.n_neighbors),
        "metric": str(knn.metric),
        "weights": str(knn.weights),
        "X": [[round(float(v), 3) for v in row] for row in scaler.transform(X_train)],
        "y": [int(v) for v in y_train],
    }


def export_mlp(pipe: Pipeline):
    """Export a StandardScaler + MLPClassifier (ReLU hidden layers, softmax output)."""
    scaler: StandardScaler = pipe.named_steps["scaler"]
    mlp: MLPClassifier = pipe.named_steps["mlp"]
    layers = []
    for W, b in zip(mlp.coefs_, mlp.intercepts_):
        layers.append({
            "W": [[round(float(v), 5) for v in row] for row in W],
            "b": [round(float(v), 5) for v in b],
        })
    return {
        "type": "mlp",
        "scaler_mean": [round(float(v), 5) for v in scaler.mean_],
        "scaler_scale": [round(float(v), 5) for v in scaler.scale_],
        "layers": layers,
    }


def export_gnb(gnb: GaussianNB):
    return {
        "type": "gnb",
        "theta": [[round(float(v), 5) for v in row] for row in gnb.theta_],
        "var": [[round(float(v), 5) for v in row] for row in gnb.var_],
        "prior": [round(float(v), 5) for v in gnb.class_prior_],
    }


def benchmark(name, y_true, y_pred):
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="weighted", zero_division=0
    )
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1": round(float(f1), 4),
    }


def main():
    t0 = time.time()
    df = pd.read_csv(DATA_PATH)
    X = df[FEATURES].to_numpy(dtype=float)
    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(df["label"].astype(str))
    classes = [str(c) for c in label_encoder.classes_]
    n_classes = len(classes)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )
    print(f"train={X_train.shape[0]} test={X_test.shape[0]} classes={n_classes}")
    print("xgboost available:", HAS_XGB, "| lightgbm available:", HAS_LGBM)

    # ---- Model definitions ------------------------------------------------- #
    rf = RandomForestClassifier(
        n_estimators=89, max_depth=9, criterion="entropy", random_state=RANDOM_STATE, n_jobs=-1
    )
    dt = DecisionTreeClassifier(
        criterion="gini", splitter="best", max_depth=20, min_samples_split=4,
        random_state=RANDOM_STATE,
    )
    if HAS_XGB:
        xgb_model = XGBClassifier(
            n_estimators=60, max_depth=6, learning_rate=0.3, subsample=0.9,
            colsample_bytree=1.0, reg_lambda=1.0, tree_method="hist",
            random_state=RANDOM_STATE, n_jobs=-1, verbosity=0,
        )
    else:
        xgb_model = GradientBoostingClassifier(
            n_estimators=60, max_depth=4, learning_rate=0.3, random_state=RANDOM_STATE
        )
    if HAS_LGBM:
        lgbm_model = LGBMClassifier(
            n_estimators=60, num_leaves=31, learning_rate=0.15, random_state=RANDOM_STATE,
            n_jobs=-1, verbose=-1,
        )
    else:
        lgbm_model = GradientBoostingClassifier(
            n_estimators=80, max_depth=3, learning_rate=0.2, random_state=RANDOM_STATE
        )
    svm_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("svm", SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=RANDOM_STATE)),
    ])
    knn_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("knn", KNeighborsClassifier(n_neighbors=5, weights="distance", metric="euclidean")),
    ])
    gnb = GaussianNB()
    mlp_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("mlp", MLPClassifier(
            hidden_layer_sizes=(10, 30, 50, 25), activation="relu", solver="adam",
            alpha=0.5, learning_rate="constant", max_iter=4000, random_state=RANDOM_STATE,
        )),
    ])

    fitted = {
        "rf": ("Random Forest", rf),
        "xgb": ("XGBoost", xgb_model),
        "lgbm": ("LightGBM", lgbm_model),
        "dt": ("Decision Tree", dt),
        "svm": ("SVM", svm_pipe),
        "gnb": ("Naive Bayes", gnb),
        "knn": ("KNN", knn_pipe),
        "mlp": ("MLP (paper model)", mlp_pipe),
    }

    exported_models = {}
    proba_by_model = {}

    for key, (display_name, model) in fitted.items():
        model.fit(X_train, y_train)
        proba = model.predict_proba(X_test)
        pred = model.classes_[np.argmax(proba, axis=1)]
        proba_by_model[key] = proba
        metrics = benchmark(key, y_test, pred)
        cm = confusion_matrix(y_test, pred, labels=list(range(n_classes)))
        print(f"{display_name:14s} accuracy={metrics['accuracy']:.4f} f1={metrics['f1']:.4f}")

        # Global feature importance (permutation on the held-out test set)
        imp = permutation_importance(
            model, X_test, y_test, scoring="accuracy", n_repeats=10, random_state=RANDOM_STATE
        )
        importance = [round(float(max(v, 0.0)), 5) for v in imp.importances_mean]

        if key in ("rf", "dt"):
            if key == "rf":
                payload = {
                    "type": "forest",
                    "trees": [export_classification_tree(t.tree_, n_classes) for t in model.estimators_],
                }
            else:
                payload = {
                    "type": "forest",
                    "trees": [export_classification_tree(model.tree_, n_classes)],
                }
        elif key == "xgb":
            payload = export_xgboost(model, X_train[0]) if HAS_XGB else export_sklearn_gbdt(model)
        elif key == "lgbm":
            payload = export_lightgbm(model, X_test[0]) if HAS_LGBM else export_sklearn_gbdt(model)
        elif key == "svm":
            payload = export_svm(model)
        elif key == "knn":
            payload = export_knn(model, X_train, y_train)
        elif key == "mlp":
            payload = export_mlp(model)
        else:
            payload = export_gnb(model)

        exported_models[key] = {
            "key": key,
            "name": display_name,
            "config": CONFIGS.get(key, ""),
            "metrics": metrics,
            "importance": importance,
            "confusion": cm.tolist(),
            "engine": payload,
        }

    # ---- Ensemble (soft voting) -------------------------------------------- #
    ensemble = EnsembleModel([m for _, m in fitted.values()])
    ens_proba = np.mean(np.stack([proba_by_model[k] for k in fitted], axis=0), axis=0)
    ens_pred = np.argmax(ens_proba, axis=1)
    ens_metrics = benchmark("ensemble", y_test, ens_pred)
    ens_cm = confusion_matrix(y_test, ens_pred, labels=list(range(n_classes)))
    print(f"{'Ensemble':14s} accuracy={ens_metrics['accuracy']:.4f} f1={ens_metrics['f1']:.4f}")

    # permutation importance for the ensemble
    rng = np.random.default_rng(RANDOM_STATE)
    base_acc = accuracy_score(y_test, ens_pred)
    ens_importance = []
    for f in range(len(FEATURES)):
        drops = []
        for _ in range(10):
            X_perm = X_test.copy()
            X_perm[:, f] = rng.permutation(X_perm[:, f])
            p = np.mean(
                np.stack(
                    [
                        m.predict_proba(X_perm)
                        for _, m in fitted.values()
                    ],
                    axis=0,
                ),
                axis=0,
            )
            drops.append(base_acc - accuracy_score(y_test, np.argmax(p, axis=1)))
        ens_importance.append(round(float(max(np.mean(drops), 0.0)), 5))

    exported_models["ensemble"] = {
        "key": "ensemble",
        "name": "All Models Ensemble",
        "config": "Soft-voting: mean of predict_proba() over the 8 trained models",
        "members": list(fitted.keys()),
        "metrics": ens_metrics,
        "importance": ens_importance,
        "confusion": ens_cm.tolist(),
        "engine": {"type": "ensemble", "members": list(fitted.keys()), "weights": [1 / len(fitted)] * len(fitted)},
    }

    # ---- Validation vectors for the JavaScript inference engine ------------- #
    n_val = min(120, len(X_test))
    val_idx = rng.choice(len(X_test), size=n_val, replace=False)
    expected = {}
    for key, (_, model) in fitted.items():
        expected[key] = [int(v) for v in model.predict(X_test[val_idx])]
    expected["ensemble"] = [int(v) for v in ens_pred[val_idx]]

    # ---- Dataset statistics ------------------------------------------------- #
    df_stats = df.copy()
    crop_stats = {}
    for crop in classes:
        sub = df_stats[df_stats["label"] == crop]
        crop_stats[crop] = {
            "count": int(len(sub)),
            "means": {f: round(float(sub[f].mean()), 2) for f in FEATURES},
            "min": {f: round(float(sub[f].min()), 2) for f in FEATURES},
            "max": {f: round(float(sub[f].max()), 2) for f in FEATURES},
        }
    feature_stats = {}
    for f in FEATURES:
        s = df_stats[f]
        feature_stats[f] = {
            "min": round(float(s.min()), 2),
            "max": round(float(s.max()), 2),
            "mean": round(float(s.mean()), 2),
            "std": round(float(s.std()), 2),
            "q25": round(float(s.quantile(0.25)), 2),
            "q75": round(float(s.quantile(0.75)), 2),
        }
    corr = df_stats[FEATURES].corr().round(3).to_numpy().tolist()

    metrics_by_model = {key: exported_models[key]["metrics"] for key in exported_models}
    model_names = {key: exported_models[key]["name"] for key in exported_models}

    payload = {
        "meta": {
            "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "dataset": "Crop_recommendation.csv",
            "n_samples": int(len(df)),
            "n_train": int(len(X_train)),
            "n_test": int(len(X_test)),
            "test_size": TEST_SIZE,
            "random_state": RANDOM_STATE,
            "n_features": len(FEATURES),
            "n_classes": n_classes,
            "features": FEATURES,
            "labels": classes,
            "feature_stats": feature_stats,
            "cell_means": [round(float(X[:, i].mean()), 4) for i in range(len(FEATURES))],
            "correlations": corr,
            "crop_stats": crop_stats,
            "xgb_available": HAS_XGB,
            "lgbm_available": HAS_LGBM,
            "metrics": metrics_by_model,
            "model_names": model_names,
        },
        "validation": {
            "X": [[round(float(v), 6) for v in row] for row in X_test[val_idx]],
            "y": [int(v) for v in y_test[val_idx]],
            "expected": expected,
        },
        "models": exported_models,
    }

    OUT_PATH.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    META_PATH = ROOT / "data" / "meta.json"
    META_PATH.write_text(json.dumps({"meta": payload["meta"]}, separators=(",", ":")), encoding="utf-8")
    size_mb = OUT_PATH.stat().st_size / 1e6
    print(f"Wrote {OUT_PATH} ({size_mb:.2f} MB) and data/meta.json in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
