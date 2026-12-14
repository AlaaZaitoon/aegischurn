import { motion } from 'framer-motion';

interface EditorialEyebrowProps {
  children: React.ReactNode;
  className?: string;
}

export function EditorialEyebrow({ children, className = '' }: EditorialEyebrowProps) {
  return (
    <motion.span
      initial={{ opacity: 0, y: 6 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`eyebrow-tag inline-block text-[var(--metal-brass)] ${className}`}
    >
      {children}
    </motion.span>
  );
}
