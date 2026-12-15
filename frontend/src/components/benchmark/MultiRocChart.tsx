import { useState } from 'react';
import { motion } from 'framer-motion';
import { useChurnStore } from '../../stores/useChurnStore';
import type { ModelId } from '../../types/api';

const CURVE_COLORS: Record<ModelId, string> = {
  gradient_boosting: '#C8A46E',
  random_forest: '#3E9B6C',
  svm: '#5B82A6',
  decision_tree: '#D4943A',
  knn: '#8C7A6B',
  logreg: '#D94E41',
  sgd: '#7D8E54',
  ridge: '#9D6B7D',
};

const PAD_L = 58;
const PAD_R = 16;
const PAD_T = 20;
const PAD_B = 48;
const W = 440;
const H = 370;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

function buildPath(fpr: number[], tpr: number[]): string {
  return fpr
    .map((x, idx) => {
      const px = PAD_L + x * PLOT_W;
      const py = PAD_T + (1 - (tpr[idx] ?? 0)) * PLOT_H;
      return `${idx === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
}

export function MultiRocChart() {
  const metrics = useChurnStore((s) => s.metrics);
  const selectedModelId = useChurnStore((s) => s.selectedBenchmarkModelId);
  const setSelectedModelId = useChurnStore((s) => s.setSelectedBenchmarkModelId);

  const [hoveredId, setHoveredId] = useState<ModelId | null>(null);

  if (!metrics) return null;

  const focusId = hoveredId ?? selectedModelId;
  const modelsSorted = [...metrics.models].sort(
    (a, b) => b.test_metrics_tuned.roc_auc - a.test_metrics_tuned.roc_auc,
  );
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <div className="vault-card flex flex-col justify-between p-5">
      <div>
        <span className="eyebrow-tag text-[var(--metal-brass)]">Overlaid Holdout ROC Curves</span>
        <h3 className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)]">
          Eight-algorithm separation curve
        </h3>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 w-full overflow-visible"
        role="img"
        aria-label="ROC curves comparing eight machine learning models"
      >
        {/* Gridlines */}
        {ticks.map((t) => {
          const x = PAD_L + t * PLOT_W;
          const y = PAD_T + (1 - t) * PLOT_H;
          return (
            <g key={t}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="rgba(242,240,236,0.08)"
                strokeDasharray="3 3"
              />
              <line
                x1={x}
                y1={PAD_T}
                x2={x}
                y2={H - PAD_B}
                stroke="rgba(242,240,236,0.08)"
                strokeDasharray="3 3"
              />
              <text
                x={PAD_L - 8}
                y={y + 4}
                textAnchor="end"
                fill="#9A9891"
                fontSize="12.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {t.toFixed(1)}
              </text>
              {t > 0 && (
                <text
                  x={x}
                  y={H - PAD_B + 20}
                  textAnchor="middle"
                  fill="#9A9891"
                  fontSize="12.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {t.toFixed(1)}
                </text>
              )}
            </g>
          );
        })}

        {/* Axis labels */}
        <text
          x={PAD_L + PLOT_W / 2}
          y={H - 8}
          textAnchor="middle"
          fill="#9A9891"
          fontSize="13"
          fontFamily="JetBrains Mono, monospace"
        >
          False Positive Rate
        </text>
        <text
          x={16}
          y={PAD_T + PLOT_H / 2}
          textAnchor="middle"
          transform={`rotate(-90 16 ${PAD_T + PLOT_H / 2})`}
          fill="#9A9891"
          fontSize="13"
          fontFamily="JetBrains Mono, monospace"
        >
          True Positive Rate
        </text>

        {/* Random diagonal */}
        <line
          x1={PAD_L}
          y1={H - PAD_B}
          x2={W - PAD_R}
          y2={PAD_T}
          stroke="#5E5C56"
          strokeWidth="1.2"
          strokeDasharray="5 5"
        />

        {/* Eight animated ROC paths */}
        {modelsSorted.map((m, idx) => {
          const focused = m.model_id === focusId;
          const d = buildPath(m.roc_curve.fpr, m.roc_curve.tpr);
          return (
            <motion.path
              key={m.model_id}
              d={d}
              fill="none"
              stroke={CURVE_COLORS[m.model_id]}
              strokeWidth={focused ? 3 : 1.7}
              strokeOpacity={hoveredId ? (focused ? 1 : 0.2) : focused ? 1 : 0.7}
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.9, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => setHoveredId(m.model_id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setSelectedModelId(m.model_id)}
              className="cursor-pointer transition-opacity"
            />
          );
        })}
      </svg>

      {/* Interactive Legend */}
      <div className="mt-3 grid grid-cols-1 gap-2 font-mono-tabular text-xs sm:grid-cols-2">
        {modelsSorted.map((m) => {
          const active = m.model_id === focusId;
          return (
            <button
              key={m.model_id}
              type="button"
              onMouseEnter={() => setHoveredId(m.model_id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setSelectedModelId(m.model_id)}
              className={`flex min-h-[40px] items-center justify-between rounded-[6px] border px-3 py-2 text-left transition-colors ${
                active
                  ? 'border-[var(--metal-brass)] bg-[var(--bg-plate)] text-[var(--ink-primary)]'
                  : 'border-[var(--line-subtle)] bg-[var(--bg-void)] text-[var(--ink-secondary)]'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: CURVE_COLORS[m.model_id] }}
                />
                <span className="truncate">{m.name}</span>
              </span>
              <span className="ml-1.5 font-bold">{m.test_metrics_tuned.roc_auc.toFixed(3)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
