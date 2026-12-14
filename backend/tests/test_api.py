"""Automated API, parity, validation, and explainability tests for AegisChurn backend."""
from __future__ import annotations

import json
import math
import pathlib
import sys

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]
ROOT_DIR = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.inference import MODEL_ORDER, ModelRegistry, ModelUnavailableInModeError  # noqa: E402
from app.main import app  # noqa: E402

HIGH_RISK_CUSTOMER = {
    "CreditScore": 585,
    "Geography": "Germany",
    "Gender": "Female",
    "Age": 46,
    "Tenure": 4,
    "Balance": 118900.0,
    "NumOfProducts": 3,
    "HasCrCard": 1,
    "IsActiveMember": 0,
    "EstimatedSalary": 112000.0,
}

OPTIMAL_LOW_RISK_CUSTOMER = {
    "CreditScore": 745,
    "Geography": "France",
    "Gender": "Female",
    "Age": 31,
    "Tenure": 6,
    "Balance": 62400.0,
    "NumOfProducts": 2,
    "HasCrCard": 1,
    "IsActiveMember": 1,
    "EstimatedSalary": 98000.0,
}


@pytest.fixture(scope="module")
def client() -> TestClient:
    with TestClient(app) as tc:
        yield tc


def test_health_reports_all_eight_models(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["inference_mode"] == "joblib_full"
    assert len(data["loaded_models"]) == 8
    assert data["loaded_models"] == MODEL_ORDER
    assert data["playable_models"] == MODEL_ORDER
    assert data["champion_model_id"] == "gradient_boosting"


def test_metrics_endpoint_matches_artifact(client: TestClient) -> None:
    resp = client.get("/api/metrics")
    assert resp.status_code == 200
    assert resp.headers.get("cache-control") == "no-cache"
    on_disk = json.loads(
        (ROOT_DIR / "ml" / "artifacts" / "benchmark_metrics.json").read_text(encoding="utf-8")
    )
    assert resp.json() == on_disk


def test_cohort_sample_returns_fifty_customers(client: TestClient) -> None:
    resp = client.get("/api/cohort-sample")
    assert resp.status_code == 200
    rows = resp.json()
    assert isinstance(rows, list) and len(rows) == 50
    assert "actual_exited" in rows[0] and "customer_id" in rows[0]


@pytest.mark.parametrize("model_id", MODEL_ORDER)
def test_predict_across_all_eight_models(client: TestClient, model_id: str) -> None:
    payload = {**HIGH_RISK_CUSTOMER, "model_id": model_id, "use_optimal_threshold": True}
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["model_id"] == model_id
    assert 0.0 <= body["probability"] <= 100.0 and math.isfinite(body["probability"])
    assert body["prediction"] in (0, 1)
    assert body["risk_level"] in ("low", "moderate", "high")
    assert len(body["model_consensus"]) == 8
    assert body["financial_impact"]["capital_at_risk_usd"] > 0.0
    assert len(body["factor_impacts"]) >= 1
    assert len(body["what_if_actions"]) >= 1
    assert all(act["delta_pct"] < 0.0 for act in body["what_if_actions"])
    assert len(body["recommendations"]) >= 1


def test_optimal_customer_has_empty_what_if_and_zero_cost(client: TestClient) -> None:
    resp = client.post(
        "/api/predict",
        json={**OPTIMAL_LOW_RISK_CUSTOMER, "model_id": "gradient_boosting", "use_optimal_threshold": True},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["risk_level"] == "low"
    assert body["what_if_actions"] == []
    assert body["financial_impact"]["recommended_incentive_cost_usd"] == 0.0
    assert body["financial_impact"]["net_roi_multiple"] == 0.0


def test_threshold_toggle_switches_between_tau_star_and_half(client: TestClient) -> None:
    opt = client.post(
        "/api/predict",
        json={**HIGH_RISK_CUSTOMER, "model_id": "gradient_boosting", "use_optimal_threshold": True},
    ).json()
    half = client.post(
        "/api/predict",
        json={**HIGH_RISK_CUSTOMER, "model_id": "gradient_boosting", "use_optimal_threshold": False},
    ).json()
    assert opt["threshold_used"] != 0.50
    assert half["threshold_used"] == 0.50
    assert all(item["threshold_used"] == 0.50 for item in half["model_consensus"])


def test_joblib_vs_portable_json_parity() -> None:
    reg_full = ModelRegistry(force_mode="joblib_full")
    reg_port = ModelRegistry(force_mode="portable_json")
    reg_full.load()
    reg_port.load()

    assert reg_port.inference_mode == "portable_json"
    assert reg_port.playable_models == ["logreg", "sgd", "ridge", "decision_tree", "gradient_boosting"]

    cohort = reg_full.get_cohort()
    cols = [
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
    rows = [{c: r[c] for c in cols} for r in cohort]
    for mid in reg_port.playable_models:
        p_full = reg_full.predict_proba_batch(mid, rows)
        p_port = reg_port.predict_proba_batch(mid, rows)
        max_diff = max(abs(a - b) for a, b in zip(p_full, p_port))
        assert max_diff < 1e-5, f"Parity mismatch on {mid}: {max_diff}"

    with pytest.raises(ModelUnavailableInModeError):
        reg_port.predict_proba_batch("knn", rows[:1])


@pytest.mark.parametrize(
    "bad_fields",
    [
        {"CreditScore": 150},
        {"Age": 14},
        {"Geography": "Unknown"},
        {"Balance": -5.0},
        {"NumOfProducts": 6},
        {"unexpected_extra": 123},
    ],
)
def test_predict_rejects_out_of_bounds_inputs(client: TestClient, bad_fields: dict) -> None:
    resp = client.post("/api/predict", json={**HIGH_RISK_CUSTOMER, **bad_fields})
    assert resp.status_code == 422


def test_predict_rejects_nan_float_with_422_not_500(client: TestClient) -> None:
    raw_json = (
        '{"CreditScore":619,"Geography":"France","Gender":"Male","Age":42,'
        '"Tenure":3,"Balance":NaN,"NumOfProducts":2,"HasCrCard":1,'
        '"IsActiveMember":1,"EstimatedSalary":100000}'
    )
    resp = client.post("/api/predict", content=raw_json, headers={"Content-Type": "application/json"})
    assert resp.status_code == 422


def test_portable_raw_columns_matches_all_ten_features() -> None:
    reg_port = ModelRegistry(force_mode="portable_json")
    reg_port.load()
    assert len(reg_port.raw_columns) == 10
    assert set(reg_port.raw_columns) == set(HIGH_RISK_CUSTOMER.keys())


def test_unknown_model_returns_404(client: TestClient) -> None:
    resp = client.post("/api/predict", json={**HIGH_RISK_CUSTOMER, "model_id": "nonexistent_algo"})
    assert resp.status_code == 404


def test_batch_score_test_cohort_and_custom_rows(client: TestClient) -> None:
    resp = client.post(
        "/api/batch-score",
        json={"model_id": "gradient_boosting", "use_optimal_threshold": True, "use_test_cohort": True},
    )
    assert resp.status_code == 200
    body = resp.json()
    summary = body["summary"]
    assert summary["total_customers"] == 50
    assert summary["high_risk_count"] + summary["moderate_risk_count"] + summary["low_risk_count"] == 50
    assert summary["batch_accuracy"] is not None and summary["batch_accuracy"] > 0.70
    assert summary["batch_recall"] is not None and summary["batch_recall"] > 0.50
    assert summary["portfolio_roi_multiple"] > 0.0
    assert len(body["results"]) == 50
    assert set(body["results"][0]["input"].keys()) == {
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
    }

    # Custom unlabeled batch overrides default use_test_cohort=True
    custom_resp = client.post(
        "/api/batch-score",
        json={
            "model_id": "random_forest",
            "customers": [HIGH_RISK_CUSTOMER, OPTIMAL_LOW_RISK_CUSTOMER],
        },
    )
    assert custom_resp.status_code == 200
    custom_body = custom_resp.json()
    assert custom_body["summary"]["total_customers"] == 2
    assert custom_body["summary"]["batch_accuracy"] is None
    assert custom_body["summary"]["batch_recall"] is None
    assert custom_body["results"][0]["actual_exited"] is None


def test_batch_score_rejects_over_200_rows(client: TestClient) -> None:
    oversized = [OPTIMAL_LOW_RISK_CUSTOMER for _ in range(201)]
    resp = client.post("/api/batch-score", json={"customers": oversized, "use_test_cohort": False})
    assert resp.status_code == 422


def test_missing_artifacts_returns_503(tmp_path: pathlib.Path, monkeypatch: pytest.MonkeyPatch) -> None:
    import app.main as main_mod

    temp_reg = ModelRegistry(artifacts_dir=tmp_path)
    monkeypatch.setattr(main_mod, "registry", temp_reg)
    with TestClient(app) as tc:
        assert tc.get("/api/health").status_code == 503
        assert tc.get("/api/metrics").status_code == 503
        assert tc.get("/api/cohort-sample").status_code == 503
        assert tc.post("/api/predict", json=HIGH_RISK_CUSTOMER).status_code == 503


def test_portable_http_mode_blocks_knn_with_400(monkeypatch: pytest.MonkeyPatch) -> None:
    import app.main as main_mod

    port_reg = ModelRegistry(force_mode="portable_json")
    monkeypatch.setattr(main_mod, "registry", port_reg)
    with TestClient(app) as tc:
        h = tc.get("/api/health").json()
        assert h["inference_mode"] == "portable_json"
        assert h["playable_models"] == ["logreg", "sgd", "ridge", "decision_tree", "gradient_boosting"]
        assert tc.post("/api/predict", json={**HIGH_RISK_CUSTOMER, "model_id": "knn"}).status_code == 400
        ok = tc.post("/api/predict", json={**HIGH_RISK_CUSTOMER, "model_id": "gradient_boosting"})
        assert ok.status_code == 200
        assert len(ok.json()["model_consensus"]) == 5


HIGH_RISK_ZERO_REV_CARD = {
    "Customer_Age": 48,
    "Gender": "F",
    "Dependent_count": 3,
    "Education_Level": "Graduate",
    "Marital_Status": "Married",
    "Income_Category": "$40K - $60K",
    "Card_Category": "Blue",
    "Months_on_book": 38,
    "Total_Relationship_Count": 2,
    "Months_Inactive_12_mon": 4,
    "Contacts_Count_12_mon": 4,
    "Credit_Limit": 5200.0,
    "Total_Revolving_Bal": 0.0,
    "Avg_Open_To_Buy": 5200.0,
    "Total_Amt_Chng_Q4_Q1": 0.45,
    "Total_Trans_Amt": 1850.0,
    "Total_Trans_Ct": 26,
    "Total_Ct_Chng_Q4_Q1": 0.35,
    "Avg_Utilization_Ratio": 0.0,
}

LOYAL_CREDIT_CARD = {
    "Customer_Age": 42,
    "Gender": "M",
    "Dependent_count": 2,
    "Education_Level": "Graduate",
    "Marital_Status": "Married",
    "Income_Category": "$80K - $120K",
    "Card_Category": "Silver",
    "Months_on_book": 34,
    "Total_Relationship_Count": 5,
    "Months_Inactive_12_mon": 1,
    "Contacts_Count_12_mon": 1,
    "Credit_Limit": 14000.0,
    "Total_Revolving_Bal": 1650.0,
    "Avg_Open_To_Buy": 12350.0,
    "Total_Amt_Chng_Q4_Q1": 0.85,
    "Total_Trans_Amt": 5200.0,
    "Total_Trans_Ct": 84,
    "Total_Ct_Chng_Q4_Q1": 0.82,
    "Avg_Utilization_Ratio": 0.118,
}


def test_credit_health_and_metrics_return_us_credit_artifacts(client: TestClient) -> None:
    health = client.get("/api/health?dataset_id=us_credit")
    assert health.status_code == 200
    hdata = health.json()
    assert hdata["dataset_id"] == "us_credit"
    assert "us_credit" in hdata["available_datasets"]
    assert len(hdata["loaded_models"]) == 8

    metrics = client.get("/api/metrics?dataset_id=us_credit")
    assert metrics.status_code == 200
    on_disk = json.loads(
        (ROOT_DIR / "ml" / "artifacts" / "us_credit" / "benchmark_metrics.json").read_text(encoding="utf-8")
    )
    assert metrics.json() == on_disk


def test_credit_portable_vs_joblib_parity() -> None:
    reg_full = ModelRegistry(dataset_id="us_credit", force_mode="joblib_full")
    reg_port = ModelRegistry(dataset_id="us_credit", force_mode="portable_json")
    reg_full.load()
    reg_port.load()

    assert reg_port.inference_mode == "portable_json"
    assert reg_port.playable_models == ["logreg", "sgd", "ridge", "decision_tree", "gradient_boosting"]
    assert len(reg_port.raw_columns) == 19

    cohort = reg_full.get_cohort()
    cols = list(HIGH_RISK_ZERO_REV_CARD.keys())
    rows = [{c: r[c] for c in cols} for r in cohort]
    for mid in reg_port.playable_models:
        p_full = reg_full.predict_proba_batch(mid, rows)
        p_port = reg_port.predict_proba_batch(mid, rows)
        max_diff = max(abs(a - b) for a, b in zip(p_full, p_port))
        assert max_diff < 1e-5, f"us_credit parity mismatch on {mid}: {max_diff}"


@pytest.mark.parametrize("model_id", MODEL_ORDER)
def test_predict_credit_across_all_eight_models(client: TestClient, model_id: str) -> None:
    payload = {
        "dataset_id": "us_credit",
        "model_id": model_id,
        "use_optimal_threshold": True,
        **HIGH_RISK_ZERO_REV_CARD,
    }
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["dataset_id"] == "us_credit"
    assert body["model_id"] == model_id
    assert len(body["model_consensus"]) == 8
    # Even $0 Total_Revolving_Bal churners must report positive spend-anchored exposure & ROI
    assert body["financial_impact"]["capital_at_risk_usd"] > 0.0
    assert body["financial_impact"]["recommended_incentive_cost_usd"] > 0.0
    assert body["financial_impact"]["net_roi_multiple"] > 0.0
    assert len(body["what_if_actions"]) >= 1
    assert len(body["recommendations"]) >= 1


def test_predict_rejects_mismatched_schema_fields(client: TestClient) -> None:
    resp = client.post(
        "/api/predict",
        json={"dataset_id": "us_credit", "model_id": "gradient_boosting", **HIGH_RISK_CUSTOMER},
    )
    assert resp.status_code == 422


def test_batch_score_credit_cohort_and_custom_rows(client: TestClient) -> None:
    resp = client.post(
        "/api/batch-score",
        json={
            "dataset_id": "us_credit",
            "model_id": "gradient_boosting",
            "use_optimal_threshold": True,
            "use_test_cohort": True,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["dataset_id"] == "us_credit"
    assert body["summary"]["total_customers"] == 50
    assert body["summary"]["total_capital_at_risk_usd"] > 0.0
    assert body["summary"]["batch_accuracy"] is not None and body["summary"]["batch_accuracy"] > 0.70

    custom = client.post(
        "/api/batch-score",
        json={
            "dataset_id": "us_credit",
            "model_id": "gradient_boosting",
            "customers": [HIGH_RISK_ZERO_REV_CARD, LOYAL_CREDIT_CARD],
        },
    )
    assert custom.status_code == 200
    cbody = custom.json()
    assert cbody["summary"]["total_customers"] == 2
    assert cbody["summary"]["batch_accuracy"] is None

