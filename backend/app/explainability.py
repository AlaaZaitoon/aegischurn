"""Counterfactual factor impacts, banking Capital-at-Risk ROI, What-If simulator, and advisor notes."""
from __future__ import annotations

from typing import Any, Callable, Literal

from app.inference import ModelRegistry, classify_risk_level

HEALTHY_REFERENCE: dict[str, Any] = {
    "CreditScore": 720,
    "Geography": "France",
    "Gender": "Male",
    "Age": 32,
    "Tenure": 6,
    "Balance": 45000.0,
    "NumOfProducts": 2,
    "HasCrCard": 1,
    "IsActiveMember": 1,
    "EstimatedSalary": 100000.0,
}

CounterfactualSpec = tuple[str, Callable[[dict[str, Any]], str], Callable[[dict[str, Any]], str]]

COUNTERFACTUAL_SPECS: list[CounterfactualSpec] = [
    (
        "NumOfProducts",
        lambda r: f"Product Bundle ({r['NumOfProducts']})",
        lambda r: str(r["NumOfProducts"]),
    ),
    (
        "Age",
        lambda r: f"Age ({r['Age']} yrs)",
        lambda r: str(r["Age"]),
    ),
    (
        "IsActiveMember",
        lambda r: "Inactive Membership" if int(r["IsActiveMember"]) == 0 else "Active Membership",
        lambda r: "Active" if int(r["IsActiveMember"]) == 1 else "Inactive",
    ),
    (
        "Geography",
        lambda r: f"{r['Geography']} Region",
        lambda r: str(r["Geography"]),
    ),
    (
        "Balance",
        lambda r: "Zero Balance" if float(r["Balance"]) == 0.0 else f"Balance (${float(r['Balance']):,.0f})",
        lambda r: f"${float(r['Balance']):,.0f}",
    ),
    (
        "CreditScore",
        lambda r: f"Credit Score ({r['CreditScore']})",
        lambda r: str(r["CreditScore"]),
    ),
    (
        "Tenure",
        lambda r: f"Tenure ({r['Tenure']} yrs)",
        lambda r: f"{r['Tenure']} yrs",
    ),
    (
        "HasCrCard",
        lambda r: "Credit Card Holder" if int(r["HasCrCard"]) == 1 else "No Credit Card",
        lambda r: "Yes" if int(r["HasCrCard"]) == 1 else "No",
    ),
]


def compute_financial_impact(
    balance: float,
    num_products: int,
    prob_01: float,
    risk_level: Literal["low", "moderate", "high"],
) -> dict[str, float]:
    """Translate churn probability and account balance into executive banking ROI figures."""
    balance_usd = round(float(balance), 2)
    capital_at_risk_usd = round(balance_usd * prob_01, 2)
    annual_revenue_value_usd = round(balance_usd * 0.032 + float(num_products) * 120.0, 2)
    cost_usd = 0.0 if risk_level == "low" else (150.0 if risk_level == "moderate" else 450.0)
    expected_saved_capital_usd = round(capital_at_risk_usd * 0.60, 2)
    net_roi_multiple = round(expected_saved_capital_usd / cost_usd, 2) if cost_usd > 0.0 else 0.0
    return {
        "balance_usd": balance_usd,
        "capital_at_risk_usd": capital_at_risk_usd,
        "annual_revenue_value_usd": annual_revenue_value_usd,
        "recommended_incentive_cost_usd": cost_usd,
        "expected_saved_capital_usd": expected_saved_capital_usd,
        "net_roi_multiple": net_roi_multiple,
    }


def generate_recommendations(row: dict[str, Any], prob_01: float) -> list[str]:
    """Return concise single-sentence banking notes verified against Churn_Modelling.csv."""
    notes: list[str] = []
    products = int(row["NumOfProducts"])
    active = int(row["IsActiveMember"])
    geo = str(row["Geography"])
    age = int(row["Age"])
    balance = float(row["Balance"])

    if products >= 3:
        notes.append(
            "3-4 products show 82.7%-100% churn; consolidating to 2 products reaches the 7.6% baseline."
        )
    elif products == 1:
        notes.append(
            "Single-product accounts leave at 27.7% vs 7.6% for two products; anchor with a second product."
        )

    if active == 0:
        notes.append(
            "Inactive accounts exit nearly twice as often (26.9% vs 14.3%); prompt direct reactivation."
        )

    if geo == "Germany" and prob_01 >= 0.35:
        notes.append(
            "Germany churn runs at 32.4% (2x France/Spain); benchmark competing regional deposit rates."
        )

    if 45 <= age <= 60 and balance >= 80000.0:
        notes.append(
            "Ages 45-60 carry peak churn risk (56.2% in ages 51-60) alongside high balances; assign RM review."
        )

    if not notes:
        if prob_01 < 0.25:
            notes.append(
                "Low-risk profile aligned with retained baseline; maintain standard periodic check-ins."
            )
        else:
            notes.append(
                "Moderate churn risk across multiple attributes; schedule a quarterly product review."
            )
    return notes[:4]


HEALTHY_REFERENCE_CREDIT: dict[str, Any] = {
    "Customer_Age": 45,
    "Gender": "M",
    "Dependent_count": 2,
    "Education_Level": "Graduate",
    "Marital_Status": "Married",
    "Income_Category": "$60K - $80K",
    "Card_Category": "Blue",
    "Months_on_book": 36,
    "Total_Relationship_Count": 4,
    "Months_Inactive_12_mon": 1,
    "Contacts_Count_12_mon": 1,
    "Credit_Limit": 8500.0,
    "Total_Revolving_Bal": 1450.0,
    "Avg_Open_To_Buy": 7050.0,
    "Total_Amt_Chng_Q4_Q1": 0.78,
    "Total_Trans_Amt": 4800.0,
    "Total_Trans_Ct": 78,
    "Total_Ct_Chng_Q4_Q1": 0.75,
    "Avg_Utilization_Ratio": 0.17,
}

COUNTERFACTUAL_SPECS_CREDIT: list[CounterfactualSpec] = [
    (
        "Total_Trans_Ct",
        lambda r: f"Annual Swipes ({int(r['Total_Trans_Ct'])})",
        lambda r: f"{int(r['Total_Trans_Ct'])} tx",
    ),
    (
        "Total_Trans_Amt",
        lambda r: f"Annual Spend (${float(r['Total_Trans_Amt']):,.0f})",
        lambda r: f"${float(r['Total_Trans_Amt']):,.0f}",
    ),
    (
        "Total_Revolving_Bal",
        lambda r: "Zero Revolving Balance"
        if float(r["Total_Revolving_Bal"]) == 0.0
        else f"Revolving Bal (${float(r['Total_Revolving_Bal']):,.0f})",
        lambda r: f"${float(r['Total_Revolving_Bal']):,.0f}",
    ),
    (
        "Months_Inactive_12_mon",
        lambda r: f"Inactive Months ({int(r['Months_Inactive_12_mon'])}m)",
        lambda r: f"{int(r['Months_Inactive_12_mon'])} mo",
    ),
    (
        "Contacts_Count_12_mon",
        lambda r: f"Support Contacts ({int(r['Contacts_Count_12_mon'])})",
        lambda r: str(int(r["Contacts_Count_12_mon"])),
    ),
    (
        "Total_Relationship_Count",
        lambda r: f"Relationship Bundle ({int(r['Total_Relationship_Count'])})",
        lambda r: f"{int(r['Total_Relationship_Count'])} prod",
    ),
    (
        "Total_Ct_Chng_Q4_Q1",
        lambda r: f"Q4/Q1 Count Ratio ({float(r['Total_Ct_Chng_Q4_Q1']):.2f})",
        lambda r: f"{float(r['Total_Ct_Chng_Q4_Q1']):.2f}x",
    ),
    (
        "Avg_Utilization_Ratio",
        lambda r: f"Utilization ({float(r['Avg_Utilization_Ratio']) * 100:.0f}%)",
        lambda r: f"{float(r['Avg_Utilization_Ratio']) * 100:.1f}%",
    ),
]


def compute_credit_financial_impact(
    row: dict[str, Any],
    prob_01: float,
    risk_level: Literal["low", "moderate", "high"],
) -> dict[str, float]:
    """Translate churn probability and annual card spend into credit-card retention ROI."""
    spend_usd = round(float(row["Total_Trans_Amt"]), 2)
    revolving_usd = round(float(row["Total_Revolving_Bal"]), 2)
    products = float(row["Total_Relationship_Count"])
    capital_at_risk_usd = round(spend_usd * prob_01, 2)
    annual_revenue_value_usd = round(spend_usd * 0.024 + revolving_usd * 0.14 + products * 45.0, 2)
    cost_usd = 0.0 if risk_level == "low" else (35.0 if risk_level == "moderate" else 75.0)
    expected_saved_capital_usd = round(capital_at_risk_usd * 0.55, 2)
    net_roi_multiple = round(expected_saved_capital_usd / cost_usd, 2) if cost_usd > 0.0 else 0.0
    return {
        "balance_usd": spend_usd,
        "capital_at_risk_usd": capital_at_risk_usd,
        "annual_revenue_value_usd": annual_revenue_value_usd,
        "recommended_incentive_cost_usd": cost_usd,
        "expected_saved_capital_usd": expected_saved_capital_usd,
        "net_roi_multiple": net_roi_multiple,
    }


def generate_credit_recommendations(row: dict[str, Any], prob_01: float) -> list[str]:
    """Return single-sentence retention notes tailored to BankChurners behavior signals."""
    notes: list[str] = []
    trans_ct = int(row["Total_Trans_Ct"])
    inactive = int(row["Months_Inactive_12_mon"])
    contacts = int(row["Contacts_Count_12_mon"])
    revolving = float(row["Total_Revolving_Bal"])
    rels = int(row["Total_Relationship_Count"])

    if trans_ct < 50:
        notes.append(
            "Under 50 annual transactions strongly predicts card exit; incentivize recurring category spend."
        )
    if inactive >= 3:
        notes.append(
            "3+ inactive months indicate dormant card behavior; trigger a targeted cashback reactivation offer."
        )
    if contacts >= 4:
        notes.append(
            "4+ support contacts signal unresolved friction; route priority service resolution immediately."
        )
    if revolving == 0.0:
        notes.append(
            "$0 revolving balance indicates paid-down cardholders prone to silent closure; offer zero-fee balance anchor."
        )
    if rels <= 2:
        notes.append(
            "Fewer than 3 linked banking products raises exit risk; bundle auto-pay savings or autopay perks."
        )
    if not notes:
        notes.append(
            "Healthy swipe cadence and utilization align with retained core cardholders; keep standard engagement."
            if prob_01 < 0.25
            else "Balanced multi-factor risk suggests monitoring Q4/Q1 transaction cadence closely."
        )
    return notes[:4]


def _build_credit_what_if_candidates(row: dict[str, Any]) -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []
    trans_ct = int(row["Total_Trans_Ct"])
    trans_amt = float(row["Total_Trans_Amt"])
    if trans_ct < 70:
        target_ct = 78
        lifted_amt = round(min(45000.0, max(trans_amt, trans_amt * (target_ct / max(trans_ct, 1)))), 0)
        candidates.append(
            {
                "action_id": "lift_transactions",
                "title": "Boost annual swipes to 78",
                "description": "High swipe cadence cuts card exit risk sharply across all tiers.",
                "changes": {"Total_Trans_Ct": target_ct, "Total_Trans_Amt": lifted_amt},
            }
        )
    if int(row["Months_Inactive_12_mon"]) >= 2:
        candidates.append(
            {
                "action_id": "reduce_inactivity",
                "title": "Reactivate to <= 1 inactive mo",
                "description": "Restoring monthly billing usage reduces dormant closure risk.",
                "changes": {"Months_Inactive_12_mon": 1},
            }
        )
    if int(row["Contacts_Count_12_mon"]) >= 3:
        candidates.append(
            {
                "action_id": "resolve_contacts",
                "title": "Resolve support friction",
                "description": "Lowering repeat service calls stabilizes elevated card exit risk.",
                "changes": {"Contacts_Count_12_mon": 1},
            }
        )
    if int(row["Total_Relationship_Count"]) < 4:
        candidates.append(
            {
                "action_id": "deepen_bundle",
                "title": "Deepen to 4 bank products",
                "description": "4+ linked accounts anchor multi-year cardholder retention.",
                "changes": {"Total_Relationship_Count": 4},
            }
        )
    if float(row["Total_Ct_Chng_Q4_Q1"]) < 0.65:
        candidates.append(
            {
                "action_id": "stabilize_q4_cadence",
                "title": "Restore Q4/Q1 cadence (0.78x)",
                "description": "Reversing a Q4 transaction drop prevents silent wallet share loss.",
                "changes": {"Total_Ct_Chng_Q4_Q1": 0.78},
            }
        )
    return candidates


def _build_what_if_candidates(row: dict[str, Any]) -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []
    if int(row["IsActiveMember"]) == 0:
        candidates.append(
            {
                "action_id": "reactivate_member",
                "title": "Reactivate account",
                "description": "Active members leave half as often as inactive ones (14.3% vs 26.9%).",
                "changes": {"IsActiveMember": 1},
            }
        )
    if int(row["NumOfProducts"]) != 2:
        candidates.append(
            {
                "action_id": "optimize_products",
                "title": "Move to 2 products",
                "description": "Accounts with 2 products have the lowest exit rate in the dataset (7.6%).",
                "changes": {"NumOfProducts": 2},
            }
        )
    if int(row["HasCrCard"]) == 0:
        candidates.append(
            {
                "action_id": "add_credit_card",
                "title": "Add credit card",
                "description": "Link a zero-fee card to anchor monthly spending.",
                "changes": {"HasCrCard": 1},
            }
        )
    return candidates


def compute_explainability(
    registry: ModelRegistry,
    model_id: str,
    row: dict[str, Any],
    base_prob_01: float,
    dataset_id: str | None = None,
) -> dict[str, Any]:
    """Compute counterfactual impacts, What-If simulations, financial ROI, and recommendations."""
    ds = dataset_id or getattr(registry, "dataset_id", "eu_retail")
    ref_map = HEALTHY_REFERENCE_CREDIT if ds == "us_credit" else HEALTHY_REFERENCE
    cf_specs = COUNTERFACTUAL_SPECS_CREDIT if ds == "us_credit" else COUNTERFACTUAL_SPECS
    base_prob_pct = round(base_prob_01 * 100.0, 1)

    # Prepare one vectorized batch combining counterfactual reference swaps + single What-If levers
    batch_rows: list[dict[str, Any]] = []
    cf_meta: list[tuple[str, str, str]] = []
    for feat, label_fn, val_fn in cf_specs:
        ref_val = ref_map[feat]
        if row[feat] != ref_val:
            alt = dict(row)
            alt[feat] = ref_val
            batch_rows.append(alt)
            cf_meta.append((feat, label_fn(row), val_fn(row)))

    candidates = _build_credit_what_if_candidates(row) if ds == "us_credit" else _build_what_if_candidates(row)
    wi_start = len(batch_rows)
    for cand in candidates:
        sim = dict(row)
        sim.update(cand["changes"])
        batch_rows.append(sim)

    probs = registry.predict_proba_batch(model_id, batch_rows) if batch_rows else []

    factor_impacts: list[dict[str, Any]] = []
    for idx, (feat, label, curr_val) in enumerate(cf_meta):
        p_alt = probs[idx]
        impact_pct = round((base_prob_01 - p_alt) * 100.0, 1)
        if abs(impact_pct) >= 0.5:
            factor_impacts.append(
                {
                    "feature": feat,
                    "label": label,
                    "impact_pct": impact_pct,
                    "current_value": curr_val,
                }
            )
    factor_impacts.sort(key=lambda d: abs(d["impact_pct"]), reverse=True)

    all_singles: list[dict[str, Any]] = []
    for idx, cand in enumerate(candidates):
        p_new = probs[wi_start + idx]
        new_prob_pct = round(p_new * 100.0, 1)
        delta_pct = round(new_prob_pct - base_prob_pct, 1)
        all_singles.append(
            {
                "action_id": cand["action_id"],
                "title": cand["title"],
                "description": cand["description"],
                "changes": cand["changes"],
                "new_probability": new_prob_pct,
                "delta_pct": delta_pct,
                "new_risk_level": classify_risk_level(new_prob_pct),
            }
        )

    # Sort lowest resulting probability / biggest drop first; keep helpful risk-reducing actions
    all_singles.sort(key=lambda a: a["delta_pct"])
    what_if_actions: list[dict[str, Any]] = [a for a in all_singles if a["delta_pct"] < 0.0]

    # Evaluate combining the top two available levers when two or more levers exist
    if len(all_singles) >= 2:
        top_pair = all_singles[:2]
        merged_changes: dict[str, int | float | str] = {}
        for act in top_pair:
            merged_changes.update(act["changes"])
        sim_combo = dict(row)
        sim_combo.update(merged_changes)
        p_combo = registry.predict_proba_batch(model_id, [sim_combo])[0]
        combo_pct = round(p_combo * 100.0, 1)
        combo_delta = round(combo_pct - base_prob_pct, 1)
        best_single_pct = all_singles[0]["new_probability"]
        if combo_delta < 0.0 and combo_pct < best_single_pct:
            what_if_actions.append(
                {
                    "action_id": "combined_retention_plan",
                    "title": "Apply top two changes",
                    "description": f"Combines '{top_pair[0]['title']}' and '{top_pair[1]['title']}' together.",
                    "changes": merged_changes,
                    "new_probability": combo_pct,
                    "delta_pct": combo_delta,
                    "new_risk_level": classify_risk_level(combo_pct),
                }
            )

    risk_level = classify_risk_level(base_prob_pct)
    if ds == "us_credit":
        financial_impact = compute_credit_financial_impact(row, prob_01=base_prob_01, risk_level=risk_level)
        recommendations = generate_credit_recommendations(row, base_prob_01)
    else:
        financial_impact = compute_financial_impact(
            balance=float(row["Balance"]),
            num_products=int(row["NumOfProducts"]),
            prob_01=base_prob_01,
            risk_level=risk_level,
        )
        recommendations = generate_recommendations(row, base_prob_01)

    return {
        "factor_impacts": factor_impacts,
        "financial_impact": financial_impact,
        "what_if_actions": what_if_actions,
        "recommendations": recommendations,
    }
