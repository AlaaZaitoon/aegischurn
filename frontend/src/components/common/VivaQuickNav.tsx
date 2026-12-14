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
import { useChurnStore } from '../../stores/useChurnStore';

export const VIVA_NAV_LINKS = [
  { label: 'Card', target: '#story', icon: CreditCard },
  { label: 'Regions', target: '#geo', icon: Globe2 },
  { label: 'Test account', target: '#simulator', icon: SlidersHorizontal },
  { label: 'Batch (50)', target: '#cohort', icon: Users },
  { label: 'Models', target: '#benchmark', icon: BarChart3 },
] as const;

interface VivaQuickNavProps {
  onJumpTo: (selector: string) => void;
}

interface DockItemButtonProps {
  label: string;
  target: string;
  icon: (typeof VIVA_NAV_LINKS)[number]['icon'];
  mouseX: MotionValue<number>;
  onJump: (target: string) => void;
}

function DockItemButton({
  label,
  target,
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

  const scaleRaw = useTransform(distance, [-110, 0, 110], [1, 1.24, 1]);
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
      className="group relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-plate)] hover:text-[var(--metal-champagne)] sm:px-3 sm:text-xs"
    >
      <Icon className="hidden h-3.5 w-3.5 shrink-0 text-[var(--metal-brass)] transition-transform group-hover:scale-110 sm:inline-block" />
      <span>{label}</span>
    </motion.button>
  );
}

export function VivaQuickNav({ onJumpTo }: VivaQuickNavProps) {
  const mouseX = useMotionValue(Infinity);
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);

  return (
    <nav
      aria-label="Quick section dock"
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="no-print fixed bottom-4 left-1/2 z-40 max-w-[calc(100vw-16px)] -translate-x-1/2 lg:hidden"
    >
      <div className="vault-glass flex items-center gap-0.5 rounded-full px-2 py-1 shadow-2xl sm:gap-1 sm:px-2.5 sm:py-1.5">
        {VIVA_NAV_LINKS.map((item) => (
          <DockItemButton
            key={item.target}
            label={item.target === '#geo' && activeDatasetId === 'us_credit' ? 'Tiers' : item.label}
            target={item.target}
            icon={item.icon}
            mouseX={mouseX}
            onJump={onJumpTo}
          />
        ))}
      </div>
    </nav>
  );
}
