import { useEffect, useRef, useState } from 'react';
import { GripVertical, Minus, Plus } from 'lucide-react';
import { playTick } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';

export interface ScrubFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (next: number) => void;
}

export function ScrubField({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix = '',
  suffix = '',
  onChange,
}: ScrubFieldProps) {
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const [draft, setDraft] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [deltaLabel, setDeltaLabel] = useState<string | null>(null);

  const gripRef = useRef<{
    pointerId: number;
    startX: number;
    startVal: number;
  } | null>(null);

  const precision = step < 1 ? Math.min(4, Math.max(1, (String(step).split('.')[1] ?? '').length)) : 0;
  const quantize = (raw: number) =>
    precision > 0 ? Number(raw.toFixed(precision)) : Math.round(raw);
  const formatVal = (raw: number) =>
    precision > 0 ? quantize(raw).toFixed(precision) : String(Math.round(raw));

  const clamp = (raw: number) => {
    if (!Number.isFinite(raw)) return value;
    return quantize(Math.min(max, Math.max(min, raw)));
  };

  const nudge = (direction: 1 | -1, shiftKey: boolean, altKey = false) => {
    const mult = shiftKey ? 5 : altKey ? 0.5 : 1;
    const rawStep = precision > 0 ? step * mult : Math.max(1, Math.round(step * mult));
    const next = clamp(value + rawStep * direction);
    onChange(next);
  };

  useEffect(() => {
    return () => {
      document.documentElement.style.cursor = '';
    };
  }, []);

  const fillPct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div
      className={`relative flex min-h-[40px] sm:min-h-[34px] items-center rounded-[var(--radius-control)] border bg-[var(--bg-void)] px-1 py-0.5 transition-colors ${
        dragging
          ? 'border-[var(--metal-brass)] shadow-[0_0_12px_rgba(200,164,110,0.2)]'
          : 'border-[var(--line-subtle)] focus-within:border-[var(--metal-brass)]/70'
      }`}
    >
      {/* Subtle proportional progress wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 rounded-l-[var(--radius-control)] bg-[var(--metal-brass)]/10 transition-[width] duration-150"
        style={{ width: `${fillPct.toFixed(1)}%` }}
      />

      {/* Horizontal Drag Scrub Handle (desktop fine pointers) */}
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Drag horizontally to adjust ${label}`}
        data-cursor-label="SCRUB"
        onPointerDown={(e) => {
          e.preventDefault();
          gripRef.current = { pointerId: e.pointerId, startX: e.clientX, startVal: value };
          setDragging(true);
          document.documentElement.style.cursor = 'ew-resize';
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore pointer capture restriction
          }
        }}
        onPointerMove={(e) => {
          const g = gripRef.current;
          if (!g || e.pointerId !== g.pointerId) return;
          const dx = e.clientX - g.startX;
          const mult = e.shiftKey ? 5 : e.altKey ? 0.25 : 1;
          const increments = Math.round(dx / 5);
          const next = clamp(g.startVal + increments * step * mult);
          const diff = quantize(next - g.startVal);
          const diffStr = precision > 0 ? Math.abs(diff).toFixed(precision) : Math.abs(diff).toLocaleString('en-US');
          setDeltaLabel(diff >= 0 ? `+${diffStr}` : `-${diffStr}`);
          if (next !== value) {
            playTick(sfxEnabled);
            onChange(next);
          }
        }}
        onPointerUp={() => {
          gripRef.current = null;
          setDragging(false);
          setDeltaLabel(null);
          document.documentElement.style.cursor = '';
        }}
        onPointerCancel={() => {
          gripRef.current = null;
          setDragging(false);
          setDeltaLabel(null);
          document.documentElement.style.cursor = '';
        }}
        className="relative z-10 hidden h-7 w-5 cursor-ew-resize items-center justify-center rounded-[4px] text-[var(--ink-muted)] transition-colors hover:text-[var(--metal-brass)] sm:flex"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label={`Decrease ${label}`}
        onClick={(e) => {
          playTick(sfxEnabled);
          nudge(-1, e.shiftKey, e.altKey);
        }}
        className="relative z-10 flex h-9 w-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-[5px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-plate)] hover:text-[var(--metal-brass)] active:text-[var(--metal-champagne)]"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <div className="relative z-10 flex items-center px-1">
        {prefix && (
          <span className="mr-0.5 text-xs font-mono-tabular text-[var(--ink-muted)]">
            {prefix}
          </span>
        )}

        <input
          id={id}
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={quantize(value)}
          value={draft !== null ? draft : formatVal(value)}
          onFocus={(e) => {
            setDraft(formatVal(value));
            e.target.select();
          }}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^\d.-]/g, '');
            setDraft(cleaned);
            const parsed = Number(cleaned);
            if (Number.isFinite(parsed) && parsed >= min) {
              onChange(clamp(parsed));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              nudge(1, e.shiftKey, e.altKey);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              nudge(-1, e.shiftKey, e.altKey);
            } else if (e.key === 'Enter' || e.key === 'Escape') {
              e.currentTarget.blur();
            }
          }}
          onBlur={() => {
            if (draft !== null) {
              const parsed = Number(draft);
              if (Number.isFinite(parsed)) onChange(clamp(parsed));
              setDraft(null);
            }
          }}
          className="h-9 sm:h-7 w-[58px] sm:w-[68px] bg-transparent text-center text-[13px] sm:text-xs font-mono-tabular font-semibold text-[var(--ink-primary)] focus:outline-none"
        />

        {suffix && (
          <span className="ml-0.5 text-xs font-mono-tabular text-[var(--ink-muted)]">
            {suffix}
          </span>
        )}
      </div>

      <button
        type="button"
        tabIndex={-1}
        aria-label={`Increase ${label}`}
        onClick={(e) => {
          playTick(sfxEnabled);
          nudge(1, e.shiftKey, e.altKey);
        }}
        className="relative z-10 flex h-9 w-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-[5px] border-l border-[var(--line-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-plate)] hover:text-[var(--metal-brass)] active:text-[var(--metal-champagne)]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      {dragging && deltaLabel && (
        <span className="pointer-events-none absolute -top-7 right-0 z-20 rounded-full bg-[var(--metal-brass)] px-2 py-0.5 text-[11px] font-mono-tabular font-bold text-[#0B0B0C] shadow">
          {deltaLabel}
        </span>
      )}
    </div>
  );
}
