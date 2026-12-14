import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface SplitTextRevealProps {
  lines: string[];
  className?: string;
  as?: 'h1' | 'h2' | 'p';
}

export function SplitTextReveal({
  lines,
  className = '',
  as = 'h2',
}: SplitTextRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.05 });
  const Tag = as;

  return (
    <div ref={containerRef}>
      <Tag className={className}>
        {lines.map((line, idx) => (
          <span key={idx} className="block overflow-hidden">
            <motion.span
              className="block"
              initial={{ y: '100%', opacity: 0 }}
              animate={inView ? { y: '0%', opacity: 1 } : undefined}
              transition={{
                duration: 0.65,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </Tag>
    </div>
  );
}
