import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDown } from 'lucide-react';
import { DATASET_UI_META } from '../../config/datasets';
import { isCoarsePointerDevice } from '../../lib/deviceProfile';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import { BlurText } from '../motion/BlurText';
import { RotatingText } from '../motion/RotatingText';
import { ShinyText } from '../motion/ShinyText';
import { SpecularButton } from '../motion/SpecularButton';
import { SplitTextReveal } from '../motion/SplitTextReveal';
import { StarBorder } from '../motion/StarBorder';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ScrollStorySectionProps {
  onJumpTo: (selector: string) => void;
}

export function ScrollStorySection({ onJumpTo }: ScrollStorySectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tickRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const metrics = useChurnStore((s) => s.metrics);
  const dsMeta = DATASET_UI_META[activeDatasetId];
  const callouts = dsMeta.callouts;
  const championAuc =
    metrics?.models.reduce((best, m) => Math.max(best, m.test_metrics_tuned.roc_auc), 0) ??
    dsMeta.defaultChampionAuc;

  useGSAP(
    () => {
      if (!stageRef.current || !sectionRef.current) {
        return;
      }

      const transient = useChurnStore.getState().transient;
      const isCompact = window.innerWidth < 768;
      const isTouchResponsive = isCompact || isCoarsePointerDevice();
      const trackDistance = isCompact ? 2600 : 4000;

      // Keep camera closer and card slightly squarer at y=0 on mobile for razor-sharp initial text
      const initCamX = 0;
      const initCamY = 0;
      const initCamZ = isCompact ? 6.55 : 7.25;

      transient.camPos = [initCamX, initCamY, initCamZ];
      transient.camTarget = [0, 0, 0];
      transient.cardRot = isCompact ? [-0.02, -0.07, 0.01] : [-0.05, -0.2, 0.02];
      transient.explodeFactor = 0;

      // Proxy plain object mutated smoothly by scrubbed GSAP keyframes along one open 3/4 oblique corridor
      const rig = {
        explode: 0,
        cx: initCamX,
        cy: initCamY,
        cz: initCamZ,
        tx: 0,
        ty: 0,
        tz: 0,
        rx: isCompact ? -0.02 : -0.05,
        ry: isCompact ? -0.07 : -0.2,
        rz: isCompact ? 0.01 : 0.02,
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          pin: true,
          scrub: isTouchResponsive ? 0.16 : 0.75,
          start: 'top top',
          end: `+=${trackDistance}`,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            transient.storyProgress = p;
            transient.explodeFactor = rig.explode;
            transient.camPos = [rig.cx, rig.cy, rig.cz];
            transient.camTarget = [rig.tx, rig.ty, rig.tz];
            transient.cardRot = [rig.rx, rig.ry, rig.rz];

            const activeIdx = p < 0.16 ? 0 : p < 0.36 ? 1 : p < 0.52 ? 2 : p < 0.74 ? 3 : p < 0.89 ? 4 : 5;
            transient.activeLayer = activeIdx;

            if (progressFillRef.current) {
              progressFillRef.current.style.transform = `scaleY(${Math.max(0.04, p)})`;
            }
            tickRefs.current.forEach((el, idx) => {
              if (!el) return;
              const active = idx === Math.max(0, activeIdx - 1);
              el.style.color = active ? '#C8A46E' : '#5E5C56';
              el.style.borderColor = active ? '#C8A46E' : 'rgba(242,240,236,0.12)';
            });
          },
        },
      });

      // Set initial callout DOM states hidden with subtle recessed depth scale
      calloutRefs.current.forEach((el) => {
        if (el) gsap.set(el, { opacity: 0, y: 28, scale: 0.96 });
      });

      // Beat 0 -> 0.15: Hero exits & card tilts open along true 3/4 oblique showcase corridor
      tl.to(
        rig,
        {
          explode: 0.28,
          cx: isCompact ? 1.85 : 3.1,
          cy: isCompact ? 0.45 : 0.55,
          cz: isCompact ? 7.5 : 6.5,
          tx: isCompact ? -0.05 : -0.2,
          ty: isCompact ? -0.22 : 0.18,
          tz: 0,
          rx: isCompact ? 0.1 : 0.06,
          ry: isCompact ? -0.44 : -0.38,
          rz: 0.01,
          duration: 15,
        },
        0,
      );
      if (heroRef.current) {
        tl.to(heroRef.current, { opacity: 0, y: -40, duration: 10, ease: 'power2.out' }, 0);
      }
      if (cueRef.current) {
        tl.to(cueRef.current, { opacity: 0, duration: 7 }, 0);
      }

      // Beat 0.15 -> 0.35 (Callout 1): Full 5-layer isometric stepped fan
      tl.to(
        rig,
        {
          explode: 1.0,
          cx: isCompact ? 2.55 : 4.15,
          cy: isCompact ? 0.72 : 0.75,
          cz: isCompact ? 7.95 : 6.25,
          tx: isCompact ? 0.0 : -0.52,
          ty: isCompact ? -0.28 : 0.22,
          tz: 0,
          rx: isCompact ? 0.14 : 0.05,
          ry: isCompact ? -0.56 : -0.46,
          rz: 0,
          duration: 20,
        },
        15,
      );
      if (calloutRefs.current[0]) {
        tl.to(calloutRefs.current[0], { opacity: 1, y: 0, scale: 1, duration: 4.5, ease: 'power2.out' }, 11);
        tl.to(calloutRefs.current[0], { opacity: 0, y: -16, scale: 0.98, duration: 4 }, 30);
      }

      // Beat 0.35 -> 0.55 (Callout 2): Layer 2 Brass EMV Chip & conductive traces
      tl.to(
        rig,
        {
          explode: 1.0,
          cx: isCompact ? 2.35 : 3.55,
          cy: isCompact ? 0.58 : 0.45,
          cz: isCompact ? 7.75 : 5.35,
          tx: isCompact ? 0.08 : 0.76,
          ty: isCompact ? -0.24 : 0.28,
          tz: 0.42,
          rx: isCompact ? 0.12 : 0.04,
          ry: isCompact ? -0.52 : -0.36,
          rz: 0,
          duration: 20,
        },
        35,
      );
      if (calloutRefs.current[1]) {
        tl.to(calloutRefs.current[1], { opacity: 1, y: 0, scale: 1, duration: 4.5, ease: 'power2.out' }, 32);
        tl.to(calloutRefs.current[1], { opacity: 0, y: -16, scale: 0.98, duration: 4 }, 48);
      }

      // Beat 0.55 -> 0.75 (Callout 3): Layer 3 Copper NFC Coil & 4 Product Nodes
      tl.to(
        rig,
        {
          explode: 1.0,
          cx: isCompact ? 2.45 : 3.45,
          cy: isCompact ? 0.48 : -0.05,
          cz: isCompact ? 7.65 : 5.15,
          tx: isCompact ? 0.02 : -0.42,
          ty: isCompact ? -0.26 : 0.15,
          tz: 0,
          rx: isCompact ? 0.14 : 0.03,
          ry: isCompact ? -0.6 : -0.44,
          rz: 0,
          duration: 20,
        },
        55,
      );
      if (calloutRefs.current[2]) {
        tl.to(calloutRefs.current[2], { opacity: 1, y: 0, scale: 1, duration: 4.5, ease: 'power2.out' }, 50);
        tl.to(calloutRefs.current[2], { opacity: 0, y: -16, scale: 0.98, duration: 4 }, 71);
      }

      // Beat 0.75 -> 0.90 (Callout 4): Layer 4 AI Core Prism & 8 Orbital Cubes
      tl.to(
        rig,
        {
          explode: 1.0,
          cx: isCompact ? 2.25 : 3.4,
          cy: isCompact ? 0.4 : -0.32,
          cz: isCompact ? 7.55 : 4.85,
          tx: isCompact ? 0.05 : 0.78,
          ty: isCompact ? -0.25 : 0.02,
          tz: -0.48,
          rx: isCompact ? 0.11 : 0.04,
          ry: isCompact ? -0.58 : -0.5,
          rz: 0,
          duration: 15,
        },
        75,
      );
      if (calloutRefs.current[3]) {
        tl.to(calloutRefs.current[3], { opacity: 1, y: 0, scale: 1, duration: 4.5, ease: 'power2.out' }, 73);
        tl.to(calloutRefs.current[3], { opacity: 0, y: -16, scale: 0.98, duration: 4 }, 86);
      }

      // Beat 0.90 -> 1.00 (Callout 5): Crisp Reassembly before exiting #story
      tl.to(
        rig,
        { explode: 0, cx: 0, cy: 0, cz: isCompact ? 6.9 : 5.9, tx: 0, ty: 0, tz: 0, rx: -0.05, ry: 0.16, rz: 0, duration: 10 },
        90,
      );
      if (calloutRefs.current[4]) {
        tl.to(calloutRefs.current[4], { opacity: 1, y: 0, scale: 1, duration: 4.5, ease: 'power2.out' }, 88);
      }
    },
    { scope: sectionRef },
  );

  return (
    <section id="story" ref={sectionRef} className="relative z-20">
      <div ref={stageRef} className="relative h-[100svh] min-h-[580px] w-full overflow-hidden md:h-[100dvh] md:min-h-[600px]">
        {/* Hero Arrival Overlay (0% -> 14%) */}
        <div
          ref={heroRef}
          className="pointer-events-none absolute inset-0 mx-auto flex max-w-7xl items-start px-4 pt-[74px] md:items-center md:px-8 md:pt-12"
        >
          <div className="pointer-events-auto max-w-[440px]">
            <span className="eyebrow-tag block whitespace-nowrap text-[11px] tracking-[0.06em] sm:text-xs sm:tracking-[0.1em]">
              <ShinyText>Part 01 · HUE AI · IS Dept (ML)</ShinyText>
            </span>
            <SplitTextReveal
              key={`title-${activeDatasetId}`}
              as="h1"
              lines={dsMeta.heroTitle}
              className="hero-headline mt-2 sm:mt-3 text-[var(--ink-primary)]"
            />
            <BlurText
              key={`summary-${activeDatasetId}`}
              text={dsMeta.heroSummary}
              className="mt-2.5 sm:mt-4 max-w-[46ch] text-[13px] leading-snug sm:text-base sm:leading-normal text-[var(--ink-secondary)]"
            />

            <div className="mt-3 sm:mt-6 flex flex-wrap gap-1.5 sm:gap-3 font-mono-tabular text-[11px] sm:text-xs">
              <div className="vault-glass glare-hover-surface relative overflow-hidden rounded-full px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[var(--ink-primary)]">
                {dsMeta.totalRows.toLocaleString('en-US')} Accounts
              </div>
              <div className="vault-glass glare-hover-surface relative overflow-hidden rounded-full px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[var(--ink-primary)]">
                8 ML Models
              </div>
              <div className="vault-glass glare-hover-surface relative overflow-hidden rounded-full px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[var(--metal-brass)]">
                {championAuc.toFixed(4)} Champion AUC
              </div>
              <div className="vault-glass glare-hover-surface relative flex h-[28px] w-[228px] sm:h-[30px] sm:w-[244px] items-center justify-center overflow-hidden rounded-full px-2.5 sm:px-3.5 text-[var(--ink-secondary)]">
                <RotatingText key={`rot-${activeDatasetId}`} texts={dsMeta.heroRotatingFacts} />
              </div>
            </div>
          </div>
        </div>

        {/* Centered Scroll Cue on mobile, bottom-left on desktop */}
        <div
          ref={cueRef}
          className="pointer-events-none absolute inset-x-0 bottom-[66px] flex justify-center sm:inset-x-auto sm:bottom-20 sm:left-8 sm:justify-start"
        >
          <div className="flex items-center gap-2 whitespace-nowrap text-xs font-mono-tabular text-[var(--ink-secondary)]">
            <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[var(--metal-brass)]" />
            <span>Scroll to open the card</span>
          </div>
        </div>

        {/* Non-Colliding Outer-Rail Frosted Callout Cards (center 44% stays completely clear for 3D scene) */}
        {callouts.map((callout, idx) => {
          const posClass =
            callout.side === 'left'
              ? 'bottom-[68px] left-4 right-4 sm:right-auto sm:top-1/2 sm:bottom-auto sm:left-8 sm:-translate-y-1/2 sm:max-w-[340px]'
              : callout.side === 'right'
                ? 'bottom-[68px] left-4 right-4 sm:left-auto sm:top-1/2 sm:bottom-auto sm:right-14 sm:-translate-y-1/2 sm:max-w-[340px]'
                : 'bottom-[68px] left-4 right-4 sm:bottom-20 sm:left-8 sm:right-auto sm:max-w-[400px]';

          return (
            <div
              key={callout.id}
              ref={(el) => {
                calloutRefs.current[idx] = el;
              }}
              className={`vault-glass glare-hover-surface pointer-events-auto absolute z-20 overflow-hidden p-4 sm:p-5 ${posClass}`}
              style={{ boxShadow: 'inset 3px 0 0 0 #C8A46E, var(--specular-top)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow-tag text-[11px] font-semibold text-[var(--metal-brass)]">
                  {callout.layer}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--metal-brass)]/45 bg-[var(--bg-plate)] px-2.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[var(--metal-champagne)]">
                  0{idx + 1} / 05
                </span>
              </div>
              <h2 className="mt-2 font-display text-[19px] leading-snug sm:text-xl font-bold text-[var(--ink-primary)]">
                {callout.title}
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed sm:text-sm text-[var(--ink-primary)]/85">
                {callout.body}
              </p>
              {callout.id === 'callout-5' && (
                <div className="mt-3 sm:mt-4">
                  <StarBorder>
                    <SpecularButton
                      className="min-h-[40px] w-full sm:w-auto"
                      data-cursor-label="ANALYZER"
                      data-cursor-sound="primary"
                      onClick={() => {
                        playSwitch(sfxEnabled);
                        onJumpTo('#simulator');
                      }}
                    >
                      Open risk analyzer
                    </SpecularButton>
                  </StarBorder>
                </div>
              )}
            </div>
          );
        })}

        {/* Vertical Layer Progress Rail (desktop right edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col items-center gap-2 lg:flex"
        >
          <div className="relative h-44 w-[2px] overflow-hidden rounded-full bg-[var(--bg-plate)]">
            <div
              ref={progressFillRef}
              className="h-full w-full origin-top bg-[var(--metal-brass)]"
              style={{ transform: 'scaleY(0.04)' }}
            />
          </div>
          <div className="mt-1 flex flex-col gap-1.5 font-mono-tabular text-[10px]">
            {['01', '02', '03', '04', '05'].map((num, i) => (
              <div
                key={num}
                ref={(el) => {
                  tickRefs.current[i] = el;
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--line-subtle)] text-[var(--ink-muted)] transition-colors"
              >
                {num}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
