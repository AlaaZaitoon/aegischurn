import { useEffect, useState } from 'react';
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
  const reduced = useReducedMotion();

  useEffect(() => {
    if (texts.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, texts.length]);

  const current = texts[index] ?? '';

  if (reduced) {
    return <span className={className}>{current}</span>;
  }

  return (
    <span className={`relative inline-flex min-h-[1.25em] items-center overflow-hidden align-middle ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={current}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block whitespace-nowrap"
        >
          {current}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
