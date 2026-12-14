import { useEffect, useRef } from 'react';

export interface SloshGaugeProps {
  value: number;
  liquidColor?: string;
  glassColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  unit?: string;
  ariaLabel?: string;
  className?: string;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export function SloshGauge({
  value,
  liquidColor = '#D4943A',
  glassColor = '#141417',
  width = 82,
  height = 96,
  radius = 12,
  unit = '%',
  ariaLabel = 'Churn reserve slosh gauge',
  className = '',
}: SloshGaugeProps) {
  const fillRef = useRef<HTMLDivElement>(null);
  const labelBgRef = useRef<HTMLSpanElement>(null);
  const labelFgRef = useRef<HTMLSpanElement>(null);

  const simRef = useRef({
    level: clamp(value, 0, 100),
    vel: 0,
    target: clamp(value, 0, 100),
    raf: 0,
    lastTs: 0,
  });

  useEffect(() => {
    const s = simRef.current;
    s.target = clamp(value, 0, 100);

    const text = `${s.target.toFixed(0)}${unit}`;
    if (labelBgRef.current) labelBgRef.current.textContent = text;
    if (labelFgRef.current) labelFgRef.current.textContent = text;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduce) {
      s.level = s.target;
      s.vel = 0;
      const topPct = 100 - s.level;
      if (fillRef.current) {
        fillRef.current.style.clipPath = `polygon(0 ${topPct}%, 100% ${topPct}%, 100% 100%, 0 100%)`;
      }
      return;
    }

    const tick = (now: number) => {
      const dt = s.lastTs ? Math.min(0.032, (now - s.lastTs) / 1000) : 1 / 60;
      s.lastTs = now;

      const stiffness = 190;
      const damping = 12;
      const accel = stiffness * (s.target - s.level) - damping * s.vel;
      s.vel += accel * dt;
      s.level = clamp(s.level + s.vel * dt, 0, 100);

      const tiltDeg = clamp(s.vel * 0.22, -16, 16);
      const leanPx = Math.tan((tiltDeg * Math.PI) / 180) * (width * 0.5);
      const topPct = 100 - s.level;

      if (fillRef.current) {
        fillRef.current.style.clipPath = `polygon(0 calc(${topPct.toFixed(2)}% + ${leanPx.toFixed(2)}px), 100% calc(${topPct.toFixed(2)}% - ${leanPx.toFixed(2)}px), 100% 100%, 0 100%)`;
      }

      if (Math.abs(s.target - s.level) < 0.08 && Math.abs(s.vel) < 0.15) {
        s.level = s.target;
        s.vel = 0;
        const settledTop = 100 - s.level;
        if (fillRef.current) {
          fillRef.current.style.clipPath = `polygon(0 ${settledTop}%, 100% ${settledTop}%, 100% 100%, 0 100%)`;
        }
        s.raf = 0;
        s.lastTs = 0;
        return;
      }

      s.raf = requestAnimationFrame(tick);
    };

    if (!s.raf) {
      s.raf = requestAnimationFrame(tick);
    }
  }, [unit, value, width]);

  useEffect(() => {
    const s = simRef.current;
    return () => {
      if (s.raf) cancelAnimationFrame(s.raf);
    };
  }, []);

  const initialText = `${Math.round(clamp(value, 0, 100))}${unit}`;

  return (
    <div
      role="meter"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamp(value, 0, 100))}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: `${radius}px`,
        backgroundColor: glassColor,
      }}
      className={`relative shrink-0 overflow-hidden border border-[var(--line-subtle)] font-mono-tabular shadow-inner select-none ${className}`}
    >
      <span
        ref={labelBgRef}
        className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-bold text-[var(--ink-secondary)]"
      >
        {initialText}
      </span>

      <div
        ref={fillRef}
        aria-hidden="true"
        style={{ backgroundColor: liquidColor }}
        className="absolute inset-0 transition-colors duration-300"
      >
        <span
          ref={labelFgRef}
          className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-bold text-[#0B0B0C]"
        >
          {initialText}
        </span>
      </div>

      {/* Subtle brass graduated calibration ticks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2 right-1.5 flex flex-col justify-between"
      >
        {[0, 1, 2, 3].map((tickIdx) => (
          <span key={tickIdx} className="block h-px w-2 bg-[var(--ink-primary)]/25" />
        ))}
      </div>
    </div>
  );
}
