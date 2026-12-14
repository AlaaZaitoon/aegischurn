// Auto-generated from trained Gradient Boosting models via ml/build_default_scenarios.py
import type { SavedScenario } from '../types/api';

export const DEFAULT_SAVED_SCENARIOS: SavedScenario[] = [
  {
    "id": "eu-def-1",
    "datasetId": "eu_retail",
    "savedAt": "Preset \u00b7 Low",
    "label": "37 \u00b7 France \u00b7 2P",
    "customer": {
      "CreditScore": 639,
      "Geography": "France",
      "Gender": "Female",
      "Age": 37,
      "Tenure": 4,
      "Balance": 116122.0,
      "NumOfProducts": 2,
      "HasCrCard": 0,
      "IsActiveMember": 1,
      "EstimatedSalary": 181851.0
    },
    "prediction": {
      "dataset_id": "eu_retail",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 9.2,
      "prediction": 0,
      "threshold_used": 0.29,
      "risk_level": "low",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 36.5,
          "threshold_used": 0.54,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 37.0,
          "threshold_used": 0.55,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 12.8,
          "threshold_used": 0.23,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 0.0,
          "threshold_used": 0.27,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 14.0,
          "threshold_used": 0.27,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 7.7,
          "threshold_used": 0.33,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 21.5,
          "threshold_used": 0.5,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 9.2,
          "threshold_used": 0.29,
          "prediction": 0,
          "risk_level": "low"
        }
      ],
      "factor_impacts": [
        {
          "feature": "Age",
          "label": "Age (37 yrs)",
          "impact_pct": 2.6,
          "current_value": "37"
        },
        {
          "feature": "CreditScore",
          "label": "Credit Score (639)",
          "impact_pct": 1.1,
          "current_value": "639"
        },
        {
          "feature": "HasCrCard",
          "label": "No Credit Card",
          "impact_pct": 1.1,
          "current_value": "No"
        },
        {
          "feature": "Balance",
          "label": "Balance ($116,122)",
          "impact_pct": 0.7,
          "current_value": "$116,122"
        }
      ],
      "financial_impact": {
        "balance_usd": 116122.0,
        "capital_at_risk_usd": 10639.08,
        "annual_revenue_value_usd": 3955.9,
        "recommended_incentive_cost_usd": 0.0,
        "expected_saved_capital_usd": 6383.45,
        "net_roi_multiple": 0.0
      },
      "what_if_actions": [
        {
          "action_id": "add_credit_card",
          "title": "Add credit card",
          "description": "Link a zero-fee card to anchor monthly spending.",
          "changes": {
            "HasCrCard": 1
          },
          "new_probability": 8.0,
          "delta_pct": -1.2,
          "new_risk_level": "low"
        }
      ],
      "recommendations": [
        "Low-risk profile aligned with retained baseline; maintain standard periodic check-ins."
      ]
    }
  },
  {
    "id": "us-def-1",
    "datasetId": "us_credit",
    "savedAt": "Preset \u00b7 Low",
    "label": "54 \u00b7 Silver \u00b7 87tx",
    "customer": {
      "Customer_Age": 54,
      "Gender": "M",
      "Dependent_count": 3,
      "Education_Level": "Post-Graduate",
      "Marital_Status": "Single",
      "Income_Category": "$80K - $120K",
      "Card_Category": "Silver",
      "Months_on_book": 42,
      "Total_Relationship_Count": 3,
      "Months_Inactive_12_mon": 1,
      "Contacts_Count_12_mon": 2,
      "Credit_Limit": 34516.0,
      "Total_Revolving_Bal": 2488.0,
      "Avg_Open_To_Buy": 32028.0,
      "Total_Amt_Chng_Q4_Q1": 0.552,
      "Total_Trans_Amt": 4401.0,
      "Total_Trans_Ct": 87,
      "Total_Ct_Chng_Q4_Q1": 0.776,
      "Avg_Utilization_Ratio": 0.072
    },
    "prediction": {
      "dataset_id": "us_credit",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 0.2,
      "prediction": 0,
      "threshold_used": 0.29,
      "risk_level": "low",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 0.8,
          "threshold_used": 0.73,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 0.5,
          "threshold_used": 0.65,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 0.2,
          "threshold_used": 0.34,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 0.0,
          "threshold_used": 0.76,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 0.0,
          "threshold_used": 0.51,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 0.1,
          "threshold_used": 0.45,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 0.6,
          "threshold_used": 0.51,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 0.2,
          "threshold_used": 0.29,
          "prediction": 0,
          "risk_level": "low"
        }
      ],
      "factor_impacts": [],
      "financial_impact": {
        "balance_usd": 4401.0,
        "capital_at_risk_usd": 10.41,
        "annual_revenue_value_usd": 588.94,
        "recommended_incentive_cost_usd": 0.0,
        "expected_saved_capital_usd": 5.73,
        "net_roi_multiple": 0.0
      },
      "what_if_actions": [],
      "recommendations": [
        "Healthy swipe cadence and utilization align with retained core cardholders; keep standard engagement."
      ]
    }
  },
  {
    "id": "eu-def-4",
    "datasetId": "eu_retail",
    "savedAt": "Preset \u00b7 High",
    "label": "52 \u00b7 Germany \u00b7 3P",
    "customer": {
      "CreditScore": 469,
      "Geography": "Germany",
      "Gender": "Female",
      "Age": 52,
      "Tenure": 8,
      "Balance": 139493.0,
      "NumOfProducts": 3,
      "HasCrCard": 0,
      "IsActiveMember": 0,
      "EstimatedSalary": 150093.0
    },
    "prediction": {
      "dataset_id": "eu_retail",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 98.0,
      "prediction": 1,
      "threshold_used": 0.29,
      "risk_level": "high",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 90.6,
          "threshold_used": 0.54,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 88.0,
          "threshold_used": 0.55,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 70.1,
          "threshold_used": 0.23,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 81.0,
          "threshold_used": 0.27,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 100.0,
          "threshold_used": 0.27,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 80.1,
          "threshold_used": 0.33,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 97.1,
          "threshold_used": 0.5,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 98.0,
          "threshold_used": 0.29,
          "prediction": 1,
          "risk_level": "high"
        }
      ],
      "factor_impacts": [
        {
          "feature": "NumOfProducts",
          "label": "Product Bundle (3)",
          "impact_pct": 22.3,
          "current_value": "3"
        },
        {
          "feature": "Age",
          "label": "Age (52 yrs)",
          "impact_pct": 6.4,
          "current_value": "52"
        },
        {
          "feature": "IsActiveMember",
          "label": "Inactive Membership",
          "impact_pct": 1.0,
          "current_value": "Inactive"
        },
        {
          "feature": "Geography",
          "label": "Germany Region",
          "impact_pct": -0.9,
          "current_value": "Germany"
        },
        {
          "feature": "Tenure",
          "label": "Tenure (8 yrs)",
          "impact_pct": 0.7,
          "current_value": "8 yrs"
        }
      ],
      "financial_impact": {
        "balance_usd": 139493.0,
        "capital_at_risk_usd": 136718.31,
        "annual_revenue_value_usd": 4823.78,
        "recommended_incentive_cost_usd": 450.0,
        "expected_saved_capital_usd": 82030.99,
        "net_roi_multiple": 182.29
      },
      "what_if_actions": [
        {
          "action_id": "optimize_products",
          "title": "Move to 2 products",
          "description": "Accounts with 2 products have the lowest exit rate in the dataset (7.6%).",
          "changes": {
            "NumOfProducts": 2
          },
          "new_probability": 75.7,
          "delta_pct": -22.3,
          "new_risk_level": "high"
        },
        {
          "action_id": "reactivate_member",
          "title": "Reactivate account",
          "description": "Active members leave half as often as inactive ones (14.3% vs 26.9%).",
          "changes": {
            "IsActiveMember": 1
          },
          "new_probability": 97.1,
          "delta_pct": -0.9,
          "new_risk_level": "high"
        },
        {
          "action_id": "add_credit_card",
          "title": "Add credit card",
          "description": "Link a zero-fee card to anchor monthly spending.",
          "changes": {
            "HasCrCard": 1
          },
          "new_probability": 97.7,
          "delta_pct": -0.3,
          "new_risk_level": "high"
        },
        {
          "action_id": "combined_retention_plan",
          "title": "Apply top two changes",
          "description": "Combines 'Move to 2 products' and 'Reactivate account' together.",
          "changes": {
            "NumOfProducts": 2,
            "IsActiveMember": 1
          },
          "new_probability": 46.0,
          "delta_pct": -52.0,
          "new_risk_level": "moderate"
        }
      ],
      "recommendations": [
        "3-4 products show 82.7%-100% churn; consolidating to 2 products reaches the 7.6% baseline.",
        "Inactive accounts exit nearly twice as often (26.9% vs 14.3%); prompt direct reactivation.",
        "Germany churn runs at 32.4% (2x France/Spain); benchmark competing regional deposit rates.",
        "Ages 45-60 carry peak churn risk (56.2% in ages 51-60) alongside high balances; assign RM review."
      ]
    }
  },
  {
    "id": "us-def-4",
    "datasetId": "us_credit",
    "savedAt": "Preset \u00b7 High",
    "label": "45 \u00b7 Blue \u00b7 $0 Rev",
    "customer": {
      "Customer_Age": 45,
      "Gender": "M",
      "Dependent_count": 2,
      "Education_Level": "Graduate",
      "Marital_Status": "Divorced",
      "Income_Category": "$40K - $60K",
      "Card_Category": "Blue",
      "Months_on_book": 36,
      "Total_Relationship_Count": 2,
      "Months_Inactive_12_mon": 2,
      "Contacts_Count_12_mon": 4,
      "Credit_Limit": 9569.0,
      "Total_Revolving_Bal": 0.0,
      "Avg_Open_To_Buy": 9569.0,
      "Total_Amt_Chng_Q4_Q1": 0.598,
      "Total_Trans_Amt": 1724.0,
      "Total_Trans_Ct": 35,
      "Total_Ct_Chng_Q4_Q1": 0.25,
      "Avg_Utilization_Ratio": 0.0
    },
    "prediction": {
      "dataset_id": "us_credit",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 97.8,
      "prediction": 1,
      "threshold_used": 0.29,
      "risk_level": "high",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 98.7,
          "threshold_used": 0.73,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 98.9,
          "threshold_used": 0.65,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 92.1,
          "threshold_used": 0.34,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 100.0,
          "threshold_used": 0.76,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 84.6,
          "threshold_used": 0.51,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 99.7,
          "threshold_used": 0.45,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 97.6,
          "threshold_used": 0.51,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 97.8,
          "threshold_used": 0.29,
          "prediction": 1,
          "risk_level": "high"
        }
      ],
      "factor_impacts": [
        {
          "feature": "Total_Trans_Ct",
          "label": "Annual Swipes (35)",
          "impact_pct": 92.2,
          "current_value": "35 tx"
        },
        {
          "feature": "Total_Relationship_Count",
          "label": "Relationship Bundle (2)",
          "impact_pct": 24.1,
          "current_value": "2 prod"
        },
        {
          "feature": "Months_Inactive_12_mon",
          "label": "Inactive Months (2m)",
          "impact_pct": 9.9,
          "current_value": "2 mo"
        },
        {
          "feature": "Total_Ct_Chng_Q4_Q1",
          "label": "Q4/Q1 Count Ratio (0.25)",
          "impact_pct": 7.7,
          "current_value": "0.25x"
        },
        {
          "feature": "Total_Revolving_Bal",
          "label": "Zero Revolving Balance",
          "impact_pct": 6.9,
          "current_value": "$0"
        },
        {
          "feature": "Contacts_Count_12_mon",
          "label": "Support Contacts (4)",
          "impact_pct": 2.6,
          "current_value": "4"
        },
        {
          "feature": "Total_Trans_Amt",
          "label": "Annual Spend ($1,724)",
          "impact_pct": -1.2,
          "current_value": "$1,724"
        }
      ],
      "financial_impact": {
        "balance_usd": 1724.0,
        "capital_at_risk_usd": 1685.6,
        "annual_revenue_value_usd": 131.38,
        "recommended_incentive_cost_usd": 75.0,
        "expected_saved_capital_usd": 927.08,
        "net_roi_multiple": 12.36
      },
      "what_if_actions": [
        {
          "action_id": "lift_transactions",
          "title": "Boost annual swipes to 78",
          "description": "High swipe cadence cuts card exit risk sharply across all tiers.",
          "changes": {
            "Total_Trans_Ct": 78,
            "Total_Trans_Amt": 3842.0
          },
          "new_probability": 1.2,
          "delta_pct": -96.6,
          "new_risk_level": "low"
        },
        {
          "action_id": "deepen_bundle",
          "title": "Deepen to 4 bank products",
          "description": "4+ linked accounts anchor multi-year cardholder retention.",
          "changes": {
            "Total_Relationship_Count": 4
          },
          "new_probability": 73.7,
          "delta_pct": -24.1,
          "new_risk_level": "high"
        },
        {
          "action_id": "reduce_inactivity",
          "title": "Reactivate to <= 1 inactive mo",
          "description": "Restoring monthly billing usage reduces dormant closure risk.",
          "changes": {
            "Months_Inactive_12_mon": 1
          },
          "new_probability": 87.9,
          "delta_pct": -9.9,
          "new_risk_level": "high"
        },
        {
          "action_id": "stabilize_q4_cadence",
          "title": "Restore Q4/Q1 cadence (0.78x)",
          "description": "Reversing a Q4 transaction drop prevents silent wallet share loss.",
          "changes": {
            "Total_Ct_Chng_Q4_Q1": 0.78
          },
          "new_probability": 90.0,
          "delta_pct": -7.8,
          "new_risk_level": "high"
        },
        {
          "action_id": "resolve_contacts",
          "title": "Resolve support friction",
          "description": "Lowering repeat service calls stabilizes elevated card exit risk.",
          "changes": {
            "Contacts_Count_12_mon": 1
          },
          "new_probability": 95.2,
          "delta_pct": -2.6,
          "new_risk_level": "high"
        },
        {
          "action_id": "combined_retention_plan",
          "title": "Apply top two changes",
          "description": "Combines 'Boost annual swipes to 78' and 'Deepen to 4 bank products' together.",
          "changes": {
            "Total_Trans_Ct": 78,
            "Total_Trans_Amt": 3842.0,
            "Total_Relationship_Count": 4
          },
          "new_probability": 1.1,
          "delta_pct": -96.7,
          "new_risk_level": "low"
        }
      ],
      "recommendations": [
        "Under 50 annual transactions strongly predicts card exit; incentivize recurring category spend.",
        "4+ support contacts signal unresolved friction; route priority service resolution immediately.",
        "$0 revolving balance indicates paid-down cardholders prone to silent closure; offer zero-fee balance anchor.",
        "Fewer than 3 linked banking products raises exit risk; bundle auto-pay savings or autopay perks."
      ]
    }
  },
  {
    "id": "eu-def-3",
    "datasetId": "eu_retail",
    "savedAt": "Preset \u00b7 Mod",
    "label": "40 \u00b7 Germany \u00b7 1P",
    "customer": {
      "CreditScore": 684,
      "Geography": "Germany",
      "Gender": "Female",
      "Age": 40,
      "Tenure": 6,
      "Balance": 137326.65,
      "NumOfProducts": 1,
      "HasCrCard": 1,
      "IsActiveMember": 0,
      "EstimatedSalary": 186976.6
    },
    "prediction": {
      "dataset_id": "eu_retail",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 50.5,
      "prediction": 1,
      "threshold_used": 0.29,
      "risk_level": "moderate",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 79.3,
          "threshold_used": 0.54,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 76.9,
          "threshold_used": 0.55,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 49.4,
          "threshold_used": 0.23,
          "prediction": 1,
          "risk_level": "moderate"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 43.9,
          "threshold_used": 0.27,
          "prediction": 1,
          "risk_level": "moderate"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 36.4,
          "threshold_used": 0.27,
          "prediction": 1,
          "risk_level": "moderate"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 64.1,
          "threshold_used": 0.33,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 69.6,
          "threshold_used": 0.5,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 50.5,
          "threshold_used": 0.29,
          "prediction": 1,
          "risk_level": "moderate"
        }
      ],
      "factor_impacts": [
        {
          "feature": "NumOfProducts",
          "label": "Product Bundle (1)",
          "impact_pct": 37.4,
          "current_value": "1"
        },
        {
          "feature": "Geography",
          "label": "Germany Region",
          "impact_pct": 25.2,
          "current_value": "Germany"
        },
        {
          "feature": "Age",
          "label": "Age (40 yrs)",
          "impact_pct": 21.4,
          "current_value": "40"
        },
        {
          "feature": "IsActiveMember",
          "label": "Inactive Membership",
          "impact_pct": 13.5,
          "current_value": "Inactive"
        },
        {
          "feature": "Balance",
          "label": "Balance ($137,327)",
          "impact_pct": 11.4,
          "current_value": "$137,327"
        },
        {
          "feature": "CreditScore",
          "label": "Credit Score (684)",
          "impact_pct": -2.2,
          "current_value": "684"
        }
      ],
      "financial_impact": {
        "balance_usd": 137326.65,
        "capital_at_risk_usd": 69292.31,
        "annual_revenue_value_usd": 4514.45,
        "recommended_incentive_cost_usd": 150.0,
        "expected_saved_capital_usd": 41575.39,
        "net_roi_multiple": 277.17
      },
      "what_if_actions": [
        {
          "action_id": "optimize_products",
          "title": "Move to 2 products",
          "description": "Accounts with 2 products have the lowest exit rate in the dataset (7.6%).",
          "changes": {
            "NumOfProducts": 2
          },
          "new_probability": 13.1,
          "delta_pct": -37.4,
          "new_risk_level": "low"
        },
        {
          "action_id": "reactivate_member",
          "title": "Reactivate account",
          "description": "Active members leave half as often as inactive ones (14.3% vs 26.9%).",
          "changes": {
            "IsActiveMember": 1
          },
          "new_probability": 37.0,
          "delta_pct": -13.5,
          "new_risk_level": "moderate"
        },
        {
          "action_id": "combined_retention_plan",
          "title": "Apply top two changes",
          "description": "Combines 'Move to 2 products' and 'Reactivate account' together.",
          "changes": {
            "NumOfProducts": 2,
            "IsActiveMember": 1
          },
          "new_probability": 10.0,
          "delta_pct": -40.5,
          "new_risk_level": "low"
        }
      ],
      "recommendations": [
        "Single-product accounts leave at 27.7% vs 7.6% for two products; anchor with a second product.",
        "Inactive accounts exit nearly twice as often (26.9% vs 14.3%); prompt direct reactivation.",
        "Germany churn runs at 32.4% (2x France/Spain); benchmark competing regional deposit rates."
      ]
    }
  },
  {
    "id": "us-def-2",
    "datasetId": "us_credit",
    "savedAt": "Preset \u00b7 Mod",
    "label": "41 \u00b7 Blue \u00b7 37tx",
    "customer": {
      "Customer_Age": 41,
      "Gender": "F",
      "Dependent_count": 1,
      "Education_Level": "Doctorate",
      "Marital_Status": "Divorced",
      "Income_Category": "Less than $40K",
      "Card_Category": "Blue",
      "Months_on_book": 30,
      "Total_Relationship_Count": 3,
      "Months_Inactive_12_mon": 3,
      "Contacts_Count_12_mon": 1,
      "Credit_Limit": 2029.0,
      "Total_Revolving_Bal": 621.0,
      "Avg_Open_To_Buy": 1408.0,
      "Total_Amt_Chng_Q4_Q1": 1.001,
      "Total_Trans_Amt": 3142.0,
      "Total_Trans_Ct": 37,
      "Total_Ct_Chng_Q4_Q1": 0.85,
      "Avg_Utilization_Ratio": 0.306
    },
    "prediction": {
      "dataset_id": "us_credit",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 41.2,
      "prediction": 1,
      "threshold_used": 0.29,
      "risk_level": "moderate",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 91.4,
          "threshold_used": 0.73,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 88.8,
          "threshold_used": 0.65,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 64.4,
          "threshold_used": 0.34,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 88.1,
          "threshold_used": 0.76,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 19.6,
          "threshold_used": 0.51,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 82.6,
          "threshold_used": 0.45,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 49.7,
          "threshold_used": 0.51,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 41.2,
          "threshold_used": 0.29,
          "prediction": 1,
          "risk_level": "moderate"
        }
      ],
      "factor_impacts": [
        {
          "feature": "Total_Trans_Ct",
          "label": "Annual Swipes (37)",
          "impact_pct": 40.7,
          "current_value": "37 tx"
        },
        {
          "feature": "Total_Ct_Chng_Q4_Q1",
          "label": "Q4/Q1 Count Ratio (0.85)",
          "impact_pct": -33.1,
          "current_value": "0.85x"
        },
        {
          "feature": "Months_Inactive_12_mon",
          "label": "Inactive Months (3m)",
          "impact_pct": 27.1,
          "current_value": "3 mo"
        },
        {
          "feature": "Total_Revolving_Bal",
          "label": "Revolving Bal ($621)",
          "impact_pct": 21.1,
          "current_value": "$621"
        },
        {
          "feature": "Total_Trans_Amt",
          "label": "Annual Spend ($3,142)",
          "impact_pct": 4.2,
          "current_value": "$3,142"
        },
        {
          "feature": "Total_Relationship_Count",
          "label": "Relationship Bundle (3)",
          "impact_pct": -2.4,
          "current_value": "3 prod"
        }
      ],
      "financial_impact": {
        "balance_usd": 3142.0,
        "capital_at_risk_usd": 1294.89,
        "annual_revenue_value_usd": 297.35,
        "recommended_incentive_cost_usd": 35.0,
        "expected_saved_capital_usd": 712.19,
        "net_roi_multiple": 20.35
      },
      "what_if_actions": [
        {
          "action_id": "reduce_inactivity",
          "title": "Reactivate to <= 1 inactive mo",
          "description": "Restoring monthly billing usage reduces dormant closure risk.",
          "changes": {
            "Months_Inactive_12_mon": 1
          },
          "new_probability": 14.1,
          "delta_pct": -27.1,
          "new_risk_level": "low"
        },
        {
          "action_id": "lift_transactions",
          "title": "Boost annual swipes to 78",
          "description": "High swipe cadence cuts card exit risk sharply across all tiers.",
          "changes": {
            "Total_Trans_Ct": 78,
            "Total_Trans_Amt": 6624.0
          },
          "new_probability": 39.6,
          "delta_pct": -1.6,
          "new_risk_level": "moderate"
        },
        {
          "action_id": "combined_retention_plan",
          "title": "Apply top two changes",
          "description": "Combines 'Reactivate to <= 1 inactive mo' and 'Boost annual swipes to 78' together.",
          "changes": {
            "Months_Inactive_12_mon": 1,
            "Total_Trans_Ct": 78,
            "Total_Trans_Amt": 6624.0
          },
          "new_probability": 10.1,
          "delta_pct": -31.1,
          "new_risk_level": "low"
        }
      ],
      "recommendations": [
        "Under 50 annual transactions strongly predicts card exit; incentivize recurring category spend.",
        "3+ inactive months indicate dormant card behavior; trigger a targeted cashback reactivation offer."
      ]
    }
  },
  {
    "id": "eu-def-2",
    "datasetId": "eu_retail",
    "savedAt": "Preset \u00b7 Low",
    "label": "29 \u00b7 Spain \u00b7 $0 Bal",
    "customer": {
      "CreditScore": 567,
      "Geography": "Spain",
      "Gender": "Male",
      "Age": 29,
      "Tenure": 8,
      "Balance": 0.0,
      "NumOfProducts": 2,
      "HasCrCard": 1,
      "IsActiveMember": 0,
      "EstimatedSalary": 156125.72
    },
    "prediction": {
      "dataset_id": "eu_retail",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 1.7,
      "prediction": 0,
      "threshold_used": 0.29,
      "risk_level": "low",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 23.8,
          "threshold_used": 0.54,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 25.0,
          "threshold_used": 0.55,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 7.8,
          "threshold_used": 0.23,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 0.0,
          "threshold_used": 0.27,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 2.0,
          "threshold_used": 0.27,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 2.9,
          "threshold_used": 0.33,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 2.8,
          "threshold_used": 0.5,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 1.7,
          "threshold_used": 0.29,
          "prediction": 0,
          "risk_level": "low"
        }
      ],
      "factor_impacts": [
        {
          "feature": "Balance",
          "label": "Zero Balance",
          "impact_pct": -2.4,
          "current_value": "$0"
        }
      ],
      "financial_impact": {
        "balance_usd": 0.0,
        "capital_at_risk_usd": 0.0,
        "annual_revenue_value_usd": 240.0,
        "recommended_incentive_cost_usd": 0.0,
        "expected_saved_capital_usd": 0.0,
        "net_roi_multiple": 0.0
      },
      "what_if_actions": [
        {
          "action_id": "reactivate_member",
          "title": "Reactivate account",
          "description": "Active members leave half as often as inactive ones (14.3% vs 26.9%).",
          "changes": {
            "IsActiveMember": 1
          },
          "new_probability": 1.3,
          "delta_pct": -0.4,
          "new_risk_level": "low"
        }
      ],
      "recommendations": [
        "Inactive accounts exit nearly twice as often (26.9% vs 14.3%); prompt direct reactivation."
      ]
    }
  },
  {
    "id": "us-def-3",
    "datasetId": "us_credit",
    "savedAt": "Preset \u00b7 High",
    "label": "50 \u00b7 Silver \u00b7 $34.5k",
    "customer": {
      "Customer_Age": 50,
      "Gender": "M",
      "Dependent_count": 1,
      "Education_Level": "Graduate",
      "Marital_Status": "Single",
      "Income_Category": "$80K - $120K",
      "Card_Category": "Silver",
      "Months_on_book": 43,
      "Total_Relationship_Count": 6,
      "Months_Inactive_12_mon": 3,
      "Contacts_Count_12_mon": 3,
      "Credit_Limit": 34516.0,
      "Total_Revolving_Bal": 432.0,
      "Avg_Open_To_Buy": 34084.0,
      "Total_Amt_Chng_Q4_Q1": 0.807,
      "Total_Trans_Amt": 9045.0,
      "Total_Trans_Ct": 72,
      "Total_Ct_Chng_Q4_Q1": 1.0,
      "Avg_Utilization_Ratio": 0.013
    },
    "prediction": {
      "dataset_id": "us_credit",
      "model_id": "gradient_boosting",
      "model_name": "Gradient Boosting",
      "probability": 98.8,
      "prediction": 1,
      "threshold_used": 0.29,
      "risk_level": "high",
      "inference_ms": 0.0,
      "model_consensus": [
        {
          "model_id": "logreg",
          "name": "Logistic Regression",
          "probability": 36.4,
          "threshold_used": 0.73,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "sgd",
          "name": "SGD Classifier",
          "probability": 43.0,
          "threshold_used": 0.65,
          "prediction": 0,
          "risk_level": "moderate"
        },
        {
          "model_id": "ridge",
          "name": "Ridge Linear (OLS)",
          "probability": 7.7,
          "threshold_used": 0.34,
          "prediction": 0,
          "risk_level": "low"
        },
        {
          "model_id": "knn",
          "name": "K-Nearest Neighbors",
          "probability": 100.0,
          "threshold_used": 0.76,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "decision_tree",
          "name": "Decision Tree",
          "probability": 96.2,
          "threshold_used": 0.51,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "svm",
          "name": "SVM (RBF Kernel)",
          "probability": 99.2,
          "threshold_used": 0.45,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "random_forest",
          "name": "Random Forest",
          "probability": 96.3,
          "threshold_used": 0.51,
          "prediction": 1,
          "risk_level": "high"
        },
        {
          "model_id": "gradient_boosting",
          "name": "Gradient Boosting",
          "probability": 98.8,
          "threshold_used": 0.29,
          "prediction": 1,
          "risk_level": "high"
        }
      ],
      "factor_impacts": [
        {
          "feature": "Total_Trans_Amt",
          "label": "Annual Spend ($9,045)",
          "impact_pct": 97.9,
          "current_value": "$9,045"
        },
        {
          "feature": "Total_Revolving_Bal",
          "label": "Revolving Bal ($432)",
          "impact_pct": 6.2,
          "current_value": "$432"
        },
        {
          "feature": "Months_Inactive_12_mon",
          "label": "Inactive Months (3m)",
          "impact_pct": 5.8,
          "current_value": "3 mo"
        },
        {
          "feature": "Contacts_Count_12_mon",
          "label": "Support Contacts (3)",
          "impact_pct": 1.0,
          "current_value": "3"
        },
        {
          "feature": "Total_Relationship_Count",
          "label": "Relationship Bundle (6)",
          "impact_pct": 0.7,
          "current_value": "6 prod"
        },
        {
          "feature": "Total_Ct_Chng_Q4_Q1",
          "label": "Q4/Q1 Count Ratio (1.00)",
          "impact_pct": 0.6,
          "current_value": "1.00x"
        }
      ],
      "financial_impact": {
        "balance_usd": 9045.0,
        "capital_at_risk_usd": 8940.02,
        "annual_revenue_value_usd": 547.56,
        "recommended_incentive_cost_usd": 75.0,
        "expected_saved_capital_usd": 4917.01,
        "net_roi_multiple": 65.56
      },
      "what_if_actions": [
        {
          "action_id": "reduce_inactivity",
          "title": "Reactivate to <= 1 inactive mo",
          "description": "Restoring monthly billing usage reduces dormant closure risk.",
          "changes": {
            "Months_Inactive_12_mon": 1
          },
          "new_probability": 93.1,
          "delta_pct": -5.7,
          "new_risk_level": "high"
        },
        {
          "action_id": "resolve_contacts",
          "title": "Resolve support friction",
          "description": "Lowering repeat service calls stabilizes elevated card exit risk.",
          "changes": {
            "Contacts_Count_12_mon": 1
          },
          "new_probability": 97.9,
          "delta_pct": -0.9,
          "new_risk_level": "high"
        },
        {
          "action_id": "combined_retention_plan",
          "title": "Apply top two changes",
          "description": "Combines 'Reactivate to <= 1 inactive mo' and 'Resolve support friction' together.",
          "changes": {
            "Months_Inactive_12_mon": 1,
            "Contacts_Count_12_mon": 1
          },
          "new_probability": 87.9,
          "delta_pct": -10.9,
          "new_risk_level": "high"
        }
      ],
      "recommendations": [
        "3+ inactive months indicate dormant card behavior; trigger a targeted cashback reactivation offer."
      ]
    }
  }
];
