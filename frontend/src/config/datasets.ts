import type {
  CardCategory,
  CreditCardCustomerInput,
  CustomerInput,
  DatasetId,
  Geography,
} from '../types/api';

export interface DatasetPersona<T extends CustomerInput | CreditCardCustomerInput> {
  id: string;
  sourceId: string;
  actualExited: 0 | 1;
  label: string;
  tag: string;
  customer: T;
}

export interface InsightCardMeta {
  id: string;
  tag: string;
  title: string;
  metric: string;
  body: string;
}

export interface PlaybookNoteMeta {
  headline: string;
  action: string;
  tone: string;
}

export interface StoryCalloutMeta {
  id: string;
  layer: string;
  title: string;
  body: string;
  side: 'left' | 'right';
}

export interface DatasetUiMeta {
  id: DatasetId;
  shortLabel: string;
  navCountBadge: string;
  csvFileName: string;
  totalRows: number;
  trainRows: number;
  testRows: number;
  rawFeatureCount: number;
  defaultChampionAuc: number;
  defaultChampionBrier: number;
  heroTitle: [string, string];
  heroSummary: string;
  heroRotatingFacts: string[];
  tickerItems: string[];
  callouts: StoryCalloutMeta[];
  insights: InsightCardMeta[];
  geoHeaderEyebrow: string;
  geoHeaderTitle: string;
  defaultSegmentKey: string;
}

export const EU_PERSONAS: DatasetPersona<CustomerInput>[] = [
  {
    id: 'test-15690153',
    sourceId: '#15690153',
    actualExited: 0,
    label: '37 · France · 2 prod (Stayed)',
    tag: 'Holdout test row #15690153 · Actual outcome: Stayed',
    customer: {
      CreditScore: 639,
      Geography: 'France',
      Gender: 'Female',
      Age: 37,
      Tenure: 4,
      Balance: 116122,
      NumOfProducts: 2,
      HasCrCard: 0,
      IsActiveMember: 1,
      EstimatedSalary: 181851,
    },
  },
  {
    id: 'test-15789611',
    sourceId: '#15789611',
    actualExited: 1,
    label: '46 · Germany · $151k (Exited)',
    tag: 'Holdout test row #15789611 · Actual outcome: Exited',
    customer: {
      CreditScore: 568,
      Geography: 'Germany',
      Gender: 'Male',
      Age: 46,
      Tenure: 8,
      Balance: 150837,
      NumOfProducts: 1,
      HasCrCard: 0,
      IsActiveMember: 0,
      EstimatedSalary: 64517,
    },
  },
  {
    id: 'test-15696989',
    sourceId: '#15696989',
    actualExited: 1,
    label: '52 · Germany · 3 prod (Exited)',
    tag: 'Holdout test row #15696989 · Actual outcome: Exited',
    customer: {
      CreditScore: 469,
      Geography: 'Germany',
      Gender: 'Female',
      Age: 52,
      Tenure: 8,
      Balance: 139493,
      NumOfProducts: 3,
      HasCrCard: 0,
      IsActiveMember: 0,
      EstimatedSalary: 150093,
    },
  },
  {
    id: 'test-15773512',
    sourceId: '#15773512',
    actualExited: 0,
    label: '25 · Spain · $0 bal (Stayed)',
    tag: 'Holdout test row #15773512 · Actual outcome: Stayed',
    customer: {
      CreditScore: 627,
      Geography: 'Spain',
      Gender: 'Female',
      Age: 25,
      Tenure: 4,
      Balance: 0,
      NumOfProducts: 1,
      HasCrCard: 1,
      IsActiveMember: 1,
      EstimatedSalary: 194314,
    },
  },
];

export const CREDIT_PERSONAS: DatasetPersona<CreditCardCustomerInput>[] = [
  {
    id: 'card-002',
    sourceId: 'CARD-002',
    actualExited: 0,
    label: '54 · Silver · 87 tx (Stayed)',
    tag: 'Holdout test row CARD-002 · Actual outcome: Existing Customer',
    customer: {
      Customer_Age: 54,
      Gender: 'M',
      Dependent_count: 3,
      Education_Level: 'Post-Graduate',
      Marital_Status: 'Single',
      Income_Category: '$80K - $120K',
      Card_Category: 'Silver',
      Months_on_book: 42,
      Total_Relationship_Count: 3,
      Months_Inactive_12_mon: 1,
      Contacts_Count_12_mon: 2,
      Credit_Limit: 34516,
      Total_Revolving_Bal: 2488,
      Avg_Open_To_Buy: 32028,
      Total_Amt_Chng_Q4_Q1: 0.552,
      Total_Trans_Amt: 4401,
      Total_Trans_Ct: 87,
      Total_Ct_Chng_Q4_Q1: 0.776,
      Avg_Utilization_Ratio: 0.072,
    },
  },
  {
    id: 'card-028',
    sourceId: 'CARD-028',
    actualExited: 1,
    label: '45 · Blue · $0 Bal (Exited)',
    tag: 'Holdout test row CARD-028 · Actual outcome: Attrited Customer',
    customer: {
      Customer_Age: 45,
      Gender: 'M',
      Dependent_count: 2,
      Education_Level: 'Graduate',
      Marital_Status: 'Divorced',
      Income_Category: '$40K - $60K',
      Card_Category: 'Blue',
      Months_on_book: 36,
      Total_Relationship_Count: 2,
      Months_Inactive_12_mon: 2,
      Contacts_Count_12_mon: 4,
      Credit_Limit: 9569,
      Total_Revolving_Bal: 0,
      Avg_Open_To_Buy: 9569,
      Total_Amt_Chng_Q4_Q1: 0.598,
      Total_Trans_Amt: 1724,
      Total_Trans_Ct: 35,
      Total_Ct_Chng_Q4_Q1: 0.25,
      Avg_Utilization_Ratio: 0.0,
    },
  },
  {
    id: 'card-016',
    sourceId: 'CARD-016',
    actualExited: 1,
    label: '41 · Blue · 37 tx (Exited)',
    tag: 'Holdout test row CARD-016 · Actual outcome: Attrited Customer',
    customer: {
      Customer_Age: 41,
      Gender: 'F',
      Dependent_count: 1,
      Education_Level: 'Doctorate',
      Marital_Status: 'Divorced',
      Income_Category: 'Less than $40K',
      Card_Category: 'Blue',
      Months_on_book: 30,
      Total_Relationship_Count: 3,
      Months_Inactive_12_mon: 3,
      Contacts_Count_12_mon: 1,
      Credit_Limit: 2029,
      Total_Revolving_Bal: 621,
      Avg_Open_To_Buy: 1408,
      Total_Amt_Chng_Q4_Q1: 1.001,
      Total_Trans_Amt: 3142,
      Total_Trans_Ct: 37,
      Total_Ct_Chng_Q4_Q1: 0.85,
      Avg_Utilization_Ratio: 0.306,
    },
  },
  {
    id: 'card-003',
    sourceId: 'CARD-003',
    actualExited: 0,
    label: '47 · Blue · 79 tx (Stayed)',
    tag: 'Holdout test row CARD-003 · Actual outcome: Existing Customer',
    customer: {
      Customer_Age: 47,
      Gender: 'M',
      Dependent_count: 3,
      Education_Level: 'Unknown',
      Marital_Status: 'Married',
      Income_Category: '$60K - $80K',
      Card_Category: 'Blue',
      Months_on_book: 36,
      Total_Relationship_Count: 5,
      Months_Inactive_12_mon: 3,
      Contacts_Count_12_mon: 2,
      Credit_Limit: 1591,
      Total_Revolving_Bal: 894,
      Avg_Open_To_Buy: 697,
      Total_Amt_Chng_Q4_Q1: 0.786,
      Total_Trans_Amt: 3698,
      Total_Trans_Ct: 79,
      Total_Ct_Chng_Q4_Q1: 1.026,
      Avg_Utilization_Ratio: 0.562,
    },
  },
];

export const EU_PLAYBOOK_NOTES: Record<Geography, PlaybookNoteMeta> = {
  France: {
    headline: 'Largest core market with lowest baseline exit rate',
    action: 'Flag over-bundled 3-4 product profiles only.',
    tone: 'var(--risk-low)',
  },
  Germany: {
    headline: 'Peak churn across inactive high-balance accounts',
    action: 'Assign direct relationship manager outreach.',
    tone: 'var(--risk-high)',
  },
  Spain: {
    headline: 'Activity-driven churn sensitivity (2x when inactive)',
    action: 'Bundle recurring direct-deposit engagement.',
    tone: 'var(--risk-mod)',
  },
};

export const CREDIT_PLAYBOOK_NOTES: Record<CardCategory, PlaybookNoteMeta> = {
  Blue: {
    headline: '93.2% of portfolio (9,436 cards); sensitive to low swipe cadence',
    action: 'Trigger micro-spend cashback above 50 tx/year.',
    tone: 'var(--metal-brass)',
  },
  Silver: {
    headline: 'Lowest tier exit rate (14.77%) with high $25.3k credit lines',
    action: 'Defend Q4/Q1 transaction velocity with travel perks.',
    tone: 'var(--risk-low)',
  },
  Gold: {
    headline: 'Elevated $28.4k limits with 26.9% exit rate when dormant 3+ mo',
    action: 'Reach out early at 2+ inactive months.',
    tone: 'var(--risk-mod)',
  },
  Platinum: {
    headline: 'Small ultra-limit cohort peaking at 25.0% churn on inactivity',
    action: 'Assign dedicated concierge and waive annual fees.',
    tone: 'var(--risk-high)',
  },
};

export const PROJECT_CREDIT_LINE =
  'ML Course Project · Intelligent Systems (IS) Department · Faculty of Artificial Intelligence, Horus University in Egypt (HUE).';

export const DATASET_UI_META: Record<DatasetId, DatasetUiMeta> = {
  eu_retail: {
    id: 'eu_retail',
    shortLabel: 'EU Bank',
    navCountBadge: '10K',
    csvFileName: 'Churn_Modelling.csv',
    totalRows: 10000,
    trainRows: 8000,
    testRows: 2000,
    rawFeatureCount: 10,
    defaultChampionAuc: 0.8701,
    defaultChampionBrier: 0.0987,
    heroTitle: ['See who is about to', 'close their account.'],
    heroSummary: 'Eight supervised classifiers trained on 10,000 retail bank accounts with fold-isolated preprocessing.',
    heroRotatingFacts: [
      'Germany Exit: 32.4%',
      '3+ Products: 82.7%+ Exit',
      '5-Fold Leakage-Free CV',
      'GridSearch + Scaling Audit',
    ],
    tickerItems: [
      'CHURN_MODELLING.CSV',
      '10,000 RETAIL ACCOUNTS',
      '5-FOLD STRATIFIED CV',
      '0.8701 CHAMPION AUC',
      '0.0987 BRIER SCORE',
      'GERMANY 32.4% EXIT',
      '2 PRODUCTS 7.6% EXIT',
      'ZERO HOLDOUT LEAKAGE',
    ],
    callouts: [
      {
        id: 'callout-1',
        layer: 'Layer 1 · Carbon Shell',
        title: 'Raw 10 Banking Inputs',
        body: 'Identity columns stay stripped; five hardware plates separate to trace each ML stage.',
        side: 'left',
      },
      {
        id: 'callout-2',
        layer: 'Layer 2 · Brushed Brass Chip',
        title: 'Balances & Credit Score',
        body: 'Fold-scoped scalers normalize financials cleanly (36.2% of accounts hold $0 balance).',
        side: 'right',
      },
      {
        id: 'callout-3',
        layer: 'Layer 3 · Copper NFC Coil',
        title: 'Product Count Cliff',
        body: 'Two products hit the 7.6% retention sweet spot; 3-4 products surge to 82.7%-100% exit.',
        side: 'left',
      },
      {
        id: 'callout-4',
        layer: 'Layer 4 · Glass Risk Core',
        title: 'Eight-Algorithm Consensus',
        body: 'LogReg, SGD, Ridge OLS, KNN, Tree, SVM, Random Forest, and Grad Boost tuned over 5 folds.',
        side: 'right',
      },
      {
        id: 'callout-5',
        layer: 'Layer 5 · Verification Plate',
        title: 'Inspect Live Accounts',
        body: 'Jump to the live analyzer to test customer profiles, models, and Capital at Risk.',
        side: 'left',
      },
    ],
    insights: [
      {
        id: 'zero-bal',
        tag: 'EDA Finding 01',
        title: 'Zero-Balance Pool',
        metric: '36.17% (3,617)',
        body: '$0-balance accounts skew naive linear rules unless paired with product activity.',
      },
      {
        id: 'prod-cliff',
        tag: 'Non-Linear Signal',
        title: 'Product Count Cliff',
        metric: '7.58% -> 82.71%',
        body: '2 products stay lowest risk; 3 or 4 products spike churn across all regions.',
      },
      {
        id: 'age-peak',
        tag: 'Demographic Peak',
        title: 'Ages 51-60 Peak',
        metric: '56.21% exit',
        body: 'Non-monotone mid-career peak favored by tree and RBF kernel boundaries.',
      },
      {
        id: 'leak-guard',
        tag: 'Leakage Guard',
        title: 'Unseen Holdout',
        metric: '2,000 test rows',
        body: 'SMOTE, scalers, GridSearchCV, and tau* fit strictly inside training folds.',
      },
    ],
    geoHeaderEyebrow: 'Part 02 · Regional Risk',
    geoHeaderTitle: 'Where customers leave',
    defaultSegmentKey: 'Germany',
  },
  us_credit: {
    id: 'us_credit',
    shortLabel: 'US Credit',
    navCountBadge: '10.1K',
    csvFileName: 'BankChurners.csv',
    totalRows: 10127,
    trainRows: 8101,
    testRows: 2026,
    rawFeatureCount: 19,
    defaultChampionAuc: 0.992,
    defaultChampionBrier: 0.0239,
    heroTitle: ['See who is about to', 'close their credit card.'],
    heroSummary: 'Eight supervised classifiers trained on 10,127 real US credit cardholders across 19 raw attributes.',
    heroRotatingFacts: [
      '<=45 Swipes: 37.1% Exit',
      '$0 Revolving: 36.2% Exit',
      '0.9920 Champion AUC',
      'Leakage Columns Stripped',
    ],
    tickerItems: [
      'BANKCHURNERS.CSV',
      '10,127 CREDIT ACCOUNTS',
      '19 RAW FEATURES (+5 ENG)',
      '0.9920 CHAMPION AUC',
      '0.0239 BRIER SCORE',
      '<=45 SWIPES 37.1% EXIT',
      '$0 REVOLVING 36.2% EXIT',
      'ZERO LEAKAGE PIPELINE',
    ],
    callouts: [
      {
        id: 'callout-1',
        layer: 'Layer 1 · Carbon Shell',
        title: 'Raw 19 Cardholder Inputs',
        body: 'CLIENTNUM and Naive Bayes leakage columns stripped immediately before splitting.',
        side: 'left',
      },
      {
        id: 'callout-2',
        layer: 'Layer 2 · Brushed Brass Chip',
        title: 'Credit Limit & Zero Paydown',
        body: '24.4% hold $0 revolving balance before closing, leaving at 36.2% churn rate.',
        side: 'right',
      },
      {
        id: 'callout-3',
        layer: 'Layer 3 · Copper NFC Coil',
        title: 'Swipe Cadence Cliff',
        body: 'Cardholders with <=45 annual swipes exit at 37.1% vs just 3.2% above 65 swipes.',
        side: 'left',
      },
      {
        id: 'callout-4',
        layer: 'Layer 4 · Glass Risk Core',
        title: 'Eight-Algorithm Consensus',
        body: 'Engineered 24-feature pipeline reaches 0.9920 Gradient Boosting AUC across 5 folds.',
        side: 'right',
      },
      {
        id: 'callout-5',
        layer: 'Layer 5 · Verification Plate',
        title: 'Inspect Live Cardholders',
        body: 'Simulate transaction volume, inactivity, and Annual Spend at Risk in real time.',
        side: 'left',
      },
    ],
    insights: [
      {
        id: 'tx-cliff',
        tag: 'EDA Finding 01',
        title: 'Transaction Cliff',
        metric: '37.0% -> 1.2%',
        body: '<=60 swipes see 31.5%-37.1% exit (<=45: 37.1%) vs 5.8% at 61-80 and 1.2% at 81+.',
      },
      {
        id: 'zero-rev',
        tag: 'Paydown Signal',
        title: '$0 Revolving Paydown',
        metric: '24.4% (2,470)',
        body: 'Paid-down $0 revolving balances show 36.2% churn as cards turn idle.',
      },
      {
        id: 'contact-spike',
        tag: 'Service Friction',
        title: 'Support Contact Spike',
        metric: '100% at 6 calls',
        body: 'Repeated support contacts and 3+ inactive months sharply escalate closure odds.',
      },
      {
        id: 'eng-gain',
        tag: 'Engineered +5',
        title: '24-Feature Upgrade',
        metric: '0.9898 CV AUC',
        body: 'Ticket size and swipe-velocity ratios improve CV AUC over raw inputs.',
      },
    ],
    geoHeaderEyebrow: 'Part 02 · Portfolio Tiers',
    geoHeaderTitle: 'How card tiers compare',
    defaultSegmentKey: 'Blue',
  },
};
