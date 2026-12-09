import React from "react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  animated?: boolean;
  className?: string;
}

const sizeMap = {
  sm: 28,
  md: 32,
  lg: 40
};

export const Logo: React.FC<LogoProps> = ({ size = "md", showText = false, className = "" }) => {
  const px = sizeMap[size];
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={px}
        height={px}
        viewBox="0 0 512 512"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="512" height="512" rx="112" fill="#0F1522" stroke="rgba(255,255,255,0.14)" strokeWidth="14" />
        <path d="M132 344L204 168H372L348 224H244L226 268H320L296 324H204L188 364H132Z" fill="#C6FF3D" />
        <circle cx="356" cy="340" r="34" fill="#FF7A45" />
        <path d="M312 168L376 168L348 264L284 264Z" fill="#7C9CFF" />
      </svg>
      {showText && (
        <span className="font-bold text-base tracking-tight text-[var(--text-primary)]">
          FitTrack
        </span>
      )}
    </span>
  );
};
