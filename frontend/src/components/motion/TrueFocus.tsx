import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { playMetallicHover } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';

interface TrueFocusProps {
  items: string[];
  intervalMs?: number;
  className?: string;
}

export function TrueFocus({ items, intervalMs = 2100, className = '' }: TrueFocusProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualHover, setManualHover] = useState(false);
  const [inView, setInView] = useState(false);
  const [focusRect, setFocusRect] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (manualHover || items.length <= 1 || !inView) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [manualHover, items.length, intervalMs, inView]);

  useEffect(() => {
    const updateRect = () => {
      const parent = containerRef.current;
      const el = itemRefs.current[activeIndex];
      if (!parent || !el) return;
      const pRect = parent.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      setFocusRect({
        x: eRect.left - pRect.left,
        y: eRect.top - pRect.top,
        width: eRect.width,
        height: eRect.height,
      });
    };

    updateRect();
    window.addEventListener('resize', updateRect, { passive: true });
    return () => window.removeEventListener('resize', updateRect);
  }, [activeIndex, items]);

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-wrap items-center gap-4 select-none ${className}`}
    >
      {items.map((item, idx) => {
        const isFocused = idx === activeIndex;
        return (
          <span
            key={item}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            onMouseEnter={() => {
              setManualHover(true);
              setActiveIndex(idx);
              playMetallicHover(sfxEnabled);
            }}
            onMouseLeave={() => setManualHover(false)}
            className={`relative cursor-pointer px-2 py-1 font-mono-tabular text-xs font-semibold transition-all duration-300 ${
              isFocused ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)] opacity-85'
            }`}
            style={{ filter: isFocused ? 'blur(0px)' : 'blur(0.75px)' }}
          >
            {item}
          </span>
        );
      })}

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0"
        animate={{
          x: focusRect.x,
          y: focusRect.y,
          width: focusRect.width,
          height: focusRect.height,
          opacity: focusRect.width > 0 ? 1 : 0,
        }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      >
        <span className="absolute -top-0.5 -left-0.5 h-2 w-2 border-t-2 border-l-2 border-[var(--metal-brass)]" />
        <span className="absolute -top-0.5 -right-0.5 h-2 w-2 border-t-2 border-r-2 border-[var(--metal-brass)]" />
        <span className="absolute -bottom-0.5 -left-0.5 h-2 w-2 border-b-2 border-l-2 border-[var(--metal-brass)]" />
        <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 border-r-2 border-b-2 border-[var(--metal-brass)]" />
      </motion.div>
    </div>
  );
}
