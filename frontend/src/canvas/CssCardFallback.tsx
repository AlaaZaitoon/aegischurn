import { useChurnStore } from '../stores/useChurnStore';
import { isCreditCustomer } from '../types/api';

const RISK_BORDER: Record<string, string> = {
  low: '#3E9B6C',
  moderate: '#D4943A',
  high: '#D94E41',
};

export function CssCardFallback() {
  const customer = useChurnStore((s) => s.customer);
  const prediction = useChurnStore((s) => s.prediction);
  const riskColor = RISK_BORDER[prediction?.risk_level ?? 'moderate'];
  const isCredit = isCreditCustomer(customer);

  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col items-center justify-center py-6">
      <div
        className="w-full rounded-[12px] p-5 transition-transform duration-500"
        style={{
          background: 'linear-gradient(135deg, #16161A 0%, #0E0E10 100%)',
          border: `1px solid ${riskColor}`,
          boxShadow: `0 18px 40px rgba(0, 0, 0, 0.65), 0 0 28px ${riskColor}24`,
          transform: 'perspective(900px) rotateX(6deg) rotateY(-8deg)',
        }}
      >
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-bold tracking-wide text-[var(--metal-brass)]">
            AEGISCHURN
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-mono-tabular font-semibold"
            style={{ color: riskColor, border: `1px solid ${riskColor}` }}
          >
            {prediction ? `${prediction.probability.toFixed(1)}%` : '2D FALLBACK'}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div
            className="h-8 w-11 rounded-[6px]"
            style={{ background: 'linear-gradient(135deg, #DFC498 0%, #C8A46E 100%)' }}
          />
          <div>
            <div className="text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
              {isCredit ? 'ANNUAL SPEND' : 'DEPOSIT BALANCE'}
            </div>
            <div className="font-mono-tabular text-xl font-bold text-[var(--ink-primary)]">
              ${Math.round(isCredit ? customer.Total_Trans_Amt : customer.Balance).toLocaleString('en-US')}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[var(--line-subtle)] pt-3 text-xs font-mono-tabular">
          <div>
            <div className="text-[var(--ink-muted)]">{isCredit ? 'CARD TIER' : 'COUNTRY'}</div>
            <div>{isCredit ? customer.Card_Category : customer.Geography}</div>
          </div>
          <div>
            <div className="text-[var(--ink-muted)]">{isCredit ? 'SWIPES' : 'PRODUCTS'}</div>
            <div>{isCredit ? `${customer.Total_Trans_Ct} tx` : `${customer.NumOfProducts} held`}</div>
          </div>
          <div>
            <div className="text-[var(--ink-muted)]">{isCredit ? 'INACTIVE' : 'STATUS'}</div>
            <div>
              {isCredit
                ? `${customer.Months_Inactive_12_mon} mo`
                : customer.IsActiveMember === 1
                  ? 'Active'
                  : 'Inactive'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
