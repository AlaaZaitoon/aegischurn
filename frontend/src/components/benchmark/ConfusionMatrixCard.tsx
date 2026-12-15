import { motion } from 'framer-motion';
import { useChurnStore } from '../../stores/useChurnStore';
import { BrassTooltip } from '../motion/BrassTooltip';
import { SpotlightVaultCard } from '../motion/SpotlightVaultCard';
import { TabularCountUp } from '../motion/TabularCountUp';

export function ConfusionMatrixCard() {
  const metrics = useChurnStore((s) => s.metrics);
  const selectedModelId = useChurnStore((s) => s.selectedBenchmarkModelId);

  if (!metrics) return null;
  const model =
    metrics.models.find((m) => m.model_id === selectedModelId) ?? metrics.models[0];

  const [[tn, fp], [fn, tp]] = model.test_metrics_tuned.confusion_matrix;
  const stayTotal = tn + fp || 1;
  const exitTotal = fn + tp || 1;

  const cells = [
    {
      label: 'True Stay (TN)',
      count: tn,
      pct: ((tn / stayTotal) * 100).toFixed(1),
      tone: 'border-[var(--risk-low)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]',
    },
    {
      label: 'False Alarm (FP)',
      count: fp,
      pct: ((fp / stayTotal) * 100).toFixed(1),
      tone: 'border-[var(--risk-mod)] bg-[var(--risk-mod-bg)] text-[var(--risk-mod)]',
    },
    {
      label: 'Missed Exit (FN)',
      count: fn,
      pct: ((fn / exitTotal) * 100).toFixed(1),
      tone: 'border-[var(--risk-high)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]',
    },
    {
      label: 'Caught Exit (TP)',
      count: tp,
      pct: ((tp / exitTotal) * 100).toFixed(1),
      tone: 'border-[var(--risk-low)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]',
    },
  ];

  const maxImp = Math.max(0.05, ...model.feature_importances.map((f) => f.importance));

  return (
    <SpotlightVaultCard className="space-y-6 p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="eyebrow-tag text-[var(--metal-brass)]">
            Inspecting · {model.name} (tau* = {model.optimal_threshold.toFixed(2)})
          </span>
          {model.overfit_gap !== undefined && (
            <BrassTooltip content="Train ROC-AUC minus Holdout Test ROC-AUC (lower gap shows less overfitting).">
              <span
                className={`inline-flex min-h-[36px] items-center rounded-full border px-3 py-1 text-[11px] font-mono-tabular cursor-help ${
                  model.overfit_gap > 0.08
                    ? 'border-[var(--risk-mod)]/60 bg-[var(--risk-mod-bg)] text-[var(--risk-mod)]'
                    : 'border-[var(--line-subtle)] bg-[var(--bg-void)] text-[var(--ink-secondary)]'
                }`}
              >
                Gap {model.overfit_gap >= 0 ? `+${model.overfit_gap.toFixed(4)}` : model.overfit_gap.toFixed(4)}
              </span>
            </BrassTooltip>
          )}
        </div>
        <h3 className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)]">
          Confusion matrix and feature importance
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 font-mono-tabular">
          {cells.map((c) => (
            <div
              key={c.label}
              className={`glare-hover-surface relative min-w-0 overflow-hidden rounded-[var(--radius-control)] border p-3 sm:p-3.5 ${c.tone}`}
            >
              <div className="text-[11px] uppercase leading-snug opacity-90">{c.label}</div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <span className="text-xl leading-none font-bold text-[var(--ink-primary)] sm:text-2xl">
                  <TabularCountUp value={c.count} decimals={0} />
                </span>
                <span className="shrink-0 text-xs font-semibold">{c.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--line-subtle)] pt-4">
        <span className="eyebrow-tag text-[var(--ink-secondary)]">
          Permutation Importance (ROC-AUC Drop)
        </span>
        <div className="mt-3 space-y-2.5">
          {model.feature_importances.slice(0, 6).map((feat) => {
            const width = Math.min(100, (feat.importance / maxImp) * 100);
            return (
              <div key={feat.feature} className="space-y-1">
                <div className="flex justify-between text-xs font-mono-tabular">
                  <span className="text-[var(--ink-primary)]">{feat.feature}</span>
                  <span className="text-[var(--metal-brass)]">
                    {(feat.importance * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-void)]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(2, width)}%` }}
                    transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-[var(--metal-brass)]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SpotlightVaultCard>
  );
}
