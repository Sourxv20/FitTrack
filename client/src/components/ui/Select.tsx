import React, { useId } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  options,
  className = "",
  id,
  ...rest
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={`w-full h-11 pl-3 pr-9 rounded-[8px] bg-[var(--bg-base)] border text-sm text-[var(--text-primary)] appearance-none focus:outline-none focus:border-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed ${
            error
              ? "border-[var(--status-error)]"
              : "border-[var(--border-default)] hover:border-[var(--border-hover)]"
          } ${className}`}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          strokeWidth={1.5}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
        />
      </div>
      {error && (
        <p className="text-xs text-[var(--status-error)] font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
