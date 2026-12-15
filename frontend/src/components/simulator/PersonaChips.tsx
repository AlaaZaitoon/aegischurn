import { CREDIT_PERSONAS, EU_PERSONAS } from '../../config/datasets';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import { isCreditCustomer } from '../../types/api';
import { MagneticAction } from '../motion/MagneticAction';

export function PersonaChips() {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const customer = useChurnStore((s) => s.customer);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setCustomerProfile = useChurnStore((s) => s.setCustomerProfile);

  const personas = activeDatasetId === 'us_credit' ? CREDIT_PERSONAS : EU_PERSONAS;

  return (
    <div className="flex flex-wrap gap-2">
      {personas.map((persona) => {
        const active =
          isCreditCustomer(customer) && isCreditCustomer(persona.customer)
            ? persona.customer.Card_Category === customer.Card_Category &&
              persona.customer.Customer_Age === customer.Customer_Age &&
              persona.customer.Total_Trans_Ct === customer.Total_Trans_Ct &&
              persona.customer.Total_Revolving_Bal === customer.Total_Revolving_Bal
            : !isCreditCustomer(customer) &&
              !isCreditCustomer(persona.customer) &&
              persona.customer.Geography === customer.Geography &&
              persona.customer.Age === customer.Age &&
              persona.customer.NumOfProducts === customer.NumOfProducts &&
              persona.customer.IsActiveMember === customer.IsActiveMember &&
              Math.abs(persona.customer.Balance - customer.Balance) < 1;

        return (
          <MagneticAction key={persona.id}>
            <button
              type="button"
              onClick={() => {
                playSwitch(sfxEnabled);
                setCustomerProfile({ ...persona.customer }, true, {
                  sourceId: persona.sourceId,
                  actualExited: persona.actualExited,
                });
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-mono-tabular transition-colors ${
                active
                  ? 'border-[var(--metal-brass)] bg-[var(--brass-glow)] text-[var(--ink-primary)]'
                  : 'border-[var(--line-subtle)] bg-[var(--bg-vault)] text-[var(--ink-secondary)] hover:border-[var(--line-active)] hover:text-[var(--ink-primary)]'
              }`}
              title={persona.tag}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  persona.actualExited === 1 ? 'bg-[var(--risk-high)]' : 'bg-[var(--risk-low)]'
                }`}
              />
              {persona.label}
            </button>
          </MagneticAction>
        );
      })}
    </div>
  );
}
