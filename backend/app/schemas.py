"""Pydantic v2 request and response schemas aligned to Churn_Modelling.csv."""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

DatasetId = Literal["eu_retail", "us_credit"]


class CustomerInput(BaseModel):
    """Exact 10 raw banking attributes accepted by the ML pipeline."""

    model_config = ConfigDict(extra="forbid")

    CreditScore: int = Field(..., ge=300, le=900, examples=[619])
    Geography: Literal["France", "Germany", "Spain"]
    Gender: Literal["Female", "Male"]
    Age: int = Field(..., ge=18, le=100, examples=[42])
    Tenure: int = Field(..., ge=0, le=10, examples=[3])
    Balance: float = Field(..., ge=0.0, le=300000.0, examples=[124500.5])
    NumOfProducts: int = Field(..., ge=1, le=4, examples=[2])
    HasCrCard: Literal[0, 1]
    IsActiveMember: Literal[0, 1]
    EstimatedSalary: float = Field(..., ge=0.0, le=250000.0, examples=[101348.88])


class PredictRequest(CustomerInput):
    """Single-customer EU prediction request with dataset/model selector and threshold toggle."""

    dataset_id: Literal["eu_retail"] = Field(default="eu_retail")
    model_id: str = Field(default="gradient_boosting")
    use_optimal_threshold: bool = Field(default=True)


class CreditCardCustomerInput(BaseModel):
    """Exact 19 raw credit-card attributes accepted by the BankChurners pipeline."""

    model_config = ConfigDict(extra="forbid")

    Customer_Age: int = Field(..., ge=18, le=100)
    Gender: Literal["F", "M"]
    Dependent_count: int = Field(..., ge=0, le=10)
    Education_Level: Literal[
        "Uneducated",
        "High School",
        "College",
        "Graduate",
        "Post-Graduate",
        "Doctorate",
        "Unknown",
    ]
    Marital_Status: Literal["Married", "Single", "Divorced", "Unknown"]
    Income_Category: Literal[
        "Less than $40K",
        "$40K - $60K",
        "$60K - $80K",
        "$80K - $120K",
        "$120K +",
        "Unknown",
    ]
    Card_Category: Literal["Blue", "Silver", "Gold", "Platinum"]
    Months_on_book: int = Field(..., ge=1, le=72)
    Total_Relationship_Count: int = Field(..., ge=1, le=6)
    Months_Inactive_12_mon: int = Field(..., ge=0, le=12)
    Contacts_Count_12_mon: int = Field(..., ge=0, le=12)
    Credit_Limit: float = Field(..., ge=500.0, le=50000.0)
    Total_Revolving_Bal: float = Field(..., ge=0.0, le=50000.0)
    Avg_Open_To_Buy: float = Field(..., ge=0.0, le=50000.0)
    Total_Amt_Chng_Q4_Q1: float = Field(..., ge=0.0, le=5.0)
    Total_Trans_Amt: float = Field(..., ge=0.0, le=50000.0)
    Total_Trans_Ct: int = Field(..., ge=1, le=200)
    Total_Ct_Chng_Q4_Q1: float = Field(..., ge=0.0, le=5.0)
    Avg_Utilization_Ratio: float = Field(..., ge=0.0, le=1.0)


class CreditPredictRequest(CreditCardCustomerInput):
    """Single-customer credit-card prediction request matching BankChurners schema."""

    dataset_id: Literal["us_credit"] = Field(default="us_credit")
    model_id: str = Field(default="gradient_boosting")
    use_optimal_threshold: bool = Field(default=True)


class ModelConsensusItem(BaseModel):
    """Live score produced by one model inside the eight-model benchmark."""

    model_id: str
    name: str
    probability: float
    threshold_used: float
    prediction: Literal[0, 1]
    risk_level: Literal["low", "moderate", "high"]


class FactorImpactItem(BaseModel):
    """Counterfactual risk shift measured against the retained customer reference."""

    feature: str
    label: str
    impact_pct: float
    current_value: str


class FinancialImpact(BaseModel):
    """Banking balance and retention ROI metrics derived from churn probability."""

    balance_usd: float
    capital_at_risk_usd: float
    annual_revenue_value_usd: float
    recommended_incentive_cost_usd: float
    expected_saved_capital_usd: float
    net_roi_multiple: float


class WhatIfAction(BaseModel):
    """Executable retention intervention simulated live through the active model."""

    action_id: str
    title: str
    description: str
    changes: dict[str, int | float | str]
    new_probability: float
    delta_pct: float
    new_risk_level: Literal["low", "moderate", "high"]


class PredictResponse(BaseModel):
    """Complete prediction, multi-model consensus, explainability, and ROI payload."""

    dataset_id: DatasetId = "eu_retail"
    model_id: str
    model_name: str
    probability: float
    prediction: Literal[0, 1]
    threshold_used: float
    risk_level: Literal["low", "moderate", "high"]
    inference_ms: float
    model_consensus: list[ModelConsensusItem]
    factor_impacts: list[FactorImpactItem]
    financial_impact: FinancialImpact
    what_if_actions: list[WhatIfAction]
    recommendations: list[str]


class BatchCustomerItem(CustomerInput):
    """Single batch entry with optional identifier and ground-truth exit label."""

    customer_id: str | None = None
    actual_exited: Literal[0, 1] | None = None


class BatchCreditCustomerItem(CreditCardCustomerInput):
    """Single US credit-card batch entry with optional identifier and actual label."""

    customer_id: str | None = None
    actual_exited: Literal[0, 1] | None = None


class BatchScoreRequest(BaseModel):
    """Portfolio batch request for EU deposit holdout cohort or uploaded rows."""

    model_config = ConfigDict(extra="forbid")

    dataset_id: Literal["eu_retail"] = Field(default="eu_retail")
    model_id: str = Field(default="gradient_boosting")
    use_optimal_threshold: bool = Field(default=True)
    use_test_cohort: bool = Field(default=True)
    customers: list[BatchCustomerItem] | None = Field(default=None, max_length=200)


class BatchCreditScoreRequest(BaseModel):
    """Portfolio batch request for US credit-card holdout cohort or uploaded rows."""

    model_config = ConfigDict(extra="forbid")

    dataset_id: Literal["us_credit"] = Field(default="us_credit")
    model_id: str = Field(default="gradient_boosting")
    use_optimal_threshold: bool = Field(default=True)
    use_test_cohort: bool = Field(default=True)
    customers: list[BatchCreditCustomerItem] | None = Field(default=None, max_length=200)


class BatchScoreSummary(BaseModel):
    """Aggregate portfolio exposure, cost, recoverable capital, and holdout accuracy."""

    total_customers: int
    high_risk_count: int
    moderate_risk_count: int
    low_risk_count: int
    predicted_churn_rate: float
    total_balance_usd: float
    total_capital_at_risk_usd: float
    total_retention_cost_usd: float
    estimated_recoverable_capital_usd: float
    portfolio_roi_multiple: float
    batch_accuracy: float | None = None
    batch_recall: float | None = None


class BatchCustomerResult(BaseModel):
    """Per-customer batch row echoing raw schema inputs so UI selection hydrates the simulator."""

    customer_id: str
    input: dict[str, Any]
    probability: float
    prediction: Literal[0, 1]
    risk_level: Literal["low", "moderate", "high"]
    capital_at_risk_usd: float
    actual_exited: Literal[0, 1] | None = None


class BatchScoreResponse(BaseModel):
    """Full response returned by POST /api/batch-score."""

    dataset_id: DatasetId = "eu_retail"
    model_id: str
    threshold_used: float
    summary: BatchScoreSummary
    results: list[BatchCustomerResult]


class HealthResponse(BaseModel):
    """Service readiness payload advertising dataset, inference mode, and playable models."""

    status: Literal["ok"]
    dataset_id: DatasetId = "eu_retail"
    available_datasets: list[DatasetId] = ["eu_retail"]
    inference_mode: Literal["joblib_full", "portable_json"]
    loaded_models: list[str]
    playable_models: list[str]
    all_models: list[str]
    champion_model_id: str
