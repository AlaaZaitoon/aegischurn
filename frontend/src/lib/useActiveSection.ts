import { useEffect, useState } from 'react';

/**
 * Track which section anchor is currently active near the upper viewport probe line.
 */
export function useActiveSection(targets: readonly string[], defaultTarget: string): [string, (target: string) => void] {
  const [activeTarget, setActiveTarget] = useState<string>(defaultTarget);

  useEffect(() => {
    const updateActive = () => {
      const probeY = window.innerHeight * 0.35;
      let current = targets[0] ?? defaultTarget;
      for (const selector of targets) {
        const el = document.querySelector(selector);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= probeY) {
          current = selector;
        }
      }
      setActiveTarget((prev) => (prev === current ? prev : current));
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    return () => window.removeEventListener('scroll', updateActive);
  }, [targets, defaultTarget]);

  return [activeTarget, setActiveTarget];
}
