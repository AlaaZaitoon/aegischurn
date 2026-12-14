import { useRef, useState, type ReactNode } from 'react';

interface MagneticActionProps {
  children: ReactNode;
  className?: string;
}

export function MagneticAction({ children, className = '' }: MagneticActionProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<[number, number]>([0, 0]);

  return (
    <div
      ref={wrapRef}
      className={`inline-block transition-transform duration-200 ${className}`}
      style={{
        transform: `translate3d(${offset[0]}px, ${offset[1]}px, 0)`,
        transitionTimingFunction: 'var(--ease-spring)',
      }}
      onMouseMove={(e) => {
        if (!wrapRef.current) return;
        if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;
        const rect = wrapRef.current.getBoundingClientRect();
        const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 5;
        const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 4;
        setOffset([Math.max(-5, Math.min(5, dx)), Math.max(-4, Math.min(4, dy))]);
      }}
      onMouseLeave={() => setOffset([0, 0])}
    >
      {children}
    </div>
  );
}
