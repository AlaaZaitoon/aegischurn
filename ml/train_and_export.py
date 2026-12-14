"""Train 8 churn classification algorithms, benchmark without leakage, and export all artifacts."""
from __future__ import annotations

import argparse
import json
import sys
import time
import warnings
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.exceptions import ConvergenceWarning
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression, RidgeClassifier, SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import (
    GridSearchCV,
    RandomizedSearchCV,
    StratifiedKFold,
    cross_val_predict,
    cross_val_score,
    train_test_split,
)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

warnings.filterwarnings("ignore", category=FutureWarning)

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml.dataset_specs import DatasetId, DatasetSpec, get_dataset_spec, load_dataset_frame  # noqa: E402
from ml.pipeline_components import (  # noqa: E402
    DomainFeatureBuilder,
    ResamplingClassifierWrapper,
    build_preprocessor,
    portable_predict_proba,
)

DATA_PATH = ROOT_DIR / "Churn_Modelling.csv"
ARTIFACTS_DIR = ROOT_DIR / "ml" / "artifacts"
FIGURES_DIR = ARTIFACTS_DIR / "figures"

# Warm Carbon & Mineral Pigment chart palette (per AGENTS.md)
PALETTE = {
    "bg_void": "#0B0B0C",
    "bg_card": "#121214",
    "bg_plate": "#1A1A1D",
    "ink_primary": "#F2F0EC",
    "ink_secondary": "#9A9891",
    "line": "#2B2B30",
    "brass": "#C8A46E",
    "sage": "#3E9B6C",
    "ochre": "#D4943A",
    "vermilion": "#D94E41",
    "steel": "#5B82A6",
    "taupe": "#8C7A6B",
    "olive": "#7D8E54",
    "rosewood": "#9D6B7D",
}

MODEL_COLORS = {
    "gradient_boosting": PALETTE["brass"],
    "random_forest": PALETTE["sage"],
    "svm": PALETTE["steel"],
    "decision_tree": PALETTE["ochre"],
    "knn": PALETTE["taupe"],
    "logreg": PALETTE["vermilion"],
    "sgd": PALETTE["olive"],
    "ridge": PALETTE["rosewood"],
}


def configure_plot_theme() -> None:
    plt.rcParams.update(
        {
            "figure.facecolor": PALETTE["bg_void"],
            "axes.facecolor": PALETTE["bg_card"],
            "axes.edgecolor": PALETTE["line"],
            "axes.labelcolor": PALETTE["ink_secondary"],
            "axes.titlecolor": PALETTE["ink_primary"],
            "xtick.color": PALETTE["ink_secondary"],
            "ytick.color": PALETTE["ink_secondary"],
            "text.color": PALETTE["ink_primary"],
            "grid.color": PALETTE["line"],
            "grid.alpha": 0.55,
            "font.family": "DejaVu Sans",
            "axes.titlesize": 12,
            "axes.titleweight": "bold",
            "axes.labelsize": 10,
            "legend.facecolor": PALETTE["bg_plate"],
            "legend.edgecolor": PALETTE["line"],
        }
    )


def _to_python(val: Any) -> Any:
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    if isinstance(val, (np.bool_,)):
        return bool(val)
    return val


def _clean_params(params: dict[str, Any]) -> dict[str, Any]:
    cleaned: dict[str, Any] = {}
    for k, v in params.items():
        short = k.replace("clf__estimator__estimator__", "").replace("clf__estimator__", "").replace("clf__", "")
        cleaned[short] = _to_python(v)
    return cleaned


def _make_pipeline(
    estimator: Any,
    use_engineered: bool,
    use_smote: bool = False,
    scaler_type: str = "standard",
    dataset_id: str = "eu_retail",
) -> Pipeline:
    return Pipeline(
        steps=[
            ("fe", DomainFeatureBuilder(enabled=use_engineered, dataset_id=dataset_id)),
            ("prep", build_preprocessor(use_engineered=use_engineered, scaler_type=scaler_type, dataset_id=dataset_id)),
            ("clf", ResamplingClassifierWrapper(estimator=estimator, use_smote=use_smote, random_state=42)),
        ]
    )


def _extract_grid_rankings(search: Any, top_k: int = 5) -> list[dict[str, Any]]:
    res = search.cv_results_
    order = np.argsort(res["rank_test_score"], kind="mergesort")
    ranked: list[dict[str, Any]] = []
    for idx in order[:top_k]:
        ranked.append(
            {
                "rank": int(res["rank_test_score"][idx]),
                "params": _clean_params(res["params"][idx]),
                "mean_cv_auc": round(float(res["mean_test_score"][idx]), 4),
                "std_cv_auc": round(float(res["std_test_score"][idx]), 4),
            }
        )
    return ranked


def _run_dummy_baseline(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
) -> dict[str, Any]:
    dummy = DummyClassifier(strategy="most_frequent", random_state=42)
    dummy.fit(X_train, y_train)
    proba = dummy.predict_proba(X_test)[:, 1]
    metrics = _compute_metrics(y_test, proba, threshold=0.50)
    return {
        "name": "Dummy Classifier (Most Frequent)",
        "strategy": "most_frequent",
        "accuracy": metrics["accuracy"],
        "precision": metrics["precision"],
        "recall": metrics["recall"],
        "f1": metrics["f1"],
        "roc_auc": metrics["roc_auc"],
        "confusion_matrix": metrics["confusion_matrix"],
    }


def _run_scaling_ablation(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    cv: StratifiedKFold,
    use_engineered: bool,
    dataset_id: str = "eu_retail",
) -> list[dict[str, Any]]:
    experiments = [
        ("logreg", "Logistic Regression (max_iter=100)", lambda: LogisticRegression(max_iter=100, random_state=42)),
        ("sgd", "SGD Classifier (max_iter=100)", lambda: SGDClassifier(loss="log_loss", max_iter=100, tol=1e-3, random_state=42)),
        ("knn", "KNN (k=5)", lambda: KNeighborsClassifier(n_neighbors=5)),
    ]
    rows: list[dict[str, Any]] = []
    for mid, label, est_fn in experiments:
        for scaler_type in ("none", "minmax", "standard"):
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter("always", ConvergenceWarning)
                pipe = _make_pipeline(
                    est_fn(),
                    use_engineered=use_engineered,
                    use_smote=False,
                    scaler_type=scaler_type,
                    dataset_id=dataset_id,
                )
                cv_auc = float(cross_val_score(pipe, X_train, y_train, cv=cv, scoring="roc_auc", n_jobs=1).mean())
                pipe.fit(X_train, y_train)
                pred = pipe.predict(X_test)
                test_f1 = float(f1_score(y_test, pred, zero_division=0))
                has_conv_warn = any(issubclass(w.category, ConvergenceWarning) for w in caught)

            if mid == "knn":
                note = "Distance invariance restored" if scaler_type != "none" else "Large dollar features dominate Euclidean distance"
            elif has_conv_warn:
                note = "ConvergenceWarning at 100 iters"
            else:
                note = "Converged cleanly"

            rows.append(
                {
                    "model_id": mid,
                    "model_name": label,
                    "scaler": scaler_type,
                    "cv_roc_auc": round(cv_auc, 4),
                    "test_f1": round(test_f1, 4),
                    "converged": not has_conv_warn,
                    "note": note,
                }
            )
    return rows


def _compute_metrics(y_true: np.ndarray, y_proba: np.ndarray, threshold: float) -> dict[str, Any]:
    y_pred = (y_proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    spec = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "specificity": round(spec, 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_proba)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_proba)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_proba)), 4),
        "confusion_matrix": [[int(tn), int(fp)], [int(fn), int(tp)]],
    }


def _downsample_roc(fpr: np.ndarray, tpr: np.ndarray, max_points: int = 75) -> dict[str, list[float]]:
    n = len(fpr)
    if n <= max_points:
        return {"fpr": [round(float(x), 4) for x in fpr], "tpr": [round(float(x), 4) for x in tpr]}
    idx = np.unique(np.linspace(0, n - 1, max_points, dtype=int))
    if idx[0] != 0:
        idx = np.insert(idx, 0, 0)
    if idx[-1] != n - 1:
        idx = np.append(idx, n - 1)
    return {"fpr": [round(float(fpr[i]), 4) for i in idx], "tpr": [round(float(tpr[i]), 4) for i in idx]}


def _export_tree_nodes(tree_obj: Any, is_classifier_tree: bool) -> list[dict[str, Any]]:
    nodes: list[dict[str, Any]] = []
    for i in range(tree_obj.node_count):
        entry: dict[str, Any] = {
            "left": int(tree_obj.children_left[i]),
            "right": int(tree_obj.children_right[i]),
            "feature": int(tree_obj.feature[i]),
            "threshold": float(tree_obj.threshold[i]),
        }
        if is_classifier_tree:
            entry["v0"] = float(tree_obj.value[i, 0, 0])
            entry["v1"] = float(tree_obj.value[i, 0, 1])
        else:
            entry["value"] = float(tree_obj.value[i, 0, 0])
        nodes.append(entry)
    return nodes


def _build_portable_bundle(
    pipelines: dict[str, Pipeline],
    thresholds: dict[str, float],
    use_engineered: bool,
    spec: DatasetSpec,
) -> dict[str, Any]:
    ref_prep = pipelines["gradient_boosting"].named_steps["prep"]
    num_cols = list(spec.numeric_cols) + (list(spec.engineered_continuous_cols) if use_engineered else [])
    bin_cols = list(spec.binary_cols) + (list(spec.engineered_binary_cols) if use_engineered else [])
    cat_cols = list(spec.categorical_cols)
    scaler = ref_prep.named_transformers_["num"]
    encoder = ref_prep.named_transformers_["cat"]

    portable_models: dict[str, Any] = {}

    # 1. Logistic Regression
    lr_clf = pipelines["logreg"].named_steps["clf"].estimator_
    portable_models["logreg"] = {
        "type": "logreg",
        "optimal_threshold": float(thresholds["logreg"]),
        "coef": [float(x) for x in lr_clf.coef_[0]],
        "intercept": float(lr_clf.intercept_[0]),
    }

    # 2. SGD Classifier
    sgd_clf = pipelines["sgd"].named_steps["clf"].estimator_
    portable_models["sgd"] = {
        "type": "sgd",
        "optimal_threshold": float(thresholds["sgd"]),
        "coef": [float(x) for x in sgd_clf.coef_[0]],
        "intercept": float(sgd_clf.intercept_[0]),
    }

    # 3. Calibrated Ridge Classifier (OLS L2 Margin Bridge)
    ridge_clf = pipelines["ridge"].named_steps["clf"].estimator_
    ridge_folds = []
    for cc in ridge_clf.calibrated_classifiers_:
        cal = cc.calibrators[0]
        ridge_folds.append(
            {
                "coef": [float(x) for x in cc.estimator.coef_.ravel()],
                "intercept": float(cc.estimator.intercept_[0]),
                "a": float(cal.a_),
                "b": float(cal.b_),
            }
        )
    portable_models["ridge"] = {
        "type": "ridge_calibrated",
        "optimal_threshold": float(thresholds["ridge"]),
        "folds": ridge_folds,
    }

    # 4. Decision Tree
    dt_clf = pipelines["decision_tree"].named_steps["clf"].estimator_
    portable_models["decision_tree"] = {
        "type": "decision_tree",
        "optimal_threshold": float(thresholds["decision_tree"]),
        "tree": _export_tree_nodes(dt_clf.tree_, is_classifier_tree=True),
    }

    # 5. Gradient Boosting
    gb_clf = pipelines["gradient_boosting"].named_steps["clf"].estimator_
    prior = gb_clf.init_.class_prior_
    portable_models["gradient_boosting"] = {
        "type": "gradient_boosting",
        "optimal_threshold": float(thresholds["gradient_boosting"]),
        "initial_score": float(np.log(prior[1] / prior[0])),
        "learning_rate": float(gb_clf.learning_rate),
        "trees": [_export_tree_nodes(est.tree_, is_classifier_tree=False) for est in gb_clf.estimators_[:, 0]],
    }

    return {
        "dataset_id": spec.dataset_id,
        "use_engineered": bool(use_engineered),
        "feature_set": spec.engineered_feature_set_name if use_engineered else spec.raw_feature_set_name,
        "raw_columns": list(spec.raw_feature_cols),
        "numeric": {
            "names": num_cols,
            "means": {name: float(scaler.mean_[i]) for i, name in enumerate(num_cols)},
            "scales": {name: float(scaler.scale_[i]) for i, name in enumerate(num_cols)},
        },
        "binary_names": bin_cols,
        "categorical_names": cat_cols,
        "categories": {
            name: [str(v) for v in vals] for name, vals in zip(cat_cols, encoder.categories_)
        },
        "models": portable_models,
    }


def _generate_eda_figures(
    X: pd.DataFrame,
    y: pd.Series,
    figures_dir: Path,
    spec: DatasetSpec,
) -> None:
    df = X.copy()
    df["Exited"] = y.to_numpy()
    total_n = len(df)

    if spec.dataset_id == "us_credit":
        # Figure 1: Cardholder retention vs exit rate by Card Category
        fig, axes = plt.subplots(1, 2, figsize=(11, 4.4))
        counts = df["Exited"].value_counts().sort_index()
        bars0 = axes[0].bar(["Retained (0)", "Exited (1)"], counts.values, color=[PALETTE["sage"], PALETTE["vermilion"]], width=0.52)
        axes[0].set_title(f"Cardholder Retention vs Card Exit (n = {total_n:,})")
        axes[0].set_ylabel("Customer Count")
        axes[0].grid(axis="y", linestyle="--", alpha=0.4)
        for bar, val in zip(bars0, counts.values):
            axes[0].text(bar.get_x() + bar.get_width() / 2, val + 160, f"{val:,}\n({val / total_n * 100:.1f}%)", ha="center", va="bottom", fontsize=9)
        axes[0].set_ylim(0, max(counts.values) * 1.18)

        tiers = df.groupby("Card_Category")["Exited"].agg(["count", "mean"]).reindex(["Blue", "Silver", "Gold", "Platinum"])
        tier_colors = [PALETTE["steel"], PALETTE["ink_secondary"], PALETTE["brass"], PALETTE["ochre"]]
        bars1 = axes[1].bar(tiers.index, tiers["mean"] * 100, color=tier_colors, width=0.52)
        axes[1].set_title("Exit Rate by Card Tier")
        axes[1].set_ylabel("Card Exit Rate (%)")
        axes[1].grid(axis="y", linestyle="--", alpha=0.4)
        for bar, (_, row) in zip(bars1, tiers.iterrows()):
            axes[1].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 0.7, f"{row['mean'] * 100:.2f}%\n(n={int(row['count']):,})", ha="center", va="bottom", fontsize=9)
        axes[1].set_ylim(0, max(float(tiers["mean"].max()) * 135, 30))
        fig.tight_layout(pad=1.6)
        fig.savefig(figures_dir / "01_eda_churn_distributions.png", dpi=300, bbox_inches="tight")
        plt.close(fig)

        # Figure 2: Transaction count cliff & inactive months spike
        fig, axes = plt.subplots(1, 2, figsize=(11.4, 4.5))
        tx_bins = pd.cut(df["Total_Trans_Ct"], bins=[0, 40, 60, 80, 200], labels=["<=40", "41-60", "61-80", "81+"])
        tx_stats = df.groupby(tx_bins, observed=False)["Exited"].agg(["count", "mean"])
        bars_t = axes[0].bar(tx_stats.index.astype(str), tx_stats["mean"] * 100, color=[PALETTE["vermilion"], PALETTE["ochre"], PALETTE["sage"], PALETTE["sage"]], width=0.55)
        axes[0].set_title("Exit Cliff by Annual Transaction Count")
        axes[0].set_xlabel("Transactions in Last 12 Months")
        axes[0].set_ylabel("Card Exit Rate (%)")
        axes[0].grid(axis="y", linestyle="--", alpha=0.4)
        for bar, (_, row) in zip(bars_t, tx_stats.iterrows()):
            axes[0].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 1.5, f"{row['mean'] * 100:.1f}%\n(n={int(row['count'])})", ha="center", va="bottom", fontsize=8.5)
        axes[0].set_ylim(0, max(float(tx_stats["mean"].max()) * 125, 50))

        inact = df.groupby("Months_Inactive_12_mon")["Exited"].agg(["count", "mean"])
        bars_i = axes[1].bar(inact.index.astype(str), inact["mean"] * 100, color=PALETTE["brass"], width=0.55)
        axes[1].set_title("Exit Rate Across Inactive Months (12m)")
        axes[1].set_xlabel("Inactive Months")
        axes[1].set_ylabel("Card Exit Rate (%)")
        axes[1].grid(axis="y", linestyle="--", alpha=0.4)
        for bar, (_, row) in zip(bars_i, inact.iterrows()):
            axes[1].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 1.2, f"{row['mean'] * 100:.1f}%\n(n={int(row['count'])})", ha="center", va="bottom", fontsize=8)
        axes[1].set_ylim(0, max(float(inact["mean"].max()) * 130, 50))
        fig.tight_layout(pad=1.6)
        fig.savefig(figures_dir / "02_eda_nonlinear_traps.png", dpi=300, bbox_inches="tight")
        plt.close(fig)

        # Figure 3: Correlation heatmap & zero revolving balance spike
        fig, axes = plt.subplots(1, 2, figsize=(12.6, 5.0))
        corr_cols = [
            "Total_Trans_Ct",
            "Total_Trans_Amt",
            "Total_Revolving_Bal",
            "Total_Ct_Chng_Q4_Q1",
            "Total_Relationship_Count",
            "Months_Inactive_12_mon",
            "Contacts_Count_12_mon",
            "Credit_Limit",
            "Avg_Utilization_Ratio",
            "Exited",
        ]
        corr = df[corr_cols].corr()
        cmap = sns.diverging_palette(15, 145, s=65, l=45, as_cmap=True)
        sns.heatmap(corr, ax=axes[0], cmap=cmap, center=0.0, annot=True, fmt=".2f", annot_kws={"size": 7.0}, cbar_kws={"shrink": 0.8})
        axes[0].set_title("Core Credit Numeric Correlations")

        ret_bal = df.loc[df["Exited"] == 0, "Total_Revolving_Bal"] / 1000.0
        att_bal = df.loc[df["Exited"] == 1, "Total_Revolving_Bal"] / 1000.0
        axes[1].hist([ret_bal, att_bal], bins=24, stacked=True, color=[PALETTE["sage"], PALETTE["vermilion"]], label=["Existing", "Attrited"], alpha=0.88)
        axes[1].set_title("Revolving Balance ($k) & Zero Paydown Spike")
        axes[1].set_xlabel("Total Revolving Balance ($ thousands)")
        axes[1].set_ylabel("Cardholders")
        axes[1].legend()
        axes[1].grid(axis="y", linestyle="--", alpha=0.4)
        fig.tight_layout(pad=1.6)
        fig.savefig(figures_dir / "03_correlation_and_zero_balance.png", dpi=300, bbox_inches="tight")
        plt.close(fig)
        return

    # Figure 1: EU Target balance & country exit rates
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4))
    counts = df["Exited"].value_counts().sort_index()
    bars0 = axes[0].bar(["Retained (0)", "Exited (1)"], counts.values, color=[PALETTE["sage"], PALETTE["vermilion"]], width=0.52)
    axes[0].set_title(f"Account Retention vs Exit (n = {total_n:,})")
    axes[0].set_ylabel("Customer Count")
    axes[0].grid(axis="y", linestyle="--", alpha=0.4)
    for bar, val in zip(bars0, counts.values):
        axes[0].text(bar.get_x() + bar.get_width() / 2, val + 160, f"{val:,}\n({val / total_n * 100:.1f}%)", ha="center", va="bottom", fontsize=9)
    axes[0].set_ylim(0, max(counts.values) * 1.18)

    geo = df.groupby("Geography")["Exited"].agg(["count", "mean"]).loc[["France", "Spain", "Germany"]]
    geo_colors = [PALETTE["sage"], PALETTE["ochre"], PALETTE["vermilion"]]
    bars1 = axes[1].bar(geo.index, geo["mean"] * 100, color=geo_colors, width=0.52)
    axes[1].set_title("Exit Rate by Country")
    axes[1].set_ylabel("Exit Rate (%)")
    axes[1].grid(axis="y", linestyle="--", alpha=0.4)
    for bar, (_, row) in zip(bars1, geo.iterrows()):
        axes[1].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 0.9, f"{row['mean'] * 100:.2f}%\n(n={int(row['count']):,})", ha="center", va="bottom", fontsize=9)
    axes[1].set_ylim(0, 42)
    fig.tight_layout(pad=1.6)
    fig.savefig(figures_dir / "01_eda_churn_distributions.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    # Figure 2: Non-linear product trap & age bell peak
    fig, axes = plt.subplots(1, 2, figsize=(11.4, 4.5))
    prod = df.groupby("NumOfProducts")["Exited"].agg(["count", "mean"])
    prod_colors = [PALETTE["ochre"], PALETTE["sage"], PALETTE["vermilion"], PALETTE["vermilion"]]
    bars_p = axes[0].bar(prod.index.astype(str), prod["mean"] * 100, color=prod_colors, width=0.55)
    axes[0].set_title("Non-Linear Exit Spike by Product Count")
    axes[0].set_xlabel("Number of Products")
    axes[0].set_ylabel("Exit Rate (%)")
    axes[0].grid(axis="y", linestyle="--", alpha=0.4)
    for bar, (_, row) in zip(bars_p, prod.iterrows()):
        axes[0].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 2.2, f"{row['mean'] * 100:.1f}%\n(n={int(row['count'])})", ha="center", va="bottom", fontsize=8.5)
    axes[0].set_ylim(0, 118)

    age_bins = pd.cut(df["Age"], bins=[17, 30, 40, 50, 60, 100], labels=["18-30", "31-40", "41-50", "51-60", "61+"])
    age_stats = df.groupby(age_bins, observed=False)["Exited"].agg(["count", "mean"])
    age_colors = [PALETTE["sage"], PALETTE["sage"], PALETTE["ochre"], PALETTE["vermilion"], PALETTE["ochre"]]
    bars_a = axes[1].bar(age_stats.index.astype(str), age_stats["mean"] * 100, color=age_colors, width=0.55)
    axes[1].set_title("Exit Rate Peak Across Age Groups")
    axes[1].set_xlabel("Age Band")
    axes[1].set_ylabel("Exit Rate (%)")
    axes[1].grid(axis="y", linestyle="--", alpha=0.4)
    for bar, (_, row) in zip(bars_a, age_stats.iterrows()):
        axes[1].text(bar.get_x() + bar.get_width() / 2, row["mean"] * 100 + 1.5, f"{row['mean'] * 100:.1f}%\n(n={int(row['count'])})", ha="center", va="bottom", fontsize=8.5)
    axes[1].set_ylim(0, 68)
    fig.tight_layout(pad=1.6)
    fig.savefig(figures_dir / "02_eda_nonlinear_traps.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    # Figure 3: Correlation matrix & bimodal zero balance
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    num_df = df.select_dtypes("number")
    corr = num_df.corr()
    cmap = sns.diverging_palette(15, 145, s=65, l=45, as_cmap=True)
    sns.heatmap(
        corr,
        ax=axes[0],
        cmap=cmap,
        center=0.0,
        annot=True,
        fmt=".2f",
        annot_kws={"size": 7.5},
        cbar_kws={"shrink": 0.8},
    )
    axes[0].set_title("Numeric Feature Correlations")

    retained_bal = df.loc[df["Exited"] == 0, "Balance"] / 1000.0
    exited_bal = df.loc[df["Exited"] == 1, "Balance"] / 1000.0
    axes[1].hist([retained_bal, exited_bal], bins=24, stacked=True, color=[PALETTE["sage"], PALETTE["vermilion"]], label=["Retained", "Exited"], alpha=0.88)
    axes[1].set_title("Balance Distribution ($k) & Zero Spike")
    axes[1].set_xlabel("Balance ($ thousands)")
    axes[1].set_ylabel("Accounts")
    axes[1].legend()
    axes[1].grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout(pad=1.6)
    fig.savefig(figures_dir / "03_correlation_and_zero_balance.png", dpi=300, bbox_inches="tight")
    plt.close(fig)


def _generate_evaluation_figures(
    model_records: list[dict[str, Any]],
    imbalance_rows: list[dict[str, Any]],
    champion_id: str,
    figures_dir: Path,
    holdout_n: int,
) -> None:
    # Figure 4: Overlaid ROC Curves for all 8 models
    fig, ax = plt.subplots(figsize=(8.0, 6.4))
    ax.plot([0, 1], [0, 1], linestyle="--", color=PALETTE["ink_secondary"], linewidth=1.2, label="Random Baseline (AUC = 0.500)")
    for rec in sorted(model_records, key=lambda r: -r["test_metrics_tuned"]["roc_auc"]):
        mid = rec["model_id"]
        auc_v = rec["test_metrics_tuned"]["roc_auc"]
        lw = 2.6 if mid == champion_id else 1.7
        ax.plot(
            rec["roc_curve"]["fpr"],
            rec["roc_curve"]["tpr"],
            color=MODEL_COLORS.get(mid, PALETTE["ink_primary"]),
            linewidth=lw,
            label=f"{rec['name']} (AUC = {auc_v:.4f})",
        )
    ax.set_title(f"ROC Curve Comparison Across Eight Models (Holdout n = {holdout_n:,})")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.grid(True, linestyle="--", alpha=0.4)
    ax.legend(loc="lower right", fontsize=8.5)
    fig.tight_layout(pad=1.5)
    fig.savefig(figures_dir / "04_roc_curves_8_models.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    # Figure 5: 2x4 Confusion Matrices Grid
    fig, axes = plt.subplots(2, 4, figsize=(15.4, 7.6))
    cm_cmap = sns.dark_palette(PALETTE["brass"], as_cmap=True)
    for ax, rec in zip(axes.flat, model_records):
        cm = np.array(rec["test_metrics_tuned"]["confusion_matrix"])
        sns.heatmap(
            cm,
            ax=ax,
            annot=True,
            fmt="d",
            cmap=cm_cmap,
            cbar=False,
            xticklabels=["Pred Stay", "Pred Exit"],
            yticklabels=["Actual Stay", "Actual Exit"],
            annot_kws={"size": 10.5, "weight": "bold"},
        )
        m = rec["test_metrics_tuned"]
        ax.set_title(f"{rec['name']} (tau* = {rec['optimal_threshold']:.2f})\nF1={m['f1']:.3f} | Recall={m['recall']:.3f}", fontsize=9.5)
    fig.suptitle("Holdout Confusion Matrices Across All Eight Models (Calibrated tau*)", fontsize=13, fontweight="bold", y=0.99)
    fig.tight_layout(pad=1.5)
    fig.savefig(figures_dir / "05_confusion_matrices_grid.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    # Figure 6: Champion Feature Importance & Unbalanced vs Balanced Recall
    champ = next(r for r in model_records if r["model_id"] == champion_id)
    fig, axes = plt.subplots(1, 2, figsize=(12.2, 4.8))

    feats = champ["feature_importances"][:10][::-1]
    names = [f["feature"] for f in feats]
    vals = [f["importance"] * 100 for f in feats]
    bars_imp = axes[0].barh(names, vals, color=PALETTE["brass"], height=0.62)
    axes[0].set_title(f"Top Permutation Importance ({champ['name']})")
    axes[0].set_xlabel("Relative Importance (%)")
    axes[0].set_xlim(0, max(vals) * 1.18 if vals else 10.0)
    axes[0].grid(axis="x", linestyle="--", alpha=0.4)
    for bar, v in zip(bars_imp, vals):
        axes[0].text(v + 0.5, bar.get_y() + bar.get_height() / 2, f"{v:.1f}%", va="center", ha="left", fontsize=8, color=PALETTE["ink_secondary"])

    x = np.arange(len(imbalance_rows))
    width = 0.36
    unbal = [r["unbalanced_recall"] * 100 for r in imbalance_rows]
    bal = [r["balanced_recall"] * 100 for r in imbalance_rows]
    labels = [r["name"] for r in imbalance_rows]
    axes[1].bar(x - width / 2, unbal, width, label="Unbalanced (@0.50)", color=PALETTE["ink_secondary"])
    axes[1].bar(x + width / 2, bal, width, label="Balanced (@0.50)", color=PALETTE["sage"])
    axes[1].set_title("Recall Gain From Imbalance Handling")
    axes[1].set_ylabel("Recall (%)")
    axes[1].set_ylim(0, 96)
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(labels, rotation=22, ha="right", fontsize=8.5)
    axes[1].grid(axis="y", linestyle="--", alpha=0.4)
    axes[1].legend(loc="upper right", fontsize=9)
    fig.tight_layout(pad=1.6)
    fig.savefig(figures_dir / "06_feature_importance_and_imbalance.png", dpi=300, bbox_inches="tight")
    plt.close(fig)


def train_dataset(dataset_id: DatasetId) -> None:
    configure_plot_theme()
    spec = get_dataset_spec(dataset_id)
    artifacts_dir = spec.artifacts_dir
    figures_dir = artifacts_dir / "figures"
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)

    X, y_series = load_dataset_frame(dataset_id)
    y = y_series.to_numpy()
    raw_cols = list(spec.raw_feature_cols)

    print(f"\n================ TRAINING [{dataset_id}] ({spec.source_csv_name}, n={len(X):,}, p={len(raw_cols)}) ================")
    _generate_eda_figures(X, y_series, figures_dir, spec)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=42
    )
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    # 1. Feature Engineering Ablation (Strictly inside CV on X_train)
    raw_scores = []
    eng_scores = []
    for base_est in (
        RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1),
        GradientBoostingClassifier(random_state=42),
    ):
        raw_pipe = _make_pipeline(clone(base_est), use_engineered=False, use_smote=False, dataset_id=dataset_id)
        eng_pipe = _make_pipeline(clone(base_est), use_engineered=True, use_smote=False, dataset_id=dataset_id)
        raw_scores.append(float(cross_val_score(raw_pipe, X_train, y_train, cv=cv, scoring="roc_auc").mean()))
        eng_scores.append(float(cross_val_score(eng_pipe, X_train, y_train, cv=cv, scoring="roc_auc").mean()))

    raw_best_auc = round(max(raw_scores), 4)
    eng_best_auc = round(max(eng_scores), 4)
    use_engineered_best = eng_best_auc >= raw_best_auc
    selected_feature_set = spec.engineered_feature_set_name if use_engineered_best else spec.raw_feature_set_name
    print(f"[Ablation:{dataset_id}] {spec.raw_feature_set_name} CV AUC={raw_best_auc:.4f} | {spec.engineered_feature_set_name} CV AUC={eng_best_auc:.4f} -> selected={selected_feature_set}")

    # 1b. Course Sections 5 & 6 Benchmarks: Dummy Baseline & Scaling Ablation
    dummy_baseline = _run_dummy_baseline(X_train, y_train, X_test, y_test)
    scaling_ablation = _run_scaling_ablation(X_train, y_train, X_test, y_test, cv, use_engineered_best, dataset_id=dataset_id)
    print(f"[Dummy] Strategy=most_frequent | Acc={dummy_baseline['accuracy']:.4f} | Recall={dummy_baseline['recall']:.4f} | F1={dummy_baseline['f1']:.4f}")
    print(f"[Scaling Ablation] Recorded {len(scaling_ablation)} Unscaled/MinMaxScaler/StandardScaler evaluations.")

    # 2. Define 8 Benchmark Algorithms (6 original + SGD Classifier & Calibrated Ridge Linear)
    model_specs: list[dict[str, Any]] = [
        {
            "model_id": "logreg",
            "name": "Logistic Regression",
            "family": "Linear Classifier",
            "unbal_est": LogisticRegression(max_iter=1000, random_state=42),
            "bal_est": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42),
            "bal_smote": False,
            "search_est": LogisticRegression(max_iter=1000, random_state=42),
            "search_mode": "grid",
            "param_grid": {
                "clf__estimator__C": [0.05, 0.2, 1.0, 5.0],
                "clf__estimator__class_weight": [None, "balanced"],
                "clf__use_smote": [False, True],
            },
        },
        {
            "model_id": "sgd",
            "name": "SGD Classifier",
            "family": "Stochastic Linear SGD",
            "unbal_est": SGDClassifier(loss="log_loss", max_iter=2000, tol=1e-3, random_state=42),
            "bal_est": SGDClassifier(loss="log_loss", class_weight="balanced", max_iter=2000, tol=1e-3, random_state=42),
            "bal_smote": False,
            "search_est": SGDClassifier(loss="log_loss", max_iter=2000, tol=1e-3, random_state=42),
            "search_mode": "grid",
            "param_grid": {
                "clf__estimator__alpha": [0.0001, 0.001, 0.01],
                "clf__estimator__penalty": ["l2", "elasticnet"],
                "clf__estimator__class_weight": [None, "balanced"],
                "clf__use_smote": [False, True],
            },
        },
        {
            "model_id": "ridge",
            "name": "Ridge Linear (OLS)",
            "family": "Regularized Linear Bridge",
            "unbal_est": CalibratedClassifierCV(RidgeClassifier(alpha=1.0, random_state=42), cv=5, method="sigmoid"),
            "bal_est": CalibratedClassifierCV(RidgeClassifier(alpha=1.0, class_weight="balanced", random_state=42), cv=5, method="sigmoid"),
            "bal_smote": False,
            "search_est": CalibratedClassifierCV(RidgeClassifier(random_state=42), cv=5, method="sigmoid"),
            "search_mode": "grid",
            "param_grid": {
                "clf__estimator__estimator__alpha": [0.1, 1.0, 10.0, 50.0],
                "clf__estimator__estimator__class_weight": [None, "balanced"],
                "clf__use_smote": [False, True],
            },
        },
        {
            "model_id": "knn",
            "name": "K-Nearest Neighbors",
            "family": "Distance-Based",
            "unbal_est": KNeighborsClassifier(n_neighbors=15),
            "bal_est": KNeighborsClassifier(n_neighbors=15, weights="distance"),
            "bal_smote": True,
            "search_est": KNeighborsClassifier(),
            "search_mode": "grid",
            "param_grid": {
                "clf__estimator__n_neighbors": [9, 15, 25],
                "clf__estimator__weights": ["uniform", "distance"],
                "clf__estimator__p": [1, 2],
                "clf__use_smote": [False, True],
            },
        },
        {
            "model_id": "decision_tree",
            "name": "Decision Tree",
            "family": "Single Decision Tree",
            "unbal_est": DecisionTreeClassifier(max_depth=6, min_samples_leaf=20, random_state=42),
            "bal_est": DecisionTreeClassifier(max_depth=6, min_samples_leaf=20, class_weight="balanced", random_state=42),
            "bal_smote": False,
            "search_est": DecisionTreeClassifier(random_state=42),
            "search_mode": "grid",
            "param_grid": {
                "clf__estimator__max_depth": [4, 5, 6, 8],
                "clf__estimator__min_samples_leaf": [15, 30],
                "clf__estimator__criterion": ["gini", "entropy"],
                "clf__estimator__class_weight": [None, "balanced"],
                "clf__use_smote": [False, True],
            },
        },
        {
            "model_id": "svm",
            "name": "SVM (RBF Kernel)",
            "family": "Kernel Margin",
            "unbal_est": CalibratedClassifierCV(SVC(kernel="rbf", C=1.0, random_state=42), cv=3, ensemble=False),
            "bal_est": CalibratedClassifierCV(SVC(kernel="rbf", C=1.0, class_weight="balanced", random_state=42), cv=3, ensemble=False),
            "bal_smote": False,
            "search_est": CalibratedClassifierCV(SVC(kernel="rbf", random_state=42), cv=3, ensemble=False),
            "param_grid": {
                "clf__estimator__estimator__C": [0.8, 2.0, 5.0],
                "clf__estimator__estimator__gamma": ["scale", 0.08],
                "clf__estimator__estimator__class_weight": [None, "balanced"],
            },
            "n_iter": 6,
            "search_jobs": -1,
        },
        {
            "model_id": "random_forest",
            "name": "Random Forest",
            "family": "Bagging Ensemble",
            "unbal_est": RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42, n_jobs=-1),
            "bal_est": RandomForestClassifier(n_estimators=200, max_depth=10, class_weight="balanced", random_state=42, n_jobs=-1),
            "bal_smote": False,
            "search_est": RandomForestClassifier(random_state=42, n_jobs=-1),
            "param_grid": {
                "clf__estimator__n_estimators": [200, 300],
                "clf__estimator__max_depth": [8, 10, 14],
                "clf__estimator__min_samples_leaf": [4, 8],
                "clf__estimator__max_features": ["sqrt", 0.5],
                "clf__estimator__class_weight": ["balanced", "balanced_subsample"],
            },
            "n_iter": 8,
            "search_jobs": 1,
        },
        {
            "model_id": "gradient_boosting",
            "name": "Gradient Boosting",
            "family": "Boosting Ensemble",
            "unbal_est": GradientBoostingClassifier(random_state=42),
            "bal_est": GradientBoostingClassifier(random_state=42),
            "bal_smote": True,
            "search_est": GradientBoostingClassifier(random_state=42),
            "param_grid": {
                "clf__estimator__n_estimators": [120, 160, 200],
                "clf__estimator__learning_rate": [0.04, 0.07, 0.10],
                "clf__estimator__max_depth": [3, 4],
                "clf__estimator__min_samples_leaf": [10, 20],
                "clf__estimator__subsample": [0.85, 1.0],
                "clf__use_smote": [False, True],
            },
            "n_iter": 8,
            "search_jobs": -1,
        },
    ]

    imbalance_comparison: list[dict[str, Any]] = []
    grid_search_rankings: dict[str, list[dict[str, Any]]] = {}
    model_records: list[dict[str, Any]] = []
    fitted_pipelines: dict[str, Pipeline] = {}
    optimal_thresholds: dict[str, float] = {}

    for mspec in model_specs:
        mid = mspec["model_id"]
        print(f"\n--- Training & Tuning [{dataset_id}]: {mspec['name']} ({mid}) ---")

        # A. Unbalanced vs Balanced comparison (@0.50)
        unbal_pipe = _make_pipeline(mspec["unbal_est"], use_engineered=use_engineered_best, use_smote=False, dataset_id=dataset_id)
        unbal_pipe.fit(X_train, y_train)
        unbal_pred = unbal_pipe.predict(X_test)

        bal_pipe = _make_pipeline(mspec["bal_est"], use_engineered=use_engineered_best, use_smote=mspec["bal_smote"], dataset_id=dataset_id)
        bal_pipe.fit(X_train, y_train)
        bal_pred = bal_pipe.predict(X_test)

        imbalance_comparison.append(
            {
                "model_id": mid,
                "name": mspec["name"],
                "unbalanced_recall": round(float(recall_score(y_test, unbal_pred, zero_division=0)), 4),
                "balanced_recall": round(float(recall_score(y_test, bal_pred, zero_division=0)), 4),
                "unbalanced_f1": round(float(f1_score(y_test, unbal_pred, zero_division=0)), 4),
                "balanced_f1": round(float(f1_score(y_test, bal_pred, zero_division=0)), 4),
            }
        )

        # B. 5-Fold Stratified GridSearchCV or RandomizedSearchCV
        base_search_pipe = _make_pipeline(mspec["search_est"], use_engineered=use_engineered_best, use_smote=False, dataset_id=dataset_id)
        jobs = mspec.get("search_jobs", -1)
        if mspec.get("search_mode") == "grid":
            search: Any = GridSearchCV(
                estimator=base_search_pipe,
                param_grid=mspec["param_grid"],
                scoring="roc_auc",
                cv=cv,
                n_jobs=jobs,
                refit=False,
            )
        else:
            search = RandomizedSearchCV(
                estimator=base_search_pipe,
                param_distributions=mspec["param_grid"],
                n_iter=mspec["n_iter"],
                scoring="roc_auc",
                cv=cv,
                random_state=42,
                n_jobs=jobs,
                refit=False,
            )
        search.fit(X_train, y_train)
        best_idx = int(search.best_index_)
        cv_auc_mean = float(search.cv_results_["mean_test_score"][best_idx])
        cv_auc_std = float(search.cv_results_["std_test_score"][best_idx])
        if mspec.get("search_mode") == "grid":
            grid_search_rankings[mid] = _extract_grid_rankings(search, top_k=5)

        best_pipe = clone(base_search_pipe).set_params(**search.best_params_)

        # C. Out-of-Fold threshold tuning strictly on X_train
        oof_proba = cross_val_predict(best_pipe, X_train, y_train, cv=cv, method="predict_proba", n_jobs=jobs)[:, 1]
        best_tau = 0.50
        best_oof_f1 = -1.0
        for tau in np.round(np.arange(0.20, 0.81, 0.01), 2):
            score = float(f1_score(y_train, (oof_proba >= tau).astype(int), zero_division=0))
            if score > best_oof_f1:
                best_oof_f1 = score
                best_tau = float(tau)

        # D. Final fit on full X_train & evaluation on untouched X_test
        t0 = time.perf_counter()
        best_pipe.fit(X_train, y_train)
        train_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        train_proba = best_pipe.predict_proba(X_train)[:, 1]
        train_auc = round(float(roc_auc_score(y_train, train_proba)), 4)

        t1 = time.perf_counter()
        test_proba = best_pipe.predict_proba(X_test)[:, 1]
        infer_ms = round((time.perf_counter() - t1) * 1000.0, 2)

        metrics_def = _compute_metrics(y_test, test_proba, threshold=0.50)
        metrics_tuned = _compute_metrics(y_test, test_proba, threshold=best_tau)
        overfit_gap = round(float(train_auc - metrics_tuned["roc_auc"]), 4)
        fpr_arr, tpr_arr, _ = roc_curve(y_test, test_proba)

        # E. Model-agnostic Permutation Importance across raw inputs
        perm = permutation_importance(
            best_pipe,
            X_test,
            y_test,
            scoring="roc_auc",
            n_repeats=5,
            random_state=42,
            n_jobs=1,
        )
        raw_imp = np.maximum(perm.importances_mean, 0.0)
        total_imp = float(raw_imp.sum()) or 1.0
        feat_imp = sorted(
            [
                {"feature": feat, "importance": round(float(val / total_imp), 4)}
                for feat, val in zip(raw_cols, raw_imp)
            ],
            key=lambda d: -d["importance"],
        )

        fitted_pipelines[mid] = best_pipe
        optimal_thresholds[mid] = best_tau
        model_records.append(
            {
                "model_id": mid,
                "name": mspec["name"],
                "family": mspec["family"],
                "best_params": _clean_params(search.best_params_),
                "optimal_threshold": round(best_tau, 2),
                "cv_roc_auc_mean": round(cv_auc_mean, 4),
                "cv_roc_auc_std": round(cv_auc_std, 4),
                "cv_f1_oof": round(best_oof_f1, 4),
                "train_roc_auc": train_auc,
                "overfit_gap": overfit_gap,
                "test_metrics_default": metrics_def,
                "test_metrics_tuned": metrics_tuned,
                "roc_curve": _downsample_roc(fpr_arr, tpr_arr),
                "feature_importances": feat_imp,
                "train_time_ms": train_ms,
                "inference_time_ms": infer_ms,
            }
        )
        print(
            f"  CV AUC={cv_auc_mean:.4f}±{cv_auc_std:.4f} | Test AUC={metrics_tuned['roc_auc']:.4f} | "
            f"tau*={best_tau:.2f} | F1={metrics_tuned['f1']:.4f} | Recall={metrics_tuned['recall']:.4f} | Acc={metrics_tuned['accuracy']:.4f}"
        )

    champion_rec = max(model_records, key=lambda r: r["test_metrics_tuned"]["roc_auc"])
    champion_id = champion_rec["model_id"]
    print(f"\n[Champion] {champion_rec['name']} ({champion_id}) | Holdout ROC-AUC = {champion_rec['test_metrics_tuned']['roc_auc']:.4f}")

    # 3. Export models.joblib
    joblib_payload = {
        "dataset_id": dataset_id,
        "champion_model_id": champion_id,
        "feature_set": selected_feature_set,
        "use_engineered": bool(use_engineered_best),
        "raw_columns": raw_cols,
        "models": {
            r["model_id"]: {
                "name": r["name"],
                "family": r["family"],
                "pipeline": fitted_pipelines[r["model_id"]],
                "optimal_threshold": r["optimal_threshold"],
            }
            for r in model_records
        },
    }
    joblib.dump(joblib_payload, artifacts_dir / "models.joblib", compress=3)

    # 4. Export & verify portable JSON fallback (logreg, sgd, ridge, decision_tree, gradient_boosting)
    portable_bundle = _build_portable_bundle(
        fitted_pipelines,
        optimal_thresholds,
        use_engineered=use_engineered_best,
        spec=spec,
    )
    sample_rows = X_test.iloc[:50].to_dict(orient="records")
    for p_mid in ("logreg", "sgd", "ridge", "decision_tree", "gradient_boosting"):
        sk_p = fitted_pipelines[p_mid].predict_proba(X_test.iloc[:50])[:, 1]
        pt_p = np.array(portable_predict_proba(portable_bundle, p_mid, sample_rows))
        max_diff = float(np.max(np.abs(sk_p - pt_p)))
        assert max_diff < 1e-4, f"Portable parity mismatch on {dataset_id}/{p_mid}: {max_diff}"
        print(f"  [Parity OK:{dataset_id}] {p_mid}: max_diff = {max_diff:.2e}")
    (artifacts_dir / "models_portable.json").write_text(
        json.dumps(portable_bundle, separators=(",", ":")), encoding="utf-8"
    )

    # 5. Export 50-customer stratified holdout test_cohort.json
    _, cohort_idx = train_test_split(
        np.arange(len(X_test)), test_size=50, stratify=y_test, random_state=42
    )
    cohort_rows: list[dict[str, Any]] = []
    for seq, idx in enumerate(cohort_idx, start=1):
        rec = {col: _to_python(X_test.iloc[idx][col]) for col in raw_cols}
        rec["customer_id"] = f"TEST-{seq:03d}" if dataset_id == "eu_retail" else f"CARD-{seq:03d}"
        rec["actual_exited"] = int(y_test[idx])
        cohort_rows.append(rec)
    (artifacts_dir / "test_cohort.json").write_text(json.dumps(cohort_rows, indent=2), encoding="utf-8")

    # 6. Export benchmark_metrics.json
    df_eda = X.copy()
    df_eda["Exited"] = y
    if dataset_id == "us_credit":
        geo_stats: list[dict[str, Any]] = []
        tier_badges = {
            "Blue": "Core Mass Tier",
            "Silver": "Mid Tier",
            "Gold": "High Credit Line",
            "Platinum": "Low-Volume Peak Churn",
        }
        segment_stats = []
        for tier in ["Blue", "Silver", "Gold", "Platinum"]:
            sub = df_eda[df_eda["Card_Category"] == tier]
            inact_sub = sub[sub["Months_Inactive_12_mon"] >= 3]
            act_sub = sub[sub["Months_Inactive_12_mon"] <= 1]
            segment_stats.append(
                {
                    "key": tier,
                    "label": tier,
                    "count": int(len(sub)),
                    "churn_rate": round(float(sub["Exited"].mean()), 4),
                    "inactive_churn_rate": round(float(inact_sub["Exited"].mean()), 4) if len(inact_sub) else 0.0,
                    "active_churn_rate": round(float(act_sub["Exited"].mean()), 4) if len(act_sub) else 0.0,
                    "mean_trans_ct": round(float(sub["Total_Trans_Ct"].mean()), 1),
                    "mean_credit_limit": round(float(sub["Credit_Limit"].mean()), 0),
                    "mean_utilization": round(float(sub["Avg_Utilization_Ratio"].mean()), 3),
                    "badge": tier_badges[tier],
                }
            )
        prod_stats = [
            {
                "products": int(p),
                "count": int((df_eda["Total_Relationship_Count"] == p).sum()),
                "churn_rate": round(float(df_eda.loc[df_eda["Total_Relationship_Count"] == p, "Exited"].mean()), 4),
            }
            for p in sorted(df_eda["Total_Relationship_Count"].unique())
        ]
        age_bins = pd.cut(df_eda["Customer_Age"], bins=[17, 30, 40, 50, 60, 100], labels=["18-30", "31-40", "41-50", "51-60", "61+"])
        age_band_stats = [
            {
                "band": str(band),
                "count": int((age_bins == band).sum()),
                "churn_rate": round(float(df_eda.loc[age_bins == band, "Exited"].mean()), 4) if int((age_bins == band).sum()) else 0.0,
            }
            for band in ["18-30", "31-40", "41-50", "51-60", "61+"]
        ]
        activity_stats = {
            "inactive_churn": round(float(df_eda.loc[df_eda["Months_Inactive_12_mon"] >= 3, "Exited"].mean()), 4),
            "active_churn": round(float(df_eda.loc[df_eda["Months_Inactive_12_mon"] <= 1, "Exited"].mean()), 4),
        }
    else:
        geo_stats = []
        segment_stats = []
        tier_badges = {
            "France": "Stable market",
            "Germany": "High churn region",
            "Spain": "Moderate baseline",
        }
        for country, lat, lng in [("France", 46.2276, 2.2137), ("Germany", 51.1657, 10.4515), ("Spain", 40.4637, -3.7492)]:
            sub = df_eda[df_eda["Geography"] == country]
            c_rate = round(float(sub["Exited"].mean()), 4)
            inact_r = round(float(sub[sub["IsActiveMember"] == 0]["Exited"].mean()), 4)
            act_r = round(float(sub[sub["IsActiveMember"] == 1]["Exited"].mean()), 4)
            geo_stats.append(
                {
                    "country": country,
                    "count": int(len(sub)),
                    "churn_rate": c_rate,
                    "inactive_churn_rate": inact_r,
                    "active_churn_rate": act_r,
                    "lat": lat,
                    "lng": lng,
                }
            )
            segment_stats.append(
                {
                    "key": country,
                    "label": country,
                    "count": int(len(sub)),
                    "churn_rate": c_rate,
                    "inactive_churn_rate": inact_r,
                    "active_churn_rate": act_r,
                    "badge": tier_badges[country],
                }
            )
        prod_stats = [
            {
                "products": int(p),
                "count": int((df_eda["NumOfProducts"] == p).sum()),
                "churn_rate": round(float(df_eda.loc[df_eda["NumOfProducts"] == p, "Exited"].mean()), 4),
            }
            for p in sorted(df_eda["NumOfProducts"].unique())
        ]
        age_bins = pd.cut(df_eda["Age"], bins=[17, 30, 40, 50, 60, 100], labels=["18-30", "31-40", "41-50", "51-60", "61+"])
        age_band_stats = [
            {
                "band": str(band),
                "count": int((age_bins == band).sum()),
                "churn_rate": round(float(df_eda.loc[age_bins == band, "Exited"].mean()), 4),
            }
            for band in ["18-30", "31-40", "41-50", "51-60", "61+"]
        ]
        activity_stats = {
            "inactive_churn": round(float(df_eda.loc[df_eda["IsActiveMember"] == 0, "Exited"].mean()), 4),
            "active_churn": round(float(df_eda.loc[df_eda["IsActiveMember"] == 1, "Exited"].mean()), 4),
        }

    metrics_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "dataset_id": dataset_id,
            "name": spec.source_csv_name,
            "display_name": spec.display_name,
            "raw_feature_count": len(raw_cols),
            "total_rows": int(len(df_eda)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "churn_rate": round(float(df_eda["Exited"].mean()), 4),
            "missing_values": 0,
            "geography_stats": geo_stats,
            "segment_stats": segment_stats,
            "product_stats": prod_stats,
            "age_band_stats": age_band_stats,
            "activity_stats": activity_stats,
        },
        "champion_model_id": champion_id,
        "ablation": {
            "feature_set_selected": selected_feature_set,
            "raw_10_best_cv_auc": raw_best_auc,
            "engineered_15_best_cv_auc": eng_best_auc,
        },
        "imbalance_comparison": imbalance_comparison,
        "dummy_baseline": dummy_baseline,
        "scaling_ablation": scaling_ablation,
        "grid_search_rankings": grid_search_rankings,
        "models": model_records,
    }
    (artifacts_dir / "benchmark_metrics.json").write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")

    # 7. Export remaining evaluation figures
    _generate_evaluation_figures(model_records, imbalance_comparison, champion_id, figures_dir, holdout_n=len(X_test))
    print(f"\nAll ML artifacts and 6 figures exported cleanly to {artifacts_dir}.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train & export AegisChurn 8-model benchmarks.")
    parser.add_argument(
        "--dataset",
        choices=["all", "eu_retail", "us_credit"],
        default="all",
        help="Dataset target to train and export.",
    )
    args = parser.parse_args()
    targets: list[DatasetId] = ["eu_retail", "us_credit"] if args.dataset == "all" else [args.dataset]  # type: ignore[list-item]
    for did in targets:
        train_dataset(did)


if __name__ == "__main__":
    main()
