import { useMemo, useState } from 'react';
import { ArrowUpDown, Award } from 'lucide-react';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import type { BenchmarkModelRecord } from '../../types/api';

type SortKey = 'roc_auc' | 'f1' | 'recall' | 'precision' | 'accuracy' | 'brier_score' | 'inference_time_ms';

const MOBILE_SORT_OPTIONS: [SortKey, string][] = [
  ['roc_auc', 'Test AUC'],
  ['f1', 'F1'],
  ['recall', 'Recall'],
  ['precision', 'Precision'],
  ['accuracy', 'Accuracy'],
  ['brier_score', 'Brier'],
];

export function BenchmarkTable() {
  const metrics = useChurnStore((s) => s.metrics);
  const selectedModelId = useChurnStore((s) => s.selectedBenchmarkModelId);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setSelectedModelId = useChurnStore((s) => s.setSelectedBenchmarkModelId);

  const [useTuned, setUseTuned] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('roc_auc');
  const [asc, setAsc] = useState(false);

  const sortedModels = useMemo(() => {
    if (!metrics) return [];
    const getVal = (m: BenchmarkModelRecord): number => {
      if (sortKey === 'inference_time_ms') return m.inference_time_ms;
      const block = useTuned ? m.test_metrics_tuned : m.test_metrics_default;
      return block[sortKey];
    };
    return [...metrics.models].sort((a, b) => {
      const diff = getVal(a) - getVal(b);
      return asc ? diff : -diff;
    });
  }, [metrics, useTuned, sortKey, asc]);

  if (!metrics) return null;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setAsc(!asc);
    } else {
      setSortKey(key);
      setAsc(key === 'brier_score' || key === 'inference_time_ms');
    }
  };

  return (
    <div className="vault-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line-subtle)] px-4 py-3.5 sm:px-5">
        <div>
          <span className="block text-sm font-semibold text-[var(--ink-primary)] sm:inline">
            Holdout Test Comparison (n = {metrics.dataset.test_rows.toLocaleString('en-US')})
          </span>
          <span className="mt-1 block text-xs text-[var(--ink-secondary)] sm:mt-0 sm:ml-3 sm:inline">
            Inspect any algorithm to view its matrix and top features
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 font-mono-tabular text-xs">
          <button
            type="button"
            onClick={() => {
              playSwitch(sfxEnabled);
              setUseTuned(true);
            }}
            className={`min-h-[38px] rounded px-3 py-1.5 transition-colors ${
              useTuned
                ? 'bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            @Optimal (tau*)
          </button>
          <button
            type="button"
            onClick={() => {
              playSwitch(sfxEnabled);
              setUseTuned(false);
            }}
            className={`min-h-[38px] rounded px-3 py-1.5 transition-colors ${
              !useTuned
                ? 'bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            @0.50 Default
          </button>
        </div>
      </div>

      {/* Mobile & Portrait Tablet Scannable Model Cards (< lg) */}
      <div className="lg:hidden">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--line-subtle)] bg-[var(--bg-plate)]/40 px-4 py-2.5 font-mono-tabular text-xs">
          <span className="mr-1 text-[11px] text-[var(--ink-secondary)]">Sort:</span>
          {MOBILE_SORT_OPTIONS.map(([k, label]) => {
            const active = sortKey === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleSort(k)}
                className={`inline-flex min-h-[36px] min-w-[44px] items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  active
                    ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                    : 'border-[var(--line-subtle)] bg-[var(--bg-void)] text-[var(--ink-secondary)]'
                }`}
              >
                {label}
                {active && <ArrowUpDown className="h-3 w-3" />}
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-[var(--line-subtle)] md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 md:p-3">
          {sortedModels.map((m) => {
            const block = useTuned ? m.test_metrics_tuned : m.test_metrics_default;
            const isChamp = m.model_id === metrics.champion_model_id;
            const selected = m.model_id === selectedModelId;
            return (
              <button
                key={`mob-${m.model_id}`}
                type="button"
                onClick={() => {
                  playSwitch(sfxEnabled);
                  setSelectedModelId(m.model_id);
                }}
                className={`block w-full p-4 text-left transition-colors md:rounded-[var(--radius-control)] md:border md:border-[var(--line-subtle)] ${
                  selected ? 'bg-[var(--brass-glow)]' : 'hover:bg-[var(--bg-plate)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        {m.name}
                      </span>
                      {isChamp && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--metal-brass)] px-2 py-0.5 text-[11px] font-bold text-[#0B0B0C]">
                          <Award className="h-3 w-3" />
                          Winner
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
                      {m.family} · Cutoff {(useTuned ? m.optimal_threshold : 0.5).toFixed(2)}
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <div className="text-base font-bold text-[var(--metal-brass)]">
                      {block.roc_auc.toFixed(4)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">Test AUC</div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">F1</div>
                    <div className="font-semibold text-[var(--ink-primary)]">{block.f1.toFixed(4)}</div>
                  </div>
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">Recall</div>
                    <div className="font-semibold text-[var(--ink-primary)]">{block.recall.toFixed(4)}</div>
                  </div>
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">Precision</div>
                    <div className="font-semibold text-[var(--ink-primary)]">{block.precision.toFixed(4)}</div>
                  </div>
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">Accuracy</div>
                    <div className="font-semibold text-[var(--ink-primary)]">{block.accuracy.toFixed(4)}</div>
                  </div>
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">CV AUC</div>
                    <div className="font-semibold text-[var(--ink-secondary)]">{m.cv_roc_auc_mean.toFixed(4)}</div>
                  </div>
                  <div className="rounded bg-[var(--bg-void)] px-2.5 py-1.5">
                    <div className="text-[11px] text-[var(--ink-muted)]">Brier</div>
                    <div className="font-semibold text-[var(--ink-secondary)]">{block.brier_score.toFixed(4)}</div>
                  </div>
                </div>
              </button>
            );
          })}
          {metrics.models.length > 0 && (() => {
            const dummy = metrics.dummy_baseline;
            const [[tn, fp], [fn, tp]] =
              dummy?.confusion_matrix ?? metrics.models[0].test_metrics_default.confusion_matrix;
            const stays = tn + fp;
            const total = stays + fn + tp || 1;
            const acc = dummy?.accuracy ?? stays / total;
            const auc = dummy?.roc_auc ?? 0.5;
            const rec = dummy?.recall ?? 0;
            const f1 = dummy?.f1 ?? 0;
            return (
              <div className="bg-[var(--bg-void)]/75 p-4 font-mono-tabular text-xs text-[var(--ink-muted)] md:col-span-2 md:rounded-[var(--radius-control)] md:border md:border-[var(--line-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {dummy?.name ?? 'Majority Baseline (Always Stay)'}
                  </span>
                  <span>AUC {auc.toFixed(2)}</span>
                </div>
                <div className="mt-1 text-[11px]">
                  {stays}/{total} non-exits · Acc {(acc * 100).toFixed(2)}% · Recall{' '}
                  <span className="text-[var(--risk-high)]">{(rec * 100).toFixed(1)}%</span> · F1{' '}
                  {f1.toFixed(2)}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-xs font-mono-tabular">
          <thead className="bg-[var(--bg-plate)] text-[11px] uppercase text-[var(--ink-secondary)]">
            <tr>
              <th className="px-4 py-3">Algorithm</th>
              <th className="px-3 py-3">CV AUC</th>
              <th className="px-3 py-3">Cutoff</th>
              {(
                [
                  ['roc_auc', 'Test AUC'],
                  ['f1', 'F1'],
                  ['recall', 'Recall'],
                  ['precision', 'Precision'],
                  ['accuracy', 'Accuracy'],
                  ['brier_score', 'Brier'],
                  ['inference_time_ms', 'Latency'],
                ] as [SortKey, string][]
              ).map(([k, label]) => (
                <th key={k} className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(k)}
                    className="inline-flex min-h-[32px] items-center gap-1 py-1 hover:text-[var(--metal-brass)]"
                  >
                    {label}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line-subtle)]">
            {sortedModels.map((m) => {
              const block = useTuned ? m.test_metrics_tuned : m.test_metrics_default;
              const isChamp = m.model_id === metrics.champion_model_id;
              const selected = m.model_id === selectedModelId;

              return (
                <tr
                  key={m.model_id}
                  onClick={() => {
                    playSwitch(sfxEnabled);
                    setSelectedModelId(m.model_id);
                  }}
                  className={`cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[var(--brass-glow)]'
                      : 'hover:bg-[var(--bg-plate)]'
                  }`}
                >
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                    <div className="flex items-center gap-2">
                      <span>{m.name}</span>
                      {isChamp && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--metal-brass)] px-2 py-0.5 text-[10px] font-bold text-[#0B0B0C]">
                          <Award className="h-3 w-3" />
                          Winner
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-normal text-[var(--ink-secondary)]">
                      {m.family}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-secondary)]">
                    {m.cv_roc_auc_mean.toFixed(4)}
                  </td>
                  <td className="px-3 py-3 text-[var(--metal-brass)]">
                    {(useTuned ? m.optimal_threshold : 0.5).toFixed(2)}
                  </td>
                  <td className="px-3 py-3 font-bold text-[var(--ink-primary)]">
                    {block.roc_auc.toFixed(4)}
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-primary)]">{block.f1.toFixed(4)}</td>
                  <td className="px-3 py-3 text-[var(--ink-primary)]">{block.recall.toFixed(4)}</td>
                  <td className="px-3 py-3 text-[var(--ink-primary)]">
                    {block.precision.toFixed(4)}
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-primary)]">
                    {block.accuracy.toFixed(4)}
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-secondary)]">
                    {block.brier_score.toFixed(4)}
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-secondary)]">
                    {m.inference_time_ms.toFixed(1)} ms
                  </td>
                </tr>
              );
            })}
            {metrics.models.length > 0 && (() => {
              const dummy = metrics.dummy_baseline;
              const [[tn, fp], [fn, tp]] =
                dummy?.confusion_matrix ?? metrics.models[0].test_metrics_default.confusion_matrix;
              const stays = tn + fp;
              const total = stays + fn + tp || 1;
              const acc = dummy?.accuracy ?? stays / total;
              const auc = dummy?.roc_auc ?? 0.5;
              const prec = dummy?.precision ?? 0;
              const rec = dummy?.recall ?? 0;
              const f1 = dummy?.f1 ?? 0;
              return (
                <tr className="bg-[var(--bg-void)]/75 text-[var(--ink-muted)]">
                  <td className="px-4 py-3 font-medium">
                    <div>{dummy?.name ?? 'Majority Baseline (Always Stay)'}</div>
                    <div className="text-[10px]">
                      Dummy Reference ({stays}/{total} non-exits)
                    </div>
                  </td>
                  <td className="px-3 py-3">{auc.toFixed(4)}</td>
                  <td className="px-3 py-3">--</td>
                  <td className="px-3 py-3">{auc.toFixed(4)}</td>
                  <td className="px-3 py-3">{f1.toFixed(4)}</td>
                  <td className="px-3 py-3 text-[var(--risk-high)]">{rec.toFixed(4)}</td>
                  <td className="px-3 py-3">{prec.toFixed(4)}</td>
                  <td className="px-3 py-3">{acc.toFixed(4)}</td>
                  <td className="px-3 py-3">--</td>
                  <td className="px-3 py-3">0.0 ms</td>
                </tr>
              );
            })()}
          </tbody>
        </table>
      </div>
    </div>
  );
}
