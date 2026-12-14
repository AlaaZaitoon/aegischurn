import { motion, useReducedMotion } from 'framer-motion';

export type StatusMarkState = 'pending' | 'running' | 'done' | 'failed';

export interface StatusMarkProps {
  status: StatusMarkState;
  label?: string;
  size?: number;
  className?: string;
}

const STATUS_COLOR: Record<StatusMarkState, string> = {
  pending: '#9A9891',
  running: '#C8A46E',
  done: '#3E9B6C',
  failed: '#D94E41',
};

export function StatusMark({
  status,
  label,
  size = 18,
  className = '',
}: StatusMarkProps) {
  const reduced = useReducedMotion();
  const color = STATUS_COLOR[status];

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono-tabular ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Background halo */}
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke={color}
          strokeWidth="2"
          strokeOpacity={status === 'pending' ? 0.35 : 0.2}
        />

        {status === 'running' ? (
          <motion.circle
            cx="12"
            cy="12"
            r="9"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="32 24"
            animate={reduced ? undefined : { rotate: 360 }}
            transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }}
            style={{ transformOrigin: '12px 12px' }}
          />
        ) : (
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke={color}
            strokeWidth="2"
            strokeDasharray={status === 'pending' ? '3 4' : undefined}
          />
        )}

        {status === 'done' && (
          <motion.path
            d="M7.5 12.25 10.5 15.25 16.5 8.75"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        )}

        {status === 'failed' && (
          <motion.path
            d="M9 9 15 15M15 9 9 15"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={reduced ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.22 }}
          />
        )}
      </svg>

      {label && (
        <span className="text-[11px]" style={{ color }}>
          {label}
        </span>
      )}
    </span>
  );
}
