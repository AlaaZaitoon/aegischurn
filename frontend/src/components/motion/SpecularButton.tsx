import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export interface SpecularButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'brass' | 'carbon';
}

export function SpecularButton({
  children,
  variant = 'brass',
  className = '',
  onPointerMove,
  onPointerLeave,
  ...rest
}: SpecularButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);

  const isBrass = variant === 'brass';

  return (
    <button
      ref={btnRef}
      type={rest.type ?? 'button'}
      onPointerMove={(e) => {
        const el = btnRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--spec-x', `${((e.clientX - rect.left) / rect.width) * 100}%`);
          el.style.setProperty('--spec-y', `${((e.clientY - rect.top) / rect.height) * 100}%`);
          el.style.setProperty('--spec-o', '1');
        }
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        btnRef.current?.style.setProperty('--spec-o', '0');
        onPointerLeave?.(e);
      }}
      className={`group relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-[9px] px-4 py-2 text-xs font-semibold transition-transform duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${
        isBrass
          ? 'bg-[var(--metal-brass)] text-[#0B0B0C] shadow-[0_8px_22px_-8px_rgba(200,164,110,0.45)] hover:bg-[var(--metal-champagne)]'
          : 'border border-[var(--line-subtle)] bg-[var(--bg-plate)] text-[var(--ink-primary)] hover:border-[var(--metal-brass)]'
      } ${className}`}
      {...rest}
    >
      {/* Pointer-tracking champagne specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[var(--spec-o,0)] transition-opacity duration-200"
        style={{
          background: isBrass
            ? 'radial-gradient(120px circle at var(--spec-x, 50%) var(--spec-y, 50%), rgba(255,248,232,0.42), transparent 65%)'
            : 'radial-gradient(120px circle at var(--spec-x, 50%) var(--spec-y, 50%), rgba(223,196,152,0.22), transparent 65%)',
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
