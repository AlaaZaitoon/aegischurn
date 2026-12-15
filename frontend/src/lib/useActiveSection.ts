import { useEffect, useState } from 'react';

/**
 * Track which section anchor is currently active near the upper viewport probe line.
 */
export function useActiveSection(targets: readonly string[], defaultTarget: string): [string, (target: string) => void] {
  const [activeTarget, setActiveTarget] = useState<string>(defaultTarget);

  useEffect(() => {
    let rafId = 0;
    const elements: { selector: string; el: Element | null }[] = targets.map((selector) => ({
      selector,
      el: document.querySelector(selector),
    }));

    const updateActive = () => {
      rafId = 0;
      const probeY = window.innerHeight * 0.35;
      let current = targets[0] ?? defaultTarget;
      for (const entry of elements) {
        if (!entry.el || !entry.el.isConnected) {
          entry.el = document.querySelector(entry.selector);
        }
        if (!entry.el) continue;
        if (entry.el.getBoundingClientRect().top <= probeY) {
          current = entry.selector;
        }
      }
      setActiveTarget((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [targets, defaultTarget]);

  return [activeTarget, setActiveTarget];
}
