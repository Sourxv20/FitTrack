import React from "react";

export const Skeleton: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse bg-[var(--bg-raised)] rounded-[8px] ${className}`}
  />
);

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 space-y-3 ${className}`}
  >
    <div className="flex items-center justify-between">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-5 w-12" />
    </div>
    <Skeleton className="h-8 w-28" />
    <Skeleton className="h-3 w-36" />
  </div>
);

export const SkeletonRow: React.FC = () => (
  <div aria-hidden="true" className="flex items-center justify-between py-3 px-4 border-b border-[var(--border-default)]">
    <div className="flex items-center gap-3">
      <Skeleton className="h-9 w-9 rounded-[8px]" />
      <div className="space-y-1.5">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
    <Skeleton className="h-4 w-14" />
  </div>
);
