import type { ReactNode } from 'react';

interface GlareHoverProps {
  children: ReactNode;
  className?: string;
}

export function GlareHover({ children, className = '' }: GlareHoverProps) {
  return <div className={`glare-hover-surface relative overflow-hidden ${className}`}>{children}</div>;
}
