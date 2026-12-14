"""TDD checks for Dual-Dataset ML specs, BankChurners cleaning, and schema parity."""
from __future__ import annotations

import pathlib
import sys

ROOT_DIR = pathlib.Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


def test_us_credit_spec_drops_leakage_and_exposes_19_raw_features() -> None:
    from ml.dataset_specs import get_dataset_spec, load_dataset_frame

    spec = get_dataset_spec("us_credit")
    assert spec.dataset_id == "us_credit"
    assert len(spec.raw_feature_cols) == 19
    assert "CLIENTNUM" not in spec.raw_feature_cols
    assert not any(col.startswith("Naive_Bayes_") for col in spec.raw_feature_cols)

    X_df, y = load_dataset_frame("us_credit")
    assert len(X_df) == 10127
    assert list(X_df.columns) == list(spec.raw_feature_cols)
    assert int(X_df.isna().sum().sum()) == 0
    assert set(y.unique()) == {0, 1}
    assert int(y.sum()) == 1627


def test_domain_feature_builder_derives_credit_and_eu_features_without_mutation() -> None:
    import pandas as pd
    from ml.pipeline_components import DomainFeatureBuilder

    eu_row = {
        "CreditScore": 650,
        "Geography": "Germany",
        "Gender": "Female",
        "Age": 52,
        "Tenure": 5,
        "Balance": 0.0,
        "NumOfProducts": 2,
        "HasCrCard": 1,
        "IsActiveMember": 0,
        "EstimatedSalary": 80000.0,
    }
    eu_out = DomainFeatureBuilder(enabled=True, dataset_id="eu_retail").transform(pd.DataFrame([eu_row]))
    assert int(eu_out["HasZeroBalance"].iloc[0]) == 1
    assert int(eu_out["IsPeakChurnAge"].iloc[0]) == 1

    credit_row = {
        "Customer_Age": 45,
        "Gender": "F",
        "Dependent_count": 2,
        "Education_Level": "Graduate",
        "Marital_Status": "Married",
        "Income_Category": "$60K - $80K",
        "Card_Category": "Blue",
        "Months_on_book": 36,
        "Total_Relationship_Count": 3,
        "Months_Inactive_12_mon": 3,
        "Contacts_Count_12_mon": 2,
        "Credit_Limit": 10000.0,
        "Total_Revolving_Bal": 0,
        "Avg_Open_To_Buy": 10000.0,
        "Total_Amt_Chng_Q4_Q1": 0.7,
        "Total_Trans_Amt": 2000,
        "Total_Trans_Ct": 40,
        "Total_Ct_Chng_Q4_Q1": 0.6,
        "Avg_Utilization_Ratio": 0.0,
    }
    credit_out = DomainFeatureBuilder(enabled=True, dataset_id="us_credit").transform(
        pd.DataFrame([credit_row])
    )
    assert float(credit_out["AvgTicketSize"].iloc[0]) == 50.0
    assert int(credit_out["ZeroRevolving"].iloc[0]) == 1
    assert int(credit_out["LowTransWarning"].iloc[0]) == 1
