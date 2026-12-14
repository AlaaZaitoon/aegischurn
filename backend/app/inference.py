"""Dual-mode ML inference engine supporting full joblib pipelines and portable JSON fallback."""
from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path
from typing import Any, Literal

MODEL_ORDER: list[str] = [
    "logreg",
    "sgd",
    "ridge",
    "knn",
    "decision_tree",
    "svm",
    "random_forest",
    "gradient_boosting",
]

RAW_FEATURE_ORDER: list[str] = [
    "CreditScore",
    "Geography",
    "Gender",
    "Age",
    "Tenure",
    "Balance",
    "NumOfProducts",
    "HasCrCard",
    "IsActiveMember",
    "EstimatedSalary",
]

CREDIT_FEATURE_ORDER: list[str] = [
    "Customer_Age",
    "Gender",
    "Dependent_count",
    "Education_Level",
    "Marital_Status",
    "Income_Category",
    "Card_Category",
    "Months_on_book",
    "Total_Relationship_Count",
    "Months_Inactive_12_mon",
    "Contacts_Count_12_mon",
    "Credit_Limit",
    "Total_Revolving_Bal",
    "Avg_Open_To_Buy",
    "Total_Amt_Chng_Q4_Q1",
    "Total_Trans_Amt",
    "Total_Trans_Ct",
    "Total_Ct_Chng_Q4_Q1",
    "Avg_Utilization_Ratio",
]

DEFAULT_MODEL_NAMES: dict[str, str] = {
    "logreg": "Logistic Regression",
    "sgd": "SGD Classifier",
    "ridge": "Ridge Linear (OLS)",
    "knn": "K-Nearest Neighbors",
    "decision_tree": "Decision Tree",
    "svm": "SVM (RBF Kernel)",
    "random_forest": "Random Forest",
    "gradient_boosting": "Gradient Boosting",
}


class ArtifactsMissingError(RuntimeError):
    """Raised when required ML artifact files have not been exported yet."""


class UnknownModelError(KeyError):
    """Raised when a caller requests an unknown model identifier."""


class ModelUnavailableInModeError(RuntimeError):
    """Raised when a model requires full joblib mode rather than portable JSON."""


def classify_risk_level(probability_pct: float) -> Literal["low", "moderate", "high"]:
    """Map a 0-100 churn percentage onto deterministic UI risk bands."""
    if probability_pct < 25.0:
        return "low"
    if probability_pct < 55.0:
        return "moderate"
    return "high"


def _featurize_row_dict(row: dict[str, Any], use_engineered: bool, dataset_id: str = "eu_retail") -> dict[str, Any]:
    out = dict(row)
    if not use_engineered:
        return out
    if dataset_id == "us_credit":
        trans_amt = float(out["Total_Trans_Amt"])
        trans_ct = max(float(out["Total_Trans_Ct"]), 1.0)
        months = max(float(out["Months_on_book"]), 12.0)
        limit = max(float(out["Credit_Limit"]), 1.0)
        revolving = float(out["Total_Revolving_Bal"])
        out["AvgTicketSize"] = trans_amt / trans_ct
        out["TransVelocityPerMonth"] = float(out["Total_Trans_Ct"]) / months
        out["RevolvingRatio"] = revolving / limit
        out["ZeroRevolving"] = 1.0 if revolving == 0.0 else 0.0
        out["LowTransWarning"] = 1.0 if float(out["Total_Trans_Ct"]) < 50.0 else 0.0
        return out

    balance = float(out["Balance"])
    salary = float(out["EstimatedSalary"])
    age = float(out["Age"])
    tenure = float(out["Tenure"])
    products = float(out["NumOfProducts"])
    out["HasZeroBalance"] = 1.0 if balance == 0.0 else 0.0
    out["BalanceToSalaryRatio"] = balance / (salary + 1.0)
    out["TenureByAge"] = tenure / max(age, 18.0)
    out["ProductsPerTenure"] = products / (tenure + 1.0)
    out["IsPeakChurnAge"] = 1.0 if (45.0 <= age <= 60.0) else 0.0
    return out


def _sigmoid(x: float) -> float:
    if x >= 0.0:
        return 1.0 / (1.0 + math.exp(-x))
    ex = math.exp(x)
    return ex / (1.0 + ex)


def portable_predict_proba_rows(
    portable_bundle: dict[str, Any],
    model_id: str,
    rows: list[dict[str, Any]],
) -> list[float]:
    """Evaluate churn probabilities using pure Python stdlib math without sklearn or pandas."""
    models = portable_bundle["models"]
    if model_id not in models:
        raise ModelUnavailableInModeError(
            f"Model '{model_id}' is unavailable in portable_json mode. Playable models: {list(models.keys())}"
        )

    dataset_id = str(portable_bundle.get("dataset_id", "eu_retail"))
    use_engineered = bool(portable_bundle["use_engineered"])
    numeric = portable_bundle["numeric"]
    binary_names = portable_bundle["binary_names"]
    cat_names = portable_bundle["categorical_names"]
    categories = portable_bundle["categories"]
    model_spec = models[model_id]
    mtype = model_spec["type"]

    probs: list[float] = []
    for raw_row in rows:
        row = _featurize_row_dict(raw_row, use_engineered, dataset_id=dataset_id)
        vec: list[float] = []
        for name in numeric["names"]:
            vec.append((float(row[name]) - numeric["means"][name]) / numeric["scales"][name])
        for name in binary_names:
            vec.append(float(row[name]))
        for name in cat_names:
            val = str(row[name])
            for opt in categories[name]:
                vec.append(1.0 if val == opt else 0.0)

        if mtype in ("logreg", "sgd"):
            raw = float(model_spec["intercept"]) + sum(
                w * v for w, v in zip(model_spec["coef"], vec)
            )
            probs.append(_sigmoid(raw))
        elif mtype == "ridge_calibrated":
            folds = model_spec["folds"]
            p_sum = 0.0
            for fold in folds:
                margin = float(fold["intercept"]) + sum(
                    w * v for w, v in zip(fold["coef"], vec)
                )
                p_sum += _sigmoid(-(float(fold["a"]) * margin + float(fold["b"])))
            probs.append(p_sum / len(folds))
        elif mtype == "decision_tree":
            tree = model_spec["tree"]
            node = 0
            while tree[node]["left"] != -1:
                branch = tree[node]
                node = branch["left"] if vec[branch["feature"]] <= branch["threshold"] else branch["right"]
            v0 = float(tree[node]["v0"])
            v1 = float(tree[node]["v1"])
            probs.append(v1 / (v0 + v1) if (v0 + v1) > 0.0 else 0.5)
        elif mtype == "gradient_boosting":
            raw = float(model_spec["initial_score"])
            lr = float(model_spec["learning_rate"])
            for tree in model_spec["trees"]:
                node = 0
                while tree[node]["left"] != -1:
                    branch = tree[node]
                    node = branch["left"] if vec[branch["feature"]] <= branch["threshold"] else branch["right"]
                raw += lr * float(tree[node]["value"])
            probs.append(_sigmoid(raw))
        else:
            raise ValueError(f"Unsupported portable model type: {mtype}")

    return probs


def _resolve_root_dir() -> Path:
    return Path(__file__).resolve().parents[2]


def _resolve_artifacts_dir(dataset_id: str = "eu_retail") -> Path:
    override = os.environ.get("AEGIS_ARTIFACTS_DIR", "").strip()
    base = Path(override) if override else (_resolve_root_dir() / "ml" / "artifacts")
    return base if dataset_id == "eu_retail" else (base / dataset_id)


class ModelRegistry:
    """In-memory artifact holder providing full joblib or portable JSON inference."""

    def __init__(
        self,
        artifacts_dir: Path | None = None,
        force_mode: str | None = None,
        dataset_id: str = "eu_retail",
    ) -> None:
        self.dataset_id: str = dataset_id
        self.artifacts_dir = artifacts_dir or _resolve_artifacts_dir(dataset_id)
        self.force_mode = (
            force_mode
            if force_mode is not None
            else os.environ.get("AEGIS_INFERENCE_MODE", "").strip().lower()
        )
        self.inference_mode: Literal["joblib_full", "portable_json"] = "joblib_full"
        self.champion_model_id: str = "gradient_boosting"
        self.raw_columns: list[str] = []
        self.joblib_models: dict[str, dict[str, Any]] = {}
        self.portable_bundle: dict[str, Any] = {}
        self.playable_models: list[str] = []
        self.model_names: dict[str, str] = dict(DEFAULT_MODEL_NAMES)
        self._pd: Any = None
        self._loaded: bool = False

    def load(self) -> None:
        """Load models and benchmark metadata cleanly into memory."""
        metrics_path = self.artifacts_dir / "benchmark_metrics.json"
        if not metrics_path.exists():
            raise ArtifactsMissingError(
                f"Missing '{metrics_path}'. Run 'python ml/train_and_export.py' first."
            )
        metrics_data = json.loads(metrics_path.read_text(encoding="utf-8"))
        self.champion_model_id = str(metrics_data.get("champion_model_id", "gradient_boosting"))
        for entry in metrics_data.get("models", []):
            if "model_id" in entry and "name" in entry:
                self.model_names[entry["model_id"]] = str(entry["name"])

        joblib_path = self.artifacts_dir / "models.joblib"
        portable_path = self.artifacts_dir / "models_portable.json"

        want_portable = self.force_mode == "portable_json"
        if not want_portable and joblib_path.exists():
            try:
                root_dir = str(_resolve_root_dir())
                if root_dir not in sys.path:
                    sys.path.insert(0, root_dir)
                import joblib
                import pandas as pd
                import ml.pipeline_components  # noqa: F401

                payload = joblib.load(joblib_path)
                self._pd = pd
                self.joblib_models = payload["models"]
                self.raw_columns = list(payload["raw_columns"])
                self.playable_models = [m for m in MODEL_ORDER if m in self.joblib_models]
                self.inference_mode = "joblib_full"
                self._loaded = True
                return
            except ImportError:
                want_portable = True

        if not portable_path.exists():
            raise ArtifactsMissingError(
                f"Missing '{joblib_path}' and '{portable_path}'. Run 'python ml/train_and_export.py' first."
            )

        self.portable_bundle = json.loads(portable_path.read_text(encoding="utf-8"))
        default_cols = RAW_FEATURE_ORDER if self.dataset_id == "eu_retail" else CREDIT_FEATURE_ORDER
        self.raw_columns = list(self.portable_bundle.get("raw_columns", default_cols))
        self.playable_models = [m for m in MODEL_ORDER if m in self.portable_bundle["models"]]
        self.inference_mode = "portable_json"
        self._loaded = True

    def ensure_loaded(self) -> None:
        if not self._loaded:
            self.load()

    def validate_model_id(self, model_id: str) -> None:
        self.ensure_loaded()
        if model_id not in MODEL_ORDER:
            raise UnknownModelError(
                f"Unknown model_id '{model_id}'. Valid model_ids: {MODEL_ORDER}"
            )
        if model_id not in self.playable_models:
            raise ModelUnavailableInModeError(
                f"Model '{model_id}' requires full joblib mode. Playable models: {self.playable_models}"
            )

    def get_model_name(self, model_id: str) -> str:
        return self.model_names.get(model_id, DEFAULT_MODEL_NAMES.get(model_id, model_id))

    def resolve_threshold(self, model_id: str, use_optimal_threshold: bool) -> float:
        self.validate_model_id(model_id)
        if not use_optimal_threshold:
            return 0.50
        if self.inference_mode == "joblib_full":
            return round(float(self.joblib_models[model_id]["optimal_threshold"]), 4)
        return round(float(self.portable_bundle["models"][model_id]["optimal_threshold"]), 4)

    def predict_proba_batch(self, model_id: str, rows: list[dict[str, Any]]) -> list[float]:
        """Score a batch of customer dicts and return raw churn probabilities in [0.0, 1.0]."""
        self.validate_model_id(model_id)
        if not rows:
            return []
        if self.inference_mode == "joblib_full":
            df = self._pd.DataFrame(rows)
            pipe = self.joblib_models[model_id]["pipeline"]
            probs = pipe.predict_proba(df)[:, 1]
            return [max(0.0, min(1.0, float(p))) for p in probs]
        probs = portable_predict_proba_rows(self.portable_bundle, model_id, rows)
        return [max(0.0, min(1.0, float(p))) for p in probs]

    def predict_consensus(
        self,
        row: dict[str, Any],
        use_optimal_threshold: bool,
        precomputed: tuple[str, float] | None = None,
    ) -> list[dict[str, Any]]:
        """Score one customer across every playable model to populate Agreement Meter."""
        self.ensure_loaded()
        items: list[dict[str, Any]] = []
        for mid in self.playable_models:
            if precomputed is not None and mid == precomputed[0]:
                prob_01 = precomputed[1]
            else:
                prob_01 = self.predict_proba_batch(mid, [row])[0]
            tau = self.resolve_threshold(mid, use_optimal_threshold)
            prob_pct = round(prob_01 * 100.0, 1)
            pred = 1 if prob_01 >= tau else 0
            items.append(
                {
                    "model_id": mid,
                    "name": self.get_model_name(mid),
                    "probability": prob_pct,
                    "threshold_used": tau,
                    "prediction": pred,
                    "risk_level": classify_risk_level(prob_pct),
                }
            )
        return items

    def get_metrics_text(self) -> str:
        metrics_path = self.artifacts_dir / "benchmark_metrics.json"
        if not metrics_path.exists():
            raise ArtifactsMissingError(
                f"Missing '{metrics_path}'. Run 'python ml/train_and_export.py' first."
            )
        return metrics_path.read_text(encoding="utf-8")

    def get_cohort(self) -> list[dict[str, Any]]:
        cohort_path = self.artifacts_dir / "test_cohort.json"
        if not cohort_path.exists():
            raise ArtifactsMissingError(
                f"Missing '{cohort_path}'. Run 'python ml/train_and_export.py' first."
            )
        return json.loads(cohort_path.read_text(encoding="utf-8"))
