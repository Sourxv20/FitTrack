import React from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string>({ items, activeId, onChange, className = "" }: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 border-b border-[var(--border-default)] overflow-x-auto ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative px-3 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer border-b-2 -mb-px ${
              active
                ? "border-[var(--accent)] text-[var(--text-primary)]"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="ml-1.5 text-xs tabular text-[var(--text-tertiary)]">
                ({item.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
