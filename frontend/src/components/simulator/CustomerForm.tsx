import { motion } from 'framer-motion';
import { playPopDetent, playTick } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import {
  isCreditCustomer,
  type BinaryFlag,
  type CardCategory,
  type CreditCardCustomerInput,
  type CreditGender,
  type CustomerInput,
  type EducationLevel,
  type Gender,
  type Geography,
  type IncomeCategory,
  type MaritalStatus,
} from '../../types/api';
import { AnimatedContent } from '../motion/AnimatedContent';
import { ScrubField } from '../motion/ScrubField';
import { WakeSlider } from '../motion/WakeSlider';

interface PairedSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (val: number) => void;
}

function PairedSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix = '',
  suffix = '',
  onChange,
}: PairedSliderProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
        <ScrubField
          id={id}
          label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          prefix={prefix}
          suffix={suffix}
          onChange={onChange}
        />
      </div>

      <WakeSlider
        value={value}
        min={min}
        max={max}
        step={step}
        bars={32}
        height={28}
        restHeight={6}
        gap={3}
        fillColor="#C8A46E"
        trackColor="#27272a"
        crestColor="#DFC498"
        ariaLabel={`${label} slider`}
        onChange={onChange}
      />
    </div>
  );
}

function EuCustomerFields({
  customer,
  patch,
}: {
  customer: CustomerInput;
  patch: (next: Partial<CustomerInput>, discrete?: boolean) => void;
}) {
  const productHint =
    customer.NumOfProducts === 2
      ? { text: '7.58% lowest exit rate', tone: 'text-[var(--risk-low)]' }
      : customer.NumOfProducts >= 3
        ? {
            text:
              customer.NumOfProducts === 4
                ? '100% exit zone in dataset'
                : '82.71% exit zone in dataset',
            tone: 'text-[var(--risk-high)]',
          }
        : { text: '27.71% baseline exit rate', tone: 'text-[var(--risk-mod)]' };

  return (
    <div className="space-y-5">
      {/* Fieldset 1: Financials */}
      <AnimatedContent delay={0}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            01 · Account Financials
          </legend>

          <PairedSlider
            id="input-credit-score"
            label="Credit Score"
            value={customer.CreditScore}
            min={350}
            max={850}
            step={5}
            onChange={(v) => patch({ CreditScore: Math.round(v) })}
          />

          <div className="space-y-2">
            <PairedSlider
              id="input-balance"
              label="Account Balance"
              value={customer.Balance}
              min={0}
              max={250898}
              step={500}
              prefix="$"
              onChange={(v) => patch({ Balance: Math.round(v) })}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
              <span className="text-[var(--ink-muted)]">
                36.17% of accounts hold a $0.00 balance
              </span>
              <button
                type="button"
                onClick={() => patch({ Balance: customer.Balance === 0 ? 115000 : 0 }, true)}
                className="min-h-[36px] whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-1.5 text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--ink-primary)]"
              >
                {customer.Balance === 0 ? 'Restore $115k' : 'Set $0 Balance'}
              </button>
            </div>
          </div>

          <PairedSlider
            id="input-salary"
            label="Estimated Annual Salary"
            value={customer.EstimatedSalary}
            min={0}
            max={200000}
            step={1000}
            prefix="$"
            onChange={(v) => patch({ EstimatedSalary: Math.round(v) })}
          />
        </fieldset>
      </AnimatedContent>

      {/* Fieldset 2: Activity & Products */}
      <AnimatedContent delay={0.06}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            02 · Products and Engagement
          </legend>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Products Held</span>
              <span className={`text-[11px] font-mono-tabular font-medium ${productHint.tone}`}>
                {productHint.text}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
              {[1, 2, 3, 4].map((count) => {
                const selected = customer.NumOfProducts === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => patch({ NumOfProducts: count }, true)}
                    className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-semibold text-[var(--ink-primary)]"
                  >
                    {selected && (
                      <motion.span
                        layoutId="seg-products-thumb"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                      />
                    )}
                    <span className="relative z-10">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PairedSlider
              id="input-age"
              label="Customer Age"
              value={customer.Age}
              min={18}
              max={92}
              step={1}
              suffix="yrs"
              onChange={(v) => patch({ Age: Math.round(v) })}
            />
            <PairedSlider
              id="input-tenure"
              label="Bank Tenure"
              value={customer.Tenure}
              min={0}
              max={10}
              step={1}
              suffix="yrs"
              onChange={(v) => patch({ Tenure: Math.round(v) })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Member Activity
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
                {(
                  [
                    [1, 'Active'],
                    [0, 'Inactive'],
                  ] as [BinaryFlag, string][]
                ).map(([flag, label]) => {
                  const selected = customer.IsActiveMember === flag;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => patch({ IsActiveMember: flag }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-active-thumb"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Credit Card
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
                {(
                  [
                    [1, 'Has Card'],
                    [0, 'No Card'],
                  ] as [BinaryFlag, string][]
                ).map(([flag, label]) => {
                  const selected = customer.HasCrCard === flag;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => patch({ HasCrCard: flag }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-card-thumb"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </fieldset>
      </AnimatedContent>

      {/* Fieldset 3: Profile */}
      <AnimatedContent delay={0.12}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            03 · Customer Demographics
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">Country</span>
                {customer.Geography === 'Germany' && (
                  <span className="text-[11px] font-mono-tabular text-[var(--risk-high)]">
                    32.4% exit rate (2x France)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
                {(['France', 'Germany', 'Spain'] as Geography[]).map((geo) => {
                  const selected = customer.Geography === geo;
                  return (
                    <button
                      key={geo}
                      type="button"
                      onClick={() => patch({ Geography: geo }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-geo-thumb"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{geo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Gender
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
                {(['Female', 'Male'] as Gender[]).map((gen) => {
                  const selected = customer.Gender === gen;
                  return (
                    <button
                      key={gen}
                      type="button"
                      onClick={() => patch({ Gender: gen }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-gender-thumb"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{gen}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </fieldset>
      </AnimatedContent>
    </div>
  );
}

const INCOME_OPTIONS: IncomeCategory[] = [
  'Less than $40K',
  '$40K - $60K',
  '$60K - $80K',
  '$80K - $120K',
  '$120K +',
  'Unknown',
];

const EDUCATION_OPTIONS: EducationLevel[] = [
  'Uneducated',
  'High School',
  'College',
  'Graduate',
  'Post-Graduate',
  'Doctorate',
  'Unknown',
];

const MARITAL_OPTIONS: MaritalStatus[] = ['Married', 'Single', 'Divorced', 'Unknown'];

function CreditCustomerFields({
  customer,
  patch,
}: {
  customer: CreditCardCustomerInput;
  patch: (next: Partial<CreditCardCustomerInput>, discrete?: boolean) => void;
}) {
  const swipeHint =
    customer.Total_Trans_Ct <= 45
      ? { text: '37.1% exit zone (<=45 swipes)', tone: 'text-[var(--risk-high)]' }
      : customer.Total_Trans_Ct >= 65
        ? { text: '3.2% retained zone (>=65 swipes)', tone: 'text-[var(--risk-low)]' }
        : { text: 'Moderate swipe cadence zone', tone: 'text-[var(--risk-mod)]' };

  return (
    <div className="space-y-5">
      {/* Fieldset 1: Credit & Spending */}
      <AnimatedContent delay={0}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            01 · Credit & Spending
          </legend>

          <PairedSlider
            id="credit-limit"
            label="Credit Limit"
            value={customer.Credit_Limit}
            min={1000}
            max={35000}
            step={250}
            prefix="$"
            onChange={(v) => patch({ Credit_Limit: Math.round(v) })}
          />

          <div className="space-y-2">
            <PairedSlider
              id="credit-revolving"
              label="Revolving Balance"
              value={customer.Total_Revolving_Bal}
              min={0}
              max={Math.min(3000, Math.round(customer.Credit_Limit))}
              step={50}
              prefix="$"
              onChange={(v) => patch({ Total_Revolving_Bal: Math.round(v) })}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
              <span className="text-[var(--ink-muted)]">
                Open to Buy: ${Math.round(customer.Avg_Open_To_Buy).toLocaleString('en-US')} · Util:{' '}
                {(customer.Avg_Utilization_Ratio * 100).toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  patch(
                    {
                      Total_Revolving_Bal: customer.Total_Revolving_Bal === 0 ? 1500 : 0,
                    },
                    true,
                  )
                }
                className="min-h-[36px] whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-1.5 text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--ink-primary)]"
              >
                {customer.Total_Revolving_Bal === 0 ? 'Restore $1,500 Bal' : 'Set $0 Paydown'}
              </button>
            </div>
          </div>

          <PairedSlider
            id="credit-spend"
            label="Annual Card Spend (12m)"
            value={customer.Total_Trans_Amt}
            min={500}
            max={20000}
            step={100}
            prefix="$"
            onChange={(v) => patch({ Total_Trans_Amt: Math.round(v) })}
          />
        </fieldset>
      </AnimatedContent>

      {/* Fieldset 2: Activity & Retention Levers */}
      <AnimatedContent delay={0.06}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            02 · Activity & Retention Levers
          </legend>

          <div className="space-y-1">
            <div className="flex items-center justify-end">
              <span className={`text-[11px] font-mono-tabular font-medium ${swipeHint.tone}`}>
                {swipeHint.text}
              </span>
            </div>
            <PairedSlider
              id="credit-tx-ct"
              label="Annual Swipes (12m)"
              value={customer.Total_Trans_Ct}
              min={10}
              max={140}
              step={1}
              suffix="tx"
              onChange={(v) => patch({ Total_Trans_Ct: Math.round(v) })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Inactive Months (12m)
              </span>
              <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 sm:grid-cols-7">
                {[0, 1, 2, 3, 4, 5, 6].map((mo) => {
                  const selected = customer.Months_Inactive_12_mon === mo;
                  return (
                    <button
                      key={mo}
                      type="button"
                      onClick={() => patch({ Months_Inactive_12_mon: mo }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-semibold"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-credit-inactive"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{mo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Products Held
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 sm:grid-cols-6">
                {[1, 2, 3, 4, 5, 6].map((cnt) => {
                  const selected = customer.Total_Relationship_Count === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => patch({ Total_Relationship_Count: cnt }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-semibold"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-credit-rels"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{cnt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                Support Contacts (12m)
              </span>
              {customer.Contacts_Count_12_mon >= 4 && (
                <span className="text-[11px] font-mono-tabular text-[var(--risk-high)]">
                  {customer.Contacts_Count_12_mon >= 6
                    ? '100% churn at 6 contacts'
                    : 'Elevated complaint risk'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 sm:grid-cols-7">
              {[0, 1, 2, 3, 4, 5, 6].map((cnt) => {
                const selected = customer.Contacts_Count_12_mon === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => patch({ Contacts_Count_12_mon: cnt }, true)}
                    className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-semibold"
                  >
                    {selected && (
                      <motion.span
                        layoutId="seg-credit-contacts"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                      />
                    )}
                    <span className="relative z-10">{cnt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PairedSlider
              id="credit-ct-chng"
              label="Q4/Q1 Count Change"
              value={customer.Total_Ct_Chng_Q4_Q1}
              min={0.0}
              max={2.5}
              step={0.05}
              onChange={(v) => patch({ Total_Ct_Chng_Q4_Q1: Number(v.toFixed(2)) })}
            />
            <PairedSlider
              id="credit-amt-chng"
              label="Q4/Q1 Spend Change"
              value={customer.Total_Amt_Chng_Q4_Q1}
              min={0.0}
              max={2.5}
              step={0.05}
              onChange={(v) => patch({ Total_Amt_Chng_Q4_Q1: Number(v.toFixed(2)) })}
            />
          </div>
        </fieldset>
      </AnimatedContent>

      {/* Fieldset 3: Cardholder Profile */}
      <AnimatedContent delay={0.12}>
        <fieldset className="vault-card glare-hover-surface relative space-y-4 overflow-hidden p-5">
          <legend className="px-1 text-xs font-mono-tabular font-medium tracking-wider uppercase text-[var(--metal-brass)]">
            03 · Cardholder Profile
          </legend>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              Card Tier
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 sm:grid-cols-4">
              {(['Blue', 'Silver', 'Gold', 'Platinum'] as CardCategory[]).map((tier) => {
                const selected = customer.Card_Category === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => patch({ Card_Category: tier }, true)}
                    className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                  >
                    {selected && (
                      <motion.span
                        layoutId="seg-credit-tier"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                      />
                    )}
                    <span className="relative z-10">{tier}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PairedSlider
              id="credit-age"
              label="Cardholder Age"
              value={customer.Customer_Age}
              min={26}
              max={75}
              step={1}
              suffix="yrs"
              onChange={(v) => patch({ Customer_Age: Math.round(v) })}
            />
            <PairedSlider
              id="credit-mob"
              label="Months on Book"
              value={customer.Months_on_book}
              min={12}
              max={60}
              step={1}
              suffix="mo"
              onChange={(v) => patch({ Months_on_book: Math.round(v) })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Gender
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1">
                {(
                  [
                    ['F', 'Female (F)'],
                    ['M', 'Male (M)'],
                  ] as [CreditGender, string][]
                ).map(([g, label]) => {
                  const selected = customer.Gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => patch({ Gender: g }, true)}
                      className="relative min-h-[38px] rounded-[6px] py-2 text-xs font-mono-tabular font-medium"
                    >
                      {selected && (
                        <motion.span
                          layoutId="seg-credit-gender"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <PairedSlider
              id="credit-dependents"
              label="Dependents"
              value={customer.Dependent_count}
              min={0}
              max={5}
              step={1}
              onChange={(v) => patch({ Dependent_count: Math.round(v) })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label htmlFor="credit-income" className="space-y-1 text-xs">
              <span className="block font-medium text-[var(--ink-secondary)]">Income Band</span>
              <select
                id="credit-income"
                name="Income_Category"
                value={customer.Income_Category}
                onChange={(e) => patch({ Income_Category: e.target.value as IncomeCategory }, true)}
                className="min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-2 font-mono-tabular text-xs text-[var(--ink-primary)] focus:border-[var(--metal-brass)] focus:outline-none"
              >
                {INCOME_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="credit-education" className="space-y-1 text-xs">
              <span className="block font-medium text-[var(--ink-secondary)]">Education</span>
              <select
                id="credit-education"
                name="Education_Level"
                value={customer.Education_Level}
                onChange={(e) => patch({ Education_Level: e.target.value as EducationLevel }, true)}
                className="min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-2 font-mono-tabular text-xs text-[var(--ink-primary)] focus:border-[var(--metal-brass)] focus:outline-none"
              >
                {EDUCATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="credit-marital" className="space-y-1 text-xs">
              <span className="block font-medium text-[var(--ink-secondary)]">Marital Status</span>
              <select
                id="credit-marital"
                name="Marital_Status"
                value={customer.Marital_Status}
                onChange={(e) => patch({ Marital_Status: e.target.value as MaritalStatus }, true)}
                className="min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-2 font-mono-tabular text-xs text-[var(--ink-primary)] focus:border-[var(--metal-brass)] focus:outline-none"
              >
                {MARITAL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
      </AnimatedContent>
    </div>
  );
}

export function CustomerForm() {
  const customer = useChurnStore((s) => s.customer);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const updateCustomer = useChurnStore((s) => s.updateCustomer);

  const patch = (next: Record<string, number | string>, discrete = false) => {
    if (discrete) playPopDetent(sfxEnabled);
    else playTick(sfxEnabled);
    updateCustomer(next);
  };

  if (isCreditCustomer(customer)) {
    return (
      <CreditCustomerFields
        customer={customer}
        patch={(next, discrete) => patch(next as Record<string, number | string>, discrete)}
      />
    );
  }

  return (
    <EuCustomerFields
      customer={customer}
      patch={(next, discrete) => patch(next as Record<string, number | string>, discrete)}
    />
  );
}
