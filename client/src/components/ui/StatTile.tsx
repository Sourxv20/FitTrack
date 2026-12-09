import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

interface StatTileProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  deltaPositive?: boolean;
  domain?: "default" | "gym" | "run" | "accent";
  icon?: React.ReactNode;
  className?: string;
}

const domainValueColor = {
  default: "text-[var(--text-primary)]",
  gym: "text-[var(--gym-text)]",
  run: "text-[var(--run-text)]",
  accent: "text-[var(--accent-text)]"
};

export const StatTile: React.FC<StatTileProps> = ({
  label,
  value,
  unit,
  delta,
  deltaPositive,
  domain = "default",
  icon,
  className = ""
}) => (
  <div
    className={`bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 flex flex-col justify-between gap-2 ${className}`}
  >
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
      {icon && <span className="text-[var(--text-tertiary)] shrink-0">{icon}</span>}
    </div>
    <div className="flex items-baseline gap-1.5">
      <span className={`text-3xl font-bold font-metric tabular leading-none ${domainValueColor[domain]}`}>
        {value}
      </span>
      {unit && <span className="text-xs font-medium text-[var(--text-tertiary)]">{unit}</span>}
    </div>
    {delta && (
      <div className="flex items-center gap-1 text-xs font-medium tabular">
        {deltaPositive === true && (
          <ArrowUpRight size={14} strokeWidth={1.5} className="text-[var(--status-success)]" />
        )}
        {deltaPositive === false && (
          <ArrowDownRight size={14} strokeWidth={1.5} className="text-[var(--status-error)]" />
        )}
        <span
          className={
            deltaPositive === true
              ? "text-[var(--status-success)]"
              : deltaPositive === false
              ? "text-[var(--status-error)]"
              : "text-[var(--text-secondary)]"
          }
        >
          {delta}
        </span>
      </div>
    )}
  </div>
);
