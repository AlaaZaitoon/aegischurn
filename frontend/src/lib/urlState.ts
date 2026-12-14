import {
  isCreditCustomer,
  type AnyCustomerInput,
  type CustomerInput,
  type DatasetId,
  type ModelId,
} from '../types/api';

const VALID_MODELS: ModelId[] = [
  'logreg',
  'sgd',
  'ridge',
  'knn',
  'decision_tree',
  'svm',
  'random_forest',
  'gradient_boosting',
];

export function serializeStateToUrl(
  customer: AnyCustomerInput,
  modelId: ModelId,
  datasetId: DatasetId = 'eu_retail',
): string {
  const url = new URL(window.location.href);
  url.searchParams.set('ds', datasetId);
  url.searchParams.set('m', modelId);

  if (!isCreditCustomer(customer)) {
    url.searchParams.set('cs', String(customer.CreditScore));
    url.searchParams.set('geo', customer.Geography);
    url.searchParams.set('gen', customer.Gender);
    url.searchParams.set('age', String(customer.Age));
    url.searchParams.set('ten', String(customer.Tenure));
    url.searchParams.set('bal', String(Math.round(customer.Balance)));
    url.searchParams.set('prod', String(customer.NumOfProducts));
    url.searchParams.set('card', String(customer.HasCrCard));
    url.searchParams.set('act', String(customer.IsActiveMember));
    url.searchParams.set('sal', String(Math.round(customer.EstimatedSalary)));
  } else {
    url.searchParams.set('age', String(customer.Customer_Age));
    url.searchParams.set('tier', customer.Card_Category);
    url.searchParams.set('lim', String(Math.round(customer.Credit_Limit)));
    url.searchParams.set('rev', String(Math.round(customer.Total_Revolving_Bal)));
    url.searchParams.set('amt', String(Math.round(customer.Total_Trans_Amt)));
    url.searchParams.set('ct', String(customer.Total_Trans_Ct));
    url.searchParams.set('inact', String(customer.Months_Inactive_12_mon));
    url.searchParams.set('rel', String(customer.Total_Relationship_Count));
  }
  return url.toString();
}

export function hydrateStateFromUrl(): {
  datasetId?: DatasetId;
  customer?: Partial<CustomerInput>;
  creditPatch?: Partial<Record<string, string | number>>;
  modelId?: ModelId;
} {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  if (!Array.from(params.keys()).length) return {};

  const dsParam = params.get('ds');
  const datasetId: DatasetId | undefined =
    dsParam === 'us_credit' ? 'us_credit' : dsParam === 'eu_retail' ? 'eu_retail' : undefined;

  const m = params.get('m') as ModelId | null;
  const modelId = m && VALID_MODELS.includes(m) ? m : undefined;

  if (datasetId === 'us_credit') {
    const patch: Record<string, string | number> = {};
    const tier = params.get('tier');
    if (tier === 'Blue' || tier === 'Silver' || tier === 'Gold' || tier === 'Platinum') {
      patch.Card_Category = tier;
    }
    const amt = Number(params.get('amt'));
    if (Number.isFinite(amt) && amt >= 0 && amt <= 50000) patch.Total_Trans_Amt = amt;
    const ct = Number(params.get('ct'));
    if (Number.isFinite(ct) && ct >= 1 && ct <= 200) patch.Total_Trans_Ct = Math.round(ct);
    const lim = Number(params.get('lim'));
    if (Number.isFinite(lim) && lim >= 500 && lim <= 50000) patch.Credit_Limit = lim;
    return { datasetId, creditPatch: patch, modelId };
  }

  const customer: Partial<CustomerInput> = {};

  const cs = Number(params.get('cs'));
  if (Number.isFinite(cs) && cs >= 300 && cs <= 900) customer.CreditScore = Math.round(cs);

  const geo = params.get('geo');
  if (geo === 'France' || geo === 'Germany' || geo === 'Spain') customer.Geography = geo;

  const gen = params.get('gen');
  if (gen === 'Female' || gen === 'Male') customer.Gender = gen;

  const age = Number(params.get('age'));
  if (Number.isFinite(age) && age >= 18 && age <= 100) customer.Age = Math.round(age);

  const ten = Number(params.get('ten'));
  if (Number.isFinite(ten) && ten >= 0 && ten <= 10) customer.Tenure = Math.round(ten);

  const bal = Number(params.get('bal'));
  if (Number.isFinite(bal) && bal >= 0 && bal <= 300000) customer.Balance = bal;

  const prod = Number(params.get('prod'));
  if (Number.isInteger(prod) && prod >= 1 && prod <= 4) customer.NumOfProducts = prod;

  const card = params.get('card');
  if (card === '0' || card === '1') customer.HasCrCard = Number(card) as 0 | 1;

  const act = params.get('act');
  if (act === '0' || act === '1') customer.IsActiveMember = Number(act) as 0 | 1;

  const sal = Number(params.get('sal'));
  if (Number.isFinite(sal) && sal >= 0 && sal <= 250000) customer.EstimatedSalary = sal;

  return { datasetId, customer, modelId };
}
