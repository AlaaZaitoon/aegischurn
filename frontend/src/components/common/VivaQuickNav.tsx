import { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { BarChart3, CreditCard, Globe2, SlidersHorizontal, Users } from 'lucide-react';
import { playMetallicHover, playSwitch } from '../../lib/sfx';
import { useActiveSection } from '../../lib/useActiveSection';
import { useChurnStore } from '../../stores/useChurnStore';

export const VIVA_NAV_LINKS = [
  { label: 'Card', mobileLabel: 'Card', target: '#story', icon: CreditCard },
  { label: 'Regions', mobileLabel: 'Regions', target: '#geo', icon: Globe2 },
  { label: 'Test account', mobileLabel: 'Test', target: '#simulator', icon: SlidersHorizontal },
  { label: 'Batch (50)', mobileLabel: 'Batch', target: '#cohort', icon: Users },
  { label: 'Models', mobileLabel: 'Models', target: '#benchmark', icon: BarChart3 },
] as const;

const NAV_TARGETS = VIVA_NAV_LINKS.map((l) => l.target);

interface VivaQuickNavProps {
  onJumpTo: (selector: string) => void;
}

interface DockItemButtonProps {
  label: string;
  mobileLabel: string;
  target: string;
  active: boolean;
  icon: (typeof VIVA_NAV_LINKS)[number]['icon'];
  mouseX: MotionValue<number>;
  onJump: (target: string) => void;
}

function DockItemButton({
  label,
  mobileLabel,
  target,
  active,
  icon: Icon,
  mouseX,
  onJump,
}: DockItemButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const sfxEnabled = useChurnStore((s) => s.sfxEnabled);

  const distance = useTransform(mouseX, (mx) => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(mx)) return 999;
    return mx - (rect.left + rect.width * 0.5);
  });

  const scaleRaw = useTransform(distance, [-110, 0, 110], [1, 1.18, 1]);
  const scale = useSpring(scaleRaw, { stiffness: 320, damping: 24, mass: 0.25 });

  return (
    <motion.button
      ref={btnRef}
      type="button"
      style={{ scale }}
      data-cursor-label="JUMP"
      onMouseEnter={() => playMetallicHover(sfxEnabled)}
      onClick={() => {
        playSwitch(sfxEnabled);
        onJump(target);
      }}
      className={`group relative flex min-h-[38px] min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:flex-initial sm:px-3 sm:text-xs ${
        active
          ? 'text-[var(--ink-primary)]'
          : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-plate)] hover:text-[var(--metal-champagne)]'
      }`}
    >
      {active && (
        <motion.span
          layoutId="mob-dock-pill"
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="absolute inset-0 rounded-full border border-[var(--metal-brass)]/70 bg-[var(--bg-plate)] shadow-[0_0_12px_rgba(200,164,110,0.18)]"
        />
      )}
      <Icon className="relative z-10 hidden h-3.5 w-3.5 shrink-0 text-[var(--metal-brass)] transition-transform group-hover:scale-110 sm:inline-block" />
      <span className="relative z-10 sm:hidden">{mobileLabel}</span>
      <span className="relative z-10 hidden sm:inline">{label}</span>
    </motion.button>
  );
}

export function VivaQuickNav({ onJumpTo }: VivaQuickNavProps) {
  const mouseX = useMotionValue(Infinity);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const [activeTarget, setActiveTarget] = useActiveSection(NAV_TARGETS, '#story');

  return (
    <nav
      aria-label="Quick section dock"
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="no-print fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 w-[calc(100vw-16px)] max-w-[440px] -translate-x-1/2 sm:w-auto sm:max-w-none lg:hidden"
    >
      <div className="flex items-center justify-between gap-0.5 overflow-hidden rounded-full border border-[var(--line-active)] bg-[#121214]/96 px-1.5 py-1 shadow-[0_14px_34px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:gap-1 sm:px-2.5 sm:py-1.5">
        {VIVA_NAV_LINKS.map((item) => {
          const isRegions = item.target === '#geo' && activeDatasetId === 'us_credit';
          const label = isRegions ? 'Tiers' : item.label;
          const mobileLabel = isRegions ? 'Tiers' : item.mobileLabel;
          return (
            <DockItemButton
              key={item.target}
              label={label}
              mobileLabel={mobileLabel}
              target={item.target}
              active={activeTarget === item.target}
              icon={item.icon}
              mouseX={mouseX}
              onJump={(t) => {
                setActiveTarget(t);
                onJumpTo(t);
              }}
            />
          );
        })}
      </div>
    </nav>
  );
}
