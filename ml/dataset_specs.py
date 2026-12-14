"""Dataset specifications, clean CSV ingestion, and deterministic feature builders."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

import numpy as np
import pandas as pd

DatasetId = Literal["eu_retail", "us_credit"]

ROOT_DIR = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class DatasetSpec:
    """Immutable metadata and schema definition for one churn dataset."""

    dataset_id: DatasetId
    display_name: str
    source_csv_name: str
    data_path: Path
    artifacts_dir: Path
    raw_feature_cols: tuple[str, ...]
    numeric_cols: tuple[str, ...]
    binary_cols: tuple[str, ...]
    categorical_cols: tuple[str, ...]
    engineered_continuous_cols: tuple[str, ...]
    engineered_binary_cols: tuple[str, ...]
    raw_feature_set_name: str
    engineered_feature_set_name: str


EU_SPEC = DatasetSpec(
    dataset_id="eu_retail",
    display_name="EU Retail Bank (Churn_Modelling.csv)",
    source_csv_name="Churn_Modelling.csv",
    data_path=ROOT_DIR / "Churn_Modelling.csv",
    artifacts_dir=ROOT_DIR / "ml" / "artifacts",
    raw_feature_cols=(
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
    ),
    numeric_cols=(
        "CreditScore",
        "Age",
        "Tenure",
        "Balance",
        "NumOfProducts",
        "EstimatedSalary",
    ),
    binary_cols=("HasCrCard", "IsActiveMember"),
    categorical_cols=("Geography", "Gender"),
    engineered_continuous_cols=(
        "BalanceToSalaryRatio",
        "TenureByAge",
        "ProductsPerTenure",
    ),
    engineered_binary_cols=("HasZeroBalance", "IsPeakChurnAge"),
    raw_feature_set_name="raw_10",
    engineered_feature_set_name="engineered_15",
)

CREDIT_SPEC = DatasetSpec(
    dataset_id="us_credit",
    display_name="Credit Card Portfolio (BankChurners.csv)",
    source_csv_name="BankChurners.csv",
    data_path=ROOT_DIR / "ml" / "data" / "BankChurners.csv",
    artifacts_dir=ROOT_DIR / "ml" / "artifacts" / "us_credit",
    raw_feature_cols=(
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
    ),
    numeric_cols=(
        "Customer_Age",
        "Dependent_count",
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
    ),
    binary_cols=(),
    categorical_cols=(
        "Gender",
        "Education_Level",
        "Marital_Status",
        "Income_Category",
        "Card_Category",
    ),
    engineered_continuous_cols=(
        "AvgTicketSize",
        "TransVelocityPerMonth",
        "RevolvingRatio",
    ),
    engineered_binary_cols=("ZeroRevolving", "LowTransWarning"),
    raw_feature_set_name="raw_19",
    engineered_feature_set_name="engineered_24",
)

DATASET_SPECS: dict[DatasetId, DatasetSpec] = {
    "eu_retail": EU_SPEC,
    "us_credit": CREDIT_SPEC,
}


def get_dataset_spec(dataset_id: str) -> DatasetSpec:
    """Resolve validated DatasetSpec for a known dataset identifier."""
    if dataset_id not in DATASET_SPECS:
        raise ValueError(f"Unknown dataset_id '{dataset_id}'. Expected one of: {list(DATASET_SPECS.keys())}")
    return DATASET_SPECS[dataset_id]  # type: ignore[index]


def load_dataset_frame(dataset_id: DatasetId) -> tuple[pd.DataFrame, pd.Series]:
    """Load CSV, strip leakage/ID columns, validate row counts, and return (X, y)."""
    spec = get_dataset_spec(dataset_id)
    df = pd.read_csv(spec.data_path)
    if int(df.isna().sum().sum()) != 0:
        raise AssertionError(f"Expected 0 missing values in {spec.source_csv_name}")

    if dataset_id == "eu_retail":
        if len(df) != 10000:
            raise AssertionError(f"Expected 10,000 rows in {spec.source_csv_name}, got {len(df)}")
        X = df[list(spec.raw_feature_cols)].copy()
        y = df["Exited"].astype(int).reset_index(drop=True)
        return X.reset_index(drop=True), y

    if len(df) != 10127:
        raise AssertionError(f"Expected 10,127 rows in {spec.source_csv_name}, got {len(df)}")

    # Drop CLIENTNUM, target text, and Naive Bayes target-leakage columns immediately
    leak_cols = [c for c in df.columns if c.startswith("Naive_Bayes_Classifier_")]
    drop_cols = ["CLIENTNUM", "Attrition_Flag", *leak_cols]
    clean = df.drop(columns=[c for c in drop_cols if c in df.columns]).copy()
    X = clean[list(spec.raw_feature_cols)].copy()
    y = df["Attrition_Flag"].astype(str).str.strip().eq("Attrited Customer").astype(int).reset_index(drop=True)
    return X.reset_index(drop=True), y


def featurize_row_dict(row: dict[str, Any], use_engineered: bool, dataset_id: str = "eu_retail") -> dict[str, Any]:
    """Compute engineered domain features on one raw record cleanly matching dataset pipeline."""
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


def featurize_dataframe(X: Any, enabled: bool, dataset_id: str = "eu_retail") -> pd.DataFrame:
    """Vectorized domain feature generation aligned 1:1 with featurize_row_dict."""
    spec = get_dataset_spec(dataset_id)
    df = pd.DataFrame(X).copy()
    raw_cols = list(spec.raw_feature_cols)
    if not enabled:
        return df[raw_cols].copy()

    if dataset_id == "us_credit":
        trans_amt = df["Total_Trans_Amt"].astype(float)
        trans_ct = df["Total_Trans_Ct"].astype(float)
        months = np.maximum(df["Months_on_book"].astype(float), 12.0)
        limit = np.maximum(df["Credit_Limit"].astype(float), 1.0)
        revolving = df["Total_Revolving_Bal"].astype(float)
        df["AvgTicketSize"] = trans_amt / np.maximum(trans_ct, 1.0)
        df["TransVelocityPerMonth"] = trans_ct / months
        df["RevolvingRatio"] = revolving / limit
        df["ZeroRevolving"] = (revolving == 0.0).astype(int)
        df["LowTransWarning"] = (trans_ct < 50.0).astype(int)
        return df

    balance = df["Balance"].astype(float)
    salary = df["EstimatedSalary"].astype(float)
    age = df["Age"].astype(float)
    tenure = df["Tenure"].astype(float)
    products = df["NumOfProducts"].astype(float)

    df["HasZeroBalance"] = (balance == 0.0).astype(int)
    df["BalanceToSalaryRatio"] = balance / (salary + 1.0)
    df["TenureByAge"] = tenure / np.maximum(age, 18.0)
    df["ProductsPerTenure"] = products / (tenure + 1.0)
    df["IsPeakChurnAge"] = ((age >= 45.0) & (age <= 60.0)).astype(int)
    return df
