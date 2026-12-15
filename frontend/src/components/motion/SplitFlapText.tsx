import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export interface SplitFlapTextProps {
  text: string;
  tileBg?: string;
  textColor?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const CHARSET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-%';

export function SplitFlapText({
  text,
  tileBg = '#1A1A1D',
  textColor = '#DFC498',
  size = 'sm',
  className = '',
}: SplitFlapTextProps) {
  const reduced = useReducedMotion();
  const normalized = text.toUpperCase();
  const [displayed, setDisplayed] = useState(normalized);

  useEffect(() => {
    if (reduced) {
      setDisplayed(normalized);
      return;
    }

    const targetChars = Array.from(normalized);
    const maxLen = Math.max(displayed.length, targetChars.length);
    const current = Array.from(displayed.padEnd(maxLen, ' '));
    let frameStep = 0;
    const totalSteps = 8;

    const timer = window.setInterval(() => {
      frameStep += 1;
      const nextChars = Array.from({ length: targetChars.length }, (_, idx) => {
        const goal = targetChars[idx] ?? ' ';
        const settleAt = Math.min(totalSteps, Math.ceil(((idx + 1) / Math.max(1, targetChars.length)) * totalSteps));
        if (frameStep >= settleAt) return goal;
        const startIdx = CHARSET.indexOf(current[idx] ?? ' ');
        const offset = (startIdx < 0 ? 0 : startIdx) + frameStep * 3 + idx;
        return CHARSET[offset % CHARSET.length];
      });
      setDisplayed(nextChars.join(''));
      if (frameStep >= totalSteps) {
        window.clearInterval(timer);
      }
    }, 42);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized, reduced]);

  const tileDims = size === 'md' ? 'h-7 min-w-[20px] text-xs px-1' : 'h-5 min-w-[16px] text-[11px] px-0.5';
  const targetChars = Array.from(normalized);

  return (
    <span
      className={`inline-flex items-center gap-[2px] font-mono-tabular font-bold tracking-wider select-none ${className}`}
      aria-label={text}
    >
      {Array.from(displayed).map((ch, idx) => {
        if (targetChars[idx] === ' ' && ch === ' ') {
          return <span key={idx} className="inline-block w-1.5 sm:w-2" aria-hidden="true" />;
        }
        return (
          <span
            key={idx}
            style={{ backgroundColor: tileBg, color: textColor }}
            className={`relative inline-flex items-center justify-center overflow-hidden rounded-[3px] border border-[var(--line-subtle)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${tileDims}`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/55"
            />
            <span className="relative z-10">{ch === ' ' ? '\u00A0' : ch}</span>
          </span>
        );
      })}
    </span>
  );
}
