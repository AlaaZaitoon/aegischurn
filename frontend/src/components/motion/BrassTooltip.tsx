import { useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface BrassTooltipProps {
  content: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Lightweight Brushed Brass spring tooltip rendered safely inside portal below the custom cursor.
 */
export function BrassTooltip({ content, children, className = '' }: BrassTooltipProps) {
  const tooltipId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  const openTooltip = () => {
    const el = anchorRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const clampedX = Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width * 0.5));
    const preferTop = rect.top > 76 ? rect.top - 8 : rect.bottom + 8;
    setCoords({ x: clampedX, y: preferTop });
  };

  const closeTooltip = () => setCoords(null);
  const placeAbove = coords ? (anchorRef.current?.getBoundingClientRect().top ?? 100) > 76 : true;

  return (
    <span
      ref={anchorRef}
      tabIndex={0}
      aria-describedby={coords ? tooltipId : undefined}
      onMouseEnter={openTooltip}
      onMouseLeave={closeTooltip}
      onFocus={openTooltip}
      onBlur={closeTooltip}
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
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: placeAbove ? 4 : -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: placeAbove ? 2 : -2, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                style={{
                  left: coords.x,
                  top: coords.y,
                  transform: placeAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)',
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
