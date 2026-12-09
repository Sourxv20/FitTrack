import React from "react";

export type BadgeVariant = "default" | "accent" | "gym" | "run" | "success" | "warning" | "error";

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: "bg-[var(--bg-raised)] text-[var(--text-secondary)] border-[var(--border-default)]",
  accent: "bg-[var(--accent-muted)] text-[var(--accent-text)] border-[var(--accent)]/30",
  gym: "bg-[var(--gym-muted)] text-[var(--gym-text)] border-[var(--gym)]/30",
  run: "bg-[var(--run-muted)] text-[var(--run-text)] border-[var(--run)]/30",
  success: "bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success)]/30",
  warning: "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning)]/30",
  error: "bg-[var(--status-error-bg)] text-[var(--status-error)] border-[var(--status-error)]/30"
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  icon,
  children,
  className = ""
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] border text-xs font-medium whitespace-nowrap ${variantStyles[variant]} ${className}`}
  >
    {icon && <span className="shrink-0 flex items-center">{icon}</span>}
    <span>{children}</span>
  </span>
);
