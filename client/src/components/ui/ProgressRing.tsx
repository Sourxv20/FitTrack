import React from "react";

interface ProgressRingProps {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
  strokeWidth?: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  max,
  label,
  sublabel,
  color = "var(--accent)",
  size = 112,
  strokeWidth = 8
}) => {
  const safeMax = Math.max(1, max);
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-raised)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 220ms ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold font-metric tabular text-[var(--text-primary)] leading-none">
            {Math.round(pct)}%
          </span>
          {sublabel && (
            <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular mt-0.5">
              {sublabel}
            </span>
          )}
        </div>
      </div>
      <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
    </div>
  );
};
