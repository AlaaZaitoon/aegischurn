import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import { DATASET_UI_META } from '../../config/datasets';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import type { DatasetId } from '../../types/api';

interface DatasetSwitcherPillProps {
  layoutPrefix: string;
  compact?: boolean;
  className?: string;
}

const DATASET_ORDER: DatasetId[] = ['eu_retail', 'us_credit'];

export function DatasetSwitcherPill({
  layoutPrefix,
  compact = false,
  className = '',
}: DatasetSwitcherPillProps) {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);
  const setActiveDatasetId = useChurnStore((s) => s.setActiveDatasetId);

  return (
    <div
      role="group"
      aria-label="Switch active banking dataset"
      className={`inline-flex items-center gap-0.5 rounded-full border border-[var(--line-subtle)] bg-[var(--bg-void)]/85 p-0.5 font-mono-tabular ${className}`}
    >
      {!compact && (
        <Layers className="ml-2 mr-1 h-3 w-3 shrink-0 text-[var(--metal-brass)]" aria-hidden="true" />
      )}
      {DATASET_ORDER.map((id) => {
        const meta = DATASET_UI_META[id];
        const selected = activeDatasetId === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            data-cursor-label="DATASET"
            onClick={() => {
              if (selected) return;
              playSwitch(sfxEnabled);
              setActiveDatasetId(id);
            }}
            className={`relative whitespace-nowrap rounded-full transition-colors ${
              compact
                ? 'min-h-[34px] min-w-[34px] px-2 py-1 text-[10px] min-[360px]:min-h-[36px] min-[360px]:min-w-[40px] min-[360px]:px-2.5 min-[360px]:text-[11px]'
                : 'min-h-[36px] min-w-[40px] px-3 py-1 text-[11px]'
            } ${
              selected
                ? 'font-semibold text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {selected && (
              <motion.span
                layoutId={`${layoutPrefix}-dataset-pill`}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full border border-[var(--metal-brass)]/75 bg-[var(--bg-plate)] shadow-[0_0_12px_rgba(200,164,110,0.18)]"
              />
            )}
            <span className="relative z-10">
              {compact
                ? id === 'eu_retail'
                  ? 'EU'
                  : 'US'
                : `${meta.shortLabel} · ${meta.navCountBadge}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
