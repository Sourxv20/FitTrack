import React, { useId } from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helper, error, leftIcon, rightSlot, className = "", id, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 text-[var(--text-tertiary)] pointer-events-none flex items-center">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : helper ? helperId : undefined}
            className={`w-full h-11 rounded-[8px] bg-[var(--bg-base)] border text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed ${
              leftIcon ? "pl-10" : "pl-3"
            } ${rightSlot ? "pr-11" : "pr-3"} ${
              error
                ? "border-[var(--status-error)]"
                : "border-[var(--border-default)] hover:border-[var(--border-hover)]"
            } ${className}`}
            {...rest}
          />
          {rightSlot && (
            <div className="absolute right-2 flex items-center">{rightSlot}</div>
          )}
        </div>
        {error ? (
          <p id={errorId} className="text-xs text-[var(--status-error)] font-medium" role="alert">
            {error}
          </p>
        ) : helper ? (
          <p id={helperId} className="text-xs text-[var(--text-tertiary)]">
            {helper}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
