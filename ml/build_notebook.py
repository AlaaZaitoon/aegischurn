"""Build and execute dual Jupyter notebooks aligned to HUE IS Dept Course Sections 1-7."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from jupyter_client import KernelManager

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml.dataset_specs import DatasetId, get_dataset_spec

NOTEBOOK_NAMES: dict[DatasetId, str] = {
    "eu_retail": "aegis_churn_benchmark.ipynb",
    "us_credit": "us_credit_benchmark.ipynb",
}


def _md_cell(text: str) -> dict[str, Any]:
    lines = [line + "\n" for line in text.rstrip("\n").splitlines()]
    if lines:
        lines[-1] = lines[-1].rstrip("\n")
    return {
        "cell_type": "markdown",
        "metadata": {},
        "source": lines,
    }


def _code_cell(code: str) -> dict[str, Any]:
    lines = [line + "\n" for line in code.rstrip("\n").splitlines()]
    if lines:
        lines[-1] = lines[-1].rstrip("\n")
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": lines,
    }


def _execute_notebook_cells(notebook: dict[str, Any], cwd: Path) -> None:
    """Execute all code cells in an isolated Python 3 IPython kernel and embed real outputs."""
    km = KernelManager(kernel_name="python3")
    km.start_kernel(cwd=str(cwd))
    kc = km.client()
    kc.start_channels()
    try:
        kc.wait_for_ready(timeout=30)
        for cell in notebook["cells"]:
            if cell["cell_type"] != "code":
                continue
            code_src = "".join(cell["source"])
            msg_id = kc.execute(code_src)
            outputs: list[dict[str, Any]] = []
            exec_count: int | None = None

            while True:
                msg = kc.get_iopub_msg(timeout=90)
                if msg.get("parent_header", {}).get("msg_id") != msg_id:
                    continue
                mtype = msg["msg_type"]
                content = msg["content"]

                if mtype == "execute_input":
                    exec_count = content.get("execution_count")
                elif mtype == "stream":
                    outputs.append(
                        {
                            "output_type": "stream",
                            "name": content["name"],
                            "text": content["text"].splitlines(keepends=True),
                        }
                    )
                elif mtype == "display_data":
                    outputs.append(
                        {
                            "output_type": "display_data",
                            "data": content.get("data", {}),
                            "metadata": content.get("metadata", {}),
                        }
                    )
                elif mtype == "execute_result":
                    exec_count = content.get("execution_count", exec_count)
                    outputs.append(
                        {
                            "output_type": "execute_result",
                            "execution_count": exec_count,
                            "data": content.get("data", {}),
                            "metadata": content.get("metadata", {}),
                        }
                    )
                elif mtype == "error":
                    outputs.append(
                        {
                            "output_type": "error",
                            "ename": content.get("ename", "Error"),
                            "evalue": content.get("evalue", ""),
                            "traceback": content.get("traceback", []),
                        }
                    )
                    cell["execution_count"] = exec_count
                    cell["outputs"] = outputs
                    raise RuntimeError(
                        f"Notebook cell failed: {content.get('ename')}: {content.get('evalue')}"
                    )
                elif mtype == "status" and content.get("execution_state") == "idle":
                    break

            cell["execution_count"] = exec_count
            cell["outputs"] = outputs
    finally:
        kc.stop_channels()
        km.shutdown_kernel(now=True)


def _format_tables(metrics: dict[str, Any]) -> tuple[str, str, str, dict[str, Any]]:
    dummy = metrics["dummy_baseline"]
    scaling_rows = metrics["scaling_ablation"]
    champion_id = metrics["champion_model_id"]
    models = sorted(metrics["models"], key=lambda m: -m["test_metrics_tuned"]["roc_auc"])
    champion = next(m for m in models if m["model_id"] == champion_id)

    table_rows = [
        "| Algorithm | CV ROC-AUC | Test ROC-AUC | Overfit Gap | Tau* | Accuracy | Precision | Recall | F1-Score |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ]
    for m in models:
        t = m["test_metrics_tuned"]
        gap = m.get("overfit_gap", 0.0)
        mark = " **(Winner)**" if m["model_id"] == champion_id else ""
        table_rows.append(
            f"| {m['name']}{mark} | {m['cv_roc_auc_mean']:.4f} +/- {m['cv_roc_auc_std']:.4f} | "
            f"{t['roc_auc']:.4f} | {gap:+.4f} | {m['optimal_threshold']:.2f} | {t['accuracy']:.4f} | "
            f"{t['precision']:.4f} | {t['recall']:.4f} | {t['f1']:.4f} |"
        )
    table_rows.append(
        f"| *{dummy['name']}* | n/a | {dummy['roc_auc']:.4f} | n/a | 0.50 | "
        f"{dummy['accuracy']:.4f} | {dummy['precision']:.4f} | {dummy['recall']:.4f} | {dummy['f1']:.4f} |"
    )

    scaling_md_rows = [
        "| Model (100 max_iter / k=5) | Preprocessor | 5-Fold CV AUC | Holdout F1 | Solver Status |",
        "| :--- | :--- | :---: | :---: | :--- |",
    ]
    for sr in scaling_rows:
        scaling_md_rows.append(
            f"| {sr['model_name']} | `{sr['scaler']}` | {sr['cv_roc_auc']:.4f} | {sr['test_f1']:.4f} | {sr['note']} |"
        )

    imb_rows = [
        "| Algorithm | Unbalanced Recall (@0.50) | Balanced Recall (@0.50) | Unbalanced F1 | Balanced F1 |",
        "| :--- | :---: | :---: | :---: | :---: |",
    ]
    for ir in metrics["imbalance_comparison"]:
        imb_rows.append(
            f"| {ir['name']} | {ir['unbalanced_recall']:.4f} | {ir['balanced_recall']:.4f} | "
            f"{ir['unbalanced_f1']:.4f} | {ir['balanced_f1']:.4f} |"
        )

    return "\n".join(table_rows), "\n".join(scaling_md_rows), "\n".join(imb_rows), champion


def build_cells(dataset_id: DatasetId, metrics: dict[str, Any]) -> list[dict[str, Any]]:
    spec = get_dataset_spec(dataset_id)
    ds = metrics["dataset"]
    ablation = metrics["ablation"]
    comparison_table_md, scaling_table_md, imbalance_table_md, champion = _format_tables(metrics)

    is_credit = dataset_id == "us_credit"
    rel_artifacts = "Path('ml') / 'artifacts' / 'us_credit'" if is_credit else "Path('ml') / 'artifacts'"
    rel_data_file = "Path('ml') / 'data' / 'BankChurners.csv'" if is_credit else "Path('Churn_Modelling.csv')"

    if is_credit:
        title_md = (
            "# Credit Card Churn Prediction: 8-Algorithm Course Benchmark\n\n"
            "**Institution:** Horus University in Egypt (HUE), Faculty of Artificial Intelligence  \n"
            "**Department & Course:** Intelligent Systems (IS) · Machine Learning  \n"
            "**Project:** AegisChurn Dual-Dataset Engine (Binary Classification · Sections 1-7)  \n"
            "**Dataset:** `BankChurners.csv` (`10,127` US credit cardholders, `19` clean attributes + target)\n\n"
            "This notebook mirrors the EU Retail workflow on a real US credit card portfolio, stripping "
            "`CLIENTNUM` and both precomputed `Naive_Bayes_Classifier_*` target-leakage columns prior to splitting."
        )
        intro_md = (
            "## 1. Introduction and Problem Definition\n\n"
            "Credit card portfolio exit erodes interchange fees and interest revenue well before account closure. "
            "Cardholders in the low-swipe bins (`<=40`: `31.5%`, `41-60`: `37.0%`, and `<=45`: `37.1%`) exit sharply higher than "
            "high-cadence holders (`61-80`: `5.8%`, `81+`: `1.2%`, `>=65`: `3.2%`), while accounts paid down to `$0` revolving balance "
            "(`24.4%` of holders) churn at `36.2%`.\n\n"
            "**Goal:** Predict whether a cardholder will exit (`Attrition_Flag = Attrited Customer`), surface key "
            "behavioral drivers, and compare all eight classifiers against the Majority Dummy baseline."
        )
        eda_md = (
            "## 2. Dataset Collection and Exploratory Data Analysis (Section 1)\n\n"
            f"Loaded `{ds['total_rows']:,}` credit card records with `{ds['missing_values']}` nulls "
            f"and `{ds['churn_rate'] * 100:.2f}%` exit rate (`1,627` exited vs `8,500` existing)."
        )
        eda_code = (
            f"raw_df = pd.read_csv(ROOT / {rel_data_file})\n"
            "leak_cols = [c for c in raw_df.columns if c.startswith('Naive_Bayes_Classifier_')]\n"
            "print('Raw shape:', raw_df.shape, '| Leakage columns stripped:', len(leak_cols))\n"
            "X, y = load_dataset_frame('us_credit')\n"
            "eda_df = X.copy()\n"
            "eda_df['Exited'] = y\n"
            "print('Clean feature shape:', X.shape, '| Null count:', int(raw_df.isna().sum().sum()))\n"
            "print('\\nTarget counts:\\n', eda_df['Exited'].value_counts())\n"
            "print('\\nExit rate by Card_Category:\\n', eda_df.groupby('Card_Category')['Exited'].agg(['count', 'mean']).round(4))\n"
            "print('\\nExit rate by Months_Inactive_12_mon:\\n', eda_df.groupby('Months_Inactive_12_mon')['Exited'].agg(['count', 'mean']).round(4))\n"
            "X.head()"
        )
        prep_md = (
            "## 3. Data Preprocessing, Leakage Removal & Scaling Audit (Sections 3 & 6)\n\n"
            "1. Drop `CLIENTNUM` and both `Naive_Bayes_Classifier_*` precomputed posterior columns immediately.\n"
            "2. Run 5-Fold CV feature ablation comparing `raw_19` against `engineered_24` "
            "(adding `AvgTicketSize`, `TransVelocityPerMonth`, `RevolvingRatio`, `ZeroRevolving`, `LowTransWarning`).\n"
            "3. Verify **Section 6 Scaling Experiment** (`Unscaled` vs `MinMaxScaler` vs `StandardScaler`):\n\n"
            f"{scaling_table_md}"
        )
        split_md = (
            "## 4. Splitting the Dataset (Sections 2 & 4)\n\n"
            "Split `80% / 20%` using `train_test_split(..., stratify=y, random_state=42)` prior to fitting any "
            "preprocessing (`8,101` training rows and `2,026` untouched holdout test rows). All tuning runs inside "
            "`StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`."
        )
        eval_n = "2,026"
    else:
        title_md = (
            "# Bank Customer Churn Prediction: 8-Algorithm Course Benchmark\n\n"
            "**Institution:** Horus University in Egypt (HUE), Faculty of Artificial Intelligence  \n"
            "**Department & Course:** Intelligent Systems (IS) · Machine Learning  \n"
            "**Project:** AegisChurn (Binary Classification Track with Full Sections 1-7 Alignment)  \n"
            "**Dataset:** `Churn_Modelling.csv` (`10,000` European retail banking accounts, `14` columns)\n\n"
            "This notebook satisfies all course outlines plus full Sections 1-7 parity: Pandas EDA, "
            "Dummy majority baseline, MinMaxScaler vs StandardScaler vs Unscaled experiments, "
            "exhaustive 5-Fold GridSearchCV combination ranking, and fair evaluation across 8 models."
        )
        intro_md = (
            "## 1. Introduction and Problem Definition\n\n"
            "Acquiring a new retail banking customer costs far more than keeping an existing account active. "
            "Simple `if/else` rules fail on this dataset because exit behavior is strongly non-linear: "
            "accounts with 2 products leave at only `7.58%`, while accounts with 3 or 4 products close at `82.71%` "
            "and `100.0%`. Churn also peaks sharply in ages 51 to 60 (`56.21%`) and runs twice as high in "
            "Germany (`32.44%`) as in France (`16.15%`).\n\n"
            "**Goal:** Predict whether a customer will close their account (`Exited = 1`), rank risk drivers "
            "for each account, and compare all eight machine learning models fairly against a Dummy baseline."
        )
        eda_md = (
            "## 2. Dataset Collection and Exploratory Data Analysis (Section 1)\n\n"
            f"Loaded `{ds['total_rows']:,}` records with `{ds['missing_values']}` missing values. "
            f"Only `{ds['churn_rate'] * 100:.2f}%` of customers exited (`2,037` vs `7,963`), creating a 4:1 class imbalance."
        )
        eda_code = (
            f"df = pd.read_csv(ROOT / {rel_data_file})\n"
            "X, y = load_dataset_frame('eu_retail')\n"
            "print('Raw shape:', df.shape, '| Clean X shape:', X.shape)\n"
            "print('Missing values per column:\\n', df.isna().sum())\n"
            "print('\\nTarget counts:\\n', df['Exited'].value_counts())\n"
            "print('\\nExit rate by Geography:\\n', df.groupby('Geography')['Exited'].agg(['count', 'mean']).round(4))\n"
            "print('\\nExit rate by NumOfProducts:\\n', df.groupby('NumOfProducts')['Exited'].agg(['count', 'mean']).round(4))\n"
            "df.head()"
        )
        prep_md = (
            "## 3. Data Preprocessing & Scaling Sensitivity Experiment (Sections 3 & 6)\n\n"
            "1. Drop identifier columns (`RowNumber`, `CustomerId`, `Surname`) so models cannot memorize arbitrary IDs.\n"
            "2. Run an ablation test on 5-Fold Stratified CV comparing `raw_10` columns against `engineered_15`.\n"
            "3. Reproduce the **Section 6 Scaling Experiment** (`Unscaled` vs `MinMaxScaler` vs `StandardScaler`) across "
            "Logistic Regression (`max_iter=100`), SGD Classifier (`max_iter=100`), and KNN (`k=5`):\n\n"
            f"{scaling_table_md}"
        )
        split_md = (
            "## 4. Splitting the Dataset (Sections 2 & 4)\n\n"
            "The dataset is split `80% / 20%` using `train_test_split(..., stratify=y, random_state=42)` before "
            "any scaling, resampling, or threshold selection (`8,000` training rows and `2,000` untouched test rows). "
            "Hyperparameters are tuned inside `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`."
        )
        eval_n = "2,000"

    return [
        _md_cell(title_md),
        _md_cell(intro_md),
        _code_cell(
            "import sys\n"
            "from pathlib import Path\n\n"
            "import matplotlib.pyplot as plt\n"
            "import numpy as np\n"
            "import pandas as pd\n"
            "import seaborn as sns\n\n"
            "ROOT = next(\n"
            "    (p for p in [Path.cwd().resolve(), *Path.cwd().resolve().parents] if (p / 'Churn_Modelling.csv').exists()),\n"
            "    Path.cwd().resolve(),\n"
            ")\n"
            "if str(ROOT) not in sys.path:\n"
            "    sys.path.insert(0, str(ROOT))\n\n"
            "from ml.dataset_specs import get_dataset_spec, load_dataset_frame\n"
            "from ml.pipeline_components import (\n"
            "    DomainFeatureBuilder,\n"
            "    ResamplingClassifierWrapper,\n"
            "    build_preprocessor,\n"
            ")\n\n"
            f"SPEC = get_dataset_spec('{dataset_id}')\n"
            "print('Project root:', ROOT, '| Dataset:', SPEC.display_name)"
        ),
        _md_cell(eda_md),
        _code_cell(eda_code),
        _code_cell(
            "from IPython.display import Image, display\n\n"
            f"fig_dir = ROOT / {rel_artifacts} / 'figures'\n"
            "for img_name in [\n"
            "    '01_eda_churn_distributions.png',\n"
            "    '02_eda_nonlinear_traps.png',\n"
            "    '03_correlation_and_zero_balance.png',\n"
            "]:\n"
            "    display(Image(filename=str(fig_dir / img_name)))"
        ),
        _md_cell(prep_md),
        _code_cell(
            "import json\n"
            f"art_dir = ROOT / {rel_artifacts}\n"
            "metrics = json.loads((art_dir / 'benchmark_metrics.json').read_text(encoding='utf-8'))\n"
            "ab = metrics['ablation']\n"
            "print('Selected raw features:', len(SPEC.raw_feature_cols), SPEC.raw_feature_cols)\n"
            "print(f\"Feature Ablation -> Raw CV AUC: {ab['raw_10_best_cv_auc']:.4f} | \"\n"
            "      f\"Engineered CV AUC: {ab['engineered_15_best_cv_auc']:.4f} | Selected: {ab['feature_set_selected']}\")\n"
            "print('\\nScaling Ablation (Unscaled vs MinMaxScaler vs StandardScaler):')\n"
            "print(pd.DataFrame(metrics['scaling_ablation']).to_string(index=False))"
        ),
        _md_cell(split_md),
        _code_cell(
            "from sklearn.model_selection import StratifiedKFold, train_test_split\n\n"
            "X_train, X_test, y_train, y_test = train_test_split(\n"
            "    X, y, test_size=0.20, stratify=y, random_state=42\n"
            ")\n"
            "cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)\n"
            "print(f'Train: {len(X_train):,} rows (churn={y_train.mean():.4f}) | '\n"
            "      f'Test: {len(X_test):,} rows (churn={y_test.mean():.4f})')"
        ),
        _md_cell(
            "## 5. Model Building, GridSearchCV Ranking & Dummy Baseline (Sections 2-7)\n\n"
            "Eight classification families were tuned inside 5-Fold Stratified CV optimizing `roc_auc`, alongside a "
            "formal `DummyClassifier(strategy='most_frequent')` reference (Section 5):\n"
            "1. Logistic Regression (Linear baseline, Section 6)\n"
            "2. SGD Classifier (`loss='log_loss'`, Section 5)\n"
            "3. Ridge Linear Classifier with Platt Sigmoid Calibration (Section 7 L2 OLS margin bridge)\n"
            "4. K-Nearest Neighbors (Distance-based, Section 2)\n"
            "5. Decision Tree (Classification rules, Section 4 track)\n"
            "6. Support Vector Machine with RBF kernel (Calibrated probabilities, Section 2)\n"
            "7. Random Forest (Bagging ensemble, Section 3)\n"
            "8. Gradient Boosting (Sequential boosting champion, Bonus extension)"
        ),
        _code_cell(
            "import joblib\n"
            "from sklearn.metrics import roc_auc_score\n"
            "from sklearn.model_selection import cross_val_predict\n\n"
            "bundle = joblib.load(art_dir / 'models.joblib')\n"
            "print('Dataset:', dataset_id := metrics['dataset']['dataset_id'], '| Champion model:', metrics['champion_model_id'])\n"
            "for mid, info in bundle['models'].items():\n"
            "    print(f'Loaded {mid:18s} | threshold={info[\"optimal_threshold\"]:.2f}')\n\n"
            "sgd_pipe = bundle['models']['sgd']['pipeline']\n"
            "oof_df = cross_val_predict(sgd_pipe, X_train, y_train, cv=3, method='decision_function')\n"
            "print(f'Section 5 check -> SGD 3-fold OOF decision_function ROC-AUC: {roc_auc_score(y_train, oof_df):.4f}')\n\n"
            "print('\\nSection 7 GridSearchCV Top 5 Ranked Combinations (SGD & Ridge OLS):')\n"
            "for g_mid in ('sgd', 'ridge', 'logreg'):\n"
            "    print(f'-- {g_mid.upper()} --')\n"
            "    print(pd.DataFrame(metrics['grid_search_rankings'][g_mid]).to_string(index=False))"
        ),
        _md_cell(
            "## 6. Model Evaluation and Comparison (Sections 1-7 + Bonus Summary)\n\n"
            f"Verified holdout test results (`n = {eval_n}`) at out-of-fold calibrated thresholds (`tau*`), contrasted with "
            "Train-vs-Test Overfit Gap (Section 4) and the Majority Dummy Baseline (Section 5):\n\n"
            f"{comparison_table_md}\n\n"
            "**Top Model:** `{champion['name']}` achieved `{champion['test_metrics_tuned']['roc_auc']:.4f}` "
            f"ROC-AUC, `{champion['test_metrics_tuned']['f1']:.4f}` F1-Score, and "
            f"`{champion['test_metrics_tuned']['recall']:.4f}` Recall.\n\n"
            "### Class Imbalance Handling Comparison (@0.50 Default Threshold)\n\n"
            f"{imbalance_table_md}"
        ),
        _code_cell(
            "from IPython.display import Image, display\n\n"
            f"fig_dir = ROOT / {rel_artifacts} / 'figures'\n"
            "for img_name in [\n"
            "    '04_roc_curves_8_models.png',\n"
            "    '05_confusion_matrices_grid.png',\n"
            "    '06_feature_importance_and_imbalance.png',\n"
            "]:\n"
            "    display(Image(filename=str(fig_dir / img_name)))"
        ),
    ]


def build_notebook_for_dataset(dataset_id: DatasetId) -> None:
    spec = get_dataset_spec(dataset_id)
    metrics_path = spec.artifacts_dir / "benchmark_metrics.json"
    notebook_path = ROOT_DIR / "ml" / "notebooks" / NOTEBOOK_NAMES[dataset_id]
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))

    cells = build_cells(dataset_id, metrics)
    notebook = {
        "cells": cells,
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3",
            },
            "language_info": {
                "name": "python",
                "version": "3.14.4",
            },
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }

    notebook_path.parent.mkdir(parents=True, exist_ok=True)
    _execute_notebook_cells(notebook, cwd=notebook_path.parent)
    notebook_path.write_text(json.dumps(notebook, indent=2), encoding="utf-8")
    print(
        f"[{dataset_id}] Executed and saved notebook cleanly at {notebook_path} "
        f"({len(metrics['grid_search_rankings'])} GridSearch logs embedded)."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Build & execute AegisChurn Jupyter notebooks.")
    parser.add_argument(
        "--dataset",
        choices=["all", "eu_retail", "us_credit"],
        default="all",
        help="Target dataset notebook(s) to generate and execute.",
    )
    args = parser.parse_args()
    targets: list[DatasetId] = ["eu_retail", "us_credit"] if args.dataset == "all" else [args.dataset]
    for ds_id in targets:
        build_notebook_for_dataset(ds_id)


if __name__ == "__main__":
    main()
