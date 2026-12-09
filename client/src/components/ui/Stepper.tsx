import React from "react";
import { Minus, Plus } from "lucide-react";

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label: string;
  unit?: string;
  disabled?: boolean;
}

export const Stepper: React.FC<StepperProps> = ({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  label,
  unit,
  disabled = false
}) => {
  const decrement = () => {
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  };

  const increment = () => {
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] p-1">
      <button
        type="button"
        onClick={decrement}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label}`}
        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-40 cursor-pointer"
      >
        <Minus size={14} strokeWidth={1.5} />
      </button>
      <span className="min-w-[56px] text-center text-sm font-semibold tabular text-[var(--text-primary)] px-1">
        {value}
        {unit ? <span className="text-xs font-normal text-[var(--text-tertiary)] ml-0.5">{unit}</span> : null}
      </span>
      <button
        type="button"
        onClick={increment}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label}`}
        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-40 cursor-pointer"
      >
        <Plus size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
};
