import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PersistentStage } from '../canvas/PersistentStage';
import { AblationBanner } from '../components/benchmark/AblationBanner';
import { BenchmarkTable } from '../components/benchmark/BenchmarkTable';
import { ConfusionMatrixCard } from '../components/benchmark/ConfusionMatrixCard';
import { CourseInsightsBento } from '../components/benchmark/CourseInsightsBento';
import { MultiRocChart } from '../components/benchmark/MultiRocChart';
import { PipelineStepper } from '../components/benchmark/PipelineStepper';
import { BatchCohortPanel } from '../components/cohort/BatchCohortPanel';
import { DatasetSwitcherPill } from '../components/common/DatasetSwitcherPill';
import { TopUtilityBar } from '../components/common/TopUtilityBar';
import { VaultPreloader } from '../components/common/VaultPreloader';
import { VivaQuickNav } from '../components/common/VivaQuickNav';
import { WebGLErrorBoundary } from '../components/common/WebGLErrorBoundary';
import { GeoSection } from '../components/geo/GeoSection';
import { HistoryStrip } from '../components/history/HistoryStrip';
import { PrintReport } from '../components/history/PrintReport';
import { AmbientWaves } from '../components/motion/AmbientWaves';
import { AnimatedContent } from '../components/motion/AnimatedContent';
import { BlurText } from '../components/motion/BlurText';
import { BrassTargetCursor } from '../components/motion/BrassTargetCursor';
import { ClickSpark } from '../components/motion/ClickSpark';
import { EditorialEyebrow } from '../components/motion/EditorialEyebrow';
import { InteractiveDotGrid } from '../components/motion/InteractiveDotGrid';
import { ScrollProgressBar } from '../components/motion/ScrollProgressBar';
import { ScrollVelocity } from '../components/motion/ScrollVelocity';
import { SplitTextReveal } from '../components/motion/SplitTextReveal';
import { TrueFocus } from '../components/motion/TrueFocus';
import { VariableProximity } from '../components/motion/VariableProximity';
import { CustomerForm } from '../components/simulator/CustomerForm';
import { PersonaChips } from '../components/simulator/PersonaChips';
import { RiskVerdictPanel } from '../components/simulator/RiskVerdictPanel';
import { WhatIfPanel } from '../components/simulator/WhatIfPanel';
import { ScrollStorySection } from '../components/story/ScrollStorySection';
import { DATASET_UI_META, PROJECT_CREDIT_LINE } from '../config/datasets';
import { getBenchmarkMetrics, getHealth, predictCustomer } from '../lib/api';
import { isCoarsePointerDevice } from '../lib/deviceProfile';
import { useChurnStore } from '../stores/useChurnStore';
import { isCreditCustomer } from '../types/api';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const predictSeqRef = useRef(0);

  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const customer = useChurnStore((s) => s.customer);
  const activeModelId = useChurnStore((s) => s.activeModelId);
  const useOptimalThreshold = useChurnStore((s) => s.useOptimalThreshold);
  const predictNonce = useChurnStore((s) => s.predictNonce);
  const modalOpen = useChurnStore((s) => s.modalOpen);
  const metrics = useChurnStore((s) => s.metrics);

  const dsMeta = DATASET_UI_META[activeDatasetId];
  const championRecord =
    metrics?.models.find((m) => m.model_id === metrics.champion_model_id) ?? metrics?.models[0];
  const championTestAuc = championRecord?.test_metrics_tuned.roc_auc ?? dsMeta.defaultChampionAuc;
  const championTestBrier =
    championRecord?.test_metrics_tuned.brier_score ?? dsMeta.defaultChampionBrier;

  const setHealthInfo = useChurnStore((s) => s.setHealthInfo);
  const setMetrics = useChurnStore((s) => s.setMetrics);
  const setPrediction = useChurnStore((s) => s.setPrediction);
  const setPredictError = useChurnStore((s) => s.setPredictError);

  useEffect(() => {
    const touchMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    let cachedWrap: HTMLElement | null = null;
    let cachedSlot: HTMLElement | null = null;
    let cachedStory: HTMLElement | null = null;
    let lastZ = '';
    let lastOp = -1;
    let lastClip = '';
    let lastActive: boolean | null = null;
    let syncRafId = 0;

    const getEls = () => {
      if (!cachedWrap || !cachedWrap.isConnected) {
        cachedWrap = document.getElementById('persistent-stage-wrapper');
      }
      if (!cachedSlot || !cachedSlot.isConnected) {
        cachedSlot = document.getElementById('card-slot');
      }
      if (!cachedStory || !cachedStory.isConnected) {
        cachedStory = document.getElementById('story');
      }
    };

    const applyStageWrapStyle = (nextZ: string, nextOp: number, nextClip: string) => {
      if (!cachedWrap) return;
      if (nextZ !== lastZ) {
        cachedWrap.style.zIndex = nextZ;
        lastZ = nextZ;
      }
      if (Math.abs(nextOp - lastOp) > 0.004 || (nextOp === 0 && lastOp !== 0) || (nextOp === 1 && lastOp !== 1)) {
        cachedWrap.style.opacity = String(nextOp);
        lastOp = nextOp;
      }
      if (nextClip !== lastClip) {
        cachedWrap.style.clipPath = nextClip;
        lastClip = nextClip;
      }
    };

    const syncStageVisibility = () => {
      syncRafId = 0;
      getEls();
      const store = useChurnStore.getState();
      const { transient } = store;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const cw = cachedWrap?.clientWidth || vw;
      const ch = cachedWrap?.clientHeight || vh;

      // Mobile renders an inline composited canvas inside #card-slot so touch scroll never jitters.
      if (!touchMobile && cachedSlot) {
        const sRect = cachedSlot.getBoundingClientRect();
        if (sRect.top < ch - 12 && sRect.bottom > 68 && sRect.width > 0 && sRect.height > 0) {
          transient.stageMode = 'simulator';
          transient.storyExit = 0;
          transient.slotRect = {
            left: sRect.left,
            top: sRect.top,
            right: sRect.right,
            bottom: sRect.bottom,
            width: sRect.width,
            height: sRect.height,
            cw,
            ch,
          };
          const topFade = Math.min(1, Math.max(0, (sRect.bottom - 68) / 48));
          const botFade = Math.min(1, Math.max(0, (ch - sRect.top - 12) / 48));
          const slotAlpha = Math.min(topFade, botFade);
          const clipTop = Math.max(64, Math.round(sRect.top + 1));
          const clipRight = Math.max(0, Math.round(cw - sRect.right + 1));
          const clipBottom = Math.max(0, Math.round(ch - sRect.bottom + 1));
          const clipLeft = Math.max(0, Math.round(sRect.left + 1));
          applyStageWrapStyle(
            '30',
            slotAlpha,
            `inset(${clipTop}px ${clipRight}px ${clipBottom}px ${clipLeft}px round 8px)`,
          );
          if (lastActive !== true) {
            lastActive = true;
            store.setStageActive(true);
          }
          return;
        }
      }

      transient.slotRect = null;

      if (cachedStory) {
        const stRect = cachedStory.getBoundingClientRect();
        // Dive downward under #geo Cobe globe before vanishing cleanly behind z-20
        if (stRect.bottom > ch * 0.22 && stRect.top < ch * 0.85) {
          transient.stageMode = 'story';
          const rawExit = Math.min(1, Math.max(0, (ch * 0.98 - stRect.bottom) / (ch * 0.72)));
          const easedExit = rawExit * rawExit * (3 - 2 * rawExit);
          transient.storyExit = easedExit;
          const fadeAlpha = rawExit < 0.56 ? 1 : Math.max(0, 1 - (rawExit - 0.56) / 0.42);
          applyStageWrapStyle('10', fadeAlpha, 'none');
          if (lastActive !== true) {
            lastActive = true;
            store.setStageActive(true);
          }
          return;
        }
      }

      transient.stageMode = 'hidden';
      transient.storyExit = 0;
      applyStageWrapStyle('10', 0, 'none');
      if (lastActive !== false) {
        lastActive = false;
        store.setStageActive(false);
      }
    };

    const scheduleSync = () => {
      if (!syncRafId) {
        syncRafId = requestAnimationFrame(syncStageVisibility);
      }
    };

    let slotObserver: ResizeObserver | null = null;
    const attachSlotObserver = () => {
      getEls();
      if (cachedSlot && typeof ResizeObserver !== 'undefined') {
        slotObserver = new ResizeObserver(scheduleSync);
        slotObserver.observe(cachedSlot);
      }
    };
    attachSlotObserver();

    if (touchMobile) {
      lenisRef.current = null;
      window.addEventListener('scroll', scheduleSync, { passive: true });
      window.addEventListener('resize', scheduleSync, { passive: true });
      syncStageVisibility();

      return () => {
        if (syncRafId) cancelAnimationFrame(syncRafId);
        slotObserver?.disconnect();
        window.removeEventListener('scroll', scheduleSync);
        window.removeEventListener('resize', scheduleSync);
      };
    }

    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
      scheduleSync();
    };
    lenis.on('scroll', onLenisScroll);

    const rafCallback = () => {
      lenis.raf(performance.now());
      ScrollTrigger.update();
      if (lenis.velocity !== 0) {
        syncStageVisibility();
      }
    };
    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    syncStageVisibility();

    return () => {
      if (syncRafId) cancelAnimationFrame(syncRafId);
      slotObserver?.disconnect();
      gsap.ticker.remove(rafCallback);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const dsSnapshot = activeDatasetId;
    let retryTimer = 0;

    const loadBootData = () => {
      Promise.allSettled([
        getHealth(dsSnapshot, controller.signal).then((h) => {
          if (useChurnStore.getState().activeDatasetId !== dsSnapshot) return;
          setHealthInfo(
            h.inference_mode,
            h.playable_models,
            h.champion_model_id,
            h.available_datasets,
          );
        }),
        getBenchmarkMetrics(dsSnapshot, controller.signal).then((m) => {
          if (useChurnStore.getState().activeDatasetId !== dsSnapshot) return;
          setMetrics(m);
          requestAnimationFrame(() => ScrollTrigger.refresh());
        }),
      ]).then((results) => {
        const failed = results.some((r) => r.status === 'rejected');
        if (failed && !controller.signal.aborted && retryTimer === 0) {
          retryTimer = window.setTimeout(loadBootData, 1400);
        }
      });
    };

    loadBootData();

    return () => {
      window.clearTimeout(retryTimer);
      controller.abort();
    };
  }, [activeDatasetId, setHealthInfo, setMetrics]);

  useEffect(() => {
    const seq = ++predictSeqRef.current;
    const dsSnapshot = activeDatasetId;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const payload = isCreditCustomer(customer)
        ? {
            ...customer,
            dataset_id: 'us_credit' as const,
            model_id: activeModelId,
            use_optimal_threshold: useOptimalThreshold,
          }
        : {
            ...customer,
            dataset_id: 'eu_retail' as const,
            model_id: activeModelId,
            use_optimal_threshold: useOptimalThreshold,
          };

      predictCustomer(payload, controller.signal)
        .then((res) => {
          if (
            seq === predictSeqRef.current &&
            useChurnStore.getState().activeDatasetId === dsSnapshot
          ) {
            setPrediction(res);
          }
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === 'AbortError') return;
          if (
            seq === predictSeqRef.current &&
            useChurnStore.getState().activeDatasetId === dsSnapshot
          ) {
            setPredictError(err instanceof Error ? err.message : 'Unable to reach prediction API.');
          }
        });
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    activeDatasetId,
    customer,
    activeModelId,
    useOptimalThreshold,
    predictNonce,
    setPrediction,
    setPredictError,
  ]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (modalOpen) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }
    return () => {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    };
  }, [modalOpen]);

  const handleJumpTo = useCallback((selector: string) => {
    const target = document.querySelector(selector);
    if (!target) return;
    const headerOffset = selector === '#story' ? 0 : -72;
    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.scrollTo(target as HTMLElement, { offset: headerOffset, duration: 1.05 });
    } else {
      const top =
        selector === '#story'
          ? 0
          : Math.max(0, target.getBoundingClientRect().top + window.scrollY + headerOffset);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="relative min-h-screen bg-[var(--bg-void)] text-[var(--ink-primary)]">
      <div className="blueprint-grid-backdrop" aria-hidden="true" />
      <InteractiveDotGrid />
      <AmbientWaves />
      <div className="film-grain-overlay" aria-hidden="true" />
      <ClickSpark />
      <BrassTargetCursor />

      <VaultPreloader />
      <TopUtilityBar onJumpTo={handleJumpTo} />
      <ScrollProgressBar />
      <VivaQuickNav onJumpTo={handleJumpTo} />

      <WebGLErrorBoundary fallback={null}>
        <PersistentStage />
      </WebGLErrorBoundary>

      <main className="no-print relative z-20">
        {/* Act 1: Pinned 5-Layer 3D Card Scroll Story */}
        <ScrollStorySection onJumpTo={handleJumpTo} />

        {/* Act 2: Regional Risk & Cobe 3D Globe */}
        <GeoSection />

        <ScrollVelocity key={`ticker-${activeDatasetId}`} items={dsMeta.tickerItems} />

        {/* Act 3: Account Analyzer, 8-Model Switcher, Live 3D Card Dock & What-If */}
        <section
          id="simulator"
          className="relative z-20 mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20 lg:py-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <EditorialEyebrow>Part 03 · Account Analyzer</EditorialEyebrow>
              <SplitTextReveal
                as="h2"
                lines={['Test an account']}
                className="section-heading mt-2 text-[var(--ink-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DatasetSwitcherPill layoutPrefix="sim" />
              <PersonaChips />
            </div>
          </div>

          <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <CustomerForm />
            </div>
            <div className="min-w-0 lg:sticky lg:top-20 lg:col-span-5">
              <RiskVerdictPanel />
            </div>
          </div>

          <WhatIfPanel />
        </section>

        {/* Act 4: 50 Held-Out Accounts Batch Scorer & CSV Upload */}
        <BatchCohortPanel onJumpTo={handleJumpTo} />

        {/* Act 5: Eight-Model Benchmark Comparison */}
        <section
          id="benchmark"
          className="relative z-20 mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <EditorialEyebrow>Part 05 · Eight Algorithms</EditorialEyebrow>
              <SplitTextReveal
                as="h2"
                lines={['How the eight models compare']}
                className="section-heading mt-2 text-[var(--ink-primary)]"
              />
              <BlurText
                key={`bench-sub-${activeDatasetId}`}
                text={`${dsMeta.testRows.toLocaleString('en-US')} unseen holdout accounts evaluated with 5-fold CV and tuned thresholds.`}
                className="mt-2 max-w-[56ch] text-sm text-[var(--ink-secondary)]"
              />
            </div>

            <TrueFocus
              key={`bench-focus-${activeDatasetId}`}
              items={[
                `${dsMeta.trainRows.toLocaleString('en-US')}/${dsMeta.testRows.toLocaleString('en-US')} Split`,
                '5-Fold CV',
                `${championTestAuc.toFixed(4)} Test AUC`,
                `${championTestBrier.toFixed(4)} Brier`,
              ]}
            />
          </div>

          <div className="space-y-6">
            <AnimatedContent>
              <PipelineStepper />
            </AnimatedContent>
            <AnimatedContent delay={0.04}>
              <AblationBanner />
            </AnimatedContent>
            <AnimatedContent delay={0.045}>
              <CourseInsightsBento />
            </AnimatedContent>
            <AnimatedContent delay={0.05}>
              <BenchmarkTable />
            </AnimatedContent>
            <div className="grid gap-6 lg:grid-cols-2">
              <AnimatedContent delay={0.05}>
                <MultiRocChart />
              </AnimatedContent>
              <AnimatedContent delay={0.1}>
                <ConfusionMatrixCard />
              </AnimatedContent>
            </div>
          </div>
        </section>

        {/* Act 6: Saved Scenarios + Editorial Footer */}
        <HistoryStrip onJumpTo={handleJumpTo} />

        <footer className="relative z-20 mx-auto max-w-7xl border-t border-[var(--line-subtle)] px-4 pt-12 pb-28 sm:px-6 lg:pb-14">
          <div className="py-6">
            <VariableProximity
              text="AEGISCHURN"
              className="font-display text-4xl font-bold tracking-tight sm:text-7xl lg:text-8xl"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line-subtle)] pt-6 text-xs text-[var(--ink-secondary)]">
            <span>{PROJECT_CREDIT_LINE}</span>
            <span className="font-mono-tabular text-[var(--ink-secondary)]">
              Dataset: {dsMeta.csvFileName}{' '}
              <span className="whitespace-nowrap">
                ({dsMeta.totalRows.toLocaleString('en-US')} rows, 0 nulls)
              </span>
            </span>
          </div>
        </footer>
      </main>

      <PrintReport />
    </div>
  );
}

export default App;
