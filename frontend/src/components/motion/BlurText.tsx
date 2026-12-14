import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface BlurTextProps {
  text: string;
  className?: string;
  delayStep?: number;
}

export function BlurText({ text, className = '', delayStep = 0.025 }: BlurTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const words = text.split(' ');

  return (
    <p ref={ref} className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          className="inline-block"
          initial={{ opacity: 0, y: 8, filter: 'blur(7px)' }}
          animate={inView ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined}
          transition={{
            duration: 0.42,
            delay: Math.min(0.45, idx * delayStep),
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </p>
  );
}
