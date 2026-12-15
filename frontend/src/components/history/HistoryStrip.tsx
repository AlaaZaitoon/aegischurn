import { useMemo, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CheckSquare, GitCompare, RotateCcw, Trash2 } from 'lucide-react';
import { DATASET_UI_META } from '../../config/datasets';
import { DEFAULT_SAVED_SCENARIOS } from '../../config/defaultScenarios';
import { playModalOpen, playSwitch } from '../../lib/sfx';
import { useChurnStore, type SavedScenario } from '../../stores/useChurnStore';
import type { AnyCustomerInput, DatasetId } from '../../types/api';
import { AnimatedContent } from '../motion/AnimatedContent';
import { BorderGlowCard } from '../motion/BorderGlowCard';
import { EditorialEyebrow } from '../motion/EditorialEyebrow';
import { TiltedCard } from '../motion/TiltedCard';
import { CompareModal } from './CompareModal';

gsap.registerPlugin(ScrollTrigger);

interface HistoryStripProps {
  onJumpTo: (selector: string) => void;
}

type HistoryDatasetFilter = 'all' | DatasetId;
const MAX_COMPARE = 4;

export function HistoryStrip({ onJumpTo }: HistoryStripProps) {
  const savedScenarios = useChurnStore((s) => s.savedScenarios);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setActiveDatasetId = useChurnStore((s) => s.setActiveDatasetId);
  const setCustomerProfile = useChurnStore((s) => s.setCustomerProfile);
  const deleteSavedScenario = useChurnStore((s) => s.deleteSavedScenario);
  const clearSavedScenarios = useChurnStore((s) => s.clearSavedScenarios);
  const restoreDefaultScenarios = useChurnStore((s) => s.restoreDefaultScenarios);

  const [datasetFilter, setDatasetFilter] = useState<HistoryDatasetFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<SavedScenario[] | null>(null);

  const euCount = useMemo(
    () => savedScenarios.filter((s) => s.datasetId === 'eu_retail').length,
    [savedScenarios],
  );
  const usCount = useMemo(
    () => savedScenarios.filter((s) => s.datasetId === 'us_credit').length,
    [savedScenarios],
  );
  const visibleScenarios = useMemo(() => {
    if (datasetFilter === 'all') return savedScenarios;
    return savedScenarios.filter((s) => s.datasetId === datasetFilter);
  }, [datasetFilter, savedScenarios]);

  const targetQuickDataset: DatasetId =
    datasetFilter === 'all' ? activeDatasetId : datasetFilter;
  const quickSelectableIds = useMemo(
    () =>
      savedScenarios
        .filter((s) => s.datasetId === targetQuickDataset)
        .slice(0, MAX_COMPARE)
        .map((s) => s.id),
    [savedScenarios, targetQuickDataset],
  );

  const defaultsIntact = useMemo(() => {
    if (savedScenarios.length !== DEFAULT_SAVED_SCENARIOS.length) return false;
    const savedIds = new Set(savedScenarios.map((s) => s.id));
    return DEFAULT_SAVED_SCENARIOS.every((d) => savedIds.has(d.id));
  }, [savedScenarios]);

  const toggleSelect = (id: string) => {
    const clicked = savedScenarios.find((s) => s.id === id);
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        setCompareNotice(null);
        return prev.filter((x) => x !== id);
      }
      const existing = prev.map((pid) => savedScenarios.find((s) => s.id === pid)).filter(Boolean);
      if (clicked && existing.some((s) => s && s.datasetId !== clicked.datasetId)) {
        setCompareNotice(
          'Switched selection: side-by-side comparison requires accounts from the same dataset.',
        );
        return [id];
      }
      setCompareNotice(null);
      if (prev.length >= MAX_COMPARE) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleOpenCompare = () => {
    if (selectedIds.length < 2) return;
    const picked = selectedIds
      .map((id) => savedScenarios.find((s) => s.id === id))
      .filter((s): s is SavedScenario => Boolean(s));
    if (picked.length < 2) return;
    const firstDs = picked[0].datasetId;
    if (picked.every((item) => item.datasetId === firstDs)) {
      playModalOpen(sfxEnabled);
      setCompareItems(picked);
    }
  };

  const handleSelectFour = () => {
    if (quickSelectableIds.length < 2) return;
    playSwitch(sfxEnabled);
    setCompareNotice(null);
    setSelectedIds(quickSelectableIds);
  };

  const loadScenario = (cust: AnyCustomerInput, datasetId: DatasetId) => {
    if (datasetId !== activeDatasetId) {
      setActiveDatasetId(datasetId);
    }
    setCustomerProfile({ ...cust }, true);
    onJumpTo('#simulator');
  };

  return (
    <section id="history" className="relative z-20 mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <EditorialEyebrow>Part 06 · Saved Scenarios</EditorialEyebrow>
          <h2 className="mt-2 font-display text-2xl font-bold text-[var(--ink-primary)]">
            Saved account checks ({savedScenarios.length}/12)
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Pre-loaded with 8 real holdout presets across both datasets. Pick 2 to 4 from the same dataset to compare side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter saved scenarios by dataset"
            className="inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] p-1 font-mono-tabular text-xs"
          >
            {(
              [
                ['all', `All (${savedScenarios.length})`],
                ['eu_retail', `EU Bank (${euCount})`],
                ['us_credit', `US Credit (${usCount})`],
              ] as const
            ).map(([id, text]) => {
              const selected = datasetFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playSwitch(sfxEnabled);
                    setDatasetFilter(id);
                  }}
                  className={`min-h-[36px] rounded-[6px] px-3 py-1.5 transition-colors ${
                    selected
                      ? 'border border-[var(--metal-brass)] bg-[var(--bg-plate)] text-[var(--metal-brass)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {text}
                </button>
              );
            })}
          </div>

          {quickSelectableIds.length >= 2 && (
            <button
              type="button"
              onClick={handleSelectFour}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3.5 py-2 text-xs font-mono-tabular text-[var(--ink-secondary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--ink-primary)]"
            >
              <CheckSquare className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
              Select {quickSelectableIds.length} {DATASET_UI_META[targetQuickDataset].shortLabel}
            </button>
          )}

          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={handleOpenCompare}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--metal-brass)] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[var(--metal-champagne)] disabled:opacity-40"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare ({selectedIds.length}/{MAX_COMPARE})
          </button>

          {!defaultsIntact && (
            <button
              type="button"
              onClick={() => {
                playSwitch(sfxEnabled);
                restoreDefaultScenarios();
                setDatasetFilter('all');
                setSelectedIds([]);
                setCompareNotice(null);
                requestAnimationFrame(() => ScrollTrigger.refresh());
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-2 text-xs text-[var(--metal-brass)] hover:border-[var(--metal-brass)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore defaults
            </button>
          )}

          {savedScenarios.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearSavedScenarios();
                setSelectedIds([]);
                setCompareNotice(null);
                requestAnimationFrame(() => ScrollTrigger.refresh());
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-2 text-xs text-[var(--ink-secondary)] hover:border-[var(--risk-high)] hover:text-[var(--ink-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {compareNotice && (
        <p className="mt-3 text-xs font-mono-tabular text-[var(--metal-champagne)]">
          {compareNotice}
        </p>
      )}

      {visibleScenarios.length === 0 ? (
        <div className="vault-card mt-6 p-6 text-center text-xs text-[var(--ink-secondary)]">
          {savedScenarios.length === 0
            ? 'No saved snapshots yet. Test an account above and click Save, or click Restore defaults.'
            : `No saved snapshots under ${datasetFilter === 'us_credit' ? 'US Credit' : 'EU Bank'}.`}
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleScenarios.map((item) => {
            const checkedIdx = selectedIds.indexOf(item.id);
            const checked = checkedIdx >= 0;
            const slotLetter = checked ? String.fromCharCode(65 + checkedIdx) : null;
            const riskColor =
              item.prediction.risk_level === 'high'
                ? 'var(--risk-high)'
                : item.prediction.risk_level === 'moderate'
                  ? 'var(--risk-mod)'
                  : 'var(--risk-low)';

            return (
              <AnimatedContent key={item.id}>
                <BorderGlowCard highlighted={checked} className="h-full">
                  <TiltedCard
                    maxTiltDeg={5}
                    className={`flex h-full flex-col justify-between border-0 p-4 transition-colors ${
                      checked ? 'bg-[var(--bg-plate)]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label
                        htmlFor={`compare-chk-${item.id}`}
                        className="flex min-h-[38px] cursor-pointer items-center gap-2.5 pr-2 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        <input
                          id={`compare-chk-${item.id}`}
                          name={`compareScenario_${item.id}`}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(item.id)}
                          className="h-4 w-4 shrink-0 accent-[#C8A46E]"
                        />
                        <span>{item.label}</span>
                      </label>
                      <div className="flex shrink-0 items-center gap-1">
                        {slotLetter && (
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--metal-brass)] font-mono-tabular text-[11px] font-bold text-[#0B0B0C]">
                            {slotLetter}
                          </span>
                        )}
                        <span className="rounded-full border border-[var(--line-subtle)] bg-[var(--bg-void)] px-2.5 py-0.5 text-[11px] font-mono-tabular text-[var(--metal-brass)]">
                          {DATASET_UI_META[item.datasetId].shortLabel}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.label}`}
                          onClick={() => {
                            deleteSavedScenario(item.id);
                            setSelectedIds((prev) => prev.filter((x) => x !== item.id));
                          }}
                          className="inline-flex h-9 w-10 sm:w-9 items-center justify-center rounded-[var(--radius-control)] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-void)] hover:text-[var(--risk-high)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between font-mono-tabular">
                      <span className="text-xl font-bold" style={{ color: riskColor }}>
                        {item.prediction.probability.toFixed(1)}%
                      </span>
                      <span className="text-xs text-[var(--metal-brass)]">
                        $
                        {Math.round(
                          item.prediction.financial_impact.capital_at_risk_usd,
                        ).toLocaleString('en-US')}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--line-subtle)] pt-3 text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                      <span>{item.savedAt}</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSwitch(sfxEnabled);
                          loadScenario(item.customer, item.datasetId);
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--metal-brass)]"
                      >
                        Load into analyzer
                      </button>
                    </div>
                  </TiltedCard>
                </BorderGlowCard>
              </AnimatedContent>
            );
          })}
        </div>
      )}

      <CompareModal
        items={compareItems}
        onClose={() => setCompareItems(null)}
        onLoadCustomer={(cust, datasetId) => loadScenario(cust, datasetId)}
      />
    </section>
  );
}
