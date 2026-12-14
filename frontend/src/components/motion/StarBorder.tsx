import type { ReactNode } from 'react';

interface StarBorderProps {
  children: ReactNode;
  className?: string;
}

export function StarBorder({ children, className = '' }: StarBorderProps) {
  return (
    <div className={`star-border-wrap relative inline-flex rounded-[10px] p-[1px] ${className}`}>
      <div className="star-border-beam" aria-hidden="true" />
      <div className="relative z-10 flex w-full items-center justify-center rounded-[9px]">
        {children}
      </div>
    </div>
  );
}
