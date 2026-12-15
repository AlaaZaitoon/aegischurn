import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { playPopDetent } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';

const EU_PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Raw 10 Inputs',
    summary: 'Drop RowNumber, CustomerId, and Surname before training so models learn only banking signals.',
    stat: '10 Clean Features · 0 Nulls',
  },
  {
    step: '02',
    title: '80/20 Split',
    summary: 'Lock 2,000 unseen accounts aside via stratified splitting before fitting any preprocessor.',
    stat: '8,000 Train · 2,000 Holdout',
  },
  {
    step: '03',
    title: 'Fold Scaling',
    summary: 'Fit StandardScaler on numeric columns and OneHotEncoder inside each CV fold cleanly.',
    stat: 'Zero Holdout Leakage',
  },
  {
    step: '04',
    title: '5-Fold CV Tuning',
    summary: 'GridSearchCV and RandomizedSearchCV tune all 8 models with fold-scoped SMOTE / balancing.',
    stat: '8 Algorithms · 5 Folds Each',
  },
  {
    step: '05',
    title: 'Cutoff Calibration',
    summary: 'Select out-of-fold cutoff tau* maximizing F1 under the 4:1 class imbalance.',
    stat: 'Champion tau* = 0.29',
  },
  {
    step: '06',
    title: 'Holdout Proof',
    summary: 'Benchmark all 8 tuned models against the 79.65% majority baseline on unseen rows.',
    stat: '0.8701 ROC-AUC · 0.0987 Brier',
  },
] as const;

const CREDIT_PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Raw 19 Inputs',
    summary: 'Strip CLIENTNUM and both Naive_Bayes_Classifier leakage columns before splitting.',
    stat: '19 Clean Features · 0 Nulls',
  },
  {
    step: '02',
    title: '80/20 Split',
    summary: 'Hold out 2,026 unseen cardholders via stratified splitting before scaling or resampling.',
    stat: '8,101 Train · 2,026 Holdout',
  },
  {
    step: '03',
    title: '24 Eng. Ratios',
    summary: 'Fold-isolated ticket size, swipe velocity, and revolving ratios raise 5-fold CV AUC to 0.9898.',
    stat: '24 Features · Zero Leakage',
  },
  {
    step: '04',
    title: '5-Fold CV Tuning',
    summary: 'Tune all 8 classifiers with fold-scoped SMOTE / class weights under stratified CV.',
    stat: '8 Algorithms · 5 Folds Each',
  },
  {
    step: '05',
    title: 'Cutoff Calibration',
    summary: 'Calibrate out-of-fold cutoff tau* maximizing F1 against 16.07% card exit.',
    stat: 'Champion tau* = 0.29',
  },
  {
    step: '06',
    title: 'Holdout Proof',
    summary: 'Benchmark all 8 tuned models against the 83.96% majority baseline on 2,026 unseen cards.',
    stat: '0.9920 ROC-AUC · 0.0239 Brier',
  },
] as const;

export function PipelineStepper() {
  const [active, setActive] = useState(0);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const steps = activeDatasetId === 'us_credit' ? CREDIT_PIPELINE_STEPS : EU_PIPELINE_STEPS;
  const current = steps[active];
  const progressPct = ((active + 1) / steps.length) * 100;

  const goTo = (idx: number) => {
    playPopDetent(sfxEnabled);
    setActive(idx);
  };

  return (
    <div className="vault-card glare-hover-surface relative overflow-hidden p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow-tag text-[var(--metal-brass)]">
          Anti-Leakage Training Walkthrough
        </span>
        <span className="rounded-full border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-0.5 text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
          Stage {current.step} of 06
        </span>
      </div>

      {/* Step selector rail */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map((item, idx) => {
          const isCurrent = idx === active;
          const isCompleted = idx < active;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => goTo(idx)}
              className="relative flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-2 text-left text-xs font-mono-tabular transition-colors hover:border-[var(--line-active)]"
            >
              {isCurrent && (
                <motion.span
                  layoutId="pipeline-stepper-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[var(--radius-control)] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                />
              )}
              <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--line-active)] text-[11px] font-bold">
                {isCompleted ? (
                  <Check className="h-3 w-3 text-[var(--risk-low)]" />
                ) : (
                  <span className={isCurrent ? 'text-[var(--metal-brass)]' : 'text-[var(--ink-muted)]'}>
                    {item.step}
                  </span>
                )}
              </span>
              <span
                className={`relative z-10 leading-tight text-[11px] ${
                  isCurrent ? 'font-semibold text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
                }`}
              >
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Animated step progress line */}
      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-[var(--bg-void)]">
        <motion.div
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="h-full bg-[var(--metal-brass)]"
        />
      </div>

      {/* Active stage details */}
      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeDatasetId}-${current.step}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                {current.step} · {current.title}
              </h3>
              <span className="rounded-full bg-[var(--brass-glow)] px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold text-[var(--metal-champagne)]">
                {current.stat}
              </span>
            </div>
            <p className="max-w-3xl text-xs leading-relaxed text-[var(--ink-secondary)]">
              {current.summary}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={active === 0}
            onClick={() => goTo(Math.max(0, active - 1))}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3.5 py-2 text-xs font-mono-tabular text-[var(--ink-primary)] disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => goTo((active + 1) % steps.length)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-[var(--radius-control)] bg-[var(--metal-brass)] px-4 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[var(--metal-champagne)]"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
