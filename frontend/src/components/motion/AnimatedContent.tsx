import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface AnimatedContentProps {
  children: ReactNode;
  className?: string;
  direction?: 'vertical' | 'horizontal';
  distance?: number;
  delay?: number;
  initialScale?: number;
}

export function AnimatedContent({
  children,
  className = '',
  direction = 'vertical',
  distance = 22,
  delay = 0,
  initialScale = 0.985,
}: AnimatedContentProps) {
  const initialOffset =
    direction === 'horizontal' ? { x: distance, y: 0 } : { x: 0, y: distance };

  return (
    <motion.div
      initial={{ opacity: 0, scale: initialScale, ...initialOffset }}
      whileInView={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.52, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
