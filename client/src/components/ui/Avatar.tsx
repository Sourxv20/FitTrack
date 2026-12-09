import React from "react";
import { getInitials } from "../../utils/formatters";

interface AvatarProps {
  name?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base"
};

export const Avatar: React.FC<AvatarProps> = ({ name, size = "md", className = "" }) => {
  const initials = getInitials(name) || "FT";
  return (
    <div
      aria-label={name || "User avatar"}
      className={`rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-hover)] text-[var(--text-primary)] font-semibold flex items-center justify-center shrink-0 select-none ${sizeClasses[size]} ${className}`}
    >
      {initials}
    </div>
  );
};
