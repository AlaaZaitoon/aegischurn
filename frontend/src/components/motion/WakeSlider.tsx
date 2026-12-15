import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  frame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useVelocity,
} from 'framer-motion';

export interface WakeSliderProps {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  bars?: number;
  height?: number;
  restHeight?: number;
  gap?: number;
  fillColor?: string;
  trackColor?: string;
  crestColor?: string;
  reach?: number;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

const clampVal = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function snapToStep(raw: number, min: number, max: number, step: number): number {
  if (max <= min) return min;
  if (step <= 0) return clampVal(raw, min, max);
  const steps = Math.round((raw - min) / step);
  return clampVal(Number((min + steps * step).toFixed(6)), min, max);
}

export function WakeSlider({
  value: controlledVal,
  defaultValue = 50,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  bars = 34,
  height = 36,
  restHeight = 8,
  gap = 3,
  fillColor = '#C8A46E',
  trackColor = '#27272a',
  crestColor = '#DFC498',
  reach = 6,
  disabled = false,
  ariaLabel = 'Slider control',
  className = '',
}: WakeSliderProps) {
  const [innerVal, setInnerVal] = useState(defaultValue);
  const value = clampVal(controlledVal ?? innerVal, min, max);
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const reduced = useReducedMotion();

  const trackRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const crestRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const dragIdRef = useRef<number | null>(null);
  const latestRef = useRef(value);
  latestRef.current = value;

  const targetPct = useMotionValue(pct);
  const smoothPct = useSpring(targetPct, { stiffness: 900, damping: 60, mass: 1 });
  const rawVel = useVelocity(smoothPct);
  const smoothVel = useSpring(rawVel, { stiffness: 400, damping: 50, mass: 1 });

  useEffect(() => {
    targetPct.set(pct);
  }, [pct, targetPct]);

  const paintBars = useCallback(
    (force = false) => {
      const headIdx = ((reduced ? targetPct.get() : smoothPct.get()) / 100) * (bars - 1);
      const velocity = reduced ? 0 : smoothVel.get();
      const amp = Math.min(1, Math.abs(velocity) / 260);
      const restRatio = Math.min(restHeight, height - 2) / height;
      const litIdx = Math.round(headIdx);

      for (let i = 0; i < bars; i += 1) {
        const el = barRefs.current[i];
        if (!el) continue;
        el.dataset.active = i <= litIdx ? 'true' : 'false';

        if (!force && amp < 0.005) {
          el.style.transform = `scaleY(${restRatio.toFixed(3)})`;
          const crest = crestRefs.current[i];
          if (crest) crest.style.opacity = '0';
          continue;
        }

        const dist = Math.abs(i - headIdx);
        const radius = 1.5 + reach * amp;
        const wake = dist < radius ? amp * Math.cos((Math.PI * dist) / (2 * radius)) ** 2 : 0;
        const scaleY = restRatio + wake * (1 - restRatio);
        el.style.transform = `scaleY(${scaleY.toFixed(3)})`;

        const crest = crestRefs.current[i];
        if (crest) crest.style.opacity = String(wake.toFixed(3));
      }
    },
    [bars, height, reach, reduced, restHeight, smoothPct, smoothVel, targetPct],
  );

  const schedulePaint = useCallback(() => {
    frame.render(() => paintBars(false), false, true);
  }, [paintBars]);

  useMotionValueEvent(smoothPct, 'change', schedulePaint);
  useMotionValueEvent(smoothVel, 'change', schedulePaint);
  useLayoutEffect(() => {
    paintBars(true);
  }, [paintBars]);

  const emitChange = (nextRaw: number) => {
    const clean = snapToStep(nextRaw, min, max, step);
    if (clean === latestRef.current) return;
    latestRef.current = clean;
    if (controlledVal === undefined) setInnerVal(clean);
    onChange?.(clean);
  };

  const commitClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = clampVal((clientX - rect.left) / rect.width, 0, 1);
    emitChange(min + ratio * (max - min));
  };

  const barElements = useMemo(() => {
    barRefs.current.length = bars;
    crestRefs.current.length = bars;
    return Array.from({ length: bars }, (_, idx) => (
      <span
        key={idx}
        ref={(el) => {
          barRefs.current[idx] = el;
        }}
        className="relative h-full min-w-0 flex-1 origin-center rounded-full bg-[var(--ws-track)] transition-colors duration-100 data-[active=true]:bg-[var(--ws-fill)]"
      >
        <span
          ref={(el) => {
            crestRefs.current[idx] = el;
          }}
          className="absolute inset-0 rounded-full bg-[var(--ws-crest)] opacity-0"
        />
      </span>
    ));
  }, [bars]);

  return (
    <div
      ref={trackRef}
      data-cursor-target
      data-cursor-label="SLIDE"
      data-cursor-mode="pip"
      onPointerDown={(e) => {
        if (disabled || dragIdRef.current !== null) return;
        dragIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore environments without pointer capture
        }
        commitClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragIdRef.current === e.pointerId) {
          commitClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (dragIdRef.current !== e.pointerId) return;
        dragIdRef.current = null;
      }}
      onPointerCancel={() => {
        dragIdRef.current = null;
      }}
      style={
        {
          minHeight: `${Math.max(height, 40)}px`,
          height: `${height}px`,
          gap: `${gap}px`,
          '--ws-fill': fillColor,
          '--ws-track': trackColor,
          '--ws-crest': crestColor,
        } as CSSProperties
      }
      className={`relative flex w-full cursor-grab touch-none items-center py-1.5 select-none active:cursor-grabbing ${
        disabled ? 'pointer-events-none opacity-45' : ''
      } ${className}`}
    >
      {barElements}
      <button
        type="button"
        role="slider"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        disabled={disabled}
        onKeyDown={(e) => {
          const map: Record<string, number> = {
            ArrowRight: value + step,
            ArrowUp: value + step,
            ArrowLeft: value - step,
            ArrowDown: value - step,
            PageUp: value + step * 5,
            PageDown: value - step * 5,
            Home: min,
            End: max,
          };
          if (!(e.key in map)) return;
          e.preventDefault();
          emitChange(map[e.key]);
        }}
        className="absolute inset-0 min-h-[40px] h-full w-full cursor-[inherit] rounded-md bg-transparent focus-visible:outline-2 focus-visible:outline-[var(--metal-brass)]"
      />
    </div>
  );
}
