"""FastAPI entrypoint serving AegisChurn multi-model predictions, metrics, and cohort scoring."""
from __future__ import annotations

import json
import math
import os
import time
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from app.explainability import compute_explainability
from app.inference import (
    CREDIT_FEATURE_ORDER,
    MODEL_ORDER,
    RAW_FEATURE_ORDER,
    ArtifactsMissingError,
    ModelRegistry,
    ModelUnavailableInModeError,
    UnknownModelError,
    classify_risk_level,
)
from app.schemas import (
    BatchCreditScoreRequest,
    BatchScoreRequest,
    BatchScoreResponse,
    CreditPredictRequest,
    DatasetId,
    HealthResponse,
    PredictRequest,
    PredictResponse,
)

RAW_COLS = RAW_FEATURE_ORDER

registry = ModelRegistry(dataset_id="eu_retail")
credit_registry = ModelRegistry(dataset_id="us_credit")


def _get_registry(dataset_id: DatasetId) -> ModelRegistry:
    return registry if dataset_id == "eu_retail" else credit_registry


def _available_datasets() -> list[DatasetId]:
    found: list[DatasetId] = []
    for ds_id, reg in (("eu_retail", registry), ("us_credit", credit_registry)):
        if (reg.artifacts_dir / "benchmark_metrics.json").exists():
            found.append(ds_id)  # type: ignore[arg-type]
    return found or ["eu_retail"]


def _parse_allowed_origins() -> list[str]:
    origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ]
    extra = os.environ.get("ALLOWED_ORIGINS", "")
    for item in extra.split(","):
        cleaned = item.strip()
        if cleaned and cleaned not in origins:
            origins.append(cleaned)
    return origins


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    for reg in (registry, credit_registry):
        try:
            reg.load()
        except ArtifactsMissingError:
            # Defer 503 reporting to requests so app boots cleanly for diagnostics
            pass
    yield


app = FastAPI(
    title="AegisChurn Risk & Retention API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_allowed_origins(),
    allow_origin_regex=os.environ.get("ALLOWED_ORIGIN_REGEX", r"^https://.*\.vercel\.app$"),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _sanitize_json_value(val: Any) -> Any:
    if isinstance(val, float) and not math.isfinite(val):
        return str(val)
    if isinstance(val, dict):
        return {k: _sanitize_json_value(v) for k, v in val.items()}
    if isinstance(val, (list, tuple)):
        return [_sanitize_json_value(v) for v in val]
    return val


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    """Ensure non-finite floats (NaN/Inf) return HTTP 422 cleanly without JSON serialization 500s."""
    safe_errors = jsonable_encoder(_sanitize_json_value(exc.errors()))
    return JSONResponse(status_code=422, content={"detail": safe_errors})


def _handle_registry_error(exc: Exception) -> HTTPException:
    if isinstance(exc, UnknownModelError):
        return HTTPException(status_code=404, detail=str(exc))
    if isinstance(exc, ModelUnavailableInModeError):
        return HTTPException(status_code=400, detail=str(exc))
    if isinstance(exc, ArtifactsMissingError):
        return HTTPException(status_code=503, detail=str(exc))
    return HTTPException(status_code=500, detail=str(exc))


@app.get("/api/health", response_model=HealthResponse)
def health_check(dataset_id: DatasetId = Query(default="eu_retail")) -> HealthResponse:
    """Report active inference runtime and available classification models."""
    reg = _get_registry(dataset_id)
    try:
        reg.ensure_loaded()
    except ArtifactsMissingError as exc:
        raise _handle_registry_error(exc) from exc

    return HealthResponse(
        status="ok",
        dataset_id=dataset_id,
        available_datasets=_available_datasets(),
        inference_mode=reg.inference_mode,
        loaded_models=list(reg.playable_models),
        playable_models=list(reg.playable_models),
        all_models=list(MODEL_ORDER),
        champion_model_id=reg.champion_model_id,
    )


@app.get("/api/metrics")
def get_benchmark_metrics(dataset_id: DatasetId = Query(default="eu_retail")) -> Response:
    """Stream dataset-specific benchmark_metrics.json directly with no-cache headers."""
    reg = _get_registry(dataset_id)
    try:
        content = reg.get_metrics_text()
    except ArtifactsMissingError as exc:
        raise _handle_registry_error(exc) from exc
    return Response(
        content=content,
        media_type="application/json",
        headers={"Cache-Control": "no-cache"},
    )


@app.get("/api/cohort-sample")
def get_cohort_sample(dataset_id: DatasetId = Query(default="eu_retail")) -> list[dict[str, Any]]:
    """Return the 50 held-out test customers from dataset test_cohort.json."""
    reg = _get_registry(dataset_id)
    try:
        return reg.get_cohort()
    except ArtifactsMissingError as exc:
        raise _handle_registry_error(exc) from exc


def _extract_dataset_id(raw_bytes: bytes) -> DatasetId:
    try:
        obj = json.loads(raw_bytes)
    except Exception:
        return "eu_retail"
    if not isinstance(obj, dict):
        return "eu_retail"
    ds = obj.get("dataset_id", "eu_retail")
    if ds not in ("eu_retail", "us_credit"):
        raise HTTPException(
            status_code=422,
            detail=[{"loc": ["body", "dataset_id"], "msg": "dataset_id must be 'eu_retail' or 'us_credit'."}],
        )
    return ds  # type: ignore[return-value]


@app.post("/api/predict", response_model=PredictResponse)
async def predict_customer(request: Request) -> PredictResponse:
    """Score one customer on selected dataset, returning consensus, explainability, and ROI."""
    raw_bytes = await request.body()
    ds = _extract_dataset_id(raw_bytes)
    schema_cls = PredictRequest if ds == "eu_retail" else CreditPredictRequest
    try:
        payload = schema_cls.model_validate_json(raw_bytes)
    except ValidationError as exc:
        return JSONResponse(  # type: ignore[return-value]
            status_code=422,
            content={"detail": jsonable_encoder(_sanitize_json_value(exc.errors()))},
        )

    reg = _get_registry(ds)
    cols = RAW_COLS if ds == "eu_retail" else CREDIT_FEATURE_ORDER
    t0 = time.perf_counter()
    row = {col: getattr(payload, col) for col in cols}

    try:
        reg.validate_model_id(payload.model_id)
        base_prob_01 = reg.predict_proba_batch(payload.model_id, [row])[0]
        threshold_used = reg.resolve_threshold(payload.model_id, payload.use_optimal_threshold)
        consensus = reg.predict_consensus(
            row,
            payload.use_optimal_threshold,
            precomputed=(payload.model_id, base_prob_01),
        )
        explain = compute_explainability(reg, payload.model_id, row, base_prob_01, dataset_id=ds)
    except (UnknownModelError, ModelUnavailableInModeError, ArtifactsMissingError) as exc:
        raise _handle_registry_error(exc) from exc

    prob_pct = round(base_prob_01 * 100.0, 1)
    prediction: int = 1 if base_prob_01 >= threshold_used else 0
    inference_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    return PredictResponse(
        dataset_id=ds,
        model_id=payload.model_id,
        model_name=reg.get_model_name(payload.model_id),
        probability=prob_pct,
        prediction=prediction,  # type: ignore[arg-type]
        threshold_used=threshold_used,
        risk_level=classify_risk_level(prob_pct),
        inference_ms=inference_ms,
        model_consensus=consensus,  # type: ignore[arg-type]
        factor_impacts=explain["factor_impacts"],  # type: ignore[arg-type]
        financial_impact=explain["financial_impact"],  # type: ignore[arg-type]
        what_if_actions=explain["what_if_actions"],  # type: ignore[arg-type]
        recommendations=explain["recommendations"],
    )


@app.post("/api/batch-score", response_model=BatchScoreResponse)
async def batch_score(request: Request) -> BatchScoreResponse:
    """Score up to 200 customers on the chosen dataset in one vectorized pass."""
    raw_bytes = await request.body()
    ds = _extract_dataset_id(raw_bytes)
    schema_cls = BatchScoreRequest if ds == "eu_retail" else BatchCreditScoreRequest
    try:
        payload = schema_cls.model_validate_json(raw_bytes)
    except ValidationError as exc:
        return JSONResponse(  # type: ignore[return-value]
            status_code=422,
            content={"detail": jsonable_encoder(_sanitize_json_value(exc.errors()))},
        )

    reg = _get_registry(ds)
    cols = RAW_COLS if ds == "eu_retail" else CREDIT_FEATURE_ORDER

    try:
        reg.validate_model_id(payload.model_id)
        threshold_used = reg.resolve_threshold(payload.model_id, payload.use_optimal_threshold)
        if payload.customers is not None and len(payload.customers) > 0:
            raw_items = [item.model_dump() for item in payload.customers]
        elif payload.use_test_cohort:
            raw_items = reg.get_cohort()
        else:
            raise HTTPException(
                status_code=422,
                detail="Provide a non-empty 'customers' list or set 'use_test_cohort' to true.",
            )

        rows = [{col: item[col] for col in cols} for item in raw_items]
        probs = reg.predict_proba_batch(payload.model_id, rows)
    except (UnknownModelError, ModelUnavailableInModeError, ArtifactsMissingError) as exc:
        raise _handle_registry_error(exc) from exc

    results: list[dict[str, Any]] = []
    high_cnt = 0
    mod_cnt = 0
    low_cnt = 0
    pred_exit_cnt = 0
    total_bal = 0.0
    total_risk_cap = 0.0
    total_cost = 0.0

    y_true_list: list[int] = []
    y_pred_list: list[int] = []
    all_labeled = True

    for idx, (item, row, prob_01) in enumerate(zip(raw_items, rows, probs), start=1):
        prob_pct = round(prob_01 * 100.0, 1)
        pred = 1 if prob_01 >= threshold_used else 0
        risk = classify_risk_level(prob_pct)
        bal = float(row["Total_Trans_Amt"]) if ds == "us_credit" else float(row["Balance"])
        cap_risk = round(bal * prob_01, 2)
        if ds == "us_credit":
            cost = 0.0 if risk == "low" else (35.0 if risk == "moderate" else 75.0)
        else:
            cost = 0.0 if risk == "low" else (150.0 if risk == "moderate" else 450.0)

        if risk == "high":
            high_cnt += 1
        elif risk == "moderate":
            mod_cnt += 1
        else:
            low_cnt += 1

        pred_exit_cnt += pred
        total_bal += bal
        total_risk_cap += cap_risk
        total_cost += cost

        actual = item.get("actual_exited")
        if actual is None:
            all_labeled = False
        else:
            y_true_list.append(int(actual))
            y_pred_list.append(pred)

        results.append(
            {
                "customer_id": str(item.get("customer_id") or f"CUST-{idx:03d}"),
                "input": row,
                "probability": prob_pct,
                "prediction": pred,
                "risk_level": risk,
                "capital_at_risk_usd": cap_risk,
                "actual_exited": actual,
            }
        )

    total_n = len(results)
    recover_rate = 0.55 if ds == "us_credit" else 0.60
    recoverable = round(total_risk_cap * recover_rate, 2)
    roi_mult = round(recoverable / total_cost, 2) if total_cost > 0.0 else 0.0

    batch_acc: float | None = None
    batch_rec: float | None = None
    if all_labeled and total_n > 0:
        matches = sum(1 for yt, yp in zip(y_true_list, y_pred_list) if yt == yp)
        batch_acc = round(matches / total_n, 4)
        positives = sum(1 for yt in y_true_list if yt == 1)
        if positives > 0:
            tp = sum(1 for yt, yp in zip(y_true_list, y_pred_list) if yt == 1 and yp == 1)
            batch_rec = round(tp / positives, 4)

    return BatchScoreResponse(
        dataset_id=ds,
        model_id=payload.model_id,
        threshold_used=threshold_used,
        summary={  # type: ignore[arg-type]
            "total_customers": total_n,
            "high_risk_count": high_cnt,
            "moderate_risk_count": mod_cnt,
            "low_risk_count": low_cnt,
            "predicted_churn_rate": round(pred_exit_cnt / total_n, 4) if total_n else 0.0,
            "total_balance_usd": round(total_bal, 2),
            "total_capital_at_risk_usd": round(total_risk_cap, 2),
            "total_retention_cost_usd": round(total_cost, 2),
            "estimated_recoverable_capital_usd": recoverable,
            "portfolio_roi_multiple": roi_mult,
            "batch_accuracy": batch_acc,
            "batch_recall": batch_rec,
        },
        results=results,  # type: ignore[arg-type]
    )
