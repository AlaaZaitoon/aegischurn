import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface MechanicalCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function MechanicalCounter({
  value,
  prefix = '',
  suffix = '',
  className = '',
}: MechanicalCounterProps) {
  const reduced = useReducedMotion();
  const formatted = Math.round(value).toLocaleString('en-US');

  return (
    <span className={`inline-flex items-baseline font-mono-tabular tabular-nums ${className}`}>
      {prefix && <span className="mr-0.5">{prefix}</span>}
      {Array.from(formatted).map((char, idx) => {
        const isDigit = /\d/.test(char);
        if (!isDigit || reduced) {
          return (
            <span key={`sep-${idx}`} className="inline-block">
              {char}
            </span>
          );
        }

        return (
          <span
            key={`slot-${formatted.length - idx}`}
            className="relative inline-block h-[1.15em] overflow-hidden align-bottom"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ y: '70%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-70%', opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
      {suffix && <span className="ml-0.5">{suffix}</span>}
    </span>
  );
}
