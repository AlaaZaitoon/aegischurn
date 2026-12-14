import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { EU_PLAYBOOK_NOTES } from '../../config/datasets';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import type { GeoStatItem, Geography } from '../../types/api';

export interface CardSwapItem {
  key: string;
  label: string;
  churn_rate: number;
  headline: string;
  action: string;
  tone: string;
}

export interface CardSwapDeckProps {
  items?: CardSwapItem[];
  activeKey?: string;
  headerLabel?: string;
  onSelectKey?: (key: string) => void;
  geoStats?: GeoStatItem[];
  activeCountry?: Geography;
  onSelectCountry?: (country: Geography) => void;
}

export function CardSwapDeck({
  items,
  activeKey,
  headerLabel = 'REGIONAL RISK PLAYBOOK DECK',
  onSelectKey,
  geoStats,
  activeCountry,
  onSelectCountry,
}: CardSwapDeckProps) {
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);

  const deckItems: CardSwapItem[] =
    items && items.length > 0
      ? items
      : (geoStats ?? []).map((g) => {
          const note = EU_PLAYBOOK_NOTES[g.country];
          return {
            key: g.country,
            label: `${g.country} Playbook`,
            churn_rate: g.churn_rate,
            headline: note.headline,
            action: note.action,
            tone: note.tone,
          };
        });

  const resolvedActiveKey = activeKey ?? activeCountry ?? deckItems[0]?.key ?? '';
  const handleSelect = (key: string) => {
    if (onSelectKey) {
      onSelectKey(key);
    } else if (onSelectCountry) {
      onSelectCountry(key as Geography);
    }
  };

  const activeIdx = Math.max(
    0,
    deckItems.findIndex((item) => item.key === resolvedActiveKey),
  );

  const ordered = deckItems.map((_, offset) => deckItems[(activeIdx + offset) % deckItems.length]);

  const cycleNext = () => {
    if (deckItems.length === 0) return;
    const next = deckItems[(activeIdx + 1) % deckItems.length];
    playSwitch(sfxEnabled);
    handleSelect(next.key);
  };

  return (
    <div className="mx-auto mt-5 w-full max-w-[460px]">
      <div className="mb-2 flex items-center justify-between text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
        <span>{headerLabel}</span>
        <button
          type="button"
          data-cursor-label="NEXT CARD"
          onClick={cycleNext}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--line-subtle)] bg-[var(--bg-plate)] px-2.5 py-0.5 text-[10px] text-[var(--metal-brass)] transition-colors hover:border-[var(--metal-brass)]"
        >
          Swap card
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>

      <div className="relative h-[132px] w-full">
        {ordered.map((item, depth) => {
          const isFront = depth === 0;
          return (
            <motion.button
              key={item.key}
              type="button"
              data-cursor-label={isFront ? 'CYCLE DECK' : 'FOCUS SEGMENT'}
              onClick={() => {
                if (isFront) {
                  cycleNext();
                } else {
                  playSwitch(sfxEnabled);
                  handleSelect(item.key);
                }
              }}
              animate={{
                y: depth * 9,
                scale: 1 - depth * 0.04,
                opacity: Math.max(0.45, 1 - depth * 0.25),
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              style={{ zIndex: deckItems.length - depth }}
              className={`absolute inset-x-0 top-0 flex h-[112px] flex-col justify-between rounded-[var(--radius-card)] border p-4 text-left shadow-xl transition-colors ${
                isFront
                  ? 'border-[var(--metal-brass)]/70 bg-[var(--bg-vault)]'
                  : 'border-[var(--line-subtle)] bg-[var(--bg-plate)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.tone }}
                  />
                  <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                    {item.label}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs font-bold" style={{ color: item.tone }}>
                  {(item.churn_rate * 100).toFixed(2)}% exit
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--ink-primary)]">{item.headline}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--ink-secondary)]">
                  {item.action}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
