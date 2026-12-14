import { useRef, type ReactNode } from 'react';

export interface BorderGlowCardProps {
  children: ReactNode;
  highlighted?: boolean;
  className?: string;
}

export function BorderGlowCard({
  children,
  highlighted = false,
  className = '',
}: BorderGlowCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={cardRef}
      onPointerMove={(e) => {
        const el = cardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--bx', `${e.clientX - rect.left}px`);
        el.style.setProperty('--by', `${e.clientY - rect.top}px`);
        el.style.setProperty('--bo', '1');
      }}
      onPointerLeave={() => {
        cardRef.current?.style.setProperty('--bo', '0');
      }}
      className={`group relative rounded-[var(--radius-control)] p-px transition-shadow duration-300 ${
        highlighted
          ? 'bg-gradient-to-br from-[#C8A46E]/55 via-[#2B2B30] to-[#DFC498]/35 shadow-[0_0_24px_-12px_rgba(200,164,110,0.45)]'
          : 'bg-[var(--line-subtle)]'
      } ${className}`}
    >
      {/* Pointer-following brushed brass perimeter glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-[var(--bo,0)] transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(220px circle at var(--bx, 50%) var(--by, 50%), rgba(223, 196, 152, 0.72), transparent 65%)',
        }}
      />
      <div className="relative z-10 h-full rounded-[calc(var(--radius-control)-1px)] bg-[var(--bg-void)]">
        {children}
      </div>
    </div>
  );
}
