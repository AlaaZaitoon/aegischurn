import { useRef } from 'react';
import { Activity, Layers, ShieldCheck, Wallet } from 'lucide-react';
import { DATASET_UI_META } from '../../config/datasets';
import { useChurnStore } from '../../stores/useChurnStore';

const INSIGHT_ICONS = [Wallet, Layers, Activity, ShieldCheck] as const;

export function CourseInsightsBento() {
  const gridRef = useRef<HTMLDivElement>(null);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const insights = DATASET_UI_META[activeDatasetId].insights;

  return (
    <div
      ref={gridRef}
      onPointerMove={(e) => {
        const el = gridRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--gx', `${e.clientX - rect.left}px`);
        el.style.setProperty('--gy', `${e.clientY - rect.top}px`);
      }}
      className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {insights.map((card, idx) => {
        const Icon = INSIGHT_ICONS[idx % INSIGHT_ICONS.length];
        return (
          <div
            key={`${activeDatasetId}-${card.id}`}
            className="vault-card glare-hover-surface relative flex flex-col justify-between overflow-hidden p-4 transition-colors hover:border-[var(--metal-brass)]/60"
            style={{
              backgroundImage:
                'radial-gradient(240px circle at var(--gx, -500px) var(--gy, -500px), rgba(200, 164, 110, 0.08), transparent 70%)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow-tag text-[var(--ink-secondary)]">{card.tag}</span>
                <Icon className="h-4 w-4 text-[var(--metal-brass)]" />
              </div>
              <div className="mt-2 font-mono-tabular text-base font-bold text-[var(--metal-champagne)]">
                {card.metric}
              </div>
              <h3 className="mt-0.5 font-display text-sm font-bold text-[var(--ink-primary)]">
                {card.title}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{card.body}</p>
          </div>
        );
      })}
    </div>
  );
}
