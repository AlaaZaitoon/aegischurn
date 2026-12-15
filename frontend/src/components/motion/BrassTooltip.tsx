import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface BrassTooltipProps {
  content: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Lightweight Brushed Brass spring tooltip supporting both desktop hover and touch tap.
 */
export function BrassTooltip({ content, children, className = '' }: BrassTooltipProps) {
  const tooltipId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [coords, setCoords] = useState<{ x: number; y: number; placeAbove: boolean } | null>(null);
  const [pinnedByTap, setPinnedByTap] = useState(false);

  const measureCoords = useCallback(() => {
    const el = anchorRef.current;
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const clampedX = Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width * 0.5));
    const placeAbove = rect.top > 92;
    const y = placeAbove ? rect.top - 8 : rect.bottom + 8;
    return { x: clampedX, y, placeAbove };
  }, []);

  const openTooltip = useCallback(() => {
    const next = measureCoords();
    if (next) setCoords(next);
  }, [measureCoords]);

  const closeTooltip = useCallback(() => {
    setPinnedByTap(false);
    setCoords(null);
  }, []);

  useEffect(() => {
    if (!coords) return;
    const handleOutside = (e: PointerEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        closeTooltip();
      }
    };
    const handleDismiss = () => closeTooltip();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTooltip();
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('scroll', handleDismiss, { passive: true, capture: true });
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('scroll', handleDismiss, { capture: true });
      window.removeEventListener('keydown', handleKey);
    };
  }, [coords, closeTooltip]);

  return (
    <span
      ref={anchorRef}
      tabIndex={0}
      role="button"
      aria-expanded={Boolean(coords)}
      aria-describedby={coords ? tooltipId : undefined}
      onMouseEnter={() => {
        if (!pinnedByTap) openTooltip();
      }}
      onMouseLeave={() => {
        if (!pinnedByTap) closeTooltip();
      }}
      onFocus={() => {
        openTooltip();
      }}
      onBlur={() => {
        if (!pinnedByTap) closeTooltip();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (coords && pinnedByTap) {
          closeTooltip();
        } else {
          setPinnedByTap(true);
          openTooltip();
        }
      }}
      className={`inline-flex items-center ${className}`}
    >
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {coords && (
              <motion.div
                id={tooltipId}
                role="tooltip"
                initial={
                  reduced ? { opacity: 1 } : { opacity: 0, y: coords.placeAbove ? 4 : -4, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced ? { opacity: 0 } : { opacity: 0, y: coords.placeAbove ? 2 : -2, scale: 0.97 }
                }
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                style={{
                  left: coords.x,
                  top: coords.y,
                  transform: coords.placeAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)',
                }}
                className="pointer-events-none fixed z-[200] max-w-[240px] rounded-[var(--radius-control)] border border-[var(--metal-brass)]/70 bg-[#141417]/95 px-2.5 py-1.5 text-center font-mono-tabular text-[11px] leading-snug text-[#F2F0EC] shadow-xl backdrop-blur-md"
              >
                {content}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </span>
  );
}
