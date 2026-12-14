"""Shared pickle-safe preprocessing, resampling, and portable inference helpers."""
from __future__ import annotations

import math
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, ClassifierMixin, TransformerMixin, clone
from sklearn.compose import ColumnTransformer
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import MinMaxScaler, OneHotEncoder, StandardScaler

from ml.dataset_specs import EU_SPEC, featurize_dataframe, featurize_row_dict, get_dataset_spec

RAW_FEATURE_COLS: list[str] = list(EU_SPEC.raw_feature_cols)
RAW_NUMERIC_COLS: list[str] = list(EU_SPEC.numeric_cols)
RAW_BINARY_COLS: list[str] = list(EU_SPEC.binary_cols)
RAW_CATEGORICAL_COLS: list[str] = list(EU_SPEC.categorical_cols)

ENGINEERED_CONTINUOUS_COLS: list[str] = list(EU_SPEC.engineered_continuous_cols)
ENGINEERED_BINARY_COLS: list[str] = list(EU_SPEC.engineered_binary_cols)


class DomainFeatureBuilder(TransformerMixin, BaseEstimator):
    """Add banking domain features inside a scikit-learn pipeline without external state."""

    def __init__(self, enabled: bool = True, dataset_id: str = "eu_retail") -> None:
        self.enabled = enabled
        self.dataset_id = dataset_id

    def fit(self, X: Any, y: Any = None) -> "DomainFeatureBuilder":
        self.is_fitted_ = True
        return self

    def transform(self, X: Any) -> pd.DataFrame:
        # Preserve compatibility with pickled legacy models lacking dataset_id attribute
        did = getattr(self, "dataset_id", "eu_retail")
        return featurize_dataframe(X, enabled=self.enabled, dataset_id=did)


def pure_smote_resample(
    X: np.ndarray,
    y: np.ndarray,
    k_neighbors: int = 5,
    random_state: int = 42,
) -> tuple[np.ndarray, np.ndarray]:
    """Generate synthetic minority samples strictly from numeric transformed training folds."""
    minority_idx = np.where(y == 1)[0]
    majority_idx = np.where(y == 0)[0]
    if len(minority_idx) == 0 or len(minority_idx) >= len(majority_idx):
        return X, y

    n_synth = len(majority_idx) - len(minority_idx)
    X_min = X[minority_idx]
    k = min(k_neighbors + 1, len(minority_idx))
    nn = NearestNeighbors(n_neighbors=k)
    nn.fit(X_min)
    neighbors = nn.kneighbors(X_min, return_distance=False)

    rng = np.random.default_rng(random_state)
    base_choices = rng.integers(0, len(minority_idx), size=n_synth)
    if k > 1:
        nbr_offsets = rng.integers(1, k, size=n_synth)
        nbr_indices = neighbors[base_choices, nbr_offsets]
    else:
        nbr_indices = base_choices

    gaps = rng.random(size=(n_synth, 1))
    synth_X = X_min[base_choices] + gaps * (X_min[nbr_indices] - X_min[base_choices])
    synth_y = np.ones(n_synth, dtype=y.dtype)

    return np.vstack([X, synth_X]), np.concatenate([y, synth_y])


class ResamplingClassifierWrapper(ClassifierMixin, BaseEstimator):
    """Wrap any sklearn classifier with optional training-only SMOTE resampling."""

    def __init__(
        self,
        estimator: Any,
        use_smote: bool = False,
        random_state: int = 42,
    ) -> None:
        self.estimator = estimator
        self.use_smote = use_smote
        self.random_state = random_state

    def fit(self, X: Any, y: Any) -> "ResamplingClassifierWrapper":
        X_arr = np.asarray(X, dtype=float)
        y_arr = np.asarray(y, dtype=int)
        if self.use_smote:
            X_fit, y_fit = pure_smote_resample(X_arr, y_arr, random_state=self.random_state)
        else:
            X_fit, y_fit = X_arr, y_arr

        self.estimator_ = clone(self.estimator)
        self.estimator_.fit(X_fit, y_fit)
        self.classes_ = np.asarray(self.estimator_.classes_)
        return self

    def predict(self, X: Any) -> np.ndarray:
        return self.estimator_.predict(np.asarray(X, dtype=float))

    def predict_proba(self, X: Any) -> np.ndarray:
        return self.estimator_.predict_proba(np.asarray(X, dtype=float))

    def decision_function(self, X: Any) -> np.ndarray:
        if hasattr(self.estimator_, "decision_function"):
            return self.estimator_.decision_function(np.asarray(X, dtype=float))
        proba = self.predict_proba(X)[:, 1]
        eps = 1e-9
        clipped = np.clip(proba, eps, 1.0 - eps)
        return np.log(clipped / (1.0 - clipped))


def build_preprocessor(
    use_engineered: bool,
    scaler_type: str = "standard",
    dataset_id: str = "eu_retail",
) -> ColumnTransformer:
    """Build deterministic ColumnTransformer matching portable JSON feature ordering."""
    spec = get_dataset_spec(dataset_id)
    num_cols = list(spec.numeric_cols) + (list(spec.engineered_continuous_cols) if use_engineered else [])
    bin_cols = list(spec.binary_cols) + (list(spec.engineered_binary_cols) if use_engineered else [])
    cat_cols = list(spec.categorical_cols)
    if scaler_type == "standard":
        num_scaler: Any = StandardScaler()
    elif scaler_type == "minmax":
        num_scaler = MinMaxScaler()
    elif scaler_type == "none":
        num_scaler = "passthrough"
    else:
        raise ValueError(f"Unknown scaler_type '{scaler_type}'.")

    return ColumnTransformer(
        transformers=[
            ("num", num_scaler, num_cols),
            ("bin", "passthrough", bin_cols),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
        ],
        remainder="drop",
    )


def _featurize_row_dict(row: dict[str, Any], use_engineered: bool, dataset_id: str = "eu_retail") -> dict[str, Any]:
    return featurize_row_dict(row, use_engineered, dataset_id=dataset_id)


def _sigmoid(x: float) -> float:
    if x >= 0:
        return 1.0 / (1.0 + math.exp(-x))
    ex = math.exp(x)
    return ex / (1.0 + ex)


def portable_predict_proba(
    portable_bundle: dict[str, Any],
    model_id: str,
    rows: list[dict[str, Any]],
) -> list[float]:
    """Run pure-Python probability inference matching the fitted scikit-learn pipeline."""
    models = portable_bundle["models"]
    if model_id not in models:
        raise KeyError(f"Model '{model_id}' is not exported in portable bundle.")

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
