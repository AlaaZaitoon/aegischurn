import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { playScanPing } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import { AnimatedContent } from '../motion/AnimatedContent';
import { BorderGlowCard } from '../motion/BorderGlowCard';
import { SpotlightVaultCard } from '../motion/SpotlightVaultCard';
import { StarBorder } from '../motion/StarBorder';

export function WhatIfPanel() {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const prediction = useChurnStore((s) => s.prediction);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const updateCustomer = useChurnStore((s) => s.updateCustomer);

  const baselineNote =
    activeDatasetId === 'us_credit'
      ? 'Vs. retained baseline (Blue tier, 72 swipes, 0 inactive mo, $1,500 rev bal).'
      : 'Vs. retained baseline (France, age 32, 2 products, active).';

  const factors = prediction?.factor_impacts ?? [];
  const actions = prediction?.what_if_actions ?? [];
  const fin = prediction?.financial_impact;
  const maxImpact = Math.max(15, ...factors.map((f) => Math.abs(f.impact_pct)));

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-12">
      {/* Counterfactual Risk Drivers + Live Retention ROI */}
      <AnimatedContent delay={0.04} className="lg:col-span-5">
        <SpotlightVaultCard className="flex h-full flex-col justify-between p-5 sm:p-6">
          <div>
            <span className="eyebrow-tag text-[var(--metal-brass)]">What Drives This Score</span>
            <h3 className="mt-1.5 font-display text-lg font-bold text-[var(--ink-primary)]">
              Factor impact breakdown
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {baselineNote}
            </p>

            <div className="mt-4 space-y-3">
              {factors.length === 0 ? (
                <p className="rounded-[var(--radius-control)] bg-[var(--bg-void)] p-3 text-xs text-[var(--ink-secondary)]">
                  Account attributes match the retained customer baseline.
                </p>
              ) : (
                factors.slice(0, 6).map((item) => {
                  const increasesRisk = item.impact_pct > 0;
                  const widthPct = Math.min(100, (Math.abs(item.impact_pct) / maxImpact) * 100);
                  return (
                    <div key={item.feature} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--ink-primary)]">{item.label}</span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            increasesRisk ? 'text-[var(--risk-high)]' : 'text-[var(--risk-low)]'
                          }`}
                        >
                          {increasesRisk ? `+${item.impact_pct.toFixed(1)}%` : `${item.impact_pct.toFixed(1)}%`}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-void)]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(4, widthPct)}%` }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: increasesRisk ? 'var(--risk-high)' : 'var(--risk-low)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[var(--line-subtle)] pt-4 font-mono-tabular">
            <div className="min-w-0 rounded-[var(--radius-control)] bg-[var(--bg-void)] p-2.5">
              <div className="text-[11px] text-[var(--ink-muted)]">INCENTIVE</div>
              <div className="mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                {fin ? `$${Math.round(fin.recommended_incentive_cost_usd).toLocaleString('en-US')}` : '--'}
              </div>
            </div>
            <div className="min-w-0 rounded-[var(--radius-control)] bg-[var(--bg-void)] p-2.5">
              <div className="text-[11px] text-[var(--ink-muted)]">EST. SAVED</div>
              <div className="mt-0.5 text-sm font-bold text-[var(--risk-low)]">
                {fin ? `$${Math.round(fin.expected_saved_capital_usd).toLocaleString('en-US')}` : '--'}
              </div>
            </div>
            <div className="min-w-0 rounded-[var(--radius-control)] bg-[var(--bg-void)] p-2.5">
              <div className="text-[11px] text-[var(--ink-muted)]">NET ROI</div>
              <div className="mt-0.5 text-sm font-bold text-[var(--metal-brass)]">
                {fin && fin.net_roi_multiple > 0 ? `${fin.net_roi_multiple.toFixed(1)}x` : '--'}
              </div>
            </div>
          </div>
        </SpotlightVaultCard>
      </AnimatedContent>

      {/* Live What-If Retention Interventions */}
      <AnimatedContent delay={0.1} className="lg:col-span-7">
        <SpotlightVaultCard className="flex h-full flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="eyebrow-tag text-[var(--metal-brass)]">What-If Retention Plan</span>
                <h3 className="mt-1.5 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Ways to lower exit risk
                </h3>
              </div>
              {actions.length === 0 && prediction && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--risk-low)] bg-[var(--risk-low-bg)] px-3 py-1 text-xs font-mono-tabular text-[var(--risk-low)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Lowest-risk setup
                </span>
              )}
            </div>

            {actions.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {actions.map((act, idx) => (
                  <BorderGlowCard key={act.action_id} highlighted={idx === 0}>
                    <div className="glare-hover-surface relative flex h-full flex-col justify-between overflow-hidden p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                            {act.title}
                          </span>
                          <span className="shrink-0 rounded-full bg-[var(--risk-low-bg)] px-2 py-0.5 text-xs font-mono-tabular font-semibold text-[var(--risk-low)]">
                            {act.delta_pct.toFixed(1)}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {act.description}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line-subtle)] pt-3">
                        <span className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
                          New risk:{' '}
                          <strong className="text-[var(--ink-primary)]">
                            {act.new_probability.toFixed(1)}%
                          </strong>
                        </span>
                        <StarBorder>
                          <button
                            type="button"
                            data-cursor-label="APPLY FIX"
                            data-cursor-sound="primary"
                            onClick={() => {
                              playScanPing(sfxEnabled, false);
                              updateCustomer(act.changes);
                            }}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] bg-[var(--metal-brass)] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[var(--metal-champagne)]"
                          >
                            Apply change
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </StarBorder>
                      </div>
                    </div>
                  </BorderGlowCard>
                ))}
              </div>
            ) : (
              prediction && (
                <div className="mt-4 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-4 text-xs text-[var(--ink-secondary)]">
                  No intervention required ($0 budget). Profile aligns with the lowest-churn benchmark group.
                </div>
              )
            )}
          </div>
        </SpotlightVaultCard>
      </AnimatedContent>
    </div>
  );
}
