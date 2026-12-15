import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface RotatingTextProps {
  texts: string[];
  intervalMs?: number;
  className?: string;
}

export function RotatingText({
  texts,
  intervalMs = 3000,
  className = '',
}: RotatingTextProps) {
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(true);
  const hostRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (texts.length <= 1 || !inView) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, texts.length, inView]);

  const current = texts[index] ?? '';

  if (reduced) {
    return (
      <span ref={hostRef} className={className}>
        {current}
      </span>
    );
  }

  return (
    <span
      ref={hostRef}
      className={`relative inline-grid min-h-[1.25em] place-items-center overflow-hidden align-middle ${className}`}
    >
      <AnimatePresence mode="sync" initial={false}>
        <motion.span
          key={current}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="col-start-1 row-start-1 inline-block whitespace-nowrap text-center"
        >
          {current}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
