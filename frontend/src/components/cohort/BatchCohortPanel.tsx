import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AlertTriangle, Download, FileSpreadsheet, Play, Upload } from 'lucide-react';
import { batchScore } from '../../lib/api';
import { buildSampleCsvTemplate, parseChurnCsv } from '../../lib/csvParser';
import { playCohortDone, playScanPing } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import {
  isCreditCustomer,
  type AnyCustomerInput,
  type BatchCustomerItem,
  type BatchScoreResponse,
  type ModelId,
} from '../../types/api';
import { AnimatedContent } from '../motion/AnimatedContent';
import { BlurText } from '../motion/BlurText';
import { EditorialEyebrow } from '../motion/EditorialEyebrow';
import { SpecularButton } from '../motion/SpecularButton';
import { StarBorder } from '../motion/StarBorder';
import { StatusMark } from '../motion/StatusMark';
import { TabularCountUp } from '../motion/TabularCountUp';
import { TiltedCard } from '../motion/TiltedCard';

gsap.registerPlugin(ScrollTrigger);

type CohortFilter = 'all' | 'high' | 'retained' | 'misclassified';

const COHORT_MODELS: { id: ModelId; label: string }[] = [
  { id: 'gradient_boosting', label: 'Grad Boost' },
  { id: 'random_forest', label: 'Random Forest' },
  { id: 'svm', label: 'SVM RBF' },
  { id: 'decision_tree', label: 'Decision Tree' },
  { id: 'knn', label: 'KNN' },
  { id: 'logreg', label: 'LogReg' },
  { id: 'sgd', label: 'SGD Classifier' },
  { id: 'ridge', label: 'Ridge OLS' },
];

interface BatchCohortPanelProps {
  onJumpTo: (selector: string) => void;
}

function formatBatchRowCells(input: AnyCustomerInput) {
  if (isCreditCustomer(input)) {
    return {
      segment: input.Card_Category,
      activity: `${input.Total_Trans_Ct}tx / ${input.Total_Relationship_Count}P`,
      metricAmount: input.Total_Trans_Amt,
    };
  }
  return {
    segment: input.Geography,
    activity: `${input.Age}y / ${input.NumOfProducts}P`,
    metricAmount: input.Balance,
  };
}

export function BatchCohortPanel({ onJumpTo }: BatchCohortPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customRowsRef = useRef<BatchCustomerItem[] | null>(null);
  const [batchData, setBatchData] = useState<BatchScoreResponse | null>(null);
  const [filter, setFilter] = useState<CohortFilter>('all');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const activeModelId = useChurnStore((s) => s.activeModelId);
  const playableModels = useChurnStore((s) => s.playableModels);
  const useOptimalThreshold = useChurnStore((s) => s.useOptimalThreshold);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setActiveModelId = useChurnStore((s) => s.setActiveModelId);
  const setCustomerProfile = useChurnStore((s) => s.setCustomerProfile);

  const isCredit = activeDatasetId === 'us_credit';

  useEffect(() => {
    customRowsRef.current = null;
    setBatchData(null);
    setFilter('all');
    setErrorMsg(null);
    setNotice(null);
  }, [activeDatasetId]);

  const refreshScroll = () => {
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };

  const runCohortScore = async (modelOverride?: ModelId) => {
    const modelToUse = modelOverride ?? activeModelId;
    const dsSnapshot = activeDatasetId;
    customRowsRef.current = null;
    setLoading(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await batchScore({
        dataset_id: dsSnapshot,
        model_id: modelToUse,
        use_optimal_threshold: useOptimalThreshold,
        use_test_cohort: true,
      });
      if (useChurnStore.getState().activeDatasetId !== dsSnapshot) return;
      setBatchData(res);
      setFilter('all');
      playCohortDone(sfxEnabled);
      refreshScroll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to score cohort.');
    } finally {
      setLoading(false);
    }
  };

  const rescoreActiveBatch = async (nextModelId: ModelId) => {
    setActiveModelId(nextModelId);
    if (!batchData) return;
    const dsSnapshot = activeDatasetId;
    const customRows = customRowsRef.current;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await batchScore({
        dataset_id: dsSnapshot,
        model_id: nextModelId,
        use_optimal_threshold: useOptimalThreshold,
        use_test_cohort: !customRows,
        ...(customRows ? { customers: customRows } : {}),
      });
      if (useChurnStore.getState().activeDatasetId !== dsSnapshot) return;
      setBatchData(res);
      playCohortDone(sfxEnabled);
      refreshScroll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Batch scoring failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCsvUpload = async (file: File) => {
    const dsSnapshot = activeDatasetId;
    setErrorMsg(null);
    setNotice(null);
    const text = await file.text();
    const parsed = parseChurnCsv(text, dsSnapshot);
    if (parsed.errors.length > 0 && parsed.rows.length === 0) {
      setErrorMsg(parsed.errors.join(' '));
      return;
    }
    if (parsed.errors.length > 0) {
      setErrorMsg(`Skipped invalid lines: ${parsed.errors[0]}`);
    }
    if (parsed.truncatedNotice) {
      setNotice(parsed.truncatedNotice);
    }
    if (parsed.rows.length === 0) return;

    customRowsRef.current = parsed.rows;
    setLoading(true);
    try {
      const res = await batchScore({
        dataset_id: dsSnapshot,
        model_id: activeModelId,
        use_optimal_threshold: useOptimalThreshold,
        use_test_cohort: false,
        customers: parsed.rows,
      });
      if (useChurnStore.getState().activeDatasetId !== dsSnapshot) return;
      setBatchData(res);
      setFilter('all');
      playCohortDone(sfxEnabled);
      refreshScroll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Batch scoring failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = buildSampleCsvTemplate(activeDatasetId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activeDatasetId}_sample.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const cohortStats = useMemo(() => {
    if (!batchData) {
      return { hasTruth: false, actualExits: 0, caughtExits: 0, falseAlarms: 0, flaggedExits: 0 };
    }
    const labeled = batchData.results.filter((r) => r.actual_exited !== null);
    return {
      hasTruth: labeled.length > 0,
      actualExits: labeled.filter((r) => r.actual_exited === 1).length,
      caughtExits: labeled.filter((r) => r.actual_exited === 1 && r.prediction === 1).length,
      falseAlarms: labeled.filter((r) => r.actual_exited === 0 && r.prediction === 1).length,
      flaggedExits: batchData.results.filter((r) => r.prediction === 1).length,
    };
  }, [batchData]);

  const filteredRows = useMemo(() => {
    if (!batchData) return [];
    const list = batchData.results.filter((row) => {
      if (filter === 'high') return row.risk_level === 'high';
      if (filter === 'retained') return row.prediction === 0;
      if (filter === 'misclassified') {
        return row.actual_exited !== null && row.prediction !== row.actual_exited;
      }
      return true;
    });
    return list;
  }, [batchData, filter]);

  const filterTabs: { id: CohortFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'high', label: 'High Risk' },
    { id: 'retained', label: 'Retained' },
    { id: 'misclassified', label: 'Wrong Predictions' },
  ];

  return (
    <section
      id="cohort"
      className="relative z-20 mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <EditorialEyebrow>Part 04 · Cohort Batch</EditorialEyebrow>
          <h2 className="section-heading mt-2 text-[var(--ink-primary)]">
            Score 50 held-out accounts
          </h2>
          <BlurText
            text="Evaluate 50 held-out test accounts or upload a CSV (max 200 rows)."
            className="mt-2 max-w-[54ch] text-sm text-[var(--ink-secondary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StarBorder>
            <SpecularButton
              className="min-h-[40px] py-2"
              disabled={loading}
              data-cursor-label="RUN BATCH"
              data-cursor-sound="primary"
              onClick={() => runCohortScore()}
            >
              {loading || batchData || errorMsg ? (
                <StatusMark
                  size={14}
                  status={loading ? 'running' : errorMsg ? 'failed' : 'done'}
                />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {loading ? 'Scoring cohort...' : 'Score 50 held-out accounts'}
            </SpecularButton>
          </StarBorder>

          <input
            id="cohort-csv-upload"
            name="cohortCsvUpload"
            aria-label="Upload CSV batch file"
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleCsvUpload(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
            Upload CSV (max 200)
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-void)] px-3 py-2 text-xs font-mono-tabular text-[var(--ink-secondary)] transition-colors hover:border-[var(--metal-brass)] hover:text-[var(--ink-primary)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
            Template CSV
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-5 flex items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--risk-high)] bg-[var(--risk-high-bg)] p-3 text-xs text-[var(--ink-primary)]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--risk-high)]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {notice && (
        <div className="mt-4 rounded-[var(--radius-control)] border border-[var(--risk-mod)] bg-[var(--risk-mod-bg)] p-3 text-xs font-mono-tabular text-[var(--ink-primary)]">
          {notice}
        </div>
      )}

      {!batchData ? (
        <div className="vault-card mt-8 flex flex-col items-center justify-center gap-3 p-10 text-center">
          <FileSpreadsheet className="h-8 w-8 text-[var(--metal-brass)]" />
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            No portfolio batch scored yet
          </p>
          <p className="max-w-md text-xs text-[var(--ink-secondary)]">
            Run the stratified 50-account holdout batch with {activeModelId}.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-vault)] px-4 py-2.5">
            <span className="text-[11px] font-mono-tabular uppercase text-[var(--ink-secondary)]">
              Compare model on this cohort (cutoff {batchData.threshold_used.toFixed(2)})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COHORT_MODELS.map((opt) => {
                const playable = playableModels.includes(opt.id);
                const selected = activeModelId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!playable || loading}
                    onClick={() => void rescoreActiveBatch(opt.id)}
                    className={`min-h-[38px] rounded-[6px] border px-3 py-1.5 text-[11px] font-mono-tabular transition-colors ${
                      selected
                        ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)] text-[var(--metal-brass)] font-semibold'
                        : 'border-[var(--line-subtle)] bg-[var(--bg-void)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    } disabled:opacity-45`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Grounded Portfolio KPI Tiles */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AnimatedContent delay={0}>
              <TiltedCard maxTiltDeg={5} className="p-4">
                <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                  {isCredit ? 'TOTAL ANNUAL SPEND' : 'PORTFOLIO BALANCE'} ({batchData.summary.total_customers} ACCTS)
                </span>
                <div className="mt-1.5 text-2xl font-bold text-[var(--ink-primary)]">
                  <TabularCountUp value={batchData.summary.total_balance_usd} decimals={0} prefix="$" />
                </div>
              </TiltedCard>
            </AnimatedContent>

            <AnimatedContent delay={0.05}>
              <TiltedCard maxTiltDeg={5} className="p-4">
                <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                  {isCredit ? 'SPEND AT RISK' : 'BALANCE AT RISK'} ({batchData.summary.high_risk_count} HIGH RISK)
                </span>
                <div className="mt-1.5 text-2xl font-bold text-[var(--risk-high)]">
                  <TabularCountUp
                    value={batchData.summary.total_capital_at_risk_usd}
                    decimals={0}
                    prefix="$"
                  />
                </div>
              </TiltedCard>
            </AnimatedContent>

            <AnimatedContent delay={0.1}>
              <TiltedCard maxTiltDeg={5} className="p-4">
                <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                  {cohortStats.hasTruth ? 'ACTUAL EXITS CAUGHT' : 'FLAGGED AS EXIT'}
                </span>
                <div className="mt-1.5 flex items-baseline gap-2 font-mono-tabular text-2xl font-bold text-[var(--risk-low)]">
                  {cohortStats.hasTruth ? (
                    <>
                      <span>
                        <TabularCountUp value={cohortStats.caughtExits} decimals={0} /> /{' '}
                        {cohortStats.actualExits}
                      </span>
                      <span className="text-xs text-[var(--ink-secondary)]">
                        (
                        {cohortStats.falseAlarms === 1
                          ? '1 false alarm'
                          : `${cohortStats.falseAlarms} false alarms`}
                        )
                      </span>
                    </>
                  ) : (
                    <span>
                      {cohortStats.flaggedExits} / {batchData.summary.total_customers}
                    </span>
                  )}
                </div>
              </TiltedCard>
            </AnimatedContent>

            <AnimatedContent delay={0.15}>
              <TiltedCard maxTiltDeg={5} className="p-4">
                <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                  HOLDOUT ACCURACY / RECALL
                </span>
                <div className="mt-1.5 font-mono-tabular text-2xl font-bold text-[var(--ink-primary)]">
                  {batchData.summary.batch_accuracy !== null
                    ? `${(batchData.summary.batch_accuracy * 100).toFixed(1)}% / ${(
                        (batchData.summary.batch_recall ?? 0) * 100
                      ).toFixed(1)}%`
                    : `${(batchData.summary.predicted_churn_rate * 100).toFixed(1)}% flagged`}
                </div>
              </TiltedCard>
            </AnimatedContent>
          </div>

          {/* Filter Pills + Mobile Cards / Desktop Table */}
          <div className="vault-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line-subtle)] px-4 py-3">
              <div className="flex flex-wrap gap-1 rounded-[var(--radius-control)] bg-[var(--bg-void)] p-1">
                {filterTabs.map((tab) => {
                  const selected = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setFilter(tab.id);
                        refreshScroll();
                      }}
                      className="relative min-h-[38px] rounded-[6px] px-3 py-1.5 text-xs font-mono-tabular text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      {selected && (
                        <motion.span
                          layoutId="cohort-filter-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[6px] border border-[var(--metal-brass)] bg-[var(--bg-plate)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
                Tap any account to load into the 3D Analyzer ({filteredRows.length} shown)
              </span>
            </div>

            {/* Mobile Scannable Account Cards (< md) */}
            <div className="max-h-[440px] divide-y divide-[var(--line-subtle)] overflow-y-auto md:hidden">
              {filteredRows.map((row) => {
                const riskColor =
                  row.risk_level === 'high'
                    ? 'var(--risk-high)'
                    : row.risk_level === 'moderate'
                      ? 'var(--risk-mod)'
                      : 'var(--risk-low)';
                const cells = formatBatchRowCells(row.input);
                return (
                  <button
                    key={`mob-${row.customer_id}`}
                    type="button"
                    onClick={() => {
                      playScanPing(sfxEnabled, row.risk_level === 'high');
                      setCustomerProfile(
                        { ...row.input },
                        true,
                        row.actual_exited !== null
                          ? { sourceId: row.customer_id, actualExited: row.actual_exited }
                          : null,
                      );
                      onJumpTo('#simulator');
                    }}
                    className="block w-full p-4 text-left font-mono-tabular transition-colors hover:bg-[var(--bg-plate)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="whitespace-nowrap text-xs font-bold text-[var(--ink-primary)]">
                          {row.customer_id}
                        </span>
                        <span className="whitespace-nowrap text-xs text-[var(--ink-secondary)]">
                          {cells.segment} · {cells.activity}
                        </span>
                      </div>
                      <span className="whitespace-nowrap text-sm font-bold" style={{ color: riskColor }}>
                        {row.probability.toFixed(1)}%
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--ink-secondary)]">
                        {isCredit ? 'Spend' : 'Balance'}:{' '}
                        <strong className="text-[var(--ink-primary)]">
                          ${Math.round(cells.metricAmount).toLocaleString('en-US')}
                        </strong>{' '}
                        · Risk:{' '}
                        <strong className="text-[var(--metal-brass)]">
                          ${Math.round(row.capital_at_risk_usd).toLocaleString('en-US')}
                        </strong>
                      </span>
                      <span>
                        <span className="text-[var(--ink-primary)]">
                          {row.prediction === 1 ? 'Exit' : 'Stay'}
                        </span>
                        {row.actual_exited !== null && (
                          <span
                            className={`ml-1.5 ${
                              row.actual_exited === row.prediction
                                ? 'text-[var(--risk-low)]'
                                : 'text-[var(--risk-high)]'
                            }`}
                          >
                            (Actual: {row.actual_exited === 1 ? 'Exit' : 'Stay'})
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="relative hidden md:block">
              <div className="max-h-[380px] overflow-x-auto overflow-y-auto">
                <table className="w-full text-left text-xs font-mono-tabular">
                  <thead className="sticky top-0 z-10 bg-[var(--bg-plate)] text-[11px] uppercase text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5">Account</th>
                    <th className="px-4 py-2.5">{isCredit ? 'Card Tier' : 'Country'}</th>
                    <th className="px-4 py-2.5">{isCredit ? 'Tx / Prod' : 'Age / Prod'}</th>
                    <th className="px-4 py-2.5">{isCredit ? 'Spend (12m)' : 'Balance'}</th>
                    <th className="px-4 py-2.5">Risk %</th>
                    <th className="px-4 py-2.5">At Risk ($)</th>
                    <th className="px-4 py-2.5">Pred / Actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-subtle)]">
                  {filteredRows.map((row, idx) => {
                    const riskColor =
                      row.risk_level === 'high'
                        ? 'var(--risk-high)'
                        : row.risk_level === 'moderate'
                          ? 'var(--risk-mod)'
                          : 'var(--risk-low)';
                    const cells = formatBatchRowCells(row.input);
                    return (
                      <motion.tr
                        key={row.customer_id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.25,
                          delay: Math.min(0.28, idx * 0.012),
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        onClick={() => {
                          playScanPing(sfxEnabled, row.risk_level === 'high');
                          setCustomerProfile(
                            { ...row.input },
                            true,
                            row.actual_exited !== null
                              ? { sourceId: row.customer_id, actualExited: row.actual_exited }
                              : null,
                          );
                          onJumpTo('#simulator');
                        }}
                        className="cursor-pointer transition-colors hover:bg-[var(--bg-plate)]"
                      >
                        <td className="px-4 py-2.5 font-semibold text-[var(--ink-primary)]">
                          {row.customer_id}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                          {cells.segment}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                          {cells.activity}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ink-primary)]">
                          ${Math.round(cells.metricAmount).toLocaleString('en-US')}
                        </td>
                        <td className="px-4 py-2.5 font-bold" style={{ color: riskColor }}>
                          {row.probability.toFixed(1)}%
                        </td>
                        <td className="px-4 py-2.5 text-[var(--metal-brass)]">
                          ${Math.round(row.capital_at_risk_usd).toLocaleString('en-US')}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="text-[var(--ink-primary)]">
                            {row.prediction === 1 ? 'Exit' : 'Stay'}
                          </span>
                          {row.actual_exited !== null && (
                            <span
                              className={`ml-2 text-[11px] ${
                                row.actual_exited === row.prediction
                                  ? 'text-[var(--risk-low)]'
                                  : 'text-[var(--risk-high)]'
                              }`}
                            >
                              (Actual: {row.actual_exited === 1 ? 'Exit' : 'Stay'})
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-8 bg-gradient-to-t from-[var(--bg-vault)] to-transparent"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
