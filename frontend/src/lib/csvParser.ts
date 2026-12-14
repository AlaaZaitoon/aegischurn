import { CREDIT_PERSONAS, EU_PERSONAS } from '../config/datasets';
import type {
  BatchCustomerItem,
  BinaryFlag,
  CardCategory,
  CreditGender,
  DatasetId,
  EducationLevel,
  Gender,
  Geography,
  IncomeCategory,
  MaritalStatus,
} from '../types/api';

export interface CsvParseResult {
  rows: BatchCustomerItem[];
  truncatedNotice: string | null;
  errors: string[];
}

const MAX_BATCH_ROWS = 200;

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeGeo(raw: string): Geography | null {
  const clean = raw.trim().toLowerCase();
  if (clean === 'france') return 'France';
  if (clean === 'germany') return 'Germany';
  if (clean === 'spain') return 'Spain';
  return null;
}

function normalizeGender(raw: string): Gender | null {
  const clean = raw.trim().toLowerCase();
  if (clean === 'female') return 'Female';
  if (clean === 'male') return 'Male';
  return null;
}

function normalizeCreditGender(raw: string): CreditGender | null {
  const clean = raw.trim().toUpperCase();
  if (clean === 'F' || clean === 'FEMALE') return 'F';
  if (clean === 'M' || clean === 'MALE') return 'M';
  return null;
}

function matchLiteral<T extends string>(raw: string, allowed: readonly T[]): T | null {
  const clean = raw.trim().toLowerCase();
  return allowed.find((item) => item.toLowerCase() === clean) ?? null;
}

function parseBinary(raw: string): BinaryFlag | null {
  const clean = raw.trim().toLowerCase();
  if (clean === '1' || clean === 'true' || clean === 'yes' || clean === 'attrited customer') {
    return 1;
  }
  if (clean === '0' || clean === 'false' || clean === 'no' || clean === 'existing customer') {
    return 0;
  }
  return null;
}

const EDUCATION_LEVELS: readonly EducationLevel[] = [
  'Uneducated',
  'High School',
  'College',
  'Graduate',
  'Post-Graduate',
  'Doctorate',
  'Unknown',
];

const MARITAL_STATUSES: readonly MaritalStatus[] = ['Married', 'Single', 'Divorced', 'Unknown'];

const INCOME_CATEGORIES: readonly IncomeCategory[] = [
  'Less than $40K',
  '$40K - $60K',
  '$60K - $80K',
  '$80K - $120K',
  '$120K +',
  'Unknown',
];

const CARD_CATEGORIES: readonly CardCategory[] = ['Blue', 'Silver', 'Gold', 'Platinum'];

const REQUIRED_EU_HEADERS = [
  'creditscore',
  'geography',
  'gender',
  'age',
  'tenure',
  'balance',
  'numofproducts',
  'hascrcard',
  'isactivemember',
  'estimatedsalary',
] as const;

const REQUIRED_CREDIT_HEADERS = [
  'customer_age',
  'gender',
  'dependent_count',
  'education_level',
  'marital_status',
  'income_category',
  'card_category',
  'months_on_book',
  'total_relationship_count',
  'months_inactive_12_mon',
  'contacts_count_12_mon',
  'credit_limit',
  'total_revolving_bal',
  'avg_open_to_buy',
  'total_amt_chng_q4_q1',
  'total_trans_amt',
  'total_trans_ct',
  'total_ct_chng_q4_q1',
  'avg_utilization_ratio',
] as const;

function parseEuCsv(
  dataLines: string[],
  headerIndex: Map<string, number>,
): CsvParseResult {
  const capped = dataLines.length > MAX_BATCH_ROWS;
  const slice = dataLines.slice(0, MAX_BATCH_ROWS);
  const rows: BatchCustomerItem[] = [];
  const errors: string[] = [];

  slice.forEach((line, idx) => {
    const lineNum = idx + 2;
    const cols = parseCsvLine(line);
    const get = (key: string): string => cols[headerIndex.get(key) ?? -1] ?? '';

    const cs = Number(get('creditscore'));
    const geo = normalizeGeo(get('geography'));
    const gender = normalizeGender(get('gender'));
    const age = Number(get('age'));
    const tenure = Number(get('tenure'));
    const balance = Number(get('balance'));
    const products = Number(get('numofproducts'));
    const hasCard = parseBinary(get('hascrcard'));
    const isActive = parseBinary(get('isactivemember'));
    const salary = Number(get('estimatedsalary'));

    if (!Number.isFinite(cs) || cs < 300 || cs > 900) {
      errors.push(`Line ${lineNum}: CreditScore must be between 300 and 900.`);
      return;
    }
    if (!geo) {
      errors.push(`Line ${lineNum}: Geography must be France, Germany, or Spain.`);
      return;
    }
    if (!gender) {
      errors.push(`Line ${lineNum}: Gender must be Female or Male.`);
      return;
    }
    if (!Number.isFinite(age) || age < 18 || age > 100) {
      errors.push(`Line ${lineNum}: Age must be between 18 and 100.`);
      return;
    }
    if (!Number.isFinite(tenure) || tenure < 0 || tenure > 10) {
      errors.push(`Line ${lineNum}: Tenure must be between 0 and 10.`);
      return;
    }
    if (!Number.isFinite(balance) || balance < 0 || balance > 300000) {
      errors.push(`Line ${lineNum}: Balance must be between 0 and 300000.`);
      return;
    }
    if (!Number.isInteger(products) || products < 1 || products > 4) {
      errors.push(`Line ${lineNum}: NumOfProducts must be 1, 2, 3, or 4.`);
      return;
    }
    if (hasCard === null || isActive === null) {
      errors.push(`Line ${lineNum}: HasCrCard and IsActiveMember must be 0 or 1.`);
      return;
    }
    if (!Number.isFinite(salary) || salary < 0 || salary > 250000) {
      errors.push(`Line ${lineNum}: EstimatedSalary must be between 0 and 250000.`);
      return;
    }

    const cidRaw = headerIndex.has('customer_id')
      ? get('customer_id')
      : headerIndex.has('customerid')
        ? get('customerid')
        : '';

    const actualRaw = headerIndex.has('actual_exited')
      ? parseBinary(get('actual_exited'))
      : headerIndex.has('exited')
        ? parseBinary(get('exited'))
        : null;

    rows.push({
      customer_id: cidRaw || `CSV-${String(idx + 1).padStart(3, '0')}`,
      CreditScore: Math.round(cs),
      Geography: geo,
      Gender: gender,
      Age: Math.round(age),
      Tenure: Math.round(tenure),
      Balance: Math.round(balance * 100) / 100,
      NumOfProducts: products,
      HasCrCard: hasCard,
      IsActiveMember: isActive,
      EstimatedSalary: Math.round(salary * 100) / 100,
      actual_exited: actualRaw,
    });
  });

  return {
    rows,
    truncatedNotice: capped
      ? `Scored first ${MAX_BATCH_ROWS} of ${dataLines.length} rows per batch limit.`
      : null,
    errors: errors.slice(0, 5),
  };
}

function parseCreditCsv(
  dataLines: string[],
  headerIndex: Map<string, number>,
): CsvParseResult {
  const capped = dataLines.length > MAX_BATCH_ROWS;
  const slice = dataLines.slice(0, MAX_BATCH_ROWS);
  const rows: BatchCustomerItem[] = [];
  const errors: string[] = [];

  slice.forEach((line, idx) => {
    const lineNum = idx + 2;
    const cols = parseCsvLine(line);
    const get = (key: string): string => cols[headerIndex.get(key) ?? -1] ?? '';

    const age = Number(get('customer_age'));
    const gender = normalizeCreditGender(get('gender'));
    const deps = Number(get('dependent_count'));
    const edu = matchLiteral(get('education_level'), EDUCATION_LEVELS);
    const marital = matchLiteral(get('marital_status'), MARITAL_STATUSES);
    const income = matchLiteral(get('income_category'), INCOME_CATEGORIES);
    const cardCat = matchLiteral(get('card_category'), CARD_CATEGORIES);
    const mob = Number(get('months_on_book'));
    const rels = Number(get('total_relationship_count'));
    const inact = Number(get('months_inactive_12_mon'));
    const contacts = Number(get('contacts_count_12_mon'));
    const limit = Number(get('credit_limit'));
    const revBal = Number(get('total_revolving_bal'));
    const openBuy = Number(get('avg_open_to_buy'));
    const amtChng = Number(get('total_amt_chng_q4_q1'));
    const transAmt = Number(get('total_trans_amt'));
    const transCt = Number(get('total_trans_ct'));
    const ctChng = Number(get('total_ct_chng_q4_q1'));
    const util = Number(get('avg_utilization_ratio'));

    if (!Number.isFinite(age) || age < 18 || age > 100) {
      errors.push(`Line ${lineNum}: Customer_Age must be between 18 and 100.`);
      return;
    }
    if (!gender) {
      errors.push(`Line ${lineNum}: Gender must be F or M.`);
      return;
    }
    if (!Number.isInteger(deps) || deps < 0 || deps > 10) {
      errors.push(`Line ${lineNum}: Dependent_count must be 0..10.`);
      return;
    }
    if (!edu || !marital || !income || !cardCat) {
      errors.push(
        `Line ${lineNum}: Invalid categorical value for Education_Level, Marital_Status, Income_Category, or Card_Category.`,
      );
      return;
    }
    if (!Number.isFinite(mob) || mob < 1 || mob > 72) {
      errors.push(`Line ${lineNum}: Months_on_book must be 1..72.`);
      return;
    }
    if (!Number.isInteger(rels) || rels < 1 || rels > 6) {
      errors.push(`Line ${lineNum}: Total_Relationship_Count must be 1..6.`);
      return;
    }
    if (!Number.isInteger(inact) || inact < 0 || inact > 12 || !Number.isInteger(contacts) || contacts < 0 || contacts > 12) {
      errors.push(`Line ${lineNum}: Inactive months and contacts must be 0..12.`);
      return;
    }
    if (!Number.isFinite(limit) || limit < 500 || limit > 50000 || !Number.isFinite(revBal) || revBal < 0 || revBal > 50000) {
      errors.push(`Line ${lineNum}: Credit_Limit (500..50000) or Total_Revolving_Bal (0..50000) out of range.`);
      return;
    }
    if (!Number.isFinite(openBuy) || openBuy < 0 || openBuy > 50000) {
      errors.push(`Line ${lineNum}: Avg_Open_To_Buy must be 0..50000.`);
      return;
    }
    if (!Number.isFinite(transAmt) || transAmt < 0 || transAmt > 50000 || !Number.isFinite(transCt) || transCt < 1 || transCt > 200) {
      errors.push(`Line ${lineNum}: Total_Trans_Amt (0..50000) or Total_Trans_Ct (1..200) out of range.`);
      return;
    }
    if (
      !Number.isFinite(amtChng) || amtChng < 0 || amtChng > 5 ||
      !Number.isFinite(ctChng) || ctChng < 0 || ctChng > 5 ||
      !Number.isFinite(util) || util < 0 || util > 1
    ) {
      errors.push(`Line ${lineNum}: Q4/Q1 ratios (0..5) or Avg_Utilization_Ratio (0..1) out of range.`);
      return;
    }

    const cidRaw = headerIndex.has('clientnum')
      ? get('clientnum')
      : headerIndex.has('customer_id')
        ? get('customer_id')
        : '';

    const actualRaw = headerIndex.has('attrition_flag')
      ? parseBinary(get('attrition_flag'))
      : headerIndex.has('actual_exited')
        ? parseBinary(get('actual_exited'))
        : null;

    rows.push({
      customer_id: cidRaw || `CARD-${String(idx + 1).padStart(3, '0')}`,
      Customer_Age: Math.round(age),
      Gender: gender,
      Dependent_count: deps,
      Education_Level: edu,
      Marital_Status: marital,
      Income_Category: income,
      Card_Category: cardCat,
      Months_on_book: Math.round(mob),
      Total_Relationship_Count: rels,
      Months_Inactive_12_mon: inact,
      Contacts_Count_12_mon: contacts,
      Credit_Limit: Math.round(limit * 100) / 100,
      Total_Revolving_Bal: Math.round(revBal * 100) / 100,
      Avg_Open_To_Buy: Math.round(openBuy * 100) / 100,
      Total_Amt_Chng_Q4_Q1: Math.round(amtChng * 1000) / 1000,
      Total_Trans_Amt: Math.round(transAmt * 100) / 100,
      Total_Trans_Ct: Math.round(transCt),
      Total_Ct_Chng_Q4_Q1: Math.round(ctChng * 1000) / 1000,
      Avg_Utilization_Ratio: Math.round(util * 1000) / 1000,
      actual_exited: actualRaw,
    });
  });

  return {
    rows,
    truncatedNotice: capped
      ? `Scored first ${MAX_BATCH_ROWS} of ${dataLines.length} rows per batch limit.`
      : null,
    errors: errors.slice(0, 5),
  };
}

export function parseChurnCsv(
  rawText: string,
  datasetId: DatasetId = 'eu_retail',
): CsvParseResult {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      truncatedNotice: null,
      errors: ['CSV file must contain a header row and at least one customer record.'],
    };
  }

  const rawHeaders = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const headerIndex = new Map<string, number>();
  // Naive_Bayes_Classifier_* target-leakage columns are never registered
  rawHeaders.forEach((h, i) => {
    if (!h.startsWith('naive_bayes_classifier_')) {
      headerIndex.set(h, i);
    }
  });

  if (datasetId === 'us_credit') {
    const missingCredit = REQUIRED_CREDIT_HEADERS.filter((req) => !headerIndex.has(req));
    if (missingCredit.length > 0) {
      const looksLikeEu = REQUIRED_EU_HEADERS.every((req) => headerIndex.has(req));
      if (looksLikeEu) {
        return {
          rows: [],
          truncatedNotice: null,
          errors: [
            'Uploaded CSV matches the EU Retail Bank schema (CreditScore/Geography). Switch active dataset to EU Bank or upload a BankChurners CSV.',
          ],
        };
      }
      return {
        rows: [],
        truncatedNotice: null,
        errors: [`Missing required BankChurners columns: ${missingCredit.slice(0, 5).join(', ')}`],
      };
    }
    return parseCreditCsv(lines.slice(1), headerIndex);
  }

  const missingEu = REQUIRED_EU_HEADERS.filter((req) => !headerIndex.has(req));
  if (missingEu.length > 0) {
    const looksLikeCredit = REQUIRED_CREDIT_HEADERS.every((req) => headerIndex.has(req));
    if (looksLikeCredit) {
      return {
        rows: [],
        truncatedNotice: null,
        errors: [
          'Uploaded CSV matches the US Credit Card (BankChurners) schema. Switch active dataset to US Credit or upload an EU Retail Bank CSV.',
        ],
      };
    }
    return {
      rows: [],
      truncatedNotice: null,
      errors: [`Missing required columns: ${missingEu.join(', ')}`],
    };
  }

  return parseEuCsv(lines.slice(1), headerIndex);
}

export function buildSampleCsvTemplate(datasetId: DatasetId): string {
  if (datasetId === 'us_credit') {
    const headers = [
      'CLIENTNUM',
      'Customer_Age',
      'Gender',
      'Dependent_count',
      'Education_Level',
      'Marital_Status',
      'Income_Category',
      'Card_Category',
      'Months_on_book',
      'Total_Relationship_Count',
      'Months_Inactive_12_mon',
      'Contacts_Count_12_mon',
      'Credit_Limit',
      'Total_Revolving_Bal',
      'Avg_Open_To_Buy',
      'Total_Amt_Chng_Q4_Q1',
      'Total_Trans_Amt',
      'Total_Trans_Ct',
      'Total_Ct_Chng_Q4_Q1',
      'Avg_Utilization_Ratio',
      'Attrition_Flag',
    ];
    const rows = CREDIT_PERSONAS.slice(0, 3).map((p) => [
      p.sourceId,
      p.customer.Customer_Age,
      p.customer.Gender,
      p.customer.Dependent_count,
      p.customer.Education_Level,
      p.customer.Marital_Status,
      p.customer.Income_Category,
      p.customer.Card_Category,
      p.customer.Months_on_book,
      p.customer.Total_Relationship_Count,
      p.customer.Months_Inactive_12_mon,
      p.customer.Contacts_Count_12_mon,
      p.customer.Credit_Limit,
      p.customer.Total_Revolving_Bal,
      p.customer.Avg_Open_To_Buy,
      p.customer.Total_Amt_Chng_Q4_Q1,
      p.customer.Total_Trans_Amt,
      p.customer.Total_Trans_Ct,
      p.customer.Total_Ct_Chng_Q4_Q1,
      p.customer.Avg_Utilization_Ratio,
      p.actualExited === 1 ? 'Attrited Customer' : 'Existing Customer',
    ]);
    return [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
  }

  const headers = [
    'customer_id',
    'CreditScore',
    'Geography',
    'Gender',
    'Age',
    'Tenure',
    'Balance',
    'NumOfProducts',
    'HasCrCard',
    'IsActiveMember',
    'EstimatedSalary',
    'actual_exited',
  ];
  const rows = EU_PERSONAS.slice(0, 3).map((p) => [
    p.sourceId.replace('#', ''),
    p.customer.CreditScore,
    p.customer.Geography,
    p.customer.Gender,
    p.customer.Age,
    p.customer.Tenure,
    p.customer.Balance,
    p.customer.NumOfProducts,
    p.customer.HasCrCard,
    p.customer.IsActiveMember,
    p.customer.EstimatedSalary,
    p.actualExited,
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
