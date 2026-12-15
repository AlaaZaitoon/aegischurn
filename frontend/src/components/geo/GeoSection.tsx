import { GeoGlobe } from '../../canvas/GeoGlobe';
import {
  CREDIT_PLAYBOOK_NOTES,
  DATASET_UI_META,
  EU_PLAYBOOK_NOTES,
} from '../../config/datasets';
import { playSwitch } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';
import type { CardCategory, GeoStatItem, Geography, SegmentStatItem } from '../../types/api';
import { AnimatedContent } from '../motion/AnimatedContent';
import { BlurText } from '../motion/BlurText';
import { CardSwapDeck, type CardSwapItem } from '../motion/CardSwapDeck';
import { EditorialEyebrow } from '../motion/EditorialEyebrow';
import { SplitTextReveal } from '../motion/SplitTextReveal';
import { TabularCountUp } from '../motion/TabularCountUp';
import { TiltedCard } from '../motion/TiltedCard';
import { TopographyLayer } from '../motion/TopographyLayer';
import { CreditTierVisualizer } from './CreditTierVisualizer';

const FALLBACK_GEO_STATS: GeoStatItem[] = [
  {
    country: 'France',
    count: 5014,
    churn_rate: 0.1615,
    inactive_churn_rate: 0.2133,
    active_churn_rate: 0.1128,
    lat: 46.2276,
    lng: 2.2137,
  },
  {
    country: 'Germany',
    count: 2509,
    churn_rate: 0.3244,
    inactive_churn_rate: 0.4108,
    active_churn_rate: 0.2372,
    lat: 51.1657,
    lng: 10.4515,
  },
  {
    country: 'Spain',
    count: 2477,
    churn_rate: 0.1667,
    inactive_churn_rate: 0.2335,
    active_churn_rate: 0.1075,
    lat: 40.4637,
    lng: -3.7492,
  },
];

const FALLBACK_CREDIT_STATS: SegmentStatItem[] = [
  {
    key: 'Blue',
    label: 'Blue',
    count: 9436,
    churn_rate: 0.161,
    inactive_churn_rate: 0.219,
    active_churn_rate: 0.0507,
    mean_trans_ct: 64.0,
    mean_credit_limit: 7364.0,
    mean_utilization: 0.291,
    badge: 'Core Mass Tier',
  },
  {
    key: 'Silver',
    label: 'Silver',
    count: 555,
    churn_rate: 0.1477,
    inactive_churn_rate: 0.2165,
    active_churn_rate: 0.0598,
    mean_trans_ct: 74.7,
    mean_credit_limit: 25278.0,
    mean_utilization: 0.057,
    badge: 'Mid Tier',
  },
  {
    key: 'Gold',
    label: 'Gold',
    count: 116,
    churn_rate: 0.181,
    inactive_churn_rate: 0.2692,
    active_churn_rate: 0.0323,
    mean_trans_ct: 81.5,
    mean_credit_limit: 28416.0,
    mean_utilization: 0.057,
    badge: 'High Credit Line',
  },
  {
    key: 'Platinum',
    label: 'Platinum',
    count: 20,
    churn_rate: 0.25,
    inactive_churn_rate: 0.375,
    active_churn_rate: 0.0,
    mean_trans_ct: 87.0,
    mean_credit_limit: 30283.0,
    mean_utilization: 0.044,
    badge: 'Low-Volume Peak Churn',
  },
];

const RISK_META: Record<Geography, { badge: string; shortBadge: string; color: string }> = {
  France: { badge: 'Stable market', shortBadge: 'Stable', color: 'var(--risk-low)' },
  Germany: { badge: 'High churn region', shortBadge: 'High churn', color: 'var(--risk-high)' },
  Spain: { badge: 'Moderate baseline', shortBadge: 'Moderate', color: 'var(--risk-mod)' },
};

const TIER_TONES: Record<CardCategory, string> = {
  Blue: 'var(--metal-brass)',
  Silver: 'var(--risk-low)',
  Gold: 'var(--risk-mod)',
  Platinum: 'var(--risk-high)',
};

export function GeoSection() {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const activeCountry = useChurnStore((s) => s.activeGeoCountry);
  const activeSegmentKey = useChurnStore((s) => s.activeSegmentKey);
  const setActiveGeoCountry = useChurnStore((s) => s.setActiveGeoCountry);
  const setActiveSegmentKey = useChurnStore((s) => s.setActiveSegmentKey);
  const metrics = useChurnStore((s) => s.metrics);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);

  const isCredit = activeDatasetId === 'us_credit';
  const dsMeta = DATASET_UI_META[activeDatasetId];

  const geoStats =
    metrics?.dataset.geography_stats && metrics.dataset.geography_stats.length > 0
      ? metrics.dataset.geography_stats
      : FALLBACK_GEO_STATS;
  const activeGeoItem =
    geoStats.find((g) => g.country === activeCountry) ?? geoStats[1] ?? geoStats[0];

  const creditStats =
    metrics?.dataset.segment_stats && metrics.dataset.segment_stats.length > 0
      ? metrics.dataset.segment_stats
      : FALLBACK_CREDIT_STATS;
  const activeCreditItem =
    creditStats.find((s) => s.key === activeSegmentKey) ?? creditStats[0];

  const deckItems: CardSwapItem[] = isCredit
    ? creditStats.map((seg) => {
        const note =
          CREDIT_PLAYBOOK_NOTES[(seg.key as CardCategory) ?? 'Blue'] ?? CREDIT_PLAYBOOK_NOTES.Blue;
        return {
          key: seg.key,
          label: `${seg.label} Tier Playbook`,
          churn_rate: seg.churn_rate,
          headline: note.headline,
          action: note.action,
          tone: note.tone,
        };
      })
    : geoStats.map((item) => {
        const note = EU_PLAYBOOK_NOTES[item.country];
        return {
          key: item.country,
          label: `${item.country} Playbook`,
          churn_rate: item.churn_rate,
          headline: note.headline,
          action: note.action,
          tone: note.tone,
        };
      });

  const summaryText = isCredit
    ? `${activeCreditItem.label} cardholders: ${(activeCreditItem.churn_rate * 100).toFixed(1)}% exit rate (${(activeCreditItem.inactive_churn_rate * 100).toFixed(1)}% dormant 3+ mo vs ${(activeCreditItem.active_churn_rate * 100).toFixed(1)}% active <=1 mo).`
    : `${activeGeoItem.country}: ${(activeGeoItem.churn_rate * 100).toFixed(1)}% overall churn (${(activeGeoItem.inactive_churn_rate * 100).toFixed(1)}% inactive vs ${(activeGeoItem.active_churn_rate * 100).toFixed(1)}% active).`;

  return (
    <section
      id="geo"
      className="relative z-20 mx-auto max-w-7xl scroll-mt-20 overflow-hidden px-4 py-16 sm:py-24 sm:px-6 lg:py-32"
    >
      <TopographyLayer />
      <div className="relative z-10 grid items-center gap-10 lg:gap-12 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <EditorialEyebrow>{dsMeta.geoHeaderEyebrow}</EditorialEyebrow>
          <SplitTextReveal
            key={`geo-title-${activeDatasetId}`}
            as="h2"
            lines={[dsMeta.geoHeaderTitle]}
            className="section-heading mt-3 text-[var(--ink-primary)]"
          />
          <BlurText
            key={`geo-sub-${activeDatasetId}-${isCredit ? activeCreditItem.key : activeGeoItem.country}`}
            text={summaryText}
            className="mt-4 max-w-[50ch] text-base text-[var(--ink-secondary)]"
          />

          <div className="mt-8 flex flex-col gap-3">
            {isCredit
              ? creditStats.map((seg, idx) => {
                  const selected = seg.key === activeCreditItem.key;
                  const tone = TIER_TONES[(seg.key as CardCategory) ?? 'Blue'] ?? 'var(--metal-brass)';
                  return (
                    <AnimatedContent key={seg.key} delay={idx * 0.05}>
                      <TiltedCard maxTiltDeg={4}>
                        <button
                          type="button"
                          onClick={() => {
                            playSwitch(sfxEnabled);
                            setActiveSegmentKey(seg.key);
                          }}
                          className={`relative flex w-full items-center justify-between gap-3 p-4 text-left transition-colors ${
                            selected
                              ? 'bg-[var(--bg-plate)] ring-1 ring-[var(--metal-brass)]/50'
                              : 'hover:bg-[var(--bg-plate)]/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                                {seg.label}
                              </span>
                              <span
                                className="whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-mono-tabular font-medium"
                                style={{
                                  color: tone,
                                  border: `1px solid ${tone}`,
                                }}
                              >
                                {seg.badge}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                              <span className="whitespace-nowrap">{seg.count.toLocaleString('en-US')} cardholders</span>
                              <span className="whitespace-nowrap">3+ mo idle: {(seg.inactive_churn_rate * 100).toFixed(1)}%</span>
                              <span className="whitespace-nowrap">Active: {(seg.active_churn_rate * 100).toFixed(1)}%</span>
                            </div>
                          </div>

                          <div
                            className="shrink-0 font-mono-tabular text-xl sm:text-2xl font-bold"
                            style={{ color: tone }}
                          >
                            <TabularCountUp value={seg.churn_rate * 100} decimals={2} suffix="%" />
                          </div>
                        </button>
                      </TiltedCard>
                    </AnimatedContent>
                  );
                })
              : geoStats.map((item, idx) => {
                  const selected = item.country === activeCountry;
                  const meta = RISK_META[item.country];
                  return (
                    <AnimatedContent key={item.country} delay={idx * 0.06}>
                      <TiltedCard maxTiltDeg={4}>
                        <button
                          type="button"
                          onClick={() => {
                            playSwitch(sfxEnabled);
                            setActiveGeoCountry(item.country);
                            setActiveSegmentKey(item.country);
                          }}
                          className={`relative flex w-full items-center justify-between gap-3 p-4 text-left transition-colors ${
                            selected
                              ? 'bg-[var(--bg-plate)] ring-1 ring-[var(--metal-brass)]/50'
                              : 'hover:bg-[var(--bg-plate)]/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                                {item.country}
                              </span>
                              <span
                                className="whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-mono-tabular font-medium"
                                style={{
                                  color: meta.color,
                                  border: `1px solid ${meta.color}`,
                                }}
                              >
                                <span className="sm:hidden">{meta.shortBadge}</span>
                                <span className="hidden sm:inline">{meta.badge}</span>
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                              <span className="whitespace-nowrap">{item.count.toLocaleString('en-US')} customers</span>
                              <span className="whitespace-nowrap">Inactive: {(item.inactive_churn_rate * 100).toFixed(1)}%</span>
                              <span className="whitespace-nowrap">Active: {(item.active_churn_rate * 100).toFixed(1)}%</span>
                            </div>
                          </div>

                          <div
                            className="shrink-0 font-mono-tabular text-xl sm:text-2xl font-bold"
                            style={{ color: meta.color }}
                          >
                            <TabularCountUp value={item.churn_rate * 100} decimals={2} suffix="%" />
                          </div>
                        </button>
                      </TiltedCard>
                    </AnimatedContent>
                  );
                })}
          </div>
        </div>

        <AnimatedContent delay={0.12} className="min-w-0 lg:col-span-7">
          {isCredit ? (
            <CreditTierVisualizer
              segments={creditStats}
              activeKey={activeCreditItem.key}
              onSelectTier={setActiveSegmentKey}
            />
          ) : (
            <GeoGlobe activeCountry={activeCountry} geoStats={geoStats} />
          )}
          <CardSwapDeck
            items={deckItems}
            activeKey={isCredit ? activeCreditItem.key : activeCountry}
            headerLabel={isCredit ? 'CARD TIER PLAYBOOK DECK' : 'REGIONAL RISK PLAYBOOK DECK'}
            onSelectKey={(key) => {
              if (isCredit) {
                setActiveSegmentKey(key);
              } else {
                setActiveGeoCountry(key as Geography);
                setActiveSegmentKey(key);
              }
            }}
          />
        </AnimatedContent>
      </div>
    </section>
  );
}
