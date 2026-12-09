import React from "react";

interface ListRowProps {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export const ListRow: React.FC<ListRowProps> = ({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  className = ""
}) => {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full flex items-center justify-between gap-3 py-3 px-4 border-b border-[var(--border-default)] last:border-b-0 text-left ${
        onClick ? "hover:bg-[var(--bg-raised)] cursor-pointer" : ""
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)] truncate">{title}</p>
          {subtitle && (
            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {trailing && <div className="shrink-0 text-right">{trailing}</div>}
    </Tag>
  );
};
