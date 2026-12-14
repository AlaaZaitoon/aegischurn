export type DatasetId = 'eu_retail' | 'us_credit';
export type Geography = 'France' | 'Germany' | 'Spain';
export type Gender = 'Female' | 'Male';
export type CreditGender = 'F' | 'M';
export type EducationLevel =
  | 'Uneducated'
  | 'High School'
  | 'College'
  | 'Graduate'
  | 'Post-Graduate'
  | 'Doctorate'
  | 'Unknown';
export type MaritalStatus = 'Married' | 'Single' | 'Divorced' | 'Unknown';
export type IncomeCategory =
  | 'Less than $40K'
  | '$40K - $60K'
  | '$60K - $80K'
  | '$80K - $120K'
  | '$120K +'
  | 'Unknown';
export type CardCategory = 'Blue' | 'Silver' | 'Gold' | 'Platinum';
export type BinaryFlag = 0 | 1;
export type RiskLevel = 'low' | 'moderate' | 'high';

export type ModelId =
  | 'logreg'
  | 'sgd'
  | 'ridge'
  | 'knn'
  | 'decision_tree'
  | 'svm'
  | 'random_forest'
  | 'gradient_boosting';

export interface CustomerInput {
  CreditScore: number;
  Geography: Geography;
  Gender: Gender;
  Age: number;
  Tenure: number;
  Balance: number;
  NumOfProducts: number;
  HasCrCard: BinaryFlag;
  IsActiveMember: BinaryFlag;
  EstimatedSalary: number;
}

export interface CreditCardCustomerInput {
  Customer_Age: number;
  Gender: CreditGender;
  Dependent_count: number;
  Education_Level: EducationLevel;
  Marital_Status: MaritalStatus;
  Income_Category: IncomeCategory;
  Card_Category: CardCategory;
  Months_on_book: number;
  Total_Relationship_Count: number;
  Months_Inactive_12_mon: number;
  Contacts_Count_12_mon: number;
  Credit_Limit: number;
  Total_Revolving_Bal: number;
  Avg_Open_To_Buy: number;
  Total_Amt_Chng_Q4_Q1: number;
  Total_Trans_Amt: number;
  Total_Trans_Ct: number;
  Total_Ct_Chng_Q4_Q1: number;
  Avg_Utilization_Ratio: number;
}

export type AnyCustomerInput = CustomerInput | CreditCardCustomerInput;

export function isCreditCustomer(input: AnyCustomerInput): input is CreditCardCustomerInput {
  return 'Customer_Age' in input && 'Card_Category' in input;
}

export interface PredictRequest extends CustomerInput {
  dataset_id?: 'eu_retail';
  model_id: ModelId;
  use_optimal_threshold: boolean;
}

export interface CreditPredictRequest extends CreditCardCustomerInput {
  dataset_id: 'us_credit';
  model_id: ModelId;
  use_optimal_threshold: boolean;
}

export type AnyPredictRequest = PredictRequest | CreditPredictRequest;

export interface ModelConsensusItem {
  model_id: ModelId;
  name: string;
  probability: number;
  threshold_used: number;
  prediction: BinaryFlag;
  risk_level: RiskLevel;
}

export interface FactorImpactItem {
  feature: string;
  label: string;
  impact_pct: number;
  current_value: string;
}

export interface FinancialImpact {
  balance_usd: number;
  capital_at_risk_usd: number;
  annual_revenue_value_usd: number;
  recommended_incentive_cost_usd: number;
  expected_saved_capital_usd: number;
  net_roi_multiple: number;
}

export interface WhatIfAction {
  action_id: string;
  title: string;
  description: string;
  changes: Record<string, number | string>;
  new_probability: number;
  delta_pct: number;
  new_risk_level: RiskLevel;
}

export interface PredictResponse {
  dataset_id?: DatasetId;
  model_id: ModelId;
  model_name: string;
  probability: number;
  prediction: BinaryFlag;
  threshold_used: number;
  risk_level: RiskLevel;
  inference_ms: number;
  model_consensus: ModelConsensusItem[];
  factor_impacts: FactorImpactItem[];
  financial_impact: FinancialImpact;
  what_if_actions: WhatIfAction[];
  recommendations: string[];
}

export type BatchCustomerItem = (CustomerInput | CreditCardCustomerInput) & {
  customer_id?: string;
  actual_exited?: BinaryFlag | null;
};

export interface BatchScoreRequest {
  dataset_id?: DatasetId;
  model_id: ModelId;
  use_optimal_threshold: boolean;
  use_test_cohort?: boolean;
  customers?: BatchCustomerItem[];
}

export interface BatchScoreSummary {
  total_customers: number;
  high_risk_count: number;
  moderate_risk_count: number;
  low_risk_count: number;
  predicted_churn_rate: number;
  total_balance_usd: number;
  total_capital_at_risk_usd: number;
  total_retention_cost_usd: number;
  estimated_recoverable_capital_usd: number;
  portfolio_roi_multiple: number;
  batch_accuracy: number | null;
  batch_recall: number | null;
}

export interface BatchCustomerResult {
  customer_id: string;
  input: AnyCustomerInput;
  probability: number;
  prediction: BinaryFlag;
  risk_level: RiskLevel;
  capital_at_risk_usd: number;
  actual_exited: BinaryFlag | null;
}

export interface BatchScoreResponse {
  dataset_id?: DatasetId;
  model_id: ModelId;
  threshold_used: number;
  summary: BatchScoreSummary;
  results: BatchCustomerResult[];
}

export interface HealthResponse {
  status: 'ok';
  dataset_id?: DatasetId;
  available_datasets?: DatasetId[];
  inference_mode: 'joblib_full' | 'portable_json';
  loaded_models: ModelId[];
  playable_models: ModelId[];
  all_models: ModelId[];
  champion_model_id: ModelId;
}

export interface SegmentStatItem {
  key: string;
  label: string;
  count: number;
  churn_rate: number;
  inactive_churn_rate: number;
  active_churn_rate: number;
  mean_trans_ct?: number;
  mean_credit_limit?: number;
  mean_utilization?: number;
  badge: string;
}

export interface GeoStatItem {
  country: Geography;
  count: number;
  churn_rate: number;
  inactive_churn_rate: number;
  active_churn_rate: number;
  lat: number;
  lng: number;
}

export interface ProductStatItem {
  products: number;
  count: number;
  churn_rate: number;
}

export interface AgeBandStatItem {
  band: string;
  count: number;
  churn_rate: number;
}

export interface EvalMetricsBlock {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  specificity: number;
  roc_auc: number;
  pr_auc: number;
  brier_score: number;
  confusion_matrix: [[number, number], [number, number]];
}

export interface BenchmarkModelRecord {
  model_id: ModelId;
  name: string;
  family: string;
  best_params: Record<string, string | number | boolean | null>;
  optimal_threshold: number;
  cv_roc_auc_mean: number;
  cv_roc_auc_std: number;
  cv_f1_oof: number;
  train_roc_auc?: number;
  overfit_gap?: number;
  test_metrics_default: EvalMetricsBlock;
  test_metrics_tuned: EvalMetricsBlock;
  roc_curve: { fpr: number[]; tpr: number[] };
  feature_importances: { feature: string; importance: number }[];
  train_time_ms: number;
  inference_time_ms: number;
}

export interface ImbalanceComparisonItem {
  model_id: ModelId;
  name: string;
  unbalanced_recall: number;
  balanced_recall: number;
  unbalanced_f1: number;
  balanced_f1: number;
}

export interface DummyBaselineMetrics {
  name: string;
  strategy: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  confusion_matrix: [[number, number], [number, number]];
}

export interface ScalingAblationItem {
  model_id: string;
  model_name: string;
  scaler: 'none' | 'minmax' | 'standard';
  cv_roc_auc: number;
  test_f1: number;
  converged: boolean;
  note: string;
}

export interface GridSearchRankItem {
  rank: number;
  params: Record<string, string | number | boolean | null>;
  mean_cv_auc: number;
  std_cv_auc: number;
}

export interface BenchmarkMetricsResponse {
  generated_at: string;
  dataset: {
    dataset_id?: DatasetId;
    name: string;
    display_name?: string;
    raw_feature_count?: number;
    total_rows: number;
    train_rows: number;
    test_rows: number;
    churn_rate: number;
    missing_values: number;
    geography_stats: GeoStatItem[];
    segment_stats?: SegmentStatItem[];
    product_stats: ProductStatItem[];
    age_band_stats: AgeBandStatItem[];
    activity_stats: { inactive_churn: number; active_churn: number };
  };
  champion_model_id: ModelId;
  ablation: {
    feature_set_selected: string;
    raw_10_best_cv_auc: number;
    engineered_15_best_cv_auc: number;
  };
  imbalance_comparison: ImbalanceComparisonItem[];
  dummy_baseline?: DummyBaselineMetrics;
  scaling_ablation?: ScalingAblationItem[];
  grid_search_rankings?: Record<string, GridSearchRankItem[]>;
  models: BenchmarkModelRecord[];
}

export interface SavedScenario {
  id: string;
  datasetId: DatasetId;
  savedAt: string;
  label: string;
  customer: AnyCustomerInput;
  prediction: PredictResponse;
}
