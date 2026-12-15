import { motion } from 'framer-motion';
import type { SegmentStatItem } from '../../types/api';

interface CreditTierVisualizerProps {
  segments: SegmentStatItem[];
  activeKey: string;
  onSelectTier: (key: string) => void;
}

const TIER_TONES: Record<string, string> = {
  Blue: '#C8A46E',
  Silver: '#3E9B6C',
  Gold: '#D4943A',
  Platinum: '#D94E41',
};

export function CreditTierVisualizer({
  segments,
  activeKey,
  onSelectTier,
}: CreditTierVisualizerProps) {
  const active = segments.find((s) => s.key === activeKey) ?? segments[0];
  const maxRate = Math.max(0.4, ...segments.map((s) => Math.max(s.churn_rate, s.inactive_churn_rate)));

  return (
    <div className="vault-card relative overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-4">
        <div>
          <span className="eyebrow-tag text-[var(--metal-brass)]">
            BankChurners.csv · 10,127 Cardholders
          </span>
          <h3 className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)]">
            Tier Exit Rate vs. Inactive Surge (3+ mo)
          </h3>
        </div>
        {active && (
          <span className="rounded-full border border-[var(--metal-brass)]/50 bg-[var(--bg-void)] px-2.5 py-0.5 text-[11px] font-mono-tabular text-[var(--metal-champagne)]">
            Focus: {active.label} ({(active.churn_rate * 100).toFixed(1)}%)
          </span>
        )}
      </div>

      {/* Grouped Horizontal SVG-Styled Bars per Tier */}
      <div className="mt-5 space-y-4">
        {segments.map((seg) => {
          const isSelected = seg.key === active?.key;
          const color = TIER_TONES[seg.key] ?? '#C8A46E';
          const baseW = Math.min(100, (seg.churn_rate / maxRate) * 100);
          const inactW = Math.min(100, (seg.inactive_churn_rate / maxRate) * 100);
          return (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectTier(seg.key)}
              className={`w-full rounded-[var(--radius-control)] border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-[var(--metal-brass)]/70 bg-[var(--bg-plate)]'
                  : 'border-[var(--line-subtle)] bg-[var(--bg-void)]/75 hover:border-[var(--line-active)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className="font-semibold text-[var(--ink-primary)]">
                  {seg.label} Tier{' '}
                  <span className="text-[var(--ink-muted)]">
                    (n={seg.count.toLocaleString('en-US')})
                  </span>
                </span>
                <span className="text-[var(--ink-secondary)]">
                  Avg Limit ${Math.round(seg.mean_credit_limit ?? 0).toLocaleString('en-US')} ·{' '}
                  {(seg.mean_trans_ct ?? 0).toFixed(0)} swipes
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] font-mono-tabular">
                  <span className="w-20 shrink-0 text-[var(--ink-muted)]">Overall</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-void)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, baseW)}%` }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  </div>
                  <span className="w-12 text-right font-semibold text-[var(--ink-primary)]">
                    {(seg.churn_rate * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] font-mono-tabular">
                  <span className="w-20 shrink-0 text-[var(--ink-muted)]">3+ mo idle</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-void)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, inactW)}%` }}
                      transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-[var(--risk-high)]/85"
                    />
                  </div>
                  <span className="w-12 text-right font-semibold text-[var(--risk-high)]">
                    {(seg.inactive_churn_rate * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--line-subtle)] pt-3 font-mono-tabular text-[11px]">
          <div className="min-w-0 rounded bg-[var(--bg-void)] p-2.5">
            <div className="text-[var(--ink-muted)]">ACTIVE &lt;=1M</div>
            <div className="mt-0.5 text-sm font-bold text-[var(--risk-low)]">
              {(active.active_churn_rate * 100).toFixed(1)}% exit
            </div>
          </div>
          <div className="min-w-0 rounded bg-[var(--bg-void)] p-2.5">
            <div className="text-[var(--ink-muted)]">IDLE 3+M</div>
            <div className="mt-0.5 text-sm font-bold text-[var(--risk-high)]">
              {(active.inactive_churn_rate * 100).toFixed(1)}% exit
            </div>
          </div>
          <div className="min-w-0 rounded bg-[var(--bg-void)] p-2.5">
            <div className="text-[var(--ink-muted)]">
              <span className="sm:hidden">AVG UTIL</span>
              <span className="hidden sm:inline">AVG UTILIZATION</span>
            </div>
            <div className="mt-0.5 text-sm font-bold text-[var(--metal-brass)]">
              {((active.mean_utilization ?? 0) * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
