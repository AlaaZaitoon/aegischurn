import { useEffect, useRef } from 'react';

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let rafId = 0;

    const recalcBounds = () => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      paint();
    };

    const paint = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const pct = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      el.style.transform = `scaleX(${pct.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(paint);
      }
    };

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalcBounds) : null;
    ro?.observe(document.documentElement);

    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', recalcBounds, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', recalcBounds);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed top-16 left-0 right-0 z-40 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#C8A46E]/60 via-[#DFC498] to-[#C8A46E]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
