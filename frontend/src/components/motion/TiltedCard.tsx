import { useRef, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';

interface TiltedCardProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

const SPRING_CONFIG = { stiffness: 260, damping: 24, mass: 0.6 };

export function TiltedCard({ children, className = '', maxTiltDeg = 6 }: TiltedCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawScale = useMotionValue(1);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const rotateX = useSpring(rawX, SPRING_CONFIG);
  const rotateY = useSpring(rawY, SPRING_CONFIG);
  const scale = useSpring(rawScale, SPRING_CONFIG);
  const glareBg = useMotionTemplate`radial-gradient(240px circle at ${glareX}% ${glareY}%, rgba(223, 196, 152, 0.13), transparent 72%)`;

  return (
    <div style={{ perspective: '900px' }}>
      <motion.div
        ref={cardRef}
        onMouseMove={(e) => {
          const el = cardRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          rawX.set((0.5 - py) * 2 * maxTiltDeg);
          rawY.set((px - 0.5) * 2 * maxTiltDeg);
          rawScale.set(1.015);
          glareX.set(px * 100);
          glareY.set(py * 100);
        }}
        onMouseLeave={() => {
          rawX.set(0);
          rawY.set(0);
          rawScale.set(1);
          glareX.set(50);
          glareY.set(50);
        }}
        style={{ rotateX, rotateY, scale, transformStyle: 'preserve-3d' }}
        className={`vault-card relative overflow-hidden ${className}`}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: glareBg }}
        />
        <div className="relative z-10">{children}</div>
      </motion.div>
    </div>
  );
}
