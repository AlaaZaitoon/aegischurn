import { useEffect, useState } from 'react';
import { useChurnStore } from '../../stores/useChurnStore';
import { SplitFlapText } from '../motion/SplitFlapText';

export function VaultPreloader() {
  const sceneCompiled = useChurnStore((s) => s.sceneCompiled);
  const bootReady = useChurnStore((s) => s.bootReady);
  const setBootReady = useChurnStore((s) => s.setBootReady);
  const [fontsReady, setFontsReady] = useState(false);
  const [percent, setPercent] = useState(12);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    const readyPromise = document.fonts?.ready ?? Promise.resolve();
    readyPromise.then(() => {
      if (active) setFontsReady(true);
    });
    // Safety fallback timeout so offline preloader can never hang
    const fallbackTimer = window.setTimeout(() => {
      if (active) setFontsReady(true);
    }, 1200);
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    const target = sceneCompiled && fontsReady ? 100 : fontsReady ? 78 : 48;
    const interval = window.setInterval(() => {
      setPercent((prev) => {
        if (prev >= target) {
          if (target === 100 && !bootReady) {
            setBootReady(true);
          }
          return prev;
        }
        return Math.min(target, prev + (target === 100 ? 11 : 7));
      });
    }, 35);
    return () => window.clearInterval(interval);
  }, [sceneCompiled, fontsReady, bootReady, setBootReady]);

  useEffect(() => {
    if (!bootReady) return;
    const timer = window.setTimeout(() => setDismissed(true), 680);
    return () => window.clearTimeout(timer);
  }, [bootReady]);

  if (dismissed) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-void)] transition-transform duration-700"
      style={{
        transform: bootReady ? 'translateY(-100%)' : 'translateY(0%)',
        transitionTimingFunction: 'var(--ease-expo)',
        pointerEvents: bootReady ? 'none' : 'auto',
      }}
      aria-hidden={bootReady}
    >
      <div className="flex flex-col items-center gap-4">
        <SplitFlapText text="AEGISCHURN BENCHMARK" size="sm" />
        <div className="font-mono-tabular text-5xl font-bold tracking-tight text-[var(--metal-brass)]">
          {String(percent).padStart(3, '0')}%
        </div>
        <div className="h-[2px] w-48 overflow-hidden rounded-full bg-[var(--bg-plate)]">
          <div
            className="h-full bg-[var(--metal-brass)] transition-all duration-150"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
