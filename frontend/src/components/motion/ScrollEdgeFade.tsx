import { useEffect, useState, type RefObject } from 'react';

interface ScrollEdgeFadeProps {
  scrollRef: RefObject<HTMLElement | null>;
  className?: string;
}

/**
 * Multi-layered frosted edge dissolve that fades out cleanly when scrolled to the bottom.
 */
export function ScrollEdgeFade({ scrollRef, className = '' }: ScrollEdgeFadeProps) {
  const [bottomStrength, setBottomStrength] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => {
      const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
      const ratio = el.scrollHeight <= el.clientHeight + 2 ? 0 : Math.min(1, Math.max(0, remaining / 44));
      setBottomStrength(Number(ratio.toFixed(2)));
    };

    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);

    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [scrollRef]);

  if (bottomStrength <= 0.02) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none sticky right-0 bottom-0 left-0 z-20 -mt-12 h-12 w-full transition-opacity duration-200 ${className}`}
      style={{
        opacity: bottomStrength,
        background:
          'linear-gradient(to bottom, rgba(18, 18, 20, 0) 0%, rgba(18, 18, 20, 0.72) 55%, rgba(18, 18, 20, 0.96) 100%)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
        maskImage: 'linear-gradient(to bottom, transparent 0%, #000 75%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 75%)',
      }}
    />
  );
}
