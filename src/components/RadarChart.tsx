import { AXES } from "../data/axes";
import { AXIS_KEYS, type AxisKey } from "../engine/types";

interface RadarChartProps {
  scores: Record<AxisKey, number>;
  accent: string;
  secondaryScores?: Record<AxisKey, number>;
  secondaryAccent?: string;
  size?: number;
}

export function RadarChart({
  scores,
  accent,
  secondaryScores,
  secondaryAccent = "#fb7185",
  size = 276,
}: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;
  const rings = [0.33, 0.66, 1];

  const pointAt = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    const r = maxR * (Math.max(10, pct) / 100);
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPolygon = (vals: Record<AxisKey, number>) =>
    AXIS_KEYS.map((k, idx) => {
      const p = pointAt(idx, vals[k]);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width="100%"
      style={{ maxWidth: `${size}px`, display: "block", margin: "0 auto", overflow: "visible" }}
      role="img"
      aria-label="六维心理雷达图"
    >
      <defs>
        <filter id="radar-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Concentric rings */}
      {rings.map((ratio) => {
        const pts = AXIS_KEYS.map((_, idx) => {
          const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
          const x = cx + Math.cos(angle) * maxR * ratio;
          const y = cy + Math.sin(angle) * maxR * ratio;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(" ");
        return (
          <polygon
            key={ratio}
            points={pts}
            fill="none"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth={ratio === 1 ? 1.2 : 0.9}
          />
        );
      })}

      {/* Spokes */}
      {AXIS_KEYS.map((key, idx) => {
        const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
        const ex = cx + Math.cos(angle) * maxR;
        const ey = cy + Math.sin(angle) * maxR;
        const lx = cx + Math.cos(angle) * (maxR + 28);
        const ly = cy + Math.sin(angle) * (maxR + 24);
        return (
          <g key={key}>
            <line
              x1={cx}
              y1={cy}
              x2={ex}
              y2={ey}
              stroke="rgba(255,255,255,0.09)"
              strokeWidth={1}
            />
            <text
              x={lx}
              y={ly - 2}
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="11.5"
              fontWeight="600"
            >
              {AXES[key].shortName}
            </text>
            <text
              x={lx}
              y={ly + 12}
              textAnchor="middle"
              fill={AXES[key].color}
              fontSize="10.5"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              {scores[key]}
            </text>
          </g>
        );
      })}

      {/* Optional secondary polygon (Dual match overlay) */}
      {secondaryScores && (
        <polygon
          points={toPolygon(secondaryScores)}
          fill={secondaryAccent}
          fillOpacity={0.18}
          stroke={secondaryAccent}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}

      {/* Primary polygon */}
      <polygon
        points={toPolygon(scores)}
        fill={accent}
        fillOpacity={0.24}
        stroke={accent}
        strokeWidth={2.4}
        filter="url(#radar-glow)"
      />

      {/* Primary dots */}
      {AXIS_KEYS.map((key, idx) => {
        const p = pointAt(idx, scores[key]);
        return (
          <circle
            key={key}
            cx={p.x}
            cy={p.y}
            r={3.8}
            fill="#ffffff"
            stroke={accent}
            strokeWidth={1.8}
          />
        );
      })}
    </svg>
  );
}
