import { useState } from 'react';
import { playPopDetent, playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import { SpotlightVaultCard } from '../motion/SpotlightVaultCard';
import { TabularCountUp } from '../motion/TabularCountUp';

type LabTab = 'ablation' | 'scaling' | 'grid';

const SCALER_LABELS: Record<'none' | 'minmax' | 'standard', string> = {
  none: 'Unscaled Raw',
  minmax: 'MinMaxScaler',
  standard: 'StandardScaler',
};

const GRID_MODEL_LABELS: Record<string, string> = {
  logreg: 'LogReg',
  sgd: 'SGD',
  ridge: 'Ridge OLS',
  decision_tree: 'Decision Tree',
  knn: 'KNN',
};

function formatParamSummary(params: Record<string, string | number | boolean | null>): string {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${v === null ? 'None' : String(v)}`)
    .join(', ');
}

export function AblationBanner() {
  const metrics = useChurnStore((s) => s.metrics);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const [tab, setTab] = useState<LabTab>('ablation');
  const [gridModel, setGridModel] = useState<string>('sgd');

  if (!metrics) return null;

  const {
    ablation,
    imbalance_comparison,
    dummy_baseline,
    scaling_ablation = [],
    grid_search_rankings = {},
  } = metrics;

  const logregGain = imbalance_comparison.find((r) => r.model_id === 'logreg');
  const sgdGain = imbalance_comparison.find((r) => r.model_id === 'sgd');
  const treeGain = imbalance_comparison.find((r) => r.model_id === 'decision_tree');
  const gridKeys = Object.keys(grid_search_rankings);
  const activeGridKey = grid_search_rankings[gridModel] ? gridModel : gridKeys[0] ?? 'sgd';
  const activeGridRows = grid_search_rankings[activeGridKey] ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-1 gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 font-mono-tabular text-xs sm:inline-flex sm:w-auto sm:flex-wrap">
          {(
            [
              ['ablation', 'Feature & Imbalance (Sec 3/5)'],
              ['scaling', 'MinMax vs Standard (Sec 6)'],
              ['grid', 'GridSearchCV Ranks (Sec 7)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                playSwitch(sfxEnabled);
                setTab(id);
              }}
              className={`min-h-[38px] rounded px-3 py-2 text-left transition-colors sm:text-center ${
                tab === id
                  ? 'bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {dummy_baseline && (
          <div className="flex w-full flex-col gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3.5 py-2.5 font-mono-tabular text-xs lg:w-auto lg:flex-row lg:items-center lg:gap-2.5 lg:rounded-full lg:px-3.5 lg:py-1.5 lg:text-[11px]">
            <span className="text-[var(--ink-secondary)]">Dummy Majority Baseline</span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="font-semibold text-[var(--ink-primary)]">
                Acc {(dummy_baseline.accuracy * 100).toFixed(1)}%
              </span>
              <span className="text-[#EB685C]">
                Recall {(dummy_baseline.recall * 100).toFixed(1)}% · F1 {(dummy_baseline.f1 * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {tab === 'ablation' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <SpotlightVaultCard className="glare-hover-surface p-5">
            <span className="eyebrow-tag text-[var(--metal-brass)]">
              Feature Engineering Ablation (5-Fold CV)
            </span>
            <div className="mt-3 grid grid-cols-2 gap-3 font-mono-tabular">
              <div
                className={`rounded-[var(--radius-control)] border p-3 ${
                  ablation.feature_set_selected.startsWith('raw')
                    ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)]'
                    : 'border-[var(--line-subtle)] bg-[var(--bg-void)]'
                }`}
              >
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  {metrics.dataset.dataset_id === 'us_credit' ? 'Raw 19 Columns' : 'Raw 10 Columns'}
                </div>
                <div className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
                  <TabularCountUp value={ablation.raw_10_best_cv_auc} decimals={4} suffix=" AUC" />
                </div>
              </div>

              <div
                className={`rounded-[var(--radius-control)] border p-3 ${
                  ablation.feature_set_selected.startsWith('engineered')
                    ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)]'
                    : 'border-[var(--line-subtle)] bg-[var(--bg-void)]'
                }`}
              >
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  {metrics.dataset.dataset_id === 'us_credit' ? '+5 Credit Ratios' : '+5 Domain Ratios'}
                </div>
                <div className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
                  <TabularCountUp
                    value={ablation.engineered_15_best_cv_auc}
                    decimals={4}
                    suffix=" AUC"
                  />
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
              Selected:{' '}
              <strong className="font-mono-tabular text-[var(--ink-primary)]">
                {ablation.feature_set_selected}
              </strong>{' '}
              {ablation.engineered_15_best_cv_auc > ablation.raw_10_best_cv_auc
                ? '(domain ratios improved 5-fold CV AUC).'
                : '(extra ratios add no CV AUC gain).'}
            </p>
          </SpotlightVaultCard>

          <SpotlightVaultCard className="glare-hover-surface p-5">
            <span className="eyebrow-tag text-[var(--metal-brass)]">
              Class Imbalance Recall Gain (@0.50 Cutoff)
            </span>
            <div className="mt-3 grid grid-cols-1 gap-3 font-mono-tabular sm:grid-cols-3">
              {[
                { label: 'Logistic Regression', row: logregGain },
                { label: 'SGD Classifier', row: sgdGain },
                { label: 'Decision Tree', row: treeGain },
              ].map(
                ({ label, row }) =>
                  row && (
                    <div
                      key={row.model_id}
                      className="rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-3"
                    >
                      <div className="text-[11px] text-[var(--ink-secondary)]">{label}</div>
                      <div className="mt-1 flex items-baseline gap-1.5 text-base font-bold">
                        <span className="text-[var(--ink-muted)]">
                          {(row.unbalanced_recall * 100).toFixed(1)}%
                        </span>
                        <span className="text-[var(--metal-brass)]">-&gt;</span>
                        <span className="text-[var(--risk-low)]">
                          {(row.balanced_recall * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ),
              )}
            </div>
            <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
              Balanced weights and SMOTE fit inside training folds only.
            </p>
          </SpotlightVaultCard>
        </div>
      )}

      {tab === 'scaling' && (
        <SpotlightVaultCard className="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="eyebrow-tag text-[var(--metal-brass)]">
                Course Section 6 Experiment · Feature Scaling Sensitivity
              </span>
              <h3 className="mt-1 font-display text-base font-bold text-[var(--ink-primary)]">
                Unscaled Raw Inputs vs MinMaxScaler vs StandardScaler
              </h3>
            </div>
            <span className="text-xs text-[var(--ink-secondary)]">
              100 max_iter test on gradients + k=5 Euclidean neighbors
            </span>
          </div>

          {/* Mobile Scaling Comparison Cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {scaling_ablation.map((row) => (
              <div
                key={`mob-${row.model_id}-${row.scaler}`}
                className="rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-3 font-mono-tabular text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">{row.model_name}</span>
                  <span className="rounded-full border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-0.5 text-[11px] text-[var(--metal-brass)]">
                    {SCALER_LABELS[row.scaler]}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--line-subtle)] pt-2">
                  <div>
                    <span className="text-[11px] text-[var(--ink-muted)]">CV AUC: </span>
                    <span className="font-bold text-[var(--ink-primary)]">
                      {row.cv_roc_auc.toFixed(4)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[var(--ink-muted)]">F1: </span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {row.test_f1.toFixed(4)}
                    </span>
                  </div>
                </div>
                <div
                  className={`mt-1.5 text-[11px] ${
                    row.scaler === 'none' || !row.converged
                      ? 'text-[var(--risk-mod)]'
                      : 'text-[var(--risk-low)]'
                  }`}
                >
                  {row.note}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs font-mono-tabular">
              <thead className="bg-[var(--bg-plate)] text-[11px] uppercase text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-3 py-2.5">Model</th>
                  <th className="px-3 py-2.5">Preprocessor</th>
                  <th className="px-3 py-2.5">5-Fold CV AUC</th>
                  <th className="px-3 py-2.5">Holdout F1</th>
                  <th className="px-3 py-2.5">Solver Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)]">
                {scaling_ablation.map((row) => (
                  <tr key={`${row.model_id}-${row.scaler}`}>
                    <td className="px-3 py-2 text-[var(--ink-primary)]">{row.model_name}</td>
                    <td className="px-3 py-2 text-[var(--metal-brass)]">
                      {SCALER_LABELS[row.scaler]}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[var(--ink-primary)]">
                      {row.cv_roc_auc.toFixed(4)}
                    </td>
                    <td className="px-3 py-2">{row.test_f1.toFixed(4)}</td>
                    <td
                      className={`px-3 py-2 ${
                        row.scaler === 'none' || !row.converged
                          ? 'text-[var(--risk-mod)]'
                          : 'text-[var(--risk-low)]'
                      }`}
                    >
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightVaultCard>
      )}

      {tab === 'grid' && (
        <SpotlightVaultCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="eyebrow-tag text-[var(--metal-brass)]">
                Course Section 7 · Exhaustive 5-Fold GridSearchCV Combinations
              </span>
              <h3 className="mt-1 font-display text-base font-bold text-[var(--ink-primary)]">
                Ranked Hyperparameter Combinations (Mean CV ROC-AUC)
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5 font-mono-tabular text-xs">
              {gridKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    playPopDetent(sfxEnabled);
                    setGridModel(k);
                  }}
                  className={`min-h-[38px] rounded-full border px-3 py-1.5 transition-colors ${
                    activeGridKey === k
                      ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                      : 'border-[var(--line-subtle)] bg-[var(--bg-void)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {GRID_MODEL_LABELS[k] ?? k}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile GridSearch Cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {activeGridRows.map((entry, idx) => (
              <div
                key={`mob-${activeGridKey}-${idx}`}
                className={`rounded-[var(--radius-control)] border p-3 font-mono-tabular text-xs ${
                  idx === 0
                    ? 'border-[var(--metal-brass)]/60 bg-[var(--bg-plate)]/50'
                    : 'border-[var(--line-subtle)] bg-[var(--bg-void)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--metal-brass)]">Rank #{entry.rank}</span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-[var(--risk-low)]">
                      {entry.mean_cv_auc.toFixed(4)}
                    </span>
                    <span className="text-[11px] text-[var(--ink-secondary)]">
                      +/- {entry.std_cv_auc.toFixed(4)}
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 break-all text-[11px] leading-relaxed text-[var(--ink-primary)]">
                  {formatParamSummary(entry.params)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs font-mono-tabular">
              <thead className="bg-[var(--bg-plate)] text-[11px] uppercase text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-3 py-2.5">Rank</th>
                  <th className="px-3 py-2.5">Hyperparameter Combination</th>
                  <th className="px-3 py-2.5">Mean CV AUC</th>
                  <th className="px-3 py-2.5">Fold Std</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)]">
                {activeGridRows.map((entry, idx) => (
                  <tr
                    key={`${activeGridKey}-${idx}`}
                    className={idx === 0 ? 'bg-[var(--bg-plate)]/50' : ''}
                  >
                    <td className="px-3 py-2 font-bold text-[var(--metal-brass)]">#{entry.rank}</td>
                    <td className="px-3 py-2 text-[var(--ink-primary)]">
                      {formatParamSummary(entry.params)}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[var(--risk-low)]">
                      {entry.mean_cv_auc.toFixed(4)}
                    </td>
                    <td className="px-3 py-2 text-[var(--ink-secondary)]">
                      +/- {entry.std_cv_auc.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightVaultCard>
      )}
    </div>
  );
}
