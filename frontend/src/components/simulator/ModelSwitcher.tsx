import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { playMetallicHover, playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import type { ModelId } from '../../types/api';

const MODEL_OPTIONS: { id: ModelId; short: string; badge: string }[] = [
  { id: 'gradient_boosting', short: 'Grad Boost', badge: 'Top AUC' },
  { id: 'random_forest', short: 'Random Forest', badge: 'Bagging' },
  { id: 'svm', short: 'SVM RBF', badge: 'Kernel' },
  { id: 'decision_tree', short: 'Decision Tree', badge: 'Rules' },
  { id: 'knn', short: 'KNN', badge: 'Distance' },
  { id: 'logreg', short: 'LogReg', badge: 'Linear' },
  { id: 'sgd', short: 'SGD Classifier', badge: 'Sec 5 SGD' },
  { id: 'ridge', short: 'Ridge OLS', badge: 'Sec 7 L2' },
];

export function ModelSwitcher() {
  const activeModelId = useChurnStore((s) => s.activeModelId);
  const playableModels = useChurnStore((s) => s.playableModels);
  const prediction = useChurnStore((s) => s.prediction);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setActiveModelId = useChurnStore((s) => s.setActiveModelId);

  const consensus = prediction?.model_consensus ?? [];
  const flagCount = consensus.filter((c) => c.prediction === 1).length;
  const agreementText =
    consensus.length > 0
      ? `${flagCount} of ${consensus.length} models flag churn risk`
      : 'Waiting for 8-model consensus';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow-tag text-[var(--ink-secondary)]">Switch Algorithm</span>
        <span className="rounded-full border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-0.5 text-[11px] font-mono-tabular text-[var(--metal-brass)]">
          {agreementText}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1.5 sm:grid-cols-4">
        {MODEL_OPTIONS.map((opt) => {
          const playable = playableModels.includes(opt.id);
          const selected = activeModelId === opt.id;
          const liveHit = consensus.find((c) => c.model_id === opt.id);

          return (
            <button
              key={opt.id}
              type="button"
              disabled={!playable}
              data-cursor-label="SWITCH MODEL"
              onMouseEnter={() => {
                if (playable) playMetallicHover(sfxEnabled);
              }}
              onClick={() => {
                if (!playable) return;
                playSwitch(sfxEnabled);
                setActiveModelId(opt.id);
              }}
              className={`relative flex min-h-[54px] flex-col justify-center items-start rounded-[6px] px-2.5 py-2 text-left transition-opacity ${
                playable ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="model-switcher-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                />
              )}
              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">
                  {opt.short}
                </span>
                {!playable && <Lock className="h-3 w-3 text-[var(--ink-muted)]" />}
              </div>
              <div className="relative z-10 mt-0.5 flex w-full items-center justify-between text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
                <span>{playable ? opt.badge : 'Local Only'}</span>
                {liveHit && (
                  <span
                    className={
                      liveHit.risk_level === 'high'
                        ? 'text-[var(--risk-high)]'
                        : liveHit.risk_level === 'moderate'
                          ? 'text-[var(--risk-mod)]'
                          : 'text-[var(--risk-low)]'
                    }
                  >
                    {liveHit.probability.toFixed(0)}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
