import React from "react";
import { AlertCircle, RotateCcw, WifiOff } from "lucide-react";
import { Button } from "./Button";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref
}) => (
  <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-8 text-center flex flex-col items-center gap-3">
    <div className="w-10 h-10 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-secondary)]">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm">
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)]">{description}</p>
    </div>
    {actionLabel && (
      onAction ? (
        <Button variant="primary" size="md" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      ) : actionHref ? (
        <a
          href={actionHref}
          className="mt-1 inline-flex items-center justify-center h-10 px-4 rounded-[8px] bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
        >
          {actionLabel}
        </a>
      ) : null
    )}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Unable to load data",
  message,
  onRetry
}) => (
  <div
    role="alert"
    className="bg-[var(--bg-surface)] border border-[var(--status-error)]/30 rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-[8px] bg-[var(--status-error-bg)] text-[var(--status-error)] flex items-center justify-center shrink-0">
        <AlertCircle size={18} strokeWidth={1.5} />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <Button
        variant="secondary"
        size="sm"
        onClick={onRetry}
        leftIcon={<RotateCcw size={14} strokeWidth={1.5} />}
      >
        Retry
      </Button>
    )}
  </div>
);

export const OfflineBanner: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[8px] bg-[var(--status-warning-bg)] border border-[var(--status-warning)]/30 text-xs text-[var(--text-primary)]"
    >
      <div className="flex items-center gap-2">
        <WifiOff size={14} strokeWidth={1.5} className="text-[var(--status-warning)] shrink-0" />
        <span className="font-medium">
          You are offline. Changes are saved locally and will sync when connection returns.
        </span>
      </div>
    </div>
  );
};
