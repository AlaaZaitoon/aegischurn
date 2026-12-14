import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Volume2, VolumeX } from 'lucide-react';
import { playMetallicHover, playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import { ShinyText } from '../motion/ShinyText';
import { DatasetSwitcherPill } from './DatasetSwitcherPill';
import { VIVA_NAV_LINKS } from './VivaQuickNav';

interface TopUtilityBarProps {
  onJumpTo: (selector: string) => void;
}

export function TopUtilityBar({ onJumpTo }: TopUtilityBarProps) {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const inferenceMode = useChurnStore((s) => s.inferenceMode);
  const playableModels = useChurnStore((s) => s.playableModels);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const toggleSfx = useChurnStore((s) => s.toggleSfx);
  const [activeTarget, setActiveTarget] = useState<string>('#story');

  useEffect(() => {
    const ids = VIVA_NAV_LINKS.map((l) => l.target);
    const updateActive = () => {
      const probeY = window.innerHeight * 0.35;
      let current = ids[0];
      for (const selector of ids) {
        const el = document.querySelector(selector);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          current = selector;
        }
      }
      setActiveTarget((prev) => (prev === current ? prev : current));
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    return () => window.removeEventListener('scroll', updateActive);
  }, []);

  const statusText =
    inferenceMode === 'joblib_full'
      ? `${playableModels.length} Models Ready`
      : `Portable Mode (${playableModels.length} Models)`;

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-40 border-b border-[var(--line-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="2"
              width="24"
              height="24"
              rx="6"
              stroke="#C8A46E"
              strokeWidth="1.5"
            />
            <path d="M8 19L14 7L20 19H17.2L14 12.2L10.8 19H8Z" fill="#F2F0EC" />
            <circle cx="14" cy="18" r="1.6" fill="#C8A46E" />
          </svg>
          <span className="font-display text-sm font-bold tracking-tight sm:text-base">
            <ShinyText>AEGISCHURN</ShinyText>
          </span>
          <span className="hidden items-center gap-1.5 rounded-full border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-0.5 text-xs font-mono-tabular text-[var(--ink-secondary)] xl:inline-flex">
            <Activity className="h-3 w-3 text-[var(--risk-low)]" />
            {statusText}
          </span>
          <div className="hidden md:block">
            <DatasetSwitcherPill layoutPrefix="topbar" />
          </div>
        </div>

        <nav
          aria-label="Quick section navigation"
          className="hidden items-center gap-0.5 rounded-full border border-[var(--line-subtle)] bg-[var(--bg-void)]/80 px-1.5 py-1 lg:flex"
        >
          {VIVA_NAV_LINKS.map((item) => {
            const active = activeTarget === item.target;
            const navLabel =
              item.target === '#geo' && activeDatasetId === 'us_credit' ? 'Tiers' : item.label;
            return (
              <button
                key={item.target}
                type="button"
                data-cursor-label="JUMP"
                onMouseEnter={() => playMetallicHover(sfxEnabled)}
                onClick={() => {
                  playSwitch(sfxEnabled);
                  setActiveTarget(item.target);
                  onJumpTo(item.target);
                }}
                className={`relative whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="top-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full border border-[var(--metal-brass)]/70 bg-[var(--bg-plate)] shadow-[0_0_12px_rgba(200,164,110,0.18)]"
                  />
                )}
                <span className="relative z-10">{navLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="md:hidden">
            <DatasetSwitcherPill layoutPrefix="topbar-mob" compact />
          </div>
          <button
            type="button"
            data-cursor-label="SFX"
            onClick={() => {
              const nextEnabled = !sfxEnabled;
              toggleSfx();
              if (nextEnabled) playSwitch(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs font-mono-tabular transition-colors ${
              sfxEnabled
                ? 'border-[var(--metal-brass)]/60 bg-[var(--bg-plate)] text-[var(--ink-primary)]'
                : 'border-[var(--line-subtle)] bg-[var(--bg-plate)] text-[var(--ink-secondary)] hover:border-[var(--line-active)] hover:text-[var(--ink-primary)]'
            }`}
            aria-label={sfxEnabled ? 'Mute interface audio' : 'Enable interface audio'}
          >
            {sfxEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[var(--metal-brass)]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            )}
            <span className="hidden sm:inline">SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpTo('#simulator')}
            className="rounded-[var(--radius-control)] bg-[var(--metal-brass)] px-2.5 py-1.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[var(--metal-champagne)] lg:hidden"
          >
            <span className="hidden sm:inline">Test an account</span>
            <span className="sm:hidden">Test</span>
          </button>
        </div>
      </div>
    </header>
  );
}
