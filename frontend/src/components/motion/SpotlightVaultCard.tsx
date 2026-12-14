import { useRef, type ReactNode } from 'react';

interface SpotlightVaultCardProps {
  children: ReactNode;
  className?: string;
}

export function SpotlightVaultCard({ children, className = '' }: SpotlightVaultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => {
        const el = cardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }}
      className={`vault-card relative overflow-hidden ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(260px circle at var(--mx, -300px) var(--my, -300px), rgba(200, 164, 110, 0.08), transparent 75%)',
      }}
    >
      {children}
    </div>
  );
}
