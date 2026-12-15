import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { DATASET_UI_META } from '../../config/datasets';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore, type SavedScenario } from '../../stores/useChurnStore';
import {
  isCreditCustomer,
  type AnyCustomerInput,
  type CreditCardCustomerInput,
  type CustomerInput,
  type DatasetId,
} from '../../types/api';
import { BorderGlowCard } from '../motion/BorderGlowCard';
import { BrassTooltip } from '../motion/BrassTooltip';
import { MechanicalCounter } from '../motion/MechanicalCounter';
import { ScrollEdgeFade } from '../motion/ScrollEdgeFade';

interface CompareModalProps {
  items: SavedScenario[] | null;
  onClose: () => void;
  onLoadCustomer: (customer: AnyCustomerInput, datasetId: DatasetId) => void;
}

interface CompareRowSpec<T> {
  key: keyof T;
  label: string;
  format?: (v: unknown) => string;
  numeric?: (v: unknown) => number | null;
  formatDiff?: (spread: number) => string;
}

const EU_COMPARE_ROWS: CompareRowSpec<CustomerInput>[] = [
  { key: 'Geography', label: 'Country' },
  { key: 'Gender', label: 'Gender' },
  {
    key: 'Age',
    label: 'Age',
    format: (v) => `${v} yrs`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} yrs spread`,
  },
  {
    key: 'NumOfProducts',
    label: 'Products',
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} prod spread`,
  },
  { key: 'IsActiveMember', label: 'Active', format: (v) => (v === 1 ? 'Yes' : 'No') },
  { key: 'HasCrCard', label: 'Credit Card', format: (v) => (v === 1 ? 'Yes' : 'No') },
  {
    key: 'Balance',
    label: 'Balance',
    format: (v) => `$${Math.round(Number(v)).toLocaleString('en-US')}`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `$${Math.round(d).toLocaleString('en-US')} spread`,
  },
  {
    key: 'CreditScore',
    label: 'Credit Score',
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} pts spread`,
  },
  {
    key: 'Tenure',
    label: 'Tenure',
    format: (v) => `${v} yrs`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} yrs spread`,
  },
  {
    key: 'EstimatedSalary',
    label: 'Est. Salary',
    format: (v) => `$${Math.round(Number(v)).toLocaleString('en-US')}`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `$${Math.round(d).toLocaleString('en-US')} spread`,
  },
];

const CREDIT_COMPARE_ROWS: CompareRowSpec<CreditCardCustomerInput>[] = [
  { key: 'Card_Category', label: 'Card Tier' },
  {
    key: 'Customer_Age',
    label: 'Age',
    format: (v) => `${v} yrs`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} yrs spread`,
  },
  {
    key: 'Credit_Limit',
    label: 'Credit Limit',
    format: (v) => `$${Math.round(Number(v)).toLocaleString('en-US')}`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `$${Math.round(d).toLocaleString('en-US')} spread`,
  },
  {
    key: 'Total_Trans_Amt',
    label: 'Annual Spend',
    format: (v) => `$${Math.round(Number(v)).toLocaleString('en-US')}`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `$${Math.round(d).toLocaleString('en-US')} spread`,
  },
  {
    key: 'Total_Trans_Ct',
    label: 'Swipes (12m)',
    format: (v) => `${v} tx`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} tx spread`,
  },
  {
    key: 'Total_Revolving_Bal',
    label: 'Revolving Bal',
    format: (v) => `$${Math.round(Number(v)).toLocaleString('en-US')}`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `$${Math.round(d).toLocaleString('en-US')} spread`,
  },
  {
    key: 'Months_Inactive_12_mon',
    label: 'Inactive Mo',
    format: (v) => `${v} mo`,
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} mo spread`,
  },
  {
    key: 'Contacts_Count_12_mon',
    label: 'Contacts',
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} calls spread`,
  },
  {
    key: 'Total_Relationship_Count',
    label: 'Products',
    numeric: (v) => Number(v),
    formatDiff: (d) => `${Math.round(d)} prod spread`,
  },
  {
    key: 'Avg_Utilization_Ratio',
    label: 'Utilization',
    format: (v) => `${(Number(v) * 100).toFixed(1)}%`,
    numeric: (v) => Number(v) * 100,
    formatDiff: (d) => `${d.toFixed(1)}% spread`,
  },
];

export function CompareModal({ items, onClose, onLoadCustomer }: CompareModalProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const setModalOpen = useChurnStore((s) => s.setModalOpen);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);

  const open = Boolean(items && items.length >= 2);

  useEffect(() => {
    setModalOpen(open);
    if (!open) return;

    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      setModalOpen(false);
      prevFocused?.focus?.();
    };
  }, [open, onClose, setModalOpen]);

  if (typeof document === 'undefined') return null;

  const list = open && items ? items : [];
  const firstItem = list[0];
  const isCredit = Boolean(firstItem && isCreditCustomer(firstItem.customer));
  const dsLabel = firstItem ? DATASET_UI_META[firstItem.datasetId].shortLabel : '';

  const minProb = list.length ? Math.min(...list.map((x) => x.prediction.probability)) : 0;
  const maxProb = list.length ? Math.max(...list.map((x) => x.prediction.probability)) : 0;
  const safestId = list.find((x) => x.prediction.probability === minProb)?.id;
  const peakId = list.find((x) => x.prediction.probability === maxProb)?.id;
  const hasSpread = maxProb - minProb >= 0.05;

  const gridColsClass =
    list.length === 2
      ? 'sm:grid-cols-2'
      : list.length === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2 lg:grid-cols-4';

  const matrixRows = isCredit
    ? CREDIT_COMPARE_ROWS.map((spec) => {
        const vals = list.map((item) => (item.customer as CreditCardCustomerInput)[spec.key]);
        const nums = spec.numeric ? vals.map((v) => spec.numeric!(v)).filter((n): n is number => n !== null) : [];
        const spread = nums.length > 1 ? Math.max(...nums) - Math.min(...nums) : null;
        return {
          key: String(spec.key),
          label: spec.label,
          vals,
          fmt: spec.format ?? ((v: unknown) => String(v)),
          diffNote:
            spread !== null && spread > 0 && spec.formatDiff
              ? spec.formatDiff(spread)
              : 'Different values',
        };
      })
    : EU_COMPARE_ROWS.map((spec) => {
        const vals = list.map((item) => (item.customer as CustomerInput)[spec.key]);
        const nums = spec.numeric ? vals.map((v) => spec.numeric!(v)).filter((n): n is number => n !== null) : [];
        const spread = nums.length > 1 ? Math.max(...nums) - Math.min(...nums) : null;
        return {
          key: String(spec.key),
          label: spec.label,
          vals,
          fmt: spec.format ?? ((v: unknown) => String(v)),
          diffNote:
            spread !== null && spread > 0 && spec.formatDiff
              ? spec.formatDiff(spread)
              : 'Different values',
        };
      });

  return createPortal(
    <AnimatePresence>
      {open && list.length >= 2 && (
        <motion.div
          key="compare-modal-backdrop"
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="no-print fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-sm sm:p-5"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-modal-title"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="flex max-h-[90dvh] w-[min(96vw,1120px)] flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--line-active)] bg-[var(--bg-vault)] text-[var(--ink-primary)] shadow-2xl"
          >
            {/* Fixed Modal Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--line-subtle)] px-4 py-3 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <span className="eyebrow-tag text-[11px] text-[var(--metal-brass)]">
                  Side-by-Side Comparison · {list.length} {dsLabel} Accounts
                </span>
                <h3
                  id="compare-modal-title"
                  className="mt-1 font-display text-base leading-snug font-bold line-clamp-2 sm:line-clamp-none sm:text-xl"
                >
                  {list.map((item, idx) => `${String.fromCharCode(65 + idx)}: ${item.label}`).join('  vs  ')}
                </h3>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close comparison modal"
                data-cursor-label="CLOSE"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body with Isolated Wheel & Gradual Blur */}
            <div
              ref={scrollBodyRef}
              data-lenis-prevent
              data-lenis-prevent-wheel
              data-lenis-prevent-touch
              className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3.5 pb-2 sm:px-6 sm:pt-4"
            >
              {/* Summary Risk Grid (2 to 4 Cards) */}
              <div className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${gridColsClass}`}>
                {list.map((item, idx) => {
                  const slot = String.fromCharCode(65 + idx);
                  const isSafest = hasSpread && item.id === safestId;
                  const isPeak = hasSpread && item.id === peakId;
                  const deltaSafe = item.prediction.probability - minProb;
                  const riskColor =
                    item.prediction.risk_level === 'high'
                      ? 'var(--risk-high)'
                      : item.prediction.risk_level === 'moderate'
                        ? 'var(--risk-mod)'
                        : 'var(--risk-low)';

                  return (
                    <BorderGlowCard key={item.id} highlighted={isSafest || isPeak}>
                      <div className="glare-hover-surface relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] bg-[var(--bg-void)] p-3.5 font-mono-tabular">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold whitespace-nowrap text-[var(--ink-muted)]">
                            <span className="sm:hidden">ACCT </span>
                            <span className="hidden sm:inline">ACCOUNT </span>
                            {slot}
                          </span>
                          {isSafest && (
                            <span className="whitespace-nowrap rounded-full border border-[var(--risk-low)] bg-[var(--risk-low-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--risk-low)]">
                              SAFEST
                            </span>
                          )}
                          {isPeak && (
                            <span className="whitespace-nowrap rounded-full border border-[var(--risk-high)] bg-[var(--risk-high-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--risk-high)]">
                              PEAK RISK
                            </span>
                          )}
                        </div>

                        <div className="mt-1 truncate text-xs font-medium text-[var(--ink-secondary)]">
                          {item.label}
                        </div>

                        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1.5">
                          <span className="text-lg font-bold sm:text-2xl" style={{ color: riskColor }}>
                            {item.prediction.probability.toFixed(1)}%
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--metal-brass)] sm:text-xs">
                            <MechanicalCounter
                              value={item.prediction.financial_impact.capital_at_risk_usd}
                              prefix="$"
                            />
                          </span>
                        </div>

                        <div className="mt-1 text-[11px] text-[var(--ink-muted)]">
                          {deltaSafe < 0.05
                            ? 'Lowest churn baseline'
                            : `+${deltaSafe.toFixed(1)} pts vs Acct ${String.fromCharCode(
                                65 + Math.max(0, list.findIndex((x) => x.id === safestId)),
                              )}`}
                        </div>
                      </div>
                    </BorderGlowCard>
                  );
                })}
              </div>

              <div className="mt-3.5 mb-1.5 flex items-center justify-between text-[11px] font-mono-tabular text-[var(--ink-muted)] sm:hidden">
                <span>Attribute Matrix</span>
                <span>Swipe columns &lt;-&gt; · Tap DIFF</span>
              </div>

              {/* Horizontally Scrollable Attribute Matrix with Sticky First Column */}
              <div
                data-lenis-prevent
                className="mt-1 sm:mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line-subtle)]"
              >
                <table className="w-full min-w-[360px] sm:min-w-[540px] text-left text-xs font-mono-tabular">
                  <thead className="sticky top-0 z-20 bg-[#1A1A1D] text-[11px] uppercase text-[var(--ink-secondary)]">
                    <tr>
                      <th className="sticky left-0 z-30 w-[114px] min-w-[114px] max-w-[114px] sm:w-auto sm:min-w-[156px] sm:max-w-none bg-[#1A1A1D] px-2.5 sm:px-3 py-2.5 shadow-[2px_0_8px_rgba(0,0,0,0.45)]">
                        Attribute
                      </th>
                      {list.map((item, idx) => (
                        <th key={item.id} className="whitespace-nowrap px-2.5 sm:px-3 py-2.5">
                          Acct {String.fromCharCode(65 + idx)}
                        </th>
                      ))}
                      <th className="px-2.5 sm:px-3 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-subtle)]">
                    {matrixRows.map((row, rowIdx) => {
                      const formatted = row.vals.map((v) => row.fmt(v));
                      const differed = new Set(row.vals).size > 1;
                      const stickyBg = differed ? 'bg-[#1b1813]' : 'bg-[#101012]';

                      return (
                        <motion.tr
                          key={row.key}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: Math.min(0.24, rowIdx * 0.022),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={differed ? 'bg-[var(--brass-glow)]' : 'bg-[var(--bg-void)]'}
                        >
                          <td
                            className={`sticky left-0 z-10 w-[114px] min-w-[114px] max-w-[114px] sm:w-auto sm:max-w-none truncate sm:whitespace-nowrap px-2.5 sm:px-3 py-2.5 text-[var(--ink-secondary)] shadow-[2px_0_8px_rgba(0,0,0,0.35)] ${stickyBg}`}
                            title={row.label}
                          >
                            {row.label}
                          </td>
                          {formatted.map((cellText, colIdx) => (
                            <td
                              key={`${row.key}-${colIdx}`}
                              className="whitespace-nowrap px-2.5 sm:px-3 py-2.5 font-semibold text-[var(--ink-primary)]"
                            >
                              {cellText}
                            </td>
                          ))}
                          <td className="px-2.5 sm:px-3 py-2 text-right">
                            {differed ? (
                              <BrassTooltip content={row.diffNote}>
                                <span className="inline-flex min-h-[28px] cursor-help items-center rounded bg-[var(--metal-brass)] px-2 py-0.5 text-[11px] font-bold text-[#0B0B0C]">
                                  DIFF
                                </span>
                              </BrassTooltip>
                            ) : (
                              <span className="text-[11px] text-[var(--ink-muted)]">Same</span>
                            )}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ScrollEdgeFade scrollRef={scrollBodyRef} />
            </div>

            {/* Fixed Bottom Quick-Load Actions */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--line-subtle)] bg-[var(--bg-plate)]/35 px-4 py-2.5 sm:px-6 sm:py-3">
              <span className="hidden text-[11px] font-mono-tabular text-[var(--ink-muted)] sm:inline">
                Jump directly into 3D Analyzer:
              </span>
              <div
                className={`grid w-full gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2 ${
                  list.length === 2
                    ? 'grid-cols-2'
                    : list.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-4'
                }`}
              >
                {list.map((item, idx) => {
                  const slot = String.fromCharCode(65 + idx);
                  const isPrimary = idx === list.length - 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-cursor-label={`LOAD ${slot}`}
                      onClick={() => {
                        playSwitch(sfxEnabled);
                        onLoadCustomer(item.customer, item.datasetId);
                        onClose();
                      }}
                      className={`inline-flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-[var(--radius-control)] px-2 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
                        isPrimary
                          ? 'bg-[var(--metal-brass)] font-semibold text-[#0B0B0C] hover:bg-[var(--metal-champagne)]'
                          : 'border border-[var(--line-subtle)] bg-[var(--bg-plate)] text-[var(--ink-primary)] hover:border-[var(--metal-brass)]'
                      }`}
                    >
                      <span className="sm:hidden">Load {slot}</span>
                      <span className="hidden sm:inline">Load Acct {slot}</span>
                      <ArrowRight className="h-3 w-3 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
