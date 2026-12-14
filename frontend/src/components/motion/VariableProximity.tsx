import { useEffect, useRef } from 'react';

interface VariableProximityProps {
  text: string;
  className?: string;
  radius?: number;
}

export function VariableProximity({ text, className = '', radius = 150 }: VariableProximityProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = 0;

    const updateChars = () => {
      rafId = 0;
      for (const span of charRefs.current) {
        if (!span) continue;
        const rect = span.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(pointerX - cx, pointerY - cy);

        if (dist < radius) {
          const strength = 1 - dist / radius;
          const eased = strength * strength;
          const lift = -eased * 8;
          const sc = 1 + eased * 0.14;
          span.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
          span.style.color = eased > 0.45 ? '#DFC498' : '#C8A46E';
        } else {
          span.style.transform = 'translate3d(0, 0, 0) scale(1)';
          span.style.color = '';
        }
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(updateChars);
    };

    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      schedule();
    };

    const onLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      schedule();
    };

    const el = containerRef.current;
    el?.addEventListener('pointermove', onMove, { passive: true });
    el?.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      el?.removeEventListener('pointermove', onMove);
      el?.removeEventListener('pointerleave', onLeave);
    };
  }, [radius]);

  return (
    <div
      ref={containerRef}
      aria-label={text}
      className={`inline-flex flex-wrap select-none ${className}`}
    >
      {text.split('').map((ch, idx) => (
        <span
          key={`${idx}-${ch}`}
          ref={(el) => {
            charRefs.current[idx] = el;
          }}
          className="inline-block text-[#3E3B35] transition-[color,transform] duration-150 will-change-transform"
        >
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </div>
  );
}
