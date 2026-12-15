import { useEffect, useState } from 'react';
import { Bookmark, Check, Link2, Pin, Printer, RotateCcw, RotateCw } from 'lucide-react';
import { CssCardFallback } from '../../canvas/CssCardFallback';
import { SimulatorSlotCardCanvas } from '../../canvas/SimulatorSlotCardCanvas';
import { isCoarsePointerDevice } from '../../lib/deviceProfile';
import { playFlipWhoosh, playGlassChime, playPopDetent } from '../../lib/sfx';
import { serializeStateToUrl } from '../../lib/urlState';
import { useChurnStore } from '../../stores/useChurnStore';
import { isCreditCustomer } from '../../types/api';
import { WebGLErrorBoundary } from '../common/WebGLErrorBoundary';
import { MechanicalCounter } from '../motion/MechanicalCounter';
import { SloshGauge } from '../motion/SloshGauge';
import { SplitFlapText } from '../motion/SplitFlapText';
import { SpotlightVaultCard } from '../motion/SpotlightVaultCard';
import { StatusMark } from '../motion/StatusMark';
import { TabularCountUp } from '../motion/TabularCountUp';
import { ModelSwitcher } from './ModelSwitcher';

const RISK_META = {
  low: { label: 'LOW RISK', color: 'var(--risk-low)', hex: '#3E9B6C', bg: 'var(--risk-low-bg)' },
  moderate: { label: 'MODERATE RISK', color: 'var(--risk-mod)', hex: '#D4943A', bg: 'var(--risk-mod-bg)' },
  high: { label: 'HIGH CHURN RISK', color: 'var(--risk-high)', hex: '#D94E41', bg: 'var(--risk-high-bg)' },
} as const;

export function RiskVerdictPanel() {
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [useInlineMobileSlot, setUseInlineMobileSlot] = useState(
    () => isCoarsePointerDevice() || (typeof window !== 'undefined' && window.innerWidth < 768),
  );

  useEffect(() => {
    const syncSlotMode = () => {
      setUseInlineMobileSlot(isCoarsePointerDevice() || window.innerWidth < 768);
    };
    window.addEventListener('resize', syncSlotMode, { passive: true });
    return () => window.removeEventListener('resize', syncSlotMode);
  }, []);

  const webglFailed = useChurnStore((s) => s.webglFailed);
  const cardFlipped = useChurnStore((s) => s.cardFlipped);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const customer = useChurnStore((s) => s.customer);
  const isCredit = isCreditCustomer(customer);
  const activeModelId = useChurnStore((s) => s.activeModelId);
  const useOptimalThreshold = useChurnStore((s) => s.useOptimalThreshold);
  const actualOutcome = useChurnStore((s) => s.actualOutcome);
  const prediction = useChurnStore((s) => s.prediction);
  const predictLoading = useChurnStore((s) => s.predictLoading);
  const baselinePrediction = useChurnStore((s) => s.baselinePrediction);
  const predictError = useChurnStore((s) => s.predictError);

  const toggleCardFlipped = useChurnStore((s) => s.toggleCardFlipped);
  const setUseOptimalThreshold = useChurnStore((s) => s.setUseOptimalThreshold);
  const lockCurrentBaseline = useChurnStore((s) => s.lockCurrentBaseline);
  const retryPredict = useChurnStore((s) => s.retryPredict);
  const saveCurrentScenario = useChurnStore((s) => s.saveCurrentScenario);

  const riskMeta = RISK_META[prediction?.risk_level ?? 'moderate'];
  const probPct = prediction?.probability ?? 0;
  const thresholdPct = (prediction?.threshold_used ?? 0.5) * 100;
  const baselinePct = baselinePrediction?.probability ?? probPct;
  const deltaVsBase = prediction && baselinePrediction ? probPct - baselinePct : 0;
  const consensusFlags =
    prediction?.model_consensus.filter((c) => c.prediction === 1).length ?? 0;
  const matchesTruth =
    actualOutcome && prediction ? prediction.prediction === actualOutcome.actualExited : null;

  const handleCopyLink = () => {
    const link = serializeStateToUrl(customer, activeModelId, activeDatasetId);
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveScenario = () => {
    playGlassChime(sfxEnabled);
    saveCurrentScenario();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <SpotlightVaultCard className="space-y-5 p-5 sm:p-6">
      {/* Live Docked 3D Card Viewport Slot */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: riskMeta.color }}
            />
            <span className="eyebrow-tag whitespace-nowrap text-[11px] text-[var(--ink-secondary)]">
              Live 3D Card Sync
            </span>
          </div>

          <button
            type="button"
            aria-pressed={cardFlipped}
            data-cursor-label="FLIP 180"
            onClick={() => {
              playFlipWhoosh(sfxEnabled);
              toggleCardFlipped();
            }}
            className="glare-hover-surface relative inline-flex min-h-[38px] shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-1.5 text-xs font-mono-tabular text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)]"
          >
            <RotateCw className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
            {cardFlipped ? 'Show Front' : 'Flip 180°'}
          </button>
        </div>

        <div
          id="card-slot"
          data-cursor-target
          data-cursor-mode="pip"
          data-cursor-label="DRAG 3D CARD"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            useChurnStore.getState().transient.slotHover = [nx, ny];
          }}
          onPointerLeave={() => {
            useChurnStore.getState().transient.slotHover = [0, 0];
          }}
          onPointerUp={() => {
            useChurnStore.getState().transient.slotHover = [0, 0];
          }}
          className="relative mt-3 flex h-[230px] sm:h-[270px] w-full touch-pan-y items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[#0E0E10]"
        >
          {webglFailed ? (
            <CssCardFallback />
          ) : (
            useInlineMobileSlot && (
              <WebGLErrorBoundary fallback={<CssCardFallback />}>
                <SimulatorSlotCardCanvas />
              </WebGLErrorBoundary>
            )
          )}
        </div>
        <p className="mt-1.5 text-center text-[11px] font-mono-tabular text-[var(--ink-muted)]">
          Move or drag card to tilt · Tap Flip for 8 models
        </p>
      </div>

      {/* 8-Algorithm Model Switcher */}
      <ModelSwitcher />

      {/* Main Churn % Readout + Risk Gauge + Ghost Baseline Marker */}
      <div className="space-y-4 border-t border-[var(--line-subtle)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <SloshGauge
              value={probPct}
              liquidColor={riskMeta.hex}
              width={66}
              height={78}
              radius={10}
              ariaLabel="Live churn risk fluid gauge"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
                  Predicted Exit Probability
                </span>
                <StatusMark
                  size={14}
                  status={
                    predictLoading
                      ? 'running'
                      : predictError
                        ? 'failed'
                        : prediction
                          ? 'done'
                          : 'pending'
                  }
                />
              </div>
              <div className="risk-readout mt-1" style={{ color: riskMeta.color }}>
                {prediction ? <TabularCountUp value={probPct} decimals={1} suffix="%" /> : '--'}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <SplitFlapText
              text={
                prediction
                  ? prediction.risk_level === 'high'
                    ? 'HIGH RISK'
                    : prediction.risk_level === 'moderate'
                      ? 'MODERATE'
                      : 'LOW RISK'
                  : 'PENDING'
              }
              textColor={riskMeta.hex}
              size="sm"
            />
            {prediction && Math.abs(deltaVsBase) >= 0.1 && (
              <span
                className={`text-xs font-mono-tabular font-semibold ${
                  deltaVsBase < 0 ? 'text-[var(--risk-low)]' : 'text-[var(--risk-high)]'
                }`}
              >
                {deltaVsBase > 0 ? `+${deltaVsBase.toFixed(1)}%` : `${deltaVsBase.toFixed(1)}%`} vs
                pinned
              </span>
            )}
            {actualOutcome && prediction && (
              <span
                className={`text-[11px] font-mono-tabular font-medium ${
                  matchesTruth ? 'text-[var(--risk-low)]' : 'text-[var(--risk-high)]'
                }`}
              >
                Dataset {actualOutcome.sourceId}: Actually{' '}
                {actualOutcome.actualExited === 1 ? 'Exited' : 'Stayed'} (
                {matchesTruth ? 'Matched' : 'Missed'})
              </span>
            )}
          </div>
        </div>

        {/* Gauge Track with Threshold Pin & Ghost Baseline Marker */}
        <div className="space-y-2">
          <div className="relative h-3 w-full overflow-visible rounded-full bg-[var(--bg-void)] ring-1 ring-[var(--line-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, probPct))}%`,
                background: 'linear-gradient(90deg, #3E9B6C 0%, #D4943A 50%, #D94E41 100%)',
              }}
            />

            {/* Ghost baseline pin */}
            {baselinePrediction && (
              <div
                title={`Pinned baseline: ${baselinePct.toFixed(1)}%`}
                className="absolute -top-1 h-5 w-[2px] bg-[var(--ink-secondary)]/70"
                style={{ left: `${Math.min(99, Math.max(1, baselinePct))}%` }}
              />
            )}

            {/* Decision threshold marker */}
            <div
              title={`Decision threshold: ${thresholdPct.toFixed(0)}%`}
              className="absolute -top-1.5 h-6 w-[2px] bg-[var(--metal-champagne)]"
              style={{ left: `${Math.min(99, Math.max(1, thresholdPct))}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
            <span>
              Decision cutoff: {(prediction?.threshold_used ?? 0.5).toFixed(2)} (
              {prediction?.prediction === 1 ? 'Flag Exit' : 'Flag Stay'})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playPopDetent(sfxEnabled);
                  setUseOptimalThreshold(!useOptimalThreshold);
                }}
                className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-1.5 text-[11px] transition-colors hover:border-[var(--metal-brass)]"
              >
                {useOptimalThreshold ? 'Using tau* Optimal' : 'Using 0.50 Default'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playGlassChime(sfxEnabled);
                  lockCurrentBaseline();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-3 py-1.5 text-[11px] transition-colors hover:border-[var(--metal-brass)]"
              >
                <Pin className="h-3 w-3 text-[var(--metal-brass)]" />
                Pin Baseline
              </button>
            </div>
          </div>
        </div>

        {/* Grounded Dataset Exposure & Consensus Strip */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--line-subtle)] pt-4 font-mono-tabular sm:grid-cols-3">
          <div className="glare-hover-surface relative min-w-0 overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-void)] p-3">
            <div className="text-[11px] text-[var(--ink-muted)]">
              {isCredit ? 'SPEND AT RISK' : 'BALANCE AT RISK'}
            </div>
            <div className="mt-1 text-base font-bold text-[var(--metal-brass)] sm:text-lg">
              {prediction ? (
                <MechanicalCounter value={prediction.financial_impact.capital_at_risk_usd} prefix="$" />
              ) : (
                '--'
              )}
            </div>
          </div>

          <div className="glare-hover-surface relative min-w-0 overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-void)] p-3">
            <div className="text-[11px] text-[var(--ink-muted)]">
              {isCredit ? 'CREDIT LIMIT' : 'ACCOUNT BALANCE'}
            </div>
            <div className="mt-1 text-base font-bold text-[var(--ink-primary)] sm:text-lg">
              <MechanicalCounter
                value={isCredit ? customer.Credit_Limit : customer.Balance}
                prefix="$"
              />
            </div>
          </div>

          <div className="glare-hover-surface relative col-span-2 flex min-w-0 items-center justify-between overflow-hidden rounded-[var(--radius-control)] bg-[var(--bg-void)] p-3 sm:col-span-1 sm:block">
            <div className="text-[11px] text-[var(--ink-muted)]">MODEL VOTE</div>
            <div className="text-base font-bold text-[var(--ink-primary)] sm:mt-1 sm:text-lg">
              {prediction ? `${consensusFlags}/${prediction.model_consensus.length} exit` : '--'}
            </div>
          </div>
        </div>

        {/* API Error Banner with Retry */}
        {predictError && (
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--risk-high)] bg-[var(--risk-high-bg)] p-3 text-xs">
            <span className="text-[var(--ink-primary)]">
              API connection issue: {predictError}. Confirm FastAPI is running on port 8000.
            </span>
            <button
              type="button"
              onClick={retryPredict}
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--bg-plate)] px-2.5 py-1 font-mono-tabular text-[var(--ink-primary)] hover:bg-[var(--bg-vault)]"
            >
              <RotateCcw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {/* Quick Actions Row */}
        <div className="flex flex-col gap-2 border-t border-[var(--line-subtle)] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            <button
              type="button"
              data-cursor-label="SAVE"
              data-cursor-sound="primary"
              onClick={handleSaveScenario}
              disabled={!prediction}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)] disabled:opacity-45 sm:px-3"
            >
              {savedNotice ? (
                <Check className="h-3.5 w-3.5 text-[var(--risk-low)]" />
              ) : (
                <Bookmark className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
              )}
              {savedNotice ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              data-cursor-label="REPORT"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)] sm:px-3"
            >
              <Printer className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
              <span className="sm:hidden">Report</span>
              <span className="hidden sm:inline">Print report</span>
            </button>

            <button
              type="button"
              data-cursor-label="SHARE"
              onClick={handleCopyLink}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--metal-brass)] sm:px-3"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--risk-low)]" />
              ) : (
                <Link2 className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
              )}
              <span className="sm:hidden">{copied ? 'Copied' : 'Share'}</span>
              <span className="hidden sm:inline">{copied ? 'Link copied' : 'Copy link'}</span>
            </button>
          </div>

          {prediction && (
            <span className="text-right text-[11px] font-mono-tabular text-[var(--ink-muted)] sm:text-left">
              {prediction.inference_ms.toFixed(1)} ms
            </span>
          )}
        </div>
      </div>
    </SpotlightVaultCard>
  );
}
