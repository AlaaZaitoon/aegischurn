"""Generate frontend/src/config/defaultScenarios.ts from real trained Gradient Boosting models."""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.explainability import classify_risk_level, compute_explainability
from app.inference import CREDIT_FEATURE_ORDER, ModelRegistry, RAW_FEATURE_ORDER
from app.schemas import CreditPredictRequest, PredictRequest, PredictResponse

OUTPUT_PATH = ROOT_DIR / "frontend" / "src" / "config" / "defaultScenarios.ts"


def _score_case(
    reg: ModelRegistry,
    dataset_id: str,
    scenario_id: str,
    label: str,
    saved_at: str,
    raw_input: dict[str, Any],
) -> dict[str, Any]:
    cols = RAW_FEATURE_ORDER if dataset_id == "eu_retail" else CREDIT_FEATURE_ORDER
    row = {col: raw_input[col] for col in cols}
    schema_cls = PredictRequest if dataset_id == "eu_retail" else CreditPredictRequest
    # Validate strict Pydantic schema bounds before scoring
    validated = schema_cls(**row, dataset_id=dataset_id, model_id="gradient_boosting", use_optimal_threshold=True)

    prob_01 = reg.predict_proba_batch("gradient_boosting", [row])[0]
    threshold_used = reg.resolve_threshold("gradient_boosting", True)
    consensus = reg.predict_consensus(row, True, precomputed=("gradient_boosting", prob_01))
    explain = compute_explainability(reg, "gradient_boosting", row, prob_01, dataset_id=dataset_id)

    prob_pct = round(prob_01 * 100.0, 1)
    pred_flag: int = 1 if prob_01 >= threshold_used else 0

    response = PredictResponse(
        dataset_id=dataset_id,  # type: ignore[arg-type]
        model_id="gradient_boosting",
        model_name=reg.get_model_name("gradient_boosting"),
        probability=prob_pct,
        prediction=pred_flag,  # type: ignore[arg-type]
        threshold_used=threshold_used,
        risk_level=classify_risk_level(prob_pct),
        inference_ms=0.0,
        model_consensus=consensus,  # type: ignore[arg-type]
        factor_impacts=explain["factor_impacts"],  # type: ignore[arg-type]
        financial_impact=explain["financial_impact"],  # type: ignore[arg-type]
        what_if_actions=explain["what_if_actions"],  # type: ignore[arg-type]
        recommendations=explain["recommendations"],
    )

    clean_customer = {col: getattr(validated, col) for col in cols}
    return {
        "id": scenario_id,
        "datasetId": dataset_id,
        "savedAt": saved_at,
        "label": label,
        "customer": clean_customer,
        "prediction": response.model_dump(),
    }


def main() -> None:
    eu_reg = ModelRegistry(dataset_id="eu_retail")
    us_reg = ModelRegistry(dataset_id="us_credit")
    eu_cohort = {x["customer_id"]: x for x in eu_reg.get_cohort()}
    us_cohort = {x["customer_id"]: x for x in us_reg.get_cohort()}

    eu_low_france = {
        "CreditScore": 639,
        "Geography": "France",
        "Gender": "Female",
        "Age": 37,
        "Tenure": 4,
        "Balance": 116122.0,
        "NumOfProducts": 2,
        "HasCrCard": 0,
        "IsActiveMember": 1,
        "EstimatedSalary": 181851.0,
    }
    eu_high_germany = {
        "CreditScore": 469,
        "Geography": "Germany",
        "Gender": "Female",
        "Age": 52,
        "Tenure": 8,
        "Balance": 139493.0,
        "NumOfProducts": 3,
        "HasCrCard": 0,
        "IsActiveMember": 0,
        "EstimatedSalary": 150093.0,
    }

    specs: list[tuple[ModelRegistry, str, str, str, str, dict[str, Any]]] = [
        (eu_reg, "eu_retail", "eu-def-1", "37 · France · 2P", "Preset · Low", eu_low_france),
        (us_reg, "us_credit", "us-def-1", "54 · Silver · 87tx", "Preset · Low", us_cohort["CARD-002"]),
        (eu_reg, "eu_retail", "eu-def-4", "52 · Germany · 3P", "Preset · High", eu_high_germany),
        (us_reg, "us_credit", "us-def-4", "45 · Blue · $0 Rev", "Preset · High", us_cohort["CARD-028"]),
        (eu_reg, "eu_retail", "eu-def-3", "40 · Germany · 1P", "Preset · Mod", eu_cohort["TEST-048"]),
        (us_reg, "us_credit", "us-def-2", "41 · Blue · 37tx", "Preset · Mod", us_cohort["CARD-016"]),
        (eu_reg, "eu_retail", "eu-def-2", "29 · Spain · $0 Bal", "Preset · Low", eu_cohort["TEST-013"]),
        (us_reg, "us_credit", "us-def-3", "50 · Silver · $34.5k", "Preset · High", us_cohort["CARD-009"]),
    ]

    scenarios = [_score_case(reg, ds, sid, lbl, tag, raw) for reg, ds, sid, lbl, tag, raw in specs]

    header = (
        "// Auto-generated from trained Gradient Boosting models via ml/build_default_scenarios.py\n"
        "import type { SavedScenario } from '../types/api';\n\n"
        "export const DEFAULT_SAVED_SCENARIOS: SavedScenario[] = "
    )
    ts_body = header + json.dumps(scenarios, indent=2) + ";\n"
    OUTPUT_PATH.write_text(ts_body, encoding="utf-8")

    print(f"Wrote {len(scenarios)} model-verified default scenarios to {OUTPUT_PATH}:")
    for item in scenarios:
        p = item["prediction"]
        print(
            f"  {item['id']} | {item['datasetId']:9s} | {item['label']:22s} | "
            f"{p['probability']:5.1f}% ({p['risk_level']:8s}) | "
            f"AtRisk=${p['financial_impact']['capital_at_risk_usd']:,.0f}"
        )


if __name__ == "__main__":
    main()
