import { useEffect, useRef } from 'react';

interface ScrollVelocityProps {
  items: string[];
  baseSpeedPxPerSec?: number;
}

export function ScrollVelocity({ items, baseSpeedPxPerSec = 36 }: ScrollVelocityProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let offset = 0;
    let lastScrollY = window.scrollY;
    let scrollBoost = 0;
    let direction = 1;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curY = window.scrollY;
      const dy = curY - lastScrollY;
      lastScrollY = curY;

      if (Math.abs(dy) > 0.2) {
        direction = dy > 0 ? 1 : -1;
        scrollBoost = Math.min(280, scrollBoost + Math.abs(dy) * 2.2);
      }
      scrollBoost *= 0.92;

      const halfWidth = track.scrollWidth / 2 || 1200;
      const velocity = (baseSpeedPxPerSec + scrollBoost) * direction;
      offset -= velocity * dt;

      if (offset <= -halfWidth) offset += halfWidth;
      if (offset >= 0) offset -= halfWidth;

      track.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [baseSpeedPxPerSec]);

  const phrase = items.join('  ·  ') + '  ·  ';

  return (
    <div
      aria-hidden="true"
      className="no-print relative z-20 overflow-hidden border-y border-[var(--line-subtle)] bg-[var(--bg-vault)]/70 py-3"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center whitespace-nowrap font-mono-tabular text-xs tracking-widest uppercase text-[var(--ink-secondary)] will-change-transform"
      >
        <span className="pr-4">{phrase}</span>
        <span className="pr-4">{phrase}</span>
      </div>
    </div>
  );
}
