import React from "react";

interface ChartWrapperProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const chartAxisProps = {
  stroke: "var(--text-tertiary)",
  fontSize: 12,
  tickLine: false,
  axisLine: false
};

export const chartGridProps = {
  strokeDasharray: "3 3",
  vertical: false,
  stroke: "var(--border-default)"
};

export const chartTooltipStyle: React.CSSProperties = {
  backgroundColor: "var(--bg-raised)",
  border: "1px solid var(--border-hover)",
  borderRadius: "8px",
  color: "var(--text-primary)",
  fontSize: "12px",
  padding: "8px 12px"
};

export const ChartWrapper: React.FC<ChartWrapperProps> = ({
  title,
  subtitle,
  rightSlot,
  children,
  className = ""
}) => (
  <section
    className={`bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 sm:p-6 space-y-4 ${className}`}
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
        {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
    <div className="w-full">{children}</div>
  </section>
);
